import { build } from 'esbuild';
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

await build({
  entryPoints: ['src/characters.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'scripts/.characters.mjs',
  logLevel: 'silent',
  external: ['three'],
});
await build({
  entryPoints: ['src/palette.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'scripts/.palette.mjs',
  logLevel: 'silent',
});
await build({
  entryPoints: ['src/grid.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'scripts/.grid.mjs',
  logLevel: 'silent',
});
await build({
  entryPoints: ['src/level.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'scripts/.level.mjs',
  logLevel: 'silent',
});

const THREE = await import('three');
const characters = await import('./.characters.mjs');
const anim = await import('./.anim.mjs');
const { Vfx } = await import('./.vfx.mjs');
const { PALETTE, CAMERA } = await import('./.palette.mjs');
const { Grid } = await import('./.grid.mjs');
const level = await import('./.level.mjs');

const WIDTH = 460;
const HEIGHT = 900;
const mode = process.argv[2] ?? 'follow';

const grid = new Grid();
const cols = grid.cols;
const rows = grid.rows;
const wx = (c) => c - (cols - 1) / 2;
const wz = (r) => r - (rows - 1) / 2;

const root = new THREE.Group();

function addMesh(geometry, material, position, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(position.x, position.y, position.z);
  if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
  root.add(mesh);
  return mesh;
}

const floorMat = new THREE.MeshStandardMaterial({ color: PALETTE.floor.color, roughness: 0.9, metalness: 0 });
addMesh(new THREE.PlaneGeometry(cols + 4, rows + 4), floorMat, { x: 0, y: -0.02, z: 0 }, { x: -Math.PI / 2, y: 0, z: 0 });

const wallMat = new THREE.MeshStandardMaterial({
  color: PALETTE.wallBody.color,
  emissive: PALETTE.wallBody.emissive,
  emissiveIntensity: PALETTE.wallBody.emissiveIntensity,
});
const capMat = new THREE.MeshStandardMaterial({
  color: PALETTE.wallCap.color,
  emissive: PALETTE.wallCap.emissive,
  emissiveIntensity: PALETTE.wallCap.emissiveIntensity,
});
const wallGeo = new THREE.BoxGeometry(1, PALETTE.wallHeight, 1);
const edgeLong = new THREE.BoxGeometry(1, PALETTE.wallCap.height, PALETTE.wallCap.width);
const edgeShort = new THREE.BoxGeometry(PALETTE.wallCap.width, PALETTE.wallCap.height, 1);
const gateMat = new THREE.MeshStandardMaterial({ color: PALETTE.door.color, emissive: PALETTE.door.emissive, emissiveIntensity: PALETTE.door.emissiveIntensity });

const pelletMat = new THREE.MeshStandardMaterial({ color: PALETTE.pellet.color, emissive: PALETTE.pellet.emissive, emissiveIntensity: PALETTE.pellet.emissiveIntensity });
const pelletGeo = new THREE.SphereGeometry(0.075, 8, 6);
const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.stone.color, emissive: PALETTE.stone.emissive, emissiveIntensity: PALETTE.stone.emissiveIntensity });
const stoneGeo = new THREE.IcosahedronGeometry(0.2, 1);

for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    if (grid.isWall(c, r)) {
      addMesh(wallGeo, wallMat, { x: wx(c), y: PALETTE.wallHeight / 2, z: wz(r) });
      const rimY = PALETTE.wallHeight + PALETTE.wallCap.height / 2;
      const off = 0.5 - PALETTE.wallCap.width / 2;
      addMesh(edgeLong, capMat, { x: wx(c), y: rimY, z: wz(r) - off });
      addMesh(edgeLong, capMat, { x: wx(c), y: rimY, z: wz(r) + off });
      addMesh(edgeShort, capMat, { x: wx(c) - off, y: rimY, z: wz(r) });
      addMesh(edgeShort, capMat, { x: wx(c) + off, y: rimY, z: wz(r) });
    } else if (grid.isDoor(c, r)) {
      addMesh(new THREE.BoxGeometry(1, 0.1, 0.28), gateMat, { x: wx(c), y: 0.9, z: wz(r) });
    }
    const id = grid.index(c, r);
    if (grid.pellets.has(id)) addMesh(pelletGeo, pelletMat, { x: wx(c), y: 0.28, z: wz(r) });
    if (grid.powers.has(id)) addMesh(stoneGeo, stoneMat, { x: wx(c), y: 0.32, z: wz(r) });
  }
}

const heroRig = characters.buildHero(level.HEROES[0]);
characters.poseHero(heroRig, 0.6, true);
heroRig.group.scale.setScalar(PALETTE.heroScale);
heroRig.group.position.set(wx(grid.heroStart.x), 0.02, wz(grid.heroStart.y));
root.add(heroRig.group);

