// Лаб 11 тест (цэвэр функцүүд). Ажиллуулах: lab11 хавтсанд  node tests/run-tests.js
import assert from 'node:assert/strict';
import { PHOTOS } from '../js/data.js';
import { createCounter, toggleInSet } from '../js/like.js';
import { wrapIndex, tabIndexFromKey, filterByTab } from '../js/tabs.js';
import { stepIndex, captionText } from '../js/lightbox.js';
import { escapeHtml, debounce, echoHtml, searchList } from '../js/echo.js';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. createCounter, toggleInSet
test('createCounter: анхны утга ба inc/dec', () => {
  const c = createCounter(5);
  c.inc(); c.inc(); c.dec();
  assert.equal(c.value, 6);
});
test('createCounter: 0-ээс доош буухгүй', () => {
  const c = createCounter();
  c.dec();
  assert.equal(c.value, 0);
});
test('createCounter: хоёр тоолуур бие даасан (closure)', () => {
  const a = createCounter(1);
  const b = createCounter(1);
  a.inc();
  assert.equal(a.value, 2);
  assert.equal(b.value, 1);
});
test('toggleInSet: нэмэх, хасах', () => {
  const s1 = toggleInSet(new Set(), 3);
  assert.deepEqual([...s1], [3]);
  assert.deepEqual([...toggleInSet(s1, 3)], []);
});
test('toggleInSet: эх Set өөрчлөгдөхгүй, шинэ Set', () => {
  const original = new Set([1, 2]);
  const next = toggleInSet(original, 2);
  assert.notEqual(next, original);
  assert.deepEqual([...original], [1, 2]);
  assert.deepEqual([...next], [1]);
});

// 2. Tab
test('wrapIndex: сөрөг ба хэтэрсэн индекс', () => {
  assert.equal(wrapIndex(4, 4), 0);
  assert.equal(wrapIndex(-1, 4), 3);
  assert.equal(wrapIndex(-5, 4), 3);
  assert.equal(wrapIndex(2, 4), 2);
});
test('tabIndexFromKey: сумнууд эргэлдэнэ', () => {
  assert.equal(tabIndexFromKey('ArrowRight', 3, 4), 0);
  assert.equal(tabIndexFromKey('ArrowLeft', 0, 4), 3);
});
test('tabIndexFromKey: Home, End', () => {
  assert.equal(tabIndexFromKey('Home', 2, 4), 0);
  assert.equal(tabIndexFromKey('End', 0, 4), 3);
});
test('tabIndexFromKey: хамааралгүй товч бол null', () => {
  assert.equal(tabIndexFromKey('a', 1, 4), null);
  assert.equal(tabIndexFromKey('Enter', 1, 4), null);
});
test('filterByTab: all бол хуулбар, бусад нь ангиллаар', () => {
  const all = filterByTab(PHOTOS, 'all');
  assert.notEqual(all, PHOTOS);
  assert.equal(all.length, 9);
  assert.deepEqual(filterByTab(PHOTOS, 'water').map((p) => p.id), [1, 4, 7]);
});

// 3. Lightbox
test('stepIndex: урагш, хойш эргэлдэнэ', () => {
  assert.equal(stepIndex(8, 1, 9), 0);
  assert.equal(stepIndex(0, -1, 9), 8);
  assert.equal(stepIndex(3, 1, 9), 4);
});
test('captionText', () => {
  assert.equal(captionText(PHOTOS[1], 1, 9), '2 / 9. Хонгорын элс, Өмнөговь');
});

// 4. Аюулгүй хайлт
test('escapeHtml: 5 тусгай тэмдэгт', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});
test('escapeHtml: XSS payload тэг болж чадахгүй', () => {
  const out = escapeHtml('<img src=x onerror=alert(1)>');
  assert.equal(out.includes('<'), false);
  assert.equal(out, '&lt;img src=x onerror=alert(1)&gt;');
});
test('escapeHtml: null, тоо', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(42), '42');
});
test('echoHtml: хоосон хайлтад юу ч харуулахгүй', () => {
  assert.equal(echoHtml('   ', 9), '');
});
test('echoHtml: хэрэглэгчийн текст escape хийгдэнэ', () => {
  const html = echoHtml('<script>alert(1)</script>', 0);
  assert.equal(html.includes('<script>'), false);
  assert.ok(html.includes('&lt;script&gt;'));
});
test('searchList: зөвхөн зай бол бүгд, том жижиг үсэг үл хамаарна', () => {
  assert.equal(searchList(PHOTOS, '   ').length, 9);
  assert.deepEqual(searchList(PHOTOS, 'ТӨВ').map((p) => p.id), [3, 9]);
});
test('debounce: олон дуудлагаас зөвхөн сүүлийнх нь нэг удаа', async () => {
  const calls = [];
  const d = debounce((x) => calls.push(x), 30);
  d(1); d(2); d(3);
  await sleep(60);
  assert.deepEqual(calls, [3]);
});
test('debounce: cancel хийвэл дуудагдахгүй', async () => {
  let n = 0;
  const d = debounce(() => n++, 20);
  d();
  d.cancel();
  await sleep(40);
  assert.equal(n, 0);
});

let passed = 0;
let failed = 0;
for (const { name, fn } of tests) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}\n      ${err.message.split('\n')[0]}`);
  }
}
console.log(`\n${passed} давсан, ${failed} унасан, нийт ${passed + failed}`);
process.exitCode = failed ? 1 : 0;
