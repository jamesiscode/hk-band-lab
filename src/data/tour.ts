import type { BandSong, InstrumentId, ScaleId, StageThemeId } from '../types/band';
import { getEffectiveTotalSteps } from '../utils/musicMath';
import {
  loadClassicSongsPlayed,
  loadUnlockedLocales,
  saveClassicSongsPlayed,
  saveUnlockedLocales,
} from './locales';

export const MISSIONS_STORAGE_KEY = 'hk_band_lab_missions_v2';

export const CHINESE_INSTRUMENTS: readonly InstrumentId[] = [
  'chinese_drum',
  'woodblock',
  'guzheng',
  'erhu',
  'dizi',
];

export const WESTERN_INSTRUMENTS: readonly InstrumentId[] = [
  'triangle_tambourine',
  'xylophone',
  'recorder',
  'piano_melodica',
  'guitar_bass',
];

export type MissionLevel = 'easy' | 'medium' | 'hard';

/** UI element that the Live Coach asks the student to tap next. */
export type HighlightTarget =
  | 'settings'
  | 'jukebox'
  | 'play'
  | 'stepper'
  | 'record'
  | 'share'
  | InstrumentId;

export interface MissionEvalContext {
  song: BandSong;
  selectedInstrument: InstrumentId;
  /** Jukebox preset currently loaded (null when building a custom beat). */
  presetId: string | null;
  presetType: 'classic' | 'creative_lab' | null;
  presetCategory: string | null;
  /** Instruments invited from the dock since the last Jukebox load. */
  extraInvites: number;
  /** Notes toggled on since the last Jukebox load. */
  notesToggledSincePreset: number;
  /** True once the student pressed Play after the other steps were done. */
  playLatched: boolean;
  /** True once the student saved a recording or opened the Share QR for this mission. */
  producedThisMission: boolean;
}

export interface MissionStepDef {
  id: string;
  /** 'play' steps are latched by the shell when Play is pressed after earlier steps are done. */
  kind?: 'play' | 'check';
  en: string;
  zh: string;
  highlight?: HighlightTarget;
  check: (ctx: MissionEvalContext) => boolean;
  /** Extra requirement that must hold at the moment Play is pressed. */
  playReq?: (ctx: MissionEvalContext) => boolean;
}

export interface ExampleNote {
  id: InstrumentId;
  row: number;
  /** Delay from start of demo in ms. */
  at: number;
}

export interface MissionDef {
  id: string;
  level: MissionLevel;
  number: number;
  emoji: string;
  titleEn: string;
  titleZh: string;
  steps: MissionStepDef[];
  exampleScale: ScaleId;
  exampleNotes: ExampleNote[];
}

export interface LevelDef {
  id: MissionLevel;
  emoji: string;
  nameEn: string;
  nameZh: string;
  ageEn: string;
  ageZh: string;
  stageId: StageThemeId;
  trophyEmoji: string;
  trophyEn: string;
  trophyZh: string;
}

export const MISSION_LEVELS: readonly LevelDef[] = [
  {
    id: 'easy',
    emoji: '🌱',
    nameEn: 'Easy',
    nameZh: '初級',
    ageEn: 'Ages 5-7',
    ageZh: '5-7 歲',
    stageId: 'nightmarket',
    trophyEmoji: '🥉',
    trophyEn: 'Easy Explorer Trophy',
    trophyZh: '初級探索家獎盃',
  },
  {
    id: 'medium',
    emoji: '🌿',
    nameEn: 'Medium',
    nameZh: '中級',
    ageEn: 'Ages 7-9',
    ageZh: '7-9 歲',
    stageId: 'tram',
    trophyEmoji: '🥈',
    trophyEn: 'Medium Builder Trophy',
    trophyZh: '中級建構師獎盃',
  },
  {
    id: 'hard',
    emoji: '🌳',
    nameEn: 'Hard',
    nameZh: '高級',
    ageEn: 'Ages 9-12',
    ageZh: '9-12 歲',
    stageId: 'fireworks',
    trophyEmoji: '🏆',
    trophyEn: 'Grand Maestro Trophy',
    trophyZh: '大指揮家獎盃',
  },
];

