import assert from 'node:assert/strict';
import { InputManager } from '../src/core/input.js';
import { createChamberState } from '../src/levels/levels.js';
import {
  stepPhysics,
  getCardinalFacing,
  tryStartBlockPush,
  triggerDedicatedPush,
} from '../src/game/physics.js';
import { triggerInteraction, updateMechanisms } from '../src/game/mechanisms.js';

function createMockEventTarget() {
  const listeners = {};
  return {
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!listeners[type]) return;
      listeners[type] = listeners[type].filter((f) => f !== fn);
    },
    dispatch(type, event) {
      for (const fn of listeners[type] || []) fn(event);
    },
  };
}

// Ensure globalThis.window exists for InputManager blur listener in Node
const hadWindow = typeof globalThis.window !== 'undefined';
if (!hadWindow) {
  globalThis.window = createMockEventTarget();
}

try {
  // 1, 8, 9, 10: InputManager tests for Q push, no repeat on hold, WASD/Arrows, E/Space, clear()
  {
    const target = createMockEventTarget();
    const input = new InputManager(target);

    // Press Q once
    target.dispatch('keydown', { code: 'KeyQ', repeat: false, preventDefault() {} });
    assert.equal(input.isActionJustPressed('push'), true, '1. Q triggers push action');
    input.endFrame();

    // Holding Q (repeat events & held without keyup) must NOT re-trigger
    target.dispatch('keydown', { code: 'KeyQ', repeat: true, preventDefault() {} });
    assert.equal(input.isActionJustPressed('push'), false, '8. Held/repeat Q does not re-trigger');
    target.dispatch('keyup', { code: 'KeyQ' });

    // WASD and Arrow keys still work
    target.dispatch('keydown', { code: 'KeyD', repeat: false, preventDefault() {} });
    assert.notDeepEqual(input.getScreenMoveVector(), { x: 0, y: 0 }, '9a. WASD movement works');
    target.dispatch('keyup', { code: 'KeyD' });

    target.dispatch('keydown', { code: 'ArrowUp', repeat: false, preventDefault() {} });
    assert.notDeepEqual(input.getScreenMoveVector(), { x: 0, y: 0 }, '9b. Arrow key movement works');
    target.dispatch('keyup', { code: 'ArrowUp' });

    // E and Space interact still work
    target.dispatch('keydown', { code: 'KeyE', repeat: false, preventDefault() {} });
    assert.equal(input.isActionJustPressed('interact'), true, '10a. KeyE interact works');
    input.endFrame();
    target.dispatch('keyup', { code: 'KeyE' });

    target.dispatch('keydown', { code: 'Space', repeat: false, preventDefault() {} });
    assert.equal(input.isActionJustPressed('interact'), true, '10b. Space interact works');

    // clear() resets held & justPressed states
    input.clear();
    assert.equal(input.isActionJustPressed('interact'), false, 'clear() clears justPressed');
    assert.deepEqual(input.getScreenMoveVector(), { x: 0, y: 0 }, 'clear() clears held movement');

    input.destroy();
  }

  // 2. Q pushes a block one tile forward in facing direction
  {
    const world = createChamberState(0);
    // Block 1 in L1 is at (4,7). Stand at (5,7) facing West (-1, 0)
    world.player.x = 5.5;
    world.player.y = 7.5;
    world.player.facingX = -1;
    world.player.facingY = 0;

    const pushed = triggerDedicatedPush(world);
    assert.ok(pushed, '2. Q pushes block at (4,7)');
    assert.equal(world.pushBlocks[0].gx, 3, '2. Block target moved 1 tile West to (3,7)');
    assert.equal(world.pushBlocks[0].gy, 7);
  }

  // 3. Q cannot push diagonally (diagonal facing normalizes to cardinal; diagonal dx/dy rejected)
  {
    const world = createChamberState(0);
    world.player.facingX = Math.SQRT1_2;
    world.player.facingY = Math.SQRT1_2;
    const cardinal = getCardinalFacing(world.player);
    assert.equal(Math.abs(cardinal.dx) + Math.abs(cardinal.dy), 1, '3a. Diagonal facing normalizes to cardinal');
    assert.equal(tryStartBlockPush(world, world.pushBlocks[0], 1, 1), false, '3b. Diagonal push rejected');
  }

  // 4. Q cannot push through a wall
  {
    const world = createChamberState(0);
    const b = world.pushBlocks[0];
    b.gx = 1;
    b.gy = 7;
    b.x = 1.5;
    b.y = 7.5;
    world.player.x = 2.5;
    world.player.y = 7.5;
    world.player.facingX = -1;
    world.player.facingY = 0;

    assert.equal(triggerDedicatedPush(world), null, '4. Q cannot push block into West wall (0,7)');
    assert.equal(b.gx, 1);
  }

  // 5. Q cannot push through a closed barrier
  {
    const world = createChamberState(0);
    // Barrier in L1 is at (5,5), initially closed
    const b = world.pushBlocks[0];
    b.gx = 4;
    b.gy = 5;
    b.x = 4.5;
    b.y = 5.5;
    world.player.x = 3.5;
    world.player.y = 5.5;
    world.player.facingX = 1;
    world.player.facingY = 0;

    assert.equal(triggerDedicatedPush(world), null, '5. Q cannot push block into closed barrier (5,5)');
    assert.equal(b.gx, 4);
  }

  // 6. Q cannot push into an occupied destination (another block)
  {
    const world = createChamberState(1); // L2 has 2 blocks
    const b0 = world.pushBlocks[0]; // (5,7)
    const b1 = world.pushBlocks[1]; // place at (4,7)
    b1.gx = 4;
    b1.gy = 7;
    b1.x = 4.5;
    b1.y = 7.5;
    world.player.x = 6.5;
    world.player.y = 7.5;
    world.player.facingX = -1;
    world.player.facingY = 0;

    assert.equal(triggerDedicatedPush(world), null, '6. Q cannot push block into occupied destination');
    assert.equal(b0.gx, 5);
  }

  // 7. Q does nothing when no block is in front
  {
    const world = createChamberState(0);
    world.player.x = 6.5;
    world.player.y = 8.5;
    world.player.facingX = 0;
    world.player.facingY = -1;
    assert.equal(triggerDedicatedPush(world), null, '7. Q does nothing when no block is adjacent in facing dir');
  }

  // 11 & 12. Pressure plate responds to Q push & Chamber I puzzle solution remains valid
  {
    const world = createChamberState(0);
    // Pull lever (2,3)
    world.player.x = 2.5;
    world.player.y = 4.5;
    updateMechanisms(world);
    triggerInteraction(world);

    // Push block (4,7) -> (3,7) -> (2,7) using two discrete Q presses
    world.player.x = 5.5;
    world.player.y = 7.5;
    world.player.facingX = -1;
    world.player.facingY = 0;
    assert.ok(triggerDedicatedPush(world));
    for (let i = 0; i < 6; i++) stepPhysics(world, { x: 0, y: 0 }, 0.05);
    world.player.x = 4.5;
    assert.ok(triggerDedicatedPush(world));
    for (let i = 0; i < 6; i++) stepPhysics(world, { x: 0, y: 0 }, 0.05);
    updateMechanisms(world);

    assert.equal(world.pushBlocks[0].gx, 2, '11a. Q pushed block onto plate (2,7)');
    assert.equal(world.plates[0].active, true, '11b. Plate (2,7) activated');
    assert.equal(world.barriers[0].open, true, '11c. Barrier (5,5) opened');

    // Align Mirror 1 (9,5) -> 225° and Mirror 2 (9,2) -> 135°
    world.player.x = 9.5;
    world.player.y = 6.5;
    updateMechanisms(world);
    for (let i = 0; i < 6; i++) triggerInteraction(world);
    world.player.x = 8.5;
    world.player.y = 2.5;
    updateMechanisms(world);
    for (let i = 0; i < 2; i++) triggerInteraction(world);

    assert.equal(world.gate.open, true);
    world.player.x = 6.5;
    world.player.y = 0.5;
    updateMechanisms(world);
    assert.equal(world.chamberCleared, true, '12. Chamber I puzzle remains solvable with Q push');
  }

  // 13. Chamber II puzzle solution remains valid with Q push
  {
    const l2 = createChamberState(1);
    // Lever 1 (3,8)
    l2.player.x = 4.5;
    l2.player.y = 8.5;
    updateMechanisms(l2);
    triggerInteraction(l2);

    // Push Block 1 (5,7) North onto Plate 1 (5,6) via Q
    l2.player.x = 5.5;
    l2.player.y = 8.5;
    l2.player.facingX = 0;
    l2.player.facingY = -1;
    assert.ok(triggerDedicatedPush(l2));
    for (let i = 0; i < 6; i++) stepPhysics(l2, { x: 0, y: 0 }, 0.05);
    updateMechanisms(l2);
    assert.equal(l2.plates[0].active, true);
    assert.equal(l2.barriers[0].open, true);

    // Mirror 1 (1,2) -> 45°, Mirror 2 (12,2) -> 135°, Lever 2 (10,4)
    l2.player.x = 1.5;
    l2.player.y = 3.5;
    updateMechanisms(l2);
    triggerInteraction(l2);
    l2.player.x = 11.5;
    l2.player.y = 2.5;
    updateMechanisms(l2);
    for (let i = 0; i < 6; i++) triggerInteraction(l2);
    l2.player.x = 10.5;
    l2.player.y = 3.5;
    updateMechanisms(l2);
    triggerInteraction(l2);

    // Push Block 2 (9,5) East onto Plate 2 (10,5) via Q
    l2.player.x = 8.5;
    l2.player.y = 5.5;
    l2.player.facingX = 1;
    l2.player.facingY = 0;
    assert.ok(triggerDedicatedPush(l2));
    for (let i = 0; i < 6; i++) stepPhysics(l2, { x: 0, y: 0 }, 0.05);
    updateMechanisms(l2);
    assert.equal(l2.plates[1].active, true);
    assert.equal(l2.barriers[2].open, true);

    // Mirror 3 (12,7) -> 225°, exit Gate (7,0)
    l2.player.x = 12.5;
    l2.player.y = 8.5;
    updateMechanisms(l2);
    for (let i = 0; i < 3; i++) triggerInteraction(l2);
    assert.equal(l2.gate.open, true);

    l2.player.x = 7.5;
    l2.player.y = 0.5;
    updateMechanisms(l2);
    assert.equal(l2.chamberCleared, true, '13. Chamber II puzzle remains solvable with Q push');
  }
} finally {
  if (!hadWindow) {
    delete globalThis.window;
  }
}

console.log('ALL DEDICATED Q PUSH-CONTROL TESTS PASSED');
