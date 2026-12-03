import { PHOTOS } from './data.js';
import { FeaturedAlbum } from './album.js';
import { searchPhotos, filterByPlace, sortPhotos } from './photoTools.js';
import { validateDate } from './validateDate.js';

// ============ БЭЛЭН: makeCard, renderCards-ийг өөрчлөхгүй ============
export function makeCard(photo, { featured = false } = {}) {
  const li = document.createElement('li');
  li.className = featured ? 'card card--featured' : 'card';

  const img = document.createElement('img');
  img.src = photo.src ?? 'img/photo-1.svg';
  img.alt = photo.title;
  img.width = 600;
  img.height = 400;
  img.loading = 'lazy';

  const body = document.createElement('div');
  body.className = 'card__body';

  const title = document.createElement('h3');
  title.textContent = photo.title;

  const meta = document.createElement('p');
  meta.className = 'card__meta';
  meta.textContent = `${photo.place}, ${photo.date}`;

  const tags = document.createElement('p');
  tags.className = 'card__tags';
  tags.textContent = (photo.tags ?? []).map((t) => '#' + t).join(' ');

  const like = document.createElement('button');
  like.type = 'button';
  like.className = 'like';
  like.dataset.id = String(photo.id);
  like.setAttribute('aria-label', `${photo.title}: like дарах, одоо ${photo.likes}`);
  like.textContent = `♥ ${photo.likes}`;

  body.append(title, meta, tags, like);
  if (featured) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = 'Онцлох';
    li.append(badge);
  }
  li.append(img, body);
  return li;
}

export function renderCards(container, photos, { isFeatured = () => false } = {}) {
  container.replaceChildren(...photos.map((p) => makeCard(p, { featured: isFeatured(p.id) })));
}
// ======================== БЭЛЭН дуусав ========================

const $ = (sel) => document.querySelector(sel);
const els = {
  q: $('#q'),
  place: $('#place'),
  sort: $('#sort'),
  reset: $('#reset'),
  stats: $('#stats'),
  grid: $('#grid'),
  empty: $('#empty'),
  featured: $('#featured'),
  form: $('#add-form'),
  status: $('#add-status'),
};

// toJSON / Album.from-оор хөтөч дээр хадгална
const STORAGE_KEY = 'lab10-album';
const loadAlbum = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return FeaturedAlbum.from(raw);
  } catch (err) {
    console.warn('Хадгалсан цомгийг уншиж чадсангүй:', err);
  }
  return new FeaturedAlbum(PHOTOS);
};
const saveAlbum = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(album)); } catch { /* хадгалах боломжгүй */ }
};

let album = loadAlbum();

// Хайлт, газар, эрэмбийн утгаар одоо харагдах жагсаалт
export function currentList() {
  const [key, dir] = els.sort.value.split(':');
  const found = searchPhotos(album.photos, els.q.value);
  return sortPhotos(filterByPlace(found, els.place.value), key, dir);
}

function fillPlaces() {
  const selected = els.place.value;
  const places = [...new Set(album.photos.map((p) => p.place))].toSorted((a, b) => a.localeCompare(b, 'mn'));
  const options = places.map((place) => {
    const opt = document.createElement('option');
    opt.value = place;
    opt.textContent = place;
    return opt;
  });
  const all = document.createElement('option');
  all.value = '';
  all.textContent = 'Бүгд';
  els.place.replaceChildren(all, ...options);
  els.place.value = places.includes(selected) ? selected : '';
}

function renderFeatured() {
  els.featured.replaceChildren(...album.featured.map((p) => {
    const li = document.createElement('li');
    li.textContent = `${p.title}, ${p.likes} like`;
    return li;
  }));
}

function render() {
  const list = currentList();
  renderCards(els.grid, list, { isFeatured: (id) => album.isFeatured(id) });
  els.empty.hidden = list.length > 0;
  const total = album.photos.reduce((sum, p) => sum + p.likes, 0);
  els.stats.textContent = `${list.length} / ${album.size} зураг харагдаж байна. Нийт ${total} like.`;
  renderFeatured();
}

// Like товч: event delegation. Render-ийн дараа фокусыг ижил товч руу буцаана.
els.grid.addEventListener('click', (event) => {
  const button = event.target.closest('button.like');
  if (!button) return;
  const id = Number(button.dataset.id);
  album.like(id);
  saveAlbum();
  render();
  els.grid.querySelector(`button.like[data-id="${id}"]`)?.focus();
});

// Шүүлтүүрийн listener-ууд
els.q.addEventListener('input', render);
els.place.addEventListener('change', render);
els.sort.addEventListener('change', render);

els.reset.addEventListener('click', () => {
  album = new FeaturedAlbum(PHOTOS);
  saveAlbum();
  els.q.value = '';
  fillPlaces();
  render();
  els.status.textContent = 'Цомог анхны байдалдаа орлоо.';
});

// ---------- Нэмэх form: Лаб 9-ийн validateName + шинэ validateDate ----------
const lab9Name = typeof globalThis.validateName === 'function'
  ? globalThis.validateName
  : (v) => (v.trim().length >= 2 ? '' : 'Дор хаяж 2 тэмдэгт оруулна уу.');

const rules = {
  title: (v) => lab9Name(v),
  place: (v) => lab9Name(v).replace(/^Нэр/, 'Газрын нэр'),
  date: (v) => validateDate(v),
};

function checkField(name) {
  const input = els.form.elements[name];
  const error = rules[name](input.value);
  document.getElementById(`${name}-error`).textContent = error;
  input.classList.toggle('is-invalid', error !== '');
  input.setAttribute('aria-invalid', String(error !== ''));
  return error === '';
}

Object.keys(rules).forEach((name) => {
  const input = els.form.elements[name];
  input.addEventListener('blur', () => { if (input.value) checkField(name); });
  input.addEventListener('input', () => { if (input.classList.contains('is-invalid')) checkField(name); });
});

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const invalid = Object.keys(rules).filter((name) => !checkField(name));
  if (invalid.length) {
    els.form.elements[invalid[0]].focus();
    return;
  }
  const { title, place, date } = Object.fromEntries(new FormData(els.form));
  const added = album.add({
    title: title.trim(),
    place: place.trim(),
    date,
    src: `img/photo-${(album.size % 6) + 1}.svg`,
  });
  saveAlbum();
  els.form.reset();
  Object.keys(rules).forEach((name) => {
    els.form.elements[name].classList.remove('is-invalid');
    els.form.elements[name].removeAttribute('aria-invalid');
  });
  fillPlaces();
  render();
  els.status.textContent = `«${added.title}» нэмэгдлээ (id ${added.id}).`;
});

fillPlaces();
render();
// Анхны render-ийн дараа харуулна (layout shift-ээс сэргийлнэ)
document.querySelector('.add').hidden = false;
