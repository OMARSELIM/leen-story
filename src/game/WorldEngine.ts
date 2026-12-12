import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BEHAVIOR_ENCOUNTERS, STAGES, WORLD_COLLECTIBLES, ZONE_SPAWN_POSITIONS } from '../data/stages';
import { GameScreen, NearbyInteraction, OutfitItem, ZoneId } from '../types/game';
import { applyOutfitToRig, buildWorldScene, createNoorCharacter, NoorRig, WorldRefs } from './models';
import { createContactShadowTexture } from './textures';
import { soundEngine } from '../audio/soundEngine';

export interface EngineCallbacks {
  onZoneChange: (zone: ZoneId) => void;
  onNearbyChange: (nearby: NearbyInteraction | null) => void;
  onInteract: (nearby: NearbyInteraction) => void;
  onTogglePause: () => void;
  onContextLost: () => void;
}

interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Pre-allocated math helpers outside the render loop (zero per-frame GC)
const _moveDir = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();

const COLLIDERS: BoxCollider[] = [
  // Expanded 4-Room Home outer walls (back z = -8.5, left x = -27.6)
  { minX: -28.0, maxX: -10.4, minZ: -8.8, maxZ: -8.1 },
  { minX: -28.0, maxX: -27.2, minZ: -8.8, maxZ: 4.5 },
  // Low interior room divider walls (with wide doorways)
  { minX: -19.25, maxX: -18.75, minZ: -4.2, maxZ: -0.2 },
  { minX: -27.4, maxX: -24.6, minZ: -2.25, maxZ: -1.75 },
  { minX: -21.2, maxX: -16.8, minZ: -2.25, maxZ: -1.75 },
  { minX: -13.2, maxX: -10.8, minZ: -2.25, maxZ: -1.75 },
  // Room 1: Bed & Study Desk
  { minX: -26.7, maxX: -24.9, minZ: -8.1, maxZ: -5.3 },
  { minX: -22.2, maxX: -20.2, minZ: -7.7, maxZ: -6.1 },
  // Room 2: Kitchen Counter & Dining Table
  { minX: -17.0, maxX: -12.2, minZ: -8.3, maxZ: -6.8 },
  { minX: -15.6, maxX: -13.6, minZ: -5.8, maxZ: -3.8 },
  // Room 3: Ablution Station & Hadith Rehal Bookstand
  { minX: -27.2, maxX: -25.7, minZ: -1.3, maxZ: 0.3 },
  { minX: -22.0, maxX: -21.0, minZ: 2.35, maxZ: 3.15 },
  // Room 4: Playroom Tent, Sofa & Block Castle
  { minX: -18.2, maxX: -16.4, minZ: 1.6, maxZ: 3.4 },
  { minX: -12.1, maxX: -11.0, minZ: -1.4, maxZ: 0.4 },
  { minX: -17.8, maxX: -17.0, minZ: -0.9, maxZ: -0.1 },
  // Fountain & Garden Bench
  { minX: -1.1, maxX: 1.1, minZ: -3.6, maxZ: -1.4 },
  { minX: -3.4, maxX: -1.4, minZ: -3.1, maxZ: -2.1 },
  // School back wall & right wall
  { minX: 10.6, maxX: 24.5, minZ: -6.2, maxZ: -5.3 },
  { minX: 23.7, maxX: 24.6, minZ: -6.2, maxZ: 4.2 },
  // Bookshelf & Student desks/chairs & Reading chairs & Podium & Word Puzzle Table/chairs
  { minX: 12.1, maxX: 14.9, minZ: -5.4, maxZ: -4.7 },
  { minX: 11.6, maxX: 12.5, minZ: -4.2, maxZ: -3.3 },
  { minX: 11.6, maxX: 12.5, minZ: -2.4, maxZ: -1.6 },
  { minX: 16.5, maxX: 17.9, minZ: -2.6, maxZ: -1.3 },
  { minX: 18.3, maxX: 19.7, minZ: -2.6, maxZ: -1.3 },
  { minX: 16.5, maxX: 17.9, minZ: -0.6, maxZ: 0.7 },
  { minX: 18.3, maxX: 19.7, minZ: -0.6, maxZ: 0.7 },
  { minX: 20.5, maxX: 22.5, minZ: -3.8, maxZ: -1.8 },
  { minX: 21.8, maxX: 23.7, minZ: 1.3, maxZ: 2.8 },
];

