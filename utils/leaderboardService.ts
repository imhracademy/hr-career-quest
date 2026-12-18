export type PlayerGender = 'male' | 'female';

export interface PlayerProfile {
  playerId: string;
  name: string;
  gender: PlayerGender;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  gender: PlayerGender;
  score: number;
  peakLevel: number;
  mode: 'easy' | 'hard';
  startLevel?: number;
  cohortName?: string;
}

export interface LeaderboardBucket {
  top10: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  totalPlayers: number;
  cohorts?: string[];
}

export interface LeaderboardResponse {
  ok: boolean;
  top10: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  totalPlayers: number;
  career: LeaderboardBucket;
  role: LeaderboardBucket;
  source: 'remote' | 'local';
}

const PROFILE_STORAGE_KEY = 'imhr_player_profile_v1';
const PLAYER_ID_STORAGE_KEY = 'imhr_player_id_v1';
const LOCAL_LB_STORAGE_KEY = 'imhr_local_leaderboard_v3';
const API_URL = './api/leaderboard.php';

interface StoredLocalRow {
  playerId: string;
  name: string;
  gender: PlayerGender;
  score: number;
  peakLevel: number;
  mode: 'easy' | 'hard';
  startLevel: number;
  cohortName: string;
  updatedAt: number;
}

export function getOrCreatePlayerId(): string {
  try {
    const existing = window.localStorage.getItem(PLAYER_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      'imhr_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 10);
    window.localStorage.setItem(PLAYER_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'imhr_guest_' + Math.random().toString(36).slice(2, 10);
  }
}

export function loadPlayerProfile(): PlayerProfile {
  const playerId = getOrCreatePlayerId();
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        playerId,
        name: typeof parsed.name === 'string' ? parsed.name : '',
        gender: parsed.gender === 'female' ? 'female' : 'male',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {playerId, name: '', gender: 'male'};
}

export function savePlayerProfile(
  name: string,
  gender: PlayerGender,
): PlayerProfile {
  const playerId = getOrCreatePlayerId();
  const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 30);
  const profile: PlayerProfile = {playerId, name: cleanName, gender};
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
  return profile;
}

function getLocalRows(): StoredLocalRow[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_LB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (r) =>
              r &&
              typeof r.playerId === 'string' &&
              !r.playerId.startsWith('seed_'),
          )
          .map((r) => ({
            ...r,
            startLevel: typeof r.startLevel === 'number' ? r.startLevel : 1,
            cohortName:
              typeof r.cohortName === 'string' ? r.cohortName : 'open',
          }));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function rankBucket(
  rows: StoredLocalRow[],
  playerId: string,
  cohortFilter?: string,
): LeaderboardBucket {
  const filtered =
    cohortFilter && cohortFilter.toLowerCase() !== 'all'
      ? rows.filter((r) => r.cohortName === cohortFilter)
      : rows;

  const sorted = [...filtered].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.peakLevel !== a.peakLevel) return b.peakLevel - a.peakLevel;
    return a.updatedAt - b.updatedAt;
  });

  const ranked: LeaderboardEntry[] = sorted.map((r, idx) => ({
    rank: idx + 1,
    playerId: r.playerId,
    name: r.name,
    gender: r.gender,
    score: r.score,
    peakLevel: r.peakLevel,
    mode: r.mode,
    startLevel: r.startLevel,
    cohortName: r.cohortName,
  }));

  const cohorts = Array.from(
    new Set(rows.map((r) => r.cohortName).filter((c) => c && c !== 'open')),
  ).sort();

  const currentUser =
    ranked.find(
      (r) =>
        r.playerId === playerId || r.playerId.startsWith(`${playerId}_role_`),
    ) ?? null;

  return {
    top10: ranked.slice(0, 10),
    currentUser,
    totalPlayers: ranked.length,
    cohorts,
  };
}

function buildLocalResponse(
  rows: StoredLocalRow[],
  playerId: string,
  cohortFilter?: string,
): LeaderboardResponse {
  const careerRows = rows.filter((r) => (r.startLevel ?? 1) === 1);
  const roleRows = rows.filter((r) => (r.startLevel ?? 1) > 1);

  const career = rankBucket(careerRows, playerId);
  const role = rankBucket(roleRows, playerId, cohortFilter);

  return {
    ok: true,
    top10: career.top10,
    currentUser: career.currentUser,
    totalPlayers: career.totalPlayers,
    career,
    role,
    source: 'local',
  };
}

