/* ============================================================
   Тунгалаг ус цэвэршүүлэгч: өгөгдлийн сан
   Ажиллуулах:  npm run db:setup
            эсвэл SSMS: File > Open > энэ файл > Execute (F5)
   Дахин ажиллуулж болно: хүснэгт байвал дахин үүсгэхгүй,
   захиалгыг устгахгүй, зөвхөн барааны мэдээллийг шинэчилнэ.
   ============================================================ */

IF DB_ID(N'TungalagDB') IS NULL
    CREATE DATABASE TungalagDB;
GO

USE TungalagDB;
GO

/* ---------- Бараа ---------- */
IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
CREATE TABLE dbo.Products (
    ProductId       VARCHAR(20)   NOT NULL CONSTRAINT PK_Products PRIMARY KEY,
    Type            VARCHAR(10)   NOT NULL CONSTRAINT CK_Products_Type CHECK (Type IN ('sink', 'counter', 'jug', 'part')),
    Name            NVARCHAR(100) NOT NULL,          -- NVARCHAR: кирилл үсэг (Ө, Ү) зөв хадгалагдана
    Description     NVARCHAR(400) NOT NULL,
    Price           INT           NOT NULL CONSTRAINT CK_Products_Price CHECK (Price > 0),
    YearlyCost      INT           NULL,              -- RO: жилд шүүлтүүр солих зардал
    CartridgeLiters INT           NULL,              -- сав: 1 картридж хэдэн литр шүүдэг
    CartridgePrice  INT           NULL,              -- сав: 1 картриджийн үнэ
    SortOrder       INT           NOT NULL CONSTRAINT DF_Products_Sort DEFAULT 0,
    IsActive        BIT           NOT NULL CONSTRAINT DF_Products_Active DEFAULT 1
);
GO

/* ---------- Барааны шинж чанар (нэг бараа олон мөр) ---------- */
IF OBJECT_ID(N'dbo.ProductSpecs', N'U') IS NULL
CREATE TABLE dbo.ProductSpecs (
    ProductId VARCHAR(20)   NOT NULL CONSTRAINT FK_ProductSpecs_Products REFERENCES dbo.Products (ProductId) ON DELETE CASCADE,
    Position  TINYINT       NOT NULL,
    SpecText  NVARCHAR(100) NOT NULL,
    CONSTRAINT PK_ProductSpecs PRIMARY KEY (ProductId, Position)
);
GO

/* ---------- Захиалга ---------- */
IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
CREATE TABLE dbo.Orders (
    OrderId      INT IDENTITY(1001, 1) NOT NULL CONSTRAINT PK_Orders PRIMARY KEY,
    CustomerName NVARCHAR(100) NOT NULL,
    Phone        VARCHAR(8)    NOT NULL CONSTRAINT CK_Orders_Phone CHECK (Phone LIKE '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'),
    District     NVARCHAR(40)  NOT NULL,
    InstallDate  DATE          NULL,
    Note         NVARCHAR(500) NULL,
    Status       VARCHAR(20)   NOT NULL CONSTRAINT DF_Orders_Status DEFAULT 'new'
                               CONSTRAINT CK_Orders_Status CHECK (Status IN ('new', 'confirmed', 'installed', 'cancelled')),
    Total        INT           NOT NULL CONSTRAINT CK_Orders_Total CHECK (Total >= 0),
    CreatedAt    DATETIME2(0)  NOT NULL CONSTRAINT DF_Orders_Created DEFAULT SYSDATETIME()
);
GO

/* ---------- Захиалгын мөр: аль бараа, хэдийг, ЯМАР ҮНЭЭР ---------- */
IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
CREATE TABLE dbo.OrderItems (
    OrderId   INT         NOT NULL CONSTRAINT FK_OrderItems_Orders REFERENCES dbo.Orders (OrderId) ON DELETE CASCADE,
    ProductId VARCHAR(20) NOT NULL CONSTRAINT FK_OrderItems_Products REFERENCES dbo.Products (ProductId),
    Qty       INT         NOT NULL CONSTRAINT CK_OrderItems_Qty CHECK (Qty BETWEEN 1 AND 20),
    UnitPrice INT         NOT NULL CONSTRAINT CK_OrderItems_Price CHECK (UnitPrice > 0),  -- захиалах үеийн үнэ
    CONSTRAINT PK_OrderItems PRIMARY KEY (OrderId, ProductId)
);
GO

