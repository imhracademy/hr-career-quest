export interface VerifiedRoleAccess {
  ok: true;
  code: string;
  mode: 'role' | 'master';
  startLevel: number;
  roleLabel: string;
  cohortName: string;
  source: 'remote' | 'local';
}

export interface VerifyRoleError {
  ok: false;
  error: string;
}

export type VerifyRoleResult = VerifiedRoleAccess | VerifyRoleError;

const ACCESS_CODE_STORAGE_KEY = 'imhr_access_code_v1';
const VERIFY_API_URL = './api/verify-code.php';

// Local dev fallback ONLY (when running Vite locally without PHP)
const LOCAL_DEV_CODES: Record<
  string,
  Omit<VerifiedRoleAccess, 'ok' | 'source'>
> = {
  'IMHR-MGR6': {
    code: 'IMHR-MGR6',
    mode: 'role',
    startLevel: 6,
    roleLabel: 'HR Manager',
    cohortName: 'Manager Batch',
  },
  'IMHR-HRBP7': {
    code: 'IMHR-HRBP7',
    mode: 'role',
    startLevel: 7,
    roleLabel: 'Senior HR Manager / HRBP',
    cohortName: 'HRBP Cohort',
  },
  'IMHR-CHRO10': {
    code: 'IMHR-CHRO10',
    mode: 'role',
    startLevel: 10,
    roleLabel: 'Chief Human Resources Officer',
    cohortName: 'Executive Cohort',
  },
  'IMHR-VIP-2026': {
    code: 'IMHR-VIP-2026',
    mode: 'master',
    startLevel: 1,
    roleLabel: 'All Roles (Lv.1–10)',
    cohortName: 'VIP Demo',
  },
};

export function loadStoredAccessCode(): string {
  try {
    return window.localStorage.getItem(ACCESS_CODE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredAccessCode(code: string): void {
  try {
    if (!code) {
      window.localStorage.removeItem(ACCESS_CODE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAccessCode(): void {
  saveStoredAccessCode('');
}

export async function verifyAccessCode(
  rawCode: string,
  consume = false,
): Promise<VerifyRoleResult> {
  const code = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  if (!code) {
    return {ok: false, error: 'Please enter a valid access code.'};
  }

  try {
    const res = await fetch(VERIFY_API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({code, consume}),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok) {
        return {
          ok: true,
          code: String(json.code),
          mode: json.mode === 'master' ? 'master' : 'role',
          startLevel: Math.max(1, Math.min(10, Number(json.startLevel ?? 1))),
          roleLabel: String(json.roleLabel ?? 'HR Role'),
          cohortName: String(json.cohortName ?? 'Workshop'),
          source: 'remote',
        };
      }
      return {
        ok: false,
        error: String(json?.error || 'Invalid or expired access code.'),
      };
    }
  } catch {
    // Fall through to local dev check when PHP is not running
  }

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === '127.0.0.1' ||
      window.location.hostname === 'localhost');
  if (isLocalHost && LOCAL_DEV_CODES[code]) {
    return {
      ok: true,
      ...LOCAL_DEV_CODES[code],
      source: 'local',
    };
  }

  return {ok: false, error: 'Invalid or expired access code.'};
}
