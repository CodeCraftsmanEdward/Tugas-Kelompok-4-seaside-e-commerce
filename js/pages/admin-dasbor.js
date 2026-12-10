(function () {
  'use strict';

  window.onPageReady = function () {
    var root = document.getElementById('dasbor-root');
    var chartRange = '7H';

    function isPaidOrder(o) {
      return Boolean(o.paidAt) && o.status !== 'cancelled' && o.status !== 'expired';
    }

    function buildChartBuckets(orders, range) {
      var paid = orders.filter(isPaidOrder);
      var now = new Date();
      var buckets = [];

      if (range === '7H' || range === '30H') {
        var days = range === '7H' ? 7 : 30;
        for (var i = days - 1; i >= 0; i--) {
          var d = new Date(now);
          d.setDate(d.getDate() - i);
          var key = U.wibDateKey(d.toISOString());
          var label = range === '7H' ? U.formatShortDateWIB(d.toISOString()) : (i % 5 === 0 || i === 0 ? U.formatShortDateWIB(d.toISOString()) : '');
          buckets.push({ key: key, label: label, value: 0 });
        }
        paid.forEach(function (o) {
          var k = U.wibDateKey(o.paidAt || o.createdAt);
          var b = buckets.find(function (x) { return x.key === k; });
          if (b) b.value += Number(o.total);
        });
      } else {
        var months = range === '3B' ? 3 : 12;
        var monthFmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', month: 'short' });
        for (var m = months - 1; m >= 0; m--) {
          var dm = new Date(now.getFullYear(), now.getMonth() - m, 15);
          var ym = U.wibDateKey(dm.toISOString()).slice(0, 7);
          buckets.push({ key: ym, label: monthFmt.format(dm), value: 0 });
        }
        paid.forEach(function (o) {
          var ymKey = U.wibDateKey(o.paidAt || o.createdAt).slice(0, 7);
          var b = buckets.find(function (x) { return x.key === ymKey; });
          if (b) b.value += Number(o.total);
        });
      }
      return buckets;
    }

    function exportSalesCsv(orders, fromDate, toDate) {
      var filtered = orders.filter(function (o) {
        if (!isPaidOrder(o)) return false;
        var dk = U.wibDateKey(o.paidAt || o.createdAt);
        if (fromDate && dk < fromDate) return false;
        if (toDate && dk > toDate) return false;
        return true;
      });
      var lines = [['Nomor Pesanan', 'Tanggal Bayar (WIB)', 'Status', 'Kurir', 'Subtotal', 'Ongkir', 'Diskon', 'Total'].join(',')];
      filtered.forEach(function (o) {
        lines.push([
          '"' + o.number + '"',
          '"' + U.formatDateTimeWIB(o.paidAt || o.createdAt) + '"',
          '"' + (U.STATUS_META[o.status] ? U.STATUS_META[o.status].label : o.status) + '"',
          '"' + o.courierName + '"',
          o.subtotal,
          o.shippingFee,
          o.discount,
          o.total
        ].join(','));
      });
      var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'laporan-penjualan-seaside-' + (fromDate || 'semua') + '-' + (toDate || 'sekarang') + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      U.toast('CSV diunduh (' + filtered.length + ' transaksi).', 'ok');
    }

    var reportFrom = '';
    var reportTo = '';

    function render() {
      var st = Store.getState();
      var todayKey = U.wibDateKey(new Date().toISOString());
      var monthKey = todayKey.slice(0, 7);
      var paidOrders = st.orders.filter(isPaidOrder);

      var revToday = paidOrders.filter(function (o) {
        return U.wibDateKey(o.paidAt || o.createdAt) === todayKey;
      }).reduce(function (s, o) { return s + o.total; }, 0);

      var revMonth = paidOrders.filter(function (o) {
        return U.wibDateKey(o.paidAt || o.createdAt).slice(0, 7) === monthKey;
      }).reduce(function (s, o) { return s + o.total; }, 0);

      var awaitVerif = st.orders.filter(function (o) { return o.status === 'awaiting_verification'; }).length;
      var pendingCanc = st.cancellations.filter(function (c) { return c.status === 'pending'; }).length;
      var pendingRef = st.refunds.filter(function (r) { return r.status === 'pending'; }).length;
      var totalTasks = awaitVerif + pendingCanc + pendingRef;

      var lowThreshold = Number((st.settings && st.settings.lowStockThreshold) || 5);
      var lowStockProds = st.products.filter(function (p) { return p.status === 'active' && p.stock <= lowThreshold; });

      var statusKeys = ['pending_payment', 'awaiting_verification', 'processing', 'shipped', 'completed', 'cancelled', 'expired'];
      var statusWidgetsHtml = statusKeys.map(function (k) {
        var cnt = st.orders.filter(function (o) { return o.status === k; }).length;
        var meta = U.STATUS_META[k];
        return (
          '<div class="widget">' +
            '<span class="meta-label">' + U.esc(meta.label) + '</span>' +
            '<div class="mono tabular" style="font-size:22px; margin-top:4px;">' + cnt + '</div>' +
          '</div>'
        );
      }).join('');

      var buckets = buildChartBuckets(st.orders, chartRange);
      var maxVal = buckets.reduce(function (m, b) { return Math.max(m, b.value); }, 0);
      var peakIdx = -1;
      buckets.forEach(function (b, idx) {
        if (b.value > 0 && b.value === maxVal) peakIdx = idx;
      });

      var barsHtml = buckets.map(function (b, idx) {
        var hPct = maxVal > 0 ? Math.max(2, Math.round((b.value / maxVal) * 100)) : 2;
        var isPeak = idx === peakIdx;
        return (
          '<div class="chart-col' + (isPeak ? ' is-peak' : '') + '" title="' + U.esc(b.key + ': ' + U.formatRupiah(b.value)) + '">' +
            '<span class="chart-val">' + (isPeak ? U.formatRupiah(b.value) : '') + '</span>' +
            '<div class="chart-bar" style="height:' + (b.value > 0 ? hPct : 2) + '%;"></div>' +
          '</div>'
        );
      }).join('');

      var labelsHtml = buckets.map(function (b) {
        return '<span class="chart-label">' + U.esc(b.label) + '</span>';
      }).join('');

      var recentOrders = st.orders.slice().sort(function (a, b) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }).slice(0, 8);

      root.innerHTML =
        '<div class="grid-bento">' +
          '<div class="col-4 card card--accent metric-card">' +
            '<span class="meta-label">PENDAPATAN BULAN INI</span>' +
            '<div class="metric-value-row">' +
              '<span class="metric-xl" style="font-size:32px;">' + U.formatRupiah(revMonth) + '</span>' +
            '</div>' +
            '<div class="metric-foot" style="border-color:rgba(255,255,255,0.25);">' +
              '<span>Periode ' + U.esc(monthKey) + '</span>' +
              '<span>' + paidOrders.length + ' total lunas</span>' +
            '</div>' +
          '</div>' +

          '<div class="col-4 card metric-card">' +
            '<span class="meta-label">PENDAPATAN HARI INI</span>' +
            '<div class="metric-value-row">' +
              '<span class="metric-xl" style="font-size:32px;">' + U.formatRupiah(revToday) + '</span>' +
            '</div>' +
            '<div class="metric-foot">' +
              '<span>Tanggal WIB ' + U.esc(todayKey) + '</span>' +
              '<span>Produk aktif: ' + st.products.filter(function (p) { return p.status === 'active'; }).length + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="col-4 card card--neutral metric-card">' +
            '<span class="meta-label">ANTREAN TUGAS ADMIN</span>' +
            '<div class="metric-value-row">' +
              '<span class="metric-xl" style="font-size:36px;">' + totalTasks + '</span>' +
              '<span class="metric-denom">tindakan menunggu</span>' +
            '</div>' +
            '<div class="row" style="gap:6px;">' +
              '<a href="admin-pesanan.html" class="mini-link">Verifikasi: ' + awaitVerif + '</a>' +
              '<a href="admin-pesanan.html?tab=pembatalan" class="mini-link">Batal: ' + pendingCanc + '</a>' +
              '<a href="admin-pesanan.html?tab=refund" class="mini-link">Refund: ' + pendingRef + '</a>' +
            '</div>' +
          '</div>' +

          '<div class="col-8 card stack-3">' +
            '<div class="row-between">' +
              '<div class="stack-2" style="gap:2px;">' +
                '<span class="meta-label">GRAFIK PENDAPATAN</span>' +
                '<span class="h3">Transaksi terbayar</span>' +
              '</div>' +
              '<div class="segmented" id="chart-range-ctrl">' +
                ['7H', '30H', '3B', '12B'].map(function (r) {
                  return '<button type="button" class="seg-btn' + (chartRange === r ? ' is-active' : '') + '" data-range="' + r + '">' + r + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="chart-wrap">' +
              '<div class="chart-bars">' + barsHtml + '</div>' +
              '<div class="chart-labels">' + labelsHtml + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-4 card stack-3">' +
            '<div class="row-between">' +
              '<span class="meta-label">STOK MENIPIS (≤ ' + lowThreshold + ')</span>' +
              '<a href="admin-produk.html" class="mini-link">Kelola stok</a>' +
            '</div>' +
            (lowStockProds.length
              ? '<div class="stack-2">' + lowStockProds.map(function (p) {
                  return '<div class="widget row-between"><span>' + U.esc(p.name) + '</span><span class="mono" style="color:' + (p.stock === 0 ? 'var(--err)' : 'var(--warn)') + ';">' + p.stock + ' unit</span></div>';
                }).join('') + '</div>'
              : '<p class="text-dim" style="margin:0;">Semua produk aktif memiliki stok aman.</p>') +
          '</div>' +

          '<div class="col-12 card stack-3">' +
            '<span class="meta-label">JUMLAH PESANAN PER STATUS</span>' +
            '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px;">' +
              statusWidgetsHtml +
            '</div>' +
          '</div>' +

          '<div class="col-8 card stack-3">' +
            '<div class="row-between">' +
              '<span class="meta-label">PESANAN TERBARU</span>' +
              '<a href="admin-pesanan.html" class="mini-link">Semua pesanan →</a>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>Nomor</th><th>Pembeli</th><th>Status</th><th class="num">Total</th><th>Tanggal</th></tr></thead>' +
                '<tbody>' +
                  recentOrders.map(function (o) {
                    var buyer = st.users.find(function (u) { return u.id === o.userId; });
                    return '<tr><td>' + U.esc(o.number) + '</td><td>' + U.esc(buyer ? buyer.fullName : '-') + '</td><td>' + U.renderStatusPill(o.status) + '</td><td class="num">' + U.formatRupiah(o.total) + '</td><td>' + U.formatDateWIB(o.createdAt) + '</td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +

          '<div class="col-4 card stack-4">' +
            '<span class="meta-label">LAPORAN PENJUALAN (CSV)</span>' +
            '<p class="text-dim" style="margin:0;">Unduh data pesanan terbayar berdasarkan rentang tanggal.</p>' +
            '<div class="field"><label class="field-label" for="rep-from">Dari Tanggal</label><input class="input mono" id="rep-from" type="date" value="' + U.esc(reportFrom) + '"></div>' +
            '<div class="field"><label class="field-label" for="rep-to">Sampai Tanggal</label><input class="input mono" id="rep-to" type="date" value="' + U.esc(reportTo) + '"></div>' +
            '<button type="button" class="btn btn-secondary" id="export-csv-btn">' + U.icon('download', 15) + '<span>Ekspor CSV</span></button>' +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-range]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          chartRange = btn.getAttribute('data-range');
          render();
        });
      });

      var fromEl = document.getElementById('rep-from');
      var toEl = document.getElementById('rep-to');
      fromEl.addEventListener('change', function () { reportFrom = fromEl.value; });
      toEl.addEventListener('change', function () { reportTo = toEl.value; });

      document.getElementById('export-csv-btn').addEventListener('click', function () {
        exportSalesCsv(st.orders, fromEl.value, toEl.value);
      });
    }

    render();
  };
})();
