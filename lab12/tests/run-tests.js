// Лаб 12 тест. Ажиллуулах: lab12 хавтсанд  node tests/run-tests.js
import assert from 'node:assert/strict';
import { sleep, withTimeout, retry, TimeoutError } from '../js/async.js';
import { createMockApi } from '../js/mockApi.js';
import { checkOne, mapLimit, checkMany } from '../js/checker.js';
import { parseNumbers, setBusy, showResult, createApp } from '../js/page.js';

const groups = [];
let current;
const group = (name) => { current = { name, tests: [] }; groups.push(current); };
const test = (name, fn) => current.tests.push({ name, fn });
const now = () => performance.now();
const fastApi = (opts = {}) => createMockApi({ delayFor: () => 10, failRate: 0, ...opts });

// ======================================================================
group('Даалгавар 1. sleep, withTimeout, retry');

test('sleep: заасан хугацааны дараа resolve', async () => {
  const t = now();
  await sleep(40);
  assert.ok(now() - t >= 35);
});
test('sleep: аль хэдийн цуцлагдсан signal бол шууд AbortError', async () => {
  const c = new AbortController();
  c.abort();
  await assert.rejects(sleep(1000, { signal: c.signal }), { name: 'AbortError' });
});
test('sleep: хүлээх зуур цуцлахад эрт AbortError', async () => {
  const c = new AbortController();
  const t = now();
  setTimeout(() => c.abort(), 20);
  await assert.rejects(sleep(1000, { signal: c.signal }), { name: 'AbortError' });
  assert.ok(now() - t < 200);
});
test('withTimeout: хурдан бол утгаа буцаана', async () => {
  assert.equal(await withTimeout(sleep(10).then(() => 'ok'), 200), 'ok');
});
test('withTimeout: удаан бол TimeoutError', async () => {
  await assert.rejects(withTimeout(sleep(200), 20), (err) => err instanceof TimeoutError && err.ms === 20);
});
test('withTimeout: дотоод алдааг өөрчлөхгүй дамжуулна', async () => {
  await assert.rejects(withTimeout(Promise.reject(new Error('бүтэлгүй')), 100), { message: 'бүтэлгүй' });
});
test('withTimeout: функц хэлбэрт хугацаа дуусахад signal цуцлагдана', async () => {
  let seen;
  await assert.rejects(withTimeout((signal) => { seen = signal; return sleep(500, { signal }); }, 20), { name: 'TimeoutError' });
  assert.equal(seen.aborted, true);
});
test('retry: эхний удаад амжилттай бол дахин дуудахгүй', async () => {
  let calls = 0;
  assert.equal(await retry(async () => { calls++; return 5; }), 5);
  assert.equal(calls, 1);
});
test('retry: 2 алдааны дараа амжилттай', async () => {
  let calls = 0;
  const value = await retry(async () => { calls++; if (calls < 3) throw new Error('x'); return 'ok'; }, { retries: 2, delay: 5 });
  assert.equal(value, 'ok');
  assert.equal(calls, 3);
});
test('retry: оролдлого дуусвал сүүлийн алдааг шиднэ (retries + 1 дуудлага)', async () => {
  let calls = 0;
  await assert.rejects(retry(async () => { calls++; throw new Error(`#${calls}`); }, { retries: 2, delay: 5 }), { message: '#3' });
  assert.equal(calls, 3);
});
test('retry: shouldRetry false бол дахин оролдохгүй', async () => {
  let calls = 0;
  await assert.rejects(retry(async () => { calls++; throw Object.assign(new Error('400'), { status: 400 }); },
    { retries: 3, delay: 5, shouldRetry: (e) => e.status !== 400 }));
  assert.equal(calls, 1);
});
test('retry: цуцлагдвал AbortError, дахин оролдохгүй', async () => {
  const c = new AbortController();
  let calls = 0;
  const p = retry(async () => { calls++; throw new Error('x'); }, { retries: 5, delay: 50, signal: c.signal });
  setTimeout(() => c.abort(), 10);
  await assert.rejects(p, { name: 'AbortError' });
  assert.equal(calls, 1);
});

