<div align="center">
  <img src="logo.webp" alt="IAN Finance Logo" width="115" />
  <h1>IAN Finance</h1>
  <p>Aplikasi Pengelola Keuangan Pribadi • <em>Playful Soft Neo-Brutalism</em></p>

  <p>
    Catat pemasukan dan pengeluaran harian dengan cepat, rapi, dan nggak ribet.<br />
    IAN Finance dirancang supaya kamu bisa memantau kondisi keuangan, mengatur target tabungan,<br />
    mencatat struk belanja otomatis lewat kamera maupun <strong>Bot Telegram</strong>, serta ngobrol bareng asisten AI kapan saja.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Web_/_PWA-111111?style=flat-square" alt="Platform Web/PWA" />
    <img src="https://img.shields.io/badge/Storage-IndexedDB-111111?style=flat-square" alt="Storage IndexedDB" />
    <img src="https://img.shields.io/badge/AI-Gemini_API-111111?style=flat-square" alt="AI Gemini API" />
    <img src="https://img.shields.io/badge/Bot-Telegram_Sync-111111?style=flat-square" alt="Telegram Sync" />
    <img src="https://img.shields.io/badge/Bahasa-Indonesia-111111?style=flat-square" alt="Bahasa Indonesia" />
  </p>
</div>

---

## Daftar Isi

