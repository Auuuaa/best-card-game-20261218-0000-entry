// sound.js — every noise is synthesized with WebAudio: card flips, chips,
// the burn of a perfect 21, the crash of a bust. No audio files.
'use strict';
window.BB = window.BB || {};

BB.sound = {
  ctx: null,
  muted: false,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, gain, slideTo, delay) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain || 0.16, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  noise(dur, gain, delay) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const amp = this.ctx.createGain();
    amp.gain.value = gain || 0.12;
    src.connect(amp).connect(this.ctx.destination);
    src.start(t0);
  },

  flip() { this.noise(0.09, 0.1); this.tone(520, 0.07, 'triangle', 0.06, 880); },
  chip() { this.tone(1560, 0.09, 'square', 0.05); this.tone(2090, 0.12, 'square', 0.05, null, 0.06); },
  hit() { this.flip(); },
  stand() { this.tone(330, 0.14, 'triangle', 0.12, 262); },
  power() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.13, 'triangle', 0.1, null, i * 0.06)); },
  burn21() {
    this.noise(0.5, 0.16);
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.07, null, i * 0.08));
  },
  bust() { this.tone(220, 0.55, 'sawtooth', 0.14, 55); this.noise(0.4, 0.12, 0.05); },
  hurt() { this.tone(160, 0.25, 'square', 0.12, 90); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.13, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.13, null, i * 0.16)); },
};
