(function () {
  'use strict';

  window.onPageReady = function () {
    var root = document.getElementById('admin-users-root');
    var searchQ = '';

    function openUserDetail(u) {
      var st = Store.getState();
      var addrs = st.addresses.filter(function (a) { return a.userId === u.id; });
      var orders = st.orders.filter(function (o) { return o.userId === u.id; });

      U.openModal({
        title: 'Detail Pengguna: ' + u.fullName,
        wide: true,
        bodyHtml:
          '<div class="stack-4">' +
            '<div class="widget-grid">' +
              '<div class="widget"><span class="meta-label">USERNAME</span><div class="mono">' + U.esc(u.username) + '</div></div>' +
              '<div class="widget"><span class="meta-label">NIK TERSAMAR</span><div class="mono">' + U.esc(U.maskNik(u.nik) || '-') + '</div></div>' +
              '<div class="widget"><span class="meta-label">EMAIL</span><div class="mono">' + U.esc(u.email || '-') + '</div></div>' +
              '<div class="widget"><span class="meta-label">TELEPON</span><div class="mono">' + U.esc(u.phone || '-') + '</div></div>' +
            '</div>' +
            '<div class="stack-2">' +
              '<span class="meta-label">BUKU ALAMAT (' + addrs.length + ')</span>' +
              (addrs.length
                ? addrs.map(function (a) {
                    return '<div class="card">' + U.esc(a.recipient) + ' — ' + U.esc(a.fullAddress) + ', ' + U.esc(a.city) + '</div>';
                  }).join('')
                : '<span class="text-dim">Tidak ada alamat tersimpan.</span>') +
            '</div>' +
            '<div class="stack-2">' +
              '<span class="meta-label">RINGKASAN PESANAN (' + orders.length + ')</span>' +
              (orders.length
                ? '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor</th><th>Status</th><th class="num">Total</th><th>Tanggal</th></tr></thead><tbody>' +
                    orders.slice(0, 6).map(function (o) {
                      return '<tr><td>' + U.esc(o.number) + '</td><td>' + U.renderStatusPill(o.status) + '</td><td class="num">' + U.formatRupiah(o.total) + '</td><td>' + U.formatDateWIB(o.createdAt) + '</td></tr>';
                    }).join('') +
                  '</tbody></table></div>'
                : '<span class="text-dim">Belum ada pesanan.</span>') +
            '</div>' +
          '</div>'
      });
    }

    function render() {
      var st = Store.getState();
      var customers = st.users.filter(function (u) {
        if (u.role !== 'user') return false;
        if (searchQ) {
          var q = searchQ.toLowerCase();
          var hay = (u.fullName + ' ' + u.username + ' ' + u.email).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var statusText = { active: 'Aktif', inactive: 'Nonaktif', suspended: 'Ditangguhkan', deleted: 'Dihapus' };

      root.innerHTML =
        '<div class="stack-4">' +
          '<div class="card row-between">' +
            '<input class="input" id="au-search" style="max-width:320px;" value="' + U.esc(searchQ) + '" placeholder="Cari nama, username, atau email...">' +
            '<span class="mono text-dim">' + customers.length + ' akun</span>' +
          '</div>' +

          '<div class="table-wrap">' +
            '<table class="table">' +
              '<thead><tr><th>Nama Lengkap</th><th>Username</th><th>NIK</th><th>Email / Telp</th><th class="num">Pesanan</th><th>Status</th><th>Aksi</th></tr></thead>' +
              '<tbody>' +
                customers.map(function (u) {
                  var ordCount = st.orders.filter(function (o) { return o.userId === u.id; }).length;
                  return (
                    '<tr>' +
                      '<td>' + U.esc(u.fullName) + '</td>' +
                      '<td>' + U.esc(u.username) + '</td>' +
                      '<td>' + U.esc(U.maskNik(u.nik) || '-') + '</td>' +
                      '<td><div>' + U.esc(u.email || '-') + '</div><div class="text-dim">' + U.esc(u.phone || '-') + '</div></td>' +
                      '<td class="num">' + ordCount + '</td>' +
                      '<td><span class="tag-pill">' + U.esc(statusText[u.status] || u.status) + '</span></td>' +
                      '<td>' +
                        '<div class="row" style="gap:4px;">' +
                          '<button type="button" class="mini-link" data-det-usr="' + U.esc(u.id) + '">Detail</button>' +
                          (u.status === 'active'
                            ? '<button type="button" class="mini-link" data-susp-usr="' + U.esc(u.id) + '">Tangguhkan</button>'
                            : (u.status === 'suspended'
                                ? '<button type="button" class="mini-link" data-act-usr="' + U.esc(u.id) + '">Aktifkan</button>'
                                : '')) +
                        '</div>' +
                      '</td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      var sIn = document.getElementById('au-search');
      sIn.addEventListener('input', function () { searchQ = sIn.value; render(); });

      root.querySelectorAll('[data-det-usr]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openUserDetail(st.users.find(function (u) { return u.id === btn.getAttribute('data-det-usr'); }));
        });
      });

      root.querySelectorAll('[data-susp-usr]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Store.Admin.setUserStatus(btn.getAttribute('data-susp-usr'), 'suspended');
          U.toast('Akun pengguna ditangguhkan.', 'ok');
          render();
        });
      });

      root.querySelectorAll('[data-act-usr]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Store.Admin.setUserStatus(btn.getAttribute('data-act-usr'), 'active');
          U.toast('Akun pengguna diaktifkan kembali.', 'ok');
          render();
        });
      });
    }

    render();
  };
})();
