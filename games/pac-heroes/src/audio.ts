export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.05,
    slideTo?: number,
    delay = 0,
  ): void {
    if (this.muted) return;
    const ctx = this.ctx;
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  chomp(alt: boolean): void {
    this.tone(alt ? 300 : 220, 0.07, 'square', 0.03);
  }

  power(): void {
    this.tone(520, 0.16, 'triangle', 0.06, 180);
    this.tone(760, 0.14, 'sine', 0.04, 300, 0.08);
  }

  banish(index: number): void {
    const base = 320 + index * 120;
    this.tone(base, 0.1, 'square', 0.05, base * 1.8);
    this.tone(base * 1.5, 0.12, 'triangle', 0.04, base * 2.4, 0.06);
  }

  death(): void {
    this.tone(420, 0.5, 'sawtooth', 0.06, 60);
    this.tone(300, 0.45, 'square', 0.04, 45, 0.1);
  }

  levelUp(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.05, undefined, i * 0.09));
  }

  start(): void {
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.14, 'square', 0.05, undefined, i * 0.07));
  }
}
