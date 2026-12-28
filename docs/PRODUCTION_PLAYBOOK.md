# ڕێبەری ئەکادیمی بەستنەوە بۆ قۆناغی بازرگانی (Kurd Cabin Production Playbook)

ئەم ڕێبەرە بۆ یەکخستنی هەموو ژمارەکان لەسەر **`07708425532`**، گرێبەستی بازرگانی پارەدان (**FIB / FastPay / ZainCash**)، پشتڕاستکردنەوەی ژمارە بە **OTP**، خێراکردنی میدیا و **CDN**، و بڵاوکردنەوەی **Android APK** بەبێ ستۆر ئامادە کراوە.

---

## ١. یەکخستنی ژمارەی مۆبایل و WhatsApp Business (`07708425532`)

- هەموو بەشەکانی پرۆژە (`index.html`, `js/data.js`, `js/app.js`, `js/bot.js`, `js/translations.js`, `database/`, `server/`, `api/config.php`) لەسەر تاکە ژمارەی فەرمییەکەت یەکخراون:
  - فۆرماتی ناوخۆیی: `07708425532` / `0770 842 5532`
  - فۆرماتی نێودەوڵەتی / WhatsApp API: `+964 770 842 5532` / `9647708425532`
- داتابەیسی `localStorage` بە شێوەی خۆکار لە کاتی کردنەوەی ماڵپەڕ (`migrateOfficialPhoneNumber()`) هەر ژمارەیەکی نموونەیی کۆن دەگۆڕێت بۆ `07708425532`.

---

## ٢. گرێبەستی بازرگانی و بەستنەوەی دەروازەکانی پارەدان (FIB / FastPay / ZainCash)

### فایلە ئامادەکراوەکان لە پرۆژەدا
- PHP + MySQL: [`api/payments.php`](../api/payments.php) و [`api/index.php`](../api/index.php) (`POST /payments/initiate`, `POST /payments/webhook`, `GET /payments/status`)
- Node.js + SQL Server: [`server/routes/payments.js`](../server/routes/payments.js) و [`server/server.js`](../server/server.js)
- خشتەی داتابەیس: `payment_transactions` لە [`database/kurdcabin_mysql.sql`](../database/kurdcabin_mysql.sql) و `PaymentTransactions` لە [`server/schema.sql`](../server/schema.sql)

### ڕێکارە فەرمییەکانی گرێبەست
| دەروازە | بەڵگەنامە پێویستەکان | تایبەتمەندی API | تێبینی |
| --- | --- | --- | --- |
| **First Iraqi Bank (FIB)** | کارتی نیشتمانی + ئەژماری بازرگانی + ناوی پڕۆژە/دۆمێن | OAuth2 (`FIB_CLIENT_ID`, `FIB_CLIENT_SECRET`) + Webhook | لە `api/payments.php` پشتگیری ڕاستەوخۆی تێدایە |
| **FastPay Business** | ناسنامەی بازرگان + زانیاری دۆمێن و URLی Callback | `FASTPAY_STORE_ID` + `FASTPAY_STORE_PASSWORD` | ئاسانترین بۆ پارەدانی خێرا لە هەرێمی کوردستان |
| **ZainCash Merchant** | مۆڵەتی بازرگانی یان ئەژماری کارساز | `ZAINCASH_MERCHANT_ID` + `ZAINCASH_SECRET` (JWT HS256) | گونجاو بۆ گەشتیارانی بەغدا و ناوەڕاست/باشوور |

### چالاککردنی کلیلەکان لە `api/config.php`
1. سەرەتا `PAYMENT_WEBHOOK_SECRET` بگۆڕە بۆ کلیلێکی بەهێز و تایبەت.
2. دوای وەرگرتنی کلیلەکان لە FIB/FastPay/ZainCash، لە [`api/config.php`](../api/config.php) پڕیان بکەرەوە:
   - `FIB_ENV = 'prod'`, `FIB_CLIENT_ID`, `FIB_CLIENT_SECRET`
   - `FASTPAY_ENV = 'prod'`, `FASTPAY_STORE_ID`, `FASTPAY_STORE_PASSWORD`
   - `ZAINCASH_ENV = 'prod'`, `ZAINCASH_MERCHANT_ID`, `ZAINCASH_SECRET`, `ZAINCASH_MSISDN = '9647708425532'`
   - لینکی Webhook بۆ بانکەکە بنێرە:
     `https://kurdcabin.infinityfreeapp.com/api/index.php/payments/webhook`
