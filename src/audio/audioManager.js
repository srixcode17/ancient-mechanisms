/**
 * Web Audio API sound synthesizer & bus manager for Ancient Mechanisms.
 * Bus layout: Master <- SFX, Ambience, UI.
 */

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buses = {};
    this.muted = false;
    this.masterVolume = 0.85;
    this.initialized = false;
    this._ambienceStarted = false;
    this._ambienceNodes = [];
    this._variationStep = 0;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx =
      typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) {
      return false;
    }

    try {
      this.ctx = new AudioCtx();
      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : this.masterVolume * this.masterVolume;
      master.connect(this.ctx.destination);

      const sfx = this.ctx.createGain();
      sfx.gain.value = 0.8;
      sfx.connect(master);

      const ambience = this.ctx.createGain();
      ambience.gain.value = 0.22;
      ambience.connect(master);

      const ui = this.ctx.createGain();
      ui.gain.value = 0.7;
      ui.connect(master);

      this.buses = { master, sfx, ambience, ui };
      this.initialized = true;
      return true;
    } catch {
      this.ctx = null;
      this.initialized = false;
      return false;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.buses.master && this.ctx) {
      const target = this.muted ? 0 : this.masterVolume * this.masterVolume;
      this.buses.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  setBusVolume(busName, slider01) {
    const clamped = Math.max(0, Math.min(1, slider01));
    const gainVal = clamped * clamped;
    if (busName === 'master') {
      this.masterVolume = clamped;
      if (this.buses.master && this.ctx && !this.muted) {
        this.buses.master.gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.02);
      }
      return;
    }
    if (this.buses[busName] && this.ctx) {
      this.buses[busName].gain.setTargetAtTime(gainVal, this.ctx.currentTime, 0.02);
    }
  }

  _nextJitter() {
    this._variationStep = (this._variationStep + 1) % 7;
    return 0.96 + this._variationStep * 0.013;
  }

  _playTone({ bus = 'sfx', type = 'sine', freq = 440, endFreq = null, duration = 0.12, gain = 0.25, delay = 0 }) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.buses[bus] || this.buses.sfx);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
