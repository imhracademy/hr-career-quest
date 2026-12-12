// tslint:disable
/* eslint-disable */
import {
  CharacterId,
  getCharacterIdForSprite,
  NpcSpriteId,
} from './characterRoster';

export type RoomId =
  | 'reception'
  | 'hr'
  | 'it'
  | 'finance'
  | 'sales'
  | 'boardroom';

export type DepartmentId = 'hr' | 'it' | 'finance' | 'sales';

export const DEPARTMENT_IDS: readonly DepartmentId[] = [
  'hr',
  'it',
  'finance',
  'sales',
];

export type BgAssetKey =
  | 'dept_bg_reception'
  | 'office_bg_junior'
  | 'office_bg_manager'
  | 'office_bg_executive'
  | 'dept_bg_it'
  | 'dept_bg_finance'
  | 'dept_bg_sales';

export type PropAssetKey =
  | 'desk_workstation'
  | 'desk_executive'
  | 'table_boardroom'
  | 'bookshelf_cabinet'
  | 'coffee_machine'
  | 'plant_office'
  | 'prop_server_rack'
  | 'prop_whiteboard_sales'
  | 'prop_lounge_sofa';

export type InteractivePropType =
  | 'cabinet'
  | 'coffee'
  | 'ats_terminal'
  | 'event_station'
  | 'interview_room'
  | 'mediation_room'
  | 'it_desk'
  | 'it_workstation_bay'
  | 'server_bay'
  | 'finance_desk'
  | 'finance_audit'
  | 'finance_filing'
  | 'sales_desk'
  | 'sales_whiteboard'
  | 'call_booth'
  | 'reception_desk'
  | 'boardroom_table';

export interface OfficeProp {
  id: string;
  assetKey: PropAssetKey;
  x: number;
  y: number;
  scale?: number;
  solid?: boolean;
  hitboxInsetX?: number;
  hitboxTopRatio?: number;
  interactiveType?: InteractivePropType;
  label?: string;
}

export interface DeskOccupantRecord {
  name: string;
  role: string;
  department: DepartmentId;
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  hiredByPlayer?: boolean;
  legacyRankLevel?: number;
}

export interface DeskSeatSpec {
  id: string;
  department: DepartmentId;
  x: number;
  y: number;
  assetKey: 'desk_workstation' | 'desk_executive';
  scale: number;
  isCabin?: boolean;
  cabinLabel?: string;
  /** HR Wing progressive player career slot 1..10 */
  playerRankSlot?: number;
  initialOccupant?: {
    name: string;
    role: string;
    spriteId: NpcSpriteId;
    characterId?: CharacterId;
  };
}

export interface GlassCabinRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  accent: string;
  isSpecialRoom?: boolean;
}

export interface RoomLabel {
  text: string;
  x: number;
  y: number;
}

export interface ExitDoor {
  id: string;
  targetRoom: RoomId;
  label: string;
  edge: 'top' | 'bottom' | 'left' | 'right';
  x: number;
  y: number;
  w: number;
  h: number;
  arriveX: number;
  arriveY: number;
}

export interface RoomMeta {
  id: RoomId;
  name: string;
  shortName: string;
  floorLabel: string;
  accent: string;
  description: string;
  dressCode: string;
  connections: RoomId[];
}

export const ROOM_META: Record<RoomId, RoomMeta> = {
  boardroom: {
    id: 'boardroom',
    name: 'Executive Boardroom & Penthouse',
    shortName: 'Boardroom',
    floorLabel: 'Penthouse Floor',
    accent: '#f2b138',
    description: 'C-Suite strategy table, CEO & VP briefings, CHRO Policy Seal.',
    dressCode: 'Formal Business Suits',
    connections: ['reception', 'hr'],
  },
  hr: {
    id: 'hr',
    name: 'HR Department Wing',
    shortName: 'HR Wing',
    floorLabel: 'Main Floor — West (29 Desks)',
    accent: '#14967f',
    description:
      'ATS Terminal, Interview & Mediation Rooms, progressive HR cabins, Coffee & Files.',
    dressCode: 'Smart-Casual Blazers & ID Lanyards',
    connections: ['reception', 'finance', 'boardroom'],
  },
  reception: {
    id: 'reception',
    name: 'IMHR Academy — Reception & Lobby',
    shortName: 'Reception',
    floorLabel: 'IMHR Academy • Main Floor',
    accent: '#38bdf8',
    description:
      'IMHR Academy main entrance lobby, waiting lounge, shortlisted candidates & New Joiners.',
    dressCode: 'Guest & Front-Desk Attire',
    connections: ['hr', 'it', 'finance', 'sales', 'boardroom'],
  },
  it: {
    id: 'it',
    name: 'IT & Engineering Floor',
    shortName: 'IT Floor',
    floorLabel: 'Main Floor — East (28 Desks)',
    accent: '#06b6d4',
    description:
      '28 dev workstations, glass lead cabins, Server Racks & IT Pickup/Badge Desk.',
    dressCode: 'Casual Hoodies, Flannel & Tech Gear',
    connections: ['reception', 'sales'],
  },
  finance: {
    id: 'finance',
    name: 'Finance & Payroll Zone',
    shortName: 'Finance',
    floorLabel: 'Lower Wing — West (28 Desks)',
    accent: '#10b981',
    description:
      '28 finance desks, glass director cabins, Ledger Archives & Payroll Terminal.',
    dressCode: 'Formal Structured Business Attire',
    connections: ['reception', 'hr', 'sales'],
  },
  sales: {
    id: 'sales',
    name: 'Sales & Marketing Bay',
    shortName: 'Sales Bay',
    floorLabel: 'Lower Wing — East (28 Desks)',
    accent: '#f97316',
    description:
      '28 sales pods, glass VP cabins, Target Whiteboards & Sales Hub.',
    dressCode: 'Smart-Casual Blazers & Polos',
    connections: ['reception', 'it', 'finance'],
  },
};

export interface RoomResidentSpec {
  id: string;
  name: string;
  title: string;
  spriteId: NpcSpriteId;
  characterId: CharacterId;
  chatter: string;
  spotIndex: number;
}

