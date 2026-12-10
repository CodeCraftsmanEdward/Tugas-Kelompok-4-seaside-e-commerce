# DESIGN.md — Technical Minimal UI (Terminal × Editorial)

Panduan desain untuk AI Agent. Ikuti aturan ini saat membuat atau mengubah UI.

**Gaya:** perpaduan tiga referensi.
- **A. Dark bento mono**: grid padat, angka besar, label monospace, sudut tajam.
- **B. Light corner-frame** (NeuraForge): hairline, penanda sudut, tag section, diagram node, hero monokrom.
- **C. Airy health-tech** (Health Lab): heading display tipis, tombol pill, widget data lembut, teks vertikal raksasa.

**Hasil:** *technical-editorial*. Terang atau gelap, tenang, banyak ruang kosong. Data dan label memakai monospace, heading memakai sans tipis, struktur ditandai garis tipis dan penanda sudut, kontrol berbentuk pill, visual hero monokrom.

## 1. Prinsip Inti

1. **Data adalah visual utama.** Angka besar, label kecil. Ilustrasi hanya satu per halaman (hero).
2. **Struktur = informasi.** Border, penanda sudut, dan tag section menandai batas konten, bukan hiasan.
3. **Monokrom + satu aksen.** Aksen biru slate hanya untuk elemen aktif, terpilih, atau penting.
4. **Bentuk mengikuti peran.** Sudut tajam untuk wadah, pill untuk kontrol, 12px untuk widget data kecil.
5. **Datar.** Tanpa shadow dan blur. Satu fade vertikal halus di latar hero adalah satu-satunya gradient.
6. **MVP dulu.** Buat komponen minimal yang berfungsi. Jangan menambah efek yang tidak diminta.

## 2. Design Tokens

Simpan sebagai CSS variables. Jangan menulis hex langsung di komponen. Tema terang adalah default; tema gelap lewat `data-theme="dark"` atau `prefers-color-scheme`.

```css
:root {
  /* Color — light (default) */
  --bg:        #F6F6F5; /* latar halaman */
  --bg-fade:   #ECEDED; /* ujung fade vertikal hero (opsional) */
  --surface:   #FFFFFF; /* kartu */
  --surface-2: #F0F0EF; /* hover, nested, tag */
  --line:      #DEDEDB; /* border & divider */
  --text:      #111113; /* teks utama, angka */
  --text-dim:  #6B6B70; /* label, meta, penanda sudut */
  --accent:    #536A98; /* biru slate: aktif, sorotan */
  --accent-fg: #FFFFFF;
  --accent-soft:#DCE2EE; /* isi chart, highlight lembut */
  --neutral:   #C9C9C4; /* bar non-aktif, kartu abu */
  --neutral-fg:#111113;
  --ink:       #111113; /* tombol primer (hitam) */
  --ink-fg:    #F6F6F5;

  /* Status (hanya jika dibutuhkan) */
  --ok: #4F8A5B; --warn: #A8822F; --err: #B5584C;

  /* Type */
  --font-display: "Geist", "Inter Tight", system-ui, sans-serif;
  --font-mono:    "Geist Mono", "JetBrains Mono", "Space Mono", ui-monospace, Menlo, monospace;
  --font-serif:   "Instrument Serif", "Newsreader", Georgia, serif; /* opsional, lihat 3 */
  --fs-xs: 11px;   /* label, meta, tag */
  --fs-sm: 13px;   /* body, tabel, nav */
  --fs-md: 16px;   /* judul kartu */
  --fs-xl: 48px;   /* angka metrik */
  --fs-2xl: 72px;  /* angka hero */
  --fs-h1: clamp(40px, 7vw, 88px); /* heading hero */
  --fs-h2: clamp(28px, 4vw, 48px); /* heading section */

  /* Space (kelipatan 4) */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px;
  --s-6: 24px; --s-8: 32px; --s-12: 48px; --s-24: 96px;

  /* Shape */
  --r-0: 0;          /* kartu bento, section, top bar */
  --r-widget: 12px;  /* widget data kecil di dalam kartu */
  --r-pill: 999px;   /* tombol, tag, segmented control */
  --border: 1px solid var(--line);
}

[data-theme="dark"] {
  --bg: #0E0E10;  --bg-fade: #151518;
  --surface: #19191C;  --surface-2: #232327;  --line: #2E2E33;
  --text: #F2F2EE;  --text-dim: #8A8A8F;
  --accent: #536A98;  --accent-fg: #F2F2EE;  --accent-soft: #2A3550;
  --neutral: #B9B8AE;  --neutral-fg: #0E0E10;
  --ink: #F2F2EE;  --ink-fg: #0E0E10;
  --ok: #6FA876; --warn: #C9A24A; --err: #C46A5E;
}
```

