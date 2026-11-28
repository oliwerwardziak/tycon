import {
  BUILDINGS,
  DIRS,
  EXPANSION_PACKS,
  HALL_SIZES,
  RESOURCES,
  SHOP_SHELF_LAYOUT,
  TECH_UPGRADES,
  TOYS,
} from './constants';
import { sfx } from './sound';
import {
  CustomerState,
  FloatingText,
  GameState,
  MachineState,
  MachineType,
  PackId,
  ResourceId,
  TechId,
  ToyDef,
  ToyId,
} from './types';

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export const SAVE_KEY = 'toy_factory_tycoon_3d_v1';

export function createMachine(
  type: MachineType,
  dir: number,
  activeRecipe: ToyId,
  extra: Partial<MachineState> = {}
): MachineState {
  return {
    uid: nextUid('m'),
    type,
    dir,
    level: 1,
    broken: false,
    buffer: {},
    progress: 0,
    working: false,
    resource: extra.resource || 'wood',
    recipe: extra.recipe || activeRecipe || 'train',
    spawnTimer: 0,
  };
}

export function createInitialShelves(): GameState['shop']['shelves'] {
  const shelves = {} as GameState['shop']['shelves'];
  (Object.values(TOYS) as ToyDef[]).forEach((toy) => {
    shelves[toy.id] = {
      stock: toy.id === 'train' ? 2 : toy.id === 'bear' ? 1 : 0,
      price: Math.round(toy.baseValue * 1.15),
    };
  });
  return shelves;
}

export function createDefaultGrid(): (MachineState | null)[][] {
  const cols = 12;
  const rows = 9;
  const grid: (MachineState | null)[][] = Array.from({ length: rows }, () =>
    Array<MachineState | null>(cols).fill(null)
  );
  // Startowa działająca linia dla Drewnianych Pociągów
  grid[4][1] = createMachine('spawner', 0, 'train', { resource: 'wood' });
  grid[4][2] = createMachine('belt', 0, 'train');
  grid[3][3] = createMachine('spawner', 1, 'train', { resource: 'paint' });
  grid[4][3] = createMachine('assembler', 0, 'train', { recipe: 'train' });
  grid[4][4] = createMachine('belt', 0, 'train');
  grid[4][5] = createMachine('packer', 0, 'train');
  grid[4][6] = createMachine('belt', 0, 'train');
  grid[4][7] = createMachine('output', 0, 'train');
  return grid;
}

export function createInitialGameState(): GameState {
  return {
    money: 2400,
    day: 1,
    timeMinutes: 8 * 60,
    scene: 'factory',
    activeRecipe: 'train',
    unlockedPacks: ['starter'],
    hallLevel: 1,
    gridCols: 12,
    gridRows: 9,
    tech: {
      fastFeeders: false,
      qualityControl: false,
      logisticsPack: false,
    },
    resources: {
      wood: 28,
      plastic: 20,
      fabric: 14,
      paint: 18,
      metal: 10,
      electronics: 8,
    },
    marketPrices: {
      wood: 4,
      plastic: 6,
      fabric: 7,
      paint: 5,
      metal: 11,
      electronics: 18,
    },
    autoBuyResources: false,
    deliveries: [],
    inventory: {
      train: 2,
      bear: 1,
      blocks: 1,
      doll: 0,
      boardgame: 0,
      racecar: 0,
      windup_robot: 0,
      rc_car: 0,
      pixelboy: 0,
      drone: 0,
      castle: 0,
    },
    grid: createDefaultGrid(),
    itemsOnBelts: [],
    shop: {
      autoRestock: true,
      shelves: createInitialShelves(),
      upgrades: {
        marketing: 1,
        decor: 1,
        capacity: 1,
      },
    },
    wheel: {
      freeSpinAvailable: true,
      lastFreeDay: 1,
    },
    buffs: {
      speedBoost: 0,
      customerRush: 0,
    },
    stats: {
      totalSold: 0,
      totalProduced: 0,
      totalRevenue: 0,
      totalExpenses: 0,
    },
  };
}

