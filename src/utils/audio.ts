// Offline-safe Web Audio API multi-track melody engine for Davetname.
// Zero external audio URLs required — works reliably in PWA and offline mode.

export type MusicMood = 'romantic' | 'fun';

export type MusicTrackId =
  | 'music-box'
  | 'piano-waltz'
  | 'harp-serenade'
  | 'garden-ukulele'
  | 'party-marimba'
  | 'confetti-swing';

interface TrackStep {
  notes: number[]; // Hz frequencies played together (chord/melody)
  wave?: OscillatorType;
  gain?: number;
  dur?: number;
}

interface TrackPattern {
  tempoMs: number;
  steps: TrackStep[];
}

const TRACK_PATTERNS: Record<MusicTrackId, TrackPattern> = {
  // Romantik 1: Zarif Müzik Kutusu (C majör pentatonik çan tınısı)
  'music-box': {
    tempoMs: 880,
    steps: [
      { notes: [523.25], wave: 'sine', gain: 0.036, dur: 1.7 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 1.6 },
      { notes: [783.99], wave: 'sine', gain: 0.034, dur: 1.8 },
      { notes: [659.25], wave: 'sine', gain: 0.028, dur: 1.5 },
      { notes: [587.33], wave: 'sine', gain: 0.034, dur: 1.7 },
      { notes: [739.99], wave: 'sine', gain: 0.03, dur: 1.6 },
      { notes: [880.0], wave: 'sine', gain: 0.032, dur: 1.9 },
      { notes: [659.25], wave: 'sine', gain: 0.028, dur: 1.5 },
      { notes: [493.88], wave: 'sine', gain: 0.032, dur: 1.7 },
      { notes: [587.33], wave: 'sine', gain: 0.03, dur: 1.6 },
      { notes: [783.99], wave: 'sine', gain: 0.034, dur: 1.9 },
      { notes: [659.25], wave: 'sine', gain: 0.028, dur: 1.5 },
    ],
  },

  // Romantik 2: Romantik Piyano Valsi (3/4 ritimde sıcak F–Dm–Bb–C armonisi)
  'piano-waltz': {
    tempoMs: 560,
    steps: [
      // F major
      { notes: [174.61, 349.23], wave: 'triangle', gain: 0.032, dur: 1.5 },
      { notes: [440.0, 523.25], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [440.0, 523.25], wave: 'sine', gain: 0.018, dur: 0.75 },
      // D minor
      { notes: [146.83, 293.66], wave: 'triangle', gain: 0.032, dur: 1.5 },
      { notes: [349.23, 523.25], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [440.0, 587.33], wave: 'sine', gain: 0.019, dur: 0.75 },
      // Bb major
      { notes: [233.08, 349.23], wave: 'triangle', gain: 0.03, dur: 1.5 },
      { notes: [466.16, 587.33], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [523.25], wave: 'sine', gain: 0.024, dur: 0.9 },
      // C major
      { notes: [130.81, 261.63], wave: 'triangle', gain: 0.032, dur: 1.5 },
      { notes: [392.0, 523.25], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [440.0, 659.25], wave: 'sine', gain: 0.02, dur: 1.1 },
    ],
  },

  // Romantik 3: Gece Arpı (yumuşak arpejli Am–F–C–G seranadı)
  'harp-serenade': {
    tempoMs: 480,
    steps: [
      { notes: [220.0], wave: 'sine', gain: 0.03, dur: 2.0 },
      { notes: [329.63], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [440.0], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [523.25], wave: 'sine', gain: 0.022, dur: 1.9 },
      { notes: [174.61], wave: 'sine', gain: 0.03, dur: 2.0 },
      { notes: [261.63], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [349.23], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [440.0], wave: 'sine', gain: 0.022, dur: 1.9 },
      { notes: [130.81], wave: 'sine', gain: 0.03, dur: 2.0 },
      { notes: [261.63], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [329.63], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [392.0], wave: 'sine', gain: 0.024, dur: 1.9 },
      { notes: [196.0], wave: 'sine', gain: 0.03, dur: 2.0 },
      { notes: [293.66], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [392.0], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [493.88], wave: 'sine', gain: 0.022, dur: 1.9 },
    ],
  },

  // Eğlenceli 1: Bahçe Neşesi (canlı ukulele ritminde G–D–Em–C)
  'garden-ukulele': {
    tempoMs: 310,
    steps: [
      { notes: [392.0, 493.88, 587.33], wave: 'triangle', gain: 0.022, dur: 0.42 },
      { notes: [587.33], wave: 'triangle', gain: 0.018, dur: 0.3 },
      { notes: [392.0, 493.88, 587.33], wave: 'triangle', gain: 0.02, dur: 0.35 },
      { notes: [783.99], wave: 'sine', gain: 0.022, dur: 0.42 },
      { notes: [293.66, 369.99, 440.0], wave: 'triangle', gain: 0.022, dur: 0.42 },
      { notes: [587.33], wave: 'triangle', gain: 0.018, dur: 0.3 },
      { notes: [659.25], wave: 'sine', gain: 0.022, dur: 0.35 },
      { notes: [739.99], wave: 'sine', gain: 0.022, dur: 0.42 },
      { notes: [329.63, 392.0, 493.88], wave: 'triangle', gain: 0.022, dur: 0.42 },
      { notes: [659.25], wave: 'triangle', gain: 0.018, dur: 0.3 },
      { notes: [587.33], wave: 'sine', gain: 0.02, dur: 0.35 },
      { notes: [493.88], wave: 'sine', gain: 0.02, dur: 0.42 },
      { notes: [261.63, 329.63, 392.0], wave: 'triangle', gain: 0.022, dur: 0.42 },
      { notes: [523.25], wave: 'triangle', gain: 0.018, dur: 0.3 },
      { notes: [587.33], wave: 'sine', gain: 0.022, dur: 0.35 },
      { notes: [659.25], wave: 'sine', gain: 0.024, dur: 0.5 },
    ],
  },

  // Eğlenceli 2: Kutlama Marimbası (baby shower & doğum günü için neşeli zıplayan melodi)
  'party-marimba': {
    tempoMs: 280,
    steps: [
      { notes: [523.25], wave: 'sine', gain: 0.04, dur: 0.28 },
      { notes: [659.25], wave: 'sine', gain: 0.036, dur: 0.28 },
      { notes: [783.99], wave: 'sine', gain: 0.038, dur: 0.3 },
      { notes: [659.25], wave: 'sine', gain: 0.03, dur: 0.25 },
      { notes: [880.0], wave: 'sine', gain: 0.038, dur: 0.32 },
      { notes: [783.99], wave: 'sine', gain: 0.03, dur: 0.25 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 0.28 },
      { notes: [587.33], wave: 'sine', gain: 0.036, dur: 0.32 },
      { notes: [523.25, 392.0], wave: 'sine', gain: 0.028, dur: 0.3 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 0.28 },
      { notes: [783.99], wave: 'sine', gain: 0.034, dur: 0.28 },
      { notes: [1046.5], wave: 'sine', gain: 0.03, dur: 0.42 },
      { notes: [880.0], wave: 'sine', gain: 0.03, dur: 0.28 },
      { notes: [783.99], wave: 'sine', gain: 0.03, dur: 0.28 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 0.3 },
      { notes: [523.25], wave: 'sine', gain: 0.034, dur: 0.45 },
    ],
  },

  // Eğlenceli 3: Neşeli Kutlama (hareketli, köpüklü parti çan ritmi)
  'confetti-swing': {
    tempoMs: 340,
    steps: [
      { notes: [261.63, 523.25], wave: 'triangle', gain: 0.026, dur: 0.35 },
      { notes: [659.25], wave: 'sine', gain: 0.028, dur: 0.28 },
      { notes: [783.99], wave: 'sine', gain: 0.03, dur: 0.38 },
      { notes: [220.0, 659.25], wave: 'triangle', gain: 0.024, dur: 0.35 },
      { notes: [523.25], wave: 'sine', gain: 0.028, dur: 0.28 },
      { notes: [880.0], wave: 'sine', gain: 0.03, dur: 0.38 },
      { notes: [174.61, 698.46], wave: 'triangle', gain: 0.024, dur: 0.35 },
      { notes: [659.25], wave: 'sine', gain: 0.026, dur: 0.28 },
      { notes: [587.33], wave: 'sine', gain: 0.03, dur: 0.36 },
      { notes: [196.0, 587.33], wave: 'triangle', gain: 0.024, dur: 0.35 },
      { notes: [659.25], wave: 'sine', gain: 0.028, dur: 0.28 },
      { notes: [783.99, 1046.5], wave: 'sine', gain: 0.022, dur: 0.48 },
    ],
  },
};

class AmbientMelodyPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private noteIndex = 0;
  private active = false;
  private currentTrack: MusicTrackId = 'music-box';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public getTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public setTrack(trackId: MusicTrackId): void {
    const nextTrack = TRACK_PATTERNS[trackId] ? trackId : 'music-box';
    if (this.currentTrack === nextTrack) return;
    this.currentTrack = nextTrack;
    this.noteIndex = 0;
    if (this.active) {
      this.restartLoop();
    }
  }

  public start(trackId?: MusicTrackId): void {
    if (trackId && TRACK_PATTERNS[trackId]) {
      if (this.currentTrack !== trackId) {
        this.currentTrack = trackId;
        this.noteIndex = 0;
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.active) {
      this.restartLoop();
      return;
    }

    this.active = true;
    const kickOff = () => {
      if (!this.active) return;
      this.playStep();
      this.scheduleInterval();
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(kickOff)
        .catch(() => {});
    } else {
      kickOff();
    }
  }

  private scheduleInterval(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    const pattern = TRACK_PATTERNS[this.currentTrack] ?? TRACK_PATTERNS['music-box'];
    this.timer = window.setInterval(() => {
      if (!this.active) return;
      this.playStep();
    }, pattern.tempoMs);
  }

  private restartLoop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.playStep();
    this.scheduleInterval();
  }

  private playStep(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const pattern = TRACK_PATTERNS[this.currentTrack] ?? TRACK_PATTERNS['music-box'];
    const step = pattern.steps[this.noteIndex % pattern.steps.length];
    this.noteIndex += 1;

    const now = this.ctx.currentTime;
    const wave = step.wave ?? 'sine';
    const peakGain = step.gain ?? 0.032;
    const duration = step.dur ?? 1.2;

    step.notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);

      const attack = wave === 'triangle' ? 0.018 : 0.035;
      const level = peakGain / Math.sqrt(step.notes.length + i * 0.25);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.08);
    });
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
    this.noteIndex = 0;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const melodyPlayer = new AmbientMelodyPlayer();
