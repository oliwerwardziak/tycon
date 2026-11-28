import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SHOP_SHELF_LAYOUT } from '../game/constants';
import { createMachine, isToyUnlocked } from '../game/engine';
import {
  BeltItem,
  CameraPreset,
  CustomerState,
  FloatingText,
  GameState,
  MachineState,
  SceneMode,
  ToolType,
} from '../game/types';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import {
  createCashierCounterGroup,
  createMachineGroup,
  createPersonGroup,
  createResourceMesh,
  createShopShelfGroup,
  createToyMesh,
  MachineAnimRefs,
} from './models';

export interface SceneCallbacks {
  getState: () => GameState;
  getCustomers: () => CustomerState[];
  getFloatingTexts: () => FloatingText[];
  getCurrentTool: () => ToolType;
  getCurrentDir: () => number;
  getSelectedCell: () => { x: number; y: number } | null;
  onGridClick: (gx: number, gy: number) => void;
  onHoverCellChange: (cell: { x: number; y: number } | null) => void;
  onTick: (dt: number) => void;
}

const _vec3 = new THREE.Vector3();
const _targetVec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function makeTextSprite(text: string, color = '#ffffff', bgColor = 'rgba(15, 23, 42, 0.88)'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 26px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  return sprite;
}

export class SceneManager {
  private container: HTMLElement;
  private cb: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private mats: MaterialLibrary;
  private pmremTex: THREE.Texture;

  private factoryRoot = new THREE.Group();
  private shopRoot = new THREE.Group();
  private fxRoot = new THREE.Group();

  private factoryFloorMesh: THREE.Mesh | null = null;
  private factoryPickPlane: THREE.Mesh | null = null;
  private factoryEnvGroup = new THREE.Group();
  private machinesGroup = new THREE.Group();
  private itemsGroup = new THREE.Group();
  private hoverGhostGroup = new THREE.Group();
  private selectionRing: THREE.Mesh;

  private machineMeshMap = new Map<string, THREE.Group>();
  private itemMeshMap = new Map<string, THREE.Group>();
  private shelfMeshMap = new Map<string, { group: THREE.Group; snapshot: string }>();
  private customerMeshMap = new Map<string, { group: THREE.Group; snapshot: string; bubbleSprite?: THREE.Sprite; bubbleText?: string }>();
  private floatingSpriteMap = new Map<string, THREE.Sprite>();

  private shopFloorMesh: THREE.Mesh | null = null;
  private shopEnvGroup = new THREE.Group();
  private shopShelvesGroup = new THREE.Group();
  private shopCustomersGroup = new THREE.Group();

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverRaycast = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private builtHallSignature = '';
  private lastSceneMode: SceneMode | null = null;

  // Smooth camera preset animation
  private camAnimActive = false;
  private camTargetPos = new THREE.Vector3(0, 11, 10);
  private camTargetLook = new THREE.Vector3(0, 0, 0);

  constructor(container: HTMLElement, cb: SceneCallbacks) {
    this.container = container;
    this.cb = cb;
    this.isSoftwareGl = detectSoftwareGl();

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
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1320);
    this.scene.fog = new THREE.FogExp2(0x0d1320, 0.014);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremTex;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createMaterialLibrary(maxAniso, this.isSoftwareGl);

