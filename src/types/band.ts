export type Locale = 'zh' | 'en';

export type TimeSignatureId = '2/4' | '3/4' | '4/4' | '5/4' | '6/8';

export type ScaleId = 'pentatonic' | 'major';

export type InstrumentId =
  | 'woodblock'
  | 'triangle_tambourine'
  | 'chinese_drum'
  | 'xylophone'
  | 'recorder'
  | 'piano_melodica'
  | 'guitar_bass'
  | 'guzheng'
  | 'erhu'
  | 'dizi';

export type InstrumentCategory = 'percussion' | 'classroom' | 'chinese';

export interface DrumRowDef {
  labelEn: string;
  labelZh: string;
}

export interface InstrumentDef {
  id: InstrumentId;
  category: InstrumentCategory;
  isPercussion: boolean;
  nameEn: string;
  nameZh: string;
  characterEn: string;
  characterZh: string;
  color: string;
  bgClass: string;
  ringClass: string;
  drumRows?: DrumRowDef[];
}

export interface TrackState {
  enabled: boolean;
  muted: boolean;
  solo: boolean;
  volume: number;
  pattern: Record<number, number[]>;
}

export interface BandSong {
  id: string;
  titleEn: string;
  titleZh: string;
  bpm: number;
  timeSignature: TimeSignatureId;
  scale: ScaleId;
  bars: number;
  totalSteps?: number;
  masterVolume: number;
  tracks: Record<InstrumentId, TrackState>;
}

export type StageThemeId =
  | 'harbour'
  | 'nightmarket'
  | 'tram'
  | 'fireworks'
  | 'oceanpark'
  | 'starferry'
  | 'ngongping'
  | 'taio'
  | 'nanlian'
  | 'shatin';

export interface StageLocaleDef {
  id: StageThemeId;
  src: string;
  emoji: string;
  nameEn: string;
  nameZh: string;
  shortEn: string;
  shortZh: string;
  regionEn: string;
  regionZh: string;
  unlockedByDefault: boolean;
  unlockBadgeEn: string;
  unlockBadgeZh: string;
  clueEn: string;
  clueZh: string;
}

