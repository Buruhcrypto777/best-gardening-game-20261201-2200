// GOLDENROW — all sound is synthesised with WebAudio. No audio files are
// shipped: every effect is a few oscillators or a burst of filtered noise,
// so the game stays silent on disk and musical in play.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Create the context on first user gesture; browsers block it before. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Math.random is fine here: noise is audio texture only, never game
  // logic, so it cannot change what the garden does.
  noise(dur, vol, freq = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  plant() {
    this.tone(520, 0.09, 'sine', 0.5);
    this.tone(780, 0.12, 'sine', 0.35, 0.05);
  }

  water() {
    this.noise(0.22, 0.5, 900);
    this.tone(300, 0.18, 'sine', 0.25, 0.03);
  }

  harvest() {
    this.tone(660, 0.1, 'triangle', 0.5);
    this.tone(880, 0.12, 'triangle', 0.5, 0.07);
    this.tone(1320, 0.16, 'triangle', 0.4, 0.14);
  }

  coin() {
    this.tone(990, 0.08, 'square', 0.22);
    this.tone(1480, 0.14, 'square', 0.18, 0.06);
  }

  dawn() {
    this.tone(392, 0.25, 'sine', 0.4);
    this.tone(523, 0.3, 'sine', 0.4, 0.12);
    this.tone(659, 0.35, 'sine', 0.35, 0.24);
  }

  error() {
    this.tone(160, 0.16, 'sawtooth', 0.3);
  }

  season() {
    this.tone(523, 0.2, 'triangle', 0.4);
    this.tone(659, 0.2, 'triangle', 0.4, 0.1);
    this.tone(784, 0.3, 'triangle', 0.4, 0.2);
    this.tone(1046, 0.4, 'triangle', 0.35, 0.3);
  }
}
