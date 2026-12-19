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

  /**
   * 商業抽卡多巴胺：刷出 5 費傳說創世主神時觸發聖鐘＋鎏金豎琴和弦
   */
  playLegendaryRoll() {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.42, { type: i % 2 === 0 ? 'triangle' : 'sine', gain: 0.095, delay: i * 0.055 });
    });
  }

  /**
   * 神格飛升：低頻聖歌共鳴＋輝煌金鐘
   */
  playAscend() {
    this._tone(146.83, 0.65, { type: 'sawtooth', gain: 0.06, slideTo: 220 });
    this._tone(440, 0.45, { type: 'triangle', gain: 0.1, delay: 0.08 });
    this._tone(659.25, 0.5, { type: 'triangle', gain: 0.1, delay: 0.16 });
    this._tone(880, 0.65, { type: 'sine', gain: 0.12, delay: 0.24 });
  }

  playStarUp(star = 2) {
    const base = star >= 3 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    base.forEach((f, i) => {
      this._tone(f, i === base.length - 1 ? 0.45 : 0.2, {
        type: i === base.length - 1 ? 'sine' : 'triangle',
        gain: star >= 3 ? 0.13 : 0.11,
        delay: i * 0.075,
      });
    });
  }

  playPlace() {
    this._tone(320, 0.08, { type: 'sine', gain: 0.08, slideTo: 480 });
  }

  playAttack() {
    this._tone(210, 0.06, { type: 'sawtooth', gain: 0.035, slideTo: 95 });
  }

  /**
   * 致命暴擊：低頻 Sub-bass 重擊＋金屬清脆回響
   */
  playCrit() {
    this._tone(120, 0.14, { type: 'sine', gain: 0.11, slideTo: 48 });
    this._tone(987.77, 0.11, { type: 'triangle', gain: 0.075, slideTo: 1318.5, delay: 0.02 });
  }

  /**
   * 元素分層大招音效（依神系觸發雷霆／烈焰／劍鳴／天門金鐘＋低頻爆發）
   */
  playUltimate(pantheon = 'eastern') {
    // 共同底層低頻震爆（Sub-bass punch）
    this._tone(110, 0.34, { type: 'sine', gain: 0.11, slideTo: 42 });

    if (pantheon === 'babylon') {
      this._tone(587.33, 0.28, { type: 'triangle', gain: 0.095, delay: 0.02 });
      this._tone(880, 0.34, { type: 'triangle', gain: 0.095, delay: 0.09 });
      this._tone(1174.66, 0.42, { type: 'sine', gain: 0.1, delay: 0.16 });
    } else if (pantheon === 'greek' || pantheon === 'norse') {
      this._tone(620, 0.24, { type: 'sawtooth', gain: 0.075, slideTo: 140, delay: 0.02 });
      this._tone(1240, 0.18, { type: 'square', gain: 0.045, slideTo: 320, delay: 0.06 });
    } else if (pantheon === 'japanese') {
      this._tone(980, 0.22, { type: 'triangle', gain: 0.085, slideTo: 420, delay: 0.02 });
      this._tone(1480, 0.28, { type: 'sine', gain: 0.07, slideTo: 880, delay: 0.07 });
    } else {
      this._tone(440, 0.28, { type: 'sawtooth', gain: 0.075, slideTo: 180 });
      this._tone(880, 0.32, { type: 'triangle', gain: 0.075, slideTo: 520, delay: 0.04 });
    }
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
