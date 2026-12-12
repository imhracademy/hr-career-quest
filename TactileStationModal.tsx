// tslint:disable
/* eslint-disable */
import {RotateCw, Shield, Sparkles, X} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import CharacterPortrait from './CharacterPortrait';
import {AllocatedCharacter, CharacterId} from './characterRoster';
import {THEME} from './constants';
import {
  CandidateProfile,
  DifficultyMode,
  EngagementThemeId,
  ExitReasonKey,
  getHardModePopupTimerSec,
  ItBadgeSubMode,
  KpiDelta,
  NpcSpriteId,
  TactileStationKind,
} from './hrContent';
import {
  HardModeMistakeBadge,
  HardModeTimeoutBanner,
  PopupTimerPill,
} from './PopupTimerHeader';
import {gameAudio, MenuOverlay} from './utils/helper';

export interface TactileStationPayload {
  taskId: string;
  kind: TactileStationKind;
  title: string;
  seed: number;
  modalTimerSec?: number;
  engagementTheme?: EngagementThemeId;
  itSubMode?: ItBadgeSubMode;
  mismatchCount?: number;
  checklistItems?: [string, string, string];
  stampLabel?: string;
  stationSubtitle?: string;
  criteriaLabel?: string;
  roleTitle?: string;
  candidates?: [CandidateProfile, CandidateProfile, CandidateProfile];
  subjectName: string;
  subjectRole: string;
  subjectSpriteId: NpcSpriteId;
  subjectCharacterId?: CharacterId;
  partnerName?: string;
  partnerSpriteId?: NpcSpriteId;
  partnerCharacterId?: CharacterId;
  /** Strictly unique registry-allocated employee cards for multi-employee modals (PMS, L&D, Smart Seating) */
  modalCast?: AllocatedCharacter[];
  departmentLabel?: string;
  exitReason?: ExitReasonKey;
  exitContextSummary?: string;
  exitDeskId?: string;
  exitStep?: 1 | 2 | 3;
}

export interface TactileStationResult {
  accuracyScore: number; // 0..1
  shortlistedCandidate?: CandidateProfile;
  bonusDelta?: KpiDelta;
  celebrationConfetti?: boolean;
  customFloatingText?: string;
  bannerToast?: string;
  /** True in Hard Mode if player made any wrong move or timed out inside this popup modal */
  miniGameMistake?: boolean;
}

export interface TactileStationModalProps {
  payload: TactileStationPayload;
  difficultyMode?: DifficultyMode;
  overduePenaltyHint?: string;
  isPendingOverdue?: boolean;
  /** Hard Mode: persisted mistake/timeout 0-reward lock so closing & reopening cannot reset it */
  initialMistakeLocked?: boolean;
  externalTimeLeft?: number;
  externalMaxTime?: number;
  externalTimedOut?: boolean;
  onTimerExpired?: (taskId: string) => void;
  onMistakeMade?: () => void;
  onHardModePopupTimeout?: () => void;
  onCriticalMistake?: (
    metric: 'happiness' | 'budget' | 'trust',
    reason: string,
  ) => void;
  onRetryExternalTimer?: () => void;
  onClose: () => void;
  onComplete: (result: TactileStationResult) => void;
}

function SpriteAvatar({
  spriteId,
  characterId,
  size = 52,
  offsetX = 0,
  className = '',
}: {
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  size?: number;
  offsetX?: number;
  className?: string;
}) {
  return (
    <CharacterPortrait
      spriteId={spriteId}
      characterId={characterId}
      size={size}
      offsetX={offsetX}
      className={className}
    />
  );
}

interface PayrollRow {
  id: string;
  name: string;
  role: string;
  regHrs: number;
  otHrs: number;
  hourlyRate: number;
  timesheetTotal: number;
  payrollPayout: number;
  isMismatch: boolean;
}

function buildPayrollRows(seed: number, mismatchCount = 3): PayrollRow[] {
  const templates = [
    {name: 'Hannah Park', role: 'Frontend Eng', reg: 40, ot: 6, rate: 50},
    {name: 'Devon Cole', role: 'SRE Engineer', reg: 40, ot: 8, rate: 50},
    {name: 'Chloe Lin', role: 'Account Exec', reg: 40, ot: 4, rate: 45},
    {name: 'Rina Kapoor', role: 'Tax Analyst', reg: 40, ot: 6, rate: 40},
    {name: 'Leo Vance', role: 'Systems Admin', reg: 40, ot: 10, rate: 40},
  ];
  const count = Math.max(1, Math.min(templates.length - 1, mismatchCount));
  const mismatchIndices = new Set<number>();
  for (let i = 0; i < count; i++) {
    mismatchIndices.add((seed + i * 2) % templates.length);
  }
  while (mismatchIndices.size < count) {
    mismatchIndices.add((mismatchIndices.size + seed) % templates.length);
  }
  return templates.map((t, idx) => {
    const regPay = t.reg * t.rate;
    const otPay = Math.round(t.ot * t.rate * 1.5);
    const exactTotal = regPay + otPay;
    const isMismatch = mismatchIndices.has(idx);
    return {
      id: `pr_${idx}`,
      name: t.name,
      role: t.role,
      regHrs: t.reg,
      otHrs: t.ot,
      hourlyRate: t.rate,
      timesheetTotal: exactTotal,
      payrollPayout: isMismatch ? regPay : exactTotal,
      isMismatch,
    };
  });
}

// =========================================================================
// FOLDER SORTING DATA (LV.1 HR ARCHIVE)
// =========================================================================
type FolderBinId = 'A-H' | 'I-P' | 'Q-Z';

interface FolderItem {
  id: string;
  surname: string;
  dept: string;
  correctBin: FolderBinId;
}

function getBinForSurname(surname: string): FolderBinId {
  const ch = surname.trim().toUpperCase().charCodeAt(0);
  if (ch <= 72) return 'A-H'; // A-H
  if (ch <= 80) return 'I-P'; // I-P
  return 'Q-Z'; // Q-Z
}

function buildFolders(seed: number): FolderItem[] {
  const sets: Array<Array<{surname: string; dept: string}>> = [
    [
      {surname: 'Anderson', dept: 'IT Floor'},
      {surname: 'Chauhan', dept: 'Finance'},
      {surname: 'Kim', dept: 'Sales Bay'},
      {surname: 'Martinez', dept: 'HR Wing'},
      {surname: 'Patel', dept: 'IT Floor'},
      {surname: 'Zimmerman', dept: 'Finance'},
    ],
    [
      {surname: 'Bennett', dept: 'HR Wing'},
      {surname: 'Gomez', dept: 'Sales Bay'},
      {surname: 'Iyer', dept: 'Finance'},
      {surname: 'Nair', dept: 'HR Wing'},
      {surname: 'Sato', dept: 'IT Floor'},
      {surname: 'Vance', dept: 'Executive'},
    ],
  ];
  const chosen = sets[seed % sets.length];
  // Deterministically interleave so player actually sorts!
  const order = [3, 0, 5, 2, 1, 4];
  return order.map((idx, i) => {
    const f = chosen[idx];
    return {
      id: `fld_${i}_${f.surname}`,
      surname: f.surname,
      dept: f.dept,
      correctBin: getBinForSurname(f.surname),
    };
  });
}

// =========================================================================
// SCHEDULE CLASH FIXER DATA (LV.2 INTERVIEW CALENDAR)
// 3 Time Slots (cols: 0=10:00, 1=11:30, 2=14:00) x 2 Rooms (rows: 0=Room A, 1=Room B)
// Clash Rule: Same interviewer cannot be in BOTH Room A and Room B at the same time slot!
// =========================================================================
interface ScheduleSlot {
  id: string;
  candidate: string;
  interviewer: string;
  color: string;
}

const SCHEDULE_TIMES = ['10:00 AM', '11:30 AM', '2:00 PM'] as const;
const SCHEDULE_ROOMS = ['Room A (Glass)', 'Room B (Board)'] as const;

function buildInitialSchedule(seed: number): ScheduleSlot[] {
  // 6 slots indexed 0..5: [R0T0, R0T1, R0T2, R1T0, R1T1, R1T2]
  // Initial clashes:
  // Col 0 (10:00): Victor Chen in BOTH Room A (idx 0) and Room B (idx 3) -> CLASH!
  // Col 2 (2:00):  Elena Vance in BOTH Room A (idx 2) and Room B (idx 5) -> CLASH!
  // Swapping e.g. idx 3 with idx 1 (Priya) or idx 5 with idx 4 (Arjun) resolves cleanly!
  const setA: ScheduleSlot[] = [
    {id: 's0', candidate: 'Aria Chen', interviewer: 'Victor Chen', color: '#0ea5e9'},
    {id: 's1', candidate: 'Rishi Verma', interviewer: 'Priya Nair', color: '#10b981'},
    {id: 's2', candidate: 'Sienna Cruz', interviewer: 'Elena Vance', color: '#f97316'},
    {id: 's3', candidate: 'Kieran Okafor', interviewer: 'Victor Chen', color: '#0ea5e9'},
    {id: 's4', candidate: 'Clara Hoffman', interviewer: 'Arjun Mehta', color: '#a855f7'},
    {id: 's5', candidate: 'Nadia Al-Jamil', interviewer: 'Elena Vance', color: '#f97316'},
  ];
  if (seed % 2 === 1) {
    // Rotate clash columns to Col 0 and Col 1
    return [setA[0], setA[2], setA[1], setA[3], setA[5], setA[4]];
  }
  return setA;
}

function getScheduleClashes(slots: ScheduleSlot[]): boolean[] {
  const clashes = new Array(6).fill(false);
  for (let col = 0; col < 3; col++) {
    const top = slots[col];
    const bot = slots[col + 3];
    if (top && bot && top.interviewer === bot.interviewer) {
      clashes[col] = true;
      clashes[col + 3] = true;
    }
  }
  return clashes;
}

// =========================================================================
// LEAVE CALENDAR BALANCER DATA (LV.3 WEEKLY COVERAGE)
// =========================================================================
const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

interface LeaveRequest {
  id: string;
  employee: string;
  role: string;
  days: number[]; // indices 0..4
  reason: string;
}

function buildLeaveRequests(seed: number): LeaveRequest[] {
  if (seed % 2 === 0) {
    return [
      {id: 'lr1', employee: 'Hannah Park', role: 'Frontend Eng', days: [0, 1], reason: 'Family Trip'},
      {id: 'lr2', employee: 'Devon Cole', role: 'SRE Engineer', days: [0, 1], reason: 'Dental + Errands'},
      {id: 'lr3', employee: 'Maya Lin', role: 'QA Eng', days: [2, 3], reason: 'Conference'},
      {id: 'lr4', employee: 'Kenji Sato', role: 'DB Engineer', days: [3, 4], reason: 'Long Weekend'},
      {id: 'lr5', employee: 'Leo Vance', role: 'Sys Admin', days: [0, 4], reason: 'Home Repair'},
    ];
  }
  return [
    {id: 'lr1', employee: 'Arjun Mehta', role: 'Payroll Analyst', days: [1, 2], reason: 'Wedding'},
    {id: 'lr2', employee: 'Rina Kapoor', role: 'Tax Specialist', days: [1, 2], reason: 'Personal Day'},
    {id: 'lr3', employee: 'Derek Lin', role: 'Payroll Spec', days: [0, 4], reason: 'Medical'},
    {id: 'lr4', employee: 'Fiona Walsh', role: 'Auditor', days: [3, 4], reason: 'Family Visit'},
    {id: 'lr5', employee: 'Owen Clark', role: 'Procurement', days: [1, 3], reason: 'Study Leave'},
  ];
}

// =========================================================================
// 14. RAPID DESK INBOX TRIAGE DATA (40s SPRINT — 6 DOCUMENTS)
// =========================================================================
type TriageBin = 'approve' | 'archive' | 'recycle';

interface InboxDocumentItem {
  id: string;
  title: string;
  badge: string;
  detail: string;
  icon: string;
  correctBin: TriageBin;
  ruleHint: string;
}

function buildInboxDocs(seed: number): InboxDocumentItem[] {
  const setA: InboxDocumentItem[] = [
    {
      id: 'doc_1',
      title: 'Signed Offer Letter',
      badge: 'VALID SIGNED FORM',
      detail: 'Countersigned by VP & Candidate — Ready to process',
      icon: '✍️',
      correctBin: 'approve',
      ruleHint: 'Valid signed offers go into Approve Tray.',
    },
    {
      id: 'doc_2',
      title: 'Expired Flyer',
      badge: 'EXPIRED PROMO',
      detail: 'Last quarter cafeteria coupon — Outdated notice',
      icon: '📰',
      correctBin: 'recycle',
      ruleHint: 'Expired flyers go straight to Recycle Bin.',
    },
    {
      id: 'doc_3',
      title: 'Top Candidate Resume',
      badge: 'TALENT RECORD',
      detail: 'Strong portfolio — Save for future team openings',
      icon: '📄',
      correctBin: 'archive',
      ruleHint: 'Resumes & records go into Archive Folder.',
    },
    {
      id: 'doc_4',
      title: 'Valid Leave Form',
      badge: 'SIGNED REQUEST',
      detail: 'Manager signed & shift coverage verified',
      icon: '📅',
      correctBin: 'approve',
      ruleHint: 'Valid signed leave forms go into Approve Tray.',
    },
    {
      id: 'doc_5',
      title: 'Missing Signature Contract',
      badge: 'UNSIGNED INVALID DRAFT',
      detail: 'Signature line left blank — Incomplete draft copy',
      icon: '⚠️',
      correctBin: 'recycle',
      ruleHint: 'Unsigned invalid drafts go into Recycle Bin.',
    },
    {
      id: 'doc_6',
      title: 'Duplicate Memo',
      badge: 'DUPLICATE COPY',
      detail: 'Exact extra photocopy of yesterday’s memo',
      icon: '📑',
      correctBin: 'recycle',
      ruleHint: 'Duplicate memos go into Recycle Bin.',
    },
  ];
  const setB: InboxDocumentItem[] = [
    {
      id: 'doc_b1',
      title: 'Signed Promotion Letter',
      badge: 'VALID SIGNED FORM',
      detail: 'Authorized by HR Director — Ready for payroll sync',
      icon: '✍️',
      correctBin: 'approve',
      ruleHint: 'Valid signed letters go into Approve Tray.',
    },
    {
      id: 'doc_b2',
      title: 'Completed Audit Log',
      badge: 'COMPLETED LOG',
      detail: 'Q3 compliance verification record — Retain on file',
      icon: '📊',
      correctBin: 'archive',
      ruleHint: 'Completed logs & records go into Archive Folder.',
    },
    {
      id: 'doc_b3',
      title: 'Outdated Event Flyer',
      badge: 'EXPIRED PROMO',
      detail: 'Old summer picnic announcement — No longer active',
      icon: '📰',
      correctBin: 'recycle',
      ruleHint: 'Expired flyers go into Recycle Bin.',
    },
    {
      id: 'doc_b4',
      title: 'Approved Leave Form',
      badge: 'SIGNED REQUEST',
      detail: 'Team Lead signed & team coverage confirmed',
      icon: '📅',
      correctBin: 'approve',
      ruleHint: 'Valid signed leave forms go into Approve Tray.',
    },
    {
      id: 'doc_b5',
      title: 'Star Candidate Resume',
      badge: 'TALENT RECORD',
      detail: 'Senior Engineer CV — File in talent pool archive',
      icon: '📄',
      correctBin: 'archive',
      ruleHint: 'Candidate resumes go into Archive Folder.',
    },
    {
      id: 'doc_b6',
      title: 'Unsigned Draft Contract',
      badge: 'UNSIGNED INVALID DRAFT',
      detail: 'Missing required signatures — Invalid draft copy',
      icon: '⚠️',
      correctBin: 'recycle',
      ruleHint: 'Unsigned invalid drafts go into Recycle Bin.',
    },
  ];
  return seed % 2 === 0 ? setA : setB;
}

// =========================================================================
// 15. TEAM CELEBRATION & APPRECIATION SETUP DATA (45s — ORDERED 4 ITEMS)
// =========================================================================
interface CelebrationItem {
  id: 'tablecloth' | 'cake' | 'beverages' | 'trophy';
  order: number;
  label: string;
  emoji: string;
  slotHint: string;
}

const CELEBRATION_SEQUENCE: CelebrationItem[] = [
  {
    id: 'tablecloth',
    order: 1,
    label: 'Tablecloth',
    emoji: '🧣',
    slotHint: 'Drape the festive tablecloth across the party table first',
  },
  {
    id: 'cake',
    order: 2,
    label: 'Cake',
    emoji: '🎂',
    slotHint: 'Place the Appreciation Cake right in the centerpiece slot',
  },
  {
    id: 'beverages',
    order: 3,
    label: 'Beverages',
    emoji: '🥤',
    slotHint: 'Arrange the chilled Celebration Beverages beside the cake',
  },
  {
    id: 'trophy',
    order: 4,
    label: 'Star Employee Trophy',
    emoji: '🏆',
    slotHint: 'Crown the table with the Star Employee Trophy last!',
  },
];

function buildShuffledCelebrationTray(seed: number): CelebrationItem[] {
  const orders = [
    [2, 0, 3, 1],
    [1, 3, 0, 2],
    [3, 1, 2, 0],
  ];
  const pick = orders[seed % orders.length];
  return pick.map((i) => CELEBRATION_SEQUENCE[i]);
}

// =========================================================================
// 16. SMART SEATING FLOOR-PLAN PUZZLE DATA (50s — 4 COLOR-CODED DESKS)
// =========================================================================
type SmartDeskZoneId = 'quiet_window' | 'team_lead' | 'dual_monitor' | 'collab_hub';

interface SmartDeskSpec {
  id: SmartDeskZoneId;
  label: string;
  zoneTag: string;
  icon: string;
  bgClass: string;
  borderClass: string;
  badgeClass: string;
}

const SMART_DESKS: SmartDeskSpec[] = [
  {
    id: 'quiet_window',
    label: 'Quiet Window Seat',
    zoneTag: 'Cyan Focus Zone',
    icon: '🪟',
    bgClass: 'bg-sky-50',
    borderClass: 'border-sky-400',
    badgeClass: 'bg-sky-600 text-white',
  },
  {
    id: 'team_lead',
    label: 'Team Lead Pod',
    zoneTag: 'Indigo Mentor Zone',
    icon: '🧭',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-400',
    badgeClass: 'bg-indigo-600 text-white',
  },
  {
    id: 'dual_monitor',
    label: 'Dual-Monitor IT Desk',
    zoneTag: 'Emerald Tech Zone',
    icon: '🖥️',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-400',
    badgeClass: 'bg-emerald-600 text-white',
  },
  {
    id: 'collab_hub',
    label: 'Collaborative Hub',
    zoneTag: 'Amber Teamwork Zone',
    icon: '🤝',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-400',
    badgeClass: 'bg-amber-500 text-slate-950',
  },
];

interface SeatingEmployeeCard {
  id: string;
  name: string;
  role: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  prefTag: string;
  preferredDesk: SmartDeskZoneId;
}

function buildSeatingEmployees(
  seed: number,
  modalCast?: AllocatedCharacter[],
): SeatingEmployeeCard[] {
  const sets: SeatingEmployeeCard[][] = [
    [
      {
        id: 'emp_a',
        name: 'Dev Patel',
        role: 'Backend Dev',
        spriteId: 'npc_tech_male_alt',
        prefTag: 'Needs Dual Monitors',
        preferredDesk: 'dual_monitor',
      },
      {
        id: 'emp_b',
        name: 'Chloe Lin',
        role: 'Junior Analyst',
        spriteId: 'npc_hr_female_alt',
        prefTag: 'Pair with Team Lead',
        preferredDesk: 'team_lead',
      },
      {
        id: 'emp_c',
        name: 'Claire Bennett',
        role: 'Growth Strategist',
        spriteId: 'npc_sales_female',
        prefTag: 'Team Collaborator',
        preferredDesk: 'collab_hub',
      },
      {
        id: 'emp_d',
        name: 'Kenji Sato',
        role: 'Policy Writer',
        spriteId: 'npc_finance_male',
        prefTag: 'Needs Quiet Window',
        preferredDesk: 'quiet_window',
      },
    ],
    [
      {
        id: 'emp_e',
        name: 'Layla Hassan',
        role: 'UI Architect',
        spriteId: 'npc_tech_female_alt',
        prefTag: 'Needs Dual Monitors',
        preferredDesk: 'dual_monitor',
      },
      {
        id: 'emp_f',
        name: 'Elena Cruz',
        role: 'Account Exec',
        spriteId: 'npc_sales_elena',
        prefTag: 'Team Collaborator',
        preferredDesk: 'collab_hub',
      },
      {
        id: 'emp_g',
        name: 'Daniel Cho',
        role: 'Data Researcher',
        spriteId: 'coworker_analyst',
        prefTag: 'Needs Quiet Window',
        preferredDesk: 'quiet_window',
      },
      {
        id: 'emp_h',
        name: 'Amara Okafor',
        role: 'Associate PM',
        spriteId: 'npc_finance_female',
        prefTag: 'Pair with Team Lead',
        preferredDesk: 'team_lead',
      },
    ],
  ];
  const base = sets[seed % sets.length];
  if (!modalCast || modalCast.length < base.length) return base;
  return base.map((item, idx) => {
    const c = modalCast[idx];
    return c
      ? {...item, name: c.name, spriteId: c.spriteId, characterId: c.characterId}
      : item;
  });
}

// =========================================================================
// 17. ALL-HANDS TOWNHALL TECH PREP DATA (45s — 3 SHUFFLED SLIDES)
// =========================================================================
interface TownhallSlide {
  id: 'welcome' | 'q4_growth' | 'team_awards';
  label: string;
  subtitle: string;
  icon: string;
}

const TOWNHALL_EXPECTED_ORDER: Array<TownhallSlide['id']> = [
  'welcome',
  'q4_growth',
  'team_awards',
];

function buildShuffledSlides(seed: number): TownhallSlide[] {
  const all: TownhallSlide[] = [
    {
      id: 'welcome',
      label: 'Welcome',
      subtitle: 'Opening Keynote & Agenda',
      icon: '👋',
    },
    {
      id: 'q4_growth',
      label: 'Q4 Growth',
      subtitle: 'Company Milestones & Metrics',
      icon: '📈',
    },
    {
      id: 'team_awards',
      label: 'Team Awards',
      subtitle: 'Star Performer Spotlights',
      icon: '🏆',
    },
  ];
  const orders = [
    [1, 2, 0],
    [2, 0, 1],
  ];
  return orders[seed % orders.length].map((idx) => all[idx]);
}

// =========================================================================
// 18. EXPENSE RECEIPT INSPECTOR DATA (45s — STRICT FICTIONAL CREDITS UNITS)
// =========================================================================
interface ExpenseReceiptItem {
  id: string;
  category: string;
  icon: string;
  employee: string;
  lines: Array<{label: string; credits: number}>;
  printedTotal: number;
  policyLimit: number;
  isValid: boolean;
  issueHint: string;
}

function buildExpenseReceipts(seed: number): ExpenseReceiptItem[] {
  if (seed % 2 === 0) {
    return [
      {
        id: 'exp_1',
        category: 'Cab Ride',
        icon: '🚕',
        employee: 'Hannah Park',
        lines: [
          {label: 'Airport Transfer', credits: 420},
          {label: 'Tolls & Waiting', credits: 180},
        ],
        printedTotal: 600,
        policyLimit: 800,
        isValid: true,
        issueHint: '420 + 180 = 600 Credits, safely within 800 Credits limit!',
      },
      {
        id: 'exp_2',
        category: 'WFH Monitor',
        icon: '🖥️',
        employee: 'Devon Cole',
        lines: [
          {label: '27" Display Panel', credits: 1400},
          {label: 'Adjustable Arm', credits: 450},
        ],
        printedTotal: 1850,
        policyLimit: 1500,
        isValid: false,
        issueHint: 'Total 1,850 Credits exceeds Policy Limit (1,500 Credits)!',
      },
      {
        id: 'exp_3',
        category: 'Team Lunch',
        icon: '🍱',
        employee: 'Chloe Lin',
        lines: [
          {label: 'Main Platter', credits: 450},
          {label: 'Beverages', credits: 350},
        ],
        printedTotal: 950,
        policyLimit: 1200,
        isValid: false,
        issueHint: 'Addition mistake! 450 + 350 = 800 Credits, not 950 Credits!',
      },
      {
        id: 'exp_4',
        category: 'Travel Hotel',
        icon: '🏨',
        employee: 'Arjun Mehta',
        lines: [
          {label: 'Room (2 Nights)', credits: 1600},
          {label: 'Desk Wi-Fi Pass', credits: 200},
        ],
        printedTotal: 1800,
        policyLimit: 2000,
        isValid: true,
        issueHint: '1,600 + 200 = 1,800 Credits, within 2,000 Credits limit!',
      },
    ];
  }
  return [
    {
      id: 'exp_b1',
      category: 'Cab Ride',
      icon: '🚕',
      employee: 'Rishi Verma',
      lines: [
        {label: 'Client Site Ride', credits: 350},
        {label: 'Return Ride', credits: 300},
      ],
      printedTotal: 780,
      policyLimit: 900,
      isValid: false,
      issueHint: 'Addition mistake! 350 + 300 = 650 Credits, not 780 Credits!',
    },
    {
      id: 'exp_b2',
      category: 'WFH Monitor',
      icon: '🖥️',
      employee: 'Maya Lin',
      lines: [
        {label: '24" Work Display', credits: 1100},
        {label: 'USB-C Hub Dock', credits: 300},
      ],
      printedTotal: 1400,
      policyLimit: 1500,
      isValid: true,
      issueHint: '1,100 + 300 = 1,400 Credits, within 1,500 Credits limit!',
    },
    {
      id: 'exp_b3',
      category: 'Team Lunch',
      icon: '🍱',
      employee: 'Sienna Cruz',
      lines: [
        {label: 'Team Pizzas', credits: 650},
        {label: 'Salads & Drinks', credits: 350},
      ],
      printedTotal: 1000,
      policyLimit: 1200,
      isValid: true,
      issueHint: '650 + 350 = 1,000 Credits, within 1,200 Credits limit!',
    },
    {
      id: 'exp_b4',
      category: 'Travel Hotel',
      icon: '🏨',
      employee: 'Grant Holloway',
      lines: [
        {label: 'Deluxe Suite', credits: 2100},
        {label: 'Late Checkout', credits: 300},
      ],
      printedTotal: 2400,
      policyLimit: 2000,
      isValid: false,
      issueHint: 'Total 2,400 Credits exceeds Policy Limit (2,000 Credits)!',
    },
  ];
}

