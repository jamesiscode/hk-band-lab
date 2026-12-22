import type { InstrumentId, ScaleId, StageThemeId, TimeSignatureId } from '../types/band';

export type StageId = StageThemeId;
export type PresetCategory = 'cantonese' | 'chinese' | 'western' | 'celebration';

export interface MusicPreset {
  id: string;
  title: { en: string; zh: string };
  type: 'classic' | 'creative_lab';
  category?: PresetCategory;
  categories?: PresetCategory[];
  featuredInstruments?: string[];
  timeSignature: '2/4' | '3/4' | '4/4' | '6/8';
  scale: 'pentatonic' | 'major';
  defaultBpm: number;
  recommendedStage: StageId;
  /** [4][32]: Row 0 Drum, Row 1 Rim, Row 2 Bowl, Row 3 Bell */
  duoPattern: boolean[][];
  /** 32-step transcribed melody: note name (e.g. 'C4') per step, null = rest */
  melody?: (string | null)[];
  /** Per-instrument 32-step on/off patterns for full band mode */
  fullBandPattern?: Record<string, boolean[]>;
  /** Custom 32-step melodic note arrays per instrument */
  bandMelodies?: Partial<Record<InstrumentId, (string | null)[]>>;
  /** Custom 32-step percussion row hits per instrument (0 = primary/center, 1 = secondary/rim) */
  bandPercussion?: Partial<Record<InstrumentId, Record<number, number[]>>>;
  description?: { en: string; zh: string };
}

export function getPresetCategories(preset: MusicPreset): PresetCategory[] {
  if (preset.categories && preset.categories.length > 0) {
    return preset.categories;
  }
  return preset.category ? [preset.category] : [];
}

/** Build a 32-step boolean row from a list of active step indexes. */
export const steps = (idx: number[]): boolean[] => {
  const row = new Array<boolean>(32).fill(false);
  for (const i of idx) if (i >= 0 && i < 32) row[i] = true;
  return row;
};

/** Repeat a 16-step index list across both halves of a 32-step pattern. */
const rep = (idx: number[]): number[] => [...idx, ...idx.map((i) => i + 16)];

/** Build a 4x32 duo pattern from step index arrays: drum, rim, bowl, bell. */
const duo = (drum: number[], rim: number[], bowl: number[], bell: number[]): boolean[][] => [
  steps(drum),
  steps(rim),
  steps(bowl),
  steps(bell),
];

/** Parse a 32-step melody string or array; '.' or '-' = rest. Padded/truncated to 32. */
const mel = (input: string | (string | null)[]): (string | null)[] => {
  const raw = Array.isArray(input)
    ? input
    : input.trim() === ''
      ? []
      : input.trim().split(/\s+/);
  const t = raw.map((n) => (!n || n === '.' || n === '-' ? null : n));
  while (t.length < 32) t.push(null);
  return t.slice(0, 32);
};

// Reusable rhythmic feels
const WALTZ_LIKE = duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12, 14]));
const F_MAJOR_BASS = mel('F4 . . . C4 . . . F4 . . . C4 . . . F4 . . . C4 . . . F4 . C4 . F4 . . .');

interface Spec {
  id: string;
  en: string;
  zh: string;
  category: PresetCategory;
  extraCategories?: PresetCategory[];
  ts: TimeSignatureId;
  scale: ScaleId;
  bpm: number;
  stage: StageId;
  pat: boolean[][];
  bandMelodies?: Partial<Record<InstrumentId, (string | null)[]>>;
}

