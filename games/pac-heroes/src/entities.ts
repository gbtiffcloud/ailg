import { Grid } from './grid';
import { GHOSTS, GhostSpec, SCATTER_CORNERS, TUNING, Vec } from './level';

export abstract class Actor {
  tx: number;
  ty: number;
  dir: Vec = { x: 0, y: 0 };
  progress = 0;
  speed = 6;
  worldX = 0;
  worldY = 0;
  wrapped = false;

  constructor(
    protected grid: Grid,
    x: number,
    y: number,
  ) {
    this.tx = x;
    this.ty = y;
    this.worldX = x;
    this.worldY = y;
  }

  abstract canEnter(x: number, y: number): boolean;
  abstract decide(): void;

  get moving(): boolean {
    return this.dir.x !== 0 || this.dir.y !== 0;
  }

  place(x: number, y: number): void {
    this.tx = x;
    this.ty = y;
    this.progress = 0;
    this.dir = { x: 0, y: 0 };
    this.sync();
  }

  sync(): void {
    this.worldX = this.tx + this.dir.x * this.progress;
    this.worldY = this.ty + this.dir.y * this.progress;
  }

  update(dt: number): void {
    this.wrapped = false;
    let budget = this.speed * dt;
    if (this.progress === 0) this.decide();
    let guard = 0;
    while (budget > 1e-9 && guard++ < 256) {
      if (!this.moving) break;
      if (this.progress === 0 && !this.canEnter(this.tx + this.dir.x, this.ty + this.dir.y)) break;
      const step = Math.min(budget, 1 - this.progress);
      this.progress += step;
      budget -= step;
      if (this.progress >= 1 - 1e-9) {
        const nextX = this.tx + this.dir.x;
        this.tx = this.grid.wrapX(nextX);
        this.ty += this.dir.y;
        this.wrapped = this.tx !== nextX;
        this.progress = 0;
        this.decide();
      }
    }
    this.sync();
  }
}

export class Hero extends Actor {
  private pending: Vec | null = null;

  constructor(grid: Grid, start: Vec) {
    super(grid, start.x, start.y);
    this.speed = TUNING.heroSpeed;
  }

  canEnter(x: number, y: number): boolean {
    return this.grid.heroCanEnter(x, y);
  }

  requestDir(dir: Vec): void {
    if (this.progress > 0 && this.dir.x === -dir.x && this.dir.y === -dir.y) {
      this.tx += this.dir.x;
      this.ty += this.dir.y;
      this.progress = 1 - this.progress;
      this.dir = { x: dir.x, y: dir.y };
      this.pending = null;
      this.sync();
      return;
    }
    this.pending = { x: dir.x, y: dir.y };
  }

  decide(): void {
    if (this.pending) {
      const p = this.pending;
      if (this.canEnter(this.tx + p.x, this.ty + p.y)) {
        this.dir = { x: p.x, y: p.y };
        this.pending = null;
      }
    }
  }
}

export type GhostState = 'house' | 'active' | 'dead';

export class Ghost extends Actor {
  readonly spec: GhostSpec;
  readonly index: number;
  state: GhostState = 'house';
  frozen = false;
  releaseIn: number;
  frightened = false;
  reversePending = false;
  private baseSpeed: number;
  scatter: Vec;
  bob = 0;

  constructor(grid: Grid, spec: GhostSpec, index: number, start: Vec) {
    super(grid, start.x, start.y);
    this.spec = spec;
    this.index = index;
    this.releaseIn = TUNING.ghostReleaseAt[index] ?? 0;
    this.baseSpeed = TUNING.ghostSpeed + index * 0.04;
    this.speed = this.baseSpeed;
    this.scatter = SCATTER_CORNERS[index];
  }

  canEnter(x: number, y: number): boolean {
    if (!this.grid.ghostCanEnter(x, y)) return false;
    const reentering = this.grid.isHouse(x, y) && !this.grid.isHouse(this.tx, this.ty);
    return this.state === 'dead' || !reentering;
  }

