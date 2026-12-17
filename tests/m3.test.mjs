import assert from 'node:assert/strict';
import { LEVELS, createChamberState } from '../src/levels/levels.js';
import { stepPhysics } from '../src/game/physics.js';
import { triggerInteraction, updateMechanisms } from '../src/game/mechanisms.js';
import { stepHazards, TRAP_PENALTY_SECONDS, TRAP_INVULN_SECONDS } from '../src/game/hazards.js';
import { castSolarBeams } from '../src/game/raycaster.js';
import { GAME_STATE, GameStateMachine } from '../src/core/stateMachine.js';

function movePlayerTo(world, tx, ty) {
  world.player.x = tx + 0.5;
  world.player.y = ty + 0.5;
  updateMechanisms(world);
}

// 1. Exact Level 2 configuration & infinite Level 1 timer
{
  const l1 = createChamberState(0);
  assert.equal(l1.timeLimit, null, 'Level 1 timer remains infinite');
  assert.equal(l1.timeRemaining, null);

  const l2 = createChamberState(1);
  assert.equal(l2.cols, 14);
  assert.equal(l2.rows, 10);
  assert.equal(l2.timeLimit, 60);
  assert.equal(l2.timeRemaining, 60);
  assert.deepEqual(l2.playerSpawn, { x: 7.5, y: 8.5 });
  assert.deepEqual(l2.gate, { gx: 7, gy: 0, open: false });
  assert.equal(l2.emitters[0].gx, 1);
  assert.equal(l2.emitters[0].gy, 7);
  assert.equal(l2.emitters[0].angle, 270);
  assert.equal(l2.emitters[0].shuttered, true);
  assert.equal(l2.levers.length, 2);
  assert.equal(l2.plates.length, 2);
  assert.equal(l2.pushBlocks.length, 2);
  assert.equal(l2.barriers.length, 3);
  assert.equal(l2.mirrors.length, 3);
  assert.equal(l2.receptors.length, 2);
  assert.equal(l2.receptors[0].passThrough, true);
  assert.equal(l2.receptors[1].passThrough, false);
  assert.equal(l2.traps.length, 2);
}

// 2. West & East trap patrol paths, exact speeds, and endpoint pauses
{
  const l2 = createChamberState(1);
  const west = l2.traps[0];
  const east = l2.traps[1];

  assert.equal(west.speed, 2.2);
  assert.equal(west.pauseDuration, 0.35);
  assert.equal(east.speed, 2.6);
  assert.equal(east.pauseDuration, 0.3);

  // Step 0.5s: west moves 2.2 * 0.5 = 1.1 tiles South (+Y); east moves 2.6 * 0.5 = 1.3 tiles East (+X)
  stepHazards(l2, 0.5);
  assert.ok(Math.abs(west.y - (3.5 + 1.1)) < 1e-6, 'West trap moves at 2.2 tiles/s');
  assert.ok(Math.abs(east.x - (6.5 + 1.3)) < 1e-6, 'East trap moves at 2.6 tiles/s');

  // Step until West trap reaches endpoint (3.5, 6.5) -> total 3.0 / 2.2 = 1.3636s
  for (let i = 0; i < 20; i++) stepHazards(l2, 0.05);
  assert.equal(west.y, 6.5, 'West trap reached South endpoint');
  assert.ok(west.pauseTimer > 0, 'West trap pauses at endpoint');

  // Advance 0.2s (< 0.35s): still paused at 6.5
  const prevPause = west.pauseTimer;
  stepHazards(l2, 0.1);
  assert.equal(west.y, 6.5, 'West trap stays paused during endpoint pause');
  assert.ok(west.pauseTimer < prevPause);
}

// 3. Trap collision: 4s penalty, 1.0s invulnerability, entrance respawn, no repeated penalties, timer >= 0
{
  const l2 = createChamberState(1);
  const west = l2.traps[0];
  l2.player.x = west.x;
  l2.player.y = west.y;

  const hit1 = stepHazards(l2, 0.016);
  assert.equal(hit1, true, 'Trap collision detected');
  assert.equal(l2.timeRemaining, 60 - TRAP_PENALTY_SECONDS, 'Deducts exactly 4 seconds');
  assert.equal(l2.player.invulnTimer, TRAP_INVULN_SECONDS, 'Grants exactly 1.0s invulnerability');
  assert.equal(l2.player.x, 7.5, 'Respawns at entrance X');
  assert.equal(l2.player.y, 8.5, 'Respawns at entrance Y');

  // Place player directly on trap again during invulnerability -> no penalty!
  l2.player.x = west.x;
  l2.player.y = west.y;
  const hitDuringInvuln = stepHazards(l2, 0.5);
  assert.equal(hitDuringInvuln, false, 'No repeated penalty during invulnerability');
  assert.equal(l2.timeRemaining, 56);

  // Expire remaining 0.5s of invulnerability, then hit when timeRemaining = 2 -> clamped at 0
  stepHazards(l2, 0.5);
  assert.equal(l2.player.invulnTimer, 0);
  l2.timeRemaining = 2;
  l2.player.x = west.x;
  l2.player.y = west.y;
  const hitLowTime = stepHazards(l2, 0.016);
  assert.equal(hitLowTime, true);
  assert.equal(l2.timeRemaining, 0, 'Timer never becomes negative');
}

