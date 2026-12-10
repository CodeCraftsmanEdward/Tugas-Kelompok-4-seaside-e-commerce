# SeaSide — Dokumen Kebutuhan Aplikasi (PRD)

|  |  |
| --- | --- |
| **Versi** | 3.0.0 (penyederhanaan dari 2.0.0: situs statis HTML, CSS, dan JavaScript dengan data dummy) |
| **Tanggal** | 1 Desember 2026 |
| **Status** | Draf untuk ditinjau manajemen PT SeaSide Studios |
| **Dokumen terkait** | `DESIGN.md` (panduan desain, tidak berubah) |

**Cara membaca dokumen ini.** Kolom *Sumber* menandai asal tiap butir: `V1.0.0` dari dokumen awal, `v1.1.0` dan `v2.0.0` dari versi tersebut, dan `v3.0.0` berarti ditambahkan atau ditulis ulang pada versi ini. Kolom *Prior.* memakai skala **M** (*Must*, wajib), **S** (*Should*, sangat disarankan), dan **C** (*Could*, bila waktu memungkinkan).

---

# Ringkasan Perubahan dari v2.0.0

Aplikasi ini dikerjakan sebagai tugas perkuliahan dan hanya perlu didemokan ke dosen. Hosting server, basis data, dan layanan pembayaran sungguhan terlalu berlebihan untuk tujuan itu. Versi 3.0.0 mengubah aplikasi menjadi **situs statis**: cukup membuka `index.html` di peramban.

| Aspek | v2.0.0 | v3.0.0 |
| --- | --- | --- |
| Front-end | React, Vite, Tailwind, React Router | HTML, CSS, dan JavaScript murni (tanpa *framework*) |
| Back-end | Express.js, JWT, REST API | **Tidak ada.** Logika bisnis berjalan di peramban |
| Basis data | MySQL 8 (24 tabel) | Data dummy di `js/data.js`, disimpan ke `localStorage` |
| Pembayaran | Midtrans Snap + *webhook* | **Simulasi** dialog pembayaran + transfer manual |
| Tugas terjadwal | `setInterval` di server | Pemeriksaan otomatis saat halaman dimuat |
| Email, unggah berkas ke server | Nodemailer, multer | Dihapus; notifikasi hanya di dalam aplikasi |
| Deploy | Nginx, PM2, MySQL | Tidak ada. Buka berkas langsung (opsional: hosting statis gratis) |
| Desain | `DESIGN.md` | `DESIGN.md` (tetap, tanpa Tailwind) |

---

# Pengenalan Aplikasi

SeaSide merupakan sebuah aplikasi *e-commerce* berbasis *website* untuk mendukung kegiatan penjualan produk PT SeaSide Studios. Pada versi ini aplikasi berupa **purwarupa fungsional**: seluruh alur (belanja, pembayaran, pesanan, pembatalan, pengelolaan admin) berjalan penuh di peramban dengan data contoh.

## Tujuan

1. Menyediakan toko *online* yang alurnya lengkap dan dapat didemokan tanpa instalasi apa pun.
2. Memberi admin alat untuk mengelola produk, stok, harga, pesanan, pembayaran, dan pengiriman.
3. Menjaga riwayat pesanan tetap utuh dan terlacak di dalam data aplikasi.
4. Menampilkan desain *technical-editorial* sesuai `DESIGN.md`.

## Ruang Lingkup

Satu toko, satu mata uang (Rupiah). Pembayaran lewat **simulasi pembayaran online** dan **transfer bank manual**. Tiga jenis kurir (reguler, instan, *sameday*) dengan tarif yang diatur admin.

## Di Luar Cakupan

Server dan basis data, pembayaran sungguhan (Midtrans atau lainnya), email, unggahan berkas ke server, keamanan tingkat produksi, pengembalian dana otomatis, retur, banyak penjual, aplikasi *mobile* native, obrolan langsung, multi-bahasa, serta dompet digital dan aplikasi kurir.

---

# Peran Pengguna

| Kemampuan | Tamu | *User* | Admin |
| --- | :-: | :-: | :-: |
| Melihat katalog, detail produk, dan ulasan | ✔ | ✔ | ✔ |
| Registrasi dan *login* | ✔ | — | — |
| Keranjang, *wishlist*, *checkout*, pesanan sendiri | — | ✔ | — |
| Membayar pesanan (simulasi atau transfer manual) | — | ✔ | — |
| Mengelola profil, alamat, dan akun sendiri | — | ✔ | — |
| Mengelola produk, kategori, stok, dan harga | — | — | ✔ |
| Memproses pesanan, verifikasi transfer, pembatalan, *refund* | — | — | ✔ |
| Mengelola kurir, voucher, rekening, pengaturan toko | — | — | ✔ |
| Melihat dasbor dan laporan | — | — | ✔ |

---

# Kebutuhan Utama

> Bagian ini dipertahankan sesuai dokumen V1.0.0. Perincian ada pada bagian *Kebutuhan Fungsional*.

Sebagai pihak manajemen PT SeaSide Studios, kami memerlukan sebuah aplikasi *e-commerce*, yang memiliki karakteristik sebagai berikut:

1. Terdapat dua pengguna, yaitu *user* (pengguna) dan admin.
2. Pengguna dapat melakukan pembuatan akun (registrasi) berdasarkan nama lengkap (dalam format kapital), *username*, *password*, NIK, nomor telepon, *email*, dan alamat rumah. Pengguna juga dapat melakukan perubahan terkait informasi profil, menghapus akun, menonaktifkan akun, melakukan pemesanan, melakukan pembatalan terhadap pesanan yang dibeli (jika diterima oleh admin).
3. Admin, akunnya dibuat saat pertama kali menjalankan aplikasi menggunakan username admin dan password bawaan, setelah itu akan dipandu ke halaman untuk mengganti *password* lama (*default password*) ke *password* yang baru. Admin dapat melakukan penambahan produk baru, mengatur harga, memperbarui stok barang, memproses pesanan yang masuk, membatalkan pesanan, menolak pembatalan pesanan oleh pengguna, dan mengubah jenis kurir (reguler, instan, atau *sameday*).

