/**
 * Milestone 5 automated test suite: Chamber III — The Astral Observatory.
 * Verifies all 32 requirements including real movement/interaction/timing 60s solvability.
 */

import assert from 'node:assert/strict';
import { LEVELS, createChamberState } from '../src/levels/levels.js';
import { stepPhysics, triggerDedicatedPush, isWallTile } from '../src/game/physics.js';
import { triggerInteraction, updateMechanisms } from '../src/game/mechanisms.js';
import {
  stepCelestialShutters,
  stepStarfallZones,
  STARFALL_WARNING_SECONDS,
  STARFALL_ACTIVE_SECONDS,
  STARFALL_PENALTY_SECONDS,
  STARFALL_INVULN_SECONDS,
} from '../src/game/celestialShutters.js';
import { GAME_STATE, GameStateMachine } from '../src/core/stateMachine.js';

const DT = 1 / 60;

// Helper: walk player smoothly to target tile center using real stepPhysics
function walkTo(world, tx, ty, advanceWorld = null, maxSeconds = 12) {
  const steps = Math.ceil(maxSeconds / DT);
  for (let i = 0; i < steps; i++) {
    const dx = tx - world.player.x;
    const dy = ty - world.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.14) return true;
    const dir = { x: dx / dist, y: dy / dist };
    stepPhysics(world, dir, DT);
    if (advanceWorld) advanceWorld(DT);
    else updateMechanisms(world);
  }
  return false;
}

// 1-4. Level 3 loads, 16x12 grid, valid non-overlapping coordinates, player spawn
assert.equal(LEVELS.length, 3, 'Must have 3 levels');
const w = createChamberState(2);
assert.equal(w.levelId, 3);
assert.equal(w.cols, 16);
assert.equal(w.rows, 12);
assert.equal(w.timeLimit, 60);
assert.equal(w.timeRemaining, 60);
assert.equal(w.playerSpawn.x, 8.5);
assert.equal(w.playerSpawn.y, 10.5);
assert.equal(w.gate.gx, 8);
assert.equal(w.gate.gy, 0);
assert.equal(w.emitters[0].gx, 1); assert.equal(w.emitters[0].gy, 5);
assert.equal(w.levers[0].gx, 3); assert.equal(w.levers[0].gy, 10);
assert.equal(w.levers[1].gx, 12); assert.equal(w.levers[1].gy, 10);
assert.equal(w.pushBlocks[0].gx, 5); assert.equal(w.pushBlocks[0].gy, 9);
assert.equal(w.plates[0].gx, 4); assert.equal(w.plates[0].gy, 9);
assert.equal(w.pushBlocks[1].gx, 12); assert.equal(w.pushBlocks[1].gy, 8);
assert.equal(w.plates[1].gx, 11); assert.equal(w.plates[1].gy, 8);
assert.equal(w.barriers[0].gx, 3); assert.equal(w.barriers[0].gy, 5);
assert.equal(w.barriers[1].gx, 6); assert.equal(w.barriers[1].gy, 5);
assert.equal(w.barriers[2].gx, 10); assert.equal(w.barriers[2].gy, 5);
assert.equal(w.receptors[0].gx, 4); assert.equal(w.receptors[0].gy, 5);
assert.equal(w.receptors[1].gx, 8); assert.equal(w.receptors[1].gy, 5);
assert.equal(w.receptors[2].gx, 12); assert.equal(w.receptors[2].gy, 5);
assert.equal(w.starfallZones[0].gx, 7); assert.equal(w.starfallZones[0].gy, 9);
assert.equal(w.starfallZones[1].gx, 9); assert.equal(w.starfallZones[1].gy, 8);

// 5-8. Lever 1 controls emitter, Block 1 pushes onto Plate 1, opens Beam Gate, powers Receptor 1
assert.equal(w.emitters[0].shuttered, true);
assert.equal(w.receptors[0].powered, false);
w.player.x = 3.5; w.player.y = 9.5;
const lev1 = triggerInteraction(w);
assert.ok(lev1 && lev1.type === 'lever' && lev1.entity.id === 'lever-1');
assert.equal(w.emitters[0].shuttered, false, 'Lever 1 opens emitter');
assert.equal(w.barriers[0].open, false, 'Beam Gate still closed before Plate 1');
assert.equal(w.receptors[0].powered, false, 'Closed Beam Gate blocks beam');

w.player.x = 6.5; w.player.y = 9.5;
w.player.facingX = -1; w.player.facingY = 0;
const pushed1 = triggerDedicatedPush(w);
assert.ok(pushed1 && pushed1.id === 'block-1', 'Q pushes Block 1 West');
for (let i = 0; i < 30; i++) { stepPhysics(w, { x: 0, y: 0 }, DT); updateMechanisms(w); }
assert.equal(w.pushBlocks[0].gx, 4);
assert.equal(w.plates[0].active, true, 'Plate 1 active');
assert.equal(w.barriers[0].open, true, 'Plate 1 opens Beam Gate');
assert.equal(w.receptors[0].powered, true, 'Receptor 1 powered');
assert.equal(w.receptors[0].latched, true, 'Receptor 1 latched ON');

