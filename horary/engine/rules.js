// Motor de reglas de astrología horaria (William Lilly). Puro: sin DOM ni red.
import { SIGNS, CL, PN, DOM, EXA, TRIP, TERMS, FACE_ORDER, QUAL, ORB, ASP_ANGLES, RANK, BENEFIC, MALEFIC } from './data.js';
import { norm, signed, houseOf } from './astro.js';

export const signOf = l => Math.floor(norm(l) / 30), degIn = l => norm(l) % 30;
export const fmt = l => { const d = degIn(l), g = Math.floor(d); return `${g}°${String(Math.floor((d - g) * 60)).padStart(2, '0')}' ${SIGNS[signOf(l)].n}`; };
export const fmtT = t => { const h = Math.round(Math.abs(t) * 24); return h < 48 ? `${h} h` : `${(Math.abs(t)).toFixed(1)} días`; };

export function dignity(p, lon, isDay) {
  const s = signOf(lon), d = degIn(lon), good = [], bad = [];
  if (DOM[s] === p) good.push('domicilio');
  if (EXA[p] && EXA[p][0] === s) good.push('exaltación');
  const tr = TRIP[SIGNS[s].el];
  if (tr[isDay ? 0 : 1] === p) good.push('triplicidad'); else if (tr[2] === p) good.push('triplicidad coop.');
  const termLord = TERMS[s].find(([, e]) => d < e)[0], faceLord = FACE_ORDER[Math.floor(norm(lon) / 10) % 7];
  if (termLord === p) good.push('términos');
  if (faceLord === p) good.push('cara');
  if (DOM[(s + 6) % 12] === p) bad.push('detrimento');
  if (EXA[p] && (EXA[p][0] + 6) % 12 === s) bad.push('caída');
  const w = { domicilio: 5, exaltación: 4, triplicidad: 3, 'triplicidad coop.': 2, términos: 2, cara: 1 };
  const peregrine = good.length === 0;
  const score = good.reduce((a, k) => a + w[k], 0) - (bad.includes('detrimento') ? 5 : 0) - (bad.includes('caída') ? 4 : 0) - (peregrine ? 5 : 0);
  return { good, bad, peregrine, score, termLord, faceLord };
}

const HSC = { 1: 5, 10: 5, 7: 4, 4: 4, 11: 4, 2: 3, 5: 3, 9: 2, 3: 1, 6: -5, 8: -5, 12: -5 };
const STAT = { Sa: .02, Ju: .03, Ma: .05, Me: .1, Ve: .1 };
export function planetState(chart, p) {
  const lon = chart.lon[p], sp = chart.speed[p] ?? 0, h = houseOf(lon, chart.cusp), dg = dignity(p, lon, chart.isDay);
  const dSun = Math.abs(signed(lon - chart.lon.Su));
  const sun = p === 'Su' ? null : dSun < 17 / 60 ? 'cazimi' : dSun < 8.5 ? 'combusto' : dSun < 17 ? 'bajo los rayos' : null;
  const retro = sp < 0, stat = STAT[p] !== undefined && Math.abs(sp) < STAT[p];
  const acc = (HSC[h.eff] ?? 0) + (p === 'Su' || p === 'Mo' ? 0 : retro ? -5 : 4) + (sun === 'cazimi' ? 5 : sun === 'combusto' ? -5 : 0);
  return { p, lon, sp, retro, stat, house: h.house, eff: h.eff, dg, sun, acc, total: dg.score + acc, txt: fmt(lon) };
}

