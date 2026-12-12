// tslint:disable
/* eslint-disable */
import {DepartmentId, InteractivePropType, RoomId} from './buildingData';
import {
  CharacterId,
  CharacterRegistry,
  CharacterTier,
  getCharacterIdForSprite,
  getCharacterSpecBySprite,
  NpcSpriteId,
  RosterDept,
  SPRITES_WITH_WALK,
} from './characterRoster';

export {SPRITES_WITH_WALK};
export type {CharacterId, NpcSpriteId};

export type AttemptStatus =
  | 'first_attempt'
  | 'pending_overdue'
  | 'cleared_on_time'
  | 'cleared_overdue';

export type CareerMode = 'standard' | 'fast_track';
export type DifficultyMode = 'easy' | 'hard';
export type PenaltyCategory = 'facility' | 'budget' | 'trust';

export function getMasterLevelTimerSec(
  level: number,
  mode: CareerMode,
): number {
  const lv = Math.max(1, Math.min(10, Math.floor(level)));
  if (mode === 'fast_track') {
    if (lv <= 3) return 210; // 03:30
    if (lv <= 6) return 240; // 04:00
    return 270; // 04:30
  }
  if (lv <= 3) return 390; // 06:30
  if (lv <= 6) return 420; // 07:00
  return 450; // 07:30
}

export function getHardModeOverduePenalty(category: PenaltyCategory): KpiDelta {
  if (category === 'facility') {
    return {happiness: -12, budget: 0, trust: -6};
  }
  if (category === 'budget') {
    return {happiness: 0, budget: -12, trust: -6};
  }
  return {happiness: 0, budget: -6, trust: -12};
}

export function getHardModeMajorFailurePenalty(
  category: PenaltyCategory,
): KpiDelta {
  if (category === 'facility') {
    return {happiness: -20, budget: 0, trust: 0};
  }
  if (category === 'budget') {
    return {happiness: 0, budget: -20, trust: 0};
  }
  return {happiness: 0, budget: 0, trust: -20};
}

export function getTaskPenaltyCategory(
  task: PracticalTaskDef | null | undefined,
): PenaltyCategory {
  if (!task) return 'trust';
  if (task.kind === 'hiring_pipeline') return 'budget';
  if (task.kind === 'office_tour' || task.kind === 'dept_transfer') {
    return 'facility';
  }
  if (task.kind === 'item_delivery') {
    if (
      task.deliverStation?.stationKind === 'team_celebration' ||
      task.deliverStation?.stationKind === 'engagement_hub'
    ) {
      return 'facility';
    }
    return 'trust';
  }
  if (task.kind === 'sop_audit' || task.kind === 'multi_room_visit') {
    return 'trust';
  }
  if (task.kind === 'exit_offboarding') return 'trust';

  // station_task
  switch (task.stationKind) {
    case 'team_celebration':
    case 'engagement_hub':
    case 'smart_seating':
      return 'facility';
    case 'payroll_reconcile':
    case 'expense_inspector':
    case 'reimbursement_inspector':
    case 'comp_band':
    case 'retention_builder':
    case 'chro_policy_seal':
    case 'dept_restructure':
      return 'budget';
    default:
      return 'trust';
  }
}

export function getHardModeTaskDurationSec(task: PracticalTaskDef): number {
  if (task.kind === 'hiring_pipeline') return 75;
  if (task.kind === 'office_tour') return 75;
  if (task.kind === 'multi_room_visit') return 75;
  if (task.kind === 'dept_transfer') return 70;
  if (task.kind === 'item_delivery') return 65;
  if (task.kind === 'exit_offboarding') return 65;
  if (task.kind === 'sop_audit') return 60;

  // station_task (50s–70s based on complexity)
  switch (task.stationKind) {
    case 'inbox_triage':
    case 'folder_sort':
    case 'checklist_stamp':
    case 'expense_inspector':
    case 'reimbursement_inspector':
    case 'ld_course_assigner':
    case 'townhall_prep':
      return 50;
    case 'it_kit_badge':
      return task.itSubMode === 'both' ? 60 : 50;
    case 'dept_restructure':
    case 'chro_policy_seal':
      return 70;
    default:
      return 60;
  }
}

/**
 * Mandatory Hard-Mode-ONLY popup mini-game countdown duration (40s–60s)
 * covering 100% of TactileStationModal popup mini-games.
 */
export function getHardModePopupTimerSec(kind: TactileStationKind): number {
  switch (kind) {
    case 'inbox_triage':
      return 40;
    case 'pms_review':
    case 'smart_seating':
    case 'payroll_reconcile':
    case 'it_kit_badge':
    case 'engagement_hub':
    case 'exit_interview':
    case 'exit_it_assets':
    case 'exit_finance_settlement':
      return 50;
    case 'chro_policy_seal':
      return 60;
    case 'schedule_clash':
    case 'ats_screen':
    case 'interview_card':
    case 'reimbursement_inspector':
    case 'expense_inspector':
    case 'ld_course_assigner':
    case 'townhall_prep':
    case 'team_celebration':
    case 'folder_sort':
    case 'leave_balancer':
    case 'checklist_stamp':
    case 'mediation_slider':
    case 'retention_builder':
    case 'comp_band':
    case 'dept_restructure':
    default:
      return 45;
  }
}

export type DeskMiniGameKind =
  | 'resume_sort'
  | 'doc_verify'
  | 'budget_sliders'
  | 'leave_queue';
export type OfficeTier = 'junior' | 'senior' | 'manager' | 'executive';
export type PlayerWardrobeTier = 'junior' | 'mid' | 'manager' | 'exec';

export function getPlayerWardrobeTier(level: number): PlayerWardrobeTier {
  if (level <= 2) return 'junior';
  if (level <= 5) return 'mid';
  if (level <= 8) return 'manager';
  return 'exec';
}

export function getWardrobeTierLabel(tier: PlayerWardrobeTier): string {
  switch (tier) {
    case 'junior':
      return 'Junior Smart-Casual (Rolled-Sleeve Shirt & Lanyard)';
    case 'mid':
      return 'Business-Casual Vest & Tie';
    case 'manager':
      return 'Tailored Manager Blazer';
    case 'exec':
      return 'Executive 3-Piece Suit & Gold Aura';
  }
}

export interface KpiDelta {
  happiness: number;
  budget: number;
  trust: number;
}

export interface HrPolicyTip {
  id: string;
  category: string;
  title: string;
  tip: string;
  minLevel: number;
  maxLevel: number;
}

export interface CandidateProfile {
  id: string;
  name: string;
  roleTitle: string;
  department: DepartmentId;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  experienceLabel: string;
  skills: string[];
  note: string;
  matchesCriteria: boolean;
}

export type ExitReasonKey = 'resignation' | 'failed_pip' | 'conduct_breach';
export type EngagementThemeId = 'birthday' | 'festival' | 'award' | 'townhall';

export interface SopAuditCriterion {
  id: string;
  label: string;
  stationProp: InteractivePropType;
  stationLabel: string;
  passesSop: boolean;
  findingText: string;
}

export type TactileStationKind =
  | 'ats_screen'
  | 'interview_card'
  | 'it_kit_badge'
  | 'payroll_reconcile'
  | 'mediation_slider'
  | 'retention_builder'
  | 'chro_policy_seal'
  | 'folder_sort'
  | 'schedule_clash'
  | 'leave_balancer'
  | 'comp_band'
  | 'dept_restructure'
  | 'checklist_stamp'
  | 'inbox_triage'
  | 'team_celebration'
  | 'engagement_hub'
  | 'reimbursement_inspector'
  | 'smart_seating'
  | 'townhall_prep'
  | 'expense_inspector'
  | 'pms_review'
  | 'ld_course_assigner'
  | 'exit_interview'
  | 'exit_it_assets'
  | 'exit_finance_settlement';

export type StationTaskKind = Exclude<
  TactileStationKind,
  | 'ats_screen'
  | 'interview_card'
  | 'exit_interview'
  | 'exit_it_assets'
  | 'exit_finance_settlement'
>;

export type ItBadgeSubMode = 'both' | 'kit_only' | 'badge_only';

export interface TourCheckpoint {
  room: RoomId;
  propType: InteractivePropType;
  stepText: string;
  badgeText: string;
  completeToast: string;
}

export interface VisitCheckpoint {
  id: string;
  room: RoomId;
  propType?: InteractivePropType;
  /** Optional coworker to interview/collect statement from in this room */
  npc?: WalkInNpcSpec;
  stepText: string;
  badgeText: string;
  completeToast: string;
  /** If true, shows live department vacant desk count in audit clipboard toast */
  auditDept?: DepartmentId;
}

export interface WalkInNpcSpec {
  name: string;
  title: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  room: RoomId;
  speechLine: string;
  walkInFromDoor?: boolean;
}

export type PracticalTaskDef =
  | {
      id: string;
      wave: 1 | 2;
      kind: 'hiring_pipeline';
      title: string;
      shortLabel: string;
      targetDept: DepartmentId;
      roleTitle: string;
      criteriaLabel: string;
      isReplacement?: boolean;
      isFinalHandover?: boolean;
      /** Lv.8 Executive Headhunting: seat inside a Glass Cabin desk */
      requireCabin?: boolean;
      challengeTag?: string;
      candidates: [CandidateProfile, CandidateProfile, CandidateProfile];
      walkInRequester?: WalkInNpcSpec;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'station_task';
      title: string;
      shortLabel: string;
      stationKind: StationTaskKind;
      modalTimerSec?: number;
      itSubMode?: ItBadgeSubMode;
      mismatchCount?: number;
      checklistItems?: [string, string, string];
      stampLabel?: string;
      stationSubtitle?: string;
      targetRoom: RoomId;
      targetProp: InteractivePropType;
      instructionText: string;
      badgeText: string;
      walkInNpc?: WalkInNpcSpec;
      /** For Lv.2 Double Walk-In Juggle: live overhead patience timer (seconds) */
      patienceSeconds?: number;
      challengeTag?: string;
      subjectName: string;
      subjectRole: string;
      subjectSpriteId: NpcSpriteId;
      subjectCharacterId?: CharacterId;
      partnerName?: string;
      partnerSpriteId?: NpcSpriteId;
      partnerCharacterId?: CharacterId;
      seed: number;
      isFinalChroSeal?: boolean;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'office_tour';
      title: string;
      shortLabel: string;
      startRoom: RoomId;
      npcName: string;
      npcTitle: string;
      spriteId: NpcSpriteId;
      characterId?: CharacterId;
      meetText: string;
      checkpoints: TourCheckpoint[];
      challengeTag?: string;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'multi_room_visit';
      title: string;
      shortLabel: string;
      checkpoints: VisitCheckpoint[];
      /** Optional final tactile station modal (e.g. Mediation Room resolution after 2 witness statements) */
      finalStation?: {
        room: RoomId;
        propType: InteractivePropType;
        stationKind: 'mediation_slider' | 'checklist_stamp';
        title: string;
        badgeText: string;
        instructionText: string;
        subjectName: string;
        subjectRole: string;
        subjectSpriteId: NpcSpriteId;
        subjectCharacterId?: CharacterId;
        partnerName?: string;
        partnerSpriteId?: NpcSpriteId;
        partnerCharacterId?: CharacterId;
        checklistItems?: [string, string, string];
        stampLabel?: string;
        seed: number;
      };
      challengeTag?: string;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'item_delivery';
      title: string;
      shortLabel: string;
      itemName: string;
      itemIcon: 'laptop_badge' | 'binders' | 'celebration_box' | 'award_trophy';
      pickupRoom: RoomId;
      pickupProp?: InteractivePropType;
      pickupNpc?: WalkInNpcSpec;
      pickupInstruction: string;
      pickupBadge: string;
      deliverRoom: RoomId;
      deliverProp: InteractivePropType;
      deliverInstruction: string;
      deliverBadge: string;
      deliverToast: string;
      /** Optional tactile checklist upon delivery (e.g. Boardroom Workshop Setup) */
      deliverChecklist?: {
        title: string;
        subtitle: string;
        items: [string, string, string];
        stampLabel: string;
      };
      /** Optional timed interactive station upon delivery (e.g. Team Celebration / Engagement Hub Setup Board) */
      deliverStation?: {
        stationKind: 'team_celebration' | 'engagement_hub';
        engagementTheme?: EngagementThemeId;
        title: string;
        modalTimerSec: number;
        seed: number;
        subjectName: string;
        subjectRole: string;
        subjectSpriteId: NpcSpriteId;
        subjectCharacterId?: CharacterId;
      };
      challengeTag?: string;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'dept_transfer';
      title: string;
      shortLabel: string;
      fromRoom: DepartmentId;
      toDept: DepartmentId;
      npcName: string;
      npcTitle: string;
      spriteId: NpcSpriteId;
      characterId?: CharacterId;
      meetText: string;
      seatText: string;
      challengeTag?: string;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'exit_offboarding';
      title: string;
      shortLabel: string;
      preferredDept: Exclude<DepartmentId, 'hr'>;
      exitReason: ExitReasonKey;
      exitContextSummary: string;
      modalTimerSec: number;
      seed: number;
      challengeTag?: string;
      rewardDelta: KpiDelta;
    }
  | {
      id: string;
      wave: 1 | 2;
      kind: 'sop_audit';
      title: string;
      shortLabel: string;
      department: Exclude<DepartmentId, 'hr'>;
      departmentLabel: string;
      durationSec: number;
      criteria: [SopAuditCriterion, SopAuditCriterion, SopAuditCriterion];
      seed: number;
      challengeTag?: string;
      rewardDelta: KpiDelta;
    };

// =========================================================================
// SYSTEM B — 10-LEVEL SPECIAL CHALLENGE DEFINITIONS
// =========================================================================
export type ChallengeKind =
  | 'timed_rush'
  | 'double_walkin'
  | 'budget_floor'
  | 'walkout_crisis'
  | 'triple_floor';

export interface LevelChallengeDef {
  level: number;
  icon: string;
  name: string;
  shortGoal: string;
  kind: ChallengeKind;
  durationSec: number;
  floorPct?: number;
  drainPerSec?: number;
  patienceSec?: number;
}

export const LEVEL_CHALLENGES: Record<number, LevelChallengeDef> = {
  1: {
    level: 1,
    icon: '⏱️',
    name: 'Onboarding Rush',
    shortGoal: 'ID Badge + Welcome Kit before time ends',
    kind: 'timed_rush',
    durationSec: 60,
  },
  2: {
    level: 2,
    icon: '👥',
    name: 'Double Walk-In Juggle',
    shortGoal: 'Resolve both HR Wing walk-ins before timer & patience expire',
    kind: 'double_walkin',
    durationSec: 75,
    patienceSec: 65,
  },
  3: {
    level: 3,
    icon: '⏱️',
    name: 'Payday Countdown',
    shortGoal: 'Fix all 3 Payroll OT mismatches before lock',
    kind: 'timed_rush',
    durationSec: 60,
  },
  4: {
    level: 4,
    icon: '🚨',
    name: 'VIP Office Walkthrough',
    shortGoal: 'Fill 1 VACANT desk + resolve 1 escalation',
    kind: 'timed_rush',
    durationSec: 75,
  },
  5: {
    level: 5,
    icon: '💰',
    name: 'Budget Saver Challenge',
    shortGoal: 'Keep Budget KPI >= 55% floor & finish before timer ends',
    kind: 'budget_floor',
    durationSec: 90,
    floorPct: 55,
  },
  6: {
    level: 6,
    icon: '⏱️',
    name: 'Project Launch Sprint',
    shortGoal: 'Hire & seat 2 IT Executives in VACANT desks',
    kind: 'timed_rush',
    durationSec: 90,
  },
  7: {
    level: 7,
    icon: '🔎',
    name: 'Surprise Policy Audit',
    shortGoal: 'Stamp HR Archive, Finance Files & IT Server Bay',
    kind: 'timed_rush',
    durationSec: 75,
  },
  8: {
    level: 8,
    icon: '🔥',
    name: 'Walkout Prevention Sprint',
    shortGoal: '2 Escalations + Morale Boost (Coffee/Rescue)',
    kind: 'walkout_crisis',
    durationSec: 80,
    drainPerSec: 0.45,
  },
  9: {
    level: 9,
    icon: '⚖️',
    name: 'Triple-Metric Balance',
    shortGoal: 'Keep Happy, Budget & Trust >= 65% & finish in time',
    kind: 'triple_floor',
    durationSec: 105,
    floorPct: 65,
  },
  10: {
    level: 10,
    icon: '👑',
    name: 'CHRO Grand Finale',
    shortGoal: 'VP Retention + Exec Hire + Final CHRO Seal',
    kind: 'timed_rush',
    durationSec: 120,
  },
};