// ======================================================================
group('Даалгавар 2. checkOne');

test('ok: 7-оор төгссөн дугаар хожно', async () => {
  assert.deepEqual(await checkOne('123457', { api: fastApi() }), { number: '123457', status: 'ok', win: true, prize: 5000 });
});
test('ok: хожоогүй', async () => {
  const r = await checkOne('123450', { api: fastApi() });
  assert.equal(r.status, 'ok');
  assert.equal(r.win, false);
});
test('ok: 777777 супер шагнал', async () => {
  assert.equal((await checkOne('777777', { api: fastApi() })).prize, 1_000_000);
});
test('invalid: 5 оронтой бол серверт илгээхгүй', async () => {
  const api = fastApi();
  assert.equal((await checkOne('12345', { api })).status, 'invalid');
  assert.equal(api.stats.calls, 0);
});
test('invalid: үсэг, HTML-тэй оролтыг хэвээр нь буцаана', async () => {
  const r = await checkOne('<b>x</b>', { api: fastApi() });
  assert.equal(r.status, 'invalid');
  assert.equal(r.number, '<b>x</b>');
});
test('зай, зураасыг арилгана: "123-456", " 123 456 "', async () => {
  assert.equal((await checkOne('123-456', { api: fastApi() })).number, '123456');
  assert.equal((await checkOne(' 123 456 ', { api: fastApi() })).status, 'ok');
});
test('timeout: сервер удаан бол', async () => {
  const api = createMockApi({ delayFor: () => 200, failRate: 0 });
  const r = await checkOne('123456', { api, timeout: 20, retries: 0 });
  assert.equal(r.status, 'timeout');
});
test('error: серверийн 500 алдаа', async () => {
  const api = fastApi({ fail: () => true });
  const r = await checkOne('123456', { api, retries: 0 });
  assert.equal(r.status, 'error');
  assert.match(r.message, /500/);
});
test('retry: эхний алдааны дараа амжилттай', async () => {
  const api = fastApi({ fail: (_, n) => n === 1 });
  const r = await checkOne('123456', { api, retries: 1, retryDelay: 5 });
  assert.equal(r.status, 'ok');
  assert.equal(api.stats.calls, 2);
});
test('aborted: хүсэлтийн явцад цуцлахад', async () => {
  const api = createMockApi({ delayFor: () => 300, failRate: 0 });
  const c = new AbortController();
  setTimeout(() => c.abort(), 20);
  const t = now();
  const r = await checkOne('123456', { api, signal: c.signal });
  assert.equal(r.status, 'aborted');
  assert.ok(now() - t < 200);
});
test('aborted: өмнө нь цуцлагдсан бол серверт илгээхгүй', async () => {
  const api = fastApi();
  const c = new AbortController();
  c.abort();
  assert.equal((await checkOne('123456', { api, signal: c.signal })).status, 'aborted');
  assert.equal(api.stats.calls, 0);
});
test('хэзээ ч шидэхгүй: api байхгүй, эсвэл синхрон алдаа', async () => {
  assert.equal((await checkOne('123456', {})).status, 'error');
  const broken = { check() { throw new Error('эвдэрсэн'); } };
  assert.equal((await checkOne('123456', { api: broken, retries: 0 })).status, 'error');
});

// ======================================================================
group('Даалгавар 3. mapLimit ба checkMany');

