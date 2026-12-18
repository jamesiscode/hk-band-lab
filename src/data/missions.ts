import type { BandSong, InstrumentId } from '../types/band';
import { getEffectiveTotalSteps } from '../utils/musicMath';

export interface Mission {
  id: string;
  emoji: string;
  titleEn: string;
  titleZh: string;
  clueEn: string;
  clueZh: string;
  goalEn: string;
  goalZh: string;
  check: (song: BandSong) => boolean;
}

const CHINESE: InstrumentId[] = ['chinese_drum', 'woodblock', 'guzheng', 'erhu', 'dizi'];
const WESTERN: InstrumentId[] = [
  'triangle_tambourine',
  'xylophone',
  'recorder',
  'piano_melodica',
  'guitar_bass',
];

function noteCount(song: BandSong, id: InstrumentId): number {
  const t = song.tracks[id];
  if (!t || !t.enabled) return 0;
  return Object.values(t.pattern).reduce((n, rows) => n + rows.length, 0);
}

const hasNotes = (song: BandSong, id: InstrumentId) => noteCount(song, id) > 0;

export const MISSIONS: Mission[] = [
  {
    id: 'lion_pulse',
    emoji: '🦁',
    titleEn: "The Lion's Pulse",
    titleZh: '醒獅心跳',
    clueEn: 'Lion dancers move to a bouncy two-beat drum pulse.',
    clueZh: '醒獅隨著兩拍的鼓聲跳躍起舞。',
    goalEn: 'Set the time signature to 2/4 and program at least 4 hits on the Chinese Drum.',
    goalZh: '把拍子設為 2/4，並在中國鼓上編排至少 4 下敲擊。',
    check: (s) => s.timeSignature === '2/4' && noteCount(s, 'chinese_drum') >= 4,
  },
  {
    id: 'lingnan_melody',
    emoji: '🎋',
    titleEn: 'Lingnan Melody',
    titleZh: '嶺南音韻',
    clueEn: 'Lingnan music sings with five-note pentatonic tunes.',
    clueZh: '嶺南音樂以五聲音階唱出動聽旋律。',
    goalEn: 'Use the Pentatonic scale and compose at least 5 notes on Guzheng or Dizi.',
    goalZh: '使用五聲音階，在古箏或笛子上編寫至少 5 個音符。',
    check: (s) =>
      s.scale === 'pentatonic' && noteCount(s, 'guzheng') + noteCount(s, 'dizi') >= 5,
  },
  {
    id: 'east_west',
    emoji: '🌏',
    titleEn: 'East Meets West',
    titleZh: '中西合璧',
    clueEn: 'Hong Kong blends Chinese and Western sounds together.',
    clueZh: '香港把中樂與西樂融合在一起。',
    goalEn: 'Play at least 1 Chinese and 1 Western classroom instrument with notes at the same time.',
    goalZh: '同時讓至少 1 種中樂器和 1 種西方課堂樂器奏出音符。',
    check: (s) => CHINESE.some((i) => hasNotes(s, i)) && WESTERN.some((i) => hasNotes(s, i)),
  },
  {
    id: 'hk_finale',
    emoji: '🎆',
    titleEn: 'Hong Kong Grand Finale',
    titleZh: '全城大合奏',
    clueEn: 'The whole city joins the big finale!',
    clueZh: '全城一起參與盛大的終曲！',
    goalEn: 'Expand to 32 steps with 6 or more instruments active with notes.',
    goalZh: '把長度擴展到 32 步，並讓 6 種或以上樂器奏出音符。',
    check: (s) =>
      getEffectiveTotalSteps(s) >= 32 &&
      (Object.keys(s.tracks) as InstrumentId[]).filter((i) => hasNotes(s, i)).length >= 6,
  },
];

const KEY = 'hk_band_lab_completed_missions';

export function loadCompletedMissions(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((x): x is string => typeof x === 'string' && MISSIONS.some((m) => m.id === x))
      : [];
  } catch {
    return [];
  }
}

export function saveCompletedMissions(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}
