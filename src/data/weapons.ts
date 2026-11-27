import {
  Attachment,
  FireMode,
  LootRarity,
  WeaponCategory,
  WeaponInstance,
  WeaponStats,
  WeaponTemplate,
} from '../types/game';

export const RARITY_CONFIG: Record<
  LootRarity,
  { label: string; color: string; damageMult: number; statBonus: number; value: number }
> = {
  [LootRarity.COMMON]: {
    label: 'Common',
    color: '#9CA3AF',
    damageMult: 1.0,
    statBonus: 0,
    value: 50,
  },
  [LootRarity.UNCOMMON]: {
    label: 'Uncommon',
    color: '#5E8C61',
    damageMult: 1.12,
    statBonus: 0.06,
    value: 110,
  },
  [LootRarity.RARE]: {
    label: 'Rare',
    color: '#3B82F6',
    damageMult: 1.25,
    statBonus: 0.12,
    value: 220,
  },
  [LootRarity.EPIC]: {
    label: 'Epic',
    color: '#E06D1B',
    damageMult: 1.42,
    statBonus: 0.2,
    value: 400,
  },
  [LootRarity.LEGENDARY]: {
    label: 'Legendary',
    color: '#EAB308',
    damageMult: 1.65,
    statBonus: 0.3,
    value: 750,
  },
};