## 3. Tipografi

Dua keluarga dengan peran tegas. Jangan menambah keluarga lain.

| Peran | Font | Dipakai untuk |
|---|---|---|
| Display | `--font-display`, weight **300** | Heading hero dan section, judul kartu |
| Mono | `--font-mono`, weight 400–500 | Angka, label, tag, nav kecil, tabel, log, kode |
| Serif (opsional) | `--font-serif` | Satu frasa pada satu heading hero, maks 1× per halaman |

- Heading: weight tipis (300), `line-height: 1.05`, `letter-spacing: -0.02em`. Case kalimat atau Title Case. **Huruf kapital penuh hanya untuk satu statement hero** per halaman.
- Angka metrik: mono, `--fs-xl`/`--fs-2xl`, `font-variant-numeric: tabular-nums`.
- Label dan meta: mono, `--fs-xs`, `--text-dim`, kapital, `letter-spacing: 0.06em`, maks ~3 kata.
- Body: display font, `--fs-sm`/`--fs-md`, `line-height: 1.5`, lebar baris maks 72 karakter. Teks pendukung hero boleh `--text-dim`.
- Satuan atau penyebut (`/ 6H`, `/ 32`): mono, `--fs-sm`, `--text-dim`, rata kanan-bawah dari angka.
- Penekanan lewat warna (`--text` vs `--text-dim`) atau satu frasa serif. Jangan memakai bold atau italic acak.

## 4. Layout

### 4.1 Dasar
- Grid 12 kolom, `gap: var(--s-2)` untuk bento, `var(--s-6)` untuk landing.
- Konten maks `1200px`, rata tengah. Padding halaman `var(--s-6)` (mobile `var(--s-4)`).
- Teks rata kiri. Rata tengah hanya untuk heading section dan CTA penutup.
- Responsif: ≥1024px 12 kolom; 640–1023px 6 kolom; <640px 1 kolom.
- Top bar tinggi 48–56px, `border-bottom: var(--border)`: logo kiri, nav tengah (mono/sans kecil, item aktif digarisbawahi), aksi kanan (tombol pill atau profil).

### 4.2 Pola Dashboard (bento)
Kartu berbeda ukuran (1×1, 2×1, 1×2, 2×2) dalam satu grid padat. Header kartu di atas, nilai utama di bawah rata kiri. Maks satu kartu `accent` dan satu kartu `neutral` (CTA) per layar.

### 4.3 Pola Landing / Marketing
Urutan section: hero → fitur → data/produk → testimoni → logo strip → harga → CTA penutup.

```
┌ top bar ─────────────────────────────────────┐
│                                              │
│  Heading display tipis        [ hero art ]   │  hero: split 5/7
│  Sub teks, 2 baris            monokrom       │
│  (Primer pill) (Sekunder pill)               │
│                                              │
├──────────────────────────────────────────────┤
│              ( Tag section )                 │  section header
│              Heading tengah                  │  rata tengah
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐    │
│  │ kartu diagram / fitur (corner frame) │    │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘    │
└──────────────────────────────────────────────┘
```

- Jarak antar-section `var(--s-24)`; dalam section `var(--s-12)`.
- Hero: kolom teks di kiri, visual di kanan. Di mobile visual pindah ke bawah teks.
- Section header selalu: **tag pill** → heading (`--fs-h2`) → opsional satu kalimat pendukung.

## 5. Komponen

**Corner frame (penanda sudut)**
Pembungkus section atau kartu fitur. Empat sudut diberi garis L tipis; sisi lain tanpa border.

