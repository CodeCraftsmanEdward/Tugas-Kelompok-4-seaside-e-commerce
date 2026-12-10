(function (global) {
  'use strict';

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var rupiahFmt = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0
  });

  function formatRupiah(amount) {
    var n = Math.round(Number(amount) || 0);
    return 'Rp ' + rupiahFmt.format(n);
  }

  function formatNumber(val) {
    return rupiahFmt.format(Number(val) || 0);
  }

  var dateFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  var dateTimeFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  var shortDateFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit'
  });

  function formatDateWIB(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return dateFmt.format(d);
  }

  function formatDateTimeWIB(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return dateTimeFmt.format(d) + ' WIB';
  }

  function formatShortDateWIB(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return shortDateFmt.format(d);
  }

  function wibDateKey(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return '';
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(d);
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    return map.year + '-' + map.month + '-' + map.day;
  }

  function maskNik(nik) {
    var s = String(nik || '').trim();
    if (s.length <= 4) return s;
    return '************' + s.slice(-4);
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  function uid(prefix) {
    var rnd = Math.random().toString(36).slice(2, 7);
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + rnd;
  }

  function getParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  function formatCountdown(targetIso) {
    var diff = new Date(targetIso).getTime() - Date.now();
    if (isNaN(diff) || diff <= 0) return '00:00:00';
    var totalSec = Math.floor(diff / 1000);
    var hrs = Math.floor(totalSec / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    return String(hrs).padStart(2, '0') + ':' +
      String(mins).padStart(2, '0') + ':' +
      String(secs).padStart(2, '0');
  }

  function readFileDataUrl(file, opts) {
    opts = opts || {};
    var maxKb = opts.maxKb || 200;
    var accept = opts.accept || ['image/jpeg', 'image/png', 'image/webp'];
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('Belum ada berkas yang dipilih. Pilih berkas terlebih dahulu.'));
        return;
      }
      if (accept.indexOf(file.type) === -1) {
        reject(new Error('Format berkas tidak didukung (' + (file.type || 'tidak diketahui') + '). Gunakan format yang diizinkan.'));
        return;
      }
      if (file.size > maxKb * 1024) {
        reject(new Error('Ukuran berkas melebihi ' + maxKb + ' KB. Kompres atau pilih berkas yang lebih kecil.'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result)); };
      reader.onerror = function () { reject(new Error('Gagal membaca berkas. Coba pilih berkas ulang.')); };
      reader.readAsDataURL(file);
    });
  }

  function icon(name, size) {
    var sz = size || 16;
    var paths = {
      cart: '<path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M6 6L5 3H2"/>',
      bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
      check: '<path d="M20 6L9 17l-5-5"/>',
      x: '<path d="M18 6L6 18M6 6l12 12"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
      truck: '<path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
      package: '<path d="M12 2l9 4.5v11L12 22l-9-4.5v-11z"/><path d="M12 22V11M21 6.5l-9 4.5-9-4.5"/>',
      alert: '<path d="M12 3L2 20h20z"/><path d="M12 9v5m0 3h.01"/>',
      refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
      arrowRight: '<path d="M5 12h14m-6-6l6 6-6 6"/>',
      heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
      star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
      trash: '<path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
      edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      minus: '<path d="M5 12h14"/>',
      printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      creditCard: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>'
    };
    var body = paths[name] || '<circle cx="12" cy="12" r="6"/>';
    return '<svg class="icon-svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function productPlaceholderSvg(product) {
    var sku = esc((product && product.sku) || 'SS-000');
    var name = esc((product && product.name) || 'SeaSide');
    var seed = 0;
    for (var i = 0; i < sku.length; i++) seed += sku.charCodeAt(i);
    var variant = seed % 3;
    var shape = '';
    if (variant === 0) {
      shape = '<circle cx="120" cy="84" r="42" stroke="currentColor" stroke-width="1"/><circle cx="120" cy="84" r="24" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/><line x1="56" y1="84" x2="184" y2="84" stroke="currentColor" stroke-width="1"/>';
    } else if (variant === 1) {
      shape = '<rect x="76" y="46" width="88" height="76" stroke="currentColor" stroke-width="1"/><line x1="76" y1="122" x2="164" y2="46" stroke="currentColor" stroke-width="1"/><circle cx="120" cy="84" r="14" stroke="currentColor" stroke-width="1"/>';
    } else {
      shape = '<polygon points="120,40 166,120 74,120" stroke="currentColor" stroke-width="1" fill="none"/><ellipse cx="120" cy="96" rx="38" ry="12" stroke="currentColor" stroke-width="1" fill="none"/>';
    }
    return '<svg viewBox="0 0 240 180" width="240" height="180" role="img" aria-label="' + name + '" style="color: var(--text-dim);">' +
      '<rect x="12" y="12" width="216" height="156" fill="none" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2 2"/>' +
      shape +
      '<text x="120" y="152" text-anchor="middle" fill="currentColor" font-family="monospace" font-size="10" letter-spacing="1.5">' + sku + '</text>' +
      '</svg>';
  }

  function productMediaHtml(product) {
    if (product && product.image) {
      return '<img src="' + esc(product.image) + '" alt="' + esc(product.name) + '">';
    }
    return productPlaceholderSvg(product);
  }

  var STATUS_META = {
    pending_payment:       { label: 'Menunggu Pembayaran', tone: 'warn', icon: 'clock' },
    awaiting_verification: { label: 'Menunggu Verifikasi', tone: 'accent', icon: 'shield' },
    processing:            { label: 'Diproses', tone: 'accent', icon: 'package' },
    shipped:               { label: 'Dikirim', tone: 'accent', icon: 'truck' },
    completed:             { label: 'Selesai', tone: 'ok', icon: 'check' },
    cancelled:             { label: 'Dibatalkan', tone: 'err', icon: 'x' },
    expired:               { label: 'Kedaluwarsa', tone: 'err', icon: 'clock' }
  };

  function renderStatusPill(status) {
    var meta = STATUS_META[status] || { label: status, tone: 'neutral', icon: 'clock' };
    return '<span class="status-pill status-pill--' + meta.tone + '">' +
      '<span class="status-icon">' + icon(meta.icon, 13) + '</span>' +
      '<span>' + esc(meta.label) + '</span>' +
      '</span>';
  }

  var PAYMENT_STATUS_META = {
    success: { label: 'Berhasil', tone: 'ok', icon: 'check' },
    failed:  { label: 'Gagal', tone: 'err', icon: 'x' },
    expired: { label: 'Kedaluwarsa', tone: 'warn', icon: 'clock' }
  };

  function renderPaymentStatusPill(status) {
    var meta = PAYMENT_STATUS_META[status] || { label: status, tone: 'neutral', icon: 'clock' };
    return '<span class="status-pill status-pill--' + meta.tone + '">' +
      '<span class="status-icon">' + icon(meta.icon, 13) + '</span>' +
      '<span>' + esc(meta.label) + '</span>' +
      '</span>';
  }

  /* Toast Notification */
  function ensureToastRegion() {
    var el = document.getElementById('toast-region');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-region';
      el.className = 'toast-region';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, tone) {
    var region = ensureToastRegion();
    var item = document.createElement('div');
    item.className = 'toast' + (tone ? ' toast--' + tone : '');
    item.setAttribute('role', 'status');
    item.innerHTML = '<span>' + esc(message) + '</span>' +
      '<button type="button" class="btn-icon" style="width:28px;height:28px;" aria-label="Tutup notifikasi">' + icon('x', 14) + '</button>';
    var btn = item.querySelector('button');
    btn.addEventListener('click', function () {
      if (item.parentNode) item.parentNode.removeChild(item);
    });
    region.appendChild(item);
    setTimeout(function () {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 4500);
  }

  /* Accessible Modal Dialog (focus trap, Esc, restore focus) */
  var activeModalState = null;

  function getFocusable(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function closeModal() {
    if (!activeModalState) return;
    var backdrop = activeModalState.backdrop;
    var prevFocus = activeModalState.prevFocus;
    document.removeEventListener('keydown', activeModalState.onKeyDown);
    if (backdrop && backdrop.parentNode) {
      backdrop.parentNode.removeChild(backdrop);
    }
    activeModalState = null;
    if (prevFocus && typeof prevFocus.focus === 'function') {
      prevFocus.focus();
    }
  }

  function openModal(opts) {
    closeModal();
    opts = opts || {};
    var prevFocus = document.activeElement;
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop is-open';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'modal-title-heading');

    var panel = document.createElement('div');
    panel.className = 'modal-panel' + (opts.wide ? ' modal-panel--wide' : '');
    panel.innerHTML =
      '<div class="modal-header">' +
        '<h2 id="modal-title-heading" class="h3">' + esc(opts.title || 'Dialog') + '</h2>' +
        '<button type="button" class="btn-icon" data-modal-close aria-label="Tutup dialog">' + icon('x', 16) + '</button>' +
      '</div>' +
      '<div class="modal-body">' + (opts.bodyHtml || '') + '</div>' +
      (opts.footerHtml ? '<div class="modal-footer">' + opts.footerHtml + '</div>' : '');

    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        if (typeof opts.onClose === 'function') opts.onClose();
        return;
      }
      if (e.key === 'Tab') {
        var focusables = getFocusable(panel);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', onKeyDown);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) {
        closeModal();
        if (typeof opts.onClose === 'function') opts.onClose();
      }
    });
    var closeBtn = panel.querySelector('[data-modal-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        closeModal();
        if (typeof opts.onClose === 'function') opts.onClose();
      });
    }

    activeModalState = { backdrop: backdrop, prevFocus: prevFocus, onKeyDown: onKeyDown };

    if (typeof opts.onMount === 'function') {
      opts.onMount(panel, closeModal);
    }

    var focusables = getFocusable(panel);
    if (focusables.length) {
      focusables[0].focus();
    }
    return panel;
  }

  function confirmModal(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var settled = false;
      function finish(val) {
        if (settled) return;
        settled = true;
        closeModal();
        resolve(val);
      }
      openModal({
        title: opts.title || 'Konfirmasi',
        bodyHtml: '<p class="prose">' + esc(opts.message || 'Lanjutkan tindakan ini?') + '</p>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-confirm-cancel>' + esc(opts.cancelText || 'Batal') + '</button>' +
          '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-confirm-ok>' + esc(opts.confirmText || 'Ya, lanjutkan') + '</button>',
        onClose: function () { finish(false); },
        onMount: function (panel) {
          panel.querySelector('[data-confirm-cancel]').addEventListener('click', function () { finish(false); });
          panel.querySelector('[data-confirm-ok]').addEventListener('click', function () { finish(true); });
        }
      });
    });
  }

  global.U = {
    esc: esc,
    formatRupiah: formatRupiah,
    formatNumber: formatNumber,
    formatDateWIB: formatDateWIB,
    formatDateTimeWIB: formatDateTimeWIB,
    formatShortDateWIB: formatShortDateWIB,
    wibDateKey: wibDateKey,
    maskNik: maskNik,
    slugify: slugify,
    uid: uid,
    getParam: getParam,
    formatCountdown: formatCountdown,
    readFileDataUrl: readFileDataUrl,
    icon: icon,
    productPlaceholderSvg: productPlaceholderSvg,
    productMediaHtml: productMediaHtml,
    STATUS_META: STATUS_META,
    renderStatusPill: renderStatusPill,
    PAYMENT_STATUS_META: PAYMENT_STATUS_META,
    renderPaymentStatusPill: renderPaymentStatusPill,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmModal: confirmModal
  };
})(window);
