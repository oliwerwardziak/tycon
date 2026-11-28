import React from 'react';
import { BUILDINGS, DIRS, RESOURCES, TOYS } from '../game/constants';
import { getEffectiveToyBaseValue, getUnlockedToys } from '../game/engine';
import { GameState, MachineState, ResourceId, ToyId } from '../game/types';
import { PixelIcon } from './PixelIcon';

interface InspectorPanelProps {
  state: GameState;
  selectedCell: { x: number; y: number } | null;
  machine: MachineState | null;
  onClose: () => void;
  onRotate: () => void;
  onRepair: () => void;
  onSetSpawnerResource: (resId: ResourceId) => void;
  onSetAssemblerRecipe: (toyId: ToyId) => void;
  onAutoConfigureFeeders: (x: number, y: number) => void;
  onUpgrade: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  state,
  selectedCell,
  machine,
  onClose,
  onRotate,
  onRepair,
  onSetSpawnerResource,
  onSetAssemblerRecipe,
  onAutoConfigureFeeders,
  onUpgrade,
}) => {
  if (!selectedCell || !machine) return null;

  const bInfo = BUILDINGS[machine.type];
  const unlockedToys = getUnlockedToys(state);
  const activeToyReqs = Object.keys(TOYS[state.activeRecipe]?.recipe || {});
  const repairCost = 75 * machine.level;
  const upgradeCost = Math.floor(bInfo.cost * 1.4 * machine.level);

  return (
    <aside className="absolute top-28 right-4 z-20 w-80 sm:w-96 max-h-[68vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl text-sm">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
        <h3 className="font-display font-bold text-amber-400 text-base flex items-center gap-2">
          <span>{bInfo.icon}</span>
          <span>{bInfo.name}</span>
          <span className="text-xs text-slate-400 font-mono-num">P.{machine.level}</span>
        </h3>
        <button
          onClick={onClose}
          className="px-2 py-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Zamknij inspekcję"
        >
          ✖
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2">
          <span className="text-slate-300">Kierunek wyjścia</span>
          <button
            onClick={onRotate}
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            {DIRS[machine.dir].arrow} {DIRS[machine.dir].name} (R)
          </button>
        </div>

        {machine.broken && (
          <div className="rounded-lg border border-red-500/60 bg-red-950/70 p-3 text-red-200 space-y-2">
            <div className="font-semibold">⚠️ Awaria maszyny! Produkcja zatrzymana.</div>
            <button
              onClick={onRepair}
              className="w-full py-1.5 px-3 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors cursor-pointer font-mono-num"
            >
              🔧 Napraw (${repairCost})
            </button>
          </div>
        )}

        {machine.type === 'spawner' && (
          <div className="space-y-2">
            <div className="text-xs text-slate-400">
              Wybierz podawany surowiec (★ wymagany dla aktywnej zabawki):
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(RESOURCES).map((res) => {
                const isActive = machine.resource === res.id;
                const isNeeded = activeToyReqs.includes(res.id);
                return (
                  <button
                    key={res.id}
                    onClick={() => onSetSpawnerResource(res.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-600 border-amber-400 text-white font-semibold'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>{res.icon}</span>
                      <span>{res.name}</span>
                    </span>
                    {isNeeded && <span className="text-amber-300 text-xs">★</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {machine.type === 'assembler' && (
          <div className="space-y-2.5">
            <button
              onClick={() => onAutoConfigureFeeders(selectedCell.x, selectedCell.y)}
              className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors cursor-pointer"
            >
              ⚡ Auto-ustaw sąsiednie podajniki
            </button>

            <div className="text-xs text-slate-400">Wybierz produkowaną zabawkę:</div>
            <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
              {unlockedToys.map((toy) => {
                const isActive = machine.recipe === toy.id;
                const val = getEffectiveToyBaseValue(state, toy.id);
                const reqText = Object.entries(toy.recipe)
                  .map(([r, qty]) => `${qty}${RESOURCES[r as ResourceId].icon}`)
                  .join(' ');
                return (
                  <button
                    key={toy.id}
                    onClick={() => onSetAssemblerRecipe(toy.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-600 border-amber-400 text-white font-semibold'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <PixelIcon spriteKey={toy.id} alt={toy.shortName} className="w-5 h-5" />
                      <span>{toy.shortName}</span>
                    </span>
                    <span className="text-xs font-mono-num">
                      {reqText} · <strong className="text-emerald-300">${val}</strong>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-xs text-sky-300 text-center font-mono-num">
              Bufor surowców:{' '}
              {Object.entries(TOYS[machine.recipe].recipe)
                .map(([r, req]) => `${RESOURCES[r as ResourceId].icon} ${machine.buffer[r as ResourceId] || 0}/${req}`)
                .join(' · ')}
            </div>
          </div>
        )}

        {machine.type === 'packer' && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-xs text-emerald-300">
            Pakuje zabawki w pudełka prezentowe, zwiększając wartość o{' '}
            <strong className="font-mono-num">+{35 + (machine.level - 1) * 15}%</strong>.
          </div>
        )}

        {machine.level < 5 ? (
          <button
            onClick={onUpgrade}
            className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors cursor-pointer font-mono-num"
          >
            ⬆️ Ulepsz do Poz. {machine.level + 1} (${upgradeCost})
          </button>
        ) : (
          <div className="text-center text-amber-400 text-xs font-semibold pt-1">★ MAKSYMALNY POZIOM ★</div>
        )}
      </div>
    </aside>
  );
};
