(() => {
  const { toIntRupiah, formatRp, getTodayISO, getCurrentMonthISO, formatDateID, daysBetween, uid, escHtml, showToast, downloadFile } = window.IAN_UTIL;
  const DB = window.IAN_DB;
  const SEC = window.IAN_SEC;
  const AI = window.IAN_AI;
  const PDF = window.IAN_PDF;

  function isStandaloneOrApkWebView() {
    const mqStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = Boolean(window.navigator.standalone);
    const ua = String(navigator.userAgent || '');
    const isAndroidWebView =
      /;\s*wv\)|Version\/[\d.]+.*Chrome\/.*Mobile Safari/i.test(ua) ||
      Boolean(window.AndroidInterface || window.IANNative || window.WebViewBridge || window.Capacitor || window.cordova);
    return Boolean(mqStandalone || iosStandalone || isAndroidWebView);
  }

  const IS_STANDALONE_APP = isStandaloneOrApkWebView();
  const DEMO_PARAM = new URLSearchParams(window.location.search).get('demo') === '1';
  const IS_DEMO_MODE = !IS_STANDALONE_APP && (Boolean(SEC?.isDemoMode) || DEMO_PARAM);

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

    const bar = document.createElement('div');
    bar.id = 'ian-demo-banner';
    bar.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:2500;background:#fff1b8;color:#1e1b2e;' +
      'border-bottom:2.5px solid #1e1b2e;padding:6px 12px;display:flex;align-items:center;' +
      'justify-content:space-between;gap:8px;font-size:11.5px;font-weight:800;';
    bar.innerHTML =
      '<span>DEMO MODE</span>' +
      '<span style="background:#fffdf7;color:#1e1b2e;border:2px solid #1e1b2e;border-radius:8px;padding:3px 9px;font-size:11px;font-weight:800;white-space:nowrap;">Read-Only</span>';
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
      .ian-hidden-standalone {
        display: none !important;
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

  /* ==================== STANDALONE / APK DOWNLOAD CARD GUARD ==================== */
  function hideDownloadCardInStandalone() {
    if (!IS_STANDALONE_APP) return;
    const targets = document.querySelectorAll(
      '[data-download-card], #download-card, .download-card, #install-app-card, .install-app-card'
    );
    targets.forEach((node) => node.classList.add('ian-hidden-standalone'));

    document.querySelectorAll('.card, section, div').forEach((box) => {
      if (box.id === 'page-content' || box.id === 'app') return;
      const text = (box.textContent || '').trim();
      if (/download\s*aplikasi/i.test(text) && /install\s*aplikasi|\.apk/i.test(text) && box.querySelectorAll('.card').length === 0) {
        box.classList.add('ian-hidden-standalone');
      }
    });
  }

  /* ==================== DEDUPLICATE FINGERPRINT CARDS ==================== */
  function deduplicateFingerprintCards() {
    const pageContent = document.getElementById('page-content');
    if (!pageContent) return;
    const cards = [...pageContent.querySelectorAll('.card')];
    const seenBio = new Set();
    cards.forEach((card) => {
      const txt = (card.textContent || '').toLowerCase();
      if (txt.includes('keamanan sidik jari') || txt.includes('tambah sidik jari')) {
        const key = txt.replace(/\s+/g, ' ').trim();
        if (seenBio.has(key)) {
          card.remove();
        } else {
          seenBio.add(key);
        }
      }
    });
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

    const en
