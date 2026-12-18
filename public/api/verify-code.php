<?php
declare(strict_types=1);

require_once __DIR__ . '/_db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
    exit;
}

$code = strtoupper(trim((string)($data['code'] ?? '')));
$code = preg_replace('/[^A-Z0-9_-]/', '', $code);
$consume = !empty($data['consume']);

if ($code === '' || strlen($code) > 40) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid access code.']);
    exit;
}

try {
    $pdo = imhr_get_pdo();
    $stmt = $pdo->prepare('SELECT * FROM access_codes WHERE code = :code LIMIT 1');
    $stmt->execute([':code' => $code]);
    $row = $stmt->fetch();

    if (!$row) {
        echo json_encode(['ok' => false, 'error' => 'Invalid access code.']);
        exit;
    }

    if ((int)$row['is_active'] !== 1) {
        echo json_encode(['ok' => false, 'error' => 'This access code has been deactivated.']);
        exit;
    }

    $expiresAt = trim((string)$row['expires_at']);
    if ($expiresAt !== '') {
        $expTs = strtotime($expiresAt . (strlen($expiresAt) === 10 ? ' 23:59:59' : ''));
        if ($expTs !== false && time() > $expTs) {
            echo json_encode(['ok' => false, 'error' => 'This access code has expired.']);
            exit;
        }
    }

    $maxUses = (int)$row['max_uses'];
    $usedCount = (int)$row['used_count'];
    if ($maxUses > 0 && $usedCount >= $maxUses) {
        echo json_encode(['ok' => false, 'error' => 'This access code has reached its maximum usage limit.']);
        exit;
    }

    if ($consume) {
        $upd = $pdo->prepare('UPDATE access_codes SET used_count = used_count + 1 WHERE code = :code');
        $upd->execute([':code' => $code]);
    }

    echo json_encode([
        'ok' => true,
        'code' => (string)$row['code'],
        'mode' => (string)$row['mode'] === 'master' ? 'master' : 'role',
        'startLevel' => max(1, min(10, (int)$row['start_level'])),
        'roleLabel' => (string)$row['role_label'],
        'cohortName' => (string)$row['cohort_name'],
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Verification failed']);
}
