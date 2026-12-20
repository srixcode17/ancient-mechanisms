/**
 * Entry point for Ancient Mechanisms (Adventure G0631) — Milestone 3.
 * Wires GameStateMachine (START, PLAYING, PAUSED, LEVEL_CLEAR, WIN, LOSE),
 * Level 1 & Level 2 progression, hazards, timer, HUD, and resets.
 */

import { GameLoop } from './core/engine.js';
import { InputManager } from './core/input.js';
import { GAME_STATE, GameStateMachine } from './core/stateMachine.js';
import { LEVELS, createChamberState } from './levels/levels.js';
import { stepPhysics } from './game/physics.js';
import { triggerInteraction, updateMechanisms } from './game/mechanisms.js';
import { stepHazards } from './game/hazards.js';
import { TombRenderer } from './render/renderer.js';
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
const audio = new AudioManager();
const fsm = new GameStateMachine(GAME_STATE.START);
let world = createChamberState(0);

function unlockAudioOnce() {
  audio.unlock();
}
window.addEventListener('keydown', unlockAudioOnce, { once: true });
window.addEventListener('pointerdown', unlockAudioOnce, { once: true });

function syncMuteButton() {
  muteBtn.textContent = audio.isMuted() ? 'Audio: Muted (M)' : 'Audio: On (M)';
}

let lastChamberText = '';
let lastStatusText = '';
let lastTimerText = '';

function loadLevel(index, nextState = GAME_STATE.PLAYING) {
  fsm.levelIndex = index;
  world = createChamberState(index);
  fsm.setState(nextState);
  syncHud();
}

function resetCurrentChamber() {
  loadLevel(fsm.levelIndex, GAME_STATE.PLAYING);
  canvas.focus();
}

function restartFullRun() {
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
    if (fsm.is(GAME_STATE.START)) {
      fsm.setState(GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.PAUSED)) {
      fsm.setState(GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.LEVEL_CLEAR)) {
      loadLevel(1, GAME_STATE.PLAYING);
      canvas.focus();
    } else if (fsm.is(GAME_STATE.WIN)) {
      restartFullRun();
    } else if (fsm.is(GAME_STATE.LOSE)) {
      resetCurrentChamber();
    }
    syncHud();
  },
  onSecondary() {
    if (fsm.is(GAME_STATE.LEVEL_CLEAR)) {
      resetCurrentChamber();
    } else {
      restartFullRun();
    }
  },
});

function syncHud() {
  const chamberText = `Chamber ${world.levelId === 1 ? 'I' : 'II'}: ${world.name}`;
  if (chamberText !== lastChamberText) {
    chamberEl.textContent = chamberText;
    lastChamberText = chamberText;
  }

  const poweredCount = world.receptors.filter((r) => r.powered).length;
  const totalCount = world.receptors.length;
  const gateText = world.gate && world.gate.open ? 'Gate Open' : 'Gate Sealed';
  const nextStatus = `Receptors: ${poweredCount} / ${totalCount} • ${gateText}`;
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

  overlay.sync(fsm.state);
}

muteBtn.addEventListener('click', () => {
  audio.unlock();
  audio.toggleMute();
  syncMuteButton();
  canvas.focus();
});

resetChamberBtn.addEventListener('click', () => {
  resetCurrentChamber();
});

restartRunBtn.addEventListener('click', () => {
  restartFullRun();
});

pauseBtn.addEventListener('click', () => {
  if (fsm.is(GAME_STATE.PLAYING)) {
    fsm.setState(GAME_STATE.PAUSED);
  } else if (fsm.is(GAME_STATE.PAUSED)) {
    fsm.setState(GAME_STATE.PLAYING);
    canvas.focus();
  }
  syncHud();
});

syncMuteButton();
syncHud();

export function stepSimulation(dt) {
  if (input.isActionJustPressed('mute')) {
    audio.unlock();
    audio.toggleMute();
    syncMuteButton();
  }
  if (input.isActionJustPressed('pause')) {
    if (fsm.is(GAME_STATE.PLAYING)) {
      fsm.setState(GAME_STATE.PAUSED);
    } else if (fsm.is(GAME_STATE.PAUSED)) {
      fsm.setState(GAME_STATE.PLAYING);
    }
  }

  if (input.isActionJustPressed('reset')) {
    if (fsm.is(GAME_STATE.PLAYING) || fsm.is(GAME_STATE.PAUSED) || fsm.is(GAME_STATE.LOSE)) {
      resetCurrentChamber();
    }
  }

  if (fsm.is(GAME_STATE.PLAYING)) {
    // Countdown only while PLAYING
    if (world.timeRemaining !== null) {
      world.timeRemaining = Math.max(0, world.timeRemaining - dt);
    }

    if (input.isActionJustPressed('interact')) {
      triggerInteraction(world);
    }

    const moveDir = input.getLogicalMoveVector();
    stepPhysics(world, moveDir, dt);
    stepHazards(world, dt);
    updateMechanisms(world);

    if (world.timeRemaining !== null && world.timeRemaining <= 0) {
      fsm.setState(GAME_STATE.LOSE);
    } else if (world.chamberCleared) {
      if (fsm.levelIndex < LEVELS.length - 1) {
        fsm.setState(GAME_STATE.LEVEL_CLEAR);
      } else {
        fsm.setState(GAME_STATE.WIN);
      }
    }
  }

  syncHud();
  input.endFrame();
}

const loop = new GameLoop({
  onUpdate: stepSimulation,
  onRender(dt) {
    renderer.render(world, dt);
  },
});

loop.start();

// Expose read-only debug/test hook
window.__GAME_DEBUG__ = {
  getWorld: () => world,
  getState: () => fsm.state,
  getLevelIndex: () => fsm.levelIndex,
  resetChamber: resetCurrentChamber,
  restartRun: restartFullRun,
};
