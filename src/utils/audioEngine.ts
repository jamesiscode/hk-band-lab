import * as Tone from 'tone';
import type { BandSong, InstrumentId, ScaleId } from '../types/band';
import {
  getScaleNotes,
  getTotalSteps,
  transposeNoteOctave,
} from './musicMath';

export interface SongRef {
  current: BandSong;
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
  triangle: Tone.MetalSynth;
  tambourine: Tone.NoiseSynth;
  handClap: Tone.NoiseSynth;
  lionDrum: Tone.MembraneSynth;
  snareNoise: Tone.NoiseSynth;
  snareBody: Tone.MembraneSynth;
  gongCymbal: Tone.MetalSynth;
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
  private isAudioUnlocked = false;
  private isPlaying = false;
  private repeatEventId: number | null = null;
  private stepCounter = 0;

  private masterVolume: Tone.Volume | null = null;
  private channels: Partial<Record<InstrumentId, Tone.Volume>> = {};
  private melodicSynths: Partial<Record<MelodicInstrumentId, Tone.PolySynth>> =
    {};
  private percussion: PercussionVoices | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private lastVoiceTime: Record<string, number> = {};
  private lastSong: BandSong | null = null;

  private ensureInitialized(): void {
    if (this.initialized) return;

    const limiter = new Tone.Limiter(-1).toDestination();
    const master = new Tone.Volume(volumePercentToDb(85)).connect(limiter);
    this.masterVolume = master;
    this.disposables.push(limiter, master);

    for (const id of ALL_INSTRUMENT_IDS) {
      const channel = new Tone.Volume(0).connect(master);
      this.channels[id] = channel;
      this.disposables.push(channel);
    }

    // 1. Woodblock & Claves
    const woodblockChan = this.channels.woodblock!;
    const woodblockHigh = new Tone.MembraneSynth({
      pitchDecay: 0.015,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.03 },
    }).connect(woodblockChan);