export function getLevelChallenge(level: number): LevelChallengeDef {
  const clamped = Math.max(1, Math.min(10, Math.floor(level)));
  return LEVEL_CHALLENGES[clamped];
}

export interface LevelConfig {
  level: number;
  rankTitle: string;
  shortTitle: string;
  tier: OfficeTier;
  workspaceName: string;
  workspaceBadge: string;
  tagline: string;
}

export const DEPARTMENTS = [
  {
    id: 'hr',
    name: 'Human Resources',
    subtitle: 'Intern to CHRO • 10 Ranks',
    unlocked: true,
    badge: 'AVAILABLE',
  },
  {
    id: 'finance',
    name: 'Finance & Audit',
    subtitle: 'Analyst to CFO',
    unlocked: false,
    badge: 'LOCKED',
  },
  {
    id: 'it',
    name: 'IT & Engineering',
    subtitle: 'Dev to CTO',
    unlocked: false,
    badge: 'LOCKED',
  },
  {
    id: 'sales',
    name: 'Global Sales',
    subtitle: 'Rep to CRO',
    unlocked: false,
    badge: 'LOCKED',
  },
] as const;

export const LEVELS: LevelConfig[] = [
  {
    level: 1,
    rankTitle: 'HR Intern',
    shortTitle: 'Intern',
    tier: 'junior',
    workspaceName: 'Open Cubicle (Lv.1–2)',
    workspaceBadge: 'HR INTERN',
    tagline: 'Office tours, ID badges, welcome kits & archive folder sorting.',
  },
  {
    level: 2,
    rankTitle: 'HR Executive',
    shortTitle: 'HR Exec',
    tier: 'junior',
    workspaceName: 'Open Cubicle (Lv.1–2)',
    workspaceBadge: 'HR EXECUTIVE',
    tagline: 'Fix schedule clashes, verify call-booth references & hire staff.',
  },
  {
    level: 3,
    rankTitle: 'Senior Executive',
    shortTitle: 'Sr. Exec',
    tier: 'senior',
    workspaceName: 'Senior Desk Pod (Lv.3–5)',
    workspaceBadge: 'SENIOR EXECUTIVE',
    tagline: 'Reconcile 3-entry payroll, balance leave calendars & recover assets.',
  },
  {
    level: 4,
    rankTitle: 'Team Lead',
    shortTitle: 'Team Lead',
    tier: 'senior',
    workspaceName: 'Senior Desk Pod (Lv.3–5)',
    workspaceBadge: 'TEAM LEAD',
    tagline: 'Mediate shifts, coach interns on-desk & lead floor compliance walks.',
  },
  {
    level: 5,
    rankTitle: 'Assistant Manager',
    shortTitle: 'Asst. Mgr',
    tier: 'senior',
    workspaceName: 'Senior Desk Pod (Lv.3–5)',
    workspaceBadge: 'ASSISTANT MANAGER',
    tagline: 'Audit multi-floor headcount, set up workshops & stamp policies.',
  },
  {
    level: 6,
    rankTitle: 'HR Manager',
    shortTitle: 'Manager',
    tier: 'manager',
    workspaceName: 'Glass Manager Cabin (Lv.6–8)',
    workspaceBadge: 'HR MANAGER',
    tagline: 'Retain star analysts, investigate 2-floor grievances & run launch hiring.',
  },
  {
    level: 7,
    rankTitle: 'Senior Manager',
    shortTitle: 'Sr. Mgr',
    tier: 'manager',
    workspaceName: 'Glass Manager Cabin (Lv.6–8)',
    workspaceBadge: 'SENIOR MANAGER',
    tagline: 'Run 3-floor POSH audits & escort cross-department transfers.',
  },
  {
    level: 8,
    rankTitle: 'Assistant General Manager (AGM)',
    shortTitle: 'AGM',
    tier: 'manager',
    workspaceName: 'Glass Manager Cabin (Lv.6–8)',
    workspaceBadge: 'AGM — HR',
    tagline: 'Prevent walkouts, rebalance comp bands & headhunt cabin leaders.',
  },
  {
    level: 9,
    rankTitle: 'General Manager (GM)',
    shortTitle: 'GM - HR',
    tier: 'executive',
    workspaceName: 'Luxury Corner CHRO Suite (Lv.9–10)',
    workspaceBadge: 'GENERAL MANAGER',
    tagline: 'Restructure department pods, align VP appraisal budgets & brief execs.',
  },
  {
    level: 10,
    rankTitle: 'Chief Human Resources Officer (CHRO)',
    shortTitle: 'CHRO',
    tier: 'executive',
    workspaceName: 'Luxury Corner CHRO Suite (Lv.9–10)',
    workspaceBadge: 'CHRO — SUITE',
    tagline: 'Lead 4-wing policy rollout, retain VP & stamp the CHRO Executive Seal.',
  },
];

export function getLevelConfig(level: number): LevelConfig {
  const clamped = Math.max(1, Math.min(LEVELS.length, Math.floor(level)));
  return LEVELS[clamped - 1];
}

// =========================================================================
// CAREER COMPENSATION, PERFORMANCE HIKES & SCALING PERKS (FICTIONAL LPA)
// =========================================================================
export const STARTING_ANNUAL_CTC = 3.0;

export interface RankBenefits {
  level: number;
  rankTitle: string;
  reimbursement: string;
  perk: string;
}

export const RANK_BENEFITS: Record<number, RankBenefits> = {
  2: {
    level: 2,
    rankTitle: 'HR Executive',
    reimbursement: 'Cafeteria Meal Allowance',
    perk: 'Upgraded Workstation & Health Insurance',
  },
  3: {
    level: 3,
    rankTitle: 'Senior Executive',
    reimbursement: 'Mobile & Wi-Fi Reimbursement',
    perk: 'Senior Desk + Business-Casual Wardrobe',
  },
  4: {
    level: 4,
    rankTitle: 'Team Lead',
    reimbursement: 'Commute & WFH Desk Setup',
    perk: 'Hybrid Work Flexibility (2 Days WFH)',
  },
  5: {
    level: 5,
    rankTitle: 'Assistant Manager',
    reimbursement: 'Learning & Certification Stipend',
    perk: 'Priority Parking & Leadership Fast-Track',
  },
  6: {
    level: 6,
    rankTitle: 'HR Manager',
    reimbursement: 'Fuel & Local Travel Allowance',
    perk: 'Glass Manager Cabin + Company Laptop & Tailored Blazer',
  },
  7: {
    level: 7,
    rankTitle: 'Senior Manager',
    reimbursement: 'Executive Health & Club Reimbursement',
    perk: 'Performance Equity Grant',
  },
  8: {
    level: 8,
    rankTitle: 'Assistant General Manager (AGM)',
    reimbursement: 'Executive Car Lease',
    perk: 'ESOP Stock Options & Leadership Council',
  },
  9: {
    level: 9,
    rankTitle: 'General Manager (GM)',
    reimbursement: 'Global Business Travel Allowance',
    perk: 'Executive Corner Suite + Luxury 3-Piece Suit',
  },
  10: {
    level: 10,
    rankTitle: 'Chief Human Resources Officer (CHRO)',
    reimbursement: 'Unlimited Corporate Expense Card',
    perk: 'Luxury CHRO Suite & Boardroom Voting Seat',
  },
};

export type AppraisalRating =
  | 'Meets Expectations'
  | 'Exceeds Expectations'
  | 'Star Performer';

export interface AppraisalPackage {
  fromLevel: number;
  toLevel: number;
  fromRankTitle: string;
  toRankTitle: string;
  prevCtc: number;
  newCtc: number;
  avgKpi: number;
  rating: AppraisalRating;
  baseHikePct: number;
  challengeBonusPct: number;
  totalHikePct: number;
  spotBonusLpa: number;
  challengeCleared: boolean;
  challengeClearedOnFirstAttempt: boolean;
  challengeWasOverdue: boolean;
  challengeName: string;
  tasksOnTime: number;
  tasksOverdue: number;
  totalLevelTasks: number;
  starPerformerCapped: boolean;
  reimbursementUnlocked: string;
  perkUnlocked: string;
  workspaceName: string;
  replacementName: string;
  bonusPoints: number;
  wardrobeUpgradedTo?: string;
  isFinalChroBonus?: boolean;
  difficultyMode?: DifficultyMode;
  bonusLifeEarned?: boolean;
  newLivesCount?: number;
  docRef: string;
}

export function estimateStartingCtcForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(10, Math.floor(level)));
  let ctc = STARTING_ANNUAL_CTC;
  for (let lv = 1; lv < clamped; lv++) {
    ctc = Number((ctc * 1.18).toFixed(1));
  }
  return ctc;
}

export function getCumulativeBenefitsUpToLevel(level: number): RankBenefits[] {
  const clamped = Math.max(1, Math.min(10, Math.floor(level)));
  const out: RankBenefits[] = [];
  for (let lv = 2; lv <= clamped; lv++) {
    const b = RANK_BENEFITS[lv];
    if (b) out.push(b);
  }
  return out;
}

export function calculateAppraisalPackage(params: {
  currentLevel: number;
  prevCtc: number;
  happiness: number;
  budget: number;
  trust: number;
  challengeClearedOnFirstAttempt: boolean;
  challengeWasOverdue?: boolean;
  tasksOnTime: number;
  tasksOverdue: number;
  totalLevelTasks: number;
  replacementName: string;
  bonusPoints: number;
  isFinalChroBonus?: boolean;
  difficultyMode?: DifficultyMode;
  currentLives?: number;
}): AppraisalPackage {
  const {
    currentLevel,
    prevCtc,
    happiness,
    budget,
    trust,
    challengeClearedOnFirstAttempt,
    challengeWasOverdue = false,
    tasksOnTime,
    tasksOverdue,
    totalLevelTasks,
    replacementName,
    bonusPoints,
    isFinalChroBonus = false,
    difficultyMode = 'easy',
    currentLives = 3,
  } = params;

  const rawAvgKpi = (happiness + budget + trust) / 3;
  const avgKpi = Math.round(rawAvgKpi);

  const bonusLifeEarned =
    difficultyMode === 'hard' &&
    !isFinalChroBonus &&
    tasksOverdue === 0 &&
    (avgKpi === 100 || (challengeClearedOnFirstAttempt && rawAvgKpi >= 95));
  const newLivesCount = bonusLifeEarned
    ? Math.min(5, currentLives + 1)
    : currentLives;

  let rating: AppraisalRating = 'Meets Expectations';
  let baseHikePct = 12;
  let spotBonusLpa = 0;
  let starPerformerCapped = false;

  if (avgKpi >= 85) {
    if (tasksOverdue >= 2) {
      rating = 'Exceeds Expectations';
      baseHikePct = 18;
      spotBonusLpa = 0;
      starPerformerCapped = true;
    } else {
      rating = 'Star Performer';
      baseHikePct = 25;
      spotBonusLpa = 0.5;
    }
  } else if (avgKpi >= 70) {
    rating = 'Exceeds Expectations';
    baseHikePct = 18;
    spotBonusLpa = 0;
  }

  const challengeBonusPct = challengeClearedOnFirstAttempt ? 3 : 0;
  const totalHikePct = baseHikePct + challengeBonusPct;
  const newCtc = Number(
    (prevCtc * (1 + totalHikePct / 100) + spotBonusLpa).toFixed(1),
  );

  const fromCfg = getLevelConfig(currentLevel);
  const nextLevel = isFinalChroBonus ? currentLevel : Math.min(10, currentLevel + 1);
  const toCfg = getLevelConfig(nextLevel);
  const chDef = getLevelChallenge(currentLevel);

  const oldTier = getPlayerWardrobeTier(currentLevel);
  const newTier = getPlayerWardrobeTier(nextLevel);
  const wardrobeUpgradedTo =
    !isFinalChroBonus && oldTier !== newTier
      ? getWardrobeTierLabel(newTier)
      : undefined;

  const rankBenefit = RANK_BENEFITS[nextLevel];
  const reimbursementUnlocked = isFinalChroBonus
    ? 'Boardroom Executive Retainer & Unlimited Corporate Expense Card'
    : (rankBenefit?.reimbursement ?? 'Executive Reimbursement Package');
  const perkUnlocked = isFinalChroBonus
    ? 'C-Suite Performance Equity Multiplier & Permanent Boardroom Seat'
    : (rankBenefit?.perk ?? 'Executive Leadership Suite');

  const docRef = isFinalChroBonus
    ? 'HRQ-EXEC-CHRO-FINAL'
    : `HRQ-PROMO-LV${String(nextLevel).padStart(2, '0')}`;

  return {
    fromLevel: currentLevel,
    toLevel: nextLevel,
    fromRankTitle: fromCfg.rankTitle,
    toRankTitle: isFinalChroBonus
      ? 'CHRO • Executive Board Seal'
      : toCfg.rankTitle,
    prevCtc: Number(prevCtc.toFixed(1)),
    newCtc,
    avgKpi,
    rating,
    baseHikePct,
    challengeBonusPct,
    totalHikePct,
    spotBonusLpa,
    challengeCleared: challengeClearedOnFirstAttempt,
    challengeClearedOnFirstAttempt,
    challengeWasOverdue,
    challengeName: chDef.name,
    tasksOnTime,
    tasksOverdue,
    totalLevelTasks,
    starPerformerCapped,
    reimbursementUnlocked,
    perkUnlocked,
    workspaceName: toCfg.workspaceName,
    replacementName,
    bonusPoints,
    wardrobeUpgradedTo,
    isFinalChroBonus,
    difficultyMode,
    bonusLifeEarned,
    newLivesCount,
    docRef,
  };
}

export const HR_POLICY_TIPS: HrPolicyTip[] = [
  {
    id: 'tip_archive',
    category: 'Archive & Onboarding',
    title: 'Alphabetical Employee Records (A–H, I–P, Q–Z)',
    tip: 'Cleanly filing employee folders by surname speeds up compliance lookups and Day-1 audit readiness across HQ.',
    minLevel: 1,
    maxLevel: 3,
  },
  {
    id: 'tip_schedule',
    category: 'Interview Ops',
    title: 'Zero Double-Booked Interview Rooms',
    tip: 'Always resolve overlapping panel timeslots and complete 3-point call-booth reference checks before extending offers.',
    minLevel: 2,
    maxLevel: 4,
  },
  {
    id: 'tip_payroll',
    category: 'Payroll & Leave',
    title: 'Verify 1.5x Overtime & Minimum Shift Coverage',
    tip: 'Reconcile all mismatched payroll rows before month-end lock and keep every weekday staffed above minimum coverage.',
    minLevel: 3,
    maxLevel: 6,
  },
  {
    id: 'tip_posh',
    category: 'POSH & Safety Compliance',
    title: '3-Floor Physical Audits Protect Everyone',
    tip: 'Inspecting HR Archives, Finance Audit Files, and IT Server Bays on-site keeps statutory compliance at 100%.',
    minLevel: 5,
    maxLevel: 8,
  },
  {
    id: 'tip_comp',
    category: 'Total Rewards & Org Design',
    title: 'Fair Market Pay Bands Within Comp Cap',
    tip: 'Align Junior, Mid, and Senior bands inside market ranges while balancing department pods during restructures.',
    minLevel: 7,
    maxLevel: 10,
  },
  {
    id: 'tip_handover',
    category: 'Succession Handover',
    title: 'Seat Your Replacement Before Promotion',
    tip: 'Recruit, equip, and permanently seat your successor at your own old desk before stepping up to your next rank!',
    minLevel: 1,
    maxLevel: 9,
  },
];