// =========================================================================
// 19. PMS PERFORMANCE REVIEW & ACTION DESK DATA (50s — 3 EMPLOYEES)
// =========================================================================
type PmsStampAction = 'promote' | 'pip' | 'offboard';

interface PmsEmployeeCard {
  id: string;
  name: string;
  role: string;
  department: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  kpiPct: number;
  attendancePct: number;
  teamworkPct: number;
  statusTag: string;
  expectedAction: PmsStampAction;
}

function buildPmsCards(
  seed: number,
  modalCast?: AllocatedCharacter[],
): PmsEmployeeCard[] {
  const sets: PmsEmployeeCard[][] = [
    [
      {
        id: 'pms_1',
        name: 'Layla Hassan',
        role: 'Frontend Engineer',
        department: 'IT Floor',
        spriteId: 'npc_tech_female_alt',
        kpiPct: 92,
        attendancePct: 98,
        teamworkPct: 94,
        statusTag: 'Top Contributor',
        expectedAction: 'promote',
      },
      {
        id: 'pms_2',
        name: 'Kenji Sato',
        role: 'Payroll Specialist',
        department: 'Finance Zone',
        spriteId: 'npc_finance_male',
        kpiPct: 68,
        attendancePct: 84,
        teamworkPct: 76,
        statusTag: 'Needs Coaching',
        expectedAction: 'pip',
      },
      {
        id: 'pms_3',
        name: 'Mateo Silva',
        role: 'Solutions Rep',
        department: 'Sales Bay',
        spriteId: 'npc_sales_male',
        kpiPct: 41,
        attendancePct: 62,
        teamworkPct: 48,
        statusTag: 'Failed PIP / Policy Breach',
        expectedAction: 'offboard',
      },
    ],
    [
      {
        id: 'pms_b1',
        name: 'Daniel Cho',
        role: 'Procurement Analyst',
        department: 'Finance Zone',
        spriteId: 'coworker_analyst',
        kpiPct: 64,
        attendancePct: 81,
        teamworkPct: 72,
        statusTag: 'Needs Coaching',
        expectedAction: 'pip',
      },
      {
        id: 'pms_b2',
        name: 'Claire Bennett',
        role: 'Account Executive',
        department: 'Sales Bay',
        spriteId: 'npc_sales_female',
        kpiPct: 95,
        attendancePct: 96,
        teamworkPct: 91,
        statusTag: 'Top Contributor',
        expectedAction: 'promote',
      },
      {
        id: 'pms_b3',
        name: 'Dev Patel',
        role: 'SRE Engineer',
        department: 'IT Floor',
        spriteId: 'npc_tech_male_alt',
        kpiPct: 38,
        attendancePct: 58,
        teamworkPct: 44,
        statusTag: 'Failed PIP / Policy Breach',
        expectedAction: 'offboard',
      },
    ],
    [
      {
        id: 'pms_c1',
        name: 'Arjun Mehta',
        role: 'SDR Team Lead',
        department: 'Sales Bay',
        spriteId: 'player_hr',
        kpiPct: 44,
        attendancePct: 64,
        teamworkPct: 51,
        statusTag: 'Failed PIP / Policy Breach',
        expectedAction: 'offboard',
      },
      {
        id: 'pms_c2',
        name: 'Amara Okafor',
        role: 'Tax Specialist',
        department: 'Finance Zone',
        spriteId: 'npc_finance_female',
        kpiPct: 89,
        attendancePct: 97,
        teamworkPct: 93,
        statusTag: 'Top Contributor',
        expectedAction: 'promote',
      },
      {
        id: 'pms_c3',
        name: 'Leo Vance',
        role: 'Systems Admin',
        department: 'IT Floor',
        spriteId: 'npc_tech_male',
        kpiPct: 72,
        attendancePct: 86,
        teamworkPct: 78,
        statusTag: 'Needs Coaching',
        expectedAction: 'pip',
      },
    ],
  ];
  const base = sets[seed % sets.length];
  if (!modalCast || modalCast.length < base.length) return base;
  return base.map((item, idx) => {
    const c = modalCast[idx];
    return c
      ? {...item, name: c.name, spriteId: c.spriteId, characterId: c.characterId}
      : item;
  });
}

// =========================================================================
// 20. L&D SKILL & TECH COURSE ASSIGNER DATA (45s — 4 EMPLOYEES + 4 COURSES)
// =========================================================================
type LdCourseId =
  | 'cloud_security'
  | 'productivity_bootcamp'
  | 'people_leadership'
  | 'tax_automation'
  | 'crm_pro';

interface LdCourseBadge {
  id: LdCourseId;
  label: string;
  deptTag: string;
  icon: string;
  bgClass: string;
  borderClass: string;
  pillClass: string;
}

interface LdEmployeeNeed {
  id: string;
  name: string;
  role: string;
  department: string;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  needTag: string;
  expectedCourseId: LdCourseId;
}

function buildLdBoard(
  seed: number,
  modalCast?: AllocatedCharacter[],
): {
  employees: LdEmployeeNeed[];
  courses: LdCourseBadge[];
} {
  const useSalesCrm = seed % 2 === 1;
  const fourthCourse: LdCourseBadge = useSalesCrm
    ? {
        id: 'crm_pro',
        label: 'CRM Pro Mastery',
        deptTag: 'Sales Tech',
        icon: '📈',
        bgClass: 'bg-orange-50',
        borderClass: 'border-orange-400',
        pillClass: 'bg-orange-600 text-white',
      }
    : {
        id: 'tax_automation',
        label: 'Tax Automation Pro',
        deptTag: 'Finance Tech',
        icon: '📊',
        bgClass: 'bg-emerald-50',
        borderClass: 'border-emerald-400',
        pillClass: 'bg-emerald-600 text-white',
      };

  const courses: LdCourseBadge[] = [
    {
      id: 'cloud_security',
      label: 'Cloud Security 101',
      deptTag: 'IT Rollout',
      icon: '🛡️',
      bgClass: 'bg-sky-50',
      borderClass: 'border-sky-400',
      pillClass: 'bg-sky-600 text-white',
    },
    {
      id: 'productivity_bootcamp',
      label: 'Productivity Bootcamp',
      deptTag: 'PIP Track',
      icon: '⏱️',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-400',
      pillClass: 'bg-amber-500 text-slate-950',
    },
    {
      id: 'people_leadership',
      label: 'People Leadership',
      deptTag: 'Manager Track',
      icon: '🌟',
      bgClass: 'bg-indigo-50',
      borderClass: 'border-indigo-400',
      pillClass: 'bg-indigo-600 text-white',
    },
    fourthCourse,
  ];

  const employees: LdEmployeeNeed[] = useSalesCrm
    ? [
        {
          id: 'ld_e1',
          name: 'Maya Lin',
          role: 'QA Automation Eng',
          department: 'IT Floor',
          spriteId: 'npc_tech_female',
          needTag: 'New IT Tool Rollout',
          expectedCourseId: 'cloud_security',
        },
        {
          id: 'ld_e2',
          name: 'Ben Morales',
          role: 'Mid-Market AE',
          department: 'Sales Bay',
          spriteId: 'npc_hr_male',
          needTag: 'Sales CRM Rollout',
          expectedCourseId: 'crm_pro',
        },
        {
          id: 'ld_e3',
          name: 'Priya Nair',
          role: 'Promoted Team Lead',
          department: 'HR Wing',
          spriteId: 'npc_hr_female',
          needTag: 'Newly Promoted Team Lead',
          expectedCourseId: 'people_leadership',
        },
        {
          id: 'ld_e4',
          name: 'Derek Lin',
          role: 'Payroll Specialist',
          department: 'Finance Zone',
          spriteId: 'npc_hr_male',
          needTag: 'PIP: Time Management',
          expectedCourseId: 'productivity_bootcamp',
        },
      ]
    : [
        {
          id: 'ld_a1',
          name: 'Rina Kapoor',
          role: 'Tax Specialist',
          department: 'Finance Zone',
          spriteId: 'npc_hr_female',
          needTag: 'Finance Software Upgrade',
          expectedCourseId: 'tax_automation',
        },
        {
          id: 'ld_a2',
          name: 'Nikhil Rao',
          role: 'Backend Developer',
          department: 'IT Floor',
          spriteId: 'npc_tech_male',
          needTag: 'New IT Tool Rollout',
          expectedCourseId: 'cloud_security',
        },
        {
          id: 'ld_a3',
          name: 'Chloe Lin',
          role: 'Promoted Sales Lead',
          department: 'Sales Bay',
          spriteId: 'npc_casual_female',
          needTag: 'Newly Promoted Team Lead',
          expectedCourseId: 'people_leadership',
        },
        {
          id: 'ld_a4',
          name: 'Owen Clark',
          role: 'Procurement Analyst',
          department: 'Finance Zone',
          spriteId: 'npc_hr_male',
          needTag: 'PIP: Time Management',
          expectedCourseId: 'productivity_bootcamp',
        },
      ];

  const hydratedEmployees =
    modalCast && modalCast.length >= employees.length
      ? employees.map((item, idx) => {
          const c = modalCast[idx];
          return c
            ? {
                ...item,
                name: c.name,
                spriteId: c.spriteId,
                characterId: c.characterId,
              }
            : item;
        })
      : employees;

  // Rotate courses order deterministically so cards aren't trivially 1-to-1 aligned
  const rotatedCourses = [courses[2], courses[0], courses[3], courses[1]];
  return {employees: hydratedEmployees, courses: rotatedCourses};
}

// =========================================================================
// 21. EMPLOYEE EXIT & OFFBOARDING CLEARANCE CONSTANTS (ZERO REAL CURRENCY!)
// =========================================================================
const EXIT_REASON_OPTIONS: Array<{
  key: ExitReasonKey;
  label: string;
  shortBadge: string;
}> = [
  {
    key: 'resignation',
    label: 'Voluntary Resignation — Higher Pay',
    shortBadge: 'Resignation',
  },
  {
    key: 'failed_pip',
    label: 'Failed PIP',
    shortBadge: 'Failed PIP',
  },
  {
    key: 'conduct_breach',
    label: 'Workplace Conduct Breach',
    shortBadge: 'Conduct Breach',
  },
];

function buildFinalSettlement(seed: number) {
  const proratedDays = 14 + (seed % 9); // 14..22 Days
  const dailyRateCredits = 80;
  const proratedCredits = proratedDays * dailyRateCredits;
  const accruedLeaveDays = 4 + (seed % 5); // 4..8 Days
  const leaveCredits = accruedLeaveDays * dailyRateCredits;
  const totalCredits = proratedCredits + leaveCredits;
  return {
    proratedDays,
    proratedCredits,
    accruedLeaveDays,
    leaveCredits,
    totalCredits,
  };
}

// =========================================================================
// 22. EMPLOYEE ENGAGEMENT & CELEBRATION HUB DATA (50s — 4 FESTIVE THEMES)
// =========================================================================
type EngagementZoneId =
  | 'back_wall'
  | 'refreshment_table'
  | 'podium_display'
  | 'audio_desk';

type EngagementItemId = 'banner' | 'cake_snacks' | 'trophy_cert' | 'music_mic';

interface EngagementZoneSpec {
  id: EngagementZoneId;
  zoneLabel: string;
  expectedItemId: EngagementItemId;
  expectedShort: string;
  slotHint: string;
}

interface EngagementSupplyItem {
  id: EngagementItemId;
  shortLabel: string;
  themedLabel: string;
  emoji: string;
  targetZoneId: EngagementZoneId;
}

interface EngagementThemeStyle {
  title: string;
  venueSubtitle: string;
  headerBg: string;
  stageBg: string;
  stageBorder: string;
  badgeClass: string;
  emoji: string;
  items: EngagementSupplyItem[];
}

const ENGAGEMENT_ZONES: EngagementZoneSpec[] = [
  {
    id: 'back_wall',
    zoneLabel: 'Back Wall',
    expectedItemId: 'banner',
    expectedShort: 'Banner',
    slotHint: 'Hang the festive Banner high on the Back Wall',
  },
  {
    id: 'refreshment_table',
    zoneLabel: 'Refreshment Table',
    expectedItemId: 'cake_snacks',
    expectedShort: 'Cake/Snacks',
    slotHint: 'Place the Cake/Snacks spread on the Refreshment Table',
  },
  {
    id: 'podium_display',
    zoneLabel: 'Podium Display',
    expectedItemId: 'trophy_cert',
    expectedShort: 'Trophy/Certificate',
    slotHint: 'Set the Trophy/Certificate front-and-center on the Podium Display',
  },
  {
    id: 'audio_desk',
    zoneLabel: 'Audio Desk',
    expectedItemId: 'music_mic',
    expectedShort: 'Music/Mic',
    slotHint: 'Wire the Music/Mic console onto the Audio Desk',
  },
];

const ENGAGEMENT_THEMES: Record<EngagementThemeId, EngagementThemeStyle> = {
  birthday: {
    title: 'Office Birthday Bash',
    venueSubtitle: 'HR Wing Event Hub • Birthday Stage Layout',
    headerBg: 'bg-gradient-to-r from-pink-700 via-rose-600 to-amber-500',
    stageBg: 'bg-gradient-to-br from-pink-50 via-amber-50 to-rose-50',
    stageBorder: 'border-pink-400',
    badgeClass: 'bg-pink-600 text-white',
    emoji: '🎂',
    items: [
      {
        id: 'banner',
        shortLabel: 'Banner',
        themedLabel: 'Happy Birthday Banner',
        emoji: '🎊',
        targetZoneId: 'back_wall',
      },
      {
        id: 'cake_snacks',
        shortLabel: 'Cake/Snacks',
        themedLabel: 'Birthday Cake & Cupcakes',
        emoji: '🎂',
        targetZoneId: 'refreshment_table',
      },
      {
        id: 'trophy_cert',
        shortLabel: 'Trophy/Certificate',
        themedLabel: 'Signed Birthday Card & Crown',
        emoji: '👑',
        targetZoneId: 'podium_display',
      },
      {
        id: 'music_mic',
        shortLabel: 'Music/Mic',
        themedLabel: 'Party Speaker & Mic',
        emoji: '🎤',
        targetZoneId: 'audio_desk',
      },
    ],
  },
  festival: {
    title: 'Festival Celebration Party',
    venueSubtitle: 'HR Wing Event Hub • Festive Garland Venue',
    headerBg: 'bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600',
    stageBg: 'bg-gradient-to-br from-amber-50 via-orange-50 to-emerald-50',
    stageBorder: 'border-amber-500',
    badgeClass: 'bg-orange-600 text-white',
    emoji: '🪔',
    items: [
      {
        id: 'banner',
        shortLabel: 'Banner',
        themedLabel: 'Festive Garland Banner',
        emoji: '🎏',
        targetZoneId: 'back_wall',
      },
      {
        id: 'cake_snacks',
        shortLabel: 'Cake/Snacks',
        themedLabel: 'Festive Sweets & Snacks',
        emoji: '🧁',
        targetZoneId: 'refreshment_table',
      },
      {
        id: 'trophy_cert',
        shortLabel: 'Trophy/Certificate',
        themedLabel: 'Best Decor Trophy & Plaque',
        emoji: '🏆',
        targetZoneId: 'podium_display',
      },
      {
        id: 'music_mic',
        shortLabel: 'Music/Mic',
        themedLabel: 'Festive Beats & Mic',
        emoji: '🎶',
        targetZoneId: 'audio_desk',
      },
    ],
  },
  award: {
    title: 'Team Superstar Award Ceremony',
    venueSubtitle: 'Executive Boardroom Stage • Employee of the Month',
    headerBg: 'bg-gradient-to-r from-indigo-800 via-violet-700 to-amber-500',
    stageBg: 'bg-gradient-to-br from-indigo-50 via-amber-50 to-violet-50',
    stageBorder: 'border-indigo-400',
    badgeClass: 'bg-indigo-600 text-white',
    emoji: '🏆',
    items: [
      {
        id: 'banner',
        shortLabel: 'Banner',
        themedLabel: 'Superstar Spotlight Banner',
        emoji: '🌟',
        targetZoneId: 'back_wall',
      },
      {
        id: 'cake_snacks',
        shortLabel: 'Cake/Snacks',
        themedLabel: 'Celebration Cake & Refreshments',
        emoji: '🍰',
        targetZoneId: 'refreshment_table',
      },
      {
        id: 'trophy_cert',
        shortLabel: 'Trophy/Certificate',
        themedLabel: 'Golden Trophy & Certificate',
        emoji: '🏆',
        targetZoneId: 'podium_display',
      },
      {
        id: 'music_mic',
        shortLabel: 'Music/Mic',
        themedLabel: 'Award Fanfare Audio & Mic',
        emoji: '🎙️',
        targetZoneId: 'audio_desk',
      },
    ],
  },
  townhall: {
    title: 'Quarterly All-Hands Townhall',
    venueSubtitle: 'Executive Boardroom Stage • Company-Wide Townhall',
    headerBg: 'bg-gradient-to-r from-[#102a36] via-teal-700 to-amber-500',
    stageBg: 'bg-gradient-to-br from-teal-50 via-sky-50 to-amber-50',
    stageBorder: 'border-teal-500',
    badgeClass: 'bg-teal-700 text-white',
    emoji: '📣',
    items: [
      {
        id: 'banner',
        shortLabel: 'Banner',
        themedLabel: 'All-Hands Backdrop Banner',
        emoji: '🚩',
        targetZoneId: 'back_wall',
      },
      {
        id: 'cake_snacks',
        shortLabel: 'Cake/Snacks',
        themedLabel: 'Coffee & Snack Platter',
        emoji: '🥐',
        targetZoneId: 'refreshment_table',
      },
      {
        id: 'trophy_cert',
        shortLabel: 'Trophy/Certificate',
        themedLabel: 'Quarterly Recognition Certificate',
        emoji: '📜',
        targetZoneId: 'podium_display',
      },
      {
        id: 'music_mic',
        shortLabel: 'Music/Mic',
        themedLabel: 'Stage Wireless Mic & Mixer',
        emoji: '🎚️',
        targetZoneId: 'audio_desk',
      },
    ],
  },
};

function buildShuffledEngagementItems(
  theme: EngagementThemeId,
  seed: number,
): EngagementSupplyItem[] {
  const base = ENGAGEMENT_THEMES[theme].items;
  const orders = [
    [2, 0, 3, 1],
    [1, 3, 0, 2],
    [3, 1, 2, 0],
  ];
  return orders[seed % orders.length].map((idx) => base[idx]);
}

// =========================================================================
// 23. REIMBURSEMENT CLAIM INSPECTOR — BILL VS. NO-BILL (45s • CREDITS ONLY)
// =========================================================================
type ReimbursementStampAction =
  | 'approve'
  | 'reject_no_bill'
  | 'reject_over_limit';

interface ReimbursementClaimCard {
  id: string;
  category: 'Client Cab' | 'WFH Desk' | 'Team Dinner' | 'Travel Hotel';
  icon: string;
  employee: string;
  department: string;
  claimedCredits: number;
  policyLimitCredits: number;
  hasValidBill: boolean;
  receiptRef?: string;
  expectedAction: ReimbursementStampAction;
  reasonHint: string;
}

function buildReimbursementClaims(seed: number): ReimbursementClaimCard[] {
  const variant = seed % 3;
  if (variant === 0) {
    return [
      {
        id: 'rc_1',
        category: 'Client Cab',
        icon: '🚕',
        employee: 'Chloe Lin',
        department: 'Sales Bay',
        claimedCredits: 620,
        policyLimitCredits: 800,
        hasValidBill: true,
        receiptRef: 'RCP-402',
        expectedAction: 'approve',
        reasonHint:
          'Valid Bill RCP-402 attached AND 620 <= 800 Credits limit → APPROVE!',
      },
      {
        id: 'rc_2',
        category: 'WFH Desk',
        icon: '🪑',
        employee: 'Devon Cole',
        department: 'IT Floor',
        claimedCredits: 1150,
        policyLimitCredits: 1500,
        hasValidBill: false,
        expectedAction: 'reject_no_bill',
        reasonHint:
          'Missing invoice / NO BILL ATTACHED → stamp REJECT — NO BILL!',
      },
      {
        id: 'rc_3',
        category: 'Team Dinner',
        icon: '🍽️',
        employee: 'Hannah Park',
        department: 'IT Floor',
        claimedCredits: 1650,
        policyLimitCredits: 1200,
        hasValidBill: true,
        receiptRef: 'RCP-519',
        expectedAction: 'reject_over_limit',
        reasonHint:
          'Claimed 1,650 Credits exceeds 1,200 Credits Policy Limit → stamp REJECT — OVER LIMIT!',
      },
      {
        id: 'rc_4',
        category: 'Travel Hotel',
        icon: '🏨',
        employee: 'Arjun Mehta',
        department: 'Finance Zone',
        claimedCredits: 1850,
        policyLimitCredits: 2000,
        hasValidBill: true,
        receiptRef: 'RCP-688',
        expectedAction: 'approve',
        reasonHint:
          'Valid Bill RCP-688 attached AND 1,850 <= 2,000 Credits limit → APPROVE!',
      },
    ];
  }
  if (variant === 1) {
    return [
      {
        id: 'rc_b1',
        category: 'Client Cab',
        icon: '🚕',
        employee: 'Blake Ross',
        department: 'Sales Bay',
        claimedCredits: 540,
        policyLimitCredits: 800,
        hasValidBill: false,
        expectedAction: 'reject_no_bill',
        reasonHint:
          'No cab receipt attached → stamp REJECT — NO BILL!',
      },
      {
        id: 'rc_b2',
        category: 'WFH Desk',
        icon: '🪑',
        employee: 'Maya Lin',
        department: 'IT Floor',
        claimedCredits: 1380,
        policyLimitCredits: 1500,
        hasValidBill: true,
        receiptRef: 'RCP-712',
        expectedAction: 'approve',
        reasonHint:
          'Valid Bill RCP-712 attached AND 1,380 <= 1,500 Credits limit → APPROVE!',
      },
      {
        id: 'rc_b3',
        category: 'Team Dinner',
        icon: '🍽️',
        employee: 'Priya Nair',
        department: 'HR Wing',
        claimedCredits: 980,
        policyLimitCredits: 1200,
        hasValidBill: true,
        receiptRef: 'RCP-745',
        expectedAction: 'approve',
        reasonHint:
          'Valid Bill RCP-745 attached AND 980 <= 1,200 Credits limit → APPROVE!',
      },
      {
        id: 'rc_b4',
        category: 'Travel Hotel',
        icon: '🏨',
        employee: 'Grant Holloway',
        department: 'Finance Zone',
        claimedCredits: 2450,
        policyLimitCredits: 2000,
        hasValidBill: true,
        receiptRef: 'RCP-804',
        expectedAction: 'reject_over_limit',
        reasonHint:
          'Claimed 2,450 Credits exceeds 2,000 Credits limit → stamp REJECT — OVER LIMIT!',
      },
    ];
  }
  return [
    {
      id: 'rc_c1',
      category: 'Client Cab',
      icon: '🚕',
      employee: 'Rina Kapoor',
      department: 'Finance Zone',
      claimedCredits: 1050,
      policyLimitCredits: 800,
      hasValidBill: true,
      receiptRef: 'RCP-903',
      expectedAction: 'reject_over_limit',
      reasonHint:
        'Claimed 1,050 Credits exceeds 800 Credits limit → stamp REJECT — OVER LIMIT!',
    },
    {
      id: 'rc_c2',
      category: 'WFH Desk',
      icon: '🪑',
      employee: 'Nikhil Rao',
      department: 'IT Floor',
      claimedCredits: 1420,
      policyLimitCredits: 1500,
      hasValidBill: true,
      receiptRef: 'RCP-918',
      expectedAction: 'approve',
      reasonHint:
        'Valid Bill RCP-918 attached AND 1,420 <= 1,500 Credits limit → APPROVE!',
    },
    {
      id: 'rc_c3',
      category: 'Team Dinner',
      icon: '🍽️',
      employee: 'Sienna Cruz',
      department: 'Sales Bay',
      claimedCredits: 890,
      policyLimitCredits: 1200,
      hasValidBill: false,
      expectedAction: 'reject_no_bill',
      reasonHint:
        'Missing dinner receipt / NO BILL ATTACHED → stamp REJECT — NO BILL!',
    },
    {
      id: 'rc_c4',
      category: 'Travel Hotel',
      icon: '🏨',
      employee: 'Omar Farooq',
      department: 'HR Wing',
      claimedCredits: 1720,
      policyLimitCredits: 2000,
      hasValidBill: true,
      receiptRef: 'RCP-952',
      expectedAction: 'approve',
      reasonHint:
        'Valid Bill RCP-952 attached AND 1,720 <= 2,000 Credits limit → APPROVE!',
    },
  ];
}