    const woodblockLow = new Tone.MembraneSynth({
      pitchDecay: 0.018,
      octaves: 2.0,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.04 },
    }).connect(woodblockChan);

    const clavesFilter = new Tone.Filter(2500, 'bandpass', -12);
    clavesFilter.Q.value = 2.5;
    clavesFilter.connect(woodblockChan);
    const woodblockClaves = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.02 },
    }).connect(clavesFilter);

    // 2. Triangle & Tambourine
    const triChan = this.channels.triangle_tambourine!;
    const triTrim = new Tone.Volume(-10).connect(triChan);
    const triangle = new Tone.MetalSynth({
      harmonicity: 5.1,
      modulationIndex: 18,
      resonance: 5200,
      octaves: 1.5,
      envelope: { attack: 0.001, decay: 0.35, release: 0.15 },
    }).connect(triTrim);

    const tambTrim = new Tone.Volume(-6).connect(triChan);
    const tambFilter = new Tone.Filter(6500, 'highpass', -12).connect(
      tambTrim
    );
    const tambourine = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.002, decay: 0.11, sustain: 0, release: 0.04 },
    }).connect(tambFilter);

    const clapTrim = new Tone.Volume(-2).connect(triChan);
    const clapFilter = new Tone.Filter(1400, 'bandpass', -12);
    clapFilter.Q.value = 1.8;
    clapFilter.connect(clapTrim);
    const handClap = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.003, decay: 0.09, sustain: 0, release: 0.04 },
    }).connect(clapFilter);

    // 3. Chinese Drum & Snare
    const drumChan = this.channels.chinese_drum!;
    const lionDrum = new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 4.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.002, decay: 0.38, sustain: 0.01, release: 0.18 },
    }).connect(drumChan);

    const snareTrim = new Tone.Volume(-4).connect(drumChan);
    const snareFilter = new Tone.Filter(2000, 'bandpass', -12);
    snareFilter.Q.value = 0.9;
    snareFilter.connect(snareTrim);
    const snareNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.05 },
    }).connect(snareFilter);

    const snareBodyTrim = new Tone.Volume(-6).connect(drumChan);
    const snareBody = new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.03 },
    }).connect(snareBodyTrim);

    const gongTrim = new Tone.Volume(-12).connect(drumChan);
    const gongCymbal = new Tone.MetalSynth({
      harmonicity: 3.7,
      modulationIndex: 28,
      resonance: 2400,
      octaves: 1.8,
      envelope: { attack: 0.005, decay: 0.75, release: 0.45 },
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
      lionDrum,
      snareTrim,
      snareFilter,
      snareNoise,
      snareBodyTrim,
      snareBody,
      gongTrim,
      gongCymbal
    );

    // 4. Xylophone
    const xylophone = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.18, sustain: 0.02, release: 0.18 },
    }).connect(this.channels.xylophone!);

    // 5. Soprano Recorder (woodwind sine, 1 octave up)
    const recorderTrim = new Tone.Volume(-4).connect(this.channels.recorder!);
    const recorder = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.035, decay: 0.08, sustain: 0.65, release: 0.14 },
    }).connect(recorderTrim);

    // 6. Melodica & Piano (warm FM classroom keyboard)
    const pianoTrim = new Tone.Volume(-3).connect(
      this.channels.piano_melodica!
    );
    const pianoMelodica = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.8,
      oscillator: { type: 'triangle' },
      modulation: { type: 'sine' },
      envelope: { attack: 0.012, decay: 0.18, sustain: 0.38, release: 0.28 },
      modulationEnvelope: {
        attack: 0.01,
        decay: 0.12,
        sustain: 0.2,
        release: 0.2,
      },
    }).connect(pianoTrim);

    // 7. Guitar & Bass (warm plucked bass, 1 octave down)
    const bassFilter = new Tone.Filter(1100, 'lowpass', -12).connect(
      this.channels.guitar_bass!
    );
    const guitarBass = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.006, decay: 0.24, sustain: 0.15, release: 0.22 },
    }).connect(bassFilter);

    // 8. Guzheng (bright plucked zither with resonant decay)
    const guzhengTrim = new Tone.Volume(-3).connect(this.channels.guzheng!);
    const guzheng = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.01,
      modulationIndex: 4.5,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: { attack: 0.003, decay: 0.45, sustain: 0.08, release: 0.65 },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.15,
        sustain: 0.05,
        release: 0.2,
      },
    }).connect(guzhengTrim);

    // 9. Erhu (bowed string with gentle vibrato)
    const erhuTrim = new Tone.Volume(-3).connect(this.channels.erhu!);
    const erhuVibrato = new Tone.Vibrato(5.5, 0.12).connect(erhuTrim);
    const erhuFilter = new Tone.Filter(1450, 'bandpass', -12);
    erhuFilter.Q.value = 1.4;
    erhuFilter.connect(erhuVibrato);
    const erhu = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.06, decay: 0.12, sustain: 0.68, release: 0.22 },
    }).connect(erhuFilter);

    // 10. Dizi (airy bamboo flute 1 octave up with subtle vibrato)
    const diziTrim = new Tone.Volume(-4).connect(this.channels.dizi!);
    const diziVibrato = new Tone.Vibrato(5.2, 0.08).connect(diziTrim);
    const dizi = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.03, decay: 0.1, sustain: 0.6, release: 0.18 },
    }).connect(diziVibrato);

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
      xylophone,
      recorderTrim,
      recorder,
      pianoTrim,
      pianoMelodica,
      bassFilter,
      guitarBass,
      guzhengTrim,
      guzheng,
      erhuTrim,
      erhuVibrato,
      erhuFilter,
      erhu,
      diziTrim,
      diziVibrato,
      dizi
    );

    this.initialized = true;
  }

  public async unlockAudio(): Promise<void> {
    if (!this.isAudioUnlocked) {
      await Tone.start();
      this.isAudioUnlocked = true;
    }
    this.ensureInitialized();
  }

  private safeVoiceTime(voiceKey: string, requestedTime?: number): number {
    const base =
      requestedTime !== undefined ? requestedTime : Tone.now() + 0.002;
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
    if (this.isPlaying) {
      const transport = Tone.getTransport();
      if (Math.abs(transport.bpm.value - song.bpm) > 0.01) {
        transport.bpm.value = song.bpm;
      }
    }
    this.applyMixer(song);
  }

  private getOctaveShift(instrumentId: MelodicInstrumentId): number {
    if (instrumentId === 'recorder' || instrumentId === 'dizi') return 1;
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
        p.woodblockClaves.triggerAttackRelease('E6', '32n', t, 0.8);
      }
      return;
    }

    if (instrumentId === 'triangle_tambourine') {
      if (rowIndex === 0) {
        const t = this.safeVoiceTime('tri_ping', requestedTime);
        p.triangle.triggerAttackRelease('C6', '8n', t, 0.75);
      } else if (rowIndex === 1) {
        const t = this.safeVoiceTime('tri_tamb', requestedTime);
        p.tambourine.triggerAttackRelease('16n', t, 0.7);
      } else {
        const t = this.safeVoiceTime('tri_clap', requestedTime);
        p.handClap.triggerAttackRelease('16n', t, 0.8);
      }
      return;
    }

    // chinese_drum
    if (rowIndex === 0) {
      const t = this.safeVoiceTime('cd_lion', requestedTime);
      p.lionDrum.triggerAttackRelease('C2', '8n', t, 0.95);
    } else if (rowIndex === 1) {
      const tNoise = this.safeVoiceTime('cd_snare_n', requestedTime);
      const tBody = this.safeVoiceTime('cd_snare_b', requestedTime);
      p.snareNoise.triggerAttackRelease('16n', tNoise, 0.75);
      p.snareBody.triggerAttackRelease('D3', '16n', tBody, 0.65);
    } else {
      const t = this.safeVoiceTime('cd_gong', requestedTime);
      p.gongCymbal.triggerAttackRelease('G3', '4n', t, 0.78);
    }
  }

  private triggerInstrumentStep(
    instrumentId: InstrumentId,
    rows: number[],
    scale: ScaleId,
    time?: number
  ): void {
    if (rows.length === 0) return;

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
    if (channel && !this.isPlaying) {
      const trackVol = this.lastSong?.tracks[instrumentId]?.volume ?? 80;
      channel.mute = false;
      channel.volume.value = volumePercentToDb(Math.max(trackVol, 60));
    }

    this.triggerInstrumentStep(instrumentId, [rowIndex], scale);
  }

  public async start(
    songRef: SongRef,
    onStep: (stepIndex: number, activeInstruments: InstrumentId[]) => void
  ): Promise<void> {
    await this.unlockAudio();
    this.stop();

    const transport = Tone.getTransport();
    const initialSong = songRef.current;

    this.isPlaying = true;
    this.stepCounter = 0;
    transport.bpm.value = initialSong.bpm;
    this.applyMixer(initialSong);

    this.repeatEventId = transport.scheduleRepeat((time) => {
      if (!this.isPlaying) return;

      const song = songRef.current;
      if (Math.abs(transport.bpm.value - song.bpm) > 0.01) {
        transport.bpm.value = song.bpm;
      }
      this.applyMixer(song);

      const totalSteps = getTotalSteps(song.bars, song.timeSignature);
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
        if (this.isPlaying) {
          onStep(step, activeInstruments);
        }
      }, time);
    }, '8n');

    transport.start('+0.05');
  }

  public stop(): void {
    this.isPlaying = false;
    this.stepCounter = 0;

    const transport = Tone.getTransport();
    if (this.repeatEventId !== null) {
      transport.clear(this.repeatEventId);
      this.repeatEventId = null;
    }
    transport.stop();
    transport.position = 0;
    Tone.getDraw().cancel();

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

  public dispose(): void {
    this.stop();
    for (const node of this.disposables) {
      node.dispose();
    }
    this.disposables = [];
    this.channels = {};
    this.melodicSynths = {};
    this.percussion = null;
    this.masterVolume = null;
    this.initialized = false;
  }
}

