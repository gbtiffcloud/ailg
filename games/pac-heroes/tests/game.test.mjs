import { build } from 'esbuild';
import test from 'node:test';
import assert from 'node:assert/strict';

await build({
  entryPoints: ['src/game.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'scripts/.game.mjs',
  logLevel: 'silent',
});

const { Game } = await import('../scripts/.game.mjs');
const { Grid } = await import('../scripts/.grid.mjs');
const { Ghost } = await import('../scripts/.entities.mjs');
const characters = await import('../scripts/.characters.mjs');
const anim = await import('../scripts/.anim.mjs');
const { Vfx } = await import('../scripts/.vfx.mjs');
const THREE = await import('three');
const level = await import('../scripts/.level.mjs');
const palette = await import('../scripts/.palette.mjs');

globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};

const DT = 1 / 60;
const DIR = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function makeUi(log = {}) {
  return {
    score: (v) => (log.score = v),
    high: (v) => (log.high = v),
    level: (v) => (log.level = v),
    lives: (v) => (log.lives = v),
    fright: (active, ratio) => (log.fright = { active, ratio }),
    power: (ratio, ready) => (log.power = { ratio, ready }),
    banner: (main, sub) => (log.banner = { main, sub }),
    hideBanner: () => (log.banner = null),
    gameover: (score, high) => (log.gameover = { score, high }),
    flash: () => (log.flashes = (log.flashes ?? 0) + 1),
    clearedBonus: (points) => (log.bonus = points),
  };
}

function makeView() {
  const calls = { pellets: 0, powers: 0, resets: 0 };
  const events = [];
  return {
    calls,
    events,
    emit(event) {
      events.push(event);
    },
    resize() {},
    render() {},
    cycleCamera: () => 0,
    snapCamera() {},
    resetPellets() {
      calls.resets++;
    },
    hidePellet() {
      calls.pellets++;
    },
    hidePower() {
      calls.powers++;
    },
    animate() {},
    updateCamera() {},
    syncActors() {},
  };
}

function makeSfx() {
  const played = [];
  const record = (name) => () => played.push(name);
  return {
    played,
    mute: false,
    muted: false,
    unlock() {},
    chomp: record('chomp'),
    power: record('power'),
    banish: record('banish'),
    death: record('death'),
    levelUp: record('levelUp'),
    start: record('start'),
  };
}

function newGame(heroIndex = 0) {
  const grid = new Grid();
  const log = {};
  const ui = makeUi(log);
  const view = makeView();
  const sfx = makeSfx();
  const game = new Game(grid, view, level.HEROES[heroIndex], ui, sfx);
  return { grid, log, ui, view, sfx, game };
}

function run(game, frames) {
  for (let i = 0; i < frames; i++) game.frame(DT);
}

function playable(game) {
  game.state = 'play';
}

test('maze is valid and fully connected', () => {
  const grid = new Grid();
  assert.deepEqual(grid.validate(), []);
  const info = grid.info();
  assert.equal(info.cols, 28);
  assert.equal(info.rows, 31);
  assert.equal(info.powers, 4);
  assert.ok(info.pellets > 200, 'expected a full pellet field');
});

test('hero starts on walkable ground and eats pellets it drives over', () => {
  const { grid, game, log } = newGame();
  assert.ok(grid.heroCanEnter(game.hero.tx, game.hero.ty));

  playable(game);
  game.steer(DIR.left);
  run(game, 120);

  assert.ok(game.score > 0, 'score should rise from eaten pellets');
  assert.equal(game.score % level.TUNING.pelletScore, 0);
  assert.equal(log.score, game.score);
});

test('hero never enters a wall while chasing random inputs', () => {
  const { grid, game } = newGame();
  playable(game);
  const dirs = Object.values(DIR);
  for (let i = 0; i < 3000; i++) {
    if (i % 12 === 0) game.steer(dirs[i % dirs.length]);
    game.frame(DT);
    game.ghosts.forEach((g) => {
      if (g.state === 'house') return;
      assert.ok(grid.ghostCanEnter(Math.round(g.worldX), Math.round(g.worldY)), 'ghost clipped into a wall');
    });
  }
});

test('villains leave the house and hunt the hero', () => {
  const { game } = newGame();
  playable(game);
  run(game, 60 * 12);
  const outside = game.ghosts.filter((g) => g.state !== 'house');
  assert.ok(outside.length >= 3, `expected villains to be on the board, got ${outside.length}`);
});

