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
- **Status:** Completed & Verified (Git checkpoint `551b837`)

## Milestone 4: Visual Polish, Game Feel, Audio, Performance & Release Readiness
- **Date:** 2026-12-17
- **Status:** Completed
- **Files Created:**
  - `src/render/effects.js`: `EffectsManager` with 100ms trauma-based camera shake, short hit-stop (`0.05s`/`0.06s`), gold/crimson flash overlays, and pre-allocated 64-particle pool (zero per-frame allocations).
  - `src/audio/audioManager.js`: `AudioManager` using Web Audio API (`Master` ← `SFX`, `Ambience`, `UI` buses), safe user-gesture unlock, graceful fallback if `AudioContext` is unavailable, squared volume curve, SFX pitch/volume variation, and tomb ambience drone.
  - `tests/m4.test.mjs`: Automated tests for `AudioManager` (graceful fallback + mock `AudioContext` bus/mute/volume checks) and `EffectsManager` (100ms shake, hit-stop, flash decay, pooled particles).
  - `README.md`: Controls, gameplay overview, local static server instructions, test commands, project structure, and GitHub Pages deployment guide.
- **Files Modified:**
  - `src/render/renderer.js`: Smooth visual interpolation for levers, barriers, and mirrors; beam endpoint flares; pooled particle & flash rendering; camera shake transform.
  - `src/core/input.js`: Added `mute` (`KeyM`) action binding.
  - `src/main.js`, `index.html`: Wired `EffectsManager`, `AudioManager`, state-diff feedback triggers, and HUD `Audio: On (M)` / `Audio: Muted (M)` button.

## Feature Update: Dedicated Push Block Control (`Q` Key)
- **Date:** 2026-12-20
- **Status:** Completed & Verified
- **Files Created:**
  - `tests/push-control.test.mjs`: 13 automated checks for `Q` push, no repeat on hold, cardinal normalization, wall/barrier/occupied blocking, WASD/Arrows/E/Space preservation, and Chamber I & II solutions.
- **Files Modified:**
  - `src/core/input.js`: Added `push: ['KeyQ']` action binding and `clear()` method for pause/reset/restart.
  - `src/game/physics.js`: Added `getCardinalFacing(player)` and `triggerDedicatedPush(world)` (preserving walk-into-block pushing).
  - `src/main.js`: Wired `input.isActionJustPressed('push')` to `triggerDedicatedPush(world)` with stone-push feedback, and `input.clear()` on pause/reset/restart.
  - `index.html`, `README.md`, `TEST_REPORT.md`, `IMPLEMENTATION_CHECKLIST.md`: Updated HUD controls (`Push: Q`) and documentation.
