import type { BandSong, InstrumentId, StageThemeId } from '../types/band';
import { getEffectiveTotalSteps } from '../utils/musicMath';
import {
  loadClassicSongsPlayed,
  loadUnlockedLocales,
  saveClassicSongsPlayed,
  saveUnlockedLocales,
} from './locales';

export const TOUR_STORAGE_KEY = 'hk_band_lab_tour_v1';
export const LEGACY_MISSIONS_STORAGE_KEY = 'hk_band_lab_completed_missions';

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

export type TourStopId =
  | 'stop_harbour'
  | 'stop_nightmarket'
  | 'stop_tram'
  | 'stop_fireworks'
  | 'stop_producer';

export interface TourStopDef {
  id: TourStopId;
  stopNumber: number;
  isBonus: boolean;
  stageId?: StageThemeId;
  unlocksStage?: StageThemeId;
  openDay1?: boolean;
  emoji: string;
  stopLabelEn: string;
  stopLabelZh: string;
  missionTitleEn: string;
  missionTitleZh: string;
  clueEn: string;
  clueZh: string;
  goalEn: string;
  goalZh: string;
  badgeEmoji: string;
  badgeNameEn: string;
  badgeNameZh: string;
  hasTryAction: boolean;
}

export interface TourProgressState {
  completedIds: TourStopId[];
  classicSongsPlayed: string[];
  playedGrandEnsemble: boolean;
  studioProduced: boolean;
}

export interface TourEvalContext {
  song: BandSong;
  isPresetUntouched: boolean;
  starterHeritageEdited: boolean;
  classicSongsPlayedCount: number;
  playedGrandEnsemble: boolean;
  studioProduced: boolean;
}

