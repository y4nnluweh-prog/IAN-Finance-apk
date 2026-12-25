/**
- IAN Finance — Cloudflare Worker Gemini API Proxy + Telegram Bot Multi-User Sync
- + KV Compatibility (IAN_TX_QUEUE & TX_QUEUE) + R2 MEDIA_BUCKET + Supabase Integration
 *
- Bindings & Konfigurasi di Cloudflare Dashboard:
- - KV Namespace : IAN_TX_QUEUE (ian-finance-apk-tx-queue) [kompatibel juga dengan TX_QUEUE]
- - R2 Bucket    : MEDIA_BUCKET (ian-finance-apk-media-r2)
- - Variable     : SUPABASE_URL = https://upjicnmialtsnptbwhyy.supabase.co
- - Variable     : SUPABASE_JWKS_URL = https://upjicnmialtsnptbwhyy.supabase.co/auth/v1/.well-known/jwks.json
- - Secret       : SUPABASE_PUBLISHABLE_KEY
- - Secret       : SUPABASE_SECRET_KEY
- - Secret       : GEMINI_API_KEY
- - Secret       : TELEGRAM_BOT_TOKEN
- - Env Var      : GEMINI_MODEL (default "gemini-3.5-flash-lite")
- - Env Var      : OWNER_CHAT_ID (default "7334836777")
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS }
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

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const model = (env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      const hasKey = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
      return jsonResponse({
        ok: true,
        service: 'IAN Finance Gemini Proxy',
        model,
        configured: hasKey,
        timestamp: new Date().toISOString()
      });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method tidak diizinkan. Gunakan GET atau POST.' }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ ok: false, error: 'GEMINI_API_KEY belum diset di Cloudflare Secrets.' }, 500);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Payload JSON tidak valid.' }, 400);
    }

    const message = (payload.message || '').toString().trim();
    const context = payload.context || null;
    const history = Array.isArray(payload.history) ? payload.history.slice(-8) : [];

    if (!message) {
      return jsonResponse({ ok: false, error: 'Pertanyaan tidak boleh kosong.' }, 400);
    }

    const defaultSystemPrompt = [
      'Kamu adalah asisten keuangan pribadi di dalam aplikasi IAN Finance.',
      'Gaya bicara: natural, cerdas, hangat, ringkas, dan praktis dalam Bahasa Indonesia.',
      'ATURAN ANTI-SLOP (WAJIB DIPATUHI):',
      '1. Gunakan angka persis dari DATA_AKTUAL. Dilarang mengarang saldo, transaksi, cicilan, atau nominal apa pun.',
      '2. Jika DATA_AKTUAL masih kosong (saldo 0 / belum ada transaksi), katakan jujur bahwa belum ada transaksi tercatat lalu beri 1-2 langkah praktis.',
      '3. Jangan gunakan label kaku seperti [Data Aktual], [Perkiraan/Simulasi], atau [Rekomendasi AI].',
      '4. Jangan beri basa-basi panjang, jangan menjamin keuntungan investasi, dan jangan gunakan format berlebihan.',
      '5. Jangan pernah meminta PIN, password, atau data sensitif pengguna.'
    ].join('\n');

    const customInstruction = typeof payload.systemInstruction === 'string'
      ? payload.systemInstruction.trim().slice(0, 3000)
      : '';
    const systemPrompt = customInstruction || defaultSystemPrompt;

    const contents = [];
    for (const h of history) {
      if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string') {
        contents.push({ role: h.role, parts: [{ text: h.text.slice(0, 2000) }] });
      }
    }

    const userText = context
      ? `DATA_AKTUAL (JSON ringkas, tanpa PIN):\n${JSON.stringify(context)}\n\nPERTANYAAN PENGGUNA:\n${message}`
      : message;

    contents.push({ role: 'user', parts: [{ text: userText }] });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1024
          }
        })
      });

      clearTimeout(timeoutId);
      const data = await upstream.json().catch(() => ({}));

      if (!upstream.ok) {
        const errMsg = data?.error?.message || `Gemini API error (HTTP ${upstream.status})`;
        return jsonResponse({ ok: false, error: errMsg, status: upstream.status }, upstream.status === 429 ? 429 : 502);
      }

      const reply = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

      if (!reply) {
        return jsonResponse({ ok: false, error: 'Respons Gemini kosong atau diblokir filter keamanan.' }, 502);
      }

      return jsonResponse({ ok: true, reply, model, timestamp: new Date().toISOString() });
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      return jsonResponse(
        { ok: false, error: isTimeout ? 'Koneksi ke Gemini AI timeout (lebih dari 25 detik).' : 'Gagal menghubungi Gemini API.' },
        isTimeout ? 504 : 502
      );
    }
  }
};