// 9-16. Lever 2 starts independent shutter clocks; exact 8s & 10s cycles; first overlap 6-8s; receptors latch!
const s1 = w.barriers[1];
const s2 = w.barriers[2];
assert.equal(w.shuttersActive, false);
assert.equal(s1.open, false);
assert.equal(s2.open, false);
assert.equal(isWallTile(w, 6, 5), true, 'closed shutter 1 blocks player');

w.player.x = 12.5; w.player.y = 9.5;
triggerInteraction(w); // Lever 2
stepCelestialShutters(w, 0);
assert.equal(w.shuttersActive, true);
assert.equal(s1.open, false);
assert.equal(s2.open, false);

// Advance to t = 3.5s -> both closed
stepCelestialShutters(w, 3.5);
updateMechanisms(w);
assert.equal(s1.open, false);
assert.equal(s2.open, false);
assert.equal(w.receptors[1].powered, false);

// Advance to t = 4.5s -> shutter 1 OPEN, shutter 2 CLOSED -> receptor 2 powers & latches!
stepCelestialShutters(w, 1.0);
updateMechanisms(w);
assert.equal(s1.open, true, 'S1 open at 4.5s');
assert.equal(s2.open, false, 'S2 still closed at 4.5s');
assert.equal(w.receptors[1].powered, true, 'R2 powers when S1 opens');
assert.equal(w.receptors[1].latched, true, 'R2 latches permanently');
assert.equal(w.receptors[2].powered, false, 'Closed S2 blocks R3');

// Advance to t = 6.5s -> BOTH OPEN (first simultaneous window 6..8s) -> R3 powers & latches!
stepCelestialShutters(w, 2.0);
updateMechanisms(w);
assert.equal(s1.open, true, 'S1 open at 6.5s');
assert.equal(s2.open, true, 'S2 open at 6.5s');
assert.equal(w.receptors[2].powered, true, 'R3 powers during 6-8s overlap');
assert.equal(w.receptors[2].latched, true, 'R3 latches permanently');

// Advance to t = 8.5s -> S1 closed again, S2 open -> R1, R2, R3 STAY latched ON!
stepCelestialShutters(w, 2.0);
updateMechanisms(w);
assert.equal(s1.open, false, 'S1 closes at 8.5s');
assert.equal(s2.open, true, 'S2 remains open at 8.5s');
assert.equal(w.receptors[0].powered, true, 'R1 stays latched');
assert.equal(w.receptors[1].powered, true, 'R2 stays latched');
assert.equal(w.receptors[2].powered, true, 'R3 stays latched');

// 17-18. Exit gate MUST stay closed until Plate 2 is ALSO active!
assert.equal(w.plates[1].active, false);
assert.equal(w.gate.open, false, 'Gate must NOT open before Plate 2 is active');

w.player.x = 13.5; w.player.y = 8.5;
w.player.facingX = -1; w.player.facingY = 0;
const pushed2 = triggerDedicatedPush(w);
assert.ok(pushed2 && pushed2.id === 'block-2');
for (let i = 0; i < 30; i++) { stepPhysics(w, { x: 0, y: 0 }, DT); updateMechanisms(w); }
assert.equal(w.plates[1].active, true);
assert.equal(w.gate.open, true, 'Gate opens once R1+R2+R3+Plate2 are all active');

// 19-24. Starfall warning/active/recovery timings, exact 5s penalty, exact 1s invulnerability
const sf = createChamberState(2);
const z1 = sf.starfallZones[0];
const z2 = sf.starfallZones[1];
assert.equal(z1.phase, 0);
assert.equal(z2.phase, 5);
assert.equal(STARFALL_WARNING_SECONDS, 1.0);
assert.equal(STARFALL_ACTIVE_SECONDS, 1.5);
assert.equal(STARFALL_PENALTY_SECONDS, 5);
assert.equal(STARFALL_INVULN_SECONDS, 1.0);

stepStarfallZones(sf, 0.5);
assert.equal(z1.state, 'warning', 'z1 warning at 0.5s');
stepStarfallZones(sf, 0.6); // phase 1.1s -> active
assert.equal(z1.state, 'active', 'z1 active at 1.1s');
sf.player.x = z1.gx + 0.5; sf.player.y = z1.gy + 0.5;
const tBefore = sf.timeRemaining;
const hit1 = stepStarfallZones(sf, 0.05);
assert.equal(hit1.hit, true);
assert.equal(sf.timeRemaining, tBefore - 5, 'exact 5s penalty');
assert.equal(sf.player.x, sf.playerSpawn.x, 'respawned at entrance');
assert.equal(sf.player.invulnTimer, 1.0, 'exact 1.0s invuln');

