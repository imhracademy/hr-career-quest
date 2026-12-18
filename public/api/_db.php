<?php
declare(strict_types=1);

function imhr_get_pdo(): PDO {
    $dbPath = __DIR__ . '/leaderboard.sqlite';
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL;');
    $pdo->exec('PRAGMA busy_timeout = 3000;');

    // Leaderboard table + safe auto-migration for start_level & cohort_name
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS leaderboard (
            player_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            gender TEXT NOT NULL,
            score INTEGER NOT NULL DEFAULT 0,
            peak_level INTEGER NOT NULL DEFAULT 1,
            mode TEXT NOT NULL DEFAULT "easy",
            start_level INTEGER NOT NULL DEFAULT 1,
            cohort_name TEXT NOT NULL DEFAULT "open",
            updated_at INTEGER NOT NULL
        )
    ');

    $colsStmt = $pdo->query('PRAGMA table_info(leaderboard)');
    $cols = array_column($colsStmt->fetchAll(), 'name');
    if (!in_array('start_level', $cols, true)) {
        $pdo->exec('ALTER TABLE leaderboard ADD COLUMN start_level INTEGER NOT NULL DEFAULT 1');
    }
    if (!in_array('cohort_name', $cols, true)) {
        $pdo->exec('ALTER TABLE leaderboard ADD COLUMN cohort_name TEXT NOT NULL DEFAULT "open"');
    }
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_leaderboard_rank ON leaderboard(score DESC, peak_level DESC, updated_at ASC)');

    // Rate limits table
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS rate_limits (
            rate_key TEXT PRIMARY KEY,
            last_ts INTEGER NOT NULL,
            window_count INTEGER NOT NULL DEFAULT 1
        )
    ');

    // Role & Workshop Access Codes table
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS access_codes (
            code TEXT PRIMARY KEY,
            mode TEXT NOT NULL DEFAULT "role",
            start_level INTEGER NOT NULL DEFAULT 6,
            role_label TEXT NOT NULL DEFAULT "HR Manager",
            cohort_name TEXT NOT NULL DEFAULT "Workshop",
            max_uses INTEGER NOT NULL DEFAULT 0,
            used_count INTEGER NOT NULL DEFAULT 0,
            expires_at TEXT NOT NULL DEFAULT "",
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at INTEGER NOT NULL
        )
    ');

    // Seed starter codes only if table is empty
    $countCodes = (int)$pdo->query('SELECT COUNT(*) FROM access_codes')->fetchColumn();
    if ($countCodes === 0) {
        $now = time();
        $seedStmt = $pdo->prepare('
            INSERT OR IGNORE INTO access_codes
            (code, mode, start_level, role_label, cohort_name, max_uses, used_count, expires_at, is_active, created_at)
            VALUES (:code, :mode, :lvl, :label, :cohort, 0, 0, "", 1, :ts)
        ');
        $defaults = [
            ['IMHR-MGR6', 'role', 6, 'HR Manager', 'Manager Batch'],
            ['IMHR-HRBP7', 'role', 7, 'Senior HR Manager / HRBP', 'HRBP Cohort'],
            ['IMHR-CHRO10', 'role', 10, 'Chief Human Resources Officer', 'Executive Cohort'],
            ['IMHR-VIP-2026', 'master', 1, 'All Roles (Lv.1–10)', 'VIP Demo'],
        ];
        foreach ($defaults as $d) {
            $seedStmt->execute([
                ':code' => $d[0],
                ':mode' => $d[1],
                ':lvl' => $d[2],
                ':label' => $d[3],
                ':cohort' => $d[4],
                ':ts' => $now,
            ]);
        }
    }

    return $pdo;
}
