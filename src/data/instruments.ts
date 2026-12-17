import type { BandSong, InstrumentDef, InstrumentId, TrackState } from '../types/band';

export const HK_INSTRUMENTS: InstrumentDef[] = [
  {
    id: 'woodblock',
    category: 'percussion',
    isPercussion: true,
    nameEn: 'Woodblock & Claves',
    nameZh: '木魚與響板',
    characterEn: 'Bauhinia Turtle',
    characterZh: '洋紫荊小龜',
    color: '#d97706',
    bgClass: 'bg-amber-500',
    ringClass: 'ring-amber-400',
    drumRows: [
      { labelEn: 'High Woodblock', labelZh: '高音木魚' },
      { labelEn: 'Low Woodblock', labelZh: '低音木魚' },
      { labelEn: 'Claves', labelZh: '響板' },
    ],
  },
  {
    id: 'triangle_tambourine',
    category: 'percussion',
    isPercussion: true,
    nameEn: 'Triangle & Tambourine',
    nameZh: '三角鐵與鈴鼓',
    characterEn: 'Tram Bell Buddy',
    characterZh: '叮叮電車仔',
    color: '#0284c7',
    bgClass: 'bg-sky-500',
    ringClass: 'ring-sky-400',
    drumRows: [
      { labelEn: 'Triangle', labelZh: '三角鐵' },
      { labelEn: 'Tambourine', labelZh: '鈴鼓' },
      { labelEn: 'Hand Clap', labelZh: '拍手' },
    ],
  },
  {
    id: 'chinese_drum',
    category: 'percussion',
    isPercussion: true,
    nameEn: 'Chinese Drum & Snare',
    nameZh: '中國大鼓與小鼓',
    characterEn: 'Lion Dance Cub',
    characterZh: '醒獅寶寶',
    color: '#dc2626',
    bgClass: 'bg-red-600',
    ringClass: 'ring-red-400',
    drumRows: [
      { labelEn: 'Lion Big Drum', labelZh: '醒獅大鼓' },
      { labelEn: 'Snare', labelZh: '小鼓' },
      { labelEn: 'Gong & Cymbal', labelZh: '鑼鈸' },
    ],
  },
  {
    id: 'xylophone',
    category: 'classroom',
    isPercussion: false,
    nameEn: 'Xylophone',
    nameZh: '木琴與鐵琴',
    characterEn: 'Bamboo Panda',
    characterZh: '竹林熊貓',
    color: '#16a34a',
    bgClass: 'bg-emerald-500',
    ringClass: 'ring-emerald-400',
  },
  {
    id: 'recorder',
    category: 'classroom',
    isPercussion: false,
    nameEn: 'Soprano Recorder',
    nameZh: '牧童笛',
    characterEn: 'Pink Dolphin',
    characterZh: '中華白海豚',
    color: '#ec4899',
    bgClass: 'bg-pink-500',
    ringClass: 'ring-pink-400',
  },
  {
    id: 'piano_melodica',
    category: 'classroom',
    isPercussion: false,
    nameEn: 'Melodica & Piano',
    nameZh: '口風琴與鋼琴',
    characterEn: 'Pineapple Bun Kid',
    characterZh: '菠蘿包樂手',
    color: '#eab308',
    bgClass: 'bg-yellow-500',
    ringClass: 'ring-yellow-400',
  },
  {
    id: 'guitar_bass',
    category: 'classroom',
    isPercussion: false,
    nameEn: 'Guitar & Bass',
    nameZh: '結他與低音',
    characterEn: 'Star Ferry Sailor',
    characterZh: '天星小輪水手',
    color: '#0d9488',
    bgClass: 'bg-teal-600',
    ringClass: 'ring-teal-400',
  },
  {
    id: 'guzheng',
    category: 'chinese',
    isPercussion: false,
    nameEn: 'Guzheng',
    nameZh: '古箏',
    characterEn: 'Junk Boat Crane',
    characterZh: '帆船白鶴',
    color: '#ea580c',
    bgClass: 'bg-orange-500',
    ringClass: 'ring-orange-400',
  },
  {
    id: 'erhu',
    category: 'chinese',
    isPercussion: false,
    nameEn: 'Erhu',
    nameZh: '二胡',
    characterEn: 'Red Lantern Sparrow',
    characterZh: '紅燈籠麻雀',
    color: '#be123c',
    bgClass: 'bg-rose-600',
    ringClass: 'ring-rose-400',
  },
  {
    id: 'dizi',
    category: 'chinese',
    isPercussion: false,
    nameEn: 'Bamboo Flute',
    nameZh: '笛子',
    characterEn: 'Peak Monkey',
    characterZh: '太平山小猴',
    color: '#65a30d',
    bgClass: 'bg-lime-600',
    ringClass: 'ring-lime-400',
  },
];

export const INSTRUMENT_BY_ID: Record<InstrumentId, InstrumentDef> =
  HK_INSTRUMENTS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<InstrumentId, InstrumentDef>
  );

function createEmptyTrack(volume = 78): TrackState {
  return {
    enabled: false,
    muted: false,
    solo: false,
    volume,
    pattern: {},
  };
}

export function createStarterSong(mode: 'duo' | 'full' = 'duo'): BandSong {
  return {
    id: 'hk-starter-groove',
    titleEn: 'Victoria Harbour Fiesta',
    titleZh: '維港小樂隊派對',
    bpm: 112,
    timeSignature: '4/4',
    scale: 'pentatonic',
    bars: 1,
    totalSteps: 8,
    masterVolume: 85,
    tracks: {
      woodblock: createEmptyTrack(76),
      triangle_tambourine: createEmptyTrack(78),
      chinese_drum: {
        enabled: true,
        muted: false,
        solo: false,
        volume: 82,
        pattern: {
          0: [0],
          2: [1],
          4: [0],
          5: [0],
          6: [1],
        },
      },
      xylophone: {
        enabled: mode === 'full',
        muted: false,
        solo: false,
        volume: 86,
        pattern:
          mode === 'full'
            ? {
                0: [2],
                2: [1],
                3: [0],
                4: [2],
                6: [4],
              }
            : {},
      },
      recorder: createEmptyTrack(78),
      piano_melodica: createEmptyTrack(78),
      guitar_bass: createEmptyTrack(82),
      guzheng: {
        enabled: true,
        muted: false,
        solo: false,
        volume: 82,
        pattern: {
          0: [7, 4],
          2: [5],
          4: [4],
          6: [2],
        },
      },
      erhu: createEmptyTrack(78),
      dizi: createEmptyTrack(78),
    },
  };
}
