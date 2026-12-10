/* Зөвхөн DB_AUTH=sql (SQL login) ашиглах үед хэрэгтэй.
   Windows нэвтрэлт ажиллаж байвал энэ файлыг АЛГАСНА.

   Өмнө нь:
   1. SSMS: сервер дээр баруун товч > Properties > Security >
      "SQL Server and Windows Authentication mode" сонгоод OK.
   2. SQL Server Configuration Manager > SQL Server Network Configuration >
      Protocols for <instance> > TCP/IP > Enabled. IPAll-д TCP Port = 1433.
   3. SQL Server үйлчилгээг Restart хийнэ.
   4. setup.sql-ийг эхлээд ажиллуулна (TungalagDB үүснэ).

   Нууц үгийг сольж, .env-ийн DB_PASSWORD-д ижил утгыг бичнэ. */

USE master;
IF SUSER_ID(N'tungalag_app') IS NULL
    CREATE LOGIN tungalag_app WITH PASSWORD = N'Tungalag_2026!', CHECK_POLICY = OFF, DEFAULT_DATABASE = TungalagDB;
GO

USE TungalagDB;
IF USER_ID(N'tungalag_app') IS NULL
    CREATE USER tungalag_app FOR LOGIN tungalag_app;
-- sa биш: зөвхөн унших, бичих эрх (хамгийн бага эрхийн зарчим)
ALTER ROLE db_datareader ADD MEMBER tungalag_app;
ALTER ROLE db_datawriter ADD MEMBER tungalag_app;
GO
