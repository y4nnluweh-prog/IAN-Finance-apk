(() => {
  const { toIntRupiah, formatRp, getTodayISO, getCurrentMonthISO, formatDateID, daysBetween, uid, escHtml, showToast, downloadFile } = window.IAN_UTIL;
  const DB = window.IAN_DB;
  const SEC = window.IAN_SEC;
  const AI = window.IAN_AI;
  const PDF = window.IAN_PDF;

  function convertDDMMYYYYToISO(rawDate) {
    const str = String(rawDate || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) {
      return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    }
    return getTodayISO();
  }

  /* ==================== SESSION PIN (STAY UNLOCKED SAAT REFRESH) ==================== */
  const SESSION_UNLOCK_KEY = 'ian_session_unlocked_v1';
  const SESSION_PAGE_KEY = 'ian_session_page_v1';

  function isSessionUnlocked() {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setSessionUnlocked(val) {
    try {
      if (val) {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      } else {
        sessionStorage.removeItem(SESSION_UNLOCK_KEY);
      }
    } catch (_) {}
  }

  function getSavedSessionPage() {
    try {
      const p = sessionStorage.getItem(SESSION_PAGE_KEY);
      const valid = ['dashboard','transactions','accounts','installments','vehicles','savings','debts','budgets','calendar','ai','telegram','reports','settings'];
      return (p && valid.includes(p)) ? p : 'dashboard';
    } catch (_) {
      return 'dashboard';
    }
  }

  function saveSessionPage(page) {
    try {
      if (page && page !== 'notification_detail') {
        sessionStorage.setItem(SESSION_PAGE_KEY, page);
      }
    } catch (_) {}
  }


  /* ==================== KONFIGURASI INSTALL STANDALONE (PWA / APK) & BLOKIR LIVE DEMO ==================== */
  // Opsional: jika suatu saat Anda meng-upload file .apk asli ke GitHub Releases / hosting, isi URL-nya di sini
  const APK_DOWNLOAD_URL = './ian-finance.apk';
  const APK_FILE_NAME = 'IAN-Finance.apk';

  /* ==================== KONFIGURASI BOT TELEGRAM (@IANFintechBot) ==================== */
  const TG_BOT_URL = 'https://t.me/IANFintechBot';
  const TG_SYNC_BASE = 'https://ian-finance-apk.y4nnluweh.workers.dev/sync-transactions';
  const TG_CHAT_KEY = 'ian_tg_chat_id';
  const TG_CHAT_HISTORY_KEY = 'ian_tg_chat_history_v1';

  // Logo resmi Telegram (SVG inline, anti pecah & tanpa request eksternal)
  const TG_LOGO_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="display:block; flex-shrink:0;">
    <circle cx="12" cy="12" r="11" fill="#26A5E4" stroke="var(--border)" stroke-width="1.6"/>
    <path d="M16.9 7.6L15.1 16.2c-.14.62-.5.77-1.02.48l-2.8-2.06-1.35 1.3c-.15.15-.28.28-.57.28l.2-2.86 5.2-4.7c.23-.2-.05-.31-.35-.11L8.1 12.6 5.34 11.73c-.6-.19-.61-.6.13-.89l10.78-4.16c.5-.19.93.11.65.92z" fill="#ffffff"/>
  </svg>`;

  const TG_CATEGORIES = [
    'Struk Pulsa / Kuota / Wifi',
    'Struk Belanja',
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

  const SLOP_PHRASE_RX = /data\s+belum\s+cukup\s+untuk\s+dijawab[^\n.]*[.!]?/gi;

  function stripSlopStrings(text) {
    return String(text || '')
      .replace(SLOP_PHRASE_RX, '')
      .replace(/\bcoba\s+aju\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function resolveTelegramCategory(rawCat, contextText = '') {
    const clean = stripSlopStrings(sanitizeAIText(rawCat || '')).trim();
    const ctx = stripSlopStrings(String(contextText || '')).toLowerCase();
    const hay = `${clean} ${ctx}`.toLowerCase();

    if (clean && !/data belum cukup|coba aju|undefined|null|^~+$|^,+$/i.test(clean)) {
      const exact = TG_CATEGORIES.find((c) => c.toLowerCase() === clean.toLowerCase());
      if (exact) return exact;
    }

    if (/(kuota|pulsa|wifi|indihome|biznet|paket\s*data|voucher\s*data|telkomsel|axis|xl|tri|im3|smartfren)/i.test(hay)) {
      return /struk/i.test(hay) ? 'Struk Pulsa / Kuota / Wifi' : 'Pulsa / Kuota / Wifi';
    }
    if (/(check-bill|buffet|kimchi|momoyo|gacoan|mie\s*gacoan|sour\s*sally|j\.?\s*co|jco|mixue|es\s*krim|boba|jajan|ngemil|snack|seblak|cilok|gorengan|cireng)/i.test(hay)) {
      if (/(momoyo|gacoan|sour\s*sally|es\s*krim|boba|mixue|jajan|ngemil|snack|seblak|cilok|gorengan|cireng)/i.test(hay)) {
        return 'Jajan / Ngemil';
      }
      return 'Makan & Minum';
    }
    if (/(indomaret|alfamart|alfamidi|minimarket|supermarket|hypermart|yogya|toserba|struk\s*belanja|total\s*belanja)/i.test(hay)) {
      return 'Struk Belanja';
    }
    if (/(belanja\s*harian|sabun|shampoo|beras|minyak|kelontong|skincare|pasar)/i.test(hay)) {
      return 'Belanja Harian';
    }
    if (/(cicilan|utang|bayar\s*utang|paylater|kredit|pinjam)/i.test(hay)) {
      return 'Cicilan / Utang';
    }
    if (/(sekolah|buku|spp|print|fotokopi|alat\s*tulis|pulpen|kuliah|pendidikan)/i.test(hay)) {
      return 'Sekolah / Pendidikan';
    }
    if (/(nonton|bioskop|game|top\s*up|nongkrong|cafe|hiburan|netflix|spotify)/i.test(hay)) {
      return 'Hiburan / Nongkrong';
    }
    if (/(servis|oli|ban|tambal|bengkel|motor|mobil)/i.test(hay)) {
      return 'Servis Kendaraan';
    }
    if (/(obat|apotek|dokter|klinik|vitamin|sakit|rs|kesehatan)/i.test(hay)) {
      return 'Kesehatan / Obat';
    }
    if (/(listrik|pln|token|pdam|air|tagihan|iuran|kos|bpjs)/i.test(hay)) {
      return 'Tagihan / Listrik';
    }
    if (/(bensin|pertalite|pertamax|solar|spbu|pertamina|ojek|gojek|grab|maxim|parkir|angkot|tol|transportasi)/i.test(hay)) {
      return 'Transportasi / Bensin';
    }
    if (/struk|bill|invoice|receipt/i.test(hay)) {
      return 'Struk Belanja';
    }
    return 'Lainnya';
  }

  function updateTelegramStatusBadge() {
    const badge = document.getElementById('tg-status-badge');
    if (!badge) return;
    const hasCode = Boolean((localStorage.getItem(TG_CHAT_KEY) || '').trim());
    badge.textContent = hasCode ? 'Terhubung' : 'Belum Terhubung';
    badge.className = `badge ${hasCode ? 'badge-income' : 'badge-warn'}`;
  }

  async function syncTelegramTransactions(silent = true, statusEl = null) {
    if (IS_DEMO_MODE) {
      if (!silent && statusEl) statusEl.textContent = 'Sync Telegram dinonaktifkan di Mode Demo.';
      return 0;
    }
    let chatId = (localStorage.getItem(TG_CHAT_KEY) || '').trim();
    if (!chatId) {
      try {
        const qp = new URLSearchParams(window.location.search || '');
        const hp = new URLSearchParams((window.location.hash || '').replace(/^#\??/, ''));
        const bridgeId = window.AndroidInterface?.getTelegramChatId?.() || window.IANNative?.getTelegramChatId?.() || '';
        chatId = String(qp.get('tg_chat_id') || qp.get('chat_id') || hp.get('tg_chat_id') || hp.get('chat_id') || bridgeId || '').trim();
        if (chatId) localStorage.setItem(TG_CHAT_KEY, chatId);
      } catch (_) {}
    }
    if (!chatId) {
      if (!silent && statusEl) statusEl.textContent = 'Masukkan kode aktivasi telegram terlebih dahulu.';
      updateTelegramStatusBadge();
      return 0;
    }

    try {
      const res = await fetch(`${TG_SYNC_BASE}?chat_id=${encodeURIComponent(chatId)}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();

      // Dukung respons array langsung maupun objek wrapper ({ transactions / data / items })
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.transactions)
          ? payload.transactions
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.items)
              ? payload.items
              : [];

      updateTelegramStatusBadge();

      if (list.length === 0) {
        if (!silent && statusEl) statusEl.textContent = 'Belum ada transaksi baru dari Telegram.';
        return 0;
      }

      const [existingTxs, accounts] = await Promise.all([
        dbGetAllSafe('transactions'),
        dbGetAllSafe('accounts')
      ]);
      const existingIds = new Set(existingTxs.map((t) => t.id));
      const defaultAcc = accounts[0] || null;
      let addedCount = 0;

      for (const rawTx of list) {
        const txId = rawTx?.id || uid('tg');
        if (existingIds.has(txId)) continue;

        const amt = toIntRupiah(rawTx?.amount);
        if (amt <= 0) continue;

        const categoryName = resolveTelegramCategory(rawTx?.category);
        const cat = await ensureExpenseCategory(categoryName);
        const cleanTitle = sanitizeAIText(rawTx?.title || rawTx?.note || categoryName).slice(0, 64);

        const tx = {
          id: txId,
          type: rawTx?.type === 'income' ? 'income' : 'expense',
          date: convertDDMMYYYYToISO(rawTx?.date),
          amount: amt,
          categoryId: cat?.id || null,
          accountId: defaultAcc ? defaultAcc.id : null,
          toAccountId: null,
          note: `${cleanTitle} (Telegram)`,
          source: 'telegram',
          createdAt: new Date().toISOString()
        };

        await dbPutSafe('transactions', tx);
        if (defaultAcc) await applyTxBalanceEffect(tx, false);
        existingIds.add(txId);
        addedCount += 1;
      }

      // Hapus antrean di server Cloudflare KV setelah sukses tersimpan ke IndexedDB
      if (addedCount > 0) {
        await fetch(`${TG_SYNC_BASE}?chat_id=${encodeURIComponent(chatId)}`, { method: 'DELETE' }).catch(() => {});
        await refreshNotifications(false);
        triggerSuccessFeedback(false);
        showToast(`${addedCount} transaksi dari Telegram berhasil dicatat!`, 'success');
        if (!silent && statusEl) {
          statusEl.textContent = `Berhasil menyinkronkan ${addedCount} transaksi baru!`;
        }
        // Refresh tampilan aktif otomatis (Dashboard/Transaksi) agar angka pemasukan, pengeluaran, grafik & transaksi terbaru langsung terupdate
        if (currentPage === 'dashboard') {
          renderDashboard().catch(() => {});
        } else if (currentPage === 'transactions') {
          renderTransactions().catch(() => {});
        } else if (['accounts', 'budgets', 'calendar', 'reports'].includes(currentPage)) {
          navigate(currentPage);
        }
      } else if (!silent && statusEl) {
        statusEl.textContent = 'Semua transaksi Telegram sudah tersinkronisasi.';
      }
      return addedCount;
    } catch (err) {
      if (!silent && statusEl) {
        statusEl.textContent = `Gagal sync Telegram: ${err?.message || 'Periksa koneksi internet.'}`;
      }
      return 0;
    }
  }

  // Hapus tombol Bot lama di topbar & kartu Keamanan Sidik Jari duplikat (yang bawah / tidak berfungsi)
  function cleanupDuplicateUIElements() {
    // 1. Hapus tombol Bot di topbar (sudah dipindah menjadi tombol melayang)
    const topbar = document.querySelector('.topbar');
    if (topbar) {
      topbar.querySelectorAll('a[href*="t.me"], button[id*="tg"], a[id*="tg"], [data-tg-topbar]').forEach((el) => el.remove());
      topbar.querySelectorAll('a, button').forEach((el) => {
        if (/^\s*(✈️\s*)?bot\s*$/i.test(el.textContent || '')) el.remove();
      });
    }

    // 2. Di halaman Profil: hapus kartu "Keamanan Sidik Jari" duplikat kedua (yang bawah)
    if (currentPage === 'settings') {
      const content = document.getElementById('page-content');
      if (content) {
        const cards = [...content.querySelectorAll('.card')].filter((c) => /keamanan\s*sidik\s*jari/i.test(c.textContent || ''));
        if (cards.length > 1) {
          cards.slice(1).forEach((dupCard) => dupCard.remove());
        }
      }
    }
  }

  function injectTelegramFloatingStyles() {
    if (document.getElementById('ian-tg-fab-style')) return;
    const style = document.createElement('style');
    style.id = 'ian-tg-fab-style';
    style.textContent = `
      @keyframes ianTgFloat {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      #ian-tg-fab {
        position: fixed;
        right: 16px;
        bottom: calc(92px + env(safe-area-inset-bottom, 0px));
        z-index: 930;
        display: none;
        align-items: center;
        gap: 7px;
        padding: 9px 13px;
        border-radius: 999px;
        border: 2.5px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        text-decoration: none;
        box-shadow: 0 4px 0 var(--border);
        cursor: pointer;
        animation: ianTgFloat 3.2s ease-in-out infinite;
        transition: transform 180ms cubic-bezier(0.34, 1.36, 0.64, 1), box-shadow 180ms ease;
        -webkit-tap-highlight-color: transparent;
        white-space: nowrap;
      }
      #ian-tg-fab:hover {
        box-shadow: 0 5px 0 var(--border);
      }
      #ian-tg-fab:active {
        transform: translateY(2px) scale(0.96) !important;
        box-shadow: 0 2px 0 var(--border);
        animation: none;
      }
      @media (prefers-reduced-motion: reduce) {
        #ian-tg-fab {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureTelegramFloatingButton() {
    injectTelegramFloatingStyles();
    cleanupDuplicateUIElements();

    let fab = document.getElementById('ian-tg-fab');
    if (!fab) {
      fab = document.createElement('button');
      fab.type = 'button';
      fab.id = 'ian-tg-fab';
      fab.setAttribute('aria-label', 'Catat via Telegram');
      fab.innerHTML = `${TG_LOGO_SVG}<span>Catat via Telegram</span>`;
      fab.addEventListener('click', () => navigate('telegram'));
      document.body.appendChild(fab);
    }
    syncTelegramFabVisibility();
  }

  function syncTelegramFabVisibility() {
    const fab = document.getElementById('ian-tg-fab');
    if (!fab) return;
    const appEl = document.getElementById('app');
    const pinEl = document.getElementById('pin-screen');
    const modalEl = document.getElementById('modal-backdrop');
    const isUnlocked =
      Boolean(appEl) &&
      !appEl.classList.contains('hidden') &&
      (!pinEl || pinEl.classList.contains('hidden'));
    const isModalOpen = Boolean(modalEl) && !modalEl.classList.contains('hidden');
    const drawerOpen = isDrawerCurrentlyOpen();

    // Tampil melayang di semua halaman/menu saat aplikasi terbuka & tidak tertutup modal/drawer
    const show = isUnlocked && !isModalOpen && !drawerOpen && currentPage !== 'telegram';
    fab.style.display = show ? 'inline-flex' : 'none';
    fab.style.pointerEvents = show ? 'auto' : 'none';
    // Beri jarak aman lebih rendah jika bukan di Dashboard (karena dock bawah hanya tampil di Dashboard)
    fab.style.bottom = currentPage === 'dashboard'
      ? 'calc(92px + env(safe-area-inset-bottom, 0px))'
      : 'calc(18px + env(safe-area-inset-bottom, 0px))';
  }

  let deferredInstallPrompt = null;

  function isRunningInsideApkOrStandalone() {
    const ua = navigator.userAgent || '';
    const isAndroidWebView = /\bwv\b/i.test(ua) || /; wv\)/i.test(ua);
    const hasNativeBridge = Boolean(
      window.AndroidInterface ||
      window.IANNative ||
      window.WebViewBridge ||
      window.Capacitor ||
      window.cordova
    );
    const isStandaloneDisplay =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;

    return isAndroidWebView || hasNativeBridge || isStandaloneDisplay;
  }

  function isDemoLocation() {
    const path = window.location.pathname || '';
    const search = window.location.search || '';
    const hash = window.location.hash || '';
    return (
      /demo\.html/i.test(path) ||
      new URLSearchParams(search).get('demo') === '1' ||
      /mode=demo/i.test(search) ||
      /demo/i.test(hash)
    );
  }

  function enforceNoLiveDemoInApp() {
    const isApk = isRunningInsideApkOrStandalone();
    if (!isApk) return false;

    // Bersihkan/blokir akses URL demo langsung saat berada di dalam aplikasi standalone/APK
    if (isDemoLocation()) {
      window.location.replace('./index.html');
      return true;
    }

    // Cegah perubahan hash/navigation ke mode demo
    window.addEventListener('hashchange', () => {
      if (isDemoLocation()) {
        window.location.replace('./index.html');
      }
    });

    // Blokir klik tautan apa pun yang mengarah ke demo live
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href*="demo.html"], a[href*="demo=1"], a[href*="mode=demo"], [data-href*="demo.html"], [data-href*="demo=1"]');
      if (link) {
        e.preventDefault();
        e.stopPropagation();
        showToast('Mode Live Demo dinonaktifkan di dalam aplikasi.', 'warn');
      }
    }, true);

    // Pastikan tombol/buka tab baru (window.open) tidak bisa membuka demo live dari dalam app
    const origOpen = window.open;
    if (typeof origOpen === 'function') {
      window.open = function (url, ...args) {
        const s = String(url || '');
        if (/demo\.html|demo=1|mode=demo/i.test(s)) {
          showToast('Mode Live Demo diblokir di dalam aplikasi.', 'warn');
          return null;
        }
        return origOpen.call(this, url, ...args);
      };
    }

    // Hapus elemen/link demo jika ada di DOM
    document.querySelectorAll('a[href*="demo.html"], a[href*="demo=1"], [data-demo-only]').forEach((el) => {
      el.remove();
    });

    return false;
  }

  // Tangkap event install native Chrome/Edge/Android untuk instalasi standalone otomatis
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const statusEl = document.getElementById('apk-download-status');
    const btn = document.getElementById('btn-download-apk');
    if (btn) btn.textContent = '📲 Pasang Aplikasi Sekarang';
    if (statusEl) {
      statusEl.style.color = 'var(--pastel-ink)';
      statusEl.textContent = 'Siap dipasang sebagai aplikasi standalone langsung dari perangkat ini.';
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    showToast('IAN Finance berhasil dipasang sebagai aplikasi standalone!', 'success');
    const statusEl = document.getElementById('apk-download-status');
    if (statusEl) {
      statusEl.style.color = 'var(--income)';
      statusEl.textContent = '✅ Aplikasi sudah terpasang di layar utama.';
    }
  });

  // Jika sedang berjalan di dalam APK/Standalone, IS_DEMO_MODE dipaksa FALSE secara mutlak
  const IS_DEMO_MODE =
    !isRunningInsideApkOrStandalone() &&
    (Boolean(SEC?.isDemoMode) || isDemoLocation());

  let currentPage = 'dashboard';
  let activeNotificationDetail = null;
  let pinBuffer = '';
  let pinSetupMode = false;
  let pinFirstEntry = '';
  let aiChatHistory = [];
  let chartInstances = [];
  let idleTimer = null;
  let notifPollTimer = null;
  let dashboardClockTimer = null;
  let cachedNotifications = [];
  let notifSchedule = null;
  let inAppBannerTimer = null;
  let tesseractPromise = null;
  let dockResizeBound = false;

  let scanStream = null;
  let scanBusy = false;

  const DASHBOARD_DESC =
    'IAN Finance adalah aplikasi keuangan digital untuk mencatat transaksi, mengelola anggaran, memantau pengeluaran, dan menganalisis kondisi keuangan dengan bantuan AI secara praktis, aman, dan modern.';

  const DEFAULT_PROFILE = {
    name: 'Pengguna IAN Finance',
    email: '',
    role: '',
    bio: '',
    avatarDataUrl: ''
  };

  /* ==================== ISOLATED PUBLIC DEMO DATA (READ-ONLY) ==================== */
  function createDemoStore() {
    const month = getCurrentMonthISO();
    const prevDate = (daysAgo) => {
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    return {
      meta: [
        { key: 'theme', value: 'light' },
        {
          key: 'user_profile_v1',
          value: {
            name: 'Pengunjung Demo',
            email: 'demo@ianfinance.local',
            role: 'Mode Pratinjau Publik',
            bio: 'Data contoh terisolasi (Read-Only). Tidak tersimpan ke IndexedDB pengguna.',
            avatarDataUrl: ''
          }
        }
      ],
      accounts: [
        { id: 'demo-acc-1', name: 'BCA Utama', type: 'bank', balance: 11250000, note: 'Akun demo' },
        { id: 'demo-acc-2', name: 'GoPay', type: 'ewallet', balance: 1850000, note: 'Akun demo' },
        { id: 'demo-acc-3', name: 'Dompet Tunai', type: 'cash', balance: 1750000, note: 'Akun demo' }
      ],
      categories: [
        { id: 'demo-cat-inc-1', name: 'Gaji', type: 'income' },
        { id: 'demo-cat-inc-2', name: 'Freelance', type: 'income' },
        { id: 'demo-cat-exp-1', name: 'Makan & Minum', type: 'expense' },
        { id: 'demo-cat-exp-2', name: 'Belanja Harian', type: 'expense' },
        { id: 'demo-cat-exp-3', name: 'Transportasi', type: 'expense' },
        { id: 'demo-cat-exp-4', name: 'Cicilan', type: 'expense' },
        { id: 'demo-cat-exp-5', name: 'Pulsa / Kuota / Wifi', type: 'expense' }
      ],
      transactions: [
        { id: 'demo-tx-1', type: 'income', date: prevDate(1), amount: 8500000, categoryId: 'demo-cat-inc-1', accountId: 'demo-acc-1', note: 'Gaji Bulanan (Demo)' },
        { id: 'demo-tx-2', type: 'expense', date: prevDate(2), amount: 420000, categoryId: 'demo-cat-exp-2', accountId: 'demo-acc-1', note: 'Belanja Kebutuhan (Demo)' },
        { id: 'demo-tx-3', type: 'expense', date: prevDate(3), amount: 1200000, categoryId: 'demo-cat-exp-4', accountId: 'demo-acc-1', note: 'Cicilan Motor (Demo)' },
        { id: 'demo-tx-4', type: 'expense', date: prevDate(4), amount: 185000, categoryId: 'demo-cat-exp-1', accountId: 'demo-acc-2', note: 'Makan & Kopi (Demo)' },
        { id: 'demo-tx-5', type: 'expense', date: prevDate(5), amount: 150000, categoryId: 'demo-cat-exp-3', accountId: 'demo-acc-3', note: 'Bensin & Parkir (Demo)' },
        { id: 'demo-tx-6', type: 'expense', date: prevDate(6), amount: 250000, categoryId: 'demo-cat-exp-5', accountId: 'demo-acc-2', note: 'Paket Internet & Wifi (Demo)' }
      ],
      installments: [
        { id: 'demo-inst-1', name: 'Cicilan Motor', provider: 'Leasing Demo', totalAmount: 14400000, remainingAmount: 2400000, monthlyAmount: 1200000, dueDate: prevDate(-2), status: 'active' }
      ],
      vehicles: [
        { id: 'demo-veh-1', name: 'Vario 160 (Demo)', plate: 'A 1234 IAN', km: 11850, nextKm: 12000, nextDate: prevDate(-3) }
      ],
      savings_goals: [
        { id: 'demo-sav-1', name: 'Dana Darurat', targetAmount: 15000000, currentAmount: 9500000, targetDate: prevDate(-90) }
      ],
      debts: [
        { id: 'demo-debt-1', kind: 'debt', party: 'Teman Kantor (Demo)', totalAmount: 500000, remainingAmount: 500000, dueDate: prevDate(-5), status: 'active' }
      ],
      budgets: [
        { id: `demo-bud-${month}-1`, month, categoryId: 'demo-cat-exp-1', limitAmount: 1500000 },
        { id: `demo-bud-${month}-2`, month, categoryId: 'demo-cat-exp-2', limitAmount: 1000000 }
      ],
      ai_history: []
    };
  }

  const demoStore = IS_DEMO_MODE ? createDemoStore() : null;

  function blockDemoWrite(msg = 'Mode Demo (Read-Only): perubahan tidak disimpan.') {
    showToast(msg, 'warn');
    return false;
  }

  async function dbGetAllSafe(store) {
    if (IS_DEMO_MODE) return (demoStore[store] || []).map((x) => ({ ...x }));
    return DB.dbGetAll(store);
  }

  async function dbGetSafe(store, key) {
    if (IS_DEMO_MODE) {
      const list = demoStore[store] || [];
      const found = list.find((x) => (store === 'meta' ? x.key === key : x.id === key));
      return found ? { ...found } : null;
    }
    return DB.dbGet(store, key);
  }

  async function dbPutSafe(store, value) {
    if (IS_DEMO_MODE) {
      blockDemoWrite();
      return false;
    }
    return DB.dbPut(store, value);
  }

  async function dbDeleteSafe(store, key) {
    if (IS_DEMO_MODE) {
      blockDemoWrite();
      return false;
    }
    return DB.dbDelete(store, key);
  }

  async function dbClearSafe(store) {
    if (IS_DEMO_MODE) {
      blockDemoWrite();
      return false;
    }
    return DB.dbClear(store);
  }

  function mountDemoBanner() {
    if (!IS_DEMO_MODE || document.getElementById('ian-demo-banner')) return;

    if (!document.getElementById('ian-demo-fix-style')) {
      const fixStyle = document.createElement('style');
      fixStyle.id = 'ian-demo-fix-style';
      fixStyle.textContent = `
        #ian-demo-banner {
          z-index: 2500 !important;
        }
        .sidebar.drawer-open {
          z-index: 3000 !important;
          top: 0 !important;
          height: 100vh !important;
          padding-top: 14px !important;
        }
        #drawer-backdrop:not(.hidden) {
          z-index: 2900 !important;
        }
      `;
      document.head.appendChild(fixStyle);
    }

    const isEmbeddedDemo = (() => {
      try {
        return window.self !== window.top;
      } catch (_) {
        return true;
      }
    })();

    const bar = document.createElement('div');
    bar.id = 'ian-demo-banner';
    bar.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:2500;background:#fff1b8;color:#1e1b2e;' +
      'border-bottom:2.5px solid #1e1b2e;padding:6px 12px;display:flex;align-items:center;' +
      'justify-content:space-between;gap:8px;font-size:11.5px;font-weight:800;';

    if (isEmbeddedDemo) {
      bar.innerHTML =
        '<span>DEMO MODE</span>' +
        '<span style="background:#fffdf7;color:#1e1b2e;border:2px solid #1e1b2e;border-radius:8px;padding:3px 9px;font-size:11px;font-weight:800;white-space:nowrap;">Read-Only</span>';
    } else {
      bar.innerHTML =
        '<span>DEMO MODE • READ ONLY</span>' +
        '<a href="https://y4nnluweh-prog.github.io/IAN-Finance-apk/demo.html" target="_top" style="display:inline-flex;align-items:center;gap:4px;background:#fffdf7;color:#1e1b2e;border:2px solid #1e1b2e;border-radius:999px;padding:3px 10px;font-size:10.5px;font-weight:800;text-decoration:none;white-space:nowrap;">Kembali ke Demo Live Utama</a>';
    }
    document.body.prepend(bar);
    document.body.style.paddingTop = '36px';
  }

  /* ==================== SMOOTH NEO-BRUTALIST MOTION ==================== */
  function injectSmoothMotionStyles() {
    if (document.getElementById('ian-motion-style')) return;
    const style = document.createElement('style');
    style.id = 'ian-motion-style';
    style.textContent = `
      :root {
        --ian-ease: cubic-bezier(0.22, 1, 0.36, 1);
        --ian-spring: cubic-bezier(0.34, 1.36, 0.64, 1);
      }
      @keyframes ianPageIn {
        0% { opacity: 0; transform: translateY(10px) scale(0.992); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes ianCardPop {
        0% { opacity: 0; transform: translateY(8px) scale(0.97); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes ianBannerIn {
        0% { opacity: 0; transform: translate(-50%, -18px) scale(0.96); }
        100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
      }
      @keyframes ianPulseSoft {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.03); }
      }
      #page-content.ian-page-enter {
        animation: ianPageIn 320ms var(--ian-ease) both;
      }
      #page-content.ian-page-enter .card {
        animation: ianCardPop 360ms var(--ian-ease) both;
      }
      #page-content.ian-page-enter .stats-grid .card:nth-child(1) { animation-delay: 20ms; }
      #page-content.ian-page-enter .stats-grid .card:nth-child(2) { animation-delay: 45ms; }
      #page-content.ian-page-enter .stats-grid .card:nth-child(3) { animation-delay: 70ms; }
      #page-content.ian-page-enter .stats-grid .card:nth-child(4) { animation-delay: 95ms; }
      #page-content.ian-page-enter .stats-grid .card:nth-child(5) { animation-delay: 120ms; }
      #page-content.ian-page-enter .stats-grid .card:nth-child(6) { animation-delay: 145ms; }
      .card, .btn, .dock-nav-btn, #btn-scan-receipt {
        transition: transform 200ms var(--ian-spring), box-shadow 200ms var(--ian-ease), background-color 200ms var(--ian-ease);
        will-change: transform;
      }
      .btn:active, .dock-nav-btn:active {
        transform: translateY(2px) scale(0.97) !important;
      }
      #ian-sys-notif-banner:not(.hidden) {
        animation: ianBannerIn 300ms var(--ian-spring) both;
      }
      #modal-backdrop:not(.hidden) #modal-body {
        animation: ianCardPop 260ms var(--ian-spring) both;
      }
      .ian-scanning-pulse {
        animation: ianPulseSoft 0.85s ease-in-out infinite;
      }
      @media (prefers-reduced-motion: reduce) {
        #page-content.ian-page-enter,
        #page-content.ian-page-enter .card,
        #ian-sys-notif-banner,
        #modal-backdrop #modal-body,
        .ian-scanning-pulse {
          animation: none !important;
        }
        .card, .btn, .dock-nav-btn, #btn-scan-receipt {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function replayPageMotion() {
    const el = document.getElementById('page-content');
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('ian-page-enter');
    void el.offsetWidth;
    el.classList.add('ian-page-enter');
  }

  /* ==================== DRAGGABLE BOTTOM NAV ==================== */
  function injectDraggableDockStyles() {
    if (document.getElementById('ian-drag-dock-style')) return;
    const style = document.createElement('style');
    style.id = 'ian-drag-dock-style';
    style.textContent = `
      #ian-scan-dock {
        position: fixed;
        left: 50%;
        bottom: calc(10px + env(safe-area-inset-bottom, 0px));
        transform: translateX(-50%);
        width: min(460px, calc(100vw - 20px));
        z-index: 940;
        display: none;
        align-items: center;
        justify-content: space-between;
        padding: 7px 8px;
        border-radius: 22px;
        border: 2.5px solid var(--border);
        background: var(--surface);
        box-shadow: 0 4px 0 var(--border);
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
      }
      .ian-dock-track {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        gap: 4px;
      }
      .ian-dock-notch {
        flex: 0 0 92px;
        width: 92px;
        height: 44px;
        pointer-events: none;
        position: relative;
        z-index: 1;
      }
      #ian-dock-indicator {
        position: absolute;
        top: 0;
        left: 0;
        height: 100%;
        border-radius: 14px;
        border: 2px solid var(--border);
        background: var(--lavender);
        box-shadow: 0 2.5px 0 var(--border);
        z-index: 2;
        pointer-events: none;
        will-change: transform, width;
        transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 220ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ian-dock-indicator.is-dragging {
        transition: none !important;
        filter: brightness(0.98);
      }
      #ian-scan-dock .dock-nav-btn {
        position: relative;
        z-index: 3;
        flex: 1;
        min-width: 0;
        border: none;
        border-radius: 14px;
        background: transparent !important;
        box-shadow: none !important;
        color: var(--text);
        padding: 6px 2px;
        font-family: inherit;
        font-size: 10.5px;
        font-weight: 700;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        cursor: pointer;
        transition: color 180ms ease, transform 160ms ease;
        -webkit-tap-highlight-color: transparent;
      }
      #ian-scan-dock .dock-nav-btn.is-active {
        color: var(--pastel-ink);
        font-weight: 800;
      }
      #btn-scan-receipt {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, calc(-50% - 10px));
        z-index: 5;
        min-width: 88px;
        height: 52px;
        border: 2.5px solid var(--border);
        border-radius: 999px;
        background: var(--mint);
        color: var(--pastel-ink);
        padding: 0 14px;
        font-family: inherit;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        cursor: pointer;
        box-shadow: 0 4px 0 var(--border);
        white-space: nowrap;
        pointer-events: auto;
        transition: transform 180ms cubic-bezier(0.34, 1.36, 0.64, 1);
      }
      #btn-scan-receipt:active {
        transform: translate(-50%, calc(-50% - 8px)) scale(0.95);
      }
      @media (prefers-reduced-motion: reduce) {
        #ian-dock-indicator {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function getDockNavButtons() {
    return [...document.querySelectorAll('#ian-scan-dock .dock-nav-btn[data-dock-page]')];
  }

  function moveDockIndicatorToButton(btn, instant = false) {
    const track = document.querySelector('#ian-scan-dock .ian-dock-track');
    const indicator = document.getElementById('ian-dock-indicator');
    if (!track || !indicator || !btn) return;

    const trackRect = track.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (!trackRect.width || !btnRect.width) return;

    const offsetX = btnRect.left - trackRect.left;
    if (instant) indicator.classList.add('is-dragging');
    indicator.style.width = `${btnRect.width}px`;
    indicator.style.transform = `translateX(${offsetX}px)`;
    if (instant) {
      void indicator.offsetWidth;
      indicator.classList.remove('is-dragging');
    }
  }

  function findNearestDockButton(centerX) {
    const btns = getDockNavButtons();
    let nearest = btns[0] || null;
    let minDist = Infinity;
    btns.forEach((btn) => {
      const r = btn.getBoundingClientRect();
      const btnCenter = r.left + r.width / 2;
      const dist = Math.abs(centerX - btnCenter);
      if (dist < minDist) {
        minDist = dist;
        nearest = btn;
      }
    });
    return nearest;
  }

  function initDraggableDock(dock) {
    const track = dock.querySelector('.ian-dock-track');
    const indicator = dock.querySelector('#ian-dock-indicator');
    if (!track || !indicator || dock.dataset.dragBound === '1') return;
    dock.dataset.dragBound = '1';

    let dragging = false;
    let moved = false;
    let startX = 0;
    let pointerId = null;
    let dragOffsetX = 0;

    const syncActiveHighlight = (targetBtn) => {
      getDockNavButtons().forEach((b) => b.classList.toggle('is-active', b === targetBtn));
    };

    track.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#btn-scan-receipt')) return;
      const btn = e.target.closest('.dock-nav-btn[data-dock-page]');
      if (!btn) return;

      dragging = true;
      moved = false;
      pointerId = e.pointerId;
      startX = e.clientX;

      const trackRect = track.getBoundingClientRect();
      const indRect = indicator.getBoundingClientRect();
      dragOffsetX = e.clientX - indRect.left;
      if (dragOffsetX < 0 || dragOffsetX > indRect.width) {
        dragOffsetX = indRect.width / 2;
      }

      indicator.classList.add('is-dragging');
      try { track.setPointerCapture(pointerId); } catch (_) {}

      const maxScroll = Math.max(0, trackRect.width - indRect.width);
      const nextX = Math.max(0, Math.min(maxScroll, e.clientX - trackRect.left - dragOffsetX));
      indicator.style.transform = `translateX(${nextX}px)`;
    });

    track.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      if (Math.abs(e.clientX - startX) > 4) moved = true;

      const trackRect = track.getBoundingClientRect();
      const indRect = indicator.getBoundingClientRect();
      const maxScroll = Math.max(0, trackRect.width - indRect.width);
      const nextX = Math.max(0, Math.min(maxScroll, e.clientX - trackRect.left - dragOffsetX));

      indicator.style.transform = `translateX(${nextX}px)`;

      const indicatorCenterX = trackRect.left + nextX + indRect.width / 2;
      const nearest = findNearestDockButton(indicatorCenterX);
      if (nearest) syncActiveHighlight(nearest);
    });

    const endDrag = (e) => {
      if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      dragging = false;
      indicator.classList.remove('is-dragging');
      try { track.releasePointerCapture(pointerId); } catch (_) {}

      const indRect = indicator.getBoundingClientRect();
      const indCenter = indRect.left + indRect.width / 2;
      const targetBtn = moved
        ? findNearestDockButton(indCenter)
        : (e.target.closest('.dock-nav-btn[data-dock-page]') || findNearestDockButton(indCenter));

      if (targetBtn) {
        syncActiveHighlight(targetBtn);
        moveDockIndicatorToButton(targetBtn, false);
        const targetPage = targetBtn.dataset.dockPage;
        if (targetPage && targetPage !== currentPage) {
          navigate(targetPage);
        }
      }
      pointerId = null;
    };

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    if (!dockResizeBound) {
      dockResizeBound = true;
      window.addEventListener('resize', () => {
        const activeBtn = dock.querySelector(`.dock-nav-btn[data-dock-page="${currentPage}"]`) || getDockNavButtons()[0];
        if (activeBtn) moveDockIndicatorToButton(activeBtn, true);
      });
    }
  }

  /* ==================== INIT & THEME ==================== */
  async function init() {
    if (enforceNoLiveDemoInApp()) return;
    injectSmoothMotionStyles();

    if (!IS_DEMO_MODE) {
      await DB.openDB();
      await DB.seedDefaultsIfNeeded();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    } else {
      mountDemoBanner();
    }

    const savedTheme = (await dbGetSafe('meta', 'theme'))?.value || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    aiChatHistory = await dbGetAllSafe('ai_history');
    aiChatHistory.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

    ensureTopbarNotifButton();
    layoutTopbarActions();
    renameSettingsNavToProfile();
    ensureSidebarTelegramNav();
    await syncSidebarProfileDock();
    await ensureBottomCenterScanButton();
    bindGlobalEvents();

    if (IS_DEMO_MODE || isSessionUnlocked()) {
      currentPage = IS_DEMO_MODE ? 'dashboard' : getSavedSessionPage();
      await unlockApp();
      if (!IS_DEMO_MODE) {
        await refreshNotifications(false);
        startNotificationScheduler();
      }
    } else {
      await initPinScreen();
      await refreshNotifications(false);
      startNotificationScheduler();
    }
  }


  function ensureSidebarTelegramNav() {
    const nav = document.getElementById('sidebar-nav');
    if (!nav || nav.querySelector('button[data-page="telegram"]')) return;

    const aiBtn = nav.querySelector('button[data-page="ai"]') || nav.querySelector('button');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.page = 'telegram';
    if (aiBtn && aiBtn.className) {
      btn.className = aiBtn.className.replace(/\bactive\b/g, '').trim();
    }
    btn.innerHTML = `${TG_LOGO_SVG}<span>Catat via Telegram</span>`;
    btn.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:transparent;border:none;box-shadow:none;cursor:pointer;font-family:inherit;color:inherit;';

    btn.addEventListener('click', () => {
      navigate('telegram');
      document.querySelector('.sidebar')?.classList.remove('drawer-open');
      document.getElementById('drawer-backdrop')?.classList.add('hidden');
      syncScanDockVisibility();
    });

    if (aiBtn && aiBtn.parentNode === nav) {
      aiBtn.insertAdjacentElement('afterend', btn);
    } else {
      nav.appendChild(btn);
    }
  }

  function renameSettingsNavToProfile() {
    document.querySelectorAll('#sidebar-nav button[data-page="settings"], #bottom-nav button[data-page="settings"]').forEach((btn) => {
      const html = btn.innerHTML;
      if (/pengaturan/i.test(html)) {
        btn.innerHTML = html.replace(/pengaturan/gi, 'Profil');
      } else if (!btn.textContent.trim()) {
        btn.textContent = 'Profil';
      }
    });
  }

  async function getUserProfile() {
    const saved = (await dbGetSafe('meta', 'user_profile_v1'))?.value;
    return { ...DEFAULT_PROFILE, ...(saved && typeof saved === 'object' ? saved : {}) };
  }

  async function saveUserProfile(profile) {
    if (IS_DEMO_MODE) return blockDemoWrite();
    const merged = { ...DEFAULT_PROFILE, ...profile };
    await DB.dbPut('meta', { key: 'user_profile_v1', value: merged });
    return merged;
  }

  function getProfileInitials(name) {
    return (name || 'IF').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'IF';
  }

  function renderProfileAvatarBadge(profile, size = 24, fontSize = 10) {
    const initials = getProfileInitials(profile?.name);
    if (profile?.avatarDataUrl) {
      return `<img src="${profile.avatarDataUrl}" alt="Foto Profil" style="width:${size}px; height:${size}px; border-radius:999px; object-fit:cover; border:1.8px solid var(--border); flex-shrink:0; display:block;" />`;
    }
    return `<span style="width:${size}px; height:${size}px; border-radius:999px; background:var(--mint); color:var(--pastel-ink); border:1.8px solid var(--border); flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; font-size:${fontSize}px; font-weight:800; line-height:1;">${escHtml(initials)}</span>`;
  }

  async function syncSidebarProfileDock() {
    const sidebar = document.querySelector('.sidebar');
    const profileBtn = sidebar?.querySelector('button[data-page="settings"]');
    if (!sidebar || !profileBtn) return;

    const lockBtn =
      document.getElementById('btn-lock-now') ||
      [...sidebar.querySelectorAll('button')].find((b) => /kunci\s*aplikasi/i.test(b.textContent || ''));

    let anchor = document.getElementById('sidebar-profile-anchor');
    if (!anchor) {
      anchor = document.createElement('div');
      anchor.id = 'sidebar-profile-anchor';
      anchor.style.display = 'flex';
      anchor.style.flexDirection = 'column';
      anchor.style.gap = '8px';
      anchor.style.marginTop = 'auto';
      anchor.style.paddingTop = '10px';
      anchor.style.marginBottom = '8px';

      if (lockBtn && lockBtn.parentElement) {
        lockBtn.parentElement.insertBefore(anchor, lockBtn);
      } else {
        sidebar.appendChild(anchor);
      }
    }

    if (profileBtn.parentElement !== anchor) {
      anchor.appendChild(profileBtn);
    }

    const profile = await getUserProfile();
    const active = currentPage === 'settings';

    profileBtn.style.display = 'flex';
    profileBtn.style.alignItems = 'center';
    profileBtn.style.gap = '10px';
    profileBtn.style.width = '100%';
    profileBtn.style.padding = '8px 12px';
    profileBtn.style.borderRadius = '14px';
    profileBtn.style.border = '2px solid var(--border)';
    profileBtn.style.boxShadow = active ? '0 3px 0 var(--border)' : '0 2px 0 var(--border)';
    profileBtn.style.background = active ? 'var(--lavender)' : 'var(--surface)';
    profileBtn.style.color = active ? 'var(--pastel-ink)' : 'var(--text)';
    profileBtn.style.fontWeight = '800';
    profileBtn.style.textAlign = 'left';

    const avatarMarkup = renderProfileAvatarBadge(profile, 24, 10);
    profileBtn.innerHTML = `${avatarMarkup}<span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">Profil</span>`;
  }

  function readImageAsCompressedDataUrl(file, maxSize = 960, quality = 0.88) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak valid.'));
        img.onload = () => {
          const ratio = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function getJakartaClockParts() {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).formatToParts(now);
      const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours());
      const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
      const second = Number(parts.find((p) => p.type === 'second')?.value ?? now.getSeconds());
      return { hour, minute, second };
    } catch (_) {
      return { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() };
    }
  }

  function formatTimeWIB(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    try {
      return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(d) + ' WIB';
    } catch (_) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
    }
  }

  function getGreetingByJakartaTime(clock = getJakartaClockParts()) {
    const { hour } = clock;
    if (hour >= 4 && hour <= 10) return { greeting: 'Selamat Pagi', icon: '☀️' };
    if (hour >= 11 && hour <= 14) return { greeting: 'Selamat Siang', icon: '🌤️' };
    if (hour >= 15 && hour <= 17) return { greeting: 'Selamat Sore', icon: '🌇' };
    return { greeting: 'Selamat Malam', icon: '🌙' };
  }

  function renderAnalogClockSVG(clock = getJakartaClockParts()) {
    const { hour, minute, second } = clock;
    const secDeg = second * 6;
    const minDeg = minute * 6 + second * 0.1;
    const hourDeg = ((hour % 12) + minute / 60 + second / 3600) * 30;

    const ticks = Array.from({ length: 12 }, (_, i) => {
      const angle = i * 30;
      const isMajor = i % 3 === 0;
      const y1 = isMajor ? 7 : 8.5;
      const y2 = isMajor ? 13 : 11.5;
      return `<line x1="36" y1="${y1}" x2="36" y2="${y2}" stroke="var(--border)" stroke-width="${isMajor ? '2.4' : '1.4'}" stroke-linecap="round" transform="rotate(${angle} 36 36)" />`;
    }).join('');

    return `
      <svg viewBox="0 0 72 72" width="66" height="66" aria-label="Jam Analog WIB" style="display:block; overflow:visible;">
        <circle cx="38.5" cy="39" r="31.5" fill="var(--border)" />
        <circle cx="36" cy="36" r="31.5" fill="var(--surface)" stroke="var(--border)" stroke-width="2.6" />
        <circle cx="36" cy="36" r="25.5" fill="var(--input-bg)" stroke="var(--border)" stroke-width="1.2" opacity="0.65" />
        ${ticks}
        <line x1="36" y1="36" x2="36" y2="20" stroke="var(--border)" stroke-width="3.6" stroke-linecap="round" transform="rotate(${hourDeg.toFixed(2)} 36 36)" />
        <line x1="36" y1="36" x2="36" y2="14" stroke="var(--border)" stroke-width="2.6" stroke-linecap="round" transform="rotate(${minDeg.toFixed(2)} 36 36)" />
        <line x1="36" y1="42" x2="36" y2="11" stroke="#D18FA5" stroke-width="1.8" stroke-linecap="round" transform="rotate(${secDeg.toFixed(2)} 36 36)" />
        <circle cx="36" cy="36" r="4.2" fill="#D9C18D" stroke="var(--border)" stroke-width="2" />
        <circle cx="36" cy="36" r="1.5" fill="#D18FA5" />
      </svg>
    `;
  }

  function stopDashboardClock() {
    if (dashboardClockTimer) {
      clearInterval(dashboardClockTimer);
      dashboardClockTimer = null;
    }
  }

  function startDashboardClock() {
    stopDashboardClock();
    const updateClock = () => {
      const clock = getJakartaClockParts();
      const { greeting, icon } = getGreetingByJakartaTime(clock);
      const greetEl = document.getElementById('dash-greeting-text');
      const clockEl = document.getElementById('dash-analog-clock');
      if (greetEl) greetEl.textContent = `${icon} ${greeting}, Kak!`;
      if (clockEl) clockEl.innerHTML = renderAnalogClockSVG(clock);
    };
    updateClock();
    dashboardClockTimer = setInterval(updateClock, 1000);
  }

  function ensureTopbarNotifButton() {
    if (document.getElementById('btn-notif-bell')) return;
    const quickTx = document.getElementById('btn-quick-tx');
    const topbarRight =
      document.querySelector('.topbar-actions') ||
      document.querySelector('.topbar .actions') ||
      quickTx?.parentElement ||
      document.querySelector('.topbar');
    if (!topbarRight) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-notif-bell';
    btn.className = 'btn btn-sm';
    btn.title = 'Notifikasi Keuangan';
    btn.innerHTML = `🔔 <span id="notif-badge" class="hidden">0</span>`;

    if (quickTx && quickTx.parentElement === topbarRight) {
      topbarRight.insertBefore(btn, quickTx);
    } else {
      topbarRight.appendChild(btn);
    }
  }

  function layoutTopbarActions() {
    const topbar = document.querySelector('.topbar');
    const titleEl = document.getElementById('page-title');
    const themeBtn = document.getElementById('btn-toggle-theme');
    const notifBtn = document.getElementById('btn-notif-bell');
    const quickTxBtn = document.getElementById('btn-quick-tx');

    if (topbar) {
      topbar.style.display = 'flex';
      topbar.style.alignItems = 'center';
      topbar.style.justifyContent = 'space-between';
      topbar.style.gap = '6px';
      topbar.style.flexWrap = 'nowrap';
    }
    if (titleEl) {
      titleEl.style.whiteSpace = 'nowrap';
      titleEl.style.overflow = 'hidden';
      titleEl.style.textOverflow = 'ellipsis';
      titleEl.style.fontSize = 'clamp(13px, 3.6vw, 17px)';
      titleEl.style.margin = '0';
      titleEl.style.flex = '1 1 auto';
      titleEl.style.minWidth = '0';
    }

    const group =
      document.querySelector('.topbar-actions') ||
      document.querySelector('.topbar .actions') ||
      quickTxBtn?.parentElement;

    if (group) {
      group.style.display = 'inline-flex';
      group.style.alignItems = 'center';
      group.style.justifyContent = 'flex-end';
      group.style.gap = '5px';
      group.style.flexWrap = 'nowrap';
      group.style.flexShrink = '0';

      [themeBtn, notifBtn, quickTxBtn].forEach((b) => {
        if (!b) return;
        if (b.parentElement !== group) group.appendChild(b);
        b.style.whiteSpace = 'nowrap';
        b.style.flexShrink = '0';
        b.style.height = '32px';
        b.style.padding = b.id === 'btn-quick-tx' ? '0 10px' : '0 8px';
        b.style.fontSize = '11.5px';
        b.style.borderRadius = '999px';
        b.style.display = 'inline-flex';
        b.style.alignItems = 'center';
        b.style.justifyContent = 'center';
        b.style.gap = '4px';
      });
    }

    const badge = document.getElementById('notif-badge');
    if (badge) {
      badge.style.minWidth = '16px';
      badge.style.height = '16px';
      badge.style.padding = '0 4px';
      badge.style.borderRadius = '999px';
      badge.style.background = '#D18FA5';
      badge.style.color = '#292D40';
      badge.style.fontSize = '10px';
      badge.style.fontWeight = '800';
      badge.style.lineHeight = '16px';
      badge.style.textAlign = 'center';
    }
  }

  /* ==================== BOTTOM CENTER FAB (CONTINUOUS DRAGGABLE) ==================== */
  async function ensureBottomCenterScanButton() {
    injectDraggableDockStyles();

    const pageContent = document.getElementById('page-content');
    if (pageContent) pageContent.style.paddingBottom = '98px';

    const profile = await getUserProfile();
    const dockAvatar = renderProfileAvatarBadge(profile, 20, 8.5);

    let dock = document.getElementById('ian-scan-dock');
    if (!dock) {
      dock = document.createElement('nav');
      dock.id = 'ian-scan-dock';
      dock.setAttribute('aria-label', 'Navigasi Cepat & Scan Struk');
      dock.innerHTML = `
        <div class="ian-dock-track">
          <div id="ian-dock-indicator" aria-hidden="true"></div>

          <button type="button" class="dock-nav-btn" data-dock-page="dashboard">
            <span style="font-size:14px; line-height:1;">🏠</span>
            <span>Home</span>
          </button>

          <button type="button" class="dock-nav-btn" data-dock-page="transactions">
            <span style="font-size:14px; line-height:1;">💸</span>
            <span>Transaksi</span>
          </button>

          <div class="ian-dock-notch" aria-hidden="true"></div>

          <button type="button" class="dock-nav-btn" data-dock-page="reports">
            <span style="font-size:14px; line-height:1;">📄</span>
            <span>Laporan</span>
          </button>

          <button type="button" class="dock-nav-btn" data-dock-page="settings">
            <span class="dock-profile-avatar" style="display:inline-flex; align-items:center; justify-content:center;">${dockAvatar}</span>
            <span>Profil</span>
          </button>

          <button type="button" id="btn-scan-receipt" title="Scan Struk Belanja">
            <span style="font-size:16px; line-height:1;">📷</span>
            <span>Scan Struk</span>
          </button>
        </div>
      `;
      document.body.appendChild(dock);
    } else {
      const profileDockBtn = dock.querySelector('[data-dock-page="settings"]');
      if (profileDockBtn) {
        profileDockBtn.innerHTML = `
          <span class="dock-profile-avatar" style="display:inline-flex; align-items:center; justify-content:center;">${dockAvatar}</span>
          <span>Profil</span>
        `;
      }
    }

    initDraggableDock(dock);

    const activeBtn = dock.querySelector(`.dock-nav-btn[data-dock-page="${currentPage}"]`) || dock.querySelector('.dock-nav-btn');
    getDockNavButtons().forEach((btn) => {
      btn.classList.toggle('is-active', btn === activeBtn);
    });

    syncScanDockVisibility();

    requestAnimationFrame(() => {
      if (activeBtn) moveDockIndicatorToButton(activeBtn, true);
    });
  }

  function isDrawerCurrentlyOpen() {
    const sidebar = document.querySelector('.sidebar');
    const backdrop = document.getElementById('drawer-backdrop');
    const hasOpenClass = Boolean(sidebar?.classList.contains('drawer-open') || sidebar?.classList.contains('open'));
    const backdropVisible = Boolean(backdrop && !backdrop.classList.contains('hidden'));
    return hasOpenClass || backdropVisible;
  }

  function syncScanDockVisibility() {
    const dock = document.getElementById('ian-scan-dock');
    if (!dock) return;
    const appEl = document.getElementById('app');
    const pinEl = document.getElementById('pin-screen');
    const modalEl = document.getElementById('modal-backdrop');
    const isUnlocked =
      Boolean(appEl) &&
      !appEl.classList.contains('hidden') &&
      (!pinEl || pinEl.classList.contains('hidden'));
    const isModalOpen = Boolean(modalEl) && !modalEl.classList.contains('hidden');
    const drawerOpen = isDrawerCurrentlyOpen();
    const show = isUnlocked && !isModalOpen && !drawerOpen && currentPage === 'dashboard';
    dock.style.display = show ? 'flex' : 'none';
    dock.style.pointerEvents = show ? 'auto' : 'none';
    syncTelegramFabVisibility();
  }

  function resetIdleTimer() {
    if (IS_DEMO_MODE) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!document.getElementById('app').classList.contains('hidden')) {
        lockApp();
      }
    }, 5 * 60 * 1000);
  }

  /* ==================== SCAN STRUK AUTO-INPUT ==================== */
  function stopCameraStream() {
    if (scanStream) {
      scanStream.getTracks().forEach((t) => t.stop());
      scanStream = null;
    }
  }

  function detectReceiptType(rawText, merchantHint = '', aiCategoryHint = '') {
    const hay = `${rawText || ''} ${merchantHint || ''} ${aiCategoryHint || ''}`.toLowerCase();
    if (/(kuota|pulsa|wifi|indihome|biznet|paket\s*data|telkomsel|axis|xl|tri|im3)/i.test(hay)) {
      return 'Struk Pulsa / Kuota / Wifi';
    }
    if (/(indomaret|alfamart|alfamidi|minimarket|supermarket|hypermart|yogya|toserba|struk\s*belanja|total\s*belanja)/i.test(hay)) {
      return 'Struk Belanja';
    }
    if (/(check-bill|bill|resto|restoran|cafe|warung|rumah\s*makan|buffet|struk)/i.test(hay)) {
      return 'Struk Belanja';
    }
    return 'Struk Belanja';
  }

  function classifyReceiptStructure(rawText, merchantHint = '', aiCategoryHint = '') {
    const cleanMerchant = stripSlopStrings(sanitizeAIText(merchantHint || '')).replace(/^[~,\s.-]+|[~,\s.-]+$/g, '');
    const receiptType = detectReceiptType(rawText, cleanMerchant, aiCategoryHint);
    const categoryName = resolveTelegramCategory(aiCategoryHint || receiptType, `${rawText || ''} ${cleanMerchant}`);
    const noteBase = cleanMerchant && !/^(struk|bill|receipt|undefined|null)$/i.test(cleanMerchant)
      ? cleanMerchant
      : categoryName;
    return {
      receiptType,
      categoryName,
      note: noteBase.slice(0, 56)
    };
  }

  function parseReceiptTextToTx(rawText) {
    const text = stripSlopStrings(String(rawText || ''));
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    const priorityLines = lines.filter((l) => /(grand\s*total|total|harga|bayar|tagihan|subtotal|jumlah|tunai|kembalian)/i.test(l));
    const extractRupiahNums = (s) => {
      const matches = [...s.matchAll(/(?:rp\.?\s*)?(\d{1,3}(?:[.,\s]\d{3})+|\d{4,9})/gi)];
      return matches
        .map((m) => toIntRupiah(m[1].replace(/[.,\s](?=\d{3}\b)/g, '')))
        .filter((n) => n >= 500 && n <= 200000000);
    };

    let amount = 0;
    for (const line of priorityLines) {
      if (/kembalian|kembali|change/i.test(line)) continue;
      const nums = extractRupiahNums(line);
      if (nums.length) {
        amount = nums[nums.length - 1];
        break;
      }
    }
    if (!amount) {
      const allNums = extractRupiahNums(text).filter((n) => n < 100000000);
      if (allNums.length) amount = Math.max(...allNums);
    }

    let date = getTodayISO();
    const dmy = text.match(/\b(\d{2})[\/\-](\d{2})[\/\-](\d{4})\b/);
    if (dmy) {
      date = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    } else {
      const ymd = text.match(/\b(\d{4})[\/\-](\d{2})[\/\-](\d{2})\b/);
      if (ymd) date = `${ymd[1]}-${ymd[2]}-${ymd[3]}`;
    }

    const brandLine =
      lines.find((l) => /(momoyo|mie\s*gacoan|gacoan|sour\s*sally|j\.?\s*co|jco|indomaret|alfamart|alfamidi|kuota|axis|telkomsel|mart|toko|store|resto|buffet)/i.test(l) && !/struk\s*pembelian/i.test(l)) ||
      lines.find((l) => !/^(y\/n|tanggal|id\s*transaksi|no\.?\s*hp|table|date|open|print|\d{2}\/\d{2}\/\d{4})/i.test(l)) ||
      'Struk Belanja';

    const merchant = stripSlopStrings(sanitizeAIText(brandLine)).replace(/^[~,\s.-]+|[~,\s.-]+$/g, '').slice(0, 40) || 'Struk Belanja';
    const classified = classifyReceiptStructure(text, merchant);

    return {
      amount,
      date,
      note: classified.note,
      receiptType: classified.receiptType,
      categoryHint: classified.categoryName
    };
  }

  function enhanceBlurryReceiptDataUrl(dataUrl) {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(2, Math.max(1.25, 1400 / Math.max(img.width || 1, img.height || 1)));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 600) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 800) * scale));
          const ctx = canvas.getContext('2d');
          ctx.filter = 'grayscale(100%) contrast(165%) brightness(108%)';
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.9));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      } catch (_) {
        resolve(dataUrl);
      }
    });
  }

  function loadTesseractOCR() {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
      return Promise.resolve(window.Tesseract);
    }
    if (tesseractPromise) return tesseractPromise;
    tesseractPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.async = true;
      script.onload = () => resolve(window.Tesseract || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
    return tesseractPromise;
  }

  async function tryOcrReceiptLocal(dataUrl) {
    try {
      const Tess = await loadTesseractOCR();
      if (!Tess || typeof Tess.recognize !== 'function') return null;
      const enhancedUrl = await enhanceBlurryReceiptDataUrl(dataUrl);
      const runOnce = (srcUrl) => {
        const timer = new Promise((resolve) => setTimeout(() => resolve(''), 6500));
        const job = Tess.recognize(srcUrl, 'eng').then((r) => r?.data?.text || '');
        return Promise.race([job, timer]);
      };
      const [rawA, rawB] = await Promise.all([runOnce(dataUrl), runOnce(enhancedUrl)]);
      const mergedText = `${rawA || ''}\n${rawB || ''}`.trim();
      if (!mergedText) return null;
      const parsed = parseReceiptTextToTx(mergedText);
      if (parsed && toIntRupiah(parsed.amount) >= 500) {
        return parsed;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  async function tryOcrReceiptWithAI(dataUrl) {
    if (IS_DEMO_MODE) return null;
    if (!AI || typeof AI.getAIEndpoint !== 'function') return null;
    const endpoint = await AI.getAIEndpoint();
    if (!endpoint) return null;

    const base64 = dataUrl.split(',')[1] || '';
    if (!base64) return null;

    const enhancedUrl = await enhanceBlurryReceiptDataUrl(dataUrl);
    const enhancedBase64 = enhancedUrl.split(',')[1] || base64;

    const prompt =
      'Baca struk ini (meski buram/miring/terpotong) secara akurat dan anti-slop (jangan mengarang, jangan pakai frasa penolakan). ' +
      'Kembalikan HANYA JSON valid: {"merchant":"...","date":"YYYY-MM-DD","total":0,"receiptType":"Struk Pulsa / Kuota / Wifi | Struk Belanja","category":"Struk Pulsa / Kuota / Wifi | Struk Belanja | Belanja Harian | Cicilan / Utang | Sekolah / Pendidikan | Hiburan / Nongkrong | Jajan / Ngemil | Servis Kendaraan | Pulsa / Kuota / Wifi | Lainnya | Makan & Minum | Kesehatan / Obat | Tagihan / Listrik | Transportasi / Bensin"}';

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const killer = setTimeout(() => ctrl?.abort(), 4500);

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl?.signal,
        body: JSON.stringify({
          prompt,
          imageBase64: enhancedBase64,
          mimeType: 'image/jpeg'
        })
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const raw = stripSlopStrings(String(data?.reply || data?.text || data?.response || ''));
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;
      const parsed = JSON.parse(jsonMatch[0]);
      const amount = toIntRupiah(parsed.total);
      if (amount < 500 || amount > 200000000) return null;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? parsed.date : getTodayISO();
      const merchant = stripSlopStrings(sanitizeAIText(parsed.merchant || '')).replace(/^[~,\s.-]+|[~,\s.-]+$/g, '').slice(0, 40);
      const classified = classifyReceiptStructure(raw, merchant, parsed.category || parsed.receiptType || '');
      return {
        amount,
        date,
        note: classified.note,
        receiptType: classified.receiptType,
        categoryHint: classified.categoryName
      };
    } catch (_) {
      return null;
    } finally {
      clearTimeout(killer);
    }
  }

  async function ensureExpenseCategory(categoryName) {
    const cleanName = sanitizeAIText(categoryName || 'Struk Belanja').slice(0, 40);
    const categories = await dbGetAllSafe('categories');
    const expCats = categories.filter((c) => c.type === 'expense');

    const exact = expCats.find((c) => c.name.toLowerCase() === cleanName.toLowerCase());
    if (exact) return exact;

    const created = {
      id: uid('cat'),
      name: cleanName,
      type: 'expense',
      createdAt: new Date().toISOString()
    };
    await dbPutSafe('categories', created);
    return created;
  }

  async function saveScannedTransaction({ amount, date, note, categoryHint = '' }) {
    if (IS_DEMO_MODE) return blockDemoWrite('Scan Struk dinonaktifkan dalam Mode Demo (Read-Only).');
    const accounts = await dbGetAllSafe('accounts');
    const defaultAcc = accounts[0];
    if (!defaultAcc) {
      showToast('Belum ada akun/dompet untuk mencatat transaksi.', 'error');
      return false;
    }

    const cat = await ensureExpenseCategory(categoryHint || 'Struk Belanja');
    const cleanNote = sanitizeAIText(note || cat.name || 'Struk Belanja').slice(0, 64);
    const tx = {
      id: uid('tx'),
      type: 'expense',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : getTodayISO(),
      amount: toIntRupiah(amount),
      categoryId: cat?.id || null,
      accountId: defaultAcc.id,
      toAccountId: null,
      note: cleanNote,
      receiptType: sanitizeAIText(arguments[0]?.receiptType || cat.name),
      createdAt: new Date().toISOString()
    };

    await dbPutSafe('transactions', tx);
    await applyTxBalanceEffect(tx, false);
    await refreshNotifications(false);
    triggerSuccessFeedback(false);
    showToast(`Auto-input: ${formatRp(tx.amount)} • ${cat.name}`, 'success');
    if (currentPage === 'dashboard' || currentPage === 'transactions') {
      navigate(currentPage);
    }
    return true;
  }

  function showInlineScanQuickForm(reasonText) {
    const wrap = document.getElementById('scan-fallback-wrap');
    if (!wrap) return;
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">${escHtml(reasonText)}</div>
      <form id="scan-quick-form" style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <input type="text" name="note" value="Struk Belanja" placeholder="Deskripsi" style="flex:1; min-width:120px; padding:8px; border:2px solid var(--border); border-radius:10px; background:var(--input-bg); color:var(--text); font-family:inherit;" />
        <input type="text" name="cat" value="Struk Belanja" placeholder="Kategori" style="width:155px; padding:8px; border:2px solid var(--border); border-radius:10px; background:var(--input-bg); color:var(--text); font-family:inherit;" />
        <input type="number" name="amount" min="500" step="1" required placeholder="Total (Rp)" style="width:120px; padding:8px; border:2px solid var(--border); border-radius:10px; background:var(--input-bg); color:var(--text); font-family:inherit;" />
        <button type="submit" class="btn btn-sm btn-primary">Simpan</button>
      </form>
    `;
    document.getElementById('scan-quick-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const amount = toIntRupiah(fd.get('amount'));
      if (amount < 500) {
        showToast('Nominal minimal Rp500.', 'error');
        return;
      }
      const note = String(fd.get('note') || 'Struk Belanja').trim();
      const categoryHint = String(fd.get('cat') || 'Struk Belanja').trim();
      stopCameraStream();
      closeModal();
      await saveScannedTransaction({ amount, date: getTodayISO(), note, categoryHint });
    });
  }

  async function processReceiptImageDataUrl(dataUrl) {
    if (scanBusy) return;
    scanBusy = true;
    const statusEl = document.getElementById('scan-status');
    const scanBtn = document.getElementById('btn-capture-scan');
    if (statusEl) statusEl.textContent = 'Membaca jenis, tanggal & kategori struk...';
    if (scanBtn) {
      scanBtn.disabled = true;
      scanBtn.classList.add('ian-scanning-pulse');
    }

    try {
      const [aiRes, localRes] = await Promise.all([
        tryOcrReceiptWithAI(dataUrl),
        tryOcrReceiptLocal(dataUrl)
      ]);
      const parsed = aiRes || localRes;

      if (!parsed || toIntRupiah(parsed.amount) < 500) {
        if (statusEl) statusEl.textContent = 'Foto terlalu buram. Silakan lengkapi nominal struk:';
        showInlineScanQuickForm('Struk buram/terpotong — masukkan nominal & kategori:');
        return;
      }

      stopCameraStream();
      closeModal();
      await saveScannedTransaction(parsed);
    } finally {
      scanBusy = false;
      if (scanBtn) {
        scanBtn.disabled = false;
        scanBtn.classList.remove('ian-scanning-pulse');
      }
    }
  }

  async function openReceiptScannerModal() {
    if (IS_DEMO_MODE) return blockDemoWrite('Scan Struk dinonaktifkan dalam Mode Demo (Read-Only).');
    const appEl = document.getElementById('app');
    if (!appEl || appEl.classList.contains('hidden') || currentPage !== 'dashboard' || isDrawerCurrentlyOpen()) return;

    stopCameraStream();
    openModal(`
      <h3 style="margin:0 0 6px;">Scan Struk Belanja</h3>
      <div id="scan-status" style="font-size:12.5px; color:var(--text-muted); margin-bottom:8px;">Arahkan kamera ke struk, lalu tekan Scan untuk membaca transaksi secara otomatis.</div>
      <div style="position:relative; border:2px solid var(--border); border-radius:14px; overflow:hidden; background:#111; margin-bottom:10px;">
        <video id="scan-video" autoplay playsinline muted style="width:100%; max-height:300px; object-fit:cover; display:block;"></video>
        <img id="scan-preview-img" class="hidden" alt="Preview Struk" style="width:100%; max-height:300px; object-fit:contain; display:block; background:#181818;" />
        <canvas id="scan-canvas" class="hidden"></canvas>
        <label style="position:absolute; top:10px; right:10px; z-index:4; cursor:pointer; padding:6px 11px; border-radius:999px; border:2px solid var(--border); background:var(--surface); color:var(--text); font-size:11.5px; font-weight:800; box-shadow:0 2px 0 var(--border); display:inline-flex; align-items:center; gap:4px;">
          ⬆️ Upload
          <input type="file" id="inp-scan-file" accept="image/*" hidden />
        </label>
      </div>
      <div id="scan-fallback-wrap" class="hidden" style="margin-bottom:10px; padding:10px; border:1.5px solid var(--border); border-radius:12px; background:var(--surface);"></div>
      <div style="display:flex; gap:8px; align-items:center; justify-content:space-between;">
        <span style="flex:1;"></span>
        <button type="button" class="btn btn-primary" id="btn-capture-scan" style="min-width:120px;">📷 Scan</button>
        <div style="flex:1; display:flex; justify-content:flex-end;">
          <button type="button" class="btn btn-sm" id="btn-close-scan">Tutup</button>
        </div>
      </div>
    `);

    const video = document.getElementById('scan-video');
    const previewImg = document.getElementById('scan-preview-img');
    const statusEl = document.getElementById('scan-status');
    let lastPickedDataUrl = '';

    document.getElementById('btn-close-scan')?.addEventListener('click', () => {
      stopCameraStream();
      closeModal();
    });

    document.getElementById('inp-scan-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await readImageAsCompressedDataUrl(file, 960, 0.88);
        lastPickedDataUrl = compressed;
        if (video) video.classList.add('hidden');
        if (previewImg) {
          previewImg.src = compressed;
          previewImg.classList.remove('hidden');
        }
        await processReceiptImageDataUrl(compressed);
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || 'Gagal memuat gambar.';
      }
    });

    document.getElementById('btn-capture-scan')?.addEventListener('click', async () => {
      if (lastPickedDataUrl) {
        await processReceiptImageDataUrl(lastPickedDataUrl);
        return;
      }
      if (!video || !video.videoWidth || !video.videoHeight) {
        document.getElementById('inp-scan-file')?.click();
        return;
      }
      const canvas = document.getElementById('scan-canvas');
      const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      lastPickedDataUrl = dataUrl;
      await processReceiptImageDataUrl(dataUrl);
    });

    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        scanStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false
        });
        if (video) {
          video.srcObject = scanStream;
          await video.play().catch(() => {});
        }
      } catch (_) {
        if (statusEl) statusEl.textContent = 'Kamera tidak aktif. Tekan Upload di kanan atas.';
      }
    } else if (statusEl) {
      statusEl.textContent = 'Tekan Upload di kanan atas untuk memilih struk.';
    }
  }

  /* ==================== NOTIFIKASI, RANDOM POOL & APK BRIDGE ==================== */
  function generateRandomTimeSlot() {
    const startMin = 8 * 60;
    const endMin = 21 * 60 + 30;
    const pick = startMin + Math.floor(Math.random() * (endMin - startMin + 1));
    const hh = String(Math.floor(pick / 60)).padStart(2, '0');
    const mm = String(pick % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function pickDailyRandomBody(dateISO, seedIndex = 0) {
    const dateID = formatDateID(dateISO);
    const pool = [
      `Kamu belum mencatat transaksi keuangan hari ini (${dateID}). Yuk, catat pemasukan dan pengeluaranmu agar kondisi keuangan tetap terpantau dan lebih teratur.`,
      `Rekap harian (${dateID}): luangkan 1 menit untuk mencatat pengeluaran kecil agar arus kas tetap akurat.`,
      `Pengingat keuangan (${dateID}): cek saldo akun dan pastikan transaksi hari ini sudah masuk ke IAN Finance.`,
      `Jaga ritme finansialmu (${dateID}) — catat pemasukan & belanja sebelum lupa ya, Kak.`
    ];
    const dayNum = Number(String(dateISO || '').replace(/-/g, '')) || 1;
    const idx = (dayNum + seedIndex + Math.floor(Math.random() * pool.length)) % pool.length;
    return pool[idx];
  }

  function detectNativeApkBridge() {
    if (typeof window.AndroidInterface?.showNotification === 'function') return 'AndroidInterface';
    if (typeof window.IANNative?.notify === 'function') return 'IANNative';
    if (typeof window.WebViewBridge?.postMessage === 'function') return 'WebViewBridge';
    if (window.Capacitor?.Plugins?.LocalNotifications?.schedule) return 'Capacitor';
    if (window.cordova?.plugins?.notification?.local?.schedule) return 'Cordova';
    return null;
  }

  function getNotifPlatformStatus() {
    const bridge = detectNativeApkBridge();
    if (bridge) return { mode: 'native', label: `APK: ${bridge}` };
    if ('Notification' in window) {
      return { mode: 'web', label: Notification.permission === 'granted' ? 'HP: AKTIF' : `HP: ${Notification.permission}` };
    }
    return { mode: 'webview-fallback', label: 'IN-APP ALERT' };
  }

  async function recordSentNotification(title, body, severity = 'warn', action = 'transactions') {
    if (IS_DEMO_MODE) return null;
    const existing = (await dbGetSafe('meta', 'notif_sent_log_v1'))?.value;
    const list = Array.isArray(existing) ? existing : [];
    const entry = {
      id: uid('sent'),
      title: sanitizeAIText(title),
      body: sanitizeAIText(body),
      severity,
      action,
      sentAt: new Date().toISOString()
    };
    const next = [entry, ...list].slice(0, 30);
    await dbPutSafe('meta', { key: 'notif_sent_log_v1', value: next });
    return entry;
  }

  function showInAppSystemBanner(title, body) {
    clearTimeout(inAppBannerTimer);
    let banner = document.getElementById('ian-sys-notif-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'ian-sys-notif-banner';
      banner.style.position = 'fixed';
      banner.style.top = '12px';
      banner.style.left = '50%';
      banner.style.transform = 'translateX(-50%)';
      banner.style.width = 'min(440px, calc(100vw - 24px))';
      banner.style.zIndex = '2000';
      banner.style.padding = '12px 14px';
      banner.style.borderRadius = '16px';
      banner.style.border = '2.5px solid var(--border)';
      banner.style.background = 'var(--surface)';
      banner.style.boxShadow = '0 5px 0 var(--border)';
      document.body.appendChild(banner);
    }
    banner.innerHTML = `
      <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">
        <div>
          <div style="font-size:12px; font-weight:800;">🔔 ${escHtml(title)}</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${escHtml(body)}</div>
        </div>
        <button type="button" id="btn-close-sys-banner" style="border:none; background:transparent; font-weight:800; cursor:pointer; color:var(--text);">✕</button>
      </div>
    `;
    banner.classList.remove('hidden');
    banner.querySelector('#btn-close-sys-banner')?.addEventListener('click', () => banner.classList.add('hidden'));
    try { navigator.vibrate?.([120, 60, 120]); } catch (_) {}
    inAppBannerTimer = setTimeout(() => banner.classList.add('hidden'), 6500);
  }

  async function getOrCreateDailySchedule(forceReshuffle = false) {
    const today = getTodayISO();
    if (IS_DEMO_MODE) {
      return { date: today, slots: [], firedSlots: [], dailyBody: pickDailyRandomBody(today, 0) };
    }
    const saved = (await dbGetSafe('meta', 'notif_schedule_v1'))?.value;
    if (!forceReshuffle && saved && saved.date === today && Array.isArray(saved.slots) && saved.slots.length >= 2) {
      notifSchedule = saved;
      return saved;
    }
    const slots = [generateRandomTimeSlot(), generateRandomTimeSlot()].sort();
    if (slots[0] === slots[1]) {
      slots[1] = generateRandomTimeSlot();
      slots.sort();
    }
    const next = {
      date: today,
      slots,
      firedSlots: forceReshuffle ? [] : (saved?.date === today ? (saved.firedSlots || []) : []),
      dailyBody: saved?.date === today && saved.dailyBody ? saved.dailyBody : pickDailyRandomBody(today, 0)
    };
    await dbPutSafe('meta', { key: 'notif_schedule_v1', value: next });
    notifSchedule = next;
    return next;
  }

  async function buildSmartNotifications() {
    const today = getTodayISO();
    const month = getCurrentMonthISO();
    const [txs, installments, vehicles, debts, budgets, cats, readIdsObj, sentLogObj] = await Promise.all([
      dbGetAllSafe('transactions'),
      dbGetAllSafe('installments'),
      dbGetAllSafe('vehicles'),
      dbGetAllSafe('debts'),
      dbGetAllSafe('budgets'),
      dbGetAllSafe('categories'),
      dbGetSafe('meta', 'notif_read_ids'),
      dbGetSafe('meta', 'notif_sent_log_v1')
    ]);
    const readIds = new Set(Array.isArray(readIdsObj?.value) ? readIdsObj.value : []);
    const sentLogs = Array.isArray(sentLogObj?.value) ? sentLogObj.value : [];
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));
    const sched = await getOrCreateDailySchedule(false);

    const list = [];

    const hasTxToday = txs.some((t) => t.date === today);
    if (!hasTxToday) {
      const latestDailyLog = sentLogs.find((x) => x.action === 'transactions');
      list.push({
        id: `tx-missing-${today}`,
        title: 'Pengingat Pencatatan Harian',
        body: sched.dailyBody || pickDailyRandomBody(today, 0),
        sentAt: latestDailyLog?.sentAt || new Date().toISOString(),
        severity: 'warn',
        action: 'transactions'
      });
    }

    installments.filter((i) => i.status !== 'paid').forEach((i) => {
      const left = daysBetween(today, i.dueDate);
      if (left <= 3) {
        list.push({
          id: `inst-${i.id}-${i.dueDate}`,
          title: left < 0 ? 'Cicilan Lewat Tempo!' : 'Cicilan Mendekati Tempo',
          body: `${i.name} (${formatRp(i.monthlyAmount)}) jatuh tempo ${left < 0 ? `${Math.abs(left)} hari lalu` : `${left} hari lagi`}.`,
          sentAt: new Date().toISOString(),
          severity: 'danger',
          action: 'installments'
        });
      }
    });

    vehicles.forEach((v) => {
      const kmDue = toIntRupiah(v.km) >= toIntRupiah(v.nextKm);
      const daysDue = v.nextDate ? daysBetween(today, v.nextDate) <= 3 : false;
      if (kmDue || daysDue) {
        list.push({
          id: `veh-${v.id}-${v.nextDate || v.nextKm}`,
          title: 'Jadwal Servis Kendaraan',
          body: `${v.name} sudah mendekati/memasuki jadwal servis (${toIntRupiah(v.km).toLocaleString('id-ID')} KM).`,
          sentAt: new Date().toISOString(),
          severity: 'info',
          action: 'vehicles'
        });
      }
    });

    debts.filter((d) => d.status !== 'paid' && d.dueDate).forEach((d) => {
      const left = daysBetween(today, d.dueDate);
      if (left <= 2) {
        list.push({
          id: `debt-${d.id}-${d.dueDate}`,
          title: d.kind === 'debt' ? 'Jatuh Tempo Utang' : 'Jatuh Tempo Piutang',
          body: `${d.party} (${formatRp(d.remainingAmount)}) tempo ${formatDateID(d.dueDate)}.`,
          sentAt: new Date().toISOString(),
          severity: 'warn',
          action: 'debts'
        });
      }
    });

    const usedMap = {};
    txs.forEach((t) => {
      if (t.type === 'expense' && String(t.date || '').startsWith(month)) {
        usedMap[t.categoryId] = (usedMap[t.categoryId] || 0) + toIntRupiah(t.amount);
      }
    });
    budgets.filter((b) => b.month === month).forEach((b) => {
      const used = usedMap[b.categoryId] || 0;
      const pct = Math.round((used / Math.max(1, toIntRupiah(b.limitAmount))) * 100);
      if (pct >= 80) {
        list.push({
          id: `bud-${b.id}-${pct >= 100 ? 'full' : 'warn'}`,
          title: pct >= 100 ? 'Anggaran Terlampaui!' : 'Anggaran Hampir Habis',
          body: `Kategori ${catMap[b.categoryId] || 'Lainnya'} terpakai ${pct}% (${formatRp(used)} / ${formatRp(b.limitAmount)}).`,
          sentAt: new Date().toISOString(),
          severity: pct >= 100 ? 'danger' : 'warn',
          action: 'budgets'
        });
      }
    });

    return list.map((item) => ({ ...item, read: readIds.has(item.id) }));
  }

  function updateNotifBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    const unread = cachedNotifications.filter((n) => !n.read).length;
    badge.textContent = String(unread);
    badge.classList.toggle('hidden', unread === 0);
  }

  async function pushDeviceNotification(title, body, tag = 'ian-finance-alert', severity = 'warn', action = 'transactions') {
    if (IS_DEMO_MODE) return false;
    const cleanTitle = sanitizeAIText(title);
    const cleanBody = sanitizeAIText(body);
    await recordSentNotification(cleanTitle, cleanBody, severity, action);

    const bridge = detectNativeApkBridge();
    if (bridge === 'AndroidInterface') {
      try { window.AndroidInterface.showNotification(cleanTitle, cleanBody); return true; } catch (_) {}
    }
    if (bridge === 'IANNative') {
      try { window.IANNative.notify(cleanTitle, cleanBody); return true; } catch (_) {}
    }
    if (bridge === 'WebViewBridge') {
      try { window.WebViewBridge.postMessage(JSON.stringify({ type: 'notify', title: cleanTitle, body: cleanBody })); return true; } catch (_) {}
    }
    if (bridge === 'Capacitor') {
      try {
        await window.Capacitor.Plugins.LocalNotifications.schedule({
          notifications: [{ id: Date.now() % 2147483647, title: cleanTitle, body: cleanBody }]
        });
        return true;
      } catch (_) {}
    }
    if (bridge === 'Cordova') {
      try {
        window.cordova.plugins.notification.local.schedule({ id: Date.now() % 2147483647, title: cleanTitle, text: cleanBody });
        return true;
      } catch (_) {}
    }

    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (_) {}
      }
      if (Notification.permission === 'granted') {
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg && typeof reg.showNotification === 'function') {
              await reg.showNotification(cleanTitle, {
                body: cleanBody,
                tag,
                renotify: true,
                icon: './icon-192.png',
                badge: './icon-192.png'
              });
              showInAppSystemBanner(cleanTitle, cleanBody);
              return true;
            }
          }
        } catch (_) {}

        try {
          new Notification(cleanTitle, { body: cleanBody, tag });
          showInAppSystemBanner(cleanTitle, cleanBody);
          return true;
        } catch (_) {}
      }
    }

    showInAppSystemBanner(cleanTitle, cleanBody);
    return false;
  }

  async function requestDeviceNotifPermission() {
    if (IS_DEMO_MODE) {
      blockDemoWrite('Izin notifikasi dinonaktifkan di Mode Demo.');
      return 'denied';
    }
    const bridge = detectNativeApkBridge();
    if (bridge) {
      showToast(`Bridge APK (${bridge}) terdeteksi.`, 'success');
      return 'granted';
    }
    if (!('Notification' in window)) {
      showToast('WebView APK tidak mendukung status bar notif tanpa plugin native; banner aktif.', 'warn');
      return 'webview-fallback';
    }
    if (Notification.permission === 'granted') return 'granted';
    const perm = await Notification.requestPermission();
    if (perm === 'granted') showToast('Izin notifikasi HP aktif!', 'success');
    else showToast('Izin notifikasi belum diberikan; banner aktif.', 'warn');
    return perm;
  }

  async function refreshNotifications(triggerRandomCheck = false) {
    cachedNotifications = await buildSmartNotifications();
    updateNotifBadge();

    if (IS_DEMO_MODE || !triggerRandomCheck || !notifSchedule) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const nowHM = `${hh}:${mm}`;

    const dueSlot = notifSchedule.slots.find(
      (slot) => slot <= nowHM && !(notifSchedule.firedSlots || []).includes(slot)
    );
    if (!dueSlot) return;

    notifSchedule.firedSlots = [...new Set([...(notifSchedule.firedSlots || []), dueSlot])];
    await dbPutSafe('meta', { key: 'notif_schedule_v1', value: notifSchedule });

    const topItem = cachedNotifications[0] || {
      title: 'Pengingat Pencatatan Harian',
      body: pickDailyRandomBody(getTodayISO(), 1),
      severity: 'warn',
      action: 'transactions'
    };
    await pushDeviceNotification(topItem.title, topItem.body, `ian-${notifSchedule.date}-${dueSlot}`, topItem.severity, topItem.action);
  }

  function startNotificationScheduler() {
    if (IS_DEMO_MODE) return;
    clearInterval(notifPollTimer);
    notifPollTimer = setInterval(() => {
      refreshNotifications(true).catch(() => {});
    }, 60 * 1000);
  }

  async function openNotificationModal() {
    await refreshNotifications(false);
    const plat = getNotifPlatformStatus();
    const sentLogs = (await dbGetSafe('meta', 'notif_sent_log_v1'))?.value || [];

    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0;">Notifikasi & Pengingat</h3>
        <span class="badge ${plat.mode === 'web' || plat.mode === 'native' ? 'badge-income' : 'badge-warn'}">${escHtml(IS_DEMO_MODE ? 'DEMO' : plat.label)}</span>
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span>Jangan khawatir ketinggalan pengingat, sistem akan memberitahumu secara otomatis.</span>
        ${IS_DEMO_MODE ? '' : '<button type="button" class="btn btn-sm btn-info" id="btn-enable-hp-notif">Aktifkan & Tes HP</button>'}
      </div>
      <div style="max-height:220px; overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
        ${cachedNotifications.length ? cachedNotifications.map((n) => `
          <div style="padding:10px; border:1.5px solid var(--border); border-radius:12px; background:${n.read ? 'var(--input-bg)' : 'var(--surface)'};">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <strong style="font-size:13px;">${escHtml(n.title)}</strong>
              <span class="badge ${n.severity === 'danger' ? 'badge-expense' : n.severity === 'info' ? 'badge-transfer' : 'badge-warn'}">${escHtml(formatTimeWIB(n.sentAt))}</span>
            </div>
            <div style="font-size:12.5px; margin:4px 0 6px;">${escHtml(n.body)}</div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm btn-primary" data-go-notif="${n.action}">Buka Menu</button>
              ${IS_DEMO_MODE ? '' : `<button type="button" class="btn btn-sm" data-read-notif="${n.id}">${n.read ? 'Sudah Dibaca' : 'Tandai Dibaca'}</button>`}
            </div>
          </div>
        `).join('') : `<div class="empty-state">Semua aman! Tidak ada peringatan keuangan saat ini.</div>`}
        ${sentLogs.length ? `
          <div style="font-size:11.5px; font-weight:800; color:var(--text-muted); margin-top:4px;">Riwayat Notifikasi Terakhir</div>
          <div style="max-height:150px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-right:2px;">
            ${sentLogs.map((s, idx) => `
              <button type="button" class="notif-log-item" data-log-idx="${idx}" style="width:100%; text-align:left; padding:8px 10px; border:1.5px solid var(--border); border-radius:10px; background:var(--input-bg); color:var(--text); font-family:inherit; font-size:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; cursor:pointer;">
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escHtml(s.body)}</span>
                <span style="color:var(--text-muted); white-space:nowrap; font-weight:700;">${escHtml(formatTimeWIB(s.sentAt))}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `);

    document.querySelectorAll('.notif-log-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.logIdx);
        const item = sentLogs[idx];
        if (!item) return;
        closeModal();
        navigate('notification_detail', { notifItem: item });
      });
    });

    document.getElementById('btn-enable-hp-notif')?.addEventListener('click', async () => {
      await requestDeviceNotifPermission();
      const sample = cachedNotifications[0] || {
        title: 'Pengingat Pencatatan Harian',
        body: pickDailyRandomBody(getTodayISO(), 2),
        severity: 'warn',
        action: 'transactions'
      };
      const sent = await pushDeviceNotification(sample.title, sample.body, 'ian-test-notif', sample.severity, sample.action);
      showToast(sent ? 'Notifikasi dikirim ke HP!' : 'Banner notifikasi tampil (WebView APK tanpa plugin native).', 'success');
      openNotificationModal();
    });

    document.querySelectorAll('[data-go-notif]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.goNotif;
        closeModal();
        if (target) navigate(target);
      });
    });

    document.querySelectorAll('[data-read-notif]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.readNotif;
        const savedObj = await dbGetSafe('meta', 'notif_read_ids');
        const set = new Set(Array.isArray(savedObj?.value) ? savedObj.value : []);
        set.add(id);
        await dbPutSafe('meta', { key: 'notif_read_ids', value: [...set] });
        await refreshNotifications(false);
        openNotificationModal();
      });
    });
  }

  async function renderNotificationDetailPage() {
    const item = activeNotificationDetail;
    const el = document.getElementById('page-content');
    if (!item) {
      el.innerHTML = `
        <div class="card empty-state">
          Detail notifikasi tidak ditemukan.
          <div style="margin-top:10px;"><button class="btn btn-sm btn-primary" id="btn-back-dash">Kembali ke Dashboard</button></div>
        </div>
      `;
      document.getElementById('btn-back-dash')?.addEventListener('click', () => navigate('dashboard'));
      return;
    }

    const sentDateStr = item.sentAt ? formatDateID(String(item.sentAt).slice(0, 10)) : formatDateID(getTodayISO());
    const sentTimeStr = formatTimeWIB(item.sentAt);
    const badgeClass = item.severity === 'danger' ? 'badge-expense' : item.severity === 'info' ? 'badge-transfer' : 'badge-warn';

    el.innerHTML = `
      <div class="card card-lavender" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
          <button class="btn btn-sm" id="btn-back-from-notif">← Kembali</button>
          <span class="badge ${badgeClass}">${escHtml(sentTimeStr)}</span>
        </div>
        <h2 style="margin:0 0 6px; font-size:18px; color:var(--pastel-ink);">🔔 ${escHtml(item.title || 'Notifikasi')}</h2>
        <div style="font-size:12px; color:var(--pastel-ink); opacity:0.85; margin-bottom:12px;">
          Dikirim pada ${escHtml(sentDateStr)} • Pukul ${escHtml(sentTimeStr)}
        </div>
        <div style="padding:14px; border:2px solid var(--border); border-radius:14px; background:var(--surface); color:var(--text); font-size:14px; line-height:1.6;">
          ${escHtml(item.body || '-')}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:14px;">
          <button class="btn btn-primary" id="btn-notif-go-action">Buka Menu Terkait</button>
          <button class="btn" id="btn-notif-open-list">Daftar Notifikasi</button>
        </div>
      </div>
    `;

    document.getElementById('btn-back-from-notif')?.addEventListener('click', () => navigate('dashboard'));
    document.getElementById('btn-notif-go-action')?.addEventListener('click', () => navigate(item.action || 'transactions'));
    document.getElementById('btn-notif-open-list')?.addEventListener('click', () => {
      navigate('dashboard').then(() => openNotificationModal());
    });
  }

  /* ==================== PIN SECURITY ==================== */
  async function initPinScreen() {
    if (IS_DEMO_MODE) {
      await unlockApp();
      return;
    }
    const initialized = await SEC.isPinInitialized();
    pinBuffer = '';
    pinFirstEntry = '';
    pinSetupMode = !initialized;

    document.getElementById('pin-title').textContent = pinSetupMode ? 'Buat PIN Baru (6 Digit)' : 'Masukkan PIN';
    document.getElementById('pin-subtitle').textContent = pinSetupMode
      ? 'Buat PIN 6 digit sebagai kunci keamanan akun Anda.'
      : 'Masukkan 6 digit PIN untuk membuka IAN Finance';
    document.getElementById('pin-error').textContent = '';
    updatePinDots();
    const pinScreenEl = document.getElementById('pin-screen');
    if (pinScreenEl) {
      pinScreenEl.classList.remove('hidden');
      pinScreenEl.style.pointerEvents = 'auto';
      pinScreenEl.style.zIndex = '9999';
    }
    const pinKeypadEl = document.getElementById('pin-keypad');
    if (pinKeypadEl) pinKeypadEl.style.pointerEvents = 'auto';
    document.getElementById('app').classList.add('hidden');
    stopDashboardClock();
    syncScanDockVisibility();
  }

  function lockApp() {
    if (IS_DEMO_MODE) {
      blockDemoWrite('Mode Demo aktif (Read-Only).');
      return;
    }
    setSessionUnlocked(false);
    stopCameraStream();
    stopDashboardClock();
    initPinScreen();
  }

  function updatePinDots() {
    const dots = document.querySelectorAll('#pin-dots .pin-dot');
    dots.forEach((d, idx) => d.classList.toggle('filled', idx < pinBuffer.length));
  }

  async function handlePinKey(key) {
    if (IS_DEMO_MODE) return;
    const errEl = document.getElementById('pin-error');
    if (key === 'clear') { pinBuffer = ''; updatePinDots(); errEl.textContent = ''; return; }
    if (key === 'back') { pinBuffer = pinBuffer.slice(0, -1); updatePinDots(); return; }
    if (!/^\d$/.test(key) || pinBuffer.length >= 6) return;

    pinBuffer += key;
    updatePinDots();

    if (pinBuffer.length === 6) {
      if (pinSetupMode) {
        if (!pinFirstEntry) {
          pinFirstEntry = pinBuffer;
          pinBuffer = '';
          updatePinDots();
          document.getElementById('pin-title').textContent = 'Konfirmasi PIN Baru';
          document.getElementById('pin-subtitle').textContent = 'Masukkan ulang 6 digit PIN yang sama';
          errEl.textContent = '';
          return;
        }
        if (pinBuffer !== pinFirstEntry) {
          pinFirstEntry = '';
          pinBuffer = '';
          updatePinDots();
          document.getElementById('pin-title').textContent = 'Buat PIN Baru (6 Digit)';
          document.getElementById('pin-subtitle').textContent = 'Buat PIN 6 digit sebagai kunci keamanan akun Anda.';
          errEl.textContent = 'PIN tidak cocok. Silakan ulangi.';
          return;
        }
        await SEC.setPin(pinBuffer);
        showToast('PIN berhasil dibuat & diamankan!', 'success');
        unlockApp();
      } else {
        const res = await SEC.verifyPin(pinBuffer);
        pinBuffer = '';
        updatePinDots();
        if (res.ok) {
          errEl.textContent = '';
          unlockApp();
        } else {
          errEl.textContent = res.error || 'PIN salah.';
        }
      }
    }
  }

  async function unlockApp() {
    if (!IS_DEMO_MODE) setSessionUnlocked(true);
    document.getElementById('pin-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    layoutTopbarActions();
    renameSettingsNavToProfile();
    ensureSidebarTelegramNav();
    await syncSidebarProfileDock();
    await ensureBottomCenterScanButton();
    syncScanDockVisibility();
    resetIdleTimer();
    await navigate(currentPage);
    refreshNotifications(false).catch(() => {});
    ensureTelegramFloatingButton();
    syncTelegramTransactions(true).catch(() => {});
    // Auto-sync cepat 300ms saat tab aktif agar transaksi Telegram masuk tanpa refresh
    if (!window.__ianTgPollTimer) {
      let tgSyncBusy = false;
      window.__ianTgPollTimer = setInterval(() => {
        if (tgSyncBusy) return;
        if (document.visibilityState === 'visible' && !document.getElementById('app')?.classList.contains('hidden')) {
          tgSyncBusy = true;
          syncTelegramTransactions(true).finally(() => { tgSyncBusy = false; });
        }
      }, 300);
    }
  }

  /* ==================== GLOBAL EVENTS ==================== */
  function bindGlobalEvents() {
    const pinKeypad = document.getElementById('pin-keypad');
    if (pinKeypad && !pinKeypad.dataset.pinBound) {
      pinKeypad.dataset.pinBound = '1';
      let lastPinInputAt = 0;
      const triggerPinButton = (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn || !pinKeypad.contains(btn)) return;
        const now = Date.now();
        if (now - lastPinInputAt < 120) return;
        lastPinInputAt = now;
        if (e.cancelable) e.preventDefault();
        const rawKey = (btn.dataset.key || btn.dataset.num || btn.dataset.val || '').trim();
        const txt = (btn.textContent || '').trim().toLowerCase();
        let key = rawKey;
        if (!key) {
          if (/^[0-9]$/.test(txt)) key = txt;
          else if (txt === 'hapus' || txt === 'clear') key = 'clear';
          else key = 'back';
        }
        handlePinKey(key);
      };
      pinKeypad.addEventListener('pointerup', triggerPinButton);
      pinKeypad.addEventListener('click', triggerPinButton);
      document.addEventListener('keydown', (e) => {
        const pinScreen = document.getElementById('pin-screen');
        if (!pinScreen || pinScreen.classList.contains('hidden')) return;
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); handlePinKey(e.key); }
        else if (e.key === 'Backspace') { e.preventDefault(); handlePinKey('back'); }
        else if (e.key === 'Escape' || e.key === 'Delete') { e.preventDefault(); handlePinKey('clear'); }
      });
    }

    ['click', 'keydown', 'touchstart'].forEach((ev) =>
      document.addEventListener(ev, resetIdleTimer, { passive: true })
    );

    document.querySelectorAll('#sidebar-nav button, #sidebar-profile-anchor button, #bottom-nav button').forEach((btn) => {
      if (btn.id === 'btn-scan-receipt') return;
      btn.addEventListener('click', () => navigate(btn.dataset.page));
    });

    document.getElementById('btn-toggle-theme')?.addEventListener('click', async () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = (cur === 'dark' || cur === 'night') ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      if (!IS_DEMO_MODE) await DB.dbPut('meta', { key: 'theme', value: next });
      if (currentPage === 'dashboard') renderDashboard();
    });

    document.getElementById('btn-lock-now')?.addEventListener('click', lockApp);
    document.getElementById('btn-quick-tx')?.addEventListener('click', () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Tambah transaksi dinonaktifkan di Mode Demo.');
      openTransactionModal();
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('#btn-notif-bell')) {
        openNotificationModal();
        return;
      }
      if (e.target.closest('#btn-scan-receipt')) {
        openReceiptScannerModal();
        return;
      }
      const sideProfileBtn = e.target.closest('#sidebar-profile-anchor button[data-page]');
      if (sideProfileBtn?.dataset.page) {
        navigate(sideProfileBtn.dataset.page);
      }
    });

    const sidebar = document.querySelector('.sidebar');
    const drawerBackdrop = document.getElementById('drawer-backdrop');
    const openDrawer = () => {
      sidebar?.classList.add('drawer-open');
      drawerBackdrop?.classList.remove('hidden');
      syncSidebarProfileDock();
      ensureBottomCenterScanButton().catch(() => {});
      syncScanDockVisibility();
    };
    const closeDrawer = () => {
      sidebar?.classList.remove('drawer-open');
      drawerBackdrop?.classList.add('hidden');
      syncScanDockVisibility();
    };
    document.getElementById('btn-menu-drawer')?.addEventListener('click', openDrawer);
    drawerBackdrop?.addEventListener('click', closeDrawer);
    document.querySelectorAll('#sidebar-nav button, #sidebar-profile-anchor button').forEach((btn) => {
      btn.addEventListener('click', closeDrawer);
    });

    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') {
        stopCameraStream();
        closeModal();
      }
    });
  }

  function openModal(html) {
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    syncScanDockVisibility();
  }
  function closeModal() {
    stopCameraStream();
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
    syncScanDockVisibility();
  }

  /* ==================== TEXT, ANTI-SLOP & MOTION HELPERS ==================== */
  function sanitizeAIText(raw) {
    let cleaned = String(raw || '')
      .replace(/```[\s\S]*?```/g, (m) => m.replace(/```/g, '').trim())
      .replace(/\*\*/g, '')
      .replace(/^\s*\*\s+/gm, '• ')
      .replace(/\*/g, '')
      .replace(/#{1,6}\s*/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // Anti-slop: hapus basa-basi pembuka khas LLM
    const slopOpeners = [
      /^(tentu saja|tentu|baiklah|baik|halo|hai|oke|siap|dengan senang hati|sebagai asisten ai|sebagai model bahasa|berdasarkan pertanyaan anda|pertanyaan yang bagus|terima kasih telah bertanya)[,!:.!\s-]*/i,
      /^(saya akan membantu|saya siap membantu|mari kita bahas|berikut adalah|berikut ini adalah|ini adalah|perlu diketahui bahwa|pada dasarnya|secara keseluruhan|dalam hal ini)[:\s-]*/i
    ];
    for (let pass = 0; pass < 2; pass++) {
      for (const rx of slopOpeners) {
        cleaned = cleaned.replace(rx, '').trim();
      }
    }

    // Anti-slop: hapus frasa robotik / filler di tengah kalimat
    cleaned = stripSlopStrings(cleaned)
      .replace(/\b(penting untuk diingat bahwa|perlu dicatat bahwa|tidak dapat dipungkiri bahwa|dengan kata lain,)\s*/gi, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/ \n/g, '\n');

    // Anti-slop: hapus penutup klise yang tidak menambah informasi
    const slopClosers = [
      /\n*(semoga membantu|semoga bermanfaat|jika ada pertanyaan lain|jangan ragu untuk bertanya|apakah ada hal lain|kalau ada yang ingin ditanyakan|ada lagi yang bisa saya bantu|silakan beri tahu saya)[\s\S]*$/i
    ];
    for (const rx of slopClosers) {
      cleaned = cleaned.replace(rx, '').trim();
    }

    if (!cleaned || cleaned.length < 2) {
      return 'Tidak ada catatan tambahan.';
    }

    // Hapus baris duplikat (anti-loop / anti-halusinasi berulang)
    const lines = cleaned.split('\n');
    const seen = new Set();
    const deduped = [];
    for (const line of lines) {
      const norm = line.trim().toLowerCase();
      if (!norm) {
        if (deduped.length && deduped[deduped.length - 1] !== '') deduped.push('');
        continue;
      }
      if (norm.length > 18 && seen.has(norm)) continue;
      seen.add(norm);
      deduped.push(line.trim());
    }

    return deduped.join('\n').trim();
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function animateCount(el, target) {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = formatRp(target);
      return;
    }
    const duration = 520;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatRp(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function triggerSuccessFeedback(withConfetti = false) {
    if (prefersReducedMotion()) return;
    const chk = document.createElement('div');
    chk.className = 'success-check-pop';
    chk.textContent = '✓';
    document.body.appendChild(chk);
    setTimeout(() => chk.remove(), 680);

    document.querySelectorAll('.brand-logo').forEach((img) => {
      img.classList.remove('mascot-jump');
      void img.offsetWidth;
      img.classList.add('mascot-jump');
    });

    if (withConfetti) {
      const colors = ['#D9C18D', '#D19DB8', '#A99BD6', '#9CC8B9', '#9CBBD7'];
      for (let i = 0; i < 16; i++) {
        const dot = document.createElement('span');
        dot.className = 'confetti-dot';
        dot.style.left = `${40 + Math.random() * 20}%`;
        dot.style.top = '38%';
        dot.style.background = colors[i % colors.length];
        dot.style.setProperty('--dx', `${(Math.random() - 0.5) * 220}px`);
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 950);
      }
    }
  }

  function destroyCharts() {
    chartInstances.forEach((c) => c.destroy());
    chartInstances = [];
  }

  async function navigate(page, payload = null) {
    currentPage = page;
    saveSessionPage(page);
    if (page === 'notification_detail' && payload?.notifItem) {
      activeNotificationDetail = payload.notifItem;
    }
    destroyCharts();
    if (page !== 'dashboard') stopDashboardClock();

    document.querySelectorAll('#sidebar-nav button, #sidebar-profile-anchor button, #bottom-nav button').forEach((b) => {
      if (b.id === 'btn-scan-receipt') return;
      b.classList.toggle('active', b.dataset.page === page);
    });

    const titles = {
      dashboard: 'Dashboard Utama',
      transactions: 'Manajemen Transaksi',
      accounts: 'Akun & Dompet',
      installments: 'Manajemen Cicilan',
      vehicles: 'Kendaraan & Servis',
      savings: 'Target Tabungan',
      debts: 'Utang & Piutang',
      budgets: 'Anggaran Bulanan',
      calendar: 'Kalender Keuangan',
      ai: 'Asisten Keuangan AI',
      telegram: 'Catat via Telegram',
      reports: 'Laporan PDF',
      notification_detail: 'Detail Notifikasi',
      settings: 'Profil'
    };
    document.getElementById('page-title').textContent = titles[page] || 'IAN Finance';
    layoutTopbarActions();
    renameSettingsNavToProfile();
    ensureSidebarTelegramNav();
    await syncSidebarProfileDock();
    await ensureBottomCenterScanButton();
    syncScanDockVisibility();

    switch (page) {
      case 'dashboard': await renderDashboard(); break;
      case 'transactions': await renderTransactions(); break;
      case 'accounts': await renderAccounts(); break;
      case 'installments': await renderInstallments(); break;
      case 'vehicles': await renderVehicles(); break;
      case 'savings': await renderSavings(); break;
      case 'debts': await renderDebts(); break;
      case 'budgets': await renderBudgets(); break;
      case 'calendar': await renderCalendar(); break;
      case 'ai': await renderAI(); break;
      case 'telegram': await renderTelegramChat(); break;
      case 'reports': await renderReports(); break;
      case 'notification_detail': await renderNotificationDetailPage(); break;
      case 'settings': await renderSettings(); cleanupDuplicateUIElements(); break;
    }
    replayPageMotion();
  }

  /* ==================== 1. DASHBOARD ==================== */
  async function renderDashboard() {
    const month = getCurrentMonthISO();
    const clock = getJakartaClockParts();
    const { greeting, icon } = getGreetingByJakartaTime(clock);
    const [accounts, transactions, categories, installments, savings, debts, vehicles] = await Promise.all([
      dbGetAllSafe('accounts'),
      dbGetAllSafe('transactions'),
      dbGetAllSafe('categories'),
      dbGetAllSafe('installments'),
      dbGetAllSafe('savings_goals'),
      dbGetAllSafe('debts'),
      dbGetAllSafe('vehicles')
    ]);
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    const totalSaldo = accounts.reduce((s, a) => s + toIntRupiah(a.balance), 0);
    let incMonth = 0, expMonth = 0;
    const expByCat = {};
    transactions.forEach((tx) => {
      if (String(tx.date || '').startsWith(month)) {
        const amt = toIntRupiah(tx.amount);
        if (tx.type === 'income') incMonth += amt;
        if (tx.type === 'expense') {
          expMonth += amt;
          const cn = catMap[tx.categoryId] || 'Lainnya';
          expByCat[cn] = (expByCat[cn] || 0) + amt;
        }
      }
    });
    const totalTabungan = savings.reduce((s, g) => s + toIntRupiah(g.currentAmount), 0);
    const sisaCicilan = installments.filter((i) => i.status !== 'paid').reduce((s, i) => s + toIntRupiah(i.remainingAmount), 0);
    const utangAktif = debts.filter((d) => d.kind === 'debt' && d.status !== 'paid').reduce((s, d) => s + toIntRupiah(d.remainingAmount), 0);

    const recentTx = [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6);

    const el = document.getElementById('page-content');
    el.innerHTML = `
      <div class="card card-mint" style="margin-bottom:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <div style="flex:1; min-width:0;">
          <div id="dash-greeting-text" style="font-size:15px; font-weight:800; line-height:1.25;">${icon} ${escHtml(greeting)}, Kak!</div>
          <div style="display:flex; align-items:center; gap:8px; margin:7px 0;">
            <span style="font-size:10px; font-weight:800; padding:2px 8px; border:2px solid var(--border); border-radius:999px; background:var(--surface); box-shadow:0 2px 0 var(--border); white-space:nowrap;">INFO APLIKASI</span>
            <div style="height:2px; flex:1; background:var(--border); border-radius:999px;"></div>
          </div>
          <div style="font-size:12px; color:var(--pastel-ink); opacity:0.9; line-height:1.45;">${escHtml(DASHBOARD_DESC)}</div>
        </div>
        <div id="dash-analog-clock" style="flex-shrink:0; padding:2px;">${renderAnalogClockSVG(clock)}</div>
      </div>

      <div style="display:flex; align-items:center; gap:10px; margin:12px 0 14px;">
        <div style="height:2.5px; flex:1; background:var(--border); border-radius:999px;"></div>
        <span style="font-size:11px; font-weight:800; padding:3px 10px; border:2px solid var(--border); border-radius:999px; background:var(--surface); box-shadow:0 2px 0 var(--border); white-space:nowrap;">RINGKASAN UTAMA</span>
        <div style="height:2.5px; flex:1; background:var(--border); border-radius:999px;"></div>
      </div>

      <div class="stats-grid">
        <div class="card card-mint"><div class="stat-label">Total Saldo</div><div class="stat-value">${formatRp(totalSaldo)}</div></div>
        <div class="card card-sky"><div class="stat-label">Pemasukan Bulan Ini</div><div class="stat-value">${formatRp(incMonth)}</div></div>
        <div class="card card-pink"><div class="stat-label">Pengeluaran Bulan Ini</div><div class="stat-value">${formatRp(expMonth)}</div></div>
        <div class="card card-yellow"><div class="stat-label">Arus Kas Bersih</div><div class="stat-value">${formatRp(incMonth - expMonth)}</div></div>
        <div class="card card-lavender"><div class="stat-label">Total Tabungan</div><div class="stat-value">${formatRp(totalTabungan)}</div></div>
        <div class="card"><div class="stat-label">Sisa Cicilan Aktif</div><div class="stat-value">${formatRp(sisaCicilan)}</div></div>
        <div class="card"><div class="stat-label">Utang Belum Lunas</div><div class="stat-value">${formatRp(utangAktif)}</div></div>
        <div class="card"><div class="stat-label">Kendaraan Terdaftar</div><div class="stat-value">${vehicles.length} unit</div></div>
      </div>

      <div class="two-col">
        <div class="card">
          <h3 style="margin:0 0 10px; font-size:15px;">Pemasukan vs Pengeluaran (6 Bulan)</h3>
          <canvas id="chart-bar" height="190"></canvas>
        </div>
        <div class="card">
          <h3 style="margin:0 0 10px; font-size:15px;">Distribusi Pengeluaran Bulan Ini</h3>
          <canvas id="chart-doughnut" height="190"></canvas>
        </div>
      </div>

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0; font-size:15px;">Transaksi Terbaru</h3>
          <button class="btn btn-sm" id="dash-see-tx">Lihat Semua</button>
        </div>
        ${recentTx.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Catatan</th><th>Nominal</th></tr></thead>
              <tbody>
                ${recentTx.map((t) => `
                  <tr>
                    <td>${formatDateID(t.date)}</td>
                    <td><span class="badge badge-${t.type}">${t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer'}</span></td>
                    <td>${escHtml(catMap[t.categoryId] || 'Transfer')}</td>
                    <td>${escHtml(t.note || '-')}</td>
                    <td style="font-weight:800;">${formatRp(t.amount)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state">Belum ada transaksi. Klik <b>+ Transaksi</b> di pojok kanan atas untuk mulai mencatat.</div>`}
      </div>
    `;

    startDashboardClock();

    const statVals = el.querySelectorAll('.stat-value');
    if (statVals[0]) animateCount(statVals[0], totalSaldo);
    if (statVals[1]) animateCount(statVals[1], incMonth);
    if (statVals[2]) animateCount(statVals[2], expMonth);
    if (statVals[3]) animateCount(statVals[3], incMonth - expMonth);
    if (statVals[4]) animateCount(statVals[4], totalTabungan);

    document.getElementById('dash-see-tx').addEventListener('click', () => navigate('transactions'));

    if (window.Chart) {
      const themeMode = document.documentElement.getAttribute('data-theme');
      const isNight = themeMode === 'dark' || themeMode === 'night';
      const borderCol = isNight ? '#292D40' : '#292929';
      const tickCol = isNight ? '#F0EFF7' : '#292929';
      const gridCol = isNight ? 'rgba(240, 239, 247, 0.16)' : 'rgba(41, 41, 41, 0.12)';

      const months = [];
      const incSeries = [];
      const expSeries = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months.push(key);
        let im = 0, em = 0;
        transactions.forEach((tx) => {
          if (String(tx.date || '').startsWith(key)) {
            if (tx.type === 'income') im += toIntRupiah(tx.amount);
            if (tx.type === 'expense') em += toIntRupiah(tx.amount);
          }
        });
        incSeries.push(im);
        expSeries.push(em);
      }
      const barCtx = document.getElementById('chart-bar');
      if (barCtx) {
        chartInstances.push(new Chart(barCtx, {
          type: 'bar',
          data: {
            labels: months,
            datasets: [
              { label: 'Pemasukan', data: incSeries, backgroundColor: isNight ? '#9CC8B9' : '#4EAA78', borderColor: borderCol, borderWidth: 1.5 },
              { label: 'Pengeluaran', data: expSeries, backgroundColor: isNight ? '#D19DB8' : '#F08080', borderColor: borderCol, borderWidth: 1.5 }
            ]
          },
          options: {
            responsive: true,
            animation: { duration: prefersReducedMotion() ? 0 : 650 },
            scales: {
              x: { ticks: { color: tickCol }, grid: { color: gridCol } },
              y: { ticks: { color: tickCol }, grid: { color: gridCol } }
            },
            plugins: { legend: { position: 'bottom', labels: { color: tickCol } } }
          }
        }));
      }

      const dLabels = Object.keys(expByCat);
      const dData = Object.values(expByCat);
      const doughCtx = document.getElementById('chart-doughnut');
      if (doughCtx) {
        chartInstances.push(new Chart(doughCtx, {
          type: 'doughnut',
          data: {
            labels: dLabels.length ? dLabels : ['Belum ada pengeluaran'],
            datasets: [{
              data: dData.length ? dData : [1],
              backgroundColor: isNight
                ? ['#D19DB8', '#D9C18D', '#A99BD6', '#9CBBD7', '#9CC8B9', '#D4AA96']
                : ['#F08080', '#FFF0B3', '#DCD4FF', '#CDE8FF', '#C8E6C9', '#FFD8C2'],
              borderColor: borderCol,
              borderWidth: 1.5
            }]
          },
          options: {
            responsive: true,
            animation: { duration: prefersReducedMotion() ? 0 : 700 },
            plugins: { legend: { position: 'bottom', labels: { color: tickCol } } }
          }
        }));
      }
    }
  }

  /* ==================== 2. TRANSAKSI ==================== */
  async function openTransactionModal(editTx = null) {
    if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah/mengubah transaksi.');
    const [accounts, categories] = await Promise.all([dbGetAllSafe('accounts'), dbGetAllSafe('categories')]);
    const isEdit = Boolean(editTx);
    openModal(`
      <h3 style="margin:0 0 12px;">${isEdit ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}</h3>
      <form id="tx-form" class="form-grid">
        <div class="field">
          <label>Jenis</label>
          <select name="type" id="tx-type">
            <option value="expense" ${editTx?.type === 'expense' ? 'selected' : ''}>Pengeluaran</option>
            <option value="income" ${editTx?.type === 'income' ? 'selected' : ''}>Pemasukan</option>
            <option value="transfer" ${editTx?.type === 'transfer' ? 'selected' : ''}>Transfer Antar Akun</option>
          </select>
        </div>
        <div class="field">
          <label>Tanggal</label>
          <input type="date" name="date" required value="${editTx?.date || getTodayISO()}" />
        </div>
        <div class="field">
          <label>Nominal (Rp)</label>
          <input type="number" name="amount" min="1" step="1" required value="${editTx?.amount || ''}" placeholder="50000" />
        </div>
        <div class="field" id="tx-cat-wrap">
          <label>Kategori</label>
          <select name="categoryId" id="tx-cat-select"></select>
        </div>
        <div class="field">
          <label>Akun Sumber</label>
          <select name="accountId">
            ${accounts.map((a) => `<option value="${a.id}" ${editTx?.accountId === a.id ? 'selected' : ''}>${escHtml(a.name)} (${formatRp(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div class="field hidden" id="tx-to-acc-wrap">
          <label>Akun Tujuan</label>
          <select name="toAccountId">
            ${accounts.map((a) => `<option value="${a.id}" ${editTx?.toAccountId === a.id ? 'selected' : ''}>${escHtml(a.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field full">
          <label>Catatan</label>
          <input type="text" name="note" value="${escHtml(editTx?.note || '')}" placeholder="Contoh: Makan siang / Jajan / Gaji" />
        </div>
        <div class="field full" style="flex-direction:row; justify-content:flex-end; gap:8px; margin-top:6px;">
          <button type="button" class="btn" id="tx-cancel">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'}</button>
        </div>
      </form>
    `);

    const catSelect = document.getElementById('tx-cat-select');
    const syncTypeUI = () => {
      const t = document.getElementById('tx-type').value;
      document.getElementById('tx-cat-wrap').classList.toggle('hidden', t === 'transfer');
      document.getElementById('tx-to-acc-wrap').classList.toggle('hidden', t !== 'transfer');
      if (t !== 'transfer' && catSelect) {
        const filtered = categories.filter((c) => c.type === t);
        catSelect.innerHTML = filtered
          .map((c) => `<option value="${c.id}" ${editTx?.categoryId === c.id ? 'selected' : ''}>${escHtml(c.name)}</option>`)
          .join('');
      }
    };
    document.getElementById('tx-type').addEventListener('change', syncTypeUI);
    syncTypeUI();
    document.getElementById('tx-cancel').addEventListener('click', closeModal);

    document.getElementById('tx-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const type = fd.get('type');
      const amount = toIntRupiah(fd.get('amount'));
      const accountId = fd.get('accountId');
      const toAccountId = fd.get('toAccountId');
      if (amount <= 0) { showToast('Nominal harus lebih dari 0.', 'error'); return; }
      if (type === 'transfer' && accountId === toAccountId) {
        showToast('Akun sumber dan tujuan tidak boleh sama.', 'error'); return;
      }

      if (isEdit) await applyTxBalanceEffect(editTx, true);

      const tx = {
        id: editTx?.id || uid('tx'),
        type,
        date: fd.get('date'),
        amount,
        categoryId: type === 'transfer' ? null : fd.get('categoryId'),
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : null,
        note: String(fd.get('note') || '').trim(),
        createdAt: editTx?.createdAt || new Date().toISOString()
      };
      await dbPutSafe('transactions', tx);
      await applyTxBalanceEffect(tx, false);
      closeModal();
      triggerSuccessFeedback(tx.type === 'income');
      showToast(isEdit ? 'Transaksi diperbarui.' : 'Transaksi berhasil dicatat!', 'success');
      await refreshNotifications(false);
      navigate(currentPage);
    });
  }

  async function applyTxBalanceEffect(tx, revert = false) {
    if (IS_DEMO_MODE) return;
    const sign = revert ? -1 : 1;
    const amt = toIntRupiah(tx.amount);
    const acc = await dbGetSafe('accounts', tx.accountId);
    if (acc) {
      if (tx.type === 'income') acc.balance = toIntRupiah(acc.balance) + sign * amt;
      else if (tx.type === 'expense') acc.balance = toIntRupiah(acc.balance) - sign * amt;
      else if (tx.type === 'transfer') acc.balance = toIntRupiah(acc.balance) - sign * amt;
      await dbPutSafe('accounts', acc);
    }
    if (tx.type === 'transfer' && tx.toAccountId) {
      const toAcc = await dbGetSafe('accounts', tx.toAccountId);
      if (toAcc) {
        toAcc.balance = toIntRupiah(toAcc.balance) + sign * amt;
        await dbPutSafe('accounts', toAcc);
      }
    }
  }

  async function renderTransactions() {
    const [transactions, accounts, categories] = await Promise.all([
      dbGetAllSafe('transactions'), dbGetAllSafe('accounts'), dbGetAllSafe('categories')
    ]);
    const accMap = Object.fromEntries(accounts.map((a) => [a.id, a.name]));
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    transactions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const el = document.getElementById('page-content');
    el.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="form-grid">
          <div class="field"><label>Cari catatan</label><input id="f-search" placeholder="Ketik kata kunci..." /></div>
          <div class="field"><label>Jenis</label>
            <select id="f-type"><option value="">Semua</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option><option value="transfer">Transfer</option></select>
          </div>
        </div>
      </div>
      <div class="card">
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
          <h3 style="margin:0; font-size:15px;">Riwayat Transaksi (${transactions.length})</h3>
          <button class="btn btn-sm btn-primary" id="btn-add-tx">+ Tambah</button>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Akun</th><th>Catatan</th><th>Nominal</th><th>Aksi</th></tr></thead>
          <tbody id="tx-tbody"></tbody>
        </table></div>
      </div>
    `;

    const draw = () => {
      const q = document.getElementById('f-search').value.toLowerCase();
      const ft = document.getElementById('f-type').value;
      const filtered = transactions.filter((t) => {
        if (ft && t.type !== ft) return false;
        if (q && !(`${t.note} ${catMap[t.categoryId] || ''}`.toLowerCase().includes(q))) return false;
        return true;
      });
      document.getElementById('tx-tbody').innerHTML = filtered.length ? filtered.map((t) => `
        <tr>
          <td>${formatDateID(t.date)}</td>
          <td><span class="badge badge-${t.type}">${t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer'}</span></td>
          <td>${escHtml(t.type === 'transfer' ? 'Transfer' : (catMap[t.categoryId] || '-'))}</td>
          <td>${escHtml(accMap[t.accountId] || '-')} ${t.toAccountId ? '→ ' + escHtml(accMap[t.toAccountId] || '') : ''}</td>
          <td>${escHtml(t.note || '-')}</td>
          <td style="font-weight:800;">${formatRp(t.amount)}</td>
          <td>
            <button class="btn btn-sm" data-edit="${t.id}">Edit</button>
            <button class="btn btn-sm btn-danger" data-del="${t.id}">Hapus</button>
          </td>
        </tr>
      `).join('') : `<tr><td colspan="7" class="empty-state">Tidak ada transaksi ditemukan.</td></tr>`;

      document.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
        if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mengedit transaksi.');
        const tx = transactions.find((x) => x.id === b.dataset.edit);
        if (tx) openTransactionModal(tx);
      }));
      document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus transaksi.');
        if (!confirm('Hapus transaksi ini? Saldo akun akan dikembalikan otomatis.')) return;
        const tx = transactions.find((x) => x.id === b.dataset.del);
        if (tx) {
          await applyTxBalanceEffect(tx, true);
          await dbDeleteSafe('transactions', tx.id);
          showToast('Transaksi dihapus.', 'success');
          await refreshNotifications(false);
          renderTransactions();
        }
      }));
    };

    document.getElementById('f-search').addEventListener('input', draw);
    document.getElementById('f-type').addEventListener('change', draw);
    document.getElementById('btn-add-tx').addEventListener('click', () => openTransactionModal());
    draw();
  }

  /* ==================== 3. AKUN & DOMPET ==================== */
  async function renderAccounts() {
    const accounts = await dbGetAllSafe('accounts');
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px; font-size:15px;">Tambah Akun Baru</h3>
        <form id="acc-form" class="form-grid">
          <div class="field"><label>Nama Akun</label><input name="name" required placeholder="Contoh: BCA Utama" /></div>
          <div class="field"><label>Jenis</label>
            <select name="type"><option value="cash">Tunai</option><option value="bank">Bank</option><option value="ewallet">E-Wallet</option><option value="savings">Tabungan</option><option value="other">Lainnya</option></select>
          </div>
          <div class="field"><label>Saldo Awal (Rp)</label><input type="number" name="balance" value="0" required /></div>
          <div class="field"><label>Catatan</label><input name="note" placeholder="Opsional" /></div>
          <div class="field full"><button type="submit" class="btn btn-primary">+ Tambah Akun</button></div>
        </form>
      </div>
      <div class="stats-grid">
        ${accounts.map((a) => `
          <div class="card">
            <div class="stat-label">${escHtml(a.type.toUpperCase())}</div>
            <div style="font-weight:800; font-size:15px; margin-bottom:4px;">${escHtml(a.name)}</div>
            <div class="stat-value" style="margin-bottom:8px;">${formatRp(a.balance)}</div>
            <button class="btn btn-sm btn-danger" data-del-acc="${a.id}">Hapus</button>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('acc-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah akun.');
      const fd = new FormData(e.target);
      await dbPutSafe('accounts', {
        id: uid('acc'), name: String(fd.get('name')).trim(), type: fd.get('type'),
        balance: toIntRupiah(fd.get('balance')), note: String(fd.get('note') || '').trim(),
        createdAt: new Date().toISOString()
      });
      showToast('Akun ditambahkan.', 'success');
      renderAccounts();
    });
    document.querySelectorAll('[data-del-acc]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus akun.');
      if (!confirm('Hapus akun ini?')) return;
      await dbDeleteSafe('accounts', b.dataset.delAcc);
      renderAccounts();
    }));
  }

  /* ==================== 4. CICILAN ==================== */
  async function renderInstallments() {
    const items = await dbGetAllSafe('installments');
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Tambah Cicilan</h3>
        <form id="inst-form" class="form-grid">
          <div class="field"><label>Nama Cicilan</label><input name="name" required placeholder="Contoh: HP / Motor" /></div>
          <div class="field"><label>Penyedia</label><input name="provider" placeholder="Leasing / Bank" /></div>
          <div class="field"><label>Total Pinjaman / Sisa Pokok (Rp)</label><input type="number" name="total" required min="1" /></div>
          <div class="field"><label>Nominal per Bulan (Rp)</label><input type="number" name="monthly" required min="1" /></div>
          <div class="field"><label>Jatuh Tempo Berikutnya</label><input type="date" name="dueDate" required value="${getTodayISO()}" /></div>
          <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">+ Simpan Cicilan</button></div>
        </form>
      </div>
      <div class="two-col">
        ${items.length ? items.map((i) => {
          const pct = Math.min(100, Math.round(((toIntRupiah(i.totalAmount) - toIntRupiah(i.remainingAmount)) / Math.max(1, toIntRupiah(i.totalAmount))) * 100));
          const daysLeft = daysBetween(getTodayISO(), i.dueDate);
          return `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${escHtml(i.name)}</strong>
                <span class="badge ${i.status === 'paid' ? 'badge-income' : 'badge-warn'}">${i.status === 'paid' ? 'LUNAS' : `${daysLeft} hari lagi`}</span>
              </div>
              <div style="font-size:12.5px; color:var(--text-muted); margin:4px 0;">${escHtml(i.provider || '-')} • Tempo: ${formatDateID(i.dueDate)}</div>
              <div style="font-weight:800; margin:6px 0;">Sisa: ${formatRp(i.remainingAmount)} / ${formatRp(i.totalAmount)}</div>
              <div class="progress" style="margin-bottom:8px;"><span style="width:${pct}%"></span></div>
              <div style="display:flex; gap:6px;">
                ${i.status !== 'paid' ? `<button class="btn btn-sm btn-primary" data-pay-inst="${i.id}">Bayar ${formatRp(i.monthlyAmount)}</button>` : ''}
                <button class="btn btn-sm btn-danger" data-del-inst="${i.id}">Hapus</button>
              </div>
            </div>
          `;
        }).join('') : `<div class="card empty-state" style="grid-column:1/-1;">Belum ada cicilan tercatat.</div>`}
      </div>
    `;
    document.getElementById('inst-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah cicilan.');
      const fd = new FormData(e.target);
      const total = toIntRupiah(fd.get('total'));
      await dbPutSafe('installments', {
        id: uid('inst'), name: String(fd.get('name')).trim(), provider: String(fd.get('provider') || '').trim(),
        totalAmount: total, remainingAmount: total, monthlyAmount: toIntRupiah(fd.get('monthly')),
        dueDate: fd.get('dueDate'), status: 'active'
      });
      showToast('Cicilan ditambahkan.', 'success');
      await refreshNotifications(false);
      renderInstallments();
    });
    document.querySelectorAll('[data-pay-inst]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat membayar cicilan.');
      const it = items.find((x) => x.id === b.dataset.payInst);
      if (!it) return;
      const pay = Math.min(toIntRupiah(it.monthlyAmount), toIntRupiah(it.remainingAmount));
      it.remainingAmount = Math.max(0, toIntRupiah(it.remainingAmount) - pay);
      it.status = it.remainingAmount === 0 ? 'paid' : 'active';
      await dbPutSafe('installments', it);
      triggerSuccessFeedback(it.status === 'paid');
      showToast(`Pembayaran ${formatRp(pay)} tercatat.`, 'success');
      await refreshNotifications(false);
      renderInstallments();
    }));
    document.querySelectorAll('[data-del-inst]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus cicilan.');
      if (!confirm('Hapus data cicilan ini?')) return;
      await dbDeleteSafe('installments', b.dataset.delInst);
      await refreshNotifications(false);
      renderInstallments();
    }));
  }

  /* ==================== 5. KENDARAAN & SERVIS ==================== */
  async function renderVehicles() {
    const vehicles = await dbGetAllSafe('vehicles');
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Tambah Kendaraan & Jadwal Servis</h3>
        <form id="veh-form" class="form-grid">
          <div class="field"><label>Nama Kendaraan</label><input name="name" required placeholder="Contoh: Vario 160" /></div>
          <div class="field"><label>Plat / Nomor (opsional)</label><input name="plate" placeholder="A 1234 XY" /></div>
          <div class="field"><label>Kilometer Saat Ini (manual)</label><input type="number" name="km" value="0" min="0" /></div>
          <div class="field"><label>Target KM Servis Berikutnya</label><input type="number" name="nextKm" value="2000" min="0" /></div>
          <div class="field"><label>Tanggal Servis Berikutnya</label><input type="date" name="nextDate" value="${getTodayISO()}" /></div>
          <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">+ Simpan Kendaraan</button></div>
        </form>
      </div>
      <div class="two-col">
        ${vehicles.length ? vehicles.map((v) => {
          const kmAlert = toIntRupiah(v.km) >= toIntRupiah(v.nextKm);
          return `
            <div class="card">
              <div style="display:flex; justify-content:space-between;">
                <strong>${escHtml(v.name)}</strong>
                <span class="badge ${kmAlert ? 'badge-expense' : 'badge-income'}">${kmAlert ? 'Waktunya Servis!' : 'Aman'}</span>
              </div>
              <div style="font-size:12.5px; color:var(--text-muted); margin:4px 0;">${escHtml(v.plate || '-')} • Jadwal: ${formatDateID(v.nextDate)}</div>
              <div style="margin:6px 0; font-weight:700;">KM: ${toIntRupiah(v.km).toLocaleString('id-ID')} / Target: ${toIntRupiah(v.nextKm).toLocaleString('id-ID')}</div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-sm btn-info" data-upd-km="${v.id}">Update KM</button>
                <button class="btn btn-sm btn-danger" data-del-veh="${v.id}">Hapus</button>
              </div>
            </div>
          `;
        }).join('') : `<div class="card empty-state" style="grid-column:1/-1;">Belum ada kendaraan terdaftar.</div>`}
      </div>
    `;
    document.getElementById('veh-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah kendaraan.');
      const fd = new FormData(e.target);
      await dbPutSafe('vehicles', {
        id: uid('veh'), name: String(fd.get('name')).trim(), plate: String(fd.get('plate') || '').trim(),
        km: toIntRupiah(fd.get('km')), nextKm: toIntRupiah(fd.get('nextKm')), nextDate: fd.get('nextDate')
      });
      showToast('Kendaraan disimpan.', 'success');
      await refreshNotifications(false);
      renderVehicles();
    });
    document.querySelectorAll('[data-upd-km]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mengubah KM.');
      const v = vehicles.find((x) => x.id === b.dataset.updKm);
      if (!v) return;
      const val = prompt(`Masukkan kilometer terbaru untuk ${v.name}:`, v.km);
      if (val === null) return;
      v.km = toIntRupiah(val);
      await dbPutSafe('vehicles', v);
      await refreshNotifications(false);
      renderVehicles();
    }));
    document.querySelectorAll('[data-del-veh]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus kendaraan.');
      if (!confirm('Hapus kendaraan ini?')) return;
      await dbDeleteSafe('vehicles', b.dataset.delVeh);
      await refreshNotifications(false);
      renderVehicles();
    }));
  }

  /* ==================== 6. TABUNGAN ==================== */
  async function renderSavings() {
    const goals = await dbGetAllSafe('savings_goals');
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Tambah Target Tabungan</h3>
        <form id="sav-form" class="form-grid">
          <div class="field"><label>Nama Target</label><input name="name" required placeholder="Contoh: Dana Darurat" /></div>
          <div class="field"><label>Nominal Target (Rp)</label><input type="number" name="target" required min="1" /></div>
          <div class="field"><label>Saldo Awal Terkumpul (Rp)</label><input type="number" name="current" value="0" min="0" /></div>
          <div class="field"><label>Tanggal Target</label><input type="date" name="targetDate" /></div>
          <div class="field full"><button type="submit" class="btn btn-primary">+ Buat Target</button></div>
        </form>
      </div>
      <div class="two-col">
        ${goals.length ? goals.map((g) => {
          const pct = Math.min(100, Math.round((toIntRupiah(g.currentAmount) / Math.max(1, toIntRupiah(g.targetAmount))) * 100));
          return `
            <div class="card">
              <strong>${escHtml(g.name)}</strong>
              <div style="font-size:12.5px; color:var(--text-muted); margin:4px 0;">Target: ${formatDateID(g.targetDate)} (${pct}%)</div>
              <div style="font-weight:800; margin-bottom:6px;">${formatRp(g.currentAmount)} / ${formatRp(g.targetAmount)}</div>
              <div class="progress" style="margin-bottom:8px;"><span style="width:${pct}%"></span></div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-sm btn-primary" data-add-sav="${g.id}">+ Tambah Dana</button>
                <button class="btn btn-sm btn-danger" data-del-sav="${g.id}">Hapus</button>
              </div>
            </div>
          `;
        }).join('') : `<div class="card empty-state" style="grid-column:1/-1;">Belum ada target tabungan.</div>`}
      </div>
    `;
    document.getElementById('sav-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat membuat target tabungan.');
      const fd = new FormData(e.target);
      await dbPutSafe('savings_goals', {
        id: uid('sav'), name: String(fd.get('name')).trim(),
        targetAmount: toIntRupiah(fd.get('target')), currentAmount: toIntRupiah(fd.get('current')),
        targetDate: fd.get('targetDate') || null
      });
      renderSavings();
    });
    document.querySelectorAll('[data-add-sav]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah dana tabungan.');
      const g = goals.find((x) => x.id === b.dataset.addSav);
      const val = prompt(`Tambah saldo untuk ${g.name} (Rp):`, '100000');
      if (!val) return;
      g.currentAmount = toIntRupiah(g.currentAmount) + toIntRupiah(val);
      await dbPutSafe('savings_goals', g);
      triggerSuccessFeedback(g.currentAmount >= g.targetAmount);
      renderSavings();
    }));
    document.querySelectorAll('[data-del-sav]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus target tabungan.');
      if (!confirm('Hapus target ini?')) return;
      await dbDeleteSafe('savings_goals', b.dataset.delSav);
      renderSavings();
    }));
  }

  /* ==================== 7. UTANG & PIUTANG ==================== */
  async function renderDebts() {
    const items = await dbGetAllSafe('debts');
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Catat Utang / Piutang</h3>
        <form id="debt-form" class="form-grid">
          <div class="field"><label>Jenis</label><select name="kind"><option value="debt">Utang (Saya berutang)</option><option value="receivable">Piutang (Orang berutang ke saya)</option></select></div>
          <div class="field"><label>Nama Pihak</label><input name="party" required placeholder="Nama teman / lembaga" /></div>
          <div class="field"><label>Nominal (Rp)</label><input type="number" name="amount" required min="1" /></div>
          <div class="field"><label>Jatuh Tempo</label><input type="date" name="dueDate" value="${getTodayISO()}" /></div>
          <div class="field full"><button type="submit" class="btn btn-primary">+ Simpan</button></div>
        </form>
      </div>
      <div class="card table-wrap">
        <table class="data-table">
          <thead><tr><th>Jenis</th><th>Pihak</th><th>Sisa</th><th>Tempo</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${items.length ? items.map((d) => `
              <tr>
                <td><span class="badge ${d.kind === 'debt' ? 'badge-expense' : 'badge-income'}">${d.kind === 'debt' ? 'Utang' : 'Piutang'}</span></td>
                <td>${escHtml(d.party)}</td>
                <td style="font-weight:800;">${formatRp(d.remainingAmount)}</td>
                <td>${formatDateID(d.dueDate)}</td>
                <td>${d.status === 'paid' ? 'LUNAS' : 'Aktif'}</td>
                <td>
                  ${d.status !== 'paid' ? `<button class="btn btn-sm btn-primary" data-pay-debt="${d.id}">Lunasi</button>` : ''}
                  <button class="btn btn-sm btn-danger" data-del-debt="${d.id}">Hapus</button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="6" class="empty-state">Belum ada catatan utang/piutang.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('debt-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mencatat utang/piutang.');
      const fd = new FormData(e.target);
      const amt = toIntRupiah(fd.get('amount'));
      await dbPutSafe('debts', {
        id: uid('debt'), kind: fd.get('kind'), party: String(fd.get('party')).trim(),
        totalAmount: amt, remainingAmount: amt, dueDate: fd.get('dueDate'), status: 'active'
      });
      await refreshNotifications(false);
      renderDebts();
    });
    document.querySelectorAll('[data-pay-debt]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat melunasi utang/piutang.');
      const d = items.find((x) => x.id === b.dataset.payDebt);
      if (!d) return;
      d.remainingAmount = 0; d.status = 'paid';
      await dbPutSafe('debts', d);
      triggerSuccessFeedback(true);
      await refreshNotifications(false);
      renderDebts();
    }));
    document.querySelectorAll('[data-del-debt]').forEach((b) => b.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menghapus utang/piutang.');
      await dbDeleteSafe('debts', b.dataset.delDebt);
      await refreshNotifications(false);
      renderDebts();
    }));
  }

  /* ==================== 8. ANGGARAN ==================== */
  async function renderBudgets() {
    const month = getCurrentMonthISO();
    const [budgets, cats, txs] = await Promise.all([dbGetAllSafe('budgets'), dbGetAllSafe('categories'), dbGetAllSafe('transactions')]);
    const expCats = cats.filter((c) => c.type === 'expense' && !/data belum cukup|coba aju/i.test(c.name || ''));
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));

    const usedMap = {};
    txs.forEach((t) => {
      if (t.type === 'expense' && String(t.date || '').startsWith(month)) {
        usedMap[t.categoryId] = (usedMap[t.categoryId] || 0) + toIntRupiah(t.amount);
      }
    });

    const curBudgets = budgets.filter((b) => b.month === month);
    document.getElementById('page-content').innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Atur Anggaran Bulan Ini (${month})</h3>
        <form id="bud-form" class="form-grid">
          <div class="field"><label>Kategori Pengeluaran</label>
            <select name="categoryId">${expCats.map((c) => `<option value="${c.id}">${escHtml(c.name)}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Batas Anggaran (Rp)</label><input type="number" name="limitAmount" required min="1" /></div>
          <div class="field full"><button type="submit" class="btn btn-primary">Simpan Anggaran</button></div>
        </form>
      </div>
      <div class="two-col">
        ${curBudgets.length ? curBudgets.map((b) => {
          const used = usedMap[b.categoryId] || 0;
          const pct = Math.min(100, Math.round((used / Math.max(1, toIntRupiah(b.limitAmount))) * 100));
          const cls = pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : '';
          return `
            <div class="card">
              <div style="display:flex; justify-content:space-between;"><strong>${escHtml(catMap[b.categoryId] || '-')}</strong><span>${pct}%</span></div>
              <div style="font-size:13px; margin:6px 0;">Terpakai: <b>${formatRp(used)}</b> / ${formatRp(b.limitAmount)}</div>
              <div class="progress"><span class="${cls}" style="width:${pct}%"></span></div>
            </div>
          `;
        }).join('') : `<div class="card empty-state" style="grid-column:1/-1;">Belum ada anggaran untuk bulan ini.</div>`}
      </div>
    `;
    document.getElementById('bud-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menyimpan anggaran.');
      const fd = new FormData(e.target);
      const catId = fd.get('categoryId');
      await dbPutSafe('budgets', { id: `bud-${month}-${catId}`, month, categoryId: catId, limitAmount: toIntRupiah(fd.get('limitAmount')) });
      showToast('Anggaran disimpan.', 'success');
      await refreshNotifications(false);
      renderBudgets();
    });
  }

  /* ==================== 9. KALENDER ==================== */
  async function renderCalendar() {
    const [installments, vehicles, debts] = await Promise.all([dbGetAllSafe('installments'), dbGetAllSafe('vehicles'), dbGetAllSafe('debts')]);
    const events = [
      ...installments.filter((i) => i.status !== 'paid').map((i) => ({ date: i.dueDate, type: 'Cicilan', label: `${i.name} (${formatRp(i.monthlyAmount)})` })),
      ...vehicles.filter((v) => v.nextDate).map((v) => ({ date: v.nextDate, type: 'Servis', label: `Servis ${v.name}` })),
      ...debts.filter((d) => d.status !== 'paid' && d.dueDate).map((d) => ({ date: d.dueDate, type: d.kind === 'debt' ? 'Utang' : 'Piutang', label: `${d.party} (${formatRp(d.remainingAmount)})` }))
    ].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    document.getElementById('page-content').innerHTML = `
      <div class="card">
        <h3 style="margin:0 0 12px;">Agenda Keuangan Terdekat</h3>
        ${events.length ? events.map((ev) => `
          <div style="display:flex; justify-content:space-between; padding:10px; border-bottom:1.5px solid var(--border);">
            <div><strong>${escHtml(ev.label)}</strong><div style="font-size:12px; color:var(--text-muted);">${ev.type}</div></div>
            <span class="badge badge-warn">${formatDateID(ev.date)}</span>
          </div>
        `).join('') : `<div class="empty-state">Tidak ada jadwal cicilan, servis, atau jatuh tempo terdekat.</div>`}
      </div>
    `;
  }

  /* ==================== 10. ASISTEN AI ==================== */
  async function renderAI() {
    const el = document.getElementById('page-content');
    el.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0;">Asisten Keuangan Gemini AI</h3>
          <button class="btn btn-sm btn-danger" id="ai-clear">Hapus Riwayat</button>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          <button class="btn btn-sm" data-qp="Berapa pengeluaran saya bulan ini dan kategori terbesarnya?">Pengeluaran bulan ini</button>
          <button class="btn btn-sm" data-qp="Apakah kondisi keuangan saya sehat?">Cek kesehatan keuangan</button>
          <button class="btn btn-sm" data-qp="Berikan saran penghematan berdasarkan data saya.">Saran hemat</button>
        </div>
        <div class="chat-box" id="ai-chat-box"></div>
        <form id="ai-form" style="display:flex; gap:8px;">
          <input id="ai-input" placeholder="Tanyakan tentang keuangan Anda..." style="flex:1; padding:10px; border:2px solid var(--border); border-radius:12px; font-family:inherit; background:var(--input-bg); color:var(--text);" />
          <button type="submit" class="btn btn-primary" id="ai-send">Kirim</button>
        </form>
      </div>
    `;

    const drawChat = () => {
      const box = document.getElementById('ai-chat-box');
      if (!aiChatHistory.length) {
        box.innerHTML = `<div class="empty-state">${IS_DEMO_MODE ? 'Asisten AI dinonaktifkan dalam Mode Demo (Read-Only).' : 'Mulai percakapan dengan Asisten Gemini AI. Pertanyaan akan dianalisis berdasarkan data aktual di perangkat Anda (tanpa PIN).'}</div>`;
        return;
      }
      box.innerHTML = aiChatHistory.map((m) => {
        const displayText = m.role === 'model' ? sanitizeAIText(m.text) : m.text;
        return `<div class="chat-msg ${m.role}">${escHtml(displayText)}</div>`;
      }).join('');
      box.scrollTop = box.scrollHeight;
    };
    drawChat();

    const sendMsg = async (text) => {
      if (IS_DEMO_MODE) return blockDemoWrite('Asisten AI dinonaktifkan dalam Mode Demo.');
      const clean = text.trim();
      if (!clean) return;
      const sendBtn = document.getElementById('ai-send');
      const userMsg = { id: uid('ai'), role: 'user', text: clean, createdAt: new Date().toISOString() };
      aiChatHistory.push(userMsg);
      await dbPutSafe('ai_history', userMsg);
      drawChat();
      sendBtn.disabled = true; sendBtn.textContent = '...';

      try {
        const res = await AI.askAI(clean, aiChatHistory.slice(0, -1));
        const cleanReply = sanitizeAIText(res?.reply ?? res);
        const modelMsg = { id: uid('ai'), role: 'model', text: cleanReply, createdAt: new Date().toISOString() };
        aiChatHistory.push(modelMsg);
        await dbPutSafe('ai_history', modelMsg);
      } catch (err) {
        const errMsg = { id: uid('ai'), role: 'model', text: `⚠️ ${sanitizeAIText(err.message)}`, createdAt: new Date().toISOString() };
        aiChatHistory.push(errMsg);
        showToast(err.message, 'error');
      } finally {
        sendBtn.disabled = false; sendBtn.textContent = 'Kirim';
        drawChat();
      }
    };

    document.getElementById('ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('ai-input');
      const txt = inp.value; inp.value = '';
      sendMsg(txt);
    });
    document.querySelectorAll('[data-qp]').forEach((b) => b.addEventListener('click', () => sendMsg(b.dataset.qp)));
    document.getElementById('ai-clear').addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only).');
      if (!confirm('Hapus semua riwayat chat AI?')) return;
      await dbClearSafe('ai_history');
      aiChatHistory = [];
      drawChat();
    });
  }


  /* ==================== 10B. CATAT VIA TELEGRAM (CHAT INTERAKTIF) ==================== */
  function loadTelegramChatHistory() {
    try {
      const raw = localStorage.getItem(TG_CHAT_HISTORY_KEY);
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveTelegramChatHistory(list) {
    try {
      localStorage.setItem(TG_CHAT_HISTORY_KEY, JSON.stringify((list || []).slice(-60)));
    } catch (_) {}
  }

  function parseQuickTelegramExpense(text) {
    const clean = String(text || '').trim();
    if (!clean) return null;

    // Deteksi jenis transaksi
    const isIncome = /\b(gaji|pemasukan|masuk|dapat|bonus|tf masuk|transfer masuk|terima|jual)\b/i.test(clean);
    const type = isIncome ? 'income' : 'expense';

    // Ekstrak nominal (mendukung 15rb, 15k, 1.5jt, 25000, Rp 25.000)
    let amount = 0;
    const jtMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)\b/i);
    const rbMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu|k)\b/i);
    const rawNumMatch = clean.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,9})/i);

    if (jtMatch) {
      amount = Math.round(parseFloat(jtMatch[1].replace(',', '.')) * 1000000);
    } else if (rbMatch) {
      amount = Math.round(parseFloat(rbMatch[1].replace(',', '.')) * 1000);
    } else if (rawNumMatch) {
      amount = toIntRupiah(rawNumMatch[1].replace(/[.,]/g, ''));
    }

    if (amount < 500 || amount > 200000000) return null;

    const category = resolveTelegramCategory(clean);
    const note = sanitizeAIText(
      clean
        .replace(/(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)\b/gi, '')
        .replace(/(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+/gi, '')
        .replace(/\b\d{4,9}\b/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
    ) || category;

    return {
      type,
      amount,
      category,
      note: note.slice(0, 64),
      date: getTodayISO()
    };
  }

  /* Konfigurasi tombol bot Telegram — otomatis sinkron jika Worker mengirim daftar buttons/keyboard */
  const TG_DEFAULT_BUTTONS = [
    { id: 'sync_code', label: '🔑 Kode Sync Saya', action: 'sync_code' },
    { id: 'check_queue', label: '📊 Cek Antrean', action: 'check_queue' },
    { id: 'how_scan', label: '📷 Cara Scan Struk', action: 'how_scan' },
    { id: 'guide', label: '❓ Panduan Catat', action: 'guide' },
    { id: 'clear_queue', label: '🗑️ Kosongkan Antrean', action: 'clear_queue', full: true }
  ];
  const TG_BUTTONS_CACHE_KEY = 'ian_tg_bot_buttons_v1';

  function loadTelegramButtons() {
    try {
      const raw = localStorage.getItem(TG_BUTTONS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return TG_DEFAULT_BUTTONS;
  }

  function injectTelegramChatStyles() {
    if (document.getElementById('ian-tg-iphone-style')) return;
    const style = document.createElement('style');
    style.id = 'ian-tg-iphone-style';
    style.textContent = `
      .tg-header-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
      }
      .tg-header-title {
        margin: 0;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 16px;
        font-weight: 800;
        min-width: 0;
      }
      .tg-header-title span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tg-header-actions {
        display: flex;
        gap: 6px;
        margin-bottom: 10px;
      }
      .tg-header-actions .btn {
        flex: 1 1 0;
        justify-content: center;
        white-space: nowrap;
        padding: 6px 8px;
        font-size: 12px;
      }
      .tg-qp-strip {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding-bottom: 6px;
        margin-bottom: 8px;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      .tg-qp-strip::-webkit-scrollbar {
        display: none;
      }
      .tg-qp-strip .btn {
        flex: 0 0 auto;
        white-space: nowrap;
        border-radius: 999px;
        padding: 5px 11px;
        font-size: 11.5px;
      }
      #tg-chat-box.tg-iphone-box {
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
        padding: 12px 10px !important;
        min-height: 220px !important;
        max-height: 360px !important;
        overflow-y: auto !important;
        background: var(--input-bg) !important;
        border: 2px solid var(--border) !important;
        border-radius: 16px !important;
      }
      .tg-bubble-row {
        display: flex;
        width: 100%;
        flex: 0 0 auto;
      }
      .tg-bubble-row.is-user {
        justify-content: flex-end;
      }
      .tg-bubble-row.is-bot {
        justify-content: flex-start;
      }
      .tg-bubble {
        position: relative;
        width: fit-content;
        max-width: 82%;
        padding: 9px 13px 7px;
        border-radius: 18px;
        font-size: 13.5px;
        line-height: 1.4;
        word-break: break-word;
        white-space: pre-wrap;
        flex: 0 0 auto !important;
        height: auto !important;
        min-height: 0 !important;
        box-shadow: 0 1px 1px rgba(0, 0, 0, 0.08);
      }
      .tg-bubble-row.is-user .tg-bubble {
        background: #007AFF;
        color: #FFFFFF;
        border-bottom-right-radius: 5px;
      }
      .tg-bubble-row.is-bot .tg-bubble {
        background: #E9E9EB;
        color: #111111;
        border-bottom-left-radius: 5px;
      }
      [data-theme="dark"] .tg-bubble-row.is-bot .tg-bubble,
      [data-theme="night"] .tg-bubble-row.is-bot .tg-bubble {
        background: #2C2C2E;
        color: #F2F2F7;
      }
      .tg-bubble-time {
        font-size: 10px;
        opacity: 0.72;
        margin-top: 3px;
        text-align: right;
        line-height: 1;
      }
      .tg-bot-kbd {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        margin-top: 10px;
      }
      .tg-bot-kbd-btn {
        appearance: none;
        border: 2px solid var(--border);
        border-radius: 11px;
        background: var(--surface);
        color: var(--text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        padding: 8px 10px;
        cursor: pointer;
        text-align: center;
        box-shadow: 0 2px 0 var(--border);
        transition: transform 120ms ease, box-shadow 120ms ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tg-bot-kbd-btn:active {
        transform: translateY(2px);
        box-shadow: 0 0 0 var(--border);
      }
      .tg-bot-kbd-btn.is-full {
        grid-column: 1 / -1;
      }
      .tg-input-row {
        display: flex;
        gap: 8px;
        align-items: center;
        margin-top: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  async function renderTelegramChat() {
    injectTelegramChatStyles();
    const el = document.getElementById('page-content');
    const chatId = (localStorage.getItem(TG_CHAT_KEY) || '').trim();
    let history = loadTelegramChatHistory();
    let botButtons = loadTelegramButtons();

    if (IS_DEMO_MODE) {
      history = [
        {
          id: 'demo-tgm-1',
          role: 'bot',
          text: 'Halo! Bot IAN Finance Sync (Demo) siap dipakai. Kirim catatan cepat seperti "kopi 18rb" atau foto struk belanja.',
          time: '15.45 WIB'
        },
        {
          id: 'demo-tgm-2',
          role: 'user',
          text: 'Makan siang ayam geprek 22rb',
          time: '15.46 WIB'
        },
        {
          id: 'demo-tgm-3',
          role: 'bot',
          text: 'Tercatat (Simulasi Demo)\n• Pengeluaran: Rp22.000\n• Kategori: Makan & Minum\n• Status: Masuk antrean sync lokal.',
          time: '15.46 WIB'
        }
      ];
    } else if (!history.length) {
      history = [
        {
          id: uid('tgm'),
          role: 'bot',
          text: 'Kirim catatan pengeluaran/pemasukan langsung di sini (contoh: "jajan momoyo 15rb" atau "gaji 500rb") atau unggah foto struk dengan tombol gambar. Transaksi otomatis masuk ke IAN Finance.',
          time: formatTimeWIB()
        }
      ];
      saveTelegramChatHistory(history);
    }

    el.innerHTML = `
      <div class="card">
        <div class="tg-header-top">
          <h3 class="tg-header-title">
            ${TG_LOGO_SVG}
            <span>Catat via Telegram</span>
          </h3>
          <span class="badge ${chatId ? 'badge-income' : 'badge-warn'}" style="flex-shrink:0;">${chatId ? 'Terhubung' : 'Lokal / Siap Sync'}</span>
        </div>

        <div class="tg-header-actions">
          <button type="button" class="btn btn-sm btn-info" id="tg-chat-sync">🔄 Sync</button>
          <a href="${TG_BOT_URL}" target="_blank" rel="noopener" class="btn btn-sm btn-primary" style="text-decoration:none; display:inline-flex; align-items:center;">✈️ Buka Bot</a>
          <button type="button" class="btn btn-sm btn-danger" id="tg-chat-clear">Hapus</button>
        </div>

        <div class="tg-qp-strip">
          <button type="button" class="btn btn-sm" data-tg-qp="makan siang 20rb">Makan siang 20rb</button>
          <button type="button" class="btn btn-sm" data-tg-qp="jajan momoyo 15rb">Jajan momoyo 15rb</button>
          <button type="button" class="btn btn-sm" data-tg-qp="isi bensin 25rb">Isi bensin 25rb</button>
          <button type="button" class="btn btn-sm" data-tg-qp="beli kuota 50rb">Beli kuota 50rb</button>
        </div>

        <div id="tg-chat-box" class="tg-iphone-box"></div>

        <div id="tg-bot-kbd" class="tg-bot-kbd" aria-label="Tombol Bot Telegram"></div>

        <form id="tg-chat-form" class="tg-input-row">
          <label class="btn btn-sm" title="Kirim Foto Struk / Gambar" style="cursor:pointer; flex-shrink:0; height:40px; display:inline-flex; align-items:center; justify-content:center; padding:0 11px;">
            🖼️
            <input type="file" id="tg-chat-image" accept="image/*" hidden />
          </label>
          <input id="tg-chat-input" placeholder="Ketik catatan (cth: kopi 18rb)..." style="flex:1; min-width:0; padding:10px; border:2px solid var(--border); border-radius:12px; font-family:inherit; background:var(--input-bg); color:var(--text);" />
          <button type="submit" class="btn btn-primary" id="tg-chat-send" style="flex-shrink:0;">Kirim</button>
        </form>
      </div>
    `;

    const drawChat = () => {
      const box = document.getElementById('tg-chat-box');
      if (!box) return;
      box.innerHTML = history.map((m) => {
        const isUser = m.role === 'user';
        const imgHtml = m.imageDataUrl
          ? `<img src="${m.imageDataUrl}" alt="Lampiran struk" style="max-width:200px; max-height:200px; border-radius:12px; display:block; margin-bottom:6px;" />`
          : '';
        return `
          <div class="tg-bubble-row ${isUser ? 'is-user' : 'is-bot'}">
            <div class="tg-bubble">${imgHtml}${escHtml((m.text || '').trim())}${m.time ? `<div class="tg-bubble-time">${escHtml(m.time)}</div>` : ''}</div>
          </div>
        `;
      }).join('');
      box.scrollTop = box.scrollHeight;
    };
    drawChat();

    const pushMsg = (role, text, imageDataUrl = '') => {
      history.push({
        id: uid('tgm'),
        role,
        text: role === 'bot' ? sanitizeAIText(text) : String(text || ''),
        imageDataUrl,
        time: formatTimeWIB()
      });
      saveTelegramChatHistory(history);
      drawChat();
    };

    const drawBotButtons = () => {
      const wrap = document.getElementById('tg-bot-kbd');
      if (!wrap) return;
      wrap.innerHTML = botButtons.map((b) => `
        <button type="button" class="tg-bot-kbd-btn ${b.full ? 'is-full' : ''}" data-tg-btn="${escHtml(b.action || b.id || b.label)}">${escHtml(b.label)}</button>
      `).join('');
      wrap.querySelectorAll('[data-tg-btn]').forEach((btn) => {
        btn.addEventListener('click', () => handleBotButton(btn.dataset.tgBtn, btn.textContent || ''));
      });
    };

    const handleBotButton = async (action, label) => {
      const code = (localStorage.getItem(TG_CHAT_KEY) || '').trim();
      if (action === 'sync_code') {
        pushMsg('user', label || '🔑 Kode Sync Saya');
        pushMsg('bot', code
          ? `Kode aktivasi Telegram kamu: ${code}. Sudah terhubung dengan @IANFintechBot.`
          : 'Kode aktivasi Telegram belum diatur. Buka menu Profil → Telegram Ai Sync untuk menyimpan kode kamu.');
        return;
      }
      if (action === 'check_queue') {
        pushMsg('user', label || '📊 Cek Antrean');
        if (!code) {
          pushMsg('bot', 'Masukkan kode aktivasi Telegram dulu di menu Profil agar bisa mengecek antrean.');
          return;
        }
        try {
          const res = await fetch(`${TG_SYNC_BASE}?chat_id=${encodeURIComponent(code)}`, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const payload = await res.json();
          const list = Array.isArray(payload) ? payload : (payload?.transactions || payload?.data || payload?.items || []);
          pushMsg('bot', list.length
            ? `Ada ${list.length} transaksi menunggu di antrean Telegram. Tekan tombol Sync di atas untuk memasukkannya.`
            : 'Antrean Telegram kosong. Semua transaksi sudah sinkron.');
        } catch (err) {
          pushMsg('bot', `Gagal cek antrean: ${err?.message || 'Periksa koneksi.'}`);
        }
        return;
      }
      if (action === 'how_scan') {
        pushMsg('user', label || '📷 Cara Scan Struk');
        pushMsg('bot', 'Tekan ikon gambar (🖼️) di sebelah kolom ketik, lalu pilih foto struk belanja. Nominal, toko, dan kategori akan dibaca otomatis.');
        return;
      }
      if (action === 'guide') {
        pushMsg('user', label || '❓ Panduan Catat');
        pushMsg('bot', 'Format cepat yang didukung:\n• Pengeluaran: "makan siang 20rb", "bensin 25000", "kuota 50k"\n• Pemasukan: "gaji 2jt", "bonus 150rb"\n• Struk: kirim foto langsung lewat tombol gambar.');
        return;
      }
      if (action === 'clear_queue') {
        pushMsg('user', label || '🗑️ Kosongkan Antrean');
        if (!code) {
          pushMsg('bot', 'Kode aktivasi Telegram belum diatur.');
          return;
        }
        if (!confirm('Kosongkan antrean transaksi di server Telegram?')) return;
        try {
          await fetch(`${TG_SYNC_BASE}?chat_id=${encodeURIComponent(code)}`, { method: 'DELETE' });
          pushMsg('bot', 'Antrean transaksi di server Telegram sudah dikosongkan.');
        } catch (err) {
          pushMsg('bot', `Gagal mengosongkan antrean: ${err?.message || 'Periksa koneksi.'}`);
        }
        return;
      }
      // Fallback untuk tombol kustom baru yang dikirim dari bot Telegram
      pushMsg('user', label || action);
      pushMsg('bot', `Tombol "${label || action}" terdeteksi dari bot Telegram. Jika perlu sinkronisasi data, tekan Sync.`);
    };

    drawBotButtons();

    const handleSendText = async (rawText) => {
      const text = String(rawText || '').trim();
      if (!text) return;
      pushMsg('user', text);

      if (IS_DEMO_MODE) {
        const parsedDemo = parseQuickTelegramExpense(text);
        if (parsedDemo) {
          pushMsg('bot', `[Mode Demo] Terdeteksi ${parsedDemo.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}: ${parsedDemo.note} sebesar ${formatRp(parsedDemo.amount)} (${parsedDemo.category}). Tidak disimpan ke database.`);
        } else {
          pushMsg('bot', '[Mode Demo] Format belum terbaca. Coba tulis nominalnya, misalnya: "kopi susu 18rb".');
        }
        return;
      }

      const parsed = parseQuickTelegramExpense(text);
      if (!parsed) {
        pushMsg('bot', 'Nominal belum ketemu. Coba sertakan angka, misalnya: "makan siang 20rb" atau "gaji 500rb".');
        return;
      }

      try {
        const accounts = await dbGetAllSafe('accounts');
        const defaultAcc = accounts[0];
        if (!defaultAcc) {
          pushMsg('bot', 'Belum ada akun/dompet aktif. Buat akun dulu di menu Akun & Dompet.');
          return;
        }
        const cat = await ensureExpenseCategory(parsed.category);
        const tx = {
          id: uid('tg'),
          type: parsed.type,
          date: parsed.date,
          amount: parsed.amount,
          categoryId: cat?.id || null,
          accountId: defaultAcc.id,
          toAccountId: null,
          note: `${parsed.note} (Telegram)`,
          source: 'telegram',
          createdAt: new Date().toISOString()
        };
        await dbPutSafe('transactions', tx);
        await applyTxBalanceEffect(tx, false);
        await refreshNotifications(false);
        triggerSuccessFeedback(tx.type === 'income');

        const label = tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        pushMsg('bot', `Tercatat sebagai ${label}:
- Deskripsi: ${parsed.note}
- Nominal: ${formatRp(tx.amount)}
- Kategori: ${cat?.name || parsed.category}
- Akun: ${defaultAcc.name}`);
      } catch (err) {
        pushMsg('bot', `Gagal menyimpan transaksi: ${err?.message || 'Terjadi kesalahan.'}`);
      }
    };

    document.getElementById('tg-chat-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('tg-chat-input');
      const txt = inp?.value || '';
      if (inp) inp.value = '';
      await handleSendText(txt);
    });

    document.querySelectorAll('[data-tg-qp]').forEach((btn) => {
      btn.addEventListener('click', () => handleSendText(btn.dataset.tgQp));
    });

    document.getElementById('tg-chat-image')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = '';
      try {
        const dataUrl = await readImageAsCompressedDataUrl(file, 1080, 0.9);
        pushMsg('user', 'Mengirim foto struk...', dataUrl);

        if (IS_DEMO_MODE) {
          pushMsg('bot', '[Mode Demo] Foto diterima. OCR & auto-input dinonaktifkan di Mode Demo.');
          return;
        }

        const [aiRes, localRes] = await Promise.all([
          tryOcrReceiptWithAI(dataUrl),
          tryOcrReceiptLocal(dataUrl)
        ]);
        const merged = {
          amount: toIntRupiah(aiRes?.amount) >= 500 ? aiRes.amount : (localRes?.amount || 0),
          date: (aiRes?.date && aiRes.date !== getTodayISO()) ? aiRes.date : (localRes?.date || aiRes?.date || getTodayISO()),
          receiptType: aiRes?.receiptType || localRes?.receiptType || 'Struk Belanja',
          categoryHint: resolveTelegramCategory(aiRes?.categoryHint || localRes?.categoryHint || '', `${aiRes?.note || ''} ${localRes?.note || ''}`),
          note: (aiRes?.note && !/^[~,\s.-]+$/.test(aiRes.note)) ? aiRes.note : (localRes?.note || aiRes?.categoryHint || 'Struk Belanja')
        };

        if (toIntRupiah(merged.amount) < 500) {
          const fallbackTx = {
            amount: 0,
            date: merged.date,
            receiptType: merged.receiptType,
            categoryHint: merged.categoryHint,
            note: `${merged.note} (Perlu Cek Nominal)`
          };
          pushMsg('bot', `Struk buram terdeteksi sebagai ${merged.receiptType} (${merged.categoryHint}, tanggal ${formatDateID(merged.date)}). Nominal belum terbaca — ketik nominalnya (misal: "belanja 35rb") agar langsung tercatat.`);
          void fallbackTx;
          return;
        }

        const ok = await saveScannedTransaction(merged);
        if (ok) {
          pushMsg('bot', `Struk otomatis dicatat:\n• Tanggal: ${formatDateID(merged.date)}\n• Jenis Struk: ${merged.receiptType}\n• Kategori: ${merged.categoryHint}\n• Deskripsi: ${merged.note}\n• Nominal: ${formatRp(merged.amount)}`);
        } else {
          pushMsg('bot', 'Struk terbaca, tapi gagal disimpan ke database.');
        }
      } catch (err) {
        pushMsg('bot', `Gagal membaca gambar: ${err?.message || 'Format tidak didukung.'}`);
      }
    });

    document.getElementById('tg-chat-sync')?.addEventListener('click', async () => {
      const count = await syncTelegramTransactions(false);
      if (count > 0) {
        pushMsg('bot', `Sync selesai: ${count} transaksi baru dari @IANFintechBot masuk ke IAN Finance.`);
      } else {
        pushMsg('bot', 'Belum ada transaksi baru di antrean Telegram.');
      }
    });

    document.getElementById('tg-chat-clear')?.addEventListener('click', () => {
      if (!confirm('Hapus riwayat chat Telegram lokal?')) return;
      history = [];
      saveTelegramChatHistory(history);
      pushMsg('bot', 'Riwayat chat dibersihkan. Silakan kirim catatan atau foto struk baru.');
    });
  }

  /* ==================== 11. LAPORAN PDF ==================== */
  function toPdfAscii(str) {
    return String(str ?? '')
      .replace(/→/g, '->')
      .replace(/•/g, '-')
      .replace(/–|—/g, '-')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapePdfText(str) {
    return toPdfAscii(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function wrapPdfText(text, maxChars) {
    const clean = toPdfAscii(text);
    if (!clean) return ['-'];
    const words = clean.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      if (w.length > maxChars) {
        if (cur) { lines.push(cur); cur = ''; }
        for (let i = 0; i < w.length; i += maxChars) {
          lines.push(w.slice(i, i + maxChars));
        }
        continue;
      }
      const next = cur ? `${cur} ${w}` : w;
      if (next.length <= maxChars) cur = next;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function buildStructuredPdfBlob({ title, periodLabel, summary, headers, rows, netCashflow }) {
    const pageW = 595.28;
    const pageH = 841.89;
    const marginX = 36;
    const marginTop = 38;
    const marginBottom = 42;
    const usableW = pageW - marginX * 2;

    const colWidths = [68, 56, 92, 76, 133.28, 102];
    const colMaxChars = [11, 8, 14, 12, 21, 15];

    const pages = [];
    let ops = '';
    let y = 0;
    let pageNum = 0;

    const rgb = (r, g, b) => `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
    const strokeDark = rgb(41, 45, 64);
    const inkDark = rgb(41, 45, 64);

    const fillBox = (x, yy, w, h, colorRgb) =>
      `${colorRgb} rg\n${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f\n`;

    const strokeBox = (x, yy, w, h, colorRgb = strokeDark, lw = 0.95) =>
      `${colorRgb} RG\n${lw} w\n${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S\n`;

    const hLine = (x1, x2, yy, color = strokeDark, lw = 1) =>
      `${color} RG\n${lw} w\n${x1.toFixed(2)} ${yy.toFixed(2)} m ${x2.toFixed(2)} ${yy.toFixed(2)} l S\n`;

    const textCenter = (cx, w, yy, txt, font = 'F1', size = 8.2, color = inkDark) => {
      const clean = toPdfAscii(txt);
      const charW = font === 'F2' ? size * 0.52 : size * 0.48;
      const estW = Math.min(w - 6, clean.length * charW);
      const tx = cx + (w - estW) / 2;
      return `BT\n/${font} ${size} Tf\n${color} rg\n1 0 0 1 ${tx.toFixed(2)} ${yy.toFixed(2)} Tm\n(${escapePdfText(clean)}) Tj\nET\n`;
    };

    const drawSeparator = (label = '') => {
      y -= 7;
      ops += hLine(marginX, marginX + usableW, y, strokeDark, 1.3);
      ops += hLine(marginX, marginX + usableW, y - 3, rgb(148, 163, 184), 0.7);
      if (label) {
        const barY = y - 21;
        ops += fillBox(marginX, barY, usableW, 16, rgb(240, 242, 246));
        ops += strokeBox(marginX, barY, usableW, 16, strokeDark, 0.8);
        ops += textCenter(marginX, usableW, barY + 5.2, label, 'F2', 7.8, inkDark);
        y = barY - 5;
      } else {
        y -= 9;
      }
    };

    const drawWatermarkLayer = () => {
      let s = 'q\n/GSWM gs\n';
      const label = 'IAN FINANCE';
      const angle = -28 * (Math.PI / 180);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const stepX = 112;
      const stepY = 44;

      for (let yy = marginBottom - 20; yy <= pageH - marginTop + 30; yy += stepY) {
        const rowOffset = ((Math.round(yy / stepY) % 2) * (stepX * 0.45)) - 14;
        for (let xx = marginX - 40 + rowOffset; xx <= pageW - marginX + 50; xx += stepX) {
          const isAlt = ((Math.round(xx / stepX) + Math.round(yy / stepY)) % 3) === 0;
          const col = isAlt ? rgb(113, 128, 150) : rgb(41, 45, 64);
          const tx = xx + 6;
          const ty = yy + 4;
          s += `BT\n/F2 8 Tf\n${col} rg\n${cos.toFixed(3)} ${sin.toFixed(3)} ${(-sin).toFixed(3)} ${cos.toFixed(3)} ${tx.toFixed(2)} ${ty.toFixed(2)} Tm\n(${escapePdfText(label)}) Tj\nET\n`;
        }
      }
      s += 'Q\n';
      return s;
    };

    const headerColors = [
      rgb(156, 187, 215),
      rgb(156, 200, 185),
      rgb(169, 155, 214),
      rgb(217, 193, 141),
      rgb(240, 239, 247),
      rgb(209, 157, 184)
    ];

    const drawTableHeader = () => {
      const hh = 25;
      const topY = y - hh;
      let cx = marginX;
      headers.forEach((h, i) => {
        const w = colWidths[i];
        ops += fillBox(cx, topY, w, hh, headerColors[i] || rgb(169, 155, 214));
        ops += strokeBox(cx, topY, w, hh, strokeDark, 1.15);
        ops += textCenter(cx, w, topY + 9, h, 'F2', 8.3, inkDark);
        cx += w;
      });
      y = topY;
    };

    const startPage = () => {
      pageNum += 1;
      ops = drawWatermarkLayer();
      y = pageH - marginTop;

      const bannerH = 54;
      ops += fillBox(marginX + 2.5, y - bannerH - 2.5, usableW, bannerH, strokeDark);
      ops += fillBox(marginX, y - bannerH, usableW, bannerH, rgb(156, 200, 185));
      ops += strokeBox(marginX, y - bannerH, usableW, bannerH, strokeDark, 1.3);
      ops += textCenter(marginX, usableW, y - 20, `IAN FINANCE - ${title.toUpperCase()}`, 'F2', 12, inkDark);
      ops += textCenter(marginX, usableW, y - 35, `Periode: ${periodLabel}`, 'F1', 8.8, inkDark);
      ops += textCenter(marginX, usableW, y - 47, `Dicetak: ${formatDateID(getTodayISO())}`, 'F1', 8, inkDark);
      y -= bannerH + 6;

      drawSeparator('RINGKASAN KEUANGAN');

      const entries = Object.entries(summary || {});
      const gap = 8;
      const cardW = (usableW - gap * Math.max(0, entries.length - 1)) / Math.max(1, entries.length);
      const cardH = 40;
      const cardColors = [rgb(156, 187, 215), rgb(209, 157, 184), rgb(217, 193, 141)];
      entries.forEach(([k, v], idx) => {
        const x = marginX + idx * (cardW + gap);
        ops += fillBox(x + 2, y - cardH - 2, cardW, cardH, strokeDark);
        ops += fillBox(x, y - cardH, cardW, cardH, cardColors[idx % cardColors.length]);
        ops += strokeBox(x, y - cardH, cardW, cardH, strokeDark, 1.1);
        ops += textCenter(x, cardW, y - 15, k, 'F2', 7.8, inkDark);
        ops += textCenter(x, cardW, y - 31, v, 'F2', 10, inkDark);
      });
      y -= cardH + 6;

      drawSeparator(`RINCIAN TRANSAKSI (${rows.length} DATA)`);
      drawTableHeader();
    };

    const finishPage = (isLastPage) => {
      if (isLastPage && typeof netCashflow === 'string') {
        const totH = 25;
        if (y - totH < marginBottom + 16) {
          ops += hLine(marginX, marginX + usableW, marginBottom + 14, strokeDark, 1);
          ops += `BT\n/F1 7.5 Tf\n${rgb(90, 102, 118)} rg\n1 0 0 1 ${marginX} 24 Tm\n(Dokumen dihasilkan otomatis oleh IAN Finance - Lokal / IndexedDB) Tj\nET\n`;
          ops += `BT\n/F2 7.5 Tf\n${rgb(90, 102, 118)} rg\n1 0 0 1 ${(pageW - marginX - 58).toFixed(2)} 24 Tm\n(Halaman ${pageNum}) Tj\nET\n`;
          pages.push(ops);
          startPage();
        }
        const totY = y - totH;
        ops += fillBox(marginX, totY, usableW, totH, rgb(217, 193, 141));
        ops += strokeBox(marginX, totY, usableW, totH, strokeDark, 1.2);
        ops += textCenter(marginX, usableW, totY + 9, `TOTAL ARUS KAS BERSIH : ${netCashflow}`, 'F2', 9, inkDark);
        y = totY;
      }

      ops += hLine(marginX, marginX + usableW, marginBottom - 10, strokeDark, 1);
      ops += `BT\n/F1 7.5 Tf\n${rgb(90, 102, 118)} rg\n1 0 0 1 ${marginX} 24 Tm\n(Dokumen dihasilkan otomatis oleh IAN Finance - Lokal / IndexedDB) Tj\nET\n`;
      ops += `BT\n/F2 7.5 Tf\n${rgb(90, 102, 118)} rg\n1 0 0 1 ${(pageW - marginX - 58).toFixed(2)} 24 Tm\n(Halaman ${pageNum}) Tj\nET\n`;
      pages.push(ops);
    };

    startPage();

    if (!rows.length) {
      const emptyH = 34;
      ops += fillBox(marginX, y - emptyH, usableW, emptyH, rgb(255, 255, 255));
      ops += strokeBox(marginX, y - emptyH, usableW, emptyH, strokeDark, 1);
      ops += textCenter(marginX, usableW, y - 20, 'Tidak ada transaksi pada periode yang dipilih.', 'F1', 9.2, inkDark);
      y -= emptyH;
    } else {
      rows.forEach((row, rIdx) => {
        const wrappedCells = headers.map((_, cIdx) => wrapPdfText(row[cIdx] ?? '-', colMaxChars[cIdx]));
        const maxLines = Math.max(...wrappedCells.map((arr) => arr.length));
        const rowH = Math.max(24, maxLines * 11.5 + 9);

        if (y - rowH < marginBottom + 36) {
          finishPage(false);
          startPage();
        }

        const rowTop = y - rowH;
        const kind = row[1];
        const zebra = rIdx % 2 === 0 ? rgb(255, 255, 255) : rgb(247, 249, 252);

        const colBg = [
          rgb(236, 246, 255),
          kind === 'Masuk' ? rgb(225, 248, 236) : kind === 'Keluar' ? rgb(255, 230, 238) : rgb(255, 246, 219),
          rgb(242, 237, 255),
          rgb(255, 248, 232),
          zebra,
          kind === 'Masuk' ? rgb(220, 247, 233) : kind === 'Keluar' ? rgb(255, 224, 234) : rgb(240, 242, 246)
        ];

        let cx = marginX;
        wrappedCells.forEach((lines, cIdx) => {
          const w = colWidths[cIdx];
          ops += fillBox(cx, rowTop, w, rowH, colBg[cIdx]);
          ops += strokeBox(cx, rowTop, w, rowH, strokeDark, 0.95);

          const totalTextH = lines.length * 11.5;
          const startTextY = rowTop + (rowH + totalTextH) / 2 - 9.5;
          lines.forEach((line, lIdx) => {
            const ly = startTextY - lIdx * 11.5;
            const isAmt = cIdx === headers.length - 1;
            const isType = cIdx === 1;
            const font = isAmt || isType ? 'F2' : 'F1';
            const color = isAmt
              ? (kind === 'Masuk' ? rgb(28, 108, 72) : kind === 'Keluar' ? rgb(166, 44, 72) : inkDark)
              : inkDark;
            ops += textCenter(cx, w, ly, line, font, 8, color);
          });
          cx += w;
        });

        y = rowTop;
      });
    }

    finishPage(true);

    const objects = [];
    const addObj = (body) => {
      const id = objects.length + 1;
      objects.push(`${id} 0 obj\n${body}\nendobj\n`);
      return id;
    };

    const catalogId = addObj('');
    const pagesId = addObj('');
    const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const gsWmId = addObj('<< /Type /ExtGState /ca 0.065 /CA 0.065 >>');

    const pageIds = pages.map((stream) => {
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      return addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> /ExtGState << /GSWM ${gsWmId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
    });

    objects[catalogId - 1] = `${catalogId} 0 obj\n<< /Type /Catalog /Pages ${pagesId} 0 R >>\nendobj\n`;
    objects[pagesId - 1] = `${pagesId} 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>\nendobj\n`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj) => {
      offsets.push(pdf.length);
      pdf += obj;
    });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    return new Blob([pdf], { type: 'application/pdf' });
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function renderReports() {
    document.getElementById('page-content').innerHTML = `
      <div class="card">
        <h3 style="margin:0 0 10px;">Export Laporan PDF</h3>
        <form id="pdf-form" class="form-grid">
          <div class="field"><label>Dari Tanggal</label><input type="date" name="from" value="${getCurrentMonthISO()}-01" required /></div>
          <div class="field"><label>Sampai Tanggal</label><input type="date" name="to" value="${getTodayISO()}" required /></div>
          <div class="field full"><button type="submit" class="btn btn-primary">📄 Unduh Laporan PDF</button></div>
        </form>
      </div>
    `;
    document.getElementById('pdf-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Unduh PDF dinonaktifkan dalam Mode Demo (Read-Only).');
      const fd = new FormData(e.target);
      const from = String(fd.get('from') || '');
      const to = String(fd.get('to') || '');
      if (from && to && from > to) {
        showToast('Tanggal awal tidak boleh melebihi tanggal akhir.', 'error');
        return;
      }

      const [txs, cats, accounts] = await Promise.all([
        dbGetAllSafe('transactions'),
        dbGetAllSafe('categories'),
        dbGetAllSafe('accounts')
      ]);
      const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));
      const accMap = Object.fromEntries(accounts.map((a) => [a.id, a.name]));
      const filtered = txs.filter((t) => t.date >= from && t.date <= to).sort((a, b) => a.date.localeCompare(b.date));

      let inc = 0, exp = 0;
      const rows = filtered.map((t) => {
        const amt = toIntRupiah(t.amount);
        if (t.type === 'income') inc += amt;
        if (t.type === 'expense') exp += amt;
        const accLabel = accMap[t.accountId] || '-';
        const accFull = t.type === 'transfer' && t.toAccountId
          ? `${accLabel} -> ${accMap[t.toAccountId] || '-'}`
          : accLabel;
        return [
          formatDateID(t.date),
          t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer',
          t.type === 'transfer' ? 'Transfer' : (catMap[t.categoryId] || '-'),
          accFull,
          t.note || '-',
          formatRp(amt)
        ];
      });

      const netStr = formatRp(inc - exp);
      const filename = `IAN-Finance-${from}-${to}.pdf`;
      const reportPayload = {
        title: 'Laporan Transaksi',
        periodLabel: `${formatDateID(from)} s/d ${formatDateID(to)}`,
        summary: { 'Total Pemasukan': formatRp(inc), 'Total Pengeluaran': formatRp(exp), 'Arus Kas Bersih': netStr },
        headers: ['Tanggal', 'Jenis', 'Kategori', 'Akun', 'Catatan', 'Nominal'],
        rows,
        netCashflow: netStr,
        filename
      };

      const pdfBlob = PDF && typeof PDF.buildPdfBlob === 'function'
        ? PDF.buildPdfBlob(reportPayload)
        : buildStructuredPdfBlob(reportPayload);
      triggerBlobDownload(pdfBlob, filename);
      showToast('Laporan PDF rata tengah & full-grid berhasil diunduh.', 'success');
    });
  }

  /* ==================== 12. PROFIL (EX-PENGATURAN) ==================== */
  async function renderSettings() {
    const [endpoint, profile, accounts, txs] = await Promise.all([
      IS_DEMO_MODE ? Promise.resolve('') : AI.getAIEndpoint(),
      getUserProfile(),
      dbGetAllSafe('accounts'),
      dbGetAllSafe('transactions')
    ]);
    const totalSaldo = accounts.reduce((s, a) => s + toIntRupiah(a.balance), 0);
    const initials = getProfileInitials(profile.name);
    const roleEmailLine = [profile.role, profile.email].filter(Boolean).join(' • ');
    const isApk = isRunningInsideApkOrStandalone();

    document.getElementById('page-content').innerHTML = `
      <div class="card card-lavender" style="margin-bottom:14px;">
        <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
          <div style="position:relative; width:78px; height:78px; flex-shrink:0;">
            ${profile.avatarDataUrl
              ? `<img id="profile-avatar-preview" src="${profile.avatarDataUrl}" alt="Foto Profil" style="width:78px; height:78px; border-radius:999px; object-fit:cover; border:2.5px solid var(--border); box-shadow:0 3px 0 var(--border); display:block;" />`
              : `<div id="profile-avatar-preview" style="width:78px; height:78px; border-radius:999px; background:var(--mint); color:var(--pastel-ink); border:2.5px solid var(--border); box-shadow:0 3px 0 var(--border); display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:800;">${escHtml(initials)}</div>`
            }
          </div>
          <div style="flex:1; min-width:190px;">
            <div style="font-size:18px; font-weight:800; color:var(--pastel-ink);">${escHtml(profile.name)}</div>
            ${roleEmailLine ? `<div style="font-size:12.5px; color:var(--pastel-ink); opacity:0.85;">${escHtml(roleEmailLine)}</div>` : ''}
            ${profile.bio ? `<div style="font-size:12px; color:var(--pastel-ink); margin:4px 0 8px;">${escHtml(profile.bio)}</div>` : '<div style="margin:6px 0 8px;"></div>'}
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <label class="btn btn-sm btn-primary" style="cursor:pointer;">
                🖼️ Unggah Foto Profil
                <input type="file" id="inp-profile-avatar" accept="image/*" hidden />
              </label>
              ${profile.avatarDataUrl ? `<button type="button" class="btn btn-sm btn-danger" id="btn-remove-avatar">Hapus Foto</button>` : ''}
              <span class="badge badge-income">${accounts.length} Akun</span>
              <span class="badge badge-transfer">${txs.length} Transaksi</span>
              <span class="badge badge-warn">Saldo ${formatRp(totalSaldo)}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <h3 style="margin:0 0 10px;">Informasi Profil</h3>
          <form id="profile-form" class="form-grid">
            <div class="field full"><label>Nama Lengkap / Panggilan</label><input name="name" required value="${escHtml(profile.name)}" placeholder="Nama Anda" /></div>
            <div class="field"><label>Email / Kontak</label><input name="email" value="${escHtml(profile.email)}" placeholder="nama@email.com" /></div>
            <div class="field"><label>Status / Peran</label><input name="role" value="${escHtml(profile.role)}" placeholder="Contoh: Pelajar / Karyawan / Freelancer" /></div>
            <div class="field full"><label>Bio / Catatan Profil</label><input name="bio" value="${escHtml(profile.bio)}" placeholder="Tulis catatan singkat atau target keuangan Anda..." /></div>
            <div class="field full"><button type="submit" class="btn btn-primary">Simpan Profil</button></div>
          </form>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;">Backend Gemini AI (Cloudflare Worker)</h3>
          <div class="field" style="margin-bottom:8px;">
            <label>URL Endpoint Worker</label>
            <input id="set-ai-url" value="${escHtml(endpoint)}" placeholder="[https://nama-worker.workers.dev](https://nama-worker.workers.dev)" />
          </div>
          <div style="display:flex; gap:8px; margin-bottom:8px;">
            <button class="btn btn-primary btn-sm" id="btn-save-ai">Simpan</button>
            <button class="btn btn-info btn-sm" id="btn-test-ai">Uji Koneksi</button>
          </div>
          <div id="ai-status" style="font-size:12.5px; font-weight:700;">Status: ${IS_DEMO_MODE ? 'Dinonaktifkan di Mode Demo' : 'Belum diuji'}</div>
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <h3 style="margin:0; display:inline-flex; align-items:center; gap:7px;">${TG_LOGO_SVG}<span>Telegram Ai Sync</span></h3>
            <span id="tg-status-badge" class="badge ${(localStorage.getItem(TG_CHAT_KEY) || '').trim() ? 'badge-income' : 'badge-warn'}">${(localStorage.getItem(TG_CHAT_KEY) || '').trim() ? 'Terhubung' : 'Belum Terhubung'}</span>
          </div>
          <div style="font-size:12.5px; color:var(--text-muted); margin-bottom:8px;">
            Hubungkan Telegram menggunakan kode aktivasi untuk mencatat pengeluaran melalui pesan dan memindai struk belanja secara otomatis dengan bantuan AI.
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label>kode aktivasi telegram</label>
            <input id="set-tg-chat-id" value="${escHtml((localStorage.getItem(TG_CHAT_KEY) || '').trim())}" placeholder="Hubungkan dengan kode dari bot" />
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-sync-tg">💾 Simpan Koneksi</button>
            <a href="${TG_BOT_URL}" target="_blank" rel="noopener" class="btn btn-info btn-sm" style="text-decoration:none;">✈️ Buka Telegram Bot</a>
          </div>
          <div id="tg-sync-status" style="font-size:12px; font-weight:700; color:var(--text-muted);"></div>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;">Ganti PIN Keamanan</h3>
          <form id="pin-change-form" class="form-grid">
            <div class="field full"><label>PIN Baru (6 digit)</label><input type="password" inputmode="numeric" maxlength="6" name="newPin" required /></div>
            <div class="field full"><button type="submit" class="btn btn-warn">Simpan PIN Baru</button></div>
          </form>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;">Backup & Restore (JSON)</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="btn-export-json">⬇️ Export JSON</button>
            <label class="btn btn-sm" style="cursor:pointer;">⬆️ Import JSON<input type="file" id="inp-import-json" accept="application/json" hidden /></label>
          </div>
        </div>

        ${!isApk ? `
        <div class="card card-mint">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <h3 style="margin:0;">Install IAN Finance</h3>
          </div>
          <div style="font-size:12.5px; color:var(--pastel-ink); opacity:0.9; line-height:1.45; margin-bottom:10px;">
            Tambahkan IAN Finance ke layar utama perangkatmu untuk akses lebih cepat dan pengalaman seperti aplikasi native.
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-download-apk">📲 Pasang Aplikasi Sekarang</button>
          </div>
          <div id="apk-download-status" style="font-size:11.5px; color:var(--pastel-ink); margin-top:6px; font-weight:700;"></div>
        </div>
        ` : ''}
      </div>
    `;

    let pendingAvatar = profile.avatarDataUrl || '';

    document.getElementById('inp-profile-avatar')?.addEventListener('change', async (e) => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mengubah foto profil.');
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        pendingAvatar = await readImageAsCompressedDataUrl(file, 360, 0.82);
        const current = await getUserProfile();
        await saveUserProfile({ ...current, avatarDataUrl: pendingAvatar });
        await syncSidebarProfileDock();
        await ensureBottomCenterScanButton();
        showToast('Foto profil diperbarui!', 'success');
        renderSettings();
      } catch (err) {
        showToast(err.message || 'Gagal memuat foto profil.', 'error');
      }
    });

    document.getElementById('btn-remove-avatar')?.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only).');
      const current = await getUserProfile();
      await saveUserProfile({ ...current, avatarDataUrl: '' });
      pendingAvatar = '';
      await syncSidebarProfileDock();
      await ensureBottomCenterScanButton();
      showToast('Foto profil dihapus.', 'success');
      renderSettings();
    });

    document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mengubah profil.');
      const fd = new FormData(e.target);
      const current = await getUserProfile();
      await saveUserProfile({
        ...current,
        name: String(fd.get('name') || '').trim() || DEFAULT_PROFILE.name,
        email: String(fd.get('email') || '').trim(),
        role: String(fd.get('role') || '').trim(),
        bio: String(fd.get('bio') || '').trim(),
        avatarDataUrl: pendingAvatar
      });
      await syncSidebarProfileDock();
      await ensureBottomCenterScanButton();
      showToast('Profil berhasil disimpan!', 'success');
      renderSettings();
    });

    document.getElementById('btn-save-ai').addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only).');
      await AI.setAIEndpoint(document.getElementById('set-ai-url').value);
      showToast('Endpoint AI disimpan.', 'success');
    });
    document.getElementById('btn-test-ai').addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Uji koneksi AI dinonaktifkan di Mode Demo.');
      const statusEl = document.getElementById('ai-status');
      statusEl.textContent = 'Menguji koneksi...';
      const res = await AI.testAIConnection(document.getElementById('set-ai-url').value);
      statusEl.textContent = res.ok ? `✅ Connected (${res.model})` : `❌ Gagal: ${res.error}`;
      statusEl.style.color = res.ok ? 'var(--income)' : 'var(--expense)';
    });
    document.getElementById('btn-save-sync-tg')?.addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): sync Telegram dinonaktifkan.');
      const val = (document.getElementById('set-tg-chat-id')?.value || '').trim();
      const statusEl = document.getElementById('tg-sync-status');
      localStorage.setItem(TG_CHAT_KEY, val);
      updateTelegramStatusBadge();
      if (!val) {
        if (statusEl) statusEl.textContent = 'Kode Sync Telegram dihapus.';
        showToast('Kode Sync Telegram dihapus.', 'info');
        return;
      }
      if (statusEl) statusEl.textContent = 'Menyinkronkan transaksi dari Telegram...';
      await syncTelegramTransactions(false, statusEl);
    });

    document.getElementById('pin-change-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat mengubah PIN.');
      try {
        await SEC.setPin(new FormData(e.target).get('newPin'));
        e.target.reset();
        showToast('PIN berhasil diperbarui!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
    document.getElementById('btn-export-json').addEventListener('click', async () => {
      if (IS_DEMO_MODE) return blockDemoWrite('Export JSON dinonaktifkan di Mode Demo.');
      const dump = await DB.exportAllData();
      downloadFile(`ian-finance-backup-${getTodayISO()}.json`, JSON.stringify(dump, null, 2));
      showToast('Backup JSON berhasil diunduh.', 'success');
    });
    document.getElementById('inp-import-json').addEventListener('change', async (e) => {
      if (IS_DEMO_MODE) return blockDemoWrite('Import JSON dinonaktifkan di Mode Demo.');
      const file = e.target.files?.[0];
      if (!file) return;
      if (!confirm('Menimpa data saat ini dengan file backup? (PIN tidak akan tertimpa)')) return;
      try {
        const text = await file.text();
        await DB.importAllData(JSON.parse(text));
        showToast('Restore berhasil!', 'success');
        navigate('dashboard');
      } catch (err) {
        showToast(`Gagal restore: ${err.message}`, 'error');
      }
    });

    document.getElementById('btn-download-apk')?.addEventListener('click', async () => {
      const statusEl = document.getElementById('apk-download-status');
      const btn = document.getElementById('btn-download-apk');
      if (btn) btn.disabled = true;

      try {
        // 1) Prioritas utama: Install otomatis sebagai aplikasi standalone (PWA / WebAPK)
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const { outcome } = await deferredInstallPrompt.userChoice;
          if (outcome === 'accepted') {
            if (statusEl) {
              statusEl.style.color = 'var(--income)';
              statusEl.textContent = 'Pemasangan diterima! Cek layar utama perangkat Anda.';
            }
            showToast('Memasang IAN Finance...', 'success');
          } else {
            if (statusEl) {
              statusEl.style.color = 'var(--pastel-ink)';
              statusEl.textContent = 'Pemasangan dibatalkan. Anda bisa mencoba lagi kapan saja.';
            }
          }
          deferredInstallPrompt = null;
          return;
        }

        // 2) Fallback: Jika file .apk asli tersedia di server, langsung unduh
        try {
          const res = await fetch(APK_DOWNLOAD_URL, {
            method: 'GET',
            headers: { Range: 'bytes=0-1' },
            cache: 'no-store'
          });
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (res.ok && !ct.includes('text/html') && !ct.includes('application/json')) {
            const a = document.createElement('a');
            a.href = APK_DOWNLOAD_URL;
            a.download = APK_FILE_NAME;
            a.rel = 'noopener';
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (statusEl) {
              statusEl.style.color = 'var(--income)';
              statusEl.textContent = 'Mengunduh file APK...';
            }
            showToast('Mengunduh IAN Finance APK...', 'success');
            return;
          }
        } catch (_) {}

        // 3) Fallback panduan manual 1 langkah (untuk Safari iOS / Firefox / browser yang tidak memicu beforeinstallprompt)
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (statusEl) {
          statusEl.style.color = 'var(--pastel-ink)';
          statusEl.textContent = isIOS
            ? 'Di iPhone/iPad: tekan tombol Bagikan (Share) → pilih "Tambah ke Layar Utama".'
            : 'Di Chrome/Edge: tekan menu titik tiga (⋮) di kanan atas → pilih "Tambahkan ke layar utama" / "Instal aplikasi".';
        }
        showToast('Ikuti panduan singkat di bawah tombol untuk memasang.', 'info');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();


/* === IAN Finance Supabase Persistent Sync (Non-Destructive Add-On) === */
(function () {
  const SB_URL = 'https://upjicnmialtsnptbwhyy.supabase.co';
  const SB_KEY = (window.IAN_SUPABASE_PUBLISHABLE_KEY || window.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const SB_PROFILE_KEY = 'ian_supabase_profile_id_v1';
  const SB_SNAPSHOT_TABLE = 'ian_finance_snapshots';
  const SB_PIN_TABLE = 'ian_user_pins';

  function getProfileKey() {
    try {
      let id = localStorage.getItem(SB_PROFILE_KEY);
      if (!id) {
        const tg = (localStorage.getItem('ian_tg_chat_id') || '').trim();
        id = tg ? ('tg_' + tg) : ('dev_' + (crypto?.randomUUID ? crypto.randomUUID().slice(0, 12) : Date.now()));
        localStorage.setItem(SB_PROFILE_KEY, id);
      }
      return id;
    } catch (_) {
      return 'default_profile';
    }
  }

  function hasSupabaseConfig() {
    return Boolean(SB_URL && SB_KEY);
  }

  async function sbFetch(path, init = {}) {
    if (!hasSupabaseConfig()) return null;
    const headers = Object.assign({
      'apikey': SB_KEY,
      'Authorization': 'Bearer ' + SB_KEY,
      'Content-Type': 'application/json'
    }, init.headers || {});
    const res = await fetch(SB_URL + path, Object.assign({}, init, { headers }));
    if (!res.ok) throw new Error('Supabase HTTP ' + res.status);
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }

  async function exportLocalSnapshot() {
    if (typeof DB === 'undefined' || !DB.getAll) return null;
    const stores = ['transactions', 'accounts', 'budgets', 'goals', 'debts', 'bills', 'vehicles', 'reminders', 'categories', 'settings'];
    const snap = {};
    for (const s of stores) {
      try {
        snap[s] = await DB.getAll(s);
      } catch (_) {
        snap[s] = [];
      }
    }
    return snap;
  }

  async function restoreLocalSnapshotIfEmpty(snap) {
    if (!snap || typeof DB === 'undefined' || !DB.getAll || !DB.put) return false;
    const currentTx = await DB.getAll('transactions').catch(() => []);
    if (Array.isArray(currentTx) && currentTx.length > 0) return false;
    const stores = Object.keys(snap);
    for (const s of stores) {
      const rows = Array.isArray(snap[s]) ? snap[s] : [];
      for (const row of rows) {
        try { await DB.put(s, row); } catch (_) {}
      }
    }
    return true;
  }

  window.IAN_SUPABASE_SYNC = {
    url: SB_URL,
    profileId: getProfileKey(),
    pushSnapshot: async function () {
      if (!hasSupabaseConfig()) return false;
      try {
        const snapshot = await exportLocalSnapshot();
        if (!snapshot) return false;
        const pid = getProfileKey();
        await sbFetch('/rest/v1/' + SB_SNAPSHOT_TABLE + '?on_conflict=profile_id', {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify([{
            profile_id: pid,
            snapshot,
            updated_at: new Date().toISOString()
          }])
        });
        return true;
      } catch (_) {
        return false;
      }
    },
    pullIfEmpty: async function () {
      if (!hasSupabaseConfig()) return false;
      try {
        const pid = getProfileKey();
        const rows = await sbFetch('/rest/v1/' + SB_SNAPSHOT_TABLE + '?profile_id=eq.' + encodeURIComponent(pid) + '&select=snapshot&limit=1');
        if (!Array.isArray(rows) || !rows.length) return false;
        const restored = await restoreLocalSnapshotIfEmpty(rows[0].snapshot);
        if (restored && typeof renderAll === 'function') {
          try { await renderAll(); } catch (_) {}
        }
        return restored;
      } catch (_) {
        return false;
      }
    },
    syncPinHash: async function (pinHash) {
      if (!hasSupabaseConfig() || !pinHash) return false;
      try {
        const pid = getProfileKey();
        await sbFetch('/rest/v1/' + SB_PIN_TABLE + '?on_conflict=profile_id', {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify([{
            profile_id: pid,
            pin_hash: pinHash,
            updated_at: new Date().toISOString()
          }])
        });
        return true;
      } catch (_) {
        return false;
      }
    }
  };

  // Persistent storage request so standalone PWA avoids automatic eviction when possible
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  } catch (_) {}

  window.addEventListener('load', () => {
    setTimeout(() => {
      window.IAN_SUPABASE_SYNC.pullIfEmpty().catch(() => {});
    }, 800);
  });

  // Periodic background backup to Supabase every 60s when online
  setInterval(() => {
    if (navigator.onLine) {
      window.IAN_SUPABASE_SYNC.pushSnapshot().catch(() => {});
    }
  }, 60000);
})();


/* === Resilient PIN Keypad & Dots Fallback (Non-Destructive) === */
(function () {
  if (window.__ianPinResilientBound) return;
  window.__ianPinResilientBound = true;

  function syncDotsFromDom(count) {
    const dots = document.querySelectorAll('#pin-dots .pin-dot');
    dots.forEach((d, i) => {
      const filled = i < count;
      d.classList.toggle('filled', filled);
      d.style.background = filled ? 'var(--accent, #292929)' : '';
      d.style.transform = filled ? 'scale(1.12)' : '';
    });
  }

  function installFallbackKeypad() {
    const screen = document.getElementById('pin-screen');
    const keypad = document.getElementById('pin-keypad');
    if (!screen || !keypad || keypad.dataset.ianFallbackReady === '1') return;
    keypad.dataset.ianFallbackReady = '1';

    let buf = '';
    let lastTs = 0;

    function onKey(raw) {
      const now = Date.now();
      if (now - lastTs < 110) return;
      lastTs = now;

      const errEl = document.getElementById('pin-error');
      if (raw === 'clear') {
        buf = '';
        syncDotsFromDom(0);
        if (errEl) errEl.textContent = '';
        return;
      }
      if (raw === 'back') {
        buf = buf.slice(0, -1);
        syncDotsFromDom(buf.length);
        return;
      }
      if (!/^\d$/.test(raw)) return;
      if (buf.length >= 6) buf = '';
      buf += raw;
      syncDotsFromDom(buf.length);

      // If app.js already handled it (dots filled via app.js), keep in sync;
      // if 6 digits reached and still on pin-screen after 250ms, try SEC.verifyPin / SEC.setPin
      if (buf.length === 6) {
        const candidate = buf;
        buf = '';
        setTimeout(async () => {
          const stillVisible = screen && !screen.classList.contains('hidden');
          if (!stillVisible) {
            syncDotsFromDom(0);
            return;
          }
          const dotsFilled = document.querySelectorAll('#pin-dots .pin-dot.filled').length;
          if (dotsFilled === 0 && window.SEC) {
            try {
              const init = await window.SEC.isPinInitialized();
              if (!init && typeof window.SEC.setPin === 'function') {
                await window.SEC.setPin(candidate);
                screen.classList.add('hidden');
                const appEl = document.getElementById('app');
                if (appEl) appEl.classList.remove('hidden');
                syncDotsFromDom(0);
                return;
              }
              if (typeof window.SEC.verifyPin === 'function') {
                const res = await window.SEC.verifyPin(candidate);
                if (res && res.ok) {
                  screen.classList.add('hidden');
                  const appEl = document.getElementById('app');
                  if (appEl) appEl.classList.remove('hidden');
                  syncDotsFromDom(0);
                } else if (errEl) {
                  errEl.textContent = (res && res.error) || 'PIN salah.';
                  syncDotsFromDom(0);
                }
              }
            } catch (_) {
              syncDotsFromDom(0);
            }
          }
        }, 250);
      }
    }

    const handler = (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || !keypad.contains(btn)) return;
      const k = (btn.dataset.key || btn.dataset.num || btn.dataset.val || '').trim();
      const txt = (btn.textContent || '').trim().toLowerCase();
      let key = k;
      if (!key) {
        if (/^[0-9]$/.test(txt)) key = txt;
        else if (txt === 'hapus' || txt === 'clear') key = 'clear';
        else key = 'back';
      }
      onKey(key);
    };

    keypad.addEventListener('click', handler, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installFallbackKeypad);
  } else {
    installFallbackKeypad();
  }
  window.addEventListener('load', installFallbackKeypad);
})();
