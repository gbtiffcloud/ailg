import { Vec } from './level';

export interface ControlTarget {
  steer(dir: Vec): void;
  action(name: 'camera' | 'pause' | 'restart' | 'power'): void;
  unlock(): void;
}

const KEYS: Record<string, Vec> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
  W: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  A: { x: -1, y: 0 },
  D: { x: 1, y: 0 },
};

export function bindControls(target: ControlTarget, surface: HTMLElement): void {
  window.addEventListener('keydown', (event) => {
    const dir = KEYS[event.key];
    if (dir) {
      event.preventDefault();
      target.unlock();
      target.steer(dir);
      return;
    }
    if (event.key === 'c' || event.key === 'C') {
      target.action('camera');
      return;
    }
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      target.action('pause');
      return;
    }
    if (event.key === ' ' || event.key === 'Shift') {
      event.preventDefault();
      target.action('power');
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      target.action('restart');
    }
  });

  let startX = 0;
  let startY = 0;
  let tracking = false;
  let moved = false;

  surface.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.changedTouches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
      moved = false;
      target.unlock();
    },
    { passive: true },
  );

  surface.addEventListener(
    'touchmove',
    (event) => {
      if (!tracking) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return;
      emitSwipe(dx, dy, target);
      startX = touch.clientX;
      startY = touch.clientY;
      moved = true;
      event.preventDefault();
    },
    { passive: false },
  );

  surface.addEventListener(
    'touchend',
    () => {
      if (tracking && !moved) target.unlock();
      tracking = false;
    },
    { passive: true },
  );

  surface.addEventListener('mousedown', () => target.unlock());

  document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((button) => {
    const send = (event: Event) => {
      event.preventDefault();
      target.unlock();
      const dir = button.dataset.dir;
      if (dir === 'up') target.steer({ x: 0, y: -1 });
      if (dir === 'down') target.steer({ x: 0, y: 1 });
      if (dir === 'left') target.steer({ x: -1, y: 0 });
      if (dir === 'right') target.steer({ x: 1, y: 0 });
    };
    button.addEventListener('pointerdown', send);
    button.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      target.unlock();
      const action = button.dataset.action;
      if (action === 'camera') target.action('camera');
      if (action === 'pause') target.action('pause');
      if (action === 'restart') target.action('restart');
      if (action === 'power') target.action('power');
    });
  });
}

function emitSwipe(dx: number, dy: number, target: ControlTarget): void {
  if (Math.abs(dx) > Math.abs(dy)) {
    target.steer({ x: dx > 0 ? 1 : -1, y: 0 });
  } else {
    target.steer({ x: 0, y: dy > 0 ? 1 : -1 });
  }
}
