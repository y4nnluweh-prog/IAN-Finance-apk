<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="115" />
  <h1>IAN Finance</h1>
  <p>Personal Finance Management Application • <em>Playful Soft Neo-Brutalism</em></p>

  <p>
    Aplikasi pencatatan dan pengelolaan keuangan pribadi berbasis digital.<br />
    IAN Finance membantu pengguna mencatat transaksi, mengelola pemasukan dan pengeluaran,<br />
    memantau kondisi keuangan, serta mendapatkan analisis keuangan dengan bantuan AI.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Web_/_PWA-111111?style=flat-square" alt="Platform Web/PWA" />
    <img src="https://img.shields.io/badge/Storage-IndexedDB-111111?style=flat-square" alt="Storage IndexedDB" />
    <img src="https://img.shields.io/badge/AI-Gemini_API-111111?style=flat-square" alt="AI Gemini API" />
    <img src="https://img.shields.io/badge/Bahasa-Indonesia-111111?style=flat-square" alt="Bahasa Indonesia" />
  </p>
</div>

---

## Daftar Isi

- [Live Preview](#live-preview)
- [Fitur Utama](#fitur-utama)
- [Design System](#design-system)
- [Teknologi](#teknologi)
- [Struktur Proyek](#struktur-proyek)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Konfigurasi AI (Google Gemini API Key & Cloudflare Workers)](#konfigurasi-ai-google-gemini-api-key--cloudflare-workers)
- [Keamanan](#keamanan)
- [Platform](#platform)
- [Panduan Penggunaan Singkat](#panduan-penggunaan-singkat)
- [Troubleshooting (FAQ)](#troubleshooting-faq)
- [Pengembangan Selanjutnya](#pengembangan-selanjutnya)
- [Unduh Aplikasi (Standalone / PWA)](#unduh-aplikasi-standalone--pwa)
- [Kontribusi](#kontribusi)
- [Developer](#developer)

---

## Live Preview

<p>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html">
    <img src="https://img.shields.io/badge/LIVE_DEMO-DEMO.HTML-111111?style=for-the-badge&logo=googlechrome&logoColor=FFB3C6" alt="Live Demo" />
  </a>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/">
    <img src="https://img.shields.io/badge/OPEN_APP-PWA-111111?style=for-the-badge&logo=pwa&logoColor=B8F2E6" alt="Open App" />
  </a>
</p>

> Nikmati pengalaman menggunakan IAN Finance melalui tampilan demo yang praktis dan mudah dijelajahi.

*(Catatan: Tampilan demo bersifat read-only dengan data contoh sehingga aman dijelajahi tanpa perlu membuat akun atau memasukkan PIN.)*

---

## Fitur Utama

- 📊 **Dashboard Keuangan** — Ringkasan kondisi keuangan dalam satu tampilan.
- 💵 **Manajemen Transaksi** — Mencatat pemasukan dan pengeluaran.
- 📈 **Statistik Keuangan** — Memantau arus kas dan perkembangan keuangan.
- 💰 **Manajemen Tabungan** — Mengelola target dan total tabungan.
- 🧾 **Scan Struk** — Membantu proses pencatatan transaksi dari struk.
- 🤖 **AI Finance Assistant** — Bantuan AI untuk analisis dan wawasan keuangan.
- 📄 **Laporan PDF** — Menghasilkan laporan keuangan.
- 🔔 **Pengingat Cicilan** — Membantu memantau jadwal pembayaran.
- 🚗 **Pengingat Servis Kendaraan** — Mencatat dan memantau jadwal perawatan kendaraan.
- 🔐 **Keamanan PIN** — Lapisan keamanan tambahan untuk aplikasi.
- 📱 **Progressive Web App (PWA)** — Mendukung pengalaman penggunaan seperti aplikasi.
- ⬇️ **Unduh Aplikasi** — Memungkinkan pengguna mengunduh dan memasang aplikasi langsung di perangkat.

---

## Design System

**Playful Soft Neo-Brutalism + Kawaii UI**

| Karakteristik | Keterangan |
| :--- | :--- |
| **Warna** | Warna pastel yang colorful dan ramah di mata |
| **Border** | Border tebal dan tegas khas Neo-Brutalism |
| **Bayangan** | Hard offset shadow untuk kedalaman visual |
| **Sudut** | Rounded corners yang lembut dan modern |
| **Tata Letak** | Responsif untuk layar smartphone, tablet, dan desktop |
| **Navigasi** | Sederhana, jelas, dan intuitif |

---

## Teknologi

| Teknologi | Kegunaan |
| :--- | :--- |
| HTML5 | Struktur aplikasi |
| CSS3 | Tampilan dan desain |
| JavaScript | Logika dan interaksi |
| IndexedDB | Penyimpanan data lokal |
| Service Worker | Dukungan PWA dan caching |
| Cloudflare Workers | Perantara layanan AI |
| Google Gemini API | Pemrosesan AI |

---

## Struktur Proyek

```text
IAN-Finance-apk/
├── fullscreen-demo/
│   └── index.html
├── README.md
├── ai.js
├── app.js
├── db.js
├── demo.html
├── fullscreen-demo.html
├── icon-192.png
├── icon-512.png
├── index.html
├── logo.webp
├── manifest.json
├── security.js
├── style.css
├── sw.js
├── utils.js
└── worker.js
```

| File / Folder | Fungsi |
| :--- | :--- |
| `fullscreen-demo/` | Folder untuk versi demo mode layar penuh (*fullscreen*) |
| `fullscreen-demo/index.html` | Halaman utama demo mode layar penuh |
| `README.md` | Dokumentasi proyek |
| `ai.js` | Logika interaksi dengan layanan AI |
| `app.js` | Logika utama aplikasi dan antarmuka |
| `db.js` | Pengelolaan penyimpanan data lokal (IndexedDB) |
| `demo.html` | Halaman pratinjau interaktif Live Demo (tampilan iPhone) |
| `fullscreen-demo.html` | Halaman pratinjau demo layar penuh |
| `icon-192.png` | Ikon aplikasi ukuran 192×192 piksel untuk PWA |
| `icon-512.png` | Ikon aplikasi ukuran 512×512 piksel untuk PWA |
| `index.html` | Halaman utama dan struktur dasar aplikasi |
| `logo.webp` | Aset logo aplikasi |
| `manifest.json` | Konfigurasi Web App Manifest (PWA) |
| `security.js` | Sistem keamanan PIN dan proteksi akses |
| `style.css` | Stylesheet tampilan dan tema aplikasi |
| `sw.js` | Service Worker untuk caching dan PWA |
| `utils.js` | Fungsi utilitas pendukung |
| `worker.js` | Script Cloudflare Worker sebagai perantara permintaan AI |

---

## Menjalankan Aplikasi

Proyek ini adalah aplikasi web statis tanpa `package.json` atau script `npm`. Pastikan **Python 3** sudah terpasang di perangkat kamu, lalu jalankan langkah berikut:

**1. Clone repository**

```bash
git clone [https://github.com/y4nnluweh-prog/IAN-Finance-apk.git](https://github.com/y4nnluweh-prog/IAN-Finance-apk.git)
```

**2. Masuk ke direktori proyek**

```bash
cd IAN-Finance-apk
```

**3. Jalankan local server menggunakan Python**

```bash
python -m http.server 8000
```

**4. Buka aplikasi melalui browser**

```text
http://localhost:8000
```

> **Catatan:**
> - Service Worker dan fitur PWA membutuhkan lingkungan yang mendukung **HTTPS** atau `localhost`.
> - Static server lokal hanya menjalankan antarmuka dan penyimpanan lokal (IndexedDB). Fitur AI memerlukan konfigurasi backend **Cloudflare Workers** dan **Google Gemini API Key** agar dapat berfungsi penuh.

---

## Konfigurasi AI (Google Gemini API Key & Cloudflare Workers)

Agar fitur **AI Finance Assistant** dan **Scan Struk** dapat berjalan aman tanpa mengekspos API Key di kode frontend, gunakan **Cloudflare Workers** sebagai *backend proxy* menuju **Google Gemini API**.

### Tahap 1 — Membuat Google Gemini API Key

1. Buka [Google AI Studio](https://aistudio.google.com/).
2. Login menggunakan akun Google kamu.
3. Klik menu **Get API key** pada panel sebelah kiri (atau pojok kanan atas).
4. Klik tombol **Create API key**.
5. Pilih project Google Cloud yang sudah ada, atau pilih **Create API key in new project** jika belum punya.
6. Setelah kunci dibuat, klik **Copy** untuk menyalin API Key tersebut.
7. Simpan API Key di tempat yang aman.

Contoh format API Key (**jangan pernah dibagikan atau di-commit ke GitHub publik**):

```text
AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Tahap 2 — Membuat & Deploy Cloudflare Worker

1. Daftar atau login ke [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Pada menu samping, pilih **Workers & Pages**.
3. Klik **Create** → pilih tab **Workers** → klik **Create Worker**.
4. Beri nama Worker bebas sesuai keinginanmu, misalnya:

```text
my-ai-proxy
```

5. Klik **Deploy** untuk membuat Worker kosong terlebih dahulu.
6. Setelah berhasil, klik **Edit code**.
7. Hapus seluruh kode bawaan di editor, lalu salin dan tempel seluruh isi file `worker.js` dari repository ini.
8. Klik tombol **Deploy** di pojok kanan atas untuk menyimpan kode proxy.

### Tahap 3 — Menyimpan API Key sebagai Secret (Wajib)

Agar API Key tidak terbaca oleh siapa pun di kode program:

1. Kembali ke halaman pengaturan Worker kamu.
2. Buka tab **Settings** → pilih bagian **Variables and Secrets**.
3. Klik tombol **Add**.
4. Pilih tipe **Secret** (bukan Plaintext/Text biasa).
5. Isi data berikut:
   - **Variable name:** `GEMINI_API_KEY`
   - **Value:** *(tempel API Key asli kamu dari Google AI Studio)*
6. Klik **Deploy** / **Save** untuk menerapkan secret tersebut.

### Tahap 4 — Menyalin URL Worker & Menghubungkan ke Aplikasi

1. Kembali ke halaman **Overview** Worker kamu di Cloudflare.
2. Salin URL Worker yang muncul pada bagian domain (akhiran `.workers.dev`).

Contoh format URL Worker:

```text
[https://my-ai-proxy.nama-akun.workers.dev](https://my-ai-proxy.nama-akun.workers.dev)
```

3. Buka aplikasi **IAN Finance** → masuk ke menu **Pengaturan / Profil**.
4. Tempel URL Worker tersebut pada kolom **Endpoint / Backend AI URL**.
5. Simpan pengaturan, lalu uji fitur **AI Finance Assistant** atau **Scan Struk**.

> **Catatan:** Jika URL Worker belum diisi, salah ketik, atau kuota API Key sedang habis, aplikasi tetap berjalan normal dengan penyimpanan lokal (**IndexedDB**) dan analisis lokal tanpa menghapus data pengguna.

---

## Keamanan

- **Sistem keamanan PIN** sebagai proteksi akses aplikasi.
- **Penyimpanan data lokal menggunakan IndexedDB** sehingga data tetap tersimpan di perangkat pengguna.
- **Pembatasan percobaan PIN** untuk mencegah tebakan berulang.
- **Cloudflare Worker** sebagai perantara permintaan ke layanan AI.

> **Peringatan:** Jangan menyimpan API Key secara langsung di kode frontend atau repository publik.

---

## Platform

IAN Finance adalah aplikasi web/PWA responsif yang dapat diakses melalui:

- Android
- Smartphone
- Tablet
- Desktop
- Web Browser

---

## Panduan Penggunaan Singkat

1. **Akses Aplikasi:** Buka [IAN Finance](https://y4nnluweh-prog.github.io/IAN-Finance-apk/) atau coba [Live Demo](https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html).
2. **Keamanan PIN:** Pada mode normal, masukkan/atur PIN untuk melindungi akses ke data keuanganmu.
3. **Catat Transaksi:** Tambahkan pemasukan dan pengeluaran secara manual atau gunakan fitur **Scan Struk**.
4. **Pantau & Analisis:** Lihat ringkasan di **Dashboard Keuangan**, cek arus kas di **Statistik**, dan gunakan **AI Finance Assistant** untuk wawasan keuangan.
5. **Tabungan & Pengingat:** Atur target tabungan serta jadwal **Pengingat Cicilan** dan **Servis Kendaraan**.
6. **Laporan:** Ekspor ringkasan keuangan ke format **PDF** saat dibutuhkan.

---

## Troubleshooting (FAQ)

| Kendala | Solusi |
| :--- | :--- |
| **Layar PIN muncul terus saat membuka Demo** | Pastikan kamu membuka URL demo (`demo.html` atau `fullscreen-demo/`), bukan URL aplikasi utama. |
| **Tombol Instal PWA tidak muncul** | Pastikan menggunakan browser yang mendukung PWA (seperti Google Chrome) melalui **HTTPS** atau `localhost`. |
| **AI Assistant hanya menampilkan analisis lokal** | Periksa kembali URL Cloudflare Worker pada menu Pengaturan/Profil, pastikan secret `GEMINI_API_KEY` sudah disimpan, dan kuota API Key masih tersedia. |
| **Data tidak tersinkron antarperangkat** | Saat ini data disimpan secara lokal di **IndexedDB** masing-masing perangkat. Fitur sinkronisasi cloud otomatis masih masuk dalam roadmap pengembangan. |

---

## Pengembangan Selanjutnya

- [ ] Login menggunakan Google.
- [ ] Sinkronisasi data otomatis antarperangkat.
- [ ] Backup dan restore data manual.
- [ ] Peningkatan analisis keuangan berbasis AI.
- [ ] Penyempurnaan pengalaman pengguna dan performa aplikasi.

---

## Unduh Aplikasi (Standalone / PWA)

Klik tombol di bawah untuk membuka halaman pemasangan otomatis **IAN Finance** dalam mode *standalone*:

<p>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/?install=1">
    <img src="https://img.shields.io/badge/⬇_INSTALL_APLIKASI_•_MODE_STANDALONE-111111?style=for-the-badge" alt="Install Aplikasi Mode Standalone" />
  </a>
</p>

1. Klik tombol **INSTALL APLIKASI • MODE STANDALONE** di atas melalui browser pendukung PWA (disarankan Chrome di Android).
2. Saat notifikasi **"Instal aplikasi"** muncul, tekan **Instal**.
3. Aplikasi akan otomatis diunduh dan terpasang di layar utama perangkatmu dalam mode *standalone*.

---

## Kontribusi

Saran, laporan bug, dan ide fitur baru sangat terbuka. Kamu bisa membuat **Issue** baru di repository ini atau menghubungi developer melalui tautan kontak di bawah.

---

## Developer

<div align="center">
  <h3>
    <img src="https://imagetourl.cloud/e1j7pz7cmd5y.png" alt="IAN Tech Logo" width="56" align="absmiddle" />
    &nbsp;IAN Tech
  </h3>
  <p>
    Developed by <a href="https://github.com/y4nnluweh-prog"><strong>@y4nnluweh-prog</strong></a><br />
    GitHub Repository: <a href="https://github.com/y4nnluweh-prog/IAN-Finance-apk">https://github.com/y4nnluweh-prog/IAN-Finance-apk</a>
  </p>
  <p>
    <a href="https://github.com/y4nnluweh-prog"><img src="https://img.shields.io/badge/GitHub-111111?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    <a href="https://www.instagram.com/ynnn_rd?bqrl=MXdtZDA4bjJtdGE0eQ=="><img src="https://img.shields.io/badge/Instagram-111111?style=flat-square&logo=instagram&logoColor=FFB3C6" alt="Instagram" /></a>
    <a href="https://www.tiktok.com/@ianabcdee?_r=1&_t=ZS-9CRJbO4FwZU"><img src="https://img.shields.io/badge/TikTok-111111?style=flat-square&logo=tiktok&logoColor=BDE0FE" alt="TikTok" /></a>
    <a href="https://wa.me/6285143758907"><img src="https://img.shields.io/badge/WhatsApp-111111?style=flat-square&logo=whatsapp&logoColor=B8F2E6" alt="WhatsApp" /></a>
    <a href="mailto:ianabcd05@gmail.com"><img src="https://img.shields.io/badge/Email-111111?style=flat-square&logo=gmail&logoColor=FFE699" alt="Email" /></a>
  </p>
  <p>Made with ❤️ by <strong>@IAN Tech</strong></p>
</div>
