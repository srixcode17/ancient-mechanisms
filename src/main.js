/**
 * Entry point for Ancient Mechanisms (Adventure G0631) — Milestone 4.
 * Wires GameStateMachine, AudioManager, EffectsManager, InputManager,
 * Physics, Hazards, Mechanisms, Raycaster, and TombRenderer.
 */

import { GameLoop } from './core/engine.js';
import { InputManager } from './core/input.js';
import { GAME_STATE, GameStateMachine } from './core/stateMachine.js';
import { LEVELS, createChamberState } from './levels/levels.js';
import { stepPhysics, triggerDedicatedPush } from './game/physics.js';
import { triggerInteraction, updateMechanisms } from './game/mechanisms.js';
import { stepHazards } from './game/hazards.js';
import { stepCelestialShutters, stepStarfallZones } from './game/celestialShutters.js';
import { TombRenderer } from './render/renderer.js';
import { EffectsManager } from './render/effects.js';
import { computeChamberOrigin, tileToScreen } from './render/iso.js';
import { AudioManager } from './audio/audioManager.js';
import { ScreenOverlay } from './ui/screens.js';

const canvas = document.getElementById('game-canvas');
const chamberEl = document.getElementById('hud-chamber');
const statusEl = document.getElementById('hud-status');
const timerEl = document.getElementById('hud-timer');
const muteBtn = document.getElementById('btn-mute');
const resetChamberBtn = document.getElementById('btn-reset-chamber');
const restartRunBtn = document.getElementById('btn-restart-run');
const pauseBtn = document.getElementById('btn-pause');

const input = new InputManager(window);
const renderer = new TombRenderer(canvas);
const effects = new EffectsManager();
const audio = new AudioManager();
const fsm = new GameStateMachine(GAME_STATE.START);
let world = createChamberState(0);

let lastChamberText = '';
let lastStatusText = '';
let lastTimerText = '';

function unlockAudioOnce() {
  audio.unlock();
}
window.addEventListener('keydown', unlockAudioOnce, { once: true });
window.addEventListener('pointerdown', unlockAudioOnce, { once: true });

function syncMuteButton() {
  muteBtn.textContent = audio.isMuted() ? 'Audio: Muted (M)' : 'Audio: On (M)';
}

function loadLevel(index, nextState = GAME_STATE.PLAYING) {
  fsm.levelIndex = index;
  world = createChamberState(index);
  fsm.setState(nextState);
  syncHud();
}

function resetCurrentChamber() {
  input.clear();
  loadLevel(fsm.levelIndex, GAME_STATE.PLAYING);
  canvas.focus();
}

function restartFullRun() {
  input.clear();
  loadLevel(0, GAME_STATE.PLAYING);
  canvas.focus();
}

const overlay = new ScreenOverlay({
  overlayEl: document.getElementById('state-overlay'),
  titleEl: document.getElementById('overlay-title'),
  subtitleEl: document.getElementById('overlay-subtitle'),
  bodyEl: document.getElementById('overlay-body'),
  primaryBtn: document.getElementById('btn-overlay-primary'),
  secondaryBtn: document.getElementById('btn-overlay-secondary'),
  onPrimary() {
    audio.unlock();
    audio.playUiClick();
    if (fsm.is(GAME_STATE.START)) {
      fsm.setState(GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.PAUSED)) {
      fsm.setState(GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.LEVEL_CLEAR)) {
      const nextIdx = Math.min(LEVELS.length - 1, fsm.levelIndex + 1);
      loadLevel(nextIdx, GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.WIN)) {
      restartFullRun();
    } else if (fsm.is(GAME_STATE.LOSE)) {
      resetCurrentChamber();
    }
    syncHud();
  },
  onSecondary() {
    audio.unlock();
    audio.playUiClick();
    if (fsm.is(GAME_STATE.LEVEL_CLEAR)) {
      resetCurrentChamber();
    } else {
      restartFullRun();
    }
  },
});

