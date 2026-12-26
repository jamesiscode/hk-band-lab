import { encodeAudioBufferToWav } from './wavExport';
import * as Tone from 'tone';
import type { BandSong, InstrumentId, ScaleId } from '../types/band';
import {
  getCountInConfig,
  getEffectiveTotalSteps,
  getScaleNotes,
  transposeNoteOctave,
} from './musicMath';

export interface SongRef {
  current: BandSong;
}

export interface AudioDiagnostics {
  initialized: boolean;
  isPlaying: boolean;
  gestureBound: boolean;
  contextCreatedBy: string;
  rawState: string;
  sampleRate: number | null;
  currentTime: number | null;
  toneNow: number | null;
  destMuted: boolean | null;
  destVolDb: number | null;
  destMatchesCtx: boolean | null;
  masterVolumeDb: number | null;
  masterMuted: boolean | null;
  melodicSynthCount: number;
  hasPercussion: boolean;
  lastError: string | null;
  userAgent: string;
}

const ALL_INSTRUMENT_IDS: readonly InstrumentId[] = [
  'woodblock',
  'triangle_tambourine',
  'chinese_drum',
  'xylophone',
  'recorder',
  'piano_melodica',
  'guitar_bass',
  'guzheng',
  'erhu',
  'dizi',
];

type MelodicInstrumentId =
  | 'xylophone'
  | 'recorder'
  | 'piano_melodica'
  | 'guitar_bass'
  | 'guzheng'
  | 'erhu'
  | 'dizi';

interface PercussionVoices {
  woodblockHigh: Tone.MembraneSynth;
  woodblockLow: Tone.MembraneSynth;
  woodblockClaves: Tone.Synth;
  triangle: Tone.FMSynth;
  tambourine: Tone.NoiseSynth;
  handClap: Tone.NoiseSynth;
  lionDrum: Tone.MembraneSynth;
  snareNoise: Tone.NoiseSynth;
  snareBody: Tone.MembraneSynth;
  gongCymbal: Tone.FMSynth;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function volumePercentToDb(percent: number): number {
  const clamped = clampPercent(percent);
  if (clamped <= 0) return -60;
  const normalized = clamped / 100;
  return 20 * Math.log10(Math.pow(normalized, 1.4));
}

export class BandAudioEngine {
  private initialized = false;
  private gestureContextBound = false;
  private hasBoundContext = false;
  private contextCreatedBy = 'none';
  private nativeContext: AudioContext | null = null;
  private unlockPromise: Promise<void> | null = null;
  private isPlaying = false;
  private repeatEventId: number | null = null;
  private stepCounter = 0;
  private lastTransportStopMs = 0;
  private playbackSessionId = 0;
  private skipCountIn = false;
  private lastError: string | null = null;

  private masterVolume: Tone.Volume | null = null;
  private limiterNode: Tone.Limiter | null = null;
  private recorder: Tone.Recorder | null = null;
  private isRecording = false;
  private channels: Partial<Record<InstrumentId, Tone.Volume>> = {};
  private melodicSynths: Partial<Record<MelodicInstrumentId, Tone.PolySynth>> =
    {};
  private percussion: PercussionVoices | null = null;
  private countInWoodblock: Tone.MembraneSynth | null = null;
  private uiChimeSynth: Tone.PolySynth | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private lastVoiceTime: Record<string, number> = {};
  private lastSong: BandSong | null = null;

  private recordError(scope: string, err: unknown): void {
    const msg = err instanceof Error ? err.message : String(err);
    this.lastError = `[${scope}] ${msg}`;
    console.warn(`[BandAudioEngine] ${scope}:`, err);
  }

  private isRawContextClosed(): boolean {
    if (this.nativeContext) {
      return this.nativeContext.state === 'closed';
    }
    if (
      (this.hasBoundContext || this.initialized) &&
      typeof Tone.getContext === 'function'
    ) {
      try {
        const raw = Tone.getContext()?.rawContext as
          | { state?: string }
          | undefined;
        return raw?.state === 'closed';
      } catch {
        return false;
      }
    }
    return false;
  }

  private clearAudioGraphRefs(): void {
    for (const node of this.disposables) {
      try {
        node.dispose();
      } catch {
        /* ignore cleanup errors */
      }
    }
    this.disposables = [];
    this.channels = {};
    this.melodicSynths = {};
    this.percussion = null;
    this.countInWoodblock = null;
    this.uiChimeSynth = null;
    this.masterVolume = null;
    this.limiterNode = null;
    this.recorder = null;
    this.isRecording = false;
    this.lastVoiceTime = {};
    this.initialized = false;
  }

  private resetForClosedContext(): void {
    this.dispose();
    this.nativeContext = null;
    this.hasBoundContext = false;
    this.gestureContextBound = false;
  }

  private ensureInitialized(): void {
    if (this.isRawContextClosed()) {
      this.resetForClosedContext();
      return;
    }
    if (this.initialized) return;

    try {
    const limiter = new Tone.Limiter(-1).toDestination();
    const master = new Tone.Volume(volumePercentToDb(85)).connect(limiter);
    this.masterVolume = master;
    this.limiterNode = limiter;
    this.disposables.push(limiter, master);

    const countInFilter = new Tone.Filter(1850, 'bandpass', -12);
    countInFilter.Q.value = 3.2;
    countInFilter.connect(master);
    const countInWoodblock = new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 2.0,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.025 },
    }).connect(countInFilter);
    this.countInWoodblock = countInWoodblock;
    this.disposables.push(countInFilter, countInWoodblock);