export function getRoomAmbientCast(
  roomId: RoomId,
  level: number,
): RoomResidentSpec[] {
  switch (roomId) {
    case 'reception':
      return [
        {
          id: 'res_rec_tessa',
          name: 'Tessa Alvarez',
          title: 'Front Desk Coordinator',
          spriteId: 'npc_casual_female',
          characterId: 'f_staff_sofia',
          chatter:
            'Shortlisted candidates wait right here in Lobby for pickup!',
          spotIndex: 0,
        },
      ];
    case 'boardroom':
      return [
        {
          id: 'res_exec_richard',
          name: 'Richard Thorne',
          title: 'Chief Executive Officer',
          spriteId: 'executive_ceo',
          characterId: 'm_exec_richard',
          chatter:
            level >= 9
              ? 'Ready to review executive policy & CHRO budgets at the table.'
              : 'Keep filling VACANT seats and climbing the HR ladder!',
          spotIndex: 0,
        },
        {
          id: 'res_exec_victoria',
          name: 'Victoria Sterling',
          title: 'VP of Corporate Strategy',
          spriteId: 'npc_exec_female',
          characterId: 'f_exec_victoria',
          chatter:
            'Strong operational HR turns vacant desks into thriving teams.',
          spotIndex: 1,
        },
      ];
    default:
      // Department floors already have 18–19 seated animated employees at desks!
      return [];
  }
}

// =========================================================================
// DIVERSE, GENDER-MATCHED 20-CHARACTER ROSTERS ACROSS ALL 4 DEPARTMENT FLOORS
// =========================================================================
interface StaffSeed {
  name: string;
  role: string;
  spriteId: NpcSpriteId;
}

const HR_STAFF_ROSTER: StaffSeed[] = [
  {name: 'Priya Nair', role: 'HR Coordinator', spriteId: 'npc_hr_female'},
  {name: 'Omar Farooq', role: 'People Partner', spriteId: 'npc_hr_male'},
  {name: 'Chloe Lin', role: 'HR Operations Specialist', spriteId: 'npc_hr_female_alt'},
  {name: 'Arjun Mehta', role: 'Talent Acquisition Lead', spriteId: 'player_hr'},
  {name: 'Meera Joshi', role: 'L&D Specialist', spriteId: 'npc_hr_female'},
  {name: 'Tariq Al-Mansoor', role: 'HRIS Analyst', spriteId: 'npc_hr_male'},
  {name: 'Sofia Morales', role: 'Employee Relations', spriteId: 'npc_casual_female'},
  {name: 'Rohan Kapoor', role: 'Benefits Coordinator', spriteId: 'player_hr'},
  {name: 'Kavita Sharma', role: 'HR Director', spriteId: 'npc_exec_female_alt'},
  {name: 'Lucas Grant', role: 'Comp Analyst', spriteId: 'npc_finance_male'},
  {name: 'Amara Okafor', role: 'Payroll & Benefits Partner', spriteId: 'npc_finance_female'},
  {name: 'Ananya Rao', role: 'HR Compliance Officer', spriteId: 'npc_hr_female_alt'},
  {name: 'Kabir Sharma', role: 'Workforce Planner', spriteId: 'npc_hr_male'},
  {name: 'Grace Liu', role: 'Culture Partner', spriteId: 'npc_sales_elena'},
  {name: 'Victoria Sterling', role: 'VP People Strategy', spriteId: 'npc_exec_female'},
  {name: 'Daniel Cho', role: 'HR Analytics Specialist', spriteId: 'coworker_analyst'},
  {name: 'Elena Cruz', role: 'Employer Brand Lead', spriteId: 'npc_sales_elena'},
  {name: 'Samuel Ortiz', role: 'Executive HR Advisor', spriteId: 'npc_exec_male_alt'},
];

const IT_STAFF_ROSTER: StaffSeed[] = [
  {name: 'Marcus Brooks', role: 'Engineering Manager', spriteId: 'coworker_manager'},
  {name: 'Kavita Sharma', role: 'Principal Architect', spriteId: 'npc_exec_female_alt'},
  {name: 'Samuel Ortiz', role: 'VP Tech Operations', spriteId: 'npc_exec_male_alt'},
  {name: 'Hannah Park', role: 'Frontend Engineer', spriteId: 'npc_tech_female'},
  {name: 'Leo Vance', role: 'Systems Administrator', spriteId: 'npc_tech_male'},
  {name: 'Layla Hassan', role: 'Cloud Platform Eng', spriteId: 'npc_tech_female_alt'},
  {name: 'Dev Patel', role: 'Full-Stack Developer', spriteId: 'npc_tech_male_alt'},
  {name: 'Nadia Chen', role: 'Staff SRE Engineer', spriteId: 'npc_tech_female'},
  {name: 'Devon Cole', role: 'Site Reliability Eng', spriteId: 'npc_tech_male'},
  {name: 'Zara Ali', role: 'UI/UX Systems Eng', spriteId: 'npc_tech_female_alt'},
  {name: 'Nikhil Rao', role: 'Backend Developer', spriteId: 'npc_tech_male_alt'},
  {name: 'Maya Patel', role: 'QA Automation Eng', spriteId: 'npc_tech_female'},
  {name: 'Ethan Brooks', role: 'Mobile Developer', spriteId: 'npc_tech_male'},
  {name: 'Sofia Morales', role: 'Product Designer', spriteId: 'npc_casual_female'},
  {name: 'Raj Verma', role: 'Security Analyst', spriteId: 'npc_tech_male_alt'},
  {name: 'Riya Bose', role: 'Data Engineer', spriteId: 'npc_tech_female_alt'},
  {name: 'Daniel Cho', role: 'Data Ops Analyst', spriteId: 'coworker_analyst'},
  {name: 'Kieran Okafor', role: 'DevOps Engineer', spriteId: 'npc_tech_male'},
  {name: 'Darius Cole', role: 'Database Architect', spriteId: 'npc_tech_male_alt'},
];

