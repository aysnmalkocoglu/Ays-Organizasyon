// Offline-safe Web Audio API multi-track melody engine + custom audio playback for Davetname.
// Built-in melodies require zero external URLs; users can also play their own uploaded audio or HTTPS link.

export type MusicMood = 'romantic' | 'cinematic' | 'fun';

export type MusicTrackId =
  | 'music-box'
  | 'piano-waltz'
  | 'harp-serenade'
  | 'violin-romance'
  | 'sunset-guitar'
  | 'canon-strings'
  | 'cinema-chimes'
  | 'moonlight-celesta'
  | 'royal-organ'
  | 'garden-ukulele'
  | 'party-marimba'
  | 'confetti-swing'
  | 'breeze-kalimba'
  | 'bossa-garden';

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
      { notes: [174.61, 349.23], wave: 'triangle', gain: 0.032, dur: 1.5 },
      { notes: [440.0, 523.25], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [440.0, 523.25], wave: 'sine', gain: 0.018, dur: 0.75 },
      { notes: [146.83, 293.66], wave: 'triangle', gain: 0.032, dur: 1.5 },
      { notes: [349.23, 523.25], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [440.0, 587.33], wave: 'sine', gain: 0.019, dur: 0.75 },
      { notes: [233.08, 349.23], wave: 'triangle', gain: 0.03, dur: 1.5 },
      { notes: [466.16, 587.33], wave: 'sine', gain: 0.022, dur: 0.85 },
      { notes: [523.25], wave: 'sine', gain: 0.024, dur: 0.9 },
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

  // Romantik 4: Keman Romansı (uzun, duygusal yaylı akorlar — G–Em–C–D)
  'violin-romance': {
    tempoMs: 1120,
    steps: [
      { notes: [196.0, 293.66, 392.0, 493.88], wave: 'triangle', gain: 0.022, dur: 2.2 },
      { notes: [587.33], wave: 'sine', gain: 0.026, dur: 1.7 },
      { notes: [164.81, 246.94, 329.63, 392.0], wave: 'triangle', gain: 0.022, dur: 2.2 },
      { notes: [493.88], wave: 'sine', gain: 0.025, dur: 1.7 },
      { notes: [130.81, 261.63, 329.63, 392.0], wave: 'triangle', gain: 0.022, dur: 2.2 },
      { notes: [659.25], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [146.83, 293.66, 369.99, 440.0], wave: 'triangle', gain: 0.022, dur: 2.2 },
      { notes: [587.33, 739.99], wave: 'sine', gain: 0.02, dur: 1.9 },
    ],
  },

  // Romantik 5: Akustik Gitar (yumuşak parmak tekniği — C–G–Am–F)
  'sunset-guitar': {
    tempoMs: 410,
    steps: [
      { notes: [130.81], wave: 'triangle', gain: 0.026, dur: 1.4 },
      { notes: [329.63], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [392.0], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [523.25], wave: 'sine', gain: 0.02, dur: 1.1 },
      { notes: [196.0], wave: 'triangle', gain: 0.026, dur: 1.4 },
      { notes: [293.66], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [392.0], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [493.88], wave: 'sine', gain: 0.02, dur: 1.1 },
      { notes: [220.0], wave: 'triangle', gain: 0.026, dur: 1.4 },
      { notes: [329.63], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [440.0], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [523.25], wave: 'sine', gain: 0.02, dur: 1.1 },
      { notes: [174.61], wave: 'triangle', gain: 0.026, dur: 1.4 },
      { notes: [261.63], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [349.23], wave: 'triangle', gain: 0.018, dur: 0.9 },
      { notes: [440.0], wave: 'sine', gain: 0.022, dur: 1.2 },
    ],
  },

  // Sinematik 1: Nikah Yaylıları (Kanon armonisinde asil D–A–Bm–F#m–G–D–G–A)
  'canon-strings': {
    tempoMs: 920,
    steps: [
      { notes: [146.83, 293.66, 369.99, 739.99], wave: 'triangle', gain: 0.024, dur: 1.9 },
      { notes: [110.0, 220.0, 329.63, 659.25], wave: 'triangle', gain: 0.022, dur: 1.9 },
      { notes: [123.47, 246.94, 293.66, 587.33], wave: 'triangle', gain: 0.024, dur: 1.9 },
      { notes: [185.0, 277.18, 369.99, 554.37], wave: 'triangle', gain: 0.022, dur: 1.9 },
      { notes: [196.0, 293.66, 392.0, 493.88], wave: 'triangle', gain: 0.024, dur: 1.9 },
      { notes: [146.83, 293.66, 369.99, 587.33], wave: 'triangle', gain: 0.022, dur: 1.9 },
      { notes: [196.0, 293.66, 392.0, 659.25], wave: 'triangle', gain: 0.024, dur: 1.9 },
      { notes: [220.0, 329.63, 440.0, 739.99], wave: 'triangle', gain: 0.023, dur: 2.1 },
    ],
  },

  // Sinematik 2: Sinema Çanları (yıldızlı, yankılı açılış akorları)
  'cinema-chimes': {
    tempoMs: 1250,
    steps: [
      { notes: [523.25, 659.25, 783.99], wave: 'sine', gain: 0.026, dur: 2.6 },
      { notes: [493.88, 739.99, 987.77], wave: 'sine', gain: 0.022, dur: 2.5 },
      { notes: [440.0, 523.25, 659.25], wave: 'sine', gain: 0.026, dur: 2.6 },
      { notes: [392.0, 587.33, 783.99], wave: 'sine', gain: 0.024, dur: 2.5 },
      { notes: [349.23, 523.25, 659.25], wave: 'sine', gain: 0.026, dur: 2.6 },
      { notes: [392.0, 493.88, 739.99], wave: 'sine', gain: 0.024, dur: 2.7 },
    ],
  },

  // Sinematik 3: Ay Işığı Celesta (kristal tınıda yüksek oktav yürüyüş)
  'moonlight-celesta': {
    tempoMs: 690,
    steps: [
      { notes: [587.33, 880.0], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [739.99], wave: 'sine', gain: 0.022, dur: 1.5 },
      { notes: [659.25, 987.77], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [587.33], wave: 'sine', gain: 0.022, dur: 1.5 },
      { notes: [493.88, 739.99], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [659.25], wave: 'sine', gain: 0.022, dur: 1.5 },
      { notes: [554.37, 880.0], wave: 'sine', gain: 0.024, dur: 1.8 },
      { notes: [1174.66], wave: 'sine', gain: 0.018, dur: 2.2 },
    ],
  },

  // Sinematik 4: Klasik Tören (sıcak ve vakur org armonisi)
  'royal-organ': {
    tempoMs: 1080,
    steps: [
      { notes: [130.81, 196.0, 261.63, 329.63], wave: 'triangle', gain: 0.024, dur: 2.0 },
      { notes: [146.83, 220.0, 261.63, 349.23], wave: 'triangle', gain: 0.022, dur: 2.0 },
      { notes: [164.81, 246.94, 329.63, 392.0], wave: 'triangle', gain: 0.023, dur: 2.0 },
      { notes: [174.61, 261.63, 349.23, 440.0], wave: 'triangle', gain: 0.024, dur: 2.0 },
      { notes: [196.0, 293.66, 392.0, 493.88], wave: 'triangle', gain: 0.024, dur: 2.1 },
      { notes: [130.81, 261.63, 329.63, 523.25], wave: 'triangle', gain: 0.025, dur: 2.3 },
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

  // Eğlenceli 4: Tatlı Kalimba (yumuşak tahta tuşlu yaz esintisi)
  'breeze-kalimba': {
    tempoMs: 360,
    steps: [
      { notes: [523.25], wave: 'sine', gain: 0.036, dur: 0.65 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 0.65 },
      { notes: [783.99], wave: 'sine', gain: 0.034, dur: 0.7 },
      { notes: [987.77], wave: 'sine', gain: 0.028, dur: 0.8 },
      { notes: [880.0], wave: 'sine', gain: 0.032, dur: 0.65 },
      { notes: [783.99], wave: 'sine', gain: 0.03, dur: 0.65 },
      { notes: [659.25], wave: 'sine', gain: 0.032, dur: 0.65 },
      { notes: [587.33], wave: 'sine', gain: 0.034, dur: 0.8 },
      { notes: [523.25, 783.99], wave: 'sine', gain: 0.028, dur: 0.85 },
      { notes: [659.25], wave: 'sine', gain: 0.03, dur: 0.6 },
      { notes: [783.99], wave: 'sine', gain: 0.032, dur: 0.65 },
      { notes: [1046.5], wave: 'sine', gain: 0.028, dur: 0.9 },
    ],
  },

  // Eğlenceli 5: Bahçe Bossa (zarif kokteyl ve açık hava düğün ritmi)
  'bossa-garden': {
    tempoMs: 390,
    steps: [
      { notes: [261.63, 329.63, 493.88], wave: 'triangle', gain: 0.02, dur: 0.55 },
      { notes: [587.33], wave: 'sine', gain: 0.02, dur: 0.4 },
      { notes: [261.63, 329.63, 493.88], wave: 'triangle', gain: 0.018, dur: 0.45 },
      { notes: [659.25], wave: 'sine', gain: 0.02, dur: 0.5 },
      { notes: [220.0, 261.63, 392.0], wave: 'triangle', gain: 0.02, dur: 0.55 },
      { notes: [523.25], wave: 'sine', gain: 0.02, dur: 0.4 },
      { notes: [293.66, 349.23, 523.25], wave: 'triangle', gain: 0.02, dur: 0.55 },
      { notes: [659.25], wave: 'sine', gain: 0.022, dur: 0.5 },
      { notes: [196.0, 293.66, 493.88], wave: 'triangle', gain: 0.02, dur: 0.55 },
      { notes: [587.33], wave: 'sine', gain: 0.022, dur: 0.45 },
      { notes: [392.0, 523.25], wave: 'sine', gain: 0.02, dur: 0.55 },
      { notes: [659.25], wave: 'sine', gain: 0.024, dur: 0.65 },
    ],
  },
};

class AmbientMelodyPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private noteIndex = 0;
  private active = false;
  private currentTrack: MusicTrackId = 'music-box';
  private customAudioSrc: string | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private usingCustomEl = false;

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

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0.65;
      el.setAttribute('playsinline', '');
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private stopSynth(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private stopAudioEl(): void {
    this.usingCustomEl = false;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // Ignore pause error
      }
    }
  }

  public getTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public setTrack(trackId: MusicTrackId): void {
    const nextTrack = TRACK_PATTERNS[trackId] ? trackId : 'music-box';
    if (this.currentTrack === nextTrack) return;
    this.currentTrack = nextTrack;
    this.noteIndex = 0;
    if (this.active && !this.customAudioSrc) {
      this.restartLoop();
    }
  }

  public setCustomAudio(src: string | null): void {
    const normalized = src && src.trim() ? src.trim() : null;
    if (this.customAudioSrc === normalized) return;
    this.customAudioSrc = normalized;

    if (!normalized) {
      this.stopAudioEl();
      if (this.active) {
        this.startSynth();
      }
      return;
    }

    if (this.active) {
      this.startCustomAudio(normalized);
    }
  }

  private startCustomAudio(src: string): void {
    const el = this.ensureAudioEl();
    if (!el) {
      this.startSynth();
      return;
    }
    this.stopSynth();
    if (el.src !== src) {
      el.src = src;
      el.currentTime = 0;
    }
    this.usingCustomEl = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Graceful fallback to built-in Web Audio melody if remote/local audio cannot play
        if (!this.active || this.customAudioSrc !== src) return;
        this.usingCustomEl = false;
        this.startSynth();
      });
    }
  }

  private startSynth(): void {
    this.stopAudioEl();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const kickOff = () => {
      if (!this.active || this.usingCustomEl) return;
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

  public start(trackId?: MusicTrackId, customSrc?: string | null): void {
    if (trackId && TRACK_PATTERNS[trackId]) {
      if (this.currentTrack !== trackId) {
        this.currentTrack = trackId;
        this.noteIndex = 0;
      }
    }

    if (customSrc !== undefined) {
      this.customAudioSrc = customSrc && customSrc.trim() ? customSrc.trim() : null;
    }

    this.active = true;

    if (this.customAudioSrc) {
      this.startCustomAudio(this.customAudioSrc);
      return;
    }

    this.stopAudioEl();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.timer !== null) {
      this.restartLoop();
      return;
    }

    this.startSynth();
  }

  private scheduleInterval(): void {
    this.stopSynth();
    const pattern = TRACK_PATTERNS[this.currentTrack] ?? TRACK_PATTERNS['music-box'];
    this.timer = window.setInterval(() => {
      if (!this.active || this.usingCustomEl) return;
      this.playStep();
    }, pattern.tempoMs);
  }

  private restartLoop(): void {
    this.stopSynth();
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
    this.stopSynth();
    this.stopAudioEl();
  }

  public dispose(): void {
    this.stop();
    this.noteIndex = 0;
    this.customAudioSrc = null;
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const melodyPlayer = new AmbientMelodyPlayer();