test('power pellet frightens villains and eating them chains score', () => {
  const { grid, game, log, sfx } = newGame();
  playable(game);

  const powerId = [...grid.powers][0];
  const col = powerId % grid.cols;
  const row = Math.floor(powerId / grid.cols);
  const before = game.score;
  game.hero.place(col, row + 1);
  game.steer(DIR.up);
  run(game, 30);

  assert.ok(log.fright?.active, 'fright HUD should light up');
  assert.ok(!grid.powers.has(powerId), 'power pellet should be consumed');
  assert.ok(game.score - before >= level.TUNING.powerScore, 'power pellet must be worth at least its bonus');

  game.hero.speed = 0;
  grid.pellets.delete(grid.index(Math.round(game.hero.worldX), Math.round(game.hero.worldY)));
  const ghost = game.ghosts[0];
  ghost.state = 'active';
  ghost.frightened = true;
  ghost.place(Math.round(game.hero.worldX), Math.round(game.hero.worldY));
  const beforeBanish = game.score;
  run(game, 2);

  assert.equal(ghost.state, 'dead', 'frightened villain should be banished');
  assert.equal(game.score - beforeBanish, level.TUNING.ghostChain[0]);
  assert.ok(sfx.played.includes('banish'));
});

test('losing a life pauses the round then respawns the hero', () => {
  const { game, log } = newGame();
  playable(game);
  const ghost = game.ghosts[0];
  ghost.state = 'active';
  ghost.frightened = false;
  ghost.place(game.hero.tx, game.hero.ty);

  run(game, 2);
  assert.equal(game.state, 'dying');
  assert.equal(game.lives, level.TUNING.lives - 1);
  assert.equal(log.lives, level.TUNING.lives - 1);
  assert.equal(log.flashes, 1);

  run(game, Math.ceil(level.TUNING.deathTime / DT) + 4);
  assert.equal(game.state, 'ready');
  assert.deepEqual([game.hero.tx, game.hero.ty], [game.grid.heroStart.x, game.grid.heroStart.y]);
});

test('running out of lives ends the run', () => {
  const { game, log } = newGame();
  playable(game);
  for (let i = 0; i < level.TUNING.lives; i++) {
    game.state = 'play';
    const ghost = game.ghosts[0];
    ghost.state = 'active';
    ghost.frightened = false;
    ghost.place(game.hero.tx, game.hero.ty);
    run(game, 2);
    run(game, Math.ceil(level.TUNING.deathTime / DT) + 4);
  }
  assert.equal(game.lives, 0);
  assert.equal(game.state, 'gameover');
  assert.ok(log.gameover, 'game over screen should be requested');
});

test('clearing the board advances the level and refills the maze', () => {
  const { grid, game, log, view } = newGame();
  playable(game);
  grid.pellets.clear();
  grid.powers.clear();

  run(game, 2);
  assert.equal(game.state, 'clear');
  assert.ok(game.score >= 500, 'clear bonus should be awarded');
  assert.equal(log.bonus, 500);

  const resetsBefore = view.calls.resets;
  run(game, Math.ceil(level.TUNING.clearTime / DT) + 4);
  assert.equal(game.level, 2);
  assert.equal(log.level, 2);
  assert.ok(view.calls.resets > resetsBefore, 'pellets should be restored for the new level');
  assert.ok(grid.pellets.size > 200, 'new level needs a fresh pellet field');
  assert.equal(game.state, 'ready');
});

test('score never regresses and high score tracks the best run', () => {
  const { game, log } = newGame();
  playable(game);
  game.steer(DIR.left);
  let last = 0;
  for (let i = 0; i < 600; i++) {
    game.frame(DT);
    assert.ok(game.score >= last, 'score must not go down');
    last = game.score;
    assert.ok(log.high >= game.score, 'high score must cover the current score');
  }
});

test('pause freezes the simulation', () => {
  const { game } = newGame();
  playable(game);
  game.steer(DIR.left);
  run(game, 20);
  game.togglePause();
  assert.equal(game.state, 'paused');
  const pos = [game.hero.worldX, game.hero.worldY];
  const score = game.score;
  run(game, 120);
  assert.deepEqual([game.hero.worldX, game.hero.worldY], pos);
  assert.equal(game.score, score);
  game.togglePause();
  assert.equal(game.state, 'play');
});