3. هەموو داواکارییەکی Webhook بە **HMAC-SHA256** (`X-KurdCabin-Signature`) و **Idempotency** (`UNIQUE provider_tx_id`) دەپارێزرێت تا پارە دووجار تۆمار نەکرێت.
4. **ئەگەر هێشتا گرێبەستت واژوو نەکردووە:** سیستەمەکە بە شێوەی خۆکار لە دۆخی `manual_whatsapp_fallback` کار دەکات و ڕاستەوخۆ گەشتیار دەنێرێت بۆ واتسئەپ بزنزەکەت (`07708425532`).

---

## ٣. پشتڕاستکردنەوەی ژمارەی مۆبایل بە OTP (Meta WhatsApp Cloud API)

### چۆن کار دەکات؟
- لەناو فۆرمی حجزکردن دوگمەی **«🔐 ناردنی کۆدی OTP»** و خانەی ٦ ژمارەیی دانراوە (`#booking-otp-panel`).
- لە داشبۆردی ئەدمین (`#setting-require-otp`) دەتوانیت بڕیار بدەیت کە OTP **ئارەزوومەندانە** بێت یان **ناچاری** پێش تەواوکردنی حجزکردن.
- کاتی نەبوونی کلیلەکانی Meta Cloud API، سیستەمەکە کۆدێکی پشتڕاستکردنەوەی خێرا و لینکی ڕاستەوخۆی WhatsApp Business (`07708425532`) دەدات بە گەشتیار، تا بەبێ تێچووی SMS کارەکە بەردەوام بێت.

