// Calcula la carta y el juicio a partir de los datos del formulario (solo en el servidor).
import { createRequire } from 'node:module';
import { houses, julianDay, localToUTC, lonsAt, buildTable, speedsFrom, hourRuler, norm } from '../engine/astro.js';
import { analyze } from '../engine/rules.js';
import { HOUSE_TOPICS } from '../engine/data.js';
import { buildReport } from './report.js';

const bad = msg => Object.assign(new Error(msg), { status: 400 });
export function loadAstronomy() { if (!globalThis.Astronomy) globalThis.Astronomy = createRequire(import.meta.url)('astronomy-engine'); }

export function parseInput(b) {
  const lat = Number(b.lat), lon = Number(b.lon), house = Number(b.house);
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw bad('Lugar no válido.');
  try { new Intl.DateTimeFormat('en', { timeZone: String(b.tz) }); } catch { throw bad('Zona horaria no válida.'); }
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b.date || ''), t = /^(\d{2}):(\d{2})$/.exec(b.time || '');
  if (!d || !t || +d[1] < 1900 || +d[1] > 2100 || +t[1] > 23 || +t[2] > 59) throw bad('Fecha u hora no válidas.');
  if (!HOUSE_TOPICS.some(([h]) => h === house)) throw bad('Asunto no válido.');
  return { lat, lon, house, tz: String(b.tz), y: +d[1], m: +d[2], d: +d[3], h: +t[1], mi: +t[2],
    place: String(b.placeName || '').slice(0, 120), question: String(b.question || '').slice(0, 300) };
}

export function computeJuicio(body) {
  loadAstronomy();
  const i = parseInput(body), t0 = localToUTC(i.y, i.m, i.d, i.h, i.mi, i.tz), H = houses(julianDay(t0), i.lat, i.lon);
  const lon = lonsAt(t0), table = buildTable(t0), speed = speedsFrom(table), isDay = norm(lon.Su - H.asc) >= 180;
  const chart = { asc: H.asc, mc: H.mc, cusp: H.cusp, lon, speed, isDay };
  let hour = null; try { hour = hourRuler(t0, i.lat, i.lon, i.tz); } catch { /* sin radicalidad */ }
  const df = new Intl.DateTimeFormat('es', { timeZone: i.tz, dateStyle: 'medium', timeStyle: 'short' });
  const r = analyze(chart, table, { house: i.house }, { fmtDate: t => df.format(new Date(t0.getTime() + t * 864e5)), hour });
  return buildReport(r, { title: i.place, when: `${df.format(t0)} (${i.tz}) · ${isDay ? 'carta diurna' : 'carta nocturna'}`, question: i.question });
}
