import { OPERATOR_CLASSES } from '../data/classes';
import { ATTACHMENTS, WEAPON_TEMPLATES } from '../data/weapons';
import {
  CampaignSaveState,
  CompanionType,
  LootRarity,
  OperatorClassId,
  WeaponInstance,
} from '../types/game';

const STORAGE_KEY = 'blackzone_exe_save_v1';

export function xpForNextLevel(level: number): number {
  if (level >= 100) return 999999;
  return Math.round(140 + level * 48 + Math.pow(level, 1.35) * 8);
}

export function createStarterInventory(classId: OperatorClassId): {
  inventory: WeaponInstance[];
  equipped: [string, string, string];
} {
  const cls = OPERATOR_CLASSES[classId];
  const primaryId = cls.primaryWeaponIds[0] ?? 'm4a1';
  const secondaryId = cls.primaryWeaponIds[1] ?? 'mp7_smg';
  const sidearmId = cls.sidearmId;

  const w1: WeaponInstance = {
    uid: `starter_1_${classId}`,
    templateId: primaryId,
    rarity: LootRarity.UNCOMMON,
    upgradeLevel: 1,
    attachments: { optic: 'optic_reddot' },
  };
  const w2: WeaponInstance = {
    uid: `starter_2_${classId}`,
    templateId: secondaryId,
    rarity: LootRarity.COMMON,
    upgradeLevel: 1,
    attachments: {},
  };
  const w3: WeaponInstance = {
    uid: `starter_3_${classId}`,
    templateId: sidearmId,
    rarity: LootRarity.COMMON,
    upgradeLevel: 1,
    attachments: {},
  };

  return {
    inventory: [w1, w2, w3],
    equipped: [w1.uid, w2.uid, w3.uid],
  };
}

export function createDefaultSave(classId: OperatorClassId = OperatorClassId.ASSAULT): CampaignSaveState {
  const { inventory, equipped } = createStarterInventory(classId);
  return {
    version: 1,
    hasStarted: false,
    operatorClass: classId,
    level: 1,
    xp: 0,
    currentArea: 1,
    highestUnlockedArea: 1,
    completedAreas: [],
    equippedWeaponUids: equipped,
    activeSlotIndex: 0,
    weaponInventory: inventory,
    unlockedAttachments: ['optic_reddot', 'barrel_suppressor', 'mag_extended', 'grip_angled'],
    armorPlates: 4,
    medkits: 3,
    materials: {
      weaponParts: 18,
      ballisticAlloys: 8,
      tacticalElectronics: 5,
      militaryCredits: 350,
    },
    companion: null,
    eliteOperatorUnlocked: false,
    commanderProtocolUnlocked: false,
    stats: {
      kills: 0,
      headshots: 0,
      missionsCleared: 0,
      bossesDefeated: 0,
      cratesOpened: 0,
      shotsFired: 0,
    },
    settings: {
      masterVolume: 0.7,
      sfxVolume: 0.85,
      musicVolume: 0.45,
      radioVolume: 0.75,
      mouseSensitivity: 1.0,
      adsSensitivity: 0.75,
      invertY: false,
      weatherEffects: true,
      dayNightSpeed: 1.0,
    },
  };
}

