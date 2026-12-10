// npm run db:setup  → SQL Server-ийг олж, sql/setup.sql ажиллуулаад .env файл бичнэ
// npm run db:check  → .env-ийн тохиргоогоор TungalagDB-д холбогдож шалгана
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import { buildConfig, loadDriver, explainDbError, DEFAULT_DB } from '../src/db.js';
import { splitBatches } from '../src/sql-batches.js';

const root = new URL('../', import.meta.url);
const envUrl = new URL('.env', root);
const checkOnly = process.argv.includes('--check');

const fileEnv = existsSync(envUrl) ? dotenv.parse(await readFile(envUrl)) : {};
const fromProcess = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('DB_')));
const env = { ...fileEnv, ...fromProcess };
const dbName = env.DB_NAME || DEFAULT_DB;

// .env-д DB_AUTH заасан бол зөвхөн түүнийг, үгүй бол түгээмэл хувилбаруудыг дарааллаар оролдоно
function candidates() {
  if (env.DB_AUTH) return [env];
  const list = [];
  for (const [server, instance] of [['localhost', ''], ['localhost', 'SQLEXPRESS'], ['(localdb)', 'MSSQLLocalDB']]) {
    for (const driver of ['ODBC Driver 18 for SQL Server', 'ODBC Driver 17 for SQL Server']) {
      list.push({ ...env, DB_AUTH: 'windows', DB_SERVER: server, DB_INSTANCE: instance, DB_ODBC_DRIVER: driver });
    }
  }
  return list;
}

async function connect(candidate, database) {
  const { auth, label, config } = buildConfig(candidate, database);
  const sql = await loadDriver(auth);
  const pool = new sql.ConnectionPool({ ...config, connectionTimeout: 5000, pool: { max: 1, min: 0 } });
  await pool.connect();
  return { sql, pool, label };
}

console.log(checkOnly ? `TungalagDB-ийн холболтыг шалгаж байна…\n` : 'SQL Server хайж байна…\n');

let conn = null;
let used = null;
for (const c of candidates()) {
  try {
    conn = await connect(c, checkOnly ? dbName : 'master');
    used = c;
    break;
  } catch (err) {
    console.log(`  ✗ ${buildConfig(c).label}\n      ${explainDbError(err)}`);
    if (err.code === 'ENODRIVER') break;
  }
}

if (!conn) {
  console.log(`
SQL Server-тэй холбогдож чадсангүй. Шалгах зүйлс:
  1. SQL Server үйлчилгээ асаалттай эсэх: Win+R > services.msc > "SQL Server (...)" Running байна уу.
  2. SSMS-ээр холбогдохдоо "Server name"-д юу бичдэг вэ? Жишээ нь  localhost\\SQLEXPRESS
     бол .env-д:  DB_SERVER=localhost  DB_INSTANCE=SQLEXPRESS  гэж бичээд дахин ажиллуулна.
  3. "ODBC драйвер олдсонгүй" гэвэл Microsoft-ын "ODBC Driver 18 for SQL Server"-ийг суулгана.
  4. "msnodesqlv8 суугаагүй" гэвэл Node 22+ хэрэгтэй (node -v). Эсвэл SQL login ашиглана:
     sql/create-login.sql-ийн тайлбарыг дагаад .env-д DB_AUTH=sql, DB_USER, DB_PASSWORD бичнэ.
Дэлгэрэнгүйг README.md-ээс үзнэ үү.`);
  process.exit(1);
}

const { recordset: [ver] } = await conn.pool.request().query('SELECT @@VERSION AS v');
console.log(`  ✓ ${conn.label}\n    ${String(ver.v).split('\n')[0]}\n`);

if (!checkOnly) {
  const batches = splitBatches(await readFile(new URL('sql/setup.sql', root), 'utf8'));
  for (const [i, batch] of batches.entries()) {
    try {
      await conn.pool.request().batch(batch);
    } catch (err) {
      console.error(`setup.sql-ийн ${i + 1}-р batch алдаатай: ${err.message}`);
      await conn.pool.close();
      process.exit(1);
    }
  }
  console.log(`  ✓ setup.sql ажиллалаа (${batches.length} batch)`);

  // .env бичнэ (хуучин PORT, ADMIN_KEY, DB_USER, DB_PASSWORD-ийг хадгална)
  const keep = (k, d = '') => fileEnv[k] ?? d;
  const lines = [
    '# Тунгалаг backend-ийн тохиргоо. npm run db:setup үүсгэсэн.',
    '# Энэ файлыг git-д ОРУУЛАХГҮЙ (.gitignore-д байгаа).',
    `PORT=${keep('PORT', '3000')}`,
    `ADMIN_KEY=${keep('ADMIN_KEY', randomBytes(9).toString('base64url'))}`,
    '',
    `DB_AUTH=${used.DB_AUTH}`,
    `DB_SERVER=${used.DB_SERVER || 'localhost'}`,
    `DB_INSTANCE=${used.DB_INSTANCE || ''}`,
    `DB_NAME=${dbName}`,
    used.DB_AUTH === 'windows' ? `DB_ODBC_DRIVER=${used.DB_ODBC_DRIVER || 'ODBC Driver 18 for SQL Server'}` : `DB_PORT=${used.DB_PORT || ''}`,
    `DB_USER=${keep('DB_USER')}`,
    `DB_PASSWORD=${keep('DB_PASSWORD')}`,
    '',
  ];
  await writeFile(envUrl, lines.join('\n'), 'utf8');
  console.log('  ✓ .env файл бичигдлээ');
}

const { recordset: [c] } = await conn.pool.request().query(
  `SELECT (SELECT COUNT(*) FROM [${dbName}].dbo.Products) AS products, (SELECT COUNT(*) FROM [${dbName}].dbo.Orders) AS orders`,
);
console.log(`  ✓ ${dbName}: ${Number(c.products)} бараа, ${Number(c.orders)} захиалга\n`);
await conn.pool.close();
console.log(checkOnly ? 'Холболт хэвийн.' : 'Бэлэн! Одоо:  npm start');
