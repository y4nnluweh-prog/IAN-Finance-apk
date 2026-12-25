/**
- IAN Finance — Cloudflare Worker Gemini API Proxy + Telegram Bot Multi-User Sync
- (Fixed + Fast + App Knowledge + Anti-Slop + 12 Kategori Otomatis + Menu Button + Menu Owner + Scan Struk Foto Telegram)
- + KV Compatibility (IAN_TX_QUEUE & TX_QUEUE) + R2 MEDIA_BUCKET + Supabase Integration
 *
- Mendukung:
- 1. Chat Asisten Keuangan AI ({ message, context, history, systemInstruction })
- 2. Scan Struk Otomatis / OCR via Web/APK ({ prompt, imageBase64, mimeType })
- 3. Webhook Bot Telegram Multi-User (POST /telegram-webhook)
-    - Catat pengeluaran teks cepat (regex + fallback Gemini AI ketat)
-    - Scan struk otomatis langsung dari foto / dokumen gambar di Telegram
-    - Menu Button interaktif (Inline Keyboard + Reply Keyboard)
-    - Menu Owner khusus admin/pemilik bot
- 4. Sync Antrean Transaksi Telegram (GET & DELETE /sync-transactions?chat_id=...)
- 5. R2 Media Bucket (GET & PUT /media/<key> + mirror antrean Telegram)
- 6. Supabase Config & Audit Log (GET /supabase/config, POST /supabase/audit)
 *
- Secret di Cloudflare Dashboard:
- - GEMINI_API_KEY           : API key dari Google AI Studio
- - TELEGRAM_BOT_TOKEN       : Token bot dari @BotFather
- - SUPABASE_PUBLISHABLE_KEY : Publishable key Supabase (encrypted secret)
- - SUPABASE_SECRET_KEY      : Secret key Supabase (encrypted secret)
 *
- Variable / Env Var di Cloudflare Dashboard:
- - GEMINI_MODEL             : default "gemini-3.5-flash-lite" (atau "gemini-2.5-flash")
- - OWNER_CHAT_ID            : Chat ID Telegram pemilik bot untuk akses Menu Owner
- - SUPABASE_URL             : https://upjicnmialtsnptbwhyy.supabase.co
- - SUPABASE_JWKS_URL        : https://upjicnmialtsnptbwhyy.supabase.co/auth/v1/.well-known/jwks.json
 *
- Bindings di Cloudflare Dashboard:
- - KV Namespace : IAN_TX_QUEUE (ian-finance-apk-tx-queue) [kompatibel juga dengan TX_QUEUE]
- - R2 Bucket    : MEDIA_BUCKET (ian-finance-apk-media-r2)
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Worker-Secret',
  'Access-Control-Max-Age': '86400'
};

const APP_CATEGORIES = [
  'Belanja Harian',
  'Cicilan / Utang',
  'Sekolah / Pendidikan',
  'Hiburan / Nongkrong',
  'Jajan / Ngemil',
  'Servis Kendaraan',
  'Pulsa / Kuota / Wifi',
  'Lainnya',
  'Makan & Minum',
  'Kesehatan / Obat',
  'Tagihan / Listrik',
  'Transportasi / Bensin'
];

const APP_KNOWLEDGE = [
  'PANDUAN LENGKAP FITUR & LETAK MENU IAN FINANCE:',
  '- Dashboard Utama: Menampilkan sapaan waktu WIB, jam analog, ringkasan saldo, pemasukan, pengeluaran, arus kas bersih, tabungan, cicilan, utang, kendaraan, grafik 6 bulan, dan transaksi terbaru.',
  '- Letak Tombol Scan Struk Belanja: Berada di bagian tengah bawah (dock navigasi mengambang) khusus di halaman Dashboard Utama, tepat di antara tombol Transaksi dan Laporan. Tombol ini otomatis tersembunyi saat membuka menu samping (drawer), pop-up, atau pindah ke halaman lain.',
  '- Cara Scan Struk Belanja: (1) Buka Dashboard Utama, (2) Tekan tombol "Scan Struk" berikon kamera di tengah bawah, (3) Arahkan kamera ke struk lalu tekan tombol "Scan", atau tekan tombol "Upload" di pojok kanan atas area kamera untuk memilih foto struk dari galeri, (4) Sistem otomatis membaca nominal, tanggal, nama toko, dan mengkategorikannya (misal Struk Belanja, Struk Pulsa / Kuota / Wifi, atau Struk Jajan), lalu langsung mencatatnya sebagai pengeluaran.',
  '- Tambah Transaksi Manual: Tekan tombol "+ Transaksi" di pojok kanan atas topbar, atau buka menu Transaksi lalu tekan "+ Tambah". Bisa untuk Pemasukan, Pengeluaran, dan Transfer Antar Akun.',
  '- Akun & Dompet: Di menu Akun & Dompet untuk menambah/menghapus dompet (Tunai, Bank, E-Wallet, Tabungan).',
  '- Cicilan, Kendaraan & Servis, Utang & Piutang, Target Tabungan, Anggaran Bulanan, dan Kalender Keuangan: Tersedia di menu samping (drawer ikon garis tiga di pojok kiri atas).',
  '- Notifikasi & Pengingat: Tekan ikon lonceng di pojok kanan atas untuk melihat pengingat otomatis, mengaktifkan tes notifikasi HP, dan membuka riwayat notifikasi.',
  '- Laporan PDF: Di menu Laporan (dock bawah atau drawer). Pilih rentang tanggal lalu tekan "Unduh Laporan PDF".',
  '- Profil & Pengaturan (menu "Profil" di kanan bawah dock atau bagian bawah drawer): Tempat mengganti foto profil, mengubah nama/email/status/bio, mengatur URL Backend Gemini AI (Cloudflare Worker) & uji koneksi, mengatur kode aktivasi Telegram Ai Sync, mengganti PIN keamanan 6 digit, serta Backup (Export JSON) dan Restore (Import JSON).',
  '- Ganti Tema (Terang / Gelap): Tekan tombol "Tema" di topbar bagian atas.',
  '- Kunci Aplikasi & Sesi: Login menggunakan PIN 6 digit. Aplikasi tetap terbuka di halaman aktif saat layar di-refresh, dan otomatis terkunci kembali saat tombol kunci di bagian bawah menu samping (drawer) ditekan, aplikasi dihapus dari recent apps, atau tidak aktif selama beberapa menit.'
].join('\n');

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
}

function getKvBinding(env) {
  return env?.IAN_TX_QUEUE || env?.TX_QUEUE || null;
}

function getSupabaseConfig(env) {
  const url = String(env?.SUPABASE_URL || 'https://upjicnmialtsnptbwhyy.supabase.co').trim().replace(/\/+$/, '');
  const jwksUrl = String(env?.SUPABASE_JWKS_URL || `${url}/auth/v1/.well-known/jwks.json`).trim();
  const publishableKey = String(env?.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const secretKey = String(env?.SUPABASE_SECRET_KEY || '').trim();
  return {
    url,
    jwksUrl,
    hasPublishableKey: publishableKey.length > 0,
    hasSecretKey: secretKey.length > 0,
    publishableKey,
    secretKey
  };
}

function isAuthorizedAdminRequest(request, env) {
  const authHeader = String(request.headers.get('Authorization') || '').trim();
  const workerSecret = String(request.headers.get('X-Worker-Secret') || '').trim();
  const expected = String(env?.SUPABASE_SECRET_KEY || '').trim();
  if (!expected) return false;
  if (workerSecret && workerSecret === expected) return true;
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token === expected) return true;
  }
  return false;
}

async function mirrorQueueToR2(env, chatId, list) {
  const bucket = env?.MEDIA_BUCKET;
  if (!bucket || typeof bucket.put !== 'function') return;
  try {
    const key = `telegram-queue/${chatId}/latest.json`;
    await bucket.put(key, JSON.stringify({
      chatId: String(chatId),
      updatedAt: new Date().toISOString(),
      count: Array.isArray(list) ? list.length : 0,
      items: Array.isArray(list) ? list : []
    }), {
      httpMetadata: { contentType: 'application/json; charset=utf-8' }
    });
  } catch {}
}

async function logAuditToSupabase(env, payload) {
  const sb = getSupabaseConfig(env);
  if (!sb.url || !sb.secretKey) return { ok: false, skipped: true };
  try {
    const res = await fetch(`${sb.url}/rest/v1/worker_audit_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': sb.secretKey,
        'Authorization': `Bearer ${sb.secretKey}`,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(payload)
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.message || 'Supabase request failed' };
  }
}

function sanitizeSlopOutput(raw, isJsonMode = false) {
  let cleaned = String(raw || '').trim();
  if (isJsonMode) {
    const fenced = cleaned.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const match = fenced.match(/\{[\s\S]*\}/);
    return match ? match[0].trim() : fenced;
  }

  cleaned = cleaned
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```/g, '').trim())
    .replace(/\[Data Aktual\]|\[Perkiraan\/Simulasi\]|\[Rekomendasi AI\]/gi, '')
    .replace(/\*\*/g, '')
    .replace(/^\s*\*\s+/gm, '• ')
    .replace(/\*/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const slopOpeners = [
    /^(tentu saja|tentu|baiklah|baik|halo|hai|dengan senang hati|sebagai asisten ai|sebagai model bahasa|saya asisten keuangan ian finance\.?|berdasarkan pertanyaan anda|pertanyaan yang bagus)[,!:.!\s-]*/i,
    /^(saya akan membantu|saya siap membantu|mari kita bahas|berikut adalah|berikut ini adalah|ini adalah)[:\s-]*/i
  ];
  for (const rx of slopOpeners) {
    cleaned = cleaned.replace(rx, '').trim();
  }

  const slopClosers = [
    /\n*(semoga membantu|semoga bermanfaat|jika ada pertanyaan lain|jangan ragu untuk bertanya|apakah ada hal lain|kalau ada yang ingin ditanyakan|silakan beri tahu saya|apabila ada hal yang ingin ditanyakan)[\s\S]*$/i
  ];
  for (const rx of slopClosers) {
    cleaned = cleaned.replace(rx, '').trim();
  }

  // Penghalus frasa AI yang terlalu baku / kaku agar lebih natural
  const stiffReplacements = [
    [/\bharuslah\b/gi, 'sebaiknya'],
    [/\bhendaklah\b/gi, 'sebaiknya'],
    [/\badalah merupakan\b/gi, 'merupakan'],
    [/\bdalam rangka untuk\b/gi, 'untuk'],
    [/\bsehubungan dengan hal tersebut\b/gi, 'terkait hal itu'],
    [/\bdengan demikian,?\s*/gi, ''],
    [/\bolehs sebab itu\b/gi, 'karena itu'],
    [/\boleh karena itu\b/gi, 'karena itu']
  ];
  for (const [rx, rep] of stiffReplacements) {
    cleaned = cleaned.replace(rx, rep);
  }

  // Deduplikasi baris berulang (anti-loop / anti-halusinasi)
  const lines = cleaned.split('\n');
  const seen = new Set();
  const deduped = [];
  for (const line of lines) {
    const norm = line.trim().toLowerCase();
    if (!norm) {
      if (deduped.length && deduped[deduped.length - 1] !== '') deduped.push('');
      continue;
    }
    if (norm.length > 20 && seen.has(norm)) continue;
    seen.add(norm);
    deduped.push(line.trim());
  }

  return deduped.join('\n').trim();
}

