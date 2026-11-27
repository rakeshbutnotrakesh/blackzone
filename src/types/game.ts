export enum OperatorClassId {
  ASSAULT = 'assault',
  SNIPER = 'sniper',
  ENGINEER = 'engineer',
  MEDIC = 'medic',
  RECON = 'recon',
}

export enum WeaponCategory {
  ASSAULT_RIFLE = 'assault_rifle',
  SMG = 'smg',
  SNIPER_RIFLE = 'sniper_rifle',
  DMR = 'dmr',
  SHOTGUN = 'shotgun',
  LMG = 'lmg',
  PISTOL = 'pistol',
  GRENADE_LAUNCHER = 'grenade_launcher',
}

export enum FireMode {
  SINGLE = 'single',
  BURST = 'burst',
  AUTO = 'auto',
}

export enum LootRarity {
  COMMON = 'common',
  UNCOMMON = 'uncommon',
  RARE = 'rare',
  EPIC = 'epic',
  LEGENDARY = 'legendary',
}

export enum FactionId {
  BLACK_VULTURE = 'black_vulture',
  IRON_REIGN = 'iron_reign',
  RED_CELL = 'red_cell',
  GHOST_DIVISION = 'ghost_division',
  ROGUE_COMMAND = 'rogue_command',
}

export enum EnvironmentBiome {
  URBAN_WARFARE = 'urban_warfare',
  DESERT_COMBAT = 'desert_combat',
  DENSE_FOREST = 'dense_forest',
  ARCTIC_MILITARY = 'arctic_military',
  INDUSTRIAL_RUINS = 'industrial_ruins',
  UNDERGROUND_BUNKER = 'underground_bunker',
  COASTAL_OPERATIONS = 'coastal_operations',
  MOUNTAIN_WARFARE = 'mountain_warfare',
  NUCLEAR_EXCLUSION = 'nuclear_exclusion',
  ABANDONED_MEGACITY = 'abandoned_megacity',
}

export enum CompanionType {
  RECON_DOG = 'recon_dog',
  COMBAT_DRONE = 'combat_drone',
  SUPPORT_ROBOT = 'support_robot',
}

export enum EnemyAlertState {
  CLEAR = 'CLEAR',
  CAUTION = 'CAUTION',
  COMBAT = 'COMBAT',
  BOSS_ENGAGED = 'BOSS ENGAGED',
}

export type AttachmentSlot = 'optic' | 'barrel' | 'magazine' | 'underbarrel';

export interface Attachment {
  id: string;
  name: string;
  slot: AttachmentSlot;
  rarity: LootRarity;
  description: string;
  statMods: {
    damageMult?: number;
    fireRateMult?: number;
    magBonus?: number;
    reloadMult?: number;
    recoilMult?: number;
    rangeMult?: number;
    accuracyBonus?: number;
    swayMult?: number;
    adsZoomBonus?: number;
    suppressed?: boolean;
  };
}

export interface WeaponStats {
  damage: number;
  fireRate: number; // rounds per minute
  magCapacity: number;
  reloadTime: number; // seconds
  recoil: number; // 0..100
  bulletVelocity: number; // m/s
  effectiveRange: number; // meters
  accuracy: number; // 0..100
  weaponSway: number; // 0..100
  critMultiplier: number; // e.g. 1.75x
}

export interface WeaponTemplate {
  id: string;
  name: string;
  category: WeaponCategory;
  description: string;
  fireModes: FireMode[];
  defaultFireMode: FireMode;
  pellets?: number;
  explosiveRadius?: number;
  penetration: number; // 0..1 armor/cover penetration factor
  adsZoom: number; // FOV reduction
  baseStats: WeaponStats;
  modelStyle: 'carbine' | 'ak' | 'scar' | 'smg' | 'sniper' | 'barrett' | 'lmg' | 'shotgun' | 'launcher' | 'pistol';
}

export interface WeaponInstance {
  uid: string;
  templateId: string;
  rarity: LootRarity;
  upgradeLevel: number; // 1..10
  attachments: Partial<Record<AttachmentSlot, string>>;
}

export interface AbilityDef {
  id: string;
  keyBind: 'G' | 'Q' | 'C' | 'R' | 'V';
  name: string;
  description: string;
  cooldown: number; // seconds
  duration: number; // seconds
}

