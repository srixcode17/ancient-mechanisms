/**
 * Chamber III (The Astral Observatory) mechanics:
 * - Celestial Shutters: two independently timed barriers starting on Lever 2 activation.
 *   - Shutter 1: 8s period (0-4s CLOSED, 4-8s OPEN)
 *   - Shutter 2: 10s period (0-6s CLOSED, 6-10s OPEN)
 * - Starfall Zones: two periodic floor hazards.
 *   - Warning: 1.0s, Active: 1.5s, Recovery: remainder of cycle.
 *   - Player collision while active: -5s timer penalty (clamped >= 0), respawn at entrance, 1.0s invulnerability.
 *   - Does not damage push-blocks or block beams.
 */

export const STARFALL_WARNING_SECONDS = 1.0;
export const STARFALL_ACTIVE_SECONDS = 1.5;
export const STARFALL_PENALTY_SECONDS = 5;
export const STARFALL_INVULN_SECONDS = 1.0;

function aabbOverlaps(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

export function stepCelestialShutters(world, dt) {
  const shutterBarriers = (world.barriers || []).filter((b) => b.shutterCycle);
  if (shutterBarriers.length === 0) return;

  // One-shot activation when the linked lever is turned on (never resets every frame)
  if (!world.shuttersActive) {
    const triggerLeverId = shutterBarriers[0].linkedShutterLeverId;
    const lever = (world.levers || []).find((l) => l.id === triggerLeverId);
    if (lever && lever.active) {
      world.shuttersActive = true;
      world.shutterElapsed = 0;
    } else {
      for (const b of shutterBarriers) {
        b.open = false;
        b.phase = 0;
      }
      return;
    }
  }

  world.shutterElapsed = (world.shutterElapsed || 0) + dt;

  for (const b of shutterBarriers) {
    const { period, closedDuration } = b.shutterCycle;
    const phase = world.shutterElapsed % period;
    b.phase = phase;
    b.open = phase >= closedDuration;
  }
}

export function stepStarfallZones(world, dt) {
  const zones = world.starfallZones || [];
  if (zones.length === 0) return { hit: false, newlyWarned: [], newlyActive: [] };

  const newlyWarned = [];
  const newlyActive = [];

  for (const z of zones) {
    const prevState = z.state;
    z.phase = (z.phase + dt) % z.period;

    if (z.phase < STARFALL_WARNING_SECONDS) {
      z.state = 'warning';
    } else if (z.phase < STARFALL_WARNING_SECONDS + STARFALL_ACTIVE_SECONDS) {
      z.state = 'active';
    } else {
      z.state = 'recovery';
    }

    if (z.state !== prevState) {
      if (z.state === 'warning') newlyWarned.push(z);
      else if (z.state === 'active') newlyActive.push(z);
    }
  }

  const player = world.player;
  if (!player || player.invulnTimer > 0) {
    return { hit: false, newlyWarned, newlyActive };
  }

  const ph = player.halfSize;
  for (const z of zones) {
    if (z.state !== 'active') continue;
    if (
      aabbOverlaps(
        player.x - ph,
        player.y - ph,
        player.x + ph,
        player.y + ph,
        z.gx,
        z.gy,
        z.gx + 1,
        z.gy + 1
      )
    ) {
      if (world.timeRemaining !== null) {
        world.timeRemaining = Math.max(0, world.timeRemaining - STARFALL_PENALTY_SECONDS);
      }
      player.invulnTimer = STARFALL_INVULN_SECONDS;
      player.x = world.playerSpawn.x;
      player.y = world.playerSpawn.y;
      player.vx = 0;
      player.vy = 0;
      player.pushTargetId = null;
      player.pushHoldTime = 0;
      return { hit: true, newlyWarned, newlyActive, hitZone: z };
    }
  }

  return { hit: false, newlyWarned, newlyActive };
}
