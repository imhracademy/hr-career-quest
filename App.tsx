// tslint:disable
/* eslint-disable */
import {
  Activity,
  Clock,
  Gamepad,
  Heart,
  HelpCircle,
  Home,
  Info,
  KeyRound,
  Menu,
  Play,
  RotateCw,
  Save,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  createInitialDeskRoster,
  DEPARTMENT_DESKS,
  DEPARTMENT_IDS,
  DepartmentId,
  DeskOccupantRecord,
  DeskSeatSpec,
  ExitDoor,
  getPlayerDeskIdForLevel,
  getRoomAmbientCast,
  getRoomLayout,
  getTotalCompanyDeskCount,
  InteractivePropType,
  OfficeProp,
  PropAssetKey,
  ROOM_META,
  RoomId,
} from './buildingData';
import AppraisalLetterModal from './AppraisalLetterModal';
import BuildingMapModal, {DeptHeadcountInfo} from './BuildingMapModal';
import ImhrLogo from './ImhrLogo';
import LeaderboardModal from './LeaderboardModal';
import {
  clearCareerSnapshot,
  loadCareerSnapshot,
  saveCareerSnapshot,
  SavedCareerSnapshot,
} from './utils/saveGame';
import {
  clearStoredAccessCode,
  loadStoredAccessCode,
  saveStoredAccessCode,
  VerifiedRoleAccess,
  verifyAccessCode,
} from './utils/roleAccessService';
import {
  fetchLeaderboard,
  LeaderboardResponse,
  loadPlayerProfile,
  PlayerGender,
  savePlayerProfile,
  submitLeaderboardScore,
} from './utils/leaderboardService';
import {
  AllocatedCharacter,
  CharacterId,
  CharacterRegistry,
  drawElenaAccessoryOverlay,
  getCharacterIdForSprite,
  getElenaTintedSheet,
  RosterDept,
} from './characterRoster';
import {getConfig, STORAGE_KEYS, THEME} from './constants';
import LiveIncidentsModal, {
  ActiveEmployeeComplaint,
  ActiveFacilityAlert,
  ActiveManagerEscalation,
  createEmployeeComplaint,
  createFacilityAlert,
  createManagerEscalation,
  LiveIncidentModalPayload,
  LiveIncidentModalResult,
  RoomIncidentBadge,
} from './LiveIncidentsModal';
import {
  AppraisalPackage,
  AttemptStatus,
  calculateAppraisalPackage,
  CandidateProfile,
  CareerMode,
  DEPARTMENTS,
  DifficultyMode,
  estimateStartingCtcForLevel,
  getCumulativeBenefitsUpToLevel,
  getHardModeMajorFailurePenalty,
  getHardModeOverduePenalty,
  getHardModeTaskDurationSec,
  getLevelChallenge,
  getLevelConfig,
  getMasterLevelTimerSec,
  getPlayerWardrobeTier,
  getPolicyTipsForLevel,
  getTaskPenaltyCategory,
  getTasksForLevel,
  hydrateTasksWithRegistry,
  KpiDelta,
  NpcSpriteId,
  PracticalTaskDef,
  RankBenefits,
  RANK_BENEFITS,
  SopAuditCriterion,
  SPRITES_WITH_WALK,
  STARTING_ANNUAL_CTC,
} from './hrContent';
import {
  SpriteActionConfig,
  SpriteAnimationState,
  SpriteRenderer,
} from './SpriteRenderer';
import {
  HardModeMistakeBadge,
  HardModeTimeoutBanner,
} from './PopupTimerHeader';
import TactileStationModal, {
  TactileStationPayload,
  TactileStationResult,
} from './TactileStationModal';
import {
  approach,
  createTouchState,
  FloatingStick,
  shapeStick,
  TapButton,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  drawAsset,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAssets,
  useAutoFocus,
  useInput,
  useIsMobile,
  usePageVisibility,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

const BACKGROUND_MUSIC_URL = 'assets/audio/bgm_office_lounge.mp3';
const TOTAL_LEVELS = getConfig('totalLevels');
const TOTAL_COMPANY_DESKS = getTotalCompanyDeskCount();

const ASSETS_MANIFEST: Record<string, string> = {
  // 4 Rank-Based Player Wardrobe Spritesheets (Idle + Walk = 8 sheets)
  player_hr_junior_idle: 'assets/images/player_hr_junior_idle.png',
  player_hr_junior_walk: 'assets/images/player_hr_junior_walk.png',
  player_hr_mid_idle: 'assets/images/player_hr_mid_idle.png',
  player_hr_mid_walk: 'assets/images/player_hr_mid_walk.png',
  player_hr_manager_idle: 'assets/images/player_hr_manager_idle.png',
  player_hr_manager_walk: 'assets/images/player_hr_manager_walk.png',
  player_hr_exec_idle: 'assets/images/player_hr_exec_idle.png',
  player_hr_exec_walk: 'assets/images/player_hr_exec_walk.png',
  player_female_junior_idle: 'assets/images/player_female_junior_idle.png',
  player_female_junior_walk: 'assets/images/player_female_junior_walk.png',
  player_female_mid_idle: 'assets/images/player_female_mid_idle.png',
  player_female_mid_walk: 'assets/images/player_female_mid_walk.png',
  player_female_manager_idle: 'assets/images/player_female_manager_idle.png',
  player_female_manager_walk: 'assets/images/player_female_manager_walk.png',
  player_female_exec_idle: 'assets/images/player_female_exec_idle.png',
  player_female_exec_walk: 'assets/images/player_female_exec_walk.png',

  // 7 Corporate Building Room Backgrounds
  dept_bg_reception: 'assets/images/dept_bg_reception.png',
  dept_bg_it: 'assets/images/dept_bg_it.png',
  dept_bg_finance: 'assets/images/dept_bg_finance.png',
  dept_bg_sales: 'assets/images/dept_bg_sales.png',
  office_bg_junior: 'assets/images/office_bg_junior.png',
  office_bg_manager: 'assets/images/office_bg_manager.png',
  office_bg_executive: 'assets/images/office_bg_executive.png',

  // 20-Character Roster Spritesheets (10 Male + 10 Female — 9 Brand-New + Existing/Legacy)
  player_hr_idle: 'assets/images/player_hr_idle.png',
  player_hr_walk: 'assets/images/player_hr_walk.png',
  coworker_analyst_idle: 'assets/images/coworker_analyst_idle.png',
  coworker_manager_idle: 'assets/images/coworker_manager_idle.png',
  executive_ceo_idle: 'assets/images/executive_ceo_idle.png',
  npc_hr_female_idle: 'assets/images/npc_hr_female_idle.png',
  npc_hr_female_walk: 'assets/images/npc_hr_female_walk.png',
  npc_hr_female_alt_idle: 'assets/images/npc_hr_female_alt_idle.png',
  npc_hr_male_idle: 'assets/images/npc_hr_male_idle.png',
  npc_hr_male_walk: 'assets/images/npc_hr_male_walk.png',
  npc_tech_female_idle: 'assets/images/npc_tech_female_idle.png',
  npc_tech_female_walk: 'assets/images/npc_tech_female_walk.png',
  npc_tech_female_alt_idle: 'assets/images/npc_tech_female_alt_idle.png',
  npc_tech_male_idle: 'assets/images/npc_tech_male_idle.png',
  npc_tech_male_walk: 'assets/images/npc_tech_male_walk.png',
  npc_tech_male_alt_idle: 'assets/images/npc_tech_male_alt_idle.png',
  npc_finance_male_idle: 'assets/images/npc_finance_male_idle.png',
  npc_finance_male_walk: 'assets/images/npc_finance_male_walk.png',
  npc_finance_female_idle: 'assets/images/npc_finance_female_idle.png',
  npc_finance_female_walk: 'assets/images/npc_finance_female_walk.png',
  npc_sales_male_idle: 'assets/images/npc_sales_male_idle.png',
  npc_sales_male_walk: 'assets/images/npc_sales_male_walk.png',
  npc_sales_female_idle: 'assets/images/npc_sales_female_idle.png',
  npc_sales_female_walk: 'assets/images/npc_sales_female_walk.png',
  npc_casual_female_idle: 'assets/images/npc_casual_female_idle.png',
  npc_casual_female_walk: 'assets/images/npc_casual_female_walk.png',
  npc_exec_female_idle: 'assets/images/npc_exec_female_idle.png',
  npc_exec_female_walk: 'assets/images/npc_exec_female_walk.png',
  npc_exec_female_alt_idle: 'assets/images/npc_exec_female_alt_idle.png',
  npc_exec_male_alt_idle: 'assets/images/npc_exec_male_alt_idle.png',

  // Department Props, Collectible Items & UI Emblems
  prop_server_rack: 'assets/images/prop_server_rack.png',
  prop_whiteboard_sales: 'assets/images/prop_whiteboard_sales.png',
  prop_lounge_sofa: 'assets/images/prop_lounge_sofa.png',
  item_laptop: 'assets/images/item_laptop.png',
  item_welcome_kit: 'assets/images/item_welcome_kit.png',
  desk_workstation: 'assets/images/desk_workstation.png',
  desk_executive: 'assets/images/desk_executive.png',
  table_boardroom: 'assets/images/table_boardroom.png',
  bookshelf_cabinet: 'assets/images/bookshelf_cabinet.png',
  coffee_machine: 'assets/images/coffee_machine.png',
  plant_office: 'assets/images/plant_office.png',
  marker_exclamation: 'assets/images/marker_exclamation.png',
  badge_trophy_chro: 'assets/images/badge_trophy_chro.png',
  imhr_logo: 'assets/images/imhr-logo.png',
  imhr_banner: 'assets/images/imhr-banner.jpg',
};

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface KpiState {
  happiness: number;
  budget: number;
  trust: number;
}

interface KpiFloatingDelta {
  id: number;
  metric: keyof KpiState;
  amount: number;
}

interface ExitTargetInfo {
  deskId: string;
  name: string;
  role: string;
  department: DepartmentId;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
}

interface ExitTimerState {
  taskId: string;
  employeeName: string;
  step: 1 | 2 | 3;
  timeLeft: number;
  maxTime: number;
  expired: boolean;
}

interface SopAuditRuntimeState {
  taskId: string;
  department: Exclude<DepartmentId, 'hr'>;
  departmentLabel: string;
  timeLeft: number;
  maxTime: number;
  expired: boolean;
  inspectedIds: string[];
  verifiedIds: string[];
  lastFeedback: {text: string; good: boolean} | null;
}

interface TaskRuntimeState {
  wave: 1 | 2;
  completedIds: string[];
  /** Explicit 1st-attempt vs overdue tracking for every task */
  taskAttemptStatus: Record<string, AttemptStatus>;
  /** Hiring pipeline: 0=ATS, 1=Reception Pickup, 2=Interview, 3=IT Kit+Badge, 4=Seat at VACANT/Old Desk */
  hireStage: Record<string, number>;
  /** For Lv.6-8 Manager walk-in hiring requests: true once manager briefed you */
  hireAccepted: Record<string, boolean>;
  shortlistedByTask: Record<string, CandidateProfile>;
  /** Office tour stage: 0=Reception, 1..3=checkpoints */
  tourStage: Record<string, number>;
  /** Multi-room physical audit/investigation/rollout checkpoint index */
  visitStage: Record<string, number>;
  /** Physical item delivery picked up into inventory */
  deliveryPickedUp: Record<string, boolean>;
  /** Cross-department transfer employee picked up & following */
  transferPickedUp: Record<string, boolean>;
  /** 3-Step Exit Offboarding Clearance stage: 0=HR Interview, 1=IT Assets, 2=Finance Settlement */
  exitStage: Record<string, number>;
  /** Bound real currently seated background employee to offboard & vacate on completion */
  exitTargets: Record<string, ExitTargetInfo>;
}

const EMPTY_TASK_RUNTIME: TaskRuntimeState = {
  wave: 1,
  completedIds: [],
  taskAttemptStatus: {},
  hireStage: {},
  hireAccepted: {},
  shortlistedByTask: {},
  tourStage: {},
  visitStage: {},
  deliveryPickedUp: {},
  transferPickedUp: {},
  exitStage: {},
  exitTargets: {},
};

function selectExitTargetFromRoster(
  preferredDept: Exclude<DepartmentId, 'hr'>,
  seed: number,
  roster: Record<string, DeskOccupantRecord>,
  excludeDeskIds?: Set<string>,
): ExitTargetInfo | null {
  const deptsToCheck: Array<Exclude<DepartmentId, 'hr'>> = [
    preferredDept,
    ...(
      ['it', 'finance', 'sales'] as Array<Exclude<DepartmentId, 'hr'>>
    ).filter((d) => d !== preferredDept),
  ];
  for (const dept of deptsToCheck) {
    const occupied = DEPARTMENT_DESKS[dept].filter((desk) => {
      if (desk.playerRankSlot) return false;
      if (excludeDeskIds?.has(desk.id)) return false;
      const occ = roster[desk.id];
      return Boolean(occ && !occ.legacyRankLevel);
    });
    if (occupied.length > 0) {
      const pickedDesk = occupied[seed % occupied.length];
      const occ = roster[pickedDesk.id];
      if (occ) {
        return {
          deskId: pickedDesk.id,
          name: occ.name,
          role: occ.role,
          department: dept,
          spriteId: occ.spriteId,
          characterId: occ.characterId ?? getCharacterIdForSprite(occ.spriteId),
        };
      }
    }
  }
  return null;
}

function populateExitTargetsForLevel(
  levelNum: number,
  mode: CareerMode,
  baseRt: TaskRuntimeState,
  roster: Record<string, DeskOccupantRecord>,
): TaskRuntimeState {
  const tasks = getTasksForLevel(levelNum, mode);
  const exitTargets: Record<string, ExitTargetInfo> = {...baseRt.exitTargets};
  const usedDeskIds = new Set<string>();
  for (const t of tasks) {
    if (t.kind !== 'exit_offboarding') continue;
    const existing = exitTargets[t.id];
    if (existing && roster[existing.deskId]) {
      usedDeskIds.add(existing.deskId);
      continue;
    }
    const chosen = selectExitTargetFromRoster(
      t.preferredDept,
      t.seed,
      roster,
      usedDeskIds,
    );
    if (chosen) {
      exitTargets[t.id] = chosen;
      usedDeskIds.add(chosen.deskId);
    }
  }
  return {...baseRt, exitTargets};
}

interface WalkInPatienceEntry {
  left: number;
  max: number;
  name: string;
}

interface ChallengeRuntimeState {
  level: number;
  status: 'active' | 'cleared' | 'failed';
  challengeAttemptStatus: AttemptStatus;
  timeLeft: number;
  maxTime: number;
  graceLeft: number;
  walkInPatience: Record<string, WalkInPatienceEntry>;
  lv4DeskFilled: boolean;
  lv4EscalationDone: boolean;
  lv6ItHires: number;
  lv8EscalationsDone: number;
  lv8MoraleBoostDone: boolean;
  failReason: string;
}

interface ClearOutcomeToast {
  id: number;
  variant: 'on_time' | 'overdue' | 'mistake';
  text: string;
}

interface TaskCountdownEntry {
  left: number;
  max: number;
  expired: boolean;
}

interface LifeLostModalState {
  cause: string;
  remainingLives: number;
}

function formatPenaltySummary(delta: KpiDelta): string {
  const parts: string[] = [];
  if (delta.happiness < 0) parts.push(`${delta.happiness}% Happy`);
  if (delta.budget < 0) parts.push(`${delta.budget}% Budget`);
  if (delta.trust < 0) parts.push(`${delta.trust}% Trust`);
  return parts.join(' & ');
}

function formatCountdownMMSS(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createInitialChallengeState(
  level: number,
  assistOn: boolean,
): ChallengeRuntimeState {
  const def = getLevelChallenge(level);
  const mult = assistOn ? 1.25 : 1.0;
  const maxTime = Math.max(1, Math.round(def.durationSec * mult));
  const walkInPatience: Record<string, WalkInPatienceEntry> = {};
  if (def.kind === 'double_walkin') {
    const pMax = Math.round((def.patienceSec ?? 65) * mult);
    walkInPatience['l2_juggle_1'] = {
      left: pMax,
      max: pMax,
      name: 'Claire Bennett',
    };
    walkInPatience['l2_juggle_2'] = {
      left: pMax,
      max: pMax,
      name: 'Rohan Kapoor',
    };
  }
  return {
    level,
    status: 'active',
    challengeAttemptStatus: 'first_attempt',
    timeLeft: maxTime,
    maxTime,
    graceLeft: 1.5,
    walkInPatience,
    lv4DeskFilled: false,
    lv4EscalationDone: false,
    lv6ItHires: 0,
    lv8EscalationsDone: 0,
    lv8MoraleBoostDone: false,
    failReason: '',
  };
}

interface FollowingNpcSim {
  taskId: string;
  taskKind:
    | 'hiring_pipeline'
    | 'office_tour'
    | 'dept_transfer'
    | 'manager_coaching'
    | 'complaint_mediation';
  name: string;
  title: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  x: number;
  y: number;
  facingRight: boolean;
  isMoving: boolean;
  walkPhase: number;
  anim: SpriteAnimationState;
  speechBubbleText: string | null;
  speechBubbleTimer: number;
}

interface RoomNpcSim {
  id: string;
  kind:
    | 'walkin_station'
    | 'walkin_hire_req'
    | 'hire_pickup'
    | 'tour_wait'
    | 'visit_witness'
    | 'delivery_pickup'
    | 'transfer_pickup'
    | 'live_manager_escalation'
    | 'live_employee_complaint'
    | 'ambient';
  taskId?: string;
  name: string;
  title: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  chatter?: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  isWalkingIn: boolean;
  facingRight: boolean;
  anim: SpriteAnimationState;
  speechBubbleText: string | null;
  speechBubbleTimer: number;
}

interface DeskTooltipInfo {
  deskId: string;
  name: string;
  role: string;
  departmentLabel: string;
  hiredByPlayer?: boolean;
  legacyRankLevel?: number;
  isPlayerDesk?: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  ttl: number;
  maxTtl: number;
  shape: 'rect' | 'ribbon' | 'diamond';
}

interface GoldSparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  ttl: number;
  maxTtl: number;
  color: string;
}

interface SteamParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  ttl: number;
  maxTtl: number;
}

interface FloatingWorldText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  delay: number;
  ttl: number;
  maxTtl: number;
}

interface PlayerSim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  anim: SpriteAnimationState;
  stepTimer: number;
  walkStuckTimer: number;
  walkTarget: {
    x: number;
    y: number;
    autoNpcId?: string;
    autoPropId?: string;
    autoDoorId?: string;
    autoDeskId?: string;
  } | null;
}

interface CameraSim {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
}

interface RoomTransitionState {
  phase: 'none' | 'out' | 'in';
  alpha: number;
  targetRoom: RoomId | null;
  arriveX: number;
  arriveY: number;
  doorCooldown: number;
}

interface NearbyTargetInfo {
  type: 'npc' | 'prop' | 'door' | 'desk';
  id: string;
  label: string;
}

interface TaskStepInfo {
  taskId: string;
  room: RoomId;
  propType?: InteractivePropType;
  npcWait?: boolean;
  seatDeskDept?: DepartmentId;
  seatRequireCabin?: boolean;
  seatReplacementDeskId?: string;
  instruction: string;
  badgeText: string;
  priority: number;
}

function getPropDimensions(
  assetKey: PropAssetKey,
  scale = 1,
): {w: number; h: number} {
  switch (assetKey) {
    case 'desk_workstation':
      return {
        w: getConfig('assetDeskWorkstationWidth') * scale,
        h: getConfig('assetDeskWorkstationHeight') * scale,
      };
    case 'desk_executive':
      return {
        w: getConfig('assetDeskExecutiveWidth') * scale,
        h: getConfig('assetDeskExecutiveHeight') * scale,
      };
    case 'table_boardroom':
      return {
        w: getConfig('assetTableBoardroomWidth') * scale,
        h: getConfig('assetTableBoardroomHeight') * scale,
      };
    case 'bookshelf_cabinet':
      return {
        w: getConfig('assetBookshelfWidth') * scale,
        h: getConfig('assetBookshelfHeight') * scale,
      };
    case 'coffee_machine':
      return {
        w: getConfig('assetCoffeeMachineWidth') * scale,
        h: getConfig('assetCoffeeMachineHeight') * scale,
      };
    case 'plant_office':
      return {
        w: getConfig('assetPlantWidth') * scale,
        h: getConfig('assetPlantHeight') * scale,
      };
    case 'prop_server_rack':
      return {
        w: getConfig('assetServerRackWidth') * scale,
        h: getConfig('assetServerRackHeight') * scale,
      };
    case 'prop_whiteboard_sales':
      return {
        w: getConfig('assetWhiteboardSalesWidth') * scale,
        h: getConfig('assetWhiteboardSalesHeight') * scale,
      };
    case 'prop_lounge_sofa':
      return {
        w: getConfig('assetLoungeSofaWidth') * scale,
        h: getConfig('assetLoungeSofaHeight') * scale,
      };
  }
}

function getPropHitbox(prop: OfficeProp) {
  const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
  const insetX = prop.hitboxInsetX ?? 16;
  const topRatio = prop.hitboxTopRatio ?? 0.45;
  return {
    left: prop.x + insetX,
    right: prop.x + w - insetX,
    top: prop.y + h * topRatio,
    bottom: prop.y + h - 8,
  };
}

function getDeskHitbox(desk: DeskSeatSpec) {
  const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
  return {
    left: desk.x + 14,
    right: desk.x + w - 14,
    top: desk.y + h * 0.48,
    bottom: desk.y + h - 10,
  };
}

function getNpcActionKey(spriteId: NpcSpriteId, moving: boolean): string {
  if (moving && SPRITES_WITH_WALK.has(spriteId)) {
    return `${spriteId}_walk`;
  }
  return `${spriteId}_idle`;
}

function isTaskUnlocked(
  task: PracticalTaskDef,
  allTasks: PracticalTaskDef[],
  rt: TaskRuntimeState,
): boolean {
  if (rt.completedIds.includes(task.id)) return false;
  // Lv.10 Grand Finale Crisis: unlock Final CHRO Policy Seal immediately once VP Retention + Urgent Exec Hire finish!
  if (
    task.kind === 'station_task' &&
    task.isFinalChroSeal &&
    rt.completedIds.includes('l10_vp_retention') &&
    rt.completedIds.includes('l10_urgent_exec')
  ) {
    return true;
  }
  if (task.wave !== rt.wave) return false;
  const isFinal =
    (task.kind === 'hiring_pipeline' && task.isFinalHandover) ||
    (task.kind === 'station_task' && task.isFinalChroSeal);
  if (!isFinal) return true;
  const regularTasks = allTasks.filter(
    (t) =>
      !(t.kind === 'hiring_pipeline' && t.isFinalHandover) &&
      !(t.kind === 'station_task' && t.isFinalChroSeal),
  );
  return regularTasks.every((t) => rt.completedIds.includes(t.id));
}

function computeTaskStepInfo(
  task: PracticalTaskDef,
  rt: TaskRuntimeState,
  levelNum: number,
  sopAudit?: SopAuditRuntimeState | null,
): TaskStepInfo | null {
  if (rt.completedIds.includes(task.id)) return null;

  if (task.kind === 'hiring_pipeline') {
    if (task.walkInRequester && !rt.hireAccepted[task.id]) {
      return {
        taskId: task.id,
        room: task.walkInRequester.room,
        npcWait: true,
        instruction: `Walk-In Hiring Request: Talk to ${task.walkInRequester.name} in ${ROOM_META[task.walkInRequester.room].shortName}!`,
        badgeText: 'Meet Manager',
        priority: 4,
      };
    }

    const st = rt.hireStage[task.id] ?? 0;
    const cand = rt.shortlistedByTask[task.id];
    const candName = cand?.name ?? 'Candidate';
    const prefix = task.isReplacement ? 'Handover' : 'Hire';

    if (st === 0) {
      return {
        taskId: task.id,
        room: 'hr',
        propType: 'ats_terminal',
        instruction: `${prefix} Step 1/5: Go to HR ATS Terminal (HR Wing) to screen & shortlist for ${task.roleTitle}!`,
        badgeText: 'ATS Screen (1/5)',
        priority: task.isReplacement ? 9 : 4,
      };
    }
    if (st === 1) {
      return {
        taskId: task.id,
        room: 'reception',
        npcWait: true,
        instruction: `${prefix} Step 2/5: Walk to Reception & Lobby to pick up shortlisted candidate ${candName}!`,
        badgeText: 'Pick Up (2/5)',
        priority: 10,
      };
    }
    if (st === 2) {
      return {
        taskId: task.id,
        room: 'hr',
        propType: 'interview_room',
        instruction: `${prefix} Step 3/5: Escort ${candName} to HR Interview Room & stamp APPROVE HIRE!`,
        badgeText: 'Interview (3/5)',
        priority: 11,
      };
    }
    if (st === 3) {
      return {
        taskId: task.id,
        room: 'it',
        propType: 'it_desk',
        instruction: `${prefix} Step 4/5: Escort ${candName} to IT Pickup Desk (IT Floor) for Kit Packing & ID Badge!`,
        badgeText: 'Kit & Badge (4/5)',
        priority: 11,
      };
    }
    if (task.isReplacement) {
      return {
        taskId: task.id,
        room: 'hr',
        seatReplacementDeskId: getPlayerDeskIdForLevel(levelNum),
        instruction: `${prefix} Step 5/5: Escort ${candName} to YOUR OLD DESK in HR Wing & seat them permanently!`,
        badgeText: 'Seat Replacement (5/5)',
        priority: 12,
      };
    }
    return {
      taskId: task.id,
      room: task.targetDept,
      seatDeskDept: task.targetDept,
      seatRequireCabin: task.requireCabin,
      instruction: task.requireCabin
        ? `${prefix} Step 5/5: Escort ${candName} to a VACANT Glass Cabin desk in ${ROOM_META[task.targetDept].shortName}!`
        : `${prefix} Step 5/5: Escort ${candName} to any pulsing VACANT desk in ${ROOM_META[task.targetDept].shortName} to seat them!`,
      badgeText: task.requireCabin
        ? 'Seat in Glass Cabin (5/5)'
        : 'Seat at VACANT Desk (5/5)',
      priority: 12,
    };
  }

  if (task.kind === 'office_tour') {
    const st = rt.tourStage[task.id] ?? 0;
    if (st === 0) {
      return {
        taskId: task.id,
        room: task.startRoom,
        npcWait: true,
        instruction: task.meetText,
        badgeText: 'Start Tour',
        priority: 3,
      };
    }
    const cp = task.checkpoints[st - 1];
    if (!cp) return null;
    return {
      taskId: task.id,
      room: cp.room,
      propType: cp.propType,
      instruction: cp.stepText,
      badgeText: cp.badgeText,
      priority: 10,
    };
  }

  if (task.kind === 'multi_room_visit') {
    const idx = rt.visitStage[task.id] ?? 0;
    if (idx < task.checkpoints.length) {
      const cp = task.checkpoints[idx];
      return {
        taskId: task.id,
        room: cp.room,
        propType: cp.propType,
        npcWait: Boolean(cp.npc),
        instruction: cp.stepText,
        badgeText: cp.badgeText,
        priority: idx > 0 ? 10 : 5,
      };
    }
    if (task.finalStation) {
      return {
        taskId: task.id,
        room: task.finalStation.room,
        propType: task.finalStation.propType,
        instruction: task.finalStation.instructionText,
        badgeText: task.finalStation.badgeText,
        priority: 11,
      };
    }
    return null;
  }

  if (task.kind === 'item_delivery') {
    const picked = Boolean(rt.deliveryPickedUp[task.id]);
    if (!picked) {
      return {
        taskId: task.id,
        room: task.pickupRoom,
        propType: task.pickupProp,
        npcWait: Boolean(task.pickupNpc),
        instruction: task.pickupInstruction,
        badgeText: task.pickupBadge,
        priority: 4,
      };
    }
    return {
      taskId: task.id,
      room: task.deliverRoom,
      propType: task.deliverProp,
      instruction: task.deliverInstruction,
      badgeText: task.deliverBadge,
      priority: 11,
    };
  }

  if (task.kind === 'dept_transfer') {
    const picked = Boolean(rt.transferPickedUp[task.id]);
    if (!picked) {
      return {
        taskId: task.id,
        room: task.fromRoom,
        npcWait: true,
        instruction: task.meetText,
        badgeText: 'Pick Up Transfer',
        priority: 5,
      };
    }
    return {
      taskId: task.id,
      room: task.toDept,
      seatDeskDept: task.toDept,
      instruction: task.seatText,
      badgeText: `Seat in ${ROOM_META[task.toDept].shortName}`,
      priority: 12,
    };
  }

  if (task.kind === 'exit_offboarding') {
    const st = rt.exitStage[task.id] ?? 0;
    const target = rt.exitTargets[task.id];
    const empName = target?.name ?? 'Departing Employee';
    const deptShort = target
      ? ROOM_META[target.department].shortName
      : ROOM_META[task.preferredDept].shortName;
    if (st === 0) {
      return {
        taskId: task.id,
        room: 'hr',
        propType: 'interview_room',
        instruction: `Exit Offboarding (1/3): Go to HR Interview Room to clear ${empName} (${deptShort}) in 50s!`,
        badgeText: 'Exit Interview (1/3)',
        priority: 7,
      };
    }
    if (st === 1) {
      return {
        taskId: task.id,
        room: 'it',
        propType: 'it_desk',
        instruction: `Exit Offboarding (2/3): Walk to IT Pickup Desk (IT Floor) to collect ${empName}'s Laptop & ID Badge!`,
        badgeText: 'IT Assets (2/3)',
        priority: 12,
      };
    }
    return {
      taskId: task.id,
      room: 'finance',
      propType: 'finance_desk',
      instruction: `Exit Offboarding (3/3): Walk to Finance Payroll Terminal to approve ${empName}'s Final Settlement!`,
      badgeText: 'Final Settlement (3/3)',
      priority: 12,
    };
  }

  if (task.kind === 'sop_audit') {
    const activeForTask = sopAudit && sopAudit.taskId === task.id ? sopAudit : null;
    const verified = activeForTask?.verifiedIds ?? [];
    const remaining = task.criteria.filter((c) => !verified.includes(c.id));
    const nextCrit = remaining[0] ?? task.criteria[0];
    return {
      taskId: task.id,
      room: task.department,
      propType: nextCrit.stationProp,
      instruction: activeForTask
        ? `SOP Audit (${verified.length}/3): Inspect ${nextCrit.stationLabel} on ${ROOM_META[task.department].shortName} & mark PASSED/FLAGGED on Clipboard!`
        : `SOP Audit (60s): Walk to ${task.departmentLabel} to inspect 3 SOP stations with your Audit Clipboard!`,
      badgeText: 'INSPECT',
      priority: activeForTask ? 11 : 6,
    };
  }

  // station_task
  return {
    taskId: task.id,
    room: task.targetRoom,
    propType: task.targetProp,
    npcWait: Boolean(task.walkInNpc),
    instruction: task.instructionText,
    badgeText: task.badgeText,
    priority: task.isFinalChroSeal ? 12 : task.patienceSeconds ? 8 : 4,
  };
}

function getKpiBarColor(value: number): string {
  const threshold = getConfig('promotionKpiThreshold');
  const danger = getConfig('kpiDangerThreshold');
  if (value > threshold) return 'bg-emerald-500';
  if (value > danger) return 'bg-amber-400';
  return 'bg-rose-500';
}

function getKpiTextColor(value: number): string {
  const threshold = getConfig('promotionKpiThreshold');
  const danger = getConfig('kpiDangerThreshold');
  if (value > threshold) return 'text-emerald-300';
  if (value > danger) return 'text-amber-300';
  return 'text-rose-400';
}

function readStoredNumber(key: string, fallback = 0): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage errors
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function LockSvg({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function MapPinSvg({className = 'w-3.5 h-3.5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function ChecklistSvg({className = 'w-3.5 h-3.5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <path d="m3 6 1.5 1.5L7 5" />
      <path d="m3 12 1.5 1.5L7 11" />
      <path d="m3 18 1.5 1.5L7 17" />
    </svg>
  );
}

function ZoomSvg({className = 'w-3.5 h-3.5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
      <path d="M8 11h6" />
    </svg>
  );
}

function UsersSvg({className = 'w-3.5 h-3.5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

/**
 * Computes an auto-adaptive base camera zoom from the live canvas viewport
 * dimensions so Mobile portrait, Mobile landscape, Tablet, and Desktop all
 * frame the office comfortably without clipping or tiny sprites.
 */
function computeAdaptiveBaseZoom(
  viewW: number,
  viewH: number,
  layout: {worldWidth: number; worldHeight: number; scrollable: boolean},
): number {
  const w = Math.max(240, viewW);
  const h = Math.max(180, viewH);
  const scaleX = w / 1280;
  const scaleY = h / 720;
  const minDim = Math.min(w, h);

  if (!layout.scrollable) {
    const fitContain = Math.min(w / layout.worldWidth, h / layout.worldHeight);
    if (w < h) {
      // Portrait phones & tablets: keep characters crisp & comfortably sized while panning cleanly
      return clamp(Math.max(fitContain, w / 650), 0.54, 0.96);
    }
    if (minDim < 440) {
      // Short landscape phones (e.g. 800x360)
      return clamp(Math.max(fitContain, h / 500), 0.52, 0.85);
    }
    return clamp(Math.max(fitContain, Math.min(scaleX, scaleY)), 0.65, 1.08);
  }

  // Scrollable 1920x1160 Department Floors
  if (w < h) {
    // Portrait phone (360px -> ~0.58) / portrait tablet (768px -> ~0.92)
    return clamp(w / 620, 0.56, 0.92);
  }
  if (minDim < 440) {
    // Short landscape phone (e.g. 800x360)
    return clamp(h / 460, 0.56, 0.84);
  }
  const geom = Math.sqrt(scaleX * scaleY);
  return clamp(geom, 0.72, 1.05);
}

function buildRosterForStartingLevel(
  levelNum: number,
): Record<string, DeskOccupantRecord> {
  const roster = createInitialDeskRoster();
  // Populate legacy replacements for levels < levelNum (for save/resume)
  for (let lv = 1; lv < levelNum; lv++) {
    const deskId = getPlayerDeskIdForLevel(lv);
    const lvlCfg = getLevelConfig(lv);
    roster[deskId] = {
      name: `Legacy ${lvlCfg.shortTitle}`,
      role: lvlCfg.rankTitle,
      department: 'hr',
      spriteId: lv % 2 === 0 ? 'npc_hr_male' : 'npc_hr_female',
      hiredByPlayer: true,
      legacyRankLevel: lv,
    };
  }
  return roster;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const isMobile = useIsMobile();

  // --- ASSETS ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();

  // Memoized render assets map combining loaded PNGs + cached offscreen tinted sheets for Elena Cruz (10th Female)
  const renderAssets = useMemo<
    Record<string, HTMLImageElement | HTMLCanvasElement | null>
  >(() => {
    const out: Record<string, HTMLImageElement | HTMLCanvasElement | null> = {
      ...assets,
    };
    if (assets['npc_casual_female_idle']) {
      out['npc_sales_elena_idle'] = getElenaTintedSheet(
        'npc_sales_elena_idle',
        assets['npc_casual_female_idle'],
      );
    }
    if (assets['npc_casual_female_walk']) {
      out['npc_sales_elena_walk'] = getElenaTintedSheet(
        'npc_sales_elena_walk',
        assets['npc_casual_female_walk'],
      );
    }
    return out;
  }, [assets]);

  // --- LIVE 20-CHARACTER ANTI-DUPLICATE ACTIVE REGISTRY & RECENT-5 COOLDOWN ---
  const characterRegistryRef = useRef<CharacterRegistry>(
    new CharacterRegistry(),
  );
  const levelTasksRef = useRef<PracticalTaskDef[]>([]);
  const [levelTasks, setLevelTasks] = useState<PracticalTaskDef[]>(() => {
    const hydrated = hydrateTasksWithRegistry(
      getTasksForLevel(1, 'standard'),
      [],
      1,
      characterRegistryRef.current,
    );
    levelTasksRef.current = hydrated;
    return hydrated;
  });

  // Live DPR-aware viewport dimensions (auto-synced via ResizeObserver, resize, orientationchange)
  const viewportRef = useRef<{width: number; height: number; dpr: number}>({
    width:
      typeof window !== 'undefined'
        ? Math.max(320, window.innerWidth)
        : getConfig('baseCanvasWidth'),
    height:
      typeof window !== 'undefined'
        ? Math.max(220, window.innerHeight - 96)
        : getConfig('baseCanvasHeight'),
    dpr:
      typeof window !== 'undefined'
        ? Math.min(window.devicePixelRatio || 1, 2)
        : 1,
  });

  // Dedicated canvas tap queue so even ultra-fast (<16ms) mobile finger taps never drop
  const pendingCanvasTapRef = useRef<{
    x: number;
    y: number;
    isTouch: boolean;
  } | null>(null);

  // --- MULTI-TOUCH CONTROLS ---
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(Math.max(1, initialLevel), TOTAL_LEVELS);
  const startScore = initialScore;
  const initialCtc = estimateStartingCtcForLevel(startLevel);

  const levelStartScoreRef = useRef(startScore);
  const levelStartCtcRef = useRef(initialCtc);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // --- CAREER MODE (STANDARD 10 TASKS/LV vs FAST-TRACK 4 TASKS/LV) ---
  const [careerMode, setCareerMode] = useState<CareerMode>('standard');
  const careerModeRef = useRef<CareerMode>('standard');
  careerModeRef.current = careerMode;

  // --- DIFFICULTY MODE (EASY RELAXED vs HARD EXECUTIVE PRESSURE) ---
  const [difficulty, setDifficulty] = useState<DifficultyMode>('easy');
  const difficultyRef = useRef<DifficultyMode>('easy');
  difficultyRef.current = difficulty;

  // --- HARD MODE 3-LIVES SURVIVAL SYSTEM & MASTER LEVEL TIMER ---
  const [lives, setLives] = useState<number>(3);
  const livesRef = useRef<number>(3);
  livesRef.current = lives;
  const hardModeLivesInitializedRef = useRef<boolean>(false);

  const [lifeLostModal, setLifeLostModal] = useState<LifeLostModalState | null>(
    null,
  );
  const lifeLostModalRef = useRef<LifeLostModalState | null>(null);
  lifeLostModalRef.current = lifeLostModal;

  const [isOutOfLivesGameOver, setIsOutOfLivesGameOver] =
    useState<boolean>(false);

  const initialMasterSec = getMasterLevelTimerSec(startLevel, 'standard');
  const [masterTimerSec, setMasterTimerSec] = useState<number>(initialMasterSec);
  const [masterTimerMaxSec, setMasterTimerMaxSec] =
    useState<number>(initialMasterSec);
  const masterTimerRef = useRef<number>(initialMasterSec);
  const masterTimerMaxRef = useRef<number>(initialMasterSec);
  const masterTimerSyncRef = useRef<number>(0);
  const lastMasterBeepSecRef = useRef<number>(999);
  const masterTimerInitializedLevelRef = useRef<number>(-1);

  const [taskTimers, setTaskTimers] = useState<
    Record<string, TaskCountdownEntry>
  >({});
  const taskTimersRef = useRef<Record<string, TaskCountdownEntry>>({});
  const taskTimersSyncRef = useRef<number>(0);

  // Hard Mode ONLY: Persisted popup mini-game 0-reward mistake/timeout locks (closing & reopening cannot reset!)
  const [miniGameMistakeMap, setMiniGameMistakeMap] = useState<
    Record<string, boolean>
  >({});
  const miniGameMistakeMapRef = useRef<Record<string, boolean>>({});

  // --- OVERLAY, AUDIO, ZOOM & ASSIST STATES ---
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isBuildingMapOpen, setIsBuildingMapOpen] = useState(false);
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const [isSfxMuted, setIsSfxMuted] = useState(false);
  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  const [cameraZoomMode, setCameraZoomMode] = useState<'1.0x' | '0.75x'>('1.0x');

  // Placed strictly AFTER gameState & isGameMenuOpen useState declarations
  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  // --- PERMANENT SEATED DESK ROSTER (PERSISTS ACROSS ALL LEVELS!) ---
  const [deskRoster, setDeskRoster] = useState<
    Record<string, DeskOccupantRecord>
  >(() => buildRosterForStartingLevel(startLevel));
  const deskRosterRef = useRef(deskRoster);
  deskRosterRef.current = deskRoster;

  // --- CAREER STATS FOR GRAND CHRO VICTORY SCREEN ---
  const [totalHiresSeated, setTotalHiresSeated] = useState(0);
  const [escalationsSolved, setEscalationsSolved] = useState(0);
  const [lastReplacementName, setLastReplacementName] = useState<string>('');
  const [challengesClearedCount, setChallengesClearedCount] = useState(0);
  const clearedChallengeLevelsRef = useRef<Set<number>>(new Set());
  const [careerTasksOnTime, setCareerTasksOnTime] = useState(0);
  const [careerTasksTotal, setCareerTasksTotal] = useState(0);
  const [clearOutcomeToast, setClearOutcomeToast] =
    useState<ClearOutcomeToast | null>(null);
  const clearOutcomeToastTimerRef = useRef<number | null>(null);

  // --- SYSTEM B: 10-LEVEL SPECIAL CHALLENGE STATE ---
  const [challengeState, setChallengeState] = useState<ChallengeRuntimeState>(
    () => createInitialChallengeState(startLevel, false),
  );
  const challengeRef = useRef<ChallengeRuntimeState>(challengeState);
  challengeRef.current = challengeState;
  const challengeSyncTimerRef = useRef(0);
  const lastAlertSecRef = useRef(999);
  const walkoutDrainAccumRef = useRef(0);

  // --- CORPORATE BUILDING ROOM & TASK RUNTIME ---
  const [currentRoom, setCurrentRoom] = useState<RoomId>('hr');
  const currentRoomRef = useRef<RoomId>('hr');
  currentRoomRef.current = currentRoom;

  const [taskRuntime, setTaskRuntime] =
    useState<TaskRuntimeState>(EMPTY_TASK_RUNTIME);
  const taskRuntimeRef = useRef<TaskRuntimeState>(EMPTY_TASK_RUNTIME);
  taskRuntimeRef.current = taskRuntime;

  // Synchronized 50s Cross-Room Exit Offboarding Timer (HR -> IT -> Finance)
  const [exitTimerState, setExitTimerState] = useState<ExitTimerState | null>(
    null,
  );
  const exitTimerRef = useRef<ExitTimerState | null>(null);
  const exitTimerSyncRef = useRef(0);
  const lastExitTickSecRef = useRef(999);

  // Floating On-Floor Department Policy & SOP Audit Clipboard (60s Timer)
  const [sopAuditState, setSopAuditState] =
    useState<SopAuditRuntimeState | null>(null);
  const sopAuditRef = useRef<SopAuditRuntimeState | null>(null);
  const sopAuditSyncRef = useRef(0);
  const lastSopTickSecRef = useRef(999);
  const [isSopClipboardCollapsed, setIsSopClipboardCollapsed] = useState(false);

  const [activeStation, setActiveStation] =
    useState<TactileStationPayload | null>(null);
  const activeStationRef = useRef<TactileStationPayload | null>(null);
  activeStationRef.current = activeStation;

  // --- LIVE OFFICE INCIDENT & ESCALATION SYSTEM (PAUSE-SAFE) ---
  const [facilityAlert, setFacilityAlert] =
    useState<ActiveFacilityAlert | null>(null);
  const facilityAlertRef = useRef<ActiveFacilityAlert | null>(null);

  const [managerEscalation, setManagerEscalation] =
    useState<ActiveManagerEscalation | null>(null);
  const managerEscalationRef = useRef<ActiveManagerEscalation | null>(null);

  const [employeeComplaint, setEmployeeComplaint] =
    useState<ActiveEmployeeComplaint | null>(null);
  const employeeComplaintRef = useRef<ActiveEmployeeComplaint | null>(null);

  const [activeIncidentModal, setActiveIncidentModal] =
    useState<LiveIncidentModalPayload | null>(null);
  const activeIncidentModalRef = useRef<LiveIncidentModalPayload | null>(null);
  activeIncidentModalRef.current = activeIncidentModal;

  const facilityNextSpawnRef = useRef<number>(24);
  const facilityRotationRef = useRef<number>(0);
  const peopleNextSpawnRef = useRef<number>(18);
  const peopleTurnToggleRef = useRef<number>(0);
  const managerRotationRef = useRef<number>(0);
  const complaintRotationRef = useRef<number>(0);
  const incidentSyncTimerRef = useRef<number>(0);

  const [activeDeskTooltip, setActiveDeskTooltip] =
    useState<DeskTooltipInfo | null>(null);
  const [waveBannerText, setWaveBannerText] = useState<string | null>(null);
  const [wardrobeToastText, setWardrobeToastText] = useState<string | null>(
    null,
  );

  // --- KPI SIMULATION STATE ---
  const [kpis, setKpis] = useState<KpiState>({
    happiness: getConfig('startingKpi'),
    budget: getConfig('startingKpi'),
    trust: getConfig('startingKpi'),
  });
  const kpisRef = useRef<KpiState>(kpis);
  kpisRef.current = kpis;

  const [kpiDeltas, setKpiDeltas] = useState<KpiFloatingDelta[]>([]);
  const [scoreDeltas, setScoreDeltas] = useState<{id: number; amount: number}[]>(
    [],
  );
  const scoreHudRef = useRef<HTMLDivElement | null>(null);
  const [displayScore, setDisplayScore] = useState<number>(startScore);
  const displayScoreRef = useRef<number>(startScore);
  displayScoreRef.current = displayScore;
  const [scorePillPulse, setScorePillPulse] = useState<'none' | 'gain' | 'loss'>(
    'none',
  );
  const [flyingStars, setFlyingStars] = useState<
    {
      id: number;
      sx: number;
      sy: number;
      tx: number;
      ty: number;
      delayMs: number;
      launched: boolean;
    }[]
  >([]);
  const [savedCareer, setSavedCareer] = useState<SavedCareerSnapshot | null>(() =>
    loadCareerSnapshot(),
  );
  const [saveToastMsg, setSaveToastMsg] = useState<string | null>(null);

  // --- ROLE & WORKSHOP ACCESS CODE STATE (SERVER-VALIDATED) ---
  const [roleAccessOpen, setRoleAccessOpen] = useState(false);
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [accessCodeError, setAccessCodeError] = useState<string | null>(null);
  const [accessCodeBusy, setAccessCodeBusy] = useState(false);
  const [verifiedAccess, setVerifiedAccess] =
    useState<VerifiedRoleAccess | null>(null);
  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(1);
  const runStartLevelRef = useRef<number>(1);
  const runCohortNameRef = useRef<string>('open');
  const [roleBriefing, setRoleBriefing] = useState<{
    level: number;
    rankTitle: string;
    ctc: number;
    cohortName: string;
  } | null>(null);
  const roleBriefingRef = useRef<{
    level: number;
    rankTitle: string;
    ctc: number;
    cohortName: string;
  } | null>(null);
  roleBriefingRef.current = roleBriefing;
  const deltaIdRef = useRef(1);

  // --- LIVE ANNUAL CTC (LPA), SCALING PERKS & APPRAISAL LETTER STATE ---
  const [annualCtc, setAnnualCtc] = useState<number>(initialCtc);
  const annualCtcRef = useRef<number>(annualCtc);
  annualCtcRef.current = annualCtc;

  const [unlockedBenefits, setUnlockedBenefits] = useState<RankBenefits[]>(() =>
    getCumulativeBenefitsUpToLevel(startLevel),
  );
  const [pendingAppraisal, setPendingAppraisal] =
    useState<AppraisalPackage | null>(null);
  const [finalChroAppraisal, setFinalChroAppraisal] =
    useState<AppraisalPackage | null>(null);

  const [firedReason, setFiredReason] = useState<string>('');
  const [nearbyTarget, setNearbyTarget] = useState<NearbyTargetInfo | null>(
    null,
  );

  const [coffeeUsedThisLevel, setCoffeeUsedThisLevel] = useState(false);
  const coffeeUsedRef = useRef(false);
  const [policyTipOpen, setPolicyTipOpen] = useState(false);
  const [policyTipIndex, setPolicyTipIndex] = useState(0);
  const [lockedDeptToast, setLockedDeptToast] = useState<string | null>(null);
  const [bestCareerScore, setBestCareerScore] = useState(() =>
    readStoredNumber(STORAGE_KEYS.bestScore, 0),
  );
  const [highestRankReached, setHighestRankReached] = useState(() =>
    readStoredNumber(STORAGE_KEYS.highestRank, 1),
  );

  const isModalBlockingRef = useRef(false);
  isModalBlockingRef.current =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    isBuildingMapOpen ||
    activeStation !== null ||
    pendingAppraisal !== null ||
    activeIncidentModal !== null ||
    lifeLostModal !== null ||
    roleBriefing !== null;

  // --- PLAYER ONBOARDING (NAME + GENDER) & GLOBAL LEADERBOARD ---
  const initialPlayerProfile = useMemo(() => loadPlayerProfile(), []);
  const [playerName, setPlayerName] = useState<string>(
    initialPlayerProfile.name,
  );
  const [playerGender, setPlayerGender] = useState<PlayerGender>(
    initialPlayerProfile.gender,
  );
  const playerGenderRef = useRef<PlayerGender>(initialPlayerProfile.gender);
  playerGenderRef.current = playerGender;
  const [profileError, setProfileError] = useState<string | null>(null);
  const playerNameInputRef = useRef<HTMLInputElement | null>(null);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardData, setLeaderboardData] =
    useState<LeaderboardResponse | null>(null);
  const lastSubmittedRunKeyRef = useRef<string | null>(null);

  // Silent re-verification on page load for ?code= Magic Link or stored access code
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('code')?.trim() || '';
    const codeToCheck = urlCode || loadStoredAccessCode();
    if (!codeToCheck) return;

    if (urlCode) {
      setRoleAccessOpen(true);
      setAccessCodeInput(urlCode.toUpperCase());
    }
    setAccessCodeBusy(true);
    verifyAccessCode(codeToCheck, false).then((res) => {
      if (cancelled) return;
      setAccessCodeBusy(false);
      if (res.ok) {
        saveStoredAccessCode(res.code);
        setVerifiedAccess(res);
        setSelectedStartLevel(res.mode === 'master' ? res.startLevel : res.startLevel);
        setAccessCodeError(null);
      } else {
        clearStoredAccessCode();
        setVerifiedAccess(null);
        setSelectedStartLevel(1);
        if (urlCode) {
          setAccessCodeError(res.error);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnlockAccessCode = useCallback(async () => {
    const raw = accessCodeInput.trim();
    if (!raw) {
      setAccessCodeError('Please enter an access code.');
      return;
    }
    setAccessCodeBusy(true);
    setAccessCodeError(null);
    const res = await verifyAccessCode(raw, false);
    setAccessCodeBusy(false);
    if (res.ok) {
      gameAudio.playConfirmSelect();
      saveStoredAccessCode(res.code);
      setVerifiedAccess(res);
      setSelectedStartLevel(res.startLevel);
      setAccessCodeInput(res.code);
    } else {
      gameAudio.playErrorBuzz();
      clearStoredAccessCode();
      setVerifiedAccess(null);
      setSelectedStartLevel(1);
      setAccessCodeError(res.error);
    }
  }, [accessCodeInput]);

  const handleClearAccessCode = useCallback(() => {
    gameAudio.playCrispClick();
    clearStoredAccessCode();
    setVerifiedAccess(null);
    setSelectedStartLevel(1);
    setAccessCodeInput('');
    setAccessCodeError(null);
  }, []);

  const syncAndFetchLeaderboard = useCallback(async () => {
    const cleanName =
      playerName.trim().replace(/\s+/g, ' ').slice(0, 30) || 'HR Leader';
    const curStatus = gameStateRef.current.status;
    const curScore = gameStateRef.current.score;
    const curLevel = gameStateRef.current.level;

    if (curStatus !== 'START' && curScore > 0) {
      return submitLeaderboardScore({
        playerId: initialPlayerProfile.playerId,
        name: cleanName,
        gender: playerGenderRef.current,
        score: curScore,
        peakLevel: curLevel,
        mode: difficultyRef.current,
        startLevel: runStartLevelRef.current,
        cohortName: runCohortNameRef.current,
      });
    }
    const saved = loadCareerSnapshot();
    if (saved && saved.score > 0) {
      return submitLeaderboardScore({
        playerId: initialPlayerProfile.playerId,
        name: saved.playerName?.trim() || cleanName,
        gender: saved.playerGender === 'female' ? 'female' : 'male',
        score: saved.score,
        peakLevel: saved.level,
        mode: saved.difficulty === 'hard' ? 'hard' : 'easy',
        startLevel: saved.startLevel ?? 1,
        cohortName: saved.cohortName ?? 'open',
      });
    }
    return fetchLeaderboard(initialPlayerProfile.playerId);
  }, [initialPlayerProfile.playerId, playerName]);

  const openLeaderboardModal = useCallback(async () => {
    gameAudio.playCrispClick();
    setIsLeaderboardOpen(true);
    setLeaderboardLoading(true);
    const data = await syncAndFetchLeaderboard();
    setLeaderboardData(data);
    setLeaderboardLoading(false);
  }, [syncAndFetchLeaderboard]);

  const refreshLeaderboardModal = useCallback(async () => {
    setLeaderboardLoading(true);
    const data = await syncAndFetchLeaderboard();
    setLeaderboardData(data);
    setLeaderboardLoading(false);
  }, [syncAndFetchLeaderboard]);

  // --- SPRITE RENDERERS ---
  const playerSpriteRef = useRef<SpriteRenderer | null>(null);
  const npcSpriteRef = useRef<SpriteRenderer | null>(null);
  if (!playerSpriteRef.current) {
    const fw = getConfig('spriteFrameWidth');
    const fh = getConfig('spriteFrameHeight');
    const frames = getConfig('spriteTotalFrames');
    const idleFps = getConfig('spriteIdleFps');
    const walkFps = getConfig('spriteWalkFps');
    const mk = (key: string, fps: number): SpriteActionConfig => ({
      imageUrl: key,
      totalFrames: frames,
      frameWidth: fw,
      frameHeight: fh,
      fps,
      loop: true,
    });
    playerSpriteRef.current = new SpriteRenderer({
      junior_idle: mk('player_hr_junior_idle', idleFps),
      junior_walk: mk('player_hr_junior_walk', walkFps),
      mid_idle: mk('player_hr_mid_idle', idleFps),
      mid_walk: mk('player_hr_mid_walk', walkFps),
      manager_idle: mk('player_hr_manager_idle', idleFps),
      manager_walk: mk('player_hr_manager_walk', walkFps),
      exec_idle: mk('player_hr_exec_idle', idleFps),
      exec_walk: mk('player_hr_exec_walk', walkFps),
      female_junior_idle: mk('player_female_junior_idle', idleFps),
      female_junior_walk: mk('player_female_junior_walk', walkFps),
      female_mid_idle: mk('player_female_mid_idle', idleFps),
      female_mid_walk: mk('player_female_mid_walk', walkFps),
      female_manager_idle: mk('player_female_manager_idle', idleFps),
      female_manager_walk: mk('player_female_manager_walk', walkFps),
      female_exec_idle: mk('player_female_exec_idle', idleFps),
      female_exec_walk: mk('player_female_exec_walk', walkFps),
    });
  }
  if (!npcSpriteRef.current) {
    const fw = getConfig('spriteFrameWidth');
    const fh = getConfig('spriteFrameHeight');
    const frames = getConfig('spriteTotalFrames');
    const idleFps = getConfig('spriteIdleFps');
    const walkFps = getConfig('spriteWalkFps');
    const mk = (key: string, fps: number): SpriteActionConfig => ({
      imageUrl: key,
      totalFrames: frames,
      frameWidth: fw,
      frameHeight: fh,
      fps,
      loop: true,
    });
    npcSpriteRef.current = new SpriteRenderer({
      // 10 Unique Male Designs
      npc_hr_male_idle: mk('npc_hr_male_idle', idleFps),
      npc_hr_male_walk: mk('npc_hr_male_walk', walkFps),
      player_hr_idle: mk('player_hr_idle', idleFps),
      player_hr_walk: mk('player_hr_walk', walkFps),
      npc_tech_male_idle: mk('npc_tech_male_idle', idleFps),
      npc_tech_male_walk: mk('npc_tech_male_walk', walkFps),
      npc_tech_male_alt_idle: mk('npc_tech_male_alt_idle', idleFps),
      npc_finance_male_idle: mk('npc_finance_male_idle', idleFps),
      npc_finance_male_walk: mk('npc_finance_male_walk', walkFps),
      coworker_analyst_idle: mk('coworker_analyst_idle', idleFps),
      npc_sales_male_idle: mk('npc_sales_male_idle', idleFps),
      npc_sales_male_walk: mk('npc_sales_male_walk', walkFps),
      coworker_manager_idle: mk('coworker_manager_idle', idleFps),
      executive_ceo_idle: mk('executive_ceo_idle', idleFps),
      npc_exec_male_alt_idle: mk('npc_exec_male_alt_idle', idleFps),
      // 10 Unique Female Designs
      npc_hr_female_idle: mk('npc_hr_female_idle', idleFps),
      npc_hr_female_walk: mk('npc_hr_female_walk', walkFps),
      npc_hr_female_alt_idle: mk('npc_hr_female_alt_idle', idleFps),
      npc_tech_female_idle: mk('npc_tech_female_idle', idleFps),
      npc_tech_female_walk: mk('npc_tech_female_walk', walkFps),
      npc_tech_female_alt_idle: mk('npc_tech_female_alt_idle', idleFps),
      npc_finance_female_idle: mk('npc_finance_female_idle', idleFps),
      npc_finance_female_walk: mk('npc_finance_female_walk', walkFps),
      npc_sales_female_idle: mk('npc_sales_female_idle', idleFps),
      npc_sales_female_walk: mk('npc_sales_female_walk', walkFps),
      npc_casual_female_idle: mk('npc_casual_female_idle', idleFps),
      npc_casual_female_walk: mk('npc_casual_female_walk', walkFps),
      npc_exec_female_idle: mk('npc_exec_female_idle', idleFps),
      npc_exec_female_walk: mk('npc_exec_female_walk', walkFps),
      npc_exec_female_alt_idle: mk('npc_exec_female_alt_idle', idleFps),
      npc_sales_elena_idle: mk('npc_sales_elena_idle', idleFps),
      npc_sales_elena_walk: mk('npc_sales_elena_walk', walkFps),
    });
  }

  // --- HIGH-FREQUENCY SIMULATION REFS ---
  const playerSimRef = useRef<PlayerSim>({
    x: 960,
    y: 492,
    vx: 0,
    vy: 0,
    facingRight: true,
    anim: {currentAction: 'junior_idle', currentFrame: 0, timer: 0},
    stepTimer: 0,
    walkStuckTimer: 0,
    walkTarget: null,
  });

  const cameraRef = useRef<CameraSim>({
    x: 960,
    y: 492,
    zoom: getConfig('cameraZoomCloseup'),
    targetZoom: getConfig('cameraZoomCloseup'),
  });

  const roomNpcsRef = useRef<RoomNpcSim[]>([]);
  const followingNpcRef = useRef<FollowingNpcSim | null>(null);
  const roomTransitionRef = useRef<RoomTransitionState>({
    phase: 'none',
    alpha: 0,
    targetRoom: null,
    arriveX: 960,
    arriveY: 492,
    doorCooldown: 0,
  });

  const confettiRef = useRef<ConfettiParticle[]>([]);
  const goldSparklesRef = useRef<GoldSparkleParticle[]>([]);
  const steamRef = useRef<SteamParticle[]>([]);
  const steamSpawnTimerRef = useRef(0);
  const floatingTextsRef = useRef<FloatingWorldText[]>([]);
  const floatingTextIdRef = useRef(1);
  const animClockRef = useRef(0);
  const shakeTimerRef = useRef(0);
  const zoomPulseRef = useRef(0);
  const lastNearbyTargetRef = useRef<NearbyTargetInfo | null>(null);
  const hoveredPropIdRef = useRef<string | null>(null);
  const hoveredDeskIdRef = useRef<string | null>(null);
  const prevInteractKeyRef = useRef(false);
  const eKeyHeldRef = useRef(false);
  const prevPointerDownRef = useRef(false);

  const toggleCameraZoom = useCallback(() => {
    gameAudio.playCrispClick();
    setCameraZoomMode((prev) => {
      const next = prev === '1.0x' ? '0.75x' : '1.0x';
      cameraRef.current.targetZoom =
        next === '1.0x'
          ? getConfig('cameraZoomCloseup')
          : getConfig('cameraZoomOverview');
      return next;
    });
  }, []);

  // --- AUTO-ADAPTIVE DPR CANVAS RESIZE (RESIZE + ORIENTATIONCHANGE + RESIZEOBSERVER) ---
  useEffect(() => {
    const syncViewportSize = () => {
      const container = canvasContainerRef.current;
      const canvas = canvasRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rawW =
        container && container.clientWidth > 0
          ? container.clientWidth
          : window.innerWidth;
      const rawH =
        container && container.clientHeight > 0
          ? container.clientHeight
          : Math.max(220, window.innerHeight - 96);
      const w = Math.max(240, Math.floor(rawW));
      const h = Math.max(180, Math.floor(rawH));
      viewportRef.current = {width: w, height: h, dpr};

      if (canvas) {
        const backingW = Math.floor(w * dpr);
        const backingH = Math.floor(h * dpr);
        if (canvas.width !== backingW || canvas.height !== backingH) {
          canvas.width = backingW;
          canvas.height = backingH;
        }
      }
    };

    syncViewportSize();
    const onOrient = () => {
      syncViewportSize();
      window.setTimeout(syncViewportSize, 120);
      window.setTimeout(syncViewportSize, 320);
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvasContainerRef.current) {
      ro = new ResizeObserver(syncViewportSize);
      ro.observe(canvasContainerRef.current);
    }

    window.addEventListener('resize', syncViewportSize);
    window.addEventListener('orientationchange', onOrient);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncViewportSize);
      window.removeEventListener('orientationchange', onOrient);
    };
  }, [assetsReady]);

  // --- PIXEL-ACCURATE CANVAS TAP-TO-WALK / TAP-TO-INTERACT QUEUE ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onCanvasPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (gameStateRef.current.status !== 'PLAYING') return;
      if (isModalBlockingRef.current) return;
      if (touchRef.current.stickActive) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      pendingCanvasTapRef.current = {
        x: sx,
        y: sy,
        isTouch: e.pointerType === 'touch' || e.pointerType === 'pen',
      };
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    return () => {
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    };
  }, [assetsReady]);

  // --- GOOGLE FONTS & AUDIO INIT ---
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
    if (typeof document === 'undefined') return;
    if (!document.getElementById('hr-quest-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'hr-quest-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Keyboard shortcuts: 'E' (interact), 'M' (Building Map), 'Z' (Camera Zoom Toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') {
        eKeyHeldRef.current = true;
      }
      if (
        (e.key === 'm' || e.key === 'M' || e.code === 'KeyM') &&
        !e.repeat &&
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen &&
        !activeStation &&
        !pendingAppraisal &&
        !activeIncidentModal &&
        !lifeLostModal
      ) {
        e.preventDefault();
        gameAudio.playCrispClick();
        setIsBuildingMapOpen((open) => !open);
      }
      if (
        (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ') &&
        !e.repeat &&
        gameStateRef.current.status === 'PLAYING' &&
        !isModalBlockingRef.current
      ) {
        e.preventDefault();
        toggleCameraZoom();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') {
        eKeyHeldRef.current = false;
      }
    };
    const onBlur = () => {
      eKeyHeldRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    isGameMenuOpen,
    isHowToPlayOpen,
    activeStation,
    pendingAppraisal,
    activeIncidentModal,
    lifeLostModal,
    toggleCameraZoom,
  ]);

  // --- VFX HELPERS ---
  const spawnConfetti = useCallback((count = 95) => {
    const viewW = viewportRef.current.width;
    const viewH = viewportRef.current.height;
    const palette = [
      THEME.colors.amberGold,
      '#fde047',
      THEME.colors.tealLight,
      THEME.colors.emeraldSafe,
      '#ffffff',
      THEME.colors.coralAlert,
      THEME.colors.skyAccent,
      '#c084fc',
    ];
    const shapes: Array<'rect' | 'ribbon' | 'diamond'> = [
      'rect',
      'ribbon',
      'diamond',
    ];
    const next: ConfettiParticle[] = [...confettiRef.current.slice(-40)];
    for (let i = 0; i < count; i++) {
      const originX = viewW * (0.16 + ((i % 3) * 0.25 + Math.random() * 0.2));
      const originY = viewH * (0.16 + Math.random() * 0.28);
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 310;
      const ttl = 2.4 + Math.random() * 1.5;
      next.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 175,
        size: 7 + Math.random() * 7,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
        ttl,
        maxTtl: ttl,
        shape: shapes[i % shapes.length],
      });
    }
    confettiRef.current = next;
  }, []);

  const spawnWardrobeSparkles = useCallback((cx: number, cy: number) => {
    const colors = ['#fde047', '#f59e0b', '#fef08a', '#ffffff', '#34d399'];
    const burst: GoldSparkleParticle[] = [...goldSparklesRef.current];
    for (let i = 0; i < 42; i++) {
      const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.3;
      const spd = 65 + Math.random() * 170;
      const maxTtl = 1.1 + Math.random() * 0.9;
      burst.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 5 + Math.random() * 6,
        ttl: maxTtl,
        maxTtl,
        color: colors[i % colors.length],
      });
    }
    goldSparklesRef.current = burst;
  }, []);

  const spawnFloatingWorldText = useCallback(
    (text: string, color: string, x: number, y: number, delay = 0) => {
      const maxTtl = 2.1;
      floatingTextsRef.current.push({
        id: floatingTextIdRef.current++,
        x,
        y,
        text,
        color,
        delay,
        ttl: maxTtl,
        maxTtl,
      });
    },
    [],
  );

  const spawnFloatingKpiTexts = useCallback(
    (
      delta: KpiDelta,
      originX?: number,
      originY?: number,
      useAccuracyLabel = false,
    ) => {
      const p = playerSimRef.current;
      const baseX = originX ?? p.x;
      const baseY = originY ?? p.y - getConfig('assetPlayerHeight') - 4;
      const lines: Array<{text: string; color: string}> = [];

      if (delta.happiness !== 0) {
        lines.push({
          text: `${delta.happiness > 0 ? '+' : ''}${delta.happiness}% Happiness`,
          color: delta.happiness > 0 ? '#34d399' : '#fb7185',
        });
      }
      if (delta.budget !== 0) {
        const budgetLabel =
          useAccuracyLabel || gameStateRef.current.level === 1
            ? 'Accuracy'
            : 'Budget';
        lines.push({
          text: `${delta.budget > 0 ? '+' : ''}${delta.budget}% ${budgetLabel}`,
          color: delta.budget > 0 ? '#34d399' : '#fb7185',
        });
      }
      if (delta.trust !== 0) {
        lines.push({
          text: `${delta.trust > 0 ? '+' : ''}${delta.trust}% Trust`,
          color: delta.trust > 0 ? '#34d399' : '#fb7185',
        });
      }

      lines.forEach((line, idx) => {
        spawnFloatingWorldText(
          line.text,
          line.color,
          baseX + (idx - (lines.length - 1) / 2) * 16,
          baseY - idx * 24,
          idx * 0.16,
        );
      });
    },
    [spawnFloatingWorldText],
  );

  const spawnCoffeeSteamBurst = useCallback((prop: OfficeProp, count = 14) => {
    const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
    const sx = prop.x + w * 0.58;
    const sy = prop.y + h * 0.28;
    for (let i = 0; i < count; i++) {
      const maxTtl = 0.9 + Math.random() * 0.9;
      steamRef.current.push({
        x: sx + (Math.random() - 0.5) * 24,
        y: sy + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 18,
        vy: -(24 + Math.random() * 26),
        r: 4 + Math.random() * 6,
        ttl: maxTtl,
        maxTtl,
      });
    }
  }, []);

  const syncLevelTasksWithRegistry = useCallback(
    (levelNum: number, mode: CareerMode, rt: TaskRuntimeState): PracticalTaskDef[] => {
      const registry = characterRegistryRef.current;
      for (const [taskId, target] of Object.entries(rt.exitTargets)) {
        if (!rt.completedIds.includes(taskId)) {
          registry.claimExistingForSlot(
            `task:${taskId}:exit`,
            target.spriteId,
            target.name,
          );
        }
      }
      const hydrated = hydrateTasksWithRegistry(
        getTasksForLevel(levelNum, mode),
        rt.completedIds,
        rt.wave,
        registry,
      );
      levelTasksRef.current = hydrated;
      setLevelTasks(hydrated);
      return hydrated;
    },
    [],
  );

  // --- REBUILD ROOM NPCS (PHYSICALLY WALKING WALK-INS + PICKUP CANDIDATES + AMBIENT) ---
  const rebuildRoomNpcs = useCallback(
    (
      roomId: RoomId,
      levelNum: number,
      rt: TaskRuntimeState,
      mode: CareerMode,
    ) => {
      const layout = getRoomLayout(roomId, levelNum);
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const activeTasks = allTasks.filter((t) =>
        isTaskUnlocked(t, allTasks, rt),
      );
      const totalFrames = getConfig('spriteTotalFrames');
      const spawned: RoomNpcSim[] = [];
      let spotIdx = 0;

      const nextSpot = () => {
        const s =
          layout.walkInSpots[spotIdx % layout.walkInSpots.length] ?? {
            x: layout.defaultSpawn.x,
            y: layout.defaultSpawn.y,
            facingRight: true,
          };
        spotIdx++;
        return s;
      };

      for (const task of activeTasks) {
        if (task.kind === 'hiring_pipeline') {
          // Stage 0a: Manager walk-in hiring requester in HR Wing
          if (
            task.walkInRequester &&
            !rt.hireAccepted[task.id] &&
            task.walkInRequester.room === roomId
          ) {
            const spot = nextSpot();
            const entry =
              task.walkInRequester.walkInFromDoor && layout.walkInEntryPoint
                ? layout.walkInEntryPoint
                : spot;
            const walking = entry.x !== spot.x || entry.y !== spot.y;
            spawned.push({
              id: `req_${task.id}`,
              kind: 'walkin_hire_req',
              taskId: task.id,
              name: task.walkInRequester.name,
              title: task.walkInRequester.title,
              spriteId: task.walkInRequester.spriteId,
              characterId:
                task.walkInRequester.characterId ??
                getCharacterIdForSprite(task.walkInRequester.spriteId),
              x: entry.x,
              y: entry.y,
              targetX: spot.x,
              targetY: spot.y,
              isWalkingIn: walking,
              facingRight: spot.x >= entry.x,
              anim: {
                currentAction: getNpcActionKey(
                  task.walkInRequester.spriteId,
                  walking,
                ),
                currentFrame: spotIdx % totalFrames,
                timer: 0,
              },
              speechBubbleText: task.walkInRequester.speechLine,
              speechBubbleTimer: 999,
            });
          } else if (
            (rt.hireStage[task.id] ?? 0) === 1 &&
            roomId === 'reception' &&
            rt.shortlistedByTask[task.id]
          ) {
            // Stage 1: Shortlisted candidate waiting in Reception & Lobby!
            const cand = rt.shortlistedByTask[task.id];
            const spot = nextSpot();
            spawned.push({
              id: `pickup_${task.id}`,
              kind: 'hire_pickup',
              taskId: task.id,
              name: cand.name,
              title: `Shortlisted • ${cand.roleTitle}`,
              spriteId: cand.spriteId,
              characterId:
                cand.characterId ?? getCharacterIdForSprite(cand.spriteId),
              x: spot.x,
              y: spot.y,
              targetX: spot.x,
              targetY: spot.y,
              isWalkingIn: false,
              facingRight: spot.facingRight,
              anim: {
                currentAction: getNpcActionKey(cand.spriteId, false),
                currentFrame: 2,
                timer: 0,
              },
              speechBubbleText: `Hi HR! Ready for my ${cand.roleTitle} interview!`,
              speechBubbleTimer: 999,
            });
          }
        } else if (
          task.kind === 'office_tour' &&
          task.startRoom === roomId &&
          (rt.tourStage[task.id] ?? 0) === 0
        ) {
          const spot = nextSpot();
          spawned.push({
            id: `tour_${task.id}`,
            kind: 'tour_wait',
            taskId: task.id,
            name: task.npcName,
            title: task.npcTitle,
            spriteId: task.spriteId,
            characterId:
              task.characterId ?? getCharacterIdForSprite(task.spriteId),
            x: spot.x,
            y: spot.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: false,
            facingRight: spot.facingRight,
            anim: {
              currentAction: getNpcActionKey(task.spriteId, false),
              currentFrame: 3,
              timer: 0,
            },
            speechBubbleText: 'Ready for my New Joiner Office Tour!',
            speechBubbleTimer: 999,
          });
        } else if (
          task.kind === 'station_task' &&
          task.walkInNpc &&
          task.walkInNpc.room === roomId
        ) {
          const spot = nextSpot();
          const entry =
            task.walkInNpc.walkInFromDoor && layout.walkInEntryPoint
              ? {
                  x: layout.walkInEntryPoint.x - spotIdx * 24,
                  y: layout.walkInEntryPoint.y,
                }
              : spot;
          const walking = Math.hypot(entry.x - spot.x, entry.y - spot.y) > 8;
          spawned.push({
            id: `walkin_${task.id}`,
            kind: 'walkin_station',
            taskId: task.id,
            name: task.walkInNpc.name,
            title: task.walkInNpc.title,
            spriteId: task.walkInNpc.spriteId,
            characterId:
              task.walkInNpc.characterId ??
              getCharacterIdForSprite(task.walkInNpc.spriteId),
            x: entry.x,
            y: entry.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: walking,
            facingRight: spot.x >= entry.x,
            anim: {
              currentAction: getNpcActionKey(task.walkInNpc.spriteId, walking),
              currentFrame: (spotIdx * 3) % totalFrames,
              timer: 0,
            },
            speechBubbleText: task.walkInNpc.speechLine,
            speechBubbleTimer: 999,
          });
        } else if (task.kind === 'multi_room_visit') {
          const idx = rt.visitStage[task.id] ?? 0;
          const cp = task.checkpoints[idx];
          if (cp?.npc && cp.room === roomId) {
            const spot = nextSpot();
            spawned.push({
              id: `witness_${task.id}_${idx}`,
              kind: 'visit_witness',
              taskId: task.id,
              name: cp.npc.name,
              title: cp.npc.title,
              spriteId: cp.npc.spriteId,
              characterId:
                cp.npc.characterId ?? getCharacterIdForSprite(cp.npc.spriteId),
              x: spot.x,
              y: spot.y,
              targetX: spot.x,
              targetY: spot.y,
              isWalkingIn: false,
              facingRight: spot.facingRight,
              anim: {
                currentAction: getNpcActionKey(cp.npc.spriteId, false),
                currentFrame: spotIdx % totalFrames,
                timer: 0,
              },
              speechBubbleText: cp.npc.speechLine,
              speechBubbleTimer: 999,
            });
          }
        } else if (
          task.kind === 'item_delivery' &&
          !rt.deliveryPickedUp[task.id] &&
          task.pickupNpc &&
          task.pickupRoom === roomId
        ) {
          const spot = nextSpot();
          spawned.push({
            id: `deliv_${task.id}`,
            kind: 'delivery_pickup',
            taskId: task.id,
            name: task.pickupNpc.name,
            title: task.pickupNpc.title,
            spriteId: task.pickupNpc.spriteId,
            characterId:
              task.pickupNpc.characterId ??
              getCharacterIdForSprite(task.pickupNpc.spriteId),
            x: spot.x,
            y: spot.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: false,
            facingRight: spot.facingRight,
            anim: {
              currentAction: getNpcActionKey(task.pickupNpc.spriteId, false),
              currentFrame: spotIdx % totalFrames,
              timer: 0,
            },
            speechBubbleText: task.pickupNpc.speechLine,
            speechBubbleTimer: 999,
          });
        } else if (
          task.kind === 'dept_transfer' &&
          !rt.transferPickedUp[task.id] &&
          task.fromRoom === roomId
        ) {
          const spot = nextSpot();
          spawned.push({
            id: `transfer_${task.id}`,
            kind: 'transfer_pickup',
            taskId: task.id,
            name: task.npcName,
            title: task.npcTitle,
            spriteId: task.spriteId,
            characterId:
              task.characterId ?? getCharacterIdForSprite(task.spriteId),
            x: spot.x,
            y: spot.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: false,
            facingRight: spot.facingRight,
            anim: {
              currentAction: getNpcActionKey(task.spriteId, false),
              currentFrame: spotIdx % totalFrames,
              timer: 0,
            },
            speechBubbleText: `Ready to transfer to ${ROOM_META[task.toDept].shortName}!`,
            speechBubbleTimer: 999,
          });
        }
      }

      // Live Manager Escalation & Employee Walk-In Complaint NPCs in HR Wing!
      if (roomId === 'hr') {
        const mgrEsc = managerEscalationRef.current;
        if (mgrEsc && mgrEsc.phase === 'meet_manager') {
          const spot = {x: 785, y: 485};
          const entry = layout.walkInEntryPoint ?? spot;
          spawned.push({
            id: `live_mgr_${mgrEsc.id}`,
            kind: 'live_manager_escalation',
            name: mgrEsc.managerName,
            title: `${mgrEsc.managerTitle} • URGENT`,
            spriteId: mgrEsc.managerSpriteId,
            characterId: mgrEsc.managerCharacterId,
            x: entry.x,
            y: entry.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: Math.hypot(entry.x - spot.x, entry.y - spot.y) > 8,
            facingRight: false,
            anim: {
              currentAction: getNpcActionKey(mgrEsc.managerSpriteId, true),
              currentFrame: 0,
              timer: 0,
            },
            speechBubbleText: mgrEsc.speechLine,
            speechBubbleTimer: 999,
          });
        }

        const empCmp = employeeComplaintRef.current;
        if (empCmp && empCmp.phase === 'meet_employee') {
          const spot = {x: 595, y: 485};
          const entry = layout.walkInEntryPoint ?? spot;
          spawned.push({
            id: `live_cmp_${empCmp.id}`,
            kind: 'live_employee_complaint',
            name: empCmp.employeeName,
            title: `${empCmp.employeeRole} • COMPLAINT`,
            spriteId: empCmp.employeeSpriteId,
            characterId: empCmp.employeeCharacterId,
            x: entry.x,
            y: entry.y,
            targetX: spot.x,
            targetY: spot.y,
            isWalkingIn: Math.hypot(entry.x - spot.x, entry.y - spot.y) > 8,
            facingRight: false,
            anim: {
              currentAction: getNpcActionKey(empCmp.employeeSpriteId, true),
              currentFrame: 2,
              timer: 0,
            },
            speechBubbleText: empCmp.speechLine,
            speechBubbleTimer: 999,
          });
        }
      }

      // Add Reception / Boardroom ambient cast (strictly zero duplicate faces/names vs active visitors!)
      const usedNames = new Set(spawned.map((n) => n.name));
      const usedCharIds = new Set(
        spawned.map((n) => n.characterId ?? getCharacterIdForSprite(n.spriteId)),
      );
      if (followingNpcRef.current) {
        usedNames.add(followingNpcRef.current.name);
        usedCharIds.add(
          followingNpcRef.current.characterId ??
            getCharacterIdForSprite(followingNpcRef.current.spriteId),
        );
      }
      for (const res of getRoomAmbientCast(roomId, levelNum)) {
        if (
          usedNames.has(res.name) ||
          usedCharIds.has(res.characterId) ||
          characterRegistryRef.current.activeCharacterIds.has(res.characterId) ||
          characterRegistryRef.current.activeNames.has(res.name)
        ) {
          continue;
        }
        const spot =
          layout.ambientSpots[res.spotIndex % layout.ambientSpots.length];
        if (!spot) continue;
        spawned.push({
          id: res.id,
          kind: 'ambient',
          name: res.name,
          title: res.title,
          spriteId: res.spriteId,
          characterId: res.characterId,
          chatter: res.chatter,
          x: spot.x,
          y: spot.y,
          targetX: spot.x,
          targetY: spot.y,
          isWalkingIn: false,
          facingRight: spot.facingRight,
          anim: {
            currentAction: getNpcActionKey(res.spriteId, false),
            currentFrame: (res.spotIndex * 5) % totalFrames,
            timer: 0,
          },
          speechBubbleText: null,
          speechBubbleTimer: 0,
        });
      }

      roomNpcsRef.current = spawned;
    },
    [],
  );

  // --- ROOM TRANSITION ---
  const commitRoomSwitch = useCallback(
    (targetRoom: RoomId, arriveX: number, arriveY: number) => {
      const levelNum = gameStateRef.current.level;
      const targetLayout = getRoomLayout(targetRoom, levelNum);
      const px = clamp(
        arriveX,
        targetLayout.walkBounds.minX + 18,
        targetLayout.walkBounds.maxX - 18,
      );
      const py = clamp(
        arriveY,
        targetLayout.walkBounds.minY + 18,
        targetLayout.walkBounds.maxY - 18,
      );

      currentRoomRef.current = targetRoom;
      setCurrentRoom(targetRoom);
      setPolicyTipOpen(false);
      setActiveDeskTooltip(null);
      setNearbyTarget(null);
      lastNearbyTargetRef.current = null;

      playerSimRef.current.x = px;
      playerSimRef.current.y = py;
      playerSimRef.current.vx = 0;
      playerSimRef.current.vy = 0;
      playerSimRef.current.walkStuckTimer = 0;
      playerSimRef.current.walkTarget = null;
      pendingCanvasTapRef.current = null;

      // Snap adaptive camera zoom + room-clamped/centered position cleanly on room switch
      const {width: viewW, height: viewH} = viewportRef.current;
      const effZoom =
        computeAdaptiveBaseZoom(viewW, viewH, targetLayout) *
        cameraRef.current.targetZoom;
      cameraRef.current.zoom = effZoom;
      const halfViewW = viewW / (2 * effZoom);
      const halfViewH = viewH / (2 * effZoom);
      cameraRef.current.x =
        targetLayout.worldWidth <= halfViewW * 2
          ? targetLayout.worldWidth / 2
          : clamp(px, halfViewW, targetLayout.worldWidth - halfViewW);
      cameraRef.current.y =
        targetLayout.worldHeight <= halfViewH * 2
          ? targetLayout.worldHeight / 2
          : clamp(py, halfViewH, targetLayout.worldHeight - halfViewH);

      if (followingNpcRef.current) {
        const fx = clamp(
          px - 42,
          targetLayout.walkBounds.minX + 16,
          targetLayout.walkBounds.maxX - 16,
        );
        const fy = clamp(
          py + 12,
          targetLayout.walkBounds.minY + 16,
          targetLayout.walkBounds.maxY - 16,
        );
        followingNpcRef.current.x = fx;
        followingNpcRef.current.y = fy;
        followingNpcRef.current.isMoving = false;
        followingNpcRef.current.speechBubbleText = `Right behind you in ${ROOM_META[targetRoom].shortName}!`;
        followingNpcRef.current.speechBubbleTimer = 2.6;
      }

      steamRef.current = [];
      rebuildRoomNpcs(
        targetRoom,
        levelNum,
        taskRuntimeRef.current,
        careerModeRef.current,
      );

      // Auto-activate 60s Floating Audit Clipboard when entering a department with an active SOP Audit!
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, careerModeRef.current);
      const sopTask = allTasks.find(
        (tk): tk is Extract<PracticalTaskDef, {kind: 'sop_audit'}> =>
          tk.kind === 'sop_audit' &&
          tk.department === targetRoom &&
          isTaskUnlocked(tk, allTasks, taskRuntimeRef.current),
      );
      if (sopTask && sopAuditRef.current?.taskId !== sopTask.id) {
        const maxTime = Math.round(
          sopTask.durationSec * (assistOnRef.current ? 1.25 : 1),
        );
        const freshSop: SopAuditRuntimeState = {
          taskId: sopTask.id,
          department: sopTask.department,
          departmentLabel: sopTask.departmentLabel,
          timeLeft: maxTime,
          maxTime,
          expired: false,
          inspectedIds: [],
          verifiedIds: [],
          lastFeedback: null,
        };
        sopAuditRef.current = freshSop;
        setSopAuditState(freshSop);
        setIsSopClipboardCollapsed(false);
        lastSopTickSecRef.current = 999;
      }
    },
    [rebuildRoomNpcs],
  );

  const requestRoomTransition = useCallback(
    (targetRoom: RoomId, arriveX?: number, arriveY?: number) => {
      if (targetRoom === currentRoomRef.current) return;
      const tr = roomTransitionRef.current;
      if (tr.phase === 'out') return;
      const destLayout = getRoomLayout(targetRoom, gameStateRef.current.level);
      gameAudio.playHoverMicroTone();
      tr.phase = 'out';
      tr.targetRoom = targetRoom;
      tr.arriveX = arriveX ?? destLayout.defaultSpawn.x;
      tr.arriveY = arriveY ?? destLayout.defaultSpawn.y;
      tr.doorCooldown = 0.75;
      playerSimRef.current.walkTarget = null;
      playerSimRef.current.vx = 0;
      playerSimRef.current.vy = 0;
    },
    [],
  );

  // --- HARD MODE PER-TASK COUNTDOWN TIMER BUILDER ---
  const buildActiveWaveTaskTimers = useCallback(
    (
      levelNum: number,
      mode: CareerMode,
      rt: TaskRuntimeState,
      existing: Record<string, TaskCountdownEntry>,
      resetExpired = false,
    ): Record<string, TaskCountdownEntry> => {
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const mult = assistOnRef.current ? 1.25 : 1.0;
      const next: Record<string, TaskCountdownEntry> = {};
      for (const task of allTasks) {
        if (rt.completedIds.includes(task.id)) continue;
        const unlocked = isTaskUnlocked(task, allTasks, rt);
        if (!unlocked) continue;
        const prev = existing[task.id];
        if (prev && (!resetExpired || !prev.expired)) {
          next[task.id] = {...prev};
        } else {
          const dur = Math.round(getHardModeTaskDurationSec(task) * mult);
          next[task.id] = {left: dur, max: dur, expired: false};
        }
      }
      return next;
    },
    [],
  );

  // --- LEVEL FLOOR SETUP ---
  const setupLevelFloor = useCallback(
    (levelNum: number, initialRoom: RoomId = 'hr') => {
      const layout = getRoomLayout(initialRoom, levelNum);
      const tier = getPlayerWardrobeTier(levelNum);

      currentRoomRef.current = initialRoom;
      setCurrentRoom(initialRoom);

      playerSimRef.current = {
        x: layout.defaultSpawn.x,
        y: layout.defaultSpawn.y,
        vx: 0,
        vy: 0,
        facingRight: true,
        anim: {currentAction: `${tier}_idle`, currentFrame: 0, timer: 0},
        stepTimer: 0,
        walkStuckTimer: 0,
        walkTarget: null,
      };
      pendingCanvasTapRef.current = null;

      const {width: viewW, height: viewH} = viewportRef.current;
      const effZoom =
        computeAdaptiveBaseZoom(viewW, viewH, layout) *
        cameraRef.current.targetZoom;
      cameraRef.current.zoom = effZoom;
      const halfViewW = viewW / (2 * effZoom);
      const halfViewH = viewH / (2 * effZoom);
      cameraRef.current.x =
        layout.worldWidth <= halfViewW * 2
          ? layout.worldWidth / 2
          : clamp(layout.defaultSpawn.x, halfViewW, layout.worldWidth - halfViewW);
      cameraRef.current.y =
        layout.worldHeight <= halfViewH * 2
          ? layout.worldHeight / 2
          : clamp(layout.defaultSpawn.y, halfViewH, layout.worldHeight - halfViewH);

      followingNpcRef.current = null;
      const reg = characterRegistryRef.current;
      reg.releaseSlotsByPrefix('task:');
      reg.releaseSlotsByPrefix('live_mgr:');
      reg.releaseSlotsByPrefix('live_cmp:');
      reg.releaseSlotsByPrefix('modal:');

      const initializedRt = populateExitTargetsForLevel(
        levelNum,
        careerModeRef.current,
        EMPTY_TASK_RUNTIME,
        deskRosterRef.current,
      );
      taskRuntimeRef.current = initializedRt;
      setTaskRuntime(initializedRt);

      const hydratedLevelTasks = syncLevelTasksWithRegistry(
        levelNum,
        careerModeRef.current,
        initializedRt,
      );

      exitTimerRef.current = null;
      setExitTimerState(null);
      lastExitTickSecRef.current = 999;
      sopAuditRef.current = null;
      setSopAuditState(null);
      lastSopTickSecRef.current = 999;
      setIsSopClipboardCollapsed(false);

      const freshChallenge = createInitialChallengeState(
        levelNum,
        assistOnRef.current,
      );
      if (levelNum === 2) {
        for (const tid of ['l2_juggle_1', 'l2_juggle_2']) {
          const jTask = hydratedLevelTasks.find((tk) => tk.id === tid);
          if (
            jTask?.kind === 'station_task' &&
            jTask.walkInNpc &&
            freshChallenge.walkInPatience[tid]
          ) {
            freshChallenge.walkInPatience[tid].name = jTask.walkInNpc.name;
          }
        }
      }
      challengeRef.current = freshChallenge;
      setChallengeState(freshChallenge);
      lastAlertSecRef.current = 999;
      walkoutDrainAccumRef.current = 0;

      // Initialize Master Level Timer & Per-Task Wave Timers for Hard Mode
      const fullMasterSec = Math.round(
        getMasterLevelTimerSec(levelNum, careerModeRef.current) *
          (assistOnRef.current ? 1.25 : 1),
      );
      masterTimerRef.current = fullMasterSec;
      masterTimerMaxRef.current = fullMasterSec;
      setMasterTimerSec(fullMasterSec);
      setMasterTimerMaxSec(fullMasterSec);
      lastMasterBeepSecRef.current = 999;
      masterTimerSyncRef.current = 0;
      masterTimerInitializedLevelRef.current =
        difficultyRef.current === 'hard' ? levelNum : -1;

      const freshWaveTimers = buildActiveWaveTaskTimers(
        levelNum,
        careerModeRef.current,
        initializedRt,
        {},
        true,
      );
      taskTimersRef.current = freshWaveTimers;
      setTaskTimers(freshWaveTimers);
      taskTimersSyncRef.current = 0;

      miniGameMistakeMapRef.current = {};
      setMiniGameMistakeMap({});

      roomTransitionRef.current = {
        phase: 'none',
        alpha: 0,
        targetRoom: null,
        arriveX: layout.defaultSpawn.x,
        arriveY: layout.defaultSpawn.y,
        doorCooldown: 0.4,
      };

      steamRef.current = [];
      floatingTextsRef.current = [];
      coffeeUsedRef.current = false;
      setCoffeeUsedThisLevel(false);
      setPolicyTipOpen(false);
      setPolicyTipIndex(0);
      setActiveStation(null);
      setActiveIncidentModal(null);
      facilityAlertRef.current = null;
      setFacilityAlert(null);
      managerEscalationRef.current = null;
      setManagerEscalation(null);
      employeeComplaintRef.current = null;
      setEmployeeComplaint(null);
      facilityNextSpawnRef.current = 24;
      peopleNextSpawnRef.current = 18;
      incidentSyncTimerRef.current = 0;
      setActiveDeskTooltip(null);
      setIsBuildingMapOpen(false);
      setNearbyTarget(null);
      lastNearbyTargetRef.current = null;

      rebuildRoomNpcs(
        initialRoom,
        levelNum,
        initializedRt,
        careerModeRef.current,
      );
    },
    [buildActiveWaveTaskTimers, rebuildRoomNpcs, syncLevelTasksWithRegistry],
  );

  // --- SYNC LEVEL & PERSISTENCE REFS ---
  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
      levelStartCtcRef.current = annualCtcRef.current;
    }
    if (gameState.level > highestRankReached) {
      setHighestRankReached(gameState.level);
      writeStoredNumber(STORAGE_KEYS.highestRank, gameState.level);
    }
  }, [gameState.level, highestRankReached]);

  useEffect(() => {
    if (gameState.score > bestCareerScore) {
      setBestCareerScore(gameState.score);
      writeStoredNumber(STORAGE_KEYS.bestScore, gameState.score);
    }
  }, [gameState.score, bestCareerScore]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
      spawnConfetti(130);
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
      shakeTimerRef.current = 0.65;
    } else if (gameState.status === 'PLAYING') {
      lastSubmittedRunKeyRef.current = null;
    }
  }, [gameState.status, spawnConfetti]);

  // Auto-submit score & open Global Leaderboard when a run ends (VICTORY or GAME_OVER)
  useEffect(() => {
    if (gameState.status !== 'VICTORY' && gameState.status !== 'GAME_OVER') {
      return;
    }
    const runKey = `${gameState.status}_${gameState.level}_${gameState.score}_${difficulty}`;
    if (lastSubmittedRunKeyRef.current === runKey) return;
    lastSubmittedRunKeyRef.current = runKey;

    const cleanName =
      playerName.trim().replace(/\s+/g, ' ').slice(0, 30) || 'HR Leader';
    let cancelled = false;
    setLeaderboardLoading(true);
    submitLeaderboardScore({
      playerId: initialPlayerProfile.playerId,
      name: cleanName,
      gender: playerGender,
      score: gameState.score,
      peakLevel: gameState.level,
      mode: difficulty,
      startLevel: runStartLevelRef.current,
      cohortName: runCohortNameRef.current,
    }).then((res) => {
      if (cancelled) return;
      setLeaderboardData(res);
      setLeaderboardLoading(false);
      setIsLeaderboardOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [
    gameState.status,
    gameState.level,
    gameState.score,
    difficulty,
    playerName,
    playerGender,
    initialPlayerProfile.playerId,
  ]);

  useEffect(() => {
    const canHandleBackKey = gameState.status !== 'START';
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  // Escape key global handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key !== 'Escape' && e.code !== 'Escape') || e.repeat) return;
      const status = gameStateRef.current.status;
      if (status === 'START') {
        if (isHowToPlayOpen) {
          setIsHowToPlayOpen(false);
          return;
        }
        exitChat({}).catch(() => {});
        return;
      }
      if (status === 'PLAYING') {
        e.preventDefault();
        if (isHowToPlayOpen) {
          setIsHowToPlayOpen(false);
        } else if (isBuildingMapOpen) {
          setIsBuildingMapOpen(false);
        } else if (activeIncidentModal) {
          setActiveIncidentModal(null);
        } else if (activeStation) {
          characterRegistryRef.current.releaseSlotsByPrefix('modal:');
          setActiveStation(null);
        } else {
          setIsGameMenuOpen((open) => !open);
        }
        return;
      }
      if (status === 'GAME_OVER' || status === 'VICTORY') {
        e.preventDefault();
        setIsGameMenuOpen(false);
        setIsHowToPlayOpen(false);
        setGameState((prev) => ({...prev, status: 'START'}));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitChat,
    isHowToPlayOpen,
    isBuildingMapOpen,
    activeStation,
    activeIncidentModal,
  ]);

  // Omit fixed logicalSize so pointer coordinates always map 1:1 to live canvas CSS dimensions
  const inputRef = useInput(canvasRef, true);

  // --- CORE LIFECYCLE FUNCTIONS ---
  const startRun = useCallback(
    (level: number, score: number, preserveDeskRoster = false) => {
      const clampedLevel = Math.min(Math.max(1, level), TOTAL_LEVELS);
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;

      if (!preserveDeskRoster) {
        characterRegistryRef.current.reset();
        const freshRoster = buildRosterForStartingLevel(clampedLevel);
        deskRosterRef.current = freshRoster;
        setDeskRoster(freshRoster);
        if (clampedLevel === 1 && score === 0) {
          setTotalHiresSeated(0);
          setEscalationsSolved(0);
          setLastReplacementName('');
          setChallengesClearedCount(0);
          clearedChallengeLevelsRef.current = new Set();
          setCareerTasksOnTime(0);
          setCareerTasksTotal(0);
          annualCtcRef.current = STARTING_ANNUAL_CTC;
          levelStartCtcRef.current = STARTING_ANNUAL_CTC;
          setAnnualCtc(STARTING_ANNUAL_CTC);
          setUnlockedBenefits([]);
          setFinalChroAppraisal(null);
        } else {
          const estCtc = estimateStartingCtcForLevel(clampedLevel);
          annualCtcRef.current = estCtc;
          levelStartCtcRef.current = estCtc;
          setAnnualCtc(estCtc);
          setUnlockedBenefits(getCumulativeBenefitsUpToLevel(clampedLevel));
          setFinalChroAppraisal(null);
        }
      } else {
        annualCtcRef.current = levelStartCtcRef.current;
        setAnnualCtc(levelStartCtcRef.current);
      }

      const baseKpi = getConfig('startingKpi');
      const freshKpis: KpiState = {
        happiness: baseKpi,
        budget: baseKpi,
        trust: baseKpi,
      };
      setKpis(freshKpis);
      kpisRef.current = freshKpis;
      setKpiDeltas([]);
      if (!preserveDeskRoster) {
        livesRef.current = 3;
        setLives(3);
        hardModeLivesInitializedRef.current =
          difficultyRef.current === 'hard';
      } else if (
        difficultyRef.current === 'hard' &&
        !hardModeLivesInitializedRef.current
      ) {
        livesRef.current = 3;
        setLives(3);
        hardModeLivesInitializedRef.current = true;
      }

      lifeLostModalRef.current = null;
      setLifeLostModal(null);
      setIsOutOfLivesGameOver(false);
      setFiredReason('');
      setPendingAppraisal(null);
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsBuildingMapOpen(false);
      setIsChecklistOpen(false);
      setLockedDeptToast(null);
      setWaveBannerText(null);
      setWardrobeToastText(null);
      if (clearOutcomeToastTimerRef.current) {
        window.clearTimeout(clearOutcomeToastTimerRef.current);
        clearOutcomeToastTimerRef.current = null;
      }
      setClearOutcomeToast(null);
      confettiRef.current = [];
      goldSparklesRef.current = [];
      shakeTimerRef.current = 0;
      zoomPulseRef.current = 0;

      setupLevelFloor(clampedLevel, 'hr');

      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      }));

      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, setupLevelFloor],
  );

  const persistCurrentCareer = useCallback(
    (showToast = false) => {
      if (gameStateRef.current.status !== 'PLAYING') return;
      const cleanName =
        playerName.trim().replace(/\s+/g, ' ').slice(0, 30) || 'HR Leader';
      const snap: SavedCareerSnapshot = {
        version: 1,
        savedAt: Date.now(),
        playerName: cleanName,
        playerGender: playerGenderRef.current,
        level: gameStateRef.current.level,
        score: gameStateRef.current.score,
        levelStartScore: levelStartScoreRef.current,
        annualCtc: annualCtcRef.current,
        levelStartCtc: levelStartCtcRef.current,
        difficulty: difficultyRef.current,
        careerMode: careerModeRef.current,
        startLevel: runStartLevelRef.current,
        cohortName: runCohortNameRef.current,
        lives: livesRef.current,
        kpis: {...kpisRef.current},
        currentRoom: currentRoomRef.current,
        playerPos: {
          x: playerSimRef.current.x,
          y: playerSimRef.current.y,
          facingRight: playerSimRef.current.facingRight,
        },
        masterTimerSec: masterTimerRef.current,
        masterTimerMaxSec: masterTimerMaxRef.current,
        taskRuntime: taskRuntimeRef.current,
        taskTimers: {...taskTimersRef.current},
        challengeState: challengeRef.current,
        deskRoster: {...deskRosterRef.current},
        unlockedBenefits: [...unlockedBenefits],
        totalHiresSeated,
        escalationsSolved,
        careerTasksOnTime,
        careerTasksTotal,
        challengesClearedCount,
        coffeeUsedThisLevel: coffeeUsedRef.current,
        miniGameMistakeMap: {...miniGameMistakeMapRef.current},
      };
      if (saveCareerSnapshot(snap)) {
        setSavedCareer(snap);
        if (showToast) {
          setSaveToastMsg(`✓ Progress Saved (Lv.${snap.level})`);
          window.setTimeout(() => setSaveToastMsg(null), 2400);
        }
      }
    },
    [
      playerName,
      unlockedBenefits,
      totalHiresSeated,
      escalationsSolved,
      careerTasksOnTime,
      careerTasksTotal,
      challengesClearedCount,
    ],
  );

  // Auto-save on level, room, task progress, or pause menu open; clear save on VICTORY/GAME_OVER
  useEffect(() => {
    if (gameState.status === 'PLAYING') {
      persistCurrentCareer(false);
    } else if (
      gameState.status === 'VICTORY' ||
      gameState.status === 'GAME_OVER'
    ) {
      clearCareerSnapshot();
      setSavedCareer(null);
    }
  }, [
    gameState.status,
    gameState.level,
    currentRoom,
    taskRuntime.completedIds.length,
    isGameMenuOpen,
    persistCurrentCareer,
  ]);

  const resumeSavedCareer = useCallback(() => {
    const snap = loadCareerSnapshot() ?? savedCareer;
    if (!snap) return;

    const cleanName = snap.playerName?.trim() || playerName.trim() || 'HR Leader';
    setPlayerName(cleanName);
    setPlayerGender(snap.playerGender === 'female' ? 'female' : 'male');
    playerGenderRef.current = snap.playerGender === 'female' ? 'female' : 'male';
    savePlayerProfile(cleanName, playerGenderRef.current);
    setProfileError(null);

    difficultyRef.current = snap.difficulty === 'hard' ? 'hard' : 'easy';
    setDifficulty(difficultyRef.current);
    careerModeRef.current =
      snap.careerMode === 'fast_track' ? 'fast_track' : 'standard';
    setCareerMode(careerModeRef.current);
    runStartLevelRef.current = snap.startLevel ?? 1;
    runCohortNameRef.current = snap.cohortName ?? 'open';

    livesRef.current = snap.lives ?? 3;
    setLives(livesRef.current);
    hardModeLivesInitializedRef.current = difficultyRef.current === 'hard';

    levelStartScoreRef.current = snap.levelStartScore ?? snap.score;
    levelStartCtcRef.current = snap.levelStartCtc ?? snap.annualCtc;
    annualCtcRef.current = snap.annualCtc;
    setAnnualCtc(snap.annualCtc);

    kpisRef.current = snap.kpis;
    setKpis(snap.kpis);
    setKpiDeltas([]);

    setUnlockedBenefits(snap.unlockedBenefits ?? []);
    setTotalHiresSeated(snap.totalHiresSeated ?? 0);
    setEscalationsSolved(snap.escalationsSolved ?? 0);
    setCareerTasksOnTime(snap.careerTasksOnTime ?? 0);
    setCareerTasksTotal(snap.careerTasksTotal ?? 0);
    setChallengesClearedCount(snap.challengesClearedCount ?? 0);
    coffeeUsedRef.current = Boolean(snap.coffeeUsedThisLevel);
    setCoffeeUsedThisLevel(Boolean(snap.coffeeUsedThisLevel));
    miniGameMistakeMapRef.current = snap.miniGameMistakeMap ?? {};
    setMiniGameMistakeMap(miniGameMistakeMapRef.current);

    deskRosterRef.current = snap.deskRoster;
    setDeskRoster(snap.deskRoster);

    const restoredRoom = (snap.currentRoom as RoomId) || 'hr';
    currentRoomRef.current = restoredRoom;
    setCurrentRoom(restoredRoom);

    const restoredLevel = Math.min(Math.max(1, snap.level), TOTAL_LEVELS);
    const restoredWave: 1 | 2 = snap.taskRuntime?.wave === 2 ? 2 : 1;
    const syncedTasks = hydrateTasksWithRegistry(
      getTasksForLevel(restoredLevel, careerModeRef.current),
      snap.taskRuntime?.completedIds ?? [],
      restoredWave,
      characterRegistryRef.current,
    );
    levelTasksRef.current = syncedTasks;
    setLevelTasks(syncedTasks);

    taskRuntimeRef.current = snap.taskRuntime;
    setTaskRuntime(snap.taskRuntime);
    taskTimersRef.current = snap.taskTimers ?? {};
    setTaskTimers(taskTimersRef.current);
    challengeRef.current = snap.challengeState;
    setChallengeState(snap.challengeState);

    masterTimerRef.current = snap.masterTimerSec ?? 180;
    masterTimerMaxRef.current = snap.masterTimerMaxSec ?? 180;
    setMasterTimerSec(masterTimerRef.current);
    setMasterTimerMaxSec(masterTimerMaxRef.current);
    masterTimerInitializedLevelRef.current = restoredLevel;

    const layout = getRoomLayout(restoredRoom, restoredLevel);
    const tier = getPlayerWardrobeTier(restoredLevel);
    const gPrefix = playerGenderRef.current === 'female' ? 'female_' : '';
    playerSimRef.current = {
      x: snap.playerPos?.x ?? layout.defaultSpawn.x,
      y: snap.playerPos?.y ?? layout.defaultSpawn.y,
      vx: 0,
      vy: 0,
      facingRight: snap.playerPos?.facingRight ?? true,
      stepTimer: 0,
      walkStuckTimer: 0,
      walkTarget: null,
      anim: {currentAction: `${gPrefix}${tier}_idle`, currentFrame: 0, timer: 0},
    };
    const camZoom = cameraZoomMode === '0.75x' ? 0.75 : 1.0;
    cameraRef.current = {
      x: playerSimRef.current.x,
      y: playerSimRef.current.y,
      zoom: camZoom,
      targetZoom: camZoom,
    };

    rebuildRoomNpcs(
      restoredRoom,
      restoredLevel,
      snap.taskRuntime,
      careerModeRef.current,
    );

    setDisplayScore(snap.score);
    displayScoreRef.current = snap.score;
    setPendingAppraisal(null);
    setIsGameMenuOpen(false);
    setActiveStation(null);
    gameAudio.playConfirmSelect();
    setGameState({
      status: 'PLAYING',
      score: snap.score,
      level: restoredLevel,
    });
  }, [savedCareer, playerName, cameraZoomMode, rebuildRoomNpcs]);

  const initGame = useCallback(async () => {
    const cleanName = playerName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2 || cleanName.length > 30) {
      gameAudio.playErrorBuzz();
      setProfileError('Please enter your full name (2–30 characters) to start.');
      playerNameInputRef.current?.focus();
      return;
    }
    setProfileError(null);
    setPlayerName(cleanName);
    savePlayerProfile(cleanName, playerGender);
    gameAudio.playConfirmSelect();

    const chosenStartLevel = verifiedAccess
      ? verifiedAccess.mode === 'master'
        ? selectedStartLevel
        : verifiedAccess.startLevel
      : 1;

    if (chosenStartLevel > 1 && verifiedAccess) {
      // Consume 1 use on server & verify code is still valid before direct-entry
      const recheck = await verifyAccessCode(verifiedAccess.code, true);
      if (!recheck.ok) {
        clearStoredAccessCode();
        setVerifiedAccess(null);
        setSelectedStartLevel(1);
        setAccessCodeError(recheck.error);
        setRoleAccessOpen(true);
        gameAudio.playErrorBuzz();
        return;
      }
      runStartLevelRef.current = chosenStartLevel;
      runCohortNameRef.current = recheck.cohortName || 'Workshop';
      startRun(chosenStartLevel, 0, false);
      const lvlCfg = getLevelConfig(chosenStartLevel);
      setRoleBriefing({
        level: chosenStartLevel,
        rankTitle: lvlCfg.rankTitle,
        ctc: estimateStartingCtcForLevel(chosenStartLevel),
        cohortName: runCohortNameRef.current,
      });
      return;
    }

    runStartLevelRef.current = 1;
    runCohortNameRef.current = 'open';
    setRoleBriefing(null);
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current, false);
    } else {
      startRun(1, 0, false);
    }
  }, [
    startRun,
    persistenceEnabled,
    playerName,
    playerGender,
    verifiedAccess,
    selectedStartLevel,
  ]);

  const resetGame = useCallback(() => {
    gameAudio.playConfirmSelect();
    runStartLevelRef.current = 1;
    runCohortNameRef.current = 'open';
    setRoleBriefing(null);
    startRun(1, 0, false);
  }, [startRun]);

  usePlaygroundGameLifecycle(gameState, sdk);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      assetsReady &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame, assetsReady]);

  // --- FLOATING KPI DELTA POPUPS & TASK COMPLETION ENGINE ---
  const pushKpiDeltas = useCallback((delta: KpiDelta) => {
    const entries = (
      [
        {metric: 'happiness' as const, amount: delta.happiness},
        {metric: 'budget' as const, amount: delta.budget},
        {metric: 'trust' as const, amount: delta.trust},
      ] as const
    ).filter((item) => item.amount !== 0);

    if (entries.length === 0) return;

    const added = entries.map((item) => ({
      id: deltaIdRef.current++,
      metric: item.metric,
      amount: item.amount,
    }));
    setKpiDeltas((prev) => [...prev, ...added]);
    const addedIds = new Set(added.map((a) => a.id));
    window.setTimeout(() => {
      setKpiDeltas((prev) => prev.filter((item) => !addedIds.has(item.id)));
    }, 1600);
  }, []);

  const handleHardModeLifeLost = useCallback((cause: string) => {
    if (gameStateRef.current.status !== 'PLAYING') return;
    if (lifeLostModalRef.current !== null) return;
    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLives(nextLives);
    setActiveStation(null);
    setActiveIncidentModal(null);
    setIsBuildingMapOpen(false);
    setPolicyTipOpen(false);
    setIsChecklistOpen(false);
    gameAudio.playDefeatMotif();
    shakeTimerRef.current = 0.55;

    if (nextLives > 0) {
      const modalData: LifeLostModalState = {
        cause,
        remainingLives: nextLives,
      };
      lifeLostModalRef.current = modalData;
      setLifeLostModal(modalData);
    } else {
      setFiredReason(cause);
      setIsOutOfLivesGameOver(true);
      setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
    }
  }, []);

  const handleContinueAfterLifeLost = useCallback(() => {
    gameAudio.playConfirmSelect();
    const stabilized: KpiState = {happiness: 55, budget: 55, trust: 55};
    kpisRef.current = stabilized;
    setKpis(stabilized);

    const levelNum = gameStateRef.current.level;
    const mode = careerModeRef.current;
    const fullMaster = Math.round(
      getMasterLevelTimerSec(levelNum, mode) * (assistOnRef.current ? 1.25 : 1),
    );
    masterTimerRef.current = fullMaster;
    masterTimerMaxRef.current = fullMaster;
    setMasterTimerSec(fullMaster);
    setMasterTimerMaxSec(fullMaster);
    lastMasterBeepSecRef.current = 999;

    const refreshed = buildActiveWaveTaskTimers(
      levelNum,
      mode,
      taskRuntimeRef.current,
      taskTimersRef.current,
      true,
    );
    taskTimersRef.current = refreshed;
    setTaskTimers(refreshed);

    if (exitTimerRef.current?.expired) {
      const freshExit: ExitTimerState = {
        ...exitTimerRef.current,
        timeLeft: exitTimerRef.current.maxTime,
        expired: false,
      };
      exitTimerRef.current = freshExit;
      setExitTimerState(freshExit);
      lastExitTickSecRef.current = 999;
    }
    if (sopAuditRef.current?.expired) {
      const freshSop: SopAuditRuntimeState = {
        ...sopAuditRef.current,
        timeLeft: sopAuditRef.current.maxTime,
        expired: false,
      };
      sopAuditRef.current = freshSop;
      setSopAuditState(freshSop);
      lastSopTickSecRef.current = 999;
    }

    lifeLostModalRef.current = null;
    setLifeLostModal(null);
  }, [buildActiveWaveTaskTimers]);

  const handleSwitchDifficulty = useCallback(
    (nextDiff: DifficultyMode) => {
      gameAudio.playCrispClick();
      difficultyRef.current = nextDiff;
      setDifficulty(nextDiff);

      if (nextDiff === 'hard' && gameStateRef.current.status === 'PLAYING') {
        const levelNum = gameStateRef.current.level;
        const mode = careerModeRef.current;
        if (!hardModeLivesInitializedRef.current || livesRef.current <= 0) {
          livesRef.current = 3;
          setLives(3);
          hardModeLivesInitializedRef.current = true;
        }
        if (masterTimerInitializedLevelRef.current !== levelNum) {
          const fullMaster = Math.round(
            getMasterLevelTimerSec(levelNum, mode) *
              (assistOnRef.current ? 1.25 : 1),
          );
          masterTimerRef.current = fullMaster;
          masterTimerMaxRef.current = fullMaster;
          setMasterTimerSec(fullMaster);
          setMasterTimerMaxSec(fullMaster);
          lastMasterBeepSecRef.current = 999;
          masterTimerInitializedLevelRef.current = levelNum;
        }
        const waveTimers = buildActiveWaveTaskTimers(
          levelNum,
          mode,
          taskRuntimeRef.current,
          taskTimersRef.current,
          false,
        );
        taskTimersRef.current = waveTimers;
        setTaskTimers(waveTimers);
      }
    },
    [buildActiveWaveTaskTimers],
  );

  // Smoothly roll displayed score up when points are deposited (after stars land) or snap on reset/deduction
  useEffect(() => {
    const target = gameState.score;
    const startVal = displayScoreRef.current;
    if (target === startVal) return;
    if (target < startVal) {
      setDisplayScore(target);
      return;
    }
    let rafId = 0;
    const delayTimer = window.setTimeout(() => {
      const from = displayScoreRef.current;
      const durationMs = 420;
      const t0 = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = Math.round(from + (target - from) * eased);
        setDisplayScore(val);
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    }, 460);
    return () => {
      window.clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [gameState.score]);

  const pushScoreDelta = useCallback((amount: number) => {
    if (amount === 0) return;
    const id = deltaIdRef.current++;
    setScoreDeltas((prev) => [...prev, {id, amount}]);
    window.setTimeout(() => {
      setScoreDeltas((prev) => prev.filter((item) => item.id !== id));
    }, 1600);
    const p = playerSimRef.current;
    spawnFloatingWorldText(
      amount > 0
        ? `+${amount.toLocaleString()} pts`
        : `${amount.toLocaleString()} pts`,
      amount > 0 ? '#fde047' : '#ef4444',
      p.x,
      p.y - getConfig('assetPlayerHeight') - 64,
    );

    if (amount < 0) {
      setScorePillPulse('loss');
      window.setTimeout(() => {
        setScorePillPulse((cur) => (cur === 'loss' ? 'none' : cur));
      }, 550);
      return;
    }

    // Spawn 5 glowing gold star particles flying from action area into Header Score pill
    const targetRect = scoreHudRef.current?.getBoundingClientRect();
    const tx = targetRect
      ? targetRect.left + targetRect.width / 2
      : window.innerWidth * 0.5;
    const ty = targetRect ? targetRect.top + targetRect.height / 2 : 24;
    const canvasRect = canvasContainerRef.current?.getBoundingClientRect();
    const baseSx = canvasRect
      ? canvasRect.left + canvasRect.width / 2
      : window.innerWidth / 2;
    const baseSy = canvasRect
      ? canvasRect.top + canvasRect.height * 0.48
      : window.innerHeight * 0.5;

    const batchId = deltaIdRef.current++;
    const offsets = [
      {dx: -26, dy: 10},
      {dx: -12, dy: -16},
      {dx: 0, dy: 4},
      {dx: 14, dy: -12},
      {dx: 28, dy: 8},
    ];
    const newStars = offsets.map((off, idx) => ({
      id: batchId * 10 + idx,
      sx: baseSx + off.dx,
      sy: baseSy + off.dy,
      tx,
      ty,
      delayMs: idx * 45,
      launched: false,
    }));
    const starIds = new Set(newStars.map((s) => s.id));
    setFlyingStars((prev) => [...prev, ...newStars]);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setFlyingStars((prev) =>
          prev.map((s) => (starIds.has(s.id) ? {...s, launched: true} : s)),
        );
      });
    });

    // When stars land in the Header Score pill: play coin chime + scale-pop + gold glow
    window.setTimeout(() => {
      gameAudio.playCoinCollect();
      setScorePillPulse('gain');
      window.setTimeout(() => {
        setScorePillPulse((cur) => (cur === 'gain' ? 'none' : cur));
      }, 360);
    }, 500);

    window.setTimeout(() => {
      setFlyingStars((prev) => prev.filter((s) => !starIds.has(s.id)));
    }, 860);
  }, [spawnFloatingWorldText]);

  const applyInstantKpiBoost = useCallback(
    (delta: KpiDelta, pointsAwarded: number, useAccuracyLabel = false) => {
      const cushion = assistOnRef.current ? getConfig('assistKpiCushion') : 0;
      const adjusted: KpiDelta = {
        happiness: delta.happiness < 0 ? Math.min(0, delta.happiness + cushion) : delta.happiness,
        budget: delta.budget < 0 ? Math.min(0, delta.budget + cushion) : delta.budget,
        trust: delta.trust < 0 ? Math.min(0, delta.trust + cushion) : delta.trust,
      };
      const prevK = kpisRef.current;
      const nextK: KpiState = {
        happiness: clamp(prevK.happiness + adjusted.happiness, 0, 100),
        budget: clamp(prevK.budget + adjusted.budget, 0, 100),
        trust: clamp(prevK.trust + adjusted.trust, 0, 100),
      };
      setKpis(nextK);
      kpisRef.current = nextK;
      pushKpiDeltas(adjusted);
      spawnFloatingKpiTexts(adjusted, undefined, undefined, useAccuracyLabel);
      if (pointsAwarded !== 0) {
        setGameState((prev) => ({
          ...prev,
          score: Math.max(0, prev.score + pointsAwarded),
        }));
        pushScoreDelta(pointsAwarded);
      }
      if (nextK.happiness <= 0 || nextK.budget <= 0 || nextK.trust <= 0) {
        let reason = 'Employee Happiness dropped to 0%.';
        if (nextK.budget <= 0) reason = 'Budget & Accuracy dropped to 0%.';
        else if (nextK.trust <= 0) reason = 'Management Trust dropped to 0%.';
        if (difficultyRef.current === 'hard') {
          handleHardModeLifeLost(reason);
        } else {
          setFiredReason(reason);
          setIsOutOfLivesGameOver(false);
          setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
        }
      }
      return nextK;
    },
    [handleHardModeLifeLost, pushKpiDeltas, spawnFloatingKpiTexts],
  );

  const showTimedBanner = useCallback((msg: string) => {
    setWaveBannerText(msg);
    window.setTimeout(() => {
      setWaveBannerText((cur) => (cur === msg ? null : cur));
    }, 4500);
  }, []);

  const showClearOutcomeToast = useCallback(
    (variant: 'on_time' | 'overdue' | 'mistake') => {
      if (clearOutcomeToastTimerRef.current) {
        window.clearTimeout(clearOutcomeToastTimerRef.current);
      }
      const next: ClearOutcomeToast = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        variant,
        text:
          variant === 'on_time'
            ? '✓ On-Time Clear (Full Reward)'
            : variant === 'mistake'
              ? '✓ Mini-Game Cleared (0 Reward — Mistake Made)'
              : '✓ Pending Cleared (No Reward)',
      };
      setClearOutcomeToast(next);
      clearOutcomeToastTimerRef.current = window.setTimeout(() => {
        setClearOutcomeToast((cur) => (cur?.id === next.id ? null : cur));
        clearOutcomeToastTimerRef.current = null;
      }, 3000);
    },
    [],
  );

  const getStationMistakeLockKey = useCallback(
    (station: TactileStationPayload): string => {
      if (
        station.kind === 'ats_screen' ||
        station.kind === 'interview_card'
      ) {
        return `${station.taskId}:${station.kind}`;
      }
      if (station.kind === 'it_kit_badge') {
        const matched = levelTasksRef.current.find(
          (tk) => tk.id === station.taskId,
        );
        if (matched?.kind === 'hiring_pipeline') {
          return `${station.taskId}:${station.kind}`;
        }
      }
      return station.taskId;
    },
    [],
  );

  const getIncidentMistakeLockKey = useCallback(
    (payload: LiveIncidentModalPayload): string => {
      if (payload.type === 'facility_repair') return payload.alert.id;
      if (
        payload.type === 'manager_workforce' ||
        payload.type === 'manager_coaching'
      ) {
        return payload.escalation.id;
      }
      return payload.complaint.id;
    },
    [],
  );

  const markPopupMistakeLocked = useCallback((lockKey: string) => {
    if (!lockKey) return;
    if (miniGameMistakeMapRef.current[lockKey]) return;
    const next = {...miniGameMistakeMapRef.current, [lockKey]: true};
    miniGameMistakeMapRef.current = next;
    setMiniGameMistakeMap(next);
  }, []);

  /**
   * HARD MODE ONLY — Rule 3: Triple -10% Timeout Penalty on Popup Mini-Game Modals.
   * Immediately deducts exact -10% Budget, -10% Happiness, -10% Trust, spawns floating red -10%
   * feedback + alert SFX, permanently locks 0-reward on the popup task, and checks Hard Mode 3-Lives!
   */
  const handleHardModePopupTimeout = useCallback(
    (lockKey: string) => {
      if (difficultyRef.current !== 'hard') return;
      markPopupMistakeLocked(lockKey);

      const penalty: KpiDelta = {happiness: -10, budget: -10, trust: -10};
      const prevK = kpisRef.current;
      const nextK: KpiState = {
        happiness: clamp(prevK.happiness - 10, 0, 100),
        budget: clamp(prevK.budget - 10, 0, 100),
        trust: clamp(prevK.trust - 10, 0, 100),
      };
      kpisRef.current = nextK;
      setKpis(nextK);

      gameAudio.playErrorBuzz();
      gameAudio.playTone({
        type: 'sawtooth',
        freq: 220,
        freqTo: 130,
        dur: 0.28,
        gain: 0.1,
      });
      shakeTimerRef.current = 0.48;
      pushKpiDeltas(penalty);
      spawnFloatingKpiTexts(penalty);
      setGameState((prev) => ({
        ...prev,
        score: Math.max(0, prev.score - 1000),
      }));
      pushScoreDelta(-1000);
      const p = playerSimRef.current;
      spawnFloatingWorldText(
        '⏰ TIME UP! -10% All KPIs • -1,000 pts!',
        '#ef4444',
        p.x,
        p.y - getConfig('assetPlayerHeight') - 76,
      );

      if (nextK.happiness <= 0 || nextK.budget <= 0 || nextK.trust <= 0) {
        let reason =
          'Popup Mini-Game Timeout (-10% All KPIs): Employee Happiness dropped to 0%.';
        if (nextK.budget <= 0) {
          reason =
            'Popup Mini-Game Timeout (-10% All KPIs): Budget & Accuracy dropped to 0%.';
        } else if (nextK.trust <= 0) {
          reason =
            'Popup Mini-Game Timeout (-10% All KPIs): Management Trust dropped to 0%.';
        }
        handleHardModeLifeLost(reason);
      }
    },
    [
      handleHardModeLifeLost,
      markPopupMistakeLocked,
      pushKpiDeltas,
      spawnFloatingKpiTexts,
      spawnFloatingWorldText,
    ],
  );

  useEffect(() => {
    return () => {
      if (clearOutcomeToastTimerRef.current) {
        window.clearTimeout(clearOutcomeToastTimerRef.current);
      }
    };
  }, []);

  const computeLevelOnTimeStats = useCallback(() => {
    const levelNum = gameStateRef.current.level;
    const allTasks = getTasksForLevel(levelNum, careerModeRef.current);
    const rt = taskRuntimeRef.current;
    let tasksOnTime = 0;
    let tasksOverdue = 0;
    for (const t of allTasks) {
      const status =
        rt.taskAttemptStatus[t.id] ??
        (rt.completedIds.includes(t.id) ? 'cleared_on_time' : 'first_attempt');
      if (status === 'cleared_on_time') tasksOnTime += 1;
      else if (status === 'cleared_overdue' || status === 'pending_overdue') {
        tasksOverdue += 1;
      }
    }
    const ch = challengeRef.current;
    const challengeClearedOnFirstAttempt =
      clearedChallengeLevelsRef.current.has(levelNum) &&
      ch.challengeAttemptStatus === 'cleared_on_time';
    const challengeWasOverdue =
      ch.challengeAttemptStatus === 'cleared_overdue' ||
      ch.challengeAttemptStatus === 'pending_overdue';
    return {
      tasksOnTime,
      tasksOverdue,
      totalLevelTasks: allTasks.length,
      challengeClearedOnFirstAttempt,
      challengeWasOverdue,
    };
  }, []);

  const markTaskOverdue = useCallback(
    (taskId: string, penaltyMetric: 'trust' | 'happiness' = 'trust') => {
      if (!taskId || taskId === 'kpi_recovery') return;
      const rt = taskRuntimeRef.current;
      const currentStatus = rt.taskAttemptStatus[taskId] ?? 'first_attempt';
      if (
        currentStatus === 'cleared_on_time' ||
        currentStatus === 'cleared_overdue'
      ) {
        return;
      }
      const p = playerSimRef.current;
      const isHard = difficultyRef.current === 'hard';
      if (currentStatus === 'first_attempt') {
        const nextRt: TaskRuntimeState = {
          ...rt,
          taskAttemptStatus: {
            ...rt.taskAttemptStatus,
            [taskId]: 'pending_overdue',
          },
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);

        gameAudio.playErrorBuzz();
        shakeTimerRef.current = isHard ? 0.35 : 0.25;

        let penalty: KpiDelta;
        let labelText: string;
        if (isHard) {
          const levelTasks = getTasksForLevel(
            gameStateRef.current.level,
            careerModeRef.current,
          );
          const matchedTask = levelTasks.find((tk) => tk.id === taskId);
          const cat = getTaskPenaltyCategory(matchedTask);
          penalty = getHardModeOverduePenalty(cat);
          labelText = `${formatPenaltySummary(penalty)} • ⚠ PENDING (OVERDUE)`;
        } else {
          penalty =
            penaltyMetric === 'happiness'
              ? {happiness: -6, budget: 0, trust: 0}
              : {happiness: 0, budget: 0, trust: -6};
          labelText =
            penaltyMetric === 'happiness'
              ? '-6% Happy • ⚠ PENDING (OVERDUE)'
              : '-6% Trust • ⚠ PENDING (OVERDUE)';
        }
        applyInstantKpiBoost(penalty, 0);
        spawnFloatingWorldText(
          labelText,
          '#fb7185',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
      } else {
        // Gentle reminder on subsequent misses (no double penalty!)
        gameAudio.playErrorBuzz();
        spawnFloatingWorldText(
          '⚠ Still PENDING (OVERDUE) — Retry to Clear',
          '#fbbf24',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
      }
    },
    [applyInstantKpiBoost, spawnFloatingWorldText],
  );

  const handleHardModeCriticalMistake = useCallback(
    (metric: 'happiness' | 'budget' | 'trust', reason: string) => {
      if (difficultyRef.current !== 'hard') return;
      const p = playerSimRef.current;
      const cat =
        metric === 'happiness'
          ? 'facility'
          : metric === 'budget'
            ? 'budget'
            : 'trust';
      const penalty = getHardModeMajorFailurePenalty(cat);
      shakeTimerRef.current = 0.4;
      applyInstantKpiBoost(penalty, 0);
      spawnFloatingWorldText(
        `-20% ${metric === 'happiness' ? 'Happy' : metric === 'budget' ? 'Budget' : 'Trust'}! (${reason})`,
        '#ef4444',
        p.x,
        p.y - getConfig('assetPlayerHeight') - 52,
      );
    },
    [applyInstantKpiBoost, spawnFloatingWorldText],
  );

  const handleRetryTaskTimer = useCallback((taskId: string) => {
    const levelNum = gameStateRef.current.level;
    const mode = careerModeRef.current;
    const task = getTasksForLevel(levelNum, mode).find((t) => t.id === taskId);
    if (!task) return;
    gameAudio.playConfirmSelect();
    const dur = Math.round(
      getHardModeTaskDurationSec(task) * (assistOnRef.current ? 1.25 : 1),
    );
    const nextTimers: Record<string, TaskCountdownEntry> = {
      ...taskTimersRef.current,
      [taskId]: {left: dur, max: dur, expired: false},
    };
    taskTimersRef.current = nextTimers;
    setTaskTimers(nextTimers);
  }, []);

  // --- SYSTEM B: CHALLENGE SUCCESS, FAILURE & OVERDUE CLEAR-ONLY RETRY ENGINE ---
  const triggerChallengeSuccess = useCallback(
    (levelNum: number) => {
      const ch = challengeRef.current;
      if (ch.status !== 'active' || ch.level !== levelNum) return;
      const wasOverdue = ch.challengeAttemptStatus === 'pending_overdue';
      const nextAttemptStatus: AttemptStatus = wasOverdue
        ? 'cleared_overdue'
        : 'cleared_on_time';
      const nextCh: ChallengeRuntimeState = {
        ...ch,
        status: 'cleared',
        challengeAttemptStatus: nextAttemptStatus,
      };
      challengeRef.current = nextCh;
      setChallengeState(nextCh);

      const p = playerSimRef.current;
      if (wasOverdue) {
        // Zero rewards on retry — Clear Only! (No +8% KPI boost, no +200 pts, no +3% Appraisal Bonus)
        gameAudio.playConfirmSelect();
        spawnFloatingWorldText(
          '✓ Pending Challenge Cleared (No Reward)',
          '#cbd5e1',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
        showClearOutcomeToast('overdue');
        return;
      }

      if (!clearedChallengeLevelsRef.current.has(levelNum)) {
        clearedChallengeLevelsRef.current.add(levelNum);
        setChallengesClearedCount(clearedChallengeLevelsRef.current.size);
      }

      gameAudio.playLevelUpStinger();
      gameAudio.playCoinPickup();
      spawnConfetti(48);
      applyInstantKpiBoost({happiness: 8, budget: 8, trust: 8}, 200);
      spawnFloatingWorldText(
        '★ Challenge Cleared! +8% All KPIs ★',
        '#fde047',
        p.x,
        p.y - getConfig('assetPlayerHeight') - 46,
      );
      showClearOutcomeToast('on_time');
      showTimedBanner(`Challenge Cleared! +8% Metric Bonus Awarded!`);
    },
    [
      applyInstantKpiBoost,
      showClearOutcomeToast,
      showTimedBanner,
      spawnConfetti,
      spawnFloatingWorldText,
    ],
  );

  const triggerChallengeFailure = useCallback(
    (reason: string, expiredTaskId?: string) => {
      const ch = challengeRef.current;
      if (ch.status !== 'active') return;
      const wasFirstAttempt = ch.challengeAttemptStatus === 'first_attempt';
      const nextCh: ChallengeRuntimeState = {
        ...ch,
        status: 'failed',
        challengeAttemptStatus: 'pending_overdue',
        failReason: reason,
      };
      challengeRef.current = nextCh;
      setChallengeState(nextCh);

      // If a specific walk-in task patience expired (e.g. Lv.2), mark that task pending_overdue without double-penalizing!
      if (expiredTaskId) {
        const rt = taskRuntimeRef.current;
        const curTaskSt = rt.taskAttemptStatus[expiredTaskId] ?? 'first_attempt';
        if (curTaskSt === 'first_attempt') {
          const nextRt: TaskRuntimeState = {
            ...rt,
            taskAttemptStatus: {
              ...rt.taskAttemptStatus,
              [expiredTaskId]: 'pending_overdue',
            },
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
        }
      }

      const p = playerSimRef.current;
      const def = getLevelChallenge(ch.level);
      const isHard = difficultyRef.current === 'hard';
      const usesHappyPenalty =
        def.kind === 'double_walkin' || def.kind === 'walkout_crisis';
      const usesBudgetPenalty = def.kind === 'budget_floor';

      if (wasFirstAttempt) {
        gameAudio.playErrorBuzz();
        shakeTimerRef.current = isHard ? 0.45 : 0.25;
        if (isHard) {
          const majorDelta: KpiDelta = usesHappyPenalty
            ? {happiness: -20, budget: 0, trust: 0}
            : usesBudgetPenalty
              ? {happiness: 0, budget: -20, trust: 0}
              : {happiness: 0, budget: 0, trust: -20};
          applyInstantKpiBoost(majorDelta, 0);
          spawnFloatingWorldText(
            `${formatPenaltySummary(majorDelta)}! • ⚠ Challenge Failed`,
            '#ef4444',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 48,
          );
        } else {
          applyInstantKpiBoost(
            usesHappyPenalty
              ? {happiness: -6, budget: 0, trust: 0}
              : {happiness: 0, budget: 0, trust: -6},
            0,
          );
          spawnFloatingWorldText(
            usesHappyPenalty
              ? '-6% Happy • ⚠ Challenge PENDING (OVERDUE)'
              : '-6% Trust • ⚠ Challenge PENDING (OVERDUE)',
            '#fb7185',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
        }
      } else {
        // Gentle reminder on subsequent misses (no repeat penalty!)
        gameAudio.playErrorBuzz();
        spawnFloatingWorldText(
          '⚠ Challenge Still PENDING (OVERDUE) — Retry to Clear',
          '#fbbf24',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
      }
    },
    [applyInstantKpiBoost, spawnFloatingWorldText],
  );

  const handleRetryChallenge = useCallback(() => {
    const levelNum = gameStateRef.current.level;
    const def = getLevelChallenge(levelNum);
    const curK = kpisRef.current;

    // Zero free KPI boosts on retry! If threshold challenge is currently below floor, guide player to recover KPI first.
    if (def.kind === 'budget_floor' && curK.budget < (def.floorPct ?? 55)) {
      gameAudio.playErrorBuzz();
      showTimedBanner(
        `Raise Budget >= ${def.floorPct ?? 55}% via tasks first, then retry Pending Challenge!`,
      );
      return;
    }
    if (
      def.kind === 'triple_floor' &&
      Math.min(curK.happiness, curK.budget, curK.trust) < (def.floorPct ?? 65)
    ) {
      gameAudio.playErrorBuzz();
      showTimedBanner(
        `Raise all 3 KPIs >= ${def.floorPct ?? 65}% via tasks/coffee first, then retry Pending Challenge!`,
      );
      return;
    }

    gameAudio.playConfirmSelect();

    const fresh = createInitialChallengeState(levelNum, assistOnRef.current);
    // Permanently keep challenge marked as pending_overdue so retry is Clear-Only (0 Reward)!
    fresh.challengeAttemptStatus = 'pending_overdue';
    const prev = challengeRef.current;
    fresh.lv4DeskFilled = prev.lv4DeskFilled;
    fresh.lv4EscalationDone = prev.lv4EscalationDone;
    fresh.lv6ItHires = prev.lv6ItHires;
    fresh.lv8EscalationsDone = prev.lv8EscalationsDone;
    fresh.lv8MoraleBoostDone = prev.lv8MoraleBoostDone;

    challengeRef.current = fresh;
    setChallengeState(fresh);
    lastAlertSecRef.current = 999;
    walkoutDrainAccumRef.current = 0;
    showTimedBanner(
      `Retrying ⚠ PENDING ${def.icon} ${def.name} (0 Reward — Clear Only)`,
    );
  }, [showTimedBanner]);

  const markTaskCompleted = useCallback(
    (
      task: PracticalTaskDef,
      pointsAwarded = getConfig('taskBasePoints'),
      toastMsg?: string,
      miniGameMistakeZeroReward = false,
    ) => {
      const prevRt = taskRuntimeRef.current;
      if (prevRt.completedIds.includes(task.id)) return;

      const wasOverdue =
        (prevRt.taskAttemptStatus[task.id] ?? 'first_attempt') ===
        'pending_overdue';
      const zeroRewardByMistake =
        difficultyRef.current === 'hard' && miniGameMistakeZeroReward;
      const nextAttemptStatus: AttemptStatus = wasOverdue
        ? 'cleared_overdue'
        : 'cleared_on_time';

      const nextCompleted = [...prevRt.completedIds, task.id];
      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;

      // Immediately release completed task's character(s) into the recent-5 FIFO cooldown queue!
      characterRegistryRef.current.releaseSlotsByPrefix(`task:${task.id}:`);

      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);

      // Wave 1 -> Wave 2 transition (Standard Mode)
      let nextWave: 1 | 2 = prevRt.wave;
      let justUnlockedWave2 = false;
      if (mode === 'standard' && prevRt.wave === 1) {
        const wave1Tasks = allTasks.filter((t) => t.wave === 1);
        if (wave1Tasks.every((t) => nextCompleted.includes(t.id))) {
          nextWave = 2;
          justUnlockedWave2 = true;
        }
      }

      // Check if Final Mandate just unlocked!
      const regularTasks = allTasks.filter(
        (t) =>
          !(t.kind === 'hiring_pipeline' && t.isFinalHandover) &&
          !(t.kind === 'station_task' && t.isFinalChroSeal),
      );
      const prevAllRegDone = regularTasks.every((t) =>
        prevRt.completedIds.includes(t.id),
      );
      const nowAllRegDone = regularTasks.every((t) =>
        nextCompleted.includes(t.id),
      );

      const nextRt: TaskRuntimeState = {
        ...prevRt,
        wave: nextWave,
        completedIds: nextCompleted,
        taskAttemptStatus: {
          ...prevRt.taskAttemptStatus,
          [task.id]: nextAttemptStatus,
        },
      };
      taskRuntimeRef.current = nextRt;
      setTaskRuntime(nextRt);

      // If Wave 2 just unlocked, allocate brand-new unique, non-cooldown characters for Wave 2!
      if (justUnlockedWave2) {
        syncLevelTasksWithRegistry(levelNum, mode, nextRt);
      }

      // Update Hard Mode active wave task timers (prune completed, initialize newly unlocked Wave 2 / Final tasks)
      const syncedTimers = buildActiveWaveTaskTimers(
        levelNum,
        mode,
        nextRt,
        taskTimersRef.current,
        false,
      );
      taskTimersRef.current = syncedTimers;
      setTaskTimers(syncedTimers);

      const useAccLabel =
        task.kind === 'exit_offboarding' ||
        task.kind === 'sop_audit' ||
        (task.kind === 'station_task' &&
          task.stationKind === 'ld_course_assigner');

      // Enforce 1st-Attempt Reward Rule: Zero points & zero positive KPI gains on overdue retries OR Hard Mode popup mistakes!
      const effectiveDelta: KpiDelta =
        zeroRewardByMistake || wasOverdue
          ? {
              happiness: Math.min(0, task.rewardDelta.happiness),
              budget: Math.min(0, task.rewardDelta.budget),
              trust: Math.min(0, task.rewardDelta.trust),
            }
          : task.rewardDelta;
      // Official 10x Points Criteria:
      // - Overdue Task Retry OR Wrong Popup Attempt: 0 pts
      // - Popup Mini-Game (1st-try perfect, within timer): +1,500 (Easy) / +2,500 (Hard)
      // - Normal Floor Task (completed on time): +1,000 (Easy) / +1,500 (Hard)
      const isHardMode = difficultyRef.current === 'hard';
      const isPopupMiniGameTask =
        task.kind === 'station_task' ||
        task.kind === 'exit_offboarding' ||
        task.kind === 'sop_audit';
      const base10xPoints = isPopupMiniGameTask
        ? isHardMode
          ? 2500
          : 1500
        : isHardMode
          ? 1500
          : 1000;
      const effectivePoints =
        zeroRewardByMistake || wasOverdue ? 0 : base10xPoints;

      let latestKpis = applyInstantKpiBoost(
        effectiveDelta,
        effectivePoints,
        useAccLabel,
      );
      setEscalationsSolved((c) => c + 1);
      showClearOutcomeToast(
        zeroRewardByMistake ? 'mistake' : wasOverdue ? 'overdue' : 'on_time',
      );

      // --- SYSTEM B: CHECK SPECIAL LEVEL CHALLENGE PROGRESS ---
      const ch = challengeRef.current;
      if (ch.status === 'active' && ch.level === levelNum) {
        const nextCh = {...ch};
        let shouldClear = false;

        if (levelNum === 1) {
          const badgeDone = nextCompleted.some((id) => id.includes('_badge'));
          const kitDone = nextCompleted.some((id) => id.includes('_kit'));
          if (badgeDone && kitDone) shouldClear = true;
        } else if (levelNum === 2) {
          if (
            nextCompleted.includes('l2_juggle_1') &&
            nextCompleted.includes('l2_juggle_2')
          ) {
            shouldClear = true;
          }
        } else if (levelNum === 3) {
          if (task.challengeTag === 'lv3_payroll') shouldClear = true;
        } else if (levelNum === 4) {
          if (task.kind === 'hiring_pipeline' && !task.isReplacement) {
            nextCh.lv4DeskFilled = true;
          }
          if (
            task.challengeTag === 'lv4_esc' ||
            (task.kind !== 'hiring_pipeline' &&
              !(task.kind === 'station_task' && task.isFinalChroSeal))
          ) {
            nextCh.lv4EscalationDone = true;
          }
          if (nextCh.lv4DeskFilled && nextCh.lv4EscalationDone) {
            shouldClear = true;
          }
        } else if (levelNum === 5) {
          if (nowAllRegDone && latestKpis.budget >= 55) shouldClear = true;
        } else if (levelNum === 6) {
          if (
            task.kind === 'hiring_pipeline' &&
            task.targetDept === 'it' &&
            !task.isReplacement
          ) {
            nextCh.lv6ItHires += 1;
          }
          if (nextCh.lv6ItHires >= 2) shouldClear = true;
        } else if (levelNum === 7) {
          if (task.challengeTag === 'lv7_posh') shouldClear = true;
        } else if (levelNum === 8) {
          if (
            task.challengeTag === 'lv8_morale_esc' ||
            (task.kind === 'station_task' &&
              (task.stationKind === 'mediation_slider' ||
                task.stationKind === 'retention_builder'))
          ) {
            nextCh.lv8EscalationsDone += 1;
            nextCh.lv8MoraleBoostDone = true;
          } else if (
            task.kind !== 'hiring_pipeline' ||
            !task.isReplacement
          ) {
            nextCh.lv8EscalationsDone += 1;
          }
          if (nextCh.lv8EscalationsDone >= 2 && nextCh.lv8MoraleBoostDone) {
            shouldClear = true;
          }
        } else if (levelNum === 9) {
          if (
            nowAllRegDone &&
            latestKpis.happiness >= 65 &&
            latestKpis.budget >= 65 &&
            latestKpis.trust >= 65
          ) {
            shouldClear = true;
          }
        } else if (levelNum === 10) {
          if (
            nextCompleted.includes('l10_vp_retention') &&
            nextCompleted.includes('l10_urgent_exec') &&
            nextCompleted.includes('l10_final_chro_seal')
          ) {
            shouldClear = true;
          }
        }

        challengeRef.current = nextCh;
        setChallengeState(nextCh);
        if (shouldClear) {
          triggerChallengeSuccess(levelNum);
          latestKpis = kpisRef.current;
        }
      }

      if (zeroRewardByMistake) {
        const p = playerSimRef.current;
        spawnFloatingWorldText(
          '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
          '#fbbf24',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 34,
        );
      } else if (wasOverdue) {
        const p = playerSimRef.current;
        spawnFloatingWorldText(
          '✓ Pending Cleared (+0 pts • No Reward)',
          '#cbd5e1',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 34,
        );
      } else if (toastMsg) {
        const p = playerSimRef.current;
        spawnFloatingWorldText(
          toastMsg,
          '#fde047',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 34,
        );
      }

      if (justUnlockedWave2) {
        gameAudio.playPowerupChime();
        showTimedBanner('Wave 2 Active — New Department Tasks Unlocked!');
      } else if (!prevAllRegDone && nowAllRegDone) {
        gameAudio.playPowerupChime();
        if (levelNum < TOTAL_LEVELS) {
          showTimedBanner(
            'Final Mandate Unlocked: Hire & Seat Your Replacement at Your Desk!',
          );
        } else {
          showTimedBanner(
            'Final Mandate Unlocked: Stamp the CHRO Policy Seal in Executive Boardroom!',
          );
        }
      }

      // Level 10 Final CHRO Policy Seal Completion -> Open Final CHRO Executive Appraisal Letter!
      if (
        levelNum === TOTAL_LEVELS &&
        task.kind === 'station_task' &&
        task.isFinalChroSeal
      ) {
        const thr = getConfig('promotionKpiThreshold');
        if (
          latestKpis.happiness > thr &&
          latestKpis.budget > thr &&
          latestKpis.trust > thr
        ) {
          const isHardMode = difficultyRef.current === 'hard';
          const onTimeStats = computeLevelOnTimeStats();
          const previewPkg = calculateAppraisalPackage({
            currentLevel: TOTAL_LEVELS,
            prevCtc: annualCtcRef.current,
            happiness: latestKpis.happiness,
            budget: latestKpis.budget,
            trust: latestKpis.trust,
            challengeClearedOnFirstAttempt:
              onTimeStats.challengeClearedOnFirstAttempt,
            challengeWasOverdue: onTimeStats.challengeWasOverdue,
            tasksOnTime: onTimeStats.tasksOnTime,
            tasksOverdue: onTimeStats.tasksOverdue,
            totalLevelTasks: onTimeStats.totalLevelTasks,
            replacementName: 'Board of Directors',
            bonusPoints: 0,
            isFinalChroBonus: true,
            difficultyMode: difficultyRef.current,
            currentLives: livesRef.current,
          });
          const promoPts = isHardMode ? 5000 : 3000;
          const zeroOverduePts =
            onTimeStats.tasksOverdue === 0 ? (isHardMode ? 3000 : 1500) : 0;
          const starPerfPts =
            previewPkg.rating === 'Star Performer'
              ? isHardMode
                ? 4000
                : 2000
              : 0;
          const chroVictoryPts = isHardMode ? 20000 : 10000;
          const finalBonusPts =
            promoPts + zeroOverduePts + starPerfPts + chroVictoryPts;
          const pkg = {...previewPkg, bonusPoints: finalBonusPts};
          setPolicyTipOpen(false);
          setIsBuildingMapOpen(false);
          setIsChecklistOpen(false);
          setPendingAppraisal(pkg);
          return;
        }
      }

      rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
    },
    [
      applyInstantKpiBoost,
      buildActiveWaveTaskTimers,
      computeLevelOnTimeStats,
      rebuildRoomNpcs,
      showClearOutcomeToast,
      showTimedBanner,
      spawnFloatingWorldText,
      syncLevelTasksWithRegistry,
      triggerChallengeSuccess,
    ],
  );

  // --- STEP 1: OPEN OFFICIAL PROMOTION & APPRAISAL LETTER (DEFERRED LEVEL-UP!) ---
  const openPromotionAppraisalLetter = useCallback(() => {
    const levelNum = gameStateRef.current.level;
    const curK = kpisRef.current;
    const thr = getConfig('promotionKpiThreshold');
    if (
      curK.happiness <= thr ||
      curK.budget <= thr ||
      curK.trust <= thr
    ) {
      gameAudio.playErrorBuzz();
      showTimedBanner(
        `All KPIs must exceed ${thr}%! Grab Coffee (+5%) or run a quick HR tune-up.`,
      );
      return;
    }

    const isHardMode = difficultyRef.current === 'hard';
    const isFinalChroBonus = levelNum >= TOTAL_LEVELS;
    const onTimeStats = computeLevelOnTimeStats();
    const previewPkg = calculateAppraisalPackage({
      currentLevel: levelNum,
      prevCtc: annualCtcRef.current,
      happiness: curK.happiness,
      budget: curK.budget,
      trust: curK.trust,
      challengeClearedOnFirstAttempt:
        onTimeStats.challengeClearedOnFirstAttempt,
      challengeWasOverdue: onTimeStats.challengeWasOverdue,
      tasksOnTime: onTimeStats.tasksOnTime,
      tasksOverdue: onTimeStats.tasksOverdue,
      totalLevelTasks: onTimeStats.totalLevelTasks,
      replacementName: lastReplacementName || 'Your Successor',
      bonusPoints: 0,
      isFinalChroBonus,
      difficultyMode: difficultyRef.current,
      currentLives: livesRef.current,
    });
    const promoPts = isHardMode ? 5000 : 3000;
    const zeroOverduePts =
      onTimeStats.tasksOverdue === 0 ? (isHardMode ? 3000 : 1500) : 0;
    const starPerfPts =
      previewPkg.rating === 'Star Performer' ? (isHardMode ? 4000 : 2000) : 0;
    const chroVictoryPts = isFinalChroBonus ? (isHardMode ? 20000 : 10000) : 0;
    const promoBonus =
      promoPts + zeroOverduePts + starPerfPts + chroVictoryPts;
    const pkg = {...previewPkg, bonusPoints: promoBonus};

    gameAudio.playConfirmSelect();
    setPolicyTipOpen(false);
    setIsBuildingMapOpen(false);
    setIsChecklistOpen(false);
    setPendingAppraisal(pkg);
  }, [computeLevelOnTimeStats, lastReplacementName, showTimedBanner]);

  // --- STEP 2: SIGN & ACCEPT APPRAISAL LETTER (EXECUTES LEVEL-UP, CTC, OUTFIT & WORKSPACE!) ---
  const handleAcceptAppraisalLetter = useCallback(() => {
    const pkg = pendingAppraisal;
    if (!pkg) return;

    setPendingAppraisal(null);
    annualCtcRef.current = pkg.newCtc;
    setAnnualCtc(pkg.newCtc);
    setCareerTasksOnTime((c) => c + pkg.tasksOnTime);
    setCareerTasksTotal((c) => c + pkg.totalLevelTasks);
    if (pkg.bonusLifeEarned && difficultyRef.current === 'hard') {
      const nextLives = Math.min(5, livesRef.current + 1);
      livesRef.current = nextLives;
      setLives(nextLives);
    }
    spawnConfetti(135);
    zoomPulseRef.current = 1;

    if (pkg.isFinalChroBonus) {
      setFinalChroAppraisal(pkg);
      setGameState((prev) => ({
        ...prev,
        score: prev.score + pkg.bonusPoints,
        status: 'VICTORY',
      }));
      pushScoreDelta(pkg.bonusPoints);
      return;
    }

    const newlyUnlocked = RANK_BENEFITS[pkg.toLevel];
    if (newlyUnlocked) {
      setUnlockedBenefits((prev) =>
        prev.some((b) => b.level === newlyUnlocked.level)
          ? prev
          : [...prev, newlyUnlocked],
      );
    }

    levelStartCtcRef.current = pkg.newCtc;
    setGameState((prev) => ({
      ...prev,
      score: prev.score + pkg.bonusPoints,
      level: pkg.toLevel,
    }));
    pushScoreDelta(pkg.bonusPoints);

    // Preserve deskRoster permanently so your hired replacement & all hires stay seated forever!
    setupLevelFloor(pkg.toLevel, 'hr');

    const p = playerSimRef.current;
    spawnFloatingWorldText(
      `★ CTC: ${pkg.newCtc.toFixed(1)} LPA (+${pkg.totalHikePct}%) ★`,
      '#34d399',
      p.x,
      p.y - getConfig('assetPlayerHeight') - 46,
    );
    if (pkg.bonusLifeEarned && difficultyRef.current === 'hard') {
      spawnFloatingWorldText(
        '♥ +1 BONUS LIFE EARNED! ♥',
        '#fde047',
        p.x,
        p.y - getConfig('assetPlayerHeight') - 76,
        0.22,
      );
    }
    showTimedBanner(
      `Promoted to Lv.${pkg.toLevel} ${pkg.toRankTitle} • New CTC: ${pkg.newCtc.toFixed(1)} LPA!`,
    );

    if (pkg.wardrobeUpgradedTo) {
      spawnWardrobeSparkles(p.x, p.y - 54);
      spawnFloatingWorldText(
        '✨ Wardrobe Upgraded!',
        '#fde047',
        p.x,
        p.y - getConfig('assetPlayerHeight') - 18,
        0.18,
      );
      setWardrobeToastText(`✨ Wardrobe Upgraded! ${pkg.wardrobeUpgradedTo}`);
      window.setTimeout(() => {
        setWardrobeToastText(null);
      }, 4800);
    }
  }, [
    pendingAppraisal,
    setupLevelFloor,
    showTimedBanner,
    spawnConfetti,
    spawnFloatingWorldText,
    spawnWardrobeSparkles,
  ]);

  // --- STATION COMPLETION HANDLER ---
  const handleCompleteStation = useCallback(
    (result: TactileStationResult) => {
      if (!activeStation) return;
      const station = activeStation;
      setActiveStation(null);
      characterRegistryRef.current.releaseSlotsByPrefix('modal:');

      const lockKey = getStationMistakeLockKey(station);
      const hadHardMistake =
        difficultyRef.current === 'hard' &&
        Boolean(result.miniGameMistake || miniGameMistakeMapRef.current[lockKey]);

      // Special KPI recovery boost station
      if (station.taskId === 'kpi_recovery') {
        if (hadHardMistake) {
          showClearOutcomeToast('mistake');
          spawnFloatingWorldText(
            '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
            '#fbbf24',
            playerSimRef.current.x,
            playerSimRef.current.y - 120,
          );
          return;
        }
        applyInstantKpiBoost({happiness: 14, budget: 14, trust: 14}, 80);
        spawnFloatingWorldText(
          'KPI Boost Complete! +14% All',
          '#34d399',
          playerSimRef.current.x,
          playerSimRef.current.y - 120,
        );
        return;
      }

      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const task = allTasks.find((t) => t.id === station.taskId);
      if (!task) return;

      const rt = taskRuntimeRef.current;
      const p = playerSimRef.current;

      if (task.kind === 'hiring_pipeline') {
        const st = rt.hireStage[task.id] ?? 0;

        // Step 1/5 Complete: ATS Screening -> Candidate invited to Reception!
        if (st === 0 && station.kind === 'ats_screen') {
          const cand =
            result.shortlistedCandidate ??
            task.candidates.find((c) => c.matchesCriteria) ??
            task.candidates[0];
          task.candidates.forEach((c, idx) => {
            if (c.id !== cand.id) {
              characterRegistryRef.current.releaseSlot(
                `task:${task.id}:cand:${idx}`,
              );
            }
          });
          const nextRt: TaskRuntimeState = {
            ...rt,
            hireStage: {...rt.hireStage, [task.id]: 1},
            shortlistedByTask: {...rt.shortlistedByTask, [task.id]: cand},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
            spawnFloatingWorldText(
              `${cand.name} Invited (0 Reward — Mistake Made)`,
              '#fbbf24',
              p.x,
              p.y - 120,
            );
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 75}));
            spawnFloatingWorldText(
              `${cand.name} Invited to Reception!`,
              '#34d399',
              p.x,
              p.y - 120,
            );
          }
          rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
          return;
        }

        // Step 3/5 Complete: Interview Approved -> Next Stop IT Pickup Desk!
        if (st === 2 && station.kind === 'interview_card') {
          const nextRt: TaskRuntimeState = {
            ...rt,
            hireStage: {...rt.hireStage, [task.id]: 3},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          if (followingNpcRef.current) {
            followingNpcRef.current.speechBubbleText =
              'Woo! Lead me to IT Floor for my Kit & ID Badge!';
            followingNpcRef.current.speechBubbleTimer = 4.2;
          }
          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
            spawnFloatingWorldText(
              'Interview Cleared (0 Reward — Mistake Made)',
              '#fbbf24',
              p.x,
              p.y - 120,
            );
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 85}));
            spawnFloatingWorldText(
              'Hire Approved! Next: IT Floor',
              '#fde047',
              p.x,
              p.y - 120,
            );
          }
          return;
        }

        // Step 4/5 Complete: IT Kit + ID Badge Printed -> Next Stop VACANT / Old Desk!
        if (st === 3 && station.kind === 'it_kit_badge') {
          const nextRt: TaskRuntimeState = {
            ...rt,
            hireStage: {...rt.hireStage, [task.id]: 4},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          const destLabel = task.isReplacement
            ? 'Your Old Desk in HR Wing'
            : `a VACANT desk in ${ROOM_META[task.targetDept].shortName}`;
          if (followingNpcRef.current) {
            followingNpcRef.current.speechBubbleText = `Badge ready! Show me to ${destLabel}!`;
            followingNpcRef.current.speechBubbleTimer = 4.5;
          }
          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
            spawnFloatingWorldText(
              `Kit & Badge Cleared (0 Reward — Mistake Made)`,
              '#fbbf24',
              p.x,
              p.y - 120,
            );
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 95}));
            spawnFloatingWorldText(
              `Kit & Badge Ready! Seat at ${destLabel}`,
              '#38bdf8',
              p.x,
              p.y - 120,
            );
          }
          return;
        }
      }

      const isTaskOverdue =
        (rt.taskAttemptStatus[task.id] ?? 'first_attempt') ===
        'pending_overdue';
      const suppressReward = isTaskOverdue || hadHardMistake;

      if (result.celebrationConfetti && !suppressReward) {
        spawnConfetti(110);
      }
      if (result.bonusDelta && !suppressReward) {
        applyInstantKpiBoost(result.bonusDelta, 50);
      }

      // 3-Step Employee Exit & Offboarding Clearance (HR -> IT -> Finance -> Live Desk Vacate!)
      if (task.kind === 'exit_offboarding') {
        const st = rt.exitStage[task.id] ?? 0;
        const target =
          rt.exitTargets[task.id] ??
          selectExitTargetFromRoster(
            task.preferredDept,
            task.seed,
            deskRosterRef.current,
          );

        if (st === 0 && station.kind === 'exit_interview') {
          const nextRt: TaskRuntimeState = {
            ...rt,
            exitStage: {...rt.exitStage, [task.id]: 1},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          if (exitTimerRef.current?.taskId === task.id) {
            exitTimerRef.current = {...exitTimerRef.current, step: 2};
            setExitTimerState({...exitTimerRef.current});
          }
          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
          } else if (!isTaskOverdue) {
            setGameState((prev) => ({...prev, score: prev.score + 70}));
          }
          spawnFloatingWorldText(
            hadHardMistake
              ? 'Step 1 Cleared (0 Reward) → IT Desk'
              : 'Relieving Letter Stamped! Next: IT Pickup Desk →',
            hadHardMistake ? '#fbbf24' : '#34d399',
            p.x,
            p.y - 120,
          );
          rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
          return;
        }

        if (st === 1 && station.kind === 'exit_it_assets') {
          const nextRt: TaskRuntimeState = {
            ...rt,
            exitStage: {...rt.exitStage, [task.id]: 2},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          if (exitTimerRef.current?.taskId === task.id) {
            exitTimerRef.current = {...exitTimerRef.current, step: 3};
            setExitTimerState({...exitTimerRef.current});
          }
          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
          } else if (!isTaskOverdue) {
            setGameState((prev) => ({...prev, score: prev.score + 70}));
          }
          spawnFloatingWorldText(
            hadHardMistake
              ? 'Step 2 Cleared (0 Reward) → Finance Terminal'
              : 'IT Assets Returned! Final: Finance Payroll Terminal →',
            hadHardMistake ? '#fbbf24' : '#38bdf8',
            p.x,
            p.y - 120,
          );
          rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
          return;
        }

        if (st === 2 && station.kind === 'exit_finance_settlement') {
          exitTimerRef.current = null;
          setExitTimerState(null);
          lastExitTickSecRef.current = 999;

          // Real World-State Update: Vacate that specific employee's desk in live deskRoster!
          let vacatedDeptName = ROOM_META[task.preferredDept].shortName;
          if (target) {
            vacatedDeptName = ROOM_META[target.department].shortName;
            if (deskRosterRef.current[target.deskId]) {
              const nextRoster = {...deskRosterRef.current};
              delete nextRoster[target.deskId];
              deskRosterRef.current = nextRoster;
              setDeskRoster(nextRoster);
            }
          }
          if (suppressReward) {
            gameAudio.playConfirmSelect();
          } else {
            gameAudio.playPowerupChime();
            gameAudio.playCoinPickup();
          }
          markTaskCompleted(
            task,
            Math.round(220 * result.accuracyScore),
            `${vacatedDeptName} Desk Now VACANT!`,
            hadHardMistake,
          );
          showTimedBanner(
            hadHardMistake
              ? `Offboarding Cleared (0 Reward — Mistake Made) — ${vacatedDeptName} Desk Now VACANT`
              : isTaskOverdue
                ? `Pending Offboarding Cleared (No Reward) — ${vacatedDeptName} Desk Now VACANT`
                : `Offboarding Complete — ${vacatedDeptName} Desk Now VACANT!`,
          );
          return;
        }
      }

      if (result.bannerToast && !suppressReward) {
        showTimedBanner(result.bannerToast);
      }

      // Direct Tactile Station Task Completion (Including Timed HR Mini-Games!)
      if (task.kind === 'station_task') {
        const pts = Math.round(160 * result.accuracyScore);
        markTaskCompleted(
          task,
          pts,
          result.customFloatingText ?? `${task.badgeText} Complete! ✓`,
          hadHardMistake,
        );
        return;
      }

      // Multi-Room Visit Final Station Completion (e.g. Lv.6 2-Floor Grievance Mediation Resolution!)
      if (task.kind === 'multi_room_visit') {
        const pts = Math.round(210 * result.accuracyScore);
        markTaskCompleted(
          task,
          pts,
          `${task.shortLabel} Resolved! ★`,
          hadHardMistake,
        );
        return;
      }

      // Item Delivery Final Station / Checklist Completion (e.g. Team Celebration Setup or Workshop Setup!)
      if (task.kind === 'item_delivery') {
        const pts = Math.round(190 * result.accuracyScore);
        markTaskCompleted(
          task,
          pts,
          result.customFloatingText ?? task.deliverToast,
          hadHardMistake,
        );
      }
    },
    [
      activeStation,
      applyInstantKpiBoost,
      getStationMistakeLockKey,
      markTaskCompleted,
      rebuildRoomNpcs,
      showClearOutcomeToast,
      showTimedBanner,
      spawnConfetti,
      spawnFloatingWorldText,
    ],
  );

  // --- INTERACTION HANDLERS (DESKS, NPCS, PROPS, STATIONS) ---
  const openStationForTask = useCallback(
    (
      task: PracticalTaskDef,
      kindOverride?: TactileStationPayload['kind'],
      candOverride?: CandidateProfile,
    ) => {
      playerSimRef.current.walkTarget = null;
      playerSimRef.current.vx = 0;
      playerSimRef.current.vy = 0;
      setPolicyTipOpen(false);
      setActiveDeskTooltip(null);
      gameAudio.playConfirmSelect();

      // In Hard Mode, if opening a station for an expired overdue task, auto-refresh its clear-only timer!
      if (
        difficultyRef.current === 'hard' &&
        taskTimersRef.current[task.id]?.expired
      ) {
        const dur = Math.round(
          getHardModeTaskDurationSec(task) * (assistOnRef.current ? 1.25 : 1),
        );
        const refreshed = {
          ...taskTimersRef.current,
          [task.id]: {left: dur, max: dur, expired: false},
        };
        taskTimersRef.current = refreshed;
        setTaskTimers(refreshed);
      }

      if (task.kind === 'hiring_pipeline') {
        const kind = kindOverride ?? 'ats_screen';
        const cand =
          candOverride ??
          taskRuntimeRef.current.shortlistedByTask[task.id] ??
          task.candidates[0];
        setActiveStation({
          taskId: task.id,
          kind,
          title:
            kind === 'ats_screen'
              ? `ATS Screen: ${task.roleTitle}`
              : kind === 'interview_card'
                ? `Interview Assessment: ${cand.name}`
                : `IT Kit & Badge: ${cand.name}`,
          seed: gameStateRef.current.level * 11 + task.id.length,
          itSubMode: 'both',
          criteriaLabel: task.criteriaLabel,
          roleTitle: task.roleTitle,
          candidates: task.candidates,
          subjectName: cand.name,
          subjectRole: `${cand.roleTitle} (${ROOM_META[task.targetDept].shortName})`,
          subjectSpriteId: cand.spriteId,
          subjectCharacterId:
            cand.characterId ?? getCharacterIdForSprite(cand.spriteId),
          departmentLabel: ROOM_META[task.targetDept].name,
        });
        return;
      }

      if (task.kind === 'station_task') {
        let modalCast: AllocatedCharacter[] | undefined;
        if (
          task.stationKind === 'pms_review' ||
          task.stationKind === 'ld_course_assigner' ||
          task.stationKind === 'smart_seating'
        ) {
          characterRegistryRef.current.releaseSlotsByPrefix('modal:');
          const deptPlan: RosterDept[] =
            task.stationKind === 'pms_review'
              ? ['it', 'finance', 'sales']
              : ['it', 'hr', 'sales', 'finance'];
          modalCast = deptPlan.map((dept, idx) =>
            characterRegistryRef.current.allocateForSlot(
              `modal:${task.id}:${idx}`,
              {
                preferredDept: dept,
                preferredTier: 'staff',
              },
            ),
          );
        }

        setActiveStation({
          taskId: task.id,
          kind: task.stationKind,
          title: task.title,
          seed: task.seed,
          modalTimerSec: task.modalTimerSec,
          itSubMode: task.itSubMode,
          mismatchCount: task.mismatchCount,
          checklistItems: task.checklistItems,
          stampLabel: task.stampLabel,
          stationSubtitle: task.stationSubtitle,
          subjectName: task.subjectName,
          subjectRole: task.subjectRole,
          subjectSpriteId: task.subjectSpriteId,
          subjectCharacterId:
            task.subjectCharacterId ??
            getCharacterIdForSprite(task.subjectSpriteId),
          partnerName: task.partnerName,
          partnerSpriteId: task.partnerSpriteId,
          partnerCharacterId: task.partnerSpriteId
            ? (task.partnerCharacterId ??
              getCharacterIdForSprite(task.partnerSpriteId))
            : undefined,
          modalCast,
        });
        return;
      }

      if (task.kind === 'multi_room_visit' && task.finalStation) {
        const fs = task.finalStation;
        setActiveStation({
          taskId: task.id,
          kind: fs.stationKind,
          title: fs.title,
          seed: fs.seed,
          subjectName: fs.subjectName,
          subjectRole: fs.subjectRole,
          subjectSpriteId: fs.subjectSpriteId,
          subjectCharacterId:
            fs.subjectCharacterId ??
            getCharacterIdForSprite(fs.subjectSpriteId),
          partnerName: fs.partnerName,
          partnerSpriteId: fs.partnerSpriteId,
          partnerCharacterId: fs.partnerSpriteId
            ? (fs.partnerCharacterId ??
              getCharacterIdForSprite(fs.partnerSpriteId))
            : undefined,
          checklistItems: fs.checklistItems,
          stampLabel: fs.stampLabel,
        });
        return;
      }

      if (task.kind === 'item_delivery' && task.deliverStation) {
        const ds = task.deliverStation;
        setActiveStation({
          taskId: task.id,
          kind: ds.stationKind,
          engagementTheme: ds.engagementTheme,
          title: ds.title,
          modalTimerSec: ds.modalTimerSec,
          seed: ds.seed,
          subjectName: ds.subjectName,
          subjectRole: ds.subjectRole,
          subjectSpriteId: ds.subjectSpriteId,
          subjectCharacterId:
            ds.subjectCharacterId ??
            getCharacterIdForSprite(ds.subjectSpriteId),
        });
        return;
      }

      if (task.kind === 'item_delivery' && task.deliverChecklist) {
        const dc = task.deliverChecklist;
        setActiveStation({
          taskId: task.id,
          kind: 'checklist_stamp',
          title: dc.title,
          stationSubtitle: dc.subtitle,
          checklistItems: dc.items,
          stampLabel: dc.stampLabel,
          seed: gameStateRef.current.level * 17,
          subjectName: task.itemName,
          subjectRole: 'Boardroom Readiness Verification',
          subjectSpriteId: 'npc_hr_female',
        });
        return;
      }

      if (task.kind === 'exit_offboarding') {
        const rt = taskRuntimeRef.current;
        const st = rt.exitStage[task.id] ?? 0;
        let target = rt.exitTargets[task.id];
        if (!target || !deskRosterRef.current[target.deskId]) {
          const picked = selectExitTargetFromRoster(
            task.preferredDept,
            task.seed,
            deskRosterRef.current,
          );
          if (picked) {
            target = picked;
            const nextRt: TaskRuntimeState = {
              ...rt,
              exitTargets: {...rt.exitTargets, [task.id]: picked},
            };
            taskRuntimeRef.current = nextRt;
            setTaskRuntime(nextRt);
          }
        }
        const empName = target?.name ?? 'Departing Employee';
        const empRole = target?.role ?? 'Department Specialist';
        const empSprite: NpcSpriteId = target?.spriteId ?? 'npc_hr_male';
        const deptLabel = ROOM_META[target?.department ?? task.preferredDept].name;
        const step = (st + 1) as 1 | 2 | 3;

        // Start or sync the shared 50s cross-room offboarding clearance timer!
        if (!exitTimerRef.current || exitTimerRef.current.taskId !== task.id) {
          const maxTime = Math.round(
            task.modalTimerSec * (assistOnRef.current ? 1.25 : 1),
          );
          const freshTimer: ExitTimerState = {
            taskId: task.id,
            employeeName: empName,
            step,
            timeLeft: maxTime,
            maxTime,
            expired: false,
          };
          exitTimerRef.current = freshTimer;
          setExitTimerState(freshTimer);
          lastExitTickSecRef.current = 999;
        } else {
          exitTimerRef.current = {...exitTimerRef.current, step};
          setExitTimerState({...exitTimerRef.current});
        }

        const stepKind: TactileStationPayload['kind'] =
          st === 0
            ? 'exit_interview'
            : st === 1
              ? 'exit_it_assets'
              : 'exit_finance_settlement';
        const stepTitle =
          st === 0
            ? `Exit Interview Checklist: ${empName}`
            : st === 1
              ? `IT Asset Collection: ${empName}`
              : `Final Settlement Approval: ${empName}`;

        setActiveStation({
          taskId: task.id,
          kind: stepKind,
          title: stepTitle,
          seed: task.seed,
          modalTimerSec: task.modalTimerSec,
          subjectName: empName,
          subjectRole: empRole,
          subjectSpriteId: empSprite,
          subjectCharacterId:
            target?.characterId ?? getCharacterIdForSprite(empSprite),
          departmentLabel: deptLabel,
          exitReason: task.exitReason,
          exitContextSummary: task.exitContextSummary,
          exitDeskId: target?.deskId,
          exitStep: step,
        });
      }
    },
    [],
  );

  const handleInteractDesk = useCallback(
    (desk: DeskSeatSpec) => {
      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;
      const rt = taskRuntimeRef.current;
      const roster = deskRosterRef.current;
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const activeTasks = allTasks.filter((t) =>
        isTaskUnlocked(t, allTasks, rt),
      );
      const p = playerSimRef.current;

      // 1) Are we actively escorting a hired candidate at Stage 4 (Seating)?
      if (followingNpcRef.current?.taskKind === 'hiring_pipeline') {
        const follow = followingNpcRef.current;
        const hireTask = activeTasks.find(
          (t): t is Extract<PracticalTaskDef, {kind: 'hiring_pipeline'}> =>
            t.kind === 'hiring_pipeline' &&
            t.id === follow.taskId &&
            (rt.hireStage[t.id] ?? 0) === 4,
        );
        if (hireTask) {
          const cand = rt.shortlistedByTask[hireTask.id];
          const isPlayerOldDesk =
            desk.id === getPlayerDeskIdForLevel(levelNum);
          const hasAnyVacantCabin = DEPARTMENT_DESKS[hireTask.targetDept].some(
            (d) => d.isCabin && !roster[d.id],
          );
          const cabinMatch =
            !hireTask.requireCabin || !hasAnyVacantCabin || Boolean(desk.isCabin);
          const isTargetVacant =
            !roster[desk.id] &&
            desk.department === hireTask.targetDept &&
            !desk.playerRankSlot &&
            cabinMatch;

          if (
            cand &&
            ((hireTask.isReplacement && isPlayerOldDesk) ||
              (!hireTask.isReplacement && isTargetVacant))
          ) {
            const occupant: DeskOccupantRecord = {
              name: cand.name,
              role: cand.roleTitle,
              department: desk.department,
              spriteId: cand.spriteId,
              characterId:
                cand.characterId ?? getCharacterIdForSprite(cand.spriteId),
              hiredByPlayer: true,
              legacyRankLevel: hireTask.isReplacement ? levelNum : undefined,
            };
            const nextRoster = {...roster, [desk.id]: occupant};
            deskRosterRef.current = nextRoster;
            setDeskRoster(nextRoster);
            setTotalHiresSeated((c) => c + 1);
            if (hireTask.isReplacement) {
              setLastReplacementName(cand.name);
            }

            followingNpcRef.current = null;
            gameAudio.playPowerupChime();
            gameAudio.playCoinPickup();
            spawnWardrobeSparkles(desk.x + 54, desk.y + 32);

            markTaskCompleted(
              hireTask,
              hireTask.isReplacement ? 260 : 220,
              hireTask.isReplacement
                ? `${cand.name} Seated at Your Desk! Ready to Promote! ★`
                : hireTask.requireCabin
                  ? `★ Cabin Leader ${cand.name} Seated! ★`
                  : `+1 Headcount! ${cand.name} Seated! ★`,
            );
            return;
          }
        }
      }

      // 1b) Are we actively escorting a Cross-Department Transfer Employee?
      if (followingNpcRef.current?.taskKind === 'dept_transfer') {
        const follow = followingNpcRef.current;
        const trTask = activeTasks.find(
          (t): t is Extract<PracticalTaskDef, {kind: 'dept_transfer'}> =>
            t.kind === 'dept_transfer' &&
            t.id === follow.taskId &&
            Boolean(rt.transferPickedUp[t.id]),
        );
        if (
          trTask &&
          !roster[desk.id] &&
          desk.department === trTask.toDept &&
          !desk.playerRankSlot
        ) {
          const occupant: DeskOccupantRecord = {
            name: trTask.npcName,
            role: trTask.npcTitle,
            department: trTask.toDept,
            spriteId: trTask.spriteId,
            characterId:
              trTask.characterId ?? getCharacterIdForSprite(trTask.spriteId),
            hiredByPlayer: true,
          };
          const nextRoster = {...roster, [desk.id]: occupant};
          deskRosterRef.current = nextRoster;
          setDeskRoster(nextRoster);
          followingNpcRef.current = null;
          gameAudio.playPowerupChime();
          gameAudio.playCoinPickup();
          spawnWardrobeSparkles(desk.x + 54, desk.y + 32);
          markTaskCompleted(
            trTask,
            230,
            `${trTask.npcName} Transferred & Seated in ${ROOM_META[trTask.toDept].shortName}! ★`,
          );
          return;
        }
      }

      // 2) Otherwise inspect the desk -> show crisp Employee Tooltip if occupied!
      const occ = roster[desk.id];
      const isMyDesk = desk.id === getPlayerDeskIdForLevel(levelNum);
      if (occ) {
        gameAudio.playHoverMicroTone();
        setActiveDeskTooltip({
          deskId: desk.id,
          name: occ.name,
          role: occ.role,
          departmentLabel: ROOM_META[occ.department].name,
          hiredByPlayer: occ.hiredByPlayer,
          legacyRankLevel: occ.legacyRankLevel,
        });
      } else if (isMyDesk) {
        gameAudio.playHoverMicroTone();
        const lvlCfg = getLevelConfig(levelNum);
        setActiveDeskTooltip({
          deskId: desk.id,
          name: 'You (Player)',
          role: lvlCfg.rankTitle,
          departmentLabel: `${ROOM_META.hr.name} • ${lvlCfg.workspaceName}`,
          isPlayerDesk: true,
        });
      } else {
        gameAudio.playHoverMicroTone();
        spawnFloatingWorldText(
          desk.playerRankSlot
            ? `Reserved: Lv.${desk.playerRankSlot} Desk`
            : 'VACANT Desk — Hire via HR ATS Terminal!',
          '#fbbf24',
          p.x,
          p.y - 115,
        );
      }
    },
    [markTaskCompleted, spawnFloatingWorldText, spawnWardrobeSparkles],
  );

  const handleInteractNpc = useCallback(
    (npc: RoomNpcSim) => {
      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;
      const rt = taskRuntimeRef.current;
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const task = npc.taskId
        ? allTasks.find((t) => t.id === npc.taskId)
        : undefined;
      const p = playerSimRef.current;

      playerSimRef.current.walkTarget = null;
      npc.facingRight = p.x >= npc.x;

      // 0) Live Manager Escalation Walk-In (HR Wing — 60s Countdown)
      if (npc.kind === 'live_manager_escalation') {
        const mgrEsc = managerEscalationRef.current;
        if (!mgrEsc) return;
        if (mgrEsc.kind === 'minimum_workforce') {
          gameAudio.playConfirmSelect();
          setActiveIncidentModal({
            type: 'manager_workforce',
            escalation: {...mgrEsc},
          });
          return;
        }
        // Performance / Instruction Follow-Up -> Attach reported employee & head to Mediation Room!
        gameAudio.playConfirmSelect();
        const updatedEsc: ActiveManagerEscalation = {
          ...mgrEsc,
          phase: 'mediation',
        };
        managerEscalationRef.current = updatedEsc;
        setManagerEscalation(updatedEsc);
        if (!followingNpcRef.current) {
          followingNpcRef.current = {
            taskId: updatedEsc.id,
            taskKind: 'manager_coaching',
            name: updatedEsc.employeeName,
            title: `${updatedEsc.employeeRole} • Coaching`,
            spriteId: updatedEsc.employeeSpriteId,
            characterId: updatedEsc.employeeCharacterId,
            x: npc.x,
            y: npc.y,
            facingRight: p.x >= npc.x,
            isMoving: false,
            walkPhase: 0,
            anim: {
              currentAction: getNpcActionKey(updatedEsc.employeeSpriteId, false),
              currentFrame: 0,
              timer: 0,
            },
            speechBubbleText:
              'Lead me to the HR Mediation Room for our workflow coaching check!',
            speechBubbleTimer: 4.5,
          };
          spawnFloatingWorldText(
            `Escort ${updatedEsc.employeeName} to HR Mediation Room →`,
            '#fde047',
            p.x,
            p.y - 120,
          );
        } else {
          spawnFloatingWorldText(
            `Walk to HR Mediation Room to coach ${updatedEsc.employeeName} →`,
            '#fde047',
            p.x,
            p.y - 120,
          );
        }
        rebuildRoomNpcs(currentRoomRef.current, levelNum, rt, mode);
        return;
      }

      // 0b) Live Employee Walk-In Complaint (HR Wing — 50s Patience Bar)
      if (npc.kind === 'live_employee_complaint') {
        const cmp = employeeComplaintRef.current;
        if (!cmp) return;
        gameAudio.playConfirmSelect();
        if (cmp.kind === 'respect_mediation') {
          const updatedCmp: ActiveEmployeeComplaint = {
            ...cmp,
            phase: 'mediation',
          };
          employeeComplaintRef.current = updatedCmp;
          setEmployeeComplaint(updatedCmp);
          if (!followingNpcRef.current) {
            followingNpcRef.current = {
              taskId: updatedCmp.id,
              taskKind: 'complaint_mediation',
              name: updatedCmp.employeeName,
              title: `${updatedCmp.employeeRole} • Mediation`,
              spriteId: updatedCmp.employeeSpriteId,
              characterId: updatedCmp.employeeCharacterId,
              x: npc.x,
              y: npc.y,
              facingRight: p.x >= npc.x,
              isMoving: false,
              walkPhase: 0,
              anim: {
                currentAction: getNpcActionKey(
                  updatedCmp.employeeSpriteId,
                  false,
                ),
                currentFrame: 0,
                timer: 0,
              },
              speechBubbleText:
                'Thank you! Lead me to the HR Mediation Room.',
              speechBubbleTimer: 4.5,
            };
            spawnFloatingWorldText(
              `Escort ${updatedCmp.employeeName} to HR Mediation Room →`,
              '#f472b6',
              p.x,
              p.y - 120,
            );
          } else {
            spawnFloatingWorldText(
              `Meet ${updatedCmp.employeeName} at HR Mediation Room →`,
              '#f472b6',
              p.x,
              p.y - 120,
            );
          }
          rebuildRoomNpcs(currentRoomRef.current, levelNum, rt, mode);
          return;
        }

        // Benefits & Perks Query -> Hand over ticket, guide to HR ATS Terminal!
        const updatedCmp: ActiveEmployeeComplaint = {
          ...cmp,
          phase: 'terminal',
        };
        employeeComplaintRef.current = updatedCmp;
        setEmployeeComplaint(updatedCmp);
        spawnFloatingWorldText(
          `Ticket ${updatedCmp.ticketRef} Received! Approve at HR ATS Terminal →`,
          '#34d399',
          p.x,
          p.y - 120,
        );
        rebuildRoomNpcs(currentRoomRef.current, levelNum, rt, mode);
        return;
      }

      // 1) Manager Walk-In Hiring Request (Lv.6-8)
      if (npc.kind === 'walkin_hire_req' && task?.kind === 'hiring_pipeline') {
        gameAudio.playConfirmSelect();
        characterRegistryRef.current.releaseSlot(`task:${task.id}:req`);
        const nextRt: TaskRuntimeState = {
          ...rt,
          hireAccepted: {...rt.hireAccepted, [task.id]: true},
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);
        spawnFloatingWorldText(
          `Requisition Accepted! Go to HR ATS Terminal`,
          '#fde047',
          p.x,
          p.y - 120,
        );
        rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
        return;
      }

      // 2) Shortlisted Candidate Pickup at Reception (Hiring Pipeline Step 2/5)
      if (npc.kind === 'hire_pickup' && task?.kind === 'hiring_pipeline') {
        if (followingNpcRef.current) {
          gameAudio.playErrorBuzz();
          spawnFloatingWorldText(
            `Finish escorting ${followingNpcRef.current.name} first!`,
            '#fbbf24',
            p.x,
            p.y - 120,
          );
          return;
        }
        const cand = rt.shortlistedByTask[task.id];
        if (!cand) return;
        gameAudio.playConfirmSelect();
        const nextRt: TaskRuntimeState = {
          ...rt,
          hireStage: {...rt.hireStage, [task.id]: 2},
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);
        followingNpcRef.current = {
          taskId: task.id,
          taskKind: 'hiring_pipeline',
          name: cand.name,
          title: cand.roleTitle,
          spriteId: cand.spriteId,
          characterId:
            cand.characterId ?? getCharacterIdForSprite(cand.spriteId),
          x: npc.x,
          y: npc.y,
          facingRight: p.x >= npc.x,
          isMoving: false,
          walkPhase: 0,
          anim: {
            currentAction: getNpcActionKey(cand.spriteId, false),
            currentFrame: 0,
            timer: 0,
          },
          speechBubbleText: 'Lead me to the HR Interview Room!',
          speechBubbleTimer: 4.0,
        };
        rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
        return;
      }

      // 3) New Joiner Office Tour Start
      if (npc.kind === 'tour_wait' && task?.kind === 'office_tour') {
        if (followingNpcRef.current) {
          gameAudio.playErrorBuzz();
          spawnFloatingWorldText(
            `Finish escorting ${followingNpcRef.current.name} first!`,
            '#fbbf24',
            p.x,
            p.y - 120,
          );
          return;
        }
        gameAudio.playConfirmSelect();
        const nextRt: TaskRuntimeState = {
          ...rt,
          tourStage: {...rt.tourStage, [task.id]: 1},
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);
        followingNpcRef.current = {
          taskId: task.id,
          taskKind: 'office_tour',
          name: task.npcName,
          title: task.npcTitle,
          spriteId: task.spriteId,
          characterId:
            task.characterId ?? getCharacterIdForSprite(task.spriteId),
          x: npc.x,
          y: npc.y,
          facingRight: p.x >= npc.x,
          isMoving: false,
          walkPhase: 0,
          anim: {
            currentAction: getNpcActionKey(task.spriteId, false),
            currentFrame: 0,
            timer: 0,
          },
          speechBubbleText: 'Lead the way to IT Floor!',
          speechBubbleTimer: 3.6,
        };
        rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
        return;
      }

      // 4) Walk-In Tactile Station Escalation (Lost Badge, Kit Pack, Payroll, Mediation, Retention, CHRO Seal, Folder Sort, Schedule Clash, Coaching)
      if (npc.kind === 'walkin_station' && task?.kind === 'station_task') {
        openStationForTask(task);
        return;
      }

      // 4b) Multi-Room Grievance Witness Statement Collection (Lv.6)
      if (npc.kind === 'visit_witness' && task?.kind === 'multi_room_visit') {
        const idx = rt.visitStage[task.id] ?? 0;
        const cp = task.checkpoints[idx];
        if (cp) {
          gameAudio.playCoinPickup();
          gameAudio.playConfirmSelect();
          const nextIdx = idx + 1;
          const nextRt: TaskRuntimeState = {
            ...rt,
            visitStage: {...rt.visitStage, [task.id]: nextIdx},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          spawnFloatingWorldText(cp.completeToast, '#34d399', p.x, p.y - 120);
          setGameState((prev) => ({...prev, score: prev.score + 70}));
          if (nextIdx >= task.checkpoints.length && !task.finalStation) {
            markTaskCompleted(task, 200, cp.completeToast);
          } else {
            rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
          }
        }
        return;
      }

      // 4c) Exit Asset Recovery Physical Pickup (Lv.3 Laptop + ID Badge into Inventory!)
      if (npc.kind === 'delivery_pickup' && task?.kind === 'item_delivery') {
        gameAudio.playCoinPickup();
        gameAudio.playConfirmSelect();
        const nextRt: TaskRuntimeState = {
          ...rt,
          deliveryPickedUp: {...rt.deliveryPickedUp, [task.id]: true},
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);
        spawnFloatingWorldText(
          `Collected: ${task.itemName}! Deliver to ${ROOM_META[task.deliverRoom].shortName}`,
          '#fde047',
          p.x,
          p.y - 120,
        );
        rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
        return;
      }

      // 4d) Cross-Department Employee Transfer Pickup (Lv.7 Sales -> IT!)
      if (npc.kind === 'transfer_pickup' && task?.kind === 'dept_transfer') {
        if (followingNpcRef.current) {
          gameAudio.playErrorBuzz();
          spawnFloatingWorldText(
            `Finish escorting ${followingNpcRef.current.name} first!`,
            '#fbbf24',
            p.x,
            p.y - 120,
          );
          return;
        }
        gameAudio.playConfirmSelect();
        const nextRt: TaskRuntimeState = {
          ...rt,
          transferPickedUp: {...rt.transferPickedUp, [task.id]: true},
        };
        taskRuntimeRef.current = nextRt;
        setTaskRuntime(nextRt);
        followingNpcRef.current = {
          taskId: task.id,
          taskKind: 'dept_transfer',
          name: task.npcName,
          title: task.npcTitle,
          spriteId: task.spriteId,
          characterId:
            task.characterId ?? getCharacterIdForSprite(task.spriteId),
          x: npc.x,
          y: npc.y,
          facingRight: p.x >= npc.x,
          isMoving: false,
          walkPhase: 0,
          anim: {
            currentAction: getNpcActionKey(task.spriteId, false),
            currentFrame: 0,
            timer: 0,
          },
          speechBubbleText: `Lead me to my new desk on ${ROOM_META[task.toDept].shortName}!`,
          speechBubbleTimer: 4.2,
        };
        rebuildRoomNpcs(currentRoomRef.current, levelNum, nextRt, mode);
        return;
      }

      // 5) Ambient chatter
      gameAudio.playHoverMicroTone();
      npc.speechBubbleText = npc.chatter || 'Have a great day at HQ!';
      npc.speechBubbleTimer = 3.6;
    },
    [
      markTaskCompleted,
      openStationForTask,
      rebuildRoomNpcs,
      spawnFloatingWorldText,
    ],
  );

  const handleInteractProp = useCallback(
    (prop: OfficeProp) => {
      playerSimRef.current.walkTarget = null;
      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;
      const room = currentRoomRef.current;
      const rt = taskRuntimeRef.current;
      const allTasks =
        levelTasksRef.current.length > 0
          ? levelTasksRef.current
          : getTasksForLevel(levelNum, mode);
      const activeTasks = allTasks.filter((t) =>
        isTaskUnlocked(t, allTasks, rt),
      );
      const p = playerSimRef.current;

      // 0) LIVE FACILITY ALERT REPAIR / SERVICE / CLEAR / DISPATCH (45s Alert — 3s Bar!)
      const activeFac = facilityAlertRef.current;
      if (
        activeFac &&
        activeFac.room === room &&
        (prop.interactiveType === activeFac.propType ||
          (activeFac.altPropType &&
            prop.interactiveType === activeFac.altPropType))
      ) {
        gameAudio.playConfirmSelect();
        setActiveIncidentModal({
          type: 'facility_repair',
          alert: {...activeFac},
        });
        return;
      }

      // 0b) LIVE MANAGER ESCALATION PHASE 2 — HR MEDIATION ROOM COACHING & PIP CHECK!
      const activeMgrEsc = managerEscalationRef.current;
      if (
        activeMgrEsc &&
        activeMgrEsc.kind === 'performance_followup' &&
        activeMgrEsc.phase === 'mediation' &&
        room === 'hr' &&
        prop.interactiveType === 'mediation_room'
      ) {
        gameAudio.playConfirmSelect();
        setActiveIncidentModal({
          type: 'manager_coaching',
          escalation: {...activeMgrEsc},
        });
        return;
      }

      // 0c) LIVE EMPLOYEE COMPLAINT PHASE 2 — MEDIATION ROOM OR HR ATS TERMINAL!
      const activeEmpCmp = employeeComplaintRef.current;
      if (
        activeEmpCmp &&
        activeEmpCmp.kind === 'respect_mediation' &&
        activeEmpCmp.phase === 'mediation' &&
        room === 'hr' &&
        prop.interactiveType === 'mediation_room'
      ) {
        gameAudio.playConfirmSelect();
        setActiveIncidentModal({
          type: 'complaint_mediation',
          complaint: {...activeEmpCmp},
        });
        return;
      }
      if (
        activeEmpCmp &&
        activeEmpCmp.kind === 'benefits_query' &&
        activeEmpCmp.phase === 'terminal' &&
        room === 'hr' &&
        prop.interactiveType === 'ats_terminal'
      ) {
        gameAudio.playConfirmSelect();
        setActiveIncidentModal({
          type: 'complaint_benefits',
          complaint: {...activeEmpCmp},
        });
        return;
      }

      // 1) Active Following NPC Checkpoints (Hiring Interview / IT Kit+Badge OR Office Tour!)
      if (followingNpcRef.current) {
        const follow = followingNpcRef.current;
        const fTask = activeTasks.find((t) => t.id === follow.taskId);
        if (fTask?.kind === 'hiring_pipeline') {
          const st = rt.hireStage[fTask.id] ?? 0;
          if (st === 2 && prop.interactiveType === 'interview_room') {
            openStationForTask(fTask, 'interview_card');
            return;
          }
          if (st === 3 && prop.interactiveType === 'it_desk') {
            openStationForTask(fTask, 'it_kit_badge');
            return;
          }
        } else if (fTask?.kind === 'office_tour') {
          const st = rt.tourStage[fTask.id] ?? 0;
          const cp = fTask.checkpoints[st - 1];
          if (cp && cp.room === room && prop.interactiveType === cp.propType) {
            gameAudio.playCoinPickup();
            gameAudio.playConfirmSelect();
            if (st < fTask.checkpoints.length) {
              const nextRt: TaskRuntimeState = {
                ...rt,
                tourStage: {...rt.tourStage, [fTask.id]: st + 1},
              };
              taskRuntimeRef.current = nextRt;
              setTaskRuntime(nextRt);
              follow.speechBubbleText = cp.completeToast;
              follow.speechBubbleTimer = 3.8;
              spawnFloatingWorldText(
                `Tour Stop ${st}/${fTask.checkpoints.length} ✓`,
                '#34d399',
                p.x,
                p.y - 120,
              );
              setGameState((prev) => ({...prev, score: prev.score + 60}));
            } else {
              gameAudio.playPowerupChime();
              followingNpcRef.current = null;
              markTaskCompleted(fTask, 210, 'Office Tour Complete! ★');
            }
            return;
          }
        }
      }

      // 1b) Multi-Room Physical Audits / Walks / Policy Rollouts / Grievance Final Resolution
      for (const t of activeTasks) {
        if (t.kind !== 'multi_room_visit') continue;
        const idx = rt.visitStage[t.id] ?? 0;
        if (idx < t.checkpoints.length) {
          const cp = t.checkpoints[idx];
          if (cp.room === room && cp.propType === prop.interactiveType) {
            gameAudio.playMeleePunch();
            gameAudio.playCoinPickup();
            const nextIdx = idx + 1;
            const nextRt: TaskRuntimeState = {
              ...rt,
              visitStage: {...rt.visitStage, [t.id]: nextIdx},
            };
            taskRuntimeRef.current = nextRt;
            setTaskRuntime(nextRt);

            let toast = cp.completeToast;
            if (cp.auditDept) {
              const desks = DEPARTMENT_DESKS[cp.auditDept];
              const occ = desks.filter((d) => Boolean(deskRosterRef.current[d.id])).length;
              const vac = Math.max(0, desks.length - occ);
              toast = `Audit Logged: ${ROOM_META[cp.auditDept].shortName} (${vac} VACANT / ${desks.length}) ✓`;
            }
            if (nextIdx >= t.checkpoints.length && !t.finalStation) {
              gameAudio.playPowerupChime();
              markTaskCompleted(t, 220, toast);
            } else {
              spawnFloatingWorldText(toast, '#34d399', p.x, p.y - 120);
              setGameState((prev) => ({...prev, score: prev.score + 65}));
              rebuildRoomNpcs(room, levelNum, nextRt, mode);
            }
            return;
          }
        } else if (
          t.finalStation &&
          t.finalStation.room === room &&
          t.finalStation.propType === prop.interactiveType
        ) {
          openStationForTask(t);
          return;
        }
      }

      // 1c) Physical Item Delivery (Pickup from Prop OR Deliver to Target Station!)
      for (const t of activeTasks) {
        if (t.kind !== 'item_delivery') continue;
        const picked = Boolean(rt.deliveryPickedUp[t.id]);
        if (!picked && t.pickupRoom === room && t.pickupProp === prop.interactiveType) {
          gameAudio.playCoinPickup();
          gameAudio.playConfirmSelect();
          const nextRt: TaskRuntimeState = {
            ...rt,
            deliveryPickedUp: {...rt.deliveryPickedUp, [t.id]: true},
          };
          taskRuntimeRef.current = nextRt;
          setTaskRuntime(nextRt);
          spawnFloatingWorldText(
            `Picked Up: ${t.itemName}! Head to ${ROOM_META[t.deliverRoom].shortName}`,
            '#fde047',
            p.x,
            p.y - 120,
          );
          return;
        }
        if (picked && t.deliverRoom === room && t.deliverProp === prop.interactiveType) {
          if (t.deliverChecklist || t.deliverStation) {
            openStationForTask(t);
          } else {
            gameAudio.playPowerupChime();
            gameAudio.playCoinPickup();
            markTaskCompleted(t, 190, t.deliverToast);
          }
          return;
        }
      }

      // 1d) 3-Step Employee Exit & Offboarding Clearance (HR Interview -> IT Pickup -> Finance Payroll)
      for (const t of activeTasks) {
        if (t.kind !== 'exit_offboarding') continue;
        const st = rt.exitStage[t.id] ?? 0;
        if (
          (st === 0 && room === 'hr' && prop.interactiveType === 'interview_room') ||
          (st === 1 && room === 'it' && prop.interactiveType === 'it_desk') ||
          (st === 2 && room === 'finance' && prop.interactiveType === 'finance_desk')
        ) {
          openStationForTask(t);
          return;
        }
      }

      // 1e) Department Policy & SOP Audit On-Floor Station Inspection (60s Floating Audit Clipboard)
      for (const t of activeTasks) {
        if (t.kind !== 'sop_audit' || t.department !== room) continue;
        const matchedCrit = t.criteria.find(
          (c) => c.stationProp === prop.interactiveType,
        );
        if (!matchedCrit) continue;

        let curAudit = sopAuditRef.current;
        if (!curAudit || curAudit.taskId !== t.id) {
          const maxTime = Math.round(
            t.durationSec * (assistOnRef.current ? 1.25 : 1),
          );
          curAudit = {
            taskId: t.id,
            department: t.department,
            departmentLabel: t.departmentLabel,
            timeLeft: maxTime,
            maxTime,
            expired: false,
            inspectedIds: [],
            verifiedIds: [],
            lastFeedback: null,
          };
          lastSopTickSecRef.current = 999;
        }

        if (curAudit.verifiedIds.includes(matchedCrit.id)) {
          // Already verified on clipboard — let other station actions proceed if any!
          continue;
        }

        setIsSopClipboardCollapsed(false);
        if (curAudit.expired && difficultyRef.current !== 'hard') {
          gameAudio.playErrorBuzz();
          spawnFloatingWorldText(
            'Audit Timer Expired — Click Retry Audit!',
            '#fb7185',
            p.x,
            p.y - 120,
          );
          sopAuditRef.current = {...curAudit};
          setSopAuditState({...curAudit});
          return;
        }

        const alreadyInspected = curAudit.inspectedIds.includes(matchedCrit.id);
        const nextInspected = alreadyInspected
          ? curAudit.inspectedIds
          : [...curAudit.inspectedIds, matchedCrit.id];
        const updatedAudit: SopAuditRuntimeState = {
          ...curAudit,
          inspectedIds: nextInspected,
          lastFeedback: {
            text: `Inspected ${matchedCrit.stationLabel} — review finding & mark PASSED ✓ or FLAGGED ⚑!`,
            good: true,
          },
        };
        sopAuditRef.current = updatedAudit;
        setSopAuditState(updatedAudit);
        gameAudio.playConfirmSelect();
        if (!alreadyInspected) gameAudio.playCoinPickup();
        spawnFloatingWorldText(
          `Inspected: ${matchedCrit.label}! Check Clipboard →`,
          '#fde047',
          p.x,
          p.y - 120,
        );
        return;
      }

      // 2) Direct Interactive Station Props (Folder Sort, Schedule Clash, Call Booth Ref, Leave Balancer, Payroll, Mediation, Retention, Comp Bands, Dept Restructure, Checklists, CHRO Seal, PMS Review, L&D Courses, Reimbursements)
      const matchingStationTask = activeTasks.find(
        (t) =>
          t.kind === 'station_task' &&
          t.targetProp === prop.interactiveType &&
          (t.targetRoom === room || prop.interactiveType === 'it_desk'),
      );
      if (matchingStationTask) {
        openStationForTask(matchingStationTask);
        return;
      }

      // 3) HR ATS Terminal -> Launch ATS Screening for any ready Hiring Pipeline task!
      if (prop.interactiveType === 'ats_terminal') {
        const hireReady = activeTasks.find(
          (t) =>
            t.kind === 'hiring_pipeline' &&
            (!t.walkInRequester || rt.hireAccepted[t.id]) &&
            (rt.hireStage[t.id] ?? 0) === 0,
        );
        if (hireReady) {
          openStationForTask(hireReady, 'ats_screen');
          return;
        }
        gameAudio.playHoverMicroTone();
        spawnFloatingWorldText(
          'No pending ATS resumes right now ✓',
          '#94a3b8',
          p.x,
          p.y - 115,
        );
        return;
      }

      // 4) Office Coffee Machine (+5% Happiness once per level + Lv.8 Walkout Morale Boost!)
      if (prop.interactiveType === 'coffee') {
        if (coffeeUsedRef.current) {
          gameAudio.playHoverMicroTone();
          spawnFloatingWorldText(
            'Brewed ✓ (Resets next level)',
            '#94a3b8',
            p.x,
            p.y - 115,
          );
          return;
        }
        coffeeUsedRef.current = true;
        setCoffeeUsedThisLevel(true);
        const boost = getConfig('coffeeHappinessBoost');
        const prevK = kpisRef.current;
        const nextH = clamp(prevK.happiness + boost, 0, 100);
        const actualGain = nextH - prevK.happiness;
        const nextK: KpiState = {...prevK, happiness: nextH};
        setKpis(nextK);
        kpisRef.current = nextK;
        gameAudio.playPotionGulp();
        gameAudio.playCoinPickup();
        spawnCoffeeSteamBurst(prop, 16);
        if (actualGain > 0) {
          pushKpiDeltas({happiness: actualGain, budget: 0, trust: 0});
          spawnFloatingKpiTexts({happiness: actualGain, budget: 0, trust: 0});
        } else {
          spawnFloatingWorldText(
            'Happiness Maxed (100%) ☕',
            '#34d399',
            p.x,
            p.y - 115,
          );
        }
        // Lv.8 Walkout Prevention Crisis: Coffee Machine counts as Morale Boost!
        const ch = challengeRef.current;
        if (ch.status === 'active' && ch.level === 8) {
          const nextCh = {...ch, lv8MoraleBoostDone: true};
          challengeRef.current = nextCh;
          setChallengeState(nextCh);
          if (nextCh.lv8EscalationsDone >= 2) {
            triggerChallengeSuccess(8);
          }
        }
        return;
      }

      // 5) HR Filing Cabinet / Finance Audit Cabinet -> Policy Tips Popover (when no active task targets it)
      if (
        prop.interactiveType === 'cabinet' ||
        prop.interactiveType === 'finance_audit'
      ) {
        gameAudio.playHoverMicroTone();
        gameAudio.playCrispClick();
        setPolicyTipOpen((wasOpen) => {
          if (wasOpen) setPolicyTipIndex((idx) => idx + 1);
          return true;
        });
      }
    },
    [
      markTaskCompleted,
      openStationForTask,
      pushKpiDeltas,
      rebuildRoomNpcs,
      spawnCoffeeSteamBurst,
      spawnFloatingKpiTexts,
      spawnFloatingWorldText,
      triggerChallengeSuccess,
    ],
  );

  // --- DERIVED LIVE HEADCOUNTS & TASK PROGRESS ---
  const deptHeadcounts = useMemo(() => {
    const out = {} as Record<DepartmentId, DeptHeadcountInfo>;
    const playerDeskId = getPlayerDeskIdForLevel(gameState.level);
    for (const dept of DEPARTMENT_IDS) {
      const desks = DEPARTMENT_DESKS[dept];
      let occupied = 0;
      for (const d of desks) {
        if (deskRoster[d.id] || d.id === playerDeskId) {
          occupied++;
        }
      }
      out[dept] = {occupied, total: desks.length};
    }
    return out;
  }, [deskRoster, gameState.level]);

  const globalHeadcount = useMemo(() => {
    let occupied = 0;
    let total = 0;
    for (const dept of DEPARTMENT_IDS) {
      occupied += deptHeadcounts[dept].occupied;
      total += deptHeadcounts[dept].total;
    }
    return {occupied, total};
  }, [deptHeadcounts]);

  const currentLevelCfg = useMemo(
    () => getLevelConfig(gameState.level),
    [gameState.level],
  );
  const allLevelTasks = levelTasks;
  const unlockedWaveTasks = useMemo(
    () =>
      allLevelTasks.filter((t) =>
        isTaskUnlocked(t, allLevelTasks, taskRuntime),
      ),
    [allLevelTasks, taskRuntime],
  );

  const activeStepInfos = useMemo(() => {
    const list: TaskStepInfo[] = [];
    for (const t of unlockedWaveTasks) {
      const info = computeTaskStepInfo(
        t,
        taskRuntime,
        gameState.level,
        sopAuditState,
      );
      if (info) list.push(info);
    }
    list.sort((a, b) => b.priority - a.priority);
    return list;
  }, [unlockedWaveTasks, taskRuntime, gameState.level, sopAuditState]);

  const activeSopAuditTask = useMemo(() => {
    if (!sopAuditState) return null;
    return (
      unlockedWaveTasks.find(
        (t): t is Extract<PracticalTaskDef, {kind: 'sop_audit'}> =>
          t.kind === 'sop_audit' && t.id === sopAuditState.taskId,
      ) ?? null
    );
  }, [unlockedWaveTasks, sopAuditState]);

  // If wave 2 unlocks an SOP Audit for the room the player is already standing in, activate it cleanly
  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    const sopTask = unlockedWaveTasks.find(
      (t): t is Extract<PracticalTaskDef, {kind: 'sop_audit'}> =>
        t.kind === 'sop_audit' && t.department === currentRoom,
    );
    if (sopTask && sopAuditRef.current?.taskId !== sopTask.id) {
      const maxTime = Math.round(
        sopTask.durationSec * (assistOnRef.current ? 1.25 : 1),
      );
      const freshSop: SopAuditRuntimeState = {
        taskId: sopTask.id,
        department: sopTask.department,
        departmentLabel: sopTask.departmentLabel,
        timeLeft: maxTime,
        maxTime,
        expired: false,
        inspectedIds: [],
        verifiedIds: [],
        lastFeedback: null,
      };
      sopAuditRef.current = freshSop;
      setSopAuditState(freshSop);
      setIsSopClipboardCollapsed(false);
      lastSopTickSecRef.current = 999;
    }
  }, [gameState.status, unlockedWaveTasks, currentRoom]);

  const handleMarkSopCriterion = useCallback(
    (criterion: SopAuditCriterion, markPassed: boolean) => {
      const cur = sopAuditRef.current;
      if (!cur) return;
      if (cur.expired && difficultyRef.current !== 'hard') return;
      if (!cur.inspectedIds.includes(criterion.id)) return;
      if (cur.verifiedIds.includes(criterion.id)) return;

      gameAudio.playMeleePunch();
      if (markPassed === criterion.passesSop) {
        gameAudio.playCoinPickup();
        const nextVerified = [...cur.verifiedIds, criterion.id];
        if (nextVerified.length >= 3) {
          const levelNum = gameStateRef.current.level;
          const allTasks = getTasksForLevel(levelNum, careerModeRef.current);
          const task = allTasks.find((tk) => tk.id === cur.taskId);
          const wasOverdue =
            (taskRuntimeRef.current.taskAttemptStatus[cur.taskId] ??
              'first_attempt') === 'pending_overdue';
          const hadHardMistake =
            difficultyRef.current === 'hard' &&
            Boolean(miniGameMistakeMapRef.current[cur.taskId] || cur.expired);
          sopAuditRef.current = null;
          setSopAuditState(null);
          lastSopTickSecRef.current = 999;
          if (wasOverdue || hadHardMistake) {
            gameAudio.playConfirmSelect();
          } else {
            gameAudio.playPowerupChime();
          }
          if (task) {
            markTaskCompleted(
              task,
              230,
              'SOP Audit Complete! +8% Trust • +4% Accuracy',
              hadHardMistake,
            );
            if (!wasOverdue && !hadHardMistake) {
              showTimedBanner(
                `${cur.departmentLabel} SOP Audit Complete! +8% Trust • +4% Accuracy`,
              );
            }
          }
          return;
        }
        const updated: SopAuditRuntimeState = {
          ...cur,
          verifiedIds: nextVerified,
          lastFeedback: {
            text: `✓ Recorded ${criterion.label} (${nextVerified.length}/3)! Inspect next station.`,
            good: true,
          },
        };
        sopAuditRef.current = updated;
        setSopAuditState(updated);
      } else {
        gameAudio.playErrorBuzz();
        const isHard = difficultyRef.current === 'hard';
        if (isHard) {
          markPopupMistakeLocked(cur.taskId);
          handleHardModeCriticalMistake(
            'trust',
            'Wrong SOP Compliance Audit Decision',
          );
        }
        const hint = criterion.passesSop
          ? `Finding shows ${criterion.label} passes SOP — click PASSED ✓!${isHard ? ' (-20% Trust Hard Mode!)' : ''}`
          : `Violation found on ${criterion.label} — click FLAGGED ⚑!${isHard ? ' (-20% Trust Hard Mode!)' : ''}`;
        const updated: SopAuditRuntimeState = {
          ...cur,
          lastFeedback: {text: hint, good: false},
        };
        sopAuditRef.current = updated;
        setSopAuditState(updated);
      }
    },
    [
      handleHardModeCriticalMistake,
      markPopupMistakeLocked,
      markTaskCompleted,
      showTimedBanner,
    ],
  );

  const handleRetrySopAudit = useCallback(() => {
    const cur = sopAuditRef.current;
    if (!cur) return;
    gameAudio.playConfirmSelect();
    const restarted: SopAuditRuntimeState = {
      ...cur,
      timeLeft: cur.maxTime,
      expired: false,
      inspectedIds: [],
      verifiedIds: [],
      lastFeedback: {
        text: '60s SOP Audit restarted! Walk to the 3 glowing stations to INSPECT.',
        good: true,
      },
    };
    sopAuditRef.current = restarted;
    setSopAuditState(restarted);
    lastSopTickSecRef.current = 999;
    setIsSopClipboardCollapsed(false);
  }, []);

  const taskCountsByRoom = useMemo(() => {
    const counts: Record<RoomId, number> = {
      reception: 0,
      hr: 0,
      it: 0,
      finance: 0,
      sales: 0,
      boardroom: 0,
    };
    for (const info of activeStepInfos) {
      counts[info.room] = (counts[info.room] ?? 0) + 1;
    }
    return counts;
  }, [activeStepInfos]);

  const primaryStepInfo = activeStepInfos[0] ?? null;
  const primaryStepInfoRef = useRef(primaryStepInfo);
  primaryStepInfoRef.current = primaryStepInfo;
  const tasksDoneCount = taskRuntime.completedIds.length;
  const totalTasksThisLevel = allLevelTasks.length;
  const allTasksCompletedThisLevel =
    tasksDoneCount >= totalTasksThisLevel && totalTasksThisLevel > 0;
  const thresholdVal = getConfig('promotionKpiThreshold');
  const allKpisAboveThreshold =
    kpis.happiness > thresholdVal &&
    kpis.budget > thresholdVal &&
    kpis.trust > thresholdVal;
  const canPromoteNow =
    gameState.status === 'PLAYING' &&
    allTasksCompletedThisLevel &&
    allKpisAboveThreshold;
  const tasksOutsideCurrentRoom = Object.entries(taskCountsByRoom).reduce(
    (acc, [r, c]) => (r !== currentRoom ? acc + c : acc),
    0,
  );

  const nextRankTitle =
    gameState.level < TOTAL_LEVELS
      ? getLevelConfig(gameState.level + 1).rankTitle
      : 'CHRO Victory';

  const levelPolicyTips = useMemo(
    () => getPolicyTipsForLevel(gameState.level),
    [gameState.level],
  );
  const currentPolicyTip =
    levelPolicyTips[policyTipIndex % levelPolicyTips.length] ??
    levelPolicyTips[0];

  // Active Physical Inventory Item (displayed safely in top-left badge cluster — 0px2 overlap with touch corners!)
  const activeInventoryItem = useMemo(() => {
    for (const t of unlockedWaveTasks) {
      if (
        t.kind === 'item_delivery' &&
        taskRuntime.deliveryPickedUp[t.id] &&
        !taskRuntime.completedIds.includes(t.id)
      ) {
        return {
          taskId: t.id,
          itemName: t.itemName,
          icon: t.itemIcon,
          deliverRoomName: ROOM_META[t.deliverRoom].shortName,
        };
      }
    }
    return null;
  }, [unlockedWaveTasks, taskRuntime]);

  const currentChallengeDef = useMemo(
    () => getLevelChallenge(gameState.level),
    [gameState.level],
  );

  // --- LIVE INCIDENT COMPLETION HANDLER ---
  const handleCompleteLiveIncident = useCallback(
    (result: LiveIncidentModalResult) => {
      setActiveIncidentModal(null);
      const p = playerSimRef.current;
      const levelNum = gameStateRef.current.level;
      const mode = careerModeRef.current;

      if (result.type === 'facility_repair') {
        const fac = facilityAlertRef.current;
        facilityAlertRef.current = null;
        setFacilityAlert(null);
        facilityNextSpawnRef.current =
          48 + (facilityRotationRef.current % 3) * 5;
        setEscalationsSolved((c) => c + 1);
        const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
        applyInstantKpiBoost({happiness: 4, budget: 0, trust: 3}, alertPts);
        spawnFloatingWorldText(
          `✓ ${fac?.shortTitle ?? 'Facility'} Fixed!`,
          '#34d399',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
        showTimedBanner(
          `${fac?.title ?? 'Facility Alert'} Resolved! +4% Happy • +3% Trust`,
        );
        return;
      }

      if (result.type === 'manager_workforce') {
        const esc = managerEscalationRef.current;
        const hadHardMistake =
          difficultyRef.current === 'hard' &&
          Boolean(
            result.miniGameMistake ||
              (esc && miniGameMistakeMapRef.current[esc.id]),
          );
        managerEscalationRef.current = null;
        setManagerEscalation(null);
        characterRegistryRef.current.releaseSlotsByPrefix('live_mgr:');
        peopleNextSpawnRef.current = 44 + (managerRotationRef.current % 3) * 5;
        setEscalationsSolved((c) => c + 1);

        if (esc) {
          // Fill a real pulsing VACANT desk in that department (updating live Headcount!)
          const roster = deskRosterRef.current;
          const deptDesks = DEPARTMENT_DESKS[esc.targetDept];
          const vacantDesk =
            deptDesks.find(
              (d) => !roster[d.id] && !d.playerRankSlot && !d.isCabin,
            ) ?? deptDesks.find((d) => !roster[d.id] && !d.playerRankSlot);
          if (vacantDesk) {
            const nextRoster: Record<string, DeskOccupantRecord> = {
              ...roster,
              [vacantDesk.id]: {
                name: esc.candidateName,
                role: esc.candidateRole,
                department: esc.targetDept,
                spriteId: esc.candidateSpriteId,
                characterId: esc.candidateCharacterId,
                hiredByPlayer: true,
              },
            };
            deskRosterRef.current = nextRoster;
            setDeskRoster(nextRoster);
            setTotalHiresSeated((c) => c + 1);
          }

          if (hadHardMistake) {
            showClearOutcomeToast('mistake');
            spawnFloatingWorldText(
              '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
              '#fbbf24',
              p.x,
              p.y - getConfig('assetPlayerHeight') - 46,
            );
          } else if (result.withinBudget) {
            const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
            applyInstantKpiBoost({happiness: 0, budget: 6, trust: 6}, alertPts);
            spawnFloatingWorldText(
              `★ ${esc.candidateName} Hired (${result.offerLpa?.toFixed(1)} LPA)!`,
              '#34d399',
              p.x,
              p.y - getConfig('assetPlayerHeight') - 46,
            );
            showTimedBanner(
              `${ROOM_META[esc.targetDept].shortName} Seat Filled Within Budget! +6% Budget • +6% Trust`,
            );
          } else {
            const overPenalty = difficultyRef.current === 'hard' ? -12 : -4;
            const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
            applyInstantKpiBoost(
              {happiness: 0, budget: overPenalty, trust: 4},
              alertPts,
            );
            spawnFloatingWorldText(
              `Hired Over Budget (${overPenalty}% Budget)`,
              '#fbbf24',
              p.x,
              p.y - getConfig('assetPlayerHeight') - 46,
            );
            showTimedBanner(
              `${ROOM_META[esc.targetDept].shortName} Seat Filled Over Budget (${overPenalty}% Budget Trade-Off)`,
            );
          }
        }
        rebuildRoomNpcs(
          currentRoomRef.current,
          levelNum,
          taskRuntimeRef.current,
          mode,
        );
        return;
      }

      if (result.type === 'manager_coaching') {
        const esc = managerEscalationRef.current;
        const hadHardMistake =
          difficultyRef.current === 'hard' &&
          Boolean(
            result.miniGameMistake ||
              (esc && miniGameMistakeMapRef.current[esc.id]),
          );
        managerEscalationRef.current = null;
        setManagerEscalation(null);
        characterRegistryRef.current.releaseSlotsByPrefix('live_mgr:');
        if (followingNpcRef.current?.taskKind === 'manager_coaching') {
          followingNpcRef.current = null;
        }
        peopleNextSpawnRef.current = 44 + (managerRotationRef.current % 3) * 5;
        setEscalationsSolved((c) => c + 1);
        if (hadHardMistake) {
          showClearOutcomeToast('mistake');
          spawnFloatingWorldText(
            '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
            '#fbbf24',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          return;
        }
        const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
        applyInstantKpiBoost({happiness: 0, budget: 4, trust: 6}, alertPts, true);
        spawnFloatingWorldText(
          `✓ Coaching Complete: ${esc?.employeeName ?? 'Employee'}!`,
          '#34d399',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
        showTimedBanner(
          'Coaching & PIP Check Complete! +6% Trust • +4% Accuracy',
        );
        return;
      }

      if (result.type === 'complaint_mediation') {
        const cmp = employeeComplaintRef.current;
        const hadHardMistake =
          difficultyRef.current === 'hard' &&
          Boolean(
            result.miniGameMistake ||
              (cmp && miniGameMistakeMapRef.current[cmp.id]),
          );
        employeeComplaintRef.current = null;
        setEmployeeComplaint(null);
        characterRegistryRef.current.releaseSlotsByPrefix('live_cmp:');
        if (followingNpcRef.current?.taskKind === 'complaint_mediation') {
          followingNpcRef.current = null;
        }
        peopleNextSpawnRef.current =
          44 + (complaintRotationRef.current % 3) * 5;
        setEscalationsSolved((c) => c + 1);
        if (hadHardMistake) {
          showClearOutcomeToast('mistake');
          spawnFloatingWorldText(
            '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
            '#fbbf24',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          return;
        }
        const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
        applyInstantKpiBoost({happiness: 6, budget: 0, trust: 5}, alertPts);
        spawnFloatingWorldText(
          `✓ Respect Mediation Resolved (${cmp?.employeeName ?? 'Staff'})!`,
          '#34d399',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
        showTimedBanner(
          'Workplace Respect Mediation Resolved! +6% Happy • +5% Trust',
        );
        return;
      }

      if (result.type === 'complaint_benefits') {
        const cmp = employeeComplaintRef.current;
        const hadHardMistake =
          difficultyRef.current === 'hard' &&
          Boolean(
            result.miniGameMistake ||
              (cmp && miniGameMistakeMapRef.current[cmp.id]),
          );
        employeeComplaintRef.current = null;
        setEmployeeComplaint(null);
        characterRegistryRef.current.releaseSlotsByPrefix('live_cmp:');
        peopleNextSpawnRef.current =
          44 + (complaintRotationRef.current % 3) * 5;
        setEscalationsSolved((c) => c + 1);
        if (hadHardMistake) {
          showClearOutcomeToast('mistake');
          spawnFloatingWorldText(
            '✓ Mini-Game Cleared (0 Reward — Mistake Made)',
            '#fbbf24',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          return;
        }
        const alertPts = difficultyRef.current === 'hard' ? 1200 : 800;
        applyInstantKpiBoost({happiness: 6, budget: 4, trust: 0}, alertPts, true);
        spawnFloatingWorldText(
          `✓ Benefit Slip Approved (${cmp?.ticketRef ?? 'Ticket'})!`,
          '#34d399',
          p.x,
          p.y - getConfig('assetPlayerHeight') - 46,
        );
        showTimedBanner(
          'Benefit Verification Approved! +6% Happy • +4% Accuracy',
        );
      }
    },
    [
      applyInstantKpiBoost,
      rebuildRoomNpcs,
      showClearOutcomeToast,
      showTimedBanner,
      spawnFloatingWorldText,
    ],
  );

  // Pulsing Incident Badges Map for BuildingMapModal
  const incidentAlertsByRoom = useMemo(() => {
    const out: Partial<Record<RoomId, RoomIncidentBadge[]>> = {};
    const add = (r: RoomId, badge: RoomIncidentBadge) => {
      out[r] = [...(out[r] ?? []), badge];
    };
    if (facilityAlert) {
      add(facilityAlert.room, {
        type: 'facility',
        label: facilityAlert.shortTitle,
        timeLeft: facilityAlert.timeLeft,
      });
    }
    if (managerEscalation) {
      add('hr', {
        type: 'manager',
        label:
          managerEscalation.phase === 'mediation'
            ? 'Coaching (Mediation)'
            : 'Manager Escalation',
        timeLeft: managerEscalation.timeLeft,
      });
    }
    if (employeeComplaint) {
      add('hr', {
        type: 'complaint',
        label:
          employeeComplaint.phase === 'mediation'
            ? 'Mediation Room'
            : employeeComplaint.phase === 'terminal'
              ? 'Benefit Approval (ATS)'
              : 'Walk-In Complaint',
        timeLeft: employeeComplaint.timeLeft,
      });
    }
    return out;
  }, [facilityAlert, managerEscalation, employeeComplaint]);

  // Helper: convert live canvas CSS pointer coords -> exact world coordinates
  const screenToWorld = (sx: number, sy: number) => {
    const cam = cameraRef.current;
    const {width: viewW, height: viewH} = viewportRef.current;
    const effZoom = Math.max(0.25, cam.zoom);
    return {
      x: cam.x + (sx - viewW / 2) / effZoom,
      y: cam.y + (sy - viewH / 2) / effZoom,
    };
  };

  // =========================================================================
  // 60 FPS SIMULATION UPDATE LOOP
  // =========================================================================
  const update = (dt: number) => {
    animClockRef.current += dt;

    // Room Transition State Machine
    const tr = roomTransitionRef.current;
    if (tr.doorCooldown > 0) tr.doorCooldown = Math.max(0, tr.doorCooldown - dt);
    if (tr.phase === 'out') {
      tr.alpha = Math.min(1, tr.alpha + dt * 6.5);
      if (tr.alpha >= 1 && tr.targetRoom) {
        const dest = tr.targetRoom;
        tr.targetRoom = null;
        tr.phase = 'in';
        commitRoomSwitch(dest, tr.arriveX, tr.arriveY);
      }
      return;
    } else if (tr.phase === 'in') {
      tr.alpha = Math.max(0, tr.alpha - dt * 6.5);
      if (tr.alpha <= 0) tr.phase = 'none';
    }

    // Update Confetti
    if (confettiRef.current.length > 0) {
      confettiRef.current = confettiRef.current
        .map((c) => ({
          ...c,
          x: c.x + c.vx * dt,
          y: c.y + c.vy * dt,
          vy: c.vy + 310 * dt,
          vx: c.vx * (1 - 0.35 * dt),
          rotation: c.rotation + c.vRot * dt,
          ttl: c.ttl - dt,
        }))
        .filter((c) => c.ttl > 0);
    }

    // Update Gold Sparkles
    if (goldSparklesRef.current.length > 0) {
      goldSparklesRef.current = goldSparklesRef.current
        .map((s) => ({
          ...s,
          x: s.x + s.vx * dt,
          y: s.y + s.vy * dt,
          vy: s.vy + 140 * dt,
          vx: s.vx * (1 - 1.2 * dt),
          ttl: s.ttl - dt,
        }))
        .filter((s) => s.ttl > 0);
    }

    const levelNum = gameStateRef.current.level;
    const roomId = currentRoomRef.current;
    const layout = getRoomLayout(roomId, levelNum);

    // Coffee Steam Particles
    const coffeeProp = layout.props.find(
      (pr) => pr.interactiveType === 'coffee',
    );
    if (coffeeProp) {
      steamSpawnTimerRef.current += dt;
      const steamInterval = coffeeUsedRef.current ? 0.55 : 0.22;
      if (steamSpawnTimerRef.current >= steamInterval) {
        steamSpawnTimerRef.current = 0;
        const {w, h} = getPropDimensions(
          coffeeProp.assetKey,
          coffeeProp.scale ?? 1,
        );
        const maxTtl = 1.2 + Math.random() * 0.7;
        steamRef.current.push({
          x: coffeeProp.x + w * 0.58 + (Math.random() - 0.5) * 14,
          y: coffeeProp.y + h * 0.28,
          vx: (Math.random() - 0.5) * 8,
          vy: -(16 + Math.random() * 14),
          r: 3.5 + Math.random() * 4,
          ttl: maxTtl,
          maxTtl,
        });
      }
    }
    if (steamRef.current.length > 0) {
      steamRef.current = steamRef.current
        .map((s) => ({
          ...s,
          x:
            s.x +
            s.vx * dt +
            Math.sin(animClockRef.current * 4 + s.y * 0.05) * 5 * dt,
          y: s.y + s.vy * dt,
          r: s.r + 3.2 * dt,
          ttl: s.ttl - dt,
        }))
        .filter((s) => s.ttl > 0);
    }

    if (floatingTextsRef.current.length > 0) {
      floatingTextsRef.current = floatingTextsRef.current
        .map((ft) =>
          ft.delay > 0
            ? {...ft, delay: ft.delay - dt}
            : {...ft, y: ft.y - 44 * dt, ttl: ft.ttl - dt},
        )
        .filter((ft) => ft.ttl > 0);
    }

    if (shakeTimerRef.current > 0)
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
    if (zoomPulseRef.current > 0)
      zoomPulseRef.current = Math.max(0, zoomPulseRef.current - dt * 1.4);

    // Auto-adaptive base zoom + player zoom multiplier + exact room-bound clamping & centering!
    const cam = cameraRef.current;
    const p = playerSimRef.current;
    const {width: viewW, height: viewH} = viewportRef.current;
    const baseZoom = computeAdaptiveBaseZoom(viewW, viewH, layout);
    const targetEffZoom = baseZoom * cam.targetZoom;
    cam.zoom = approach(cam.zoom, targetEffZoom, 9, dt);
    const effZoom = Math.max(0.25, cam.zoom);
    const halfViewW = viewW / (2 * effZoom);
    const halfViewH = viewH / (2 * effZoom);
    const targetCamX =
      layout.worldWidth <= halfViewW * 2
        ? layout.worldWidth / 2
        : clamp(p.x, halfViewW, layout.worldWidth - halfViewW);
    const targetCamY =
      layout.worldHeight <= halfViewH * 2
        ? layout.worldHeight / 2
        : clamp(p.y, halfViewH, layout.worldHeight - halfViewH);
    cam.x = approach(cam.x, targetCamX, 9.5, dt);
    cam.y = approach(cam.y, targetCamY, 9.5, dt);

    if (gameStateRef.current.status !== 'PLAYING') return;

    // --- HARD MODE MASTER LEVEL TIMER & PER-TASK WAVE TIMERS ---
    const isHardClockPaused =
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isBuildingMapOpen ||
      pendingAppraisal !== null ||
      lifeLostModalRef.current !== null ||
      roleBriefingRef.current !== null;

    if (difficultyRef.current === 'hard' && !isHardClockPaused) {
      // 1) Master Level Timer (ticks during walking & active play; pauses on Pause/Map/Appraisal/Warning)
      if (masterTimerRef.current > 0) {
        const prevCeil = Math.ceil(masterTimerRef.current);
        masterTimerRef.current = Math.max(0, masterTimerRef.current - dt);
        const nextCeil = Math.ceil(masterTimerRef.current);

        // Subtle Web Audio warning beep under 60s (every 5s from 60..15, every 1s from 10..1)
        if (
          masterTimerRef.current > 0 &&
          nextCeil <= 60 &&
          nextCeil >= 1 &&
          nextCeil < lastMasterBeepSecRef.current &&
          (nextCeil <= 10 || nextCeil % 5 === 0)
        ) {
          lastMasterBeepSecRef.current = nextCeil;
          gameAudio.playTone({
            type: 'sine',
            freq: nextCeil <= 10 ? 920 : 760,
            freqTo: nextCeil <= 10 ? 680 : 600,
            dur: 0.06,
            gain: 0.055,
          });
        }

        if (masterTimerRef.current <= 0) {
          setMasterTimerSec(0);
          handleHardModeLifeLost('Master Level Timer Expired (00:00)');
          return;
        }

        masterTimerSyncRef.current += dt;
        if (nextCeil !== prevCeil || masterTimerSyncRef.current >= 0.2) {
          masterTimerSyncRef.current = 0;
          setMasterTimerSec(masterTimerRef.current);
        }
      }

      // 2) Active Wave Per-Task Countdown Timers (ALL 10 tasks in Hard Mode!)
      const levelTasksHard = getTasksForLevel(levelNum, careerModeRef.current);
      const rtHard = taskRuntimeRef.current;
      const timersMap = taskTimersRef.current;
      let anyTaskTimerMutated = false;
      let forceTaskTimerSync = false;

      for (const tk of levelTasksHard) {
        if (rtHard.completedIds.includes(tk.id)) continue;
        if (!isTaskUnlocked(tk, levelTasksHard, rtHard)) continue;
        const entry = timersMap[tk.id];
        if (!entry || entry.expired) continue;

        // Avoid double-ticking while a popup mini-game modal or specialized timer is active for this task
        const hasActiveInternalModalTimer =
          activeStationRef.current?.taskId === tk.id;
        const hasActiveExitTimer =
          tk.kind === 'exit_offboarding' &&
          exitTimerRef.current?.taskId === tk.id;
        const hasActiveSopTimer =
          tk.kind === 'sop_audit' && sopAuditRef.current?.taskId === tk.id;
        if (
          hasActiveInternalModalTimer ||
          hasActiveExitTimer ||
          hasActiveSopTimer
        ) {
          continue;
        }

        const prevSec = Math.ceil(entry.left);
        entry.left = Math.max(0, entry.left - dt);
        const nextSec = Math.ceil(entry.left);
        anyTaskTimerMutated = true;
        if (nextSec !== prevSec) forceTaskTimerSync = true;

        if (entry.left <= 0) {
          entry.expired = true;
          forceTaskTimerSync = true;
          markTaskOverdue(tk.id);
        }
      }

      if (anyTaskTimerMutated) {
        taskTimersSyncRef.current += dt;
        if (forceTaskTimerSync || taskTimersSyncRef.current >= 0.25) {
          taskTimersSyncRef.current = 0;
          setTaskTimers(
            Object.fromEntries(
              Object.entries(timersMap).map(([k, v]) => [k, {...v}]),
            ),
          );
        }
      }
    }

    // --- SYNCHRONIZED 50s EXIT OFFBOARDING CLEARANCE TIMER ---
    // Ticks across HR -> IT -> Finance AND inside Exit step modals; pauses cleanly on Pause / Map / Appraisal / Warning!
    const isExitTimerPaused =
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isBuildingMapOpen ||
      pendingAppraisal !== null ||
      lifeLostModalRef.current !== null;
    if (!isExitTimerPaused && exitTimerRef.current && !exitTimerRef.current.expired) {
      const et = exitTimerRef.current;
      const prevCeil = Math.ceil(et.timeLeft);
      et.timeLeft = Math.max(0, et.timeLeft - dt);
      const nextCeil = Math.ceil(et.timeLeft);
      if (
        et.timeLeft > 0 &&
        nextCeil <= 7 &&
        nextCeil >= 1 &&
        nextCeil < lastExitTickSecRef.current
      ) {
        lastExitTickSecRef.current = nextCeil;
        gameAudio.playTone({
          type: 'sine',
          freq: nextCeil <= 3 ? 880 : 720,
          freqTo: nextCeil <= 3 ? 640 : 560,
          dur: 0.05,
          gain: 0.05,
        });
      }
      if (et.timeLeft <= 0) {
        et.expired = true;
        if (
          difficultyRef.current === 'hard' &&
          activeStationRef.current?.taskId === et.taskId
        ) {
          handleHardModePopupTimeout(et.taskId);
        } else {
          markTaskOverdue(et.taskId, 'trust');
        }
        setExitTimerState({...et});
      } else {
        exitTimerSyncRef.current += dt;
        if (nextCeil !== prevCeil || exitTimerSyncRef.current >= 0.1) {
          exitTimerSyncRef.current = 0;
          setExitTimerState({...et});
        }
      }
    }

    // --- FLOATING 60s DEPARTMENT SOP AUDIT TIMER ---
    const isSopTimerPaused =
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isBuildingMapOpen ||
      activeStation !== null ||
      pendingAppraisal !== null ||
      lifeLostModalRef.current !== null ||
      roleBriefingRef.current !== null;
    if (
      !isSopTimerPaused &&
      sopAuditRef.current &&
      !sopAuditRef.current.expired
    ) {
      const sa = sopAuditRef.current;
      const prevCeil = Math.ceil(sa.timeLeft);
      sa.timeLeft = Math.max(0, sa.timeLeft - dt);
      const nextCeil = Math.ceil(sa.timeLeft);
      if (
        sa.timeLeft > 0 &&
        nextCeil <= 9 &&
        nextCeil >= 1 &&
        nextCeil < lastSopTickSecRef.current
      ) {
        lastSopTickSecRef.current = nextCeil;
        gameAudio.playTone({
          type: 'sine',
          freq: nextCeil <= 3 ? 880 : 720,
          freqTo: nextCeil <= 3 ? 640 : 560,
          dur: 0.05,
          gain: 0.05,
        });
      }
      if (sa.timeLeft <= 0) {
        sa.expired = true;
        if (difficultyRef.current === 'hard') {
          handleHardModePopupTimeout(sa.taskId);
        } else {
          markTaskOverdue(sa.taskId, 'trust');
        }
        setIsSopClipboardCollapsed(false);
        setSopAuditState({...sa});
      } else {
        sopAuditSyncRef.current += dt;
        if (nextCeil !== prevCeil || sopAuditSyncRef.current >= 0.15) {
          sopAuditSyncRef.current = 0;
          setSopAuditState({...sa});
        }
      }
    }

    // --- SYSTEM B: PAUSE-SAFE CHALLENGE TIMER, PATIENCE & CRISIS DRAIN ---
    // Pauses cleanly whenever Pause Menu, Map, Appraisal Letter, Live Incident Modal, or a Station Mini-Game Modal is open!
    const isPauseOrMapOpen =
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isBuildingMapOpen ||
      activeStation !== null ||
      pendingAppraisal !== null ||
      activeIncidentModalRef.current !== null ||
      lifeLostModalRef.current !== null ||
      roleBriefingRef.current !== null;

    // --- LIVE OFFICE INCIDENT & ESCALATION TICKER (100% PAUSE-SAFE!) ---
    if (!isPauseOrMapOpen) {
      const levelTasksNow = getTasksForLevel(levelNum, careerModeRef.current);
      const allLvlTasksDone =
        levelTasksNow.length > 0 &&
        taskRuntimeRef.current.completedIds.length >= levelTasksNow.length;
      let incidentDirty = false;
      let incidentForceSync = false;

      // 1) Live Facility Alert (45s Countdown, -1% Happy every 5s, -6% Happy on expiry)
      const fac = facilityAlertRef.current;
      if (fac) {
        const prevSec = Math.ceil(fac.timeLeft);
        fac.timeLeft = Math.max(0, fac.timeLeft - dt);
        fac.drainAccum += dt;
        incidentDirty = true;
        if (Math.ceil(fac.timeLeft) !== prevSec) incidentForceSync = true;

        // Every 5 seconds: drain -1% Happy (Easy) or -3% Happy (Hard Mode 3x)!
        if (fac.drainAccum >= 5.0 && fac.timeLeft > 0) {
          fac.drainAccum -= 5.0;
          const drainAmt = difficultyRef.current === 'hard' ? -3 : -1;
          applyInstantKpiBoost({happiness: drainAmt, budget: 0, trust: 0}, 0);
        }

        if (fac.timeLeft <= 0) {
          const missedTitle = fac.shortTitle;
          facilityAlertRef.current = null;
          setFacilityAlert(null);
          facilityNextSpawnRef.current =
            48 + (facilityRotationRef.current % 3) * 5;
          const isHard = difficultyRef.current === 'hard';
          const facPenalty = isHard
            ? getHardModeOverduePenalty('facility')
            : {happiness: -6, budget: 0, trust: 0};
          gameAudio.playErrorBuzz();
          shakeTimerRef.current = isHard ? 0.35 : 0.22;
          applyInstantKpiBoost(facPenalty, 0);
          const penText = formatPenaltySummary(facPenalty);
          spawnFloatingWorldText(
            `${penText} (${missedTitle} Expired!)`,
            '#fb7185',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          showTimedBanner(`${missedTitle} Expired! ${penText} Penalty`);
        }
      } else if (!allLvlTasksDone && challengeRef.current.graceLeft <= 0) {
        facilityNextSpawnRef.current -= dt;
        if (facilityNextSpawnRef.current <= 0) {
          const spawnedFac = createFacilityAlert(
            facilityRotationRef.current++,
            assistOnRef.current,
          );
          facilityAlertRef.current = spawnedFac;
          setFacilityAlert({...spawnedFac});
          gameAudio.playTone({
            type: 'triangle',
            freq: 660,
            freqTo: 880,
            dur: 0.14,
            gain: 0.08,
          });
          spawnFloatingWorldText(
            `⚠️ ${spawnedFac.shortTitle}!`,
            '#fbbf24',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 42,
          );
        }
      }

      // 2) Timed Manager Escalation (60s) OR Employee Walk-In Complaint (50s) — max 1 active!
      const mgrEsc = managerEscalationRef.current;
      const empCmp = employeeComplaintRef.current;
      if (mgrEsc) {
        const prevSec = Math.ceil(mgrEsc.timeLeft);
        mgrEsc.timeLeft = Math.max(0, mgrEsc.timeLeft - dt);
        incidentDirty = true;
        if (Math.ceil(mgrEsc.timeLeft) !== prevSec) incidentForceSync = true;
        if (mgrEsc.timeLeft <= 0) {
          const mgrName = mgrEsc.managerName;
          managerEscalationRef.current = null;
          setManagerEscalation(null);
          characterRegistryRef.current.releaseSlotsByPrefix('live_mgr:');
          if (followingNpcRef.current?.taskKind === 'manager_coaching') {
            followingNpcRef.current = null;
          }
          peopleNextSpawnRef.current =
            44 + (managerRotationRef.current % 3) * 5;
          const isHard = difficultyRef.current === 'hard';
          const mgrPenalty = isHard
            ? getHardModeOverduePenalty('trust')
            : {happiness: 0, budget: 0, trust: -6};
          gameAudio.playErrorBuzz();
          shakeTimerRef.current = isHard ? 0.35 : 0.22;
          applyInstantKpiBoost(mgrPenalty, 0);
          const penText = formatPenaltySummary(mgrPenalty);
          spawnFloatingWorldText(
            `${penText} (${mgrName} Left!)`,
            '#fb7185',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          showTimedBanner(`Manager Escalation Expired! ${penText} Penalty`);
          rebuildRoomNpcs(
            currentRoomRef.current,
            levelNum,
            taskRuntimeRef.current,
            careerModeRef.current,
          );
        }
      } else if (empCmp) {
        const prevSec = Math.ceil(empCmp.timeLeft);
        empCmp.timeLeft = Math.max(0, empCmp.timeLeft - dt);
        incidentDirty = true;
        if (Math.ceil(empCmp.timeLeft) !== prevSec) incidentForceSync = true;
        if (empCmp.timeLeft <= 0) {
          const empName = empCmp.employeeName;
          const isMediation = empCmp.kind === 'respect_mediation';
          employeeComplaintRef.current = null;
          setEmployeeComplaint(null);
          characterRegistryRef.current.releaseSlotsByPrefix('live_cmp:');
          if (followingNpcRef.current?.taskKind === 'complaint_mediation') {
            followingNpcRef.current = null;
          }
          peopleNextSpawnRef.current =
            44 + (complaintRotationRef.current % 3) * 5;
          const isHard = difficultyRef.current === 'hard';
          const cmpPenalty = isHard
            ? getHardModeOverduePenalty('facility')
            : isMediation
              ? {happiness: -6, budget: 0, trust: 0}
              : {happiness: 0, budget: 0, trust: -6};
          gameAudio.playErrorBuzz();
          shakeTimerRef.current = isHard ? 0.35 : 0.22;
          applyInstantKpiBoost(cmpPenalty, 0);
          const penText = formatPenaltySummary(cmpPenalty);
          spawnFloatingWorldText(
            `${penText} (${empName} Walked Out!)`,
            '#fb7185',
            p.x,
            p.y - getConfig('assetPlayerHeight') - 46,
          );
          showTimedBanner(`Employee Complaint Timed Out! ${penText}`);
          rebuildRoomNpcs(
            currentRoomRef.current,
            levelNum,
            taskRuntimeRef.current,
            careerModeRef.current,
          );
        }
      } else if (!allLvlTasksDone && challengeRef.current.graceLeft <= 0) {
        peopleNextSpawnRef.current -= dt;
        if (peopleNextSpawnRef.current <= 0) {
          const spawnManager = peopleTurnToggleRef.current % 2 === 0;
          peopleTurnToggleRef.current += 1;
          if (spawnManager) {
            const deptCycle: Array<Exclude<DepartmentId, 'hr'>> = [
              'it',
              'finance',
              'sales',
            ];
            const rot = managerRotationRef.current++;
            const roster = deskRosterRef.current;
            const preferredDept =
              deptCycle.find((d, idx) => {
                const candidate = deptCycle[(rot + idx) % deptCycle.length];
                return DEPARTMENT_DESKS[candidate].some(
                  (desk) => !roster[desk.id] && !desk.playerRankSlot,
                );
              }) ?? deptCycle[rot % deptCycle.length];
            const actualDept =
              DEPARTMENT_DESKS[deptCycle[rot % deptCycle.length]].some(
                (desk) => !roster[desk.id] && !desk.playerRankSlot,
              )
                ? deptCycle[rot % deptCycle.length]
                : preferredDept;

            const spawnedMgr = createManagerEscalation(
              rot,
              actualDept,
              assistOnRef.current,
              characterRegistryRef.current,
            );
            managerEscalationRef.current = spawnedMgr;
            setManagerEscalation({...spawnedMgr});
            gameAudio.playTone({
              type: 'sine',
              freq: 520,
              freqTo: 780,
              dur: 0.16,
              gain: 0.08,
            });
            if (currentRoomRef.current === 'hr') {
              rebuildRoomNpcs(
                'hr',
                levelNum,
                taskRuntimeRef.current,
                careerModeRef.current,
              );
            }
          } else {
            const spawnedCmp = createEmployeeComplaint(
              complaintRotationRef.current++,
              assistOnRef.current,
              characterRegistryRef.current,
            );
            employeeComplaintRef.current = spawnedCmp;
            setEmployeeComplaint({...spawnedCmp});
            gameAudio.playTone({
              type: 'sine',
              freq: 587,
              freqTo: 740,
              dur: 0.16,
              gain: 0.08,
            });
            if (currentRoomRef.current === 'hr') {
              rebuildRoomNpcs(
                'hr',
                levelNum,
                taskRuntimeRef.current,
                careerModeRef.current,
              );
            }
          }
        }
      }

      if (incidentDirty) {
        incidentSyncTimerRef.current += dt;
        if (incidentForceSync || incidentSyncTimerRef.current >= 0.2) {
          incidentSyncTimerRef.current = 0;
          if (facilityAlertRef.current) {
            setFacilityAlert({...facilityAlertRef.current});
          }
          if (managerEscalationRef.current) {
            setManagerEscalation({...managerEscalationRef.current});
          }
          if (employeeComplaintRef.current) {
            setEmployeeComplaint({...employeeComplaintRef.current});
          }
        }
      }
    }

    if (!isPauseOrMapOpen) {
      const ch = challengeRef.current;
      const def = getLevelChallenge(levelNum);
      if (ch.status === 'active' && ch.level === levelNum) {
        let mutated = false;
        let forceSync = false;
        if (ch.graceLeft > 0) {
          const prevGrace = ch.graceLeft;
          ch.graceLeft = Math.max(0, ch.graceLeft - dt);
          mutated = true;
          if (prevGrace > 0 && ch.graceLeft === 0) forceSync = true;
        } else {
          // 1) Universal Live Countdown Timer (Active across ALL 10 Levels: Lv.1-Lv.10!)
          if (ch.maxTime > 0) {
            const prevSec = Math.ceil(ch.timeLeft);
            ch.timeLeft = Math.max(0, ch.timeLeft - dt);
            const nextSec = Math.ceil(ch.timeLeft);
            mutated = true;
            if (nextSec !== prevSec) {
              forceSync = true;
            }
            // Critical (< 10s): gentle once-per-second tick on 9, 8, 7, ..., 1
            if (
              ch.timeLeft > 0 &&
              nextSec <= 9 &&
              nextSec >= 1 &&
              nextSec < lastAlertSecRef.current
            ) {
              lastAlertSecRef.current = nextSec;
              gameAudio.playTone({
                type: 'sine',
                freq: nextSec <= 3 ? 880 : 740,
                freqTo: nextSec <= 3 ? 660 : 580,
                dur: 0.055,
                gain: 0.055,
              });
            }
            if (ch.timeLeft <= 0) {
              triggerChallengeFailure(`Time expired on ${def.name}!`);
            }
          }

          // 2) Lv.2 Double Walk-In Juggle Patience Decay (runs alongside 75s timer; paused in modal)
          if (
            ch.status === 'active' &&
            def.kind === 'double_walkin' &&
            activeStation === null
          ) {
            let expiredName: string | null = null;
            let expiredTid: string | undefined = undefined;
            for (const [tid, entry] of Object.entries(ch.walkInPatience)) {
              if (taskRuntimeRef.current.completedIds.includes(tid)) continue;
              entry.left = Math.max(0, entry.left - dt);
              mutated = true;
              if (entry.left <= 0) {
                expiredName = entry.name;
                expiredTid = tid;
              }
            }
            if (expiredName) {
              triggerChallengeFailure(
                `${expiredName}'s walk-in patience ran out!`,
                expiredTid,
              );
            }
          }

          // 3) Lv.5 55% Budget Freeze Check (runs alongside 90s timer)
          if (
            ch.status === 'active' &&
            def.kind === 'budget_floor' &&
            kpisRef.current.budget < (def.floorPct ?? 55)
          ) {
            triggerChallengeFailure(
              `Budget dropped below the ${def.floorPct ?? 55}% Freeze Floor!`,
            );
          }

          // 4) Lv.8 Walkout Prevention Crisis Happiness Drain (~0.45%/sec, paused while modal open!)
          if (
            ch.status === 'active' &&
            def.kind === 'walkout_crisis' &&
            activeStation === null
          ) {
            walkoutDrainAccumRef.current += (def.drainPerSec ?? 0.45) * dt;
            if (walkoutDrainAccumRef.current >= 1) {
              const drop = Math.floor(walkoutDrainAccumRef.current);
              walkoutDrainAccumRef.current -= drop;
              const prevK = kpisRef.current;
              const nextH = clamp(prevK.happiness - drop, 0, 100);
              const nextK = {...prevK, happiness: nextH};
              kpisRef.current = nextK;
              setKpis(nextK);
              if (nextH <= 0) {
                const crisisCause =
                  'Employee Happiness hit 0% during Walkout Crisis.';
                if (difficultyRef.current === 'hard') {
                  handleHardModeLifeLost(crisisCause);
                } else {
                  setFiredReason(crisisCause);
                  setIsOutOfLivesGameOver(false);
                  setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
                }
              }
            }
          }

          // 5) Lv.9 65% Triple-Metric Tightrope Check (runs alongside 105s timer)
          if (ch.status === 'active' && def.kind === 'triple_floor') {
            const fl = def.floorPct ?? 65;
            const k = kpisRef.current;
            if (k.happiness < fl || k.budget < fl || k.trust < fl) {
              triggerChallengeFailure(
                `A core KPI dipped below the ${fl}% Tightrope Floor!`,
              );
            }
          }
        }

        if (mutated && ch.status === 'active') {
          challengeSyncTimerRef.current += dt;
          if (forceSync || challengeSyncTimerRef.current >= 0.1) {
            challengeSyncTimerRef.current = 0;
            setChallengeState({
              ...ch,
              walkInPatience: Object.fromEntries(
                Object.entries(ch.walkInPatience).map(([k, v]) => [k, {...v}]),
              ),
            });
          }
        }
      }
    }

    if (isModalBlockingRef.current) return;

    const input = inputRef.current;
    const t = touchRef.current;
    const baseRadius = getConfig('interactionRadius');
    const effectiveRadius =
      baseRadius *
      (assistOnRef.current ? getConfig('assistRadiusMultiplier') : 1) *
      (t.usingTouch ? 1.18 : 1);

    // Update Room NPCs (including physical walk-in animation along main corridor!)
    for (const npc of roomNpcsRef.current) {
      if (npc.speechBubbleTimer > 0 && npc.speechBubbleTimer < 900) {
        npc.speechBubbleTimer = Math.max(0, npc.speechBubbleTimer - dt);
        if (npc.speechBubbleTimer === 0) npc.speechBubbleText = null;
      }
      if (npc.isWalkingIn) {
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          npc.x = npc.targetX;
          npc.y = npc.targetY;
          npc.isWalkingIn = false;
        } else {
          const spd = 165;
          npc.x += (dx / dist) * spd * dt;
          npc.y += (dy / dist) * spd * dt;
          npc.facingRight = dx >= 0;
        }
      } else {
        const d = Math.hypot(p.x - npc.x, p.y - npc.y);
        if (d <= effectiveRadius * 1.3 && Math.abs(p.x - npc.x) > 8) {
          npc.facingRight = p.x >= npc.x;
        }
      }
      const desiredAct = getNpcActionKey(npc.spriteId, npc.isWalkingIn);
      if (npc.anim.currentAction !== desiredAct) {
        npc.anim = {currentAction: desiredAct, currentFrame: 0, timer: 0};
      }
      if (npcSpriteRef.current) {
        npc.anim = npcSpriteRef.current.getNextState(npc.anim, dt);
      }
    }

    // Update Following Escort NPC smoothly behind player!
    if (followingNpcRef.current) {
      const fn = followingNpcRef.current;
      if (fn.speechBubbleTimer > 0) {
        fn.speechBubbleTimer = Math.max(0, fn.speechBubbleTimer - dt);
        if (fn.speechBubbleTimer === 0) fn.speechBubbleText = null;
      }
      const dx = p.x - fn.x;
      const dy = p.y - fn.y;
      const dist = Math.hypot(dx, dy);
      const spacing = 54;
      if (dist > spacing + 3) {
        const spd = Math.min(
          getConfig('playerSpeed') * 0.96,
          (dist - spacing) * 6.5,
        );
        const nx = clamp(
          fn.x + (dx / dist) * spd * dt,
          layout.walkBounds.minX,
          layout.walkBounds.maxX,
        );
        const ny = clamp(
          fn.y + (dy / dist) * spd * dt,
          layout.walkBounds.minY,
          layout.walkBounds.maxY,
        );
        if (Math.abs(nx - fn.x) > 0.4) fn.facingRight = nx > fn.x;
        const moved = Math.hypot(nx - fn.x, ny - fn.y);
        fn.x = nx;
        fn.y = ny;
        fn.isMoving = moved / Math.max(dt, 0.001) > 16;
        fn.walkPhase += dt * 11;
      } else {
        fn.isMoving = false;
        if (Math.abs(dx) > 6) fn.facingRight = dx >= 0;
      }
      const desiredFollowAct = getNpcActionKey(fn.spriteId, fn.isMoving);
      if (fn.anim.currentAction !== desiredFollowAct) {
        fn.anim = {currentAction: desiredFollowAct, currentFrame: 0, timer: 0};
      }
      if (npcSpriteRef.current) {
        fn.anim = npcSpriteRef.current.getNextState(fn.anim, dt);
      }
    }

    // Desktop Hover Detection for Props & Occupied Employee Desks (Floating Tooltip!)
    const worldPtr = screenToWorld(input.pointer.x, input.pointer.y);
    let hoveredPropId: string | null = null;
    let hoveredDesk: DeskSeatSpec | null = null;
    if (!t.usingTouch) {
      for (const prop of layout.props) {
        if (!prop.interactiveType) continue;
        const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
        if (
          worldPtr.x >= prop.x - 10 &&
          worldPtr.x <= prop.x + w + 10 &&
          worldPtr.y >= prop.y - 16 &&
          worldPtr.y <= prop.y + h + 10
        ) {
          hoveredPropId = prop.id;
          break;
        }
      }
      if (!hoveredPropId) {
        for (const desk of layout.desks) {
          const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
          if (
            worldPtr.x >= desk.x - 6 &&
            worldPtr.x <= desk.x + w + 6 &&
            worldPtr.y >= desk.y - 26 &&
            worldPtr.y <= desk.y + h + 6
          ) {
            hoveredDesk = desk;
            break;
          }
        }
      }
    }
    hoveredPropIdRef.current = hoveredPropId;
    const nextHoverDeskId = hoveredDesk?.id ?? null;
    if (nextHoverDeskId !== hoveredDeskIdRef.current) {
      hoveredDeskIdRef.current = nextHoverDeskId;
      if (hoveredDesk) {
        const occ = deskRosterRef.current[hoveredDesk.id];
        const isMyDesk = hoveredDesk.id === getPlayerDeskIdForLevel(levelNum);
        if (occ) {
          setActiveDeskTooltip({
            deskId: hoveredDesk.id,
            name: occ.name,
            role: occ.role,
            departmentLabel: ROOM_META[occ.department].name,
            hiredByPlayer: occ.hiredByPlayer,
            legacyRankLevel: occ.legacyRankLevel,
          });
        } else if (isMyDesk) {
          const lvlCfg = getLevelConfig(levelNum);
          setActiveDeskTooltip({
            deskId: hoveredDesk.id,
            name: 'You (Player)',
            role: lvlCfg.rankTitle,
            departmentLabel: `${ROOM_META.hr.name} • ${lvlCfg.workspaceName}`,
            isPlayerDesk: true,
          });
        } else {
          setActiveDeskTooltip(null);
        }
      } else {
        setActiveDeskTooltip(null);
      }
    }

    // Handle Direct Click / Tap in World Space (Doors -> NPCs -> Props -> Desks -> Floor)
    // Uses dedicated pendingCanvasTapRef so fast mobile taps never drop between animation frames!
    const pointerDown = input.pointer.down;
    const queuedTap = pendingCanvasTapRef.current;
    pendingCanvasTapRef.current = null;
    const fallbackTap =
      !queuedTap && pointerDown && !prevPointerDownRef.current && !t.stickActive
        ? {x: input.pointer.x, y: input.pointer.y, isTouch: t.usingTouch}
        : null;
    const activeTap = !t.stickActive ? (queuedTap ?? fallbackTap) : null;
    prevPointerDownRef.current = pointerDown;

    if (activeTap) {
      const tapWorld = screenToWorld(activeTap.x, activeTap.y);
      const px = tapWorld.x;
      const py = tapWorld.y;
      const isTouchTap = activeTap.isTouch || t.usingTouch;
      const zoomComp = 1 / Math.max(0.48, effZoom);
      const tapRadius = isTouchTap
        ? Math.max(getConfig('touchTapAssistRadius'), Math.round(58 * zoomComp))
        : Math.max(76, Math.round(44 * zoomComp));
      const padScale = isTouchTap ? Math.max(24, Math.round(18 * zoomComp)) : 14;

      // 1) Exit Doors
      let clickedDoor: ExitDoor | null = null;
      for (const door of layout.exitDoors) {
        if (
          px >= door.x - padScale &&
          px <= door.x + door.w + padScale &&
          py >= door.y - padScale &&
          py <= door.y + door.h + padScale
        ) {
          clickedDoor = door;
          break;
        }
      }

      // 2) Active / Walk-in NPCs (body, nameplate, and bobbing '!' marker above head)
      let clickedNpc: RoomNpcSim | null = null;
      if (!clickedDoor) {
        let bestD = Infinity;
        for (const npc of roomNpcsRef.current) {
          const d = Math.min(
            Math.hypot(px - npc.x, py - (npc.y - 46)),
            Math.hypot(px - npc.x, py - (npc.y - 108)),
            Math.hypot(px - npc.x, py - (npc.y - 155)),
          );
          if (d <= tapRadius && d < bestD) {
            bestD = d;
            clickedNpc = npc;
          }
        }
      }

      // 3) Interactive Props (body + bobbing '!' marker above prop)
      let clickedProp: OfficeProp | null = null;
      if (!clickedDoor && !clickedNpc) {
        for (const prop of layout.props) {
          if (!prop.interactiveType) continue;
          const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
          if (
            px >= prop.x - padScale &&
            px <= prop.x + w + padScale &&
            py >= prop.y - padScale - 42 &&
            py <= prop.y + h + padScale
          ) {
            clickedProp = prop;
            break;
          }
        }
      }

      // 4) Workstations (Seat Hire at VACANT/Old Desk OR Tap Employee Desk for Tooltip!)
      let clickedDesk: DeskSeatSpec | null = null;
      if (!clickedDoor && !clickedNpc && !clickedProp) {
        const deskPad = isTouchTap ? Math.max(16, Math.round(12 * zoomComp)) : 8;
        for (const desk of layout.desks) {
          const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
          if (
            px >= desk.x - deskPad &&
            px <= desk.x + w + deskPad &&
            py >= desk.y - deskPad - 32 &&
            py <= desk.y + h + deskPad
          ) {
            clickedDesk = desk;
            break;
          }
        }
      }

      if (clickedDoor) {
        const cx = clickedDoor.x + clickedDoor.w / 2;
        const cy = clickedDoor.y + clickedDoor.h / 2;
        if (Math.hypot(p.x - cx, p.y - cy) <= effectiveRadius + 48) {
          requestRoomTransition(
            clickedDoor.targetRoom,
            clickedDoor.arriveX,
            clickedDoor.arriveY,
          );
          return;
        }
        p.walkStuckTimer = 0;
        p.walkTarget = {
          x: clamp(cx, layout.walkBounds.minX, layout.walkBounds.maxX),
          y: clamp(cy, layout.walkBounds.minY, layout.walkBounds.maxY),
          autoDoorId: clickedDoor.id,
        };
      } else if (clickedNpc) {
        if (
          Math.hypot(p.x - clickedNpc.x, p.y - clickedNpc.y) <=
          effectiveRadius + 32
        ) {
          handleInteractNpc(clickedNpc);
          return;
        }
        p.walkStuckTimer = 0;
        p.walkTarget = {
          x: clamp(clickedNpc.x, layout.walkBounds.minX, layout.walkBounds.maxX),
          y: clamp(
            clickedNpc.y + 38,
            layout.walkBounds.minY,
            layout.walkBounds.maxY,
          ),
          autoNpcId: clickedNpc.id,
        };
      } else if (clickedProp) {
        const {w, h} = getPropDimensions(
          clickedProp.assetKey,
          clickedProp.scale ?? 1,
        );
        const cx = clickedProp.x + w / 2;
        const cy = clickedProp.y + h * 0.72;
        if (Math.hypot(p.x - cx, p.y - cy) <= effectiveRadius + 48) {
          handleInteractProp(clickedProp);
          return;
        }
        p.walkStuckTimer = 0;
        const approachY =
          p.y < clickedProp.y
            ? clickedProp.y - 18
            : clickedProp.y + h + 24;
        p.walkTarget = {
          x: clamp(cx, layout.walkBounds.minX, layout.walkBounds.maxX),
          y: clamp(approachY, layout.walkBounds.minY, layout.walkBounds.maxY),
          autoPropId: clickedProp.id,
        };
      } else if (clickedDesk) {
        const {w, h} = getPropDimensions(clickedDesk.assetKey, clickedDesk.scale);
        const cx = clickedDesk.x + w / 2;
        const cy = clickedDesk.y + h * 0.75;
        const isEscortingHire =
          followingNpcRef.current?.taskKind === 'hiring_pipeline' ||
          followingNpcRef.current?.taskKind === 'dept_transfer';
        if (!isEscortingHire && deskRosterRef.current[clickedDesk.id]) {
          handleInteractDesk(clickedDesk);
          return;
        }
        if (Math.hypot(p.x - cx, p.y - cy) <= effectiveRadius + 48) {
          handleInteractDesk(clickedDesk);
          return;
        }
        p.walkStuckTimer = 0;
        const approachY =
          p.y < clickedDesk.y
            ? clickedDesk.y - 16
            : clickedDesk.y + h + 20;
        p.walkTarget = {
          x: clamp(cx, layout.walkBounds.minX, layout.walkBounds.maxX),
          y: clamp(approachY, layout.walkBounds.minY, layout.walkBounds.maxY),
          autoDeskId: clickedDesk.id,
        };
      } else if (
        px >= layout.walkBounds.minX - 60 &&
        px <= layout.walkBounds.maxX + 60 &&
        py >= layout.walkBounds.minY - 60 &&
        py <= layout.walkBounds.maxY + 60
      ) {
        setActiveDeskTooltip(null);
        p.walkStuckTimer = 0;
        p.walkTarget = {
          x: clamp(px, layout.walkBounds.minX, layout.walkBounds.maxX),
          y: clamp(py, layout.walkBounds.minY, layout.walkBounds.maxY),
        };
      }
    }

    // Movement Input: Keyboard (ALWAYS active) + FloatingStick + Tap-to-Walk
    const kbX = (input.actions.right ? 1 : 0) - (input.actions.left ? 1 : 0);
    const kbY = (input.actions.down ? 1 : 0) - (input.actions.up ? 1 : 0);
    let dirX = 0;
    let dirY = 0;

    if (kbX !== 0 || kbY !== 0) {
      const len = Math.hypot(kbX, kbY) || 1;
      dirX = kbX / len;
      dirY = kbY / len;
      p.walkTarget = null;
      p.walkStuckTimer = 0;
    } else if (t.stickActive) {
      const shaped = shapeStick(
        t.stickX,
        t.stickY,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
      dirX = shaped.x;
      dirY = shaped.y;
      if (Math.hypot(dirX, dirY) > 0.05) {
        p.walkTarget = null;
        p.walkStuckTimer = 0;
      }
    } else if (p.walkTarget) {
      // Trigger auto-interact immediately as soon as player enters interaction range of tapped target!
      const wt = p.walkTarget;
      if (wt.autoDoorId) {
        const door = layout.exitDoors.find((d) => d.id === wt.autoDoorId);
        if (!door) {
          p.walkTarget = null;
        } else if (
          Math.hypot(p.x - (door.x + door.w / 2), p.y - (door.y + door.h / 2)) <=
          effectiveRadius + 28
        ) {
          p.walkTarget = null;
          requestRoomTransition(door.targetRoom, door.arriveX, door.arriveY);
          return;
        }
      } else if (wt.autoNpcId) {
        const npc = roomNpcsRef.current.find((n) => n.id === wt.autoNpcId);
        if (!npc) {
          p.walkTarget = null;
        } else {
          wt.x = clamp(npc.x, layout.walkBounds.minX, layout.walkBounds.maxX);
          wt.y = clamp(
            npc.y + 38,
            layout.walkBounds.minY,
            layout.walkBounds.maxY,
          );
          if (Math.hypot(p.x - npc.x, p.y - npc.y) <= effectiveRadius + 22) {
            p.walkTarget = null;
            handleInteractNpc(npc);
            return;
          }
        }
      } else if (wt.autoPropId) {
        const prop = layout.props.find((pr) => pr.id === wt.autoPropId);
        if (!prop) {
          p.walkTarget = null;
        } else {
          const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
          if (
            Math.hypot(p.x - (prop.x + w / 2), p.y - (prop.y + h * 0.72)) <=
            effectiveRadius + 34
          ) {
            p.walkTarget = null;
            handleInteractProp(prop);
            return;
          }
        }
      } else if (wt.autoDeskId) {
        const desk = layout.desks.find((d) => d.id === wt.autoDeskId);
        if (!desk) {
          p.walkTarget = null;
        } else {
          const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
          if (
            Math.hypot(p.x - (desk.x + w / 2), p.y - (desk.y + h * 0.75)) <=
            effectiveRadius + 34
          ) {
            p.walkTarget = null;
            handleInteractDesk(desk);
            return;
          }
        }
      }

      if (p.walkTarget) {
        const dx = p.walkTarget.x - p.x;
        const dy = p.walkTarget.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 22) {
          p.walkTarget = null;
          p.walkStuckTimer = 0;
        } else {
          dirX = dx / dist;
          dirY = dy / dist;
        }
      }
    }

    const speed = getConfig('playerSpeed');
    const isMovingInput = Math.hypot(dirX, dirY) > 0.04;
    const rate = isMovingInput
      ? getConfig('moveAccelRate')
      : getConfig('moveDecelRate');
    p.vx = approach(p.vx, dirX * speed, rate, dt);
    p.vy = approach(p.vy, dirY * speed, rate, dt);
    if (Math.abs(p.vx) > 6) p.facingRight = p.vx > 0;

    // Sliding AABB Collision against Props & Desks (with gentle corner slide during tap-to-walk!)
    const prevPx = p.x;
    const prevPy = p.y;
    const footHalfW = 18;
    const footHalfH = 11;
    let nextX = clamp(
      p.x + p.vx * dt,
      layout.walkBounds.minX,
      layout.walkBounds.maxX,
    );
    let nextY = clamp(
      p.y + p.vy * dt,
      layout.walkBounds.minY,
      layout.walkBounds.maxY,
    );

    const resolveBox = (box: {
      left: number;
      right: number;
      top: number;
      bottom: number;
    }) => {
      if (
        nextX + footHalfW > box.left &&
        nextX - footHalfW < box.right &&
        p.y + footHalfH > box.top &&
        p.y - footHalfH < box.bottom
      ) {
        const cx = (box.left + box.right) / 2;
        const cy = (box.top + box.bottom) / 2;
        nextX = nextX - cx >= 0 ? box.right + footHalfW : box.left - footHalfW;
        // Slide around desk/prop corner smoothly during tap-to-walk
        if (p.walkTarget && Math.abs(p.vy) < speed * 0.45) {
          const slideDir =
            Math.abs(p.walkTarget.y - p.y) > 8
              ? Math.sign(p.walkTarget.y - p.y)
              : p.y >= cy
                ? 1
                : -1;
          nextY = clamp(
            nextY + slideDir * speed * 0.72 * dt,
            layout.walkBounds.minY,
            layout.walkBounds.maxY,
          );
        }
        p.vx = 0;
      }
      if (
        nextX + footHalfW > box.left &&
        nextX - footHalfW < box.right &&
        nextY + footHalfH > box.top &&
        nextY - footHalfH < box.bottom
      ) {
        const cx = (box.left + box.right) / 2;
        const cy = (box.top + box.bottom) / 2;
        nextY = nextY - cy >= 0 ? box.bottom + footHalfH : box.top - footHalfH;
        if (p.walkTarget && Math.abs(p.vx) < speed * 0.45) {
          const slideDir =
            Math.abs(p.walkTarget.x - p.x) > 8
              ? Math.sign(p.walkTarget.x - p.x)
              : p.x >= cx
                ? 1
                : -1;
          nextX = clamp(
            nextX + slideDir * speed * 0.72 * dt,
            layout.walkBounds.minX,
            layout.walkBounds.maxX,
          );
        }
        p.vy = 0;
      }
    };

    for (const prop of layout.props) {
      if (prop.solid) resolveBox(getPropHitbox(prop));
    }
    for (const desk of layout.desks) {
      resolveBox(getDeskHitbox(desk));
    }

    p.x = clamp(nextX, layout.walkBounds.minX, layout.walkBounds.maxX);
    p.y = clamp(nextY, layout.walkBounds.minY, layout.walkBounds.maxY);

    // Stop cleanly if tap-to-walk is briefly blocked against a wall or desk
    if (p.walkTarget) {
      const movedDist = Math.hypot(p.x - prevPx, p.y - prevPy);
      if (movedDist < 22 * dt) {
        p.walkStuckTimer += dt;
        const hasAutoTarget = Boolean(
          p.walkTarget.autoNpcId ||
            p.walkTarget.autoPropId ||
            p.walkTarget.autoDoorId ||
            p.walkTarget.autoDeskId,
        );
        if (p.walkStuckTimer >= (hasAutoTarget ? 0.85 : 0.45)) {
          p.walkTarget = null;
          p.walkStuckTimer = 0;
        }
      } else {
        p.walkStuckTimer = Math.max(0, p.walkStuckTimer - dt * 2);
      }
    }

    // Physical Exit Door Walkthrough
    if (tr.doorCooldown <= 0 && Math.hypot(p.vx, p.vy) > 25) {
      for (const door of layout.exitDoors) {
        if (
          p.x >= door.x - 4 &&
          p.x <= door.x + door.w + 4 &&
          p.y >= door.y - 4 &&
          p.y <= door.y + door.h + 4
        ) {
          requestRoomTransition(door.targetRoom, door.arriveX, door.arriveY);
          return;
        }
      }
    }

    // Player Wardrobe Animation Sync (Male / Female 4-Tier Wardrobe)
    const actualSpeed = Math.hypot(p.vx, p.vy);
    const tier = getPlayerWardrobeTier(levelNum);
    const genderPrefix = playerGenderRef.current === 'female' ? 'female_' : '';
    const desiredAction = `${genderPrefix}${tier}_${actualSpeed > 22 ? 'walk' : 'idle'}`;
    if (p.anim.currentAction !== desiredAction) {
      p.anim = {currentAction: desiredAction, currentFrame: 0, timer: 0};
    }
    if (playerSpriteRef.current) {
      p.anim = playerSpriteRef.current.getNextState(p.anim, dt);
    }

    if (actualSpeed > 22) {
      p.stepTimer += dt;
      if (p.stepTimer >= getConfig('footstepIntervalSec')) {
        p.stepTimer = 0;
        gameAudio.playFootstepWood();
      }
    } else {
      p.stepTimer = getConfig('footstepIntervalSec') * 0.7;
    }

    // Proximity Detection for Interact Button (Seating Desk -> Active Goal Prop -> Active NPC -> Utility Prop -> Door)
    const rt = taskRuntimeRef.current;
    const allTasks =
      levelTasksRef.current.length > 0
        ? levelTasksRef.current
        : getTasksForLevel(levelNum, careerModeRef.current);
    const activeTasks = allTasks.filter((tk) =>
      isTaskUnlocked(tk, allTasks, rt),
    );
    const activePropGoals = new Set<string>();
    let activeSeatDept: DepartmentId | null = null;
    let activeSeatRequireCabin = false;
    let activeReplacementDeskId: string | null = null;

    // Register Live Incident stations as active goal props for proximity & Interact button!
    if (facilityAlertRef.current && facilityAlertRef.current.room === roomId) {
      activePropGoals.add(facilityAlertRef.current.propType);
      if (facilityAlertRef.current.altPropType) {
        activePropGoals.add(facilityAlertRef.current.altPropType);
      }
    }
    if (
      roomId === 'hr' &&
      managerEscalationRef.current?.kind === 'performance_followup' &&
      managerEscalationRef.current.phase === 'mediation'
    ) {
      activePropGoals.add('mediation_room');
    }
    if (
      roomId === 'hr' &&
      employeeComplaintRef.current?.kind === 'respect_mediation' &&
      employeeComplaintRef.current.phase === 'mediation'
    ) {
      activePropGoals.add('mediation_room');
    }
    if (
      roomId === 'hr' &&
      employeeComplaintRef.current?.kind === 'benefits_query' &&
      employeeComplaintRef.current.phase === 'terminal'
    ) {
      activePropGoals.add('ats_terminal');
    }

    for (const tk of activeTasks) {
      if (tk.kind === 'sop_audit' && tk.department === roomId) {
        const verified =
          sopAuditRef.current?.taskId === tk.id
            ? sopAuditRef.current.verifiedIds
            : [];
        for (const crit of tk.criteria) {
          if (!verified.includes(crit.id)) {
            activePropGoals.add(crit.stationProp);
          }
        }
        continue;
      }
      const info = computeTaskStepInfo(tk, rt, levelNum, sopAuditRef.current);
      if (!info || info.room !== roomId) continue;
      if (info.propType) activePropGoals.add(info.propType);
      if (info.seatDeskDept) {
        activeSeatDept = info.seatDeskDept;
        activeSeatRequireCabin = Boolean(info.seatRequireCabin);
      }
      if (info.seatReplacementDeskId)
        activeReplacementDeskId = info.seatReplacementDeskId;
    }

    let closestSeatDesk: DeskSeatSpec | null = null;
    let closestSeatDist = Infinity;
    if (activeSeatDept || activeReplacementDeskId) {
      const hasAnyVacantCabin =
        activeSeatDept && activeSeatRequireCabin
          ? DEPARTMENT_DESKS[activeSeatDept].some(
              (d) => d.isCabin && !deskRosterRef.current[d.id],
            )
          : false;
      for (const desk of layout.desks) {
        const eligible = activeReplacementDeskId
          ? desk.id === activeReplacementDeskId
          : !deskRosterRef.current[desk.id] &&
            desk.department === activeSeatDept &&
            !desk.playerRankSlot &&
            (!activeSeatRequireCabin || !hasAnyVacantCabin || Boolean(desk.isCabin));
        if (!eligible) continue;
        const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
        const d = Math.hypot(p.x - (desk.x + w / 2), p.y - (desk.y + h * 0.72));
        if (d <= effectiveRadius + 38 && d < closestSeatDist) {
          closestSeatDist = d;
          closestSeatDesk = desk;
        }
      }
    }

    let closestGoalProp: OfficeProp | null = null;
    let closestGoalPropDist = Infinity;
    let closestUtilityProp: OfficeProp | null = null;
    let closestUtilityDist = Infinity;
    for (const prop of layout.props) {
      if (!prop.interactiveType) continue;
      const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
      const d = Math.hypot(p.x - (prop.x + w / 2), p.y - (prop.y + h * 0.72));
      if (
        activePropGoals.has(prop.interactiveType) &&
        d <= effectiveRadius + 38 &&
        d < closestGoalPropDist
      ) {
        closestGoalPropDist = d;
        closestGoalProp = prop;
      } else if (
        (prop.interactiveType === 'coffee' ||
          prop.interactiveType === 'cabinet') &&
        d <= effectiveRadius + 24 &&
        d < closestUtilityDist
      ) {
        closestUtilityDist = d;
        closestUtilityProp = prop;
      }
    }

    let closestActionNpc: RoomNpcSim | null = null;
    let closestActionDist = Infinity;
    let closestAmbientNpc: RoomNpcSim | null = null;
    let closestAmbientDist = Infinity;
    for (const npc of roomNpcsRef.current) {
      const d = Math.hypot(p.x - npc.x, p.y - npc.y);
      if (npc.kind !== 'ambient') {
        if (d <= effectiveRadius + 10 && d < closestActionDist) {
          closestActionDist = d;
          closestActionNpc = npc;
        }
      } else if (d <= effectiveRadius * 0.85 && d < closestAmbientDist) {
        closestAmbientDist = d;
        closestAmbientNpc = npc;
      }
    }

    let closestDoor: ExitDoor | null = null;
    let closestDoorDist = Infinity;
    for (const door of layout.exitDoors) {
      const d = Math.hypot(
        p.x - (door.x + door.w / 2),
        p.y - (door.y + door.h / 2),
      );
      if (d <= effectiveRadius + 20 && d < closestDoorDist) {
        closestDoorDist = d;
        closestDoor = door;
      }
    }

    let nextNearby: NearbyTargetInfo | null = null;
    if (closestSeatDesk) {
      nextNearby = {type: 'desk', id: closestSeatDesk.id, label: 'SEAT'};
    } else if (closestGoalProp) {
      const facHit =
        facilityAlertRef.current &&
        facilityAlertRef.current.room === roomId &&
        (closestGoalProp.interactiveType === facilityAlertRef.current.propType ||
          closestGoalProp.interactiveType ===
            facilityAlertRef.current.altPropType);
      nextNearby = {
        type: 'prop',
        id: closestGoalProp.id,
        label: facHit ? 'FIX' : 'OPEN',
      };
    } else if (closestActionNpc) {
      nextNearby = {
        type: 'npc',
        id: closestActionNpc.id,
        label:
          closestActionNpc.kind === 'live_manager_escalation'
            ? 'ESCALATION'
            : closestActionNpc.kind === 'live_employee_complaint'
              ? 'COMPLAINT'
              : closestActionNpc.kind === 'hire_pickup'
                ? 'PICK UP'
                : closestActionNpc.kind === 'tour_wait'
                  ? 'TOUR'
                  : closestActionNpc.kind === 'delivery_pickup'
                    ? 'COLLECT'
                    : closestActionNpc.kind === 'transfer_pickup'
                      ? 'ESCORT'
                      : closestActionNpc.kind === 'visit_witness'
                        ? 'STATEMENT'
                        : 'ASSIST',
      };
    } else if (closestUtilityProp) {
      nextNearby = {
        type: 'prop',
        id: closestUtilityProp.id,
        label:
          closestUtilityProp.interactiveType === 'coffee'
            ? coffeeUsedRef.current
              ? 'COFFEE'
              : 'BREW'
            : 'TIPS',
      };
    } else if (closestDoor) {
      nextNearby = {type: 'door', id: closestDoor.id, label: 'ENTER'};
    } else if (closestAmbientNpc) {
      nextNearby = {type: 'npc', id: closestAmbientNpc.id, label: 'CHAT'};
    }

    const prevNear = lastNearbyTargetRef.current;
    if (
      prevNear?.id !== nextNearby?.id ||
      prevNear?.type !== nextNearby?.type ||
      prevNear?.label !== nextNearby?.label
    ) {
      lastNearbyTargetRef.current = nextNearby;
      setNearbyTarget(nextNearby);
    }

    // Interact Trigger (Keyboard E/Space/Enter OR Touch INTERACT tap)
    const kbInteract = input.actions.confirm || eKeyHeldRef.current;
    const kbJustPressed = kbInteract && !prevInteractKeyRef.current;
    prevInteractKeyRef.current = kbInteract;

    const touchTapped = (t.taps.interact ?? 0) > 0;
    if (touchTapped) t.taps.interact = 0;

    if (kbJustPressed || touchTapped) {
      if (closestSeatDesk) {
        handleInteractDesk(closestSeatDesk);
      } else if (closestGoalProp) {
        handleInteractProp(closestGoalProp);
      } else if (closestActionNpc) {
        handleInteractNpc(closestActionNpc);
      } else if (closestUtilityProp) {
        handleInteractProp(closestUtilityProp);
      } else if (closestDoor) {
        requestRoomTransition(
          closestDoor.targetRoom,
          closestDoor.arriveX,
          closestDoor.arriveY,
        );
      } else if (closestAmbientNpc) {
        handleInteractNpc(closestAmbientNpc);
      } else if (
        taskRuntimeRef.current.completedIds.length >= allTasks.length &&
        allTasks.length > 0
      ) {
        openPromotionAppraisalLetter();
      }
    }
  };

  // =========================================================================
  // CANVAS 2D HIGH-DENSITY DEPARTMENT RENDERER (60 FPS + VIEWPORT CULLING!)
  // =========================================================================
  const draw = (ctx: CanvasRenderingContext2D) => {
    const container = canvasContainerRef.current;
    const viewW =
      container && container.clientWidth > 0
        ? Math.max(240, Math.floor(container.clientWidth))
        : viewportRef.current.width;
    const viewH =
      container && container.clientHeight > 0
        ? Math.max(180, Math.floor(container.clientHeight))
        : viewportRef.current.height;
    if (
      viewportRef.current.width !== viewW ||
      viewportRef.current.height !== viewH
    ) {
      viewportRef.current = {
        width: viewW,
        height: viewH,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      };
    }

    prepareCanvas(ctx, viewW, viewH);
    ctx.clearRect(0, 0, viewW, viewH);

    const levelNum = gameStateRef.current.level;
    const levelCfg = getLevelConfig(levelNum);
    const roomId = currentRoomRef.current;
    const layout = getRoomLayout(roomId, levelNum);
    const rt = taskRuntimeRef.current;
    const roster = deskRosterRef.current;
    const clock = animClockRef.current;
    const cam = cameraRef.current;
    const effZoom = Math.max(0.25, cam.zoom);

    // Active step goals for beacons
    const allTasks =
      levelTasksRef.current.length > 0
        ? levelTasksRef.current
        : getTasksForLevel(levelNum, careerModeRef.current);
    const activeTasks = allTasks.filter((tk) =>
      isTaskUnlocked(tk, allTasks, rt),
    );
    const activePropMap = new Map<string, TaskStepInfo>();
    const roomTaskCounts: Record<RoomId, number> = {
      reception: 0,
      hr: 0,
      it: 0,
      finance: 0,
      sales: 0,
      boardroom: 0,
    };
    let topPriorityStep: TaskStepInfo | null = null;
    let activeSeatDept: DepartmentId | null = null;
    let activeSeatRequireCabin = false;
    let activeReplacementDeskId: string | null = null;

    for (const tk of activeTasks) {
      const info = computeTaskStepInfo(tk, rt, levelNum, sopAuditRef.current);
      if (!info) continue;
      roomTaskCounts[info.room] = (roomTaskCounts[info.room] ?? 0) + 1;
      if (!topPriorityStep || info.priority > topPriorityStep.priority) {
        topPriorityStep = info;
      }
      if (tk.kind === 'sop_audit' && tk.department === roomId) {
        const curAudit =
          sopAuditRef.current?.taskId === tk.id ? sopAuditRef.current : null;
        const verified = curAudit?.verifiedIds ?? [];
        const inspected = curAudit?.inspectedIds ?? [];
        for (const crit of tk.criteria) {
          if (verified.includes(crit.id)) continue;
          const badge = inspected.includes(crit.id) ? 'CLIPBOARD' : 'INSPECT';
          const step: TaskStepInfo = {
            taskId: tk.id,
            room: tk.department,
            propType: crit.stationProp,
            instruction: info.instruction,
            badgeText: badge,
            priority: 11,
          };
          const ex = activePropMap.get(crit.stationProp);
          if (!ex || step.priority >= ex.priority) {
            activePropMap.set(crit.stationProp, step);
          }
        }
        continue;
      }
      if (info.room === roomId) {
        if (info.propType) {
          const ex = activePropMap.get(info.propType);
          if (!ex || info.priority > ex.priority) {
            activePropMap.set(info.propType, info);
          }
        }
        if (info.seatDeskDept) {
          activeSeatDept = info.seatDeskDept;
          activeSeatRequireCabin = Boolean(info.seatRequireCabin);
        }
        if (info.seatReplacementDeskId)
          activeReplacementDeskId = info.seatReplacementDeskId;
      }
    }
    const drawHasVacantCabin =
      activeSeatDept && activeSeatRequireCabin
        ? DEPARTMENT_DESKS[activeSeatDept].some(
            (d) => d.isCabin && !roster[d.id],
          )
        : false;

    // Visible world bounds for 60 FPS culling
    const halfViewW = viewW / (2 * effZoom);
    const halfViewH = viewH / (2 * effZoom);
    const cullMinX = cam.x - halfViewW - 180;
    const cullMaxX = cam.x + halfViewW + 180;
    const cullMinY = cam.y - halfViewH - 180;
    const cullMaxY = cam.y + halfViewH + 180;

    ctx.save();

    // Apply Camera Transform (Centered + Adaptive Smooth Zoom + Promotion Pulse + Shake)
    const pulseScale =
      zoomPulseRef.current > 0
        ? 1 + Math.sin(zoomPulseRef.current * Math.PI) * 0.025
        : 1;
    const shakeX =
      shakeTimerRef.current > 0
        ? (Math.random() - 0.5) * shakeTimerRef.current * 14
        : 0;
    const shakeY =
      shakeTimerRef.current > 0
        ? (Math.random() - 0.5) * shakeTimerRef.current * 14
        : 0;

    ctx.translate(viewW / 2 + shakeX, viewH / 2 + shakeY);
    ctx.scale(effZoom * pulseScale, effZoom * pulseScale);
    ctx.translate(-cam.x, -cam.y);

    // 1. Floor Background Covering Full Room World Space
    const bgImg = assets[layout.bgKey];
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, layout.worldWidth, layout.worldHeight);
    } else {
      ctx.fillStyle = THEME.colors.backdropDark;
      ctx.fillRect(0, 0, layout.worldWidth, layout.worldHeight);
    }

    // 1b. Official IMHR Academy Wall Branding in Reception & Lobby
    if (layout.id === 'reception') {
      ctx.save();
      const signW = 400;
      const signH = 68;
      const signX = Math.round((layout.worldWidth - signW) / 2);
      const signY = 128;

      // Subtle drop shadow + Navy corporate frame
      ctx.shadowColor = 'rgba(9, 25, 32, 0.45)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      drawRoundedRect(ctx, signX, signY, signW, signH, 12);
      ctx.fillStyle = '#14365d';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fcd34d';
      ctx.stroke();

      // Official IMHR Banner or Logo inside the Reception wall sign
      const bannerImg = assets['imhr_banner'];
      const logoImg = assets['imhr_logo'];
      if (bannerImg && bannerImg.complete && bannerImg.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, signX + 4, signY + 4, signW - 8, signH - 8, 9);
        ctx.clip();
        ctx.drawImage(bannerImg, signX + 4, signY + 4, signW - 8, signH - 8);
        ctx.restore();
      } else {
        if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
          ctx.drawImage(logoImg, signX + 12, signY + 10, 54, 54);
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 22px ${THEME.displayFont}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('IMHR ACADEMY', signX + 78, signY + 28);
        ctx.fillStyle = '#5eead4';
        ctx.font = `700 12px ${THEME.displayFont}`;
        ctx.fillText(
          'Innovative Minds HR Academy • www.imhracademy.com',
          signX + 78,
          signY + 51,
        );
      }
      ctx.restore();
    }

    // 2. Crisp Walkable Aisle Guides & Architectural Glass-Walled Cabins (Department Floors)
    if (layout.scrollable) {
      ctx.save();
      // Subtle translucent promenade aisle tint
      ctx.fillStyle = 'rgba(253, 250, 242, 0.14)';
      ctx.fillRect(60, 444, layout.worldWidth - 120, 82);
      ctx.fillRect(910, 168, 108, layout.worldHeight - 235);
      ctx.restore();

      // Glass-Walled Cabins & Feature Rooms (Interview, Mediation, Manager Cabins, CHRO Suite)
      for (const cabin of layout.glassCabins) {
        if (
          cabin.x + cabin.w < cullMinX ||
          cabin.x > cullMaxX ||
          cabin.y + cabin.h < cullMinY ||
          cabin.y > cullMaxY
        ) {
          continue;
        }
        ctx.save();
        drawRoundedRect(ctx, cabin.x, cabin.y, cabin.w, cabin.h, 14);
        ctx.fillStyle = cabin.isSpecialRoom
          ? `${cabin.accent}20`
          : 'rgba(186, 230, 253, 0.16)';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = `${cabin.accent}cc`;
        ctx.stroke();

        // Frosted glass sheen stripe
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(cabin.x + 8, cabin.y + 8, cabin.w - 16, 12);

        // Cabin Door Opening gap indicator along bottom glass wall
        ctx.fillStyle = 'rgba(253, 250, 242, 0.9)';
        ctx.fillRect(cabin.x + cabin.w / 2 - 24, cabin.y + cabin.h - 4, 48, 7);

        // Cabin Header Plaque
        ctx.font = `800 10px ${THEME.displayFont}`;
        const tw = Math.min(
          cabin.w - 12,
          ctx.measureText(cabin.label).width + 14,
        );
        drawRoundedRect(
          ctx,
          cabin.x + cabin.w / 2 - tw / 2,
          cabin.y - 10,
          tw,
          19,
          8,
        );
        ctx.fillStyle = '#0f2732';
        ctx.fill();
        ctx.strokeStyle = cabin.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cabin.label, cabin.x + cabin.w / 2, cabin.y, tw - 8);
        ctx.restore();
      }
    }

    // 3. Glowing Physical Exit Door Portals
    const nearby = lastNearbyTargetRef.current;
    const liveFacNow = facilityAlertRef.current;
    const liveMgrNow = managerEscalationRef.current;
    const liveCmpNow = employeeComplaintRef.current;

    for (const door of layout.exitDoors) {
      const hasIncidentInDest =
        (liveFacNow && liveFacNow.room === door.targetRoom) ||
        (door.targetRoom === 'hr' && Boolean(liveMgrNow || liveCmpNow));
      const hasTaskInDest =
        (roomTaskCounts[door.targetRoom] ?? 0) > 0 || hasIncidentInDest;
      const isNextStopDoor =
        topPriorityStep?.room === door.targetRoom || hasIncidentInDest;
      const isNearDoor = nearby?.type === 'door' && nearby.id === door.id;
      const pulse = Math.sin(clock * 4.8) * 0.5 + 0.5;

      ctx.save();
      drawRoundedRect(ctx, door.x, door.y, door.w, door.h, 14);
      ctx.fillStyle = isNextStopDoor
        ? `rgba(242, 177, 56, ${0.34 + pulse * 0.18})`
        : hasTaskInDest
          ? `rgba(20, 150, 127, ${0.28 + pulse * 0.14})`
          : isNearDoor
            ? 'rgba(56, 189, 248, 0.34)'
            : 'rgba(15, 39, 50, 0.76)';
      ctx.fill();
      ctx.lineWidth = isNextStopDoor || isNearDoor ? 3.2 : 2;
      ctx.strokeStyle = isNextStopDoor
        ? '#fde047'
        : hasTaskInDest
          ? '#34d399'
          : '#38bdf8';
      ctx.stroke();

      ctx.font = `800 11.5px ${THEME.displayFont}`;
      const cx = door.x + door.w / 2;
      const cy = door.y + door.h / 2;
      const tw = Math.max(door.w - 6, ctx.measureText(door.label).width + 18);
      drawRoundedRect(ctx, cx - tw / 2, cy - 12, tw, 24, 12);
      ctx.fillStyle = isNextStopDoor ? '#f2b138' : 'rgba(11, 30, 38, 0.92)';
      ctx.fill();
      ctx.strokeStyle = isNextStopDoor ? '#12222c' : '#2cc4a8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = isNextStopDoor ? '#12222c' : '#fdfaf2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(door.label, cx, cy + 0.5);

      if (hasTaskInDest) {
        const bx = cx + tw / 2 - 4;
        const by = cy - 16;
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#f2b138';
        ctx.fill();
        ctx.strokeStyle = '#091920';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#091920';
        ctx.font = `900 10px ${THEME.displayFont}`;
        ctx.fillText(`! ${roomTaskCounts[door.targetRoom]}`, bx, by + 0.5);
      }
      ctx.restore();
    }

    // 4. Room Zone Floor Labels
    ctx.save();
    ctx.font = `800 11px ${THEME.displayFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lbl of layout.roomLabels) {
      const padW = ctx.measureText(lbl.text).width + 18;
      drawRoundedRect(ctx, lbl.x - padW / 2, lbl.y - 10, padW, 20, 10);
      ctx.fillStyle = 'rgba(11, 30, 38, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fdfaf2';
      ctx.fillText(lbl.text, lbl.x, lbl.y + 0.5);
    }
    ctx.restore();

    // Destination Walk Ripple & Tapped Interactive Target Highlight Ring
    const p = playerSimRef.current;
    if (p.walkTarget) {
      const wt = p.walkTarget;
      const isAutoInteract = Boolean(
        wt.autoNpcId || wt.autoPropId || wt.autoDoorId || wt.autoDeskId,
      );
      let ringX = wt.x;
      let ringY = wt.y;
      let ringRx = 18;
      let ringRy = 10;

      if (wt.autoNpcId) {
        const targetNpc = roomNpcsRef.current.find((n) => n.id === wt.autoNpcId);
        if (targetNpc) {
          ringX = targetNpc.x;
          ringY = targetNpc.y + 4;
          ringRx = 34;
          ringRy = 15;
        }
      } else if (wt.autoPropId) {
        const targetProp = layout.props.find((pr) => pr.id === wt.autoPropId);
        if (targetProp) {
          const {w, h} = getPropDimensions(
            targetProp.assetKey,
            targetProp.scale ?? 1,
          );
          ringX = targetProp.x + w / 2;
          ringY = targetProp.y + h - 8;
          ringRx = Math.max(30, w * 0.56);
          ringRy = Math.max(14, w * 0.24);
        }
      } else if (wt.autoDeskId) {
        const targetDesk = layout.desks.find((d) => d.id === wt.autoDeskId);
        if (targetDesk) {
          const {w, h} = getPropDimensions(targetDesk.assetKey, targetDesk.scale);
          ringX = targetDesk.x + w / 2;
          ringY = targetDesk.y + h - 8;
          ringRx = Math.max(32, w * 0.54);
          ringRy = Math.max(15, w * 0.24);
        }
      } else if (wt.autoDoorId) {
        const targetDoor = layout.exitDoors.find((d) => d.id === wt.autoDoorId);
        if (targetDoor) {
          ringX = targetDoor.x + targetDoor.w / 2;
          ringY = targetDoor.y + targetDoor.h / 2;
          ringRx = Math.max(28, targetDoor.w * 0.52);
          ringRy = Math.max(16, targetDoor.h * 0.52);
        }
      }

      const wave = (clock * 1.8) % 1;
      const pulse = Math.sin(clock * 8) * 3;
      ctx.save();
      // Expanding outer teal/amber ripple
      ctx.beginPath();
      ctx.ellipse(
        ringX,
        ringY,
        Math.max(1, ringRx + wave * 14),
        Math.max(1, ringRy + wave * 7),
        0,
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = isAutoInteract
        ? `rgba(253, 224, 71, ${(1 - wave) * 0.9})`
        : `rgba(56, 189, 248, ${(1 - wave) * 0.85})`;
      ctx.lineWidth = isAutoInteract ? 3 : 2.2;
      ctx.stroke();

      // Inner crisp highlight ring
      ctx.beginPath();
      ctx.ellipse(
        ringX,
        ringY,
        Math.max(1, ringRx * 0.85 + pulse * 0.7),
        Math.max(1, ringRy * 0.85 + pulse * 0.35),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = isAutoInteract
        ? 'rgba(253, 224, 71, 0.22)'
        : 'rgba(44, 196, 168, 0.22)';
      ctx.fill();
      ctx.strokeStyle = isAutoInteract
        ? 'rgba(253, 224, 71, 0.95)'
        : 'rgba(44, 196, 168, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    // Escort Follow Tether Line
    if (followingNpcRef.current) {
      const fn = followingNpcRef.current;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 8);
      ctx.lineTo(fn.x, fn.y - 8);
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 5. Y-Sorted Renderables Queue (28-29 Desks w/ Seated Employees + Props + NPCs + Player!)
    type RenderItem = {sortY: number; render: () => void};
    const renderQueue: RenderItem[] = [];
    const markerW = getConfig('assetMarkerWidth');
    const markerH = getConfig('assetMarkerHeight');
    const playerActiveDeskId = getPlayerDeskIdForLevel(levelNum);
    const totalFrames = getConfig('spriteTotalFrames');

    // A) Workstations + Seated Animated Background Employees + Pulsing VACANT Badges
    layout.desks.forEach((desk, deskIdx) => {
      const {w, h} = getPropDimensions(desk.assetKey, desk.scale);
      if (
        desk.x + w < cullMinX ||
        desk.x > cullMaxX ||
        desk.y + h < cullMinY ||
        desk.y > cullMaxY
      ) {
        return;
      }

      const occupant = roster[desk.id];
      const isPlayerDesk = desk.id === playerActiveDeskId;
      const isSeatTarget = activeReplacementDeskId
        ? desk.id === activeReplacementDeskId
        : Boolean(
            activeSeatDept &&
              !occupant &&
              desk.department === activeSeatDept &&
              !desk.playerRankSlot &&
              (!activeSeatRequireCabin || !drawHasVacantCabin || Boolean(desk.isCabin)),
          );
      const isNearDesk = nearby?.type === 'desk' && nearby.id === desk.id;
      const isHoveredDesk = hoveredDeskIdRef.current === desk.id;

      renderQueue.push({
        sortY: desk.y + h - 10,
        render: () => {
          const pulse = Math.sin(clock * 4.6 + deskIdx * 0.6) * 0.5 + 0.5;

          // Highlight pad under Player Desk, Seat Target, or Hovered Desk
          if (isPlayerDesk || isSeatTarget || isHoveredDesk || isNearDesk) {
            ctx.save();
            drawRoundedRect(ctx, desk.x - 10, desk.y - 8, w + 20, h + 16, 12);
            ctx.fillStyle = isSeatTarget
              ? `rgba(242, 177, 56, ${0.28 + pulse * 0.22})`
              : isPlayerDesk
                ? 'rgba(44, 196, 168, 0.25)'
                : 'rgba(56, 189, 248, 0.2)';
            ctx.fill();
            ctx.lineWidth = isSeatTarget || isPlayerDesk ? 3 : 2;
            ctx.strokeStyle = isSeatTarget
              ? '#fde047'
              : isPlayerDesk
                ? '#2cc4a8'
                : '#38bdf8';
            ctx.stroke();
            ctx.restore();
          }

          // Subtle seated employee rendered behind the desk with typing idle motion!
          if (occupant && npcSpriteRef.current) {
            const seatW = 86;
            const seatH = 86;
            const typingBob = Math.sin(clock * 5.2 + deskIdx * 1.3) * 1.5;
            const seatedFrame =
              Math.floor(clock * 7 + deskIdx * 3) % totalFrames;
            const seatX = desk.x + w / 2 - seatW / 2;
            const seatY = desk.y - 30 + typingBob;
            npcSpriteRef.current.draw(
              ctx,
              {
                currentAction: `${occupant.spriteId}_idle`,
                currentFrame: seatedFrame,
                timer: 0,
              },
              seatX,
              seatY,
              seatW,
              seatH,
              renderAssets,
            );
            if (
              occupant.spriteId === 'npc_sales_elena' ||
              occupant.characterId === 'f_sales_elena'
            ) {
              drawElenaAccessoryOverlay(ctx, seatX, seatY, seatW, seatH);
            }
          }

          // Desk Furniture Sprite
          drawAsset(ctx, assets[desk.assetKey], desk.x, desk.y, w, h, (fCtx) => {
            fCtx.fillStyle = '#8b5e3c';
            drawRoundedRect(fCtx, desk.x, desk.y, w, h, 8);
            fCtx.fill();
          });

          // Monitor active indicator or Hired Star badge on occupied desk
          if (occupant) {
            ctx.save();
            ctx.fillStyle = occupant.hiredByPlayer ? '#fde047' : '#34d399';
            ctx.beginPath();
            ctx.arc(desk.x + w - 16, desk.y + 18, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (occupant.hiredByPlayer || isHoveredDesk) {
              const tag = occupant.legacyRankLevel
                ? `★ ${occupant.name} (Lv.${occupant.legacyRankLevel})`
                : occupant.hiredByPlayer
                  ? `★ ${occupant.name}`
                  : occupant.name;
              ctx.save();
              ctx.font = `700 9.5px ${THEME.fontFamily}`;
              const tw = ctx.measureText(tag).width + 12;
              drawRoundedRect(
                ctx,
                desk.x + w / 2 - tw / 2,
                desk.y + h - 8,
                tw,
                16,
                7,
              );
              ctx.fillStyle = occupant.hiredByPlayer
                ? 'rgba(16, 42, 54, 0.94)'
                : 'rgba(16, 42, 54, 0.84)';
              ctx.fill();
              ctx.strokeStyle = occupant.hiredByPlayer ? '#f2b138' : '#38bdf8';
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.fillStyle = occupant.hiredByPlayer ? '#fde047' : '#ffffff';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(tag, desk.x + w / 2, desk.y + h);
              ctx.restore();
            }
          } else if (isPlayerDesk) {
            const lbl = isSeatTarget
              ? 'SEAT REPLACEMENT HERE!'
              : `YOUR DESK • LV.${levelNum}`;
            ctx.save();
            ctx.font = `800 10px ${THEME.displayFont}`;
            const tw = ctx.measureText(lbl).width + 14;
            drawRoundedRect(
              ctx,
              desk.x + w / 2 - tw / 2,
              desk.y + h - 8,
              tw,
              18,
              8,
            );
            ctx.fillStyle = isSeatTarget ? '#f2b138' : '#14967f';
            ctx.fill();
            ctx.strokeStyle = '#091920';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = isSeatTarget ? '#091920' : '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(lbl, desk.x + w / 2, desk.y + h + 1);
            ctx.restore();
          } else {
            // PULSING VACANT BADGE!
            const vacText = isSeatTarget
              ? activeSeatRequireCabin && desk.isCabin
                ? 'SEAT EXEC IN CABIN!'
                : 'SEAT HIRE HERE!'
              : desk.playerRankSlot
                ? `VACANT • LV.${desk.playerRankSlot}`
                : 'VACANT';
            ctx.save();
            ctx.font = `900 ${isSeatTarget ? 10 : 9.5}px ${THEME.displayFont}`;
            const tw = ctx.measureText(vacText).width + 14;
            const by = desk.y + h * 0.24 - pulse * 3;
            drawRoundedRect(ctx, desk.x + w / 2 - tw / 2, by, tw, 18, 9);
            ctx.fillStyle = isSeatTarget
              ? '#f2b138'
              : `rgba(16, 185, 129, ${0.84 + pulse * 0.16})`;
            ctx.fill();
            ctx.strokeStyle = '#091920';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = '#091920';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(vacText, desk.x + w / 2, by + 9.5);
            ctx.restore();
          }

          // Bobbing Golden '!' Pin over Eligible Seat Target Desks
          if (isSeatTarget) {
            const bob = Math.sin(clock * 5.6 + deskIdx) * 6;
            const pw = markerW * 0.88;
            const ph = markerH * 0.88;
            drawAsset(
              ctx,
              assets['marker_exclamation'],
              desk.x + w / 2 - pw / 2,
              desk.y - ph - 4 + bob,
              pw,
              ph,
              () => {},
            );
          }
        },
      });
    });

    // B) Department Feature Props (ATS Terminal, Interview Room, Mediation Room, IT Pickup, Finance Payroll, Coffee, Cabinet)
    for (const prop of layout.props) {
      const {w, h} = getPropDimensions(prop.assetKey, prop.scale ?? 1);
      if (
        prop.x + w < cullMinX ||
        prop.x > cullMaxX ||
        prop.y + h < cullMinY ||
        prop.y > cullMaxY
      ) {
        continue;
      }

      const goal = prop.interactiveType
        ? activePropMap.get(prop.interactiveType)
        : undefined;
      const isFacilityBeacon = Boolean(
        liveFacNow &&
          liveFacNow.room === roomId &&
          prop.interactiveType &&
          (prop.interactiveType === liveFacNow.propType ||
            prop.interactiveType === liveFacNow.altPropType),
      );
      const isLiveMgrMediationBeacon = Boolean(
        roomId === 'hr' &&
          liveMgrNow?.kind === 'performance_followup' &&
          liveMgrNow.phase === 'mediation' &&
          prop.interactiveType === 'mediation_room',
      );
      const isLiveCmpMediationBeacon = Boolean(
        roomId === 'hr' &&
          liveCmpNow?.kind === 'respect_mediation' &&
          liveCmpNow.phase === 'mediation' &&
          prop.interactiveType === 'mediation_room',
      );
      const isLiveCmpTerminalBeacon = Boolean(
        roomId === 'hr' &&
          liveCmpNow?.kind === 'benefits_query' &&
          liveCmpNow.phase === 'terminal' &&
          prop.interactiveType === 'ats_terminal',
      );
      const hasLiveIncidentBeacon =
        isFacilityBeacon ||
        isLiveMgrMediationBeacon ||
        isLiveCmpMediationBeacon ||
        isLiveCmpTerminalBeacon;

      renderQueue.push({
        sortY: prop.y + h - 10,
        render: () => {
          const isNear = nearby?.type === 'prop' && nearby.id === prop.id;
          const isHovered = hoveredPropIdRef.current === prop.id;
          const pulse = Math.sin(clock * (hasLiveIncidentBeacon ? 8.5 : 4.6)) * 0.5 + 0.5;

          if (
            hasLiveIncidentBeacon ||
            goal ||
            isNear ||
            isHovered ||
            (prop.interactiveType === 'coffee' && !coffeeUsedRef.current)
          ) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              prop.x + w / 2,
              prop.y + h - 8,
              Math.max(0, w * 0.62 + pulse * 8),
              Math.max(0, w * 0.24 + pulse * 3),
              0,
              0,
              Math.PI * 2,
            );
            ctx.fillStyle = isFacilityBeacon
              ? `rgba(239, 68, 68, ${0.28 + pulse * 0.25})`
              : hasLiveIncidentBeacon
                ? `rgba(192, 132, 252, ${0.28 + pulse * 0.22})`
                : goal
                  ? 'rgba(242, 177, 56, 0.34)'
                  : 'rgba(56, 189, 248, 0.22)';
            ctx.fill();
            ctx.lineWidth = hasLiveIncidentBeacon ? 3.5 : goal || isNear ? 3 : 1.8;
            ctx.strokeStyle = isFacilityBeacon
              ? '#ef4444'
              : hasLiveIncidentBeacon
                ? '#e879f9'
                : goal
                  ? '#f2b138'
                  : '#38bdf8';
            ctx.stroke();
            ctx.restore();
          }

          drawAsset(ctx, assets[prop.assetKey], prop.x, prop.y, w, h, (fCtx) => {
            fCtx.fillStyle = '#14967f';
            drawRoundedRect(fCtx, prop.x, prop.y, w, h, 10);
            fCtx.fill();
          });

          // Coffee Machine Steam & Badge
          if (prop.interactiveType === 'coffee') {
            ctx.save();
            for (const s of steamRef.current) {
              const alpha = clamp((s.ttl / s.maxTtl) * 0.55, 0, 0.6);
              ctx.beginPath();
              ctx.arc(s.x, s.y, Math.max(0, s.r), 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255, 252, 240, ${alpha})`;
              ctx.fill();
            }
            ctx.restore();
          }

          // Interactive Station Labels
          if (goal || prop.interactiveType === 'coffee' || prop.interactiveType === 'cabinet' || prop.label) {
            const lbl = goal
              ? isNear || isHovered
                ? `E / CLICK: ${goal.badgeText}`
                : goal.badgeText
              : prop.interactiveType === 'coffee'
                ? coffeeUsedRef.current
                  ? 'Coffee ✓'
                  : 'Coffee +5%'
                : prop.interactiveType === 'cabinet'
                  ? 'HR Policy Tips'
                  : prop.label ?? '';
            if (lbl) {
              ctx.save();
              ctx.font = `800 10px ${THEME.displayFont}`;
              const tw = ctx.measureText(lbl).width + 16;
              const by =
                prop.interactiveType === 'coffee' ||
                prop.interactiveType === 'cabinet'
                  ? prop.y - 16
                  : prop.y + h - 8;
              drawRoundedRect(ctx, prop.x + w / 2 - tw / 2, by, tw, 19, 9);
              ctx.fillStyle = goal
                ? '#f2b138'
                : isNear || isHovered
                  ? '#38bdf8'
                  : 'rgba(16, 42, 54, 0.92)';
              ctx.fill();
              ctx.strokeStyle = goal ? '#091920' : '#2cc4a8';
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.fillStyle =
                goal || isNear || isHovered ? '#091920' : '#fdfaf2';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(lbl, prop.x + w / 2, by + 9.5);
              ctx.restore();
            }
          }

          if (hasLiveIncidentBeacon) {
            const bob = Math.sin(clock * 7.2 + prop.x * 0.02) * 5;
            const beaconLabel = isFacilityBeacon && liveFacNow
              ? `⚠️ ${liveFacNow.beaconText} (${formatCountdownMMSS(liveFacNow.timeLeft)})`
              : isLiveMgrMediationBeacon && liveMgrNow
                ? `👔 COACHING CHECK (${formatCountdownMMSS(liveMgrNow.timeLeft)})`
                : isLiveCmpMediationBeacon && liveCmpNow
                  ? `🗣️ MEDIATE (${formatCountdownMMSS(liveCmpNow.timeLeft)})`
                  : liveCmpNow
                    ? `🎫 APPROVE BENEFIT (${formatCountdownMMSS(liveCmpNow.timeLeft)})`
                    : 'URGENT';
            ctx.save();
            ctx.font = `900 11px ${THEME.displayFont}`;
            const bw = ctx.measureText(beaconLabel).width + 20;
            const bx = prop.x + w / 2 - bw / 2;
            const by = prop.y - 42 + bob;
            drawRoundedRect(ctx, bx, by, bw, 24, 12);
            ctx.fillStyle = isFacilityBeacon
              ? '#dc2626'
              : isLiveMgrMediationBeacon
                ? '#d97706'
                : '#c026d3';
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(beaconLabel, prop.x + w / 2, by + 12.5);
            ctx.restore();
          } else if (goal) {
            const bob = Math.sin(clock * 5.4 + prop.x * 0.02) * 6;
            const pw = markerW;
            const ph = markerH;
            drawAsset(
              ctx,
              assets['marker_exclamation'],
              prop.x + w / 2 - pw / 2,
              prop.y - ph - 12 + bob,
              pw,
              ph,
              () => {},
            );
          }
        },
      });
    }

    // C) Active Walk-In NPCs, Pickup Candidates & Following NPC
    const npcW = getConfig('assetNpcWidth');
    const npcH = getConfig('assetNpcHeight');
    const enqueueNpc = (npc: {
      id: string;
      kind?: RoomNpcSim['kind'];
      taskId?: string;
      name: string;
      title: string;
      spriteId?: NpcSpriteId;
      characterId?: CharacterId;
      x: number;
      y: number;
      facingRight: boolean;
      anim: SpriteAnimationState;
      speechBubbleText: string | null;
      speechBubbleTimer: number;
      isMoving?: boolean;
      walkPhase?: number;
      showPin?: boolean;
      isFollowing?: boolean;
      pinPrompt?: string;
    }) => {
      renderQueue.push({
        sortY: npc.y,
        render: () => {
          const walkBob = npc.isMoving
            ? Math.abs(Math.sin(npc.walkPhase ?? clock * 10)) * 3.5
            : 0;
          const drawX = npc.x - npcW / 2;
          const drawY = npc.y - npcH + 12 - walkBob;
          const isElena =
            npc.spriteId === 'npc_sales_elena' ||
            npc.characterId === 'f_sales_elena';

          ctx.save();
          ctx.beginPath();
          ctx.ellipse(npc.x, npc.y + 3, 24, 9, 0, 0, Math.PI * 2);
          ctx.fillStyle = npc.isFollowing
            ? 'rgba(16, 185, 129, 0.35)'
            : 'rgba(11, 24, 32, 0.32)';
          ctx.fill();
          ctx.restore();

          if (npcSpriteRef.current) {
            if (!npc.facingRight) {
              ctx.save();
              ctx.translate(drawX + npcW / 2, drawY);
              ctx.scale(-1, 1);
              npcSpriteRef.current.draw(
                ctx,
                npc.anim,
                -npcW / 2,
                0,
                npcW,
                npcH,
                renderAssets,
              );
              if (isElena) {
                drawElenaAccessoryOverlay(ctx, -npcW / 2, 0, npcW, npcH);
              }
              ctx.restore();
            } else {
              npcSpriteRef.current.draw(
                ctx,
                npc.anim,
                drawX,
                drawY,
                npcW,
                npcH,
                renderAssets,
              );
              if (isElena) {
                drawElenaAccessoryOverlay(ctx, drawX, drawY, npcW, npcH);
              }
            }
          }

          const isNear = nearby?.type === 'npc' && nearby.id === npc.id;
          ctx.save();
          ctx.font = `700 10.5px ${THEME.fontFamily}`;
          const tw = Math.max(
            ctx.measureText(npc.name).width + 16,
            ctx.measureText(npc.title).width * 0.85 + 16,
          );
          drawRoundedRect(ctx, npc.x - tw / 2, npc.y + 10, tw, 27, 9);
          ctx.fillStyle = npc.isFollowing
            ? 'rgba(6, 95, 70, 0.94)'
            : 'rgba(16, 42, 54, 0.92)';
          ctx.fill();
          ctx.strokeStyle = npc.isFollowing
            ? '#34d399'
            : isNear
              ? '#f2b138'
              : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(npc.name, npc.x, npc.y + 18);
          ctx.font = `600 8.8px ${THEME.fontFamily}`;
          ctx.fillStyle = npc.isFollowing ? '#a7f3d0' : '#99f6e4';
          ctx.fillText(npc.title, npc.x, npc.y + 29.5);
          ctx.restore();

          if (npc.speechBubbleText && npc.speechBubbleTimer > 0) {
            ctx.save();
            ctx.font = `700 11px ${THEME.fontFamily}`;
            const bw = Math.min(
              275,
              ctx.measureText(npc.speechBubbleText).width + 20,
            );
            const bx = clamp(
              npc.x - bw / 2,
              16,
              layout.worldWidth - bw - 16,
            );
            const by = drawY - 26;
            drawRoundedRect(ctx, bx, by, bw, 23, 10);
            ctx.fillStyle = 'rgba(253, 250, 242, 0.96)';
            ctx.fill();
            ctx.strokeStyle = npc.isFollowing ? '#10b981' : '#f2b138';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.fillStyle = '#12222c';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(npc.speechBubbleText, bx + bw / 2, by + 12, bw - 14);
            ctx.restore();
          }

          // LIVE OVERHEAD PATIENCE / COUNTDOWN BAR (Manager Escalations, Employee Complaints & Lv.1/Lv.2 Challenges!)
          const chNow = challengeRef.current;
          const isLiveMgrNpc = npc.kind === 'live_manager_escalation';
          const isLiveCmpNpc = npc.kind === 'live_employee_complaint';
          const patienceInfo =
            isLiveMgrNpc && liveMgrNow
              ? {
                  left: liveMgrNow.timeLeft,
                  max: Math.max(1, liveMgrNow.maxTime),
                  name: npc.name,
                  overheadBadge: '👔 MANAGER ESCALATION',
                  badgeBg: '#d97706',
                }
              : isLiveCmpNpc && liveCmpNow
                ? {
                    left: liveCmpNow.timeLeft,
                    max: Math.max(1, liveCmpNow.maxTime),
                    name: npc.name,
                    overheadBadge: '🗣️ COMPLAINT',
                    badgeBg: '#e11d48',
                  }
                : npc.taskId && chNow.status === 'active' && chNow.walkInPatience[npc.taskId]
                  ? {...chNow.walkInPatience[npc.taskId], overheadBadge: undefined, badgeBg: undefined}
                  : levelNum === 1 &&
                      chNow.status === 'active' &&
                      npc.taskId &&
                      (npc.taskId.includes('_badge') || npc.taskId.includes('_kit'))
                    ? {
                        left: chNow.timeLeft,
                        max: Math.max(1, chNow.maxTime),
                        name: npc.name,
                        overheadBadge: undefined,
                        badgeBg: undefined,
                      }
                    : undefined;

          if (patienceInfo && patienceInfo.max > 0) {
            const pct = clamp(patienceInfo.left / patienceInfo.max, 0, 1);
            const barW = 80;
            const barH = 10;
            const bx = npc.x - barW / 2;
            const by = drawY - (npc.speechBubbleText ? 44 : 22);
            const isCrit = pct < 0.25;
            const barColor =
              pct > 0.5 ? '#10b981' : pct > 0.25 ? '#f59e0b' : '#ef4444';
            ctx.save();
            if (isCrit) {
              const pulseAlpha = 0.45 + Math.sin(clock * 12) * 0.4;
              ctx.strokeStyle = `rgba(239, 68, 68, ${pulseAlpha})`;
              ctx.lineWidth = 3;
              drawRoundedRect(ctx, bx - 3, by - 3, barW + 6, barH + 6, 7);
              ctx.stroke();
            }
            drawRoundedRect(ctx, bx, by, barW, barH, 5);
            ctx.fillStyle = 'rgba(9, 25, 32, 0.92)';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            const fillW = Math.max(0, (barW - 2) * pct);
            if (fillW > 1) {
              drawRoundedRect(ctx, bx + 1, by + 1, fillW, barH - 2, 4);
              ctx.fillStyle = barColor;
              ctx.fill();
            }
            ctx.font = `900 9.5px ${THEME.displayFont}`;
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              `${Math.ceil(patienceInfo.left)}s`,
              npc.x,
              by - 7,
            );

            if (patienceInfo.overheadBadge && patienceInfo.badgeBg) {
              const bPulse = Math.sin(clock * 8) * 2.5;
              ctx.font = `900 10px ${THEME.displayFont}`;
              const tagW =
                ctx.measureText(patienceInfo.overheadBadge).width + 16;
              drawRoundedRect(
                ctx,
                npc.x - tagW / 2,
                by - 33 + bPulse,
                tagW,
                19,
                9,
              );
              ctx.fillStyle = patienceInfo.badgeBg;
              ctx.fill();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.8;
              ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.fillText(
                patienceInfo.overheadBadge,
                npc.x,
                by - 23 + bPulse,
              );
            }
            ctx.restore();
          }

          if (npc.showPin) {
            const bob = Math.sin(clock * 5.2 + npc.x * 0.02) * 6;
            const pw = markerW;
            const ph = markerH;
            const extraOffset = patienceInfo ? 28 : 0;
            const py =
              drawY - ph - (npc.speechBubbleText ? 18 : 2) - extraOffset + bob;
            drawAsset(
              ctx,
              assets['marker_exclamation'],
              npc.x - pw / 2,
              py,
              pw,
              ph,
              () => {},
            );
            if (isNear && npc.pinPrompt) {
              ctx.save();
              ctx.font = `800 10.5px ${THEME.displayFont}`;
              const bw = ctx.measureText(npc.pinPrompt).width + 18;
              drawRoundedRect(ctx, npc.x - bw / 2, py - 24, bw, 20, 10);
              ctx.fillStyle = THEME.colors.amberGold;
              ctx.fill();
              ctx.fillStyle = THEME.colors.inkDark;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(npc.pinPrompt, npc.x, py - 13.5);
              ctx.restore();
            }
          }
        },
      });
    };

    for (const npc of roomNpcsRef.current) {
      enqueueNpc({
        ...npc,
        isMoving: npc.isWalkingIn,
        showPin:
          npc.kind !== 'ambient' &&
          npc.kind !== 'live_manager_escalation' &&
          npc.kind !== 'live_employee_complaint',
        pinPrompt:
          npc.kind === 'live_manager_escalation'
            ? 'E / CLICK: HANDLE ESCALATION'
            : npc.kind === 'live_employee_complaint'
              ? 'E / CLICK: RESOLVE COMPLAINT'
              : npc.kind === 'hire_pickup'
                ? 'E / CLICK: PICK UP'
                : npc.kind === 'tour_wait'
                  ? 'E / CLICK: START TOUR'
                  : npc.kind === 'delivery_pickup'
                    ? 'E / CLICK: COLLECT'
                    : npc.kind === 'transfer_pickup'
                      ? 'E / CLICK: ESCORT'
                      : npc.kind === 'visit_witness'
                        ? 'E / CLICK: STATEMENT'
                        : 'E / CLICK: ASSIST',
      });
    }

    if (followingNpcRef.current) {
      const fn = followingNpcRef.current;
      enqueueNpc({
        id: `follow_${fn.taskId}`,
        name: fn.name,
        title: `${fn.title} • Following`,
        spriteId: fn.spriteId,
        characterId: fn.characterId,
        x: fn.x,
        y: fn.y,
        facingRight: fn.facingRight,
        anim: fn.anim,
        speechBubbleText: fn.speechBubbleText,
        speechBubbleTimer: fn.speechBubbleTimer,
        isMoving: fn.isMoving,
        walkPhase: fn.walkPhase,
        isFollowing: true,
      });
    }

    // D) Player Avatar (4 Rank-Based Wardrobe Tiers + Gold Leadership Aura!)
    const playerW = getConfig('assetPlayerWidth');
    const playerH = getConfig('assetPlayerHeight');
    renderQueue.push({
      sortY: p.y,
      render: () => {
        const drawX = p.x - playerW / 2;
        const drawY = p.y - playerH + 12;
        const wardrobeTier = getPlayerWardrobeTier(levelNum);
        const isExecSuit = wardrobeTier === 'exec';
        const isMgrBlazer = wardrobeTier === 'manager';
        const pulse = Math.sin(clock * 4.2) * 0.5 + 0.5;

        ctx.save();
        if (isExecSuit) {
          ctx.beginPath();
          ctx.ellipse(
            p.x,
            p.y + 3,
            Math.max(0, 36 + pulse * 4),
            Math.max(0, 14 + pulse * 1.8),
            0,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = 'rgba(242, 177, 56, 0.28)';
          ctx.fill();
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = '#fde047';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 3, 26, 10, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(11, 24, 32, 0.34)';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = isMgrBlazer ? '#34d399' : 'rgba(44, 196, 168, 0.9)';
          ctx.stroke();
        }
        ctx.restore();

        if (playerSpriteRef.current) {
          if (!p.facingRight) {
            ctx.save();
            ctx.translate(drawX + playerW / 2, drawY);
            ctx.scale(-1, 1);
            playerSpriteRef.current.draw(
              ctx,
              p.anim,
              -playerW / 2,
              0,
              playerW,
              playerH,
              assets,
            );
            ctx.restore();
          } else {
            playerSpriteRef.current.draw(
              ctx,
              p.anim,
              drawX,
              drawY,
              playerW,
              playerH,
              assets,
            );
          }
        }

        ctx.save();
        ctx.font = `800 10.5px ${THEME.displayFont}`;
        const label = isExecSuit
          ? `★ LV.${levelNum} • ${levelCfg.shortTitle.toUpperCase()} ★`
          : `LV.${levelNum} • ${levelCfg.shortTitle.toUpperCase()}`;
        const lw = ctx.measureText(label).width + 16;
        drawRoundedRect(ctx, p.x - lw / 2, p.y + 11, lw, 20, 10);
        ctx.fillStyle = isExecSuit
          ? '#b87614'
          : isMgrBlazer
            ? '#0f766e'
            : THEME.colors.tealPrimary;
        ctx.fill();
        ctx.strokeStyle = isExecSuit ? '#fde047' : '#ffffff';
        ctx.lineWidth = isExecSuit ? 2 : 1.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, p.x, p.y + 21.5);
        ctx.restore();
      },
    });

    renderQueue.sort((a, b) => a.sortY - b.sortY);
    for (const item of renderQueue) item.render();

    // World-Space Gold Sparkles
    for (const s of goldSparklesRef.current) {
      ctx.save();
      ctx.globalAlpha = clamp(s.ttl / s.maxTtl, 0, 1);
      ctx.fillStyle = s.color;
      ctx.translate(s.x, s.y);
      ctx.rotate(clock * 6);
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.35, -s.size * 0.35);
      ctx.lineTo(s.size, 0);
      ctx.lineTo(s.size * 0.35, s.size * 0.35);
      ctx.lineTo(0, s.size);
      ctx.lineTo(-s.size * 0.35, s.size * 0.35);
      ctx.lineTo(-s.size, 0);
      ctx.lineTo(-s.size * 0.35, -s.size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Directional Objective Waypoint Arrow around Player (points to next task / door!)
    const navStep = primaryStepInfoRef.current;
    if (gameStateRef.current.status === 'PLAYING' && navStep) {
      let navTargetX: number | null = null;
      let navTargetY: number | null = null;
      let navLabel = navStep.badgeText || 'Next Task';

      if (navStep.room === roomId) {
        if (navStep.npcWait) {
          const matchedNpc =
            roomNpcsRef.current.find((n) => n.taskId === navStep.taskId) ??
            roomNpcsRef.current.find((n) => n.kind !== 'ambient');
          if (matchedNpc) {
            navTargetX = matchedNpc.x;
            navTargetY = matchedNpc.y - 36;
          }
        }
        if (navTargetX === null && navStep.propType) {
          const matchedProp = layout.props.find(
            (pr) => pr.interactiveType === navStep.propType,
          );
          if (matchedProp) {
            const dim = getPropDimensions(
              matchedProp.assetKey,
              matchedProp.scale,
            );
            navTargetX = matchedProp.x + dim.w / 2;
            navTargetY = matchedProp.y + dim.h / 2;
          }
        }
        if (navTargetX === null && navStep.seatDeskDept) {
          const matchedDesk =
            (activeReplacementDeskId
              ? layout.desks.find((d) => d.id === activeReplacementDeskId)
              : undefined) ??
            layout.desks.find(
              (d) =>
                !roster[d.id] &&
                d.department === navStep.seatDeskDept &&
                !d.playerRankSlot,
            );
          if (matchedDesk) {
            const dim = getPropDimensions(
              matchedDesk.assetKey,
              matchedDesk.scale,
            );
            navTargetX = matchedDesk.x + dim.w / 2;
            navTargetY = matchedDesk.y + dim.h / 2;
          }
        }
      } else {
        // Objective is in another room: find direct door or route via shortest hop
        let nextHopRoom: RoomId = navStep.room;
        let matchedDoor = layout.exitDoors.find(
          (dr) => dr.targetRoom === nextHopRoom,
        );
        if (!matchedDoor) {
          const queue: {r: RoomId; firstHop: RoomId | null}[] = [
            {r: roomId, firstHop: null},
          ];
          const visited = new Set<RoomId>([roomId]);
          while (queue.length > 0) {
            const cur = queue.shift()!;
            if (cur.r === navStep.room && cur.firstHop) {
              nextHopRoom = cur.firstHop;
              break;
            }
            for (const nbr of ROOM_META[cur.r].connections) {
              if (!visited.has(nbr)) {
                visited.add(nbr);
                queue.push({r: nbr, firstHop: cur.firstHop ?? nbr});
              }
            }
          }
          matchedDoor = layout.exitDoors.find(
            (dr) => dr.targetRoom === nextHopRoom,
          );
        }
        if (matchedDoor) {
          navTargetX = matchedDoor.x + matchedDoor.w / 2;
          navTargetY = matchedDoor.y + matchedDoor.h / 2;
          navLabel = `→ ${ROOM_META[navStep.room].shortName}`;
        }
      }

      if (navTargetX !== null && navTargetY !== null) {
        const originX = p.x;
        const originY = p.y - 44;
        const dx = navTargetX - originX;
        const dy = navTargetY - originY;
        const dist = Math.hypot(dx, dy);
        if (dist > 90) {
          const angle = Math.atan2(dy, dx);
          const orbitRadius = 64 + Math.sin(clock * 6) * 4;
          const ax = originX + Math.cos(angle) * orbitRadius;
          const ay = originY + Math.sin(angle) * orbitRadius;

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(angle);

          // Glowing directional chevron arrow (Gold #fcd34d + Navy #14365d outline)
          ctx.shadowColor = 'rgba(252, 211, 77, 0.85)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(-10, -11);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-10, 11);
          ctx.closePath();
          ctx.fillStyle = '#fcd34d';
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#14365d';
          ctx.stroke();
          ctx.restore();

          // Compact waypoint label pill just outside the arrow
          ctx.save();
          const lx = originX + Math.cos(angle) * (orbitRadius + 26);
          const ly = originY + Math.sin(angle) * (orbitRadius + 26);
          ctx.font = `800 9.5px ${THEME.displayFont}`;
          const lw = Math.min(130, ctx.measureText(navLabel).width + 14);
          drawRoundedRect(ctx, lx - lw / 2, ly - 10, lw, 20, 8);
          ctx.fillStyle = 'rgba(20, 54, 93, 0.92)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#fcd34d';
          ctx.stroke();
          ctx.fillStyle = '#fcd34d';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(navLabel, lx, ly + 0.5, lw - 8);
          ctx.restore();
        }
      }
    }

    // World-Space Floating KPI & Celebration Texts above Player!
    for (const ft of floatingTextsRef.current) {
      if (ft.delay > 0) continue;
      const progress = 1 - ft.ttl / ft.maxTtl;
      const popScale = progress < 0.14 ? 0.75 + (progress / 0.14) * 0.32 : 1.0;
      const alpha = ft.ttl < 0.45 ? clamp(ft.ttl / 0.45, 0, 1) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(popScale, popScale);
      ctx.font = `800 18px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#091920';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // Screen-Space Confetti & Room Transition Fade
    for (const c of confettiRef.current) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotation);
      ctx.globalAlpha = clamp(c.ttl / c.maxTtl, 0, 1);
      ctx.fillStyle = c.color;
      if (c.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -c.size * 0.55);
        ctx.lineTo(c.size * 0.45, 0);
        ctx.lineTo(0, c.size * 0.55);
        ctx.lineTo(-c.size * 0.45, 0);
        ctx.closePath();
        ctx.fill();
      } else if (c.shape === 'ribbon') {
        ctx.fillRect(-c.size * 0.65, -c.size * 0.2, c.size * 1.3, c.size * 0.4);
      } else {
        ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.62);
      }
      ctx.restore();
    }

    if (roomTransitionRef.current.alpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(7, 20, 26, ${clamp(
        roomTransitionRef.current.alpha,
        0,
        1,
      )})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  };

  // --- REF-CACHED GAME LOOP ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const drawCanvasFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawRef.current(ctx);
  }, []);

  useEffect(() => {
    if (!isPageVisible) return;

    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
    let raf = 0;
    const loop = (time: number) => {
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      drawCanvasFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, drawCanvasFrame, isPageVisible]);

  const isMusicPlaying =
    assetsReady &&
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen;

  const startBtnRef = useAutoFocus<HTMLButtonElement>(
    gameState.status === 'START' && !autoStartPending && assetsReady,
  );
  const resumeBtnRef = useAutoFocus<HTMLButtonElement>(
    isGameMenuOpen && !isHowToPlayOpen,
  );

  const openKpiRecoveryStation = useCallback(() => {
    gameAudio.playConfirmSelect();
    setActiveStation({
      taskId: 'kpi_recovery',
      kind: 'mediation_slider',
      title: 'HR Tune-Up: Restore Team Balance (+14% All KPIs)',
      seed: gameStateRef.current.level * 13,
      subjectName: 'Priya Nair',
      subjectRole: 'HR Wellness Tune-Up',
      subjectSpriteId: 'npc_hr_female',
      partnerName: 'Omar Farooq',
      partnerSpriteId: 'npc_hr_male',
    });
  }, []);

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden touch-none flex flex-col select-none text-slate-100"
      style={{
        backgroundColor: THEME.colors.backdropDark,
        fontFamily: THEME.fontFamily,
      }}>
      <style>{`
        @keyframes challengeBadgePop{0%{opacity:0;transform:scale(0.86) translateY(-2px)}100%{opacity:1;transform:scale(1) translateY(0)}}
        .hr-touch-slider{touch-action:none;-webkit-appearance:none;appearance:none;background:transparent;height:30px;}
        .hr-touch-slider::-webkit-slider-runnable-track{height:10px;border-radius:9999px;background:#cbd5e1;border:1px solid #94a3b8;}
        .hr-touch-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:26px;height:26px;border-radius:9999px;background:#14967f;border:3px solid #102a36;margin-top:-9px;box-shadow:0 2px 6px rgba(0,0,0,0.28);cursor:pointer;}
        .hr-touch-slider::-moz-range-track{height:10px;border-radius:9999px;background:#cbd5e1;border:1px solid #94a3b8;}
        .hr-touch-slider::-moz-range-thumb{width:26px;height:26px;border-radius:9999px;background:#14967f;border:3px solid #102a36;box-shadow:0 2px 6px rgba(0,0,0,0.28);cursor:pointer;}
      `}</style>
      {!assetsReady && (
        <div
          className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3"
          style={{backgroundColor: THEME.colors.backdropDark}}>
          <div className="w-10 h-10 rounded-full border-4 border-teal-400/30 border-t-amber-400 animate-spin" />
          <div
            className="text-sm font-bold tracking-wider uppercase text-amber-300"
            style={{fontFamily: THEME.displayFont}}>
            Loading IMHR Academy 113-Desk HQ...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_URL}
        isPlaying={isMusicPlaying}
        isMuted={isMusicMuted}
        volume={getConfig('defaultMusicVolume')}
      />

      {/* =================================================================== */}
      {/* RESPONSIVE TOP HUD (<900px compact 2-row max, >=38px tap targets!)  */}
      {/* =================================================================== */}
      <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1 [@media(max-height:450px)]:py-0.5 bg-[#0f2732] border-b border-teal-800/70 shadow-md z-20 shrink-0">
        {/* Status & Quick Actions Row (wraps cleanly, zero overflow at 360px) */}
        <div className="flex flex-wrap items-center justify-between gap-1 min-[900px]:gap-1.5 min-w-0 flex-1">
          {/* Rank + Hard Mode / Lives / Master Timer + Live CTC + Staff */}
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {playerName.trim() && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#14365d] border border-amber-300/50 text-[10px] min-[900px]:text-xs font-bold whitespace-nowrap text-amber-200 max-w-[130px]">
                <User className="w-3 h-3 text-[#5eead4] shrink-0" />
                <span className="truncate">{playerName.trim()}</span>
              </div>
            )}
            <div
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-teal-900/85 border border-teal-500/45 text-[10px] min-[900px]:text-xs font-bold whitespace-nowrap text-amber-300"
              style={{fontFamily: THEME.displayFont}}>
              <Star className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Lv.{gameState.level}</span>
              <span className="text-slate-100">{currentLevelCfg.shortTitle}</span>
            </div>

            {difficulty === 'hard' && (
              <>
                <span
                  className="px-1.5 py-0.5 rounded-md bg-rose-700 border border-rose-300 text-white text-[9px] min-[900px]:text-[11px] font-black uppercase tracking-wide whitespace-nowrap shadow-sm"
                  style={{fontFamily: THEME.displayFont}}>
                  <span className="max-[420px]:hidden">HARD MODE</span>
                  <span className="min-[421px]:hidden">HARD</span>
                </span>

                <div
                  title={`Hard Mode Lives: ${lives} remaining (Max 5)`}
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-rose-950/90 border border-rose-400/75 text-[10px] min-[900px]:text-xs font-black whitespace-nowrap">
                  {Array.from({length: Math.max(3, lives)}).map((_, idx) => (
                    <span
                      key={idx}
                      className={
                        idx < lives ? 'text-rose-400' : 'text-slate-600'
                      }>
                      {idx < lives ? '♥' : '♡'}
                    </span>
                  ))}
                </div>

                {gameState.status === 'PLAYING' && (
                  <div
                    title={`Master Level Timer (${formatCountdownMMSS(masterTimerSec)} / ${formatCountdownMMSS(masterTimerMaxSec)})`}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] min-[900px]:text-xs font-black whitespace-nowrap transition-colors ${
                      masterTimerSec < 60
                        ? 'bg-rose-600 border-rose-200 text-white animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.8)]'
                        : 'bg-slate-950/90 border-rose-400/80 text-amber-200'
                    }`}>
                    <Clock className="w-3 h-3 shrink-0" />
                    <span className="max-[540px]:hidden">LEVEL TIMER:</span>
                    <span className="font-mono tabular-nums text-white">
                      {formatCountdownMMSS(masterTimerSec)}
                    </span>
                  </div>
                )}
              </>
            )}

            <div
              title={`Live Annual CTC: ${annualCtc.toFixed(1)} LPA`}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-950/90 border border-amber-400/70 text-[10px] min-[900px]:text-xs font-extrabold whitespace-nowrap text-amber-200 shadow-sm"
              style={{fontFamily: THEME.displayFont}}>
              <span className="max-[400px]:hidden text-amber-400">CTC:</span>
              <span className="tabular-nums text-white">
                {annualCtc.toFixed(1)} LPA
              </span>
            </div>

            <div
              title={`Company Headcount: ${globalHeadcount.occupied} Occupied / ${globalHeadcount.total} Desks`}
              className="hidden min-[900px]:flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-500/50 text-xs font-extrabold whitespace-nowrap text-emerald-200">
              <UsersSvg className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Staff</span>
              <span className="tabular-nums">
                {globalHeadcount.occupied}/{globalHeadcount.total}
              </span>
            </div>

            <div className="relative flex items-center">
              <div
                ref={scoreHudRef}
                title={`Live Career Score: ${gameState.score.toLocaleString()} pts`}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] min-[900px]:text-xs font-black whitespace-nowrap tabular-nums transition-all duration-200 ${
                  scorePillPulse === 'gain'
                    ? 'scale-110 bg-amber-500/25 border-amber-300 text-amber-200 ring-2 ring-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.85)]'
                    : scorePillPulse === 'loss'
                      ? 'scale-105 bg-rose-700 border-rose-300 text-white ring-2 ring-rose-400 animate-pulse'
                      : 'bg-[#14365d] border-amber-400/75 text-amber-300 shadow-sm'
                }`}
                style={{fontFamily: THEME.displayFont}}>
                <span>⭐ Score:</span>
                <span className="text-white">
                  {displayScore.toLocaleString()}
                </span>
              </div>
              {scoreDeltas.map((sd, idx) => (
                <span
                  key={sd.id}
                  style={{top: `${24 + idx * 18}px`}}
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shadow-md border animate-bounce ${
                    sd.amount > 0
                      ? 'bg-emerald-700 border-amber-300 text-amber-200'
                      : 'bg-rose-700 border-rose-300 text-white'
                  }`}>
                  {sd.amount > 0
                    ? `+${sd.amount.toLocaleString()} pts`
                    : `${sd.amount.toLocaleString()} pts`}
                </span>
              ))}
            </div>
          </div>

          {/* Tappable HUD Controls (Minimum 38px tap targets!) */}
          <div className="flex flex-wrap items-center gap-1 min-w-0 shrink-0">
            <button
              type="button"
              onClick={toggleCameraZoom}
              title="Toggle Camera Zoom (Z)"
              aria-label={`Toggle Camera Zoom (${cameraZoomMode})`}
              className="flex items-center justify-center gap-1 min-h-[38px] min-w-[38px] [@media(max-height:450px)]:min-h-[32px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-teal-400/60 text-[10px] min-[900px]:text-xs font-extrabold whitespace-nowrap text-teal-200 transition-colors">
              <ZoomSvg className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{cameraZoomMode}</span>
              {!showTouchControls && (
                <span className="hidden lg:inline text-[9px] text-teal-400">
                  (Z)
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsChecklistOpen(false);
                setIsBuildingMapOpen((open) => !open);
              }}
              aria-label="Open Building Map"
              className="relative flex items-center justify-center gap-1 min-h-[38px] min-w-[38px] [@media(max-height:450px)]:min-h-[32px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-sky-900/90 hover:bg-sky-800 border border-sky-400/70 text-[10px] min-[900px]:text-xs font-extrabold whitespace-nowrap text-sky-100 transition-colors">
              <MapPinSvg className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="max-[375px]:hidden">Map</span>
              {!showTouchControls && (
                <span className="hidden lg:inline text-[9px] text-sky-300">
                  (M)
                </span>
              )}
              {tasksOutsideCurrentRoom > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsChecklistOpen((open) => !open);
              }}
              aria-label="Toggle Tasks Checklist"
              className={`flex items-center justify-center gap-1 min-h-[38px] min-w-[38px] [@media(max-height:450px)]:min-h-[32px] px-1.5 sm:px-2 py-0.5 rounded-lg border text-[10px] min-[900px]:text-xs font-extrabold whitespace-nowrap transition-colors ${
                isChecklistOpen
                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-teal-500/50 text-teal-200'
              }`}>
              <ChecklistSvg className="w-3.5 h-3.5 shrink-0" />
              <span className="max-[440px]:hidden">Tasks</span>
              <span className="tabular-nums">
                {tasksDoneCount}/{totalTasksThisLevel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen((open) => !open);
              }}
              aria-label="Open Game Menu"
              className="shrink-0 flex items-center justify-center gap-1 min-h-[38px] min-w-[38px] [@media(max-height:450px)]:min-h-[32px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[10.5px] min-[900px]:text-xs shadow transition-colors">
              <Menu className="w-3.5 h-3.5 shrink-0" />
              <span className="max-[400px]:hidden">Menu</span>
            </button>
          </div>
        </div>

        {/* Slim Single-Row 3-Metric KPI Bar on <900px (Inline on >=900px & Short Landscape) */}
        <div className="w-full min-[900px]:w-auto [@media(max-height:450px)]:w-auto grid grid-cols-3 min-[900px]:flex [@media(max-height:450px)]:flex flex-wrap items-center gap-1 min-[900px]:gap-1.5 min-w-0">
          {(
            [
              {
                key: 'happiness' as const,
                label: 'Happy',
                value: kpis.happiness,
                icon: <Heart className="w-3 h-3 text-rose-300 shrink-0" />,
              },
              {
                key: 'budget' as const,
                label: gameState.level === 1 ? 'Acc.' : 'Budget',
                value: kpis.budget,
                icon: <Activity className="w-3 h-3 text-sky-300 shrink-0" />,
              },
              {
                key: 'trust' as const,
                label: 'Trust',
                value: kpis.trust,
                icon: <Shield className="w-3 h-3 text-emerald-300 shrink-0" />,
              },
            ] as const
          ).map((kpi) => {
            const isDanger = kpi.value <= getConfig('kpiDangerThreshold');
            const activeDeltas = kpiDeltas.filter((d) => d.metric === kpi.key);
            return (
              <div
                key={kpi.key}
                className={`relative flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-900/90 border text-[10px] min-[900px]:text-xs whitespace-nowrap min-w-0 ${
                  isDanger
                    ? 'border-rose-500 animate-pulse'
                    : 'border-slate-700/80'
                }`}>
                {kpi.icon}
                <span className="hidden min-[900px]:inline text-slate-300 font-medium">
                  {kpi.label}
                </span>
                <div className="relative flex-1 min-w-[26px] min-[900px]:flex-none min-[900px]:w-11 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${getKpiBarColor(
                      kpi.value,
                    )}`}
                    style={{width: `${clamp(kpi.value, 0, 100)}%`}}
                  />
                  {/* 60% Promotion Threshold Tick */}
                  <div
                    className="absolute top-0 bottom-0 w-[2px] bg-white/90"
                    style={{left: `${thresholdVal}%`}}
                  />
                  {/* Lv.5 55% Budget Freeze Marker */}
                  {gameState.level === 5 &&
                    kpi.key === 'budget' &&
                    challengeState.status === 'active' && (
                      <div
                        title="55% Budget Freeze Floor"
                        className="absolute top-0 bottom-0 w-[2.5px] bg-cyan-300 shadow-[0_0_6px_#22d3ee]"
                        style={{left: '55%'}}
                      />
                    )}
                  {/* Lv.9 65% Triple-Metric Tightrope Markers on all 3 bars */}
                  {gameState.level === 9 &&
                    challengeState.status === 'active' && (
                      <div
                        title="65% Tightrope Floor"
                        className="absolute top-0 bottom-0 w-[2.5px] bg-amber-300 shadow-[0_0_6px_#fde047]"
                        style={{left: '65%'}}
                      />
                    )}
                </div>
                <span
                  className={`font-bold tabular-nums shrink-0 ${getKpiTextColor(
                    kpi.value,
                  )}`}
                  style={{fontFamily: THEME.displayFont}}>
                  {kpi.value}%
                </span>
                {gameState.level === 5 &&
                  kpi.key === 'budget' &&
                  challengeState.status === 'active' && (
                    <span className="max-[480px]:hidden px-1 py-0 rounded bg-cyan-400/20 border border-cyan-300 text-cyan-200 text-[8.5px] font-black">
                      55%
                    </span>
                  )}
                {gameState.level === 9 &&
                  challengeState.status === 'active' && (
                    <span className="max-[480px]:hidden px-1 py-0 rounded bg-amber-400/20 border border-amber-300 text-amber-200 text-[8.5px] font-black">
                      65%
                    </span>
                  )}

                {activeDeltas.map((d) => (
                  <span
                    key={d.id}
                    className={`pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold shadow z-30 ${
                      d.amount > 0
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-500 text-white'
                    }`}>
                    {d.amount > 0 ? `+${d.amount}%` : `${d.amount}%`}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      </header>

      {/* =================================================================== */}
      {/* SYSTEM B: PROMINENT LEVEL CHALLENGE BAR & UNIVERSAL COUNTDOWN TIMER */}
      {/* =================================================================== */}
      {gameState.status === 'PLAYING' && (() => {
        const displaySec = Math.ceil(challengeState.timeLeft);
        const isCritical = displaySec < 10;
        const isWarning = !isCritical && displaySec < 25;
        const timeRatioPct = clamp(
          (challengeState.timeLeft / Math.max(1, challengeState.maxTime)) * 100,
          0,
          100,
        );
        const isChallengeOverdue =
          challengeState.challengeAttemptStatus === 'pending_overdue';
        const isChallengeClearedOverdue =
          challengeState.status === 'cleared' &&
          challengeState.challengeAttemptStatus === 'cleared_overdue';
        return (
          <div
            className={`w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-2 sm:px-3 py-1 [@media(max-height:450px)]:py-0.5 border-b text-[10px] sm:text-xs font-bold shrink-0 z-20 transition-colors duration-300 ${
              isChallengeClearedOverdue
                ? 'bg-slate-800/95 border-slate-500/80 text-slate-200'
                : challengeState.status === 'cleared'
                  ? 'bg-emerald-950/95 border-amber-400/80 text-emerald-100'
                  : challengeState.status === 'failed'
                    ? 'bg-rose-950/95 border-rose-400/80 text-rose-100'
                    : isCritical
                      ? 'bg-rose-950/90 border-rose-500/80 text-rose-100'
                      : isWarning || isChallengeOverdue
                        ? 'bg-amber-950/70 border-amber-400/70 text-amber-100'
                        : currentChallengeDef.kind === 'walkout_crisis'
                          ? 'bg-orange-950/90 border-amber-400/70 text-amber-100'
                          : 'bg-[#0b1f29] border-teal-700/60 text-slate-100'
            }`}>
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="text-xs sm:text-sm leading-none shrink-0">
                {currentChallengeDef.icon}
              </span>
              <span
                className="font-extrabold text-amber-300 whitespace-nowrap"
                style={{fontFamily: THEME.displayFont}}>
                {currentChallengeDef.name}
              </span>
              {(challengeState.status === 'failed' ||
                (challengeState.status === 'active' && isChallengeOverdue)) && (
                <span className="px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-white text-[9.5px] sm:text-[10px] font-black uppercase whitespace-nowrap shadow-sm">
                  ⚠ PENDING (OVERDUE)
                </span>
              )}
              <span className="max-[640px]:hidden text-slate-300 font-medium whitespace-normal break-words leading-snug">
                — {currentChallengeDef.shortGoal}
              </span>
            </div>

            <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 flex-wrap ml-auto max-w-full">
              {challengeState.status === 'cleared' &&
                (isChallengeClearedOverdue ? (
                  <div
                    key={`challenge-cleared-overdue-${gameState.level}`}
                    style={{
                      animation:
                        'challengeBadgePop 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                      fontFamily: THEME.displayFont,
                    }}
                    className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg bg-slate-600 border border-slate-300 text-slate-100 font-extrabold text-[10px] sm:text-xs shadow whitespace-nowrap">
                    <span>✓ Pending Cleared (No Reward)</span>
                  </div>
                ) : (
                  <div
                    key={`challenge-cleared-${gameState.level}`}
                    style={{
                      animation:
                        'challengeBadgePop 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                      fontFamily: THEME.displayFont,
                    }}
                    className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border-2 border-amber-100 text-slate-950 font-black text-[10.5px] sm:text-xs shadow-[0_0_16px_rgba(251,191,36,0.55)] whitespace-nowrap">
                    <span>★</span>
                    <span>Challenge Cleared! +8% Bonus</span>
                  </div>
                ))}

              {challengeState.status === 'failed' && (
                <button
                  type="button"
                  onClick={handleRetryChallenge}
                  className="px-2.5 py-1 min-h-[34px] rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] sm:text-xs shadow border border-slate-900 transition-colors text-center leading-tight">
                  ↻ Retry Pending Challenge (0 Reward — Clear Only)
                </button>
              )}

              {challengeState.status === 'active' && (
                <>
                  {/* Lv.1 Progress */}
                  {gameState.level === 1 && (
                    <span className="max-[420px]:hidden px-1.5 py-0.5 rounded bg-slate-900/90 border border-teal-500/50 text-teal-200 text-[10px] whitespace-nowrap">
                      Badge{' '}
                      {taskRuntime.completedIds.some((id) =>
                        id.includes('_badge'),
                      )
                        ? '✓'
                        : '○'}{' '}
                      • Kit{' '}
                      {taskRuntime.completedIds.some((id) =>
                        id.includes('_kit'),
                      )
                        ? '✓'
                        : '○'}
                    </span>
                  )}
                  {/* Lv.2 Dual Walk-In Patience Mini-Bars */}
                  {gameState.level === 2 &&
                    Object.entries(challengeState.walkInPatience).map(
                      ([tid, p]) => {
                        const done = taskRuntime.completedIds.includes(tid);
                        const ratio = p.max > 0 ? p.left / p.max : 1;
                        return (
                          <span
                            key={tid}
                            className={`px-1.5 py-0.5 rounded border text-[9.5px] sm:text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                              done
                                ? 'bg-emerald-900/80 border-emerald-400 text-emerald-200'
                                : ratio < 0.25
                                  ? 'bg-rose-900/90 border-rose-400 text-rose-200 animate-pulse'
                                  : ratio < 0.5
                                    ? 'bg-amber-900/80 border-amber-400 text-amber-200'
                                    : 'bg-slate-900/90 border-emerald-500/60 text-emerald-200'
                            }`}>
                            {p.name.split(' ')[0]}:{' '}
                            {done ? '✓' : `${Math.ceil(p.left)}s`}
                          </span>
                        );
                      },
                    )}
                  {/* Lv.4 VIP Walkthrough Progress */}
                  {gameState.level === 4 && (
                    <span className="max-[440px]:hidden px-1.5 py-0.5 rounded bg-slate-900/90 border border-teal-500/50 text-teal-200 text-[10px] whitespace-nowrap">
                      Desk {challengeState.lv4DeskFilled ? '✓' : '○'} • Esc{' '}
                      {challengeState.lv4EscalationDone ? '✓' : '○'}
                    </span>
                  )}
                  {/* Lv.5 Budget Freeze Floor Pill */}
                  {gameState.level === 5 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-cyan-950 border border-cyan-400 text-cyan-200 text-[9.5px] sm:text-[10px] font-black whitespace-nowrap">
                      BUDGET &ge;55%: {kpis.budget}%
                    </span>
                  )}
                  {/* Lv.6 IT Sprint Progress */}
                  {gameState.level === 6 && (
                    <span className="max-[420px]:hidden px-1.5 py-0.5 rounded bg-slate-900/90 border border-teal-500/50 text-teal-200 text-[10px] whitespace-nowrap">
                      IT Hires: {challengeState.lv6ItHires}/2
                    </span>
                  )}
                  {/* Lv.8 Walkout Crisis Progress */}
                  {gameState.level === 8 && (
                    <span className="max-[440px]:hidden px-1.5 py-0.5 rounded bg-slate-900/90 border border-amber-400/60 text-amber-200 text-[10px] whitespace-nowrap">
                      Esc {Math.min(2, challengeState.lv8EscalationsDone)}/2 •
                      Boost {challengeState.lv8MoraleBoostDone ? '✓' : '☕'}
                    </span>
                  )}
                  {/* Lv.9 Triple Tightrope Floor Pill */}
                  {gameState.level === 9 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-950 border border-amber-400 text-amber-200 text-[9.5px] sm:text-[10px] font-black whitespace-nowrap">
                      ALL &ge;65%:{' '}
                      {Math.min(kpis.happiness, kpis.budget, kpis.trust)}%
                    </span>
                  )}
                  {/* Lv.10 CHRO Finale Progress */}
                  {gameState.level === 10 && (
                    <span className="max-[480px]:hidden px-1.5 py-0.5 rounded bg-slate-900/90 border border-amber-400/60 text-amber-200 text-[10px] whitespace-nowrap">
                      VP{' '}
                      {taskRuntime.completedIds.includes('l10_vp_retention')
                        ? '✓'
                        : '○'}{' '}
                      • Exec{' '}
                      {taskRuntime.completedIds.includes('l10_urgent_exec')
                        ? '✓'
                        : '○'}{' '}
                      • Seal{' '}
                      {taskRuntime.completedIds.includes('l10_final_chro_seal')
                        ? '✓'
                        : '○'}
                    </span>
                  )}

                  {/* PROMINENT DIGITAL COUNTDOWN PILL + SMOOTH DRAINING PROGRESS BAR (LV.1-LV.10) */}
                  <div
                    className={`flex flex-col items-stretch min-w-[136px] sm:min-w-[168px] shrink-0 rounded-lg overflow-hidden border transition-all duration-200 ${
                      isCritical
                        ? 'bg-rose-600/95 border-rose-200 shadow-[0_0_14px_rgba(244,63,94,0.7)] animate-pulse'
                        : isWarning
                          ? 'bg-amber-400/25 border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                          : 'bg-slate-950/90 border-teal-400/80 shadow-sm'
                    }`}>
                    <div className="flex items-center justify-between gap-1.5 px-2 sm:px-2.5 py-0.5">
                      <span
                        className={`text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase whitespace-nowrap ${
                          isCritical
                            ? 'text-rose-100'
                            : isWarning
                              ? 'text-amber-300'
                              : 'text-teal-300'
                        }`}>
                        TIME LEFT:
                      </span>
                      <span
                        className={`font-mono font-black tabular-nums text-[11px] sm:text-xs tracking-tight whitespace-nowrap ${
                          isCritical
                            ? 'text-white'
                            : isWarning
                              ? 'text-amber-100'
                              : 'text-emerald-100'
                        }`}>
                        {formatCountdownMMSS(challengeState.timeLeft)}
                      </span>
                    </div>
                    <div
                      className={`w-full h-1.5 overflow-hidden ${
                        isCritical
                          ? 'bg-rose-950/90'
                          : isWarning
                            ? 'bg-amber-950/90'
                            : 'bg-slate-900'
                      }`}>
                      <div
                        className={`h-full transition-[width,background-color] duration-150 ease-linear ${
                          isCritical
                            ? 'bg-rose-200'
                            : isWarning
                              ? 'bg-amber-400'
                              : 'bg-gradient-to-r from-teal-400 to-emerald-400'
                        }`}
                        style={{width: `${timeRatioPct}%`}}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* LIVE OFFICE INCIDENT BANNER (COMPACT • WORD-WRAPPED • CLICKABLE)    */}
      {/* =================================================================== */}
      {gameState.status === 'PLAYING' &&
        (facilityAlert || managerEscalation || employeeComplaint) && (
          <div className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-center sm:justify-between gap-1.5 px-2 sm:px-3 py-1 bg-[#1b0d14]/95 border-b border-rose-500/75 text-[10px] sm:text-xs font-extrabold shrink-0 z-20 shadow-md">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 min-w-0 flex-1">
              {facilityAlert && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsChecklistOpen(false);
                    setIsBuildingMapOpen(true);
                  }}
                  className={`flex flex-wrap items-center justify-center gap-1.5 px-2 py-0.5 rounded-xl border transition-colors whitespace-normal break-words text-left max-w-full ${
                    facilityAlert.timeLeft < 12
                      ? 'bg-rose-600 border-rose-200 text-white animate-pulse'
                      : 'bg-amber-500/25 hover:bg-amber-500/35 border-amber-400 text-amber-100'
                  }`}>
                  <span>⚠️</span>
                  <span className="leading-snug">{facilityAlert.title}</span>
                  <span className="px-1.5 py-0 rounded bg-black/40 text-amber-300 text-[9.5px] font-black whitespace-nowrap">
                    {ROOM_META[facilityAlert.room].shortName}
                  </span>
                  <span className="font-mono tabular-nums text-white font-black whitespace-nowrap">
                    {formatCountdownMMSS(facilityAlert.timeLeft)}
                  </span>
                  <span className="max-[520px]:hidden text-rose-200 text-[9.5px] font-black whitespace-nowrap">
                    (-{difficulty === 'hard' ? 3 : 1}% Happy / 5s)
                  </span>
                </button>
              )}

              {managerEscalation && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsChecklistOpen(false);
                    setIsBuildingMapOpen(true);
                  }}
                  className={`flex flex-wrap items-center justify-center gap-1.5 px-2 py-0.5 rounded-xl border transition-colors whitespace-normal break-words text-left max-w-full ${
                    managerEscalation.timeLeft < 15
                      ? 'bg-rose-600 border-rose-200 text-white animate-pulse'
                      : 'bg-amber-600/30 hover:bg-amber-600/45 border-amber-300 text-amber-100'
                  }`}>
                  <span>👔</span>
                  <span className="leading-snug">
                    {managerEscalation.phase === 'mediation'
                      ? `Coaching Check → HR Mediation Room`
                      : `MANAGER ESCALATION: ${managerEscalation.headline}`}
                  </span>
                  <span className="px-1.5 py-0 rounded bg-black/40 text-amber-300 text-[9.5px] font-black whitespace-nowrap">
                    HR Wing
                  </span>
                  <span className="font-mono tabular-nums text-white font-black whitespace-nowrap">
                    {formatCountdownMMSS(managerEscalation.timeLeft)}
                  </span>
                </button>
              )}

              {employeeComplaint && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsChecklistOpen(false);
                    setIsBuildingMapOpen(true);
                  }}
                  className={`flex flex-wrap items-center justify-center gap-1.5 px-2 py-0.5 rounded-xl border transition-colors whitespace-normal break-words text-left max-w-full ${
                    employeeComplaint.timeLeft < 12
                      ? 'bg-rose-600 border-rose-200 text-white animate-pulse'
                      : 'bg-fuchsia-700/35 hover:bg-fuchsia-700/50 border-fuchsia-300 text-fuchsia-100'
                  }`}>
                  <span>🗣️</span>
                  <span className="leading-snug">
                    {employeeComplaint.phase === 'mediation'
                      ? `Mediate → HR Mediation Room`
                      : employeeComplaint.phase === 'terminal'
                        ? `Approve Benefits → HR ATS Terminal`
                        : `COMPLAINT: ${employeeComplaint.employeeName} at HR Desk`}
                  </span>
                  <span className="px-1.5 py-0 rounded bg-black/40 text-amber-300 text-[9.5px] font-black whitespace-nowrap">
                    HR Wing
                  </span>
                  <span className="font-mono tabular-nums text-white font-black whitespace-nowrap">
                    {formatCountdownMMSS(employeeComplaint.timeLeft)}
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsChecklistOpen(false);
                setIsBuildingMapOpen(true);
              }}
              className="shrink-0 min-h-[30px] px-2.5 py-0.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shadow whitespace-nowrap">
              Map →
            </button>
          </div>
        )}

      {/* =================================================================== */}
      {/* PLAYABLE 2D AUTO-ADAPTIVE DPR FULL-VIEWPORT DEPARTMENT CANVAS       */}
      {/* =================================================================== */}
      <div
        ref={canvasContainerRef}
        className="flex-1 w-full min-h-0 flex items-center justify-center relative bg-[#0b1e26] overflow-hidden">
        {assetsReady && (
          <canvas
            ref={canvasRef}
            className="w-full h-full block shadow-2xl cursor-pointer touch-none"
          />
        )}

        {/* TOP-LEFT COMPACT ROOM & HEADCOUNT BADGE + COLLAPSIBLE TASK CHECKLIST */}
        {gameState.status === 'PLAYING' && !isModalBlockingRef.current && (
          <div className="absolute top-2 left-2 z-20 flex flex-col gap-1.5 max-w-[min(320px,calc(100%-16px))]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-full bg-[#0f2732]/92 border border-teal-400/60 text-teal-200 text-[10px] sm:text-[11px] font-extrabold shadow backdrop-blur-sm truncate"
                style={{fontFamily: THEME.displayFont}}>
                📍 {ROOM_META[currentRoom].shortName}
                {currentRoom === 'hr' ||
                currentRoom === 'it' ||
                currentRoom === 'finance' ||
                currentRoom === 'sales'
                  ? ` (${deptHeadcounts[currentRoom].occupied}/${deptHeadcounts[currentRoom].total})`
                  : ''}
              </span>
              {careerMode === 'standard' && (
                <span className="px-2 py-0.5 rounded-full bg-[#102a36]/90 border border-amber-400/50 text-amber-300 text-[10px] font-extrabold shadow">
                  Wave {taskRuntime.wave}/2
                </span>
              )}
              {activeInventoryItem && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 border-2 border-slate-950 text-slate-950 text-[10px] font-black shadow flex items-center gap-1">
                  <span>
                    {activeInventoryItem.icon === 'award_trophy'
                      ? '🏆🎖️'
                      : activeInventoryItem.icon === 'celebration_box'
                        ? '🎂🎁'
                        : activeInventoryItem.icon === 'laptop_badge'
                          ? '💻🪪'
                          : '📚'}
                  </span>
                  <span>
                    Carrying: {activeInventoryItem.itemName} →{' '}
                    {activeInventoryItem.deliverRoomName}
                  </span>
                </span>
              )}
            </div>

            {isChecklistOpen && (
              <div className="w-[min(336px,calc(100vw-16px))] rounded-2xl bg-[#0e242f]/96 border-2 border-teal-400/70 text-slate-100 shadow-2xl p-2.5 flex flex-col gap-1.5 backdrop-blur-sm max-h-[min(56dvh,calc(90dvh-160px))] overflow-y-auto overscroll-contain touch-auto">
                <div className="flex items-center justify-between gap-2 border-b border-teal-800 pb-1.5">
                  <div className="flex flex-col">
                    <span
                      className="text-xs font-extrabold text-amber-300"
                      style={{fontFamily: THEME.displayFont}}>
                      {careerMode === 'fast_track'
                        ? 'Fast-Track Tasks'
                        : `Wave ${taskRuntime.wave} Tasks`}{' '}
                      ({tasksDoneCount}/{totalTasksThisLevel})
                    </span>
                    <span className="text-[10px] text-teal-200/80">
                      {gameState.level < TOTAL_LEVELS
                        ? 'Final task: Seat Your Replacement to Promote!'
                        : 'Final task: CHRO Policy Seal in Boardroom!'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsChecklistOpen(false);
                    }}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  {allLevelTasks
                    .filter(
                      (t) =>
                        careerMode === 'fast_track' ||
                        t.wave === taskRuntime.wave,
                    )
                    .map((t) => {
                      const done = taskRuntime.completedIds.includes(t.id);
                      const attStatus =
                        taskRuntime.taskAttemptStatus[t.id] ?? 'first_attempt';
                      const isOverduePending =
                        !done && attStatus === 'pending_overdue';
                      const isClearedOverdue =
                        done && attStatus === 'cleared_overdue';
                      const unlocked = isTaskUnlocked(
                        t,
                        allLevelTasks,
                        taskRuntime,
                      );
                      const stepInfo = unlocked
                        ? computeTaskStepInfo(t, taskRuntime, gameState.level)
                        : null;
                      const targetRoom: RoomId = stepInfo?.room ?? 'hr';
                      const hardTimer =
                        difficulty === 'hard' && !done && unlocked
                          ? taskTimers[t.id]
                          : undefined;
                      return (
                        <div
                          key={t.id}
                          className={`flex flex-col gap-1 px-2 py-1.5 rounded-lg border text-[11px] ${
                            isClearedOverdue
                              ? 'bg-slate-800/80 border-slate-500/60 text-slate-300 opacity-85'
                              : done
                                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 opacity-85'
                                : isOverduePending
                                  ? 'bg-rose-950/85 border-amber-400 text-amber-100'
                                  : !unlocked
                                    ? 'bg-slate-900/50 border-slate-700/60 text-slate-400'
                                    : 'bg-slate-900/85 border-slate-700 text-slate-100'
                          }`}>
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <span className="shrink-0 font-black">
                                {done
                                  ? '✓'
                                  : isOverduePending
                                    ? '⚠'
                                    : !unlocked
                                      ? '🔒'
                                      : '•'}
                              </span>
                              <span
                                className={`truncate font-semibold ${
                                  done ? 'line-through' : ''
                                }`}>
                                {t.shortLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {hardTimer && !hardTimer.expired && (
                                <span
                                  className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-black tabular-nums whitespace-nowrap ${
                                    hardTimer.left < 12
                                      ? 'bg-rose-600 text-white animate-pulse'
                                      : hardTimer.left < 25
                                        ? 'bg-amber-400 text-slate-950'
                                        : 'bg-slate-800 border border-teal-500/60 text-teal-200'
                                  }`}>
                                  ⏱ {formatCountdownMMSS(hardTimer.left)}
                                </span>
                              )}
                              {isOverduePending && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-white text-[8.5px] font-black uppercase whitespace-nowrap">
                                  ⚠ PENDING (OVERDUE)
                                </span>
                              )}
                              {isClearedOverdue && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-600 text-slate-200 text-[8.5px] font-extrabold whitespace-nowrap">
                                  Cleared (Overdue)
                                </span>
                              )}
                              {done && !isClearedOverdue && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-700/80 text-emerald-100 text-[8.5px] font-extrabold whitespace-nowrap">
                                  On-Time
                                </span>
                              )}
                              {!done && unlocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.playConfirmSelect();
                                    setIsChecklistOpen(false);
                                    if (targetRoom !== currentRoom) {
                                      requestRoomTransition(targetRoom);
                                    }
                                  }}
                                  className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400/90 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black">
                                  {ROOM_META[targetRoom].shortName}
                                </button>
                              )}
                            </div>
                          </div>
                          {hardTimer?.expired && !done && (
                            <button
                              type="button"
                              onClick={() => handleRetryTaskTimer(t.id)}
                              className="w-full py-1 px-2 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black text-center shadow">
                              ↻ Retry Pending Task (0 Reward — Clear Only)
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TOP-CENTER STEP-BY-STEP PIPELINE BANNER + ZERO-QUIZ PROMOTE CTA */}
        {gameState.status === 'PLAYING' && !isModalBlockingRef.current && (
          <div className="absolute top-9 min-[900px]:top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-2 w-full max-w-[min(640px,96%)] flex flex-col items-center gap-1.5">
            {primaryStepInfo && !canPromoteNow && (() => {
              const focusedTimer =
                difficulty === 'hard'
                  ? taskTimers[primaryStepInfo.taskId]
                  : undefined;
              const isFocusedOverdue =
                taskRuntime.taskAttemptStatus[primaryStepInfo.taskId] ===
                'pending_overdue';
              return (
                <div
                  className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-2xl border text-[#fdfaf2] text-[10.5px] sm:text-xs font-bold shadow-xl backdrop-blur-sm text-center max-w-full leading-snug ${
                    isFocusedOverdue
                      ? 'bg-rose-950/95 border-amber-400'
                      : 'bg-[#102a36]/95 border-amber-400/90'
                  }`}>
                  {isFocusedOverdue ? (
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-white text-[9px] font-black uppercase shrink-0">
                      ⚠ PENDING (OVERDUE)
                    </span>
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span className="whitespace-normal break-words">
                    {primaryStepInfo.instruction}
                  </span>
                  {focusedTimer && !focusedTimer.expired && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black tabular-nums shrink-0 ${
                        focusedTimer.left < 12
                          ? 'bg-rose-600 text-white animate-pulse'
                          : focusedTimer.left < 25
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 border border-teal-400 text-teal-200'
                      }`}>
                      ⏱ {formatCountdownMMSS(focusedTimer.left)}
                    </span>
                  )}
                  {focusedTimer?.expired && (
                    <button
                      type="button"
                      onClick={() =>
                        handleRetryTaskTimer(primaryStepInfo.taskId)
                      }
                      className="px-2 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black shrink-0 shadow">
                      ↻ Retry (0 Reward)
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Crisp Auto-Dismissing Clear Outcome Toast (Green On-Time vs Neutral/Amber Mistake vs Grey Overdue) */}
            {clearOutcomeToast && (
              <div
                key={clearOutcomeToast.id}
                style={{
                  animation:
                    'challengeBadgePop 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  fontFamily: THEME.displayFont,
                }}
                className={`pointer-events-none px-3.5 py-1 rounded-full border-2 font-black text-[11px] sm:text-xs shadow-xl text-center max-w-full whitespace-normal break-words ${
                  clearOutcomeToast.variant === 'on_time'
                    ? 'bg-emerald-600 border-emerald-200 text-white'
                    : clearOutcomeToast.variant === 'mistake'
                      ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                      : 'bg-slate-700 border-slate-300 text-slate-100'
                }`}>
                {clearOutcomeToast.text}
              </div>
            )}

            {/* Synchronized 50s Cross-Room Exit Offboarding Timer Pill (0px2 overlap with touch controls!) */}
            {exitTimerState && (
              <div
                className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-3 py-1 rounded-2xl border-2 text-[10px] sm:text-xs font-black shadow-xl backdrop-blur-sm max-w-full ${
                  exitTimerState.expired
                    ? 'bg-rose-950/95 border-rose-400 text-rose-100'
                    : exitTimerState.timeLeft < 10
                      ? 'bg-rose-600/95 border-rose-200 text-white animate-pulse'
                      : 'bg-[#0e2633]/95 border-cyan-400 text-cyan-100'
                }`}>
                <span>
                  🚪 Exit Clearance ({exitTimerState.employeeName} • Step{' '}
                  {exitTimerState.step}/3)
                </span>
                {(exitTimerState.expired ||
                  taskRuntime.taskAttemptStatus[exitTimerState.taskId] ===
                    'pending_overdue') && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-white text-[9px] font-black uppercase">
                    ⚠ PENDING (OVERDUE)
                  </span>
                )}
                {exitTimerState.expired ? (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      const fresh: ExitTimerState = {
                        ...exitTimerState,
                        timeLeft: exitTimerState.maxTime,
                        expired: false,
                      };
                      exitTimerRef.current = fresh;
                      setExitTimerState(fresh);
                      lastExitTickSecRef.current = 999;
                    }}
                    className="px-2.5 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shadow">
                    ↻ Retry Pending Task (0 Reward — Clear Only)
                  </button>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-950/75 font-mono tabular-nums text-amber-300">
                    {formatCountdownMMSS(exitTimerState.timeLeft)}
                  </span>
                )}
              </div>
            )}

            {/* Promotion Appraisal Letter Trigger once Replacement is Seated! */}
            {canPromoteNow && (
              <button
                type="button"
                onClick={openPromotionAppraisalLetter}
                className="pointer-events-auto flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-xl border-2 border-slate-900 animate-bounce transition-transform">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {gameState.level < TOTAL_LEVELS
                    ? `Promote to ${nextRankTitle} (Appraisal Letter) →`
                    : 'Review CHRO Executive Appraisal →'}
                </span>
              </button>
            )}

            {/* Tactile KPI Recovery Option if all tasks done but KPI <= 60% */}
            {allTasksCompletedThisLevel && !allKpisAboveThreshold && (
              <button
                type="button"
                onClick={openKpiRecoveryStation}
                className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-600 hover:bg-sky-500 border-2 border-white text-white text-[10.5px] sm:text-xs font-extrabold shadow-lg">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>
                  KPI &le; {thresholdVal}% — Run Quick HR Balance Tune-Up (+14%)
                </span>
              </button>
            )}

            {challengeState.status === 'active' &&
              challengeState.graceLeft > 0 && (
                <div className="px-3.5 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs shadow-xl border-2 border-slate-900">
                  ⚡ Challenge Active: {currentChallengeDef.icon}{' '}
                  {currentChallengeDef.name}
                </div>
              )}

            {waveBannerText && (
              <div className="px-3.5 py-1 rounded-full bg-emerald-500 text-slate-950 font-black text-xs shadow-xl border border-white animate-pulse">
                ★ {waveBannerText} ★
              </div>
            )}

            {wardrobeToastText && (
              <div className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-slate-950 font-black text-xs shadow-xl border-2 border-slate-900">
                {wardrobeToastText}
              </div>
            )}
          </div>
        )}

        {/* FLOATING DEPARTMENT SOP AUDIT CLIPBOARD (60s Timer • Safe Top-Right, 0px2 Touch Overlap!) */}
        {sopAuditState &&
          activeSopAuditTask &&
          gameState.status === 'PLAYING' &&
          !isModalBlockingRef.current && (
            <div
              className={`absolute top-2 right-2 z-[26] rounded-2xl bg-[#fdfaf2]/97 text-[#12222c] border-2 border-[#102a36] shadow-2xl backdrop-blur-sm flex flex-col overflow-hidden transition-all ${
                isSopClipboardCollapsed
                  ? 'w-auto max-w-[min(270px,calc(100%-16px))]'
                  : 'w-[min(300px,calc(100%-16px))] [@media(max-height:450px)]:w-[min(272px,48vw)] max-h-[calc(100%-230px)] sm:max-h-[calc(100%-130px)] [@media(max-height:450px)]:max-h-[calc(100%-116px)]'
              }`}>
              {/* Clipboard Top Clip Header + Live 60s Countdown */}
              <div
                className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-white ${
                  sopAuditState.expired
                    ? 'bg-rose-700'
                    : sopAuditState.timeLeft < 10
                      ? 'bg-rose-600 animate-pulse'
                      : sopAuditState.timeLeft < 20
                        ? 'bg-amber-600'
                        : 'bg-[#102a36]'
                }`}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs leading-none shrink-0">📋</span>
                  <div className="min-w-0">
                    <div
                      className="text-[11px] font-black text-amber-300 truncate leading-tight"
                      style={{fontFamily: THEME.displayFont}}>
                      SOP Audit: {ROOM_META[sopAuditState.department].shortName}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap text-[9.5px] font-bold text-slate-200 leading-tight">
                      <span>
                        Verified: {sopAuditState.verifiedIds.length}/3
                      </span>
                      {(sopAuditState.expired ||
                        taskRuntime.taskAttemptStatus[sopAuditState.taskId] ===
                          'pending_overdue') && (
                        <span className="px-1 py-0 rounded bg-rose-600 border border-amber-300 text-white text-[8.5px] font-black uppercase">
                          ⚠ PENDING (OVERDUE)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/35 font-mono font-black text-[11px] tabular-nums text-white">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{formatCountdownMMSS(sopAuditState.timeLeft)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSopClipboardCollapsed((c) => !c);
                    }}
                    aria-label={
                      isSopClipboardCollapsed
                        ? 'Expand Audit Clipboard'
                        : 'Collapse Audit Clipboard'
                    }
                    className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 text-white text-[10px] font-black">
                    {isSopClipboardCollapsed ? '▾' : '▴'}
                  </button>
                </div>
              </div>

              {/* Draining Timer Strip */}
              <div className="w-full h-1.5 bg-slate-300 shrink-0">
                <div
                  className={`h-full transition-[width] duration-150 ease-linear ${
                    sopAuditState.expired || sopAuditState.timeLeft < 10
                      ? 'bg-rose-500'
                      : sopAuditState.timeLeft < 20
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${clamp(
                      (sopAuditState.timeLeft /
                        Math.max(1, sopAuditState.maxTime)) *
                        100,
                      0,
                      100,
                    )}%`,
                  }}
                />
              </div>

              {!isSopClipboardCollapsed && (
                <div className="p-2 flex flex-col gap-1.5 overflow-y-auto overscroll-contain touch-auto">
                  {sopAuditState.expired && difficulty !== 'hard' ? (
                    <div className="p-2.5 rounded-xl bg-rose-50 border-2 border-rose-400 text-center flex flex-col items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 border border-amber-300 text-white text-[9.5px] font-black uppercase">
                        ⚠ PENDING (OVERDUE)
                      </span>
                      <div className="text-xs font-black text-rose-800">
                        ⏱️ 60s SOP Audit Timer Expired!
                      </div>
                      <p className="text-[10.5px] font-semibold text-rose-700 leading-snug">
                        -6% Trust penalty applied. Finish all 3 stations on{' '}
                        {ROOM_META[sopAuditState.department].shortName} on retry
                        to clear your checklist (0 pts • 0 KPI reward).
                      </p>
                      <button
                        type="button"
                        onClick={handleRetrySopAudit}
                        className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] leading-tight shadow border border-slate-900 flex items-center justify-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 shrink-0" />
                        <span>Retry Pending Task (0 Reward — Clear Only)</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {difficulty === 'hard' && sopAuditState.expired && (
                        <HardModeTimeoutBanner onRetry={handleRetrySopAudit} />
                      )}
                      {difficulty === 'hard' &&
                        Boolean(miniGameMistakeMap[sopAuditState.taskId]) && (
                          <HardModeMistakeBadge />
                        )}
                      {currentRoom !== sopAuditState.department && (
                        <div className="px-2 py-1 rounded-lg bg-amber-100 border border-amber-400 text-[10.5px] font-bold text-[#102a36] flex items-center justify-between gap-1.5">
                          <span>
                            Return to {ROOM_META[sopAuditState.department].shortName} to inspect!
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              requestRoomTransition(sopAuditState.department)
                            }
                            className="px-1.5 py-0.5 rounded bg-[#102a36] text-amber-300 text-[9.5px] font-black shrink-0">
                            Go →
                          </button>
                        </div>
                      )}

                      {sopAuditState.lastFeedback && (
                        <div
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border leading-snug ${
                            sopAuditState.lastFeedback.good
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : 'bg-rose-50 border-rose-400 text-rose-900'
                          }`}>
                          {sopAuditState.lastFeedback.text}
                        </div>
                      )}

                      {activeSopAuditTask.criteria.map((crit, idx) => {
                        const isInspected =
                          sopAuditState.inspectedIds.includes(crit.id);
                        const isVerified =
                          sopAuditState.verifiedIds.includes(crit.id);
                        return (
                          <div
                            key={crit.id}
                            className={`p-2 rounded-xl border-2 flex flex-col gap-1 transition-all ${
                              isVerified
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                : isInspected
                                  ? 'bg-white border-amber-500 shadow-sm'
                                  : 'bg-slate-100/90 border-slate-300 text-slate-700'
                            }`}>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-black text-[#102a36] truncate">
                                {idx + 1}. {crit.label}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                                  isVerified
                                    ? crit.passesSop
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-rose-600 text-white'
                                    : isInspected
                                      ? 'bg-amber-400 text-slate-950'
                                      : 'bg-slate-300 text-slate-700'
                                }`}>
                                {isVerified
                                  ? crit.passesSop
                                    ? 'PASSED ✓'
                                    : 'FLAGGED ⚑'
                                  : isInspected
                                    ? 'DECIDE'
                                    : 'INSPECT'}
                              </span>
                            </div>

                            {!isInspected ? (
                              <div className="text-[10px] font-semibold text-slate-600">
                                Walk to <strong>{crit.stationLabel}</strong> &amp;
                                interact to reveal finding.
                              </div>
                            ) : (
                              <>
                                <div
                                  className={`text-[10.5px] font-bold px-2 py-1 rounded-lg border leading-snug ${
                                    crit.passesSop
                                      ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                                      : 'bg-rose-50/90 border-rose-300 text-rose-950'
                                  }`}>
                                  {crit.findingText}
                                </div>
                                {!isVerified && (
                                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMarkSopCriterion(crit, true)
                                      }
                                      className="min-h-[42px] px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10.5px] shadow-sm active:scale-95">
                                      PASSED ✓
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMarkSopCriterion(crit, false)
                                      }
                                      className="min-h-[42px] px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[10.5px] shadow-sm active:scale-95">
                                      FLAGGED ⚑
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

        {/* SEATED EMPLOYEE DESK TOOLTIP CARD (Hover on Desktop / Tap on Touch, Safe Top-Right!) */}
        {activeDeskTooltip &&
          gameState.status === 'PLAYING' &&
          !isModalBlockingRef.current &&
          !policyTipOpen &&
          !sopAuditState && (
            <div className="absolute top-2 right-2 z-[24] w-[min(275px,calc(100%-16px))] rounded-2xl bg-[#fdfaf2]/96 text-[#12222c] border-2 border-[#14967f] shadow-2xl p-2.5 flex items-start justify-between gap-2 backdrop-blur-sm">
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-[#102a36] text-amber-300 text-[9.5px] font-black uppercase">
                    {activeDeskTooltip.isPlayerDesk
                      ? 'Your Active Workspace'
                      : activeDeskTooltip.legacyRankLevel
                        ? `★ Legacy Replacement (Lv.${activeDeskTooltip.legacyRankLevel})`
                        : activeDeskTooltip.hiredByPlayer
                          ? '★ Hired by You'
                          : 'Seated Employee'}
                  </span>
                </div>
                <div
                  className="text-sm font-extrabold text-[#102a36] mt-0.5 truncate"
                  style={{fontFamily: THEME.displayFont}}>
                  {activeDeskTooltip.name}
                </div>
                <div className="text-xs font-bold text-[#14967f] truncate">
                  {activeDeskTooltip.role}
                </div>
                <div className="text-[10.5px] font-semibold text-[#4c6270] truncate">
                  {activeDeskTooltip.departmentLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDeskTooltip(null)}
                aria-label="Close employee card"
                className="p-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {/* HR FILING CABINET POLICY TIP POPOVER (Safe Top-Right!) */}
        {policyTipOpen &&
          gameState.status === 'PLAYING' &&
          !isModalBlockingRef.current &&
          currentPolicyTip && (
            <div className="absolute top-2 right-2 z-[25] w-[min(310px,calc(100%-16px))] rounded-2xl bg-[#fdfaf2]/95 text-[#12222c] border-2 border-sky-500 shadow-2xl p-3 flex flex-col gap-1.5 backdrop-blur-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
                    HR Policy Archive • {currentPolicyTip.category}
                  </span>
                  <h3
                    className="text-xs sm:text-sm font-extrabold text-[#102a36] leading-snug"
                    style={{fontFamily: THEME.displayFont}}>
                    {currentPolicyTip.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setPolicyTipOpen(false);
                  }}
                  aria-label="Close HR Policy Tip"
                  className="p-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] sm:text-xs text-[#243944] leading-relaxed">
                {currentPolicyTip.tip}
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-[#e2d8c3]">
                <span className="text-[10px] font-bold text-[#4c6270]">
                  Tip {(policyTipIndex % levelPolicyTips.length) + 1}/
                  {levelPolicyTips.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playHoverMicroTone();
                    gameAudio.playCrispClick();
                    setPolicyTipIndex((idx) => idx + 1);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#102a36] hover:bg-[#193d4e] text-amber-300 text-[11px] font-extrabold">
                  Next Tip →
                </button>
              </div>
            </div>
          )}

        {/* Bottom-Center Inventory Slot Pill (Desktop only — 0px2 overlap with mobile touch controls!) */}
        {gameState.status === 'PLAYING' &&
          !isModalBlockingRef.current &&
          !showTouchControls &&
          activeInventoryItem && (
            <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-[#102a36]/95 border-2 border-amber-400 text-[#fdfaf2] shadow-2xl backdrop-blur-sm">
              <span className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300 flex items-center justify-center text-lg leading-none shrink-0">
                {activeInventoryItem.icon === 'award_trophy'
                  ? '🏆'
                  : activeInventoryItem.icon === 'celebration_box'
                    ? '🎂'
                    : activeInventoryItem.icon === 'laptop_badge'
                      ? '💻'
                      : '📚'}
              </span>
              <div className="flex flex-col leading-tight">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-300">
                  Inventory Slot
                </span>
                <span className="text-xs font-extrabold text-white whitespace-nowrap">
                  {activeInventoryItem.itemName} →{' '}
                  <span className="text-emerald-300">
                    {activeInventoryItem.deliverRoomName}
                  </span>
                </span>
              </div>
            </div>
          )}

        {/* Compact Touch Hint Bar (Strictly below 38px touch controls baseline — 0px2 overlap!) */}
        {gameState.status === 'PLAYING' &&
          !isModalBlockingRef.current &&
          showTouchControls && (
            <div
              style={{
                bottom: 'calc(4px + env(safe-area-inset-bottom, 0px))',
              }}
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-teal-400/50 text-[9.5px] sm:text-[10.5px] text-teal-100 font-bold text-center leading-tight whitespace-normal break-words max-w-[calc(100%-16px)] shadow">
              Tap Floor to Walk • Tap &apos;!&apos; or Doors to Interact • Map
              (M)
            </div>
          )}
      </div>

      {/* Dedicated Non-Overlapping Controls Footer Bar (0px overlap with desks/VACANT badges!) */}
      {gameState.status === 'PLAYING' &&
        !isModalBlockingRef.current &&
        !showTouchControls && (
          <div className="shrink-0 w-full bg-[#0f2732] border-t border-teal-800/60 px-3 py-1 text-center text-[10.5px] sm:text-[11px] text-teal-100 font-medium leading-tight z-20">
            WASD / Click Floor to Walk • Click &apos;!&apos;, Desks &amp; Doors
            to Interact • M Map • Z Zoom ({cameraZoomMode}) •{' '}
            {coffeeUsedThisLevel ? 'Coffee ✓' : 'Coffee +5%'}
          </div>
        )}

      {/* =================================================================== */}
      {/* TWO-THUMB MOBILE TOUCH CONTROLS (Safe left-8 / right-8 / bottom>=38)*/}
      {/* =================================================================== */}
      {showTouchControls &&
        gameState.status === 'PLAYING' &&
        !isModalBlockingRef.current && (
          <div className="absolute inset-0 z-30 pointer-events-none">
            <FloatingStick
              touch={touchRef}
              radius={getConfig('stickRadiusPx')}
              axis="xy"
              className="left-8 w-[calc(50%-40px)] max-w-[220px] h-[42%] max-h-[180px] min-h-[120px]"
              style={{
                bottom: 'calc(38px + env(safe-area-inset-bottom, 0px))',
              }}
            />

            <div
              className="absolute right-8 flex flex-wrap justify-end items-end gap-3 max-w-[calc(50%-40px)]"
              style={{
                bottom: 'calc(38px + env(safe-area-inset-bottom, 0px))',
              }}>
              <TapButton
                touch={touchRef}
                name="interact"
                className={`w-16 h-16 sm:w-20 sm:h-20 min-w-[48px] min-h-[48px] rounded-full border-2 font-extrabold text-[11px] sm:text-xs flex flex-col items-center justify-center shadow-xl ${
                  nearbyTarget || canPromoteNow
                    ? 'bg-amber-400/90 border-slate-950 text-slate-950 opacity-95'
                    : 'bg-slate-900/65 border-teal-300/70 text-teal-100 opacity-60'
                }`}>
                <Zap className="w-5 h-5 mb-0.5" />
                <span>
                  {nearbyTarget
                    ? nearbyTarget.label
                    : canPromoteNow
                      ? 'PROMOTE'
                      : 'INTERACT'}
                </span>
              </TapButton>
            </div>
          </div>
        )}

      {/* =================================================================== */}
      {/* INTERACTIVE CORPORATE BUILDING MAP MODAL (LIVE HEADCOUNTS!)         */}
      {/* =================================================================== */}
      {isBuildingMapOpen &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen && (
          <BuildingMapModal
            currentRoom={currentRoom}
            level={gameState.level}
            taskCountsByRoom={taskCountsByRoom}
            nextStopRoom={primaryStepInfo?.room ?? null}
            escortingName={followingNpcRef.current?.name ?? null}
            deptHeadcounts={deptHeadcounts}
            globalHeadcount={globalHeadcount}
            incidentAlertsByRoom={incidentAlertsByRoom}
            onSelectRoom={(destRoom) => {
              setIsBuildingMapOpen(false);
              if (destRoom !== currentRoom) {
                requestRoomTransition(destRoom);
              }
            }}
            onClose={() => setIsBuildingMapOpen(false)}
          />
        )}

      {/* =================================================================== */}
      {/* LIVE OFFICE INCIDENT & ESCALATION INTERACTIVE MODAL                 */}
      {/* =================================================================== */}
      {activeIncidentModal &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen &&
        (() => {
          const incLockKey = getIncidentMistakeLockKey(activeIncidentModal);
          return (
            <LiveIncidentsModal
              key={`${activeIncidentModal.type}_${incLockKey}`}
              payload={activeIncidentModal}
              difficultyMode={difficulty}
              initialMistakeLocked={Boolean(miniGameMistakeMap[incLockKey])}
              onMistakeMade={() => markPopupMistakeLocked(incLockKey)}
              onHardModePopupTimeout={() =>
                handleHardModePopupTimeout(incLockKey)
              }
              onClose={() => setActiveIncidentModal(null)}
              onComplete={handleCompleteLiveIncident}
            />
          );
        })()}

      {/* =================================================================== */}
      {/* TACTILE HANDS-ON INTERACTIVE STATION MODAL (ZERO QUIZZES!)          */}
      {/* =================================================================== */}
      {activeStation &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen &&
        (() => {
          const isExitKind =
            activeStation.kind === 'exit_interview' ||
            activeStation.kind === 'exit_it_assets' ||
            activeStation.kind === 'exit_finance_settlement';
          const usesExitExt =
            isExitKind && exitTimerState?.taskId === activeStation.taskId;
          const stationLockKey = getStationMistakeLockKey(activeStation);
          const stationTaskObj = allLevelTasks.find(
            (tk) => tk.id === activeStation.taskId,
          );
          const overdueHint =
            difficulty === 'hard'
              ? `${formatPenaltySummary(getHardModeOverduePenalty(getTaskPenaltyCategory(stationTaskObj)))} Hard Mode penalty applied`
              : '-6% Trust penalty applied';
          return (
            <TactileStationModal
              key={`${activeStation.taskId}_${activeStation.kind}`}
              payload={activeStation}
              difficultyMode={difficulty}
              overduePenaltyHint={overdueHint}
              isPendingOverdue={
                taskRuntime.taskAttemptStatus[activeStation.taskId] ===
                'pending_overdue'
              }
              initialMistakeLocked={Boolean(miniGameMistakeMap[stationLockKey])}
              onMistakeMade={() => markPopupMistakeLocked(stationLockKey)}
              onHardModePopupTimeout={() =>
                handleHardModePopupTimeout(stationLockKey)
              }
              onTimerExpired={(tid) => markTaskOverdue(tid, 'trust')}
              onCriticalMistake={handleHardModeCriticalMistake}
              externalTimeLeft={usesExitExt ? exitTimerState?.timeLeft : undefined}
              externalMaxTime={usesExitExt ? exitTimerState?.maxTime : undefined}
              externalTimedOut={usesExitExt ? exitTimerState?.expired : undefined}
              onRetryExternalTimer={() => {
                if (usesExitExt && exitTimerRef.current) {
                  const fresh: ExitTimerState = {
                    ...exitTimerRef.current,
                    timeLeft: exitTimerRef.current.maxTime,
                    expired: false,
                  };
                  exitTimerRef.current = fresh;
                  setExitTimerState(fresh);
                  lastExitTickSecRef.current = 999;
                }
              }}
              onClose={() => {
                characterRegistryRef.current.releaseSlotsByPrefix('modal:');
                setActiveStation(null);
              }}
              onComplete={handleCompleteStation}
            />
          );
        })()}

      {/* =================================================================== */}
      {/* START SCREEN: DEPARTMENT SELECTION + STANDARD / FAST-TRACK TOGGLE   */}
      {/* =================================================================== */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName="bg-[#091920]/85 backdrop-blur-sm">
          <div className="w-[96vw] sm:w-full max-w-lg max-h-[94dvh] overflow-y-auto overscroll-contain flex flex-col items-center bg-[#fdfaf2] text-[#12222c] border-2 border-[#d4c4a1] rounded-2xl p-3 sm:p-4 [@media(max-height:450px)]:p-2.5 gap-2 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-2">
              <ImhrLogo size="sm" showText={true} variant="light" />
              <div className="flex flex-col items-end gap-0.5">
                <span
                  className="px-2 py-0.5 rounded-full bg-[#102a36] text-amber-300 text-[9.5px] font-bold tracking-wider uppercase"
                  style={{fontFamily: THEME.displayFont}}>
                  100% Hands-On • {TOTAL_COMPANY_DESKS} Desks
                </span>
                <span className="text-[10px] font-bold text-[#14967f]">
                  Best: {bestCareerScore.toLocaleString()} • Max Lv.{highestRankReached}
                </span>
              </div>
            </div>

            <div className="text-center">
              <h1
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-extrabold tracking-tight text-[#102a36] leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                HR CAREER QUEST
              </h1>
              <p className="text-[11px] sm:text-xs text-[#4c6270] font-medium line-clamp-2 mt-0.5">
                Screen resumes, print ID badges, reconcile payroll, seat hires
                permanently at VACANT desks, and rise from Intern to CHRO!
              </p>
            </div>

            {/* Player Onboarding: Full Name + Gender */}
            <div className="w-full rounded-xl bg-white border-2 border-[#d9ceb6] p-2 flex flex-col gap-1.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="imhr-player-name"
                  className="text-[10px] font-extrabold uppercase tracking-wider text-[#14365d] flex items-center gap-1">
                  <User className="w-3 h-3 text-[#14967f]" />
                  <span>Your Full Name *</span>
                </label>
                <span className="text-[9.5px] font-semibold text-[#4c6270]">
                  2–30 chars
                </span>
              </div>
              <input
                ref={playerNameInputRef}
                id="imhr-player-name"
                type="text"
                maxLength={30}
                value={playerName}
                onChange={(e) => {
                  setPlayerName(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') initGame();
                }}
                placeholder="Enter your full name (e.g. Aarav Sharma)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#f8fafc] text-[#102a36] placeholder-[#64748b] border border-[#94a3b8] focus:border-[#14967f] focus:outline-none text-xs font-bold"
              />
              {profileError && (
                <div className="text-[10.5px] font-bold text-rose-700 bg-rose-50 border border-rose-300 rounded-md px-2 py-0.5">
                  {profileError}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#14365d]">
                  Avatar Gender
                </span>
                <div className="grid grid-cols-2 gap-1.5 flex-1 max-w-[200px]">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayerGender('male');
                    }}
                    className={`py-1 px-2 rounded-lg border-2 text-[11px] font-extrabold transition-all ${
                      playerGender === 'male'
                        ? 'bg-[#14365d] border-[#fcd34d] text-white shadow-sm'
                        : 'bg-white border-[#cbd5e1] text-[#102a36] hover:border-[#14365d]'
                    }`}>
                    ♂ Male
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayerGender('female');
                    }}
                    className={`py-1 px-2 rounded-lg border-2 text-[11px] font-extrabold transition-all ${
                      playerGender === 'female'
                        ? 'bg-[#14365d] border-[#fcd34d] text-white shadow-sm'
                        : 'bg-white border-[#cbd5e1] text-[#102a36] hover:border-[#14365d]'
                    }`}>
                    ♀ Female
                  </button>
                </div>
              </div>

              {/* Compact Role & Workshop Access Code Toggle */}
              <div className="pt-1 border-t border-[#e5dac2] flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setRoleAccessOpen((o) => !o)}
                    className="text-[10.5px] font-extrabold text-[#14365d] hover:text-[#14967f] flex items-center gap-1 transition-colors">
                    <KeyRound className="w-3 h-3 text-[#14967f]" />
                    <span>
                      {verifiedAccess
                        ? `Unlocked: ${verifiedAccess.mode === 'master' ? `All Roles (${verifiedAccess.cohortName})` : `Lv.${verifiedAccess.startLevel} ${verifiedAccess.roleLabel}`}`
                        : 'Have a Role Access Code?'}
                    </span>
                  </button>
                  {verifiedAccess && (
                    <button
                      type="button"
                      onClick={handleClearAccessCode}
                      className="text-[10px] font-bold text-rose-700 hover:underline">
                      Clear
                    </button>
                  )}
                </div>

                {(roleAccessOpen || verifiedAccess) && (
                  <div className="flex flex-col gap-1.5">
                    {!verifiedAccess ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={accessCodeInput}
                          onChange={(e) => {
                            setAccessCodeInput(e.target.value.toUpperCase());
                            if (accessCodeError) setAccessCodeError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleUnlockAccessCode();
                          }}
                          placeholder="Enter code (e.g. IMHR-MGR6)"
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#f8fafc] text-[#102a36] placeholder-[#64748b] border border-[#94a3b8] text-[11px] font-bold uppercase focus:border-[#14967f] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={accessCodeBusy}
                          onClick={handleUnlockAccessCode}
                          className="px-3 py-1 rounded-lg bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-[11px] shrink-0 disabled:opacity-50">
                          {accessCodeBusy ? '...' : 'Unlock'}
                        </button>
                      </div>
                    ) : verifiedAccess.mode === 'master' ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold text-emerald-800">
                          ✓ Starting Role:
                        </span>
                        <select
                          value={selectedStartLevel}
                          onChange={(e) =>
                            setSelectedStartLevel(Number(e.target.value))
                          }
                          className="flex-1 max-w-[230px] px-2 py-1 rounded-lg bg-[#f8fafc] border border-[#14967f] text-[#102a36] text-[11px] font-extrabold focus:outline-none">
                          {Array.from({length: TOTAL_LEVELS}, (_, i) => i + 1).map(
                            (lvl) => {
                              const cfg = getLevelConfig(lvl);
                              return (
                                <option key={lvl} value={lvl}>
                                  Lv.{lvl} — {cfg.rankTitle}
                                </option>
                              );
                            },
                          )}
                        </select>
                      </div>
                    ) : (
                      <div className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-400 text-[10.5px] font-extrabold text-emerald-900 flex items-center justify-between">
                        <span>
                          ✓ Direct Entry: Lv.{verifiedAccess.startLevel}{' '}
                          {getLevelConfig(verifiedAccess.startLevel).rankTitle}
                        </span>
                        <span className="text-[9.5px] text-emerald-700">
                          {verifiedAccess.cohortName}
                        </span>
                      </div>
                    )}
                    {accessCodeError && (
                      <div className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-300 rounded px-2 py-0.5">
                        {accessCodeError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-1.5">
              {savedCareer && (
                <div className="w-full flex items-stretch gap-1.5">
                  <button
                    type="button"
                    onClick={resumeSavedCareer}
                    className="flex-1 min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg border-2 border-[#14365d] transition-colors flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span className="truncate">
                        Continue Lv.{savedCareer.level}{' '}
                        {getLevelConfig(savedCareer.level).shortTitle}
                      </span>
                    </span>
                    <span className="text-[10.5px] font-black bg-[#14365d] text-amber-300 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                      ⭐ {savedCareer.score.toLocaleString()}
                    </span>
                  </button>
                  <button
                    type="button"
                    title="Delete Saved Career"
                    aria-label="Delete Saved Career"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      clearCareerSnapshot();
                      setSavedCareer(null);
                    }}
                    className="px-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 flex items-center justify-center shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button
                ref={startBtnRef}
                type="button"
                onClick={initGame}
                data-testid="start-button"
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-sm sm:text-base shadow-lg transition-colors flex items-center justify-center gap-2">
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {verifiedAccess &&
                  (verifiedAccess.mode === 'role'
                    ? verifiedAccess.startLevel > 1
                    : selectedStartLevel > 1)
                    ? `START AS ${getLevelConfig(verifiedAccess.mode === 'master' ? selectedStartLevel : verifiedAccess.startLevel).rankTitle.toUpperCase()}`
                    : savedCareer
                      ? 'START NEW CAREER'
                      : 'START HR CAREER'}
                </span>
              </button>
              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHowToPlayOpen(true);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#102a36] hover:bg-[#193d4e] text-amber-300 font-bold text-xs shadow transition-colors flex items-center justify-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>How to Play</span>
                </button>
                <button
                  type="button"
                  onClick={openLeaderboardModal}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-xs shadow transition-colors flex items-center justify-center gap-1.5 border border-[#fcd34d]/50">
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>Leaderboard</span>
                </button>
              </div>
            </div>

            {/* Difficulty Mode Selector + Career Pace Mode (Compact for 800x360!) */}
            <div className="w-full flex flex-col gap-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270] flex items-center justify-between">
                <span>Difficulty Mode</span>
                <span
                  className={
                    difficulty === 'hard'
                      ? 'text-rose-700 font-black'
                      : 'text-emerald-700 font-bold'
                  }>
                  {difficulty === 'hard'
                    ? '♥ 3 Lives • Master Timer • 2x/3x Penalties'
                    : 'Relaxed • No Level Timer • ∞ Lives'}
                </span>
              </div>
              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchDifficulty('easy')}
                  className={`min-h-[38px] px-2.5 py-1 rounded-xl border-2 text-left transition-all flex flex-col justify-center ${
                    difficulty === 'easy'
                      ? 'bg-[#102a36] border-[#14967f] text-emerald-300 shadow'
                      : 'bg-white border-[#d9ceb6] text-[#4c6270] hover:border-[#14967f]'
                  }`}>
                  <span className="text-[11px] font-black leading-tight">
                    EASY MODE
                  </span>
                  <span className="text-[9px] font-semibold opacity-90 leading-tight">
                    Relaxed • Gentle Penalties
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchDifficulty('hard')}
                  className={`min-h-[38px] px-2.5 py-1 rounded-xl border-2 text-left transition-all flex flex-col justify-center ${
                    difficulty === 'hard'
                      ? 'bg-rose-700 border-amber-300 text-white shadow-md'
                      : 'bg-white border-[#d9ceb6] text-[#4c6270] hover:border-rose-500'
                  }`}>
                  <span className="text-[11px] font-black leading-tight">
                    HARD MODE ♥♥♥
                  </span>
                  <span className="text-[9px] font-semibold opacity-95 leading-tight">
                    Executive Pressure • Timers
                  </span>
                </button>
              </div>

              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270]">
                Career Pace Mode
              </div>
              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setCareerMode('standard');
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl border-2 text-[11px] font-extrabold transition-all ${
                    careerMode === 'standard'
                      ? 'bg-[#102a36] border-[#14967f] text-amber-300 shadow'
                      : 'bg-white border-[#d9ceb6] text-[#4c6270] hover:border-[#14967f]'
                  }`}>
                  Standard (10 Tasks/Lv)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setCareerMode('fast_track');
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl border-2 text-[11px] font-extrabold transition-all ${
                    careerMode === 'fast_track'
                      ? 'bg-[#102a36] border-[#14967f] text-amber-300 shadow'
                      : 'bg-white border-[#d9ceb6] text-[#4c6270] hover:border-[#14967f]'
                  }`}>
                  Fast-Track (4 Tasks/Lv)
                </button>
              </div>
            </div>

            {/* Department Selector Grid (HR Unlocked; Finance, IT, Sales Locked) */}
            <div className="w-full flex flex-col gap-1 [@media(max-height:450px)]:hidden">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270] flex items-center justify-between">
                <span>Select Department</span>
                {lockedDeptToast && (
                  <span className="text-rose-600 font-bold normal-case">
                    {lockedDeptToast}
                  </span>
                )}
              </div>
              <div className="w-full grid grid-cols-2 gap-1.5">
                {DEPARTMENTS.map((dept) =>
                  dept.unlocked ? (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={initGame}
                      className="text-left p-2 rounded-xl bg-emerald-50 border-2 border-[#14967f] hover:bg-emerald-100 transition-colors flex flex-col gap-0.5 shadow-sm">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#102a36]">
                          {dept.name}
                        </span>
                        <span className="px-1.5 py-0 rounded bg-[#14967f] text-white text-[8.5px] font-extrabold">
                          OPEN
                        </span>
                      </div>
                      <span className="text-[10px] text-[#35525e] font-medium leading-tight">
                        {dept.subtitle}
                      </span>
                    </button>
                  ) : (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playErrorBuzz();
                        setLockedDeptToast(`${dept.name} is locked!`);
                      }}
                      className="text-left p-2 rounded-xl bg-slate-200/80 border border-slate-300 text-slate-500 flex flex-col gap-0.5 opacity-80 hover:opacity-95 transition-opacity">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] sm:text-xs font-bold text-slate-600">
                          {dept.name}
                        </span>
                        <LockSvg className="w-3 h-3 text-slate-500 shrink-0" />
                      </div>
                      <span className="text-[9.5px] text-slate-500 leading-tight">
                        Locked • {dept.subtitle}
                      </span>
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="w-full pt-1 border-t border-[#e5dac2] flex items-center justify-between text-[11px] font-bold text-[#4c6270]">
              <span>Powered by IMHR Academy</span>
              <a
                href="https://www.imhracademy.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#14365d] hover:text-[#14b8a6] underline underline-offset-2 font-extrabold transition-colors">
                www.imhracademy.com ↗
              </a>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* OFFICIAL PROMOTION & APPRAISAL LETTER MODAL (DEFERRED LEVEL-UP!)    */}
      {/* =================================================================== */}
      {pendingAppraisal &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen && (
          <AppraisalLetterModal
            appraisal={pendingAppraisal}
            playerName={playerName.trim()}
            currentScore={gameState.score}
            onAccept={handleAcceptAppraisalLetter}
          />
        )}

      {/* =================================================================== */}
      {/* HARD MODE: PERFORMANCE WARNING — 1 LIFE LOST! RECOVERY MODAL        */}
      {/* =================================================================== */}
      {lifeLostModal &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen && (
          <MenuOverlay
            tone="danger"
            zIndex={55}
            backdropClassName="bg-rose-950/88 backdrop-blur-sm">
            <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col items-center text-center bg-[#fdfaf2] text-[#12222c] border-4 border-rose-600 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
              <span
                className="px-3.5 py-1 rounded-full bg-rose-600 border-2 border-amber-300 text-white font-black text-xs uppercase tracking-wider shadow"
                style={{fontFamily: THEME.displayFont}}>
                HARD MODE • -1 ♥ LIFE DEDUCTED
              </span>
              <h2
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-black text-[#102a36] leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                Performance Warning — 1 Life Lost!
              </h2>

              <p className="w-full text-xs sm:text-sm font-bold text-rose-900 bg-rose-50 border-2 border-rose-300 rounded-xl px-3 py-2">
                {lifeLostModal.cause}
              </p>

              <div className="w-full rounded-xl bg-[#102a36] text-white px-3 py-2.5 flex flex-col items-center gap-1 border border-rose-400/60">
                <div className="text-xl sm:text-2xl tracking-widest text-rose-400 font-black">
                  {Array.from({
                    length: Math.max(3, lifeLostModal.remainingLives + 1),
                  })
                    .map((_, idx) =>
                      idx < lifeLostModal.remainingLives ? '♥' : '♡',
                    )
                    .join(' ')}
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-amber-300">
                  {lifeLostModal.remainingLives}{' '}
                  {lifeLostModal.remainingLives === 1 ? 'Life' : 'Lives'}{' '}
                  Remaining
                </div>
              </div>

              <div className="w-full text-xs text-[#243944] font-semibold bg-emerald-50 border border-emerald-300 rounded-xl px-3 py-2 leading-snug">
                Continuing stabilizes <strong>Happy, Budget &amp; Trust</strong>{' '}
                to <strong className="text-emerald-800">55%</strong> and resets
                the <strong>Master Level Timer</strong> while keeping all
                completed checklist tasks!
              </div>

              <button
                type="button"
                autoFocus
                onClick={handleContinueAfterLifeLost}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-black text-base shadow-lg flex items-center justify-center gap-2">
                <Play className="w-5 h-5 fill-current" />
                <span>Continue Level</span>
              </button>
            </div>
          </MenuOverlay>
        )}

      {/* =================================================================== */}
      {/* GAME MENU / PAUSE OVERLAY (Full-width Resume + 2-Col Secondary Grid)*/}
      {/* =================================================================== */}
      {isGameMenuOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={45}
          backdropClassName="bg-black/80 backdrop-blur-sm">
          <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col items-center bg-[#102a36] text-white border-2 border-teal-500/60 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-2 border-b border-teal-500/30 pb-2">
              <ImhrLogo size="md" showText={true} variant="dark" />
              <div className="flex flex-col items-end gap-0.5">
                <span className="px-2 py-0.5 rounded-full bg-[#14365d] border border-amber-300/60 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                  Pause Menu
                </span>
                <span className="text-[11px] font-black text-amber-300 tabular-nums">
                  🏆 Score: {gameState.score.toLocaleString()}
                </span>
              </div>
            </div>
            <h2
              className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-extrabold text-amber-300 tracking-tight"
              style={{fontFamily: THEME.displayFont}}>
              Game Menu
            </h2>

            <div className="w-full grid grid-cols-2 gap-2">
              <button
                ref={resumeBtnRef}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-1.5">
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  persistCurrentCareer(true);
                }}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-sm sm:text-base shadow-lg border border-emerald-400/60 flex items-center justify-center gap-1.5">
                <Save className="w-4 h-4 shrink-0" />
                <span>{saveToastMsg ? '✓ Saved!' : 'Save Game'}</span>
              </button>
            </div>

            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                    true,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-teal-500/40">
                <RotateCw className="w-4 h-4 shrink-0" />
                <span>Try Level Again</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSwitchDifficulty(difficulty === 'easy' ? 'hard' : 'easy')
                }
                className={`min-h-[48px] px-3 py-2 rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 border ${
                  difficulty === 'hard'
                    ? 'bg-rose-700 hover:bg-rose-600 text-white border-amber-300 shadow'
                    : 'bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border-emerald-400/60'
                }`}>
                <Shield className="w-4 h-4 shrink-0" />
                <span>
                  {difficulty === 'hard'
                    ? 'Difficulty: HARD ♥'
                    : 'Difficulty: EASY'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  const nextMode: CareerMode =
                    careerMode === 'standard' ? 'fast_track' : 'standard';
                  setCareerMode(nextMode);
                  careerModeRef.current = nextMode;
                  setupLevelFloor(
                    gameStateRef.current.level,
                    currentRoomRef.current,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-sky-800 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-sky-400/50">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
                <span>
                  {careerMode === 'standard'
                    ? 'Mode: 10 Tasks'
                    : 'Mode: 4 Fast'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((a) => !a);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border ${
                  assistOn
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-400'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600'
                }`}>
                <Gamepad className="w-4 h-4 shrink-0" />
                <span>Assist: {assistOn ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsMusicMuted((m) => !m);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-slate-600">
                {isMusicMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>Music: {isMusicMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextMuted = gameAudio.toggleMute();
                  setIsSfxMuted(nextMuted);
                  if (!nextMuted) gameAudio.playCrispClick();
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-slate-600">
                {isSfxMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>SFX: {isSfxMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-teal-500/40">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={openLeaderboardModal}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-[#fcd34d]/50">
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Leaderboard</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  setIsBuildingMapOpen(false);
                  setIsChecklistOpen(false);
                  setPolicyTipOpen(false);
                  setActiveStation(null);
                  setActiveIncidentModal(null);
                  facilityAlertRef.current = null;
                  setFacilityAlert(null);
                  managerEscalationRef.current = null;
                  setManagerEscalation(null);
                  employeeComplaintRef.current = null;
                  setEmployeeComplaint(null);
                  setPendingAppraisal(null);
                  lifeLostModalRef.current = null;
                  setLifeLostModal(null);
                  exitTimerRef.current = null;
                  setExitTimerState(null);
                  sopAuditRef.current = null;
                  setSopAuditState(null);
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-rose-400/50">
                <Home className="w-4 h-4 shrink-0" />
                <span>Quit to Menu</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* HOW TO PLAY OVERLAY (zIndex 60)                                     */}
      {/* =================================================================== */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={60}
          backdropClassName="bg-black/85 backdrop-blur-sm">
          <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col bg-[#fdfaf2] text-[#12222c] border-2 border-[#d4c4a1] rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e2d8c3] pb-2">
              <h2
                className="text-xl sm:text-2xl font-extrabold text-[#102a36]"
                style={{fontFamily: THEME.displayFont}}>
                How to Play
              </h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                aria-label="Close How to Play"
                className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2 text-xs sm:text-sm text-[#243944]">
              <div className="p-2.5 rounded-xl bg-white border border-[#e2d8c3]">
                <strong className="text-[#102a36]">
                  1. Bustling 28-Desk Floors &amp; Zoom:
                </strong>{' '}
                {isMobile
                  ? 'Walk across all 6 corporate rooms, tap the Zoom button (1.0x / 0.75x) for wide floor views, or tap seated desks to inspect employees.'
                  : 'Walk with WASD/Click, press Z to zoom 1.0x / 0.75x, press M for the Building Map, and hover any seated desk to view employee details.'}
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#e2d8c3]">
                <strong className="text-[#102a36]">
                  2. Full 5-Step Practical Hiring Pipeline:
                </strong>{' '}
                (1) Stamp resumes at <strong>HR ATS Terminal</strong> → (2) Pick
                up candidate at <strong>Reception</strong> → (3) Approve in{' '}
                <strong>HR Interview Room</strong> → (4) Pack Kit &amp; Print ID
                Badge at <strong>IT Pickup Desk</strong> → (5) Seat them
                permanently at a pulsing <strong>VACANT</strong> desk!
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#e2d8c3]">
                <strong className="text-[#102a36]">
                  3. Replacement Handover, Appraisal Letters &amp; CTC Growth:
                </strong>{' '}
                Start at <strong>3.0 LPA</strong>! Complete each level&rsquo;s
                tasks, Special Challenge, and <strong>Replacement Handover</strong>{' '}
                (with KPIs &gt; 60%) to unlock your{' '}
                <strong>Official Promotion &amp; Appraisal Letter</strong> with
                performance-based salary hikes, reimbursements, perks &amp;
                wardrobe upgrades!
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#102a36] hover:bg-[#193d4e] text-amber-300 font-extrabold text-sm sm:text-base shadow">
              Close Guide
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* GAME OVER: HARD MODE "CAREER OVER — OUT OF LIVES" OR EASY "FIRED!"  */}
      {/* =================================================================== */}
      {gameState.status === 'GAME_OVER' && isOutOfLivesGameOver && (() => {
        const curLvlStats = computeLevelOnTimeStats();
        const combinedOnTime = careerTasksOnTime + curLvlStats.tasksOnTime;
        const combinedTotal =
          careerTasksTotal +
          curLvlStats.tasksOnTime +
          curLvlStats.tasksOverdue;
        const finalOnTimePct =
          combinedTotal > 0
            ? Math.round((combinedOnTime / combinedTotal) * 100)
            : 100;
        const bestRankCfg = getLevelConfig(
          Math.max(highestRankReached, gameState.level),
        );
        return (
          <MenuOverlay
            tone="danger"
            zIndex={50}
            backdropClassName="bg-rose-950/90 backdrop-blur-sm">
            <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col items-center text-center bg-[#fdfaf2] text-[#12222c] border-4 border-rose-600 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
              <span
                className="px-3.5 py-0.5 rounded-full bg-rose-700 border border-amber-300 text-white font-black text-[11px] uppercase tracking-widest"
                style={{fontFamily: THEME.displayFont}}>
                HARD MODE • ♡ ♡ ♡ (0 LIVES)
              </span>
              <h2
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-black text-[#102a36] leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                Career Over — Out of Lives
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-rose-800 bg-rose-50 border border-rose-300 rounded-xl px-3 py-1.5 w-full">
                {firedReason || 'All 3 Hard Mode Executive Lives were lost.'}
              </p>

              {/* Final Hard Mode Career Statistics Grid */}
              <div className="w-full grid grid-cols-2 gap-1.5 bg-[#102a36] text-white rounded-xl p-2 text-center">
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    Highest Rank Reached
                  </div>
                  <div
                    className="text-xs sm:text-sm font-extrabold text-amber-300 truncate"
                    style={{fontFamily: THEME.displayFont}}>
                    Lv.{bestRankCfg.level} {bestRankCfg.shortTitle}
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    Final CTC
                  </div>
                  <div
                    className="text-sm sm:text-base font-extrabold text-emerald-300 tabular-nums"
                    style={{fontFamily: THEME.displayFont}}>
                    {annualCtc.toFixed(1)} LPA
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    Total Hires Seated
                  </div>
                  <div
                    className="text-sm sm:text-base font-extrabold text-emerald-300"
                    style={{fontFamily: THEME.displayFont}}>
                    {totalHiresSeated}
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    Desks Filled
                  </div>
                  <div
                    className="text-sm sm:text-base font-extrabold text-amber-300"
                    style={{fontFamily: THEME.displayFont}}>
                    {globalHeadcount.occupied}/{globalHeadcount.total}
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    Escalations Solved
                  </div>
                  <div
                    className="text-sm sm:text-base font-extrabold text-sky-300"
                    style={{fontFamily: THEME.displayFont}}>
                    {escalationsSolved}
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900/70">
                  <div className="text-[9.5px] text-teal-300 uppercase font-bold">
                    On-Time Rate
                  </div>
                  <div
                    className="text-sm sm:text-base font-extrabold text-emerald-300"
                    style={{fontFamily: THEME.displayFont}}>
                    {finalOnTimePct}%
                  </div>
                </div>
                <div className="col-span-2 p-1.5 rounded-lg bg-slate-900/85 border border-amber-400/50 flex items-center justify-between px-3">
                  <span className="text-[10.5px] text-teal-200 uppercase font-extrabold">
                    Career Score
                  </span>
                  <span
                    className="text-base sm:text-lg font-black text-amber-300 tabular-nums"
                    style={{fontFamily: THEME.displayFont}}>
                    {gameState.score.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                <button
                  type="button"
                  autoFocus
                  data-testid="start-button"
                  onClick={resetGame}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-base shadow-lg flex items-center justify-center gap-2">
                  <RotateCw className="w-5 h-5" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsOutOfLivesGameOver(false);
                    setGameState((prev) => ({...prev, status: 'START'}));
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#102a36] hover:bg-[#193d4e] text-amber-300 font-bold text-sm shadow flex items-center justify-center gap-2">
                  <Home className="w-4 h-4" />
                  <span>Main Menu</span>
                </button>
                <button
                  type="button"
                  onClick={openLeaderboardModal}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-sm shadow flex items-center justify-center gap-2 border border-[#fcd34d]/50">
                  <Trophy className="w-4 h-4" />
                  <span>View Leaderboard</span>
                </button>
              </div>
            </div>
          </MenuOverlay>
        );
      })()}

      {gameState.status === 'GAME_OVER' && !isOutOfLivesGameOver && (
        <MenuOverlay
          tone="danger"
          zIndex={50}
          backdropClassName="bg-rose-950/85 backdrop-blur-sm">
          <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col items-center text-center bg-[#fdfaf2] text-[#12222c] border-4 border-rose-600 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <span
              className="px-4 py-1 rounded-md border-4 border-rose-600 text-rose-600 font-black text-xl sm:text-2xl tracking-widest uppercase -rotate-3"
              style={{fontFamily: THEME.displayFont}}>
              FIRED!
            </span>
            <h2
              className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-extrabold text-[#102a36] leading-tight"
              style={{fontFamily: THEME.displayFont}}>
              Career Terminated
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 w-full">
              {firedReason || 'One of your core HR KPIs dropped to 0%.'}
            </p>
            <div className="w-full flex flex-wrap items-center justify-around gap-1.5 bg-slate-100 rounded-xl py-2 px-3 text-xs sm:text-sm font-bold text-[#102a36]">
              <span>
                Lv.{gameState.level} {currentLevelCfg.shortTitle}
              </span>
              <span className="text-emerald-800">
                CTC: {annualCtc.toFixed(1)} LPA
              </span>
              <span>Hires: {totalHiresSeated}</span>
              <span>Score: {gameState.score.toLocaleString()}</span>
            </div>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={initGame}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-base shadow-lg flex items-center justify-center gap-2">
                <RotateCw className="w-5 h-5" />
                <span>TRY AGAIN</span>
              </button>
              <button
                type="button"
                onClick={resetGame}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#102a36] hover:bg-[#193d4e] text-amber-300 font-bold text-sm shadow flex items-center justify-center gap-2">
                <Home className="w-4 h-4" />
                <span>New Career (Lv.1)</span>
              </button>
              <button
                type="button"
                onClick={openLeaderboardModal}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-sm shadow flex items-center justify-center gap-2 border border-[#fcd34d]/50">
                <Trophy className="w-4 h-4" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* LEVEL 10 GRAND CHRO VICTORY SCREEN (RICH CAREER STATS!)             */}
      {/* =================================================================== */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay
          tone="victory"
          zIndex={50}
          backdropClassName="bg-[#06241f]/90 backdrop-blur-sm">
          <div className="w-[95vw] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col items-center text-center bg-[#fdfaf2] text-[#12222c] border-4 border-amber-400 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-2 border-b border-[#e5dac2] pb-1.5">
              <ImhrLogo size="sm" showText={true} variant="light" />
              <span className="px-2 py-0.5 rounded-full bg-[#14365d] text-[#fcd34d] text-[10px] font-black uppercase tracking-wider">
                CHRO Certificate
              </span>
            </div>
            <img
              src="assets/images/badge_trophy_chro.png"
              alt="CHRO Mastery Trophy"
              className="w-24 h-auto [@media(max-height:450px)]:hidden drop-shadow-lg"
              style={{
                aspectRatio: `${getConfig('assetTrophyAspectRatio')}`,
              }}
            />
            <span className="px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wider">
              IMHR Academy • CHRO Executive Policy Sealed!
            </span>
            <h1
              className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-extrabold text-[#102a36] leading-tight"
              style={{fontFamily: THEME.displayFont}}>
              CHIEF HUMAN RESOURCES OFFICER
            </h1>
            {playerName.trim() && (
              <div className="px-3 py-1 rounded-lg bg-[#14365d] text-[#fcd34d] text-xs sm:text-sm font-black tracking-wide shadow-sm">
                Awarded to: {playerName.trim()}
              </div>
            )}
            <p className="text-xs sm:text-sm text-[#4c6270] font-medium">
              From Open Cubicle Intern to the Luxury CHRO Suite — your hires and
              replacements now power IMHR Academy!
            </p>

            {/* Final Annual CTC Executive Compensation Highlight */}
            <div className="w-full rounded-xl bg-gradient-to-r from-[#102a36] via-[#133b4a] to-[#102a36] border-2 border-amber-400 p-2.5 text-white flex items-center justify-between gap-2 shadow-md">
              <div className="text-left">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-teal-200">
                  Final Annual CTC (CHRO Package)
                </div>
                <div className="text-[10.5px] font-semibold text-amber-200">
                  {finalChroAppraisal
                    ? `${finalChroAppraisal.rating} (+${finalChroAppraisal.totalHikePct}% Final Hike)`
                    : 'Executive Compensation Tier'}
                </div>
              </div>
              <div
                className="text-xl sm:text-2xl font-black text-amber-300 tabular-nums shrink-0"
                style={{fontFamily: THEME.displayFont}}>
                {annualCtc.toFixed(1)} LPA
              </div>
            </div>

            {/* Rich Career Statistics Grid */}
            <div className="w-full grid grid-cols-2 gap-1.5 bg-[#102a36] text-white rounded-xl p-2 text-center">
              <div className="p-1.5 rounded-lg bg-slate-900/60">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Total Hires Seated
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-emerald-300"
                  style={{fontFamily: THEME.displayFont}}>
                  {totalHiresSeated}
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900/60">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Desks Filled
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-amber-300"
                  style={{fontFamily: THEME.displayFont}}>
                  {globalHeadcount.occupied}/{globalHeadcount.total}
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900/60">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Escalations Solved
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-sky-300"
                  style={{fontFamily: THEME.displayFont}}>
                  {escalationsSolved}
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900/60">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Challenges On-Time
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-amber-300"
                  style={{fontFamily: THEME.displayFont}}>
                  {challengesClearedCount}/10
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900/80 border border-emerald-400/40">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Career On-Time Rate
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-emerald-300"
                  style={{fontFamily: THEME.displayFont}}>
                  On-Time Rate:{' '}
                  {careerTasksTotal > 0
                    ? Math.round((careerTasksOnTime / careerTasksTotal) * 100)
                    : 100}
                  %
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900/80 border border-amber-400/40">
                <div className="text-[10px] text-teal-300 uppercase font-bold">
                  Final Career Score
                </div>
                <div
                  className="text-base sm:text-lg font-extrabold text-amber-300"
                  style={{fontFamily: THEME.displayFont}}>
                  {gameState.score.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Final Tri-KPI Breakdown */}
            <div className="w-full grid grid-cols-3 gap-1.5 text-xs font-extrabold">
              <div className="px-2 py-1.5 rounded-lg bg-emerald-100 border border-emerald-400 text-emerald-950">
                Happy: {kpis.happiness}%
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-sky-100 border border-sky-400 text-sky-950">
                Budget: {kpis.budget}%
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-amber-100 border border-amber-400 text-amber-950">
                Trust: {kpis.trust}%
              </div>
            </div>

            {/* Cumulative Perks & Reimbursements Unlocked */}
            <div className="w-full rounded-xl bg-white border border-[#d4c4a1] p-2 text-left max-h-24 overflow-y-auto [@media(max-height:450px)]:hidden">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#102a36] mb-1">
                Perks &amp; Reimbursements Unlocked (
                {Math.max(unlockedBenefits.length, 9)} Tiers)
              </div>
              <div className="flex flex-wrap gap-1">
                {(unlockedBenefits.length > 0
                  ? unlockedBenefits
                  : getCumulativeBenefitsUpToLevel(TOTAL_LEVELS)
                ).map((b) => (
                  <span
                    key={b.level}
                    className="px-1.5 py-0.5 rounded bg-teal-50 border border-teal-300 text-[9.5px] font-bold text-[#102a36]">
                    Lv.{b.level}: {b.reimbursement} • {b.perk}
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={resetGame}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-base shadow-lg flex items-center justify-center gap-2">
                <RotateCw className="w-5 h-5" />
                <span>PLAY AGAIN</span>
              </button>
              <button
                type="button"
                onClick={openLeaderboardModal}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14365d] hover:bg-[#1c4b80] text-[#fcd34d] font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 border border-[#fcd34d]/50">
                <Trophy className="w-4 h-4" />
                <span>LEADERBOARD</span>
              </button>
            </div>

            <div className="w-full pt-1 border-t border-[#e5dac2] flex items-center justify-between text-[11px] font-bold text-[#4c6270]">
              <span>IMHR Academy Certified Mastery</span>
              <a
                href="https://www.imhracademy.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#14365d] hover:text-[#14b8a6] underline underline-offset-2 font-extrabold transition-colors">
                www.imhracademy.com ↗
              </a>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* FLYING GOLD STAR PARTICLES INTO HEADER SCORE PILL                   */}
      {/* =================================================================== */}
      {flyingStars.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
          {flyingStars.map((star) => (
            <div
              key={star.id}
              style={{
                position: 'fixed',
                left: 0,
                top: 0,
                transform: star.launched
                  ? `translate3d(${star.tx - 10}px, ${star.ty - 10}px, 0) scale(0.75)`
                  : `translate3d(${star.sx - 10}px, ${star.sy - 10}px, 0) scale(1.35)`,
                opacity: star.launched ? 0.15 : 1,
                transitionProperty: 'transform, opacity',
                transitionDuration: '540ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: `${star.delayMs}ms`,
                filter: 'drop-shadow(0 0 8px rgba(252, 211, 77, 0.95))',
              }}
              className="text-lg leading-none select-none">
              ⭐
            </div>
          ))}
        </div>
      )}

      {/* =================================================================== */}
      {/* ROLE BRIEFING MODAL (DIRECT-ENTRY ACCESS CODE ONBOARDING CARD)      */}
      {/* =================================================================== */}
      {roleBriefing && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={58}
          backdropClassName="bg-[#06151c]/88 backdrop-blur-sm">
          <div className="w-[95vw] sm:w-full max-w-md flex flex-col items-center text-center bg-[#fdfaf2] text-[#12222c] border-4 border-[#14365d] rounded-2xl p-4 sm:p-5 gap-3 shadow-2xl">
            <ImhrLogo size="sm" showText={true} variant="light" />
            <span className="px-3 py-0.5 rounded-full bg-[#14365d] text-[#fcd34d] text-[10.5px] font-black uppercase tracking-wider">
              Direct Role Entry • {roleBriefing.cohortName}
            </span>
            <h2
              className="text-xl sm:text-2xl font-black text-[#102a36] leading-tight"
              style={{fontFamily: THEME.displayFont}}>
              Welcome, {roleBriefing.rankTitle}!
            </h2>
            <p className="text-xs sm:text-sm text-[#4c6270] font-medium">
              You are stepping directly into{' '}
              <strong className="text-[#14365d]">
                Lv.{roleBriefing.level} {roleBriefing.rankTitle}
              </strong>{' '}
              with <strong className="text-emerald-700">{roleBriefing.ctc.toFixed(1)} LPA</strong>{' '}
              compensation and matching wardrobe. Your score starts at{' '}
              <strong>0</strong> and ranks on the{' '}
              <strong>Role &amp; Batch Challenges</strong> leaderboard.
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playConfirmSelect();
                setRoleBriefing(null);
              }}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2">
              <Play className="w-4 h-4 fill-current" />
              <span>Begin Assignment</span>
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* =================================================================== */}
      {/* IMHR ACADEMY GLOBAL LEADERBOARD MODAL (TOP 10 + EXACT USER RANK!)   */}
      {/* =================================================================== */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        loading={leaderboardLoading}
        data={leaderboardData}
        currentPlayerId={initialPlayerProfile.playerId}
        initialTab={runStartLevelRef.current > 1 ? 'role' : 'career'}
        onRefresh={refreshLeaderboardModal}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}
