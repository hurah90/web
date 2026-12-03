import { PHOTOS, TABS } from './data.js';
import { createCounter, toggleInSet } from './like.js';
import { filterByTab, initTabs } from './tabs.js';
import { createLightbox } from './lightbox.js';
import { debounce, renderEcho, searchList } from './echo.js';

const $ = (sel) => document.querySelector(sel);
const grid = $('#grid');
const panel = $('#panel');
const empty = $('#empty');
const echo = $('#echo');
const search = $('#search');

// Зураг бүрт closure тоолуур
const counters = new Map(PHOTOS.map((p) => [p.id, createCounter(p.likes)]));
let liked = new Set();
let tab = 'all';
let query = '';

const visible = () => searchList(filterByTab(PHOTOS, tab), query);

function makeCard(photo, index) {
  const li = document.createElement('li');
  li.className = 'card';

  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'card__open';
  open.dataset.index = String(index);
  open.setAttribute('aria-label', `${photo.title}: томоор харах`);
  const img = document.createElement('img');
  img.src = photo.src;
  img.alt = '';
  img.width = 600;
  img.height = 400;
  open.append(img);

  const body = document.createElement('div');
  body.className = 'card__body';
  const h = document.createElement('h2');
  h.textContent = photo.title;
  const place = document.createElement('p');
  place.className = 'card__meta';
  place.textContent = photo.place;

  const isLiked = liked.has(photo.id);
  const count = counters.get(photo.id).value;
  const like = document.createElement('button');
  like.type = 'button';
  like.className = 'like';
  like.dataset.id = String(photo.id);
  like.setAttribute('aria-pressed', String(isLiked));
  like.setAttribute('aria-label', `${photo.title}: like, ${count}`);
  like.textContent = `${isLiked ? '♥' : '♡'} ${count}`;

  body.append(h, place, like);
  li.append(open, body);
  return li;
}

// focusSelector: render-ийн дараа фокус буцаах элемент
function render(focusSelector) {
  const list = visible();
  grid.replaceChildren(...list.map(makeCard));
  empty.hidden = list.length > 0;
  renderEcho(echo, query, list.length);
  if (focusSelector) grid.querySelector(focusSelector)?.focus();
}

const lightbox = createLightbox($('#lightbox'));

grid.addEventListener('click', (event) => {
  const likeBtn = event.target.closest('button.like');
  if (likeBtn) {
    const id = Number(likeBtn.dataset.id);
    const counter = counters.get(id);
    if (liked.has(id)) counter.dec();
    else counter.inc();
    liked = toggleInSet(liked, id);
    render(`button.like[data-id="${id}"]`);
    return;
  }
  const openBtn = event.target.closest('button.card__open');
  if (openBtn) lightbox.open(visible(), Number(openBtn.dataset.index), openBtn);
});

initTabs($('#tablist'), panel, TABS, {
  onChange(id) {
    tab = id;
    render();
  },
});

// Хайлт: 250 мс debounce
search.addEventListener('input', debounce(() => {
  query = search.value;
  render();
}, 250));

// Анхны render-ийн дараа харуулна (layout shift-ээс сэргийлнэ)
document.querySelector('.help').hidden = false;
