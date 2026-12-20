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
}
