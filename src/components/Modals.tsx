import React, { useEffect, useRef, useState } from 'react';
import {
  EXPANSION_PACKS,
  HALL_SIZES,
  RESOURCES,
  TECH_UPGRADES,
  TOYS,
} from '../game/constants';
import {
  earnMoney,
  getEffectiveToyBaseValue,
  getResourceBuyPrice,
  spendMoney,
} from '../game/engine';
import { sfx } from '../game/sound';
import { GameState, MachineState, PackId, ResourceId, TechId } from '../game/types';
import { PixelIcon } from './PixelIcon';

/* ---------------- 1. EXPANSIONS MODAL ---------------- */
interface ExpansionsModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onUnlockPack: (packId: PackId) => void;
  onUpgradeHall: (level: number) => void;
  onBuyTech: (techId: TechId) => void;
}

export const ExpansionsModal: React.FC<ExpansionsModalProps> = ({
  open,
  state,
  onClose,
  onUnlockPack,
  onUpgradeHall,
  onBuyTech,
}) => {
  const [tab, setTab] = useState<'packs' | 'hall'>('packs');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4 shrink-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-purple-300">
            🔬 Rozszerzenia Zabawek i Hali
          </h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            ✖
          </button>
        </div>

        <div className="flex gap-2 mb-4 shrink-0">
          <button
            onClick={() => {
              sfx.click();
              setTab('packs');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
              tab === 'packs'
                ? 'bg-amber-600 border-amber-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            🧸 Pakiety Zabawek (11)
          </button>
          <button
            onClick={() => {
              sfx.click();
              setTab('hall');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
              tab === 'hall'
                ? 'bg-amber-600 border-amber-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            🏗️ Hala i Technologie
          </button>
        </div>

        <div className="overflow-y-auto flex-1 pr-1 space-y-3">
          {tab === 'packs' ? (
            EXPANSION_PACKS.map((pack) => {
              const unlocked = state.unlockedPacks.includes(pack.id);
              return (
                <div
                  key={pack.id}
                  className={`rounded-xl border p-4 bg-slate-950/70 ${
                    unlocked ? 'border-emerald-600/60' : 'border-purple-600/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <h3 className={`font-bold text-base ${unlocked ? 'text-emerald-400' : 'text-purple-300'}`}>
                        {pack.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{pack.desc}</p>
                    </div>
                    {unlocked ? (
                      <span className="text-xs font-bold text-emerald-400">✅ Odblokowane</span>
                    ) : (
                      <button
                        onClick={() => onUnlockPack(pack.id)}
                        className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold cursor-pointer font-mono-num"
                      >
                        🔓 Odblokuj (${pack.cost})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pack.toys.map((tId) => {
                      const t = TOYS[tId];
                      const val = getEffectiveToyBaseValue(state, tId);
                      const req = Object.entries(t.recipe)
                        .map(([r, q]) => `${q}${RESOURCES[r as ResourceId].icon}`)
                        .join(' ');
                      return (
                        <div
                          key={tId}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <PixelIcon spriteKey={tId} alt={t.name} className="w-8 h-8" />
                            <div>
                              <div className="font-semibold text-sm text-amber-200">{t.name}</div>
                              <div className="text-xs text-slate-400 font-mono-num">
                                Składniki: {req} · Czas: {t.craftTime}s
                              </div>
                            </div>
                          </div>
                          <div className="text-emerald-400 font-bold text-base font-mono-num">${val}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <>
              <div className="rounded-xl border border-amber-600/50 bg-slate-950/70 p-4">
                <h3 className="font-bold text-amber-400 text-base mb-3">🏗️ Powiększenie Metrażu Hali Fabrycznej</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {HALL_SIZES.map((h) => {
                    const isCurrent = state.hallLevel === h.level;
                    const isOwned = state.hallLevel >= h.level;
                    const canBuy = state.hallLevel === h.level - 1;
                    return (
                      <div
                        key={h.level}
                        className={`rounded-lg border p-3 bg-slate-900 flex flex-col justify-between ${
                          isCurrent ? 'border-amber-400' : 'border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-white">{h.label}</div>
                          <div className="text-xs text-slate-400 mb-3 font-mono-num">
                            Powierzchnia: {h.cols * h.rows} pól
                          </div>
                        </div>
                        {isOwned ? (
                          <div className="text-center text-emerald-400 text-xs font-bold py-1.5">
                            {isCurrent ? '★ AKTUALNA HALA' : '✅ UKOŃCZONO'}
                          </div>
                        ) : (
                          <button
                            onClick={() => onUpgradeHall(h.level)}
                            disabled={!canBuy}
                            className="w-full py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer font-mono-num"
                          >
                            {canBuy ? `Rozbuduj ($${h.cost})` : 'Wymaga poprz. poz.'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-sky-600/50 bg-slate-950/70 p-4">
                <h3 className="font-bold text-sky-400 text-base mb-3">⚙️ Technologie Produkcyjne</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.values(TECH_UPGRADES).map((t) => {
                    const owned = state.tech[t.id];
                    return (
                      <div
                        key={t.id}
                        className={`rounded-lg border p-3 bg-slate-900 flex flex-col justify-between ${
                          owned ? 'border-emerald-600' : 'border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-amber-200">
                            {t.icon} {t.name}
                          </div>
                          <p className="text-xs text-slate-400 my-2">{t.desc}</p>
                        </div>
                        {owned ? (
                          <div className="text-center text-emerald-400 text-xs font-bold py-1.5">✅ WDROŻONO</div>
                        ) : (
                          <button
                            onClick={() => onBuyTech(t.id)}
                            className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer font-mono-num"
                          >
                            Wdróż (${t.cost})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. SUPPLIERS MODAL ---------------- */
interface SuppliersModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onOrderResource: (resId: ResourceId, amount: number, cost: number, instant: boolean) => void;
  onToggleAutoBuy: (val: boolean) => void;
}

export const SuppliersModal: React.FC<SuppliersModalProps> = ({
  open,
  state,
  onClose,
  onOrderResource,
  onToggleAutoBuy,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h2 className="font-display text-lg font-bold text-amber-400">🚚 Hurtownia Surowców</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            ✖
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-xs">
          <span className="text-slate-300">
            Ceny zmieniają się codziennie. Standard: 12s, Ekspres: od razu (+40%).
          </span>
          <label className="flex items-center gap-2 text-amber-300 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={state.autoBuyResources}
              onChange={(e) => onToggleAutoBuy(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <span>Auto-zakup gdy &lt; 4 szt.</span>
          </label>
        </div>

        {state.deliveries.length > 0 && (
          <div className="mb-4 rounded-lg border border-amber-600/50 bg-slate-950/80 p-3 text-xs">
            <div className="text-amber-400 font-bold mb-1.5">⏳ Nadchodzące transporty</div>
            <div className="space-y-1 font-mono-num">
              {state.deliveries.map((d) => (
                <div key={d.id} className="flex justify-between text-slate-200">
                  <span>
                    {RESOURCES[d.resId].icon} +{d.amount} {RESOURCES[d.resId].name}
                  </span>
                  <span className="text-amber-300">{Math.ceil(d.remainingTime)}s</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.values(RESOURCES).map((res) => {
            const unitPrice = getResourceBuyPrice(state, res.id);
            const packQty = 10;
            const stdCost = unitPrice * packQty;
            const expCost = Math.ceil(stdCost * 1.4);

            return (
              <div
                key={res.id}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-white">
                      {res.icon} {res.name}
                    </span>
                    <span className="text-xs text-slate-400 font-mono-num">
                      Stan: <strong className="text-white">{state.resources[res.id]}</strong>
                    </span>
                  </div>
                  <div className="text-xs text-amber-300 font-mono-num">Cena: ${unitPrice} / szt.</div>
                </div>
                <div className="space-y-1.5 text-xs">
                  <button
                    onClick={() => onOrderResource(res.id, packQty, stdCost, false)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer font-mono-num"
                  >
                    <span>🚚 Standard (+{packQty})</span>
                    <span className="text-emerald-400 font-bold">${stdCost}</span>
                  </button>
                  <button
                    onClick={() => onOrderResource(res.id, packQty, expCost, true)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white cursor-pointer font-mono-num font-semibold"
                  >
                    <span>⚡ Ekspres (+{packQty})</span>
                    <span>${expCost}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. WHEEL OF FORTUNE MODAL ---------------- */
interface WheelModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
  onStateMutated: () => void;
}

export const WheelModal: React.FC<WheelModalProps> = ({
  open,
  state,
  onClose,
  onToast,
  onStateMutated,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [resultText, setResultText] = useState('Zakręć kołem, aby wylosować nagrodę!');
  const [spinning, setSpinning] = useState(false);
  const angleRef = useRef(0);
  const velRef = useRef(0);
  const lastSegRef = useRef(-1);

  const segments = [
    {
      label: '+$650',
      color: '#059669',
      action: () => {
        earnMoney(state, 650);
        return 'Wygrana: +$650 gotówki!';
      },
    },
    {
      label: 'Rzadkie+',
      color: '#0284c7',
      action: () => {
        state.resources.metal += 10;
        state.resources.electronics += 8;
        state.resources.paint += 10;
        return 'Rzadka dostawa: +10 Metal, +8 Elektronika, +10 Farba!';
      },
    },
    {
      label: '2x Prod',
      color: '#d97706',
      action: () => {
        state.buffs.speedBoost = 60;
        return 'Turbodoładowanie! Prędkość produkcji 2x przez 60s!';
      },
    },
    {
      label: 'Awaria!',
      color: '#dc2626',
      action: () => {
        const machines: MachineState[] = [];
        for (let y = 0; y < state.gridRows; y++) {
          for (let x = 0; x < state.gridCols; x++) {
            const m = state.grid[y]?.[x];
            if (m && (m.type === 'assembler' || m.type === 'packer')) machines.push(m);
          }
        }
        if (machines.length > 0) {
          machines[Math.floor(Math.random() * machines.length)].broken = true;
          return 'Przeciążenie sieci! Jedna z maszyn wymaga naprawy!';
        }
        spendMoney(state, Math.min(state.money, 150));
        return 'Przepięcie elektryczne! Koszt naprawy bezpieczników: -$150.';
      },
    },
    {
      label: 'Nowe Zabawki!',
      color: '#7c3aed',
      action: () => {
        const nextPack = EXPANSION_PACKS.find((p) => !state.unlockedPacks.includes(p.id));
        if (nextPack) {
          state.unlockedPacks.push(nextPack.id);
          state.activeRecipe = nextPack.toys[0];
          return `JACKPOT! Za darmo odblokowano: ${nextPack.name}!`;
        }
        earnMoney(state, 2200);
        return 'Masz już wszystkie pakiety! Wygrana: +$2200!';
      },
    },
    {
      label: 'VIP Sklep',
      color: '#db2777',
      action: () => {
        state.buffs.customerRush = 60;
        return 'Kampania VIP! Wzmożony ruch klientów przez 60s!';
      },
    },
    {
      label: 'Surowce+',
      color: '#b45309',
      action: () => {
        state.resources.wood += 20;
        state.resources.plastic += 20;
        state.resources.fabric += 15;
        return 'Dostawa hurtowa: +20 Drewno, +20 Plastik, +15 Tkanina!';
      },
    },
    {
      label: '+$2000',
      color: '#15803d',
      action: () => {
        earnMoney(state, 2000);
        return 'ZŁOTA NAGRODA! +$2000 gotówki!';
      },
    },
  ];

  const drawWheel = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const cx = c.width / 2;
    const cy = c.height / 2;
    const radius = cx - 12;
    const segAngle = (Math.PI * 2) / segments.length;

    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
    ctx.fill();

    segments.forEach((seg, i) => {
      const start = angleRef.current + i * segAngle;
      const end = start + segAngle;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + segAngle / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(seg.label, radius - 14, 5);
      ctx.restore();
    });

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx - 12, 2);
    ctx.lineTo(cx + 12, 2);
    ctx.lineTo(cx, 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  useEffect(() => {
    if (!open) return;
    drawWheel();
  });

  useEffect(() => {
    if (!spinning) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      angleRef.current += velRef.current * dt;
      velRef.current *= Math.pow(0.42, dt);

      const segAngle = (Math.PI * 2) / segments.length;
      const pointerAngle = (Math.PI * 1.5 - (angleRef.current % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const currSeg = Math.floor(pointerAngle / segAngle) % segments.length;

      if (currSeg !== lastSegRef.current) {
        lastSegRef.current = currSeg;
        sfx.wheelTick();
      }

      drawWheel();

      if (velRef.current < 0.08) {
        setSpinning(false);
        velRef.current = 0;
        const prize = segments[currSeg];
        const msg = prize.action();
        setResultText(msg);
        if (prize.label === 'Awaria!') sfx.alarm();
        else sfx.win();
        onToast(msg, prize.label === 'Awaria!' ? 'error' : 'success');
        onStateMutated();
      } else {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [spinning]);

  if (!open) return null;

  const triggerSpin = (isFree: boolean) => {
    if (spinning) return;
    if (isFree) {
      if (!state.wheel.freeSpinAvailable) return;
      state.wheel.freeSpinAvailable = false;
    } else {
      if (state.money < 300) {
        sfx.alarm();
        onToast('Potrzebujesz $300 na zakręcenie!', 'error');
        return;
      }
      spendMoney(state, 300);
    }
    onStateMutated();
    setResultText('Losowanie...');
    velRef.current = 15 + Math.random() * 8;
    setSpinning(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <h2 className="font-display text-lg font-bold text-amber-400">🎡 Koło Fortuny</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            ✖
          </button>
        </div>
        <p className="text-xs text-slate-300 mb-3">
          Codziennie 1 darmowy obrót! Wygraj gotówkę, rzadkie surowce lub darmowe rozszerzenie zabawek.
        </p>

        <div className="mx-auto w-[280px] h-[280px] my-2">
          <canvas ref={canvasRef} width={280} height={280} />
        </div>

        <div className="min-h-[2.5rem] text-sm font-bold text-amber-300 my-2 flex items-center justify-center">
          {resultText}
        </div>

        <div className="flex justify-center gap-3 mt-2">
          <button
            onClick={() => triggerSpin(true)}
            disabled={!state.wheel.freeSpinAvailable || spinning}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-bold cursor-pointer"
          >
            🎁 Darmowy Los
          </button>
          <button
            onClick={() => triggerSpin(false)}
            disabled={state.money < 300 || spinning}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-sm font-bold cursor-pointer font-mono-num"
          >
            🪙 Zakręć ($300)
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. HELP & STATS MODAL ---------------- */
interface HelpModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onResetGame: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, state, onClose, onResetGame }) => {
  const [confirmReset, setConfirmReset] = useState(false);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h2 className="font-display text-lg font-bold text-amber-400">📖 Instrukcja i Statystyki</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            ✖
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-200">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-center">
            <div>
              <div className="text-slate-400 text-xs">Wyprodukowano</div>
              <div className="text-amber-300 font-bold text-lg font-mono-num">{state.stats.totalProduced}</div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Sprzedano</div>
              <div className="text-emerald-400 font-bold text-lg font-mono-num">{state.stats.totalSold}</div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Przychód</div>
              <div className="text-emerald-300 font-bold text-lg font-mono-num">
                ${Math.floor(state.stats.totalRevenue)}
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Wydatki</div>
              <div className="text-red-400 font-bold text-lg font-mono-num">
                ${Math.floor(state.stats.totalExpenses)}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-3 space-y-1">
            <div className="font-bold text-amber-400">1. Sterowanie Kamerą 3D i Produkcją</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              • Obracaj kamerę lewym przyciskiem myszy, przesuwaj prawym, przybliżaj rolką (lub użyj widoków w dolnym pasku).<br />
              • Wybierz zabawkę na górnym pasku i kliknij <b>⚡ Szybka Linia</b> lub buduj ręcznie narzędziami z dolnego doku (klawisz <b>R</b> obraca maszyny).<br />
              • Kliknij maszynę narzędziem <b>🔍 Inspekcja</b> i użyj <b>⚡ Auto-ustaw sąsiednie podajniki</b>, aby szybko podłączyć składniki.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-3 space-y-1">
            <div className="font-bold text-purple-300">2. Rozszerzenia i Sklep Firmowy 3D</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              • W oknie <b>🔬 Rozszerzenia</b> odblokujesz 5 pakietów (11 zabawek 3D) oraz powiększysz halę fabryczną.<br />
              • Kliknij <b>🚪 Wyjdź do sklepu</b> (lub zielone drzwi po prawej stronie hali 3D), aby wejść do sklepu i sprzedawać zabawki klientom.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  🗑️ Resetuj Zapis
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-red-400 text-xs">Na pewno usunąć postęp?</span>
                  <button
                    onClick={onResetGame}
                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Tak, usuń
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-xs cursor-pointer"
                  >
                    Anuluj
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 5. SIGMA MODAL (HASŁO "oliwr" -> +1000 MONET) ---------------- */
interface SigmaModalProps {
  open: boolean;
  onClose: () => void;
  onAddCoins: (amount: number) => void;
}

export const SigmaModal: React.FC<SigmaModalProps> = ({ open, onClose, onAddCoins }) => {
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPassword('');
      setUnlocked(false);
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === 'oliwr') {
      sfx.win();
      setUnlocked(true);
      setError('');
    } else {
      sfx.alarm();
      setError('Błędne hasło! Spróbuj ponownie.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
      <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <h2 className="font-display text-lg font-bold text-amber-400">sigma</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            ✖
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleUnlock} className="space-y-3">
            <label className="block text-xs text-slate-300 font-medium">
              Wpisz hasło, aby odblokować bonus monet:
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Hasło..."
              autoFocus
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
            {error && <div className="text-xs text-red-400 font-medium">{error}</div>}
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold cursor-pointer transition-colors"
            >
              Odblokuj
            </button>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <div className="text-xs text-emerald-400 font-semibold">
              Dostęp odblokowany! Możesz dodawać monety dowolną ilość razy.
            </div>
            <button
              onClick={() => onAddCoins(1000)}
              className="w-full py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-base font-bold cursor-pointer font-mono-num transition-colors"
            >
              + 1000 monet
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