function buildSafeHistoryContents(history) {
  const safe = [];
  for (const h of history) {
    if (!h || (h.role !== 'user' && h.role !== 'model')) continue;
    const text = String(h.text || '').trim();
    if (!text) continue;
    if (safe.length > 0 && safe[safe.length - 1].role === h.role) {
      safe[safe.length - 1].parts[0].text += `\n${text.slice(0, 800)}`;
    } else {
      safe.push({ role: h.role, parts: [{ text: text.slice(0, 800) }] });
    }
  }
  while (safe.length > 0 && safe[0].role !== 'user') {
    safe.shift();
  }
  return safe;
}

async function callGemini(endpoint, bodyObj, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(bodyObj)
    });
    const data = await upstream.json().catch(() => ({}));
    return { upstream, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

function getJakartaDateString() {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date());
}

function normalizeCategory(rawCat) {
  const clean = String(rawCat || '').trim();
  if (!clean) return 'Lainnya';
  const exact = APP_CATEGORIES.find((c) => c.toLowerCase() === clean.toLowerCase());
  if (exact) return exact;
  const lower = clean.toLowerCase();
  if (/momoyo|gacoan|es krim|boba|mixue|jajan|ngemil|snack|seblak|cilok|gorengan|cireng|sour\s*sally|j\.?\s*co/.test(lower)) return 'Jajan / Ngemil';
  if (/kuota|pulsa|wifi|indihome|paket data|telkomsel|axis|xl|tri|im3|smartfren/.test(lower)) return 'Pulsa / Kuota / Wifi';
  if (/makan|minum|nasi|warung|ayam|kopi|teh|soto|bakso|mie|warteg|geprek/.test(lower)) return 'Makan & Minum';
  if (/bensin|pertalite|pertamax|solar|ojek|gojek|grab|maxim|parkir|angkot|tol/.test(lower)) return 'Transportasi / Bensin';
  if (/servis|oli|ban|tambal|bengkel|motor|cuci motor/.test(lower)) return 'Servis Kendaraan';
  if (/listrik|pln|token|air|pdam|tagihan|iuran|kos/.test(lower)) return 'Tagihan / Listrik';
  if (/obat|apotek|dokter|klinik|vitamin|sakit|rs/.test(lower)) return 'Kesehatan / Obat';
  if (/sekolah|buku|spp|print|fotokopi|alat tulis|pulpen|kuliah/.test(lower)) return 'Sekolah / Pendidikan';
  if (/cicilan|utang|bayar utang|paylater|kredit|pinjam/.test(lower)) return 'Cicilan / Utang';
  if (/nonton|bioskop|game|top up|nongkrong|cafe|hiburan|netflix|spotify/.test(lower)) return 'Hiburan / Nongkrong';
  if (/belanja|sabun|shampoo|beras|minyak|indomaret|alfamart|pasar|skincare/.test(lower)) return 'Belanja Harian';
  return 'Lainnya';
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

// ===== HELPER TELEGRAM =====
async function sendTelegramMessage(token, chatId, text, replyMarkup = null) {
  const url = `[https://api.telegram.org/bot$](https://api.telegram.org/bot$){token}/sendMessage`;
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

async function editTelegramMessage(token, chatId, messageId, text, replyMarkup = null) {
  if (!messageId) {
    return sendTelegramMessage(token, chatId, text, replyMarkup);
  }
  const url = `[https://api.telegram.org/bot$](https://api.telegram.org/bot$){token}/editMessageText`;
  const payload = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (!errText.includes('message is not modified')) {
      return sendTelegramMessage(token, chatId, text, replyMarkup);
    }
  }
}

async function answerCallbackQuery(token, callbackQueryId, text = '') {
  const url = `[https://api.telegram.org/bot$](https://api.telegram.org/bot$){token}/answerCallbackQuery`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text: text || undefined
    })
  });
}

function getMainReplyKeyboard(isOwner = false) {
  const rows = [
    [{ text: '🔑 Kode Sync Saya' }, { text: '📊 Cek Antrean' }],
    [{ text: '💸 Catat Cepat' }, { text: '🧾 Cara Scan Struk' }],
    [{ text: '🏷️ 12 Kategori' }, { text: '❓ Bantuan' }],
    [{ text: '👑 Owner' }]
  ];
  return {
    keyboard: rows,
    resize_keyboard: true,
    is_persistent: true
  };
}

function getRealtimeClockParts() {
  const now = new Date();
  const fmtTime = (tz) =>
    new Intl.DateTimeFormat('id-ID', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(now).replace(/\./g, ':');

  const wib = fmtTime('Asia/Jakarta');
  const wita = fmtTime('Asia/Makassar');
  const wit = fmtTime('Asia/Jayapura');

  const dateFull = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(now);

  const hour = Number(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    hour: 'numeric',
    hour12: false
  }).format(now));

  let greeting = 'Selamat Malam 🌙';
  if (hour >= 4 && hour < 11) greeting = 'Selamat Pagi ☀️';
  else if (hour >= 11 && hour < 15) greeting = 'Selamat Siang 🌤️';
  else if (hour >= 15 && hour < 18) greeting = 'Selamat Sore 🌇';

  return { wib, wita, wit, dateFull, greeting };
}

