import path from 'node:path';
import esbuild from 'esbuild';
import { HK_INSTRUMENTS } from '../src/data/instruments';
import type { BandSong, InstrumentId, ScaleId } from '../src/types/band';
import { getScaleNotes, transposeNoteOctave } from '../src/utils/musicMath';

interface Failure {
  scope: string;
  message: string;
}

interface TriggerRecord {
  synth: MockNode;
  args: unknown[];
}

class MockParam {
  public value: number;
  constructor(initial = 0) {
    this.value = initial;
  }
  setValueAtTime(val: number): void {
    this.value = val;
  }
  exponentialRampToValueAtTime(val: number): void {
    this.value = val;
  }
}

class MockNode {
  public readonly kind: string;
  public readonly args: unknown[];
  public readonly connectedTo: MockNode[] = [];
  public toDestinationCalled = false;
  public disposed = false;
  public mute = false;
  public volume: MockParam;
  public Q: MockParam;
  public frequency: MockParam;
  public bpm: MockParam;

  constructor(
    kind: string,
    args: unknown[],
    private readonly onCreate: (node: MockNode) => void,
    private readonly onTrigger: (synth: MockNode, args: unknown[]) => void
  ) {
    this.kind = kind;
    this.args = args;
    const firstArg = args[0];
    this.volume = new MockParam(typeof firstArg === 'number' ? firstArg : 0);
    this.Q = new MockParam(1.0);
    this.frequency = new MockParam(typeof firstArg === 'number' ? firstArg : 440);
    this.bpm = new MockParam(120);
    this.onCreate(this);
  }

  connect(target: MockNode): this {
    if (target && !this.connectedTo.includes(target)) {
      this.connectedTo.push(target);
    }
    return this;
  }

  toDestination(): this {
    this.toDestinationCalled = true;
    return this;
  }

  triggerAttackRelease(...args: unknown[]): this {
    this.onTrigger(this, args);
    return this;
  }

  triggerAttack(...args: unknown[]): this {
    this.onTrigger(this, args);
    return this;
  }

  releaseAll(): void {}

  dispose(): void {
    this.disposed = true;
  }
}

function createToneMock() {
  const nodes: MockNode[] = [];
  const triggers: TriggerRecord[] = [];
  let nowSec = 1.0;

  const onCreate = (n: MockNode) => nodes.push(n);
  const onTrigger = (synth: MockNode, args: unknown[]) => {
    triggers.push({ synth, args });
  };

  const makeFactory = (kind: string) => {
    return class extends MockNode {
      constructor(...args: unknown[]) {
        super(kind, args, onCreate, onTrigger);
      }
    };
  };

  const transport = {
    bpm: new MockParam(120),
    position: 0,
    scheduleRepeat: () => 1,
    clear: () => {},
    start: () => {},
    stop: () => {},
    cancel: () => {},
  };

  const draw = {
    schedule: (cb: () => void) => cb(),
    cancel: () => {},
  };

  const ToneMock = {
    Limiter: makeFactory('Limiter'),
    Volume: makeFactory('Volume'),
    Recorder: makeFactory('Recorder'),
    Filter: makeFactory('Filter'),
    Vibrato: makeFactory('Vibrato'),
    Freeverb: makeFactory('Freeverb'),
    MembraneSynth: makeFactory('MembraneSynth'),
    Synth: makeFactory('Synth'),
    NoiseSynth: makeFactory('NoiseSynth'),
    FMSynth: makeFactory('FMSynth'),
    PolySynth: makeFactory('PolySynth'),
    MetalSynth: makeFactory('MetalSynth'),
    start: async () => {},
    now: () => {
      nowSec += 0.05;
      return nowSec;
    },
    getTransport: () => transport,
    getDraw: () => draw,
  };

  return { ToneMock, nodes, triggers };
}

