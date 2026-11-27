import { EnvironmentBiome, FactionId, WarzoneAreaDef } from '../types/game';

export const BIOME_LABELS: Record<EnvironmentBiome, string> = {
  [EnvironmentBiome.URBAN_WARFARE]: 'Urban Warfare',
  [EnvironmentBiome.DESERT_COMBAT]: 'Desert Combat',
  [EnvironmentBiome.DENSE_FOREST]: 'Dense Forest',
  [EnvironmentBiome.ARCTIC_MILITARY]: 'Arctic Military Zone',
  [EnvironmentBiome.INDUSTRIAL_RUINS]: 'Industrial Ruins',
  [EnvironmentBiome.UNDERGROUND_BUNKER]: 'Underground Bunkers',
  [EnvironmentBiome.COASTAL_OPERATIONS]: 'Coastal Operations',
  [EnvironmentBiome.MOUNTAIN_WARFARE]: 'Mountain Warfare',
  [EnvironmentBiome.NUCLEAR_EXCLUSION]: 'Nuclear Exclusion Zone',
  [EnvironmentBiome.ABANDONED_MEGACITY]: 'Abandoned Megacity',
};

const BIOME_ROTATION: EnvironmentBiome[] = [
  EnvironmentBiome.URBAN_WARFARE,
  EnvironmentBiome.DESERT_COMBAT,
  EnvironmentBiome.DENSE_FOREST,
  EnvironmentBiome.ARCTIC_MILITARY,
  EnvironmentBiome.INDUSTRIAL_RUINS,
  EnvironmentBiome.UNDERGROUND_BUNKER,
  EnvironmentBiome.COASTAL_OPERATIONS,
  EnvironmentBiome.MOUNTAIN_WARFARE,
  EnvironmentBiome.NUCLEAR_EXCLUSION,
  EnvironmentBiome.ABANDONED_MEGACITY,
];

