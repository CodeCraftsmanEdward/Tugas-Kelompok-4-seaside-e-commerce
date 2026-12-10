(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user) {
      window.location.replace('login.html?next=notifikasi.html');
      return;
    }

    var listEl = document.getElementById('notif-list');
    var markAllBtn = document.getElementById('mark-all-btn');

    function render() {
      var list = Store.Notify.list(user.id);
      Layout.refreshCounts();

      if (!list.length) {
        markAllBtn.classList.add('hidden');
        listEl.innerHTML =
          '<div class="empty-state">' +
            '<p style="margin:0;">Belum ada notifikasi baru untuk akun Anda.</p>' +
            '<a href="' + (user.role === 'admin' ? 'admin-dasbor.html' : 'katalog.html') + '" class="btn btn-primary">Kembali</a>' +
          '</div>';
        return;
      }

      markAllBtn.classList.remove('hidden');
      listEl.innerHTML = list.map(function (n) {
        return (
          '<div class="card card-pad-lg row-between" style="border-left:' + (n.read ? 'var(--border)' : '3px solid var(--accent)') + ';">' +
            '<div class="stack-2" style="gap:4px;">' +
              '<div class="row">' +
                '<strong>' + U.esc(n.title) + '</strong>' +
                (!n.read ? '<span class="tag-pill">Baru</span>' : '') +
              '</div>' +
              '<p class="text-dim" style="margin:0;">' + U.esc(n.message) + '</p>' +
              '<span class="meta-label">' + U.formatDateTimeWIB(n.createdAt) + '</span>' +
            '</div>' +
            '<div class="row">' +
              (n.link ? '<a href="' + U.esc(n.link) + '" class="btn btn-secondary btn-sm" data-open-notif="' + U.esc(n.id) + '">Buka</a>' : '') +
              (!n.read ? '<button type="button" class="btn btn-secondary btn-sm" data-read-notif="' + U.esc(n.id) + '">Tandai dibaca</button>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      listEl.querySelectorAll('[data-read-notif]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Store.Notify.markRead(user.id, btn.getAttribute('data-read-notif'));
          render();
        });
      });

      listEl.querySelectorAll('[data-open-notif]').forEach(function (lnk) {
        lnk.addEventListener('click', function () {
          Store.Notify.markRead(user.id, lnk.getAttribute('data-open-notif'));
        });
      });
    }

    markAllBtn.addEventListener('click', function () {
      Store.Notify.markAllRead(user.id);
      render();
    });

    render();
  };
})();