const delays = [50, 10, 30, 5, 20];
test('mapLimit: үр дүнгийн дараалал оролтынхтой ижил', async () => {
  const out = await mapLimit(delays, 2, async (ms) => { await sleep(ms); return ms; });
  assert.deepEqual(out, delays);
});
test('mapLimit: зэрэг ажил limit-ээс хэтрэхгүй', async () => {
  let active = 0;
  let max = 0;
  await mapLimit([...Array(10).keys()], 3, async () => {
    active++; max = Math.max(max, active);
    await sleep(10);
    active--;
  });
  assert.ok(max <= 3);
});
test('mapLimit: хангалттай ажил байвал яг limit хүртэл зэрэг', async () => {
  let active = 0;
  let max = 0;
  await mapLimit([...Array(8).keys()], 4, async () => { active++; max = Math.max(max, active); await sleep(10); active--; });
  assert.equal(max, 4);
});
test('mapLimit: limit > элементийн тоо', async () => {
  const t = now();
  await mapLimit([1, 2, 3], 10, () => sleep(30));
  assert.ok(now() - t < 80);
});
test('mapLimit: хоосон массив', async () => {
  assert.deepEqual(await mapLimit([], 3, async (x) => x), []);
});
test('mapLimit: буруу limit бол RangeError', async () => {
  await assert.rejects(mapLimit([1], 0, async (x) => x), RangeError);
  await assert.rejects(mapLimit([1], 1.5, async (x) => x), RangeError);
});
test('mapLimit: fn-д индекс дамжина', async () => {
  assert.deepEqual(await mapLimit(['a', 'b', 'c'], 2, async (x, i) => `${i}${x}`), ['0a', '1b', '2c']);
});
test('mapLimit: limit 1 бол дараалан (нийт хугацаа ≥ нийлбэр)', async () => {
  const t = now();
  await mapLimit([20, 20, 20], 1, (ms) => sleep(ms));
  assert.ok(now() - t >= 55);
});
test('mapLimit: fn алдаа шидвэл reject', async () => {
  await assert.rejects(mapLimit([1, 2], 2, async (x) => { if (x === 2) throw new Error('муу'); return x; }), { message: 'муу' });
});
test('checkMany: оролтын дарааллаар, status-тай', async () => {
  const r = await checkMany(['123457', 'abc', '123450'], { api: fastApi() });
  assert.deepEqual(r.map((x) => x.status), ['ok', 'invalid', 'ok']);
  assert.equal(r[0].number, '123457');
});
test('checkMany: серверт зэрэг хүсэлт limit-ээс хэтрэхгүй', async () => {
  const api = createMockApi({ delayFor: () => 20, failRate: 0 });
  await checkMany(['111111', '222222', '333333', '444444', '555555', '666666', '777777'], { api, limit: 2 });
  assert.equal(api.stats.maxActive, 2);
});
test('checkMany: onResult дугаар бүрд индекстэй дуудагдана', async () => {
  const seen = [];
  await checkMany(['111111', '222222', '333333'], { api: fastApi(), onResult: (r, i) => seen.push(i) });
  assert.deepEqual(seen.toSorted(), [0, 1, 2]);
});
test('checkMany: буруу дугаарууд серверт очихгүй', async () => {
  const api = fastApi();
  await checkMany(['111111', 'x', '12', '222222'], { api });
  assert.equal(api.stats.calls, 2);
});
test('checkMany: явцад цуцлахад үлдсэн нь aborted, шидэхгүй', async () => {
  const api = createMockApi({ delayFor: () => 50, failRate: 0 });
  const c = new AbortController();
  setTimeout(() => c.abort(), 70);
  const r = await checkMany(['111111', '222222', '333333', '444444', '555555', '666666'], { api, limit: 2, signal: c.signal });
  assert.deepEqual(r.slice(0, 2).map((x) => x.status), ['ok', 'ok']);
  assert.ok(r.slice(2).every((x) => x.status === 'aborted'));
});
test('checkMany: анхдагч limit = 3', async () => {
  const api = createMockApi({ delayFor: () => 20, failRate: 0 });
  await checkMany(['111111', '222222', '333333', '444444', '555555'], { api });
  assert.equal(api.stats.maxActive, 3);
});
test('checkMany: 6 дугаар × 50 мс, limit 3 ≈ 100 мс', async () => {
  const api = createMockApi({ delayFor: () => 50, failRate: 0 });
  const t = now();
  await checkMany(['111111', '222222', '333333', '444444', '555555', '666666'], { api, limit: 3 });
  const ms = now() - t;
  assert.ok(ms >= 95 && ms < 200, `${Math.round(ms)} мс`);
});

