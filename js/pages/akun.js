(function () {
  'use strict';

  window.onPageReady = function () {
    var tabsEl = document.getElementById('akun-tabs');
    var contentEl = document.getElementById('akun-content');
    var activeTab = 'profil';

    var tabs = [
      { key: 'profil', label: 'Profil' },
      { key: 'alamat', label: 'Buku Alamat' },
      { key: 'wishlist', label: 'Wishlist' },
      { key: 'keamanan', label: 'Ubah Password' },
      { key: 'kelola', label: 'Nonaktif / Hapus' }
    ];

    function openAddressModal(existing) {
      existing = existing || {};
      U.openModal({
        title: existing.id ? 'Ubah Alamat' : 'Tambah Alamat Baru',
        bodyHtml:
          '<form id="addr-modal-form" class="stack-3">' +
            '<div class="field"><label class="field-label" for="am-rec">Nama Penerima</label><input class="input" id="am-rec" value="' + U.esc(existing.recipient || '') + '" required></div>' +
            '<div class="field"><label class="field-label" for="am-phone">Telepon</label><input class="input mono" id="am-phone" value="' + U.esc(existing.phone || '') + '" required></div>' +
            '<div class="grid-12" style="gap:12px;">' +
              '<div class="col-6 field"><label class="field-label" for="am-prov">Provinsi</label><input class="input" id="am-prov" value="' + U.esc(existing.province || '') + '" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="am-city">Kota / Kab</label><input class="input" id="am-city" value="' + U.esc(existing.city || '') + '" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="am-dist">Kecamatan</label><input class="input" id="am-dist" value="' + U.esc(existing.district || '') + '" required></div>' +
              '<div class="col-6 field"><label class="field-label" for="am-post">Kode Pos</label><input class="input mono" id="am-post" maxlength="5" value="' + U.esc(existing.postalCode || '') + '" required></div>' +
            '</div>' +
            '<div class="field"><label class="field-label" for="am-full">Alamat Lengkap</label><textarea class="textarea" id="am-full" rows="2" required>' + U.esc(existing.fullAddress || '') + '</textarea></div>' +
            '<label class="row" style="gap:8px;"><input type="checkbox" id="am-primary"' + (existing.isPrimary ? ' checked' : '') + '><span>Jadikan alamat utama</span></label>' +
            '<div id="am-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Simpan alamat</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          var user = Store.getSession();
          panel.querySelector('#addr-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Profile.saveAddress(user.id, {
                id: existing.id || null,
                recipient: panel.querySelector('#am-rec').value,
                phone: panel.querySelector('#am-phone').value,
                province: panel.querySelector('#am-prov').value,
                city: panel.querySelector('#am-city').value,
                district: panel.querySelector('#am-dist').value,
                postalCode: panel.querySelector('#am-post').value,
                fullAddress: panel.querySelector('#am-full').value,
                isPrimary: panel.querySelector('#am-primary').checked
              });
              close();
              U.toast('Alamat disimpan.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#am-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function render() {
      var user = Store.getSession();
      if (!user) return;

      tabsEl.innerHTML = tabs.map(function (t) {
        var active = activeTab === t.key;
        return '<button type="button" role="tab" aria-selected="' + active + '" class="seg-btn' + (active ? ' is-active' : '') + '" data-tab="' + t.key + '">' + U.esc(t.label) + '</button>';
      }).join('');

      tabsEl.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-tab');
          render();
        });
      });

      if (activeTab === 'profil') {
        contentEl.innerHTML =
          '<div class="grid-12">' +
            '<div class="col-7 card card-pad-lg stack-4">' +
              '<h2 class="h3">Informasi Profil</h2>' +
              '<div id="prof-err" class="banner banner--err hidden" role="alert"></div>' +
              '<form id="prof-form" class="stack-4">' +
                '<div class="grid-12" style="gap:12px;">' +
                  '<div class="col-6 field"><label class="field-label">Username (Terkunci)</label><input class="input mono" value="' + U.esc(user.username) + '" disabled></div>' +
                  '<div class="col-6 field"><label class="field-label">NIK Tersamar (Terkunci)</label><input class="input mono" value="' + U.esc(U.maskNik(user.nik)) + '" disabled></div>' +
                '</div>' +
                '<div class="field"><label class="field-label" for="prof-name">Nama Lengkap (Otomatis Kapital)</label><input class="input" id="prof-name" value="' + U.esc(user.fullName) + '" required></div>' +
                '<div class="grid-12" style="gap:12px;">' +
                  '<div class="col-6 field"><label class="field-label" for="prof-phone">Nomor Telepon</label><input class="input mono" id="prof-phone" value="' + U.esc(user.phone) + '" required></div>' +
                  '<div class="col-6 field"><label class="field-label" for="prof-email">Email</label><input class="input" id="prof-email" type="email" value="' + U.esc(user.email) + '" required></div>' +
                '</div>' +
                '<div><button type="submit" class="btn btn-primary">Simpan profil</button></div>' +
              '</form>' +
            '</div>' +
          '</div>';

        var nameInput = document.getElementById('prof-name');
        nameInput.addEventListener('input', function () {
          var pos = nameInput.selectionStart;
          nameInput.value = nameInput.value.toUpperCase();
          if (typeof pos === 'number') nameInput.setSelectionRange(pos, pos);
        });

        document.getElementById('prof-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var errEl = document.getElementById('prof-err');
          errEl.classList.add('hidden');
          try {
            Store.Profile.update(user.id, {
              fullName: nameInput.value,
              phone: document.getElementById('prof-phone').value,
              email: document.getElementById('prof-email').value
            });
            U.toast('Profil berhasil diperbarui.', 'ok');
            render();
          } catch (err) {
            errEl.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
            errEl.classList.remove('hidden');
          }
        });
      }

      if (activeTab === 'alamat') {
        var addrs = Store.Profile.listAddresses(user.id);
        contentEl.innerHTML =
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<h2 class="h3">Daftar Alamat Pengiriman</h2>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-addr-btn">' + U.icon('plus', 14) + '<span>Tambah alamat</span></button>' +
            '</div>' +
            '<div class="grid-12">' +
              addrs.map(function (a) {
                return (
                  '<div class="col-6 card card-pad-lg stack-3">' +
                    '<div class="row-between">' +
                      '<strong style="font-weight:500;">' + U.esc(a.recipient) + '</strong>' +
                      (a.isPrimary ? '<span class="tag-pill">Alamat Utama</span>' : '') +
                    '</div>' +
                    '<div class="mono text-dim" style="font-size:12px;">' + U.esc(a.phone) + '</div>' +
                    '<div>' + U.esc(a.fullAddress) + ', ' + U.esc(a.district) + ', ' + U.esc(a.city) + ', ' + U.esc(a.province) + ' ' + U.esc(a.postalCode) + '</div>' +
                    '<div class="row" style="margin-top:auto;">' +
                      (!a.isPrimary ? '<button type="button" class="btn btn-secondary btn-sm" data-set-primary="' + U.esc(a.id) + '">Jadikan utama</button>' : '') +
                      '<button type="button" class="btn btn-secondary btn-sm" data-edit-addr="' + U.esc(a.id) + '">Ubah</button>' +
                      '<button type="button" class="btn btn-danger btn-sm" data-del-addr="' + U.esc(a.id) + '">Hapus</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>';

        document.getElementById('add-addr-btn').addEventListener('click', function () {
          openAddressModal();
        });
        contentEl.querySelectorAll('[data-set-primary]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Store.Profile.setPrimaryAddress(user.id, btn.getAttribute('data-set-primary'));
            U.toast('Alamat utama diperbarui.', 'ok');
            render();
          });
        });
        contentEl.querySelectorAll('[data-edit-addr]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var target = addrs.find(function (x) { return x.id === btn.getAttribute('data-edit-addr'); });
            openAddressModal(target);
          });
        });
        contentEl.querySelectorAll('[data-del-addr]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            try {
              Store.Profile.deleteAddress(user.id, btn.getAttribute('data-del-addr'));
              U.toast('Alamat dihapus.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });
      }

      if (activeTab === 'wishlist') {
        var wished = Store.Wishlist.list(user.id);
        if (!wished.length) {
          contentEl.innerHTML =
            '<div class="empty-state">' +
              '<p style="margin:0;">Belum ada produk di wishlist Anda.</p>' +
              '<a href="katalog.html" class="btn btn-primary">Jelajahi katalog</a>' +
            '</div>';
          return;
        }
        contentEl.innerHTML =
          '<div class="grid-12">' +
            wished.map(function (p) {
              return (
                '<div class="col-4 card card-pad-lg stack-3">' +
                  '<div class="product-media" style="aspect-ratio:16/10;">' + U.productMediaHtml(p) + '</div>' +
                  '<a href="produk.html?slug=' + encodeURIComponent(p.slug) + '" class="h3">' + U.esc(p.name) + '</a>' +
                  '<div class="row-between">' +
                    '<span class="mono tabular" style="font-size:16px;">' + U.formatRupiah(p.price) + '</span>' +
                    '<span class="meta-label">Stok: ' + p.stock + '</span>' +
                  '</div>' +
                  '<div class="row">' +
                    '<button type="button" class="btn btn-primary btn-sm" data-move-cart="' + U.esc(p.id) + '"' + (p.stock <= 0 ? ' disabled' : '') + '>Pindah ke keranjang</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-rem-wish="' + U.esc(p.id) + '">Hapus</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';

        contentEl.querySelectorAll('[data-move-cart]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            try {
              Store.Wishlist.moveToCart(user.id, btn.getAttribute('data-move-cart'));
              Layout.refreshCounts();
              U.toast('Produk dipindahkan ke keranjang.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });

        contentEl.querySelectorAll('[data-rem-wish]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Store.Wishlist.toggle(user.id, btn.getAttribute('data-rem-wish'));
            U.toast('Dihapus dari wishlist.', 'ok');
            render();
          });
        });
      }

      if (activeTab === 'keamanan') {
        contentEl.innerHTML =
          '<div class="grid-12">' +
            '<div class="col-6 card card-pad-lg stack-4">' +
              '<h2 class="h3">Ubah Password</h2>' +
              '<div id="pwd-err" class="banner banner--err hidden" role="alert"></div>' +
              '<form id="pwd-form" class="stack-4">' +
                '<div class="field"><label class="field-label" for="cur-pwd">Password Lama</label><input class="input" id="cur-pwd" type="password" required></div>' +
                '<div class="field"><label class="field-label" for="nxt-pwd">Password Baru (Min. 8 karakter, huruf &amp; angka)</label><input class="input" id="nxt-pwd" type="password" required></div>' +
                '<div class="field"><label class="field-label" for="cnf-pwd">Konfirmasi Password Baru</label><input class="input" id="cnf-pwd" type="password" required></div>' +
                '<button type="submit" class="btn btn-primary">Perbarui password</button>' +
              '</form>' +
            '</div>' +
          '</div>';

        document.getElementById('pwd-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var errEl = document.getElementById('pwd-err');
          errEl.classList.add('hidden');
          try {
            var nxt = document.getElementById('nxt-pwd').value;
            var cnf = document.getElementById('cnf-pwd').value;
            if (nxt !== cnf) throw new Error('Konfirmasi password baru tidak cocok.');
            Store.Auth.changePassword(user.id, document.getElementById('cur-pwd').value, nxt);
            U.toast('Password berhasil diperbarui.', 'ok');
            document.getElementById('pwd-form').reset();
          } catch (err) {
            errEl.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
            errEl.classList.remove('hidden');
          }
        });
      }

      if (activeTab === 'kelola') {
        contentEl.innerHTML =
          '<div class="grid-12">' +
            '<div class="col-6 card card-pad-lg stack-4">' +
              '<span class="meta-label">NONAKTIFKAN SEMENTARA</span>' +
              '<h2 class="h3">Nonaktifkan akun</h2>' +
              '<p class="text-dim" style="margin:0;">Akun nonaktif tidak dapat bertransaksi, tetapi pesanan berjalan tetap diproses. Anda dapat mengaktifkan kembali akun kapan saja saat masuk.</p>' +
              '<form id="deact-form" class="stack-3">' +
                '<div class="field"><label class="field-label" for="deact-pwd">Konfirmasi Password</label><input class="input" id="deact-pwd" type="password" required></div>' +
                '<button type="submit" class="btn btn-secondary">Nonaktifkan akun</button>' +
              '</form>' +
            '</div>' +

            '<div class="col-6 card card-pad-lg stack-4">' +
              '<span class="meta-label">HAPUS PERMANEN</span>' +
              '<h2 class="h3">Hapus akun</h2>' +
              '<p class="text-dim" style="margin:0;">Ditolak bila masih ada pesanan aktif. Setelah dihapus, data pribadi dianonimkan menjadi <code>PENGGUNA TERHAPUS</code> sementara riwayat pesanan tetap dipertahankan.</p>' +
              '<div id="del-acc-err" class="banner banner--err hidden" role="alert"></div>' +
              '<form id="del-acc-form" class="stack-3">' +
                '<div class="field"><label class="field-label" for="del-pwd">Konfirmasi Password</label><input class="input" id="del-pwd" type="password" required></div>' +
                '<button type="submit" class="btn btn-danger">Hapus akun secara permanen</button>' +
              '</form>' +
            '</div>' +
          '</div>';

        document.getElementById('deact-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var pwd = document.getElementById('deact-pwd').value;
          U.confirmModal({
            title: 'Nonaktifkan Akun',
            message: 'Anda akan keluar dan akun berstatus nonaktif sampai diaktifkan kembali saat login. Lanjutkan?',
            confirmText: 'Ya, nonaktifkan'
          }).then(function (ok) {
            if (!ok) return;
            try {
              Store.Auth.deactivateAccount(user.id, pwd);
              U.toast('Akun dinonaktifkan.', 'ok');
              window.location.href = 'login.html';
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });

        document.getElementById('del-acc-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var pwd = document.getElementById('del-pwd').value;
          var errEl = document.getElementById('del-acc-err');
          errEl.classList.add('hidden');
          U.confirmModal({
            title: 'Hapus Akun Permanen',
            message: 'Data profil, alamat, keranjang, dan wishlist akan dihapus serta dianonimkan. Tindakan ini tidak dapat dibatalkan.',
            confirmText: 'Ya, hapus akun',
            danger: true
          }).then(function (ok) {
            if (!ok) return;
            try {
              Store.Auth.deleteAccount(user.id, pwd);
              U.toast('Akun dihapus dan data pribadi telah dianonimkan.', 'ok');
              window.location.href = 'index.html';
            } catch (err) {
              errEl.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
              errEl.classList.remove('hidden');
            }
          });
        });
      }
    }

    render();
  };
})();
