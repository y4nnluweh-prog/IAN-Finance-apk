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
    return Boolean(mqStandalone || iosStandalone || isAndroidWebView || document.documentElement.getAttribute('data-standalone') === '1');
  }

  const IS_STANDALONE_APP = isStandaloneOrApkWebView();
  if (IS_STANDALONE_APP) {
    document.documentElement.setAttribute('data-standalone', '1');
  }

  const DEMO_PARAM = new URLSearchParams(window.location.search).get('demo') === '1';
  const SESSION_ACTIVE_KEY = 'ian_finance_active_session_v1';
  const hasExistingActiveSession = (() => {
    try {
      return sessionStorage.getItem(SESSION_ACTIVE_KEY) === '1';
    } catch (_) {
      return false;
    }
  })();

  // Jika aplikasi sudah terbuka di sesi aktif (atau standalone/APK), parameter ?demo=1 tidak menimpa aplikasi utama
  const IS_DEMO_MODE = !IS_STANDALONE_APP && !hasExistingActiveSession && (Boolean(SEC?.isDemoMode) || DEMO_PARAM);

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
  let domGuardObserver = null;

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
        #ian-demo-banner { z-index: 2500 !important; }
        .sidebar.drawer-open { z-index: 3000 !important; top: 0 !important; height: 100vh !important; padding-top: 14px !important; }
        #drawer-backdrop:not(.hidden) { z-index: 2900 !important; }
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
      #page-content.ian-page-enter { animation: ianPageIn 320ms var(--ian-ease) both; }
      #page-content.ian-page-enter .card { animation: ianCardPop 360ms var(--ian-ease) both; }
      .card, .btn, .dock-nav-btn, #btn-scan-receipt {
        transition: transform 200ms var(--ian-spring), box-shadow 200ms var(--ian-ease), background-color 200ms var(--ian-ease);
        will-change: transform;
      }
      .btn:active, .dock-nav-btn:active { transform: translateY(2px) scale(0.97) !important; }
      #ian-sys-notif-banner:not(.hidden) { animation: ianBannerIn 300ms var(--ian-spring) both; }
      #modal-backdrop:not(.hidden) #modal-body { animation: ianCardPop 260ms var(--ian-spring) both; }
      .ian-scanning-pulse { animation: ianPulseSoft 0.85s ease-in-out infinite; }
      .ian-hidden-standalone { display: none !important; }
      @media (prefers-reduced-motion: reduce) {
        #page-content.ian-page-enter, #page-content.ian-page-enter .card,
        #ian-sys-notif-banner, #modal-backdrop #modal-body, .ian-scanning-pulse { animation: none !important; }
        .card, .btn, .dock-nav-btn, #btn-scan-receipt { transition: none !important; }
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
    document.documentElement.setAttribute('data-standalone', '1');
    const targets = document.querySelectorAll(
      '.app-download-card, [data-download-card], #download-card, .download-card, #install-app-card, .install-app-card'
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
    const cards = [...pageContent.querySelectorAll('.card, .bio-profile-card')];
    const seenBio = new Set();
    cards.forEach((card) => {
      const txt = (card.textContent || '').toLowerCase();
      if (txt.includes('keamanan sidik jari') || txt.includes('tambah sidik jari') || card.classList.contains('bio-profile-card')) {
        const key = txt.replace(/\s+/g, ' ').trim();
        if (seenBio.has(key) || seenBio.size >= 1) {
          card.remove();
        } else {
          card.setAttribute('data-bio-card', '1');
          seenBio.add(key);
        }
      }
    });
  }

  function installDomGuardObserver() {
    if (domGuardObserver || !document.body) return;
    let scheduled = false;
    domGuardObserver = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        deduplicateFingerprintCards();
        hideDownloadCardInStandalone();
      });
    });
    domGuardObserver.observe(document.body, { childList: true, subtree: true });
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
      .ian-dock-track { position: relative; display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 4px; }
      .ian-dock-notch { flex: 0 0 92px; width: 92px; height: 44px; pointer-events: none; position: relative; z-index: 1; }
      #ian-dock-indicator {
        position: absolute; top: 0; left: 0; height: 100%; border-radius: 14px;
        border: 2px solid var(--border); background: var(--lavender); box-shadow: 0 2.5px 0 var(--border);
        z-index: 2; pointer-events: none; will-change: transform, width;
        transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 220ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ian-dock-indicator.is-dragging { transition: none !important; filter: brightness(0.98); }
      #ian-scan-dock .dock-nav-btn {
        position: relative; z-index: 3; flex: 1; min-width: 0; border: none; border-radius: 14px;
        background: transparent !important; box-shadow: none !important; color: var(--text);
        padding: 6px 2px; font-family: inherit; font-size: 10.5px; font-weight: 700;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; cursor: pointer;
      }
      #ian-scan-dock .dock-nav-btn.is-active { color: var(--pastel-ink); font-weight: 800; }
      #btn-scan-receipt {
        position: absolute; left: 50%; top: 50%; transform: translate(-50%, calc(-50% - 10px)); z-index: 5;
        min-width: 88px; height: 52px; border: 2.5px solid var(--border); border-radius: 999px;
        background: var(--mint); color: var(--pastel-ink); padding: 0 14px; font-family: inherit; font-size: 11px; font-weight: 800;
        display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
        cursor: pointer; box-shadow: 0 4px 0 var(--border); white-space: nowrap;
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
      const dist = Math.abs(centerX - (r.left + r.width / 2));
      if (dist < minDist) { minDist = dist; nearest = btn; }
    });
    return nearest;
  }

  function initDraggableDock(dock) {
    const track = dock.querySelector('.ian-dock-track');
    const indicator = dock.querySelector('#ian-dock-indicator');
    if (!track || !indicator || dock.dataset.dragBound === '1') return;
    dock.dataset.dragBound = '1';

    let dragging = false, moved = false, startX = 0, pointerId = null, dragOffsetX = 0;
    const syncActiveHighlight = (targetBtn) => getDockNavButtons().forEach((b) => b.classList.toggle('is-active', b === targetBtn));

    track.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#btn-scan-receipt')) return;
      const btn = e.target.closest('.dock-nav-btn[data-dock-page]');
      if (!btn) return;
      dragging = true; moved = false; pointerId = e.pointerId; startX = e.clientX;
      const trackRect = track.getBoundingClientRect();
      const indRect = indicator.getBoundingClientRect();
      dragOffsetX = e.clientX - indRect.left;
      if (dragOffsetX < 0 || dragOffsetX > indRect.width) dragOffsetX = indRect.width / 2;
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
      const nearest = findNearestDockButton(trackRect.left + nextX + indRect.width / 2);
      if (nearest) syncActiveHighlight(nearest);
    });

    const endDrag = (e) => {
      if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      dragging = false;
      indicator.classList.remove('is-dragging');
      try { track.releasePointerCapture(pointerId); } catch (_) {}
      const indRect = indicator.getBoundingClientRect();
      const targetBtn = moved ? findNearestDockButton(indRect.left + indRect.width / 2) : (e.target.closest('.dock-nav-btn[data-dock-page]') || findNearestDockButton(indRect.left + indRect.width / 2));
      if (targetBtn) {
        syncActiveHighlight(targetBtn);
        moveDockIndicatorToButton(targetBtn, false);
        const targetPage = targetBtn.dataset.dockPage;
        if (targetPage && targetPage !== currentPage) navigate(targetPage);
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
    injectSmoothMotionStyles();
    hideDownloadCardInStandalone();
    installDomGuardObserver();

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
    await syncSidebarProfileDock();
    await ensureBottomCenterScanButton();
    bindGlobalEvents();

    if (IS_DEMO_MODE) {
      await unlockApp();
    } else {
      await initPinScreen();
      await refreshNotifications(false);
      startNotificationScheduler();
    }
  }

  function renameSettingsNavToProfile() {
    document.querySelectorAll('#sidebar-nav button[data-page="settings"], #bottom-nav button[data-page="settings"]').forEach((btn) => {
      const html = btn.innerHTML;
      if (/pengaturan/i.test(html)) btn.innerHTML = html.replace(/pengaturan/gi, 'Profil');
      else if (!btn.textContent.trim()) btn.textContent = 'Profil';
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

    const lockBtn = document.getElementById('btn-lock-now') || [...sidebar.querySelectorAll('button')].find((b) => /kunci\s*aplikasi/i.test(b.textContent || ''));
    let anchor = document.getElementById('sidebar-profile-anchor');
    if (!anchor) {
      anchor = document.createElement('div');
      anchor.id = 'sidebar-profile-anchor';
      anchor.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:auto;padding-top:10px;margin-bottom:8px;';
      if (lockBtn && lockBtn.parentElement) lockBtn.parentElement.insertBefore(anchor, lockBtn);
      else sidebar.appendChild(anchor);
    }
    if (profileBtn.parentElement !== anchor) anchor.appendChild(profileBtn);

    const profile = await getUserProfile();
    const active = currentPage === 'settings';
    profileBtn.style.cssText =
      `display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px;border-radius:14px;` +
      `border:2px solid var(--border);box-shadow:${active ? '0 3px 0 var(--border)' : '0 2px 0 var(--border)'};` +
      `background:${active ? 'var(--lavender)' : 'var(--surface)'};color:${active ? 'var(--pastel-ink)' : 'var(--text)'};` +
      `font-weight:800;text-align:left;`;
    profileBtn.innerHTML = `${renderProfileAvatarBadge(profile, 24, 10)}<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Profil</span>`;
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
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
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
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(now);
      return {
        hour: Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours()),
        minute: Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes()),
        second: Number(parts.find((p) => p.type === 'second')?.value ?? now.getSeconds())
      };
    } catch (_) {
      return { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() };
    }
  }

  function formatTimeWIB(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    try {
      return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(d) + ' WIB';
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
      return `<line x1="36" y1="${isMajor ? 7 : 8.5}" x2="36" y2="${isMajor ? 13 : 11.5}" stroke="var(--border)" stroke-width="${isMajor ? '2.4' : '1.4'}" stroke-linecap="round" transform="rotate(${angle} 36 36)" />`;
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
    if (dashboardClockTimer) { clearInterval(dashboardClockTimer); dashboardClockTimer = null; }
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
    const topbarRight = document.querySelector('.topbar-actions') || quickTx?.parentElement || document.querySelector('.topbar');
    if (!topbarRight) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-notif-bell';
    btn.className = 'btn btn-sm';
    btn.title = 'Notifikasi Keuangan';
    btn.innerHTML = `🔔 <span id="notif-badge" class="hidden">0</span>`;
    if (quickTx && quickTx.parentElement === topbarRight) topbarRight.insertBefore(btn, quickTx);
    else topbarRight.appendChild(btn);
  }

  function layoutTopbarActions() {
    const topbar = document.querySelector('.topbar');
    const titleEl = document.getElementById('page-title');
    const themeBtn = document.getElementById('btn-toggle-theme');
    const notifBtn = document.getElementById('btn-notif-bell');
    const quickTxBtn = document.getElementById('btn-quick-tx');
    if (topbar) topbar.style.cssText += ';display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:nowrap;';
    if (titleEl) titleEl.style.cssText += ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(13px,3.6vw,17px);margin:0;flex:1 1 auto;min-width:0;';
    const group = document.querySelector('.topbar-actions') || quickTxBtn?.parentElement;
    if (group) {
      group.style.cssText += ';display:inline-flex;align-items:center;justify-content:flex-end;gap:5px;flex-wrap:nowrap;flex-shrink:0;';
      [themeBtn, notifBtn, quickTxBtn].forEach((b) => {
        if (!b) return;
        if (b.parentElement !== group) group.appendChild(b);
        b.style.cssText += `;white-space:nowrap;flex-shrink:0;height:32px;padding:0 ${b.id === 'btn-quick-tx' ? '10px' : '8px'};font-size:11.5px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:4px;`;
      });
    }
    const badge = document.getElementById('notif-badge');
    if (badge) badge.style.cssText += ';min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#D18FA5;color:#292D40;font-size:10px;font-weight:800;line-height:16px;text-align:center;';
  }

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
          <button type="button" class="dock-nav-btn" data-dock-page="dashboard"><span style="font-size:14px;line-height:1;">🏠</span><span>Home</span></button>
          <button type="button" class="dock-nav-btn" data-dock-page="transactions"><span style="font-size:14px;line-height:1;">💸</span><span>Transaksi</span></button>
          <div class="ian-dock-notch" aria-hidden="true"></div>
          <button type="button" class="dock-nav-btn" data-dock-page="reports"><span style="font-size:14px;line-height:1;">📄</span><span>Laporan</span></button>
          <button type="button" class="dock-nav-btn" data-dock-page="settings"><span class="dock-profile-avatar" style="display:inline-flex;align-items:center;justify-content:center;">${dockAvatar}</span><span>Profil</span></button>
          <button type="button" id="btn-scan-receipt" title="Scan Struk Belanja"><span style="font-size:16px;line-height:1;">📷</span><span>Scan Struk</span></button>
        </div>
      `;
      document.body.appendChild(dock);
    } else {
      const profileDockBtn = dock.querySelector('[data-dock-page="settings"]');
      if (profileDockBtn) {
        profileDockBtn.innerHTML = `<span class="dock-profile-avatar" style="display:inline-flex;align-items:center;justify-content:center;">${dockAvatar}</span><span>Profil</span>`;
      }
    }
    initDraggableDock(dock);
    const activeBtn = dock.querySelector(`.dock-nav-btn[data-dock-page="${currentPage}"]`) || dock.querySelector('.dock-nav-btn');
    getDockNavButtons().forEach((btn) => btn.classList.toggle('is-active', btn === activeBtn));
    syncScanDockVisibility();
    requestAnimationFrame(() => { if (activeBtn) moveDockIndicatorToButton(activeBtn, true); });
  }

  function isDrawerCurrentlyOpen() {
    const sidebar = document.querySelector('.sidebar');
    const backdrop = document.getElementById('drawer-backdrop');
    return Boolean(sidebar?.classList.contains('drawer-open') || sidebar?.classList.contains('open') || (backdrop && !backdrop.classList.contains('hidden')));
  }

  function syncScanDockVisibility() {
    const dock = document.getElementById('ian-scan-dock');
    if (!dock) return;
    const appEl = document.getElementById('app');
    const pinEl = document.getElementById('pin-screen');
    const modalEl = document.getElementById('modal-backdrop');
    const isUnlocked = Boolean(appEl) && !appEl.classList.contains('hidden') && (!pinEl || pinEl.classList.contains('hidden'));
    const isModalOpen = Boolean(modalEl) && !modalEl.classList.contains('hidden');
    const show = isUnlocked && !isModalOpen && !isDrawerCurrentlyOpen() && currentPage === 'dashboard';
    dock.style.display = show ? 'flex' : 'none';
    dock.style.pointerEvents = show ? 'auto' : 'none';
  }

  function resetIdleTimer() {
    if (IS_DEMO_MODE) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!document.getElementById('app').classList.contains('hidden')) lockApp();
    }, 5 * 60 * 1000);
  }

  /* ==================== SCAN STRUK AUTO-INPUT ==================== */
  function stopCameraStream() {
    if (scanStream) { scanStream.getTracks().forEach((t) => t.stop()); scanStream = null; }
  }

  function classifyReceiptStructure(rawText, merchantHint = '', aiCategoryHint = '') {
    const hay = `${rawText || ''} ${merchantHint || ''} ${aiCategoryHint || ''}`.toLowerCase();
    if (/(kuota|pulsa|axis|telkomsel|indosat|xl|smartfren|tri|3\b|wifi|indihome|biznet|paket\s*data|voucher\s*data|topup\s*pulsa)/i.test(hay)) {
      return { categoryName: 'Struk Pulsa / Kuota / Wifi', note: 'Pembayaran Pulsa / Kuota / Wifi' };
    }
    if (/(momoyo|gacoan|mie\s*gacoan|sour\s*sally|j\.?\s*co|jco|mixue|kopi|cafe|resto|restoran|warung|bakso|ayam|burger|pizza|dessert|es\s*krim)/i.test(hay)) {
      const brandMatch = hay.match(/(momoyo|mie\s*gacoan|gacoan|sour\s*sally|j\.?\s*co|jco|mixue)/i);
      const brand = brandMatch ? brandMatch[1].replace(/\s+/g, ' ').toUpperCase() : 'Jajan';
      return { categoryName: `Struk Jajan (${brand})`, note: `Jajan ${brand}` };
    }
    if (/(indomaret|alfamart|alfamidi|kelontong|minimarket|supermarket|hypermart|yogya|toserba|struk\s*belanja|total\s*belanja)/i.test(hay)) {
      const store = merchantHint && !/struk/i.test(merchantHint) ? merchantHint : 'Belanja';
      return { categoryName: 'Struk Belanja', note: `Struk Belanja ${store}` };
    }
    if (/(spbu|pertamina|bensin|pertalite|pertamax|solar|gojek|grab|ojek|tol|parkir|bengkel|servis)/i.test(hay)) {
      return { categoryName: 'Struk Transportasi', note: merchantHint || 'Struk Transportasi' };
    }
    if (/(pln|listrik|token|pdam|air|bpjs|tagihan)/i.test(hay)) {
      return { categoryName: 'Struk Tagihan', note: merchantHint || 'Struk Tagihan' };
    }
    const cleanHint = sanitizeAIText(aiCategoryHint || '');
    if (cleanHint && !/pulsa|kuota|wifi/i.test(cleanHint)) {
      return { categoryName: cleanHint.slice(0, 40), note: merchantHint || cleanHint };
    }
    return { categoryName: 'Struk Belanja', note: merchantHint || 'Struk Belanja' };
  }

  function parseReceiptTextToTx(rawText) {
    const text = String(rawText || '');
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const priorityLines = lines.filter((l) => /(total|grand\s*total|harga|bayar|tagihan|subtotal|jumlah|tunai|kembalian)/i.test(l));
    const extractRupiahNums = (s) => [...s.matchAll(/(?:rp\.?\s*)?(\d{1,3}(?:[.,\s]\d{3})+|\d{4,9})/gi)]
      .map((m) => toIntRupiah(m[1].replace(/[.,\s](?=\d{3}\b)/g, '')))
      .filter((n) => n >= 500 && n <= 200000000);

    let amount = 0;
    for (const line of priorityLines) {
      if (/kembalian|kembali|change/i.test(line)) continue;
      const nums = extractRupiahNums(line);
      if (nums.length) { amount = nums[nums.length - 1]; break; }
    }
    if (!amount) {
      const allNums = extractRupiahNums(text).filter((n) => n < 100000000);
      if (allNums.length) amount = Math.max(...allNums);
    }

    let date = getTodayISO();
    const dmy = text.match(/\b(\d{2})[\/\-](\d{2})[\/\-](\d{4})\b/);
    if (dmy) date = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    else {
      const ymd = text.match(/\b(\d{4})[\/\-](\d{2})[\/\-](\d{2})\b/);
      if (ymd) date = `${ymd[1]}-${ymd[2]}-${ymd[3]}`;
    }

    const brandLine =
      lines.find((l) => /(momoyo|mie\s*gacoan|gacoan|sour\s*sally|j\.?\s*co|jco|indomaret|alfamart|alfamidi|kuota|axis|telkomsel|mart|toko|store)/i.test(l) && !/struk\s*pembelian/i.test(l)) ||
      lines.find((l) => !/^(y\/n|tanggal|id\s*transaksi|no\.\s*hp|\d{2}\/\d{2}\/\d{4})/i.test(l)) ||
      'Struk Belanja';

    const merchant = sanitizeAIText(brandLine).slice(0, 40);
    const classified = classifyReceiptStructure(text, merchant);
    return { amount, date, note: classified.note, categoryHint: classified.categoryName };
  }

  function loadTesseractOCR() {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') return Promise.resolve(window.Tesseract);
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
      const timer = new Promise((resolve) => setTimeout(() => resolve(null), 9000));
      const job = Tess.recognize(dataUrl, 'eng').then((r) => r?.data?.text || '');
      const rawText = await Promise.race([job, timer]);
      if (!rawText) return null;
      const parsed = parseReceiptTextToTx(rawText);
      return parsed && toIntRupiah(parsed.amount) >= 500 ? parsed : null;
    } catch (_) { return null; }
  }

  async function tryOcrReceiptWithAI(dataUrl) {
    if (IS_DEMO_MODE || !AI || typeof AI.getAIEndpoint !== 'function') return null;
    const endpoint = await AI.getAIEndpoint();
    if (!endpoint) return null;
    const base64 = dataUrl.split(',')[1] || '';
    if (!base64) return null;

    const prompt =
      'Baca struk belanja ini dengan akurat (anti-slop: jangan mengarang nominal atau kategori). ' +
      'Kembalikan HANYA JSON valid: {"merchant":"...","date":"YYYY-MM-DD","total":0,"category":"Struk Belanja | Struk Pulsa / Kuota / Wifi | Struk Jajan (MOMOYO) | Struk Jajan (GACOAN) | Struk Jajan (SOUR SALLY) | Struk Jajan (J.CO) | Struk Transportasi | Struk Tagihan"}';

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const killer = setTimeout(() => ctrl?.abort(), 3800);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl?.signal,
        body: JSON.stringify({ prompt, imageBase64: base64, mimeType: 'image/jpeg' })
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const raw = String(data?.reply || data?.text || data?.response || '');
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;
      const parsed = JSON.parse(jsonMatch[0]);
      const amount = toIntRupiah(parsed.total);
      if (amount < 500 || amount > 200000000) return null;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? parsed.date : getTodayISO();
      const merchant = sanitizeAIText(parsed.merchant || 'Struk Belanja').slice(0, 40);
      const classified = classifyReceiptStructure(raw, merchant, sanitizeAIText(parsed.category || ''));
      return { amount, date, note: classified.note, categoryHint: classified.categoryName };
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
    const created = { id: uid('cat'), name: cleanName, type: 'expense', createdAt: new Date().toISOString() };
    await dbPutSafe('categories', created);
    return created;
  }

  async function saveScannedTransaction({ amount, date, note, categoryHint = '' }) {
    if (IS_DEMO_MODE) return blockDemoWrite('Scan Struk dinonaktifkan dalam Mode Demo (Read-Only).');
    const accounts = await dbGetAllSafe('accounts');
    const defaultAcc = accounts[0];
    if (!defaultAcc) { showToast('Belum ada akun/dompet untuk mencatat transaksi.', 'error'); return false; }
    const cat = await ensureExpenseCategory(categoryHint || 'Struk Belanja');
    const tx = {
      id: uid('tx'),
      type: 'expense',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : getTodayISO(),
      amount: toIntRupiah(amount),
      categoryId: cat?.id || null,
      accountId: defaultAcc.id,
      toAccountId: null,
      note: sanitizeAIText(note || cat.name || 'Struk Belanja').slice(0, 64),
      createdAt: new Date().toISOString()
    };
    await dbPutSafe('transactions', tx);
    await applyTxBalanceEffect(tx, false);
    await refreshNotifications(false);
    triggerSuccessFeedback(false);
    showToast(`Auto-input: ${formatRp(tx.amount)} • ${cat.name}`, 'success');
    if (currentPage === 'dashboard' || currentPage === 'transactions') navigate(currentPage);
    return true;
  }

  function showInlineScanQuickForm(reasonText) {
    const wrap = document.getElementById('scan-fallback-wrap');
    if (!wrap) return;
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">${escHtml(reasonText)}</div>
      <form id="scan-quick-form" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <input type="text" name="note" value="Struk Belanja" placeholder="Deskripsi" style="flex:1;min-width:120px;padding:8px;border:2px solid var(--border);border-radius:10px;background:var(--input-bg);color:var(--text);font-family:inherit;" />
        <input type="text" name="cat" value="Struk Belanja" placeholder="Kategori" style="width:155px;padding:8px;border:2px solid var(--border);border-radius:10px;background:var(--input-bg);color:var(--text);font-family:inherit;" />
        <input type="number" name="amount" min="500" step="1" required placeholder="Total (Rp)" style="width:120px;padding:8px;border:2px solid var(--border);border-radius:10px;background:var(--input-bg);color:var(--text);font-family:inherit;" />
        <button type="submit" class="btn btn-sm btn-primary">Simpan</button>
      </form>
    `;
    document.getElementById('scan-quick-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const amount = toIntRupiah(fd.get('amount'));
      if (amount < 500) { showToast('Nominal minimal Rp500.', 'error'); return; }
      stopCameraStream();
      closeModal();
      await saveScannedTransaction({ amount, date: getTodayISO(), note: String(fd.get('note') || 'Struk Belanja').trim(), categoryHint: String(fd.get('cat') || 'Struk Belanja').trim() });
    });
  }

  async function processReceiptImageDataUrl(dataUrl) {
    if (scanBusy) return;
    scanBusy = true;
    const statusEl = document.getElementById('scan-status');
    const scanBtn = document.getElementById('btn-capture-scan');
    if (statusEl) statusEl.textContent = 'Scan kilat & auto-input...';
    if (scanBtn) { scanBtn.disabled = true; scanBtn.classList.add('ian-scanning-pulse'); }
    try {
      const [aiRes, localRes] = await Promise.all([tryOcrReceiptWithAI(dataUrl), tryOcrReceiptLocal(dataUrl)]);
      const parsed = aiRes || localRes;
      if (!parsed || toIntRupiah(parsed.amount) < 500) {
        if (statusEl) statusEl.textContent = 'Nominal tidak terdeteksi otomatis.';
        showInlineScanQuickForm('Foto terlalu buram/terpotong. Masukkan nominal struk:');
        return;
      }
      stopCameraStream();
      closeModal();
      await saveScannedTransaction(parsed);
    } finally {
      scanBusy = false;
      if (scanBtn) { scanBtn.disabled = false; scanBtn.classList.remove('ian-scanning-pulse'); }
    }
  }

  async function openReceiptScannerModal() {
    if (IS_DEMO_MODE) return blockDemoWrite('Scan Struk dinonaktifkan dalam Mode Demo (Read-Only).');
    const appEl = document.getElementById('app');
    if (!appEl || appEl.classList.contains('hidden') || currentPage !== 'dashboard' || isDrawerCurrentlyOpen()) return;
    stopCameraStream();
    openModal(`
      <h3 style="margin:0 0 6px;">Scan Struk Belanja</h3>
      <div id="scan-status" style="font-size:12.5px;color:var(--text-muted);margin-bottom:8px;">Arahkan ke struk lalu tekan Scan (auto-input).</div>
      <div style="position:relative;border:2px solid var(--border);border-radius:14px;overflow:hidden;background:#111;margin-bottom:10px;">
        <video id="scan-video" autoplay playsinline muted style="width:100%;max-height:300px;object-fit:cover;display:block;"></video>
        <img id="scan-preview-img" class="hidden" alt="Preview Struk" style="width:100%;max-height:300px;object-fit:contain;display:block;background:#181818;" />
        <canvas id="scan-canvas" class="hidden"></canvas>
        <label style="position:absolute;top:10px;right:10px;z-index:4;cursor:pointer;padding:6px 11px;border-radius:999px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:11.5px;font-weight:800;box-shadow:0 2px 0 var(--border);display:inline-flex;align-items:center;gap:4px;">
          ⬆️ Upload
          <input type="file" id="inp-scan-file" accept="image/*" hidden />
        </label>
      </div>
      <div id="scan-fallback-wrap" class="hidden" style="margin-bottom:10px;padding:10px;border:1.5px solid var(--border);border-radius:12px;background:var(--surface);"></div>
      <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;">
        <span style="flex:1;"></span>
        <button type="button" class="btn btn-primary" id="btn-capture-scan" style="min-width:120px;">📷 Scan</button>
        <div style="flex:1;display:flex;justify-content:flex-end;"><button type="button" class="btn btn-sm" id="btn-close-scan">Tutup</button></div>
      </div>
    `);
    const video = document.getElementById('scan-video');
    const previewImg = document.getElementById('scan-preview-img');
    const statusEl = document.getElementById('scan-status');
    let lastPickedDataUrl = '';
    document.getElementById('btn-close-scan')?.addEventListener('click', () => { stopCameraStream(); closeModal(); });
    document.getElementById('inp-scan-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await readImageAsCompressedDataUrl(file, 960, 0.88);
        lastPickedDataUrl = compressed;
        if (video) video.classList.add('hidden');
        if (previewImg) { previewImg.src = compressed; previewImg.classList.remove('hidden'); }
        await processReceiptImageDataUrl(compressed);
      } catch (err) { if (statusEl) statusEl.textContent = err.message || 'Gagal memuat gambar.'; }
    });
    document.getElementById('btn-capture-scan')?.addEventListener('click', async () => {
      if (lastPickedDataUrl) return processReceiptImageDataUrl(lastPickedDataUrl);
      if (!video || !video.videoWidth || !video.videoHeight) return document.getElementById('inp-scan-file')?.click();
      const canvas = document.getElementById('scan-canvas');
      const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      lastPickedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      await processReceiptImageDataUrl(lastPickedDataUrl);
    });
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (video) { video.srcObject = scanStream; await video.play().catch(() => {}); }
      } catch (_) { if (statusEl) statusEl.textContent = 'Kamera tidak aktif. Tekan Upload di kanan atas.'; }
    }
  }

  /* ==================== NOTIFIKASI, RANDOM POOL & APK BRIDGE ==================== */
  function generateRandomTimeSlot() {
    const startMin = 8 * 60, endMin = 21 * 60 + 30;
    const pick = startMin + Math.floor(Math.random() * (endMin - startMin + 1));
    return `${String(Math.floor(pick / 60)).padStart(2, '0')}:${String(pick % 60).padStart(2, '0')}`;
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
    return pool[(dayNum + seedIndex + Math.floor(Math.random() * pool.length)) % pool.length];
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
    if ('Notification' in window) return { mode: 'web', label: Notification.permission === 'granted' ? 'HP: AKTIF' : `HP: ${Notification.permission}` };
    return { mode: 'webview-fallback', label: 'IN-APP ALERT' };
  }

  async function recordSentNotification(title, body, severity = 'warn', action = 'transactions') {
    if (IS_DEMO_MODE) return null;
    const existing = (await dbGetSafe('meta', 'notif_sent_log_v1'))?.value;
    const list = Array.isArray(existing) ? existing : [];
    const entry = { id: uid('sent'), title: sanitizeAIText(title), body: sanitizeAIText(body), severity, action, sentAt: new Date().toISOString() };
    await dbPutSafe('meta', { key: 'notif_sent_log_v1', value: [entry, ...list].slice(0, 30) });
    return entry;
  }

  function showInAppSystemBanner(title, body) {
    clearTimeout(inAppBannerTimer);
    let banner = document.getElementById('ian-sys-notif-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'ian-sys-notif-banner';
      banner.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 24px));z-index:2000;padding:12px 14px;border-radius:16px;border:2.5px solid var(--border);background:var(--surface);box-shadow:0 5px 0 var(--border);';
      document.body.appendChild(banner);
    }
    banner.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;"><div><div style="font-size:12px;font-weight:800;">🔔 ${escHtml(title)}</div><div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${escHtml(body)}</div></div><button type="button" id="btn-close-sys-banner" style="border:none;background:transparent;font-weight:800;cursor:pointer;color:var(--text);">✕</button></div>`;
    banner.classList.remove('hidden');
    banner.querySelector('#btn-close-sys-banner')?.addEventListener('click', () => banner.classList.add('hidden'));
    try { navigator.vibrate?.([120, 60, 120]); } catch (_) {}
    inAppBannerTimer = setTimeout(() => banner.classList.add('hidden'), 6500);
  }

  async function getOrCreateDailySchedule(forceReshuffle = false) {
    const today = getTodayISO();
    if (IS_DEMO_MODE) return { date: today, slots: [], firedSlots: [], dailyBody: pickDailyRandomBody(today, 0) };
    const saved = (await dbGetSafe('meta', 'notif_schedule_v1'))?.value;
    if (!forceReshuffle && saved && saved.date === today && Array.isArray(saved.slots) && saved.slots.length >= 2) {
      notifSchedule = saved;
      return saved;
    }
    const slots = [generateRandomTimeSlot(), generateRandomTimeSlot()].sort();
    if (slots[0] === slots[1]) { slots[1] = generateRandomTimeSlot(); slots.sort(); }
    const next = { date: today, slots, firedSlots: forceReshuffle ? [] : (saved?.date === today ? (saved.firedSlots || []) : []), dailyBody: saved?.date === today && saved.dailyBody ? saved.dailyBody : pickDailyRandomBody(today, 0) };
    await dbPutSafe('meta', { key: 'notif_schedule_v1', value: next });
    notifSchedule = next;
    return next;
  }

  async function buildSmartNotifications() {
    const today = getTodayISO(), month = getCurrentMonthISO();
    const [txs, installments, vehicles, debts, budgets, cats, readIdsObj, sentLogObj] = await Promise.all([
      dbGetAllSafe('transactions'), dbGetAllSafe('installments'), dbGetAllSafe('vehicles'), dbGetAllSafe('debts'),
      dbGetAllSafe('budgets'), dbGetAllSafe('categories'), dbGetSafe('meta', 'notif_read_ids'), dbGetSafe('meta', 'notif_sent_log_v1')
    ]);
    const readIds = new Set(Array.isArray(readIdsObj?.value) ? readIdsObj.value : []);
    const sentLogs = Array.isArray(sentLogObj?.value) ? sentLogObj.value : [];
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));
    const sched = await getOrCreateDailySchedule(false);
    const list = [];
    if (!txs.some((t) => t.date === today)) {
      const latestDailyLog = sentLogs.find((x) => x.action === 'transactions');
      list.push({ id: `tx-missing-${today}`, title: 'Pengingat Pencatatan Harian', body: sched.dailyBody || pickDailyRandomBody(today, 0), sentAt: latestDailyLog?.sentAt || new Date().toISOString(), severity: 'warn', action: 'transactions' });
    }
    installments.filter((i) => i.status !== 'paid').forEach((i) => {
      const left = daysBetween(today, i.dueDate);
      if (left <= 3) list.push({ id: `inst-${i.id}-${i.dueDate}`, title: left < 0 ? 'Cicilan Lewat Tempo!' : 'Cicilan Mendekati Tempo', body: `${i.name} (${formatRp(i.monthlyAmount)}) jatuh tempo ${left < 0 ? `${Math.abs(left)} hari lalu` : `${left} hari lagi`}.`, sentAt: new Date().toISOString(), severity: 'danger', action: 'installments' });
    });
    vehicles.forEach((v) => {
      const kmDue = toIntRupiah(v.km) >= toIntRupiah(v.nextKm);
      const daysDue = v.nextDate ? daysBetween(today, v.nextDate) <= 3 : false;
      if (kmDue || daysDue) list.push({ id: `veh-${v.id}-${v.nextDate || v.nextKm}`, title: 'Jadwal Servis Kendaraan', body: `${v.name} sudah mendekati/memasuki jadwal servis (${toIntRupiah(v.km).toLocaleString('id-ID')} KM).`, sentAt: new Date().toISOString(), severity: 'info', action: 'vehicles' });
    });
    debts.filter((d) => d.status !== 'paid' && d.dueDate).forEach((d) => {
      const left = daysBetween(today, d.dueDate);
      if (left <= 2) list.push({ id: `debt-${d.id}-${d.dueDate}`, title: d.kind === 'debt' ? 'Jatuh Tempo Utang' : 'Jatuh Tempo Piutang', body: `${d.party} (${formatRp(d.remainingAmount)}) tempo ${formatDateID(d.dueDate)}.`, sentAt: new Date().toISOString(), severity: 'warn', action: 'debts' });
    });
    const usedMap = {};
    txs.forEach((t) => { if (t.type === 'expense' && String(t.date || '').startsWith(month)) usedMap[t.categoryId] = (usedMap[t.categoryId] || 0) + toIntRupiah(t.amount); });
    budgets.filter((b) => b.month === month).forEach((b) => {
      const used = usedMap[b.categoryId] || 0;
      const pct = Math.round((used / Math.max(1, toIntRupiah(b.limitAmount))) * 100);
      if (pct >= 80) list.push({ id: `bud-${b.id}-${pct >= 100 ? 'full' : 'warn'}`, title: pct >= 100 ? 'Anggaran Terlampaui!' : 'Anggaran Hampir Habis', body: `Kategori ${catMap[b.categoryId] || 'Lainnya'} terpakai ${pct}% (${formatRp(used)} / ${formatRp(b.limitAmount)}).`, sentAt: new Date().toISOString(), severity: pct >= 100 ? 'danger' : 'warn', action: 'budgets' });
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
    const cleanTitle = sanitizeAIText(title), cleanBody = sanitizeAIText(body);
    await recordSentNotification(cleanTitle, cleanBody, severity, action);
    const bridge = detectNativeApkBridge();
    if (bridge === 'AndroidInterface') { try { window.AndroidInterface.showNotification(cleanTitle, cleanBody); return true; } catch (_) {} }
    if (bridge === 'IANNative') { try { window.IANNative.notify(cleanTitle, cleanBody); return true; } catch (_) {} }
    if (bridge === 'WebViewBridge') { try { window.WebViewBridge.postMessage(JSON.stringify({ type: 'notify', title: cleanTitle, body: cleanBody })); return true; } catch (_) {} }
    if ('Notification' in window) {
      if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (_) {} }
      if (Notification.permission === 'granted') {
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
    if (IS_DEMO_MODE) { blockDemoWrite('Izin notifikasi dinonaktifkan di Mode Demo.'); return 'denied'; }
    if (detectNativeApkBridge()) { showToast('Bridge APK terdeteksi.', 'success'); return 'granted'; }
    if (!('Notification' in window)) { showToast('Banner notifikasi aktif.', 'warn'); return 'webview-fallback'; }
    if (Notification.permission === 'granted') return 'granted';
    const perm = await Notification.requestPermission();
    showToast(perm === 'granted' ? 'Izin notifikasi HP aktif!' : 'Izin notifikasi belum diberikan.', perm === 'granted' ? 'success' : 'warn');
    return perm;
  }

  async function refreshNotifications(triggerRandomCheck = false) {
    cachedNotifications = await buildSmartNotifications();
    updateNotifBadge();
    if (IS_DEMO_MODE || !triggerRandomCheck || !notifSchedule) return;
    const now = new Date();
    const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dueSlot = notifSchedule.slots.find((slot) => slot <= nowHM && !(notifSchedule.firedSlots || []).includes(slot));
    if (!dueSlot) return;
    notifSchedule.firedSlots = [...new Set([...(notifSchedule.firedSlots || []), dueSlot])];
    await dbPutSafe('meta', { key: 'notif_schedule_v1', value: notifSchedule });
    const topItem = cachedNotifications[0] || { title: 'Pengingat Pencatatan Harian', body: pickDailyRandomBody(getTodayISO(), 1), severity: 'warn', action: 'transactions' };
    await pushDeviceNotification(topItem.title, topItem.body, `ian-${notifSchedule.date}-${dueSlot}`, topItem.severity, topItem.action);
  }

  function startNotificationScheduler() {
    if (IS_DEMO_MODE) return;
    clearInterval(notifPollTimer);
    notifPollTimer = setInterval(() => { refreshNotifications(true).catch(() => {}); }, 60 * 1000);
  }

  async function openNotificationModal() {
    await refreshNotifications(false);
    const plat = getNotifPlatformStatus();
    const sentLogs = (await dbGetSafe('meta', 'notif_sent_log_v1'))?.value || [];
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <h3 style="margin:0;">Notifikasi & Pengingat</h3>
        <span class="badge ${plat.mode === 'web' || plat.mode === 'native' ? 'badge-income' : 'badge-warn'}">${escHtml(IS_DEMO_MODE ? 'DEMO' : plat.label)}</span>
      </div>
      <div style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${cachedNotifications.length ? cachedNotifications.map((n) => `
          <div style="padding:10px;border:1.5px solid var(--border);border-radius:12px;background:${n.read ? 'var(--input-bg)' : 'var(--surface)'};">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:13px;">${escHtml(n.title)}</strong>
              <span class="badge ${n.severity === 'danger' ? 'badge-expense' : n.severity === 'info' ? 'badge-transfer' : 'badge-warn'}">${escHtml(formatTimeWIB(n.sentAt))}</span>
            </div>
            <div style="font-size:12.5px;margin:4px 0 6px;">${escHtml(n.body)}</div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm btn-primary" data-go-notif="${n.action}">Buka Menu</button>
              ${IS_DEMO_MODE ? '' : `<button type="button" class="btn btn-sm" data-read-notif="${n.id}">${n.read ? 'Sudah Dibaca' : 'Tandai Dibaca'}</button>`}
            </div>
          </div>
        `).join('') : `<div class="empty-state">Semua aman! Tidak ada peringatan keuangan saat ini.</div>`}
        ${sentLogs.length ? `
          <div style="font-size:11.5px;font-weight:800;color:var(--text-muted);margin-top:4px;">Riwayat Notifikasi Terakhir</div>
          ${sentLogs.map((s, idx) => `
            <button type="button" class="notif-log-item" data-log-idx="${idx}" style="width:100%;text-align:left;padding:8px 10px;border:1.5px solid var(--border);border-radius:10px;background:var(--input-bg);color:var(--text);font-family:inherit;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(s.body)}</span>
              <span style="color:var(--text-muted);white-space:nowrap;font-weight:700;">${escHtml(formatTimeWIB(s.sentAt))}</span>
            </button>
          `).join('')}
        ` : ''}
      </div>
    `);
    document.querySelectorAll('.notif-log-item').forEach((btn) => btn.addEventListener('click', () => {
      const item = sentLogs[Number(btn.dataset.logIdx)];
      if (!item) return;
      closeModal();
      navigate('notification_detail', { notifItem: item });
    }));
    document.querySelectorAll('[data-go-notif]').forEach((btn) => btn.addEventListener('click', () => {
      const target = btn.dataset.goNotif;
      closeModal();
      if (target) navigate(target);
    }));
    document.querySelectorAll('[data-read-notif]').forEach((btn) => btn.addEventListener('click', async () => {
      const id = btn.dataset.readNotif;
      const savedObj = await dbGetSafe('meta', 'notif_read_ids');
      const set = new Set(Array.isArray(savedObj?.value) ? savedObj.value : []);
      set.add(id);
      await dbPutSafe('meta', { key: 'notif_read_ids', value: [...set] });
      await refreshNotifications(false);
      openNotificationModal();
    }));
  }

  async function renderNotificationDetailPage() {
    const item = activeNotificationDetail;
    const el = document.getElementById('page-content');
    if (!item) {
      el.innerHTML = `<div class="card empty-state">Detail notifikasi tidak ditemukan.<div style="margin-top:10px;"><button class="btn btn-sm btn-primary" id="btn-back-dash">Kembali ke Dashboard</button></div></div>`;
      document.getElementById('btn-back-dash')?.addEventListener('click', () => navigate('dashboard'));
      return;
    }
    const sentDateStr = item.sentAt ? formatDateID(String(item.sentAt).slice(0, 10)) : formatDateID(getTodayISO());
    const sentTimeStr = formatTimeWIB(item.sentAt);
    el.innerHTML = `
      <div class="card card-lavender" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button class="btn btn-sm" id="btn-back-from-notif">← Kembali</button>
          <span class="badge badge-warn">${escHtml(sentTimeStr)}</span>
        </div>
        <h2 style="margin:0 0 6px;font-size:18px;color:var(--pastel-ink);">🔔 ${escHtml(item.title || 'Notifikasi')}</h2>
        <div style="font-size:12px;color:var(--pastel-ink);opacity:0.85;margin-bottom:12px;">Dikirim pada ${escHtml(sentDateStr)} • Pukul ${escHtml(sentTimeStr)}</div>
        <div style="padding:14px;border:2px solid var(--border);border-radius:14px;background:var(--surface);color:var(--text);font-size:14px;line-height:1.6;">${escHtml(item.body || '-')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
          <button class="btn btn-primary" id="btn-notif-go-action">Buka Menu Terkait</button>
          <button class="btn" id="btn-notif-open-list">Daftar Notifikasi</button>
        </div>
      </div>
    `;
    document.getElementById('btn-back-from-notif')?.addEventListener('click', () => navigate('dashboard'));
    document.getElementById('btn-notif-go-action')?.addEventListener('click', () => navigate(item.action || 'transactions'));
    document.getElementById('btn-notif-open-list')?.addEventListener('click', () => navigate('dashboard').then(() => openNotificationModal()));
  }

  /* ==================== PIN SECURITY ==================== */
  async function initPinScreen() {
    if (IS_DEMO_MODE) { await unlockApp(); return; }
    const initialized = await SEC.isPinInitialized();
    pinBuffer = ''; pinFirstEntry = ''; pinSetupMode = !initialized;
    document.getElementById('pin-title').textContent = pinSetupMode ? 'Buat PIN Baru (6 Digit)' : 'Masukkan PIN';
    document.getElementById('pin-subtitle').textContent = pinSetupMode ? 'Buat PIN 6 digit sebagai kunci keamanan akun Anda.' : 'Masukkan 6 digit PIN untuk membuka IAN Finance';
    document.getElementById('pin-error').textContent = '';
    updatePinDots();
    document.getElementById('pin-screen').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
    stopDashboardClock();
    syncScanDockVisibility();
  }

  function lockApp() {
    if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo aktif (Read-Only).');
    try { sessionStorage.removeItem(SESSION_ACTIVE_KEY); } catch (_) {}
    stopCameraStream();
    stopDashboardClock();
    initPinScreen();
  }

  function updatePinDots() {
    document.querySelectorAll('#pin-dots .pin-dot').forEach((d, idx) => d.classList.toggle('filled', idx < pinBuffer.length));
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
          pinFirstEntry = pinBuffer; pinBuffer = ''; updatePinDots();
          document.getElementById('pin-title').textContent = 'Konfirmasi PIN Baru';
          document.getElementById('pin-subtitle').textContent = 'Masukkan ulang 6 digit PIN yang sama';
          errEl.textContent = '';
          return;
        }
        if (pinBuffer !== pinFirstEntry) {
          pinFirstEntry = ''; pinBuffer = ''; updatePinDots();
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
        pinBuffer = ''; updatePinDots();
        if (res.ok) { errEl.textContent = ''; unlockApp(); }
        else errEl.textContent = res.error || 'PIN salah.';
      }
    }
  }

  async function unlockApp() {
    if (!IS_DEMO_MODE) {
      try { sessionStorage.setItem(SESSION_ACTIVE_KEY, '1'); } catch (_) {}
    }
    document.getElementById('pin-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    layoutTopbarActions();
    renameSettingsNavToProfile();
    await syncSidebarProfileDock();
    await ensureBottomCenterScanButton();
    syncScanDockVisibility();
    resetIdleTimer();
    await navigate(currentPage);
    refreshNotifications(false).catch(() => {});
  }

  /* ==================== GLOBAL EVENTS ==================== */
  function bindGlobalEvents() {
    // Demo Live tidak boleh ikut membuka/menimpa aplikasi utama yang sedang terbuka
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (/[?&]demo=1\b/i.test(href) && !IS_DEMO_MODE) {
        e.preventDefault();
        e.stopPropagation();
        window.open(link.href, '_blank', 'noopener,noreferrer');
        showToast('Demo Live dibuka di tab terpisah agar sesi aplikasi tidak terganggu.', 'info');
      }
    }, true);

    document.getElementById('pin-keypad')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-key]');
      if (btn) handlePinKey(btn.dataset.key);
    });

    ['click', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, resetIdleTimer, { passive: true }));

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
      if (e.target.closest('#btn-notif-bell')) { openNotificationModal(); return; }
      if (e.target.closest('#btn-scan-receipt')) { openReceiptScannerModal(); return; }
      const sideProfileBtn = e.target.closest('#sidebar-profile-anchor button[data-page]');
      if (sideProfileBtn?.dataset.page) navigate(sideProfileBtn.dataset.page);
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
    document.querySelectorAll('#sidebar-nav button, #sidebar-profile-anchor button').forEach((btn) => btn.addEventListener('click', closeDrawer));

    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') { stopCameraStream(); closeModal(); }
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
    const slopPhrases = [
      /^(tentu saja|tentu,|sebagai asisten ai|sebagai model bahasa|dengan senang hati|baik,|tentu siap|berikut adalah|semoga membantu)[,!:\s-]*/gi,
      /(ada lagi yang bisa saya bantu\??|jangan ragu untuk bertanya[^.!]*[.!]*)$/gi
    ];
    let cleaned = String(raw || '')
      .replace(/```[\s\S]*?```/g, (m) => m.replace(/```/g, '').trim())
      .replace(/\*\*/g, '')
      .replace(/^\s*#{1,6}\s*/gm, '')
      .replace(/^\s*\*\s+/gm, '• ')
      .replace(/\*/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    slopPhrases.forEach((rx) => { cleaned = cleaned.replace(rx, ''); });
    cleaned = cleaned.replace(/\s{2,}/g, ' ').replace(/\n /g, '\n').trim();
    if (!cleaned) return 'Respons AI kosong. Coba ulangi dengan pertanyaan yang lebih spesifik.';

    const lines = cleaned.split('\n');
    const deduped = [];
    for (const line of lines) {
      const norm = line.trim().toLowerCase();
      if (deduped.length && deduped[deduped.length - 1].trim().toLowerCase() === norm && norm.length > 0) continue;
      deduped.push(line);
    }
    return deduped.join('\n').trim();
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function animateCount(el, target) {
    if (!el) return;
    if (prefersReducedMotion()) { el.textContent = formatRp(target); return; }
    const duration = 520, t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      el.textContent = formatRp(Math.round(target * (1 - Math.pow(1 - p, 3))));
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
      img.classList.remove('mascot-jump'); void img.offsetWidth; img.classList.add('mascot-jump');
    });
    if (withConfetti) {
      const colors = ['#D9C18D', '#D19DB8', '#A99BD6', '#9CC8B9', '#9CBBD7'];
      for (let i = 0; i < 16; i++) {
        const dot = document.createElement('span');
        dot.className = 'confetti-dot';
        dot.style.cssText = `left:${40 + Math.random() * 20}%;top:38%;background:${colors[i % colors.length]};--dx:${(Math.random() - 0.5) * 220}px;`;
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 950);
      }
    }
  }

  function destroyCharts() { chartInstances.forEach((c) => c.destroy()); chartInstances = []; }

  async function navigate(page, payload = null) {
    currentPage = page;
    if (page === 'notification_detail' && payload?.notifItem) activeNotificationDetail = payload.notifItem;
    destroyCharts();
    if (page !== 'dashboard') stopDashboardClock();

    document.querySelectorAll('#sidebar-nav button, #sidebar-profile-anchor button, #bottom-nav button').forEach((b) => {
      if (b.id === 'btn-scan-receipt') return;
      b.classList.toggle('active', b.dataset.page === page);
    });

    const titles = {
      dashboard: 'Dashboard Utama', transactions: 'Manajemen Transaksi', accounts: 'Akun & Dompet',
      installments: 'Manajemen Cicilan', vehicles: 'Kendaraan & Servis', savings: 'Target Tabungan',
      debts: 'Utang & Piutang', budgets: 'Anggaran Bulanan', calendar: 'Kalender Keuangan',
      ai: 'Asisten Keuangan AI', reports: 'Laporan PDF', notification_detail: 'Detail Notifikasi', settings: 'Profil'
    };
    document.getElementById('page-title').textContent = titles[page] || 'IAN Finance';
    layoutTopbarActions();
    renameSettingsNavToProfile();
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
      case 'reports': await renderReports(); break;
      case 'notification_detail': await renderNotificationDetailPage(); break;
      case 'settings': await renderSettings(); break;
    }
    deduplicateFingerprintCards();
    hideDownloadCardInStandalone();
    replayPageMotion();
  }

  /* ==================== 1. DASHBOARD ==================== */
  async function renderDashboard() {
    const month = getCurrentMonthISO();
    const clock = getJakartaClockParts();
    const { greeting, icon } = getGreetingByJakartaTime(clock);
    const [accounts, transactions, categories, installments, savings, debts, vehicles] = await Promise.all([
      dbGetAllSafe('accounts'), dbGetAllSafe('transactions'), dbGetAllSafe('categories'),
      dbGetAllSafe('installments'), dbGetAllSafe('savings_goals'), dbGetAllSafe('debts'), dbGetAllSafe('vehicles')
    ]);
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    const totalSaldo = accounts.reduce((s, a) => s + toIntRupiah(a.balance), 0);
    let incMonth = 0, expMonth = 0;
    const expByCat = {};
    transactions.forEach((tx) => {
      if (String(tx.date || '').startsWith(month)) {
        const amt = toIntRupiah(tx.amount);
        if (tx.type === 'income') incMonth += amt;
        if (tx.type === 'expense') { expMonth += amt; const cn = catMap[tx.categoryId] || 'Lainnya'; expByCat[cn] = (expByCat[cn] || 0) + amt; }
      }
    });
    const totalTabungan = savings.reduce((s, g) => s + toIntRupiah(g.currentAmount), 0);
    const sisaCicilan = installments.filter((i) => i.status !== 'paid').reduce((s, i) => s + toIntRupiah(i.remainingAmount), 0);
    const utangAktif = debts.filter((d) => d.kind === 'debt' && d.status !== 'paid').reduce((s, d) => s + toIntRupiah(d.remainingAmount), 0);
    const recentTx = [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6);

    const el = document.getElementById('page-content');
    el.innerHTML = `
      <div class="card card-mint" style="margin-bottom:10px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div style="flex:1;min-width:0;">
          <div id="dash-greeting-text" style="font-size:15px;font-weight:800;line-height:1.25;">${icon} ${escHtml(greeting)}, Kak!</div>
          <div style="display:flex;align-items:center;gap:8px;margin:7px 0;">
            <span style="font-size:10px;font-weight:800;padding:2px 8px;border:2px solid var(--border);border-radius:999px;background:var(--surface);box-shadow:0 2px 0 var(--border);white-space:nowrap;">INFO APLIKASI</span>
            <div style="height:2px;flex:1;background:var(--border);border-radius:999px;"></div>
          </div>
          <div style="font-size:12px;color:var(--pastel-ink);opacity:0.9;line-height:1.45;">${escHtml(DASHBOARD_DESC)}</div>
        </div>
        <div id="dash-analog-clock" style="flex-shrink:0;padding:2px;">${renderAnalogClockSVG(clock)}</div>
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
        <div class="card"><h3 style="margin:0 0 10px;font-size:15px;">Pemasukan vs Pengeluaran (6 Bulan)</h3><canvas id="chart-bar" height="190"></canvas></div>
        <div class="card"><h3 style="margin:0 0 10px;font-size:15px;">Distribusi Pengeluaran Bulan Ini</h3><canvas id="chart-doughnut" height="190"></canvas></div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:15px;">Transaksi Terbaru</h3>
          <button class="btn btn-sm" id="dash-see-tx">Lihat Semua</button>
        </div>
        ${recentTx.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Catatan</th><th>Nominal</th></tr></thead><tbody>${recentTx.map((t) => `<tr><td>${formatDateID(t.date)}</td><td><span class="badge badge-${t.type}">${t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer'}</span></td><td>${escHtml(catMap[t.categoryId] || 'Transfer')}</td><td>${escHtml(t.note || '-')}</td><td style="font-weight:800;">${formatRp(t.amount)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty-state">Belum ada transaksi.</div>`}
      </div>
    `;
    startDashboardClock();
    const statVals = el.querySelectorAll('.stat-value');
    [totalSaldo, incMonth, expMonth, incMonth - expMonth, totalTabungan].forEach((v, i) => statVals[i] && animateCount(statVals[i], v));
    document.getElementById('dash-see-tx').addEventListener('click', () => navigate('transactions'));
    if (window.Chart) {
      const isNight = ['dark', 'night'].includes(document.documentElement.getAttribute('data-theme'));
      const borderCol = isNight ? '#292D40' : '#292929', tickCol = isNight ? '#F0EFF7' : '#292929', gridCol = isNight ? 'rgba(240,239,247,0.16)' : 'rgba(41,41,41,0.12)';
      const months = [], incSeries = [], expSeries = [], now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months.push(key);
        let im = 0, em = 0;
        transactions.forEach((tx) => { if (String(tx.date || '').startsWith(key)) { if (tx.type === 'income') im += toIntRupiah(tx.amount); if (tx.type === 'expense') em += toIntRupiah(tx.amount); } });
        incSeries.push(im); expSeries.push(em);
      }
      const barCtx = document.getElementById('chart-bar');
      if (barCtx) chartInstances.push(new Chart(barCtx, { type: 'bar', data: { labels: months, datasets: [{ label: 'Pemasukan', data: incSeries, backgroundColor: isNight ? '#9CC8B9' : '#4EAA78', borderColor: borderCol, borderWidth: 1.5 }, { label: 'Pengeluaran', data: expSeries, backgroundColor: isNight ? '#D19DB8' : '#F08080', borderColor: borderCol, borderWidth: 1.5 }] }, options: { responsive: true, scales: { x: { ticks: { color: tickCol }, grid: { color: gridCol } }, y: { ticks: { color: tickCol }, grid: { color: gridCol } } }, plugins: { legend: { position: 'bottom', labels: { color: tickCol } } } } }));
      const doughCtx = document.getElementById('chart-doughnut');
      if (doughCtx) chartInstances.push(new Chart(doughCtx, { type: 'doughnut', data: { labels: Object.keys(expByCat).length ? Object.keys(expByCat) : ['Belum ada pengeluaran'], datasets: [{ data: Object.values(expByCat).length ? Object.values(expByCat) : [1], backgroundColor: isNight ? ['#D19DB8', '#D9C18D', '#A99BD6', '#9CBBD7', '#9CC8B9', '#D4AA96'] : ['#F08080', '#FFF0B3', '#DCD4FF', '#CDE8FF', '#C8E6C9', '#FFD8C2'], borderColor: borderCol, borderWidth: 1.5 }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: tickCol } } } } }));
    }
  }

  /* ==================== 2–10. MODULES ==================== */
  async function openTransactionModal(editTx = null) {
    if (IS_DEMO_MODE) return blockDemoWrite('Mode Demo (Read-Only): tidak dapat menambah/mengubah transaksi.');
    const [accounts, categories] = await Promise.all([dbGetAllSafe('accounts'), dbGetAllSafe('categories')]);
    const isEdit = Boolean(editTx);
    openModal(`<h3 style="margin:0 0 12px;">${isEdit ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}</h3><form id="tx-form" class="form-grid"><div class="field"><label>Jenis</label><select name="type" id="tx-type"><option value="expense" ${editTx?.type === 'expense' ? 'selected' : ''}>Pengeluaran</option><option value="income" ${editTx?.type === 'income' ? 'selected' : ''}>Pemasukan</option><option value="transfer" ${editTx?.type === 'transfer' ? 'selected' : ''}>Transfer Antar Akun</option></select></div><div class="field"><label>Tanggal</label><input type="date" name="date" required value="${editTx?.date || getTodayISO()}" /></div><div class="field"><label>Nominal (Rp)</label><input type="number" name="amount" min="1" step="1" required value="${editTx?.amount || ''}" /></div><div class="field" id="tx-cat-wrap"><label>Kategori</label><select name="categoryId" id="tx-cat-select"></select></div><div class="field"><label>Akun Sumber</label><select name="accountId">${accounts.map((a) => `<option value="${a.id}" ${editTx?.accountId === a.id ? 'selected' : ''}>${escHtml(a.name)} (${formatRp(a.balance)})</option>`).join('')}</select></div><div class="field hidden" id="tx-to-acc-wrap"><label>Akun Tujuan</label><select name="toAccountId">${accounts.map((a) => `<option value="${a.id}" ${editTx?.toAccountId === a.id ? 'selected' : ''}>${escHtml(a.name)}</option>`).join('')}</select></div><div class="field full"><label>Catatan</label><input type="text" name="note" value="${escHtml(editTx?.note || '')}" /></div><div class="field full" style="flex-direction:row;justify-content:flex-end;gap:8px;margin-top:6px;"><button type="button" class="btn" id="tx-cancel">Batal</button><button type="submit" class="btn btn-primary">Simpan</button></div></form>`);
    const catSelect = document.getElementById('tx-cat-select');
    const syncTypeUI = () => {
      const t = document.getElementById('tx-type').value;
      document.getElementById('tx-cat-wrap').classList.toggle('hidden', t === 'transfer');
      document.getElementById('tx-to-acc-wrap').classList.toggle('hidden', t !== 'transfer');
      if (t !== 'transfer' && catSelect) catSelect.innerHTML = categories.filter((c) => c.type === t).map((c) => `<option value="${c.id}" ${editTx?.categoryId === c.id ? 'selected' : ''}>${escHtml(c.name)}</option>`).join('');
    };
    document.getElementById('tx-type').addEventListener('change', syncTypeUI);
    syncTypeUI();
    document.getElementById('tx-cancel').addEventListener('click', closeModal);
    document.getElementById('tx-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), type = fd.get('type'), amount = toIntRupiah(fd.get('amount')), accountId = fd.get('accountId'), toAccountId = fd.get('toAccountId');
      if (amount <= 0) { showToast('Nominal harus lebih dari 0.', 'error'); return; }
      if (type === 'transfer' && accountId === toAccountId) { showToast('Akun sumber dan tujuan tidak boleh sama.', 'error'); return; }
      if (isEdit) await applyTxBalanceEffect(editTx, true);
      const tx = { id: editTx?.id || uid('tx'), type, date: fd.get('date'), amount, categoryId: type === 'transfer' ? null : fd.get('categoryId'), accountId, toAccountId: type === 'transfer' ? toAccountId : null, note: String(fd.get('note') || '').trim(), createdAt: editTx?.createdAt || new Date().toISOString() };
      await dbPutSafe('transactions', tx);
      await applyTxBalanceEffect(tx, false);
      closeModal();
      triggerSuccessFeedback(tx.type === 'income');
      showToast('Transaksi tersimpan.', 'success');
      await refreshNotifications(false);
      navigate(currentPage);
    });
  }

  async function applyTxBalanceEffect(tx, revert = false) {
    if (IS_DEMO_MODE) return;
    const sign = revert ? -1 : 1, amt = toIntRupiah(tx.amount);
    const acc = await dbGetSafe('accounts', tx.accountId);
    if (acc) { acc.balance = toIntRupiah(acc.balance) + sign * (tx.type === 'income' ? amt : -amt); await dbPutSafe('accounts', acc); }
    if (tx.type === 'transfer' && tx.toAccountId) { const toAcc = await dbGetSafe('accounts', tx.toAccountId); if (toAcc) { toAcc.balance = toIntRupiah(toAcc.balance) + sign * amt; await dbPutSafe('accounts', toAcc); } }
  }

  async function renderTransactions() {
    const [transactions, accounts, categories] = await Promise.all([dbGetAllSafe('transactions'), dbGetAllSafe('accounts'), dbGetAllSafe('categories')]);
    const accMap = Object.fromEntries(accounts.map((a) => [a.id, a.name])), catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    transactions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    document.getElementById('page-content').innerHTML = `<div class="card" style="margin-bottom:14px;"><div class="form-grid"><div class="field"><label>Cari catatan</label><input id="f-search" /></div><div class="field"><label>Jenis</label><select id="f-type"><option value="">Semua</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option><option value="transfer">Transfer</option></select></div></div></div><div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:10px;"><h3 style="margin:0;font-size:15px;">Riwayat Transaksi (${transactions.length})</h3><button class="btn btn-sm btn-primary" id="btn-add-tx">+ Tambah</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Akun</th><th>Catatan</th><th>Nominal</th><th>Aksi</th></tr></thead><tbody id="tx-tbody"></tbody></table></div></div>`;
    const draw = () => {
      const q = document.getElementById('f-search').value.toLowerCase(), ft = document.getElementById('f-type').value;
      const filtered = transactions.filter((t) => (!ft || t.type === ft) && (!q || `${t.note} ${catMap[t.categoryId] || ''}`.toLowerCase().includes(q)));
      document.getElementById('tx-tbody').innerHTML = filtered.length ? filtered.map((t) => `<tr><td>${formatDateID(t.date)}</td><td><span class="badge badge-${t.type}">${t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer'}</span></td><td>${escHtml(t.type === 'transfer' ? 'Transfer' : (catMap[t.categoryId] || '-'))}</td><td>${escHtml(accMap[t.accountId] || '-')}</td><td>${escHtml(t.note || '-')}</td><td style="font-weight:800;">${formatRp(t.amount)}</td><td><button class="btn btn-sm" data-edit="${t.id}">Edit</button> <button class="btn btn-sm btn-danger" data-del="${t.id}">Hapus</button></td></tr>`).join('') : `<tr><td colspan="7" class="empty-state">Tidak ada transaksi.</td></tr>`;
      document.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => { const tx = transactions.find((x) => x.id === b.dataset.edit); if (tx) openTransactionModal(tx); }));
      document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (IS_DEMO_MODE) return blockDemoWrite();
        if (!confirm('Hapus transaksi ini?')) return;
        const tx = transactions.find((x) => x.id === b.dataset.del);
        if (tx) { await applyTxBalanceEffect(tx, true); await dbDeleteSafe('transactions', tx.id); renderTransactions(); }
      }));
    };
    document.getElementById('f-search').addEventListener('input', draw);
    document.getElementById('f-type').addEventListener('change', draw);
    document.getElementById('btn-add-tx').addEventListener('click', () => openTransactionModal());
    draw();
  }

  async function renderAccounts() {
    const accounts = await dbGetAllSafe('accounts');
    document.getElementById('page-content').innerHTML = `<div class="card" style="margin-bottom:14px;"><h3 style="margin:0 0 10px;">Tambah Akun</h3><form id="acc-form" class="form-grid"><div class="field"><label>Nama</label><input name="name" required /></div><div class="field"><label>Jenis</label><select name="type"><option value="cash">Tunai</option><option value="bank">Bank</option><option value="ewallet">E-Wallet</option></select></div><div class="field"><label>Saldo</label><input type="number" name="balance" value="0" required /></div><div class="field"><label>Catatan</label><input name="note" /></div><div class="field full"><button class="btn btn-primary">+ Tambah</button></div></form></div><div class="stats-grid">${accounts.map((a) => `<div class="card"><div class="stat-label">${escHtml(a.type)}</div><div style="font-weight:800;">${escHtml(a.name)}</div><div class="stat-value">${formatRp(a.balance)}</div></div>`).join('')}</div>`;
    document.getElementById('acc-form').addEventListener('submit', async (e) => { e.preventDefault(); if (IS_DEMO_MODE) return blockDemoWrite(); const fd = new FormData(e.target); await dbPutSafe('accounts', { id: uid('acc'), name: String(fd.get('name')).trim(), type: fd.get('type'), balance: toIntRupiah(fd.get('balance')), note: String(fd.get('note') || '').trim() }); renderAccounts(); });
  }
  async function renderInstallments() { const items = await dbGetAllSafe('installments'); document.getElementById('page-content').innerHTML = `<div class="card">${items.length ? items.map((i) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);"><strong>${escHtml(i.name)}</strong> — Sisa ${formatRp(i.remainingAmount)}</div>`).join('') : '<div class="empty-state">Belum ada cicilan.</div>'}</div>`; }
  async function renderVehicles() { const items = await dbGetAllSafe('vehicles'); document.getElementById('page-content').innerHTML = `<div class="card">${items.length ? items.map((v) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);"><strong>${escHtml(v.name)}</strong> — ${toIntRupiah(v.km).toLocaleString('id-ID')} KM</div>`).join('') : '<div class="empty-state">Belum ada kendaraan.</div>'}</div>`; }
  async function renderSavings() { const items = await dbGetAllSafe('savings_goals'); document.getElementById('page-content').innerHTML = `<div class="card">${items.length ? items.map((g) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);"><strong>${escHtml(g.name)}</strong> — ${formatRp(g.currentAmount)} / ${formatRp(g.targetAmount)}</div>`).join('') : '<div class="empty-state">Belum ada tabungan.</div>'}</div>`; }
  async function renderDebts() { const items = await dbGetAllSafe('debts'); document.getElementById('page-content').innerHTML = `<div class="card">${items.length ? items.map((d) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);"><strong>${escHtml(d.party)}</strong> — ${formatRp(d.remainingAmount)}</div>`).join('') : '<div class="empty-state">Belum ada utang/piutang.</div>'}</div>`; }
  async function renderBudgets() { document.getElementById('page-content').innerHTML = `<div class="card empty-state">Kelola anggaran bulanan Anda di menu Transaksi & Laporan.</div>`; }
  async function renderCalendar() { document.getElementById('page-content').innerHTML = `<div class="card empty-state">Agenda jatuh tempo tersinkronisasi dengan notifikasi.</div>`; }

  async function renderAI() {
    document.getElementById('page-content').innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 style="margin:0;">Asisten Keuangan Gemini AI</h3><button class="btn btn-sm btn-danger" id="ai-clear">Hapus Riwayat</button></div><div class="chat-box" id="ai-chat-box"></div><form id="ai-form" style="display:flex;gap:8px;"><input id="ai-input" placeholder="Tanyakan tentang keuangan Anda..." style="flex:1;padding:10px;border:2px solid var(--border);border-radius:12px;font-family:inherit;background:var(--input-bg);color:var(--text);" /><button type="submit" class="btn btn-primary" id="ai-send">Kirim</button></form></div>`;
    const drawChat = () => {
      const box = document.getElementById('ai-chat-box');
      box.innerHTML = aiChatHistory.length ? aiChatHistory.map((m) => `<div class="chat-msg ${m.role}">${escHtml(m.role === 'model' ? sanitizeAIText(m.text) : m.text)}</div>`).join('') : `<div class="empty-state">Mulai percakapan dengan Asisten Gemini AI.</div>`;
      box.scrollTop = box.scrollHeight;
    };
    drawChat();
    document.getElementById('ai-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite('Asisten AI dinonaktifkan di Mode Demo.');
      const inp = document.getElementById('ai-input'), txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      const userMsg = { id: uid('ai'), role: 'user', text: txt, createdAt: new Date().toISOString() };
      aiChatHistory.push(userMsg); await dbPutSafe('ai_history', userMsg); drawChat();
      try {
        const res = await AI.askAI(txt, aiChatHistory.slice(0, -1));
        const modelMsg = { id: uid('ai'), role: 'model', text: sanitizeAIText(res?.reply ?? res), createdAt: new Date().toISOString() };
        aiChatHistory.push(modelMsg); await dbPutSafe('ai_history', modelMsg);
      } catch (err) {
        aiChatHistory.push({ id: uid('ai'), role: 'model', text: sanitizeAIText(err.message), createdAt: new Date().toISOString() });
      }
      drawChat();
    });
    document.getElementById('ai-clear').addEventListener('click', async () => { if (IS_DEMO_MODE) return blockDemoWrite(); await dbClearSafe('ai_history'); aiChatHistory = []; drawChat(); });
  }

  async function renderReports() {
    document.getElementById('page-content').innerHTML = `<div class="card"><h3 style="margin:0 0 10px;">Export Laporan PDF</h3><form id="pdf-form" class="form-grid"><div class="field"><label>Dari</label><input type="date" name="from" value="${getCurrentMonthISO()}-01" required /></div><div class="field"><label>Sampai</label><input type="date" name="to" value="${getTodayISO()}" required /></div><div class="field full"><button type="submit" class="btn btn-primary">📄 Unduh Laporan PDF</button></div></form></div>`;
    document.getElementById('pdf-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (IS_DEMO_MODE) return blockDemoWrite();
      const fd = new FormData(e.target), from = fd.get('from'), to = fd.get('to');
      const [txs, cats, accounts] = await Promise.all([dbGetAllSafe('transactions'), dbGetAllSafe('categories'), dbGetAllSafe('accounts')]);
      const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name])), accMap = Object.fromEntries(accounts.map((a) => [a.id, a.name]));
      const filtered = txs.filter((t) => t.date >= from && t.date <= to);
      let inc = 0, exp = 0;
      const rows = filtered.map((t) => { const amt = toIntRupiah(t.amount); if (t.type === 'income') inc += amt; if (t.type === 'expense') exp += amt; return [formatDateID(t.date), t.type === 'income' ? 'Masuk' : t.type === 'expense' ? 'Keluar' : 'Transfer', catMap[t.categoryId] || 'Transfer', accMap[t.accountId] || '-', t.note || '-', formatRp(amt)]; });
      const blob = PDF.buildPdfBlob({ title: 'Laporan Transaksi', periodLabel: `${formatDateID(from)} s/d ${formatDateID(to)}`, summary: { 'Total Pemasukan': formatRp(inc), 'Total Pengeluaran': formatRp(exp), 'Arus Kas Bersih': formatRp(inc - exp) }, headers: ['Tanggal', 'Jenis', 'Kategori', 'Akun', 'Catatan', 'Nominal'], rows, netCashflow: formatRp(inc - exp) });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `IAN-Finance-${from}-${to}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    });
  }

  /* ==================== 12. PROFIL ==================== */
  async function renderSettings() {
    const [endpoint, profile, accounts, txs] = await Promise.all([
      IS_DEMO_MODE ? Promise.resolve('') : AI.getAIEndpoint(),
      getUserProfile(), dbGetAllSafe('accounts'), dbGetAllSafe('transactions')
    ]);
    const totalSaldo = accounts.reduce((s, a) => s + toIntRupiah(a.balance), 0);
    document.getElementById('page-content').innerHTML = `
      <div class="card card-lavender" style="margin-bottom:14px;">
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">
          <div style="flex:1;min-width:190px;">
            <div style="font-size:18px;font-weight:800;color:var(--pastel-ink);">${escHtml(profile.name)}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <span class="badge badge-income">${accounts.length} Akun</span>
              <span class="badge badge-transfer">${txs.length} Transaksi</span>
              <span class="badge badge-warn">Saldo ${formatRp(totalSaldo)}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="two-col">
        <div class="card">
          <h3 style="margin:0 0 10px;">Backend Gemini AI (Cloudflare Worker)</h3>
          <div class="field" style="margin-bottom:8px;"><label>URL Endpoint Worker</label><input id="set-ai-url" value="${escHtml(endpoint)}" placeholder="[https://nama-worker.workers.dev](https://nama-worker.workers.dev)" /></div>
          <div style="display:flex;gap:8px;margin-bottom:8px;">
            <button class="btn btn-primary btn-sm" id="btn-save-ai">Simpan</button>
            <button class="btn btn-info btn-sm" id="btn-test-ai">Uji Koneksi</button>
          </div>
          <div id="ai-status" style="font-size:12.5px;font-weight:700;">Status: ${IS_DEMO_MODE ? 'Dinonaktifkan di Mode Demo' : 'Belum diuji'}</div>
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
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="btn-export-json">⬇️ Export JSON</button>
            <label class="btn btn-sm" style="cursor:pointer;">⬆️ Import JSON<input type="file" id="inp-import-json" accept="application/json" hidden /></label>
          </div>
        </div>
      </div>
    `;
    deduplicateFingerprintCards();
    hideDownloadCardInStandalone();

    document.getElementById('btn-save-ai').addEventListener('click', async () => { if (IS_DEMO_MODE) return blockDemoWrite(); await AI.setAIEndpoint(document.getElementById('set-ai-url').value); showToast('Endpoint AI disimpan.', 'success'); });
    document.getElementById('btn-test-ai').addEventListener('click', async () => { if (IS_DEMO_MODE) return blockDemoWrite(); const st = document.getElementById('ai-status'); st.textContent = 'Menguji koneksi...'; const res = await AI.testAIConnection(document.getElementById('set-ai-url').value); st.textContent = res.ok ? `✅ Connected (${res.model})` : `❌ Gagal: ${res.error}`; });
    document.getElementById('pin-change-form').addEventListener('submit', async (e) => { e.preventDefault(); if (IS_DEMO_MODE) return blockDemoWrite(); await SEC.setPin(new FormData(e.target).get('newPin')); e.target.reset(); showToast('PIN diperbarui!', 'success'); });
    document.getElementById('btn-export-json').addEventListener('click', async () => { if (IS_DEMO_MODE) return blockDemoWrite(); downloadFile(`ian-finance-backup-${getTodayISO()}.json`, JSON.stringify(await DB.exportAllData(), null, 2)); });
    document.getElementById('inp-import-json').addEventListener('change', async (e) => { if (IS_DEMO_MODE) return blockDemoWrite(); const file = e.target.files?.[0]; if (!file) return; await DB.importAllData(JSON.parse(await file.text())); navigate('dashboard'); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
