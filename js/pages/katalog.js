(function () {
  'use strict';

  window.onPageReady = function () {
    document.getElementById('search-icon-slot').innerHTML = U.icon('search', 16);

    var searchEl = document.getElementById('cat-search');
    var catEl = document.getElementById('cat-category');
    var minEl = document.getElementById('cat-min');
    var maxEl = document.getElementById('cat-max');
    var sortEl = document.getElementById('cat-sort');
    var gridEl = document.getElementById('catalog-grid');
    var countEl = document.getElementById('catalog-count');
    var pagEl = document.getElementById('catalog-pagination');
    var pillsEl = document.getElementById('category-pills');

    var activeCats = Store.Catalog.getCategories(true);
    activeCats.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      catEl.appendChild(opt);
    });

    var currentPage = Number(U.getParam('page') || 1);
    if (U.getParam('category')) catEl.value = U.getParam('category');
    if (U.getParam('q')) searchEl.value = U.getParam('q');
    if (U.getParam('sort')) sortEl.value = U.getParam('sort');

    function renderCategoryPills() {
      var html = '<button type="button" class="seg-btn' + (!catEl.value ? ' is-active' : '') + '" data-cat="">Semua</button>';
      activeCats.forEach(function (c) {
        html += '<button type="button" class="seg-btn' + (catEl.value === c.id ? ' is-active' : '') + '" data-cat="' + U.esc(c.id) + '">' + U.esc(c.name) + '</button>';
      });
      pillsEl.innerHTML = html;
      pillsEl.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          catEl.value = btn.getAttribute('data-cat');
          currentPage = 1;
          render();
        });
      });
    }

    function render() {
      renderCategoryPills();
      var res = Store.Catalog.query({
        search: searchEl.value,
        categoryId: catEl.value,
        minPrice: minEl.value,
        maxPrice: maxEl.value,
        sort: sortEl.value,
        page: currentPage,
        perPage: 12
      });

      countEl.textContent = res.total + ' produk ditemukan';

      if (!res.items.length) {
        gridEl.className = '';
        gridEl.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Tidak ada produk yang cocok dengan kriteria pencarian Anda.</p>' +
            '<button type="button" class="btn btn-secondary" id="empty-reset-btn">Atur ulang filter</button>' +
          '</div>';
        document.getElementById('empty-reset-btn').addEventListener('click', resetFilters);
        pagEl.innerHTML = '';
        return;
      }

      gridEl.className = 'product-grid';
      gridEl.innerHTML = res.items.map(function (p) {
        return Layout.renderProductCard(p);
      }).join('');

      // Pagination
      if (res.totalPages <= 1) {
        pagEl.innerHTML = '<span class="meta-label">Halaman 1 dari 1</span>';
      } else {
        var btns = '';
        for (var i = 1; i <= res.totalPages; i++) {
          btns += '<button type="button" class="seg-btn' + (i === res.page ? ' is-active' : '') + '" data-page="' + i + '">' + i + '</button>';
        }
        pagEl.innerHTML =
          '<span class="meta-label">Halaman ' + res.page + ' dari ' + res.totalPages + '</span>' +
          '<div class="segmented">' + btns + '</div>';
        pagEl.querySelectorAll('[data-page]').forEach(function (b) {
          b.addEventListener('click', function () {
            currentPage = Number(b.getAttribute('data-page'));
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        });
      }
    }

    function resetFilters() {
      searchEl.value = '';
      catEl.value = '';
      minEl.value = '';
      maxEl.value = '';
      sortEl.value = 'newest';
      currentPage = 1;
      render();
    }

    [searchEl, minEl, maxEl].forEach(function (el) {
      el.addEventListener('input', function () {
        currentPage = 1;
        render();
      });
    });
    [catEl, sortEl].forEach(function (el) {
      el.addEventListener('change', function () {
        currentPage = 1;
        render();
      });
    });
    document.getElementById('catalog-filter-form').addEventListener('submit', function (e) {
      e.preventDefault();
      currentPage = 1;
      render();
    });
    document.getElementById('cat-reset-btn').addEventListener('click', resetFilters);

    render();
  };
})();
