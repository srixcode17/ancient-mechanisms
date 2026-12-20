/**
 * Action-based input manager for Ancient Mechanisms.
 * Supports WASD + Arrow keys, edge-triggered discrete actions,
 * and normalized screen-aligned 8-directional movement.
 */

const ACTION_BINDINGS = {
  move_up: ['KeyW', 'ArrowUp'],
  move_down: ['KeyS', 'ArrowDown'],
  move_left: ['KeyA', 'ArrowLeft'],
  move_right: ['KeyD', 'ArrowRight'],
  interact: ['KeyE', 'Space'],
  push: ['KeyQ'],
  reset: ['KeyR'],
  pause: ['Escape', 'KeyP'],
  mute: ['KeyM'],
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class InputManager {
  constructor(target = window) {
    this._target = target;
    this._heldCodes = new Set();
    this._justPressedCodes = new Set();

    this._onKeyDown = (e) => {
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat && !this._heldCodes.has(e.code)) {
        this._justPressedCodes.add(e.code);
      }
      this._heldCodes.add(e.code);
    };

    this._onKeyUp = (e) => {
      this._heldCodes.delete(e.code);
    };

    this._onBlur = () => {
      this._heldCodes.clear();
      this._justPressedCodes.clear();
    };

    this._target.addEventListener('keydown', this._onKeyDown);
    this._target.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  destroy() {
    this._target.removeEventListener('keydown', this._onKeyDown);
    this._target.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  isActionHeld(action) {
    const codes = ACTION_BINDINGS[action];
    if (!codes) return false;
    for (const code of codes) {
      if (this._heldCodes.has(code)) return true;
    }
    return false;
  }

  isActionJustPressed(action) {
    const codes = ACTION_BINDINGS[action];
    if (!codes) return false;
    for (const code of codes) {
      if (this._justPressedCodes.has(code)) return true;
    }
    return false;
  }

  /**
   * Returns normalized 8-directional screen-space input vector { x, y }.
   */
  getScreenMoveVector() {
    let x = 0;
    let y = 0;
    if (this.isActionHeld('move_left')) x -= 1;
    if (this.isActionHeld('move_right')) x += 1;
    if (this.isActionHeld('move_up')) y -= 1;
    if (this.isActionHeld('move_down')) y += 1;

    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /**
   * Converts screen-aligned 8-directional input into a normalized
   * logical 2D tile-space direction vector { x, y }.
   * In 2:1 isometric projection:
   *   screen +X (right) => (+tx, -ty)
   *   screen +Y (down)  => (+tx, +ty)
   */
  getLogicalMoveVector() {
    const screen = this.getScreenMoveVector();
    if (screen.x === 0 && screen.y === 0) {
      return { x: 0, y: 0 };
    }
    const lx = screen.x + screen.y;
    const ly = screen.y - screen.x;
    const len = Math.hypot(lx, ly);
    return {
      x: lx / len,
      y: ly / len,
    };
  }

  /**
   * Clears all held and edge-triggered input states (e.g., on pause/reset/blur).
   */
  clear() {
    this._heldCodes.clear();
    this._justPressedCodes.clear();
  }

  /**
   * Clears per-tick edge-triggered states. Call at the end of each update tick.
   */
  endFrame() {
    this._justPressedCodes.clear();
  }
}