    const uiChimeTrim = new Tone.Volume(-5).connect(master);
    const uiChimeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 0.24, sustain: 0.0, release: 0.18 },
    }).connect(uiChimeTrim);
    uiChimeSynth.maxPolyphony = 4;
    this.uiChimeSynth = uiChimeSynth;
    this.disposables.push(uiChimeTrim, uiChimeSynth);

    for (const id of ALL_INSTRUMENT_IDS) {
      const channel = new Tone.Volume(0).connect(master);
      this.channels[id] = channel;
      this.disposables.push(channel);
    }

    // 1. Woodblock & Claves (hollow wooden "tok-tok" with snappy hardwood crack)
    const woodblockChan = this.channels.woodblock!;
    const woodblockTrim = new Tone.Volume(-2).connect(woodblockChan);
    const woodblockHigh = new Tone.MembraneSynth({
      pitchDecay: 0.014,
      octaves: 2.4,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.065, sustain: 0, release: 0.03 },
    }).connect(woodblockTrim);

    const woodblockLow = new Tone.MembraneSynth({
      pitchDecay: 0.016,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.085, sustain: 0, release: 0.035 },
    }).connect(woodblockTrim);

    const clavesFilter = new Tone.Filter(1200, 'highpass', -12);
    clavesFilter.Q.value = 0.7;
    clavesFilter.connect(woodblockTrim);
    const woodblockClaves = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.04 },
    }).connect(clavesFilter);

    // 2. Triangle, Tambourine & Hand Clap (lifted trim & opened speaker filters)
    const triChan = this.channels.triangle_tambourine!;
    const triTrim = new Tone.Volume(0).connect(triChan);
    const triangle = new Tone.FMSynth({
      harmonicity: 3.01,
      modulationIndex: 2.2,
      oscillator: { type: 'sine' },
      modulation: { type: 'sine' },
      envelope: { attack: 0.001, decay: 1.2, sustain: 0.0, release: 0.8 },
      modulationEnvelope: {
        attack: 0.001,
        decay: 0.35,
        sustain: 0.0,
        release: 0.3,
      },
    }).connect(triTrim);

    const tambTrim = new Tone.Volume(-3).connect(triChan);
    const tambFilter = new Tone.Filter(2400, 'highpass', -12);
    tambFilter.Q.value = 1.2;
    tambFilter.connect(tambTrim);
    const tambourine = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.04 },
    }).connect(tambFilter);

    const clapTrim = new Tone.Volume(0).connect(triChan);
    const clapFilter = new Tone.Filter(1100, 'bandpass', -12);
    clapFilter.Q.value = 0.9;
    clapFilter.connect(clapTrim);
    const handClap = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.18, sustain: 0.0, release: 0.08 },
    }).connect(clapFilter);

    // 3. Chinese Drum, Snare & Gong
    const drumChan = this.channels.chinese_drum!;
    const lionDrumTrim = new Tone.Volume(-4).connect(drumChan);
    const lionDrum = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 3.0,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.38, sustain: 0.0, release: 0.2 },
    }).connect(lionDrumTrim);

    const snareTrim = new Tone.Volume(-4).connect(drumChan);
    const snareFilter = new Tone.Filter(2200, 'bandpass', -12);
    snareFilter.Q.value = 1.1;
    snareFilter.connect(snareTrim);
    const snareNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.04 },
    }).connect(snareFilter);

    const snareBodyTrim = new Tone.Volume(-4).connect(drumChan);
    const snareBody = new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.03 },
    }).connect(snareBodyTrim);

    const gongTrim = new Tone.Volume(-4).connect(drumChan);
    const gongCymbal = new Tone.FMSynth({
      harmonicity: 1.58,
      modulationIndex: 4.8,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: { attack: 0.008, decay: 1.1, sustain: 0.0, release: 0.9 },
      modulationEnvelope: {
        attack: 0.004,
        decay: 0.6,
        sustain: 0.1,
        release: 0.5,
      },
    }).connect(gongTrim);

    this.percussion = {
      woodblockHigh,
      woodblockLow,
      woodblockClaves,
      triangle,
      tambourine,
      handClap,
      lionDrum,
      snareNoise,
      snareBody,
      gongCymbal,
    };

    this.disposables.push(
      woodblockTrim,
      woodblockHigh,
      woodblockLow,
      clavesFilter,
      woodblockClaves,
      triTrim,
      triangle,
      tambTrim,
      tambFilter,
      tambourine,
      clapTrim,
      clapFilter,
      handClap,
      lionDrumTrim,
      lionDrum,
      snareTrim,
      snareFilter,
      snareNoise,
      snareBodyTrim,
      snareBody,
      gongTrim,
      gongCymbal
    );

    // 4. Xylophone (crisp wooden/metal mallet FM synth, 1 octave up: C5-E6)
    const xylophoneTrim = new Tone.Volume(-1.5).connect(
      this.channels.xylophone!
    );
    const xylophone = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.5,
      modulationIndex: 2.8,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.28, sustain: 0.02, release: 0.22 },
      modulationEnvelope: {
        attack: 0.001,
        decay: 0.08,
        sustain: 0,
        release: 0.08,
      },
    }).connect(xylophoneTrim);
    xylophone.maxPolyphony = 6;

    // 5. Soprano Recorder (pure sweet classroom woodwind, 1 octave up)
    const recorderTrim = new Tone.Volume(-3).connect(this.channels.recorder!);
    const recorderFilter = new Tone.Filter(3800, 'lowpass', -12).connect(
      recorderTrim
    );
    const recorder = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.025, decay: 0.12, sustain: 0.7, release: 0.18 },
    }).connect(recorderFilter);
    recorder.maxPolyphony = 4;

    // 6. Melodica & Piano (reedy accordion/keyboard pulse harmonics)
    const pianoTrim = new Tone.Volume(-4.5).connect(
      this.channels.piano_melodica!
    );
    const pianoFilter = new Tone.Filter(2800, 'lowpass', -12).connect(
      pianoTrim
    );
    const pianoMelodica = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'pulse', width: 0.35 },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.55, release: 0.25 },
    }).connect(pianoFilter);
    pianoMelodica.maxPolyphony = 6;

    // 7. Guitar & Bass (punchy plucked attack with warm acoustic body, 1 octave down)
    const bassTrim = new Tone.Volume(6).connect(this.channels.guitar_bass!);
    const bassFilter = new Tone.Filter(2200, 'lowpass', -12).connect(bassTrim);
    const guitarBass = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 2.4,
      oscillator: { type: 'triangle' },
      modulation: { type: 'sawtooth' },
      envelope: { attack: 0.004, decay: 0.45, sustain: 0.5, release: 0.3 },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.14,
        sustain: 0.06,
        release: 0.12,
      },
    }).connect(bassFilter);
    guitarBass.maxPolyphony = 4;

    // 8. Guzheng (crystalline plucked silk/nylon zither with long singing decay)
    const guzhengTrim = new Tone.Volume(-2).connect(this.channels.guzheng!);
    const guzheng = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2.98,
      modulationIndex: 5.0,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.45, sustain: 0.06, release: 0.35 },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.22,
        sustain: 0.04,
        release: 0.24,
      },
    }).connect(guzhengTrim);
    guzheng.maxPolyphony = 4;

    // 9. Erhu (expressive bowed two-string fiddle with resonant wooden soundbox)
    const erhuTrim = new Tone.Volume(0).connect(this.channels.erhu!);
    const erhuFilter = new Tone.Filter(1200, 'bandpass', -12);
    erhuFilter.Q.value = 2.2;
    erhuFilter.connect(erhuTrim);
    const erhu = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.05, decay: 0.14, sustain: 0.72, release: 0.24 },
    }).connect(erhuFilter);
    erhu.maxPolyphony = 4;

    // 10. Dizi (authentic "di mo" bamboo membrane buzz, 1 octave up)
    const diziTrim = new Tone.Volume(-3).connect(this.channels.dizi!);
    const dizi = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2.0,
      modulationIndex: 1.4,
      oscillator: { type: 'sine' },
      modulation: { type: 'sawtooth' },
      envelope: { attack: 0.015, decay: 0.1, sustain: 0.65, release: 0.2 },
      modulationEnvelope: {
        attack: 0.015,
        decay: 0.12,
        sustain: 0.7,
        release: 0.18,
      },
    }).connect(diziTrim);
    dizi.maxPolyphony = 4;

    this.melodicSynths = {
      xylophone,
      recorder,
      piano_melodica: pianoMelodica,
      guitar_bass: guitarBass,
      guzheng,
      erhu,
      dizi,
    };

    this.disposables.push(
      xylophoneTrim,
      xylophone,
      recorderTrim,
      recorderFilter,
      recorder,
      pianoTrim,
      pianoFilter,
      pianoMelodica,
      bassTrim,
      bassFilter,
      guitarBass,
      guzhengTrim,
      guzheng,
      erhuTrim,
      erhuFilter,
      erhu,
      diziTrim,
      dizi
    );

    this.initialized = true;
    } catch (err) {
      this.clearAudioGraphRefs();
      this.recordError('ensureInitialized', err);
    }
  }

  public isAudioRunning(): boolean {
    if (!this.hasBoundContext && !this.initialized) return false;
    try {
      if (typeof Tone.getContext !== 'function') return this.initialized;
      const raw = (this.nativeContext ?? Tone.getContext()?.rawContext) as
        | { state?: string }
        | undefined;
      return raw?.state === 'running' && this.initialized;
    } catch {
      return false;
    }
  }

  public async ensureAudioReady(): Promise<boolean> {
    await this.unlockAudio();
    return this.isAudioRunning();
  }

  public async unlockAudio(source?: string): Promise<void> {
    if (this.unlockPromise) {
      return this.unlockPromise;
    }
    const run = (async () => {
      try {
        if (typeof navigator !== 'undefined') {
          const nav = navigator as Navigator & {
            audioSession?: { type?: string };
          };
          if (nav.audioSession) {
            try {
              nav.audioSession.type = 'playback';
            } catch (err) {
              this.recordError('audioSession', err);
            }
          }
        }

        if (this.isRawContextClosed()) {
          this.resetForClosedContext();
        }

        if (typeof window !== 'undefined') {
          if (!this.nativeContext) {
            try {
              const win = window as Window & {
                webkitAudioContext?: typeof AudioContext;
              };
              const NativeAudioCtx =
                window.AudioContext || win.webkitAudioContext;
              if (NativeAudioCtx && typeof Tone.setContext === 'function') {
                let nativeCtx: AudioContext;
                try {
                  nativeCtx = new NativeAudioCtx({ latencyHint: 'playback' });
                } catch {
                  nativeCtx = new NativeAudioCtx();
                }
                const bind = (disposeOld: boolean) => {
                  if (typeof Tone.Context === 'function') {
                    Tone.setContext(
                      new Tone.Context({ context: nativeCtx }),
                      disposeOld
                    );
                  } else {
                    Tone.setContext(nativeCtx, disposeOld);
                  }
                };
                try {
                  bind(true);
                } catch {
                  bind(false);
                }
                this.nativeContext = nativeCtx;
                this.contextCreatedBy = source ?? 'unknown';
                this.hasBoundContext = true;
              }
            } catch (err) {
              this.recordError('bindGestureContext', err);
            }

            try {
              if (
                this.hasBoundContext &&
                typeof Tone.getDestination === 'function'
              ) {
                const dest = Tone.getDestination();
                dest.mute = false;
                if (
                  !Number.isFinite(dest.volume.value) ||
                  dest.volume.value < -30
                ) {
                  dest.volume.value = 0;
                }
              }
            } catch (err) {
              this.recordError('resetDestination', err);
            }
          }
        } else {
          this.hasBoundContext = true;
        }

        // Call Tone.start() synchronously to preserve the user-gesture call stack.
        const startPromise = Tone.start();

        let resumePromise: Promise<void> | undefined;
        try {
          const raw = (this.nativeContext ??
            (typeof Tone.getContext === 'function'
              ? Tone.getContext()?.rawContext
              : undefined)) as
            | { state?: string; resume?: () => Promise<void> }
            | undefined;
          if (
            raw &&
            raw.state !== 'running' &&
            typeof raw.resume === 'function'
          ) {
            resumePromise = raw.resume().catch((err) => {
              this.recordError('raw.resume', err);
            });
          }
        } catch (err) {
          this.recordError('rawContext', err);
        }

        await startPromise;
        if (resumePromise) await resumePromise;

        try {
          const raw = (this.nativeContext ??
            (typeof Tone.getContext === 'function'
              ? Tone.getContext()?.rawContext
              : undefined)) as { state?: string } | undefined;
          this.gestureContextBound = raw?.state === 'running';
        } catch {
          this.gestureContextBound = false;
        }
      } catch (err) {
        this.recordError('Tone.start', err);
      }

      this.ensureInitialized();
      if (this.initialized && this.lastSong) {
        this.applyMixer(this.lastSong);
      }
    })();

    this.unlockPromise = run;
    try {
      await run;
    } finally {
      if (this.unlockPromise === run) {
        this.unlockPromise = null;
      }
    }
  }

  public getDiagnostics(): AudioDiagnostics {
    const ua =
      typeof navigator !== 'undefined' && navigator.userAgent
        ? navigator.userAgent.slice(0, 120)
        : 'node';
    if (!this.hasBoundContext && !this.initialized) {
      return {
        initialized: false,
        isPlaying: this.isPlaying,
        gestureBound: false,
        contextCreatedBy: this.contextCreatedBy,
        rawState: 'unbound',
        sampleRate: null,
        currentTime: null,
        toneNow: null,
        destMuted: null,
        destVolDb: null,
        destMatchesCtx: null,
        masterVolumeDb: null,
        masterMuted: null,
        melodicSynthCount: 0,
        hasPercussion: false,
        lastError: this.lastError,
        userAgent: ua,
      };
    }

    let rawState = 'none';
    let sampleRate: number | null = null;
    let currentTime: number | null = null;
    let toneNow: number | null = null;
    let destMuted: boolean | null = null;
    let destVolDb: number | null = null;
    let destMatchesCtx: boolean | null = null;
    let currentRaw: unknown = undefined;
    try {
      if (typeof Tone.getContext === 'function') {
        const raw = Tone.getContext()?.rawContext as
          | { state?: string; sampleRate?: number; currentTime?: number }
          | undefined;
        currentRaw = raw;
        if (raw) {
          rawState = raw.state ?? 'unknown';
          sampleRate = typeof raw.sampleRate === 'number' ? raw.sampleRate : null;
          currentTime =
            typeof raw.currentTime === 'number'
              ? Number(raw.currentTime.toFixed(2))
              : null;
        }
      }
    } catch {
      rawState = 'error';
    }
    try {
      if (typeof Tone.getDestination === 'function') {
        const dest = Tone.getDestination();
        destMuted = dest.mute;
        destVolDb = Number.isFinite(dest.volume.value)
          ? Number(dest.volume.value.toFixed(1))
          : dest.volume.value;
        destMatchesCtx =
          currentRaw !== undefined && dest.context?.rawContext === currentRaw;
      }
    } catch {
      destMuted = null;
      destVolDb = null;
      destMatchesCtx = null;
    }
    try {
      if (typeof Tone.now === 'function') {
        const n = Tone.now();
        toneNow = Number.isFinite(n) ? Number(n.toFixed(2)) : null;
      }
    } catch {
      toneNow = null;
    }
    return {
      initialized: this.initialized,
      isPlaying: this.isPlaying,
      gestureBound: this.gestureContextBound,
      contextCreatedBy: this.contextCreatedBy,
      rawState,
      sampleRate,
      currentTime,
      toneNow,
      destMuted,
      destVolDb,
      destMatchesCtx,
      masterVolumeDb: this.masterVolume
        ? Number(this.masterVolume.volume.value.toFixed(1))
        : null,
      masterMuted: this.masterVolume ? this.masterVolume.mute : null,
      melodicSynthCount: Object.keys(this.melodicSynths).length,
      hasPercussion: this.percussion !== null,
      lastError: this.lastError,
      userAgent: ua,
    };
  }

  public async testRawWebAudioBeep(): Promise<string> {
    if (typeof window === 'undefined') return 'ERR: no window';
    try {
      const win = window as Window & {
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = window.AudioContext || win.webkitAudioContext;
      if (!AudioCtx) return 'ERR: AudioContext unavailable';
      const ctx = new AudioCtx();
      if (ctx.state !== 'running') {
        await ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t0 = ctx.currentTime;
      osc.start(t0);
      osc.stop(t0 + 0.3);
      window.setTimeout(() => {
        try {
          osc.disconnect();
          gain.disconnect();
          void ctx.close();
        } catch {
          /* ignore cleanup errors */
        }
      }, 600);
      return `OK (${ctx.state}, ${ctx.sampleRate}Hz)`;
    } catch (err) {
      this.recordError('testRawWebAudioBeep', err);
      const msg = err instanceof Error ? err.message : String(err);
      return `ERR: ${msg}`;
    }
  }

  public async testToneRawContextBeep(): Promise<string> {
    if (typeof window === 'undefined') return 'ERR: no window';
    try {
      await this.unlockAudio();
      const raw = Tone.getContext().rawContext as AudioContext;
      if (!raw || typeof raw.createOscillator !== 'function') {
        return 'ERR: Tone rawContext unavailable';
      }
      if (raw.state !== 'running') {
        await raw.resume();
      }
      const osc = raw.createOscillator();
      const gain = raw.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(raw.destination);
      const t0 = raw.currentTime;
      osc.start(t0);
      osc.stop(t0 + 0.3);
      window.setTimeout(() => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          /* ignore cleanup errors */
        }
      }, 600);
      return `OK (${raw.state}, ${raw.sampleRate}Hz)`;
    } catch (err) {
      this.recordError('testToneRawContextBeep', err);
      const msg = err instanceof Error ? err.message : String(err);
      return `ERR: ${msg}`;
    }
  }

  private async playRawBeepWithTempDisconnect(
    label: string,
    disconnectFn: () => boolean,
    reconnectFn: () => void
  ): Promise<string> {
    if (typeof window === 'undefined') return 'ERR: no window';
    try {
      await this.unlockAudio('diag-bisect');
      const raw = Tone.getContext().rawContext as AudioContext;
      if (!raw || typeof raw.createOscillator !== 'function') {
        return 'ERR: Tone rawContext unavailable';
      }
      if (raw.state !== 'running') {
        await raw.resume();
      }
      let dc = false;
      try {
        dc = disconnectFn();
      } catch {
        dc = false;
      }
      const osc = raw.createOscillator();
      const gain = raw.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(raw.destination);
      osc.start();
      osc.stop(raw.currentTime + 0.3);
      setTimeout(() => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          /* ignore */
        }
        try {
          if (raw.state !== 'closed') reconnectFn();
        } catch {
          /* ignore */
        }
      }, 600);
      return `OK (${label}, dc=${dc}, ${raw.state})`;
    } catch (err) {
      this.recordError('playRawBeepWithTempDisconnect', err);
      const msg = err instanceof Error ? err.message : String(err);
      return `ERR: ${msg}`;
    }
  }

  public async testRawWithoutMaster(): Promise<string> {
    return this.playRawBeepWithTempDisconnect(
      'no-master',
      () => {
        if (!this.masterVolume || !this.limiterNode) return false;
        this.masterVolume.disconnect(this.limiterNode);
        return true;
      },
      () => {
        if (this.masterVolume && this.limiterNode) {
          this.masterVolume.connect(this.limiterNode);
        }
      }
    );
  }

  public async testRawWithoutLimiter(): Promise<string> {
    return this.playRawBeepWithTempDisconnect(
      'no-limiter',
      () => {
        if (!this.limiterNode) return false;
        this.limiterNode.disconnect(Tone.getDestination());
        return true;
      },
      () => {
        if (this.limiterNode) this.limiterNode.connect(Tone.getDestination());
      }
    );
  }

  public async testIsolatedRawBeep(): Promise<string> {
    if (typeof window === 'undefined') return 'ERR: no window';
    try {
      await this.unlockAudio('diag-iso');
      const raw = Tone.getContext().rawContext as AudioContext;
      if (!raw || typeof raw.createOscillator !== 'function') {
        return 'ERR: Tone rawContext unavailable';
      }
      if (raw.state !== 'running') {
        await raw.resume();
      }

      const destOut =
        typeof Tone.getDestination === 'function'
          ? Tone.getDestination().output
          : null;

      let hasNaN = false;
      let hasInf = false;
      let maxAbs = 0;
      let probeErr: string | null = null;
      if (destOut && typeof raw.createAnalyser === 'function') {
        let analyser: AnalyserNode | null = null;
        try {
          analyser = raw.createAnalyser();
          analyser.fftSize = 2048;
          destOut.connect(analyser);
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 60);
          });
          const buf = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(buf);
          for (let i = 0; i < buf.length; i++) {
            const v = buf[i];
            if (Number.isNaN(v)) {
              hasNaN = true;
            } else if (!Number.isFinite(v)) {
              hasInf = true;
            } else {
              const a = Math.abs(v);
              if (a > maxAbs) maxAbs = a;
            }
          }
        } catch (err) {
          probeErr = err instanceof Error ? err.message : String(err);
        } finally {
          if (analyser) {
            try {
              destOut.disconnect(analyser);
            } catch {
              /* ignore disconnect errors */
            }
            try {
              analyser.disconnect();
            } catch {
              /* ignore disconnect errors */
            }
          }
        }
      }

      let disconnected = false;
      if (destOut) {
        try {
          destOut.disconnect(raw.destination);
          disconnected = true;
        } catch {
          disconnected = false;
        }
      }

      const osc = raw.createOscillator();
      const gain = raw.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(raw.destination);
      const t0 = raw.currentTime;
      osc.start(t0);
      osc.stop(t0 + 0.3);
      window.setTimeout(() => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          /* ignore cleanup errors */
        }
        if (disconnected && destOut && raw.state !== 'closed') {
          try {
            destOut.connect(raw.destination);
          } catch {
            /* ignore reconnect errors */
          }
        }
      }, 600);

      const errSuffix = probeErr ? `, probeErr=${probeErr}` : '';
      return `OK (by=${this.contextCreatedBy}, nan=${hasNaN}, inf=${hasInf}, max=${maxAbs.toFixed(4)}, dc=${disconnected}${errSuffix})`;
    } catch (err) {
      this.recordError('testIsolatedRawBeep', err);
      const msg = err instanceof Error ? err.message : String(err);
      return `ERR: ${msg}`;
    }
  }

  public async testToneDirectBeep(): Promise<string> {
    try {
      await this.unlockAudio();
      if (typeof Tone.getDestination === 'function') {
        const dest = Tone.getDestination();
        dest.mute = false;
        if (!Number.isFinite(dest.volume.value) || dest.volume.value < -30) {
          dest.volume.value = 0;
        }
      }
      const tempSynth = new Tone.Synth().toDestination();
      tempSynth.triggerAttackRelease('C5', '4n');
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          try {
            tempSynth.dispose();
          } catch {
            /* ignore cleanup errors */
          }
        }, 800);
      } else {
        tempSynth.dispose();
      }
      const state =
        typeof Tone.getContext === 'function'
          ? ((Tone.getContext()?.rawContext as { state?: string } | undefined)
              ?.state ?? 'unknown')
          : 'mock';
      return `OK (state=${state})`;
    } catch (err) {
      this.recordError('testToneDirectBeep', err);
      const msg = err instanceof Error ? err.message : String(err);
      return `ERR: ${msg}`;
    }
  }

  private safeVoiceTime(voiceKey: string, requestedTime?: number): number {
    const base =
      requestedTime !== undefined ? requestedTime : Tone.now() + 0.015;
    const prev = this.lastVoiceTime[voiceKey] ?? -1;
    const safe = Math.max(base, prev + 0.006);
    this.lastVoiceTime[voiceKey] = safe;
    return safe;
  }

  private applyMixer(song: BandSong): void {
    this.lastSong = song;
    if (!this.initialized || !this.masterVolume) return;

    const masterMuted = song.masterVolume <= 0;
    this.masterVolume.mute = masterMuted;
    if (!masterMuted) {
      this.masterVolume.volume.value = volumePercentToDb(song.masterVolume);
    }

    const anySolo = ALL_INSTRUMENT_IDS.some(
      (id) => song.tracks[id].enabled && song.tracks[id].solo
    );

    for (const id of ALL_INSTRUMENT_IDS) {
      const channel = this.channels[id];
      const track = song.tracks[id];
      if (!channel || !track) continue;

      const shouldMute =
        !track.enabled ||
        track.muted ||
        track.volume <= 0 ||
        (anySolo && !track.solo);

      channel.mute = shouldMute;
      if (!shouldMute) {
        channel.volume.value = volumePercentToDb(track.volume);
      }
    }
  }

  public updateLiveSong(song: BandSong): void {
    this.lastSong = song;
    if (this.isPlaying && (this.hasBoundContext || this.initialized)) {
      const transport = Tone.getTransport();
      if (Math.abs(transport.bpm.value - song.bpm) > 0.01) {
        transport.bpm.value = song.bpm;
      }
    }
    this.applyMixer(song);
  }

  private getOctaveShift(instrumentId: MelodicInstrumentId): number {
    if (
      instrumentId === 'xylophone' ||
      instrumentId === 'recorder' ||
      instrumentId === 'dizi'
    ) {
      return 1;
    }
    if (instrumentId === 'guitar_bass') return -1;
    return 0;
  }

  private getNoteDuration(instrumentId: MelodicInstrumentId): string {
    switch (instrumentId) {
      case 'xylophone':
      case 'guitar_bass':
        return '8n';
      case 'guzheng':
        return '4n';
      case 'erhu':
      case 'recorder':
      case 'dizi':
      case 'piano_melodica':
        return '8n';
    }
  }

  private triggerPercussionRow(
    instrumentId: 'woodblock' | 'triangle_tambourine' | 'chinese_drum',
    rowIndex: number,
    requestedTime?: number
  ): void {
    if (!this.percussion) return;
    const p = this.percussion;

    if (instrumentId === 'woodblock') {
      if (rowIndex === 0) {
        const t = this.safeVoiceTime('wb_high', requestedTime);
        p.woodblockHigh.triggerAttackRelease('G5', '16n', t, 0.85);
      } else if (rowIndex === 1) {
        const t = this.safeVoiceTime('wb_low', requestedTime);
        p.woodblockLow.triggerAttackRelease('D5', '16n', t, 0.85);
      } else {
        const t = this.safeVoiceTime('wb_clave', requestedTime);
        p.woodblockClaves.triggerAttackRelease('E6', '16n', t, 0.95);
      }
      return;
    }

    if (instrumentId === 'triangle_tambourine') {
      if (rowIndex === 0) {
        const t = this.safeVoiceTime('tri_ping', requestedTime);
        p.triangle.triggerAttackRelease('G6', '2n', t, 0.95);
      } else if (rowIndex === 1) {
        const t = this.safeVoiceTime('tri_tamb', requestedTime);
        p.tambourine.triggerAttackRelease('16n', t, 0.85);
      } else {
        const t = this.safeVoiceTime('tri_clap', requestedTime);
        p.handClap.triggerAttackRelease('8n', t, 0.95);
      }
      return;
    }

    // chinese_drum
    if (rowIndex === 0) {
      const t = this.safeVoiceTime('cd_lion', requestedTime);
      p.lionDrum.triggerAttackRelease('C3', '8n', t, 0.9);
    } else if (rowIndex === 1) {
      const tNoise = this.safeVoiceTime('cd_snare_n', requestedTime);
      const tBody = this.safeVoiceTime('cd_snare_b', requestedTime);
      p.snareNoise.triggerAttackRelease('16n', tNoise, 0.78);
      p.snareBody.triggerAttackRelease('E3', '16n', tBody, 0.7);
    } else {
      const t = this.safeVoiceTime('cd_gong', requestedTime);
      p.gongCymbal.triggerAttackRelease('D4', '2n', t, 0.88);
    }
  }

  public triggerInstrumentStep(
    instrumentId: InstrumentId,
    rows: number[],
    scale: ScaleId,
    time?: number
  ): void {
    if (rows.length === 0) return;

    try {
      if (
        instrumentId === 'woodblock' ||
        instrumentId === 'triangle_tambourine' ||
        instrumentId === 'chinese_drum'
      ) {
        for (const row of rows) {
          if (row >= 0 && row <= 2) {
            this.triggerPercussionRow(instrumentId, row, time);
          }
        }
        return;
      }

      const synth = this.melodicSynths[instrumentId];
      if (!synth) return;

      const scaleNotes = getScaleNotes(scale);
      const octaveShift = this.getOctaveShift(instrumentId);
      const notes = rows
        .filter((r) => r >= 0 && r < scaleNotes.length)
        .map((r) => transposeNoteOctave(scaleNotes[r], octaveShift));

      if (notes.length === 0) return;

      const t =
        time !== undefined
          ? time
          : this.safeVoiceTime(`poly_${instrumentId}`, undefined);

      synth.triggerAttackRelease(notes, this.getNoteDuration(instrumentId), t, 0.85);
    } catch (err) {
      this.recordError('triggerInstrumentStep', err);
    }
  }

  private triggerCountInClick(time: number, isAccent: boolean): void {
    if (!this.countInWoodblock) return;
    const t = this.safeVoiceTime('count_in', time);
    this.countInWoodblock.triggerAttackRelease(
      isAccent ? 'C6' : 'G5',
      '32n',
      t,
      isAccent ? 0.95 : 0.8
    );
  }

  public async previewNote(
    instrumentId: InstrumentId,
    rowIndex: number,
    scale: ScaleId
  ): Promise<void> {
    await this.unlockAudio();

    if (this.lastSong && this.masterVolume) {
      const masterMuted = this.lastSong.masterVolume <= 0;
      this.masterVolume.mute = masterMuted;
      if (!masterMuted) {
        this.masterVolume.volume.value = volumePercentToDb(
          this.lastSong.masterVolume
        );
      }
    }

    const channel = this.channels[instrumentId];
    if (channel) {
      const trackVol = this.lastSong?.tracks[instrumentId]?.volume ?? 80;
      channel.mute = false;
      channel.volume.value = volumePercentToDb(Math.max(trackVol, 60));
    }

    this.triggerInstrumentStep(instrumentId, [rowIndex], scale);
  }

  public isTransportPlaying(): boolean {
    return this.isPlaying;
  }

  public hotSwapSong(song: BandSong): void {
    this.skipCountIn = true;
    this.stepCounter = 0;
    this.lastVoiceTime = {};
    this.lastSong = song;

    for (const synth of Object.values(this.melodicSynths)) {
      try {
        synth?.releaseAll();
      } catch {
        /* ignore release errors */
      }
    }

    if (this.hasBoundContext) {
      const transport = Tone.getTransport();
      if (Math.abs(transport.bpm.value - song.bpm) > 0.01) {
        transport.bpm.value = song.bpm;
      }
    }

    this.applyMixer(song);
  }

  public async start(
    songRef: SongRef,
    onStep: (stepIndex: number, activeInstruments: InstrumentId[]) => void,
    options?: {
      countIn?: boolean;
      onCountIn?: (beat: number | null, totalBeats: number) => void;
    }
  ): Promise<void> {
    const startSession = ++this.playbackSessionId;
    await this.unlockAudio();
    if (startSession !== this.playbackSessionId) return;

    const transport = Tone.getTransport();
    if (
      this.isPlaying ||
      this.repeatEventId !== null ||
      (this.hasBoundContext && transport.state === 'started')
    ) {
      this.stop();
    }

    const activeSession = ++this.playbackSessionId;
    this.stepCounter = 0;
    this.lastVoiceTime = {};
    this.skipCountIn = false;

    const elapsedSinceStop = Date.now() - this.lastTransportStopMs;
    if (this.lastTransportStopMs > 0 && elapsedSinceStop < 160) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 160 - elapsedSinceStop);
      });
      if (activeSession !== this.playbackSessionId) return;
    }

    const initialSong = songRef.current;

    this.isPlaying = true;
    this.stepCounter = 0;
    this.lastVoiceTime = {};
    transport.position = 0;
    transport.bpm.value = initialSong.bpm;
    this.applyMixer(initialSong);

    const countInCfg = options?.countIn
      ? getCountInConfig(initialSong.timeSignature)
      : null;
    const countInTotalTicks = countInCfg
      ? countInCfg.beats * countInCfg.stepsPerBeat
      : 0;
    let countInTick = 0;
    let countInCleared = !countInCfg;

    this.repeatEventId = transport.scheduleRepeat((time) => {
      if (!this.isPlaying) return;

      const song = songRef.current;
      if (Math.abs(transport.bpm.value - song.bpm) > 0.01) {
        transport.bpm.value = song.bpm;
      }

      if (countInCfg && !this.skipCountIn && countInTick < countInTotalTicks) {
        if (countInTick % countInCfg.stepsPerBeat === 0) {
          const beatNum = Math.floor(countInTick / countInCfg.stepsPerBeat) + 1;
          this.triggerCountInClick(time, beatNum === 1);
          Tone.getDraw().schedule(() => {
            if (this.isPlaying) {
              options?.onCountIn?.(beatNum, countInCfg.beats);
            }
          }, time);
        }
        countInTick += 1;
        return;
      }

      this.applyMixer(song);

      const totalSteps = getEffectiveTotalSteps(song);
      const step = this.stepCounter % totalSteps;
      this.stepCounter = (step + 1) % totalSteps;

      const anySolo = ALL_INSTRUMENT_IDS.some(
        (id) => song.tracks[id].enabled && song.tracks[id].solo
      );

      const activeInstruments: InstrumentId[] = [];

      for (const id of ALL_INSTRUMENT_IDS) {
        const track = song.tracks[id];
        if (!track.enabled || track.muted || track.volume <= 0) continue;
        if (anySolo && !track.solo) continue;

        const rows = track.pattern[step];
        if (!rows || rows.length === 0) continue;

        this.triggerInstrumentStep(id, rows, song.scale, time);
        activeInstruments.push(id);
      }

      Tone.getDraw().schedule(() => {
        if (!this.isPlaying) return;
        if (!countInCleared && countInCfg) {
          countInCleared = true;
          options?.onCountIn?.(null, countInCfg.beats);
        }
        onStep(step, activeInstruments);
      }, time);
    }, '8n');

    transport.start('+0.05');
  }

  public stop(): void {
    this.playbackSessionId += 1;
    this.isPlaying = false;
    this.stepCounter = 0;
    this.lastVoiceTime = {};
    this.skipCountIn = false;

    if (!this.hasBoundContext && !this.initialized) return;

    if (this.hasBoundContext) {
      const transport = Tone.getTransport();
      if (this.repeatEventId !== null) {
        transport.clear(this.repeatEventId);
        this.repeatEventId = null;
      }
      transport.cancel(0);
      transport.stop();
      this.lastTransportStopMs = Date.now();
      transport.position = 0;
      Tone.getDraw().cancel(0);
    } else {
      this.repeatEventId = null;
    }

    for (const synth of Object.values(this.melodicSynths)) {
      synth?.releaseAll();
    }

    // Re-open channel mutes when stopped so stage/sheet previews stay audible
    for (const id of ALL_INSTRUMENT_IDS) {
      const channel = this.channels[id];
      if (channel) {
        const trackVol = this.lastSong?.tracks[id]?.volume ?? 80;
        channel.mute = false;
        channel.volume.value = volumePercentToDb(Math.max(trackVol, 60));
      }
    }
  }

  public async startRecording(): Promise<boolean> {
    await this.unlockAudio();
    this.ensureInitialized();
    if (!this.masterVolume || this.isRecording) return this.isRecording;
    try {
      if (!this.recorder) {
        const masterRecorder = new Tone.Recorder();
        this.masterVolume.connect(masterRecorder);
        this.recorder = masterRecorder;
        this.disposables.push(masterRecorder);
      }
      await this.recorder.start();
      this.isRecording = true;
      return true;
    } catch (err) {
      console.warn('[BandAudioEngine] Recording unavailable or failed to start:', err);
      this.isRecording = false;
      return false;
    }
  }

  public async stopRecording(): Promise<Blob | null> {
    if (!this.recorder || !this.isRecording) return null;
    this.isRecording = false;
    let rawBlob: Blob;
    try {
      rawBlob = await this.recorder.stop();
    } catch {
      return null;
    }
    try {
      const raw = Tone.getContext().rawContext as BaseAudioContext;
      const decoded = await raw.decodeAudioData(await rawBlob.arrayBuffer());
      return encodeAudioBufferToWav(decoded);
    } catch {
      return rawBlob;
    }
  }

  public isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  public async playUiChime(kind: 'step' | 'complete'): Promise<void> {
    await this.unlockAudio();
    if (!this.uiChimeSynth) return;
    const t = this.safeVoiceTime('ui_chime');
    if (kind === 'step') {
      this.uiChimeSynth.triggerAttackRelease('C6', '16n', t, 0.55);
      this.uiChimeSynth.triggerAttackRelease('G6', '16n', t + 0.08, 0.6);
    } else {
      this.uiChimeSynth.triggerAttackRelease('C6', '16n', t, 0.55);
      this.uiChimeSynth.triggerAttackRelease('E6', '16n', t + 0.08, 0.55);
      this.uiChimeSynth.triggerAttackRelease('G6', '16n', t + 0.16, 0.6);
      this.uiChimeSynth.triggerAttackRelease('C7', '8n', t + 0.24, 0.65);
    }
  }

  public dispose(): void {
    this.stop();
    this.clearAudioGraphRefs();
  }
}

export const bandAudio = new BandAudioEngine();

export async function unlockAudio(): Promise<void> {
  await bandAudio.unlockAudio();
}