---

# Batasan Platform Statis

Aturan berikut berlaku untuk seluruh kebutuhan di bawah.

| ID | Batasan | Prior. |
| --- | --- | :-: |
| PLT-01 | Hanya HTML, CSS, dan JavaScript. Tanpa Node.js, npm, *bundler*, *framework*, atau langkah *build*. | M |
| PLT-02 | Aplikasi harus berjalan dengan **klik ganda `index.html`** (protokol `file://`) dan tetap berjalan bila diunggah ke hosting statis. Karena itu: skrip klasik `<script src>` (tanpa `type="module"`), data dummy berupa berkas `.js` (bukan `.json` yang diambil dengan `fetch`), dan navigasi memakai tautan antarhalaman dengan *query string* (mis. `produk.html?slug=kaos-ombak`). | M |
| PLT-03 | Tanpa CDN dan tanpa layanan eksternal. Semua berkas (CSS, JS, font) berada di dalam folder proyek sehingga aplikasi berjalan *offline*. | M |
| PLT-04 | Seluruh data (pengguna, produk, pesanan, dan lainnya) berasal dari data dummy di `js/data.js` yang disalin ke `localStorage` saat pertama dibuka. Perubahan tersimpan di peramban yang sama. | M |
| PLT-05 | Semua akses `localStorage` dibungkus `try/catch`. Bila penyimpanan penuh atau tidak tersedia, tampilkan galat yang menyebut penyebab dan cara memperbaikinya. | S |
| PLT-06 | Karena tidak ada server, autentikasi, validasi, dan otorisasi hanya **simulasi** di sisi klien dan bukan keamanan sungguhan. Hal ini harus dinyatakan di README dan di form registrasi (AUTH-12). | M |
| PLT-07 | Setiap teks yang berasal dari input pengguna di-*escape* melalui satu fungsi `esc()` sebelum dimasukkan ke HTML. | M |

---

# Kebutuhan Fungsional

## 1. Autentikasi dan Akun (AUTH)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| AUTH-01 | Registrasi dengan nama lengkap, *username*, *password*, NIK, nomor telepon, *email*, dan alamat rumah. Nama lengkap otomatis diubah ke **HURUF KAPITAL**. Alamat rumah menjadi alamat utama pertama pada buku alamat. | M | V1.0.0 |
| AUTH-02 | Validasi di sisi klien: *username* unik, 4–30 karakter (huruf, angka, `_`, `.`); NIK 16 digit dan unik; *email* valid dan unik; telepon berformat Indonesia (`08xx` atau `+62xx`); *password* minimal 8 karakter, mengandung huruf dan angka. Keunikan dicek terhadap data tersimpan. | M | v3.0.0 |
| AUTH-03 | *Login* dengan *username* atau *email* beserta *password*, serta *logout*. Sesi berupa ID pengguna di `localStorage`. | M | v3.0.0 |
| AUTH-06 | Ubah *password* dengan memasukkan *password* lama terlebih dahulu. | M | v1.1.0 |
| AUTH-08 | Akun admin sudah ada di data dummy: *username* `admin`, *password* bawaan `admin123`. Saat *login* pertama, admin diarahkan ke halaman ganti *password* dan tidak dapat membuka halaman admin lain sebelum menggantinya. | M | V1.0.0 |
| AUTH-09 | **Menonaktifkan akun** (konfirmasi *password*). Akun nonaktif tidak dapat bertransaksi; pesanan yang sudah berjalan tetap diproses. *Login* kembali menawarkan reaktivasi akun. | M | V1.0.0 |
| AUTH-10 | **Menghapus akun** (konfirmasi *password*). Ditolak selama masih ada pesanan aktif (menunggu pembayaran, menunggu verifikasi, diproses, dikirim). Setelah dihapus, data pribadi (nama, *email*, telepon, NIK, alamat) dianonimkan, sedangkan data pesanan dipertahankan. | M | V1.0.0 |
| AUTH-11 | NIK selalu ditampilkan tersamar (contoh: `************1234`). | S | v3.0.0 |
| AUTH-12 | Form registrasi menampilkan peringatan: *"Ini aplikasi demo. Data disimpan di peramban Anda tanpa enkripsi. Gunakan NIK dan password contoh, bukan yang asli."* | M | v3.0.0 |

## 2. Profil dan Alamat (PROF)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| PROF-01 | Pengguna dapat mengubah nama lengkap (tetap kapital), nomor telepon, dan *email*. *Username* dan NIK tidak dapat diubah sendiri. | M | V1.0.0 |
| PROF-02 | Buku alamat: tambah, ubah, hapus, dan tetapkan satu alamat utama. Setiap alamat memuat nama penerima, telepon, provinsi, kota, kecamatan, kode pos, dan alamat lengkap. | M | v1.1.0 |

