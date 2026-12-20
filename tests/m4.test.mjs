import assert from 'node:assert/strict';
import { AudioManager } from '../src/audio/audioManager.js';

// 1. AudioManager degrades gracefully when AudioContext is unavailable (Node/headless)
{
  const audio = new AudioManager();
  assert.equal(audio.unlock(), false, 'unlock() returns false safely when no window/AudioContext');
  assert.equal(audio.isMuted(), false);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.isMuted(), true);
  audio.setMuted(false);
  assert.equal(audio.isMuted(), false);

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

console.log('M4 AUDIO MOCK BUS TESTS PASSED');
