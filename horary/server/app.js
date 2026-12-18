// Servidor HTTP sin dependencias: estáticos de /public + API de juicio y de códigos.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { makeCode, checkCode, usedStore } from './codes.js';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const CSP = "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self' https://geocoding-api.open-meteo.com; base-uri 'none'; frame-ancestors 'none'";

export function createApp({ secret, adminKey, dataDir, publicDir, compute, now = () => Date.now() }) {
  const used = usedStore(dataDir), fails = new Map();
  const ip = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const limited = req => { const f = fails.get(ip(req)); return f && f.reset > now() && f.n >= 10; };
  const fail = req => { const k = ip(req), f = fails.get(k); fails.set(k, f && f.reset > now() ? { n: f.n + 1, reset: f.reset } : { n: 1, reset: now() + 15 * 60000 }); };
  const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
  const body = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 20000) { no(Object.assign(new Error('Solicitud demasiado grande.'), { status: 413 })); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { no(Object.assign(new Error('JSON no válido.'), { status: 400 })); } }); });
  const sameKey = k => { const a = Buffer.from(String(k || '')), b = Buffer.from(adminKey || ''); return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b); };

  return async (req, res) => {
    res.setHeader('content-security-policy', CSP); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer');
    const url = new URL(req.url, 'http://x');
    try {
      if (req.method === 'GET' && url.pathname === '/healthz') return send(res, 200, { ok: true });
      if (req.method === 'POST' && url.pathname === '/api/juicio') {
        if (limited(req)) return send(res, 429, { error: 'Demasiados intentos. Espera unos minutos.' });
        const b = await body(req), c = checkCode(secret, b.code, now());
        if (!c.ok || used.has(c.id)) { fail(req); return send(res, 401, { error: 'Código no válido, ya usado o vencido.' }); }
        const out = compute(b);              // si falla, el código NO se gasta
        used.add(c.id);
        return send(res, 200, out);
      }
      if (req.method === 'POST' && url.pathname === '/api/verificar') {   // valida el código sin gastarlo
        if (limited(req)) return send(res, 429, { error: 'Demasiados intentos. Espera unos minutos.' });
        const c = checkCode(secret, (await body(req)).code, now());
        if (!c.ok || used.has(c.id)) { fail(req); return send(res, 401, { error: 'Código no válido, ya usado o vencido.' }); }
        return send(res, 200, { ok: true });
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/codes') {
        if (limited(req)) return send(res, 429, { error: 'Demasiados intentos.' });
        if (!sameKey(req.headers['x-admin-key'])) { fail(req); return send(res, 401, { error: 'Clave incorrecta.' }); }
        const b = await body(req), n = Math.min(100, Math.max(1, parseInt(b.n) || 1)), days = Math.min(365, Math.max(1, parseInt(b.days) || 30));
        return send(res, 200, { days, codes: Array.from({ length: n }, () => makeCode(secret, days, now())) });
      }
      if (req.method !== 'GET') return send(res, 405, { error: 'Método no permitido.' });
      let p = decodeURIComponent(url.pathname); if (p === '/') p = '/index.html';
      const file = path.join(publicDir, p);
      if (!file.startsWith(publicDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, { error: 'No encontrado.' });
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': p.endsWith('.html') ? 'no-store' : 'public, max-age=300' });
      fs.createReadStream(file).pipe(res);
    } catch (e) { send(res, e.status || 500, { error: e.status ? e.message : 'Error interno al calcular. Tu código no se gastó.' }); if (!e.status) console.error(e); }
  };
}
