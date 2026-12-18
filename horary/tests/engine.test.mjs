import test from 'node:test';
import assert from 'node:assert/strict';
import { fake } from './fake-astronomy.mjs';
globalThis.Astronomy = fake;
const { houses, julianDay, localToUTC } = await import('../engine/astro.js');
const { dignity } = await import('../engine/rules.js');
const { computeJuicio, parseInput } = await import('../server/compute.js');

test('Ascendente y MC coinciden con iPhemeris (9 y 16 dic 2026, Panamá)', () => {
  for (const [dt, asc, mc] of [[[2026, 12, 9, 19, 28], 99.43, 6.95], [[2026, 12, 16, 19, 17], 103.10, 11.33]]) {
    const h = houses(julianDay(localToUTC(...dt, 'America/Panama')), 8.990667, -79.535);
    assert.ok(Math.abs(h.asc - asc) < 0.25, `Asc ${h.asc}`); assert.ok(Math.abs(h.mc - mc) < 0.25, `MC ${h.mc}`);
    assert.ok(Math.abs(h.cusp[0] - h.asc) < 1e-6 && Math.abs(h.cusp[9] - h.mc) < 1e-6);
  }
});
test('dignidades egipcias / Dorotheus', () => {
  const sa = dignity('Sa', 7.95, false);            // Saturno 7°57 Aries: caída, cooperante del fuego
  assert.ok(sa.bad.includes('caída') && sa.good.includes('triplicidad coop.') && !sa.peregrine);
  assert.equal(dignity('Su', 268.67, false).termLord, 'Ma');   // 28°40 Sagitario: términos de Marte
  assert.equal(dignity('Mo', 352.4, false).termLord, 'Ma');    // 22°25 Piscis: términos de Marte
});
test('compute: Luna→Saturno se frustra por cambio de signo y queda fuera de orbe', () => {
  const r = computeJuicio({ lat: 8.990667, lon: -79.535, tz: 'America/Panama', date: '2026-12-16', time: '19:17', house: 7, question: 'x' });
  assert.match(r.text, /VEREDICTO: DIFÍCIL/); assert.match(r.text, /cambia de signo/); assert.match(r.text, /fuera de orbe/i);
  assert.ok(r.sections.length === 5 && r.verdict.head);
});
test('validación de entrada', () => {
  assert.throws(() => parseInput({ lat: 99, lon: 0, tz: 'UTC', date: '2026-01-01', time: '10:00', house: 7 }), /Lugar/);
  assert.throws(() => parseInput({ lat: 8, lon: 0, tz: 'No/Existe', date: '2026-01-01', time: '10:00', house: 7 }), /Zona/);
  assert.throws(() => parseInput({ lat: 8, lon: 0, tz: 'UTC', date: '2026-13-01x', time: '10:00', house: 7 }), /Fecha/);
  assert.throws(() => parseInput({ lat: 8, lon: 0, tz: 'UTC', date: '2026-01-01', time: '10:00', house: 13 }), /Asunto/);
});
