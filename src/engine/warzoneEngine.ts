import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { militaryAudio } from '../audio/militaryAudio';
import { FACTIONS, OPERATOR_CLASSES } from '../data/classes';
import {
  ATTACHMENTS,
  computeWeaponStats,
  getEffectiveAdsZoom,
  isWeaponSuppressed,
  RARITY_CONFIG,
  rollLootRarity,
  WEAPON_TEMPLATES,
} from '../data/weapons';
import { BIOME_LABELS, getWarzoneArea } from '../data/warzoneAreas';
import { xpForNextLevel } from '../storage/saveSystem';
import {
  CampaignSaveState,
  CompanionType,
  EnemyAlertState,
  FactionId,
  FireMode,
  HudSnapshot,
  LootRarity,
  OperatorClassId,
  WeaponCategory,
  WeaponInstance,
  WeaponStats,
} from '../types/game';
import {
  buildCompanionModel,
  buildDeployableTurret,
  buildHealingStation,
  buildOperatorModel,
  buildPatrolHelicopter,
  buildPortableCover,
  OperatorRig,
} from './proceduralModels';
import { buildWarzoneEnvironment, BuiltWarzone, ColliderBox } from './zoneBuilder';

// Pre-allocated scratch math objects (Zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();

type EnemyAIState = 'patrol' | 'alert' | 'cover' | 'flank' | 'suppress' | 'retreat' | 'reload';

interface EnemyEntity {
  id: string;
  rig: OperatorRig;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  isBoss: boolean;
  bossName?: string;
  bossTitle?: string;
  bossPhase: number;
  totalPhases: number;
  role: 'rifleman' | 'flanker' | 'heavy' | 'marksman' | 'boss';
  aiState: EnemyAIState;
  stateTimer: number;
  fireCooldown: number;
  magAmmo: number;
  reloadTimer: number;
  grenadeCooldown: number;
  stunTimer: number;
  markedTimer: number;
  patrolAnchor: THREE.Vector3;
  patrolTarget: THREE.Vector3;
  flankSign: number;
  dead: boolean;
  hitFlashTimer: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  critMult: number;
  penetration: number;
  explosiveRadius: number;
  dropFactor: number;
  life: number;
  penetratedOnce: boolean;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  growRate: number;
}

interface GrenadeEntity {
  mesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  fuse: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
}

interface TurretEntity {
  group: THREE.Group;
  head: THREE.Group;
  position: THREE.Vector3;
  life: number;
  fireCooldown: number;
}

interface HealingZoneEntity {
  group: THREE.Group;
  position: THREE.Vector3;
  life: number;
  tickTimer: number;
}

interface HomingDroneEntity {
  group: THREE.Group;
  position: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onCrateLooted: (loot: {
    rarity: LootRarity;
    weapon?: WeaponInstance;
    attachmentId?: string;
    armorPlates: number;
    medkits: number;
    credits: number;
    weaponParts: number;
    ballisticAlloys: number;
    tacticalElectronics: number;
  }) => void;
  onMissionComplete: (summary: {
    areaId: number;
    xpEarned: number;
    creditsEarned: number;
    kills: number;
    headshots: number;
    bossDefeated: boolean;
    cratesOpened: number;
    shotsFired: number;
    lootGained: string[];
  }) => void;
  onPlayerKia: () => void;
  onRequestPause: () => void;
}

