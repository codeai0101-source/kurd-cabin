# ڕێبەری کارپێکردنی سێرڤەری Node.js و SQL Server بۆ پلاتفۆرمی کورد کەپر

ئەم بەشە بریتییە لە سێرڤەری تەواوی Backend بۆ بەستنەوەی پلاتفۆرمی **کورد کەپر** بە بنکەدراوەی فەرمی **Microsoft SQL Server**.

---

## 🛠️ پێداویستییەکان

1. **Node.js** (وەشانی 18 یان 20 یان نوێتر)  
   دایبەزێنە لە: [nodejs.org](https://nodejs.org)
2. **Microsoft SQL Server** و **SSMS (SQL Server Management Studio)**  
   دایبەزێنە لە: [microsoft.com/sql-server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads)

---

## 📋 هەنگاوەکانی دامەزراندن و کارپێکردن

### هەنگاوی ١: دروستکردنی خشتەکان لە SQL Server
1. بەرنامەی **SQL Server Management Studio (SSMS)** بکەرەوە.
2. پەیوەندی ببەستە بە سێرڤەرەکەت (Connect).
3. فایلی `schema.sql` بکەرەوە لە ناو فۆڵدەری `server`.
4. دوگمەی **Execute (یان F5)** دابگرە.  
   هەموو خشتەکان (`Cabins`, `Owners`, `Bookings`, `StudentSettings`) بە داتای سەرەتایی کوردی دروست دەبن.

---

### هەنگاوی ٢: ڕێکخستنی زانیاری سێرڤەر
فایلی `.env` لە ناو فۆڵدەری `server` بکەرەوە و وشەی نهێنی و ناوی سێرڤەری خۆت دابنێ:
```env
PORT=5000
DB_USER=sa
DB_PASSWORD=وشەی_نهێنی_خۆت
DB_SERVER=localhost
DB_DATABASE=KurdCabinDB
DB_PORT=1433
```

---

### هەنگاوی ٣: دابەزاندنی پاکێجەکان و دەستپێکردن
لە تێرمیناڵ (PowerShell یان CMD) بچۆ ناو فۆڵدەری `server` و بنووسە:

```powershell
cd server
npm install
npm start
```

کاتێک ئەم پەیامە دەبینیت، واتە هەموو شتێک ئامادەیە:
```
==================================================
🚀 سێرڤەری کورد کەپر دەستی پێکرد لەسەر پۆڕتی: 5000
🌐 لینکی کۆمپیوتەرەکەت: http://localhost:5000
✅ بەستنەوە بە Microsoft SQL Server بە سەرکەوتوویی ئەنجامدرا (KurdCabinDB)
==================================================
```

ئێستا ئەگەر برۆوسەرەکەت بکەیتەوە لەسەر `http://localhost:5000`، وێبسایتەکە ڕاستەوخۆ بە SQL Server دەبەسترێتەوە و نیشانەی سەوزی چالاکبوون دەردەکەوێت.
