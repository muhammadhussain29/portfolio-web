/**
 * Small synthesised soundtrack: no audio files. The context is created from a
 * click or key press, as browsers require, and only when sound is on.
 */
export class NightRunAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private engine: { oscillator: OscillatorNode; gain: GainNode } | null = null;

  /** Call from a user gesture. Safe to call repeatedly. */
  enable(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);

    const oscillator = context.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = 60;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 260;
    const gain = context.createGain();
    gain.gain.value = 0;
    oscillator.connect(filter).connect(gain).connect(master);
    oscillator.start();

    this.context = context;
    this.master = master;
    this.engine = { oscillator, gain };
  }

  disable(): void {
    void this.context?.suspend();
  }

  /** Engine note follows speed; pass 0 to idle it out. */
  setEngine(speed: number): void {
    if (!this.context || !this.engine) return;
    const now = this.context.currentTime;
    this.engine.oscillator.frequency.setTargetAtTime(42 + speed * 1.5, now, 0.08);
    this.engine.gain.gain.setTargetAtTime(speed > 0 ? 0.1 : 0, now, 0.08);
  }

  private tone(frequency: number, at: number, length: number, volume: number, type: OscillatorType) {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + at;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** The musical pressure horn, three notes. */
  horn(): void {
    [392, 494, 587, 494].forEach((note, i) => {
      this.tone(note, i * 0.09, 0.13, 0.16, "square");
      this.tone(note * 1.5, i * 0.09, 0.13, 0.07, "square");
    });
  }

  chai(): void {
    this.tone(880, 0, 0.16, 0.2, "sine");
    this.tone(1320, 0.07, 0.24, 0.16, "sine");
  }

  close(combo: number): void {
    this.tone(330 * Math.pow(1.122, combo), 0, 0.14, 0.18, "triangle");
  }

  blocked(): void {
    this.tone(150, 0, 0.1, 0.14, "square");
  }

  sunrise(): void {
    [523, 659, 784, 1047].forEach((note, i) => this.tone(note, i * 0.13, 0.5, 0.15, "sine"));
  }

  crash(): void {
    if (!this.context || !this.master) return;
    const { context } = this;
    const length = Math.floor(context.sampleRate * 0.5);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const gain = context.createGain();
    gain.gain.value = 0.6;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  }

  dispose(): void {
    void this.context?.close();
    this.context = null;
    this.master = null;
    this.engine = null;
  }
}
