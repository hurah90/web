// Лаб 10 тест. Ажиллуулах: lab10 хавтсанд  node tests/run-tests.js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PHOTOS } from '../js/data.js';
import { clamp, average, greet, makeCounter, applyN, compose } from '../js/utils.js';
import {
  filterByPlace, searchPhotos, sortPhotos, getTitles, topLiked, uniqueTags, likePhoto, placeStats,
} from '../js/photoTools.js';
import {
  pick, omit, merge, updatePhoto, addTag, describe, groupByPlace, indexById, groupByPlaceNative,
} from '../js/objectTools.js';
import { Album, FeaturedAlbum } from '../js/album.js';
import { averageLikes, newestFirst, findByTitle } from '../js/bugs.js';
import { validateDate } from '../js/validateDate.js';

let passed = 0;
let failed = 0;
const section = (name) => console.log(`\n${name}`);
const test = (name, fn) => {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}\n      ${err.message.split('\n')[0]}`);
  }
};

// Оролтыг өөрчилбөл strict mode-д алдаа шиднэ
const deepFreeze = (o) => {
  Object.values(o).forEach((v) => { if (v && typeof v === 'object') deepFreeze(v); });
  return Object.freeze(o);
};
const frozen = () => deepFreeze(structuredClone(PHOTOS));

// ------------------------------------------------------------
section('1. Функц (utils.js)');
test('clamp: завсар дотор, доор, дээр', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(99, 0, 10), 10);
});
test('average: хэдэн ч тоо, хоосон бол 0', () => {
  assert.equal(average(2, 4, 6), 4);
  assert.equal(average(), 0);
});
test('greet: анхдагч нь Зочин', () => {
  assert.equal(greet(), 'Сайн байна уу, Зочин!');
  assert.equal(greet('Хурах'), 'Сайн байна уу, Хурах!');
});
test('makeCounter: closure, хоёр тоолуур бие даасан', () => {
  const a = makeCounter();
  const b = makeCounter(10);
  a.inc(); a.inc(); b.dec();
  assert.equal(a.get(), 2);
  assert.equal(b.get(), 9);
  a.reset();
  assert.equal(a.get(), 0);
});
test('applyN: n удаа, n = 0 бол x', () => {
  assert.equal(applyN((x) => x * 2, 3, 1), 8);
  assert.equal(applyN((x) => x + 1, 0, 5), 5);
});
test('compose: f(g(x))', () => {
  const inc = (x) => x + 1;
  const dbl = (x) => x * 2;
  assert.equal(compose(inc, dbl)(5), 11);
  assert.equal(compose(dbl, inc)(5), 12);
});
test('utils.js: бүгд arrow функц (function түлхүүр үггүй)', () => {
  const src = readFileSync(new URL('../js/utils.js', import.meta.url), 'utf8');
  assert.equal(/\bfunction\b/.test(src.replace(/\/\/.*$/gm, '')), false);
});

// ------------------------------------------------------------
section('2. Массивын аргууд (photoTools.js)');
test('filterByPlace: газраар, хоосон бол бүгд', () => {
  assert.deepEqual(filterByPlace(PHOTOS, 'Төв').map((p) => p.id), [3, 9]);
  assert.equal(filterByPlace(PHOTOS, '').length, PHOTOS.length);
});
test('searchPhotos: том жижиг үсэг үл хамаарна, шошгоор ч олно', () => {
  assert.deepEqual(searchPhotos(PHOTOS, 'ХӨВСГӨЛ').map((p) => p.id), [1, 7]);
  assert.deepEqual(searchPhotos(PHOTOS, 'өвөл').map((p) => p.id), [3, 9]);
});
test('sortPhotos: like буурахаар', () => {
  assert.deepEqual(sortPhotos(PHOTOS, 'likes', 'desc').slice(0, 3).map((p) => p.id), [3, 1, 5]);
});
test('sortPhotos: огноо өсөхөөр', () => {
  const dates = sortPhotos(PHOTOS, 'date').map((p) => p.date);
  assert.deepEqual(dates, [...dates].sort());
});
test('getTitles: зөвхөн нэрс', () => {
  assert.deepEqual(getTitles(PHOTOS.slice(0, 2)), ['Хөвсгөл нуур', 'Хонгорын элс']);
});
test('topLiked: эхний 3', () => {
  assert.deepEqual(topLiked(PHOTOS, 3).map((p) => p.id), [3, 1, 5]);
});
test('uniqueTags: давхардалгүй', () => {
  const tags = uniqueTags(PHOTOS);
  assert.equal(tags.length, new Set(tags).size);
  assert.ok(tags.includes('нуур') && tags.includes('говь'));
});
test('likePhoto: шинэ массив, бусад нь хэвээр', () => {
  const next = likePhoto(PHOTOS, 2);
  assert.notEqual(next, PHOTOS);
  assert.equal(next[1].likes, PHOTOS[1].likes + 1);
  assert.equal(next[0], PHOTOS[0]);
});
test('placeStats: газар бүрийн тоо ба like', () => {
  const stats = placeStats(PHOTOS);
  assert.deepEqual(stats.find((s) => s.place === 'Өмнөговь'), { place: 'Өмнөговь', count: 2, likes: 17 });
});
test('photoTools: оролтын массивыг өөрчлөхгүй (freeze)', () => {
  const input = frozen();
  filterByPlace(input, 'Төв');
  searchPhotos(input, 'нуур');
  sortPhotos(input, 'title');
  getTitles(input);
  topLiked(input);
  uniqueTags(input);
  likePhoto(input, 1);
  placeStats(input);
  assert.deepEqual(input, PHOTOS);
});
test('photoTools: шинэ массив буцаана (ижил reference биш)', () => {
  assert.notEqual(filterByPlace(PHOTOS, ''), PHOTOS);
  assert.notEqual(searchPhotos(PHOTOS, ''), PHOTOS);
  assert.notEqual(sortPhotos(PHOTOS), PHOTOS);
});
test('photoTools.js: for, while давталт алга', () => {
  const src = readFileSync(new URL('../js/photoTools.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.equal(/\b(for|while)\s*\(/.test(src), false);
});

// ------------------------------------------------------------
section('3. Объект (objectTools.js)');
test('pick', () => assert.deepEqual(pick(PHOTOS[0], 'id', 'title', 'нэгч'), { id: 1, title: 'Хөвсгөл нуур' }));
test('omit', () => assert.deepEqual(Object.keys(omit(PHOTOS[0], 'src', 'tags')), ['id', 'title', 'place', 'date', 'likes']));
test('merge: сүүлийнх нь давуу', () => assert.deepEqual(merge({ a: 1, b: 1 }, { b: 2 }, { c: 3 }), { a: 1, b: 2, c: 3 }));
test('updatePhoto: id өөрчлөгдөхгүй', () => {
  const next = updatePhoto(PHOTOS[0], { id: 99, likes: 50 });
  assert.equal(next.id, 1);
  assert.equal(next.likes, 50);
});
test('addTag: давхардсан, хоосон шошго нэмэгдэхгүй', () => {
  assert.deepEqual(addTag(PHOTOS[0], 'аялал').tags, ['нуур', 'зун', 'аялал']);
  assert.deepEqual(addTag(PHOTOS[0], 'нуур').tags, ['нуур', 'зун']);
  assert.deepEqual(addTag(PHOTOS[0], '   ').tags, ['нуур', 'зун']);
});
test('describe: анхдагч утгатай destructuring', () => {
  assert.equal(describe(PHOTOS[0]), 'Хөвсгөл нуур (Хөвсгөл), 12 like');
  assert.equal(describe({ title: 'Шинэ' }), 'Шинэ (Тодорхойгүй), 0 like');
});
test('groupByPlace', () => {
  const g = groupByPlace(PHOTOS);
  assert.deepEqual(g['Хөвсгөл'].map((p) => p.id), [1, 7]);
  assert.equal(Object.keys(g).length, 6);
});
test('indexById: id түлхүүр, утгад id байхгүй', () => {
  const idx = indexById(PHOTOS);
  assert.equal(idx[3].title, 'Горхи-Тэрэлж');
  assert.equal('id' in idx[3], false);
});
test('objectTools: оролтыг өөрчлөхгүй (freeze)', () => {
  const input = frozen();
  pick(input[0], 'id');
  omit(input[0], 'id');
  updatePhoto(input[0], { likes: 1 });
  addTag(input[0], 'шинэ');
  groupByPlace(input);
  indexById(input);
  assert.deepEqual(input, PHOTOS);
});
test('groupByPlaceNative (Object.groupBy) = groupByPlace', () => {
  assert.deepEqual({ ...groupByPlaceNative(PHOTOS) }, groupByPlace(PHOTOS));
});

// ------------------------------------------------------------
section('4. class Album');
test('size', () => assert.equal(new Album(PHOTOS).size, 9));
test('photos: гүн хуулбар, гаднаас өөрчлөгдөхгүй', () => {
  const album = new Album(PHOTOS);
  const copy = album.photos;
  copy[0].title = 'Эвдэрсэн';
  copy[0].tags.push('хакер');
  copy.pop();
  assert.equal(album.size, 9);
  assert.equal(album.photos[0].title, 'Хөвсгөл нуур');
  assert.deepEqual(album.photos[0].tags, ['нуур', 'зун']);
});
test('constructor: эх массивыг өөрчилсөн ч цомог өөрчлөгдөхгүй', () => {
  const src = structuredClone(PHOTOS);
  const album = new Album(src);
  src[0].likes = 1000;
  assert.equal(album.find(1).likes, 12);
});
test('#photos-руу гаднаас хандах боломжгүй', () => {
  const album = new Album(PHOTOS);
  assert.equal(Object.keys(album).length, 0);
  assert.throws(() => { album.photos = []; }, TypeError);
  assert.equal(album.size, 9);
});
test('find: хуулбар, олдохгүй бол undefined', () => {
  const album = new Album(PHOTOS);
  const p = album.find(2);
  p.likes = 0;
  assert.equal(album.find(2).likes, 8);
  assert.equal(album.find(404), undefined);
});
test('add: id байхгүй бол max + 1, likes = 0, tags = []', () => {
  const album = new Album(PHOTOS);
  const added = album.add({ title: 'Шинэ зураг', place: 'Архангай', date: '2025-05-01' });
  assert.equal(added.id, 10);
  assert.equal(added.likes, 0);
  assert.deepEqual(added.tags, []);
  assert.equal(album.size, 10);
});
test('add: өгсөн id-г хадгална, давхардвал алдаа', () => {
  const album = new Album(PHOTOS);
  assert.equal(album.add({ id: 50, title: 'A' }).id, 50);
  assert.equal(album.add({ title: 'B' }).id, 51);
  assert.throws(() => album.add({ id: 1, title: 'C' }), /аль хэдийн/);
});
test('add: нэргүй бол TypeError', () => {
  assert.throws(() => new Album().add({ place: 'Төв' }), TypeError);
  assert.throws(() => new Album().add({ title: '   ' }), TypeError);
});
test('remove: true / false', () => {
  const album = new Album(PHOTOS);
  assert.equal(album.remove(1), true);
  assert.equal(album.remove(1), false);
  assert.equal(album.size, 8);
});
test('like: шинэ тоо, олдохгүй бол null', () => {
  const album = new Album(PHOTOS);
  assert.equal(album.like(1), 13);
  assert.equal(album.find(1).likes, 13);
  assert.equal(album.like(404), null);
});
test('toJSON + Album.from: буцаан сэргээнэ', () => {
  const album = new Album(PHOTOS);
  album.like(3);
  const restored = Album.from(JSON.stringify(album));
  assert.ok(restored instanceof Album);
  assert.deepEqual(restored.photos, album.photos);
  assert.equal(Album.from(PHOTOS).size, 9);
});
test('Album.from: массив биш бол TypeError', () => {
  assert.throws(() => Album.from('{"a":1}'), TypeError);
});

section('Нэмэлт: FeaturedAlbum extends Album');
test('FeaturedAlbum нь Album-ийн удам', () => {
  const fa = new FeaturedAlbum(PHOTOS);
  assert.ok(fa instanceof Album);
  assert.equal(fa.size, 9);
});
test('featured: like олон 3 зураг', () => {
  assert.deepEqual(new FeaturedAlbum(PHOTOS).featured.map((p) => p.id), [3, 1, 5]);
});
test('like хийхэд онцлох жагсаалт автоматаар шинэчлэгдэнэ', () => {
  const fa = new FeaturedAlbum(PHOTOS);
  fa.like(4); fa.like(4); fa.like(4); fa.like(4); fa.like(4); // 6 → 11
  assert.deepEqual(fa.featured.map((p) => p.id), [3, 1, 4]);
  assert.equal(fa.isFeatured(5), false);
});
test('FeaturedAlbum.from нь FeaturedAlbum буцаана', () => {
  assert.ok(FeaturedAlbum.from(JSON.stringify(PHOTOS)) instanceof FeaturedAlbum);
});

// ------------------------------------------------------------
section('5. Алдаа засвар (bugs.js)');
test('averageLikes: NaN биш', () => assert.equal(averageLikes([{ likes: 2 }, { likes: 4 }]), 3));
test('newestFirst: шинэ нь эхэндээ', () => {
  assert.deepEqual(newestFirst(PHOTOS).slice(0, 2).map((p) => p.id), [9, 3]);
});
test('findByTitle: зөв зургийг олж, өгөгдлийг өөрчлөхгүй', () => {
  const input = frozen();
  assert.equal(findByTitle(input, 'ёлын ам').id, 8);
  assert.equal(findByTitle(input, 'Байхгүй'), undefined);
});

section('Нэмэлт: validateDate (нэмэх form)');
test('validateDate: зөв огноо', () => assert.equal(validateDate('2024-07-14', new Date(2025, 0, 1)), ''));
test('validateDate: хоосон, буруу хэлбэр, байхгүй огноо', () => {
  assert.match(validateDate(''), /оруулна/);
  assert.match(validateDate('14/07/2024'), /хэлбэр/);
  assert.match(validateDate('2024-02-30'), /байхгүй/);
});
test('validateDate: ирээдүй', () => assert.match(validateDate('2030-01-01', new Date(2025, 0, 1)), /Ирээдүй/));

// ------------------------------------------------------------
section('Өөрийн 5 шинэ тест');
test('хоосон массив: бүх функц алдаагүй хоосон үр дүн', () => {
  assert.deepEqual(searchPhotos([], 'нуур'), []);
  assert.deepEqual(topLiked([], 3), []);
  assert.deepEqual(placeStats([]), []);
  assert.deepEqual(groupByPlace([]), {});
  assert.equal(averageLikes([]), 0);
});
test('давхардсан like: хоёр дарвал +2', () => {
  const album = new Album(PHOTOS);
  album.like(6);
  assert.equal(album.like(6), 6);
});
test('зөвхөн зай бүхий хайлт: бүх зураг', () => {
  assert.equal(searchPhotos(PHOTOS, '    ').length, PHOTOS.length);
  assert.equal(searchPhotos(PHOTOS, '\t \n').length, PHOTOS.length);
});
test('хайлтын захын зай үл тоомсорлогдоно', () => {
  assert.deepEqual(searchPhotos(PHOTOS, '  элс  ').map((p) => p.id), [2]);
});
test('хоосон цомогт add: id = 1', () => {
  assert.equal(new Album().add({ title: 'Анхны зураг' }).id, 1);
});

console.log(`\n${passed} давсан, ${failed} унасан, нийт ${passed + failed}`);
process.exitCode = failed ? 1 : 0;
