(function () {
  'use strict';

  window.onPageReady = function () {
    var tabsEl = document.getElementById('ord-admin-tabs');
    var root = document.getElementById('ord-admin-root');
    var activeTab = U.getParam('tab') || 'pesanan';

    var searchQ = '';
    var statusFilter = 'all';
    var dateFrom = '';
    var dateTo = '';
    var payStatusFilter = 'all';

    function openOrderManageModal(orderId) {
      var st = Store.getState();
      var order = st.orders.find(function (o) { return o.id === orderId; });
      if (!order) return;
      var buyer = st.users.find(function (u) { return u.id === order.userId; });
      var activeCouriers = st.couriers.filter(function (c) { return c.active; });
      var canModifyPreShip = ['pending_payment', 'awaiting_verification', 'processing'].indexOf(order.status) !== -1;

      var proofHtml = '';
      if (order.transferProof) {
        proofHtml =
          '<div class="card stack-2" style="background:var(--surface-2);">' +
            '<span class="meta-label">BUKTI TRANSFER MANUAL</span>' +
            (order.transferProof.indexOf('data:application/pdf') === 0
              ? '<a class="mini-link" href="' + U.esc(order.transferProof) + '" download="bukti-' + U.esc(order.number) + '.pdf">Unduh PDF bukti transfer</a>'
              : '<img src="' + U.esc(order.transferProof) + '" alt="Bukti transfer" style="max-height:220px; object-fit:contain;">') +
          '</div>';
      }

      U.openModal({
        title: 'Kelola Pesanan ' + order.number,
        wide: true,
        bodyHtml:
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<div>' +
                '<div class="meta-label">PEMBELI</div>' +
                '<div><strong>' + U.esc(buyer ? buyer.fullName : '-') + '</strong> (' + U.esc(buyer ? buyer.username : '-') + ')</div>' +
                '<div class="meta-label">Kurir: ' + U.esc(order.courierName) + ' • Resi: ' + U.esc(order.trackingNumber || 'Belum ada') + '</div>' +
              '</div>' +
              '<div class="text-right">' +
                U.renderStatusPill(order.status) +
                '<div class="mono tabular" style="font-size:18px; margin-top:4px;">' + U.formatRupiah(order.total) + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="table-wrap"><table class="table"><thead><tr><th>Produk</th><th class="num">Qty</th><th class="num">Subtotal</th></tr></thead><tbody>' +
              order.items.map(function (it) {
                return '<tr><td>' + U.esc(it.name) + '</td><td class="num">' + it.qty + '</td><td class="num">' + U.formatRupiah(it.price * it.qty) + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +

            proofHtml +

            (order.status === 'awaiting_verification'
              ? '<div class="card stack-3">' +
                  '<span class="meta-label">VERIFIKASI TRANSFER MANUAL</span>' +
                  '<div class="row">' +
                    '<button type="button" class="btn btn-primary btn-sm" id="adm-verify-btn">Verifikasi transfer (Lunas)</button>' +
                  '</div>' +
                  '<form id="adm-reject-trf-form" class="row" style="align-items:flex-end;">' +
                    '<div class="field" style="flex:1 1 260px;"><label class="field-label" for="rej-trf-reason">Alasan Penolakan Bukti (Wajib)</label><input class="input" id="rej-trf-reason" placeholder="Nominal tidak sesuai / bukti buram" required></div>' +
                    '<button type="submit" class="btn btn-danger btn-sm">Tolak bukti</button>' +
                  '</form>' +
                '</div>'
              : '') +

            (order.status === 'processing'
              ? '<form id="adm-ship-form" class="card stack-3">' +
                  '<span class="meta-label">PENGIRIMAN PESANAN</span>' +
                  '<div class="row" style="align-items:flex-end;">' +
                    '<div class="field" style="flex:1 1 240px;"><label class="field-label" for="adm-resi">Nomor Resi Pengiriman (Wajib)</label><input class="input mono" id="adm-resi" placeholder="SS-RESI-..." required></div>' +
                    '<button type="submit" class="btn btn-primary btn-sm">Tandai dikirim</button>' +
                  '</div>' +
                '</form>'
              : '') +

            (canModifyPreShip
              ? '<div class="grid-12" style="gap:12px;">' +
                  '<form id="adm-courier-form" class="col-6 card stack-3">' +
                    '<span class="meta-label">UBAH JENIS KURIR</span>' +
                    '<div class="field"><label class="field-label" for="adm-cur-sel">Kurir Baru</label><select class="select" id="adm-cur-sel">' +
                      activeCouriers.map(function (c) {
                        return '<option value="' + U.esc(c.code) + '"' + (c.code === order.courierCode ? ' selected' : '') + '>' + U.esc(c.name) + ' (' + U.esc(c.estimate) + ')</option>';
                      }).join('') +
                    '</select></div>' +
                    '<div class="field"><label class="field-label" for="adm-cur-reason">Alasan Perubahan (Wajib)</label><input class="input" id="adm-cur-reason" placeholder="Penyesuaian armada" required></div>' +
                    '<button type="submit" class="btn btn-secondary btn-sm">Simpan kurir</button>' +
                  '</form>' +

                  '<form id="adm-cancel-form" class="col-6 card stack-3">' +
                    '<span class="meta-label">BATALKAN LANGSUNG</span>' +
                    '<div class="field"><label class="field-label" for="adm-canc-reason">Alasan Pembatalan (Wajib)</label><textarea class="textarea" id="adm-canc-reason" rows="2" placeholder="Stok rusak / permintaan darurat" required></textarea></div>' +
                    '<button type="submit" class="btn btn-danger btn-sm">Batalkan pesanan</button>' +
                  '</form>' +
                '</div>'
              : '') +

            '<div class="stack-2">' +
              '<span class="meta-label">RIWAYAT STATUS</span>' +
              order.statusHistory.slice().reverse().map(function (h) {
                var meta = U.STATUS_META[h.status] || { label: h.status };
                return '<div style="border-bottom:var(--border); padding-bottom:6px; font-size:12px;"><span class="mono">' + U.esc(meta.label) + '</span> — <span class="text-dim">' + U.formatDateTimeWIB(h.at) + '</span>' + (h.note ? '<div>' + U.esc(h.note) + '</div>' : '') + '</div>';
              }).join('') +
            '</div>' +
          '</div>',
        onMount: function (panel, close) {
          var vBtn = panel.querySelector('#adm-verify-btn');
          if (vBtn) {
            vBtn.addEventListener('click', function () {
              try {
                Store.Payments.verifyTransfer(order.id);
                Layout.refreshCounts();
                close();
                U.toast('Transfer diverifikasi. Pesanan berstatus Diproses.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          }

          var rejForm = panel.querySelector('#adm-reject-trf-form');
          if (rejForm) {
            rejForm.addEventListener('submit', function (e) {
              e.preventDefault();
              try {
                Store.Payments.rejectTransfer(order.id, panel.querySelector('#rej-trf-reason').value);
                Layout.refreshCounts();
                close();
                U.toast('Bukti transfer ditolak dan batas bayar diperpanjang.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          }

          var shipForm = panel.querySelector('#adm-ship-form');
          if (shipForm) {
            shipForm.addEventListener('submit', function (e) {
              e.preventDefault();
              try {
                Store.Orders.adminShipOrder(order.id, panel.querySelector('#adm-resi').value);
                Layout.refreshCounts();
                close();
                U.toast('Pesanan ditandai dikirim.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          }

          var curForm = panel.querySelector('#adm-courier-form');
          if (curForm) {
            curForm.addEventListener('submit', function (e) {
              e.preventDefault();
              try {
                Store.Orders.adminChangeCourier(order.id, panel.querySelector('#adm-cur-sel').value, panel.querySelector('#adm-cur-reason').value);
                Layout.refreshCounts();
                close();
                U.toast('Jenis kurir diperbarui.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          }

          var cancForm = panel.querySelector('#adm-cancel-form');
          if (cancForm) {
            cancForm.addEventListener('submit', function (e) {
              e.preventDefault();
              try {
                Store.Orders.adminCancelOrder(order.id, panel.querySelector('#adm-canc-reason').value);
                Layout.refreshCounts();
                close();
                U.toast('Pesanan dibatalkan oleh admin.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          }
        }
      });
    }

    function openRejectCancelModal(cancellationId) {
      U.openModal({
        title: 'Tolak Pengajuan Pembatalan',
        bodyHtml:
          '<form id="rej-canc-form" class="stack-4">' +
            '<div class="field"><label class="field-label" for="rc-note">Alasan Penolakan (Wajib &amp; Terlihat Pembeli)</label><textarea class="textarea" id="rc-note" rows="3" placeholder="Pesanan sudah selesai dikemas..." required></textarea></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-danger">Tolak pengajuan</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#rej-canc-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Orders.decideCancellation(cancellationId, false, panel.querySelector('#rc-note').value);
              Layout.refreshCounts();
              close();
              U.toast('Pengajuan pembatalan ditolak.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        }
      });
    }

    function render() {
      var st = Store.getState();
      var pendCanc = st.cancellations.filter(function (c) { return c.status === 'pending'; }).length;
      var pendRef = st.refunds.filter(function (r) { return r.status === 'pending'; }).length;

      var tabs = [
        { key: 'pesanan', label: 'Pesanan (' + st.orders.length + ')' },
        { key: 'pembatalan', label: 'Pembatalan (' + pendCanc + ' pending)' },
        { key: 'refund', label: 'Refund (' + pendRef + ' pending)' },
        { key: 'pembayaran', label: 'Percobaan Bayar (' + st.payments.length + ')' },
        { key: 'ulasan', label: 'Ulasan (' + st.reviews.length + ')' }
      ];

      tabsEl.innerHTML = tabs.map(function (t) {
        var active = activeTab === t.key;
        return '<button type="button" role="tab" aria-selected="' + active + '" class="seg-btn' + (active ? ' is-active' : '') + '" data-tab="' + t.key + '">' + U.esc(t.label) + '</button>';
      }).join('');

      tabsEl.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeTab = b.getAttribute('data-tab');
          render();
        });
      });

      if (activeTab === 'pesanan') {
        var filtered = st.orders.filter(function (o) {
          if (statusFilter !== 'all' && o.status !== statusFilter) return false;
          var dk = U.wibDateKey(o.createdAt);
          if (dateFrom && dk < dateFrom) return false;
          if (dateTo && dk > dateTo) return false;
          if (searchQ) {
            var q = searchQ.toLowerCase();
            var buyer = st.users.find(function (u) { return u.id === o.userId; });
            var hay = (o.number + ' ' + (buyer ? buyer.fullName + ' ' + buyer.username : '')).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        }).sort(function (a, b) {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="card grid-12" style="gap:12px; align-items:end;">' +
              '<div class="col-4 field"><label class="field-label" for="ao-search">Cari Nomor / Nama Pembeli</label><input class="input" id="ao-search" value="' + U.esc(searchQ) + '" placeholder="SS-... atau BUDI"></div>' +
              '<div class="col-3 field"><label class="field-label" for="ao-status">Status</label><select class="select" id="ao-status">' +
                '<option value="all">Semua status</option>' +
                Object.keys(U.STATUS_META).map(function (k) {
                  return '<option value="' + k + '"' + (statusFilter === k ? ' selected' : '') + '>' + U.esc(U.STATUS_META[k].label) + '</option>';
                }).join('') +
              '</select></div>' +
              '<div class="col-2 field"><label class="field-label" for="ao-from">Dari</label><input class="input mono" id="ao-from" type="date" value="' + U.esc(dateFrom) + '"></div>' +
              '<div class="col-2 field"><label class="field-label" for="ao-to">Sampai</label><input class="input mono" id="ao-to" type="date" value="' + U.esc(dateTo) + '"></div>' +
              '<div class="col-1"><button type="button" class="btn btn-secondary btn-sm" id="ao-reset">Reset</button></div>' +
            '</div>' +

            '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor</th><th>Pembeli</th><th>Tanggal</th><th>Kurir</th><th>Status</th><th class="num">Total</th><th>Aksi</th></tr></thead><tbody>' +
              filtered.map(function (o) {
                var buyer = st.users.find(function (u) { return u.id === o.userId; });
                return (
                  '<tr>' +
                    '<td>' + U.esc(o.number) + '</td>' +
                    '<td>' + U.esc(buyer ? buyer.fullName : '-') + '</td>' +
                    '<td>' + U.formatDateTimeWIB(o.createdAt) + '</td>' +
                    '<td>' + U.esc(o.courierName) + '</td>' +
                    '<td>' + U.renderStatusPill(o.status) + '</td>' +
                    '<td class="num">' + U.formatRupiah(o.total) + '</td>' +
                    '<td><button type="button" class="mini-link" data-manage-ord="' + U.esc(o.id) + '">Kelola</button></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        var sIn = document.getElementById('ao-search');
        sIn.addEventListener('input', function () { searchQ = sIn.value; render(); });
        document.getElementById('ao-status').addEventListener('change', function (e) { statusFilter = e.target.value; render(); });
        document.getElementById('ao-from').addEventListener('change', function (e) { dateFrom = e.target.value; render(); });
        document.getElementById('ao-to').addEventListener('change', function (e) { dateTo = e.target.value; render(); });
        document.getElementById('ao-reset').addEventListener('click', function () {
          searchQ = ''; statusFilter = 'all'; dateFrom = ''; dateTo = ''; render();
        });
        root.querySelectorAll('[data-manage-ord]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openOrderManageModal(btn.getAttribute('data-manage-ord'));
          });
        });
      }

      if (activeTab === 'pembatalan') {
        root.innerHTML = st.cancellations.length
          ? '<div class="stack-3">' + st.cancellations.map(function (c) {
              var buyer = st.users.find(function (u) { return u.id === c.userId; });
              return (
                '<div class="card card-pad-lg row-between">' +
                  '<div class="stack-2" style="gap:4px;">' +
                    '<div class="row">' +
                      '<strong class="mono">' + U.esc(c.orderNumber) + '</strong>' +
                      '<span class="tag-pill">' + U.esc(c.status === 'pending' ? 'Menunggu' : (c.status === 'approved' ? 'Disetujui' : 'Ditolak')) + '</span>' +
                    '</div>' +
                    '<div>Pemohon: ' + U.esc(buyer ? buyer.fullName : '-') + ' • <span class="meta-label">' + U.formatDateTimeWIB(c.createdAt) + '</span></div>' +
                    '<div>Alasan: ' + U.esc(c.reason) + '</div>' +
                    (c.adminNote ? '<div class="text-dim">Catatan admin: ' + U.esc(c.adminNote) + '</div>' : '') +
                  '</div>' +
                  (c.status === 'pending'
                    ? '<div class="row">' +
                        '<button type="button" class="btn btn-primary btn-sm" data-app-canc="' + U.esc(c.id) + '">Setujui batal</button>' +
                        '<button type="button" class="btn btn-danger btn-sm" data-rej-canc="' + U.esc(c.id) + '">Tolak</button>' +
                      '</div>'
                    : '') +
                '</div>'
              );
            }).join('') + '</div>'
          : '<div class="empty-state"><p style="margin:0;">Belum ada pengajuan pembatalan dari pembeli.</p></div>';

        root.querySelectorAll('[data-app-canc]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            U.confirmModal({
              title: 'Setujui Pembatalan',
              message: 'Stok produk dan kuota voucher akan dikembalikan. Jika pesanan sudah dibayar, tagihan refund akan dibuat.',
              confirmText: 'Ya, setujui pembatalan',
              danger: true
            }).then(function (ok) {
              if (!ok) return;
              try {
                Store.Orders.decideCancellation(btn.getAttribute('data-app-canc'), true, 'Disetujui oleh admin');
                Layout.refreshCounts();
                U.toast('Pembatalan disetujui.', 'ok');
                render();
              } catch (err) {
                U.toast(err.message, 'err');
              }
            });
          });
        });

        root.querySelectorAll('[data-rej-canc]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openRejectCancelModal(btn.getAttribute('data-rej-canc'));
          });
        });
      }

      if (activeTab === 'refund') {
        root.innerHTML = st.refunds.length
          ? '<div class="table-wrap"><table class="table"><thead><tr><th>Pesanan</th><th>Pembeli</th><th class="num">Nominal</th><th>Rekening Tujuan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              st.refunds.map(function (r) {
                var buyer = st.users.find(function (u) { return u.id === r.userId; });
                var bankText = r.bankName ? (r.bankName + ' ' + r.accountNumber + ' a.n. ' + r.accountHolder) : 'Belum diisi pembeli';
                return (
                  '<tr>' +
                    '<td>' + U.esc(r.orderNumber) + '</td>' +
                    '<td>' + U.esc(buyer ? buyer.fullName : '-') + '</td>' +
                    '<td class="num">' + U.formatRupiah(r.amount) + '</td>' +
                    '<td>' + U.esc(bankText) + '</td>' +
                    '<td><span class="tag-pill">' + (r.status === 'completed' ? 'Selesai' : 'Tertunda') + '</span></td>' +
                    '<td>' +
                      (r.status === 'pending'
                        ? '<button type="button" class="mini-link" data-done-ref="' + U.esc(r.id) + '">Tandai selesai</button>'
                        : U.formatDateTimeWIB(r.completedAt)) +
                    '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody></table></div>'
          : '<div class="empty-state"><p style="margin:0;">Belum ada antrean pengembalian dana.</p></div>';

        root.querySelectorAll('[data-done-ref]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            try {
              Store.Payments.completeRefund(btn.getAttribute('data-done-ref'));
              Layout.refreshCounts();
              U.toast('Refund ditandai selesai.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });
      }

      if (activeTab === 'pembayaran') {
        var payList = st.payments.filter(function (p) {
          return payStatusFilter === 'all' || p.status === payStatusFilter;
        });

        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<span class="meta-label">LOG PERCOBAAN PEMBAYARAN ONLINE (HANYA BACA)</span>' +
              '<div class="segmented">' +
                [
                  { k: 'all', l: 'Semua' },
                  { k: 'success', l: 'Berhasil' },
                  { k: 'failed', l: 'Gagal' },
                  { k: 'expired', l: 'Kedaluwarsa' }
                ].map(function (it) {
                  return '<button type="button" class="seg-btn' + (payStatusFilter === it.k ? ' is-active' : '') + '" data-pf="' + it.k + '">' + it.l + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="table-wrap"><table class="table"><thead><tr><th>ID Percobaan</th><th>No. Pesanan</th><th>Kanal</th><th class="num">Nominal</th><th>Status</th><th>Waktu</th></tr></thead><tbody>' +
              payList.map(function (p) {
                return '<tr><td>' + U.esc(p.id) + '</td><td>' + U.esc(p.orderNumber) + '</td><td>' + U.esc(p.channel) + '</td><td class="num">' + U.formatRupiah(p.amount) + '</td><td>' + U.renderPaymentStatusPill(p.status) + '</td><td>' + U.formatDateTimeWIB(p.at) + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        root.querySelectorAll('[data-pf]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            payStatusFilter = btn.getAttribute('data-pf');
            render();
          });
        });
      }

      if (activeTab === 'ulasan') {
        root.innerHTML = st.reviews.length
          ? '<div class="table-wrap"><table class="table"><thead><tr><th>Produk</th><th>Pembeli</th><th>Rating</th><th>Komentar</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              st.reviews.map(function (r) {
                var p = st.products.find(function (x) { return x.id === r.productId; });
                return (
                  '<tr>' +
                    '<td>' + U.esc(p ? p.name : '-') + '</td>' +
                    '<td>' + U.esc(r.userName) + '</td>' +
                    '<td>' + r.rating + '/5</td>' +
                    '<td>' + U.esc(r.comment) + '</td>' +
                    '<td><span class="tag-pill">' + (r.hidden ? 'Disembunyikan' : 'Tampil') + '</span></td>' +
                    '<td><button type="button" class="mini-link" data-tog-rev="' + U.esc(r.id) + '">' + (r.hidden ? 'Tampilkan' : 'Sembunyikan') + '</button></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody></table></div>'
          : '<div class="empty-state"><p style="margin:0;">Belum ada ulasan pembeli.</p></div>';

        root.querySelectorAll('[data-tog-rev]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Store.Reviews.toggleHide(btn.getAttribute('data-tog-rev'));
            U.toast('Visibilitas ulasan diperbarui.', 'ok');
            render();
          });
        });
      }
    }

    render();
  };
})();