const HANDCRAFTED_AREAS: WarzoneAreaDef[] = [
  {
    id: 1,
    name: 'Abandoned Outskirts',
    subtitle: 'Sector 01 · Perimeter Entry',
    isHandcrafted: true,
    biome: EnvironmentBiome.URBAN_WARFARE,
    faction: FactionId.RED_CELL,
    weather: 'overcast',
    timeOfDay: 'dawn',
    recommendedLevel: 1,
    enemyCount: 7,
    crateCount: 3,
    isMilestoneBoss: false,
    briefing:
      'Red Cell insurgents have seized the outer highway checkpoint and bombed-out suburbs. Breach the perimeter, neutralize hostile patrols, and recover tactical supply crates before extracting.',
    objectives: ['Eliminate Red Cell insurgents', 'Secure military supply crates', 'Reach extraction point'],
    seed: 101,
  },
  {
    id: 2,
    name: 'Destroyed Metropolitan District',
    subtitle: 'Sector 02 · Financial Plaza Ruins',
    isHandcrafted: true,
    biome: EnvironmentBiome.ABANDONED_MEGACITY,
    faction: FactionId.BLACK_VULTURE,
    weather: 'rain',
    timeOfDay: 'day',
    recommendedLevel: 2,
    enemyCount: 9,
    crateCount: 3,
    isMilestoneBoss: false,
    briefing:
      'Black Vulture mercenaries are scavenging NATO comms relays inside the collapsed downtown corridor. Expect elevated sniper overwatch and coordinated flanking.',
    objectives: ['Clear Black Vulture merc squad', 'Recover supply intel crates', 'Extract via armored helipad'],
    seed: 202,
  },
  {
    id: 3,
    name: 'Underground Military Bunker',
    subtitle: 'Sector 03 · Sub-Level Vault B4',
    isHandcrafted: true,
    biome: EnvironmentBiome.UNDERGROUND_BUNKER,
    faction: FactionId.IRON_REIGN,
    weather: 'clear',
    timeOfDay: 'night',
    recommendedLevel: 4,
    enemyCount: 10,
    crateCount: 4,
    isMilestoneBoss: false,
    briefing:
      'Subterranean command tunnels lit by emergency red strobes and searchlights. Iron Reign heavy infantry hold the reinforced concrete choke points.',
    objectives: ['Neutralize Iron Reign garrison', 'Loot armory supply crates', 'Reach surface elevator shaft'],
    seed: 303,
  },
  {
    id: 4,
    name: 'Desert Checkpoint',
    subtitle: 'Sector 04 · Arid Highway Bravo',
    isHandcrafted: true,
    biome: EnvironmentBiome.DESERT_COMBAT,
    faction: FactionId.RED_CELL,
    weather: 'clear',
    timeOfDay: 'day',
    recommendedLevel: 5,
    enemyCount: 10,
    crateCount: 3,
    isMilestoneBoss: false,
    briefing:
      'Scorching desert outpost guarding fuel tankers and destroyed armored transports. Use concrete Jersey barriers to advance under long-range rifle fire.',
    objectives: ['Destroy checkpoint defenders', 'Secure desert supply caches', 'Move to extraction ridge'],
    seed: 404,
  },
  {
    id: 5,
    name: 'Abandoned Research Facility',
    subtitle: 'Sector 05 · Bio-Defense Complex',
    isHandcrafted: true,
    biome: EnvironmentBiome.NUCLEAR_EXCLUSION,
    faction: FactionId.GHOST_DIVISION,
    weather: 'thunderstorm',
    timeOfDay: 'dusk',
    recommendedLevel: 6,
    enemyCount: 11,
    crateCount: 4,
    isMilestoneBoss: false,
    briefing:
      'Ghost Division special operations teams have locked down the hazardous industrial compound during a severe thunderstorm. Watch for flanking units in low visibility.',
    objectives: ['Eliminate Ghost Division operatives', 'Recover classified crates', 'Extract through west gate'],
    seed: 505,
  },
  {
    id: 6,
    name: 'Enemy Military Fortress',
    subtitle: 'Sector 06 · Bastion Citadel',
    isHandcrafted: true,
    biome: EnvironmentBiome.INDUSTRIAL_RUINS,
    faction: FactionId.IRON_REIGN,
    weather: 'overcast',
    timeOfDay: 'dusk',
    recommendedLevel: 8,
    enemyCount: 12,
    crateCount: 4,
    isMilestoneBoss: false,
    briefing:
      'Fortified logistics citadel surrounded by sandbag bunkers, watchtowers, and armored wreckages. Heavy resistance expected on all approaches.',
    objectives: ['Breach fortress defenses', 'Capture supply crates', 'Secure inner courtyard extraction'],
    seed: 606,
  },
  {
    id: 7,
    name: 'Mountain Recon Base',
    subtitle: 'Sector 07 · Alpine Ridge Station',
    isHandcrafted: true,
    biome: EnvironmentBiome.MOUNTAIN_WARFARE,
    faction: FactionId.GHOST_DIVISION,
    weather: 'snow',
    timeOfDay: 'dawn',
    recommendedLevel: 9,
    enemyCount: 11,
    crateCount: 4,
    isMilestoneBoss: false,
    briefing:
      'High-altitude radar outpost shrouded in freezing alpine fog. Ghost Division marksmen occupy elevated boulders and fortified steel watchtowers.',
    objectives: ['Neutralize ridge marksmen', 'Recover cold-weather crates', 'Reach mountain LZ'],
    seed: 707,
  },
  {
    id: 8,
    name: 'Coastal Warzone',
    subtitle: 'Sector 08 · Naval Dockyard Sector',
    isHandcrafted: true,
    biome: EnvironmentBiome.COASTAL_OPERATIONS,
    faction: FactionId.BLACK_VULTURE,
    weather: 'rain',
    timeOfDay: 'night',
    recommendedLevel: 10,
    enemyCount: 12,
    crateCount: 4,
    isMilestoneBoss: false,
    briefing:
      'Nighttime amphibious dockyard littered with military shipping containers, sweeping searchlights, and burning coastal patrol craft.',
    objectives: ['Clear dockyard mercs', 'Secure naval supply crates', 'Extract at pier beacon'],
    seed: 808,
  },
];