export interface OperatorClassDef {
  id: OperatorClassId;
  name: string;
  role: string;
  summary: string;
  baseHp: number;
  baseArmor: number;
  baseStamina: number;
  moveSpeed: number;
  primaryWeaponIds: string[];
  sidearmId: string;
  abilities: AbilityDef[];
  passives: string[];
  accentColor: string;
}

export interface FactionDef {
  id: FactionId;
  name: string;
  doctrine: string;
  primaryColor: string;
  secondaryColor: string;
  aggression: number;
  coverDiscipline: number;
  flankTendency: number;
}

export interface WarzoneAreaDef {
  id: number; // 1..100
  name: string;
  subtitle: string;
  isHandcrafted: boolean;
  biome: EnvironmentBiome;
  faction: FactionId;
  weather: 'clear' | 'overcast' | 'rain' | 'thunderstorm' | 'snow' | 'ash';
  timeOfDay: 'dawn' | 'day' | 'dusk' | 'night';
  recommendedLevel: number;
  enemyCount: number;
  crateCount: number;
  isMilestoneBoss: boolean;
  bossName?: string;
  bossTitle?: string;
  bossPhases?: number;
  briefing: string;
  objectives: string[];
  seed: number;
}

export interface UpgradeMaterials {
  weaponParts: number;
  ballisticAlloys: number;
  tacticalElectronics: number;
  militaryCredits: number;
}

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  radioVolume: number; // 0..1
  mouseSensitivity: number; // 0.2..2.5
  adsSensitivity: number; // 0.2..2.0
  invertY: boolean;
  weatherEffects: boolean;
  dayNightSpeed: number; // 0..2
}

export interface CampaignSaveState {
  version: number;
  hasStarted: boolean;
  operatorClass: OperatorClassId;
  level: number;
  xp: number;
  currentArea: number;
  highestUnlockedArea: number;
  completedAreas: number[];
  equippedWeaponUids: [string, string, string]; // Primary, Secondary, Sidearm
  activeSlotIndex: 0 | 1 | 2;
  weaponInventory: WeaponInstance[];
  unlockedAttachments: string[];
  armorPlates: number;
  medkits: number;
  materials: UpgradeMaterials;
  companion: CompanionType | null;
  eliteOperatorUnlocked: boolean; // Level 90
  commanderProtocolUnlocked: boolean; // Level 100
  stats: {
    kills: number;
    headshots: number;
    missionsCleared: number;
    bossesDefeated: number;
    cratesOpened: number;
    shotsFired: number;
  };
  settings: GameSettings;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  level: number;
  xp: number;
  xpToNext: number;
  areaId: number;
  areaName: string;
  biomeLabel: string;
  factionName: string;
  timeLabel: string;
  weatherLabel: string;
  alertState: EnemyAlertState;
  objectiveText: string;
  secondaryObjectives: { text: string; done: boolean }[];
  enemiesRemaining: number;
  enemiesTotal: number;
  cratesOpened: number;
  cratesTotal: number;
  extractionReady: boolean;
  interactionPrompt: string | null;
  weaponName: string;
  weaponRarity: LootRarity;
  weaponCategory: WeaponCategory;
  fireMode: FireMode;
  magAmmo: number;
  magCapacity: number;
  reserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  crosshairSpread: number;
  hitMarker: 'none' | 'body' | 'crit' | 'kill';
  damageFlash: number;
  damageIndicators: { angleRad: number; intensity: number }[];
  abilities: {
    id: string;
    keyBind: string;
    name: string;
    cooldownRemaining: number;
    cooldownTotal: number;
    activeRemaining: number;
  }[];
  armorPlates: number;
  medkits: number;
  companionStatus: string | null;
  boss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
    totalPhases: number;
  } | null;
  radioMessage: string | null;
  minimap: {
    playerX: number;
    playerZ: number;
    playerYaw: number;
    enemies: { x: number; z: number; alert: boolean; isBoss: boolean }[];
    crates: { x: number; z: number; opened: boolean }[];
    allies: { x: number; z: number; kind: string }[];
    extract: { x: number; z: number; active: boolean } | null;
    coverBoxes: { x: number; z: number; w: number; d: number }[];
  };
  pointerLocked: boolean;
  missionOutcome: 'playing' | 'victory' | 'kia';
  missionSummary?: {
    xpEarned: number;
    creditsEarned: number;
    lootGained: string[];
    leveledUpTo?: number;
  };
}