/** Transcribed 32-step melodies for the classic songs (keyed by preset id). */
const MELODIES: Record<string, (string | null)[]> = {
  twinkle_star: mel('C4 C4 G4 G4 A4 A4 G4 . F4 F4 E4 E4 D4 D4 C4 . G4 G4 F4 F4 E4 E4 D4 . G4 G4 F4 F4 E4 E4 D4 .'),
  two_tigers: mel('C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4 . E4 F4 G4 . G4 A4 G4 F4 E4 . C4 . C4 G3 C4 . C4 G3 C4 .'),
  ode_to_joy: mel('E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 . D4 D4 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 . C4 .'),
  falling_rain: mel('A4 . G4 . E4 . D4 . E4 . G4 . A4 . A4 . G4 . E4 . D4 . E4 . G4 . E4 . D4 . C4 .'),
  jasmine_flower: mel('E4 . E4 G4 A4 . C5 . A4 . G4 . E4 . D4 . E4 . G4 . A4 . G4 E4 D4 . E4 D4 C4 . . .'),
  moonlight: mel('G4 G4 E4 G4 A4 . G4 . E4 E4 D4 E4 C4 . . . G4 G4 E4 G4 A4 . G4 . E4 D4 C4 D4 C4 . . .'),
  purple_bamboo: mel('E4 G4 A4 G4 E4 G4 D4 . E4 D4 C4 D4 E4 G4 A4 . E4 G4 A4 G4 E4 G4 D4 . E4 D4 C4 D4 C4 . . .'),
  pai_pai_cho: mel('G4 E4 G4 E4 G4 A4 G4 . E4 G4 A4 G4 E4 D4 C4 . G4 E4 G4 E4 G4 A4 G4 . E4 D4 C4 D4 C4 . . .'),
  flower_drum: mel('E4 E4 G4 E4 D4 C4 D4 . E4 G4 A4 G4 E4 D4 C4 . C4 D4 E4 G4 A4 G4 E4 . D4 E4 D4 C4 C4 . . .'),
  kangding: mel('G4 . G4 A4 G4 E4 G4 . E4 D4 C4 D4 E4 . . . G4 . A4 C5 A4 G4 E4 . D4 E4 D4 C4 C4 . . .'),
  plum_blossom: mel('E4 G4 E4 G4 A4 C5 A4 G4 E4 G4 E4 D4 C4 . . . G4 A4 C5 A4 G4 E4 D4 . E4 D4 C4 D4 C4 . . .'),
  london_bridge: mel('G4 A4 G4 F4 E4 F4 G4 . D4 E4 F4 . E4 F4 G4 . G4 A4 G4 F4 E4 F4 G4 . D4 . G4 . E4 C4 . .'),
  mary_lamb: mel('E4 D4 C4 D4 E4 E4 E4 . D4 D4 D4 . E4 G4 G4 . E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4 . . .'),
  jingle_bells: mel('E4 E4 E4 . E4 E4 E4 . E4 G4 C4 D4 E4 . . . F4 F4 F4 F4 F4 E4 E4 E4 E4 D4 D4 E4 D4 . G4 .'),
  row_boat: mel('C4 . C4 . C4 D4 E4 . E4 D4 E4 F4 G4 . . . C5 . G4 . E4 . C4 . G4 F4 E4 D4 C4 . . .'),
  auld_lang_syne: mel('G4 C5 . C5 C5 B4 C5 B4 A4 . A4 . G4 . . . G4 C5 . C5 C5 E5 D5 C5 D5 . E5 . C5 . . .'),
  when_the_saints: mel('. C4 E4 F4 G4 . . . . C4 E4 F4 G4 . . . . C4 E4 F4 G4 . E4 . C4 . E4 . D4 . . .'),
  five_little_ducks: mel('G4 . E4 . C4 . G4 G4 E4 . C4 . A4 . F4 D4 G4 . F4 E4 D4 . G4 . E4 . C4 . D4 E4 C4 .'),
  five_little_monkeys: mel('G4 G4 E4 . G4 G4 E4 . G4 E4 C4 . D4 F4 E4 D4 G4 G4 E4 . G4 G4 E4 . D4 D4 F4 . E4 D4 C4 .'),
  old_macdonald: mel('F4 F4 F4 C4 D4 D4 C4 . A4 . A4 . G4 G4 F4 . F4 F4 F4 C4 D4 D4 C4 . A4 . A4 . G4 G4 F4 .'),
  wheels_on_bus: mel('C4 F4 F4 F4 F4 A4 C5 A4 F4 . G4 . E4 . C4 . C4 F4 F4 F4 F4 A4 C5 A4 F4 . G4 . C4 . F4 .'),
  head_shoulders: mel('G4 . G4 A4 G4 F4 E4 . F4 G4 . . D4 E4 F4 . G4 . G4 A4 G4 F4 E4 . F4 G4 . . D4 G4 E4 C4'),
};

const classic = (s: Spec): MusicPreset => {
  const melody = MELODIES[s.id];
  const pat = s.pat.map((r) => [...r]);
  // Duo Row 3 (chime) plays exactly the melody steps.
  if (melody) pat[3] = melody.map((n) => n !== null);
  const categories = Array.from(new Set([s.category, ...(s.extraCategories ?? [])]));
  return {
    id: s.id,
    title: { en: s.en, zh: s.zh },
    type: 'classic',
    category: s.category,
    categories,
    timeSignature: s.ts as MusicPreset['timeSignature'],
    scale: s.scale,
    defaultBpm: s.bpm,
    recommendedStage: s.stage,
    duoPattern: pat,
    melody,
    ...(s.bandMelodies ? { bandMelodies: s.bandMelodies } : {}),
  };
};