### هەنگاوەکانی بەستنەوەی فەرمی Meta WhatsApp Cloud API (بێ تێچووی SMS)
1. لە [Meta for Developers](https://developers.facebook.com/) ئەپێکی **Business** دروست بکە.
2. بەشی **WhatsApp** زیاد بکە و ژمارەی **`+964 770 842 5532`** پشتڕاست بکەرەوە.
3. قالبێکی پەیام (Template) بە جۆری `AUTHENTICATION` دروست بکە بۆ ناردنی کۆدی ٦ ژمارەیی.
4. لە `api/config.php` ئەم کلیلانە پڕ بکەرەوە:
   - `WA_PHONE_NUMBER_ID`
   - `WA_ACCESS_TOKEN`
   - `WA_VERIFY_TOKEN`
   - `ADMIN_WHATSAPP_NUMBER` (`9647708425532`)
5. بۆ ناردنی ڕاستەوخۆ لەناو PHP/Node.js، Endpointی `POST /api/auth/otp/send` خۆی پەیامی OTP دەنێرێت و بە **60 چرکە Cooldown** پارێزراوە.

---

## ٤. میدیا و CDN (خێراکردنی وێنە و کەمکردنەوەی تێچوو)

### فایلە جێبەجێکراوەکان
- [`js/media-cdn.js`](../js/media-cdn.js):
  - گۆڕینی خۆکاری وێنەکانی Unsplash بۆ فۆرماتی سووکی **WebP** (`fm=webp&auto=format&q=80`).
  - پشتگیری ڕاستەوخۆی **Cloudinary** (`f_auto,q_auto,w_...`) و **Cloudflare R2**.
  - پاراستنی UI لە وێنەی شکاو بە Fallback SVGی مۆدێرن.
- [`.htaccess`](../.htaccess):
  - چالاککردنی **Gzip (`mod_deflate`)** و **Browser Caching (`mod_expires`)**.
  - ناساندنی MIME Type بۆ `.apk` (`application/vnd.android.package-archive`).
- [`api/index.php`](../api/index.php):
  - ئەپلۆدی وێنە (`POST /upload`) پشتگیری ڕاستەوخۆی Cloudinary و Cloudflare R2ی تێدایە.

### پێشنیاری بێبەرامبەر و پرۆفیشناڵ
1. **Cloudflare Free Plan:** دۆمێنە تایبەتەکەت ببەستەرەوە بە Cloudflare بۆ SSL و CDN و پاراستن لە DDoS (تێچوو: \$0).
2. **Cloudinary Free (25GB/مانگ) یان Cloudflare R2 (10GB بێبەرامبەر):** هەموو وێنە و ڤیدیۆکانی ڕیلزی کەپرەکان لە دەرەوەی InfinityFree دابنێ و لە `api/config.php` `CDN_PROVIDER` دابنێ بە `'cloudinary'` یان `'r2'`.

---

## ٥. بڵاوکردنەوەی Android APK بەبێ ستۆر (Sideload Distribution)

چونکە ناتەوێت جارێ لە Google Play Store بڵاوی بکەیتەوە، دوو ڕێگەی زۆر پاکمان بۆ ئامادە کردوویت:

### ڕێگەی ١ (پێشنیارکراو و بێبەرامبەر): GitHub Actions
- فایلی [`.github/workflows/build-apk.yml`](../.github/workflows/build-apk.yml) ئامادەیە.
- پرۆژەکە بخەرە سەر GitHub (تەنانەت ڕیپۆزیتۆری **Private**یش بێت).
- بچۆ بەشی **Actions → Build Kurd Cabin Android APK → Run workflow**.
- دوای ~3 خولەک فایلی `kurd-cabin-android-apk.zip` دابەزێنە کە `kurd-cabin.apk` و فایلەکەی `SHA-256`ی تێدایە.

### ڕێگەی ٢: دروستکردن لەسەر کۆمپیوتەرەکەی خۆت (ئەگەر Android Studio هەبێت)
```powershell
cd mobile-apk
.\build-apk.ps1
```
فایلەکە خۆی لە `downloads\kurd-cabin.apk` پاشەکەوت دەبێت.

### ڕێگەی ٣: خێراترین ڕێگا بەبێ کۆد
- ماڵپەڕەکە بخەرە سەر [PWABuilder.com](https://www.pwabuilder.com/) → ناونیشانی `https://kurdcabin.infinityfreeapp.com/` بنووسە → **Package for Stores → Android (Other / APK)**.

### دانانی APK بۆ دابەزاندنی ڕاستەوخۆ لە ماڵپەڕەکەت
- فایلی `kurd-cabin.apk` لە `htdocs/downloads/kurd-cabin.apk` دابنێ (فایلی [`downloads/.htaccess`](../downloads/.htaccess) خۆی داونلۆدەکە دەکاتە فەرمی).
- **تێبینی گرنگ بۆ InfinityFree:** InfinityFree سنووری **10MB**ی هەیە بۆ هەر فایلێک. ئەگەر قەبارەی APK لە 10MB زیاتر بوو، لە **GitHub Releases** یان **Cloudflare R2** دایبنێ و لینکە ڕاستەوخۆکەی (`https://...`) بخەرە ناو **داشبۆردی ئەدمین → لینکی دابەزاندنی APK (`#setting-apk-url`)**.
- کاتێک بەکارهێنەری Android کلیک لە «دابەزاندنی ئەپ» دەکات، دوگمەی **دابەزاندنی APK** و ڕێنمایی **Install unknown apps** بە شێوەی خۆکار لە مۆداڵەکەدا پیشان دەدرێت.

---

## ٦. لیستی ئەپلۆد بۆ InfinityFree (`htdocs/`)

ئەم فایلانە لە سێرڤەردا نوێ بکەرەوە:
- `index.html`, `sw.js`, `.htaccess`
- `css/tripal-theme.css`
- `js/data.js`, `js/api.js`, `js/media-cdn.js`, `js/app.js`, `js/pwa.js`, `js/bot.js`, `js/translations.js`, `js/tripal-features.js`
- `api/config.php`, `api/payments.php`, `api/index.php`
- `downloads/.htaccess`, `downloads/README.txt` (دواتر `downloads/kurd-cabin.apk`)
- **MySQL (phpMyAdmin):** تەنها ئەم خشتە نوێیەی `payment_transactions` لە [`database/kurdcabin_mysql.sql`](../database/kurdcabin_mysql.sql) جێبەجێ بکە.
