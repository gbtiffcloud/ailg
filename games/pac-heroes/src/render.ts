import * as THREE from 'three';
import { Grid } from './grid';
import { Ghost, Hero } from './entities';
import { GHOSTS, HeroSpec } from './level';

const WALL_H = 1.15;
const HERO_SCALE = 1.3;
const GHOST_SCALE = 1.12;
const HERO_FOOT_OFFSET = 0.385;

export function worldX(col: number, cols: number): number {
  return col - (cols - 1) / 2;
}

export function worldZ(row: number, rows: number): number {
  return row - (rows - 1) / 2;
}

function makeFloorTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = '#050810';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(70,130,255,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 1.4);
  grad.addColorStop(0, 'rgba(60,110,255,0.16)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface PeletHandle {
  mesh: THREE.InstancedMesh;
  hide(index: number): void;
  showAll(indices: number[]): void;
}

export class World {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  readonly renderer: THREE.WebGLRenderer;
  readonly mazeGroup = new THREE.Group();
  private pelletsHandle: PeletHandle;
  private powerMeshes: THREE.Mesh[] = [];
  private heroMesh: THREE.Group;
  private ghostViews: GhostView[] = [];
  private grid: Grid;
  private camMode = 1;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private time = 0;
  private lastHeroX = 0;
  private snapNext = true;

  constructor(canvas: HTMLCanvasElement, grid: Grid, heroSpec: HeroSpec) {
    this.grid = grid;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.background = new THREE.Color(0x04060e);
    this.scene.fog = new THREE.Fog(0x04060e, 26, 62);

    const ambient = new THREE.AmbientLight(0x9fb4ff, 0.9);
    this.scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(6, 16, 9);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x4f7cff, 0.7);
    rim.position.set(-9, 8, -10);
    this.scene.add(rim);

    this.scene.add(this.mazeGroup);
    this.buildFloor();
    this.buildWalls();
    const pellets = this.buildPellets();
    this.pelletsHandle = pellets;
    this.buildPowerPellets();

    this.heroMesh = buildHero(heroSpec);
    this.heroMesh.scale.setScalar(HERO_SCALE);
    this.scene.add(this.heroMesh);

    for (let i = 0; i < 4; i++) {
      const view = new GhostView();
      view.setColor(GHOSTS[i].color);
      view.group.scale.setScalar(GHOST_SCALE);
      this.ghostViews.push(view);
      this.scene.add(view.group);
    }