## 3. Katalog Produk (CAT)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| CAT-01 | Admin menambah produk baru: SKU, nama, kategori, deskripsi, harga (bilangan bulat), stok awal, berat (gram), dan satu gambar opsional (JPG/PNG/WebP, ≤ 200 KB, disimpan sebagai *data URL*). Tanpa gambar, tampilkan placeholder SVG monokrom. | M | V1.0.0 |
| CAT-02 | Admin mengatur harga produk. Setiap perubahan tercatat pada riwayat harga (harga lama, harga baru, waktu). | M | V1.0.0 |
| CAT-03 | Admin memperbarui stok (penambahan atau koreksi) disertai catatan. Setiap perubahan tercatat sebagai mutasi stok. | M | V1.0.0 |
| CAT-04 | Admin mengubah data produk, menyimpannya sebagai *draft*, atau mengarsipkannya. Produk tidak pernah dihapus permanen agar riwayat pesanan tetap utuh. | M | v1.1.0 |
| CAT-05 | Admin mengelola kategori (tambah, ubah, aktif/nonaktif). | S | v3.0.0 |
| CAT-06 | Katalog publik dengan pencarian nama/deskripsi, filter kategori dan rentang harga, pengurutan (terbaru, harga, rating), dan paginasi (12 produk per halaman) di sisi klien. | M | v3.0.0 |
| CAT-07 | Halaman detail produk: gambar, harga, ketersediaan stok, berat, rata-rata rating, dan daftar ulasan. | M | v1.1.0 |
| CAT-08 | Penanda stok: *Stok habis* saat stok 0, *Tersisa N* saat stok di bawah ambang batas. | S | v1.1.0 |

## 4. Keranjang dan *Wishlist* (CART)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| CART-01 | Keranjang per pengguna tersimpan di `localStorage`: tambah, ubah jumlah, dan hapus item. Jumlah divalidasi terhadap stok. | M | v3.0.0 |
| CART-02 | *Wishlist*: pengguna menyimpan produk favorit dan memindahkannya ke keranjang. | C | v1.1.0 |

## 5. *Checkout* dan Voucher (CHK)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| CHK-01 | *Checkout*: pilih alamat tujuan, jenis kurir, voucher (opsional), dan catatan. Ringkasan menampilkan subtotal, ongkos kirim, diskon, dan total sebelum pesanan dibuat. | M | V1.0.0 |
| CHK-02 | Ongkos kirim = `tarif dasar + tarif per kg × pembulatan ke atas (total berat dalam kg)`, sesuai jenis kurir. Estimasi tiba ditampilkan. | M | v1.1.0 |
| CHK-03 | Saat pesanan dibuat, stok langsung dikurangi, dan nama, SKU, harga, serta alamat disalin sebagai *snapshot* ke pesanan. Nomor pesanan berformat `SS-YYYYMMDD-NNNN`. | M | v3.0.0 |
| CHK-04 | Setelah pesanan dibuat, pengguna memilih pembayaran: **simulasi pembayaran online** (PAY) atau **transfer bank manual**. Untuk transfer manual, tampilkan rekening tujuan dan batas waktu bayar (bawaan 24 jam), lalu pengguna memilih berkas bukti transfer (JPG/PNG/PDF, ≤ 200 KB, disimpan sebagai *data URL*). | M | v3.0.0 |
| CHK-05 | Pesanan yang belum dibayar sampai batas waktu otomatis berstatus *kedaluwarsa*; stok dan voucher dikembalikan (lihat *Pemeriksaan Otomatis*). | M | v3.0.0 |
| CHK-06 | Voucher: tipe persen atau nominal, minimum belanja, batas potongan maksimum, kuota, periode berlaku, dan batas pemakaian per pengguna. Satu voucher per pesanan. | S | v1.1.0 |

## 6. Simulasi Pembayaran Online (PAY)

Menggantikan Midtrans. Dialog dibuat menyerupai halaman Snap, tetapi tidak memanggil layanan apa pun dan tidak memproses uang.

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| PAY-01 | Tombol *Bayar sekarang* membuka dialog tiruan berisi pilihan kanal (QRIS, *virtual account*, *e-wallet*, kartu) sebagai kartu pilihan, nominal pesanan, dan hitung mundur batas bayar. | M | v3.0.0 |
| PAY-02 | Dialog memiliki tiga tombol hasil: **Simulasikan berhasil**, **Simulasikan gagal**, dan **Simulasikan kedaluwarsa**. Setiap klik mencatat satu percobaan pembayaran (ID `{nomor-pesanan}-{n}`, kanal, nominal sama dengan total pesanan, status, waktu). | M | v3.0.0 |
| PAY-03 | Hasil *berhasil* memindahkan pesanan dari *Menunggu Pembayaran* atau *Menunggu Verifikasi* ke *Diproses*, mengisi `paid_at`, menulis riwayat status, dan mengirim notifikasi. Hasil *gagal* atau *kedaluwarsa* tidak mengubah pesanan; pengguna dapat mencoba lagi sebelum batas bayar. | M | v3.0.0 |
| PAY-04 | Pesanan berstatus selain *Menunggu Pembayaran* atau *Menunggu Verifikasi* tidak dapat dibayar. Tombol disembunyikan dan fungsi pembayaran menolak di sisi kode. | M | v3.0.0 |
| PAY-05 | Halaman detail pesanan menampilkan daftar percobaan pembayaran (kanal, status, waktu). | S | v3.0.0 |
| PAY-06 | Admin dapat melihat daftar seluruh percobaan pembayaran dengan filter status (tab pada halaman Pesanan). Hanya baca. | C | v3.0.0 |

