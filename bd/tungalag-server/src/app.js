// Express програм. repo-г гаднаас өгдөг тул тестэд жинхэнэ SQL Server-гүйгээр шалгаж болно.
import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { validateOrder, PRODUCT_TYPES, STATUSES } from './validate.js';
import { isDbError, explainDbError } from './db.js';

const sameKey = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export function createApp({ repo, adminKey = '', staticDir = null, corsOrigins = [] }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  // CORS: frontend-ийг Live Server (5500)-ээр нээсэн үед API рүү хандах эрх
  app.use('/api', (req, res, next) => {
    const origin = req.get('Origin');
    if (origin && corsOrigins.includes(origin)) {
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
        Vary: 'Origin',
      });
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  // Сервер ба өгөгдлийн сан ажиллаж байгаа эсэх
  app.get('/api/health', async (req, res) => {
    try {
      await repo.ping();
      res.json({ ok: true, db: 'connected' });
    } catch (err) {
      res.status(503).json({ ok: false, db: 'down', error: explainDbError(err) });
    }
  });

  // GET /api/products?type=sink
  app.get('/api/products', async (req, res) => {
    const type = PRODUCT_TYPES.includes(req.query.type) ? req.query.type : null;
    res.json(await repo.listProducts(type));
  });

  // POST /api/orders  { name, phone, district, installDate, note, items: [{ id, qty }] }
  app.post('/api/orders', async (req, res) => {
    const v = validateOrder(req.body);
    if (!v.ok) return res.status(422).json({ errors: v.errors });

    // Үнийг frontend-ээс БИШ, өгөгдлийн сангаас авна
    const found = await repo.getProducts(v.data.items.map((i) => i.id));
    const missing = v.data.items.filter((i) => !found.has(i.id)).map((i) => i.id);
    if (missing.length) return res.status(422).json({ errors: { items: `Ийм бараа алга: ${missing.join(', ')}` } });

    const lines = v.data.items.map((i) => ({ ...i, name: found.get(i.id).name, unitPrice: found.get(i.id).price }));
    const total = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
    const { orderId, createdAt } = await repo.createOrder({ ...v.data, total }, lines);

    res.status(201).location(`/api/orders/${orderId}`).json({
      orderId,
      total,
      createdAt,
      items: lines.map(({ id, name, qty, unitPrice }) => ({ id, name, qty, unitPrice })),
    });
  });

  // ---------- Админ: X-Admin-Key толгой шаардлагатай ----------
  const requireAdmin = (req, res, next) => {
    if (!adminKey) return res.status(503).json({ error: '.env-д ADMIN_KEY тохируулаагүй байна.' });
    if (!sameKey(req.get('X-Admin-Key') ?? '', adminKey)) return res.status(401).json({ error: 'Админ түлхүүр буруу.' });
    next();
  };

  app.get('/api/orders', requireAdmin, async (req, res) => {
    res.json(await repo.listOrders());
  });

  app.patch('/api/orders/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isInteger(id) || id < 1) return res.status(404).json({ error: 'Захиалга олдсонгүй.' });
    if (!STATUSES.includes(status)) return res.status(422).json({ errors: { status: `Төлөв нь ${STATUSES.join(', ')}-ийн нэг байна.` } });
    const updated = await repo.updateOrderStatus(id, status);
    if (!updated) return res.status(404).json({ error: 'Захиалга олдсонгүй.' });
    res.json({ id, status });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ийм API хаяг байхгүй.' }));

  // Frontend (bd/tungalag)-ийг мөн энэ серверээс өгнө: http://localhost:3000
  if (staticDir) app.use(express.static(staticDir));

  // Алдаа барих
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON буруу байна.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Хүсэлт хэт том байна.' });
    if (isDbError(err)) {
      console.error('Өгөгдлийн сангийн алдаа:', err.message);
      return res.status(503).json({ error: 'Өгөгдлийн сантай холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа.' });
  });

  return app;
}
