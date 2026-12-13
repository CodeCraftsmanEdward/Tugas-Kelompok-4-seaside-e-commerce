# SeaSide — Purwarupa E-Commerce Statis (v3.0.0)

Aplikasi *e-commerce* purwarupa fungsional untuk **PT SeaSide Studios** yang dibangun dengan HTML5, CSS3, dan JavaScript murni tanpa *framework*, *bundler*, server, maupun basis data eksternal.

## Cara Menjalankan

1. Unduh atau buka folder proyek `seaside-e-commerce`.
2. Klik ganda berkas `index.html` untuk membukanya langsung di peramban modern (Chrome, Edge, Firefox, atau Safari) melalui protokol `file://`, atau sajikan folder ini di hosting statis mana pun.
3. Tidak diperlukan instalasi Node.js, npm, ataupun langkah *build*. Semua font (`Geist` dan `Geist Mono`), stylesheet, dan skrip tersedia secara lokal di dalam folder proyek.

## Akun Demo Bawaan

| Peran | Username | Password | Catatan |
|---|---|---|---|
| Pembeli 1 | `demo` | `demo1234` | Nama `BUDI SANTOSO`, memiliki pesanan contoh di berbagai status |
| Pembeli 2 | `siti` | `siti1234` | Nama `SITI RAHMAWATI`, memiliki pesanan contoh dan ulasan |
| Admin | `admin` | `admin123` | Wajib mengganti password bawaan saat pertama kali masuk |

Kode voucher contoh yang dapat dicoba saat *checkout*:
- `PANTAI15` — Diskon 15% (min. belanja Rp 100.000, maks. potongan Rp 50.000)
- `OMBAK25` — Diskon nominal Rp 25.000 (min. belanja Rp 150.000)
- `LAMA50` — Contoh voucher yang sudah kedaluwarsa

## Kontak WhatsApp

Pilih kontak admin di footer halaman untuk membuka WhatsApp dengan pesan awal tentang pertanyaan produk atau pesanan:
- Edward — `0857-7481-2775`
- Ariel — `0882-9127-2595`
- Sandy — `0859-5662-5408`

## Batasan & Catatan Keamanan (PLT-06)

- **Simulasi Sisi Klien:** Aplikasi ini tidak memiliki *back-end*. Seluruh autentikasi, validasi, otorisasi peran, dan alur pembayaran berjalan di sisi klien menggunakan `localStorage` (`seaside:v1:state`, `seaside:v1:session`, `seaside:v1:theme`).
- **Bukan Keamanan Produksi:** *Password* dan NIK contoh disimpan apa adanya di peramban untuk keperluan demonstrasi perkuliahan. Jangan memasukkan NIK atau *password* asli.
- **Pembayaran Simulasi:** Dialog pembayaran online meniru alur *checkout* (QRIS, Virtual Account, E-Wallet, Kartu) dengan tombol simulasi *berhasil*, *gagal*, dan *kedaluwarsa*, tanpa memanggil layanan pembayaran sungguhan.
- **Reset Data Demo:** Gunakan tombol **Reset data demo** pada footer halaman mana pun untuk menghapus perubahan tersimpan dan memuat ulang data dummy awal.

## Struktur Folder

- `index.html`, `katalog.html`, `produk.html`, `login.html`, `daftar.html` — Halaman publik & autentikasi
- `keranjang.html`, `checkout.html`, `pembayaran.html`, `pesanan.html`, `pesanan-detail.html`, `akun.html`, `notifikasi.html` — Halaman pembeli
- `admin-ganti-password.html`, `admin-dasbor.html`, `admin-produk.html`, `admin-pesanan.html`, `admin-pengguna.html`, `admin-pengaturan.html` — Halaman admin
- `css/tokens.css`, `css/base.css`, `css/components.css` — Token desain (`DESIGN.md`), tipografi, grid 12 kolom, komponen tema terang/gelap, serta gaya cetak invoice
- `js/utils.js`, `js/data.js`, `js/store.js`, `js/layout.js`, `js/pages/*.js` — Utilitas, data awal dinamis, aturan bisnis (`Store`), tata letak & penjaga akses, serta skrip tiap halaman
- `assets/fonts/` — Font lokal `Geist` dan `Geist Mono`