## 7. Pesanan dan Pembatalan (ORD)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| ORD-01 | Pengguna melihat daftar dan detail pesanannya beserta linimasa status. | M | v1.1.0 |
| ORD-02 | Admin melihat seluruh pesanan dengan filter status, rentang tanggal, dan pencarian nomor pesanan/nama. | M | v1.1.0 |
| ORD-03 | Admin memverifikasi atau menolak bukti **transfer manual**. Penolakan wajib disertai alasan; pengguna dapat memilih bukti baru dan batas bayar diperpanjang. | M | v3.0.0 |
| ORD-04 | Admin **memproses** pesanan yang sudah terbayar, lalu menandainya **dikirim** dengan mengisi nomor resi. | M | V1.0.0 |
| ORD-05 | Pengguna menekan *Pesanan diterima*. Bila tidak, pesanan otomatis selesai 7 hari setelah dikirim. | M | v1.1.0 |
| ORD-06 | Pengguna **mengajukan pembatalan** disertai alasan. Pembatalan berlaku hanya jika **diterima admin**. | M | V1.0.0 |
| ORD-07 | Admin **menyetujui atau menolak** pengajuan pembatalan. Penolakan wajib disertai alasan yang terlihat oleh pengguna. | M | V1.0.0 |
| ORD-08 | Admin **membatalkan pesanan** secara langsung dengan alasan wajib. | M | V1.0.0 |
| ORD-09 | Pesanan batal: stok dan voucher dikembalikan. Bila sudah dibayar, sistem membuat tagihan *refund*; pengguna mengisi rekening tujuan, lalu admin menandai *refund* selesai. Tidak ada transfer uang sungguhan. | S | v3.0.0 |
| ORD-10 | Invoice dapat dicetak dari halaman detail pesanan (`window.print()` dengan gaya `@media print`). | S | v1.1.0 |

## 8. Pengiriman dan Kurir (SHP)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| SHP-01 | Tiga jenis kurir: **reguler**, **instan**, dan ***sameday***. Admin mengatur tarif dasar, tarif per kg, estimasi, dan status aktif masing-masing. | M | V1.0.0 |
| SHP-02 | Admin dapat **mengubah jenis kurir** pada pesanan selama belum berstatus dikirim, dengan alasan wajib. Perubahan tercatat pada linimasa pesanan dan pengguna menerima notifikasi. Aturan biaya ada pada bagian *Aturan Bisnis*. | M | V1.0.0 |
| SHP-04 | Nomor resi tampil pada detail pesanan pengguna setelah pesanan dikirim. | M | v1.1.0 |

## 9. Ulasan (REV)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| REV-01 | Pengguna memberi rating 1–5 dan komentar untuk tiap produk pada pesanan berstatus selesai (satu ulasan per item pesanan). | S | v1.1.0 |
| REV-02 | Admin dapat menyembunyikan ulasan yang tidak pantas. | C | v1.1.0 |

## 10. Notifikasi (NTF)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| NTF-01 | Notifikasi dalam aplikasi (ikon lonceng dengan jumlah belum dibaca). Pengguna: perubahan status pesanan, pembayaran berhasil, hasil verifikasi transfer, keputusan pembatalan, perubahan kurir, *refund*. Admin: pesanan baru, bukti transfer masuk, pengajuan pembatalan, stok menipis. Diperbarui saat halaman dimuat dan setiap ada aksi (tanpa *polling*). | S | v3.0.0 |

## 11. Administrasi (ADM)

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| ADM-01 | Dasbor: jumlah pesanan per status, pendapatan hari ini dan bulan ini, antrean tugas (bukti transfer menunggu, pengajuan batal, *refund* tertunda), produk stok menipis, dan pesanan terbaru. | M | v3.0.0 |
| ADM-02 | Kelola pengguna: cari dan lihat daftar, lihat detail (NIK tersamar), serta tangguhkan atau aktifkan kembali akun. | S | v1.1.0 |
| ADM-03 | Kelola rekening tujuan transfer, metode pembayaran aktif (simulasi dan transfer manual), dan pengaturan toko (batas waktu bayar, hari otomatis selesai). | S | v3.0.0 |
| ADM-04 | Kelola voucher (lihat CHK-06). | S | v1.1.0 |
| ADM-05 | Laporan penjualan per rentang tanggal dengan ekspor CSV (dibuat lewat `Blob`). | C | v1.1.0 |
| ADM-06 | Tombol **Reset data demo** (dengan konfirmasi) di footer: menghapus data tersimpan dan memuat ulang data dummy awal, termasuk mengembalikan *password* admin bawaan. | M | v3.0.0 |

---

# Kebutuhan Antarmuka dan Desain (UI)

`DESIGN.md` menjadi satu-satunya sumber nilai visual dan berlaku penuh kecuali yang disebut sebagai pengecualian. Butir yang berubah dari v2.0.0 ditandai `v3.0.0`.

