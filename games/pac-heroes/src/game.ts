import { Grid } from './grid';
import { Ghost, GhostContext, Hero, makeGhosts } from './entities';
import { HeroSpec, PowerKind, TUNING, Vec } from './level';
import { Sfx } from './audio';

export type GameEvent =
  | { type: 'cast'; power: PowerKind }
  | { type: 'banish'; index: number; x: number; y: number; color: number }
  | { type: 'fright'; x: number; y: number }
  | { type: 'eat' }
  | { type: 'death' }
  | { type: 'spawn' };

export interface GameView {
  emit(event: GameEvent): void;
  resize(): void;
  render(): void;
  cycleCamera(): number;
  snapCamera(hero: Hero): void;
  resetPellets(): void;
  hidePellet(id: number): void;
  hidePower(col: number, row: number): void;
  animate(dt: number, frightened: boolean, heroMoving: boolean): void;
  updateCamera(hero: Hero, dt: number, snap?: boolean): void;
  syncActors(
    hero: Hero,
    heroAlive: boolean,
    ghosts: Ghost[],
    frightened: boolean,
    flash: boolean,
    invulnerable: boolean,
  ): void;
}

export type GameState = 'ready' | 'play' | 'dying' | 'clear' | 'gameover' | 'paused';

export interface Ui {
  score(value: number): void;
  high(value: number): void;
  level(value: number): void;
  lives(value: number): void;
  fright(active: boolean, ratio: number): void;
  power(ratio: number, ready: boolean): void;
  banner(main: string, sub: string): void;
  hideBanner(): void;
  gameover(score: number, high: number, heroName: string): void;
  flash(): void;
  clearedBonus(points: number): void;
}

const HIGH_KEY = 'pac-heroes-high-score';

export class Game {
  readonly hero: Hero;
  readonly ghosts: Ghost[];

  state: GameState = 'ready';
  score = 0;
  highScore = 0;
  lives = TUNING.lives;
  level = 1;

  private frightTimer = 0;
  private chain = 0;
  private powerCharge = 0;
  private freezeTimer = 0;
  private invulnTimer = 0;
  private stateTimer = TUNING.readyTime;
  private modeIndex = 0;
  private modeTimer = TUNING.modeSchedule[0].time;
  private ghostMode: 'scatter' | 'chase' = 'scatter';
  private chopAlt = false;
  private lastFrame = 0;
  private raf = 0;
  private running = false;

  constructor(
    readonly grid: Grid,
    private world: GameView,
    private spec: HeroSpec,
    private ui: Ui,
    private sfx: Sfx,
  ) {
    this.highScore = readHigh();
    this.hero = new Hero(this.grid, this.grid.heroStart);
    this.ghosts = makeGhosts(this.grid);
    world.snapCamera(this.hero);

    this.ui.score(0);
    this.ui.high(this.highScore);
    this.ui.level(1);
    this.ui.lives(this.lives);
    this.ui.fright(false, 0);
    this.ui.power(0, false);
  }

  start(): void {
    this.resetRound();
    this.state = 'ready';
    this.stateTimer = TUNING.readyTime;
    this.ui.banner('READY!', `${this.spec.name} VS THE VILLAINS`);
    this.sfx.start();
    this.run();
  }

  restart(): void {
    this.resetRound();
    this.state = 'ready';
    this.stateTimer = TUNING.readyTime;
    this.ui.banner('READY!', `${this.spec.name} VS THE VILLAINS`);
    this.sfx.start();
    this.run();
  }

