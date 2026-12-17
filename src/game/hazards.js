/**
 * Patrolling Stone Sarcophagi (hazards) and timer/collision penalties.
 * - Moves smoothly between two logical tile endpoints at exact speed with endpoint pauses.
 * - On player collision (when invulnTimer === 0):
 *   - Deducts exactly 4 seconds (clamped >= 0)
 *   - Grants exactly 1.0 second of invulnerability
 *   - Returns player to the chamber entrance
 *   - Moving sarcophagi do NOT block solar beams.
 */

export const TRAP_PENALTY_SECONDS = 4;
export const TRAP_INVULN_SECONDS = 1.0;

function aabbOverlaps(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

export function stepHazards(world, dt) {
  const player = world.player;

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }

  for (const trap of world.traps || []) {
    let moveDt = dt;
    if (trap.pauseTimer > 0) {
      if (moveDt <= trap.pauseTimer) {
        trap.pauseTimer -= moveDt;
        continue;
      }
      moveDt -= trap.pauseTimer;
      trap.pauseTimer = 0;
    }

    const target = trap.direction === 1 ? trap.end : trap.start;
    const dx = target.x - trap.x;
    const dy = target.y - trap.y;
    const dist = Math.hypot(dx, dy);
    const step = trap.speed * moveDt;

    if (dist <= step || dist < 1e-6) {
      trap.x = target.x;
      trap.y = target.y;
      trap.direction *= -1;
      trap.pauseTimer = trap.pauseDuration;
    } else {
      trap.x += (dx / dist) * step;
      trap.y += (dy / dist) * step;
    }
  }

  // Check collision against player when not invulnerable
  if (player.invulnTimer > 0) {
    return false;
  }

  const ph = player.halfSize;
  for (const trap of world.traps || []) {
    const th = trap.halfSize;
    if (
      aabbOverlaps(
        player.x - ph,
        player.y - ph,
        player.x + ph,
        player.y + ph,
        trap.x - th,
        trap.y - th,
        trap.x + th,
        trap.y + th
      )
    ) {
      if (world.timeRemaining !== null) {
        world.timeRemaining = Math.max(0, world.timeRemaining - TRAP_PENALTY_SECONDS);
      }
      player.invulnTimer = TRAP_INVULN_SECONDS;
      player.x = world.playerSpawn.x;
      player.y = world.playerSpawn.y;
      player.vx = 0;
      player.vy = 0;
      player.pushTargetId = null;
      player.pushHoldTime = 0;
      return true;
    }
  }

  return false;
}