const CLASSICS: Spec[] = [
  { id: 'falling_rain', en: 'Raining Heavily', zh: '落雨大', category: 'cantonese', ts: '2/4', scale: 'pentatonic', bpm: 96, stage: 'nightmarket', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12])) },
  { id: 'moonlight', en: 'Moonlight Moonlight', zh: '月光光', category: 'cantonese', ts: '4/4', scale: 'pentatonic', bpm: 88, stage: 'harbour', pat: duo(rep([0, 8]), rep([4, 12]), rep([0, 8]), rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'purple_bamboo', en: 'Purple Bamboo Melody', zh: '紫竹調', category: 'cantonese', extraCategories: ['chinese'], ts: '2/4', scale: 'pentatonic', bpm: 108, stage: 'nanlian', pat: duo(rep([0, 6, 8, 14]), rep([4, 12]), [0, 16], rep([0, 3, 4, 7, 8, 11, 12, 15])) },
  { id: 'pai_pai_cho', en: 'Sit in a Row', zh: '排排坐', category: 'cantonese', ts: '2/4', scale: 'pentatonic', bpm: 104, stage: 'nightmarket', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [8, 24], rep([0, 1, 4, 5, 8, 9, 12, 13])) },
  { id: 'flower_drum', en: 'Fengyang Flower Drum', zh: '鳳陽花鼓', category: 'chinese', extraCategories: ['celebration'], ts: '2/4', scale: 'pentatonic', bpm: 112, stage: 'shatin', pat: duo(rep([0, 2, 4, 6, 8, 10, 12, 14]), rep([1, 5, 9, 13]), [0, 16], rep([0, 4, 6, 8, 12, 14])) },
  { id: 'jasmine_flower', en: 'Jasmine Flower', zh: '茉莉花', category: 'chinese', ts: '4/4', scale: 'pentatonic', bpm: 92, stage: 'nanlian', pat: duo(rep([0, 8]), rep([4, 12]), rep([0, 8]), rep([0, 2, 3, 4, 6, 8, 10, 11, 12, 14])) },
  { id: 'kangding', en: 'Kangding Love Song', zh: '康定情歌', category: 'chinese', ts: '2/4', scale: 'pentatonic', bpm: 106, stage: 'ngongping', pat: duo(rep([0, 6, 8, 14]), rep([2, 10]), rep([0, 8]), rep([0, 2, 3, 4, 8, 10, 11, 12])) },
  { id: 'plum_blossom', en: 'Seeking Plum in Snow', zh: '踏雪尋梅', category: 'chinese', ts: '2/4', scale: 'pentatonic', bpm: 100, stage: 'ngongping', pat: duo(rep([0, 4, 8, 12]), rep([2, 10]), [0, 16], rep([0, 2, 4, 6, 7, 8, 10, 12])) },
  { id: 'two_tigers', en: 'Two Tigers', zh: '兩隻老虎', category: 'western', extraCategories: ['cantonese', 'chinese'], ts: '4/4', scale: 'major', bpm: 112, stage: 'tram', pat: duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'twinkle_star', en: 'Twinkle Twinkle Little Star', zh: '小星星', category: 'western', ts: '4/4', scale: 'major', bpm: 96, stage: 'fireworks', pat: duo(rep([0, 8]), rep([4, 12]), rep([0, 8]), rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'london_bridge', en: 'London Bridge', zh: '倫敦橋', category: 'western', ts: '4/4', scale: 'major', bpm: 104, stage: 'oceanpark', pat: duo(rep([0, 6, 8, 14]), rep([4, 12]), [0, 16], rep([0, 3, 4, 6, 8, 10, 12, 14])) },
  { id: 'mary_lamb', en: 'Mary Had a Little Lamb', zh: '瑪莉有隻小綿羊', category: 'western', ts: '4/4', scale: 'major', bpm: 100, stage: 'oceanpark', pat: duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12])) },
  { id: 'when_the_saints', en: 'When the Saints Go Marching In', zh: '聖徒行進曲', category: 'western', extraCategories: ['celebration'], ts: '4/4', scale: 'major', bpm: 112, stage: 'starferry', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'five_little_ducks', en: 'Five Little Ducks', zh: '五隻小鴨', category: 'western', ts: '4/4', scale: 'major', bpm: 104, stage: 'shatin', pat: duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'five_little_monkeys', en: 'Five Little Monkeys', zh: '五隻小猴跳上床', category: 'western', ts: '4/4', scale: 'major', bpm: 116, stage: 'oceanpark', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [0, 8, 16, 24], rep([0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14])) },
  { id: 'old_macdonald', en: 'Old MacDonald Had a Farm', zh: '王老先生有塊地', category: 'western', ts: '4/4', scale: 'major', bpm: 108, stage: 'ngongping', pat: duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 14])), bandMelodies: { guitar_bass: F_MAJOR_BASS } },
  { id: 'wheels_on_bus', en: 'The Wheels on the Bus', zh: '巴士輪子轉呀轉', category: 'western', ts: '4/4', scale: 'major', bpm: 112, stage: 'tram', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [0, 16], rep([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14])), bandMelodies: { guitar_bass: F_MAJOR_BASS } },
  { id: 'head_shoulders', en: 'Head, Shoulders, Knees and Toes', zh: '頭肩膀膝蓋腳趾', category: 'western', ts: '4/4', scale: 'major', bpm: 114, stage: 'harbour', pat: duo(rep([0, 8]), rep([4, 12]), [0, 16], rep([0, 2, 3, 4, 5, 6, 8, 9, 12, 13, 14])) },
  { id: 'ode_to_joy', en: 'Ode to Joy', zh: '快樂頌', category: 'celebration', extraCategories: ['western'], ts: '4/4', scale: 'major', bpm: 116, stage: 'fireworks', pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), [0, 16], rep([0, 2, 4, 6, 8, 10, 12, 14])) },
  { id: 'jingle_bells', en: 'Jingle Bells', zh: '鈴兒響叮噹', category: 'celebration', extraCategories: ['western'], ts: '4/4', scale: 'major', bpm: 120, stage: 'tram', pat: duo(rep([0, 8]), rep([4, 12]), [], rep([0, 2, 4, 8, 10, 12, 14])) },
  { id: 'row_boat', en: 'Row, Row, Row Your Boat', zh: '搖小船', category: 'celebration', extraCategories: ['western'], ts: '6/8', scale: 'major', bpm: 90, stage: 'starferry', pat: duo(rep([0, 6, 12]), rep([3, 9]), rep([0, 6]), rep([0, 3, 6, 8, 9, 12, 14])) },
  { id: 'auld_lang_syne', en: 'Auld Lang Syne', zh: '友誼萬歲', category: 'celebration', extraCategories: ['western'], ts: '4/4', scale: 'major', bpm: 84, stage: 'taio', pat: WALTZ_LIKE },
];

