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
}

export interface LeaderboardResponse {
  ok: boolean;
  top10: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  totalPlayers: number;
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
  updatedAt: number;
}

const SEEDED_SAMPLE_PLAYERS: StoredLocalRow[] = [];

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

export function savePlayerProfile(name: string, gender: PlayerGender): PlayerProfile {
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
        return parsed.filter(
          (r) => r && typeof r.playerId === 'string' && !r.playerId.startsWith('seed_'),
        );
      }
    }
  } catch {
    // ignore
  }
  return [...SEEDED_SAMPLE_PLAYERS];
}

function sortAndRankLocal(
  rows: StoredLocalRow[],
  playerId: string,
): LeaderboardResponse {
  const sorted = [...rows].sort((a, b) => {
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
  }));

  const top10 = ranked.slice(0, 10);
  const currentUser = ranked.find((r) => r.playerId === playerId) ?? null;

  return {
    ok: true,
    top10,
    currentUser,
    totalPlayers: ranked.length,
    source: 'local',
  };
}

export async function fetchLeaderboard(
  playerId: string,
): Promise<LeaderboardResponse> {
  try {
    const res = await fetch(
      `${API_URL}?playerId=${encodeURIComponent(playerId)}`,
      {method: 'GET', cache: 'no-store'},
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.top10)) {
        return {
          ok: true,
          top10: json.top10,
          currentUser: json.currentUser ?? null,
          totalPlayers: Number(json.totalPlayers ?? json.top10.length),
          source: 'remote',
        };
      }
    }
  } catch {
    // Fallback cleanly to local leaderboard when PHP is unavailable (e.g. Vite local preview)
  }

  return sortAndRankLocal(getLocalRows(), playerId);
}

export async function submitLeaderboardScore(payload: {
  playerId: string;
  name: string;
  gender: PlayerGender;
  score: number;
  peakLevel: number;
  mode: 'easy' | 'hard';
}): Promise<LeaderboardResponse> {
  const cleanName = payload.name.trim().replace(/\s+/g, ' ').slice(0, 30);
  const cleanScore = Math.max(0, Math.round(payload.score));
  const cleanLevel = Math.max(1, Math.min(10, Math.round(payload.peakLevel)));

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
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.top10)) {
        return {
          ok: true,
          top10: json.top10,
          currentUser: json.currentUser ?? null,
          totalPlayers: Number(json.totalPlayers ?? json.top10.length),
          source: 'remote',
        };
      }
    }
  } catch {
    // Fallback cleanly to local leaderboard
  }

  // Local fallback: update or insert keeping player's best score
  const rows = getLocalRows();
  const idx = rows.findIndex((r) => r.playerId === payload.playerId);
  const now = Math.floor(Date.now() / 1000);

  if (idx === -1) {
    rows.push({
      playerId: payload.playerId,
      name: cleanName,
      gender: payload.gender,
      score: cleanScore,
      peakLevel: cleanLevel,
      mode: payload.mode,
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

  return sortAndRankLocal(rows, payload.playerId);
}