const FINANCE_STAFF_ROSTER: StaffSeed[] = [
  {name: 'Samuel Ortiz', role: 'Finance Controller', spriteId: 'npc_exec_male_alt'},
  {name: 'Victoria Sterling', role: 'VP Finance', spriteId: 'npc_exec_female'},
  {name: 'Kavita Sharma', role: 'Tax & Audit Director', spriteId: 'npc_exec_female_alt'},
  {name: 'Kenji Sato', role: 'Senior Payroll Analyst', spriteId: 'npc_finance_male'},
  {name: 'Amara Okafor', role: 'FP&A Specialist', spriteId: 'npc_finance_female'},
  {name: 'Daniel Cho', role: 'Financial Analyst', spriteId: 'coworker_analyst'},
  {name: 'Rina Kapoor', role: 'Tax Specialist', spriteId: 'npc_finance_female'},
  {name: 'Vikram Iyer', role: 'Treasury Analyst', spriteId: 'npc_finance_male'},
  {name: 'Fiona Walsh', role: 'Internal Auditor', spriteId: 'npc_hr_female_alt'},
  {name: 'Derek Lin', role: 'Payroll Specialist', spriteId: 'npc_finance_male'},
  {name: 'Sana Qureshi', role: 'AP Coordinator', spriteId: 'npc_finance_female'},
  {name: 'Nathan Reed', role: 'Budget Analyst', spriteId: 'coworker_analyst'},
  {name: 'Diana Gomez', role: 'Revenue Accountant', spriteId: 'npc_exec_female'},
  {name: 'Owen Clark', role: 'Procurement Analyst', spriteId: 'player_hr'},
  {name: 'Nora Hayes', role: 'Compliance Auditor', spriteId: 'npc_finance_female'},
  {name: 'Hector Ruiz', role: 'Cost Accountant', spriteId: 'npc_finance_male'},
  {name: 'Clara Hoffman', role: 'Billing Specialist', spriteId: 'npc_hr_female'},
  {name: 'Grant Holloway', role: 'Audit Manager', spriteId: 'coworker_manager'},
  {name: 'Richard Thorne', role: 'Chief Financial Advisor', spriteId: 'executive_ceo'},
];

const SALES_STAFF_ROSTER: StaffSeed[] = [
  {name: 'Marcus Brooks', role: 'Sales Director', spriteId: 'coworker_manager'},
  {name: 'Victoria Sterling', role: 'VP Commercial', spriteId: 'npc_exec_female'},
  {name: 'Samuel Ortiz', role: 'Regional Sales VP', spriteId: 'npc_exec_male_alt'},
  {name: 'Mateo Silva', role: 'Enterprise Account Exec', spriteId: 'npc_sales_male'},
  {name: 'Claire Bennett', role: 'Senior Sales Lead', spriteId: 'npc_sales_female'},
  {name: 'Elena Cruz', role: 'Key Account Strategist', spriteId: 'npc_sales_elena'},
  {name: 'Rachel Kim', role: 'Sales Operations Lead', spriteId: 'npc_sales_female'},
  {name: 'Blake Ross', role: 'Mid-Market AE', spriteId: 'npc_sales_male'},
  {name: 'Sofia Morales', role: 'Brand Strategist', spriteId: 'npc_casual_female'},
  {name: 'Trevor Shaw', role: 'SDR Team Lead', spriteId: 'npc_sales_male'},
  {name: 'Sienna Cruz', role: 'Customer Success Lead', spriteId: 'npc_sales_elena'},
  {name: 'Gabriel Santos', role: 'Channel Manager', spriteId: 'npc_sales_male'},
  {name: 'Tanya Kapoor', role: 'Demand Gen Lead', spriteId: 'npc_sales_female'},
  {name: 'Lucas Grant', role: 'Solutions Consultant', spriteId: 'player_hr'},
  {name: 'Olivia Chen', role: 'Content Marketing Lead', spriteId: 'npc_hr_female_alt'},
  {name: 'Diego Cruz', role: 'Territory Account Exec', spriteId: 'npc_sales_male'},
  {name: 'Evelyn Ward', role: 'Marketing Director', spriteId: 'npc_exec_female_alt'},
  {name: 'Rohan Kapoor', role: 'Partnerships Rep', spriteId: 'npc_hr_male'},
  {name: 'Grace Liu', role: 'Enterprise SDR', spriteId: 'npc_sales_elena'},
];

// =========================================================================
// PROCEDURAL 28–29 WORKSTATION BUILDERS FOR EACH DEPARTMENT (1920 x 1160)
// =========================================================================
function buildStandardDepartmentDesks(
  dept: DepartmentId,
  roster: StaffSeed[],
  cabinLabels: [string, string, string, string],
): DeskSeatSpec[] {
  const desks: DeskSeatSpec[] = [];
  let rIdx = 0;

  // 4 Top-Right Glass Cabins (3 occupied, 1 VACANT)
  const cabinXs = [1068, 1254, 1440, 1626];
  cabinXs.forEach((cx, i) => {
    const vacant = i === 3;
    desks.push({
      id: `${dept}_cabin_${i + 1}`,
      department: dept,
      x: cx,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.7,
      isCabin: true,
      cabinLabel: cabinLabels[i],
      initialOccupant: vacant ? undefined : roster[rIdx++ % roster.length],
    });
  });

  // Lower-Left Open Cubicle Bay: 4 cols x 3 rows = 12 desks (8 occupied, 4 VACANT)
  const leftCols = [132, 314, 496, 678];
  const rowsY = [558, 720, 882];
  const leftVacantSet = new Set([2, 5, 8, 11]);
  let slot = 0;
  for (let r = 0; r < rowsY.length; r++) {
    for (let c = 0; c < leftCols.length; c++) {
      const isVacant = leftVacantSet.has(slot);
      desks.push({
        id: `${dept}_l_${r}_${c}`,
        department: dept,
        x: leftCols[c],
        y: rowsY[r],
        assetKey: 'desk_workstation',
        scale: 0.72,
        initialOccupant: isVacant ? undefined : roster[rIdx++ % roster.length],
      });
      slot++;
    }
  }

  // Lower-Right Open Cubicle Bay: 4 cols x 3 rows = 12 desks (8 occupied, 4 VACANT)
  const rightCols = [1072, 1254, 1436, 1618];
  const rightVacantSet = new Set([1, 4, 7, 10]);
  slot = 0;
  for (let r = 0; r < rowsY.length; r++) {
    for (let c = 0; c < rightCols.length; c++) {
      const isVacant = rightVacantSet.has(slot);
      desks.push({
        id: `${dept}_r_${r}_${c}`,
        department: dept,
        x: rightCols[c],
        y: rowsY[r],
        assetKey: 'desk_workstation',
        scale: 0.72,
        initialOccupant: isVacant ? undefined : roster[rIdx++ % roster.length],
      });
      slot++;
    }
  }

  return desks; // 4 + 12 + 12 = 28 desks (19 occupied, 9 VACANT)
}