export const CLASSIC_DESC = {
  en: 'A public-domain favourite to play, remix and sing along with!',
  zh: '大家都愛唱的公共領域名曲，一起演奏、改編和合唱吧！',
};

interface LabSpec {
  id: string;
  en: string;
  zh: string;
  inst: InstrumentId[];
  tags: string[];
  ts: TimeSignatureId;
  scale: ScaleId;
  bpm: number;
  stage: StageId;
  pat: boolean[][];
  bandMelodies?: Partial<Record<InstrumentId, (string | null)[]>>;
  bandPercussion?: Partial<Record<InstrumentId, Record<number, number[]>>>;
  descEn: string;
  descZh: string;
}

const ALL_INSTRUMENTS: InstrumentId[] = [
  'woodblock', 'triangle_tambourine', 'chinese_drum', 'xylophone', 'recorder',
  'piano_melodica', 'guitar_bass', 'guzheng', 'erhu', 'dizi',
];

const MELODIC_ON_BELL: InstrumentId[] = ['xylophone', 'recorder', 'erhu', 'dizi'];

function perc(row0: number[], row1: number[] = []): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  for (const s of row0) {
    if (s >= 0 && s < 32) out[s] = [0];
  }
  for (const s of row1) {
    if (s < 0 || s >= 32) continue;
    out[s] = out[s] ? [...out[s], 1] : [1];
  }
  return out;
}

function altPerc(hits: number[]): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  hits.forEach((s, idx) => {
    if (s >= 0 && s < 32) out[s] = [idx % 2];
  });
  return out;
}

/** Derive a 32-step full band layout from a duo pattern + a list of instruments. */
export function deriveFullBand(duoPattern: boolean[][], inst: InstrumentId[]): Record<string, boolean[]> {
  const out: Record<string, boolean[]> = {};
  const merge = (a: boolean[], b: boolean[]) => a.map((v, i) => v || b[i]);
  for (const id of inst) {
    if (id === 'chinese_drum') out[id] = duoPattern[0];
    else if (id === 'woodblock') out[id] = duoPattern[1];
    else if (id === 'triangle_tambourine') out[id] = merge(duoPattern[2], duoPattern[3].map((v, i) => v && i % 4 === 2));
    else if (MELODIC_ON_BELL.includes(id)) out[id] = duoPattern[3];
    else out[id] = merge(duoPattern[0], duoPattern[2]); // guzheng, guitar_bass, piano_melodica
  }
  return out;
}

const lab = (s: LabSpec): MusicPreset => ({
  id: s.id,
  title: { en: s.en, zh: s.zh },
  type: 'creative_lab',
  featuredInstruments: s.tags,
  timeSignature: s.ts as MusicPreset['timeSignature'],
  scale: s.scale,
  defaultBpm: s.bpm,
  recommendedStage: s.stage,
  duoPattern: s.pat,
  fullBandPattern: deriveFullBand(s.pat, s.inst),
  bandMelodies: s.bandMelodies,
  bandPercussion: s.bandPercussion,
  description: { en: s.descEn, zh: s.descZh },
});

