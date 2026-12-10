// SQL Server-гүйгээр API-г шалгах тест: жинхэнэ repo-гийн оронд санах ойн хуурамч repo.
// Ажиллуулах:  npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { validateOrder, localDate } from '../src/validate.js';
import { buildConfig, explainDbError } from '../src/db.js';
import { splitBatches } from '../src/sql-batches.js';

const PRODUCTS = [
  { id: 'ro5', type: 'sink', name: 'Тунгалаг RO-5', desc: '', price: 890000, yearly: 260000, perL: null, cartP: null, specs: ['5 шат'] },
  { id: 'jug', type: 'jug', name: 'Шүүлтүүртэй сав 3.5 л', desc: '', price: 59000, yearly: null, perL: 150, cartP: 8000, specs: [] },
];

function fakeRepo({ down = false } = {}) {
  const orders = [];
  const fail = () => { const e = new Error('connect ECONNREFUSED'); e.name = 'ConnectionError'; e.code = 'ESOCKET'; throw e; };
  return {
    orders,
    async ping() { if (down) fail(); return true; },
    async listProducts(type) { if (down) fail(); return PRODUCTS.filter((p) => !type || p.type === type); },
    async getProducts(ids) { return new Map(PRODUCTS.filter((p) => ids.includes(p.id)).map((p) => [p.id, { name: p.name, price: p.price }])); },
    async createOrder(order, lines) {
      const id = 1001 + orders.length;
      orders.push({ id, ...order, status: 'new', items: lines });
      return { orderId: id, createdAt: '2026-12-10 18:00:00' };
    },
    async listOrders() { return [...orders].reverse(); },
    async updateOrderStatus(id, status) {
      const o = orders.find((x) => x.id === id);
      if (!o) return false;
      o.status = status;
      return true;
    },
  };
}

let server;
let base;
let repo;
const start = async (r) => {
  const app = createApp({ repo: r, adminKey: 'test-key', corsOrigins: ['http://localhost:5500'] });
  const s = app.listen(0);
  await new Promise((ok) => s.once('listening', ok));
  return { s, url: `http://127.0.0.1:${s.address().port}` };
};
before(async () => {
  repo = fakeRepo();
  ({ s: server, url: base } = await start(repo));
});
after(() => server.close());

const post = (path, body, headers = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return localDate(d); };
const goodOrder = () => ({ name: 'Хурах', phone: '9911-2233', district: 'Хан-Уул', installDate: tomorrow(), note: '', items: [{ id: 'ro5', qty: 1 }, { id: 'jug', qty: 2 }] });

test('GET /api/products: бүх бараа', async () => {
  const res = await fetch(base + '/api/products');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).length, 2);
});

test('GET /api/products?type=jug: төрлөөр', async () => {
  const data = await (await fetch(base + '/api/products?type=jug')).json();
  assert.deepEqual(data.map((p) => p.id), ['jug']);
});

test('GET /api/products?type=буруу: шүүлтүүргүй', async () => {
  const data = await (await fetch(base + '/api/products?type=DROP')).json();
  assert.equal(data.length, 2);
});

test('POST /api/orders: 201, нийт дүнг СЕРВЕР тооцоолно', async () => {
  const res = await post('/api/orders', { ...goodOrder(), total: 1, items: [{ id: 'ro5', qty: 1, price: 1 }, { id: 'jug', qty: 2 }] });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.total, 890000 + 2 * 59000);
  assert.equal(res.headers.get('location'), `/api/orders/${body.orderId}`);
  assert.equal(repo.orders.at(-1).phone, '99112233');
});

test('POST /api/orders: буруу өгөгдөл → 422, талбар бүрийн алдаа', async () => {
  const res = await post('/api/orders', { name: 'A', phone: '123', district: 'Лондон', items: [] });
  assert.equal(res.status, 422);
  const { errors } = await res.json();
  assert.deepEqual(Object.keys(errors).sort(), ['district', 'items', 'name', 'phone']);
});

test('POST /api/orders: байхгүй бараа → 422', async () => {
  const res = await post('/api/orders', { ...goodOrder(), items: [{ id: 'nope', qty: 1 }] });
  assert.equal(res.status, 422);
  assert.match((await res.json()).errors.items, /nope/);
});

test('POST /api/orders: JSON буруу → 400', async () => {
  const res = await post('/api/orders', '{name:');
  assert.equal(res.status, 400);
});

test('Админ: түлхүүргүй бол 401', async () => {
  assert.equal((await fetch(base + '/api/orders')).status, 401);
  assert.equal((await fetch(base + '/api/orders', { headers: { 'X-Admin-Key': 'wrong-key' } })).status, 401);
});