export function isToyUnlocked(state: GameState, toyId: ToyId): boolean {
  const toy = TOYS[toyId];
  return Boolean(toy && state.unlockedPacks.includes(toy.pack));
}

export function getUnlockedToys(state: GameState): ToyDef[] {
  return (Object.values(TOYS) as ToyDef[]).filter((t) => isToyUnlocked(state, t.id));
}

export function getEffectiveToyBaseValue(state: GameState, toyId: ToyId): number {
  const base = TOYS[toyId].baseValue;
  return state.tech.qualityControl ? Math.round(base * 1.4) : base;
}

export function getResourceBuyPrice(state: GameState, resId: ResourceId): number {
  const base = state.marketPrices[resId];
  return state.tech.logisticsPack ? Math.max(1, Math.round(base * 0.75)) : base;
}

export function getMaxShelfCapacity(state: GameState): number {
  return 6 + (state.shop.upgrades.capacity - 1) * 4;
}

export function spendMoney(state: GameState, amount: number): void {
  state.money -= amount;
  state.stats.totalExpenses += amount;
}

export function earnMoney(state: GameState, amount: number): void {
  state.money += amount;
  state.stats.totalRevenue += amount;
}

export function calculateQuickLineCost(toy: ToyDef): number {
  const numIngredients = Object.keys(toy.recipe).length;
  return (
    numIngredients * BUILDINGS.spawner.cost +
    2 * BUILDINGS.belt.cost +
    BUILDINGS.assembler.cost +
    BUILDINGS.packer.cost +
    BUILDINGS.output.cost
  );
}

export function isValidTargetForItem(state: GameState, x: number, y: number): boolean {
  if (x < 0 || x >= state.gridCols || y < 0 || y >= state.gridRows) return false;
  const m = state.grid[y]?.[x];
  return m !== null && m !== undefined && m.type !== 'spawner';
}

export interface SimCallbacks {
  onToast: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
  onFloatingText: (ft: Omit<FloatingText, 'id' | 'life' | 'maxLife'>) => void;
  onGridMutated?: () => void;
  onInspectorRefresh?: (x: number, y: number) => void;
}

export function handleAutoRestock(state: GameState, toyId: ToyId): void {
  const shelf = state.shop.shelves[toyId];
  if (!shelf) return;
  const maxCap = getMaxShelfCapacity(state);
  if (state.shop.autoRestock && shelf.stock < maxCap && state.inventory[toyId] > 0) {
    shelf.stock += 1;
    state.inventory[toyId] -= 1;
  }
}

