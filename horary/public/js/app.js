import { searchPlace } from './geo.js';
import { PAY_LINK, PRICE_TEXT } from './config.js';
const HOUSES = [[7, 'Pareja, relación, conocer a alguien, socio, contrato'], [10, 'Trabajo, carrera, jefe, reputación'], [2, 'Dinero, ingresos, posesiones'], [3, 'Hermanos, vecinos, viajes cortos, comunicaciones'], [4, 'Casa, propiedad, padre, final del asunto'], [5, 'Hijos, romance, placer, especulación'], [6, 'Enfermedad, empleados, mascotas'], [8, 'Deudas ajenas, herencias, muerte'], [9, 'Viajes largos, estudios, visa, leyes'], [11, 'Amigos, esperanzas, apoyos'], [12, 'Secretos, enemigos ocultos, encierro'], [1, 'Asuntos del propio consultante']];
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let place = { name: 'Ciudad de Panamá', lat: 8.9936, lon: -79.5197, tz: 'America/Panama' }, lastText = '';
$('house').innerHTML = HOUSES.map(([h, t]) => `<option value="${h}">${t}</option>`).join('');
if (PAY_LINK) { $('paylink').href = PAY_LINK; $('price').textContent = PRICE_TEXT; $('pay').hidden = false; }
const info = () => $('placeinfo').textContent = `${place.name} · ${place.tz}`;
function now() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: place.tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  $('date').value = `${p.year}-${p.month}-${p.day}`; $('time').value = `${p.hour}:${p.minute}`;
}
info(); now(); $('now').onclick = now;
$('search').onclick = async () => {
  $('err').textContent = '';
  try {
    const r = await searchPlace($('place').value); if (!r.length) { $('err').textContent = 'Sin resultados para ese lugar.'; return; }
    $('results').innerHTML = r.map((x, i) => `<option value="${i}">${esc(x.name)}</option>`).join(''); $('results').hidden = false;
    $('results').onchange = () => { place = r[$('results').value]; info(); };
    place = r[0]; info();
  } catch (e) { $('err').textContent = e.message; }
};
const show = id => { for (const x of ['s-code', 's-guia', 'f', 'out']) if (x !== 'out') $(x).hidden = x !== id; };
let code = '';
$('verify').onclick = async () => {
  $('err1').textContent = ''; $('verify').disabled = true;
  try {
    const r = await fetch('/api/verificar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: $('code').value }) });
    if (!r.ok) throw new Error((await r.json()).error || 'No se pudo verificar.');
    code = $('code').value; show('s-guia'); window.scrollTo(0, 0);
  } catch (e) { $('err1').textContent = e.message; }
  $('verify').disabled = false;
};
$('ok').onclick = () => { show('f'); window.scrollTo(0, 0); };
$('f').onsubmit = async e => {
  e.preventDefault(); $('err').textContent = ''; $('go').disabled = true; $('go').textContent = 'Calculando… (puede tardar un poco)';
  try {
    const res = await fetch('/api/juicio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, lat: place.lat, lon: place.lon, tz: place.tz, placeName: place.name, date: $('date').value, time: $('time').value, house: +$('house').value, question: $('q').value }) });
    const out = await res.json(); if (!res.ok) { if (res.status === 401) { code = ''; show('s-code'); $('err1').textContent = out.error; } throw new Error(out.error || 'No se pudo calcular.'); }
    render(out); code = ''; $('f').hidden = true;
  } catch (er) { $('err').textContent = er.message; }
  $('go').disabled = false; $('go').textContent = 'Obtener juicio';
};
function render(r) {
  const miss = [...document.querySelectorAll('#checks input')].filter(c => !c.checked).length;
  $('out').hidden = false; lastText = r.text;
  $('verdict').className = r.verdict.tone;
  $('verdict').innerHTML = `<h2>${esc(r.verdict.head)}</h2><ul>${r.verdict.notes.map(n => `<li>${esc(n)}</li>`).join('')}${miss ? '<li>La pregunta no cumple todos los criterios de formulación: la carta puede no ser aplicable.</li>' : ''}</ul>`;
  $('panels').innerHTML = r.sections.map((s, i) => `<details${i < 3 ? ' open' : ''}><summary>${esc(s.title)}</summary><ul class="c">${s.items.map(x => `<li class="lvl-${x.lvl || 'info'}">${esc(x.txt)}${(x.sub || []).map(t => `<small class="sub">▲ ${esc(t)}</small>`).join('')}</li>`).join('')}</ul></details>`).join('');
  $('out').scrollIntoView({ behavior: 'smooth' });
}
$('dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lastText], { type: 'text/plain;charset=utf-8' })); a.download = 'juicio-horario.txt'; a.click(); };
