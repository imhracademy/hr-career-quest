export interface SavedCareerSnapshot {
  version: 1;
  savedAt: number;
  playerName: string;
  playerGender: 'male' | 'female';
  level: number;
  score: number;
  levelStartScore: number;
  annualCtc: number;
  levelStartCtc: number;
  difficulty: 'easy' | 'hard';
  careerMode: 'standard' | 'fast_track';
  startLevel?: number;
  cohortName?: string;
  lives: number;
  kpis: {happiness: number; budget: number; trust: number};
  currentRoom: string;
  playerPos: {x: number; y: number; facingRight: boolean};
  masterTimerSec: number;
  masterTimerMaxSec: number;
  taskRuntime: any;
  taskTimers: Record<string, any>;
  challengeState: any;
  deskRoster: Record<string, any>;
  unlockedBenefits: any[];
  totalHiresSeated: number;
  escalationsSolved: number;
  careerTasksOnTime: number;
  careerTasksTotal: number;
  challengesClearedCount: number;
  coffeeUsedThisLevel: boolean;
  miniGameMistakeMap: Record<string, boolean>;
}

const SAVE_STORAGE_KEY = 'imhr_saved_career_v1';

export function saveCareerSnapshot(snapshot: SavedCareerSnapshot): boolean {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadCareerSnapshot(): SavedCareerSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.level !== 'number' ||
      typeof parsed.score !== 'number' ||
      !parsed.taskRuntime ||
      !parsed.deskRoster
    ) {
      return null;
    }
    return parsed as SavedCareerSnapshot;
  } catch {
    return null;
  }
}

export function clearCareerSnapshot(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