/* ---------- Барааны өгөгдөл: байвал шинэчилнэ, байхгүй бол нэмнэ ---------- */
MERGE dbo.Products AS t
USING (VALUES
    ('ro5', 'sink',    N'Тунгалаг RO-5',          N'Гэр бүлд зориулсан үндсэн загвар. Угаалтуурын доор суулгаж, тусдаа цоргоор ундны ус гаргана.', 890000,  260000, NULL, NULL, 1),
    ('ro7', 'sink',    N'Тунгалаг RO-7 Минерал',  N'RO-5 дээр эрдэсжүүлэгч болон хэт ягаан туяаны (UV) ариутгалын шат нэмсэн.',                    1290000, 330000, NULL, NULL, 2),
    ('t4',  'counter', N'Тунгалаг Ширээ T-4',     N'Шугамд холбох шаардлагагүй. Дээд савандаа ус хийгээд залгуурт залгахад л болно.',             690000,  200000, NULL, NULL, 3),
    ('jug', 'jug',     N'Шүүлтүүртэй сав 3.5 л',  N'Хлор, үнэр, амтыг сайжруулах хамгийн хялбар шийдэл. Шохойжилт, хүнд металлыг бүрэн шүүхгүй.', 59000,   NULL,   150,  8000, 4),
    ('kit', 'part',    N'Солих шүүлтүүрийн багц', N'RO-5, RO-7 загварын эхний гурван шатны картридж. 6 сар тутам солино.',                        85000,   0,      NULL, NULL, 5)
) AS s (ProductId, Type, Name, Description, Price, YearlyCost, CartridgeLiters, CartridgePrice, SortOrder)
ON t.ProductId = s.ProductId
WHEN MATCHED THEN
    UPDATE SET Type = s.Type, Name = s.Name, Description = s.Description, Price = s.Price,
               YearlyCost = s.YearlyCost, CartridgeLiters = s.CartridgeLiters,
               CartridgePrice = s.CartridgePrice, SortOrder = s.SortOrder, IsActive = 1
WHEN NOT MATCHED THEN
    INSERT (ProductId, Type, Name, Description, Price, YearlyCost, CartridgeLiters, CartridgePrice, SortOrder)
    VALUES (s.ProductId, s.Type, s.Name, s.Description, s.Price, s.YearlyCost, s.CartridgeLiters, s.CartridgePrice, s.SortOrder);
GO

DELETE FROM dbo.ProductSpecs;
INSERT INTO dbo.ProductSpecs (ProductId, Position, SpecText) VALUES
    ('ro5', 1, N'5 шат, урвуу осмос'),
    ('ro5', 2, N'Хоногт 190 литр'),
    ('ro5', 3, N'12 литрийн нөөц сав'),
    ('ro7', 1, N'7 шат, эрдэсжүүлэгч, UV'),
    ('ro7', 2, N'Хоногт 300 литр'),
    ('ro7', 3, N'12 литрийн нөөц сав'),
    ('t4',  1, N'4 шат, урвуу осмос'),
    ('t4',  2, N'5 литрийн сав'),
    ('t4',  3, N'Түрээсийн байранд тохиромжтой'),
    ('jug', 1, N'Нүүрсэн картридж'),
    ('jug', 2, N'1 картридж 150 литр орчим'),
    ('jug', 3, N'Хөргөгчинд багтана'),
    ('kit', 1, N'PP, GAC, CTO гурван ширхэг'),
    ('kit', 2, N'Бүх RO загварт тохирно');
GO

/* ---------- Шалгах ---------- */
SELECT ProductId, Name, Price FROM dbo.Products ORDER BY SortOrder;
SELECT COUNT(*) AS OrderCount FROM dbo.Orders;
GO
