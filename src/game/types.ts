export type ResourceId = 'wood' | 'plastic' | 'fabric' | 'paint' | 'metal' | 'electronics';

export type PackId = 'starter' | 'classic' | 'mechanical' | 'electronics_lab' | 'deluxe';

export type ToyId =
  | 'train'
  | 'bear'
  | 'blocks'
  | 'doll'
  | 'boardgame'
  | 'racecar'
  | 'windup_robot'
  | 'rc_car'
  | 'pixelboy'
  | 'drone'
  | 'castle';

export type MachineType = 'belt' | 'spawner' | 'assembler' | 'packer' | 'output';

export type ToolType = 'inspect' | 'demolish' | MachineType;

export type SceneMode = 'factory' | 'shop';

export type CameraPreset = 'iso' | 'top' | 'front';

export type TechId = 'fastFeeders' | 'qualityControl' | 'logisticsPack';

export interface ResourceDef {
  id: ResourceId;
  name: string;
  icon: string;
  color: string;
  hexColor: number;
  basePrice: number;
}

export interface ExpansionPackDef {
  id: PackId;
  name: string;
  desc: string;
  cost: number;
  toys: ToyId[];
}

export interface ToyDef {
  id: ToyId;
  pack: PackId;
  name: string;
  shortName: string;
  recipe: Partial<Record<ResourceId, number>>;
  craftTime: number;
  baseValue: number;
  tier: number;
}

export interface BuildingDef {
  id: MachineType;
  name: string;
  cost: number;
  icon: string;
}

export interface MachineState {
  uid: string;
  type: MachineType;
  dir: number; // 0: +X (Right), 1: +Z (Down), 2: -X (Left), 3: -Z (Up)
  level: number;
  broken: boolean;
  buffer: Partial<Record<ResourceId, number>>;
  progress: number;
  working: boolean;
  resource: ResourceId;
  recipe: ToyId;
  spawnTimer: number;
}

export interface BeltItem {
  uid: string;
  itemType: ResourceId | ToyId;
  isToy: boolean;
  packed: boolean;
  valueBonus: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  progress: number;
}

export interface DeliveryOrder {
  id: string;
  resId: ResourceId;
  amount: number;
  remainingTime: number;
}

export interface ShelfState {
  stock: number;
  price: number;
}

export interface ShopUpgrades {
  marketing: number;
  decor: number;
  capacity: number;
}

export interface GameState {
  money: number;
  day: number;
  timeMinutes: number;
  scene: SceneMode;
  activeRecipe: ToyId;
  unlockedPacks: PackId[];
  hallLevel: number;
  gridCols: number;
  gridRows: number;
  tech: Record<TechId, boolean>;
  resources: Record<ResourceId, number>;
  marketPrices: Record<ResourceId, number>;
  autoBuyResources: boolean;
  deliveries: DeliveryOrder[];
  inventory: Record<ToyId, number>;
  grid: (MachineState | null)[][];
  itemsOnBelts: BeltItem[];
  shop: {
    autoRestock: boolean;
    shelves: Record<ToyId, ShelfState>;
    upgrades: ShopUpgrades;
  };
  wheel: {
    freeSpinAvailable: boolean;
    lastFreeDay: number;
  };
  buffs: {
    speedBoost: number;
    customerRush: number;
  };
  stats: {
    totalSold: number;
    totalProduced: number;
    totalRevenue: number;
    totalExpenses: number;
  };
}

export interface CustomerState {
  uid: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'to_shelf' | 'to_cashier' | 'leaving';
  waitTimer: number;
  desiredToy: ToyId;
  carryingToy: ToyId | null;
  paidAmount: number;
  customerType: 'kid' | 'parent' | 'collector';
  bubble: string;
  bubbleTimer: number;
  shirtColor: string;
  animTimer: number;
  facingAngle: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  z?: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ToastMessage {
  id: string;
  msg: string;
  type: 'info' | 'success' | 'warn' | 'error';
}
