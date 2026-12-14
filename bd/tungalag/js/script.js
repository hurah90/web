{
/* ---------- Туслах функцууд ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fmt = n => num(n) + '₮';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Гар утасны цэс ---------- */
const burger = $('#burger'), nav = $('#nav');
const setNav = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); };
burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });

/* ---------- Шүүлтүүрийн 5 шат ---------- */
const stages = [
  { short:'Механик', name:'Механик шүүлтүүр (PP, 5 мкм)', months:6, water:'#ddc9a2',
    does:'Зэв, элс, шавар зэрэг 5 микроноос том хэсгийг барьж, дараагийн шатуудыг бөглөрөхөөс хамгаална.',
    pat:'repeating-linear-gradient(0deg,rgba(15,27,36,.16) 0 1px,transparent 1px 6px)' },
  { short:'Нүүрс', name:'Мөхлөгт идэвхжүүлсэн нүүрс (GAC)', months:6, water:'#cfd0ae',
    does:'Хлор, түүний үнэр, амт болон органик бодисыг шингээж авна.',
    pat:'radial-gradient(circle,rgba(15,27,36,.55) 0 1.6px,transparent 2px) 0 0/8px 8px,radial-gradient(circle,rgba(15,27,36,.4) 0 1.3px,transparent 1.7px) 4px 4px/8px 8px' },
  { short:'Блок', name:'Шахмал нүүрсэн блок (CTO)', months:6, water:'#b2d3cb',
    does:'Үлдсэн хлор болон нарийн хэсгүүдийг дахин шүүж, мембраныг гэмтэхээс хамгаална.',
    pat:'linear-gradient(90deg,transparent 40%,var(--water) 40% 60%,transparent 60%),linear-gradient(90deg,#5f6a71,#7a858c 50%,#5f6a71)' },
  { short:'Мембран', name:'Урвуу осмосын мембран (0.0001 мкм)', months:24, water:'#9fd6ea',
    does:'Шохойжилт үүсгэдэг эрдэс давс, хар тугалга, хүнцэл зэрэг хүнд металл, нитрат, бактерийн дийлэнхийг ялгана.',
    pat:'repeating-linear-gradient(135deg,rgba(255,255,255,.85) 0 1.5px,transparent 1.5px 6px)' },
  { short:'Амт', name:'Пост нүүрс (T33)', months:12, water:'#cdeef8',
    does:'Нөөц саванд байсан усны амт, үнэрийг эцэслэн сайжруулж, цоргонд гаргана.',
    pat:'radial-gradient(circle,rgba(15,27,36,.28) 0 1.2px,transparent 1.6px) 0 0/6px 6px' }
];

const pipe = $('#how'), info = $('#info');
pipe.querySelector('.end').insertAdjacentHTML('afterend', stages.map((s, i) =>
  `<button class="stage" type="button" data-i="${i}" aria-pressed="false" aria-label="${i + 1}-р шат: ${s.name}" style="--water:${s.water};--pat:${s.pat}">
     <span class="cap"><span class="media"></span></span>
     <span class="num">${i + 1}-р шат</span><span class="nm">${s.short}</span>
   </button>`).join(''));
const stageBtns = $$('.stage');

const pick = i => {
  const s = stages[i];
  stageBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  info.innerHTML = `<div><p class="step">${i + 1}-р шат, нийт ${stages.length}</p><h3>${s.name}</h3><p>${s.does}</p></div>
    <div class="when"><b>${s.months} сар</b><span>тутамд солино</span></div>`;
};
pipe.addEventListener('click', e => { const b = e.target.closest('.stage'); if (b) pick(+b.dataset.i); });
pipe.addEventListener('keydown', e => {
  const b = e.target.closest('.stage'); if (!b) return;
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
  e.preventDefault();
  const i = (+b.dataset.i + d + stages.length) % stages.length;
  pick(i); stageBtns[i].focus();
});
pick(0);

