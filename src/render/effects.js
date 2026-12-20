/**
 * Game-feel & visual effects controller for Ancient Mechanisms.
 * - Trauma-based 100ms camera shake (decays in real time, visual-only)
 * - Short hit-stop timer (never freezes UI or input)
 * - Gold / crimson flash feedback
 * - Pre-allocated object-pooled particles (zero per-frame allocations)
 */

const MAX_PARTICLES = 64;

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

    // Pre-allocated particle pool
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 2,
      color: '#ffd670',
    }));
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

  spawnBurst(screenX, screenY, count = 8, color = '#ffd670', speed = 55) {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const angle = (Math.PI * 2 * spawned) / count + (i % 3) * 0.25;
      const spd = speed * (0.6 + ((i * 37) % 10) / 15);
      p.active = true;
      p.x = screenX;
      p.y = screenY;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd * 0.65 - 12;
      p.life = 0;
      p.maxLife = 0.32 + ((i * 19) % 10) * 0.025;
      p.size = 1.8 + (i % 3) * 0.8;
      p.color = color;
      spawned++;
    }
  }

  /**
   * Advances real-time visual effects. Returns effective simulation dt
   * (0 during active hit-stop, normal dt otherwise).
   */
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

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt; // subtle gravity settle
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
