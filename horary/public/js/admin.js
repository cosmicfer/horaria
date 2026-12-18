const $ = id => document.getElementById(id);
$('go').onclick = async () => {
  $('err').textContent = ''; $('out').value = '';
  try {
    const r = await fetch('/api/admin/codes', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-key': $('key').value }, body: JSON.stringify({ n: $('n').value, days: $('days').value }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error);
    $('out').value = j.codes.join('\n'); $('out').select();
  } catch (e) { $('err').textContent = e.message; }
};