/* ---------- Бүтээгдэхүүн ---------- */
// Сервер ажиллахгүй үед (жишээ нь GitLab Pages дээр) харуулах нөөц өгөгдөл.
// Backend асаалттай бол loadProducts() үүнийг SQL Server-ээс ирсэн өгөгдлөөр солино.
const types = { sink:'Угаалтуурын доор', counter:'Ширээний', jug:'Шүүлтүүртэй сав', part:'Сэлбэг' };
let products = [
  { id:'ro5', type:'sink', name:'Тунгалаг RO-5', price:890000, yearly:260000,
    desc:'Гэр бүлд зориулсан үндсэн загвар. Угаалтуурын доор суулгаж, тусдаа цоргоор ундны ус гаргана.',
    specs:['5 шат, урвуу осмос','Хоногт 190 литр','12 литрийн нөөц сав'] },
  { id:'ro7', type:'sink', name:'Тунгалаг RO-7 Минерал', price:1290000, yearly:330000,
    desc:'RO-5 дээр эрдэсжүүлэгч болон хэт ягаан туяаны (UV) ариутгалын шат нэмсэн.',
    specs:['7 шат, эрдэсжүүлэгч, UV','Хоногт 300 литр','12 литрийн нөөц сав'] },
  { id:'t4', type:'counter', name:'Тунгалаг Ширээ T-4', price:690000, yearly:200000,
    desc:'Шугамд холбох шаардлагагүй. Дээд савандаа ус хийгээд залгуурт залгахад л болно.',
    specs:['4 шат, урвуу осмос','5 литрийн сав','Түрээсийн байранд тохиромжтой'] },
  { id:'jug', type:'jug', name:'Шүүлтүүртэй сав 3.5 л', price:59000, perL:150, cartP:8000,
    desc:'Хлор, үнэр, амтыг сайжруулах хамгийн хялбар шийдэл. Шохойжилт, хүнд металлыг бүрэн шүүхгүй.',
    specs:['Нүүрсэн картридж','1 картридж 150 литр орчим','Хөргөгчинд багтана'] },
  { id:'kit', type:'part', name:'Солих шүүлтүүрийн багц', price:85000, yearly:0,
    desc:'RO-5, RO-7 загварын эхний гурван шатны картридж. 6 сар тутам солино.',
    specs:['PP, GAC, CTO гурван ширхэг','Бүх RO загварт тохирно'] }
];
const byId = id => products.find(p => p.id === id);
const yearlyCost = (p, liters) => p.perL ? Math.ceil(liters / p.perL) * p.cartP : p.yearly;

/* ---------- Backend (bd/tungalag-server) ---------- */
// Хуудсыг Express сервер (npm start → http://localhost:3000) өгвөл ижил хаяг руу,
// Live Server (5500)-ээр нээсэн бол localhost:3000 руу хандана.
const API = location.port === '3000' ? '' : 'http://localhost:3000';
let apiOnline = false;

