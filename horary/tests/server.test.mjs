import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { makeCode, checkCode } from '../server/codes.js';
const SECRET = 'secreto-de-prueba-1234567', KEY = 'clave-admin-1234', pub = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
let calls = 0, boom = false, clock = Date.now();
const compute = () => { calls++; if (boom) { boom = false; throw new Error('fallo'); } return { verdict: { head: 'OK', tone: 'si', notes: [] }, sections: [], text: 't' }; };
const server = http.createServer(createApp({ secret: SECRET, adminKey: KEY, dataDir: null, publicDir: pub, compute, now: () => clock }));
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
const post = (p, b, h = {}) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
test.after(() => server.close());

test('códigos: firma, formato y vencimiento', () => {
  const c = makeCode(SECRET, 5); assert.ok(checkCode(SECRET, c).ok);
  assert.ok(checkCode(SECRET, ' ' + c.toLowerCase() + ' ').ok);   // tolera minúsculas y espacios
  assert.equal(checkCode('otro-secreto-1234567', c).reason, 'firma');
  assert.equal(checkCode(SECRET, 'HOR-1').reason, 'formato');
  assert.equal(checkCode(SECRET, makeCode(SECRET, -1)).reason, 'vencido');
});
test('admin: exige clave y genera códigos válidos', async () => {
  assert.equal((await post('/api/admin/codes', { n: 2 })).status, 401);
  const r = await post('/api/admin/codes', { n: 3, days: 7 }, { 'x-admin-key': KEY }), j = await r.json();
  assert.equal(r.status, 200); assert.equal(j.codes.length, 3); assert.ok(j.codes.every(c => checkCode(SECRET, c, clock).ok));
});
test('juicio: un código sirve una sola vez; un fallo no lo gasta', async () => {
  const code = makeCode(SECRET, 3, clock);
  boom = true; assert.equal((await post('/api/juicio', { code })).status, 500);
  assert.equal((await post('/api/juicio', { code })).status, 200);
  assert.equal((await post('/api/juicio', { code })).status, 401);
  assert.equal((await post('/api/juicio', { code: makeCode(SECRET, -1, clock) })).status, 401);
  assert.equal((await post('/api/juicio', { code: 'HOR-AAAAAA-BBB-CCCCCC' })).status, 401);
});
test('verificar: acepta un código válido sin gastarlo', async () => {
  const code = makeCode(SECRET, 3, clock);
  assert.equal((await post('/api/verificar', { code })).status, 200);
  assert.equal((await post('/api/verificar', { code })).status, 200);
  assert.equal((await post('/api/juicio', { code })).status, 200);
  assert.equal((await post('/api/verificar', { code })).status, 401);
});
test('estáticos: solo /public; el motor no se expone', async () => {
  assert.equal((await fetch(base + '/')).status, 200);
  assert.match(await (await fetch(base + '/')).text(), /Astrología horaria/);
  for (const p of ['/engine/rules.js', '/server/app.js', '/..%2Fengine%2Frules.js', '/package.json', '/%2e%2e/engine/rules.js']) assert.equal((await fetch(base + p)).status, 404, p);
  assert.equal((await fetch(base + '/admin.html')).status, 200);
});
test('límite de intentos fallidos', async () => {
  let last; for (let i = 0; i < 12; i++) last = (await post('/api/juicio', { code: 'mal' })).status;
  assert.equal(last, 429);
  clock += 16 * 60000; assert.equal((await post('/api/juicio', { code: 'mal' })).status, 401);
});
