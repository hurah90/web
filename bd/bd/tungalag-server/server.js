// Эхлүүлэх:  npm start   →  http://localhost:3000
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { createApp } from './src/app.js';
import { createRepo } from './src/repo.js';
import { getPool, closePool, buildConfig, explainDbError } from './src/db.js';

const port = Number(process.env.PORT) || 3000;
const staticDir = fileURLToPath(new URL('../tungalag/', import.meta.url));

const app = createApp({
  repo: createRepo(),
  adminKey: process.env.ADMIN_KEY ?? '',
  staticDir,
  corsOrigins: ['http://localhost:5500', 'http://127.0.0.1:5500'],
});

const server = app.listen(port, async () => {
  console.log(`Тунгалаг сервер: http://localhost:${port}`);
  console.log(`Админ хуудас:    http://localhost:${port}/admin.html`);
  console.log(`Өгөгдлийн сан:   ${buildConfig(process.env).label}`);
  try {
    await getPool();
    console.log('SQL Server-тэй холбогдлоо ✓');
  } catch (err) {
    console.error(`SQL Server-тэй холбогдож чадсангүй: ${explainDbError(err)}`);
    console.error('Сайт ажиллана, гэхдээ бараа, захиалга ажиллахгүй. "npm run db:check" ажиллуулж шалгана уу.');
  }
});

// Ctrl+C дарахад холболтоо цэвэрхэн хаана
const stop = async () => {
  server.close();
  await closePool();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