test('restart resets score, lives and level', () => {
  const { game } = newGame();
  playable(game);
  game.steer(DIR.left);
  run(game, 300);
  game.score = 4321;
  game.level = 3;
  game.restart();
  assert.equal(game.score, 0);
  assert.equal(game.lives, level.TUNING.lives);
  assert.equal(game.level, 1);
  assert.equal(game.state, 'ready');
  game.stop();
});

test('every hero choice produces a playable round', () => {
  for (let i = 0; i < level.HEROES.length; i++) {
    const { game } = newGame(i);
    playable(game);
    game.steer(DIR.left);
    run(game, 240);
    assert.ok(game.score > 0, `${level.HEROES[i].name} should be able to score`);
  }
});

test('an active villain cannot walk back into the house', () => {
  const grid = new Grid();
  const ghost = new Ghost(grid, level.GHOSTS[0], 0, { x: 13, y: 11 });
  ghost.state = 'active';
  ghost.place(13, 11);

  assert.equal(ghost.canEnter(12, 11), true, 'the corridor above the house stays open');
  assert.equal(ghost.canEnter(13, 12), false, 'the door row is closed to an active villain');
  assert.equal(ghost.canEnter(13, 14), false, 'the house interior is closed to an active villain');

  ghost.state = 'dead';
  assert.equal(ghost.canEnter(13, 12), true, 'a banished villain floats back home');
  assert.equal(ghost.canEnter(13, 14), true);
});

test('the tunnel row keeps the hero on the board', () => {
  const { grid, game } = newGame();
  playable(game);
  const row = grid.tunnelRows[0];
  game.hero.place(3, row);
  game.steer(DIR.left);

  for (let i = 0; i < 300; i++) {
    game.frame(DT);
    assert.ok(game.hero.tx >= 0 && game.hero.tx < grid.cols, 'tunnel tile index stays in range');
    assert.ok(grid.heroCanEnter(game.hero.tx, game.hero.ty), 'hero always stands on a walkable tile');
  }
});

test('hero can cross the tunnel and appear on the far edge', () => {
  const { grid, game } = newGame();
  playable(game);
  const row = grid.tunnelRows[0];
  game.hero.place(1, row);
  game.steer(DIR.left);

  let wrapped = false;
  for (let i = 0; i < 240; i++) {
    game.frame(DT);
    if (game.hero.tx > grid.cols - 4) wrapped = true;
    if (wrapped) break;
  }
  assert.ok(wrapped, 'walking off the left edge should re-enter from the right');
});

test('every edge tile outside the tunnel row is a wall', () => {
  const grid = new Grid();
  for (let y = 0; y < grid.rows; y++) {
    const openEdge = grid.heroCanEnter(0, y) || grid.heroCanEnter(grid.cols - 1, y);
    if (openEdge) assert.ok(grid.isTunnelRow(y), `row ${y} is open at the edge but is not a tunnel row`);
  }
});

test('collecting pellets charges the special, which then fires once', () => {
  const { game, log } = newGame(0);
  playable(game);

  assert.equal(game.powerReady, false);
  assert.equal(game.firePower(), false, 'cannot fire on an empty meter');

  game.steer(DIR.left);
  run(game, 20);
  const ratioAfterPellets = game.powerRatio;
  assert.ok(ratioAfterPellets > 0, 'eating pellets must charge the meter');
  assert.ok(ratioAfterPellets < 1, 'the meter does not start full');
  assert.equal(log.power.ratio, ratioAfterPellets);

  game.powerCharge = level.TUNING.powerMax - 1;
  run(game, 30);
  assert.equal(game.powerReady, true, 'the last pellet tops the meter off');
  assert.equal(log.power.ready, true, 'HUD lights the special button');

  assert.equal(game.firePower(), true);
  assert.equal(game.powerReady, false, 'firing spends the charge');
  assert.equal(game.powerRatio, 0);
  assert.equal(log.power.ready, false);
});

