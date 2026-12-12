// tslint:disable
/* eslint-disable */
import {Clock, Shield, Sparkles, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  DepartmentId,
  InteractivePropType,
  ROOM_META,
  RoomId,
} from './buildingData';
import CharacterPortrait from './CharacterPortrait';
import {
  CharacterId,
  CharacterRegistry,
  getCharacterIdForSprite,
  NpcSpriteId,
  RosterDept,
} from './characterRoster';
import {THEME} from './constants';
import {DifficultyMode} from './hrContent';
import {
  HardModeMistakeBadge,
  HardModeTimeoutBanner,
  PopupTimerPill,
} from './PopupTimerHeader';
import {gameAudio, MenuOverlay} from './utils/helper';

// =========================================================================
// LIVE OFFICE INCIDENT & ESCALATION TYPES
// =========================================================================
export type FacilityAlertKind =
  | 'wifi_down'
  | 'coffee_broken'
  | 'cabin_overbooked'
  | 'restroom_maintenance';

export interface ActiveFacilityAlert {
  id: string;
  kind: FacilityAlertKind;
  title: string;
  shortTitle: string;
  room: RoomId;
  propType: InteractivePropType;
  altPropType?: InteractivePropType;
  actionLabel: string;
  actionVerb: string;
  beaconText: string;
  timeLeft: number;
  maxTime: number;
  drainAccum: number;
}

export type ManagerEscalationKind =
  | 'minimum_workforce'
  | 'performance_followup';

export interface ActiveManagerEscalation {
  id: string;
  kind: ManagerEscalationKind;
  phase: 'meet_manager' | 'mediation';
  managerName: string;
  managerTitle: string;
  managerSpriteId: NpcSpriteId;
  managerCharacterId: CharacterId;
  targetDept: Exclude<DepartmentId, 'hr'>;
  headline: string;
  speechLine: string;
  // Minimum Workforce candidate & budget (strictly LPA!)
  candidateName: string;
  candidateRole: string;
  candidateSpriteId: NpcSpriteId;
  candidateCharacterId: CharacterId;
  candidateExp: string;
  candidateSkills: string[];
  minAcceptLpa: number;
  budgetCapLpa: number;
  sliderMinLpa: number;
  sliderMaxLpa: number;
  // Performance / Instruction Follow-Up employee
  employeeName: string;
  employeeRole: string;
  employeeSpriteId: NpcSpriteId;
  employeeCharacterId: CharacterId;
  issueSummary: string;
  coachingItems: [string, string, string];
  timeLeft: number;
  maxTime: number;
}

export type EmployeeComplaintKind = 'respect_mediation' | 'benefits_query';

export interface ActiveEmployeeComplaint {
  id: string;
  kind: EmployeeComplaintKind;
  phase: 'meet_employee' | 'mediation' | 'terminal';
  employeeName: string;
  employeeRole: string;
  employeeSpriteId: NpcSpriteId;
  employeeCharacterId: CharacterId;
  partnerName: string;
  partnerSpriteId: NpcSpriteId;
  partnerCharacterId: CharacterId;
  headline: string;
  speechLine: string;
  // Benefits & Perks Query ticket (strictly Credits / LPA / plan tiers!)
  benefitCategory: string;
  benefitPlanTier: string;
  benefitEntitlement: string;
  benefitChecklist: [string, string];
  ticketRef: string;
  timeLeft: number;
  maxTime: number;
}

export type LiveIncidentModalPayload =
  | {type: 'facility_repair'; alert: ActiveFacilityAlert}
  | {type: 'manager_workforce'; escalation: ActiveManagerEscalation}
  | {type: 'manager_coaching'; escalation: ActiveManagerEscalation}
  | {type: 'complaint_mediation'; complaint: ActiveEmployeeComplaint}
  | {type: 'complaint_benefits'; complaint: ActiveEmployeeComplaint};

export interface LiveIncidentModalResult {
  type: LiveIncidentModalPayload['type'];
  withinBudget?: boolean;
  offerLpa?: number;
  miniGameMistake?: boolean;
}

export interface RoomIncidentBadge {
  type: 'facility' | 'manager' | 'complaint';
  label: string;
  timeLeft: number;
}

// =========================================================================
// SCENARIO GENERATORS (ROTATING & ZERO REAL-WORLD CURRENCY!)
// =========================================================================
export function createFacilityAlert(
  rotationIdx: number,
  assistOn: boolean,
): ActiveFacilityAlert {
  const maxTime = Math.round(45 * (assistOn ? 1.25 : 1));
  const specs: Array<
    Omit<ActiveFacilityAlert, 'id' | 'timeLeft' | 'maxTime' | 'drainAccum'>
  > = [
    {
      kind: 'wifi_down',
      title: 'Wi-Fi Down on IT Floor!',
      shortTitle: 'Wi-Fi Down (IT)',
      room: 'it',
      propType: 'server_bay',
      actionLabel: 'Reboot Core Router',
      actionVerb: 'Rebooting IT Server Rack Router...',
      beaconText: 'REBOOT ROUTER',
    },
    {
      kind: 'coffee_broken',
      title: 'Coffee Machine Out of Order!',
      shortTitle: 'Coffee Machine Broken',
      room: 'hr',
      propType: 'coffee',
      actionLabel: 'Service Coffee Machine',
      actionVerb: 'Servicing Espresso Boiler & Valve...',
      beaconText: 'SERVICE COFFEE',
    },
    {
      kind: 'cabin_overbooked',
      title: 'Meeting Cabin Overbooked!',
      shortTitle: 'Cabin Overbooked (HR)',
      room: 'hr',
      propType: 'interview_room',
      altPropType: 'mediation_room',
      actionLabel: 'Clear Room Schedule',
      actionVerb: 'Clearing Overlapping Cabin Bookings...',
      beaconText: 'CLEAR SCHEDULE',
    },
    {
      kind: 'restroom_maintenance',
      title: 'Restroom Needs Urgent Maintenance!',
      shortTitle: 'Restroom Maintenance',
      room: 'reception',
      propType: 'reception_desk',
      actionLabel: 'Dispatch Facility Housekeeping',
      actionVerb: 'Dispatching Facility Housekeeping Crew...',
      beaconText: 'DISPATCH CREW',
    },
  ];
  const pick = specs[rotationIdx % specs.length];
  return {
    ...pick,
    id: `fac_${Date.now()}_${rotationIdx}`,
    timeLeft: maxTime,
    maxTime,
    drainAccum: 0,
  };
}

