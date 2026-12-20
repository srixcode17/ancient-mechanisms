import assert from 'node:assert/strict';
import { AudioManager } from '../src/audio/audioManager.js';
import { EffectsManager } from '../src/render/effects.js';

// 1. AudioManager degrades gracefully when AudioContext is unavailable (Node/headless)
{
  const audio = new AudioManager();
  assert.equal(audio.unlock(), false, 'unlock() returns false safely when no window/AudioContext');
  assert.equal(audio.isMuted(), false);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.isMuted(), true);
  audio.setMuted(false);
  assert.equal(audio.isMuted(), false);

  // Calling play methods when uninitialized must not throw
  audio.playLever();
  audio.playMirrorRotate();
  audio.playPlate(true);
  audio.playBarrier(true);
  audio.playReceptor();
  audio.playGateOpen();
  audio.playTrapHit();
  audio.playUiClick();
  audio.playLevelClear();
  audio.playWin();
  audio.playLose();
}

// 2. AudioManager with mock Web Audio API verifies buses, mute, and volume scaling
{
  const createGainMock = () => ({
    gain: {
      value: 1,
      setTargetAtTime(val) {
        this.value = val;
      },
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    },
    connect() {},
  });

  const createOscMock = () => ({
    type: 'sine',
    frequency: {
      value: 440,
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
    },
    connect() {},
    start() {},
    stop() {},
  });

  globalThis.window = {
    AudioContext: class MockAudioContext {
      constructor() {
        this.currentTime = 0;
        this.state = 'running';
        this.destination = {};
      }
      createGain() {
        return createGainMock();
      }
      createOscillator() {
        return createOscMock();
      }
      createBiquadFilter() {
        return { type: 'lowpass', frequency: { value: 180 }, connect() {} };
      }
      resume() {
        return Promise.resolve();
      }
    },
  };

  try {
    const audio = new AudioManager();
    assert.equal(audio.unlock(), true, 'unlock() succeeds with AudioContext');
    assert.ok(audio.buses.master && audio.buses.sfx && audio.buses.ambience && audio.buses.ui, 'All 4 audio buses created');

    audio.setMuted(true);
    assert.equal(audio.buses.master.gain.value, 0, 'Muting zeroes master bus gain');
    audio.setMuted(false);
    assert.ok(audio.buses.master.gain.value > 0, 'Unmuting restores master bus gain');

    audio.setBusVolume('sfx', 0.5);
    assert.equal(audio.buses.sfx.gain.value, 0.25, 'Squared slider-to-gain mapping (0.5^2 = 0.25)');

    audio.playLever();
    audio.playMirrorRotate();
    audio.playReceptor();
    audio.playGateOpen();
    audio.playTrapHit();
    audio.playWin();
  } finally {
    delete globalThis.window;
  }
}

// 3. EffectsManager: 100ms screen shake, hit-stop, flash, and pooled particles
{
  const fx = new EffectsManager();
  assert.equal(fx.particles.length, 64, 'Pre-allocated particle pool of 64');

  // 100ms screen shake
  fx.triggerShake(6, 0.1);
  fx.update(0.05);
  const midShake = fx.getShakeOffset();
  assert.ok(Math.hypot(midShake.x, midShake.y) > 0, 'Shake active at 50ms');
  fx.update(0.06);
  const endShake = fx.getShakeOffset();
  assert.equal(endShake.x, 0, 'Shake ends after 100ms');
  assert.equal(endShake.y, 0);

  // Accessibility toggle disables shake
  fx.shakeEnabled = false;
  fx.triggerShake(8, 0.1);
  assert.deepEqual(fx.getShakeOffset(), { x: 0, y: 0 }, 'Shake disabled when shakeEnabled=false');

  // Hit-stop pauses simulation dt briefly, then resumes
  fx.triggerHitStop(0.05);
  assert.equal(fx.update(0.03), 0, 'Hit-stop returns 0 simDt while active');
  assert.equal(fx.update(0.03), 0, 'Hit-stop finishes on expiration tick');
  assert.equal(fx.update(0.016), 0.016, 'Simulation dt resumes normally after hit-stop');

  // Gold flash decays cleanly
  fx.triggerFlash('#ffd670', 0.3);
  assert.equal(fx.flashAlpha, 0.3);
  fx.update(0.25);
  assert.equal(fx.flashAlpha, 0, 'Flash decays to 0');

  // Particle pool burst & lifecycle
  const poolRef = fx.particles;
  fx.spawnBurst(100, 100, 10, '#ffd670', 50);
  const activeCount = fx.particles.filter((p) => p.active).length;
  assert.equal(activeCount, 10, 'Spawned 10 pooled particles');
  assert.equal(fx.particles, poolRef, 'Pool array reference unchanged (no allocation)');

  for (let i = 0; i < 20; i++) fx.update(0.05);
  assert.equal(fx.particles.filter((p) => p.active).length, 0, 'All particles expire back to pool');
}

console.log('ALL MILESTONE 4 AUDIO & GAME FEEL TESTS PASSED');
