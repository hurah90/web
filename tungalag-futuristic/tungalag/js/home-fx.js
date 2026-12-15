/* Нүүр хуудасны эффект ба студи: томруулдаг шил, TDS заагч, шилэн хоолой,
   бүтээгдэхүүний 3D/зургийн панел, жагсаалтын зураг.
   script.js-ийн логикт хүрэхгүй. Сагсанд нэмэх нь script.js-ийн одоо байгаа товчийг дарна. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const $ = id => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= Томруулдаг шил ================= */
  const stage = $('heroStage'), clear = $('clearLayer'), clearIn = $('clearIn'), lens = $('lens');
  if (stage && clear && clearIn && lens) {
    let live = false, lx = 0, ly = 0;
    const draw = () => {
      const R = lens.offsetWidth / 2;
      clear.style.clipPath = `circle(${R}px at ${lx}px ${ly}px)`;
      clearIn.style.transformOrigin = `${lx}px ${ly}px`;
      lens.style.left = `${lx - R}px`; lens.style.top = `${ly - R}px`;
    };
    const rest = () => { lx = stage.clientWidth * 0.68; ly = stage.clientHeight * 0.45; };
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      lx = e.clientX - r.left; ly = e.clientY - r.top; live = true; draw();
    });
    const off = () => { live = false; };
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(t => stage.addEventListener(t, off));
    rest(); draw();
    window.addEventListener('resize', () => { if (!live) { rest(); draw(); } });
    if (!reduce) {
      const t0 = performance.now();
      const tick = now => {
        if (!live) {
          const w = stage.clientWidth, h = stage.clientHeight, t = (now - t0) / 1000;
          lx = w * 0.6 + w * 0.24 * Math.sin(t * 0.45);
          ly = h * 0.48 + h * 0.2 * Math.sin(t * 0.8);
          draw();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* ================= TDS заагч (хуудас тунгалагшина) ================= */
  const how = $('how'), tds = $('tds'), bar = $('tdsBar'), meter = document.querySelector('.meter'), home = $('home');
  if (how && home) {
    const update = () => {
      const y = window.scrollY;
      const start = home.offsetHeight * 0.4;
      const end = how.getBoundingClientRect().bottom + y - window.innerHeight * 0.35;
      const p = clamp((y - start) / Math.max(1, end - start));
      const e = p * p * (3 - 2 * p);
      const v = Math.round(380 - 368 * e);
      root.style.setProperty('--clean', e.toFixed(3));
      if (tds) tds.textContent = v;
      if (bar) bar.style.transform = `scaleX(${(v / 380).toFixed(3)})`;
      if (meter) meter.classList.toggle('clean', e > 0.5);
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ================= Шилэн хоолой дүүрнэ ================= */
  if (how) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { how.classList.add('in'); io.disconnect(); } }, { threshold: 0.25 });
      io.observe(how);
    } else how.classList.add('in');
  }

  /* ================= Студи: 3D + зураг ================= */
  // Backend-ээс бараа ирэх хүртэл харуулах нөөц мэдээлэл (script.js-ийн жишээ өгөгдөлтэй ижил)
  const fmtP = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '₮';
  const FALLBACK = {
    ro5: { type: 'Угаалтуурын доор', name: 'Тунгалаг RO-5', price: fmtP(890000), desc: 'Гэр бүлд зориулсан үндсэн загвар. Угаалтуурын доор суулгаж, тусдаа цоргоор ундны ус гаргана.', specs: ['5 шат, урвуу осмос', 'Хоногт 190 литр', '12 литрийн нөөц сав'] },
    ro7: { type: 'Угаалтуурын доор', name: 'Тунгалаг RO-7 Минерал', price: fmtP(1290000), desc: 'RO-5 дээр эрдэсжүүлэгч болон хэт ягаан туяаны (UV) ариутгалын шат нэмсэн.', specs: ['7 шат, эрдэсжүүлэгч, UV', 'Хоногт 300 литр', '12 литрийн нөөц сав'] },
    t4: { type: 'Ширээний', name: 'Тунгалаг Ширээ T-4', price: fmtP(690000), desc: 'Шугамд холбох шаардлагагүй. Дээд савандаа ус хийгээд залгуурт залгахад л болно.', specs: ['4 шат, урвуу осмос', '5 литрийн сав', 'Түрээсийн байранд тохиромжтой'] },
    jug: { type: 'Шүүлтүүртэй сав', name: 'Шүүлтүүртэй сав 3.5 л', price: fmtP(59000), desc: 'Хлор, үнэр, амтыг сайжруулах хамгийн хялбар шийдэл. Шохойжилт, хүнд металлыг бүрэн шүүхгүй.', specs: ['Нүүрсэн картридж', '1 картридж 150 литр орчим', 'Хөргөгчинд багтана'] },
    kit: { type: 'Сэлбэг', name: 'Солих шүүлтүүрийн багц', price: fmtP(85000), desc: 'RO-5, RO-7 загварын эхний гурван шатны картридж. 6 сар тутам солино.', specs: ['PP, GAC, CTO гурван ширхэг', 'Бүх RO загварт тохирно'] },
  };
  const live = {};   // script.js-ийн жагсаалтаас (backend) уншсан мэдээлэл
  const txt = (el, s) => { const n = el.querySelector(s); return n ? n.textContent.trim() : ''; };
  const harvest = () => {
    document.querySelectorAll('#grid .prod').forEach(p => {
      const b = p.querySelector('.add'); if (!b) return;
      live[b.dataset.id] = { type: txt(p, '.ptype'), name: txt(p, 'h3'), desc: txt(p, '.pdesc'), price: txt(p, '.price'), specs: [...p.querySelectorAll('.specs li')].map(li => li.textContent.trim()) };
    });
  };
  const dataOf = id => live[id] || FALLBACK[id] || { type: '', name: id, desc: '', price: '', specs: [] };

  const pTabs = $('pTabs'), pInfo = $('pInfo'), thumbs = $('pThumbs'), canvas = $('v3d'), photo = $('vPhoto');
  const btn3d = $('m3d'), btnPh = $('mPhoto'), vId = $('vId'), vMode = $('vMode'), vHint = $('vHint');
  let cur = 'ro5', mode = '3d', viewer = null, gl = true, photos = [], shot = 0, token = 0;

  const probe = src => new Promise(res => { const i = new Image(); i.onload = () => res(src); i.onerror = () => res(null); i.src = src; });

  function setMode(m) {
    if (m === '3d' && !gl) m = 'photo';
    mode = m;
    btn3d.setAttribute('aria-pressed', String(m === '3d'));
    btnPh.setAttribute('aria-pressed', String(m === 'photo'));
    canvas.hidden = m !== '3d'; photo.hidden = m !== 'photo';
    vMode.textContent = m === '3d' ? '3D' : 'Зураг';
    if (m === '3d') { vHint.textContent = 'Чирж эргүүл'; if (viewer) { viewer.resize(); viewer.show(cur); } }
    else showShot(shot);
    paintThumbs();
  }
  function showShot(i) {
    if (!photos.length) { vHint.textContent = ''; return; }
    shot = (i + photos.length) % photos.length;
    photo.src = photos[shot]; photo.alt = dataOf(cur).name + ', зураг ' + (shot + 1);
    vHint.textContent = `Зураг ${shot + 1} / ${photos.length}`;
  }
  function paintThumbs() {
    const t = [];
    if (gl) t.push(`<button type="button" class="t3d" data-t="3d" aria-pressed="${mode === '3d'}" aria-label="3D горим">3D</button>`);
    photos.forEach((src, i) => t.push(`<button type="button" data-t="${i}" aria-pressed="${mode === 'photo' && shot === i}" aria-label="Зураг ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`));
    thumbs.innerHTML = t.join('');
  }
  function paintInfo() {
    const d = dataOf(cur);
    pInfo.innerHTML = `
      <p class="pi-type">${esc(d.type)}</p>
      <h3 class="pi-name">${esc(d.name)}</h3>
      <p class="pi-price">${esc(d.price)}</p>
      <p class="pi-desc">${esc(d.desc)}</p>
      <ul class="pi-specs">${d.specs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <div class="pi-btns">
        <button type="button" class="btn btn-main" id="piAdd">Сагсанд нэмэх</button>
        <a class="btn btn-line" href="#order">Суурилуулалт захиалах</a>
      </div>`;
  }
  async function select(id, opts) {
    cur = id; const my = ++token;
    [...pTabs.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === id)));
    vId.textContent = (pTabs.querySelector(`[data-id="${id}"]`) || {}).textContent || id;
    paintInfo();
    if (viewer && mode === '3d') viewer.show(id);
    photos = []; paintThumbs();
    const found = await Promise.all([1, 2, 3, 4, 5, 6].map(n => probe(`images/products/${id}-${n}.jpg`)));
    if (my !== token) return;
    photos = found.filter(Boolean); shot = 0;
    if (mode === 'photo') showShot(0);
    paintThumbs();
    if (!photos.length && !gl) vHint.textContent = 'Зураг оруулаагүй байна';
  }

  if (pTabs && canvas && photo) {
    pTabs.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) select(b.dataset.id); });
    pTabs.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault();
      const tabs = [...pTabs.children], i = (tabs.findIndex(b => b.dataset.id === cur) + d + tabs.length) % tabs.length;
      tabs[i].focus(); select(tabs[i].dataset.id);
    });
    btn3d.addEventListener('click', () => setMode('3d'));
    btnPh.addEventListener('click', () => setMode('photo'));
    thumbs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t === '3d') setMode('3d');
      else { shot = +b.dataset.t; if (mode !== 'photo') setMode('photo'); else { showShot(shot); paintThumbs(); } }
    });
    photo.addEventListener('click', () => showShot(shot + 1));
    pInfo.addEventListener('click', e => {
      if (e.target.id !== 'piAdd') return;
      const self = e.target;
      const find = () => document.querySelector(`#grid .add[data-id="${cur}"]`);
      let add = find();
      if (!add) { const all = document.querySelector('.chip[data-f="all"]'); if (all) all.click(); add = find(); }
      if (add) { add.click(); self.textContent = 'Нэмэгдлээ'; self.disabled = true; setTimeout(() => { self.textContent = 'Сагсанд нэмэх'; self.disabled = false; }, 1200); }
    });

    // WebGL-ийг студи ойртоход л эхлүүлнэ
    const startGL = () => {
      if (viewer || !gl) return;
      try {
        if (!window.THREE || !window.Product3D) throw new Error('three.js алга');
        viewer = Product3D.create(canvas); viewer.show(cur);
      } catch (err) {
        gl = false; viewer = null; canvas.hidden = true;
        if (mode === '3d') setMode('photo'); else paintThumbs();
        btn3d.hidden = true;
      }
    };
    const vs = $('vStage');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { startGL(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(vs);
    } else startGL();

    paintInfo(); select('ro5');
  }

  /* ================= Жагсаалтын жинхэнэ зураг (SVG дүрсийн оронд) ================= */
  const grid = $('grid');
  const openStudio = id => {
    if (pTabs && pTabs.querySelector(`[data-id="${id}"]`)) {
      select(id); const s = $('studio'); if (s) s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  const decorate = () => {
    harvest();
    if (pInfo && !pInfo.querySelector('#piAdd')) paintInfo(); else if (pInfo) { paintInfo(); }
    grid.querySelectorAll('.prod').forEach(p => {
      const art = p.querySelector('.art'), add = p.querySelector('.add');
      if (!art || !add || art.dataset.ph) return;
      art.dataset.ph = '1'; const id = add.dataset.id, orig = art.innerHTML;
      art.setAttribute('role', 'button'); art.tabIndex = 0; art.setAttribute('aria-label', txt(p, 'h3') + ': студид үзэх');
      const img = new Image(); img.alt = '';
      img.onload = () => { art.innerHTML = ''; art.appendChild(img); };
      img.onerror = () => { art.innerHTML = orig; };
      img.src = `images/products/${id}-2.jpg`;
      art.addEventListener('click', () => openStudio(id));
      art.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStudio(id); } });
    });
  };
  if (grid) {
    new MutationObserver(decorate).observe(grid, { childList: true });
    decorate();
  }
})();
