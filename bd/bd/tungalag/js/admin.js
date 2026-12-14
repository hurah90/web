{
const $ = (s) => document.querySelector(s);
const API = location.port === '3000' ? '' : 'http://localhost:3000';
const STATUS = { new: 'Шинэ', confirmed: 'Баталгаажсан', installed: 'Суурилуулсан', cancelled: 'Цуцалсан' };
const money = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '₮';

const keyInput = $('#key');
const msg = $('#msg');
const rows = $('#rows');
const table = $('#tbl');
const stats = $('#stats');
const refresh = $('#refresh');

try { keyInput.value = sessionStorage.getItem('tungalag-admin') ?? ''; } catch { /* хадгалах боломжгүй */ }

async function api(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Admin-Key': keyInput.value, ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || Object.values(data.errors ?? {})[0] || `HTTP ${res.status}`);
  return data;
}

// textContent ашиглана: хэрэглэгчийн бичсэн нэр, тайлбарт HTML байсан ч ажиллахгүй
const cell = (text, cls) => {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  if (cls) td.className = cls;
  return td;
};

function render(orders) {
  rows.replaceChildren(...orders.map((o) => {
    const tr = document.createElement('tr');
    tr.className = o.status;
    const select = document.createElement('select');
    select.setAttribute('aria-label', `№${o.id}-ийн төлөв`);
    select.dataset.id = String(o.id);
    for (const [value, label] of Object.entries(STATUS)) select.add(new Option(label, value, false, value === o.status));
    const statusTd = document.createElement('td');
    statusTd.append(select);
    tr.append(
      cell(o.id, 'num'),
      cell(o.createdAt),
      cell(o.name),
      cell(o.phone),
      cell(o.district),
      cell(o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')),
      cell(money(o.total), 'num'),
      cell(o.installDate ?? 'Тохирно'),
      cell(o.note ?? ''),
      statusTd,
    );
    return tr;
  }));

  const active = orders.filter((o) => o.status !== 'cancelled');
  stats.replaceChildren(...[
    ['Нийт захиалга', orders.length],
    ['Шинэ', orders.filter((o) => o.status === 'new').length],
    ['Борлуулалт (цуцалснаас бусад)', money(active.reduce((s, o) => s + o.total, 0))],
  ].map(([label, value]) => {
    const span = document.createElement('span');
    span.append(`${label}: `);
    const b = document.createElement('b');
    b.textContent = String(value);
    span.append(b);
    return span;
  }));

  table.hidden = orders.length === 0;
  stats.hidden = false;
  if (orders.length === 0) msg.textContent = 'Одоогоор захиалга алга.';
}

async function load() {
  msg.textContent = '';
  try {
    render(await api('/api/orders'));
    try { sessionStorage.setItem('tungalag-admin', keyInput.value); } catch { /* */ }
    refresh.hidden = false;
  } catch (err) {
    table.hidden = true;
    stats.hidden = true;
    msg.textContent = err instanceof TypeError
      ? 'Сервертэй холбогдож чадсангүй. bd/tungalag-server дотор npm start ажиллуулна уу.'
      : err.message;
  }
}

$('#keyForm').addEventListener('submit', (e) => { e.preventDefault(); load(); });
refresh.addEventListener('click', load);

rows.addEventListener('change', async (e) => {
  const select = e.target.closest('select[data-id]');
  if (!select) return;
  select.disabled = true;
  try {
    await api(`/api/orders/${select.dataset.id}`, { method: 'PATCH', body: JSON.stringify({ status: select.value }) });
    select.closest('tr').className = select.value;
    msg.textContent = '';
  } catch (err) {
    msg.textContent = `Төлөв хадгалагдсангүй: ${err.message}`;
  } finally {
    select.disabled = false;
  }
});

if (keyInput.value) load();
}
