import * as THREE from 'three';
import { CompanionType, WeaponTemplate } from '../types/game';
import {
  getConcreteTexture,
  getContactShadowTexture,
  getCrateTexture,
  getHazardStripeTexture,
} from './proceduralTextures';

export interface OperatorRig {
  group: THREE.Group;
  upperBody: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  weaponMount: THREE.Group;
  muzzlePoint: THREE.Object3D;
  headMesh: THREE.Mesh;
  bodyMaterials: THREE.MeshStandardMaterial[];
}

export function buildWeaponModel(style: WeaponTemplate['modelStyle'], suppressed = false): THREE.Group {
  const g = new THREE.Group();
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x202529, roughness: 0.38, metalness: 0.82 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x353b36, roughness: 0.78, metalness: 0.12 });
  const tanAccent = new THREE.MeshStandardMaterial({ color: 0x8a7957, roughness: 0.65, metalness: 0.15 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x1e3f5a,
    emissive: 0x0a2230,
    roughness: 0.1,
    metalness: 0.9,
  });

  if (style === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.24), gunmetal);
    slide.position.set(0, 0.04, 0.05);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.06), polymer);
    grip.position.set(0, -0.04, -0.03);
    grip.rotation.x = 0.22;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.19);
    g.add(slide, grip, barrel);
    return g;
  }

  const isLong = style === 'sniper' || style === 'barrett';
  const isHeavy = style === 'lmg' || style === 'launcher';

  // 1. Primary Receiver
  const recLen = isLong ? 0.42 : style === 'smg' ? 0.26 : 0.34;
  const recMat = style === 'scar' ? tanAccent : gunmetal;
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, recLen), recMat);
  receiver.position.set(0, 0.02, 0.06);

  // 2. Stock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.24), polymer);
  stock.position.set(0, 0.0, -recLen * 0.5 - 0.06);

  // 3. Handguard
  const hgLen = isLong ? 0.34 : style === 'smg' ? 0.16 : 0.26;
  const handguard = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.085, hgLen),
    style === 'ak' ? tanAccent : polymer
  );
  handguard.position.set(0, 0.025, recLen * 0.5 + hgLen * 0.5 + 0.02);

  // 4. Barrel
  const barrelLen = isLong ? 0.56 : style === 'smg' ? 0.18 : 0.34;
  const barrelRadius = style === 'barrett' ? 0.022 : style === 'launcher' ? 0.045 : 0.015;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(barrelRadius, barrelRadius, barrelLen, 8), gunmetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.032, recLen * 0.5 + hgLen + barrelLen * 0.4);

  // 5. Magazine / Drum
  let mag: THREE.Mesh;
  if (style === 'lmg') {
    mag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), polymer);
    mag.position.set(0.03, -0.09, 0.08);
  } else if (style === 'launcher') {
    mag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), gunmetal);
    mag.rotation.x = Math.PI / 2;
    mag.position.set(0, -0.01, 0.14);
  } else {
    mag = new THREE.Mesh(new THREE.BoxGeometry(0.045, isLong ? 0.12 : 0.19, 0.075), polymer);
    mag.position.set(0, -0.1, 0.12);
    mag.rotation.x = style === 'ak' ? -0.22 : -0.08;
  }

  // 6. Optic / Scope
  const opticGroup = new THREE.Group();
  const opticBody = new THREE.Mesh(
    new THREE.CylinderGeometry(isLong ? 0.028 : 0.022, isLong ? 0.025 : 0.022, isLong ? 0.24 : 0.1, 10),
    gunmetal
  );
  opticBody.rotation.x = Math.PI / 2;
  const opticLens = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 10), lensMat);
  opticLens.rotation.x = Math.PI / 2;
  opticLens.position.z = isLong ? 0.12 : 0.05;
  opticGroup.add(opticBody, opticLens);
  opticGroup.position.set(0, 0.105, 0.06);

  // 7. Pistol grip
  const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.055), polymer);
  pistolGrip.position.set(0, -0.07, -0.04);
  pistolGrip.rotation.x = 0.25;

  g.add(receiver, stock, handguard, barrel, mag, opticGroup, pistolGrip);

  // 8. Suppressor or heavy muzzle brake
  if (suppressed) {
    const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 10), gunmetal);
    supp.rotation.x = Math.PI / 2;
    supp.position.set(0, 0.032, recLen * 0.5 + hgLen + barrelLen * 0.82);
    g.add(supp);
  } else if (style === 'barrett' || isHeavy) {
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.09), gunmetal);
    brake.position.set(0, 0.032, recLen * 0.5 + hgLen + barrelLen * 0.88);
    g.add(brake);
  }

  return g;
}