```css
.frame {
  --m: 12px; --c: var(--text-dim);
  background-color: var(--surface);
  background-repeat: no-repeat;
  background-image:
    linear-gradient(var(--c),var(--c)), linear-gradient(var(--c),var(--c)),
    linear-gradient(var(--c),var(--c)), linear-gradient(var(--c),var(--c)),
    linear-gradient(var(--c),var(--c)), linear-gradient(var(--c),var(--c)),
    linear-gradient(var(--c),var(--c)), linear-gradient(var(--c),var(--c));
  background-size: var(--m) 1px, 1px var(--m), var(--m) 1px, 1px var(--m),
                   var(--m) 1px, 1px var(--m), var(--m) 1px, 1px var(--m);
  background-position: 0 0, 0 0, 100% 0, 100% 0, 0 100%, 0 100%, 100% 100%, 100% 100%;
}
```
Pakai untuk section fitur dan testimoni. Kartu bento dashboard memakai `border: var(--border)` biasa.

**Kartu bento**
`background: var(--surface); border: var(--border); border-radius: var(--r-0); padding: var(--s-4);`
Varian: `accent` (sorotan), `neutral` (aksi/CTA).

**Kartu metrik**
Label (mono xs, dim) → angka (mono xl) → penyebut (mono sm, dim). Opsional: divider 1px + baris total.

**Widget data kecil** (gaya Health Lab)
`border: var(--border); border-radius: var(--r-widget); padding: var(--s-3);`
Isi: ikon garis 16px + label (xs, dim), nilai (mono, md–xl), status singkat (`excellent`, `/ 160`), sparkline atau bar mini. Disusun grid 2 kolom di dalam kartu induk.

**Tombol**
- Primer: pill, latar `--ink`, teks `--ink-fg`. Padding `10px 20px`.
- Sekunder: pill, border `--line`, teks `--text`, hover `--surface-2`.
- Aksen (dalam dashboard): latar `--accent`, teks `--accent-fg`.
- Mini-link `Go ↗`: pill kecil, border `--line`, mono xs.
- Ikon: kotak/lingkaran 32×32 berisi panah.
- Label berupa kata kerja jelas: `Mulai uji coba`, `Ekspor`.

**Tag section**
Pill kecil, `--surface-2`, border `--line`, mono xs, rata tengah di atas heading. Isi: nama section (`Fitur`, `Testimoni`, `Harga`).

**Progress bar / ring / bar chart**
- Bar: tinggi 4px, track `--line`, isi `--accent`. Tanpa animasi kecuali nilai berubah.
- Ring: stroke 3px, track `--line`, isi `--accent`, ujung `butt`.
- Bar chart: bar persegi `--neutral`; bar aktif `--accent`. Area/isi lembut memakai `--accent-soft`. Tanpa grid line tebal; label nilai kecil di atas bar aktif.

**Segmented control**
Pill, teks `--text-dim`; aktif: latar `--accent`/`--ink` dan teks kontras. Contoh: `7D 30D 3M 12M`.

**Diagram alur (node)**
Kartu `--surface` kecil dengan ikon di tengah, dihubungkan garis 1px `--line` bersudut siku atau kurva halus. Satu node pusat (logo produk) lebih besar. Label di bawah node: judul (sm), deskripsi (xs, dim).

**Testimoni**
Tiga kartu sejajar (`--surface`, border, radius 0): bintang (mono, `★`), kutipan (md), baris penulis di bawah (avatar grayscale 32px + `Nama, Peran` mono xs). Avatar selalu grayscale.

**Logo strip**
Satu baris logo klien, grayscale, opacity 0.7, jarak merata. Wajib ada `alt` yang bermakna.

**Input**
Latar `--bg`, border `--line`, fokus: border `--accent` + outline 1px `--accent` offset 2px. Placeholder `--text-dim`. Field pencarian boleh berbentuk pill dengan ikon di kiri.

**Tabel / log**
Mono, baris dipisah `border-bottom: var(--border)`, header `--text-dim`, angka rata kanan, hover `--surface-2`.

**Output Agent (terminal-style)**
Blok log: prefiks status (`>`, `✓`, `!`, `✗`), timestamp `--text-dim`, isi `--text`. Tool call berupa kartu `--surface` dengan border, bisa dilipat.