  run(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.frame(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  resize(): void {
    this.world.resize();
  }

  steer(dir: Vec): void {
    if (this.state !== 'play') return;
    this.hero.requestDir(dir);
  }

  get powerRatio(): number {
    return this.powerCharge / TUNING.powerMax;
  }

  get powerReady(): boolean {
    return this.powerCharge >= TUNING.powerMax && this.state === 'play';
  }

  firePower(): boolean {
    if (this.state !== 'play' || this.powerCharge < TUNING.powerMax) return false;
    const heroTile = { x: Math.round(this.hero.worldX), y: Math.round(this.hero.worldY) };
    const active = this.ghosts.filter((g) => g.state === 'active');
    const dist = (g: Ghost): number => (g.tx - heroTile.x) ** 2 + (g.ty - heroTile.y) ** 2;

    switch (this.spec.powerKind) {
      case 'repulsor':
        active
          .slice()
          .sort((a, b) => dist(a) - dist(b))
          .slice(0, 2)
          .forEach((g) => this.banish(g, TUNING.powerBanishScore));
        break;
      case 'shield':
        active
          .filter((g) => g.tx === heroTile.x || g.ty === heroTile.y)
          .forEach((g) => this.banish(g, TUNING.powerBanishScore));
        break;
      case 'thunder':
        this.freezeTimer = TUNING.freezeDuration;
        break;
      default:
        active.filter((g) => dist(g) <= TUNING.smashRadius ** 2).forEach((g) => this.banish(g, TUNING.powerBanishScore));
        this.invulnTimer = TUNING.invulnDuration;
        break;
    }

    this.powerCharge = 0;
    this.ui.power(0, false);
    this.sfx.power();
    this.world.emit({ type: 'cast', power: this.spec.powerKind });
    return true;
  }

  cycleCamera(): number {
    return this.world.cycleCamera();
  }

  togglePause(): GameState {
    if (this.state === 'paused') {
      this.state = 'play';
    } else if (this.state === 'play' || this.state === 'ready') {
      this.state = 'paused';
    }
    return this.state;
  }

  frame(dt: number): void {
    if (this.state === 'play') {
      this.stepPlay(dt);
    } else if (this.state === 'ready') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'play';
        this.ui.hideBanner();
      }
    } else if (this.state === 'dying') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.afterDeath();
    } else if (this.state === 'clear') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.nextLevel();
    }

    const frighted = this.frightTimer > 0;
    const flash = frighted && this.frightTimer < 2.2 && Math.floor(this.frightTimer * 5) % 2 === 0;
    const heroVisible = this.state !== 'dying' && this.state !== 'gameover';
    this.world.syncActors(this.hero, heroVisible, this.ghosts, frighted, flash, this.invulnTimer > 0);
    this.world.animate(dt, frighted, this.hero.moving);
    this.world.updateCamera(this.hero, dt);
    this.world.render();
  }

  private stepPlay(dt: number): void {
    this.hero.update(dt);
    this.eatAt();
    this.tickFright(dt);
    this.tickModes(dt);

    const heroTile = { x: Math.round(this.hero.worldX), y: Math.round(this.hero.worldY) };
    const ctx: GhostContext = {
      heroTile,
      heroDir: this.hero.dir,
      ghosts: this.ghosts,
      mode: this.ghostMode,
      speedScale: this.ghostSpeedScale(),
    };
    for (const ghost of this.ghosts) {
      ghost.ctx = ctx;
      ghost.frightened = this.frightTimer > 0 && ghost.state === 'active';
      ghost.frozen = this.freezeTimer > 0;
      ghost.tick(dt);
    }

    this.tickTimers(dt);
    this.checkCollisions();
    if (this.grid.allCollectiblesEaten()) this.beginClear();
  }

  private ghostSpeedScale(): number {
    return Math.min(1.3, 1 + 0.035 * (this.level - 1));
  }

  private frightDuration(): number {
    return Math.max(2.5, TUNING.frightDuration - 0.55 * (this.level - 1));
  }

  private addScore(points: number): void {
    this.score += points;
    this.ui.score(this.score);
    if (this.score > this.highScore) {
      this.highScore = this.score;
      writeHigh(this.highScore);
      this.ui.high(this.highScore);
    }
  }

  private eatAt(): void {
    const col = Math.round(this.hero.worldX);
    const row = Math.round(this.hero.worldY);
    const id = this.grid.index(col, row);

    if (this.grid.pellets.has(id)) {
      this.grid.pellets.delete(id);
      this.world.hidePellet(id);
      this.addScore(TUNING.pelletScore);
      this.gainPower(TUNING.powerPerPellet);
      this.chopAlt = !this.chopAlt;
      this.sfx.chomp(this.chopAlt);
      this.world.emit({ type: 'eat' });
    }

    if (this.grid.powers.has(id)) {
      this.grid.powers.delete(id);
      this.world.hidePower(col, row);
      this.addScore(TUNING.powerScore);
      this.frightTimer = this.frightDuration();
      this.chain = 0;
      this.gainPower(TUNING.powerPerStone);
      this.sfx.power();
      this.world.emit({ type: 'fright', x: col, y: row });
      for (const ghost of this.ghosts) {
        if (ghost.state === 'active') ghost.reversePending = true;
      }
      this.ui.fright(true, 1);
    }
  }

  private gainPower(amount: number): void {
    if (this.powerCharge >= TUNING.powerMax) return;
    this.powerCharge = Math.min(TUNING.powerMax, this.powerCharge + amount);
    this.ui.power(this.powerRatio, this.powerCharge >= TUNING.powerMax);
  }

  private banish(ghost: Ghost, points: number): void {
    if (ghost.state !== 'active') return;
    ghost.state = 'dead';
    this.addScore(points);
    this.sfx.banish(this.ghosts.indexOf(ghost));
    this.world.emit({ type: 'banish', index: this.ghosts.indexOf(ghost), x: ghost.tx, y: ghost.ty, color: ghost.spec.color });
  }

  private tickTimers(dt: number): void {
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      if (this.freezeTimer === 0) {
        for (const ghost of this.ghosts) ghost.frozen = false;
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
  }

  private tickFright(dt: number): void {
    if (this.frightTimer <= 0) {
      this.ui.fright(false, 0);
      return;
    }
    this.frightTimer = Math.max(0, this.frightTimer - dt);
    this.ui.fright(true, this.frightTimer / this.frightDuration());
    if (this.frightTimer === 0) this.chain = 0;
  }

  private tickModes(dt: number): void {
    if (this.frightTimer > 0) return;
    this.modeTimer -= dt;
    if (this.modeTimer > 0) return;
    this.modeIndex = Math.min(this.modeIndex + 1, TUNING.modeSchedule.length - 1);
    const entry = TUNING.modeSchedule[this.modeIndex];
    this.ghostMode = entry.mode;
    this.modeTimer = entry.time;
    for (const ghost of this.ghosts) {
      if (ghost.state === 'active') ghost.reversePending = true;
    }
  }

  private checkCollisions(): void {
    if (this.invulnTimer > 0) return;
    const hx = this.hero.worldX;
    const hy = this.hero.worldY;
    for (const ghost of this.ghosts) {
      if (ghost.state !== 'active') continue;
      const dx = ghost.worldX - hx;
      const dy = ghost.worldY - hy;
      if (dx * dx + dy * dy > 0.55 * 0.55) continue;
      if (this.frightTimer > 0 || ghost.frozen) {
        const points = TUNING.ghostChain[Math.min(this.chain, TUNING.ghostChain.length - 1)];
        this.chain++;
        ghost.state = 'dead';
        this.addScore(points);
        this.sfx.banish(this.chain - 1);
      } else {
        this.beginDeath();
        return;
      }
    }
  }

  private beginDeath(): void {
    this.state = 'dying';
    this.stateTimer = TUNING.deathTime;
    this.lives = Math.max(0, this.lives - 1);
    this.ui.lives(this.lives);
    this.sfx.death();
    this.world.emit({ type: 'death' });
    this.ui.flash();
    this.ui.banner('OUCH!', `${this.spec.name} was caught`);
  }

  private afterDeath(): void {
    if (this.lives <= 0) {
      this.state = 'gameover';
      this.ui.gameover(this.score, this.highScore, this.spec.name);
      return;
    }
    this.resetActors();
    this.state = 'ready';
    this.stateTimer = TUNING.readyTime;
    this.ui.banner('READY!', `${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left`);
  }

  private beginClear(): void {
    const bonus = 500 * this.level;
    this.addScore(bonus);
    this.ui.clearedBonus(bonus);
    this.state = 'clear';
    this.stateTimer = TUNING.clearTime;
    this.sfx.levelUp();
    this.ui.banner('ZONE CLEARED', `+${bonus} bonus`);
  }

  private nextLevel(): void {
    this.level++;
    this.ui.level(this.level);
    this.grid.resetCollectibles();
    this.world.resetPellets();
    this.resetActors();
    this.state = 'ready';
    this.stateTimer = TUNING.readyTime;
    this.ui.banner(`LEVEL ${this.level}`, 'The villains are faster now');
  }

  private resetActors(): void {
    this.hero.place(this.grid.heroStart.x, this.grid.heroStart.y);
    this.hero.speed = Math.min(8.4, TUNING.heroSpeed + 0.2 * (this.level - 1));
    this.ghosts.forEach((ghost, i) => ghost.reset(this.grid.ghostStarts[i], TUNING.ghostReleaseAt[i] ?? 0));
    this.frightTimer = 0;
    this.chain = 0;
    this.freezeTimer = 0;
    this.invulnTimer = 0;
    this.modeIndex = 0;
    this.ghostMode = 'scatter';
    this.modeTimer = TUNING.modeSchedule[0].time;
    this.ui.fright(false, 0);
    this.world.emit({ type: 'spawn' });
  }

  private resetRound(): void {
    this.score = 0;
    this.powerCharge = 0;
    this.freezeTimer = 0;
    this.invulnTimer = 0;
    this.ui.power(0, false);
    this.lives = TUNING.lives;
    this.level = 1;
    this.grid.resetCollectibles();
    this.world.resetPellets();
    this.resetActors();
    this.ui.score(0);
    this.ui.lives(this.lives);
    this.ui.level(1);
  }
}

function readHigh(): number {
  try {
    const raw = localStorage.getItem(HIGH_KEY);
    const value = raw ? Number(raw) : 0;
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function writeHigh(value: number): void {
  try {
    localStorage.setItem(HIGH_KEY, String(Math.floor(value)));
  } catch {
    return;
  }
}
