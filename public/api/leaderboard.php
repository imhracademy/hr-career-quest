<?php
declare(strict_types=1);

require_once __DIR__ . '/_db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $pdo = imhr_get_pdo();
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database initialization failed']);
    exit;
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
        'startLevel' => (int)($row['start_level'] ?? 1),
        'cohortName' => (string)($row['cohort_name'] ?? 'open'),
    ];
}

function buildBucket(PDO $pdo, string $whereSql, array $params, ?string $playerId): array {
    $topStmt = $pdo->prepare("
        SELECT player_id, name, gender, score, peak_level, mode, start_level, cohort_name, updated_at
        FROM leaderboard
        WHERE {$whereSql}
        ORDER BY score DESC, peak_level DESC, updated_at ASC
        LIMIT 10
    ");
    $topStmt->execute($params);
    $topRows = $topStmt->fetchAll();
    $top10 = [];
    foreach ($topRows as $idx => $r) {
        $top10[] = formatEntry($r, $idx + 1);
    }

    $cntStmt = $pdo->prepare("SELECT COUNT(*) FROM leaderboard WHERE {$whereSql}");
    $cntStmt->execute($params);
    $totalPlayers = (int)$cntStmt->fetchColumn();

    $currentUser = null;
    if ($playerId !== null && $playerId !== '') {
        $uStmt = $pdo->prepare("
            SELECT player_id, name, gender, score, peak_level, mode, start_level, cohort_name, updated_at
            FROM leaderboard
            WHERE {$whereSql} AND player_id = :pid
            LIMIT 1
        ");
        $uStmt->execute(array_merge($params, [':pid' => $playerId]));
        $uRow = $uStmt->fetch();
        if ($uRow) {
            $rkStmt = $pdo->prepare("
                SELECT COUNT(*) + 1
                FROM leaderboard
                WHERE ({$whereSql}) AND (
                    score > :score
                    OR (score = :score AND peak_level > :peak_level)
                    OR (score = :score AND peak_level = :peak_level AND updated_at < :updated_at)
                )
            ");
            $rkStmt->execute(array_merge($params, [
                ':score' => (int)$uRow['score'],
                ':peak_level' => (int)$uRow['peak_level'],
                ':updated_at' => (int)$uRow['updated_at'],
            ]));
            $rk = (int)$rkStmt->fetchColumn();
            $currentUser = formatEntry($uRow, $rk);
        }
    }

    return [
        'top10' => $top10,
        'currentUser' => $currentUser,
        'totalPlayers' => $totalPlayers,
    ];
}

function buildLeaderboardResponse(PDO $pdo, ?string $playerId, string $cohortFilter = ''): array {
    $career = buildBucket($pdo, 'start_level = 1', [], $playerId);

    $roleWhere = 'start_level > 1';
    $roleParams = [];
    if ($cohortFilter !== '' && strtolower($cohortFilter) !== 'all') {
        $roleWhere .= ' AND cohort_name = :cohort';
        $roleParams[':cohort'] = $cohortFilter;
    }
    $role = buildBucket($pdo, $roleWhere, $roleParams, $playerId);

    $cohortsStmt = $pdo->query('SELECT DISTINCT cohort_name FROM leaderboard WHERE start_level > 1 AND cohort_name != "" ORDER BY cohort_name ASC');
    $cohorts = array_values(array_filter(array_column($cohortsStmt->fetchAll(), 'cohort_name')));

    return [
        'ok' => true,
        'top10' => $career['top10'],
        'currentUser' => $career['currentUser'],
        'totalPlayers' => $career['totalPlayers'],
        'career' => $career,
        'role' => array_merge($role, ['cohorts' => $cohorts]),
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
    $startLevel = max(1, min(10, (int)($data['startLevel'] ?? 1)));
    $mode = strtolower((string)($data['mode'] ?? 'easy')) === 'hard' ? 'hard' : 'easy';
    $cohortName = trim(strip_tags((string)($data['cohortName'] ?? 'open')));
    $cohortName = substr(preg_replace('/\s+/', ' ', $cohortName), 0, 40);
    if ($cohortName === '') {
        $cohortName = 'open';
    }

    // Separate best-score record for Full Career vs Direct Role Challenge so they never overwrite each other
    $storagePlayerId = $startLevel > 1 ? ($playerId . '_role_lv' . $startLevel) : $playerId;

    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $rateKey = hash('sha256', $ip . '|' . $storagePlayerId);
    $now = time();

    $rlStmt = $pdo->prepare('SELECT last_ts, window_count FROM rate_limits WHERE rate_key = :rk');
    $rlStmt->execute([':rk' => $rateKey]);
    $rlRow = $rlStmt->fetch();
    if ($rlRow && ($now - (int)$rlRow['last_ts']) < 60) {
        if ((int)$rlRow['window_count'] >= 15) {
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

    $existingStmt = $pdo->prepare('SELECT score, peak_level FROM leaderboard WHERE player_id = :pid LIMIT 1');
    $existingStmt->execute([':pid' => $storagePlayerId]);
    $existing = $existingStmt->fetch();

    if (!$existing) {
        $ins = $pdo->prepare('
            INSERT INTO leaderboard (player_id, name, gender, score, peak_level, mode, start_level, cohort_name, updated_at)
            VALUES (:pid, :name, :gender, :score, :lvl, :mode, :slvl, :cohort, :ts)
        ');
        $ins->execute([
            ':pid' => $storagePlayerId,
            ':name' => $name,
            ':gender' => $gender,
            ':score' => $score,
            ':lvl' => $peakLevel,
            ':mode' => $mode,
            ':slvl' => $startLevel,
            ':cohort' => $cohortName,
            ':ts' => $now,
        ]);
    } else {
        $prevScore = (int)$existing['score'];
        $prevLvl = (int)$existing['peak_level'];
        if ($score >= $prevScore) {
            $upd = $pdo->prepare('
                UPDATE leaderboard
                SET name = :name, gender = :gender, score = :score, peak_level = :lvl, mode = :mode, cohort_name = :cohort, updated_at = :ts
                WHERE player_id = :pid
            ');
            $upd->execute([
                ':pid' => $storagePlayerId,
                ':name' => $name,
                ':gender' => $gender,
                ':score' => $score,
                ':lvl' => max($prevLvl, $peakLevel),
                ':mode' => $mode,
                ':cohort' => $cohortName,
                ':ts' => $now,
            ]);
        } else {
            $upd = $pdo->prepare('UPDATE leaderboard SET name = :name, gender = :gender WHERE player_id = :pid');
            $upd->execute([':pid' => $storagePlayerId, ':name' => $name, ':gender' => $gender]);
        }
    }

    echo json_encode(buildLeaderboardResponse($pdo, $storagePlayerId));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $playerId = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($_GET['playerId'] ?? ''));
    $playerId = substr($playerId, 0, 64);
    $cohortFilter = trim((string)($_GET['cohort'] ?? ''));
    echo json_encode(buildLeaderboardResponse($pdo, $playerId !== '' ? $playerId : null, $cohortFilter));
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