const art = {
  sink: `<svg viewBox="0 0 200 150" aria-hidden="true"><ellipse class="sh" cx="100" cy="138" rx="88" ry="7"/>${[18, 54, 90].map(x =>
    `<rect class="hs" x="${x}" y="44" width="30" height="90" rx="10"/><rect class="cp" x="${x - 2}" y="34" width="34" height="14" rx="4"/>`).join('')}
    <rect class="hs" x="132" y="54" width="50" height="80" rx="22"/><rect class="wt" x="139" y="88" width="36" height="40" rx="14"/><rect class="cp" x="150" y="46" width="14" height="12" rx="3"/></svg>`,
  counter: `<svg viewBox="0 0 200 150" aria-hidden="true"><ellipse class="sh" cx="100" cy="138" rx="66" ry="7"/>
    <rect class="hs" x="52" y="20" width="96" height="116" rx="16"/><rect class="cp" x="52" y="20" width="96" height="18" rx="9"/>
    <rect class="wt" x="64" y="52" width="28" height="60" rx="8" opacity=".85"/><rect class="scr" x="104" y="52" width="32" height="18" rx="4"/>
    <rect class="wt" x="108" y="57" width="14" height="8" rx="2"/><rect class="cp" x="112" y="88" width="16" height="22" rx="4"/></svg>`,
  jug: `<svg viewBox="0 0 200 150" aria-hidden="true"><ellipse class="sh" cx="96" cy="138" rx="56" ry="7"/>
    <path d="M128 50q30 4 26 34q-4 24 -28 26" fill="none" stroke="var(--line2)" stroke-width="8" stroke-linecap="round"/>
    <path class="hs" d="M60 30H134L128 130Q127 136 121 136H71Q65 136 64 130Z"/>
    <path class="wt" d="M63 76H131L128 129Q127 133 122 133H70Q66 133 65 129Z" opacity=".8"/>
    <rect class="hs" x="76" y="38" width="40" height="46" rx="8"/><rect class="cp" x="82" y="44" width="28" height="10" rx="3"/>
    <rect class="cp" x="56" y="24" width="82" height="10" rx="4"/></svg>`,
  part: `<svg viewBox="0 0 200 150" aria-hidden="true"><ellipse class="sh" cx="100" cy="138" rx="80" ry="7"/>
    <rect class="hs" x="34" y="34" width="36" height="100" rx="12"/><path class="ln" d="M40 52h24M40 62h24M40 72h24M40 82h24M40 92h24M40 102h24M40 112h24"/>
    <rect class="ch" x="82" y="34" width="36" height="100" rx="12"/>
    <rect class="hs" x="130" y="34" width="36" height="100" rx="12"/><rect class="ch" x="140" y="46" width="16" height="78" rx="6"/>
    ${[32, 80, 128].map(x => `<rect class="cp" x="${x}" y="28" width="40" height="11" rx="4"/>`).join('')}</svg>`
};

const chips = $('#chips'), grid = $('#grid');
let filter = 'all';
chips.innerHTML = [['all', 'Бүгд'], ...Object.entries(types)].map(([k, v]) =>
  `<button type="button" class="chip" data-f="${k}" aria-pressed="${k === filter}">${v}</button>`).join('');

// Харьцуулах хүснэгт (төхөөрөмжүүд). Өгөгдөл API-аас ирж болох тул esc() хийнэ.
function renderCompare() {
  const body = document.getElementById('compare');
  if (!body) return;
  body.innerHTML = products.filter(p => p.type !== 'part').map(p => `
    <tr>
      <th scope="row">${esc(p.name)}</th>
      <td>${esc(types[p.type] ?? '')}</td>
      <td>${(p.specs ?? []).map(esc).join(', ')}</td>
      <td class="num">${fmt(p.price)}</td>
      <td class="num">${p.perL ? `${fmt(p.cartP)} / ${num(p.perL)} л тутам` : `${fmt(p.yearly ?? 0)} / жил`}</td>
    </tr>`).join('');
}

const renderGrid = () => {
  const list = products.filter(p => filter === 'all' || p.type === filter);
  grid.innerHTML = list.length ? list.map(p => `
    <article class="prod">
      <div class="art">${art[p.type] ?? art.part}</div>
      <div class="pb">
        <p class="ptype">${esc(types[p.type] ?? '')}</p>
        <h3>${esc(p.name)}</h3>
        <p class="pdesc">${esc(p.desc)}</p>
        <ul class="specs">${(p.specs ?? []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
      <div class="pf"><span class="price">${fmt(p.price)}</span>
        <button type="button" class="btn btn-line btn-sm add" data-id="${esc(p.id)}">Сагсанд нэмэх</button></div>
    </article>`).join('') : '<p class="empty-grid">Энэ төрөлд бараа алга.</p>';
  renderCompare();
};
chips.addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  filter = c.dataset.f;
  $$('.chip').forEach(x => x.setAttribute('aria-pressed', String(x === c)));
  renderGrid();
});
renderGrid();