export function buildOperatorModel(options: {
  primaryColor: string;
  secondaryColor: string;
  isBoss?: boolean;
  isSniper?: boolean;
  weaponStyle?: WeaponTemplate['modelStyle'];
  suppressed?: boolean;
}): OperatorRig {
  const scale = options.isBoss ? 1.28 : 1.0;
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.primaryColor),
    roughness: 0.78,
    metalness: 0.12,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.secondaryColor),
    roughness: 0.45,
    metalness: 0.52,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb98d6c,
    roughness: 0.7,
    metalness: 0.05,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1b1f22,
    roughness: 0.35,
    metalness: 0.8,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: options.isBoss ? 0xd93829 : 0x2f4f4f,
    emissive: options.isBoss ? 0x6b140d : 0x0d211d,
    roughness: 0.18,
    metalness: 0.85,
  });

  // Contact shadow disc grounded at y = 0.02
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // Legs (pivot at hip y = 0.86)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.86, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.42, 0.22), bodyMat);
    thigh.position.y = -0.21;
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), armorMat);
    kneePad.position.set(0, -0.4, 0.1);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.19), bodyMat);
    shin.position.y = -0.58;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), darkMetal);
    boot.position.set(0, -0.79, 0.05);
    thigh.castShadow = shin.castShadow = boot.castShadow = true;
    legGroup.add(thigh, kneePad, shin, boot);
    return legGroup;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  group.add(leftLeg, rightLeg);

  // Upper body pivot at waist y = 0.88
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.88, 0);
  group.add(upperBody);

  // Tactical belt + pouches
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.34), darkMetal);
  belt.position.y = 0.05;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.3), bodyMat);
  torso.position.y = 0.34;
  const plateCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.36), armorMat);
  plateCarrier.position.y = 0.36;
  plateCarrier.castShadow = torso.castShadow = true;

  // Backpack & radio antenna
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.18), bodyMat);
  pack.position.set(0, 0.36, -0.23);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.48, 6), darkMetal);
  antenna.position.set(-0.12, 0.72, -0.25);

  // Shoulder pauldrons
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.24), armorMat);
  lPauldron.position.set(-0.31, 0.55, 0);
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.24), armorMat);
  rPauldron.position.set(0.31, 0.55, 0);

  // Head & tactical helmet
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 8), skinMat);
  neck.position.y = 0.65;
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.24, 0.24), skinMat);
  headMesh.position.y = 0.79;
  headMesh.castShadow = true;

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
    options.isSniper ? bodyMat : armorMat
  );
  helmet.position.set(0, 0.83, -0.01);
  helmet.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.075, 0.12), visorMat);
  visor.position.set(0, 0.81, 0.11);

  upperBody.add(belt, torso, plateCarrier, pack, antenna, lPauldron, rPauldron, neck, headMesh, helmet, visor);

  if (options.isBoss) {
    const collarArmor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.4), darkMetal);
    collarArmor.position.set(0, 0.62, 0);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xff3b2d, emissive: 0xff2200, emissiveIntensity: 2.2 })
    );
    beacon.position.set(-0.12, 0.96, -0.25);
    upperBody.add(collarArmor, beacon);
  }

  // Arms holding weapon forward (+Z)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 0.52, 0.04);
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.14), bodyMat);
  rUpper.position.set(0, -0.1, 0.08);
  rUpper.rotation.x = -0.9;
  const rFore = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), armorMat);
  rFore.position.set(-0.04, -0.16, 0.28);
  rFore.rotation.x = -1.35;
  rightArm.add(rUpper, rFore);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, 0.52, 0.04);
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.14), bodyMat);
  lUpper.position.set(0.04, -0.1, 0.12);
  lUpper.rotation.set(-1.0, 0, -0.35);
  const lFore = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 0.12), armorMat);
  lFore.position.set(0.18, -0.16, 0.34);
  lFore.rotation.set(-1.4, 0, -0.45);
  leftArm.add(lUpper, lFore);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0.18, 0.36, 0.34);
  const weaponMesh = buildWeaponModel(options.weaponStyle ?? 'carbine', options.suppressed);
  weaponMount.add(weaponMesh);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.035, 0.85);
  weaponMount.add(muzzlePoint);

  upperBody.add(rightArm, leftArm, weaponMount);

  return {
    group,
    upperBody,
    leftLeg,
    rightLeg,
    rightArm,
    leftArm,
    weaponMount,
    muzzlePoint,
    headMesh,
    bodyMaterials: [bodyMat, armorMat],
  };
}

