import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InspectorPanel } from './components/InspectorPanel';
import {
  ExpansionsModal,
  HelpModal,
  SigmaModal,
  SuppliersModal,
  WheelModal,
} from './components/Modals';
import { PixelIcon } from './components/PixelIcon';
import { ShopOverlay } from './components/ShopOverlay';
import { BUILDINGS, DIRS, EXPANSION_PACKS, RESOURCES, TOYS } from './game/constants';
import {
  autoBuildQuickLine,
  autoConfigureAdjacentFeeders,
  buyTechUpgrade,
  calculateQuickLineCost,
  createInitialGameState,
  createMachine,
  earnMoney,
  getEffectiveToyBaseValue,
  getMaxShelfCapacity,
  getResourceBuyPrice,
  getUnlockedToys,
  isToyUnlocked,
  loadGame,
  nextUid,
  onNewDay,
  SAVE_KEY,
  saveGame,
  SimCallbacks,
  spendMoney,
  unlockExpansionPack,
  updateFactorySimulation,
  updateShopSimulation,
  upgradeHallSize,
} from './game/engine';
import { sfx } from './game/sound';
import {
  CameraPreset,
  CustomerState,
  FloatingText,
  GameState,
  PackId,
  ResourceId,
  TechId,
  ToastMessage,
  ToolType,
  ToyId,
} from './game/types';
import { SceneManager } from './three/SceneManager';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneMgrRef = useRef<SceneManager | null>(null);

  const stateRef = useRef<GameState>(loadGame() || createInitialGameState());
  const customersRef = useRef<CustomerState[]>([]);
  const spawnTimerRef = useRef<{ value: number }>({ value: 2.0 });
  const floatingTextsRef = useRef<FloatingText[]>([]);

  const toolRef = useRef<ToolType>('inspect');
  const dirRef = useRef<number>(0);
  const selectedCellRef = useRef<{ x: number; y: number } | null>(null);

  const [renderTick, setRenderTick] = useState(0);
  const [currentTool, setCurrentTool] = useState<ToolType>('inspect');
  const [currentDir, setCurrentDir] = useState<number>(0);
  const [selectedCell, setSelectedCell] = useState<{ x: number; y: number } | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activeModal, setActiveModal] = useState<'expansions' | 'suppliers' | 'wheel' | 'help' | 'sigma' | null>(null);
  const [webglError, setWebglError] = useState(false);

  const forceHudSync = useCallback(() => {
    setRenderTick((t) => (t + 1) % 1000000);
  }, []);

  const addToast = useCallback((msg: string, type: ToastMessage['type'] = 'info') => {
    const id = nextUid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, msg, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const addFloatingText = useCallback(
    (ft: Omit<FloatingText, 'id' | 'life' | 'maxLife'>) => {
      floatingTextsRef.current.push({
        ...ft,
        id: nextUid('ft'),
        life: 1.4,
        maxLife: 1.4,
      });
    },
    []
  );

  const simCallbacks: SimCallbacks = {
    onToast: addToast,
    onFloatingText: addFloatingText,
    onGridMutated: forceHudSync,
    onInspectorRefresh: () => forceHudSync(),
  };

  const selectTool = useCallback((tool: ToolType) => {
    sfx.click();
    toolRef.current = tool;
    setCurrentTool(tool);
    if (tool !== 'inspect') {
      selectedCellRef.current = null;
      setSelectedCell(null);
    }
  }, []);

  const rotateTool = useCallback(() => {
    sfx.click();
    const nextDir = (dirRef.current + 1) % 4;
    dirRef.current = nextDir;
    setCurrentDir(nextDir);

    if (toolRef.current === 'inspect' && selectedCellRef.current) {
      const m = stateRef.current.grid[selectedCellRef.current.y]?.[selectedCellRef.current.x];
      if (m) {
        m.dir = (m.dir + 1) % 4;
        forceHudSync();
      }
    }
  }, [forceHudSync]);

  const toggleScene = useCallback(() => {
    sfx.click();
    selectedCellRef.current = null;
    setSelectedCell(null);
    const st = stateRef.current;
    if (st.scene === 'factory') {
      st.scene = 'shop';
      addToast('Wyszedłeś z fabryki i wszedłeś do Sklepu Firmowego 3D!', 'info');
    } else {
      st.scene = 'factory';
      addToast('Powrót na halę produkcyjną 3D.', 'info');
    }
    forceHudSync();
  }, [addToast, forceHudSync]);

  const handleFactoryGridClick = useCallback(
    (gx: number, gy: number) => {
      sfx.init();
      const st = stateRef.current;
      if (gx < 0 || gx >= st.gridCols || gy < 0 || gy >= st.gridRows) return;

      const exitY = Math.floor(st.gridRows / 2);
      if (gx === st.gridCols - 1 && gy === exitY && !st.grid[gy][gx] && toolRef.current === 'inspect') {
        toggleScene();
        return;
      }

      const existing = st.grid[gy][gx];
      const tool = toolRef.current;

      if (tool === 'inspect') {
        sfx.click();
        if (existing) {
          const cell = { x: gx, y: gy };
          selectedCellRef.current = cell;
          setSelectedCell(cell);
        } else {
          selectedCellRef.current = null;
          setSelectedCell(null);
        }
        return;
      }

      if (tool === 'demolish') {
        if (existing) {
          const refund = Math.floor(BUILDINGS[existing.type].cost * 0.5);
          earnMoney(st, refund);
          st.grid[gy][gx] = null;
          st.itemsOnBelts = st.itemsOnBelts.filter(
            (it) => Math.round(it.x) !== gx || Math.round(it.y) !== gy
          );
          sfx.demolish();
          addToast(`Wyburzono: ${BUILDINGS[existing.type].name} (+$${refund})`, 'warn');
          if (selectedCellRef.current?.x === gx && selectedCellRef.current?.y === gy) {
            selectedCellRef.current = null;
            setSelectedCell(null);
          }
          forceHudSync();
        }
        return;
      }

      const bInfo = BUILDINGS[tool];
      if (!bInfo) return;

      if (existing) {
        if (existing.type === tool) {
          existing.dir = dirRef.current;
          sfx.click();
          forceHudSync();
        } else {
          addToast('To pole jest już zajęte! Użyj narzędzia Usuń.', 'error');
        }
        return;
      }

      if (st.money < bInfo.cost) {
        sfx.alarm();
        addToast(`Brak gotówki! Potrzebujesz $${bInfo.cost}.`, 'error');
        return;
      }

      spendMoney(st, bInfo.cost);

      const extra: Partial<ReturnType<typeof createMachine>> = {};
      if (tool === 'assembler') {
        extra.recipe = st.activeRecipe;
      } else if (tool === 'spawner') {
        const toy = TOYS[st.activeRecipe];
        const firstRes = toy ? (Object.keys(toy.recipe)[0] as ResourceId) : 'wood';
        extra.resource = firstRes;
      }

      st.grid[gy][gx] = createMachine(tool, dirRef.current, st.activeRecipe, extra);
      sfx.build();
      forceHudSync();

      if (tool === 'spawner' || tool === 'assembler') {
        const cell = { x: gx, y: gy };
        selectedCellRef.current = cell;
        setSelectedCell(cell);
      }
    },
    [addToast, forceHudSync, toggleScene]
  );

  // Mount Three.js SceneManager once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let hudSyncAccum = 0;
    let mgr: SceneManager;
    try {
      mgr = new SceneManager(container, {
        getState: () => stateRef.current,
        getCustomers: () => customersRef.current,
        getFloatingTexts: () => floatingTextsRef.current,
        getCurrentTool: () => toolRef.current,
        getCurrentDir: () => dirRef.current,
        getSelectedCell: () => selectedCellRef.current,
        onGridClick: handleFactoryGridClick,
        onHoverCellChange: () => {},
        onTick: (dt: number) => {
          const st = stateRef.current;
          st.timeMinutes += dt * 6;
          if (st.timeMinutes >= 24 * 60) {
            st.timeMinutes -= 24 * 60;
            st.day += 1;
            onNewDay(st, simCallbacks);
          }

          if (st.buffs.speedBoost > 0) st.buffs.speedBoost = Math.max(0, st.buffs.speedBoost - dt);
          if (st.buffs.customerRush > 0) st.buffs.customerRush = Math.max(0, st.buffs.customerRush - dt);

          for (let i = st.deliveries.length - 1; i >= 0; i--) {
            const d = st.deliveries[i];
            d.remainingTime -= dt;
            if (d.remainingTime <= 0) {
              st.resources[d.resId] += d.amount;
              addToast(`Przyjechał transport: +${d.amount} ${RESOURCES[d.resId].name}!`, 'success');
              sfx.build();
              st.deliveries.splice(i, 1);
            }
          }

          if (st.autoBuyResources) {
            (Object.keys(RESOURCES) as ResourceId[]).forEach((rId) => {
              if (st.resources[rId] < 4) {
                const cost = getResourceBuyPrice(st, rId) * 10;
                const alreadyComing = st.deliveries.some((d) => d.resId === rId);
                if (!alreadyComing && st.money >= cost) {
                  spendMoney(st, cost);
                  st.deliveries.push({
                    id: nextUid('del'),
                    resId: rId,
                    amount: 10,
                    remainingTime: 8,
                  });
                }
              }
            });
          }

          updateFactorySimulation(st, dt, selectedCellRef.current, simCallbacks);
          updateShopSimulation(st, customersRef.current, spawnTimerRef.current, dt, simCallbacks);

          const fts = floatingTextsRef.current;
          for (let i = fts.length - 1; i >= 0; i--) {
            fts[i].life -= dt;
            if (fts[i].life <= 0) fts.splice(i, 1);
          }

          hudSyncAccum += dt;
          if (hudSyncAccum >= 0.25) {
            hudSyncAccum = 0;
            setRenderTick((t) => (t + 1) % 1000000);
          }
        },
      });
      sceneMgrRef.current = mgr;

      const canvasEl = container.querySelector('canvas');
      if (canvasEl) {
        canvasEl.addEventListener('webglcontextlost', (ev) => {
          ev.preventDefault();
          setWebglError(true);
        });
        canvasEl.addEventListener('webglcontextrestored', () => {
          setWebglError(false);
        });
      }
    } catch {
      setWebglError(true);
      return;
    }

    const hadSave = Boolean(localStorage.getItem(SAVE_KEY));
    if (hadSave) {
      addToast('Wczytano zapisaną fabrykę 3D!', 'info');
    } else {
      addToast('Witaj w Fabryce Zabawek 3D! Wybierz zabawkę i kliknij Szybka Linia lub buduj ręcznie!', 'success');
    }

    return () => {
      mgr.dispose();
      sceneMgrRef.current = null;
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') setActiveModal(null);
        return;
      }
      if (e.key.toLowerCase() === 'r') rotateTool();
      if (e.key.toLowerCase() === 'h') setDockCollapsed((c) => !c);
      if (e.key === 'Escape') {
        selectedCellRef.current = null;
        setSelectedCell(null);
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rotateTool]);

  const st = stateRef.current;
  void renderTick;

  const hrs = Math.floor(st.timeMinutes / 60) % 24;
  const mins = Math.floor(st.timeMinutes % 60);
  const timeStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  const totalInv = Object.values(st.inventory).reduce((a, b) => a + b, 0);

  const unlockedToys = getUnlockedToys(st);
  if (!isToyUnlocked(st, st.activeRecipe) && unlockedToys.length > 0) {
    st.activeRecipe = unlockedToys[0].id;
  }
  const activeToy = TOYS[st.activeRecipe];
  const neededResources = activeToy ? Object.keys(activeToy.recipe) : [];
  const quickLineCost = activeToy ? calculateQuickLineCost(activeToy) : 650;

  const selectedMachine =
    selectedCell && st.grid[selectedCell.y]?.[selectedCell.x]
      ? st.grid[selectedCell.y][selectedCell.x]
      : null;

  const setCameraPreset = (preset: CameraPreset) => {
    sfx.click();
    sceneMgrRef.current?.setCameraPreset(preset);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col">
      {/* TOP BAR HUD */}
      <header className="relative z-30 bg-slate-900/95 border-b border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <div className="font-display font-bold text-amber-400 text-sm sm:text-base whitespace-nowrap">
            Fabryka Zabawek 3D
          </div>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-mono-num">
            <span className="text-emerald-400 font-bold">${Math.floor(st.money)}</span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-300">
              Dzień {st.day} · {timeStr}
            </span>
          </div>
          {(st.buffs.speedBoost > 0 || st.buffs.customerRush > 0) && (
            <div className="hidden xl:flex items-center gap-2 text-xs font-mono-num">
              {st.buffs.speedBoost > 0 && (
                <span className="text-amber-300 font-semibold">
                  ⚡2x Prod: {Math.ceil(st.buffs.speedBoost)}s
                </span>
              )}
              {st.buffs.customerRush > 0 && (
                <span className="text-pink-300 font-semibold">
                  ⭐VIP Sklep: {Math.ceil(st.buffs.customerRush)}s
                </span>
              )}
            </div>
          )}
        </div>

        {/* 6 Resources strip */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-mono-num">
          {(Object.values(RESOURCES)).map((res) => {
            const isNeeded = neededResources.includes(res.id);
            return (
              <span
                key={res.id}
                title={res.name}
                className={`px-1.5 py-0.5 rounded border transition-colors ${
                  isNeeded
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-bold'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300'
                }`}
              >
                {res.icon} {st.resources[res.id]}
              </span>
            );
          })}
          <span className="text-slate-600">|</span>
          <span className="text-amber-300 font-semibold whitespace-nowrap" title="Zabawki w magazynie">
            📦 {totalInv}
          </span>
        </div>

        {/* Primary Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={toggleScene}
            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
          >
            {st.scene === 'factory' ? '🚪 Wyjdź do sklepu' : '🏭 Wróć do fabryki'}
          </button>
          <button
            onClick={() => {
              sfx.click();
              setActiveModal('expansions');
            }}
            className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            🔬 Rozszerzenia
          </button>
          <button
            onClick={() => {
              sfx.click();
              setActiveModal('suppliers');
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
          >
            🚚 <span className="hidden md:inline">Dostawy</span>
          </button>
          <button
            onClick={() => {
              sfx.click();
              setActiveModal('wheel');
            }}
            className={`px-2.5 py-1 rounded-lg border text-xs sm:text-sm whitespace-nowrap cursor-pointer ${
              st.wheel.freeSpinAvailable
                ? 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white font-semibold'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
            }`}
          >
            🎡 <span className="hidden md:inline">Koło</span>
            {st.wheel.freeSpinAvailable && <span className="ml-1 text-amber-300 font-bold">!</span>}
          </button>
          <button
            onClick={() => {
              sfx.click();
              setActiveModal('sigma');
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/60 text-amber-300 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
            title="sigma"
          >
            sigma
          </button>
          <button
            onClick={() => {
              sfx.click();
              setActiveModal('help');
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm cursor-pointer"
            title="Pomoc i statystyki"
          >
            ❓
          </button>
          <button
            onClick={() => {
              sfx.muted = !sfx.muted;
              setMuted(sfx.muted);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm cursor-pointer"
            title="Dźwięk"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            onClick={() => saveGame(st, true, simCallbacks)}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm cursor-pointer"
            title="Zapisz grę"
          >
            💾
          </button>
        </div>
      </header>

      {/* ACTIVE TOY SELECTOR BAR (FACTORY ONLY) */}
      {st.scene === 'factory' && (
        <section className="relative z-20 bg-slate-900/90 border-b border-slate-800 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto flex-1 py-0.5">
            {unlockedToys.map((toy) => {
              const isActive = st.activeRecipe === toy.id;
              const val = getEffectiveToyBaseValue(st, toy.id);
              const reqStr = Object.entries(toy.recipe)
                .map(([rId, q]) => `${q}${RESOURCES[rId as ResourceId].icon}`)
                .join(' ');
              return (
                <button
                  key={toy.id}
                  onClick={() => {
                    sfx.click();
                    st.activeRecipe = toy.id;
                    forceHudSync();
                    addToast(`Aktywna receptura: ${toy.name}`, 'info');
                  }}
                  className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-left shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-amber-600 border-amber-400 text-white'
                      : 'bg-slate-800/90 border-slate-700 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <PixelIcon spriteKey={toy.id} alt={toy.shortName} className="w-6 h-6" />
                  <div className="leading-tight">
                    <div className="text-xs font-bold whitespace-nowrap">
                      {toy.shortName}{' '}
                      <span className="text-emerald-300 font-mono-num">${val}</span>
                    </div>
                    <div className="text-[11px] opacity-90 whitespace-nowrap font-mono-num">{reqStr}</div>
                  </div>
                </button>
              );
            })}
            {st.unlockedPacks.length < EXPANSION_PACKS.length && (
              <button
                onClick={() => {
                  sfx.click();
                  setActiveModal('expansions');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                ➕ Odblokuj więcej
              </button>
            )}
          </div>

          <div className="shrink-0 pl-2 border-l border-slate-800">
            <button
              onClick={() => autoBuildQuickLine(st, simCallbacks)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer font-mono-num transition-colors"
              title="Automatycznie buduje kompletną linię produkcyjną 3D dla wybranej zabawki"
            >
              ⚡ Szybka Linia (${quickLineCost})
            </button>
          </div>
        </section>
      )}

      {/* 3D VIEWPORT CONTAINER */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {webglError && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/95 p-6 text-center">
            <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 space-y-2">
              <div className="font-display text-lg font-bold text-amber-400">
                Kontekst WebGL 3D niedostępny
              </div>
              <p className="text-sm text-slate-300">
                Twoja przeglądarka chwilowo nie obsługuje renderowania WebGL. Odśwież stronę lub włącz akcelerację sprzętową.
              </p>
            </div>
          </div>
        )}

        {/* TOAST NOTIFICATIONS */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 pointer-events-none max-w-xs sm:max-w-sm">
          {toasts.map((t) => {
            const cls =
              t.type === 'success'
                ? 'border-emerald-500/60 text-emerald-200'
                : t.type === 'warn'
                ? 'border-amber-500/60 text-amber-200'
                : t.type === 'error'
                ? 'border-red-500/60 text-red-200'
                : 'border-sky-500/60 text-sky-200';
            return (
              <div
                key={t.id}
                className={`rounded-lg border bg-slate-900/95 px-3 py-2 text-xs sm:text-sm shadow-lg ${cls}`}
              >
                {t.msg}
              </div>
            );
          })}
        </div>

        {/* MACHINE INSPECTOR (FACTORY) */}
        {st.scene === 'factory' && (
          <InspectorPanel
            state={st}
            selectedCell={selectedCell}
            machine={selectedMachine}
            onClose={() => {
              selectedCellRef.current = null;
              setSelectedCell(null);
            }}
            onRotate={rotateTool}
            onRepair={() => {
              if (!selectedMachine) return;
              const cost = 75 * selectedMachine.level;
              if (st.money < cost) {
                sfx.alarm();
                addToast(`Brak gotówki ($${cost})!`, 'error');
                return;
              }
              spendMoney(st, cost);
              selectedMachine.broken = false;
              sfx.build();
              addToast('Maszyna naprawiona!', 'success');
              forceHudSync();
            }}
            onSetSpawnerResource={(resId) => {
              if (!selectedMachine || selectedMachine.type !== 'spawner') return;
              sfx.click();
              selectedMachine.resource = resId;
              forceHudSync();
            }}
            onSetAssemblerRecipe={(toyId) => {
              if (!selectedMachine || selectedMachine.type !== 'assembler') return;
              sfx.click();
              selectedMachine.recipe = toyId;
              selectedMachine.buffer = {};
              selectedMachine.progress = 0;
              st.activeRecipe = toyId;
              forceHudSync();
            }}
            onAutoConfigureFeeders={(x, y) => {
              autoConfigureAdjacentFeeders(st, x, y, simCallbacks);
            }}
            onUpgrade={() => {
              if (!selectedMachine || selectedMachine.level >= 5) return;
              const cost = Math.floor(BUILDINGS[selectedMachine.type].cost * 1.4 * selectedMachine.level);
              if (st.money < cost) {
                sfx.alarm();
                addToast(`Brak gotówki ($${cost})!`, 'error');
                return;
              }
              spendMoney(st, cost);
              selectedMachine.level += 1;
              sfx.win();
              addToast(`Ulepszono ${BUILDINGS[selectedMachine.type].name} do poziomu ${selectedMachine.level}!`, 'success');
              forceHudSync();
            }}
          />
        )}

        {/* SHOP MANAGEMENT OVERLAY (SHOP VIEW) */}
        {st.scene === 'shop' && (
          <ShopOverlay
            state={st}
            customerCount={customersRef.current.length}
            onRestockAll={() => {
              const maxCap = getMaxShelfCapacity(st);
              let moved = false;
              unlockedToys.forEach((toy) => {
                const shelf = st.shop.shelves[toy.id];
                const move = Math.min(maxCap - shelf.stock, st.inventory[toy.id]);
                if (move > 0) {
                  st.inventory[toy.id] -= move;
                  shelf.stock += move;
                  moved = true;
                }
              });
              if (moved) {
                sfx.build();
                addToast('Uzupełniono wszystkie półki z magazynu!', 'success');
                forceHudSync();
              } else {
                addToast('Brak nowego towaru w magazynie lub półki są pełne.', 'info');
              }
            }}
            onToggleAutoRestock={(val) => {
              st.shop.autoRestock = val;
              forceHudSync();
            }}
            onRestockShelf={(toyId, amount) => {
              const maxCap = getMaxShelfCapacity(st);
              const shelf = st.shop.shelves[toyId];
              const toMove = Math.min(amount, maxCap - shelf.stock, st.inventory[toyId]);
              if (toMove <= 0) {
                sfx.alarm();
                return;
              }
              st.inventory[toyId] -= toMove;
              shelf.stock += toMove;
              sfx.build();
              forceHudSync();
            }}
            onChangePrice={(toyId, delta) => {
              sfx.click();
              const shelf = st.shop.shelves[toyId];
              const baseVal = getEffectiveToyBaseValue(st, toyId);
              const minP = Math.floor(baseVal * 0.5);
              const maxP = Math.floor(baseVal * 2.5);
              shelf.price = Math.max(minP, Math.min(maxP, shelf.price + delta));
              forceHudSync();
            }}
            onUpgradeShop={(type) => {
              const costs = { marketing: 400, decor: 500, capacity: 350 };
              const lvl = st.shop.upgrades[type];
              if (lvl >= 5) return;
              const cost = Math.floor(costs[type] * Math.pow(1.6, lvl - 1));
              if (st.money < cost) {
                sfx.alarm();
                addToast(`Brak gotówki ($${cost})!`, 'error');
                return;
              }
              spendMoney(st, cost);
              st.shop.upgrades[type] += 1;
              sfx.win();
              addToast('Ulepszono sklep!', 'success');
              forceHudSync();
            }}
          />
        )}

        {/* COLLAPSIBLE BOTTOM CONTROL DOCK */}
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-24px)]' : 'translate-y-0'
          }`}
          style={{ maxWidth: 'min(960px, 95vw)' }}
        >
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="px-3 py-0.5 rounded-t-lg border border-b-0 border-slate-700 bg-slate-900/95 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            {dockCollapsed ? '▴ Pokaż narzędzia (H)' : '▾ Ukryj panel (H)'}
          </button>

          <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-2.5 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5">
            {st.scene === 'factory' && (
              <>
                <button
                  onClick={() => selectTool('inspect')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                    currentTool === 'inspect'
                      ? 'bg-amber-600 border-amber-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  🔍 Inspekcja
                </button>

                {(Object.keys(BUILDINGS) as Array<keyof typeof BUILDINGS>).map((key) => {
                  const b = BUILDINGS[key];
                  const active = currentTool === key;
                  return (
                    <button
                      key={key}
                      onClick={() => selectTool(key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-amber-600 border-amber-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {b.icon} {b.name.split(' ')[0]}{' '}
                      <span className="text-emerald-300 font-mono-num">${b.cost}</span>
                    </button>
                  );
                })}

                <button
                  onClick={rotateTool}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                  title="Obróć kierunek (R)"
                >
                  🔄 {DIRS[currentDir].name}
                </button>

                <button
                  onClick={() => selectTool('demolish')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap ${
                    currentTool === 'demolish'
                      ? 'bg-red-600 border-red-400 text-white'
                      : 'bg-red-900/70 border-red-700 text-red-100 hover:bg-red-800'
                  }`}
                >
                  🧨 Usuń
                </button>

                <div className="h-5 w-px bg-slate-700 mx-0.5 hidden sm:block" />
              </>
            )}

            {/* 3D Camera Presets */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCameraPreset('iso')}
                className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
              >
                📷 Izometria
              </button>
              <button
                onClick={() => setCameraPreset('top')}
                className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
              >
                ⬇️ Z góry
              </button>
              <button
                onClick={() => setCameraPreset('front')}
                className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
              >
                🎥 Zbliżenie
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* MODALS */}
      <ExpansionsModal
        open={activeModal === 'expansions'}
        state={st}
        onClose={() => setActiveModal(null)}
        onUnlockPack={(packId: PackId) => {
          unlockExpansionPack(st, packId, simCallbacks);
          forceHudSync();
        }}
        onUpgradeHall={(lvl) => {
          upgradeHallSize(st, lvl, simCallbacks);
          forceHudSync();
        }}
        onBuyTech={(techId: TechId) => {
          buyTechUpgrade(st, techId, simCallbacks);
          forceHudSync();
        }}
      />

      <SuppliersModal
        open={activeModal === 'suppliers'}
        state={st}
        onClose={() => setActiveModal(null)}
        onOrderResource={(resId, amount, cost, instant) => {
          if (st.money < cost) {
            sfx.alarm();
            addToast('Za mało gotówki na zamówienie!', 'error');
            return;
          }
          spendMoney(st, cost);
          if (instant) {
            st.resources[resId] += amount;
            sfx.cash();
            addToast(`Dostawa ekspresowa: +${amount} ${RESOURCES[resId].name}!`, 'success');
          } else {
            st.deliveries.push({ id: nextUid('del'), resId, amount, remainingTime: 12 });
            sfx.build();
            addToast(`Zamówiono ${amount}x ${RESOURCES[resId].name} (12s).`, 'info');
          }
          forceHudSync();
        }}
        onToggleAutoBuy={(val) => {
          st.autoBuyResources = val;
          addToast(
            val ? 'Włączono automatyczny zakup brakujących surowców!' : 'Wyłączono auto-zakup surowców.',
            'info'
          );
          forceHudSync();
        }}
      />

      <WheelModal
        open={activeModal === 'wheel'}
        state={st}
        onClose={() => setActiveModal(null)}
        onToast={addToast}
        onStateMutated={forceHudSync}
      />

      <HelpModal
        open={activeModal === 'help'}
        state={st}
        onClose={() => setActiveModal(null)}
        onResetGame={() => {
          localStorage.removeItem(SAVE_KEY);
          window.location.reload();
        }}
      />

      <SigmaModal
        open={activeModal === 'sigma'}
        onClose={() => setActiveModal(null)}
        onAddCoins={(amount) => {
          earnMoney(st, amount);
          sfx.cash();
          addToast(`sigma: Dodano +$${amount} monet!`, 'success');
          forceHudSync();
        }}
      />
    </div>
  );
}