function syncHud() {
  const roman = world.levelId === 1 ? 'I' : world.levelId === 2 ? 'II' : 'III';
  const chamberText = `Chamber ${roman}: ${world.name}`;
  if (chamberText !== lastChamberText) {
    chamberEl.textContent = chamberText;
    lastChamberText = chamberText;
  }

  const poweredCount = world.receptors.filter((r) => r.powered).length;
  const totalCount = world.receptors.length;
  const gateText = world.gate && world.gate.open ? 'Gate Open' : 'Gate Sealed';
  let nextStatus = `Receptors: ${poweredCount} / ${totalCount} • ${gateText}`;

  if (world.levelId === 3) {
    const beamGate = world.barriers.find((b) => b.id === 'barrier-1');
    const s1 = world.barriers.find((b) => b.id === 'shutter-1');
    const s2 = world.barriers.find((b) => b.id === 'shutter-2');
    const p2 = world.plates.find((p) => p.id === 'plate-2');
    const bgStr = beamGate && beamGate.open ? 'Beam:OPEN' : 'Beam:SHUT';
    const s1Str = s1 && s1.open ? 'S1:OPEN' : 'S1:SHUT';
    const s2Str = s2 && s2.open ? 'S2:OPEN' : 'S2:SHUT';
    const p2Str = p2 && p2.active ? 'P2:ON' : 'P2:OFF';
    nextStatus = `Stars: ${poweredCount}/${totalCount} • ${bgStr} • ${s1Str} • ${s2Str} • ${p2Str} • ${gateText}`;
  }

  if (nextStatus !== lastStatusText) {
    statusEl.textContent = nextStatus;
    lastStatusText = nextStatus;
  }

  if (world.timeRemaining === null) {
    if (lastTimerText !== 'Time: ∞') {
      timerEl.textContent = 'Time: ∞';
      timerEl.classList.remove('urgent');
      lastTimerText = 'Time: ∞';
    }
  } else {
    const tStr = `Time: ${world.timeRemaining.toFixed(1)}s`;
    if (tStr !== lastTimerText) {
      timerEl.textContent = tStr;
      lastTimerText = tStr;
    }
    timerEl.classList.toggle('urgent', world.timeRemaining <= 15);
  }

  overlay.sync(fsm.state, fsm.levelIndex);
}

muteBtn.addEventListener('click', () => {
  audio.unlock();
  audio.toggleMute();
  syncMuteButton();
  canvas.focus();
});

resetChamberBtn.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  resetCurrentChamber();
});

restartRunBtn.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  restartFullRun();
});

pauseBtn.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  if (fsm.is(GAME_STATE.PLAYING)) {
    fsm.setState(GAME_STATE.PAUSED);
  } else if (fsm.is(GAME_STATE.PAUSED)) {
    fsm.setState(GAME_STATE.PLAYING);
    canvas.focus();
  }
  syncHud();
});

function captureFeedbackSnapshot(w) {
  return {
    plates: w.plates.map((p) => p.active),
    barriers: w.barriers.map((b) => b.open),
    receptors: w.receptors.map((r) => r.powered),
    gateOpen: w.gate ? w.gate.open : false,
  };
}

function emitStateFeedback(before, w, trapHit, interaction) {
  const origin = computeChamberOrigin(w.cols, w.rows, 36);

  if (interaction) {
    const pos = tileToScreen(interaction.gx + 0.5, interaction.gy + 0.5, origin);
    if (interaction.type === 'lever') {
      audio.playLever();
      effects.spawnBurst(pos.x, pos.y - 16, 6, '#4de2d1', 45);
    } else if (interaction.type === 'mirror') {
      audio.playMirrorRotate();
      effects.spawnBurst(pos.x, pos.y - 14, 5, '#ffd670', 40);
    }
  }

  for (let i = 0; i < w.plates.length; i++) {
    if (w.plates[i].active !== before.plates[i]) {
      audio.playPlate(w.plates[i].active);
      const pos = tileToScreen(w.plates[i].gx + 0.5, w.plates[i].gy + 0.5, origin);
      effects.spawnBurst(pos.x, pos.y, 6, '#4de2d1', 35);
    }
  }

  for (let i = 0; i < w.barriers.length; i++) {
    if (w.barriers[i].open !== before.barriers[i]) {
      if (w.barriers[i].shutterCycle) {
        audio.playShutter(w.barriers[i].open);
      } else {
        audio.playBarrier(w.barriers[i].open);
      }
      effects.triggerShake(4.5, 0.1);
      if (w.barriers[i].open) {
        effects.triggerFlash(w.barriers[i].shutterCycle ? '#68e2ff' : '#ffd670', 0.16);
      }
      const pos = tileToScreen(w.barriers[i].gx + 0.5, w.barriers[i].gy + 0.5, origin);
      effects.spawnBurst(pos.x, pos.y - 10, 8, w.barriers[i].shutterCycle ? '#68e2ff' : '#ffd670', 55);
    }
  }

  for (let i = 0; i < w.receptors.length; i++) {
    if (w.receptors[i].powered && !before.receptors[i]) {
      audio.playReceptor();
      effects.triggerFlash(w.theme === 'astral' ? '#5ae8ff' : '#ffd670', 0.22);
      effects.triggerShake(5, 0.1);
      const pos = tileToScreen(w.receptors[i].gx + 0.5, w.receptors[i].gy + 0.5, origin);
      effects.spawnBurst(pos.x, pos.y - 16, 12, w.theme === 'astral' ? '#5ae8ff' : '#ffd670', 65);
    }
  }

  if (w.gate && w.gate.open && !before.gateOpen) {
    if (w.theme === 'astral') {
      audio.playAstralEngine();
    } else {
      audio.playGateOpen();
    }
    effects.triggerFlash('#ffd670', 0.3);
    effects.triggerShake(7, 0.1);
    effects.triggerHitStop(0.05);
    const pos = tileToScreen(w.gate.gx + 0.5, w.gate.gy + 0.5, origin);
    effects.spawnBurst(pos.x, pos.y - 14, 16, '#ffd670', 80);
  }

  if (trapHit) {
    audio.playTrapHit();
    effects.triggerFlash('#ff5038', 0.32);
    effects.triggerShake(8, 0.1);
    effects.triggerHitStop(0.06);
    const pos = tileToScreen(w.playerSpawn.x, w.playerSpawn.y, origin);
    effects.spawnBurst(pos.x, pos.y - 10, 10, '#ff6b4a', 60);
  }
}

