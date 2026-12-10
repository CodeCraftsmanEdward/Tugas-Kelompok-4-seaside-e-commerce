(function () {
  'use strict';

  window.onPageReady = function () {
    var root = document.getElementById('product-detail-root');
    var slug = U.getParam('slug');
    var product = slug ? Store.Catalog.getBySlug(slug) : null;

    if (!product || product.status === 'draft') {
      root.innerHTML =
        '<div class="empty-state">' +
          '<p style="margin:0;">Produk tidak ditemukan atau tidak lagi tersedia.</p>' +
          '<a href="katalog.html" class="btn btn-primary">Jelajahi katalog</a>' +
        '</div>';
      return;
    }

    document.title = product.name + ' — SeaSide';
    var st = Store.getState();
    var user = Store.getSession();
    var cat = st.categories.find(function (c) { return c.id === product.categoryId; });
    var stats = Store.Catalog.getProductStats(product.id, st);
    var lowThreshold = Number((st.settings && st.settings.lowStockThreshold) || 5);
    var isWished = user && user.role === 'user' ? Store.Wishlist.has(user.id, product.id) : false;

    var stockPill = '';
    if (product.status === 'archived') {
      stockPill = '<span class="status-pill status-pill--err"><span class="status-icon">' + U.icon('x', 13) + '</span><span>Diarsipkan</span></span>';
    } else if (product.stock <= 0) {
      stockPill = '<span class="status-pill status-pill--err"><span class="status-icon">' + U.icon('x', 13) + '</span><span>Stok habis</span></span>';
    } else if (product.stock <= lowThreshold) {
      stockPill = '<span class="status-pill status-pill--warn"><span class="status-icon">' + U.icon('alert', 13) + '</span><span>Tersisa ' + product.stock + '</span></span>';
    } else {
      stockPill = '<span class="status-pill status-pill--ok"><span class="status-icon">' + U.icon('check', 13) + '</span><span>Tersedia (' + product.stock + ' unit)</span></span>';
    }

    var reviews = st.reviews.filter(function (r) { return r.productId === product.id && !r.hidden; });

    var reviewsHtml = reviews.length
      ? reviews.map(function (r) {
          var stars = '';
          for (var i = 0; i < 5; i++) stars += i < r.rating ? '★' : '☆';
          return (
            '<div class="card stack-2">' +
              '<div class="row-between">' +
                '<span class="mono">' + stars + ' <span class="text-dim">(' + r.rating + '/5)</span></span>' +
                '<span class="meta-label">' + U.formatDateWIB(r.createdAt) + '</span>' +
              '</div>' +
              '<p style="margin:0;">' + U.esc(r.comment) + '</p>' +
              '<span class="meta-label">Oleh ' + U.esc(r.userName) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<div class="card text-dim">Belum ada ulasan untuk produk ini. Ulasan dapat ditulis setelah pesanan selesai.</div>';

    var canBuy = product.status === 'active' && product.stock > 0 && (!user || user.role === 'user');

    root.innerHTML =
      '<div class="grid-12">' +
        '<div class="col-6">' +
          '<div class="card" style="background:var(--surface-2); aspect-ratio:4/3; display:flex; align-items:center; justify-content:center; padding:24px;">' +
            U.productMediaHtml(product) +
          '</div>' +
        '</div>' +
        '<div class="col-6 stack-4">' +
          '<div class="row-between">' +
            '<span class="tag-pill">' + U.esc(cat ? cat.name : 'Umum') + '</span>' +
            '<span class="mono text-dim">SKU: ' + U.esc(product.sku) + '</span>' +
          '</div>' +
          '<h1 class="h2">' + U.esc(product.name) + '</h1>' +
          '<div class="row" style="gap:16px;">' +
            '<span class="metric-xl" style="font-size:32px;">' + U.formatRupiah(product.price) + '</span>' +
            stockPill +
          '</div>' +
          '<div class="widget-grid">' +
            '<div class="widget">' +
              '<span class="meta-label">BERAT SATUAN</span>' +
              '<div class="mono tabular" style="font-size:16px; margin-top:4px;">' + U.formatNumber(product.weightGram) + ' g</div>' +
            '</div>' +
            '<div class="widget">' +
              '<span class="meta-label">RATA-RATA RATING</span>' +
              '<div class="mono tabular" style="font-size:16px; margin-top:4px;">' +
                (stats.reviewCount ? '★ ' + stats.avgRating.toFixed(1) + ' / 5 (' + stats.reviewCount + ')' : 'Belum ada') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<p class="prose" style="margin:0;">' + U.esc(product.description) + '</p>' +
          '<hr class="divider">' +
          '<div class="row">' +
            '<div class="field" style="width:110px;">' +
              '<label class="field-label" for="prod-qty">Jumlah</label>' +
              '<input class="input mono" id="prod-qty" type="number" min="1" max="' + Math.max(1, product.stock) + '" value="1" ' + (canBuy ? '' : 'disabled') + '>' +
            '</div>' +
            '<div class="row" style="margin-top:18px;">' +
              '<button type="button" class="btn btn-primary" id="add-cart-btn" ' + (canBuy ? '' : 'disabled') + '>' +
                U.icon('cart', 16) +
                '<span>' + (product.stock <= 0 ? 'Stok habis' : 'Tambah ke keranjang') + '</span>' +
              '</button>' +
              '<button type="button" class="btn btn-secondary" id="toggle-wish-btn">' +
                U.icon('heart', 16) +
                '<span id="wish-label">' + (isWished ? 'Tersimpan di wishlist' : 'Simpan ke wishlist') + '</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<section class="section-space stack-4">' +
        '<div class="row-between">' +
          '<h2 class="h3">Ulasan Pembeli (' + reviews.length + ')</h2>' +
          '<span class="mono text-dim">' + (stats.reviewCount ? '★ ' + stats.avgRating.toFixed(1) + ' dari 5' : '') + '</span>' +
        '</div>' +
        '<div class="stack-3">' + reviewsHtml + '</div>' +
      '</section>';

    var addBtn = document.getElementById('add-cart-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (!user) {
          window.location.href = 'login.html?next=' + encodeURIComponent('produk.html?slug=' + product.slug);
          return;
        }
        var qty = Number(document.getElementById('prod-qty').value);
        try {
          Store.Cart.add(user.id, product.id, qty);
          Layout.refreshCounts();
          U.toast('Produk ditambahkan ke keranjang.', 'ok');
        } catch (err) {
          U.toast(err.message, 'err');
        }
      });
    }

    var wishBtn = document.getElementById('toggle-wish-btn');
    if (wishBtn) {
      wishBtn.addEventListener('click', function () {
        if (!user) {
          window.location.href = 'login.html?next=' + encodeURIComponent('produk.html?slug=' + product.slug);
          return;
        }
        if (user.role === 'admin') {
          U.toast('Admin tidak menggunakan wishlist pembeli.', 'warn');
          return;
        }
        var added = Store.Wishlist.toggle(user.id, product.id);
        document.getElementById('wish-label').textContent = added ? 'Tersimpan di wishlist' : 'Simpan ke wishlist';
        U.toast(added ? 'Disimpan ke wishlist.' : 'Dihapus dari wishlist.', 'ok');
      });
    }
  };
})();
