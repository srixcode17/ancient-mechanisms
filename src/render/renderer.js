/**
 * 2:1 Isometric Egyptian Tomb Renderer.
 * Renders dark sandstone floors, recessed conduits, elevated limestone walls,
 * levers, pressure plates, barriers, emitters, 8-orientation bronze mirrors,
 * solar receptors, glowing solar beams, stone tomb gate, and explorer
 * with painter's-algorithm depth sorting.
 */

import { TILE } from '../levels/levels.js';
import { angleToVector } from '../game/raycaster.js';
import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  TILE_W,
  TILE_H,
  computeChamberOrigin,
  tileToScreen,
} from './iso.js';

const WALL_HEIGHT = 36;
const BLOCK_HEIGHT = 24;
const BEAM_ELEVATION = -14;

const SANDSTONE_SHADES = ['#3a2b20', '#34261c', '#3e2e22'];

export class TombRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.elapsed = 0;
    this.animState = new Map();

    // Pre-allocated dust motes (zero per-frame allocations)
    this.motes = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 197) % LOGICAL_WIDTH,
      y: (i * 113) % LOGICAL_HEIGHT,
      r: 0.9 + (i % 3) * 0.55,
      speedY: 5 + (i % 5) * 2.2,
      phase: i * 0.7,
    }));
  }

  _approach(key, target, speed, dt) {
    const cur = this.animState.has(key) ? this.animState.get(key) : target;
    const next = cur + (target - cur) * Math.min(1, dt * speed);
    this.animState.set(key, next);
    return next;
  }

  _approachAngle(key, targetDeg, speed, dt) {
    const cur = this.animState.has(key) ? this.animState.get(key) : targetDeg;
    let diff = ((targetDeg - cur + 540) % 360) - 180;
    const next = cur + diff * Math.min(1, dt * speed);
    this.animState.set(key, next);
    return next;
  }

  render(world, dt, effects = null) {
    this.elapsed += dt;
    const ctx = this.ctx;
    const origin = computeChamberOrigin(world.cols, world.rows, WALL_HEIGHT);
    const shake = effects ? effects.getShakeOffset() : { x: 0, y: 0 };

    // 1. Deep tomb / astral background
    this._drawBackground(ctx, world.theme);

    ctx.save();
    if (shake.x !== 0 || shake.y !== 0) {
      ctx.translate(shake.x, shake.y);
    }

    // 2. Dark sandstone floor tiles + wall ambient shadows
    this._drawFloor(ctx, world, origin);

    // 3. Recessed floor conduits, trap patrol grooves & floor-mounted pressure plates / open barriers
    this._drawConduits(ctx, world, origin);
    this._drawTrapTracks(ctx, world.traps || [], origin);
    for (const plate of world.plates || []) {
      this._drawPressurePlate(ctx, plate, origin);
    }
    for (const barrier of world.barriers || []) {
      if (barrier.open) {
        this._drawBarrierFloorSlot(ctx, barrier, origin);
      }
    }
    for (const zone of world.starfallZones || []) {
      this._drawStarfallZone(ctx, zone, origin);
    }

    // 4. Painter's-algorithm depth-sorted 3D objects
    const drawList = [];

    for (let ty = 0; ty < world.rows; ty++) {
      for (let tx = 0; tx < world.cols; tx++) {
        if (world.grid[ty][tx] === TILE.WALL) {
          drawList.push({
            depth: tx + 0.5 + (ty + 0.5),
            order: 0,
            draw: () => this._drawWallBlock(ctx, tx, ty, origin),
          });
        }
      }
    }

    if (world.gate) {
      drawList.push({
        depth: world.gate.gx + 0.5 + (world.gate.gy + 0.5),
        order: 0,
        draw: () => this._drawGate(ctx, world.gate, origin),
      });
    }

    for (const barrier of world.barriers || []) {
      const h = this._approach(`barrier:${world.levelId}:${barrier.id}`, barrier.open ? 0 : 30, 14, dt);
      if (h > 1) {
        drawList.push({
          depth: barrier.gx + 0.5 + (barrier.gy + 0.5),
          order: 1,
          draw: () => this._drawAnimatedBarrier(ctx, barrier, origin, h),
        });
      }
    }

    for (const emitter of world.emitters || []) {
      drawList.push({
        depth: emitter.gx + 0.5 + (emitter.gy + 0.5),
        order: 1,
        draw: () => this._drawEmitter(ctx, emitter, origin),
      });
    }

    for (const lever of world.levers || []) {
      const tilt = this._approach(`lever:${world.levelId}:${lever.id}`, lever.active ? 10 : -10, 16, dt);
      drawList.push({
        depth: lever.gx + 0.5 + (lever.gy + 0.5),
        order: 1,
        draw: () => this._drawLever(ctx, lever, origin, tilt),
      });
    }

    for (const mirror of world.mirrors || []) {
      const visAngle = this._approachAngle(`mirror:${world.levelId}:${mirror.id}`, mirror.angle, 18, dt);
      drawList.push({
        depth: mirror.gx + 0.5 + (mirror.gy + 0.5),
        order: 1,
        draw: () => this._drawMirror(ctx, mirror, origin, visAngle),
      });
    }

    for (const receptor of world.receptors || []) {
      drawList.push({
        depth: receptor.gx + 0.5 + (receptor.gy + 0.5),
        order: 1,
        draw: () => this._drawReceptor(ctx, receptor, origin),
      });
    }

    for (const block of world.pushBlocks || []) {
      drawList.push({
        depth: block.x + block.y,
        order: 2,
        draw: () => this._drawPushBlock(ctx, block, origin),
      });
    }

    for (const trap of world.traps || []) {
      drawList.push({
        depth: trap.x + trap.y,
        order: 2,
        draw: () => this._drawSarcophagus(ctx, trap, origin),
      });
    }

    const p = world.player;
    drawList.push({
      depth: p.x + p.y,
      order: 3,
      draw: () => this._drawExplorer(ctx, p, origin),
    });

    drawList.sort((a, b) => a.depth - b.depth || a.order - b.order);
    for (const item of drawList) {
      item.draw();
    }

    // 5. Reflected Solar Beams (elevated golden rays)
    this._drawSolarBeams(ctx, world.beams || [], origin);

    // 6. Interaction prompt badge above nearest lever/mirror
    if (world.nearestInteractable && !world.chamberCleared) {
      this._drawInteractPrompt(ctx, world.nearestInteractable, origin);
    }

    // 7. Pooled particles (inside world camera shake space)
    if (effects) {
      this._drawParticles(ctx, effects.particles);
    }

    ctx.restore(); // End camera shake transform

    // 8. Subtle floating tomb dust motes & flash overlay
    this._drawDustMotes(ctx, dt);
    if (effects && effects.flashAlpha > 0.005) {
      this._drawFlashOverlay(ctx, effects.flashColor, effects.flashAlpha);
    }
  }

  _drawBackground(ctx, theme = 'solar') {
    if (theme === 'astral') {
      ctx.fillStyle = '#070d1c';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const grad = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.45,
        40,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        560
      );
      grad.addColorStop(0, 'rgba(30, 68, 128, 0.34)');
      grad.addColorStop(0.6, 'rgba(14, 28, 58, 0.22)');
      grad.addColorStop(1, 'rgba(4, 7, 16, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      return;
    }

    ctx.fillStyle = '#0e0a07';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const grad = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.48,
      40,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      540
    );
    grad.addColorStop(0, 'rgba(92, 62, 34, 0.28)');
    grad.addColorStop(0.6, 'rgba(34, 22, 14, 0.14)');
    grad.addColorStop(1, 'rgba(8, 5, 3, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  _drawFloor(ctx, world, origin) {
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;

    for (let ty = 0; ty < world.rows; ty++) {
      for (let tx = 0; tx < world.cols; tx++) {
        if (world.grid[ty][tx] === TILE.WALL) continue;

        const top = tileToScreen(tx, ty, origin);
        const right = { x: top.x + hw, y: top.y + hh };
        const bottom = { x: top.x, y: top.y + TILE_H };
        const left = { x: top.x - hw, y: top.y + hh };

        const astralShades = ['#1c273d', '#172135', '#212e47'];
        const palette = world.theme === 'astral' ? astralShades : SANDSTONE_SHADES;
        const shade = palette[(tx * 7 + ty * 13) % palette.length];
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(right.x, right.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.lineTo(left.x, left.y);
        ctx.closePath();
        ctx.fillStyle = shade;
        ctx.fill();

        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(left.x + 2, left.y);
        ctx.lineTo(top.x, top.y + 1.5);
        ctx.lineTo(right.x - 2, right.y);
        ctx.strokeStyle = 'rgba(214, 170, 114, 0.16)';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(left.x + 2, left.y);
        ctx.lineTo(bottom.x, bottom.y - 1.5);
        ctx.lineTo(right.x - 2, right.y);
        ctx.strokeStyle = 'rgba(14, 8, 5, 0.45)';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(top.x, top.y + 4);
        ctx.lineTo(right.x - 8, right.y);
        ctx.lineTo(bottom.x, bottom.y - 4);
        ctx.lineTo(left.x + 8, left.y);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(25, 17, 11, 0.32)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const wallNorth = ty > 0 && world.grid[ty - 1][tx] === TILE.WALL;
        const wallWest = tx > 0 && world.grid[ty][tx - 1] === TILE.WALL;
        if (wallNorth || wallWest) {
          ctx.beginPath();
          ctx.moveTo(top.x, top.y);
          ctx.lineTo(right.x, right.y);
          ctx.lineTo(bottom.x, bottom.y);
          ctx.lineTo(left.x, left.y);
          ctx.closePath();
          ctx.fillStyle = wallNorth && wallWest ? 'rgba(8, 5, 3, 0.28)' : 'rgba(8, 5, 3, 0.16)';
          ctx.fill();
        }
      }
    }
  }

  _isConduitActive(world, conduit) {
    if (conduit.sourceType === 'lever') {
      const l = (world.levers || []).find((x) => x.id === conduit.sourceId);
      return Boolean(l && l.active);
    }
    if (conduit.sourceType === 'plate') {
      const p = (world.plates || []).find((x) => x.id === conduit.sourceId);
      return Boolean(p && p.active);
    }
    if (conduit.sourceType === 'receptor') {
      const r = (world.receptors || []).find((x) => x.id === conduit.sourceId);
      return Boolean(r && r.powered);
    }
    return false;
  }

  _drawConduits(ctx, world, origin) {
    for (const conduit of world.conduits || []) {
      if (!conduit.points || conduit.points.length < 2) continue;
      const active = this._isConduitActive(world, conduit);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Recessed sandstone channel
      ctx.beginPath();
      conduit.points.forEach(([tx, ty], i) => {
        const pt = tileToScreen(tx + 0.5, ty + 0.5, origin);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.strokeStyle = '#18110b';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Inner hieroglyphic inlay
      ctx.strokeStyle = active
        ? conduit.sourceType === 'receptor'
          ? '#ffd670'
          : '#4de2d1'
        : 'rgba(130, 102, 68, 0.35)';
      ctx.lineWidth = active ? 2.5 : 1.5;
      if (active) {
        ctx.shadowColor = conduit.sourceType === 'receptor' ? '#ffd670' : '#4de2d1';
        ctx.shadowBlur = 8;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPressurePlate(ctx, plate, origin) {
    const center = tileToScreen(plate.gx + 0.5, plate.gy + 0.5, origin);
    const hw = 18;
    const hh = 9;
    const pressOffset = plate.active ? 2 : 0;

    // Outer recessed rim
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - hh - 2);
    ctx.lineTo(center.x + hw + 3, center.y);
    ctx.lineTo(center.x, center.y + hh + 2);
    ctx.lineTo(center.x - hw - 3, center.y);
    ctx.closePath();
    ctx.fillStyle = '#1e150e';
    ctx.fill();

    // Inner bronze plate
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - hh + pressOffset);
    ctx.lineTo(center.x + hw, center.y + pressOffset);
    ctx.lineTo(center.x, center.y + hh + pressOffset);
    ctx.lineTo(center.x - hw, center.y + pressOffset);
    ctx.closePath();
    ctx.fillStyle = plate.active ? '#338d86' : '#85653d';
    ctx.fill();
    ctx.strokeStyle = plate.active ? '#4de2d1' : '#c9a362';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hieroglyphic diamond mark
    ctx.beginPath();
    ctx.arc(center.x, center.y + pressOffset, 3, 0, Math.PI * 2);
    ctx.fillStyle = plate.active ? '#ffd670' : '#42301d';
    ctx.fill();
  }

  _drawBarrierFloorSlot(ctx, barrier, origin) {
    const center = tileToScreen(barrier.gx + 0.5, barrier.gy + 0.5, origin);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - 10);
    ctx.lineTo(center.x + 20, center.y);
    ctx.lineTo(center.x, center.y + 10);
    ctx.lineTo(center.x - 20, center.y);
    ctx.closePath();
    ctx.fillStyle = '#1a120c';
    ctx.fill();
    ctx.strokeStyle = '#4de2d1';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  _drawStarfallZone(ctx, zone, origin) {
    const center = tileToScreen(zone.gx + 0.5, zone.gy + 0.5, origin);
    const hw = TILE_W * 0.42;
    const hh = TILE_H * 0.42;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - hh);
    ctx.lineTo(center.x + hw, center.y);
    ctx.lineTo(center.x, center.y + hh);
    ctx.lineTo(center.x - hw, center.y);
    ctx.closePath();

    if (zone.state === 'warning') {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 18);
      ctx.fillStyle = `rgba(90, 195, 255, ${0.24 + pulse * 0.24})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(170, 232, 255, ${0.6 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (zone.state === 'active') {
      ctx.fillStyle = 'rgba(215, 245, 255, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // White-blue vertical impact beam
      const grad = ctx.createLinearGradient(center.x, center.y - 140, center.x, center.y + 8);
      grad.addColorStop(0, 'rgba(130, 215, 255, 0)');
      grad.addColorStop(0.75, 'rgba(175, 235, 255, 0.48)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(center.x - 16, center.y - 140, 32, 146);
    } else {
      ctx.strokeStyle = 'rgba(90, 165, 225, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawAnimatedBarrier(ctx, barrier, origin, height) {
    const center = tileToScreen(barrier.gx + 0.5, barrier.gy + 0.5, origin);
    const isShutter = Boolean(barrier.shutterCycle);
    const verts = this._drawIsoPrism(ctx, center.x, center.y, 0.42, height, isShutter
      ? {
          top: '#2d6399',
          left: '#1c426b',
          right: '#122b47',
          edge: 'rgba(120, 210, 255, 0.65)',
          highlight: 'rgba(140, 230, 255, 0.65)',
        }
      : {
          top: '#9c7848',
          left: '#6e512e',
          right: '#4f391f',
          edge: 'rgba(20, 14, 8, 0.85)',
          highlight: 'rgba(228, 184, 92, 0.45)',
        });

    if (height > 10) {
      const midY = (verts.tBottom.y + verts.bBottom.y) * 0.5;
      ctx.fillStyle = isShutter ? 'rgba(104, 226, 255, 0.88)' : 'rgba(77, 226, 209, 0.75)';
      ctx.fillRect(verts.tBottom.x - 3, midY - 4, 6, Math.min(10, height * 0.35));
    }
  }

  _drawGate(ctx, gate, origin) {
    const center = tileToScreen(gate.gx + 0.5, gate.gy + 0.5, origin);

    if (gate.open) {
      // Glowing open tomb threshold
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(center.x, center.y - 14);
      ctx.lineTo(center.x + 28, center.y);
      ctx.lineTo(center.x, center.y + 14);
      ctx.lineTo(center.x - 28, center.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 214, 112, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#ffd670';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Side stone pillars framing open exit
      this._drawIsoPrism(ctx, center.x - 22, center.y - 8, 0.12, 36, {
        top: '#d4b888',
        left: '#9a7f57',
        right: '#6f593b',
        edge: '#24180e',
        highlight: '#fff0c8',
      });
      this._drawIsoPrism(ctx, center.x + 22, center.y + 8, 0.12, 36, {
        top: '#d4b888',
        left: '#9a7f57',
        right: '#6f593b',
        edge: '#24180e',
        highlight: '#fff0c8',
      });
      ctx.restore();
    } else {
      // Heavy sealed stone & bronze tomb gate
      const verts = this._drawIsoPrism(ctx, center.x, center.y, 0.48, WALL_HEIGHT, {
        top: '#b38e54',
        left: '#7a5c34',
        right: '#594224',
        edge: '#1e140b',
        highlight: 'rgba(255, 214, 112, 0.45)',
      });
      // Sun-disk seal on closed gate
      const sealY = (verts.tBottom.y + verts.bBottom.y) * 0.5;
      ctx.beginPath();
      ctx.arc(verts.tBottom.x, sealY, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#3b2b1a';
      ctx.fill();
      ctx.strokeStyle = '#e4b85c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  _drawLever(ctx, lever, origin, tilt = lever.active ? 10 : -10) {
    const center = tileToScreen(lever.gx + 0.5, lever.gy + 0.5, origin);
    this._drawIsoPrism(ctx, center.x, center.y, 0.28, 10, {
      top: '#a9854c',
      left: '#785a30',
      right: '#543e1f',
      edge: '#1c130a',
      highlight: 'rgba(255, 224, 150, 0.45)',
    });

    const baseX = center.x;
    const baseY = center.y - 10;
    const tipX = baseX + tilt;
    const tipY = baseY - 16;

    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = '#c9a362';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = lever.active ? '#4de2d1' : '#8d4332';
    ctx.fill();
    ctx.strokeStyle = '#24170c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  _drawEmitter(ctx, emitter, origin) {
    const center = tileToScreen(emitter.gx + 0.5, emitter.gy + 0.5, origin);
    this._drawIsoPrism(ctx, center.x, center.y, 0.36, 18, {
      top: '#b8904a',
      left: '#856430',
      right: '#5e451e',
      edge: '#1e140a',
      highlight: 'rgba(255, 225, 150, 0.5)',
    });

    const dir = angleToVector(emitter.angle);
    const sx = dir.x - dir.y;
    const sy = (dir.x + dir.y) * 0.5;
    const sLen = Math.hypot(sx, sy) || 1;
    const lensX = center.x + (sx / sLen) * 9;
    const lensY = center.y + BEAM_ELEVATION + (sy / sLen) * 4.5;

    ctx.beginPath();
    ctx.arc(lensX, lensY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = emitter.shuttered ? '#2c2218' : '#ffd670';
    ctx.fill();
    ctx.strokeStyle = emitter.shuttered ? '#6e563a' : '#fff5c0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  _drawMirror(ctx, mirror, origin, visAngle = mirror.angle) {
    const center = tileToScreen(mirror.gx + 0.5, mirror.gy + 0.5, origin);

    // Bronze pedestal
    this._drawIsoPrism(ctx, center.x, center.y, 0.32, 10, {
      top: '#b58d4a',
      left: '#7f5f2d',
      right: '#59421d',
      edge: '#1e140a',
      highlight: 'rgba(255, 224, 150, 0.45)',
    });

    // Normal vector in logical space -> isometric screen space
    const n = angleToVector(visAngle);
    const nScreenX = n.x - n.y;
    const nScreenY = (n.x + n.y) * 0.5;
    const nLen = Math.hypot(nScreenX, nScreenY) || 1;
    const nx = nScreenX / nLen;
    const ny = nScreenY / nLen;

    // Mirror plane tangent is perpendicular to normal in screen space
    const tx = -ny;
    const ty = nx;

    const pivotX = center.x;
    const pivotY = center.y + BEAM_ELEVATION;
    const halfSpan = 14;
    const x1 = pivotX - tx * halfSpan;
    const y1 = pivotY - ty * halfSpan * 0.7;
    const x2 = pivotX + tx * halfSpan;
    const y2 = pivotY + ty * halfSpan * 0.7;

    // Bronze backing
    ctx.beginPath();
    ctx.moveTo(x1 - nx * 2.5, y1 - ny * 2.5);
    ctx.lineTo(x2 - nx * 2.5, y2 - ny * 2.5);
    ctx.strokeStyle = '#5c411d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Reflective silver-gold face
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#9ef3eb';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Facing normal indicator pip so orientation is always unambiguous
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX + nx * 10, pivotY + ny * 8);
    ctx.strokeStyle = '#ffd670';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  _drawReceptor(ctx, receptor, origin) {
    const center = tileToScreen(receptor.gx + 0.5, receptor.gy + 0.5, origin);
    this._drawIsoPrism(ctx, center.x, center.y, 0.34, 14, {
      top: '#b58d4a',
      left: '#7f5f2d',
      right: '#59421d',
      edge: '#1e140a',
      highlight: 'rgba(255, 224, 150, 0.45)',
    });

    const cy = center.y + BEAM_ELEVATION - 2;
    ctx.save();
    if (receptor.powered) {
      ctx.shadowColor = '#ffd670';
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.moveTo(center.x, cy - 10);
    ctx.lineTo(center.x + 7, cy);
    ctx.lineTo(center.x, cy + 8);
    ctx.lineTo(center.x - 7, cy);
    ctx.closePath();
    ctx.fillStyle = receptor.powered ? '#ffd670' : '#2b474d';
    ctx.fill();
    ctx.strokeStyle = receptor.powered ? '#fff7d1' : '#4de2d1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawSolarBeams(ctx, beams, origin) {
    if (!beams.length) return;

    const pulse = 0.85 + 0.15 * Math.sin(this.elapsed * 8);
    ctx.save();
    ctx.lineCap = 'round';

    for (const seg of beams) {
      const p1 = tileToScreen(seg.x1, seg.y1, origin);
      const p2 = tileToScreen(seg.x2, seg.y2, origin);

      // Outer golden glow
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y + BEAM_ELEVATION);
      ctx.lineTo(p2.x, p2.y + BEAM_ELEVATION);
      ctx.strokeStyle = `rgba(255, 196, 64, ${(0.38 * pulse).toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.stroke();

      // Inner bright solar core
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y + BEAM_ELEVATION);
      ctx.lineTo(p2.x, p2.y + BEAM_ELEVATION);
      ctx.strokeStyle = '#fff3b8';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Endpoint flare
      ctx.beginPath();
      ctx.arc(p2.x, p2.y + BEAM_ELEVATION, 4.2 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 240, 175, 0.78)';
      ctx.fill();
    }

    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    ctx.save();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFlashOverlay(ctx, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.2,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.62
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.restore();
  }

  _drawInteractPrompt(ctx, interactable, origin) {
    const pos = tileToScreen(interactable.gx + 0.5, interactable.gy + 0.5, origin);
    const bob = Math.sin(this.elapsed * 5) * 2.5;
    const x = pos.x;
    const y = pos.y - 40 + bob;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 13, 9, 0.88)';
    ctx.strokeStyle = '#4de2d1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x - 13, y - 11, 26, 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd670';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', x, y - 0.5);
    ctx.restore();
  }

  _drawIsoPrism(ctx, cx, cy, halfTile, height, palette) {
    const hw = (TILE_W / 2) * halfTile * 2;
    const hh = (TILE_H / 2) * halfTile * 2;

    const bTop = { x: cx, y: cy - hh };
    const bRight = { x: cx + hw, y: cy };
    const bBottom = { x: cx, y: cy + hh };
    const bLeft = { x: cx - hw, y: cy };

    const tTop = { x: bTop.x, y: bTop.y - height };
    const tRight = { x: bRight.x, y: bRight.y - height };
    const tBottom = { x: bBottom.x, y: bBottom.y - height };
    const tLeft = { x: bLeft.x, y: bLeft.y - height };

    ctx.beginPath();
    ctx.moveTo(tLeft.x, tLeft.y);
    ctx.lineTo(tBottom.x, tBottom.y);
    ctx.lineTo(bBottom.x, bBottom.y);
    ctx.lineTo(bLeft.x, bLeft.y);
    ctx.closePath();
    ctx.fillStyle = palette.left;
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tBottom.x, tBottom.y);
    ctx.lineTo(tRight.x, tRight.y);
    ctx.lineTo(bRight.x, bRight.y);
    ctx.lineTo(bBottom.x, bBottom.y);
    ctx.closePath();
    ctx.fillStyle = palette.right;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tTop.x, tTop.y);
    ctx.lineTo(tRight.x, tRight.y);
    ctx.lineTo(tBottom.x, tBottom.y);
    ctx.lineTo(tLeft.x, tLeft.y);
    ctx.closePath();
    ctx.fillStyle = palette.top;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tLeft.x + 2, tLeft.y);
    ctx.lineTo(tTop.x, tTop.y + 1.5);
    ctx.lineTo(tRight.x - 2, tRight.y);
    ctx.strokeStyle = palette.highlight;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    return { tTop, tRight, tBottom, tLeft, bBottom, bLeft, bRight };
  }

  _drawWallBlock(ctx, tx, ty, origin) {
    const center = tileToScreen(tx + 0.5, ty + 0.5, origin);
    const verts = this._drawIsoPrism(ctx, center.x, center.y, 0.5, WALL_HEIGHT, {
      top: '#c7ab7e',
      left: '#9a7f57',
      right: '#6f593b',
      edge: 'rgba(34, 23, 14, 0.65)',
      highlight: 'rgba(255, 237, 200, 0.35)',
    });

    const midYOffset = WALL_HEIGHT * 0.52;
    ctx.beginPath();
    ctx.moveTo(verts.tLeft.x, verts.tLeft.y + midYOffset);
    ctx.lineTo(verts.tBottom.x, verts.tBottom.y + midYOffset);
    ctx.lineTo(verts.tRight.x, verts.tRight.y + midYOffset);
    ctx.strokeStyle = 'rgba(42, 29, 17, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if ((tx + ty) % 3 === 0) {
      const gx = (verts.tBottom.x + verts.tRight.x) * 0.5;
      const gy = (verts.tBottom.y + verts.tRight.y) * 0.5 + WALL_HEIGHT * 0.28;
      ctx.fillStyle = 'rgba(77, 226, 209, 0.35)';
      ctx.fillRect(gx - 2, gy - 3, 4, 6);
      ctx.fillStyle = 'rgba(228, 184, 92, 0.45)';
      ctx.fillRect(gx - 4, gy - 1, 8, 1.5);
    }
  }

  _drawPushBlock(ctx, block, origin) {
    const center = tileToScreen(block.x, block.y, origin);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + 3, 25, 12.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 4, 2, 0.45)';
    ctx.fill();
    ctx.restore();

    const verts = this._drawIsoPrism(ctx, center.x, center.y, 0.44, BLOCK_HEIGHT, {
      top: '#d7be92',
      left: '#ab8f63',
      right: '#7c6442',
      edge: 'rgba(30, 20, 12, 0.75)',
      highlight: 'rgba(255, 244, 214, 0.45)',
    });

    const topCenterY = (verts.tTop.y + verts.tBottom.y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(center.x, topCenterY - 5.5);
    ctx.lineTo(center.x + 11, topCenterY);
    ctx.lineTo(center.x, topCenterY + 5.5);
    ctx.lineTo(center.x - 11, topCenterY);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(228, 184, 92, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(center.x, topCenterY, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#4de2d1';
    ctx.fill();
  }

  _drawTrapTracks(ctx, traps, origin) {
    for (const trap of traps) {
      const p1 = tileToScreen(trap.start.x, trap.start.y, origin);
      const p2 = tileToScreen(trap.end.x, trap.end.y, origin);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(180, 68, 46, 0.35)';
      ctx.lineWidth = 5;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawSarcophagus(ctx, trap, origin) {
    const center = tileToScreen(trap.x, trap.y, origin);
    const hover = Math.sin(this.elapsed * 6) * 1.5;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + 2, 20, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 3, 2, 0.5)';
    ctx.fill();
    ctx.restore();

    const verts = this._drawIsoPrism(ctx, center.x, center.y + hover, 0.36, 22, {
      top: '#a88450',
      left: '#6e522c',
      right: '#4d381c',
      edge: 'rgba(24, 14, 8, 0.85)',
      highlight: 'rgba(240, 198, 120, 0.45)',
    });

    // Crimson/gold warning band & glowing eyes on top face
    const topCenterY = (verts.tTop.y + verts.tBottom.y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(center.x, topCenterY - 4);
    ctx.lineTo(center.x + 8, topCenterY);
    ctx.lineTo(center.x, topCenterY + 4);
    ctx.lineTo(center.x - 8, topCenterY);
    ctx.closePath();
    ctx.fillStyle = '#c43b2b';
    ctx.fill();
    ctx.strokeStyle = '#ffd670';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing eye pips
    ctx.fillStyle = '#ff6b4a';
    ctx.fillRect(center.x - 3, topCenterY - 1, 2, 2);
    ctx.fillRect(center.x + 1, topCenterY - 1, 2, 2);
  }

  _drawExplorer(ctx, player, origin) {
    const pos = tileToScreen(player.x, player.y, origin);
    const bob = player.isMoving ? Math.abs(Math.sin(player.walkPhase)) * 3 : 0;
    const stride = player.isMoving ? Math.sin(player.walkPhase) * 3 : 0;

    // Flash during post-hit invulnerability
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
    } else {
      ctx.save();
    }

    const screenFaceX = player.facingX - player.facingY;
    const screenFaceY = (player.facingX + player.facingY) * 0.5;
    const fLen = Math.hypot(screenFaceX, screenFaceY) || 1;
    const fx = screenFaceX / fLen;
    const fy = screenFaceY / fLen;

    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 1, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 3, 2, 0.52)';
    ctx.fill();

    ctx.fillStyle = '#3b2517';
    ctx.fillRect(pos.x - 5 + stride * 0.4, pos.y - 7, 4, 7);
    ctx.fillRect(pos.x + 1 - stride * 0.4, pos.y - 7, 4, 7);

    const bodyY = pos.y - 8 - bob;
    ctx.beginPath();
    ctx.roundRect(pos.x - 7, bodyY - 14, 14, 15, 4);
    ctx.fillStyle = '#e7d9be';
    ctx.fill();
    ctx.strokeStyle = '#3e2919';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pos.x - 5, bodyY - 13);
    ctx.lineTo(pos.x + 5, bodyY - 3);
    ctx.strokeStyle = '#7b4b28';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#5e381d';
    ctx.fillRect(pos.x - 7, bodyY - 5, 14, 3);
    ctx.fillStyle = '#e4b85c';
    ctx.fillRect(pos.x - 2, bodyY - 5, 4, 3);

    const headY = bodyY - 20;
    ctx.beginPath();
    ctx.arc(pos.x, headY, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d6a477';
    ctx.fill();
    ctx.strokeStyle = '#3e2919';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pos.x, headY - 1.5, 6.8, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fillStyle = '#2d6d76';
    ctx.fill();
    ctx.strokeStyle = '#e4b85c';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const dirX = pos.x + fx * 9;
    const dirY = bodyY - 8 + fy * 5;
    ctx.beginPath();
    ctx.arc(dirX, dirY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd670';
    ctx.fill();
    ctx.strokeStyle = '#7c5318';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  _drawDustMotes(ctx, dt) {
    ctx.save();
    for (const m of this.motes) {
      m.y -= m.speedY * dt;
      m.phase += dt * 1.4;
      if (m.y < -10) {
        m.y = LOGICAL_HEIGHT + 10;
      }
      const x = m.x + Math.sin(m.phase) * 8;
      const alpha = 0.14 + 0.1 * Math.sin(m.phase * 1.7);
      ctx.fillStyle = `rgba(244, 206, 130, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
