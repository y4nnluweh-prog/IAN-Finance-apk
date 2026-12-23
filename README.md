<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="115" />
  <h1>IAN Finance</h1>
  <p><strong>Personal Finance Management Application • <em>Playful Soft Neo-Brutalism + Kawaii UI</em></strong></p>

  <p>
    Aplikasi pencatatan dan pengelolaan keuangan pribadi berbasis digital.<br />
    IAN Finance membantu kamu mencatat transaksi secara manual, lewat <strong>Scan Struk</strong>, maupun <strong>Telegram AI Sync</strong>,<br />
    memantau arus kas, mengelola tabungan & cicilan, serta mendapatkan analisis keuangan dengan bantuan <strong>Gemini AI</strong>.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Web_%2F_PWA_%2F_APK-C8E6C9?style=for-the-badge&labelColor=1E1B2E&color=C8E6C9" alt="Platform Web/PWA/APK" />
    <img src="https://img.shields.io/badge/Storage-IndexedDB_%2B_KV-CDE8FF?style=for-the-badge&labelColor=1E1B2E&color=CDE8FF" alt="Storage IndexedDB + KV" />
    <img src="https://img.shields.io/badge/AI-Gemini_API-DCD4FF?style=for-the-badge&labelColor=1E1B2E&color=DCD4FF" alt="AI Gemini API" />
    <img src="https://img.shields.io/badge/Telegram-AI_Sync-26A5E4?style=for-the-badge&logo=telegram&logoColor=white&labelColor=1E1B2E" alt="Telegram AI Sync" />
    <img src="https://img.shields.io/badge/Bahasa-Indonesia-FFF0B3?style=for-the-badge&labelColor=1E1B2E&color=FFF0B3" alt="Bahasa Indonesia" />
  </p>
</div>

---

## Daftar Isi

