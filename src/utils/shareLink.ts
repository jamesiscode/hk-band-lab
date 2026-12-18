import { TIME_SIGNATURES } from './musicMath';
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

export function encodeSongToUrl(song: BandSong): string {
  const k: SharedPayload['k'] = {};
  for (const id of Object.keys(song.tracks) as InstrumentId[]) {
    const track = song.tracks[id];
    if (!track.enabled || Object.keys(track.pattern).length === 0) continue;
    k[id] = { e: 1, v: track.volume, p: track.pattern };
  }
  const payload: SharedPayload = {
    b: song.bpm,
    t: song.timeSignature,
    s: song.scale,
    n: song.totalSteps ?? 0,
    k,
  };
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return `${url.toString()}?song=${toBase64(JSON.stringify(payload))}`;
}

export function decodeSongFromUrl(search: string): Partial<BandSong> | null {
  try {
    const raw = new URLSearchParams(search).get('song');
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