level.GHOSTS.forEach((spec, i) => {
  const rig = characters.buildVillain(spec);
  characters.styleVillain(rig, 'active', false, false, false);
  characters.poseVillain(rig, 0.4 + i, false);
  rig.group.scale.setScalar(PALETTE.ghostScale);
  const start = grid.ghostStarts[i];
  const placed = i === 0 ? { x: grid.heroStart.x + 4, y: grid.heroStart.y - 3 } : start;
  rig.group.position.set(wx(placed.x), 0.34, wz(placed.y));
  characters.faceCamera(rig, { x: wx(grid.heroStart.x), z: wz(grid.heroStart.y) + CAMERA.follow.back }, 1);
  root.add(rig.group);
});

root.updateMatrixWorld(true);

const camera = new THREE.PerspectiveCamera(
  mode === 'board' ? CAMERA.board.fovPortrait : CAMERA.follow.fovPortrait,
  WIDTH / HEIGHT,
  0.1,
  200,
);
const heroX = wx(grid.heroStart.x);
const heroZ = wz(grid.heroStart.y);

if (mode === 'board') {
  camera.position.set(0, CAMERA.board.height, CAMERA.board.back);
  camera.lookAt(0, 0, 0);
} else if (mode === 'close') {
  camera.position.set(heroX + 0.4, 2.2, heroZ + 2.6);
  camera.lookAt(heroX, 0.55, heroZ);
  camera.fov = 40;
  camera.updateProjectionMatrix();
} else if (mode === 'run') {
  root.children.length = 0;
  const stage = new THREE.MeshStandardMaterial({ color: 0x1b2848 });
  addMesh(new THREE.PlaneGeometry(20, 12), stage, { x: 0, y: -0.02, z: 0 }, { x: -Math.PI / 2, y: 0, z: 0 });

  const spec = level.HEROES[Number(process.argv[3] ?? 0)];
  const phases = 6;
  for (let i = 0; i < phases; i++) {
    const rig = characters.buildHero(spec);
    const t = (i / phases) * (Math.PI * 2) / 11;
    anim.animateHero(rig, 'walk', t, 1, spec.powerKind);
    rig.group.scale.setScalar(1.15);
    rig.group.position.set(-2.9 + i * 1.15, 0.02, 0);
    rig.group.rotation.y = Math.PI * 0.62;
    root.add(rig.group);
  }
  root.updateMatrixWorld(true);
  camera.position.set(0, 1.9, 9.6);
  camera.lookAt(0, 0.75, 0);
  camera.fov = 44;
  camera.updateProjectionMatrix();
} else if (mode === 'cast') {
  root.children.length = 0;
  const stage = new THREE.MeshStandardMaterial({ color: 0x16244d });
  addMesh(new THREE.PlaneGeometry(16, 12), stage, { x: 0, y: -0.02, z: 0 }, { x: -Math.PI / 2, y: 0, z: 0 });

  const vfx = new Vfx(root);
  const effects = ['repulsor', 'shield', 'thunder', 'smash'];

  level.HEROES.forEach((spec, i) => {
    const rig = characters.buildHero(spec);
    for (let f = 0; f < 24; f++) anim.animateHero(rig, 'cast', 0.05 + f * 0.01, 1 / 60, spec.powerKind);
    rig.group.scale.setScalar(1.5);
    rig.group.position.set(-3.3 + i * 2.2, 0.02, 0);
    rig.group.rotation.y = Math.PI;
    root.add(rig.group);

    const at = { x: -3.3 + i * 2.2, y: 0.05, z: 0 };
    if (effects[i] === 'repulsor') {
      vfx.ring(at, 0x9ff6ff, 1.15, 0.5);
      vfx.burst({ x: at.x, y: 0.8, z: 0 }, 0x9ff6ff, 16, 1.9);
    } else if (effects[i] === 'shield') {
      vfx.ring(at, 0x6fa8ff, 1.5, 0.55);
      vfx.burst({ x: at.x, y: 0.7, z: 0 }, 0x9fc4ff, 12, 2.2);
    } else if (effects[i] === 'thunder') {
      vfx.pillar(at, 0xbfe9ff, 1.7, 0.4);
      vfx.ring(at, 0x8ff0ff, 2.1, 0.6);
    } else {
      vfx.ring(at, 0x8ef0a0, 1.7, 0.55);
      vfx.burst({ x: at.x, y: 0.2, z: 0 }, 0x9dff9d, 18, 2.4);
    }
  });

  for (let f = 0; f < 10; f++) vfx.update(1 / 60);
  root.updateMatrixWorld(true);

  camera.position.set(0, 3.2, 12.5);
  camera.lookAt(0, 0.85, 0);
  camera.fov = 58;
  camera.updateProjectionMatrix();
} else if (mode === 'faces') {
  root.children.length = 0;
  const floor2 = new THREE.MeshStandardMaterial({ color: 0x16244d });
  addMesh(new THREE.PlaneGeometry(14, 10), floor2, { x: 0, y: -0.02, z: 0 }, { x: -Math.PI / 2, y: 0, z: 0 });
  level.GHOSTS.forEach((spec, i) => {
    const rig = characters.buildVillain(spec);
    characters.styleVillain(rig, 'active', false, false, false);
    characters.poseVillain(rig, 0.4, false);
    rig.group.scale.setScalar(1.25);
    rig.group.position.set(-2.4 + i * 1.6, 0.02, 0);
    rig.group.rotation.y = Math.PI;
    root.add(rig.group);
  });
  level.HEROES.forEach((spec, i) => {
    const rig = characters.buildHero(spec);
    characters.poseHero(rig, 0.9, true);
    rig.group.scale.setScalar(1.1);
    rig.group.position.set(-2.4 + i * 1.6, 0.02, 2.6);
    rig.group.rotation.y = Math.PI;
    root.add(rig.group);
  });
  root.updateMatrixWorld(true);
  camera.position.set(0, 2.9, 11.2);
  camera.lookAt(0, 0.9, 0);
  camera.fov = 46;
  camera.updateProjectionMatrix();
} else {
  camera.position.set(heroX, CAMERA.follow.height, heroZ + CAMERA.follow.back);
  camera.lookAt(heroX, 0.2, heroZ + CAMERA.follow.lookAhead);
}
camera.updateMatrixWorld(true);

