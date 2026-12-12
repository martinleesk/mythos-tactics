/**
 * 零素材 Web Audio API 合成音效與動態神話氛圍 BGM 引擎
 * 支援備戰（空靈五聲豎琴）與戰鬥（史詩節奏和弦）雙模式切換，獨立音樂／音效開關
 */

const PREP_SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // D 五聲音階
const COMBAT_BASS = [146.83, 146.83, 174.61, 130.81, 146.83, 196.0, 164.81, 130.81];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = false;
    this.bgmMode = 'prep'; // 'prep' | 'combat'
    this._bgmTimer = null;
    this._bgmStep = 0;
  }

  _ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBgm();
    else if (this.bgmEnabled) this._startBgmLoop();
    return this.muted;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled && !this.muted) {
      this._ensureCtx();
      this._startBgmLoop();
    } else {
      this.stopBgm();
    }
    return this.bgmEnabled;
  }

  setBgmMode(mode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    if (this.bgmEnabled && !this.muted) {
      this._startBgmLoop();
    }
  }

  _startBgmLoop() {
    this.stopBgm();
    const stepMs = this.bgmMode === 'combat' ? 280 : 620;
    this._bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      this._playBgmStep();
    }, stepMs);
  }

  stopBgm() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  _playBgmStep() {
    const step = this._bgmStep;
    this._bgmStep += 1;

    if (this.bgmMode === 'prep') {
      const note = PREP_SCALE[(step * 2 + (step % 3)) % PREP_SCALE.length];
      this._tone(note, 0.55, { type: 'sine', gain: 0.025 });
      if (step % 4 === 0) {
        this._tone(note * 0.5, 0.9, { type: 'triangle', gain: 0.02 });
      }
    } else {
      const bass = COMBAT_BASS[step % COMBAT_BASS.length];
      this._tone(bass, 0.22, { type: 'sawtooth', gain: 0.022, slideTo: bass * 0.96 });
      if (step % 2 === 0) {
        const lead = PREP_SCALE[(step + 2) % PREP_SCALE.length];
        this._tone(lead, 0.18, { type: 'triangle', gain: 0.02 });
      }
    }
  }

  _tone(freq, duration, { type = 'sine', gain = 0.08, slideTo = null, delay = 0 } = {}) {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBuy() {
    this._tone(587.3, 0.09, { type: 'triangle', gain: 0.09 });
    this._tone(880, 0.14, { type: 'triangle', gain: 0.08, delay: 0.06 });
  }

  playStarUp() {
    this._tone(523.25, 0.18, { type: 'triangle', gain: 0.11, delay: 0 });
    this._tone(659.25, 0.2, { type: 'triangle', gain: 0.11, delay: 0.08 });
    this._tone(783.99, 0.24, { type: 'triangle', gain: 0.11, delay: 0.16 });
    this._tone(1046.5, 0.36, { type: 'sine', gain: 0.12, delay: 0.24 });
  }

  playPlace() {
    this._tone(320, 0.08, { type: 'sine', gain: 0.08, slideTo: 480 });
  }

  playAttack() {
    this._tone(210, 0.06, { type: 'sawtooth', gain: 0.035, slideTo: 95 });
  }

  playUltimate() {
    this._tone(440, 0.28, { type: 'sawtooth', gain: 0.075, slideTo: 180 });
    this._tone(880, 0.32, { type: 'triangle', gain: 0.07, slideTo: 520, delay: 0.04 });
  }

  playVictory() {
    this._tone(523.25, 0.16, { type: 'triangle', gain: 0.1, delay: 0 });
    this._tone(659.25, 0.16, { type: 'triangle', gain: 0.1, delay: 0.12 });
    this._tone(783.99, 0.35, { type: 'triangle', gain: 0.12, delay: 0.24 });
  }

  playDefeat() {
    this._tone(260, 0.22, { type: 'sawtooth', gain: 0.08, slideTo: 180 });
    this._tone(180, 0.36, { type: 'sawtooth', gain: 0.08, slideTo: 110, delay: 0.18 });
  }
}

export const sfx = new SoundEngine();