async function buildMainMenuText(chatId, env, model) {
  const { wib, wita, wit, dateFull, greeting } = getRealtimeClockParts();
  const kv = getKvBinding(env);
  let txCount = 0;
  let txTotal = 0;
  let lastItem = '-';
  try {
    const raw = kv ? await kv.get(`pending:${chatId}`) : null;
    const list = raw ? JSON.parse(raw) : [];
    if (Array.isArray(list) && list.length > 0) {
      txCount = list.length;
      txTotal = list.reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const last = list[list.length - 1];
      lastItem = `${escapeHtml(last.title)} (Rp${new Intl.NumberFormat('id-ID').format(Math.round(Number(last.amount) || 0))})`;
    }
  } catch {}
  const rp = new Intl.NumberFormat('id-ID').format(Math.round(txTotal));
  const aiReady = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
  const kvReady = Boolean(kv);
  const r2Ready = Boolean(env.MEDIA_BUCKET);
  const sb = getSupabaseConfig(env);

  return (
    `💎 <b>IAN Finance Bot — Pusat Kendali</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${greeting}\n` +
    `🕒 <b>WIB:</b> <code>${wib}</code> | <b>WITA:</b> <code>${wita}</code> | <b>WIT:</b> <code>${wit}</code>\n` +
    `📅 <b>Tanggal:</b> ${escapeHtml(dateFull)}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 <b>Info Akun &amp; Sync</b>\n` +
    `• <b>Kode Sync Anda:</b> <code>${chatId}</code>\n` +
    `• <b>Antrean Pending:</b> ${txCount} item (<b>Rp${rp}</b>)\n` +
    `• <b>Catatan Terakhir:</b> ${lastItem}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `⚙️ <b>Status Sistem</b>\n` +
    `• <b>Gemini AI &amp; OCR:</b> ${aiReady ? '🟢 Aktif' : '🔴 Offline'}\n` +
    `• <b>KV Antrean:</b> ${kvReady ? '🟢 Terhubung' : '🔴 Terputus'}\n` +
    `• <b>R2 Media:</b> ${r2Ready ? '🟢 Terhubung' : '🔴 Offline'}\n` +
    `• <b>Supabase:</b> ${sb.hasSecretKey || sb.hasPublishableKey ? '🟢 Terhubung' : '🟡 Dasar'}\n` +
    `• <b>Model AI:</b> <code>${escapeHtml(model)}</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `⚡ <b>Akses Cepat</b>\n` +
    `• Catat teks: <code>kopi 15rb</code> / <code>bensin 25rb</code>\n` +
    `• Kirim <b>foto struk belanja</b> → OCR otomatis\n` +
    `• Tanya AI: <code>/tanya cara hemat uang</code>\n` +
    `• Cek statistik: <code>/stats</code> | Batal terakhir: <code>/undo</code>\n\n` +
    `👇 <i>Pilih menu di bawah (otomatis update di tempat):</i>`
  );
}

function getMainInlineKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🔄 Refresh Jam & Status', callback_data: 'menu_home' }
      ],
      [
        { text: '💸 Catat & Scan', callback_data: 'hub_catat' },
        { text: '📊 Antrean & Stats', callback_data: 'hub_queue' }
      ],
      [
        { text: '🤖 Tanya AI & Kalkulator', callback_data: 'hub_ai' },
        { text: '🏷️ 12 Kategori', callback_data: 'menu_categories' }
      ],
      [
        { text: '📱 Fitur & Akses App', callback_data: 'hub_app' },
        { text: '🔑 Kode Sync Saya', callback_data: 'menu_id' }
      ],
      [
        { text: '❓ Panduan & Tips', callback_data: 'hub_help' },
        { text: '👑 Owner & Dev', callback_data: 'menu_owner' }
      ]
    ]
  };
}

const AI_TIPS = [
  'Sisihkan 20% pemasukan di awal bulan untuk tabungan sebelum dipakai belanja.',
  'Gunakan aturan 50/30/20: 50% kebutuhan pokok, 30% keinginan, 20% tabungan atau cicilan.',
  'Catat jajan kecil di bawah Rp20.000 — biasanya ini penyebab terbesar saldo cepat habis.',
  'Simpan struk belanja atau langsung foto ke bot ini agar tidak lupa nominalnya.',
  'Tentukan batas anggaran mingguan khusus jajan/ngemil supaya lebih mudah dikontrol.',
  'Bayar tagihan tetap (listrik, kuota, wifi) di tanggal yang sama setiap bulan.',
  'Sebelum beli barang non-kebutuhan, coba tunggu 24 jam untuk cek apakah memang perlu.',
  'Cek grafik 6 bulan di Dashboard IAN Finance agar tahu bulan mana yang paling boros.'
];

const QUICK_TEMPLATES = {
  tpl_jajan: { label: 'Jajan / Ngemil', contoh: ['jajan momoyo 15rb', 'beli seblak 12rb', 'es boba 18rb', 'gorengan 10rb'] },
  tpl_makan: { label: 'Makan & Minum', contoh: ['makan siang 20rb', 'kopi susu 15rb', 'nasi padang 25rb', 'ayam geprek 18rb'] },
  tpl_trans: { label: 'Transportasi / Bensin', contoh: ['isi bensin 25rb', 'parkir motor 5rb', 'ojek online 15rb', 'tol 20rb'] },
  tpl_kuota: { label: 'Pulsa / Kuota / Wifi', contoh: ['beli kuota 35rb', 'isi pulsa 20rb', 'bayar wifi 150rb'] },
  tpl_tagihan: { label: 'Tagihan / Listrik', contoh: ['token listrik 100rb', 'bayar listrik 150rb', 'air pdam 50rb'] },
  tpl_belanja: { label: 'Belanja Harian', contoh: ['belanja indomaret 45rb', 'beli sabun 25rb', 'beli beras 70rb'] }
};

function getBackKeyboard(extraRows = []) {
  return {
    inline_keyboard: [
      ...extraRows,
      [{ text: '⬅️ Kembali ke Menu Utama', callback_data: 'menu_home' }]
    ]
  };
}

const DEFAULT_OWNER_CHAT_ID = '7334836777';

function isOwnerChat(chatId, env) {
  const ownerId = String(env.OWNER_CHAT_ID || DEFAULT_OWNER_CHAT_ID).trim();
  return String(chatId) === ownerId;
}

async function downloadTelegramFileAsBase64(token, fileId) {
  const infoRes = await fetch(`[https://api.telegram.org/bot$](https://api.telegram.org/bot$){token}/getFile?file_id=${encodeURIComponent(fileId)}`);
  if (!infoRes.ok) throw new Error('Gagal mengambil info file dari Telegram.');
  const infoJson = await infoRes.json();
  const filePath = infoJson?.result?.file_path;
  if (!filePath) throw new Error('File path Telegram tidak ditemukan.');

  const fileRes = await fetch(`[https://api.telegram.org/file/bot$](https://api.telegram.org/file/bot$){token}/${filePath}`);
  if (!fileRes.ok) throw new Error('Gagal mengunduh gambar dari Telegram.');
  const buf = await fileRes.arrayBuffer();
  const lower = filePath.toLowerCase();
  let mimeType = 'image/jpeg';
  if (lower.endsWith('.png')) mimeType = 'image/png';
  else if (lower.endsWith('.webp')) mimeType = 'image/webp';

  return {
    base64: arrayBufferToBase64(buf),
    mimeType
  };
}

function parseQuickTransaction(text) {
  const lower = text.toLowerCase();
  const amountMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(rb|k|ribu|jt|juta)?\b/);
  let amount = 0;
  let note = text.trim();

  if (amountMatch) {
    let rawNum = amountMatch[1].replace(/\./g, '').replace(',', '.');
    if (amountMatch[1].includes('.') && (amountMatch[2] === 'jt' || amountMatch[2] === 'juta')) {
      rawNum = amountMatch[1];
    }
    let num = parseFloat(rawNum);
    const unit = amountMatch[2] || '';
    if (unit === 'rb' || unit === 'k' || unit === 'ribu') num *= 1000;
    else if (unit === 'jt' || unit === 'juta') num *= 1000000;
    else if (num > 0 && num < 1000) num *= 1000;
    amount = Math.round(num);
    note = text.replace(amountMatch[0], '').replace(/\s{2,}/g, ' ').trim();
  }

  const category = normalizeCategory(lower);

  return {
    id: crypto.randomUUID(),
    type: 'expense',
    title: note || text.trim(),
    amount,
    category,
    date: getJakartaDateString(),
    source: 'telegram'
  };
}

// Fallback AI ketat untuk mem-parsing pesan Telegram yang tidak masuk regex
async function parseTelegramWithAI(text, env, model) {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.length < 10) return null;

  const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const sysPrompt = [
    'Kamu adalah parser transaksi pengeluaran untuk aplikasi IAN Finance.',
    'ATURAN KETAT (ANTI-SLOP / ANTI-NGACOR):',
    '1. Ubah teks user menjadi SATU objek JSON valid tanpa teks tambahan.',
    '2. Pilih "category" HANYA dari daftar persis ini: ' + APP_CATEGORIES.join(' | '),
    '3. Jangan mengarang nominal. Jika nominal tidak jelas, isi "amount": 0.',
    '4. Format JSON wajib: {"title":"...","amount":0,"category":"..."}'
  ].join('\n');

  const body = {
    systemInstruction: { parts: [{ text: sysPrompt }] },
    contents: [{ role: 'user', parts: [{ text }] }],
    generationConfig: {
      temperature: 0.05,
      maxOutputTokens: 120,
      responseMimeType: 'application/json'
    }
  };

  try {
    let { upstream, data } = await callGemini(endpoint, body, 8000);
    if (!upstream.ok && upstream.status === 400 && body.generationConfig.responseMimeType) {
      delete body.generationConfig.responseMimeType;
      ({ upstream, data } = await callGemini(endpoint, body, 8000));
    }
    if (!upstream.ok) return null;
    const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    const cleaned = sanitizeSlopOutput(raw, true);
    const parsed = JSON.parse(cleaned);
    const validCat = normalizeCategory(parsed.category);
    const amount = Number(parsed.amount) > 0 ? Math.round(Number(parsed.amount)) : 0;
    if (amount <= 0) return null;
    return {
      id: crypto.randomUUID(),
      type: 'expense',
      title: String(parsed.title || text).trim().slice(0, 64),
      amount,
      category: validCat,
      date: getJakartaDateString(),
      source: 'telegram'
    };
  } catch {
    return null;
  }
}

