import React from 'react';
import { TOYS } from '../game/constants';
import { getEffectiveToyBaseValue, getMaxShelfCapacity, getUnlockedToys } from '../game/engine';
import { GameState, ToyId } from '../game/types';
import { PixelIcon } from './PixelIcon';

interface ShopOverlayProps {
  state: GameState;
  customerCount: number;
  onRestockAll: () => void;
  onToggleAutoRestock: (val: boolean) => void;
  onRestockShelf: (toyId: ToyId, amount: number) => void;
  onChangePrice: (toyId: ToyId, delta: number) => void;
  onUpgradeShop: (type: 'marketing' | 'decor' | 'capacity') => void;
}

export const ShopOverlay: React.FC<ShopOverlayProps> = ({
  state,
  customerCount,
  onRestockAll,
  onToggleAutoRestock,
  onRestockShelf,
  onChangePrice,
  onUpgradeShop,
}) => {
  const maxCap = getMaxShelfCapacity(state);
  const unlockedToys = getUnlockedToys(state);
  const baseCosts = { marketing: 400, decor: 500, capacity: 350 };

  return (
    <aside className="absolute top-20 right-4 bottom-20 z-20 w-[340px] sm:w-[390px] rounded-xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3 shrink-0">
        <h3 className="font-display font-bold text-amber-400 text-lg">🏪 Sklep Firmowy</h3>
        <span className="text-xs text-emerald-400 font-semibold font-mono-num">
          Klienci w środku: {customerCount}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 mb-3 shrink-0">
        <button
          onClick={onRestockAll}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          📥 Wyłóż Wszystko
        </button>
        <label className="flex items-center gap-2 cursor-pointer text-xs text-amber-300">
          <input
            type="checkbox"
            checked={state.shop.autoRestock}
            onChange={(e) => onToggleAutoRestock(e.target.checked)}
            className="w-4 h-4 accent-amber-500"
          />
          <span>Auto-wykładanie na półki</span>
        </label>
      </div>

      <div className="space-y-2 overflow-y-auto flex-1 pr-1 mb-3">
        {unlockedToys.map((toy) => {
          const shelf = state.shop.shelves[toy.id];
          const invCount = state.inventory[toy.id] || 0;
          const baseVal = getEffectiveToyBaseValue(state, toy.id);
          const ratio = shelf.price / baseVal;

          let priceColor = 'text-emerald-400';
          let demandText = 'Super popyt';
          if (ratio > 1.45) {
            priceColor = 'text-red-400';
            demandText = 'Za drogo';
          } else if (ratio > 1.15) {
            priceColor = 'text-amber-300';
            demandText = 'Dobra marża';
          }

          return (
            <div key={toy.id} className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm flex items-center gap-2 text-slate-100">
                  <PixelIcon spriteKey={toy.id} alt={toy.shortName} className="w-5 h-5" />
                  <span>{toy.shortName}</span>
                </span>
                <span className="text-xs text-slate-400 font-mono-num">
                  Półka: <strong className="text-amber-300">{shelf.stock}/{maxCap}</strong> · Mag: {invCount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onChangePrice(toy.id, -10)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer font-mono-num"
                  >
                    -10
                  </button>
                  <span className={`px-1.5 font-bold font-mono-num ${priceColor}`}>${shelf.price}</span>
                  <button
                    onClick={() => onChangePrice(toy.id, 10)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer font-mono-num"
                  >
                    +10
                  </button>
                </div>
                <span className={priceColor}>{demandText}</span>
                <button
                  onClick={() => onRestockShelf(toy.id, 5)}
                  disabled={invCount === 0 || shelf.stock >= maxCap}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold cursor-pointer"
                >
                  +Wyłóż
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-800 pt-2.5 shrink-0">
        <div className="text-xs text-slate-400 font-semibold mb-1.5">Ulepszenia Sklepu</div>
        <div className="grid grid-cols-3 gap-1.5 text-xs">
          {(
            [
              { key: 'marketing', label: '📢 Reklama' },
              { key: 'decor', label: '🎨 Wystrój' },
              { key: 'capacity', label: '🗄️ Półki' },
            ] as const
          ).map(({ key, label }) => {
            const lvl = state.shop.upgrades[key];
            const cost = Math.floor(baseCosts[key] * Math.pow(1.6, lvl - 1));
            const maxed = lvl >= 5;
            return (
              <button
                key={key}
                onClick={() => onUpgradeShop(key)}
                disabled={maxed}
                className="flex flex-col items-center justify-center py-1.5 px-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-700 cursor-pointer transition-colors"
              >
                <span className="whitespace-nowrap">
                  {label} P.{lvl}
                </span>
                <span className="text-amber-300 font-bold font-mono-num">{maxed ? 'MAX' : `$${cost}`}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