export function createManagerEscalation(
  rotationIdx: number,
  preferredDept: Exclude<DepartmentId, 'hr'>,
  assistOn: boolean,
  registry?: CharacterRegistry,
): ActiveManagerEscalation {
  const maxTime = Math.round(60 * (assistOn ? 1.25 : 1));
  const kind: ManagerEscalationKind =
    rotationIdx % 2 === 0 ? 'minimum_workforce' : 'performance_followup';

  const mgrByDept: Record<
    Exclude<DepartmentId, 'hr'>,
    {
      mgrName: string;
      mgrTitle: string;
      mgrSprite: NpcSpriteId;
      candName: string;
      candRole: string;
      candSprite: NpcSpriteId;
      candSkills: string[];
      empName: string;
      empRole: string;
      empSprite: NpcSpriteId;
    }
  > = {
    it: {
      mgrName: 'Marcus Brooks',
      mgrTitle: 'Engineering Manager',
      mgrSprite: 'coworker_manager',
      candName: 'Layla Hassan',
      candRole: 'Full-Stack Developer',
      candSprite: 'npc_tech_female_alt',
      candSkills: ['React', 'Node.js', 'Cloud Ops'],
      empName: 'Dev Patel',
      empRole: 'Site Reliability Eng',
      empSprite: 'npc_tech_male_alt',
    },
    finance: {
      mgrName: 'Samuel Ortiz',
      mgrTitle: 'Finance Controller',
      mgrSprite: 'npc_exec_male_alt',
      candName: 'Kenji Sato',
      candRole: 'Payroll & Audit Analyst',
      candSprite: 'npc_finance_male',
      candSkills: ['Ledger Audit', 'Compliance', 'ERP'],
      empName: 'Amara Okafor',
      empRole: 'Payroll Specialist',
      empSprite: 'npc_finance_female',
    },
    sales: {
      mgrName: 'Kavita Sharma',
      mgrTitle: 'Sales Director',
      mgrSprite: 'npc_exec_female_alt',
      candName: 'Elena Cruz',
      candRole: 'Enterprise Account Exec',
      candSprite: 'npc_sales_elena',
      candSkills: ['SaaS Demos', 'CRM Ops', 'Closing'],
      empName: 'Mateo Silva',
      empRole: 'Enterprise AE',
      empSprite: 'npc_sales_male',
    },
  };

  const info = mgrByDept[preferredDept];

  // Allocate strictly unique, non-overlapping characters from the live 20-character registry
  const mgrAlloc = registry
    ? registry.allocateForSlot('live_mgr:manager', {
        preferredDept,
        preferredTier: 'manager',
        preferredCharacterId: getCharacterIdForSprite(info.mgrSprite),
        preferredName: info.mgrName,
      })
    : null;
  const candAlloc = registry
    ? registry.allocateForSlot('live_mgr:candidate', {
        preferredDept,
        preferredTier: 'staff',
        preferredCharacterId: getCharacterIdForSprite(info.candSprite),
        preferredName: info.candName,
      })
    : null;
  const empAlloc = registry
    ? registry.allocateForSlot('live_mgr:employee', {
        preferredDept,
        preferredTier: 'staff',
        preferredCharacterId: getCharacterIdForSprite(info.empSprite),
        preferredName: info.empName,
      })
    : null;

  const managerName = mgrAlloc?.name ?? info.mgrName;
  const managerSpriteId = mgrAlloc?.spriteId ?? info.mgrSprite;
  const managerCharacterId =
    mgrAlloc?.characterId ?? getCharacterIdForSprite(managerSpriteId);

  const candidateName = candAlloc?.name ?? info.candName;
  const candidateSpriteId = candAlloc?.spriteId ?? info.candSprite;
  const candidateCharacterId =
    candAlloc?.characterId ?? getCharacterIdForSprite(candidateSpriteId);

  const employeeName = empAlloc?.name ?? info.empName;
  const employeeSpriteId = empAlloc?.spriteId ?? info.empSprite;
  const employeeCharacterId =
    empAlloc?.characterId ?? getCharacterIdForSprite(employeeSpriteId);

  const deptShort = ROOM_META[preferredDept].shortName;
  const baseMin = 7.4 + (rotationIdx % 3) * 0.8; // 7.4, 8.2, 9.0 LPA
  const minAcceptLpa = Number(baseMin.toFixed(1));
  const budgetCapLpa = Number((baseMin + 1.4).toFixed(1));
  const sliderMinLpa = Number((baseMin - 2.0).toFixed(1));
  const sliderMaxLpa = Number((baseMin + 3.4).toFixed(1));

  if (kind === 'minimum_workforce') {
    return {
      id: `mgr_${Date.now()}_${rotationIdx}`,
      kind,
      phase: 'meet_manager',
      managerName,
      managerTitle: info.mgrTitle,
      managerSpriteId,
      managerCharacterId,
      targetDept: preferredDept,
      headline: `${deptShort} Minimum Workforce Alert`,
      speechLine: `${deptShort} is below minimum headcount! Hire 1 staff member within Budget!`,
      candidateName,
      candidateRole: info.candRole,
      candidateSpriteId,
      candidateCharacterId,
      candidateExp: '4+ Yrs Exp',
      candidateSkills: info.candSkills,
      minAcceptLpa,
      budgetCapLpa,
      sliderMinLpa,
      sliderMaxLpa,
      employeeName,
      employeeRole: info.empRole,
      employeeSpriteId,
      employeeCharacterId,
      issueSummary: '',
      coachingItems: [
        'Align daily workflow sign-off steps',
        'Set clear 2-week delivery checkpoints',
        'Document PIP coaching notes in HR log',
      ],
      timeLeft: maxTime,
      maxTime,
    };
  }

  return {
    id: `mgr_${Date.now()}_${rotationIdx}`,
    kind,
    phase: 'meet_manager',
    managerName,
    managerTitle: info.mgrTitle,
    managerSpriteId,
    managerCharacterId,
    targetDept: preferredDept,
    headline: 'Performance & Workflow Follow-Up',
    speechLine: `${employeeName} isn't following workflow SOPs — run a Mediation Room coaching check!`,
    candidateName,
    candidateRole: info.candRole,
    candidateSpriteId,
    candidateCharacterId,
    candidateExp: '4+ Yrs Exp',
    candidateSkills: info.candSkills,
    minAcceptLpa,
    budgetCapLpa,
    sliderMinLpa,
    sliderMaxLpa,
    employeeName,
    employeeRole: info.empRole,
    employeeSpriteId,
    employeeCharacterId,
    issueSummary: `${managerName} reported missed ticket handoffs and skipped SOP sign-offs by ${employeeName} (${deptShort}).`,
    coachingItems: [
      `Review missed ${deptShort} workflow & handoff SOP steps together`,
      'Confirm measurable 14-day quality & turnaround milestones',
      'Log signed Coaching & PIP Check-In record in HR dossier',
    ],
    timeLeft: maxTime,
    maxTime,
  };
}

