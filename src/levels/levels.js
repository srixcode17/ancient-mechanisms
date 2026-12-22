/**
 * Level definitions and logical tile constants for Ancient Mechanisms.
 * Level 1: Hall of the Rising Sun (12x10, infinite timer)
 * Level 2: Sanctum of Osiris (14x10, 60s countdown, 2 patrolling sarcophagi)
 * Level 3: The Astral Observatory (16x12, 60s countdown, Celestial Shutters & Starfall Zones)
 */

import { updateMechanisms } from '../game/mechanisms.js';

export const TILE = {
  FLOOR: 0,
  WALL: 1,
};

export const LEVELS = [
  {
    id: 1,
    name: 'Hall of the Rising Sun',
    subtitle: 'Chamber I — Solar Mechanisms',
    cols: 12,
    rows: 10,
    timeLimit: null, // Infinite
    grid: [
      [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    playerSpawn: { x: 6.5, y: 8.5 },
    gate: { gx: 6, gy: 0 },
    emitters: [
      { id: 'emitter-1', gx: 1, gy: 5, angle: 0, shuttered: true, linkedLeverId: 'lever-1' },
    ],
    levers: [
      { id: 'lever-1', gx: 2, gy: 3, active: false },
    ],
    plates: [
      { id: 'plate-1', gx: 2, gy: 7, active: false },
    ],
    pushBlocks: [
      { id: 'block-1', gx: 4, gy: 7 },
    ],
    barriers: [
      { id: 'barrier-1', gx: 5, gy: 5, open: false, linkedPlateId: 'plate-1' },
    ],
    mirrors: [
      { id: 'mirror-1', gx: 9, gy: 5, angle: 315 },
      { id: 'mirror-2', gx: 9, gy: 2, angle: 45 },
    ],
    receptors: [
      { id: 'receptor-1', gx: 6, gy: 2, powered: false, passThrough: false, required: true },
    ],
    traps: [],
    conduits: [
      { sourceType: 'lever', sourceId: 'lever-1', points: [[2, 3], [2, 5], [1, 5]] },
      { sourceType: 'plate', sourceId: 'plate-1', points: [[2, 7], [5, 7], [5, 5]] },
      { sourceType: 'receptor', sourceId: 'receptor-1', points: [[6, 2], [6, 0]] },
    ],
  },
  {
    id: 2,
    name: 'Sanctum of Osiris',
    subtitle: 'Chamber II — Trial of the Sun',
    cols: 14,
    rows: 10,
    timeLimit: 60,
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    playerSpawn: { x: 7.5, y: 8.5 },
    gate: { gx: 7, gy: 0 },
    emitters: [
      { id: 'emitter-1', gx: 1, gy: 7, angle: 270, shuttered: true, linkedLeverId: 'lever-1' },
    ],
    levers: [
      { id: 'lever-1', gx: 3, gy: 8, active: false },
      { id: 'lever-2', gx: 10, gy: 4, active: false },
    ],
    plates: [
      { id: 'plate-1', gx: 5, gy: 6, active: false },
      { id: 'plate-2', gx: 10, gy: 5, active: false },
    ],
    pushBlocks: [
      { id: 'block-1', gx: 5, gy: 7 },
      { id: 'block-2', gx: 9, gy: 5 },
    ],
    barriers: [
      { id: 'barrier-1', gx: 5, gy: 2, open: false, linkedPlateId: 'plate-1' },
      { id: 'barrier-2', gx: 12, gy: 5, open: false, linkedLeverId: 'lever-2' },
      { id: 'barrier-3', gx: 11, gy: 7, open: false, linkedPlateId: 'plate-2' },
    ],
    mirrors: [
      { id: 'mirror-1', gx: 1, gy: 2, angle: 0 },
      { id: 'mirror-2', gx: 12, gy: 2, angle: 225 },
      { id: 'mirror-3', gx: 12, gy: 7, angle: 90 },
    ],
    receptors: [
      { id: 'receptor-1', gx: 7, gy: 2, powered: false, passThrough: true, required: true },
      { id: 'receptor-2', gx: 9, gy: 7, powered: false, passThrough: false, required: true },
    ],
    traps: [
      {
        id: 'trap-west',
        start: { x: 3.5, y: 3.5 },
        end: { x: 3.5, y: 6.5 },
        speed: 2.2,
        pauseDuration: 0.35,
      },
      {
        id: 'trap-east',
        start: { x: 6.5, y: 6.5 },
        end: { x: 11.5, y: 6.5 },
        speed: 2.6,
        pauseDuration: 0.3,
      },
    ],
    conduits: [
      { sourceType: 'lever', sourceId: 'lever-1', points: [[3, 8], [1, 8], [1, 7]] },
      { sourceType: 'plate', sourceId: 'plate-1', points: [[5, 6], [5, 2]] },
      { sourceType: 'lever', sourceId: 'lever-2', points: [[10, 4], [12, 4], [12, 5]] },
      { sourceType: 'plate', sourceId: 'plate-2', points: [[10, 5], [11, 5], [11, 7]] },
      { sourceType: 'receptor', sourceId: 'receptor-1', points: [[7, 2], [7, 0]] },
      { sourceType: 'receptor', sourceId: 'receptor-2', points: [[9, 7], [7, 7], [7, 0]] },
    ],
  },
  {
    id: 3,
    name: 'The Astral Observatory',
    subtitle: 'Chamber III — Celestial Alignment',
    theme: 'astral',
    cols: 16,
    rows: 12,
    timeLimit: 60,
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    playerSpawn: { x: 8.5, y: 10.5 },
    gate: { gx: 8, gy: 0 },
    exitRequiresPlateIds: ['plate-2'],
    emitters: [
      { id: 'emitter-1', gx: 1, gy: 5, angle: 0, shuttered: true, linkedLeverId: 'lever-1' },
    ],
    levers: [
      { id: 'lever-1', gx: 3, gy: 10, active: false },
      { id: 'lever-2', gx: 12, gy: 10, active: false },
    ],
    plates: [
      { id: 'plate-1', gx: 4, gy: 9, active: false },
      { id: 'plate-2', gx: 11, gy: 8, active: false },
    ],
    pushBlocks: [
      { id: 'block-1', gx: 5, gy: 9 },
      { id: 'block-2', gx: 12, gy: 8 },
    ],
    barriers: [
      { id: 'barrier-1', gx: 3, gy: 5, open: false, linkedPlateId: 'plate-1' },
      {
        id: 'shutter-1',
        gx: 6,
        gy: 5,
        open: false,
        linkedShutterLeverId: 'lever-2',
        shutterCycle: { period: 8, closedDuration: 4 },
        phase: 0,
      },
      {
        id: 'shutter-2',
        gx: 10,
        gy: 5,
        open: false,
        linkedShutterLeverId: 'lever-2',
        shutterCycle: { period: 10, closedDuration: 6 },
        phase: 0,
      },
    ],
    mirrors: [],
    receptors: [
      { id: 'receptor-1', gx: 4, gy: 5, powered: false, latched: false, latch: true, passThrough: true, required: true },
      { id: 'receptor-2', gx: 8, gy: 5, powered: false, latched: false, latch: true, passThrough: true, required: true },
      { id: 'receptor-3', gx: 12, gy: 5, powered: false, latched: false, latch: true, passThrough: false, required: true },
    ],
    traps: [],
    starfallZones: [
      { id: 'starfall-1', gx: 7, gy: 9, period: 8, initialPhase: 0, phase: 0, state: 'warning' },
      { id: 'starfall-2', gx: 9, gy: 8, period: 10, initialPhase: 5, phase: 5, state: 'recovery' },
    ],
    conduits: [
      { sourceType: 'lever', sourceId: 'lever-1', points: [[3, 10], [1, 10], [1, 5]] },
      { sourceType: 'plate', sourceId: 'plate-1', points: [[4, 9], [3, 9], [3, 5]] },
      { sourceType: 'lever', sourceId: 'lever-2', points: [[12, 10], [10, 10], [10, 5]] },
      { sourceType: 'plate', sourceId: 'plate-2', points: [[11, 8], [11, 2], [8, 2], [8, 0]] },
      { sourceType: 'receptor', sourceId: 'receptor-1', points: [[4, 5], [4, 2], [8, 2], [8, 0]] },
      { sourceType: 'receptor', sourceId: 'receptor-2', points: [[8, 5], [8, 0]] },
      { sourceType: 'receptor', sourceId: 'receptor-3', points: [[12, 5], [12, 2], [8, 2], [8, 0]] },
    ],
  },
];

export function createChamberState(levelIndex = 0) {
  const def = LEVELS[levelIndex] || LEVELS[0];
  const world = {
    levelId: def.id,
    name: def.name,
    subtitle: def.subtitle,
    theme: def.theme || 'solar',
    cols: def.cols,
    rows: def.rows,
    timeLimit: def.timeLimit,
    timeRemaining: def.timeLimit,
    playerSpawn: { x: def.playerSpawn.x, y: def.playerSpawn.y },
    grid: def.grid.map((row) => [...row]),
    exitRequiresPlateIds: def.exitRequiresPlateIds ? [...def.exitRequiresPlateIds] : [],
    shuttersActive: false,
    shutterElapsed: 0,
    player: {
      x: def.playerSpawn.x,
      y: def.playerSpawn.y,
      vx: 0,
      vy: 0,
      halfSize: 0.28,
      speed: 4.2,
      facingX: 0,
      facingY: -1,
      walkPhase: 0,
      isMoving: false,
      invulnTimer: 0,
      pushTargetId: null,
      pushDirX: 0,
      pushDirY: 0,
      pushHoldTime: 0,
    },
    gate: def.gate ? { ...def.gate, open: false } : null,
    emitters: (def.emitters || []).map((e) => ({ ...e })),
    levers: (def.levers || []).map((l) => ({ ...l })),
    plates: (def.plates || []).map((p) => ({ ...p })),
    barriers: (def.barriers || []).map((b) => ({
      ...b,
      shutterCycle: b.shutterCycle ? { ...b.shutterCycle } : null,
    })),
    mirrors: (def.mirrors || []).map((m) => ({ ...m })),
    receptors: (def.receptors || []).map((r) => ({ ...r })),
    starfallZones: (def.starfallZones || []).map((z) => ({ ...z })),
    traps: (def.traps || []).map((t) => ({
      ...t,
      x: t.start.x,
      y: t.start.y,
      direction: 1,
      pauseTimer: 0,
      halfSize: 0.34,
    })),
    conduits: (def.conduits || []).map((c) => ({
      ...c,
      points: c.points.map((pt) => [...pt]),
    })),
    pushBlocks: (def.pushBlocks || []).map((b, index) => ({
      id: b.id || `block-${index}`,
      gx: b.gx,
      gy: b.gy,
      x: b.gx + 0.5,
      y: b.gy + 0.5,
      moving: false,
      fromX: b.gx + 0.5,
      fromY: b.gy + 0.5,
      toX: b.gx + 0.5,
      toY: b.gy + 0.5,
      moveProgress: 0,
      moveDuration: 0.22,
    })),
    beams: [],
    nearestInteractable: null,
    chamberCleared: false,
  };

  updateMechanisms(world);
  return world;
}
