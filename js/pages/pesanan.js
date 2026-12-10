(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) return;
    var tabsEl = document.getElementById('order-status-tabs');
    var listEl = document.getElementById('orders-list');
    var activeFilter = 'all';

    var filters = [
      { key: 'all', label: 'Semua' },
      { key: 'pending_payment', label: 'Menunggu Bayar' },
      { key: 'awaiting_verification', label: 'Verifikasi' },
      { key: 'processing', label: 'Diproses' },
      { key: 'shipped', label: 'Dikirim' },
      { key: 'completed', label: 'Selesai' },
      { key: 'cancelled', label: 'Dibatalkan' },
      { key: 'expired', label: 'Kedaluwarsa' }
    ];

    function render() {
      var orders = Store.Orders.listForUser(user.id)
        .slice()
        .sort(function (a, b) { return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); });

      tabsEl.innerHTML = filters.map(function (f) {
        var cnt = f.key === 'all' ? orders.length : orders.filter(function (o) { return o.status === f.key; }).length;
        return '<button type="button" class="seg-btn' + (activeFilter === f.key ? ' is-active' : '') + '" data-status="' + f.key + '">' + U.esc(f.label) + ' (' + cnt + ')</button>';
      }).join('');

      tabsEl.querySelectorAll('[data-status]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = btn.getAttribute('data-status');
          render();
        });
      });

      var shown = activeFilter === 'all'
        ? orders
        : orders.filter(function (o) { return o.status === activeFilter; });

      if (!shown.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Belum ada pesanan' + (activeFilter === 'all' ? '. Jelajahi katalog untuk mulai berbelanja.' : ' pada status ini.') + '</p>' +
            '<a href="katalog.html" class="btn btn-primary">Jelajahi katalog</a>' +
          '</div>';
        return;
      }

      listEl.innerHTML = shown.map(function (o) {
        var firstItem = o.items[0];
        var extraCount = o.items.length - 1;
        var canPay = o.status === 'pending_payment' || o.status === 'awaiting_verification';

        return (
          '<article class="card card-pad-lg stack-3">' +
            '<div class="row-between">' +
              '<div class="row">' +
                '<span class="mono" style="font-size:14px;">' + U.esc(o.number) + '</span>' +
                '<span class="meta-label">' + U.formatDateTimeWIB(o.createdAt) + '</span>' +
              '</div>' +
              U.renderStatusPill(o.status) +
            '</div>' +
            '<div class="row-between" style="border-top:var(--border); padding-top:12px;">' +
              '<div class="stack-2" style="gap:4px;">' +
                '<div>' + U.esc(firstItem ? firstItem.name : '-') + (extraCount > 0 ? ' <span class="text-dim">(+' + extraCount + ' produk lain)</span>' : '') + '</div>' +
                '<span class="meta-label">Kurir: ' + U.esc(o.courierName) + (o.trackingNumber ? ' • Resi: ' + U.esc(o.trackingNumber) : '') + '</span>' +
              '</div>' +
              '<div class="text-right">' +
                '<span class="meta-label">TOTAL TAGIHAN</span>' +
                '<div class="mono tabular" style="font-size:18px;">' + U.formatRupiah(o.total) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="row" style="justify-content:flex-end;">' +
              (canPay ? '<a href="pembayaran.html?order=' + encodeURIComponent(o.number) + '" class="btn btn-primary btn-sm">Bayar sekarang</a>' : '') +
              '<a href="pesanan-detail.html?id=' + encodeURIComponent(o.id) + '" class="btn btn-secondary btn-sm">Lihat detail</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    render();
  };
})();