    this.camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.1,
      140
    );
    this.camera.position.set(0, 11.5, 10.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 30;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = 0.15;
    this.controls.target.set(0, 0.2, 0);
    this.controls.addEventListener('start', () => {
      this.camAnimActive = false;
    });

    this.setupLighting();

    // Selection ring on factory floor
    const ringGeo = new THREE.RingGeometry(0.42, 0.5, 4);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.rotateY(Math.PI / 4);
    this.selectionRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    this.selectionRing.position.y = 0.025;
    this.selectionRing.visible = false;

    this.factoryRoot.add(
      this.factoryEnvGroup,
      this.machinesGroup,
      this.itemsGroup,
      this.hoverGhostGroup,
      this.selectionRing
    );
    this.shopRoot.add(this.shopEnvGroup, this.shopShelvesGroup, this.shopCustomersGroup);
    this.scene.add(this.factoryRoot, this.shopRoot, this.fxRoot);

    this.buildShopShell();
    this.syncFactoryHall();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.applySceneVisibility(true);
    this.startLoop();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xcbe5ff, 0x262e3d, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3db, 1.55);
    key.position.set(11, 18, 12);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 48;
    const d = 14;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    rim.position.set(-12, 8, -10);
    this.scene.add(rim);
  }

  public setCameraPreset(preset: CameraPreset): void {
    const state = this.cb.getState();
    if (state.scene === 'factory') {
      const span = Math.max(state.gridCols, state.gridRows);
      if (preset === 'iso') {
        this.camTargetPos.set(0, span * 0.92, span * 0.85);
        this.camTargetLook.set(0, 0.2, 0);
      } else if (preset === 'top') {
        this.camTargetPos.set(0, span * 1.18, 1.2);
        this.camTargetLook.set(0, 0, 0);
      } else {
        this.camTargetPos.set(-span * 0.55, span * 0.58, span * 0.78);
        this.camTargetLook.set(0, 0.4, 0);
      }
    } else {
      if (preset === 'iso') {
        this.camTargetPos.set(0, 9.5, 9.8);
        this.camTargetLook.set(-0.8, 0.3, 0);
      } else if (preset === 'top') {
        this.camTargetPos.set(0, 14, 1.5);
        this.camTargetLook.set(0, 0, 0);
      } else {
        this.camTargetPos.set(-5.5, 5.2, 8.2);
        this.camTargetLook.set(0, 0.6, -0.5);
      }
    }
    this.camAnimActive = true;
  }

  private gridToWorld(gx: number, gy: number, cols: number, rows: number): { x: number; z: number } {
    return {
      x: gx - cols / 2 + 0.5,
      z: gy - rows / 2 + 0.5,
    };
  }

  private syncFactoryHall(): void {
    const state = this.cb.getState();
    const sig = `${state.gridCols}x${state.gridRows}`;
    if (this.builtHallSignature === sig) return;
    this.builtHallSignature = sig;

    while (this.factoryEnvGroup.children.length > 0) {
      const ch = this.factoryEnvGroup.children[0];
      this.factoryEnvGroup.remove(ch);
    }

    const W = state.gridCols;
    const H = state.gridRows;

    // Grounded concrete floor matching exact grid tiles
    const floorTex = this.mats.factoryFloorTex.clone();
    floorTex.repeat.set(W / 2, H / 2);
    floorTex.needsUpdate = true;
    const floorGeo = new THREE.PlaneGeometry(W, H);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.85,
      metalness: 0.08,
    });
    this.factoryFloorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.factoryFloorMesh.receiveShadow = true;
    this.factoryEnvGroup.add(this.factoryFloorMesh);

    // Invisible pick plane on layer 1 for raycasting
    const pickGeo = new THREE.PlaneGeometry(W, H);
    pickGeo.rotateX(-Math.PI / 2);
    this.factoryPickPlane = new THREE.Mesh(pickGeo, new THREE.MeshBasicMaterial({ visible: false }));
    this.factoryPickPlane.position.y = 0.01;
    this.factoryPickPlane.layers.set(1);
    this.factoryEnvGroup.add(this.factoryPickPlane);

    // Subtle crisp grid lines
    const gridHelper = new THREE.GridHelper(Math.max(W, H), Math.max(W, H), 0x475569, 0x1e293b);
    gridHelper.position.y = 0.012;
    gridHelper.scale.set(W / Math.max(W, H), 1, H / Math.max(W, H));
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.35;
    this.factoryEnvGroup.add(gridHelper);

    // Industrial outer perimeter base & low factory walls (north & left/right so view isn't blocked)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5, metalness: 0.35 });

    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.3, H + 1.2), wallMat);
    slab.position.y = -0.16;
    slab.receiveShadow = true;
    this.factoryEnvGroup.add(slab);

    // North back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 2.2, 0.35), wallMat);
    backWall.position.set(0, 1.0, -H / 2 - 0.25);
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    this.factoryEnvGroup.add(backWall);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, H + 0.4), wallMat);
    leftWall.position.set(-W / 2 - 0.25, 0.65, 0);
    leftWall.receiveShadow = true;
    this.factoryEnvGroup.add(leftWall);

    // Right wall with green shop doorway in the center
    const exitY = Math.floor(H / 2);
    const doorPos = this.gridToWorld(W - 1, exitY, W, H);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.3, H + 0.4), wallMat);
    rightWall.position.set(W / 2 + 0.25, 0.55, 0);
    rightWall.receiveShadow = true;
    this.factoryEnvGroup.add(rightWall);

    // Exit door to Shop
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.45, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x065f46, emissiveIntensity: 0.55, roughness: 0.35 })
    );
    doorFrame.position.set(W / 2 + 0.08, 0.72, doorPos.z);
    this.factoryEnvGroup.add(doorFrame);

    const doorSign = makeTextSprite('🚪 SKLEP', '#ecfdf5', 'rgba(6, 95, 70, 0.92)');
    doorSign.position.set(W / 2 + 0.08, 1.85, doorPos.z);
    this.factoryEnvGroup.add(doorSign);

    // Safety yellow floor border
    const borderFront = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.04, 0.14), trimMat);
    borderFront.position.set(0, 0.01, H / 2 + 0.12);
    this.factoryEnvGroup.add(borderFront);
  }

  private buildShopShell(): void {
    const W = 13;
    const H = 9.5;

    const floorGeo = new THREE.PlaneGeometry(W, H);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.mats.woodFloorTex,
      roughness: 0.65,
      metalness: 0.05,
    });
    this.shopFloorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.shopFloorMesh.receiveShadow = true;
    this.shopEnvGroup.add(this.shopFloorMesh);

    const brickMat = new THREE.MeshStandardMaterial({
      map: this.mats.brickWallTex,
      roughness: 0.85,
      metalness: 0.04,
    });
    const creamWall = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 });

    // Outer base
    const base = new THREE.Mesh(new THREE.BoxGeometry(W + 1.0, 0.3, H + 1.0), brickMat);
    base.position.y = -0.16;
    base.receiveShadow = true;
    this.shopEnvGroup.add(base);

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 2.6, 0.35), creamWall);
    backWall.position.set(0, 1.2, -H / 2 - 0.15);
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    this.shopEnvGroup.add(backWall);

    // Left & right low walls
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.6, H + 0.2), brickMat);
    sideL.position.set(-W / 2 - 0.15, 0.7, 0);
    sideL.receiveShadow = true;
    const sideR = sideL.clone();
    sideR.position.x = W / 2 + 0.15;
    this.shopEnvGroup.add(sideL, sideR);

    // Shop signboard on back wall
    const sign = makeTextSprite('★ SKLEP FIRMOWY ZABAWEK ★', '#fbbf24', 'rgba(15, 23, 42, 0.94)');
    sign.scale.set(5.2, 0.85, 1);
    sign.position.set(0, 2.25, -H / 2 + 0.1);
    this.shopEnvGroup.add(sign);

    // Cashier counter + Seller
    const counter = createCashierCounterGroup(this.mats);
    counter.position.set(-W * 0.33, 0, H * 0.22);
    this.shopEnvGroup.add(counter);

    const seller = createPersonGroup('#f59e0b', 'seller', null, this.mats);
    seller.position.set(-W * 0.33, 0, H * 0.33);
    seller.rotation.y = Math.PI;
    this.shopEnvGroup.add(seller);

    // Entrance welcome mat
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.03, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.9 })
    );
    matMesh.position.set(0.25, 0.015, H / 2 - 0.38);
    this.shopEnvGroup.add(matMesh);
  }

  private applySceneVisibility(forceCamera = false): void {
    const state = this.cb.getState();
    const mode = state.scene;
    this.factoryRoot.visible = mode === 'factory';
    this.shopRoot.visible = mode === 'shop';

    if (mode !== this.lastSceneMode || forceCamera) {
      this.lastSceneMode = mode;
      this.scene.background = new THREE.Color(mode === 'factory' ? 0x0d1320 : 0x162235);
      (this.scene.fog as THREE.FogExp2).color.setHex(mode === 'factory' ? 0x0d1320 : 0x162235);
      this.setCameraPreset('iso');
    }
  }

  private syncFactoryMeshes(elapsed: number): void {
    const state = this.cb.getState();
    this.syncFactoryHall();

    // Animate conveyor texture offset globally
    this.mats.beltTex.offset.x = -(elapsed * 1.4) % 1;

    // Reconcile machines
    const activeUids = new Set<string>();
    for (let y = 0; y < state.gridRows; y++) {
      for (let x = 0; x < state.gridCols; x++) {
        const m = state.grid[y]?.[x];
        if (!m) continue;
        activeUids.add(m.uid);
        const snap = `${m.type}|${m.dir}|${m.level}|${m.broken}|${m.resource}|${m.recipe}`;
        let group = this.machineMeshMap.get(m.uid);
        if (!group || group.userData.machineSnapshot !== snap) {
          if (group) {
            this.machinesGroup.remove(group);
          }
          group = createMachineGroup(m, this.mats);
          const pos = this.gridToWorld(x, y, state.gridCols, state.gridRows);
          group.position.set(pos.x, 0, pos.z);
          this.machinesGroup.add(group);
          this.machineMeshMap.set(m.uid, group);
        }

        // Per-frame mechanical animations
        const refs = group.userData.animRefs as MachineAnimRefs | undefined;
        if (refs) {
          if (refs.rotor && !m.broken) {
            const mult = m.working || m.type === 'packer' ? 3.5 : 0.6;
            refs.rotor.rotation.y += 0.016 * mult;
          }
          if (refs.stamp && !m.broken) {
            if (m.working) {
              refs.stamp.position.y = 0.78 - Math.abs(Math.sin(elapsed * 6.5)) * 0.22;
            } else {
              refs.stamp.position.y = 0.78;
            }
          }
          if (refs.progressBar) {
            refs.progressBar.scale.z = Math.max(0.02, m.progress);
          }
          if (refs.beacon) {
            const mat = refs.beacon.material as THREE.MeshStandardMaterial;
            if (m.broken) {
              mat.color.setHex(0xef4444);
              mat.emissive.setHex(0xef4444);
            } else if (m.working) {
              mat.color.setHex(0x34d399);
              mat.emissive.setHex(0x10b981);
            } else {
              mat.color.setHex(0xfbbf24);
              mat.emissive.setHex(0xb45309);
            }
          }
          if (refs.brokenSign) {
            refs.brokenSign.rotation.y = elapsed * 2.5;
            refs.brokenSign.position.y = 1.32 + Math.sin(elapsed * 4) * 0.08;
          }
        }
      }
    }

    for (const [uid, grp] of this.machineMeshMap.entries()) {
      if (!activeUids.has(uid)) {
        this.machinesGroup.remove(grp);
        this.machineMeshMap.delete(uid);
      }
    }

    // Reconcile items on belts
    const activeItemUids = new Set<string>();
    for (const it of state.itemsOnBelts) {
      activeItemUids.add(it.uid);
      const snap = `${it.itemType}|${it.packed}`;
      let mesh = this.itemMeshMap.get(it.uid);
      if (!mesh || mesh.userData.itemSnap !== snap) {
        if (mesh) this.itemsGroup.remove(mesh);
        mesh = it.isToy
          ? createToyMesh(it.itemType as BeltItem['itemType'] & ToyIdPlaceholder, this.mats, it.packed)
          : createResourceMesh(it.itemType as BeltItem['itemType'] & ResIdPlaceholder, this.mats);
        mesh.userData.itemSnap = snap;
        this.itemsGroup.add(mesh);
        this.itemMeshMap.set(it.uid, mesh);
      }
      const gx = it.x + (it.targetX - it.x) * it.progress;
      const gy = it.y + (it.targetY - it.y) * it.progress;
      const wp = this.gridToWorld(gx, gy, state.gridCols, state.gridRows);
      mesh.position.set(wp.x, 0.28, wp.z);
    }

    for (const [uid, grp] of this.itemMeshMap.entries()) {
      if (!activeItemUids.has(uid)) {
        this.itemsGroup.remove(grp);
        this.itemMeshMap.delete(uid);
      }
    }

    // Selection ring
    const sel = this.cb.getSelectedCell();
    if (sel) {
      const wp = this.gridToWorld(sel.x, sel.y, state.gridCols, state.gridRows);
      this.selectionRing.position.set(wp.x, 0.03, wp.z);
      this.selectionRing.visible = true;
    } else {
      this.selectionRing.visible = false;
    }
  }

  private updateHoverGhost(cell: { x: number; y: number } | null): void {
    while (this.hoverGhostGroup.children.length > 0) {
      this.hoverGhostGroup.remove(this.hoverGhostGroup.children[0]);
    }
    const state = this.cb.getState();
    if (!cell || state.scene !== 'factory') return;
    if (cell.x < 0 || cell.x >= state.gridCols || cell.y < 0 || cell.y >= state.gridRows) return;

    const tool = this.cb.getCurrentTool();
    const dir = this.cb.getCurrentDir();
    const wp = this.gridToWorld(cell.x, cell.y, state.gridCols, state.gridRows);

    if (tool === 'inspect' || tool === 'demolish') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.08, 0.96),
        new THREE.MeshBasicMaterial({
          color: tool === 'demolish' ? 0xef4444 : 0xfbbf24,
          transparent: true,
          opacity: 0.45,
        })
      );
      box.position.set(wp.x, 0.04, wp.z);
      this.hoverGhostGroup.add(box);
      return;
    }

    const previewMachine: MachineState = createMachine(tool, dir, state.activeRecipe);
    const ghost = createMachineGroup(previewMachine, this.mats);
    ghost.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = ((obj as THREE.Mesh).material as THREE.Material).clone();
        m.transparent = true;
        m.opacity = 0.52;
        (obj as THREE.Mesh).material = m;
      }
    });
    ghost.position.set(wp.x, 0, wp.z);
    this.hoverGhostGroup.add(ghost);
  }

  private syncShopMeshes(elapsed: number): void {
    const state = this.cb.getState();
    const W = 13;
    const H = 9.5;

    // 11 shelves
    SHOP_SHELF_LAYOUT.forEach((sd) => {
      const unlocked = isToyUnlocked(state, sd.toyId);
      const stock = state.shop.shelves[sd.toyId]?.stock || 0;
      const snap = `${unlocked}|${Math.min(stock, 6)}`;
      const existing = this.shelfMeshMap.get(sd.toyId);
      if (!existing || existing.snapshot !== snap) {
        if (existing) this.shopShelvesGroup.remove(existing.group);
        const grp = createShopShelfGroup(sd.toyId, unlocked, stock, this.mats);
        grp.position.set((sd.nx - 0.5) * W, 0, (sd.ny - 0.5) * H);
        this.shopShelvesGroup.add(grp);
        this.shelfMeshMap.set(sd.toyId, { group: grp, snapshot: snap });
      }
    });

    // Customers
    const customers = this.cb.getCustomers();
    const activeCust = new Set<string>();

    for (const c of customers) {
      activeCust.add(c.uid);
      const snap = `${c.shirtColor}|${c.customerType}|${c.carryingToy || 'none'}`;
      let entry = this.customerMeshMap.get(c.uid);
      if (!entry || entry.snapshot !== snap) {
        if (entry) this.shopCustomersGroup.remove(entry.group);
        const grp = createPersonGroup(c.shirtColor, c.customerType, c.carryingToy, this.mats);
        this.shopCustomersGroup.add(grp);
        entry = { group: grp, snapshot: snap };
        this.customerMeshMap.set(c.uid, entry);
      }

      const wx = (c.x - 0.5) * W;
      const wz = (c.y - 0.5) * H;
      entry.group.position.set(wx, 0, wz);
      entry.group.rotation.y = c.facingAngle;

      // Walking limb swing
      const parts = entry.group.userData.animParts as {
        legL: THREE.Object3D;
        legR: THREE.Object3D;
        armL: THREE.Object3D;
        armR: THREE.Object3D;
      };
      const isMoving = Math.hypot(c.targetX - c.x, c.targetY - c.y) > 0.02;
      if (parts && isMoving) {
        const swing = Math.sin(c.animTimer * 1.4) * 0.45;
        parts.legL.rotation.x = swing;
        parts.legR.rotation.x = -swing;
      }

      // Speech bubble sprite
      if (c.bubbleTimer > 0 && c.bubble) {
        if (entry.bubbleText !== c.bubble) {
          if (entry.bubbleSprite) entry.group.remove(entry.bubbleSprite);
          const sp = makeTextSprite(c.bubble, '#0f172a', 'rgba(255, 255, 255, 0.95)');
          sp.scale.set(1.5, 0.38, 1);
          sp.position.set(0, 1.55, 0);
          entry.group.add(sp);
          entry.bubbleSprite = sp;
          entry.bubbleText = c.bubble;
        }
        if (entry.bubbleSprite) entry.bubbleSprite.visible = true;
      } else if (entry.bubbleSprite) {
        entry.bubbleSprite.visible = false;
      }
    }

    for (const [uid, entry] of this.customerMeshMap.entries()) {
      if (!activeCust.has(uid)) {
        this.shopCustomersGroup.remove(entry.group);
        this.customerMeshMap.delete(uid);
      }
    }
    void elapsed;
  }

  private syncFloatingTexts(): void {
    const state = this.cb.getState();
    const fts = this.cb.getFloatingTexts();
    const active = new Set<string>();

    for (const ft of fts) {
      active.add(ft.id);
      let sp = this.floatingSpriteMap.get(ft.id);
      if (!sp) {
        sp = makeTextSprite(ft.text, ft.color, 'rgba(15, 23, 42, 0.85)');
        this.fxRoot.add(sp);
        this.floatingSpriteMap.set(ft.id, sp);
      }
      const progress = 1 - ft.life / ft.maxLife;
      if (state.scene === 'factory') {
        const wp = this.gridToWorld(ft.x, ft.y, state.gridCols, state.gridRows);
        sp.position.set(wp.x, 1.45 + progress * 1.1, wp.z);
      } else {
        sp.position.set((ft.x - 0.5) * 13, 1.45 + progress * 1.1, (ft.y - 0.5) * 9.5);
      }
      (sp.material as THREE.SpriteMaterial).opacity = Math.min(1, ft.life * 1.4);
    }

    for (const [id, sp] of this.floatingSpriteMap.entries()) {
      if (!active.has(id)) {
        this.fxRoot.remove(sp);
        sp.material.map?.dispose();
        sp.material.dispose();
        this.floatingSpriteMap.delete(id);
      }
    }
  }

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickFactoryCell(): { x: number; y: number } | null {
    const state = this.cb.getState();
    if (state.scene !== 'factory' || !this.factoryPickPlane) return null;
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.factoryPickPlane, false);
    if (hits.length === 0) return null;
    const pt = hits[0].point;
    const gx = Math.floor(pt.x + state.gridCols / 2);
    const gy = Math.floor(pt.z + state.gridRows / 2);
    if (gx < 0 || gx >= state.gridCols || gy < 0 || gy >= state.gridRows) return null;
    return { x: gx, y: gy };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 40) return;
    this.lastHoverRaycast = now;

    this.updatePointerNdc(e);
    const cell = this.pickFactoryCell();
    this.cb.onHoverCellChange(cell);
    this.updateHoverGhost(cell);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 7 || e.button !== 0) return; // Ignore orbit drags or right-click pan

    this.updatePointerNdc(e);
    const cell = this.pickFactoryCell();
    if (cell) {
      this.cb.onGridClick(cell.x, cell.y);
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('resize', this.handleResize);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (st === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.1, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this.cb.onTick(dt);
      this.applySceneVisibility(false);

      if (this.camAnimActive) {
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camTargetPos.x, 6, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camTargetPos.y, 6, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camTargetPos.z, 6, dt);
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camTargetLook.x, 6, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camTargetLook.y, 6, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camTargetLook.z, 6, dt);
        _vec3.copy(this.camera.position).sub(this.camTargetPos);
        _targetVec3.copy(this.controls.target).sub(this.camTargetLook);
        if (_vec3.length() < 0.05 && _targetVec3.length() < 0.05) {
          this.camAnimActive = false;
        }
      }

      this.controls.update();

      const state = this.cb.getState();
      if (state.scene === 'factory') {
        this.syncFactoryMeshes(elapsed);
      } else {
        this.syncShopMeshes(elapsed);
      }
      this.syncFloatingTexts();

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('resize', this.handleResize);

    this.controls.dispose();
    this.pmremTex.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

type ToyIdPlaceholder = import('../game/types').ToyId;
type ResIdPlaceholder = import('../game/types').ResourceId;
