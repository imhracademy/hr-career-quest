import {SpriteConfig} from './utils/helper';

/**
 * Thematic visual palette & typography for HR Career Quest.
 * Mid-century modern corporate editorial style: deep slate-teal, warm cream, burnished amber, emerald KPI accents.
 */
export const THEME = {
  colors: {
    backdropDark: '#0b1e26',
    surfaceNavy: '#102a36',
    surfaceCard: '#153442',
    parchment: '#fdfaf2',
    parchmentBorder: '#e2d8c3',
    inkDark: '#12222c',
    inkMuted: '#4c6270',
    tealPrimary: '#14967f',
    tealLight: '#2cc4a8',
    amberGold: '#f2b138',
    amberDark: '#b87614',
    coralAlert: '#e25546',
    emeraldSafe: '#19a974',
    skyAccent: '#38bdf8',
    slateMuted: '#89a3b2',
  },
  fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  displayFont: "'Space Grotesk', 'Plus Jakarta Sans', system-ui, sans-serif",
  radii: {
    card: '16px',
    pill: '9999px',
    button: '12px',
  },
} as const;

/**
 * Configuration for HR Career Quest.
 */
export const CONFIG = {
  // Preserved template key
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },

  // GAME
  title: {
    value: 'HR Career Quest',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // SYSTEM
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // THEME
  backgroundColor: {
    value: '#0b1e26',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#14967f',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // AUDIO
  defaultMusicVolume: {
    value: 0.22,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // RULES & GAMEPLAY
  totalLevels: {
    value: 10,
    type: 'number',
    label: 'Total Career Levels',
    group: 'Rules',
  },
  tasksPerLevel: {
    value: 10,
    type: 'number',
    label: 'Standard Tasks Per Level',
    group: 'Rules',
  },
  fastTrackTasksPerLevel: {
    value: 4,
    type: 'number',
    label: 'Fast-Track Tasks Per Level',
    group: 'Rules',
  },
  tasksPerWave: {
    value: 5,
    type: 'number',
    label: 'Tasks Per Wave',
    group: 'Rules',
  },
  deptWorldWidth: {
    value: 1920,
    type: 'number',
    label: 'Department Floor World Width',
    group: 'GAME',
  },
  deptWorldHeight: {
    value: 1160,
    type: 'number',
    label: 'Department Floor World Height',
    group: 'GAME',
  },
  cameraZoomCloseup: {
    value: 1.0,
    type: 'number',
    label: 'Camera Zoom Close-up',
    group: 'CONTROLS',
  },
  cameraZoomOverview: {
    value: 0.75,
    type: 'number',
    label: 'Camera Zoom Overview',
    group: 'CONTROLS',
  },
  startingKpi: {
    value: 70,
    type: 'number',
    label: 'Starting KPI (%)',
    group: 'Rules',
  },
  promotionKpiThreshold: {
    value: 60,
    type: 'number',
    label: 'Promotion KPI Threshold (%)',
    group: 'Rules',
  },
  kpiDangerThreshold: {
    value: 30,
    type: 'number',
    label: 'KPI Danger Threshold (%)',
    group: 'Rules',
  },
  examPassCount: {
    value: 2,
    type: 'number',
    label: 'Exam Pass Correct Count',
    group: 'Rules',
  },
  playerSpeed: {
    value: 300,
    type: 'number',
    label: 'Walk Speed (px/s)',
    group: 'Rules',
  },
  interactionRadius: {
    value: 120,
    type: 'number',
    label: 'Interact Radius (px)',
    group: 'Rules',
  },
  taskBasePoints: {
    value: 150,
    type: 'number',
    label: 'Task Completion Points',
    group: 'Rules',
  },
  examQuestionPoints: {
    value: 100,
    type: 'number',
    label: 'Exam Question Points',
    group: 'Rules',
  },
  promotionBonusPoints: {
    value: 300,
    type: 'number',
    label: 'Promotion Bonus Points',
    group: 'Rules',
  },
  zeroRemediationBonus: {
    value: 500,
    type: 'number',
    label: 'Zero-Remediation Bonus',
    group: 'Rules',
  },
  assistKpiCushion: {
    value: 4,
    type: 'number',
    label: 'Assist KPI Cushion',
    group: 'Rules',
  },
  assistRadiusMultiplier: {
    value: 1.25,
    type: 'number',
    label: 'Assist Interact Multiplier',
    group: 'Rules',
  },
  footstepIntervalSec: {
    value: 0.34,
    type: 'number',
    label: 'Footstep SFX Interval',
    group: 'Rules',
  },
  coffeeHappinessBoost: {
    value: 5,
    type: 'number',
    label: 'Coffee Happiness Boost (%)',
    group: 'Rules',
  },
  npcPatrolSpeedMin: {
    value: 46,
    type: 'number',
    label: 'NPC Patrol Min Speed (px/s)',
    group: 'Rules',
  },
  npcPatrolSpeedMax: {
    value: 64,
    type: 'number',
    label: 'NPC Patrol Max Speed (px/s)',
    group: 'Rules',
  },

  // CONTROLS (Touch & Movement Shaping)
  touchDeadZone: {
    value: 0.14,
    type: 'number',
    label: 'Touch Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.45,
    type: 'number',
    label: 'Touch Stick Expo',
    group: 'CONTROLS',
  },
  moveAccelRate: {
    value: 16,
    type: 'number',
    label: 'Move Acceleration Rate',
    group: 'CONTROLS',
  },
  moveDecelRate: {
    value: 20,
    type: 'number',
    label: 'Move Deceleration Rate',
    group: 'CONTROLS',
  },
  stickRadiusPx: {
    value: 58,
    type: 'number',
    label: 'Floating Stick Radius',
    group: 'CONTROLS',
  },
  touchTapAssistRadius: {
    value: 96,
    type: 'number',
    label: 'Touch Tap Marker Radius',
    group: 'CONTROLS',
  },

  // ASSETS (Derived strictly from read_assets_metadata resolutions)
  // office_bg_junior / manager / executive: 1376 x 768
  assetOfficeBgAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Office Background Aspect Ratio',
    group: 'ASSETS',
  },
  assetOfficeBgWidth: {
    value: 1376,
    type: 'number',
    label: 'Office Background Width',
    group: 'ASSETS',
  },
  assetOfficeBgHeight: {
    value: 768,
    type: 'number',
    label: 'Office Background Height',
    group: 'ASSETS',
  },

  // Character spritesheets: 512 x 512 per frame (16 frames, 8 fps)
  assetCharacterAspectRatio: {
    value: 1,
    type: 'number',
    label: 'Character Frame Aspect Ratio',
    group: 'ASSETS',
  },
  assetPlayerWidth: {
    value: 124,
    type: 'number',
    label: 'Player Draw Width',
    group: 'ASSETS',
  },
  assetPlayerHeight: {
    value: 124,
    type: 'number',
    label: 'Player Draw Height',
    group: 'ASSETS',
  },
  assetNpcWidth: {
    value: 122,
    type: 'number',
    label: 'NPC Draw Width',
    group: 'ASSETS',
  },
  assetNpcHeight: {
    value: 122,
    type: 'number',
    label: 'NPC Draw Height',
    group: 'ASSETS',
  },
  spriteFrameWidth: {
    value: 512,
    type: 'number',
    label: 'Sprite Source Frame Width',
    group: 'ASSETS',
  },
  spriteFrameHeight: {
    value: 512,
    type: 'number',
    label: 'Sprite Source Frame Height',
    group: 'ASSETS',
  },
  spriteTotalFrames: {
    value: 16,
    type: 'number',
    label: 'Sprite Total Frames',
    group: 'ASSETS',
  },
  spriteIdleFps: {
    value: 8,
    type: 'number',
    label: 'Sprite Idle FPS',
    group: 'ASSETS',
  },
  spriteWalkFps: {
    value: 12,
    type: 'number',
    label: 'Sprite Walk FPS',
    group: 'ASSETS',
  },

  // desk_workstation: 621 x 557 -> aspect 1.1149
  assetDeskWorkstationAspectRatio: {
    value: 621 / 557,
    type: 'number',
    label: 'Workstation Desk Aspect Ratio',
    group: 'ASSETS',
  },
  assetDeskWorkstationWidth: {
    value: Math.round(136 * (621 / 557)),
    type: 'number',
    label: 'Workstation Desk Width',
    group: 'ASSETS',
  },
  assetDeskWorkstationHeight: {
    value: 136,
    type: 'number',
    label: 'Workstation Desk Height',
    group: 'ASSETS',
  },

  // desk_executive: 774 x 789 -> aspect 0.98099
  assetDeskExecutiveAspectRatio: {
    value: 774 / 789,
    type: 'number',
    label: 'Executive Desk Aspect Ratio',
    group: 'ASSETS',
  },
  assetDeskExecutiveWidth: {
    value: Math.round(166 * (774 / 789)),
    type: 'number',
    label: 'Executive Desk Width',
    group: 'ASSETS',
  },
  assetDeskExecutiveHeight: {
    value: 166,
    type: 'number',
    label: 'Executive Desk Height',
    group: 'ASSETS',
  },

  // table_boardroom: 835 x 704 -> aspect 1.18608
  assetTableBoardroomAspectRatio: {
    value: 835 / 704,
    type: 'number',
    label: 'Boardroom Table Aspect Ratio',
    group: 'ASSETS',
  },
  assetTableBoardroomWidth: {
    value: Math.round(196 * (835 / 704)),
    type: 'number',
    label: 'Boardroom Table Width',
    group: 'ASSETS',
  },
  assetTableBoardroomHeight: {
    value: 196,
    type: 'number',
    label: 'Boardroom Table Height',
    group: 'ASSETS',
  },

  // bookshelf_cabinet: 768 x 682 -> aspect 1.1261
  assetBookshelfAspectRatio: {
    value: 768 / 682,
    type: 'number',
    label: 'Bookshelf Cabinet Aspect Ratio',
    group: 'ASSETS',
  },
  assetBookshelfWidth: {
    value: Math.round(108 * (768 / 682)),
    type: 'number',
    label: 'Bookshelf Cabinet Width',
    group: 'ASSETS',
  },
  assetBookshelfHeight: {
    value: 108,
    type: 'number',
    label: 'Bookshelf Cabinet Height',
    group: 'ASSETS',
  },

  // plant_office: 444 x 713 -> aspect 0.62272
  assetPlantAspectRatio: {
    value: 444 / 713,
    type: 'number',
    label: 'Office Plant Aspect Ratio',
    group: 'ASSETS',
  },
  assetPlantWidth: {
    value: Math.round(84 * (444 / 713)),
    type: 'number',
    label: 'Office Plant Width',
    group: 'ASSETS',
  },
  assetPlantHeight: {
    value: 84,
    type: 'number',
    label: 'Office Plant Height',
    group: 'ASSETS',
  },

  // marker_exclamation: 474 x 554 -> aspect 0.8556
  assetMarkerAspectRatio: {
    value: 474 / 554,
    type: 'number',
    label: 'Task Marker Aspect Ratio',
    group: 'ASSETS',
  },
  assetMarkerWidth: {
    value: Math.round(52 * (474 / 554)),
    type: 'number',
    label: 'Task Marker Width',
    group: 'ASSETS',
  },
  assetMarkerHeight: {
    value: 52,
    type: 'number',
    label: 'Task Marker Height',
    group: 'ASSETS',
  },

  // coffee_machine: 550 x 676 -> aspect 0.81361
  assetCoffeeMachineAspectRatio: {
    value: 550 / 676,
    type: 'number',
    label: 'Coffee Machine Aspect Ratio',
    group: 'ASSETS',
  },
  assetCoffeeMachineWidth: {
    value: Math.round(98 * (550 / 676)),
    type: 'number',
    label: 'Coffee Machine Width',
    group: 'ASSETS',
  },
  assetCoffeeMachineHeight: {
    value: 98,
    type: 'number',
    label: 'Coffee Machine Height',
    group: 'ASSETS',
  },

  // badge_trophy_chro: 722 x 832 -> aspect 0.86779
  assetTrophyAspectRatio: {
    value: 722 / 832,
    type: 'number',
    label: 'CHRO Trophy Aspect Ratio',
    group: 'ASSETS',
  },
  assetTrophyWidth: {
    value: Math.round(120 * (722 / 832)),
    type: 'number',
    label: 'CHRO Trophy Width',
    group: 'ASSETS',
  },
  assetTrophyHeight: {
    value: 120,
    type: 'number',
    label: 'CHRO Trophy Height',
    group: 'ASSETS',
  },

  // item_laptop: 711 x 672 -> aspect 1.05804
  assetLaptopAspectRatio: {
    value: 711 / 672,
    type: 'number',
    label: 'Laptop Item Aspect Ratio',
    group: 'ASSETS',
  },
  assetLaptopWidth: {
    value: Math.round(52 * (711 / 672)),
    type: 'number',
    label: 'Laptop Desk Draw Width',
    group: 'ASSETS',
  },
  assetLaptopHeight: {
    value: 52,
    type: 'number',
    label: 'Laptop Desk Draw Height',
    group: 'ASSETS',
  },

  // item_welcome_kit: 716 x 681 -> aspect 1.0514
  assetWelcomeKitAspectRatio: {
    value: 716 / 681,
    type: 'number',
    label: 'Welcome Kit Aspect Ratio',
    group: 'ASSETS',
  },
  assetWelcomeKitWidth: {
    value: Math.round(50 * (716 / 681)),
    type: 'number',
    label: 'Welcome Kit Desk Draw Width',
    group: 'ASSETS',
  },
  assetWelcomeKitHeight: {
    value: 50,
    type: 'number',
    label: 'Welcome Kit Desk Draw Height',
    group: 'ASSETS',
  },

  // prop_server_rack: 397 x 722 -> aspect 0.54986
  assetServerRackAspectRatio: {
    value: 397 / 722,
    type: 'number',
    label: 'Server Rack Aspect Ratio',
    group: 'ASSETS',
  },
  assetServerRackWidth: {
    value: Math.round(132 * (397 / 722)),
    type: 'number',
    label: 'Server Rack Draw Width',
    group: 'ASSETS',
  },
  assetServerRackHeight: {
    value: 132,
    type: 'number',
    label: 'Server Rack Draw Height',
    group: 'ASSETS',
  },

  // prop_whiteboard_sales: 469 x 832 -> aspect 0.5637
  assetWhiteboardSalesAspectRatio: {
    value: 469 / 832,
    type: 'number',
    label: 'Sales Whiteboard Aspect Ratio',
    group: 'ASSETS',
  },
  assetWhiteboardSalesWidth: {
    value: Math.round(126 * (469 / 832)),
    type: 'number',
    label: 'Sales Whiteboard Draw Width',
    group: 'ASSETS',
  },
  assetWhiteboardSalesHeight: {
    value: 126,
    type: 'number',
    label: 'Sales Whiteboard Draw Height',
    group: 'ASSETS',
  },

  // prop_lounge_sofa: 790 x 599 -> aspect 1.31886
  assetLoungeSofaAspectRatio: {
    value: 790 / 599,
    type: 'number',
    label: 'Lounge Sofa Aspect Ratio',
    group: 'ASSETS',
  },
  assetLoungeSofaWidth: {
    value: Math.round(124 * (790 / 599)),
    type: 'number',
    label: 'Lounge Sofa Draw Width',
    group: 'ASSETS',
  },
  assetLoungeSofaHeight: {
    value: 124,
    type: 'number',
    label: 'Lounge Sofa Draw Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/**
 * Type helper for reading values in game code
 */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/**
 * Optional presets
 */
export const PRESETS = {};

export const STORAGE_KEYS = {
  bestScore: 'hr_career_quest_best_score_v1',
  highestRank: 'hr_career_quest_highest_rank_v1',
} as const;
