import * as THREE from 'three';
import { Grid } from './grid';
import { Ghost, Hero } from './entities';
import { GHOSTS, HeroSpec } from './level';
import { CAMERA, PALETTE } from './palette';
import { animateHero, HeroAnim, heroClipFinished } from './anim';
import { Vfx } from './vfx';
import { PowerKind } from './level';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { buildHero, buildVillain, faceCamera, HeroRig, poseVillain, styleVillain, VillainRig } from './characters';

const WALL_H = PALETTE.wallHeight;
const HERO_SCALE = PALETTE.heroScale;
const GHOST_SCALE = PALETTE.ghostScale;

export function worldX(col: number, cols: number): number {
  return col - (cols - 1) / 2;
}

export function worldZ(row: number, rows: number): number {
  return row - (rows - 1) / 2;
}

function darkStudio(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070f);
  const panel = (color: number, intensity: number, x: number, y: number, z: number, w: number, h: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel(0x9fc4ff, 1.1, 0, 7, -5, 7, 4);
  panel(0x5f8dff, 0.5, -6, 3, 2, 5, 3);
  panel(0xffd9a8, 0.35, 6, 4, 3, 4, 3);
  return scene;
}

function makeFloorTexture(): THREE.Texture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = '#0a1120';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 1.3);
  grad.addColorStop(0, 'rgba(60,110,220,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(70,120,200,0.4)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(90,140,240,0.22)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const p = (size / 4) * i;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export type ViewEvent =
  | { type: 'cast'; power: PowerKind }
  | { type: 'banish'; index: number; x: number; y: number; color: number }
  | { type: 'fright'; x: number; y: number }
  | { type: 'eat' }
  | { type: 'death' }
  | { type: 'spawn' };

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
  private heroRig: HeroRig;
  private villainRigs: VillainRig[] = [];
  private frozenFlags: boolean[] = [];
  private heroLight: THREE.PointLight;
  private grid: Grid;
  private camMode = 1;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private time = 0;
  private lastHeroX = 0;
  private snapNext = true;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private vfx: Vfx;
  private heroPower: PowerKind;
  private heroAnim: HeroAnim = 'idle';
  private heroAnimTime = 0;
  private heroAlive = true;
  private composerEnabled = true;

  constructor(canvas: HTMLCanvasElement, grid: Grid, heroSpec: HeroSpec) {
    this.grid = grid;
    this.heroPower = heroSpec.powerKind;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = PALETTE.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.background = new THREE.Color(PALETTE.background);
    this.scene.fog = new THREE.Fog(PALETTE.fogColor, PALETTE.fogNear, PALETTE.fogFar);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(darkStudio(), 0.08).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x7fa6e8, 0x0b0816, PALETTE.ambient);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(PALETTE.key.color, PALETTE.key.intensity);
    key.position.set(PALETTE.key.x, PALETTE.key.y, PALETTE.key.z);
    key.castShadow = true;
    const shadowRes = Math.min(window.innerWidth, window.innerHeight) < 800 ? 1024 : 2048;
    key.shadow.mapSize.set(shadowRes, shadowRes);
    key.shadow.camera.left = -20;
    key.shadow.camera.right = 20;
    key.shadow.camera.top = 20;
    key.shadow.camera.bottom = -20;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 70;
    key.shadow.bias = -0.0007;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(PALETTE.fill.color, PALETTE.fill.intensity);
    fill.position.set(-12, 10, -8);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(PALETTE.rim.color, PALETTE.rim.intensity);
    rim.position.set(0, 6, -18);
    this.scene.add(rim);

    this.heroLight = new THREE.PointLight(heroSpec.accent, PALETTE.heroLightIntensity, 5.5, 2);
    this.scene.add(this.heroLight);

    this.scene.add(this.mazeGroup);
    this.buildFloor();
    this.buildWalls();
    this.pelletsHandle = this.buildPellets();
    this.buildPowerPellets();

    this.heroRig = buildHero(heroSpec);
    this.heroRig.group.scale.setScalar(HERO_SCALE);
    this.scene.add(this.heroRig.group);

    for (let i = 0; i < 4; i++) {
      const rig = buildVillain(GHOSTS[i]);
      rig.group.scale.setScalar(GHOST_SCALE);
      this.villainRigs.push(rig);
      this.frozenFlags.push(false);
      this.scene.add(rig.group);
    }

    this.prepareShadows(this.heroRig.group);
    for (const rig of this.villainRigs) this.prepareShadows(rig.group);

    this.vfx = new Vfx(this.scene);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const size = new THREE.Vector2(window.innerWidth, window.innerHeight);
    this.bloom = new UnrealBloomPass(size, PALETTE.bloom.strength, PALETTE.bloom.radius, PALETTE.bloom.threshold);
    this.composer.addPass(this.bloom);

    this.resize();
  }

  emit(event: ViewEvent): void {
    const heroic = (anim: HeroAnim, time = 0): void => {
      this.heroAnim = anim;
      this.heroAnimTime = time;
    };

    switch (event.type) {
      case 'cast': {
        heroic('cast');
        const hx = worldX(this.heroTileX, this.grid.cols);
        const hz = worldZ(this.heroTileY, this.grid.rows);
        const at = { x: hx, y: 0.05, z: hz };
        if (event.power === 'repulsor') {
          this.vfx.ring(at, 0x9ff6ff, 1.15, 0.5);
          this.vfx.burst({ x: hx, y: 0.8, z: hz }, 0x9ff6ff, 16, 1.9, 0.5);
          this.vfx.beam({ x: hx, y: 0.75, z: hz }, { x: hx, y: 0.75, z: hz - 3 }, 0x8ff0ff, 0.26);
        } else if (event.power === 'shield') {
          this.vfx.ring(at, 0x6fa8ff, 1.5, 0.55);
          this.vfx.burst({ x: hx, y: 0.7, z: hz }, 0x9fc4ff, 14, 2.2, 0.5);
        } else if (event.power === 'thunder') {
          this.vfx.pillar({ x: hx, y: 0.05, z: hz }, 0xbfe9ff, 1.7, 0.4);
          this.vfx.ring(at, 0x8ff0ff, 2.1, 0.6);
        } else {
          this.vfx.ring(at, 0x8ef0a0, 1.7, 0.55);
          this.vfx.burst({ x: hx, y: 0.2, z: hz }, 0x9dff9d, 18, 2.4, 0.55);
        }
        break;
      }
      case 'banish':
        this.vfx.burst(
          { x: worldX(event.x, this.grid.cols), y: 0.7, z: worldZ(event.y, this.grid.rows) },
          event.color,
          12,
          1.9,
          0.45,
        );
        break;
      case 'fright':
        this.vfx.ring({ x: worldX(event.x, this.grid.cols), y: 0.05, z: worldZ(event.y, this.grid.rows) }, 0x4a6bff, 1.8, 0.6);
        break;
      case 'eat':
        if (this.heroAnim === 'idle' || this.heroAnim === 'walk') heroic('eat');
        break;
      case 'death':
        this.heroAlive = false;
        heroic('death');
        this.vfx.burst({ x: worldX(this.heroTileX, this.grid.cols), y: 0.7, z: worldZ(this.heroTileY, this.grid.rows) }, 0xff5a3c, 16, 2.2, 0.7);
        break;
      case 'spawn':
        this.heroAlive = true;
        heroic('spawn');
        break;
    }
  }

  private heroTileX = 0;
  private heroTileY = 0;

  private prepareShadows(root: THREE.Object3D): void {
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const material = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (material && 'envMapIntensity' in material) material.envMapIntensity = PALETTE.characterEnv;
    });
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
    const geo = new THREE.PlaneGeometry(this.grid.cols, this.grid.rows);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      color: PALETTE.floor.color,
      roughness: PALETTE.floor.roughness,
      metalness: PALETTE.floor.metalness,
      envMapIntensity: PALETTE.floor.envMapIntensity,
    });
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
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
      color: PALETTE.wallBody.color,
      emissive: PALETTE.wallBody.emissive,
      emissiveIntensity: PALETTE.wallBody.emissiveIntensity,
      roughness: PALETTE.wallBody.roughness,
      metalness: PALETTE.wallBody.metalness,
      envMapIntensity: 0.3,
    });
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, cells.length);
    bodies.castShadow = true;
    bodies.receiveShadow = true;

    const capMat = new THREE.MeshStandardMaterial({
      color: PALETTE.wallCap.color,
      emissive: PALETTE.wallCap.emissive,
      emissiveIntensity: PALETTE.wallCap.emissiveIntensity,
      roughness: 0.4,
      metalness: 0.2,
    });
    const edgeLong = new THREE.BoxGeometry(1, PALETTE.wallCap.height, PALETTE.wallCap.width);
    const edgeShort = new THREE.BoxGeometry(PALETTE.wallCap.width, PALETTE.wallCap.height, 1);
    const edgesX = new THREE.InstancedMesh(edgeLong, capMat, cells.length * 2);
    const edgesZ = new THREE.InstancedMesh(edgeShort, capMat, cells.length * 2);

    const m = new THREE.Matrix4();
    const rimY = WALL_H + PALETTE.wallCap.height / 2;
    const offset = 0.5 - PALETTE.wallCap.width / 2;
    cells.forEach((cell, i) => {
      m.makeTranslation(cell.x, WALL_H / 2, cell.z);
      bodies.setMatrixAt(i, m);

      m.makeTranslation(cell.x, rimY, cell.z - offset);
      edgesX.setMatrixAt(i * 2, m);
      m.makeTranslation(cell.x, rimY, cell.z + offset);
      edgesX.setMatrixAt(i * 2 + 1, m);

      m.makeTranslation(cell.x - offset, rimY, cell.z);
      edgesZ.setMatrixAt(i * 2, m);
      m.makeTranslation(cell.x + offset, rimY, cell.z);
      edgesZ.setMatrixAt(i * 2 + 1, m);
    });
    bodies.instanceMatrix.needsUpdate = true;
    edgesX.instanceMatrix.needsUpdate = true;
    edgesZ.instanceMatrix.needsUpdate = true;
    this.mazeGroup.add(bodies, edgesX, edgesZ);

    const doorGeo = new THREE.BoxGeometry(1, 0.1, 0.28);
    const doorMat = new THREE.MeshStandardMaterial({
      color: PALETTE.door.color,
      emissive: PALETTE.door.emissive,
      emissiveIntensity: PALETTE.door.emissiveIntensity,
      roughness: 0.4,
    });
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
    const geo = new THREE.SphereGeometry(0.075, 10, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.pellet.color,
      emissive: PALETTE.pellet.emissive,
      emissiveIntensity: PALETTE.pellet.emissiveIntensity,
      roughness: 0.45,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(ids.length, 1));
    const m = new THREE.Matrix4();
    const slotOf = new Map<number, number>();
    ids.forEach((id, slot) => {
      slotOf.set(id, slot);
      const col = id % this.grid.cols;
      const row = Math.floor(id / this.grid.cols);
      m.makeTranslation(worldX(col, this.grid.cols), 0.28, worldZ(row, this.grid.rows));
      mesh.setMatrixAt(slot, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.mazeGroup.add(mesh);

    return {
      mesh,
      hide: (id: number) => {
        const slot = slotOf.get(id);
        if (slot === undefined) return;
        mesh.setMatrixAt(slot, new THREE.Matrix4().makeTranslation(0, -50, 0));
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
          mtx.makeTranslation(worldX(col, this.grid.cols), 0.28, worldZ(row, this.grid.rows));
          mesh.setMatrixAt(slot, mtx);
        });
        mesh.instanceMatrix.needsUpdate = true;
      },
    };
  }

  private buildPowerPellets(): void {
    const geo = new THREE.IcosahedronGeometry(0.2, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.stone.color,
      emissive: PALETTE.stone.emissive,
      emissiveIntensity: PALETTE.stone.emissiveIntensity,
      roughness: 0.25,
      metalness: 0.35,
      envMapIntensity: 0.5,
    });
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (this.grid.powers.has(this.grid.index(col, row))) {
          const stone = new THREE.Mesh(geo, mat);
          stone.position.set(worldX(col, this.grid.cols), 0.32, worldZ(row, this.grid.rows));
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

    this.heroTileX = hero.tx;
    this.heroTileY = hero.ty;
    this.heroRig.group.visible = heroAlive && this.heroAlive && (!invulnerable || Math.floor(this.time * 12) % 2 === 0);
    this.heroRig.group.position.set(hx, 0.02, hz);
    this.heroLight.position.set(hx, 1.1, hz);
    this.heroLight.visible = heroAlive;

    if (hero.moving) {
      const target = Math.atan2(-hero.dir.x, -hero.dir.y);
      this.heroRig.group.rotation.y = lerpAngle(this.heroRig.group.rotation.y, target, 0.22);
    }

    ghosts.forEach((ghost, i) => {
      const rig = this.villainRigs[i];
      if (!rig) return;
      this.frozenFlags[i] = ghost.frozen;
      const gx = worldX(ghost.worldX, this.grid.cols);
      const gz = worldZ(ghost.worldY, this.grid.rows);
      const hover = 0.34 + (ghost.state === 'house' ? Math.sin(ghost.bob * 4) * 0.05 : 0);
      rig.group.position.set(gx, hover, gz);
      if (ghost.moving) {
        const target = Math.atan2(-ghost.dir.x, -ghost.dir.y);
        rig.group.rotation.y = lerpAngle(rig.group.rotation.y, target, 0.18);
      }

      faceCamera(rig, this.camera.position, 0.25);
      styleVillain(rig, ghost.state, frightened, flash, ghost.frozen);
    });
  }

  updateCamera(hero: Hero, dt: number, snap = false): void {
    const hx = worldX(hero.worldX, this.grid.cols);
    const hz = worldZ(hero.worldY, this.grid.rows);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    const portrait = this.camera.aspect < 1;
    let fov: number;

    if (this.camMode === 0) {
      desiredPos.set(hx - hero.dir.x * CAMERA.chase.back, CAMERA.chase.height, hz - hero.dir.y * CAMERA.chase.back + 1.4);
      desiredLook.set(hx + hero.dir.x * 2.6, 0.55, hz + hero.dir.y * 2.6);
      fov = portrait ? CAMERA.chase.fovPortrait : CAMERA.chase.fovLandscape;
    } else if (this.camMode === 1) {
      desiredPos.set(hx, CAMERA.follow.height, hz + CAMERA.follow.back);
      desiredLook.set(hx, 0.2, hz + CAMERA.follow.lookAhead);
      fov = portrait ? CAMERA.follow.fovPortrait : CAMERA.follow.fovLandscape;
    } else {
      desiredPos.set(0, CAMERA.board.height, CAMERA.board.back);
      desiredLook.set(0, 0, 0);
      fov = portrait ? CAMERA.board.fovPortrait : CAMERA.board.fovLandscape;
    }

    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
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
    this.snapNext = true;
    this.updateCamera(hero, 0, true);
  }

  private fitFov(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  animate(dt: number, frightened: boolean, heroMoving = false): void {
    this.time += dt;

    for (const stone of this.powerMeshes) {
      if (!stone.visible) continue;
      const s = 1 + Math.sin(this.time * 4) * 0.14;
      stone.scale.setScalar(s);
      stone.rotation.y += dt * 1.4;
      stone.rotation.x += dt * 0.7;
    }

    this.heroAnimTime += dt;
    const locked = this.heroAnim === 'cast' || this.heroAnim === 'death' || this.heroAnim === 'spawn';
    if (!locked) {
      const next: HeroAnim = heroMoving ? 'walk' : 'idle';
      if (this.heroAnim !== 'eat' || heroClipFinished('eat', this.heroAnimTime)) this.heroAnim = next;
      if (this.heroAnim === 'eat') this.heroAnimTime = this.heroAnimTime;
    }
    if (heroClipFinished(this.heroAnim, this.heroAnimTime)) {
      this.heroAnim = heroMoving ? 'walk' : 'idle';
      this.heroAnimTime = 0;
    }
    animateHero(this.heroRig, this.heroAnim, this.heroAnimTime, dt, this.heroPower);
    this.vfx.update(dt);
    this.heroRig.aura.rotation.z += dt * 1.8;
    this.heroRig.aura.scale.setScalar(1 + Math.sin(this.time * 3) * 0.05);

    for (let i = 0; i < this.villainRigs.length; i++) {
      poseVillain(this.villainRigs[i], this.time, this.frozenFlags[i]);
    }

    if (frightened) {
      this.heroLight.color.setHex(0x4a6bff);
      this.heroLight.intensity = 8;
    } else {
      this.heroLight.intensity = 6;
    }
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.fitFov();
    if (this.composer) {
      this.composer.setSize(w, h);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    }
  }

  render(): void {
    if (!this.composerEnabled) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    try {
      this.composer.render();
    } catch {
      this.composerEnabled = false;
      this.renderer.render(this.scene, this.camera);
    }
  }
}

function lerpAngle(from: number, to: number, t: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * t;
}
