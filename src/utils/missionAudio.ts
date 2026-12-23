import type { ScaleId } from '../types/band';
import type { ExampleNote } from '../data/tour';
import { bandAudio } from './audioEngine';

let demoTimers: number[] = [];

/** Play a short Tone.js-synthesised demo (no external audio files). */
export function playExampleNotes(notes: ExampleNote[], scale: ScaleId): void {
  stopExample();
  void bandAudio.unlockAudio();
  for (const note of notes) {
    const t = window.setTimeout(() => {
      void bandAudio.previewNote(note.id, note.row, scale);
    }, note.at);
    demoTimers.push(t);
  }
}

export function stopExample(): void {
  for (const t of demoTimers) window.clearTimeout(t);
  demoTimers = [];
}
