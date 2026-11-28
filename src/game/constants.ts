import {
  BuildingDef,
  ExpansionPackDef,
  MachineType,
  PackId,
  ResourceDef,
  ResourceId,
  TechId,
  ToyDef,
  ToyId,
} from './types';

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  wood:        { id: 'wood',        name: 'Drewno',      icon: '🪵', color: '#b45309', hexColor: 0xb45309, basePrice: 4 },
  plastic:     { id: 'plastic',     name: 'Plastik',     icon: '🧱', color: '#0284c7', hexColor: 0x0284c7, basePrice: 6 },
  fabric:      { id: 'fabric',      name: 'Tkanina',     icon: '🧶', color: '#db2777', hexColor: 0xdb2777, basePrice: 7 },
  paint:       { id: 'paint',       name: 'Farba',       icon: '🎨', color: '#9333ea', hexColor: 0x9333ea, basePrice: 5 },
  metal:       { id: 'metal',       name: 'Metal',       icon: '⚙️', color: '#64748b', hexColor: 0x64748b, basePrice: 11 },
  electronics: { id: 'electronics', name: 'Elektronika', icon: '🔌', color: '#059669', hexColor: 0x059669, basePrice: 18 },
};

export const EXPANSION_PACKS: ExpansionPackDef[] = [
  {
    id: 'starter',
    name: 'Pakiet Startowy',
    desc: 'Podstawowe drewniane, pluszowe i plastikowe zabawki na rozruch fabryki.',
    cost: 0,
    toys: ['train', 'bear', 'blocks'],
  },
  {
    id: 'classic',
    name: 'Rozszerzenie I: Pracownia Klasyczna',
    desc: 'Tradycyjne kolekcjonerskie lalki oraz rodzinne gry planszowe.',
    cost: 450,
    toys: ['doll', 'boardgame'],
  },
  {
    id: 'mechanical',
    name: 'Rozszerzenie II: Warsztat Mechaniczny',
    desc: 'Metalowe pojazdy wyścigowe i precyzyjne nakręcane roboty.',
    cost: 1200,
    toys: ['racecar', 'windup_robot'],
  },
  {
    id: 'electronics_lab',
    name: 'Rozszerzenie III: Laboratorium Elektroniki',
    desc: 'Zaawansowane pojazdy zdalnie sterowane RC oraz przenośne konsole.',
    cost: 2800,
    toys: ['rc_car', 'pixelboy'],
  },
  {
    id: 'deluxe',
    name: 'Rozszerzenie IV: Seria Kolekcjonerska Deluxe',
    desc: 'Ekskluzywne drony zwiadowcze i wieloelementowe zamki rycerskie.',
    cost: 6000,
    toys: ['drone', 'castle'],
  },
];

export const TOYS: Record<ToyId, ToyDef> = {
  train: {
    id: 'train', pack: 'starter',
    name: 'Drewniany Pociąg', shortName: 'Pociąg',
    recipe: { wood: 2, paint: 1 },
    craftTime: 3.5, baseValue: 85, tier: 1,
  },
  bear: {
    id: 'bear', pack: 'starter',
    name: 'Pluszowy Miś', shortName: 'Miś',
    recipe: { fabric: 2, wood: 1 },
    craftTime: 4.0, baseValue: 110, tier: 1,
  },
  blocks: {
    id: 'blocks', pack: 'starter',
    name: 'Kolorowe Klocki', shortName: 'Klocki',
    recipe: { plastic: 2, paint: 1 },
    craftTime: 3.0, baseValue: 95, tier: 1,
  },
  doll: {
    id: 'doll', pack: 'classic',
    name: 'Lalka Kolekcjonerska', shortName: 'Lalka',
    recipe: { fabric: 2, plastic: 1, paint: 1 },
    craftTime: 4.8, baseValue: 165, tier: 2,
  },
  boardgame: {
    id: 'boardgame', pack: 'classic',
    name: 'Gra Planszowa', shortName: 'Planszówka',
    recipe: { wood: 2, plastic: 1, paint: 1 },
    craftTime: 4.5, baseValue: 155, tier: 2,
  },
  racecar: {
    id: 'racecar', pack: 'mechanical',
    name: 'Autko Wyścigowe', shortName: 'Wyścigówka',
    recipe: { plastic: 2, metal: 1 },
    craftTime: 5.0, baseValue: 210, tier: 2,
  },
  windup_robot: {
    id: 'windup_robot', pack: 'mechanical',
    name: 'Nakręcany Robot', shortName: 'Robot Mech',
    recipe: { metal: 2, electronics: 1 },
    craftTime: 5.8, baseValue: 275, tier: 3,
  },
  rc_car: {
    id: 'rc_car', pack: 'electronics_lab',
    name: 'Auto Zdalnie Sterowane RC', shortName: 'Auto RC',
    recipe: { plastic: 2, electronics: 1, metal: 1 },
    craftTime: 6.5, baseValue: 360, tier: 3,
  },
  pixelboy: {
    id: 'pixelboy', pack: 'electronics_lab',
    name: 'Konsola PixelBoy', shortName: 'PixelBoy',
    recipe: { plastic: 1, electronics: 2, paint: 1 },
    craftTime: 6.8, baseValue: 410, tier: 3,
  },
  drone: {
    id: 'drone', pack: 'deluxe',
    name: 'Dron Zwiadowczy', shortName: 'Dron',
    recipe: { plastic: 1, electronics: 2, metal: 1, paint: 1 },
    craftTime: 7.8, baseValue: 560, tier: 4,
  },
  castle: {
    id: 'castle', pack: 'deluxe',
    name: 'Zamek Rycerski Deluxe', shortName: 'Zamek',
    recipe: { wood: 2, plastic: 2, metal: 1, paint: 2 },
    craftTime: 8.5, baseValue: 640, tier: 4,
  },
};

