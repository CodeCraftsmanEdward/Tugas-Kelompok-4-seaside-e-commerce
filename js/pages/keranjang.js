(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) return;
    var root = document.getElementById('cart-root');

    function render() {
      var items = Store.Cart.getItems(user.id);
      Layout.refreshCounts();

      if (!items.length) {
        root.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Keranjang belanja masih kosong. Jelajahi katalog untuk memilih produk.</p>' +
            '<a href="katalog.html" class="btn btn-primary">Jelajahi katalog</a>' +
          '</div>';
        return;
      }

      var subtotal = 0;
      var totalWeight = 0;
      var rowsHtml = items.map(function (entry) {
        var p = entry.product;
        var lineTotal = p.price * entry.qty;
        subtotal += lineTotal;
        totalWeight += p.weightGram * entry.qty;
        return (
          '<tr>' +
            '<td>' +
              '<a href="produk.html?slug=' + encodeURIComponent(p.slug) + '" style="font-family:var(--font-display); font-size:14px;">' + U.esc(p.name) + '</a>' +
              '<div class="meta-label">SKU: ' + U.esc(p.sku) + ' • Stok: ' + p.stock + '</div>' +
            '</td>' +
            '<td class="num">' + U.formatRupiah(p.price) + '</td>' +
            '<td>' +
              '<div class="row" style="gap:4px; flex-wrap:nowrap;">' +
                '<button type="button" class="btn-icon" data-dec="' + U.esc(p.id) + '" aria-label="Kurangi jumlah">' + U.icon('minus', 14) + '</button>' +
                '<span class="mono tabular" style="min-width:28px; text-align:center;">' + entry.qty + '</span>' +
                '<button type="button" class="btn-icon" data-inc="' + U.esc(p.id) + '" aria-label="Tambah jumlah">' + U.icon('plus', 14) + '</button>' +
              '</div>' +
            '</td>' +
            '<td class="num">' + U.formatRupiah(lineTotal) + '</td>' +
            '<td>' +
              '<button type="button" class="btn-icon" data-rem="' + U.esc(p.id) + '" aria-label="Hapus item">' + U.icon('trash', 14) + '</button>' +
            '</td>' +
          '</tr>'
        );
      }).join('');

      var kgRounded = Math.max(1, Math.ceil(totalWeight / 1000));

      root.innerHTML =
        '<div class="grid-12">' +
          '<div class="col-8">' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead>' +
                  '<tr>' +
                    '<th>Produk</th>' +
                    '<th class="num">Harga</th>' +
                    '<th>Jumlah</th>' +
                    '<th class="num">Subtotal</th>' +
                    '<th>Aksi</th>' +
                  '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="col-4">' +
            '<div class="card card-pad-lg stack-4">' +
              '<span class="meta-label">Ringkasan Keranjang</span>' +
              '<div class="row-between">' +
                '<span class="text-dim">Total berat</span>' +
                '<span class="mono tabular">' + U.formatNumber(totalWeight) + ' g (' + kgRounded + ' kg)</span>' +
              '</div>' +
              '<div class="row-between">' +
                '<span class="text-dim">Subtotal produk</span>' +
                '<span class="mono tabular" style="font-size:18px;">' + U.formatRupiah(subtotal) + '</span>' +
              '</div>' +
              '<p class="text-dim" style="margin:0; font-size:12px;">Ongkos kirim dan kode voucher dihitung pada langkah checkout.</p>' +
              '<a href="checkout.html" class="btn btn-primary" style="width:100%;">Lanjut ke checkout</a>' +
              '<a href="katalog.html" class="btn btn-secondary" style="width:100%;">Tambah produk lain</a>' +
            '</div>' +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-dec]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-dec');
          var cur = items.find(function (x) { return x.product.id === id; });
          try {
            Store.Cart.updateQty(user.id, id, (cur ? cur.qty : 1) - 1);
            render();
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      });

      root.querySelectorAll('[data-inc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-inc');
          var cur = items.find(function (x) { return x.product.id === id; });
          try {
            Store.Cart.updateQty(user.id, id, (cur ? cur.qty : 0) + 1);
            render();
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      });

      root.querySelectorAll('[data-rem]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Store.Cart.remove(user.id, btn.getAttribute('data-rem'));
          U.toast('Item dihapus dari keranjang.', 'ok');
          render();
        });
      });
    }

    render();
  };
})();
