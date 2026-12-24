import { DOOR, EMPTY, HERO, LAYOUT, PELLET, POWER, Vec, WALL } from './level';

export interface GridInfo {
  cols: number;
  rows: number;
  pellets: number;
  powers: number;
}

export class Grid {
  readonly cols: number;
  readonly rows: number;
  readonly terrain: string[][];
  readonly pellets = new Set<number>();
  readonly powers = new Set<number>();
  readonly heroStart: Vec = { x: 1, y: 1 };
  readonly ghostStarts: Vec[] = [];
  readonly houseDoor: Vec = { x: 0, y: 0 };
  readonly tunnelRows: number[] = [];

  constructor(layout: string[] = LAYOUT) {
    this.rows = layout.length;
    this.cols = layout[0].length;
    this.terrain = [];

    for (let y = 0; y < this.rows; y++) {
      const row: string[] = [];
      for (let x = 0; x < this.cols; x++) {
        const raw = layout[y][x] ?? WALL;
        if (raw === HERO) {
          this.heroStart = { x, y };
          row.push(EMPTY);
        } else if (raw === '1' || raw === '2' || raw === '3' || raw === '4') {
          const slot = Number(raw) - 1;
          this.ghostStarts[slot] = { x, y };
          row.push(EMPTY);
        } else {
          if (raw === PELLET) this.pellets.add(this.index(x, y));
          if (raw === POWER) this.powers.add(this.index(x, y));
          if (raw === DOOR && this.houseDoor.y === 0) this.houseDoor = { x, y };
          row.push(raw);
        }
      }
      this.terrain.push(row);
    }

    for (let slot = 0; slot < 4; slot++) {
      if (!this.ghostStarts[slot]) this.ghostStarts[slot] = { ...this.heroStart };
    }

    for (let y = 0; y < this.rows; y++) {
      if (this.terrain[y][0] !== WALL || this.terrain[y][this.cols - 1] !== WALL) {
        this.tunnelRows.push(y);
      }
    }
  }

  wrapX(x: number): number {
    const span = this.cols;
    return ((x % span) + span) % span;
  }

  isTunnelRow(y: number): boolean {
    return this.tunnelRows.includes(y);
  }

  index(x: number, y: number): number {
    return y * this.cols + this.wrapX(x);
  }

  at(x: number, y: number): string {
    if (y < 0 || y >= this.rows) return WALL;
    return this.terrain[y][this.wrapX(x)];
  }

  isWall(x: number, y: number): boolean {
    return this.at(x, y) === WALL;
  }

  isDoor(x: number, y: number): boolean {
    return this.at(x, y) === DOOR;
  }

  heroCanEnter(x: number, y: number): boolean {
    const tile = this.at(x, y);
    return tile !== WALL && tile !== DOOR;
  }

  ghostCanEnter(x: number, y: number): boolean {
    return this.at(x, y) !== WALL;
  }

  isHouse(x: number, y: number): boolean {
    return x >= 11 && x <= 16 && y >= 12 && y <= 16;
  }

  info(): GridInfo {
    return {
      cols: this.cols,
      rows: this.rows,
      pellets: this.pellets.size,
      powers: this.powers.size,
    };
  }

  allCollectiblesEaten(): boolean {
    return this.pellets.size === 0 && this.powers.size === 0;
  }

  resetCollectibles(): void {
    this.pellets.clear();
    this.powers.clear();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const tile = LAYOUT[y]?.[x];
        if (tile === PELLET) this.pellets.add(this.index(x, y));
        if (tile === POWER) this.powers.add(this.index(x, y));
      }
    }
  }

  reachableFrom(start: Vec, canEnter: (x: number, y: number) => boolean): Set<number> {
    const seen = new Set<number>();
    const queue: Vec[] = [start];
    seen.add(this.index(start.x, start.y));
    while (queue.length) {
      const cur = queue.shift() as Vec;
      const moves: Vec[] = [
        { x: cur.x + 1, y: cur.y },
        { x: cur.x - 1, y: cur.y },
        { x: cur.x, y: cur.y + 1 },
        { x: cur.x, y: cur.y - 1 },
      ];
      for (const m of moves) {
        if (!canEnter(m.x, m.y)) continue;
        const id = this.index(m.x, m.y);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push(m);
      }
    }
    return seen;
  }

  validate(): string[] {
    const problems: string[] = [];
    for (let y = 0; y < this.rows; y++) {
      const left = this.terrain[y][0] !== WALL;
      const right = this.terrain[y][this.cols - 1] !== WALL;
      if (left !== right) problems.push(`row ${y} opens the tunnel on one side only`);
      if ((left || right) && !this.tunnelRows.includes(y)) problems.push(`row ${y} tunnel not registered`);
    }
    if (this.tunnelRows.length === 0) problems.push('maze has no side tunnel');
    for (let y = 0; y < this.rows; y++) {
      if (this.terrain[y].length !== this.cols) {
        problems.push(`row ${y} has ${this.terrain[y].length} columns, expected ${this.cols}`);
      }
    }
    const reach = this.reachableFrom(this.heroStart, (x, y) => this.heroCanEnter(x, y));
    for (const id of this.pellets) {
      if (!reach.has(id)) {
        problems.push(`pellet at (${id % this.cols}, ${Math.floor(id / this.cols)}) unreachable`);
      }
    }
    for (const id of this.powers) {
      if (!reach.has(id)) {
        problems.push(`power pellet at (${id % this.cols}, ${Math.floor(id / this.cols)}) unreachable`);
      }
    }
    for (let i = 0; i < this.ghostStarts.length; i++) {
      const g = this.ghostStarts[i];
      const ghostReach = this.reachableFrom(g, (x, y) => this.ghostCanEnter(x, y));
      if (!ghostReach.has(this.index(this.houseDoor.x, this.houseDoor.y))) {
        problems.push(`ghost ${i + 1} cannot reach the house door`);
      }
      if (!ghostReach.has(this.index(13, 11))) {
        problems.push(`ghost ${i + 1} cannot leave the house`);
      }
    }
    return problems;
  }
}