export const LEVEL_BY_ID: Record<MissionLevel, LevelDef> = {
  easy: MISSION_LEVELS[0],
  medium: MISSION_LEVELS[1],
  hard: MISSION_LEVELS[2],
};

export function getLevelForStage(stageId: StageThemeId): LevelDef | undefined {
  return MISSION_LEVELS.find((l) => l.stageId === stageId);
}

// ---------- evaluation helpers ----------

export function countInstrumentNotes(song: BandSong, id: InstrumentId): number {
  const track = song.tracks[id];
  if (!track || !track.enabled) return 0;
  return Object.values(track.pattern).reduce((sum, rows) => sum + rows.length, 0);
}

export function countRowHits(song: BandSong, id: InstrumentId, rows: number[]): number {
  const track = song.tracks[id];
  if (!track || !track.enabled) return 0;
  return Object.values(track.pattern).reduce(
    (sum, r) => sum + r.filter((x) => rows.includes(x)).length,
    0
  );
}

export function getEnabledInstrumentCount(song: BandSong): number {
  return (Object.keys(song.tracks) as InstrumentId[]).filter(
    (id) => song.tracks[id].enabled
  ).length;
}

export function getActiveInstrumentsWithNotesCount(song: BandSong): number {
  return (Object.keys(song.tracks) as InstrumentId[]).filter(
    (id) => countInstrumentNotes(song, id) > 0
  ).length;
}

const isOn = (c: MissionEvalContext, id: InstrumentId): boolean =>
  c.song.tracks[id].enabled;
const notes = (c: MissionEvalContext, id: InstrumentId): number =>
  countInstrumentNotes(c.song, id);
const totalNotes = (c: MissionEvalContext): number =>
  (Object.keys(c.song.tracks) as InstrumentId[]).reduce(
    (s, id) => s + countInstrumentNotes(c.song, id),
    0
  );
const stepsOf = (c: MissionEvalContext): number => getEffectiveTotalSteps(c.song);
const withNotes = (c: MissionEvalContext): number =>
  getActiveInstrumentsWithNotesCount(c.song);
const enabledN = (c: MissionEvalContext): number => getEnabledInstrumentCount(c.song);

function step(
  id: string,
  en: string,
  zh: string,
  check: (c: MissionEvalContext) => boolean,
  highlight?: HighlightTarget
): MissionStepDef {
  return { id, kind: 'check', en, zh, check, highlight };
}

function playStep(
  en = 'Press Play and listen!',
  zh = '按下播放，聽聽看！',
  playReq?: (c: MissionEvalContext) => boolean
): MissionStepDef {
  return {
    id: 'play',
    kind: 'play',
    en,
    zh,
    highlight: 'play',
    check: (c) => c.playLatched,
    playReq,
  };
}

const n = (id: InstrumentId, row: number, at: number): ExampleNote => ({ id, row, at });
const drumDemo: ExampleNote[] = [n('chinese_drum', 0, 0), n('chinese_drum', 0, 450), n('chinese_drum', 1, 900), n('chinese_drum', 0, 1350)];
const melodyDemo = (id: InstrumentId): ExampleNote[] =>
  [4, 3, 2, 4, 1, 2].map((row, i) => n(id, row, i * 380));

function mission(
  level: MissionLevel,
  number: number,
  id: string,
  emoji: string,
  titleEn: string,
  titleZh: string,
  steps: MissionStepDef[],
  exampleNotes: ExampleNote[],
  exampleScale: ScaleId = 'pentatonic'
): MissionDef {
  return { id, level, number, emoji, titleEn, titleZh, steps, exampleNotes, exampleScale };
}

