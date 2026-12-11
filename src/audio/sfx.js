/**
 * 零素材 Web Audio API 合成音效引擎
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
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
    return this.muted;
  }

  _tone(freq, duration, { type = 'sine', gain = 0.08, slideTo = null, delay = 0 } = {}) {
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