export const BUILDINGS: Record<MachineType, BuildingDef> = {
  belt:      { id: 'belt',      name: 'Taśma Produkcyjna', cost: 25,  icon: '➡️' },
  spawner:   { id: 'spawner',   name: 'Podajnik Surowców', cost: 120, icon: '📥' },
  assembler: { id: 'assembler', name: 'Maszyna Montażowa', cost: 300, icon: '⚙️' },
  packer:    { id: 'packer',    name: 'Pakowaczka Jakości',cost: 250, icon: '📦' },
  output:    { id: 'output',    name: 'Magazyn Wyrobów',   cost: 150, icon: '🏭' },
};

export const HALL_SIZES = [
  { level: 1, cols: 12, rows: 9,  cost: 0,    label: 'Mała Hala (12x9)' },
  { level: 2, cols: 15, rows: 11, cost: 900,  label: 'Średnia Hala (15x11)' },
  { level: 3, cols: 18, rows: 13, cost: 2600, label: 'Wielki Kombinat (18x13)' },
];

export const TECH_UPGRADES: Record<TechId, { id: TechId; name: string; desc: string; cost: number; icon: string }> = {
  fastFeeders:    { id: 'fastFeeders',    name: 'Szybkie Podajniki (+50%)', desc: 'Podajniki wypuszczają surowce na taśmę o 50% szybciej.', cost: 650, icon: '⚡' },
  qualityControl: { id: 'qualityControl', name: 'Kontrola Jakości (+40%)',  desc: 'Podnosi bazową wartość rynkową wszystkich zabawek o +40%.', cost: 1100, icon: '💎' },
  logisticsPack:  { id: 'logisticsPack',  name: 'Pakiet Logistyczny (-25%)',desc: 'Obniża ceny surowców u dostawców o 25% na stałe.', cost: 850, icon: '📦' },
};

// Kierunki: 0: Prawo (+X), 1: Dół (+Z), 2: Lewo (-X), 3: Góra (-Z)
export const DIRS = [
  { dx: 1,  dy: 0,  name: 'PRAWO', arrow: '→' },
  { dx: 0,  dy: 1,  name: 'DÓŁ',   arrow: '↓' },
  { dx: -1, dy: 0,  name: 'LEWO',  arrow: '←' },
  { dx: 0,  dy: -1, name: 'GÓRA',  arrow: '↑' },
];

// Pozycje 11 regałów w sklepie (znormalizowane 0..1)
export const SHOP_SHELF_LAYOUT: Array<{ toyId: ToyId; nx: number; ny: number }> = [
  { toyId: 'train',        nx: 0.15, ny: 0.25 },
  { toyId: 'bear',         nx: 0.29, ny: 0.25 },
  { toyId: 'blocks',       nx: 0.43, ny: 0.25 },
  { toyId: 'doll',         nx: 0.57, ny: 0.25 },
  { toyId: 'boardgame',    nx: 0.71, ny: 0.25 },
  { toyId: 'racecar',      nx: 0.85, ny: 0.25 },
  { toyId: 'windup_robot', nx: 0.22, ny: 0.50 },
  { toyId: 'rc_car',       nx: 0.36, ny: 0.50 },
  { toyId: 'pixelboy',     nx: 0.50, ny: 0.50 },
  { toyId: 'drone',        nx: 0.64, ny: 0.50 },
  { toyId: 'castle',       nx: 0.78, ny: 0.50 },
];

export const PACK_COLORS: Record<PackId, string> = {
  starter: '#f59e0b',
  classic: '#ec4899',
  mechanical: '#38bdf8',
  electronics_lab: '#10b981',
  deluxe: '#a855f7',
};