const E = (
  num: number, id: string, emoji: string, tEn: string, tZh: string,
  steps: MissionStepDef[], demo: ExampleNote[]
) => mission('easy', num, id, emoji, tEn, tZh, steps, demo);
const M = (
  num: number, id: string, emoji: string, tEn: string, tZh: string,
  steps: MissionStepDef[], demo: ExampleNote[], scale: ScaleId = 'pentatonic'
) => mission('medium', num, id, emoji, tEn, tZh, steps, demo, scale);
const H = (
  num: number, id: string, emoji: string, tEn: string, tZh: string,
  steps: MissionStepDef[], demo: ExampleNote[], scale: ScaleId = 'pentatonic'
) => mission('hard', num, id, emoji, tEn, tZh, steps, demo, scale);

export const MISSIONS: readonly MissionDef[] = [
  // ---------------- EASY (Ages 5-7) ----------------
  E(1, 'e1_first_sound', '🥁', 'My First Sound', '我的第一個聲音', [
    step('s1', 'Tap the Lion Big Drum on the dock', '點一下中國大鼓', (c) => isOn(c, 'chinese_drum') && c.selectedInstrument === 'chinese_drum', 'chinese_drum'),
    step('s2', 'Add 2 or more drum hits on the sheet', '在樂譜上加 2 下或以上鼓聲', (c) => notes(c, 'chinese_drum') >= 2),
    playStep(),
  ], drumDemo),
  E(2, 'e2_lion_pulse', '🦁', "The Lion's Pulse", '醒獅心跳', [
    step('s1', 'Tap the Lion Big Drum on the dock', '點一下中國大鼓', (c) => isOn(c, 'chinese_drum') && c.selectedInstrument === 'chinese_drum', 'chinese_drum'),
    step('s2', 'Add 4 or more hits on the Lion Big Drum row (top row)', '在大鼓（最上面一行）加 4 下或以上', (c) => countRowHits(c.song, 'chinese_drum', [0]) >= 4),
    playStep(),
  ], drumDemo),
  E(3, 'e3_woodblock', '🐢', 'Woodblock Tap', '木魚敲敲', [
    step('s1', 'Invite the Woodblock Turtle to the stage', '邀請木魚小龜上台', (c) => isOn(c, 'woodblock'), 'woodblock'),
    step('s2', 'Add 4 or more woodblock hits', '加 4 下或以上木魚聲', (c) => notes(c, 'woodblock') >= 4),
    playStep(),
  ], [n('woodblock', 0, 0), n('woodblock', 0, 400), n('woodblock', 1, 800), n('woodblock', 0, 1200)]),
  E(4, 'e4_guzheng_friend', '🎶', 'Guzheng Friend', '古箏朋友', [
    step('s1', 'Invite the Guzheng friend to the stage', '邀請古箏朋友上台', (c) => isOn(c, 'guzheng'), 'guzheng'),
    step('s2', 'Add 4 or more guzheng notes', '加 4 個或以上古箏音符', (c) => notes(c, 'guzheng') >= 4),
    playStep(),
  ], melodyDemo('guzheng')),
  E(5, 'e5_sparkle_shake', '✨', 'Sparkle & Shake', '閃閃搖搖', [
    step('s1', 'Invite the Triangle & Tambourine friend', '邀請三角鐵鈴鼓朋友上台', (c) => isOn(c, 'triangle_tambourine'), 'triangle_tambourine'),
    step('s2', 'Add 2+ Triangle (top row) and 2+ Tambourine (second row)', '加 2 下或以上三角鐵（第一行）和 2 下或以上鈴鼓（第二行）', (c) => countRowHits(c.song, 'triangle_tambourine', [0]) >= 2 && countRowHits(c.song, 'triangle_tambourine', [1]) >= 2),
    playStep(),
  ], [n('triangle_tambourine', 0, 0), n('triangle_tambourine', 1, 400), n('triangle_tambourine', 0, 800), n('triangle_tambourine', 1, 1200)]),
  E(6, 'e6_mini_band', '🎪', 'Mini Band', '迷你樂隊', [
    step('s1', 'Have 3 or more friends on stage', '讓 3 位或以上朋友上台', (c) => enabledN(c) >= 3, 'woodblock'),
    step('s2', 'Give every friend on stage at least 2 notes', '讓台上每位朋友都有至少 2 個音符', (c) => enabledN(c) >= 3 && (Object.keys(c.song.tracks) as InstrumentId[]).every((id) => !c.song.tracks[id].enabled || countInstrumentNotes(c.song, id) >= 2)),
    playStep(),
  ], [n('chinese_drum', 0, 0), n('guzheng', 3, 0), n('woodblock', 0, 450), n('guzheng', 2, 450), n('chinese_drum', 1, 900), n('guzheng', 4, 900)]),
  E(7, 'e7_jukebox_join', '🎵', 'Jukebox Join', '點唱機加入', [
    step('s1', 'Open the Jukebox and load a Classic song', '打開點唱機並載入一首經典歌曲', (c) => c.presetType === 'classic', 'jukebox'),
    step('s2', 'Tap a dimmed friend on the dock to invite them', '點一下變暗的朋友，邀請他加入', (c) => c.extraInvites >= 1, 'triangle_tambourine'),
    playStep('Press Play to hear them join!', '按播放，聽聽他們加入！'),
  ], [n('xylophone', 4, 0), n('xylophone', 3, 350), n('xylophone', 2, 700), n('triangle_tambourine', 0, 700)]),

  // ---------------- MEDIUM (Ages 7-9) ----------------
  M(1, 'm1_longer_sheet', '📏', 'Longer Sheet', '加長樂譜', [
    step('s1', 'Tap +4 until the sheet has 16 or more steps', '按 +4，把樂譜加到 16 步或以上', (c) => stepsOf(c) >= 16, 'stepper'),
    step('s2', 'Add 6 or more notes in total', '一共加 6 個或以上音符', (c) => totalNotes(c) >= 6),
    playStep(),
  ], melodyDemo('xylophone')),
  M(2, 'm2_march_2_4', '🎺', 'March in 2/4', '二拍進行曲', [
    step('s1', 'Open Settings and set Time Signature to 2/4', '打開設定，把拍子改為 2/4', (c) => c.song.timeSignature === '2/4', 'settings'),
    step('s2', 'Add 4+ Drum hits and 4+ Woodblock hits', '加 4 下或以上大鼓和 4 下或以上木魚', (c) => notes(c, 'chinese_drum') >= 4 && notes(c, 'woodblock') >= 4, 'woodblock'),
    playStep(),
  ], [n('chinese_drum', 0, 0), n('woodblock', 0, 300), n('chinese_drum', 0, 600), n('woodblock', 0, 900), n('chinese_drum', 1, 1200), n('woodblock', 0, 1500)]),
  M(3, 'm3_bamboo_silk', '🎋', 'Bamboo & Silk', '絲竹合奏', [
    step('s1', 'Invite the Dizi and the Erhu to the stage', '邀請笛子和二胡上台', (c) => isOn(c, 'dizi') && isOn(c, 'erhu'), 'dizi'),
    step('s2', 'Add 4+ notes on each of them', '兩位各加 4 個或以上音符', (c) => notes(c, 'dizi') >= 4 && notes(c, 'erhu') >= 4),
    playStep(),
  ], [...melodyDemo('dizi'), ...melodyDemo('erhu').map((x) => ({ ...x, at: x.at + 190 }))]),
  M(4, 'm4_lingnan_pentatonic', '🏮', 'Lingnan Pentatonic', '嶺南五聲音階', [
    step('s1', 'Open Settings and make sure the Scale is Pentatonic', '打開設定，確保音階是五聲音階', (c) => c.song.scale === 'pentatonic', 'settings'),
    step('s2', 'Add 6 or more notes on the Guzheng', '在古箏加 6 個或以上音符', (c) => notes(c, 'guzheng') >= 6, 'guzheng'),
    playStep(),
  ], melodyDemo('guzheng')),
  M(5, 'm5_east_west', '🌏', 'East Meets West', '中西合璧', [
    step('s1', 'Put 1+ Chinese and 1+ Western friend on stage', '讓 1 位或以上中樂器和 1 位或以上西樂器上台', (c) => CHINESE_INSTRUMENTS.some((i) => isOn(c, i)) && WESTERN_INSTRUMENTS.some((i) => isOn(c, i)), 'xylophone'),
    step('s2', 'Add 4+ notes to a Chinese and a Western friend', '中樂器和西樂器各加 4 個或以上音符', (c) => CHINESE_INSTRUMENTS.some((i) => notes(c, i) >= 4) && WESTERN_INSTRUMENTS.some((i) => notes(c, i) >= 4)),
    playStep(),
  ], [n('guzheng', 3, 0), n('xylophone', 4, 0), n('guzheng', 2, 400), n('xylophone', 3, 400), n('guzheng', 4, 800), n('xylophone', 2, 800)]),
  M(6, 'm6_bass_groove', '🎸', 'Bass Groove', '低音律動', [
    step('s1', 'Invite the Bass friend to the stage', '邀請低音結他朋友上台', (c) => isOn(c, 'guitar_bass'), 'guitar_bass'),
    step('s2', 'Add 4 or more low notes (bottom rows 4-7)', '加 4 個或以上低音（下面第 4-7 行）', (c) => countRowHits(c.song, 'guitar_bass', [4, 5, 6, 7]) >= 4),
    playStep('Press Play with the Drum or Xylophone on stage', '按播放，並讓大鼓或木琴一起演奏', (c) => notes(c, 'chinese_drum') > 0 || notes(c, 'xylophone') > 0),
  ], [n('guitar_bass', 7, 0), n('guitar_bass', 7, 400), n('guitar_bass', 5, 800), n('guitar_bass', 7, 1200), n('chinese_drum', 0, 0), n('chinese_drum', 0, 800)]),
  M(7, 'm7_fast_tempo', '⚡', 'Fast Tempo', '快速節奏', [
    step('s1', 'Open Settings and set the speed (BPM) to 120 or more', '打開設定，把速度調到 120 BPM 或以上', (c) => c.song.bpm >= 120, 'settings'),
    step('s2', 'Have 3 or more friends with notes', '讓 3 位或以上朋友有音符', (c) => withNotes(c) >= 3),
    playStep(),
  ], [n('chinese_drum', 0, 0), n('chinese_drum', 0, 200), n('chinese_drum', 1, 400), n('chinese_drum', 0, 600), n('chinese_drum', 0, 800), n('chinese_drum', 1, 1000)]),

  // ---------------- HARD (Ages 9-12) ----------------
  H(1, 'h1_waltz_3_4', '💃', 'Waltz in 3/4', '三拍華爾滋', [
    step('s1', 'Open Settings and set Time Signature to 3/4', '打開設定，把拍子改為 3/4', (c) => c.song.timeSignature === '3/4', 'settings'),
    step('s2', 'Expand the sheet to 12 or more steps', '把樂譜擴展到 12 步或以上', (c) => stepsOf(c) >= 12, 'stepper'),
    playStep('Play with 3+ friends that have notes', '讓 3 位或以上朋友有音符，然後按播放', (c) => withNotes(c) >= 3),
  ], [n('chinese_drum', 0, 0), n('guzheng', 4, 500), n('guzheng', 3, 1000), n('chinese_drum', 0, 1500), n('guzheng', 2, 2000)]),
  H(2, 'h2_major_melody', '🎹', 'Major Melody', '大調旋律', [
    step('s1', 'Open Settings and set the Scale to Major', '打開設定，把音階改為大調', (c) => c.song.scale === 'major', 'settings'),
    step('s2', 'Add 8+ notes on the Xylophone or Recorder', '在木琴或直笛加 8 個或以上音符', (c) => notes(c, 'xylophone') + notes(c, 'recorder') >= 8, 'xylophone'),
    playStep(),
  ], [7, 6, 5, 4, 3, 2, 1, 0].map((row, i) => n('xylophone', row, i * 300)), 'major'),
  H(3, 'h3_cantonese_remix', '🎤', 'Cantonese Remix', '粵語經典改編', [
    step('s1', 'Open the Jukebox and load a Cantonese classic', '打開點唱機，載入一首粵語經典', (c) => c.presetType === 'classic' && c.presetCategory === 'cantonese', 'jukebox'),
    step('s2', 'Invite 2 or more extra friends from the dock', '從下方邀請 2 位或以上額外朋友加入', (c) => c.extraInvites >= 2, 'guitar_bass'),
    playStep(),
  ], melodyDemo('erhu')),
  H(4, 'h4_full_32', '📜', 'Full 32 Steps', '完整 32 步', [
    step('s1', 'Tap +4 until the sheet has 32 steps', '按 +4，把樂譜擴展到 32 步', (c) => stepsOf(c) >= 32, 'stepper'),
    step('s2', 'Program 16 or more notes in total', '一共編寫 16 個或以上音符', (c) => totalNotes(c) >= 16),
    playStep(),
  ], melodyDemo('guzheng')),
  H(5, 'h5_lab_remix', '🧪', 'Creative Lab Remix', '創意實驗室改編', [
    step('s1', 'Open the Jukebox and load a Creative Lab song', '打開點唱機，載入一首創意實驗室樂曲', (c) => c.presetType === 'creative_lab', 'jukebox'),
    step('s2', 'Invite 1+ extra friend and toggle 2+ notes', '邀請 1 位或以上額外朋友，並開關 2 個或以上音符', (c) => c.extraInvites >= 1 && c.notesToggledSincePreset >= 2, 'triangle_tambourine'),
    playStep(),
  ], melodyDemo('recorder')),
  H(6, 'h6_grand_ensemble', '🎆', 'Grand Ensemble', '大合奏', [
    step('s1', 'Put 6 or more friends on stage', '讓 6 位或以上朋友上台', (c) => enabledN(c) >= 6, 'recorder'),
    step('s2', 'Make sure every friend on stage has notes', '讓台上每位朋友都有音符', (c) => enabledN(c) >= 6 && withNotes(c) >= enabledN(c)),
    playStep(),
  ], [n('chinese_drum', 0, 0), n('guzheng', 4, 0), n('xylophone', 3, 0), n('dizi', 2, 450), n('erhu', 3, 450), n('guitar_bass', 7, 450)]),
  H(7, 'h7_studio_producer', '🎙️', 'Studio Producer', '錄音室監製', [
    step('s1', 'Build a band of 3+ friends who all have notes', '組成 3 位或以上朋友的樂隊，並都有音符', (c) => withNotes(c) >= 3),
    { id: 's2', kind: 'check', en: 'Record & save your audio, OR open the Share QR', zh: '錄音並保存，或打開分享二維碼', highlight: 'record', check: (c) => c.producedThisMission },
  ], [n('chinese_drum', 0, 0), n('guzheng', 4, 0), n('xylophone', 3, 400), n('chinese_drum', 1, 800), n('guzheng', 2, 800)]),
];

