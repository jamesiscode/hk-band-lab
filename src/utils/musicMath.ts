import type { ScaleId, TimeSignatureId } from '../types/band';

export interface TimeSignatureConfig {
  id: TimeSignatureId;
  label: string;
  stepsPerBar: number;
  beatGroupSize: number;
  beatsPerBar: number;
}

export const TIME_SIGNATURES: Record<TimeSignatureId, TimeSignatureConfig> = {
  '2/4': {
    id: '2/4',
    label: '2/4',
    stepsPerBar: 4,
    beatGroupSize: 2,
    beatsPerBar: 2,
  },
  '3/4': {
    id: '3/4',
    label: '3/4',
    stepsPerBar: 6,
    beatGroupSize: 2,
    beatsPerBar: 3,
  },
  '4/4': {
    id: '4/4',
    label: '4/4',
    stepsPerBar: 8,
    beatGroupSize: 2,
    beatsPerBar: 4,
  },
  '5/4': {
    id: '5/4',
    label: '5/4',
    stepsPerBar: 10,
    beatGroupSize: 2,
    beatsPerBar: 5,
  },
  '6/8': {
    id: '6/8',
    label: '6/8',
    stepsPerBar: 6,
    beatGroupSize: 3,
    beatsPerBar: 2,
  },
};

export const TIME_SIGNATURE_LIST: TimeSignatureId[] = [
  '2/4',
  '3/4',
  '4/4',
  '5/4',
  '6/8',
];

const PENTATONIC_NOTES: readonly string[] = [
  'E5',
  'D5',
  'C5',
  'A4',
  'G4',
  'E4',
  'D4',
  'C4',
];

const MAJOR_NOTES: readonly string[] = [
  'C5',
  'B4',
  'A4',
  'G4',
  'F4',
  'E4',
  'D4',
  'C4',
];

const PENTATONIC_SOLFEGE: readonly string[] = [
  'Mi',
  'Re',
  'Do',
  'La',
  'Sol',
  'Mi',
  'Re',
  'Do',
];

const MAJOR_SOLFEGE: readonly string[] = [
  'Do',
  'Ti',
  'La',
  'Sol',
  'Fa',
  'Mi',
  'Re',
  'Do',
];

export function getScaleNotes(scale: ScaleId): string[] {
  return scale === 'pentatonic' ? [...PENTATONIC_NOTES] : [...MAJOR_NOTES];
}

export function getScaleSolfege(scale: ScaleId): string[] {
  return scale === 'pentatonic' ? [...PENTATONIC_SOLFEGE] : [...MAJOR_SOLFEGE];
}

export function transposeNoteOctave(note: string, octaveDelta: number): string {
  if (octaveDelta === 0) return note;
  const match = /^([A-Ga-g][#b]?)(-?\d+)$/.exec(note);
  if (!match) return note;
  const [, pitch, octaveStr] = match;
  const nextOctave = Number(octaveStr) + octaveDelta;
  return `${pitch}${nextOctave}`;
}

export function getTotalSteps(
  bars: number,
  timeSignature: TimeSignatureId
): number {
  return Math.max(1, bars) * TIME_SIGNATURES[timeSignature].stepsPerBar;
}

export function getSecondsPerBar(
  bpm: number,
  timeSignature: TimeSignatureId
): number {
  const safeBpm = Math.max(1, bpm);
  const { stepsPerBar } = TIME_SIGNATURES[timeSignature];
  return (30 / safeBpm) * stepsPerBar;
}

export function getMaxBarsForOneMinute(
  bpm: number,
  timeSignature: TimeSignatureId
): number {
  return Math.max(1, Math.floor(60 / getSecondsPerBar(bpm, timeSignature)));
}

export function getSongDurationSeconds(
  bars: number,
  bpm: number,
  timeSignature: TimeSignatureId
): number {
  return Math.max(1, bars) * getSecondsPerBar(bpm, timeSignature);
}

export const STEPPER_COUNTS = [8, 12, 16, 20, 24, 28, 32] as const;
export const MIN_STEPPER_STEPS = 8;
export const MAX_STEPPER_STEPS = 32;

export function getEffectiveTotalSteps(song: {
  totalSteps?: number;
  bars: number;
  timeSignature: TimeSignatureId;
}): number {
  if (typeof song.totalSteps === 'number' && song.totalSteps > 0) {
    return song.totalSteps;
  }
  return getTotalSteps(song.bars, song.timeSignature);
}

export function getDurationSecondsForSteps(
  totalSteps: number,
  bpm: number
): number {
  const safeBpm = Math.max(1, bpm);
  return Math.max(1, totalSteps) * (30 / safeBpm);
}

export function formatDurationForSteps(
  totalSteps: number,
  bpm: number
): string {
  const totalSeconds = Math.round(
    getDurationSecondsForSteps(totalSteps, bpm)
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getCountInConfig(timeSignature: TimeSignatureId): {
  beats: number;
  stepsPerBeat: number;
} {
  if (timeSignature === '6/8') {
    return { beats: 2, stepsPerBeat: 3 };
  }
  if (timeSignature === '3/4') {
    return { beats: 3, stepsPerBeat: 2 };
  }
  if (timeSignature === '5/4') {
    return { beats: 5, stepsPerBeat: 2 };
  }
  return { beats: 4, stepsPerBeat: 2 };
}

export function formatSongDuration(
  bars: number,
  bpm: number,
  timeSignature: TimeSignatureId
): string {
  const totalSeconds = Math.round(
    getSongDurationSeconds(bars, bpm, timeSignature)
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