export const bandAudio = new BandAudioEngine();

export async function unlockAudio(): Promise<void> {
  await bandAudio.unlockAudio();
}

/* ------------------------------------------------------------------ */
/* Duo Stage engine: 4 warm, cozy acoustic tracks (no club kicks/clatter) */
/* ------------------------------------------------------------------ */

export const DUO_STEPS = 32;
export const DUO_ROWS = 4;
export type DuoPattern = boolean[][]; // [row][step]

export function createEmptyDuoPattern(): DuoPattern {
  return Array.from({ length: DUO_ROWS }, () =>
    Array.from({ length: DUO_STEPS }, () => false)
  );
}

export function createStarterDuoPattern(): DuoPattern {
  const p = createEmptyDuoPattern();
  for (const s of [0, 6, 10, 16, 22, 26]) p[0][s] = true; // drum center
  for (const s of [4, 12, 14, 20, 28, 30]) p[1][s] = true; // teak rim
  for (const s of [0, 8, 16, 24]) p[2][s] = true; // singing bowl
  for (const s of [2, 7, 11, 15, 18, 23, 27, 31]) p[3][s] = true; // chime
  return p;
}


export class DuoAudioEngine {
  private ready = false;
  private playing = false;
  private eventId: number | null = null;
  private step = 0;
  private nodes: Array<{ dispose: () => void }> = [];
  private drum!: Tone.MembraneSynth;
  private rim!: Tone.Synth;
  private bowl!: Tone.PolySynth;
  private chime!: Tone.PolySynth;