export function analyze(chart, table, q, ctx = {}) {
  const fmtDate = ctx.fmtDate || (t => `t+${t.toFixed(2)}d`), qh = q.house, isDay = chart.isDay;
  const st = Object.fromEntries(CL.map(p => [p, planetState(chart, p)]));
  const ascS = signOf(chart.asc), L1 = DOM[ascS], Lq = DOM[signOf(chart.cusp[qh - 1])], L7 = DOM[signOf(chart.cusp[6])];
  const cons = [], add = (lvl, txt, ref) => cons.push({ lvl, txt, ref });
  let radical = null;                      // prueba de la hora (Lilly p.121): true/false/null si no hay hora

  // ---- Eventos de aspecto (perfecciones) desde la tabla ----
  const cache = {};
  const events = (a, b, tMax = 180) => {
    const k = a + b + tMax; if (cache[k]) return cache[k]; const ev = [];
    for (let i = 1; i < table.length; i++) {
      const r0 = table[i - 1], r1 = table[i]; if (r1.t > tMax + 1) break;
      for (const asp of [0, 60, 90, 120, 180, 240, 270, 300]) {
        const f0 = signed(r0.lon[a] - r0.lon[b] - asp), f1 = signed(r1.lon[a] - r1.lon[b] - asp);
        if (Math.abs(f0) < 45 && Math.abs(f1) < 45 && ((f0 < 0 && f1 >= 0) || (f0 > 0 && f1 <= 0)))
          ev.push({ a, b, t: r0.t + (r1.t - r0.t) * f0 / (f0 - f1), asp: ASP_ANGLES[asp], angle: asp });
      }
    }
    return cache[k] = ev.sort((x, y) => x.t - y.t);
  };
  const row0 = table.find(r => r.t >= -1e-9), maxT = (a, b) => (a === 'Mo' || b === 'Mo') ? 30 : 180;
  const sep0 = e => Math.abs(signed(row0.lon[e.a] - row0.lon[e.b] - e.angle));

  // ---- Luna: último aspecto, próximos, vacía de curso ----
  const m0 = signOf(row0.lon.Mo), tExit = table.find(r => r.t > 0 && signOf(r.lon.Mo) !== m0).t;
  const mEv = CL.filter(c => c !== 'Mo').flatMap(c => events('Mo', c, 30));
  const nextM = mEv.filter(e => e.t > 0).sort((x, y) => x.t - y.t), lastM = mEv.filter(e => e.t <= 0).sort((x, y) => y.t - x.t)[0];
  const inSign = nextM.filter(e => e.t < tExit), voc = inSign.length === 0;
  const moon = { sign: SIGNS[m0].n, exitT: tExit, last: lastM, next: nextM.slice(0, 3), inSign, voc, exitDate: fmtDate(tExit) };

  // ---- Consideraciones antes del juicio (Lilly, cap. XIX) ----
  const ad = degIn(chart.asc);
  if (ctx.hour) {
    const hr = ctx.hour.ruler, same = hr === L1 || SIGNS.some((s, i) => DOM[i] === hr && s.el === SIGNS[ascS].el) || (QUAL[hr] && QUAL[hr] === QUAL[L1]);
    radical = !!same;
    add(same ? 'ok' : 'bad', `Regente de la hora: ${PN[hr]}; regente del Ascendente: ${PN[L1]}. ${same ? 'Misma triplicidad/naturaleza: carta radical.' : 'No coinciden: carta posiblemente no radical.'}`, 'p.121');
  } else add('info', 'Regente de la hora no calculado (radicalidad sin verificar).', 'p.121');
  if (ad < 3) add('bad', `Ascendente en ${fmt(chart.asc)}: grados muy tempranos, no conviene arriesgar juicio.`, 'p.122');
  else if (ad >= 27) add('bad', `Ascendente en ${fmt(chart.asc)}: grados finales, no es seguro juzgar.`, 'p.122');
  else add('ok', `Ascendente en ${fmt(chart.asc)}: grado apto.`, 'p.122');
  const ml = row0.lon.Mo, viaC = norm(ml) >= 195 && norm(ml) < 225, late = degIn(ml) >= 27;
  if (viaC) add('bad', `Luna en la Vía Combusta (${fmt(ml)}).`, 'p.122');
  if (late) add('warn', `Luna en grados tardíos (${fmt(ml)})${[2, 7, 9].includes(signOf(ml)) ? ', signo señalado por Lilly (Géminis, Escorpio o Capricornio)' : ''}.`, 'p.122');
  if (!viaC && !late) add('ok', `Luna en ${fmt(ml)}: sin Vía Combusta ni grados tardíos.`, 'p.122');
  const soft = [1, 3, 8, 11].includes(m0);
  if (voc) add(soft ? 'warn' : 'bad', `Luna vacía de curso en ${moon.sign} (sale del signo ${moon.exitDate}).${soft ? ' Taurus/Cáncer/Sagitario/Piscis: "algo realiza".' : ' Los asuntos van con dificultad salvo significadores muy fuertes.'}`, 'p.112, p.122');
  else add('ok', `Luna no vacía: aplica a ${PN[inSign[0].b]} (${inSign[0].asp}) antes de salir de ${moon.sign}.`, 'p.112');
  if (st.Sa.eff === 1 || st.Sa.house === 1) add(st.Sa.retro ? 'bad' : 'warn', `Saturno en el Ascendente${st.Sa.retro ? ' y retrógrado' : ''}: el asunto rara vez llega a buen término.`, 'p.122');
  if (st.Sa.eff === 7) add('bad', 'Saturno en la casa 7: corrompe el juicio del astrólogo o anuncia desgracia tras desgracia.', 'p.123');
  if (st[L1].sun === 'combusto') add('bad', `El regente del Ascendente (${PN[L1]}) está combusto: la pregunta no prosperará.`, 'p.123');
  const d7 = st[L7].dg, termsInf = ['Sa', 'Ma'].includes(d7.termLord);
  if (d7.bad.includes('caída') || termsInf || st[L7].retro && qh !== 7) add('warn', `Regente de la 7 (${PN[L7]}) ${d7.bad.includes('caída') ? 'en caída' : termsInf ? 'en términos de infortunio' : 'retrógrado'}: Lilly advierte que el astrólogo apenas puede dar un juicio sólido.`, 'p.122-123');
  else add('ok', `Regente de la 7 (${PN[L7]}) sin impedimentos graves de Lilly.`, 'p.122');

  // ---- Significadores ----
  const sigs = { querente: [L1, 'Mo'], quesitado: [Lq] };
  const info = p => `${PN[p]} ${st[p].txt}, casa ${st[p].house}${st[p].eff !== st[p].house ? ` (actúa en ${st[p].eff})` : ''}${st[p].retro ? ', retrógrado' : ''}${st[p].sun ? ', ' + st[p].sun : ''}; ${st[p].dg.good.join('/') || 'peregrino'}${st[p].dg.bad.length ? ' (' + st[p].dg.bad.join('/') + ')' : ''}`;
  const reception = (a, b) => { const A = dignity(b, chart.lon[a], isDay), B = dignity(a, chart.lon[b], isDay), s = x => x.good.filter(g => g === 'domicilio' || g === 'exaltación');
    return { aInB: s(A), bInA: s(B), mutual: s(A).length > 0 && s(B).length > 0 }; };

  // ---- Perfección directa con banderas ----
  const flags = (a, b, ev) => {
    const fl = [], rows = table.filter(r => r.t >= 0 && r.t <= ev.t + 1e-9);
    for (const p of [a, b]) {
      const s0 = signOf(rows[0].lon[p]);
      if (rows.some(r => signOf(r.lon[p]) !== s0)) fl.push({ k: 'signo', w: 3, txt: `${PN[p]} cambia de signo antes de perfeccionar (según Lilly el aspecto se frustra)` });
      for (let i = 1; i < rows.length - 1; i++) if (signed(rows[i].lon[p] - rows[i - 1].lon[p]) * signed(rows[i + 1].lon[p] - rows[i].lon[p]) < 0) { fl.push({ k: 'estación', w: 3, txt: `${PN[p]} cambia de dirección antes de perfeccionar (refrenación/frustración)` }); break; }
    }
    const orb = (ORB[a] + ORB[b]) / 2, s0 = sep0(ev);
    if (s0 > orb) fl.push({ k: 'orbe', w: 2, txt: `Fuera de orbe (${s0.toFixed(1)}° > ${orb}°): aplicación débil` });
    for (const x of a === 'Mo' ? [b] : [a, b]) for (const c of CL) {
      if (c === a || c === b || RANK[c] >= RANK[x]) continue;
      const e = events(x, c, ev.t).find(e => e.t > 0 && e.t < ev.t - 1e-6);
      if (e) { fl.push({ k: 'prohibición', w: MALEFIC.includes(c) ? 2 : 1, txt: `${PN[c]} (${BENEFIC.includes(c) ? 'benéfico' : MALEFIC.includes(c) ? 'maléfico' : 'neutro'}) aspecta a ${PN[x]} antes (${e.asp}, ${fmtDate(e.t)}): prohibición posible` }); break; }
    }
    return fl;
  };
  const paths = [], pairs = [[L1, Lq], ['Mo', Lq]].filter(([a, b], i, arr) => a !== b && arr.findIndex(x => x[0] === a && x[1] === b) === i);
  for (const [a, b] of pairs) {
    const ev = events(a, b, maxT(a, b)).find(e => e.t > 0);
    if (!ev) { paths.push({ type: 'directa', a, b, none: true }); continue; }
    const fl = flags(a, b, ev), w = fl.reduce((s, f) => s + f.w, 0);
    paths.push({ type: 'directa', a, b, t: ev.t, date: fmtDate(ev.t), asp: ev.asp, flags: fl, w, rec: reception(a, b) });
  }
  // ---- Traslación y colección de luz ----
  const [S1, S2] = [L1, Lq], aux = [];
  if (S1 !== S2) for (const p of CL) {
    if (p === S1 || p === S2) continue;
    const sp = x => Math.abs(chart.speed[x] ?? 0), faster = sp(p) > Math.max(...[S1, S2].filter(x => x !== 'Mo').map(sp), 0);
    for (const [x, y] of [[S1, S2], [S2, S1]]) {
      const sepE = events(p, x, 30).filter(e => e.t <= 0 && e.t > -5).sort((u, v) => v.t - u.t)[0], appE = events(p, y, maxT(p, y)).find(e => e.t > 0);
      if (faster && sepE && appE && sep0(sepE) < (ORB[p] + ORB[x]) / 2 && sep0(appE) <= (ORB[p] + ORB[y]) / 2 && !flags(p, y, appE).some(f => f.k === 'signo' || f.k === 'estación'))
        aux.push({ type: 'traslación', via: p, t: appE.t, date: fmtDate(appE.t), txt: `${PN[p]} se separa de ${PN[x]} y aplica a ${PN[y]} (${appE.asp})`, w: 0 });
    }
    const slower = sp(p) < Math.min(...[S1, S2].filter(x => x !== 'Mo').map(sp), 99) && RANK[p] > RANK[S1] && RANK[p] > RANK[S2];
    const e1 = events(S1, p, maxT(S1, p)).find(e => e.t > 0), e2 = events(S2, p, maxT(S2, p)).find(e => e.t > 0);
    if (slower && e1 && e2 && sep0(e1) <= (ORB[S1] + ORB[p]) / 2 && sep0(e2) <= (ORB[S2] + ORB[p]) / 2 && !flags(S1, p, e1).some(f => f.w >= 3) && !flags(S2, p, e2).some(f => f.w >= 3))
      aux.push({ type: 'colección', via: p, t: Math.max(e1.t, e2.t), date: fmtDate(Math.max(e1.t, e2.t)), txt: `${PN[S1]} y ${PN[S2]} aplican a ${PN[p]}, planeta más pesado que ambos`, w: 0 });
  }
  const all = [...paths.filter(p => !p.none), ...aux].sort((x, y) => x.w - y.w || x.t - y.t), best = all[0];

  // ---- Veredicto ----
  const notes = [], bads = cons.filter(c => c.lvl === 'bad').length, warns = cons.filter(c => c.lvl === 'warn').length;
  let head, tone;
  if (!best) { head = 'NO: no hay perfección en el horizonte'; tone = 'no'; }
  else if (best.w === 0) { head = `SÍ: se perfecciona (${best.type === 'directa' ? PN[best.a] + ' ' + best.asp + ' ' + PN[best.b] : best.txt}) · ${best.date}`; tone = 'si'; }
  else if (best.w <= 2) { head = `SÍ, CON OBSTÁCULOS: ${PN[best.a]} ${best.asp} ${PN[best.b]} · ${best.date}`; tone = 'mixto'; }
  else { head = `DIFÍCIL: ${PN[best.a]} ${best.asp} ${PN[best.b]} · ${best.date}, pero obstruida (${[...new Set(best.flags.map(f => f.k))].join(', ')})`; tone = 'no'; }
  if (radical === false) { notes.unshift(`Lectura informativa, no veredicto: ${head}`); head = 'CARTA NO RADICAL · no apta para juicio (Lilly, p.121)'; tone = 'mixto'; }
  if (best && best.rec?.mutual) notes.push('Hay recepción mutua entre los significadores: facilita la perfección.');
  else if (best && best.rec && (best.rec.aInB.length || best.rec.bInA.length)) notes.push('Hay recepción de un solo lado.');
  else if (best && best.type === 'directa') notes.push('Sin recepción entre los significadores.');
  const weak = [L1, Lq].filter(p => st[p].dg.peregrine || st[p].dg.bad.length || st[p].retro);
  if (weak.length) notes.push('Significadores debilitados: ' + weak.map(p => PN[p]).join(', ') + '.');
  if (bads || warns > 1) notes.push('Las consideraciones previas obligan a tomar el juicio con reserva.');
  return { cons, st, L1, Lq, L7, q: qh, sigs, moon, paths, aux, best, verdict: { head, tone, notes }, info };
}