// ======================================================================
group('Даалгавар 4. Хуудас (хуурамч DOM)');

class El {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.textContent = '';
    this.className = '';
    this.attrs = {};
    this.disabled = false;
    this.readOnly = false;
    this.value = '';
  }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
}
const doc = { createElement: (tag) => new El(tag) };
const makeUi = () => ({
  form: new El('form'), input: new El('textarea'), limit: Object.assign(new El('select'), { value: '3' }),
  submit: new El('button'), cancel: new El('button'), list: new El('ol'), status: new El('p'),
});

test('parseNumbers: мөр, таслал, зайгаар салгаж хоосныг хасна', () => {
  assert.deepEqual(parseNumbers('111111\n222222, 333333;;  444444\n\n'), ['111111', '222222', '333333', '444444']);
});
test('setBusy: товч, талбар, aria-busy', () => {
  const ui = makeUi();
  setBusy(ui, true);
  assert.equal(ui.submit.disabled, true);
  assert.equal(ui.cancel.disabled, false);
  assert.equal(ui.input.readOnly, true);
  assert.equal(ui.form.getAttribute('aria-busy'), 'true');
  setBusy(ui, false);
  assert.equal(ui.submit.disabled, false);
  assert.equal(ui.cancel.disabled, true);
});
test('showResult: хэрэглэгчийн дугаарыг textContent-ээр (HTML биш)', () => {
  const list = new El('ol');
  const raw = '<img src=x onerror=alert(1)>';
  const li = showResult(list, { number: raw, status: 'invalid' }, 0, doc);
  assert.equal(li.children[0].textContent, raw);
  assert.equal(li.className, 'res res--invalid');
  assert.equal('innerHTML' in li.children[0], false);
});
test('onSubmit: бүх дугаарыг шалгаж, дарааллаар харуулна', async () => {
  const ui = makeUi();
  ui.input.value = '123457 123450 12';
  const app = createApp({ ui, api: fastApi(), doc });
  const results = await app.onSubmit({ preventDefault() {} });
  assert.deepEqual(results.map((r) => r.status), ['ok', 'ok', 'invalid']);
  assert.deepEqual(ui.list.children.map((li) => li.children[1].textContent), ['Хожсон: 5,000₮', 'Хожоогүй', 'Буруу дугаар (6 оронтой тоо)']);
  assert.match(ui.status.textContent, /^3 дугаар \d+ мс-д шалгагдлаа: 1 хожсон, 1 хожоогүй, 1 буруу дугаар/);
  assert.equal(ui.submit.disabled, false);
});
test('Цуцлах: явцад цуцлахад aborted болж, хуудас дахин ажиллахад бэлэн', async () => {
  const ui = makeUi();
  ui.input.value = '111111 222222 333333 444444 555555 666666';
  ui.limit.value = '1';
  const app = createApp({ ui, api: createMockApi({ delayFor: () => 40, failRate: 0 }), doc });
  const running = app.onSubmit();
  await sleep(60);
  assert.equal(app.running, true);
  app.cancel();
  const results = await running;
  assert.ok(results.some((r) => r.status === 'aborted'));
  assert.equal(app.running, false);
  assert.equal(ui.cancel.disabled, true);
});

// ======================================================================
let passed = 0;
let failed = 0;
for (const g of groups) {
  let gp = 0;
  console.log(`\n${g.name}`);
  for (const { name, fn } of g.tests) {
    try {
      await fn();
      passed++; gp++;
      console.log(`  ✓ ${name}`);
    } catch (err) {
      failed++;
      console.log(`  ✗ ${name}\n      ${String(err.message).split('\n')[0]}`);
    }
  }
  console.log(`  ${gp} / ${g.tests.length}`);
}
const auto13 = groups.slice(0, 3).reduce((s, g) => s + g.tests.length, 0);
console.log(`\nДаалгавар 1–3: ${auto13} тест, Даалгавар 4: ${groups[3].tests.length} тест`);
console.log(`${passed} давсан, ${failed} унасан, нийт ${passed + failed}`);
process.exitCode = failed ? 1 : 0;