// OCR Struk Foto di Telegram via Gemini Vision (Anti-Slop + 12 Kategori Resmi)
async function scanReceiptImageWithAI(base64, mimeType, caption, env, model) {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.length < 10) {
    throw new Error('GEMINI_API_KEY belum diset di Cloudflare Secrets.');
  }

  const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const sysPrompt = [
    'Kamu adalah OCR Struk Belanja untuk aplikasi IAN Finance.',
    'ATURAN ANTI-SLOP (WAJIB):',
    '1. Jangan mengarang nominal, tanggal, nama toko, atau kategori yang tidak terlihat jelas pada gambar.',
    '2. Jika nominal total tidak terbaca, isi "amount": 0.',
    '3. Pilih "category" HANYA dari salah satu dari 12 kategori resmi ini: ' + APP_CATEGORIES.join(' | '),
    '4. Kembalikan HANYA SATU objek JSON valid tanpa teks tambahan, tanpa penjelasan, tanpa markdown.',
    '5. Format JSON wajib: {"merchant":"...","date":"DD/MM/YYYY","amount":0,"category":"..."}'
  ].join('\n');

  const body = {
    systemInstruction: { parts: [{ text: sysPrompt }] },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: caption
              ? `Baca struk ini. Catatan tambahan user: ${caption}. Kembalikan HANYA JSON valid.`
              : 'Baca struk belanja ini dan kembalikan HANYA JSON valid sesuai format.'
          },
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: base64
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.05,
      maxOutputTokens: 200,
      responseMimeType: 'application/json'
    }
  };

  let { upstream, data } = await callGemini(endpoint, body, 15000);
  if (!upstream.ok && upstream.status === 400 && body.generationConfig.responseMimeType) {
    delete body.generationConfig.responseMimeType;
    ({ upstream, data } = await callGemini(endpoint, body, 15000));
  }
  if (!upstream.ok) {
    throw new Error(data?.error?.message || `Gemini OCR error (HTTP ${upstream.status})`);
  }

  const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  const cleaned = sanitizeSlopOutput(raw, true);
  const parsed = JSON.parse(cleaned);
  const amount = Number(parsed.amount) > 0 ? Math.round(Number(parsed.amount)) : 0;
  const merchant = String(parsed.merchant || caption || 'Struk Belanja').trim().slice(0, 64);
  const category = normalizeCategory(parsed.category || merchant);
  const dateStr = /^\d{2}\/\d{2}\/\d{4}$/.test(String(parsed.date || '').trim())
    ? String(parsed.date).trim()
    : getJakartaDateString();

  return {
    id: crypto.randomUUID(),
    type: 'expense',
    title: merchant,
    amount,
    category,
    date: dateStr,
    source: 'telegram_ocr'
  };
}

