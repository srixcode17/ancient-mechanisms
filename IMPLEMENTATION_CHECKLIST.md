# Implementation Checklist — Ancient Mechanisms (Adventure G0631)

## Pre-Milestone
- [x] Inspect installed skills
- [x] Review GDD & level requirements
- [x] Design architecture & identify risks
- [x] Prepare project folder structure
- [x] User approval to begin Milestone 1

## Milestone 1: Core Engine, Isometric Renderer & Explorer Movement
- [x] `index.html` & `style.css` responsive shell (`960x600` logical resolution, GitHub Pages compatible)
- [x] Clamped `requestAnimationFrame` loop (`dt` capped at `0.1s`)
- [x] Action-based input system (WASD + Arrow keys, normalized screen-aligned 8-directional movement, `R` reset)
- [x] 2:1 isometric projection (`tileToScreen`, `screenToTile`) & painter's-algorithm depth sorting
- [x] Logical 2D tile map collision & smooth axis-separated wall sliding
- [x] Grid-aligned limestone push-block mechanics & wall/boundary collision
- [x] Egyptian tomb visuals (dark sandstone beveled floor, elevated limestone walls, carved push-blocks, explorer with shadow)
- [x] Milestone 1 tests & browser verification completed

## Milestone 2: Mechanisms, Solar Raycasting & Level 1 (*Hall of the Rising Sun*)
- [x] Pressure Plates & Ancient Levers with recessed floor conduits
- [x] Solar Emitter, 45° clockwise 8-orientation Rotatable Bronze Mirrors, & Solar Receptor
- [x] 2D raycasting with max 8 reflections (blocked by walls, closed barriers, push-blocks; not player/sarcophagi)
- [x] Stone Tomb Gate opening & chamber completion trigger
- [x] Verified Level 1 (*Hall of the Rising Sun*) layout & solution path
- [x] Milestone 2 tests & browser verification completed

## Milestone 3: Level 2 (*Sanctum of Osiris*), Hazards & Game States
- [x] Game states: `START`, `PLAYING`, `LEVEL_CLEAR`, `WIN`, `LOSE` (+ `PAUSED`)
- [x] 60-second countdown timer & HUD integration (`R` chamber reset vs HUD `Restart Run` full-run reset)
- [x] Patrolling Stone Sarcophagi (4s penalty, 1.0s invulnerability, return player to chamber entrance)
- [x] Verified Level 2 (*Sanctum of Osiris*) layout & solution path (`passThrough` Receptor 1)
- [x] Milestone 3 automated tests, hazard/timer/reset audit, & M3 UI/pause/resize browser checks completed

## Milestone 4: Visual Polish, Audio, Game Feel & Final Verification
- [x] Smooth animations (levers, barriers, mirrors), beam endpoint flares, & pooled particles (64-particle pool)
- [x] 100ms trauma-based screen shake, short hit-stop, & gold/crimson flash feedback
- [x] Web Audio API sound system (`Master` / `SFX` / `Ambience` / `UI` buses, safe unlock, `M` / button mute toggle)
- [x] GitHub Pages release readiness (`README.md`, relative paths, zero external dependencies)
- [x] Full automated regression suite (`m1`, `m2`, `m3`, `m3_audit`, `m4` all Exit Code 0) & live browser verification (Chamber I complete; Chamber II partial due to browser worker timeout)
