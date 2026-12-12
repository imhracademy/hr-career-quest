// tslint:disable
/* eslint-disable */

/**
 * Unified 20-Character Roster (10 Male + 10 Female) & Live Anti-Duplicate
 * Active Character Registry + Recent-5 Cooldown Manager for IMHR Academy.
 */

export type CharacterGender = 'male' | 'female';
export type CharacterTier = 'staff' | 'manager' | 'exec';
export type RosterDept = 'hr' | 'it' | 'finance' | 'sales' | 'reception' | 'boardroom';

/**
 * All 20 distinct NPC visual sprite IDs:
 * - 19 unique spritesheets (9 brand-new + 10 existing/legacy, zero overlap with active player wardrobes)
 * - 1 bespoke offscreen-tinted + accessory-styled 10th female design (`npc_sales_elena`)
 */
export type NpcSpriteId =
  // 10 Male NPC Designs
  | 'npc_hr_male'
  | 'player_hr'
  | 'npc_tech_male'
  | 'npc_tech_male_alt'
  | 'npc_finance_male'
  | 'coworker_analyst'
  | 'npc_sales_male'
  | 'coworker_manager'
  | 'executive_ceo'
  | 'npc_exec_male_alt'
  // 10 Female NPC Designs
  | 'npc_hr_female'
  | 'npc_hr_female_alt'
  | 'npc_tech_female'
  | 'npc_tech_female_alt'
  | 'npc_finance_female'
  | 'npc_sales_female'
  | 'npc_casual_female'
  | 'npc_exec_female'
  | 'npc_exec_female_alt'
  | 'npc_sales_elena';

export type CharacterId =
  // 10 Male Character IDs
  | 'm_hr_omar'
  | 'm_hr_arjun'
  | 'm_tech_leo'
  | 'm_tech_dev'
  | 'm_fin_kenji'
  | 'm_fin_daniel'
  | 'm_sales_mateo'
  | 'm_mgr_marcus'
  | 'm_exec_richard'
  | 'm_exec_samuel'
  // 10 Female Character IDs
  | 'f_hr_priya'
  | 'f_hr_chloe'
  | 'f_tech_hannah'
  | 'f_tech_layla'
  | 'f_fin_amara'
  | 'f_sales_claire'
  | 'f_staff_sofia'
  | 'f_exec_victoria'
  | 'f_exec_kavita'
  | 'f_sales_elena';

export interface CharacterDesignSpec {
  id: CharacterId;
  spriteId: NpcSpriteId;
  /** Underlying image prefix when using a styled variant (defaults to spriteId) */
  baseAssetPrefix: string;
  gender: CharacterGender;
  dept: RosterDept;
  secondaryDepts: RosterDept[];
  tier: CharacterTier;
  hasWalk: boolean;
  defaultName: string;
  visualSummary: string;
  /** Optional CSS/Canvas filter for bespoke 10th female variant */
  tintFilter?: string;
  hasElenaAccent?: boolean;
}

export const SPRITES_WITH_WALK: ReadonlySet<NpcSpriteId> = new Set<NpcSpriteId>([
  'npc_hr_male',
  'player_hr',
  'npc_tech_male',
  'npc_finance_male',
  'npc_sales_male',
  'npc_hr_female',
  'npc_tech_female',
  'npc_finance_female',
  'npc_sales_female',
  'npc_casual_female',
  'npc_exec_female',
  'npc_sales_elena',
]);

