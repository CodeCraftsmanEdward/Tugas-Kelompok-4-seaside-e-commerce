(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) return;
    var root = document.getElementById('checkout-root');
    var items = Store.Cart.getItems(user.id);

    if (!items.length) {
      root.innerHTML =
        '<div class="empty-state">' +
          '<p style="margin:0;">Keranjang Anda kosong. Tambahkan produk sebelum checkout.</p>' +
          '<a href="katalog.html" class="btn btn-primary">Jelajahi katalog</a>' +
        '</div>';
      return;
    }

    var state = Store.getState();
    var addresses = Store.Profile.listAddresses(user.id);
    var couriers = state.couriers.filter(function (c) { return c.active; });

    var primaryAddr = addresses.find(function (a) { return a.isPrimary; }) || addresses[0];
    var selectedAddrId = primaryAddr ? primaryAddr.id : '';
    var selectedCourier = couriers[0] ? couriers[0].code : '';
    var appliedVoucherCode = '';
    var appliedDiscount = 0;
    var voucherMsg = '';
    var noteValue = '';

    function calcTotals() {
      var subtotal = items.reduce(function (s, it) { return s + it.product.price * it.qty; }, 0);
      var weight = items.reduce(function (s, it) { return s + it.product.weightGram * it.qty; }, 0);
      var courier = couriers.find(function (c) { return c.code === selectedCourier; });
      var shippingFee = Store.Orders.calcShipping(items, courier);
      var total = Math.max(0, subtotal - appliedDiscount) + shippingFee;
      return { subtotal: subtotal, weight: weight, shippingFee: shippingFee, total: total, courier: courier };
    }

    function openAddAddressModal() {
      U.openModal({
        title: 'Tambah Alamat Pengiriman',
        bodyHtml:
          '<form id="chk-addr-form" class="stack-3">' +
            '<div class="field"><label class="field-label" for="ca-rec">Nama Penerima</label><input class="input" id="ca-rec" value="' + U.esc(user.fullName) + '" required></div>' +
            '<div class="field"><label class="field-label" for="ca-phone">Telepon</label><input class="input mono" id="ca-phone" value="' + U.esc(user.phone) + '" required></div>' +
            '<div class="grid-12" style="gap:12px;">' +
              '<div class="col-6 field"><label class="field-label" for="ca-prov">Provinsi</label><input class="input" id="ca-prov" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="ca-city">Kota/Kab</label><input class="input" id="ca-city" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="ca-dist">Kecamatan</label><input class="input" id="ca-dist" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="ca-post">Kode Pos</label><input class="input mono" id="ca-post" maxlength="5" required></div>' +
            '</div>' +
            '<div class="field"><label class="field-label" for="ca-full">Alamat Lengkap</label><textarea class="textarea" id="ca-full" rows="2" required></textarea></div>' +
            '<div id="ca-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;">' +
              '<button type="submit" class="btn btn-primary">Simpan alamat</button>' +
            '</div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#chk-addr-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              var saved = Store.Profile.saveAddress(user.id, {
                recipient: panel.querySelector('#ca-rec').value,
                phone: panel.querySelector('#ca-phone').value,
                province: panel.querySelector('#ca-prov').value,
                city: panel.querySelector('#ca-city').value,
                district: panel.querySelector('#ca-dist').value,
                postalCode: panel.querySelector('#ca-post').value,
                fullAddress: panel.querySelector('#ca-full').value,
                isPrimary: addresses.length === 0
              });
              addresses = Store.Profile.listAddresses(user.id);
              selectedAddrId = saved.id;
              close();
              render();
              U.toast('Alamat ditambahkan.', 'ok');
            } catch (err) {
              var errEl = panel.querySelector('#ca-err');
              errEl.textContent = err.message;
              errEl.classList.remove('hidden');
            }
          });
        }
      });
    }

    function render() {
      var sums = calcTotals();
      var kgRounded = Math.max(1, Math.ceil(sums.weight / 1000));

      var addrHtml = addresses.length
        ? addresses.map(function (a) {
            var sel = a.id === selectedAddrId;
            return (
              '<button type="button" class="option-card' + (sel ? ' is-selected' : '') + '" data-addr="' + U.esc(a.id) + '" aria-checked="' + sel + '">' +
                '<div class="row-between">' +
                  '<strong style="font-weight:500;">' + U.esc(a.recipient) + '</strong>' +
                  (a.isPrimary ? '<span class="tag-pill">Utama</span>' : '') +
                '</div>' +
                '<span class="mono text-dim" style="font-size:11px;">' + U.esc(a.phone) + '</span>' +
                '<span>' + U.esc(a.fullAddress) + ', ' + U.esc(a.district) + ', ' + U.esc(a.city) + ', ' + U.esc(a.province) + ' ' + U.esc(a.postalCode) + '</span>' +
              '</button>'
            );
          }).join('')
        : '<div class="banner banner--warn">Belum ada alamat pengiriman. Tambahkan alamat terlebih dahulu.</div>';

      var courierHtml = couriers.map(function (c) {
        var sel = c.code === selectedCourier;
        var fee = Store.Orders.calcShipping(items, c);
        return (
          '<button type="button" class="option-card' + (sel ? ' is-selected' : '') + '" data-courier="' + U.esc(c.code) + '" aria-checked="' + sel + '">' +
            '<div class="row-between">' +
              '<strong style="font-weight:500;">' + U.esc(c.name) + '</strong>' +
              '<span class="mono tabular">' + U.formatRupiah(fee) + '</span>' +
            '</div>' +
            '<span class="meta-label">Estimasi: ' + U.esc(c.estimate) + '</span>' +
            '<span class="text-dim" style="font-size:12px;">Dasar ' + U.formatRupiah(c.baseFee) + ' + ' + U.formatRupiah(c.perKgFee) + '/kg (' + kgRounded + ' kg)</span>' +
          '</button>'
        );
      }).join('');

      var itemLines = items.map(function (it) {
        return (
          '<div class="row-between">' +
            '<span>' + U.esc(it.product.name) + ' <span class="mono text-dim">×' + it.qty + '</span></span>' +
            '<span class="mono tabular">' + U.formatRupiah(it.product.price * it.qty) + '</span>' +
          '</div>'
        );
      }).join('');

      root.innerHTML =
        '<div class="grid-12">' +
          '<div class="col-8 stack-6">' +
            '<section class="card card-pad-lg stack-4">' +
              '<div class="row-between">' +
                '<h2 class="h3">1. Alamat Tujuan</h2>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="chk-add-addr">' + U.icon('plus', 14) + '<span>Tambah alamat</span></button>' +
              '</div>' +
              '<div class="option-grid">' + addrHtml + '</div>' +
            '</section>' +

            '<section class="card card-pad-lg stack-4">' +
              '<h2 class="h3">2. Metode Pengiriman</h2>' +
              '<div class="option-grid">' + courierHtml + '</div>' +
            '</section>' +

            '<section class="card card-pad-lg stack-4">' +
              '<h2 class="h3">3. Voucher &amp; Catatan</h2>' +
              '<div class="row" style="align-items:flex-end;">' +
                '<div class="field" style="flex:1 1 220px;">' +
                  '<label class="field-label" for="chk-voucher">Kode Voucher (Opsional)</label>' +
                  '<input class="input mono" id="chk-voucher" type="text" value="' + U.esc(appliedVoucherCode) + '" placeholder="PANTAI15 atau OMBAK25">' +
                '</div>' +
                '<button type="button" class="btn btn-secondary" id="apply-voucher-btn">Terapkan</button>' +
                (appliedVoucherCode ? '<button type="button" class="btn btn-secondary" id="clear-voucher-btn">Hapus</button>' : '') +
              '</div>' +
              (voucherMsg ? '<div class="mono" style="font-size:12px; color:' + (appliedDiscount > 0 ? 'var(--ok)' : 'var(--err)') + ';">' + U.esc(voucherMsg) + '</div>' : '') +
              '<div class="field">' +
                '<label class="field-label" for="chk-note">Catatan Pesanan (Opsional)</label>' +
                '<textarea class="textarea" id="chk-note" rows="2" placeholder="Instruksi pengemasan atau patokan alamat">' + U.esc(noteValue) + '</textarea>' +
              '</div>' +
            '</section>' +
          '</div>' +

          '<div class="col-4">' +
            '<div class="card card-pad-lg stack-4">' +
              '<span class="meta-label">Ringkasan Tagihan</span>' +
              '<div class="stack-2">' + itemLines + '</div>' +
              '<hr class="divider">' +
              '<div class="row-between"><span class="text-dim">Total berat</span><span class="mono tabular">' + U.formatNumber(sums.weight) + ' g (' + kgRounded + ' kg)</span></div>' +
              '<div class="row-between"><span class="text-dim">Subtotal barang</span><span class="mono tabular">' + U.formatRupiah(sums.subtotal) + '</span></div>' +
              '<div class="row-between"><span class="text-dim">Ongkos kirim (' + U.esc(sums.courier ? sums.courier.name : '-') + ')</span><span class="mono tabular">' + U.formatRupiah(sums.shippingFee) + '</span></div>' +
              '<div class="row-between"><span class="text-dim">Diskon voucher</span><span class="mono tabular">-' + U.formatRupiah(appliedDiscount) + '</span></div>' +
              '<hr class="divider">' +
              '<div class="row-between">' +
                '<span class="h3">Total</span>' +
                '<span class="metric-xl" style="font-size:24px;">' + U.formatRupiah(sums.total) + '</span>' +
              '</div>' +
              '<div id="chk-error" class="banner banner--err hidden" role="alert"></div>' +
              '<button type="button" class="btn btn-primary" id="place-order-btn" style="width:100%;">Buat pesanan</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-addr]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedAddrId = btn.getAttribute('data-addr');
          render();
        });
      });

      root.querySelectorAll('[data-courier]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedCourier = btn.getAttribute('data-courier');
          render();
        });
      });

      document.getElementById('chk-add-addr').addEventListener('click', openAddAddressModal);

      var noteInput = document.getElementById('chk-note');
      noteInput.addEventListener('input', function () {
        noteValue = noteInput.value;
      });

      document.getElementById('apply-voucher-btn').addEventListener('click', function () {
        var code = document.getElementById('chk-voucher').value;
        var res = Store.Orders.validateVoucher(code, sums.subtotal, user.id);
        if (res.valid) {
          appliedVoucherCode = res.voucher.code;
          appliedDiscount = res.discount;
          voucherMsg = res.message;
        } else {
          appliedVoucherCode = code.trim().toUpperCase();
          appliedDiscount = 0;
          voucherMsg = res.message;
        }
        render();
      });

      var clearBtn = document.getElementById('clear-voucher-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          appliedVoucherCode = '';
          appliedDiscount = 0;
          voucherMsg = '';
          render();
        });
      }

      document.getElementById('place-order-btn').addEventListener('click', function () {
        var errEl = document.getElementById('chk-error');
        errEl.classList.add('hidden');
        try {
          var order = Store.Orders.createOrder(user.id, {
            addressId: selectedAddrId,
            courierCode: selectedCourier,
            voucherCode: appliedDiscount > 0 ? appliedVoucherCode : '',
            note: noteValue
          });
          Layout.refreshCounts();
          U.toast('Pesanan ' + order.number + ' berhasil dibuat.', 'ok');
          window.location.href = 'pembayaran.html?order=' + encodeURIComponent(order.number);
        } catch (err) {
          errEl.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
          errEl.classList.remove('hidden');
        }
      });
    }

    render();
  };
})();