const MILESTONE_BOSSES: Record<number, { name: string; title: string; faction: FactionId }> = {
  10: { name: 'COL. KANE', title: 'Black Vulture Forward Commander', faction: FactionId.BLACK_VULTURE },
  20: { name: 'MAJ. VOLKOV', title: 'Iron Reign Armored Warden', faction: FactionId.IRON_REIGN },
  30: { name: 'COMMANDER ZAHIR', title: 'Red Cell Demolition Chief', faction: FactionId.RED_CELL },
  40: { name: 'SPECTRE-01', title: 'Ghost Division Recon Leader', faction: FactionId.GHOST_DIVISION },
  50: { name: 'BRIG. MARCUS THORNE', title: 'Rogue Command Taskforce Lead', faction: FactionId.ROGUE_COMMAND },
  60: { name: 'WARDEN KRAUSS', title: 'Iron Reign Heavy Siege Master', faction: FactionId.IRON_REIGN },
  70: { name: 'VIPER ACTUAL', title: 'Black Vulture Strike Director', faction: FactionId.BLACK_VULTURE },
  80: { name: 'PHANTOM SIX', title: 'Ghost Division Black-Ops Chief', faction: FactionId.GHOST_DIVISION },
  90: { name: 'COL. REYES', title: 'Rogue Command Vanguard Commander', faction: FactionId.ROGUE_COMMAND },
};

const SECTOR_PREFIXES = [
  'Forward',
  'Broken',
  'Contested',
  'Shadow',
  'Scorched',
  'Iron',
  'Silent',
  'Vanguard',
  'Redline',
  'Blackout',
];

const SECTOR_SUFFIXES = [
  'Corridor',
  'Stronghold',
  'Staging Ground',
  'Supply Line',
  'Depot',
  'Perimeter',
  'Crossroads',
  'Relay',
  'Killzone',
  'Sector',
];

const WEATHER_BY_BIOME: Record<EnvironmentBiome, WarzoneAreaDef['weather'][]> = {
  [EnvironmentBiome.URBAN_WARFARE]: ['overcast', 'rain', 'clear'],
  [EnvironmentBiome.DESERT_COMBAT]: ['clear', 'overcast'],
  [EnvironmentBiome.DENSE_FOREST]: ['rain', 'overcast', 'thunderstorm'],
  [EnvironmentBiome.ARCTIC_MILITARY]: ['snow', 'overcast'],
  [EnvironmentBiome.INDUSTRIAL_RUINS]: ['overcast', 'ash', 'rain'],
  [EnvironmentBiome.UNDERGROUND_BUNKER]: ['clear'],
  [EnvironmentBiome.COASTAL_OPERATIONS]: ['rain', 'thunderstorm', 'overcast'],
  [EnvironmentBiome.MOUNTAIN_WARFARE]: ['snow', 'clear', 'overcast'],
  [EnvironmentBiome.NUCLEAR_EXCLUSION]: ['ash', 'thunderstorm', 'overcast'],
  [EnvironmentBiome.ABANDONED_MEGACITY]: ['rain', 'overcast', 'ash'],
};

const TIMES_OF_DAY: WarzoneAreaDef['timeOfDay'][] = ['dawn', 'day', 'dusk', 'night'];
const FACTION_ROTATION: FactionId[] = [
  FactionId.BLACK_VULTURE,
  FactionId.IRON_REIGN,
  FactionId.RED_CELL,
  FactionId.GHOST_DIVISION,
  FactionId.ROGUE_COMMAND,
];

