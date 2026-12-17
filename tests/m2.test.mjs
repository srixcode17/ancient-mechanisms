import assert from 'node:assert/strict';
import { createChamberState } from '../src/levels/levels.js';
import { stepPhysics } from '../src/game/physics.js';
import { triggerInteraction, updateMechanisms } from '../src/game/mechanisms.js';
import {
  MAX_REFLECTIONS,
  angleToVector,
  reflectDirection,
  castSolarBeams,
} from '../src/game/raycaster.js';

function movePlayerTo(world, tx, ty) {
  world.player.x = tx + 0.5;
  world.player.y = ty + 0.5;
  updateMechanisms(world);
}

// 1. Lever interaction & emitter shutter
{
  const world = createChamberState(0);
  assert.equal(world.emitters[0].shuttered, true, 'Emitter starts shuttered');
  assert.equal(world.beams.length, 0, 'No beams when shuttered');

  // Stand next to lever at (2,3) and interact
  movePlayerTo(world, 2, 4);
  const res = triggerInteraction(world);
  assert.equal(res?.type, 'lever');
  assert.equal(world.levers[0].active, true);
  assert.equal(world.emitters[0].shuttered, false, 'Lever opens emitter shutter');
  assert.equal(world.beams.length, 1, 'Beam fires East and stops at closed barrier (5,5)');
  assert.equal(world.beams[0].x2, 5, 'Beam blocked at west face of barrier (5,5)');
}

// 2. Pressure plate activation by player & linked barrier opening/closing
{
  const world = createChamberState(0);
  assert.equal(world.plates[0].active, false);
  assert.equal(world.barriers[0].open, false);

  movePlayerTo(world, 2, 7);
  assert.equal(world.plates[0].active, true, 'Player activates plate at (2,7)');
  assert.equal(world.barriers[0].open, true, 'Linked barrier at (5,5) opens');

  movePlayerTo(world, 2, 6);
  assert.equal(world.plates[0].active, false, 'Plate deactivates when player leaves');
  assert.equal(world.barriers[0].open, false, 'Linked barrier closes again');
}

// 3. Pressure plate activation by push-block (single-tile + sustained multi-tile push)
{
  const world = createChamberState(0);
  // Single-tile push: push block at (4,7) West -> (3,7)
  world.player.x = 5.5;
  world.player.y = 7.5;
  for (let i = 0; i < 6; i++) {
    stepPhysics(world, { x: -1, y: 0 }, 0.05);
    updateMechanisms(world);
  }
  assert.equal(world.pushBlocks[0].gx, 3, 'Single-tile push moves block from (4,7) to (3,7)');
  assert.equal(world.plates[0].active, false);

  // Sustained push: continue pushing West from (3,7) onto plate (2,7)
  for (let i = 0; i < 8; i++) {
    stepPhysics(world, { x: -1, y: 0 }, 0.05);
    updateMechanisms(world);
  }
  assert.equal(world.pushBlocks[0].gx, 2, 'Sustained push moves block onto plate (2,7)');
  assert.equal(world.plates[0].active, true, 'Push-block activates plate (2,7)');
  assert.equal(world.barriers[0].open, true, 'Linked barrier opens');
}

// 4. All 8 mirror orientations & 45° clockwise rotation
{
  const world = createChamberState(0);
  const m1 = world.mirrors[0]; // starts at 315°
  assert.equal(m1.angle, 315);
  movePlayerTo(world, 9, 6);

  const expectedAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  for (const exp of expectedAngles) {
    const res = triggerInteraction(world);
    assert.equal(res?.type, 'mirror');
    assert.equal(m1.angle, exp, `Mirror rotated 45° CW to ${exp}°`);
  }
}

// 5. Actual beam reflection mathematics (verified paths + back-face absorption)
{
  const east = angleToVector(0);
  const north = angleToVector(270);
  const west = angleToVector(180);

  const r1 = reflectDirection(east, 225);
  assert.ok(Math.abs(r1.x - north.x) < 1e-6 && Math.abs(r1.y - north.y) < 1e-6, 'East -> North at 225°');

  const r2 = reflectDirection(north, 135);
  assert.ok(Math.abs(r2.x - west.x) < 1e-6 && Math.abs(r2.y - west.y) < 1e-6, 'North -> West at 135°');

  // Back-face of mirror (45° normal faces SE, so East ray hits back)
  assert.equal(reflectDirection(east, 45), null, 'Back of mirror absorbs ray');
}