    this.resize();
  }

  setCameraMode(mode: number): number {
    this.camMode = mode % 3;
    return this.camMode;
  }

  cycleCamera(): number {
    return this.setCameraMode(this.camMode + 1);
  }

  private buildFloor(): void {
    const tex = makeFloorTexture();
    tex.repeat.set(this.grid.cols + 4, this.grid.rows + 4);
    const geo = new THREE.PlaneGeometry(this.grid.cols + 4, this.grid.rows + 4);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.15, color: 0x9fb0ff });
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.mazeGroup.add(floor);
  }

  private buildWalls(): void {
    const cells: { x: number; z: number }[] = [];
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (this.grid.isWall(col, row)) {
          cells.push({ x: worldX(col, this.grid.cols), z: worldZ(row, this.grid.rows) });
        }
      }
    }

    const bodyGeo = new THREE.BoxGeometry(1, WALL_H, 1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x121c44,
      emissive: 0x2233aa,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.5,
    });
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, cells.length);
    const capGeo = new THREE.BoxGeometry(1.02, 0.09, 1.02);
    const capMat = new THREE.MeshBasicMaterial({ color: 0x67d4ff });
    const caps = new THREE.InstancedMesh(capGeo, capMat, cells.length);

    const m = new THREE.Matrix4();
    cells.forEach((cell, i) => {
      m.makeTranslation(cell.x, WALL_H / 2, cell.z);
      bodies.setMatrixAt(i, m);
      m.makeTranslation(cell.x, WALL_H, cell.z);
      caps.setMatrixAt(i, m);
    });
    bodies.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    this.mazeGroup.add(bodies, caps);

    const doorGeo = new THREE.BoxGeometry(1, 0.12, 0.3);
    const doorMat = new THREE.MeshBasicMaterial({ color: 0xff7bd0 });
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (this.grid.isDoor(col, row)) {
          const door = new THREE.Mesh(doorGeo, doorMat);
          door.position.set(worldX(col, this.grid.cols), 0.9, worldZ(row, this.grid.rows));
          this.mazeGroup.add(door);
        }
      }
    }
  }

  private buildPellets(): PeletHandle {
    const ids = [...this.grid.pellets];
    const geo = new THREE.SphereGeometry(0.085, 8, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(ids.length, 1));
    const m = new THREE.Matrix4();
    const slotOf = new Map<number, number>();
    ids.forEach((id, slot) => {
      slotOf.set(id, slot);
      const col = id % this.grid.cols;
      const row = Math.floor(id / this.grid.cols);
      m.makeTranslation(worldX(col, this.grid.cols), 0.32, worldZ(row, this.grid.rows));
      mesh.setMatrixAt(slot, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.mazeGroup.add(mesh);

    return {
      mesh,
      hide: (id: number) => {
        const slot = slotOf.get(id);
        if (slot === undefined) return;
        const hidden = new THREE.Matrix4().makeTranslation(0, -50, 0);
        mesh.setMatrixAt(slot, hidden);
        mesh.instanceMatrix.needsUpdate = true;
        slotOf.delete(id);
      },
      showAll: (all: number[]) => {
        slotOf.clear();
        const mtx = new THREE.Matrix4();
        all.forEach((id, slot) => {
          slotOf.set(id, slot);
          const col = id % this.grid.cols;
          const row = Math.floor(id / this.grid.cols);
          mtx.makeTranslation(worldX(col, this.grid.cols), 0.32, worldZ(row, this.grid.rows));
          mesh.setMatrixAt(slot, mtx);
        });
        mesh.instanceMatrix.needsUpdate = true;
      },
    };
  }

  private buildPowerPellets(): void {
    const geo = new THREE.SphereGeometry(0.23, 18, 14);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8ef0ff,
      emissive: 0x35c6ff,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (this.grid.powers.has(this.grid.index(col, row))) {
          const stone = new THREE.Mesh(geo, mat);
          stone.position.set(worldX(col, this.grid.cols), 0.34, worldZ(row, this.grid.rows));
          stone.userData.col = col;
          stone.userData.row = row;
          this.powerMeshes.push(stone);
          this.mazeGroup.add(stone);
        }
      }
    }
  }

  resetPellets(): void {
    const all: number[] = [];
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (this.grid.pellets.has(this.grid.index(col, row))) all.push(this.grid.index(col, row));
      }
    }
    this.pelletsHandle.showAll(all);
    for (const stone of this.powerMeshes) stone.visible = true;
  }

  hidePellet(id: number): void {
    this.pelletsHandle.hide(id);
  }

  hidePower(col: number, row: number): void {
    for (const stone of this.powerMeshes) {
      if (stone.userData.col === col && stone.userData.row === row) stone.visible = false;
    }
  }

  syncActors(
    hero: Hero,
    heroAlive: boolean,
    ghosts: Ghost[],
    frightened: boolean,
    flash: boolean,
    invulnerable = false,
  ): void {
    const hx = worldX(hero.worldX, this.grid.cols);
    const hz = worldZ(hero.worldY, this.grid.rows);
    if (Math.abs(hx - this.lastHeroX) > 6) this.snapNext = true;
    this.lastHeroX = hx;

    this.heroMesh.visible = heroAlive && (!invulnerable || Math.floor(this.time * 12) % 2 === 0);
    this.heroMesh.position.set(hx, HERO_FOOT_OFFSET * HERO_SCALE + 0.035, hz);
    if (hero.moving) {
      const target = Math.atan2(-hero.dir.x, -hero.dir.y);
      this.heroMesh.rotation.y = lerpAngle(this.heroMesh.rotation.y, target, 0.25);
    }

    ghosts.forEach((ghost, i) => {
      const view = this.ghostViews[i];
      if (!view) return;
      view.group.visible = true;
      const gx = worldX(ghost.worldX, this.grid.cols);
      const gz = worldZ(ghost.worldY, this.grid.rows);
      view.group.position.set(gx, 0.46 + (ghost.state === 'house' ? Math.sin(ghost.bob * 4) * 0.06 : 0), gz);
      if (ghost.moving) {
        const target = Math.atan2(-ghost.dir.x, -ghost.dir.y);
        view.group.rotation.y = lerpAngle(view.group.rotation.y, target, 0.2);
      }
      view.setState(ghost.state, frightened, flash, ghost.frozen);
    });
  }

  updateCamera(hero: Hero, dt: number, snap = false): void {
    const hx = worldX(hero.worldX, this.grid.cols);
    const hz = worldZ(hero.worldY, this.grid.rows);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    const portrait = this.camera.aspect < 1;

    if (this.camMode === 0) {
      const ahead = new THREE.Vector3(hero.dir.x, 0, hero.dir.y).multiplyScalar(2.6);
      desiredPos.set(hx - hero.dir.x * 3.4, 4.4, hz - hero.dir.y * 3.4 + 2.2);
      desiredLook.set(hx + ahead.x, 0.5, hz + ahead.z);
    } else if (this.camMode === 1) {
      const pull = portrait ? 1.34 : 1;
      desiredPos.set(hx * 0.72, 12.5 * pull, (hz * 0.72 + 9.2) * pull);
      desiredLook.set(hx * 0.85, 0, hz * 0.85 - 1.4);
    } else {
      desiredPos.set(0, 27, 17.5);
      desiredLook.set(0, 0, 0);
    }

    const k = snap || this.snapNext ? 1 : 1 - Math.exp(-6 * dt);
    if (this.snapNext) {
      this.snapNext = false;
      this.camPos.copy(desiredPos);
      this.camLook.copy(desiredLook);
    }
    this.camPos.lerp(desiredPos, k);
    this.camLook.lerp(desiredLook, k);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  snapCamera(hero: Hero): void {
    this.camPos.set(0, 12.5, 9.2);
    this.camLook.set(0, 0, 0);
    this.updateCamera(hero, 0, true);
  }

  private fitFov(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.fov = h > w ? 76 : 58;
    this.camera.updateProjectionMatrix();
  }

  animate(dt: number, frightened: boolean, heroMoving = false): void {
    this.time += dt;
    for (const stone of this.powerMeshes) {
      if (!stone.visible) continue;
      const s = 1 + Math.sin(this.time * 4) * 0.16;
      stone.scale.setScalar(s);
      stone.rotation.y += dt * 1.6;
    }
    const aura = this.heroMesh.userData.aura as THREE.Mesh | undefined;
    if (aura) {
      aura.rotation.z += dt * 2.2;
      const s = 1 + Math.sin(this.time * 3) * 0.06;
      aura.scale.setScalar(s);
    }
    const arms = this.heroMesh.userData.arms as THREE.Mesh[] | undefined;
    const legs = this.heroMesh.userData.legs as THREE.Mesh[] | undefined;
    const swing = heroMoving ? Math.sin(this.time * 11) * 0.6 : 0;
    arms?.forEach((arm, i) => {
      arm.rotation.x = swing * (i === 0 ? 1 : -1);
    });
    legs?.forEach((leg, i) => {
      leg.rotation.x = -swing * 0.7 * (i === 0 ? 1 : -1);
    });

    for (const view of this.ghostViews) view.animate(dt, frightened);
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.fitFov();
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}

function lerpAngle(from: number, to: number, t: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * t;
}


function std(color: number, emissiveScale = 0.22, metalness = 0.45, roughness = 0.38): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color).multiplyScalar(emissiveScale),
    emissiveIntensity: 1,
    metalness,
    roughness,
  });
}

