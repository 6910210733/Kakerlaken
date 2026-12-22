import { useSettings, type Settings } from '../store/settings.ts';

export type Sound =
  | 'shuffle' | 'deal' | 'select' | 'slide' | 'flip' | 'place' | 'right' | 'wrong' | 'start' | 'win' | 'lose' | 'click' | 'join';

/**
 * Every sound is synthesised here, so there are no audio files and nothing to license.
 * Browsers only allow audio after a click or key press: `unlock` runs on the first one.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private hall!: ConvolverNode;
  private noise!: AudioBuffer;
  private nextBar = 0;
  private bar = 0;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // A stone hall: three seconds of decaying noise as impulse response.
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (const channel of [0, 1]) {
      const d = impulse.getChannelData(channel);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        low += ((Math.random() * 2 - 1) - low) * 0.35;
        d[i] = low * (1 - i / d.length) ** 3.2;
      }
    }
    this.hall = ctx.createConvolver();
    this.hall.buffer = impulse;
    this.hall.connect(this.music);

    this.apply(useSettings.getState());
    useSettings.subscribe((s) => this.apply(s));
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()));
    this.nextBar = ctx.currentTime + 0.3;
    window.setInterval(() => this.compose(), 500);
  }

  play(sound: Sound, delay = 0): void {
    const { ctx } = this;
    const { muted, master, sfx } = useSettings.getState();
    if (!ctx || ctx.state !== 'running' || muted || master * sfx === 0) return;
    const at = ctx.currentTime + delay + 0.01;
    switch (sound) {
      case 'click': return this.paper(at, 0.03, 2600, 0.18);
      case 'select': this.paper(at, 0.06, 1900, 0.3); return this.tone(at, 520, 0.09, 0.05, 'triangle');
      case 'slide': return this.paper(at, 0.42, 900, 0.5, 2200);
      case 'flip': this.paper(at, 0.09, 3000, 0.45); return this.paper(at + 0.1, 0.07, 1500, 0.4);
      case 'deal': return this.paper(at, 0.07, 1700, 0.3);
      case 'place': this.paper(at, 0.05, 700, 0.6); return this.tone(at, 95, 0.16, 0.4, 'sine', 55);
      case 'shuffle':
        for (let i = 0; i < 22; i++) this.paper(at + i * 0.032 + Math.random() * 0.01, 0.035, 1500 + Math.random() * 1400, 0.22);
        return this.paper(at + 0.8, 0.2, 1100, 0.45, 2400);
      case 'join': return [392, 523].forEach((f, i) => this.bell(at + i * 0.1, f, 0.06));
      case 'right': return [440, 554, 659].forEach((f, i) => this.bell(at + i * 0.09, f, 0.1));
      case 'wrong': this.tone(at, 175, 0.5, 0.16, 'sawtooth', 110); return this.tone(at, 185, 0.5, 0.12, 'sawtooth', 116);
      case 'start': return [110, 164.8, 220].forEach((f, i) => this.bell(at + i * 0.28, f, 0.22, 3));
      case 'win': return [293.7, 440, 587.3, 740].forEach((f, i) => this.bell(at + i * 0.16, f, 0.12, 2.4));
      case 'lose':
        [146.8, 138.6, 110].forEach((f, i) => this.bell(at + i * 0.5, f, 0.24, 3.5));
        return this.tone(at + 1, 55, 2.6, 0.35, 'sine', 40);
    }
  }

  private apply(s: Settings): void {
    const now = this.ctx!.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, now, 0.05);
    this.sfx.gain.setTargetAtTime(s.sfx, now, 0.05);
    this.music.gain.setTargetAtTime(s.music * 0.6, now, 0.2);
  }

  /** Filtered noise: card on card, card on wood. */
  private paper(at: number, length: number, freq: number, gain: number, sweepTo = freq): void {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(freq, at);
    filter.frequency.linearRampToValueAtTime(sweepTo, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(gain, at + Math.min(0.02, length / 3));
    env.gain.exponentialRampToValueAtTime(0.0008, at + length);
    source.connect(filter).connect(env).connect(this.sfx);
    source.start(at, Math.random(), length + 0.05);
  }

  private tone(at: number, freq: number, length: number, gain: number, type: OscillatorType, slideTo = freq, out: AudioNode = this.sfx): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, at + length);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  /** Inharmonic partials make a struck-metal sound. */
  private bell(at: number, freq: number, gain: number, length = 1.4, out: AudioNode = this.sfx): void {
    for (const [ratio, level, decay] of [[1, 1, 1], [2.01, 0.5, 0.7], [2.76, 0.35, 0.5], [5.4, 0.14, 0.25]] as const) {
      this.tone(at, freq * ratio, length * decay, gain * level, 'sine', freq * ratio, out);
    }
  }

  /** Slow organ chords in D minor with an occasional far-off bell. Endless, never quite the same twice. */
  private compose(): void {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    if (this.nextBar < ctx.currentTime) this.nextBar = ctx.currentTime + 0.1;
    if (this.nextBar > ctx.currentTime + 1.5) return;
    const chords = [[73.4, 146.8, 220, 349.2], [58.3, 146.8, 233.1, 349.2], [49, 146.8, 196, 293.7], [55, 138.6, 220, 329.6]];
    const chord = chords[this.bar % 4]!;
    const at = this.nextBar;
    const length = 9;
    for (const freq of chord) {
      for (const detune of [-5, 4]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune + Math.random() * 3;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(freq < 100 ? 0.07 : 0.028, at + 3);
        env.gain.linearRampToValueAtTime(0, at + length + 2.5);
        osc.connect(env);
        env.connect(this.music);
        env.connect(this.hall);
        osc.start(at);
        osc.stop(at + length + 2.6);
      }
    }
    const scale = [293.7, 349.2, 440, 523.3, 587.3];
    for (let i = 0; i < 2; i++) {
      if (Math.random() < 0.7) this.bell(at + 1.5 + Math.random() * 6, scale[Math.floor(Math.random() * scale.length)]!, 0.02, 3, this.hall);
    }
    this.bar++;
    this.nextBar += length;
  }
}

export const audio = new AudioManager();
