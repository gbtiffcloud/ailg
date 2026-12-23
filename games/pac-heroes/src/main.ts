import { Game, Ui } from './game';
import { Grid } from './grid';
import { World } from './render';
import { Sfx } from './audio';
import { bindControls, ControlTarget } from './input';
import { HEROES, HeroSpec, Vec } from './level';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const menu = document.getElementById('menu') as HTMLDivElement;
const roster = document.getElementById('roster') as HTMLDivElement;
const over = document.getElementById('over') as HTMLDivElement;
const overScore = document.getElementById('over-score') as HTMLParagraphElement;
const overHigh = document.getElementById('over-high') as HTMLParagraphElement;
const overHero = document.getElementById('over-hero') as HTMLHeadingElement;
const banner = document.getElementById('banner') as HTMLDivElement;
const bannerMain = document.getElementById('banner-main') as HTMLHeadingElement;
const bannerSub = document.getElementById('banner-sub') as HTMLParagraphElement;
const pad = document.getElementById('pad') as HTMLElement;
const paused = document.getElementById('pause') as HTMLDivElement;
const flash = document.getElementById('flash') as HTMLDivElement;
const frightBar = document.getElementById('fright-fill') as HTMLDivElement;
const powerBtn = document.getElementById('power') as HTMLButtonElement;
const powerLabel = powerBtn.querySelector('.power-label') as HTMLSpanElement;
const sfx = new Sfx();

let game: Game | null = null;

const ui: Ui = {
  score: (value) => {
    const el = document.getElementById('score');
    if (el) el.textContent = String(value).padStart(5, '0');
  },
  high: (value) => {
    const el = document.getElementById('high');
    if (el) el.textContent = String(value).padStart(5, '0');
  },
  level: (value) => {
    const el = document.getElementById('level');
    if (el) el.textContent = String(value);
  },
  lives: (value) => {
    const el = document.getElementById('lives');
    if (!el) return;
    el.innerHTML = '';
    for (let i = 0; i < value; i++) {
      const pip = document.createElement('i');
      pip.className = 'pip';
      el.appendChild(pip);
    }
  },
  fright: (active, ratio) => {
    frightBar.style.width = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`;
    frightBar.parentElement?.classList.toggle('live', active);
  },
  power: (ratio, ready) => {
    const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
    powerBtn.style.setProperty('--charge', `${pct}%`);
    powerBtn.classList.toggle('ready', ready);
    powerBtn.setAttribute('aria-disabled', ready ? 'false' : 'true');
    powerBtn.dataset.charge = String(pct);
  },
  banner: (main, sub) => {
    bannerMain.textContent = main;
    bannerSub.textContent = sub;
    banner.classList.remove('hidden');
  },
  hideBanner: () => banner.classList.add('hidden'),
  gameover: (score, high, heroName) => {
    overHero.textContent = `${heroName} IS DOWN`;
    overScore.textContent = `Score ${String(score).padStart(5, '0')}`;
    overHigh.textContent = `Best ${String(high).padStart(5, '0')}`;
    over.classList.remove('hidden');
  },
  flash: () => {
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');
  },
  clearedBonus: () => undefined,
};

const controls: ControlTarget = {
  steer: (dir: Vec) => game?.steer(dir),
  action: (name) => {
    if (name === 'camera') game?.cycleCamera();
    if (name === 'pause') {
      if (!game) return;
      const state = game.togglePause();
      paused.classList.toggle('hidden', state !== 'paused');
    }
    if (name === 'restart') {
      if (game && game.state === 'gameover') restartSame();
    }
    if (name === 'power') game?.firePower();
  },
  unlock: () => sfx.unlock(),
};

bindControls(controls, document.body);

function buildMenu(): void {
  roster.innerHTML = '';
  HEROES.forEach((hero) => {
    const card = document.createElement('button');
    card.className = 'hero';
    card.type = 'button';
    card.style.setProperty('--hero', `#${hero.color.toString(16).padStart(6, '0')}`);
    card.style.setProperty('--accent', `#${hero.accent.toString(16).padStart(6, '0')}`);
    card.title = hero.powerHint;
    card.innerHTML = `<span class="hero-dot"></span><strong>${hero.name}</strong><em>${hero.powerName}</em>`;
    card.addEventListener('click', () => pick(hero));
    roster.appendChild(card);
  });
}

function pick(hero: HeroSpec): void {
  menu.classList.add('hidden');
  over.classList.add('hidden');
  pad.classList.remove('hidden');
  powerBtn.classList.remove('hidden');
  powerBtn.style.setProperty('--accent', `#${hero.accent.toString(16).padStart(6, '0')}`);
  powerLabel.textContent = hero.powerName;
  sfx.unlock();
  const grid = new Grid();
  let world: World;
  try {
    world = new World(canvas, grid, hero);
  } catch {
    menu.classList.remove('hidden');
    pad.classList.add('hidden');
    alert('This device could not start WebGL 3D. Try updating your browser or opening the file in Chrome or Safari.');
    return;
  }
  game = new Game(grid, world, hero, ui, sfx);
  bindResize();
  game.start();
}

function restartSame(): void {
  if (!game) return;
  over.classList.add('hidden');
  game.restart();
}

function bindResize(): void {
  window.addEventListener('resize', () => game?.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => game?.resize(), 220));
}

document.getElementById('again')?.addEventListener('click', () => {
  if (!game) return;
  over.classList.add('hidden');
  game.restart();
});

document.getElementById('switch')?.addEventListener('click', () => {
  game?.stop();
  window.location.reload();
});

document.getElementById('resume')?.addEventListener('click', () => controls.action('pause'));

document.getElementById('mute')?.addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  sfx.muted = !sfx.muted;
  button.textContent = sfx.muted ? 'SOUND OFF' : 'SOUND ON';
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && game.state === 'play') {
    const state = game.togglePause();
    paused.classList.toggle('hidden', state !== 'paused');
  }
});

const buildStamp = document.getElementById('build-stamp');
console.log('[pac-heroes] build', buildStamp?.textContent ?? 'unknown');

buildMenu();
