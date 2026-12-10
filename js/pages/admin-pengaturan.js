(function () {
  'use strict';

  window.onPageReady = function () {
    var tabsEl = document.getElementById('set-tabs');
    var root = document.getElementById('admin-set-root');
    var activeTab = 'kurir';

    var tabs = [
      { key: 'kurir', label: 'Kurir' },
      { key: 'voucher', label: 'Voucher' },
      { key: 'rekening', label: 'Rekening Bank' },
      { key: 'toko', label: 'Pengaturan Toko' }
    ];

    function openVoucherModal(existing) {
      var v = existing || {};
      var fromStr = v.validFrom ? U.wibDateKey(v.validFrom) : U.wibDateKey(new Date().toISOString());
      var untilDate = new Date();
      untilDate.setDate(untilDate.getDate() + 30);
      var untilStr = v.validUntil ? U.wibDateKey(v.validUntil) : U.wibDateKey(untilDate.toISOString());

      U.openModal({
        title: v.id ? 'Ubah Voucher: ' + v.code : 'Tambah Voucher Baru',
        wide: true,
        bodyHtml:
          '<form id="vch-modal-form" class="stack-4">' +
            '<div class="grid-12" style="gap:12px;">' +
              '<div class="col-4 field"><label class="field-label" for="vm-code">Kode</label><input class="input mono" id="vm-code" value="' + U.esc(v.code || '') + '" placeholder="PROMO20" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-type">Tipe</label><select class="select" id="vm-type"><option value="percent"' + (v.type === 'percent' ? ' selected' : '') + '>Persen (%)</option><option value="nominal"' + (v.type !== 'percent' ? ' selected' : '') + '>Nominal (Rp)</option></select></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-val">Nilai Diskon</label><input class="input mono" id="vm-val" type="number" min="1" value="' + (v.value || 10) + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-min">Min. Belanja (Rp)</label><input class="input mono" id="vm-min" type="number" min="0" value="' + (v.minSpend || 0) + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-max">Maks. Potongan (Opsional)</label><input class="input mono" id="vm-max" type="number" min="0" value="' + (v.maxDiscount !== null && v.maxDiscount !== undefined ? v.maxDiscount : '') + '"></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-quota">Kuota Total</label><input class="input mono" id="vm-quota" type="number" min="1" value="' + (v.quota || 20) + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-limit">Batas Per Akun</label><input class="input mono" id="vm-limit" type="number" min="1" value="' + (v.perUserLimit || 1) + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-from">Berlaku Dari</label><input class="input mono" id="vm-from" type="date" value="' + U.esc(fromStr) + '" required></div>' +
              '<div class="col-4 field"><label class="field-label" for="vm-until">Sampai Tanggal</label><input class="input mono" id="vm-until" type="date" value="' + U.esc(untilStr) + '" required></div>' +
            '</div>' +
            '<label class="row" style="gap:8px;"><input type="checkbox" id="vm-active"' + (v.active !== false ? ' checked' : '') + '><span>Voucher aktif</span></label>' +
            '<div id="vm-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Simpan voucher</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#vch-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Admin.saveVoucher({
                id: v.id || null,
                code: panel.querySelector('#vm-code').value,
                type: panel.querySelector('#vm-type').value,
                value: Number(panel.querySelector('#vm-val').value),
                minSpend: Number(panel.querySelector('#vm-min').value),
                maxDiscount: panel.querySelector('#vm-max').value,
                quota: Number(panel.querySelector('#vm-quota').value),
                perUserLimit: Number(panel.querySelector('#vm-limit').value),
                validFrom: panel.querySelector('#vm-from').value,
                validUntil: panel.querySelector('#vm-until').value,
                active: panel.querySelector('#vm-active').checked
              });
              close();
              U.toast('Voucher disimpan.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#vm-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function openBankModal(existing) {
      var b = existing || {};
      U.openModal({
        title: b.id ? 'Ubah Rekening Bank' : 'Tambah Rekening Bank',
        bodyHtml:
          '<form id="bnk-modal-form" class="stack-4">' +
            '<div class="field"><label class="field-label" for="bm-name">Nama Bank</label><input class="input" id="bm-name" value="' + U.esc(b.bankName || '') + '" placeholder="BCA / Mandiri / BRI" required></div>' +
            '<div class="field"><label class="field-label" for="bm-num">Nomor Rekening</label><input class="input mono" id="bm-num" value="' + U.esc(b.accountNumber || '') + '" required></div>' +
            '<div class="field"><label class="field-label" for="bm-hold">Atas Nama</label><input class="input" id="bm-hold" value="' + U.esc(b.holderName || 'PT SeaSide Studios') + '" required></div>' +
            '<label class="row" style="gap:8px;"><input type="checkbox" id="bm-active"' + (b.active !== false ? ' checked' : '') + '><span>Aktif untuk pembayaran manual</span></label>' +
            '<div id="bm-err" class="field-error hidden"></div>' +
            '<div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Simpan rekening</button></div>' +
          '</form>',
        onMount: function (panel, close) {
          panel.querySelector('#bnk-modal-form').addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Admin.saveBankAccount({
                id: b.id || null,
                bankName: panel.querySelector('#bm-name').value,
                accountNumber: panel.querySelector('#bm-num').value,
                holderName: panel.querySelector('#bm-hold').value,
                active: panel.querySelector('#bm-active').checked
              });
              close();
              U.toast('Rekening bank disimpan.', 'ok');
              render();
            } catch (err) {
              var el = panel.querySelector('#bm-err');
              el.textContent = err.message;
              el.classList.remove('hidden');
            }
          });
        }
      });
    }

    function render() {
      var st = Store.getState();

      tabsEl.innerHTML = tabs.map(function (t) {
        var active = activeTab === t.key;
        return '<button type="button" role="tab" aria-selected="' + active + '" class="seg-btn' + (active ? ' is-active' : '') + '" data-tab="' + t.key + '">' + U.esc(t.label) + '</button>';
      }).join('');

      tabsEl.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeTab = b.getAttribute('data-tab');
          render();
        });
      });

      if (activeTab === 'kurir') {
        root.innerHTML =
          '<div class="grid-12">' +
            st.couriers.map(function (c) {
              return (
                '<form class="col-4 card card-pad-lg stack-3" data-courier-form="' + U.esc(c.code) + '">' +
                  '<div class="row-between">' +
                    '<strong class="h3">' + U.esc(c.name) + '</strong>' +
                    '<span class="mono meta-label">' + U.esc(c.code) + '</span>' +
                  '</div>' +
                  '<div class="field"><label class="field-label">Tarif Dasar (Rp)</label><input class="input mono" name="baseFee" type="number" min="0" value="' + c.baseFee + '" required></div>' +
                  '<div class="field"><label class="field-label">Tarif Per Kg (Rp)</label><input class="input mono" name="perKgFee" type="number" min="0" value="' + c.perKgFee + '" required></div>' +
                  '<div class="field"><label class="field-label">Estimasi Tiba</label><input class="input" name="estimate" value="' + U.esc(c.estimate) + '" required></div>' +
                  '<label class="row" style="gap:8px;"><input type="checkbox" name="active"' + (c.active ? ' checked' : '') + '><span>Aktif</span></label>' +
                  '<button type="submit" class="btn btn-primary btn-sm">Simpan ' + U.esc(c.name) + '</button>' +
                '</form>'
              );
            }).join('') +
          '</div>';

        root.querySelectorAll('[data-courier-form]').forEach(function (f) {
          f.addEventListener('submit', function (e) {
            e.preventDefault();
            try {
              Store.Admin.saveCourier({
                code: f.getAttribute('data-courier-form'),
                baseFee: Number(f.querySelector('[name="baseFee"]').value),
                perKgFee: Number(f.querySelector('[name="perKgFee"]').value),
                estimate: f.querySelector('[name="estimate"]').value,
                active: f.querySelector('[name="active"]').checked
              });
              U.toast('Tarif kurir diperbarui.', 'ok');
              render();
            } catch (err) {
              U.toast(err.message, 'err');
            }
          });
        });
      }

      if (activeTab === 'voucher') {
        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<h2 class="h3">Daftar Voucher Promo</h2>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-vch-btn">' + U.icon('plus', 14) + '<span>Tambah voucher</span></button>' +
            '</div>' +
            '<div class="table-wrap"><table class="table"><thead><tr><th>Kode</th><th>Diskon</th><th class="num">Min. Belanja</th><th class="num">Terpakai/Kuota</th><th>Berlaku Sampai</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              st.vouchers.map(function (v) {
                var expired = v.validUntil && Date.now() > new Date(v.validUntil).getTime();
                var discText = v.type === 'percent'
                  ? v.value + '%' + (v.maxDiscount ? ' (maks ' + U.formatRupiah(v.maxDiscount) + ')' : '')
                  : U.formatRupiah(v.value);
                return (
                  '<tr>' +
                    '<td>' + U.esc(v.code) + '</td>' +
                    '<td>' + U.esc(discText) + '</td>' +
                    '<td class="num">' + U.formatRupiah(v.minSpend) + '</td>' +
                    '<td class="num">' + v.usedCount + ' / ' + v.quota + '</td>' +
                    '<td>' + U.formatDateWIB(v.validUntil) + '</td>' +
                    '<td><span class="tag-pill">' + (!v.active ? 'Nonaktif' : (expired ? 'Kedaluwarsa' : 'Aktif')) + '</span></td>' +
                    '<td><button type="button" class="mini-link" data-edit-vch="' + U.esc(v.id) + '">Ubah</button></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        document.getElementById('add-vch-btn').addEventListener('click', function () { openVoucherModal(); });
        root.querySelectorAll('[data-edit-vch]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openVoucherModal(st.vouchers.find(function (x) { return x.id === btn.getAttribute('data-edit-vch'); }));
          });
        });
      }

      if (activeTab === 'rekening') {
        root.innerHTML =
          '<div class="stack-4">' +
            '<div class="row-between">' +
              '<h2 class="h3">Rekening Bank Transfer Manual</h2>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-bnk-btn">' + U.icon('plus', 14) + '<span>Tambah rekening</span></button>' +
            '</div>' +
            '<div class="table-wrap"><table class="table"><thead><tr><th>Bank</th><th>No. Rekening</th><th>Atas Nama</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              st.bankAccounts.map(function (b) {
                return (
                  '<tr>' +
                    '<td>' + U.esc(b.bankName) + '</td>' +
                    '<td>' + U.esc(b.accountNumber) + '</td>' +
                    '<td>' + U.esc(b.holderName) + '</td>' +
                    '<td><span class="tag-pill">' + (b.active ? 'Aktif' : 'Nonaktif') + '</span></td>' +
                    '<td><button type="button" class="mini-link" data-edit-bnk="' + U.esc(b.id) + '">Ubah</button></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        document.getElementById('add-bnk-btn').addEventListener('click', function () { openBankModal(); });
        root.querySelectorAll('[data-edit-bnk]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openBankModal(st.bankAccounts.find(function (x) { return x.id === btn.getAttribute('data-edit-bnk'); }));
          });
        });
      }

      if (activeTab === 'toko') {
        var cfg = st.settings;
        root.innerHTML =
          '<div class="grid-12">' +
            '<form id="store-cfg-form" class="col-6 card card-pad-lg stack-4">' +
              '<h2 class="h3">Aturan Otomatis &amp; Metode Pembayaran</h2>' +
              '<div class="field"><label class="field-label" for="cfg-due">Batas Waktu Pembayaran (Jam)</label><input class="input mono" id="cfg-due" type="number" min="1" value="' + cfg.paymentDueHours + '" required></div>' +
              '<div class="field"><label class="field-label" for="cfg-auto">Otomatis Selesai Setelah Dikirim (Hari)</label><input class="input mono" id="cfg-auto" type="number" min="1" value="' + cfg.autoCompleteDays + '" required></div>' +
              '<div class="field"><label class="field-label" for="cfg-low">Ambang Stok Menipis</label><input class="input mono" id="cfg-low" type="number" min="0" value="' + cfg.lowStockThreshold + '" required></div>' +
              '<label class="row" style="gap:8px;"><input type="checkbox" id="cfg-sim"' + (cfg.enableSimulation ? ' checked' : '') + '><span>Aktifkan simulasi pembayaran online</span></label>' +
              '<label class="row" style="gap:8px;"><input type="checkbox" id="cfg-trf"' + (cfg.enableManualTransfer ? ' checked' : '') + '><span>Aktifkan transfer bank manual</span></label>' +
              '<button type="submit" class="btn btn-primary">Simpan pengaturan toko</button>' +
            '</form>' +
          '</div>';

        document.getElementById('store-cfg-form').addEventListener('submit', function (e) {
          e.preventDefault();
          try {
            Store.Admin.saveSettings({
              paymentDueHours: Number(document.getElementById('cfg-due').value),
              autoCompleteDays: Number(document.getElementById('cfg-auto').value),
              lowStockThreshold: Number(document.getElementById('cfg-low').value),
              enableSimulation: document.getElementById('cfg-sim').checked,
              enableManualTransfer: document.getElementById('cfg-trf').checked
            });
            U.toast('Pengaturan toko disimpan.', 'ok');
            render();
          } catch (err) {
            U.toast(err.message, 'err');
          }
        });
      }
    }

    render();
  };
})();