export const WEAPON_TEMPLATES: Record<string, WeaponTemplate> = {
  m4a1: {
    id: 'm4a1',
    name: 'M4A1 Carbine',
    category: WeaponCategory.ASSAULT_RIFLE,
    description: 'Modular 5.56mm NATO service carbine balancing controllable recoil, high rate of fire, and versatility.',
    fireModes: [FireMode.AUTO, FireMode.BURST, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.35,
    adsZoom: 16,
    modelStyle: 'carbine',
    baseStats: {
      damage: 28,
      fireRate: 740,
      magCapacity: 30,
      reloadTime: 1.9,
      recoil: 28,
      bulletVelocity: 240,
      effectiveRange: 85,
      accuracy: 84,
      weaponSway: 18,
      critMultiplier: 1.75,
    },
  },
  ak12: {
    id: 'ak12',
    name: 'AK-12 Tactical',
    category: WeaponCategory.ASSAULT_RIFLE,
    description: 'Modernized Kalashnikov platform chambered for high stopping power and rugged battlefield reliability.',
    fireModes: [FireMode.AUTO, FireMode.BURST, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.45,
    adsZoom: 15,
    modelStyle: 'ak',
    baseStats: {
      damage: 34,
      fireRate: 630,
      magCapacity: 30,
      reloadTime: 2.2,
      recoil: 38,
      bulletVelocity: 230,
      effectiveRange: 90,
      accuracy: 79,
      weaponSway: 22,
      critMultiplier: 1.8,
    },
  },
  scar_l: {
    id: 'scar_l',
    name: 'SCAR-L Mk16',
    category: WeaponCategory.ASSAULT_RIFLE,
    description: 'Special operations assault rifle offering precision long-range stability and armor penetration.',
    fireModes: [FireMode.AUTO, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.42,
    adsZoom: 18,
    modelStyle: 'scar',
    baseStats: {
      damage: 32,
      fireRate: 600,
      magCapacity: 30,
      reloadTime: 2.0,
      recoil: 24,
      bulletVelocity: 255,
      effectiveRange: 105,
      accuracy: 89,
      weaponSway: 14,
      critMultiplier: 1.85,
    },
  },
  mk18_compact: {
    id: 'mk18_compact',
    name: 'Mk18 Compact AR',
    category: WeaponCategory.ASSAULT_RIFLE,
    description: 'Short-barreled CQB carbine tailored for combat medics requiring swift target acquisition.',
    fireModes: [FireMode.AUTO, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.3,
    adsZoom: 14,
    modelStyle: 'carbine',
    baseStats: {
      damage: 26,
      fireRate: 780,
      magCapacity: 30,
      reloadTime: 1.7,
      recoil: 25,
      bulletVelocity: 220,
      effectiveRange: 72,
      accuracy: 83,
      weaponSway: 15,
      critMultiplier: 1.7,
    },
  },
  mk18_suppressed: {
    id: 'mk18_suppressed',
    name: 'Mk18 Integrally Suppressed',
    category: WeaponCategory.ASSAULT_RIFLE,
    description: 'Whisper-quiet special reconnaissance rifle designed to eliminate sentries without alerting nearby squads.',
    fireModes: [FireMode.AUTO, FireMode.BURST, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.38,
    adsZoom: 17,
    modelStyle: 'carbine',
    baseStats: {
      damage: 29,
      fireRate: 710,
      magCapacity: 30,
      reloadTime: 1.8,
      recoil: 21,
      bulletVelocity: 235,
      effectiveRange: 88,
      accuracy: 88,
      weaponSway: 14,
      critMultiplier: 1.9,
    },
  },
  mp7_smg: {
    id: 'mp7_smg',
    name: 'MP7A2 Tactical SMG',
    category: WeaponCategory.SMG,
    description: 'Personal defense submachine gun firing high-velocity 4.6mm armor-piercing rounds at blistering RPM.',
    fireModes: [FireMode.AUTO, FireMode.BURST],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.32,
    adsZoom: 12,
    modelStyle: 'smg',
    baseStats: {
      damage: 20,
      fireRate: 920,
      magCapacity: 40,
      reloadTime: 1.5,
      recoil: 22,
      bulletVelocity: 205,
      effectiveRange: 52,
      accuracy: 78,
      weaponSway: 12,
      critMultiplier: 1.65,
    },
  },
  vector_smg: {
    id: 'vector_smg',
    name: 'KRISS Vector Compact',
    category: WeaponCategory.SMG,
    description: 'Delayed-blowback submachine gun delivering ultra-tight recoil control in close-quarters sweeps.',
    fireModes: [FireMode.AUTO, FireMode.BURST, FireMode.SINGLE],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.22,
    adsZoom: 12,
    modelStyle: 'smg',
    baseStats: {
      damage: 19,
      fireRate: 1050,
      magCapacity: 33,
      reloadTime: 1.45,
      recoil: 16,
      bulletVelocity: 195,
      effectiveRange: 45,
      accuracy: 80,
      weaponSway: 10,
      critMultiplier: 1.6,
    },
  },
  m24: {
    id: 'm24',
    name: 'M24 SWS',
    category: WeaponCategory.SNIPER_RIFLE,
    description: 'Bolt-action 7.62mm sniper system delivering lethal accuracy across extended engagements.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    penetration: 0.72,
    adsZoom: 32,
    modelStyle: 'sniper',
    baseStats: {
      damage: 105,
      fireRate: 48,
      magCapacity: 5,
      reloadTime: 2.7,
      recoil: 64,
      bulletVelocity: 360,
      effectiveRange: 190,
      accuracy: 97,
      weaponSway: 30,
      critMultiplier: 2.5,
    },
  },
  awm: {
    id: 'awm',
    name: 'AWM .338 Lapua',
    category: WeaponCategory.SNIPER_RIFLE,
    description: 'Arctic Warfare Magnum sniper rifle capable of punching straight through heavy tactical plate.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    penetration: 0.85,
    adsZoom: 36,
    modelStyle: 'sniper',
    baseStats: {
      damage: 138,
      fireRate: 40,
      magCapacity: 5,
      reloadTime: 3.0,
      recoil: 76,
      bulletVelocity: 395,
      effectiveRange: 230,
      accuracy: 98,
      weaponSway: 34,
      critMultiplier: 2.75,
    },
  },
  svd: {
    id: 'svd',
    name: 'SVD Dragunov',
    category: WeaponCategory.SNIPER_RIFLE,
    description: 'Semi-automatic precision rifle offering rapid follow-up shots for dynamic battlefield overwatch.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    penetration: 0.65,
    adsZoom: 28,
    modelStyle: 'sniper',
    baseStats: {
      damage: 78,
      fireRate: 150,
      magCapacity: 10,
      reloadTime: 2.3,
      recoil: 50,
      bulletVelocity: 330,
      effectiveRange: 165,
      accuracy: 93,
      weaponSway: 24,
      critMultiplier: 2.25,
    },
  },
  barrett_m82: {
    id: 'barrett_m82',
    name: 'M82A1 .50 Anti-Materiel',
    category: WeaponCategory.SNIPER_RIFLE,
    description: 'Heavy .50 BMG anti-materiel rifle capable of penetrating concrete cover and staggering armored bosses.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    penetration: 1.0,
    adsZoom: 38,
    modelStyle: 'barrett',
    baseStats: {
      damage: 185,
      fireRate: 62,
      magCapacity: 10,
      reloadTime: 3.4,
      recoil: 92,
      bulletVelocity: 420,
      effectiveRange: 260,
      accuracy: 96,
      weaponSway: 42,
      critMultiplier: 2.8,
    },
  },
  mk14_dmr: {
    id: 'mk14_dmr',
    name: 'Mk14 EBR Marksman',
    category: WeaponCategory.DMR,
    description: 'Enhanced Battle Rifle bridging assault mobility with 7.62mm designated marksman stopping power.',
    fireModes: [FireMode.SINGLE, FireMode.AUTO],
    defaultFireMode: FireMode.SINGLE,
    penetration: 0.58,
    adsZoom: 24,
    modelStyle: 'scar',
    baseStats: {
      damage: 58,
      fireRate: 260,
      magCapacity: 20,
      reloadTime: 2.2,
      recoil: 42,
      bulletVelocity: 300,
      effectiveRange: 145,
      accuracy: 92,
      weaponSway: 19,
      critMultiplier: 2.1,
    },
  },
  m1014_shotgun: {
    id: 'm1014_shotgun',
    name: 'M1014 Combat Shotgun',
    category: WeaponCategory.SHOTGUN,
    description: 'Gas-operated semi-auto 12-gauge combat shotgun firing an 8-pellet buckshot spread.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    pellets: 8,
    penetration: 0.15,
    adsZoom: 10,
    modelStyle: 'shotgun',
    baseStats: {
      damage: 18, // per pellet (144 total point-blank)
      fireRate: 180,
      magCapacity: 8,
      reloadTime: 2.4,
      recoil: 68,
      bulletVelocity: 175,
      effectiveRange: 28,
      accuracy: 54,
      weaponSway: 16,
      critMultiplier: 1.5,
    },
  },
  m240b_lmg: {
    id: 'm240b_lmg',
    name: 'M240B Heavy Machine Gun',
    category: WeaponCategory.LMG,
    description: 'Belt-fed 7.62mm general-purpose machine gun laying down devastating sustained suppression.',
    fireModes: [FireMode.AUTO],
    defaultFireMode: FireMode.AUTO,
    penetration: 0.55,
    adsZoom: 15,
    modelStyle: 'lmg',
    baseStats: {
      damage: 36,
      fireRate: 620,
      magCapacity: 100,
      reloadTime: 3.6,
      recoil: 44,
      bulletVelocity: 265,
      effectiveRange: 110,
      accuracy: 76,
      weaponSway: 28,
      critMultiplier: 1.75,
    },
  },
  mk32_gl: {
    id: 'mk32_gl',
    name: 'Mk32 MGL Launcher',
    category: WeaponCategory.GRENADE_LAUNCHER,
    description: 'Six-shot revolving 40mm grenade launcher built to clear fortified enemy bunkers and armored squads.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    explosiveRadius: 6.5,
    penetration: 0.9,
    adsZoom: 12,
    modelStyle: 'launcher',
    baseStats: {
      damage: 145,
      fireRate: 95,
      magCapacity: 6,
      reloadTime: 3.2,
      recoil: 58,
      bulletVelocity: 62,
      effectiveRange: 75,
      accuracy: 85,
      weaponSway: 24,
      critMultiplier: 1.25,
    },
  },
  m9a3: {
    id: 'm9a3',
    name: 'M9A3 Tactical Sidearm',
    category: WeaponCategory.PISTOL,
    description: 'Reliable 9mm military service pistol with crisp trigger reset and fast emergency draw.',
    fireModes: [FireMode.SINGLE],
    defaultFireMode: FireMode.SINGLE,
    penetration: 0.2,
    adsZoom: 10,
    modelStyle: 'pistol',
    baseStats: {
      damage: 25,
      fireRate: 420,
      magCapacity: 17,
      reloadTime: 1.25,
      recoil: 18,
      bulletVelocity: 190,
      effectiveRange: 45,
      accuracy: 86,
      weaponSway: 10,
      critMultiplier: 1.85,
    },
  },
};

export const ATTACHMENTS: Record<string, Attachment> = {
  optic_reddot: {
    id: 'optic_reddot',
    name: 'EOTech Holo Sight',
    slot: 'optic',
    rarity: LootRarity.COMMON,
    description: '1x holographic reticle boosting target acquisition speed and accuracy.',
    statMods: { accuracyBonus: 5, adsZoomBonus: 4, swayMult: 0.9 },
  },
  optic_acog: {
    id: 'optic_acog',
    name: 'ACOG 4x Tactical Optic',
    slot: 'optic',
    rarity: LootRarity.RARE,
    description: '4x illuminated prism scope extending effective engagement distance.',
    statMods: { accuracyBonus: 8, rangeMult: 1.18, adsZoomBonus: 10, swayMult: 0.85 },
  },
  optic_thermal: {
    id: 'optic_thermal',
    name: 'FLIR Ballistic Scope',
    slot: 'optic',
    rarity: LootRarity.EPIC,
    description: 'Advanced ballistic rangefinder optic drastically reducing weapon sway.',
    statMods: { accuracyBonus: 10, rangeMult: 1.25, adsZoomBonus: 14, swayMult: 0.65, damageMult: 1.06 },
  },
  barrel_suppressor: {
    id: 'barrel_suppressor',
    name: 'Titanium Suppressor',
    slot: 'barrel',
    rarity: LootRarity.UNCOMMON,
    description: 'Reduces acoustic signature and tames muzzle rise.',
    statMods: { suppressed: true, recoilMult: 0.85, accuracyBonus: 4 },
  },
  barrel_heavy: {
    id: 'barrel_heavy',
    name: 'Match-Grade Heavy Barrel',
    slot: 'barrel',
    rarity: LootRarity.RARE,
    description: 'Increases muzzle velocity, effective range, and ballistic impact.',
    statMods: { damageMult: 1.12, rangeMult: 1.2, recoilMult: 0.92 },
  },
  mag_extended: {
    id: 'mag_extended',
    name: 'Extended Polymer Mag',
    slot: 'magazine',
    rarity: LootRarity.UNCOMMON,
    description: 'Increases magazine capacity by 35% with slight reload trade-off.',
    statMods: { magBonus: 0.35, reloadMult: 1.08 },
  },
  mag_fast: {
    id: 'mag_fast',
    name: 'Speed-Pull Magwell',
    slot: 'magazine',
    rarity: LootRarity.RARE,
    description: 'Flared magazine pull tab cutting reload downtime by 25%.',
    statMods: { reloadMult: 0.75 },
  },
  grip_angled: {
    id: 'grip_angled',
    name: 'Angled Tactical Foregrip',
    slot: 'underbarrel',
    rarity: LootRarity.UNCOMMON,
    description: 'Improves ergonomic recoil recovery and stabilizes aiming sway.',
    statMods: { recoilMult: 0.82, swayMult: 0.82 },
  },
  grip_bipod: {
    id: 'grip_bipod',
    name: 'Reinforced Combat Bipod',
    slot: 'underbarrel',
    rarity: LootRarity.EPIC,
    description: 'Heavy stabilization platform delivering precision accuracy and recoil control.',
    statMods: { recoilMult: 0.72, swayMult: 0.68, accuracyBonus: 7 },
  },
};

export function computeWeaponStats(instance: WeaponInstance, operatorLevel = 1): WeaponStats {
  const tpl = WEAPON_TEMPLATES[instance.templateId] ?? WEAPON_TEMPLATES.m4a1;
  const rarityInfo = RARITY_CONFIG[instance.rarity];
  const upgradeMult = 1 + (instance.upgradeLevel - 1) * 0.08;
  const levelBonus = 1 + Math.min(99, operatorLevel - 1) * 0.012;

  let damage = tpl.baseStats.damage * rarityInfo.damageMult * upgradeMult * levelBonus;
  let fireRate = tpl.baseStats.fireRate * (1 + rarityInfo.statBonus * 0.4);
  let magCapacity = tpl.baseStats.magCapacity;
  let reloadTime = tpl.baseStats.reloadTime * (1 - rarityInfo.statBonus * 0.35);
  let recoil = tpl.baseStats.recoil * (1 - rarityInfo.statBonus * 0.3);
  const bulletVelocity = tpl.baseStats.bulletVelocity * (1 + rarityInfo.statBonus * 0.25);
  let effectiveRange = tpl.baseStats.effectiveRange * (1 + rarityInfo.statBonus * 0.3);
  let accuracy = Math.min(99, tpl.baseStats.accuracy + rarityInfo.statBonus * 18);
  let weaponSway = tpl.baseStats.weaponSway * (1 - rarityInfo.statBonus * 0.25);
  const critMultiplier = tpl.baseStats.critMultiplier + (instance.upgradeLevel - 1) * 0.04;

  Object.values(instance.attachments).forEach((attId) => {
    if (!attId) return;
    const att = ATTACHMENTS[attId];
    if (!att) return;
    const m = att.statMods;
    if (m.damageMult) damage *= m.damageMult;
    if (m.fireRateMult) fireRate *= m.fireRateMult;
    if (m.magBonus) magCapacity = Math.round(magCapacity * (1 + m.magBonus));
    if (m.reloadMult) reloadTime *= m.reloadMult;
    if (m.recoilMult) recoil *= m.recoilMult;
    if (m.rangeMult) effectiveRange *= m.rangeMult;
    if (m.accuracyBonus) accuracy = Math.min(99.5, accuracy + m.accuracyBonus);
    if (m.swayMult) weaponSway *= m.swayMult;
  });

  return {
    damage: Math.round(damage),
    fireRate: Math.round(fireRate),
    magCapacity: Math.max(1, magCapacity),
    reloadTime: Number(Math.max(0.6, reloadTime).toFixed(2)),
    recoil: Math.round(Math.max(4, recoil)),
    bulletVelocity: Math.round(bulletVelocity),
    effectiveRange: Math.round(effectiveRange),
    accuracy: Number(accuracy.toFixed(1)),
    weaponSway: Number(Math.max(2, weaponSway).toFixed(1)),
    critMultiplier: Number(critMultiplier.toFixed(2)),
  };
}

export function isWeaponSuppressed(instance: WeaponInstance): boolean {
  if (instance.templateId === 'mk18_suppressed') return true;
  return instance.attachments.barrel === 'barrel_suppressor';
}

export function getEffectiveAdsZoom(instance: WeaponInstance): number {
  const tpl = WEAPON_TEMPLATES[instance.templateId] ?? WEAPON_TEMPLATES.m4a1;
  let zoom = tpl.adsZoom;
  if (instance.attachments.optic) {
    const opt = ATTACHMENTS[instance.attachments.optic];
    if (opt?.statMods.adsZoomBonus) zoom += opt.statMods.adsZoomBonus;
  }
  return Math.min(48, zoom);
}

export function rollLootRarity(areaId: number): LootRarity {
  const roll = Math.random() + areaId * 0.004;
  if (roll > 1.08) return LootRarity.LEGENDARY;
  if (roll > 0.88) return LootRarity.EPIC;
  if (roll > 0.65) return LootRarity.RARE;
  if (roll > 0.35) return LootRarity.UNCOMMON;
  return LootRarity.COMMON;
}