export function updateFactorySimulation(
  state: GameState,
  dt: number,
  selectedCell: { x: number; y: number } | null,
  cb: SimCallbacks
): void {
  const speedMult = state.buffs.speedBoost > 0 ? 2.0 : 1.0;
  const feederTechMult = state.tech.fastFeeders ? 1.5 : 1.0;

  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      const m = state.grid[y]?.[x];
      if (!m || m.broken) continue;

      const lvlSpeed = 1 + (m.level - 1) * 0.35;

      // PODAJNIK SUROWCÓW
      if (m.type === 'spawner') {
        m.spawnTimer += dt * lvlSpeed * speedMult * feederTechMult;
        const interval = 2.5;
        if (m.spawnTimer >= interval) {
          const dir = DIRS[m.dir];
          const tx = x + dir.dx;
          const ty = y + dir.dy;
          const blocked = state.itemsOnBelts.some(
            (it) => Math.hypot(it.x - x, it.y - y) < 0.65 || Math.hypot(it.x - tx, it.y - ty) < 0.55
          );
          if (!blocked && isValidTargetForItem(state, tx, ty)) {
            if (state.resources[m.resource] > 0) {
              state.resources[m.resource] -= 1;
              m.spawnTimer = 0;
              state.itemsOnBelts.push({
                uid: nextUid('it'),
                itemType: m.resource,
                isToy: false,
                packed: false,
                valueBonus: 1.0,
                x,
                y,
                targetX: tx,
                targetY: ty,
                progress: 0,
              });
            } else {
              m.spawnTimer = interval * 0.8;
            }
          }
        }
      }

      // MASZYNA MONTAŻOWA
      if (m.type === 'assembler') {
        const toy = TOYS[m.recipe];
        let hasAll = true;
        for (const [resId, reqQty] of Object.entries(toy.recipe) as [ResourceId, number][]) {
          if ((m.buffer[resId] || 0) < reqQty) {
            hasAll = false;
            break;
          }
        }

        if (hasAll) {
          m.working = true;
          m.progress += (dt * lvlSpeed * speedMult) / toy.craftTime;
          if (m.progress >= 1) {
            const dir = DIRS[m.dir];
            const tx = x + dir.dx;
            const ty = y + dir.dy;
            const blocked = state.itemsOnBelts.some((it) => Math.hypot(it.x - tx, it.y - ty) < 0.6);
            if (!blocked && isValidTargetForItem(state, tx, ty)) {
              for (const [resId, reqQty] of Object.entries(toy.recipe) as [ResourceId, number][]) {
                m.buffer[resId] = (m.buffer[resId] || 0) - reqQty;
              }
              m.progress = 0;
              m.working = false;
              state.itemsOnBelts.push({
                uid: nextUid('it'),
                itemType: toy.id,
                isToy: true,
                packed: false,
                valueBonus: 1.0,
                x,
                y,
                targetX: tx,
                targetY: ty,
                progress: 0,
              });
              if (state.scene === 'factory') sfx.craft();
            } else {
              m.progress = 1;
            }
          }
        } else {
          m.working = false;
        }
      }
    }
  }

  // Ruch przedmiotów na taśmach
  const baseBeltSpeed = 1.55 * speedMult;
  for (let i = state.itemsOnBelts.length - 1; i >= 0; i--) {
    const it = state.itemsOnBelts[i];
    const currCell = state.grid[Math.round(it.y)]?.[Math.round(it.x)];
    const beltMult = currCell && currCell.type === 'belt' ? 1 + (currCell.level - 1) * 0.3 : 1;

    it.progress += dt * baseBeltSpeed * beltMult;
    if (it.progress >= 1) {
      it.x = it.targetX;
      it.y = it.targetY;
      it.progress = 0;

      const m = state.grid[it.y]?.[it.x];
      if (!m) {
        state.itemsOnBelts.splice(i, 1);
        continue;
      }

      if (m.type === 'belt') {
        const dir = DIRS[m.dir];
        const nx = it.x + dir.dx;
        const ny = it.y + dir.dy;
        if (isValidTargetForItem(state, nx, ny)) {
          it.targetX = nx;
          it.targetY = ny;
        } else {
          state.itemsOnBelts.splice(i, 1);
        }
      } else if (m.type === 'assembler') {
        if (m.broken) {
          state.itemsOnBelts.splice(i, 1);
          continue;
        }
        const toy = TOYS[m.recipe];
        if (!it.isToy) {
          const resKey = it.itemType as ResourceId;
          const reqCount = toy.recipe[resKey];
          if (reqCount) {
            const currCount = m.buffer[resKey] || 0;
            if (currCount < reqCount + 3) {
              m.buffer[resKey] = currCount + 1;
              if (selectedCell && selectedCell.x === it.x && selectedCell.y === it.y) {
                cb.onInspectorRefresh?.(it.x, it.y);
              }
            }
          }
        }
        state.itemsOnBelts.splice(i, 1);
      } else if (m.type === 'packer') {
        if (it.isToy && !m.broken) {
          it.packed = true;
          it.valueBonus = 1.35 + (m.level - 1) * 0.15;
        }
        const dir = DIRS[m.dir];
        const nx = it.x + dir.dx;
        const ny = it.y + dir.dy;
        if (isValidTargetForItem(state, nx, ny)) {
          it.targetX = nx;
          it.targetY = ny;
        } else {
          state.itemsOnBelts.splice(i, 1);
        }
      } else if (m.type === 'output') {
        if (it.isToy) {
          const tId = it.itemType as ToyId;
          state.inventory[tId] = (state.inventory[tId] || 0) + 1;
          state.stats.totalProduced += 1;
          handleAutoRestock(state, tId);
          if (state.scene === 'factory') {
            cb.onFloatingText({
              x: it.x,
              y: it.y,
              text: `+1 ${TOYS[tId].shortName}`,
              color: '#34d399',
            });
          }
        }
        state.itemsOnBelts.splice(i, 1);
      } else {
        state.itemsOnBelts.splice(i, 1);
      }
    }
  }
}

