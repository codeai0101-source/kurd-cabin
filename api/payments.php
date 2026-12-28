<?php
// ============================================================
// Kurd Cabin - Commercial Payment Gateway Adapter & Webhooks
// Supports: FIB (First Iraqi Bank), FastPay, ZainCash + Manual Fallback
// Official WhatsApp Business: 9647708425532
// ============================================================

if (basename($_SERVER['PHP_SELF'] ?? '') === 'payments.php') {
    http_response_code(403);
    exit('Forbidden');
}

function kc_payment_store_tx(PDO $pdo, array $tx): void {
    try {
        $stmt = $pdo->prepare('INSERT INTO payment_transactions (id, booking_id, provider, provider_tx_id, amount_iqd, status, raw_payload)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE status = VALUES(status), raw_payload = VALUES(raw_payload)');
        $stmt->execute([
            $tx['id'],
            $tx['booking_id'],
            $tx['provider'],
            $tx['provider_tx_id'] ?? null,
            (float)$tx['amount_iqd'],
            $tx['status'],
            $tx['raw_payload'] ?? null
        ]);
    } catch (Throwable $e) {
        // Optional table — never crash legacy deployments before SQL migration
    }
}

function kc_payment_initiate(PDO $pdo, array $body): array {
    $bookingId = trim((string)($body['bookingId'] ?? ''));
    $provider = strtolower(trim((string)($body['provider'] ?? 'fib')));
    if (!in_array($provider, ['fib', 'fastpay', 'zaincash', 'manual'], true)) {
        $provider = 'fib';
    }
    $amount = max(1000, (float)($body['amountIqd'] ?? 5000));
    if (!$bookingId) {
        return ['code' => 400, 'payload' => ['success' => false, 'message' => 'bookingId پێویستە']];
    }

    $txId = 'TX-' . bin2hex(random_bytes(5));
    $waNumber = defined('ADMIN_WHATSAPP_NUMBER') ? ADMIN_WHATSAPP_NUMBER : '9647708425532';
    $waText = "سڵاو کورد کەپر، دەمەوێت پێشەکی حجزەکەم ({$bookingId}) بە بڕی " . number_format($amount) . " د.ع لە ڕێگەی {$provider} پشتڕاست بکەمەوە.";
    $waUrl = 'https://wa.me/' . $waNumber . '?text=' . rawurlencode($waText);

    // FIB OAuth2 + Create Payment (only when merchant keys are configured)
    $fibId = defined('FIB_CLIENT_ID') ? trim((string)FIB_CLIENT_ID) : '';
    $fibSecret = defined('FIB_CLIENT_SECRET') ? trim((string)FIB_CLIENT_SECRET) : '';
    if ($provider === 'fib' && $fibId !== '' && $fibSecret !== '' && !str_starts_with($fibId, 'REPLACE_')) {
        $base = (defined('FIB_ENV') && FIB_ENV === 'prod') ? 'https://fib.prod.fib.iq' : 'https://fib.stage.fib.iq';
        $ch = curl_init("{$base}/auth/realms/fib-online-shop/protocol/openid-connect/token");
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => http_build_query([
                'grant_type' => 'client_credentials',
                'client_id' => $fibId,
                'client_secret' => $fibSecret
            ]),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8
        ]);
        $tokResp = curl_exec($ch);
        curl_close($ch);
        $tokJson = json_decode($tokResp ?: '{}', true);
        $accessToken = $tokJson['access_token'] ?? '';

        if ($accessToken !== '') {
            $payPayload = json_encode([
                'monetaryValue' => ['amount' => number_format($amount, 2, '.', ''), 'currency' => 'IQD'],
                'statusCallbackUrl' => 'https://kurdcabin.infinityfreeapp.com/api/payments/webhook',
                'description' => "Kurd Cabin Booking {$bookingId}",
                'expiresIn' => 'PT30M'
            ]);
            $ch2 = curl_init("{$base}/protected/v1/payments");
            curl_setopt_array($ch2, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $payPayload,
                CURLOPT_HTTPHEADER => ["Authorization: Bearer {$accessToken}", 'Content-Type: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 10
            ]);
            $payResp = curl_exec($ch2);
            $payCode = (int)curl_getinfo($ch2, CURLINFO_HTTP_CODE);
            curl_close($ch2);
            if ($payResp && $payCode >= 200 && $payCode < 300) {
                $pJson = json_decode($payResp, true);
                $providerTxId = $pJson['paymentId'] ?? $txId;
                kc_payment_store_tx($pdo, [
                    'id' => $txId,
                    'booking_id' => $bookingId,
                    'provider' => 'fib',
                    'provider_tx_id' => $providerTxId,
                    'amount_iqd' => $amount,
                    'status' => 'pending',
                    'raw_payload' => substr($payResp, 0, 2000)
                ]);
                return ['code' => 200, 'payload' => [
                    'success' => true,
                    'mode' => 'live_gateway',
                    'provider' => 'fib',
                    'txId' => $txId,
                    'paymentId' => $providerTxId,
                    'qrCode' => $pJson['qrCode'] ?? null,
                    'readableCode' => $pJson['readableCode'] ?? null,
                    'personalAppLink' => $pJson['personalAppLink'] ?? null
                ]];
            }
        }
    }

    // Graceful Manual / WhatsApp Business Fallback (0 IQD cost before contract approval)
    kc_payment_store_tx($pdo, [
        'id' => $txId,
        'booking_id' => $bookingId,
        'provider' => $provider,
        'provider_tx_id' => $txId,
        'amount_iqd' => $amount,
        'status' => 'pending',
        'raw_payload' => json_encode(['mode' => 'manual_qr_fallback'])
    ]);

    return ['code' => 200, 'payload' => [
        'success' => true,
        'mode' => 'manual_qr_fallback',
        'provider' => $provider,
        'txId' => $txId,
        'account' => '0770 842 5532',
        'amountIqd' => $amount,
        'whatsappConfirmUrl' => $waUrl
    ]];
}

