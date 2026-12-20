# Test Report — Ancient Mechanisms (Adventure G0631)

## Automated Regression Suite (Milestone 4 Final Run)
- **Date:** 2026-12-17
- **`node tests/m1.test.mjs`**: `ALL MILESTONE 1 LOGIC TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m2.test.mjs`**: `ALL MILESTONE 2 MECHANISM & LEVEL 1 TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m3.test.mjs`**: `ALL MILESTONE 3 LEVEL 2, HAZARDS & STATE TESTS PASSED` — **Exit Code: `0`**
- **`node tests/m3_audit.test.mjs`**: `ALL M3 AUDIT CHECKS PASSED` — **Exit Code: `0`**
- **`node tests/m4.test.mjs`**: `ALL MILESTONE 4 AUDIO & GAME FEEL TESTS PASSED` — **Exit Code: `0`**
- **`node tests/push-control.test.mjs`**: `ALL DEDICATED Q PUSH-CONTROL TESTS PASSED` — **Exit Code: `0`**
- **Combined (`m1 && m2 && m3 && m3_audit && m4 && push-control`)**: **Exit Code: `0`**

## Dedicated `Q` Push-Control Browser Verification (`http://localhost:4173/`)
- **Date:** 2026-12-20
- **Console Errors & Network**: `0` console errors; `16/16` GET requests returned HTTP `200`. **PASS**
- **HUD Controls**: Confirmed bottom HUD displays `Move: WASD / Arrows • Push: Q • Interact: E / Space • Reset: R`. **PASS**
- **Chamber I `Q` Pushing**: Verified `KeyQ` pushes block `(4,7)` 1 tile West to `(3,7)` and a second `KeyQ` pushes it onto Plate `(2,7)`, lighting the cyan conduit and lowering Barrier `(5,5)`. **PASS**
- **Chamber II `Q` Verification**: Verified in automated `tests/push-control.test.mjs`; not separately re-run in-browser.

## Live Browser Verification (`http://localhost:4173/`)
- **Console Errors / Uncaught Exceptions**: `0` across all executed steps. **PASS**
- **Network & Asset Loading**: `16` GET requests, `0` failed requests (all `16` returned HTTP `200`). **PASS**
- **Audio Initialization & Mute Toggle**: Verified `#btn-mute` and `KeyM` toggle `"Audio: On (M)"` ↔ `"Audio: Muted (M)"` cleanly. **PASS**
- **Responsive Canvas & HUD**:
  - At `1280x720`: `#game-canvas` rendered at `1148.8 × 716.8` inside `1280 × 720` with zero overflow. **PASS**
  - At `800x500`: `#game-canvas` rendered at `796.8 × 496.8` with all 4 top-right HUD buttons (`Audio: On (M)`, `Pause (P)`, `Reset Chamber (R)`, `Restart Run`) cleanly positioned inside `x=404.4..784.4`, zero clipping. **PASS**
- **Chamber I Full Live Playthrough**: Completed via real keyboard inputs (`KeyA`/`KeyW`/`KeyD`/`KeyS`/`KeyE`): pushed block `(4,7)` onto `(2,7)`, rotated Mirror 2 (`135°`) & Mirror 1 (`225°`), pulled lever `(2,3)`, verified `Receptors: 1 / 1 • Gate Open`, walked through Gate `(6,0)` → `"CHAMBER I CLEARED"` → clicked `"Enter Chamber II"`. **PASS**
- **Chamber II Live Playthrough (Partial / Blocked by Worker Timeout)**: Entered `"Chamber II: Sanctum of Osiris"` with `60s` timer, pulled Lever 1 `(3,8)` (beam fired North to Mirror 1 `(1,2)`), and pushed Block 1 `(5,7)` North onto Plate 1 `(5,6)` (lowering Barrier 1). Subsequent `webview_browser` calls timed out (`30000ms` worker timeout), so completing Mirror 1–3, Lever 2, Block 2, Gate `(7,0)`, and `"VICTORY"` in the live browser remains **PARTIAL / UNVERIFIED IN-BROWSER** (verified in `tests/m3.test.mjs`).
