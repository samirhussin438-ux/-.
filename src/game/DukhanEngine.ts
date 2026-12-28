import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MarketAudio } from './audio';
import {
  CUSTOMER_ARCHETYPES,
  formatTime,
  POWER_OUT_LINES,
  PRODUCT_LIST,
  PRODUCT_MAP,
  RANDOM_EVENTS,
  RIVAL_LINES,
  SHOP_UPGRADES,
  SUPPLIERS,
} from './catalog';
import {
  applyCharacterLOD,
  buildCharacter,
  buildCustomerRig,
  buildGazaMarketWorld,
  buildPlayerShop,
  buildRivalStall,
  buildSupplierCart,
  CharacterBuild,
  CharacterRig,
  MarketWorldBuild,
  setCharacterExpression,
  ShopBuildResult,
} from './models';
import { GlbModelInstance, ModelActionName, ModelKey, ModelLibrary } from './modelLoader';
import { loadGameState, saveGameState } from './storage';
import { createMarketTextures, MarketTextures } from './textures';
import {
  ActiveCustomerOrder,
  CraftFlavorOption,
  CraftingHudState,
  CustomerArchetype,
  DayReportSummary,
  GameSaveState,
  HudSnapshot,
  InteractPrompt,
  MiniMapPoint,
  OrderItem,
  PaymentMethod,
  ProductId,
  RandomEventDef,
  RivalBanner,
  ShopLevel,
  SpeechBubblePoint,
  SupplierId,
  ToastNotice,
} from './types';

interface ActiveCustomerEntity {
  id: string;
  rig: CharacterRig;
  name: string;
  archetype: CustomerArchetype;
  state: 'walking_in' | 'waiting' | 'leaving';
  queueSlot: number;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  speed: number;
  patienceMax: number;
  patienceLeft: number;
  order: ActiveCustomerOrder;
  bubbleText: string;
  animPhase: number;
  blinkOffset: number;
  servedHappy?: boolean;
  angry?: boolean;
}

interface PedestrianEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  axis: 'x' | 'z';
  minPos: number;
  maxPos: number;
  dir: number;
  speed: number;
  phase: number;
  blinkOffset: number;
}

interface SeatedNpcEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  phase: number;
  blinkOffset: number;
  talking: boolean;
}

interface StreetPickup {
  id: string;
  x: number;
  z: number;
  reward: number;
  collected: boolean;
  mesh: THREE.Group;
}

interface CoinParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _skyDay = new THREE.Color('#9fd0f2');
const _skyDusk = new THREE.Color('#e88b49');
const _skyNight = new THREE.Color('#11192e');
const _skyTmp = new THREE.Color();
const _sunDay = new THREE.Color('#fff5d9');
const _sunDusk = new THREE.Color('#ff9642');
const _sunNight = new THREE.Color('#6484c4');
const _sunTmp = new THREE.Color();
const _hemiSkyDay = new THREE.Color('#b6daf2');
const _hemiSkyNight = new THREE.Color('#233258');
const _hemiGround = new THREE.Color('#8c6d4d');
const _hemiTmp = new THREE.Color();

