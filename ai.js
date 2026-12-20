/**
 * IAN Finance — Gemini AI Client (via Backend Proxy)
 * Tidak pernah menyimpan API key di frontend & tidak pernah mengirim PIN.
 */

const DEFAULT_AI_ENDPOINT = 'https://ian-finance-apk.y4nnluweh.workers.dev';

async function getAIEndpoint() {
  const rec = await window.IAN_DB.dbGet('meta', 'ai_endpoint');
  return (rec?.value || DEFAULT_AI_ENDPOINT).trim().replace(/\/+$/, '');
}

async function setAIEndpoint(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  await window.IAN_DB.dbPut('meta', { key: 'ai_endpoint', value: cleaned });
  return cleaned;
}

async function testAIConnection(endpointOverride) {
  const endpoint = (endpointOverride || (await getAIEndpoint())).trim().replace(/\/+$/, '');
  if (!endpoint) {
    return { ok: false, error: 'URL Backend AI Endpoint belum diisi.' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(`${endpoint}/health`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error || `Server merespons HTTP ${res.status}.`
      };
    }
    if (data.configured === false) {
      return {
        ok: false,
        error: 'Worker aktif, tetapi GEMINI_API_KEY belum diset di Cloudflare Secrets.'
      };
    }
    return { ok: true, model: data.model || 'gemini-2.5-flash', endpoint };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, error: 'Uji koneksi timeout (12 detik).' };
    }
    return { ok: false, error: 'Tidak dapat terhubung ke endpoint. Periksa URL dan CORS Worker.' };
  }
}

async function buildFinancialContext() {
  const month = window.IAN_UTIL.getCurrentMonthISO();
  const [accounts, transactions, categories, installments, savings, debts, budgets, vehicles] =
    await Promise.all([
      window.IAN_DB.dbGetAll('accounts'),
      window.IAN_DB.dbGetAll('transactions'),
      window.IAN_DB.dbGetAll('categories'),
      window.IAN_DB.dbGetAll('installments'),
      window.IAN_DB.dbGetAll('savings_goals'),
      window.IAN_DB.dbGetAll('debts'),
      window.IAN_DB.dbGetAll('budgets'),
      window.IAN_DB.dbGetAll('vehicles')
    ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const totalSaldo = accounts.reduce((sum, a) => sum + window.IAN_UTIL.toIntRupiah(a.balance), 0);

  let incomeMonth = 0;
  let expenseMonth = 0;
  const expenseByCategory = {};

  for (const tx of transactions) {
    if (!String(tx.date || '').startsWith(month)) continue;
    const amt = window.IAN_UTIL.toIntRupiah(tx.amount);
    if (tx.type === 'income') {
      incomeMonth += amt;
    } else if (tx.type === 'expense') {
      expenseMonth += amt;
      const catName = catMap[tx.categoryId] || 'Lainnya';
      expenseByCategory[catName] = (expenseByCategory[catName] || 0) + amt;
    }
  }

  const activeInstallments = installments
    .filter((i) => i.status !== 'paid')
    .map((i) => ({
      nama: i.name,
      sisaPokok: window.IAN_UTIL.toIntRupiah(i.remainingAmount),
      cicilanBulanan: window.IAN_UTIL.toIntRupiah(i.monthlyAmount),
      jatuhTempo: i.dueDate
    }));

  const unpaidDebts = debts
    .filter((d) => d.kind === 'debt' && d.status !== 'paid')
    .reduce((s, d) => s + window.IAN_UTIL.toIntRupiah(d.remainingAmount), 0);

  const unpaidReceivables = debts
    .filter((d) => d.kind === 'receivable' && d.status !== 'paid')
    .reduce((s, d) => s + window.IAN_UTIL.toIntRupiah(d.remainingAmount), 0);

  return {
    periode: month,
    mataUang: 'IDR',
    ringkasan: {
      totalSaldo,
      pemasukanBulanIni: incomeMonth,
      pengeluaranBulanIni: expenseMonth,
      arusKasBersih: incomeMonth - expenseMonth,
      totalTabungan: savings.reduce((s, g) => s + window.IAN_UTIL.toIntRupiah(g.currentAmount), 0),
      totalSisaCicilan: activeInstallments.reduce((s, i) => s + i.sisaPokok, 0),
      utangBelumLunas: unpaidDebts,
      piutangBelumLunas: unpaidReceivables
    },
    pengeluaranPerKategoriBulanIni: expenseByCategory,
    jumlahAkun: accounts.length,
    cicilanAktif: activeInstallments.slice(0, 10),
    targetTabungan: savings.slice(0, 10).map((g) => ({
      nama: g.name,
      target: window.IAN_UTIL.toIntRupiah(g.targetAmount),
      terkumpul: window.IAN_UTIL.toIntRupiah(g.currentAmount),
      tanggalTarget: g.targetDate || null
    })),
    anggaranBulanan: budgets
      .filter((b) => b.month === month)
      .map((b) => ({ kategori: catMap[b.categoryId] || 'Lainnya', batas: window.IAN_UTIL.toIntRupiah(b.limitAmount) })),
    jumlahKendaraan: vehicles.length
  };
}

async function askAI(message, history = []) {
  const endpoint = await getAIEndpoint();
  if (!endpoint) {
    throw new Error('URL Backend AI Endpoint belum diatur di halaman Pengaturan.');
  }
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    throw new Error('Pertanyaan tidak boleh kosong.');
  }

  const context = await buildFinancialContext();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: cleanMsg,
        context,
        history: history.slice(-8)
      })
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data?.reply) {
      throw new Error(data?.error || `Permintaan AI gagal (HTTP ${res.status}).`);
    }
    return {
      reply: data.reply,
      model: data.model || 'gemini-2.5-flash',
      timestamp: data.timestamp || new Date().toISOString()
    };
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      throw new Error('Koneksi ke AI timeout (lebih dari 30 detik). Silakan coba lagi.');
    }
    throw err;
  }
}

window.IAN_AI = {
  DEFAULT_AI_ENDPOINT,
  getAIEndpoint,
  setAIEndpoint,
  testAIConnection,
  buildFinancialContext,
  askAI
};
