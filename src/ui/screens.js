/**
 * Accessible state-screen overlay controller for Ancient Mechanisms.
 * Supports START, PAUSED, LEVEL_CLEAR, WIN, and LOSE screens.
 */

import { GAME_STATE } from '../core/stateMachine.js';

const SCREEN_COPY = {
  [GAME_STATE.START]: {
    title: 'ANCIENT MECHANISMS',
    subtitle: 'Adventure G0631 — Chambers of the Sun',
    body: 'Align bronze mirrors, power solar receptors, and unlock the tomb gates across three escalating chambers.',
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
    title: 'CHAMBER CLEARED',
    subtitle: 'Path to the Next Sanctum Unlocked',
    body: 'Proceed deeper into the ancient mechanisms. Stay sharp against hazards and timed barriers.',
    primaryLabel: 'Enter Next Chamber',
    secondaryLabel: 'Replay Chamber',
  },
  [GAME_STATE.WIN]: {
    title: 'VICTORY',
    subtitle: 'The Astral Observatory Restored',
    body: 'You mastered every ancient mechanism and escaped the tomb with the solar and astral seals restored.',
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

  sync(state, levelIndex = 0) {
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
      let title = copy.title;
      let subtitle = copy.subtitle;
      let body = copy.body;
      let primaryLabel = copy.primaryLabel;
      let secondaryLabel = copy.secondaryLabel;

      if (state === GAME_STATE.LEVEL_CLEAR) {
        if (levelIndex === 0) {
          title = 'CHAMBER I CLEARED';
          subtitle = 'Hall of the Rising Sun Unlocked';
          body = 'Proceed to Chamber II: Sanctum of Osiris. You will have 60 seconds to unlock the next gate.';
          primaryLabel = 'Enter Chamber II';
          secondaryLabel = 'Replay Chamber I';
        } else if (levelIndex === 1) {
          title = 'CHAMBER II CLEARED';
          subtitle = 'Sanctum of Osiris Unlocked';
          body = 'Proceed to Chamber III: The Astral Observatory. Navigate Celestial Shutters and Starfall Zones in 60 seconds.';
          primaryLabel = 'Enter Chamber III';
          secondaryLabel = 'Replay Chamber II';
        }
      }

      this.titleEl.textContent = title;
      this.subtitleEl.textContent = subtitle;
      this.bodyEl.textContent = body;
      this.primaryBtn.textContent = primaryLabel;

      if (secondaryLabel) {
        this.secondaryBtn.textContent = secondaryLabel;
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
