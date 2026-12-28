-- ============================================================
-- کورد کەپر (Kurd Cabin) - سکریپتی دروستکردنی بنکەدراوەی SQL Server
-- Database Name: KurdCabinDB
-- کۆدکردن: UTF-8 / NCHAR & NVARCHAR بۆ پشتیوانی تەواوی زمانی کوردی
-- ============================================================

-- ١. دروستکردنی بنکەدراوە ئەگەر بوونی نەبێت
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'KurdCabinDB')
BEGIN
    CREATE DATABASE KurdCabinDB COLLATE Arabic_100_CI_AS;
END
GO

USE KurdCabinDB;
GO

-- ٢. سڕینەوەی خشتەکان ئەگەر پێشتر هەبن (بۆ پاککردنەوە و دووبارە ڕێکخستنەوە)
IF OBJECT_ID('Bookings', 'U') IS NOT NULL DROP TABLE Bookings;
IF OBJECT_ID('CabinRules', 'U') IS NOT NULL DROP TABLE CabinRules;
IF OBJECT_ID('CabinAmenities', 'U') IS NOT NULL DROP TABLE CabinAmenities;
IF OBJECT_ID('Cabins', 'U') IS NOT NULL DROP TABLE Cabins;
IF OBJECT_ID('Owners', 'U') IS NOT NULL DROP TABLE Owners;
IF OBJECT_ID('StudentSettings', 'U') IS NOT NULL DROP TABLE StudentSettings;
GO

