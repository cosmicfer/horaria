// Convierte el análisis en texto: secciones para la pantalla y .txt descargable.
import { PN, PG, CL } from '../engine/data.js';
import { reportText, fmtT } from '../engine/rules.js';
export function buildReport(r, meta) {
  const planets = CL.map(p => { const s = r.st[p];
    return `${PG[p]} ${PN[p]} ${s.txt}${s.retro ? ' ℞' : ''} · casa ${s.house}${s.eff !== s.house ? ' (actúa en ' + s.eff + ')' : ''} · ${s.dg.good.join(', ') || 'peregrino'}${s.dg.bad.length ? ' · ' + s.dg.bad.join(', ') : ''}${s.sun ? ' · ' + s.sun : ''} · puntos ${s.total}`; });
  const M = r.moon;
  const sections = [
    { title: 'Consideraciones antes del juicio', items: r.cons.map(c => ({ lvl: c.lvl, txt: `${c.txt} (${c.ref})` })) },
    { title: 'Significadores', items: [{ txt: 'Consultante: ' + r.info(r.L1) }, ...(r.L1 === 'Mo' ? [] : [{ txt: 'Luna (co-significadora): ' + r.info('Mo') }]), { txt: `Asunto (casa ${r.q}): ` + r.info(r.Lq) }] },
    { title: 'Perfección', items: [
      ...r.paths.map(p => p.none ? { txt: `${PN[p.a]} → ${PN[p.b]}: sin aspecto en el horizonte` } : { txt: `${PN[p.a]} → ${PN[p.b]}: ${p.asp} · ${p.date}`, sub: p.flags.map(f => f.txt) }),
      ...r.aux.map(a => ({ txt: `${a.type}: ${a.txt} · ${a.date}` }))] },
    { title: 'Luna', items: [{ txt: 'Último aspecto: ' + (M.last ? `${PN[M.last.b]} (${M.last.asp})` : '—') },
      ...M.next.map(e => ({ txt: `Próximo: ${PN[e.b]} ${e.asp} en ${fmtT(e.t)}${e.t > M.exitT ? ' (ya en otro signo)' : ''}` }))] },
    { title: 'Planetas y dignidades', items: planets.map(txt => ({ txt })) }
  ];
  return { verdict: r.verdict, sections, text: reportText(r, meta) + '\n\nPLANETAS\n' + planets.join('\n') };
}