export async function fetchLeaderboard(
  playerId: string,
  cohortFilter = '',
): Promise<LeaderboardResponse> {
  try {
    const qs = new URLSearchParams({playerId});
    if (cohortFilter) qs.set('cohort', cohortFilter);
    const res = await fetch(`${API_URL}?${qs.toString()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.top10)) {
        const career: LeaderboardBucket = json.career ?? {
          top10: json.top10,
          currentUser: json.currentUser ?? null,
          totalPlayers: Number(json.totalPlayers ?? json.top10.length),
        };
        const role: LeaderboardBucket = json.role ?? {
          top10: [],
          currentUser: null,
          totalPlayers: 0,
          cohorts: [],
        };
        return {
          ok: true,
          top10: career.top10,
          currentUser: career.currentUser,
          totalPlayers: career.totalPlayers,
          career,
          role,
          source: 'remote',
        };
      }
    }
  } catch {
    // Fallback cleanly to local leaderboard when PHP is unavailable
  }

  return buildLocalResponse(getLocalRows(), playerId, cohortFilter);
}

export async function submitLeaderboardScore(payload: {
  playerId: string;
  name: string;
  gender: PlayerGender;
  score: number;
  peakLevel: number;
  mode: 'easy' | 'hard';
  startLevel?: number;
  cohortName?: string;
}): Promise<LeaderboardResponse> {
  const cleanName = payload.name.trim().replace(/\s+/g, ' ').slice(0, 30);
  const cleanScore = Math.max(0, Math.round(payload.score));
  const cleanLevel = Math.max(1, Math.min(10, Math.round(payload.peakLevel)));
  const cleanStartLevel = Math.max(
    1,
    Math.min(10, Math.round(payload.startLevel ?? 1)),
  );
  const cleanCohort = (payload.cohortName ?? 'open').trim() || 'open';

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        playerId: payload.playerId,
        name: cleanName,
        gender: payload.gender,
        score: cleanScore,
        peakLevel: cleanLevel,
        mode: payload.mode,
        startLevel: cleanStartLevel,
        cohortName: cleanCohort,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.top10)) {
        const career: LeaderboardBucket = json.career ?? {
          top10: json.top10,
          currentUser: json.currentUser ?? null,
          totalPlayers: Number(json.totalPlayers ?? json.top10.length),
        };
        const role: LeaderboardBucket = json.role ?? {
          top10: [],
          currentUser: null,
          totalPlayers: 0,
          cohorts: [],
        };
        return {
          ok: true,
          top10: career.top10,
          currentUser: career.currentUser,
          totalPlayers: career.totalPlayers,
          career,
          role,
          source: 'remote',
        };
      }
    }
  } catch {
    // Fallback cleanly to local leaderboard
  }

  const rows = getLocalRows();
  const storageId =
    cleanStartLevel > 1
      ? `${payload.playerId}_role_lv${cleanStartLevel}`
      : payload.playerId;
  const idx = rows.findIndex((r) => r.playerId === storageId);
  const now = Math.floor(Date.now() / 1000);

  if (idx === -1) {
    rows.push({
      playerId: storageId,
      name: cleanName,
      gender: payload.gender,
      score: cleanScore,
      peakLevel: cleanLevel,
      mode: payload.mode,
      startLevel: cleanStartLevel,
      cohortName: cleanCohort,
      updatedAt: now,
    });
  } else {
    const prev = rows[idx];
    if (cleanScore >= prev.score) {
      rows[idx] = {
        ...prev,
        name: cleanName,
        gender: payload.gender,
        score: cleanScore,
        peakLevel: Math.max(prev.peakLevel, cleanLevel),
        mode: payload.mode,
        startLevel: cleanStartLevel,
        cohortName: cleanCohort,
        updatedAt: now,
      };
    } else {
      rows[idx] = {...prev, name: cleanName, gender: payload.gender};
    }
  }

  try {
    window.localStorage.setItem(LOCAL_LB_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore
  }

  return buildLocalResponse(rows, payload.playerId);
}