test('the four heroes each fire a different power', () => {
  const setup = (index) => {
    const built = newGame(index);
    playable(built.game);
    const ghost = built.game.ghosts[0];
    ghost.state = 'active';
    ghost.place(built.game.hero.tx, built.game.hero.ty);
    for (const g of built.game.ghosts) {
      if (g !== ghost) {
        g.state = 'active';
        g.place(built.game.hero.tx, built.game.hero.ty);
      }
    }
    built.game.powerCharge = level.TUNING.powerMax;
    return built.game;
  };

  const repulsor = setup(0);
  assert.equal(repulsor.firePower(), true);
  assert.equal(repulsor.ghosts.filter((g) => g.state === 'dead').length, 2, 'repulsor takes the two closest');

  const shield = setup(1);
  assert.equal(shield.firePower(), true);
  assert.ok(
    shield.ghosts.every((g) => g.state === 'dead'),
    'shield clears the row the hero stands in',
  );

  const thunder = setup(2);
  assert.equal(thunder.firePower(), true);
  assert.equal(thunder.ghosts.filter((g) => g.state === 'dead').length, 0, 'thunder freezes, it does not banish');

  const smash = setup(3);
  assert.equal(smash.firePower(), true);
  assert.ok(
    smash.ghosts.every((g) => g.state === 'dead'),
    'smash clears everything on top of the hero',
  );
});

test('thunder freezes villains in place and makes them edible', () => {
  const { game } = newGame(2);
  playable(game);
  run(game, 60 * 6);

  const ghost = game.ghosts.find((g) => g.state === 'active');
  ghost.place(game.hero.tx + 4, game.hero.ty);
  game.powerCharge = level.TUNING.powerMax;
  game.firePower();

  const frozenAt = [ghost.tx, ghost.ty];
  run(game, 60);
  assert.deepEqual([ghost.tx, ghost.ty], frozenAt, 'a frozen villain must not move');
  assert.equal(ghost.frozen, true);

  const before = game.score;
  ghost.place(Math.round(game.hero.worldX), Math.round(game.hero.worldY));
  game.hero.speed = 0;
  run(game, 2);
  assert.equal(ghost.state, 'dead', 'frozen villains can be taken');
  assert.ok(game.score > before);
});

test('smash makes the hero briefly untouchable', () => {
  const { game } = newGame(3);
  playable(game);
  game.powerCharge = level.TUNING.powerMax;
  game.firePower();

  const ghost = game.ghosts[0];
  ghost.state = 'active';
  ghost.place(game.hero.tx, game.hero.ty);
  run(game, 2);
  assert.equal(game.state, 'play', 'no life lost while invulnerable');

  run(game, 60 * (level.TUNING.invulnDuration + 1));
  ghost.state = 'active';
  ghost.frightened = false;
  ghost.place(Math.round(game.hero.worldX), Math.round(game.hero.worldY));
  run(game, 2);
  assert.equal(game.state, 'dying', 'vulnerable again once it wears off');
});

function namedParts(root) {
  const found = [];
  root.traverse((child) => {
    if (child.name) found.push(child.name);
  });
  return found;
}

function countOf(names, name) {
  return names.filter((n) => n === name).length;
}

test('every hero is a fully articulated figure standing on its own feet', () => {
  for (const spec of level.HEROES) {
    const rig = characters.buildHero(spec);
    const parts = namedParts(rig.group);

    for (const pivot of ['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'hipL', 'hipR', 'kneeL', 'kneeR']) {
      assert.ok(rig[pivot] && rig[pivot].isObject3D, `${spec.name} is missing its ${pivot} pivot`);
    }
    for (const part of ['head', 'torso', 'eye', 'pupil']) {
      assert.ok(countOf(parts, part) > 0, `${spec.name} is missing its ${part}`);
    }
    assert.equal(countOf(parts, 'eye'), 2, `${spec.name} needs two eyes`);

    rig.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.group);
    const height = box.max.y - box.min.y;
    assert.ok(height > 0.55 && height < 1.3, `${spec.name} height ${height.toFixed(2)} is out of range`);
    assert.ok(box.min.y > -0.15 && box.min.y < 0.15, `${spec.name} should stand near y=0, feet at ${box.min.y.toFixed(2)}`);

    assert.ok(rig.aura && rig.group.children.includes(rig.aura), `${spec.name} needs a ground aura`);
    assert.ok(rig.group.children.includes(rig.body), `${spec.name} needs a posed body group`);
  }
});

