/**
 * Clamped requestAnimationFrame game loop.
 * Caps delta-time (dt) at MAX_DT (0.1s) to keep physics stable across tab switches.
 */

export const MAX_DT = 0.1;

export class GameLoop {
  constructor({ onUpdate, onRender }) {
    this._onUpdate = onUpdate;
    this._onRender = onRender;
    this._rafId = null;
    this._lastTime = 0;
    this._running = false;

    this._tick = (now) => {
      if (!this._running) return;
      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), MAX_DT);

      this._onUpdate(dt);
      this._onRender(dt);

      this._rafId = requestAnimationFrame(this._tick);
    };
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }
}
