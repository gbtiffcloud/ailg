export const WALL = '#';
export const PELLET = '.';
export const POWER = 'o';
export const DOOR = '-';
export const EMPTY = ' ';
export const HERO = 'H';

export const LAYOUT: string[] = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.#####.##.#####.######',
  '######.#####.##.#####.######',
  '######.##..........##.######',
  '######.##.###--###.##.######',
  '######.##.#      #.##.######',
  '######.##.# 1234 #.##.######',
  '      ....#      #....      ',
  '######.##.#      #.##.######',
  '######.##.########.##.######',
  '######.##.....H....##.######',
  '######.##.########.##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#.####.#####.##.#####.####.#',
  '#o..##.......##.......##..o#',
  '###.##.##.########.##.##.###',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
];

export interface Vec {
  x: number;
  y: number;
}

export type HeroShape = 'bucket' | 'lid' | 'mallet' | 'brute';

export type PowerKind = 'repulsor' | 'shield' | 'thunder' | 'smash';

export interface HeroSpec {
  id: string;
  name: string;
  powerName: string;
  powerKind: PowerKind;
  powerHint: string;
  color: number;
  accent: number;
  shape: HeroShape;
  bodyScale: number;
}

export interface GhostSpec {
  id: string;
  name: string;
  color: number;
}

export const HEROES: HeroSpec[] = [
  {
    id: 'rustbucket',
    name: 'Rustbucket',
    powerName: 'Rust Bolt',
    powerKind: 'repulsor',
    powerHint: 'Banishes the two closest villains, through walls',
    color: 0xb0602c,
    accent: 0x9db0c2,
    shape: 'bucket',
    bodyScale: 1.08,
  },
  {
    id: 'colander',
    name: 'Captain Colander',
    powerName: 'Lid Ricochet',
    powerKind: 'shield',
    powerHint: 'Banishes every villain in your row or column',
    color: 0x3f6ea8,
    accent: 0xc7d0dc,
    shape: 'lid',
    bodyScale: 1.12,
  },
  {
    id: 'sledgelord',
    name: 'Sledgelord',
    powerName: 'Mallet Thunder',
    powerKind: 'thunder',
    powerHint: 'Freezes every villain for 6s. Frozen villains are edible',
    color: 0x6f63a8,
    accent: 0xd8b45c,
    shape: 'mallet',
    bodyScale: 1.05,
  },
  {
    id: 'cranky',
    name: 'Cranky Bulk',
    powerName: 'Tantrum',
    powerKind: 'smash',
    powerHint: 'Banishes villains within 5 tiles, unstoppable for 4s',
    color: 0x4f9d43,
    accent: 0x8a5cd6,
    shape: 'brute',
    bodyScale: 1.22,
  },
];

export const GHOSTS: GhostSpec[] = [
  { id: 'bamboozle', name: 'Bamboozle', color: 0x2fae5a },
  { id: 'tinpot', name: 'Tinpot', color: 0xc3ccda },
  { id: 'grape', name: 'The Great Grape', color: 0x8b5cf6 },
  { id: 'bonehead', name: 'Bonehead', color: 0xb02a26 },
];

export const SCATTER_CORNERS: Vec[] = [
  { x: 25, y: 0 },
  { x: 2, y: 0 },
  { x: 27, y: 30 },
  { x: 0, y: 30 },
];

export const TUNING = {
  pelletScore: 10,
  powerScore: 50,
  ghostChain: [200, 400, 800, 1600],
  lives: 3,
  heroSpeed: 6.6,
  ghostSpeed: 6.05,
  frightenedSpeed: 4.3,
  eyesSpeed: 11,
  frightDuration: 7,
  frightFlashes: 6,
  ghostReleaseAt: [0, 1.6, 5.0, 8.5],
  readyTime: 2.2,
  deathTime: 1.35,
  clearTime: 1.9,
  powerMax: 40,
  powerPerPellet: 1,
  powerPerStone: 8,
  powerBanishScore: 100,
  freezeDuration: 6,
  smashRadius: 5,
  invulnDuration: 4,
  modeSchedule: [
    { mode: 'scatter', time: 7 },
    { mode: 'chase', time: 20 },
    { mode: 'scatter', time: 7 },
    { mode: 'chase', time: 20 },
    { mode: 'scatter', time: 5 },
    { mode: 'chase', time: 20 },
    { mode: 'scatter', time: 5 },
    { mode: 'chase', time: 1e9 },
  ] as { mode: 'scatter' | 'chase'; time: number }[],
};