-- ============================================================
-- ٣. خشتەی خاوەن کەپرەکان (Owners Table)
-- ============================================================
CREATE TABLE Owners (
    id VARCHAR(50) PRIMARY KEY,
    name NVARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password NVARCHAR(255) NOT NULL,
    region NVARCHAR(100) NOT NULL,
    fibAccount NVARCHAR(100) NULL,
    fastPayAccount NVARCHAR(100) NULL,
    totalEarnings DECIMAL(18, 2) DEFAULT 0,
    hostedGuestsCount INT DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 5.0,
    status VARCHAR(20) DEFAULT 'active',
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- ============================================================
-- ٤. خشتەی کەپرەکان (Cabins Table)
-- ============================================================
CREATE TABLE Cabins (
    id VARCHAR(50) PRIMARY KEY,
    ownerId VARCHAR(50) NOT NULL,
    name NVARCHAR(200) NOT NULL,
    region NVARCHAR(100) NOT NULL,
    governorate NVARCHAR(100) NOT NULL,
    waterFeature NVARCHAR(150) NULL,
    price DECIMAL(18, 2) NOT NULL,
    capacity INT NOT NULL,
    rating DECIMAL(3, 2) DEFAULT 5.0,
    reviewsCount INT DEFAULT 0,
    isVip BIT DEFAULT 0,
    image NVARCHAR(1000) NOT NULL,
    gallery NVARCHAR(MAX) NULL, -- JSON string کە وێنەکانی گەلەری تێدایە
    description NVARCHAR(MAX) NOT NULL,
    coordinates VARCHAR(100) NULL,
    locationUrl NVARCHAR(1000) NULL,
    locationDescription NVARCHAR(MAX) NULL,
    status VARCHAR(20) DEFAULT 'active',
    createdAt DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_Cabins_Owners FOREIGN KEY (ownerId) REFERENCES Owners(id) ON DELETE CASCADE
);
GO

-- ============================================================
-- ٥. تایبەتمەندی و خزمەتگوزاری کەپرەکان (Cabin Amenities)
-- ============================================================
CREATE TABLE CabinAmenities (
    id INT IDENTITY(1,1) PRIMARY KEY,
    cabinId VARCHAR(50) NOT NULL,
    amenityName NVARCHAR(150) NOT NULL,
    CONSTRAINT FK_Amenities_Cabins FOREIGN KEY (cabinId) REFERENCES Cabins(id) ON DELETE CASCADE
);
GO

-- ============================================================
-- ٦. یاسا و ڕێنماییەکانی کەپر (Cabin Rules)
-- ============================================================
CREATE TABLE CabinRules (
    id INT IDENTITY(1,1) PRIMARY KEY,
    cabinId VARCHAR(50) NOT NULL,
    ruleText NVARCHAR(500) NOT NULL,
    CONSTRAINT FK_Rules_Cabins FOREIGN KEY (cabinId) REFERENCES Cabins(id) ON DELETE CASCADE
);
GO

-- ============================================================
-- ٧. خشتەی حجزەکان (Bookings Table)
-- ============================================================
CREATE TABLE Bookings (
    id VARCHAR(50) PRIMARY KEY,
    cabinId VARCHAR(50) NOT NULL,
    cabinName NVARCHAR(200) NOT NULL,
    cabinRegion NVARCHAR(100) NOT NULL,
    customerName NVARCHAR(150) NOT NULL,
    customerPhone VARCHAR(20) NOT NULL,
    guestsCount INT NOT NULL,
    bookingDate DATE NOT NULL,
    totalPrice DECIMAL(18, 2) NOT NULL,
    studentCommission DECIMAL(18, 2) NOT NULL,
    ownerRemainder DECIMAL(18, 2) NOT NULL,
    paymentMethod NVARCHAR(50) NOT NULL,
    paymentStatus NVARCHAR(50) DEFAULT N'چاوەڕوانی پەسەندکردن',
    notes NVARCHAR(MAX) NULL,
    createdAt DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_Bookings_Cabins FOREIGN KEY (cabinId) REFERENCES Cabins(id),
    CONSTRAINT UQ_Bookings_CabinDate UNIQUE (cabinId, bookingDate)
);
GO

-- ============================================================
-- ٨. خشتەی ڕێکخستنی بەڕێوەبەر / داهاتی خوێندکار (Student Settings)
-- ============================================================
CREATE TABLE StudentSettings (
    id INT PRIMARY KEY DEFAULT 1,
    studentName NVARCHAR(150) NOT NULL,
    university NVARCHAR(150) NOT NULL,
    adminPin VARCHAR(50) NOT NULL,
    fastPayNumber VARCHAR(50) NOT NULL,
    fibAccount NVARCHAR(100) NOT NULL,
    zainCashNumber VARCHAR(50) NOT NULL,
    commissionPerBooking DECIMAL(18, 2) DEFAULT 5000,
    vipSubscriptionPrice DECIMAL(18, 2) DEFAULT 25000,
    updatedAt DATETIME DEFAULT GETDATE()
);
GO

-- ============================================================
-- ٩. خشتەی هەڵسەنگاندنەکان (Reviews Table)
-- ============================================================
CREATE TABLE Reviews (
    id VARCHAR(50) PRIMARY KEY,
    cabinId VARCHAR(50) NOT NULL,
    customerName NVARCHAR(150) NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment NVARCHAR(MAX) NOT NULL,
    createdAt DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_Reviews_Cabins FOREIGN KEY (cabinId) REFERENCES Cabins(id) ON DELETE CASCADE
);
GO

-- ============================================================
-- ١٠. خشتەی نامەکانی بۆت و واتسئەپ (BotInquiries Table)
-- ============================================================
CREATE TABLE BotInquiries (
    id VARCHAR(64) PRIMARY KEY,
    senderName NVARCHAR(150) NOT NULL,
    senderPhone VARCHAR(30) NULL,
    channel VARCHAR(20) NOT NULL DEFAULT 'web',
    message NVARCHAR(MAX) NOT NULL,
    botReply NVARCHAR(MAX) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new',
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- ============================================================
-- ١١. خشتەی چاودێریکردنی هەڵەکان (ErrorLogs Table)
-- ============================================================
CREATE TABLE ErrorLogs (
    id NVARCHAR(64) PRIMARY KEY,
    level NVARCHAR(20) NOT NULL DEFAULT 'error',
    message NVARCHAR(1000) NOT NULL,
    source NVARCHAR(300) NULL,
    userAgent NVARCHAR(300) NULL,
    createdAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO

-- ============================================================
-- ١٢. خشتەی مامەڵە داراییەکانی پارەدانی ئۆنلاین (PaymentTransactions Table)
-- ============================================================
CREATE TABLE PaymentTransactions (
    id NVARCHAR(64) PRIMARY KEY,
    bookingId VARCHAR(64) NOT NULL,
    provider VARCHAR(20) NOT NULL DEFAULT 'manual',
    providerTxId VARCHAR(120) NULL,
    amountIqd DECIMAL(14,2) NOT NULL DEFAULT 5000.00,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    rawPayload NVARCHAR(MAX) NULL,
    createdAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    updatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO

-- ============================================================
-- ٩. داتای سەرەتایی (Seed Initial Data)
-- ============================================================

-- ١. خاوەن کەپرە نموونەییەکان
INSERT INTO Owners (id, name, phone, password, region, fibAccount, fastPayAccount, totalEarnings, hostedGuestsCount, rating)
VALUES 
('owner-1', N'بەڕێوەبەری کورد کەپر (ژمارەی فەرمی)', '07708425532', '123', N'دووکان', 'FIB-9872-DUKAN', '07708425532', 360000, 68, 4.95);

-- ٢. ڕێکخستنی خوێندکار / بەڕێوەبەر
INSERT INTO StudentSettings (id, studentName, university, adminPin, fastPayNumber, fibAccount, zainCashNumber, commissionPerBooking, vipSubscriptionPrice)
VALUES (1, N'خوێندکاری زانکۆ (بەڕێوەبەری کورد کەپر)', N'زانکۆی کوردستان', '2026', '0770 842 5532', 'FIB-STUDENT-2026', '0770 842 5532', 5000, 25000);

-- ٣. کەپرەکان
INSERT INTO Cabins (id, ownerId, name, region, governorate, waterFeature, price, capacity, rating, reviewsCount, isVip, image, gallery, description, coordinates, locationUrl, locationDescription)
VALUES 
('kc-1', 'owner-1', N'کەپری شووشەیی سەر ئاوی دووکان #4', N'دووکان', N'سلێمانی', N'ئاوی قوڵ (گونجاو بۆ مەلەکردن)', 45000, 12, 4.9, 42, 1, 
 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
 '["https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80","https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1000&q=80"]',
 N'کەپرێکی دارینی بەرز لەسەر بەفراوی ڕووباری دووکان، خاوەنی بەردی تایبەت بە نوقمبوون لە ئاوەکە، کارەبای بەردەوام بۆ ساردکەرەوە و بەفرگر، مەنقەڵی گەورەی کەباب و مێزی خێزانی لەژێر سێبەری دارەکانی قەراغ ئاو.',
 '35.9333, 44.9500', 'https://www.google.com/maps/search/?api=1&query=35.9333,44.9500', N'ڕێگای سەرەکی دەریاچەی دووکان، لای ڕاستی بەنداوەکە، نزیک پردە شینەکە'),

('kc-2', 'owner-1', N'کەپری فێنکی سەر کانی کۆنەماس', N'کونە ماسی', N'سلێمانی', N'ئاوی کانی (تەنک و سەلامەت بۆ منداڵ)', 35000, 8, 4.8, 29, 0,
 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80',
 '["https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80"]',
 N'تایبەت بە خێزان! لەژێر سێبەری چنارە دێرینەکانی کونە ماسی، ئاوی کانی زوڵاڵ لە بەردەم قاچەکانتان دەڕوات، زۆر ئارام و خاوێن.',
 '35.7867, 45.4111', 'https://www.google.com/maps/search/?api=1&query=35.7867,45.4111', N'شارباژێڕ، سەر ڕێگای کونە ماسی، ناو باخەکانی بەرامبەر پردە کۆنەکە'),

('kc-3', 'owner-1', N'سەرکۆی تاڤگەی بێخاڵ VIP', N'بێخاڵ', N'هەولێر', N'دیمەنی تاڤگە و تەمی فێنک', 60000, 15, 5.0, 56, 1,
 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80',
 '["https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80"]',
 N'سەرکۆیەکی گەورەی پلە یەک ڕێک بەرامبەر دڵۆپە بەفرینەکانی تاڤگەی بێخاڵ لە سۆران. خزمەتگوزاری تایبەتی هێنانی کەباب و ماسی و چای خەڵووز.',
 '36.6186, 44.4961', 'https://www.google.com/maps/search/?api=1&query=36.6186,44.4961', N'سۆران، سەیرانگای بێخاڵ، ڕیزی دووەمی سەرکۆکانی کەنار تاڤگە');

-- ٤. تایبەتمەندییەکان
INSERT INTO CabinAmenities (cabinId, amenityName) VALUES
('kc-1', N'کەپری سەر ئاو'), ('kc-1', N'سایەبان و دارین'), ('kc-1', N'مەنقەڵ و ئامێری کەباب'), ('kc-1', N'کارەبای ۲۲۰ ڤۆڵت'), ('kc-1', N'شوێنی مەلەکردن'), ('kc-1', N'پارکینیگی تایبەت'),
('kc-2', N'کانی سروشتی'), ('kc-2', N'گونجاو بۆ منداڵ'), ('kc-2', N'سێبەری چنار'), ('kc-2', N'مەنقەڵ و ئامێری کەباب'), ('kc-2', N'دەستشۆر و ئاودەست'),
('kc-3', N'کەپری سەر ئاو'), ('kc-3', N'دیمەنی تاڤگە'), ('kc-3', N'خزمەتگوزاری VIP'), ('kc-3', N'مەنقەڵ و ئامێری کەباب'), ('kc-3', N'کارەبای ۲۲۰ ڤۆڵت');

-- ٥. یاساکان
INSERT INTO CabinRules (cabinId, ruleText) VALUES
('kc-1', N'پاراستنی پاکوخاوێنی شوێنەکە و ژینگە ئەرکی هەمووانە'),
('kc-1', N'کاتی وەرگرتنی کەپر: ٨:٠٠ی بەیانی تا ٧:٣٠ی ئێوارە'),
('kc-1', N'هاوڕێیەتی کردنی منداڵ لە ناو ئاو بە هێلەکی رزگاربوون پێویستە'),
('kc-2', N'تەنها تایبەتە بە خێزان'),
('kc-2', N'کاتی وەرگرتن: ٨:٣٠ی بەیانی تا ٧:٠٠ی ئێوارە'),
('kc-3', N'کاتی وەرگرتن: ٩:٠٠ی بەیانی تا ٨:٠٠ی شەو'),
('kc-3', N'تکایە پاشماوەکان لە زبڵدانی تایبەت فڕێ بدرێن');

-- ٦. حجزە نموونەییەکان
INSERT INTO Bookings (id, cabinId, cabinName, cabinRegion, customerName, customerPhone, guestsCount, bookingDate, totalPrice, studentCommission, ownerRemainder, paymentMethod, paymentStatus, notes)
VALUES 
('KC-RES-101', 'kc-1', N'کەپری شووشەیی سەر ئاوی دووکان #4', N'دووکان', N'ئارام مەحموود', '07708425532', 8, '2026-06-18', 45000, 5000, 40000, 'FastPay', N'پەسەندکراو', N'بە خێزانەوە دێین، تکایە مەنقەڵی ئامادە بێت'),
('KC-RES-102', 'kc-2', N'کەپری فێنکی سەر کانی کۆنەماس', N'کونە ماسی', N'هێمن عەزیز', '07708425532', 6, '2026-06-19', 35000, 5000, 30000, 'کاش لە شوێنەکە', N'پەسەندکراو', N'تکایە شوێنی پارکینیگمان بۆ ڕابگرن');

-- ٧. هەڵسەنگاندنە نموونەییەکان
INSERT INTO Reviews (id, cabinId, customerName, rating, comment) VALUES
('rev-1', 'kc-1', N'دانا ئەحمەد', 5, N'شوێنەکە لە ڕاستیدا زۆر فێنک تر و جوانترە! ئاوی دووکان زۆر خاوێن بوو و کاک کاوەش زۆر بەڕێز بوو.'),
('rev-2', 'kc-1', N'شێنێ عوسمان', 5, N'کەپری شووشەییەکە زۆر تایبەتە بۆ خێزان. کارەبا بەردەوام بوو و مەنقەڵەکەش ئامادە کرابوو.'),
('rev-3', 'kc-2', N'بەهزاد ڕەزا', 5, N'ئاوی کانی کونە ماسی تەواو فێنکە و بۆ منداڵ زۆر سەلامەتە.'),
('rev-4', 'kc-3', N'کاروان سەلاح', 5, N'تاڤگەی بێخاڵ تەمی فێنکی هەیە لەم گەرمایەدا. کەپرەکە زۆر خاوێن بوو.');
GO

PRINT N'کورد کەپر: هەموو خشتەکان و داتاکانی سەرەتایی لە ناو KurdCabinDB بە سەرکەوتوویی دروستکران!';
GO
