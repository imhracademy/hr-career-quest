<?php
declare(strict_types=1);

session_start();
require_once __DIR__ . '/_db.php';

// Configure password via Hostinger environment variable IMHR_ADMIN_PASSWORD (or change fallback below)
$ADMIN_PASS = getenv('IMHR_ADMIN_PASSWORD') ?: 'IMHR-Admin-2026!';

if (isset($_GET['logout'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: admin-codes.php');
    exit;
}

$loginError = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['admin_password'])) {
    if (hash_equals($ADMIN_PASS, (string)$_POST['admin_password'])) {
        $_SESSION['imhr_admin_authed'] = true;
        header('Location: admin-codes.php');
        exit;
    } else {
        $loginError = 'Incorrect password.';
    }
}

$isAuthed = !empty($_SESSION['imhr_admin_authed']);
$flash = '';

if ($isAuthed) {
    $pdo = imhr_get_pdo();

    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
        $action = (string)$_POST['action'];

        if ($action === 'save_code') {
            $code = strtoupper(preg_replace('/[^A-Z0-9_-]/', '', trim((string)($_POST['code'] ?? ''))));
            $mode = ($_POST['mode'] ?? 'role') === 'master' ? 'master' : 'role';
            $startLevel = max(1, min(10, (int)($_POST['start_level'] ?? 6)));
            $roleLabel = trim((string)($_POST['role_label'] ?? 'HR Role'));
            $cohortName = trim((string)($_POST['cohort_name'] ?? 'Workshop'));
            $maxUses = max(0, (int)($_POST['max_uses'] ?? 0));
            $expiresAt = trim((string)($_POST['expires_at'] ?? ''));

            if ($code !== '') {
                $stmt = $pdo->prepare('
                    INSERT INTO access_codes (code, mode, start_level, role_label, cohort_name, max_uses, used_count, expires_at, is_active, created_at)
                    VALUES (:code, :mode, :lvl, :label, :cohort, :maxu, 0, :exp, 1, :ts)
                    ON CONFLICT(code) DO UPDATE SET
                        mode = excluded.mode,
                        start_level = excluded.start_level,
                        role_label = excluded.role_label,
                        cohort_name = excluded.cohort_name,
                        max_uses = excluded.max_uses,
                        expires_at = excluded.expires_at
                ');
                $stmt->execute([
                    ':code' => $code,
                    ':mode' => $mode,
                    ':lvl' => $startLevel,
                    ':label' => $roleLabel ?: 'HR Role',
                    ':cohort' => $cohortName ?: 'Workshop',
                    ':maxu' => $maxUses,
                    ':exp' => $expiresAt,
                    ':ts' => time(),
                ]);
                $flash = "Saved code: {$code}";
            }
        } elseif ($action === 'toggle_active' && isset($_POST['code'])) {
            $code = (string)$_POST['code'];
            $pdo->prepare('UPDATE access_codes SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE code = :code')
                ->execute([':code' => $code]);
            $flash = "Toggled status for: {$code}";
        } elseif ($action === 'delete_code' && isset($_POST['code'])) {
            $code = (string)$_POST['code'];
            $pdo->prepare('DELETE FROM access_codes WHERE code = :code')->execute([':code' => $code]);
            $flash = "Deleted code: {$code}";
        }
    }

    $codes = $pdo->query('SELECT * FROM access_codes ORDER BY created_at DESC, code ASC')->fetchAll();
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>IMHR Academy — Role Access Codes Admin</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #091920; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { max-width: 980px; margin: 0 auto; background: #102a36; border: 2px solid #14b8a6; border-radius: 14px; padding: 20px; }
    h1 { margin: 0 0 6px; color: #fcd34d; font-size: 22px; }
    .muted { color: #94a3b8; font-size: 13px; margin-bottom: 16px; }
    input, select, button { padding: 8px 10px; border-radius: 8px; border: 1px solid #334155; font-size: 13px; }
    input, select { background: #f8fafc; color: #0f172a; font-weight: 600; }
    button { cursor: pointer; font-weight: 700; border: none; }
    .btn-primary { background: #14967f; color: #fff; }
    .btn-warn { background: #d97706; color: #fff; }
    .btn-danger { background: #be123c; color: #fff; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
    th, td { padding: 9px 10px; border-bottom: 1px solid #1e3a48; text-align: left; }
    th { color: #5eead4; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .pill-on { background: #065f46; color: #a7f3d0; }
    .pill-off { background: #7f1d1d; color: #fecaca; }
    .flash { background: #064e3b; border: 1px solid #34d399; color: #a7f3d0; padding: 8px 12px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div>
        <h1>IMHR Academy — Role Access Codes</h1>
        <div class="muted">Create, toggle, expire, and monitor workshop &amp; VIP access codes.</div>
      </div>
      <?php if ($isAuthed): ?>
        <a href="?logout=1" style="color:#fcd34d;font-weight:700;font-size:13px;">Logout</a>
      <?php endif; ?>
    </div>

    <?php if (!$isAuthed): ?>
      <form method="post" style="max-width:340px;display:flex;flex-direction:column;gap:10px;">
        <label style="font-size:13px;font-weight:700;">Admin Password</label>
        <input type="password" name="admin_password" required placeholder="Enter admin password" />
        <?php if ($loginError): ?>
          <div style="color:#fda4af;font-size:12px;font-weight:700;"><?= htmlspecialchars($loginError) ?></div>
        <?php endif; ?>
        <button type="submit" class="btn-primary">Sign In</button>
      </form>
    <?php else: ?>
      <?php if ($flash): ?>
        <div class="flash"><?= htmlspecialchars($flash) ?></div>
      <?php endif; ?>

      <form method="post" style="background:#0b1e26;padding:14px;border-radius:10px;border:1px solid #1e3a48;">
        <input type="hidden" name="action" value="save_code" />
        <div class="grid">
          <input name="code" required placeholder="Code (e.g. IMHR-MGR6)" />
          <select name="mode">
            <option value="role">Role-Specific</option>
            <option value="master">Master (Lv.1–10)</option>
          </select>
          <select name="start_level">
            <?php for ($i = 1; $i <= 10; $i++): ?>
              <option value="<?= $i ?>" <?= $i === 6 ? 'selected' : '' ?>>Start Lv.<?= $i ?></option>
            <?php endfor; ?>
          </select>
          <input name="role_label" placeholder="Role Label (e.g. HR Manager)" />
          <input name="cohort_name" placeholder="Cohort (e.g. Batch-12)" />
          <input type="number" name="max_uses" min="0" value="0" placeholder="Max Uses (0=unlimited)" />
          <input type="date" name="expires_at" title="Optional Expiry Date" />
        </div>
        <button type="submit" class="btn-primary">+ Create / Update Access Code</button>
      </form>

      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Mode</th>
              <th>Start Lv</th>
              <th>Cohort</th>
              <th>Uses</th>
              <th>Expires</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <?php foreach ($codes as $c): ?>
              <tr>
                <td><strong><?= htmlspecialchars($c['code']) ?></strong><br><small style="color:#94a3b8;"><?= htmlspecialchars($c['role_label']) ?></small></td>
                <td><?= htmlspecialchars($c['mode']) ?></td>
                <td>Lv.<?= (int)$c['start_level'] ?></td>
                <td><?= htmlspecialchars($c['cohort_name']) ?></td>
                <td><?= (int)$c['used_count'] ?> / <?= (int)$c['max_uses'] === 0 ? '∞' : (int)$c['max_uses'] ?></td>
                <td><?= $c['expires_at'] ? htmlspecialchars($c['expires_at']) : 'Never' ?></td>
                <td>
                  <span class="pill <?= (int)$c['is_active'] === 1 ? 'pill-on' : 'pill-off' ?>">
                    <?= (int)$c['is_active'] === 1 ? 'ACTIVE' : 'INACTIVE' ?>
                  </span>
                </td>
                <td style="display:flex;gap:6px;">
                  <form method="post" style="margin:0;">
                    <input type="hidden" name="action" value="toggle_active" />
                    <input type="hidden" name="code" value="<?= htmlspecialchars($c['code']) ?>" />
                    <button type="submit" class="btn-warn"><?= (int)$c['is_active'] === 1 ? 'Disable' : 'Enable' ?></button>
                  </form>
                  <form method="post" style="margin:0;" onsubmit="return confirm('Delete code <?= htmlspecialchars($c['code']) ?>?');">
                    <input type="hidden" name="action" value="delete_code" />
                    <input type="hidden" name="code" value="<?= htmlspecialchars($c['code']) ?>" />
                    <button type="submit" class="btn-danger">Delete</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </div>
</body>
</html>