export function buildCompanionModel(type: CompanionType): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a3136, roughness: 0.38, metalness: 0.78 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.65, metalness: 0.25 });
  const optic = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.5,
  });

  if (type === CompanionType.RECON_DOG) {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.74), olive);
    chassis.position.y = 0.45;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.28), metal);
    head.position.set(0, 0.56, 0.45);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), optic);
    sensor.position.set(0, 0.58, 0.59);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.34), metal);
    pack.position.set(0, 0.62, -0.05);
    g.add(chassis, head, sensor, pack);
    [
      [-0.14, 0.28],
      [0.14, 0.28],
      [-0.14, -0.28],
      [0.14, -0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.1), metal);
      leg.position.set(lx, 0.21, lz);
      g.add(leg);
    });
    return g;
  }

  if (type === CompanionType.COMBAT_DRONE) {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 8), metal);
    core.position.y = 1.9;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), optic);
    eye.position.set(0, 1.88, 0.24);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 6), olive);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 1.76, 0.22);
    g.add(core, eye, gun);
    [
      [-0.42, 0.42],
      [0.42, 0.42],
      [-0.42, -0.42],
      [0.42, -0.42],
    ].forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.58), olive);
      arm.position.set(rx * 0.5, 1.92, rz * 0.5);
      arm.rotation.y = Math.atan2(rx, rz);
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 10), metal);
      rotor.position.set(rx, 1.96, rz);
      g.add(arm, rotor);
    });
    return g;
  }

  // Tactical Support Robot
  const treadsL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.72), metal);
  treadsL.position.set(-0.24, 0.12, 0);
  const treadsR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.72), metal);
  treadsR.position.set(0.24, 0.12, 0);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.52), olive);
  hull.position.y = 0.46;
  const turretHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.34), metal);
  turretHead.position.y = 0.82;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.05), optic);
  visor.position.set(0, 0.84, 0.18);
  g.add(treadsL, treadsR, hull, turretHead, visor);
  return g;
}

export function buildArmoredVehicle(isBurning = true): { group: THREE.Group; fireLight?: THREE.PointLight } {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x3b4135, roughness: 0.72, metalness: 0.38 });
  const charredMat = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.9, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x161718, roughness: 0.95, metalness: 0.05 });

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 5.2), charredMat);
  chassis.position.y = 0.78;
  chassis.castShadow = chassis.receiveShadow = true;

  // Armored cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 3.1), hullMat);
  cabin.position.set(0, 1.55, -0.45);
  cabin.castShadow = cabin.receiveShadow = true;

  // Sloped armored hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 1.65), charredMat);
  hood.position.set(0, 1.32, 1.65);
  hood.rotation.x = 0.12;
  hood.castShadow = true;

  // Roof turret ring + barrel
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.38, 10), hullMat);
  turretBase.position.set(0, 2.25, -0.4);
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 8), charredMat);
  gun.rotation.x = Math.PI / 2 - 0.1;
  gun.position.set(0, 2.34, 0.35);

  g.add(chassis, cabin, hood, turretBase, gun);

  // 4 Heavy Tactical Tires
  [
    [-1.28, 0.56, 1.75],
    [1.28, 0.56, 1.75],
    [-1.28, 0.56, -1.75],
    [1.28, 0.56, -1.75],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    g.add(tire);
  });

  let fireLight: THREE.PointLight | undefined;
  if (isBurning) {
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff3b00,
      emissiveIntensity: 2.5,
      roughness: 0.4,
    });
    const emberCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), emberMat);
    emberCore.position.set(0, 1.65, 1.75);
    g.add(emberCore);

    fireLight = new THREE.PointLight(0xff6622, 4.5, 16, 2);
    fireLight.position.set(0, 2.3, 1.8);
    g.add(fireLight);
  }

  return { group: g, fireLight };
}

export function buildSupplyCrate(accentHex: string, maxAniso = 4): { group: THREE.Group; beacon: THREE.Mesh; lid: THREE.Mesh } {
  const g = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({
    map: getCrateTexture(accentHex, maxAniso),
    roughness: 0.65,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e2326, roughness: 0.4, metalness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 1.0), crateMat);
  base.position.y = 0.375;
  base.castShadow = base.receiveShadow = true;

  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.06), trimMat);
  lid.position.y = 0.83;
  lid.castShadow = true;

  const latchL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.1), trimMat);
  latchL.position.set(-0.45, 0.76, 0.52);
  const latchR = latchL.clone();
  latchR.position.x = 0.45;

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 2.4,
    })
  );
  beacon.position.set(0, 0.98, 0);

  g.add(base, lid, latchL, latchR, beacon);
  return { group: g, beacon, lid };
}