// 4. Moving sarcophagi do NOT block solar beams
{
  const l2 = createChamberState(1);
  l2.levers[0].active = true; // opens emitter (1,7) firing North
  // Place West trap directly on column x=1, y=5 in beam path
  l2.traps[0].x = 1.5;
  l2.traps[0].y = 5.5;
  updateMechanisms(l2);
  assert.equal(l2.beams.length, 1);
  assert.equal(l2.beams[0].y2, 2.5, 'Beam passes straight through sarcophagus to Mirror 1 (1,2)');
}

// 5. Complete Level 2 verified solution end-to-end
{
  const l2 = createChamberState(1);
  assert.equal(l2.gate.open, false);

  // 1. Pull Lever 1 at (3,8)
  movePlayerTo(l2, 4, 8);
  triggerInteraction(l2);
  assert.equal(l2.emitters[0].shuttered, false);

  // 2. Push Block 1 from (5,7) North onto Plate 1 (5,6)
  l2.player.x = 5.5;
  l2.player.y = 8.5;
  for (let i = 0; i < 8; i++) {
    stepPhysics(l2, { x: 0, y: -1 }, 0.05);
    updateMechanisms(l2);
  }
  assert.equal(l2.pushBlocks[0].gx, 5);
  assert.equal(l2.pushBlocks[0].gy, 6);
  assert.equal(l2.plates[0].active, true);
  assert.equal(l2.barriers[0].open, true, 'Barrier 1 at (5,2) opens');

  // 3. Rotate Mirror 1 at (1,2) from 0° to 45° (1 CW step)
  movePlayerTo(l2, 1, 3);
  triggerInteraction(l2);
  assert.equal(l2.mirrors[0].angle, 45);

  // 4. Confirm beam passes through Receptor 1 (7,2) and reaches Mirror 2 (12,2)
  assert.equal(l2.receptors[0].powered, true, 'Receptor 1 at (7,2) powered');
  assert.equal(l2.beams[1].x2, 12.5, 'Beam reflects East through Receptor 1 to Mirror 2');
  assert.equal(l2.gate.open, false, 'Gate still sealed until Receptor 2 is powered');

  // 5. Rotate Mirror 2 at (12,2) from 225° to 135° (6 CW steps: 270,315,0,45,90,135)
  movePlayerTo(l2, 11, 2);
  for (let i = 0; i < 6; i++) triggerInteraction(l2);
  assert.equal(l2.mirrors[1].angle, 135);

  // 6. Pull Lever 2 at (10,4) to open Barrier 2 at (12,5)
  movePlayerTo(l2, 10, 3);
  triggerInteraction(l2);
  assert.equal(l2.barriers[1].open, true, 'Barrier 2 at (12,5) opens');

  // 7. Push Block 2 from (9,5) East onto Plate 2 (10,5), opening Barrier 3 at (11,7)
  l2.player.x = 8.5;
  l2.player.y = 5.5;
  for (let i = 0; i < 8; i++) {
    stepPhysics(l2, { x: 1, y: 0 }, 0.05);
    updateMechanisms(l2);
  }
  assert.equal(l2.pushBlocks[1].gx, 10);
  assert.equal(l2.pushBlocks[1].gy, 5);
  assert.equal(l2.plates[1].active, true);
  assert.equal(l2.barriers[2].open, true, 'Barrier 3 at (11,7) opens');

  // 8. Rotate Mirror 3 at (12,7) from 90° to 225° (3 CW steps: 135,180,225)
  movePlayerTo(l2, 12, 8);
  for (let i = 0; i < 3; i++) triggerInteraction(l2);
  assert.equal(l2.mirrors[2].angle, 225);

  // 9. Confirm Receptor 2 (9,7) activates and Gate (7,0) opens
  assert.equal(l2.receptors[1].powered, true, 'Receptor 2 at (9,7) powered');
  assert.equal(l2.gate.open, true, 'Gate at (7,0) opens');

  // 10. Exit through (7,0)
  l2.player.x = 7.5;
  l2.player.y = 1.5;
  for (let i = 0; i < 15; i++) {
    stepPhysics(l2, { x: 0, y: -1 }, 0.05);
    updateMechanisms(l2);
  }
  assert.equal(l2.chamberCleared, true, 'Walking through open gate clears Level 2');
}

// 6. Game state transitions & reset behavior
{
  const fsm = new GameStateMachine(GAME_STATE.START);
  assert.equal(fsm.state, GAME_STATE.START);
  fsm.setState(GAME_STATE.PLAYING);
  assert.equal(fsm.state, GAME_STATE.PLAYING);
  fsm.setState(GAME_STATE.PAUSED);
  assert.equal(fsm.state, GAME_STATE.PAUSED);
  fsm.setState(GAME_STATE.LEVEL_CLEAR);
  assert.equal(fsm.state, GAME_STATE.LEVEL_CLEAR);
  fsm.setState(GAME_STATE.WIN);
  assert.equal(fsm.state, GAME_STATE.WIN);
  fsm.setState(GAME_STATE.LOSE);
  assert.equal(fsm.state, GAME_STATE.LOSE);
  assert.equal(LEVELS.length, 2);
}

console.log('ALL MILESTONE 3 LEVEL 2, HAZARDS & STATE TESTS PASSED');
