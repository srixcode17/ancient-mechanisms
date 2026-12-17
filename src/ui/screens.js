/**
 * Accessible state-screen overlay controller for Ancient Mechanisms.
 * Supports START, PAUSED, LEVEL_CLEAR, WIN, and LOSE screens.
 */

import { GAME_STATE } from '../core/stateMachine.js';

const SCREEN_COPY = {
  [GAME_STATE.START]: {
    title: 'ANCIENT MECHANISMS',
    subtitle: 'Adventure G0631 — Chambers of the Sun',
    body: 'Align bronze mirrors, power solar receptors, and unlock the tomb gates. Watch out for patrolling sarcophagi in Chamber II.',
    primaryLabel: 'Begin Expedition',
    secondaryLabel: null,
  },
  [GAME_STATE.PAUSED]: {
    title: 'EXPEDITION PAUSED',
    subtitle: 'Chamber Mechanisms Suspended',
    body: 'Press P or Escape to resume, or reset the current chamber.',
    primaryLabel: 'Resume',
    secondaryLabel: 'Restart Full Run',
  },
  [GAME_STATE.LEVEL_CLEAR]: {
    title: 'CHAMBER I CLEARED',
    subtitle: 'Hall of the Rising Sun Unlocked',
    body: 'Proceed to Chamber II: Sanctum of Osiris. You will have 60 seconds to unlock the final gate.',
    primaryLabel: 'Enter Chamber II',
    secondaryLabel: 'Replay Chamber I',
  },
  [GAME_STATE.WIN]: {
    title: 'VICTORY',
    subtitle: 'Sanctum of Osiris Conquered',
    body: 'You mastered every ancient mechanism and escaped the tomb with the solar seals restored.',
    primaryLabel: 'Play Again (Full Run)',
    secondaryLabel: null,
  },
  [GAME_STATE.LOSE]: {
    title: 'TIME EXPIRED',
    subtitle: 'The Sanctum Seal Closed',
    body: 'The 60-second solar window has closed. Retry the chamber or restart the expedition.',
    primaryLabel: 'Retry Chamber (R)',
    secondaryLabel: 'Restart Full Run',
  },
};

export class ScreenOverlay {
  constructor({ overlayEl, titleEl, subtitleEl, bodyEl, primaryBtn, secondaryBtn, onPrimary, onSecondary }) {
    this.overlayEl = overlayEl;
    this.titleEl = titleEl;
    this.subtitleEl = subtitleEl;
    this.bodyEl = bodyEl;
    this.primaryBtn = primaryBtn;
    this.secondaryBtn = secondaryBtn;
    this.lastState = null;

    this.primaryBtn.addEventListener('click', () => onPrimary());
    this.secondaryBtn.addEventListener('click', () => onSecondary());
  }

  sync(state) {
    if (state === GAME_STATE.PLAYING) {
      if (this.lastState !== state) {
        this.overlayEl.classList.add('hidden');
        this.lastState = state;
      }
      return;
    }

    const copy = SCREEN_COPY[state];
    if (!copy) return;

    if (this.lastState !== state) {
      this.titleEl.textContent = copy.title;
      this.subtitleEl.textContent = copy.subtitle;
      this.bodyEl.textContent = copy.body;
      this.primaryBtn.textContent = copy.primaryLabel;

      if (copy.secondaryLabel) {
        this.secondaryBtn.textContent = copy.secondaryLabel;
        this.secondaryBtn.classList.remove('hidden');
      } else {
        this.secondaryBtn.classList.add('hidden');
      }

      this.overlayEl.classList.remove('hidden');
      this.primaryBtn.focus();
      this.lastState = state;
    }
  }
}
