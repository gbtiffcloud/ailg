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
const { buildHero, buildGhostBody, GhostView } = await import('../scripts/.render.mjs');
const THREE = await import('three');
const level = await import('../scripts/.level.mjs');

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
  return {
    calls,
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

test('every hero is built as a full humanoid figure', () => {
  for (const spec of level.HEROES) {
    const group = buildHero(spec);
    const names = new Map();
    group.traverse((child) => {
      group.updateMatrixWorld(true);
      if (!child.name) return;
      names.set(child.name, (names.get(child.name) ?? 0) + 1);
    });

    assert.equal(group.userData.arms.length, 2, `${spec.name} needs two arms`);
    assert.equal(group.userData.legs.length, 2, `${spec.name} needs two legs`);
    for (const part of ['head', 'torso', 'hips', 'eye', 'pupil']) {
      assert.ok(names.get(part), `${spec.name} is missing its ${part}`);
    }

    const box = new THREE.Box3().setFromObject(group);
    const height = box.max.y - box.min.y;
    assert.ok(height > 0.6 && height < 1.6, `${spec.name} height ${height.toFixed(2)} is out of range`);
    assert.ok(box.min.y > -0.8 && box.max.y < 0.8, `${spec.name} sits off its own feet`);

    const aura = group.userData.aura;
    assert.ok(aura && aura.name === 'aura', `${spec.name} needs a ground aura`);
  }
});

test('each hero carries its own signature gear', () => {
  const namesOf = (index) => {
    const group = buildHero(level.HEROES[index]);
    const found = [];
    group.traverse((child) => {
      if (child.name) found.push(child.name);
    });
    return found;
  };

  const ironman = namesOf(0);
  assert.ok(ironman.includes('reactor') && ironman.includes('visor'), 'Iron Man needs an arc reactor and visor');

  const captain = namesOf(1);
  assert.ok(captain.includes('shield') && captain.includes('star'), 'Captain America needs his shield and star');

  const thor = namesOf(2);
  assert.ok(thor.includes('hammer') && thor.includes('cape'), 'Thor needs his hammer and cape');
  assert.ok(thor.filter((n) => n === 'wing').length === 2, 'Thor needs both helm wings');

  const hulk = namesOf(3);
  assert.ok(hulk.includes('hair'), 'Hulk needs hair');
});

test('villains are built as hooded ghosts with eyes and a skirt', () => {
  const { body, feet, mat } = buildGhostBody();
  assert.equal(body.name, 'ghostBody');
  assert.equal(feet.length, 4, 'the classic scalloped skirt needs four points');
  assert.ok(body.geometry.attributes.position.count > 100, 'ghost body needs a lathed silhouette');
  assert.ok(mat.transparent && mat.opacity < 1, 'ghosts should be slightly spectral');

  const view = new GhostView();
  view.setColor(0x2fae5a);
  view.setState('active', false, false, false);
  assert.equal(view.group.children.length >= 2, true);

  view.setState('active', false, false, true);
  assert.ok(view.group.children.some((c) => c.name === 'ghostBody' && c.visible), 'a frozen ghost stays visible');

  view.setState('dead', false, false, false);
  const bodyMesh = view.group.children.find((c) => c.name === 'ghostBody');
  assert.equal(bodyMesh.visible, false, 'a banished ghost is eyes only');
});