function loadAudioEngineWithMock(toneMock: unknown): {
  BandAudioEngine: new () => BandAudioEngineInspectable;
} {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const entry = path.join(rootDir, 'src', 'utils', 'audioEngine.ts');

  const bundled = esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['tone'],
  });

  const code = bundled.outputFiles[0].text;
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const customRequire = (id: string) => {
    if (id === 'tone') return toneMock;
    throw new Error(`Unexpected external require in audioEngine bundle: ${id}`);
  };

  const fn = new Function('require', 'module', 'exports', code);
  fn(customRequire, mod, mod.exports);

  return mod.exports as {
    BandAudioEngine: new () => BandAudioEngineInspectable;
  };
}

interface BandAudioEngineInspectable {
  masterVolume: MockNode | null;
  channels: Partial<Record<InstrumentId, MockNode>>;
  melodicSynths: Partial<Record<InstrumentId, MockNode>>;
  percussion: Record<string, MockNode> | null;
  unlockAudio(): Promise<void>;
  updateLiveSong(song: BandSong): void;
  previewNote(
    instrumentId: InstrumentId,
    rowIndex: number,
    scale: ScaleId
  ): Promise<void>;
  getOctaveShift(instrumentId: InstrumentId): number;
  getNoteDuration(instrumentId: InstrumentId): string;
  stop(): void;
  dispose(): void;
}

function volumePercentToDb(percent: number): number {
  const clamped = Math.max(0, Math.min(100, percent));
  if (clamped <= 0) return -60;
  return 20 * Math.log10(Math.pow(clamped / 100, 1.4));
}

function isPositiveDuration(dur: unknown): boolean {
  if (typeof dur === 'number') return Number.isFinite(dur) && dur > 0;
  if (typeof dur !== 'string') return false;
  const trimmed = dur.trim();
  if (/^\d+n\.?$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10) > 0;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0;
}

function traceGraph(start: MockNode): {
  pathNodes: MockNode[];
  reaches: (target: MockNode) => boolean;
} {
  const visited = new Set<MockNode>();
  const pathNodes: MockNode[] = [];
  const queue: MockNode[] = [start];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    pathNodes.push(cur);
    for (const next of cur.connectedTo) {
      queue.push(next);
    }
  }

  return {
    pathNodes,
    reaches: (target: MockNode) => visited.has(target),
  };
}

function createQuietMutedTestSong(): BandSong {
  const tracks = {} as BandSong['tracks'];
  for (const inst of HK_INSTRUMENTS) {
    tracks[inst.id] = {
      enabled: true,
      muted: true,
      solo: false,
      volume: 10,
      pattern: {},
    };
  }
  return {
    id: 'audit-test-song',
    titleEn: 'Audit',
    titleZh: 'Audit',
    bpm: 112,
    timeSignature: '4/4',
    scale: 'pentatonic',
    bars: 1,
    totalSteps: 8,
    masterVolume: 85,
    tracks,
  };
}