export function getPolicyTipsForLevel(level: number): HrPolicyTip[] {
  const relevant = HR_POLICY_TIPS.filter(
    (t) => level >= t.minLevel && level <= t.maxLevel,
  );
  const rest = HR_POLICY_TIPS.filter(
    (t) => !(level >= t.minLevel && level <= t.maxLevel),
  );
  return [...relevant, ...rest];
}

// =========================================================================
// CANDIDATE POOLS FOR PRACTICAL HIRING PIPELINE
// =========================================================================
interface HiringTemplate {
  dept: DepartmentId;
  roleTitle: string;
  criteriaLabel: string;
  match: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  };
  miss1: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  };
  miss2: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  };
}

const DEPT_HIRING_TEMPLATES: HiringTemplate[] = [
  {
    dept: 'it',
    roleTitle: 'Frontend Engineer',
    criteriaLabel: 'Required: React + TypeScript (3+ Yrs)',
    match: {
      name: 'Aria Chen',
      spriteId: 'npc_tech_female',
      exp: '4 Yrs Exp',
      skills: ['React', 'TypeScript', 'Design Systems'],
      note: 'Shipped 3 enterprise web dashboards',
    },
    miss1: {
      name: 'Brent Taylor',
      spriteId: 'npc_tech_male',
      exp: '6 Mos Exp',
      skills: ['HTML', 'Canva'],
      note: 'No TypeScript or React production experience',
    },
    miss2: {
      name: 'Mina Lopez',
      spriteId: 'npc_casual_female',
      exp: '1 Yr Exp',
      skills: ['Slide Decks', 'Manual QA'],
      note: 'Below 3-year engineering benchmark',
    },
  },
  {
    dept: 'sales',
    roleTitle: 'Account Executive',
    criteriaLabel: 'Required: B2B SaaS Closing (3+ Yrs)',
    match: {
      name: 'Claire Bennett',
      spriteId: 'npc_sales_female',
      exp: '4.5 Yrs Exp',
      skills: ['B2B SaaS', 'CRM Pipeline', 'Enterprise Demos'],
      note: '128% quota attainment across 4 quarters',
    },
    miss1: {
      name: 'Mateo Silva',
      spriteId: 'npc_sales_male',
      exp: '8 Mos Exp',
      skills: ['Cold Emails', 'Data Entry'],
      note: 'No full-cycle closing record yet',
    },
    miss2: {
      name: 'Elena Cruz',
      spriteId: 'npc_sales_elena',
      exp: '1 Yr Exp',
      skills: ['Event Booths', 'Flyers'],
      note: 'Missing SaaS closing experience',
    },
  },
  {
    dept: 'finance',
    roleTitle: 'Payroll & Tax Analyst',
    criteriaLabel: 'Required: Payroll Ops + Tax Audits (3+ Yrs)',
    match: {
      name: 'Kenji Sato',
      spriteId: 'npc_finance_male',
      exp: '5 Yrs Exp',
      skills: ['Payroll Ops', 'Tax Audits', 'ERP Ledger'],
      note: 'Zero payroll variance across 36 cycles',
    },
    miss1: {
      name: 'Daniel Cho',
      spriteId: 'coworker_analyst',
      exp: '9 Mos Exp',
      skills: ['Basic Spreadsheets'],
      note: 'No tax or payroll audit background',
    },
    miss2: {
      name: 'Amara Okafor',
      spriteId: 'npc_finance_female',
      exp: '1.5 Yrs Exp',
      skills: ['Retail Cashier', 'Invoicing'],
      note: 'Below 3-year corporate finance bar',
    },
  },
  {
    dept: 'it',
    roleTitle: 'Cloud DevOps Engineer',
    criteriaLabel: 'Required: Kubernetes + CI/CD (4+ Yrs)',
    match: {
      name: 'Dev Patel',
      spriteId: 'npc_tech_male_alt',
      exp: '5.5 Yrs Exp',
      skills: ['Kubernetes', 'CI/CD', 'Terraform'],
      note: 'Maintained 99.99% uptime across 8 clusters',
    },
    miss1: {
      name: 'Layla Hassan',
      spriteId: 'npc_tech_female_alt',
      exp: '1 Yr Exp',
      skills: ['Helpdesk', 'Hardware Setup'],
      note: 'No cloud orchestration experience',
    },
    miss2: {
      name: 'Leo Vance',
      spriteId: 'npc_tech_male',
      exp: '2 Yrs Exp',
      skills: ['WordPress', 'CSS'],
      note: 'Missing Kubernetes & CI/CD skills',
    },
  },
  {
    dept: 'sales',
    roleTitle: 'Growth Marketing Lead',
    criteriaLabel: 'Required: Demand Gen + Analytics (4+ Yrs)',
    match: {
      name: 'Elena Cruz',
      spriteId: 'npc_sales_elena',
      exp: '6 Yrs Exp',
      skills: ['Demand Gen', 'SQL Analytics', 'ABM'],
      note: 'Doubled qualified enterprise leads YoY',
    },
    miss1: {
      name: 'Mateo Silva',
      spriteId: 'npc_sales_male',
      exp: '1 Yr Exp',
      skills: ['Social Posts'],
      note: 'No B2B funnel analytics experience',
    },
    miss2: {
      name: 'Chloe Lin',
      spriteId: 'npc_hr_female_alt',
      exp: '2 Yrs Exp',
      skills: ['Print Flyers', 'Copywriting'],
      note: 'Below 4-year lead threshold',
    },
  },
  {
    dept: 'finance',
    roleTitle: 'Senior FP&A Controller',
    criteriaLabel: 'Required: FP&A Forecasting + CPA (5+ Yrs)',
    match: {
      name: 'Kavita Sharma',
      spriteId: 'npc_exec_female_alt',
      exp: '7 Yrs Exp',
      skills: ['FP&A Forecasting', 'CPA', 'Board Modeling'],
      note: 'Built multi-year SaaS cashflow models',
    },
    miss1: {
      name: 'Kenji Sato',
      spriteId: 'npc_finance_male',
      exp: '2 Yrs Exp',
      skills: ['Expense Receipts'],
      note: 'No CPA or forecasting track record',
    },
    miss2: {
      name: 'Amara Okafor',
      spriteId: 'npc_finance_female',
      exp: '2.5 Yrs Exp',
      skills: ['Bookkeeping'],
      note: 'Under 5-year senior controller bar',
    },
  },
  {
    dept: 'it',
    roleTitle: 'Staff Security Architect',
    criteriaLabel: 'Required: Zero-Trust + SOC2 (6+ Yrs)',
    match: {
      name: 'Layla Hassan',
      spriteId: 'npc_tech_female_alt',
      exp: '8 Yrs Exp',
      skills: ['Zero-Trust', 'SOC2 Audits', 'IAM'],
      note: 'Led 4 consecutive clean SOC2 Type II audits',
    },
    miss1: {
      name: 'Dev Patel',
      spriteId: 'npc_tech_male_alt',
      exp: '2 Yrs Exp',
      skills: ['Password Resets', 'Wi-Fi'],
      note: 'No security architecture experience',
    },
    miss2: {
      name: 'Arjun Mehta',
      spriteId: 'player_hr',
      exp: '3 Yrs Exp',
      skills: ['Manual Testing'],
      note: 'Missing SOC2 & Zero-Trust credentials',
    },
  },
  {
    dept: 'sales',
    roleTitle: 'Enterprise Sales Director',
    criteriaLabel: 'Required: 10M+ Quota + Team Mgmt (6+ Yrs)',
    match: {
      name: 'Samuel Ortiz',
      spriteId: 'npc_exec_male_alt',
      exp: '9 Yrs Exp',
      skills: ['14M Quota', 'Team Mgmt', 'Strategic Deals'],
      note: 'Scaled global enterprise pod from 6 to 24 reps',
    },
    miss1: {
      name: 'Claire Bennett',
      spriteId: 'npc_sales_female',
      exp: '2 Yrs Exp',
      skills: ['Inbound Chat'],
      note: 'No enterprise leadership experience',
    },
    miss2: {
      name: 'Marcus Brooks',
      spriteId: 'coworker_manager',
      exp: '3 Yrs Exp',
      skills: ['Local Retail'],
      note: 'Below 10M enterprise quota scope',
    },
  },
  {
    dept: 'it',
    roleTitle: 'Platform Systems Engineer',
    criteriaLabel: 'Required: Distributed Systems + Go (4+ Yrs)',
    match: {
      name: 'Zainab Farah',
      spriteId: 'npc_tech_female',
      exp: '5 Yrs Exp',
      skills: ['Go', 'Distributed Systems', 'Observability'],
      note: 'Cut API p99 latency by 62% at scale',
    },
    miss1: {
      name: 'Dev Patel',
      spriteId: 'npc_tech_male_alt',
      exp: '1 Yr Exp',
      skills: ['Excel Macros'],
      note: 'No backend distributed systems experience',
    },
    miss2: {
      name: 'Sofia Morales',
      spriteId: 'npc_casual_female',
      exp: '1.5 Yrs Exp',
      skills: ['Manual QA'],
      note: 'Missing Go and cloud architecture skills',
    },
  },
];

const REPLACEMENT_CANDIDATES: Array<{
  rank: number;
  name: string;
  spriteId: NpcSpriteId;
  exp: string;
  skills: string[];
  note: string;
}> = [
  {
    rank: 1,
    name: 'Aanya Deshmukh',
    spriteId: 'npc_hr_female',
    exp: '2 Yrs HR Ops',
    skills: ['Onboarding', 'Archive Filing', 'Badge Ops'],
    note: 'Ready to take over your HR Intern cubicle!',
  },
  {
    rank: 2,
    name: 'Arjun Mehta',
    spriteId: 'player_hr',
    exp: '3 Yrs Recruiting',
    skills: ['ATS Screening', 'Scheduling', 'References'],
    note: 'Proven full-cycle HR Executive ready Day 1',
  },
  {
    rank: 3,
    name: 'Chloe Lin',
    spriteId: 'npc_hr_female_alt',
    exp: '4.5 Yrs Payroll/HR',
    skills: ['Payroll Audits', 'Leave Ops', 'Exit Recovery'],
    note: 'Spotless payroll & team operations specialist',
  },
  {
    rank: 4,
    name: 'Caleb Osei',
    spriteId: 'npc_hr_male',
    exp: '5.5 Yrs HR Lead',
    skills: ['Mediation', 'Intern Coaching', 'Compliance'],
    note: 'Trusted Team Lead praised for fair mediation',
  },
  {
    rank: 5,
    name: 'Amara Okafor',
    spriteId: 'npc_finance_female',
    exp: '6.5 Yrs People Ops',
    skills: ['Headcount Audits', 'Workshops', 'Policies'],
    note: 'Structured Assistant Manager ready for your desk',
  },
  {
    rank: 6,
    name: 'Rafael Morales',
    spriteId: 'coworker_manager',
    exp: '8 Yrs HR Mgmt',
    skills: ['Retention', 'Grievance Resolution', 'Panels'],
    note: 'Seasoned HR Manager ready to run your glass cabin',
  },
  {
    rank: 7,
    name: 'Kavita Sharma',
    spriteId: 'npc_exec_female_alt',
    exp: '9.5 Yrs Compliance',
    skills: ['POSH Audits', 'Transfers', 'Exec Recruiting'],
    note: 'Senior Manager with spotless multi-floor compliance',
  },
  {
    rank: 8,
    name: 'Samuel Ortiz',
    spriteId: 'npc_exec_male_alt',
    exp: '11 Yrs Total Rewards',
    skills: ['Comp Bands', 'Morale Rescue', 'Headhunting'],
    note: 'Battle-tested AGM ready to inherit your cabin',
  },
  {
    rank: 9,
    name: 'Victoria Sterling',
    spriteId: 'npc_exec_female',
    exp: '14 Yrs Enterprise HR',
    skills: ['Org Restructure', 'Appraisal Budgets', 'C-Suite Ops'],
    note: 'Visionary General Manager ready as you ascend to CHRO!',
  },
];

function buildCandidateTriple(
  idPrefix: string,
  dept: DepartmentId,
  roleTitle: string,
  match: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  },
  miss1: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  },
  miss2: {
    name: string;
    spriteId: NpcSpriteId;
    exp: string;
    skills: string[];
    note: string;
  },
  orderSeed: number,
): [CandidateProfile, CandidateProfile, CandidateProfile] {
  const m: CandidateProfile = {
    id: `${idPrefix}_match`,
    name: match.name,
    roleTitle,
    department: dept,
    spriteId: match.spriteId,
    characterId: getCharacterIdForSprite(match.spriteId),
    experienceLabel: match.exp,
    skills: match.skills,
    note: match.note,
    matchesCriteria: true,
  };
  const x1: CandidateProfile = {
    id: `${idPrefix}_m1`,
    name: miss1.name,
    roleTitle,
    department: dept,
    spriteId: miss1.spriteId,
    characterId: getCharacterIdForSprite(miss1.spriteId),
    experienceLabel: miss1.exp,
    skills: miss1.skills,
    note: miss1.note,
    matchesCriteria: false,
  };
  const x2: CandidateProfile = {
    id: `${idPrefix}_m2`,
    name: miss2.name,
    roleTitle,
    department: dept,
    spriteId: miss2.spriteId,
    characterId: getCharacterIdForSprite(miss2.spriteId),
    experienceLabel: miss2.exp,
    skills: miss2.skills,
    note: miss2.note,
    matchesCriteria: false,
  };
  const rot = orderSeed % 3;
  if (rot === 0) return [m, x1, x2];
  if (rot === 1) return [x1, m, x2];
  return [x1, x2, m];
}

function makeHiringTask(
  id: string,
  wave: 1 | 2,
  tplIdx: number,
  level: number,
  opts?: {
    walkInRequester?: WalkInNpcSpec;
    requireCabin?: boolean;
    titleOverride?: string;
    shortLabelOverride?: string;
    challengeTag?: string;
  },
): PracticalTaskDef {
  const tpl = DEPT_HIRING_TEMPLATES[tplIdx % DEPT_HIRING_TEMPLATES.length];
  return {
    id,
    wave,
    kind: 'hiring_pipeline',
    title:
      opts?.titleOverride ??
      (opts?.requireCabin
        ? `Headhunt Cabin Leader: ${tpl.roleTitle}`
        : `Hire ${tpl.roleTitle} (${tpl.dept.toUpperCase()})`),
    shortLabel:
      opts?.shortLabelOverride ??
      (opts?.requireCabin
        ? `Cabin Hire: ${tpl.roleTitle}`
        : `Hire: ${tpl.roleTitle}`),
    targetDept: tpl.dept,
    roleTitle: tpl.roleTitle,
    criteriaLabel: tpl.criteriaLabel,
    requireCabin: opts?.requireCabin,
    challengeTag: opts?.challengeTag,
    candidates: buildCandidateTriple(
      id,
      tpl.dept,
      tpl.roleTitle,
      tpl.match,
      tpl.miss1,
      tpl.miss2,
      level + tplIdx,
    ),
    walkInRequester: opts?.walkInRequester,
    rewardDelta: {happiness: 6, budget: 5, trust: 7},
  };
}

