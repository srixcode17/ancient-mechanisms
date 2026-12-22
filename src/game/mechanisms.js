/**
 * Mechanism simulation for Ancient Mechanisms:
 * - Levers (E / Space toggle)
 * - Pressure Plates (activated by player or push-block)
 * - Linked Barriers & Emitter Shutters
 * - Rotatable Bronze Mirrors (45° clockwise per interaction)
 * - Solar Receptors & Stone Tomb Gate progression
 */

import { castSolarBeams } from './raycaster.js';

const INTERACT_RANGE = 1.25;

export function findNearestInteractable(world) {
  const px = world.player.x;
  const py = world.player.y;
  let best = null;
  let bestDist = INTERACT_RANGE;

  for (const lever of world.levers || []) {
    const d = Math.hypot(lever.gx + 0.5 - px, lever.gy + 0.5 - py);
    if (d <= bestDist) {
      bestDist = d;
      best = { type: 'lever', entity: lever, gx: lever.gx, gy: lever.gy };
    }
  }

  for (const mirror of world.mirrors || []) {
    const d = Math.hypot(mirror.gx + 0.5 - px, mirror.gy + 0.5 - py);
    if (d <= bestDist) {
      bestDist = d;
      best = { type: 'mirror', entity: mirror, gx: mirror.gx, gy: mirror.gy };
    }
  }

  return best;
}

export function triggerInteraction(world) {
  const target = findNearestInteractable(world);
  if (!target) return null;

  if (target.type === 'lever') {
    target.entity.active = !target.entity.active;
    updateMechanisms(world);
    return target;
  }

  if (target.type === 'mirror') {
    target.entity.angle = (target.entity.angle + 45) % 360;
    updateMechanisms(world);
    return target;
  }

  return null;
}

export function updateMechanisms(world) {
  const p = world.player;
  const playerTileX = Math.floor(p.x);
  const playerTileY = Math.floor(p.y);

  // 1. Update pressure plates (player or push-block occupancy)
  for (const plate of world.plates || []) {
    const hasPlayer = playerTileX === plate.gx && playerTileY === plate.gy;
    const hasBlock = (world.pushBlocks || []).some(
      (b) => !b.moving && b.gx === plate.gx && b.gy === plate.gy
    );
    plate.active = hasPlayer || hasBlock;
  }

  // 2. Apply lever links (e.g. emitter shutters)
  for (const emitter of world.emitters || []) {
    if (emitter.linkedLeverId) {
      const lever = (world.levers || []).find((l) => l.id === emitter.linkedLeverId);
      if (lever) {
        emitter.shuttered = !lever.active;
      }
    }
  }

  // 3. Apply plate/lever links to barriers (skip shutterCycle barriers managed by celestialShutters.js)
  for (const barrier of world.barriers || []) {
    if (barrier.shutterCycle) continue;
    let shouldOpen = false;
    if (barrier.linkedPlateId) {
      const plate = (world.plates || []).find((pl) => pl.id === barrier.linkedPlateId);
      if (plate && plate.active) shouldOpen = true;
    }
    if (barrier.linkedLeverId) {
      const lever = (world.levers || []).find((lv) => lv.id === barrier.linkedLeverId);
      if (lever && lever.active) shouldOpen = true;
    }
    barrier.open = shouldOpen;
  }

  // 4. Cast solar beams and evaluate receptors
  castSolarBeams(world);

  // 5. Gate opens when all required receptors are powered AND any exit-required plates are active
  if (world.gate) {
    const required = (world.receptors || []).filter((r) => r.required !== false);
    const receptorsOk = required.length > 0 && required.every((r) => r.powered);
    const reqPlates = world.exitRequiresPlateIds || [];
    const platesOk = reqPlates.every((pid) => {
      const plate = (world.plates || []).find((p) => p.id === pid);
      return Boolean(plate && plate.active);
    });
    world.gate.open = receptorsOk && platesOk;
  }

  // 6. Check if explorer walked through the opened gate
  if (world.gate && world.gate.open) {
    if (playerTileX === world.gate.gx && playerTileY === world.gate.gy) {
      world.chamberCleared = true;
    }
  }

  // 7. Update nearest interactable prompt target
  world.nearestInteractable = findNearestInteractable(world);
}