function kc_payment_webhook(PDO $pdo, string $rawBody, string $signatureHeader): array {
    $secret = defined('PAYMENT_WEBHOOK_SECRET') ? (string)PAYMENT_WEBHOOK_SECRET : '';
    if ($secret === '' || $signatureHeader === '') {
        return ['code' => 401, 'payload' => ['success' => false, 'message' => 'Missing webhook signature']];
    }
    $expected = hash_hmac('sha256', $rawBody, $secret);
    if (!hash_equals($expected, trim($signatureHeader))) {
        return ['code' => 401, 'payload' => ['success' => false, 'message' => 'Invalid webhook signature']];
    }

    $data = json_decode($rawBody ?: '{}', true);
    if (!is_array($data)) {
        return ['code' => 400, 'payload' => ['success' => false, 'message' => 'Invalid JSON payload']];
    }

    $bookingId = trim((string)($data['bookingId'] ?? ''));
    $providerTxId = trim((string)($data['providerTxId'] ?? $data['paymentId'] ?? ''));
    $provider = in_array(strtolower((string)($data['provider'] ?? 'fib')), ['fib', 'fastpay', 'zaincash', 'manual'], true)
        ? strtolower((string)($data['provider'] ?? 'fib'))
        : 'fib';
    $status = strtoupper((string)($data['status'] ?? 'PAID')) === 'PAID' ? 'paid' : 'failed';
    $amount = (float)($data['amountIqd'] ?? 5000);

    if (!$bookingId || !$providerTxId) {
        return ['code' => 400, 'payload' => ['success' => false, 'message' => 'bookingId and providerTxId required']];
    }

    // Idempotency check
    try {
        $chk = $pdo->prepare('SELECT status FROM payment_transactions WHERE provider_tx_id = ? LIMIT 1');
        $chk->execute([$providerTxId]);
        $existing = $chk->fetch();
        if ($existing && $existing['status'] === 'paid') {
            return ['code' => 200, 'payload' => ['success' => true, 'idempotent' => true, 'status' => 'paid']];
        }
    } catch (Throwable $e) {
        // Optional table
    }

    kc_payment_store_tx($pdo, [
        'id' => 'TX-' . bin2hex(random_bytes(5)),
        'booking_id' => $bookingId,
        'provider' => $provider,
        'provider_tx_id' => $providerTxId,
        'amount_iqd' => $amount,
        'status' => $status,
        'raw_payload' => substr($rawBody, 0, 2000)
    ]);

    if ($status === 'paid') {
        $up = $pdo->prepare('UPDATE bookings SET payment_status = ? WHERE id = ?');
        $up->execute(['پەسەندکراو (پارەدراو بە ئۆنلاین)', $bookingId]);
    }

    return ['code' => 200, 'payload' => ['success' => true, 'bookingId' => $bookingId, 'status' => $status]];
}

function kc_payment_status(PDO $pdo, string $bookingId): array {
    if (!$bookingId) {
        return ['code' => 400, 'payload' => ['success' => false, 'message' => 'bookingId required']];
    }
    try {
        $stmt = $pdo->prepare('SELECT id, booking_id, provider, amount_iqd, status, updated_at FROM payment_transactions WHERE booking_id = ? ORDER BY updated_at DESC LIMIT 1');
        $stmt->execute([$bookingId]);
        $row = $stmt->fetch();
        return ['code' => 200, 'payload' => ['success' => true, 'transaction' => $row ?: null]];
    } catch (Throwable $e) {
        return ['code' => 200, 'payload' => ['success' => true, 'transaction' => null]];
    }
}