export function spawnCustomer(state: GameState): CustomerState | null {
  const unlocked = getUnlockedToys(state);
  if (unlocked.length === 0) return null;

  const inStock = unlocked.filter((t) => state.shop.shelves[t.id].stock > 0);
  const chosenToy =
    inStock.length > 0 && Math.random() < 0.82
      ? inStock[Math.floor(Math.random() * inStock.length)]
      : unlocked[Math.floor(Math.random() * unlocked.length)];

  const shelfPos = SHOP_SHELF_LAYOUT.find((s) => s.toyId === chosenToy.id) || SHOP_SHELF_LAYOUT[0];
  const types: CustomerState['customerType'][] = ['kid', 'parent', 'collector'];
  const cType = chosenToy.tier >= 3 ? 'collector' : types[Math.floor(Math.random() * types.length)];
  const shirtColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  return {
    uid: nextUid('cust'),
    x: 0.52,
    y: 0.9,
    targetX: shelfPos.nx + (Math.random() * 0.03 - 0.015),
    targetY: shelfPos.ny + 0.09,
    state: 'to_shelf',
    waitTimer: 1.3,
    desiredToy: chosenToy.id,
    carryingToy: null,
    paidAmount: 0,
    customerType: cType,
    bubble: cType === 'collector' ? '🧐 VIP' : '🤔',
    bubbleTimer: 1.5,
    shirtColor: shirtColors[Math.floor(Math.random() * shirtColors.length)],
    animTimer: 0,
    facingAngle: Math.PI,
  };
}

