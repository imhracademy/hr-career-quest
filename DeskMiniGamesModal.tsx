// tslint:disable
/* eslint-disable */
import {Sparkles, X} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {THEME} from './constants';
import {DeskMiniGameKind} from './hrContent';
import {gameAudio, MenuOverlay} from './utils/helper';

export interface DeskMiniGamesModalProps {
  kind: DeskMiniGameKind;
  title: string;
  level: number;
  seed: number;
  onClose: () => void;
  onComplete: (correctCount: number, totalCount: number) => void;
}

// =========================================================================
// 1. RESUME SORTING / STAMPING DATA (Scales cleanly across levels!)
// =========================================================================
interface ResumeCard {
  id: string;
  name: string;
  role: string;
  experienceLabel: string;
  skills: string[];
  shouldShortlist: boolean;
  note: string;
}

function getResumeSet(level: number, seed: number): {
  ruleLabel: string;
  shortLabel: string;
  rejectLabel: string;
  cards: ResumeCard[];
} {
  if (level <= 2) {
    return {
      ruleLabel: '2+ Yrs Exp',
      shortLabel: '2+ Yrs',
      rejectLabel: '< 2 Yrs',
      cards:
        seed % 2 === 0
          ? [
              {
                id: 'r1',
                name: 'Aarav Menon',
                role: 'Junior UX Designer',
                experienceLabel: '3 Yrs Exp',
                skills: ['Figma', 'User Flows', 'Prototyping'],
                shouldShortlist: true,
                note: 'Shipped 2 SaaS onboarding redesigns',
              },
              {
                id: 'r2',
                name: 'Tyler Brooks',
                role: 'Junior UX Designer',
                experienceLabel: '6 Mos Exp',
                skills: ['Canva', 'Slide Decks'],
                shouldShortlist: false,
                note: 'College coursework only',
              },
              {
                id: 'r3',
                name: 'Emily Ross',
                role: 'Frontend Developer',
                experienceLabel: '4 Yrs Exp',
                skills: ['React', 'TypeScript', 'CSS'],
                shouldShortlist: true,
                note: 'Led accessible web portal rebuild',
              },
              {
                id: 'r4',
                name: 'Chloe Bennett',
                role: 'Frontend Developer',
                experienceLabel: '1 Yr Exp',
                skills: ['HTML', 'CSS Basics'],
                shouldShortlist: false,
                note: 'Short summer internship',
              },
            ]
          : [
              {
                id: 'r1b',
                name: 'Nikhil Rao',
                role: 'Data Analyst',
                experienceLabel: '3.5 Yrs Exp',
                skills: ['SQL', 'Tableau', 'Python'],
                shouldShortlist: true,
                note: 'Automated weekly executive dashboards',
              },
              {
                id: 'r2b',
                name: 'Samira Ali',
                role: 'Data Analyst',
                experienceLabel: '9 Mos Exp',
                skills: ['Excel Basics'],
                shouldShortlist: false,
                note: 'Entry bootcamp graduate',
              },
              {
                id: 'r3b',
                name: 'Gavin Patel',
                role: 'QA Engineer',
                experienceLabel: '2.5 Yrs Exp',
                skills: ['Playwright', 'CI/CD', 'API Tests'],
                shouldShortlist: true,
                note: 'Cut regression bug escapes by 40%',
              },
              {
                id: 'r4b',
                name: 'Mia Carter',
                role: 'QA Engineer',
                experienceLabel: '1.2 Yrs Exp',
                skills: ['Manual Testing'],
                shouldShortlist: false,
                note: 'Below 2-year benchmark',
              },
            ],
    };
  }
  if (level <= 6) {
    return {
      ruleLabel: '4+ Yrs Exp & Leadership',
      shortLabel: '4+ Yrs + Lead',
      rejectLabel: 'Under Criteria',
      cards: [
        {
          id: 'rm1',
          name: 'Priya Krishnan',
          role: 'Engineering Lead',
          experienceLabel: '6 Yrs Exp • Led 5',
          skills: ['Architecture', 'Mentoring', 'Agile'],
          shouldShortlist: true,
          note: 'Scaled core platform team cleanly',
        },
        {
          id: 'rm2',
          name: 'Kyle Foster',
          role: 'Engineering Lead',
          experienceLabel: '2 Yrs Exp • Solo',
          skills: ['JavaScript', 'Git'],
          shouldShortlist: false,
          note: 'No people leadership experience yet',
        },
        {
          id: 'rm3',
          name: 'Diana Gomez',
          role: 'Finance Team Lead',
          experienceLabel: '5 Yrs Exp • Led 4',
          skills: ['FP&A', 'Audits', 'Payroll'],
          shouldShortlist: true,
          note: 'Zero audit findings across 3 cycles',
        },
        {
          id: 'rm4',
          name: 'Ben Morales',
          role: 'Finance Team Lead',
          experienceLabel: '3 Yrs Exp • Analyst',
          skills: ['Spreadsheets', 'Invoicing'],
          shouldShortlist: false,
          note: 'Under 4-year senior threshold',
        },
      ],
    };
  }
  return {
    ruleLabel: '8+ Yrs Executive Strategy',
    shortLabel: '8+ Yrs Exec',
    rejectLabel: 'Under Criteria',
    cards: [
      {
        id: 're1',
        name: 'Sophia Vance',
        role: 'VP Product Strategy',
        experienceLabel: '11 Yrs • P&L Owner',
        skills: ['M&A', 'Org Design', 'Board Decks'],
        shouldShortlist: true,
        note: 'Led 200-person post-merger integration',
      },
      {
        id: 're2',
        name: 'Trevor Shaw',
        role: 'VP Product Strategy',
        experienceLabel: '4 Yrs • Mid PM',
        skills: ['Backlogs', 'Wireframes'],
        shouldShortlist: false,
        note: 'No enterprise or P&L track record',
      },
      {
        id: 're3',
        name: 'Rajeshwari Iyer',
        role: 'Director of People Tech',
        experienceLabel: '9 Yrs • Global HRMS',
        skills: ['Workday', 'Compliance', 'ROI'],
        shouldShortlist: true,
        note: 'Rolled out global payroll across 12 hubs',
      },
      {
        id: 're4',
        name: 'Owen Clark',
        role: 'Director of People Tech',
        experienceLabel: '5 Yrs • Support Lead',
        skills: ['Helpdesk', 'Tickets'],
        shouldShortlist: false,
        note: 'Under 8-year executive requirement',
      },
    ],
  };
}