const LABS: LabSpec[] = [
  {
    id: 'lab_lingnan',
    en: 'Lingnan Tea House',
    zh: '嶺南茶座',
    inst: ['dizi', 'guzheng', 'woodblock'],
    tags: ['dizi', 'guzheng', 'woodblock'],
    ts: '4/4',
    scale: 'pentatonic',
    bpm: 94,
    stage: 'shatin',
    pat: duo(rep([0, 6, 8]), rep([4, 12, 14]), [0, 16], rep([0, 3, 4, 7, 8, 11, 12])),
    bandMelodies: {
      dizi: mel('E5 . D5 C5 A4 . G4 . E4 G4 A4 C5 D5 . . . E5 . D5 C5 A4 . C5 D5 E5 D5 C5 A4 G4 . . .'),
      guzheng: mel('C4 E4 G4 A4 C5 A4 G4 E4 C4 E4 G4 A4 D4 E4 G4 A4 C4 E4 G4 A4 C5 A4 G4 E4 D4 G4 A4 C5 G4 E4 D4 C4'),
    },
    bandPercussion: {
      woodblock: altPerc([0, 3, 4, 7, 8, 11, 12, 16, 19, 20, 23, 24, 27, 28, 30]),
    },
    descEn: 'Bamboo flute and zither sip tea with a clip-clop woodblock.',
    descZh: '笛聲配古箏，木魚輕敲，如在茶座品茗。',
  },
  {
    id: 'lab_star_ferry',
    en: 'Star Ferry Stroll',
    zh: '天星漫步',
    inst: ['piano_melodica', 'guitar_bass', 'triangle_tambourine'],
    tags: ['piano_melodica', 'guitar_bass', 'triangle_tambourine'],
    ts: '4/4',
    scale: 'major',
    bpm: 102,
    stage: 'starferry',
    pat: duo(rep([0, 6, 8, 14]), rep([4, 12]), rep([0, 8]), rep([2, 4, 7, 10, 12, 15])),
    bandMelodies: {
      piano_melodica: mel('E4 . G4 . C5 . B4 A4 G4 . E4 . F4 . D4 . E4 . G4 . A4 . G4 F4 E4 . D4 . C4 . . .'),
      guitar_bass: mel('C4 . . G4 C4 . G4 . A4 . . E4 F4 . G4 . C4 . . G4 C4 . G4 . F4 . G4 . C4 . . .'),
    },
    bandPercussion: {
      triangle_tambourine: perc([0, 2, 6, 10, 14, 16, 18, 22, 26, 30]),
    },
    descEn: 'A breezy melodica ride across the harbour.',
    descZh: '口風琴與結他，伴你乘天星小輪過海。',
  },
  {
    id: 'lab_lion_fest',
    en: 'Lion Dance Celebration',
    zh: '醒獅賀歲',
    inst: ['chinese_drum', 'woodblock', 'triangle_tambourine'],
    tags: ['chinese_drum', 'woodblock', 'triangle_tambourine'],
    ts: '2/4',
    scale: 'pentatonic',
    bpm: 118,
    stage: 'fireworks',
    pat: duo(rep([0, 1, 2, 4, 6, 8, 9, 10, 12, 14]), rep([3, 7, 11, 15]), rep([0, 8]), []),
    bandPercussion: {
      chinese_drum: perc([0, 2, 4, 8, 10, 12, 16, 18, 20, 24, 28], [1, 6, 9, 14, 17, 22, 26, 29, 30]),
      woodblock: altPerc([3, 5, 7, 11, 13, 15, 19, 21, 23, 25, 27, 31]),
      triangle_tambourine: perc([0, 4, 8, 12, 16, 20, 24, 28, 30]),
    },
    descEn: 'Thundering drums, gongs and claves for the lion dance!',
    descZh: '鼓、鑼、響板齊鳴，醒獅賀新年！',
  },
  {
    id: 'lab_bamboo',
    en: 'Bamboo Whispers',
    zh: '竹林清風',
    inst: ['dizi', 'erhu', 'xylophone'],
    tags: ['dizi', 'erhu', 'xylophone'],
    ts: '4/4',
    scale: 'pentatonic',
    bpm: 86,
    stage: 'nanlian',
    pat: duo([0, 16], [8, 24], rep([0, 8]), rep([0, 2, 5, 6, 8, 10, 13, 14])),
    bandMelodies: {
      dizi: mel('E5 . D5 . C5 . A4 . G4 . . . . . . . E5 . D5 . C5 . D5 . E5 . . . . . . .'),
      erhu: mel('. . . . . . . . G4 . A4 . C5 . A4 . G4 . . . . . . . A4 . G4 . E4 . D4 .'),
      xylophone: mel('C4 . E4 . G4 . E4 . C4 . D4 . E4 . G4 . C4 . E4 . G4 . A4 . G4 . E4 . D4 . C4 .'),
    },
    descEn: 'Flute and erhu sway like bamboo in the wind.',
    descZh: '笛子與二胡，像竹林隨風輕搖。',
  },
  {
    id: 'lab_recess',
    en: 'Classroom Recess Jam',
    zh: '小息狂想曲',
    inst: ['recorder', 'xylophone', 'triangle_tambourine'],
    tags: ['recorder', 'xylophone', 'triangle_tambourine'],
    ts: '2/4',
    scale: 'major',
    bpm: 124,
    stage: 'oceanpark',
    pat: duo(rep([0, 4, 8, 12]), rep([2, 6, 10, 14]), rep([1, 5, 9, 13]), rep([0, 1, 3, 4, 6, 8, 9, 11, 12, 14])),
    bandMelodies: {
      recorder: mel('G4 E4 G4 E4 A4 G4 E4 . F4 D4 F4 D4 G4 F4 E4 . G4 E4 G4 C5 B4 A4 G4 . F4 E4 D4 E4 C4 . . .'),
      xylophone: mel('C4 . G4 . C4 . G4 . D4 . G4 . C4 . G4 . C4 . E4 . G4 . E4 . D4 . G4 . C4 . G4 .'),
    },
    bandPercussion: {
      triangle_tambourine: perc([1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31]),
    },
    descEn: 'Bouncy recorder and xylophone playground fun!',
    descZh: '直笛、木琴與鈴鼓，小息操場玩樂時間！',
  },
  {
    id: 'lab_tram_lofi',
    en: 'Tram Bell Reverie',
    zh: '叮叮漫遊',
    inst: ['triangle_tambourine', 'piano_melodica', 'guzheng'],
    tags: ['triangle_tambourine', 'piano_melodica', 'guzheng'],
    ts: '4/4',
    scale: 'pentatonic',
    bpm: 90,
    stage: 'tram',
    pat: duo(rep([0, 10]), rep([6, 14]), rep([0, 8]), rep([2, 6, 11, 15])),
    bandPercussion: {
      triangle_tambourine: perc([0, 1, 8, 9, 16, 17, 24, 25]),
    },
    bandMelodies: {
      piano_melodica: mel('E4 . . G4 A4 . . . D4 . . E4 G4 . . . E4 . . G4 A4 . C5 . A4 . G4 . E4 . . .'),
      guzheng: mel('C4 . G4 . E4 . A4 . D4 . A4 . G4 . E4 . C4 . G4 . E4 . C5 . A4 . G4 . E4 . D4 .'),
    },
    descEn: 'Ding ding! A dreamy ride on the old tram.',
    descZh: '叮叮聲中，輕鬆漫遊舊電車。',
  },
  {
    id: 'lab_silk_wood',
    en: 'Silk & Wood Groove',
    zh: '絲竹新聲',
    inst: ['erhu', 'guzheng', 'chinese_drum'],
    tags: ['erhu', 'guzheng', 'chinese_drum'],
    ts: '2/4',
    scale: 'pentatonic',
    bpm: 116,
    stage: 'ngongping',
    pat: duo(rep([0, 3, 8, 11]), rep([4, 6, 12, 14]), [0, 16], rep([0, 2, 4, 7, 8, 10, 12, 15])),
    bandMelodies: {
      erhu: mel('A4 . G4 A4 C5 . A4 . G4 E4 D4 E4 G4 . . . A4 . C5 D5 E5 . D5 C5 A4 G4 E4 D4 C4 . . .'),
      guzheng: mel('C4 G4 C5 G4 C4 G4 C5 . D4 A4 D5 A4 G4 E4 D4 . C4 G4 C5 G4 A4 E4 A4 . G4 E4 D4 E4 C4 . G4 .'),
    },
    bandPercussion: {
      chinese_drum: perc([0, 6, 8, 14, 16, 22, 24, 28], [3, 11, 19, 26, 30]),
    },
    descEn: 'Traditional strings meet a modern groove.',
    descZh: '傳統絲竹遇上現代節奏。',
  },
  {
    id: 'lab_sunset',
    en: 'Harbour Sunset Lullaby',
    zh: '維港晚霞',
    inst: ['recorder', 'piano_melodica', 'triangle_tambourine'],
    tags: ['recorder', 'piano_melodica', 'triangle_tambourine'],
    ts: '6/8',
    scale: 'major',
    bpm: 80,
    stage: 'taio',
    pat: duo(rep([0, 6]), rep([3, 9]), rep([0, 6, 12]), rep([0, 3, 6, 9, 12])),
    bandMelodies: {
      recorder: mel('E4 . . G4 . . F4 . E4 D4 . . C4 . . E4 . . G4 . . . . . A4 . G4 F4 . . E4 .'),
      piano_melodica: mel('C4 . E4 G4 . E4 D4 . F4 G4 . F4 C4 . E4 G4 . E4 C4 . E4 G4 . . F4 . A4 D4 . G4 C4 .'),
    },
    bandPercussion: {
      triangle_tambourine: perc([0, 6, 12, 18, 24, 30]),
    },
    descEn: 'A gentle lullaby as the sun melts into the harbour.',
    descZh: '直笛、鋼琴與三角鐵，伴夕陽沉入維港。',
  },
  {
    id: 'lab_temple_funk',
    en: 'Temple Street Funk',
    zh: '廟街夜韻',
    inst: ['dizi', 'guitar_bass', 'woodblock', 'chinese_drum'],
    tags: ['dizi', 'guitar_bass', 'woodblock', 'chinese_drum'],
    ts: '4/4',
    scale: 'pentatonic',
    bpm: 108,
    stage: 'nightmarket',
    pat: duo(rep([0, 3, 6, 8, 11, 14]), rep([4, 7, 12, 15]), [0, 16], rep([2, 5, 6, 10, 13])),
    bandMelodies: {
      dizi: mel('E5 . D5 C5 . A4 C5 . . . G4 A4 C5 . . . E5 . D5 C5 . A4 G4 . E4 G4 A4 C5 D5 . C5 .'),
      guitar_bass: mel('C4 . . C4 . E4 G4 . C4 . . G4 A4 . G4 . C4 . . C4 . E4 G4 . A4 . G4 . E4 . D4 .'),
    },
    bandPercussion: {
      woodblock: altPerc([2, 4, 7, 10, 12, 15, 18, 20, 23, 26, 28, 30, 31]),
      chinese_drum: perc([0, 8, 16, 24], [3, 6, 11, 14, 19, 22, 27, 30]),
    },
    descEn: 'Funky bass under a bright bamboo flute.',
    descZh: '低音結他加笛子，廟街夜市也有 funk！',
  },
  {
    id: 'lab_grand',
    en: 'HK Grand Ensemble',
    zh: '香港大合奏',
    inst: ALL_INSTRUMENTS,
    tags: ['full_band'],
    ts: '4/4',
    scale: 'pentatonic',
    bpm: 110,
    stage: 'fireworks',
    pat: duo(rep([0, 4, 8, 10, 12]), rep([2, 6, 14]), rep([0, 8]), rep([0, 2, 3, 4, 6, 8, 10, 11, 12, 14])),
    bandMelodies: {
      dizi: mel('E5 . D5 C5 A4 . G4 . E4 G4 A4 C5 D5 . . . E5 . D5 C5 A4 . C5 D5 E5 D5 C5 A4 C5 . . .'),
      erhu: mel('C5 . A4 G4 E4 . D4 . C4 E4 G4 A4 G4 . . . C5 . A4 G4 E4 . G4 A4 C5 A4 G4 E4 G4 . . .'),
      xylophone: mel('C5 . G4 . A4 . E4 . C4 . G4 . D5 . A4 . C5 . G4 . A4 . E4 . G4 . D4 . C5 . . .'),
      recorder: mel('G4 . . . E4 . . . G4 . . . A4 . . . G4 . . . E4 . . . D4 . . . C4 . . .'),
      guzheng: mel('C4 E4 G4 A4 C5 A4 G4 E4 C4 E4 G4 A4 D4 G4 A4 D5 C4 E4 G4 A4 C5 A4 G4 E4 G4 E4 D4 E4 C4 . . .'),
      piano_melodica: mel('. . E4 . . . G4 . . . A4 . . . G4 . . . E4 . . . G4 . . . D4 . . . C4 .'),
      guitar_bass: mel('C4 . . G4 C4 . G4 . A4 . . E4 D4 . G4 . C4 . . G4 C4 . G4 . D4 . G4 . C4 . . .'),
    },
    bandPercussion: {
      chinese_drum: perc([0, 8, 16, 24], [4, 10, 12, 20, 26, 28]),
      woodblock: altPerc([2, 6, 11, 14, 18, 22, 27, 30]),
      triangle_tambourine: perc([0, 8, 16, 24, 30]),
    },
    descEn: 'All ten instruments, East meets West!',
    descZh: '十種中西樂器，一起大合奏！',
  },
];

