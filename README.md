# Ancient Mechanisms (Adventure G0631)

An isometric 2D Egyptian tomb puzzle-adventure built with HTML5 Canvas, CSS3, and Vanilla JavaScript ES Modules (zero external frameworks or dependencies, GitHub Pages ready).

## Features
- **2:1 Isometric Tomb Renderer**: Dark sandstone diamond-beveled floors, elevated limestone walls, recessed glowing floor conduits, carved push-blocks, bronze mechanisms, and painter's-algorithm depth sorting.
- **Solar Reflection Raycasting**: 8-orientation bronze mirrors rotating `45°` clockwise per interaction, real vector reflection math, up to `8` reflections, and pass-through/terminal solar receptors.
- **Two Complete Chambers**:
  - **Chamber I — Hall of the Rising Sun**: Infinite-time training chamber introducing levers, pressure plates, limestone push-blocks, barriers, and mirror reflection.
  - **Chamber II — Sanctum of Osiris**: 60-second timed chamber with 2 levers, 2 pressure plates, 2 push-blocks, 3 mirrors, 2 solar receptors, and 2 patrolling stone sarcophagi.
- **Synthesized Web Audio & Game Feel**: `Master` / `SFX` / `Ambience` / `UI` audio buses, `100ms` trauma camera shake, short hit-stop, gold/crimson flash feedback, and pooled particles.

## Controls
- **Move**: `WASD` or `Arrow Keys` (screen-aligned 8-directional movement)
- **Push Block**: `Q` (pushes an adjacent block 1 tile in your cardinal facing direction; walk-into-block pushing is also preserved)
- **Interact (Levers / Mirrors)**: `E` or `Space`
- **Reset Current Chamber**: `R` (or **Reset Chamber (R)** button)
- **Restart Full Run**: **Restart Run** button in HUD
- **Pause / Resume**: `P` or `Escape`
- **Mute / Unmute Audio**: `M` (or **Audio: On / Muted** button)

## Local Run Instructions
Because ES Modules require an HTTP server (rather than `file://`), serve the root folder with any static server:

```bash
npx serve -l 4173 .
# or
python -m http.server 4173
```

Then open `http://localhost:4173/` in a modern browser.

## Automated Tests
```bash
node tests/m1.test.mjs
node tests/m2.test.mjs
node tests/m3.test.mjs
node tests/m3_audit.test.mjs
node tests/m4.test.mjs
node tests/push-control.test.mjs
```

## Project Structure
```text
index.html
style.css
README.md
src/
  main.js
  audio/
    audioManager.js
  core/
    engine.js
    input.js
    stateMachine.js
  game/
    hazards.js
    mechanisms.js
    physics.js
    raycaster.js
  levels/
    levels.js
  render/
    effects.js
    iso.js
    renderer.js
  ui/
    screens.js
tests/
  m1.test.mjs
  m2.test.mjs
  m3.test.mjs
  m3_audit.test.mjs
  m4.test.mjs
  push-control.test.mjs
```

## GitHub Pages Deployment
All paths are relative (`style.css`, `src/main.js`) with no build step or backend required. To deploy:
1. Push the repository to GitHub.
2. In **Settings → Pages**, set Source to **Deploy from a branch** (`main`, `/ (root)`).
3. Open the published GitHub Pages URL.

## Chamber III — The Astral Observatory (Milestone 5)
- **Grid**: `16×12`, **Timer**: `60s`, **New mechanics**:
  - **Celestial Shutters**: independently timed energy barriers (S1: 8s, S2: 10s) activated by Lever 2.
  - **Starfall Zones**: periodic floor hazards (`-5s` penalty, respawn, `1.0s` invulnerability).
- **Run Milestone 5 tests**: `node tests/m5.test.mjs`