export function updateShopSimulation(
  state: GameState,
  customers: CustomerState[],
  spawnTimerRef: { value: number },
  dt: number,
  cb: SimCallbacks
): void {
  const rushMult = state.buffs.customerRush > 0 ? 2.2 : 1.0;
  const marketingMult = 1 + (state.shop.upgrades.marketing - 1) * 0.35;

  spawnTimerRef.value -= dt * rushMult * marketingMult;
  if (spawnTimerRef.value <= 0 && customers.length < 8) {
    spawnTimerRef.value = 3.0 + Math.random() * 2.8;
    const c = spawnCustomer(state);
    if (c) customers.push(c);
  }

  const cashierPos = { x: 0.16, y: 0.74 };
  const doorPos = { x: 0.52, y: 0.92 };

  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    c.animTimer += dt * 7;
    c.bubbleTimer = Math.max(0, c.bubbleTimer - dt);

    const dx = c.targetX - c.x;
    const dy = c.targetY - c.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.015) {
      const speed = 0.25;
      c.x += (dx / dist) * speed * dt;
      c.y += (dy / dist) * speed * dt;
      c.facingAngle = Math.atan2(dx, dy);
    } else {
      if (c.state === 'to_shelf') {
        c.waitTimer -= dt;
        if (c.waitTimer <= 0) {
          const shelf = state.shop.shelves[c.desiredToy];
          const baseVal = getEffectiveToyBaseValue(state, c.desiredToy);
          const decorBonus = 1 + (state.shop.upgrades.decor - 1) * 0.12;
          const typeBudgetMult = c.customerType === 'collector' ? 1.35 : 1.0;
          const maxAcceptablePrice = baseVal * (1.2 + Math.random() * 0.45) * decorBonus * typeBudgetMult;

          if (shelf.stock <= 0) {
            c.bubble = '❓ Brak!';
            c.bubbleTimer = 2.0;
            c.state = 'leaving';
            c.targetX = doorPos.x;
            c.targetY = doorPos.y;
          } else if (shelf.price > maxAcceptablePrice) {
            c.bubble = '💸 Za drogo!';
            c.bubbleTimer = 2.2;
            c.state = 'leaving';
            c.targetX = doorPos.x;
            c.targetY = doorPos.y;
          } else {
            shelf.stock -= 1;
            c.carryingToy = c.desiredToy;
            c.paidAmount = shelf.price;
            c.bubble = `❤️ ${TOYS[c.desiredToy].shortName}`;
            c.bubbleTimer = 2.5;
            c.state = 'to_cashier';
            c.targetX = cashierPos.x + Math.random() * 0.07;
            c.targetY = cashierPos.y;
          }
        }
      } else if (c.state === 'to_cashier') {
        c.waitTimer -= dt;
        if (c.waitTimer <= 0) {
          earnMoney(state, c.paidAmount);
          state.stats.totalSold += 1;
          if (state.scene === 'shop') {
            sfx.cash();
            cb.onFloatingText({
              x: cashierPos.x,
              y: cashierPos.y - 0.05,
              text: `+$${c.paidAmount}`,
              color: '#34d399',
            });
          }
          c.bubble = '😊 Dzięki!';
          c.bubbleTimer = 1.8;
          c.state = 'leaving';
          c.targetX = doorPos.x;
          c.targetY = doorPos.y;
        }
      } else if (c.state === 'leaving') {
        customers.splice(i, 1);
      }
    }
  }
}

export function autoBuildQuickLine(state: GameState, cb: SimCallbacks): boolean {
  const toy = TOYS[state.activeRecipe];
  if (!toy) return false;

  const totalCost = calculateQuickLineCost(toy);
  if (state.money < totalCost) {
    sfx.alarm();
    cb.onToast(`Brak gotówki na Szybką Linię! Potrzebujesz $${totalCost}.`, 'error');
    return false;
  }

  const ingredients = Object.keys(toy.recipe) as ResourceId[];
  const K = ingredients.length;

  let found: { x0: number; r: number } | null = null;
  for (let r = 1; r <= state.gridRows - 2; r++) {
    for (let x0 = 0; x0 <= state.gridCols - 6; x0++) {
      const exitY = Math.floor(state.gridRows / 2);
      if (x0 + 5 === state.gridCols - 1 && Math.abs(r - exitY) <= 1) continue;

      const cellsToCheck: [number, number][] = [
        [x0, r],
        [x0 + 1, r],
        [x0 + 2, r],
        [x0 + 3, r],
        [x0 + 4, r],
        [x0 + 5, r],
      ];
      if (K >= 2) cellsToCheck.push([x0 + 2, r - 1]);
      if (K >= 3) cellsToCheck.push([x0 + 2, r + 1]);
      if (K >= 4) cellsToCheck.push([x0 + 1, r - 1]);

      const allFree = cellsToCheck.every(([cx, cy]) => state.grid[cy]?.[cx] === null);
      if (allFree) {
        found = { x0, r };
        break;
      }
    }
    if (found) break;
  }

  if (!found) {
    sfx.alarm();
    cb.onToast('Brak wolnego miejsca w hali (potrzebne 6x3 pola)! Powiększ halę w Rozszerzeniach.', 'error');
    return false;
  }

  const { x0, r } = found;
  spendMoney(state, totalCost);

  state.grid[r][x0] = createMachine('spawner', 0, state.activeRecipe, { resource: ingredients[0] });
  state.grid[r][x0 + 1] = createMachine('belt', 0, state.activeRecipe);
  state.grid[r][x0 + 2] = createMachine('assembler', 0, state.activeRecipe, { recipe: toy.id });
  state.grid[r][x0 + 3] = createMachine('belt', 0, state.activeRecipe);
  state.grid[r][x0 + 4] = createMachine('packer', 0, state.activeRecipe);
  state.grid[r][x0 + 5] = createMachine('output', 0, state.activeRecipe);

  if (K >= 2) {
    state.grid[r - 1][x0 + 2] = createMachine('spawner', 1, state.activeRecipe, { resource: ingredients[1] });
  }
  if (K >= 3) {
    state.grid[r + 1][x0 + 2] = createMachine('spawner', 3, state.activeRecipe, { resource: ingredients[2] });
  }
  if (K >= 4) {
    state.grid[r - 1][x0 + 1] = createMachine('spawner', 1, state.activeRecipe, { resource: ingredients[3] });
  }

  sfx.win();
  cb.onGridMutated?.();
  cb.onToast(`Zbudowano kompletną linię 3D: ${toy.name} (-$${totalCost})!`, 'success');
  return true;
}