export function buildWatchtower(withSearchlight: boolean): { group: THREE.Group; spotlightHead?: THREE.Group; spotLight?: THREE.SpotLight } {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x343a3f, roughness: 0.55, metalness: 0.65 });
  const concrete = new THREE.MeshStandardMaterial({ map: getConcreteTexture(), roughness: 0.85, metalness: 0.08 });

  // 4 corner legs
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6.2, 0.25), steel);
    post.position.set(lx, 3.1, lz);
    post.castShadow = true;
    g.add(post);
  });

  // Platform & parapet
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 3.4), concrete);
  deck.position.y = 5.6;
  deck.castShadow = deck.receiveShadow = true;

  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 0.2), steel);
  wallFront.position.set(0, 6.2, 1.6);
  const wallBack = wallFront.clone();
  wallBack.position.z = -1.6;
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 3.0), steel);
  wallLeft.position.set(-1.6, 6.2, 0);
  const wallRight = wallLeft.clone();
  wallRight.position.x = 1.6;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.2, 3.7), steel);
  roof.position.y = 7.7;

  g.add(deck, wallFront, wallBack, wallLeft, wallRight, roof);

  let spotlightHead: THREE.Group | undefined;
  let spotLight: THREE.SpotLight | undefined;
  if (withSearchlight) {
    spotlightHead = new THREE.Group();
    spotlightHead.position.set(0, 6.9, 1.65);

    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 10), steel);
    housing.rotation.x = Math.PI / 2;
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
    );
    lens.position.z = 0.22;
    spotlightHead.add(housing, lens);

    spotLight = new THREE.SpotLight(0xffe6b3, 18, 55, Math.PI / 7, 0.55, 1.4);
    spotLight.position.set(0, 0, 0.25);
    const targetObj = new THREE.Object3D();
    targetObj.position.set(0, -6.5, 22);
    spotlightHead.add(targetObj);
    spotLight.target = targetObj;
    spotlightHead.add(spotLight);

    g.add(spotlightHead);
  }

  return { group: g, spotlightHead, spotLight };
}

export function buildBuildingRuins(w: number, h: number, d: number, maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({
    map: getConcreteTexture(maxAniso),
    roughness: 0.88,
    metalness: 0.08,
  });
  const trim = new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.65, metalness: 0.45 });
  const darkWindow = new THREE.MeshStandardMaterial({ color: 0x14181b, roughness: 0.25, metalness: 0.6 });

  const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concrete);
  core.position.y = h / 2;
  core.castShadow = core.receiveShadow = true;

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.4, d + 0.35), trim);
  cornice.position.y = h - 0.15;

  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.8, d + 0.3), trim);
  basePlinth.position.y = 0.4;

  g.add(core, cornice, basePlinth);

  // Recessed tactical window strips
  const floors = Math.max(1, Math.floor(h / 3.4));
  for (let f = 0; f < floors; f++) {
    const wy = 2.0 + f * 3.2;
    if (wy > h - 1.0) break;
    const winF = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.1, d + 0.08), darkWindow);
    winF.position.y = wy;
    g.add(winF);
  }

  return g;
}

export function buildJerseyBarrier(length = 4.2, maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({
    map: getConcreteTexture(maxAniso),
    roughness: 0.9,
    metalness: 0.05,
  });
  const hazard = new THREE.MeshStandardMaterial({
    map: getHazardStripeTexture(maxAniso),
    roughness: 0.7,
    metalness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.42, 0.95), concrete);
  base.position.y = 0.21;
  base.castShadow = base.receiveShadow = true;

  const mid = new THREE.Mesh(new THREE.BoxGeometry(length, 0.75, 0.52), concrete);
  mid.position.y = 0.75;
  mid.castShadow = mid.receiveShadow = true;

  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(length + 0.02, 0.18, 0.54), hazard);
  topStripe.position.y = 1.08;

  g.add(base, mid, topStripe);
  return g;
}

