const PBKDF2_ITERATIONS = 100000;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000; // 30 detik cooldown setelah 5x salah
const IS_DEMO_MODE = new URLSearchParams(window.location.search).get('demo') === '1';

function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return arr;
}

async function derivePinHash(pin, saltHex) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(pin)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

async function isPinInitialized() {
  if (IS_DEMO_MODE) return true;
  const hashRec = await window.IAN_DB.dbGet('meta', 'pin_hash');
  const saltRec = await window.IAN_DB.dbGet('meta', 'pin_salt');
  return Boolean(hashRec?.value && saltRec?.value);
}

async function setPin(newPin) {
  if (IS_DEMO_MODE) {
    throw new Error('Tidak dapat mengubah PIN dalam Mode Demo (Read-only).');
  }
  if (!/^\d{6}$/.test(String(newPin))) {
    throw new Error('PIN harus terdiri dari tepat 6 digit angka.');
  }
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePinHash(newPin, saltHex);

  await window.IAN_DB.dbPut('meta', { key: 'pin_salt', value: saltHex });
  await window.IAN_DB.dbPut('meta', { key: 'pin_hash', value: hashHex });
  await window.IAN_DB.dbPut('meta', { key: 'pin_attempts', value: 0 });
  await window.IAN_DB.dbPut('meta', { key: 'pin_lock_until', value: 0 });
  return true;
}

async function verifyPin(inputPin) {
  if (IS_DEMO_MODE) {
    return { ok: true, demo: true };
  }
  const lockRec = await window.IAN_DB.dbGet('meta', 'pin_lock_until');
  const now = Date.now();
  if (lockRec?.value && now < lockRec.value) {
    const remainingSec = Math.ceil((lockRec.value - now) / 1000);
    return { ok: false, locked: true, remainingSec, error: `Terlalu banyak percobaan. Tunggu ${remainingSec} detik.` };
  }

  const hashRec = await window.IAN_DB.dbGet('meta', 'pin_hash');
  const saltRec = await window.IAN_DB.dbGet('meta', 'pin_salt');
  if (!hashRec?.value || !saltRec?.value) {
    return { ok: false, error: 'PIN belum diatur. Silakan buat PIN baru.' };
  }

  const computed = await derivePinHash(inputPin, saltRec.value);
  if (computed === hashRec.value) {
    await window.IAN_DB.dbPut('meta', { key: 'pin_attempts', value: 0 });
    await window.IAN_DB.dbPut('meta', { key: 'pin_lock_until', value: 0 });
    return { ok: true };
  }

  const attRec = await window.IAN_DB.dbGet('meta', 'pin_attempts');
  const attempts = (attRec?.value || 0) + 1;
  if (attempts >= MAX_ATTEMPTS) {
    await window.IAN_DB.dbPut('meta', { key: 'pin_attempts', value: 0 });
    await window.IAN_DB.dbPut('meta', { key: 'pin_lock_until', value: now + LOCKOUT_MS });
    return { ok: false, locked: true, remainingSec: Math.ceil(LOCKOUT_MS / 1000), error: 'PIN salah 5x. Dikunci selama 30 detik.' };
  }

  await window.IAN_DB.dbPut('meta', { key: 'pin_attempts', value: attempts });
  return { ok: false, locked: false, remainingAttempts: MAX_ATTEMPTS - attempts, error: `PIN salah. Sisa percobaan: ${MAX_ATTEMPTS - attempts}.` };
}

window.IAN_SEC = {
  isDemoMode: IS_DEMO_MODE,
  isPinInitialized,
  setPin,
  verifyPin
};
