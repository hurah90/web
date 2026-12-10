// Өгөгдлийн сантай ажиллах бүх SQL энд байна.
// Хэрэглэгчээс ирсэн утга бүрийг .input()-ээр ПАРАМЕТР болгож дамжуулна (SQL injection-оос хамгаална).
import { getPool } from './db.js';

const n = (v) => (v === null || v === undefined ? null : Number(v)); // msnodesqlv8 тоог мөрөөр буцааж болно

export function createRepo(connect = getPool) {
  return {
    async ping() {
      const { pool } = await connect();
      await pool.request().query('SELECT 1 AS ok');
      return true;
    },

    // Бараа + шинж чанарууд (specs). type өгвөл зөвхөн тэр төрөл.
    async listProducts(type = null) {
      const { sql, pool } = await connect();
      const req = pool.request();
      let where = 'WHERE p.IsActive = 1';
      if (type) {
        req.input('type', sql.VarChar(10), type);
        where += ' AND p.Type = @type';
      }
      const { recordset } = await req.query(`
        SELECT p.ProductId, p.Type, p.Name, p.Description, p.Price,
               p.YearlyCost, p.CartridgeLiters, p.CartridgePrice, s.Position, s.SpecText
        FROM dbo.Products AS p
        LEFT JOIN dbo.ProductSpecs AS s ON s.ProductId = p.ProductId
        ${where}
        ORDER BY p.SortOrder, p.ProductId, s.Position`);

      // Нэг бараа олон мөр (spec бүрт нэг) болж ирдэг тул нэгтгэнэ
      const byId = new Map();
      for (const r of recordset) {
        if (!byId.has(r.ProductId)) {
          byId.set(r.ProductId, {
            id: r.ProductId,
            type: r.Type,
            name: r.Name,
            desc: r.Description,
            price: n(r.Price),
            yearly: n(r.YearlyCost),
            perL: n(r.CartridgeLiters),
            cartP: n(r.CartridgePrice),
            specs: [],
          });
        }
        if (r.SpecText) byId.get(r.ProductId).specs.push(r.SpecText);
      }
      return [...byId.values()];
    },

    // Захиалгад байгаа барааны жинхэнэ үнийг өгөгдлийн сангаас авна: Map(id → { name, price })
    async getProducts(ids) {
      const { sql, pool } = await connect();
      const req = pool.request();
      const names = ids.map((id, i) => {
        req.input(`id${i}`, sql.VarChar(20), id);
        return `@id${i}`;
      });
      const { recordset } = await req.query(
        `SELECT ProductId, Name, Price FROM dbo.Products WHERE IsActive = 1 AND ProductId IN (${names.join(', ')})`,
      );
      return new Map(recordset.map((r) => [r.ProductId, { name: r.Name, price: n(r.Price) }]));
    },

    // Захиалга ба мөрүүдийг НЭГ transaction-д хадгална: аль нэг нь бүтэлгүйтвэл бүгд буцна
    async createOrder(order, lines) {
      const { sql, pool } = await connect();
      const tx = new sql.Transaction(pool);
      await tx.begin();
      try {
        const head = await new sql.Request(tx)
          .input('name', sql.NVarChar(100), order.name)
          .input('phone', sql.VarChar(8), order.phone)
          .input('district', sql.NVarChar(40), order.district)
          .input('installDate', sql.VarChar(10), order.installDate)
          .input('note', sql.NVarChar(500), order.note)
          .input('total', sql.Int, order.total)
          .query(`
            INSERT INTO dbo.Orders (CustomerName, Phone, District, InstallDate, Note, Total)
            OUTPUT INSERTED.OrderId, CONVERT(varchar(19), INSERTED.CreatedAt, 120) AS CreatedAt
            VALUES (@name, @phone, @district, CONVERT(date, @installDate, 23), @note, @total)`);
        const orderId = n(head.recordset[0].OrderId);

        for (const line of lines) {
          await new sql.Request(tx)
            .input('orderId', sql.Int, orderId)
            .input('productId', sql.VarChar(20), line.id)
            .input('qty', sql.Int, line.qty)
            .input('unitPrice', sql.Int, line.unitPrice)
            .query(`INSERT INTO dbo.OrderItems (OrderId, ProductId, Qty, UnitPrice)
                    VALUES (@orderId, @productId, @qty, @unitPrice)`);
        }
        await tx.commit();
        return { orderId, createdAt: head.recordset[0].CreatedAt };
      } catch (err) {
        await tx.rollback().catch(() => {});
        throw err;
      }
    },

    // Админд: бүх захиалга, шинэ нь эхэндээ
    async listOrders() {
      const { pool } = await connect();
      const { recordset } = await pool.request().query(`
        SELECT o.OrderId, o.CustomerName, o.Phone, o.District,
               CONVERT(varchar(10), o.InstallDate, 23) AS InstallDate,
               o.Note, o.Status, o.Total, CONVERT(varchar(19), o.CreatedAt, 120) AS CreatedAt,
               i.ProductId, p.Name AS ProductName, i.Qty, i.UnitPrice
        FROM dbo.Orders AS o
        LEFT JOIN dbo.OrderItems AS i ON i.OrderId = o.OrderId
        LEFT JOIN dbo.Products AS p ON p.ProductId = i.ProductId
        ORDER BY o.OrderId DESC, i.ProductId`);

      const orders = new Map();
      for (const r of recordset) {
        const id = n(r.OrderId);
        if (!orders.has(id)) {
          orders.set(id, {
            id,
            name: r.CustomerName,
            phone: r.Phone,
            district: r.District,
            installDate: r.InstallDate,
            note: r.Note,
            status: r.Status,
            total: n(r.Total),
            createdAt: r.CreatedAt,
            items: [],
          });
        }
        if (r.ProductId) {
          orders.get(id).items.push({ id: r.ProductId, name: r.ProductName, qty: n(r.Qty), unitPrice: n(r.UnitPrice) });
        }
      }
      return [...orders.values()];
    },

    async updateOrderStatus(id, status) {
      const { sql, pool } = await connect();
      const res = await pool.request()
        .input('id', sql.Int, id)
        .input('status', sql.VarChar(20), status)
        .query('UPDATE dbo.Orders SET Status = @status WHERE OrderId = @id');
      return res.rowsAffected[0] > 0;
    },
  };
}
