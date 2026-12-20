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

console.log('M4 AUDIO FALLBACK TESTS PASSED');