// =========================================================================
// 2. ID & DOCUMENT VERIFICATION DATA
// =========================================================================
interface DocFileCard {
  id: string;
  employeeName: string;
  docType: string;
  idNumber: string;
  expiry: string;
  signature: 'Signed ✓' | 'Missing Signature ✗';
  isValid: boolean;
  reason: string;
}

function getDocVerificationSet(level: number, seed: number): DocFileCard[] {
  const baseSets: DocFileCard[][] = [
    [
      {
        id: 'd1',
        employeeName: 'Sofia Morales',
        docType: 'New-Hire I-9 & Tax Form',
        idNumber: 'EMP-4821',
        expiry: 'Valid thru 2029',
        signature: 'Signed ✓',
        isValid: true,
        reason: 'ID valid, unexpired, and signed.',
      },
      {
        id: 'd2',
        employeeName: 'Jordan Lee',
        docType: 'NDA & IP Assignment',
        idNumber: 'EMP-4822',
        expiry: 'Valid thru 2028',
        signature: 'Missing Signature ✗',
        isValid: false,
        reason: 'Missing employee signature — must flag!',
      },
      {
        id: 'd3',
        employeeName: 'Rina Kapoor',
        docType: 'Work Authorization ID',
        idNumber: 'EMP-4823',
        expiry: 'EXPIRED 2024',
        signature: 'Signed ✓',
        isValid: false,
        reason: 'Document expired in 2024 — must flag!',
      },
      {
        id: 'd4',
        employeeName: 'Carlos Mendez',
        docType: 'Direct Deposit Form',
        idNumber: 'EMP-4824',
        expiry: 'Valid thru 2030',
        signature: 'Signed ✓',
        isValid: true,
        reason: 'Verified active bank & signed.',
      },
    ],
    [
      {
        id: 'd5',
        employeeName: 'Nadia Chen',
        docType: 'POSH Training Certificate',
        idNumber: 'CMP-9102',
        expiry: 'Valid thru 2028',
        signature: 'Signed ✓',
        isValid: true,
        reason: 'Current compliance certificate & signed.',
      },
      {
        id: 'd6',
        employeeName: 'Victor Hale',
        docType: 'Contractor W-9 Compliance',
        idNumber: 'CON-3019',
        expiry: 'EXPIRED 2023',
        signature: 'Signed ✓',
        isValid: false,
        reason: 'Expired statutory classification — flag for audit!',
      },
      {
        id: 'd7',
        employeeName: 'Elena Vance',
        docType: 'Annual Ethics Disclosure',
        idNumber: 'CMP-9104',
        expiry: 'Valid thru 2027',
        signature: 'Signed ✓',
        isValid: true,
        reason: 'Complete and attested.',
      },
      {
        id: 'd8',
        employeeName: 'Darius Cole',
        docType: 'Data Security Attestation',
        idNumber: 'CMP-9108',
        expiry: 'Valid thru 2029',
        signature: 'Missing Signature ✗',
        isValid: false,
        reason: 'Unsigned security attestation — must flag!',
      },
    ],
  ];
  return baseSets[(level + seed) % baseSets.length];
}

