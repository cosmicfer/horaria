// Códigos de acceso de un solo uso: HOR-<id>-<vence>-<firma>. La firma (HMAC) se verifica sin base de datos.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const B = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', DAY = 864e5;
const enc = (n, len) => { let s = ''; for (let i = 0; i < len; i++) { s = B[n % 32] + s; n = Math.floor(n / 32); } return s; };
const dec = s => [...s].reduce((a, c) => a * 32 + B.indexOf(c), 0);
const sign = (secret, id, exp) => [...crypto.createHmac('sha256', secret).update(id + exp).digest().subarray(0, 6)].map(b => B[b % 32]).join('');

export function makeCode(secret, days = 30, now = Date.now()) {
  const id = [...crypto.randomBytes(6)].map(b => B[b % 32]).join(''), exp = enc(Math.floor(now / DAY) + days, 3);
  return `HOR-${id}-${exp}-${sign(secret, id, exp)}`;
}
export const normalize = c => { const s = String(c || '').toUpperCase().replace(/\s/g, ''); return s.startsWith('HOR-') ? 'HOR-' + s.slice(4).replace(/O/g, '0').replace(/[IL]/g, '1') : s; };
export function checkCode(secret, code, now = Date.now()) {
  const m = /^HOR-([0-9A-Z]{6})-([0-9A-Z]{3})-([0-9A-Z]{6})$/.exec(normalize(code));
  if (!m) return { ok: false, reason: 'formato' };
  const [, id, exp, sig] = m, good = sign(secret, id, exp);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return { ok: false, reason: 'firma' };
  if (dec(exp) < Math.floor(now / DAY)) return { ok: false, reason: 'vencido' };
  return { ok: true, id };
}
// Registro de códigos gastados: en memoria y, si se puede, en disco (data/used.txt).
export function usedStore(dir) {
  const file = dir ? path.join(dir, 'used.txt') : null, set = new Set();
  try { if (file) fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).forEach(x => set.add(x)); } catch { /* primer arranque */ }
  return { has: id => set.has(id), add(id) { set.add(id); try { if (file) { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(file, id + '\n'); } } catch { /* disco no disponible */ } } };
}