function buildArea(id: number): WarzoneAreaDef {
  if (id <= 8) {
    return HANDCRAFTED_AREAS[id - 1];
  }

  if (id === 99) {
    return {
      id: 99,
      name: 'LAST STAND',
      subtitle: 'Sector 99 · Rogue Command Forward HQ',
      isHandcrafted: true,
      biome: EnvironmentBiome.INDUSTRIAL_RUINS,
      faction: FactionId.ROGUE_COMMAND,
      weather: 'thunderstorm',
      timeOfDay: 'night',
      recommendedLevel: 95,
      enemyCount: 16,
      crateCount: 5,
      isMilestoneBoss: true,
      bossName: 'DEPUTY GEN. STRYKER',
      bossTitle: 'HQ Defense Directorate',
      bossPhases: 2,
      briefing:
        'Enemy headquarters outer fortress. Multiple overlapping defensive bunkers, elite Rogue Command squads, and searchlight towers block entry to the command bunker.',
      objectives: [
        'Infiltrate HQ defensive perimeter',
        'Defeat HQ Defense Directorate',
        'Unlock ZERO HOUR final approach',
      ],
      seed: 9999,
    };
  }

  if (id === 100) {
    return {
      id: 100,
      name: 'ZERO HOUR',
      subtitle: 'Sector 100 · Enemy High Command Citadel',
      isHandcrafted: true,
      biome: EnvironmentBiome.ABANDONED_MEGACITY,
      faction: FactionId.ROGUE_COMMAND,
      weather: 'thunderstorm',
      timeOfDay: 'night',
      recommendedLevel: 100,
      enemyCount: 18,
      crateCount: 6,
      isMilestoneBoss: true,
      bossName: 'GEN. VANCE — IRON SOVEREIGN',
      bossTitle: 'Supreme Rogue High Commander',
      bossPhases: 3,
      briefing:
        'The final military installation at the heart of the collapsed conflict zone. Neutralize High Command forces and defeat General Vance across three escalating tactical phases to end the war.',
      objectives: [
        'Break High Command guard',
        'Defeat General Vance (3 Tactical Phases)',
        'Secure final victory transmission',
      ],
      seed: 10000,
    };
  }

  const idx = id - 9;
  const biome = BIOME_ROTATION[idx % BIOME_ROTATION.length];
  const milestone = MILESTONE_BOSSES[id];
  const faction = milestone ? milestone.faction : FACTION_ROTATION[(id + Math.floor(id / 10)) % FACTION_ROTATION.length];
  const weathers = WEATHER_BY_BIOME[biome];
  const weather = weathers[id % weathers.length];
  const timeOfDay = biome === EnvironmentBiome.UNDERGROUND_BUNKER ? 'night' : TIMES_OF_DAY[id % TIMES_OF_DAY.length];
  const prefix = SECTOR_PREFIXES[(id * 3) % SECTOR_PREFIXES.length];
  const suffix = SECTOR_SUFFIXES[(id * 7) % SECTOR_SUFFIXES.length];

  return {
    id,
    name: milestone ? `${BIOME_LABELS[biome]} Citadel` : `${prefix} ${BIOME_LABELS[biome].split(' ')[0]} ${suffix}`,
    subtitle: `Sector ${String(id).padStart(2, '0')} · ${BIOME_LABELS[biome]}`,
    isHandcrafted: false,
    biome,
    faction,
    weather,
    timeOfDay,
    recommendedLevel: Math.min(99, id),
    enemyCount: Math.min(16, 7 + Math.floor(id / 11)),
    crateCount: 3 + (id % 2),
    isMilestoneBoss: Boolean(milestone),
    bossName: milestone?.name,
    bossTitle: milestone?.title,
    bossPhases: milestone ? (id >= 60 ? 2 : 1) : undefined,
    briefing: milestone
      ? `HIGH-VALUE TARGET DETECTED: ${milestone.name} (${milestone.title}) has fortified this ${BIOME_LABELS[biome]} sector. Eliminate escorts and neutralize the commander.`
      : `Hostile ${faction.replace('_', ' ').toUpperCase()} units hold this ${BIOME_LABELS[biome]} zone. Neutralize enemy squads, secure military supply crates, and extract.`,
    objectives: milestone
      ? [`Clear ${BIOME_LABELS[biome]} defenders`, `Eliminate Commander ${milestone.name}`, 'Reach extraction point']
      : ['Eliminate hostile forces', 'Secure military supply crates', 'Reach extraction point'],
    seed: id * 7919 + 42,
  };
}

export const WARZONE_AREAS: WarzoneAreaDef[] = Array.from({ length: 100 }, (_, i) => buildArea(i + 1));

export function getWarzoneArea(id: number): WarzoneAreaDef {
  return WARZONE_AREAS[Math.max(0, Math.min(99, id - 1))];
}
