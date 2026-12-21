<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="120" />
  <h1>IAN Finance</h1>
  <p><strong>Personal Finance Management Application</strong></p>
  <p>
    Aplikasi pencatatan dan pengelolaan keuangan pribadi berbasis web.<br />
    Membantu pengguna mencatat transaksi, mengelola pemasukan dan pengeluaran, memantau kondisi keuangan, serta mendapatkan analisis keuangan dengan bantuan AI.
  </p>
  <p><em>Built with Playful Soft Neo-Brutalism UI and colorful pastel design.</em></p>
</div>

---

## Fitur Utama

- **Dashboard Keuangan** — Ringkasan kondisi keuangan dalam satu tampilan.
- **Manajemen Transaksi** — Mencatat pemasukan dan pengeluaran.
- **Statistik Keuangan** — Memantau arus kas dan perkembangan keuangan.
- **Manajemen Tabungan** — Mengelola target dan total tabungan.
- **Scan Struk** — Membantu proses pencatatan transaksi dari struk.
- **AI Finance Assistant** — Bantuan AI untuk analisis dan wawasan keuangan.
- **Laporan PDF** — Menghasilkan laporan keuangan.
- **Pengingat Cicilan** — Membantu memantau jadwal pembayaran.
- **Pengingat Servis Kendaraan** — Mencatat dan memantau jadwal perawatan kendaraan.
- **Keamanan PIN** — Lapisan keamanan tambahan untuk aplikasi.
- **Progressive Web App (PWA)** — Mendukung pengalaman penggunaan seperti aplikasi di browser.

## Design System

IAN Finance mengusung konsep **Playful Soft Neo-Brutalism + Kawaii UI** dengan karakteristik:

- Warna pastel yang colorful.
- Border tebal dan tegas.
- Hard offset shadow.
- Rounded corners.
- Tampilan modern dan responsif.
- Navigasi sederhana dan intuitif.

## Teknologi

| Technology | Purpose |
| :--- | :--- |
| HTML5 | Struktur aplikasi |
| CSS3 | Tampilan dan desain |
| JavaScript | Logika dan interaksi |
| IndexedDB | Penyimpanan data lokal |
| Service Worker | Dukungan PWA dan caching |
| Cloudflare Workers | Perantara layanan AI |
| Google Gemini API | Pemrosesan AI |

## Struktur Proyek

Berdasarkan file yang tersedia pada repository `IAN-Finance-apk`:

```text
IAN-Finance-apk/
├── ai.js
├── app.js
├── db.js
├── index.html
├── logo.webp
├── manifest.json
├── security.js
├── style.css
├── sw.js
├── utils.js
├── worker.js
└── README.md
```

| File | Deskripsi |
| :--- | :--- |
| `ai.js` | Integrasi dan logika interaksi dengan layanan AI |
| `app.js` | Logika utama aplikasi dan interaksi antarmuka |
| `db.js` | Pengelolaan penyimpanan data lokal menggunakan IndexedDB |
| `index.html` | Halaman utama dan struktur dasar aplikasi |
| `logo.webp` | Aset gambar logo aplikasi |
| `manifest.json` | Konfigurasi web app manifest untuk dukungan PWA |
| `security.js` | Logika keamanan aplikasi (PIN dan proteksi akses) |
| `style.css` | Stylesheet tampilan dan tema antarmuka |
| `sw.js` | Service Worker untuk caching dan dukungan PWA |
| `utils.js` | Fungsi utilitas pendukung aplikasi |
| `worker.js` | Script Cloudflare Worker sebagai perantara permintaan AI |
| `README.md` | Dokumentasi proyek |

## Menjalankan Aplikasi

Proyek ini merupakan aplikasi web statis (HTML, CSS, dan JavaScript) tanpa `package.json` atau script `npm`. Jalankan secara lokal menggunakan langkah-langkah berikut:

1. Clone repository

```bash
git clone [https://github.com/y4nnluweh-prog/IAN-Finance-apk.git](https://github.com/y4nnluweh-prog/IAN-Finance-apk.git)
```

2. Masuk ke direktori proyek

```bash
cd IAN-Finance-apk
```

3. Jalankan local server menggunakan Python

```bash
python -m http.server 8000
```

4. Akses aplikasi melalui browser

```text
http://localhost:8000
```

> **Catatan:**
> - Service Worker dan fitur PWA membutuhkan lingkungan yang mendukung **HTTPS** atau `localhost`.
> - Static server lokal hanya menjalankan antarmuka dan penyimpanan lokal (IndexedDB). Fitur **AI Finance Assistant** memerlukan konfigurasi endpoint **Cloudflare Workers** dan **Google Gemini API Key** di sisi backend agar dapat berfungsi penuh.

## Keamanan

IAN Finance menerapkan beberapa langkah untuk menjaga keamanan dan privasi data pengguna:

- **Sistem keamanan PIN** sebagai proteksi akses aplikasi.
- **Penyimpanan data lokal menggunakan IndexedDB** sehingga data berada di perangkat pengguna.
- **Pembatasan percobaan PIN** untuk mencegah tebakan berulang.
- **Cloudflare Worker** sebagai perantara permintaan ke layanan AI.

> **Peringatan:** Jangan menyimpan API Key secara langsung di kode frontend atau di dalam repository publik. Simpan API Key sebagai *secret/environment variable* pada sisi server atau Cloudflare Workers.

## Platform

IAN Finance dirancang sebagai aplikasi web/PWA yang responsif dan dapat diakses melalui:

- Android
- Smartphone
- Tablet
- Desktop
- Web Browser

## Pengembangan Selanjutnya

Berikut daftar fitur dan peningkatan yang masih dalam tahap rencana (*roadmap*):

- [ ] Login menggunakan Google.
- [ ] Sinkronisasi data otomatis antarperangkat.
- [ ] Backup dan restore data manual.
- [ ] Peningkatan analisis keuangan berbasis AI.
- [ ] Penyempurnaan pengalaman pengguna dan performa aplikasi.

---

<div align="center">
  <p><strong>IAN Finance</strong></p>
  <p>
    Developed by <a href="https://github.com/y4nnluweh-prog">@y4nnluweh-prog</a><br />
    <a href="https://github.com/y4nnluweh-prog/IAN-Finance-apk">GitHub Repository</a>
  </p>
  <p>Made with ❤️ for better financial management.</p>
</div>