const viewProj = new THREE.Matrix4();
viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

const color = new Float32Array(WIDTH * HEIGHT * 3);
const depth = new Float32Array(WIDTH * HEIGHT).fill(Infinity);
const bg = new THREE.Color(PALETTE.background);
for (let i = 0; i < WIDTH * HEIGHT; i++) {
  color[i * 3] = bg.r;
  color[i * 3 + 1] = bg.g;
  color[i * 3 + 2] = bg.b;
}

const keyDir = new THREE.Vector3(PALETTE.key.x, PALETTE.key.y, PALETTE.key.z).normalize();
const fillDir = new THREE.Vector3(-12, 10, -8).normalize();
const ambient = new THREE.Color(0x151d33);

const v0 = new THREE.Vector3();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const n = new THREE.Vector3();
const e1 = new THREE.Vector3();
const e2 = new THREE.Vector3();
const proj = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

let triangles = 0;
let drawn = 0;

for (const child of root.children) {
  child.traverseVisible((node) => {
    if (!node.isMesh) return;
    const geo = node.geometry;
    const pos = geo.attributes.position;
    if (!pos) return;
    const idx = geo.index;
    const mat = Array.isArray(node.material) ? node.material[0] : node.material;
    let base = mat.color ?? new THREE.Color(0x888888);
    if (mat.transparent && mat.opacity !== undefined && mat.opacity < 1) {
      base = base.clone().multiplyScalar(mat.opacity);
    }
    const em = mat.emissive ?? new THREE.Color(0x000000);
    const emI = mat.emissiveIntensity ?? 1;
    const mw = node.matrixWorld;
    const count = idx ? idx.count : pos.count;

    for (let t = 0; t < count; t += 3) {
      const ia = idx ? idx.getX(t) : t;
      const ib = idx ? idx.getX(t + 1) : t + 1;
      const ic = idx ? idx.getX(t + 2) : t + 2;
      v0.fromBufferAttribute(pos, ia).applyMatrix4(mw);
      v1.fromBufferAttribute(pos, ib).applyMatrix4(mw);
      v2.fromBufferAttribute(pos, ic).applyMatrix4(mw);
      triangles++;

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      n.crossVectors(e1, e2).normalize();

      const lambert = Math.max(0, n.dot(keyDir)) * PALETTE.key.intensity;
      const bounce = Math.max(0, n.dot(fillDir)) * PALETTE.fill.intensity;
      const light = Math.min(2.2, ambient.r + lambert + bounce);

      const shade = {
        r: base.r * light + em.r * emI,
        g: base.g * light + em.g * emI,
        b: base.b * light + em.b * emI,
      };

      proj[0].copy(v0).applyMatrix4(viewProj);
      proj[1].copy(v1).applyMatrix4(viewProj);
      proj[2].copy(v2).applyMatrix4(viewProj);
      let behind = false;
      for (const p of proj) if (p.z < -1 || p.z > 1) behind = true;
      if (behind) continue;

      const sx = proj.map((p) => ((p.x * 0.5 + 0.5) * WIDTH));
      const sy = proj.map((p) => ((1 - (p.y * 0.5 + 0.5)) * HEIGHT));
      const sz = proj.map((p) => p.z);

      const minX = Math.max(0, Math.floor(Math.min(sx[0], sx[1], sx[2])));
      const maxX = Math.min(WIDTH - 1, Math.ceil(Math.max(sx[0], sx[1], sx[2])));
      const minY = Math.max(0, Math.floor(Math.min(sy[0], sy[1], sy[2])));
      const maxY = Math.min(HEIGHT - 1, Math.ceil(Math.max(sy[0], sy[1], sy[2])));
      if (maxX < minX || maxY < minY) continue;

      const area = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]);
      if (Math.abs(area) < 1e-9) continue;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const px = x + 0.5;
          const py = y + 0.5;
          const w0 = ((sx[1] - px) * (sy[2] - py) - (sx[2] - px) * (sy[1] - py)) / area;
          const w1 = ((sx[2] - px) * (sy[0] - py) - (sx[0] - px) * (sy[2] - py)) / area;
          const w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * sz[0] + w1 * sz[1] + w2 * sz[2];
          const o = y * WIDTH + x;
          if (z >= depth[o]) continue;
          depth[o] = z;
          color[o * 3] = shade.r;
          color[o * 3 + 1] = shade.g;
          color[o * 3 + 2] = shade.b;
          drawn++;
        }
      }
    }
  });
}

