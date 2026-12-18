import type { Locale, ScaleId } from '../types/band';
import type { ExampleNote } from '../data/tour';
import { bandAudio } from './audioEngine';

let demoTimers: number[] = [];

/** Play a short Tone.js-synthesised demo (no external audio files). */
export function playExampleNotes(notes: ExampleNote[], scale: ScaleId): void {
  stopExample();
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

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/** Native, guarded Read Aloud. Silently does nothing when unsupported. */
export function speakText(text: string, locale: Locale): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new window.SpeechSynthesisUtterance(text);
    utter.lang = locale === 'zh' ? 'zh-HK' : 'en-US';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {
    /* speech may be blocked */
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}
