/* SSMS дээр захиалгаа харах хэрэгтэй query-ууд.
   Хүссэн query-гээ тэмдэглээд F5 дарна. */
USE TungalagDB;
GO

-- 1. Бүх захиалга, шинэ нь эхэндээ
SELECT OrderId, CustomerName, Phone, District, InstallDate, Status, Total, CreatedAt
FROM dbo.Orders
ORDER BY OrderId DESC;

-- 2. Захиалга бүрийн бараа
SELECT o.OrderId, o.CustomerName, p.Name AS Product, i.Qty, i.UnitPrice, i.Qty * i.UnitPrice AS LineTotal
FROM dbo.Orders AS o
JOIN dbo.OrderItems AS i ON i.OrderId = o.OrderId
JOIN dbo.Products AS p ON p.ProductId = i.ProductId
ORDER BY o.OrderId DESC;

-- 3. Бараа бүрээр хэдэн ширхэг, хэдэн төгрөгийн борлуулалт (цуцалснаас бусад)
SELECT p.Name, SUM(i.Qty) AS Sold, SUM(i.Qty * i.UnitPrice) AS Revenue
FROM dbo.OrderItems AS i
JOIN dbo.Products AS p ON p.ProductId = i.ProductId
JOIN dbo.Orders AS o ON o.OrderId = i.OrderId
WHERE o.Status <> 'cancelled'
GROUP BY p.Name
ORDER BY Revenue DESC;

-- 4. Дүүрэг бүрийн захиалгын тоо
SELECT District, COUNT(*) AS Orders
FROM dbo.Orders
GROUP BY District
ORDER BY Orders DESC;

-- 5. Захиалгын төлөв солих (жишээ)
-- UPDATE dbo.Orders SET Status = 'confirmed' WHERE OrderId = 1001;
