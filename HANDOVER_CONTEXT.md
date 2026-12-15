# HANDOVER_CONTEXT.md — hk-band-lab (Wave 1A Architecture)

## Overview
- **App**: `hk-band-lab` (Hong Kong Kids Band & Rhythm Studio / 香港小樂隊實驗室)
- **Audience & Curriculum**: Under-13 Hong Kong primary school music curriculum, bilingual (`繁體中文` / `English`), deterministic Music Buddy characters (zero generative AI).
- **Starter Groove**: 4-bar, 112 BPM, 4/4 C-Pentatonic Victoria Harbour Fiesta (`woodblock`, `chinese_drum`, `xylophone`, `guzheng`, `guitar_bass` enabled; remaining 5 ready to toggle on stage).

## Tech Stack
- **Frontend**: React 19 + Vite 8 + TypeScript 7 + Tailwind CSS v4 (`@fontsource/nunito` & `@fontsource/noto-sans-tc` bundled locally)
- **Backend**: Express 4 (`server.ts`)
- **Audio & Assets**: Tone.js (`15.1.22`) local-only multi-track synthesis + inline custom SVG mascots & stage artwork (zero external CDNs)

## Wave 1A Module Architecture
- `src/types/band.ts` — Domain types (`Locale`, `TimeSignatureId`, `ScaleId`, `InstrumentId`, `InstrumentCategory`, `InstrumentDef`, `TrackState`, `BandSong`).
- `src/utils/musicMath.ts` — Pure music math (zero React imports): meters (`2/4`, `3/4`, `4/4`, `5/4`, `6/8`), scale rows, octave transposition, and dynamic 1-minute bar cap formulas.
- `src/data/instruments.ts` — `HK_INSTRUMENTS` (10 HK curriculum instruments), `INSTRUMENT_BY_ID`, and `createStarterSong()`.
- `src/data/i18n.ts` — Bilingual (`zh` Traditional Chinese / `en` English) UI dictionary `I18N`.
- `src/utils/audioEngine.ts` — Local-only `BandAudioEngine` singleton (`bandAudio`) with per-instrument `Tone.Volume` channels -> master `Tone.Volume` -> `Tone.Limiter(-1)` -> destination, live BPM/volume/mute/solo updates during playback, `previewNote()`, and `Tone.getTransport().scheduleRepeat(..., '8n')` + `Tone.getDraw().schedule(...)`.
- `src/components/BandCharacterSvg.tsx` — Custom local SVG mascots for all 10 HK characters with live bounce + musical note sparkle animations.
- `src/components/BandStage.tsx` — Victoria Harbour sunset/twilight SVG backdrop, classroom lanterns, animated performers, and interactive character tap selection.
- `src/components/SequencerGrid.tsx` — Full-Band Overview Bar + horizontally scrollable multi-bar interactive music sheet with sticky note/drum labels, beat-group shading, and smooth playhead auto-scroll.
- `src/components/BandStudioShell.tsx` — Top-level studio shell orchestrating transport, meter, tempo, scale, master volume, 1-minute bar controls (`+ Bar`, `- Bar`, `Duplicate Bar`), stage, 10-instrument roster/mixer, and active sheet.

## 10 HK Primary School Curriculum Instruments
| ID | Category | English / 繁體中文 | HK Character | Tone.js Synthesis |
| --- | --- | --- | --- | --- |
| `woodblock` | Percussion | Woodblock & Claves / 木魚與響板 | Bauhinia Turtle / 洋紫荊小龜 | Dual `MembraneSynth` clicks + bandpass `Synth` clave |
| `triangle_tambourine` | Percussion | Triangle & Tambourine / 三角鐵與鈴鼓 | Tram Bell Buddy / 叮叮電車仔 | `MetalSynth` ping + highpass/bandpass `NoiseSynth` shake & clap |
| `chinese_drum` | Percussion | Chinese Drum & Snare / 中國大鼓與小鼓 | Lion Dance Cub / 醒獅寶寶 | Deep `MembraneSynth` lion drum + snare (`NoiseSynth` + `MembraneSynth`) + `MetalSynth` gong |
| `xylophone` | Classroom | Xylophone / 木琴與鐵琴 | Bamboo Panda / 竹林熊貓 | `PolySynth(Synth)` triangle mallet percussive decay |
| `recorder` | Classroom | Soprano Recorder / 牧童笛 | Pink Dolphin / 中華白海豚 | `PolySynth(Synth)` pure sine woodwind (`+1` octave, `C5–E6`) |
| `piano_melodica` | Classroom | Melodica & Piano / 口風琴與鋼琴 | Pineapple Bun Kid / 菠蘿包樂手 | `PolySynth(FMSynth)` warm classroom reed/keyboard |
| `guitar_bass` | Classroom | Guitar & Bass / 結他與低音 | Star Ferry Sailor / 天星小輪水手 | `PolySynth(Synth)` lowpass plucked bass (`-1` octave, `C3–E4`) |
| `guzheng` | Chinese | Guzheng / 古箏 | Junk Boat Crane / 帆船白鶴 | `PolySynth(FMSynth)` bright plucked zither with resonant release |
| `erhu` | Chinese | Erhu / 二胡 | Red Lantern Sparrow / 紅燈籠麻雀 | `PolySynth(Synth)` sawtooth -> bandpass filter -> `Tone.Vibrato` |
| `dizi` | Chinese | Bamboo Flute / 笛子 | Peak Monkey / 太平山小猴 | `PolySynth(Synth)` airy sine -> subtle `Tone.Vibrato` (`+1` octave, `C5–E6`) |

## Dynamic 1-Minute Sheet Formula & Musical Grids
- **Eighth-note step duration**: `(30 / bpm)` seconds per step.
- **Seconds per bar**: `getSecondsPerBar(bpm, timeSignature) = (30 / bpm) * stepsPerBar`.
- **1-Minute Max Bars Cap**: `getMaxBarsForOneMinute(bpm, timeSignature) = Math.max(1, Math.floor(60 / getSecondsPerBar(bpm, timeSignature)))`.
- **Meters (`TIME_SIGNATURES`)**:
  - `2/4`: `4` steps/bar (`beatGroupSize: 2`)
  - `3/4`: `6` steps/bar (`beatGroupSize: 2`)
  - `4/4`: `8` steps/bar (`beatGroupSize: 2`)
  - `5/4`: `10` steps/bar (`beatGroupSize: 2`)
  - `6/8`: `6` steps/bar (`beatGroupSize: 3`)
- **Melodic Scale Rows (top-to-bottom `0..7`)**:
  - `pentatonic`: `['E5', 'D5', 'C5', 'A4', 'G4', 'E4', 'D4', 'C4']`
  - `major`: `['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4']`

## Git Branches
- `main`: Untouched GitHub baseline
- `dev`: Active working & auto-deploy branch

## Deployment Target
- **GCP Project**: `hk-band-lab` (region `asia-east1`)
- **Artifact Registry**: `hk-band-lab`
- **Service**: Cloud Run (`--min-instances 0`, port `8080`)
- **Deployer Service Account**: `gh-deployer@hk-band-lab.iam.gserviceaccount.com`
- **CI/CD**: Keyless OIDC via `.github/workflows/deploy.yml`
