# Test Report — Ancient Mechanisms (Adventure G0631)

## Milestone 1: Core Engine, Isometric Renderer & Movement
- **Date:** 2026-12-14 (Re-verified 2026-12-17)
- **Status:** PASSED (`Exit Code: 0`)

## Milestone 2: Mechanisms, Solar Raycasting & Level 1 (*Hall of the Rising Sun*)
- **Date:** 2026-12-14 (Re-verified 2026-12-17)
- **Status:** PASSED (`Exit Code: 0`)

## Milestone 3: Level 2 (*Sanctum of Osiris*), Hazards, Timer & Game States — Final Verification Audit
- **Date:** 2026-12-17
- **Status:** Automated Logic, Hazard, Timer, State & Reset Audits PASSED (`Exit Code: 0`); Full Live-Browser Level 1→2 Playthrough UNVERIFIED (browser subagent canceled/stopped)

### 1. Automated Test Runs (Independent & Combined)
- **`node tests/m1.test.mjs`**: `ALL MILESTONE 1 LOGIC TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m2.test.mjs`**: `ALL MILESTONE 2 MECHANISM & LEVEL 1 TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m3.test.mjs`**: `ALL MILESTONE 3 LEVEL 2, HAZARDS & STATE TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m3_audit.test.mjs`**: `ALL M3 AUDIT CHECKS PASSED` — **Exit Code: `0`**
- **Combined Run (`node tests/m1.test.mjs && node tests/m2.test.mjs && node tests/m3.test.mjs && node tests/m3_audit.test.mjs`)**: **Exit Code: `0`**

### 2. Hazard, Timer, State & Reset Audit (`tests/m3_audit.test.mjs` + `tests/m3.test.mjs`)
- **West Hazard**: Verified `(3,3) ↔ (3,6)` patrol at `2.2` tiles/s (~`1.364s` travel) and exact `0.35s` endpoint pause. **PASS**
- **East Hazard**: Verified `(6,6) ↔ (11,6)` patrol at `2.6` tiles/s (~`1.923s` travel) and exact `0.30s` endpoint pause. **PASS**
- **Collision Rules**: Verified `4s` penalty, `(7.5, 8.5)` entrance respawn, `1.0s` invulnerability, zero repeated penalties during invulnerability, non-negative timer clamping, and non-beam-blocking sarcophagi. **PASS**
- **Timer & Game States**: Verified Level 1 infinite timer (`null`), Level 2 `60s` timer, `PAUSED` freezes both countdown and hazard positions, timeout → `LOSE`, `START → PLAYING → LEVEL_CLEAR → WIN`. **PASS**
- **Reset Distinction**: Verified `R` chamber-only reset restores Level 2 timer to `60s`, player/blocks/mechanisms/mirrors/hazards/invulnerability, while HUD `Restart Run` returns to Chamber I with `timeLimit = null`. **PASS**

### 3. Bug Discovered & Fixed During Audit
- **Sub-frame Endpoint Pause Precision (`src/game/hazards.js`)**: When `pauseTimer` expired mid-tick (`dt > pauseTimer`), `stepHazards` previously used `continue` and discarded the remainder of `dt`. Updated `stepHazards` to carry over `moveDt = dt - trap.pauseTimer` so endpoint pauses (`0.35s` / `0.30s`) remain exact regardless of frame rate.

### 4. Browser Verification Status
- **Verified in M3 Browser Run (`25d9b9e4`)**: `http://localhost:4173/` HTTP `200`, `0` console/page errors, `14/14` network requests succeeded, `START` overlay → `"Begin Expedition"` → Chamber I HUD (`"Time: ∞"`), `KeyP` Pause/Resume, and `800x500` responsive resize (`796.8 × 496.8`). **PASS**
- **Unverified In-Browser**: The full live-browser keyboard playthrough of **Level 1 → `LEVEL_CLEAR` → Level 2 → `WIN`** (`1e79978f`) was canceled/stopped before completion and remains **UNVERIFIED IN-BROWSER**.

---

## Milestone 4: Visual Polish, Audio, Game Feel & Final Verification
- **Status:** Pending