export function loadCampaignSave(): CampaignSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<CampaignSaveState>;
    const fallback = createDefaultSave(parsed.operatorClass ?? OperatorClassId.ASSAULT);
    return {
      ...fallback,
      ...parsed,
      materials: { ...fallback.materials, ...(parsed.materials ?? {}) },
      stats: { ...fallback.stats, ...(parsed.stats ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveCampaignState(state: CampaignSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function applyXpAndLevelUps(
  save: CampaignSaveState,
  xpDelta: number
): { updated: CampaignSaveState; leveledUpTo: number | null } {
  let level = save.level;
  let xp = save.xp + xpDelta;
  let leveledUpTo: number | null = null;

  while (level < 100 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUpTo = level;
  }

  if (level >= 100) {
    level = 100;
    xp = 0;
  }

  const updated: CampaignSaveState = {
    ...save,
    level,
    xp,
    eliteOperatorUnlocked: save.eliteOperatorUnlocked || level >= 90,
    commanderProtocolUnlocked: save.commanderProtocolUnlocked || level >= 100,
    companion: save.companion ?? (level >= 50 ? CompanionType.COMBAT_DRONE : null),
  };

  return { updated, leveledUpTo };
}

export function switchOperatorClass(save: CampaignSaveState, newClass: OperatorClassId): CampaignSaveState {
  const cls = OPERATOR_CLASSES[newClass];
  const existingPrimary = save.weaponInventory.find((w) => cls.primaryWeaponIds.includes(w.templateId));
  let updatedInv = [...save.weaponInventory];
  let primaryUid = existingPrimary?.uid;

  if (!primaryUid) {
    const newWep: WeaponInstance = {
      uid: `class_${newClass}_${Date.now()}`,
      templateId: cls.primaryWeaponIds[0],
      rarity: LootRarity.UNCOMMON,
      upgradeLevel: 1,
      attachments: { optic: 'optic_reddot' },
    };
    updatedInv = [newWep, ...updatedInv];
    primaryUid = newWep.uid;
  }

  return {
    ...save,
    operatorClass: newClass,
    weaponInventory: updatedInv,
    equippedWeaponUids: [primaryUid, save.equippedWeaponUids[1], save.equippedWeaponUids[2]],
  };
}

export function craftWeaponInArmory(
  save: CampaignSaveState,
  templateId: string,
  rarity: LootRarity
): { save: CampaignSaveState; crafted?: WeaponInstance; error?: string } {
  if (!WEAPON_TEMPLATES[templateId]) return { save, error: 'Unknown blueprint' };
  const costMap: Record<LootRarity, { parts: number; alloys: number; elec: number; credits: number }> = {
    [LootRarity.COMMON]: { parts: 6, alloys: 0, elec: 0, credits: 100 },
    [LootRarity.UNCOMMON]: { parts: 12, alloys: 3, elec: 1, credits: 220 },
    [LootRarity.RARE]: { parts: 20, alloys: 8, elec: 4, credits: 420 },
    [LootRarity.EPIC]: { parts: 32, alloys: 15, elec: 9, credits: 750 },
    [LootRarity.LEGENDARY]: { parts: 48, alloys: 24, elec: 16, credits: 1300 },
  };
  const cost = costMap[rarity];
  if (
    save.materials.weaponParts < cost.parts ||
    save.materials.ballisticAlloys < cost.alloys ||
    save.materials.tacticalElectronics < cost.elec ||
    save.materials.militaryCredits < cost.credits
  ) {
    return { save, error: 'Insufficient upgrade materials or credits' };
  }

  const crafted: WeaponInstance = {
    uid: `craft_${templateId}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    templateId,
    rarity,
    upgradeLevel: 1,
    attachments: {},
  };

  return {
    crafted,
    save: {
      ...save,
      weaponInventory: [crafted, ...save.weaponInventory],
      materials: {
        weaponParts: save.materials.weaponParts - cost.parts,
        ballisticAlloys: save.materials.ballisticAlloys - cost.alloys,
        tacticalElectronics: save.materials.tacticalElectronics - cost.elec,
        militaryCredits: save.materials.militaryCredits - cost.credits,
      },
    },
  };
}

export function upgradeWeaponInArmory(
  save: CampaignSaveState,
  weaponUid: string
): { save: CampaignSaveState; error?: string } {
  const target = save.weaponInventory.find((w) => w.uid === weaponUid);
  if (!target) return { save, error: 'Weapon not found' };
  if (target.upgradeLevel >= 10) return { save, error: 'Maximum weapon tier reached' };

  const partsCost = 5 + target.upgradeLevel * 3;
  const alloyCost = Math.floor(target.upgradeLevel * 1.5);
  const creditCost = 90 + target.upgradeLevel * 75;

  if (
    save.materials.weaponParts < partsCost ||
    save.materials.ballisticAlloys < alloyCost ||
    save.materials.militaryCredits < creditCost
  ) {
    return { save, error: 'Insufficient upgrade materials' };
  }

  return {
    save: {
      ...save,
      weaponInventory: save.weaponInventory.map((w) =>
        w.uid === weaponUid ? { ...w, upgradeLevel: w.upgradeLevel + 1 } : w
      ),
      materials: {
        ...save.materials,
        weaponParts: save.materials.weaponParts - partsCost,
        ballisticAlloys: save.materials.ballisticAlloys - alloyCost,
        militaryCredits: save.materials.militaryCredits - creditCost,
      },
    },
  };
}

export function unlockAttachmentInArmory(
  save: CampaignSaveState,
  attachmentId: string
): { save: CampaignSaveState; error?: string } {
  const att = ATTACHMENTS[attachmentId];
  if (!att) return { save, error: 'Unknown attachment' };
  if (save.unlockedAttachments.includes(attachmentId)) return { save };
  const cost = 160;
  const elec = 3;
  if (save.materials.militaryCredits < cost || save.materials.tacticalElectronics < elec) {
    return { save, error: 'Need 160 Credits and 3 Tactical Electronics' };
  }
  return {
    save: {
      ...save,
      unlockedAttachments: [...save.unlockedAttachments, attachmentId],
      materials: {
        ...save.materials,
        militaryCredits: save.materials.militaryCredits - cost,
        tacticalElectronics: save.materials.tacticalElectronics - elec,
      },
    },
  };
}