export class WorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private noor: NoorRig;
  private worldRefs: WorldRefs;
  private clock = new THREE.Clock();

  private frameId = 0;
  private disposed = false;
  private screenMode: GameScreen = 'title';
  private modalOpen = false;

  private heldKeys = new Set<string>();
  private virtualInput = new THREE.Vector2(0, 0);
  private completedStages = new Set<string>();
  private collectedDeeds = new Set<string>();
  private completedBehaviors = new Set<string>();

  private playerPos = new THREE.Vector3(-19.0, 0, 2.8);
  private playerYaw = Math.PI; // Facing -Z (into house / north) initially
  private walkCycle = 0;
  private celebrateTimer = 0;
  private currentZone: ZoneId = 'home';
  private lastNearbyKey = '';
  private currentNearby: NearbyInteraction | null = null;

  private particles: Particle[] = [];
  private particleGroup = new THREE.Group();
  private celebrationRing: THREE.Mesh;
  private ringTimer = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdff1f8);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xdff1f8, 0.014);

    // Mandatory Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 160);
    this.camera.position.set(-14, 7.5, 11.5);
    _currentLookAt.set(-16, 1.2, -1);
    this.camera.lookAt(_currentLookAt);

    // Warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xdaf0ff, 0x8d7b64, 0.72);
    this.scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.65);
    sunLight.position.set(16, 26, 18);
    sunLight.castShadow = !this.isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -30;
    sunLight.shadow.camera.right = 30;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    this.scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xc2e6ff, 0.5);
    rimLight.position.set(-18, 12, -14);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.worldRefs = buildWorldScene(this.scene, maxAniso);

    const shadowTex = createContactShadowTexture();
    this.noor = createNoorCharacter(shadowTex);
    this.noor.root.position.copy(this.playerPos);
    this.noor.root.rotation.y = this.playerYaw;
    this.scene.add(this.noor.root);

    // Enhanced Particle Pool (54 multi-shape festive stars & ribbons) + expanding floor ring wave
    this.scene.add(this.particleGroup);
    const starGeo = new THREE.OctahedronGeometry(0.12, 0);
    const ribbonGeo = new THREE.BoxGeometry(0.18, 0.04, 0.1);
    const pColors = [0xf2b738, 0x3b8f8c, 0xf28b82, 0xffffff, 0x52b788, 0xf7d154];
    for (let i = 0; i < 54; i++) {
      const pMat = new THREE.MeshStandardMaterial({
        color: pColors[i % pColors.length],
        emissive: pColors[i % pColors.length],
        emissiveIntensity: 0.55,
        roughness: 0.28,
      });
      const mesh = new THREE.Mesh(i % 3 === 0 ? ribbonGeo : starGeo, pMat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf6c959,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.celebrationRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.54, 32), ringMat);
    this.celebrationRing.rotation.x = -Math.PI / 2;
    this.celebrationRing.position.y = 0.11;
    this.celebrationRing.visible = false;
    this.scene.add(this.celebrationRing);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.virtualInput.set(0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      if (this.screenMode === 'playing' || this.screenMode === 'paused') {
        if (!this.modalOpen) {
          this.callbacks.onTogglePause();
        }
      }
      return;
    }

    if (this.screenMode !== 'playing' || this.modalOpen) return;

    if (!e.repeat && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) {
      if (this.currentNearby) {
        e.preventDefault();
        this.callbacks.onInteract(this.currentNearby);
      }
      return;
    }

    this.heldKeys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  public setVirtualInput(x: number, y: number) {
    this.virtualInput.set(x, y);
  }

  public setScreenMode(mode: GameScreen) {
    this.screenMode = mode;
    if (mode !== 'playing') {
      this.heldKeys.clear();
      this.virtualInput.set(0, 0);
    }
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.heldKeys.clear();
      this.virtualInput.set(0, 0);
    }
  }

  public syncProgress(
    completedIds: string[],
    collectedDeedIds: string[],
    completedBehaviorIds: string[] = []
  ) {
    this.completedStages = new Set(completedIds);
    this.collectedDeeds = new Set(collectedDeedIds);
    this.completedBehaviors = new Set(completedBehaviorIds);

    // Update beacon visual appearance
    for (const [id, beacon] of this.worldRefs.beacons.entries()) {
      const done = this.completedStages.has(id);
      const star = beacon.userData.star as THREE.Mesh | undefined;
      const ring = beacon.userData.ring as THREE.Mesh | undefined;
      const color = done ? 0x3eb489 : 0xf2b738;
      if (star && star.material instanceof THREE.MeshStandardMaterial) {
        star.material.color.setHex(color);
        star.material.emissive.setHex(color);
        star.material.emissiveIntensity = done ? 0.25 : 0.45;
      }
      if (ring && ring.material instanceof THREE.MeshStandardMaterial) {
        ring.material.color.setHex(color);
        ring.material.emissive.setHex(color);
      }
    }

    // Update NPC behavior rings
    for (const [id, npc] of this.worldRefs.behaviorMarkers.entries()) {
      const done = this.completedBehaviors.has(id);
      const ring = npc.userData.ring as THREE.Mesh | undefined;
      const color = done ? 0x3eb489 : 0xe68369;
      if (ring && ring.material instanceof THREE.MeshStandardMaterial) {
        ring.material.color.setHex(color);
        ring.material.emissive.setHex(color);
      }
    }

    // Hide already collected world deeds
    for (const [id, mesh] of this.worldRefs.collectibleMeshes.entries()) {
      mesh.visible = !this.collectedDeeds.has(id);
    }
  }

  public teleportToZone(zone: ZoneId) {
    const pos = ZONE_SPAWN_POSITIONS[zone];
    this.playerPos.set(pos[0], 0, pos[2]);
    this.playerYaw = Math.PI;
    this.noor.root.position.copy(this.playerPos);
    this.noor.root.rotation.y = this.playerYaw;
    this.updateZoneIfNeeded();
  }

  public teleportNearStage(stageId: string) {
    const stage = STAGES.find((s) => s.id === stageId);
    if (!stage) return;
    this.playerPos.set(stage.stationPosition[0], 0, stage.stationPosition[2] + 1.8);
    this.playerYaw = Math.PI;
    this.noor.root.position.copy(this.playerPos);
    this.noor.root.rotation.y = this.playerYaw;
    this.updateZoneIfNeeded();
  }

  public updateBlackboard(title: string, word: string, drawingDataUrl?: string) {
    this.worldRefs.blackboard.drawLesson(title, word, drawingDataUrl);
  }

  public applyOutfit(outfit: OutfitItem) {
    applyOutfitToRig(this.noor, outfit);
  }

  public triggerCelebration(atPlayer = true) {
    this.celebrateTimer = 2.0;
    this.ringTimer = 1.15;
    const origin = atPlayer ? this.playerPos : _targetLookAt;
    this.celebrationRing.visible = true;
    this.celebrationRing.position.set(origin.x, 0.12, origin.z);
    this.celebrationRing.scale.setScalar(1);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.mesh.visible = true;
      p.mesh.position.set(origin.x, 1.4, origin.z);
      const angle = (i / this.particles.length) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.9 + Math.random() * 3.4;
      p.vx = Math.cos(angle) * speed;
      p.vy = 2.8 + Math.random() * 3.4;
      p.vz = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = 0.95 + Math.random() * 0.65;
      p.mesh.scale.setScalar(1.1);
    }
  }

  public triggerStarSparkle() {
    this.celebrateTimer = Math.max(this.celebrateTimer, 0.9);
    const origin = this.playerPos;
    for (let i = 0; i < 18; i++) {
      const p = this.particles[i];
      p.mesh.visible = true;
      p.mesh.position.set(origin.x, 1.45, origin.z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.0;
      p.vx = Math.cos(angle) * speed;
      p.vy = 2.2 + Math.random() * 2.0;
      p.vz = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.4;
      p.mesh.scale.setScalar(0.95);
    }
  }

  public triggerNearbyInteraction() {
    if (this.currentNearby && this.screenMode === 'playing' && !this.modalOpen) {
      this.callbacks.onInteract(this.currentNearby);
    }
  }

  private resolveCollisions(nx: number, nz: number): [number, number] {
    // World outer bounds covering expanded 4-room Home and School
    let x = THREE.MathUtils.clamp(nx, -26.8, 23.3);
    let z = THREE.MathUtils.clamp(nz, -7.8, 6.2);
    const radius = 0.42;

    for (const c of COLLIDERS) {
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = radius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      }
    }
    return [x, z];
  }

  private updateZoneIfNeeded() {
    let nextZone: ZoneId = 'garden';
    if (this.playerPos.x < -10.5) nextZone = 'home';
    else if (this.playerPos.x > 10.5) nextZone = 'school';
    if (nextZone !== this.currentZone) {
      this.currentZone = nextZone;
      this.callbacks.onZoneChange(nextZone);
    }
    // Show school backpack when in garden/school!
    this.noor.backpack.visible = nextZone !== 'home';
  }

  private updateProximity() {
    let found: NearbyInteraction | null = null;
    let bestDist = Infinity;

    for (const stage of STAGES) {
      const dx = this.playerPos.x - stage.stationPosition[0];
      const dz = this.playerPos.z - stage.stationPosition[2];
      const dist = Math.hypot(dx, dz);
      if (dist < 2.25 && dist < bestDist) {
        bestDist = dist;
        found = {
          kind: 'stage',
          id: stage.id,
          label: stage.stationLabel,
          zone: stage.zone,
        };
      }
    }

    if (!found) {
      for (const enc of BEHAVIOR_ENCOUNTERS) {
        const dx = this.playerPos.x - enc.position[0];
        const dz = this.playerPos.z - enc.position[2];
        const dist = Math.hypot(dx, dz);
        if (dist < 2.0 && dist < bestDist) {
          bestDist = dist;
          found = {
            kind: 'behavior',
            id: enc.id,
            label: enc.title,
            zone: enc.zone,
          };
        }
      }
    }

    if (!found) {
      for (const deed of WORLD_COLLECTIBLES) {
        if (this.collectedDeeds.has(deed.id)) continue;
        const dx = this.playerPos.x - deed.position[0];
        const dz = this.playerPos.z - deed.position[2];
        const dist = Math.hypot(dx, dz);
        if (dist < 1.65 && dist < bestDist) {
          bestDist = dist;
          found = {
            kind: 'deed',
            id: deed.id,
            label: deed.title,
            zone: deed.zone,
          };
        }
      }
    }

    const key = found ? `${found.kind}:${found.id}` : '';
    if (key !== this.lastNearbyKey) {
      this.lastNearbyKey = key;
      this.currentNearby = found;
      this.callbacks.onNearbyChange(found);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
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

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // 1. Update Noor movement when playing and no modal is open
    let isMoving = false;
    if (this.screenMode === 'playing' && !this.modalOpen) {
      let ix = this.virtualInput.x;
      let iz = this.virtualInput.y;

      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iz -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iz += 1;

      if (ix !== 0 || iz !== 0) {
        isMoving = true;
        _moveDir.set(ix, 0, iz).normalize();
        const speed = 5.4;
        const [rx, rz] = this.resolveCollisions(
          this.playerPos.x + _moveDir.x * speed * dt,
          this.playerPos.z + _moveDir.z * speed * dt
        );
        this.playerPos.set(rx, 0, rz);
        this.noor.root.position.copy(this.playerPos);

        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-12 * dt));
        this.noor.root.rotation.y = this.playerYaw;

        soundEngine.playFootstep();
        this.updateZoneIfNeeded();
      }
    }

    this.updateProximity();

    // 2. Leen procedural animation (walk, idle breathing, joyful celebration jump + spin)
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const jump = Math.abs(Math.sin(this.celebrateTimer * Math.PI * 3.5)) * 0.42;
      this.noor.bodyPivot.position.y = jump;
      this.noor.bodyPivot.rotation.y = Math.sin(this.celebrateTimer * Math.PI * 2) * 0.65;
      this.noor.leftArm.rotation.z = -2.25;
      this.noor.rightArm.rotation.z = 2.25;
      this.noor.leftLeg.rotation.x = 0;
      this.noor.rightLeg.rotation.x = 0;
    } else if (isMoving) {
      this.walkCycle += dt * 11;
      const swing = Math.sin(this.walkCycle) * 0.55;
      this.noor.bodyPivot.rotation.y = THREE.MathUtils.damp(this.noor.bodyPivot.rotation.y, 0, 10, dt);
      this.noor.leftLeg.rotation.x = swing;
      this.noor.rightLeg.rotation.x = -swing;
      this.noor.leftArm.rotation.x = -swing * 0.7;
      this.noor.rightArm.rotation.x = swing * 0.7;
      this.noor.leftArm.rotation.z = THREE.MathUtils.damp(this.noor.leftArm.rotation.z, -0.08, 10, dt);
      this.noor.rightArm.rotation.z = THREE.MathUtils.damp(this.noor.rightArm.rotation.z, 0.08, 10, dt);
      this.noor.bodyPivot.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.06;
    } else {
      this.noor.bodyPivot.rotation.y = THREE.MathUtils.damp(this.noor.bodyPivot.rotation.y, 0, 10, dt);
      this.noor.leftLeg.rotation.x = THREE.MathUtils.damp(this.noor.leftLeg.rotation.x, 0, 10, dt);
      this.noor.rightLeg.rotation.x = THREE.MathUtils.damp(this.noor.rightLeg.rotation.x, 0, 10, dt);
      this.noor.leftArm.rotation.x = THREE.MathUtils.damp(this.noor.leftArm.rotation.x, 0, 10, dt);
      this.noor.rightArm.rotation.x = THREE.MathUtils.damp(this.noor.rightArm.rotation.x, 0, 10, dt);
      this.noor.leftArm.rotation.z = THREE.MathUtils.damp(this.noor.leftArm.rotation.z, -0.08, 10, dt);
      this.noor.rightArm.rotation.z = THREE.MathUtils.damp(this.noor.rightArm.rotation.z, 0.08, 10, dt);
      this.noor.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.015;
    }

    // 3. Environmental micro-motion (beacons, collectibles, bird, lantern, celebration wave & particles)
    for (const beacon of this.worldRefs.beacons.values()) {
      const star = beacon.userData.star as THREE.Mesh | undefined;
      if (star) {
        star.rotation.y = elapsed * 1.4;
        star.position.y = 2.4 + Math.sin(elapsed * 2.4) * 0.14;
      }
    }

    for (const mesh of this.worldRefs.collectibleMeshes.values()) {
      if (!mesh.visible) continue;
      const itemGroup = mesh.userData.itemGroup as THREE.Group | undefined;
      if (itemGroup) {
        itemGroup.rotation.y = elapsed * 1.1;
        itemGroup.position.y = 0.36 + Math.sin(elapsed * 2.6) * 0.07;
      }
    }

    this.worldRefs.birdGroup.rotation.y = Math.sin(elapsed * 1.8) * 0.4;
    this.worldRefs.classroomStudents.forEach((stu, idx) => {
      const upper = stu.userData.upperPivot as THREE.Group | undefined;
      if (upper) {
        upper.rotation.x = Math.sin(elapsed * 1.7 + idx * 1.3) * 0.05;
        upper.rotation.y = Math.sin(elapsed * 0.9 + idx * 2.1) * 0.08;
      }
    });
    this.worldRefs.waterDisc.scale.setScalar(0.98 + Math.sin(elapsed * 3.5) * 0.02);
    this.worldRefs.wuduStream.scale.set(
      0.92 + Math.sin(elapsed * 8) * 0.1,
      1,
      0.92 + Math.cos(elapsed * 8) * 0.1
    );

    if (this.ringTimer > 0) {
      this.ringTimer = Math.max(0, this.ringTimer - dt);
      const progress = 1 - this.ringTimer / 1.15;
      this.celebrationRing.scale.setScalar(1 + progress * 6.5);
      if (this.celebrationRing.material instanceof THREE.MeshBasicMaterial) {
        this.celebrationRing.material.opacity = (1 - progress) * 0.75;
      }
      if (this.ringTimer <= 0) {
        this.celebrationRing.visible = false;
      }
    }

    for (const p of this.particles) {
      if (!p.mesh.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 7.2 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 4 * dt;
      p.mesh.rotation.y += 6 * dt;
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, ratio * 1.15));
    }

    // 4. Camera choreography (Title live panoramic glide vs gameplay damped follow)
    if (this.screenMode === 'title') {
      const panX = Math.sin(elapsed * 0.18) * 14.5;
      _targetCamPos.set(panX, 8.2, 14.2);
      _targetLookAt.set(panX * 0.65, 1.3, -1.5);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-3.5 * dt));
      _currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-3.5 * dt));
      this.camera.lookAt(_currentLookAt);
    } else {
      _targetCamPos.set(this.playerPos.x, 6.9, this.playerPos.z + 9.2);
      _targetLookAt.set(this.playerPos.x, 1.15, this.playerPos.z - 0.6);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-6.5 * dt));
      _currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-7.5 * dt));
      this.camera.lookAt(_currentLookAt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