export class WarzoneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private timer: THREE.Timer;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private muzzleLight: THREE.PointLight;
  private weatherPoints: THREE.Points | null = null;
  private helicopter: { group: THREE.Group; mainRotor: THREE.Group; tailRotor: THREE.Group } | null = null;
  private extractBeaconGroup: THREE.Group | null = null;

  private mode: 'menu' | 'combat' | 'paused' = 'menu';
  private save!: CampaignSaveState;
  private warzone: BuiltWarzone | null = null;

  // Player state
  private playerRig: OperatorRig | null = null;
  private playerPos = new THREE.Vector3(0, 0, 38);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI; // looking north (-Z)
  private camYaw = Math.PI;
  private camPitch = 0.14;
  private isGrounded = true;
  private hp = 100;
  private maxHp = 100;
  private armor = 100;
  private maxArmor = 100;
  private stamina = 100;
  private maxStamina = 100;
  private stepTimer = 0;

  // Weapon & combat state
  private slotAmmo: [number, number, number] = [30, 30, 17];
  private slotReserve: [number, number, number] = [180, 150, 85];
  private slotFireMode: [FireMode, FireMode, FireMode] = [FireMode.AUTO, FireMode.AUTO, FireMode.SINGLE];
  private fireCooldown = 0;
  private burstRemaining = 0;
  private burstTimer = 0;
  private isReloading = false;
  private reloadTimer = 0;
  private reloadTotal = 1.8;
  private recoilKick = 0;
  private currentSpread = 0;
  private isAds = false;
  private currentFov = 64;
  private hitMarker: 'none' | 'body' | 'crit' | 'kill' = 'none';
  private hitMarkerTimer = 0;
  private damageFlash = 0;
  private damageIndicators: { angleRad: number; timer: number }[] = [];

  // Abilities & Companion
  private abilityCooldowns: Record<string, number> = {};
  private abilityActives: Record<string, number> = {};
  private companionGroup: THREE.Group | null = null;
  private companionPos = new THREE.Vector3();
  private companionCooldown = 0;

  // Dynamic entities
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleEntity[] = [];
  private grenades: GrenadeEntity[] = [];
  private turrets: TurretEntity[] = [];
  private healingZones: HealingZoneEntity[] = [];
  private drones: HomingDroneEntity[] = [];
  private portableCovers: ColliderBox[] = [];
  private portableCoverGroups: { group: THREE.Group; life: number }[] = [];

  // Mission tracking
  private missionKills = 0;
  private missionHeadshots = 0;
  private missionShotsFired = 0;
  private missionCratesOpened = 0;
  private missionBossDefeated = false;
  private missionXpEarned = 0;
  private missionCreditsEarned = 0;
  private missionLootGained: string[] = [];
  private missionOutcome: 'playing' | 'victory' | 'kia' = 'playing';
  private radioMessage: string | null = null;
  private radioTimer = 0;
  private hudEmitTimer = 0;
  private dayNightTime = 0;
  private thunderTimer = 7;

  // Input state
  private keys = new Set<string>();
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private pointerLocked = false;
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Shared tracer geometries
  private bulletGeo = new THREE.BoxGeometry(0.05, 0.05, 0.65);
  private bulletMatPlayer = new THREE.MeshBasicMaterial({ color: 0xffd07a });
  private bulletMatEnemy = new THREE.MeshBasicMaterial({ color: 0xff4538 });
  private sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  private smokeGeo = new THREE.SphereGeometry(0.45, 6, 6);

  constructor(container: HTMLElement, initialSave: CampaignSaveState, callbacks: EngineCallbacks) {
    this.container = container;
    this.save = initialSave;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      64,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.15,
      260
    );

    // Three-point + Hemisphere lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x8fa4b8, 0x2f332c, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d4, 2.1);
    this.sunLight.position.set(38, 62, 28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 160;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight(0x88aacc, 0.5);
    rimLight.position.set(-40, 25, -45);
    this.scene.add(rimLight);

    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 10, 2);
    this.scene.add(this.muzzleLight);

    // Helicopter overhead
    this.helicopter = buildPatrolHelicopter();
    this.helicopter.group.position.set(0, 32, -10);
    this.scene.add(this.helicopter.group);

    // THREE.Timer
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.bindEvents();
    this.loadArea(initialSave.currentArea, 'menu');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('mousedown', this.onCanvasMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onCanvasMouseDown = (e: MouseEvent) => {
    militaryAudio.init();
    if (this.mode !== 'combat' || this.missionOutcome !== 'playing') return;

    if (!this.pointerLocked && this.renderer.domElement.requestPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Fallback drag aim supported automatically
      }
    }

    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.draggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.tryFireWeapon(true);
    } else if (e.button === 2) {
      this.mouseDownRight = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.draggingLook = false;
    } else if (e.button === 2) {
      this.mouseDownRight = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.mode !== 'combat' || this.missionOutcome !== 'playing') return;
    const sens = (this.isAds ? this.save.settings.adsSensitivity : this.save.settings.mouseSensitivity) * 0.0022;
    const ySign = this.save.settings.invertY ? -1 : 1;

    if (this.pointerLocked) {
      this.camYaw -= e.movementX * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sens * ySign, -0.58, 0.72);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.camYaw -= dx * sens * 1.4;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * 1.4 * ySign, -0.58, 0.72);
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    this.keys.add(code);
    if (this.mode !== 'combat') return;

    if (code === 'Escape' || code === 'KeyP') {
      if (document.pointerLockElement) document.exitPointerLock();
      this.callbacks.onRequestPause();
      return;
    }
    if (this.missionOutcome !== 'playing') return;

    if (code === 'Digit1') this.switchWeaponSlot(0);
    else if (code === 'Digit2') this.switchWeaponSlot(1);
    else if (code === 'Digit3') this.switchWeaponSlot(2);
    else if (code === 'Digit4') this.useArmorPlate();
    else if (code === 'KeyF') this.useMedkit();
    else if (code === 'KeyX') this.startReload();
    else if (code === 'KeyM') this.cycleFireMode();
    else if (code === 'KeyE') this.tryInteract();
    else if (code === 'KeyG') this.triggerAbilityByKey('G');
    else if (code === 'KeyQ') this.triggerAbilityByKey('Q');
    else if (code === 'KeyC') this.triggerAbilityByKey('C');
    else if (code === 'KeyR') this.triggerAbilityByKey('R');
    else if (code === 'KeyV') this.triggerAbilityByKey('V');
    else if (code === 'Space' && this.isGrounded) {
      this.playerVel.y = 6.5;
      this.isGrounded = false;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public setMode(mode: 'menu' | 'combat' | 'paused'): void {
    this.mode = mode;
    if (mode !== 'combat' && document.pointerLockElement) {
      document.exitPointerLock();
    }
    if (mode === 'combat') {
      const area = getWarzoneArea(this.save.currentArea);
      militaryAudio.startAmbience(area.weather === 'rain' || area.weather === 'thunderstorm');
    }
  }

  public syncSave(save: CampaignSaveState): void {
    const prevSlot = this.save?.activeSlotIndex;
    const prevWeapon = this.getActiveWeaponInstance()?.uid;
    this.save = save;
    militaryAudio.applySettings(save.settings);
    if (this.mode === 'combat' && (prevSlot !== save.activeSlotIndex || prevWeapon !== this.getActiveWeaponInstance()?.uid)) {
      this.rebuildPlayerWeaponVisual();
    }
  }

  private clearDynamicEntities(): void {
    if (this.warzone) {
      this.scene.remove(this.warzone.root);
      this.warzone = null;
    }
    if (this.playerRig) {
      this.scene.remove(this.playerRig.group);
      this.playerRig = null;
    }
    if (this.companionGroup) {
      this.scene.remove(this.companionGroup);
      this.companionGroup = null;
    }
    if (this.weatherPoints) {
      this.scene.remove(this.weatherPoints);
      this.weatherPoints.geometry.dispose();
      this.weatherPoints = null;
    }
    if (this.extractBeaconGroup) {
      this.scene.remove(this.extractBeaconGroup);
      this.extractBeaconGroup = null;
    }
    this.enemies.forEach((e) => this.scene.remove(e.rig.group));
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.grenades.forEach((g) => {
      this.scene.remove(g.mesh);
      this.scene.remove(g.ringMesh);
    });
    this.turrets.forEach((t) => this.scene.remove(t.group));
    this.healingZones.forEach((h) => this.scene.remove(h.group));
    this.drones.forEach((d) => this.scene.remove(d.group));
    this.portableCoverGroups.forEach((c) => this.scene.remove(c.group));

    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.grenades = [];
    this.turrets = [];
    this.healingZones = [];
    this.drones = [];
    this.portableCovers = [];
    this.portableCoverGroups = [];
  }

  public loadArea(areaId: number, targetMode: 'menu' | 'combat' = 'combat'): void {
    this.clearDynamicEntities();
    this.mode = targetMode;
    this.missionOutcome = 'playing';
    this.missionKills = 0;
    this.missionHeadshots = 0;
    this.missionShotsFired = 0;
    this.missionCratesOpened = 0;
    this.missionBossDefeated = false;
    this.missionXpEarned = 0;
    this.missionCreditsEarned = 0;
    this.missionLootGained = [];
    this.abilityCooldowns = {};
    this.abilityActives = {};
    this.damageIndicators = [];
    this.damageFlash = 0;
    this.hitMarker = 'none';
    this.isReloading = false;
    this.burstRemaining = 0;

    const area = getWarzoneArea(areaId);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.warzone = buildWarzoneEnvironment(area, maxAniso);
    this.scene.add(this.warzone.root);

    this.scene.background = this.warzone.biomeSkyColor.clone();
    this.scene.fog = new THREE.FogExp2(this.warzone.biomeSkyColor.getHex(), this.warzone.fogDensity);

    // Weather particles
    if (this.save.settings.weatherEffects && area.weather !== 'clear' && area.weather !== 'overcast') {
      const count = this.isSoftwareGl ? 350 : 900;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 110;
        pos[i * 3 + 1] = Math.random() * 26;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 110;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const color = area.weather === 'snow' ? 0xeef5ff : area.weather === 'ash' ? 0xc2b89b : 0x99b3c7;
      const mat = new THREE.PointsMaterial({
        color,
        size: area.weather === 'snow' ? 0.22 : 0.14,
        transparent: true,
        opacity: 0.72,
      });
      this.weatherPoints = new THREE.Points(geo, mat);
      this.scene.add(this.weatherPoints);
    }

    // Player setup
    const cls = OPERATOR_CLASSES[this.save.operatorClass];
    const levelBonusHp = (this.save.level - 1) * 4;
    const eliteBonus = this.save.eliteOperatorUnlocked ? 40 : 0;
    const commanderBonus = this.save.commanderProtocolUnlocked ? 60 : 0;
    this.maxHp = cls.baseHp + levelBonusHp + eliteBonus + commanderBonus;
    this.maxArmor = cls.baseArmor + Math.floor((this.save.level - 1) * 2.5) + eliteBonus;
    this.maxStamina = cls.baseStamina + Math.floor((this.save.level - 1) * 1.2);
    this.hp = this.maxHp;
    this.armor = this.maxArmor;
    this.stamina = this.maxStamina;

    this.playerPos.set(0, 0, 38);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = Math.PI;
    this.camPitch = 0.12;
    this.isGrounded = true;

    this.rebuildPlayerWeaponVisual();

    // Initialize slot ammo
    const reserveMult = this.save.operatorClass === OperatorClassId.ENGINEER ? 1.4 : 1.0;
    ([0, 1, 2] as const).forEach((slot) => {
      const wep = this.getWeaponBySlot(slot);
      const stats = computeWeaponStats(wep, this.save.level);
      const tpl = WEAPON_TEMPLATES[wep.templateId];
      this.slotAmmo[slot] = stats.magCapacity;
      this.slotReserve[slot] = Math.round(stats.magCapacity * 6 * reserveMult);
      this.slotFireMode[slot] = tpl.defaultFireMode;
    });

    // Companion (Level 50+)
    if (this.save.companion) {
      this.companionGroup = buildCompanionModel(this.save.companion);
      this.companionPos.set(2.2, 0, 39.5);
      this.companionGroup.position.copy(this.companionPos);
      this.scene.add(this.companionGroup);
    }

    // Extraction beacon
    const exGroup = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.5, 0.15, 24),
      new THREE.MeshStandardMaterial({ color: 0x262c2e, roughness: 0.6, metalness: 0.5 })
    );
    pad.position.y = 0.08;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 24, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe06d1b, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    beam.position.y = 12;
    exGroup.add(pad, beam);
    exGroup.position.copy(this.warzone.extractPos);
    this.extractBeaconGroup = exGroup;
    this.scene.add(exGroup);

    // Spawn enemies + milestone/final boss
    this.spawnZoneEnemies(area.id);

    if (targetMode === 'combat') {
      militaryAudio.startAmbience(area.weather === 'rain' || area.weather === 'thunderstorm');
      this.pushRadio(`COMMAND: Entering Sector ${String(area.id).padStart(2, '0')} — ${area.name}. Watch your sectors.`);
    }
    this.emitHud();
  }

  private getWeaponBySlot(slot: 0 | 1 | 2): WeaponInstance {
    const uid = this.save.equippedWeaponUids[slot];
    return (
      this.save.weaponInventory.find((w) => w.uid === uid) ??
      this.save.weaponInventory[0] ?? {
        uid: 'fallback',
        templateId: 'm4a1',
        rarity: LootRarity.COMMON,
        upgradeLevel: 1,
        attachments: {},
      }
    );
  }

  private getActiveWeaponInstance(): WeaponInstance {
    return this.getWeaponBySlot(this.save.activeSlotIndex);
  }

  private rebuildPlayerWeaponVisual(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.group);
    }
    const cls = OPERATOR_CLASSES[this.save.operatorClass];
    const wep = this.getActiveWeaponInstance();
    const tpl = WEAPON_TEMPLATES[wep.templateId] ?? WEAPON_TEMPLATES.m4a1;
    this.playerRig = buildOperatorModel({
      primaryColor: '#3f4736',
      secondaryColor: cls.accentColor,
      isSniper: this.save.operatorClass === OperatorClassId.SNIPER,
      weaponStyle: tpl.modelStyle,
      suppressed: isWeaponSuppressed(wep),
    });
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);
  }

  private spawnZoneEnemies(areaId: number): void {
    if (!this.warzone) return;
    const area = getWarzoneArea(areaId);
    const faction = FACTIONS[area.faction];
    const scaleMult = 1 + (areaId - 1) * 0.14;

    this.warzone.enemySpawns.forEach((pos, idx) => {
      const roleRoll = idx % 5;
      const role: EnemyEntity['role'] =
        roleRoll === 1 ? 'flanker' : roleRoll === 2 ? 'heavy' : roleRoll === 3 ? 'marksman' : 'rifleman';
      const baseHp = role === 'heavy' ? 145 : role === 'marksman' ? 75 : 95;
      const hp = Math.round(baseHp * scaleMult);
      const armor = role === 'heavy' ? Math.round(70 * scaleMult) : Math.round(25 * scaleMult);

      const rig = buildOperatorModel({
        primaryColor: faction.primaryColor,
        secondaryColor: faction.secondaryColor,
        isSniper: role === 'marksman',
        weaponStyle: role === 'heavy' ? 'lmg' : role === 'marksman' ? 'sniper' : role === 'flanker' ? 'smg' : 'ak',
      });
      rig.group.position.copy(pos);
      this.scene.add(rig.group);

      this.enemies.push({
        id: `enemy_${idx}`,
        rig,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: Math.random() * Math.PI * 2,
        hp,
        maxHp: hp,
        armor,
        maxArmor: armor,
        isBoss: false,
        bossPhase: 1,
        totalPhases: 1,
        role,
        aiState: 'patrol',
        stateTimer: 1 + Math.random() * 2,
        fireCooldown: 0.6 + Math.random() * 0.8,
        magAmmo: 24,
        reloadTimer: 0,
        grenadeCooldown: 9 + Math.random() * 8,
        stunTimer: 0,
        markedTimer: 0,
        patrolAnchor: pos.clone(),
        patrolTarget: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14)),
        flankSign: idx % 2 === 0 ? 1 : -1,
        dead: false,
        hitFlashTimer: 0,
      });
    });

    if (area.isMilestoneBoss && area.bossName) {
      const bossHp = Math.round(520 * scaleMult * (area.id === 100 ? 1.8 : 1.0));
      const bossArmor = Math.round(220 * scaleMult);
      const rig = buildOperatorModel({
        primaryColor: '#1f2226',
        secondaryColor: '#d93829',
        isBoss: true,
        weaponStyle: area.id === 100 ? 'barrett' : 'lmg',
      });
      rig.group.position.copy(this.warzone.bossSpawn);
      this.scene.add(rig.group);

      this.enemies.push({
        id: `boss_${area.id}`,
        rig,
        position: this.warzone.bossSpawn.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: bossHp,
        maxHp: bossHp,
        armor: bossArmor,
        maxArmor: bossArmor,
        isBoss: true,
        bossName: area.bossName,
        bossTitle: area.bossTitle,
        bossPhase: 1,
        totalPhases: area.bossPhases ?? 1,
        role: 'boss',
        aiState: 'patrol',
        stateTimer: 1.5,
        fireCooldown: 0.7,
        magAmmo: 60,
        reloadTimer: 0,
        grenadeCooldown: 6,
        stunTimer: 0,
        markedTimer: 0,
        patrolAnchor: this.warzone.bossSpawn.clone(),
        patrolTarget: this.warzone.bossSpawn.clone(),
        flankSign: 1,
        dead: false,
        hitFlashTimer: 0,
      });
    }
  }

  public switchWeaponSlot(slot: 0 | 1 | 2): void {
    if (this.save.activeSlotIndex === slot) return;
    this.isReloading = false;
    this.burstRemaining = 0;
    this.save = { ...this.save, activeSlotIndex: slot };
    this.rebuildPlayerWeaponVisual();
    militaryAudio.playReload('complete');
    this.emitHud();
  }

  public cycleFireMode(): void {
    const slot = this.save.activeSlotIndex;
    const wep = this.getWeaponBySlot(slot);
    const tpl = WEAPON_TEMPLATES[wep.templateId];
    if (!tpl || tpl.fireModes.length <= 1) return;
    const curIdx = tpl.fireModes.indexOf(this.slotFireMode[slot]);
    this.slotFireMode[slot] = tpl.fireModes[(curIdx + 1) % tpl.fireModes.length];
    militaryAudio.playReload('start');
    this.emitHud();
  }

  public startReload(): void {
    if (this.isReloading) return;
    const slot = this.save.activeSlotIndex;
    const wep = this.getWeaponBySlot(slot);
    const stats = this.getEffectivePlayerWeaponStats(wep);
    if (this.slotAmmo[slot] >= stats.magCapacity || this.slotReserve[slot] <= 0) return;

    const reloadMult = this.save.operatorClass === OperatorClassId.ENGINEER ? 0.75 : 1.0;
    this.isReloading = true;
    this.reloadTotal = Math.max(0.55, stats.reloadTime * reloadMult);
    this.reloadTimer = this.reloadTotal;
    militaryAudio.playReload('start');
    this.emitHud();
  }

  public useMedkit(): void {
    if (this.save.medkits <= 0 || this.hp >= this.maxHp) return;
    const mult = this.save.operatorClass === OperatorClassId.MEDIC ? 1.35 : 1.0;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(55 * mult));
    this.save = { ...this.save, medkits: this.save.medkits - 1 };
    militaryAudio.playAbilityActivate();
    this.emitHud();
  }

  public useArmorPlate(): void {
    if (this.save.armorPlates <= 0 || this.armor >= this.maxArmor) return;
    this.armor = Math.min(this.maxArmor, this.armor + 50);
    this.save = { ...this.save, armorPlates: this.save.armorPlates - 1 };
    militaryAudio.playReload('complete');
    this.emitHud();
  }

  public triggerAbilityByKey(keyBind: string): void {
    const cls = OPERATOR_CLASSES[this.save.operatorClass];
    const ab = cls.abilities.find((a) => a.keyBind === keyBind);
    if (!ab) return;
    if ((this.abilityCooldowns[ab.id] ?? 0) > 0) return;

    this.abilityCooldowns[ab.id] = ab.cooldown;
    if (ab.duration > 0) {
      this.abilityActives[ab.id] = ab.duration;
    }
    militaryAudio.playAbilityActivate();

    // Forward vector from camYaw
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);

    switch (ab.id) {
      case 'combat_stim':
        this.hp = Math.min(this.maxHp, this.hp + 45);
        this.stamina = this.maxStamina;
        this.pushRadio('COMBAT STIMULANT INJECTED — Fire rate & mobility boosted.');
        break;
      case 'assault_grenade':
        this.throwPlayerGrenade(140, 7.5);
        break;
      case 'tactical_armor':
      case 'protective_armor':
        this.armor = Math.min(this.maxArmor + 50, this.armor + 68);
        this.pushRadio('REACTIVE ARMOR PLATING REINFORCED.');
        break;
      case 'suppressive_fire':
        this.pushRadio('SUPPRESSIVE OVERDRIVE — Infinite cycling active.');
        break;
      case 'precision_focus':
        this.pushRadio('PRECISION FOCUS — Zero sway & +50% crit damage.');
        break;
      case 'recon_scan':
      case 'recon_drone':
      case 'enemy_detection':
        this.enemies.forEach((e) => {
          if (!e.dead) e.markedTimer = Math.max(e.markedTimer, ab.duration);
        });
        this.pushRadio('RECON SWEEP COMPLETE — All hostiles tagged on telemetry.');
        break;
      case 'multitarget_marking':
        this.enemies.forEach((e) => {
          if (!e.dead && e.position.distanceTo(this.playerPos) < 85) {
            e.markedTimer = ab.duration;
          }
        });
        this.pushRadio('MULTI-TARGET TELEMETRY LOCKED — +35% damage taken.');
        break;
      case 'camouflage':
      case 'optical_camouflage':
        this.pushRadio('OPTICAL CAMOUFLAGE ENGAGED — Hostile detection suppressed.');
        break;
      case 'deploy_turret': {
        const { group, head } = buildDeployableTurret();
        const pos = new THREE.Vector3(this.playerPos.x + fwdX * 2.2, 0, this.playerPos.z + fwdZ * 2.2);
        group.position.copy(pos);
        this.scene.add(group);
        this.turrets.push({ group, head, position: pos, life: ab.duration, fireCooldown: 0.25 });
        this.pushRadio('SENTRY TURRET DEPLOYED.');
        break;
      }
      case 'emp_device':
      case 'tactical_emp': {
        const radius = ab.id === 'tactical_emp' ? 28 : 20;
        this.enemies.forEach((e) => {
          if (!e.dead && e.position.distanceTo(this.playerPos) <= radius) {
            e.stunTimer = ab.duration;
            e.armor = Math.max(0, e.armor - 45);
          }
        });
        this.spawnExplosionParticles(this.playerPos.clone().setY(1.2), 0x38bdf8, 18);
        this.pushRadio('EMP DETONATED — Hostile optics & shields disrupted.');
        break;
      }
      case 'portable_cover': {
        const group = buildPortableCover();
        const px = this.playerPos.x + fwdX * 2.5;
        const pz = this.playerPos.z + fwdZ * 2.5;
        group.position.set(px, 0, pz);
        group.rotation.y = this.camYaw;
        this.scene.add(group);
        const box: ColliderBox = {
          minX: px - 1.5,
          maxX: px + 1.5,
          minZ: pz - 1.5,
          maxZ: pz + 1.5,
          maxY: 1.75,
          penetrable: false,
          materialKind: 'metal',
        };
        this.portableCovers.push(box);
        this.portableCoverGroups.push({ group, life: ab.duration });
        this.pushRadio('BALLISTIC BARRICADE DEPLOYED.');
        break;
      }
      case 'explosive_drone': {
        const dGroup = buildCompanionModel(CompanionType.COMBAT_DRONE);
        const pos = new THREE.Vector3(this.playerPos.x + fwdX * 1.4, 1.5, this.playerPos.z + fwdZ * 1.4);
        dGroup.position.copy(pos);
        this.scene.add(dGroup);
        const mult = this.save.operatorClass === OperatorClassId.ENGINEER ? 1.3 : 1.0;
        this.drones.push({ group: dGroup, position: pos, life: 7, damage: 175 * mult, radius: 7 * mult });
        this.pushRadio('SEEKER EXPLOSIVE DRONE LAUNCHED.');
        break;
      }
      case 'medical_drone':
        this.pushRadio('MEDICAL DRONE ONLINE — Continuous trauma repair active.');
        break;
      case 'healing_station': {
        const group = buildHealingStation();
        group.position.set(this.playerPos.x + fwdX * 1.5, 0, this.playerPos.z + fwdZ * 1.5);
        this.scene.add(group);
        this.healingZones.push({
          group,
          position: group.position.clone(),
          life: ab.duration,
          tickTimer: 0.4,
        });
        this.pushRadio('FIELD HEALING STATION DEPLOYED.');
        break;
      }
      case 'emergency_revival': {
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.85));
        this.armor = Math.min(this.maxArmor, this.armor + Math.round(this.maxArmor * 0.85));
        this.enemies.forEach((e) => {
          if (!e.dead && e.position.distanceTo(this.playerPos) < 9) {
            e.stunTimer = 3.5;
          }
        });
        this.spawnExplosionParticles(this.playerPos.clone().setY(1.0), 0x4ade80, 20);
        this.pushRadio('EMERGENCY DEFIBRILLATOR SURGE — Vitals restored.');
        break;
      }
    }
    this.emitHud();
  }

  private throwPlayerGrenade(baseDmg: number, radius: number): void {
    const mult = this.save.operatorClass === OperatorClassId.ENGINEER ? 1.3 : 1.0;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.5, metalness: 0.4 })
    );
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.85, radius, 24),
      new THREE.MeshBasicMaterial({ color: 0xe06d1b, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
    );
    ringMesh.rotation.x = -Math.PI / 2;

    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const start = this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0));
    mesh.position.copy(start);
    ringMesh.position.set(start.x, 0.06, start.z);
    this.scene.add(mesh, ringMesh);

    this.grenades.push({
      mesh,
      ringMesh,
      position: start,
      velocity: dir.multiplyScalar(22).add(new THREE.Vector3(0, 5.5, 0)),
      fuse: 1.5,
      radius: radius * mult,
      damage: baseDmg * mult,
      fromPlayer: true,
    });
  }

  private tryInteract(): void {
    if (!this.warzone) return;

    // 1. Check nearby unopened supply crate
    for (const crate of this.warzone.crates) {
      if (!crate.opened && crate.position.distanceTo(this.playerPos) < 3.4) {
        this.openSupplyCrate(crate);
        return;
      }
    }

    // 2. Check extraction point
    if (this.isExtractionReady() && this.warzone.extractPos.distanceTo(this.playerPos) < 4.5) {
      this.completeMission();
    }
  }

  private openSupplyCrate(crate: NonNullable<BuiltWarzone['crates']>[number]): void {
    crate.opened = true;
    crate.lid.rotation.x = -Math.PI * 0.45;
    crate.lid.position.y = 1.1;
    crate.lid.position.z = -0.35;
    crate.beacon.visible = false;

    this.missionCratesOpened += 1;
    const areaId = this.save.currentArea;
    const rarity = crate.rarity;
    const credits = RARITY_CONFIG[rarity].value + areaId * 12;
    const weaponParts = 4 + (rarity === LootRarity.LEGENDARY ? 10 : rarity === LootRarity.EPIC ? 7 : 3);
    const ballisticAlloys = rarity === LootRarity.COMMON ? 1 : 3;
    const tacticalElectronics = rarity === LootRarity.RARE || rarity === LootRarity.EPIC || rarity === LootRarity.LEGENDARY ? 2 : 1;

    this.missionCreditsEarned += credits;
    this.missionXpEarned += 45 + areaId * 4;
    this.slotReserve[this.save.activeSlotIndex] += 60;

    // Roll weapon drop
    const tplKeys = Object.keys(WEAPON_TEMPLATES);
    const pickedId = tplKeys[Math.floor(Math.random() * tplKeys.length)];
    const rolledRarity = rarity === LootRarity.COMMON ? rollLootRarity(areaId) : rarity;
    const weaponDrop: WeaponInstance = {
      uid: `loot_${pickedId}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      templateId: pickedId,
      rarity: rolledRarity,
      upgradeLevel: 1,
      attachments: {},
    };

    const attKeys = Object.keys(ATTACHMENTS).filter((id) => !this.save.unlockedAttachments.includes(id));
    const attachmentId = attKeys.length > 0 && Math.random() < 0.45 ? attKeys[Math.floor(Math.random() * attKeys.length)] : undefined;

    const label = `${RARITY_CONFIG[rolledRarity].label} ${WEAPON_TEMPLATES[pickedId].name}`;
    this.missionLootGained.push(label);
    if (attachmentId) this.missionLootGained.push(ATTACHMENTS[attachmentId].name);

    militaryAudio.playReload('complete');
    this.pushRadio(`SUPPLY CRATE SECURED: ${label} (+${credits} Credits).`);

    this.callbacks.onCrateLooted({
      rarity: rolledRarity,
      weapon: weaponDrop,
      attachmentId,
      armorPlates: 2,
      medkits: 1,
      credits,
      weaponParts,
      ballisticAlloys,
      tacticalElectronics,
    });
    this.emitHud();
  }

  private getEffectivePlayerWeaponStats(wep: WeaponInstance): WeaponStats {
    const base = computeWeaponStats(wep, this.save.level);
    const tpl = WEAPON_TEMPLATES[wep.templateId];
    const clsId = this.save.operatorClass;

    let dmg = base.damage;
    if (clsId === OperatorClassId.ASSAULT && tpl.category === WeaponCategory.ASSAULT_RIFLE) {
      dmg *= 1.18;
    }
    if ((this.abilityActives.combat_stim ?? 0) > 0) {
      base.fireRate = Math.round(base.fireRate * 1.25);
    }
    let crit = base.critMultiplier;
    if (clsId === OperatorClassId.SNIPER) crit += 0.3;
    if ((this.abilityActives.precision_focus ?? 0) > 0) crit += 0.5;
    if (this.save.commanderProtocolUnlocked) dmg *= 1.15;

    return {
      ...base,
      damage: Math.round(dmg),
      critMultiplier: Number(crit.toFixed(2)),
    };
  }

  private tryFireWeapon(isInitialClick: boolean): void {
    if (this.mode !== 'combat' || this.missionOutcome !== 'playing' || this.isReloading) return;
    if (this.fireCooldown > 0) return;

    const slot = this.save.activeSlotIndex;
    const wep = this.getWeaponBySlot(slot);
    const tpl = WEAPON_TEMPLATES[wep.templateId];
    const mode = this.slotFireMode[slot];

    if (!isInitialClick && mode !== FireMode.AUTO) return;

    const freeAmmo = (this.abilityActives.suppressive_fire ?? 0) > 0;
    if (!freeAmmo && this.slotAmmo[slot] <= 0) {
      this.startReload();
      return;
    }

    if (mode === FireMode.BURST && isInitialClick && this.burstRemaining <= 0) {
      this.burstRemaining = 2; // 1 now + 2 queued
      this.burstTimer = 0.065;
    }

    this.fireSingleRound(wep, tpl, freeAmmo);
  }

  private fireSingleRound(wep: WeaponInstance, tpl: (typeof WEAPON_TEMPLATES)[string], freeAmmo: boolean): void {
    const slot = this.save.activeSlotIndex;
    const stats = this.getEffectivePlayerWeaponStats(wep);

    if (!freeAmmo) {
      this.slotAmmo[slot] = Math.max(0, this.slotAmmo[slot] - 1);
    }
    this.missionShotsFired += 1;
    this.fireCooldown = 60 / stats.fireRate;

    const suppressed = isWeaponSuppressed(wep);
    militaryAudio.playGunshot(tpl.category, suppressed, 0, 0);

    // Muzzle flash
    if (this.playerRig) {
      this.playerRig.muzzlePoint.getWorldPosition(_v1);
      this.muzzleLight.position.copy(_v1);
      this.muzzleLight.intensity = suppressed ? 2.5 : 8.5;
    } else {
      _v1.copy(this.playerPos).add(new THREE.Vector3(0, 1.5, 0));
    }

    // Raycast from camera center for accurate third-person aiming convergence
    const rayDir = new THREE.Vector3();
    this.camera.getWorldDirection(rayDir);
    const aimPoint = this.camera.position.clone().addScaledVector(rayDir, 90);

    // Check closest collider or enemy along camera ray so close-range shots converge cleanly
    let minRayDist = 90;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const toE = _v2.copy(enemy.position).add(new THREE.Vector3(0, 1.15, 0)).sub(this.camera.position);
      const proj = toE.dot(rayDir);
      if (proj > 1.5 && proj < minRayDist) {
        const perpSq = toE.lengthSq() - proj * proj;
        if (perpSq < 0.72) {
          minRayDist = proj;
        }
      }
    }
    aimPoint.copy(this.camera.position).addScaledVector(rayDir, minRayDist);

    const pellets = tpl.pellets ?? 1;
    const baseSpreadRad = ((100 - stats.accuracy) * 0.0014 + this.currentSpread * 0.0025) * (this.isAds ? 0.35 : 1.0);

    for (let p = 0; p < pellets; p++) {
      const dir = aimPoint.clone().sub(_v1).normalize();
      dir.x += (Math.random() - 0.5) * baseSpreadRad;
      dir.y += (Math.random() - 0.5) * baseSpreadRad;
      dir.z += (Math.random() - 0.5) * baseSpreadRad;
      dir.normalize();

      const mesh = new THREE.Mesh(this.bulletGeo, this.bulletMatPlayer);
      mesh.position.copy(_v1);
      mesh.lookAt(_v1.clone().add(dir));
      this.scene.add(mesh);

      this.projectiles.push({
        mesh,
        position: _v1.clone(),
        velocity: dir.multiplyScalar(stats.bulletVelocity),
        fromPlayer: true,
        damage: stats.damage,
        critMult: stats.critMultiplier,
        penetration: tpl.penetration,
        explosiveRadius: tpl.explosiveRadius ?? 0,
        dropFactor: tpl.category === WeaponCategory.GRENADE_LAUNCHER ? 1.4 : 0.22,
        life: Math.min(2.6, stats.effectiveRange / Math.max(30, stats.bulletVelocity) + 0.6),
        penetratedOnce: false,
      });
    }

    // Recoil kick & spread bloom
    const kick = (stats.recoil / 100) * (this.isAds ? 0.022 : 0.032);
    this.recoilKick = Math.min(0.18, this.recoilKick + kick);
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - kick * 0.45, -0.58, 0.72);
    this.currentSpread = Math.min(8, this.currentSpread + stats.recoil * 0.035);

    if (!freeAmmo && this.slotAmmo[slot] === 0 && this.slotReserve[slot] > 0) {
      this.startReload();
    }
  }

  private pushRadio(msg: string): void {
    this.radioMessage = msg;
    this.radioTimer = 4.6;
    militaryAudio.playRadioChatter();
  }

  private isExtractionReady(): boolean {
    const aliveEnemies = this.enemies.some((e) => !e.dead);
    return !aliveEnemies && this.missionOutcome === 'playing';
  }

  private completeMission(): void {
    if (this.missionOutcome !== 'playing') return;
    this.missionOutcome = 'victory';
    if (document.pointerLockElement) document.exitPointerLock();

    const area = getWarzoneArea(this.save.currentArea);
    const completionXp = 160 + area.id * 22 + (this.missionBossDefeated ? 240 : 0);
    const completionCredits = 140 + area.id * 18;
    this.missionXpEarned += completionXp;
    this.missionCreditsEarned += completionCredits;

    this.callbacks.onMissionComplete({
      areaId: area.id,
      xpEarned: this.missionXpEarned,
      creditsEarned: this.missionCreditsEarned,
      kills: this.missionKills,
      headshots: this.missionHeadshots,
      bossDefeated: this.missionBossDefeated,
      cratesOpened: this.missionCratesOpened,
      shotsFired: this.missionShotsFired,
      lootGained: this.missionLootGained,
    });
    this.emitHud();
  }

  private startLoop(): void {
    const tick = (timestamp?: number) => {
      if (this.disposed) return;
      this.timer.update(timestamp);
      const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = requestAnimationFrame(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.updateEnvironmentAnimations(dt);

    if (this.mode === 'menu') {
      // Cinematic rotating camera over warzone for Main Menu background
      const t = this.timer.getElapsed() * 0.14;
      this.camera.position.set(Math.cos(t) * 44, 16, Math.sin(t) * 44);
      this.camera.lookAt(0, 3, -6);
      return;
    }

    if (this.mode === 'paused' || this.missionOutcome !== 'playing') {
      return;
    }

    this.updatePlayer(dt);
    this.updateAbilitiesAndCompanion(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateGrenades(dt);
    this.updateParticles(dt);

    // Spatial helicopter & distant battle ambience
    if (this.helicopter) {
      const dx = this.helicopter.group.position.x - this.playerPos.x;
      const dz = this.helicopter.group.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const pan = THREE.MathUtils.clamp(dx / 35, -1, 1);
      militaryAudio.updateAmbienceFrame(dt, pan, dist);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateEnvironmentAnimations(dt: number): void {
    const elapsed = this.timer.getElapsed();
    const area = getWarzoneArea(this.save.currentArea);

    // Helicopter patrol circle
    if (this.helicopter) {
      const hAng = elapsed * 0.25;
      this.helicopter.group.position.set(Math.cos(hAng) * 42, 30 + Math.sin(elapsed * 0.8) * 1.2, Math.sin(hAng) * 42);
      this.helicopter.group.rotation.y = -hAng;
      this.helicopter.mainRotor.rotation.y += dt * 26;
      this.helicopter.tailRotor.rotation.x += dt * 32;
    }

    if (this.warzone) {
      // Sweeping watchtower searchlights
      for (const wt of this.warzone.watchtowerHeads) {
        wt.head.rotation.y = wt.baseYaw + Math.sin(elapsed * 0.65 + wt.phase) * 0.85;
      }

      // Flickering burning vehicle fires & rising smoke
      for (const fl of this.warzone.fireLights) {
        fl.intensity = 3.5 + Math.sin(elapsed * 18 + fl.position.x) * 1.3 + Math.random() * 0.8;
      }
      if (Math.random() < dt * 7 && this.warzone.smokeAnchors.length > 0 && this.particles.length < 180) {
        const anchor = this.warzone.smokeAnchors[Math.floor(Math.random() * this.warzone.smokeAnchors.length)];
        this.spawnSmokePuff(anchor);
      }
    }

    // Dynamic day/night cycle
    if (this.save.settings.dayNightSpeed > 0 && area.biome !== 'underground_bunker') {
      this.dayNightTime += dt * 0.015 * this.save.settings.dayNightSpeed;
      const sunAngle = this.dayNightTime;
      this.sunLight.position.set(Math.cos(sunAngle) * 55, 38 + Math.sin(sunAngle) * 26, 28);
    }

    // Thunderstorm lightning flash
    if (area.weather === 'thunderstorm' && this.save.settings.weatherEffects) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 8 + Math.random() * 11;
        this.sunLight.intensity = 5.5;
        if (this.mode === 'combat') militaryAudio.playExplosion(0, 35);
      } else {
        this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, 1.55, 6, dt);
      }
    }

    // Rain / snow particles fall
    if (this.weatherPoints) {
      const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const fallSpeed = area.weather === 'snow' ? 4.5 : 22;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= fallSpeed * dt;
        if (arr[i + 1] < 0) {
          arr[i] = this.playerPos.x + (Math.random() - 0.5) * 90;
          arr[i + 1] = 24;
          arr[i + 2] = this.playerPos.z + (Math.random() - 0.5) * 90;
        }
      }
      attr.needsUpdate = true;
    }
  }

  private updatePlayer(dt: number): void {
    const cls = OPERATOR_CLASSES[this.save.operatorClass];

    // Keyboard fallback turn (Arrow keys)
    if (this.keys.has('ArrowLeft')) this.camYaw += 2.1 * dt;
    if (this.keys.has('ArrowRight')) this.camYaw -= 2.1 * dt;
    if (this.keys.has('ArrowUp')) this.camPitch = THREE.MathUtils.clamp(this.camPitch - 1.4 * dt, -0.58, 0.72);
    if (this.keys.has('ArrowDown')) this.camPitch = THREE.MathUtils.clamp(this.camPitch + 1.4 * dt, -0.58, 0.72);

    this.isAds = this.mouseDownRight || this.keys.has('ShiftRight');

    // Movement input relative to camera yaw
    let moveFwd = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW')) moveFwd += 1;
    if (this.keys.has('KeyS')) moveFwd -= 1;
    if (this.keys.has('KeyD')) moveRight += 1;
    if (this.keys.has('KeyA')) moveRight -= 1;

    const moving = moveFwd !== 0 || moveRight !== 0;
    const wantsSprint = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && moving && !this.isAds && this.stamina > 2;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    }

    let speed = cls.moveSpeed + (this.save.level - 1) * 0.015;
    if (this.save.operatorClass === OperatorClassId.RECON) speed *= 1.15;
    if ((this.abilityActives.combat_stim ?? 0) > 0) speed *= 1.24;
    if (wantsSprint) speed *= 1.42;
    if (this.isAds) speed *= 0.62;

    _camForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    _camRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();

    _v1.set(0, 0, 0);
    if (moving) {
      _v1.addScaledVector(_camForward, moveFwd).addScaledVector(_camRight, moveRight).normalize().multiplyScalar(speed);
    }

    // Horizontal step + collider resolution
    const nextX = this.playerPos.x + _v1.x * dt;
    const nextZ = this.playerPos.z + _v1.z * dt;
    const resolved = this.resolveCircleColliders(nextX, nextZ, 0.55);
    this.playerPos.x = resolved.x;
    this.playerPos.z = resolved.z;

    // Vertical gravity & jump
    if (!this.isGrounded) {
      this.playerVel.y -= 19.5 * dt;
      this.playerPos.y += this.playerVel.y * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVel.y = 0;
        this.isGrounded = true;
      }
    }

    // Medic passive HP regen
    if (this.save.operatorClass === OperatorClassId.MEDIC && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 3.0 * dt);
    }

    // Footstep cadence
    if (moving && this.isGrounded) {
      this.stepTimer -= dt * (wantsSprint ? 1.55 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.36;
        militaryAudio.playFootstep(wantsSprint);
      }
    }

    // Player model orientation & animation
    // Face aim direction smoothly
    const targetYaw = this.camYaw + Math.PI;
    let yawDiff = targetYaw - this.playerYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.playerYaw += yawDiff * Math.min(1, dt * 14);

    if (this.playerRig) {
      this.playerRig.group.position.copy(this.playerPos);
      this.playerRig.group.rotation.y = this.playerYaw;

      const t = this.timer.getElapsed() * (wantsSprint ? 13 : 8);
      const stride = moving ? (wantsSprint ? 0.65 : 0.42) : 0;
      this.playerRig.leftLeg.rotation.x = Math.sin(t) * stride;
      this.playerRig.rightLeg.rotation.x = -Math.sin(t) * stride;
      this.playerRig.upperBody.rotation.x = -this.camPitch * 0.45;
      this.playerRig.weaponMount.position.z = THREE.MathUtils.damp(this.playerRig.weaponMount.position.z, 0.34, 14, dt);

      // Optical camouflage opacity
      const cloaked = (this.abilityActives.optical_camouflage ?? 0) > 0 || (this.abilityActives.camouflage ?? 0) > 0;
      this.playerRig.bodyMaterials.forEach((m) => {
        m.transparent = cloaked;
        m.opacity = cloaked ? 0.32 : 1.0;
      });
    }

    // Weapon cooldowns, burst, reload & auto-fire
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 12, dt);
    this.currentSpread = THREE.MathUtils.damp(this.currentSpread, 0, 9, dt);
    this.muzzleLight.intensity = THREE.MathUtils.damp(this.muzzleLight.intensity, 0, 28, dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.4);

    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this.hitMarker = 'none';
    }

    if (this.radioTimer > 0) {
      this.radioTimer -= dt;
      if (this.radioTimer <= 0) this.radioMessage = null;
    }

    this.damageIndicators = this.damageIndicators
      .map((d) => ({ ...d, timer: d.timer - dt }))
      .filter((d) => d.timer > 0);

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const slot = this.save.activeSlotIndex;
        const wep = this.getWeaponBySlot(slot);
        const stats = this.getEffectivePlayerWeaponStats(wep);
        const needed = stats.magCapacity - this.slotAmmo[slot];
        const take = Math.min(needed, this.slotReserve[slot]);
        this.slotAmmo[slot] += take;
        this.slotReserve[slot] -= take;
        militaryAudio.playReload('complete');
      }
    } else {
      if (this.burstRemaining > 0) {
        this.burstTimer -= dt;
        if (this.burstTimer <= 0) {
          this.burstRemaining -= 1;
          this.burstTimer = 0.065;
          const wep = this.getActiveWeaponInstance();
          const tpl = WEAPON_TEMPLATES[wep.templateId];
          const freeAmmo = (this.abilityActives.suppressive_fire ?? 0) > 0;
          if (freeAmmo || this.slotAmmo[this.save.activeSlotIndex] > 0) {
            this.fireSingleRound(wep, tpl, freeAmmo);
          } else {
            this.burstRemaining = 0;
          }
        }
      } else if (this.mouseDownLeft) {
        this.tryFireWeapon(false);
      }
    }

    // Smooth Over-The-Shoulder Third-Person Camera + Sway + ADS Zoom
    const wep = this.getActiveWeaponInstance();
    const stats = this.getEffectivePlayerWeaponStats(wep);
    const adsZoom = getEffectiveAdsZoom(wep);
    const targetFov = this.isAds ? Math.max(20, 64 - adsZoom) : wantsSprint ? 69 : 64;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 11, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Subtle weapon sway during ADS (reduced for Sniper & Precision Focus)
    let swayAmp = this.isAds ? stats.weaponSway * 0.00018 : 0.0004;
    if (this.save.operatorClass === OperatorClassId.SNIPER) swayAmp *= 0.55;
    if ((this.abilityActives.precision_focus ?? 0) > 0) swayAmp = 0;
    const elapsed = this.timer.getElapsed();
    const swayX = Math.sin(elapsed * 1.9) * swayAmp;
    const swayY = Math.cos(elapsed * 2.5) * swayAmp;

    const shoulderOffset = this.isAds ? 0.52 : 0.72;
    const camHeight = this.isAds ? 1.58 : 1.72;
    const camDist = this.isAds ? 2.1 : 3.7;

    const effYaw = this.camYaw + swayX;
    const effPitch = this.camPitch + swayY;
    const cosP = Math.cos(effPitch);
    const sinP = Math.sin(effPitch);
    const sinY = Math.sin(effYaw);
    const cosY = Math.cos(effYaw);

    // Desired camera position behind & right of player shoulder
    const targetCamX = this.playerPos.x + cosY * shoulderOffset + sinY * cosP * camDist;
    const targetCamY = Math.max(0.6, this.playerPos.y + camHeight + sinP * camDist);
    const targetCamZ = this.playerPos.z - sinY * shoulderOffset + cosY * cosP * camDist;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 18, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 18, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 18, dt);

    // Look ahead along aim ray
    const lookX = this.playerPos.x + cosY * shoulderOffset - sinY * cosP * 24;
    const lookY = this.playerPos.y + camHeight - sinP * 24 + this.recoilKick * 3.5;
    const lookZ = this.playerPos.z - sinY * shoulderOffset - cosY * cosP * 24;
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  private updateAbilitiesAndCompanion(dt: number): void {
    Object.keys(this.abilityCooldowns).forEach((id) => {
      if (this.abilityCooldowns[id] > 0) {
        this.abilityCooldowns[id] = Math.max(0, this.abilityCooldowns[id] - dt);
      }
    });
    Object.keys(this.abilityActives).forEach((id) => {
      if (this.abilityActives[id] > 0) {
        this.abilityActives[id] = Math.max(0, this.abilityActives[id] - dt);
      }
    });

    // Medical Drone active heal
    if ((this.abilityActives.medical_drone ?? 0) > 0) {
      const mult = this.save.operatorClass === OperatorClassId.MEDIC ? 1.35 : 1.0;
      this.hp = Math.min(this.maxHp, this.hp + 10 * mult * dt);
    }

    // Healing zones
    for (let i = this.healingZones.length - 1; i >= 0; i--) {
      const hz = this.healingZones[i];
      hz.life -= dt;
      hz.tickTimer -= dt;
      if (hz.tickTimer <= 0) {
        hz.tickTimer = 0.5;
        if (hz.position.distanceTo(this.playerPos) <= 6.2) {
          this.hp = Math.min(this.maxHp, this.hp + 8);
        }
      }
      if (hz.life <= 0) {
        this.scene.remove(hz.group);
        this.healingZones.splice(i, 1);
      }
    }

    // Portable cover lifetimes
    for (let i = this.portableCoverGroups.length - 1; i >= 0; i--) {
      const pc = this.portableCoverGroups[i];
      pc.life -= dt;
      if (pc.life <= 0) {
        this.scene.remove(pc.group);
        this.portableCoverGroups.splice(i, 1);
        this.portableCovers.splice(i, 1);
      }
    }

    // Deployable Turrets
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      t.fireCooldown -= dt;
      const target = this.findNearestEnemy(t.position, 42);
      if (target) {
        const aimDir = _v1.copy(target.position).add(new THREE.Vector3(0, 1.1, 0)).sub(t.position);
        t.head.rotation.y = Math.atan2(aimDir.x, aimDir.z);
        if (t.fireCooldown <= 0) {
          t.fireCooldown = 0.16;
          this.spawnAllyTracer(t.position.clone().setY(1.05), aimDir.normalize(), 20);
          militaryAudio.playGunshot(WeaponCategory.SMG, false, 0.2, 6);
        }
      }
      if (t.life <= 0) {
        this.scene.remove(t.group);
        this.turrets.splice(i, 1);
      }
    }

    // Homing Explosive Drones
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i];
      d.life -= dt;
      const target = this.findNearestEnemy(d.position, 65);
      if (target) {
        const toTarget = _v1.copy(target.position).add(new THREE.Vector3(0, 1.1, 0)).sub(d.position);
        const dist = toTarget.length();
        toTarget.normalize();
        d.position.addScaledVector(toTarget, 17 * dt);
        d.group.position.copy(d.position);
        d.group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
        if (dist < 1.8 || d.life <= 0) {
          this.detonateExplosion(d.position, d.radius, d.damage, true);
          this.scene.remove(d.group);
          this.drones.splice(i, 1);
          continue;
        }
      } else if (d.life <= 0) {
        this.scene.remove(d.group);
        this.drones.splice(i, 1);
      }
    }

    // Companion AI (Level 50+)
    if (this.companionGroup && this.save.companion) {
      const followTarget = _v1.set(
        this.playerPos.x + Math.cos(this.playerYaw) * 2.2,
        0,
        this.playerPos.z - Math.sin(this.playerYaw) * 2.2
      );
      this.companionPos.lerp(followTarget, Math.min(1, dt * 3.8));
      this.companionGroup.position.copy(this.companionPos);
      this.companionGroup.rotation.y = this.playerYaw;

      this.companionCooldown -= dt;
      if (this.companionCooldown <= 0) {
        if (this.save.companion === CompanionType.COMBAT_DRONE) {
          const target = this.findNearestEnemy(this.companionPos, 40);
          if (target) {
            this.companionCooldown = 0.45;
            const dir = target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(this.companionPos.clone().setY(1.8)).normalize();
            this.spawnAllyTracer(this.companionPos.clone().setY(1.8), dir, 22);
          }
        } else if (this.save.companion === CompanionType.RECON_DOG) {
          this.companionCooldown = 3.0;
          this.enemies.forEach((e) => {
            if (!e.dead && e.position.distanceTo(this.playerPos) < 42) e.markedTimer = Math.max(e.markedTimer, 3.5);
          });
        } else if (this.save.companion === CompanionType.SUPPORT_ROBOT) {
          this.companionCooldown = 2.0;
          this.hp = Math.min(this.maxHp, this.hp + 6);
          this.slotReserve[this.save.activeSlotIndex] += 4;
        }
      }
    }
  }

  private spawnAllyTracer(origin: THREE.Vector3, dir: THREE.Vector3, damage: number): void {
    const mesh = new THREE.Mesh(this.bulletGeo, this.bulletMatPlayer);
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(dir));
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      position: origin,
      velocity: dir.multiplyScalar(195),
      fromPlayer: true,
      damage,
      critMult: 1.25,
      penetration: 0.3,
      explosiveRadius: 0,
      dropFactor: 0.1,
      life: 0.8,
      penetratedOnce: false,
    });
  }

  private findNearestEnemy(from: THREE.Vector3, maxRange: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = e.position.distanceTo(from);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private updateEnemies(dt: number): void {
    const area = getWarzoneArea(this.save.currentArea);
    const faction = FACTIONS[area.faction];
    const cloaked = (this.abilityActives.optical_camouflage ?? 0) > 0 || (this.abilityActives.camouflage ?? 0) > 0;
    let sightRange = cloaked ? 10 : 48;
    if (this.save.operatorClass === OperatorClassId.RECON) sightRange *= 0.65;

    let anyAlert = false;
    let anyBossCombat = false;

    for (const e of this.enemies) {
      if (e.dead) continue;

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        if (e.hitFlashTimer <= 0) {
          e.rig.bodyMaterials[0].emissive.setHex(0x000000);
        }
      }
      if (e.markedTimer > 0) e.markedTimer -= dt;
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      const toPlayer = _v1.copy(this.playerPos).sub(e.position);
      const dist = toPlayer.length();
      const hasLineOfSight = dist < sightRange && this.hasLineOfSight(e.position, this.playerPos);

      if (hasLineOfSight && e.aiState === 'patrol') {
        e.aiState = e.role === 'flanker' ? 'flank' : e.role === 'heavy' ? 'suppress' : 'cover';
        e.stateTimer = 2.5 + Math.random() * 2;
      }

      if (e.aiState !== 'patrol') {
        anyAlert = true;
        if (e.isBoss) anyBossCombat = true;
      }

      // Boss multi-phase mechanics
      if (e.isBoss && e.totalPhases > 1) {
        const hpRatio = e.hp / e.maxHp;
        const targetPhase = e.totalPhases === 3 ? (hpRatio < 0.34 ? 3 : hpRatio < 0.67 ? 2 : 1) : hpRatio < 0.5 ? 2 : 1;
        if (targetPhase > e.bossPhase) {
          e.bossPhase = targetPhase;
          e.armor = Math.min(e.maxArmor, e.armor + Math.round(e.maxArmor * 0.55));
          e.grenadeCooldown = 0.5;
          militaryAudio.playWarningSiren();
          this.pushRadio(`WARNING: ${e.bossName} entered PHASE ${e.bossPhase} — Armor surged!`);
        }
      }

      // Reload state
      if (e.aiState === 'reload') {
        e.reloadTimer -= dt;
        if (e.reloadTimer <= 0) {
          e.magAmmo = e.isBoss ? 50 : 24;
          e.aiState = 'cover';
        }
        continue;
      }

      e.stateTimer -= dt;
      if (e.stateTimer <= 0 && e.aiState !== 'patrol') {
        e.stateTimer = 2.2 + Math.random() * 2.2;
        if (e.hp < e.maxHp * 0.25 && !e.isBoss && Math.random() < 0.55) {
          e.aiState = 'retreat';
        } else if (Math.random() < faction.flankTendency) {
          e.aiState = 'flank';
          e.flankSign *= -1;
        } else if (Math.random() < faction.coverDiscipline) {
          e.aiState = 'cover';
        } else {
          e.aiState = 'suppress';
        }
      }

      // Desired movement vector
      _v2.set(0, 0, 0);
      let moveSpeed = e.role === 'flanker' ? 5.2 : e.role === 'heavy' ? 3.2 : 4.2;

      if (e.aiState === 'patrol') {
        moveSpeed = 2.1;
        const toPatrol = _v3.copy(e.patrolTarget).sub(e.position);
        if (toPatrol.length() < 1.5) {
          e.patrolTarget.set(
            e.patrolAnchor.x + (Math.random() - 0.5) * 16,
            0,
            e.patrolAnchor.z + (Math.random() - 0.5) * 16
          );
        } else {
          _v2.copy(toPatrol).normalize();
        }
      } else if (e.aiState === 'flank') {
        const dir = toPlayer.clone().normalize();
        const perp = new THREE.Vector3(-dir.z * e.flankSign, 0, dir.x * e.flankSign);
        _v2.copy(perp).addScaledVector(dir, dist > 20 ? 0.55 : -0.15).normalize();
      } else if (e.aiState === 'retreat') {
        _v2.copy(toPlayer).normalize().negate();
      } else if (e.aiState === 'cover') {
        if (dist > 26) _v2.copy(toPlayer).normalize();
        else if (dist < 11) _v2.copy(toPlayer).normalize().negate();
        else {
          // Strafe behind nearest cover
          _v2.set(-toPlayer.z * e.flankSign, 0, toPlayer.x * e.flankSign).normalize().multiplyScalar(0.55);
        }
      } else if (e.aiState === 'suppress') {
        if (dist > 22) _v2.copy(toPlayer).normalize().multiplyScalar(0.5);
      }

      if (_v2.lengthSq() > 0.01) {
        const nx = e.position.x + _v2.x * moveSpeed * dt;
        const nz = e.position.z + _v2.z * moveSpeed * dt;
        const res = this.resolveCircleColliders(nx, nz, 0.55);
        e.position.x = res.x;
        e.position.z = res.z;
      }

      // Face player when alert, else movement dir
      const lookVec = e.aiState === 'patrol' && _v2.lengthSq() > 0.01 ? _v2 : toPlayer;
      const targetYaw = Math.atan2(lookVec.x, lookVec.z);
      let yDiff = targetYaw - e.yaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      e.yaw += yDiff * Math.min(1, dt * 8);

      e.rig.group.position.copy(e.position);
      e.rig.group.rotation.y = e.yaw;
      const moving = _v2.lengthSq() > 0.05;
      const stride = moving ? 0.45 : 0;
      const animT = this.timer.getElapsed() * 8 + e.position.x;
      e.rig.leftLeg.rotation.x = Math.sin(animT) * stride;
      e.rig.rightLeg.rotation.x = -Math.sin(animT) * stride;

      // Enemy Firing & Grenades
      if (e.aiState !== 'patrol' && hasLineOfSight) {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0) {
          if (e.magAmmo <= 0) {
            e.aiState = 'reload';
            e.reloadTimer = 1.9;
          } else {
            e.magAmmo -= 1;
            e.fireCooldown = e.role === 'heavy' ? 0.19 : e.role === 'marksman' ? 1.45 : e.isBoss ? 0.24 : 0.48;
            this.fireEnemyRound(e);
          }
        }

        e.grenadeCooldown -= dt;
        if (e.grenadeCooldown <= 0 && dist < 34 && dist > 9 && (e.isBoss || Math.random() < faction.aggression * 0.45)) {
          e.grenadeCooldown = e.isBoss ? 7.5 : 14;
          this.throwEnemyGrenade(e);
        }
      }
    }

    militaryAudio.setCombatState(anyAlert, anyBossCombat);
  }

  private fireEnemyRound(e: EnemyEntity): void {
    e.rig.muzzlePoint.getWorldPosition(_v1);
    const targetPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.15, 0));
    const dir = targetPos.sub(_v1).normalize();
    const inaccuracy = e.role === 'marksman' ? 0.02 : e.isBoss ? 0.045 : 0.075;
    dir.x += (Math.random() - 0.5) * inaccuracy;
    dir.y += (Math.random() - 0.5) * inaccuracy;
    dir.z += (Math.random() - 0.5) * inaccuracy;
    dir.normalize();

    const mesh = new THREE.Mesh(this.bulletGeo, this.bulletMatEnemy);
    mesh.position.copy(_v1);
    mesh.lookAt(_v1.clone().add(dir));
    this.scene.add(mesh);

    const dmgScale = 1 + (this.save.currentArea - 1) * 0.06;
    const baseDmg = e.role === 'marksman' ? 22 : e.isBoss ? 18 : 9;

    this.projectiles.push({
      mesh,
      position: _v1.clone(),
      velocity: dir.multiplyScalar(115),
      fromPlayer: false,
      damage: Math.round(baseDmg * dmgScale),
      critMult: 1,
      penetration: 0.1,
      explosiveRadius: 0,
      dropFactor: 0.08,
      life: 1.6,
      penetratedOnce: false,
    });

    const pan = THREE.MathUtils.clamp((e.position.x - this.playerPos.x) / 25, -1, 1);
    militaryAudio.playGunshot(
      e.role === 'marksman' ? WeaponCategory.SNIPER_RIFLE : e.role === 'heavy' ? WeaponCategory.LMG : WeaponCategory.ASSAULT_RIFLE,
      false,
      pan,
      e.position.distanceTo(this.playerPos)
    );
  }

  private throwEnemyGrenade(e: EnemyEntity): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd93829, emissive: 0x991b1b, emissiveIntensity: 1.5 })
    );
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xd93829, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ringMesh.rotation.x = -Math.PI / 2;

    const start = e.position.clone().add(new THREE.Vector3(0, 1.5, 0));
    const toP = this.playerPos.clone().sub(e.position);
    const dist = Math.max(4, toP.length());
    const vel = toP.normalize().multiplyScalar(Math.min(20, dist * 0.72)).add(new THREE.Vector3(0, 6.2, 0));

    mesh.position.copy(start);
    ringMesh.position.set(this.playerPos.x, 0.06, this.playerPos.z);
    this.scene.add(mesh, ringMesh);

    this.grenades.push({
      mesh,
      ringMesh,
      position: start,
      velocity: vel,
      fuse: 1.85,
      radius: 5.0,
      damage: 36 + this.save.currentArea * 1.2,
      fromPlayer: false,
    });
    this.pushRadio('INCOMING HOSTILE GRENADE — EVADE!');
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.velocity.y -= 9.8 * p.dropFactor * dt;

      const step = _v1.copy(p.velocity).multiplyScalar(dt);
      const nextPos = _v2.copy(p.position).add(step);

      // Ground hit
      if (nextPos.y <= 0.05) {
        if (p.explosiveRadius > 0) {
          this.detonateExplosion(nextPos, p.explosiveRadius, p.damage, p.fromPlayer);
        } else {
          this.spawnSparkParticles(nextPos, 0xc2b280, 4);
        }
        this.removeProjectile(i);
        continue;
      }

      // Cover collider hit
      const hitCol = this.checkPointCollider(nextPos);
      if (hitCol) {
        if (p.explosiveRadius > 0) {
          this.detonateExplosion(nextPos, p.explosiveRadius, p.damage, p.fromPlayer);
          this.removeProjectile(i);
          continue;
        }
        this.spawnSparkParticles(nextPos, hitCol.materialKind === 'metal' ? 0xffbb55 : 0xaaaaaa, 5);
        militaryAudio.playImpact(hitCol.materialKind, 0, nextPos.distanceTo(this.playerPos));

        // Penetration through light cover for high-penetration rifles
        if (hitCol.penetrable && p.penetration >= 0.65 && !p.penetratedOnce) {
          p.penetratedOnce = true;
          p.damage *= 0.68;
        } else {
          this.removeProjectile(i);
          continue;
        }
      }

      // Actor hit detection
      let hitActor = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.dead) continue;
          const hitRadius = e.isBoss ? 0.92 : 0.65;
          const heightCap = e.isBoss ? 2.35 : 1.85;
          const dx = nextPos.x - e.position.x;
          const dz = nextPos.z - e.position.z;
          if (dx * dx + dz * dz <= hitRadius * hitRadius && nextPos.y >= e.position.y && nextPos.y <= e.position.y + heightCap) {
            if (p.explosiveRadius > 0) {
              this.detonateExplosion(nextPos, p.explosiveRadius, p.damage, true);
            } else {
              const isHeadshot = nextPos.y >= e.position.y + (e.isBoss ? 1.82 : 1.44);
              this.applyDamageToEnemy(e, p.damage, isHeadshot, p.critMult, p.penetration);
            }
            hitActor = true;
            break;
          }
        }
      } else {
        const dx = nextPos.x - this.playerPos.x;
        const dz = nextPos.z - this.playerPos.z;
        if (dx * dx + dz * dz <= 0.45 * 0.45 && nextPos.y >= this.playerPos.y && nextPos.y <= this.playerPos.y + 1.78) {
          this.applyDamageToPlayer(p.damage, p.position);
          hitActor = true;
        }
      }

      if (hitActor || p.life <= 0) {
        this.removeProjectile(i);
        continue;
      }

      p.position.copy(nextPos);
      p.mesh.position.copy(nextPos);
    }
  }

  private removeProjectile(index: number): void {
    const p = this.projectiles[index];
    this.scene.remove(p.mesh);
    this.projectiles.splice(index, 1);
  }

  private applyDamageToEnemy(
    e: EnemyEntity,
    rawDamage: number,
    isHeadshot: boolean,
    critMult: number,
    penetration: number
  ): void {
    let dmg = isHeadshot ? rawDamage * critMult : rawDamage;
    if (e.markedTimer > 0) dmg *= 1.35;

    // Alert enemy immediately when shot
    if (e.aiState === 'patrol') e.aiState = 'cover';

    if (e.armor > 0) {
      const bleedThrough = dmg * penetration * 0.6;
      const armorAbsorb = Math.min(e.armor, dmg * (1 - penetration * 0.5));
      e.armor -= armorAbsorb;
      e.hp -= Math.max(bleedThrough, dmg - armorAbsorb);
    } else {
      e.hp -= dmg;
    }

    e.hitFlashTimer = 0.1;
    e.rig.bodyMaterials[0].emissive.setHex(0x662211);
    this.spawnSparkParticles(e.position.clone().setY(isHeadshot ? 1.6 : 1.1), 0xd93829, 5);

    const pan = THREE.MathUtils.clamp((e.position.x - this.playerPos.x) / 25, -1, 1);
    const dist = e.position.distanceTo(this.playerPos);

    if (e.hp <= 0) {
      e.hp = 0;
      e.dead = true;
      this.scene.remove(e.rig.group);
      this.missionKills += 1;
      if (isHeadshot) this.missionHeadshots += 1;
      if (e.isBoss) this.missionBossDefeated = true;

      const xpGain = (e.isBoss ? 180 : 32) + this.save.currentArea * 3 + (isHeadshot ? 10 : 0);
      this.missionXpEarned += xpGain;
      this.missionCreditsEarned += e.isBoss ? 140 : 18 + Math.floor(this.save.currentArea * 1.5);

      this.hitMarker = 'kill';
      this.hitMarkerTimer = 0.28;
      militaryAudio.playImpact(isHeadshot ? 'headshot' : 'hit', pan, dist);

      if (this.isExtractionReady()) {
        this.pushRadio('ALL HOSTILES NEUTRALIZED — Proceed to Orange Extraction Beacon [E].');
      }
    } else {
      this.hitMarker = isHeadshot ? 'crit' : 'body';
      this.hitMarkerTimer = 0.18;
      militaryAudio.playImpact(isHeadshot ? 'headshot' : 'hit', pan, dist);
    }
  }

  private applyDamageToPlayer(rawDamage: number, sourcePos: THREE.Vector3): void {
    let dmg = rawDamage;
    if ((this.abilityActives.tactical_armor ?? 0) > 0) dmg *= 0.7;

    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, dmg * 0.72);
      this.armor -= absorbed;
      dmg -= absorbed;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.damageFlash = 0.75;

    const toSource = _v3.copy(sourcePos).sub(this.playerPos);
    const angleWorld = Math.atan2(toSource.x, toSource.z);
    const relAngle = angleWorld - this.camYaw;
    this.damageIndicators.push({ angleRad: relAngle, timer: 1.2 });

    if (this.hp <= 0 && this.missionOutcome === 'playing') {
      this.missionOutcome = 'kia';
      if (document.pointerLockElement) document.exitPointerLock();
      militaryAudio.playExplosion(0, 2);
      this.callbacks.onPlayerKia();
      this.emitHud();
    }
  }

  private updateGrenades(dt: number): void {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.velocity.y -= 15.5 * dt;
      g.position.addScaledVector(g.velocity, dt);
      if (g.position.y < 0.14) {
        g.position.y = 0.14;
        g.velocity.y *= -0.35;
        g.velocity.x *= 0.6;
        g.velocity.z *= 0.6;
      }
      g.mesh.position.copy(g.position);
      g.ringMesh.position.set(g.position.x, 0.06, g.position.z);

      if (g.fuse <= 0) {
        this.detonateExplosion(g.position, g.radius, g.damage, g.fromPlayer);
        this.scene.remove(g.mesh);
        this.scene.remove(g.ringMesh);
        this.grenades.splice(i, 1);
      }
    }
  }

  private detonateExplosion(pos: THREE.Vector3, radius: number, maxDamage: number, fromPlayer: boolean): void {
    const pan = THREE.MathUtils.clamp((pos.x - this.playerPos.x) / 25, -1, 1);
    militaryAudio.playExplosion(pan, pos.distanceTo(this.playerPos));
    this.spawnExplosionParticles(pos, 0xff6a1a, 24);

    if (fromPlayer) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = e.position.distanceTo(pos);
        if (d <= radius) {
          const falloff = 1 - (d / radius) * 0.65;
          this.applyDamageToEnemy(e, maxDamage * falloff, false, 1.0, 0.6);
        }
      }
    } else {
      const d = this.playerPos.distanceTo(pos);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.65;
        this.applyDamageToPlayer(maxDamage * falloff, pos);
      }
    }
  }

  private spawnSparkParticles(pos: THREE.Vector3, colorHex: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8),
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        gravity: 16,
        growRate: -1.2,
      });
    }
  }

  private spawnExplosionParticles(pos: THREE.Vector3, colorHex: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(0.5);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 14, 3 + Math.random() * 10, (Math.random() - 0.5) * 14),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 4,
        growRate: 2.2,
      });
    }
  }

  private spawnSmokePuff(pos: THREE.Vector3): void {
    const mat = new THREE.MeshStandardMaterial({ color: 0x26282a, transparent: true, opacity: 0.55, roughness: 1 });
    const mesh = new THREE.Mesh(this.smokeGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(0.75);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      velocity: new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.4),
      life: 1.9,
      maxLife: 1.9,
      gravity: -0.4,
      growRate: 0.9,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.velocity.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      const s = Math.max(0.05, p.mesh.scale.x + p.growRate * dt);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private resolveCircleColliders(x: number, z: number, radius: number): { x: number; z: number } {
    let rx = x;
    let rz = z;
    if (!this.warzone) return { x: rx, z: rz };

    const bound = this.warzone.arenaRadius - 2;
    const distSq = rx * rx + rz * rz;
    if (distSq > bound * bound) {
      const inv = bound / Math.sqrt(distSq);
      rx *= inv;
      rz *= inv;
    }

    const allBoxes = [...this.warzone.colliders, ...this.portableCovers];
    for (const c of allBoxes) {
      const closestX = THREE.MathUtils.clamp(rx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, c.minZ, c.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = radius - d;
          rx += (dx / d) * push;
          rz += (dz / d) * push;
        } else {
          rx += radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  private checkPointCollider(pos: THREE.Vector3): ColliderBox | null {
    if (!this.warzone) return null;
    const allBoxes = [...this.warzone.colliders, ...this.portableCovers];
    for (const c of allBoxes) {
      if (pos.x >= c.minX && pos.x <= c.maxX && pos.z >= c.minZ && pos.z <= c.maxZ && pos.y <= c.maxY) {
        return c;
      }
    }
    return null;
  }

  private hasLineOfSight(a: THREE.Vector3, b: THREE.Vector3): boolean {
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      _v4.set(
        THREE.MathUtils.lerp(a.x, b.x, t),
        1.15,
        THREE.MathUtils.lerp(a.z, b.z, t)
      );
      const col = this.checkPointCollider(_v4);
      if (col && col.maxY > 1.35) return false;
    }
    return true;
  }

  public emitHud(): void {
    const area = getWarzoneArea(this.save.currentArea);
    const faction = FACTIONS[area.faction];
    const cls = OPERATOR_CLASSES[this.save.operatorClass];
    const slot = this.save.activeSlotIndex;
    const wep = this.getWeaponBySlot(slot);
    const tpl = WEAPON_TEMPLATES[wep.templateId];

    const aliveEnemies = this.enemies.filter((e) => !e.dead);
    const boss = aliveEnemies.find((e) => e.isBoss) ?? null;
    const anyCombat = aliveEnemies.some((e) => e.aiState !== 'patrol');
    const extractionReady = aliveEnemies.length === 0 && this.missionOutcome === 'playing';

    let alertState = EnemyAlertState.CLEAR;
    if (boss && boss.aiState !== 'patrol') alertState = EnemyAlertState.BOSS_ENGAGED;
    else if (anyCombat) alertState = EnemyAlertState.COMBAT;
    else if (aliveEnemies.length > 0) alertState = EnemyAlertState.CAUTION;

    // Interaction prompt
    let interactionPrompt: string | null = null;
    if (this.warzone) {
      const nearCrate = this.warzone.crates.find((c) => !c.opened && c.position.distanceTo(this.playerPos) < 3.4);
      if (nearCrate) {
        interactionPrompt = `[E] OPEN ${RARITY_CONFIG[nearCrate.rarity].label.toUpperCase()} SUPPLY CRATE`;
      } else if (extractionReady && this.warzone.extractPos.distanceTo(this.playerPos) < 4.5) {
        interactionPrompt = '[E] EXTRACT TO NEXT WARZONE';
      }
    }

    const objectiveText = extractionReady
      ? 'Reach the Orange Extraction Beacon and press [E]'
      : boss
        ? `Neutralize ${boss.bossName} and remaining squad (${aliveEnemies.length} hostiles)`
        : `Eliminate hostile forces (${aliveEnemies.length}/${area.enemyCount} remaining)`;

    const snapshot: HudSnapshot = {
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      level: this.save.level,
      xp: this.save.xp + this.missionXpEarned,
      xpToNext: xpForNextLevel(this.save.level),
      areaId: area.id,
      areaName: area.name,
      biomeLabel: BIOME_LABELS[area.biome],
      factionName: faction.name,
      timeLabel: area.timeOfDay.toUpperCase(),
      weatherLabel: area.weather.toUpperCase(),
      alertState,
      objectiveText,
      secondaryObjectives: [
        { text: `Eliminate hostiles (${this.missionKills}/${area.enemyCount})`, done: aliveEnemies.length === 0 },
        { text: `Supply Crates (${this.missionCratesOpened}/${area.crateCount})`, done: this.missionCratesOpened >= area.crateCount },
        { text: 'Extract from sector', done: this.missionOutcome === 'victory' },
      ],
      enemiesRemaining: aliveEnemies.length,
      enemiesTotal: area.enemyCount + (area.isMilestoneBoss ? 1 : 0),
      cratesOpened: this.missionCratesOpened,
      cratesTotal: area.crateCount,
      extractionReady,
      interactionPrompt,
      weaponName: tpl.name,
      weaponRarity: wep.rarity,
      weaponCategory: tpl.category,
      fireMode: this.slotFireMode[slot],
      magAmmo: this.slotAmmo[slot],
      magCapacity: this.getEffectivePlayerWeaponStats(wep).magCapacity,
      reserveAmmo: this.slotReserve[slot],
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - this.reloadTimer / this.reloadTotal : 0,
      isAds: this.isAds,
      crosshairSpread: this.currentSpread,
      hitMarker: this.hitMarker,
      damageFlash: this.damageFlash,
      damageIndicators: this.damageIndicators.map((d) => ({ angleRad: d.angleRad, intensity: Math.min(1, d.timer) })),
      abilities: cls.abilities.map((ab) => ({
        id: ab.id,
        keyBind: ab.keyBind,
        name: ab.name,
        cooldownRemaining: Number((this.abilityCooldowns[ab.id] ?? 0).toFixed(1)),
        cooldownTotal: ab.cooldown,
        activeRemaining: Number((this.abilityActives[ab.id] ?? 0).toFixed(1)),
      })),
      armorPlates: this.save.armorPlates,
      medkits: this.save.medkits,
      companionStatus: this.save.companion ? this.save.companion.replace('_', ' ').toUpperCase() : null,
      boss: boss
        ? {
            name: boss.bossName ?? 'COMMANDER',
            title: boss.bossTitle ?? 'Hostile Leader',
            hp: Math.round(boss.hp),
            maxHp: boss.maxHp,
            phase: boss.bossPhase,
            totalPhases: boss.totalPhases,
          }
        : null,
      radioMessage: this.radioMessage,
      minimap: {
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.camYaw,
        enemies: aliveEnemies.map((e) => ({
          x: e.position.x,
          z: e.position.z,
          alert: e.aiState !== 'patrol' || e.markedTimer > 0,
          isBoss: e.isBoss,
        })),
        crates: (this.warzone?.crates ?? []).map((c) => ({ x: c.position.x, z: c.position.z, opened: c.opened })),
        allies: [
          ...(this.companionGroup ? [{ x: this.companionPos.x, z: this.companionPos.z, kind: 'companion' }] : []),
          ...this.turrets.map((t) => ({ x: t.position.x, z: t.position.z, kind: 'turret' })),
        ],
        extract: this.warzone ? { x: this.warzone.extractPos.x, z: this.warzone.extractPos.z, active: extractionReady } : null,
        coverBoxes: (this.warzone?.colliders ?? []).slice(0, 26).map((c) => ({
          x: (c.minX + c.maxX) / 2,
          z: (c.minZ + c.maxZ) / 2,
          w: c.maxX - c.minX,
          d: c.maxZ - c.minZ,
        })),
      },
      pointerLocked: this.pointerLocked,
      missionOutcome: this.missionOutcome,
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.timer.dispose();
    militaryAudio.stopAmbience();

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onCanvasMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