| ID | Kebutuhan | Prior. | Sumber |
| --- | --- | :-: | :-: |
| UI-01 | Semua warna, ukuran, spasi, dan radius diambil dari *design tokens* (CSS variables) pada `DESIGN.md` §2, disalin ke `css/tokens.css`. Komponen memakai `var(--...)` dan tidak memuat nilai hex langsung. Tanpa Tailwind atau *preprocessor*. | M | v3.0.0 |
| UI-02 | Tema terang sebagai default; tema gelap diaktifkan lewat atribut `data-theme="dark"` pada `<html>`. Pilihan tema disimpan di `localStorage`. | C | v2.0.0 |
| UI-03 | Font Geist (*display*, weight 300) dan Geist Mono untuk angka, label, dan tabel, di-*host* sendiri di `assets/fonts/` dengan *fallback* sistem sehingga tampilan tetap benar bila berkas font tidak ada. | M | v3.0.0 |
| UI-04 | Top bar tinggi 48–56 px: logo di kiri, navigasi di tengah, dan aksi di kanan (keranjang beserta jumlah item, notifikasi, profil). Navigasi admin memakai top bar yang sama dan dapat digulir horizontal di layar sempit. | M | v2.0.0 |
| UI-05 | Katalog memakai grid kartu produk dengan border tanpa radius. Gambar produk ditampilkan dengan `object-fit: contain` di atas latar `--surface-2`. | M | v2.0.0 |
| UI-06 | Dasbor admin memakai pola bento (`DESIGN.md` §4.2): kartu metrik, antrean tugas, bar chart pendapatan (SVG atau `div`, tanpa pustaka) dengan segmented control `7H 30H 3B 12B`, dan tabel pesanan terbaru (mono). | S | v3.0.0 |
| UI-07 | Linimasa status pesanan memakai pola diagram alur (node 1 px, disusun vertikal). Node selesai memakai `--text`, node aktif `--accent`, dan node yang belum tercapai `--line`; setiap node tetap memuat teks dan ikon. | M | v2.0.0 |
| UI-08 | Status pesanan ditampilkan sebagai tag pill mono dengan label Indonesia (mis. *Menunggu Pembayaran*) dan ikon garis. Warna status (`--ok`, `--warn`, `--err`) hanya pendukung, bukan pembeda tunggal. | M | v2.0.0 |
| UI-09 | Nilai rupiah memakai mono dengan `tabular-nums`, format id-ID (`Intl.NumberFormat`), dan selalu menyertakan `Rp` (mis. Rp 1.250.000). | M | v2.0.0 |
| UI-10 | Pengecualian: gambar produk berwarna (bila admin mengunggah) dikecualikan dari larangan warna di `DESIGN.md` §9 karena merupakan konten. Gambar produk tidak diberi filter dan tidak dipakai sebagai latar dekoratif. Placeholder bawaan berupa SVG monokrom. | M | v3.0.0 |
| UI-11 | Pengecualian: visual hero beranda berupa satu SVG monokrom (elips konsentris atau garis geometris, `DESIGN.md` §5). Teks vertikal *SeaSide* (dekoratif, `aria-hidden`) boleh dipakai satu kali di layar ≥ 1024 px. | C | v3.0.0 |
| UI-12 | Struktur beranda: hero → kategori → produk unggulan → ulasan terbaru → CTA penutup. Bagian harga (*pricing*) dan logo klien tidak dipakai. Komponen Output Agent (gaya terminal) tidak dipakai. | S | v2.0.0 |
| UI-13 | Satu tombol primer (`--ink`) per layar. Aksen `--accent` hanya untuk elemen aktif atau terpilih, misalnya menu aktif dan kanal pembayaran yang dipilih. | M | v2.0.0 |
| UI-14 | Halaman pembayaran menampilkan pilihan metode (simulasi dan transfer manual) sebagai kartu pilihan, hitung mundur batas bayar (mono, `tabular-nums`, diperbarui tanpa animasi), dan CTA *Bayar sekarang*. | M | v3.0.0 |
| UI-15 | Motion: transisi 120–180 ms dengan `ease-out` hanya untuk buka/tutup menu atau dialog, ganti tab, dan perubahan nilai. Tidak ada animasi masuk per bagian. `prefers-reduced-motion` dihormati. | M | v2.0.0 |
| UI-16 | Input: latar `--bg`, border `--line`, fokus memakai border dan outline `--accent`. Kolom pencarian boleh berbentuk pill dengan ikon di kiri. | M | v2.0.0 |
| UI-17 | Kartu fitur beranda dan kartu autentikasi (*login*, registrasi) memakai *corner frame*. | S | v2.0.0 |
| UI-18 | Responsif diuji pada lebar 375, 768, dan 1280 px. Target sentuh minimum 40 × 40 px di layar sempit. | M | v2.0.0 |
| UI-19 | Aksesibilitas: kontras teks ≥ 4,5 : 1 di kedua tema; fokus keyboard terlihat; semua kontrol dapat dijangkau dengan Tab; dialog menjebak fokus dan dapat ditutup dengan Esc; elemen dekoratif disembunyikan dari pembaca layar. | M | v3.0.0 |
| UI-20 | Salinan (*copy*) berbahasa Indonesia sesuai `DESIGN.md` §7. Pesan galat menyebut penyebab dan cara memperbaiki; keadaan kosong mengarahkan ke aksi berikutnya, misalnya *Belum ada pesanan. Jelajahi katalog untuk mulai berbelanja.* | M | v2.0.0 |
| UI-21 | Dilarang: `box-shadow`, `backdrop-filter`, blur, gradient dekoratif, emoji di area data, dan *stock photo*. | M | v2.0.0 |

---

# Aturan Bisnis

## Status pesanan

| Kode | Label di antarmuka | Keterangan |
| --- | --- | --- |
| `pending_payment` | Menunggu Pembayaran | Pesanan dibuat, menunggu pembayaran (simulasi atau transfer manual) |
| `awaiting_verification` | Menunggu Verifikasi | Bukti transfer manual sudah dipilih, menunggu admin |
| `processing` | Diproses | Pembayaran lunas (otomatis untuk simulasi, diverifikasi admin untuk transfer), barang disiapkan |
| `shipped` | Dikirim | Resi sudah diisi |
| `completed` | Selesai | Diterima pengguna atau otomatis selesai |
| `cancelled` | Dibatalkan | Pembatalan disetujui atau dilakukan admin |
| `expired` | Kedaluwarsa | Tidak dibayar hingga batas waktu |

## Transisi status

| Dari | Ke | Pemicu |
| --- | --- | --- |
| `pending_payment` | `awaiting_verification` | pengguna memilih bukti transfer manual |
| `pending_payment` | `processing` | simulasi pembayaran berhasil (PAY-03) |
| `pending_payment` | `expired` | lewat batas bayar (otomatis) |
| `pending_payment` | `cancelled` | pembatalan disetujui atau dilakukan admin |
| `awaiting_verification` | `processing` | admin memverifikasi transfer, atau simulasi pembayaran berhasil |
| `awaiting_verification` | `pending_payment` | admin menolak bukti transfer |
| `awaiting_verification` | `cancelled` | pembatalan disetujui atau dilakukan admin |
| `processing` | `shipped` | admin mengisi nomor resi |
| `processing` | `cancelled` | pembatalan disetujui atau dilakukan admin |
| `shipped` | `completed` | pengguna mengonfirmasi, atau otomatis setelah 7 hari |

## Pembatalan