export const CHARACTER_ROSTER: readonly CharacterDesignSpec[] = [
  // ======================== 10 UNIQUE MALE DESIGNS ========================
  {
    id: 'm_hr_omar',
    spriteId: 'npc_hr_male',
    baseAssetPrefix: 'npc_hr_male',
    gender: 'male',
    dept: 'hr',
    secondaryDepts: ['reception', 'sales'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Omar Farooq',
    visualSummary: 'Navy blazer, pastel-blue shirt, short beard, ID lanyard',
  },
  {
    id: 'm_hr_arjun',
    spriteId: 'player_hr',
    baseAssetPrefix: 'player_hr',
    gender: 'male',
    dept: 'hr',
    secondaryDepts: ['sales', 'finance', 'reception'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Arjun Mehta',
    visualSummary: 'Bright-teal blazer over cream shirt, gold-clipped ID lanyard',
  },
  {
    id: 'm_tech_leo',
    spriteId: 'npc_tech_male',
    baseAssetPrefix: 'npc_tech_male',
    gender: 'male',
    dept: 'it',
    secondaryDepts: ['reception'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Leo Vance',
    visualSummary: 'Crimson/navy plaid flannel, headphones, short fade',
  },
  {
    id: 'm_tech_dev',
    spriteId: 'npc_tech_male_alt',
    baseAssetPrefix: 'npc_tech_male_alt',
    gender: 'male',
    dept: 'it',
    secondaryDepts: ['reception', 'sales'],
    tier: 'staff',
    hasWalk: false,
    defaultName: 'Dev Patel',
    visualSummary: 'Curly black hair, mustard-gold crewneck sweater over denim collar',
  },
  {
    id: 'm_fin_kenji',
    spriteId: 'npc_finance_male',
    baseAssetPrefix: 'npc_finance_male',
    gender: 'male',
    dept: 'finance',
    secondaryDepts: ['hr', 'boardroom'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Kenji Sato',
    visualSummary: 'Rectangular glasses, emerald tie, slate-gray vest',
  },
  {
    id: 'm_fin_daniel',
    spriteId: 'coworker_analyst',
    baseAssetPrefix: 'coworker_analyst',
    gender: 'male',
    dept: 'finance',
    secondaryDepts: ['it', 'hr'],
    tier: 'staff',
    hasWalk: false,
    defaultName: 'Daniel Cho',
    visualSummary: 'Round glasses, coral-orange knit cardigan',
  },
  {
    id: 'm_sales_mateo',
    spriteId: 'npc_sales_male',
    baseAssetPrefix: 'npc_sales_male',
    gender: 'male',
    dept: 'sales',
    secondaryDepts: ['reception', 'hr'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Mateo Silva',
    visualSummary: 'Wavy brown hair, neat mustache, burgundy blazer + cream shirt',
  },
  {
    id: 'm_mgr_marcus',
    spriteId: 'coworker_manager',
    baseAssetPrefix: 'coworker_manager',
    gender: 'male',
    dept: 'sales',
    secondaryDepts: ['it', 'finance', 'hr'],
    tier: 'manager',
    hasWalk: false,
    defaultName: 'Marcus Brooks',
    visualSummary: 'Auburn hair, navy quilted vest over sky-blue shirt',
  },
  {
    id: 'm_exec_richard',
    spriteId: 'executive_ceo',
    baseAssetPrefix: 'executive_ceo',
    gender: 'male',
    dept: 'boardroom',
    secondaryDepts: ['finance', 'hr'],
    tier: 'exec',
    hasWalk: false,
    defaultName: 'Richard Thorne',
    visualSummary: 'Silver-streaked hair, charcoal formal suit + burgundy tie',
  },
  {
    id: 'm_exec_samuel',
    spriteId: 'npc_exec_male_alt',
    baseAssetPrefix: 'npc_exec_male_alt',
    gender: 'male',
    dept: 'boardroom',
    secondaryDepts: ['finance', 'sales', 'it'],
    tier: 'exec',
    hasWalk: false,
    defaultName: 'Samuel Ortiz',
    visualSummary: 'Salt-and-pepper goatee, gold glasses, midnight-navy 3-piece suit + amber tie',
  },

  // ======================== 10 UNIQUE FEMALE DESIGNS ========================
  {
    id: 'f_hr_priya',
    spriteId: 'npc_hr_female',
    baseAssetPrefix: 'npc_hr_female',
    gender: 'female',
    dept: 'hr',
    secondaryDepts: ['reception', 'sales'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Priya Nair',
    visualSummary: 'Low ponytail, pastel-teal blazer + cream blouse + ID lanyard',
  },
  {
    id: 'f_hr_chloe',
    spriteId: 'npc_hr_female_alt',
    baseAssetPrefix: 'npc_hr_female_alt',
    gender: 'female',
    dept: 'hr',
    secondaryDepts: ['finance', 'reception'],
    tier: 'staff',
    hasWalk: false,
    defaultName: 'Chloe Lin',
    visualSummary: 'Long straight dark hair, periwinkle-lavender blazer + teal HR lanyard',
  },
  {
    id: 'f_tech_hannah',
    spriteId: 'npc_tech_female',
    baseAssetPrefix: 'npc_tech_female',
    gender: 'female',
    dept: 'it',
    secondaryDepts: ['reception'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Hannah Park',
    visualSummary: 'Black bob + glasses, sage-green zip hoodie',
  },
  {
    id: 'f_tech_layla',
    spriteId: 'npc_tech_female_alt',
    baseAssetPrefix: 'npc_tech_female_alt',
    gender: 'female',
    dept: 'it',
    secondaryDepts: ['sales', 'reception'],
    tier: 'staff',
    hasWalk: false,
    defaultName: 'Layla Hassan',
    visualSummary: 'Curly auburn hair, cobalt-blue polo shirt + laptop',
  },
  {
    id: 'f_fin_amara',
    spriteId: 'npc_finance_female',
    baseAssetPrefix: 'npc_finance_female',
    gender: 'female',
    dept: 'finance',
    secondaryDepts: ['hr', 'boardroom'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Amara Okafor',
    visualSummary: 'Braided high bun, gold glasses, plum-purple vest + ivory blouse',
  },
  {
    id: 'f_sales_claire',
    spriteId: 'npc_sales_female',
    baseAssetPrefix: 'npc_sales_female',
    gender: 'female',
    dept: 'sales',
    secondaryDepts: ['reception', 'hr'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Claire Bennett',
    visualSummary: 'Wavy golden-blonde hair, pearl studs, coral-red blazer',
  },
  {
    id: 'f_staff_sofia',
    spriteId: 'npc_casual_female',
    baseAssetPrefix: 'npc_casual_female',
    gender: 'female',
    dept: 'reception',
    secondaryDepts: ['sales', 'hr', 'it'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Sofia Morales',
    visualSummary: 'Wavy chestnut hair, sky-blue polo + mustard cardigan',
  },
  {
    id: 'f_exec_victoria',
    spriteId: 'npc_exec_female',
    baseAssetPrefix: 'npc_exec_female',
    gender: 'female',
    dept: 'boardroom',
    secondaryDepts: ['sales', 'finance', 'hr'],
    tier: 'exec',
    hasWalk: true,
    defaultName: 'Victoria Sterling',
    visualSummary: 'Silver-streaked updo, midnight-navy pantsuit + burgundy scarf',
  },
  {
    id: 'f_exec_kavita',
    spriteId: 'npc_exec_female_alt',
    baseAssetPrefix: 'npc_exec_female_alt',
    gender: 'female',
    dept: 'boardroom',
    secondaryDepts: ['finance', 'hr', 'it'],
    tier: 'exec',
    hasWalk: false,
    defaultName: 'Kavita Sharma',
    visualSummary: 'Sleek dark bob + tortoise-shell glasses, emerald-green pantsuit',
  },
  {
    id: 'f_sales_elena',
    spriteId: 'npc_sales_elena',
    baseAssetPrefix: 'npc_casual_female',
    gender: 'female',
    dept: 'sales',
    secondaryDepts: ['reception', 'hr', 'finance'],
    tier: 'staff',
    hasWalk: true,
    defaultName: 'Elena Cruz',
    visualSummary: 'Cool-teal & berry cardigan palette with berry silk scarf & sleek glasses',
    tintFilter: 'hue-rotate(155deg) saturate(1.22) contrast(1.04)',
    hasElenaAccent: true,
  },
];

export const CHARACTER_BY_ID: Readonly<Record<CharacterId, CharacterDesignSpec>> =
  CHARACTER_ROSTER.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<CharacterId, CharacterDesignSpec>,
  );

export const CHARACTER_BY_SPRITE: Readonly<Record<NpcSpriteId, CharacterDesignSpec>> =
  CHARACTER_ROSTER.reduce(
    (acc, item) => {
      acc[item.spriteId] = item;
      return acc;
    },
    {} as Record<NpcSpriteId, CharacterDesignSpec>,
  );

export function getCharacterSpecBySprite(spriteId: NpcSpriteId): CharacterDesignSpec {
  return CHARACTER_BY_SPRITE[spriteId] ?? CHARACTER_BY_ID.m_hr_omar;
}

export function getCharacterIdForSprite(spriteId: NpcSpriteId): CharacterId {
  return getCharacterSpecBySprite(spriteId).id;
}

// =========================================================================
// STRICT GENDER-MATCHED UNIQUE NAME POOLS (NEVER CROSS-MATCH GENDER!)
// =========================================================================
export const MALE_NAME_POOL: readonly string[] = [
  'Omar Farooq',
  'Arjun Mehta',
  'Leo Vance',
  'Dev Patel',
  'Kenji Sato',
  'Daniel Cho',
  'Mateo Silva',
  'Marcus Brooks',
  'Richard Thorne',
  'Samuel Ortiz',
  'Rohan Kapoor',
  'Vikram Iyer',
  'Nathan Reed',
  'Tariq Al-Mansoor',
  'Ethan Brooks',
  'Lucas Grant',
  'Raj Verma',
  'Kabir Sharma',
  'Devon Cole',
  'Kieran Okafor',
  'Rishi Verma',
  'Caleb Osei',
  'Rafael Morales',
  'Viktor Novak',
  'Nikhil Rao',
  'Grant Holloway',
  'Blake Ross',
  'Trevor Shaw',
  'Derek Lin',
  'Owen Clark',
  'Gabriel Santos',
  'Siddharth Nair',
  'Victor Chen',
  'Darius Cole',
  'Karim Mansoor',
  'Hector Ruiz',
  'Julian Vance',
  'Diego Cruz',
];

export const FEMALE_NAME_POOL: readonly string[] = [
  'Priya Nair',
  'Chloe Lin',
  'Hannah Park',
  'Layla Hassan',
  'Amara Okafor',
  'Claire Bennett',
  'Sofia Morales',
  'Victoria Sterling',
  'Kavita Sharma',
  'Elena Cruz',
  'Ananya Rao',
  'Maya Patel',
  'Rachel Kim',
  'Nadia Chen',
  'Meera Joshi',
  'Tessa Alvarez',
  'Zara Ali',
  'Grace Liu',
  'Aria Chen',
  'Sienna Cruz',
  'Clara Hoffman',
  'Mei-Ling Zhou',
  'Aanya Deshmukh',
  'Farah Al-Mansoor',
  'Naomi Takahashi',
  'Simone Laurent',
  'Rina Kapoor',
  'Diana Gomez',
  'Kaviya Menon',
  'Tanya Kapoor',
  'Zainab Farah',
  'Samira Patel',
  'Fiona Walsh',
  'Sana Qureshi',
  'Nora Hayes',
  'Evelyn Ward',
  'Olivia Chen',
  'Riya Bose',
];

const MALE_NAME_SET = new Set(MALE_NAME_POOL.map((n) => n.toLowerCase()));
const FEMALE_NAME_SET = new Set(FEMALE_NAME_POOL.map((n) => n.toLowerCase()));

export function isNameValidForGender(name: string, gender: CharacterGender): boolean {
  const norm = name.trim().toLowerCase();
  if (gender === 'male') {
    if (FEMALE_NAME_SET.has(norm)) return false;
    return MALE_NAME_SET.has(norm);
  }
  if (MALE_NAME_SET.has(norm)) return false;
  return FEMALE_NAME_SET.has(norm);
}

// =========================================================================
// CACHED OFFSCREEN TINTED SPRITE SHEET HELPER FOR 10TH FEMALE (`f_sales_elena`)
// Uses Canvas2D filter + drawImage ONLY (zero getImageData(), 100% CORS-safe!)
// =========================================================================
const elenaTintedCanvasCache = new Map<string, HTMLCanvasElement>();

export function getElenaTintedSheet(
  cacheKey: string,
  srcImg: HTMLImageElement | null | undefined,
): HTMLCanvasElement | HTMLImageElement | null {
  if (!srcImg || !srcImg.complete || srcImg.naturalWidth === 0) return null;
  const cached = elenaTintedCanvasCache.get(cacheKey);
  if (cached) return cached;
  if (typeof document === 'undefined') return srcImg;

  try {
    // 16 frames of 256x256 -> crisp 4096x256 cached offscreen sheet (lightweight GPU memory!)
    const outW = 4096;
    const outH = 256;
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const octx = off.getContext('2d');
    if (!octx) return srcImg;
    octx.filter =
      CHARACTER_BY_ID.f_sales_elena.tintFilter ??
      'hue-rotate(155deg) saturate(1.22) contrast(1.04)';
    octx.drawImage(srcImg, 0, 0, outW, outH);
    octx.filter = 'none';
    elenaTintedCanvasCache.set(cacheKey, off);
    return off;
  } catch {
    return srcImg;
  }
}

/**
 * Draws Elena Cruz's crisp berry-plum silk scarf & dark-rimmed glasses accessory
 * accent directly in sprite-local coordinates (works identically for walking,
 * idle, flipped left/right, and seated desk renders!).
 */
export function drawElenaAccessoryOverlay(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  // Crisp berry-plum silk scarf accent around collar
  const scarfX = drawX + drawW * 0.44;
  const scarfY = drawY + drawH * 0.37;
  const scarfW = drawW * 0.16;
  const scarfH = drawH * 0.055;
  ctx.fillStyle = '#9d174d';
  ctx.strokeStyle = '#fbcfe8';
  ctx.lineWidth = Math.max(1, drawW * 0.012);
  ctx.beginPath();
  ctx.ellipse(
    scarfX + scarfW * 0.5,
    scarfY + scarfH * 0.45,
    Math.max(1, scarfW * 0.62),
    Math.max(1, scarfH * 0.55),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.stroke();

  // Flowing scarf tail accent
  ctx.beginPath();
  ctx.moveTo(scarfX + scarfW * 0.68, scarfY + scarfH * 0.6);
  ctx.lineTo(scarfX + scarfW * 0.92, scarfY + scarfH * 2.15);
  ctx.lineTo(scarfX + scarfW * 0.42, scarfY + scarfH * 1.95);
  ctx.closePath();
  ctx.fillStyle = '#be185d';
  ctx.fill();

  // Sleek dark-rimmed glasses accent on face
  const eyeY = drawY + drawH * 0.235;
  const lensR = Math.max(1.8, drawW * 0.032);
  const leftEyeX = drawX + drawW * 0.51;
  const rightEyeX = drawX + drawW * 0.59;
  ctx.strokeStyle = '#1e293b';
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.lineWidth = Math.max(1.1, drawW * 0.014);
  ctx.beginPath();
  ctx.arc(leftEyeX, eyeY, lensR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rightEyeX, eyeY, lensR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(leftEyeX + lensR, eyeY);
  ctx.lineTo(rightEyeX - lensR, eyeY);
  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// LIVE ANTI-DUPLICATE ACTIVE CHARACTER REGISTRY & RECENT-5 COOLDOWN MANAGER
// =========================================================================
export interface AllocatedCharacter {
  characterId: CharacterId;
  spriteId: NpcSpriteId;
  gender: CharacterGender;
  name: string;
  dept: RosterDept;
  tier: CharacterTier;
}

export interface AllocateCharacterOptions {
  preferredDept?: RosterDept;
  preferredTier?: CharacterTier;
  preferredGender?: CharacterGender;
  preferredCharacterId?: CharacterId;
  preferredName?: string;
  excludeIds?: Iterable<string>;
  excludeNames?: Iterable<string>;
}

const MAX_RECENT_COOLDOWN = 5;

export class CharacterRegistry {
  public readonly activeCharacterIds = new Set<CharacterId>();
  public readonly activeNames = new Set<string>();
  public readonly recentCooldownIds: CharacterId[] = [];
  private readonly slotMap = new Map<string, AllocatedCharacter>();
  private pickCursor = 0;
  private nameCursor = 0;

  reset(): void {
    this.activeCharacterIds.clear();
    this.activeNames.clear();
    this.recentCooldownIds.length = 0;
    this.slotMap.clear();
    this.pickCursor = 0;
    this.nameCursor = 0;
  }

  getSlot(slotKey: string): AllocatedCharacter | undefined {
    return this.slotMap.get(slotKey);
  }

  /**
   * Allocates a guaranteed-unique character from the 20-character roster.
   * - Never collides with `activeCharacterIds` or `excludeIds`
   * - Strongly avoids `recentCooldownIds` (most recent 5 released IDs)
   * - Strictly matches gender <-> name from MALE_NAME_POOL / FEMALE_NAME_POOL
   */
  allocateUniqueCharacter(opts: AllocateCharacterOptions = {}): AllocatedCharacter {
    const blockedIds = new Set<string>(this.activeCharacterIds);
    if (opts.excludeIds) {
      for (const id of opts.excludeIds) blockedIds.add(id);
    }

    const blockedNames = new Set<string>(
      Array.from(this.activeNames).map((n) => n.toLowerCase()),
    );
    if (opts.excludeNames) {
      for (const n of opts.excludeNames) blockedNames.add(n.trim().toLowerCase());
    }

    const cooldownSet = new Set<string>(this.recentCooldownIds);
    const available = CHARACTER_ROSTER.filter((c) => !blockedIds.has(c.id));

    const matchDept = (c: CharacterDesignSpec, dept?: RosterDept) =>
      !dept || c.dept === dept || c.secondaryDepts.includes(dept);
    const matchExactDept = (c: CharacterDesignSpec, dept?: RosterDept) =>
      !dept || c.dept === dept;
    const matchTier = (c: CharacterDesignSpec, tier?: CharacterTier) =>
      !tier ||
      c.tier === tier ||
      (tier === 'manager' && (c.tier === 'manager' || c.tier === 'exec'));
    const matchGender = (c: CharacterDesignSpec, gender?: CharacterGender) =>
      !gender || c.gender === gender;

    let picked: CharacterDesignSpec | undefined;

    // 0) Preferred specific character ID if available & not on cooldown
    if (opts.preferredCharacterId) {
      const pref = available.find(
        (c) =>
          c.id === opts.preferredCharacterId &&
          !cooldownSet.has(c.id) &&
          matchGender(c, opts.preferredGender),
      );
      if (pref) picked = pref;
    }

    const selectFromBucket = (bucket: CharacterDesignSpec[]): CharacterDesignSpec | undefined => {
      if (bucket.length === 0) return undefined;
      const idx = this.pickCursor % bucket.length;
      this.pickCursor += 1;
      return bucket[idx];
    };

    if (!picked) {
      const fresh = available.filter((c) => !cooldownSet.has(c.id));

      // Priority cascade: exact dept + tier + gender (fresh) -> dept + gender (fresh) -> ... -> widen to full 20-pool!
      const buckets: CharacterDesignSpec[][] = [
        fresh.filter(
          (c) =>
            matchExactDept(c, opts.preferredDept) &&
            matchTier(c, opts.preferredTier) &&
            matchGender(c, opts.preferredGender),
        ),
        fresh.filter(
          (c) =>
            matchExactDept(c, opts.preferredDept) &&
            matchGender(c, opts.preferredGender),
        ),
        fresh.filter(
          (c) =>
            matchDept(c, opts.preferredDept) &&
            matchTier(c, opts.preferredTier) &&
            matchGender(c, opts.preferredGender),
        ),
        fresh.filter(
          (c) =>
            matchDept(c, opts.preferredDept) &&
            matchGender(c, opts.preferredGender),
        ),
        fresh.filter(
          (c) =>
            matchTier(c, opts.preferredTier) &&
            matchGender(c, opts.preferredGender),
        ),
        fresh.filter((c) => matchGender(c, opts.preferredGender)),
        fresh,
      ];

      for (const b of buckets) {
        if (b.length > 0) {
          picked = selectFromBucket(b);
          break;
        }
      }
    }

    // Fallback into cooldown-only remaining non-active characters (oldest cooldown first)
    if (!picked && available.length > 0) {
      const byOldestCooldown = [...available].sort((a, b) => {
        const ia = this.recentCooldownIds.indexOf(a.id);
        const ib = this.recentCooldownIds.indexOf(b.id);
        return ia - ib;
      });
      picked =
        byOldestCooldown.find(
          (c) =>
            matchDept(c, opts.preferredDept) &&
            matchGender(c, opts.preferredGender),
        ) ??
        byOldestCooldown.find((c) => matchGender(c, opts.preferredGender)) ??
        byOldestCooldown[0];
    }

    // Absolute safety fallback (only if all 20 designs are simultaneously active!)
    if (!picked) {
      picked =
        CHARACTER_ROSTER[this.pickCursor++ % CHARACTER_ROSTER.length] ??
        CHARACTER_ROSTER[0];
    }

    // Strictly Gender-Matched Unique Name Selection
    const genderPool =
      picked.gender === 'male' ? MALE_NAME_POOL : FEMALE_NAME_POOL;
    let chosenName = '';

    if (
      opts.preferredName &&
      isNameValidForGender(opts.preferredName, picked.gender) &&
      !blockedNames.has(opts.preferredName.trim().toLowerCase())
    ) {
      chosenName = opts.preferredName.trim();
    } else if (!blockedNames.has(picked.defaultName.toLowerCase())) {
      chosenName = picked.defaultName;
    } else {
      for (let step = 0; step < genderPool.length; step++) {
        const candidateName =
          genderPool[(this.nameCursor + step) % genderPool.length];
        if (!blockedNames.has(candidateName.toLowerCase())) {
          chosenName = candidateName;
          this.nameCursor = (this.nameCursor + step + 1) % genderPool.length;
          break;
        }
      }
    }

    if (!chosenName) {
      // Unique fallback if every single name in pool is somehow occupied
      const base = genderPool[this.nameCursor++ % genderPool.length];
      chosenName = `${base} Jr.`;
    }

    this.activeCharacterIds.add(picked.id);
    this.activeNames.add(chosenName);

    return {
      characterId: picked.id,
      spriteId: picked.spriteId,
      gender: picked.gender,
      name: chosenName,
      dept: picked.dept,
      tier: picked.tier,
    };
  }

  /**
   * Idempotent slot-based allocation: returns existing allocation for `slotKey`
   * or allocates and tracks a brand-new unique character.
   */
  allocateForSlot(
    slotKey: string,
    opts: AllocateCharacterOptions = {},
  ): AllocatedCharacter {
    const existing = this.slotMap.get(slotKey);
    if (existing) {
      this.activeCharacterIds.add(existing.characterId);
      this.activeNames.add(existing.name);
      return existing;
    }
    const allocated = this.allocateUniqueCharacter(opts);
    this.slotMap.set(slotKey, allocated);
    return allocated;
  }

  /**
   * Locks an existing known entity (e.g., an Exit Offboarding seated employee)
   * into the active registry so no concurrent visitor duplicates their face or name.
   */
  claimExistingForSlot(
    slotKey: string,
    spriteId: NpcSpriteId,
    name: string,
  ): AllocatedCharacter {
    const existing = this.slotMap.get(slotKey);
    if (existing) return existing;
    const spec = getCharacterSpecBySprite(spriteId);
    const record: AllocatedCharacter = {
      characterId: spec.id,
      spriteId: spec.spriteId,
      gender: spec.gender,
      name,
      dept: spec.dept,
      tier: spec.tier,
    };
    this.activeCharacterIds.add(spec.id);
    this.activeNames.add(name);
    this.slotMap.set(slotKey, record);
    return record;
  }

  /**
   * Releases a character from active status and appends `characterId`
   * to the FIFO recent-5 cooldown queue so fresh faces rotate in.
   */
  releaseCharacter(characterId: CharacterId, name?: string): void {
    this.activeCharacterIds.delete(characterId);
    if (name) {
      this.activeNames.delete(name);
    }
    const existingIdx = this.recentCooldownIds.indexOf(characterId);
    if (existingIdx !== -1) {
      this.recentCooldownIds.splice(existingIdx, 1);
    }
    this.recentCooldownIds.push(characterId);
    while (this.recentCooldownIds.length > MAX_RECENT_COOLDOWN) {
      this.recentCooldownIds.shift();
    }
  }

  releaseSlot(slotKey: string): void {
    const alloc = this.slotMap.get(slotKey);
    if (!alloc) return;
    this.slotMap.delete(slotKey);
    this.releaseCharacter(alloc.characterId, alloc.name);
  }

  releaseSlotsByPrefix(prefix: string): void {
    const matchingKeys: string[] = [];
    for (const key of this.slotMap.keys()) {
      if (key.startsWith(prefix)) matchingKeys.push(key);
    }
    for (const key of matchingKeys) {
      this.releaseSlot(key);
    }
  }
}