function makeReplacementHandoverTask(
  level: number,
  wave: 1 | 2,
): PracticalTaskDef {
  const lvlCfg = getLevelConfig(level);
  const rep =
    REPLACEMENT_CANDIDATES[Math.min(level - 1, REPLACEMENT_CANDIDATES.length - 1)];
  return {
    id: `l${level}_final_replacement`,
    wave,
    kind: 'hiring_pipeline',
    title: `Hire & Seat Your ${lvlCfg.rankTitle} Replacement`,
    shortLabel: `Final: Seat Your Replacement`,
    targetDept: 'hr',
    roleTitle: lvlCfg.rankTitle,
    criteriaLabel: `Required: Ready-Now ${lvlCfg.rankTitle} Successor`,
    isReplacement: true,
    isFinalHandover: true,
    candidates: buildCandidateTriple(
      `l${level}_rep`,
      'hr',
      lvlCfg.rankTitle,
      {
        name: rep.name,
        spriteId: rep.spriteId,
        exp: rep.exp,
        skills: rep.skills,
        note: rep.note,
      },
      {
        name: 'Kip Sanders',
        spriteId: 'npc_tech_male',
        exp: '4 Mos Exp',
        skills: ['Unrelated Hobby', 'No HR Ops'],
        note: 'Not ready to cover your HR desk',
      },
      {
        name: 'Tessa Blake',
        spriteId: 'npc_casual_female',
        exp: '6 Mos Exp',
        skills: ['Basic Typing'],
        note: 'Missing required HR handover skills',
      },
      level + 1,
    ),
    rewardDelta: {happiness: 8, budget: 6, trust: 8},
  };
}

function makeChroPolicySealTask(
  level: number,
  wave: 1 | 2,
  isFinal: boolean,
  titleOverride?: string,
  shortLabelOverride?: string,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id: isFinal ? `l${level}_final_chro_seal` : `l${level}_chro_policy_mid_${wave}`,
    wave,
    kind: 'station_task',
    title:
      titleOverride ??
      (isFinal
        ? 'Final 100% CHRO Executive Policy Seal'
        : 'Annual Appraisal Budget Allocation (VP)'),
    shortLabel:
      shortLabelOverride ??
      (isFinal ? 'Final: CHRO Policy Seal' : 'VP Appraisal Budget'),
    stationKind: 'chro_policy_seal',
    targetRoom: 'boardroom',
    targetProp: 'boardroom_table',
    instructionText:
      'Head to Executive Boardroom & balance IT / Finance / Sales budgets to 100%!',
    badgeText: isFinal ? 'CHRO Policy Seal' : 'VP Budget Align',
    walkInNpc: {
      name: isFinal ? 'Richard Thorne' : 'Victoria Sterling',
      title: isFinal ? 'Chief Executive Officer' : 'VP of Corporate Strategy',
      spriteId: isFinal ? 'executive_ceo' : 'npc_exec_female',
      room: 'boardroom',
      speechLine: isFinal
        ? 'Balance the enterprise budget to 100% & stamp the CHRO Policy Seal!'
        : 'Let’s lock our annual appraisal budget split at the Boardroom table.',
    },
    subjectName: isFinal ? 'Enterprise CHRO Seal' : 'VP Appraisal Budget',
    subjectRole: 'Executive Boardroom Mandate',
    subjectSpriteId: isFinal ? 'executive_ceo' : 'npc_exec_female',
    seed: level * 7 + (isFinal ? 1 : wave),
    isFinalChroSeal: isFinal,
    challengeTag,
    rewardDelta: {happiness: 8, budget: 10, trust: 10},
  };
}

// =========================================================================
// REUSABLE TACTILE TASK FACTORIES (ALL 15+ DISTINCT HANDS-ON MECHANICS)
// =========================================================================
function lostBadgeTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  opts?: {challengeTag?: string; patienceSeconds?: number; room?: RoomId},
): PracticalTaskDef {
  const room = opts?.room ?? 'hr';
  const isEven = seed % 2 === 0;
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Lost ID Badge & Biometric Sync',
    shortLabel: 'ID Badge & Biometric Sync',
    stationKind: 'it_kit_badge',
    itSubMode: 'badge_only',
    targetRoom: room,
    targetProp: 'it_desk',
    instructionText:
      room === 'it'
        ? 'Head to IT Floor → IT Pickup Desk to align & print the replacement ID Badge!'
        : 'Assist the walk-in employee in HR Wing (or IT Pickup Desk) to print & sync their ID Badge!',
    badgeText: 'Sync ID Badge',
    walkInNpc: {
      name: isEven ? 'Maya Lin' : 'Leo Vance',
      title: 'Walk-In • Lost Badge',
      spriteId: isEven ? 'npc_tech_female' : 'npc_tech_male',
      room,
      speechLine: 'I lost my badge! Can we align & sync biometrics ASAP?',
      walkInFromDoor: room === 'hr',
    },
    patienceSeconds: opts?.patienceSeconds,
    challengeTag: opts?.challengeTag,
    subjectName: isEven ? 'Maya Lin' : 'Leo Vance',
    subjectRole: isEven ? 'QA Automation Eng' : 'Systems Admin',
    subjectSpriteId: isEven ? 'npc_tech_female' : 'npc_tech_male',
    seed,
    rewardDelta: {happiness: 7, budget: 4, trust: 5},
  };
}

function kitPackTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  opts?: {challengeTag?: string; patienceSeconds?: number},
): PracticalTaskDef {
  const isEven = seed % 2 === 0;
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Welcome Kit Packing (4 Items)',
    shortLabel: 'Pack 4-Item Welcome Kit',
    stationKind: 'it_kit_badge',
    itSubMode: 'kit_only',
    targetRoom: 'hr',
    targetProp: 'it_desk',
    instructionText:
      'Assist the Day-1 New Joiner in HR Wing (or IT Desk) to pack all 4 Welcome Kit items!',
    badgeText: 'Pack Welcome Kit',
    walkInNpc: {
      name: isEven ? 'Sofia Morales' : 'Nikhil Rao',
      title: 'Day-1 New Joiner',
      spriteId: isEven ? 'npc_casual_female' : 'npc_tech_male',
      room: 'hr',
      speechLine: 'Excited for Day 1! Ready to pack my 4-item Welcome Kit?',
      walkInFromDoor: true,
    },
    patienceSeconds: opts?.patienceSeconds,
    challengeTag: opts?.challengeTag,
    subjectName: isEven ? 'Sofia Morales' : 'Nikhil Rao',
    subjectRole: 'Day-1 New Joiner',
    subjectSpriteId: isEven ? 'npc_casual_female' : 'npc_tech_male',
    seed,
    rewardDelta: {happiness: 7, budget: 5, trust: 5},
  };
}

function folderSortTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  opts?: {challengeTag?: string; patienceSeconds?: number; walkIn?: boolean},
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'HR Archive Folder Sorting (A–Z)',
    shortLabel: 'Sort HR Archive Folders',
    stationKind: 'folder_sort',
    targetRoom: 'hr',
    targetProp: 'cabinet',
    instructionText:
      'Go to HR Filing Cabinet (HR Wing) and sort all 6 employee folders into A–H, I–P, and Q–Z bins!',
    badgeText: 'Sort Folders',
    walkInNpc: opts?.walkIn
      ? {
          name: 'Rohan Kapoor',
          title: 'Walk-In • Urgent Records',
          spriteId: 'npc_hr_male',
          room: 'hr',
          speechLine: 'Audit team needs these 6 folders filed A–Z right now!',
          walkInFromDoor: true,
        }
      : undefined,
    patienceSeconds: opts?.patienceSeconds,
    challengeTag: opts?.challengeTag,
    subjectName: 'HR Employee Archive',
    subjectRole: 'A–H • I–P • Q–Z Filing',
    subjectSpriteId: 'npc_hr_female',
    seed,
    rewardDelta: {happiness: 5, budget: 7, trust: 6},
  };
}

function officeTourTask(
  id: string,
  wave: 1 | 2,
  seed: number,
): PracticalTaskDef {
  const guestName = seed % 2 === 0 ? 'Sofia Morales' : 'Emily Ross';
  const guestSprite: NpcSpriteId =
    seed % 2 === 0 ? 'npc_casual_female' : 'npc_tech_female';
  return {
    id,
    wave,
    kind: 'office_tour',
    title: 'Multi-Room Office Tour (Rec → IT → Fin → HR)',
    shortLabel: 'Escort Multi-Room Tour',
    startRoom: 'reception',
    npcName: guestName,
    npcTitle: 'New Joiner',
    spriteId: guestSprite,
    meetText: `Meet ${guestName} in Reception & Lobby to lead the Office Tour (IT → Finance → HR)!`,
    checkpoints: [
      {
        room: 'it',
        propType: 'it_desk',
        stepText: `Tour 1/3: Escort ${guestName} to IT Floor → IT Pickup Desk!`,
        badgeText: 'Tour Stop 1: IT Floor',
        completeToast: 'IT Floor tour complete! Next: Finance Payroll Zone.',
      },
      {
        room: 'finance',
        propType: 'finance_desk',
        stepText: `Tour 2/3: Escort ${guestName} to Finance Zone → Payroll Terminal!`,
        badgeText: 'Tour Stop 2: Finance',
        completeToast: 'Finance intro done! Final stop: HR Wing ATS Desk.',
      },
      {
        room: 'hr',
        propType: 'ats_terminal',
        stepText: `Tour 3/3: Return ${guestName} to HR Wing → HR ATS Terminal!`,
        badgeText: 'Tour Stop 3: HR Wing',
        completeToast: `${guestName} loved the HQ Office Tour!`,
      },
    ],
    rewardDelta: {happiness: 8, budget: 4, trust: 6},
  };
}

function scheduleClashTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  opts?: {challengeTag?: string; patienceSeconds?: number; walkIn?: boolean},
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Interview Room Schedule Clash Fixer',
    shortLabel: 'Fix Interview Schedule Clashes',
    stationKind: 'schedule_clash',
    targetRoom: 'hr',
    targetProp: 'interview_room',
    instructionText:
      'Open HR Interview Room board & swap clashing red timeslots until every panel turns green!',
    badgeText: 'Fix Schedule',
    walkInNpc: opts?.walkIn
      ? {
          name: 'Claire Bennett',
          title: 'Walk-In • Panel Clash',
          spriteId: 'npc_exec_female',
          room: 'hr',
          speechLine: 'Two interview rooms are double-booked — fix our board!',
          walkInFromDoor: true,
        }
      : undefined,
    patienceSeconds: opts?.patienceSeconds,
    challengeTag: opts?.challengeTag,
    subjectName: 'Interview Calendar Board',
    subjectRole: 'Swap Clashing Slots',
    subjectSpriteId: 'npc_hr_female',
    seed,
    rewardDelta: {happiness: 6, budget: 6, trust: 7},
  };
}

function callBoothRefTask(
  id: string,
  wave: 1 | 2,
  seed: number,
): PracticalTaskDef {
  const names = ['Sienna Cruz', 'Rishi Verma', 'Kieran Okafor'];
  const candName = names[seed % names.length];
  return {
    id,
    wave,
    kind: 'station_task',
    title: `Reference Check at Call Booth (${candName})`,
    shortLabel: 'Call Booth Reference Check',
    stationKind: 'checklist_stamp',
    stationSubtitle: 'Sales Bay Call Booth • 3-Point Reference Verification',
    checklistItems: [
      `Confirm ${candName}'s prior employment dates & title`,
      'Verify team collaboration & leadership feedback',
      'Log rehire eligibility & compliance sign-off',
    ],
    stampLabel: 'REFERENCE LOGGED',
    targetRoom: 'sales',
    targetProp: 'call_booth',
    instructionText:
      'Walk to Sales Bay → Sales Call Booth to run the 3-point reference verification & log stamp!',
    badgeText: 'Reference Call',
    subjectName: candName,
    subjectRole: 'Candidate Reference Verification',
    subjectSpriteId: 'npc_casual_female',
    seed,
    rewardDelta: {happiness: 5, budget: 6, trust: 8},
  };
}

function payrollReconcileTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  mismatchCount = 3,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: `Finance Payroll Overtime Reconciler (${mismatchCount} Mismatches)`,
    shortLabel: `Reconcile Payroll (${mismatchCount} Fixes)`,
    stationKind: 'payroll_reconcile',
    mismatchCount,
    targetRoom: 'finance',
    targetProp: 'finance_desk',
    instructionText: `Visit Finance Zone → Finance Payroll Terminal to reconcile all ${mismatchCount} mismatched overtime entries & stamp APPROVED!`,
    badgeText: 'Reconcile Payroll',
    walkInNpc: {
      name: seed % 2 === 0 ? 'Kenji Sato' : 'Amara Okafor',
      title: 'Payroll Escalation',
      spriteId: seed % 2 === 0 ? 'npc_finance_male' : 'npc_finance_female',
      room: 'finance',
      speechLine: `${mismatchCount} overtime entries are mismatched before payday lock!`,
    },
    challengeTag,
    subjectName: `Cycle #${100 + seed} Payroll`,
    subjectRole: 'Finance Audit',
    subjectSpriteId: seed % 2 === 0 ? 'npc_finance_male' : 'npc_finance_female',
    seed,
    rewardDelta: {happiness: 5, budget: 9, trust: 7},
  };
}

function leaveBalancerTask(
  id: string,
  wave: 1 | 2,
  seed: number,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Leave Calendar Balancer (Weekly Coverage)',
    shortLabel: 'Balance Leave Calendar',
    stationKind: 'leave_balancer',
    targetRoom: 'hr',
    targetProp: 'ats_terminal',
    instructionText:
      'Open HR ATS Terminal to approve/defer leave requests while keeping daily coverage green!',
    badgeText: 'Leave Calendar',
    subjectName: 'Weekly Shift Coverage',
    subjectRole: 'Approve / Defer Requests',
    subjectSpriteId: 'npc_hr_male',
    seed,
    rewardDelta: {happiness: 8, budget: 5, trust: 6},
  };
}

export function exitRecoveryTask(
  id: string,
  wave: 1 | 2,
  seed: number,
): PracticalTaskDef {
  const isEven = seed % 2 === 0;
  const empName = isEven ? 'Derek Lin' : 'Kyle Foster';
  const fromRoom: RoomId = isEven ? 'finance' : 'sales';
  return {
    id,
    wave,
    kind: 'item_delivery',
    title: `Exit Asset Recovery (${empName} → IT Desk)`,
    shortLabel: 'Recover Exit Laptop & Badge',
    itemName: 'Laptop + ID Badge',
    itemIcon: 'laptop_badge',
    pickupRoom: fromRoom,
    pickupNpc: {
      name: empName,
      title: 'Departing Employee',
      spriteId: 'npc_hr_male',
      room: fromRoom,
      speechLine: 'Here are my company Laptop & ID Badge for IT offboarding!',
    },
    pickupInstruction: `Visit ${empName} in ${fromRoom === 'finance' ? 'Finance Zone' : 'Sales Bay'} to collect their Laptop + ID Badge!`,
    pickupBadge: 'Collect Assets',
    deliverRoom: 'it',
    deliverProp: 'it_desk',
    deliverInstruction:
      'Return the recovered Laptop + ID Badge to the IT Pickup Desk (IT Floor)!',
    deliverBadge: 'Return to IT',
    deliverToast: 'Exit Laptop & ID Badge logged at IT Desk! ✓',
    rewardDelta: {happiness: 4, budget: 8, trust: 8},
  };
}

function checklistStationTask(
  id: string,
  wave: 1 | 2,
  cfg: {
    title: string;
    shortLabel: string;
    subtitle: string;
    items: [string, string, string];
    stampLabel: string;
    targetRoom: RoomId;
    targetProp: InteractivePropType;
    instructionText: string;
    badgeText: string;
    subjectName: string;
    subjectRole: string;
    subjectSpriteId: NpcSpriteId;
    walkInNpc?: WalkInNpcSpec;
    challengeTag?: string;
    seed: number;
    rewardDelta: KpiDelta;
  },
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: cfg.title,
    shortLabel: cfg.shortLabel,
    stationKind: 'checklist_stamp',
    stationSubtitle: cfg.subtitle,
    checklistItems: cfg.items,
    stampLabel: cfg.stampLabel,
    targetRoom: cfg.targetRoom,
    targetProp: cfg.targetProp,
    instructionText: cfg.instructionText,
    badgeText: cfg.badgeText,
    walkInNpc: cfg.walkInNpc,
    challengeTag: cfg.challengeTag,
    subjectName: cfg.subjectName,
    subjectRole: cfg.subjectRole,
    subjectSpriteId: cfg.subjectSpriteId,
    seed: cfg.seed,
    rewardDelta: cfg.rewardDelta,
  };
}

function mediationTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  const pairs: Array<[string, NpcSpriteId, string, NpcSpriteId, string]> = [
    ['Hannah Park', 'npc_tech_female', 'Devon Cole', 'npc_tech_male', 'IT On-Call Split'],
    ['Chloe Lin', 'npc_casual_female', 'Blake Ross', 'npc_hr_male', 'Sales Lead Equity'],
    ['Rina Kapoor', 'npc_hr_female', 'Derek Lin', 'npc_hr_male', 'Payroll Close Shifts'],
    ['Maya Lin', 'npc_tech_female', 'Kenji Sato', 'npc_tech_male', 'Sprint Workload'],
  ];
  const [p1, s1, p2, s2, topic] = pairs[seed % pairs.length];
  return {
    id,
    wave,
    kind: 'station_task',
    title: `Peer Shift Mediation: ${topic}`,
    shortLabel: `Mediation: ${topic}`,
    stationKind: 'mediation_slider',
    targetRoom: 'hr',
    targetProp: 'mediation_room',
    instructionText: `Head to HR Mediation Room (or talk to ${p1}) to balance Workload & Shift Equity sliders!`,
    badgeText: 'Mediation Sliders',
    walkInNpc: {
      name: p1,
      title: 'Mediation Walk-In',
      spriteId: s1,
      room: 'hr',
      speechLine: `Our ${topic.toLowerCase()} needs urgent mediation!`,
      walkInFromDoor: true,
    },
    challengeTag,
    subjectName: p1,
    subjectRole: topic,
    subjectSpriteId: s1,
    partnerName: p2,
    partnerSpriteId: s2,
    seed,
    rewardDelta: {happiness: 9, budget: 4, trust: 7},
  };
}

function retentionTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  opts?: {
    room?: RoomId;
    titleOverride?: string;
    shortLabelOverride?: string;
    starOverride?: [string, string, NpcSpriteId];
    challengeTag?: string;
  },
): PracticalTaskDef {
  const room = opts?.room ?? 'hr';
  const stars: Array<[string, string, NpcSpriteId]> = [
    ['Nadia Chen', 'Principal Architect (IT)', 'npc_tech_female'],
    ['Diana Gomez', 'FP&A Manager (Finance)', 'npc_exec_female'],
    ['Rachel Kim', 'Top Enterprise AE (Sales)', 'npc_casual_female'],
    ['Darius Cole', 'Cloud Infra Lead (IT)', 'npc_tech_male'],
  ];
  const [name, role, spriteId] = opts?.starOverride ?? stars[seed % stars.length];
  return {
    id,
    wave,
    kind: 'station_task',
    title: opts?.titleOverride ?? `Star Retention Package: ${name}`,
    shortLabel: opts?.shortLabelOverride ?? `Retain: ${name}`,
    stationKind: 'retention_builder',
    targetRoom: room,
    targetProp: room === 'boardroom' ? 'boardroom_table' : 'interview_room',
    instructionText: `Meet ${name} in ${room === 'boardroom' ? 'Executive Boardroom' : 'HR Wing'} to build a Retention Offer within Budget Cap!`,
    badgeText: 'Retention Offer',
    walkInNpc: {
      name,
      title: 'Retention Escalation',
      spriteId,
      room,
      speechLine: 'I received a rival offer — let’s negotiate my package!',
      walkInFromDoor: room === 'hr',
    },
    challengeTag: opts?.challengeTag,
    subjectName: name,
    subjectRole: role,
    subjectSpriteId: spriteId,
    seed,
    rewardDelta: {happiness: 8, budget: 6, trust: 9},
  };
}

function compBandTask(id: string, wave: 1 | 2, seed: number): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Compensation Band Rebalancing',
    shortLabel: 'Rebalance Comp Bands',
    stationKind: 'comp_band',
    targetRoom: 'finance',
    targetProp: 'finance_desk',
    instructionText:
      'Visit Finance Payroll Terminal to align Junior, Mid & Senior pay bands inside fair market zones!',
    badgeText: 'Comp Bands',
    subjectName: 'FY Pay Band Matrix',
    subjectRole: 'Junior • Mid • Senior Market Alignment',
    subjectSpriteId: 'npc_exec_female',
    seed,
    rewardDelta: {happiness: 8, budget: 8, trust: 7},
  };
}

function deptRestructureTask(
  id: string,
  wave: 1 | 2,
  seed: number,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Department Restructuring (Finance & Sales)',
    shortLabel: 'Restructure Dept Pods',
    stationKind: 'dept_restructure',
    targetRoom: 'boardroom',
    targetProp: 'boardroom_table',
    instructionText:
      'Open the Boardroom Strategy Table to rebalance headcount pods across Finance & Sales!',
    badgeText: 'Restructure Pods',
    subjectName: 'Org Pod Rebalance',
    subjectRole: 'Finance & Sales Capacity Alignment',
    subjectSpriteId: 'executive_ceo',
    seed,
    rewardDelta: {happiness: 6, budget: 9, trust: 9},
  };
}

function headcountAuditTask(id: string, wave: 1 | 2): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'multi_room_visit',
    title: 'Multi-Floor Headcount Audit (IT → Finance → Sales)',
    shortLabel: '3-Floor Headcount Audit',
    checkpoints: [
      {
        id: 'hc_it',
        room: 'it',
        propType: 'it_desk',
        auditDept: 'it',
        stepText: 'Audit 1/3: Visit IT Floor → IT Desk to log IT vacant desk count!',
        badgeText: 'Log IT Desks',
        completeToast: 'IT Floor vacant count logged on clipboard! Next: Finance.',
      },
      {
        id: 'hc_fin',
        room: 'finance',
        propType: 'finance_desk',
        auditDept: 'finance',
        stepText: 'Audit 2/3: Visit Finance Zone → Payroll Terminal to log Finance desks!',
        badgeText: 'Log Finance Desks',
        completeToast: 'Finance vacant count logged! Final floor: Sales Bay.',
      },
      {
        id: 'hc_sales',
        room: 'sales',
        propType: 'sales_desk',
        auditDept: 'sales',
        stepText: 'Audit 3/3: Visit Sales Bay → Sales Hub Desk to complete Headcount Audit!',
        badgeText: 'Log Sales Desks',
        completeToast: 'Multi-Floor Headcount Audit Complete! ✓',
      },
    ],
    rewardDelta: {happiness: 5, budget: 8, trust: 8},
  };
}

function workshopSetupTask(id: string, wave: 1 | 2): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'item_delivery',
    title: 'Boardroom Training Workshop Setup',
    shortLabel: 'Setup Boardroom Workshop',
    itemName: 'Training Binders',
    itemIcon: 'binders',
    pickupRoom: 'hr',
    pickupProp: 'cabinet',
    pickupInstruction:
      'Collect Training Binders from the HR Filing Cabinet (HR Wing)!',
    pickupBadge: 'Get Binders',
    deliverRoom: 'boardroom',
    deliverProp: 'boardroom_table',
    deliverInstruction:
      'Carry the Training Binders to Executive Boardroom Table & complete the Workshop Setup!',
    deliverBadge: 'Setup Workshop',
    deliverToast: 'Boardroom Training Workshop Ready! ✓',
    deliverChecklist: {
      title: 'Boardroom Training Workshop Checklist',
      subtitle: 'Executive Boardroom • L&D Readiness Setup',
      items: [
        'Distribute printed leadership training binders at seats',
        'Verify Boardroom AV projector & live feedback slides',
        'Confirm attendance sheet & facilitator schedule',
      ],
      stampLabel: 'WORKSHOP READY',
    },
    rewardDelta: {happiness: 7, budget: 6, trust: 7},
  };
}

function floorComplianceWalkTask(
  id: string,
  wave: 1 | 2,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'multi_room_visit',
    title: 'Floor Compliance Walk (IT → Finance → Sales)',
    shortLabel: 'Floor Compliance Walk',
    challengeTag,
    checkpoints: [
      {
        id: 'fc_it',
        room: 'it',
        propType: 'it_desk',
        stepText: 'Walk 1/3: Verify ergonomic desk compliance at IT Floor Desk!',
        badgeText: 'Verify IT Floor',
        completeToast: 'IT Floor compliance passed! Next: Finance Zone.',
      },
      {
        id: 'fc_fin',
        room: 'finance',
        propType: 'finance_desk',
        stepText: 'Walk 2/3: Verify clean-desk policy at Finance Payroll Terminal!',
        badgeText: 'Verify Finance',
        completeToast: 'Finance Zone passed! Final stop: Sales Bay.',
      },
      {
        id: 'fc_sales',
        room: 'sales',
        propType: 'sales_desk',
        stepText: 'Walk 3/3: Verify floor signage at Sales Hub Desk!',
        badgeText: 'Verify Sales Bay',
        completeToast: 'All 3 floors verified for Compliance! ✓',
      },
    ],
    rewardDelta: {happiness: 6, budget: 6, trust: 8},
  };
}

function grievanceInvestigationTask(id: string, wave: 1 | 2): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'multi_room_visit',
    title: '2-Floor Grievance Investigation',
    shortLabel: '2-Floor Grievance Investigation',
    checkpoints: [
      {
        id: 'gr_it',
        room: 'it',
        npc: {
          name: 'Devon Cole',
          title: 'Witness #1 (IT Floor)',
          spriteId: 'npc_tech_male',
          room: 'it',
          speechLine: 'Let me share my statement on the cross-team handoff issue.',
        },
        stepText: 'Investigation 1/3: Collect Witness Statement #1 from Devon Cole on IT Floor!',
        badgeText: 'Witness #1 (IT)',
        completeToast: 'Witness #1 recorded! Next: Visit Chloe Lin in Sales Bay.',
      },
      {
        id: 'gr_sales',
        room: 'sales',
        npc: {
          name: 'Chloe Lin',
          title: 'Witness #2 (Sales Bay)',
          spriteId: 'npc_casual_female',
          room: 'sales',
          speechLine: 'Thanks for listening — here is the Sales team’s perspective.',
        },
        stepText: 'Investigation 2/3: Collect Witness Statement #2 from Chloe Lin in Sales Bay!',
        badgeText: 'Witness #2 (Sales)',
        completeToast: 'Both statements collected! Resolve in HR Mediation Room.',
      },
    ],
    finalStation: {
      room: 'hr',
      propType: 'mediation_room',
      stationKind: 'mediation_slider',
      title: 'Resolve 2-Floor Grievance (Mediation Room)',
      badgeText: 'Resolve Grievance',
      instructionText:
        'Investigation 3/3: Return to HR Mediation Room to balance workload & close the grievance!',
      subjectName: 'Devon Cole (IT)',
      subjectRole: 'Cross-Floor Dispute Resolution',
      subjectSpriteId: 'npc_tech_male',
      partnerName: 'Chloe Lin (Sales)',
      partnerSpriteId: 'npc_casual_female',
      seed: 61,
    },
    rewardDelta: {happiness: 9, budget: 5, trust: 9},
  };
}

function poshAuditTask(
  id: string,
  wave: 1 | 2,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'multi_room_visit',
    title: '3-Floor POSH & Safety Compliance Audit',
    shortLabel: '3-Floor POSH & Safety Audit',
    challengeTag,
    checkpoints: [
      {
        id: 'posh_hr',
        room: 'hr',
        propType: 'cabinet',
        stepText: 'POSH Audit 1/3: Inspect & stamp HR Archive (HR Filing Cabinet)!',
        badgeText: 'Stamp HR Archive',
        completeToast: 'HR Archive stamped! Next: Finance Audit Files.',
      },
      {
        id: 'posh_fin',
        room: 'finance',
        propType: 'finance_audit',
        stepText: 'POSH Audit 2/3: Inspect & stamp Finance Audit Files (Finance Zone)!',
        badgeText: 'Stamp Finance Files',
        completeToast: 'Finance Audit Files stamped! Final stop: IT Server Bay.',
      },
      {
        id: 'posh_it',
        room: 'it',
        propType: 'server_bay',
        stepText: 'POSH Audit 3/3: Inspect & stamp IT Server Bay (IT Floor)!',
        badgeText: 'Stamp IT Server Bay',
        completeToast: '3-Floor POSH & Safety Audit 100% Stamped! ✓',
      },
    ],
    rewardDelta: {happiness: 7, budget: 7, trust: 10},
  };
}

function deptTransferTask(id: string, wave: 1 | 2): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'dept_transfer',
    title: 'Cross-Department Transfer (Sales → IT)',
    shortLabel: 'Transfer Employee: Sales → IT',
    fromRoom: 'sales',
    toDept: 'it',
    npcName: 'Jordan Lee',
    npcTitle: 'Transferring Solutions Eng',
    spriteId: 'npc_hr_male',
    meetText: 'Pick up Jordan Lee in Sales Bay for their transfer to IT Floor!',
    seatText: 'Escort Jordan Lee to IT Floor and seat them at any pulsing VACANT IT desk!',
    rewardDelta: {happiness: 8, budget: 6, trust: 8},
  };
}

function policyRolloutTask(id: string, wave: 1 | 2): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'multi_room_visit',
    title: 'Company-Wide Policy Rollout (All 4 Wings)',
    shortLabel: '4-Wing Policy Rollout',
    checkpoints: [
      {
        id: 'pr_hr',
        room: 'hr',
        propType: 'ats_terminal',
        stepText: 'Rollout 1/4: Stamp HR Wing policy rollout at HR ATS Terminal!',
        badgeText: 'Stamp HR Wing',
        completeToast: 'HR Wing policy live! Next: IT Floor.',
      },
      {
        id: 'pr_it',
        room: 'it',
        propType: 'it_desk',
        stepText: 'Rollout 2/4: Stamp IT Floor policy rollout at IT Pickup Desk!',
        badgeText: 'Stamp IT Floor',
        completeToast: 'IT Floor policy live! Next: Finance Zone.',
      },
      {
        id: 'pr_fin',
        room: 'finance',
        propType: 'finance_desk',
        stepText: 'Rollout 3/4: Stamp Finance Zone policy rollout at Payroll Terminal!',
        badgeText: 'Stamp Finance',
        completeToast: 'Finance policy live! Final wing: Sales Bay.',
      },
      {
        id: 'pr_sales',
        room: 'sales',
        propType: 'sales_desk',
        stepText: 'Rollout 4/4: Stamp Sales Bay policy rollout at Sales Hub Desk!',
        badgeText: 'Stamp Sales Bay',
        completeToast: 'Company-Wide Policy Rollout Live Across All 4 Wings! ★',
      },
    ],
    rewardDelta: {happiness: 8, budget: 7, trust: 9},
  };
}

// =========================================================================
// 5 NEW TIMED TACTILE HR ACTIVITY FACTORIES (40s–50s INTERACTIVE MODALS)
// =========================================================================
function inboxTriageTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Rapid Desk Inbox Triage (40s Sprint)',
    shortLabel: 'Rapid Inbox Triage (40s)',
    stationKind: 'inbox_triage',
    modalTimerSec: 40,
    targetRoom: 'hr',
    targetProp: 'ats_terminal',
    instructionText:
      'Head to HR ATS Terminal (HR Wing) to triage 6 office documents into Approve, Archive, or Recycle in 40s!',
    badgeText: 'Inbox Triage (40s)',
    challengeTag,
    subjectName: 'HR Incoming Inbox',
    subjectRole: '6-Document Rapid Sorting Sprint',
    subjectSpriteId: 'npc_hr_female',
    seed,
    rewardDelta: {happiness: 0, budget: 5, trust: 4},
  };
}

function teamCelebrationTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'item_delivery',
    title: 'Team Celebration & Appreciation Setup',
    shortLabel: 'Team Celebration Setup (45s)',
    itemName: 'Celebration Cake & Snacks',
    itemIcon: 'celebration_box',
    pickupRoom: 'reception',
    pickupProp: 'reception_desk',
    pickupInstruction:
      'Walk to the Reception Counter (Reception & Lobby) to pick up the Celebration Cake & Snacks!',
    pickupBadge: 'Pick Up Cake Box',
    deliverRoom: 'hr',
    deliverProp: 'event_station',
    deliverInstruction:
      'Return to HR Wing → Event Setup Station to arrange the Team Appreciation Table in 45s!',
    deliverBadge: 'Setup Event (45s)',
    deliverToast: '+6% Happy',
    deliverStation: {
      stationKind: 'team_celebration',
      title: 'Team Celebration & Appreciation Setup (45s)',
      modalTimerSec: 45,
      seed,
      subjectName: 'Star Employee Appreciation',
      subjectRole: 'HR Wing Party Table Setup',
      subjectSpriteId: 'npc_casual_female',
    },
    challengeTag,
    rewardDelta: {happiness: 6, budget: 0, trust: 2},
  };
}

function smartSeatingTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  targetRoom: 'hr' | 'it' | 'sales' = 'hr',
  challengeTag?: string,
): PracticalTaskDef {
  const propMap: Record<'hr' | 'it' | 'sales', InteractivePropType> = {
    hr: 'ats_terminal',
    it: 'it_desk',
    sales: 'sales_desk',
  };
  const locLabel =
    targetRoom === 'hr'
      ? 'HR ATS Terminal (HR Wing)'
      : targetRoom === 'it'
        ? 'IT Pickup Desk (IT Floor)'
        : 'Sales Hub Desk (Sales Bay)';
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Smart Seating Floor-Plan Puzzle (50s)',
    shortLabel: 'Smart Seating Puzzle (50s)',
    stationKind: 'smart_seating',
    modalTimerSec: 50,
    targetRoom,
    targetProp: propMap[targetRoom],
    instructionText: `Open ${locLabel} to match all 4 employees to their preferred color-coded desks in 50s!`,
    badgeText: 'Seating Plan (50s)',
    challengeTag,
    subjectName: 'Floor-Plan Desk Optimizer',
    subjectRole: '4-Desk Workspace Matching',
    subjectSpriteId: 'npc_hr_male',
    seed,
    rewardDelta: {happiness: 5, budget: 5, trust: 2},
  };
}

function townhallTechPrepTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'All-Hands Townhall Tech Prep (45s)',
    shortLabel: 'Townhall Tech Prep (45s)',
    stationKind: 'townhall_prep',
    modalTimerSec: 45,
    targetRoom: 'boardroom',
    targetProp: 'boardroom_table',
    instructionText:
      'Go to Executive Boardroom Table to dial Mic Gain, Focus Projector & sequence Slides before launching Townhall (45s)!',
    badgeText: 'Townhall Deck (45s)',
    challengeTag,
    subjectName: 'Executive Townhall Deck',
    subjectRole: 'AV Controls & Slide Order',
    subjectSpriteId: 'executive_ceo',
    seed,
    rewardDelta: {happiness: 4, budget: 2, trust: 6},
  };
}

function expenseInspectorTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Expense Receipt Inspector (45s)',
    shortLabel: 'Expense Inspector (45s)',
    stationKind: 'expense_inspector',
    modalTimerSec: 45,
    targetRoom: 'finance',
    targetProp: 'finance_desk',
    instructionText:
      'Visit Finance Payroll Terminal (Finance Zone) to inspect 4 expense receipts in Credits & stamp Approve or Flag Error (45s)!',
    badgeText: 'Expense Audit (45s)',
    challengeTag,
    subjectName: 'Corporate Expense Audit',
    subjectRole: 'Policy Limit & Math Check (Credits)',
    subjectSpriteId: 'npc_hr_male',
    seed,
    rewardDelta: {happiness: 0, budget: 6, trust: 5},
  };
}

// =========================================================================
// 3 NEW TIMED HR LIFECYCLE ACTIVITY FACTORIES (PMS • L&D • EXIT OFFBOARDING)
// =========================================================================
function pmsReviewTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'PMS Performance Review & Action Desk (50s)',
    shortLabel: 'PMS Review Desk (50s)',
    stationKind: 'pms_review',
    modalTimerSec: 50,
    targetRoom: 'hr',
    targetProp: 'ats_terminal',
    instructionText:
      'Open HR ATS Terminal (HR Wing) to review 3 employee KPI scorecards & stamp Promote, PIP + Training, or Offboard in 50s!',
    badgeText: 'PMS Review (50s)',
    challengeTag,
    subjectName: 'Quarterly PMS Cycle',
    subjectRole: '3 Employee Performance Cards',
    subjectSpriteId: 'coworker_manager',
    seed,
    rewardDelta: {happiness: 5, budget: 0, trust: 6},
  };
}

function ldCourseAssignerTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  targetRoom: 'hr' | 'it' | 'finance' | 'sales' = 'hr',
  challengeTag?: string,
): PracticalTaskDef {
  const propMap: Record<'hr' | 'it' | 'finance' | 'sales', InteractivePropType> = {
    hr: 'ats_terminal',
    it: 'it_desk',
    finance: 'finance_desk',
    sales: 'sales_desk',
  };
  const locLabel =
    targetRoom === 'hr'
      ? 'HR ATS Terminal (HR Wing)'
      : targetRoom === 'it'
        ? 'IT Pickup Desk (IT Floor)'
        : targetRoom === 'finance'
          ? 'Finance Payroll Terminal (Finance Zone)'
          : 'Sales Hub Desk (Sales Bay)';
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'L&D Skill & Tech Course Assigner (45s)',
    shortLabel: 'L&D Course Assigner (45s)',
    stationKind: 'ld_course_assigner',
    modalTimerSec: 45,
    targetRoom,
    targetProp: propMap[targetRoom],
    instructionText: `Open ${locLabel} to match all 4 employees to their required L&D Skill & Tech Courses in 45s!`,
    badgeText: 'L&D Courses (45s)',
    challengeTag,
    subjectName: 'L&D Upskilling Matrix',
    subjectRole: '4-Employee Skill Course Matching',
    subjectSpriteId: 'npc_hr_female',
    seed,
    rewardDelta: {happiness: 5, budget: 5, trust: 4},
  };
}

function exitOffboardingTask(
  id: string,
  wave: 1 | 2,
  preferredDept: Exclude<DepartmentId, 'hr'>,
  exitReason: ExitReasonKey,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  const summaryByReason: Record<ExitReasonKey, string> = {
    resignation:
      'Submitted formal notice after accepting an external role with higher compensation. Handover notes are ready.',
    failed_pip:
      'Completed 60-day Performance Improvement Plan below the 50% KPI benchmark. Manager approved separation.',
    conduct_breach:
      'Internal HR Ethics Review confirmed a serious workplace conduct policy breach requiring immediate separation.',
  };
  const deptShort =
    preferredDept === 'it'
      ? 'IT'
      : preferredDept === 'finance'
        ? 'Finance'
        : 'Sales';
  return {
    id,
    wave,
    kind: 'exit_offboarding',
    title: `Employee Exit & Offboarding Clearance (${deptShort} • 50s)`,
    shortLabel: `Exit Offboarding (${deptShort} • 50s)`,
    preferredDept,
    exitReason,
    exitContextSummary: summaryByReason[exitReason],
    modalTimerSec: 50,
    seed,
    challengeTag,
    rewardDelta: {happiness: 0, budget: 5, trust: 5},
  };
}

// =========================================================================
// 3 NEW TACTILE TIMED HR ACTIVITIES (ENGAGEMENT HUB • REIMBURSEMENTS • SOP AUDIT)
// =========================================================================
function engagementHubTask(
  id: string,
  wave: 1 | 2,
  theme: EngagementThemeId,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  const configs: Record<
    EngagementThemeId,
    {
      title: string;
      shortLabel: string;
      itemName: string;
      itemIcon: 'celebration_box' | 'award_trophy';
      deliverRoom: 'hr' | 'boardroom';
      deliverProp: 'event_station' | 'boardroom_table';
      venueLabel: string;
      subjectRole: string;
    }
  > = {
    birthday: {
      title: 'Office Birthday Bash Setup (50s)',
      shortLabel: 'Office Birthday Bash (50s)',
      itemName: 'Birthday Party Supplies',
      itemIcon: 'celebration_box',
      deliverRoom: 'hr',
      deliverProp: 'event_station',
      venueLabel: 'HR Wing → Event Setup Station',
      subjectRole: 'HR Wing Birthday Celebration Hub',
    },
    festival: {
      title: 'Festival Celebration Party Setup (50s)',
      shortLabel: 'Festival Celebration (50s)',
      itemName: 'Festival Decor & Sweets Box',
      itemIcon: 'celebration_box',
      deliverRoom: 'hr',
      deliverProp: 'event_station',
      venueLabel: 'HR Wing → Event Setup Station',
      subjectRole: 'HR Wing Festival Celebration Hub',
    },
    award: {
      title: 'Team Superstar Award Ceremony (50s)',
      shortLabel: 'Team Superstar Award (50s)',
      itemName: 'Award Trophies & Stage Kit',
      itemIcon: 'award_trophy',
      deliverRoom: 'boardroom',
      deliverProp: 'boardroom_table',
      venueLabel: 'Executive Boardroom Stage',
      subjectRole: 'Employee of the Month Award Stage',
    },
    townhall: {
      title: 'Quarterly All-Hands Townhall Hub (50s)',
      shortLabel: 'Quarterly Townhall Hub (50s)',
      itemName: 'Townhall Stage Supplies',
      itemIcon: 'award_trophy',
      deliverRoom: 'boardroom',
      deliverProp: 'boardroom_table',
      venueLabel: 'Executive Boardroom Stage',
      subjectRole: 'Quarterly All-Hands Townhall Stage',
    },
  };
  const cfg = configs[theme];
  return {
    id,
    wave,
    kind: 'item_delivery',
    title: cfg.title,
    shortLabel: cfg.shortLabel,
    itemName: cfg.itemName,
    itemIcon: cfg.itemIcon,
    pickupRoom: 'reception',
    pickupProp: 'reception_desk',
    pickupInstruction: `Walk to Reception Counter (Reception & Lobby) to pick up the ${cfg.itemName}!`,
    pickupBadge: 'Pick Up Supplies',
    deliverRoom: cfg.deliverRoom,
    deliverProp: cfg.deliverProp,
    deliverInstruction: `Carry ${cfg.itemName} to ${cfg.venueLabel} & arrange all 4 zones in 50s!`,
    deliverBadge: 'Event Hub (50s)',
    deliverToast: '+8% Happy',
    deliverStation: {
      stationKind: 'engagement_hub',
      engagementTheme: theme,
      title: cfg.title,
      modalTimerSec: 50,
      seed,
      subjectName: cfg.shortLabel,
      subjectRole: cfg.subjectRole,
      subjectSpriteId: 'npc_casual_female',
    },
    challengeTag,
    rewardDelta: {happiness: 8, budget: 0, trust: 2},
  };
}

function reimbursementInspectorTask(
  id: string,
  wave: 1 | 2,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  return {
    id,
    wave,
    kind: 'station_task',
    title: 'Reimbursement Claim Inspector: Bill vs. No-Bill (45s)',
    shortLabel: 'Reimbursement Claims (45s)',
    stationKind: 'reimbursement_inspector',
    modalTimerSec: 45,
    targetRoom: 'finance',
    targetProp: 'finance_desk',
    instructionText:
      'Visit Finance Payroll Terminal (Finance Zone) to inspect 4 claim folders (Bill vs. No-Bill & Policy Limit in Credits) in 45s!',
    badgeText: 'Inspect Claims (45s)',
    challengeTag,
    subjectName: 'Finance Claim Review Desk',
    subjectRole: 'Bill Attachment & Credit Limit Audit',
    subjectSpriteId: 'npc_hr_male',
    seed,
    rewardDelta: {happiness: 0, budget: 6, trust: 5},
  };
}

function sopAuditTask(
  id: string,
  wave: 1 | 2,
  department: Exclude<DepartmentId, 'hr'>,
  seed: number,
  challengeTag?: string,
): PracticalTaskDef {
  const variant = seed % 2;
  if (department === 'it') {
    const criteria: [SopAuditCriterion, SopAuditCriterion, SopAuditCriterion] = [
      {
        id: `${id}_c1`,
        label: 'Server Door Locked',
        stationProp: 'server_bay',
        stationLabel: 'IT Server Bay',
        passesSop: variant === 1,
        findingText:
          variant === 1
            ? 'Server door biometric lock engaged & sealed ✓'
            : 'Server door propped ajar — Biometric Latch Open!',
      },
      {
        id: `${id}_c2`,
        label: 'Dual-Monitor Setup',
        stationProp: 'it_workstation_bay',
        stationLabel: 'IT Workstation Bay',
        passesSop: true,
        findingText:
          'All inspected engineering desks equipped with dual displays ✓',
      },
      {
        id: `${id}_c3`,
        label: 'Updated Access Logs',
        stationProp: 'it_desk',
        stationLabel: 'IT Pickup Desk',
        passesSop: variant === 0,
        findingText:
          variant === 0
            ? 'Badge entry & visitor access logs updated today ✓'
            : 'Access log sheet missing the past 5 days of entries!',
      },
    ];
    return {
      id,
      wave,
      kind: 'sop_audit',
      title: 'Department Policy & SOP Audit: IT & Engineering Floor (60s)',
      shortLabel: 'SOP Audit: IT Floor (60s)',
      department: 'it',
      departmentLabel: 'IT & Engineering Floor',
      durationSec: 60,
      criteria,
      seed,
      challengeTag,
      rewardDelta: {happiness: 0, budget: 4, trust: 8},
    };
  }

  if (department === 'finance') {
    const criteria: [SopAuditCriterion, SopAuditCriterion, SopAuditCriterion] = [
      {
        id: `${id}_c1`,
        label: 'Audit Files Sealed',
        stationProp: 'finance_audit',
        stationLabel: 'Finance Audit Files',
        passesSop: true,
        findingText:
          'Statutory ledger binders sealed with tamper-evident tags ✓',
      },
      {
        id: `${id}_c2`,
        label: 'Payroll Reconciled',
        stationProp: 'finance_desk',
        stationLabel: 'Finance Payroll Terminal',
        passesSop: variant === 0,
        findingText:
          variant === 0
            ? 'Monthly payroll ledger reconciled with zero variance ✓'
            : 'Unreconciled overtime variance flagged on terminal screen!',
      },
      {
        id: `${id}_c3`,
        label: 'Expense Receipts Filed',
        stationProp: 'finance_filing',
        stationLabel: 'Finance Filing Station',
        passesSop: variant === 1,
        findingText:
          variant === 1
            ? 'All Q4 claim vouchers indexed & archived cleanly ✓'
            : 'Loose unfiled expense vouchers stacked outside cabinet!',
      },
    ];
    return {
      id,
      wave,
      kind: 'sop_audit',
      title: 'Department Policy & SOP Audit: Finance & Payroll Zone (60s)',
      shortLabel: 'SOP Audit: Finance Zone (60s)',
      department: 'finance',
      departmentLabel: 'Finance & Payroll Zone',
      durationSec: 60,
      criteria,
      seed,
      challengeTag,
      rewardDelta: {happiness: 0, budget: 4, trust: 8},
    };
  }

  // Sales & Marketing Bay
  const criteria: [SopAuditCriterion, SopAuditCriterion, SopAuditCriterion] = [
    {
      id: `${id}_c1`,
      label: 'Q4 Target Board Updated',
      stationProp: 'sales_whiteboard',
      stationLabel: 'Q4 Target Whiteboard',
      passesSop: variant === 0,
      findingText:
        variant === 0
          ? 'Q4 regional pipeline metrics updated with today’s date ✓'
          : 'Whiteboard still displays outdated Q2 quota figures!',
    },
    {
      id: `${id}_c2`,
      label: 'Call Booths Clear',
      stationProp: 'call_booth',
      stationLabel: 'Sales Call Booth',
      passesSop: variant === 1,
      findingText:
        variant === 1
          ? 'Acoustic booths clutter-free & headsets sanitized ✓'
          : 'Client call scripts & boxes left unattended in booth!',
    },
    {
      id: `${id}_c3`,
      label: 'CRM Synced',
      stationProp: 'sales_desk',
      stationLabel: 'Sales Hub Desk',
      passesSop: true,
      findingText:
        'Enterprise CRM dashboard synced cleanly 2 minutes ago ✓',
    },
  ];
  return {
    id,
    wave,
    kind: 'sop_audit',
    title: 'Department Policy & SOP Audit: Sales & Marketing Bay (60s)',
    shortLabel: 'SOP Audit: Sales Bay (60s)',
    department: 'sales',
    departmentLabel: 'Sales & Marketing Bay',
    durationSec: 60,
    criteria,
    seed,
    challengeTag,
    rewardDelta: {happiness: 0, budget: 4, trust: 8},
  };
}

