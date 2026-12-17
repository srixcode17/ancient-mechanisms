# Development Log — Ancient Mechanisms (Adventure G0631)

## Pre-Milestone Setup
- **Date:** 2026-12-14
- **Status:** Approved with design corrections

## Milestone 1: Core Engine, Isometric Renderer & Explorer Movement
- **Date:** 2026-12-14
- **Status:** Completed & Verified

## Milestone 2: Mechanisms, Solar Raycasting & Level 1 (*Hall of the Rising Sun*)
- **Date:** 2026-12-14
- **Status:** Completed & Verified

## Milestone 3: Level 2 (*Sanctum of Osiris*), Hazards, Timer & Game States
- **Date:** 2026-12-17
- **Status:** Completed & Verified
- **Files Created:**
  - `src/core/stateMachine.js`: `GAME_STATE` (`START`, `PLAYING`, `PAUSED`, `LEVEL_CLEAR`, `WIN`, `LOSE`) and `GameStateMachine`.
  - `src/game/hazards.js`: Patrolling Stone Sarcophagi (`stepHazards`), exact patrol speeds & endpoint pauses, 4s collision penalty, 1.0s invulnerability, entrance respawn, and non-negative timer clamping.
  - `src/ui/screens.js`: `ScreenOverlay` controller for `START`, `PAUSED`, `LEVEL_CLEAR`, `WIN`, and `LOSE` dialogs with keyboard focus management.
  - `tests/m3.test.mjs`: Automated Milestone 3 test suite covering Level 2 configuration, trap patrols/penalties, `passThrough` receptor, full Level 2 solution, and game state transitions.
  - `tests/m3_audit.test.mjs`: Elapsed-time hazard patrol/pause, pause-freeze, and chamber-vs-run reset audit tests.
- **Audit Fix:**
  - `src/game/hazards.js`: Carried over leftover `moveDt` when `pauseTimer` expires mid-tick for exact `0.35s`/`0.30s` endpoint pauses.
- **Files Modified:**
  - `src/levels/levels.js`: Added Level 2 (*Sanctum of Osiris*, `14x10`, 60s timer, spawn `(7,8)`, gate `(7,0)`, emitter `(1,7)`, levers `(3,8)` & `(10,4)`, plates `(5,6)` & `(10,5)`, blocks `(5,7)` & `(9,5)`, barriers `(5,2)`, `(12,5)`, `(11,7)`, mirrors `(1,2)@0°`, `(12,2)@225°`, `(12,7)@90°`, receptors `(7,2) passThrough=true` & `(9,7) passThrough=false`, West & East patrolling sarcophagi, recessed conduits).
  - `src/game/raycaster.js`: Added `receptor.passThrough` support so Receptor 1 activates and passes the solar beam through to Mirror 2.
  - `src/render/renderer.js`: Added patrol track grooves, 3D stone sarcophagi with glowing eyes, and explorer post-hit invulnerability flash.
  - `src/main.js`, `index.html`, `style.css`: Wired `START` → `PLAYING` → `LEVEL_CLEAR` → `WIN` / `LOSE` (+ `PAUSED`), 60s countdown HUD, `R` chamber-only reset, and HUD `Restart Run` full-run reset.
