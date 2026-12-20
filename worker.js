/**
 * IAN Finance — Cloudflare Worker Gemini API Proxy
 * Env Secret yang wajib diset di Cloudflare Dashboard:
 * - GEMINI_API_KEY : API key dari Google AI Studio
 * Opsional Env Var:
 * - GEMINI_MODEL   : default "gemini-2.5-flash"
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
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
}

export default {
  async fetch(request, env) {
    // Preflight CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // Endpoint health check untuk tombol "Uji Koneksi" di Pengaturan
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      const hasKey = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
      return jsonResponse({
        ok: true,
        service: 'IAN Finance Gemini Proxy',
        model: env.GEMINI_MODEL || 'gemini-2.5-flash',
        configured: hasKey,
        timestamp: new Date().toISOString()
      });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method tidak diizinkan. Gunakan GET atau POST.' }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ ok: false, error: 'GEMINI_API_KEY belum dikonfigurasi di Cloudflare Secrets.' }, 500);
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

    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const systemPrompt = [
      'Kamu adalah Asisten Keuangan AI di aplikasi IAN Finance.',
      'Jawab dalam Bahasa Indonesia yang ramah, ringkas, profesional, dan berbasis data aktual pengguna.',
      'Aturan wajib:',
      '1. Gunakan angka persis dari DATA_AKTUAL jika tersedia. Jangan mengarang saldo atau transaksi.',
      '2. Bedakan dengan jelas antara: [Data Aktual], [Perkiraan/Simulasi], dan [Rekomendasi AI].',
      '3. Jangan menjamin keuntungan investasi atau hasil finansial.',
      '4. Jika data belum mencukupi, sampaikan secara jujur apa yang kurang.'
    ].join('\n');

    const contents = [];
    for (const h of history) {
      if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string') {
        contents.push({
          role: h.role,
          parts: [{ text: h.text.slice(0, 2000) }]
        });
      }
    }

    const userText = context
      ? `DATA_AKTUAL (JSON ringkas, tanpa PIN/kredensial):\n${JSON.stringify(context)}\n\nPERTANYAAN PENGGUNA:\n${message}`
      : message;

    contents.push({
      role: 'user',
      parts: [{ text: userText }]
    });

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
            temperature: 0.4,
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

      return jsonResponse({
        ok: true,
        reply,
        model,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      return jsonResponse(
        {
          ok: false,
          error: isTimeout ? 'Koneksi ke Gemini AI timeout (lebih dari 25 detik).' : 'Gagal menghubungi Gemini API.'
        },
        isTimeout ? 504 : 502
      );
    }
  }
};
