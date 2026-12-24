/**
 * Synthesised sound effects, no audio files. Browsers only allow audio after a
 * gesture, so create this from a click, key press or swipe.
 */
export class Game2048Audio {
  private readonly context = new AudioContext();

  private tone(frequency: number, at: number, length: number, volume: number, type: OscillatorType = "sine") {
    const { context } = this;
    void context.resume();
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** Unlocks playback. Call from a user gesture. */
  wake(): void {
    void this.context.resume();
  }

  slide(): void {
    this.tone(190, 0, 0.06, 0.05, "triangle");
  }

  /** Bigger tiles ring higher, one pentatonic step per doubling. */
  merge(value: number): void {
    const step = Math.log2(value) - 2;
    const scale = [0, 2, 4, 7, 9];
    const semitones = 12 * Math.floor(step / scale.length) + scale[step % scale.length];
    const note = 262 * 2 ** (semitones / 12);
    this.tone(note, 0.06, 0.2, 0.12);
    this.tone(note * 2, 0.06, 0.12, 0.04);
  }

  win(): void {
    [523, 659, 784, 1047].forEach((note, i) => this.tone(note, 0.15 + i * 0.12, 0.45, 0.12));
  }

  over(): void {
    [330, 262, 196].forEach((note, i) => this.tone(note, 0.1 + i * 0.16, 0.35, 0.1, "triangle"));
  }

  dispose(): void {
    void this.context.close();
  }
}