export function buildShippingContainer(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.72, metalness: 0.45 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d2225, roughness: 0.5, metalness: 0.75 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.7, 6.2), mat);
  body.position.y = 1.35;
  body.castShadow = body.receiveShadow = true;

  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.14, 6.32), frameMat);
  roofRim.position.y = 2.68;

  const doorBarL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 0.1), frameMat);
  doorBarL.position.set(-0.6, 1.35, 3.12);
  const doorBarR = doorBarL.clone();
  doorBarR.position.x = 0.6;

  g.add(body, roofRim, doorBarL, doorBarR);
  return g;
}

export function buildSandbagBunker(): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x8b7e60, roughness: 0.92, metalness: 0.04 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3d2b, roughness: 0.88, metalness: 0.05 });

  for (let row = 0; row < 3; row++) {
    for (let col = -2; col <= 2; col++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.34, 0.55), bagMat);
      bag.position.set(col * 0.78 + (row % 2) * 0.18, 0.17 + row * 0.32, 0);
      bag.castShadow = bag.receiveShadow = true;
      g.add(bag);
    }
  }
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), woodMat);
  postL.position.set(-1.95, 0.62, -0.2);
  const postR = postL.clone();
  postR.position.x = 1.95;
  g.add(postL, postR);
  return g;
}

export function buildTreeGroup(arctic = false): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.92, metalness: 0.04 });
  const needles = new THREE.MeshStandardMaterial({
    color: arctic ? 0x62736d : 0x263824,
    roughness: 0.85,
    metalness: 0.05,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 3.0, 8), bark);
  trunk.position.y = 1.5;
  trunk.castShadow = true;

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.8, 8), needles);
  c1.position.y = 3.2;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.4, 8), needles);
  c2.position.y = 4.6;
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 8), needles);
  c3.position.y = 5.8;
  c3.castShadow = true;

  g.add(trunk, c1, c2, c3);
  return g;
}

export function buildPatrolHelicopter(): { group: THREE.Group; mainRotor: THREE.Group; tailRotor: THREE.Group } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b312d, roughness: 0.5, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162834, roughness: 0.15, metalness: 0.85 });

  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 4.6), bodyMat);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 1.3), glassMat);
  nose.position.set(0, -0.1, 2.75);
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 3.8), bodyMat);
  tailBoom.position.set(0, 0.25, -3.8);
  const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.8), bodyMat);
  skidL.position.set(-0.95, -0.95, 0.2);
  const skidR = skidL.clone();
  skidR.position.x = 0.95;

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 0.92, 0.1);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.05, 0.24), bodyMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 7.6), bodyMat);
  mainRotor.add(blade1, blade2);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.32, 0.35, -5.5);
  const tBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.5, 0.14), bodyMat);
  const tBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 1.5), bodyMat);
  tailRotor.add(tBlade1, tBlade2);

  g.add(fuselage, nose, tailBoom, skidL, skidR, mainRotor, tailRotor);
  return { group: g, mainRotor, tailRotor };
}

export function buildDeployableTurret(): { group: THREE.Group; head: THREE.Group } {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x262d32, roughness: 0.4, metalness: 0.78 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xe06d1b, roughness: 0.5, metalness: 0.4 });

  const tripodBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.45, 6), metal);
  tripodBase.position.y = 0.225;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 8), metal);
  mast.position.y = 0.65;

  const head = new THREE.Group();
  head.position.y = 0.95;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.55), accent);
  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8), metal);
  barrel1.rotation.x = Math.PI / 2;
  barrel1.position.set(-0.08, 0, 0.45);
  const barrel2 = barrel1.clone();
  barrel2.position.x = 0.08;
  head.add(housing, barrel1, barrel2);

  g.add(tripodBase, mast, head);
  return { group: g, head };
}

export function buildHealingStation(): THREE.Group {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x2d3a32, roughness: 0.6, metalness: 0.35 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.55), caseMat);
  base.position.y = 0.175;
  const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.45, 8), glowMat);
  emitter.position.y = 0.52;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 5.9, 36),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(base, emitter, ring);
  return g;
}

export function buildPortableCover(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.45, metalness: 0.72 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x6ba4b8, transparent: true, opacity: 0.42, roughness: 0.1 });
  const shield = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.2), steel);
  shield.position.y = 0.675;
  shield.castShadow = shield.receiveShadow = true;
  const windowTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.08), visor);
  windowTop.position.y = 1.56;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.9), steel);
  legL.position.set(-1.3, 0.125, -0.35);
  const legR = legL.clone();
  legR.position.x = 1.3;
  g.add(shield, windowTop, legL, legR);
  return g;
}
