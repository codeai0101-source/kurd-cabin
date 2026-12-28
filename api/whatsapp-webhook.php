<?php
// ============================================================
// Kurd Cabin - Meta WhatsApp Cloud API Webhook
// ئەرک: وەڵامدانەوەی ئۆتۆماتیکی گەشتیاران + ئاگادارکردنەوەی دەستبەجێی ئەدمین
// Webhook URL: https://kurdcabin.infinityfreeapp.com/api/whatsapp-webhook.php
// ============================================================

require_once __DIR__ . '/config.php';

function kc_wa_send_text(string $to, string $body): bool {
    if (
        !WA_ACCESS_TOKEN || str_starts_with(WA_ACCESS_TOKEN, 'REPLACE_') ||
        !WA_PHONE_NUMBER_ID || str_starts_with(WA_PHONE_NUMBER_ID, 'REPLACE_') ||
        !function_exists('curl_init')
    ) {
        return false;
    }

    $url = 'https://graph.facebook.com/v20.0/' . urlencode(WA_PHONE_NUMBER_ID) . '/messages';
    $payload = json_encode([
        'messaging_product' => 'whatsapp',
        'to' => preg_replace('/\D+/', '', $to),
        'type' => 'text',
        'text' => ['body' => $body]
    ], JSON_UNESCAPED_UNICODE);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . WA_ACCESS_TOKEN,
            'Content-Type: application/json'
        ],
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_TIMEOUT => 10
    ]);
    curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $httpCode >= 200 && $httpCode < 300;
}

// ١. پشکنینی سەرەتایی Webhook لەلایەن Meta (GET)
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $mode = $_GET['hub_mode'] ?? $_GET['hub.mode'] ?? '';
    $token = $_GET['hub_verify_token'] ?? $_GET['hub.verify_token'] ?? '';
    $challenge = $_GET['hub_challenge'] ?? $_GET['hub.challenge'] ?? '';

    if ($mode === 'subscribe' && hash_equals(WA_VERIFY_TOKEN, (string)$token)) {
        http_response_code(200);
        header('Content-Type: text/plain; charset=utf-8');
        echo $challenge;
        exit;
    }
    http_response_code(403);
    exit('Invalid verify token');
}

// ٢. وەرگرتنی نامەی هاتووی واتسئەپ (POST)
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);

    $entry = $data['entry'][0] ?? null;
    $change = $entry['changes'][0]['value'] ?? null;
    $messages = $change['messages'] ?? [];
    $contacts = $change['contacts'] ?? [];

    foreach ($messages as $msg) {
        if (($msg['type'] ?? '') !== 'text') continue;
        $from = (string)($msg['from'] ?? '');
        $text = trim((string)($msg['text']['body'] ?? ''));
        $senderName = (string)($contacts[0]['profile']['name'] ?? 'گەشتیاری واتسئەپ');
        if (!$from || !$text) continue;

        $autoReply = "سڵاو بەڕێز {$senderName} 👋\n"
            . "سوپاس بۆ پەیوەندیت بە پلاتفۆرمی (کورد کەپر)!\n"
            . "نامەکەت گەیشت و بەڕێوەبەرەکەمان لێی ئاگادارکرایەوە. تکایە کەمێک چاوەڕوان بە، لە ماوەیەکی کورتدا وەڵامت دەدەینەوە. 🌿\n\n"
            . "مرحباً {$senderName}! تم استلام رسالتك وإشعار الإدارة، يرجى الانتظار قليلاً وسنرد عليك قريباً.";

        // تۆمارکردن لە داتابەیس (Bot Inbox)
        try {
            $pdo = kc_get_pdo();
            $id = 'WA-' . bin2hex(random_bytes(4));
            $ins = $pdo->prepare('INSERT INTO bot_inquiries (id, sender_name, sender_phone, channel, message, bot_reply, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $id,
                mb_substr($senderName, 0, 150, 'UTF-8'),
                mb_substr($from, 0, 30, 'UTF-8'),
                'whatsapp',
                mb_substr($text, 0, 1500, 'UTF-8'),
                $autoReply,
                'new'
            ]);
        } catch (Throwable $e) {
            // Continue replying even if DB is temporarily unavailable
        }

        // ١) وەڵامدانەوەی ئۆتۆماتیکی گەشتیار
        kc_wa_send_text($from, $autoReply);

        // ٢) ئاگادارکردنەوەی دەستبەجێی ئەدمین
        $adminAlert = "🔔 نامەی نوێ لە واتسئەپی کورد کەپر!\n"
            . "👤 ناو: {$senderName}\n"
            . "📞 ژمارە: +{$from}\n"
            . "💬 پەیام: {$text}";
        if (ADMIN_WHATSAPP_NUMBER && preg_replace('/\D+/', '', $from) !== preg_replace('/\D+/', '', ADMIN_WHATSAPP_NUMBER)) {
            kc_wa_send_text(ADMIN_WHATSAPP_NUMBER, $adminAlert);
        }
    }

    http_response_code(200);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