- [Live Preview](#-live-preview)
- [Fitur Utama](#-fitur-utama)
- [Design System](#-design-system)
- [Teknologi](#-teknologi)
- [Struktur Proyek](#-struktur-proyek)
- [Menjalankan Aplikasi](#-menjalankan-aplikasi)
- [Konfigurasi AI (Google Gemini API Key & Cloudflare Workers)](#-konfigurasi-ai-google-gemini-api-key--cloudflare-workers)
- [Konfigurasi Telegram AI Sync (@IANFintechBot)](#-konfigurasi-telegram-ai-sync-ianfintechbot)
- [Keamanan](#-keamanan)
- [Platform](#-platform)
- [Panduan Penggunaan Singkat](#-panduan-penggunaan-singkat)
- [Troubleshooting (FAQ)](#-troubleshooting-faq)
- [Pengembangan Selanjutnya](#-pengembangan-selanjutnya)
- [Unduh Aplikasi (Standalone / PWA)](#-unduh-aplikasi-standalone--pwa)
- [Kontribusi](#-kontribusi)
- [Developer](#-developer)

---

## 🌐 Live Preview

<div align="center">
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html">
    <img src="https://img.shields.io/badge/LIVE_DEMO-DEMO.HTML-FFB3C6?style=for-the-badge&logo=googlechrome&logoColor=1E1B2E&labelColor=1E1B2E" alt="Live Demo" />
  </a>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/fullscreen-demo/">
    <img src="https://img.shields.io/badge/FULLSCREEN-DEMO-DCD4FF?style=for-the-badge&logo=googlechrome&logoColor=1E1B2E&labelColor=1E1B2E" alt="Fullscreen Demo" />
  </a>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/">
    <img src="https://img.shields.io/badge/OPEN_APP-PWA-B8F2E6?style=for-the-badge&logo=pwa&logoColor=1E1B2E&labelColor=1E1B2E" alt="Open App" />
  </a>
  <a href="https://t.me/IANFintechBot">
    <img src="https://img.shields.io/badge/BOT_TELEGRAM-%40IANFintechBot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white&labelColor=1E1B2E" alt="Telegram Bot" />
  </a>
</div>

<br />

> Nikmati pengalaman menggunakan **IAN Finance** melalui tampilan demo interaktif yang praktis, ringan, dan mudah dijelajahi tanpa perlu membuat akun.

*(Catatan: Tampilan demo bersifat **Read-Only** dengan data contoh terisolasi sehingga aman dijelajahi tanpa perlu memasukkan PIN atau mengubah data asli pengguna.)*

---

## ✨ Fitur Utama

| Modul | Deskripsi |
| :--- | :--- |
| 📊 **Dashboard Keuangan** | Ringkasan saldo total, pemasukan/pengeluaran bulanan, arus kas bersih, grafik 6 bulan, jam analog WIB *real-time*, dan daftar transaksi terbaru. |
| 💵 **Manajemen Transaksi** | Pencatatan pemasukan, pengeluaran, dan transfer antar akun lengkap dengan filter pencarian serta pembaruan saldo otomatis. |
| ✈️ **Telegram AI Sync** | Catat pengeluaran cukup dengan kirim pesan singkat di **`@IANFintechBot`** (contoh: `jajan momoyo 15rb`), lalu otomatis tersinkronisasi ke aplikasi melalui Cloudflare KV. |
| 🧾 **Scan Struk Otomatis** | Baca nominal, tanggal, dan kategori belanja dari foto struk menggunakan kamera atau unggah gambar (AI Vision + OCR lokal Tesseract.js). |
| 📈 **Statistik Keuangan** | Visualisasi arus kas 6 bulan dan distribusi pengeluaran per kategori menggunakan **Chart.js**. |
| 💰 **Manajemen Tabungan** | Kelola berbagai target tabungan lengkap dengan progress bar pencapaian. |
| 🤖 **AI Finance Assistant (Anti-Slop)** | Asisten keuangan berbasis **Google Gemini AI** dengan filter *anti-slop* (`sanitizeAIText`) agar jawaban ringkas, langsung ke inti, bebas basa-basi, dan bebas pengulangan. |
| 📄 **Laporan PDF** | Ekspor rincian transaksi per periode ke format **PDF** lengkap dengan ringkasan keuangan, tabel berwarna rata tengah, dan watermark *IAN Finance*. |
| 🔔 **Pengingat Cicilan** | Pantau sisa cicilan aktif, tanggal jatuh tempo, dan status pelunasan. |
| 🚗 **Pengingat Servis Kendaraan** | Catat kilometer saat ini, target servis berikutnya, dan pengingat jadwal perawatan kendaraan. |
| 📒 **Utang & Piutang** | Pencatatan utang/piutang dengan status jatuh tempo dan pelunasan cepat. |
| 🔐 **Keamanan PIN & Sidik Jari** | Proteksi akses menggunakan PIN 6 digit dengan batas percobaan serta dukungan keamanan biometrik/sidik jari. |
| 💾 **Backup & Restore (JSON)** | Ekspor dan impor seluruh data lokal ke file JSON tanpa menimpa pengaturan PIN keamanan. |
| 📱 **Progressive Web App (PWA)** | Dapat dipasang langsung di layar utama dalam mode *standalone* layaknya aplikasi native. |

### Tombol Melayang `Catat via Telegram`
Aplikasi dilengkapi tombol melayang (**floating button**) dengan logo Telegram dan teks **`Catat via Telegram`** yang memiliki animasi *float* lembut sesuai tema *Playful Soft Neo-Brutalism*. Tombol ini tetap mudah diakses di setiap menu dan otomatis bersembunyi saat modal atau drawer terbuka agar tidak mengganggu navigasi.

---

## 🎨 Design System

**Playful Soft Neo-Brutalism + Kawaii UI** (Mendukung mode **Light** & **Amethyst Cloud Night / Dark**)

| Karakteristik | Keterangan |
| :--- | :--- |
| **Palet Warna** | Pastel lembut ramah di mata (`Mint #C8E6C9`, `Sky #CDE8FF`, `Lavender #DCD4FF`, `Pink #FFB3C6`, `Butter #FFF0B3`) |
| **Border** | Garis tepi tebal dan tegas (`2px–2.5px solid`) khas Neo-Brutalism |
| **Bayangan** | *Hard offset shadow* (`box-shadow: 0 4px 0`) untuk kedalaman visual taktil |
| **Sudut** | *Rounded corners* lembut dan modern |
| **Motion** | Transisi pegas (*spring*), *draggable bottom dock* di Dashboard, dan animasi *floating button* yang tetap menghormati `prefers-reduced-motion` |
| **Tata Letak** | Responsif untuk layar smartphone, tablet, dan desktop |

---

## 🛠 Teknologi

| Teknologi | Kegunaan |
| :--- | :--- |
| **HTML5** | Struktur semantik aplikasi |
| **CSS3** | Tampilan, tema terang/gelap, dan animasi |
| **JavaScript (Vanilla)** | Logika utama aplikasi, OCR, PDF generator, dan interaksi antarmuka |
| **IndexedDB** | Penyimpanan data lokal langsung di perangkat pengguna |
| **Service Worker** | Dukungan PWA, caching aset, dan notifikasi |
| **Cloudflare Workers** | *Backend proxy* aman untuk Gemini AI & webhook Telegram Bot |
| **Cloudflare KV** | Antrean penyimpanan sementara transaksi dari Telegram (`TX_QUEUE`) |
| **Google Gemini API** | Pemrosesan AI Finance Assistant, klasifikasi struk, dan parsing pesan Telegram |
| **Telegram Bot API** | Integrasi pencatatan cepat melalui **`@IANFintechBot`** |

---

## 📂 Struktur Proyek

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
