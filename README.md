<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="120" />
  <h1>IAN Finance</h1>
  <p><strong>Personal Finance Management Application</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Theme-Amethyst_Cloud_Night-9B72CF?style=for-the-badge&labelColor=1A1423" alt="Theme" />
    <img src="https://img.shields.io/badge/PWA-Enabled-C8B6FF?style=for-the-badge&labelColor=1A1423" alt="PWA" />
    <img src="https://img.shields.io/badge/AI-Gemini_API-B8C0FF?style=for-the-badge&labelColor=1A1423" alt="AI" />
  </p>

  <p>
    Aplikasi pencatatan dan pengelolaan keuangan pribadi berbasis digital.<br />
    IAN Finance membantu pengguna mencatat transaksi, mengelola pemasukan dan pengeluaran,<br />
    memantau kondisi keuangan, serta mendapatkan analisis keuangan dengan bantuan AI.
  </p>

  <p><em>Built with Playful Soft Neo-Brutalism UI and colorful pastel design.</em></p>

  <br />

  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html">
    <img src="https://img.shields.io/badge/Live_Demo-Interactive_iPhone-9B72CF?style=for-the-badge&logo=apple&logoColor=FFFFFF&labelColor=1A1423" alt="Live Demo" />
  </a>
  &nbsp;
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/">
    <img src="https://img.shields.io/badge/Launch_App-Direct-C8B6FF?style=for-the-badge&logo=pwa&logoColor=1A1423&labelColor=1A1423" alt="Launch App" />
  </a>
</div>

---

## Live Preview

> **Live Demo Interaktif:** [**Buka IAN Finance Demo**](https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html)  
> **Link langsung:** https://y4nnluweh-prog.github.io/IAN-Finance-apk/
>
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
├── ai.js
├── app.js
├── db.js
├── demo.html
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

| File | Fungsi |
| :--- | :--- |
| `ai.js` | Logika interaksi dengan layanan AI |
| `app.js` | Logika utama aplikasi dan antarmuka |
| `db.js` | Pengelolaan penyimpanan data lokal (IndexedDB) |
| `demo.html` | Halaman pratinjau interaktif Live Demo (tampilan iPhone) |
| `index.html` | Halaman utama dan struktur dasar aplikasi |
| `logo.webp` | Aset logo aplikasi |
| `manifest.json` | Konfigurasi Web App Manifest (PWA) |
| `security.js` | Sistem keamanan PIN dan proteksi akses |
| `style.css` | Stylesheet tampilan dan tema aplikasi |
| `sw.js` | Service Worker untuk caching dan PWA |
| `utils.js` | Fungsi utilitas pendukung |
| `worker.js` | Script Cloudflare Worker sebagai perantara permintaan AI |
| `README.md` | Dokumentasi proyek |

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

<p>
  <img src="https://img.shields.io/badge/Android-1A1423?style=flat-square&logo=android&logoColor=C8B6FF" alt="Android" />
  <img src="https://img.shields.io/badge/Smartphone-1A1423?style=flat-square&logoColor=FFFFFF" alt="Smartphone" />
  <img src="https://img.shields.io/badge/Tablet-1A1423?style=flat-square&logoColor=FFFFFF" alt="Tablet" />
  <img src="https://img.shields.io/badge/Desktop-1A1423?style=flat-square&logoColor=FFFFFF" alt="Desktop" />
  <img src="https://img.shields.io/badge/Web_Browser-1A1423?style=flat-square&logo=googlechrome&logoColor=B8C0FF" alt="Web Browser" />
</p>

---

## Pengembangan Selanjutnya

- [ ] Login menggunakan Google.
- [ ] Sinkronisasi data otomatis antarperangkat.
- [ ] Backup dan restore data manual.
- [ ] Peningkatan analisis keuangan berbasis AI.
- [ ] Penyempurnaan pengalaman pengguna dan performa aplikasi.

---

<div align="center">
  <h3>IAN Tech</h3>
  <p>
    Developed by <a href="https://github.com/y4nnluweh-prog"><strong>@y4nnluweh-prog</strong></a><br />
    GitHub Repository: <a href="https://github.com/y4nnluweh-prog/IAN-Finance-apk">https://github.com/y4nnluweh-prog/IAN-Finance-apk</a>
  </p>
  <p>
    <a href="https://github.com/y4nnluweh-prog">
      <img src="https://img.shields.io/badge/GitHub-1A1423?style=for-the-badge&logo=github&logoColor=C8B6FF" alt="GitHub" />
    </a>
    <a href="https://www.instagram.com/ynnn_rd?bqrl=MXdtZDA4bjJtdGE0eQ==">
      <img src="https://img.shields.io/badge/Instagram-1A1423?style=for-the-badge&logo=instagram&logoColor=FFB3C6" alt="Instagram" />
    </a>
    <a href="https://www.tiktok.com/@ianabcdee?_r=1&_t=ZS-9CRJbO4FwZU">
      <img src="https://img.shields.io/badge/TikTok-1A1423?style=for-the-badge&logo=tiktok&logoColor=B8C0FF" alt="TikTok" />
    </a>
    <a href="https://wa.me/6285143758907">
      <img src="https://img.shields.io/badge/WhatsApp-1A1423?style=for-the-badge&logo=whatsapp&logoColor=B8F2E6" alt="WhatsApp" />
    </a>
    <a href="mailto:ianabcd05@gmail.com">
      <img src="https://img.shields.io/badge/Email-1A1423?style=for-the-badge&logo=gmail&logoColor=FFE699" alt="Email" />
    </a>
  </p>
  <p><em>Made with ❤️ for better financial management.</em></p>
</div>
