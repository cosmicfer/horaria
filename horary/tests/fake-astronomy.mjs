// Astronomy falso (modelo lineal) solo para probar el cableado sin red. Posiciones de la carta del 16 dic 2026 19:17 (Panamá).
import { norm } from '../engine/astro.js';
const dm = (g, m) => g + m / 60, T0 = Date.UTC(2026, 11, 17, 0, 17, 13);
const base = { Sun: 240 + dm(25, 3), Moon: 330 + dm(22, 25), Mercury: 240 + dm(16, 20), Venus: 210 + dm(9, 31), Mars: 150 + dm(7, 1), Jupiter: 120 + dm(26, 59), Saturn: dm(7, 57), Uranus: 60 + dm(2, 49), Neptune: dm(1, 37), Pluto: 300 + dm(3, 56) };
const sp = { Sun: 1, Moon: 12.2, Mercury: 1.3, Venus: .8, Mars: .3, Jupiter: -.02, Saturn: .01, Uranus: -.02, Neptune: .01, Pluto: .01 };
export const T0_DATE = new Date(T0);
export const fake = {
  Body: Object.fromEntries(Object.keys(base).map(k => [k, k])),
  GeoVector: (b, d) => ({ b, d }),
  Ecliptic: v => ({ elon: norm(base[v.b] + sp[v.b] * (new Date(v.d).getTime() - T0) / 864e5) }),
  Observer: class { constructor(a, b, c) { } },
  SearchRiseSet: (body, obs, dir, start) => { const d = new Date(start), h = dir > 0 ? [11, 30] : [22, 40]; let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h[0], h[1]); if (t <= d.getTime()) t += 864e5; return { date: new Date(t) }; }
};
