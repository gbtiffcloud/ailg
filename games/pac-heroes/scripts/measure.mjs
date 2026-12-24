const THREE = await import('three');
const chars = await import('./.characters.mjs');
const { PALETTE } = await import('./.palette.mjs');
const level = await import('./.level.mjs');

for (const spec of level.HEROES) {
  const rig = chars.buildHero(spec);
  rig.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig.group);
  console.log(`hero ${spec.name.padEnd(16)} height=${(box.max.y - box.min.y).toFixed(3)} width=${(box.max.x - box.min.x).toFixed(3)} feetY=${box.min.y.toFixed(3)} headTop=${box.max.y.toFixed(3)}`);
}

for (const spec of level.GHOSTS) {
  const rig = chars.buildVillain(spec);
  rig.group.updateMatrixWorld(true);
  const bodyBox = new THREE.Box3().setFromObject(rig.body);
  const headBox = new THREE.Box3();
  rig.head.traverse((c) => { if (c.isMesh) headBox.expandByObject(c); });
  const total = new THREE.Box3().setFromObject(rig.group);
  console.log(`villain ${spec.name.padEnd(12)} bodyY=[${bodyBox.min.y.toFixed(2)},${bodyBox.max.y.toFixed(2)}] headY=[${headBox.min.y.toFixed(2)},${headBox.max.y.toFixed(2)}] total=${(total.max.y - total.min.y).toFixed(2)}`);
}

// projected size of a character on a 460x900 portrait view at the follow camera
const { CAMERA } = await import('./.palette.mjs');
const heroRig = chars.buildHero(level.HEROES[0]);
heroRig.group.scale.setScalar(PALETTE.heroScale);
heroRig.group.position.set(0, 0.02, 0);
heroRig.group.updateMatrixWorld(true);

const cam = new THREE.PerspectiveCamera(CAMERA.follow.fovPortrait, 460 / 900, 0.1, 200);
cam.position.set(0, CAMERA.follow.height, 0 + CAMERA.follow.back);
cam.lookAt(0, 0.2, CAMERA.follow.lookAhead);
cam.updateMatrixWorld(true);
const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);

const box = new THREE.Box3().setFromObject(heroRig.group);
let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
  const p = new THREE.Vector3(x, y, z).applyMatrix4(vp);
  const sx = (p.x * 0.5 + 0.5) * 460;
  const sy = (1 - (p.y * 0.5 + 0.5)) * 900;
  minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
  minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
}
console.log(`hero on screen: ${(maxX - minX).toFixed(0)}px wide, ${(maxY - minY).toFixed(0)}px tall (world height ${(box.max.y - box.min.y).toFixed(2)} units)`);

// how much of one tile is on screen at the hero's distance
const tile = new THREE.Vector3(0.5, 0, 0).applyMatrix4(vp);
const tile0 = new THREE.Vector3(-0.5, 0, 0).applyMatrix4(vp);
const tilePx = ((tile.x - tile0.x) * 0.5) * 460;
console.log(`one tile is ${tilePx.toFixed(0)}px wide -> hero is ${((box.max.y - box.min.y) / 1).toFixed(2)} tiles tall`);