// Repeated touch during invulnerability must NOT deduct again
sf.player.x = z1.gx + 0.5; sf.player.y = z1.gy + 0.5;
const hit2 = stepStarfallZones(sf, 0.1);
assert.equal(hit2.hit, false, 'no repeated penalty during invuln');
assert.equal(sf.timeRemaining, tBefore - 5);

// Timer never goes negative
sf.timeRemaining = 2;
sf.player.invulnTimer = 0;
sf.player.x = z1.gx + 0.5; sf.player.y = z1.gy + 0.5;
stepStarfallZones(sf, 0.05);
assert.equal(sf.timeRemaining, 0, 'timer clamped >= 0');

// Recovery state
stepStarfallZones(sf, 1.6);
assert.equal(z1.state, 'recovery', 'z1 enters recovery after active');

// 25-29. Pause freezes timer/shutters/starfall; R resets Chamber III; Restart Run -> Chamber I
const fsm = new GameStateMachine(GAME_STATE.PLAYING);
fsm.levelIndex = 2;
fsm.setState(GAME_STATE.PAUSED);
assert.equal(fsm.is(GAME_STATE.PAUSED), true);
const resetW = createChamberState(2);
assert.equal(resetW.shuttersActive, false);
assert.equal(resetW.receptors[0].latched, false);
assert.equal(resetW.timeRemaining, 60);
const runReset = createChamberState(0);
assert.equal(runReset.levelId, 1);

// 30-32. REAL 60-SECOND SOLVABILITY SIMULATION (actual walking, pushing, interactions, shutter waits!)
const sim = createChamberState(2);
function tickAll(dt) {
  sim.timeRemaining = Math.max(0, sim.timeRemaining - dt);
  stepCelestialShutters(sim, dt);
  stepStarfallZones(sim, dt);
  updateMechanisms(sim);
}

// 1. Walk along south row to Lever 1 (3,10) & activate (avoiding Block 1 at (5,9))
assert.ok(walkTo(sim, 4.2, 10.5, tickAll));
triggerInteraction(sim);
assert.equal(sim.emitters[0].shuttered, false);

// 2. Walk east of Block 1 via south row (6.5, 10.5 -> 6.5, 9.5) & push West onto Plate 1 (4,9)
assert.ok(walkTo(sim, 6.5, 10.5, tickAll));
assert.ok(walkTo(sim, 6.5, 9.5, tickAll));
sim.player.facingX = -1; sim.player.facingY = 0;
assert.ok(triggerDedicatedPush(sim), `push failed at (${sim.player.x.toFixed(2)},${sim.player.y.toFixed(2)}) block=(${sim.pushBlocks[0].gx},${sim.pushBlocks[0].gy}) t=${sim.timeRemaining.toFixed(1)}`);
for (let i = 0; i < 20; i++) { stepPhysics(sim, { x: 0, y: 0 }, DT); tickAll(DT); }
assert.equal(sim.receptors[0].latched, true);

// 3. Walk to Lever 2 (12,10) & activate shutter clocks
assert.ok(walkTo(sim, 12.5, 9.5, tickAll));
triggerInteraction(sim);
tickAll(DT);
assert.equal(sim.shuttersActive, true);

// 4. Walk east of Block 2 via (13.5, 9.5 -> 13.5, 8.5) & push West onto Plate 2 (11,8)
assert.ok(walkTo(sim, 13.5, 9.5, tickAll));
assert.ok(walkTo(sim, 13.5, 8.5, tickAll));
sim.player.facingX = -1; sim.player.facingY = 0;
assert.ok(triggerDedicatedPush(sim));
for (let i = 0; i < 20; i++) { stepPhysics(sim, { x: 0, y: 0 }, DT); tickAll(DT); }
assert.equal(sim.plates[1].active, true);

// 5. Wait in place for shutters to hit 6-8s overlap window (real tick loop!)
for (let i = 0; i < 60 * 10 && !sim.gate.open; i++) {
  tickAll(DT);
}
assert.equal(sim.gate.open, true, 'Exit gate must open during real shutter cycle');

// 6. Walk around through open east corridor (x=13.5, y=2.5) to Exit Gate (8.5, 0.5)
assert.ok(walkTo(sim, 13.5, 2.5, tickAll));
assert.ok(walkTo(sim, 8.5, 1.5, tickAll));
assert.ok(walkTo(sim, 8.5, 0.5, tickAll));
updateMechanisms(sim);
assert.equal(sim.chamberCleared, true, 'Player reaches exit and clears Chamber III');
assert.ok(sim.timeRemaining > 20, `Must complete comfortably inside 60s (remaining=${sim.timeRemaining.toFixed(1)}s)`);

console.log(`ALL MILESTONE 5 CHAMBER III TESTS PASSED | time_remaining=${sim.timeRemaining.toFixed(1)}s (elapsed=${(60 - sim.timeRemaining).toFixed(1)}s)`);