export const MISSION_BY_ID: Record<string, MissionDef> = MISSIONS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<string, MissionDef>
);

export const TOTAL_MISSIONS = MISSIONS.length;

export function getMissionsForLevel(level: MissionLevel): MissionDef[] {
  return MISSIONS.filter((m) => m.level === level);
}

export function getNextMission(afterId: string, completed: string[]): MissionDef | undefined {
  const idx = MISSIONS.findIndex((m) => m.id === afterId);
  const ordered = [...MISSIONS.slice(idx + 1), ...MISSIONS.slice(0, Math.max(idx, 0))];
  return ordered.find((m) => !completed.includes(m.id));
}

export function getLevelProgress(level: MissionLevel, completed: string[]): number {
  return getMissionsForLevel(level).filter((m) => completed.includes(m.id)).length;
}

export function isLevelComplete(level: MissionLevel, completed: string[]): boolean {
  return getLevelProgress(level, completed) >= getMissionsForLevel(level).length;
}

export interface MissionStepStatus {
  step: MissionStepDef;
  done: boolean;
}

/** Live-evaluates every step of a mission against the current studio state. */
export function evaluateMissionSteps(
  mission: MissionDef,
  ctx: MissionEvalContext
): MissionStepStatus[] {
  return mission.steps.map((s) => ({ step: s, done: s.check(ctx) }));
}

