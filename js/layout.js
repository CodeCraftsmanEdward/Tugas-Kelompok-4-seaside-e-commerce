(function (global) {
  'use strict';

  // Apply saved theme immediately to avoid flash
  Store.setTheme(Store.getTheme());

  function currentPageName() {
    var path = window.location.pathname || '';
    var parts = path.split('/');
    return parts[parts.length - 1] || 'index.html';
  }

  function currentRelativeUrl() {
    return currentPageName() + (window.location.search || '');
  }

  function enforceAccess() {
    var access = document.body.getAttribute('data-access') || 'public';
    var user = Store.getSession();
    var page = currentPageName();

    if (access === 'user') {
      if (!user) {
        window.location.replace('login.html?next=' + encodeURIComponent(currentRelativeUrl()));
        return false;
      }
      if (user.role === 'admin') {
        window.location.replace('admin-dasbor.html');
        return false;
      }
      if (user.status !== 'active') {
        Store.Auth.logout();
        window.location.replace('login.html');
        return false;
      }
    }

    if (access === 'admin') {
      if (!user || user.role !== 'admin') {
        window.location.replace('login.html?next=' + encodeURIComponent(currentRelativeUrl()));
        return false;
      }
      if (user.mustChangePassword && page !== 'admin-ganti-password.html') {
        window.location.replace('admin-ganti-password.html');
        return false;
      }
    }

    return true;
  }

  function renderHeader() {
    var header = document.getElementById('site-header');
    if (!header) return;

    var user = Store.getSession();
    var page = currentPageName();
    var isAdmin = user && user.role === 'admin';
    var theme = Store.getTheme();

    var navItems = [];
    if (isAdmin) {
      navItems = [
        { href: 'admin-dasbor.html', label: 'Dasbor' },
        { href: 'admin-produk.html', label: 'Produk' },
        { href: 'admin-pesanan.html', label: 'Pesanan' },
        { href: 'admin-pengguna.html', label: 'Pengguna' },
        { href: 'admin-pengaturan.html', label: 'Pengaturan' },
        { href: 'index.html', label: 'Toko' },
        { href: '#whatsapp-contacts', label: 'Kontak' }
      ];
    } else {
      navItems = [
        { href: 'index.html', label: 'Beranda' },
        { href: 'katalog.html', label: 'Katalog' },
        { href: '#whatsapp-contacts', label: 'Kontak' }
      ];
      if (user) {
        navItems.push({ href: 'pesanan.html', label: 'Pesanan' });
        navItems.push({ href: 'akun.html', label: 'Akun' });
      }
    }

    var navHtml = navItems.map(function (it) {
      var active = page === it.href ||
        (it.href === 'pesanan.html' && page === 'pesanan-detail.html') ||
        (it.href === 'katalog.html' && page === 'produk.html');
      return '<a class="nav-link' + (active ? ' is-active' : '') + '" href="' + it.href + '">' + U.esc(it.label) + '</a>';
    }).join('');

    var unread = user ? Store.Notify.unreadCount(user.id) : 0;
    var cartCount = user && !isAdmin ? Store.Cart.count(user.id) : 0;

    var actionsHtml =
      '<button type="button" class="btn-icon" id="theme-toggle-btn" aria-label="Ganti tema terang atau gelap" title="Ganti tema">' +
        U.icon(theme === 'dark' ? 'sun' : 'moon', 16) +
      '</button>';

    if (!isAdmin) {
      var cartHref = user ? 'keranjang.html' : 'login.html?next=keranjang.html';
      actionsHtml +=
        '<a href="' + cartHref + '" class="btn-icon" aria-label="Keranjang belanja" title="Keranjang">' +
          U.icon('cart', 16) +
          '<span id="topbar-cart-badge" class="icon-badge' + (cartCount > 0 ? '' : ' hidden') + '">' + cartCount + '</span>' +
        '</a>';
    }

    if (user) {
      actionsHtml +=
        '<a href="notifikasi.html" class="btn-icon" aria-label="Notifikasi" title="Notifikasi">' +
          U.icon('bell', 16) +
          '<span id="topbar-notif-badge" class="icon-badge' + (unread > 0 ? '' : ' hidden') + '">' + unread + '</span>' +
        '</a>' +
        '<a href="' + (isAdmin ? 'admin-dasbor.html' : 'akun.html') + '" class="mini-link" title="Profil akun">' +
          U.icon('user', 14) +
          '<span>' + U.esc(user.username) + '</span>' +
        '</a>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="logout-btn">Keluar</button>';
    } else {
      actionsHtml +=
        '<a href="login.html" class="btn btn-secondary btn-sm">Masuk</a>' +
        '<a href="daftar.html" class="btn btn-primary btn-sm">Daftar</a>';
    }

    header.innerHTML =
      '<div class="container topbar-inner">' +
        '<a href="' + (isAdmin ? 'admin-dasbor.html' : 'index.html') + '" class="brand-logo">' +
          '<svg class="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/>' +
            '<path d="M4 13c2.5-2 5.5-2 8 0s5.5 2 8 0"/>' +
          '</svg>' +
          '<span>SeaSide</span>' +
        '</a>' +
        '<nav class="topbar-nav" aria-label="Navigasi utama">' + navHtml + '</nav>' +
        '<div class="topbar-actions">' + actionsHtml + '</div>' +
      '</div>';

    var themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = Store.getTheme() === 'dark' ? 'light' : 'dark';
        Store.setTheme(next);
        themeBtn.innerHTML = U.icon(next === 'dark' ? 'sun' : 'moon', 16);
      });
    }

    var logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        Store.Auth.logout();
        window.location.href = 'index.html';
      });
    }
  }

  function renderFooter() {
    var footer = document.getElementById('site-footer');
    if (!footer) return;

    var whatsappContacts = [
      { name: 'Edward', phone: '0857-7481-2775', number: '6285774812775' },
      { name: 'Ariel', phone: '0882-9127-2595', number: '6288291272595' },
      { name: 'Sandy', phone: '0859-5662-5408', number: '6285956625408' }
    ];
    var contactLinksHtml = whatsappContacts.map(function (contact) {
      var message = 'Halo ' + contact.name + ', saya pelanggan SeaSide dan ingin meminta bantuan. Saya ingin bertanya tentang [nama produk atau nomor pesanan]. Pertanyaan atau kendala saya: [jelaskan pertanyaan Anda]. Jika terkait pesanan, nomor pesanan saya: [isi nomor pesanan]. Mohon informasikan ketersediaan produk, cara pemesanan atau pembayaran, maupun status dan pengiriman pesanan saya. Terima kasih.';
      return '<a href="https://wa.me/' + contact.number + '?text=' + encodeURIComponent(message) + '" class="mini-link" target="_blank" rel="noopener noreferrer" aria-label="Hubungi ' + contact.name + ' melalui WhatsApp">' +
        U.esc(contact.name) + ' <span class="text-dim">' + U.esc(contact.phone) + '</span>' +
      '</a>';
    }).join('');

    footer.innerHTML =
      '<div class="container footer-inner">' +
        '<div class="stack-2">' +
          '<div class="row">' +
            '<span class="display" style="font-size:16px;">SeaSide Studios</span>' +
            '<span class="tag-pill">Purwarupa v3.0</span>' +
          '</div>' +
          '<p class="text-dim" style="margin:0; font-size:12px;">' +
            'Aplikasi demo e-commerce statis. Seluruh data dan pembayaran adalah simulasi di penyimpanan peramban Anda.' +
          '</p>' +
        '</div>' +
        '<div class="stack-2 footer-contact" id="whatsapp-contacts">' +
          '<strong>Bantuan pelanggan via WhatsApp</strong>' +
          '<span class="text-dim">Pilih kontak SeaSide untuk bertanya tentang produk, pemesanan, pembayaran, atau status pesanan Anda:</span>' +
          '<div class="row footer-contact-list">' + contactLinksHtml + '</div>' +
        '</div>' +
        '<div class="row">' +
          '<a href="katalog.html" class="mini-link">Katalog</a>' +
          '<a href="login.html" class="mini-link">Masuk</a>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="reset-demo-btn">' +
            U.icon('refresh', 14) +
            '<span>Reset data demo</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    var resetBtn = document.getElementById('reset-demo-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        U.confirmModal({
          title: 'Reset Data Demo',
          message: 'Semua perubahan pesanan, produk, akun baru, dan password admin akan dihapus dan dikembalikan ke data dummy awal. Lanjutkan?',
          confirmText: 'Ya, reset data',
          danger: true
        }).then(function (ok) {
          if (ok) {
            Store.reset();
            U.toast('Data demo dikembalikan ke kondisi awal.', 'ok');
            setTimeout(function () {
              window.location.href = 'index.html';
            }, 350);
          }
        });
      });
    }
  }

  function refreshCounts() {
    var user = Store.getSession();
    var cartBadge = document.getElementById('topbar-cart-badge');
    var notifBadge = document.getElementById('topbar-notif-badge');
    if (cartBadge) {
      var cCount = user && user.role !== 'admin' ? Store.Cart.count(user.id) : 0;
      cartBadge.textContent = String(cCount);
      cartBadge.classList.toggle('hidden', cCount <= 0);
    }
    if (notifBadge) {
      var nCount = user ? Store.Notify.unreadCount(user.id) : 0;
      notifBadge.textContent = String(nCount);
      notifBadge.classList.toggle('hidden', nCount <= 0);
    }
  }

  function renderProductCard(product, opts) {
    opts = opts || {};
    var st = Store.getState();
    var lowThreshold = Number((st.settings && st.settings.lowStockThreshold) || 5);
    var cat = st.categories.find(function (c) { return c.id === product.categoryId; });
    var stats = Store.Catalog.getProductStats(product.id, st);

    var stockBadge = '';
    if (product.stock <= 0) {
      stockBadge = '<span class="status-pill status-pill--err product-stock-flag"><span class="status-icon">' + U.icon('x', 12) + '</span><span>Stok habis</span></span>';
    } else if (product.stock <= lowThreshold) {
      stockBadge = '<span class="status-pill status-pill--warn product-stock-flag"><span class="status-icon">' + U.icon('alert', 12) + '</span><span>Tersisa ' + product.stock + '</span></span>';
    }

    var ratingText = stats.reviewCount > 0
      ? '★ ' + stats.avgRating.toFixed(1) + ' (' + stats.reviewCount + ')'
      : 'Belum ada ulasan';

    return (
      '<article class="product-card">' +
        '<a href="produk.html?slug=' + encodeURIComponent(product.slug) + '" class="product-media">' +
          U.productMediaHtml(product) +
          stockBadge +
        '</a>' +
        '<div class="product-body">' +
          '<div class="row-between">' +
            '<span class="meta-label">' + U.esc(cat ? cat.name : 'Umum') + '</span>' +
            '<span class="mono text-dim" style="font-size:11px;">' + U.esc(ratingText) + '</span>' +
          '</div>' +
          '<h3 class="product-title"><a href="produk.html?slug=' + encodeURIComponent(product.slug) + '">' + U.esc(product.name) + '</a></h3>' +
          '<div class="product-foot">' +
            '<span class="product-price">' + U.formatRupiah(product.price) + '</span>' +
            '<a href="produk.html?slug=' + encodeURIComponent(product.slug) + '" class="mini-link">Detail ' + U.icon('arrowRight', 12) + '</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function showStorageErrorIfAny() {
    var err = Store.getStorageError();
    if (!err) return;
    var main = document.querySelector('main');
    if (main) {
      var banner = document.createElement('div');
      banner.className = 'container';
      banner.style.marginTop = '16px';
      banner.innerHTML = '<div class="banner banner--err" role="alert">' + U.icon('alert', 18) + '<span>' + U.esc(err) + '</span></div>';
      main.parentNode.insertBefore(banner, main);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    Store.init();
    if (!enforceAccess()) return;
    renderHeader();
    renderFooter();
    showStorageErrorIfAny();
    if (typeof global.onPageReady === 'function') {
      global.onPageReady();
    }
  });

  global.Layout = {
    refreshCounts: refreshCounts,
    renderProductCard: renderProductCard
  };
})(window);