function boxBlur(buf, w, h, radius) {
  const tmp = new Float32Array(buf.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let k = -radius; k <= radius; k++) {
        const xx = Math.min(w - 1, Math.max(0, x + k));
        const o = (y * w + xx) * 3;
        r += buf[o]; g += buf[o + 1]; b += buf[o + 2]; n++;
      }
      const o = (y * w + x) * 3;
      tmp[o] = r / n; tmp[o + 1] = g / n; tmp[o + 2] = b / n;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let k = -radius; k <= radius; k++) {
        const yy = Math.min(h - 1, Math.max(0, y + k));
        const o = (yy * w + x) * 3;
        r += tmp[o]; g += tmp[o + 1]; b += tmp[o + 2]; n++;
      }
      const o = (y * w + x) * 3;
      buf[o] = r / n; buf[o + 1] = g / n; buf[o + 2] = b / n;
    }
  }
}

// approximate the game's additive bloom so the preview shows what the player sees
function addBloom() {
  const hw = Math.max(1, Math.floor(WIDTH / 2));
  const hh = Math.max(1, Math.floor(HEIGHT / 2));
  const bright = new Float32Array(hw * hh * 3);
  const threshold = PALETTE.bloom.threshold / Math.max(0.0001, PALETTE.exposure);

  for (let y = 0; y < hh; y++) {
    for (let x = 0; x < hw; x++) {
      const src = ((y * 2) * WIDTH + x * 2) * 3;
      const r = color[src], g = color[src + 1], b = color[src + 2];
      const l = Math.max(r, g, b);
      const o = (y * hw + x) * 3;
      if (l > threshold) {
        const k = Math.min(1, l - threshold);
        bright[o] = r * k; bright[o + 1] = g * k; bright[o + 2] = b * k;
      }
    }
  }

  boxBlur(bright, hw, hh, 10);
  boxBlur(bright, hw, hh, 6);

  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const o = ((Math.floor(y / 2)) * hw + Math.floor(x / 2)) * 3;
      const dst = (y * WIDTH + x) * 3;
      color[dst] += bright[o] * PALETTE.bloom.strength;
      color[dst + 1] += bright[o + 1] * PALETTE.bloom.strength;
      color[dst + 2] += bright[o + 2] * PALETTE.bloom.strength;
    }
  }
}

addBloom();

function aces(x) {
  const a = 2.51;
  const b = 0.03;
  const c = 2.43;
  const d = 0.59;
  const e = 0.14;
  const v = x * PALETTE.exposure;
  return Math.min(1, Math.max(0, (v * (a * v + b)) / (v * (c * v + d) + e)));
}

const raw = Buffer.alloc((WIDTH * 3 + 1) * HEIGHT);
for (let y = 0; y < HEIGHT; y++) {
  raw[y * (WIDTH * 3 + 1)] = 0;
  for (let x = 0; x < WIDTH; x++) {
    const o = y * WIDTH + x;
    const dst = y * (WIDTH * 3 + 1) + 1 + x * 3;
    for (let k = 0; k < 3; k++) {
      const lin = aces(color[o * 3 + k]);
      raw[dst + k] = Math.round(255 * Math.pow(lin, 1 / 2.2));
    }
  }
}

const crcTable = [];
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(WIDTH, 0);
ihdr.writeUInt32BE(HEIGHT, 4);
ihdr[8] = 8;
ihdr[9] = 2;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

mkdirSync('preview', { recursive: true });
writeFileSync(`preview/${mode}.png`, png);
console.log(`${mode}: ${triangles} triangles, ${drawn} pixels shaded -> preview/${mode}.png`);
