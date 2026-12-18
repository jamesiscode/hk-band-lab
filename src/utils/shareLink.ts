import { TIME_SIGNATURES, TIME_SIGNATURE_LIST } from './musicMath';
import { HK_INSTRUMENTS } from '../data/instruments';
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
  const parts = fromBase64(raw).split('|');
  if (parts.length < 5 || parts[0] !== '1') return null;
  const bpm = Number(parts[1]);
  const ts = TS_IDS[Number(parts[2])];
  const scale: ScaleId = parts[3] === '1' ? 'major' : 'pentatonic';
  const n = Number(parts[4]);
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 300) return null;
  if (!ts) return null;
  if (!Number.isInteger(n) || n < 1 || n > 256) return null;
  const tracks: Partial<BandSong['tracks']> = {};
  for (const tp of parts.slice(5)) {
    const [idxStr, body] = tp.split('.');
    const id = INSTRUMENT_ORDER[Number(idxStr)];
    if (!id || !body) return null;
    const pattern: Record<number, number[]> = {};
    for (const entry of body.split(',')) {
      const nums = entry.split('-').map(Number);
      const [st, ...rows] = nums;
      if (!Number.isInteger(st) || st < 0 || st >= n || rows.length === 0) return null;
      if (!rows.every((r) => Number.isInteger(r) && r >= 0 && r < 32)) return null;
      pattern[st] = rows;
    }
    tracks[id] = { enabled: true, muted: false, solo: false, volume: 80, pattern };
  }
  return { bpm, timeSignature: ts, scale, totalSteps: n, tracks: tracks as BandSong['tracks'] };
}

export function decodeSongFromUrl(search: string): Partial<BandSong> | null {
  try {
    const params = new URLSearchParams(search);
    const compact = params.get('s');
    if (compact) return decodeCompact(compact);
    const raw = params.get('song');
    if (!raw) return null;
    const d = JSON.parse(fromBase64(raw)) as SharedPayload;
    if (!d || typeof d !== 'object') return null;
    if (typeof d.b !== 'number' || d.b < 30 || d.b > 300) return null;
    if (!(d.t in TIME_SIGNATURES)) return null;
    if (d.s !== 'pentatonic' && d.s !== 'major') return null;
    if (typeof d.n !== 'number' || d.n < 1 || d.n > 256) return null;
    if (!d.k || typeof d.k !== 'object') return null;

    const tracks: Partial<BandSong['tracks']> = {};
    for (const [id, t] of Object.entries(d.k)) {
      if (!t || typeof t.p !== 'object') return null;
      const pattern: Record<number, number[]> = {};
      for (const [step, rows] of Object.entries(t.p)) {
        const si = Number(step);
        if (!Number.isInteger(si) || si < 0 || si >= d.n) return null;
        if (!Array.isArray(rows) || !rows.every((r) => Number.isInteger(r) && r >= 0 && r < 32)) return null;
        pattern[si] = rows;
      }
      tracks[id as InstrumentId] = {
        enabled: true,
        muted: false,
        solo: false,
        volume: typeof t.v === 'number' ? Math.max(0, Math.min(100, t.v)) : 80,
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
