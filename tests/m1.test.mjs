import assert from 'node:assert/strict';
import { createChamberState } from '../src/levels/levels.js';
import { stepPhysics } from '../src/game/physics.js';
import { MAX_DT } from '../src/core/engine.js';
import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  computeChamberOrigin,
  tileToScreen,
  screenToTile,
} from '../src/render/iso.js';

function screenVecToLogical(sx, sy) {
  const sLen = Math.hypot(sx, sy);
  if (sLen === 0) return { x: 0, y: 0 };
  const nx = sx / sLen;
  const ny = sy / sLen;
  const lx = nx + ny;
  const ly = ny - nx;
  const lLen = Math.hypot(lx, ly);
  return { x: lx / lLen, y: ly / lLen };
}

// 1. Test 2:1 isometric projection & inverse conversion
{
  const origin = computeChamberOrigin(12, 10);
  const p = tileToScreen(4.5, 6.25, origin);
  const back = screenToTile(p.x, p.y, origin);
  assert.ok(Math.abs(back.x - 4.5) < 1e-6, 'tileToScreen/screenToTile X roundtrip');
  assert.ok(Math.abs(back.y - 6.25) < 1e-6, 'tileToScreen/screenToTile Y roundtrip');
  assert.equal(LOGICAL_WIDTH, 960);
  assert.equal(LOGICAL_HEIGHT, 600);
}

// 2. Test all 8 movement directions & diagonal normalization
{
  const dirs = [
    [0, -1], [1, -1], [1, 0], [1, 1],
    [0, 1], [-1, 1], [-1, 0], [-1, -1],
  ];
  const distances = [];
  for (const [sx, sy] of dirs) {
    const world = createChamberState(0);
    // Move to open center tile (5.5, 4.5)
    world.player.x = 5.5;
    world.player.y = 4.5;
    const startX = world.player.x;
    const startY = world.player.y;
    const move = screenVecToLogical(sx, sy);
    stepPhysics(world, move, 0.05);
    const dist = Math.hypot(world.player.x - startX, world.player.y - startY);
    distances.push(dist);
  }
  const expected = 4.2 * 0.05;
  for (let i = 0; i < distances.length; i++) {
    assert.ok(
      Math.abs(distances[i] - expected) < 1e-5,
      `Direction ${i} distance ${distances[i]} should equal ${expected}`
    );
  }
}

// 3. Test collision against all 4 chamber boundaries (North, South, West, East)
{
  const world = createChamberState(0);
  const h = world.player.halfSize;

  // North boundary (row 0 wall ends at y = 1)
  world.player.x = 2.5;
  world.player.y = 1.5;
  for (let i = 0; i < 30; i++) stepPhysics(world, { x: 0, y: -1 }, 0.05);
  assert.ok(world.player.y >= 1 + h - 1e-3, 'Player stopped at North boundary');

  // South boundary (row 9 wall starts at y = 9)
  world.player.x = 2.5;
  world.player.y = 8.5;
  for (let i = 0; i < 30; i++) stepPhysics(world, { x: 0, y: 1 }, 0.05);
  assert.ok(world.player.y <= 9 - h + 1e-3, 'Player stopped at South boundary');

  // West boundary (col 0 wall ends at x = 1)
  world.player.x = 1.5;
  world.player.y = 5.5;
  for (let i = 0; i < 30; i++) stepPhysics(world, { x: -1, y: 0 }, 0.05);
  assert.ok(world.player.x >= 1 + h - 1e-3, 'Player stopped at West boundary');

  // East boundary (col 11 wall starts at x = 11)
  world.player.x = 10.5;
  world.player.y = 5.5;
  for (let i = 0; i < 30; i++) stepPhysics(world, { x: 1, y: 0 }, 0.05);
  assert.ok(world.player.x <= 11 - h + 1e-3, 'Player stopped at East boundary');
}

// 4. Test smooth wall sliding (diagonal movement along North wall)
{
  const world = createChamberState(0);
  world.player.x = 2.5;
  world.player.y = 1.28;
  const startX = world.player.x;
  const move = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }; // +X, -Y into North wall
  for (let i = 0; i < 10; i++) stepPhysics(world, move, 0.05);
  assert.ok(world.player.x > startX + 0.5, 'Player slides along +X while pressing into North wall');
  assert.ok(world.player.y >= 1 + world.player.halfSize - 1e-3, 'Player remains outside North wall');
}

// 5. Test pushing blocks in all 4 valid cardinal directions
{
  const pushTests = [
    { name: 'East (+X)', px: 3.5, py: 4.5, dir: { x: 1, y: 0 }, expGx: 5, expGy: 4 },
    { name: 'West (-X)', px: 5.5, py: 4.5, dir: { x: -1, y: 0 }, expGx: 3, expGy: 4 },
    { name: 'South (+Y)', px: 4.5, py: 3.5, dir: { x: 0, y: 1 }, expGx: 4, expGy: 5 },
    { name: 'North (-Y)', px: 4.5, py: 5.5, dir: { x: 0, y: -1 }, expGx: 4, expGy: 3 },
  ];

  for (const t of pushTests) {
    const world = createChamberState(0);
    const b = world.pushBlocks[0];
    b.gx = 4;
    b.gy = 4;
    b.x = 4.5;
    b.y = 4.5;
    b.toX = 4.5;
    b.toY = 4.5;
    world.player.x = t.px;
    world.player.y = t.py;
    for (let i = 0; i < 6; i++) {
      stepPhysics(world, t.dir, 0.05);
    }
    assert.equal(b.gx, t.expGx, `Push ${t.name} gx`);
    assert.equal(b.gy, t.expGy, `Push ${t.name} gy`);
  }
}

// 6. Test blocks cannot pass through walls or boundaries
{
  const world = createChamberState(0);
  // Move block-0 adjacent to East boundary (gx = 10, gy = 5) and try pushing East into wall (11, 5)
  const block = world.pushBlocks[0];
  block.gx = 10;
  block.gy = 5;
  block.x = 10.5;
  block.y = 5.5;
  block.toX = 10.5;
  block.toY = 5.5;

  world.player.x = 9.5;
  world.player.y = 5.5;
  for (let i = 0; i < 20; i++) {
    stepPhysics(world, { x: 1, y: 0 }, 0.05);
  }
  assert.equal(block.gx, 10, 'Block must not pass through East boundary wall');
  assert.equal(block.gy, 5);
}

// 7. Verify MAX_DT constant
assert.equal(MAX_DT, 0.1, 'dt cap must be 0.1s');

console.log('ALL MILESTONE 1 LOGIC TESTS PASSED');