**Teks vertikal raksasa (dekoratif)**
Wordmark besar di tepi halaman, **maks satu pasang** per halaman.
```css
.edge-word { writing-mode: vertical-rl; font: 300 clamp(64px,10vw,160px)/1 var(--font-display); color: var(--text); }
```
Wajib `aria-hidden="true"`, disembunyikan di <1024px, tidak boleh menimpa konten.

**Visual hero**
- Satu objek monokrom (hitam-putih atau abu): render 3D, patung abstrak, atau ilustrasi tinta. Tanpa warna selain aksen yang sangat tipis.
- Jika tidak ada aset: SVG sederhana berupa elips konsentris atau garis geometris dengan stroke 1px `--text-dim`.
- Jangan memakai stock photo berwarna atau gradient dekoratif.

## 6. Motion

- Hanya sebagai respons terhadap aksi pengguna (buka/tutup, ganti tab, nilai berubah): 120–180ms, `ease-out`.
- Pengecualian: satu animasi halus pada visual hero saat dimuat (rotasi lambat atau fade-in).
- Tidak ada animasi masuk per section, parallax, atau efek hover berlebihan.
- Kursor berkedip `▌` hanya pada input aktif atau saat agent streaming.
- Hormati `prefers-reduced-motion`: matikan semua transisi dan animasi.

## 7. Konten & Salinan

- Bahasa mengikuti pengguna (default Indonesia). Kalimat pendek, kata kerja aktif, tanpa jargon pemasaran.
- Headline menyebut manfaat konkret. Contoh: `Otomatiskan alur kerja lebih cepat`, bukan `Revolusi masa depan`.
- Penamaan sesuai istilah pengguna, bukan istilah sistem internal.
- Error: sebutkan apa yang salah dan cara memperbaikinya. Contoh: `Gagal terhubung ke API. Periksa kunci API di Pengaturan.`
- Keadaan kosong: arahkan ke aksi berikutnya. Contoh: `Belum ada data. Impor CSV untuk memulai.`
- Format angka konsisten (locale `id-ID`), satuan selalu ditampilkan.

## 8. Aksesibilitas

- Kontras teks ≥ 4.5:1 di kedua tema. `--text-dim` hanya untuk teks pendukung non-kritis.
- Fokus keyboard selalu terlihat; semua kontrol dapat dijangkau dengan Tab.
- Status tidak boleh dibedakan hanya dengan warna; sertakan ikon atau teks.
- Target sentuh minimum 40×40px di mobile.
- Elemen dekoratif (teks vertikal, penanda sudut, visual hero) disembunyikan dari screen reader.

## 9. Larangan

- `box-shadow`, `backdrop-filter`, blur, dan gradient dekoratif (kecuali fade latar hero).
- Radius selain tiga token (`--r-0`, `--r-widget`, `--r-pill`). Jangan memakai satu radius untuk semua elemen.
- Lebih dari dua keluarga font, atau lebih dari satu frasa serif per halaman.
- Lebih dari satu kartu `accent` per layar.
- Warna di luar token. Tidak ada ikon atau avatar berwarna-warni; ikon garis 1.5px `currentColor`.
- Emoji, ilustrasi kartun, dan stock photo di area data.
- Lebih dari satu pasang teks vertikal raksasa per halaman.
- Menambah komponen atau efek di luar permintaan.

## 10. Checklist Sebelum Selesai

- [ ] Semua warna, ukuran, dan spasi memakai token; tema terang dan gelap sama-sama diuji.
- [ ] Hanya satu aksen yang menonjol per layar.
- [ ] Heading memakai weight 300; angka dan label memakai mono dengan `tabular-nums`.
- [ ] Radius mengikuti peran: tajam (wadah), 12px (widget), pill (kontrol).
- [ ] Section landing punya tag pill + heading; section fitur dan testimoni memakai corner frame.
- [ ] Visual hero monokrom dan hanya satu.
- [ ] Tampilan benar di 375px, 768px, dan 1280px.
- [ ] Fokus keyboard terlihat, kontras lolos, `prefers-reduced-motion` dihormati.