export function buildHero(spec: HeroSpec): THREE.Group {
  const group = new THREE.Group();
  const s = spec.bodyScale;
  const suit = std(spec.color, 0.3, 0.5, 0.36);
  const accent = std(spec.accent, 0.55, 0.6, 0.28);
  const dark = std(0x161c2e, 0.2, 0.35, 0.6);
  const skin = std(0xc98a63, 0.1, 0.05, 0.85);
  const hair = std(0x2b2018, 0.1, 0.1, 0.9);
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupil = new THREE.MeshBasicMaterial({ color: 0x0a0e16 });
  const glow = new THREE.MeshBasicMaterial({ color: spec.accent });

  const arms: THREE.Mesh[] = [];
  const legs: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052 * s, 0.1 * s, 4, 10), spec.shape === 'brute' ? suit : dark);
    leg.position.set(side * 0.072 * s, -0.295 * s, 0);
    leg.name = 'leg';
    legs.push(leg);
    group.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.098 * s, 0.055 * s, 0.15 * s), accent);
    boot.position.set(side * 0.072 * s, -0.363 * s, -0.022);
    boot.name = 'boot';
    group.add(boot);
  }

  const hips = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115 * s, 0.105 * s, 0.075 * s, 16),
    spec.shape === 'brute' ? std(0x5c37a8, 0.3, 0.3, 0.5) : dark,
  );
  hips.position.y = -0.238 * s;
  hips.name = 'hips';
  group.add(hips);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.132 * s, 0.15 * s, 8, 18), suit);
  torso.position.y = -0.1 * s;
  torso.name = 'torso';
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.135 * s, 0.12 * s, 0.06 * s, 16), accent);
  chest.position.y = -0.035 * s;
  chest.name = 'chest';
  group.add(chest);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042 * s, 0.135 * s, 4, 10), suit);
    arm.position.set(side * 0.163 * s, -0.115 * s, 0);
    arm.rotation.z = side * 0.2;
    arm.name = 'arm';
    arms.push(arm);
    group.add(arm);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.056 * s, 12, 10), spec.shape === 'brute' ? suit : accent);
    fist.position.set(side * 0.196 * s, -0.226 * s, -0.01);
    fist.name = 'fist';
    group.add(fist);

    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.062 * s, 12, 10), accent);
    pad.position.set(side * 0.152 * s, -0.03 * s, 0);
    pad.scale.y = 0.75;
    pad.name = 'pad';
    group.add(pad);
  }

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.118 * s, 20, 14),
    spec.shape === 'brute' ? skin : suit,
  );
  head.position.y = 0.163 * s;
  head.name = 'head';
  group.add(head);

  if (spec.shape === 'armored') {
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.106 * s, 18, 12, 0, Math.PI * 2, 0.9, 1.1), accent);
    face.position.y = 0.165 * s;
    face.rotation.x = -0.12;
    face.name = 'faceplate';
    group.add(face);

    const reactor = new THREE.Mesh(new THREE.CircleGeometry(0.042 * s, 20), glow);
    reactor.position.set(0, -0.04 * s, -0.135 * s);
    reactor.rotation.y = Math.PI;
    reactor.name = 'reactor';
    group.add(reactor);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.014 * s, 0.01), glow);
    eyeL.position.set(-0.042 * s, 0.185 * s, -0.104 * s);
    eyeL.name = 'visor';
    group.add(eyeL);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.042 * s;
    eyeR.name = 'visor';
    group.add(eyeR);
  } else if (spec.shape === 'shield') {
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.122 * s, 20, 14, 0, Math.PI * 2, 0, 1.35), suit);
    cowl.position.y = 0.168 * s;
    cowl.name = 'cowl';
    group.add(cowl);

    const shieldDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.155 * s, 0.155 * s, 0.016 * s, 26), accent);
    shieldDisc.position.set(0, -0.06 * s, 0.15 * s);
    shieldDisc.rotation.x = Math.PI / 2;
    shieldDisc.name = 'shield';
    group.add(shieldDisc);

    const star = new THREE.Mesh(new THREE.CircleGeometry(0.058 * s, 5), glow);
    star.position.set(0, -0.06 * s, 0.161 * s);
    star.rotation.y = Math.PI;
    star.name = 'star';
    group.add(star);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105 * s, 0.008 * s, 6, 30), suit);
    ring.position.copy(shieldDisc.position);
    ring.position.z += 0.009 * s;
    ring.name = 'shieldRing';
    group.add(ring);
  } else if (spec.shape === 'hammer') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.124 * s, 20, 14, 0, Math.PI * 2, 0, 1.3), accent);
    helm.position.y = 0.17 * s;
    helm.name = 'helm';
    group.add(helm);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.032 * s, 0.11 * s, 6), accent);
      wing.position.set(side * 0.105 * s, 0.245 * s, 0.01);
      wing.rotation.z = side * 0.5;
      wing.name = 'wing';
      group.add(wing);
    }

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.36 * s, 0.014), std(0x6d1f2b, 0.35, 0.2, 0.6));
    cape.position.set(0, -0.09 * s, 0.132 * s);
    cape.rotation.x = 0.1;
    cape.name = 'cape';
    group.add(cape);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * s, 0.016 * s, 0.26 * s, 8), std(0x6b4a2f, 0.1, 0.2, 0.8));
    handle.position.set(0.26 * s, -0.14 * s, 0.03);
    handle.rotation.z = 0.35;
    handle.name = 'handle';
    group.add(handle);

    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.17 * s, 0.11 * s, 0.11 * s), accent);
    hammerHead.position.set(0.305 * s, -0.02 * s, 0.03);
    hammerHead.name = 'hammer';
    group.add(hammerHead);
  } else {
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.122 * s, 16, 12, 0, Math.PI * 2, 0, 1.0), hair);
    hairTop.position.y = 0.172 * s;
    hairTop.name = 'hair';
    group.add(hairTop);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13 * s, 0.018 * s, 0.02), hair);
    brow.position.set(0, 0.212 * s, -0.096 * s);
    brow.name = 'brow';
    group.add(brow);

    for (const side of [-1, 1]) {
      const trap = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 12, 10), suit);
      trap.position.set(side * 0.11 * s, 0.075 * s, 0.02);
      trap.scale.set(1, 0.8, 0.9);
      trap.name = 'trap';
      group.add(trap);
    }
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 12, 10), eyeWhite);
    eye.position.set(side * 0.045 * s, 0.178 * s, -0.098 * s);
    eye.name = 'eye';
    group.add(eye);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 10, 8), pupil);
    dot.position.set(side * 0.048 * s, 0.176 * s, -0.114 * s);
    dot.name = 'pupil';
    group.add(dot);
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.28 * s, 0.014, 6, 32),
    new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.7 }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = -0.385;
  aura.name = 'aura';
  group.add(aura);

  group.userData.arms = arms;
  group.userData.legs = legs;
  group.userData.aura = aura;
  return group;
}

