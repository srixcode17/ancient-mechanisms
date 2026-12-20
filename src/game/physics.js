/**
 * Logical 2D tile-space physics engine for Ancient Mechanisms.
 * Handles AABB collision, smooth axis-separated wall sliding,
 * and grid-aligned limestone block pushing.
 */

import { TILE } from '../levels/levels.js';

const EPS = 1e-4;
const PUSH_INTENT_DELAY = 0.08; // seconds of pressing into a block before it slides

function aabbOverlaps(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

export function isWallTile(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) {
    return true;
  }
  if (world.gate && world.gate.gx === tx && world.gate.gy === ty) {
    return !world.gate.open;
  }
  if (world.grid[ty][tx] === TILE.WALL) {
    return true;
  }
  if (world.barriers) {
    for (const b of world.barriers) {
      if (b.gx === tx && b.gy === ty && !b.open) {
        return true;
      }
    }
  }
  return false;
}

function isMechanismSolidAt(world, tx, ty) {
  const lists = [world.emitters, world.levers, world.mirrors, world.receptors];
  for (const list of lists) {
    if (!list) continue;
    for (const item of list) {
      if (item.gx === tx && item.gy === ty) return true;
    }
  }
  return false;
}

export function getBlockAtTile(world, tx, ty, ignoreBlock = null) {
  for (const block of world.pushBlocks) {
    if (block === ignoreBlock) continue;
    if (block.gx === tx && block.gy === ty) {
      return block;
    }
  }
  return null;
}

export function isTileFreeForBlock(world, tx, ty, block) {
  if (isWallTile(world, tx, ty)) return false;
  if (isMechanismSolidAt(world, tx, ty)) return false;
  if (world.gate && world.gate.gx === tx && world.gate.gy === ty) return false;
  if (getBlockAtTile(world, tx, ty, block)) return false;
  return true;
}

function getSolidAABBsNearPlayer(world, x, y, halfSize) {
  const solids = [];
  const minTx = Math.floor(x - halfSize - 1);
  const maxTx = Math.floor(x + halfSize + 1);
  const minTy = Math.floor(y - halfSize - 1);
  const maxTy = Math.floor(y + halfSize + 1);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isWallTile(world, tx, ty) || isMechanismSolidAt(world, tx, ty)) {
        solids.push({
          x1: tx,
          y1: ty,
          x2: tx + 1,
          y2: ty + 1,
          block: null,
        });
      }
    }
  }

  for (const block of world.pushBlocks) {
    // Use target tile (gx, gy) as solid footprint so nothing enters a sliding block's destination
    const bx1 = block.gx;
    const by1 = block.gy;
    solids.push({
      x1: bx1,
      y1: by1,
      x2: bx1 + 1,
      y2: by1 + 1,
      block,
    });
  }

  return solids;
}

function resolveAxis(world, player, delta, axis) {
  if (delta === 0) return null;

  if (axis === 'x') {
    player.x += delta;
  } else {
    player.y += delta;
  }

  const h = player.halfSize;
  const solids = getSolidAABBsNearPlayer(world, player.x, player.y, h);
  let touchedBlock = null;

  for (const s of solids) {
    const px1 = player.x - h;
    const py1 = player.y - h;
    const px2 = player.x + h;
    const py2 = player.y + h;

    if (!aabbOverlaps(px1, py1, px2, py2, s.x1, s.y1, s.x2, s.y2)) {
      continue;
    }

    if (axis === 'x') {
      if (delta > 0) {
        player.x = s.x1 - h - EPS;
      } else {
        player.x = s.x2 + h + EPS;
      }
    } else {
      if (delta > 0) {
        player.y = s.y1 - h - EPS;
      } else {
        player.y = s.y2 + h + EPS;
      }
    }

    if (s.block) {
      touchedBlock = s.block;
    }
  }

  return touchedBlock;
}

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

function updatePushBlocks(world, dt) {
  for (const block of world.pushBlocks) {
    if (!block.moving) continue;
    block.moveProgress += dt / block.moveDuration;
    if (block.moveProgress >= 1) {
      block.moveProgress = 1;
      block.moving = false;
      block.x = block.toX;
      block.y = block.toY;
    } else {
      const t = easeOutQuad(block.moveProgress);
      block.x = block.fromX + (block.toX - block.fromX) * t;
      block.y = block.fromY + (block.toY - block.fromY) * t;
    }
  }
}