export const MUSIC_PRESETS: MusicPreset[] = [
  ...CLASSICS.map((s) => ({ ...classic(s), description: CLASSIC_DESC })),
  ...LABS.map(lab),
];

export const CLASSIC_PRESETS = MUSIC_PRESETS.filter((p) => p.type === 'classic');
export const CREATIVE_LAB_PRESETS = MUSIC_PRESETS.filter((p) => p.type === 'creative_lab');

const BASS_ROWS = [7, 7, 5, 7];
const HK_INSTRUMENT_IDS: InstrumentId[] = [
  'chinese_drum', 'woodblock', 'triangle_tambourine', 'guitar_bass', 'guzheng',
  'piano_melodica', 'dizi', 'erhu', 'recorder', 'xylophone',
];
const PERCUSSION: InstrumentId[] = ['chinese_drum', 'woodblock', 'triangle_tambourine'];

/** Map a note name (e.g. 'A4') to the nearest row in the given scale. */
function noteToRow(note: string, scale: ScaleId): number {
  const midi = (n: string): number => {
    const m = /^([A-G])([#b]?)(-?\d+)$/.exec(n);
    if (!m) return 60;
    const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return (Number(m[3]) + 1) * 12 + base[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  const rows = scale === 'pentatonic'
    ? ['E5', 'D5', 'C5', 'A4', 'G4', 'E4', 'D4', 'C4']
    : ['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'];
  const target = midi(note);
  let best = 0;
  rows.forEach((r, i) => {
    if (Math.abs(midi(r) - target) < Math.abs(midi(rows[best]) - target)) best = i;
  });
  return best;
}

/** Convert a preset into per-track note patterns usable by BandSong (step -> pitch rows). */
export function buildTrackPatterns(
  preset: MusicPreset,
  totalSteps = 32
): Partial<Record<InstrumentId, Record<number, number[]>>> {
  const melody = preset.melody;
  const melodyInst: InstrumentId[] = preset.scale === 'pentatonic' && preset.category !== 'western'
    ? ['dizi', 'guzheng']
    : ['xylophone', 'recorder'];
  const full = preset.fullBandPattern
    ?? deriveFullBand(preset.duoPattern, ['chinese_drum', 'woodblock', 'guitar_bass', ...(melody ? melodyInst : ['xylophone', 'guzheng'] as InstrumentId[])]);

  const instrumentIds = new Set<InstrumentId>();
  if (preset.bandPercussion) {
    for (const id of Object.keys(preset.bandPercussion) as InstrumentId[]) {
      instrumentIds.add(id);
    }
  }
  if (preset.bandMelodies) {
    for (const id of Object.keys(preset.bandMelodies) as InstrumentId[]) {
      instrumentIds.add(id);
    }
  }
  for (const id of Object.keys(full) as InstrumentId[]) {
    instrumentIds.add(id);
  }

  const result: Partial<Record<InstrumentId, Record<number, number[]>>> = {};
  for (const id of instrumentIds) {
    const pattern: Record<number, number[]> = {};
    const customPerc = preset.bandPercussion?.[id];
    const customMel = preset.bandMelodies?.[id];

    if (customPerc) {
      for (let s = 0; s < totalSteps; s++) {
        const rows = customPerc[s % 32];
        if (rows && rows.length > 0) {
          pattern[s] = [...rows];
        }
      }
      result[id] = pattern;
      continue;
    }

    if (customMel) {
      for (let s = 0; s < totalSteps; s++) {
        const note = customMel[s % 32];
        if (note) {
          pattern[s] = [noteToRow(note, preset.scale)];
        }
      }
      result[id] = pattern;
      continue;
    }

    const row = full[id] ?? [];
    const isMelodic = !PERCUSSION.includes(id) && id !== 'guitar_bass';
    let hit = 0;
    for (let s = 0; s < totalSteps; s++) {
      if (melody && isMelodic) {
        const note = melody[s % 32];
        if (note) pattern[s] = [noteToRow(note, preset.scale)];
        continue;
      }
      if (!row[s % 32]) continue;
      let r: number;
      if (id === 'chinese_drum' || id === 'woodblock') r = hit % 3 === 2 ? 1 : 0;
      else if (id === 'triangle_tambourine') r = 0;
      else if (id === 'guitar_bass') r = BASS_ROWS[hit % BASS_ROWS.length];
      else r = [4, 3, 2, 3, 4, 4, 3, 3, 2, 2, 4, 5, 4, 2, 1, 2][hit % 16];
      pattern[s] = [r];
      hit++;
    }
    result[id] = pattern;
  }
  return result;
}

/** Scale rows used for gentle chord / arpeggio pulses (root, third-ish, fifth-ish). */
const CHORD_ROWS: Record<ScaleId, number[]> = {
  pentatonic: [7, 5, 4, 3],
  major: [7, 5, 4, 2],
};

/**
 * Build complementary patterns for ALL 10 instruments of a preset.
 * Bespoke preset parts (buildTrackPatterns) always win; any instrument that
 * the preset does not already play gets a tasteful companion part so that
 * inviting it to the stage during a Jukebox song sounds musical right away.
 */
export function buildAllInstrumentPatterns(
  preset: MusicPreset,
  totalSteps = 32
): Record<InstrumentId, Record<number, number[]>> {
  const base = buildTrackPatterns(preset, totalSteps);
  const result = {} as Record<InstrumentId, Record<number, number[]>>;
  const has = (id: InstrumentId): boolean =>
    !!base[id] && Object.keys(base[id] as object).length > 0;
  const duoRow = (r: number, s: number): boolean => !!preset.duoPattern[r]?.[s % 32];
  const chord = CHORD_ROWS[preset.scale];
  const melodyAt = (s: number): number | null => {
    const note = preset.melody?.[s % 32];
    return note ? noteToRow(note, preset.scale) : null;
  };

  for (const inst of HK_INSTRUMENT_IDS) {
    if (has(inst)) {
      result[inst] = base[inst] as Record<number, number[]>;
      continue;
    }
    const p: Record<number, number[]> = {};
    for (let s = 0; s < totalSteps; s++) {
      switch (inst) {
        case 'chinese_drum': {
          if (duoRow(0, s)) p[s] = [0];
          else if (duoRow(1, s)) p[s] = [1];
          break;
        }
        case 'woodblock': {
          if (duoRow(1, s)) p[s] = [0];
          else if (duoRow(0, s) && s % 8 === 4) p[s] = [1];
          break;
        }
        case 'triangle_tambourine': {
          if (s % 8 === 0) p[s] = [0];
          else if (s % 8 === 4) p[s] = [1];
          break;
        }
        case 'guitar_bass': {
          if (s % 8 === 0 || s % 8 === 4) {
            const beat = Math.floor(s / 4);
            p[s] = [BASS_ROWS[beat % BASS_ROWS.length]];
          }
          break;
        }
        case 'guzheng':
        case 'piano_melodica': {
          if (s % 4 === 0) {
            const idx = (s / 4) % chord.length;
            p[s] = [chord[inst === 'guzheng' ? idx : (chord.length - 1 - idx + chord.length) % chord.length]];
          }
          break;
        }
        default: {
          // dizi, erhu, recorder, xylophone follow the melody (or sparse highlights)
          const m = melodyAt(s);
          if (preset.melody) {
            if (m !== null) p[s] = [m];
          } else if (s % 4 === 0) {
            p[s] = [chord[(s / 4) % chord.length] - 2 >= 0 ? chord[(s / 4) % chord.length] - 2 : 0];
          }
        }
      }
    }
    result[inst] = p;
  }
  return result;
}
