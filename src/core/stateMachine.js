/**
 * Game state constants and state machine for Ancient Mechanisms.
 * Preserves original states: START, PLAYING, LEVEL_CLEAR, WIN, LOSE (+ PAUSED).
 */

export const GAME_STATE = {
  START: 'START',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  WIN: 'WIN',
  LOSE: 'LOSE',
};

export class GameStateMachine {
  constructor(initialState = GAME_STATE.START) {
    this.state = initialState;
    this.levelIndex = 0;
  }

  setState(nextState) {
    this.state = nextState;
  }

  is(state) {
    return this.state === state;
  }
}