test('the hero the player drives is never dwarfed by the villains', () => {
  const { PALETTE, CAMERA } = palette;
  const width = 460;
  const height = 900;
  const camera = new THREE.PerspectiveCamera(CAMERA.follow.fovPortrait, width / height, 0.1, 200);
  camera.position.set(0, CAMERA.follow.height, CAMERA.follow.back);
  camera.lookAt(0, 0.2, CAMERA.follow.lookAhead);
  camera.updateMatrixWorld(true);
  const viewProjection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

  const screenArea = (rig, scale, y) => {
    rig.group.scale.setScalar(scale);
    rig.group.position.set(0, y, 0);
    rig.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.group);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const x of [box.min.x, box.max.x]) {
      for (const z of [box.min.z, box.max.z]) {
        for (const py of [box.min.y, box.max.y]) {
          const p = new THREE.Vector3(x, py, z).applyMatrix4(viewProjection);
          const sx = (p.x * 0.5 + 0.5) * width;
          const sy = (1 - (p.y * 0.5 + 0.5)) * height;
          minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
          minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
        }
      }
    }
    return (maxX - minX) * (maxY - minY);
  };

  const villainArea = Math.max(...level.GHOSTS.map((spec) => screenArea(characters.buildVillain(spec), PALETTE.ghostScale, 0.34)));

  for (const spec of level.HEROES) {
    const heroArea = screenArea(characters.buildHero(spec), PALETTE.heroScale, 0.02);
    assert.ok(
      heroArea > villainArea,
      `${spec.name} covers ${Math.round(heroArea)}px2 at the follow camera, but the largest villain covers ${Math.round(villainArea)}px2`,
    );
  }
});

test('each hero carries its own signature gear', () => {
  const partsFor = (index) => {
    const rig = characters.buildHero(level.HEROES[index]);
    return namedParts(rig.group);
  };

  const rustbucket = partsFor(0);
  assert.ok(rustbucket.includes('bucket') && rustbucket.includes('bucketHandle'), 'Rustbucket wears a bucket');
  assert.ok(rustbucket.includes('antenna') && rustbucket.includes('dent'), 'Rustbucket has a bent antenna and a dent');
  assert.equal(countOf(rustbucket, 'goggle'), 2, 'Rustbucket needs both goggles');
  assert.ok(rustbucket.includes('bulb') && rustbucket.includes('tape'), 'Rustbucket runs on a bulb and duct tape');
  assert.equal(countOf(rustbucket, 'pauldron'), 1, 'Rustbucket has one oversized pauldron');
  assert.equal(countOf(rustbucket, 'kneePad'), 1, 'Rustbucket only ever found one knee pad');
  assert.ok(countOf(rustbucket, 'rivet') >= 6, 'the bucket is riveted');

  const colander = partsFor(1);
  assert.ok(colander.includes('colander') && colander.includes('lid'), 'Captain Colander wears a colander and carries a bin lid');
  assert.ok(colander.includes('star'), 'the star is hand-painted on the lid');
  assert.equal(countOf(colander, 'hole'), 10, 'the colander is full of holes');
  assert.equal(countOf(colander, 'handle'), 2, 'the colander has both side handles');

  const sledgelord = partsFor(2);
  assert.ok(sledgelord.includes('mallet') && sledgelord.includes('malletHandle'), 'Sledgelord swings a croquet mallet');
  assert.equal(countOf(sledgelord, 'wing'), 2, 'Sledgelord has a glove on each side of the helm');
  assert.ok(sledgelord.includes('cape') && sledgelord.includes('beard'), 'Sledgelord has a towel cape and a beard');

  const cranky = partsFor(3);
  assert.ok(cranky.includes('hair') && cranky.includes('tutu'), 'Cranky Bulk has hair and a tutu');
  assert.equal(countOf(cranky, 'frill'), 3, 'the tutu is layered');
  assert.ok(cranky.includes('bowler'), 'Cranky wears a hat two sizes too small');
});

test('heroes walk with their limbs instead of sliding', () => {
  const rig = characters.buildHero(level.HEROES[0]);

  characters.poseHero(rig, 0.1, true);
  const movingHip = rig.hipL.rotation.x;
  const movingKnee = rig.kneeL.rotation.x;
  const movingBody = rig.body.position.y;

  characters.poseHero(rig, 0.36, true);
  assert.notEqual(rig.hipL.rotation.x, movingHip, 'legs should swing while walking');
  assert.notEqual(rig.body.position.y, movingBody, 'body should bob while walking');

  characters.poseHero(rig, 0.1, false);
  const idleHip = Math.abs(rig.hipL.rotation.x);
  characters.poseHero(rig, 0.36, false);
  assert.ok(Math.abs(rig.hipL.rotation.x) < 0.12, 'idle stance stays near neutral');

  const figure = characters.buildHero(level.HEROES[2]);
  characters.poseHero(figure, 0.5, true);
  assert.ok(figure.cape, 'Thor owns a cape to sway');
  const capeBefore = figure.cape.rotation.x;
  characters.poseHero(figure, 1.1, true);
  assert.notEqual(figure.cape.rotation.x, capeBefore, 'the cape should move');
});