test('Админ: захиалгын жагсаалт, төлөв солих', async () => {
  const list = await (await fetch(base + '/api/orders', { headers: { 'X-Admin-Key': 'test-key' } })).json();
  assert.ok(list.length >= 1);
  const id = list[0].id;
  const patch = (status) => fetch(`${base}/api/orders/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'test-key' }, body: JSON.stringify({ status }),
  });
  assert.equal((await patch('confirmed')).status, 200);
  assert.equal(repo.orders.find((o) => o.id === id).status, 'confirmed');
  assert.equal((await patch('хулгайлсан')).status, 422);
});

test('Админ: байхгүй захиалга → 404', async () => {
  const res = await fetch(`${base}/api/orders/99999`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'test-key' }, body: '{"status":"new"}',
  });
  assert.equal(res.status, 404);
});

test('CORS: Live Server-ийн origin зөвшөөрөгдөнө, бусад нь үгүй', async () => {
  const ok = await fetch(base + '/api/products', { headers: { Origin: 'http://localhost:5500' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5500');
  const bad = await fetch(base + '/api/products', { headers: { Origin: 'http://evil.mn' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  const pre = await fetch(base + '/api/orders', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5500' } });
  assert.equal(pre.status, 204);
});

test('Байхгүй API → 404 JSON', async () => {
  const res = await fetch(base + '/api/users');
  assert.equal(res.status, 404);
  assert.ok((await res.json()).error);
});

test('Өгөгдлийн сан унтарсан үед: health 503, products 503', async () => {
  const { s, url } = await start(fakeRepo({ down: true }));
  try {
    const h = await fetch(url + '/api/health');
    assert.equal(h.status, 503);
    assert.match((await h.json()).error, /SQL Server олдсонгүй/);
    assert.equal((await fetch(url + '/api/products')).status, 503);
  } finally {
    s.close();
  }
});

// ---------- validateOrder ----------
test('validateOrder: зөв өгөгдөл, утасны зураас арилна, ижил бараа нийлнэ', () => {
  const v = validateOrder({ ...goodOrder(), items: [{ id: 'ro5', qty: 1 }, { id: 'ro5', qty: 2 }] });
  assert.equal(v.ok, true);
  assert.equal(v.data.phone, '99112233');
  assert.deepEqual(v.data.items, [{ id: 'ro5', qty: 3 }]);
});

test('validateOrder: өнөөдрийн огноо болохгүй, байхгүй огноо', () => {
  assert.ok(validateOrder({ ...goodOrder(), installDate: localDate() }).errors.installDate);
  assert.ok(validateOrder({ ...goodOrder(), installDate: '2026-02-30' }).errors.installDate);
});

test('validateOrder: qty 0, 21, бутархай, буруу id', () => {
  for (const items of [[{ id: 'ro5', qty: 0 }], [{ id: 'ro5', qty: 21 }], [{ id: 'ro5', qty: 1.5 }], [{ id: "x'; DROP", qty: 1 }]]) {
    assert.ok(validateOrder({ ...goodOrder(), items }).errors.items, JSON.stringify(items));
  }
});

test('validateOrder: body байхгүй ч унахгүй', () => {
  assert.equal(validateOrder(undefined).ok, false);
  assert.equal(validateOrder('текст').ok, false);
});

// ---------- db.js, setup ----------
test('buildConfig: Windows нэвтрэлтийн connection string', () => {
  const { config } = buildConfig({ DB_AUTH: 'windows', DB_SERVER: 'localhost', DB_INSTANCE: 'SQLEXPRESS' });
  assert.match(config.connectionString, /Server=localhost\\SQLEXPRESS;Database=TungalagDB;Trusted_Connection=Yes/);
});

test('buildConfig: SQL login, порт өгвөл instanceName ашиглахгүй', () => {
  const { config } = buildConfig({ DB_AUTH: 'sql', DB_INSTANCE: 'SQLEXPRESS', DB_PORT: '1433', DB_USER: 'u', DB_PASSWORD: 'p' });
  assert.equal(config.port, 1433);
  assert.equal(config.options.instanceName, undefined);
});

test('explainDbError: түгээмэл алдааг монголоор', () => {
  assert.match(explainDbError({ code: 'ELOGIN', message: "Login failed for user 'x'" }), /Нэвтрэлт/);
  assert.match(explainDbError({ message: "Cannot open database \"TungalagDB\"" }), /db:setup/);
  assert.match(explainDbError({ message: '[Microsoft][ODBC Driver Manager] Data source name not found' }), /ODBC/);
});

test('splitBatches: GO-оор хуваана, USE-г дараагийн batch-уудад нэмнэ', async () => {
  const { readFile } = await import('node:fs/promises');
  const batches = splitBatches(await readFile(new URL('../sql/setup.sql', import.meta.url), 'utf8'));
  assert.ok(batches[0].includes('CREATE DATABASE'));
  assert.ok(batches.slice(1).every((b) => b.startsWith('USE [TungalagDB];')));
  assert.ok(batches.every((b) => !/^\s*GO\s*$/im.test(b)));
});
