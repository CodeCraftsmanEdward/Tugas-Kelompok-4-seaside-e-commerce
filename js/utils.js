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

  function productIllustrationSvg(product) {
    var sku = product && product.sku;
    var illustrations = {
      'SS-TEE-01': '<path d="M92 57l15-10h26l15 10 18 14-13 18-11-8v48H88V81l-11 8-13-18z" fill="#e9775b"/><path d="M107 48q13 18 26 0" fill="#f3b49a"/><path d="M105 99q15-12 30 0" fill="none" stroke="#fff4dd" stroke-width="3"/><circle cx="120" cy="99" r="3" fill="#fff4dd"/>',
      'SS-TEE-02': '<path d="M92 57l15-10h26l15 10 18 14-13 18-11-8v48H88V81l-11 8-13-18z" fill="#e6c797"/><path d="M107 48l13 17 13-17-7 22h-12z" fill="#fff1d2"/><path d="M120 66v62" stroke="#ac8053" stroke-width="2"/><circle cx="120" cy="79" r="1.8" fill="#8d704f"/><circle cx="120" cy="93" r="1.8" fill="#8d704f"/><circle cx="120" cy="107" r="1.8" fill="#8d704f"/>',
      'SS-TEE-03': '<path d="M97 56q2-17 23-17t23 17l18 13-12 20-12-8v51H83V81l-12 8-12-20z" fill="#5b668f"/><path d="M97 56q2-17 23-17t23 17l-10 12h-26z" fill="#7683aa"/><path d="M120 68v64m-25-24h15v14H95zm35 0h15v14h-15z" fill="none" stroke="#e8d8a8" stroke-width="2"/><path d="M116 69l4 5 4-5" fill="none" stroke="#e8d8a8" stroke-width="2"/>',
      'SS-ACC-01': '<path d="M82 88q4-39 38-42 34 3 38 42z" fill="#d28758"/><path d="M67 87q53-14 106 0l-7 15q-46-10-92 0z" fill="#e7a873"/><path d="M83 76h74" stroke="#f3d09e" stroke-width="4"/><path d="M111 48q9-7 18 0" fill="none" stroke="#f3d09e" stroke-width="2"/><path d="M92 98q-4 18 8 25m48-25q4 18-8 25" fill="none" stroke="#8f694c" stroke-width="2"/>',
      'SS-ACC-02': '<path d="M65 76q0-12 12-12h34q9 0 9 10v17q0 12-12 12H82q-17 0-17-15zm86-2q0-10 9-10h8q12 0 12 12v12q0 15-17 15h-9q-12 0-12-12V74z" fill="#455b6a"/><path d="M120 78q10-8 20 0" fill="none" stroke="#263b49" stroke-width="6"/><path d="M74 75h34q4 0 4 5v10q0 6-7 6H84q-10 0-10-9zm84 0h6q8 0 8 9t-8 12h-6q-5 0-5-6V80q0-5 5-5z" fill="#91cad0" opacity=".8"/><path d="M79 78l17 15m72-15l-11 14" stroke="#d8f3eb" stroke-width="2"/>',
      'SS-ACC-03': '<path d="M83 48h74l12 83q-43 13-98 0z" fill="#78b8ae"/><path d="M83 48h74l4 23H80z" fill="#f3d29c"/><path d="M83 81h78m-74 11h78m-76 11h78m-76 11h78" stroke="#d5eee0" stroke-width="3"/><path d="M87 52v13m12-13v13m12-13v13m12-13v13m12-13v13m12-13v13" stroke="#b48b62" stroke-width="2"/>',
      'SS-BAG-01': '<path d="M81 72q0-8 8-8h62q8 0 8 8v62H81z" fill="#cf9d68"/><path d="M98 68V54q0-18 22-18t22 18v14" fill="none" stroke="#805e43" stroke-width="7"/><path d="M92 83h56v42H92z" fill="#e4bd8c"/><path d="M103 94q17 11 34 0" fill="none" stroke="#6b8876" stroke-width="3"/><path d="M89 76h62" stroke="#f0d7b2" stroke-width="2"/>',
      'SS-BAG-02': '<path d="M90 62h60l-4 16q17 8 15 22l-5 35H84l-5-35q-2-14 15-22z" fill="#394650"/><path d="M90 62h60l-4 17H94z" fill="#e8b866"/><path d="M95 60q24 12 50 0l-3 10H98z" fill="#f1d089"/><path d="M91 96h58m-49 10h40" stroke="#70838a" stroke-width="3"/><circle cx="120" cy="119" r="4" fill="#e8b866"/>',
      'SS-BAG-03': '<path d="M75 76q0-10 10-10h70q10 0 10 10v49q0 10-10 10H85q-10 0-10-10z" fill="#738a86"/><path d="M82 83h76v34H82z" fill="#a9beb0"/><path d="M82 82q38 8 76 0" fill="none" stroke="#465b59" stroke-width="4"/><path d="M98 91h18v21H98zm27 0h22v21h-22z" fill="#e6d3ad"/><path d="M92 74h56" stroke="#e6d3ad" stroke-width="3"/><circle cx="151" cy="78" r="3" fill="#e6d3ad"/>',
      'SS-EQP-01': '<path d="M104 50h32v11l10 9v61q0 8-9 8h-34q-9 0-9-8V70l10-9z" fill="#70aaa4"/><path d="M104 50h32v13h-32z" fill="#344e58"/><path d="M101 84h38v34h-38z" fill="#91c8ba"/><path d="M105 91q15-8 30 0" fill="none" stroke="#f5dc9b" stroke-width="3"/><path d="M110 70h20" stroke="#d9efe3" stroke-width="3"/>',
      'SS-EQP-02': '<path d="M75 75l89-12 10 57-91 14z" fill="#e9b875"/><path d="M83 82l75-10 7 39-76 11z" fill="#9ec8b7"/><path d="M90 86l3 31m17-34l3 31m17-35l3 31m17-35l3 31" stroke="#d9eee0" stroke-width="2"/><path d="M79 76l-8-12m96 1l8-12m-84 81l-8 12m91-15l8 12" stroke="#7b8068" stroke-width="3"/><path d="M87 105q31-13 68-10" fill="none" stroke="#f5dfb2" stroke-width="2"/>',
      'SS-EQP-03': '<path d="M88 45h63q8 0 8 8v83q0 7-8 7H88q-8 0-8-7V53q0-8 8-8z" fill="#e5c987"/><path d="M91 53h58v75H91z" fill="#fff0c8"/><path d="M97 66h47m-47 10h47m-47 10h47m-47 10h47m-47 10h47m-47 10h31" stroke="#8db7aa" stroke-width="2" stroke-dasharray="2 4"/><path d="M88 45q-9 7 0 14m11-14q-9 7 0 14m11-14q-9 7 0 14m11-14q-9 7 0 14m11-14q-9 7 0 14" stroke="#9c774e" stroke-width="2"/>',
      'SS-DRF-01': '<path d="M74 111q4-15 19-16 12-1 20-17 5-10 15-5l10 14q8 10 21 15 11 5 9 16-2 10-17 11H91q-17 0-17-18z" fill="#dd785f"/><path d="M113 79q5 16 24 28m-24-25q-8 10-14 23" fill="none" stroke="#f4d5a5" stroke-width="7" stroke-linecap="round"/><path d="M82 121q37 8 77-1" fill="none" stroke="#8c514b" stroke-width="3"/>',
      'SS-ARC-01': '<path d="M92 57l15-10h26l15 10 18 14-13 18-11-8v48H88V81l-11 8-13-18z" fill="#82a8a0"/><path d="M107 48q13 18 26 0" fill="#b9d1c0"/><path d="M120 75l4 9 10 1-7 6 2 10-9-5-9 5 2-10-7-6 10-1z" fill="#f3d28f"/><path d="M98 119h44" stroke="#d8eee0" stroke-width="2"/>'
    };
    var art = illustrations[sku] || '<path d="M85 65h70l18 20v43q0 9-9 9H76q-9 0-9-9V85z" fill="#d99a68"/><path d="M85 65v20h88" fill="none" stroke="#926b4d" stroke-width="4"/><path d="M104 101q16-14 32 0m-32 10q16 14 32 0" fill="none" stroke="#fff0c8" stroke-width="3"/>';
    return '<svg viewBox="0 0 240 180" width="240" height="180" role="img" aria-label="' + esc((product && product.name) || 'Produk SeaSide') + '">' +
      '<rect width="240" height="180" rx="12" fill="#e8f2e9"/>' +
      '<circle cx="183" cy="38" r="17" fill="#f2cb83"/>' +
      '<path d="M0 113q34-18 68 0t68 0 68 0 68 0v67H0z" fill="#b5d8ca"/>' +
      '<path d="M0 132q34-18 68 0t68 0 68 0 68 0v48H0z" fill="#7fb6ad"/>' +
      '<path d="M0 150q34-16 68 0t68 0 68 0 68 0v30H0z" fill="#548d91"/>' +
      '<path d="M28 52q8-8 16 0m8 0q8-8 16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="120" cy="143" rx="58" ry="8" fill="#355b57" opacity=".16"/>' +
      art +
      '<circle cx="37" cy="105" r="3" fill="#f2cb83"/><circle cx="202" cy="91" r="2" fill="#fff"/>' +
      '</svg>';
  }

  function productMediaHtml(product) {
    var hasCatalogIllustration = product && /^(?:SS-TEE-0[1-3]|SS-ACC-0[1-3]|SS-BAG-0[1-3]|SS-EQP-0[1-3]|SS-DRF-01|SS-ARC-01)$/.test(product.sku);
    if (product && product.image && !hasCatalogIllustration) {
      return '<img src="' + esc(product.image) + '" alt="' + esc(product.name) + '">';
    }
    return productIllustrationSvg(product);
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
    productPlaceholderSvg: productIllustrationSvg,
    productIllustrationSvg: productIllustrationSvg,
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
