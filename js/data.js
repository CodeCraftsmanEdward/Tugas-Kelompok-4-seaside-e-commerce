(function (global) {
  'use strict';

  function isoOffset(opts) {
    opts = opts || {};
    var d = new Date();
    if (opts.days) d.setDate(d.getDate() + opts.days);
    if (opts.hours) d.setHours(d.getHours() + opts.hours);
    if (opts.minutes) d.setMinutes(d.getMinutes() + opts.minutes);
    return d.toISOString();
  }

  function makeSampleReceiptDataUrl(label) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220">' +
      '<rect width="360" height="220" fill="#F6F6F5" stroke="#DEDEDB"/>' +
      '<text x="24" y="42" font-family="monospace" font-size="13" fill="#111113">BUKTI TRANSFER BANK</text>' +
      '<line x1="24" y1="56" x2="336" y2="56" stroke="#DEDEDB"/>' +
      '<text x="24" y="88" font-family="monospace" font-size="11" fill="#6B6B70">TUJUAN   : PT SEASIDE STUDIOS</text>' +
      '<text x="24" y="112" font-family="monospace" font-size="11" fill="#6B6B70">REF      : ' + label + '</text>' +
      '<text x="24" y="136" font-family="monospace" font-size="11" fill="#6B6B70">STATUS   : BERHASIL TERKIRIM</text>' +
      '<rect x="24" y="160" width="120" height="32" fill="#DCE2EE" stroke="#536A98"/>' +
      '<text x="36" y="180" font-family="monospace" font-size="11" fill="#111113">CONTOH BUKTI</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function buildSeedState() {
    var nowIso = isoOffset();

    var users = [
      {
        id: 'usr-admin',
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        fullName: 'ADMIN SEASIDE',
        nik: '3171000000000001',
        phone: '081200000001',
        email: 'admin@seasidestudios.id',
        status: 'active',
        mustChangePassword: true,
        createdAt: isoOffset({ days: -180 })
      },
      {
        id: 'usr-demo',
        username: 'demo',
        password: 'demo1234',
        role: 'user',
        fullName: 'BUDI SANTOSO',
        nik: '3171234567890001',
        phone: '081234567890',
        email: 'budi@contoh.id',
        status: 'active',
        mustChangePassword: false,
        createdAt: isoOffset({ days: -140 })
      },
      {
        id: 'usr-siti',
        username: 'siti',
        password: 'siti1234',
        role: 'user',
        fullName: 'SITI RAHMAWATI',
        nik: '3275123456780002',
        phone: '081398765432',
        email: 'siti@contoh.id',
        status: 'active',
        mustChangePassword: false,
        createdAt: isoOffset({ days: -120 })
      }
    ];

    var addresses = [
      {
        id: 'adr-demo-1',
        userId: 'usr-demo',
        recipient: 'BUDI SANTOSO',
        phone: '081234567890',
        province: 'DKI Jakarta',
        city: 'Jakarta Selatan',
        district: 'Kebayoran Baru',
        postalCode: '12160',
        fullAddress: 'Jl. Senopati No. 18, RT 03/RW 02',
        isPrimary: true
      },
      {
        id: 'adr-demo-2',
        userId: 'usr-demo',
        recipient: 'BUDI SANTOSO (KANTOR)',
        phone: '081234567890',
        province: 'Banten',
        city: 'Tangerang Selatan',
        district: 'Pamulang',
        postalCode: '15417',
        fullAddress: 'Jl. Surya Kencana No. 1, Gedung B Lt. 3',
        isPrimary: false
      },
      {
        id: 'adr-siti-1',
        userId: 'usr-siti',
        recipient: 'SITI RAHMAWATI',
        phone: '081398765432',
        province: 'Jawa Barat',
        city: 'Bandung',
        district: 'Coblong',
        postalCode: '40132',
        fullAddress: 'Jl. Dago Asri No. 45',
        isPrimary: true
      }
    ];

    var categories = [
      { id: 'cat-1', name: 'Kaos & Atasan', slug: 'kaos-atasan', active: true },
      { id: 'cat-2', name: 'Aksesori Pantai', slug: 'aksesori-pantai', active: true },
      { id: 'cat-3', name: 'Tas & Wadah', slug: 'tas-wadah', active: true },
      { id: 'cat-4', name: 'Perlengkapan', slug: 'perlengkapan', active: true },
      { id: 'cat-5', name: 'Edisi Arsip', slug: 'edisi-arsip', active: false }
    ];

    var rawProducts = [
      {
        id: 'prd-1', sku: 'SS-TEE-01', slug: 'kaos-ombak-minimal',
        name: 'Kaos Ombak Minimal 240gsm', categoryId: 'cat-1',
        description: 'Kaos katun combed 240gsm potongan rileks dengan cetak koordinat pesisir di punggung. Nyaman dipakai harian di iklim tropis.',
        price: 185000, stock: 28, weightGram: 280, status: 'active', daysAgo: 90
      },
      {
        id: 'prd-2', sku: 'SS-TEE-02', slug: 'kemeja-linen-pasir',
        name: 'Kemeja Linen Pasir Lengan Pendek', categoryId: 'cat-1',
        description: 'Kemeja campuran linen-katun bertekstur ringan dengan kerah terbuka dan kancing cangkang alami.',
        price: 325000, stock: 14, weightGram: 320, status: 'active', daysAgo: 80
      },
      {
        id: 'prd-3', sku: 'SS-TEE-03', slug: 'hoodie-angin-senja',
        name: 'Jaket Ringan Angin Senja', categoryId: 'cat-1',
        description: 'Lapisan luar nilon ripstop tahan angin dengan kantong resleting tersembunyi untuk aktivitas sore di dermaga.',
        price: 440000, stock: 3, weightGram: 450, status: 'active', daysAgo: 65
      },
      {
        id: 'prd-4', sku: 'SS-ACC-01', slug: 'topi-rimba-karang',
        name: 'Topi Rimba Kanvas Karang', categoryId: 'cat-2',
        description: 'Topi kanvas 10oz dengan tali dagu yang dapat disesuaikan dan ventilasi jaring tersembunyi.',
        price: 145000, stock: 22, weightGram: 160, status: 'active', daysAgo: 70
      },
      {
        id: 'prd-5', sku: 'SS-ACC-02', slug: 'kacamata-polaroid-slate',
        name: 'Kacamata Polarized Slate', categoryId: 'cat-2',
        description: 'Bingkai asetat ringan dengan lensa terpolarisasi UV400 untuk mengurangi silau pantulan air laut.',
        price: 295000, stock: 0, weightGram: 120, status: 'active', daysAgo: 60
      },
      {
        id: 'prd-6', sku: 'SS-ACC-03', slug: 'handuk-pesisir-wafel',
        name: 'Handuk Pesisir Tekstur Wafel', categoryId: 'cat-2',
        description: 'Handuk mikrofiber cepat kering dengan tenun wafel yang ringkas dilipat dan mudah melepaskan pasir.',
        price: 210000, stock: 19, weightGram: 380, status: 'active', daysAgo: 55
      },
      {
        id: 'prd-7', sku: 'SS-BAG-01', slug: 'tote-kanvas-dermaga',
        name: 'Tote Kanvas Berat Dermaga', categoryId: 'cat-3',
        description: 'Tas jinjing kanvas 14oz dengan saku botol internal dan dasar berlapis anti-rembes.',
        price: 235000, stock: 16, weightGram: 420, status: 'active', daysAgo: 50
      },
      {
        id: 'prd-8', sku: 'SS-BAG-02', slug: 'drybag-rolltop-15l',
        name: 'Drybag Rolltop 15L Monokrom', categoryId: 'cat-3',
        description: 'Tas kedap air 15 liter berbahan TPU dengan sambungan las frekuensi tinggi untuk kegiatan perairan.',
        price: 275000, stock: 4, weightGram: 350, status: 'active', daysAgo: 40
      },
      {
        id: 'prd-9', sku: 'SS-BAG-03', slug: 'pouch-teknis-kabel',
        name: 'Pouch Teknis Perlengkapan Harian', categoryId: 'cat-3',
        description: 'Dompet organizer bersekat untuk kamera aksi, pengisi daya, dan dokumen perjalanan.',
        price: 165000, stock: 31, weightGram: 180, status: 'active', daysAgo: 35
      },
      {
        id: 'prd-10', sku: 'SS-EQP-01', slug: 'tumbler-insulasi-750',
        name: 'Tumbler Insulasi Baja 750ml', categoryId: 'cat-4',
        description: 'Botol vakum dinding ganda baja tahan karat menjaga air dingin hingga 24 jam dengan lapisan matte.',
        price: 260000, stock: 25, weightGram: 410, status: 'active', daysAgo: 30
      },
      {
        id: 'prd-11', sku: 'SS-EQP-02', slug: 'tikar-pantai-ripstop',
        name: 'Tikar Lipat Ripstop 200x150', categoryId: 'cat-4',
        description: 'Alas duduk tahan air yang muat dalam kantong saku, dilengkapi pasak sudut untuk angin kencang.',
        price: 195000, stock: 11, weightGram: 300, status: 'active', daysAgo: 20
      },
      {
        id: 'prd-12', sku: 'SS-EQP-03', slug: 'buku-catatan-tahan-air',
        name: 'Buku Catatan Lapangan Anti Air', categoryId: 'cat-4',
        description: 'Kertas sintetis 80 lembar grid titik yang dapat ditulis saat basah, cocok untuk catatan survei.',
        price: 95000, stock: 40, weightGram: 150, status: 'active', daysAgo: 10
      },
      {
        id: 'prd-13', sku: 'SS-DRF-01', slug: 'sandal-neoprene-purwarupa',
        name: 'Sandal Neoprene Purwarupa V2', categoryId: 'cat-4',
        description: 'Masih dalam peninjauan bahan sol karet vulkanisir sebelum rilis publik.',
        price: 310000, stock: 8, weightGram: 500, status: 'draft', daysAgo: 5
      },
      {
        id: 'prd-14', sku: 'SS-ARC-01', slug: 'kaos-rilis-musim-lalu',
        name: 'Kaos Rilis Perdana 2025', categoryId: 'cat-5',
        description: 'Produk arsip dari koleksi pembuka PT SeaSide Studios.',
        price: 175000, stock: 0, weightGram: 260, status: 'archived', daysAgo: 200
      }
    ];

    var products = rawProducts.map(function (p) {
      var createdAt = isoOffset({ days: -p.daysAgo });
      return {
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        categoryId: p.categoryId,
        description: p.description,
        price: p.price,
        stock: p.stock,
        weightGram: p.weightGram,
        image: null,
        status: p.status,
        createdAt: createdAt,
        priceHistory: [
          { oldPrice: p.price, newPrice: p.price, at: createdAt, note: 'Harga awal katalog' }
        ],
        stockMovements: [
          { delta: p.stock, stockAfter: p.stock, at: createdAt, note: 'Stok awal masuk' }
        ]
      };
    });

    var couriers = [
      { code: 'reguler', name: 'Reguler', estimate: '2–4 hari kerja', baseFee: 12000, perKgFee: 8000, active: true },
      { code: 'instan', name: 'Instan', estimate: '3–6 jam tiba', baseFee: 25000, perKgFee: 15000, active: true },
      { code: 'sameday', name: 'Sameday', estimate: 'Tiba hari yang sama', baseFee: 18000, perKgFee: 12000, active: true }
    ];

    var bankAccounts = [
      { id: 'bnk-1', bankName: 'BCA', accountNumber: '1234567890', holderName: 'PT SeaSide Studios', active: true },
      { id: 'bnk-2', bankName: 'Bank Mandiri', accountNumber: '1400098765432', holderName: 'PT SeaSide Studios', active: true }
    ];

    var vouchers = [
      {
        id: 'vch-1',
        code: 'PANTAI15',
        type: 'percent',
        value: 15,
        minSpend: 100000,
        maxDiscount: 50000,
        quota: 50,
        usedCount: 4,
        perUserLimit: 2,
        validFrom: isoOffset({ days: -30 }),
        validUntil: isoOffset({ days: 60 }),
        active: true
      },
      {
        id: 'vch-2',
        code: 'OMBAK25',
        type: 'nominal',
        value: 25000,
        minSpend: 150000,
        maxDiscount: null,
        quota: 30,
        usedCount: 2,
        perUserLimit: 1,
        validFrom: isoOffset({ days: -30 }),
        validUntil: isoOffset({ days: 60 }),
        active: true
      },
      {
        id: 'vch-3',
        code: 'LAMA50',
        type: 'nominal',
        value: 50000,
        minSpend: 200000,
        maxDiscount: null,
        quota: 20,
        usedCount: 5,
        perUserLimit: 1,
        validFrom: isoOffset({ days: -60 }),
        validUntil: isoOffset({ days: -7 }),
        active: true
      }
    ];

    var orders = [];
    var payments = [];
    var cancellations = [];
    var refunds = [];
    var reviews = [];
    var notifications = [];

    function itemSnap(p, qty) {
      return {
        productId: p.id,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        price: p.price,
        weightGram: p.weightGram,
        qty: qty
      };
    }

    var addrDemo = {
      recipient: addresses[0].recipient,
      phone: addresses[0].phone,
      province: addresses[0].province,
      city: addresses[0].city,
      district: addresses[0].district,
      postalCode: addresses[0].postalCode,
      fullAddress: addresses[0].fullAddress
    };

    var addrSiti = {
      recipient: addresses[2].recipient,
      phone: addresses[2].phone,
      province: addresses[2].province,
      city: addresses[2].city,
      district: addresses[2].district,
      postalCode: addresses[2].postalCode,
      fullAddress: addresses[2].fullAddress
    };

    // 1. pending_payment (demo)
    orders.push({
      id: 'ord-demo-pend',
      number: 'SS-20261201-0101',
      userId: 'usr-demo',
      status: 'pending_payment',
      items: [itemSnap(products[0], 1), itemSnap(products[3], 1)],
      address: Object.assign({}, addrDemo),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 330000,
      discount: 0,
      total: 350000,
      voucherCode: null,
      note: 'Tolong bungkus rapi.',
      paymentMethod: null,
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ hours: 18 }),
      paidAt: null,
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ hours: -6 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ hours: -6 }), note: 'Pesanan dibuat, menunggu pembayaran' }
      ]
    });

    // 2. awaiting_verification (siti)
    orders.push({
      id: 'ord-siti-verif',
      number: 'SS-20261201-0102',
      userId: 'usr-siti',
      status: 'awaiting_verification',
      items: [itemSnap(products[1], 1)],
      address: Object.assign({}, addrSiti),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 325000,
      discount: 0,
      total: 345000,
      voucherCode: null,
      note: '',
      paymentMethod: 'manual_transfer',
      transferProof: makeSampleReceiptDataUrl('SS-20261201-0102'),
      transferBankId: 'bnk-1',
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ hours: 20 }),
      paidAt: null,
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ hours: -4 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ hours: -4 }), note: 'Pesanan dibuat' },
        { status: 'awaiting_verification', at: isoOffset({ hours: -2 }), note: 'Bukti transfer bank BCA diunggah' }
      ]
    });

    // 3. processing WITH pending cancellation request (demo)
    orders.push({
      id: 'ord-demo-proc-cancel',
      number: 'SS-20261130-0098',
      userId: 'usr-demo',
      status: 'processing',
      items: [itemSnap(products[6], 1)],
      address: Object.assign({}, addrDemo),
      courierCode: 'instan',
      courierName: 'Instan',
      courierEstimate: '3–6 jam tiba',
      shippingFee: 40000,
      subtotal: 235000,
      discount: 0,
      total: 275000,
      voucherCode: null,
      note: '',
      paymentMethod: 'simulation',
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ hours: -10 }),
      paidAt: isoOffset({ hours: -18 }),
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ hours: -20 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ hours: -20 }), note: 'Pesanan dibuat' },
        { status: 'processing', at: isoOffset({ hours: -18 }), note: 'Pembayaran simulasi QRIS berhasil' }
      ]
    });
    payments.push({
      id: 'SS-20261130-0098-1',
      orderId: 'ord-demo-proc-cancel',
      orderNumber: 'SS-20261130-0098',
      channel: 'QRIS',
      amount: 275000,
      status: 'success',
      at: isoOffset({ hours: -18 })
    });
    cancellations.push({
      id: 'cnc-1',
      orderId: 'ord-demo-proc-cancel',
      orderNumber: 'SS-20261130-0098',
      userId: 'usr-demo',
      reason: 'Salah memilih ukuran tas, ingin mengganti ke model Drybag.',
      status: 'pending',
      adminNote: null,
      createdAt: isoOffset({ hours: -3 }),
      decidedAt: null
    });

    // 4. processing clean (siti) - ready for admin ship / courier change
    orders.push({
      id: 'ord-siti-proc',
      number: 'SS-20261130-0097',
      userId: 'usr-siti',
      status: 'processing',
      items: [itemSnap(products[9], 1), itemSnap(products[11], 2)],
      address: Object.assign({}, addrSiti),
      courierCode: 'sameday',
      courierName: 'Sameday',
      courierEstimate: 'Tiba hari yang sama',
      shippingFee: 30000,
      subtotal: 450000,
      discount: 25000,
      total: 455000,
      voucherCode: 'OMBAK25',
      note: 'Kirim sebelum sore.',
      paymentMethod: 'simulation',
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ hours: -12 }),
      paidAt: isoOffset({ hours: -15 }),
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ hours: -16 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ hours: -16 }), note: 'Pesanan dibuat' },
        { status: 'processing', at: isoOffset({ hours: -15 }), note: 'Pembayaran simulasi Virtual Account berhasil' }
      ]
    });
    payments.push({
      id: 'SS-20261130-0097-1',
      orderId: 'ord-siti-proc',
      orderNumber: 'SS-20261130-0097',
      channel: 'Virtual Account',
      amount: 455000,
      status: 'failed',
      at: isoOffset({ hours: -15, minutes: -20 })
    });
    payments.push({
      id: 'SS-20261130-0097-2',
      orderId: 'ord-siti-proc',
      orderNumber: 'SS-20261130-0097',
      channel: 'Virtual Account',
      amount: 455000,
      status: 'success',
      at: isoOffset({ hours: -15 })
    });

    // 5. processing clean (demo) - so demo can also test submitting cancellation
    orders.push({
      id: 'ord-demo-proc-2',
      number: 'SS-20261130-0096',
      userId: 'usr-demo',
      status: 'processing',
      items: [itemSnap(products[5], 1)],
      address: Object.assign({}, addrDemo),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 210000,
      discount: 0,
      total: 230000,
      voucherCode: null,
      note: '',
      paymentMethod: 'simulation',
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ hours: -8 }),
      paidAt: isoOffset({ hours: -12 }),
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ hours: -14 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ hours: -14 }), note: 'Pesanan dibuat' },
        { status: 'processing', at: isoOffset({ hours: -12 }), note: 'Pembayaran simulasi E-Wallet berhasil' }
      ]
    });
    payments.push({
      id: 'SS-20261130-0096-1',
      orderId: 'ord-demo-proc-2',
      orderNumber: 'SS-20261130-0096',
      channel: 'E-Wallet',
      amount: 230000,
      status: 'success',
      at: isoOffset({ hours: -12 })
    });

    // 6. shipped (demo)
    orders.push({
      id: 'ord-demo-ship',
      number: 'SS-20261128-0090',
      userId: 'usr-demo',
      status: 'shipped',
      items: [itemSnap(products[8], 1), itemSnap(products[10], 1)],
      address: Object.assign({}, addrDemo),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 360000,
      discount: 50000,
      total: 330000,
      voucherCode: 'PANTAI15',
      note: '',
      paymentMethod: 'simulation',
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ days: -2 }),
      paidAt: isoOffset({ days: -3 }),
      shippedAt: isoOffset({ days: -2 }),
      trackingNumber: 'SS-RESI-882104',
      createdAt: isoOffset({ days: -3, hours: -2 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ days: -3, hours: -2 }), note: 'Pesanan dibuat' },
        { status: 'processing', at: isoOffset({ days: -3 }), note: 'Pembayaran simulasi Kartu berhasil' },
        { status: 'shipped', at: isoOffset({ days: -2 }), note: 'Dikirim dengan resi SS-RESI-882104' }
      ]
    });
    payments.push({
      id: 'SS-20261128-0090-1',
      orderId: 'ord-demo-ship',
      orderNumber: 'SS-20261128-0090',
      channel: 'Kartu',
      amount: 330000,
      status: 'success',
      at: isoOffset({ days: -3 })
    });

    // 7. cancelled WITH pending refund (demo)
    orders.push({
      id: 'ord-demo-canc',
      number: 'SS-20261125-0085',
      userId: 'usr-demo',
      status: 'cancelled',
      items: [itemSnap(products[2], 1)],
      address: Object.assign({}, addrDemo),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 440000,
      discount: 0,
      total: 460000,
      voucherCode: null,
      note: '',
      paymentMethod: 'simulation',
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ days: -5 }),
      paidAt: isoOffset({ days: -6 }),
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ days: -6, hours: -1 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ days: -6, hours: -1 }), note: 'Pesanan dibuat' },
        { status: 'processing', at: isoOffset({ days: -6 }), note: 'Pembayaran berhasil' },
        { status: 'cancelled', at: isoOffset({ days: -5 }), note: 'Dibatalkan atas persetujuan admin: Stok ukuran tidak sesuai' }
      ]
    });
    payments.push({
      id: 'SS-20261125-0085-1',
      orderId: 'ord-demo-canc',
      orderNumber: 'SS-20261125-0085',
      channel: 'QRIS',
      amount: 460000,
      status: 'success',
      at: isoOffset({ days: -6 })
    });
    cancellations.push({
      id: 'cnc-2',
      orderId: 'ord-demo-canc',
      orderNumber: 'SS-20261125-0085',
      userId: 'usr-demo',
      reason: 'Ingin mengganti warna jaket di pesanan baru.',
      status: 'approved',
      adminNote: 'Pembatalan disetujui, silakan isi rekening tujuan refund.',
      createdAt: isoOffset({ days: -5, hours: -2 }),
      decidedAt: isoOffset({ days: -5 })
    });
    refunds.push({
      id: 'rfd-1',
      orderId: 'ord-demo-canc',
      orderNumber: 'SS-20261125-0085',
      userId: 'usr-demo',
      amount: 460000,
      status: 'pending',
      bankName: 'BCA',
      accountNumber: '8820192837',
      accountHolder: 'BUDI SANTOSO',
      createdAt: isoOffset({ days: -5 }),
      completedAt: null
    });

    // 8. expired (siti)
    orders.push({
      id: 'ord-siti-exp',
      number: 'SS-20261124-0081',
      userId: 'usr-siti',
      status: 'expired',
      items: [itemSnap(products[7], 1)],
      address: Object.assign({}, addrSiti),
      courierCode: 'reguler',
      courierName: 'Reguler',
      courierEstimate: '2–4 hari kerja',
      shippingFee: 20000,
      subtotal: 275000,
      discount: 0,
      total: 295000,
      voucherCode: null,
      note: '',
      paymentMethod: null,
      transferProof: null,
      transferBankId: null,
      transferRejectedReason: null,
      paymentDueAt: isoOffset({ days: -3 }),
      paidAt: null,
      shippedAt: null,
      trackingNumber: null,
      createdAt: isoOffset({ days: -4 }),
      statusHistory: [
        { status: 'pending_payment', at: isoOffset({ days: -4 }), note: 'Pesanan dibuat' },
        { status: 'expired', at: isoOffset({ days: -3 }), note: 'Melewati batas waktu pembayaran (otomatis)' }
      ]
    });

    // 9. ~30 completed orders across last 12 months (including today, 7d, 30d, 3m, 12m)
    var dayOffsets = [
      0, 0, 1, 2, 4, 6, 9, 13, 18, 22, 27,
      34, 42, 55, 68, 82, 95, 115, 135, 155,
      175, 195, 215, 235, 255, 275, 295, 315, 335, 350
    ];
    for (var i = 0; i < dayOffsets.length; i++) {
      var dOff = dayOffsets[i];
      var pA = products[i % 12];
      var pB = products[(i + 3) % 12];
      var qtyA = (i % 2) + 1;
      var ownerId = i % 2 === 0 ? 'usr-demo' : 'usr-siti';
      var addr = ownerId === 'usr-demo' ? addrDemo : addrSiti;
      var items = i % 3 === 0 ? [itemSnap(pA, qtyA), itemSnap(pB, 1)] : [itemSnap(pA, qtyA)];
      var sub = items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
      var ship = 20000;
      var disc = i % 5 === 0 ? 25000 : 0;
      var tot = sub + ship - disc;
      var created = isoOffset({ days: -dOff, hours: -2 });
      var paid = isoOffset({ days: -dOff, hours: -1 });
      var shipped = isoOffset({ days: -dOff });
      var comp = isoOffset({ days: -Math.max(0, dOff - 1) });
      var ordId = 'ord-comp-' + (i + 1);
      var ordNum = 'SS-HIST-' + String(1000 + i + 1);
      orders.push({
        id: ordId,
        number: ordNum,
        userId: ownerId,
        status: 'completed',
        items: items,
        address: Object.assign({}, addr),
        courierCode: 'reguler',
        courierName: 'Reguler',
        courierEstimate: '2–4 hari kerja',
        shippingFee: ship,
        subtotal: sub,
        discount: disc,
        total: tot,
        voucherCode: disc > 0 ? 'OMBAK25' : null,
        note: '',
        paymentMethod: 'simulation',
        transferProof: null,
        transferBankId: null,
        transferRejectedReason: null,
        paymentDueAt: paid,
        paidAt: paid,
        shippedAt: shipped,
        trackingNumber: 'SS-RESI-' + (700100 + i),
        createdAt: created,
        statusHistory: [
          { status: 'pending_payment', at: created, note: 'Pesanan dibuat' },
          { status: 'processing', at: paid, note: 'Pembayaran simulasi berhasil' },
          { status: 'shipped', at: shipped, note: 'Dikirim dengan resi SS-RESI-' + (700100 + i) },
          { status: 'completed', at: comp, note: 'Pesanan diterima pembeli' }
        ]
      });
      payments.push({
        id: ordNum + '-1',
        orderId: ordId,
        orderNumber: ordNum,
        channel: i % 2 === 0 ? 'QRIS' : 'Virtual Account',
        amount: tot,
        status: 'success',
        at: paid
      });
    }

    // 6 reviews on completed orders
    var sampleReviews = [
      { prodIdx: 0, orderIdx: 8, userId: 'usr-demo', userName: 'BUDI SANTOSO', rating: 5, comment: 'Bahannya tebal dan adem saat dipakai di siang hari. Jahitan sangat rapi.', daysAgo: 2 },
      { prodIdx: 1, orderIdx: 9, userId: 'usr-siti', userName: 'SITI RAHMAWATI', rating: 5, comment: 'Potongan kemeja linennya pas dan tidak mudah kusut saat dimasukkan ke koper.', daysAgo: 5 },
      { prodIdx: 3, orderIdx: 10, userId: 'usr-demo', userName: 'BUDI SANTOSO', rating: 4, comment: 'Topi rimba kokoh dan nyaman. Pengiriman reguler tiba tepat waktu.', daysAgo: 8 },
      { prodIdx: 6, orderIdx: 11, userId: 'usr-siti', userName: 'SITI RAHMAWATI', rating: 5, comment: 'Tote bag kanvasnya muat laptop 14 inci plus botol minum tanpa melorot.', daysAgo: 12 },
      { prodIdx: 9, orderIdx: 12, userId: 'usr-demo', userName: 'BUDI SANTOSO', rating: 5, comment: 'Air es bertahan dingin sampai besok pagi. Lapisan matte tidak licin di tangan.', daysAgo: 16 },
      { prodIdx: 11, orderIdx: 13, userId: 'usr-siti', userName: 'SITI RAHMAWATI', rating: 4, comment: 'Kertasnya benar-benar tahan percikan air, nyaman ditulis dengan pena gel.', daysAgo: 21 }
    ];
    sampleReviews.forEach(function (r, idx) {
      var prod = products[r.prodIdx];
      var ord = orders[r.orderIdx];
      reviews.push({
        id: 'rev-' + (idx + 1),
        orderId: ord.id,
        productId: prod.id,
        userId: r.userId,
        userName: r.userName,
        rating: r.rating,
        comment: r.comment,
        hidden: false,
        createdAt: isoOffset({ days: -r.daysAgo })
      });
    });

    notifications = [
      {
        id: 'ntf-1',
        userId: 'usr-demo',
        title: 'Pesanan dikirim',
        message: 'Pesanan SS-20261128-0090 sedang dalam pengiriman dengan resi SS-RESI-882104.',
        link: 'pesanan-detail.html?id=ord-demo-ship',
        read: false,
        createdAt: isoOffset({ days: -2 })
      },
      {
        id: 'ntf-2',
        userId: 'usr-demo',
        title: 'Pembatalan disetujui',
        message: 'Pengajuan pembatalan SS-20261125-0085 disetujui. Menunggu konfirmasi refund admin.',
        link: 'pesanan-detail.html?id=ord-demo-canc',
        read: false,
        createdAt: isoOffset({ days: -5 })
      },
      {
        id: 'ntf-3',
        userId: 'usr-admin',
        title: 'Bukti transfer masuk',
        message: 'SITI RAHMAWATI mengirim bukti transfer untuk pesanan SS-20261201-0102.',
        link: 'admin-pesanan.html',
        read: false,
        createdAt: isoOffset({ hours: -2 })
      },
      {
        id: 'ntf-4',
        userId: 'usr-admin',
        title: 'Pengajuan pembatalan baru',
        message: 'BUDI SANTOSO mengajukan pembatalan untuk pesanan SS-20261130-0098.',
        link: 'admin-pesanan.html',
        read: false,
        createdAt: isoOffset({ hours: -3 })
      },
      {
        id: 'ntf-5',
        userId: 'usr-admin',
        title: 'Stok menipis',
        message: 'Jaket Ringan Angin Senja (3) dan Drybag Rolltop 15L Monokrom (4) berada di bawah ambang batas stok.',
        link: 'admin-produk.html',
        read: true,
        createdAt: isoOffset({ days: -1 })
      }
    ];

    return {
      users: users,
      addresses: addresses,
      categories: categories,
      products: products,
      couriers: couriers,
      bankAccounts: bankAccounts,
      vouchers: vouchers,
      carts: {
        'usr-demo': [
          { productId: 'prd-1', qty: 1 }
        ],
        'usr-siti': []
      },
      wishlists: {
        'usr-demo': ['prd-2', 'prd-10'],
        'usr-siti': ['prd-7']
      },
      orders: orders,
      payments: payments,
      cancellations: cancellations,
      refunds: refunds,
      reviews: reviews,
      notifications: notifications,
      settings: {
        storeName: 'SeaSide Studios',
        paymentDueHours: 24,
        autoCompleteDays: 7,
        lowStockThreshold: 5,
        enableSimulation: true,
        enableManualTransfer: true
      }
    };
  }

  global.SEASIDE_SEED = buildSeedState;
})(window);
