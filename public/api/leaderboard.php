<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

// Handle CORS preflight cleanly if needed
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$dbPath = __DIR__ . '/leaderboard.sqlite';

try {
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL;');
    $pdo->exec('PRAGMA busy_timeout = 3000;');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS leaderboard (
            player_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            gender TEXT NOT NULL,
            score INTEGER NOT NULL DEFAULT 0,
            peak_level INTEGER NOT NULL DEFAULT 1,
            mode TEXT NOT NULL DEFAULT "easy",
            updated_at INTEGER NOT NULL
        )
    ');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leaderboard_rank ON leaderboard(score DESC, peak_level DESC, updated_at ASC)');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS rate_limits (
            rate_key TEXT PRIMARY KEY,
            last_ts INTEGER NOT NULL,
            window_count INTEGER NOT NULL DEFAULT 1
        )
    ');
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database initialization failed']);
    exit;
}

function getRankForRow(PDO $pdo, array $row): int {
    $stmt = $pdo->prepare('
        SELECT COUNT(*) + 1 AS rk
        FROM leaderboard
        WHERE score > :score
           OR (score = :score AND peak_level > :peak_level)
           OR (score = :score AND peak_level = :peak_level AND updated_at < :updated_at)
    ');
    $stmt->execute([
        ':score' => (int)$row['score'],
        ':peak_level' => (int)$row['peak_level'],
        ':updated_at' => (int)$row['updated_at'],
    ]);
    return (int)$stmt->fetchColumn();
}

function formatEntry(array $row, int $rank): array {
    return [
        'rank' => $rank,
        'playerId' => (string)$row['player_id'],
        'name' => (string)$row['name'],
        'gender' => (string)$row['gender'],
        'score' => (int)$row['score'],
        'peakLevel' => (int)$row['peak_level'],
        'mode' => (string)$row['mode'],
    ];
}

function buildLeaderboardResponse(PDO $pdo, ?string $playerId): array {
    $topStmt = $pdo->query('
        SELECT player_id, name, gender, score, peak_level, mode, updated_at
        FROM leaderboard
        ORDER BY score DESC, peak_level DESC, updated_at ASC
        LIMIT 10
    ');
    $topRows = $topStmt->fetchAll();
    $top10 = [];
    foreach ($topRows as $idx => $r) {
        $top10[] = formatEntry($r, $idx + 1);
    }

    $totalPlayers = (int)$pdo->query('SELECT COUNT(*) FROM leaderboard')->fetchColumn();

    $currentUser = null;
    if ($playerId !== null && $playerId !== '') {
        $uStmt = $pdo->prepare('SELECT player_id, name, gender, score, peak_level, mode, updated_at FROM leaderboard WHERE player_id = :pid LIMIT 1');
        $uStmt->execute([':pid' => $playerId]);
        $uRow = $uStmt->fetch();
        if ($uRow) {
            $rk = getRankForRow($pdo, $uRow);
            $currentUser = formatEntry($uRow, $rk);
        }
    }

    return [
        'ok' => true,
        'top10' => $top10,
        'currentUser' => $currentUser,
        'totalPlayers' => $totalPlayers,
    ];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid JSON payload']);
        exit;
    }

    $playerId = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($data['playerId'] ?? ''));
    $playerId = substr($playerId, 0, 64);

    $name = trim(strip_tags((string)($data['name'] ?? '')));
    $name = preg_replace('/\s+/', ' ', $name);
    $nameLen = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);

    if ($playerId === '' || $nameLen < 2 || $nameLen > 30) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Valid playerId and name (2-30 chars) required']);
        exit;
    }

    $gender = strtolower((string)($data['gender'] ?? 'male'));
    if ($gender !== 'female' && $gender !== 'male') {
        $gender = 'male';
    }

    $score = max(0, min(9999999, (int)($data['score'] ?? 0)));
    $peakLevel = max(1, min(10, (int)($data['peakLevel'] ?? 1)));
    $mode = strtolower((string)($data['mode'] ?? 'easy')) === 'hard' ? 'hard' : 'easy';

    // Basic rate limiting: max 12 submissions per 60s per IP
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $rateKey = hash('sha256', $ip . '|' . $playerId);
    $now = time();

    $rlStmt = $pdo->prepare('SELECT last_ts, window_count FROM rate_limits WHERE rate_key = :rk');
    $rlStmt->execute([':rk' => $rateKey]);
    $rlRow = $rlStmt->fetch();
    if ($rlRow && ($now - (int)$rlRow['last_ts']) < 60) {
        if ((int)$rlRow['window_count'] >= 12) {
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'Too many submissions. Please wait a moment.']);
            exit;
        }
        $pdo->prepare('UPDATE rate_limits SET window_count = window_count + 1 WHERE rate_key = :rk')
            ->execute([':rk' => $rateKey]);
    } else {
        $pdo->prepare('
            INSERT INTO rate_limits (rate_key, last_ts, window_count)
            VALUES (:rk, :ts, 1)
            ON CONFLICT(rate_key) DO UPDATE SET last_ts = excluded.last_ts, window_count = 1
        ')->execute([':rk' => $rateKey, ':ts' => $now]);
    }

    // Keep player's best score; update profile name/gender/peakLevel/mode if better or equal
    $existingStmt = $pdo->prepare('SELECT score, peak_level FROM leaderboard WHERE player_id = :pid LIMIT 1');
    $existingStmt->execute([':pid' => $playerId]);
    $existing = $existingStmt->fetch();

    if (!$existing) {
        $ins = $pdo->prepare('
            INSERT INTO leaderboard (player_id, name, gender, score, peak_level, mode, updated_at)
            VALUES (:pid, :name, :gender, :score, :lvl, :mode, :ts)
        ');
        $ins->execute([
            ':pid' => $playerId,
            ':name' => $name,
            ':gender' => $gender,
            ':score' => $score,
            ':lvl' => $peakLevel,
            ':mode' => $mode,
            ':ts' => $now,
        ]);
    } else {
        $prevScore = (int)$existing['score'];
        $prevLvl = (int)$existing['peak_level'];
        if ($score >= $prevScore) {
            $upd = $pdo->prepare('
                UPDATE leaderboard
                SET name = :name, gender = :gender, score = :score, peak_level = :lvl, mode = :mode, updated_at = :ts
                WHERE player_id = :pid
            ');
            $upd->execute([
                ':pid' => $playerId,
                ':name' => $name,
                ':gender' => $gender,
                ':score' => $score,
                ':lvl' => max($prevLvl, $peakLevel),
                ':mode' => $mode,
                ':ts' => $now,
            ]);
        } else {
            // Still update player name/gender if edited
            $upd = $pdo->prepare('UPDATE leaderboard SET name = :name, gender = :gender WHERE player_id = :pid');
            $upd->execute([':pid' => $playerId, ':name' => $name, ':gender' => $gender]);
        }
    }

    echo json_encode(buildLeaderboardResponse($pdo, $playerId));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $playerId = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($_GET['playerId'] ?? ''));
    $playerId = substr($playerId, 0, 64);
    echo json_encode(buildLeaderboardResponse($pdo, $playerId !== '' ? $playerId : null));
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
