// Matemática astronómica. Planetas: astronomy-engine (global `Astronomy`, cargado por CDN en index.html).
import { BODY, CL } from './data.js';
const D = Math.PI / 180, R = 180 / Math.PI;
export const norm = x => ((x % 360) + 360) % 360;
export const signed = x => { x = norm(x); return x > 180 ? x - 360 : x; };
export const julianDay = date => date.getTime() / 86400000 + 2440587.5;
const T = jd => (jd - 2451545) / 36525;
export const gmst = jd => norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T(jd) ** 2 - T(jd) ** 3 / 38710000);
export const obliquity = jd => 23.439291111 - 0.0130041667 * T(jd) - 1.64e-7 * T(jd) ** 2;

// Zona IANA + fecha/hora local -> Date UTC (resuelve horario histórico).
export function localToUTC(y, m, d, h, mi, tz) {
  const off = t => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000;
  };
  const g = Date.UTC(y, m - 1, d, h, mi);
  return new Date(g - off(g - off(g)));
}

// Ascendente, MC y 12 cúspides Regiomontanus. lat/lon en grados (este +).
export function houses(jd, lat, lon) {
  const eps = obliquity(jd) * D, th = norm(gmst(jd) + lon) * D, ph = lat * D;
  const mc = norm(Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(eps)) * R);
  const asc = norm(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(eps) + Math.tan(ph) * Math.sin(eps))) * R);
  const N = [-Math.sin(ph), 0, Math.cos(ph)];
  const cusp = Array(12);
  for (const [h, psi] of [[10, 0], [11, 30], [12, 60], [1, 90], [2, 120], [3, 150]]) {
    const P = [Math.cos(psi * D), Math.sin(psi * D), 0];
    const n = [N[1] * P[2] - N[2] * P[1], N[2] * P[0] - N[0] * P[2], N[0] * P[1] - N[1] * P[0]];
    const A = n[0] * Math.cos(th) - n[1] * Math.sin(th);
    const B = (n[0] * Math.sin(th) + n[1] * Math.cos(th)) * Math.cos(eps) + n[2] * Math.sin(eps);
    let lam = Math.atan2(-A, B);
    const x = Math.cos(lam) * Math.cos(th) + Math.sin(lam) * Math.cos(eps) * Math.sin(th);
    const y = -Math.cos(lam) * Math.sin(th) + Math.sin(lam) * Math.cos(eps) * Math.cos(th);
    if (x * P[0] + y * P[1] < 0) lam += Math.PI;
    cusp[h - 1] = norm(lam * R); cusp[(h + 5) % 12] = norm(lam * R + 180);
  }
  return { asc, mc, cusp };
}

// Casa de una longitud; `eff` aplica la regla de Lilly (a ≤5° de la cúspide siguiente actúa como de esa casa).
export function houseOf(lon, cusp) {
  for (let i = 0; i < 12; i++) {
    const a = cusp[i], b = cusp[(i + 1) % 12];
    if (norm(lon - a) < norm(b - a)) { const next = (i + 1) % 12, d = norm(b - lon); return { house: i + 1, eff: d <= 5 ? next + 1 : i + 1, toNext: d }; }
  }
}

export const meanNode = jd => norm(125.04452 - 1934.136261 * T(jd));

// Longitudes eclípticas tropicales (de la fecha) con astronomy-engine.
export function lonsAt(date) {
  const A = globalThis.Astronomy, jd = julianDay(date), out = {};
  for (const k in BODY) out[k] = norm(A.Ecliptic(A.GeoVector(A.Body[BODY[k]], date, true)).elon);
  out.NN = meanNode(jd);
  return out;
}

// Tabla de efemérides futura/pasada (días relativos a t0) para perfecciones, vacío de curso, etc.
export function buildTable(t0, lonsFn = lonsAt) {
  const ts = [];
  for (let t = -5; t < 5; t += 1 / 24) ts.push(+t.toFixed(5));
  for (let t = 5; t < 45; t += 0.25) ts.push(t);
  for (let t = 45; t <= 180; t += 1) ts.push(t);
  return ts.map(t => ({ t, lon: lonsFn(new Date(t0.getTime() + t * 86400000)) }));
}
export const speedsFrom = table => {
  const a = table.find(r => r.t >= -0.5 - 1e-9), b = table.find(r => r.t >= 0.5 - 1e-9), s = {};
  for (const k in a.lon) s[k] = signed(b.lon[k] - a.lon[k]) / (b.t - a.t);
  return s;
};

// Regente de la hora planetaria (horas desiguales: día = orto→ocaso, noche = ocaso→orto).
export function hourRuler(date, lat, lon, tz) {
  const A = globalThis.Astronomy, obs = new A.Observer(lat, lon, 0), seq = ['Sa', 'Ju', 'Ma', 'Su', 'Ve', 'Me', 'Mo'];
  const dr = { Sun: 'Su', Mon: 'Mo', Tue: 'Ma', Wed: 'Me', Thu: 'Ju', Fri: 'Ve', Sat: 'Sa' };
  const rise = d => A.SearchRiseSet(A.Body.Sun, obs, +1, d, 2).date, set = d => A.SearchRiseSet(A.Body.Sun, obs, -1, d, 2).date;
  let sunrise = rise(new Date(date.getTime() - 30 * 3600000)), next = rise(new Date(sunrise.getTime() + 60000));
  while (next <= date) { sunrise = next; next = rise(new Date(sunrise.getTime() + 60000)); }
  const sunset = set(sunrise), day = date < sunset, len = (day ? sunset - sunrise : next - sunset) / 12;
  const n = Math.min(11, Math.floor((date - (day ? sunrise : sunset)) / len)) + (day ? 0 : 12);
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(sunrise);
  return { ruler: seq[(seq.indexOf(dr[wd]) + n) % 7], n: n + 1, day };
}