- [Live Preview](#live-preview)
- [Fitur Utama](#fitur-utama)
- [Integrasi Bot Telegram (Catat via Telegram)](#integrasi-bot-telegram-catat-via-telegram)
- [Kategori Transaksi (12 Kategori)](#kategori-transaksi-12-kategori)
- [Design System](#design-system)
- [Teknologi](#teknologi)
- [Struktur Proyek](#struktur-proyek)
- [Menjalankan Aplikasi di Lokal](#menjalankan-aplikasi-di-lokal)
- [Konfigurasi AI (Google Gemini API Key & Cloudflare Workers)](#konfigurasi-ai-google-gemini-api-key--cloudflare-workers)
- [Keamanan & Privasi](#keamanan--privasi)
- [Platform yang Didukung](#platform-yang-didukung)
- [Panduan Penggunaan Singkat](#panduan-penggunaan-singkat)
- [Troubleshooting (FAQ)](#troubleshooting-faq)
- [Rencana Pengembangan](#rencana-pengembangan)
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

> Penasaran seperti apa tampilannya? Coba langsung lewat halaman **Live Demo** yang dikemas di dalam bingkai iPhone. Kamu bisa bebas mengeksplorasi dashboard dan menunya tanpa perlu login atau memasukkan PIN.

*(Catatan: Semua angka di halaman demo adalah data contoh / read-only, jadi aman dan tidak akan tercampur dengan data asli.)*

---

## Fitur Utama

- 📊 **Dashboard Keuangan** — Ringkasan saldo, pemasukan, pengeluaran, dan arus kas bulan ini dalam satu layar yang bersih.
- 💵 **Manajemen Transaksi** — Catat pemasukan dan pengeluaran harian lengkap dengan filter dan pencarian cepat.
- ✈️ **Catat via Telegram (`@IANFintechBot`)** — Kirim teks pengeluaran atau foto struk langsung ke bot Telegram, lalu transaksi otomatis masuk ke aplikasi lewat **Telegram Ai Sync**.
- 🧾 **Scan Struk Otomatis** — Cukup foto atau unggah struk belanja, sistem akan membantu membaca nominal dan menebak kategorinya.
- 🤖 **AI Finance Assistant** — Tanya jawab soal kondisi keuanganmu dan dapatkan saran pengeluaran langsung dari asisten AI.
- 📈 **Statistik Keuangan** — Grafik arus kas dan rincian pengeluaran supaya kamu tahu uangmu paling banyak habis ke mana.
- 💰 **Manajemen Tabungan** — Buat target tabungan dan pantau progresnya sedikit demi sedikit.
- 📄 **Laporan PDF** — Ekspor ringkasan transaksi dan kondisi keuangan ke file PDF siap simpan atau cetak.
- 🔔 **Pengingat Cicilan & Tagihan** — Bantu kamu mengingat jadwal bayar cicilan supaya nggak kena denda.
- 🚗 **Pengingat Servis Kendaraan** — Catat riwayat dan jadwal servis rutin kendaraan agar nggak kelewat.
- 🔐 **Keamanan PIN & Sidik Jari** — Kunci aplikasi pakai PIN 6 digit atau autentikasi sidik jari (biometrik) langsung dari perangkat.
- 🔄 **Tetap di Halaman Terakhir** — Saat browser di-refresh, kamu tetap berada di halaman yang sedang dibuka tanpa terlempar ke awal (kecuali aplikasi benar-benar ditutup).
- 📱 **Progressive Web App (PWA)** — Ringan, bisa dibuka offline untuk data lokal, dan bisa dipasang langsung di layar utama HP.
- ⬇️ **Unduh Aplikasi** — Tombol instalasi cepat langsung dari menu Profil maupun dari halaman README ini.

---

## Integrasi Bot Telegram (Catat via Telegram)

Biar makin praktis waktu lagi di luar rumah, kamu nggak perlu selalu buka aplikasi buat nyatat uang keluar:

1. Buka aplikasi **IAN Finance** lalu tekan tombol melayang **Catat via Telegram** atau masuk ke menu **Profil → Telegram Ai Sync**.
2. Simpan koneksi dengan kode aktivasi Telegram kamu (status akan otomatis terhubung).
3. Tekan **Buka Telegram Bot** untuk langsung menuju **`@IANFintechBot`**.
4. Kirim pesan singkat (contoh: *"Beli kopi 25rb"*) atau kirim **foto struk belanja**.
5. Transaksi akan masuk ke antrean sinkronisasi (**Cloudflare KV**) dan otomatis tersinkron ke daftar pemasukan, pengeluaran, serta transaksi terbaru di aplikasi.

> **Info:** Di dalam menu bot Telegram juga tersedia tombol navigasi praktis serta menu info pemilik. Fitur ini dirancang mendukung akses multi-user dengan kode aktivasi masing-masing.

---

## Kategori Transaksi (12 Kategori)

Baik pencatatan manual maupun otomatis lewat Telegram/Scan Struk mendukung 12 kategori berikut:

| No | Kategori | Contoh Penggunaan |
| :--- | :--- | :--- |
| 1 | **Belanja Harian** | Sabun, beras, kebutuhan rumah tangga |
| 2 | **Makan & Minum** | Sarapan, makan siang, kopi, air galon |
| 3 | **Jajan / Ngemil** | Camilan sore, dessert, minuman kekinian |
| 4 | **Transportasi / Bensin** | Isi BBM, ojek online, parkir, tol |
| 5 | **Tagihan / Listrik** | Token listrik, air, langganan bulanan |
| 6 | **Pulsa / Kuota / Wifi** | Paket data, pulsa, bayar Wi-Fi |
| 7 | **Cicilan / Utang** | Angsuran motor, bayar utang teman |
| 8 | **Sekolah / Pendidikan** | Uang sekolah, buku, alat tulis, kursus |
| 9 | **Kesehatan / Obat** | Obat di apotek, vitamin, periksa dokter |
| 10 | **Servis Kendaraan** | Ganti oli, tambal ban, servis rutin |
| 11 | **Hiburan / Nongkrong** | Nonton, main game, nongkrong bareng teman |
| 12 | **Lainnya** | Keperluan mendadak di luar kategori di atas |

---

## Design System

**Playful Soft Neo-Brutalism + Kawaii UI**

IAN Finance sengaja dibuat nggak kaku seperti aplikasi keuangan biasanya, tapi tetap rapi dan gampang dibaca:

| Karakteristik | Keterangan |
| :--- | :--- |
| **Warna** | Pastel yang colorful dan nyaman dipandang lama |
| **Border** | Garis tepi tebal dan tegas khas Neo-Brutalism |
| **Bayangan** | *Hard offset shadow* supaya kartu terlihat lebih hidup |
| **Sudut** | Membulat lembut (*rounded corners*) dan ramah |
| **Tata Letak** | Responsif di layar HP, tablet, maupun desktop |
| **Tampilan Chat** | Bubble bergaya modern di menu **Catat via Telegram** |

---

## Teknologi

| Teknologi | Kegunaan |
| :--- | :--- |
| HTML5 | Struktur halaman aplikasi |
| CSS3 | Tampilan, tema pastel, dan layout responsif |
| JavaScript | Seluruh logika aplikasi dan interaksi pengguna |
| IndexedDB | Penyimpanan data keuangan secara lokal di perangkat |
| Service Worker | Caching aset, akses cepat, dan dukungan PWA |
| Cloudflare Workers | Perantara (*proxy*) aman untuk request AI & Telegram |
| Cloudflare KV | Antrean sinkronisasi transaksi dari bot Telegram (`IAN_TX_QUEUE`) |
| Google Gemini API | Pemrosesan AI untuk analisis keuangan dan OCR struk |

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
| `fullscreen-demo/` | Folder khusus untuk tampilan demo layar penuh |
| `fullscreen-demo/index.html` | Halaman utama demo layar penuh |
| `README.md` | Dokumentasi lengkap proyek |
| `ai.js` | Pengaturan interaksi dengan asisten AI |
| `app.js` | Otak utama aplikasi, navigasi, transaksi, dan sinkronisasi |
| `db.js` | Pengelolaan database lokal menggunakan IndexedDB |
| `demo.html` | Halaman Live Demo interaktif dengan bingkai iPhone |
| `fullscreen-demo.html` | Halaman pratinjau demo layar penuh |
| `icon-192.png` | Ikon aplikasi 192×192 piksel (PWA) |
| `icon-512.png` | Ikon aplikasi 512×512 piksel (PWA) |
| `index.html` | Kerangka utama halaman aplikasi |
| `logo.webp` | Aset logo utama IAN Finance |
| `manifest.json` | Pengaturan Web App Manifest agar bisa diinstal sebagai PWA |
| `security.js` | Sistem penguncian PIN, pembatasan percobaan, dan keamanan |
| `style.css` | Seluruh styling tema Soft Neo-Brutalism & responsivitas |
| `sw.js` | Service Worker untuk caching dan mode PWA |
| `utils.js` | Fungsi bantuan (format rupiah, tanggal, dll.) |
| `worker.js` | Kode backend Cloudflare Worker (proxy Gemini AI & Bot Telegram) |

---

## Menjalankan Aplikasi di Lokal

Aplikasi ini murni dibuat dengan HTML, CSS, dan JavaScript statis—nggak butuh `package.json` atau perintah `npm`. Pastikan kamu sudah punya **Python 3**, lalu ikuti langkah ini:

**1. Clone repository**

```bash
git clone [https://github.com/y4nnluweh-prog/IAN-Finance-apk.git](https://github.com/y4nnluweh-prog/IAN-Finance-apk.git)
```

**2. Masuk ke folder proyek**

```bash
cd IAN-Finance-apk
```

**3. Jalankan server lokal pakai Python**

```bash
python -m http.server 8000
```

**4. Buka di browser**

```text
http://localhost:8000
```

> **Catatan:**
> - Fitur **PWA** dan **Service Worker** hanya aktif di koneksi **HTTPS** atau `localhost`.
> - Menjalankan server lokal saja sudah cukup untuk mencoba antarmuka dan penyimpanan lokal (**IndexedDB**). Untuk fitur **AI Finance Assistant**, **Scan Struk AI**, dan **Sinkronisasi Telegram**, kamu tetap perlu menghubungkan backend **Cloudflare Workers**.

---

## Konfigurasi AI (Google Gemini API Key & Cloudflare Workers)

Supaya fitur **AI Finance Assistant** dan **Scan Struk** bisa dipakai dengan aman tanpa menaruh API Key langsung di kode frontend, gunakan **Cloudflare Workers** sebagai perantara ke **Google Gemini API**.

### Tahap 1 — Membuat Google Gemini API Key

1. Buka [Google AI Studio](https://aistudio.google.com/).
2. Login memakai akun Google kamu.
3. Pilih menu **Get API key** di panel samping atau atas.
4. Klik **Create API key**, lalu pilih project Google Cloud yang ada (atau buat project baru).
5. Salin API Key yang muncul dan simpan di tempat aman.

Contoh format API Key (**jangan pernah dibagikan atau di-upload ke GitHub publik**):

```text
AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Tahap 2 — Membuat & Deploy Cloudflare Worker

1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Masuk ke menu **Workers & Pages**.
3. Klik **Create** → tab **Workers** → **Create Worker**.
4. Beri nama bebas sesuai keinginanmu, contohnya:

```text
my-ai-proxy
```

5. Klik **Deploy** untuk membuat Worker awal.
6. Klik **Edit code**, hapus isi bawaannya, lalu tempel seluruh isi file `worker.js` dari repository ini.
7. Klik **Deploy** di pojok kanan atas.

### Tahap 3 — Menyimpan API Key sebagai Secret (Wajib)

1. Buka halaman pengaturan Worker kamu.
2. Masuk ke **Settings** → **Variables and Secrets**.
3. Klik **Add** dan pilih tipe **Secret** (jangan pakai Plaintext).
4. Isi:
   - **Variable name:** `GEMINI_API_KEY`
   - **Value:** *(tempel API Key asli kamu dari Google AI Studio)*
5. Simpan dengan klik **Deploy** / **Save**.

### Tahap 4 — Menghubungkan URL Worker ke Aplikasi

1. Kembali ke halaman **Overview** Worker di Cloudflare.
2. Salin domain Worker kamu (berakhiran `.workers.dev`).

Contoh format URL Worker:

```text
[https://my-ai-proxy.nama-akun.workers.dev](https://my-ai-proxy.nama-akun.workers.dev)
```

3. Buka **IAN Finance** → masuk ke menu **Pengaturan / Profil**.
4. Tempel URL tersebut di kolom endpoint backend AI lalu simpan.
5. Coba tes fitur **AI Finance Assistant** atau **Scan Struk**.

> **Info:** Kalau URL Worker belum dipasang, salah ketik, atau kuota API Key sedang habis, aplikasi tetap jalan normal dengan penyimpanan lokal (**IndexedDB**) tanpa menghapus data keuanganmu.

---

## Keamanan & Privasi

- **Kunci PIN 6 Digit** — Melindungi akses aplikasi dari orang lain yang meminjam HP kamu.
- **Sidik Jari (Biometrik)** — Opsional buat kamu yang mau buka aplikasi lebih cepat langsung dari halaman PIN.
- **Pembatasan Percobaan PIN** — Mencegah PIN ditebak berkali-kali secara paksa.
- **Data Tersimpan Lokal (IndexedDB)** — Catatan keuanganmu tersimpan langsung di perangkatmu sendiri.
- **Proxy Cloudflare Worker** — API Key Gemini selalu disembunyikan di sisi backend sebagai *secret*, nggak pernah ditaruh di kode frontend.

> **Peringatan:** Jangan pernah menaruh API Key atau token bot secara langsung di file frontend atau repository publik.

---

## Platform yang Didukung

IAN Finance adalah aplikasi web/PWA responsif yang nyaman dipakai di:

- Android (Chrome / browser pendukung PWA)
- Smartphone
- Tablet
- Desktop / Laptop
- Web Browser modern

---

## Panduan Penggunaan Singkat

1. **Buka Aplikasi:** Akses [IAN Finance](https://y4nnluweh-prog.github.io/IAN-Finance-apk/) untuk pemakaian harian atau coba dulu di [Live Demo](https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html).
2. **Atur Keamanan:** Buat PIN 6 digit (dan aktifkan sidik jari di menu Profil kalau HP mendukung).
3. **Catat Uang Masuk/Keluar:** Tambahkan manual lewat aplikasi, foto struk, atau kirim pesan ke **`@IANFintechBot`** di Telegram.
4. **Cek Kondisi Keuangan:** Lihat ringkasan di Dashboard, buka menu Statistik buat lihat grafik, dan tanya asisten AI kalau butuh saran hemat.
5. **Tabungan & Pengingat:** Isi target tabungan dan catat jadwal cicilan atau servis kendaraan.
6. **Cetak Laporan:** Unduh laporan keuangan dalam bentuk **PDF** kapan saja dibutuhkan.

---

## Troubleshooting (FAQ)

| Kendala | Solusi |
| :--- | :--- |
| **Layar PIN muncul terus saat buka Demo** | Pastikan yang dibuka adalah tautan demo (`demo.html` atau `fullscreen-demo/`), bukan URL aplikasi utama. |
| **Tombol Instal PWA tidak muncul** | Gunakan browser yang mendukung PWA (disarankan Google Chrome) melalui alamat **HTTPS** atau `localhost`. |
| **Transaksi Telegram belum masuk ke aplikasi** | Buka menu **Profil → Telegram Ai Sync**, pastikan status sudah terhubung dan kode aktivasi tersimpan dengan benar. |
| **Asisten AI hanya menampilkan analisis lokal** | Cek kembali URL Cloudflare Worker di pengaturan aplikasi, pastikan secret `GEMINI_API_KEY` sudah disimpan, dan kuota API Key masih tersedia. |
| **Data tidak otomatis pindah ke HP lain** | Saat ini penyimpanan utama berada di **IndexedDB** masing-masing perangkat. Gunakan fitur backup/restore JSON atau tunggu pembaruan sinkronisasi cloud di roadmap berikutnya. |

---

## Rencana Pengembangan

- [ ] Login menggunakan akun Google.
- [ ] Sinkronisasi data otomatis antarperangkat lewat cloud.
- [ ] Penyempurnaan fitur backup dan restore data.
- [ ] Analisis keuangan berbasis AI yang makin akurat dan personal.
- [ ] Optimasi kecepatan dan kenyamanan tampilan di berbagai ukuran layar.

---

## Unduh Aplikasi (Standalone / PWA)

Klik tombol di bawah untuk membuka halaman pemasangan **IAN Finance** dalam mode *standalone*:

<p>
  <a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/?install=1">
    <img src="https://img.shields.io/badge/⬇_INSTALL_APLIKASI_•_MODE_STANDALONE-111111?style=for-the-badge" alt="Install Aplikasi Mode Standalone" />
  </a>
</p>

1. Tekan tombol **INSTALL APLIKASI • MODE STANDALONE** di atas melalui browser yang mendukung PWA (disarankan Chrome di Android).
2. Saat muncul dialog **"Instal aplikasi"**, tekan **Instal**.
3. Aplikasi akan otomatis terpasang di layar utama HP kamu dan bisa dibuka tanpa address bar browser.

---

## Kontribusi

Menemukan bug, punya saran fitur, atau ide perbaikan? Langsung saja buat **Issue** baru di repository ini atau hubungi saya lewat salah satu kontak di bawah.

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
