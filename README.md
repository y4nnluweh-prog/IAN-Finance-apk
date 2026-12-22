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

## Konfigurasi AI (Gemini API Key & Cloudflare Workers)

Agar fitur **AI Finance Assistant** dan **Scan Struk** dapat berjalan aman tanpa mengekspos API Key di kode frontend, gunakan **Cloudflare Workers** sebagai perantara (*backend proxy*) ke **Google Gemini API**.

### 1. Membuat Google Gemini API Key

1. Buka [Google AI Studio](https://aistudio.google.com/).
2. Login menggunakan akun Google kamu.
3. Pilih menu **Get API key** di panel samping.
4. Klik **Create API key**, lalu pilih proyek yang diinginkan.
5. Salin API Key yang dihasilkan.

Contoh format API Key (**jangan bagikan atau commit ke repository publik**):

```text
AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### 2. Deploy Perantara Cloudflare Worker

1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Buka menu **Workers & Pages** → **Create** → **Create Worker**.
3. Beri nama Worker (misalnya `ian-finance-ai-proxy`), lalu klik **Deploy**.
4. Klik **Edit code**, ganti isinya dengan kode dari file `worker.js` pada repository ini, lalu klik **Deploy**.
5. Buka tab **Settings** → **Variables and Secrets** → tambahkan **Secret** baru:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(tempel API Key asli kamu dari Google AI Studio)*
6. Simpan perubahan, lalu salin URL Worker milikmu.

Contoh format URL Worker (proxy backend):

```text
[https://your-worker-name.your-subdomain.workers.dev](https://your-worker-name.your-subdomain.workers.dev)
```

### 3. Hubungkan ke IAN Finance

Masukkan URL Worker milikmu pada pengaturan backend AI di aplikasi. Jika URL Worker belum dikonfigurasi atau tidak merespons, aplikasi tetap dapat digunakan secara normal dengan penyimpanan lokal (**IndexedDB**) dan analisis lokal.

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
    <img src="https://img.shields.io/badge/⬇_INSTALL_APLIKASI_•_MODE_STANDALONE-111111?style=for-the-badge" alt="Install Aplikasi Mode Standalone" />
  </a>
</p>

1. Klik tombol **INSTALL APLIKASI • MODE STANDALONE** di atas melalui browser pendukung PWA (disarankan Chrome di Android).
2. Saat notifikasi **"Instal aplikasi"** muncul, tekan **Instal**.
3. Aplikasi akan otomatis diunduh dan terpasang di layar utama perangkatmu dalam mode *standalone*.

---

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
