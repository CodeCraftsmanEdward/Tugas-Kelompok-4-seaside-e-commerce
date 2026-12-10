(function () {
  'use strict';

  window.onPageReady = function () {
    var st = Store.getState();

    // Categories
    var catWrap = document.getElementById('home-categories');
    var activeCats = Store.Catalog.getCategories(true);
    catWrap.innerHTML = activeCats.map(function (c) {
      var count = st.products.filter(function (p) { return p.status === 'active' && p.categoryId === c.id; }).length;
      return (
        '<a href="katalog.html?category=' + encodeURIComponent(c.id) + '" class="col-3 card stack-3" style="transition: background-color 140ms ease-out;">' +
          '<div class="row-between">' +
            '<span class="meta-label">KATEGORI</span>' +
            '<span class="mono text-dim" style="font-size:11px;">' + count + ' produk</span>' +
          '</div>' +
          '<div class="h3">' + U.esc(c.name) + '</div>' +
          '<span class="mini-link" style="align-self:flex-start;">Lihat produk ' + U.icon('arrowRight', 12) + '</span>' +
        '</a>'
      );
    }).join('');

    // Featured 4 active products
    var featWrap = document.getElementById('home-featured');
    var featured = Store.Catalog.query({ perPage: 4, page: 1, sort: 'newest' }).items;
    featWrap.innerHTML = featured.map(function (p) {
      return Layout.renderProductCard(p);
    }).join('');

    // Latest 3 visible reviews
    var revWrap = document.getElementById('home-reviews');
    var reviews = st.reviews.filter(function (r) { return !r.hidden; }).slice(0, 3);
    revWrap.innerHTML = reviews.map(function (r) {
      var prod = st.products.find(function (p) { return p.id === r.productId; });
      var stars = '';
      for (var i = 0; i < 5; i++) stars += i < r.rating ? '★' : '☆';
      var initial = (r.userName || 'P').trim().charAt(0);
      return (
        '<article class="col-4 frame stack-4">' +
          '<div class="row-between">' +
            '<span class="mono" style="letter-spacing:2px;">' + stars + '</span>' +
            '<span class="meta-label">' + U.formatDateWIB(r.createdAt) + '</span>' +
          '</div>' +
          '<p style="margin:0; font-size:15px;">“' + U.esc(r.comment) + '”</p>' +
          '<div class="row" style="margin-top:auto; padding-top:12px; border-top:var(--border);">' +
            '<span class="btn-icon" style="width:32px;height:32px;background:var(--surface-2);color:var(--text);" aria-hidden="true">' + U.esc(initial) + '</span>' +
            '<div class="stack-2" style="gap:2px;">' +
              '<span class="mono" style="font-size:11px;">' + U.esc(r.userName) + '</span>' +
              '<span class="meta-label">' + U.esc(prod ? prod.name : 'Produk SeaSide') + '</span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  };
})();