export function createEmployeeComplaint(
  rotationIdx: number,
  assistOn: boolean,
  registry?: CharacterRegistry,
): ActiveEmployeeComplaint {
  const maxTime = Math.round(50 * (assistOn ? 1.25 : 1));
  const kind: EmployeeComplaintKind =
    rotationIdx % 2 === 0 ? 'respect_mediation' : 'benefits_query';

  if (kind === 'respect_mediation') {
    const pairs: Array<{
      dept: RosterDept;
      empName: string;
      empRole: string;
      empSprite: NpcSpriteId;
      partnerName: string;
      partnerRoleTag: string;
      partnerSprite: NpcSpriteId;
      line: string;
    }> = [
      {
        dept: 'it',
        empName: 'Hannah Park',
        empRole: 'Frontend Engineer',
        empSprite: 'npc_tech_female',
        partnerName: 'Leo Vance',
        partnerRoleTag: 'Peer',
        partnerSprite: 'npc_tech_male',
        line: 'Need urgent respect & communication mediation with my teammate!',
      },
      {
        dept: 'finance',
        empName: 'Amara Okafor',
        empRole: 'Tax Specialist',
        empSprite: 'npc_finance_female',
        partnerName: 'Kenji Sato',
        partnerRoleTag: 'Lead',
        partnerSprite: 'npc_finance_male',
        line: 'Feeling talked over in review meetings — can we mediate in private?',
      },
      {
        dept: 'sales',
        empName: 'Claire Bennett',
        empRole: 'Sales Coordinator',
        empSprite: 'npc_sales_female',
        partnerName: 'Mateo Silva',
        partnerRoleTag: 'Lead',
        partnerSprite: 'npc_sales_male',
        line: 'Communication friction on our pod — please escort me to Mediation!',
      },
    ];
    const p = pairs[rotationIdx % pairs.length];
    const empAlloc = registry
      ? registry.allocateForSlot('live_cmp:employee', {
          preferredDept: p.dept,
          preferredTier: 'staff',
          preferredCharacterId: getCharacterIdForSprite(p.empSprite),
          preferredName: p.empName,
        })
      : null;
    const partAlloc = registry
      ? registry.allocateForSlot('live_cmp:partner', {
          preferredDept: p.dept,
          preferredTier: 'staff',
          preferredCharacterId: getCharacterIdForSprite(p.partnerSprite),
          preferredName: p.partnerName,
        })
      : null;

    const employeeName = empAlloc?.name ?? p.empName;
    const employeeSpriteId = empAlloc?.spriteId ?? p.empSprite;
    const employeeCharacterId =
      empAlloc?.characterId ?? getCharacterIdForSprite(employeeSpriteId);
    const partnerBaseName = partAlloc?.name ?? p.partnerName;
    const partnerSpriteId = partAlloc?.spriteId ?? p.partnerSprite;
    const partnerCharacterId =
      partAlloc?.characterId ?? getCharacterIdForSprite(partnerSpriteId);

    return {
      id: `cmp_${Date.now()}_${rotationIdx}`,
      kind,
      phase: 'meet_employee',
      employeeName,
      employeeRole: p.empRole,
      employeeSpriteId,
      employeeCharacterId,
      partnerName: `${partnerBaseName} (${p.partnerRoleTag})`,
      partnerSpriteId,
      partnerCharacterId,
      headline: 'Workplace Respect & Communication Mediation',
      speechLine: p.line,
      benefitCategory: '',
      benefitPlanTier: '',
      benefitEntitlement: '',
      benefitChecklist: ['Verify employee eligibility', 'Approve benefit slip'],
      ticketRef: `MED-${310 + rotationIdx}`,
      timeLeft: maxTime,
      maxTime,
    };
  }

  const queries: Array<{
    dept: RosterDept;
    empName: string;
    empRole: string;
    empSprite: NpcSpriteId;
    category: string;
    planTier: string;
    entitlement: string;
    line: string;
    checks: [string, string];
  }> = [
    {
      dept: 'it',
      empName: 'Dev Patel',
      empRole: 'Backend Developer',
      empSprite: 'npc_tech_male_alt',
      category: 'Missing Health Insurance Card',
      planTier: 'Gold Shield Family Plan (Active)',
      entitlement: 'Zero-Deductible Coverage • 1,500 Wellness Credits/Yr',
      line: 'My digital Health Card never synced — can you approve my query at ATS?',
      checks: [
        'Confirm active enrollment in Gold Shield Family Plan',
        'Verify policy ID & reissue digital Health Card to HR portal',
      ],
    },
    {
      dept: 'sales',
      empName: 'Elena Cruz',
      empRole: 'Account Executive',
      empSprite: 'npc_sales_elena',
      category: 'WFH Ergonomic Allowance Query',
      planTier: 'Hybrid Flex Tier (2 Days WFH)',
      entitlement: '1,200 Credits Annual Home-Office Equipment Allowance',
      line: 'My WFH allowance ticket is stuck — please verify it at the HR Terminal!',
      checks: [
        'Confirm Hybrid Flex eligibility (6+ months tenure verified)',
        'Verify 1,200 Credits balance within annual WFH Policy Cap',
      ],
    },
    {
      dept: 'finance',
      empName: 'Daniel Cho',
      empRole: 'Payroll Analyst',
      empSprite: 'coworker_analyst',
      category: 'Annual Appraisal Benefit Tier Query',
      planTier: 'Senior Band (8.4 LPA Package)',
      entitlement: 'Mobile & Wi-Fi 600 Credits/Mo + L&D 1,800 Credits/Yr',
      line: 'Need quick verification of my upgraded appraisal perks at HR Terminal!',
      checks: [
        'Cross-check active Senior Band (8.4 LPA) benefit tier mapping',
        'Activate Mobile, Wi-Fi & L&D Credits allotment on employee profile',
      ],
    },
  ];
  const q = queries[rotationIdx % queries.length];
  const empAlloc = registry
    ? registry.allocateForSlot('live_cmp:employee', {
        preferredDept: q.dept,
        preferredTier: 'staff',
        preferredCharacterId: getCharacterIdForSprite(q.empSprite),
        preferredName: q.empName,
      })
    : null;
  const employeeName = empAlloc?.name ?? q.empName;
  const employeeSpriteId = empAlloc?.spriteId ?? q.empSprite;
  const employeeCharacterId =
    empAlloc?.characterId ?? getCharacterIdForSprite(employeeSpriteId);

  return {
    id: `cmp_${Date.now()}_${rotationIdx}`,
    kind,
    phase: 'meet_employee',
    employeeName,
    employeeRole: q.empRole,
    employeeSpriteId,
    employeeCharacterId,
    partnerName: '',
    partnerSpriteId: 'npc_hr_female',
    partnerCharacterId: 'f_hr_priya',
    headline: `Benefits Query: ${q.category}`,
    speechLine: q.line,
    benefitCategory: q.category,
    benefitPlanTier: q.planTier,
    benefitEntitlement: q.entitlement,
    benefitChecklist: q.checks,
    ticketRef: `BEN-${520 + rotationIdx}`,
    timeLeft: maxTime,
    maxTime,
  };
}