export function reportText(r, meta) {
  const L = [`JUICIO HORARIO · ${meta.title || ''}`, meta.when || '', meta.question ? `Pregunta: ${meta.question}` : '', '',
    `VEREDICTO: ${r.verdict.head}`, ...r.verdict.notes.map(n => '- ' + n), '', 'CONSIDERACIONES ANTES DEL JUICIO',
    ...r.cons.map(c => `[${c.lvl.toUpperCase()}] ${c.txt} (${c.ref})`), '', 'SIGNIFICADORES',
    `Consultante: ${r.info(r.L1)}`, ...(r.L1 === 'Mo' ? [] : [`Luna (co-significadora): ${r.info('Mo')}`]), `Asunto (casa ${r.q}): ${r.info(r.Lq)}`, '', 'PERFECCIÓN',
    ...r.paths.map(p => p.none ? `${PN[p.a]} → ${PN[p.b]}: sin aspecto en el horizonte` : `${PN[p.a]} → ${PN[p.b]}: ${p.asp} ${p.date}` + p.flags.map(f => '\n   ! ' + f.txt).join('')),
    ...r.aux.map(a => `${a.type}: ${a.txt} · ${a.date}`), '', 'LUNA',
    r.moon.last ? `Último aspecto: ${PN[r.moon.last.b]} (${r.moon.last.asp})` : 'Sin aspecto reciente',
    ...r.moon.next.map(e => `Próximo: ${PN[e.b]} ${e.asp} · ${fmtT(e.t)}${e.t > r.moon.exitT ? ' (ya en otro signo)' : ''}`)];
  return L.filter(x => x !== undefined).join('\n');
}