// =========================================================================
// 3. SALARY & HR BUDGET SLIDERS DATA
// =========================================================================
interface BudgetConfig {
  targetTotal: number;
  categories: [
    {label: string; min: number; max: number; initial: number; equityFloor: number},
    {label: string; min: number; max: number; initial: number; equityFloor: number},
    {label: string; min: number; max: number; initial: number; equityFloor: number},
  ];
}

function getBudgetConfig(level: number): BudgetConfig {
  if (level <= 4) {
    return {
      targetTotal: 100,
      categories: [
        {label: 'Hiring & Referrals', min: 10, max: 60, initial: 50, equityFloor: 30},
        {label: 'Employee Wellness & Perks', min: 10, max: 60, initial: 45, equityFloor: 25},
        {label: 'L&D Training Fund', min: 10, max: 60, initial: 35, equityFloor: 20},
      ],
    };
  }
  if (level <= 7) {
    return {
      targetTotal: 150,
      categories: [
        {label: 'Merit & Pay Equity Pool', min: 20, max: 90, initial: 75, equityFloor: 55},
        {label: 'Healthcare & Benefits', min: 20, max: 80, initial: 60, equityFloor: 45},
        {label: 'Manager Coaching & L&D', min: 10, max: 60, initial: 45, equityFloor: 25},
      ],
    };
  }
  return {
    targetTotal: 200,
    categories: [
      {label: 'Enterprise Reskilling & AI', min: 30, max: 110, initial: 85, equityFloor: 65},
      {label: 'Global Total Rewards', min: 30, max: 110, initial: 90, equityFloor: 70},
      {label: 'Compliance & HRMS Cloud', min: 20, max: 80, initial: 60, equityFloor: 40},
    ],
  };
}

// =========================================================================
// 4. LEAVE & POLICY APPROVAL QUEUE DATA
// =========================================================================
interface LeaveRequestCard {
  id: string;
  employeeName: string;
  team: string;
  requestType: string;
  coverageNote: string;
  shouldApprove: boolean;
  reason: string;
}

function getLeaveQueueSet(level: number, seed: number): {
  policyBanner: string;
  requests: LeaveRequestCard[];
} {
  const sets = [
    {
      policyBanner:
        'Rule: Always APPROVE certified Medical Leave & covered PTO. DECLINE unapproved blackout or 0%-coverage requests.',
      requests: [
        {
          id: 'lq1',
          employeeName: 'Hannah Park',
          team: 'Engineering',
          requestType: '2 Days Medical Leave (Doctor Note Attached)',
          coverageNote: 'Peer backup assigned on sprint board.',
          shouldApprove: true,
          reason: 'Statutory medical leave is always protected and approved.',
        },
        {
          id: 'lq2',
          employeeName: 'Derek Lin',
          team: 'Payroll Ops',
          requestType: '3 Days Casual PTO on Payday Cutoff Week',
          coverageNote: '0% backup — only active payroll clerk on duty!',
          shouldApprove: false,
          reason: 'Decline & reschedule: payday cutoff requires at least 1 backup.',
        },
        {
          id: 'lq3',
          employeeName: 'Chloe Lin',
          team: 'Sales Bay',
          requestType: '1 Day Hybrid WFH Request',
          coverageNote: 'All client calls virtual; manager pre-notified.',
          shouldApprove: true,
          reason: 'Meets hybrid flexibility policy with full coverage.',
        },
        {
          id: 'lq4',
          employeeName: 'Blake Ross',
          team: 'IT Support',
          requestType: '5 Days Unplanned Vacation Tomorrow',
          coverageNote: '2 teammates already out; breaks 1-out-per-pod rule.',
          shouldApprove: false,
          reason: 'Exceeds max concurrent leave limit for IT Support.',
        },
      ],
    },
    {
      policyBanner:
        'Rule: APPROVE parental/bereavement leave & pre-covered training. DECLINE conflicting policy violations.',
      requests: [
        {
          id: 'lq5',
          employeeName: 'Maya Patel',
          team: 'Operations',
          requestType: '2 Weeks Parental Bonding Leave',
          coverageNote: 'Submitted 30 days ahead with handoff doc.',
          shouldApprove: true,
          reason: 'Parental leave with advance notice is guaranteed.',
        },
        {
          id: 'lq6',
          employeeName: 'Grant Holloway',
          team: 'Finance',
          requestType: 'Expense Reimbursement: Unreceipted $900 Dinner',
          coverageNote: 'Exceeds $150 cap with zero client attendees listed.',
          shouldApprove: false,
          reason: 'Violates corporate T&E receipt and spend limits.',
        },
        {
          id: 'lq7',
          employeeName: 'Devon Cole',
          team: 'IT Floor',
          requestType: '2 Days Cloud Security Workshop',
          coverageNote: 'Within L&D budget; shift covered by Hannah.',
          shouldApprove: true,
          reason: 'High-ROI upskilling with clean team coverage.',
        },
        {
          id: 'lq8',
          employeeName: 'Leo Vance',
          team: 'Analytics',
          requestType: 'Carry Over 25 Unused PTO Days (Policy Max: 10)',
          coverageNote: 'Exceeds annual statutory rollover ceiling.',
          shouldApprove: false,
          reason: 'Policy caps annual PTO rollover at 10 days.',
        },
      ],
    },
  ];
  return sets[(level + seed) % sets.length];
}

