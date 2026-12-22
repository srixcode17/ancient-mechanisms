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
      this._startAmbience();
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

  _startAmbience() {
    if (this._ambienceStarted || !this.ctx || !this.buses.ambience) return;
    this._ambienceStarted = true;
    try {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      filter.connect(this.buses.ambience);

      for (const freq of [65.41, 98.0]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.value = 0.08;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this._ambienceNodes.push(osc);
      }
    } catch {
      // Ignore if ambience node setup fails
    }
  }

  playLever() {
    const j = this._nextJitter();
    this._playTone({ type: 'triangle', freq: 180 * j, endFreq: 95, duration: 0.11, gain: 0.28 });
    this._playTone({ type: 'sine', freq: 420 * j, endFreq: 620, duration: 0.09, gain: 0.15, delay: 0.03 });
  }

  playMirrorRotate() {
    const j = this._nextJitter();
    this._playTone({ type: 'sine', freq: 520 * j, endFreq: 760 * j, duration: 0.09, gain: 0.2 });
    this._playTone({ type: 'triangle', freq: 240 * j, endFreq: 190, duration: 0.07, gain: 0.14 });
  }

  playPlate(active) {
    const j = this._nextJitter();
    this._playTone({
      type: 'triangle',
      freq: (active ? 155 : 210) * j,
      endFreq: active ? 95 : 150,
      duration: 0.12,
      gain: 0.24,
    });
  }

  playBarrier(open) {
    const j = this._nextJitter();
    this._playTone({
      type: 'sawtooth',
      freq: (open ? 110 : 165) * j,
      endFreq: open ? 185 : 85,
      duration: 0.22,
      gain: 0.14,
    });
  }

  playReceptor() {
    this._playTone({ type: 'sine', freq: 523.25, duration: 0.25, gain: 0.22 });
    this._playTone({ type: 'sine', freq: 659.25, duration: 0.28, gain: 0.18, delay: 0.06 });
    this._playTone({ type: 'sine', freq: 783.99, duration: 0.35, gain: 0.16, delay: 0.12 });
  }

  playGateOpen() {
    this._playTone({ type: 'sawtooth', freq: 92, endFreq: 65, duration: 0.4, gain: 0.18 });
    this._playTone({ type: 'sine', freq: 392, duration: 0.35, gain: 0.2, delay: 0.05 });
    this._playTone({ type: 'sine', freq: 587.33, duration: 0.45, gain: 0.2, delay: 0.14 });
  }

  playTrapHit() {
    this._playTone({ type: 'sawtooth', freq: 145, endFreq: 55, duration: 0.24, gain: 0.3 });
    this._playTone({ type: 'square', freq: 210, endFreq: 95, duration: 0.16, gain: 0.14, delay: 0.02 });
  }

  playUiClick() {
    this._playTone({ bus: 'ui', type: 'sine', freq: 620, endFreq: 740, duration: 0.06, gain: 0.16 });
  }

  playLevelClear() {
    this._playTone({ bus: 'ui', type: 'sine', freq: 523.25, duration: 0.2, gain: 0.2 });
    this._playTone({ bus: 'ui', type: 'sine', freq: 659.25, duration: 0.2, gain: 0.2, delay: 0.1 });
    this._playTone({ bus: 'ui', type: 'sine', freq: 783.99, duration: 0.35, gain: 0.22, delay: 0.2 });
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._playTone({ bus: 'ui', type: 'sine', freq: f, duration: 0.35, gain: 0.2, delay: i * 0.11 });
    });
  }

  playLose() {
    this._playTone({ bus: 'ui', type: 'triangle', freq: 260, endFreq: 130, duration: 0.35, gain: 0.24 });
    this._playTone({ bus: 'ui', type: 'triangle', freq: 196, endFreq: 98, duration: 0.45, gain: 0.22, delay: 0.18 });
  }

  playShutter(open) {
    const j = this._nextJitter();
    this._playTone({
      type: 'sine',
      freq: (open ? 320 : 480) * j,
      endFreq: open ? 620 : 210,
      duration: 0.22,
      gain: 0.16,
    });
    this._playTone({
      type: 'triangle',
      freq: (open ? 180 : 240) * j,
      endFreq: open ? 260 : 120,
      duration: 0.18,
      gain: 0.12,
      delay: 0.03,
    });
  }

  playStarfallWarning() {
    this._playTone({ type: 'sine', freq: 720, endFreq: 920, duration: 0.16, gain: 0.09 });
  }

  playStarfallImpact() {
    this._playTone({ type: 'sawtooth', freq: 260, endFreq: 58, duration: 0.28, gain: 0.26 });
    this._playTone({ type: 'sine', freq: 1120, endFreq: 320, duration: 0.22, gain: 0.14 });
  }

  playAstralEngine() {
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((f, i) => {
      this._playTone({ type: 'sine', freq: f, duration: 0.42, gain: 0.16, delay: i * 0.07 });
    });
  }
}
