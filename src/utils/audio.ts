// Gentle, offline-safe Web Audio API music box melody for the Krem Mühür invitation.
// Zero external audio URLs required.

class AmbientMelodyPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private noteIndex = 0;
  private active = false;

  // Soft C major pentatonic / romantic harp notes (Hz)
  private readonly melody = [
    523.25, // C5
    659.25, // E5
    783.99, // G5
    659.25, // E5
    587.33, // D5
    739.99, // F#5 (warm lift)
    880.0,  // A5
    659.25, // E5
    493.88, // B4
    587.33, // D5
    783.99, // G5
    659.25, // E5
  ];

  public start(): void {
    if (this.active) return;
    if (typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    this.active = true;
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.active) this.playNote();
        })
        .catch(() => {});
    } else {
      this.playNote();
    }

    this.timer = window.setInterval(() => {
      if (!this.active) return;
      this.playNote();
    }, 950);
  }

  private playNote(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freq = this.melody[this.noteIndex % this.melody.length];
    this.noteIndex += 1;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Delicate music-box envelope
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 1.9);
  }

  public stop(): void {
    this.active = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const melodyPlayer = new AmbientMelodyPlayer();