export default function DeskMiniGamesModal({
  kind,
  title,
  level,
  seed,
  onClose,
  onComplete,
}: DeskMiniGamesModalProps) {
  // ---- SHARED FEEDBACK STATE ----
  const [feedback, setFeedback] = useState<{text: string; good: boolean} | null>(
    null,
  );

  // ---- MODE 1: RESUME SORT STATE ----
  const resumeSet = useMemo(() => getResumeSet(level, seed), [level, seed]);
  const [placements, setPlacements] = useState<
    Record<string, 'shortlist' | 'reject'>
  >({});
  const shortlistTrayRef = useRef<HTMLDivElement>(null);
  const rejectTrayRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    card: ResumeCard;
    pointerId: number;
    startX: number;
    startY: number;
    x: number;
    y: number;
    isDragging: boolean;
    hoverTray: 'shortlist' | 'reject' | null;
  } | null>(null);
  const dragRef = useRef(dragState);
  dragRef.current = dragState;

  // ---- MODE 2: DOC VERIFY STATE ----
  const docCards = useMemo(
    () => getDocVerificationSet(level, seed),
    [level, seed],
  );
  const [docDecisions, setDocDecisions] = useState<
    Record<string, 'verify' | 'flag'>
  >({});

  // ---- MODE 3: BUDGET SLIDERS STATE ----
  const budgetCfg = useMemo(() => getBudgetConfig(level), [level]);
  const [allocations, setAllocations] = useState<[number, number, number]>([
    budgetCfg.categories[0].initial,
    budgetCfg.categories[1].initial,
    budgetCfg.categories[2].initial,
  ]);
  const [budgetSubmitted, setBudgetSubmitted] = useState(false);

  // ---- MODE 4: LEAVE QUEUE STATE ----
  const leaveSet = useMemo(() => getLeaveQueueSet(level, seed), [level, seed]);
  const [leaveDecisions, setLeaveDecisions] = useState<
    Record<string, 'approve' | 'decline'>
  >({});

  // ---- DRAG LISTENERS FOR RESUME SORT ----
  const detectTrayAtPoint = (
    clientX: number,
    clientY: number,
  ): 'shortlist' | 'reject' | null => {
    const sl = shortlistTrayRef.current?.getBoundingClientRect();
    if (
      sl &&
      clientX >= sl.left - 10 &&
      clientX <= sl.right + 10 &&
      clientY >= sl.top - 10 &&
      clientY <= sl.bottom + 10
    ) {
      return 'shortlist';
    }
    const rj = rejectTrayRef.current?.getBoundingClientRect();
    if (
      rj &&
      clientX >= rj.left - 10 &&
      clientX <= rj.right + 10 &&
      clientY >= rj.top - 10 &&
      clientY <= rj.bottom + 10
    ) {
      return 'reject';
    }
    return null;
  };

  const assignResume = (card: ResumeCard, tray: 'shortlist' | 'reject') => {
    setPlacements((prev) => (prev[card.id] ? prev : {...prev, [card.id]: tray}));
    const ok =
      (tray === 'shortlist' && card.shouldShortlist) ||
      (tray === 'reject' && !card.shouldShortlist);
    if (ok) {
      gameAudio.playCoinPickup();
      setFeedback({
        text: `Correct! ${card.name} (${card.experienceLabel}) sorted accurately.`,
        good: true,
      });
    } else {
      gameAudio.playErrorBuzz();
      setFeedback({
        text: `Mismatch: ${card.name} (${card.experienceLabel}) belonged in ${
          card.shouldShortlist ? 'GREEN Shortlist' : 'RED Reject'
        }.`,
        good: false,
      });
    }
  };

  useEffect(() => {
    if (kind !== 'resume_sort') return;
    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;
      const moved = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const isDragging = cur.isDragging || moved > 8;
      const hoverTray = isDragging
        ? detectTrayAtPoint(e.clientX, e.clientY)
        : null;
      setDragState({
        ...cur,
        x: e.clientX,
        y: e.clientY,
        isDragging,
        hoverTray,
      });
    };
    const onUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;
      if (cur.isDragging) {
        const dropTray = detectTrayAtPoint(e.clientX, e.clientY);
        if (dropTray) assignResume(cur.card, dropTray);
      }
      setDragState(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [kind]);

  // ---- COMPLETION METRICS BY MODE ----
  const resumeTotal = resumeSet.cards.length;
  const resumeSorted = Object.keys(placements).length;
  const resumeDone = resumeSorted >= resumeTotal;
  const resumeCorrect = resumeSet.cards.reduce((acc, c) => {
    const ch = placements[c.id];
    if (!ch) return acc;
    return (
      acc +
      ((ch === 'shortlist' && c.shouldShortlist) ||
      (ch === 'reject' && !c.shouldShortlist)
        ? 1
        : 0)
    );
  }, 0);

  const docTotal = docCards.length;
  const docSorted = Object.keys(docDecisions).length;
  const docDone = docSorted >= docTotal;
  const docCorrect = docCards.reduce((acc, d) => {
    const ch = docDecisions[d.id];
    if (!ch) return acc;
    return (
      acc +
      ((ch === 'verify' && d.isValid) || (ch === 'flag' && !d.isValid) ? 1 : 0)
    );
  }, 0);

  const budgetSum = allocations[0] + allocations[1] + allocations[2];
  const allFloorsMet = budgetCfg.categories.every(
    (cat, idx) => allocations[idx] >= cat.equityFloor,
  );
  const budgetExact = budgetSum === budgetCfg.targetTotal && allFloorsMet;

  const leaveTotal = leaveSet.requests.length;
  const leaveSorted = Object.keys(leaveDecisions).length;
  const leaveDone = leaveSorted >= leaveTotal;
  const leaveCorrect = leaveSet.requests.reduce((acc, r) => {
    const ch = leaveDecisions[r.id];
    if (!ch) return acc;
    return (
      acc +
      ((ch === 'approve' && r.shouldApprove) ||
      (ch === 'decline' && !r.shouldApprove)
        ? 1
        : 0)
    );
  }, 0);

  const canCloseEarly =
    (kind === 'resume_sort' && !resumeDone) ||
    (kind === 'doc_verify' && !docDone) ||
    (kind === 'budget_sliders' && !budgetSubmitted) ||
    (kind === 'leave_queue' && !leaveDone);

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={43}
      layout="fill"
      backdropClassName="bg-[#091920]/86 backdrop-blur-sm">
      <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
        <div className="m-auto w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#fdfaf2] text-[#12222c] border-2 border-[#14967f] rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-[#e2d8c3] pb-2">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-[#102a36] text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                  Your HR Desk • Interactive Mini-Game
                </span>
                <span className="text-xs font-extrabold text-[#14967f]">
                  {kind === 'resume_sort' && `${resumeSorted}/${resumeTotal} Sorted`}
                  {kind === 'doc_verify' && `${docSorted}/${docTotal} Audited`}
                  {kind === 'budget_sliders' &&
                    `Target: $${budgetCfg.targetTotal}k`}
                  {kind === 'leave_queue' && `${leaveSorted}/${leaveTotal} Reviewed`}
                </span>
              </div>
              <h2
                className="text-base sm:text-xl font-extrabold text-[#102a36] mt-0.5 leading-snug"
                style={{fontFamily: THEME.displayFont}}>
                {title}
              </h2>
            </div>
            {canCloseEarly && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onClose();
                }}
                aria-label="Close desk mini-game"
                className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Feedback Strip */}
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
          {/* MINI-GAME 1: RESUME SORTING / STAMPING                        */}
          {/* ============================================================= */}
          {kind === 'resume_sort' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold">
                Drag or tap candidates with{' '}
                <span className="text-emerald-300 font-extrabold">
                  &lsquo;{resumeSet.ruleLabel}&rsquo;
                </span>{' '}
                into the{' '}
                <span className="text-emerald-300 font-extrabold">
                  GREEN Shortlist Tray
                </span>{' '}
                and others into the{' '}
                <span className="text-rose-300 font-extrabold">
                  RED Reject Tray
                </span>
                .
              </div>

              {!resumeDone ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {resumeSet.cards
                    .filter((c) => !placements[c.id])
                    .map((card) => {
                      const dragging =
                        dragState?.isDragging && dragState.card.id === card.id;
                      return (
                        <div
                          key={card.id}
                          onPointerDown={(e) => {
                            if ((e.target as HTMLElement).closest('button'))
                              return;
                            e.preventDefault();
                            setDragState({
                              card,
                              pointerId: e.pointerId,
                              startX: e.clientX,
                              startY: e.clientY,
                              x: e.clientX,
                              y: e.clientY,
                              isDragging: false,
                              hoverTray: null,
                            });
                          }}
                          className={`touch-none select-none cursor-grab active:cursor-grabbing rounded-xl border-2 bg-white p-2.5 flex flex-col gap-1.5 shadow-sm transition-all ${
                            dragging
                              ? 'opacity-40 border-amber-400 scale-95'
                              : 'border-[#d9ceb6] hover:border-[#14967f]'
                          }`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div
                                className="text-sm font-extrabold text-[#102a36] truncate"
                                style={{fontFamily: THEME.displayFont}}>
                                {card.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#4c6270] truncate">
                                {card.role}
                              </div>
                            </div>
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-[#102a36] text-[10.5px] font-extrabold whitespace-nowrap">
                              {card.experienceLabel}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {card.skills.map((sk) => (
                              <span
                                key={sk}
                                className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                                {sk}
                              </span>
                            ))}
                          </div>
                          <div className="text-[10.5px] text-slate-500 italic">
                            {card.note}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => assignResume(card, 'shortlist')}
                              className="min-h-[40px] px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm">
                              ✓ Shortlist
                            </button>
                            <button
                              type="button"
                              onClick={() => assignResume(card, 'reject')}
                              className="min-h-[40px] px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-sm">
                              ✕ Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-500 flex flex-col items-center text-center gap-2">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold text-base">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    <span>
                      Screening Complete! {resumeCorrect}/{resumeTotal} Accurate
                    </span>
                  </div>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      onComplete(resumeCorrect, resumeTotal);
                    }}
                    className="w-full max-w-xs min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-sm sm:text-base shadow-lg">
                    Submit Shortlist →
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div
                  ref={shortlistTrayRef}
                  className={`rounded-xl border-2 border-dashed p-2.5 min-h-[74px] flex flex-col gap-1 transition-all ${
                    dragState?.hoverTray === 'shortlist'
                      ? 'bg-emerald-200 border-emerald-700 scale-[1.02]'
                      : 'bg-emerald-50 border-emerald-500'
                  }`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-emerald-900">
                      GREEN Shortlist
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                      {resumeSet.shortLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {resumeSet.cards
                      .filter((c) => placements[c.id] === 'shortlist')
                      .map((c) => (
                        <span
                          key={c.id}
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            c.shouldShortlist
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}>
                          {c.shouldShortlist ? '✓' : '!'} {c.name}
                        </span>
                      ))}
                  </div>
                </div>
                <div
                  ref={rejectTrayRef}
                  className={`rounded-xl border-2 border-dashed p-2.5 min-h-[74px] flex flex-col gap-1 transition-all ${
                    dragState?.hoverTray === 'reject'
                      ? 'bg-rose-200 border-rose-700 scale-[1.02]'
                      : 'bg-rose-50 border-rose-500'
                  }`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-rose-900">
                      RED Reject
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                      {resumeSet.rejectLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {resumeSet.cards
                      .filter((c) => placements[c.id] === 'reject')
                      .map((c) => (
                        <span
                          key={c.id}
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            !c.shouldShortlist
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}>
                          {!c.shouldShortlist ? '✓' : '!'} {c.name}
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================= */}
          {/* MINI-GAME 2: ID & DOCUMENT VERIFICATION                       */}
          {/* ============================================================= */}
          {kind === 'doc_verify' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold">
                Inspect each employee file: click{' '}
                <span className="text-emerald-300 font-extrabold">
                  Verify ✓
                </span>{' '}
                only if ID is unexpired AND signed. Click{' '}
                <span className="text-rose-300 font-extrabold">Flag ✗</span> if
                expired or missing signature!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {docCards.map((doc) => {
                  const chosen = docDecisions[doc.id];
                  const isCorrect =
                    chosen &&
                    ((chosen === 'verify' && doc.isValid) ||
                      (chosen === 'flag' && !doc.isValid));
                  return (
                    <div
                      key={doc.id}
                      className={`rounded-xl border-2 p-2.5 flex flex-col gap-1.5 transition-all ${
                        chosen
                          ? isCorrect
                            ? 'bg-emerald-50 border-emerald-500'
                            : 'bg-rose-50 border-rose-400'
                          : 'bg-white border-[#d9ceb6]'
                      }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div
                            className="text-sm font-extrabold text-[#102a36]"
                            style={{fontFamily: THEME.displayFont}}>
                            {doc.employeeName}
                          </div>
                          <div className="text-[11px] font-semibold text-[#4c6270]">
                            {doc.docType}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-800">
                          {doc.idNumber}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            doc.expiry.includes('EXPIRED')
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-sky-100 text-sky-900 border border-sky-300'
                          }`}>
                          {doc.expiry}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            doc.signature.includes('Missing')
                              ? 'bg-amber-100 text-amber-900 border border-amber-400'
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          }`}>
                          {doc.signature}
                        </span>
                      </div>

                      {!chosen ? (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setDocDecisions((p) => ({
                                ...p,
                                [doc.id]: 'verify',
                              }));
                              if (doc.isValid) {
                                gameAudio.playCoinPickup();
                                setFeedback({
                                  text: `Verified! ${doc.employeeName}: ${doc.reason}`,
                                  good: true,
                                });
                              } else {
                                gameAudio.playErrorBuzz();
                                setFeedback({
                                  text: `Audit miss! ${doc.employeeName}: ${doc.reason}`,
                                  good: false,
                                });
                              }
                            }}
                            className="min-h-[42px] px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs">
                            Verify ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDocDecisions((p) => ({
                                ...p,
                                [doc.id]: 'flag',
                              }));
                              if (!doc.isValid) {
                                gameAudio.playCoinPickup();
                                setFeedback({
                                  text: `Good catch! ${doc.employeeName}: ${doc.reason}`,
                                  good: true,
                                });
                              } else {
                                gameAudio.playErrorBuzz();
                                setFeedback({
                                  text: `False flag! ${doc.employeeName}: ${doc.reason}`,
                                  good: false,
                                });
                              }
                            }}
                            className="min-h-[42px] px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs">
                            Flag ✗
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] font-extrabold text-[#102a36] pt-1">
                          {isCorrect ? '✓ Accurate Audit' : '✕ Audit Error'} —{' '}
                          <span className="font-semibold text-slate-600">
                            {doc.reason}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {docDone && (
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onComplete(docCorrect, docTotal);
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-sm sm:text-base shadow-lg">
                  Complete File Audit ({docCorrect}/{docTotal} Correct) →
                </button>
              )}
            </>
          )}

          {/* ============================================================= */}
          {/* MINI-GAME 3: SALARY & HR BUDGET SLIDERS                       */}
          {/* ============================================================= */}
          {kind === 'budget_sliders' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>
                  Adjust all 3 sliders to hit{' '}
                  <strong className="text-amber-300">
                    exact target ${budgetCfg.targetTotal}k
                  </strong>{' '}
                  while keeping every fund at or above its minimum equity floor!
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    budgetExact
                      ? 'bg-emerald-400 text-slate-950'
                      : budgetSum > budgetCfg.targetTotal
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-slate-950'
                  }`}>
                  Total: ${budgetSum}k / ${budgetCfg.targetTotal}k
                </span>
              </div>

              <div className="flex flex-col gap-2.5 bg-white p-3 rounded-xl border border-[#e2d8c3]">
                {budgetCfg.categories.map((cat, idx) => {
                  const val = allocations[idx];
                  const okFloor = val >= cat.equityFloor;
                  return (
                    <div key={cat.label} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                        <span className="text-[#102a36]">{cat.label}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              okFloor
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                            Min ${cat.equityFloor}k {okFloor ? '✓' : '!'}
                          </span>
                          <span
                            className="text-sm font-black text-[#14967f] w-12 text-right tabular-nums"
                            style={{fontFamily: THEME.displayFont}}>
                            ${val}k
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={cat.min}
                        max={cat.max}
                        step={5}
                        disabled={budgetSubmitted}
                        value={val}
                        onChange={(e) => {
                          const nextVal = Number(e.target.value);
                          setAllocations((prev) => {
                            const copy: [number, number, number] = [
                              prev[0],
                              prev[1],
                              prev[2],
                            ];
                            copy[idx] = nextVal;
                            return copy;
                          });
                        }}
                        className="w-full h-3 accent-[#14967f] cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {!budgetSubmitted ? (
                <button
                  type="button"
                  onClick={() => {
                    if (budgetExact) {
                      gameAudio.playPowerupChime();
                      setBudgetSubmitted(true);
                      setFeedback({
                        text: `Balanced! Exact $${budgetCfg.targetTotal}k budget approved with all equity floors protected.`,
                        good: true,
                      });
                    } else {
                      gameAudio.playErrorBuzz();
                      setFeedback({
                        text:
                          budgetSum !== budgetCfg.targetTotal
                            ? `Total is $${budgetSum}k — adjust by ${
                                budgetSum > budgetCfg.targetTotal ? '-' : '+'
                              }$${Math.abs(
                                budgetCfg.targetTotal - budgetSum,
                              )}k to match $${budgetCfg.targetTotal}k!`
                            : 'Ensure every category stays at or above its minimum equity floor!',
                        good: false,
                      });
                    }
                  }}
                  className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-extrabold text-sm sm:text-base shadow-lg transition-colors ${
                    budgetExact
                      ? 'bg-[#14967f] hover:bg-[#0f7d6a] text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}>
                  Approve Budget (${budgetSum}k / ${budgetCfg.targetTotal}k)
                </button>
              ) : (
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onComplete(4, 4);
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm sm:text-base shadow-lg">
                  Lock Approved Budget &amp; Continue →
                </button>
              )}
            </>
          )}

          {/* ============================================================= */}
          {/* MINI-GAME 4: LEAVE & POLICY APPROVAL QUEUE                    */}
          {/* ============================================================= */}
          {kind === 'leave_queue' && (
            <>
              <div className="px-3 py-2 rounded-xl bg-[#102a36] text-slate-100 text-xs sm:text-sm font-semibold">
                {leaveSet.policyBanner}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {leaveSet.requests.map((req) => {
                  const chosen = leaveDecisions[req.id];
                  const ok =
                    chosen &&
                    ((chosen === 'approve' && req.shouldApprove) ||
                      (chosen === 'decline' && !req.shouldApprove));
                  return (
                    <div
                      key={req.id}
                      className={`rounded-xl border-2 p-2.5 flex flex-col gap-1.5 ${
                        chosen
                          ? ok
                            ? 'bg-emerald-50 border-emerald-500'
                            : 'bg-rose-50 border-rose-400'
                          : 'bg-white border-[#d9ceb6]'
                      }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className="text-sm font-extrabold text-[#102a36]"
                          style={{fontFamily: THEME.displayFont}}>
                          {req.employeeName}
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 text-[10px] font-extrabold">
                          {req.team}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#102a36]">
                        {req.requestType}
                      </div>
                      <div className="text-[11px] text-[#4c6270]">
                        {req.coverageNote}
                      </div>

                      {!chosen ? (
                        <div className="grid grid-cols-2 gap-1.5 pt-1 mt-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setLeaveDecisions((p) => ({
                                ...p,
                                [req.id]: 'approve',
                              }));
                              if (req.shouldApprove) {
                                gameAudio.playCoinPickup();
                                setFeedback({
                                  text: `Approved! ${req.reason}`,
                                  good: true,
                                });
                              } else {
                                gameAudio.playErrorBuzz();
                                setFeedback({
                                  text: `Policy slip: ${req.reason}`,
                                  good: false,
                                });
                              }
                            }}
                            className="min-h-[42px] px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs">
                            Approve ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLeaveDecisions((p) => ({
                                ...p,
                                [req.id]: 'decline',
                              }));
                              if (!req.shouldApprove) {
                                gameAudio.playCoinPickup();
                                setFeedback({
                                  text: `Declined accurately! ${req.reason}`,
                                  good: true,
                                });
                              } else {
                                gameAudio.playErrorBuzz();
                                setFeedback({
                                  text: `Should have approved: ${req.reason}`,
                                  good: false,
                                });
                              }
                            }}
                            className="min-h-[42px] px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs">
                            Decline ✗
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] font-extrabold text-[#102a36] pt-1">
                          {ok ? '✓ Sound Policy Call' : '✕ Policy Slip'} —{' '}
                          <span className="font-semibold text-slate-600">
                            {req.reason}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {leaveDone && (
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onComplete(leaveCorrect, leaveTotal);
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-sm sm:text-base shadow-lg">
                  Submit Policy Queue ({leaveCorrect}/{leaveTotal} Correct) →
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Floating Drag Ghost Preview for Resume Sorting */}
      {kind === 'resume_sort' && dragState?.isDragging && (
        <div
          className="fixed pointer-events-none z-[70] w-56 rounded-xl border-2 border-amber-400 bg-white text-[#102a36] p-2.5 shadow-2xl -translate-x-1/2 -translate-y-1/2 rotate-2"
          style={{left: dragState.x, top: dragState.y}}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold truncate">
              {dragState.card.name}
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-extrabold">
              {dragState.card.experienceLabel}
            </span>
          </div>
          <div className="text-[10px] text-slate-600">
            {dragState.card.role}
          </div>
        </div>
      )}
    </MenuOverlay>
  );
}