syncMuteButton();
syncHud();

export function stepSimulation(dt) {
  const simDt = effects.update(dt);

  if (input.isActionJustPressed('mute')) {
    audio.unlock();
    audio.toggleMute();
    syncMuteButton();
  }

  if (input.isActionJustPressed('pause')) {
    if (fsm.is(GAME_STATE.PLAYING)) {
      fsm.setState(GAME_STATE.PAUSED);
      input.clear();
    } else if (fsm.is(GAME_STATE.PAUSED)) {
      fsm.setState(GAME_STATE.PLAYING);
      input.clear();
    }
  }

  if (input.isActionJustPressed('reset')) {
    if (fsm.is(GAME_STATE.PLAYING) || fsm.is(GAME_STATE.PAUSED) || fsm.is(GAME_STATE.LOSE)) {
      resetCurrentChamber();
    }
  }

  if (fsm.is(GAME_STATE.PLAYING) && simDt > 0) {
    if (world.timeRemaining !== null) {
      world.timeRemaining = Math.max(0, world.timeRemaining - simDt);
    }

    const before = captureFeedbackSnapshot(world);
    let interaction = null;
    if (input.isActionJustPressed('interact')) {
      interaction = triggerInteraction(world);
    }

    if (input.isActionJustPressed('push')) {
      const pushedBlock = triggerDedicatedPush(world);
      if (pushedBlock) {
        audio.playPlate(false);
        const origin = computeChamberOrigin(world.cols, world.rows, 36);
        const pos = tileToScreen(pushedBlock.x, pushedBlock.y, origin);
        effects.spawnBurst(pos.x, pos.y + 4, 5, '#d7be92', 35);
      }
    }

    const moveDir = input.getLogicalMoveVector();
    stepPhysics(world, moveDir, simDt);
    const trapHit = stepHazards(world, simDt);
    stepCelestialShutters(world, simDt);
    const starfall = stepStarfallZones(world, simDt);
    updateMechanisms(world);

    if (starfall.newlyWarned.length > 0) {
      audio.playStarfallWarning();
    }
    if (starfall.newlyActive.length > 0) {
      audio.playStarfallImpact();
      const origin = computeChamberOrigin(world.cols, world.rows, 36);
      for (const z of starfall.newlyActive) {
        const zp = tileToScreen(z.gx + 0.5, z.gy + 0.5, origin);
        effects.spawnBurst(zp.x, zp.y, 10, '#bfefff', 75);
      }
    }

    emitStateFeedback(before, world, trapHit || starfall.hit, interaction);

    if (world.timeRemaining !== null && world.timeRemaining <= 0) {
      fsm.setState(GAME_STATE.LOSE);
      audio.playLose();
    } else if (world.chamberCleared) {
      if (fsm.levelIndex < LEVELS.length - 1) {
        fsm.setState(GAME_STATE.LEVEL_CLEAR);
        audio.playLevelClear();
      } else {
        fsm.setState(GAME_STATE.WIN);
        audio.playWin();
      }
    }
  }

  syncHud();
  input.endFrame();
}

const loop = new GameLoop({
  onUpdate: stepSimulation,
  onRender(dt) {
    renderer.render(world, dt, effects);
  },
});

loop.start();

// Expose read-only debug/test hook
window.__GAME_DEBUG__ = {
  getWorld: () => world,
  getState: () => fsm.state,
  getLevelIndex: () => fsm.levelIndex,
  getAudio: () => audio,
  getEffects: () => effects,
  resetChamber: resetCurrentChamber,
  restartRun: restartFullRun,
};
