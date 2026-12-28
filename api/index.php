<?php
// ============================================================
// Kurd Cabin - Secure Production PHP REST API Router
// Optimized for InfinityFree (https://kurdcabin.infinityfreeapp.com)
// ============================================================

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/payments.php';
kc_send_security_headers();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$rawRoute = $_GET['route'] ?? '';
if (!$rawRoute) {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $rawRoute = preg_replace('#^.*/api/?#', '', $uriPath);
}
$route = '/' . trim($rawRoute, '/');

function kc_json_input(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

function kc_respond(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function kc_clean_str(?string $v, int $max = 500): string {
    return mb_substr(trim(strip_tags((string)$v)), 0, $max, 'UTF-8');
}

function kc_client_ip(): string {
    return substr($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0', 0, 64);
}

function kc_check_lockout(PDO $pdo, string $key): ?int {
    $stmt = $pdo->prepare('SELECT attempts, locked_until FROM login_attempts WHERE ip_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    if ($row && (int)$row['locked_until'] > time()) {
        return (int)$row['locked_until'] - time();
    }
    return null;
}

function kc_record_fail(PDO $pdo, string $key): void {
    $stmt = $pdo->prepare('SELECT attempts FROM login_attempts WHERE ip_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    $attempts = $row ? ((int)$row['attempts'] + 1) : 1;
    $lockedUntil = $attempts >= 5 ? (time() + 300) : 0;

    $up = $pdo->prepare('INSERT INTO login_attempts (ip_key, attempts, locked_until) VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE attempts = VALUES(attempts), locked_until = VALUES(locked_until)');
    $up->execute([$key, $attempts, $lockedUntil]);
}

function kc_clear_fails(PDO $pdo, string $key): void {
    $del = $pdo->prepare('DELETE FROM login_attempts WHERE ip_key = ?');
    $del->execute([$key]);
}

try {
    // ١. پشکنینی سێرڤەر (/api/health)
    if ($route === '/health' && $method === 'GET') {
        $dbOk = false;
        try {
            kc_get_pdo()->query('SELECT 1');
            $dbOk = true;
        } catch (Throwable $e) {
            $dbOk = false;
        }
        kc_respond(200, [
            'status' => 'online',
            'name' => 'Kurd Cabin PHP API',
            'database' => $dbOk ? 'connected' : 'not_configured',
            'time' => date('c')
        ]);
    }

    $pdo = kc_get_pdo();

    // ٢. وەرگرتنی کەپرەکان (GET /api/cabins) یان زیادکردنی کەپر (POST /api/cabins)
    if ($route === '/cabins' && $method === 'GET') {
        $region = trim($_GET['region'] ?? '');
        if ($region && $region !== 'گشت ناوچەکان') {
            $stmt = $pdo->prepare("SELECT c.*, o.name AS ownerName, o.phone AS ownerPhone, o.fib_account AS ownerFib
                FROM cabins c LEFT JOIN owners o ON c.owner_id = o.id
                WHERE c.status = 'active' AND c.region = ? ORDER BY c.is_vip DESC, c.rating DESC");
            $stmt->execute([$region]);
        } else {
            $stmt = $pdo->query("SELECT c.*, o.name AS ownerName, o.phone AS ownerPhone, o.fib_account AS ownerFib
                FROM cabins c LEFT JOIN owners o ON c.owner_id = o.id
                WHERE c.status = 'active' ORDER BY c.is_vip DESC, c.rating DESC");
        }
        $rows = array_map(function ($r) {
            $r['isVip'] = (bool)$r['is_vip'];
            $r['ownerId'] = $r['owner_id'];
            $r['waterFeature'] = $r['water_feature'];
            $r['reviewsCount'] = (int)$r['reviews_count'];
            $r['locationUrl'] = $r['location_url'];
            $r['locationDescription'] = $r['location_description'];
            $r['gallery'] = json_decode($r['gallery'] ?: '[]', true) ?: [$r['image']];
            $r['amenities'] = json_decode($r['amenities'] ?: '[]', true) ?: [];
            $r['rules'] = json_decode($r['rules'] ?: '[]', true) ?: [];
            $r['price'] = (float)$r['price'];
            $r['capacity'] = (int)$r['capacity'];
            $r['rating'] = (float)$r['rating'];
            return $r;
        }, $stmt->fetchAll());
        kc_respond(200, ['success' => true, 'data' => $rows]);
    }

    if ($route === '/cabins' && $method === 'POST') {
        $auth = kc_require_role(['owner', 'admin']);
        $b = kc_json_input();
        $id = 'kc-' . time() . '-' . random_int(100, 999);
        $ownerId = $auth['role'] === 'owner' ? $auth['id'] : kc_clean_str($b['ownerId'] ?? 'owner-1', 64);

        $stmt = $pdo->prepare('INSERT INTO cabins
            (id, owner_id, name, region, governorate, water_feature, price, capacity, is_vip, image, gallery, description, amenities, rules, coordinates, location_url, location_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $id,
            $ownerId,
            kc_clean_str($b['name'] ?? '', 200),
            kc_clean_str($b['region'] ?? 'دووکان', 100),
            kc_clean_str($b['governorate'] ?? 'کوردستان', 100),
            kc_clean_str($b['waterFeature'] ?? '', 150),
            (float)($b['price'] ?? 40000),
            (int)($b['capacity'] ?? 8),
            !empty($b['isVip']) ? 1 : 0,
            kc_clean_str($b['image'] ?? '', 1000),
            json_encode($b['gallery'] ?? [], JSON_UNESCAPED_UNICODE),
            kc_clean_str($b['description'] ?? '', 4000),
            json_encode($b['amenities'] ?? [], JSON_UNESCAPED_UNICODE),
            json_encode($b['rules'] ?? [], JSON_UNESCAPED_UNICODE),
            kc_clean_str($b['coordinates'] ?? '', 100),
            kc_clean_str($b['locationUrl'] ?? '', 1000),
            kc_clean_str($b['locationDescription'] ?? '', 1000),
        ]);
        kc_respond(201, ['success' => true, 'id' => $id]);
    }

    // ٣. حجزەکان (POST گشتی بە Transaction و ڕێگری لە دووبارە حجزکردن، GET /availability بۆ بەروارە گیراوەکان بێ زانیاری کەسی)
    if ($route === '/bookings/availability' && $method === 'GET') {
        $cabinId = kc_clean_str($_GET['cabinId'] ?? '', 64);
        if (!$cabinId) {
            kc_respond(400, ['success' => false, 'message' => 'cabinId پێویستە']);
        }
        $stmt = $pdo->prepare('SELECT booking_date FROM bookings WHERE cabin_id = ? ORDER BY booking_date ASC');
        $stmt->execute([$cabinId]);
        $dates = array_map(fn($r) => $r['booking_date'], $stmt->fetchAll());
        kc_respond(200, ['success' => true, 'cabinId' => $cabinId, 'bookedDates' => $dates]);
    }

    if ($route === '/bookings' && $method === 'GET') {
        $auth = kc_require_role(['owner', 'admin']);
        if ($auth['role'] === 'owner') {
            $stmt = $pdo->prepare('SELECT b.* FROM bookings b INNER JOIN cabins c ON b.cabin_id = c.id WHERE c.owner_id = ? ORDER BY b.created_at DESC');
            $stmt->execute([$auth['id']]);
        } else {
            $stmt = $pdo->query('SELECT * FROM bookings ORDER BY created_at DESC');
        }
        kc_respond(200, ['success' => true, 'data' => $stmt->fetchAll()]);
    }

    if ($route === '/bookings' && $method === 'POST') {
        $b = kc_json_input();
        $cabinId = kc_clean_str($b['cabinId'] ?? '', 64);
        $customerName = kc_clean_str($b['customerName'] ?? '', 150);
        $rawPhone = kc_clean_str($b['customerPhone'] ?? '', 30);
        $phoneDigits = preg_replace('/\D+/', '', $rawPhone);
        if (str_starts_with($phoneDigits, '00964')) $phoneDigits = '0' . substr($phoneDigits, 5);
        elseif (str_starts_with($phoneDigits, '964')) $phoneDigits = '0' . substr($phoneDigits, 3);
        $customerPhone = $phoneDigits;
        $bookingDate = kc_clean_str($b['bookingDate'] ?? '', 20);
        $paymentRef = kc_clean_str($b['paymentRef'] ?? '', 80);
        $cleanNotes = kc_clean_str($b['notes'] ?? '', 900);
        if ($paymentRef && !str_contains($cleanNotes, $paymentRef)) {
            $cleanNotes = trim("[Ref: {$paymentRef}] " . $cleanNotes);
        }
        if (!$cabinId || !$customerName || !$customerPhone || !$bookingDate) {
            kc_respond(400, ['success' => false, 'message' => 'تکایە هەموو زانیارییە پێویستەکان پڕبکەرەوە']);
        }
        if (!preg_match('/^07[3-9]\d{8}$/', $customerPhone)) {
            kc_respond(400, ['success' => false, 'code' => 'INVALID_PHONE', 'message' => 'تکایە ژمارەی مۆبایلی درووستی عێراقی بنووسە (نموونە: 07708425532)']);
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $bookingDate)) {
            kc_respond(400, ['success' => false, 'message' => 'فۆرماتی بەروار هەڵەیە']);
        }

        try {
            $pdo->beginTransaction();

            // پشکنینی قفڵکراو دژی دووبارە حجزکردنی هاوکات (Race-Condition Safe)
            $chk = $pdo->prepare('SELECT id FROM bookings WHERE cabin_id = ? AND booking_date = ? LIMIT 1 FOR UPDATE');
            $chk->execute([$cabinId, $bookingDate]);
            if ($chk->fetch()) {
                $pdo->rollBack();
                kc_respond(409, [
                    'success' => false,
                    'code' => 'DATE_ALREADY_BOOKED',
                    'message' => 'ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە. / هذه الكابينة محجوزة مسبقاً في هذا التاريخ!'
                ]);
            }

            $cStmt = $pdo->prepare('SELECT name, region, price FROM cabins WHERE id = ? LIMIT 1');
            $cStmt->execute([$cabinId]);
            $cabin = $cStmt->fetch();
            $price = $cabin ? (float)$cabin['price'] : (float)($b['totalPrice'] ?? 0);

            $sStmt = $pdo->query('SELECT commission_type, commission_per_booking, commission_percent FROM platform_settings WHERE id = 1 LIMIT 1');
            $set = $sStmt->fetch() ?: ['commission_type' => 'fixed', 'commission_per_booking' => 5000, 'commission_percent' => 10];
            $commission = ($set['commission_type'] === 'percent')
                ? round($price * ((float)$set['commission_percent'] / 100))
                : (float)$set['commission_per_booking'];
            $remainder = max(0, $price - $commission);

            $bookingId = 'KC-' . random_int(100000, 999999);
            $ins = $pdo->prepare('INSERT INTO bookings
                (id, cabin_id, cabin_name, cabin_region, customer_name, customer_phone, guests_count, booking_date, total_price, student_commission, owner_remainder, payment_method, payment_status, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $bookingId,
                $cabinId,
                $cabin ? $cabin['name'] : kc_clean_str($b['cabinName'] ?? 'کەپر', 200),
                $cabin ? $cabin['region'] : kc_clean_str($b['cabinRegion'] ?? 'کوردستان', 100),
                $customerName,
                $customerPhone,
                max(1, (int)($b['guestsCount'] ?? 2)),
                $bookingDate,
                $price,
                $commission,
                $remainder,
                kc_clean_str($b['paymentMethod'] ?? 'FIB', 80),
                kc_clean_str($b['paymentStatus'] ?? 'چاوەڕوانی پەسەندکردن', 80),
                $cleanNotes
            ]);

            $pdo->commit();
            kc_respond(201, ['success' => true, 'data' => ['id' => $bookingId, 'studentCommission' => $commission, 'ownerRemainder' => $remainder]]);
        } catch (PDOException $ex) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            if (($ex->getCode() === '23000') || (($ex->errorInfo[1] ?? 0) === 1062)) {
                kc_respond(409, [
                    'success' => false,
                    'code' => 'DATE_ALREADY_BOOKED',
                    'message' => 'ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە. / هذه الكابينة محجوزة مسبقاً في هذا التاريخ!'
                ]);
            }
            throw $ex;
        }
    }

    // ٤. چوونەژوورەوەی خاوەن کەپر + خۆتۆمارکردن
    if ($route === '/owners/login' && $method === 'POST') {
        $lockKey = 'owner:' . kc_client_ip();
        if ($wait = kc_check_lockout($pdo, $lockKey)) {
            kc_respond(429, ['success' => false, 'message' => "ئەژمارەکە قفڵکراوە بۆ {$wait} چرکە بەهۆی هەوڵی هەڵە"]);
        }
        $b = kc_json_input();
        $phone = preg_replace('/\s+/', '', (string)($b['phone'] ?? ''));
        $pass = (string)($b['password'] ?? '');
        $stmt = $pdo->prepare('SELECT * FROM owners WHERE phone = ? LIMIT 1');
        $stmt->execute([$phone]);
        $owner = $stmt->fetch();

        if (!$owner || !password_verify($pass, $owner['password_hash'])) {
            kc_record_fail($pdo, $lockKey);
            kc_respond(401, ['success' => false, 'message' => 'ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە!']);
        }
        kc_clear_fails($pdo, $lockKey);
        unset($owner['password_hash']);
        $token = kc_issue_token(['role' => 'owner', 'id' => $owner['id'], 'phone' => $owner['phone']]);
        kc_respond(200, ['success' => true, 'owner' => $owner, 'token' => $token]);
    }

    if ($route === '/owners/register' && $method === 'POST') {
        $b = kc_json_input();
        $name = kc_clean_str($b['name'] ?? '', 150);
        $phone = preg_replace('/\s+/', '', (string)($b['phone'] ?? ''));
        $pass = (string)($b['password'] ?? '');
        $region = kc_clean_str($b['region'] ?? 'دووکان', 100);
        if (!$name || !$phone || strlen($pass) < 6) {
            kc_respond(400, ['success' => false, 'message' => 'زانیارییەکان ناتەواون یان وشەی نهێنی کەمترە لە ٦ پیت']);
        }

        $chk = $pdo->prepare('SELECT id FROM owners WHERE phone = ? LIMIT 1');
        $chk->execute([$phone]);
        if ($chk->fetch()) {
            kc_respond(409, ['success' => false, 'message' => 'ئەم ژمارە مۆبایلە پێشتر تۆمارکراوە']);
        }

        $id = 'owner-' . time() . '-' . random_int(10, 99);
        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $ins = $pdo->prepare('INSERT INTO owners (id, name, phone, password_hash, region, fib_account, fastpay_account) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $ins->execute([$id, $name, $phone, $hash, $region, kc_clean_str($b['fibAccount'] ?? '', 100), $phone]);

        $token = kc_issue_token(['role' => 'owner', 'id' => $id, 'phone' => $phone]);
        kc_respond(201, ['success' => true, 'owner' => ['id' => $id, 'name' => $name, 'phone' => $phone, 'region' => $region], 'token' => $token]);
    }

    // ٥. چوونەژوورەوەی ئەدمین + ڕێکخستنە پارێزراوەکان
    if ($route === '/admin/login' && $method === 'POST') {
        $lockKey = 'admin:' . kc_client_ip();
        if ($wait = kc_check_lockout($pdo, $lockKey)) {
            kc_respond(429, ['success' => false, 'message' => "تکایە {$wait} چرکە چاوەڕێ بکە"]);
        }
        $b = kc_json_input();
        $pin = trim((string)($b['pin'] ?? ''));
        $stmt = $pdo->query('SELECT admin_pin_hash FROM platform_settings WHERE id = 1 LIMIT 1');
        $row = $stmt->fetch();

        $ok = false;
        if ($row && !empty($row['admin_pin_hash'])) {
            $ok = password_verify($pin, $row['admin_pin_hash']) || ($pin === FALLBACK_ADMIN_PIN && $row['admin_pin_hash'] === '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');
        } else {
            $ok = hash_equals(FALLBACK_ADMIN_PIN, $pin);
        }

        if (!$ok) {
            kc_record_fail($pdo, $lockKey);
            kc_respond(401, ['success' => false, 'message' => 'کۆدی نهێنی بەڕێوەبەر هەڵەیە!']);
        }
        kc_clear_fails($pdo, $lockKey);
        $token = kc_issue_token(['role' => 'admin', 'id' => 'admin-1']);
        kc_respond(200, ['success' => true, 'token' => $token]);
    }

    if ($route === '/admin/settings' && $method === 'GET') {
        kc_require_role(['admin']);
        $stmt = $pdo->query('SELECT student_name, university, fastpay_number, fib_account, zaincash_number, commission_type, commission_per_booking, commission_percent, vip_subscription_price FROM platform_settings WHERE id = 1 LIMIT 1');
        kc_respond(200, ['success' => true, 'data' => $stmt->fetch()]);
    }

    if ($route === '/admin/settings' && $method === 'PUT') {
        kc_require_role(['admin']);
        $b = kc_json_input();
        $pinHashSql = '';
        $params = [
            kc_clean_str($b['studentName'] ?? 'بەڕێوەبەر', 150),
            kc_clean_str($b['university'] ?? 'Kurdistan', 150),
            kc_clean_str($b['fastPayNumber'] ?? '', 50),
            kc_clean_str($b['fibAccount'] ?? '', 100),
            kc_clean_str($b['zainCashNumber'] ?? '', 50),
            ($b['commissionType'] ?? 'fixed') === 'percent' ? 'percent' : 'fixed',
            (float)($b['commissionPerBooking'] ?? 5000),
            (float)($b['commissionPercent'] ?? 10),
            (float)($b['vipSubscriptionPrice'] ?? 25000),
        ];
        if (!empty($b['adminPin']) && strlen((string)$b['adminPin']) >= 4) {
            $pinHashSql = ', admin_pin_hash = ?';
            $params[] = password_hash(trim((string)$b['adminPin']), PASSWORD_BCRYPT);
        }
        $sql = "UPDATE platform_settings SET student_name=?, university=?, fastpay_number=?, fib_account=?, zaincash_number=?, commission_type=?, commission_per_booking=?, commission_percent=?, vip_subscription_price=? {$pinHashSql} WHERE id = 1";
        $pdo->prepare($sql)->execute($params);
        kc_respond(200, ['success' => true, 'message' => 'ڕێکخستنەکان بە پارێزراوی پاشەکەوت کران']);
    }

    // ٦. ئەپلۆدی وێنەی پارێزراو (تەنها وێنەی ڕاستەقینە تا 5MB + پشتگیری Cloudinary / R2 CDN)
    if ($route === '/upload' && $method === 'POST') {
        kc_require_role(['owner', 'admin']);
        $b = kc_json_input();
        $rawImg = (string)($b['image'] ?? '');
        if (!preg_match('#^data:image/(jpeg|jpg|png|webp);base64,(.+)$#i', $rawImg, $m)) {
            kc_respond(400, ['success' => false, 'message' => 'تەنها فایلی وێنەی JPG/PNG/WEBP ڕێگەپێدراوە']);
        }
        $bin = base64_decode($m[2], true);
        if ($bin === false || strlen($bin) > 5 * 1024 * 1024) {
            kc_respond(400, ['success' => false, 'message' => 'قەبارەی وێنە نابێت لە 5MB زیاتر بێت']);
        }

        // Cloudinary CDN upload (optional)
        $cdnMode = defined('CDN_PROVIDER') ? CDN_PROVIDER : 'local';
        $cloudName = defined('CLOUDINARY_CLOUD_NAME') ? trim((string)CLOUDINARY_CLOUD_NAME) : '';
        $cloudPreset = defined('CLOUDINARY_UPLOAD_PRESET') ? trim((string)CLOUDINARY_UPLOAD_PRESET) : '';
        if ($cdnMode === 'cloudinary' && $cloudName !== '' && $cloudPreset !== '') {
            $ch = curl_init("https://api.cloudinary.com/v1_1/{$cloudName}/image/upload");
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => ['file' => $rawImg, 'upload_preset' => $cloudPreset],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 15
            ]);
            $resp = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($resp && $code >= 200 && $code < 300) {
                $cJson = json_decode($resp, true);
                if (!empty($cJson['secure_url'])) {
                    $optUrl = str_replace('/upload/', '/upload/f_auto,q_auto,w_1280/', (string)$cJson['secure_url']);
                    kc_respond(201, ['success' => true, 'provider' => 'cloudinary', 'url' => $optUrl]);
                }
            }
        }

        $ext = strtolower($m[1]) === 'jpeg' ? 'jpg' : strtolower($m[1]);
        $dir = dirname(__DIR__) . '/uploads';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $fileName = 'kc_' . bin2hex(random_bytes(8)) . '.' . $ext;
        file_put_contents($dir . '/' . $fileName, $bin);
        $r2Base = defined('R2_PUBLIC_URL') ? rtrim((string)R2_PUBLIC_URL, '/') : '';
        $finalUrl = $r2Base !== '' ? "{$r2Base}/uploads/{$fileName}" : "/uploads/{$fileName}";
        kc_respond(201, ['success' => true, 'provider' => $r2Base !== '' ? 'r2' : 'local', 'url' => $finalUrl]);
    }

    // ٧. تۆمارکردنی پرسیار و نامەکانی بۆت (POST گشتی، GET تەنها بۆ ئەدمین)
    if ($route === '/bot/inquiry' && $method === 'POST') {
        $b = kc_json_input();
        $message = kc_clean_str($b['message'] ?? '', 1500);
        if (!$message) {
            kc_respond(400, ['success' => false, 'message' => 'تکایە پەیامەکەت بنووسە']);
        }
        $id = 'INQ-' . bin2hex(random_bytes(4));
        $senderName = kc_clean_str($b['senderName'] ?? 'گەشتیاری کورد کەپر', 150);
        $senderPhone = kc_clean_str($b['senderPhone'] ?? '', 30);
        $channel = ($b['channel'] ?? 'web') === 'whatsapp' ? 'whatsapp' : 'web';
        $botReply = kc_clean_str($b['botReply'] ?? '', 1500);

        $ins = $pdo->prepare('INSERT INTO bot_inquiries (id, sender_name, sender_phone, channel, message, bot_reply, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $ins->execute([$id, $senderName, $senderPhone, $channel, $message, $botReply, 'new']);
        kc_respond(201, ['success' => true, 'id' => $id]);
    }

    if ($route === '/bot/inquiries' && $method === 'GET') {
        kc_require_role(['admin']);
        $stmt = $pdo->query('SELECT * FROM bot_inquiries ORDER BY created_at DESC LIMIT 100');
        kc_respond(200, ['success' => true, 'data' => $stmt->fetchAll()]);
    }

    // ٨. وەڵامدانی زیرەکی کوردبۆت بە Google Gemini AI (ئەگەر GEMINI_API_KEY دانرابێت)
    if ($route === '/bot/ai' && $method === 'POST') {
        $apiKey = defined('GEMINI_API_KEY') ? trim((string)GEMINI_API_KEY) : '';
        if ($apiKey === '' || str_starts_with($apiKey, 'REPLACE_')) {
            kc_respond(200, ['success' => false, 'mode' => 'local_nlu']);
        }
        $b = kc_json_input();
        $userMsg = kc_clean_str($b['message'] ?? '', 1000);
        if (!$userMsg) {
            kc_respond(400, ['success' => false, 'message' => 'پەیام بەتاڵە']);
        }
        $langCode = $b['lang'] ?? 'ku';
        $targetLang = $langCode === 'en' ? 'English' : ($langCode === 'ar' ? 'Arabic' : 'Kurdish Sorani');
        $catalog = kc_clean_str($b['catalogSummary'] ?? '', 3000);
        $sysPrompt = "You are KurdBot, the polite, concise tourist concierge for Kurd Cabin (کورد کەپر) in Kurdistan. "
            . "Reply ONLY in {$targetLang} in at most 4 short sentences. "
            . "Recommend only real cabins from this list: {$catalog}. "
            . "Deposit policy: 5,000 IQD confirmation deposit via FIB, FastPay, or ZainCash; remainder paid on arrival. "
            . "Never invent fake phone numbers or guarantees.";

        $contents = [];
        if (isset($b['history']) && is_array($b['history'])) {
            foreach (array_slice($b['history'], -6) as $turn) {
                $r = ($turn['role'] ?? '') === 'model' ? 'model' : 'user';
                $txt = kc_clean_str($turn['text'] ?? '', 500);
                if ($txt !== '') {
                    $contents[] = ['role' => $r, 'parts' => [['text' => $txt]]];
                }
            }
        }
        $contents[] = ['role' => 'user', 'parts' => [['text' => $userMsg]]];

        $payload = json_encode([
            'systemInstruction' => ['parts' => [['text' => $sysPrompt]]],
            'contents' => $contents,
            'generationConfig' => ['temperature' => 0.4, 'maxOutputTokens' => 300]
        ], JSON_UNESCAPED_UNICODE);

        $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' . urlencode($apiKey));
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 6,
            CURLOPT_CONNECTTIMEOUT => 3
        ]);
        $rawResp = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($rawResp && $httpCode >= 200 && $httpCode < 300) {
            $parsed = json_decode($rawResp, true);
            $aiText = trim((string)($parsed['candidates'][0]['content']['parts'][0]['text'] ?? ''));
            if ($aiText !== '') {
                kc_respond(200, ['success' => true, 'mode' => 'gemini_ai', 'reply' => $aiText]);
            }
        }
        kc_respond(200, ['success' => false, 'mode' => 'local_nlu']);
    }

    // ٩. تۆمارکردن و چاودێریکردنی هەڵە و تەندروستی سیستەم (Telemetry & Error Logs)
    if ($route === '/telemetry/error' && $method === 'POST') {
        $b = kc_json_input();
        $level = in_array($b['level'] ?? 'error', ['error', 'warn', 'perf'], true) ? $b['level'] : 'error';
        $rawMsg = kc_clean_str($b['message'] ?? '', 950);
        // سڕینەوەی ژمارەی مۆبایل و تۆکن پێش هەڵگرتن (PII Scrubbing)
        $safeMsg = preg_replace('/\b(?:\+?964|0)?7\d{8,10}\b/', '[PHONE]', $rawMsg);
        $safeMsg = preg_replace('/Bearer\s+[A-Za-z0-9._-]+/i', 'Bearer [REDACTED]', (string)$safeMsg);
        $source = kc_clean_str($b['source'] ?? '', 280);
        $ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 280);
        $id = 'ERR-' . bin2hex(random_bytes(4));
        try {
            $ins = $pdo->prepare('INSERT INTO error_logs (id, level, message, source, user_agent) VALUES (?, ?, ?, ?, ?)');
            $ins->execute([$id, $level, $safeMsg, $source, $ua]);
            kc_respond(201, ['success' => true, 'stored' => true, 'id' => $id]);
        } catch (Throwable $te) {
            kc_respond(200, ['success' => true, 'stored' => false]);
        }
    }

    if ($route === '/telemetry/errors' && $method === 'GET') {
        kc_require_role(['admin']);
        try {
            $stmt = $pdo->query('SELECT id, level, message, source, user_agent, created_at FROM error_logs ORDER BY created_at DESC LIMIT 50');
            kc_respond(200, ['success' => true, 'data' => $stmt->fetchAll()]);
        } catch (Throwable $te) {
            kc_respond(200, ['success' => true, 'data' => []]);
        }
    }

    // ١٠. باکئەپی تەواوی داتابەیس بۆ ئەدمین بە واژووی SHA-256
    if ($route === '/admin/backup' && $method === 'GET') {
        kc_require_role(['admin']);
        $tables = [];
        $queries = [
            'cabins' => 'SELECT * FROM cabins',
            'bookings' => 'SELECT * FROM bookings ORDER BY created_at DESC',
            'bot_inquiries' => 'SELECT * FROM bot_inquiries ORDER BY created_at DESC',
            'platform_settings' => 'SELECT id, student_name, university, fastpay_number, fib_account, zaincash_number, commission_type, commission_per_booking, commission_percent, vip_subscription_price FROM platform_settings',
            'owners' => 'SELECT id, name, phone, region, fib_account, fastpay_account, total_earnings, hosted_guests_count, rating FROM owners',
            'error_logs' => 'SELECT id, level, message, source, created_at FROM error_logs ORDER BY created_at DESC LIMIT 200'
        ];
        foreach ($queries as $name => $sql) {
            try {
                $tables[$name] = $pdo->query($sql)->fetchAll();
            } catch (Throwable $te) {
                $tables[$name] = [];
            }
        }
        $checksum = hash('sha256', json_encode($tables, JSON_UNESCAPED_UNICODE));
        kc_respond(200, [
            'success' => true,
            'exportedAt' => date('c'),
            'checksum' => $checksum,
            'tables' => $tables
        ]);
    }

    // ١١. پشتڕاستکردنەوەی ژمارەی مۆبایل بە WhatsApp OTP (Stateless HMAC)
    if ($route === '/auth/otp/send' && $method === 'POST') {
        $b = kc_json_input();
        $phone = preg_replace('/\D+/', '', (string)($b['phone'] ?? ''));
        if (str_starts_with($phone, '00964')) $phone = '0' . substr($phone, 5);
        elseif (str_starts_with($phone, '964')) $phone = '0' . substr($phone, 3);
        if (!preg_match('/^07[3-9]\d{8}$/', $phone)) {
            kc_respond(400, ['success' => false, 'message' => 'ژمارەی مۆبایل نادرووستە']);
        }
        $waToken = defined('WA_ACCESS_TOKEN') ? (string)WA_ACCESS_TOKEN : '';
        $waPhoneId = defined('WA_PHONE_NUMBER_ID') ? (string)WA_PHONE_NUMBER_ID : '';
        if ($waToken === '' || str_starts_with($waToken, 'REPLACE_') || $waPhoneId === '' || str_starts_with($waPhoneId, 'REPLACE_')) {
            kc_respond(200, ['success' => true, 'mode' => 'graceful_bypass']);
        }
        $otp = (string)random_int(100000, 999999);
        $expires = time() + 300;
        $sig = hash_hmac('sha256', "{$phone}|{$otp}|{$expires}", APP_SECRET);
        $toWa = '964' . substr($phone, 1);

        $waPayload = json_encode([
            'messaging_product' => 'whatsapp',
            'to' => $toWa,
            'type' => 'text',
            'text' => ['body' => "کۆدی پشتڕاستکردنەوەی کورد کەپر (Kurd Cabin OTP): {$otp}\nئەم کۆدە بۆ ٥ خولەک کارایە."]
        ], JSON_UNESCAPED_UNICODE);

        $ch = curl_init("https://graph.facebook.com/v20.0/{$waPhoneId}/messages");
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $waPayload,
            CURLOPT_HTTPHEADER => ["Authorization: Bearer {$waToken}", 'Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 6
        ]);
        curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($code >= 200 && $code < 300) {
            kc_respond(200, ['success' => true, 'mode' => 'whatsapp_cloud', 'challengeToken' => "{$expires}.{$sig}"]);
        }
        kc_respond(200, ['success' => true, 'mode' => 'graceful_bypass']);
    }

    if ($route === '/auth/otp/verify' && $method === 'POST') {
        $b = kc_json_input();
        $phone = preg_replace('/\D+/', '', (string)($b['phone'] ?? ''));
        if (str_starts_with($phone, '00964')) $phone = '0' . substr($phone, 5);
        elseif (str_starts_with($phone, '964')) $phone = '0' . substr($phone, 3);
        $otp = preg_replace('/\D+/', '', (string)($b['otp'] ?? ''));
        $token = (string)($b['challengeToken'] ?? '');
        if (!str_contains($token, '.')) {
            kc_respond(400, ['success' => false, 'message' => 'تۆکنی پشتڕاستکردنەوە نادرووستە']);
        }
        [$expires, $sig] = explode('.', $token, 2);
        if ((int)$expires < time()) {
            kc_respond(401, ['success' => false, 'message' => 'کاتی کۆدەکە بەسەرچووە، تکایە دانەیەکی تر بنێرە']);
        }
        $expected = hash_hmac('sha256', "{$phone}|{$otp}|{$expires}", APP_SECRET);
        if (!hash_equals($expected, $sig)) {
            kc_respond(401, ['success' => false, 'message' => 'کۆدی پشتڕاستکردنەوە هەڵەیە']);
        }
        kc_respond(200, ['success' => true, 'verified' => true]);
    }

    // ١٢. گیتوەی پارەدانی بازرگانی و Webhook (FIB / FastPay / ZainCash)
    if ($route === '/payments/initiate' && $method === 'POST') {
        $res = kc_payment_initiate($pdo, kc_json_input());
        kc_respond($res['code'], $res['payload']);
    }

    if ($route === '/payments/webhook' && $method === 'POST') {
        $rawBody = file_get_contents('php://input') ?: '';
        $sig = $_SERVER['HTTP_X_KURDCABIN_SIGNATURE'] ?? '';
        $res = kc_payment_webhook($pdo, $rawBody, $sig);
        kc_respond($res['code'], $res['payload']);
    }

    if ($route === '/payments/status' && $method === 'GET') {
        $bookingId = kc_clean_str($_GET['bookingId'] ?? '', 64);
        $res = kc_payment_status($pdo, $bookingId);
        kc_respond($res['code'], $res['payload']);
    }

    kc_respond(404, ['success' => false, 'message' => 'API Endpoint نەدۆزرایەوە']);
} catch (Throwable $e) {
    kc_respond(500, ['success' => false, 'message' => 'هەڵەیەکی سێرڤەر ڕوویدا']);
}