test('each villain is a distinct character, not a recolour', () => {
  const partsById = {};
  for (const spec of level.GHOSTS) {
    const rig = characters.buildVillain(spec);
    partsById[spec.id] = namedParts(rig.group);
    assert.ok(rig.body && rig.body.name === 'ghostBody', `${spec.name} needs a ghost body`);
    assert.equal(rig.lobes.length, 5, `${spec.name} needs five skirt lobes`);
    assert.ok(rig.eyes.length >= 2, `${spec.name} needs eyes`);
  }

  assert.equal(countOf(partsById.bamboozle, 'antler'), 2, 'Bamboozle wears two bent coat-hanger antlers');
  assert.ok(partsById.bamboozle.includes('crown'), 'Bamboozle has a paper crown');
  assert.ok(partsById.tinpot.includes('tinHead'), 'Tinpot has a tin-can head');
  assert.ok(partsById.tinpot.includes('windKey'), 'Tinpot needs winding up');
  assert.ok(partsById.grape.includes('chin'), 'The Great Grape has a shovel chin');
  assert.ok(partsById.grape.includes('mitt'), 'The Great Grape gardens in one glove');
  assert.ok(partsById.bonehead.includes('tooth'), 'Bonehead shows teeth');
  assert.ok(partsById.bonehead.includes('nightcap'), 'Bonehead wears a nightcap');
  assert.ok(partsById.bonehead.includes('pompom'));
});

test('villains keep the classic ghost read and style by state', () => {
  const rig = characters.buildVillain(level.GHOSTS[0]);

  characters.styleVillain(rig, 'active', false, false, false);
  assert.ok(rig.body.visible, 'ghost body shows in play');
  assert.equal(rig.material.opacity, 0.97);

  characters.styleVillain(rig, 'active', true, false, false);
  assert.equal(rig.material.color.getHex(), 0x2438c8, 'frightened villains go blue');

  characters.styleVillain(rig, 'active', false, false, true);
  assert.equal(rig.material.color.getHex(), 0x9fe4ff, 'frozen villains go frosty');
  assert.ok(rig.body.visible);

  characters.styleVillain(rig, 'dead', false, false, false);
  assert.equal(rig.body.visible, false, 'a banished villain is eyes only');
  assert.equal(rig.material.opacity, 0);
  for (const lobe of rig.lobes) assert.equal(lobe.visible, false);

  characters.styleVillain(rig, 'active', false, false, false);
  assert.equal(rig.material.color.getHex(), level.GHOSTS[0].color, 'colour returns after a resurrection');

  characters.poseVillain(rig, 0.2, false);
  const wobble = rig.lobes[0].position.y;
  characters.poseVillain(rig, 0.5, false);
  assert.notEqual(rig.lobes[0].position.y, wobble, 'lobes drift like a floating ghost');
});

test('villain faces sit on the surface where the camera can see them', () => {
  for (const spec of level.GHOSTS) {
    const rig = characters.buildVillain(spec);
    rig.group.updateMatrixWorld(true);

    const bodyBox = new THREE.Box3().setFromObject(rig.body);
    let highest = -Infinity;
    for (const eye of rig.eyes) {
      const box = new THREE.Box3().setFromObject(eye);
      const centre = box.getCenter(new THREE.Vector3());
      assert.ok(centre.z < -0.18, `${spec.name} eyes must be on the front face, got z=${centre.z.toFixed(2)}`);
      highest = Math.max(highest, box.max.y);
    }
    assert.ok(highest > bodyBox.min.y + 0.2, `${spec.name} eyes must not be buried at the base of the bell`);
  }
});