// =========================================================================
// MAIN TACTILE STATION MODAL COMPONENT
// =========================================================================
export default function TactileStationModal({
  payload,
  difficultyMode = 'easy',
  overduePenaltyHint,
  isPendingOverdue = false,
  initialMistakeLocked = false,
  externalTimeLeft,
  externalMaxTime,
  externalTimedOut,
  onTimerExpired,
  onMistakeMade,
  onHardModePopupTimeout,
  onCriticalMistake,
  onRetryExternalTimer,
  onClose,
  onComplete,
}: TactileStationModalProps) {
  const isHardMode = difficultyMode === 'hard';
  const {kind, title, seed} = payload;
  const usesExternalTimer =
    externalMaxTime !== undefined && externalMaxTime > 0;
  const modalTimerSec = usesExternalTimer
    ? externalMaxTime
    : isHardMode
      ? getHardModePopupTimerSec(kind)
      : (payload.modalTimerSec ?? 0);
  const hasModalTimer = modalTimerSec > 0;

  const [feedback, setFeedback] = useState<{text: string; good: boolean} | null>(
    null,
  );
  const [finalStamped, setFinalStamped] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [miniGameMistake, setMiniGameMistake] = useState<boolean>(
    isHardMode && initialMistakeLocked,
  );

  // SHARED IN-MODAL COUNTDOWN TIMER + OVERDUE RETRY TIMEOUT STATE
  const [modalTimeLeft, setModalTimeLeft] = useState<number>(modalTimerSec);
  const [isTimedOut, setIsTimedOut] = useState<boolean>(false);
  const lastModalTickSecRef = useRef<number>(999);
  const timerExpiredNotifiedRef = useRef<boolean>(false);
  const onTimerExpiredRef = useRef(onTimerExpired);
  onTimerExpiredRef.current = onTimerExpired;
  const onHardModePopupTimeoutRef = useRef(onHardModePopupTimeout);
  onHardModePopupTimeoutRef.current = onHardModePopupTimeout;

  const effectiveTimeLeft =
    usesExternalTimer && externalTimeLeft !== undefined
      ? externalTimeLeft
      : modalTimeLeft;
  const effectiveTimedOut = usesExternalTimer
    ? Boolean(externalTimedOut)
    : isTimedOut;
  const isZeroRewardLocked =
    isPendingOverdue || (isHardMode && (miniGameMistake || effectiveTimedOut));
  const showPendingBadge =
    !isHardMode && (isPendingOverdue || effectiveTimedOut);
  const inputsBlockedByTimeout = !isHardMode && effectiveTimedOut;

  useEffect(() => {
    if (isHardMode && (initialMistakeLocked || effectiveTimedOut)) {
      setMiniGameMistake(true);
    }
  }, [isHardMode, initialMistakeLocked, effectiveTimedOut]);

  const flagHardModeMistake = (feedbackText?: string) => {
    setMistakes((m) => m + 1);
    gameAudio.playErrorBuzz();
    if (isHardMode) {
      setMiniGameMistake(true);
      onMistakeMade?.();
    }
    if (feedbackText) {
      setFeedback({text: feedbackText, good: false});
    }
  };

  // 1. ATS RESUME SCREENING
  const [atsStamps, setAtsStamps] = useState<
    Record<string, 'shortlist' | 'pass'>
  >({});

  // 2. INTERVIEW ASSESSMENT CARD
  const [interviewChecks, setInterviewChecks] = useState<
    [boolean, boolean, boolean]
  >([false, false, false]);

  // 3. IT KIT PACKING & ID BADGE PRINTER
  const itMode: ItBadgeSubMode = payload.itSubMode ?? 'both';
  const [itPhase, setItPhase] = useState<'pack' | 'badge'>(
    itMode === 'badge_only' ? 'badge' : 'pack',
  );
  const [packedItems, setPackedItems] = useState<string[]>([]);
  const initialAlign = seed % 2 === 0 ? -28 : 26;
  const [alignOffset, setAlignOffset] = useState<number>(initialAlign);
  const [biometricsPct, setBiometricsPct] = useState<number>(0);
  const [bioHolding, setBioHolding] = useState<boolean>(false);
  const bioIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!bioHolding) {
      if (bioIntervalRef.current) {
        window.clearInterval(bioIntervalRef.current);
        bioIntervalRef.current = null;
      }
      return;
    }
    bioIntervalRef.current = window.setInterval(() => {
      setBiometricsPct((prev) => {
        if (prev >= 100) {
          setBioHolding(false);
          return 100;
        }
        const next = Math.min(100, prev + 8);
        if (next === 100) gameAudio.playCoinPickup();
        else if (next % 24 === 0) gameAudio.playHoverMicroTone();
        return next;
      });
    }, 55);
    return () => {
      if (bioIntervalRef.current) {
        window.clearInterval(bioIntervalRef.current);
        bioIntervalRef.current = null;
      }
    };
  }, [bioHolding]);

  // 4. FINANCE PAYROLL RECONCILER (SUPPORTS 1 OR 3 MISMATCHED ENTRIES!)
  const mismatchCount = payload.mismatchCount ?? 3;
  const payrollRows = useMemo(
    () => buildPayrollRows(seed, mismatchCount),
    [seed, mismatchCount],
  );
  const [fixedPayrollIds, setFixedPayrollIds] = useState<string[]>([]);
  const totalMismatches = payrollRows.filter((r) => r.isMismatch).length;
  const payrollAllFixed = fixedPayrollIds.length >= totalMismatches;

  // 5. MEDIATION ROOM FAIRNESS SLIDERS
  const [workloadSplit, setWorkloadSplit] = useState<number>(
    seed % 2 === 0 ? 78 : 24,
  );
  const [shiftEquity, setShiftEquity] = useState<number>(
    seed % 2 === 0 ? 20 : 80,
  );

  // 6. STAR EMPLOYEE RETENTION BUILDER
  const [retBonusPct, setRetBonusPct] = useState<number>(4);
  const [retFlexDays, setRetFlexDays] = useState<number>(0);
  const [retGrowthK, setRetGrowthK] = useState<number>(1);
  const retentionSat = Math.min(
    100,
    Math.round(28 + retBonusPct * 2.4 + retFlexDays * 10 + retGrowthK * 7),
  );
  const retentionBudgetPct = Math.round(
    retBonusPct * 3.6 + retFlexDays * 4 + retGrowthK * 7,
  );
  const retentionReady = retentionSat >= 85 && retentionBudgetPct <= 100;

  // 7. CHRO EXECUTIVE POLICY SEAL
  const [chroIt, setChroIt] = useState<number>(45);
  const [chroFinance, setChroFinance] = useState<number>(40);
  const [chroSales, setChroSales] = useState<number>(35);
  const chroTotal = chroIt + chroFinance + chroSales;
  const chroFloorsOk = chroIt >= 30 && chroFinance >= 25 && chroSales >= 25;
  const chroReady = chroTotal === 100 && chroFloorsOk;

  // 8. NEW LV.1 — HR ARCHIVE FOLDER SORTING (A-H / I-P / Q-Z)
  const folders = useMemo(() => buildFolders(seed), [seed]);
  const [filedFolders, setFiledFolders] = useState<Record<string, FolderBinId>>(
    {},
  );
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(
    () => buildFolders(seed)[0]?.id ?? null,
  );
  const [draggingFolderId, setDraggingFolderId] = useState<string | null>(null);
  const unfiledFolders = folders.filter((f) => !filedFolders[f.id]);
  const allFoldersFiled = unfiledFolders.length === 0;

  const tryFileFolder = (folderId: string, bin: FolderBinId) => {
    const f = folders.find((item) => item.id === folderId);
    if (!f || filedFolders[f.id]) return;
    if (f.correctBin === bin) {
      gameAudio.playCoinPickup();
      const next = {...filedFolders, [f.id]: bin};
      setFiledFolders(next);
      const remaining = folders.filter((item) => !next[item.id]);
      setSelectedFolderId(remaining[0]?.id ?? null);
      setFeedback({
        text: `Snapped "${f.surname}" cleanly into bin ${bin}! ✓`,
        good: true,
      });
    } else {
      flagHardModeMistake(
        `"${f.surname}" starts with '${f.surname[0]}' — it belongs in bin ${f.correctBin}, not ${bin}!`,
      );
    }
  };

  // 9. NEW LV.2 — INTERVIEW SCHEDULE CLASH FIXER
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>(() =>
    buildInitialSchedule(seed),
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [dragSlotIdx, setDragSlotIdx] = useState<number | null>(null);
  const scheduleClashes = useMemo(
    () => getScheduleClashes(scheduleSlots),
    [scheduleSlots],
  );
  const scheduleZeroClashes = scheduleClashes.every((c) => !c);

  const swapScheduleSlots = (idxA: number, idxB: number) => {
    if (idxA === idxB) {
      setSelectedSlotIdx(null);
      return;
    }
    const clashesBefore = getScheduleClashes(scheduleSlots).filter(Boolean).length;
    const next = [...scheduleSlots];
    const temp = next[idxA];
    next[idxA] = next[idxB];
    next[idxB] = temp;
    const clashesAfterArr = getScheduleClashes(next);
    const clashesAfter = clashesAfterArr.filter(Boolean).length;
    setScheduleSlots(next);
    setSelectedSlotIdx(null);

    if (isHardMode && clashesAfter >= clashesBefore) {
      flagHardModeMistake(
        'That swap did not resolve an overlap! Swap clashing slots into open columns.',
      );
      return;
    }

    gameAudio.playFootstepStone();
    if (clashesAfter === 0) {
      gameAudio.playCoinPickup();
      setFeedback({
        text: 'All interview panels green — zero overlapping rooms! Stamp CONFIRM SCHEDULE!',
        good: true,
      });
    } else {
      setFeedback({
        text: `Swapped slots! Keep swapping until no interviewer appears twice in the same column.`,
        good: true,
      });
    }
  };

  // 10. NEW LV.3 — LEAVE CALENDAR BALANCER
  const leaveRequests = useMemo(() => buildLeaveRequests(seed), [seed]);
  const [leaveDecisions, setLeaveDecisions] = useState<
    Record<string, 'approve' | 'defer'>
  >(() => {
    const init: Record<string, 'approve' | 'defer'> = {};
    for (const r of buildLeaveRequests(seed)) {
      init[r.id] = 'approve'; // Start with all approved -> creates a staffing crunch!
    }
    return init;
  });
  const TEAM_HEADCOUNT = 5;
  const MIN_DAILY_COVERAGE = 3;
  const dailyCoverage = WEEK_DAYS.map((_, dayIdx) => {
    let offCount = 0;
    for (const req of leaveRequests) {
      if (leaveDecisions[req.id] === 'approve' && req.days.includes(dayIdx)) {
        offCount++;
      }
    }
    return TEAM_HEADCOUNT - offCount;
  });
  const approvedLeaveCount = leaveRequests.filter(
    (r) => leaveDecisions[r.id] === 'approve',
  ).length;
  const allDaysCovered = dailyCoverage.every((c) => c >= MIN_DAILY_COVERAGE);
  const leaveBalancerReady = allDaysCovered && approvedLeaveCount >= 3;

  // 11. NEW LV.8 — COMPENSATION BAND REBALANCING
  const [compJunior, setCompJunior] = useState<number>(58); // Fair: 66..72
  const [compMid, setCompMid] = useState<number>(114); // Fair: 98..106
  const [compSenior, setCompSenior] = useState<number>(162); // Fair: 142..152
  const compJrOk = compJunior >= 66 && compJunior <= 72;
  const compMidOk = compMid >= 98 && compMid <= 106;
  const compSrOk = compSenior >= 142 && compSenior <= 152;
  const compCapUsedPct = Math.round(
    ((compJunior + compMid + compSenior) / 330) * 100,
  );
  const compBandReady =
    compJrOk && compMidOk && compSrOk && compCapUsedPct <= 100;

  // 12. NEW LV.9 — DEPARTMENT RESTRUCTURING (POD TRANSFER BOARD)
  const [finPods, setFinPods] = useState<number>(seed % 2 === 0 ? 3 : 8);
  const [salesPods, setSalesPods] = useState<number>(seed % 2 === 0 ? 8 : 3);
  const [poolPods, setPoolPods] = useState<number>(1);
  const targetFinPods = 6;
  const targetSalesPods = 6;
  const restructureReady =
    finPods === targetFinPods && salesPods === targetSalesPods;

  // 13. REUSABLE 3-POINT CHECKLIST & STAMP STATION
  const checklistItems = payload.checklistItems ?? [
    'Verify primary compliance documentation',
    'Confirm stakeholder sign-off & readiness',
    'Log official record into HR Archive',
  ];
  const [checks, setChecks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const allChecklistDone = checks.every(Boolean);

  // 14. NEW — RAPID DESK INBOX TRIAGE (40s SPRINT)
  const inboxDocs = useMemo(() => buildInboxDocs(seed), [seed]);
  const [triageIndex, setTriageIndex] = useState<number>(0);
  const [triageStreak, setTriageStreak] = useState<number>(0);
  const [triageMaxStreak, setTriageMaxStreak] = useState<number>(0);
  const [triageFlash, setTriageFlash] = useState<'good' | 'bad' | null>(null);
  const currentInboxDoc = inboxDocs[triageIndex] ?? null;

  // 15. NEW — TEAM CELEBRATION & APPRECIATION SETUP (45s)
  const celebrationTray = useMemo(
    () => buildShuffledCelebrationTray(seed),
    [seed],
  );
  const [placedCelebrationIds, setPlacedCelebrationIds] = useState<
    Array<CelebrationItem['id']>
  >([]);
  const nextCelebrationItem =
    CELEBRATION_SEQUENCE[placedCelebrationIds.length] ?? null;

  // 16. NEW — SMART SEATING FLOOR-PLAN PUZZLE (50s)
  const seatingEmployees = useMemo(
    () => buildSeatingEmployees(seed, payload.modalCast),
    [seed, payload.modalCast],
  );
  const [deskAssignments, setDeskAssignments] = useState<
    Partial<Record<SmartDeskZoneId, string>>
  >({});
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [dragEmpId, setDragEmpId] = useState<string | null>(null);
  const [seatingErrorDesks, setSeatingErrorDesks] = useState<SmartDeskZoneId[]>(
    [],
  );
  const assignedEmpIds = new Set(
    Object.values(deskAssignments).filter(Boolean) as string[],
  );
  const allFourSeated = SMART_DESKS.every((d) => Boolean(deskAssignments[d.id]));

  // 17. NEW — ALL-HANDS TOWNHALL TECH PREP (45s)
  const shuffledSlides = useMemo(() => buildShuffledSlides(seed), [seed]);
  const [micGain, setMicGain] = useState<number>(seed % 2 === 0 ? 28 : 92);
  const [projectorFocus, setProjectorFocus] = useState<number>(
    seed % 2 === 0 ? 20 : 96,
  );
  const [slideOrder, setSlideOrder] = useState<Array<TownhallSlide['id']>>([]);
  const [meterTick, setMeterTick] = useState<number>(0);

  const micInGreen = micGain >= 60 && micGain <= 80;
  const focusInSweetSpot = projectorFocus >= 72 && projectorFocus <= 84;
  const focusDistFromSweet =
    projectorFocus < 72
      ? 72 - projectorFocus
      : projectorFocus > 84
        ? projectorFocus - 84
        : 0;
  const previewBlurPx = focusInSweetSpot
    ? 0
    : Math.min(6, Number((focusDistFromSweet * 0.14).toFixed(1)));
  const slideOrderComplete =
    slideOrder.length === 3 &&
    slideOrder.every((id, i) => id === TOWNHALL_EXPECTED_ORDER[i]);
  const slideOrderWrong = slideOrder.length === 3 && !slideOrderComplete;
  const townhallReady = micInGreen && focusInSweetSpot && slideOrderComplete;

  useEffect(() => {
    if (kind !== 'townhall_prep' || finalStamped || inputsBlockedByTimeout) {
      return;
    }
    const id = window.setInterval(() => {
      setMeterTick((t) => (t + 1) % 1000);
    }, 110);
    return () => window.clearInterval(id);
  }, [kind, finalStamped, inputsBlockedByTimeout]);

  // 18. NEW — EXPENSE RECEIPT INSPECTOR (45s, STRICT CREDITS UNITS)
  const expenseReceipts = useMemo(() => buildExpenseReceipts(seed), [seed]);
  const [expenseStamps, setExpenseStamps] = useState<
    Record<string, 'approve' | 'flag'>
  >({});
  const allExpensesAccurate = expenseReceipts.every((r) => {
    const st = expenseStamps[r.id];
    return r.isValid ? st === 'approve' : st === 'flag';
  });

  // 19. NEW — PMS PERFORMANCE REVIEW & ACTION DESK (50s — 3 EMPLOYEES)
  const pmsCards = useMemo(
    () => buildPmsCards(seed, payload.modalCast),
    [seed, payload.modalCast],
  );
  const [pmsStamps, setPmsStamps] = useState<Record<string, PmsStampAction>>(
    {},
  );
  const [pmsPopId, setPmsPopId] = useState<string | null>(null);
  const allPmsAccurate = pmsCards.every(
    (card) => pmsStamps[card.id] === card.expectedAction,
  );

  // 20. NEW — L&D SKILL & TECH COURSE ASSIGNER (45s — 4 EMPLOYEES + 4 COURSES)
  const ldBoard = useMemo(
    () => buildLdBoard(seed, payload.modalCast),
    [seed, payload.modalCast],
  );
  const [ldAssignments, setLdAssignments] = useState<
    Record<string, LdCourseId>
  >({});
  const [selectedLdEmpId, setSelectedLdEmpId] = useState<string | null>(null);
  const [selectedLdCourseId, setSelectedLdCourseId] =
    useState<LdCourseId | null>(null);
  const [dragLdCourseId, setDragLdCourseId] = useState<LdCourseId | null>(null);
  const [ldErrorEmpIds, setLdErrorEmpIds] = useState<string[]>([]);
  const assignedCourseIds = new Set(Object.values(ldAssignments));
  const allFourLdAssigned = ldBoard.employees.every((e) =>
    Boolean(ldAssignments[e.id]),
  );

  // 21. NEW — EMPLOYEE EXIT & OFFBOARDING CLEARANCE (3 STEPS • 50s SHARED TIMER)
  const expectedExitReason: ExitReasonKey = payload.exitReason ?? 'resignation';
  const [selectedExitReason, setSelectedExitReason] =
    useState<ExitReasonKey | null>(null);
  const [exitChecks, setExitChecks] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const exitInterviewReady =
    selectedExitReason === expectedExitReason && exitChecks.every(Boolean);

  const [itAssetsCollected, setItAssetsCollected] = useState<{
    laptop: boolean;
    badge: boolean;
  }>({laptop: false, badge: false});
  const exitAssetsReady = itAssetsCollected.laptop && itAssetsCollected.badge;

  const settlement = useMemo(() => buildFinalSettlement(seed), [seed]);

  // 22. NEW — EMPLOYEE ENGAGEMENT & CELEBRATION HUB (50s — 4 ZONES x 4 ITEMS)
  const engagementThemeId: EngagementThemeId =
    payload.engagementTheme ?? 'birthday';
  const engagementTheme = ENGAGEMENT_THEMES[engagementThemeId];
  const engagementSupplyTray = useMemo(
    () => buildShuffledEngagementItems(engagementThemeId, seed),
    [engagementThemeId, seed],
  );
  const [placedHubZones, setPlacedHubZones] = useState<
    Partial<Record<EngagementZoneId, EngagementItemId>>
  >({});
  const [selectedHubItemId, setSelectedHubItemId] =
    useState<EngagementItemId | null>(null);
  const [selectedHubZoneId, setSelectedHubZoneId] =
    useState<EngagementZoneId | null>(null);
  const [dragHubItemId, setDragHubItemId] = useState<EngagementItemId | null>(
    null,
  );
  const placedHubItemIds = new Set(
    Object.values(placedHubZones).filter(Boolean) as EngagementItemId[],
  );

  // 23. NEW — REIMBURSEMENT CLAIM INSPECTOR: BILL VS. NO-BILL (45s — CREDITS)
  const reimbursementClaims = useMemo(
    () => buildReimbursementClaims(seed),
    [seed],
  );
  const [reimbStamps, setReimbStamps] = useState<
    Record<string, ReimbursementStampAction>
  >({});
  const [reimbPopId, setReimbPopId] = useState<string | null>(null);
  const allReimbAccurate = reimbursementClaims.every(
    (c) => reimbStamps[c.id] === c.expectedAction,
  );

  // SHARED IN-MODAL COUNTDOWN TIMER LOOP (Skipped when externally synchronized for Exit Offboarding)
  useEffect(() => {
    if (!hasModalTimer || usesExternalTimer || finalStamped || isTimedOut) {
      return;
    }
    const id = window.setInterval(() => {
      setModalTimeLeft((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(2)));
        const nextCeil = Math.ceil(next);
        if (
          next > 0 &&
          nextCeil <= 7 &&
          nextCeil >= 1 &&
          nextCeil < lastModalTickSecRef.current
        ) {
          lastModalTickSecRef.current = nextCeil;
          gameAudio.playTone({
            type: 'sine',
            freq: nextCeil <= 3 ? 880 : 720,
            freqTo: nextCeil <= 3 ? 640 : 560,
            dur: 0.05,
            gain: 0.05,
          });
        }
        if (next <= 0) {
          setIsTimedOut(true);
          gameAudio.playErrorBuzz();
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [hasModalTimer, usesExternalTimer, finalStamped, isTimedOut]);

  // Notify parent when internal modal timer expires
  useEffect(() => {
    if (usesExternalTimer) return;
    if (isTimedOut && !timerExpiredNotifiedRef.current) {
      timerExpiredNotifiedRef.current = true;
      if (isHardMode) {
        setMiniGameMistake(true);
        onHardModePopupTimeoutRef.current?.();
      } else {
        onTimerExpiredRef.current?.(payload.taskId);
      }
    }
  }, [isTimedOut, usesExternalTimer, isHardMode, payload.taskId]);

  // OVERDUE / HARD MODE TIMEOUT RETRY RESET HANDLER (Clear Only — 0 Reward)
  const handleRetryTimedMiniGame = () => {
    gameAudio.playConfirmSelect();
    timerExpiredNotifiedRef.current = false;
    if (usesExternalTimer && onRetryExternalTimer) {
      onRetryExternalTimer();
    } else {
      setModalTimeLeft(modalTimerSec);
      setIsTimedOut(false);
    }
    lastModalTickSecRef.current = 999;
    setFeedback(null);
    if (!isHardMode) {
      setMistakes(0);
    } else {
      // Strictly keep miniGameMistake locked at true (0 Reward — Clear Only) in Hard Mode!
      setMiniGameMistake(true);
    }
    // Reset mini-game states cleanly
    setAtsStamps({});
    setInterviewChecks([false, false, false]);
    setPackedItems([]);
    setAlignOffset(seed % 2 === 0 ? -28 : 26);
    setBiometricsPct(0);
    setFixedPayrollIds([]);
    setWorkloadSplit(seed % 2 === 0 ? 78 : 24);
    setShiftEquity(seed % 2 === 0 ? 20 : 80);
    setRetBonusPct(4);
    setRetFlexDays(0);
    setRetGrowthK(1);
    setChroIt(45);
    setChroFinance(40);
    setChroSales(35);
    setFiledFolders({});
    setSelectedFolderId(folders[0]?.id ?? null);
    setScheduleSlots(buildInitialSchedule(seed));
    setSelectedSlotIdx(null);
    const resetLeave: Record<string, 'approve' | 'defer'> = {};
    for (const r of leaveRequests) {
      resetLeave[r.id] = 'approve';
    }
    setLeaveDecisions(resetLeave);
    setCompJunior(58);
    setCompMid(114);
    setCompSenior(162);
    setFinPods(seed % 2 === 0 ? 3 : 8);
    setSalesPods(seed % 2 === 0 ? 8 : 3);
    setPoolPods(1);
    setChecks([false, false, false]);
    setTriageIndex(0);
    setTriageStreak(0);
    setTriageMaxStreak(0);
    setTriageFlash(null);
    setPlacedCelebrationIds([]);
    setDeskAssignments({});
    setSelectedEmpId(null);
    setDragEmpId(null);
    setSeatingErrorDesks([]);
    setMicGain(seed % 2 === 0 ? 28 : 92);
    setProjectorFocus(seed % 2 === 0 ? 20 : 96);
    setSlideOrder([]);
    setExpenseStamps({});
    setPmsStamps({});
    setPmsPopId(null);
    setLdAssignments({});
    setSelectedLdEmpId(null);
    setSelectedLdCourseId(null);
    setDragLdCourseId(null);
    setLdErrorEmpIds([]);
    setSelectedExitReason(null);
    setExitChecks([false, false, false]);
    setItAssetsCollected({laptop: false, badge: false});
    setPlacedHubZones({});
    setSelectedHubItemId(null);
    setSelectedHubZoneId(null);
    setDragHubItemId(null);
    setReimbStamps({});
    setReimbPopId(null);
  };

  // SHARED COMPLETION DISPATCHER
  const triggerStampAndFinish = (
    shortlistedCandidate?: CandidateProfile,
    heavySeal = false,
    extras?: {
      bonusDelta?: KpiDelta;
      celebrationConfetti?: boolean;
      customFloatingText?: string;
      bannerToast?: string;
      fanfare?: boolean;
    },
  ) => {
    if (finalStamped) return;
    setFinalStamped(true);
    const lockedByMistake = isHardMode && (miniGameMistake || effectiveTimedOut);
    if (lockedByMistake) {
      gameAudio.playConfirmSelect();
    } else if (extras?.fanfare) {
      gameAudio.playVictoryFanfare();
    } else if (heavySeal) {
      gameAudio.playShieldBlock();
      gameAudio.playPowerupChime();
    } else {
      gameAudio.playMeleePunch();
      gameAudio.playPowerupChime();
    }
    const accuracyScore = lockedByMistake
      ? 0
      : Math.max(0.65, 1 - mistakes * 0.1);
    window.setTimeout(() => {
      onComplete({
        accuracyScore,
        shortlistedCandidate,
        bonusDelta: lockedByMistake ? undefined : extras?.bonusDelta,
        celebrationConfetti: lockedByMistake
          ? false
          : extras?.celebrationConfetti,
        customFloatingText: lockedByMistake
          ? undefined
          : extras?.customFloatingText,
        bannerToast: lockedByMistake ? undefined : extras?.bannerToast,
        miniGameMistake: lockedByMistake,
      });
    }, 640);
  };

  // MINI-GAME 20 HANDLER: L&D COURSE ASSIGN / SWAP / AUTO-COMPLETE
  const assignLdCourseToEmployee = (empId: string, courseId: LdCourseId) => {
    if (finalStamped || inputsBlockedByTimeout) return;
    setLdErrorEmpIds([]);

    const targetEmp = ldBoard.employees.find((e) => e.id === empId);
    const next: Record<string, LdCourseId> = {...ldAssignments};
    let prevOwner: string | null = null;
    for (const [eId, cId] of Object.entries(next)) {
      if (cId === courseId) prevOwner = eId;
    }
    const existingCourseOnTarget = next[empId];
    if (prevOwner && prevOwner !== empId) {
      if (existingCourseOnTarget) {
        next[prevOwner] = existingCourseOnTarget; // Instant swap!
      } else {
        delete next[prevOwner];
      }
    }
    next[empId] = courseId;

    setLdAssignments(next);
    setSelectedLdEmpId(null);
    setSelectedLdCourseId(null);
    setDragLdCourseId(null);

    const isDirectWrongCourse =
      Boolean(targetEmp) && targetEmp?.expectedCourseId !== courseId;

    const allAssigned = ldBoard.employees.every((e) => Boolean(next[e.id]));
    if (allAssigned) {
      const wrong = ldBoard.employees
        .filter((e) => next[e.id] !== e.expectedCourseId)
        .map((e) => e.id);
      if (wrong.length === 0) {
        gameAudio.playCoinPickup();
        setFeedback({
          text: '4/4 Skill & Tech Courses Perfectly Matched! Enrolling Staff...',
          good: true,
        });
        triggerStampAndFinish(undefined, false, {
          bannerToast: 'L&D Skill Training Assigned — 4 Staff Enrolled!',
        });
      } else {
        setLdErrorEmpIds(wrong);
        flagHardModeMistake(
          `${wrong.length} employee${wrong.length === 1 ? '' : 's'} need a different course — tap or drag to swap red cards!`,
        );
      }
    } else if (isHardMode && isDirectWrongCourse && targetEmp) {
      setLdErrorEmpIds([empId]);
      flagHardModeMistake(
        `Wrong course for ${targetEmp.name} (${targetEmp.needTag}) — reassign to match their need!`,
      );
    } else {
      gameAudio.playFootstepStone();
    }
  };

  // MINI-GAME 14 HANDLER: INBOX TRIAGE SORT
  const handleTriageSort = (chosenBin: TriageBin) => {
    if (!currentInboxDoc || finalStamped || inputsBlockedByTimeout) return;
    if (currentInboxDoc.correctBin === chosenBin) {
      const nextStreak = triageStreak + 1;
      const nextMax = Math.max(triageMaxStreak, nextStreak);
      setTriageStreak(nextStreak);
      setTriageMaxStreak(nextMax);
      setTriageFlash('good');
      gameAudio.playMeleePunch();
      gameAudio.playCoinPickup();
      if (nextStreak >= 2) {
        gameAudio.playTone({
          type: 'triangle',
          freq: 520 + nextStreak * 65,
          freqTo: 740 + nextStreak * 80,
          dur: 0.08,
          gain: 0.06,
        });
      }
      window.setTimeout(() => setTriageFlash(null), 240);

      const nextIdx = triageIndex + 1;
      if (nextIdx >= inboxDocs.length) {
        setTriageIndex(nextIdx);
        setFeedback({
          text: isZeroRewardLocked
            ? '✓ Inbox Cleared (0 Reward — Clear Only)!'
            : nextMax >= 5
              ? `Inbox Cleared! 🔥 ${nextMax}x Max Streak Bonus (+2% Trust)!`
              : `All 6 documents triaged cleanly!`,
          good: true,
        });
        triggerStampAndFinish(undefined, false, {
          bonusDelta:
            !isZeroRewardLocked && nextMax >= 5
              ? {happiness: 0, budget: 0, trust: 2}
              : undefined,
        });
      } else {
        setTriageIndex(nextIdx);
        setFeedback({
          text: `Stamped "${currentInboxDoc.title}" cleanly! ${
            nextStreak >= 2 ? `🔥 ${nextStreak}x Streak!` : '✓'
          }`,
          good: true,
        });
      }
    } else {
      setTriageStreak(0);
      setTriageFlash('bad');
      window.setTimeout(() => setTriageFlash(null), 320);
      flagHardModeMistake(`Wrong tray! ${currentInboxDoc.ruleHint}`);
    }
  };

  // MINI-GAME 22 HANDLER: EMPLOYEE ENGAGEMENT HUB SPATIAL PLACEMENT
  const tryPlaceEngagementItem = (
    itemId: EngagementItemId,
    zoneId: EngagementZoneId,
  ) => {
    if (finalStamped || inputsBlockedByTimeout) return;
    if (placedHubZones[zoneId] || placedHubItemIds.has(itemId)) return;
    const zone = ENGAGEMENT_ZONES.find((z) => z.id === zoneId);
    const item = engagementSupplyTray.find((i) => i.id === itemId);
    if (!zone || !item) return;

    if (zone.expectedItemId === itemId) {
      const nextPlaced = {...placedHubZones, [zoneId]: itemId};
      setPlacedHubZones(nextPlaced);
      setSelectedHubItemId(null);
      setSelectedHubZoneId(null);
      setDragHubItemId(null);
      gameAudio.playFootstepStone();
      gameAudio.playCoinPickup();
      const count = Object.keys(nextPlaced).length;
      if (count === ENGAGEMENT_ZONES.length) {
        setFeedback({
          text: isZeroRewardLocked
            ? `✓ ${engagementTheme.title} Cleared (0 Reward — Clear Only)!`
            : `🎉 ${engagementTheme.title} Ready! Launching Confetti & +8% Employee Happiness!`,
          good: true,
        });
        triggerStampAndFinish(undefined, false, {
          celebrationConfetti: !isZeroRewardLocked,
          customFloatingText: isZeroRewardLocked ? undefined : '+8% Happy',
          fanfare: !isZeroRewardLocked,
          bannerToast: isZeroRewardLocked
            ? undefined
            : `${engagementTheme.title} Complete! Employee Happiness +8%!`,
        });
      } else {
        setFeedback({
          text: `Snapped ${item.shortLabel} onto ${zone.zoneLabel}! (${count}/4 zones ready) ✓`,
          good: true,
        });
      }
    } else {
      const correctZone = ENGAGEMENT_ZONES.find(
        (z) => z.expectedItemId === itemId,
      );
      flagHardModeMistake(
        `${item.shortLabel} doesn’t belong on ${zone.zoneLabel} — place it on the ${correctZone?.zoneLabel ?? 'matching zone'}!`,
      );
      setSelectedHubZoneId(null);
      setDragHubItemId(null);
    }
  };

  // MINI-GAME 15 HANDLER: TEAM CELEBRATION ORDERED PLACEMENT
  const handlePlaceCelebrationItem = (item: CelebrationItem) => {
    if (finalStamped || inputsBlockedByTimeout) return;
    if (placedCelebrationIds.includes(item.id)) return;
    if (!nextCelebrationItem) return;

    if (item.id === nextCelebrationItem.id) {
      const nextPlaced = [...placedCelebrationIds, item.id];
      setPlacedCelebrationIds(nextPlaced);
      gameAudio.playFootstepStone();
      gameAudio.playCoinPickup();
      if (nextPlaced.length === CELEBRATION_SEQUENCE.length) {
        setFeedback({
          text: isZeroRewardLocked
            ? '✓ Celebration Setup Cleared (0 Reward — Clear Only)!'
            : '🎉 Celebration Table Complete! Launching Confetti & +6% Happiness!',
          good: true,
        });
        triggerStampAndFinish(undefined, false, {
          celebrationConfetti: !isZeroRewardLocked,
          customFloatingText: isZeroRewardLocked ? undefined : '+6% Happy',
          fanfare: !isZeroRewardLocked,
        });
      } else {
        const upcoming = CELEBRATION_SEQUENCE[nextPlaced.length];
        setFeedback({
          text: `Placed #${item.order} ${item.label}! Next up: #${upcoming.order} ${upcoming.label}.`,
          good: true,
        });
      }
    } else {
      flagHardModeMistake(
        `Out of order! Place #${nextCelebrationItem.order} ${nextCelebrationItem.label} first (${nextCelebrationItem.slotHint}).`,
      );
    }
  };

  // MINI-GAME 16 HANDLER: SMART SEATING ASSIGN / SWAP / CONFIRM
  const assignEmployeeToDesk = (empId: string, deskId: SmartDeskZoneId) => {
    if (finalStamped || inputsBlockedByTimeout) return;
    setSeatingErrorDesks([]);
    const emp = seatingEmployees.find((e) => e.id === empId);
    const next: Partial<Record<SmartDeskZoneId, string>> = {...deskAssignments};
    let prevDeskOfEmp: SmartDeskZoneId | null = null;
    for (const d of SMART_DESKS) {
      if (next[d.id] === empId) prevDeskOfEmp = d.id;
    }
    const existingAtTarget = next[deskId];
    if (prevDeskOfEmp) {
      if (existingAtTarget && existingAtTarget !== empId) {
        next[prevDeskOfEmp] = existingAtTarget; // Instant swap!
      } else {
        delete next[prevDeskOfEmp];
      }
    }
    next[deskId] = empId;
    setDeskAssignments(next);
    setSelectedEmpId(null);
    setDragEmpId(null);

    if (isHardMode && emp && emp.preferredDesk !== deskId) {
      setSeatingErrorDesks([deskId]);
      flagHardModeMistake(
        `Wrong desk for ${emp.name} (${emp.prefTag}) — move them to their preferred zone!`,
      );
    } else {
      gameAudio.playFootstepStone();
    }
  };

  const handleConfirmSmartSeating = () => {
    if (finalStamped || inputsBlockedByTimeout) return;
    if (!allFourSeated) {
      if (isHardMode) {
        flagHardModeMistake(
          'Assign all 4 employees to their preferred desks before confirming!',
        );
      }
      return;
    }
    const wrongDesks: SmartDeskZoneId[] = [];
    for (const desk of SMART_DESKS) {
      const empId = deskAssignments[desk.id];
      const emp = seatingEmployees.find((e) => e.id === empId);
      if (!emp || emp.preferredDesk !== desk.id) {
        wrongDesks.push(desk.id);
      }
    }
    if (wrongDesks.length === 0) {
      setSeatingErrorDesks([]);
      setFeedback({
        text: '4/4 Perfect Floor-Plan Match! Everyone loves their workspace! ✓',
        good: true,
      });
      triggerStampAndFinish();
    } else {
      setSeatingErrorDesks(wrongDesks);
      flagHardModeMistake(
        `${wrongDesks.length} desk${wrongDesks.length === 1 ? '' : 's'} don’t match preferences yet — tap or drag to swap red seats!`,
      );
    }
  };

  // Derived checks
  const candidates: readonly CandidateProfile[] = payload.candidates ?? [];
  const matchingCandidate = candidates.find((c) => c.matchesCriteria);
  const shortlistedList = candidates.filter(
    (c) => atsStamps[c.id] === 'shortlist',
  );
  const allAtsStamped =
    candidates.length > 0 && candidates.every((c) => Boolean(atsStamps[c.id]));
  const atsCorrectlyDone =
    allAtsStamped &&
    shortlistedList.length === 1 &&
    shortlistedList[0]?.matchesCriteria === true;

  const interviewAllChecked = interviewChecks.every(Boolean);
  const isBadgeAligned = Math.abs(alignOffset) <= 5;
  const isBioSynced = biometricsPct >= 100;
  const badgeReady = isBadgeAligned && isBioSynced;

  const mediationBalanced =
    workloadSplit >= 45 &&
    workloadSplit <= 55 &&
    shiftEquity >= 45 &&
    shiftEquity <= 55;

  const KIT_ITEMS = [
    {
      id: 'laptop',
      label: 'Work Laptop',
      img: 'assets/images/item_laptop.png',
      emoji: '💻',
    },
    {id: 'badge', label: 'ID Badge Blank', img: null, emoji: '🪪'},
    {id: 'access', label: 'Floor Access Card', img: null, emoji: '🔑'},
    {
      id: 'swag',
      label: 'Welcome Swag Kit',
      img: 'assets/images/item_welcome_kit.png',
      emoji: '🎁',
    },
  ];

  const stationBadgeLabel: Record<TactileStationKind, string> = {
    ats_screen: 'HR ATS Terminal • Resume Stamping',
    interview_card: 'HR Interview Room • Assessment Card',
    it_kit_badge:
      itMode === 'badge_only'
        ? 'ID Badge Printer Station'
        : itMode === 'kit_only'
          ? 'Onboarding Kit Packing Tray'
          : 'IT Pickup Desk • Kit & Badge Station',
    payroll_reconcile: `Finance Payroll Terminal • ${totalMismatches} Mismatches`,
    mediation_slider: 'HR Mediation Room • Fairness Sliders',
    retention_builder: 'Retention Offer Builder • Budget Cap',
    chro_policy_seal: 'Executive Boardroom • CHRO Policy Seal',
    folder_sort: 'HR Archive • Alphabetical Folder Sorting',
    schedule_clash: 'Interview Calendar • Clash Fixer',
    leave_balancer: 'HRIS Roster • Leave Calendar Balancer',
    comp_band: 'Total Rewards • Comp Band Rebalancer',
    dept_restructure: 'Boardroom Strategy • Dept Restructuring',
    checklist_stamp:
      payload.stationSubtitle ?? 'HR Operations • 3-Step Verification Stamp',
    inbox_triage: 'HR ATS Terminal • 40s Rapid Inbox Triage',
    team_celebration: 'HR Wing Event Board • 45s Team Celebration Setup',
    engagement_hub: `${engagementTheme.title} • 50s Event Setup Board`,
    reimbursement_inspector:
      'Finance Payroll Terminal • 45s Bill vs. No-Bill Inspector',
    smart_seating: 'Floor-Plan Grid • 50s Smart Seating Puzzle',
    townhall_prep: 'Executive Boardroom • 45s Townhall Control Deck',
    expense_inspector: 'Finance Payroll Terminal • 45s Expense Inspector',
    pms_review: 'HR ATS Terminal • 50s PMS Performance Review Desk',
    ld_course_assigner: 'L&D Learning Hub • 45s Skill & Tech Course Assigner',
    exit_interview: 'Exit Offboarding Step 1/3 • HR Interview Room',
    exit_it_assets: 'Exit Offboarding Step 2/3 • IT Pickup Desk',
    exit_finance_settlement:
      'Exit Offboarding Step 3/3 • Finance Payroll Terminal',
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={44}
      layout="fill"
      backdropClassName="bg-[#071820]/86 backdrop-blur-sm">
      <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
        <div className="relative m-auto w-[95vw] sm:w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col bg-[#fdfaf2] text-[#12222c] border-2 border-[#14967f] rounded-2xl p-3.5 sm:p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
          {/* Header + Reusable Top-Right Digital Mini-Game Countdown Timer */}
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-[#102a36] text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                  {stationBadgeLabel[kind]}
                </span>
                {showPendingBadge && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 border border-amber-300 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                    ⚠ PENDING (OVERDUE) • 0 REWARD
                  </span>
                )}
                {isHardMode && isPendingOverdue && !miniGameMistake && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 border border-amber-300 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                    ⚠ PENDING (OVERDUE) • 0 REWARD
                  </span>
                )}
              </div>
              <h2
                className="text-base sm:text-xl font-extrabold text-[#102a36] mt-0.5 leading-snug whitespace-normal break-words"
                style={{fontFamily: THEME.displayFont}}>
                {title}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
              {hasModalTimer && (
                <PopupTimerPill
                  timeLeft={effectiveTimeLeft}
                  maxTime={modalTimerSec}
                />
              )}

              {!finalStamped && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onClose();
                  }}
                  aria-label="Close station"
                  className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 shrink-0 min-w-[42px] min-h-[42px] flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Hard Mode Red Timeout Banner (Triple -10% Penalty) + Prominent Mistake Badge */}
          {isHardMode && effectiveTimedOut && !finalStamped && (
            <HardModeTimeoutBanner onRetry={handleRetryTimedMiniGame} />
          )}
          {isHardMode && miniGameMistake && <HardModeMistakeBadge />}

          {feedback && (
            <div
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                feedback.good
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-rose-50 border-rose-400 text-rose-900'
              }`}>
              {feedback.text}
            </div>
          )}

          {/* ============================================================= */}
          {/* 1. HR ATS TERMINAL — RESUME SCREENING                         */}
          {/* ============================================================= */}
          {kind === 'ats_screen' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Stamp <strong className="text-emerald-300">SHORTLIST</strong>{' '}
                  on the matching candidate &amp;{' '}
                  <strong className="text-rose-300">PASS</strong> on others:
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                  {payload.criteriaLabel ?? 'Match Role Requirements'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {candidates.map((cand) => {
                  const stamp = atsStamps[cand.id];
                  return (
                    <div
                      key={cand.id}
                      className={`relative rounded-xl border-2 p-2.5 flex flex-col gap-1.5 transition-all bg-white ${
                        stamp === 'shortlist'
                          ? 'border-emerald-500 bg-emerald-50/70 shadow-md'
                          : stamp === 'pass'
                            ? 'border-rose-400 bg-rose-50/50 opacity-85'
                            : 'border-[#d9ceb6]'
                      }`}>
                      {stamp && (
                        <div
                          className={`pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded border-2 font-black text-[10px] tracking-widest uppercase -rotate-12 shadow-sm ${
                            stamp === 'shortlist'
                              ? 'border-emerald-700 text-emerald-800 bg-emerald-100/95'
                              : 'border-rose-700 text-rose-800 bg-rose-100/95'
                          }`}
                          style={{fontFamily: THEME.displayFont}}>
                          {stamp === 'shortlist' ? 'SHORTLISTED' : 'PASSED'}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <SpriteAvatar
                          spriteId={cand.spriteId}
                          characterId={cand.characterId}
                          size={46}
                        />
                        <div className="min-w-0">
                          <div
                            className="text-xs sm:text-sm font-extrabold text-[#102a36] truncate"
                            style={{fontFamily: THEME.displayFont}}>
                            {cand.name}
                          </div>
                          <span className="inline-block px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-[#102a36] text-[10px] font-extrabold">
                            {cand.experienceLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {cand.skills.map((sk) => (
                          <span
                            key={sk}
                            className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                            {sk}
                          </span>
                        ))}
                      </div>
                      <p className="text-[10.5px] text-slate-600 leading-snug">
                        {cand.note}
                      </p>

                      <div className="mt-auto pt-1 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playMeleePunch();
                            setAtsStamps((prev) => ({
                              ...prev,
                              [cand.id]: 'shortlist',
                            }));
                            if (cand.matchesCriteria) {
                              gameAudio.playCoinPickup();
                              setFeedback({
                                text: `Great eye! ${cand.name} matches all role criteria.`,
                                good: true,
                              });
                            } else {
                              if (isHardMode) {
                                onCriticalMistake?.(
                                  'budget',
                                  'Wrong ATS Hiring Decision',
                                );
                              }
                              flagHardModeMistake(
                                `${cand.name} misses criteria (${cand.note}). Click PASS to fix!${isHardMode ? ' (-20% Budget Hard Mode Penalty!)' : ''}`,
                              );
                            }
                          }}
                          className={`min-h-[42px] px-1.5 py-1 rounded-lg font-black text-[11px] transition-all ${
                            stamp === 'shortlist'
                              ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}>
                          SHORTLIST
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playMeleePunch();
                            setAtsStamps((prev) => ({
                              ...prev,
                              [cand.id]: 'pass',
                            }));
                            if (!cand.matchesCriteria) {
                              gameAudio.playFootstepStone();
                              setFeedback({
                                text: `Passed ${cand.name} cleanly.`,
                                good: true,
                              });
                            } else {
                              if (isHardMode) {
                                onCriticalMistake?.(
                                  'budget',
                                  'Wrong ATS Hiring Decision',
                                );
                              }
                              flagHardModeMistake(
                                `${cand.name} matches the role! Stamp SHORTLIST instead.${isHardMode ? ' (-20% Budget Hard Mode Penalty!)' : ''}`,
                              );
                            }
                          }}
                          className={`min-h-[42px] px-1.5 py-1 rounded-lg font-black text-[11px] transition-all ${
                            stamp === 'pass'
                              ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                              : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}>
                          PASS
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!atsCorrectlyDone && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!atsCorrectlyDone) {
                    flagHardModeMistake(
                      'Stamp SHORTLIST on the matching candidate and PASS on others first!',
                    );
                    return;
                  }
                  triggerStampAndFinish(matchingCandidate);
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-extrabold text-sm sm:text-base shadow-lg transition-all ${
                  atsCorrectlyDone
                    ? 'bg-[#14967f] hover:bg-[#0f7d6a] text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ INVITE SENT TO RECEPTION!'
                  : atsCorrectlyDone
                    ? `Invite ${matchingCandidate?.name} to Reception Lobby →`
                    : 'Stamp SHORTLIST on the matching candidate & PASS on others'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 2. HR INTERVIEW ROOM — ASSESSMENT CARD                        */}
          {/* ============================================================= */}
          {kind === 'interview_card' && (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={58}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className="text-base sm:text-lg font-extrabold text-amber-300 truncate"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold">
                    Candidate for: {payload.subjectRole}
                  </div>
                </div>
                {finalStamped && (
                  <div className="px-3 py-1 rounded-lg border-4 border-emerald-400 text-emerald-300 font-black text-sm uppercase -rotate-6">
                    HIRE APPROVED
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      idx: 0 as const,
                      label: 'Role Skills',
                      btnText: '1. Verify Role Work Sample',
                      pct: interviewChecks[0] ? 95 : 28,
                    },
                    {
                      idx: 1 as const,
                      label: 'Culture Fit',
                      btnText: '2. Run Team Values Check',
                      pct: interviewChecks[1] ? 92 : 24,
                    },
                    {
                      idx: 2 as const,
                      label: 'Communication',
                      btnText: '3. Align Start Date & Goals',
                      pct: interviewChecks[2] ? 96 : 30,
                    },
                  ] as const
                ).map((item) => {
                  const done = interviewChecks[item.idx];
                  return (
                    <div
                      key={item.label}
                      className={`rounded-xl border-2 p-2.5 flex flex-col gap-2 ${
                        done
                          ? 'bg-emerald-50 border-emerald-500'
                          : 'bg-white border-[#d9ceb6]'
                      }`}>
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#102a36]">
                        <span>{item.label}</span>
                        <span
                          className={
                            done ? 'text-emerald-700' : 'text-amber-600'
                          }>
                          {item.pct}%
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            done ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                          style={{width: `${item.pct}%`}}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => {
                          gameAudio.playFootstepStone();
                          gameAudio.playCoinPickup();
                          setInterviewChecks((prev) => {
                            const copy: [boolean, boolean, boolean] = [
                              prev[0],
                              prev[1],
                              prev[2],
                            ];
                            copy[item.idx] = true;
                            return copy;
                          });
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                          done
                            ? 'bg-emerald-600 text-white cursor-default'
                            : 'bg-[#102a36] hover:bg-[#193d4e] text-amber-300'
                        }`}>
                        {done ? '✓ Checked' : item.btnText}
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!interviewAllChecked && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!interviewAllChecked) {
                    flagHardModeMistake(
                      'Complete all 3 interview check-ins before stamping APPROVE HIRE!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[52px] px-4 py-3 rounded-xl font-black text-base tracking-wide uppercase shadow-xl border-2 transition-all ${
                  interviewAllChecked
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-900'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700 border-slate-400'
                      : 'bg-slate-300 text-slate-600 border-slate-400 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: HIRE APPROVED!'
                  : interviewAllChecked
                    ? 'SLAM STAMP: APPROVE HIRE →'
                    : 'Complete all 3 interview check-ins to unlock APPROVE HIRE'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 3. IT PICKUP DESK — KIT PACKING & ID BADGE PRINTER            */}
          {/* ============================================================= */}
          {kind === 'it_kit_badge' && (
            <>
              {itMode === 'both' && (
                <div className="grid grid-cols-2 gap-2 text-xs font-extrabold">
                  <div
                    className={`px-3 py-1.5 rounded-lg border text-center ${
                      itPhase === 'pack'
                        ? 'bg-[#102a36] text-amber-300 border-amber-400'
                        : 'bg-emerald-100 text-emerald-900 border-emerald-400'
                    }`}>
                    Phase 1: Pack 4-Item Kit{' '}
                    {itPhase === 'badge' ? '✓' : `(${packedItems.length}/4)`}
                  </div>
                  <div
                    className={`px-3 py-1.5 rounded-lg border text-center ${
                      itPhase === 'badge'
                        ? 'bg-[#102a36] text-amber-300 border-amber-400'
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}>
                    Phase 2: ID Badge Printer
                  </div>
                </div>
              )}

              {itPhase === 'pack' && (
                <div className="flex flex-col gap-2.5">
                  <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold">
                    Tap all <strong>4 onboarding items</strong> to snap them
                    into {payload.subjectName}&rsquo;s Day-1 Welcome Box:
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {KIT_ITEMS.map((item) => {
                      const packed = packedItems.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={packed}
                          onClick={() => {
                            gameAudio.playFootstepStone();
                            const next = [...packedItems, item.id];
                            setPackedItems(next);
                            if (next.length === 4) {
                              gameAudio.playCoinPickup();
                              setFeedback({
                                text: 'All 4 Day-1 items packed cleanly into the box!',
                                good: true,
                              });
                            }
                          }}
                          className={`min-h-[84px] p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                            packed
                              ? 'bg-emerald-100 border-emerald-500 text-emerald-900 scale-95 opacity-80'
                              : 'bg-white hover:bg-amber-50 border-[#d9ceb6] hover:border-amber-500 shadow-sm'
                          }`}>
                          {item.img ? (
                            <img
                              src={item.img}
                              alt={item.label}
                              className="w-10 h-10 object-contain"
                            />
                          ) : (
                            <span className="text-2xl leading-none">
                              {item.emoji}
                            </span>
                          )}
                          <span className="text-[11px] font-extrabold text-center leading-tight">
                            {packed ? `✓ ${item.label}` : item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={(packedItems.length < 4 && !isHardMode) || finalStamped}
                    onClick={() => {
                      if (packedItems.length < 4) {
                        flagHardModeMistake(
                          'Pack all 4 Day-1 onboarding items before sealing or advancing!',
                        );
                        return;
                      }
                      if (itMode === 'kit_only') {
                        triggerStampAndFinish();
                      } else {
                        gameAudio.playConfirmSelect();
                        setFeedback(null);
                        setItPhase('badge');
                      }
                    }}
                    className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-extrabold text-sm sm:text-base shadow-lg ${
                      packedItems.length >= 4
                        ? 'bg-[#14967f] hover:bg-[#0f7d6a] text-white'
                        : isHardMode
                          ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                          : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                    }`}>
                    {itMode === 'kit_only'
                      ? finalStamped
                        ? '✓ KIT SEALED!'
                        : 'SEAL & HAND OVER KIT →'
                      : 'Proceed to ID Badge Printer →'}
                  </button>
                </div>
              )}

              {itPhase === 'badge' && (
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-white p-3 rounded-xl border-2 border-[#d9ceb6]">
                    <div className="rounded-xl border-2 border-[#102a36] bg-gradient-to-br from-[#102a36] to-[#174152] text-white p-3 flex flex-col items-center gap-2 shadow-inner">
                      <div className="w-full flex items-center justify-between text-[10px] font-black tracking-wider uppercase text-amber-300">
                        <span>CORPORATE ID BADGE</span>
                        <span>HQ ACCESS</span>
                      </div>

                      <div className="relative w-28 h-24 rounded-xl bg-sky-950/80 border-2 border-slate-500 flex items-center justify-center overflow-hidden">
                        <SpriteAvatar
                          spriteId={payload.subjectSpriteId}
                          characterId={payload.subjectCharacterId}
                          size={72}
                          offsetX={alignOffset}
                          className="border-white/70"
                        />
                        <div
                          className={`pointer-events-none absolute inset-y-1.5 left-1/2 -translate-x-1/2 w-[74px] rounded-full border-2 border-dashed transition-colors ${
                            isBadgeAligned
                              ? 'border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]'
                              : 'border-amber-400/80'
                          }`}
                        />
                      </div>

                      <div className="text-center">
                        <div
                          className="text-sm font-extrabold text-white"
                          style={{fontFamily: THEME.displayFont}}>
                          {payload.subjectName}
                        </div>
                        <div className="text-[10.5px] font-semibold text-teal-200">
                          {payload.subjectRole}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span className="text-[#102a36]">
                            1. Center Photo in Reticle
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] ${
                              isBadgeAligned
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}>
                            {isBadgeAligned ? 'Aligned ✓' : `Offset ${alignOffset}px`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          step={2}
                          value={alignOffset}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setAlignOffset(val);
                            if (Math.abs(val) <= 5) {
                              gameAudio.playHoverMicroTone();
                            } else {
                              gameAudio.playCrispClick();
                            }
                          }}
                          className="w-full hr-touch-slider cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span className="text-[#102a36]">
                            2. Sync Biometrics
                          </span>
                          <span
                            className={
                              isBioSynced ? 'text-emerald-700' : 'text-sky-700'
                            }>
                            {biometricsPct}%
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-100 ${
                              isBioSynced ? 'bg-emerald-500' : 'bg-sky-500'
                            }`}
                            style={{width: `${biometricsPct}%`}}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={isBioSynced}
                          onPointerDown={() => {
                            if (isBioSynced) return;
                            gameAudio.playHoverMicroTone();
                            setBioHolding(true);
                          }}
                          onPointerUp={() => setBioHolding(false)}
                          onPointerCancel={() => setBioHolding(false)}
                          onPointerLeave={() => setBioHolding(false)}
                          onClick={() => {
                            if (isBioSynced) return;
                            setBiometricsPct((p) => {
                              const n = Math.min(100, p + 34);
                              if (n === 100) gameAudio.playCoinPickup();
                              else gameAudio.playCrispClick();
                              return n;
                            });
                          }}
                          className={`min-h-[46px] px-3 py-2 rounded-xl font-extrabold text-xs border-2 transition-colors ${
                            isBioSynced
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-sky-700 hover:bg-sky-600 border-sky-900 text-white'
                          }`}>
                          {isBioSynced
                            ? '✓ Biometrics Synced'
                            : 'Hold or Tap to Sync Biometrics'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={(!badgeReady && !isHardMode) || finalStamped}
                    onClick={() => {
                      if (!badgeReady) {
                        flagHardModeMistake(
                          'Align photo inside the green reticle and sync Biometrics to 100% before printing!',
                        );
                        return;
                      }
                      triggerStampAndFinish();
                    }}
                    className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                      badgeReady
                        ? 'bg-[#14967f] hover:bg-[#0f7d6a] text-white'
                        : isHardMode
                          ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                          : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                    }`}>
                    {finalStamped
                      ? '✓ BADGE PRINTED & ACTIVATED!'
                      : badgeReady
                        ? 'PRINT BADGE →'
                        : 'Align portrait inside green reticle & Sync Biometrics'}
                  </button>
                </div>
              )}
            </>
          )}

          {/* ============================================================= */}
          {/* 4. FINANCE PAYROLL TERMINAL — MULTI-MISMATCH RECONCILER (3x)  */}
          {/* ============================================================= */}
          {kind === 'payroll_reconcile' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Click all <strong>{totalMismatches} mismatched Payroll Payout cells</strong>{' '}
                  (where Payout &lt; Timesheet) to fix overtime, then stamp{' '}
                  <strong className="text-emerald-300">APPROVED</strong>!
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    payrollAllFixed
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-amber-400 text-slate-950'
                  }`}>
                  Fixed: {fixedPayrollIds.length}/{totalMismatches}
                </span>
              </div>

              <div className="w-full overflow-x-auto rounded-xl border-2 border-[#d9ceb6] bg-white">
                <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                  <thead>
                    <tr className="bg-[#102a36] text-amber-200 font-extrabold">
                      <th className="py-2 px-2.5">Employee</th>
                      <th className="py-2 px-2 text-right">Reg</th>
                      <th className="py-2 px-2 text-right">OT</th>
                      <th className="py-2 px-2 text-right">Timesheet</th>
                      <th className="py-2 px-2.5 text-right">Payroll Payout</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollRows.map((row) => {
                      const fixed = fixedPayrollIds.includes(row.id);
                      const shownPayout = fixed
                        ? row.timesheetTotal
                        : row.payrollPayout;
                      return (
                        <tr
                          key={row.id}
                          className={`border-t border-[#e8dfd0] ${
                            fixed ? 'bg-emerald-50' : ''
                          }`}>
                          <td className="py-1.5 px-2.5 font-extrabold text-[#102a36]">
                            <div>{row.name}</div>
                            <div className="text-[10px] font-medium text-slate-500">
                              {row.role} ({row.hourlyRate} pts/hr)
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums font-semibold">
                            {row.regHrs}h
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums font-bold text-amber-700">
                            +{row.otHrs}h
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums font-extrabold text-[#102a36]">
                            {row.timesheetTotal.toLocaleString()} pts
                          </td>
                          <td className="py-1.5 px-2 text-right">
                            <button
                              type="button"
                              disabled={fixed || payrollAllFixed}
                              onClick={() => {
                                if (row.isMismatch && !fixed) {
                                  gameAudio.playCoinPickup();
                                  const next = [...fixedPayrollIds, row.id];
                                  setFixedPayrollIds(next);
                                  setFeedback({
                                    text:
                                      next.length >= totalMismatches
                                        ? `All ${totalMismatches} overtime entries reconciled! Slam APPROVED!`
                                        : `Fixed ${row.name}'s +${row.otHrs}h overtime! (${next.length}/${totalMismatches})`,
                                    good: true,
                                  });
                                } else {
                                  flagHardModeMistake(
                                    `${row.name}'s payout already matches (${row.timesheetTotal.toLocaleString()} pts) — pick cells where Payout < Timesheet!`,
                                  );
                                }
                              }}
                              className={`min-h-[42px] px-2.5 py-1 rounded-lg font-extrabold tabular-nums transition-all border ${
                                fixed
                                  ? 'bg-emerald-600 border-emerald-700 text-white'
                                  : row.isMismatch
                                    ? 'bg-amber-50 hover:bg-amber-200 border-amber-400 text-rose-700'
                                    : 'bg-slate-50 hover:bg-slate-200 border-slate-300 text-[#102a36]'
                              }`}>
                              {shownPayout.toLocaleString()} pts{' '}
                              {fixed ? '✓' : ''}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                disabled={(!payrollAllFixed && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!payrollAllFixed) {
                    flagHardModeMistake(
                      'Reconcile all mismatched Payroll Payout cells before stamping APPROVED!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  payrollAllFixed
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: PAYROLL APPROVED!'
                  : payrollAllFixed
                    ? 'SLAM STAMP: APPROVED →'
                    : `Reconcile ${totalMismatches - fixedPayrollIds.length} more mismatched entry above`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 5. MEDIATION ROOM — FAIRNESS SLIDERS                          */}
          {/* ============================================================= */}
          {kind === 'mediation_slider' && (
            <>
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#102a36] text-white">
                <div className="flex items-center gap-2">
                  <SpriteAvatar
                    spriteId={payload.subjectSpriteId}
                    characterId={payload.subjectCharacterId}
                    size={46}
                  />
                  <div className="text-xs font-extrabold">
                    {payload.subjectName}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  Target: 45%–55% Green Zone
                </span>
                <div className="flex items-center gap-2">
                  <div className="text-xs font-extrabold text-right">
                    {payload.partnerName ?? 'Peer Teammate'}
                  </div>
                  <SpriteAvatar
                    spriteId={payload.partnerSpriteId ?? 'npc_tech_male'}
                    characterId={payload.partnerCharacterId}
                    size={46}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 bg-white p-3.5 rounded-xl border-2 border-[#d9ceb6]">
                {(
                  [
                    {
                      label: 'Workload Allocation Split',
                      value: workloadSplit,
                      setValue: setWorkloadSplit,
                    },
                    {
                      label: 'Weekend / On-Call Shift Equity',
                      value: shiftEquity,
                      setValue: setShiftEquity,
                    },
                  ] as const
                ).map((sl) => {
                  const ok = sl.value >= 45 && sl.value <= 55;
                  return (
                    <div key={sl.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                        <span className="text-[#102a36]">{sl.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                            ok
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                          {sl.value}% / {100 - sl.value}%{' '}
                          {ok ? 'Balanced ✓' : 'Uneven!'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        step={1}
                        disabled={finalStamped}
                        value={sl.value}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          sl.setValue(v);
                          if (v >= 45 && v <= 55) gameAudio.playHoverMicroTone();
                          else gameAudio.playCrispClick();
                        }}
                        className="w-full hr-touch-slider cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!mediationBalanced && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!mediationBalanced) {
                    flagHardModeMistake(
                      'Both sliders must be inside the 45%–55% green balanced zone before stamping!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  mediationBalanced
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: MEDIATION RESOLVED!'
                  : mediationBalanced
                    ? 'SLAM STAMP: MEDIATION RESOLVED →'
                    : 'Slide both meters into the 45%–55% balanced green zone'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 6. STAR EMPLOYEE RETENTION BUILDER                            */}
          {/* ============================================================= */}
          {kind === 'retention_builder' && (
            <>
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={50}
                />
                <div className="flex-1 min-w-0">
                  <div
                    className="text-sm sm:text-base font-extrabold text-amber-300 truncate"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName} — {payload.subjectRole}
                  </div>
                  <div className="text-[11px] text-teal-200">
                    Hit <strong>&ge; 85% Satisfaction</strong> while staying{' '}
                    <strong>&le; 100% Budget Cap</strong>!
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#d9ceb6] flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Retention Satisfaction</span>
                    <span
                      className={
                        retentionSat >= 85
                          ? 'text-emerald-700'
                          : 'text-amber-600'
                      }>
                      {retentionSat}% / 85%
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        retentionSat >= 85 ? 'bg-emerald-500' : 'bg-amber-400'
                      }`}
                      style={{width: `${Math.min(100, retentionSat)}%`}}
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border-2 border-[#d9ceb6] flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Budget Cap Used</span>
                    <span
                      className={
                        retentionBudgetPct <= 100
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                      }>
                      {retentionBudgetPct}% / 100%
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        retentionBudgetPct <= 100
                          ? 'bg-sky-500'
                          : 'bg-rose-500'
                      }`}
                      style={{width: `${Math.min(100, retentionBudgetPct)}%`}}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 bg-white p-3 rounded-xl border-2 border-[#d9ceb6]">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span>Retention Bonus % (High Budget Cost)</span>
                    <span className="text-[#14967f]">{retBonusPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    step={1}
                    disabled={finalStamped}
                    value={retBonusPct}
                    onChange={(e) => {
                      gameAudio.playCrispClick();
                      setRetBonusPct(Number(e.target.value));
                    }}
                    className="w-full hr-touch-slider cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span>Hybrid Flex Days / Week (Low Cost, High Impact!)</span>
                    <span className="text-[#14967f]">{retFlexDays} Days</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={1}
                    disabled={finalStamped}
                    value={retFlexDays}
                    onChange={(e) => {
                      gameAudio.playCrispClick();
                      setRetFlexDays(Number(e.target.value));
                    }}
                    className="w-full hr-touch-slider cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span>Annual Career Growth &amp; L&amp;D Stipend</span>
                    <span className="text-[#14967f]">{retGrowthK}K pts</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={1}
                    disabled={finalStamped}
                    value={retGrowthK}
                    onChange={(e) => {
                      gameAudio.playCrispClick();
                      setRetGrowthK(Number(e.target.value));
                    }}
                    className="w-full hr-touch-slider cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={(!retentionReady && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!retentionReady) {
                    flagHardModeMistake(
                      'Reach >= 85% Satisfaction while staying <= 100% Budget Cap before sealing!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  retentionReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: OFFER SEALED!'
                  : retentionReady
                    ? 'SLAM STAMP: OFFER SEALED →'
                    : retentionBudgetPct > 100
                      ? 'Over Budget Cap! Trade cash bonus for Hybrid Flex days'
                      : 'Dial sliders to reach >= 85% Satisfaction within Budget Cap'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 7. EXECUTIVE BOARDROOM — CHRO POLICY SEAL (100%)              */}
          {/* ============================================================= */}
          {kind === 'chro_policy_seal' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    Allocate <strong>IT</strong>, <strong>Finance</strong> &amp;{' '}
                    <strong>Sales</strong> budgets to{' '}
                    <strong className="text-amber-300">exactly 100%</strong>!
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    chroReady
                      ? 'bg-emerald-400 text-slate-950'
                      : chroTotal > 100
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-slate-950'
                  }`}>
                  Total: {chroTotal}% / 100%
                </span>
              </div>

              <div className="flex flex-col gap-3 bg-white p-3.5 rounded-xl border-2 border-amber-400/80">
                {(
                  [
                    {
                      label: 'IT & Engineering Budget',
                      val: chroIt,
                      setVal: setChroIt,
                      floor: 30,
                    },
                    {
                      label: 'Finance & Compliance Budget',
                      val: chroFinance,
                      setVal: setChroFinance,
                      floor: 25,
                    },
                    {
                      label: 'Sales & Growth Budget',
                      val: chroSales,
                      setVal: setChroSales,
                      floor: 25,
                    },
                  ] as const
                ).map((dept) => {
                  const ok = dept.val >= dept.floor;
                  return (
                    <div key={dept.label} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                        <span className="text-[#102a36]">{dept.label}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                              ok
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                            Min {dept.floor}% {ok ? '✓' : '!'}
                          </span>
                          <span
                            className="w-11 text-right font-black text-[#14967f] tabular-nums"
                            style={{fontFamily: THEME.displayFont}}>
                            {dept.val}%
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        step={5}
                        disabled={finalStamped}
                        value={dept.val}
                        onChange={(e) => {
                          gameAudio.playCrispClick();
                          dept.setVal(Number(e.target.value));
                        }}
                        className="w-full hr-touch-slider cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!chroReady && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!chroReady) {
                    flagHardModeMistake(
                      'Budgets must total exactly 100% and meet every department minimum floor!',
                    );
                    return;
                  }
                  triggerStampAndFinish(undefined, true);
                }}
                className={`w-full min-h-[54px] px-4 py-3 rounded-xl font-black text-base uppercase tracking-wider shadow-xl border-2 flex items-center justify-center gap-2 transition-all ${
                  chroReady
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-slate-900'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700 border-slate-400'
                      : 'bg-slate-300 text-slate-600 border-slate-400 cursor-not-allowed'
                }`}>
                <Sparkles className="w-5 h-5 shrink-0" />
                <span>
                  {finalStamped
                    ? '★ CHRO EXECUTIVE SEAL STAMPED! ★'
                    : chroReady
                      ? 'STAMP GOLDEN CHRO EXECUTIVE SEAL →'
                      : `Adjust budgets to exactly 100% (Current: ${chroTotal}%)`}
                </span>
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 8. NEW LV.1 — HR ARCHIVE FOLDER SORTING (A-H / I-P / Q-Z)     */}
          {/* ============================================================= */}
          {kind === 'folder_sort' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Drag or tap a folder below, then tap its matching alphabetical
                  bin (<strong>A–H</strong>, <strong>I–P</strong>,{' '}
                  <strong>Q–Z</strong>):
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  Filed: {Object.keys(filedFolders).length}/{folders.length}
                </span>
              </div>

              {/* Unfiled Employee Folders Tray */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {folders.map((folder) => {
                  const filedBin = filedFolders[folder.id];
                  const isSelected = selectedFolderId === folder.id && !filedBin;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      draggable={!filedBin}
                      disabled={Boolean(filedBin)}
                      onDragStart={() => {
                        setDraggingFolderId(folder.id);
                        setSelectedFolderId(folder.id);
                      }}
                      onDragEnd={() => setDraggingFolderId(null)}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedFolderId(folder.id);
                      }}
                      className={`min-h-[56px] p-2.5 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-2 ${
                        filedBin
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-800 opacity-65'
                          : isSelected
                            ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400 shadow-md scale-[1.02]'
                            : 'bg-white hover:bg-amber-50/70 border-[#d9ceb6]'
                      }`}>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[#102a36] truncate">
                          📁 {folder.surname}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500 truncate">
                          {folder.dept}
                        </div>
                      </div>
                      {filedBin ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-black shrink-0">
                          {filedBin} ✓
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-black shrink-0">
                          {folder.surname[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 3 Alphabetical Filing Cabinet Bins */}
              <div className="grid grid-cols-3 gap-2.5">
                {(['A-H', 'I-P', 'Q-Z'] as const).map((bin) => {
                  const inBin = folders.filter((f) => filedFolders[f.id] === bin);
                  return (
                    <button
                      key={bin}
                      type="button"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = draggingFolderId ?? selectedFolderId;
                        if (id) tryFileFolder(id, bin);
                        setDraggingFolderId(null);
                      }}
                      onClick={() => {
                        if (selectedFolderId) tryFileFolder(selectedFolderId, bin);
                      }}
                      className={`min-h-[96px] p-2.5 rounded-xl border-2 border-dashed flex flex-col items-center justify-between gap-1.5 transition-all ${
                        selectedFolderId && !allFoldersFiled
                          ? 'bg-[#102a36] hover:bg-[#193d4e] border-amber-400 text-white shadow-md'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}>
                      <span
                        className="text-base sm:text-lg font-black tracking-wide text-amber-300"
                        style={{fontFamily: THEME.displayFont}}>
                        BIN {bin}
                      </span>
                      <div className="flex flex-wrap justify-center gap-1">
                        {inBin.length === 0 ? (
                          <span className="text-[10px] opacity-70">
                            Drop / Tap Here
                          </span>
                        ) : (
                          inBin.map((f) => (
                            <span
                              key={f.id}
                              className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9.5px] font-black">
                              {f.surname}
                            </span>
                          ))
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!allFoldersFiled && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!allFoldersFiled) {
                    flagHardModeMistake(
                      'Sort all remaining employee folders into A–H, I–P, or Q–Z first!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  allFoldersFiled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: ARCHIVE SORTED!'
                  : allFoldersFiled
                    ? 'SLAM STAMP: ARCHIVE COMPLETE →'
                    : `File ${unfiledFolders.length} more folder${unfiledFolders.length === 1 ? '' : 's'} into A–H / I–P / Q–Z`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 9. NEW LV.2 — INTERVIEW ROOM SCHEDULE CLASH FIXER             */}
          {/* ============================================================= */}
          {kind === 'schedule_clash' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Click two slots (or drag) to <strong>swap</strong> until no
                  interviewer is double-booked in the same time column:
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    scheduleZeroClashes
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}>
                  {scheduleZeroClashes
                    ? '0 Clashes ✓'
                    : `${scheduleClashes.filter(Boolean).length / 2} Clashes!`}
                </span>
              </div>

              <div className="w-full overflow-x-auto">
                <div className="grid grid-cols-4 gap-1.5 min-w-[420px]">
                  <div className="text-[10px] font-black uppercase text-slate-500 flex items-center justify-center">
                    Room / Time
                  </div>
                  {SCHEDULE_TIMES.map((t) => (
                    <div
                      key={t}
                      className="px-2 py-1 rounded-lg bg-[#102a36] text-amber-300 text-[11px] font-extrabold text-center">
                      {t}
                    </div>
                  ))}

                  {SCHEDULE_ROOMS.map((roomLabel, rIdx) => (
                    <React.Fragment key={roomLabel}>
                      <div className="px-2 py-2 rounded-lg bg-slate-200 text-[#102a36] text-[11px] font-extrabold flex items-center justify-center text-center">
                        {roomLabel}
                      </div>
                      {[0, 1, 2].map((cIdx) => {
                        const slotIdx = rIdx * 3 + cIdx;
                        const slot = scheduleSlots[slotIdx];
                        const isClash = scheduleClashes[slotIdx];
                        const isSel = selectedSlotIdx === slotIdx;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            draggable={!finalStamped}
                            onDragStart={() => setDragSlotIdx(slotIdx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (dragSlotIdx !== null) {
                                swapScheduleSlots(dragSlotIdx, slotIdx);
                              }
                              setDragSlotIdx(null);
                            }}
                            onClick={() => {
                              if (finalStamped) return;
                              if (selectedSlotIdx === null) {
                                gameAudio.playCrispClick();
                                setSelectedSlotIdx(slotIdx);
                              } else {
                                swapScheduleSlots(selectedSlotIdx, slotIdx);
                              }
                            }}
                            className={`min-h-[68px] p-2 rounded-xl border-2 text-left transition-all flex flex-col justify-between ${
                              isSel
                                ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400 scale-[1.03]'
                                : isClash
                                  ? 'bg-rose-50 border-rose-500 text-rose-950 animate-pulse'
                                  : 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            }`}>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-black uppercase">
                                {isClash ? '⚠ CLASH' : '✓ OK'}
                              </span>
                            </div>
                            <div className="text-xs font-extrabold leading-tight truncate">
                              {slot.interviewer}
                            </div>
                            <div className="text-[10px] font-semibold opacity-80 truncate">
                              w/ {slot.candidate}
                            </div>
                          </button>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={(!scheduleZeroClashes && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!scheduleZeroClashes) {
                    flagHardModeMistake(
                      'Clashes still exist! Resolve all red double-booked columns before confirming.',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  scheduleZeroClashes
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ SCHEDULE CONFIRMED!'
                  : scheduleZeroClashes
                    ? 'CONFIRM SCHEDULE →'
                    : 'Swap red clashing slots so every column turns green'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 10. NEW LV.3 — LEAVE CALENDAR BALANCER                        */}
          {/* ============================================================= */}
          {kind === 'leave_balancer' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Toggle <strong>APPROVE</strong> / <strong>DEFER</strong> so
                  every day stays <strong>&ge; {MIN_DAILY_COVERAGE} staff</strong>{' '}
                  while approving at least <strong>3 requests</strong>:
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    leaveBalancerReady
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-amber-400 text-slate-950'
                  }`}>
                  Approved: {approvedLeaveCount}/5 (Min 3)
                </span>
              </div>

              {/* Mon-Fri Visual Coverage Strip */}
              <div className="grid grid-cols-5 gap-1.5">
                {WEEK_DAYS.map((day, idx) => {
                  const cov = dailyCoverage[idx];
                  const ok = cov >= MIN_DAILY_COVERAGE;
                  return (
                    <div
                      key={day}
                      className={`p-2 rounded-xl border-2 text-center ${
                        ok
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                          : 'bg-rose-50 border-rose-500 text-rose-950 animate-pulse'
                      }`}>
                      <div className="text-[11px] font-black uppercase">
                        {day}
                      </div>
                      <div
                        className="text-base font-black tabular-nums"
                        style={{fontFamily: THEME.displayFont}}>
                        {cov}/{TEAM_HEADCOUNT}
                      </div>
                      <div className="text-[9.5px] font-bold">
                        {ok ? 'Safe ✓' : `Low (<${MIN_DAILY_COVERAGE})`}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Leave Request Rows */}
              <div className="flex flex-col gap-1.5">
                {leaveRequests.map((req) => {
                  const dec = leaveDecisions[req.id] ?? 'approve';
                  return (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-white border border-[#d9ceb6]">
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[#102a36]">
                          {req.employee}{' '}
                          <span className="text-[10.5px] font-semibold text-slate-500">
                            • {req.role}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-bold text-[#14967f]">
                          Days:{' '}
                          {req.days.map((d) => WEEK_DAYS[d]).join(' & ')} •{' '}
                          {req.reason}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const nextDecs: Record<string, 'approve' | 'defer'> = {
                              ...leaveDecisions,
                              [req.id]: 'approve',
                            };
                            setLeaveDecisions(nextDecs);
                            if (isHardMode && dec !== 'approve') {
                              const dropsBelowMin = req.days.some((dIdx) => {
                                let off = 0;
                                for (const lr of leaveRequests) {
                                  if (
                                    nextDecs[lr.id] === 'approve' &&
                                    lr.days.includes(dIdx)
                                  ) {
                                    off++;
                                  }
                                }
                                return TEAM_HEADCOUNT - off < MIN_DAILY_COVERAGE;
                              });
                              if (dropsBelowMin) {
                                flagHardModeMistake(
                                  `Approving ${req.employee} drops daily coverage below ${MIN_DAILY_COVERAGE} staff!`,
                                );
                                return;
                              }
                            }
                            gameAudio.playCrispClick();
                          }}
                          className={`min-h-[42px] px-3 py-1 rounded-lg text-[11px] font-black transition-all ${
                            dec === 'approve'
                              ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}>
                          APPROVE
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextDecs: Record<string, 'approve' | 'defer'> = {
                              ...leaveDecisions,
                              [req.id]: 'defer',
                            };
                            setLeaveDecisions(nextDecs);
                            if (isHardMode && dec !== 'defer') {
                              const nextApproved = leaveRequests.filter(
                                (r) => nextDecs[r.id] === 'approve',
                              ).length;
                              if (nextApproved < 3) {
                                flagHardModeMistake(
                                  'Deferring too many requests — at least 3 leave requests must stay approved!',
                                );
                                return;
                              }
                            }
                            gameAudio.playCrispClick();
                          }}
                          className={`min-h-[42px] px-3 py-1 rounded-lg text-[11px] font-black transition-all ${
                            dec === 'defer'
                              ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}>
                          DEFER
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!leaveBalancerReady && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!leaveBalancerReady) {
                    flagHardModeMistake(
                      !allDaysCovered
                        ? 'Daily coverage is below minimum (3 staff) — defer overlapping requests!'
                        : 'At least 3 leave requests must be approved before locking!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  leaveBalancerReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: CALENDAR LOCKED!'
                  : leaveBalancerReady
                    ? 'SLAM STAMP: CALENDAR LOCKED →'
                    : !allDaysCovered
                      ? 'Defer overlapping requests so every day has >= 3 staff'
                      : 'Approve at least 3 leave requests (do not defer everyone!)'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 11. NEW LV.8 — COMPENSATION BAND REBALANCING                  */}
          {/* ============================================================= */}
          {kind === 'comp_band' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Dial <strong>Junior</strong>, <strong>Mid</strong> &amp;{' '}
                  <strong>Senior</strong> pay bands into their green Fair Market
                  zones while staying <strong>&le; 100% Comp Cap</strong>:
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    compCapUsedPct <= 100
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}>
                  Comp Cap: {compCapUsedPct}% / 100%
                </span>
              </div>

              <div className="flex flex-col gap-3 bg-white p-3.5 rounded-xl border-2 border-[#d9ceb6]">
                {(
                  [
                    {
                      label: 'Junior Band (Fair Market: 6.6–7.2 LPA)',
                      val: compJunior,
                      setVal: setCompJunior,
                      min: 52,
                      max: 84,
                      ok: compJrOk,
                    },
                    {
                      label: 'Mid-Level Band (Fair Market: 9.8–10.6 LPA)',
                      val: compMid,
                      setVal: setCompMid,
                      min: 85,
                      max: 122,
                      ok: compMidOk,
                    },
                    {
                      label: 'Senior Band (Fair Market: 14.2–15.2 LPA)',
                      val: compSenior,
                      setVal: setCompSenior,
                      min: 126,
                      max: 172,
                      ok: compSrOk,
                    },
                  ] as const
                ).map((band) => (
                  <div key={band.label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                      <span className="text-[#102a36]">{band.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black tabular-nums ${
                          band.ok
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                        {(band.val / 10).toFixed(1)} LPA{' '}
                        {band.ok ? 'Fair ✓' : 'Off Market'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={band.min}
                      max={band.max}
                      step={2}
                      disabled={finalStamped}
                      value={band.val}
                      onChange={(e) => {
                        gameAudio.playCrispClick();
                        band.setVal(Number(e.target.value));
                      }}
                      className="w-full hr-touch-slider cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={(!compBandReady && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!compBandReady) {
                    flagHardModeMistake(
                      'Align all 3 pay bands inside Fair Market green zones within 100% Cap!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  compBandReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: BANDS BALANCED!'
                  : compBandReady
                    ? 'SLAM STAMP: BANDS BALANCED →'
                    : compCapUsedPct > 100
                      ? 'Over 100% Comp Cap — trim senior/mid bands slightly'
                      : 'Align all 3 pay bands inside Fair Market green zones'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 12. NEW LV.9 — DEPARTMENT RESTRUCTURING (POD TRANSFER BOARD)  */}
          {/* ============================================================= */}
          {kind === 'dept_restructure' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold">
                Transfer headcount pods between <strong>Finance Zone</strong>,{' '}
                <strong>Shared Ops Pool</strong>, and <strong>Sales Bay</strong>{' '}
                until both departments hit their exact target capacity (
                <strong>{targetFinPods} Pods each</strong>)!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Finance Column */}
                <div
                  className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 ${
                    finPods === targetFinPods
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-white border-[#d9ceb6]'
                  }`}>
                  <span className="text-xs font-black uppercase text-[#102a36]">
                    Finance Zone
                  </span>
                  <div
                    className="text-2xl font-black text-[#14967f]"
                    style={{fontFamily: THEME.displayFont}}>
                    {finPods} / {targetFinPods}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1 min-h-[28px]">
                    {Array.from({length: finPods}).map((_, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center">
                        💼
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={finPods <= 0 || finalStamped}
                    onClick={() => {
                      gameAudio.playFootstepStone();
                      setFinPods((v) => v - 1);
                      setPoolPods((v) => v + 1);
                    }}
                    className="w-full min-h-[42px] px-2 py-1.5 rounded-lg bg-[#102a36] hover:bg-[#193d4e] disabled:opacity-40 text-amber-300 text-xs font-extrabold">
                    Move to Pool →
                  </button>
                </div>

                {/* Shared Ops Pool */}
                <div className="p-3 rounded-xl border-2 border-sky-400 bg-sky-50 flex flex-col items-center gap-2">
                  <span className="text-xs font-black uppercase text-sky-950">
                    Shared Ops Pool
                  </span>
                  <div
                    className="text-2xl font-black text-sky-700"
                    style={{fontFamily: THEME.displayFont}}>
                    {poolPods} Pods
                  </div>
                  <div className="flex flex-wrap justify-center gap-1 min-h-[28px]">
                    {Array.from({length: poolPods}).map((_, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-md bg-sky-600 text-white text-[10px] font-black flex items-center justify-center">
                        👥
                      </span>
                    ))}
                  </div>
                  <div className="w-full grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={poolPods <= 0 || finalStamped}
                      onClick={() => {
                        gameAudio.playCoinPickup();
                        setPoolPods((v) => v - 1);
                        setFinPods((v) => v + 1);
                      }}
                      className="min-h-[42px] px-1.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-black">
                      ← Finance
                    </button>
                    <button
                      type="button"
                      disabled={poolPods <= 0 || finalStamped}
                      onClick={() => {
                        gameAudio.playCoinPickup();
                        setPoolPods((v) => v - 1);
                        setSalesPods((v) => v + 1);
                      }}
                      className="min-h-[42px] px-1.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-black">
                      Sales →
                    </button>
                  </div>
                </div>

                {/* Sales Column */}
                <div
                  className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 ${
                    salesPods === targetSalesPods
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-white border-[#d9ceb6]'
                  }`}>
                  <span className="text-xs font-black uppercase text-[#102a36]">
                    Sales Bay
                  </span>
                  <div
                    className="text-2xl font-black text-amber-600"
                    style={{fontFamily: THEME.displayFont}}>
                    {salesPods} / {targetSalesPods}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1 min-h-[28px]">
                    {Array.from({length: salesPods}).map((_, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">
                        📈
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={salesPods <= 0 || finalStamped}
                    onClick={() => {
                      gameAudio.playFootstepStone();
                      setSalesPods((v) => v - 1);
                      setPoolPods((v) => v + 1);
                    }}
                    className="w-full min-h-[42px] px-2 py-1.5 rounded-lg bg-[#102a36] hover:bg-[#193d4e] disabled:opacity-40 text-amber-300 text-xs font-extrabold">
                    ← Move to Pool
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={(!restructureReady && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!restructureReady) {
                    flagHardModeMistake(
                      `Rebalance pods so Finance = ${targetFinPods} and Sales = ${targetSalesPods} before stamping!`,
                    );
                    return;
                  }
                  triggerStampAndFinish(undefined, true);
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  restructureReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ STAMPED: RESTRUCTURE APPROVED!'
                  : restructureReady
                    ? 'SLAM STAMP: RESTRUCTURE APPROVED →'
                    : `Rebalance pods so Finance = ${targetFinPods} & Sales = ${targetSalesPods}`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 13. NEW TACTILE 3-STEP VERIFICATION CHECKLIST & STAMP STATION */}
          {/* ============================================================= */}
          {kind === 'checklist_stamp' && (
            <>
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={50}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className="text-sm sm:text-base font-extrabold text-amber-300 truncate"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold">
                    {payload.subjectRole}
                  </div>
                </div>
                {finalStamped && (
                  <div className="px-2.5 py-1 rounded-lg border-4 border-emerald-400 text-emerald-300 font-black text-xs uppercase -rotate-6">
                    {payload.stampLabel ?? 'VERIFIED'}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {checklistItems.map((itemText, idx) => {
                  const done = checks[idx];
                  return (
                    <button
                      key={itemText}
                      type="button"
                      disabled={done || finalStamped}
                      onClick={() => {
                        gameAudio.playFootstepStone();
                        gameAudio.playCoinPickup();
                        setChecks((prev) => {
                          const next: [boolean, boolean, boolean] = [
                            prev[0],
                            prev[1],
                            prev[2],
                          ];
                          next[idx] = true;
                          return next;
                        });
                      }}
                      className={`w-full min-h-[50px] p-3 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                        done
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                          : 'bg-white hover:bg-amber-50 border-[#d9ceb6] text-[#102a36]'
                      }`}>
                      <span className="text-xs sm:text-sm font-extrabold">
                        {idx + 1}. {itemText}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#102a36] text-amber-300'
                        }`}>
                        {done ? '✓ VERIFIED' : 'VERIFY'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={(!allChecklistDone && !isHardMode) || finalStamped}
                onClick={() => {
                  if (!allChecklistDone) {
                    flagHardModeMistake(
                      'Complete all 3 tactile verification checks before stamping!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  allChecklistDone
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? `✓ STAMPED: ${payload.stampLabel ?? 'APPROVED'}!`
                  : allChecklistDone
                    ? `SLAM STAMP: ${payload.stampLabel ?? 'APPROVED'} →`
                    : 'Complete all 3 tactile verification checks above'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 14. RAPID DESK INBOX TRIAGE (40s SPRINT — 6 DOCUMENTS)        */}
          {/* ============================================================= */}
          {kind === 'inbox_triage' && (
            <>
              {/* Crystal-Clear On-Screen Rule Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-2 rounded-xl bg-[#102a36] text-white text-[11px] font-semibold">
                <div className="px-2 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-400/70">
                  <div className="font-black text-emerald-300 uppercase text-[10px]">
                    ✓ Approve Tray
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Valid signed forms, offers &amp; requests
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-sky-950/90 border border-sky-400/70">
                  <div className="font-black text-sky-300 uppercase text-[10px]">
                    📁 Archive Folder
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Records, resumes &amp; completed logs
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-rose-950/90 border border-rose-400/70">
                  <div className="font-black text-rose-300 uppercase text-[10px]">
                    ♻ Recycle Bin
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Expired, duplicate or unsigned drafts
                  </div>
                </div>
              </div>

              {/* Progress + Combo Streak Bar */}
              <div className="flex items-center justify-between gap-2 px-1 text-xs font-extrabold">
                <span className="px-2.5 py-1 rounded-full bg-slate-200 text-[#102a36]">
                  Document {Math.min(triageIndex + 1, inboxDocs.length)} /{' '}
                  {inboxDocs.length}
                </span>
                <div className="flex items-center gap-2">
                  {triageStreak >= 2 && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs shadow animate-bounce">
                      🔥 {triageStreak}x Streak!
                    </span>
                  )}
                  <span className="text-[11px] text-slate-600">
                    Best Streak: {triageMaxStreak}x
                  </span>
                </div>
              </div>

              {/* Active Office Document Paper Card */}
              {currentInboxDoc ? (
                <div
                  className={`relative rounded-2xl border-2 p-4 sm:p-5 bg-white shadow-md transition-all flex flex-col items-center text-center gap-2 ${
                    triageFlash === 'good'
                      ? 'border-emerald-500 ring-4 ring-emerald-300/60 scale-[1.01]'
                      : triageFlash === 'bad'
                        ? 'border-rose-500 ring-4 ring-rose-300/60'
                        : 'border-[#d4c4a1]'
                  }`}>
                  <div className="flex items-center justify-between w-full text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-dashed border-slate-200 pb-1.5">
                    <span>HR INBOX ITEM #{triageIndex + 1}</span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-400 text-[#102a36]">
                      {currentInboxDoc.badge}
                    </span>
                  </div>
                  <span className="text-4xl leading-none mt-1">
                    {currentInboxDoc.icon}
                  </span>
                  <h3
                    className="text-lg sm:text-xl font-black text-[#102a36]"
                    style={{fontFamily: THEME.displayFont}}>
                    {currentInboxDoc.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-[#4c6270] max-w-md">
                    {currentInboxDoc.detail}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 text-center">
                  <div className="text-3xl mb-1">✅</div>
                  <div
                    className="text-lg font-black text-emerald-900"
                    style={{fontFamily: THEME.displayFont}}>
                    All 6 Documents Triaged!
                  </div>
                </div>
              )}

              {/* 3 Tactile Destination Tray Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={
                    !currentInboxDoc || finalStamped || inputsBlockedByTimeout
                  }
                  onClick={() => handleTriageSort('approve')}
                  className="min-h-[62px] p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-45 text-white font-black text-xs sm:text-sm shadow-lg border-2 border-emerald-800 flex flex-col items-center justify-center gap-0.5 transition-all">
                  <span className="text-lg leading-none">✓</span>
                  <span>Approve Tray</span>
                </button>
                <button
                  type="button"
                  disabled={
                    !currentInboxDoc || finalStamped || inputsBlockedByTimeout
                  }
                  onClick={() => handleTriageSort('archive')}
                  className="min-h-[62px] p-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-95 disabled:opacity-45 text-white font-black text-xs sm:text-sm shadow-lg border-2 border-sky-800 flex flex-col items-center justify-center gap-0.5 transition-all">
                  <span className="text-lg leading-none">📁</span>
                  <span>Archive Folder</span>
                </button>
                <button
                  type="button"
                  disabled={
                    !currentInboxDoc || finalStamped || inputsBlockedByTimeout
                  }
                  onClick={() => handleTriageSort('recycle')}
                  className="min-h-[62px] p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 disabled:opacity-45 text-white font-black text-xs sm:text-sm shadow-lg border-2 border-rose-800 flex flex-col items-center justify-center gap-0.5 transition-all">
                  <span className="text-lg leading-none">♻</span>
                  <span>Recycle Bin</span>
                </button>
              </div>
            </>
          )}

          {/* ============================================================= */}
          {/* 15. TEAM CELEBRATION & APPRECIATION SETUP (45s EVENT BOARD)   */}
          {/* ============================================================= */}
          {kind === 'team_celebration' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Place all 4 party items in exact order:{' '}
                  <strong className="text-amber-300">
                    1. Tablecloth → 2. Cake → 3. Beverages → 4. Trophy
                  </strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  Placed: {placedCelebrationIds.length}/4
                </span>
              </div>

              {/* Interactive Party Table Blueprint */}
              <div
                className={`relative rounded-2xl border-2 p-3 sm:p-4 transition-all ${
                  placedCelebrationIds.includes('tablecloth')
                    ? 'bg-gradient-to-br from-teal-50 via-amber-50 to-emerald-50 border-teal-500 shadow-inner'
                    : 'bg-slate-100 border-dashed border-slate-400'
                }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-[#102a36]">
                    🎉 HR Wing Appreciation Table Blueprint
                  </span>
                  {placedCelebrationIds.includes('tablecloth') ? (
                    <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">
                      Festive Tablecloth Draped ✓
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-amber-200 text-[#102a36] text-[10px] font-black">
                      Bare Table — Start with #1 Tablecloth
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CELEBRATION_SEQUENCE.map((slot) => {
                    const isPlaced = placedCelebrationIds.includes(slot.id);
                    const isNext = nextCelebrationItem?.id === slot.id;
                    return (
                      <div
                        key={slot.id}
                        className={`min-h-[78px] p-2 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-1 transition-all ${
                          isPlaced
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950 shadow-sm scale-[1.02]'
                            : isNext
                              ? 'bg-amber-100/90 border-amber-500 text-[#102a36] animate-pulse'
                              : 'bg-white/75 border-dashed border-slate-300 text-slate-500'
                        }`}>
                        <span className="text-[10px] font-black uppercase">
                          Slot #{slot.order}
                        </span>
                        <span className="text-2xl leading-none">
                          {isPlaced ? slot.emoji : '⬜'}
                        </span>
                        <span className="text-[11px] font-extrabold leading-tight">
                          {isPlaced ? `${slot.label} ✓` : slot.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Clickable Party Items Tray (Shuffled Order!) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {celebrationTray.map((item) => {
                  const placed = placedCelebrationIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={placed || finalStamped || inputsBlockedByTimeout}
                      onClick={() => handlePlaceCelebrationItem(item)}
                      className={`min-h-[78px] p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                        placed
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-800 opacity-55 scale-95'
                          : 'bg-white hover:bg-amber-50 border-[#102a36]/40 hover:border-amber-500 text-[#102a36] shadow-sm active:scale-95'
                      }`}>
                      <span className="text-2xl leading-none">{item.emoji}</span>
                      <span className="text-xs font-extrabold text-center leading-tight">
                        {placed ? `✓ ${item.label}` : item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* ============================================================= */}
          {/* 16. SMART SEATING FLOOR-PLAN PUZZLE (50s — 4 DESKS + 4 CARDS) */}
          {/* ============================================================= */}
          {kind === 'smart_seating' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Tap or drag each employee card onto their matching color-coded
                  desk, then click{' '}
                  <strong className="text-emerald-300">Confirm Seating</strong>!
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  Assigned: {assignedEmpIds.size}/4
                </span>
              </div>

              {/* Interactive 2x2 Color-Coded Floor-Plan Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SMART_DESKS.map((desk) => {
                  const empId = deskAssignments[desk.id];
                  const occupant = seatingEmployees.find((e) => e.id === empId);
                  const isError = seatingErrorDesks.includes(desk.id);
                  return (
                    <button
                      key={desk.id}
                      type="button"
                      disabled={finalStamped || inputsBlockedByTimeout}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const incoming = dragEmpId ?? selectedEmpId;
                        if (incoming) assignEmployeeToDesk(incoming, desk.id);
                      }}
                      onClick={() => {
                        if (selectedEmpId) {
                          assignEmployeeToDesk(selectedEmpId, desk.id);
                        } else if (occupant) {
                          // Clicking an occupied desk without selection picks up/unassigns cleanly
                          gameAudio.playCrispClick();
                          setSeatingErrorDesks([]);
                          setDeskAssignments((prev) => {
                            const copy = {...prev};
                            delete copy[desk.id];
                            return copy;
                          });
                          setSelectedEmpId(occupant.id);
                        }
                      }}
                      className={`min-h-[86px] p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-1.5 ${
                        isError
                          ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400 animate-pulse'
                          : selectedEmpId
                            ? `${desk.bgClass} ${desk.borderClass} ring-2 ring-amber-400 hover:scale-[1.01]`
                            : `${desk.bgClass} ${desk.borderClass}`
                      }`}>
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="text-xs sm:text-sm font-black text-[#102a36] flex items-center gap-1">
                          <span>{desk.icon}</span>
                          <span>{desk.label}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${desk.badgeClass}`}>
                          {desk.zoneTag}
                        </span>
                      </div>

                      {occupant ? (
                        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 min-w-0">
                            <SpriteAvatar
                              spriteId={occupant.spriteId}
                              characterId={occupant.characterId}
                              size={34}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#102a36] truncate">
                                {occupant.name}
                              </div>
                              <div className="text-[10px] font-bold text-[#14967f] truncate">
                                {occupant.prefTag}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-black text-slate-500 shrink-0">
                            {isError ? '✕ Swap' : 'Tap to Swap'}
                          </span>
                        </div>
                      ) : (
                        <div className="px-2 py-2 rounded-lg border border-dashed border-slate-400/70 text-[11px] font-bold text-slate-600 text-center bg-white/50">
                          {selectedEmpId
                            ? 'Tap Here to Assign Selected Employee'
                            : 'Drop or Tap Employee Card Here'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 4 Employee Preference Cards Tray */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {seatingEmployees.map((emp) => {
                  const isAssigned = assignedEmpIds.has(emp.id);
                  const isSelected = selectedEmpId === emp.id;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      draggable={!finalStamped && !inputsBlockedByTimeout}
                      disabled={finalStamped || inputsBlockedByTimeout}
                      onDragStart={() => {
                        setDragEmpId(emp.id);
                        setSelectedEmpId(emp.id);
                      }}
                      onDragEnd={() => setDragEmpId(null)}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedEmpId((cur) =>
                          cur === emp.id ? null : emp.id,
                        );
                      }}
                      className={`min-h-[82px] p-2 rounded-xl border-2 text-left flex flex-col justify-between gap-1 transition-all ${
                        isSelected
                          ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400 scale-[1.03] shadow-md'
                          : isAssigned
                            ? 'bg-emerald-50/70 border-emerald-400 opacity-75'
                            : 'bg-white hover:bg-amber-50 border-[#d9ceb6] shadow-sm'
                      }`}>
                      <div className="flex items-center gap-1.5">
                        <SpriteAvatar
                          spriteId={emp.spriteId}
                          characterId={emp.characterId}
                          size={34}
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-[#102a36] truncate">
                            {emp.name}
                          </div>
                          <div className="text-[9.5px] font-semibold text-slate-500 truncate">
                            {emp.role}
                          </div>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-[#102a36] text-amber-300 text-[9.5px] font-extrabold text-center truncate">
                        {isAssigned ? `✓ Seated • ${emp.prefTag}` : emp.prefTag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!allFourSeated && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={handleConfirmSmartSeating}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  allFourSeated
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ SEATING PLAN CONFIRMED!'
                  : allFourSeated
                    ? 'CONFIRM SEATING PLAN →'
                    : `Assign all 4 employees to desks (${assignedEmpIds.size}/4)`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 17. ALL-HANDS TOWNHALL TECH PREP (45s — MIC + FOCUS + SLIDES) */}
          {/* ============================================================= */}
          {kind === 'townhall_prep' && (
            <>
              <div className="flex flex-col gap-2.5">
                {/* Control A: Mic Gain Slider + Live Animated Audio Bars */}
                <div
                  className={`p-3 rounded-xl border-2 flex flex-col gap-2 transition-colors ${
                    micInGreen
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-white border-[#d9ceb6]'
                  }`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
                    <span className="text-[#102a36]">
                      A. Mic Gain Level (Optimal Green Zone: 60%–80%)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        micInGreen
                          ? 'bg-emerald-600 text-white'
                          : micGain > 80
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-200 text-[#102a36]'
                      }`}>
                      {micGain}%{' '}
                      {micInGreen
                        ? 'Optimal ✓'
                        : micGain > 80
                          ? 'Clipping!'
                          : 'Too Quiet'}
                    </span>
                  </div>

                  {/* Live Animated Audio-Level Meter Bars */}
                  <div className="flex items-end gap-1 h-9 px-2 py-1.5 rounded-lg bg-[#0d222c]">
                    {Array.from({length: 14}).map((_, idx) => {
                      const threshold = ((idx + 1) / 14) * 100;
                      const wobble =
                        Math.sin(meterTick * 0.7 + idx * 0.9) * 8 +
                        Math.cos(meterTick * 0.45 - idx * 0.5) * 5;
                      const activeLevel = Math.max(
                        0,
                        Math.min(100, micGain + wobble),
                      );
                      const lit = activeLevel >= threshold - 4;
                      const barColor =
                        threshold > 82
                          ? 'bg-rose-500'
                          : threshold >= 58
                            ? 'bg-emerald-400'
                            : 'bg-amber-400';
                      const heightPct = 35 + ((idx % 4) + 1) * 16;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-sm transition-all duration-100 ${
                            lit ? barColor : 'bg-slate-700/70'
                          }`}
                          style={{height: `${lit ? heightPct : 26}%`}}
                        />
                      );
                    })}
                  </div>

                  <div className="relative flex flex-col gap-1">
                    <div className="w-full h-2 rounded-full bg-slate-200 relative overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 bg-emerald-400/80"
                        style={{left: '60%', width: '20%'}}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      disabled={finalStamped || inputsBlockedByTimeout}
                      value={micGain}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setMicGain(v);
                        if (v >= 60 && v <= 80) gameAudio.playHoverMicroTone();
                        else gameAudio.playCrispClick();
                      }}
                      className="w-full hr-touch-slider cursor-pointer"
                    />
                  </div>
                </div>

                {/* Control B: Projector Focus Slider + Live CSS-Blurred Slide Preview */}
                <div
                  className={`p-3 rounded-xl border-2 flex flex-col gap-2 transition-colors ${
                    focusInSweetSpot
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-white border-[#d9ceb6]'
                  }`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
                    <span className="text-[#102a36]">
                      B. Projector Focus (Dial Until Slide Text Is Razor-Sharp)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        focusInSweetSpot
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-200 text-[#102a36]'
                      }`}>
                      {focusInSweetSpot
                        ? 'Focus Sharp ✓'
                        : `Blurry (${projectorFocus}%)`}
                    </span>
                  </div>

                  <div className="rounded-xl bg-gradient-to-r from-[#102a36] via-[#153e4f] to-[#102a36] border-2 border-slate-700 p-3 text-center overflow-hidden">
                    <div
                      className="transition-[filter] duration-100"
                      style={{filter: `blur(${previewBlurPx}px)`}}>
                      <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                        COMPANY ALL-HANDS TOWNHALL
                      </div>
                      <div
                        className="text-sm sm:text-base font-extrabold text-white mt-0.5"
                        style={{fontFamily: THEME.displayFont}}>
                        Q4 Growth, People First &amp; Star Employee Awards
                      </div>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    disabled={finalStamped || inputsBlockedByTimeout}
                    value={projectorFocus}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setProjectorFocus(v);
                      if (v >= 72 && v <= 84) gameAudio.playHoverMicroTone();
                      else gameAudio.playCrispClick();
                    }}
                    className="w-full hr-touch-slider cursor-pointer"
                  />
                </div>

                {/* Control C: Presentation Slide Deck Order (1. Welcome -> 2. Q4 Growth -> 3. Team Awards) */}
                <div
                  className={`p-3 rounded-xl border-2 flex flex-col gap-2 transition-colors ${
                    slideOrderComplete
                      ? 'bg-emerald-50 border-emerald-500'
                      : slideOrderWrong
                        ? 'bg-rose-50 border-rose-400'
                        : 'bg-white border-[#d9ceb6]'
                  }`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
                    <span className="text-[#102a36]">
                      C. Slide Order: 1. Welcome → 2. Q4 Growth → 3. Team Awards
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                          slideOrderComplete
                            ? 'bg-emerald-600 text-white'
                            : slideOrderWrong
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-200 text-slate-700'
                        }`}>
                        {slideOrderComplete
                          ? 'Deck Ordered ✓'
                          : slideOrderWrong
                            ? 'Wrong Order!'
                            : `${slideOrder.length}/3 Selected`}
                      </span>
                      {slideOrder.length > 0 && !finalStamped && (
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setSlideOrder([]);
                          }}
                          className="px-2 py-0.5 rounded-lg bg-[#102a36] hover:bg-[#193d4e] text-amber-300 text-[10.5px] font-black">
                          Reset Order
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {shuffledSlides.map((slide) => {
                      const orderIdx = slideOrder.indexOf(slide.id);
                      const picked = orderIdx !== -1;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          disabled={
                            picked || finalStamped || inputsBlockedByTimeout
                          }
                          onClick={() => {
                            const next = [...slideOrder, slide.id];
                            setSlideOrder(next);
                            const isPrefixValid = next.every(
                              (id, i) => id === TOWNHALL_EXPECTED_ORDER[i],
                            );
                            if (isPrefixValid) {
                              gameAudio.playCoinPickup();
                            } else {
                              flagHardModeMistake(
                                'Order must be 1. Welcome → 2. Q4 Growth → 3. Team Awards. Tap Reset Order!',
                              );
                            }
                          }}
                          className={`relative min-h-[64px] p-2 rounded-xl border-2 text-center flex flex-col items-center justify-center gap-0.5 transition-all ${
                            picked
                              ? slideOrderComplete
                                ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                                : 'bg-amber-100 border-amber-500 text-[#102a36]'
                              : 'bg-slate-50 hover:bg-amber-50 border-[#d9ceb6] text-[#102a36]'
                          }`}>
                          {picked && (
                            <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#102a36] text-amber-300 border-2 border-white text-xs font-black flex items-center justify-center shadow">
                              {orderIdx + 1}
                            </span>
                          )}
                          <span className="text-lg leading-none">
                            {slide.icon}
                          </span>
                          <span className="text-xs font-extrabold leading-tight">
                            {slide.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  (!townhallReady && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!townhallReady) {
                    flagHardModeMistake(
                      'Lock Mic Gain (60–80%), Sharp Focus, and Slide Order before launching!',
                    );
                    return;
                  }
                  triggerStampAndFinish(undefined, true, {fanfare: true});
                }}
                className={`w-full min-h-[52px] px-4 py-3 rounded-xl font-black text-base uppercase tracking-wide shadow-xl border-2 transition-all ${
                  townhallReady
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white border-emerald-900'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700 border-slate-400'
                      : 'bg-slate-300 text-slate-600 border-slate-400 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '🎉 TOWNHALL LAUNCHED LIVE! 🎉'
                  : townhallReady
                    ? '🚀 LAUNCH TOWNHALL! →'
                    : 'Lock Green Checkmarks on Mic, Focus & Slide Order'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 18. EXPENSE RECEIPT INSPECTOR (45s — STRICT CREDITS UNITS)    */}
          {/* ============================================================= */}
          {kind === 'expense_inspector' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Inspect all 4 receipts in <strong>Credits</strong>: check{' '}
                  <strong className="text-amber-300">Addition</strong> AND{' '}
                  <strong className="text-amber-300">Policy Limit</strong>, then
                  stamp <strong className="text-emerald-300">Approve</strong> or{' '}
                  <strong className="text-rose-300">Flag Error</strong>!
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  Audited: {Object.keys(expenseStamps).length}/4
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {expenseReceipts.map((rec) => {
                  const stamp = expenseStamps[rec.id];
                  const isCorrectStamp =
                    stamp !== undefined &&
                    (rec.isValid ? stamp === 'approve' : stamp === 'flag');
                  return (
                    <div
                      key={rec.id}
                      className={`relative rounded-xl border-2 p-2.5 bg-white flex flex-col gap-1.5 shadow-sm transition-all ${
                        stamp
                          ? isCorrectStamp
                            ? 'border-emerald-500 bg-emerald-50/40'
                            : 'border-rose-500 bg-rose-50/50'
                          : 'border-[#d4c4a1]'
                      }`}>
                      {stamp && (
                        <div
                          className={`pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded border-2 font-black text-[10px] tracking-widest uppercase -rotate-6 ${
                            stamp === 'approve'
                              ? 'border-emerald-700 text-emerald-800 bg-emerald-100/95'
                              : 'border-rose-700 text-rose-800 bg-rose-100/95'
                          }`}
                          style={{fontFamily: THEME.displayFont}}>
                          {stamp === 'approve' ? 'APPROVED' : 'FLAGGED'}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-1 border-b border-dashed border-slate-300 pb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-lg leading-none">
                            {rec.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-black text-[#102a36] truncate">
                              {rec.category}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500 truncate">
                              Submitted by {rec.employee}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Itemized Receipt Lines + Policy Limit */}
                      <div className="flex flex-col gap-0.5 text-[11px] font-mono text-[#12222c] bg-[#faf6ec] p-2 rounded-lg border border-[#e6dcc6]">
                        {rec.lines.map((ln) => (
                          <div
                            key={ln.label}
                            className="flex items-center justify-between gap-2">
                            <span className="truncate">{ln.label}</span>
                            <span className="font-bold tabular-nums shrink-0">
                              {ln.credits.toLocaleString()} Credits
                            </span>
                          </div>
                        ))}
                        <div className="border-t border-dashed border-slate-400 mt-1 pt-1 flex items-center justify-between font-black text-xs">
                          <span>Printed Total</span>
                          <span className="tabular-nums text-[#102a36]">
                            {rec.printedTotal.toLocaleString()} Credits
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] font-extrabold text-sky-900 bg-sky-100/80 px-1.5 py-0.5 rounded mt-0.5">
                          <span>Policy Limit</span>
                          <span className="tabular-nums">
                            {rec.policyLimit.toLocaleString()} Credits
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 mt-auto">
                        <button
                          type="button"
                          disabled={finalStamped || inputsBlockedByTimeout}
                          onClick={() => {
                            gameAudio.playMeleePunch();
                            setExpenseStamps((prev) => ({
                              ...prev,
                              [rec.id]: 'approve',
                            }));
                            if (rec.isValid) {
                              gameAudio.playCoinPickup();
                              setFeedback({
                                text: `✓ ${rec.category} approved cleanly!`,
                                good: true,
                              });
                            } else {
                              if (isHardMode) {
                                onCriticalMistake?.(
                                  'budget',
                                  'Wrong Expense Compliance Stamp',
                                );
                              }
                              flagHardModeMistake(
                                `Hold on! ${rec.issueHint} Stamp Flag Error instead.${isHardMode ? ' (-20% Budget Hard Mode Penalty!)' : ''}`,
                              );
                            }
                          }}
                          className={`min-h-[42px] px-2 py-1 rounded-lg font-black text-xs transition-all ${
                            stamp === 'approve'
                              ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}>
                          ✓ Approve
                        </button>
                        <button
                          type="button"
                          disabled={finalStamped || inputsBlockedByTimeout}
                          onClick={() => {
                            gameAudio.playMeleePunch();
                            setExpenseStamps((prev) => ({
                              ...prev,
                              [rec.id]: 'flag',
                            }));
                            if (!rec.isValid) {
                              gameAudio.playCoinPickup();
                              setFeedback({
                                text: `⚑ Sharp catch on ${rec.category}! ${rec.issueHint}`,
                                good: true,
                              });
                            } else {
                              if (isHardMode) {
                                onCriticalMistake?.(
                                  'budget',
                                  'Wrong Expense Compliance Stamp',
                                );
                              }
                              flagHardModeMistake(
                                `${rec.category} is valid (${rec.issueHint}) — stamp Approve!${isHardMode ? ' (-20% Budget Hard Mode Penalty!)' : ''}`,
                              );
                            }
                          }}
                          className={`min-h-[42px] px-2 py-1 rounded-lg font-black text-xs transition-all ${
                            stamp === 'flag'
                              ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                              : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}>
                          ⚑ Flag Error
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!allExpensesAccurate && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!allExpensesAccurate) {
                    flagHardModeMistake(
                      'Accurately Approve valid receipts and Flag faulty receipts (4/4) before submitting!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-base shadow-xl transition-all ${
                  allExpensesAccurate
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ EXPENSE AUDIT SUBMITTED!'
                  : allExpensesAccurate
                    ? 'SLAM STAMP: SUBMIT EXPENSE AUDIT →'
                    : 'Accurately Approve valid receipts & Flag faulty receipts (4/4)'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 19. PMS PERFORMANCE REVIEW & ACTION DESK (50s — 3 EMPLOYEES)  */}
          {/* ============================================================= */}
          {kind === 'pms_review' && (
            <>
              {/* Crisp HR Policy Threshold Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-2 rounded-xl bg-[#102a36] text-white text-[11px] font-semibold">
                <div className="px-2 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-400/80">
                  <div className="font-black text-emerald-300 uppercase text-[10px]">
                    KPI 85%+ → PROMOTE / BONUS
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Top Contributors (+Trust &amp; +Happy)
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-amber-950/90 border border-amber-400/80">
                  <div className="font-black text-amber-300 uppercase text-[10px]">
                    KPI 50%–84% → ISSUE PIP + L&amp;D
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Needs Coaching (Queues Skill Training)
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-rose-950/90 border border-rose-400/80">
                  <div className="font-black text-rose-300 uppercase text-[10px]">
                    KPI &lt; 50% → START OFFBOARDING
                  </div>
                  <div className="text-slate-100 leading-tight">
                    Failed PIP / Policy Breach
                  </div>
                </div>
              </div>

              {/* 3 Visual Employee Performance Report Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {pmsCards.map((emp) => {
                  const chosen = pmsStamps[emp.id];
                  const isCorrect = chosen === emp.expectedAction;
                  const isPop = pmsPopId === emp.id;
                  const stampText =
                    chosen === 'promote'
                      ? 'PROMOTE / BONUS'
                      : chosen === 'pip'
                        ? 'PIP + L&D QUEUED'
                        : chosen === 'offboard'
                          ? 'OFFBOARDING'
                          : '';
                  return (
                    <div
                      key={emp.id}
                      className={`relative rounded-xl border-2 p-2.5 flex flex-col gap-2 bg-white transition-all ${
                        chosen
                          ? isCorrect
                            ? 'border-emerald-500 bg-emerald-50/50 shadow-md'
                            : 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-300'
                          : 'border-[#d4c4a1]'
                      }`}>
                      {chosen && (
                        <div
                          className={`pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded border-2 font-black text-[9.5px] tracking-wider uppercase -rotate-6 shadow-sm transition-transform duration-150 ${
                            isPop ? 'scale-110' : 'scale-100'
                          } ${
                            chosen === 'promote'
                              ? 'border-emerald-700 text-emerald-800 bg-emerald-100/95'
                              : chosen === 'pip'
                                ? 'border-amber-700 text-amber-900 bg-amber-100/95'
                                : 'border-rose-700 text-rose-800 bg-rose-100/95'
                          }`}
                          style={{fontFamily: THEME.displayFont}}>
                          {stampText}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <SpriteAvatar
                          spriteId={emp.spriteId}
                          characterId={emp.characterId}
                          size={46}
                        />
                        <div className="min-w-0">
                          <div
                            className="text-xs sm:text-sm font-extrabold text-[#102a36] truncate"
                            style={{fontFamily: THEME.displayFont}}>
                            {emp.name}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-600 truncate">
                            {emp.role} • {emp.department}
                          </div>
                          <span
                            className={`inline-block mt-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-black ${
                              emp.kpiPct >= 85
                                ? 'bg-emerald-100 text-emerald-800'
                                : emp.kpiPct >= 50
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-800'
                            }`}>
                            {emp.statusTag}
                          </span>
                        </div>
                      </div>

                      {/* Metric Bars: KPI Score, Attendance, Teamwork */}
                      <div className="flex flex-col gap-1.5 bg-[#faf6ec] p-2 rounded-lg border border-[#e6dcc6]">
                        {(
                          [
                            {
                              label: 'KPI Score',
                              val: emp.kpiPct,
                              highlight: true,
                            },
                            {
                              label: 'Attendance',
                              val: emp.attendancePct,
                              highlight: false,
                            },
                            {
                              label: 'Teamwork',
                              val: emp.teamworkPct,
                              highlight: false,
                            },
                          ] as const
                        ).map((m) => (
                          <div key={m.label} className="flex flex-col gap-0.5">
                            <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                              <span
                                className={
                                  m.highlight
                                    ? 'text-[#102a36]'
                                    : 'text-slate-600'
                                }>
                                {m.label}
                              </span>
                              <span
                                className={`tabular-nums ${
                                  m.val >= 85
                                    ? 'text-emerald-700'
                                    : m.val >= 50
                                      ? 'text-amber-700'
                                      : 'text-rose-700'
                                }`}>
                                {m.val}%
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  m.val >= 85
                                    ? 'bg-emerald-500'
                                    : m.val >= 50
                                      ? 'bg-amber-400'
                                      : 'bg-rose-500'
                                }`}
                                style={{width: `${m.val}%`}}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* 3 Tactile Rubber-Stamp Buttons */}
                      <div className="mt-auto flex flex-col gap-1">
                        {(
                          [
                            {
                              action: 'promote' as const,
                              label: '★ PROMOTE / BONUS',
                              idleCls:
                                'bg-emerald-600 hover:bg-emerald-500 text-white',
                              activeCls:
                                'bg-emerald-800 text-white ring-2 ring-emerald-300',
                            },
                            {
                              action: 'pip' as const,
                              label: '📘 ISSUE PIP + SKILL TRAINING',
                              idleCls:
                                'bg-amber-400 hover:bg-amber-300 text-slate-950',
                              activeCls:
                                'bg-amber-500 text-slate-950 ring-2 ring-amber-700',
                            },
                            {
                              action: 'offboard' as const,
                              label: '🚪 START OFFBOARDING',
                              idleCls:
                                'bg-rose-600 hover:bg-rose-500 text-white',
                              activeCls:
                                'bg-rose-800 text-white ring-2 ring-rose-300',
                            },
                          ] as const
                        ).map((btn) => {
                          const isSelected = chosen === btn.action;
                          return (
                            <button
                              key={btn.action}
                              type="button"
                              disabled={finalStamped || inputsBlockedByTimeout}
                              onClick={() => {
                                gameAudio.playMeleePunch();
                                setPmsPopId(emp.id);
                                window.setTimeout(() => setPmsPopId(null), 180);
                                setPmsStamps((prev) => ({
                                  ...prev,
                                  [emp.id]: btn.action,
                                }));
                                if (btn.action === emp.expectedAction) {
                                  gameAudio.playCoinPickup();
                                  setFeedback({
                                    text: `Accurate stamp on ${emp.name} (${emp.kpiPct}% KPI)! ✓`,
                                    good: true,
                                  });
                                } else {
                                  if (isHardMode) {
                                    onCriticalMistake?.(
                                      'trust',
                                      'Wrong PMS Review Action',
                                    );
                                  }
                                  const hint =
                                    emp.expectedAction === 'promote'
                                      ? 'KPI 85%+ requires PROMOTE / BONUS'
                                      : emp.expectedAction === 'pip'
                                        ? 'KPI 50%–84% requires ISSUE PIP + SKILL TRAINING'
                                        : 'KPI < 50% requires START OFFBOARDING';
                                  flagHardModeMistake(
                                    `Mis-stamped ${emp.name} (${emp.kpiPct}% KPI): ${hint}. Re-stamp to fix!${isHardMode ? ' (-20% Trust Hard Mode Penalty!)' : ''}`,
                                  );
                                }
                              }}
                              className={`min-h-[42px] px-2 py-1 rounded-lg font-black text-[10.5px] transition-all active:scale-95 ${
                                isSelected ? btn.activeCls : btn.idleCls
                              }`}>
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!allPmsAccurate && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!allPmsAccurate) {
                    flagHardModeMistake(
                      'Accurately stamp all 3 employee KPI scorecards before submitting!',
                    );
                    return;
                  }
                  triggerStampAndFinish(undefined, true, {
                    bannerToast:
                      'PMS Review Complete — PIP & Promoted Staff Queued for L&D Skill Training!',
                  });
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                  allPmsAccurate
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ PMS ACTIONS RECORDED & L&D QUEUED!'
                  : allPmsAccurate
                    ? isZeroRewardLocked
                      ? 'CLEAR PMS REVIEW (0 Reward — Clear Only) →'
                      : 'SUBMIT PMS ACTIONS (+6% Trust • +5% Happy) →'
                    : `Accurately stamp all 3 employee report cards (${
                        pmsCards.filter(
                          (c) => pmsStamps[c.id] === c.expectedAction,
                        ).length
                      }/3)`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 20. L&D SKILL & TECH COURSE ASSIGNER (45s — 4x4 MATCH BOARD)  */}
          {/* ============================================================= */}
          {kind === 'ld_course_assigner' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Tap an <strong>employee</strong> then a matching{' '}
                  <strong className="text-amber-300">Skill Course badge</strong>{' '}
                  (or drag &amp; drop) to enroll all 4 staff!
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  Matched: {Object.keys(ldAssignments).length}/4
                </span>
              </div>

              {/* 4 Employee Need Cards (2x2 Grid) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ldBoard.employees.map((emp) => {
                  const assignedId = ldAssignments[emp.id];
                  const assignedCourse = ldBoard.courses.find(
                    (c) => c.id === assignedId,
                  );
                  const isSelected = selectedLdEmpId === emp.id;
                  const isError = ldErrorEmpIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      disabled={finalStamped || inputsBlockedByTimeout}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const incoming = dragLdCourseId ?? selectedLdCourseId;
                        if (incoming) assignLdCourseToEmployee(emp.id, incoming);
                      }}
                      onClick={() => {
                        if (selectedLdCourseId) {
                          assignLdCourseToEmployee(emp.id, selectedLdCourseId);
                        } else if (isSelected) {
                          gameAudio.playCrispClick();
                          setSelectedLdEmpId(null);
                        } else if (assignedCourse) {
                          // Tap an assigned card to clear or re-select cleanly
                          gameAudio.playCrispClick();
                          setLdErrorEmpIds([]);
                          setLdAssignments((prev) => {
                            const copy = {...prev};
                            delete copy[emp.id];
                            return copy;
                          });
                          setSelectedLdEmpId(emp.id);
                        } else {
                          gameAudio.playCrispClick();
                          setSelectedLdEmpId(emp.id);
                        }
                      }}
                      className={`min-h-[92px] p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-1.5 ${
                        isError
                          ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400 animate-pulse'
                          : isSelected
                            ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400 scale-[1.01] shadow-md'
                            : assignedCourse
                              ? `${assignedCourse.bgClass} ${assignedCourse.borderClass}`
                              : 'bg-white hover:bg-amber-50/50 border-[#d4c4a1]'
                      }`}>
                      <div className="flex items-center justify-between gap-2 w-full">
                        <div className="flex items-center gap-2 min-w-0">
                          <SpriteAvatar
                            spriteId={emp.spriteId}
                            characterId={emp.characterId}
                            size={40}
                          />
                          <div className="min-w-0">
                            <div
                              className="text-xs sm:text-sm font-extrabold text-[#102a36] truncate"
                              style={{fontFamily: THEME.displayFont}}>
                              {emp.name}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-600 truncate">
                              {emp.role} • {emp.department}
                            </div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#102a36] text-amber-300 text-[9.5px] font-extrabold shrink-0 max-w-[140px] truncate">
                          {emp.needTag}
                        </span>
                      </div>

                      {assignedCourse ? (
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 shadow-sm">
                          <span className="text-xs font-black text-[#102a36] flex items-center gap-1.5 truncate">
                            <span>{assignedCourse.icon}</span>
                            <span className="truncate">
                              {assignedCourse.label}
                            </span>
                          </span>
                          <span className="text-[10px] font-black text-slate-500 shrink-0">
                            {isError ? '✕ Swap' : 'Tap to Clear'}
                          </span>
                        </div>
                      ) : (
                        <div className="px-2 py-1.5 rounded-lg border border-dashed border-slate-400/70 text-[11px] font-bold text-slate-600 text-center bg-slate-50">
                          {selectedLdCourseId
                            ? 'Tap Here to Assign Selected Course'
                            : isSelected
                              ? 'Now Tap a Skill Course Badge Below ↓'
                              : 'Tap Employee or Drop Course Badge Here'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 4 Color-Coded Skill Course Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ldBoard.courses.map((course) => {
                  const isUsed = assignedCourseIds.has(course.id);
                  const isSelected = selectedLdCourseId === course.id;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      draggable={!finalStamped && !inputsBlockedByTimeout}
                      disabled={finalStamped || inputsBlockedByTimeout}
                      onDragStart={() => {
                        setDragLdCourseId(course.id);
                        setSelectedLdCourseId(course.id);
                      }}
                      onDragEnd={() => setDragLdCourseId(null)}
                      onClick={() => {
                        if (selectedLdEmpId) {
                          assignLdCourseToEmployee(selectedLdEmpId, course.id);
                        } else {
                          gameAudio.playCrispClick();
                          setSelectedLdCourseId((cur) =>
                            cur === course.id ? null : course.id,
                          );
                        }
                      }}
                      className={`min-h-[78px] p-2 rounded-xl border-2 text-center flex flex-col items-center justify-between gap-1 transition-all ${
                        isSelected
                          ? `${course.bgClass} border-amber-500 ring-2 ring-amber-400 scale-[1.03] shadow-md`
                          : isUsed
                            ? `${course.bgClass} ${course.borderClass} opacity-70`
                            : `${course.bgClass} ${course.borderClass} hover:scale-[1.02] shadow-sm`
                      }`}>
                      <span className="text-xl leading-none">
                        {course.icon}
                      </span>
                      <div className="text-[11px] font-black text-[#102a36] leading-tight">
                        {course.label}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${course.pillClass}`}>
                        {isUsed ? '✓ Assigned' : course.deptTag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!allFourLdAssigned && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!allFourLdAssigned) {
                    flagHardModeMistake(
                      'Match all 4 employees to their required Skill Courses first!',
                    );
                    return;
                  }
                  const wrong = ldBoard.employees
                    .filter((e) => ldAssignments[e.id] !== e.expectedCourseId)
                    .map((e) => e.id);
                  if (wrong.length === 0) {
                    triggerStampAndFinish(undefined, false, {
                      bannerToast:
                        'L&D Skill Training Assigned — 4 Staff Enrolled!',
                    });
                  } else {
                    setLdErrorEmpIds(wrong);
                    flagHardModeMistake(
                      `${wrong.length} course match${wrong.length === 1 ? '' : 'es'} don’t fit the employee need — tap or drag to swap red cards!`,
                    );
                  }
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                  allFourLdAssigned && ldErrorEmpIds.length === 0
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ ALL 4 L&D COURSES ASSIGNED!'
                  : allFourLdAssigned
                    ? 'CONFIRM & ASSIGN L&D COURSES →'
                    : `Match all 4 employees to Skill Courses (${Object.keys(ldAssignments).length}/4)`}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 21A. EXIT OFFBOARDING STEP 1 — HR INTERVIEW ROOM CHECKLIST    */}
          {/* ============================================================= */}
          {kind === 'exit_interview' && (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={54}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                      Step 1/3 • Exit Interview
                    </span>
                    {payload.departmentLabel && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-800 text-teal-100 text-[10px] font-bold">
                        {payload.departmentLabel}
                      </span>
                    )}
                  </div>
                  <div
                    className="text-base font-extrabold text-amber-300 truncate mt-0.5"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold truncate">
                    {payload.subjectRole}
                  </div>
                </div>
                {finalStamped && (
                  <div className="px-2.5 py-1 rounded-lg border-4 border-emerald-400 text-emerald-300 font-black text-xs uppercase -rotate-6 shrink-0">
                    RELIEVING STAMPED
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-xs text-[#12222c]">
                <span className="font-black uppercase text-[10px] tracking-wider text-amber-900 block mb-0.5">
                  HR Separation File Context
                </span>
                <span className="font-semibold">
                  {payload.exitContextSummary ??
                    'Employee submitted formal separation notice and is ready for offboarding clearance.'}
                </span>
              </div>

              {/* 1. Select Matching Exit Reason Tag */}
              <div className="flex flex-col gap-1.5">
                <div className="text-xs font-extrabold text-[#102a36]">
                  1. Select the Matching Exit Reason Tag:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {EXIT_REASON_OPTIONS.map((opt) => {
                    const isPicked = selectedExitReason === opt.key;
                    const isMatch = opt.key === expectedExitReason;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={finalStamped || inputsBlockedByTimeout}
                        onClick={() => {
                          setSelectedExitReason(opt.key);
                          if (isMatch) {
                            gameAudio.playCoinPickup();
                            setFeedback({
                              text: `Exit Reason verified: ${opt.label} ✓`,
                              good: true,
                            });
                          } else {
                            if (isHardMode) {
                              onCriticalMistake?.(
                                'trust',
                                'Wrong Offboarding Compliance Tag',
                              );
                            }
                            flagHardModeMistake(
                              `Check the HR Separation File Context above — "${opt.shortBadge}" doesn’t match this employee’s exit record!${isHardMode ? ' (-20% Trust Hard Mode Penalty!)' : ''}`,
                            );
                          }
                        }}
                        className={`min-h-[46px] p-2 rounded-xl border-2 text-xs font-extrabold text-center transition-all ${
                          isPicked
                            ? isMatch
                              ? 'bg-emerald-600 border-emerald-800 text-white shadow-md'
                              : 'bg-rose-600 border-rose-800 text-white'
                            : 'bg-white hover:bg-amber-50 border-[#d4c4a1] text-[#102a36]'
                        }`}>
                        {isPicked && isMatch ? '✓ ' : ''}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Quick 3-Point Clearance Checks */}
              <div className="flex flex-col gap-1.5">
                <div className="text-xs font-extrabold text-[#102a36]">
                  2. Complete 3 Quick Clearance Checks:
                </div>
                {(
                  [
                    'Knowledge Transfer Confirmed',
                    'NDA Acknowledged',
                    'Feedback Logged',
                  ] as const
                ).map((label, idx) => {
                  const checked = exitChecks[idx];
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={checked || finalStamped || inputsBlockedByTimeout}
                      onClick={() => {
                        gameAudio.playFootstepStone();
                        gameAudio.playCoinPickup();
                        setExitChecks((prev) => {
                          const next: [boolean, boolean, boolean] = [
                            prev[0],
                            prev[1],
                            prev[2],
                          ];
                          next[idx] = true;
                          return next;
                        });
                      }}
                      className={`w-full min-h-[46px] px-3 py-2 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                        checked
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                          : 'bg-white hover:bg-amber-50 border-[#d4c4a1] text-[#102a36]'
                      }`}>
                      <span className="text-xs sm:text-sm font-extrabold">
                        {idx + 1}. {label}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black shrink-0 ${
                          checked
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#102a36] text-amber-300'
                        }`}>
                        {checked ? '✓ DONE' : 'CHECK'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!exitInterviewReady && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!exitInterviewReady) {
                    flagHardModeMistake(
                      'Select the matching Exit Reason tag and tick all 3 clearance checks first!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base uppercase tracking-wide shadow-xl transition-all ${
                  exitInterviewReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ RELIEVING LETTER STAMPED! NEXT: IT DESK →'
                  : exitInterviewReady
                    ? 'STAMP RELIEVING LETTER →'
                    : 'Select matching Exit Reason & tick all 3 clearance checks'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 21B. EXIT OFFBOARDING STEP 2 — IT PICKUP DESK ASSET RETURN    */}
          {/* ============================================================= */}
          {kind === 'exit_it_assets' && (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={54}
                />
                <div className="min-w-0 flex-1">
                  <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-black uppercase">
                    Step 2/3 • IT Asset Collection
                  </span>
                  <div
                    className="text-base font-extrabold text-amber-300 truncate mt-0.5"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName} — {payload.subjectRole}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold">
                    Verify &amp; collect both assigned corporate IT assets
                    before Final Settlement!
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={
                    itAssetsCollected.laptop ||
                    finalStamped ||
                    inputsBlockedByTimeout
                  }
                  onClick={() => {
                    gameAudio.playFootstepStone();
                    gameAudio.playCoinPickup();
                    setItAssetsCollected((prev) => ({...prev, laptop: true}));
                    setFeedback({
                      text: `Company Laptop (LAP-${4100 + seed}) logged & wiped cleanly! ✓`,
                      good: true,
                    });
                  }}
                  className={`min-h-[126px] p-3.5 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                    itAssetsCollected.laptop
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-inner'
                      : 'bg-white hover:bg-amber-50 border-[#d4c4a1] hover:border-amber-500 shadow-sm active:scale-95'
                  }`}>
                  <img
                    src="assets/images/item_laptop.png"
                    alt="Company Laptop"
                    className="w-12 h-12 object-contain"
                  />
                  <div className="text-sm font-black text-[#102a36]">
                    Company Laptop
                  </div>
                  <span className="text-[10.5px] font-mono font-bold text-slate-500">
                    Asset Tag: LAP-{4100 + seed}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black ${
                      itAssetsCollected.laptop
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#102a36] text-amber-300'
                    }`}>
                    {itAssetsCollected.laptop
                      ? '✓ COLLECTED'
                      : 'TAP TO COLLECT'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    itAssetsCollected.badge ||
                    finalStamped ||
                    inputsBlockedByTimeout
                  }
                  onClick={() => {
                    gameAudio.playFootstepStone();
                    gameAudio.playCoinPickup();
                    setItAssetsCollected((prev) => ({...prev, badge: true}));
                    setFeedback({
                      text: `Corporate ID Badge (HQ-${7200 + seed}) collected & door access revoked! ✓`,
                      good: true,
                    });
                  }}
                  className={`min-h-[126px] p-3.5 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                    itAssetsCollected.badge
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-inner'
                      : 'bg-white hover:bg-amber-50 border-[#d4c4a1] hover:border-amber-500 shadow-sm active:scale-95'
                  }`}>
                  <span className="text-4xl leading-none">🪪</span>
                  <div className="text-sm font-black text-[#102a36]">
                    Corporate ID Badge
                  </div>
                  <span className="text-[10.5px] font-mono font-bold text-slate-500">
                    Badge ID: HQ-{7200 + seed}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black ${
                      itAssetsCollected.badge
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#102a36] text-amber-300'
                    }`}>
                    {itAssetsCollected.badge
                      ? '✓ REVOKED & LOGGED'
                      : 'TAP TO COLLECT'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={
                  (!exitAssetsReady && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!exitAssetsReady) {
                    flagHardModeMistake(
                      'Collect both Company Laptop and Corporate ID Badge before confirming!',
                    );
                    return;
                  }
                  triggerStampAndFinish();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base uppercase tracking-wide shadow-xl transition-all ${
                  exitAssetsReady
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ ASSETS CLEARED! NEXT: FINANCE TERMINAL →'
                  : exitAssetsReady
                    ? 'CONFIRM IT ASSET RETURN →'
                    : 'Tap both Company Laptop & Corporate ID Badge to verify return'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 21C. EXIT OFFBOARDING STEP 3 — FINANCE FINAL SETTLEMENT       */}
          {/* STRICT FICTIONAL UNITS: CREDITS & DAYS ONLY!                  */}
          {/* ============================================================= */}
          {kind === 'exit_finance_settlement' && (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#102a36] text-white">
                <SpriteAvatar
                  spriteId={payload.subjectSpriteId}
                  characterId={payload.subjectCharacterId}
                  size={54}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black uppercase">
                      Step 3/3 • Final Settlement
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-800 text-emerald-200 text-[10px] font-bold">
                      IT Assets Returned ✓
                    </span>
                  </div>
                  <div
                    className="text-base font-extrabold text-amber-300 truncate mt-0.5"
                    style={{fontFamily: THEME.displayFont}}>
                    {payload.subjectName} — {payload.subjectRole}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold">
                    {payload.departmentLabel ?? 'Department Floor'} • Desk will
                    reopen as VACANT on approval
                  </div>
                </div>
                {finalStamped && (
                  <div className="px-2.5 py-1 rounded-lg border-4 border-emerald-400 text-emerald-300 font-black text-xs uppercase -rotate-6 shrink-0">
                    SETTLED ✓
                  </div>
                )}
              </div>

              {/* Itemized Final Settlement Ledger (Strict Credits & Days) */}
              <div className="rounded-xl border-2 border-[#d4c4a1] bg-white p-3.5 flex flex-col gap-2 shadow-sm">
                <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-1.5">
                  <span className="text-xs font-black uppercase tracking-wider text-[#102a36]">
                    Full &amp; Final Settlement Statement
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-black">
                    Units: Credits / Days
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 text-xs sm:text-sm font-mono text-[#12222c] bg-[#faf6ec] p-3 rounded-lg border border-[#e6dcc6]">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Prorated Final Pay ({settlement.proratedDays} Days)
                    </span>
                    <span className="font-extrabold tabular-nums">
                      {settlement.proratedCredits.toLocaleString()} Credits
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Accrued Leave Encashment ({settlement.accruedLeaveDays}{' '}
                      Days)
                    </span>
                    <span className="font-extrabold tabular-nums">
                      {settlement.leaveCredits.toLocaleString()} Credits
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-emerald-800">
                    <span>IT Asset Recovery Deduction (Laptop &amp; Badge)</span>
                    <span className="font-extrabold tabular-nums">
                      0 Credits
                    </span>
                  </div>
                  <div className="border-t-2 border-dashed border-slate-400 mt-1 pt-2 flex items-center justify-between text-sm sm:text-base font-black text-[#102a36]">
                    <span>Net Full &amp; Final Payout</span>
                    <span className="text-emerald-700 tabular-nums">
                      {settlement.totalCredits.toLocaleString()} Credits
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={finalStamped || inputsBlockedByTimeout}
                onClick={() => triggerStampAndFinish(undefined, true)}
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-base uppercase tracking-wide shadow-xl border-2 border-emerald-900 transition-all">
                {finalStamped
                  ? '✓ FINAL SETTLEMENT APPROVED — DESK VACATED!'
                  : 'APPROVE FINAL SETTLEMENT →'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* 22. EMPLOYEE ENGAGEMENT & CELEBRATION HUB (50s — 4 ZONES)     */}
          {/* ============================================================= */}
          {kind === 'engagement_hub' && (
            <>
              <div
                className={`px-3 py-2 rounded-xl ${engagementTheme.headerBg} text-white text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 shadow`}>
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-base leading-none shrink-0">
                    {engagementTheme.emoji}
                  </span>
                  <span className="whitespace-normal break-words leading-snug">
                    Tap-to-select or drag each supply item into its matching
                    venue zone!
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-xs font-black shrink-0">
                  Placed: {placedHubItemIds.size}/4
                </span>
              </div>

              {/* Colorful Theme-Styled Venue Floorplan / Stage (4 Spatial Target Zones) */}
              <div
                className={`rounded-2xl border-2 p-3 ${engagementTheme.stageBg} ${engagementTheme.stageBorder} shadow-inner flex flex-col gap-2`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-[#102a36]">
                    {engagementTheme.emoji} {engagementTheme.venueSubtitle}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${engagementTheme.badgeClass}`}>
                    {engagementTheme.title}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ENGAGEMENT_ZONES.map((zone) => {
                    const placedItemId = placedHubZones[zone.id];
                    const placedItem = placedItemId
                      ? engagementSupplyTray.find((i) => i.id === placedItemId)
                      : null;
                    const isZoneSelected = selectedHubZoneId === zone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        disabled={
                          Boolean(placedItem) ||
                          finalStamped ||
                          inputsBlockedByTimeout
                        }
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const incoming = dragHubItemId ?? selectedHubItemId;
                          if (incoming) {
                            tryPlaceEngagementItem(incoming, zone.id);
                          }
                        }}
                        onClick={() => {
                          if (selectedHubItemId) {
                            tryPlaceEngagementItem(selectedHubItemId, zone.id);
                          } else {
                            gameAudio.playCrispClick();
                            setSelectedHubZoneId((cur) =>
                              cur === zone.id ? null : zone.id,
                            );
                          }
                        }}
                        className={`min-h-[82px] p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-1.5 ${
                          placedItem
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950 shadow-sm scale-[1.01]'
                            : isZoneSelected || selectedHubItemId
                              ? 'bg-white border-amber-500 ring-2 ring-amber-400 hover:bg-amber-50'
                              : 'bg-white/85 border-dashed border-slate-400 hover:border-[#14967f] text-[#102a36]'
                        }`}>
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="text-xs sm:text-sm font-black text-[#102a36]">
                            {zone.zoneLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              placedItem
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#102a36] text-amber-300'
                            }`}>
                            {placedItem ? '✓ SET' : `Needs: ${zone.expectedShort}`}
                          </span>
                        </div>

                        {placedItem ? (
                          <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white border border-emerald-300">
                            <span className="text-xl leading-none">
                              {placedItem.emoji}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-black text-emerald-900 truncate">
                                {placedItem.themedLabel}
                              </div>
                              <div className="text-[10px] font-bold text-emerald-700">
                                Snapped into {zone.zoneLabel} ✓
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] font-semibold text-slate-600">
                            {selectedHubItemId
                              ? `Tap here to place selected item on ${zone.zoneLabel}`
                              : isZoneSelected
                                ? 'Now tap the matching supply item below ↓'
                                : zone.slotHint}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 Supply Items Tray (Shuffled — Click or Drag!) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {engagementSupplyTray.map((item) => {
                  const placed = placedHubItemIds.has(item.id);
                  const isSelected = selectedHubItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable={
                        !placed && !finalStamped && !inputsBlockedByTimeout
                      }
                      disabled={placed || finalStamped || inputsBlockedByTimeout}
                      onDragStart={() => {
                        setDragHubItemId(item.id);
                        setSelectedHubItemId(item.id);
                      }}
                      onDragEnd={() => setDragHubItemId(null)}
                      onClick={() => {
                        if (selectedHubZoneId) {
                          tryPlaceEngagementItem(item.id, selectedHubZoneId);
                        } else {
                          gameAudio.playCrispClick();
                          setSelectedHubItemId((cur) =>
                            cur === item.id ? null : item.id,
                          );
                        }
                      }}
                      className={`min-h-[84px] p-2 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-1 transition-all ${
                        placed
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-800 opacity-55 scale-95'
                          : isSelected
                            ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400 scale-[1.03] shadow-md text-[#102a36]'
                            : 'bg-white hover:bg-amber-50 border-[#102a36]/40 hover:border-amber-500 text-[#102a36] shadow-sm active:scale-95'
                      }`}>
                      <span className="text-2xl leading-none">{item.emoji}</span>
                      <span className="text-xs font-black leading-tight">
                        {placed ? `✓ ${item.shortLabel}` : item.shortLabel}
                      </span>
                      <span className="text-[9.5px] font-semibold text-slate-600 leading-tight line-clamp-1">
                        {item.themedLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* ============================================================= */}
          {/* 23. REIMBURSEMENT CLAIM INSPECTOR: BILL VS. NO-BILL (45s)     */}
          {/* ============================================================= */}
          {kind === 'reimbursement_inspector' && (
            <>
              {/* Prominent Policy Rule Bar */}
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-white border-2 border-amber-400/80 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                <div className="text-xs sm:text-sm font-extrabold">
                  <span className="text-amber-300 uppercase tracking-wide">
                    POLICY RULE:{' '}
                  </span>
                  Must have{' '}
                  <strong className="text-emerald-300">
                    Valid Bill Attached
                  </strong>{' '}
                  AND be{' '}
                  <strong className="text-sky-300">within Policy Limit</strong>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black shrink-0">
                  Stamped:{' '}
                  {
                    reimbursementClaims.filter(
                      (c) => reimbStamps[c.id] === c.expectedAction,
                    ).length
                  }
                  /4
                </span>
              </div>

              {/* 4 Visual Employee Reimbursement Claim Folders (Strict Credits!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {reimbursementClaims.map((claim) => {
                  const chosen = reimbStamps[claim.id];
                  const isCorrect = chosen === claim.expectedAction;
                  const isPop = reimbPopId === claim.id;
                  const stampLabel =
                    chosen === 'approve'
                      ? 'APPROVED'
                      : chosen === 'reject_no_bill'
                        ? 'REJECT — NO BILL'
                        : chosen === 'reject_over_limit'
                          ? 'REJECT — OVER LIMIT'
                          : '';
                  const isOverLimit =
                    claim.claimedCredits > claim.policyLimitCredits;

                  return (
                    <div
                      key={claim.id}
                      className={`relative rounded-xl border-2 p-2.5 bg-white flex flex-col gap-1.5 shadow-sm transition-all ${
                        chosen
                          ? isCorrect
                            ? 'border-emerald-500 bg-emerald-50/40'
                            : 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-300'
                          : 'border-[#d4c4a1]'
                      }`}>
                      {chosen && (
                        <div
                          className={`pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded border-2 font-black text-[9.5px] tracking-wider uppercase -rotate-6 shadow-sm transition-transform duration-150 ${
                            isPop ? 'scale-110' : 'scale-100'
                          } ${
                            chosen === 'approve'
                              ? 'border-emerald-700 text-emerald-800 bg-emerald-100/95'
                              : chosen === 'reject_no_bill'
                                ? 'border-amber-700 text-amber-900 bg-amber-100/95'
                                : 'border-rose-700 text-rose-800 bg-rose-100/95'
                          }`}
                          style={{fontFamily: THEME.displayFont}}>
                          {stampLabel}
                        </div>
                      )}

                      {/* Claim Folder Header */}
                      <div className="flex items-center gap-2 border-b border-dashed border-slate-300 pb-1">
                        <span className="text-xl leading-none shrink-0">
                          {claim.icon}
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-xs sm:text-sm font-black text-[#102a36] truncate"
                            style={{fontFamily: THEME.displayFont}}>
                            {claim.category}
                          </div>
                          <div className="text-[10.5px] font-semibold text-slate-600 truncate">
                            {claim.employee} • {claim.department}
                          </div>
                        </div>
                      </div>

                      {/* Claimed Credits vs Policy Limit + Visual Receipt Attachment Stub */}
                      <div className="flex flex-col gap-1.5 bg-[#faf6ec] p-2 rounded-lg border border-[#e6dcc6] text-xs">
                        <div className="flex items-center justify-between gap-2 font-mono">
                          <span className="font-bold text-slate-600">
                            Claimed Amount:
                          </span>
                          <span
                            className={`font-black tabular-nums ${
                              isOverLimit ? 'text-rose-700' : 'text-[#102a36]'
                            }`}>
                            {claim.claimedCredits.toLocaleString()} Credits
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] bg-sky-100/80 px-1.5 py-0.5 rounded text-sky-950 font-extrabold">
                          <span>Policy Limit:</span>
                          <span className="tabular-nums">
                            {claim.policyLimitCredits.toLocaleString()} Credits
                          </span>
                        </div>

                        {claim.hasValidBill ? (
                          <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-emerald-100 border border-emerald-400 text-emerald-900 text-[10.5px] font-black">
                            <span>🧾 ✓ Valid Bill Attached</span>
                            <span className="font-mono text-[9.5px] bg-white/80 px-1.5 py-0.2 rounded border border-emerald-300">
                              {claim.receiptRef}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-rose-100 border-2 border-dashed border-rose-500 text-rose-800 text-[10.5px] font-black">
                            <span>✗ NO BILL ATTACHED</span>
                            <span className="text-[9.5px] uppercase tracking-wider">
                              Missing Stub
                            </span>
                          </div>
                        )}
                      </div>

                      {/* 3 Tactile Rubber-Stamp Buttons */}
                      <div className="grid grid-cols-3 gap-1 mt-auto">
                        {(
                          [
                            {
                              action: 'approve' as const,
                              label: 'APPROVE',
                              idleCls:
                                'bg-emerald-600 hover:bg-emerald-500 text-white',
                              activeCls:
                                'bg-emerald-800 text-white ring-2 ring-emerald-300',
                            },
                            {
                              action: 'reject_no_bill' as const,
                              label: 'REJECT — NO BILL',
                              idleCls:
                                'bg-amber-400 hover:bg-amber-300 text-slate-950',
                              activeCls:
                                'bg-amber-500 text-slate-950 ring-2 ring-amber-800',
                            },
                            {
                              action: 'reject_over_limit' as const,
                              label: 'REJECT — OVER LIMIT',
                              idleCls:
                                'bg-rose-600 hover:bg-rose-500 text-white',
                              activeCls:
                                'bg-rose-800 text-white ring-2 ring-rose-300',
                            },
                          ] as const
                        ).map((btn) => {
                          const isSelected = chosen === btn.action;
                          return (
                            <button
                              key={btn.action}
                              type="button"
                              disabled={finalStamped || inputsBlockedByTimeout}
                              onClick={() => {
                                gameAudio.playMeleePunch();
                                setReimbPopId(claim.id);
                                window.setTimeout(
                                  () => setReimbPopId(null),
                                  180,
                                );
                                setReimbStamps((prev) => ({
                                  ...prev,
                                  [claim.id]: btn.action,
                                }));
                                if (btn.action === claim.expectedAction) {
                                  gameAudio.playCoinPickup();
                                  setFeedback({
                                    text: `✓ Accurate stamp on ${claim.category} (${claim.employee})!`,
                                    good: true,
                                  });
                                } else {
                                  if (isHardMode) {
                                    onCriticalMistake?.(
                                      'budget',
                                      'Wrong Reimbursement Compliance Stamp',
                                    );
                                  }
                                  flagHardModeMistake(
                                    `Re-check ${claim.category}: ${claim.reasonHint}${isHardMode ? ' (-20% Budget Hard Mode Penalty!)' : ''}`,
                                  );
                                }
                              }}
                              className={`min-h-[42px] px-1 py-1 rounded-lg font-black text-[9.5px] sm:text-[10px] leading-tight text-center transition-all active:scale-95 ${
                                isSelected ? btn.activeCls : btn.idleCls
                              }`}>
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  (!allReimbAccurate && !isHardMode) ||
                  finalStamped ||
                  inputsBlockedByTimeout
                }
                onClick={() => {
                  if (!allReimbAccurate) {
                    flagHardModeMistake(
                      'Accurately stamp all 4 reimbursement claim folders before submitting!',
                    );
                    return;
                  }
                  triggerStampAndFinish(undefined, true, {
                    bannerToast:
                      'Reimbursement Claims Audited! +6% Budget • +5% Trust',
                  });
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                  allReimbAccurate
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : isHardMode
                      ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                }`}>
                {finalStamped
                  ? '✓ REIMBURSEMENT CLAIMS PROCESSED!'
                  : allReimbAccurate
                    ? isZeroRewardLocked
                      ? 'CLEAR CLAIM AUDIT (0 Reward — Clear Only) →'
                      : 'SUBMIT CLAIM AUDIT (+6% Budget • +5% Trust) →'
                    : 'Accurately stamp all 4 claim folders above (4/4)'}
              </button>
            </>
          )}

          {/* ============================================================= */}
          {/* EASY MODE OVERDUE TIMEOUT OVERLAY (UNTOUCHED IN EASY MODE)    */}
          {/* ============================================================= */}
          {!isHardMode && effectiveTimedOut && !finalStamped && (
            <div className="absolute inset-0 z-20 rounded-2xl bg-[#091920]/92 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-5 text-center gap-2.5 overflow-y-auto">
              <div className="px-3.5 py-1 rounded-full bg-rose-600 border-2 border-amber-300 text-white text-xs font-black uppercase tracking-wider shadow-lg">
                ⚠ PENDING (OVERDUE)
              </div>
              <h3
                className="text-xl sm:text-3xl font-black text-amber-300 leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                Timer Expired!
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 max-w-md font-semibold leading-snug">
                This task is now marked{' '}
                <strong className="text-amber-300">⚠ PENDING (OVERDUE)</strong>{' '}
                ({overduePenaltyHint ?? (isHardMode ? '-12% / -6% Hard Mode penalty applied' : '-6% Trust penalty applied')}). Finish it on retry to clear your
                checklist —{' '}
                <strong className="text-slate-300">
                  0 pts &amp; 0 KPI rewards on retry
                </strong>
                .
              </p>
              <div className="w-full max-w-md flex flex-col gap-2 mt-1">
                <button
                  type="button"
                  onClick={handleRetryTimedMiniGame}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-xl border-2 border-slate-900 flex items-center justify-center gap-2 transition-colors">
                  <RotateCw className="w-4 h-4 shrink-0" />
                  <span>Retry Pending Task (0 Reward — Clear Only)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-1.5 transition-colors">
                  <X className="w-4 h-4 shrink-0" />
                  <span>Close (Remains Pending)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MenuOverlay>
  );
}