export function autoConfigureAdjacentFeeders(state: GameState, ax: number, ay: number, cb: SimCallbacks): boolean {
  const assembler = state.grid[ay]?.[ax];
  if (!assembler || assembler.type !== 'assembler') return false;

  const toy = TOYS[assembler.recipe];
  const reqIngredients = Object.keys(toy.recipe) as ResourceId[];

  const visited = new Set<string>([`${ax},${ay}`]);
  const queue: { x: number; y: number; depth: number }[] = [{ x: ax, y: ay, depth: 0 }];
  const foundFeeders: MachineState[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.depth >= 5) continue;

    DIRS.forEach((d) => {
      const nx = curr.x - d.dx;
      const ny = curr.y - d.dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) return;
      if (nx < 0 || nx >= state.gridCols || ny < 0 || ny >= state.gridRows) return;

      const neighbor = state.grid[ny]?.[nx];
      if (!neighbor) return;

      const nDir = DIRS[neighbor.dir];
      if (nx + nDir.dx === curr.x && ny + nDir.dy === curr.y) {
        visited.add(key);
        if (neighbor.type === 'spawner') {
          foundFeeders.push(neighbor);
        } else if (neighbor.type === 'belt') {
          queue.push({ x: nx, y: ny, depth: curr.depth + 1 });
        }
      }
    });
  }

  if (foundFeeders.length === 0) {
    sfx.alarm();
    cb.onToast('Nie znaleziono podajników podłączonych do tej maszyny!', 'warn');
    return false;
  }

  foundFeeders.forEach((feeder, idx) => {
    feeder.resource = reqIngredients[idx % reqIngredients.length];
  });

  sfx.win();
  cb.onGridMutated?.();
  cb.onToast(`Skonfigurowano ${foundFeeders.length} podajnik(i) dla: ${toy.name}!`, 'success');
  return true;
}

export function onNewDay(state: GameState, cb: SimCallbacks): void {
  let machineCount = 0;
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      if (state.grid[y]?.[x]) machineCount += 1;
    }
  }
  const upkeep = 55 + machineCount * 7;
  spendMoney(state, upkeep);

  state.wheel.freeSpinAvailable = true;
  state.wheel.lastFreeDay = state.day;

  Object.values(RESOURCES).forEach((res) => {
    const mult = 0.8 + Math.random() * 0.45;
    state.marketPrices[res.id] = Math.max(2, Math.round(res.basePrice * mult));
  });

  cb.onToast(
    `Nowy Dzień ${state.day}! Utrzymanie zakładu: -$${upkeep}. Darmowe Koło Fortuny gotowe!`,
    'warn'
  );
  saveGame(state, false);
}

