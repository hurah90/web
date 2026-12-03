// Frontend. Зөвхөн HTTP API-тай харьцана: backend Node эсвэл PHP байх нь хамаагүй.
//   GET  api/photos?q=&place=&sort=&page=&per=
//   POST api/photos/{id}/like
const $ = (sel) => document.querySelector(sel);
const els = {
  form: $('#filters'), q: $('#q'), place: $('#place'), sort: $('#sort'),
  status: $('#status'), grid: $('#grid'), pager: $('#pager'),
  prev: $('#prev'), next: $('#next'), info: $('#page-info'),
};
const state = { page: 1, per: 6 };

async function api(path, options) {
  const res = await fetch(path, { headers: { Accept: 'application/json' }, ...options });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
  return data;
}

function card(photo) {
  const li = document.createElement('li');
  li.className = 'card';
  const img = document.createElement('img');
  img.src = photo.src;
  img.alt = photo.title;
  img.width = 600;
  img.height = 400;
  const body = document.createElement('div');
  body.className = 'card__body';
  const h = document.createElement('h2');
  h.textContent = photo.title;
  const meta = document.createElement('p');
  meta.className = 'card__meta';
  meta.textContent = `${photo.place}, ${photo.date}`;
  const tags = document.createElement('p');
  tags.className = 'card__meta';
  tags.textContent = (photo.tags ?? []).map((t) => `#${t}`).join(' ');
  const like = document.createElement('button');
  like.type = 'button';
  like.className = 'like';
  like.dataset.id = String(photo.id);
  like.textContent = `♥ ${photo.likes}`;
  like.setAttribute('aria-label', `${photo.title}: like, ${photo.likes}`);
  body.append(h, meta, tags, like);
  li.append(img, body);
  return li;
}

function fillPlaces(places) {
  const selected = els.place.value;
  const all = new Option('Бүгд', '');
  els.place.replaceChildren(all, ...places.map((p) => new Option(p, p)));
  els.place.value = places.includes(selected) ? selected : '';
}

async function load() {
  const params = new URLSearchParams({
    q: els.q.value, place: els.place.value, sort: els.sort.value, page: state.page, per: state.per,
  });
  try {
    const data = await api(`api/photos?${params}`);
    state.page = data.page;
    fillPlaces(data.places);
    els.grid.replaceChildren(...data.items.map(card));
    els.status.textContent = data.total ? `${data.total} зураг олдлоо.` : 'Тохирох зураг алга.';
    els.pager.hidden = data.pages <= 1;
    els.info.textContent = `${data.page} / ${data.pages}`;
    els.prev.disabled = !data.has_prev;
    els.next.disabled = !data.has_next;
  } catch (err) {
    els.status.textContent = `API-тай холбогдож чадсангүй (${err.message}). PHP сервер ажиллаж байгаа эсэхийг шалгана уу: lab14 хавтсанд php -S localhost:8000 router.php`;
  }
}

let timer;
els.q.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(() => { state.page = 1; load(); }, 250);
});
els.place.addEventListener('change', () => { state.page = 1; load(); });
els.sort.addEventListener('change', () => { state.page = 1; load(); });
els.form.addEventListener('submit', (e) => e.preventDefault());
els.prev.addEventListener('click', () => { state.page--; load(); });
els.next.addEventListener('click', () => { state.page++; load(); });

els.grid.addEventListener('click', async (event) => {
  const btn = event.target.closest('button.like');
  if (!btn) return;
  btn.disabled = true;
  try {
    const { likes } = await api(`api/photos/${btn.dataset.id}/like`, { method: 'POST' });
    btn.textContent = `♥ ${likes}`;
    btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/\d+$/, String(likes)));
  } catch (err) {
    els.status.textContent = `Like хийж чадсангүй: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.focus();
  }
});

load();