// 6. Maximum 8 reflections limit
{
  const world = createChamberState(0);
  world.barriers = [];
  world.pushBlocks = [];
  world.receptors = [];
  world.levers = [];
  world.emitters[0].shuttered = false;
  world.mirrors = [
    { id: 'm1', gx: 7, gy: 5, angle: 225 }, // E -> N
    { id: 'm2', gx: 7, gy: 2, angle: 135 }, // N -> W
    { id: 'm3', gx: 3, gy: 2, angle: 45 },  // W -> S
    { id: 'm4', gx: 3, gy: 4, angle: 315 }, // S -> E
    { id: 'm5', gx: 6, gy: 4, angle: 225 }, // E -> N
    { id: 'm6', gx: 6, gy: 1, angle: 135 }, // N -> W
    { id: 'm7', gx: 2, gy: 1, angle: 45 },  // W -> S
    { id: 'm8', gx: 2, gy: 3, angle: 315 }, // S -> E
    { id: 'm9', gx: 5, gy: 3, angle: 225 }, // E -> N (9th mirror: should NOT reflect beyond 8)
  ];
  castSolarBeams(world);
  // First segment: (1,5)->(7,5) (bounce 0, 1st reflection at 7,5), then 8 reflections => 9 total segments
  assert.equal(MAX_REFLECTIONS, 8);
  assert.equal(world.beams.length, 9, 'Max 8 reflections produces exactly 9 beam segments');
}

// 7. Beam-blocking rules: walls, closed barriers, push-blocks block; player & sarcophagi do NOT block
{
  const world = createChamberState(0);
  world.levers[0].active = true;
  world.barriers[0].open = true;
  world.emitters[0].shuttered = false;

  // Player standing directly in beam path at (4,5) does NOT block
  world.player.x = 4.5;
  world.player.y = 5.5;
  // Hypothetical moving sarcophagus in beam path at (6,5) does NOT block
  world.sarcophagi = [{ gx: 6, gy: 5, x: 6.5, y: 5.5 }];
  castSolarBeams(world);
  assert.equal(world.beams[0].x2, 9.5, 'Player and sarcophagi do not block beam');

  // Push-block placed in beam path at (7,5) DOES block
  world.pushBlocks[0].gx = 7;
  world.pushBlocks[0].gy = 5;
  castSolarBeams(world);
  assert.equal(world.beams[0].x2, 7, 'Push-block blocks beam at (7,5)');

  // Closed barrier at (5,5) DOES block
  world.barriers[0].open = false;
  castSolarBeams(world);
  assert.equal(world.beams[0].x2, 5, 'Closed barrier blocks beam at (5,5)');
}

// 8. Complete Level 1 verified solution end-to-end
{
  const world = createChamberState(0);
  assert.equal(world.gate.open, false, 'Gate starts sealed');

  // Step 1: Pull lever at (2,3)
  movePlayerTo(world, 2, 4);
  triggerInteraction(world);
  assert.equal(world.emitters[0].shuttered, false);

  // Step 2: Push block from (4,7) West onto plate at (2,7)
  world.player.x = 5.5;
  world.player.y = 7.5;
  for (let i = 0; i < 14; i++) {
    stepPhysics(world, { x: -1, y: 0 }, 0.05);
    updateMechanisms(world);
  }
  assert.equal(world.pushBlocks[0].gx, 2);
  assert.equal(world.barriers[0].open, true);

  // Step 3: Set Mirror 1 (9,5) from 315° to 225° (6 clockwise 45° steps: 0,45,90,135,180,225)
  movePlayerTo(world, 9, 6);
  for (let i = 0; i < 6; i++) triggerInteraction(world);
  assert.equal(world.mirrors[0].angle, 225);

  // Gate must STILL be sealed before Mirror 2 is aligned
  assert.equal(world.receptors[0].powered, false);
  assert.equal(world.gate.open, false, 'Gate stays sealed until receptor is powered');

  // Step 4: Set Mirror 2 (9,2) from 45° to 135° (2 clockwise 45° steps: 90,135)
  movePlayerTo(world, 8, 2);
  for (let i = 0; i < 2; i++) triggerInteraction(world);
  assert.equal(world.mirrors[1].angle, 135);

  // Step 5: Receptor at (6,2) is powered and Gate at (6,0) opens
  assert.equal(world.receptors[0].powered, true, 'Receptor at (6,2) powered');
  assert.equal(world.gate.open, true, 'Gate at (6,0) opens');

  // Step 6: Walk North through opened gate at (6,0)
  world.player.x = 6.5;
  world.player.y = 1.5;
  for (let i = 0; i < 15; i++) {
    stepPhysics(world, { x: 0, y: -1 }, 0.05);
    updateMechanisms(world);
  }
  assert.equal(world.chamberCleared, true, 'Walking through open gate clears Level 1');
}

console.log('ALL MILESTONE 2 MECHANISM & LEVEL 1 TESTS PASSED');
