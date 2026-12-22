/**
 * 2D Solar Raycaster for Ancient Mechanisms.
 * Supports 8-orientation mirror reflections (45° increments),
 * a maximum of 8 reflections, and exact beam-blocking rules:
 * - Limestone walls block beams
 * - Closed barriers & closed gates block beams
 * - Push-blocks block beams
 * - Player & moving sarcophagi do NOT block beams
 */

import { TILE } from '../levels/levels.js';

export const MAX_REFLECTIONS = 8;

/**
 * Converts a mirror normal angle (degrees) to a unit vector in logical 2D tile space.
 * 0°=East (+1,0), 90°=South (0,+1), 180°=West (-1,0), 270°=North (0,-1).
 */
export function angleToVector(angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  let x = Math.cos(rad);
  let y = Math.sin(rad);
  if (Math.abs(x) < 1e-6) x = 0;
  if (Math.abs(y) < 1e-6) y = 0;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

/**
 * Computes reflected ray direction R = D - 2(D·N)N if ray hits the reflective front face (D·N < 0).
 * Returns null if the ray hits the back/side of the mirror.
 */
export function reflectDirection(dir, normalAngleDeg) {
  const n = angleToVector(normalAngleDeg);
  const dot = dir.x * n.x + dir.y * n.y;
  if (dot >= -1e-6) {
    return null; // Hit back or grazing edge of mirror
  }

  let rx = dir.x - 2 * dot * n.x;
  let ry = dir.y - 2 * dot * n.y;
  if (Math.abs(rx) < 1e-6) rx = 0;
  if (Math.abs(ry) < 1e-6) ry = 0;
  const len = Math.hypot(rx, ry) || 1;
  return { x: rx / len, y: ry / len };
}

function isBlockingTile(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) {
    return true;
  }

  // Open gate allows passage; closed gate blocks
  const gate = world.gate;
  if (gate && gate.gx === tx && gate.gy === ty) {
    return !gate.open;
  }

  if (world.grid[ty][tx] === TILE.WALL) {
    return true;
  }

  // Closed barriers block beams
  if (world.barriers) {
    for (const b of world.barriers) {
      if (b.gx === tx && b.gy === ty && !b.open) {
        return true;
      }
    }
  }

  // Push-blocks block beams
  if (world.pushBlocks) {
    for (const pb of world.pushBlocks) {
      if (pb.gx === tx && pb.gy === ty) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Traces all active solar emitters in the world.
 * Resets and updates receptor.powered states and returns beam segments for rendering.
 */
export function castSolarBeams(world) {
  const segments = [];

  for (const r of world.receptors || []) {
    r.powered = r.latch && r.latched ? true : false;
  }

  const maxStepsPerRay = world.cols + world.rows + 4;

  for (const emitter of world.emitters || []) {
    if (emitter.shuttered) continue;

    let curTx = emitter.gx;
    let curTy = emitter.gy;
    let dir = angleToVector(emitter.angle);
    let reflections = 0;

    for (let bounce = 0; bounce <= MAX_REFLECTIONS; bounce++) {
      const stepX = Math.sign(dir.x);
      const stepY = Math.sign(dir.y);
      if (stepX === 0 && stepY === 0) break;

      const startX = curTx + 0.5;
      const startY = curTy + 0.5;
      let endX = startX;
      let endY = startY;
      let nextMirror = null;

      for (let step = 1; step <= maxStepsPerRay; step++) {
        const nextTx = curTx + stepX;
        const nextTy = curTy + stepY;

        // Prevent diagonal beam from squeezing between two touching blockers
        if (stepX !== 0 && stepY !== 0) {
          if (
            isBlockingTile(world, curTx + stepX, curTy) &&
            isBlockingTile(world, curTx, curTy + stepY)
          ) {
            endX = curTx + 0.5 + stepX * 0.5;
            endY = curTy + 0.5 + stepY * 0.5;
            break;
          }
        }

        if (isBlockingTile(world, nextTx, nextTy)) {
          // Terminate cleanly at the entry edge of the blocking tile
          endX = nextTx + 0.5 - stepX * 0.5;
          endY = nextTy + 0.5 - stepY * 0.5;
          break;
        }

        curTx = nextTx;
        curTy = nextTy;
        endX = curTx + 0.5;
        endY = curTy + 0.5;

        // Check receptor hit
        const receptor = (world.receptors || []).find(
          (r) => r.gx === curTx && r.gy === curTy
        );
        if (receptor) {
          receptor.powered = true;
          if (receptor.latch) {
            receptor.latched = true;
          }
          if (!receptor.passThrough) {
            break;
          }
        }

        // Check mirror hit
        const mirror = (world.mirrors || []).find(
          (m) => m.gx === curTx && m.gy === curTy
        );
        if (mirror) {
          nextMirror = mirror;
          break;
        }

        // Another emitter housing absorbs the beam
        const otherEmitter = (world.emitters || []).find(
          (e) => e !== emitter && e.gx === curTx && e.gy === curTy
        );
        if (otherEmitter) {
          break;
        }
      }

      segments.push({
        x1: startX,
        y1: startY,
        x2: endX,
        y2: endY,
        bounce,
      });

      if (!nextMirror || reflections >= MAX_REFLECTIONS) {
        break;
      }

      const reflected = reflectDirection(dir, nextMirror.angle);
      if (!reflected) {
        break;
      }

      dir = reflected;
      reflections += 1;
    }
  }

  world.beams = segments;
  return segments;
}