/** Non-play steps all satisfied, and the play-time requirement holds right now. */
export function isReadyToLatchPlay(mission: MissionDef, ctx: MissionEvalContext): boolean {
  const playStepDef = mission.steps.find((s) => s.kind === 'play');
  if (!playStepDef) return false;
  const others = mission.steps.filter((s) => s.kind !== 'play');
  return (
    others.every((s) => s.check(ctx)) && (playStepDef.playReq ? playStepDef.playReq(ctx) : true)
  );
}

export function isMissionComplete(mission: MissionDef, ctx: MissionEvalContext): boolean {
  return mission.steps.every((s) => s.check(ctx));
}

export function getNextHighlight(
  mission: MissionDef,
  ctx: MissionEvalContext
): HighlightTarget | undefined {
  const next = mission.steps.find((s) => !s.check(ctx));
  return next?.highlight;
}

// ---------- persistence ----------

export interface TourProgressState {
  completedMissionIds: string[];
  classicSongsPlayed: string[];
}

export function getLevelUnlockedStages(completed: string[]): StageThemeId[] {
  return MISSION_LEVELS.filter((l) => isLevelComplete(l.id, completed)).map((l) => l.stageId);
}

export function saveSyncedTourState(
  tour: TourProgressState,
  unlockedLocales: StageThemeId[]
): StageThemeId[] {
  const validIds = tour.completedMissionIds.filter((id) => id in MISSION_BY_ID);
  const normalizedTour: TourProgressState = {
    completedMissionIds: MISSIONS.map((m) => m.id).filter((id) => validIds.includes(id)),
    classicSongsPlayed: Array.from(new Set(tour.classicSongsPlayed)),
  };
  // Previously unlocked stages stay unlocked; completed tiers add theirs.
  const normalizedLocales = Array.from(
    new Set<StageThemeId>([
      'harbour',
      ...unlockedLocales,
      ...getLevelUnlockedStages(normalizedTour.completedMissionIds),
    ])
  );
  try {
    localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(normalizedTour));
  } catch {
    /* ignore storage write failures */
  }
  saveUnlockedLocales(normalizedLocales);
  saveClassicSongsPlayed(normalizedTour.classicSongsPlayed);
  return normalizedLocales;
}

export function loadSyncedTourState(): {
  tour: TourProgressState;
  unlockedLocales: StageThemeId[];
} {
  const savedLocales = loadUnlockedLocales();
  const savedClassics = loadClassicSongsPlayed();
  let completed: string[] = [];
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (raw) {
      const decoded: unknown = JSON.parse(raw);
      const list = (decoded as Partial<TourProgressState> | null)?.completedMissionIds;
      if (Array.isArray(list)) {
        completed = list.filter(
          (x): x is string => typeof x === 'string' && x in MISSION_BY_ID
        );
      }
    }
  } catch {
    completed = [];
  }
  const tour: TourProgressState = {
    completedMissionIds: completed,
    classicSongsPlayed: savedClassics,
  };
  const unlockedLocales = saveSyncedTourState(tour, savedLocales);
  return { tour, unlockedLocales };
}