export function countInstrumentNotes(song: BandSong, id: InstrumentId): number {
  const track = song.tracks[id];
  if (!track || !track.enabled) return 0;
  return Object.values(track.pattern).reduce((sum, rows) => sum + rows.length, 0);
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

export const HK_BAND_TOUR_STOPS: readonly TourStopDef[] = [
  {
    id: 'stop_harbour',
    stopNumber: 1,
    isBonus: false,
    stageId: 'harbour',
    openDay1: true,
    emoji: '🌊',
    stopLabelEn: 'Stop 1 — Victoria Harbour',
    stopLabelZh: '第 1 站 — 維多利亞港',
    missionTitleEn: "The Lion's Pulse",
    missionTitleZh: '醒獅心跳',
    clueEn: 'Lion dancers move to a bouncy two-beat drum pulse.',
    clueZh: '醒獅隨著兩拍的鼓聲跳躍起舞。',
    goalEn: 'Set the meter to 2/4 time and tap 4+ hits on the Chinese Drum.',
    goalZh: '把拍子設為 2/4，並在中國大鼓編排 4 下或以上敲擊。',
    badgeEmoji: '🥁',
    badgeNameEn: 'Rhythm Cub',
    badgeNameZh: '節奏小獅',
    hasTryAction: true,
  },
  {
    id: 'stop_nightmarket',
    stopNumber: 2,
    isBonus: false,
    stageId: 'nightmarket',
    unlocksStage: 'nightmarket',
    emoji: '🏮',
    stopLabelEn: 'Stop 2 — Temple Street Night Market',
    stopLabelZh: '第 2 站 — 廟街夜市',
    missionTitleEn: 'East Meets West',
    missionTitleZh: '中西合璧',
    clueEn: 'Hong Kong blends Chinese and Western sounds together on stage.',
    clueZh: '香港把中樂與西樂融合在一起同台演奏。',
    goalEn:
      'Play 1 Chinese + 1 Western instrument with notes, OR invite 4+ bandmates on stage.',
    goalZh:
      '讓 1 種中樂器與 1 種西樂器同時奏出音符，或邀請 4 位以上樂手上台。',
    badgeEmoji: '🌏',
    badgeNameEn: 'East-West Mixer',
    badgeNameZh: '中西合璧師',
    hasTryAction: true,
  },
  {
    id: 'stop_tram',
    stopNumber: 3,
    isBonus: false,
    stageId: 'tram',
    unlocksStage: 'tram',
    emoji: '🚋',
    stopLabelEn: 'Stop 3 — Peak Tram',
    stopLabelZh: '第 3 站 — 山頂電車',
    missionTitleEn: 'Lingnan Heritage',
    missionTitleZh: '嶺南傳承',
    clueEn: 'Lingnan music sings with five-note pentatonic tunes.',
    clueZh: '嶺南音樂以五聲音階唱出動聽旋律。',
    goalEn:
      'Use Pentatonic scale with 5+ notes on Guzheng/Dizi, OR play 2 Cantonese/Chinese classics in Jukebox.',
    goalZh:
      '使用五聲音階並在古箏或笛子編寫 5 個以上音符，或在音樂庫播放 2 首粵語或中國經典歌曲。',
    badgeEmoji: '🎵',
    badgeNameEn: 'Heritage Explorer',
    badgeNameZh: '嶺南探索家',
    hasTryAction: true,
  },
  {
    id: 'stop_fireworks',
    stopNumber: 4,
    isBonus: false,
    stageId: 'fireworks',
    unlocksStage: 'fireworks',
    emoji: '🎆',
    stopLabelEn: 'Stop 4 — Fireworks Celebration',
    stopLabelZh: '第 4 站 — 維港煙花匯演',
    missionTitleEn: 'HK Grand Finale',
    missionTitleZh: '香港大合奏終曲',
    clueEn: 'The whole city joins together for a sparkling finale!',
    clueZh: '全城樂手一起參與璀璨盛大的終曲！',
    goalEn:
      'Expand to 32 steps with 6+ active instruments with notes, OR play the HK Grand Ensemble preset.',
    goalZh:
      '擴展至 32 步並讓 6 種以上樂器奏出音符，或在音樂庫播放《香港大合奏》。',
    badgeEmoji: '🎆',
    badgeNameEn: 'Grand Maestro',
    badgeNameZh: '維港大指揮家',
    hasTryAction: true,
  },
  {
    id: 'stop_producer',
    stopNumber: 5,
    isBonus: true,
    emoji: '🎙️',
    stopLabelEn: 'Bonus Mastery — Studio Producer',
    stopLabelZh: '進階大師 — 錄音室監製',
    missionTitleEn: 'Studio Producer',
    missionTitleZh: '錄音室監製',
    clueEn: 'Save your band performance or share it with classmates!',
    clueZh: '把你的樂隊演奏錄音保存，或分享給同學一起聽！',
    goalEn: 'Download a .wav recording OR open/copy a Share QR beat.',
    goalZh: '下載一次 .wav 錄音，或開啟／複製分享二維碼樂曲連結。',
    badgeEmoji: '🎙️',
    badgeNameEn: 'Studio Producer',
    badgeNameZh: '錄音室監製',
    hasTryAction: false,
  },
];

const TOUR_STOP_BY_ID: Record<TourStopId, TourStopDef> =
  HK_BAND_TOUR_STOPS.reduce(
    (acc, stop) => {
      acc[stop.id] = stop;
      return acc;
    },
    {} as Record<TourStopId, TourStopDef>
  );

const TOUR_STOP_BY_STAGE: Partial<Record<StageThemeId, TourStopDef>> =
  HK_BAND_TOUR_STOPS.reduce(
    (acc, stop) => {
      if (stop.stageId) {
        acc[stop.stageId] = stop;
      }
      return acc;
    },
    {} as Partial<Record<StageThemeId, TourStopDef>>
  );

const VALID_STOP_IDS = new Set<string>(HK_BAND_TOUR_STOPS.map((s) => s.id));

function isTourStopId(value: unknown): value is TourStopId {
  return typeof value === 'string' && VALID_STOP_IDS.has(value);
}

export function getTourStopById(id: TourStopId): TourStopDef {
  return TOUR_STOP_BY_ID[id];
}

export function getTourStopForStage(stageId: StageThemeId): TourStopDef | undefined {
  return TOUR_STOP_BY_STAGE[stageId];
}

export function evaluateTourStops(ctx: TourEvalContext): TourStopId[] {
  const completed: TourStopId[] = [];

  // Stop 1 — Victoria Harbour ("The Lion's Pulse")
  if (
    !ctx.isPresetUntouched &&
    ctx.song.timeSignature === '2/4' &&
    countInstrumentNotes(ctx.song, 'chinese_drum') >= 4
  ) {
    completed.push('stop_harbour');
  }

  // Stop 2 — Temple Street Night Market ("East Meets West")
  const hasChineseNote = CHINESE_INSTRUMENTS.some(
    (id) => countInstrumentNotes(ctx.song, id) > 0
  );
  const hasWesternNote = WESTERN_INSTRUMENTS.some(
    (id) => countInstrumentNotes(ctx.song, id) > 0
  );
  const enabledCount = getEnabledInstrumentCount(ctx.song);
  if (
    !ctx.isPresetUntouched &&
    ((hasChineseNote && hasWesternNote) || enabledCount >= 4)
  ) {
    completed.push('stop_nightmarket');
  }

  // Stop 3 — Peak Tram ("Lingnan Heritage")
  const heritageNotes =
    countInstrumentNotes(ctx.song, 'guzheng') +
    countInstrumentNotes(ctx.song, 'dizi');
  const composedLingnan =
    !ctx.isPresetUntouched &&
    ctx.song.scale === 'pentatonic' &&
    heritageNotes >= 5 &&
    (ctx.song.id !== 'hk-starter-groove' || ctx.starterHeritageEdited);

  if (ctx.classicSongsPlayedCount >= 2 || composedLingnan) {
    completed.push('stop_tram');
  }

  // Stop 4 — Fireworks Celebration ("HK Grand Finale")
  const composedFinale =
    !ctx.isPresetUntouched &&
    getEffectiveTotalSteps(ctx.song) >= 32 &&
    getActiveInstrumentsWithNotesCount(ctx.song) >= 6;

  if (ctx.playedGrandEnsemble || composedFinale) {
    completed.push('stop_fireworks');
  }

  // Stop 5 — Bonus Mastery ("Studio Producer")
  if (ctx.studioProduced) {
    completed.push('stop_producer');
  }

  return completed;
}

const LEGACY_MISSION_MAP: Record<string, TourStopId> = {
  lion_pulse: 'stop_harbour',
  east_west: 'stop_nightmarket',
  lingnan_melody: 'stop_tram',
  hk_finale: 'stop_fireworks',
};

export function saveSyncedTourState(
  tour: TourProgressState,
  unlockedLocales: StageThemeId[]
): StageThemeId[] {
  const completedSet = new Set<TourStopId>(
    tour.completedIds.filter(isTourStopId)
  );
  if (tour.studioProduced) {
    completedSet.add('stop_producer');
  }

  const localeSet = new Set<StageThemeId>(['harbour', ...unlockedLocales]);
  for (const id of completedSet) {
    const unlocksStage = TOUR_STOP_BY_ID[id]?.unlocksStage;
    if (unlocksStage) {
      localeSet.add(unlocksStage);
    }
  }
  for (const stop of HK_BAND_TOUR_STOPS) {
    if (stop.unlocksStage && localeSet.has(stop.unlocksStage)) {
      completedSet.add(stop.id);
    }
  }

  const normalizedTour: TourProgressState = {
    completedIds: HK_BAND_TOUR_STOPS.map((s) => s.id).filter((id) =>
      completedSet.has(id)
    ),
    classicSongsPlayed: Array.from(new Set(tour.classicSongsPlayed)),
    playedGrandEnsemble: Boolean(tour.playedGrandEnsemble),
    studioProduced:
      Boolean(tour.studioProduced) || completedSet.has('stop_producer'),
  };
  const normalizedLocales = Array.from(localeSet);

  try {
    localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(normalizedTour));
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

  let parsedTour: Partial<TourProgressState> | null = null;
  let hasStoredTour = false;
  try {
    const raw = localStorage.getItem(TOUR_STORAGE_KEY);
    if (raw) {
      hasStoredTour = true;
      const decoded: unknown = JSON.parse(raw);
      if (decoded && typeof decoded === 'object') {
        parsedTour = decoded as Partial<TourProgressState>;
      }
    }
  } catch {
    parsedTour = null;
  }

  const completedSet = new Set<TourStopId>();
  if (Array.isArray(parsedTour?.completedIds)) {
    for (const item of parsedTour.completedIds) {
      if (isTourStopId(item)) {
        completedSet.add(item);
      }
    }
  }

  if (!hasStoredTour) {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_MISSIONS_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed: unknown = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed)) {
          for (const item of legacyParsed) {
            if (typeof item === 'string' && item in LEGACY_MISSION_MAP) {
              completedSet.add(LEGACY_MISSION_MAP[item]);
            }
          }
        }
      }
    } catch {
      /* ignore legacy parse errors */
    }
  }

  for (const stop of HK_BAND_TOUR_STOPS) {
    if (stop.unlocksStage && savedLocales.includes(stop.unlocksStage)) {
      completedSet.add(stop.id);
    }
  }

  const classicSongsPlayed = Array.from(
    new Set([
      ...savedClassics,
      ...(Array.isArray(parsedTour?.classicSongsPlayed)
        ? parsedTour.classicSongsPlayed.filter(
            (id): id is string => typeof id === 'string'
          )
        : []),
    ])
  );

  const studioProduced =
    Boolean(parsedTour?.studioProduced) || completedSet.has('stop_producer');
  if (studioProduced) {
    completedSet.add('stop_producer');
  }

  const tour: TourProgressState = {
    completedIds: HK_BAND_TOUR_STOPS.map((s) => s.id).filter((id) =>
      completedSet.has(id)
    ),
    classicSongsPlayed,
    playedGrandEnsemble: Boolean(parsedTour?.playedGrandEnsemble),
    studioProduced,
  };

  const unlockedLocales = saveSyncedTourState(tour, savedLocales);
  return { tour, unlockedLocales };
}
