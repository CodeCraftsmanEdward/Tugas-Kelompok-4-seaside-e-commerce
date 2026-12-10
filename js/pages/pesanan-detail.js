(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) return;
    var root = document.getElementById('order-detail-root');
    var printBtn = document.getElementById('print-invoice-btn');
    printBtn.innerHTML = U.icon('printer', 14) + '<span>Cetak invoice</span>';
    printBtn.addEventListener('click', function () {
      window.print();
    });

    var orderId = U.getParam('id');

    function buildTimelineSteps(order) {
      if (order.status === 'cancelled' || order.status === 'expired') {
        return order.statusHistory.map(function (h, idx) {
          var isLast = idx === order.statusHistory.length - 1;
          var meta = U.STATUS_META[h.status] || { label: h.status, icon: 'clock' };
          return {
            state: isLast ? 'active' : 'done',
            icon: meta.icon,
            label: meta.label,
            at: U.formatDateTimeWIB(h.at),
            note: h.note
          };
        });
      }

      var stages = [
        { code: 'pending_payment', label: 'Menunggu Pembayaran', icon: 'clock' },
        { code: 'awaiting_verification', label: 'Menunggu Verifikasi', icon: 'shield' },
        { code: 'processing', label: 'Diproses', icon: 'package' },
        { code: 'shipped', label: 'Dikirim', icon: 'truck' },
        { code: 'completed', label: 'Selesai', icon: 'check' }
      ];

      // Omit awaiting_verification if order used online simulation directly
      var usedManual = order.statusHistory.some(function (h) { return h.status === 'awaiting_verification'; });
      if (!usedManual) {
        stages = stages.filter(function (s) { return s.code !== 'awaiting_verification'; });
      }

      var activeIdx = stages.findIndex(function (s) { return s.code === order.status; });
      return stages.map(function (s, idx) {
        var histEntry = null;
        for (var i = order.statusHistory.length - 1; i >= 0; i--) {
          if (order.statusHistory[i].status === s.code) {
            histEntry = order.statusHistory[i];
            break;
          }
        }
        var state = idx < activeIdx ? 'done' : (idx === activeIdx ? 'active' : 'upcoming');
        return {
          state: state,
          icon: s.icon,
          label: s.label,
          at: histEntry ? U.formatDateTimeWIB(histEntry.at) : 'Menunggu tahapan',
          note: histEntry ? histEntry.note : ''
        };
      });
    }

    function openCancelRequestModal(order) {
      U.openModal({
        title: 'Ajukan Pembatalan Pesanan',
        bodyHtml:
          '<form id="cancel-req-form" class="stack-4">' +
            '<p style="margin:0;">Pembatalan pesanan <strong>' + U.esc(order.number) + '</strong> memerlukan persetujuan admin.</p>' +
            '<div class="field">' +
              '<label class="field-label" for="cancel-reason">Alasan Pembatalan (Wajib)</label>' +
              '<textarea class="textarea" id="cancel-reason" rows="3" placeholder="Jelaskan alasan pembatalan Anda..." required></textarea>' +
            '</div>' +
            '<div id="cancel-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;">' +
              '<button type="submit" class="btn btn-danger">Kirim pengajuan</button>' +
            '</div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#cancel-req-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Orders.requestCancellation(user.id, order.id, panel.querySelector('#cancel-reason').value);
              Layout.refreshCounts();
              close();
              U.toast('Pengajuan pembatalan dikirim ke admin.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#cancel-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function render() {
      var st = Store.getState();
      var order = orderId ? Store.Orders.getById(orderId) : null;

      if (!order || order.userId !== user.id) {
        printBtn.classList.add('hidden');
        root.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Pesanan tidak ditemukan atau tidak dapat diakses.</p>' +
            '<a href="pesanan.html" class="btn btn-primary">Kembali ke pesanan</a>' +
          '</div>';
        return;
      }

      var attempts = st.payments.filter(function (p) { return p.orderId === order.id; });
      var orderCancellations = st.cancellations.filter(function (c) { return c.orderId === order.id; });
      var hasPendingCancel = orderCancellations.some(function (c) { return c.status === 'pending'; });
      var refund = st.refunds.find(function (r) { return r.orderId === order.id; });
      var canPay = order.status === 'pending_payment' || order.status === 'awaiting_verification';
      var canReqCancel = ['pending_payment', 'awaiting_verification', 'processing'].indexOf(order.status) !== -1 && !hasPendingCancel;
      var steps = buildTimelineSteps(order);

      var timelineHtml = '<div class="timeline">' + steps.map(function (step) {
        var cls = step.state === 'done' ? 'is-done' : (step.state === 'active' ? 'is-active' : '');
        return (
          '<div class="timeline-step ' + cls + '">' +
            '<div class="timeline-rail">' +
              '<div class="timeline-node">' + U.icon(step.icon, 12) + '</div>' +
              '<div class="timeline-connector"></div>' +
            '</div>' +
            '<div class="timeline-content">' +
              '<div class="row-between">' +
                '<strong style="font-weight:500;">' + U.esc(step.label) + '</strong>' +
                '<span class="meta-label">' + U.esc(step.at) + '</span>' +
              '</div>' +
              (step.note ? '<div class="text-dim" style="font-size:12px;">' + U.esc(step.note) + '</div>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('') + '</div>';

      var cancelHtml = orderCancellations.length
        ? orderCancellations.map(function (c) {
            var label = c.status === 'pending' ? 'Menunggu Persetujuan Admin' : (c.status === 'approved' ? 'Disetujui' : 'Ditolak');
            var tone = c.status === 'pending' ? 'banner--warn' : (c.status === 'approved' ? 'banner--ok' : 'banner--err');
            return (
              '<div class="banner ' + tone + '">' +
                '<div class="stack-2" style="gap:4px;">' +
                  '<strong>Pengajuan Pembatalan: ' + U.esc(label) + '</strong>' +
                  '<span>Alasan Anda: ' + U.esc(c.reason) + '</span>' +
                  (c.adminNote ? '<span>Catatan Admin: <strong>' + U.esc(c.adminNote) + '</strong></span>' : '') +
                '</div>' +
              '</div>'
            );
          }).join('')
        : '';

      var refundHtml = '';
      if (refund) {
        refundHtml =
          '<section class="card card-pad-lg stack-4 no-print">' +
            '<div class="row-between">' +
              '<h2 class="h3">Pengembalian Dana (Refund)</h2>' +
              (refund.status === 'completed'
                ? '<span class="status-pill status-pill--ok"><span class="status-icon">' + U.icon('check', 13) + '</span><span>Refund Selesai</span></span>'
                : '<span class="status-pill status-pill--warn"><span class="status-icon">' + U.icon('clock', 13) + '</span><span>Menunggu Refund</span></span>') +
            '</div>' +
            '<p class="text-dim" style="margin:0;">Nominal refund: <strong class="mono">' + U.formatRupiah(refund.amount) + '</strong> (simulasi, tanpa transfer nyata).</p>' +
            (refund.status === 'completed'
              ? '<div class="mono" style="font-size:12px;">Tujuan: ' + U.esc(refund.bankName) + ' ' + U.esc(refund.accountNumber) + ' a.n. ' + U.esc(refund.accountHolder) + ' • Selesai pada ' + U.formatDateTimeWIB(refund.completedAt) + '</div>'
              : '<form id="refund-account-form" class="grid-12" style="gap:12px; align-items:end;">' +
                  '<div class="col-4 field"><label class="field-label" for="rf-bank">Nama Bank</label><input class="input" id="rf-bank" value="' + U.esc(refund.bankName) + '" placeholder="BCA / Mandiri" required></div>' +
                  '<div class="col-4 field"><label class="field-label" for="rf-num">Nomor Rekening</label><input class="input mono" id="rf-num" value="' + U.esc(refund.accountNumber) + '" placeholder="1234567890" required></div>' +
                  '<div class="col-4 field"><label class="field-label" for="rf-hold">Atas Nama</label><input class="input" id="rf-hold" value="' + U.esc(refund.accountHolder) + '" placeholder="NAMA PEMILIK" required></div>' +
                  '<div class="col-12"><button type="submit" class="btn btn-primary btn-sm">Simpan rekening refund</button></div>' +
                '</form>') +
          '</section>';
      }

      var reviewSectionHtml = '';
      if (order.status === 'completed') {
        reviewSectionHtml =
          '<section class="card card-pad-lg stack-4 no-print">' +
            '<h2 class="h3">Ulasan Produk</h2>' +
            order.items.map(function (it) {
              var existingRev = st.reviews.find(function (r) {
                return r.orderId === order.id && r.productId === it.productId && r.userId === user.id;
              });
              if (existingRev) {
                return (
                  '<div class="widget stack-2">' +
                    '<div class="row-between"><strong>' + U.esc(it.name) + '</strong><span class="mono">Rating: ' + existingRev.rating + '/5</span></div>' +
                    '<p style="margin:0;">' + U.esc(existingRev.comment) + '</p>' +
                  '</div>'
                );
              }
              return (
                '<form class="widget stack-3" data-review-form="' + U.esc(it.productId) + '">' +
                  '<strong>' + U.esc(it.name) + '</strong>' +
                  '<div class="grid-12" style="gap:12px; align-items:end;">' +
                    '<div class="col-3 field">' +
                      '<label class="field-label">Rating (1–5)</label>' +
                      '<select class="select mono" name="rating">' +
                        '<option value="5">5 — Sangat puas</option>' +
                        '<option value="4">4 — Puas</option>' +
                        '<option value="3">3 — Cukup</option>' +
                        '<option value="2">2 — Kurang</option>' +
                        '<option value="1">1 — Tidak puas</option>' +
                      '</select>' +
                    '</div>' +
                    '<div class="col-7 field">' +
                      '<label class="field-label">Komentar</label>' +
                      '<input class="input" name="comment" placeholder="Bagikan pengalaman penggunaan produk ini..." required>' +
                    '</div>' +
                    '<div class="col-2"><button type="submit" class="btn btn-primary btn-sm" style="width:100%;">Kirim</button></div>' +
                  '</div>' +
                '</form>'
              );
            }).join('') +
          '</section>';
      }

      root.innerHTML =
        '<div class="stack-6">' +
          '<div class="card card-pad-lg stack-4">' +
            '<div class="row-between">' +
              '<div class="stack-2" style="gap:4px;">' +
                '<span class="meta-label">INVOICE / RINGKASAN PESANAN</span>' +
                '<h1 class="h2 mono" style="font-size:28px;">' + U.esc(order.number) + '</h1>' +
                '<span class="meta-label">Dibuat: ' + U.formatDateTimeWIB(order.createdAt) + '</span>' +
              '</div>' +
              '<div class="stack-2" style="align-items:flex-end;">' +
                U.renderStatusPill(order.status) +
                (order.paidAt ? '<span class="meta-label">Lunas: ' + U.formatDateTimeWIB(order.paidAt) + '</span>' : '') +
              '</div>' +
            '</div>' +

            (order.transferRejectedReason
              ? '<div class="banner banner--err no-print"><span>Bukti transfer ditolak: <strong>' + U.esc(order.transferRejectedReason) + '</strong>. Silakan unggah ulang bukti di halaman pembayaran.</span></div>'
              : '') +

            cancelHtml +

            '<div class="row no-print">' +
              (canPay ? '<a href="pembayaran.html?order=' + encodeURIComponent(order.number) + '" class="btn btn-primary">Bayar sekarang</a>' : '') +
              (order.status === 'shipped' ? '<button type="button" class="btn btn-primary" id="confirm-recv-btn">Pesanan diterima</button>' : '') +
              (canReqCancel ? '<button type="button" class="btn btn-danger" id="req-cancel-btn">Ajukan pembatalan</button>' : '') +
            '</div>' +
          '</div>' +

          '<div class="grid-12">' +
            '<div class="col-7 stack-6">' +
              '<section class="card card-pad-lg stack-4">' +
                '<h2 class="h3">Daftar Produk (Snapshot)</h2>' +
                '<div class="table-wrap">' +
                  '<table class="table">' +
                    '<thead><tr><th>Produk</th><th class="num">Harga</th><th class="num">Qty</th><th class="num">Subtotal</th></tr></thead>' +
                    '<tbody>' +
                      order.items.map(function (it) {
                        return '<tr><td><div>' + U.esc(it.name) + '</div><div class="meta-label">' + U.esc(it.sku) + '</div></td><td class="num">' + U.formatRupiah(it.price) + '</td><td class="num">' + it.qty + '</td><td class="num">' + U.formatRupiah(it.price * it.qty) + '</td></tr>';
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="stack-2">' +
                  '<div class="row-between"><span class="text-dim">Subtotal</span><span class="mono tabular">' + U.formatRupiah(order.subtotal) + '</span></div>' +
                  '<div class="row-between"><span class="text-dim">Ongkos kirim (' + U.esc(order.courierName) + ')</span><span class="mono tabular">' + U.formatRupiah(order.shippingFee) + '</span></div>' +
                  '<div class="row-between"><span class="text-dim">Diskon' + (order.voucherCode ? ' (' + U.esc(order.voucherCode) + ')' : '') + '</span><span class="mono tabular">-' + U.formatRupiah(order.discount) + '</span></div>' +
                  '<div class="row-between" style="border-top:var(--border); padding-top:8px;"><strong>Total</strong><strong class="mono tabular" style="font-size:18px;">' + U.formatRupiah(order.total) + '</strong></div>' +
                '</div>' +
              '</section>' +

              '<section class="card card-pad-lg stack-4">' +
                '<h2 class="h3">Pengiriman &amp; Alamat</h2>' +
                '<div class="grid-12" style="gap:12px;">' +
                  '<div class="col-6 stack-2">' +
                    '<span class="meta-label">PENERIMA</span>' +
                    '<div><strong>' + U.esc(order.address.recipient) + '</strong> • <span class="mono">' + U.esc(order.address.phone) + '</span></div>' +
                    '<div class="text-dim">' + U.esc(order.address.fullAddress) + ', ' + U.esc(order.address.district) + ', ' + U.esc(order.address.city) + ', ' + U.esc(order.address.province) + ' ' + U.esc(order.address.postalCode) + '</div>' +
                  '</div>' +
                  '<div class="col-6 stack-2">' +
                    '<span class="meta-label">KURIR &amp; RESI</span>' +
                    '<div>' + U.esc(order.courierName) + ' <span class="text-dim">(' + U.esc(order.courierEstimate) + ')</span></div>' +
                    '<div>No. Resi: <span class="mono">' + (order.trackingNumber ? U.esc(order.trackingNumber) : 'Belum tersedia') + '</span></div>' +
                    (order.note ? '<div class="text-dim">Catatan: ' + U.esc(order.note) + '</div>' : '') +
                  '</div>' +
                '</div>' +
              '</section>' +

              '<section class="card card-pad-lg stack-3 no-print">' +
                '<h2 class="h3">Percobaan Pembayaran</h2>' +
                (attempts.length
                  ? '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Kanal</th><th class="num">Nominal</th><th>Status</th><th>Waktu</th></tr></thead><tbody>' +
                      attempts.map(function (a) {
                        return '<tr><td>' + U.esc(a.id) + '</td><td>' + U.esc(a.channel) + '</td><td class="num">' + U.formatRupiah(a.amount) + '</td><td>' + U.renderPaymentStatusPill(a.status) + '</td><td>' + U.formatDateTimeWIB(a.at) + '</td></tr>';
                      }).join('') +
                    '</tbody></table></div>'
                  : '<p class="text-dim" style="margin:0;">Belum ada percobaan pembayaran online.</p>') +
                (order.transferProof
                  ? '<div class="stack-2"><span class="meta-label">BUKTI TRANSFER MANUAL TERUNGGAH</span>' +
                      (order.transferProof.indexOf('data:application/pdf') === 0
                        ? '<a class="mini-link" href="' + U.esc(order.transferProof) + '" download="bukti-' + U.esc(order.number) + '.pdf">Unduh PDF bukti transfer</a>'
                        : '<img src="' + U.esc(order.transferProof) + '" alt="Bukti transfer" style="max-height:200px; border:var(--border); object-fit:contain;">') +
                    '</div>'
                  : '') +
              '</section>' +
            '</div>' +

            '<div class="col-5 stack-6">' +
              '<section class="card card-pad-lg stack-4">' +
                '<h2 class="h3">Linimasa Status</h2>' +
                timelineHtml +
              '</section>' +

              '<section class="card card-pad-lg stack-3">' +
                '<span class="meta-label">LOG AKTIVITAS PESANAN</span>' +
                '<div class="stack-2">' +
                  order.statusHistory.slice().reverse().map(function (h) {
                    var meta = U.STATUS_META[h.status] || { label: h.status };
                    return (
                      '<div style="border-bottom:var(--border); padding-bottom:8px;">' +
                        '<div class="row-between"><span class="mono" style="font-size:11px;">' + U.esc(meta.label) + '</span><span class="meta-label">' + U.formatDateTimeWIB(h.at) + '</span></div>' +
                        (h.note ? '<div class="text-dim" style="font-size:12px;">' + U.esc(h.note) + '</div>' : '') +
                      '</div>'
                    );
                  }).join('') +
                '</div>' +
              '</section>' +
            '</div>' +
          '</div>' +

          refundHtml +
          reviewSectionHtml +
        '</div>';

      var cancelBtn = document.getElementById('req-cancel-btn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          openCancelRequestModal(order);
        });
      }

      var recvBtn = document.getElementById('confirm-recv-btn');
      if (recvBtn) {
        recvBtn.addEventListener('click', function () {
          U.confirmModal({
            title: 'Konfirmasi Pesanan Diterima',
            message: 'Pastikan barang sudah diterima dengan baik. Setelah dikonfirmasi, pesanan berstatus Selesai dan Anda dapat menulis ulasan.',
            confirmText: 'Ya, pesanan diterima'
          }).then(function (ok) {
            if (!ok) return;
            try {
              Store.Orders.confirmReceived(user.id, order.id);
              U.toast('Pesanan ditandai selesai. Terima kasih telah berbelanja.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });
      }

      var rfForm = document.getElementById('refund-account-form');
      if (rfForm) {
        rfForm.addEventListener('submit', function (e) {
          e.preventDefault();
          try {
            Store.Payments.submitRefundAccount(user.id, refund.id, {
              bankName: document.getElementById('rf-bank').value,
              accountNumber: document.getElementById('rf-num').value,
              accountHolder: document.getElementById('rf-hold').value
            });
            U.toast('Rekening tujuan refund disimpan.', 'ok');
            render();
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      }

      root.querySelectorAll('[data-review-form]').forEach(function (f) {
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var productId = f.getAttribute('data-review-form');
          var rating = f.querySelector('[name="rating"]').value;
          var comment = f.querySelector('[name="comment"]').value;
          try {
            Store.Reviews.add(user.id, {
              orderId: order.id,
              productId: productId,
              rating: Number(rating),
              comment: comment
            });
            U.toast('Ulasan Anda telah dipublikasikan.', 'ok');
            render();
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      });
    }

    render();
  };
})();
