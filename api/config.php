<?php
// ============================================================
// Kurd Cabin - InfinityFree MySQL & Security Configuration
// ڕێنمایی: ئەم ٤ بەهایەی خوارەوە لە InfinityFree Control Panel وەربگرە و لێرە دایبنێ
// ============================================================

if (basename($_SERVER['PHP_SELF'] ?? '') === 'config.php') {
    http_response_code(403);
    exit('Forbidden');
}

// ١. زانیارییەکانی داتابەیسی MySQL لە InfinityFree (MySQL Databases)
define('DB_HOST', getenv('KC_DB_HOST') ?: 'sqlXXX.infinityfree.com'); // بۆ نموونە: sql305.infinityfree.com
define('DB_NAME', getenv('KC_DB_NAME') ?: 'if0_XXXXXXXX_kurdcabin_db'); // ناوی داتابەیس لە InfinityFree
define('DB_USER', getenv('KC_DB_USER') ?: 'if0_XXXXXXXX'); // ناوی بەکارهێنەری MySQL
define('DB_PASS', getenv('KC_DB_PASS') ?: 'REPLACE_WITH_YOUR_INFINITYFREE_MYSQL_PASSWORD');

// ٢. کلیلی نهێنی واژووکردنی تۆکن (HMAC-SHA256) - دڵنیابە لە گۆڕینی بۆ ڕشتەیەکی درێژی نهێنی
define('APP_SECRET', getenv('KC_APP_SECRET') ?: 'KurdCabin_2026_Change_This_Random_64Char_Secret_Key_!@#9988');

// ٣. وشەی نهێنی سەرەتایی ئەدمین ئەگەر هێشتا لە DB نەبوو (تکایە بیگۆڕە)
define('FALLBACK_ADMIN_PIN', 'Dhm@123');

// ٣.٥. ڕێکخستنەکانی Meta WhatsApp Cloud API (بۆ وەڵامدانەوەی ئۆتۆماتیکی و ئاگادارکردنەوەی ئەدمین)
// بۆ چالاککردن، بەهاکانی خوارەوە لە Meta for Developers وەربگرە و دایبنێ
define('WA_VERIFY_TOKEN', getenv('KC_WA_VERIFY_TOKEN') ?: 'KurdCabin_WA_Verify_2026');
define('WA_ACCESS_TOKEN', getenv('KC_WA_ACCESS_TOKEN') ?: 'REPLACE_WITH_META_PERMANENT_ACCESS_TOKEN');
define('WA_PHONE_NUMBER_ID', getenv('KC_WA_PHONE_NUMBER_ID') ?: 'REPLACE_WITH_META_PHONE_NUMBER_ID');
define('ADMIN_WHATSAPP_NUMBER', getenv('KC_ADMIN_WA_NUMBER') ?: '9647708425532'); // ژمارەی واتسئەپی خۆت بە بێ +

// ٣.٦. کلیلی خۆڕایی Google Gemini AI (ئارەزوومەندانە بۆ زیرەکترکردنی کوردبۆت)
// دەتوانیت بەخۆڕایی لە https://aistudio.google.com/apikey کلیلێک وەربگریت و لێرە دایبنێیت
define('GEMINI_API_KEY', getenv('KC_GEMINI_API_KEY') ?: '');

// ٣.٧. ڕێکخستنەکانی گیتوەی بازرگانی پارەدان (FIB / FastPay / ZainCash)
// دوای واژووکردنی گرێبەستی بازرگانی، کلیلە فەرمییەکان لێرە دابنێ
define('FIB_ENV', getenv('KC_FIB_ENV') ?: 'stage'); // 'stage' یان 'prod'
define('FIB_CLIENT_ID', getenv('KC_FIB_CLIENT_ID') ?: '');
define('FIB_CLIENT_SECRET', getenv('KC_FIB_CLIENT_SECRET') ?: '');

define('FASTPAY_ENV', getenv('KC_FASTPAY_ENV') ?: 'stage');
define('FASTPAY_STORE_ID', getenv('KC_FASTPAY_STORE_ID') ?: '');
define('FASTPAY_STORE_PASSWORD', getenv('KC_FASTPAY_STORE_PASSWORD') ?: '');

define('ZAINCASH_ENV', getenv('KC_ZAINCASH_ENV') ?: 'stage');
define('ZAINCASH_MERCHANT_ID', getenv('KC_ZAINCASH_MERCHANT_ID') ?: '');
define('ZAINCASH_MSISDN', getenv('KC_ZAINCASH_MSISDN') ?: '9647708425532');
define('ZAINCASH_SECRET', getenv('KC_ZAINCASH_SECRET') ?: '');

define('PAYMENT_WEBHOOK_SECRET', getenv('KC_PAYMENT_WEBHOOK_SECRET') ?: 'KurdCabin_Webhook_Change_This_Secret_2026');

// ٣.٨. ڕێکخستنەکانی میدیا و CDN (Cloudinary / Cloudflare R2)
define('CDN_PROVIDER', getenv('KC_CDN_PROVIDER') ?: 'local'); // 'local' | 'cloudinary' | 'r2'
define('CLOUDINARY_CLOUD_NAME', getenv('KC_CLOUDINARY_CLOUD') ?: '');
define('CLOUDINARY_UPLOAD_PRESET', getenv('KC_CLOUDINARY_PRESET') ?: '');
define('R2_PUBLIC_URL', getenv('KC_R2_PUBLIC_URL') ?: '');

// ٤. دۆمەینە ڕێگەپێدراوەکان (CORS)
define('ALLOWED_ORIGINS', [
    'https://kurdcabin.infinityfreeapp.com',
    'http://kurdcabin.infinityfreeapp.com',
    'http://localhost:5000',
    'http://localhost:3000',
    'http://127.0.0.1:5000'
]);

function kc_send_security_headers(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-XSS-Protection: 1; mode=block');

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin && in_array($origin, ALLOWED_ORIGINS, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Vary: Origin');
    } else {
        header('Access-Control-Allow-Origin: https://kurdcabin.infinityfreeapp.com');
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
}

function kc_get_pdo(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    return $pdo;
}

function kc_issue_token(array $payload, int $ttlSeconds = 7200): string {
    $payload['exp'] = time() + $ttlSeconds;
    $data = rtrim(strtr(base64_encode(json_encode($payload, JSON_UNESCAPED_UNICODE)), '+/', '-_'), '=');
    $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $data, APP_SECRET, true)), '+/', '-_'), '=');
    return "{$data}.{$sig}";
}

function kc_verify_token(?string $token): ?array {
    if (!$token || !str_contains($token, '.')) {
        return null;
    }
    [$data, $sig] = explode('.', $token, 2);
    $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $data, APP_SECRET, true)), '+/', '-_'), '=');
    if (!hash_equals($expected, $sig)) {
        return null;
    }
    $decoded = json_decode(base64_decode(strtr($data, '-_', '+/')), true);
    if (!is_array($decoded) || empty($decoded['exp']) || time() > (int)$decoded['exp']) {
        return null;
    }
    return $decoded;
}

function kc_get_bearer_token(): ?string {
    $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/Bearer\s+(\S+)/i', $hdr, $m)) {
        return $m[1];
    }
    return null;
}

function kc_require_role(array $roles): array {
    $user = kc_verify_token(kc_get_bearer_token());
    if (!$user || empty($user['role']) || !in_array($user['role'], $roles, true)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'دەسەڵاتت نییە! تکایە سەرەتا بچۆ ژوورەوە.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    return $user;
}
