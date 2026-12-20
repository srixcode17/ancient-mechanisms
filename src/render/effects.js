/**
 * Game-feel & visual effects controller for Ancient Mechanisms.
 * - Trauma-based 100ms camera shake (decays in real time, visual-only)
 * - Short hit-stop timer (never freezes UI or input)
 * - Gold / crimson flash feedback
 */

export class EffectsManager {
  constructor() {
    this.shakeTimer = 0;
    this.shakeDuration = 0.1; // 100ms snappy shake
    this.shakeStrength = 0;
    this.shakeTime = 0;
    this.shakeEnabled = true;

    this.hitStopTimer = 0;

    this.flashAlpha = 0;
    this.flashColor = '#ffd670';
  }

  triggerShake(strength = 6, duration = 0.1) {
    if (!this.shakeEnabled) return;
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }

  triggerHitStop(duration = 0.05) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  triggerFlash(color = '#ffd670', alpha = 0.28) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  update(dt) {
    this.shakeTime += dt * 45;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.shakeStrength = 0;
      }
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.6);
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return 0;
    }
    return dt;
  }

  getShakeOffset() {
    if (!this.shakeEnabled || this.shakeTimer <= 0) {
      return { x: 0, y: 0 };
    }
    const norm = this.shakeTimer / Math.max(this.shakeDuration, 0.001);
    const amp = this.shakeStrength * norm * norm;
    return {
      x: Math.sin(this.shakeTime * 1.7) * amp,
      y: Math.cos(this.shakeTime * 2.3) * amp * 0.7,
    };
  }
}
