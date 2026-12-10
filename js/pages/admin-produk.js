(function () {
  'use strict';

  window.onPageReady = function () {
    var tabsEl = document.getElementById('prod-tabs');
    var root = document.getElementById('admin-prod-root');
    var activeTab = 'produk';
    var searchVal = '';
    var statusFilter = 'all';

    function openProductModal(existing) {
      var st = Store.getState();
      var p = existing || {};
      var pendingImage = p.image; // undefined means keep existing if editing

      U.openModal({
        title: p.id ? 'Ubah Produk: ' + p.sku : 'Tambah Produk Baru',
        wide: true,
        bodyHtml:
          '<form id="prod-modal-form" class="stack-4">' +
            '<div class="grid-12" style="gap:12px;">' +
              '<div class="col-4 field"><label class="field-label" for="pm-sku">SKU</label><input class="input mono" id="pm-sku" value="' + U.esc(p.sku || '') + '" placeholder="SS-NEW-01" required></div>' +
              '<div class="col-8 field"><label class="field-label" for="pm-name">Nama Produk</label><input class="input" id="pm-name" value="' + U.esc(p.name || '') + '" required></div>' +
              '<div class="col-4 field">' +
                '<label class="field-label" for="pm-cat">Kategori</label>' +
                '<select class="select" id="pm-cat">' +
                  st.categories.map(function (c) {
                    return '<option value="' + U.esc(c.id) + '"' + (p.categoryId === c.id ? ' selected' : '') + '>' + U.esc(c.name) + (c.active ? '' : ' (Nonaktif)') + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="col-4 field"><label class="field-label" for="pm-price">Harga (Rp bulat)</label><input class="input mono" id="pm-price" type="number" min="1" step="1" value="' + (p.price || '') + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="pm-weight">Berat (gram)</label><input class="input mono" id="pm-weight" type="number" min="1" step="1" value="' + (p.weightGram || 250) + '" required></div>' +
              (!p.id
                ? '<div class="col-4 field"><label class="field-label" for="pm-stock">Stok Awal</label><input class="input mono" id="pm-stock" type="number" min="0" step="1" value="10" required></div>'
                : '<div class="col-4 field"><label class="field-label" for="pm-pnote">Catatan Ubah Harga</label><input class="input" id="pm-pnote" placeholder="Penyesuaian harga"></div>') +
              '<div class="col-4 field">' +
                '<label class="field-label" for="pm-status">Status</label>' +
                '<select class="select" id="pm-status">' +
                  '<option value="active"' + (p.status === 'active' || !p.status ? ' selected' : '') + '>Aktif</option>' +
                  '<option value="draft"' + (p.status === 'draft' ? ' selected' : '') + '>Draft</option>' +
                  '<option value="archived"' + (p.status === 'archived' ? ' selected' : '') + '>Diarsipkan</option>' +
                '</select>' +
              '</div>' +
              '<div class="col-4 field">' +
                '<label class="field-label" for="pm-img">Gambar (JPG/PNG/WebP ≤ 200 KB)</label>' +
                '<input class="input" id="pm-img" type="file" accept="image/jpeg,image/png,image/webp">' +
              '</div>' +
            '</div>' +
            '<div class="field"><label class="field-label" for="pm-desc">Deskripsi</label><textarea class="textarea" id="pm-desc" rows="3" required>' + U.esc(p.description || '') + '</textarea></div>' +
            '<div id="pm-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;">' +
              (p.image ? '<button type="button" class="btn btn-secondary btn-sm" id="pm-clear-img">Hapus gambar</button>' : '') +
              '<button type="submit" class="btn btn-primary">Simpan produk</button>' +
            '</div>' +
          '</form>',
        onMount: function (panel, close) {
          var imgInput = panel.querySelector('#pm-img');
          var errEl = panel.querySelector('#pm-err');
          var clearImgBtn = panel.querySelector('#pm-clear-img');
          if (clearImgBtn) {
            clearImgBtn.addEventListener('click', function () {
              pendingImage = null;
              clearImgBtn.disabled = true;
              U.toast('Gambar akan diganti ke placeholder SVG saat disimpan.', 'ok');
            });
          }

          imgInput.addEventListener('change', function () {
            errEl.classList.add('hidden');
            var f = imgInput.files && imgInput.files[0];
            if (!f) return;
            U.readFileDataUrl(f, { maxKb: 200, accept: ['image/jpeg', 'image/png', 'image/webp'] })
              .then(function (dataUrl) {
                pendingImage = dataUrl;
              })
              .catch(function (err) {
                errEl.textContent = err.message;
                errEl.classList.remove('hidden');
                imgInput.value = '';
              });
          });

          panel.querySelector('#prod-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            errEl.classList.add('hidden');
            try {
              var payload = {
                id: p.id || null,
                sku: panel.querySelector('#pm-sku').value,
                name: panel.querySelector('#pm-name').value,
                categoryId: panel.querySelector('#pm-cat').value,
                price: Number(panel.querySelector('#pm-price').value),
                weightGram: Number(panel.querySelector('#pm-weight').value),
                status: panel.querySelector('#pm-status').value,
                description: panel.querySelector('#pm-desc').value,
                image: pendingImage
              };
              if (!p.id) {
                payload.stock = Number(panel.querySelector('#pm-stock').value);
              } else {
                payload.priceNote = panel.querySelector('#pm-pnote').value;
              }
              Store.Catalog.saveProduct(payload);
              close();
              U.toast('Produk disimpan.', 'ok');
              render();
            } catch (err) {
              errEl.textContent = err.message;
              errEl.classList.remove('hidden');
            }
          });
        }
      });
    }

    function openStockModal(product) {
      U.openModal({
        title: 'Mutasi Stok: ' + product.name,
        bodyHtml:
          '<form id="stock-modal-form" class="stack-4">' +
            '<div class="widget row-between"><span class="meta-label">STOK SAAT INI</span><span class="mono" style="font-size:18px;">' + product.stock + ' unit</span></div>' +
            '<div class="field"><label class="field-label" for="sm-delta">Perubahan Jumlah (+ tambah / - koreksi)</label><input class="input mono" id="sm-delta" type="number" step="1" placeholder="Contoh: 10 atau -2" required></div>' +
            '<div class="field"><label class="field-label" for="sm-note">Catatan Mutasi (Wajib)</label><input class="input" id="sm-note" placeholder="Restock gudang / Koreksi opname" required></div>' +
            '<div id="sm-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Simpan mutasi stok</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#stock-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Catalog.updateStock(
                product.id,
                Number(panel.querySelector('#sm-delta').value),
                panel.querySelector('#sm-note').value
              );
              Layout.refreshCounts();
              close();
              U.toast('Stok diperbarui.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#sm-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function openHistoryModal(product) {
      U.openModal({
        title: 'Riwayat Harga & Mutasi Stok: ' + product.sku,
        wide: true,
        bodyHtml:
          '<div class="stack-6">' +
            '<div class="stack-2">' +
              '<span class="meta-label">RIWAYAT HARGA</span>' +
              '<div class="table-wrap"><table class="table"><thead><tr><th>Waktu</th><th class="num">Harga Lama</th><th class="num">Harga Baru</th><th>Catatan</th></tr></thead><tbody>' +
                product.priceHistory.map(function (h) {
                  return '<tr><td>' + U.formatDateTimeWIB(h.at) + '</td><td class="num">' + U.formatRupiah(h.oldPrice) + '</td><td class="num">' + U.formatRupiah(h.newPrice) + '</td><td>' + U.esc(h.note || '-') + '</td></tr>';
                }).join('') +
              '</tbody></table></div>' +
            '</div>' +
            '<div class="stack-2">' +
              '<span class="meta-label">MUTASI STOK</span>' +
              '<div class="table-wrap"><table class="table"><thead><tr><th>Waktu</th><th class="num">Delta</th><th class="num">Stok Akhir</th><th>Catatan</th></tr></thead><tbody>' +
                product.stockMovements.map(function (m) {
                  return '<tr><td>' + U.formatDateTimeWIB(m.at) + '</td><td class="num">' + (m.delta > 0 ? '+' + m.delta : m.delta) + '</td><td class="num">' + m.stockAfter + '</td><td>' + U.esc(m.note || '-') + '</td></tr>';
                }).join('') +
              '</tbody></table></div>' +
            '</div>' +
          '</div>'
      });
    }

    function openCategoryModal(existing) {
      var c = existing || {};
      U.openModal({
        title: c.id ? 'Ubah Kategori' : 'Tambah Kategori',
        bodyHtml:
          '<form id="cat-modal-form" class="stack-4">' +
            '<div class="field"><label class="field-label" for="cm-name">Nama Kategori</label><input class="input" id="cm-name" value="' + U.esc(c.name || '') + '" required></div>' +
            '<div id="cm-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Simpan kategori</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#cat-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Catalog.saveCategory({ id: c.id || null, name: panel.querySelector('#cm-name').value });
              close();
              U.toast('Kategori disimpan.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#cm-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function render() {
      var st = Store.getState();

      tabsEl.innerHTML =
        '<button type="button" role="tab" aria-selected="' + (activeTab === 'produk') + '" class="seg-btn' + (activeTab === 'produk' ? ' is-active' : '') + '" data-tab="produk">Produk (' + st.products.length + ')</button>' +
        '<button type="button" role="tab" aria-selected="' + (activeTab === 'kategori') + '" class="seg-btn' + (activeTab === 'kategori' ? ' is-active' : '') + '" data-tab="kategori">Kategori (' + st.categories.length + ')</button>';

      tabsEl.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeTab = b.getAttribute('data-tab');
          render();
        });
      });

      if (activeTab === 'produk') {
        var list = st.products.filter(function (p) {
          if (statusFilter !== 'all' && p.status !== statusFilter) return false;
          if (searchVal) {
            var q = searchVal.toLowerCase();
            if ((p.name + ' ' + p.sku).toLowerCase().indexOf(q) === -1) return false;
          }
          return true;
        });

        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="card row-between">' +
              '<div class="row" style="flex:1 1 auto;">' +
                '<input class="input" id="ap-search" style="max-width:260px;" placeholder="Cari SKU atau nama..." value="' + U.esc(searchVal) + '">' +
                '<select class="select" id="ap-status" style="max-width:180px;">' +
                  '<option value="all"' + (statusFilter === 'all' ? ' selected' : '') + '>Semua status</option>' +
                  '<option value="active"' + (statusFilter === 'active' ? ' selected' : '') + '>Aktif</option>' +
                  '<option value="draft"' + (statusFilter === 'draft' ? ' selected' : '') + '>Draft</option>' +
                  '<option value="archived"' + (statusFilter === 'archived' ? ' selected' : '') + '>Diarsipkan</option>' +
                '</select>' +
              '</div>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-prod-btn">' + U.icon('plus', 14) + '<span>Tambah produk</span></button>' +
            '</div>' +

            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>SKU</th><th>Produk</th><th>Kategori</th><th class="num">Harga</th><th class="num">Stok</th><th>Status</th><th>Aksi</th></tr></thead>' +
                '<tbody>' +
                  list.map(function (p) {
                    var cat = st.categories.find(function (c) { return c.id === p.categoryId; });
                    var sLabel = p.status === 'active' ? 'Aktif' : (p.status === 'draft' ? 'Draft' : 'Arsip');
                    return (
                      '<tr>' +
                        '<td>' + U.esc(p.sku) + '</td>' +
                        '<td><div style="font-family:var(--font-display); font-size:13px;">' + U.esc(p.name) + '</div><div class="meta-label">' + p.weightGram + ' g</div></td>' +
                        '<td>' + U.esc(cat ? cat.name : '-') + '</td>' +
                        '<td class="num">' + U.formatRupiah(p.price) + '</td>' +
                        '<td class="num">' + p.stock + '</td>' +
                        '<td><span class="tag-pill">' + sLabel + '</span></td>' +
                        '<td>' +
                          '<div class="row" style="gap:4px;">' +
                            '<button type="button" class="mini-link" data-edit-prod="' + U.esc(p.id) + '">Ubah</button>' +
                            '<button type="button" class="mini-link" data-stock-prod="' + U.esc(p.id) + '">Stok</button>' +
                            '<button type="button" class="mini-link" data-hist-prod="' + U.esc(p.id) + '">Riwayat</button>' +
                          '</div>' +
                        '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>';

        var sIn = document.getElementById('ap-search');
        sIn.addEventListener('input', function () { searchVal = sIn.value; render(); });
        var stSel = document.getElementById('ap-status');
        stSel.addEventListener('change', function () { statusFilter = stSel.value; render(); });

        document.getElementById('add-prod-btn').addEventListener('click', function () { openProductModal(); });
        root.querySelectorAll('[data-edit-prod]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openProductModal(st.products.find(function (p) { return p.id === btn.getAttribute('data-edit-prod'); }));
          });
        });
        root.querySelectorAll('[data-stock-prod]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openStockModal(st.products.find(function (p) { return p.id === btn.getAttribute('data-stock-prod'); }));
          });
        });
        root.querySelectorAll('[data-hist-prod]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openHistoryModal(st.products.find(function (p) { return p.id === btn.getAttribute('data-hist-prod'); }));
          });
        });
      }

      if (activeTab === 'kategori') {
        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<h2 class="h3">Daftar Kategori Produk</h2>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-cat-btn">' + U.icon('plus', 14) + '<span>Tambah kategori</span></button>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>Nama Kategori</th><th>Slug</th><th class="num">Jumlah Produk</th><th>Status</th><th>Aksi</th></tr></thead>' +
                '<tbody>' +
                  st.categories.map(function (c) {
                    var cnt = st.products.filter(function (p) { return p.categoryId === c.id; }).length;
                    return (
                      '<tr>' +
                        '<td>' + U.esc(c.name) + '</td>' +
                        '<td>' + U.esc(c.slug) + '</td>' +
                        '<td class="num">' + cnt + '</td>' +
                        '<td><span class="tag-pill">' + (c.active ? 'Aktif' : 'Nonaktif') + '</span></td>' +
                        '<td>' +
                          '<div class="row" style="gap:4px;">' +
                            '<button type="button" class="mini-link" data-edit-cat="' + U.esc(c.id) + '">Ubah</button>' +
                            '<button type="button" class="mini-link" data-tog-cat="' + U.esc(c.id) + '">' + (c.active ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
                          '</div>' +
                        '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>';

        document.getElementById('add-cat-btn').addEventListener('click', function () { openCategoryModal(); });
        root.querySelectorAll('[data-edit-cat]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openCategoryModal(st.categories.find(function (c) { return c.id === btn.getAttribute('data-edit-cat'); }));
          });
        });
        root.querySelectorAll('[data-tog-cat]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Store.Catalog.toggleCategory(btn.getAttribute('data-tog-cat'));
            U.toast('Status kategori diperbarui.', 'ok');
            render();
          });
        });
      }
    }

    render();
  };
})();
