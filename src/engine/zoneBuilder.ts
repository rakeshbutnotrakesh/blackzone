import * as THREE from 'three';
import { RARITY_CONFIG, rollLootRarity } from '../data/weapons';
import { EnvironmentBiome, LootRarity, WarzoneAreaDef } from '../types/game';
import {
  buildArmoredVehicle,
  buildBuildingRuins,
  buildJerseyBarrier,
  buildSandbagBunker,
  buildShippingContainer,
  buildSupplyCrate,
  buildTreeGroup,
  buildWatchtower,
} from './proceduralModels';
import { getTerrainTexture } from './proceduralTextures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  penetrable: boolean;
  materialKind: 'concrete' | 'metal';
}

export interface CrateEntity {
  id: string;
  position: THREE.Vector3;
  rarity: LootRarity;
  opened: boolean;
  group: THREE.Group;
  beacon: THREE.Mesh;
  lid: THREE.Mesh;
}

export interface BuiltWarzone {
  root: THREE.Group;
  colliders: ColliderBox[];
  crates: CrateEntity[];
  enemySpawns: THREE.Vector3[];
  bossSpawn: THREE.Vector3;
  extractPos: THREE.Vector3;
  fireLights: THREE.PointLight[];
  smokeAnchors: THREE.Vector3[];
  watchtowerHeads: { head: THREE.Group; baseYaw: number; phase: number }[];
  biomeSkyColor: THREE.Color;
  fogDensity: number;
  arenaRadius: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getBiomeAtmosphere(biome: EnvironmentBiome, timeOfDay: WarzoneAreaDef['timeOfDay']): {
  sky: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
} {
  const isNight = timeOfDay === 'night';
  const isDawn = timeOfDay === 'dawn';
  const isDusk = timeOfDay === 'dusk';

  if (biome === EnvironmentBiome.UNDERGROUND_BUNKER) {
    return {
      sky: 0x101316,
      fogDensity: 0.018,
      sunColor: 0xd98a52,
      sunIntensity: 0.9,
      hemiSky: 0x3b444b,
      hemiGround: 0x181a1c,
    };
  }
  if (biome === EnvironmentBiome.NUCLEAR_EXCLUSION) {
    return {
      sky: isNight ? 0x181c17 : 0x454a36,
      fogDensity: 0.015,
      sunColor: isNight ? 0x6f846b : 0xc6bd7d,
      sunIntensity: isNight ? 0.85 : 1.75,
      hemiSky: 0x6f7658,
      hemiGround: 0x26291f,
    };
  }
  if (biome === EnvironmentBiome.ARCTIC_MILITARY || biome === EnvironmentBiome.MOUNTAIN_WARFARE) {
    return {
      sky: isNight ? 0x16202b : isDawn ? 0x6d7f91 : 0x8ea1b2,
      fogDensity: 0.011,
      sunColor: isNight ? 0x8ab4e0 : 0xfff5e4,
      sunIntensity: isNight ? 0.95 : 2.1,
      hemiSky: 0xa6bfd6,
      hemiGround: 0x4b555c,
    };
  }
  if (biome === EnvironmentBiome.DESERT_COMBAT) {
    return {
      sky: isNight ? 0x1a1d24 : isDusk ? 0x9b6e49 : 0xb59c76,
      fogDensity: 0.0095,
      sunColor: isNight ? 0x7e95b5 : 0xffe0ad,
      sunIntensity: isNight ? 0.85 : 2.4,
      hemiSky: 0xc2aa82,
      hemiGround: 0x574832,
    };
  }
  return {
    sky: isNight ? 0x121820 : isDawn ? 0x635b52 : isDusk ? 0x5d4c43 : 0x6b7782,
    fogDensity: isNight ? 0.013 : 0.009,
    sunColor: isNight ? 0x7a96ba : isDawn || isDusk ? 0xffb97a : 0xfff0d6,
    sunIntensity: isNight ? 0.95 : 2.15,
    hemiSky: isNight ? 0x2d3c4e : 0x7f93a3,
    hemiGround: 0x2b2d26,
  };
}

export function buildWarzoneEnvironment(area: WarzoneAreaDef, maxAniso: number): BuiltWarzone {
  const rng = mulberry32(area.seed);
  const root = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const crates: CrateEntity[] = [];
  const enemySpawns: THREE.Vector3[] = [];
  const fireLights: THREE.PointLight[] = [];
  const smokeAnchors: THREE.Vector3[] = [];
  const watchtowerHeads: { head: THREE.Group; baseYaw: number; phase: number }[] = [];

  const arenaRadius = 64;
  const atmo = getBiomeAtmosphere(area.biome, area.timeOfDay);

  // Extended terrain plane (280m x 280m) so horizon blends naturally into fog
  const terrainTex = getTerrainTexture(area.biome, maxAniso);
  const groundMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    roughness: 0.92,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Subtle paved tactical road cross-axis for urban/desert/industrial clarity
  if (
    area.biome === EnvironmentBiome.URBAN_WARFARE ||
    area.biome === EnvironmentBiome.ABANDONED_MEGACITY ||
    area.biome === EnvironmentBiome.DESERT_COMBAT ||
    area.biome === EnvironmentBiome.INDUSTRIAL_RUINS ||
    area.biome === EnvironmentBiome.UNDERGROUND_BUNKER
  ) {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x222528,
      roughness: 0.88,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadMain = new THREE.Mesh(new THREE.PlaneGeometry(11, 220), roadMat);
    roadMain.rotation.x = -Math.PI / 2;
    roadMain.position.y = 0.025;
    roadMain.receiveShadow = true;
    const roadCross = new THREE.Mesh(new THREE.PlaneGeometry(220, 9.5), roadMat);
    roadCross.rotation.x = -Math.PI / 2;
    roadCross.position.set(0, 0.03, -8);
    roadCross.receiveShadow = true;
    root.add(roadMain, roadCross);
  }

  // Helper to place box collider + object safely away from player spawn (0, 0, 38)
  const playerStart = new THREE.Vector3(0, 0, 38);
  const isClearOfSpawn = (x: number, z: number, minDist = 9) => {
    return Math.hypot(x - playerStart.x, z - playerStart.z) > minDist;
  };

  const addBoxCollider = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    penetrable: boolean,
    materialKind: 'concrete' | 'metal'
  ) => {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      maxY: h,
      penetrable,
      materialKind,
    });
  };

  // Natural perimeter ring (rock outcrops, dense trees, cliff blocks, or bunker bulkheads)
  const isBunker = area.biome === EnvironmentBiome.UNDERGROUND_BUNKER;
  const isForest = area.biome === EnvironmentBiome.DENSE_FOREST || area.biome === EnvironmentBiome.MOUNTAIN_WARFARE;
  const isArctic = area.biome === EnvironmentBiome.ARCTIC_MILITARY || area.biome === EnvironmentBiome.MOUNTAIN_WARFARE;

  const rockMat = new THREE.MeshStandardMaterial({
    color: isArctic ? 0x6e7880 : area.biome === EnvironmentBiome.DESERT_COMBAT ? 0x8b7556 : 0x454a4d,
    roughness: 0.9,
    metalness: 0.08,
  });

  const perimeterCount = 44;
  for (let i = 0; i < perimeterCount; i++) {
    const angle = (i / perimeterCount) * Math.PI * 2;
    const dist = arenaRadius + 4 + rng() * 14;
    const px = Math.cos(angle) * dist;
    const pz = Math.sin(angle) * dist;

    if (isBunker) {
      const wall = buildBuildingRuins(12, 9, 5, maxAniso);
      wall.position.set(px, 0, pz);
      wall.rotation.y = -angle + Math.PI / 2;
      root.add(wall);
    } else if (isForest && i % 2 === 0) {
      const tree = buildTreeGroup(isArctic);
      tree.position.set(px, 0, pz);
      tree.scale.setScalar(0.95 + rng() * 0.65);
      root.add(tree);
    } else {
      const rw = 6 + rng() * 8;
      const rh = 4 + rng() * 7;
      const rd = 5 + rng() * 7;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.max(rw, rd) * 0.55, 1), rockMat);
      rock.scale.set(1, rh / Math.max(rw, rd), 1);
      rock.position.set(px, rh * 0.35, pz);
      rock.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.4);
      rock.castShadow = rock.receiveShadow = true;
      root.add(rock);
    }
  }

  // Handcrafted / biome-specific tactical centerpiece structures
  const placeBuilding = (x: number, z: number, w: number, h: number, d: number) => {
    if (!isClearOfSpawn(x, z, 11)) return;
    const b = buildBuildingRuins(w, h, d, maxAniso);
    b.position.set(x, 0, z);
    root.add(b);
    addBoxCollider(x, z, w, d, h, false, 'concrete');
  };

  if (area.id === 1) {
    // Area 1: Abandoned Outskirts - handcrafted tactical corridor
    placeBuilding(-20, 12, 9, 7, 11);
    placeBuilding(21, 8, 10, 8, 9);
    placeBuilding(-18, -22, 11, 9, 10);
    placeBuilding(20, -24, 9, 7, 12);
  } else {
    const bCount = area.id >= 99 ? 8 : 5 + (area.id % 3);
    for (let i = 0; i < bCount; i++) {
      const ang = (i / bCount) * Math.PI * 2 + rng() * 0.4;
      const rad = 22 + rng() * 26;
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad;
      const bw = 7 + rng() * 6;
      const bd = 7 + rng() * 6;
      const bh = isBunker ? 6.5 : 6 + rng() * 8;
      placeBuilding(bx, bz, bw, bh, bd);
    }
  }

  // Shipping containers & sandbag bunkers for tactical mid-field cover
  const containerColors = ['#4b5320', '#7a3b2e', '#384654', '#786c4d'];
  const containerCount = 6 + (area.id % 4);
  for (let i = 0; i < containerCount; i++) {
    const cx = (rng() - 0.5) * 86;
    const cz = (rng() - 0.5) * 78 - 4;
    if (!isClearOfSpawn(cx, cz, 10)) continue;
    const horiz = rng() > 0.5;
    const cont = buildShippingContainer(containerColors[i % containerColors.length]);
    cont.position.set(cx, 0, cz);
    if (horiz) cont.rotation.y = Math.PI / 2;
    root.add(cont);
    addBoxCollider(cx, cz, horiz ? 6.2 : 2.6, horiz ? 2.6 : 6.2, 2.75, false, 'metal');
  }

  // Jersey barriers & sandbag cover lines
  for (let i = 0; i < 14; i++) {
    const jx = (rng() - 0.5) * 84;
    const jz = (rng() - 0.5) * 80;
    if (!isClearOfSpawn(jx, jz, 7)) continue;
    if (i % 2 === 0) {
      const jb = buildJerseyBarrier(4.2, maxAniso);
      const rot = rng() > 0.5 ? 0 : Math.PI / 2;
      jb.position.set(jx, 0, jz);
      jb.rotation.y = rot;
      root.add(jb);
      addBoxCollider(jx, jz, rot === 0 ? 4.2 : 0.95, rot === 0 ? 0.95 : 4.2, 1.2, true, 'concrete');
    } else {
      const sb = buildSandbagBunker();
      const rot = rng() > 0.5 ? 0 : Math.PI / 2;
      sb.position.set(jx, 0, jz);
      sb.rotation.y = rot;
      root.add(sb);
      addBoxCollider(jx, jz, rot === 0 ? 3.8 : 0.75, rot === 0 ? 0.75 : 3.8, 1.15, true, 'concrete');
    }
  }

  // Trees inside playable forest/mountain/exclusion zones
  if (
    area.biome === EnvironmentBiome.DENSE_FOREST ||
    area.biome === EnvironmentBiome.MOUNTAIN_WARFARE ||
    area.biome === EnvironmentBiome.ARCTIC_MILITARY
  ) {
    for (let i = 0; i < 18; i++) {
      const tx = (rng() - 0.5) * 96;
      const tz = (rng() - 0.5) * 96;
      if (!isClearOfSpawn(tx, tz, 9)) continue;
      const tree = buildTreeGroup(isArctic);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(0.85 + rng() * 0.45);
      root.add(tree);
      addBoxCollider(tx, tz, 0.9, 0.9, 3.0, false, 'concrete');
    }
  }

  // Burning Armored Vehicles (2-3 per zone)
  const vehicleSpots = [
    new THREE.Vector3(-8, 0, 14),
    new THREE.Vector3(12, 0, -10),
    new THREE.Vector3(-14, 0, -34),
  ];
  vehicleSpots.forEach((vp, idx) => {
    if (idx === 2 && area.id < 3) return;
    const vx = vp.x + (rng() - 0.5) * 6;
    const vz = vp.z + (rng() - 0.5) * 6;
    const { group: veh, fireLight } = buildArmoredVehicle(true);
    veh.position.set(vx, 0, vz);
    const yaw = (rng() - 0.5) * 1.4;
    veh.rotation.y = yaw;
    root.add(veh);
    addBoxCollider(vx, vz, 3.0, 5.2, 2.4, false, 'metal');
    if (fireLight) fireLights.push(fireLight);
    smokeAnchors.push(new THREE.Vector3(vx, 1.9, vz));
  });

  // Watchtowers with sweeping searchlights (2 per zone)
  const towerPositions = [
    new THREE.Vector3(-28, 0, -28),
    new THREE.Vector3(28, 0, -18),
  ];
  towerPositions.forEach((tp, idx) => {
    const { group: wt, spotlightHead } = buildWatchtower(true);
    wt.position.copy(tp);
    wt.rotation.y = idx === 0 ? 0.6 : -0.6;
    root.add(wt);
    addBoxCollider(tp.x, tp.z, 3.4, 3.4, 7.8, false, 'concrete');
    if (spotlightHead) {
      watchtowerHeads.push({ head: spotlightHead, baseYaw: 0, phase: idx * 2.1 });
    }
  });

  // Military Supply Crates
  for (let i = 0; i < area.crateCount; i++) {
    const ang = -Math.PI * 0.8 + (i / Math.max(1, area.crateCount - 1)) * Math.PI * 0.6 + (rng() - 0.5) * 0.3;
    const dist = 20 + rng() * 24;
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist - 4;
    const rarity = rollLootRarity(area.id);
    const color = RARITY_CONFIG[rarity].color;
    const { group: cg, beacon, lid } = buildSupplyCrate(color, maxAniso);
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rng() * Math.PI;
    root.add(cg);
    crates.push({
      id: `crate_${area.id}_${i}`,
      position: new THREE.Vector3(cx, 0, cz),
      rarity,
      opened: false,
      group: cg,
      beacon,
      lid,
    });
  }

  // Enemy spawn points (distributed across mid & rear sectors, avoiding inside colliders)
  const isPointClear = (x: number, z: number, pad = 1.2) => {
    for (const c of colliders) {
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return false;
    }
    return true;
  };

  for (let i = 0; i < area.enemyCount; i++) {
    let sx = 0;
    let sz = -20;
    for (let attempt = 0; attempt < 20; attempt++) {
      sx = (rng() - 0.5) * 86;
      sz = 10 - rng() * 62;
      if (isClearOfSpawn(sx, sz, 18) && isPointClear(sx, sz, 1.5)) break;
    }
    enemySpawns.push(new THREE.Vector3(sx, 0, sz));
  }

  // Boss spawn in rear command zone
  let bx = 0;
  let bz = -44;
  for (let attempt = 0; attempt < 15; attempt++) {
    bx = (rng() - 0.5) * 26;
    bz = -42 - rng() * 10;
    if (isPointClear(bx, bz, 2.0)) break;
  }
  const bossSpawn = new THREE.Vector3(bx, 0, bz);

  // Extraction Beacon at far north sector
  const extractPos = new THREE.Vector3(0, 0, -50);

  return {
    root,
    colliders,
    crates,
    enemySpawns,
    bossSpawn,
    extractPos,
    fireLights,
    smokeAnchors,
    watchtowerHeads,
    biomeSkyColor: new THREE.Color(atmo.sky),
    fogDensity: atmo.fogDensity,
    arenaRadius,
  };
}