function buildHrDepartmentDesks(): DeskSeatSpec[] {
  const desks: DeskSeatSpec[] = [];
  let rIdx = 0;

  // Upper-Right Progressive Glass Cabins + Luxury Corner CHRO Suite (Ranks 6..10 = 5 executive cabin desks)
  desks.push(
    {
      id: 'hr_rank_6',
      department: 'hr',
      x: 1052,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.68,
      isCabin: true,
      cabinLabel: 'Lv.6 HR Manager Cabin',
      playerRankSlot: 6,
    },
    {
      id: 'hr_rank_7',
      department: 'hr',
      x: 1216,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.68,
      isCabin: true,
      cabinLabel: 'Lv.7 Sr. Manager Cabin',
      playerRankSlot: 7,
    },
    {
      id: 'hr_rank_8',
      department: 'hr',
      x: 1380,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.68,
      isCabin: true,
      cabinLabel: 'Lv.8 AGM Glass Cabin',
      playerRankSlot: 8,
    },
    {
      id: 'hr_rank_9',
      department: 'hr',
      x: 1554,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.7,
      isCabin: true,
      cabinLabel: 'Lv.9 GM Suite',
      playerRankSlot: 9,
    },
    {
      id: 'hr_rank_10',
      department: 'hr',
      x: 1712,
      y: 222,
      assetKey: 'desk_executive',
      scale: 0.74,
      isCabin: true,
      cabinLabel: 'Lv.10 Luxury CHRO Suite',
      playerRankSlot: 10,
    },
  );

  // Lower-Left Open Cubicle & Senior Pod Bay: 4 cols x 3 rows = 12 desks
  // Row 0: hr_rank_3, hr_rank_4, hr_rank_5 (Senior Desk Pod Lv.3-5!) + 1 staff
  // Row 1: hr_rank_1, hr_rank_2 (Open Cubicles Lv.1-2!) + 2 staff
  // Row 2: 4 seated HR staff
  const leftCols = [132, 314, 496, 678];
  const rowsY = [558, 720, 882];
  const rankMapLeft: Record<string, {rank: number; label: string}> = {
    '0_0': {rank: 3, label: 'Lv.3 Senior Desk'},
    '0_1': {rank: 4, label: 'Lv.4 Team Lead Desk'},
    '0_2': {rank: 5, label: 'Lv.5 Asst. Mgr Desk'},
    '1_0': {rank: 1, label: 'Lv.1 Open Cubicle'},
    '1_1': {rank: 2, label: 'Lv.2 HR Exec Cubicle'},
  };

  for (let r = 0; r < rowsY.length; r++) {
    for (let c = 0; c < leftCols.length; c++) {
      const key = `${r}_${c}`;
      const rankInfo = rankMapLeft[key];
      if (rankInfo) {
        desks.push({
          id: `hr_rank_${rankInfo.rank}`,
          department: 'hr',
          x: leftCols[c],
          y: rowsY[r],
          assetKey: rankInfo.rank >= 3 ? 'desk_executive' : 'desk_workstation',
          scale: rankInfo.rank >= 3 ? 0.66 : 0.72,
          cabinLabel: rankInfo.label,
          playerRankSlot: rankInfo.rank,
        });
      } else {
        desks.push({
          id: `hr_l_${r}_${c}`,
          department: 'hr',
          x: leftCols[c],
          y: rowsY[r],
          assetKey: 'desk_workstation',
          scale: 0.72,
          initialOccupant: HR_STAFF_ROSTER[rIdx++ % HR_STAFF_ROSTER.length],
        });
      }
    }
  }

  // Lower-Right HR Operations Bay: 4 cols x 3 rows = 12 desks (11 seated staff + 1 extra VACANT HR desk)
  const rightCols = [1072, 1254, 1436, 1618];
  for (let r = 0; r < rowsY.length; r++) {
    for (let c = 0; c < rightCols.length; c++) {
      const isExtraVacant = r === 1 && c === 3;
      desks.push({
        id: `hr_r_${r}_${c}`,
        department: 'hr',
        x: rightCols[c],
        y: rowsY[r],
        assetKey: 'desk_workstation',
        scale: 0.72,
        initialOccupant: isExtraVacant
          ? undefined
          : HR_STAFF_ROSTER[rIdx++ % HR_STAFF_ROSTER.length],
      });
    }
  }

  return desks; // 5 + 12 + 12 = 29 desks (18 seated staff + 1 Player Lv.1 = 19 occupied, 10 VACANT!)
}

// Pre-computed static desk catalogs per department for instant 60 FPS lookups & global headcount!
export const DEPARTMENT_DESKS: Record<DepartmentId, DeskSeatSpec[]> = {
  hr: buildHrDepartmentDesks(),
  it: buildStandardDepartmentDesks('it', IT_STAFF_ROSTER, [
    'Engineering Mgr Cabin',
    'Principal Arch Cabin',
    'DevOps Lead Cabin',
    'VP Tech Cabin',
  ]),
  finance: buildStandardDepartmentDesks('finance', FINANCE_STAFF_ROSTER, [
    'Controller Cabin',
    'Tax Director Cabin',
    'FP&A Lead Cabin',
    'Audit Director Cabin',
  ]),
  sales: buildStandardDepartmentDesks('sales', SALES_STAFF_ROSTER, [
    'Sales Director Cabin',
    'Regional VP Cabin',
    'Marketing Lead Cabin',
    'Enterprise VP Cabin',
  ]),
};

export function createInitialDeskRoster(): Record<string, DeskOccupantRecord> {
  const roster: Record<string, DeskOccupantRecord> = {};
  for (const dept of DEPARTMENT_IDS) {
    for (const desk of DEPARTMENT_DESKS[dept]) {
      if (desk.initialOccupant) {
        roster[desk.id] = {
          name: desk.initialOccupant.name,
          role: desk.initialOccupant.role,
          department: dept,
          spriteId: desk.initialOccupant.spriteId,
          characterId:
            desk.initialOccupant.characterId ??
            getCharacterIdForSprite(desk.initialOccupant.spriteId),
        };
      }
    }
  }
  return roster;
}

export function getPlayerDeskIdForLevel(level: number): string {
  const clamped = Math.max(1, Math.min(10, Math.floor(level)));
  return `hr_rank_${clamped}`;
}

export function getTotalCompanyDeskCount(): number {
  return DEPARTMENT_IDS.reduce(
    (sum, dept) => sum + DEPARTMENT_DESKS[dept].length,
    0,
  );
}

export interface RoomLayout {
  id: RoomId;
  bgKey: BgAssetKey;
  tierName: string;
  worldWidth: number;
  worldHeight: number;
  scrollable: boolean;
  walkBounds: {minX: number; maxX: number; minY: number; maxY: number};
  defaultSpawn: {x: number; y: number};
  walkInEntryPoint?: {x: number; y: number};
  walkInSpots: Array<{x: number; y: number; facingRight: boolean}>;
  ambientSpots: Array<{x: number; y: number; facingRight: boolean}>;
  desks: DeskSeatSpec[];
  glassCabins: GlassCabinRect[];
  props: OfficeProp[];
  exitDoors: ExitDoor[];
  roomLabels: RoomLabel[];
}