| Status pesanan | Pengguna mengajukan | Admin membatalkan langsung | *Refund* |
| --- | :-: | :-: | :-: |
| Menunggu Pembayaran | ✔ (perlu persetujuan admin) | ✔ | Tidak ada |
| Menunggu Verifikasi | ✔ (perlu persetujuan admin) | ✔ | Ya, bila bukti sudah diverifikasi admin |
| Diproses | ✔ (perlu persetujuan admin) | ✔ | Ya |
| Dikirim | ✘ | ✘ | — |
| Selesai / Dibatalkan / Kedaluwarsa | ✘ | ✘ | — |

- Hanya satu pengajuan pembatalan berstatus *pending* yang boleh ada pada satu pesanan.
- Pengajuan yang ditolak tidak mengubah status pesanan; pengguna melihat alasan penolakan.
- Setiap pembatalan yang disetujui mengembalikan stok dan melepas voucher dalam satu operasi penyimpanan.

## Stok

- Stok berkurang saat pesanan dibuat dan kembali saat pesanan dibatalkan atau kedaluwarsa.
- Semua perubahan stok (restock, koreksi, pesanan, pembatalan) tercatat pada mutasi stok beserta stok akhirnya.
- Pesanan ditolak bila stok tidak mencukupi pada saat dibuat.

## Perubahan jenis kurir oleh admin

- Hanya boleh sebelum status `shipped`; alasan wajib diisi.
- Saat `pending_payment`: ongkos kirim dan total dihitung ulang sesuai tarif kurir baru, lalu pengguna diberi tahu.
- Saat `awaiting_verification` atau `processing`: jenis kurir berubah, tetapi **ongkos kirim dan total yang ditagihkan tidak berubah**; selisih biaya (jika ada) ditanggung toko.

## Akun

- Nonaktif: dapat diaktifkan kembali oleh pengguna sendiri saat *login*. Ditangguhkan (*suspended*): hanya admin yang dapat mengaktifkan.
- Hapus akun: data pribadi dianonimkan (nama menjadi `PENGGUNA TERHAPUS`), pesanan tetap ada. NIK dan *email* yang dilepas dapat dipakai mendaftar kembali.

## Voucher

- Kuota terpakai saat pesanan dibuat dan dikembalikan bila pesanan batal atau kedaluwarsa.
- Diskon tidak dapat membuat total barang bernilai negatif; ongkos kirim tidak didiskon.

## Harga

- Harga produk wajib bilangan bulat Rupiah dan sudah termasuk pajak.

## Pemeriksaan Otomatis

Pengganti tugas terjadwal di server. Fungsi `Store.sweep()` dijalankan setiap halaman dimuat dan tiap 60 detik selama halaman terbuka:

1. Pesanan `pending_payment` yang melewati `payment_due_at` menjadi `expired`, stok dikembalikan, dan voucher dilepas.
2. Pesanan `shipped` yang melewati batas hari (bawaan 7) menjadi `completed`.

Fungsi ini idempoten sehingga aman dijalankan berulang.

---

# Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
| --- | --- |
| **Keamanan** | Hanya simulasi (PLT-06). *Password* dan NIK disimpan apa adanya di `localStorage` karena seluruhnya data demo; pengguna diperingatkan (AUTH-12). Halaman pengguna dan admin memeriksa sesi dan peran saat dimuat, lalu mengalihkan ke *login* bila tidak sesuai. Semua input pengguna di-*escape* (PLT-07). Tidak ada skrip pihak ketiga. |
| **Integritas data** | Semua perubahan data lewat satu fungsi `Store.commit(fn)`: salin state, jalankan perubahan, validasi, lalu simpan sekali. Harga, nama produk, dan alamat disalin (*snapshot*) ke pesanan. Tidak ada penghapusan permanen untuk pengguna, produk, dan pesanan. Status pesanan hanya berubah lewat fungsi transisi yang memeriksa tabel transisi di atas. |
| **Kinerja** | Halaman termuat < 1 detik. Paginasi katalog 12 produk per halaman. |
| **Kegunaan** | Responsif (*mobile-first*), bahasa Indonesia, mata uang Rupiah (`Rp 1.250.000`), waktu ditampilkan dalam WIB (`Intl.DateTimeFormat`, zona `Asia/Jakarta`). |
| **Aksesibilitas** | Kontras teks ≥ 4,5 : 1, navigasi keyboard, target sentuh minimum 40 × 40 px (UI-18, UI-19). |
| **Kompatibilitas** | Chrome, Edge, Firefox, dan Safari versi terbaru. Berjalan dari `file://` dan dari hosting statis. Tanpa galat di konsol. |
| **Pemeliharaan** | Tanpa dependensi dan tanpa *build*. Satu berkas CSS per tujuan (`tokens`, `base`, `components`), satu berkas JS per halaman, logika bersama di `store.js` dan `utils.js`. |

---

# *Tech Stack*

| Lapisan | Teknologi | Catatan |
| --- | --- | --- |
| Struktur | HTML5 | Satu berkas per halaman |
| Gaya | CSS murni | Custom properties dari `DESIGN.md`, grid, dan flexbox. Tanpa Tailwind |
| Logika | JavaScript (ES2020) murni | Skrip klasik, tanpa *module*, tanpa *bundler* |
| Data | `js/data.js` + `localStorage` | Data dummy sebagai nilai awal; `localStorage` sebagai penyimpanan |
| Format | `Intl.NumberFormat`, `Intl.DateTimeFormat` | Rupiah dan WIB, tanpa pustaka |
| Font | Geist dan Geist Mono | Di-*host* sendiri di `assets/fonts/` |

**Sengaja tidak dipakai:** React, Tailwind, Vite, Node.js/Express, MySQL, Midtrans, JWT/bcrypt, npm, TypeScript, CDN, dan pustaka *chart*.