export function tryStartBlockPush(world, block, dx, dy) {
  if (!block || block.moving) return false;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
  const targetGx = block.gx + dx;
  const targetGy = block.gy + dy;

  if (!isTileFreeForBlock(world, targetGx, targetGy, block)) {
    return false;
  }

  block.moving = true;
  block.fromX = block.x;
  block.fromY = block.y;
  block.gx = targetGx;
  block.gy = targetGy;
  block.toX = targetGx + 0.5;
  block.toY = targetGy + 0.5;
  block.moveProgress = 0;
  return true;
}

/**
 * Maps the player's facing vector (which may be diagonal) to a cardinal
 * unit direction { dx, dy } for grid-aligned block pushing.
 */
export function getCardinalFacing(player) {
  const fx = player.facingX ?? 0;
  const fy = player.facingY ?? -1;
  if (Math.abs(fx) >= Math.abs(fy)) {
    return { dx: fx >= 0 ? 1 : -1, dy: 0 };
  }
  return { dx: 0, dy: fy >= 0 ? 1 : -1 };
}

/**
 * Dedicated Q-key push action: checks the adjacent tile in front of the player's
 * cardinal facing direction and pushes any stationary block there 1 tile forward.
 */
export function triggerDedicatedPush(world) {
  const player = world.player;
  const { dx, dy } = getCardinalFacing(player);
  const adjGx = Math.floor(player.x) + dx;
  const adjGy = Math.floor(player.y) + dy;
  const block = getBlockAtTile(world, adjGx, adjGy);
  if (!block || block.moving) return null;
  return tryStartBlockPush(world, block, dx, dy) ? block : null;
}

/**
 * Advances logical-space physics by dt seconds.
 * @param {object} world - Chamber state from createChamberState
 * @param {{x: number, y: number}} moveDir - Normalized logical movement vector
 * @param {number} dt - Clamped delta time in seconds
 */
export function stepPhysics(world, moveDir, dt) {
  updatePushBlocks(world, dt);

  const player = world.player;
  const moving = moveDir.x !== 0 || moveDir.y !== 0;

  player.vx = moveDir.x * player.speed;
  player.vy = moveDir.y * player.speed;
  player.isMoving = moving;

  if (moving) {
    player.facingX = moveDir.x;
    player.facingY = moveDir.y;
    player.walkPhase += dt * 11;
  } else {
    player.walkPhase = 0;
  }

  const prevX = player.x;
  const prevY = player.y;

  // Axis-separated resolution enables smooth wall sliding
  const touchedX = resolveAxis(world, player, player.vx * dt, 'x');
  const touchedY = resolveAxis(world, player, player.vy * dt, 'y');

  // Check push intent against any touched stationary block
  const candidateBlock = touchedX || touchedY;
  if (moving && candidateBlock && !candidateBlock.moving) {
    const bx = candidateBlock.gx + 0.5;
    const by = candidateBlock.gy + 0.5;
    const relX = bx - player.x;
    const relY = by - player.y;

    let pushDx = 0;
    let pushDy = 0;
    if (Math.abs(relX) >= Math.abs(relY)) {
      pushDx = Math.sign(relX);
    } else {
      pushDy = Math.sign(relY);
    }

    const alignment = moveDir.x * pushDx + moveDir.y * pushDy;
    if (alignment > 0.25) {
      if (
        player.pushTargetId === candidateBlock.id &&
        player.pushDirX === pushDx &&
        player.pushDirY === pushDy
      ) {
        player.pushHoldTime += dt;
      } else {
        player.pushTargetId = candidateBlock.id;
        player.pushDirX = pushDx;
        player.pushDirY = pushDy;
        player.pushHoldTime = dt;
      }

      if (player.pushHoldTime >= PUSH_INTENT_DELAY) {
        tryStartBlockPush(world, candidateBlock, pushDx, pushDy);
        player.pushHoldTime = 0;
      }
    } else {
      player.pushTargetId = null;
      player.pushHoldTime = 0;
    }
  } else {
    player.pushTargetId = null;
    player.pushHoldTime = 0;
  }

  // Clamp within outer bounds as final safety net
  const h = player.halfSize;
  player.x = Math.max(h, Math.min(world.cols - h, player.x));
  player.y = Math.max(h, Math.min(world.rows - h, player.y));

  if (Math.hypot(player.x - prevX, player.y - prevY) < 0.0005 && moving) {
    player.walkPhase -= dt * 5;
  }
}