// Sprite matrices 8x8 dla wyraźnych ikon UI na pasku i w modalach
export const ITEM_SPRITES: Record<string, { pal: Record<string, string>; mat: string[] }> = {
  wood: {
    pal: { B: '#78350f', L: '#b45309', H: '#d97706' },
    mat: ['........','.BBBBBB.','BLHHHHHB','BLLLLLLB','BLHHHHHB','.BBBBBB.','........','........'],
  },
  plastic: {
    pal: { B: '#0369a1', L: '#0ea5e9', H: '#7dd3fc' },
    mat: ['........','..HHHH..','.BBBBBB.','.BLLLLB.','.BLLLLB.','.BBBBBB.','........','........'],
  },
  fabric: {
    pal: { B: '#9d174d', L: '#ec4899', H: '#fbcfe8' },
    mat: ['........','.BBBBBB.','BLHLLHLB','BLLHLLLB','BLHLLHLB','.BBBBBB.','........','........'],
  },
  paint: {
    pal: { S: '#94a3b8', P: '#a855f7', L: '#e9d5ff', D: '#581c87' },
    mat: ['..PPPP..','.PPLLLP.','.SSSSSS.','.SDDDDS.','.SDDDDS.','.SSSSSS.','........','........'],
  },
  metal: {
    pal: { D: '#334155', M: '#64748b', L: '#cbd5e1' },
    mat: ['........','..LLLL..','.MMMMMM.','DMMMMMMD','DDDDDDDD','........','........','........'],
  },
  electronics: {
    pal: { G: '#065f46', L: '#10b981', Y: '#fbbf24' },
    mat: ['........','.GGGGGG.','GYLLLLYG','GLYYYYLG','GYLLLLYG','.GGGGGG.','........','........'],
  },
  train: {
    pal: { R: '#dc2626', Y: '#f59e0b', B: '#1e293b', W: '#94a3b8' },
    mat: ['....BB..','...RRRR.','.RRRRRR.','YRRRRRRY','YRRRRRRY','.WW..WW.','........','........'],
  },
  bear: {
    pal: { B: '#78350f', L: '#b45309', T: '#fde68a', K: '#111827' },
    mat: ['.BB..BB.','.BLLLLB.','BLKLLKLB','.BLTTLB.','.BLLLLB.','BLLTTLLB','.BB..BB.','........'],
  },
  blocks: {
    pal: { R: '#ef4444', B: '#3b82f6', Y: '#facc15', G: '#10b981' },
    mat: ['........','..YYYY..','..YYYY..','.RRRRBB.','.RRRRBB.','GGGGYYYY','GGGGYYYY','........'],
  },
  doll: {
    pal: { H: '#facc15', S: '#fed7aa', D: '#ec4899', L: '#fbcfe8', K: '#111827' },
    mat: ['..HHHH..','.HSSSSHH','.HSKSKSH','..DDDD..','.LDDDDL.','.DDDDDD.','..S..S..','........'],
  },
  boardgame: {
    pal: { B: '#78350f', W: '#fef3c7', R: '#ef4444', G: '#3b82f6' },
    mat: ['........','.BBBBBB.','BWRGWRGB','BGWRGWRB','BWRGWRGB','.BBBBBB.','........','........'],
  },
  racecar: {
    pal: { R: '#ef4444', W: '#ffffff', B: '#111827', S: '#94a3b8' },
    mat: ['........','...SS...','.RRRRRR.','RRWWWWWR','RRRRRRRR','.BB..BB.','........','........'],
  },
  windup_robot: {
    pal: { Y: '#facc15', M: '#64748b', L: '#cbd5e1', E: '#ef4444' },
    mat: ['...YY...','..LLLL..','.LELLEL.','..LLLL..','.MMMMMM.','.MLMMLM.','..M..M..','........'],
  },
  rc_car: {
    pal: { A: '#38bdf8', R: '#f97316', W: '#e0f2fe', B: '#0f172a' },
    mat: ['......A.','.....A..','..RRRR..','.RWWWWR.','RRRRRRRR','.BB..BB.','........','........'],
  },
  pixelboy: {
    pal: { G: '#cbd5e1', S: '#10b981', D: '#064e3b', B: '#1e293b', R: '#ef4444' },
    mat: ['.GGGGGG.','.GSSSSG.','.GSDDSG.','.GSSSSG.','.GGGGGG.','.GBGGRG.','.GGGGGG.','........'],
  },
  drone: {
    pal: { B: '#38bdf8', D: '#1e293b', L: '#94a3b8', R: '#ef4444' },
    mat: ['BB....BB','.D....D.','..LLLL..','.LLRLLL.','..LLLL..','.D....D.','BB....BB','........'],
  },
  castle: {
    pal: { S: '#94a3b8', L: '#cbd5e1', R: '#dc2626', W: '#451a03' },
    mat: ['R......R','L.L..L.L','LLLLLLLL','LSLSSLSL','LLLLLLLL','LLWWWWLL','LLWWWWLL','........'],
  },
};