  reset(start: Vec, releaseIn: number): void {
    this.place(start.x, start.y);
    this.state = 'house';
    this.frightened = false;
    this.frozen = false;
    this.reversePending = false;
    this.releaseIn = releaseIn;
    this.speed = this.baseSpeed;
  }

  private target(ctx: GhostContext): Vec {
    if (this.state === 'dead') return { x: 13, y: 14 };
    if (this.state === 'house') return { x: 13, y: 11 };
    if (ctx.mode === 'scatter') return this.scatter;

    const hero = ctx.heroTile;
    const hd = ctx.heroDir;
    switch (this.index) {
      case 0:
        return hero;
      case 1:
        return { x: hero.x + hd.x * 4, y: hero.y + hd.y * 4 };
      case 2: {
        const pivot = { x: hero.x + hd.x * 2, y: hero.y + hd.y * 2 };
        const lead = ctx.ghosts[0];
        return { x: pivot.x * 2 - lead.tx, y: pivot.y * 2 - lead.ty };
      }
      default: {
        const dx = hero.x - this.tx;
        const dy = hero.y - this.ty;
        if (dx * dx + dy * dy > 64) return hero;
        return this.scatter;
      }
    }
  }

  decide(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    if (this.reversePending) {
      this.reversePending = false;
      const back = { x: -this.dir.x, y: -this.dir.y };
      if ((back.x || back.y) && this.canEnter(this.tx + back.x, this.ty + back.y)) {
        this.dir = back;
        return;
      }
    }

    if (this.state === 'house' && this.releaseIn > 0) {
      this.dir = { x: 0, y: 0 };
      return;
    }

    const options: Vec[] = [
      { x: 0, y: -1 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ].filter((d) => {
      if (!this.canEnter(this.tx + d.x, this.ty + d.y)) return false;
      if (this.state === 'active' && !this.frightened) {
        if (d.x === -this.dir.x && d.y === -this.dir.y) return false;
      }
      return true;
    });

    if (options.length === 0) {
      this.dir = { x: -this.dir.x, y: -this.dir.y };
      return;
    }

    if (this.state === 'active' && this.frightened) {
      this.dir = options[Math.floor(Math.random() * options.length)];
      return;
    }

    const goal = this.target(ctx);
    let best = options[0];
    let bestDist = Infinity;
    for (const d of options) {
      const nx = this.tx + d.x;
      const ny = this.ty + d.y;
      const dist = (nx - goal.x) ** 2 + (ny - goal.y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    this.dir = best;
  }

  ctx: GhostContext | null = null;

  tick(dt: number): void {
    if (this.state === 'house') {
      if (this.releaseIn > 0) {
        this.releaseIn -= dt;
        this.bob += dt;
        return;
      }
      this.state = 'active';
    }

    if (this.state === 'dead') {
      this.speed = TUNING.eyesSpeed;
    } else if (this.frightened) {
      this.speed = TUNING.frightenedSpeed;
    } else {
      this.speed = this.baseSpeed * (this.ctx?.speedScale ?? 1);
    }

    if (this.frozen && this.state === 'active') {
      this.bob += dt * 3;
      return;
    }

    this.update(dt);

    if (this.state === 'dead' && this.tx >= 12 && this.tx <= 15 && this.ty >= 13 && this.ty <= 15) {
      this.state = 'house';
      this.frightened = false;
      this.releaseIn = 0.7;
      this.dir = { x: 0, y: 0 };
    }
  }
}

export interface GhostContext {
  heroTile: Vec;
  heroDir: Vec;
  ghosts: Ghost[];
  mode: 'scatter' | 'chase';
  speedScale: number;
}

export function makeGhosts(grid: Grid): Ghost[] {
  return GHOSTS.map((spec, i) => new Ghost(grid, spec, i, grid.ghostStarts[i]));
}