const GHOST_PROFILE: THREE.Vector2[] = [
  new THREE.Vector2(0.005, -0.3),
  new THREE.Vector2(0.3, -0.3),
  new THREE.Vector2(0.345, -0.22),
  new THREE.Vector2(0.35, -0.02),
  new THREE.Vector2(0.335, 0.11),
  new THREE.Vector2(0.278, 0.23),
  new THREE.Vector2(0.176, 0.315),
  new THREE.Vector2(0.006, 0.335),
];

export function buildGhostBody(): { body: THREE.Mesh; feet: THREE.Mesh[]; mat: THREE.MeshStandardMaterial } {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x111827,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.18,
    transparent: true,
    opacity: 0.94,
  });
  const body = new THREE.Mesh(new THREE.LatheGeometry(GHOST_PROFILE, 26), mat);
  body.name = 'ghostBody';

  const feet: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), mat);
    foot.position.set(Math.cos(angle) * 0.245, -0.3, Math.sin(angle) * 0.245);
    foot.scale.y = 0.85;
    foot.name = 'ghostFoot';
    feet.push(foot);
  }
  return { body, feet, mat };
}

export class GhostView {
  readonly group = new THREE.Group();
  private bodyMat: THREE.MeshStandardMaterial;
  private body: THREE.Mesh;
  private feet: THREE.Mesh[];
  private eyes: THREE.Group;
  private baseColor = new THREE.Color(0xffffff);
  private phase = Math.random() * Math.PI * 2;
  private frozenTint = false;

