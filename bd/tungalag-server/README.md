# Тунгалаг backend (Express + SQL Server)

```
bd/
├─ tungalag/            frontend (HTML, CSS, JS)
│  ├─ index.html        сайт
│  ├─ admin.html        захиалга харах, төлөв солих
│  └─ js/script.js      бараа ачаалах, захиалга илгээх (fetch)
└─ tungalag-server/     backend
   ├─ server.js         эхлэх цэг: npm start
   ├─ src/app.js        API маршрутууд (Express)
   ├─ src/repo.js       бүх SQL query
   ├─ src/db.js         SQL Server-тэй холбогдох тохиргоо
   ├─ src/validate.js   захиалгыг серверт дахин шалгах
   ├─ sql/setup.sql     өгөгдлийн сан, хүснэгт, барааны өгөгдөл
   ├─ sql/queries.sql   SSMS дээр захиалга харах query-ууд
   ├─ scripts/db-setup.js  SQL Server-ийг олж setup.sql ажиллуулна, .env бичнэ
   └─ tests/api.test.js    SQL Server-гүйгээр API шалгах тест
```

## Ажиллуулах

VS Code-ийн terminal дээр:

```powershell
cd D:\web\bd\tungalag-server
npm install          # express, mssql, msnodesqlv8 татна
npm run db:setup     # SQL Server олж, TungalagDB үүсгээд .env бичнэ
npm start            # http://localhost:3000
```

- Сайт: http://localhost:3000
- Админ: http://localhost:3000/admin.html (түлхүүр нь `.env` дахь `ADMIN_KEY`)
- SSMS: Databases дээр F5 дарахад `TungalagDB` харагдана. `sql/queries.sql`-ийг нээгээд захиалгаа харж болно.

Live Server-ээр (5500) нээсэн ч ажиллана: frontend нь `localhost:3000` руу хандана (CORS зөвшөөрсөн). Backend асаагүй бол жишээ өгөгдлөөр ажиллах ба захиалга илгээхэд алдааны мессеж гарна.

## Хэрхэн ажилладаг вэ

```
Хөтөч ──fetch──▶ Express (server.js) ──mssql──▶ SQL Server (TungalagDB)
   ◀──JSON────                     ◀──мөрүүд──
```

| Хүсэлт | Юу хийдэг |
|---|---|
| `GET /api/products?type=sink` | `Products` + `ProductSpecs`-ийг JOIN хийж бараа буцаана |
| `POST /api/orders` | Шалгаад, үнийг DB-ээс авч, `Orders` + `OrderItems`-д нэг transaction-оор хадгална |
| `GET /api/orders` | Админ: бүх захиалга (`X-Admin-Key` толгой хэрэгтэй) |
| `PATCH /api/orders/:id` | Админ: төлөв солих (new, confirmed, installed, cancelled) |
| `GET /api/health` | Сервер ба DB ажиллаж байгаа эсэх |

**Хүснэгтүүд:** `Products` (1) ─< `ProductSpecs` (олон), `Orders` (1) ─< `OrderItems` (олон) >─ `Products` (1).
`OrderItems.UnitPrice` нь захиалах үеийн үнийг хадгалдаг. Дараа нь барааны үнэ өөрчлөгдсөн ч хуучин захиалгын дүн өөрчлөгдөхгүй.

**Аюулгүй байдал:**
- Хэрэглэгчээс ирсэн утга бүр `.input()`-ээр параметр болж явна. SQL мөрөнд шууд залгадаггүй тул SQL injection хийх боломжгүй.
- Үнийг frontend-ээс авдаггүй. Сервер барааны id-аар DB-ээс уншина.
- Frontend шалгасан ч сервер `validate.js`-ээр дахин шалгана.
- DB-ээс ирсэн текстийг frontend `esc()` эсвэл `textContent`-ээр харуулна (XSS).
- `.env` (нууц үг, админ түлхүүр) `.gitignore`-д байгаа тул GitLab руу явахгүй.

## Холболтын хоёр арга (.env → DB_AUTH)

1. **windows** (анхдагч): SSMS-д «Windows Authentication»-ээр ордогтой ижил. Нууц үг хэрэггүй. `msnodesqlv8` драйвер (Node 22+) ба «ODBC Driver 17/18 for SQL Server» хэрэгтэй.
2. **sql**: SQL login. `sql/create-login.sql`-ийн тайлбарыг дагана: mixed mode асаах, TCP/IP асаах, `tungalag_app` login үүсгэх. Дараа нь `.env`-д `DB_AUTH=sql`, `DB_USER`, `DB_PASSWORD`, `DB_PORT=1433` бичнэ.

## Алдаа гарвал

`npm run db:check` ажиллуулбал юу буруу байгааг монголоор хэлнэ.

| Мессеж | Шийдэл |
|---|---|
| SQL Server олдсонгүй | `services.msc`-д SQL Server Running эсэх. SSMS-ийн «Server name»-ийг `.env`-ийн DB_SERVER / DB_INSTANCE-д бичих |
| ODBC драйвер олдсонгүй | Microsoft «ODBC Driver 18 for SQL Server» суулгах |
| msnodesqlv8 суугаагүй | `node -v` 22-оос доош бол Node шинэчлэх, эсвэл SQL login арга |
| TungalagDB алга | `npm run db:setup` |

Тест: `npm test` (21 тест, SQL Server шаардлагагүй).