const STALL_POS = { x: 0, z: -2.8 };
const SUPPLIER_POS = { x: -8.2, z: 1.8 };
const RIVAL_POS = { x: 6.2, z: 6.4 };
const BRANCH2_POS = { x: -7.5, z: 6.4 };

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DukhanEngine {
  private container: HTMLElement;
  private onHud: (snapshot: HudSnapshot) => void;
  private onContextLost: () => void;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private starField!: THREE.Points;
  private starMat!: THREE.PointsMaterial;
  private textures!: MarketTextures;
  private world!: MarketWorldBuild;
  private shop!: ShopBuildResult;
  private rivalGroup!: THREE.Group;
  private supplierRig: CharacterRig | null = null;
  private rivalRig: CharacterRig | null = null;
  private playerRig!: CharacterRig;
  private interactRing!: THREE.Mesh;

  private audio = new MarketAudio();
  private state: GameSaveState;
  private started = false;
  private disposed = false;
  private frameId = 0;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private autosaveTimer = 0;

  // Player kinematics & smooth follow camera
  private playerX = 0;
  private playerZ = 0.85;
  private playerYaw = Math.PI;
  private playerAnimPhase = 0;
  private playerHappyTimer = 0;
  private lodFrameCount = 0;
  private camYaw = 0.1;
  private camPitch = 0.46;
  private camDist = 8.6;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private touchSprint = false;
  private dragging = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // World entities
  private colliders: THREE.Box2[] = [];
  private customers: ActiveCustomerEntity[] = [];
  private pedestrians: PedestrianEntity[] = [];
  private seatedNpcs: SeatedNpcEntity[] = [];
  private pickups: StreetPickup[] = [];
  private particles: CoinParticle[] = [];
  private coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10);
  private coinMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    metalness: 0.85,
    roughness: 0.2,
    emissive: 0x6b4e00,
    emissiveIntensity: 0.4,
  });

  // Simulation timers & UI state
  private spawnTimer = 2.0;
  private staffTimer = 11.0;
  private customerSeq = 1;
  private powerOut = false;
  private powerOutSecondsLeft = 0;
  private nextEventIn = 34;
  private activeOrder: ActiveCustomerOrder | null = null;
  private activeCustomerId: string | null = null;
  private activeEvent: RandomEventDef | null = null;
  private dayReport: DayReportSummary | null = null;
  private rivalDialog: RivalBanner | null = null;
  private rivalDialogTimer = 0;
  private supplierOpen = false;
  private toast: ToastNotice | null = null;
  private toastTimer = 0;
  private toastSeq = 1;
  private interactPrompt: InteractPrompt = { type: null, label: '' };
  private miniMap: MiniMapPoint[] = [];
  private speechBubbles: SpeechBubblePoint[] = [];
  private crafting: {
    productId: 'loose_tobacco' | 'green_cig';
    flavor: CraftFlavorOption;
    elapsed: number;
    duration: number;
    yieldQty: number;
    usedPaper: boolean;
    usedFilter: boolean;
    usedMolokhia: boolean;
    extraSpent: number;
    puffTimer: number;
    returnToCustomerId: string | null;
  } | null = null;
  private craftGeo = new THREE.BoxGeometry(0.16, 0.032, 0.032);
  private craftMatGold = new THREE.MeshStandardMaterial({ color: 0xf4dc98, roughness: 0.45 });
  private craftMatGreen = new THREE.MeshStandardMaterial({ color: 0x34b86a, roughness: 0.45 });
  private modelLibrary!: ModelLibrary;
  private rigModelKeys = new Map<CharacterRig, ModelKey>();
  private glbInstances = new Map<CharacterRig, GlbModelInstance>();

  constructor(
    container: HTMLElement,
    onHud: (snapshot: HudSnapshot) => void,
    onContextLost: () => void,
  ) {
    this.container = container;
    this.onHud = onHud;
    this.onContextLost = onContextLost;
    this.state = loadGameState();
    this.audio.setMuted(this.state.muted);
    this.isSoftwareGl = detectSoftwareWebGL();
    this.modelLibrary = new ModelLibrary(this.isSoftwareGl);

    this.initScene();
    this.bindEvents();
    this.syncStockVisibility();
    this.updateLighting(0);
    this.spawnInitialCustomer();
    this.emitHud(true);

    // Non-blocking GLB preload from /public/models/ (keeps procedural 3D fallback active until ready or on error)
    void this.modelLibrary.preloadAll((key) => {
      if (this.disposed) return;
      for (const [rig, rigKey] of this.rigModelKeys.entries()) {
        if (rigKey === key && !this.glbInstances.has(rig)) {
          this.attachGlbToRig(rig, key);
        }
      }
    });

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private initScene() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c8dce8');
    this.scene.fog = new THREE.Fog('#d8cab6', 34, 132);

    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.2, 240);
    this.camera.position.set(0, 6.2, 10.5);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight('#a4c8e1', '#8c6d4d', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d4', 1.65);
    this.sunLight.position.set(14, 22, 12);
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (this.sunLight.castShadow) {
      this.sunLight.shadow.mapSize.set(1024, 1024);
      const d = 22;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 1;
      this.sunLight.shadow.camera.far = 68;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Lightweight celestial props (Sun, Moon, Stars) for clear Day/Night transitions
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#ffe49e', fog: false }),
    );
    this.scene.add(this.sunDisc);

    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#eef3ff', fog: false }),
    );
    this.scene.add(this.moonDisc);

    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const radius = 58 + Math.random() * 68;
      starPositions[i * 3] = Math.cos(theta) * radius;
      starPositions[i * 3 + 1] = 28 + Math.random() * 58;
      starPositions[i * 3 + 2] = Math.sin(theta) * radius;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 1.45,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starField = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.starField);

    this.textures = createMarketTextures(this.renderer);
    this.world = buildGazaMarketWorld(this.textures);
    this.scene.add(this.world.root);

    this.shop = buildPlayerShop(this.state.shopLevel, this.textures);
    this.shop.group.position.set(STALL_POS.x, 0, STALL_POS.z);
    this.scene.add(this.shop.group);

    const supplier = buildSupplierCart(this.textures);
    supplier.position.set(SUPPLIER_POS.x, 0, SUPPLIER_POS.z);
    supplier.rotation.y = Math.PI * 0.35;
    this.supplierRig = (supplier.userData.rig as CharacterRig | undefined) ?? null;
    if (this.supplierRig) this.registerRigModel(this.supplierRig, 'supplier');
    this.scene.add(supplier);

    this.rivalGroup = buildRivalStall(this.textures, this.state.rivalLevel);
    this.rivalGroup.position.set(RIVAL_POS.x, 0, RIVAL_POS.z);
    this.rivalGroup.rotation.y = Math.PI;
    this.rivalRig = (this.rivalGroup.userData.rig as CharacterRig | undefined) ?? null;
    if (this.rivalRig) this.registerRigModel(this.rivalRig, 'rival');
    this.scene.add(this.rivalGroup);

    this.rebuildColliders();

    // Shopkeeper player rig matching the reference sheet (dark polo, charcoal 3D apron, blue jeans, neat beard)
    this.playerRig = buildCharacter({
      skin: 0xdba980,
      shirt: 0x242b33,
      pants: 0x2d4b73,
      hair: 0x1b1512,
      hasApron: true,
      apronColor: 0x232020,
      hasBeard: true,
      hasMustache: true,
      shoeColor: 0x22201e,
      build: 'average',
      textures: this.textures,
    });
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.registerRigModel(this.playerRig, 'player');
    this.scene.add(this.playerRig.root);

    this.interactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf4a83b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    this.interactRing.rotation.x = -Math.PI / 2;
    this.interactRing.position.y = 0.04;
    this.interactRing.visible = false;
    this.scene.add(this.interactRing);

    const pedRoutes: { x: number; z: number; axis: 'x' | 'z'; min: number; max: number; dir: number; speed: number }[] = [
      // Main market avenue (wide bustling crowd)
      { x: -16, z: 3.2, axis: 'x', min: -55, max: 55, dir: 1, speed: 1.55 },
      { x: 6, z: 4.8, axis: 'x', min: -55, max: 55, dir: -1, speed: 1.85 },
      { x: -34, z: 1.4, axis: 'x', min: -55, max: 55, dir: 1, speed: 1.45 },
      { x: 26, z: 2.6, axis: 'x', min: -55, max: 55, dir: -1, speed: 1.65 },
      { x: -48, z: 4.0, axis: 'x', min: -55, max: 55, dir: 1, speed: 1.5 },
      { x: 48, z: 1.6, axis: 'x', min: -55, max: 55, dir: -1, speed: 1.75 },
      // 4 North–South cross streets
      { x: -42.5, z: -18, axis: 'z', min: -41, max: 42, dir: 1, speed: 1.55 },
      { x: -20.2, z: -12, axis: 'z', min: -41, max: 42, dir: 1, speed: 1.5 },
      { x: 20.2, z: 14, axis: 'z', min: -41, max: 42, dir: -1, speed: 1.6 },
      { x: 42.5, z: 20, axis: 'z', min: -41, max: 42, dir: -1, speed: 1.5 },
      // North & South parallel lanes
      { x: -4, z: -20.2, axis: 'x', min: -54, max: 54, dir: 1, speed: 1.45 },
      { x: 28, z: -19.2, axis: 'x', min: -54, max: 54, dir: -1, speed: 1.6 },
      { x: 8, z: 21.0, axis: 'x', min: -54, max: 54, dir: -1, speed: 1.5 },
      { x: -28, z: 20.0, axis: 'x', min: -54, max: 54, dir: 1, speed: 1.65 },
      // Far North & Far South avenues
      { x: -12, z: -37.0, axis: 'x', min: -54, max: 54, dir: 1, speed: 1.7 },
      { x: 14, z: 38.0, axis: 'x', min: -54, max: 54, dir: -1, speed: 1.65 },
    ];
    const pedBuilds: CharacterBuild[] = ['slim', 'average', 'broad', 'elder'];
    pedRoutes.forEach((rt, i) => {
      const role = i % 6;
      const b = pedBuilds[i % pedBuilds.length];
      let rig: CharacterRig;
      if (role === 0) {
        // Young man in green hoodie & white sneakers
        rig = buildCharacter({
          skin: 0xd8a57a,
          shirt: 0x2f7a49,
          pants: 0x34373c,
          hair: 0x1a1512,
          hasHoodie: true,
          isYoungClean: true,
          shoeColor: 0xf1f0ec,
          build: 'slim',
          scale: 0.98,
          textures: this.textures,
        });
      } else if (role === 1) {
        // Female shopper in burgundy embroidered thobe & beige hijab + handbag & grocery bag
        rig = buildCharacter({
          skin: 0xdeb28f,
          shirt: 0x632234,
          dressTex: this.textures.tatreezBurgundy,
          pants: 0x3a252a,
          hair: 0x221a15,
          isFemale: true,
          hasHijab: true,
          hijabColor: 0xd1bead,
          hasHandbag: true,
          heldProp: 'grocery_bag',
          shoeColor: 0x1e1918,
          isYoungClean: true,
          build: 'average',
          scale: 0.94,
          textures: this.textures,
        });
      } else if (role === 2) {
        // Grandmother shopper in black Palestinian thobe with red tatreez & white hijab
        rig = buildCharacter({
          skin: 0xd7a884,
          shirt: 0x1b1b1e,
          dressTex: this.textures.tatreezBlackRed,
          pants: 0x1b1b1e,
          hair: 0xdad7d0,
          isFemale: true,
          hasHijab: true,
          hijabColor: 0xedeae4,
          heldProp: 'grocery_bag',
          shoeColor: 0x1c1816,
          isYoungClean: true,
          build: 'elder',
          scale: 0.9,
          textures: this.textures,
        });
      } else if (role === 3) {
        // Delivery courier with red polo, red cap, black backpack & cardboard box
        rig = buildCharacter({
          skin: 0xd6a47a,
          shirt: 0xc92a2a,
          pants: 0x35373c,
          hair: 0x1a1512,
          hasCap: true,
          capColor: 0xb91c1c,
          hasBackpack: true,
          heldProp: 'box',
          isYoungClean: true,
          shoeColor: 0x26201c,
          build: 'slim',
          scale: 0.98,
          textures: this.textures,
        });
      } else if (role === 4) {
        // Older gentleman in brown jacket, flat cap, white mustache & walking cane
        rig = buildCharacter({
          skin: 0xc9966e,
          shirt: 0x686c70,
          vest: 0x6b4c33,
          pants: 0x444649,
          hair: 0xc9c6c0,
          hasFlatCap: true,
          flatCapColor: 0x504e4b,
          hasBeard: true,
          hasMustache: true,
          heldProp: 'cane',
          shoeColor: 0x3d2a1e,
          build: 'elder',
          scale: 0.96,
          textures: this.textures,
        });
      } else {
        // Classic local market passerby
        rig = buildCharacter({
          skin: i % 2 === 0 ? 0xd8a57a : 0xc08a5e,
          shirt: [0x3d6b82, 0x7c5a42, 0x4c7054, 0x44586f][i % 4],
          pants: 0x2e2f34,
          hair: 0x1f1916,
          hasKufiyah: i === 11,
          hasBeard: true,
          hasMustache: true,
          build: b,
          scale: b === 'broad' ? 1.04 : 0.98,
          textures: this.textures,
        });
      }
      rig.root.position.set(rt.x, 0, rt.z);
      rig.root.rotation.y = rt.axis === 'x' ? (rt.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : rt.dir > 0 ? 0 : Math.PI;
      const pedModelKeys: ModelKey[] = ['young_man', 'woman', 'grandmother', 'delivery', 'elder_man', 'young_man'];
      this.registerRigModel(rig, pedModelKeys[role]);
      this.scene.add(rig.root);
      this.pedestrians.push({
        rig,
        x: rt.x,
        z: rt.z,
        axis: rt.axis,
        minPos: rt.min,
        maxPos: rt.max,
        dir: rt.dir,
        speed: rt.speed,
        phase: i * 1.3,
        blinkOffset: i * 0.73,
      });
    });

    // Seated NPCs chatting at sidewalk tea-stall clusters built in buildGazaMarketWorld
    const teaSitters: {
      x: number;
      z: number;
      rotY: number;
      skin: number;
      shirt: number;
      pants: number;
      hair: number;
      build: CharacterBuild;
      kufiyah?: boolean;
      glasses?: boolean;
      talking: boolean;
    }[] = [
      { x: -13.8 - 0.72, z: -5.8, rotY: Math.PI / 2, skin: 0xd09c72, shirt: 0x3e5c4a, pants: 0x2a2926, hair: 0xc9c6bf, build: 'elder', kufiyah: true, glasses: true, talking: true },
      { x: -13.8 + 0.72, z: -5.8, rotY: -Math.PI / 2, skin: 0xc48f64, shirt: 0x6e4736, pants: 0x282d36, hair: 0x1e1714, build: 'broad', talking: false },
      { x: 14.0 - 0.72, z: 9.2, rotY: Math.PI / 2, skin: 0xd6a57c, shirt: 0x33516e, pants: 0x2c2824, hair: 0x231b16, build: 'average', talking: false },
      { x: 14.0 + 0.72, z: 9.2, rotY: -Math.PI / 2, skin: 0xc79268, shirt: 0x7a5b32, pants: 0x23272e, hair: 0x1c1714, build: 'slim', talking: true },
    ];
    teaSitters.forEach((ts, idx) => {
      const rig = buildCharacter({
        skin: ts.skin,
        shirt: ts.shirt,
        pants: ts.pants,
        hair: ts.hair,
        hasBeard: true,
        hasMustache: true,
        hasKufiyah: ts.kufiyah,
        hasGlasses: ts.glasses,
        build: ts.build,
        textures: this.textures,
      });
      rig.root.position.set(ts.x, 0, ts.z);
      rig.root.rotation.y = ts.rotY;
      this.registerRigModel(rig, ts.build === 'elder' ? 'elder_man' : 'young_man');
      this.scene.add(rig.root);
      this.seatedNpcs.push({
        rig,
        x: ts.x,
        z: ts.z,
        phase: idx * 1.4,
        blinkOffset: idx * 1.15,
        talking: ts.talking,
      });
    });

    this.initStreetPickups();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private rebuildColliders() {
    this.colliders = [...this.world.colliders];
    const stallHalfW =
      this.state.shopLevel >= 5 ? 3.5 : this.state.shopLevel === 4 ? 3.0 : this.state.shopLevel === 3 ? 2.55 : this.state.shopLevel === 2 ? 2.15 : 1.78;
    const stallBack = this.state.shopLevel >= 3 ? -3.1 : -0.78;
    const stallFront = this.state.shopLevel >= 3 ? 0.72 : 0.58;
    this.colliders.push(
      new THREE.Box2(
        new THREE.Vector2(STALL_POS.x - stallHalfW, STALL_POS.z + stallBack),
        new THREE.Vector2(STALL_POS.x + stallHalfW, STALL_POS.z + stallFront),
      ),
    );
    // Supplier cart
    this.colliders.push(
      new THREE.Box2(
        new THREE.Vector2(SUPPLIER_POS.x - 1.4, SUPPLIER_POS.z - 1.3),
        new THREE.Vector2(SUPPLIER_POS.x + 1.4, SUPPLIER_POS.z + 1.3),
      ),
    );
    // Rival stall
    const rivalHalfW = this.state.rivalLevel >= 4 ? 1.9 : 1.45;
    this.colliders.push(
      new THREE.Box2(
        new THREE.Vector2(RIVAL_POS.x - rivalHalfW, RIVAL_POS.z - 1.25),
        new THREE.Vector2(RIVAL_POS.x + rivalHalfW, RIVAL_POS.z + 0.95),
      ),
    );
    // Level 6 branch kiosk collider
    if (this.state.shopLevel === 6) {
      this.colliders.push(
        new THREE.Box2(
          new THREE.Vector2(BRANCH2_POS.x - 2.0, BRANCH2_POS.z - 1.5),
          new THREE.Vector2(BRANCH2_POS.x + 2.0, BRANCH2_POS.z + 1.4),
        ),
      );
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleWebglLost);
  }

  private handleWebglLost = (e: Event) => {
    e.preventDefault();
    this.onContextLost();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
    if (this.started && (e.code === 'KeyE' || e.code === 'Enter')) {
      if (!this.activeOrder && !this.supplierOpen && !this.activeEvent && !this.dayReport) {
        this.triggerInteract();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 5.4, 12.8);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.dragPointerId !== null) return;
    this.dragging = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.setPointerCapture?.(e.pointerId);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0068;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.24, 0.92);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.dragPointerId) {
      this.dragging = false;
      this.dragPointerId = null;
    }
  };

  // --- Public UI Controls ---

  startGame(fresh = false) {
    this.audio.unlock();
    this.audio.playButton();
    if (fresh) {
      this.state = loadGameState();
      this.rebuildShopAndRival();
    }
    this.started = true;
    this.showToast('أهلاً في سوق «دخان الليل» — اقترب من الزبائن لبدء البيع!', 'info');
    this.emitHud(true);
  }

  resetAndStartNew() {
    window.localStorage.removeItem('dukhan_al_lail_save_v1');
    this.state = loadGameState();
    this.powerOut = false;
    this.powerOutSecondsLeft = 0;
    this.activeOrder = null;
    this.activeCustomerId = null;
    this.activeEvent = null;
    this.dayReport = null;
    this.supplierOpen = false;
    this.rivalDialog = null;
    this.playerX = 0;
    this.playerZ = 0.85;
    this.playerYaw = Math.PI;
    for (const c of this.customers) {
      this.detachRigModel(c.rig);
      this.scene.remove(c.rig.root);
    }
    this.customers = [];
    this.rebuildShopAndRival();
    this.spawnInitialCustomer();
    this.startGame(false);
  }

  setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  setSprint(sprinting: boolean) {
    this.touchSprint = sprinting;
  }

  toggleMute() {
    this.audio.unlock();
    this.state.muted = !this.state.muted;
    this.audio.setMuted(this.state.muted);
    saveGameState(this.state);
    this.emitHud(true);
  }

  restorePowerWithBattery() {
    this.audio.unlock();
    if (!this.powerOut) return;
    if (this.state.shopLevel >= 3) {
      this.powerOut = false;
      this.powerOutSecondsLeft = 0;
      this.audio.playPowerBack();
      this.showToast('اشتغلت بطارية المحل فوراً! الشغل مستمر على الآخر.', 'success');
    } else if (this.state.balances.cash >= 10) {
      this.state.balances.cash -= 10;
      this.state.dailyExpenses += 10;
      this.recordTx('event', 'شحن ليد احتياطي من جار السوق', -10, 'cash');
      this.powerOut = false;
      this.powerOutSecondsLeft = 0;
      this.audio.playPowerBack();
      this.showToast('رجّعنا الإنارة بليد احتياطي (١٠ ₪)!', 'success');
    } else {
      this.audio.playError();
      this.showToast('ما في كاش كفاية (١٠ ₪) — استنى الكهرباء ترجع لحالها!', 'warning');
    }
    this.saveNow();
    this.emitHud(true);
  }

  resolveRandomEvent(choiceId: string) {
    const ev = this.activeEvent;
    if (!ev) return;
    this.audio.unlock();
    this.audio.playButton();

    if (ev.id === 'power_cut') {
      if (choiceId === 'battery') {
        if (this.state.shopLevel >= 3 || this.payExpense(10)) {
          if (this.state.shopLevel < 3) this.recordTx('event', 'بطارية وليد احتياطي', -10, 'cash');
          this.powerOut = false;
          this.powerOutSecondsLeft = 0;
          this.state.reputation = Math.min(5, +(this.state.reputation + 0.12).toFixed(2));
          this.audio.playPowerBack();
          this.showToast('الضو شغّل فوراً والزباين صفّقولك!', 'success');
        } else {
          this.powerOut = true;
          this.powerOutSecondsLeft = 20;
          this.showToast('ما في كاش — مشّيناها على ضوء الجوال!', 'warning');
        }
      } else {
        this.powerOut = true;
        this.powerOutSecondsLeft = 18;
        this.audio.playPowerOut();
        this.showToast('أجواء على ضوء الجوال! الضحك شغّال بالسوق.', 'info');
      }
    } else if (ev.id === 'market_rush') {
      if (choiceId === 'flash_deal') {
        this.trySpawnCustomer(true);
        this.trySpawnCustomer(true);
        this.state.reputation = Math.min(5, +(this.state.reputation + 0.1).toFixed(2));
        this.showToast('النداء جاب زبونين جداد فوراً!', 'success');
      } else {
        this.state.balances.cash += 25;
        this.state.dailyRevenue += 25;
        this.recordTx('event', 'مبيعات ثابتة وقت الزحمة', 25, 'cash');
        this.showToast('ثبتت على السعر وكسبت +25 ₪!', 'success');
      }
    } else if (ev.id === 'rival_copy') {
      if (choiceId === 'coffee') {
        this.payExpense(8);
        this.recordTx('event', 'فنجان قهوة وهدنة مع أبو العبد', -8, 'cash');
        this.state.reputation = Math.min(5, +(this.state.reputation + 0.18).toFixed(2));
        this.showToast('أبو العبد صار صاحبك اليوم! سمعة +0.18', 'success');
      } else {
        this.state.balances.cash += 20;
        this.state.dailyRevenue += 20;
        this.recordTx('event', 'ضحك ومبيعات بعد نكتة أبو العبد', 20, 'cash');
        this.showToast('الزباين فرطوا ضحك وبقّشوك +20 ₪!', 'success');
      }
    } else if (ev.id === 'inspector') {
      if (choiceId === 'tidy') {
        this.state.balances.cash += 18;
        this.state.dailyRevenue += 18;
        this.state.reputation = Math.min(5, +(this.state.reputation + 0.15).toFixed(2));
        this.recordTx('reward', 'شهادة ترتيب من المراقب', 18, 'cash');
        this.showToast('المراقب قال عنك أرتب بسطة بالسوق! +18 ₪', 'success');
      } else {
        this.payExpense(12);
        this.state.balances.cash += 30;
        this.state.dailyRevenue += 30;
        this.state.reputation = Math.min(5, +(this.state.reputation + 0.25).toFixed(2));
        this.recordTx('event', 'دعاية حلوة بعد ضيافة الملوخية', 18, 'cash');
        this.showToast('صوّرت البسطة وانتشرت بالحارة! صافي +18 ₪', 'success');
      }
    } else if (ev.id === 'wholesale_deal') {
      if (choiceId === 'buy_lot') {
        const paid = this.payExpense(28);
        if (paid) {
          this.state.stock.plus_papers += 3;
          this.state.stock.karelia_royal += 2;
          this.state.stock.molokhia += 2;
          this.recordTx('restock', 'صفقة جملة لقطة!', -28, paid);
          this.syncStockVisibility();
          this.showToast('لقطة الموسم! تمت إضافة البضاعة للمخزون.', 'success');
        } else {
          this.showToast('رصيدك أقل من ٢٨ ₪ — فوتناها هالمرة.', 'warning');
        }
      } else {
        this.showToast('تمام، خلّينا السيولة بالصندوق.', 'info');
      }
    }

    this.activeEvent = null;
    this.saveNow();
    this.emitHud(true);
  }

  endDayNow() {
    this.audio.unlock();
    this.finishCurrentDay();
  }

  dismissDayReport() {
    this.dayReport = null;
    this.audio.playButton();
    this.emitHud(true);
  }

  private finishCurrentDay() {
    const upg = SHOP_UPGRADES.find((u) => u.level === this.state.shopLevel)!;
    const rent = upg.dailyRent;
    const branchBonus = upg.branchPassiveIncome;

    if (branchBonus > 0) {
      this.state.balances.cash += branchBonus;
      this.state.dailyRevenue += branchBonus;
      this.recordTx('reward', 'عائد الفروع والدخل الإضافي اليومي', branchBonus, 'cash');
    }

    // Deduct daily rent (capped at available cash if player is broke so never negative)
    const paidRent = Math.min(this.state.balances.cash, rent);
    this.state.balances.cash -= paidRent;
    this.state.dailyExpenses += paidRent;
    this.recordTx('rent', `إيجار اليوم (${upg.title})`, -paidRent, 'cash');

    // Rival evolves to keep pace with player!
    if (this.state.rivalLevel < this.state.shopLevel) {
      this.state.rivalLevel = this.state.shopLevel;
      this.rebuildRivalMesh();
    }

    const netProfit = this.state.dailyRevenue - this.state.dailyExpenses;
    this.dayReport = {
      day: this.state.day,
      salesCount: this.state.dailySalesCount,
      revenue: this.state.dailyRevenue,
      expenses: this.state.dailyExpenses,
      rentPaid: paidRent,
      branchBonus,
      netProfit,
      reputation: this.state.reputation,
      rivalLevel: this.state.rivalLevel,
      closingNote:
        netProfit >= 80
          ? 'يوم نار يا معلم! أبو العبد ما نام الليلة من الغيرة!'
          : netProfit >= 0
            ? 'يوم مستور وحلو… شد حيلك بكرة نفتح المرحلة الجاية!'
            : 'اليوم كان هادي شوي… عدّل الأسعار وركّز عالزباين المستعجلين!',
    };

    this.state.day += 1;
    this.state.gameMinutes = 510; // 08:30 AM next morning
    this.state.dailySalesCount = 0;
    this.state.dailyRevenue = 0;
    this.state.dailyExpenses = 0;
    for (const pk of this.pickups) {
      pk.collected = false;
      pk.mesh.visible = true;
    }
    this.audio.playUpgrade();
    this.saveNow();
    this.emitHud(true);
  }

  teleportToShop() {
    this.audio.unlock();
    this.playerX = STALL_POS.x;
    this.playerZ = STALL_POS.z + 2.8;
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.audio.playButton();
    this.showToast('رجعت عند المحل مباشرة!', 'info');
    this.emitHud(true);
  }

  toggleDayNight() {
    this.audio.unlock();
    const hour = (this.state.gameMinutes % 1440) / 60;
    const isCurrentlyNight = hour >= 18 || hour < 6;
    if (isCurrentlyNight) {
      this.state.gameMinutes = 630; // 10:30 AM bright morning
      this.showToast('صباح الخير! صار الوقت نهار (10:30)', 'info');
    } else {
      this.state.gameMinutes = 1230; // 20:30 PM glowing market night
      this.showToast('حلّ الليل ونوّرت لمبات السوق! (20:30)', 'info');
    }
    this.audio.playButton();
    this.updateLighting(0);
    this.saveNow();
    this.emitHud(true);
  }

  craftCigarette(
    productId: 'loose_tobacco' | 'green_cig',
    flavor: CraftFlavorOption = 'none',
    returnToCustomerId: string | null = null,
  ) {
    this.audio.unlock();
    if (!this.started || this.activeEvent || this.dayReport || this.supplierOpen) return;
    if (this.crafting) return;

    // Close checkout cleanly while player rolls so the 3D rolling animation is visible
    if (returnToCustomerId) {
      this.activeOrder = null;
      this.activeCustomerId = null;
    } else if (this.activeOrder) {
      return;
    }

    const isGreen = productId === 'green_cig';
    const flavorCost = flavor === 'premium_gold' ? 5 : flavor === 'mint_cheap' ? 2 : 0;

    let quickFee = flavorCost;
    const hasFilter = (this.state.stock.filters ?? 0) >= 1;
    const hasPaper = (this.state.stock.plus_papers ?? 0) >= 1;
    const hasMolokhia = isGreen ? (this.state.stock.molokhia ?? 0) >= 1 : false;

    if (!hasFilter) quickFee += 1;
    if (!hasPaper) quickFee += 1;
    if (isGreen && !hasMolokhia) quickFee += 1;
    if (!isGreen) quickFee += 1; // raw daffa filling

    if (quickFee > 0) {
      const paid = this.payExpense(quickFee);
      if (!paid && flavorCost > 0) {
        this.audio.playError();
        this.showToast(`الرصيد غير كافٍ للنكهة (${quickFee} ₪ مطلوب).`, 'warning');
        return;
      }
      if (!paid) quickFee = 0; // Allow free basic rolling when completely broke
    }

    if (hasFilter) this.state.stock.filters -= 1;
    if (hasPaper) this.state.stock.plus_papers -= 1;
    if (isGreen && hasMolokhia) this.state.stock.molokhia -= 1;
    if (hasFilter || hasPaper || hasMolokhia) this.syncStockVisibility();

    // Position player right at the stall rolling spot without clipping walls
    if (this.state.shopLevel <= 2) {
      this.playerX = STALL_POS.x - 0.55;
      this.playerZ = STALL_POS.z - 1.25;
      this.playerYaw = 0;
      this.camYaw = 0.25;
    } else {
      this.playerX = STALL_POS.x + 0.55;
      this.playerZ = STALL_POS.z + 1.18;
      this.playerYaw = Math.PI;
      this.camYaw = -0.25;
    }
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    const flavorBonus = flavor === 'premium_gold' ? 2 : flavor === 'mint_cheap' ? 1 : 0;
    const yieldQty = (isGreen ? 6 : 4) + flavorBonus;
    const duration = isGreen ? 0.95 : 1.15;

    this.crafting = {
      productId,
      flavor,
      elapsed: 0,
      duration,
      yieldQty,
      usedPaper: hasPaper,
      usedFilter: hasFilter,
      usedMolokhia: isGreen && hasMolokhia,
      extraSpent: quickFee,
      puffTimer: 0.1,
      returnToCustomerId,
    };

    this.audio.playButton();
    this.spawnCraftBurst(this.playerX, 1.15, this.playerZ + (this.state.shopLevel <= 2 ? 0.55 : -0.55), isGreen, 5);
    this.emitHud(true);
  }

  cancelCraft() {
    if (!this.crafting) return;
    if (this.crafting.usedPaper) this.state.stock.plus_papers = (this.state.stock.plus_papers ?? 0) + 1;
    if (this.crafting.usedFilter) this.state.stock.filters = (this.state.stock.filters ?? 0) + 1;
    if (this.crafting.usedMolokhia) this.state.stock.molokhia = (this.state.stock.molokhia ?? 0) + 1;
    if (this.crafting.extraSpent > 0) this.state.balances.cash += this.crafting.extraSpent;
    this.syncStockVisibility();
    this.crafting = null;
    this.emitHud(true);
  }

  private initStreetPickups() {
    const spots: [number, number, number][] = [
      [-20.2, -16.5, 10],
      [20.2, -16.5, 12],
      [-20.2, 22.0, 14],
      [20.2, 22.0, 12],
      [-42.5, 2.0, 15],
      [42.5, 2.0, 15],
      [-12.0, -37.0, 20],
      [26.0, -37.0, 18],
      [-14.0, 38.0, 22],
      [30.0, 38.0, 20],
    ];
    const pouchMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      emissive: 0xd98a12,
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.3,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    spots.forEach(([x, z, reward], idx) => {
      const g = new THREE.Group();
      const coin = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pouchMat);
      coin.position.y = 0.9;
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 18), ringMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.05;
      g.add(coin, halo);
      g.position.set(x, 0, z);
      this.scene.add(g);
      this.pickups.push({ id: `pk_${idx}`, x, z, reward, collected: false, mesh: g });
    });
  }

  private updatePickups(dt: number, nowSec: number) {
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      pk.mesh.children[0].rotation.y += dt * 2.2;
      pk.mesh.children[0].position.y = 0.88 + Math.sin(nowSec * 2.8 + pk.x) * 0.14;
      if (Math.hypot(this.playerX - pk.x, this.playerZ - pk.z) < 1.35) {
        pk.collected = true;
        pk.mesh.visible = false;
        this.state.balances.cash += pk.reward;
        this.state.dailyRevenue += pk.reward;
        this.recordTx('reward', 'رزق السوق من الجولة في الحارة', pk.reward, 'cash');
        this.audio.playSale(false);
        this.spawnCoinBurst(pk.x, 1.1, pk.z);
        this.playerHappyTimer = 2.6;
        this.showToast(`رزق السوق! +${pk.reward} ₪ من الحارة`, 'success');
        this.saveNow();
        this.emitHud(true);
      }
    }
  }

  triggerInteract() {
    this.audio.unlock();
    const p = this.interactPrompt;
    if (!p.type) return;

    this.audio.playButton();
    if (p.type === 'customer' && p.targetId) {
      const ent = this.customers.find((c) => c.id === p.targetId && c.state === 'waiting');
      if (ent) {
        this.activeCustomerId = ent.id;
        this.activeOrder = { ...ent.order };
        this.emitHud(true);
      }
    } else if (p.type === 'supplier') {
      this.supplierOpen = true;
      this.emitHud(true);
    } else if (p.type === 'rival') {
      const line = RIVAL_LINES[Math.floor(Math.random() * RIVAL_LINES.length)];
      this.rivalDialog = { speaker: `أبو العبد (مستوى ${this.state.rivalLevel})`, line };
      this.rivalDialogTimer = 6.5;
      this.emitHud(true);
    } else if (p.type === 'stall') {
      const waiting = this.customers.find((c) => c.state === 'waiting');
      if (waiting) {
        this.activeCustomerId = waiting.id;
        this.activeOrder = { ...waiting.order };
      } else {
        this.showToast('البسطة مرتبة! استنى زبون أو روح لعربة المورد.', 'info');
      }
      this.emitHud(true);
    }
  }

  closeCheckout() {
    this.activeOrder = null;
    this.activeCustomerId = null;
    this.emitHud(true);
  }

  closeSupplier() {
    this.supplierOpen = false;
    this.emitHud(true);
  }

  dismissRivalDialog() {
    this.rivalDialog = null;
    this.rivalDialogTimer = 0;
    this.emitHud(true);
  }

  resolveHaggle(action: 'accept' | 'middle' | 'refuse') {
    if (!this.activeOrder || !this.activeOrder.canHaggle) return;
    this.audio.playButton();
    const orig = this.activeOrder.totalAmount;
    const offered = this.activeOrder.offeredAmount;

    if (action === 'accept') {
      this.activeOrder = {
        ...this.activeOrder,
        haggleResolved: true,
        haggleAcceptedPrice: offered,
        quirkLine: 'الله يسعدك! هيك المعاملة ولا بلاش، صار إلك زبون دائم!',
      };
      this.state.reputation = Math.min(5, +(this.state.reputation + 0.08).toFixed(2));
      this.state.hagglesWon += 1;
      this.unlockAchievement('haggle_master');
    } else if (action === 'middle') {
      const mid = Math.round((orig + offered) / 2);
      this.activeOrder = {
        ...this.activeOrder,
        haggleResolved: true,
        haggleAcceptedPrice: mid,
        quirkLine: `ماشي على ${mid} ₪، نمشّيها عشان خاطرك يا معلم!`,
      };
      this.state.reputation = Math.min(5, +(this.state.reputation + 0.04).toFixed(2));
      this.state.hagglesWon += 1;
      this.unlockAchievement('haggle_master');
    } else {
      this.activeOrder = {
        ...this.activeOrder,
        haggleResolved: true,
        haggleAcceptedPrice: orig,
        quirkLine: 'والله شديت معي شوي… مش مشكلة هالمرة بس المرة الجاية راعينا!',
      };
      this.state.reputation = Math.max(1, +(this.state.reputation - 0.04).toFixed(2));
    }

    const cust = this.customers.find((c) => c.id === this.activeCustomerId);
    if (cust) {
      cust.order = { ...this.activeOrder };
      cust.angry = action === 'refuse';
      cust.servedHappy = action === 'accept';
    }
    this.emitHud(true);
  }

  completeSale(method: PaymentMethod) {
    if (!this.activeOrder || !this.activeCustomerId) return;
    const order = this.activeOrder;
    const cust = this.customers.find((c) => c.id === this.activeCustomerId);

    for (const item of order.items) {
      if ((this.state.stock[item.productId] ?? 0) < item.qty) {
        this.audio.playError();
        this.showToast(`ناقصك ${PRODUCT_MAP[item.productId].shortName} — اطلب من المورد!`, 'warning');
        return;
      }
    }

    for (const item of order.items) {
      this.state.stock[item.productId] -= item.qty;
    }

    const fastBonus = order.archetype === 'hurried' && order.patienceRatio > 0.5 ? order.tipIfFast : 0;
    const levelTipScale = this.state.shopLevel >= 4 ? 2 : 1;
    const totalTip = (order.baseTip + fastBonus) * levelTipScale;
    const basePrice = order.haggleAcceptedPrice ?? order.totalAmount;
    const finalTotal = Math.max(1, basePrice + totalTip);

    this.state.balances[method] += finalTotal;
    this.state.dailyRevenue += finalTotal;
    this.state.dailySalesCount += 1;
    this.state.totalSalesCount += 1;
    const qualityBoost = this.state.qualityScore * 0.04;
    this.state.reputation = Math.min(5, +(this.state.reputation + (fastBonus > 0 ? 0.07 : 0.04) + qualityBoost).toFixed(2));

    const itemSummary = order.items.map((i) => `${PRODUCT_MAP[i.productId].shortName} ×${i.qty}`).join('، ');
    this.recordTx('sale', `بيع: ${itemSummary}${totalTip > 0 ? ` + بقشيش ${totalTip}₪` : ''}`, finalTotal, method);

    this.updateTaskProgress('first_sales', this.state.dailySalesCount);
    this.updateTaskProgress('earn_100', this.state.dailyRevenue);
    const saleHour = (this.state.gameMinutes % 1440) / 60;
    if (saleHour >= 18 || saleHour < 6) this.incrementTask('night_sales', 1);
    if (method !== 'cash') this.updateTaskProgress('digital_pay', 1);
    if (this.state.totalSalesCount >= 1) this.unlockAchievement('first_sale');
    if (this.state.totalSalesCount >= 5) this.unlockAchievement('five_sales');

    this.audio.playSale(method !== 'cash');
    this.spawnCoinBurst(STALL_POS.x, 1.5, STALL_POS.z + 0.6);
    this.showToast(
      `تم البيع! +${finalTotal} ₪ (${method === 'cash' ? 'كاش' : method === 'bop' ? 'بنك فلسطين' : method === 'jawwal' ? 'Jawwal Pay' : 'PalPay'})`,
      'success',
    );

    if (cust) {
      cust.state = 'leaving';
      cust.servedHappy = true;
      cust.angry = false;
      cust.targetX = cust.x > 0 ? 22 : -22;
      cust.targetZ = 3.2;
      if (cust.rig.waveIndicator) cust.rig.waveIndicator.visible = false;
    }
    this.playerHappyTimer = 3.0;

    this.activeOrder = null;
    this.activeCustomerId = null;
    this.syncStockVisibility();
    this.saveNow();
    this.emitHud(true);
  }

  buyStock(productId: ProductId, supplierId: SupplierId = 'abu_saeed') {
    this.audio.unlock();
    const def = PRODUCT_MAP[productId];
    const sup = SUPPLIERS.find((s) => s.id === supplierId) ?? SUPPLIERS[0];
    if (def.unlockLevel > this.state.shopLevel) {
      this.audio.playError();
      this.showToast(`افتح المستوى ${def.unlockLevel} أولاً لشراء هذا الصنف.`, 'warning');
      return;
    }
    const cost = Math.max(1, Math.round(def.wholesalePrice * def.bundleSize * sup.priceMultiplier));
    const paidMethod = this.payExpense(cost);
    if (!paidMethod) {
      this.audio.playError();
      this.showToast(`الرصيد غير كافٍ (${cost} ₪ مطلوب).`, 'warning');
      return;
    }

    this.state.stock[productId] = (this.state.stock[productId] ?? 0) + def.bundleSize;
    if (sup.qualityRepBonus > 0) {
      this.state.qualityScore = Math.min(1, +(this.state.qualityScore + 0.15).toFixed(2));
      this.state.reputation = Math.min(5, +(this.state.reputation + sup.qualityRepBonus).toFixed(2));
    }
    this.recordTx('restock', `توريد (${sup.id === 'haj_karim' ? 'الحاج كريم' : 'أبو سعيد'}): ${def.shortName} ×${def.bundleSize}`, -cost, paidMethod);
    this.audio.playButton();
    this.syncStockVisibility();
    this.showToast(`تم توريد ${def.bundleSize}× ${def.shortName}${sup.id === 'haj_karim' ? ' (جودة ممتازة!)' : ''}`, 'success');
    this.saveNow();
    this.emitHud(true);
  }

  setRetailPrice(productId: ProductId, price: number) {
    const def = PRODUCT_MAP[productId];
    this.state.retailPrices[productId] = THREE.MathUtils.clamp(Math.round(price), def.minRetailPrice, def.maxRetailPrice);
    this.saveNow();
    this.emitHud(true);
  }

  upgradeShop() {
    this.audio.unlock();
    const nextLevel = (this.state.shopLevel + 1) as ShopLevel;
    const def = SHOP_UPGRADES.find((u) => u.level === nextLevel);
    if (!def) return;

    const paidMethod = this.payExpense(def.cost);
    if (!paidMethod) {
      this.audio.playError();
      this.showToast(`تحتاج ${def.cost} ₪ للتطوير إلى «${def.title}».`, 'warning');
      return;
    }

    this.state.shopLevel = nextLevel;
    // Rival Abu Al-Abd upgrades too to keep the market rivalry fun!
    this.state.rivalLevel = Math.min(6, Math.max(this.state.rivalLevel, nextLevel - (nextLevel >= 3 ? 0 : 1)));
    this.state.reputation = Math.min(5, +(this.state.reputation + def.reputationBonus).toFixed(2));
    this.recordTx('upgrade', `تطوير المشروع: ${def.title}`, -def.cost, paidMethod);

    this.updateTaskProgress('upgrade_umbrella', nextLevel);
    this.updateTaskProgress('unlock_shop', nextLevel);
    this.updateTaskProgress('hire_staff', nextLevel);
    if (nextLevel === 2) this.unlockAchievement('level_2');
    if (nextLevel === 3) this.unlockAchievement('level_3');
    if (nextLevel === 5) this.unlockAchievement('level_5');
    if (nextLevel === 6) this.unlockAchievement('level_6');

    this.rebuildShopAndRival();
    this.spawnCoinBurst(STALL_POS.x, 2.3, STALL_POS.z + 0.4, 20);
    this.audio.playUpgrade();
    this.showToast(`مبروك! تطوّر المشروع إلى: ${def.title}!`, 'success');
    this.saveNow();
    this.emitHud(true);
  }

  claimTask(taskId: string) {
    this.audio.unlock();
    const task = this.state.tasks.find((t) => t.id === taskId);
    if (!task || task.claimed || task.progress < task.target) return;
    task.claimed = true;
    this.state.balances.cash += task.reward;
    this.recordTx('reward', `مكافأة مهمة: ${task.title}`, task.reward, 'cash');
    this.audio.playSale(true);
    this.showToast(`ألف مبروك! استلمت +${task.reward} ₪`, 'success');
    this.saveNow();
    this.emitHud(true);
  }

  private payExpense(amount: number): PaymentMethod | null {
    const total =
      this.state.balances.cash +
      this.state.balances.bop +
      this.state.balances.jawwal +
      this.state.balances.palpay;
    if (total < amount) return null;

    const order: PaymentMethod[] = ['cash', 'bop', 'jawwal', 'palpay'];
    let remaining = amount;
    let primary: PaymentMethod = 'cash';
    let picked = false;
    for (const m of order) {
      if (remaining <= 0) break;
      const take = Math.min(this.state.balances[m], remaining);
      if (take > 0) {
        if (!picked) {
          primary = m;
          picked = true;
        }
        this.state.balances[m] -= take;
        remaining -= take;
      }
    }
    this.state.dailyExpenses += amount;
    return primary;
  }

  private updateTaskProgress(id: string, value: number) {
    const t = this.state.tasks.find((x) => x.id === id);
    if (!t || t.claimed) return;
    t.progress = Math.max(t.progress, Math.min(t.target, value));
  }

  private incrementTask(id: string, delta: number) {
    const t = this.state.tasks.find((x) => x.id === id);
    if (!t || t.claimed) return;
    t.progress = Math.min(t.target, t.progress + delta);
  }

  private unlockAchievement(id: string) {
    const a = this.state.achievements.find((x) => x.id === id);
    if (a && !a.unlocked) a.unlocked = true;
  }

  private recordTx(
    kind: GameSaveState['transactions'][number]['kind'],
    label: string,
    amount: number,
    method: PaymentMethod,
  ) {
    this.state.transactions.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      day: this.state.day,
      timeText: formatTime(this.state.gameMinutes),
      kind,
      label,
      amount,
      method,
    });
    if (this.state.transactions.length > 40) this.state.transactions.length = 40;
  }

  private registerRigModel(rig: CharacterRig, key: ModelKey) {
    this.rigModelKeys.set(rig, key);
    if (this.modelLibrary.hasLoaded(key)) {
      this.attachGlbToRig(rig, key);
    }
  }

  private attachGlbToRig(rig: CharacterRig, key: ModelKey) {
    if (this.glbInstances.has(rig)) return;
    const inst = this.modelLibrary.instantiate(key, 1);
    if (!inst) return;
    // Keep procedural rig hidden as backup; retain wave indicator & root transform
    rig.body.visible = false;
    rig.leftLeg.visible = false;
    rig.rightLeg.visible = false;
    rig.root.add(inst.root);
    this.glbInstances.set(rig, inst);
  }

  private detachRigModel(rig: CharacterRig) {
    this.rigModelKeys.delete(rig);
    const inst = this.glbInstances.get(rig);
    if (inst) {
      inst.dispose();
      rig.root.remove(inst.root);
      this.glbInstances.delete(rig);
      rig.body.visible = true;
      rig.leftLeg.visible = true;
      rig.rightLeg.visible = true;
    }
  }

  private setRigGlbAction(rig: CharacterRig, action: ModelActionName, speed = 1) {
    const inst = this.glbInstances.get(rig);
    if (inst) inst.setAction(action, speed);
  }

  private rebuildShopAndRival() {
    for (const s of this.shop.staffRigs) this.detachRigModel(s);
    this.scene.remove(this.shop.group);
    this.shop = buildPlayerShop(this.state.shopLevel, this.textures);
    for (const s of this.shop.staffRigs) this.registerRigModel(s, 'staff');
    this.shop.group.position.set(STALL_POS.x, 0, STALL_POS.z);
    this.scene.add(this.shop.group);
    this.rebuildRivalMesh();
    this.rebuildColliders();
    this.syncStockVisibility();
  }

  private rebuildRivalMesh() {
    if (this.rivalRig) this.detachRigModel(this.rivalRig);
    this.scene.remove(this.rivalGroup);
    this.rivalGroup = buildRivalStall(this.textures, this.state.rivalLevel);
    this.rivalGroup.position.set(RIVAL_POS.x, 0, RIVAL_POS.z);
    this.rivalGroup.rotation.y = Math.PI;
    this.rivalRig = (this.rivalGroup.userData.rig as CharacterRig | undefined) ?? null;
    if (this.rivalRig) this.registerRigModel(this.rivalRig, 'rival');
    this.scene.add(this.rivalGroup);
  }

  private syncStockVisibility() {
    for (const p of PRODUCT_LIST) {
      const list = this.shop.productMeshes.get(p.id);
      if (!list) continue;
      const hasStock = (this.state.stock[p.id] ?? 0) > 0;
      for (const obj of list) obj.visible = hasStock;
    }
  }

  private showToast(text: string, tone: ToastNotice['tone'] = 'info') {
    this.toast = { id: this.toastSeq++, text, tone };
    this.toastTimer = 4.0;
    this.emitHud(true);
  }

  private spawnCoinBurst(x: number, y: number, z: number, count = 8) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.position.set(x, y, z);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.2 + Math.random() * 1.6;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 2.2,
        vz: Math.sin(angle) * speed,
        life: 0.9 + Math.random() * 0.35,
      });
    }
  }

  private spawnCraftBurst(x: number, y: number, z: number, isGreen: boolean, count = 4) {
    const mat = isGreen ? this.craftMatGreen : this.craftMatGold;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.craftGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25);
      mesh.rotation.set(Math.random() * 1.2, Math.random() * Math.PI, Math.random() * 1.2);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1.8 + Math.random() * 1.4,
        vz: (Math.random() - 0.5) * 1.5,
        life: 0.55 + Math.random() * 0.25,
      });
    }
  }

  private spawnInitialCustomer() {
    this.trySpawnCustomer(true);
  }

  private trySpawnCustomer(near = false) {
    const upgrade = SHOP_UPGRADES.find((u) => u.level === this.state.shopLevel)!;
    const activeCount = this.customers.filter((c) => c.state !== 'leaving').length;
    if (activeCount >= upgrade.maxQueue) return;

    const available = PRODUCT_LIST.filter((p) => {
      if (p.unlockLevel > this.state.shopLevel) return false;
      // Made-to-order cigarettes are ALWAYS requested even at 0 stock!
      if (p.id === 'loose_tobacco' || p.id === 'green_cig') return true;
      return (this.state.stock[p.id] ?? 0) > 0;
    });
    if (available.length === 0) return;

    const archetypes: CustomerArchetype[] = ['hurried', 'haggler', 'storyteller', 'elder', 'rival_visit'];
    const archetype = archetypes[Math.floor(Math.random() * archetypes.length)];
    const archDef = CUSTOMER_ARCHETYPES[archetype];

    const itemCount = Math.random() < 0.35 && available.length >= 2 ? 2 : 1;
    const chosenIds = new Set<ProductId>();
    const items: OrderItem[] = [];
    let totalAmount = 0;

    for (let i = 0; i < itemCount; i++) {
      // Strongly favor made-to-order cigarettes so player rolls orders fresh for customers
      let pick = available[Math.floor(Math.random() * available.length)];
      const rolledPool = available.filter((p) => p.id === 'loose_tobacco' || p.id === 'green_cig');
      if (i === 0 && rolledPool.length > 0 && Math.random() < 0.78) {
        pick = rolledPool[Math.floor(Math.random() * rolledPool.length)];
      }
      if (chosenIds.has(pick.id)) continue;
      chosenIds.add(pick.id);
      const isRolled = pick.id === 'green_cig' || pick.id === 'loose_tobacco';
      const stockHave = this.state.stock[pick.id] ?? 0;
      const desiredQty =
        pick.id === 'green_cig'
          ? 2 + Math.floor(Math.random() * 3)
          : pick.id === 'loose_tobacco'
            ? 1 + Math.floor(Math.random() * 3)
            : 1;
      const qty = isRolled ? desiredQty : Math.max(1, Math.min(stockHave || 1, desiredQty));
      const unitPrice = this.state.retailPrices[pick.id] ?? pick.baseRetailPrice;
      items.push({ productId: pick.id, qty, unitPrice });
      totalAmount += unitPrice * qty;
    }

    const canHaggle = archetype === 'haggler' && totalAmount >= 8;
    const offeredAmount = canHaggle ? Math.max(4, Math.round(totalAmount * 0.78)) : totalAmount;
    const payments: PaymentMethod[] = ['cash', 'cash', 'bop', 'jawwal', 'palpay'];
    const preferredPayment = payments[Math.floor(Math.random() * payments.length)];

    const usedSlots = new Set(this.customers.filter((c) => c.state !== 'leaving').map((c) => c.queueSlot));
    let queueSlot = 0;
    while (usedSlots.has(queueSlot)) queueSlot++;

    const slotX = -1.9 + queueSlot * 1.15;
    const slotZ = this.state.shopLevel >= 3 ? -0.25 : -0.6;
    const spawnSide = Math.random() > 0.5 ? 1 : -1;
    const startX = near ? slotX + spawnSide * 4.2 : spawnSide * 19;
    const startZ = near ? 1.8 : 2.6;

    const rig = buildCustomerRig(archetype, this.customerSeq, this.textures);
    const custModelKey: ModelKey =
      archetype === 'hurried'
        ? 'delivery'
        : archetype === 'haggler'
          ? 'young_man'
          : archetype === 'storyteller'
            ? 'woman'
            : archetype === 'elder'
              ? this.customerSeq % 2 === 0
                ? 'grandmother'
                : 'elder_man'
              : 'rival';
    this.registerRigModel(rig, custModelKey);
    rig.root.position.set(startX, 0, startZ);
    this.scene.add(rig.root);

    const id = `cust-${this.customerSeq++}`;
    const name = archDef.names[Math.floor(Math.random() * archDef.names.length)];
    const bubbleText = archDef.bubbles[Math.floor(Math.random() * archDef.bubbles.length)];

    const order: ActiveCustomerOrder = {
      customerId: id,
      name,
      archetype,
      archetypeLabel: archDef.label,
      greeting: archDef.greetings[Math.floor(Math.random() * archDef.greetings.length)],
      quirkLine: archDef.quirks[Math.floor(Math.random() * archDef.quirks.length)],
      items,
      totalAmount,
      offeredAmount,
      preferredPayment,
      patienceRatio: 1,
      tipIfFast: archDef.fastTip,
      baseTip: archDef.baseTip,
      canHaggle,
      haggleResolved: false,
      haggleAcceptedPrice: null,
    };

    this.customers.push({
      id,
      rig,
      name,
      archetype,
      state: 'walking_in',
      queueSlot,
      x: startX,
      z: startZ,
      targetX: slotX,
      targetZ: slotZ,
      speed: archetype === 'hurried' ? 2.9 : archetype === 'elder' ? 1.6 : 2.1,
      patienceMax: archDef.patienceSec,
      patienceLeft: archDef.patienceSec,
      order,
      bubbleText,
      animPhase: Math.random() * 6,
      blinkOffset: Math.random() * 4.5,
    });
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const nowSec = now * 0.001;
    this.lodFrameCount = (this.lodFrameCount + 1) & 0xffff;
    if (this.playerHappyTimer > 0) this.playerHappyTimer = Math.max(0, this.playerHappyTimer - dt);

    if (this.started) {
      this.stepSimulation(dt);
    } else {
      this.camYaw += dt * 0.14;
      this.updateCamera(dt, true);
      this.animateIdleCharacter(this.playerRig, now * 0.002);
      setCharacterExpression(this.playerRig, 'happy');
    }

    // Player blinking & live expression
    this.updateBlink(this.playerRig, 0.25, nowSec);
    if (this.started) {
      if (this.playerHappyTimer > 0) {
        setCharacterExpression(this.playerRig, 'happy');
      } else if (this.activeOrder) {
        setCharacterExpression(this.playerRig, 'talk', nowSec * 6.5);
      } else {
        setCharacterExpression(this.playerRig, 'neutral');
      }
    }

    // Gentle idle animations, blinking & LOD for hired staff, supplier & rival NPCs
    this.shop.staffRigs.forEach((s, idx) => {
      const worldX = STALL_POS.x + s.root.position.x;
      const worldZ = STALL_POS.z + s.root.position.z;
      applyCharacterLOD(s, Math.hypot(this.playerX - worldX, this.playerZ - worldZ), this.isSoftwareGl);
      this.animateIdleCharacter(s, now * 0.0026 + idx);
      this.updateBlink(s, 1.4 + idx, nowSec);
      setCharacterExpression(s, this.activeOrder ? 'happy' : 'neutral');
    });

    if (this.supplierRig) {
      const dSup = Math.hypot(this.playerX - SUPPLIER_POS.x, this.playerZ - SUPPLIER_POS.z);
      applyCharacterLOD(this.supplierRig, dSup, this.isSoftwareGl);
      if (this.supplierOpen) {
        this.animateTalkCharacter(this.supplierRig, nowSec * 3.1);
      } else {
        this.animateIdleCharacter(this.supplierRig, now * 0.0021 + 2.2);
        setCharacterExpression(this.supplierRig, dSup < 6 ? 'happy' : 'neutral');
      }
      this.updateBlink(this.supplierRig, 2.7, nowSec);
    }

    if (this.rivalRig) {
      const dRiv = Math.hypot(this.playerX - RIVAL_POS.x, this.playerZ - RIVAL_POS.z);
      applyCharacterLOD(this.rivalRig, dRiv, this.isSoftwareGl);
      if (this.rivalDialog) {
        this.animateTalkCharacter(this.rivalRig, nowSec * 3.5);
      } else {
        this.animateIdleCharacter(this.rivalRig, now * 0.002 + 3.4);
        setCharacterExpression(this.rivalRig, dRiv < 6 ? 'talk' : 'neutral', nowSec * 4.5);
      }
      this.updateBlink(this.rivalRig, 3.6, nowSec);
    }

    this.updateSeatedNpcs(dt, nowSec);
    this.updatePedestrians(dt, nowSec);
    this.updateFlagWave(nowSec);
    for (const inst of this.glbInstances.values()) {
      inst.update(dt);
    }
    this.updateParticles(dt);
    this.updateLighting(dt);
    this.updateSpeechBubbles();

    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }

    this.scheduleNextFrame();
  }

  private stepSimulation(dt: number) {
    const pausedByModal = Boolean(this.activeOrder || this.supplierOpen || this.activeEvent || this.dayReport);

    if (!pausedByModal) {
      // ~2.2 real minutes per full day-to-night cycle so lighting shifts feel lively
      this.state.gameMinutes += dt * 6.5;
      if (this.state.gameMinutes >= 1410) {
        this.finishCurrentDay();
      }
    }

    // Power outage countdown
    if (this.powerOut) {
      this.powerOutSecondsLeft -= dt;
      if (this.powerOutSecondsLeft <= 0) {
        this.powerOut = false;
        this.powerOutSecondsLeft = 0;
        this.audio.playPowerBack();
        this.showToast('رجعت الكهرباء! نوّرت الحارة كلها!', 'success');
      }
    }

    // Random 2-choice comedic events
    if (!pausedByModal) {
      this.nextEventIn -= dt;
      if (this.nextEventIn <= 0) {
        this.nextEventIn = 52 + Math.random() * 32;
        const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        this.activeEvent = ev;
        this.audio.playEventChime();
        if (ev.id === 'power_cut') {
          this.powerOut = true;
          this.powerOutSecondsLeft = 20;
          this.audio.playPowerOut();
        }
        this.emitHud(true);
      }
    }

    // Automated hired staff serving customers (Levels 5 & 6)
    const upgrade = SHOP_UPGRADES.find((u) => u.level === this.state.shopLevel)!;
    if (upgrade.hasStaff > 0 && !pausedByModal) {
      this.staffTimer -= dt * upgrade.hasStaff;
      if (this.staffTimer <= 0) {
        this.staffTimer = 14.0;
        const target = this.customers.find((c) => c.state === 'waiting' && c.id !== this.activeCustomerId);
        if (target) {
          const allInStock = target.order.items.every((it) => (this.state.stock[it.productId] ?? 0) >= it.qty);
          if (allInStock) {
            for (const it of target.order.items) this.state.stock[it.productId] -= it.qty;
            const amount = target.order.totalAmount;
            this.state.balances.cash += amount;
            this.state.dailyRevenue += amount;
            this.state.dailySalesCount += 1;
            this.state.totalSalesCount += 1;
            this.state.staffSalesCount += 1;
            this.recordTx('staff', `الموظف باع لـ ${target.name}`, amount, 'cash');
            this.updateTaskProgress('first_sales', this.state.dailySalesCount);
            this.updateTaskProgress('earn_100', this.state.dailyRevenue);
            this.audio.playSale(false);
            this.spawnCoinBurst(STALL_POS.x + 1.0, 1.5, STALL_POS.z + 0.5, 5);
            this.showToast(`الموظف خدم ${target.name} (+${amount} ₪)`, 'success');
            target.state = 'leaving';
            target.targetX = target.x > 0 ? 22 : -22;
            target.targetZ = 3.2;
            if (target.rig.waveIndicator) target.rig.waveIndicator.visible = false;
            this.syncStockVisibility();
          }
        }
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.rivalDialogTimer > 0) {
      this.rivalDialogTimer -= dt;
      if (this.rivalDialogTimer <= 0) this.rivalDialog = null;
    }

    // Player movement with smooth wall-sliding collision
    let inX = 0;
    let inZ = 0;
    if (!pausedByModal) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
      inX += this.joyX;
      inZ += this.joyY;
    }

    const mag = Math.hypot(inX, inZ);
    const sprinting = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const moving = mag > 0.08;

    if (moving) {
      if (this.crafting) this.cancelCraft();
      const clampedMag = Math.min(1, mag);
      const nx = inX / mag;
      const nz = inZ / mag;
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      _moveDir.set(nx * cos + nz * sin, 0, -nx * sin + nz * cos);
      const speed = (sprinting ? 6.8 : 4.2) * clampedMag;
      const nextX = THREE.MathUtils.clamp(this.playerX + _moveDir.x * speed * dt, -56, 56);
      const nextZ = THREE.MathUtils.clamp(this.playerZ + _moveDir.z * speed * dt, -42.5, 43.5);

      if (!this.hitsCollider(nextX, this.playerZ, 0.44)) this.playerX = nextX;
      if (!this.hitsCollider(this.playerX, nextZ, 0.44)) this.playerZ = nextZ;

      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);

      this.playerAnimPhase += dt * (sprinting ? 14 : 9.5);
      this.animateWalkCharacter(this.playerRig, this.playerAnimPhase, sprinting ? 0.72 : 0.48);
    } else if (this.crafting && !pausedByModal) {
      this.crafting.elapsed += dt;
      this.crafting.puffTimer -= dt;
      const isGreen = this.crafting.productId === 'green_cig';
      if (this.crafting.puffTimer <= 0) {
        this.crafting.puffTimer = 0.28;
        this.spawnCraftBurst(
          this.playerX,
          1.18,
          this.playerZ + (this.state.shopLevel <= 2 ? 0.55 : -0.55),
          isGreen,
          2,
        );
      }
      this.animateCraftCharacter(this.playerRig, this.crafting.elapsed * 16);
      if (this.crafting.elapsed >= this.crafting.duration) {
        const done = this.crafting;
        this.crafting = null;
        this.state.stock[done.productId] = (this.state.stock[done.productId] ?? 0) + done.yieldQty;
        if (done.flavor === 'premium_gold') {
          this.state.reputation = Math.min(5, +(this.state.reputation + 0.05).toFixed(2));
        }
        this.syncStockVisibility();
        const def = PRODUCT_MAP[done.productId];
        this.audio.playSale(false);
        this.spawnCraftBurst(
          this.playerX,
          1.25,
          this.playerZ + (this.state.shopLevel <= 2 ? 0.55 : -0.55),
          isGreen,
          8,
        );
        const flavorNote =
          done.flavor === 'premium_gold'
            ? ' بنكهة فاخرة (+سمعة)'
            : done.flavor === 'mint_cheap'
              ? ' بنكهة شعبية'
              : '';
        this.showToast(`تم لفّ +${done.yieldQty} ${def.shortName}${flavorNote} بالماكينة!`, 'success');
        this.incrementTask('craft_batches', 1);
        if (done.returnToCustomerId) {
          const waitingCust = this.customers.find(
            (c) => c.id === done.returnToCustomerId && c.state === 'waiting',
          );
          if (waitingCust) {
            this.activeCustomerId = waitingCust.id;
            this.activeOrder = { ...waitingCust.order };
          }
        }
        this.saveNow();
        this.emitHud(true);
      }
    } else {
      this.playerAnimPhase += dt * 2.2;
      this.animateIdleCharacter(this.playerRig, this.playerAnimPhase);
    }

    this.audio.tickAmbient(dt, moving, sprinting);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    // Customer spawn
    this.spawnTimer -= dt * upgrade.customerSpeedBonus;
    if (this.spawnTimer <= 0) {
      this.trySpawnCustomer(false);
      this.spawnTimer = 8.5 + Math.random() * 4.5;
    }

    this.updateCustomers(dt, pausedByModal);
    this.updatePickups(dt, performance.now() * 0.001);
    this.updateInteractTarget();
    this.updateCamera(dt, false);

    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 12) {
      this.autosaveTimer = 0;
      this.saveNow();
    }
  }

  private hitsCollider(x: number, z: number, r: number): boolean {
    for (const box of this.colliders) {
      if (x + r > box.min.x && x - r < box.max.x && z + r > box.min.y && z - r < box.max.y) {
        return true;
      }
    }
    return false;
  }

  private updateCustomers(dt: number, pausedByModal: boolean) {
    const nowSec = performance.now() * 0.001;
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const dx = c.targetX - c.x;
      const dz = c.targetZ - c.z;
      const dist = Math.hypot(dx, dz);
      const distToPlayer = Math.hypot(this.playerX - c.x, this.playerZ - c.z);
      applyCharacterLOD(c.rig, distToPlayer, this.isSoftwareGl);
      this.updateBlink(c.rig, c.blinkOffset, nowSec);

      if (c.state === 'walking_in' || c.state === 'leaving') {
        if (dist > 0.16) {
          const step = Math.min(dist, c.speed * dt);
          c.x += (dx / dist) * step;
          c.z += (dz / dist) * step;
          c.rig.root.position.set(c.x, 0, c.z);
          const targetYaw = Math.atan2(dx, dz);
          let yDiff = targetYaw - c.rig.root.rotation.y;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          c.rig.root.rotation.y += yDiff * Math.min(1, dt * 10);
          c.animPhase += dt * 9.0;
          this.animateWalkCharacter(c.rig, c.animPhase, 0.52);
          setCharacterExpression(c.rig, c.servedHappy ? 'happy' : c.angry ? 'angry' : 'neutral');
        } else if (c.state === 'walking_in') {
          c.state = 'waiting';
          c.rig.root.rotation.y = Math.PI;
          if (c.rig.waveIndicator) c.rig.waveIndicator.visible = true;
        } else {
          this.detachRigModel(c.rig);
          this.scene.remove(c.rig.root);
          this.customers.splice(i, 1);
          continue;
        }
      } else if (c.state === 'waiting') {
        c.animPhase += dt * 3;
        this.animateIdleCharacter(c.rig, c.animPhase);
        c.rig.rightArm.rotation.x = THREE.MathUtils.lerp(c.rig.rightArm.rotation.x, -2.05, 0.16);
        c.rig.rightArm.rotation.z = Math.sin(c.animPhase * 2.8) * 0.22 - 0.15;
        c.rig.rightForearm.rotation.x = THREE.MathUtils.lerp(c.rig.rightForearm.rotation.x, -0.45 + Math.sin(c.animPhase * 2.8) * 0.25, 0.2);
        c.rig.rightHand.rotation.z = Math.sin(c.animPhase * 5.2) * 0.24;

        if (c.angry) {
          setCharacterExpression(c.rig, 'angry');
        } else if (c.servedHappy) {
          setCharacterExpression(c.rig, 'happy');
        } else if (c.order.patienceRatio < 0.25) {
          setCharacterExpression(c.rig, 'surprised');
        } else if (c.order.patienceRatio < 0.45) {
          setCharacterExpression(c.rig, 'angry');
        } else {
          setCharacterExpression(c.rig, 'talk', c.animPhase * 2.4);
        }

        if (c.rig.waveIndicator) {
          c.rig.waveIndicator.position.y = 2.38 + Math.sin(c.animPhase * 2) * 0.08;
          c.rig.waveIndicator.rotation.y += dt * 2.4;
        }

        if (!pausedByModal && this.activeCustomerId !== c.id) {
          c.patienceLeft -= dt * (this.powerOut ? 1.35 : 1.0);
          c.order.patienceRatio = Math.max(0, c.patienceLeft / c.patienceMax);
          if (c.patienceLeft <= 0) {
            c.state = 'leaving';
            c.angry = true;
            c.servedHappy = false;
            c.targetX = c.x >= 0 ? 22 : -22;
            c.targetZ = 3.2;
            if (c.rig.waveIndicator) c.rig.waveIndicator.visible = false;
            this.state.reputation = Math.max(1, +(this.state.reputation - 0.1).toFixed(2));
            this.showToast(`${c.name} زعل ومشي لأنه استنى كثير!`, 'warning');
          }
        }
      }
    }
  }

  private updateSpeechBubbles() {
    if (!this.started || this.activeOrder || this.activeEvent || this.dayReport || this.supplierOpen) {
      this.speechBubbles = [];
      return;
    }

    const bubbles: SpeechBubblePoint[] = [];
    const waiting = this.customers.filter((c) => c.state === 'waiting').slice(0, 2);
    for (const c of waiting) {
      _projVec.set(c.x, 2.7, c.z).project(this.camera);
      if (_projVec.z < -1 || _projVec.z > 1) continue;
      const sx = (_projVec.x * 0.5 + 0.5) * 100;
      const sy = (-_projVec.y * 0.5 + 0.5) * 100;
      if (sx < 8 || sx > 92 || sy < 14 || sy > 76) continue;
      bubbles.push({
        id: c.id,
        speaker: c.name,
        text: c.bubbleText,
        screenX: sx,
        screenY: sy,
        accent: CUSTOMER_ARCHETYPES[c.archetype].accent,
      });
    }
    this.speechBubbles = bubbles;
  }

  private updateSeatedNpcs(dt: number, nowSec: number) {
    for (const s of this.seatedNpcs) {
      const dist = Math.hypot(this.playerX - s.x, this.playerZ - s.z);
      applyCharacterLOD(s.rig, dist, this.isSoftwareGl);
      if (dist > 44 && (this.lodFrameCount & 1) === 1) continue;
      s.phase += dt * 2.4;
      const isTalkingNow = (Math.sin(nowSec * 0.55 + s.blinkOffset) > 0) === s.talking;
      this.animateSitCharacter(s.rig, s.phase, isTalkingNow);
      setCharacterExpression(s.rig, isTalkingNow ? 'talk' : 'happy', s.phase * 3.1);
      this.updateBlink(s.rig, s.blinkOffset, nowSec);
    }
  }

  private updatePedestrians(dt: number, nowSec: number) {
    for (const p of this.pedestrians) {
      if (p.axis === 'x') {
        p.x += p.dir * p.speed * dt;
        if (p.x > p.maxPos) {
          p.dir = -1;
          p.rig.root.rotation.y = -Math.PI / 2;
        } else if (p.x < p.minPos) {
          p.dir = 1;
          p.rig.root.rotation.y = Math.PI / 2;
        }
      } else {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.maxPos) {
          p.dir = -1;
          p.rig.root.rotation.y = Math.PI;
        } else if (p.z < p.minPos) {
          p.dir = 1;
          p.rig.root.rotation.y = 0;
        }
      }
      p.rig.root.position.set(p.x, 0, p.z);
      const dist = Math.hypot(this.playerX - p.x, this.playerZ - p.z);
      applyCharacterLOD(p.rig, dist, this.isSoftwareGl);
      p.phase += dt * 7;
      // Throttle distant pedestrian animation math for smooth Redmi Note 14 Pro FPS
      if (dist > 38 && (this.lodFrameCount & 1) === 1) continue;
      this.animateWalkCharacter(p.rig, p.phase, 0.38);
      if (dist < 23) this.updateBlink(p.rig, p.blinkOffset, nowSec);
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += dt * 8;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updateInteractTarget() {
    let best: InteractPrompt = { type: null, label: '' };
    let ringPos: { x: number; z: number } | null = null;
    let bestDist = 3.2;

    for (const c of this.customers) {
      if (c.state !== 'waiting') continue;
      const d = Math.hypot(this.playerX - c.x, this.playerZ - c.z);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'customer', label: `بيع لـ ${c.name} (${c.order.archetypeLabel})`, targetId: c.id };
        ringPos = { x: c.x, z: c.z };
      }
    }

    if (!best.type) {
      const dSup = Math.hypot(this.playerX - SUPPLIER_POS.x, this.playerZ - SUPPLIER_POS.z);
      if (dSup < 3.4) {
        best = { type: 'supplier', label: 'توريد بضائع (موردان)' };
        ringPos = SUPPLIER_POS;
      }
    }

    if (!best.type) {
      const dRiv = Math.hypot(this.playerX - RIVAL_POS.x, this.playerZ - RIVAL_POS.z);
      if (dRiv < 3.2) {
        best = { type: 'rival', label: 'حكي مع أبو العبد' };
        ringPos = RIVAL_POS;
      }
    }

    if (!best.type) {
      const dStall = Math.hypot(this.playerX - STALL_POS.x, this.playerZ - (STALL_POS.z + 1.5));
      if (dStall < 3.1) {
        const hasWaiter = this.customers.some((c) => c.state === 'waiting');
        best = { type: 'stall', label: hasWaiter ? 'استقبال الزبون عند البسطة' : 'تفقّد البسطة' };
        ringPos = { x: STALL_POS.x, z: STALL_POS.z + 1.6 };
      }
    }

    this.interactPrompt = best;
    if (ringPos) {
      this.interactRing.visible = true;
      this.interactRing.position.set(ringPos.x, 0.05, ringPos.z);
    } else {
      this.interactRing.visible = false;
    }
  }

  private updateCamera(dt: number, titleMode: boolean) {
    const focusX = titleMode ? STALL_POS.x : this.playerX;
    const focusZ = titleMode ? STALL_POS.z + 0.8 : this.playerZ;
    const focusY = titleMode ? 1.6 : 1.38;
    _camTarget.set(focusX, focusY, focusZ);

    const dist = titleMode ? 10.2 : this.camDist;
    const pitch = titleMode ? 0.34 : this.camPitch;
    // Keep camera smoothly inside the sprawling 120x100m city boundaries
    const rawX = focusX + Math.sin(this.camYaw) * Math.cos(pitch) * dist;
    const rawZ = focusZ + Math.cos(this.camYaw) * Math.cos(pitch) * dist;
    const safeX = titleMode ? rawX : THREE.MathUtils.clamp(rawX, -60, 60);
    const safeZ = titleMode ? rawZ : THREE.MathUtils.clamp(rawZ, -46.5, 47.5);
    _desiredCamPos.set(safeX, focusY + Math.sin(pitch) * dist, safeZ);

    const lambda = titleMode ? 2.5 : 8.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, lambda, dt || 0.016);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, lambda, dt || 0.016);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, lambda, dt || 0.016);
    this.camera.lookAt(_camTarget);
  }

  private updateLighting(_dt: number) {
    const hour = (this.state.gameMinutes % 1440) / 60;
    const duskT = THREE.MathUtils.smoothstep(hour, 15.8, 18.4);
    const nightT = THREE.MathUtils.smoothstep(hour, 17.8, 20.0);

    _skyTmp.copy(_skyDay).lerp(_skyDusk, duskT).lerp(_skyNight, nightT);
    _sunTmp.copy(_sunDay).lerp(_sunDusk, duskT).lerp(_sunNight, nightT);
    _hemiTmp.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightT);

    const outageDim = this.powerOut ? 0.58 : 1;
    (this.scene.background as THREE.Color).copy(_skyTmp);
    if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.copy(_skyTmp);

    const sunAngle = THREE.MathUtils.mapLinear(Math.min(20, Math.max(8, hour)), 8, 20, 0.3, 2.8);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.position.set(
      this.playerX + Math.cos(sunAngle) * 18,
      Math.max(6, Math.sin(sunAngle) * 22),
      this.playerZ + 12,
    );
    this.sunLight.color.copy(_sunTmp);
    this.sunLight.intensity = THREE.MathUtils.lerp(1.75, 0.32, nightT) * (this.powerOut && nightT > 0.3 ? 0.72 : 1);

    this.hemiLight.color.copy(_hemiTmp);
    this.hemiLight.groundColor.copy(_hemiGround);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.28, nightT) * outageDim;

    // Position Sun, Moon & Stars relative to player so they stay visible across the whole city
    const sunArc = THREE.MathUtils.mapLinear(Math.min(19.5, Math.max(6.5, hour)), 6.5, 19.5, 0.2, Math.PI - 0.2);
    this.sunDisc.visible = nightT < 0.85;
    this.sunDisc.position.set(
      this.playerX + Math.cos(sunArc) * 86,
      Math.max(-6, Math.sin(sunArc) * 62),
      this.playerZ - 76,
    );
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.copy(_sunDay).lerp(_sunDusk, duskT);

    this.moonDisc.visible = nightT > 0.15 || hour < 6.5;
    this.moonDisc.position.set(
      this.playerX - 42,
      THREE.MathUtils.lerp(18, 52, nightT),
      this.playerZ - 78,
    );

    this.starField.position.set(this.playerX, 0, this.playerZ);
    this.starMat.opacity = Math.max(0, (nightT - 0.12) * 1.1);
    this.starField.visible = this.starMat.opacity > 0.02;

    const bulbsGlow = !this.powerOut && (nightT > 0.08 || duskT > 0.4);
    this.world.stringBulbMat.emissiveIntensity = bulbsGlow ? THREE.MathUtils.lerp(1.1, 2.65, nightT) : 0.05;
    for (const m of this.shop.streetLightMeshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = bulbsGlow ? 2.4 : 0.06;
    }
    for (const l of this.shop.lanternLights) {
      l.intensity = this.powerOut ? 3.2 : THREE.MathUtils.lerp(0.35, 3.1, nightT);
    }
  }

  private updateBlink(rig: CharacterRig, offset: number, nowSec: number) {
    const cycle = (nowSec + offset) % 3.9;
    let blink = 0;
    if (cycle > 3.72) {
      const t = (cycle - 3.72) / 0.18;
      blink = Math.sin(t * Math.PI);
    }
    const sy = Math.max(0.05, blink);
    rig.leftEyelid.scale.y = sy;
    rig.rightEyelid.scale.y = sy;
  }

  private updateFlagWave(nowSec: number) {
    const flag = this.world.flagMesh;
    const rest = this.world.flagRestPos;
    if (!flag || !rest) return;
    const pos = flag.geometry.attributes.position;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = rest[i]; // -1.6 .. +1.6
      const pinned = (x + 1.6) / 3.2; // 0 at pole, 1 at flying tip
      arr[i + 2] =
        Math.sin(pinned * 4.6 - nowSec * 3.2) * 0.24 * pinned +
        Math.cos(rest[i + 1] * 2.1 - nowSec * 2.1) * 0.05 * pinned;
    }
    pos.needsUpdate = true;
  }

  private animateWalkCharacter(rig: CharacterRig, phase: number, amp: number) {
    this.setRigGlbAction(rig, amp > 0.6 ? 'run' : 'walk', amp > 0.6 ? 1.15 : 1.0);
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const isSprint = amp > 0.6;
    const legAmp = rig.isFemale ? amp * 0.52 : amp;

    // Legs with realistic trailing-knee bend (softer stride inside long Palestinian thobe)
    rig.leftLeg.rotation.x = s * legAmp;
    rig.rightLeg.rotation.x = -s * legAmp;
    rig.leftShin.rotation.x = Math.max(0, -s) * legAmp * 1.05 + (isSprint ? 0.18 : 0.05);
    rig.rightShin.rotation.x = Math.max(0, s) * legAmp * 1.05 + (isSprint ? 0.18 : 0.05);

    if (rig.isHoldingBox) {
      // Delivery worker cradling parcel box forward with both hands
      rig.leftArm.rotation.x = -0.62 + c * 0.04;
      rig.rightArm.rotation.x = -0.62 - c * 0.04;
      rig.leftArm.rotation.z = -0.18;
      rig.rightArm.rotation.z = 0.18;
      rig.leftForearm.rotation.x = -0.92;
      rig.rightForearm.rotation.x = -0.92;
      rig.leftHand.rotation.x = 0.1;
      rig.rightHand.rotation.x = 0.1;
    } else if (rig.hasCane) {
      // Elder swinging left arm naturally while right arm guides walking cane
      rig.leftArm.rotation.x = -s * amp * 0.72;
      rig.leftArm.rotation.z = -0.06;
      rig.leftForearm.rotation.x = -(0.24 + Math.max(0, -s) * amp * 0.5);
      rig.rightArm.rotation.x = -0.28 + s * 0.14;
      rig.rightArm.rotation.z = 0.12;
      rig.rightForearm.rotation.x = -0.35;
      rig.leftHand.rotation.x = c * amp * 0.1;
      rig.rightHand.rotation.x = -0.1;
    } else {
      // Opposite arms with curled elbows and subtle wrist follow-through
      rig.leftArm.rotation.x = -s * amp * 0.85;
      rig.rightArm.rotation.x = s * amp * 0.85;
      rig.leftArm.rotation.z = -0.06;
      rig.rightArm.rotation.z = 0.06;
      rig.leftForearm.rotation.x = -(0.28 + Math.max(0, -s) * amp * 0.65);
      rig.rightForearm.rotation.x = -(0.28 + Math.max(0, s) * amp * 0.65);
      rig.leftHand.rotation.x = c * amp * 0.14;
      rig.rightHand.rotation.x = -c * amp * 0.14;
    }
    rig.leftHand.rotation.z = 0;
    rig.rightHand.rotation.z = 0;

    // Pelvis bounce, lateral shift, torso counter-twist, and forward lean
    rig.body.position.y = 0.86 + Math.abs(c) * (isSprint ? 0.075 : 0.045);
    rig.body.rotation.z = s * 0.036;
    rig.torso.rotation.x = isSprint ? 0.16 : rig.hasCane ? 0.09 : 0.05;
    rig.torso.rotation.y = rig.isHoldingBox ? -s * 0.04 : -s * 0.11;
    rig.head.rotation.x = isSprint ? -0.1 : -0.02;
    rig.head.rotation.y = s * 0.06;
  }

  private animateIdleCharacter(rig: CharacterRig, phase: number, skipGlbAction = false) {
    if (!skipGlbAction) this.setRigGlbAction(rig, 'idle', 1);
    const k = 0.14;
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, k);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, k);
    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, 0.04, k);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, 0.04, k);

    if (rig.isHoldingBox) {
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.62, k);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.62, k);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.18, k);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.18, k);
      rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.92, k);
      rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, -0.92, k);
    } else if (rig.hasCane) {
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, Math.sin(phase) * 0.04, k);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.25, k);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.05, k);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.12, k);
      rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.18, k);
      rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, -0.34, k);
    } else {
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, Math.sin(phase) * 0.045, k);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -Math.sin(phase) * 0.045, k);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.05, k);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.05, k);
      rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, -0.18, k);
      rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, -0.18, k);
    }
    rig.leftHand.rotation.x = THREE.MathUtils.lerp(rig.leftHand.rotation.x, Math.sin(phase * 0.9) * 0.05, k);
    rig.rightHand.rotation.x = THREE.MathUtils.lerp(rig.rightHand.rotation.x, -Math.sin(phase * 0.9) * 0.05, k);
    rig.leftHand.rotation.z = THREE.MathUtils.lerp(rig.leftHand.rotation.z, 0, k);
    rig.rightHand.rotation.z = THREE.MathUtils.lerp(rig.rightHand.rotation.z, 0, k);

    rig.body.position.y = THREE.MathUtils.lerp(rig.body.position.y, 0.86 + Math.sin(phase * 1.25) * 0.02, k);
    rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, Math.sin(phase * 0.6) * 0.015, k);
    rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, Math.sin(phase * 1.25) * 0.02, k);
    rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, 0, k);
    rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, 0, k);
    rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, Math.sin(phase * 0.55) * 0.14, k * 0.7);
  }

  private animateTalkCharacter(rig: CharacterRig, phase: number) {
    const s = Math.sin(phase);
    const c = Math.cos(phase * 1.4);
    this.animateIdleCharacter(rig, phase * 0.55, true);
    this.setRigGlbAction(rig, 'talk', 1);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.68 + s * 0.22, 0.2);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.78 - c * 0.28, 0.2);
    rig.leftArm.rotation.z = -0.14 + s * 0.06;
    rig.rightArm.rotation.z = 0.16 + c * 0.08;
    rig.leftForearm.rotation.x = -0.82 + c * 0.2;
    rig.rightForearm.rotation.x = -0.94 - s * 0.26;
    rig.leftHand.rotation.x = s * 0.18;
    rig.rightHand.rotation.x = -c * 0.22;
    rig.head.rotation.x = s * 0.08;
    rig.head.rotation.y = Math.sin(phase * 0.7) * 0.16;
    setCharacterExpression(rig, 'talk', phase * 2.2);
  }

  private animateSitCharacter(rig: CharacterRig, phase: number, talking: boolean) {
    this.setRigGlbAction(rig, talking ? 'talk' : 'sit', 1);
    const s = Math.sin(phase);
    const c = Math.cos(phase * 0.8);
    // Lower pelvis to rest squarely on the 0.44m tea-stall chair
    rig.body.position.y = THREE.MathUtils.lerp(rig.body.position.y, 0.5, 0.25);
    rig.body.rotation.z = s * 0.015;
    rig.leftLeg.rotation.x = -1.52;
    rig.rightLeg.rotation.x = -1.52;
    rig.leftShin.rotation.x = 1.48;
    rig.rightShin.rotation.x = 1.48;

    rig.torso.rotation.x = 0.06 + s * 0.025;
    rig.torso.rotation.y = c * 0.08;
    rig.head.rotation.x = talking ? -0.02 + s * 0.06 : 0.04 + s * 0.03;
    rig.head.rotation.y = c * 0.16;

    if (talking) {
      rig.leftArm.rotation.x = -0.88 + s * 0.18;
      rig.rightArm.rotation.x = -0.95 - c * 0.22;
      rig.leftForearm.rotation.x = -0.8 + c * 0.18;
      rig.rightForearm.rotation.x = -0.85 - s * 0.22;
      rig.leftHand.rotation.x = s * 0.16;
      rig.rightHand.rotation.x = -c * 0.18;
    } else {
      // Relaxed hands resting near thighs / tea table
      rig.leftArm.rotation.x = -0.62;
      rig.rightArm.rotation.x = -0.62 + Math.max(0, Math.sin(phase * 0.45)) * -0.45;
      rig.leftForearm.rotation.x = -0.78;
      rig.rightForearm.rotation.x = -0.82 - Math.max(0, Math.sin(phase * 0.45)) * 0.35;
      rig.leftHand.rotation.x = 0.06;
      rig.rightHand.rotation.x = -0.04;
    }
    rig.leftArm.rotation.z = -0.08;
    rig.rightArm.rotation.z = 0.08;
  }

  private animateCraftCharacter(rig: CharacterRig, phase: number) {
    this.setRigGlbAction(rig, 'craft', 1);
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    // Steady stance leaning over the rolling table
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0.04, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.04, 0.2);
    rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, 0.08, 0.2);
    rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, 0.08, 0.2);

    rig.body.position.y = 0.84 + Math.abs(c) * 0.02;
    rig.body.rotation.z = s * 0.02;
    rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.24, 0.25);
    rig.torso.rotation.y = s * 0.06;
    rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, 0.34, 0.25);
    rig.head.rotation.y = s * 0.04;

    // Hands forward rubbing/rolling tobacco paper rhythmically
    rig.leftArm.rotation.x = -1.18 + s * 0.16;
    rig.rightArm.rotation.x = -1.18 - s * 0.16;
    rig.leftArm.rotation.z = 0.28 + c * 0.08;
    rig.rightArm.rotation.z = -0.28 - c * 0.08;
    rig.leftForearm.rotation.x = -0.72 + c * 0.24;
    rig.rightForearm.rotation.x = -0.72 - c * 0.24;
    rig.leftHand.rotation.x = s * 0.24;
    rig.rightHand.rotation.x = -s * 0.24;
    rig.leftHand.rotation.z = c * 0.14;
    rig.rightHand.rotation.z = -c * 0.14;
  }

  private saveNow() {
    saveGameState(this.state);
  }

  private emitHud(_force: boolean) {
    const b = this.state.balances;
    const hour = (this.state.gameMinutes % 1440) / 60;
    const upgrade = SHOP_UPGRADES.find((u) => u.level === this.state.shopLevel)!;

    this.miniMap = [
      { id: 'stall', x: STALL_POS.x, z: STALL_POS.z, kind: 'stall', label: this.state.shopLevel >= 3 ? 'المحل' : 'البسطة' },
      { id: 'supplier', x: SUPPLIER_POS.x, z: SUPPLIER_POS.z, kind: 'supplier', label: 'المورد' },
      { id: 'rival', x: RIVAL_POS.x, z: RIVAL_POS.z, kind: 'rival', label: 'أبو العبد' },
      ...(this.state.shopLevel === 6
        ? [{ id: 'branch', x: BRANCH2_POS.x, z: BRANCH2_POS.z, kind: 'branch' as const, label: 'فرع ٢' }]
        : []),
      { id: 'player', x: this.playerX, z: this.playerZ, kind: 'player', label: 'أنت' },
      ...this.pickups
        .filter((pk) => !pk.collected)
        .map((pk) => ({ id: pk.id, x: pk.x, z: pk.z, kind: 'pickup' as const })),
      ...this.customers
        .filter((c) => c.state !== 'leaving')
        .map((c) => ({ id: c.id, x: c.x, z: c.z, kind: 'customer' as const, label: c.name })),
    ];

    this.onHud({
      started: this.started,
      day: this.state.day,
      timeText: formatTime(this.state.gameMinutes),
      isNight: hour >= 18.5 || hour < 6,
      powerOut: this.powerOut,
      powerOutSecondsLeft: Math.ceil(this.powerOutSecondsLeft),
      shopLevel: this.state.shopLevel,
      rivalLevel: this.state.rivalLevel,
      reputation: this.state.reputation,
      qualityScore: this.state.qualityScore,
      dailyRent: upgrade.dailyRent,
      balances: { ...b },
      totalMoney: b.cash + b.bop + b.jawwal + b.palpay,
      stock: { ...this.state.stock },
      retailPrices: { ...this.state.retailPrices },
      dailySalesCount: this.state.dailySalesCount,
      totalSalesCount: this.state.totalSalesCount,
      dailyRevenue: this.state.dailyRevenue,
      dailyExpenses: this.state.dailyExpenses,
      staffSalesCount: this.state.staffSalesCount,
      transactions: this.state.transactions,
      tasks: this.state.tasks,
      achievements: this.state.achievements,
      queueCount: this.customers.filter((c) => c.state === 'waiting').length,
      muted: this.state.muted,
      interactPrompt: this.interactPrompt,
      activeOrder: this.activeOrder,
      activeEvent: this.activeEvent,
      dayReport: this.dayReport,
      rivalDialog: this.rivalDialog,
      supplierOpen: this.supplierOpen,
      toast: this.toast,
      miniMap: this.miniMap,
      speechBubbles: this.speechBubbles,
      playerYaw: this.playerYaw,
      crafting: this.crafting
        ? ({
            productId: this.crafting.productId,
            label: PRODUCT_MAP[this.crafting.productId].shortName,
            progress: Math.min(1, this.crafting.elapsed / this.crafting.duration),
            yieldQty: this.crafting.yieldQty,
            usedPaper: this.crafting.usedPaper,
          } satisfies CraftingHudState)
        : null,
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('webglcontextlost', this.handleWebglLost);

    for (const inst of this.glbInstances.values()) inst.dispose();
    this.glbInstances.clear();
    this.rigModelKeys.clear();
    this.modelLibrary.dispose();
    this.textures.dispose();
    this.coinGeo.dispose();
    this.coinMat.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
