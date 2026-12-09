/**
 * Zero-asset procedural Web Audio API sound effects synthesizer.
 */
export class SoundManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
    this._gemCombo = 0;
    this._lastGemTime = 0;
  }

  unlock() {
    if (this.muted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio restrictions in headless/restricted environments
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  play(name) {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    switch (name) {
      case 'shoot':
        this._tone(580, 180, 0.075, 'square', 0.045);
        break;
      case 'crossbow':
        this._tone(820, 320, 0.06, 'triangle', 0.05);
        break;
      case 'slash':
        this._tone(320, 95, 0.11, 'sawtooth', 0.06);
        break;
      case 'magic':
        this._tone(420, 760, 0.12, 'sine', 0.055);
        break;
      case 'hit':
        this._tone(160, 65, 0.065, 'triangle', 0.05);
        break;
      case 'gem': {
        const nowMs = performance.now();
        if (nowMs - this._lastGemTime < 420) this._gemCombo = Math.min(10, this._gemCombo + 1);
        else this._gemCombo = 0;
        this._lastGemTime = nowMs;
        const base = 520 + this._gemCombo * 48;
        this._tone(base, base * 1.25, 0.07, 'sine', 0.045);
        break;
      }
      case 'active':
        this._tone(260, 680, 0.18, 'sawtooth', 0.07);
        this._tone(520, 880, 0.15, 'triangle', 0.05, 0.05);
        break;
      case 'shockwave':
        this._tone(220, 58, 0.24, 'sawtooth', 0.095, 0);
        this._tone(740, 260, 0.16, 'square', 0.05, 0.02);
        break;
      case 'gravity_well':
        this._tone(180, 92, 0.34, 'sine', 0.085, 0);
        this._tone(360, 140, 0.28, 'triangle', 0.05, 0.05);
        break;
      case 'gravity_explode':
        this._tone(480, 70, 0.32, 'sawtooth', 0.1, 0);
        this._tone(880, 220, 0.2, 'triangle', 0.06, 0.03);
        break;
      case 'arrow_rain':
        this._tone(920, 420, 0.09, 'triangle', 0.065, 0);
        this._tone(1040, 480, 0.09, 'triangle', 0.06, 0.055);
        this._tone(1160, 520, 0.11, 'triangle', 0.06, 0.11);
        break;
      case 'whirlwind':
        this._tone(280, 120, 0.19, 'sawtooth', 0.085, 0);
        this._tone(420, 620, 0.14, 'triangle', 0.055, 0.04);
        break;
      case 'levelup':
        this._tone(523, 523, 0.12, 'triangle', 0.08, 0);
        this._tone(659, 659, 0.12, 'triangle', 0.08, 0.08);
        this._tone(784, 1046, 0.24, 'triangle', 0.09, 0.16);
        break;
      case 'boss':
        this._tone(140, 80, 0.35, 'sawtooth', 0.1, 0);
        this._tone(110, 55, 0.45, 'sawtooth', 0.11, 0.2);
        break;
      case 'meteor':
        this._tone(340, 52, 0.28, 'sawtooth', 0.095, 0);
        this._tone(180, 45, 0.22, 'triangle', 0.075, 0.04);
        break;
      case 'summon':
        this._tone(190, 390, 0.22, 'triangle', 0.075, 0);
        this._tone(280, 520, 0.2, 'sine', 0.06, 0.08);
        break;
      case 'enrage':
        this._tone(160, 62, 0.36, 'sawtooth', 0.11, 0);
        this._tone(240, 92, 0.32, 'sawtooth', 0.09, 0.1);
        this._tone(520, 220, 0.24, 'square', 0.06, 0.18);
        break;
      case 'upgrade':
        this._tone(587, 880, 0.12, 'triangle', 0.08, 0);
        this._tone(880, 1318, 0.2, 'sine', 0.085, 0.09);
        break;
      case 'victory':
        this._tone(523, 523, 0.14, 'triangle', 0.09, 0);
        this._tone(659, 659, 0.14, 'triangle', 0.09, 0.12);
        this._tone(784, 784, 0.14, 'triangle', 0.09, 0.24);
        this._tone(1046, 1046, 0.35, 'triangle', 0.1, 0.36);
        break;
      case 'gameover':
        this._tone(320, 220, 0.22, 'sawtooth', 0.07, 0);
        this._tone(220, 110, 0.38, 'sawtooth', 0.08, 0.2);
        break;
      default:
        break;
    }
  }
}