async function runAudit(): Promise<number> {
  const failures: Failure[] = [];
  const passes: string[] = [];

  const fail = (scope: string, message: string) => {
    failures.push({ scope, message });
  };
  const pass = (msg: string) => {
    passes.push(msg);
  };

  if (HK_INSTRUMENTS.length !== 10) {
    fail(
      'HK_INSTRUMENTS',
      `Expected 10 instruments, found ${HK_INSTRUMENTS.length}`
    );
  } else {
    pass('HK_INSTRUMENTS defines all 10 instruments');
  }

  const { ToneMock, nodes, triggers } = createToneMock();
  const { BandAudioEngine } = loadAudioEngineWithMock(ToneMock);
  const engine = new BandAudioEngine();
  await engine.unlockAudio();

  // 1. Master -> Limiter(-1) -> Destination check
  const limiters = nodes.filter((n) => n.kind === 'Limiter');
  const master = engine.masterVolume;

  if (limiters.length === 0) {
    fail('Master/Limiter', 'No Tone.Limiter node created in BandAudioEngine');
  } else {
    const primaryLimiter = limiters[0];
    const threshold = primaryLimiter.args[0];
    if (threshold !== -1 || !primaryLimiter.toDestinationCalled) {
      fail(
        'Master/Limiter',
        `Expected Tone.Limiter(-1).toDestination(), found threshold=${String(threshold)}, toDestination=${primaryLimiter.toDestinationCalled}`
      );
    } else if (!master || !traceGraph(master).reaches(primaryLimiter)) {
      fail(
        'Master/Limiter',
        'masterVolume does not connect to the -1 dB Tone.Limiter'
      );
    } else {
      pass('Master volume routes directly to Tone.Limiter(-1).toDestination()');
    }
  }

  // 2. Verify all 10 channels connect to master & previewNote enforces >= 60% channel floor
  const minPreviewDb = volumePercentToDb(60);
  engine.updateLiveSong(createQuietMutedTestSong());

  for (const inst of HK_INSTRUMENTS) {
    const chan = engine.channels[inst.id];
    if (!chan) {
      fail(inst.id, `Missing Tone.Volume channel for "${inst.id}"`);
      continue;
    }
    if (!master || !traceGraph(chan).reaches(master)) {
      fail(inst.id, `Channel "${inst.id}" does not connect to masterVolume`);
    }
  }

  // 3. Audit all 10 instruments (percussion rows 0/1/2 + melodic synths)
  for (const inst of HK_INSTRUMENTS) {
    const chan = engine.channels[inst.id];
    if (!chan) continue;

    if (inst.isPercussion) {
      if (!engine.percussion) {
        fail(inst.id, 'engine.percussion is null after unlockAudio()');
        continue;
      }
      if (!inst.drumRows || inst.drumRows.length < 3) {
        fail(inst.id, `Expected 3 drumRows for "${inst.id}"`);
        continue;
      }

      for (const rowIndex of [0, 1, 2]) {
        const rowDef = inst.drumRows[rowIndex];
        const beforeCount = triggers.length;
        await engine.previewNote(inst.id, rowIndex, 'pentatonic');
        const newTriggers = triggers.slice(beforeCount);

        // Verify preview channel floor >= 60%
        if (chan.mute || chan.volume.value < minPreviewDb - 0.001) {
          fail(
            `${inst.id}[row ${rowIndex}]`,
            `previewNote channel audibility failed: mute=${chan.mute}, vol=${chan.volume.value.toFixed(2)} dB (min ${minPreviewDb.toFixed(2)} dB)`
          );
        }

        if (newTriggers.length === 0) {
          fail(
            `${inst.id}[row ${rowIndex}]`,
            `Row ${rowIndex} (${rowDef.labelEn}) did not trigger any voice in triggerPercussionRow`
          );
          continue;
        }

        for (const rec of newTriggers) {
          const { synth, args } = rec;
          const isRegistered = Object.values(engine.percussion).includes(synth);
          if (!isRegistered) {
            fail(
              `${inst.id}[row ${rowIndex}]`,
              `Triggered synth (${synth.kind}) is not registered in this.percussion`
            );
          }

          const isNoise = synth.kind === 'NoiseSynth';
          const durationArg = isNoise ? args[0] : args[1];
          const velocityArg = isNoise ? args[2] : args[3];
          const velocity = typeof velocityArg === 'number' ? velocityArg : NaN;

          if (!isPositiveDuration(durationArg)) {
            fail(
              `${inst.id}[row ${rowIndex}]`,
              `Invalid or zero duration "${String(durationArg)}" on ${synth.kind}`
            );
          }
          if (!Number.isFinite(velocity) || velocity <= 0 || velocity > 1) {
            fail(
              `${inst.id}[row ${rowIndex}]`,
              `Invalid or quiet velocity "${String(velocityArg)}" on ${synth.kind}`
            );
          }

          const trace = traceGraph(synth);
          if (!trace.reaches(chan)) {
            fail(
              `${inst.id}[row ${rowIndex}]`,
              `Voice (${synth.kind}) does not route into channel "${inst.id}"`
            );
          }

          const upstreamTrims = trace.pathNodes.filter(
            (n) => n.kind === 'Volume' && n !== chan && n !== master
          );

          if (upstreamTrims.length === 0) {
            fail(
              `${inst.id}[row ${rowIndex}]`,
              `Voice (${synth.kind}) has no dedicated trim Tone.Volume node`
            );
          } else {
            for (const trim of upstreamTrims) {
              const db = trim.volume.value;
              if (db < -5) {
                fail(
                  `${inst.id}[row ${rowIndex}]`,
                  `Percussion trim (${db} dB) is attenuated lower than -5 dB`
                );
              } else if (db < -4 || db > 0) {
                fail(
                  `${inst.id}[row ${rowIndex}]`,
                  `Percussion trim (${db} dB) is outside calibrated 0 dB to -4 dB range`
                );
              }
            }
          }

          // Specific verification for triangle_tambourine row 2 (Hand Clap)
          if (inst.id === 'triangle_tambourine' && rowIndex === 2) {
            const opts = synth.args[0] as
              | { noise?: { type?: string }; envelope?: { decay?: number } }
              | undefined;
            const noiseType = opts?.noise?.type;
            const filterNode = trace.pathNodes.find((n) => n.kind === 'Filter');
            const filterHz = filterNode ? Number(filterNode.args[0]) : NaN;
            const trimDb = upstreamTrims[0]?.volume.value ?? NaN;

            if (synth.kind !== 'NoiseSynth' || noiseType !== 'white') {
              fail(
                'HandClap',
                `Expected NoiseSynth with white noise, found ${synth.kind} (${noiseType ?? 'none'})`
              );
            }
            if (
              !filterNode ||
              filterHz !== 1100 ||
              filterNode.Q.value > 1.5
            ) {
              fail(
                'HandClap',
                `Expected clapFilter at 1100 Hz with Q <= 1.5, found ${filterHz} Hz Q=${filterNode?.Q.value}`
              );
            }
            if (trimDb !== 0) {
              fail('HandClap', `Expected clapTrim at 0 dB, found ${trimDb} dB`);
            }
            if (durationArg !== '8n' || velocity < 0.9) {
              fail(
                'HandClap',
                `Expected handClap trigger ('8n', t, 0.95), found dur=${String(durationArg)}, vel=${velocity}`
              );
            }
          }

          // Specific verification for woodblock row 2 (Claves)
          if (inst.id === 'woodblock' && rowIndex === 2) {
            const opts = synth.args[0] as
              | {
                  oscillator?: { type?: string };
                  envelope?: {
                    attack?: number;
                    decay?: number;
                    sustain?: number;
                    release?: number;
                  };
                }
              | undefined;
            const oscType = opts?.oscillator?.type;
            const env = opts?.envelope;
            const claveFilters = trace.pathNodes.filter(
              (n) => n.kind === 'Filter'
            );
            const hasBandpass = claveFilters.some(
              (f) => String(f.args[1]) === 'bandpass'
            );
            const trimDb = upstreamTrims[0]?.volume.value ?? NaN;
            const noteArg = args[0];

            if (synth.kind !== 'Synth' || oscType !== 'sine') {
              fail(
                'Claves',
                `Expected Synth with sine oscillator, found ${synth.kind} (${oscType ?? 'none'})`
              );
            }
            if (
              !env ||
              env.attack !== 0.001 ||
              env.decay !== 0.08 ||
              env.sustain !== 0 ||
              env.release !== 0.04
            ) {
              fail(
                'Claves',
                `Expected snappy hardwood envelope {0.001, 0.08, 0, 0.04}, found ${JSON.stringify(env)}`
              );
            }
            if (hasBandpass) {
              fail(
                'Claves',
                'Claves still routes through a restrictive bandpass filter'
              );
            }
            for (const flt of claveFilters) {
              const hz = Number(flt.args[0]);
              const type = String(flt.args[1]);
              if (type !== 'highpass' || hz !== 1200 || flt.Q.value > 1.0) {
                fail(
                  'Claves',
                  `Expected clean highpass filter at 1200 Hz (Q <= 1.0), found ${type} @ ${hz} Hz Q=${flt.Q.value}`
                );
              }
            }
            if (trimDb !== -2) {
              fail('Claves', `Expected woodblockTrim at -2 dB, found ${trimDb} dB`);
            }
            if (
              (noteArg !== 'D6' && noteArg !== 'E6') ||
              durationArg !== '16n' ||
              velocity < 0.9
            ) {
              fail(
                'Claves',
                `Expected Claves trigger ('D6'|'E6', '16n', t, >=0.9), found note=${String(noteArg)}, dur=${String(durationArg)}, vel=${velocity}`
              );
            }
          }

          const trimStr = upstreamTrims
            .map((t) => `${t.volume.value} dB`)
            .join(', ');
          pass(
            `${inst.id} row ${rowIndex} (${rowDef.labelEn}): ${synth.kind}, dur=${String(durationArg)}, vel=${velocity}, trim=[${trimStr}] -> channel -> master -> limiter`
          );
        }
      }
    } else {
      // Melodic instrument
      const synth = engine.melodicSynths[inst.id];
      if (!synth) {
        fail(
          inst.id,
          `Melodic synth for "${inst.id}" is null or unregistered in melodicSynths`
        );
        continue;
      }

      const trace = traceGraph(synth);
      if (!trace.reaches(chan)) {
        fail(
          inst.id,
          `Melodic synth (${synth.kind}) does not route to channel "${inst.id}"`
        );
      }

      const trims = trace.pathNodes.filter(
        (n) => n.kind === 'Volume' && n !== chan && n !== master
      );
      const maxMelodicDb = inst.id === 'guitar_bass' ? 6 : 0;
      for (const trim of trims) {
        const db = trim.volume.value;
        if (db < -5 || db > maxMelodicDb) {
          fail(
            inst.id,
            `Melodic trim (${db} dB) is outside [-5, ${maxMelodicDb}] dB range`
          );
        }
      }

      // Specific verification for guitar_bass (+6 dB trim, 2200 Hz lowpass, fuller envelope)
      if (inst.id === 'guitar_bass') {
        const hasBassBoost = trims.some((t) => t.volume.value === 6);
        if (!hasBassBoost) {
          const foundDbs = trims.map((t) => `${t.volume.value} dB`).join(', ') || 'none';
          fail(
            'GuitarBass',
            `Expected +6 dB bassTrim compensation, found [${foundDbs}]`
          );
        }

        const bassLp = trace.pathNodes.find(
          (n) =>
            n.kind === 'Filter' &&
            Number(n.args[0]) === 2200 &&
            String(n.args[1]) === 'lowpass'
        );
        if (!bassLp) {
          fail(
            'GuitarBass',
            'Expected 2200 Hz lowpass bassFilter in guitar_bass signal chain'
          );
        }

        const polyOpts = synth.args[1] as
          | {
              envelope?: {
                attack?: number;
                decay?: number;
                sustain?: number;
                release?: number;
              };
            }
          | undefined;
        const env = polyOpts?.envelope;
        if (
          !env ||
          env.attack !== 0.004 ||
          env.decay !== 0.45 ||
          env.sustain !== 0.5 ||
          env.release !== 0.3
        ) {
          fail(
            'GuitarBass',
            `Expected guitarBass envelope {0.004, 0.45, 0.5, 0.3}, found ${JSON.stringify(env)}`
          );
        }
      }

      const shift = engine.getOctaveShift(inst.id);
      if (!Number.isInteger(shift) || shift < -2 || shift > 2) {
        fail(inst.id, `Invalid octave shift ${shift} for "${inst.id}"`);
      }

      const dur = engine.getNoteDuration(inst.id);
      if (!isPositiveDuration(dur)) {
        fail(inst.id, `Invalid or zero note duration "${dur}" for "${inst.id}"`);
      }

      // Test previewNote across both scales
      for (const scale of ['pentatonic', 'major'] as ScaleId[]) {
        const scaleNotes = getScaleNotes(scale);
        const beforeCount = triggers.length;
        await engine.previewNote(inst.id, 0, scale);
        const newTriggers = triggers.slice(beforeCount);

        if (chan.mute || chan.volume.value < minPreviewDb - 0.001) {
          fail(
            inst.id,
            `previewNote channel audibility failed on ${scale}: mute=${chan.mute}, vol=${chan.volume.value.toFixed(2)} dB`
          );
        }

        if (newTriggers.length === 0) {
          fail(inst.id, `previewNote(${inst.id}, 0, ${scale}) did not trigger synth`);
          continue;
        }

        const [notesArg, durArg, , velArg] = newTriggers[0].args;
        const expectedNote = transposeNoteOctave(scaleNotes[0], shift);
        const triggeredNotes = Array.isArray(notesArg) ? notesArg : [notesArg];
        if (!triggeredNotes.includes(expectedNote)) {
          fail(
            inst.id,
            `Expected transposed note "${expectedNote}" on ${scale}, got ${JSON.stringify(triggeredNotes)}`
          );
        }
        if (!isPositiveDuration(durArg)) {
          fail(inst.id, `Invalid runtime duration "${String(durArg)}"`);
        }
        const vel = typeof velArg === 'number' ? velArg : NaN;
        if (!Number.isFinite(vel) || vel <= 0 || vel > 1) {
          fail(inst.id, `Invalid runtime velocity "${String(velArg)}"`);
        }
      }

      const trimStr =
        trims.length > 0
          ? trims.map((t) => `${t.volume.value} dB`).join(', ')
          : '0 dB';
      pass(
        `${inst.id} (${inst.nameEn}): ${synth.kind}, octaveShift=${shift}, dur=${dur}, trim=[${trimStr}] -> channel -> master -> limiter`
      );
    }
  }

  // 4. Mobile Speaker Acoustic Safety: check all Filter cutoffs & NoiseSynth Q
  const allFilters = nodes.filter((n) => n.kind === 'Filter');
  const noiseSynths = nodes.filter((n) => n.kind === 'NoiseSynth');

  for (const flt of allFilters) {
    const cutoffHz = Number(flt.args[0]);
    const filterType = String(flt.args[1] ?? 'unknown');
    if (!Number.isFinite(cutoffHz) || cutoffHz < 100 || cutoffHz > 5000) {
      fail(
        'MobileAcousticSafety',
        `Filter (${filterType}) cutoff ${cutoffHz} Hz is outside safe mobile speaker range [100 Hz, 5000 Hz]`
      );
    } else {
      pass(
        `Filter (${filterType}): cutoff=${cutoffHz} Hz (safe 100-5000 Hz), Q=${flt.Q.value}`
      );
    }

    const fedByNoise = noiseSynths.some((ns) => traceGraph(ns).reaches(flt));
    if (fedByNoise && flt.Q.value > 1.5) {
      fail(
        'MobileAcousticSafety',
        `NoiseSynth filter (${filterType} @ ${cutoffHz} Hz) has narrow Q=${flt.Q.value} > 1.5`
      );
    }
  }

  engine.dispose();

  console.log('=== HK Band Lab Audio Audit ===');
  for (const p of passes) {
    console.log(`  [PASS] ${p}`);
  }
  if (failures.length > 0) {
    console.error('\n=== Audit Failures ===');
    for (const f of failures) {
      console.error(`  [FAIL] (${f.scope}) ${f.message}`);
    }
    console.error(
      `\nResult: FAILED (${failures.length} failure(s), ${passes.length} check(s) passed)`
    );
    return 1;
  }

  console.log(
    `\nResult: PASSED (${passes.length} check(s) verified, 0 failures)`
  );
  return 0;
}

runAudit()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error('Audio audit crashed:', err);
    process.exitCode = 1;
  });