export function getRoomLayout(roomId: RoomId, level: number): RoomLayout {
  // =========================================================================
  // 1. RECEPTION & LOBBY (1376 x 768 — Cleanly Framed Central Hub)
  // =========================================================================
  if (roomId === 'reception') {
    return {
      id: 'reception',
      bgKey: 'dept_bg_reception',
      tierName: 'IMHR Academy — Reception & Lobby',
      worldWidth: 1376,
      worldHeight: 768,
      scrollable: false,
      walkBounds: {minX: 110, maxX: 1265, minY: 225, maxY: 705},
      defaultSpawn: {x: 688, y: 470},
      walkInSpots: [
        {x: 520, y: 390, facingRight: true},
        {x: 845, y: 390, facingRight: false},
        {x: 688, y: 555, facingRight: true},
      ],
      ambientSpots: [{x: 1030, y: 355, facingRight: false}],
      desks: [],
      glassCabins: [],
      props: [
        {
          id: 'rec_sofa',
          assetKey: 'prop_lounge_sofa',
          x: 205,
          y: 445,
          scale: 1.04,
          solid: true,
          hitboxInsetX: 22,
          hitboxTopRatio: 0.44,
          label: 'Waiting Lounge',
        },
        {
          id: 'rec_counter',
          assetKey: 'desk_workstation',
          x: 965,
          y: 255,
          scale: 0.98,
          solid: true,
          hitboxInsetX: 20,
          hitboxTopRatio: 0.45,
          interactiveType: 'reception_desk',
          label: 'Reception Desk',
        },
        {
          id: 'rec_plant_1',
          assetKey: 'plant_office',
          x: 425,
          y: 235,
          scale: 0.94,
          solid: true,
          hitboxInsetX: 14,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'rec_plant_2',
          assetKey: 'plant_office',
          x: 860,
          y: 235,
          scale: 0.94,
          solid: true,
          hitboxInsetX: 14,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'rec_plant_3',
          assetKey: 'plant_office',
          x: 1150,
          y: 540,
          scale: 0.92,
          solid: true,
          hitboxInsetX: 14,
          hitboxTopRatio: 0.55,
        },
      ],
      exitDoors: [
        {
          id: 'door_rec_to_hr',
          targetRoom: 'hr',
          label: '← HR Wing',
          edge: 'left',
          x: 82,
          y: 320,
          w: 76,
          h: 112,
          arriveX: 1740,
          arriveY: 485,
        },
        {
          id: 'door_rec_to_it',
          targetRoom: 'it',
          label: 'IT Floor →',
          edge: 'right',
          x: 1218,
          y: 350,
          w: 76,
          h: 112,
          arriveX: 185,
          arriveY: 485,
        },
        {
          id: 'door_rec_to_finance',
          targetRoom: 'finance',
          label: '↓ Finance Zone',
          edge: 'bottom',
          x: 360,
          y: 668,
          w: 170,
          h: 58,
          arriveX: 960,
          arriveY: 270,
        },
        {
          id: 'door_rec_to_sales',
          targetRoom: 'sales',
          label: '↓ Sales Bay',
          edge: 'bottom',
          x: 840,
          y: 668,
          w: 170,
          h: 58,
          arriveX: 960,
          arriveY: 270,
        },
        {
          id: 'door_rec_to_boardroom',
          targetRoom: 'boardroom',
          label: '↑ Exec Elevator',
          edge: 'top',
          x: 604,
          y: 196,
          w: 168,
          h: 56,
          arriveX: 688,
          arriveY: 620,
        },
      ],
      roomLabels: [
        {text: 'CANDIDATE WAITING LOUNGE', x: 286, y: 424},
        {text: 'MAIN LOBBY ATRIUM', x: 688, y: 274},
        {text: 'RECEPTION COUNTER', x: 1038, y: 242},
      ],
    };
  }

  // =========================================================================
  // 2. HR DEPARTMENT WING (1920 x 1160 — 29 Desks + ATS + Interview + Mediation)
  // =========================================================================
  if (roomId === 'hr') {
    const bgKey: BgAssetKey =
      level >= 9
        ? 'office_bg_executive'
        : level >= 6
          ? 'office_bg_manager'
          : 'office_bg_junior';

    return {
      id: 'hr',
      bgKey,
      tierName:
        level >= 9
          ? 'HR Wing — Luxury Corner CHRO Suite'
          : level >= 6
            ? 'HR Wing — Glass Manager Cabin Wing'
            : level >= 3
              ? 'HR Wing — Senior Desk Pod'
              : 'HR Wing — Open Cubicle Floor',
      worldWidth: 1920,
      worldHeight: 1160,
      scrollable: true,
      walkBounds: {minX: 72, maxX: 1848, minY: 168, maxY: 1095},
      defaultSpawn: {x: 960, y: 492},
      walkInEntryPoint: {x: 1790, y: 488},
      walkInSpots: [
        {x: 880, y: 485, facingRight: false},
        {x: 680, y: 485, facingRight: true},
        {x: 1120, y: 485, facingRight: false},
        {x: 500, y: 485, facingRight: true},
      ],
      ambientSpots: [],
      desks: DEPARTMENT_DESKS.hr,
      glassCabins: [
        {
          id: 'glass_interview',
          x: 428,
          y: 180,
          w: 222,
          h: 228,
          label: 'HR INTERVIEW ROOM',
          accent: '#38bdf8',
          isSpecialRoom: true,
        },
        {
          id: 'glass_mediation',
          x: 668,
          y: 180,
          w: 218,
          h: 228,
          label: 'MEDIATION ROOM',
          accent: '#a78bfa',
          isSpecialRoom: true,
        },
        {
          id: 'glass_hr_mgr_6',
          x: 1036,
          y: 180,
          w: 158,
          h: 222,
          label: 'MANAGER CABIN (LV.6)',
          accent: '#34d399',
        },
        {
          id: 'glass_hr_mgr_7',
          x: 1200,
          y: 180,
          w: 158,
          h: 222,
          label: 'SR. MGR CABIN (LV.7)',
          accent: '#34d399',
        },
        {
          id: 'glass_hr_mgr_8',
          x: 1364,
          y: 180,
          w: 158,
          h: 222,
          label: 'AGM CABIN (LV.8)',
          accent: '#2cc4a8',
        },
        {
          id: 'glass_hr_chro_suite',
          x: 1530,
          y: 180,
          w: 325,
          h: 245,
          label: 'LUXURY CORNER CHRO SUITE (LV.9–10)',
          accent: '#f2b138',
          isSpecialRoom: true,
        },
      ],
      props: [
        {
          id: 'hr_ats_terminal',
          assetKey: 'desk_workstation',
          x: 102,
          y: 225,
          scale: 0.86,
          solid: true,
          hitboxInsetX: 18,
          hitboxTopRatio: 0.45,
          interactiveType: 'ats_terminal',
          label: 'HR ATS Terminal',
        },
        {
          id: 'hr_filing_cabinet',
          assetKey: 'bookshelf_cabinet',
          x: 242,
          y: 214,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 16,
          hitboxTopRatio: 0.45,
          interactiveType: 'cabinet',
          label: 'HR Filing Cabinet',
        },
        {
          id: 'hr_coffee_machine',
          assetKey: 'coffee_machine',
          x: 342,
          y: 216,
          scale: 0.92,
          solid: true,
          hitboxInsetX: 14,
          hitboxTopRatio: 0.5,
          interactiveType: 'coffee',
          label: 'Coffee Machine',
        },
        {
          id: 'hr_event_station',
          assetKey: 'desk_workstation',
          x: 256,
          y: 338,
          scale: 0.72,
          solid: true,
          hitboxInsetX: 16,
          hitboxTopRatio: 0.45,
          interactiveType: 'event_station',
          label: 'Event Setup Station',
        },
        {
          id: 'hr_interview_table',
          assetKey: 'table_boardroom',
          x: 454,
          y: 226,
          scale: 0.72,
          solid: true,
          hitboxInsetX: 24,
          hitboxTopRatio: 0.44,
          interactiveType: 'interview_room',
          label: 'Interview Room',
        },
        {
          id: 'hr_mediation_table',
          assetKey: 'table_boardroom',
          x: 692,
          y: 226,
          scale: 0.72,
          solid: true,
          hitboxInsetX: 24,
          hitboxTopRatio: 0.44,
          interactiveType: 'mediation_room',
          label: 'Mediation Room',
        },
        {
          id: 'hr_chro_sofa',
          assetKey: 'prop_lounge_sofa',
          x: 1626,
          y: 342,
          scale: 0.76,
          solid: true,
          hitboxInsetX: 18,
          hitboxTopRatio: 0.48,
        },
        {
          id: 'hr_plant_1',
          assetKey: 'plant_office',
          x: 84,
          y: 456,
          scale: 0.82,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'hr_plant_2',
          assetKey: 'plant_office',
          x: 1806,
          y: 960,
          scale: 0.86,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
      ],
      exitDoors: [
        {
          id: 'door_hr_to_rec',
          targetRoom: 'reception',
          label: 'Reception →',
          edge: 'right',
          x: 1808,
          y: 432,
          w: 76,
          h: 112,
          arriveX: 195,
          arriveY: 380,
        },
        {
          id: 'door_hr_to_fin',
          targetRoom: 'finance',
          label: '↓ Finance Zone',
          edge: 'bottom',
          x: 874,
          y: 1058,
          w: 178,
          h: 56,
          arriveX: 185,
          arriveY: 485,
        },
        {
          id: 'door_hr_to_board',
          targetRoom: 'boardroom',
          label: '↑ Exec Boardroom',
          edge: 'top',
          x: 882,
          y: 158,
          w: 168,
          h: 54,
          arriveX: 205,
          arriveY: 430,
        },
      ],
      roomLabels: [
        {text: 'ATS RECRUITING TERMINAL', x: 170, y: 196},
        {text: 'HR FILES & COFFEE', x: 325, y: 196},
        {text: 'OPEN CUBICLES & SENIOR POD', x: 462, y: 534},
        {text: 'HR OPERATIONS BAY', x: 1400, y: 534},
      ],
    };
  }

  // =========================================================================
  // 3. IT & ENGINEERING FLOOR (1920 x 1160 — 28 Desks + IT Pickup + Servers)
  // =========================================================================
  if (roomId === 'it') {
    return {
      id: 'it',
      bgKey: 'dept_bg_it',
      tierName: 'IT & Engineering Floor (28 Workstations)',
      worldWidth: 1920,
      worldHeight: 1160,
      scrollable: true,
      walkBounds: {minX: 72, maxX: 1848, minY: 168, maxY: 1095},
      defaultSpawn: {x: 245, y: 488},
      walkInSpots: [
        {x: 680, y: 485, facingRight: false},
        {x: 960, y: 485, facingRight: true},
      ],
      ambientSpots: [],
      desks: DEPARTMENT_DESKS.it,
      glassCabins: [
        {
          id: 'glass_it_1',
          x: 1046,
          y: 180,
          w: 180,
          h: 222,
          label: 'ENG MANAGER CABIN',
          accent: '#06b6d4',
        },
        {
          id: 'glass_it_2',
          x: 1232,
          y: 180,
          w: 180,
          h: 222,
          label: 'PRINCIPAL ARCH CABIN',
          accent: '#06b6d4',
        },
        {
          id: 'glass_it_3',
          x: 1418,
          y: 180,
          w: 180,
          h: 222,
          label: 'DEVOPS LEAD CABIN',
          accent: '#38bdf8',
        },
        {
          id: 'glass_it_4',
          x: 1604,
          y: 180,
          w: 188,
          h: 222,
          label: 'VP TECH CABIN',
          accent: '#38bdf8',
        },
      ],
      props: [
        {
          id: 'it_server_1',
          assetKey: 'prop_server_rack',
          x: 112,
          y: 196,
          scale: 1.0,
          solid: true,
          hitboxInsetX: 10,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'it_server_2',
          assetKey: 'prop_server_rack',
          x: 204,
          y: 196,
          scale: 1.0,
          solid: true,
          hitboxInsetX: 10,
          hitboxTopRatio: 0.55,
          interactiveType: 'server_bay',
          label: 'IT Server Bay',
        },
        {
          id: 'it_server_3',
          assetKey: 'prop_server_rack',
          x: 296,
          y: 196,
          scale: 1.0,
          solid: true,
          hitboxInsetX: 10,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'it_pickup_desk',
          assetKey: 'desk_workstation',
          x: 520,
          y: 222,
          scale: 0.98,
          solid: true,
          hitboxInsetX: 20,
          hitboxTopRatio: 0.45,
          interactiveType: 'it_desk',
          label: 'IT Pickup & Badge Desk',
        },
        {
          id: 'it_workstation_bay_prop',
          assetKey: 'desk_workstation',
          x: 742,
          y: 222,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 18,
          hitboxTopRatio: 0.45,
          interactiveType: 'it_workstation_bay',
          label: 'IT Workstation Bay',
        },
        {
          id: 'it_plant_1',
          assetKey: 'plant_office',
          x: 1802,
          y: 520,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
      ],
      exitDoors: [
        {
          id: 'door_it_to_rec',
          targetRoom: 'reception',
          label: '← Reception',
          edge: 'left',
          x: 42,
          y: 432,
          w: 76,
          h: 112,
          arriveX: 1165,
          arriveY: 405,
        },
        {
          id: 'door_it_to_sales',
          targetRoom: 'sales',
          label: '↓ Sales Bay',
          edge: 'bottom',
          x: 874,
          y: 1058,
          w: 174,
          h: 56,
          arriveX: 1420,
          arriveY: 280,
        },
      ],
      roomLabels: [
        {text: 'SERVER RACK BAY', x: 235, y: 182},
        {text: 'IT PICKUP & BADGE PRINTER', x: 595, y: 200},
        {text: 'FRONTEND & PRODUCT BAY', x: 462, y: 534},
        {text: 'PLATFORM & QA BAY', x: 1400, y: 534},
      ],
    };
  }

  // =========================================================================
  // 4. FINANCE & PAYROLL ZONE (1920 x 1160 — 28 Desks + Payroll Terminal)
  // =========================================================================
  if (roomId === 'finance') {
    return {
      id: 'finance',
      bgKey: 'dept_bg_finance',
      tierName: 'Finance & Payroll Zone (28 Workstations)',
      worldWidth: 1920,
      worldHeight: 1160,
      scrollable: true,
      walkBounds: {minX: 72, maxX: 1848, minY: 168, maxY: 1095},
      defaultSpawn: {x: 960, y: 295},
      walkInSpots: [
        {x: 720, y: 485, facingRight: false},
        {x: 1120, y: 485, facingRight: true},
      ],
      ambientSpots: [],
      desks: DEPARTMENT_DESKS.finance,
      glassCabins: [
        {
          id: 'glass_fin_1',
          x: 1046,
          y: 180,
          w: 180,
          h: 222,
          label: 'CONTROLLER CABIN',
          accent: '#10b981',
        },
        {
          id: 'glass_fin_2',
          x: 1232,
          y: 180,
          w: 180,
          h: 222,
          label: 'TAX DIRECTOR CABIN',
          accent: '#10b981',
        },
        {
          id: 'glass_fin_3',
          x: 1418,
          y: 180,
          w: 180,
          h: 222,
          label: 'FP&A LEAD CABIN',
          accent: '#34d399',
        },
        {
          id: 'glass_fin_4',
          x: 1604,
          y: 180,
          w: 188,
          h: 222,
          label: 'AUDIT DIRECTOR CABIN',
          accent: '#34d399',
        },
      ],
      props: [
        {
          id: 'fin_ledger_1',
          assetKey: 'bookshelf_cabinet',
          x: 118,
          y: 214,
          scale: 0.94,
          solid: true,
          hitboxInsetX: 16,
          hitboxTopRatio: 0.45,
          interactiveType: 'finance_audit',
          label: 'Finance Audit Files',
        },
        {
          id: 'fin_ledger_2',
          assetKey: 'bookshelf_cabinet',
          x: 258,
          y: 214,
          scale: 0.94,
          solid: true,
          hitboxInsetX: 16,
          hitboxTopRatio: 0.45,
        },
        {
          id: 'fin_payroll_terminal',
          assetKey: 'desk_workstation',
          x: 520,
          y: 222,
          scale: 0.98,
          solid: true,
          hitboxInsetX: 20,
          hitboxTopRatio: 0.45,
          interactiveType: 'finance_desk',
          label: 'Finance Payroll Terminal',
        },
        {
          id: 'fin_filing_station',
          assetKey: 'bookshelf_cabinet',
          x: 742,
          y: 214,
          scale: 0.9,
          solid: true,
          hitboxInsetX: 16,
          hitboxTopRatio: 0.45,
          interactiveType: 'finance_filing',
          label: 'Finance Filing Station',
        },
        {
          id: 'fin_plant_1',
          assetKey: 'plant_office',
          x: 1802,
          y: 520,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
      ],
      exitDoors: [
        {
          id: 'door_fin_to_rec',
          targetRoom: 'reception',
          label: '↑ Reception',
          edge: 'top',
          x: 876,
          y: 158,
          w: 168,
          h: 56,
          arriveX: 445,
          arriveY: 610,
        },
        {
          id: 'door_fin_to_hr',
          targetRoom: 'hr',
          label: '← HR Wing',
          edge: 'left',
          x: 42,
          y: 432,
          w: 76,
          h: 112,
          arriveX: 960,
          arriveY: 980,
        },
        {
          id: 'door_fin_to_sales',
          targetRoom: 'sales',
          label: 'Sales Bay →',
          edge: 'right',
          x: 1808,
          y: 432,
          w: 76,
          h: 112,
          arriveX: 185,
          arriveY: 485,
        },
      ],
      roomLabels: [
        {text: 'LEDGER ARCHIVES', x: 245, y: 196},
        {text: 'FINANCE PAYROLL TERMINAL', x: 595, y: 200},
        {text: 'ACCOUNTING & PAYROLL BAY', x: 462, y: 534},
        {text: 'AUDIT & TREASURY BAY', x: 1400, y: 534},
      ],
    };
  }

  // =========================================================================
  // 5. SALES & MARKETING BAY (1920 x 1160 — 28 Desks + Whiteboards)
  // =========================================================================
  if (roomId === 'sales') {
    return {
      id: 'sales',
      bgKey: 'dept_bg_sales',
      tierName: 'Sales & Marketing Bay (28 Workstations)',
      worldWidth: 1920,
      worldHeight: 1160,
      scrollable: true,
      walkBounds: {minX: 72, maxX: 1848, minY: 168, maxY: 1095},
      defaultSpawn: {x: 960, y: 295},
      walkInSpots: [
        {x: 720, y: 485, facingRight: false},
        {x: 1120, y: 485, facingRight: true},
      ],
      ambientSpots: [],
      desks: DEPARTMENT_DESKS.sales,
      glassCabins: [
        {
          id: 'glass_sales_1',
          x: 1046,
          y: 180,
          w: 180,
          h: 222,
          label: 'SALES DIRECTOR CABIN',
          accent: '#f97316',
        },
        {
          id: 'glass_sales_2',
          x: 1232,
          y: 180,
          w: 180,
          h: 222,
          label: 'REGIONAL VP CABIN',
          accent: '#f97316',
        },
        {
          id: 'glass_sales_3',
          x: 1418,
          y: 180,
          w: 180,
          h: 222,
          label: 'MARKETING LEAD CABIN',
          accent: '#fb923c',
        },
        {
          id: 'glass_sales_4',
          x: 1604,
          y: 180,
          w: 188,
          h: 222,
          label: 'ENTERPRISE VP CABIN',
          accent: '#fb923c',
        },
      ],
      props: [
        {
          id: 'sales_board_1',
          assetKey: 'prop_whiteboard_sales',
          x: 145,
          y: 196,
          scale: 1.0,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
        {
          id: 'sales_board_2',
          assetKey: 'prop_whiteboard_sales',
          x: 280,
          y: 196,
          scale: 1.0,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
          interactiveType: 'sales_whiteboard',
          label: 'Q4 Target Whiteboard',
        },
        {
          id: 'sales_hub_desk',
          assetKey: 'desk_workstation',
          x: 520,
          y: 222,
          scale: 0.98,
          solid: true,
          hitboxInsetX: 20,
          hitboxTopRatio: 0.45,
          interactiveType: 'sales_desk',
          label: 'Sales Hub Desk',
        },
        {
          id: 'sales_call_booth',
          assetKey: 'desk_workstation',
          x: 742,
          y: 222,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 18,
          hitboxTopRatio: 0.45,
          interactiveType: 'call_booth',
          label: 'Sales Call Booth',
        },
        {
          id: 'sales_plant_1',
          assetKey: 'plant_office',
          x: 1802,
          y: 520,
          scale: 0.88,
          solid: true,
          hitboxInsetX: 12,
          hitboxTopRatio: 0.55,
        },
      ],
      exitDoors: [
        {
          id: 'door_sales_to_rec',
          targetRoom: 'reception',
          label: '↑ Reception',
          edge: 'top',
          x: 876,
          y: 158,
          w: 168,
          h: 56,
          arriveX: 925,
          arriveY: 610,
        },
        {
          id: 'door_sales_to_it',
          targetRoom: 'it',
          label: '↑ IT Floor',
          edge: 'top',
          x: 1360,
          y: 158,
          w: 160,
          h: 56,
          arriveX: 960,
          arriveY: 980,
        },
        {
          id: 'door_sales_to_fin',
          targetRoom: 'finance',
          label: '← Finance Zone',
          edge: 'left',
          x: 42,
          y: 432,
          w: 76,
          h: 112,
          arriveX: 1740,
          arriveY: 485,
        },
      ],
      roomLabels: [
        {text: 'Q4 TARGET WHITEBOARDS', x: 245, y: 182},
        {text: 'SALES HUB DESK', x: 595, y: 200},
        {text: 'REFERENCE CALL BOOTH', x: 808, y: 200},
        {text: 'OUTBOUND SALES PODS', x: 462, y: 534},
        {text: 'GROWTH & MARKETING BAY', x: 1400, y: 534},
      ],
    };
  }

  // =========================================================================
  // 6. EXECUTIVE BOARDROOM & PENTHOUSE (1376 x 768 — Cleanly Framed)
  // =========================================================================
  return {
    id: 'boardroom',
    bgKey: 'office_bg_executive',
    tierName: 'Executive Boardroom & Penthouse',
    worldWidth: 1376,
    worldHeight: 768,
    scrollable: false,
    walkBounds: {minX: 115, maxX: 1260, minY: 220, maxY: 705},
    defaultSpawn: {x: 688, y: 625},
    walkInSpots: [
      {x: 410, y: 430, facingRight: true},
      {x: 688, y: 300, facingRight: true},
      {x: 920, y: 425, facingRight: false},
    ],
    ambientSpots: [
      {x: 485, y: 310, facingRight: true},
      {x: 865, y: 310, facingRight: false},
    ],
    desks: [],
    glassCabins: [],
    props: [
      {
        id: 'board_table',
        assetKey: 'table_boardroom',
        x: 562,
        y: 348,
        scale: 1.04,
        solid: true,
        hitboxInsetX: 30,
        hitboxTopRatio: 0.42,
        interactiveType: 'boardroom_table',
        label: 'Executive Boardroom Table',
      },
      {
        id: 'board_ceo_desk',
        assetKey: 'desk_executive',
        x: 990,
        y: 472,
        scale: 1.04,
        solid: true,
        hitboxInsetX: 24,
        hitboxTopRatio: 0.45,
        label: 'CEO Office Desk',
      },
      {
        id: 'board_sofa',
        assetKey: 'prop_lounge_sofa',
        x: 182,
        y: 488,
        scale: 0.96,
        solid: true,
        hitboxInsetX: 20,
        hitboxTopRatio: 0.44,
        label: 'Penthouse Lounge',
      },
      {
        id: 'board_plant_1',
        assetKey: 'plant_office',
        x: 245,
        y: 238,
        scale: 0.94,
        solid: true,
        hitboxInsetX: 14,
        hitboxTopRatio: 0.55,
      },
      {
        id: 'board_plant_2',
        assetKey: 'plant_office',
        x: 1110,
        y: 238,
        scale: 0.94,
        solid: true,
        hitboxInsetX: 14,
        hitboxTopRatio: 0.55,
      },
    ],
    exitDoors: [
      {
        id: 'door_board_to_rec',
        targetRoom: 'reception',
        label: '↓ Lobby Elevator',
        edge: 'bottom',
        x: 604,
        y: 668,
        w: 172,
        h: 56,
        arriveX: 688,
        arriveY: 280,
      },
      {
        id: 'door_board_to_hr',
        targetRoom: 'hr',
        label: '← HR Wing',
        edge: 'left',
        x: 88,
        y: 365,
        w: 76,
        h: 112,
        arriveX: 960,
        arriveY: 285,
      },
    ],
    roomLabels: [
      {text: 'EXECUTIVE BOARDROOM', x: 688, y: 244},
      {text: 'PENTHOUSE LOUNGE', x: 262, y: 470},
      {text: 'CEO PENTHOUSE SUITE', x: 1072, y: 454},
    ],
  };
}
