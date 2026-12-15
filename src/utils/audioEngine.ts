import * as Tone from "tone";

let isAudioUnlocked = false;
let welcomeSynth: Tone.PolySynth | null = null;

export async function unlockAudio(): Promise<void> {
  if (!isAudioUnlocked) {
    await Tone.start();
    isAudioUnlocked = true;
  }
}

export async function playWelcomeChord(): Promise<void> {
  await unlockAudio();

  if (!welcomeSynth) {
    welcomeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: {
        attack: 0.02,
        decay: 0.2,
        sustain: 0.25,
        release: 0.8,
      },
    }).toDestination();
  }

  welcomeSynth.triggerAttackRelease(["C4", "E4", "G4", "C5"], "4n");
}
