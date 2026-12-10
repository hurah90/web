// SQL Server-тэй холбогдох тохиргоо.
// Хоёр арга бий (.env дахь DB_AUTH):
//   windows  Windows нэвтрэлт (SSMS-д "Windows Authentication"-ээр ордогтой ижил).
//            msnodesqlv8 драйвер ба "ODBC Driver 17/18 for SQL Server" хэрэгтэй. Нууц үг хэрэггүй.
//   sql      SQL login (DB_USER, DB_PASSWORD). SQL Server-т mixed mode, TCP/IP асаалттай байх ёстой.

export const DEFAULT_DB = 'TungalagDB';

// Драйверыг ачаална. Windows нэвтрэлтэд mssql/msnodesqlv8, бусад үед энгийн mssql (tedious).
export async function loadDriver(auth) {
  if (auth === 'windows') {
    try {
      return (await import('mssql/msnodesqlv8.js')).default;
    } catch (err) {
      const e = new Error('msnodesqlv8 драйвер суугаагүй байна (Node 22+ хэрэгтэй). DB_AUTH=sql ашиглах эсвэл Node-оо шинэчилнэ үү.');
      e.code = 'ENODRIVER';
      e.cause = err;
      throw e;
    }
  }
  return (await import('mssql')).default;
}

// env (process.env эсвэл .env-ийн утгууд)-аас холболтын тохиргоо үүсгэнэ
export function buildConfig(env, database = env.DB_NAME || DEFAULT_DB) {
  const auth = (env.DB_AUTH || 'windows').toLowerCase();
  const server = env.DB_SERVER || 'localhost';
  const instance = env.DB_INSTANCE || '';

  if (auth === 'windows') {
    const host = instance ? `${server}\\${instance}` : server;
    const odbc = env.DB_ODBC_DRIVER || 'ODBC Driver 18 for SQL Server';
    return {
      auth,
      label: `${host} (Windows нэвтрэлт, ${odbc})`,
      config: {
        server: host,
        database,
        connectionString: `Driver={${odbc}};Server=${host};Database=${database};Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
        options: { trustedConnection: true },
        connectionTimeout: 8000,
      },
    };
  }

  const port = env.DB_PORT ? Number(env.DB_PORT) : undefined;
  return {
    auth: 'sql',
    label: `${server}${port ? ':' + port : instance ? '\\' + instance : ''} (SQL login ${env.DB_USER || '?'})`,
    config: {
      server,
      database,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      port,
      options: {
        // Порт өгсөн бол instanceName хэрэггүй (хоёуланг нь зэрэг өгч болохгүй)
        instanceName: port ? undefined : instance || undefined,
        encrypt: true,
        trustServerCertificate: true, // локал сервер өөрөө гарын үсэг зурсан сертификаттай
      },
      connectionTimeout: 8000,
      pool: { max: 10, idleTimeoutMillis: 30000 },
    },
  };
}

// Нэг pool-ыг бүх хүсэлт хуваалцана
let poolPromise = null;

export function getPool(env = process.env) {
  if (!poolPromise) {
    poolPromise = (async () => {
      const { auth, config } = buildConfig(env);
      const sql = await loadDriver(auth);
      const pool = new sql.ConnectionPool(config);
      pool.on('error', (err) => console.error('SQL pool алдаа:', err.message));
      await pool.connect();
      return { sql, pool };
    })().catch((err) => {
      poolPromise = null; // дараагийн хүсэлтээр дахин оролдоно
      throw err;
    });
  }
  return poolPromise;
}

export async function closePool() {
  if (!poolPromise) return;
  try {
    const { pool } = await poolPromise;
    await pool.close();
  } catch { /* аль хэдийн хаагдсан */ }
  poolPromise = null;
}

// Холболтын алдааг хүнд ойлгомжтой болгоно
export function explainDbError(err) {
  const msg = String(err?.message ?? err);
  const code = err?.code ?? '';
  if (code === 'ENODRIVER') return msg;
  if (/Data source name not found|IM002|specified driver could not be loaded/i.test(msg)) {
    return 'ODBC драйвер олдсонгүй. "ODBC Driver 18 for SQL Server" суулгах эсвэл .env-д DB_ODBC_DRIVER=ODBC Driver 17 for SQL Server гэж солино уу.';
  }
  if (/Cannot open database|4060/i.test(msg)) return 'TungalagDB өгөгдлийн сан алга. "npm run db:setup" ажиллуулна уу.';
  if (code === 'ELOGIN' || /Login failed/i.test(msg)) return 'Нэвтрэлт амжилтгүй. Нэр, нууц үг эсвэл SQL Server-ийн нэвтрэх горимоо шалгана уу.';
  if (code === 'EINSTLOOKUP') return 'Instance олдсонгүй. SQL Server Browser үйлчилгээ унтраалттай байж магадгүй. .env-д DB_PORT өгнө үү.';
  if (code === 'ESOCKET' || /ECONNREFUSED|server was not found|not accessible|Named Pipes|08001/i.test(msg)) {
    return 'SQL Server олдсонгүй. Үйлчилгээ асаалттай эсэх, сервер/instance-ийн нэр (DB_SERVER, DB_INSTANCE) зөв эсэхийг шалгана уу.';
  }
  if (code === 'ETIMEOUT') return 'SQL Server хариу өгсөнгүй (timeout).';
  return msg;
}

export function isDbError(err) {
  return ['ConnectionError', 'RequestError', 'TransactionError', 'PreparedStatementError'].includes(err?.name)
    || ['ENODRIVER', 'ESOCKET', 'ELOGIN', 'ETIMEOUT', 'EINSTLOOKUP', 'ECONNCLOSED', 'ENOTOPEN'].includes(err?.code);
}
