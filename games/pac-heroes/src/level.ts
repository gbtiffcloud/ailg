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

export type HeroShape = 'armored' | 'shield' | 'hammer' | 'brute';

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
    id: 'ironman',
    name: 'Iron Man',
    powerName: 'Repulsor Blast',
    powerKind: 'repulsor',
    powerHint: 'Banishes the two closest villains, through walls',
    color: 0xc0261f,
    accent: 0xf0b429,
    shape: 'armored',
    bodyScale: 1,
  },
  {
    id: 'captain',
    name: 'Captain America',
    powerName: 'Shield Ricochet',
    powerKind: 'shield',
    powerHint: 'Banishes every villain in your row or column',
    color: 0x2b4fa8,
    accent: 0xe9edf5,
    shape: 'shield',
    bodyScale: 1,
  },
  {
    id: 'thor',
    name: 'Thor',
    powerName: 'Thunder Strike',
    powerKind: 'thunder',
    powerHint: 'Freezes every villain for 6s. Frozen villains are edible',
    color: 0x8f7fd6,
    accent: 0xf5f3ff,
    shape: 'hammer',
    bodyScale: 1.05,
  },
  {
    id: 'hulk',
    name: 'Hulk',
    powerName: 'Smash',
    powerKind: 'smash',
    powerHint: 'Banishes villains within 5 tiles, unstoppable for 4s',
    color: 0x3f9d4a,
    accent: 0x7d4bd6,
    shape: 'brute',
    bodyScale: 1.22,
  },
];

export const GHOSTS: GhostSpec[] = [
  { id: 'loki', name: 'Loki', color: 0x2fae5a },
  { id: 'ultron', name: 'Ultron', color: 0xc3ccda },
  { id: 'thanos', name: 'Thanos', color: 0x8b5cf6 },
  { id: 'skull', name: 'Red Skull', color: 0xb02a26 },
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
