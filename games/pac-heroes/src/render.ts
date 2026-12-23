import * as THREE from 'three';
import { Grid } from './grid';
import { Ghost, Hero } from './entities';
import { GHOSTS, HeroSpec } from './level';

const WALL_H = 1.15;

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
    this.scene.add(this.heroMesh);

    for (let i = 0; i < 4; i++) {
      const view = new GhostView();
      view.setColor(GHOSTS[i].color);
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

  syncActors(hero: Hero, heroAlive: boolean, ghosts: Ghost[], frightened: boolean, flash: boolean): void {
    this.heroMesh.visible = heroAlive;
    const hx = worldX(hero.worldX, this.grid.cols);
    const hz = worldZ(hero.worldY, this.grid.rows);
    this.heroMesh.position.set(hx, 0.42, hz);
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
      view.setState(ghost.state, frightened, flash);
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

    const k = snap ? 1 : 1 - Math.exp(-6 * dt);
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

  animate(dt: number, frightened: boolean): void {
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

function buildHero(spec: HeroSpec): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.color,
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.45,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accent,
    emissive: spec.accent,
    emissiveIntensity: 0.6,
    roughness: 0.3,
    metalness: 0.6,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), bodyMat);
  body.scale.set(spec.bodyScale, spec.bodyScale * 1.06, spec.bodyScale);
  body.position.y = 0.02;
  group.add(body);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x101422 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), eyeMat);
    eye.position.set(side * 0.12, 0.16, -0.28);
    group.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), pupilMat);
    pupil.position.set(side * 0.12, 0.16, -0.35);
    group.add(pupil);
  }

  if (spec.shape === 'armored') {
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.24), accentMat);
      pad.position.set(side * 0.3, 0.14, 0);
      group.add(pad);
    }
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), accentMat);
    core.position.set(0, 0.04, -0.335);
    core.rotation.y = Math.PI;
    group.add(core);
  } else if (spec.shape === 'shield') {
    const shield = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), accentMat);
    shield.position.set(0, 0.02, -0.3);
    group.add(shield);
    const star = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.11, 5), accentMat);
    star.position.set(0, 0.02, -0.33);
    star.rotation.x = Math.PI / 2;
    group.add(star);
  } else if (spec.shape === 'hammer') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), accentMat);
    handle.position.set(0.26, 0.06, 0.14);
    handle.rotation.z = 0.35;
    group.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), accentMat);
    head.position.set(0.3, 0.31, 0.14);
    group.add(head);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.05), bodyMat);
    cape.position.set(0, 0.02, 0.28);
    cape.rotation.x = 0.18;
    group.add(cape);
  } else {
    const pants = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 20), accentMat);
    pants.position.y = -0.22;
    pants.rotation.x = Math.PI / 2;
    group.add(pants);
    for (const side of [-1, 1]) {
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bodyMat);
      fist.position.set(side * 0.34, -0.02, -0.06);
      group.add(fist);
    }
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.02, 6, 32),
    new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.75 }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = -0.34;
  group.add(aura);
  group.userData.aura = aura;

  return group;
}

class GhostView {
  readonly group = new THREE.Group();
  private bodyMat: THREE.MeshStandardMaterial;
  private body: THREE.Mesh;
  private skirt: THREE.Mesh;
  private eyes: THREE.Group;
  private baseColor: THREE.Color;
  private phase = Math.random() * Math.PI * 2;

  constructor() {
    this.baseColor = new THREE.Color(0xffffff);
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x111827,
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.15,
    });
    this.body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), this.bodyMat);
    this.body.position.y = 0.08;
    this.skirt = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.34, 20, 1, true), this.bodyMat);
    this.skirt.position.y = -0.2;
    this.skirt.rotation.x = Math.PI;
    this.group.add(this.body, this.skirt);

    this.eyes = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const dark = new THREE.MeshBasicMaterial({ color: 0x10131f });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), white);
      eye.position.set(side * 0.11, 0.13, -0.26);
      this.eyes.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), dark);
      pupil.position.set(side * 0.11, 0.13, -0.33);
      this.eyes.add(pupil);
    }
    this.group.add(this.eyes);
  }

  setColor(color: number): void {
    this.baseColor.setHex(color);
    this.bodyMat.color.copy(this.baseColor);
    this.bodyMat.emissive.copy(this.baseColor).multiplyScalar(0.25);
  }

  setState(state: 'house' | 'active' | 'dead', frightened: boolean, flash: boolean): void {
    const eyesOnly = state === 'dead';
    this.body.visible = !eyesOnly;
    this.skirt.visible = !eyesOnly;
    if (eyesOnly) {
      this.bodyMat.color.setHex(0xdfe6f5);
      return;
    }
    if (frightened) {
      this.bodyMat.color.setHex(flash ? 0xf4f7ff : 0x2438c8);
      this.bodyMat.emissive.setHex(flash ? 0x8890ff : 0x1a2ba8);
    } else {
      this.bodyMat.color.copy(this.baseColor);
      this.bodyMat.emissive.copy(this.baseColor).multiplyScalar(0.25);
    }
  }

  animate(dt: number, frightened: boolean): void {
    this.phase += dt * (frightened ? 9 : 5);
    this.group.position.y += Math.sin(this.phase) * 0.0035;
  }
}

export { GhostView };