export function unlockExpansionPack(state: GameState, packId: PackId, cb: SimCallbacks): boolean {
  const pack = EXPANSION_PACKS.find((p) => p.id === packId);
  if (!pack || state.unlockedPacks.includes(packId)) return false;
  if (state.money < pack.cost) {
    sfx.alarm();
    cb.onToast(`Potrzebujesz $${pack.cost}, aby odblokować ten pakiet!`, 'error');
    return false;
  }

  spendMoney(state, pack.cost);
  state.unlockedPacks.push(packId);
  state.activeRecipe = pack.toys[0];
  sfx.win();
  cb.onToast(`Odblokowano: ${pack.name}! Nowe zabawki są już na Pasku Zabawek!`, 'success');
  return true;
}

export function upgradeHallSize(state: GameState, targetLevel: number, cb: SimCallbacks): boolean {
  const h = HALL_SIZES.find((x) => x.level === targetLevel);
  if (!h || state.hallLevel !== targetLevel - 1) return false;
  if (state.money < h.cost) {
    sfx.alarm();
    cb.onToast(`Za mało gotówki na rozbudowę hali ($${h.cost})!`, 'error');
    return false;
  }

  spendMoney(state, h.cost);
  const newGrid: (MachineState | null)[][] = Array.from({ length: h.rows }, (_, y) =>
    Array.from({ length: h.cols }, (_, x) => state.grid[y]?.[x] || null)
  );
  state.grid = newGrid;
  state.gridCols = h.cols;
  state.gridRows = h.rows;
  state.hallLevel = targetLevel;

  sfx.win();
  cb.onGridMutated?.();
  cb.onToast(`Powiększono halę fabryczną do ${h.cols}x${h.rows} pól!`, 'success');
  return true;
}

export function buyTechUpgrade(state: GameState, techId: TechId, cb: SimCallbacks): boolean {
  const t = TECH_UPGRADES[techId];
  if (!t || state.tech[techId]) return false;
  if (state.money < t.cost) {
    sfx.alarm();
    cb.onToast(`Brak gotówki ($${t.cost})!`, 'error');
    return false;
  }

  spendMoney(state, t.cost);
  state.tech[techId] = true;
  sfx.win();
  cb.onToast(`Wdrożono technologię: ${t.name}!`, 'success');
  return true;
}

export function saveGame(state: GameState, manual = false, cb?: SimCallbacks): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    if (manual) {
      sfx.win();
      cb?.onToast('Postęp gry został zapisany!', 'success');
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialGameState();
    const merged: GameState = {
      ...base,
      ...parsed,
      tech: { ...base.tech, ...(parsed.tech || {}) },
      resources: { ...base.resources, ...(parsed.resources || {}) },
      marketPrices: { ...base.marketPrices, ...(parsed.marketPrices || {}) },
      inventory: { ...base.inventory, ...(parsed.inventory || {}) },
      shop: {
        ...base.shop,
        ...(parsed.shop || {}),
        shelves: { ...base.shop.shelves, ...(parsed.shop?.shelves || {}) },
        upgrades: { ...base.shop.upgrades, ...(parsed.shop?.upgrades || {}) },
      },
      wheel: { ...base.wheel, ...(parsed.wheel || {}) },
      buffs: { ...base.buffs, ...(parsed.buffs || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };

    // Ensure loaded market prices reflect lower material pricing
    (Object.keys(RESOURCES) as ResourceId[]).forEach((rId) => {
      const baseP = RESOURCES[rId].basePrice;
      if (merged.marketPrices[rId] > Math.round(baseP * 1.3)) {
        merged.marketPrices[rId] = baseP;
      }
    });

    // Ensure every grid cell machine has a uid
    for (let y = 0; y < merged.gridRows; y++) {
      for (let x = 0; x < merged.gridCols; x++) {
        const cell = merged.grid[y]?.[x];
        if (cell && !cell.uid) {
          cell.uid = nextUid('m');
        }
      }
    }
    merged.itemsOnBelts.forEach((it) => {
      if (!it.uid) it.uid = nextUid('it');
    });

    return merged;
  } catch {
    return null;
  }
}
