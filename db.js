const DB_NAME = 'ian_finance_db';
const DB_VERSION = 1;

const STORES = [
  'meta',
  'accounts',
  'categories',
  'transactions',
  'installments',
  'installment_payments',
  'vehicles',
  'vehicle_services',
  'savings_goals',
  'savings_history',
  'debts',
  'debt_payments',
  'budgets',
  'notifications',
  'ai_history'
];

let dbInstance = null;

function openDB() {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          const keyPath = storeName === 'meta' ? 'key' : 'id';
          db.createObjectStore(storeName, { keyPath });
        }
      });
    };
    req.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

async function dbGet(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetAll(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(store, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClear(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function exportAllData() {
  const dump = {
    app: 'IAN Finance',
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    data: {}
  };
  for (const store of STORES) {
    // Jangan sertakan hash PIN pada file backup biasa demi keamanan
    if (store === 'meta') {
      const allMeta = await dbGetAll(store);
      dump.data[store] = allMeta.filter((m) => !String(m.key).startsWith('pin_'));
    } else {
      dump.data[store] = await dbGetAll(store);
    }
  }
  return dump;
}

async function importAllData(dump) {
  if (!dump || typeof dump !== 'object' || dump.app !== 'IAN Finance' || !dump.data) {
    throw new Error('Format file backup IAN Finance tidak valid.');
  }
  for (const store of STORES) {
    if (store === 'meta') {
      const existingPinMeta = (await dbGetAll('meta')).filter((m) => String(m.key).startsWith('pin_'));
      await dbClear('meta');
      const incoming = Array.isArray(dump.data.meta) ? dump.data.meta : [];
      for (const item of incoming) {
        if (item && item.key && !String(item.key).startsWith('pin_')) {
          await dbPut('meta', item);
        }
      }
      for (const pm of existingPinMeta) {
        await dbPut('meta', pm);
      }
      continue;
    }
    if (Array.isArray(dump.data[store])) {
      await dbClear(store);
      for (const item of dump.data[store]) {
        if (item && item.id) {
          await dbPut(store, item);
        }
      }
    }
  }
  return true;
}

const DEFAULT_CATEGORIES = [
  // Pemasukan
  { id: 'cat-in-gaji', name: 'Gaji / Uang Saku', type: 'income' },
  { id: 'cat-in-bonus', name: 'Bonus / THR', type: 'income' },
  { id: 'cat-in-bisnis', name: 'Usaha / Jualan', type: 'income' },
  { id: 'cat-in-hadiah', name: 'Hadiah / Dikasih', type: 'income' },
  { id: 'cat-in-lain', name: 'Lainnya', type: 'income' },
  // Pengeluaran (sehari-hari)
  { id: 'cat-out-makan', name: 'Makan & Minum', type: 'expense' },
  { id: 'cat-out-jajan', name: 'Jajan / Ngemil', type: 'expense' },
  { id: 'cat-out-trans', name: 'Transportasi / Bensin', type: 'expense' },
  { id: 'cat-out-kuota', name: 'Pulsa / Kuota / Wifi', type: 'expense' },
  { id: 'cat-out-belanja', name: 'Belanja Harian', type: 'expense' },
  { id: 'cat-out-tagihan', name: 'Tagihan / Listrik', type: 'expense' },
  { id: 'cat-out-hibur', name: 'Hiburan / Nongkrong', type: 'expense' },
  { id: 'cat-out-sehat', name: 'Kesehatan / Obat', type: 'expense' },
  { id: 'cat-out-didik', name: 'Sekolah / Pendidikan', type: 'expense' },
  { id: 'cat-out-kdr', name: 'Servis Kendaraan', type: 'expense' },
  { id: 'cat-out-cicil', name: 'Cicilan / Utang', type: 'expense' },
  { id: 'cat-out-lain', name: 'Lainnya', type: 'expense' }
];

async function seedDefaultsIfNeeded() {
  const existingCats = await dbGetAll('categories');
  if (existingCats.length === 0) {
    for (const c of DEFAULT_CATEGORIES) {
      await dbPut('categories', c);
    }
  } else {
    // Sinkronkan nama/kategori sehari-hari baru tanpa menghapus data transaksi
    for (const c of DEFAULT_CATEGORIES) {
      await dbPut('categories', c);
    }
  }
  const existingAccounts = await dbGetAll('accounts');
  if (existingAccounts.length === 0) {
    await dbPut('accounts', { id: 'acc-tunai', name: 'Tunai', type: 'cash', balance: 0, note: 'Dompet harian', createdAt: new Date().toISOString() });
    await dbPut('accounts', { id: 'acc-bank', name: 'Rekening Bank', type: 'bank', balance: 0, note: 'Rekening utama', createdAt: new Date().toISOString() });
    await dbPut('accounts', { id: 'acc-ewallet', name: 'E-Wallet', type: 'ewallet', balance: 0, note: 'GoPay / DANA / OVO', createdAt: new Date().toISOString() });
    await dbPut('accounts', { id: 'acc-tabungan', name: 'Tabungan', type: 'savings', balance: 0, note: 'Dana simpanan', createdAt: new Date().toISOString() });
  }
}

window.IAN_DB = {
  openDB,
  dbGet,
  dbGetAll,
  dbPut,
  dbDelete,
  dbClear,
  exportAllData,
  importAllData,
  seedDefaultsIfNeeded,
  DB_VERSION
};