/* ---------- Сагс ---------- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem('tungalag-cart')) || {}; } catch (e) { cart = {}; }
const saveCart = () => { try { localStorage.setItem('tungalag-cart', JSON.stringify(cart)); } catch (e) {} };

const cartEl = $('#cart'), scrim = $('#scrim'), cartBtn = $('#cartBtn'), cartList = $('#cartList');
const cartIds = () => Object.keys(cart).filter(id => byId(id) && cart[id] > 0);

const renderCart = () => {
  const ids = cartIds();
  $('#cartCount').textContent = ids.reduce((a, id) => a + cart[id], 0);
  cartList.innerHTML = ids.length ? ids.map(id => {
    const p = byId(id);
    return `<li class="ci">
      <span class="n">${esc(p.name)}</span><span class="p">${fmt(p.price * cart[id])}</span>
      <div class="qty">
        <button type="button" data-id="${id}" data-q="-1" aria-label="${esc(p.name)}, нэгийг хасах">−</button>
        <span>${cart[id]}</span>
        <button type="button" data-id="${id}" data-q="1" aria-label="${esc(p.name)}, нэгийг нэмэх">+</button>
      </div>
      <button type="button" class="rm" data-rm="${id}">Устгах</button>
    </li>`;
  }).join('') : '<li class="empty">Сагс хоосон байна. Загвараа сонгоод «Сагсанд нэмэх» товчийг дарна уу.</li>';
  $('#cartTotal').textContent = fmt(ids.reduce((a, id) => a + byId(id).price * cart[id], 0));
  $('#cartOrder').hidden = !ids.length;
  saveCart();
};

let lastFocus = null;
const openCart = (open, restore = true) => {
  cartEl.classList.toggle('open', open);
  cartEl.inert = !open;
  cartEl.setAttribute('aria-hidden', String(!open));
  scrim.hidden = !open;
  document.body.classList.toggle('lock', open);
  cartBtn.setAttribute('aria-expanded', String(open));
  if (open) { lastFocus = document.activeElement; $('#cartClose').focus(); }
  else if (restore && lastFocus) lastFocus.focus();
};
cartEl.inert = true;
cartBtn.addEventListener('click', () => openCart(true));
$('#cartClose').addEventListener('click', () => openCart(false));
scrim.addEventListener('click', () => openCart(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && cartEl.classList.contains('open')) openCart(false); });

grid.addEventListener('click', e => {
  const b = e.target.closest('.add'); if (!b) return;
  cart[b.dataset.id] = (cart[b.dataset.id] || 0) + 1;
  renderCart();
  b.textContent = 'Нэмэгдлээ'; b.disabled = true;
  setTimeout(() => { b.textContent = 'Сагсанд нэмэх'; b.disabled = false; }, 1200);
  cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump');
});

cartList.addEventListener('click', e => {
  const q = e.target.closest('[data-q]'), r = e.target.closest('[data-rm]');
  if (q) {
    const id = q.dataset.id, step = q.dataset.q;
    cart[id] = Math.max(0, (cart[id] || 0) + Number(step));
    if (!cart[id]) delete cart[id];
    renderCart();
    (cartList.querySelector(`[data-id="${id}"][data-q="${step}"]`) || $('#cartClose')).focus();
  }
  if (r) { delete cart[r.dataset.rm]; renderCart(); $('#cartClose').focus(); }
});

$('#cartOrder').addEventListener('click', () => {
  const ids = cartIds();
  if (ids.length) {
    $('#oModel').value = ids[0];
    $('#oNote').value = 'Сагс: ' + ids.map(id => `${byId(id).name} (${cart[id]} ш)`).join(', ');
  }
  openCart(false, false);
  setTimeout(() => $('#oName').focus({ preventScroll: true }), 400);
});

/* ---------- Хэмнэлтийн тооцоолуур ---------- */
// Загвар сонгох хоёр select-ийг (тооцоолуур, захиалга) бараагаар дүүргэнэ
const option = p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`;
function fillModelSelects() {
  const c = $('#cModel'), o = $('#oModel');
  const keepC = c.value, keepO = o.value;
  c.innerHTML = products.filter(p => p.type !== 'part').map(option).join('');
  o.innerHTML = '<option value="">Сонгох</option>' + products.map(option).join('');
  if (byId(keepC)) c.value = keepC;
  if (byId(keepO)) o.value = keepO;
}
fillModelSelects();

const calc = () => {
  const ppl = +$('#ppl').value;
  const lpp = Math.max(0, +$('#lpp').value || 0) + ($('#cook').checked ? 1.5 : 0);
  const p19 = Math.max(0, +$('#p19').value || 0);
  const m = byId($('#cModel').value);
  if (!m) return;
  $('#pplOut').textContent = ppl + ' хүн';

  const liters = ppl * lpp * 365;
  const bottles = liters / 19;
  const bottled = bottles * p19;
  const filt = yearlyCost(m, liters);
  const saving = bottled - filt;

  $('#cSave').textContent = fmt(Math.max(0, saving));
  $('#cPay').textContent = saving > 0
    ? `Төхөөрөмжийн үнэ ойролцоогоор ${Math.max(1, Math.ceil(m.price / (saving / 12)))} сард нөхөгдөнө.`
    : 'Энэ хэрэглээнд савласан ус хямд гарч байна. Ам бүл, литрээ шалгаарай.';
  const max = Math.max(bottled, filt, 1);
  $('#bBottle').style.width = (bottled / max * 100) + '%';
  $('#bFilter').style.width = (filt / max * 100) + '%';
  $('#vBottle').textContent = fmt(bottled);
  $('#vFilter').textContent = fmt(filt);
  $('#cLit').textContent = `Жилд ${num(liters)} литр буюу ${num(bottles)} ширхэг 19 литрийн сав. Цахилгаан, суурилуулалтын зардлыг оруулаагүй ойролцоо тооцоо.`;
};
const calcForm = $('#calcForm');
calcForm.addEventListener('input', calc);
calcForm.addEventListener('change', calc);
calcForm.addEventListener('submit', e => e.preventDefault());
calc();

/* ---------- Захиалгын форм ---------- */
const pad = n => String(n).padStart(2, '0');
const tm = new Date(); tm.setDate(tm.getDate() + 1);
const minDate = `${tm.getFullYear()}-${pad(tm.getMonth() + 1)}-${pad(tm.getDate())}`;
$('#oDate').min = minDate;

const rules = {
  oName:  v => v.trim().length >= 2 || 'Нэрээ бичнэ үү.',
  oPhone: v => /^\d{8}$/.test(v.replace(/[\s-]/g, '')) || '8 оронтой утасны дугаар оруулна уу.',
  oDist:  v => !!v || 'Дүүргээ сонгоно уу.',
  oModel: v => !!v || 'Загвараа сонгоно уу.',
  oDate:  v => !v || v >= minDate || 'Маргаашаас хойших өдөр сонгоно уу.'
};
const check = id => {
  const el = $('#' + id), r = rules[id](el.value), ok = r === true;
  el.setAttribute('aria-invalid', String(!ok));
  $('#e-' + id).textContent = ok ? '' : r;
  return ok;
};
const orderForm = $('#orderForm'), done = $('#done');
Object.keys(rules).forEach(id => $('#' + id).addEventListener('blur', () => { if ($('#' + id).value) check(id); }));
orderForm.addEventListener('input', e => { if (rules[e.target.id] && e.target.getAttribute('aria-invalid') === 'true') check(e.target.id); });
orderForm.addEventListener('change', e => { if (rules[e.target.id] && e.target.getAttribute('aria-invalid') === 'true') check(e.target.id); });

const submitBtn = orderForm.querySelector('button[type="submit"]');
const formMsg = $('#formMsg');
// Серверийн алдааны түлхүүр → формын талбар
const fieldOf = { name: 'oName', phone: 'oPhone', district: 'oDist', installDate: 'oDate' };

orderForm.addEventListener('submit', async e => {
  e.preventDefault();
  formMsg.textContent = '';
  const bad = Object.keys(rules).filter(id => !check(id));
  if (bad.length) { $('#' + bad[0]).focus(); return; }

  // Сагсан дахь бараа + сонгосон загвар (сагсанд байхгүй бол 1 ширхэгээр нэмнэ)
  const items = cartIds().map(id => ({ id, qty: cart[id] }));
  const model = $('#oModel').value;
  if (!items.some(i => i.id === model)) items.push({ id: model, qty: 1 });

  const payload = {
    name: $('#oName').value.trim(),
    phone: $('#oPhone').value,
    district: $('#oDist').value,
    installDate: $('#oDate').value,
    note: $('#oNote').value.trim(),
    items, // үнэ илгээхгүй: серверт өгөгдлийн сангаас авна
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Илгээж байна…';
  try {
    const res = await fetch(API + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 422 && data.errors) {
      // Серверийн шалгалтын алдааг тухайн талбар дээр нь харуулна
      let first = null;
      for (const [key, msg] of Object.entries(data.errors)) {
        const id = fieldOf[key];
        if (id) {
          $('#' + id).setAttribute('aria-invalid', 'true');
          $('#e-' + id).textContent = msg;
          first ??= id;
        } else {
          formMsg.textContent = msg;
        }
      }
      if (first) $('#' + first).focus();
      return;
    }
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    showDone(data, payload);
    cart = {};
    renderCart();
  } catch (err) {
    formMsg.textContent = err instanceof TypeError
      ? 'Сервертэй холбогдож чадсангүй. Backend асаалттай эсэхийг шалгана уу (bd/tungalag-server дотор npm start).'
      : `Захиалга бүртгэгдсэнгүй: ${err.message}`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Захиалга бүртгэх';
  }
});

function showDone(order, payload) {
  const optText = id => { const s = $('#' + id); return s.options[s.selectedIndex]?.text ?? ''; };
  $('#doneTitle').textContent = `Захиалга №${order.orderId} бүртгэгдлээ`;
  const rows = [
    ['Нэр', payload.name],
    ['Утас', payload.phone],
    ['Дүүрэг', optText('oDist')],
    ['Бараа', order.items.map(i => `${i.name} × ${i.qty}`).join(', ')],
    ['Нийт дүн', fmt(order.total)],
    ['Өдөр', payload.installDate || 'Мастер тантай тохирно'],
    ['Тайлбар', payload.note || 'Байхгүй'],
  ];
  $('#doneList').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  orderForm.hidden = true;
  done.hidden = false;
  done.focus();
}
$('#again').addEventListener('click', () => {
  orderForm.reset();
  $$('#orderForm [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  $$('#orderForm .err').forEach(x => { x.textContent = ''; });
  formMsg.textContent = '';
  done.hidden = true; orderForm.hidden = false; $('#oName').focus();
});

// Бараа SQL Server-ээс: амжилттай бол нөөц өгөгдлийг солиод дахин зурна
async function loadProducts() {
  try {
    const res = await fetch(API + '/api/products');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('бараа алга');
    products = data;
    apiOnline = true;
    fillModelSelects();
    renderGrid();
    renderCart();
    calc();
  } catch {
    apiOnline = false;
  }
  $('#apiNote').textContent = apiOnline
    ? 'Бараа, үнийг SQL Server-ээс ачааллаа.'
    : 'Сервер холбогдоогүй тул жишээ өгөгдөл харуулж байна.';
}

$('#yr').textContent = new Date().getFullYear();
renderCart();
loadProducts();
}