function managerHireWalkIn(dept: DepartmentId, seed: number): WalkInNpcSpec {
  if (dept === 'it') {
    return {
      name: 'Marcus Brooks',
      title: 'Engineering Manager',
      spriteId: 'coworker_manager',
      room: 'hr',
      speechLine: 'Urgent launch deadline! Seat an IT Engineer at a VACANT desk!',
      walkInFromDoor: true,
    };
  }
  if (dept === 'sales') {
    return {
      name: 'Claire Bennett',
      title: 'Sales Director',
      spriteId: 'npc_sales_female',
      room: 'hr',
      speechLine: 'Sales Bay needs a top hire in our open seat ASAP!',
      walkInFromDoor: true,
    };
  }
  return {
    name: 'Samuel Ortiz',
    title: 'Finance Controller',
    spriteId: 'npc_exec_male_alt',
    room: 'hr',
    speechLine: `Finance needs a new hire for VACANT desk #${(seed % 5) + 1}!`,
    walkInFromDoor: true,
  };
}

// =========================================================================
// SYSTEM A — UNIQUE, NON-REPETITIVE TASKS FOR EVERY SINGLE LEVEL (LV.1–LV.10)
// ZERO CONSECUTIVE DUPLICATES • ZERO QUIZZES • 100% HANDS-ON
// =========================================================================
export function getTasksForLevel(
  level: number,
  mode: CareerMode,
): PracticalTaskDef[] {
  const lv = Math.max(1, Math.min(10, Math.floor(level)));
  const isFast = mode === 'fast_track';
  const finalTask =
    lv < 10
      ? makeReplacementHandoverTask(lv, isFast ? 1 : 2)
      : makeChroPolicySealTask(
          10,
          isFast ? 1 : 2,
          true,
          'Final 100% Balanced CHRO Executive Policy Seal',
          'Final: CHRO Policy Seal',
          'lv10_seal',
        );

  // =========================================================================
  // LV.1 — HR INTERN (Engagement Hub: Birthday Bash + Reimbursements + IT SOP Audit)
  // =========================================================================
  if (lv === 1) {
    if (isFast) {
      return [
        lostBadgeTask('l1_f1_badge', 1, 2, {challengeTag: 'lv1_badge'}),
        kitPackTask('l1_f2_kit', 1, 3, {challengeTag: 'lv1_kit'}),
        engagementHubTask('l1_f3_birthday', 1, 'birthday', 11),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5 — zero consecutive duplicates)
      lostBadgeTask('l1_w1_1_badge', 1, 2, {challengeTag: 'lv1_badge'}),
      kitPackTask('l1_w1_2_kit', 1, 3, {challengeTag: 'lv1_kit'}),
      engagementHubTask('l1_w1_3_birthday', 1, 'birthday', 11),
      inboxTriageTask('l1_w1_4_triage', 1, 10),
      makeHiringTask('l1_w1_5_hire', 1, 0, 1),
      // Wave 2 (5)
      officeTourTask('l1_w2_1_tour', 2, 4),
      reimbursementInspectorTask('l1_w2_2_reimb', 2, 14),
      folderSortTask('l1_w2_3_folders', 2, 17),
      sopAuditTask('l1_w2_4_sop_it', 2, 'it', 18),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.2 — HR EXECUTIVE (Double Walk-In Juggle + Reimbursement Claims 45s + L&D)
  // =========================================================================
  if (lv === 2) {
    const juggle1 = scheduleClashTask('l2_juggle_1', 1, 21, {
      challengeTag: 'lv2_juggle',
      patienceSeconds: 65,
      walkIn: true,
    });
    const juggle2 = folderSortTask('l2_juggle_2', 1, 22, {
      challengeTag: 'lv2_juggle',
      patienceSeconds: 65,
      walkIn: true,
    });
    if (isFast) {
      return [
        juggle1,
        juggle2,
        reimbursementInspectorTask('l2_f3_reimb', 1, 23),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      juggle1,
      juggle2,
      reimbursementInspectorTask('l2_w1_3_reimb', 1, 23),
      makeHiringTask('l2_w1_4_hire', 1, 1, 2),
      ldCourseAssignerTask('l2_w1_5_ld_courses', 1, 24, 'hr'),
      // Wave 2 (5)
      smartSeatingTask('l2_w2_1_seating', 2, 26, 'hr'),
      makeHiringTask('l2_w2_2_hire', 2, 2, 2),
      callBoothRefTask('l2_w2_3_ref', 2, 25),
      lostBadgeTask('l2_w2_4_badge', 2, 28),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.3 — SENIOR EXECUTIVE (Payroll + PMS Review 50s + SOP Audit IT 60s + Exit 50s)
  // =========================================================================
  if (lv === 3) {
    const appraisalTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'Appraisal File Verification Check',
        shortLabel: 'Verify Appraisal Files',
        subtitle: 'HR Archive • Annual Performance Packet Verification',
        items: [
          'Verify manager KPI ratings match goal tracker',
          'Confirm peer feedback & self-review signatures',
          'Seal performance packet into employee dossier',
        ],
        stampLabel: 'APPRAISAL VERIFIED',
        targetRoom: 'hr',
        targetProp: 'cabinet',
        instructionText:
          'Go to HR Filing Cabinet (HR Wing) to verify & stamp the annual appraisal packets!',
        badgeText: 'Appraisal Files',
        subjectName: 'Q4 Appraisal Packets',
        subjectRole: 'Performance Calibration Check',
        subjectSpriteId: 'npc_hr_female',
        seed,
        rewardDelta: {happiness: 6, budget: 6, trust: 7},
      });

    if (isFast) {
      return [
        payrollReconcileTask('l3_f1_payroll', 1, 31, 3, 'lv3_payroll'),
        sopAuditTask('l3_f2_sop_it', 1, 'it', 32),
        exitOffboardingTask('l3_f3_exit', 1, 'finance', 'resignation', 33),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      payrollReconcileTask('l3_w1_1_payroll', 1, 31, 3, 'lv3_payroll'),
      pmsReviewTask('l3_w1_2_pms', 1, 32),
      sopAuditTask('l3_w1_3_sop_it', 1, 'it', 33),
      exitOffboardingTask('l3_w1_4_exit', 1, 'finance', 'resignation', 34),
      makeHiringTask('l3_w1_5_hire', 1, 2, 3),
      // Wave 2 (5)
      expenseInspectorTask('l3_w2_1_expense', 2, 35),
      leaveBalancerTask('l3_w2_2_leave', 2, 36),
      appraisalTask('l3_w2_3_appraisal', 2, 37),
      payrollReconcileTask('l3_w2_4_payroll', 2, 38, 3),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.4 — TEAM LEAD (Mediation + Engagement Hub: Festival Party 50s + Townhall)
  // =========================================================================
  if (lv === 4) {
    const internCoachingTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'On-Desk Intern Coaching Checklist',
        shortLabel: 'On-Desk Intern Coaching',
        subtitle: 'HR Wing Open Cubicle • Live 3-Step Workflow Verification',
        items: [
          'Review intern ATS candidate screening notes on-desk',
          'Verify Day-1 onboarding checklist accuracy together',
          'Sign off weekly mentorship coaching milestone',
        ],
        stampLabel: 'COACHING COMPLETE',
        targetRoom: 'hr',
        targetProp: 'ats_terminal',
        instructionText:
          'Walk to Junior Intern Samira Patel in HR Wing to complete her 3-step live coaching checklist!',
        badgeText: 'Coach Intern',
        walkInNpc: {
          name: seed % 2 === 0 ? 'Samira Patel' : 'Toby Lin',
          title: 'Junior HR Intern (Coaching)',
          spriteId: seed % 2 === 0 ? 'npc_hr_female' : 'npc_hr_male',
          room: 'hr',
          speechLine: 'Ready for my live on-desk workflow coaching check-in!',
        },
        challengeTag: wave === 1 ? 'lv4_esc' : undefined,
        subjectName: seed % 2 === 0 ? 'Samira Patel' : 'Toby Lin',
        subjectRole: 'HR Intern • Live Desk Coaching',
        subjectSpriteId: seed % 2 === 0 ? 'npc_hr_female' : 'npc_hr_male',
        seed,
        rewardDelta: {happiness: 8, budget: 5, trust: 7},
      });

    if (isFast) {
      return [
        mediationTask('l4_f1_med', 1, 41, 'lv4_esc'),
        makeHiringTask('l4_f2_hire', 1, 3, 4, {challengeTag: 'lv4_hire'}),
        engagementHubTask('l4_f3_festival', 1, 'festival', 42),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      mediationTask('l4_w1_1_med', 1, 41, 'lv4_esc'),
      engagementHubTask('l4_w1_2_festival', 1, 'festival', 43),
      townhallTechPrepTask('l4_w1_3_townhall', 1, 44),
      makeHiringTask('l4_w1_4_hire1', 1, 3, 4, {
        shortLabelOverride: 'Bulk Hire #1 (IT Exec)',
        challengeTag: 'lv4_hire',
      }),
      internCoachingTask('l4_w1_5_coach', 1, 42),
      // Wave 2 (5)
      makeHiringTask('l4_w2_1_hire2', 2, 4, 4, {
        shortLabelOverride: 'Bulk Hire #2 (Sales Exec)',
      }),
      floorComplianceWalkTask('l4_w2_2_walk', 2),
      pmsReviewTask('l4_w2_3_pms', 2, 46),
      scheduleClashTask('l4_w2_4_sched', 2, 48),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.5 — ASSISTANT MANAGER (Headcount Audit + PMS + Reimbursement Inspector 45s)
  // =========================================================================
  if (lv === 5) {
    const policyStampTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'HR Policy Document Stamping',
        shortLabel: 'Stamp Policy Documents',
        subtitle: 'HR Archive • Statutory Handbook & Hybrid Policy Seal',
        items: [
          'Verify remote-work & core-hours addendum language',
          'Cross-check expense reimbursement compliance clauses',
          'Apply official HR Assistant Manager policy seal',
        ],
        stampLabel: 'POLICY SEALED',
        targetRoom: 'hr',
        targetProp: 'cabinet',
        instructionText:
          'Visit HR Filing Cabinet (HR Wing) to verify & stamp the updated HR Policy Documents!',
        badgeText: 'Stamp Policies',
        subjectName: 'FY Employee Handbook',
        subjectRole: 'Policy Compliance Sign-Off',
        subjectSpriteId: 'npc_hr_female',
        seed,
        rewardDelta: {happiness: 5, budget: 7, trust: 8},
      });

    if (isFast) {
      return [
        headcountAuditTask('l5_f1_audit', 1),
        reimbursementInspectorTask('l5_f2_reimb', 1, 52),
        ldCourseAssignerTask('l5_f3_ld_courses', 1, 53, 'finance'),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      headcountAuditTask('l5_w1_1_audit', 1),
      pmsReviewTask('l5_w1_2_pms', 1, 52),
      reimbursementInspectorTask('l5_w1_3_reimb', 1, 53),
      makeHiringTask('l5_w1_4_backfill', 1, 5, 5, {
        shortLabelOverride: 'Urgent Backfill Hire (Finance)',
      }),
      ldCourseAssignerTask('l5_w1_5_ld_courses', 1, 55, 'it'),
      // Wave 2 (5 — zero consecutive hiring tasks before finalTask)
      smartSeatingTask('l5_w2_1_seating', 2, 56, 'it'),
      workshopSetupTask('l5_w2_2_workshop', 2),
      makeHiringTask('l5_w2_3_hire', 2, 0, 5, {
        shortLabelOverride: 'Urgent Backfill Hire (IT)',
      }),
      policyStampTask('l5_w2_4_policy', 2, 58),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.6 — MANAGER (2 IT Launch Hires + SOP Audit Finance 60s + Exit Offboarding)
  // =========================================================================
  if (lv === 6) {
    const promoPanelTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'Promotion Panel Readiness Review',
        shortLabel: 'Promotion Panel Review',
        subtitle: 'HR Interview Room • Calibration & Promotion Approval',
        items: [
          'Review 2-quarter impact scorecard & peer endorsements',
          'Confirm role-level competencies & salary band fit',
          'Approve & stamp official promotion panel packet',
        ],
        stampLabel: 'PROMOTION APPROVED',
        targetRoom: 'hr',
        targetProp: 'interview_room',
        instructionText:
          'Head to HR Interview Room to conduct the Promotion Panel readiness review & stamp approval!',
        badgeText: 'Promotion Panel',
        subjectName: seed % 2 === 0 ? 'Hannah Park' : 'Arjun Mehta',
        subjectRole: 'Senior Promotion Candidate',
        subjectSpriteId: seed % 2 === 0 ? 'npc_tech_female' : 'npc_hr_male',
        seed,
        rewardDelta: {happiness: 8, budget: 5, trust: 8},
      });

    if (isFast) {
      return [
        makeHiringTask('l6_f1_it1', 1, 0, 6, {
          walkInRequester: managerHireWalkIn('it', 61),
          shortLabelOverride: 'IT Launch Hire #1',
          challengeTag: 'lv6_it_hire',
        }),
        sopAuditTask('l6_f2_sop_fin', 1, 'finance', 62),
        makeHiringTask('l6_f3_it2', 1, 3, 6, {
          shortLabelOverride: 'IT Launch Hire #2',
          challengeTag: 'lv6_it_hire',
        }),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5 — both IT Launch Hires available in Wave 1 with non-duplicate spacing!)
      makeHiringTask('l6_w1_1_it1', 1, 0, 6, {
        walkInRequester: managerHireWalkIn('it', 61),
        shortLabelOverride: 'IT Launch Hire #1',
        challengeTag: 'lv6_it_hire',
      }),
      sopAuditTask('l6_w1_2_sop_fin', 1, 'finance', 62),
      makeHiringTask('l6_w1_3_it2', 1, 8, 6, {
        shortLabelOverride: 'IT Launch Hire #2',
        challengeTag: 'lv6_it_hire',
      }),
      grievanceInvestigationTask('l6_w1_4_grievance', 1),
      retentionTask('l6_w1_5_ret', 1, 65),
      // Wave 2 (5)
      teamCelebrationTask('l6_w2_1_celebration', 2, 66),
      exitOffboardingTask('l6_w2_2_exit', 2, 'sales', 'failed_pip', 67),
      promoPanelTask('l6_w2_3_promo', 2, 68),
      payrollReconcileTask('l6_w2_4_payroll', 2, 69, 3),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.7 — SENIOR MANAGER (POSH Audit + Engagement Hub: Team Superstar Award 50s)
  // =========================================================================
  if (lv === 7) {
    if (isFast) {
      return [
        poshAuditTask('l7_f1_posh', 1, 'lv7_posh'),
        makeHiringTask('l7_f2_leader', 1, 6, 7, {
          shortLabelOverride: 'Leadership Pipeline Hire',
        }),
        engagementHubTask('l7_f3_award', 1, 'award', 72),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      poshAuditTask('l7_w1_1_posh', 1, 'lv7_posh'),
      engagementHubTask('l7_w1_2_award', 1, 'award', 71),
      deptTransferTask('l7_w1_3_transfer', 1),
      pmsReviewTask('l7_w1_4_pms', 1, 73),
      makeHiringTask('l7_w1_5_leader1', 1, 6, 7, {
        shortLabelOverride: 'Leadership Hire (Security Arch)',
      }),
      // Wave 2 (5)
      makeHiringTask('l7_w2_1_leader2', 2, 5, 7, {
        walkInRequester: managerHireWalkIn('finance', 76),
        shortLabelOverride: 'Leadership Hire (FP&A Lead)',
      }),
      inboxTriageTask('l7_w2_2_triage', 2, 77),
      grievanceInvestigationTask('l7_w2_3_grievance', 2),
      compBandTask('l7_w2_4_comp', 2, 79),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.8 — AGM (Walkout Crisis + Reimbursement Inspector 45s + Exit Offboarding)
  // =========================================================================
  if (lv === 8) {
    const prMemoTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'Executive PR Memo Seal',
        shortLabel: 'Seal Executive PR Memo',
        subtitle: 'Executive Boardroom • Communications & Legal Sign-Off',
        items: [
          'Verify transparent employee-first messaging tone',
          'Confirm legal compliance & zero confidential leaks',
          'Apply AGM Executive Communications approval seal',
        ],
        stampLabel: 'PR MEMO SEALED',
        targetRoom: 'boardroom',
        targetProp: 'boardroom_table',
        instructionText:
          'Head to Executive Boardroom Table to verify & stamp the Executive PR Memo!',
        badgeText: 'PR Memo Seal',
        subjectName: 'Company-Wide Comms Memo',
        subjectRole: 'Executive Communications',
        subjectSpriteId: 'npc_exec_female',
        seed,
        rewardDelta: {happiness: 6, budget: 6, trust: 9},
      });

    if (isFast) {
      return [
        mediationTask('l8_f1_morale', 1, 81, 'lv8_morale_esc'),
        reimbursementInspectorTask('l8_f2_reimb', 1, 82),
        exitOffboardingTask('l8_f3_exit', 1, 'it', 'conduct_breach', 83),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      mediationTask('l8_w1_1_morale1', 1, 81, 'lv8_morale_esc'),
      reimbursementInspectorTask('l8_w1_2_reimb', 1, 82),
      retentionTask('l8_w1_3_morale2', 1, 83, {
        titleOverride: 'Multi-Dept Morale Rescue (Retention)',
        shortLabelOverride: 'Morale Rescue Package',
        challengeTag: 'lv8_morale_esc',
      }),
      ldCourseAssignerTask('l8_w1_4_ld_courses', 1, 84, 'sales'),
      makeHiringTask('l8_w1_5_headhunt', 1, 7, 8, {
        requireCabin: true,
        walkInRequester: managerHireWalkIn('sales', 84),
        titleOverride: 'Executive Headhunting (Seat in Glass Cabin)',
        shortLabelOverride: 'Headhunt Cabin Manager',
      }),
      // Wave 2 (5)
      compBandTask('l8_w2_1_comp', 2, 87),
      makeHiringTask('l8_w2_2_headhunt2', 2, 6, 8, {
        requireCabin: true,
        titleOverride: 'Executive Headhunting #2 (IT Glass Cabin)',
        shortLabelOverride: 'Headhunt IT Cabin Lead',
      }),
      exitOffboardingTask('l8_w2_3_exit', 2, 'it', 'conduct_breach', 88),
      prMemoTask('l8_w2_4_pr', 2, 89),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.9 — GENERAL MANAGER (Restructure + SOP Audit Sales Bay 60s + Townhall)
  // =========================================================================
  if (lv === 9) {
    const vpPrepTask = (id: string, wave: 1 | 2, seed: number) =>
      checklistStationTask(id, wave, {
        title: 'Boardroom VP Briefing Prep',
        shortLabel: 'Boardroom VP Prep',
        subtitle: 'Executive Boardroom • Quarterly Talent & Budget Deck',
        items: [
          'Compile live department headcount & hiring velocity metrics',
          'Validate retention & turnover risk heatmaps with Finance',
          'Lock quarterly Executive Boardroom briefing dossier',
        ],
        stampLabel: 'VP BRIEFING READY',
        targetRoom: 'boardroom',
        targetProp: 'boardroom_table',
        instructionText:
          'Visit Executive Boardroom Table to finalize & stamp the Boardroom VP Briefing Prep!',
        badgeText: 'VP Briefing Prep',
        subjectName: 'Victoria Sterling (VP)',
        subjectRole: 'Boardroom Strategy Prep',
        subjectSpriteId: 'npc_exec_female',
        seed,
        rewardDelta: {happiness: 6, budget: 7, trust: 9},
      });

    if (isFast) {
      return [
        deptRestructureTask('l9_f1_restruct', 1, 91),
        makeHiringTask('l9_f2_exec', 1, 6, 9, {
          requireCabin: true,
          shortLabelOverride: 'Exec Cabin Hire (IT)',
        }),
        sopAuditTask('l9_f3_sop_sales', 1, 'sales', 92),
        finalTask,
      ];
    }
    return [
      // Wave 1 (5)
      deptRestructureTask('l9_w1_1_restruct', 1, 91),
      sopAuditTask('l9_w1_2_sop_sales', 1, 'sales', 92),
      townhallTechPrepTask('l9_w1_3_townhall', 1, 93),
      makeHiringTask('l9_w1_4_exec1', 1, 6, 9, {
        requireCabin: true,
        shortLabelOverride: 'Exec Cabin Hire (IT)',
      }),
      makeChroPolicySealTask(
        9,
        1,
        false,
        'Annual Appraisal Budget Allocation (VP)',
        'VP Appraisal Budget',
      ),
      // Wave 2 (5)
      makeHiringTask('l9_w2_1_exec2', 2, 5, 9, {
        requireCabin: true,
        shortLabelOverride: 'Exec Cabin Hire (Finance)',
      }),
      retentionTask('l9_w2_2_ret', 2, 97, {room: 'boardroom'}),
      expenseInspectorTask('l9_w2_3_expense', 2, 95),
      vpPrepTask('l9_w2_4_vpprep', 2, 99),
      finalTask,
    ];
  }

  // =========================================================================
  // LV.10 — CHRO (VP Retention + Urgent Exec Hire + Engagement Hub: Townhall + Seal!)
  // =========================================================================
  const vpResignationTask = retentionTask('l10_vp_retention', 1, 101, {
    room: 'boardroom',
    titleOverride: 'Sudden VP Resignation Retention Crisis',
    shortLabelOverride: 'Retain Resigning VP!',
    starOverride: ['Victoria Sterling', 'VP of Corporate Strategy', 'npc_exec_female'],
    challengeTag: 'lv10_vp_ret',
  });

  const urgentExecHire = makeHiringTask('l10_urgent_exec', 1, 7, 10, {
    requireCabin: true,
    titleOverride: 'Urgent C-Suite Executive Hire (Glass Cabin)',
    shortLabelOverride: 'Urgent Executive Hire',
    challengeTag: 'lv10_exec_hire',
  });

  const townhallEngagementTask = engagementHubTask(
    'l10_townhall_hub',
    1,
    'townhall',
    104,
  );

  if (isFast) {
    return [
      vpResignationTask,
      urgentExecHire,
      townhallEngagementTask,
      finalTask,
    ];
  }
  return [
    // Wave 1 (5)
    vpResignationTask,
    urgentExecHire,
    townhallEngagementTask,
    policyRolloutTask('l10_w1_4_rollout', 1),
    deptRestructureTask('l10_w1_5_restruct', 1, 105),
    // Wave 2 (5)
    compBandTask('l10_w2_1_comp', 2, 106),
    exitOffboardingTask('l10_w2_2_exit', 2, 'sales', 'conduct_breach', 107),
    reimbursementInspectorTask('l10_w2_3_reimb', 2, 108),
    makeHiringTask('l10_w2_4_exec2', 2, 6, 10, {
      requireCabin: true,
      shortLabelOverride: 'Executive Hire #2 (IT Cabin)',
    }),
    finalTask,
  ];
}

// =========================================================================
// LIVE REGISTRY HYDRATION FOR WAVE TASKS (ZERO DUPLICATE ACTIVE CHARACTERS!)
// =========================================================================
function inferPreferredDeptForRoom(room: RoomId): RosterDept {
  return room;
}

function inferTierFromSprite(spriteId: NpcSpriteId): CharacterTier {
  return getCharacterSpecBySprite(spriteId).tier;
}

/**
 * Allocates strictly unique characters from the 20-character roster for every
 * unlocked task in the current wave so no two simultaneous walk-ins, candidates,
 * managers, or escorts ever share the same face, sprite, or name.
 */
export function hydrateTasksWithRegistry(
  tasks: PracticalTaskDef[],
  completedIds: string[],
  activeWave: 1 | 2,
  registry: CharacterRegistry,
): PracticalTaskDef[] {
  const completedSet = new Set(completedIds);

  return tasks.map((task) => {
    if (completedSet.has(task.id) || task.wave !== activeWave) {
      return task;
    }

    if (task.kind === 'hiring_pipeline') {
      let walkInRequester = task.walkInRequester;
      if (walkInRequester) {
        const reqAlloc = registry.allocateForSlot(`task:${task.id}:req`, {
          preferredDept: task.targetDept,
          preferredTier: 'manager',
          preferredCharacterId: getCharacterIdForSprite(walkInRequester.spriteId),
          preferredName: walkInRequester.name,
        });
        walkInRequester = {
          ...walkInRequester,
          name: reqAlloc.name,
          spriteId: reqAlloc.spriteId,
          characterId: reqAlloc.characterId,
        };
      }

      const hydratedCands = task.candidates.map((cand, idx) => {
        const prefTier: CharacterTier = task.requireCabin
          ? 'exec'
          : inferTierFromSprite(cand.spriteId);
        const alloc = registry.allocateForSlot(`task:${task.id}:cand:${idx}`, {
          preferredDept: task.targetDept,
          preferredTier: prefTier,
          preferredCharacterId: getCharacterIdForSprite(cand.spriteId),
          preferredName: cand.name,
        });
        return {
          ...cand,
          name: alloc.name,
          spriteId: alloc.spriteId,
          characterId: alloc.characterId,
        };
      }) as [CandidateProfile, CandidateProfile, CandidateProfile];

      return {
        ...task,
        walkInRequester,
        candidates: hydratedCands,
      };
    }

    if (task.kind === 'station_task') {
      let walkInNpc = task.walkInNpc;
      let subjectName = task.subjectName;
      let subjectSpriteId = task.subjectSpriteId;
      let subjectCharacterId = task.subjectCharacterId;
      let partnerName = task.partnerName;
      let partnerSpriteId = task.partnerSpriteId;
      let partnerCharacterId = task.partnerCharacterId;

      if (walkInNpc) {
        const subAlloc = registry.allocateForSlot(`task:${task.id}:subject`, {
          preferredDept: inferPreferredDeptForRoom(walkInNpc.room),
          preferredTier: inferTierFromSprite(walkInNpc.spriteId),
          preferredCharacterId: getCharacterIdForSprite(walkInNpc.spriteId),
          preferredName: walkInNpc.name,
        });
        const oldName = walkInNpc.name;
        walkInNpc = {
          ...walkInNpc,
          name: subAlloc.name,
          spriteId: subAlloc.spriteId,
          characterId: subAlloc.characterId,
        };
        if (subjectName === oldName) {
          subjectName = subAlloc.name;
        }
        subjectSpriteId = subAlloc.spriteId;
        subjectCharacterId = subAlloc.characterId;
      }

      if (partnerName && partnerSpriteId) {
        const partAlloc = registry.allocateForSlot(`task:${task.id}:partner`, {
          preferredDept: inferPreferredDeptForRoom(task.targetRoom),
          preferredTier: inferTierFromSprite(partnerSpriteId),
          preferredCharacterId: getCharacterIdForSprite(partnerSpriteId),
          preferredName: partnerName,
        });
        partnerName = partAlloc.name;
        partnerSpriteId = partAlloc.spriteId;
        partnerCharacterId = partAlloc.characterId;
      }

      return {
        ...task,
        walkInNpc,
        subjectName,
        subjectSpriteId,
        subjectCharacterId,
        partnerName,
        partnerSpriteId,
        partnerCharacterId,
      };
    }

    if (task.kind === 'office_tour') {
      const tourAlloc = registry.allocateForSlot(`task:${task.id}:tour`, {
        preferredDept: 'reception',
        preferredTier: 'staff',
        preferredCharacterId: getCharacterIdForSprite(task.spriteId),
        preferredName: task.npcName,
      });
      const oldName = task.npcName;
      return {
        ...task,
        npcName: tourAlloc.name,
        spriteId: tourAlloc.spriteId,
        characterId: tourAlloc.characterId,
        meetText: task.meetText.split(oldName).join(tourAlloc.name),
        checkpoints: task.checkpoints.map((cp) => ({
          ...cp,
          stepText: cp.stepText.split(oldName).join(tourAlloc.name),
          completeToast: cp.completeToast.split(oldName).join(tourAlloc.name),
        })),
      };
    }

    if (task.kind === 'dept_transfer') {
      const trAlloc = registry.allocateForSlot(`task:${task.id}:transfer`, {
        preferredDept: task.fromRoom,
        preferredTier: 'staff',
        preferredCharacterId: getCharacterIdForSprite(task.spriteId),
        preferredName: task.npcName,
      });
      const oldName = task.npcName;
      return {
        ...task,
        npcName: trAlloc.name,
        spriteId: trAlloc.spriteId,
        characterId: trAlloc.characterId,
        meetText: task.meetText.split(oldName).join(trAlloc.name),
        seatText: task.seatText.split(oldName).join(trAlloc.name),
      };
    }

    if (task.kind === 'multi_room_visit') {
      const witnessAllocs: Array<{
        oldName: string;
        name: string;
        spriteId: NpcSpriteId;
        characterId: CharacterId;
      }> = [];

      const checkpoints = task.checkpoints.map((cp, idx) => {
        if (!cp.npc) return cp;
        const wAlloc = registry.allocateForSlot(`task:${task.id}:cp:${idx}`, {
          preferredDept: inferPreferredDeptForRoom(cp.room),
          preferredTier: inferTierFromSprite(cp.npc.spriteId),
          preferredCharacterId: getCharacterIdForSprite(cp.npc.spriteId),
          preferredName: cp.npc.name,
        });
        const oldName = cp.npc.name;
        witnessAllocs.push({
          oldName,
          name: wAlloc.name,
          spriteId: wAlloc.spriteId,
          characterId: wAlloc.characterId,
        });
        return {
          ...cp,
          npc: {
            ...cp.npc,
            name: wAlloc.name,
            spriteId: wAlloc.spriteId,
            characterId: wAlloc.characterId,
          },
          stepText: cp.stepText.split(oldName).join(wAlloc.name),
          completeToast: cp.completeToast.split(oldName).join(wAlloc.name),
        };
      });

      let finalStation = task.finalStation;
      if (finalStation && witnessAllocs.length >= 2) {
        finalStation = {
          ...finalStation,
          subjectName: `${witnessAllocs[0].name} (${checkpoints[0]?.room.toUpperCase() ?? 'IT'})`,
          subjectSpriteId: witnessAllocs[0].spriteId,
          subjectCharacterId: witnessAllocs[0].characterId,
          partnerName: `${witnessAllocs[1].name} (${checkpoints[1]?.room.toUpperCase() ?? 'SALES'})`,
          partnerSpriteId: witnessAllocs[1].spriteId,
          partnerCharacterId: witnessAllocs[1].characterId,
        };
      }

      return {
        ...task,
        checkpoints,
        finalStation,
      };
    }

    if (task.kind === 'item_delivery' && task.pickupNpc) {
      const pAlloc = registry.allocateForSlot(`task:${task.id}:pickup`, {
        preferredDept: inferPreferredDeptForRoom(task.pickupRoom),
        preferredTier: inferTierFromSprite(task.pickupNpc.spriteId),
        preferredCharacterId: getCharacterIdForSprite(task.pickupNpc.spriteId),
        preferredName: task.pickupNpc.name,
      });
      const oldName = task.pickupNpc.name;
      return {
        ...task,
        pickupNpc: {
          ...task.pickupNpc,
          name: pAlloc.name,
          spriteId: pAlloc.spriteId,
          characterId: pAlloc.characterId,
        },
        pickupInstruction: task.pickupInstruction.split(oldName).join(pAlloc.name),
      };
    }

    return task;
  });
}
