(function (global) {
  'use strict';

  var STATE_KEY = 'seaside:v1:state';
  var SESSION_KEY = 'seaside:v1:session';
  var THEME_KEY = 'seaside:v1:theme';

  var ALLOWED_TRANSITIONS = {
    pending_payment:       ['awaiting_verification', 'processing', 'expired', 'cancelled'],
    awaiting_verification: ['processing', 'pending_payment', 'cancelled'],
    processing:            ['shipped', 'cancelled'],
    shipped:               ['completed'],
    completed:             [],
    cancelled:             [],
    expired:               []
  };

  var storageError = null;
  var sweepTimer = null;

  function storageGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (e) {
      reportStorageError('Gagal membaca penyimpanan lokal (localStorage). Pastikan cookie/penyimpanan situs diaktifkan pada peramban Anda.');
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      global.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      reportStorageError('Penyimpanan lokal (localStorage) penuh atau tidak tersedia. Hapus sebagian data situs atau gunakan ukuran gambar lebih kecil (≤ 200 KB).');
      return false;
    }
  }

  function storageRemove(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (e) {
      /* ignore */
    }
  }

  function reportStorageError(msg) {
    storageError = msg;
    if (global.U && typeof global.U.toast === 'function') {
      global.U.toast(msg, 'err');
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    var raw = storageGet(STATE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.products)) {
          return parsed;
        }
      } catch (e) {
        /* re-seed on corrupt JSON */
      }
    }
    var seed = global.SEASIDE_SEED();
    storageSet(STATE_KEY, JSON.stringify(seed));
    return seed;
  }

  function getState() {
    return loadState();
  }

  function commit(mutator) {
    var draft = clone(loadState());
    var result = mutator(draft);
    var ok = storageSet(STATE_KEY, JSON.stringify(draft));
    if (!ok) {
      throw new Error(storageError || 'Gagal menyimpan perubahan ke localStorage.');
    }
    return result;
  }

  function getSession() {
    var userId = storageGet(SESSION_KEY);
    if (!userId) return null;
    var state = getState();
    var user = state.users.find(function (u) { return u.id === userId; });
    if (!user || user.status === 'deleted') {
      storageRemove(SESSION_KEY);
      return null;
    }
    return user;
  }

  function setSession(userId) {
    if (userId) {
      storageSet(SESSION_KEY, userId);
    } else {
      storageRemove(SESSION_KEY);
    }
  }

  function pushNotification(draft, userId, title, message, link) {
    draft.notifications.unshift({
      id: U.uid('ntf'),
      userId: userId,
      title: title,
      message: message,
      link: link || 'notifikasi.html',
      read: false,
      createdAt: new Date().toISOString()
    });
  }

  function notifyAdmins(draft, title, message, link) {
    draft.users.filter(function (u) { return u.role === 'admin' && u.status === 'active'; })
      .forEach(function (adm) {
        pushNotification(draft, adm.id, title, message, link);
      });
  }

  function transitionOrder(order, nextStatus, note, atIso) {
    var allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (allowed.indexOf(nextStatus) === -1) {
      throw new Error('Transisi status dari "' + order.status + '" ke "' + nextStatus + '" tidak diizinkan oleh aturan bisnis.');
    }
    order.status = nextStatus;
    order.statusHistory.push({
      status: nextStatus,
      at: atIso || new Date().toISOString(),
      note: note || ''
    });
  }

  function restoreOrderInventory(draft, order, reasonNote) {
    var now = new Date().toISOString();
    order.items.forEach(function (it) {
      var prod = draft.products.find(function (p) { return p.id === it.productId; });
      if (prod) {
        prod.stock = Number(prod.stock) + Number(it.qty);
        prod.stockMovements.unshift({
          delta: Number(it.qty),
          stockAfter: prod.stock,
          at: now,
          note: (reasonNote || 'Pengembalian stok') + ' (' + order.number + ')'
        });
      }
    });
    if (order.voucherCode) {
      var v = draft.vouchers.find(function (vc) { return vc.code === order.voucherCode; });
      if (v && v.usedCount > 0) {
        v.usedCount -= 1;
      }
    }
  }

  function sweep() {
    var state = getState();
    var nowMs = Date.now();
    var autoDays = Number((state.settings && state.settings.autoCompleteDays) || 7);
    var autoMs = autoDays * 24 * 60 * 60 * 1000;

    var needsWork = state.orders.some(function (o) {
      if (o.status === 'pending_payment' && o.paymentDueAt && new Date(o.paymentDueAt).getTime() <= nowMs) {
        return true;
      }
      if (o.status === 'shipped' && o.shippedAt && (new Date(o.shippedAt).getTime() + autoMs) <= nowMs) {
        return true;
      }
      return false;
    });

    if (!needsWork) return;

    commit(function (draft) {
      var nowIso = new Date().toISOString();
      draft.orders.forEach(function (o) {
        if (o.status === 'pending_payment' && o.paymentDueAt && new Date(o.paymentDueAt).getTime() <= nowMs) {
          transitionOrder(o, 'expired', 'Melewati batas waktu pembayaran (otomatis)', nowIso);
          restoreOrderInventory(draft, o, 'Pesanan kedaluwarsa');
          pushNotification(
            draft,
            o.userId,
            'Pesanan kedaluwarsa',
            'Pesanan ' + o.number + ' melewati batas waktu pembayaran dan otomatis dibatalkan.',
            'pesanan-detail.html?id=' + o.id
          );
        } else if (o.status === 'shipped' && o.shippedAt && (new Date(o.shippedAt).getTime() + autoMs) <= nowMs) {
          transitionOrder(o, 'completed', 'Selesai otomatis setelah ' + autoDays + ' hari pengiriman', nowIso);
          pushNotification(
            draft,
            o.userId,
            'Pesanan selesai otomatis',
            'Pesanan ' + o.number + ' telah ditandai selesai. Berikan ulasan produk Anda.',
            'pesanan-detail.html?id=' + o.id
          );
        }
      });
    });
  }

  function init() {
    loadState();
    sweep();
    if (!sweepTimer) {
      sweepTimer = setInterval(sweep, 60000);
    }
  }

  function reset() {
    var seed = global.SEASIDE_SEED();
    storageSet(STATE_KEY, JSON.stringify(seed));
    storageRemove(SESSION_KEY);
    return seed;
  }

  /* ================= AUTH ================= */
  var Auth = {
    register: function (payload) {
      var fullName = String(payload.fullName || '').trim().toUpperCase();
      var username = String(payload.username || '').trim().toLowerCase();
      var password = String(payload.password || '');
      var nik = String(payload.nik || '').trim();
      var phone = String(payload.phone || '').trim();
      var email = String(payload.email || '').trim().toLowerCase();
      var addr = payload.address || {};

      if (!fullName || fullName.length < 2) {
        throw new Error('Nama lengkap wajib diisi minimal 2 huruf.');
      }
      if (!/^[a-zA-Z0-9_.]{4,30}$/.test(username)) {
        throw new Error('Username harus 4–30 karakter dan hanya berisi huruf, angka, titik (.), atau garis bawah (_).');
      }
      if (!/^\d{16}$/.test(nik)) {
        throw new Error('NIK harus berupa 16 digit angka.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Format email tidak valid. Contoh: nama@domain.id.');
      }
      if (!/^(08|\+62)\d{8,13}$/.test(phone.replace(/[\s-]/g, ''))) {
        throw new Error('Nomor telepon harus berformat Indonesia (diawali 08 atau +62, minimal 10 digit).');
      }
      if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        throw new Error('Password minimal 8 karakter dan wajib mengandung huruf serta angka.');
      }
      if (!String(addr.province || '').trim() || !String(addr.city || '').trim() ||
          !String(addr.district || '').trim() || !String(addr.postalCode || '').trim() ||
          !String(addr.fullAddress || '').trim()) {
        throw new Error('Lengkapi seluruh kolom alamat rumah (provinsi, kota, kecamatan, kode pos, dan alamat lengkap).');
      }

      var user = commit(function (draft) {
        if (draft.users.some(function (u) { return u.status !== 'deleted' && u.username.toLowerCase() === username; })) {
          throw new Error('Username sudah digunakan. Pilih username lain.');
        }
        if (draft.users.some(function (u) { return u.status !== 'deleted' && u.nik === nik; })) {
          throw new Error('NIK sudah terdaftar pada akun lain.');
        }
        if (draft.users.some(function (u) { return u.status !== 'deleted' && u.email.toLowerCase() === email; })) {
          throw new Error('Email sudah terdaftar. Gunakan email lain atau masuk ke akun Anda.');
        }

        var userId = U.uid('usr');
        var newUser = {
          id: userId,
          username: username,
          password: password,
          role: 'user',
          fullName: fullName,
          nik: nik,
          phone: phone.replace(/[\s-]/g, ''),
          email: email,
          status: 'active',
          mustChangePassword: false,
          createdAt: new Date().toISOString()
        };
        draft.users.push(newUser);
        draft.addresses.push({
          id: U.uid('adr'),
          userId: userId,
          recipient: fullName,
          phone: phone.replace(/[\s-]/g, ''),
          province: String(addr.province).trim(),
          city: String(addr.city).trim(),
          district: String(addr.district).trim(),
          postalCode: String(addr.postalCode).trim(),
          fullAddress: String(addr.fullAddress).trim(),
          isPrimary: true
        });
        draft.carts[userId] = [];
        draft.wishlists[userId] = [];
        pushNotification(draft, userId, 'Selamat datang di SeaSide', 'Akun Anda berhasil dibuat. Jelajahi katalog untuk mulai berbelanja.', 'katalog.html');
        return newUser;
      });

      setSession(user.id);
      return user;
    },

    login: function (identifier, password) {
      var idKey = String(identifier || '').trim().toLowerCase();
      var pwd = String(password || '');
      if (!idKey || !pwd) {
        throw new Error('Masukkan username/email dan password Anda.');
      }
      var state = getState();
      var user = state.users.find(function (u) {
        return u.status !== 'deleted' &&
          (u.username.toLowerCase() === idKey || u.email.toLowerCase() === idKey);
      });
      if (!user || user.password !== pwd) {
        throw new Error('Username/email atau password tidak cocok. Periksa kembali kredensial Anda.');
      }
      if (user.status === 'suspended') {
        throw new Error('Akun Anda sedang ditangguhkan oleh admin. Hubungi admin untuk mengaktifkan kembali.');
      }
      if (user.status === 'inactive') {
        return { needsReactivation: true, user: user };
      }
      setSession(user.id);
      return { needsReactivation: false, user: user };
    },

    reactivate: function (userId, password) {
      var user = commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId; });
        if (!u || u.password !== password) {
          throw new Error('Password tidak sesuai untuk reaktivasi akun.');
        }
        if (u.status === 'suspended') {
          throw new Error('Akun ditangguhkan oleh admin dan tidak dapat diaktifkan sendiri.');
        }
        u.status = 'active';
        return u;
      });
      setSession(user.id);
      return user;
    },

    logout: function () {
      setSession(null);
    },

    changePassword: function (userId, oldPwd, newPwd) {
      if (String(newPwd || '').length < 8 || !/[a-zA-Z]/.test(newPwd) || !/\d/.test(newPwd)) {
        throw new Error('Password baru minimal 8 karakter serta mengandung huruf dan angka.');
      }
      commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId; });
        if (!u) throw new Error('Pengguna tidak ditemukan.');
        if (u.password !== oldPwd) {
          throw new Error('Password lama tidak cocok.');
        }
        u.password = newPwd;
      });
    },

    changeAdminFirstPassword: function (userId, oldPwd, newPwd) {
      if (String(newPwd || '').length < 8 || !/[a-zA-Z]/.test(newPwd) || !/\d/.test(newPwd)) {
        throw new Error('Password baru minimal 8 karakter serta mengandung huruf dan angka.');
      }
      if (newPwd === 'admin123') {
        throw new Error('Password baru tidak boleh sama dengan password bawaan (admin123).');
      }
      commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId && x.role === 'admin'; });
        if (!u) throw new Error('Akun admin tidak ditemukan.');
        if (u.password !== oldPwd) {
          throw new Error('Password lama tidak cocok.');
        }
        u.password = newPwd;
        u.mustChangePassword = false;
      });
    },

    deactivateAccount: function (userId, password) {
      commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId; });
        if (!u) throw new Error('Pengguna tidak ditemukan.');
        if (u.role === 'admin') throw new Error('Akun admin tidak dapat dinonaktifkan.');
        if (u.password !== password) throw new Error('Password konfirmasi salah.');
        u.status = 'inactive';
      });
      setSession(null);
    },

    deleteAccount: function (userId, password) {
      commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId; });
        if (!u) throw new Error('Pengguna tidak ditemukan.');
        if (u.role === 'admin') throw new Error('Akun admin tidak dapat dihapus.');
        if (u.password !== password) throw new Error('Password konfirmasi salah.');

        var activeStatuses = ['pending_payment', 'awaiting_verification', 'processing', 'shipped'];
        var hasActiveOrder = draft.orders.some(function (o) {
          return o.userId === userId && activeStatuses.indexOf(o.status) !== -1;
        });
        if (hasActiveOrder) {
          throw new Error('Penghapusan ditolak karena masih ada pesanan aktif (menunggu pembayaran, verifikasi, diproses, atau dikirim). Selesaikan atau batalkan pesanan terlebih dahulu.');
        }

        u.status = 'deleted';
        u.fullName = 'PENGGUNA TERHAPUS';
        u.email = '';
        u.phone = '';
        u.nik = '';
        u.username = 'deleted-' + u.id;
        u.password = '';
        draft.addresses = draft.addresses.filter(function (a) { return a.userId !== userId; });
        delete draft.carts[userId];
        delete draft.wishlists[userId];
      });
      setSession(null);
    }
  };

  /* ================= PROFILE & ADDRESSES ================= */
  var Profile = {
    update: function (userId, payload) {
      var fullName = String(payload.fullName || '').trim().toUpperCase();
      var phone = String(payload.phone || '').trim().replace(/[\s-]/g, '');
      var email = String(payload.email || '').trim().toLowerCase();

      if (!fullName || fullName.length < 2) {
        throw new Error('Nama lengkap minimal 2 huruf.');
      }
      if (!/^(08|\+62)\d{8,13}$/.test(phone)) {
        throw new Error('Nomor telepon harus berformat Indonesia (08xx atau +62xx).');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Format email tidak valid.');
      }

      return commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId; });
        if (!u) throw new Error('Akun tidak ditemukan.');
        var conflict = draft.users.some(function (x) {
          return x.id !== userId && x.status !== 'deleted' && x.email.toLowerCase() === email;
        });
        if (conflict) throw new Error('Email tersebut sudah dipakai akun lain.');
        u.fullName = fullName;
        u.phone = phone;
        u.email = email;
        return u;
      });
    },

    listAddresses: function (userId) {
      return getState().addresses.filter(function (a) { return a.userId === userId; });
    },

    saveAddress: function (userId, addr) {
      var recipient = String(addr.recipient || '').trim();
      var phone = String(addr.phone || '').trim().replace(/[\s-]/g, '');
      var province = String(addr.province || '').trim();
      var city = String(addr.city || '').trim();
      var district = String(addr.district || '').trim();
      var postalCode = String(addr.postalCode || '').trim();
      var fullAddress = String(addr.fullAddress || '').trim();

      if (!recipient || !phone || !province || !city || !district || !postalCode || !fullAddress) {
        throw new Error('Semua kolom alamat wajib diisi.');
      }
      if (!/^\d{5}$/.test(postalCode)) {
        throw new Error('Kode pos harus 5 digit angka.');
      }

      return commit(function (draft) {
        var userAddrs = draft.addresses.filter(function (a) { return a.userId === userId; });
        var makePrimary = Boolean(addr.isPrimary) || userAddrs.length === 0;
        if (makePrimary) {
          userAddrs.forEach(function (a) { a.isPrimary = false; });
        }
        if (addr.id) {
          var existing = draft.addresses.find(function (a) { return a.id === addr.id && a.userId === userId; });
          if (!existing) throw new Error('Alamat tidak ditemukan.');
          existing.recipient = recipient;
          existing.phone = phone;
          existing.province = province;
          existing.city = city;
          existing.district = district;
          existing.postalCode = postalCode;
          existing.fullAddress = fullAddress;
          if (makePrimary) existing.isPrimary = true;
          return existing;
        }
        var created = {
          id: U.uid('adr'),
          userId: userId,
          recipient: recipient,
          phone: phone,
          province: province,
          city: city,
          district: district,
          postalCode: postalCode,
          fullAddress: fullAddress,
          isPrimary: makePrimary
        };
        draft.addresses.push(created);
        return created;
      });
    },

    setPrimaryAddress: function (userId, addressId) {
      commit(function (draft) {
        var found = false;
        draft.addresses.forEach(function (a) {
          if (a.userId === userId) {
            if (a.id === addressId) {
              a.isPrimary = true;
              found = true;
            } else {
              a.isPrimary = false;
            }
          }
        });
        if (!found) throw new Error('Alamat tidak ditemukan.');
      });
    },

    deleteAddress: function (userId, addressId) {
      commit(function (draft) {
        var userAddrs = draft.addresses.filter(function (a) { return a.userId === userId; });
        if (userAddrs.length <= 1) {
          throw new Error('Minimal satu alamat harus tersimpan di buku alamat.');
        }
        var target = userAddrs.find(function (a) { return a.id === addressId; });
        if (!target) throw new Error('Alamat tidak ditemukan.');
        draft.addresses = draft.addresses.filter(function (a) { return a.id !== addressId; });
        if (target.isPrimary) {
          var first = draft.addresses.find(function (a) { return a.userId === userId; });
          if (first) first.isPrimary = true;
        }
      });
    }
  };

  /* ================= CATALOG ================= */
  var Catalog = {
    getCategories: function (onlyActive) {
      var cats = getState().categories;
      return onlyActive ? cats.filter(function (c) { return c.active; }) : cats;
    },

    getProductStats: function (productId, stateOpt) {
      var st = stateOpt || getState();
      var revs = st.reviews.filter(function (r) { return r.productId === productId && !r.hidden; });
      if (!revs.length) return { avgRating: 0, reviewCount: 0 };
      var sum = revs.reduce(function (acc, r) { return acc + Number(r.rating); }, 0);
      return {
        avgRating: Math.round((sum / revs.length) * 10) / 10,
        reviewCount: revs.length
      };
    },

    query: function (opts) {
      opts = opts || {};
      var st = getState();
      var activeCatIds = {};
      st.categories.forEach(function (c) {
        if (c.active) activeCatIds[c.id] = true;
      });

      var list = st.products.filter(function (p) {
        if (!opts.includeAll && p.status !== 'active') return false;
        if (!opts.includeAll && !activeCatIds[p.categoryId]) return false;
        if (opts.categoryId && p.categoryId !== opts.categoryId) return false;
        if (opts.status && p.status !== opts.status) return false;
        if (opts.minPrice !== undefined && opts.minPrice !== null && opts.minPrice !== '' && p.price < Number(opts.minPrice)) return false;
        if (opts.maxPrice !== undefined && opts.maxPrice !== null && opts.maxPrice !== '' && p.price > Number(opts.maxPrice)) return false;
        if (opts.search) {
          var q = String(opts.search).trim().toLowerCase();
          var hay = (p.name + ' ' + p.description + ' ' + p.sku).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var sort = opts.sort || 'newest';
      list.sort(function (a, b) {
        if (sort === 'price_asc') return a.price - b.price;
        if (sort === 'price_desc') return b.price - a.price;
        if (sort === 'rating') {
          var sa = Catalog.getProductStats(a.id, st).avgRating;
          var sb = Catalog.getProductStats(b.id, st).avgRating;
          return sb - sa || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      var perPage = opts.perPage || 12;
      var total = list.length;
      var totalPages = Math.max(1, Math.ceil(total / perPage));
      var page = Math.min(Math.max(1, Number(opts.page) || 1), totalPages);
      var start = (page - 1) * perPage;
      return {
        items: list.slice(start, start + perPage),
        total: total,
        page: page,
        totalPages: totalPages
      };
    },

    getBySlug: function (slug) {
      return getState().products.find(function (p) { return p.slug === slug; }) || null;
    },

    getById: function (id) {
      return getState().products.find(function (p) { return p.id === id; }) || null;
    },

    saveProduct: function (data) {
      var sku = String(data.sku || '').trim().toUpperCase();
      var name = String(data.name || '').trim();
      var categoryId = String(data.categoryId || '').trim();
      var description = String(data.description || '').trim();
      var price = Number(data.price);
      var stock = Number(data.stock);
      var weightGram = Number(data.weightGram);
      var status = data.status || 'active';

      if (!sku || !name || !categoryId || !description) {
        throw new Error('SKU, nama produk, kategori, dan deskripsi wajib diisi.');
      }
      if (!Number.isInteger(price) || price <= 0) {
        throw new Error('Harga harus berupa bilangan bulat Rupiah lebih dari 0.');
      }
      if (!Number.isInteger(weightGram) || weightGram <= 0) {
        throw new Error('Berat produk harus bilangan bulat gram lebih dari 0.');
      }

      return commit(function (draft) {
        var now = new Date().toISOString();
        if (data.id) {
          var p = draft.products.find(function (x) { return x.id === data.id; });
          if (!p) throw new Error('Produk tidak ditemukan.');
          if (draft.products.some(function (x) { return x.id !== data.id && x.sku.toUpperCase() === sku; })) {
            throw new Error('SKU sudah digunakan oleh produk lain.');
          }
          if (p.price !== price) {
            p.priceHistory.unshift({
              oldPrice: p.price,
              newPrice: price,
              at: now,
              note: String(data.priceNote || 'Pembaruan harga oleh admin')
            });
          }
          p.sku = sku;
          p.name = name;
          p.categoryId = categoryId;
          p.description = description;
          p.price = price;
          p.weightGram = weightGram;
          p.status = status;
          if (data.image !== undefined) p.image = data.image;
          return p;
        }

        if (!Number.isInteger(stock) || stock < 0) {
          throw new Error('Stok awal harus bilangan bulat minimal 0.');
        }
        if (draft.products.some(function (x) { return x.sku.toUpperCase() === sku; })) {
          throw new Error('SKU sudah terdaftar. Gunakan SKU yang unik.');
        }
        var baseSlug = U.slugify(name) || 'produk';
        var slug = baseSlug;
        var n = 2;
        while (draft.products.some(function (x) { return x.slug === slug; })) {
          slug = baseSlug + '-' + n++;
        }
        var created = {
          id: U.uid('prd'),
          sku: sku,
          slug: slug,
          name: name,
          categoryId: categoryId,
          description: description,
          price: price,
          stock: stock,
          weightGram: weightGram,
          image: data.image || null,
          status: status,
          createdAt: now,
          priceHistory: [{ oldPrice: price, newPrice: price, at: now, note: 'Harga awal produk' }],
          stockMovements: [{ delta: stock, stockAfter: stock, at: now, note: 'Stok awal' }]
        };
        draft.products.unshift(created);
        return created;
      });
    },

    updateStock: function (productId, delta, note) {
      var d = Number(delta);
      var cleanNote = String(note || '').trim();
      if (!Number.isInteger(d) || d === 0) {
        throw new Error('Perubahan stok harus bilangan bulat bukan nol (positif untuk tambah, negatif untuk koreksi).');
      }
      if (!cleanNote) {
        throw new Error('Catatan mutasi stok wajib diisi.');
      }
      return commit(function (draft) {
        var p = draft.products.find(function (x) { return x.id === productId; });
        if (!p) throw new Error('Produk tidak ditemukan.');
        var next = p.stock + d;
        if (next < 0) {
          throw new Error('Stok akhir tidak boleh kurang dari 0 (stok saat ini: ' + p.stock + ').');
        }
        p.stock = next;
        p.stockMovements.unshift({
          delta: d,
          stockAfter: next,
          at: new Date().toISOString(),
          note: cleanNote
        });
        var lowThreshold = Number((draft.settings && draft.settings.lowStockThreshold) || 5);
        if (next <= lowThreshold && p.status === 'active') {
          notifyAdmins(draft, 'Stok menipis', p.name + ' tersisa ' + next + ' unit.', 'admin-produk.html');
        }
        return p;
      });
    },

    setProductStatus: function (productId, status) {
      if (['active', 'draft', 'archived'].indexOf(status) === -1) {
        throw new Error('Status produk tidak valid.');
      }
      return commit(function (draft) {
        var p = draft.products.find(function (x) { return x.id === productId; });
        if (!p) throw new Error('Produk tidak ditemukan.');
        p.status = status;
        return p;
      });
    },

    saveCategory: function (data) {
      var name = String(data.name || '').trim();
      if (!name) throw new Error('Nama kategori wajib diisi.');
      return commit(function (draft) {
        if (data.id) {
          var c = draft.categories.find(function (x) { return x.id === data.id; });
          if (!c) throw new Error('Kategori tidak ditemukan.');
          c.name = name;
          c.slug = U.slugify(name);
          if (typeof data.active === 'boolean') c.active = data.active;
          return c;
        }
        var created = {
          id: U.uid('cat'),
          name: name,
          slug: U.slugify(name),
          active: data.active !== false
        };
        draft.categories.push(created);
        return created;
      });
    },

    toggleCategory: function (categoryId) {
      return commit(function (draft) {
        var c = draft.categories.find(function (x) { return x.id === categoryId; });
        if (!c) throw new Error('Kategori tidak ditemukan.');
        c.active = !c.active;
        return c;
      });
    }
  };

  /* ================= CART & WISHLIST ================= */
  var Cart = {
    getItems: function (userId) {
      var st = getState();
      var raw = st.carts[userId] || [];
      return raw.map(function (entry) {
        var p = st.products.find(function (x) { return x.id === entry.productId; });
        return p ? { product: p, qty: entry.qty } : null;
      }).filter(Boolean);
    },

    count: function (userId) {
      var st = getState();
      var raw = st.carts[userId] || [];
      return raw.reduce(function (s, it) { return s + it.qty; }, 0);
    },

    add: function (userId, productId, qty) {
      var addQty = Math.max(1, Math.floor(Number(qty) || 1));
      return commit(function (draft) {
        var p = draft.products.find(function (x) { return x.id === productId && x.status === 'active'; });
        if (!p) throw new Error('Produk tidak tersedia untuk dibeli.');
        if (p.stock <= 0) throw new Error('Stok produk habis.');
        if (!draft.carts[userId]) draft.carts[userId] = [];
        var existing = draft.carts[userId].find(function (it) { return it.productId === productId; });
        var targetQty = (existing ? existing.qty : 0) + addQty;
        if (targetQty > p.stock) {
          throw new Error('Jumlah melebihi stok tersedia (' + p.stock + ' unit).');
        }
        if (existing) {
          existing.qty = targetQty;
        } else {
          draft.carts[userId].push({ productId: productId, qty: targetQty });
        }
        return draft.carts[userId];
      });
    },

    updateQty: function (userId, productId, qty) {
      var nextQty = Math.floor(Number(qty) || 0);
      return commit(function (draft) {
        if (!draft.carts[userId]) draft.carts[userId] = [];
        if (nextQty <= 0) {
          draft.carts[userId] = draft.carts[userId].filter(function (it) { return it.productId !== productId; });
          return;
        }
        var p = draft.products.find(function (x) { return x.id === productId; });
        if (!p || p.status !== 'active') throw new Error('Produk tidak tersedia.');
        if (nextQty > p.stock) {
          throw new Error('Jumlah melebihi stok tersedia (' + p.stock + ' unit).');
        }
        var existing = draft.carts[userId].find(function (it) { return it.productId === productId; });
        if (existing) existing.qty = nextQty;
      });
    },

    remove: function (userId, productId) {
      commit(function (draft) {
        if (!draft.carts[userId]) return;
        draft.carts[userId] = draft.carts[userId].filter(function (it) { return it.productId !== productId; });
      });
    }
  };

  var Wishlist = {
    list: function (userId) {
      var st = getState();
      var ids = st.wishlists[userId] || [];
      return ids.map(function (id) {
        return st.products.find(function (p) { return p.id === id && p.status === 'active'; });
      }).filter(Boolean);
    },

    has: function (userId, productId) {
      var st = getState();
      var ids = st.wishlists[userId] || [];
      return ids.indexOf(productId) !== -1;
    },

    toggle: function (userId, productId) {
      return commit(function (draft) {
        if (!draft.wishlists[userId]) draft.wishlists[userId] = [];
        var idx = draft.wishlists[userId].indexOf(productId);
        if (idx === -1) {
          draft.wishlists[userId].push(productId);
          return true;
        }
        draft.wishlists[userId].splice(idx, 1);
        return false;
      });
    },

    moveToCart: function (userId, productId) {
      Cart.add(userId, productId, 1);
      commit(function (draft) {
        if (draft.wishlists[userId]) {
          draft.wishlists[userId] = draft.wishlists[userId].filter(function (id) { return id !== productId; });
        }
      });
    }
  };

  /* ================= ORDERS ================= */
  var Orders = {
    calcShipping: function (items, courier) {
      if (!courier) return 0;
      var totalGrams = items.reduce(function (s, it) {
        var w = it.product ? it.product.weightGram : it.weightGram;
        return s + (Number(w) * Number(it.qty));
      }, 0);
      var kg = Math.max(1, Math.ceil(totalGrams / 1000));
      return Number(courier.baseFee) + (Number(courier.perKgFee) * kg);
    },

    validateVoucher: function (code, subtotal, userId, stateOpt) {
      var clean = String(code || '').trim().toUpperCase();
      if (!clean) return { valid: false, discount: 0, message: 'Masukkan kode voucher.' };
      var st = stateOpt || getState();
      var v = st.vouchers.find(function (vc) { return vc.code.toUpperCase() === clean; });
      if (!v || !v.active) {
        return { valid: false, discount: 0, message: 'Kode voucher tidak ditemukan atau tidak aktif.' };
      }
      var now = Date.now();
      if (v.validFrom && now < new Date(v.validFrom).getTime()) {
        return { valid: false, discount: 0, message: 'Periode voucher belum dimulai.' };
      }
      if (v.validUntil && now > new Date(v.validUntil).getTime()) {
        return { valid: false, discount: 0, message: 'Kode voucher sudah kedaluwarsa.' };
      }
      if (v.usedCount >= v.quota) {
        return { valid: false, discount: 0, message: 'Kuota voucher sudah habis.' };
      }
      if (subtotal < v.minSpend) {
        return { valid: false, discount: 0, message: 'Minimal belanja untuk voucher ini adalah ' + U.formatRupiah(v.minSpend) + '.' };
      }
      var userUses = st.orders.filter(function (o) {
        return o.userId === userId && o.voucherCode === v.code && o.status !== 'cancelled' && o.status !== 'expired';
      }).length;
      if (v.perUserLimit && userUses >= v.perUserLimit) {
        return { valid: false, discount: 0, message: 'Batas pemakaian voucher per akun (' + v.perUserLimit + '×) sudah tercapai.' };
      }
      var disc = v.type === 'percent'
        ? Math.floor((subtotal * Number(v.value)) / 100)
        : Math.floor(Number(v.value));
      if (v.maxDiscount !== null && v.maxDiscount !== undefined && disc > Number(v.maxDiscount)) {
        disc = Number(v.maxDiscount);
      }
      if (disc > subtotal) disc = subtotal;
      return { valid: true, voucher: v, discount: disc, message: 'Voucher diterapkan: hemat ' + U.formatRupiah(disc) + '.' };
    },

    createOrder: function (userId, payload) {
      return commit(function (draft) {
        var user = draft.users.find(function (u) { return u.id === userId; });
        if (!user || user.status !== 'active') {
          throw new Error('Akun tidak aktif untuk membuat pesanan.');
        }
        var cartEntries = draft.carts[userId] || [];
        if (!cartEntries.length) {
          throw new Error('Keranjang belanja kosong. Tambahkan produk terlebih dahulu.');
        }
        var addr = draft.addresses.find(function (a) { return a.id === payload.addressId && a.userId === userId; });
        if (!addr) {
          throw new Error('Pilih alamat pengiriman tujuan terlebih dahulu.');
        }
        var courier = draft.couriers.find(function (c) { return c.code === payload.courierCode && c.active; });
        if (!courier) {
          throw new Error('Pilih jenis kurir pengiriman yang aktif.');
        }

        var orderItems = [];
        var subtotal = 0;
        var lowThreshold = Number((draft.settings && draft.settings.lowStockThreshold) || 5);

        cartEntries.forEach(function (entry) {
          var p = draft.products.find(function (x) { return x.id === entry.productId; });
          if (!p || p.status !== 'active') {
            throw new Error('Produk dalam keranjang tidak lagi tersedia.');
          }
          if (p.stock < entry.qty) {
            throw new Error('Stok "' + p.name + '" tidak mencukupi (tersisa ' + p.stock + ').');
          }
          orderItems.push({
            productId: p.id,
            sku: p.sku,
            slug: p.slug,
            name: p.name,
            price: p.price,
            weightGram: p.weightGram,
            qty: entry.qty
          });
          subtotal += p.price * entry.qty;
        });

        var discount = 0;
        var appliedVoucherCode = null;
        if (payload.voucherCode && String(payload.voucherCode).trim()) {
          var vCheck = Orders.validateVoucher(payload.voucherCode, subtotal, userId, draft);
          if (!vCheck.valid) {
            throw new Error(vCheck.message);
          }
          discount = vCheck.discount;
          appliedVoucherCode = vCheck.voucher.code;
          vCheck.voucher.usedCount += 1;
        }

        var shippingFee = Orders.calcShipping(orderItems, courier);
        var total = Math.max(0, subtotal - discount) + shippingFee;
        var now = new Date();
        var nowIso = now.toISOString();
        var dueHours = Number((draft.settings && draft.settings.paymentDueHours) || 24);
        var dueIso = new Date(now.getTime() + dueHours * 3600 * 1000).toISOString();

        var datePart = U.wibDateKey(nowIso).replace(/-/g, '');
        var seq = String(draft.orders.length + 101).padStart(4, '0');
        var orderNumber = 'SS-' + datePart + '-' + seq;

        // Deduct stock and log stock movements
        orderItems.forEach(function (it) {
          var p = draft.products.find(function (x) { return x.id === it.productId; });
          p.stock -= it.qty;
          p.stockMovements.unshift({
            delta: -it.qty,
            stockAfter: p.stock,
            at: nowIso,
            note: 'Pesanan baru ' + orderNumber
          });
          if (p.stock <= lowThreshold) {
            notifyAdmins(draft, 'Stok menipis', p.name + ' tersisa ' + p.stock + ' unit setelah pesanan ' + orderNumber + '.', 'admin-produk.html');
          }
        });

        var order = {
          id: U.uid('ord'),
          number: orderNumber,
          userId: userId,
          status: 'pending_payment',
          items: orderItems,
          address: {
            recipient: addr.recipient,
            phone: addr.phone,
            province: addr.province,
            city: addr.city,
            district: addr.district,
            postalCode: addr.postalCode,
            fullAddress: addr.fullAddress
          },
          courierCode: courier.code,
          courierName: courier.name,
          courierEstimate: courier.estimate,
          shippingFee: shippingFee,
          subtotal: subtotal,
          discount: discount,
          total: total,
          voucherCode: appliedVoucherCode,
          note: String(payload.note || '').trim(),
          paymentMethod: null,
          transferProof: null,
          transferBankId: null,
          transferRejectedReason: null,
          paymentDueAt: dueIso,
          paidAt: null,
          shippedAt: null,
          trackingNumber: null,
          createdAt: nowIso,
          statusHistory: [
            { status: 'pending_payment', at: nowIso, note: 'Pesanan dibuat, menunggu pembayaran' }
          ]
        };

        draft.orders.unshift(order);
        draft.carts[userId] = [];

        notifyAdmins(draft, 'Pesanan baru masuk', user.fullName + ' membuat pesanan ' + orderNumber + ' (' + U.formatRupiah(total) + ').', 'admin-pesanan.html');
        return order;
      });
    },

    listForUser: function (userId) {
      return getState().orders.filter(function (o) { return o.userId === userId; });
    },

    getById: function (orderId) {
      return getState().orders.find(function (o) { return o.id === orderId || o.number === orderId; }) || null;
    },

    requestCancellation: function (userId, orderId, reason) {
      var cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        throw new Error('Alasan pengajuan pembatalan wajib diisi.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId && x.userId === userId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (['pending_payment', 'awaiting_verification', 'processing'].indexOf(o.status) === -1) {
          throw new Error('Pesanan dengan status saat ini tidak dapat diajukan pembatalan.');
        }
        var hasPending = draft.cancellations.some(function (c) {
          return c.orderId === o.id && c.status === 'pending';
        });
        if (hasPending) {
          throw new Error('Sudah ada pengajuan pembatalan yang sedang menunggu keputusan admin pada pesanan ini.');
        }
        var req = {
          id: U.uid('cnc'),
          orderId: o.id,
          orderNumber: o.number,
          userId: userId,
          reason: cleanReason,
          status: 'pending',
          adminNote: null,
          createdAt: new Date().toISOString(),
          decidedAt: null
        };
        draft.cancellations.unshift(req);
        notifyAdmins(draft, 'Pengajuan pembatalan', 'Pengajuan pembatalan untuk pesanan ' + o.number + '.', 'admin-pesanan.html');
        return req;
      });
    },

    decideCancellation: function (cancellationId, approve, adminNote) {
      var note = String(adminNote || '').trim();
      if (!approve && !note) {
        throw new Error('Penolakan pembatalan wajib disertai alasan.');
      }
      return commit(function (draft) {
        var req = draft.cancellations.find(function (c) { return c.id === cancellationId; });
        if (!req || req.status !== 'pending') {
          throw new Error('Pengajuan pembatalan tidak ditemukan atau sudah diputuskan.');
        }
        var o = draft.orders.find(function (x) { return x.id === req.orderId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');

        var now = new Date().toISOString();
        req.decidedAt = now;
        req.adminNote = note || (approve ? 'Disetujui admin' : '');

        if (!approve) {
          req.status = 'rejected';
          pushNotification(
            draft,
            o.userId,
            'Pengajuan pembatalan ditolak',
            'Pembatalan pesanan ' + o.number + ' ditolak: ' + note,
            'pesanan-detail.html?id=' + o.id
          );
          return req;
        }

        if (['pending_payment', 'awaiting_verification', 'processing'].indexOf(o.status) === -1) {
          throw new Error('Pesanan sudah dikirim atau selesai sehingga pembatalan tidak dapat disetujui.');
        }

        var wasPaid = Boolean(o.paidAt);
        req.status = 'approved';
        transitionOrder(o, 'cancelled', 'Pembatalan disetujui admin' + (note ? ': ' + note : ''), now);
        restoreOrderInventory(draft, o, 'Pembatalan disetujui');

        if (wasPaid) {
          draft.refunds.unshift({
            id: U.uid('rfd'),
            orderId: o.id,
            orderNumber: o.number,
            userId: o.userId,
            amount: o.total,
            status: 'pending',
            bankName: '',
            accountNumber: '',
            accountHolder: '',
            createdAt: now,
            completedAt: null
          });
        }

        pushNotification(
          draft,
          o.userId,
          'Pembatalan disetujui',
          'Pesanan ' + o.number + ' dibatalkan.' + (wasPaid ? ' Isi rekening tujuan refund di detail pesanan.' : ''),
          'pesanan-detail.html?id=' + o.id
        );
        return req;
      });
    },

    adminCancelOrder: function (orderId, reason) {
      var cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        throw new Error('Alasan pembatalan langsung wajib diisi.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (['pending_payment', 'awaiting_verification', 'processing'].indexOf(o.status) === -1) {
          throw new Error('Pesanan berstatus "' + o.status + '" tidak dapat dibatalkan.');
        }
        var wasPaid = Boolean(o.paidAt);
        var now = new Date().toISOString();
        transitionOrder(o, 'cancelled', 'Dibatalkan oleh admin: ' + cleanReason, now);
        restoreOrderInventory(draft, o, 'Pembatalan oleh admin');

        // Close any pending cancellation request on this order
        draft.cancellations.forEach(function (c) {
          if (c.orderId === o.id && c.status === 'pending') {
            c.status = 'approved';
            c.adminNote = cleanReason;
            c.decidedAt = now;
          }
        });

        if (wasPaid) {
          draft.refunds.unshift({
            id: U.uid('rfd'),
            orderId: o.id,
            orderNumber: o.number,
            userId: o.userId,
            amount: o.total,
            status: 'pending',
            bankName: '',
            accountNumber: '',
            accountHolder: '',
            createdAt: now,
            completedAt: null
          });
        }

        pushNotification(
          draft,
          o.userId,
          'Pesanan dibatalkan admin',
          'Pesanan ' + o.number + ' dibatalkan: ' + cleanReason + (wasPaid ? '. Silakan isi rekening tujuan refund.' : ''),
          'pesanan-detail.html?id=' + o.id
        );
        return o;
      });
    },

    adminShipOrder: function (orderId, trackingNumber) {
      var resi = String(trackingNumber || '').trim();
      if (!resi) {
        throw new Error('Nomor resi wajib diisi sebelum menandai pesanan dikirim.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (o.status !== 'processing') {
          throw new Error('Hanya pesanan berstatus Diproses yang dapat dikirim.');
        }
        var now = new Date().toISOString();
        o.trackingNumber = resi;
        o.shippedAt = now;
        transitionOrder(o, 'shipped', 'Dikirim (' + o.courierName + ') dengan resi ' + resi, now);
        pushNotification(
          draft,
          o.userId,
          'Pesanan dikirim',
          'Pesanan ' + o.number + ' telah dikirim dengan nomor resi ' + resi + '.',
          'pesanan-detail.html?id=' + o.id
        );
        return o;
      });
    },

    confirmReceived: function (userId, orderId) {
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId && x.userId === userId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (o.status !== 'shipped') {
          throw new Error('Konfirmasi terima hanya berlaku untuk pesanan yang sudah dikirim.');
        }
        transitionOrder(o, 'completed', 'Pesanan dikonfirmasi diterima oleh pembeli');
        notifyAdmins(draft, 'Pesanan selesai', 'Pembeli mengonfirmasi penerimaan pesanan ' + o.number + '.', 'admin-pesanan.html');
        return o;
      });
    },

    adminChangeCourier: function (orderId, newCourierCode, reason) {
      var cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        throw new Error('Alasan perubahan jenis kurir wajib diisi.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (['pending_payment', 'awaiting_verification', 'processing'].indexOf(o.status) === -1) {
          throw new Error('Jenis kurir hanya dapat diubah sebelum pesanan berstatus Dikirim.');
        }
        var courier = draft.couriers.find(function (c) { return c.code === newCourierCode && c.active; });
        if (!courier) {
          throw new Error('Jenis kurir tujuan tidak ditemukan atau tidak aktif.');
        }
        var oldName = o.courierName;
        var newFee = Orders.calcShipping(o.items, courier);
        o.courierCode = courier.code;
        o.courierName = courier.name;
        o.courierEstimate = courier.estimate;

        var feeNote = '';
        if (o.status === 'pending_payment') {
          o.shippingFee = newFee;
          o.total = Math.max(0, o.subtotal - o.discount) + newFee;
          feeNote = ' Ongkos kirim diperbarui menjadi ' + U.formatRupiah(newFee) + '.';
        } else {
          feeNote = ' Total tagihan tetap (selisih ongkir ditanggung toko).';
        }

        o.statusHistory.push({
          status: o.status,
          at: new Date().toISOString(),
          note: 'Kurir diubah dari ' + oldName + ' ke ' + courier.name + ': ' + cleanReason + '.' + feeNote
        });

        pushNotification(
          draft,
          o.userId,
          'Jenis kurir diperbarui',
          'Kurir pesanan ' + o.number + ' diubah ke ' + courier.name + ' (' + cleanReason + ').' + feeNote,
          'pesanan-detail.html?id=' + o.id
        );
        return o;
      });
    }
  };

  /* ================= PAYMENTS & REFUNDS ================= */
  var Payments = {
    recordSimulation: function (userId, orderId, channel, outcome) {
      if (['success', 'failed', 'expired'].indexOf(outcome) === -1) {
        throw new Error('Hasil simulasi tidak valid.');
      }
      if (!channel) {
        throw new Error('Pilih kanal pembayaran terlebih dahulu.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId && x.userId === userId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (['pending_payment', 'awaiting_verification'].indexOf(o.status) === -1) {
          throw new Error('Pesanan berstatus ini tidak lagi menerima pembayaran.');
        }
        var attemptCount = draft.payments.filter(function (p) { return p.orderId === o.id; }).length + 1;
        var now = new Date().toISOString();
        var attempt = {
          id: o.number + '-' + attemptCount,
          orderId: o.id,
          orderNumber: o.number,
          channel: channel,
          amount: o.total,
          status: outcome,
          at: now
        };
        draft.payments.unshift(attempt);

        if (outcome === 'success') {
          o.paymentMethod = 'simulation';
          o.paidAt = now;
          transitionOrder(o, 'processing', 'Pembayaran simulasi ' + channel + ' berhasil', now);
          pushNotification(
            draft,
            o.userId,
            'Pembayaran berhasil',
            'Pembayaran untuk pesanan ' + o.number + ' via ' + channel + ' berhasil.',
            'pesanan-detail.html?id=' + o.id
          );
          notifyAdmins(
            draft,
            'Pembayaran diterima',
            'Pesanan ' + o.number + ' telah dibayar (simulasi ' + channel + ').',
            'admin-pesanan.html'
          );
        }
        return { attempt: attempt, order: o };
      });
    },

    submitManualTransfer: function (userId, orderId, bankId, proofDataUrl) {
      if (!bankId) throw new Error('Pilih rekening bank tujuan.');
      if (!proofDataUrl) throw new Error('Pilih berkas bukti transfer terlebih dahulu.');
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId && x.userId === userId; });
        if (!o) throw new Error('Pesanan tidak ditemukan.');
        if (['pending_payment', 'awaiting_verification'].indexOf(o.status) === -1) {
          throw new Error('Pesanan tidak dapat menerima bukti transfer.');
        }
        var bank = draft.bankAccounts.find(function (b) { return b.id === bankId && b.active; });
        if (!bank) throw new Error('Rekening tujuan tidak ditemukan.');
        var now = new Date().toISOString();
        o.paymentMethod = 'manual_transfer';
        o.transferBankId = bank.id;
        o.transferProof = proofDataUrl;
        o.transferRejectedReason = null;

        if (o.status === 'pending_payment') {
          transitionOrder(o, 'awaiting_verification', 'Bukti transfer ke ' + bank.bankName + ' diunggah', now);
        } else {
          o.statusHistory.push({
            status: 'awaiting_verification',
            at: now,
            note: 'Bukti transfer ke ' + bank.bankName + ' diperbarui'
          });
        }
        notifyAdmins(
          draft,
          'Bukti transfer masuk',
          'Pembeli mengunggah bukti transfer untuk pesanan ' + o.number + '.',
          'admin-pesanan.html'
        );
        return o;
      });
    },

    verifyTransfer: function (orderId) {
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId; });
        if (!o || o.status !== 'awaiting_verification') {
          throw new Error('Hanya pesanan berstatus Menunggu Verifikasi yang dapat diverifikasi.');
        }
        var now = new Date().toISOString();
        o.paidAt = now;
        o.transferRejectedReason = null;
        transitionOrder(o, 'processing', 'Transfer manual diverifikasi oleh admin', now);
        pushNotification(
          draft,
          o.userId,
          'Transfer diverifikasi',
          'Bukti transfer pesanan ' + o.number + ' telah diverifikasi. Pesanan sedang diproses.',
          'pesanan-detail.html?id=' + o.id
        );
        return o;
      });
    },

    rejectTransfer: function (orderId, reason) {
      var cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        throw new Error('Penolakan bukti transfer wajib disertai alasan.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === orderId; });
        if (!o || o.status !== 'awaiting_verification') {
          throw new Error('Hanya pesanan berstatus Menunggu Verifikasi yang dapat ditolak.');
        }
        var now = new Date();
        var dueHours = Number((draft.settings && draft.settings.paymentDueHours) || 24);
        o.paymentDueAt = new Date(now.getTime() + dueHours * 3600 * 1000).toISOString();
        o.transferRejectedReason = cleanReason;
        transitionOrder(o, 'pending_payment', 'Bukti transfer ditolak: ' + cleanReason + ' (batas bayar diperpanjang)', now.toISOString());
        pushNotification(
          draft,
          o.userId,
          'Bukti transfer ditolak',
          'Bukti transfer pesanan ' + o.number + ' ditolak: ' + cleanReason + '. Silakan unggah ulang.',
          'pembayaran.html?order=' + o.number
        );
        return o;
      });
    },

    submitRefundAccount: function (userId, refundId, payload) {
      var bankName = String(payload.bankName || '').trim();
      var accountNumber = String(payload.accountNumber || '').trim();
      var accountHolder = String(payload.accountHolder || '').trim().toUpperCase();
      if (!bankName || !accountNumber || !accountHolder) {
        throw new Error('Lengkapi nama bank, nomor rekening, dan nama pemilik rekening.');
      }
      return commit(function (draft) {
        var r = draft.refunds.find(function (x) { return x.id === refundId && x.userId === userId; });
        if (!r) throw new Error('Data refund tidak ditemukan.');
        if (r.status === 'completed') throw new Error('Refund sudah selesai.');
        r.bankName = bankName;
        r.accountNumber = accountNumber;
        r.accountHolder = accountHolder;
        notifyAdmins(draft, 'Rekening refund diisi', 'Pembeli mengisi rekening tujuan refund untuk ' + r.orderNumber + '.', 'admin-pesanan.html');
        return r;
      });
    },

    completeRefund: function (refundId) {
      return commit(function (draft) {
        var r = draft.refunds.find(function (x) { return x.id === refundId; });
        if (!r || r.status === 'completed') {
          throw new Error('Refund tidak ditemukan atau sudah selesai.');
        }
        if (!r.bankName || !r.accountNumber) {
          throw new Error('Pembeli belum mengisi rekening tujuan refund.');
        }
        r.status = 'completed';
        r.completedAt = new Date().toISOString();
        pushNotification(
          draft,
          r.userId,
          'Refund selesai',
          'Pengembalian dana untuk pesanan ' + r.orderNumber + ' sebesar ' + U.formatRupiah(r.amount) + ' telah ditandai selesai.',
          'pesanan-detail.html?id=' + r.orderId
        );
        return r;
      });
    }
  };

  /* ================= REVIEWS ================= */
  var Reviews = {
    add: function (userId, payload) {
      var rating = Number(payload.rating);
      var comment = String(payload.comment || '').trim();
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error('Rating harus antara 1 sampai 5.');
      }
      if (!comment) {
        throw new Error('Komentar ulasan tidak boleh kosong.');
      }
      return commit(function (draft) {
        var o = draft.orders.find(function (x) { return x.id === payload.orderId && x.userId === userId; });
        if (!o || o.status !== 'completed') {
          throw new Error('Ulasan hanya dapat diberikan untuk pesanan yang sudah selesai.');
        }
        var hasItem = o.items.some(function (it) { return it.productId === payload.productId; });
        if (!hasItem) {
          throw new Error('Produk tidak ditemukan di pesanan ini.');
        }
        var exists = draft.reviews.some(function (r) {
          return r.orderId === o.id && r.productId === payload.productId && r.userId === userId;
        });
        if (exists) {
          throw new Error('Anda sudah memberikan ulasan untuk item ini.');
        }
        var user = draft.users.find(function (u) { return u.id === userId; });
        var rev = {
          id: U.uid('rev'),
          orderId: o.id,
          productId: payload.productId,
          userId: userId,
          userName: user ? user.fullName : 'PENGGUNA',
          rating: rating,
          comment: comment,
          hidden: false,
          createdAt: new Date().toISOString()
        };
        draft.reviews.unshift(rev);
        return rev;
      });
    },

    toggleHide: function (reviewId) {
      return commit(function (draft) {
        var r = draft.reviews.find(function (x) { return x.id === reviewId; });
        if (!r) throw new Error('Ulasan tidak ditemukan.');
        r.hidden = !r.hidden;
        return r;
      });
    }
  };

  /* ================= NOTIFICATIONS ================= */
  var Notify = {
    list: function (userId) {
      return getState().notifications.filter(function (n) { return n.userId === userId; });
    },
    unreadCount: function (userId) {
      return getState().notifications.filter(function (n) { return n.userId === userId && !n.read; }).length;
    },
    markRead: function (userId, id) {
      commit(function (draft) {
        var n = draft.notifications.find(function (x) { return x.id === id && x.userId === userId; });
        if (n) n.read = true;
      });
    },
    markAllRead: function (userId) {
      commit(function (draft) {
        draft.notifications.forEach(function (n) {
          if (n.userId === userId) n.read = true;
        });
      });
    }
  };

  /* ================= ADMIN SETTINGS & REPORTS ================= */
  var Admin = {
    setUserStatus: function (userId, status) {
      if (['active', 'suspended'].indexOf(status) === -1) {
        throw new Error('Status tidak valid.');
      }
      return commit(function (draft) {
        var u = draft.users.find(function (x) { return x.id === userId && x.role === 'user'; });
        if (!u) throw new Error('Pengguna tidak ditemukan.');
        if (u.status === 'deleted') throw new Error('Akun yang sudah dihapus tidak dapat diubah.');
        u.status = status;
        return u;
      });
    },

    saveCourier: function (data) {
      var baseFee = Number(data.baseFee);
      var perKgFee = Number(data.perKgFee);
      var estimate = String(data.estimate || '').trim();
      if (!Number.isInteger(baseFee) || baseFee < 0 || !Number.isInteger(perKgFee) || perKgFee < 0) {
        throw new Error('Tarif dasar dan tarif per kg harus bilangan bulat >= 0.');
      }
      if (!estimate) throw new Error('Estimasi waktu tiba wajib diisi.');
      return commit(function (draft) {
        var c = draft.couriers.find(function (x) { return x.code === data.code; });
        if (!c) throw new Error('Kurir tidak ditemukan.');
        c.baseFee = baseFee;
        c.perKgFee = perKgFee;
        c.estimate = estimate;
        c.active = Boolean(data.active);
        return c;
      });
    },

    saveVoucher: function (data) {
      var code = String(data.code || '').trim().toUpperCase();
      var type = data.type === 'percent' ? 'percent' : 'nominal';
      var value = Number(data.value);
      var minSpend = Number(data.minSpend || 0);
      var maxDiscount = data.maxDiscount === '' || data.maxDiscount === null || data.maxDiscount === undefined ? null : Number(data.maxDiscount);
      var quota = Number(data.quota);
      var perUserLimit = Number(data.perUserLimit || 1);

      if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
        throw new Error('Kode voucher 3–20 karakter huruf/angka tanpa spasi.');
      }
      if (!Number.isInteger(value) || value <= 0) {
        throw new Error('Nilai diskon harus bilangan bulat positif.');
      }
      if (type === 'percent' && value > 100) {
        throw new Error('Persentase diskon maksimal 100%.');
      }
      if (!Number.isInteger(quota) || quota < 1) {
        throw new Error('Kuota minimal 1.');
      }
      if (!data.validFrom || !data.validUntil) {
        throw new Error('Tanggal mulai dan berakhir voucher wajib diisi.');
      }

      return commit(function (draft) {
        if (data.id) {
          var v = draft.vouchers.find(function (x) { return x.id === data.id; });
          if (!v) throw new Error('Voucher tidak ditemukan.');
          v.code = code;
          v.type = type;
          v.value = value;
          v.minSpend = minSpend;
          v.maxDiscount = maxDiscount;
          v.quota = quota;
          v.perUserLimit = perUserLimit;
          v.validFrom = new Date(data.validFrom).toISOString();
          v.validUntil = new Date(data.validUntil + 'T23:59:59').toISOString();
          v.active = Boolean(data.active);
          return v;
        }
        if (draft.vouchers.some(function (x) { return x.code === code; })) {
          throw new Error('Kode voucher sudah ada.');
        }
        var created = {
          id: U.uid('vch'),
          code: code,
          type: type,
          value: value,
          minSpend: minSpend,
          maxDiscount: maxDiscount,
          quota: quota,
          usedCount: 0,
          perUserLimit: perUserLimit,
          validFrom: new Date(data.validFrom).toISOString(),
          validUntil: new Date(data.validUntil + 'T23:59:59').toISOString(),
          active: data.active !== false
        };
        draft.vouchers.unshift(created);
        return created;
      });
    },

    saveBankAccount: function (data) {
      var bankName = String(data.bankName || '').trim();
      var accountNumber = String(data.accountNumber || '').trim();
      var holderName = String(data.holderName || '').trim();
      if (!bankName || !accountNumber || !holderName) {
        throw new Error('Nama bank, nomor rekening, dan atas nama wajib diisi.');
      }
      return commit(function (draft) {
        if (data.id) {
          var b = draft.bankAccounts.find(function (x) { return x.id === data.id; });
          if (!b) throw new Error('Rekening tidak ditemukan.');
          b.bankName = bankName;
          b.accountNumber = accountNumber;
          b.holderName = holderName;
          b.active = Boolean(data.active);
          return b;
        }
        var created = {
          id: U.uid('bnk'),
          bankName: bankName,
          accountNumber: accountNumber,
          holderName: holderName,
          active: true
        };
        draft.bankAccounts.push(created);
        return created;
      });
    },

    saveSettings: function (data) {
      var due = Number(data.paymentDueHours);
      var autoDays = Number(data.autoCompleteDays);
      var lowStock = Number(data.lowStockThreshold);
      if (!Number.isInteger(due) || due < 1 || !Number.isInteger(autoDays) || autoDays < 1 || !Number.isInteger(lowStock) || lowStock < 0) {
        throw new Error('Batas bayar, hari selesai otomatis, dan ambang stok menipis harus bilangan bulat positif.');
      }
      if (!data.enableSimulation && !data.enableManualTransfer) {
        throw new Error('Minimal satu metode pembayaran harus diaktifkan.');
      }
      return commit(function (draft) {
        draft.settings.paymentDueHours = due;
        draft.settings.autoCompleteDays = autoDays;
        draft.settings.lowStockThreshold = lowStock;
        draft.settings.enableSimulation = Boolean(data.enableSimulation);
        draft.settings.enableManualTransfer = Boolean(data.enableManualTransfer);
        return draft.settings;
      });
    }
  };

  /* ================= THEME ================= */
  function getTheme() {
    return storageGet(THEME_KEY) === 'dark' ? 'dark' : 'light';
  }

  function setTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    storageSet(THEME_KEY, t);
    if (t === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    return t;
  }

  global.Store = {
    STATE_KEY: STATE_KEY,
    SESSION_KEY: SESSION_KEY,
    THEME_KEY: THEME_KEY,
    ALLOWED_TRANSITIONS: ALLOWED_TRANSITIONS,
    init: init,
    reset: reset,
    sweep: sweep,
    getState: getState,
    commit: commit,
    getSession: getSession,
    setSession: setSession,
    getTheme: getTheme,
    setTheme: setTheme,
    getStorageError: function () { return storageError; },
    Auth: Auth,
    Profile: Profile,
    Catalog: Catalog,
    Cart: Cart,
    Wishlist: Wishlist,
    Orders: Orders,
    Payments: Payments,
    Reviews: Reviews,
    Notify: Notify,
    Admin: Admin
  };
})(window);