  private init(): void {
    if (this.ready) return;
    const limiter = new Tone.Limiter(-2).toDestination();
    const master = new Tone.Volume(-4).connect(limiter);
    const reverb = new Tone.Freeverb({ roomSize: 0.55, dampening: 2800, wet: 0.18 }).connect(master);
    this.nodes.push(limiter, master, reverb);

    // Drum Center: warm rounded wooden bass thud, 82Hz -> 40Hz gentle curve
    const drumLp = new Tone.Filter(400, 'lowpass').connect(master);
    this.drum = new Tone.MembraneSynth({
      pitchDecay: 0.09,
      octaves: 1.04, // 82Hz * 2^-1.04 ≈ 40Hz
      oscillator: { type: 'sine' },
      envelope: { attack: 0.005, decay: 0.42, sustain: 0, release: 0.2, attackCurve: 'sine', decayCurve: 'exponential' },
    }).connect(drumLp);
    this.drum.volume.value = -4;

    // Teak Rim: mellow hollow clave "tok", 640Hz -> 380Hz
    const rimLp = new Tone.Filter(1800, 'lowpass').connect(master);
    this.rim = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.002, decay: 0.11, sustain: 0, release: 0.05 },
    }).connect(rimLp);
    this.rim.volume.value = -6;

    // Singing Bowl: C4 chord resonance (261/523/784Hz), smooth swell, long decay
    const bowlLp = new Tone.Filter(2600, 'lowpass').connect(reverb);
    bowlLp.connect(master);
    this.bowl = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.07, decay: 1.2, sustain: 0.25, release: 2.6 },
    }).connect(bowlLp);
    this.bowl.volume.value = -15;

    // Chime Bell: bright, warm celeste/glockenspiel polyphonic bell
    const chimeLp = new Tone.Filter(6000, 'lowpass').connect(reverb);
    chimeLp.connect(master);
    this.chime = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.45, sustain: 0.05, release: 0.3 },
    }).connect(chimeLp);
    this.chime.volume.value = 0;

    this.nodes.push(drumLp, rimLp, bowlLp, chimeLp, this.drum, this.rim, this.bowl, this.chime);
    this.ready = true;
  }

  public async unlock(): Promise<void> {
    await Tone.start();
    this.init();
  }

  /** Optional per-step chime pitches (e.g. 'C4'); null/undefined steps use the default bell pitch. */
  private duoMelody: (string | null)[] | null = null;

  public setMelody(melody: (string | null)[] | null): void {
    this.duoMelody = melody;
  }

  private trigger(row: number, time?: number, step?: number): void {
    const t = time ?? Tone.now() + 0.002;
    if (row === 0) {
      this.drum.triggerAttackRelease(82.4, 0.5, t, 0.9);
    } else if (row === 1) {
      this.rim.triggerAttack(640, t, 0.85);
      this.rim.frequency.setValueAtTime(640, t);
      this.rim.frequency.exponentialRampToValueAtTime(380, t + 0.07);
    } else if (row === 2) {
      this.bowl.triggerAttackRelease([261.63, 523.25, 784.88], 1.6, t, 0.6);
    } else {
      const rawNote = step !== undefined ? this.duoMelody?.[step] : null;
      const note = rawNote ? transposeNoteOctave(rawNote, 1) : 784;
      this.chime.triggerAttackRelease(note, 0.5, t, 0.85);
    }
  }

  public async preview(row: number, step?: number): Promise<void> {
    await this.unlock();
    this.trigger(row, undefined, step);
  }

  public async start(
    patternRef: { current: DuoPattern },
    bpmRef: { current: number },
    onStep: (step: number, rows: number[]) => void
  ): Promise<void> {
    await this.unlock();
    this.stop();
    const transport = Tone.getTransport();
    transport.cancel();
    this.playing = true;
    this.step = 0;
    transport.bpm.value = bpmRef.current;
    this.eventId = transport.scheduleRepeat((time) => {
      if (!this.playing) return;
      if (Math.abs(transport.bpm.value - bpmRef.current) > 0.01) {
        transport.bpm.value = bpmRef.current;
      }
      const s = this.step;
      this.step = (s + 1) % DUO_STEPS;
      const rows: number[] = [];
      for (let r = 0; r < DUO_ROWS; r++) {
        if (patternRef.current[r][s]) {
          this.trigger(r, time, s);
          rows.push(r);
        }
      }
      Tone.getDraw().schedule(() => {
        if (this.playing) onStep(s, rows);
      }, time);
    }, '8n');
    transport.start('+0.05');
  }

  public stop(): void {
    this.playing = false;
    this.step = 0;
    const transport = Tone.getTransport();
    if (this.eventId !== null) {
      transport.clear(this.eventId);
      this.eventId = null;
    }
    transport.stop();
    transport.cancel();
    transport.position = 0;
    Tone.getDraw().cancel();
    if (this.ready) {
      this.bowl.releaseAll();
      this.chime.releaseAll();
    }
  }
}

export const duoAudio = new DuoAudioEngine();