function formatMMSS(sec: number): string {
  const c = Math.max(0, Math.ceil(sec));
  const m = Math.floor(c / 60);
  const s = c % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const HARD_INCIDENT_POPUP_SEC = 45;

export interface LiveIncidentsModalProps {
  payload: LiveIncidentModalPayload;
  difficultyMode?: DifficultyMode;
  initialMistakeLocked?: boolean;
  onMistakeMade?: () => void;
  onHardModePopupTimeout?: () => void;
  onClose: () => void;
  onComplete: (result: LiveIncidentModalResult) => void;
}

export default function LiveIncidentsModal({
  payload,
  difficultyMode = 'easy',
  initialMistakeLocked = false,
  onMistakeMade,
  onHardModePopupTimeout,
  onClose,
  onComplete,
}: LiveIncidentsModalProps) {
  const isHardMode = difficultyMode === 'hard';
  const isHardInteractivePopup =
    isHardMode && payload.type !== 'facility_repair';

  // 1) Facility 3-Second Live Repair Bar State
  const [repairElapsed, setRepairElapsed] = useState(0);
  const [repairDone, setRepairDone] = useState(false);
  const [ledTick, setLedTick] = useState(0);

  // 2) Manager Minimum Workforce Offer Slider State (strictly LPA!)
  const [offerLpa, setOfferLpa] = useState<number>(() =>
    payload.type === 'manager_workforce'
      ? Number((payload.escalation.minAcceptLpa - 0.8).toFixed(1))
      : 8.0,
  );

  // 3) Manager Coaching & PIP Check 3 Interactive Toggles
  const [coachingChecks, setCoachingChecks] = useState<
    [boolean, boolean, boolean]
  >([false, false, false]);

  // 4) Employee Complaint Respect & Communication Alignment Sliders
  const [commFairness, setCommFairness] = useState<number>(24);
  const [workplaceRespect, setWorkplaceRespect] = useState<number>(78);

  // 5) Employee Benefits Verification Slip (2 Checkboxes)
  const [benefitChecks, setBenefitChecks] = useState<[boolean, boolean]>([
    false,
    false,
  ]);

  const [stamped, setStamped] = useState(false);
  const [miniGameMistake, setMiniGameMistake] = useState<boolean>(
    isHardInteractivePopup && initialMistakeLocked,
  );
  const [modalTimeLeft, setModalTimeLeft] = useState<number>(
    HARD_INCIDENT_POPUP_SEC,
  );
  const [modalTimedOut, setModalTimedOut] = useState<boolean>(false);
  const [mistakeFeedback, setMistakeFeedback] = useState<string | null>(null);
  const lastTickSecRef = useRef<number>(999);
  const timeoutNotifiedRef = useRef<boolean>(false);
  const onHardModePopupTimeoutRef = useRef(onHardModePopupTimeout);
  onHardModePopupTimeoutRef.current = onHardModePopupTimeout;

  useEffect(() => {
    if (isHardInteractivePopup && (initialMistakeLocked || modalTimedOut)) {
      setMiniGameMistake(true);
    }
  }, [isHardInteractivePopup, initialMistakeLocked, modalTimedOut]);

  // Hard Mode Mandatory 45s Popup Mini-Game Countdown Timer
  useEffect(() => {
    if (!isHardInteractivePopup || stamped || modalTimedOut) return;
    const id = window.setInterval(() => {
      setModalTimeLeft((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(2)));
        const nextCeil = Math.ceil(next);
        if (
          next > 0 &&
          nextCeil <= 7 &&
          nextCeil >= 1 &&
          nextCeil < lastTickSecRef.current
        ) {
          lastTickSecRef.current = nextCeil;
          gameAudio.playTone({
            type: 'sine',
            freq: nextCeil <= 3 ? 880 : 720,
            freqTo: nextCeil <= 3 ? 640 : 560,
            dur: 0.05,
            gain: 0.05,
          });
        }
        if (next <= 0) {
          setModalTimedOut(true);
          setMiniGameMistake(true);
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isHardInteractivePopup, stamped, modalTimedOut]);

  useEffect(() => {
    if (!isHardInteractivePopup) return;
    if (modalTimedOut && !timeoutNotifiedRef.current) {
      timeoutNotifiedRef.current = true;
      onHardModePopupTimeoutRef.current?.();
    }
  }, [isHardInteractivePopup, modalTimedOut]);

  const flagHardModeMistake = (msg: string) => {
    gameAudio.playErrorBuzz();
    setMistakeFeedback(msg);
    if (isHardInteractivePopup) {
      setMiniGameMistake(true);
      onMistakeMade?.();
    }
  };

  const handleHardRetry = () => {
    timeoutNotifiedRef.current = false;
    lastTickSecRef.current = 999;
    setModalTimeLeft(HARD_INCIDENT_POPUP_SEC);
    setModalTimedOut(false);
    setMistakeFeedback(null);
    // Keep miniGameMistake locked at true (0 Reward — Clear Only)!
    setMiniGameMistake(true);
    if (payload.type === 'manager_workforce') {
      setOfferLpa(Number((payload.escalation.minAcceptLpa - 0.8).toFixed(1)));
    }
    setCoachingChecks([false, false, false]);
    setCommFairness(24);
    setWorkplaceRespect(78);
    setBenefitChecks([false, false]);
  };

  // Auto-run 3.0s tactile repair progress bar when facility_repair opens
  useEffect(() => {
    if (payload.type !== 'facility_repair') return;
    const DURATION = 3.0;
    let doneFlag = false;
    const id = window.setInterval(() => {
      setLedTick((t) => (t + 1) % 60);
      setRepairElapsed((prev) => {
        const next = Math.min(DURATION, Number((prev + 0.06).toFixed(2)));
        if (next >= DURATION && !doneFlag) {
          doneFlag = true;
          setRepairDone(true);
          gameAudio.playPowerupChime();
          gameAudio.playCoinPickup();
          window.setTimeout(() => {
            onComplete({type: 'facility_repair'});
          }, 420);
        }
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [payload, onComplete]);

  const finishAction = (result: LiveIncidentModalResult) => {
    if (stamped) return;
    setStamped(true);
    const locked = isHardInteractivePopup && (miniGameMistake || modalTimedOut);
    if (locked) {
      gameAudio.playConfirmSelect();
    } else {
      gameAudio.playMeleePunch();
      gameAudio.playPowerupChime();
    }
    window.setTimeout(() => {
      onComplete({...result, miniGameMistake: locked});
    }, 450);
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={46}
      layout="fill"
      backdropClassName="bg-[#071820]/86 backdrop-blur-sm">
      <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
        <div className="m-auto w-[95vw] sm:w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col bg-[#fdfaf2] text-[#12222c] border-2 border-amber-500 rounded-2xl p-3.5 sm:p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
          {/* =============================================================== */}
          {/* 1. LIVE FACILITY ALERT — 3-SECOND TACTILE REPAIR / DISPATCH BAR */}
          {/* =============================================================== */}
          {payload.type === 'facility_repair' && (() => {
            const {alert} = payload;
            const pct = Math.min(100, Math.round((repairElapsed / 3.0) * 100));
            return (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider">
                      Live Facility Alert • {ROOM_META[alert.room].shortName}
                    </span>
                    <h2
                      className="text-base sm:text-xl font-extrabold text-[#102a36] mt-0.5 leading-snug"
                      style={{fontFamily: THEME.displayFont}}>
                      {alert.title}
                    </h2>
                  </div>
                  {!repairDone && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onClose();
                      }}
                      aria-label="Cancel repair"
                      className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 min-w-[42px] min-h-[42px] flex items-center justify-center shrink-0">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Animated Scenario Visual Panel */}
                <div className="rounded-xl bg-[#102a36] border-2 border-teal-500/60 p-3.5 text-white flex flex-col items-center gap-2.5">
                  {alert.kind === 'wifi_down' && (
                    <div className="w-full flex flex-col items-center gap-2">
                      <div className="w-full max-w-xs rounded-lg bg-slate-900 border-2 border-cyan-500/70 p-2.5 flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-cyan-300">
                          HQ-ROUTER-01
                        </span>
                        <div className="flex items-center gap-1.5">
                          {[0, 1, 2, 3, 4].map((idx) => {
                            const online = pct >= (idx + 1) * 19;
                            const blinking = !online && (ledTick + idx) % 4 < 2;
                            return (
                              <span
                                key={idx}
                                className={`w-3 h-3 rounded-full transition-colors ${
                                  online
                                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                                    : blinking
                                      ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                                      : 'bg-rose-500/70'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-cyan-200">
                        {repairDone
                          ? '✓ All IT Floor Wi-Fi Nodes Back Online!'
                          : alert.actionVerb}
                      </span>
                    </div>
                  )}

                  {alert.kind === 'coffee_broken' && (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="text-3xl leading-none">
                        {repairDone ? '☕✨' : ledTick % 6 < 3 ? '🔧☕' : '💨☕'}
                      </div>
                      <span className="text-xs font-bold text-amber-200">
                        {repairDone
                          ? '✓ Coffee Machine Serviced & Ready to Brew!'
                          : alert.actionVerb}
                      </span>
                    </div>
                  )}

                  {alert.kind === 'cabin_overbooked' && (
                    <div className="w-full flex flex-col items-center gap-2">
                      <div className="w-full grid grid-cols-3 gap-1.5 text-[10px] font-black text-center">
                        {['10:30 AM', '11:00 AM', '11:30 AM'].map((slot, i) => {
                          const cleared = pct >= (i + 1) * 32;
                          return (
                            <div
                              key={slot}
                              className={`py-1.5 px-2 rounded-lg border ${
                                cleared
                                  ? 'bg-emerald-900/90 border-emerald-400 text-emerald-200'
                                  : 'bg-rose-900/90 border-rose-400 text-rose-200 animate-pulse'
                              }`}>
                              <div>{slot}</div>
                              <div>{cleared ? '✓ CLEAR' : '⚠ CLASH'}</div>
                            </div>
                          );
                        })}
                      </div>
                      <span className="text-xs font-bold text-amber-200">
                        {repairDone
                          ? '✓ Meeting Cabin Schedule Cleared!'
                          : alert.actionVerb}
                      </span>
                    </div>
                  )}

                  {alert.kind === 'restroom_maintenance' && (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="text-3xl leading-none">
                        {repairDone ? '🧹✅' : ledTick % 6 < 3 ? '📞🧹' : '✨🧹'}
                      </div>
                      <span className="text-xs font-bold text-emerald-200">
                        {repairDone
                          ? '✓ Facility Housekeeping Dispatched & Resolved!'
                          : alert.actionVerb}
                      </span>
                    </div>
                  )}

                  {/* Tactile 3-Second Live Progress Bar */}
                  <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-amber-300">{alert.actionLabel}</span>
                      <span className="font-mono tabular-nums text-emerald-300">
                        {pct}% ({repairElapsed.toFixed(1)}s / 3.0s)
                      </span>
                    </div>
                    <div className="w-full h-4 rounded-full bg-slate-900 border border-teal-500/60 overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-75 ease-linear ${
                          repairDone
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-amber-400 via-teal-400 to-emerald-400'
                        }`}
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                </div>

                {/* Optional Tap-to-Boost Button for Tactile Engagement */}
                <button
                  type="button"
                  disabled={repairDone}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setRepairElapsed((prev) => Math.min(3.0, prev + 0.45));
                  }}
                  className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-black text-sm shadow-lg transition-all ${
                    repairDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 active:scale-95'
                  }`}>
                  {repairDone
                    ? '✓ RESOLVED! (+4% Happy • +3% Trust)'
                    : `⚡ TAP TO SPEED UP ${alert.actionLabel.toUpperCase()}`}
                </button>
              </>
            );
          })()}

          {/* =============================================================== */}
          {/* 2. MANAGER ESCALATION: MINIMUM WORKFORCE BUDGET-CAPPED OFFER    */}
          {/* =============================================================== */}
          {payload.type === 'manager_workforce' && (() => {
            const {escalation} = payload;
            const deptShort = ROOM_META[escalation.targetDept].shortName;
            const span = Math.max(
              0.1,
              escalation.sliderMaxLpa - escalation.sliderMinLpa,
            );
            const minPct =
              ((escalation.minAcceptLpa - escalation.sliderMinLpa) / span) *
              100;
            const capPct =
              ((escalation.budgetCapLpa - escalation.sliderMinLpa) / span) *
              100;
            const isBelowMin = offerLpa < escalation.minAcceptLpa;
            const isSweetSpot =
              offerLpa >= escalation.minAcceptLpa &&
              offerLpa <= escalation.budgetCapLpa;
            const isOverBudget = offerLpa > escalation.budgetCapLpa;

            return (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                      Manager Escalation • {deptShort}
                    </span>
                    <h2
                      className="text-base sm:text-lg font-extrabold text-[#102a36] mt-0.5 leading-snug"
                      style={{fontFamily: THEME.displayFont}}>
                      {escalation.headline}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {isHardInteractivePopup ? (
                      <PopupTimerPill
                        timeLeft={modalTimeLeft}
                        maxTime={HARD_INCIDENT_POPUP_SEC}
                      />
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#102a36] text-amber-300 font-mono text-xs font-black flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatMMSS(escalation.timeLeft)}
                      </span>
                    )}
                    {!stamped && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onClose();
                        }}
                        aria-label="Close escalation"
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 min-w-[42px] min-h-[42px] flex items-center justify-center">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isHardInteractivePopup && modalTimedOut && !stamped && (
                  <HardModeTimeoutBanner onRetry={handleHardRetry} />
                )}
                {isHardInteractivePopup && miniGameMistake && (
                  <HardModeMistakeBadge />
                )}
                {mistakeFeedback && (
                  <div className="px-3 py-1.5 rounded-lg text-xs font-bold border bg-rose-50 border-rose-400 text-rose-900">
                    {mistakeFeedback}
                  </div>
                )}

                {/* Manager Brief Banner */}
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#102a36] text-white">
                  <CharacterPortrait
                    spriteId={escalation.managerSpriteId}
                    characterId={escalation.managerCharacterId}
                    size={46}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-amber-300">
                      {escalation.managerName} • {escalation.managerTitle}
                    </div>
                    <div className="text-xs text-slate-100 leading-snug">
                      &ldquo;{escalation.speechLine}&rdquo;
                    </div>
                  </div>
                </div>

                {/* Ready-to-Hire Candidate Card */}
                <div className="p-3 rounded-xl bg-white border-2 border-[#d4c4a1] flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CharacterPortrait
                      spriteId={escalation.candidateSpriteId}
                      characterId={escalation.candidateCharacterId}
                      size={50}
                    />
                    <div className="min-w-0">
                      <div
                        className="text-sm font-extrabold text-[#102a36] truncate"
                        style={{fontFamily: THEME.displayFont}}>
                        {escalation.candidateName}
                      </div>
                      <div className="text-xs font-bold text-[#14967f] truncate">
                        {escalation.candidateRole} • {escalation.candidateExp}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {escalation.candidateSkills.map((sk) => (
                          <span
                            key={sk}
                            className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-700">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-emerald-100 border border-emerald-400 text-emerald-900 text-[10px] font-black shrink-0 text-center">
                    Fills 1 VACANT
                    <br />
                    {deptShort} Desk
                  </span>
                </div>

                {/* Interactive Compensation Offer Slider (STRICTLY LPA UNITS!) */}
                <div className="p-3 rounded-xl bg-white border-2 border-[#14967f]/60 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-[#102a36]">
                      Compensation Offer (Annual CTC)
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums ${
                        isSweetSpot
                          ? 'bg-emerald-600 text-white'
                          : isOverBudget
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                      }`}>
                      {offerLpa.toFixed(1)} LPA{' '}
                      {isSweetSpot
                        ? '• In Budget ✓'
                        : isOverBudget
                          ? '• Over Budget (-4%)'
                          : '• Too Low!'}
                    </span>
                  </div>

                  {/* Visual Green Sweet Spot + Min Accept + Budget Cap Track */}
                  <div className="relative w-full h-4 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                    <div
                      className="absolute top-0 bottom-0 bg-emerald-400/85"
                      style={{
                        left: `${minPct}%`,
                        width: `${Math.max(4, capPct - minPct)}%`,
                      }}
                    />
                    <div
                      title={`Candidate Minimum: ${escalation.minAcceptLpa.toFixed(1)} LPA`}
                      className="absolute top-0 bottom-0 w-1 bg-sky-700"
                      style={{left: `${minPct}%`}}
                    />
                    <div
                      title={`Department Budget Cap: ${escalation.budgetCapLpa.toFixed(1)} LPA`}
                      className="absolute top-0 bottom-0 w-1 bg-rose-600"
                      style={{left: `${capPct}%`}}
                    />
                  </div>

                  <input
                    type="range"
                    min={escalation.sliderMinLpa}
                    max={escalation.sliderMaxLpa}
                    step={0.1}
                    disabled={stamped}
                    value={offerLpa}
                    onChange={(e) => {
                      const val = Number(Number(e.target.value).toFixed(1));
                      setOfferLpa(val);
                      if (
                        val >= escalation.minAcceptLpa &&
                        val <= escalation.budgetCapLpa
                      ) {
                        gameAudio.playHoverMicroTone();
                      } else {
                        gameAudio.playCrispClick();
                      }
                    }}
                    className="w-full hr-touch-slider cursor-pointer"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold">
                    <span className="text-sky-800">
                      ▲ Min Accept: {escalation.minAcceptLpa.toFixed(1)} LPA
                    </span>
                    <span className="text-emerald-700 font-black">
                      Green Sweet Spot: {escalation.minAcceptLpa.toFixed(1)}–
                      {escalation.budgetCapLpa.toFixed(1)} LPA
                    </span>
                    <span className="text-rose-700">
                      ▲ Budget Cap: {escalation.budgetCapLpa.toFixed(1)} LPA
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={(isBelowMin && !isHardInteractivePopup) || stamped}
                  onClick={() => {
                    if (isHardInteractivePopup && !isSweetSpot) {
                      flagHardModeMistake(
                        isBelowMin
                          ? `Offer (${offerLpa.toFixed(1)} LPA) is below candidate minimum (${escalation.minAcceptLpa.toFixed(1)} LPA) — dial inside the green zone!`
                          : `Offer (${offerLpa.toFixed(1)} LPA) exceeds Department Budget Cap (${escalation.budgetCapLpa.toFixed(1)} LPA) — dial inside the green zone!`,
                      );
                      return;
                    }
                    finishAction({
                      type: 'manager_workforce',
                      withinBudget: isSweetSpot,
                      offerLpa,
                    });
                  }}
                  className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                    isBelowMin
                      ? isHardInteractivePopup
                        ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                      : isSweetSpot
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}>
                  {stamped
                    ? '✓ OFFER ACCEPTED — VACANT DESK FILLED!'
                    : isBelowMin
                      ? `Raise offer to at least ${escalation.minAcceptLpa.toFixed(1)} LPA`
                      : isSweetSpot
                        ? isHardInteractivePopup && miniGameMistake
                          ? 'EXTEND OFFER & FILL SEAT (0 Reward — Clear Only) →'
                          : 'EXTEND OFFER & FILL SEAT (+6% Budget • +6% Trust) →'
                        : 'EXTEND OFFER OVER BUDGET (-4% Budget Trade-Off) →'}
                </button>
              </>
            );
          })()}

          {/* =============================================================== */}
          {/* 3. MANAGER ESCALATION: COACHING & PIP CHECK MODAL               */}
          {/* =============================================================== */}
          {payload.type === 'manager_coaching' && (() => {
            const {escalation} = payload;
            const allChecked = coachingChecks.every(Boolean);
            return (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-violet-700 text-white text-[10px] font-black uppercase tracking-wider">
                      HR Mediation Room • Coaching &amp; PIP Check
                    </span>
                    <h2
                      className="text-base sm:text-lg font-extrabold text-[#102a36] mt-0.5 leading-snug"
                      style={{fontFamily: THEME.displayFont}}>
                      Workflow Coaching: {escalation.employeeName}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {isHardInteractivePopup ? (
                      <PopupTimerPill
                        timeLeft={modalTimeLeft}
                        maxTime={HARD_INCIDENT_POPUP_SEC}
                      />
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#102a36] text-amber-300 font-mono text-xs font-black flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatMMSS(escalation.timeLeft)}
                      </span>
                    )}
                    {!stamped && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onClose();
                        }}
                        aria-label="Close coaching check"
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 min-w-[42px] min-h-[42px] flex items-center justify-center">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isHardInteractivePopup && modalTimedOut && !stamped && (
                  <HardModeTimeoutBanner onRetry={handleHardRetry} />
                )}
                {isHardInteractivePopup && miniGameMistake && (
                  <HardModeMistakeBadge />
                )}
                {mistakeFeedback && (
                  <div className="px-3 py-1.5 rounded-lg text-xs font-bold border bg-rose-50 border-rose-400 text-rose-900">
                    {mistakeFeedback}
                  </div>
                )}

                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#102a36] text-white">
                  <CharacterPortrait
                    spriteId={escalation.employeeSpriteId}
                    characterId={escalation.employeeCharacterId}
                    size={48}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-amber-300 truncate">
                      {escalation.employeeName} — {escalation.employeeRole}
                    </div>
                    <div className="text-xs text-slate-200 leading-snug">
                      {escalation.issueSummary}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {escalation.coachingItems.map((item, idx) => {
                    const checked = coachingChecks[idx];
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={stamped}
                        onClick={() => {
                          gameAudio.playFootstepStone();
                          gameAudio.playCoinPickup();
                          setCoachingChecks((prev) => {
                            const next: [boolean, boolean, boolean] = [
                              prev[0],
                              prev[1],
                              prev[2],
                            ];
                            next[idx] = !next[idx];
                            return next;
                          });
                        }}
                        className={`w-full min-h-[48px] p-2.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                          checked
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : 'bg-white hover:bg-amber-50 border-[#d4c4a1] text-[#102a36]'
                        }`}>
                        <span className="text-xs sm:text-sm font-extrabold">
                          {idx + 1}. {item}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black shrink-0 ${
                            checked
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#102a36] text-amber-300'
                          }`}>
                          {checked ? '✓ ALIGNED' : 'TOGGLE'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={(!allChecked && !isHardInteractivePopup) || stamped}
                  onClick={() => {
                    if (!allChecked) {
                      flagHardModeMistake(
                        'Align all 3 workflow coaching items before completing!',
                      );
                      return;
                    }
                    finishAction({type: 'manager_coaching'});
                  }}
                  className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                    allChecked
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : isHardInteractivePopup
                        ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                  }`}>
                  {stamped
                    ? '✓ STAMPED: COACHING / PIP CHECK COMPLETE!'
                    : allChecked
                      ? isHardInteractivePopup && miniGameMistake
                        ? 'COMPLETE COACHING / PIP CHECK (0 Reward — Clear Only) →'
                        : 'COMPLETE COACHING / PIP CHECK (+6% Trust • +4% Accuracy) →'
                      : 'Toggle all 3 workflow coaching items above'}
                </button>
              </>
            );
          })()}

          {/* =============================================================== */}
          {/* 4. EMPLOYEE COMPLAINT: FAIRNESS & RESPECT ALIGNMENT MODAL       */}
          {/* =============================================================== */}
          {payload.type === 'complaint_mediation' && (() => {
            const {complaint} = payload;
            const commOk = commFairness >= 45 && commFairness <= 55;
            const respectOk = workplaceRespect >= 45 && workplaceRespect <= 55;
            const bothOk = commOk && respectOk;
            return (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider">
                      HR Mediation Room • Walk-In Complaint
                    </span>
                    <h2
                      className="text-base sm:text-lg font-extrabold text-[#102a36] mt-0.5 leading-snug"
                      style={{fontFamily: THEME.displayFont}}>
                      Fairness &amp; Respect Alignment
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {isHardInteractivePopup ? (
                      <PopupTimerPill
                        timeLeft={modalTimeLeft}
                        maxTime={HARD_INCIDENT_POPUP_SEC}
                      />
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#102a36] text-amber-300 font-mono text-xs font-black flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatMMSS(complaint.timeLeft)}
                      </span>
                    )}
                    {!stamped && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onClose();
                        }}
                        aria-label="Close mediation"
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 min-w-[42px] min-h-[42px] flex items-center justify-center">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isHardInteractivePopup && modalTimedOut && !stamped && (
                  <HardModeTimeoutBanner onRetry={handleHardRetry} />
                )}
                {isHardInteractivePopup && miniGameMistake && (
                  <HardModeMistakeBadge />
                )}
                {mistakeFeedback && (
                  <div className="px-3 py-1.5 rounded-lg text-xs font-bold border bg-rose-50 border-rose-400 text-rose-900">
                    {mistakeFeedback}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#102a36] text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <CharacterPortrait
                      spriteId={complaint.employeeSpriteId}
                      characterId={complaint.employeeCharacterId}
                      size={44}
                    />
                    <span className="text-xs font-extrabold truncate">
                      {complaint.employeeName}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black shrink-0">
                    Green Zone: 45%–55%
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-extrabold truncate text-right">
                      {complaint.partnerName}
                    </span>
                    <CharacterPortrait
                      spriteId={complaint.partnerSpriteId}
                      characterId={complaint.partnerCharacterId}
                      size={44}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 bg-white p-3.5 rounded-xl border-2 border-[#d4c4a1]">
                  {(
                    [
                      {
                        label: 'Communication Fairness',
                        value: commFairness,
                        setValue: setCommFairness,
                        ok: commOk,
                      },
                      {
                        label: 'Workplace Respect',
                        value: workplaceRespect,
                        setValue: setWorkplaceRespect,
                        ok: respectOk,
                      },
                    ] as const
                  ).map((sl) => (
                    <div key={sl.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                        <span className="text-[#102a36]">{sl.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                            sl.ok
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                          {sl.value}% {sl.ok ? 'Balanced ✓' : 'Align to 45–55%'}
                        </span>
                      </div>
                      <div className="relative w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 bg-emerald-400/80"
                          style={{left: '42.8%', width: '14.4%'}}
                        />
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        step={1}
                        disabled={stamped}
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
                  ))}
                </div>

                <button
                  type="button"
                  disabled={(!bothOk && !isHardInteractivePopup) || stamped}
                  onClick={() => {
                    if (!bothOk) {
                      flagHardModeMistake(
                        'Align both Communication Fairness and Workplace Respect sliders into 45%–55%!',
                      );
                      return;
                    }
                    finishAction({type: 'complaint_mediation'});
                  }}
                  className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl transition-all ${
                    bothOk
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : isHardInteractivePopup
                        ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                  }`}>
                  {stamped
                    ? '✓ STAMPED: MEDIATION RESOLVED!'
                    : bothOk
                      ? isHardInteractivePopup && miniGameMistake
                        ? 'RESOLVE MEDIATION (0 Reward — Clear Only) →'
                        : 'RESOLVE MEDIATION (+6% Happy • +5% Trust) →'
                      : 'Align both sliders into the 45%–55% green balanced zone'}
                </button>
              </>
            );
          })()}

          {/* =============================================================== */}
          {/* 5. EMPLOYEE COMPLAINT: BENEFIT VERIFICATION & APPROVAL SLIP     */}
          {/* =============================================================== */}
          {payload.type === 'complaint_benefits' && (() => {
            const {complaint} = payload;
            const bothVerified = benefitChecks.every(Boolean);
            return (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#14967f] text-white text-[10px] font-black uppercase tracking-wider">
                      HR ATS Terminal • Ticket {complaint.ticketRef}
                    </span>
                    <h2
                      className="text-base sm:text-lg font-extrabold text-[#102a36] mt-0.5 leading-snug"
                      style={{fontFamily: THEME.displayFont}}>
                      Benefit Verification &amp; Approval Slip
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {isHardInteractivePopup ? (
                      <PopupTimerPill
                        timeLeft={modalTimeLeft}
                        maxTime={HARD_INCIDENT_POPUP_SEC}
                      />
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#102a36] text-amber-300 font-mono text-xs font-black flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatMMSS(complaint.timeLeft)}
                      </span>
                    )}
                    {!stamped && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onClose();
                        }}
                        aria-label="Close benefit slip"
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 min-w-[42px] min-h-[42px] flex items-center justify-center">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isHardInteractivePopup && modalTimedOut && !stamped && (
                  <HardModeTimeoutBanner onRetry={handleHardRetry} />
                )}
                {isHardInteractivePopup && miniGameMistake && (
                  <HardModeMistakeBadge />
                )}
                {mistakeFeedback && (
                  <div className="px-3 py-1.5 rounded-lg text-xs font-bold border bg-rose-50 border-rose-400 text-rose-900">
                    {mistakeFeedback}
                  </div>
                )}

                {/* Employee Eligibility Card (Strict Credits / LPA / Plan Tiers) */}
                <div className="p-3 rounded-xl bg-[#102a36] text-white flex flex-col gap-2">
                  <div className="flex items-center gap-2.5">
                    <CharacterPortrait
                      spriteId={complaint.employeeSpriteId}
                      characterId={complaint.employeeCharacterId}
                      size={48}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-amber-300 truncate">
                        {complaint.employeeName} — {complaint.employeeRole}
                      </div>
                      <div className="text-xs font-bold text-teal-200 truncate">
                        Query: {complaint.benefitCategory}
                      </div>
                    </div>
                    <Shield className="w-5 h-5 text-emerald-400 shrink-0" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs bg-slate-900/80 rounded-lg p-2 border border-teal-600/50">
                    <div>
                      <span className="text-[10px] uppercase font-black text-teal-300 block">
                        Eligible Plan Tier
                      </span>
                      <span className="font-bold text-white">
                        {complaint.benefitPlanTier}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-black text-amber-300 block">
                        Approved Entitlement
                      </span>
                      <span className="font-bold text-emerald-200">
                        {complaint.benefitEntitlement}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2 Quick Verification Checkboxes */}
                <div className="flex flex-col gap-2">
                  {complaint.benefitChecklist.map((checkLabel, idx) => {
                    const checked = benefitChecks[idx];
                    return (
                      <button
                        key={checkLabel}
                        type="button"
                        disabled={stamped}
                        onClick={() => {
                          gameAudio.playFootstepStone();
                          gameAudio.playCoinPickup();
                          setBenefitChecks((prev) => {
                            const next: [boolean, boolean] = [prev[0], prev[1]];
                            next[idx] = !next[idx];
                            return next;
                          });
                        }}
                        className={`w-full min-h-[48px] p-2.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                          checked
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : 'bg-white hover:bg-amber-50 border-[#d4c4a1] text-[#102a36]'
                        }`}>
                        <span className="text-xs sm:text-sm font-extrabold">
                          {idx + 1}. {checkLabel}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black shrink-0 ${
                            checked
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#102a36] text-amber-300'
                          }`}>
                          {checked ? '✓ VERIFIED' : 'VERIFY'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={(!bothVerified && !isHardInteractivePopup) || stamped}
                  onClick={() => {
                    if (!bothVerified) {
                      flagHardModeMistake(
                        'Verify both eligibility checks above before stamping approval!',
                      );
                      return;
                    }
                    finishAction({type: 'complaint_benefits'});
                  }}
                  className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base shadow-xl flex items-center justify-center gap-1.5 transition-all ${
                    bothVerified
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : isHardInteractivePopup
                        ? 'bg-slate-300 hover:bg-slate-400/80 text-slate-700'
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                  }`}>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {stamped
                      ? '✓ BENEFIT APPROVAL STAMPED!'
                      : bothVerified
                        ? isHardInteractivePopup && miniGameMistake
                          ? 'STAMP BENEFIT APPROVAL (0 Reward — Clear Only) →'
                          : 'STAMP BENEFIT APPROVAL (+6% Happy • +4% Accuracy) →'
                        : 'Verify both eligibility checks above'}
                  </span>
                </button>
              </>
            );
          })()}
        </div>
      </div>
    </MenuOverlay>
  );
}