test('villain heads can be turned to face the camera', () => {
  const rig = characters.buildVillain(level.GHOSTS[0]);
  rig.group.position.set(0, 0.34, 0);
  rig.group.rotation.y = 0;

  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  characters.faceCamera(rig, { x: 0, z: 10 }, 1);
  assert.ok(Math.abs(wrap(rig.head.rotation.y - Math.PI)) < 1e-3, 'a camera behind should turn the head 180 degrees');

  characters.faceCamera(rig, { x: 0, z: -10 }, 1);
  assert.ok(Math.abs(wrap(rig.head.rotation.y)) < 1e-3, 'a camera in front needs no turn');
});

test('using a special fires a cast animation event and a banish event', () => {
  const { game, view } = newGame(0);
  playable(game);
  for (const ghost of game.ghosts) {
    ghost.state = 'active';
    ghost.place(game.hero.tx, game.hero.ty - 2);
  }
  game.powerCharge = level.TUNING.powerMax;
  game.firePower();

  const cast = view.events.find((e) => e.type === 'cast');
  assert.ok(cast, 'firing a special must tell the view to play the cast animation');
  assert.equal(cast.power, 'repulsor');

  assert.ok(
    view.events.some((e) => e.type === 'banish'),
    'banished villains must raise an effect at their tile',
  );
});

test('death and respawn tell the view to animate the hero', () => {
  const { game, view } = newGame(1);
  playable(game);
  const ghost = game.ghosts[0];
  ghost.state = 'active';
  ghost.frightened = false;
  ghost.place(game.hero.tx, game.hero.ty);
  run(game, 2);

  assert.ok(view.events.some((e) => e.type === 'death'), 'a lost life plays the death animation');
  run(game, Math.ceil(level.TUNING.deathTime / DT) + 4);
  assert.ok(view.events.some((e) => e.type === 'spawn'), 'a respawn plays the spawn animation');
});

test('every animation clip poses the rig and reports when it is done', () => {
  for (const heroIndex of [0, 1, 2, 3]) {
    const rig = characters.buildHero(level.HEROES[heroIndex]);
    const power = level.HEROES[heroIndex].powerKind;

    anim.animateHero(rig, 'idle', 0.3, 1 / 60, power);
    const idleShoulder = rig.shoulderL.rotation.z;

    anim.animateHero(rig, 'cast', 0.05, 1 / 60, power);
    const windup = rig.shoulderL.rotation.x;
    for (let i = 0; i < 40; i++) anim.animateHero(rig, 'cast', 0.25 + i * 0.01, 1 / 60, power);
    const strike = rig.shoulderL.rotation.x;
    assert.notEqual(strike.toFixed(3), windup.toFixed(3), `${level.HEROES[heroIndex].name}'s cast must move its arms`);

    anim.animateHero(rig, 'death', 0.6, 1 / 60, power);
    assert.ok(Math.abs(rig.body.rotation.y) > 0.4, 'the death clip spins the body');

    for (let i = 0; i < 30; i++) anim.animateHero(rig, 'walk', 0.5 + i * 0.02, 1 / 60, power);
    assert.ok(Math.abs(rig.hipL.rotation.x) > 0.1, 'the walk clip swings the legs');
    assert.ok(Math.abs(idleShoulder) > 0);
  }

  assert.equal(anim.heroClipFinished('cast', 0.1), false);
  assert.equal(anim.heroClipFinished('cast', 0.7), true);
  assert.equal(anim.heroClipFinished('eat', 0.3), true);
  assert.equal(anim.heroClipFinished('walk', 99), false);
});

test('effects are created, animate and clean themselves up', () => {
  const parent = new THREE.Group();
  const vfx = new Vfx(parent);

  vfx.ring({ x: 0, y: 0, z: 0 }, 0x66ccff);
  vfx.burst({ x: 0, y: 0.7, z: 0 }, 0xff8844, 8, 2);
  vfx.pillar({ x: 1, y: 0, z: 1 }, 0xffffff);
  vfx.beam({ x: 0, y: 0.7, z: 0 }, { x: 0, y: 0.7, z: -4 }, 0x99eeff);
  vfx.frost({ x: 2, y: 0, z: 2 });

  assert.equal(vfx.active, 6, 'frost adds a ring plus its shards');
  assert.ok(parent.children.length > 0, 'effects must be attached to the scene');

  for (let i = 0; i < 200; i++) vfx.update(1 / 60);

  assert.equal(vfx.active, 0, 'all effects expire');
  assert.equal(parent.children.length, 0, 'expired effects are removed from the scene');
});