async function handleMenuAction(action, chatId, env, model, messageId = null) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const owner = isOwnerChat(chatId, env);
  const kv = getKvBinding(env);
  const kvKey = `pending:${chatId}`;
  const respond = (text, markup) =>
    messageId
      ? editTelegramMessage(token, chatId, messageId, text, markup)
      : sendTelegramMessage(token, chatId, text, markup);

  if (action === 'menu_home') {
    await respond(await buildMainMenuText(chatId, env, model), getMainInlineKeyboard());
    return;
  }

  // ===== HUB 1: CATAT & SCAN =====
  if (action === 'hub_catat') {
    await respond(
      `💸 <b>Menu Catat &amp; Scan Transaksi</b>\n\n` +
      `Pilih cara mencatat pengeluaran yang paling cepat:\n` +
      `• Ketik langsung (contoh: <code>jajan momoyo 15rb</code>)\n` +
      `• Kirim <b>foto struk belanja</b> ke chat ini\n` +
      `• Atau pilih template cepat di bawah ini:`,
      getBackKeyboard([
        [{ text: '💸 Catat Cepat', callback_data: 'menu_quick' }, { text: '🧾 Cara Scan Struk', callback_data: 'menu_scan' }],
        [{ text: '🍿 Template Jajan', callback_data: 'tpl_jajan' }, { text: '🍽️ Template Makan', callback_data: 'tpl_makan' }],
        [{ text: '⛽ Template Bensin', callback_data: 'tpl_trans' }, { text: '📶 Template Kuota', callback_data: 'tpl_kuota' }],
        [{ text: '💡 Template Tagihan', callback_data: 'tpl_tagihan' }, { text: '🛒 Template Belanja', callback_data: 'tpl_belanja' }]
      ])
    );
    return;
  }

  if (QUICK_TEMPLATES[action]) {
    const t = QUICK_TEMPLATES[action];
    await respond(
      `📝 <b>Template: ${t.label}</b>\n\n` +
      `Tinggal salin atau ketik langsung di chat:\n` +
      t.contoh.map((c) => `• <code>${c}</code>`).join('\n') +
      `\n\nBot otomatis mengenali nominal &amp; memasukkannya ke kategori <b>${t.label}</b>.`,
      {
        inline_keyboard: [
          [{ text: '⬅️ Kembali ke Catat & Scan', callback_data: 'hub_catat' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  // ===== HUB 2: ANTREAN & STATISTIK =====
  if (action === 'hub_queue') {
    const raw = kv ? await kv.get(kvKey) : null;
    const list = raw ? JSON.parse(raw) : [];
    const total = list.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const rp = new Intl.NumberFormat('id-ID').format(Math.round(total));
    await respond(
      `📊 <b>Pusat Antrean &amp; Statistik Sync</b>\n\n` +
      `• <b>Transaksi Pending:</b> ${list.length} item\n` +
      `• <b>Total Nominal:</b> Rp${rp}\n\n` +
      `Kelola antrean sebelum disinkronkan ke aplikasi:`,
      getBackKeyboard([
        [{ text: '📋 Lihat Daftar', callback_data: 'menu_queue' }, { text: '📈 Statistik Kategori', callback_data: 'menu_stats' }],
        [{ text: '↩️ Hapus Terakhir', callback_data: 'menu_delete_last' }, { text: '🗑️ Kosongkan Semua', callback_data: 'menu_clear_queue' }]
      ])
    );
    return;
  }

  if (action === 'menu_stats') {
    const raw = kv ? await kv.get(kvKey) : null;
    const list = raw ? JSON.parse(raw) : [];
    if (!list.length) {
      await respond(
        `📈 <b>Statistik Antrean Pending</b>\n\n` +
        `Belum ada transaksi di antrean sync Anda. Ketik pengeluaran atau kirim foto struk untuk mulai!`,
        getBackKeyboard([
          [{ text: '💸 Buka Catat Cepat', callback_data: 'hub_catat' }]
        ])
      );
      return;
    }
    let totalAmount = 0;
    const byCat = {};
    for (const tx of list) {
      const amt = Number(tx.amount) || 0;
      totalAmount += amt;
      const cat = tx.category || 'Lainnya';
      byCat[cat] = (byCat[cat] || 0) + amt;
    }
    const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const fmt = (n) => new Intl.NumberFormat('id-ID').format(Math.round(n));
    const lines = sorted.map(([c, v]) => {
      const pct = totalAmount > 0 ? Math.round((v / totalAmount) * 100) : 0;
      return `• <b>${escapeHtml(c)}</b>: Rp${fmt(v)} (${pct}%)`;
    });
    await respond(
      `📈 <b>Statistik Antrean Pending</b>\n\n` +
      `• <b>Total Item:</b> ${list.length}\n` +
      `• <b>Total Nominal:</b> Rp${fmt(totalAmount)}\n\n` +
      `<b>Rincian per Kategori:</b>\n${lines.join('\n')}`,
      {
        inline_keyboard: [
          [{ text: '📋 Lihat Daftar', callback_data: 'menu_queue' }, { text: '↩️ Hapus Terakhir', callback_data: 'menu_delete_last' }],
          [{ text: '⬅️ Kembali ke Antrean', callback_data: 'hub_queue' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  if (action === 'menu_delete_last') {
    const raw = kv ? await kv.get(kvKey) : null;
    const list = raw ? JSON.parse(raw) : [];
    if (!list.length) {
      await respond(`↩️ <b>Antrean Kosong</b>\n\nTidak ada transaksi terakhir untuk dihapus.`, getBackKeyboard());
      return;
    }
    const removed = list.pop();
    if (kv) {
      if (list.length) await kv.put(kvKey, JSON.stringify(list));
      else await kv.delete(kvKey);
      await mirrorQueueToR2(env, chatId, list);
    }
    const rp = new Intl.NumberFormat('id-ID').format(removed.amount || 0);
    await respond(
      `↩️ <b>Transaksi Terakhir Dihapus</b>\n\n` +
      `• <b>Item:</b> ${escapeHtml(removed.title)}\n` +
      `• <b>Nominal:</b> Rp${rp}\n` +
      `• <b>Sisa Antrean:</b> ${list.length} transaksi`,
      {
        inline_keyboard: [
          [{ text: '⬅️ Kembali ke Antrean', callback_data: 'hub_queue' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  // ===== HUB 3: TANYA AI, TIPS & KALKULATOR =====
  if (action === 'hub_ai') {
    await respond(
      `🤖 <b>Asisten AI &amp; Alat Bantu Keuangan</b>\n\n` +
      `• Tanya apa saja ke AI: ketik <code>/tanya pertanyaan kamu</code>\n` +
      `• Tips hemat harian otomatis\n` +
      `• Panduan cepat rumus 50/30/20`,
      getBackKeyboard([
        [{ text: '💡 Tips Hemat Acak', callback_data: 'menu_tip' }, { text: '📐 Rumus 50/30/20', callback_data: 'menu_503020' }],
        [{ text: '🧠 Cara Pakai /tanya', callback_data: 'menu_ask_help' }]
      ])
    );
    return;
  }

  if (action === 'menu_tip') {
    const tip = AI_TIPS[Math.floor(Math.random() * AI_TIPS.length)];
    await respond(
      `💡 <b>Tips Keuangan Hari Ini</b>\n\n${tip}`,
      {
        inline_keyboard: [
          [{ text: '🔄 Tips Lainnya', callback_data: 'menu_tip' }],
          [{ text: '⬅️ Kembali ke AI & Alat', callback_data: 'hub_ai' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  if (action === 'menu_503020') {
    await respond(
      `📐 <b>Rumus Mengatur Uang 50 / 30 / 20</b>\n\n` +
      `• <b>50% Kebutuhan Pokok</b> — makan, bensin, kuota, listrik, sekolah\n` +
      `• <b>30% Keinginan</b> — jajan, ngopi, hiburan, nongkrong\n` +
      `• <b>20% Tabungan &amp; Cicilan</b> — dana darurat, target tabungan, bayar utang\n\n` +
      `Contoh pemasukan <b>Rp1.000.000</b>:\n` +
      `• Pokok: Rp500.000\n• Keinginan: Rp300.000\n• Tabungan: Rp200.000`,
      {
        inline_keyboard: [
          [{ text: '⬅️ Kembali ke AI & Alat', callback_data: 'hub_ai' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  if (action === 'menu_ask_help') {
    await respond(
      `🧠 <b>Cara Tanya Asisten AI di Telegram</b>\n\n` +
      `Ketik <code>/tanya</code> diikuti pertanyaan kamu. Contoh:\n` +
      `• <code>/tanya cara hemat uang jajan 20rb sehari</code>\n` +
      `• <code>/tanya bedanya kebutuhan dan keinginan</code>\n` +
      `• <code>/tanya dimana letak tombol scan struk</code>\n\n` +
      `Jawaban dibuat santai, ringkas, dan tidak kaku (anti-slop).`,
      {
        inline_keyboard: [
          [{ text: '⬅️ Kembali ke AI & Alat', callback_data: 'hub_ai' }],
          [{ text: '🏠 Menu Utama', callback_data: 'menu_home' }]
        ]
      }
    );
    return;
  }

  // ===== HUB 4: FITUR & AKSES APLIKASI =====
  if (action === 'hub_app') {
    await respond(
      `📱 <b>Akses Langsung Aplikasi IAN Finance</b>\n\n` +
      `• <b>Kode Sync Anda:</b> <code>${chatId}</code>\n` +
      `• <b>Bot Resmi:</b> @IANFintechBot\n` +
      `• <b>Endpoint Worker:</b> <code>ian-finance-apk.y4nnluweh.workers.dev</code>`,
      getBackKeyboard([
        [{ text: '🤖 Daftar Fitur App', callback_data: 'menu_features' }],
        [{ text: '🌐 Buka Aplikasi Utama', url: '[https://y4nnluweh-prog.github.io/IAN-Finance-apk/](https://y4nnluweh-prog.github.io/IAN-Finance-apk/)' }],
        [{ text: '🖥️ Demo Fullscreen', url: '[https://y4nnluweh-prog.github.io/IAN-Finance-apk/fullscreen-demo.html](https://y4nnluweh-prog.github.io/IAN-Finance-apk/fullscreen-demo.html)' }],
        [{ text: '📦 Repository GitHub', url: '[https://github.com/y4nnluweh-prog/IAN-Finance-apk](https://github.com/y4nnluweh-prog/IAN-Finance-apk)' }]
      ])
    );
    return;
  }

  // ===== HUB 5: PANDUAN & TIPS =====
  if (action === 'hub_help') {
    await respond(
      `❓ <b>Pusat Panduan &amp; Bantuan</b>\n\n` +
      `Pilih topik panduan yang ingin dilihat:`,
      getBackKeyboard([
        [{ text: '📖 Semua Perintah', callback_data: 'menu_help' }, { text: '🔑 Cara Sync', callback_data: 'menu_id' }],
        [{ text: '🧾 Cara Scan Struk', callback_data: 'menu_scan' }, { text: '🏷️ 12 Kategori', callback_data: 'menu_categories' }]
      ])
    );
    return;
  }

  if (action === 'menu_id') {
    await respond(
      `🔑 <b>Kode Aktivasi Telegram Anda</b>\n\n` +
      `<code>${chatId}</code>\n\n` +
      `<b>Cara Menghubungkan:</b>\n` +
      `1. Buka aplikasi <b>IAN Finance</b>\n` +
      `2. Masuk ke menu <b>Profil → Telegram Ai Sync</b>\n` +
      `3. Tempel kode di atas lalu tekan <b>Simpan Koneksi</b>\n\n` +
      `Cukup 1 kali saja — setelah terhubung, semua transaksi &amp; hasil scan struk otomatis tersinkronisasi.`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_queue') {
    const raw = kv ? await kv.get(kvKey) : null;
    const list = raw ? JSON.parse(raw) : [];
    if (!list.length) {
      await respond(
        `📊 <b>Antrean Sync Kosong</b>\n\n` +
        `Belum ada transaksi yang menunggu disinkronkan ke aplikasi IAN Finance.\n` +
        `Ketik transaksi baru atau kirim foto struk untuk mulai mencatat!`,
        getBackKeyboard([
          [{ text: '💸 Cara Catat Cepat', callback_data: 'menu_quick' }]
        ])
      );
      return;
    }
    const lines = list.slice(-10).map((t, i) => {
      const rp = new Intl.NumberFormat('id-ID').format(t.amount || 0);
      return `${i + 1}. <b>${escapeHtml(t.title)}</b> — Rp${rp} (<i>${escapeHtml(t.category)}</i>)`;
    });
    await respond(
      `📊 <b>Antrean Menunggu Sync (${list.length})</b>\n\n${lines.join('\n')}\n\n` +
      `Buka aplikasi <b>IAN Finance</b> untuk otomatis menarik semua data ini.`,
      getBackKeyboard([
        [{ text: '🔄 Refresh Antrean', callback_data: 'menu_queue' }, { text: '🗑️ Hapus Antrean', callback_data: 'menu_clear_queue' }]
      ])
    );
    return;
  }

  if (action === 'menu_clear_queue') {
    if (kv) {
      await kv.delete(kvKey);
      await mirrorQueueToR2(env, chatId, []);
    }
    await respond(
      `🗑️ <b>Antrean Berhasil Dikosongkan</b>\n\n` +
      `Semua transaksi yang belum tersinkron telah dihapus dari antrean bot.`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_scan') {
    await respond(
      `🧾 <b>Scan Struk Belanja via Telegram (OCR AI)</b>\n\n` +
      `1. Foto struk belanja dengan pencahayaan terang (pastikan total harga terlihat jelas).\n` +
      `2. Kirim foto langsung ke chat bot ini (boleh tambah caption bila perlu).\n` +
      `3. Bot otomatis membaca <b>nama toko, nominal, tanggal</b>, dan memilih <b>12 kategori resmi</b>.\n` +
      `4. Transaksi langsung masuk ke antrean sync <b>IAN Finance</b>!`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_quick') {
    await respond(
      `💸 <b>Catat Transaksi Cepat (Otomatis Sync)</b>\n\n` +
      `Cukup ketik langsung di chat ini dengan format singkat:\n` +
      `• <code>jajan momoyo 15rb</code> → Jajan / Ngemil\n` +
      `• <code>isi bensin 25rb</code> → Transportasi / Bensin\n` +
      `• <code>beli kuota 35rb</code> → Pulsa / Kuota / Wifi\n` +
      `• <code>bayar wifi 150rb</code> → Pulsa / Kuota / Wifi\n` +
      `• <code>bayar listrik 100rb</code> → Tagihan / Listrik\n` +
      `• <code>makan siang 20rb</code> → Makan &amp; Minum\n\n` +
      `Setiap pesan otomatis diproses ke antrean sync dan langsung masuk ke aplikasi saat dibuka.`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_categories') {
    await respond(
      `🏷️ <b>12 Kategori Resmi IAN Finance</b>\n\n` +
      APP_CATEGORIES.map((c, i) => `${i + 1}. ${c}`).join('\n') +
      `\n\nBot dan OCR struk otomatis mencocokkan transaksi ke kategori di atas.`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_features') {
    await respond(
      `🤖 <b>Ringkasan Fitur Aplikasi IAN Finance</b>\n\n` +
      `• <b>Dashboard Utama</b> — saldo, arus kas, grafik 6 bulan &amp; transaksi terbaru\n` +
      `• <b>Scan Struk Kamera / Galeri</b> — OCR otomatis di tengah bawah dock\n` +
      `• <b>Asisten Keuangan AI</b> — analisis catatan keuangan berbasis Gemini AI\n` +
      `• <b>Akun &amp; Dompet</b> — kelola Tunai, Bank, E-Wallet, dan Tabungan\n` +
      `• <b>Cicilan, Utang &amp; Servis Kendaraan</b> — lengkap dengan pengingat\n` +
      `• <b>Target Tabungan &amp; Anggaran</b> — pantau progres bulanan\n` +
      `• <b>Laporan PDF &amp; Backup JSON</b> — ekspor dan pulihkan data kapan saja\n` +
      `• <b>Keamanan PIN 6 Digit</b> — plus Mode Terang / Gelap`,
      getBackKeyboard([
        [{ text: '🌐 Buka Demo Aplikasi', url: '[https://y4nnluweh-prog.github.io/IAN-Finance-apk](https://y4nnluweh-prog.github.io/IAN-Finance-apk)' }]
      ])
    );
    return;
  }

  if (action === 'menu_help') {
    await respond(
      `❓ <b>Panduan Lengkap Bot</b>\n\n` +
      `<b>Perintah Cepat:</b>\n` +
      `• <code>/menu</code> — buka pusat kendali utama\n` +
      `• <code>/id</code> — lihat Kode Aktivasi Sync\n` +
      `• <code>/queue</code> — cek transaksi menunggu sync\n` +
      `• <code>/quick</code> — contoh format catat cepat\n` +
      `• <code>/scan</code> — cara kirim foto struk\n` +
      `• <code>/kategori</code> — daftar 12 kategori resmi\n` +
      `• <code>/fitur</code> — ringkasan fitur aplikasi\n` +
      `• <code>/owner</code> — kartu profil pengembang &amp; owner`,
      getBackKeyboard()
    );
    return;
  }

  if (action === 'menu_owner') {
    const ownerCard =
      `╔══════════════════════╗\n` +
      `  👑 <b>OWNER &amp; DEVELOPER CARD</b>\n` +
      `╚══════════════════════╝\n\n` +
      `🧑‍💻 <b>Nama:</b> IAN\n` +
      `📱 <b>Aplikasi:</b> IAN Finance\n` +
      `✈️ <b>Akun Owner:</b> @ianabcd\n` +
      `🆔 <b>Owner ID:</b> <code>${DEFAULT_OWNER_CHAT_ID}</code>\n` +
      `🛠️ <b>Stack:</b> HTML5 · CSS3 · JS · IndexedDB · Cloudflare Workers · Gemini AI\n` +
      `📦 <b>GitHub:</b> y4nnluweh-prog/IAN-Finance-apk`;

    const ownerButtons = [
      [{ text: '✈️ Hubungi Owner (@ianabcd)', url: '[https://t.me/ianabcd](https://t.me/ianabcd)' }],
      [{ text: '📦 Repository GitHub', url: '[https://github.com/y4nnluweh-prog/IAN-Finance-apk](https://github.com/y4nnluweh-prog/IAN-Finance-apk)' }]
    ];

    if (!owner) {
      await respond(
        ownerCard + `\n\n<i>✨ Terima kasih telah menggunakan IAN Finance!</i>`,
        getBackKeyboard(ownerButtons)
      );
      return;
    }

    const hasKey = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
    const hasKv = Boolean(kv);
    const hasR2 = Boolean(env.MEDIA_BUCKET);
    const sb = getSupabaseConfig(env);
    let totalPendingKeys = 0;
    let totalPendingTx = 0;
    try {
      const listed = kv ? await kv.list({ prefix: 'pending:' }) : { keys: [] };
      totalPendingKeys = listed.keys.length;
      for (const k of listed.keys.slice(0, 20)) {
        const raw = await kv.get(k.name);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) totalPendingTx += arr.length;
        }
      }
    } catch {}

    await respond(
      ownerCard +
      `\n\n🛠️ <b>Panel Status Server (Khusus Owner)</b>\n` +
      `• <b>Model Gemini:</b> <code>${escapeHtml(model)}</code>\n` +
      `• <b>API Key:</b> ${hasKey ? '✅ Aktif' : '❌ Belum diset'}\n` +
      `• <b>KV (${env.IAN_TX_QUEUE ? 'IAN_TX_QUEUE' : 'TX_QUEUE'}):</b> ${hasKv ? '✅ Terhubung' : '❌ Belum terhubung'}\n` +
      `• <b>R2 MEDIA_BUCKET:</b> ${hasR2 ? '✅ Terhubung' : '❌ Belum terhubung'}\n` +
      `• <b>Supabase URL:</b> <code>${escapeHtml(sb.url)}</code>\n` +
      `• <b>Supabase Keys:</b> Pub=${sb.hasPublishableKey ? '✅' : '❌'} | Sec=${sb.hasSecretKey ? '✅' : '❌'}\n` +
      `• <b>User Antrean:</b> ${totalPendingKeys}\n` +
      `• <b>Total Tx Pending:</b> ${totalPendingTx}\n` +
      `• <b>Tanggal (WIB):</b> ${getJakartaDateString()}`,
      getBackKeyboard(ownerButtons)
    );
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const model = (env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    const kv = getKvBinding(env);

    // ===== 1. HEALTH CHECK =====
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      const hasKey = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
      const hasTg = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_BOT_TOKEN.trim().length > 10);
      const hasKv = Boolean(kv);
      const hasR2 = Boolean(env.MEDIA_BUCKET);
      const hasOwner = Boolean(env.OWNER_CHAT_ID && String(env.OWNER_CHAT_ID).trim().length > 0);
      const sb = getSupabaseConfig(env);
      return jsonResponse({
        ok: true,
        service: 'IAN Finance Gemini Proxy + Telegram Sync + R2 + Supabase',
        model,
        configured: hasKey,
        telegramConfigured: hasTg,
        kvBound: hasKv,
        bindings: {
          kvNamespace: hasKv ? (env.IAN_TX_QUEUE ? 'IAN_TX_QUEUE' : 'TX_QUEUE') : null,
          kvBound: hasKv,
          r2Bucket: hasR2 ? 'MEDIA_BUCKET' : null,
          r2Bound: hasR2
        },
        supabase: {
          url: sb.url,
          jwksUrl: sb.jwksUrl,
          publishableKeyConfigured: sb.hasPublishableKey,
          secretKeyConfigured: sb.hasSecretKey
        },
        ownerConfigured: hasOwner,
        timestamp: new Date().toISOString()
      });
    }

    // ===== 1b. R2 MEDIA BUCKET (GET /media/<key>, PUT /media/<key> terproteksi) =====
    if (url.pathname.startsWith('/media/')) {
      const bucket = env.MEDIA_BUCKET;
      if (!bucket) {
        return jsonResponse({ ok: false, error: 'Binding R2 MEDIA_BUCKET belum terhubung.' }, 500);
      }
      const key = decodeURIComponent(url.pathname.slice('/media/'.length)).replace(/^\/+/, '');
      if (!key) {
        return jsonResponse({ ok: false, error: 'Key media wajib diisi.' }, 400);
      }
      if (request.method === 'GET') {
        const obj = await bucket.get(key);
        if (!obj) {
          return jsonResponse({ ok: false, error: 'Media tidak ditemukan.' }, 404);
        }
        const headers = new Headers(CORS_HEADERS);
        headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
        headers.set('Cache-Control', 'public, max-age=3600');
        return new Response(obj.body, { status: 200, headers });
      }
      if (request.method === 'PUT') {
        if (!isAuthorizedAdminRequest(request, env)) {
          return jsonResponse({ ok: false, error: 'Unauthorized: X-Worker-Secret atau Bearer SUPABASE_SECRET_KEY diperlukan.' }, 401);
        }
        const contentType = request.headers.get('Content-Type') || 'application/octet-stream';
        const bodyBuf = await request.arrayBuffer();
        await bucket.put(key, bodyBuf, { httpMetadata: { contentType } });
        return jsonResponse({ ok: true, key, size: bodyBuf.byteLength, contentType });
      }
      return jsonResponse({ ok: false, error: 'Method tidak diizinkan.' }, 405);
    }

    // ===== 1c. SUPABASE CONFIG & AUDIT ENDPOINT =====
    if (url.pathname === '/supabase/config' && request.method === 'GET') {
      const sb = getSupabaseConfig(env);
      return jsonResponse({
        ok: true,
        url: sb.url,
        jwksUrl: sb.jwksUrl,
        publishableKeyConfigured: sb.hasPublishableKey,
        secretKeyConfigured: sb.hasSecretKey
      });
    }

    if (url.pathname === '/supabase/audit' && request.method === 'POST') {
      if (!isAuthorizedAdminRequest(request, env)) {
        return jsonResponse({ ok: false, error: 'Unauthorized.' }, 401);
      }
      const body = await request.json().catch(() => ({}));
      const result = await logAuditToSupabase(env, {
        event: String(body.event || 'worker_event'),
        actor: String(body.actor || 'worker'),
        meta: body.meta || {},
        created_at: new Date().toISOString()
      });
      return jsonResponse({ ok: result.ok, result }, result.ok ? 200 : 502);
    }

    // ===== 2. TELEGRAM WEBHOOK (MULTI-USER + MENU + OWNER + FOTO STRUK) =====
    if (url.pathname === '/telegram-webhook' && request.method === 'POST') {
      if (!env.TELEGRAM_BOT_TOKEN || !kv) {
        return jsonResponse({ ok: false, error: 'TELEGRAM_BOT_TOKEN atau KV (IAN_TX_QUEUE / TX_QUEUE) belum diset.' }, 500);
      }

      try {
        const update = await request.json();

        // Handle tombol Inline Keyboard
        if (update?.callback_query) {
          const cq = update.callback_query;
          const chatId = String(cq?.message?.chat?.id || cq?.from?.id || '');
          const messageId = cq?.message?.message_id || null;
          const data = String(cq?.data || '');
          await answerCallbackQuery(env.TELEGRAM_BOT_TOKEN, cq.id);
          if (chatId && data) {
            await handleMenuAction(data, chatId, env, model, messageId);
          }
          return new Response('OK', { status: 200 });
        }

        const message = update?.message;
        if (!message) {
          return new Response('OK', { status: 200 });
        }

        const chatId = String(message.chat.id);
        const owner = isOwnerChat(chatId, env);

        // Handle Scan Struk dari FOTO atau DOKUMEN GAMBAR di Telegram
        const photoArr = Array.isArray(message.photo) ? message.photo : [];
        const isImageDoc = Boolean(message.document && /^image\//i.test(message.document.mime_type || ''));
        if (photoArr.length > 0 || isImageDoc) {
          const fileId = photoArr.length > 0 ? photoArr[photoArr.length - 1].file_id : message.document.file_id;
          const caption = String(message.caption || '').trim();

          await sendTelegramMessage(
            env.TELEGRAM_BOT_TOKEN,
            chatId,
            `🔎 Sedang membaca struk belanja... Mohon tunggu sebentar.`
          );

          try {
            const { base64, mimeType } = await downloadTelegramFileAsBase64(env.TELEGRAM_BOT_TOKEN, fileId);
            const tx = await scanReceiptImageWithAI(base64, mimeType, caption, env, model);

            if (!tx || tx.amount <= 0) {
              await sendTelegramMessage(
                env.TELEGRAM_BOT_TOKEN,
                chatId,
                `⚠️ Nominal total pada struk belum terbaca jelas. Coba foto ulang di tempat terang atau catat manual (contoh: <code>belanja 25rb</code>).`,
                getMainInlineKeyboard(owner)
              );
              return new Response('OK', { status: 200 });
            }

            const kvKey = `pending:${chatId}`;
            const existingRaw = await kv.get(kvKey);
            const existingList = existingRaw ? JSON.parse(existingRaw) : [];
            existingList.push(tx);
            await kv.put(kvKey, JSON.stringify(existingList));
            await mirrorQueueToR2(env, chatId, existingList);

            const rupiah = new Intl.NumberFormat('id-ID').format(tx.amount);
            await sendTelegramMessage(
              env.TELEGRAM_BOT_TOKEN,
              chatId,
              `✅ <b>Struk Berhasil Discan & Dicatat!</b>\n\n` +
              `• <b>Toko/Item:</b> ${escapeHtml(tx.title)}\n` +
              `• <b>Nominal:</b> Rp${rupiah}\n` +
              `• <b>Kategori:</b> ${escapeHtml(tx.category)}\n` +
              `• <b>Tanggal:</b> ${escapeHtml(tx.date)}\n\n` +
              `Siap disinkronkan ke aplikasi IAN Finance!`,
              getMainInlineKeyboard(owner)
            );
          } catch (err) {
            await sendTelegramMessage(
              env.TELEGRAM_BOT_TOKEN,
              chatId,
              `❌ Gagal membaca struk: ${escapeHtml(err?.message || 'Terjadi kesalahan.')}`,
              getMainInlineKeyboard(owner)
            );
          }
          return new Response('OK', { status: 200 });
        }

        if (!message.text) {
          return new Response('OK', { status: 200 });
        }

        const text = message.text.trim();

        // Command & tombol Menu Reply Keyboard
        if (text === '/start' || text === '/menu') {
          await sendTelegramMessage(
            env.TELEGRAM_BOT_TOKEN,
            chatId,
            `Halo! Selamat datang di <b>IAN Finance Bot</b>.\n\n` +
            `<b>Kode Aktivasi Telegram Anda:</b> <code>${chatId}</code>\n\n` +
            `Masukkan kode di atas ke menu <b>Profil → Telegram Ai Sync</b> di aplikasi IAN Finance.\n` +
            `Anda bisa langsung mengetik pengeluaran atau mengirim <b>foto struk belanja</b>!`,
            getMainReplyKeyboard(owner)
          );
          await sendTelegramMessage(
            env.TELEGRAM_BOT_TOKEN,
            chatId,
            await buildMainMenuText(chatId, env, model),
            getMainInlineKeyboard()
          );
          return new Response('OK', { status: 200 });
        }

        if (text === '/id' || text === '🔑 Kode Sync Saya') {
          await handleMenuAction('menu_id', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/queue' || text === '/cek' || text === '📊 Cek Antrean') {
          await handleMenuAction('menu_queue', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/scan' || text === '🧾 Cara Scan Struk') {
          await handleMenuAction('menu_scan', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/help' || text === '❓ Bantuan') {
          await handleMenuAction('menu_help', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/quick' || text === '💸 Catat Cepat') {
          await handleMenuAction('menu_quick', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/kategori' || text === '🏷️ 12 Kategori') {
          await handleMenuAction('menu_categories', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/fitur' || text === '🤖 Fitur Aplikasi') {
          await handleMenuAction('menu_features', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/stats' || text === '/statistik') {
          await handleMenuAction('menu_stats', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/undo' || text === '/batal') {
          await handleMenuAction('menu_delete_last', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/tips' || text === '/tip') {
          await handleMenuAction('menu_tip', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text === '/app' || text === '/link') {
          await handleMenuAction('hub_app', chatId, env, model);
          return new Response('OK', { status: 200 });
        }
        if (text.startsWith('/tanya ') || text.startsWith('/ai ')) {
          const question = text.replace(/^\/(tanya|ai)\s+/i, '').trim();
          const apiKey = env.GEMINI_API_KEY?.trim();
          if (!apiKey || apiKey.length < 10) {
            await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, chatId, 'Maaf, Asisten AI belum aktif (API Key belum diset).', getBackKeyboard());
            return new Response('OK', { status: 200 });
          }
          try {
            const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const sys = [
              'Kamu adalah asisten keuangan di bot Telegram IAN Finance.',
              'Gunakan Bahasa Indonesia yang santai, ramah, jelas, dan tidak kaku seperti robot.',
              'Jangan pakai basa-basi pembuka/penutup. Jawab langsung ke inti dalam 2-5 kalimat atau poin singkat.',
              APP_KNOWLEDGE
            ].join('\n');
            const { upstream, data } = await callGemini(endpoint, {
              systemInstruction: { parts: [{ text: sys }] },
              contents: [{ role: 'user', parts: [{ text: question }] }],
              generationConfig: { temperature: 0.3, maxOutputTokens: 320 }
            }, 12000);
            const rawReply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
            const reply = sanitizeSlopOutput(rawReply, false) || 'Maaf, jawaban belum bisa dimuat. Coba ulangi sebentar lagi.';
            await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, chatId, escapeHtml(reply), getBackKeyboard());
          } catch {
            await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, chatId, 'Koneksi ke AI lagi sibuk, coba sebentar lagi ya.', getBackKeyboard());
          }
          return new Response('OK', { status: 200 });
        }
        if (text === '/owner' || text === '👑 Owner' || text === '👑 Menu Owner') {
          await handleMenuAction('menu_owner', chatId, env, model);
          return new Response('OK', { status: 200 });
        }

        let tx = parseQuickTransaction(text);
        if (tx.amount <= 0 || tx.category === 'Lainnya') {
          const aiTx = await parseTelegramWithAI(text, env, model);
          if (aiTx) tx = aiTx;
        }

        if (tx.amount <= 0) {
          await sendTelegramMessage(
            env.TELEGRAM_BOT_TOKEN,
            chatId,
            `Nominal belum terbaca. Contoh penulisan:\n<code>jajan momoyo 15rb</code>\n\nAtau langsung kirim <b>foto struk belanja</b>!`,
            getMainInlineKeyboard(owner)
          );
          return new Response('OK', { status: 200 });
        }

        const kvKey = `pending:${chatId}`;
        const existingRaw = await kv.get(kvKey);
        const existingList = existingRaw ? JSON.parse(existingRaw) : [];
        existingList.push(tx);
        await kv.put(kvKey, JSON.stringify(existingList));
        await mirrorQueueToR2(env, chatId, existingList);

        const rupiah = new Intl.NumberFormat('id-ID').format(tx.amount);
        await sendTelegramMessage(
          env.TELEGRAM_BOT_TOKEN,
          chatId,
          `Tercatat! Siap disinkronkan ke IAN Finance:\n\n` +
          `• <b>Item:</b> ${escapeHtml(tx.title)}\n` +
          `• <b>Nominal:</b> Rp${rupiah}\n` +
          `• <b>Kategori:</b> ${escapeHtml(tx.category)}\n` +
          `• <b>Tanggal:</b> ${escapeHtml(tx.date)}`
        );

        return new Response('OK', { status: 200 });
      } catch (err) {
        return jsonResponse({ ok: false, error: err?.message || 'Telegram webhook error' }, 500);
      }
    }

    // ===== 3. SYNC ANTREAN TELEGRAM PER USER =====
    if (url.pathname === '/sync-transactions') {
      if (!kv) {
        return jsonResponse({ ok: false, error: 'KV (IAN_TX_QUEUE / TX_QUEUE) belum terhubung.' }, 500);
      }

      const chatId = url.searchParams.get('chat_id');
      if (!chatId) {
        return jsonResponse({ ok: false, error: 'Parameter chat_id wajib diisi.' }, 400);
      }

      const kvKey = `pending:${chatId}`;

      if (request.method === 'GET') {
        const data = await kv.get(kvKey);
        return new Response(data || '[]', {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            ...CORS_HEADERS
          }
        });
      }

      if (request.method === 'DELETE') {
        await kv.delete(kvKey);
        await mirrorQueueToR2(env, chatId, []);
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ ok: false, error: 'Method tidak diizinkan.' }, 405);
    }

    // ===== 4. GEMINI PROXY (CHAT AI & SCAN STRUK) =====
    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method tidak diizinkan. Gunakan GET atau POST.' }, 405);
    }

    if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY.trim().length < 10) {
      return jsonResponse({ ok: false, error: 'GEMINI_API_KEY belum diset di Cloudflare Secrets.' }, 500);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Payload JSON tidak valid.' }, 400);
    }

    const message = (payload.message || payload.prompt || '').toString().trim();
    const context = payload.context || null;
    const rawHistory = Array.isArray(payload.history) ? payload.history.slice(-4) : [];
    const imageBase64 = typeof payload.imageBase64 === 'string'
      ? payload.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim()
      : '';
    const mimeType = typeof payload.mimeType === 'string' ? payload.mimeType.trim() : 'image/jpeg';
    const isReceiptScan = Boolean(imageBase64);

    if (!message && !isReceiptScan) {
      return jsonResponse({ ok: false, error: 'Pertanyaan atau gambar struk tidak boleh kosong.' }, 400);
    }

    const defaultChatSystemPrompt = [
      'Anda adalah Asisten Keuangan AI di aplikasi IAN Finance.',
      '',
      'GAYA BAHASA:',
      '- Gunakan Bahasa Indonesia yang santai namun tetap formal, sopan, jelas, dan mudah dipahami.',
      '- Sapa pengguna dengan "Anda".',
      '- DILARANG menggunakan bahasa gaul, slang, atau istilah Gen-Z / Gen-Alpha.',
      '- Jangan awali jawaban dengan "Saya Asisten Keuangan IAN Finance.".',
      '',
      'PANJANG & STRUKTUR JAWABAN:',
      '- Jawab secara ringkas, jelas, dan langsung ke inti (maksimal 1-2 paragraf pendek atau 3-5 poin singkat).',
      '- Jangan gunakan format heading markdown seperti ### atau simbol **.',
      '- Jangan gunakan label kaku seperti [Data Aktual], [Perkiraan/Simulasi], atau [Rekomendasi AI].',
      '- Jawab pertanyaan terkait data keuangan, pertanyaan umum finansial, maupun cara pakai/letak fitur di aplikasi IAN Finance.',
      '',
      APP_KNOWLEDGE,
      '',
      'ATURAN ANTI-SLOP (WAJIB DIPATUHI):',
      '1. Gunakan angka persis dari catatan keuangan pengguna. Dilarang mengarang saldo, transaksi, cicilan, atau nominal yang tidak ada.',
      '2. Jangan menyebut istilah teknis "DATA_AKTUAL" ke pengguna; cukup sebut "catatan keuangan Anda".',
      '3. Jika data keuangan masih kosong (saldo Rp0 / belum ada transaksi), sampaikan secara jujur dan arahkan singkat ke tombol "+ Transaksi" atau "Scan Struk".',
      '4. Jangan mengarang fitur yang tidak ada di PANDUAN LENGKAP FITUR IAN FINANCE.',
      '5. Jangan pernah meminta PIN, password, atau data sensitif pengguna.'
    ].join('\n');

    const customInstruction = !isReceiptScan && typeof payload.systemInstruction === 'string'
      ? payload.systemInstruction.trim().slice(0, 3000)
      : '';

    const systemPrompt = isReceiptScan
      ? [
          'Kamu adalah OCR Struk Belanja untuk aplikasi IAN Finance.',
          'ATURAN ANTI-SLOP (WAJIB):',
          '1. Jangan mengarang nominal, tanggal, nama toko, atau kategori yang tidak terlihat jelas pada gambar.',
          '2. Jika nominal total tidak terbaca, isi "total": 0.',
          '3. Kembalikan HANYA objek JSON valid tanpa teks tambahan, tanpa penjelasan, tanpa markdown.',
          '4. Format JSON wajib: {"merchant":"...","date":"YYYY-MM-DD","total":0,"category":"Struk Belanja | Struk Pulsa / Kuota / Wifi | Struk Jajan (MOMOYO) | Struk Jajan (GACOAN) | Struk Jajan (SOUR SALLY) | Struk Jajan (J.CO) | Struk Transportasi | Struk Tagihan"}'
        ].join('\n')
      : (customInstruction || defaultChatSystemPrompt);

    const contents = isReceiptScan ? [] : buildSafeHistoryContents(rawHistory);

    const userParts = [];
    if (isReceiptScan) {
      userParts.push({
        text: message || 'Baca struk belanja ini dan kembalikan HANYA JSON valid sesuai format.'
      });
      userParts.push({
        inlineData: {
          mimeType,
          data: imageBase64
        }
      });
    } else {
      const userText = context
        ? `DATA_AKTUAL (JSON ringkas, tanpa PIN):\n${JSON.stringify(context)}\n\nPERTANYAAN PENGGUNA:\n${message}`
        : message;
      userParts.push({ text: userText });
    }

    if (!isReceiptScan && contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents[contents.length - 1].parts.push(...userParts);
    } else {
      contents.push({ role: 'user', parts: userParts });
    }

    const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY.trim())}`;

    const generationConfig = isReceiptScan
      ? {
          temperature: 0.05,
          maxOutputTokens: 200,
          responseMimeType: 'application/json'
        }
      : {
          temperature: 0.25,
          maxOutputTokens: 450
        };

    const requestBody = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig
    };

    try {
      let { upstream, data } = await callGemini(endpoint, requestBody, 15000);

      if (!upstream.ok && upstream.status === 400 && isReceiptScan && requestBody.generationConfig.responseMimeType) {
        delete requestBody.generationConfig.responseMimeType;
        ({ upstream, data } = await callGemini(endpoint, requestBody, 15000));
      }

      if (!upstream.ok) {
        const errMsg = data?.error?.message || `Gemini API error (HTTP ${upstream.status})`;
        return jsonResponse(
          { ok: false, error: errMsg, status: upstream.status, model },
          upstream.status === 429 ? 429 : 502
        );
      }

      const rawReply = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

      const reply = sanitizeSlopOutput(rawReply, isReceiptScan);

      if (!reply) {
        return jsonResponse({ ok: false, error: 'Respons Gemini kosong atau diblokir filter keamanan.' }, 502);
      }

      return jsonResponse({ ok: true, reply, model, timestamp: new Date().toISOString() });
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      return jsonResponse(
        {
          ok: false,
          error: isTimeout
            ? 'Koneksi ke Gemini AI timeout (lebih dari 15 detik).'
            : 'Gagal menghubungi Gemini API.'
        },
        isTimeout ? 504 : 502
      );
    }
  }
};