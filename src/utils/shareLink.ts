import { getScaleNotes, TIME_SIGNATURES, TIME_SIGNATURE_LIST } from './musicMath';
import { HK_INSTRUMENTS, INSTRUMENT_BY_ID } from '../data/instruments';
import type { BandSong, InstrumentId, ScaleId, TimeSignatureId } from '../types/band';

interface SharedTrack {
  e: 1;
  v?: number;
  p: Record<number, number[]>;
}

interface SharedPayload {
  b: number;
  t: TimeSignatureId;
  s: ScaleId;
  n: number;
  k: Partial<Record<InstrumentId, SharedTrack>>;
}

const MAX_SHARE_PARAM_LEN = 4096;

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const TS_IDS: TimeSignatureId[] = TIME_SIGNATURE_LIST;
const INSTRUMENT_ORDER = HK_INSTRUMENTS.map((i) => i.id);
const ALLOWED_INSTRUMENTS = new Set<string>(INSTRUMENT_ORDER);

function getMaxRowsForInstrument(id: InstrumentId, scale: ScaleId): number {
  const def = INSTRUMENT_BY_ID[id];
  if (def.isPercussion) {
    return def.drumRows?.length ?? 3;
  }
  return getScaleNotes(scale).length;
}

function sanitizeRows(rows: unknown[], maxRows: number): number[] {
  const seen = new Set<number>();
  for (const r of rows) {
    if (typeof r === 'number' && Number.isInteger(r) && r >= 0 && r < maxRows) {
      seen.add(r);
      if (seen.size >= maxRows) break;
    }
  }
  return Array.from(seen);
}

/** Compact payload: v|bpm|tsIdx|scaleBit|steps|track|track... where track = instIdx.step-row-row,step-row */
export function encodeSongToUrl(song: BandSong): string {
  const parts: string[] = [
    '1',
    String(song.bpm),
    String(Math.max(0, TS_IDS.indexOf(song.timeSignature))),
    song.scale === 'major' ? '1' : '0',
    String(song.totalSteps ?? 0),
  ];
  INSTRUMENT_ORDER.forEach((id, idx) => {
    const track = song.tracks[id];
    if (!track || !track.enabled) return;
    const steps = Object.keys(track.pattern)
      .map(Number)
      .filter((st) => track.pattern[st].length > 0)
      .sort((x, y) => x - y)
      .map((st) => [st, ...track.pattern[st]].join('-'));
    if (steps.length === 0) return;
    parts.push(`${idx}.${steps.join(',')}`);
  });
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return `${url.toString()}?s=${toBase64(parts.join('|'))}`;
}

function decodeCompact(raw: string): Partial<BandSong> | null {
  if (raw.length === 0 || raw.length > MAX_SHARE_PARAM_LEN) return null;
  const parts = fromBase64(raw).split('|');
  if (parts.length < 5 || parts[0] !== '1') return null;
  const bpm = Number(parts[1]);
  const tsIdx = Number(parts[2]);
  const ts = Number.isInteger(tsIdx) ? TS_IDS[tsIdx] : undefined;
  if (parts[3] !== '0' && parts[3] !== '1') return null;
  const scale: ScaleId = parts[3] === '1' ? 'major' : 'pentatonic';
  const n = Number(parts[4]);
  if (!Number.isInteger(bpm) || bpm < 30 || bpm > 300) return null;
  if (!ts) return null;
  if (!Number.isInteger(n) || n < 1 || n > 256) return null;
  const tracks: Partial<BandSong['tracks']> = {};
  for (const tp of parts.slice(5)) {
    const dotIdx = tp.indexOf('.');
    if (dotIdx <= 0) return null;
    const idxStr = tp.slice(0, dotIdx);
    const body = tp.slice(dotIdx + 1);
    const idx = Number(idxStr);
    if (!Number.isInteger(idx) || idx < 0 || idx >= INSTRUMENT_ORDER.length) {
      return null;
    }
    const id = INSTRUMENT_ORDER[idx];
    if (!id || !ALLOWED_INSTRUMENTS.has(id) || !body) return null;
    const maxRows = getMaxRowsForInstrument(id, scale);
    const pattern: Record<number, number[]> = {};
    for (const entry of body.split(',')) {
      const nums = entry.split('-').map(Number);
      const [st, ...rawRows] = nums;
      if (!Number.isInteger(st) || st < 0 || st >= n || rawRows.length === 0) {
        return null;
      }
      const cleanRows = sanitizeRows(rawRows, maxRows);
      if (cleanRows.length > 0) {
        pattern[st] = cleanRows;
      }
    }
    tracks[id] = { enabled: true, muted: false, solo: false, volume: 80, pattern };
  }
  return { bpm, timeSignature: ts, scale, totalSteps: n, tracks: tracks as BandSong['tracks'] };
}

export function decodeSongFromUrl(search: string): Partial<BandSong> | null {
  try {
    const params = new URLSearchParams(search);
    const compact = params.get('s');
    if (compact !== null) {
      if (compact.length === 0 || compact.length > MAX_SHARE_PARAM_LEN) return null;
      return decodeCompact(compact);
    }
    const raw = params.get('song');
    if (!raw || raw.length > MAX_SHARE_PARAM_LEN) return null;
    const d = JSON.parse(fromBase64(raw)) as SharedPayload;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    if (typeof d.b !== 'number' || !Number.isInteger(d.b) || d.b < 30 || d.b > 300) return null;
    if (
      typeof d.t !== 'string' ||
      !Object.prototype.hasOwnProperty.call(TIME_SIGNATURES, d.t)
    ) {
      return null;
    }
    if (d.s !== 'pentatonic' && d.s !== 'major') return null;
    if (typeof d.n !== 'number' || !Number.isInteger(d.n) || d.n < 1 || d.n > 256) return null;
    if (!d.k || typeof d.k !== 'object' || Array.isArray(d.k)) return null;

    const tracks: Partial<BandSong['tracks']> = {};
    for (const [rawId, t] of Object.entries(d.k)) {
      if (
        !Object.prototype.hasOwnProperty.call(d.k, rawId) ||
        !ALLOWED_INSTRUMENTS.has(rawId)
      ) {
        continue;
      }
      const id = rawId as InstrumentId;
      if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
      if (!t.p || typeof t.p !== 'object' || Array.isArray(t.p)) return null;
      const maxRows = getMaxRowsForInstrument(id, d.s);
      const pattern: Record<number, number[]> = {};
      for (const [step, rows] of Object.entries(t.p)) {
        const si = Number(step);
        if (!Number.isInteger(si) || si < 0 || si >= d.n) return null;
        if (!Array.isArray(rows)) return null;
        const cleanRows = sanitizeRows(rows, maxRows);
        if (cleanRows.length > 0) {
          pattern[si] = cleanRows;
        }
      }
      tracks[id] = {
        enabled: true,
        muted: false,
        solo: false,
        volume:
          typeof t.v === 'number' && Number.isFinite(t.v)
            ? Math.max(0, Math.min(100, Math.round(t.v)))
            : 80,
        pattern,
      };
    }
    return {
      bpm: d.b,
      timeSignature: d.t,
      scale: d.s,
      totalSteps: d.n,
      tracks: tracks as BandSong['tracks'],
    };
  } catch {
    return null;
  }
}
