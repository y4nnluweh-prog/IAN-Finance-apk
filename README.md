<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="115" />
  <h1>IAN Finance</h1>
  <p>Personal Finance Management Application • <em>Playful Soft Neo-Brutalism</em></p>

  <p>
    Aplikasi pencatatan dan pengelolaan keuangan pribadi berbasis digital.<br />
    IAN Finance membantu pengguna mencatat transaksi, mengelola pemasukan dan pengeluaran,<br />
    memantau kondisi keuangan, serta mendapatkan analisis keuangan dengan bantuan AI.
  </p>
</div>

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

*(Catatan: Tampilan berikut merupakan representasi antarmuka IAN Finance yang memperlihatkan desain dashboard serta beberapa komponen utama aplikasi.)*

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

- Warna pastel yang colorful.
- Border tebal dan tegas.
- Hard offset shadow.
- Rounded corners.
- Tampilan modern dan responsif.
- Navigasi sederhana dan intuitif.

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
| `fullscreen-demo/` | Folder untuk versi demo mode layar penuh (*fullscreen*)[span_1](start_span)[span_1](end_span) |
| `fullscreen-demo/index.html` | Halaman utama demo mode layar penuh[span_2](start_span)[span_2](end_span) |
| `README.md` | Dokumentasi proyek[span_3](start_span)[span_3](end_span) |
| `ai.js` | Logika interaksi dengan layanan AI[span_4](start_span)[span_4](end_span) |
| `app.js` | Logika utama aplikasi dan antarmuka[span_5](start_span)[span_5](end_span) |
| `db.js` | Pengelolaan penyimpanan data lokal (IndexedDB)[span_6](start_span)[span_6](end_span) |
| `demo.html` | Halaman pratinjau interaktif Live Demo (tampilan iPhone)[span_7](start_span)[span_7](end_span) |
| `fullscreen-demo.html` | Halaman pratinjau demo layar penuh[span_8](start_span)[span_8](end_span) |
| `icon-192.png` | Ikon aplikasi ukuran 192×192 piksel untuk PWA[span_9](start_span)[span_9](end_span) |
| `icon-512.png` | Ikon aplikasi ukuran 512×512 piksel untuk PWA[span_10](start_span)[span_10](end_span) |
| `index.html` | Halaman utama dan struktur dasar aplikasi[span_11](start_span)[span_11](end_span) |
| `logo.webp` | Aset logo aplikasi[span_12](start_span)[span_12](end_span) |
| `manifest.json` | Konfigurasi Web App Manifest (PWA)[span_13](start_span)[span_13](end_span) |
| `security.js` | Sistem keamanan PIN dan proteksi akses[span_14](start_span)[span_14](end_span) |
| `style.css` | Stylesheet tampilan dan tema aplikasi[span_15](start_span)[span_15](end_span) |
| `sw.js` | Service Worker untuk caching dan PWA[span_16](start_span)[span_16](end_span) |
| `utils.js` | Fungsi utilitas pendukung[span_17](start_span)[span_17](end_span) |
| `worker.js` | Script Cloudflare Worker sebagai perantara permintaan AI[span_18](start_span)[span_18](end_span) |

---

## Menjalankan Aplikasi

Proyek ini adalah aplikasi web statis tanpa `package.json` atau script `npm`. Jalankan secara lokal dengan langkah berikut:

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
    <img src="https://img.shields.io/badge/DOWNLOAD_APP-STANDALONE_PWA-111111?style=for-the-badge&logo=pwa&logoColor=B8F2E6" alt="Download Standalone App" />
  </a>
</p>

1. Klik tombol **DOWNLOAD APP** di atas melalui browser pendukung PWA (disarankan Chrome di Android).
2. Saat notifikasi **"Instal aplikasi"** muncul, tekan **Instal**.
3. Aplikasi akan otomatis diunduh dan terpasang di layar utama perangkatmu dalam mode *standalone*.

> **Catatan AI (Asisten Keuangan & Scan Struk):**  
> Fitur AI jarak jauh dan Scan Struk menggunakan **Cloudflare Workers** (`https://ian-finance-apk.y4nnluweh.workers.dev`) sebagai perantara ke **Google Gemini API** (API Key disimpan sebagai *secret* di backend). Jika endpoint AI belum dikonfigurasi atau tidak merespons, aplikasi tetap berjalan normal dengan penyimpanan lokal (**IndexedDB**) dan analisis lokal tanpa mengganggu data pengguna.

---

<div align="center">
  <h3>IAN Tech</h3>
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
  <p>Made with ❤️ by <strong>@y4nnluweh-prog</strong></p>
</div>