---

# Arsitektur

## Gambaran umum

Aplikasi berbentuk kumpulan halaman HTML statis. Setiap halaman memuat `js/store.js` dan `js/layout.js` (top bar, footer, penjaga akses), lalu satu skrip khusus halaman. Seluruh perubahan data melewati `Store`.

```
Peramban
  |- halaman .html  ->  js/pages/<halaman>.js   (membaca Store, merender, memasang event)
  |                          |
  |                          v
  |                     js/store.js            (satu-satunya pintu baca/tulis data + aturan bisnis)
  |                          |
  |                          v
  |                     localStorage           (diisi dari js/data.js saat pertama dibuka)
```

## Struktur folder

```
seaside/
|- index.html                 # beranda
|- katalog.html               # katalog + pencarian + filter
|- produk.html                # detail produk (?slug=)
|- keranjang.html
|- checkout.html
|- pembayaran.html            # pilih metode + dialog simulasi (?order=)
|- pesanan.html               # daftar pesanan pengguna
|- pesanan-detail.html        # detail, linimasa, invoice (?id=)
|- akun.html                  # tab: profil, alamat, wishlist, keamanan, nonaktif/hapus
|- notifikasi.html
|- login.html
|- daftar.html
|- admin-ganti-password.html  # wajib saat login admin pertama
|- admin-dasbor.html
|- admin-produk.html          # tab: produk, kategori
|- admin-pesanan.html         # tab: pesanan, pembatalan, refund, pembayaran
|- admin-pengguna.html
|- admin-pengaturan.html      # tab: kurir, voucher, rekening, toko
|- assets/fonts/              # Geist, Geist Mono
|- css/
|  |- tokens.css              # dari DESIGN.md §2 (terang + gelap)
|  |- base.css                # reset, tipografi, layout
|  `- components.css          # tombol, kartu, tag, tabel, corner frame, dialog
|- js/
|  |- data.js                 # data dummy (seed)
|  |- store.js                # state, aturan bisnis, sweep, reset
|  |- utils.js                # esc(), format Rupiah/tanggal WIB, placeholder SVG
|  |- layout.js               # top bar, footer, penjaga akses, tema
|  `- pages/                  # satu berkas JS per halaman
|- PRD.md
|- DESIGN.md
`- README.md                  # cara menjalankan, akun demo, batasan (PLT-06)
```

Penjaga akses: tiap `<body>` memiliki `data-access="public|user|admin"`. `layout.js` memeriksa sesi dan peran, mengalihkan ke `login.html?next=...` bila belum *login*, dan ke `admin-ganti-password.html` bila admin masih memakai *password* bawaan.

## Bentuk data

Satu objek `state` disimpan pada kunci `seaside:v1:state`. Sesi pada `seaside:v1:session`, tema pada `seaside:v1:theme`.

```js
state = {
  users, addresses, categories, products, couriers, bankAccounts, vouchers,
  carts,          // { [userId]: [{ productId, qty }] }
  wishlists,      // { [userId]: [productId] }
  orders, payments, cancellations, refunds, reviews, notifications,
  settings        // { paymentDueHours: 24, autoCompleteDays: 7, lowStock: 5, ... }
}
// Contoh product: { id, sku, slug, name, categoryId, description, price, stock, weightGram,
//                   image /* data URL atau null */, status /* active|draft|archived */,
//                   priceHistory: [], stockMovements: [] }
// Contoh order:   { id, number, userId, status, items: [/* snapshot */], address: {/* snapshot */},
//                   courierCode, shippingFee, subtotal, discount, total, voucherCode,
//                   paymentMethod, paymentDueAt, paidAt, trackingNumber,
//                   statusHistory: [{ status, at, note }] }
```

Semua `id` berupa string atau angka unik; semua waktu disimpan sebagai ISO UTC dan ditampilkan sebagai WIB.

## Modul `store.js`

Fungsi dikelompokkan per domain dan seluruhnya memakai `Store.commit(fn)`:

- `Auth`: daftar, *login*, *logout*, ganti *password*, nonaktifkan, hapus, ganti *password* admin pertama.
- `Catalog`: kueri produk (cari, filter, urut, paginasi), tambah/ubah produk, harga, stok, kategori.
- `Cart`: tambah, ubah jumlah, hapus, pindahkan dari *wishlist*.
- `Orders`: hitung ongkir dan voucher, buat pesanan, ajukan/setujui/tolak pembatalan, batal langsung, proses, kirim, konfirmasi diterima, ganti kurir.
- `Payments`: catat percobaan, pilih bukti transfer, verifikasi/tolak transfer, tandai *refund* selesai.
- `Notify`: tambah dan baca notifikasi.
- `Store.sweep()` dan `Store.reset()`.

## Alur simulasi pembayaran

1. Pengguna membuat pesanan di *checkout*; status `pending_payment`, `payment_due_at` = sekarang + 24 jam.
2. Di `pembayaran.html`, pengguna memilih **Simulasi pembayaran** atau **Transfer manual**.
3. Simulasi: dialog terbuka → pilih kanal → klik salah satu dari tiga tombol hasil → `Payments.record()` menyimpan percobaan → bila berhasil, pesanan menjadi `processing`.
4. Transfer manual: pilih berkas bukti → pesanan menjadi `awaiting_verification` → admin memverifikasi atau menolak di `admin-pesanan.html`.
5. `pesanan-detail.html` menampilkan status, linimasa, dan riwayat percobaan dari `state`.

---

# Data Dummy

Data dibuat pada `js/data.js` dan dimuat ke `localStorage` hanya bila belum ada atau setelah *Reset data demo*. Tanggal pada data dummy dihitung **relatif terhadap waktu muat pertama** (mis. "3 hari lalu") agar grafik dan batas bayar selalu masuk akal.

| Data | Jumlah dan ketentuan |
| --- | --- |
| Akun | `admin` / `admin123` (wajib ganti saat *login* pertama); `demo` / `demo1234`; `siti` / `siti1234`. NIK contoh 16 digit fiktif |
| Kategori | 4 kategori aktif, 1 nonaktif |
| Produk | ±12 produk aktif, ditambah 1 *draft* dan 1 diarsipkan. Minimal 1 produk stok 0 dan 2 produk stok menipis. Harga bilangan bulat. Tema dan nama produk bebas (contoh: merchandise bertema pantai). Gambar memakai placeholder SVG |
| Kurir | Reguler, Instan, *Sameday* dengan tarif dasar, tarif per kg, dan estimasi berbeda |
| Rekening | 2 rekening bank contoh |
| Voucher | 3: satu persen, satu nominal, satu sudah kedaluwarsa |
| Pesanan | Minimal 1 pesanan untuk **setiap** dari 7 status, 1 pesanan `processing` dengan pengajuan pembatalan *pending*, 1 pesanan batal dengan *refund* tertunda, ditambah ±30 pesanan `completed` tersebar 12 bulan terakhir untuk grafik |
| Ulasan | ±6 ulasan pada pesanan selesai |

---

# Peta Halaman

- **Publik:** Beranda, Katalog, Detail Produk, *Login*, Registrasi.
- **Pengguna:** Keranjang, *Checkout*, Pembayaran, Pesanan Saya (daftar dan detail beserta invoice), Akun (profil, alamat, *wishlist*, ubah *password*, nonaktifkan, hapus), Notifikasi.
- **Admin:** Ganti *Password* (wajib saat *login* pertama), Dasbor, Produk (termasuk kategori), Pesanan (termasuk pembatalan, *refund*, dan percobaan pembayaran), Pengguna, Pengaturan (kurir, voucher, rekening, toko).

---

# Skenario Demo (Kriteria Selesai)

Aplikasi dianggap selesai bila skenario berikut dapat dijalankan tanpa galat dari `index.html` yang dibuka langsung:

1. Tamu membuka katalog, mencari produk, memfilter kategori dan harga, lalu membuka detail produk.
2. Tamu registrasi akun baru (nama otomatis kapital), lalu *login*.
3. Pengguna menambah produk ke keranjang, *checkout* dengan voucher, dan pesanan berstatus *Menunggu Pembayaran*.
4. Pengguna membayar lewat simulasi: **gagal** dulu (status tetap), lalu **berhasil** (status *Diproses*).
5. Admin *login* dengan akun bawaan, dipaksa mengganti *password*, lalu melihat dasbor.
6. Admin menandai pesanan *dikirim* dengan resi, mengubah kurir pada pesanan lain, dan memverifikasi satu transfer manual.
7. Pengguna mengajukan pembatalan; admin menolak satu pengajuan dan menyetujui yang lain (stok kembali, *refund* muncul).
8. Pengguna menekan *Pesanan diterima* dan memberi ulasan.
9. Pengguna menonaktifkan lalu mengaktifkan kembali akun, dan menghapus akun (ditolak bila masih ada pesanan aktif).
10. *Reset data demo* mengembalikan semua data ke kondisi awal.

---

# Asumsi dan Pertanyaan Terbuka

1. **Midtrans sungguhan tidak dipakai.** Integrasi Midtrans memerlukan server untuk menyimpan *server key* dan menerima *webhook*, yang tidak mungkin dilakukan aman dari HTML statis. Bila dosen menuntut Midtrans sandbox asli, diperlukan back-end kecil dan hosting.
2. **Data tersimpan di peramban** yang dipakai. Berpindah peramban atau menghapus data situs mengembalikan aplikasi ke data dummy awal. Gunakan satu peramban saat presentasi.
3. **Pembatalan pesanan belum dibayar** tetap perlu persetujuan admin, sesuai V1.0.0.
4. **Selisih ongkir setelah pembayaran** ditanggung toko (lihat *Aturan Bisnis*).
5. **NIK dan *username* terkunci** setelah registrasi; koreksi hanya lewat admin.
6. **Admin tunggal** pada rilis ini.
7. **Hosting opsional.** Bila dosen meminta tautan, folder dapat diunggah ke hosting statis gratis (mis. GitHub Pages atau Netlify) tanpa perubahan kode. Tidak wajib.
8. **Tarif kurir dan nilai awal** (batas bayar 24 jam, auto-selesai 7 hari) hanya contoh dan dapat diubah admin. Batas jam *sameday* dihapus agar demo dapat dilakukan kapan saja.
9. **Dompet digital dan aplikasi kurir** dari PRD sebelumnya tidak termasuk.

---

# Riwayat Revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 1.0.0 | — | Dokumen awal: dua peran, kebutuhan utama, dan *tech stack*. |
| 1.1.0 | 25 Okt 2026 | Menambah peran dan hak akses, kebutuhan fungsional per modul, aturan bisnis dan alur status, kebutuhan non-fungsional, arsitektur, ringkasan API, dan rancangan basis data. |
| 2.0.0 | 25 Nov 2026 | Memadukan `DESIGN.md` sebagai kebutuhan antarmuka (UI-01 sampai UI-21) dan menambah pembayaran Midtrans Snap. |
| 3.0.0 | 1 Des 2026 | Menyederhanakan menjadi situs statis HTML, CSS, dan JavaScript dengan data dummy dan `localStorage`. Menghapus back-end, basis data, email, dan Midtrans; menambah batasan platform (PLT), simulasi pembayaran (PAY), pemeriksaan otomatis, spesifikasi data dummy, dan skenario demo. UI-01, UI-03, UI-06, UI-10, UI-11, UI-14, UI-19 disesuaikan; kebutuhan desain lainnya tidak berubah. |
