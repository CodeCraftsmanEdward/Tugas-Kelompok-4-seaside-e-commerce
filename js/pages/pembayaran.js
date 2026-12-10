(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) return;
    var root = document.getElementById('payment-root');
    var orderKey = U.getParam('order');
    var countdownInterval = null;

    function clearTimer() {
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
    }

    function openSimulationDialog(order) {
      var channels = [
        { code: 'QRIS', title: 'QRIS', desc: 'Scan kode QR statis demo' },
        { code: 'Virtual Account', title: 'Virtual Account', desc: 'BCA / Mandiri / BRI / BNI VA' },
        { code: 'E-Wallet', title: 'E-Wallet', desc: 'GoPay / OVO / DANA / ShopeePay' },
        { code: 'Kartu', title: 'Kartu Kredit/Debit', desc: 'Visa / Mastercard demo' }
      ];
      var selectedChannel = 'QRIS';

      U.openModal({
        title: 'Simulasi Pembayaran Online',
        wide: true,
        bodyHtml:
          '<div class="stack-4">' +
            '<div class="banner banner--accent">' +
              '<span>Mode simulasi Snap. Tidak ada pemanggilan layanan eksternal atau pemotongan saldo nyata.</span>' +
            '</div>' +
            '<div class="row-between card">' +
              '<div>' +
                '<span class="meta-label">NOMOR PESANAN</span>' +
                '<div class="mono">' + U.esc(order.number) + '</div>' +
              '</div>' +
              '<div class="text-right">' +
                '<span class="meta-label">BATAS BAYAR</span>' +
                '<div class="mono tabular" id="sim-countdown">' + U.formatCountdown(order.paymentDueAt) + '</div>' +
              '</div>' +
              '<div class="text-right">' +
                '<span class="meta-label">NOMINAL</span>' +
                '<div class="mono tabular" style="font-size:18px;">' + U.formatRupiah(order.total) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="stack-2">' +
              '<span class="meta-label">PILIH KANAL PEMBAYARAN</span>' +
              '<div class="option-grid" id="sim-channels">' +
                channels.map(function (ch) {
                  var sel = ch.code === selectedChannel;
                  return (
                    '<button type="button" class="option-card' + (sel ? ' is-selected' : '') + '" data-channel="' + U.esc(ch.code) + '" aria-checked="' + sel + '">' +
                      '<strong style="font-weight:500;">' + U.esc(ch.title) + '</strong>' +
                      '<span class="text-dim" style="font-size:12px;">' + U.esc(ch.desc) + '</span>' +
                    '</button>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
            '<div id="sim-feedback" class="banner hidden" role="status"></div>' +
          '</div>',
        footerHtml:
          '<button type="button" class="btn btn-danger" data-sim-outcome="failed">Simulasikan gagal</button>' +
          '<button type="button" class="btn btn-secondary" data-sim-outcome="expired">Simulasikan kedaluwarsa</button>' +
          '<button type="button" class="btn btn-primary" data-sim-outcome="success">Simulasikan berhasil</button>',
        onMount: function (panel, close) {
          var simCd = panel.querySelector('#sim-countdown');
          var simTick = setInterval(function () {
            if (!document.body.contains(panel)) {
              clearInterval(simTick);
              return;
            }
            simCd.textContent = U.formatCountdown(order.paymentDueAt);
          }, 1000);

          panel.querySelectorAll('[data-channel]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              selectedChannel = btn.getAttribute('data-channel');
              panel.querySelectorAll('[data-channel]').forEach(function (b) {
                var active = b.getAttribute('data-channel') === selectedChannel;
                b.classList.toggle('is-selected', active);
                b.setAttribute('aria-checked', String(active));
              });
            });
          });

          panel.querySelectorAll('[data-sim-outcome]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var outcome = btn.getAttribute('data-sim-outcome');
              var fb = panel.querySelector('#sim-feedback');
              try {
                var res = Store.Payments.recordSimulation(user.id, order.id, selectedChannel, outcome);
                Layout.refreshCounts();
                if (outcome === 'success') {
                  clearInterval(simTick);
                  close();
                  U.toast('Pembayaran berhasil dicatat (' + res.attempt.id + ').', 'ok');
                  window.location.href = 'pesanan-detail.html?id=' + encodeURIComponent(order.id);
                  return;
                }
                fb.className = 'banner ' + (outcome === 'failed' ? 'banner--err' : 'banner--warn');
                fb.textContent = 'Percobaan ' + res.attempt.id + ' (' + selectedChannel + ') tercatat sebagai ' +
                  (outcome === 'failed' ? 'GAGAL' : 'KEDALUWARSA') + '. Status pesanan tetap sehingga Anda dapat mencoba kembali.';
                fb.classList.remove('hidden');
                render();
              } catch (err) {
                fb.className = 'banner banner--err';
                fb.textContent = err.message;
                fb.classList.remove('hidden');
              }
            });
          });
        }
      });
    }

    var selectedMethod = 'simulation';
    var selectedBankId = '';
    var proofDataUrl = '';

    function render() {
      clearTimer();
      var st = Store.getState();
      var order = orderKey ? Store.Orders.getById(orderKey) : null;

      if (!order || order.userId !== user.id) {
        root.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Pesanan tidak ditemukan atau bukan milik akun ini.</p>' +
            '<a href="pesanan.html" class="btn btn-primary">Lihat daftar pesanan</a>' +
          '</div>';
        return;
      }

      var canPay = ['pending_payment', 'awaiting_verification'].indexOf(order.status) !== -1;
      if (!canPay) {
        root.innerHTML =
          '<div class="card card-pad-lg stack-4">' +
            '<div class="row-between">' +
              '<span class="mono">' + U.esc(order.number) + '</span>' +
              U.renderStatusPill(order.status) +
            '</div>' +
            '<p style="margin:0;">Pesanan dengan status ini tidak dapat dibayar lagi.</p>' +
            '<div><a href="pesanan-detail.html?id=' + encodeURIComponent(order.id) + '" class="btn btn-primary">Buka detail pesanan</a></div>' +
          '</div>';
        return;
      }

      var settings = st.settings || { enableSimulation: true, enableManualTransfer: true };
      var banks = st.bankAccounts.filter(function (b) { return b.active; });
      if (!selectedBankId && banks[0]) selectedBankId = banks[0].id;
      if (!settings.enableSimulation && settings.enableManualTransfer) selectedMethod = 'manual_transfer';

      var attempts = st.payments.filter(function (p) { return p.orderId === order.id; });
      var attemptsHtml = attempts.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Kanal</th><th class="num">Nominal</th><th>Status</th><th>Waktu</th></tr></thead><tbody>' +
            attempts.map(function (a) {
              return '<tr><td>' + U.esc(a.id) + '</td><td>' + U.esc(a.channel) + '</td><td class="num">' + U.formatRupiah(a.amount) + '</td><td>' + U.renderPaymentStatusPill(a.status) + '</td><td>' + U.formatDateTimeWIB(a.at) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>'
        : '<p class="text-dim" style="margin:0;">Belum ada percobaan pembayaran.</p>';

      root.innerHTML =
        '<div class="grid-12">' +
          '<div class="col-8 stack-6">' +
            (order.transferRejectedReason
              ? '<div class="banner banner--err"><span>Bukti transfer sebelumnya ditolak admin: <strong>' + U.esc(order.transferRejectedReason) + '</strong>. Unggah bukti baru atau gunakan simulasi online.</span></div>'
              : '') +

            '<section class="card card-pad-lg stack-4">' +
              '<h2 class="h3">Pilih Metode Pembayaran</h2>' +
              '<div class="option-grid">' +
                (settings.enableSimulation
                  ? '<button type="button" class="option-card' + (selectedMethod === 'simulation' ? ' is-selected' : '') + '" data-method="simulation">' +
                      '<strong style="font-weight:500;">Simulasi Pembayaran Online</strong>' +
                      '<span class="text-dim" style="font-size:12px;">QRIS, Virtual Account, E-Wallet, atau Kartu (otomatis terverifikasi).</span>' +
                    '</button>'
                  : '') +
                (settings.enableManualTransfer
                  ? '<button type="button" class="option-card' + (selectedMethod === 'manual_transfer' ? ' is-selected' : '') + '" data-method="manual_transfer">' +
                      '<strong style="font-weight:500;">Transfer Bank Manual</strong>' +
                      '<span class="text-dim" style="font-size:12px;">Transfer ke rekening toko lalu unggah bukti (perlu verifikasi admin).</span>' +
                    '</button>'
                  : '') +
              '</div>' +

              (selectedMethod === 'simulation'
                ? '<div class="stack-3" style="padding-top:12px; border-top:var(--border);">' +
                    '<p class="text-dim" style="margin:0;">Klik tombol di bawah untuk membuka dialog simulasi pembayaran.</p>' +
                    '<div><button type="button" class="btn btn-primary" id="open-sim-btn">' + U.icon('creditCard', 16) + '<span>Bayar sekarang</span></button></div>' +
                  '</div>'
                : '<div class="stack-4" style="padding-top:12px; border-top:var(--border);">' +
                    '<span class="meta-label">Rekening Tujuan Transfer</span>' +
                    '<div class="option-grid">' +
                      banks.map(function (b) {
                        var sel = b.id === selectedBankId;
                        return (
                          '<button type="button" class="option-card' + (sel ? ' is-selected' : '') + '" data-bank="' + U.esc(b.id) + '">' +
                            '<strong style="font-weight:500;">' + U.esc(b.bankName) + '</strong>' +
                            '<span class="mono" style="font-size:15px;">' + U.esc(b.accountNumber) + '</span>' +
                            '<span class="text-dim" style="font-size:12px;">a.n. ' + U.esc(b.holderName) + '</span>' +
                          '</button>'
                        );
                      }).join('') +
                    '</div>' +
                    '<div class="field">' +
                      '<label class="field-label" for="proof-file">Unggah Bukti Transfer (JPG/PNG/PDF, maks. 200 KB)</label>' +
                      '<input class="input" id="proof-file" type="file" accept="image/jpeg,image/png,application/pdf">' +
                      '<span id="proof-err" class="field-error hidden"></span>' +
                    '</div>' +
                    (proofDataUrl
                      ? '<div class="card" style="background:var(--surface-2);">' +
                          '<span class="meta-label">Pratinjau Berkas Terpilih</span>' +
                          (proofDataUrl.indexOf('data:application/pdf') === 0
                            ? '<p class="mono" style="margin:8px 0 0;">Berkas PDF siap dikirim.</p>'
                            : '<img src="' + escAttr(proofDataUrl) + '" alt="Pratinjau bukti transfer" style="max-height:180px; margin-top:8px; object-fit:contain;">') +
                        '</div>'
                      : '') +
                    '<div><button type="button" class="btn btn-primary" id="submit-transfer-btn">Kirim bukti transfer</button></div>' +
                  '</div>') +
            '</section>' +

            '<section class="card card-pad-lg stack-3">' +
              '<span class="meta-label">Riwayat Percobaan Pembayaran</span>' +
              attemptsHtml +
            '</section>' +
          '</div>' +

          '<div class="col-4">' +
            '<div class="card card-pad-lg stack-4">' +
              '<div class="row-between">' +
                '<span class="meta-label">PESANAN</span>' +
                U.renderStatusPill(order.status) +
              '</div>' +
              '<div class="mono" style="font-size:15px;">' + U.esc(order.number) + '</div>' +
              '<hr class="divider">' +
              '<div class="stack-1">' +
                '<span class="meta-label">BATAS WAKTU BAYAR</span>' +
                '<div class="metric-xl" id="pay-countdown" style="font-size:28px;">' + U.formatCountdown(order.paymentDueAt) + '</div>' +
                '<span class="mono text-dim" style="font-size:11px;">' + U.formatDateTimeWIB(order.paymentDueAt) + '</span>' +
              '</div>' +
              '<hr class="divider">' +
              '<div class="row-between"><span class="text-dim">Subtotal</span><span class="mono tabular">' + U.formatRupiah(order.subtotal) + '</span></div>' +
              '<div class="row-between"><span class="text-dim">Ongkos kirim</span><span class="mono tabular">' + U.formatRupiah(order.shippingFee) + '</span></div>' +
              '<div class="row-between"><span class="text-dim">Diskon</span><span class="mono tabular">-' + U.formatRupiah(order.discount) + '</span></div>' +
              '<div class="row-between" style="padding-top:8px; border-top:var(--border);">' +
                '<span class="h3">Total Tagihan</span>' +
                '<span class="mono tabular" style="font-size:20px;">' + U.formatRupiah(order.total) + '</span>' +
              '</div>' +
              '<a href="pesanan-detail.html?id=' + encodeURIComponent(order.id) + '" class="btn btn-secondary" style="width:100%;">Lihat detail pesanan</a>' +
            '</div>' +
          '</div>' +
        '</div>';

      function escAttr(s) { return U.esc(s); }

      var cdEl = document.getElementById('pay-countdown');
      countdownInterval = setInterval(function () {
        if (cdEl) cdEl.textContent = U.formatCountdown(order.paymentDueAt);
      }, 1000);

      root.querySelectorAll('[data-method]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedMethod = btn.getAttribute('data-method');
          render();
        });
      });

      root.querySelectorAll('[data-bank]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedBankId = btn.getAttribute('data-bank');
          render();
        });
      });

      var openSimBtn = document.getElementById('open-sim-btn');
      if (openSimBtn) {
        openSimBtn.addEventListener('click', function () {
          openSimulationDialog(order);
        });
      }

      var fileInput = document.getElementById('proof-file');
      if (fileInput) {
        fileInput.addEventListener('change', function () {
          var errEl = document.getElementById('proof-err');
          errEl.classList.add('hidden');
          var f = fileInput.files && fileInput.files[0];
          if (!f) return;
          U.readFileDataUrl(f, {
            maxKb: 200,
            accept: ['image/jpeg', 'image/png', 'application/pdf']
          }).then(function (dataUrl) {
            proofDataUrl = dataUrl;
            render();
          }).catch(function (err) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
            fileInput.value = '';
          });
        });
      }

      var submitTransferBtn = document.getElementById('submit-transfer-btn');
      if (submitTransferBtn) {
        submitTransferBtn.addEventListener('click', function () {
          try {
            Store.Payments.submitManualTransfer(user.id, order.id, selectedBankId, proofDataUrl);
            Layout.refreshCounts();
            U.toast('Bukti transfer dikirim. Menunggu verifikasi admin.', 'ok');
            window.location.href = 'pesanan-detail.html?id=' + encodeURIComponent(order.id);
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      }
    }

    render();
  };
})();