  constructor() {
    const built = buildGhostBody();
    this.bodyMat = built.mat;
    this.body = built.body;
    this.feet = built.feet;
    this.group.add(this.body, ...this.feet);

    this.eyes = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const dark = new THREE.MeshBasicMaterial({ color: 0x0a0e16 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), white);
      eye.position.set(side * 0.098, 0.1, -0.23);
      eye.scale.set(1, 1.15, 0.7);
      this.eyes.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), dark);
      pupil.position.set(side * 0.104, 0.1, -0.29);
      this.eyes.add(pupil);
    }
    this.group.add(this.eyes);
  }

  setColor(color: number): void {
    this.baseColor.setHex(color);
    this.bodyMat.color.copy(this.baseColor);
    this.bodyMat.emissive.copy(this.baseColor).multiplyScalar(0.2);
  }

  setState(state: 'house' | 'active' | 'dead', frightened: boolean, flash: boolean, frozen = false): void {
    const eyesOnly = state === 'dead';
    this.body.visible = !eyesOnly;
    for (const foot of this.feet) foot.visible = !eyesOnly;
    if (eyesOnly) {
      this.bodyMat.color.setHex(0xdfe6f5);
      return;
    }
    if (frozen) {
      this.bodyMat.color.setHex(0x9fe4ff);
      this.bodyMat.emissive.setHex(0x2f8fd8);
      this.frozenTint = true;
      return;
    }
    this.frozenTint = false;
    if (frightened) {
      this.bodyMat.color.setHex(flash ? 0xf4f7ff : 0x2438c8);
      this.bodyMat.emissive.setHex(flash ? 0x8890ff : 0x1a2ba8);
    } else {
      this.bodyMat.color.copy(this.baseColor);
      this.bodyMat.emissive.copy(this.baseColor).multiplyScalar(0.2);
    }
  }

  animate(dt: number, _frightened: boolean): void {
    this.phase += dt * (this.frozenTint ? 1.5 : 5);
    const wobble = Math.sin(this.phase) * (this.frozenTint ? 0.008 : 0.02);
    this.body.scale.set(1 + wobble, 1 - wobble, 1 + wobble);
    this.group.position.y += Math.sin(this.phase) * 0.0035;
  }
}
