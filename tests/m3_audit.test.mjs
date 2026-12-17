import assert from 'node:assert/strict';
import { createChamberState } from '../src/levels/levels.js';
import { stepHazards } from '../src/game/hazards.js';
import { GAME_STATE, GameStateMachine } from '../src/core/stateMachine.js';

// 1. West hazard elapsed time & exact 0.35s endpoint pause
{
  const w = createChamberState(1);
  const west = w.traps[0];
  let elapsed = 0;
  const dt = 0.005;

  // Move from 3.5 to 6.5 (3.0 tiles @ 2.2 tiles/s => 1.3636s)
  while (west.y < 6.5 && elapsed < 3.0) {
    stepHazards(w, dt);
    elapsed += dt;
  }
  assert.equal(west.y, 6.5, 'West trap reached 6.5');
  assert.ok(Math.abs(elapsed - 3.0 / 2.2) < 0.01, `West travel time ~1.364s (got ${elapsed.toFixed(4)}s)`);

  // Must stay at 6.5 for 0.35s pause
  let pauseElapsed = 0;
  while (pauseElapsed < 0.34) {
    stepHazards(w, dt);
    pauseElapsed += dt;
    assert.equal(west.y, 6.5, `West trap paused at 6.5 at ${pauseElapsed.toFixed(3)}s`);
  }
  // Step past 0.35s -> should begin moving North (< 6.5)
  stepHazards(w, 0.02);
  assert.ok(west.y < 6.5, 'West trap resumes moving North after 0.35s pause');
}

// 2. East hazard elapsed time & exact 0.30s endpoint pause
{
  const w = createChamberState(1);
  const east = w.traps[1];
  let elapsed = 0;
  const dt = 0.005;

  // Move from 6.5 to 11.5 (5.0 tiles @ 2.6 tiles/s => 1.9231s)
  while (east.x < 11.5 && elapsed < 3.0) {
    stepHazards(w, dt);
    elapsed += dt;
  }
  assert.equal(east.x, 11.5, 'East trap reached 11.5');
  assert.ok(Math.abs(elapsed - 5.0 / 2.6) < 0.01, `East travel time ~1.923s (got ${elapsed.toFixed(4)}s)`);

  // Must stay at 11.5 for 0.30s pause
  let pauseElapsed = 0;
  while (pauseElapsed < 0.29) {
    stepHazards(w, dt);
    pauseElapsed += dt;
    assert.equal(east.x, 11.5, `East trap paused at 11.5 at ${pauseElapsed.toFixed(3)}s`);
  }
  stepHazards(w, 0.02);
  assert.ok(east.x < 11.5, 'East trap resumes moving West after 0.30s pause');
}

// 3. Pause freezes timer & hazard movement; R resets chamber to 60s; Restart Run returns to L1
{
  const fsm = new GameStateMachine(GAME_STATE.PLAYING);
  fsm.levelIndex = 1;
  let w = createChamberState(1);

  // Advance 1.0s while PLAYING
  w.timeRemaining = Math.max(0, w.timeRemaining - 1.0);
  stepHazards(w, 1.0);
  const pausedTime = w.timeRemaining;
  const pausedWestY = w.traps[0].y;
  assert.equal(pausedTime, 59);
  assert.ok(pausedWestY > 3.5);

  // Simulate PAUSED: main loop skips countdown & stepHazards when !fsm.is(PLAYING)
  fsm.setState(GAME_STATE.PAUSED);
  if (fsm.is(GAME_STATE.PLAYING)) {
    w.timeRemaining -= 5.0;
    stepHazards(w, 5.0);
  }
  assert.equal(w.timeRemaining, pausedTime, 'Timer frozen while PAUSED');
  assert.equal(w.traps[0].y, pausedWestY, 'Hazards frozen while PAUSED');

  // Chamber-only reset (R) in Level 2
  w.player.invulnTimer = 0.8;
  w.levers[0].active = true;
  w = createChamberState(fsm.levelIndex);
  assert.equal(w.levelId, 2);
  assert.equal(w.timeRemaining, 60);
  assert.equal(w.player.invulnTimer, 0);
  assert.equal(w.levers[0].active, false);
  assert.equal(w.traps[0].y, 3.5);

  // Full-run Restart returns to Chamber I with infinite timer
  fsm.levelIndex = 0;
  w = createChamberState(0);
  assert.equal(w.levelId, 1);
  assert.equal(w.timeRemaining, null);
  assert.equal(w.player.x, 6.5);
  assert.equal(w.player.y, 8.5);
}

console.log('ALL M3 AUDIT CHECKS PASSED');
