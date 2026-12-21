import type { StageLocaleDef, StageThemeId } from '../types/band';

export const UNLOCKED_LOCALES_STORAGE_KEY = 'hk_band_lab_unlocked_locales';
export const CLASSIC_SONGS_PROGRESS_KEY = 'hk_band_lab_classic_songs_played';
export const JOURNEY_PROGRESS_STORAGE_KEY = 'hk_band_lab_journey_progress';
export const PARENT_UNLOCK_ALL_STORAGE_KEY = 'hk_band_lab_parent_unlock_all';

export interface JourneyProgress {
  playedJukeboxIds: string[];
  invitedFullBand: boolean;
  built16PlusSteps: boolean;
  exportedWav: boolean;
  setCustomNickname: boolean;
}

export const DEFAULT_JOURNEY_PROGRESS: JourneyProgress = {
  playedJukeboxIds: [],
  invitedFullBand: false,
  built16PlusSteps: false,
  exportedWav: false,
  setCustomNickname: false,
};

export const VALID_STAGE_IDS: readonly StageThemeId[] = [
  'harbour',
  'nightmarket',
  'tram',
  'fireworks',
  'oceanpark',
  'starferry',
  'ngongping',
  'taio',
  'nanlian',
  'shatin',
];

export const DEFAULT_UNLOCKED_LOCALES: readonly StageThemeId[] = ['harbour'];

export const HK_STAGE_LOCALES: readonly StageLocaleDef[] = [
  {
    id: 'harbour',
    src: '/assets/bg-harbour.webp',
    emoji: '🌊',
    nameEn: 'Victoria Harbour',
    nameZh: '維多利亞港',
    shortEn: 'Harbour',
    shortZh: '維港',
    regionEn: 'HK Island',
    regionZh: '香港島',
    unlockedByDefault: true,
    unlockBadgeEn: 'Home Stage',
    unlockBadgeZh: '主場舞台',
    clueEn: 'Home Stage — always open!',
    clueZh: '主場舞台 — 隨時開放！',
  },
  {
    id: 'nightmarket',
    src: '/assets/bg-nightmarket.webp',
    emoji: '🏮',
    nameEn: 'Temple Street Night Market',
    nameZh: '廟街夜市',
    shortEn: 'Night Market',
    shortZh: '夜市',
    regionEn: 'Kowloon',
    regionZh: '九龍',
    unlockedByDefault: false,
    unlockBadgeEn: 'East Meets West',
    unlockBadgeZh: '中西合璧',
    clueEn: 'Complete all 7 Easy missions to unlock Temple Street Night Market!',
    clueZh: '完成全部 7 個「初級」任務，即可解鎖廟街夜市！',
  },
  {
    id: 'tram',
    src: '/assets/bg-tram.webp',
    emoji: '🚋',
    nameEn: 'Peak Tram',
    nameZh: '山頂電車',
    shortEn: 'Peak Tram',
    shortZh: '山頂電車',
    regionEn: 'HK Island',
    regionZh: '香港島',
    unlockedByDefault: false,
    unlockBadgeEn: 'Lingnan Heritage',
    unlockBadgeZh: '嶺南傳承',
    clueEn: 'Complete all 7 Medium missions to unlock Peak Tram!',
    clueZh: '完成全部 7 個「中級」任務，即可解鎖山頂電車！',
  },
  {
    id: 'fireworks',
    src: '/assets/bg-fireworks.webp',
    emoji: '🎆',
    nameEn: 'Fireworks Celebration',
    nameZh: '維港煙花匯演',
    shortEn: 'Fireworks',
    shortZh: '煙花',
    regionEn: 'HK Island',
    regionZh: '香港島',
    unlockedByDefault: false,
    unlockBadgeEn: 'HK Grand Finale',
    unlockBadgeZh: '香港大合奏終曲',
    clueEn: 'Complete all 7 Hard missions to unlock Fireworks Celebration!',
    clueZh: '完成全部 7 個「高級」任務，即可解鎖維港煙花匯演！',
  },
  {
    id: 'oceanpark',
    src: '/assets/bg-oceanpark.webp',
    emoji: '🎢',
    nameEn: 'Ocean Park Bay',
    nameZh: '海洋公園海灣',
    shortEn: 'Ocean Park',
    shortZh: '海洋公園',
    regionEn: 'HK Island',
    regionZh: '香港島',
    unlockedByDefault: false,
    unlockBadgeEn: 'Full Band Star',
    unlockBadgeZh: '全團演出之星',
    clueEn: 'Invite all 10 band members (Full Band) on stage once!',
    clueZh: '邀請全體 10 位樂手同台演出一次即可解鎖！',
  },
  {
    id: 'starferry',
    src: '/assets/bg-starferry.webp',
    emoji: '⛴️',
    nameEn: 'Star Ferry & Clock Tower',
    nameZh: '天星小輪與鐘樓',
    shortEn: 'Star Ferry',
    shortZh: '天星小輪',
    regionEn: 'Kowloon',
    regionZh: '九龍',
    unlockedByDefault: false,
    unlockBadgeEn: 'Harbour Explorer',
    unlockBadgeZh: '維港點唱達人',
    clueEn: 'Play 3 different Jukebox songs!',
    clueZh: '在點唱機播放 3 首不同樂曲即可解鎖！',
  },
  {
    id: 'ngongping',
    src: '/assets/bg-ngongping.webp',
    emoji: '⛰️',
    nameEn: 'Ngong Ping & Big Buddha',
    nameZh: '昂坪大佛',
    shortEn: 'Ngong Ping',
    shortZh: '昂坪大佛',
    regionEn: 'Lantau',
    regionZh: '大嶼山',
    unlockedByDefault: false,
    unlockBadgeEn: 'Groove Architect',
    unlockBadgeZh: '長拍節奏師',
    clueEn: 'Build or play a 16+ step groove!',
    clueZh: '創作或播放 16 步以上的節奏即可解鎖！',
  },
  {
    id: 'taio',
    src: '/assets/bg-taio.webp',
    emoji: '🌅',
    nameEn: 'Tai O Sunset',
    nameZh: '大澳日落棚屋',
    shortEn: 'Tai O',
    shortZh: '大澳日落',
    regionEn: 'Lantau',
    regionZh: '大嶼山',
    unlockedByDefault: false,
    unlockBadgeEn: 'Studio Keeper',
    unlockBadgeZh: '錄音收藏家',
    clueEn: 'Download 1 band recording!',
    clueZh: '下載 1 首樂隊錄音即可解鎖！',
  },
  {
    id: 'nanlian',
    src: '/assets/bg-nanlian.webp',
    emoji: '🏯',
    nameEn: 'Nan Lian Garden & Lion Rock',
    nameZh: '南蓮園池與獅子山',
    shortEn: 'Nan Lian',
    shortZh: '南蓮園池',
    regionEn: 'Kowloon',
    regionZh: '九龍',
    unlockedByDefault: false,
    unlockBadgeEn: 'Lion Rock Spirit',
    unlockBadgeZh: '獅子山精神',
    clueEn: 'Set a Band Nickname or finish 1 Tour mission!',
    clueZh: '設定樂隊暱稱或完成 1 個香港巡演任務即可解鎖！',
  },
  {
    id: 'shatin',
    src: '/assets/bg-shatin.webp',
    emoji: '🐉',
    nameEn: 'Sha Tin Dragon Boats',
    nameZh: '沙田龍舟',
    shortEn: 'Sha Tin',
    shortZh: '沙田龍舟',
    regionEn: 'New Territories',
    regionZh: '新界',
    unlockedByDefault: false,
    unlockBadgeEn: 'Jukebox Captain',
    unlockBadgeZh: '龍舟點唱隊長',
    clueEn: 'Play 5 different Jukebox songs!',
    clueZh: '在點唱機播放 5 首不同樂曲即可解鎖！',
  },
];

export const STAGE_LOCALE_BY_ID: Record<StageThemeId, StageLocaleDef> =
  HK_STAGE_LOCALES.reduce(
    (acc, locale) => {
      acc[locale.id] = locale;
      return acc;
    },
    {} as Record<StageThemeId, StageLocaleDef>
  );

function isStageThemeId(value: unknown): value is StageThemeId {
  return (
    typeof value === 'string' &&
    (VALID_STAGE_IDS as readonly string[]).includes(value)
  );
}

export function getJourneyUnlockedStages(
  progress: JourneyProgress,
  completedMissionCount: number
): StageThemeId[] {
  const unlocked: StageThemeId[] = [];
  if (progress.invitedFullBand) unlocked.push('oceanpark');
  if (progress.playedJukeboxIds.length >= 3) unlocked.push('starferry');
  if (progress.built16PlusSteps) unlocked.push('ngongping');
  if (progress.exportedWav) unlocked.push('taio');
  if (progress.setCustomNickname || completedMissionCount >= 1) unlocked.push('nanlian');
  if (progress.playedJukeboxIds.length >= 5) unlocked.push('shatin');
  return unlocked;
}

export function loadUnlockedLocales(): StageThemeId[] {
  try {
    const raw = localStorage.getItem(UNLOCKED_LOCALES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_UNLOCKED_LOCALES];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_UNLOCKED_LOCALES];

    const valid = parsed.filter(isStageThemeId);
    const deduped = Array.from(new Set<StageThemeId>(['harbour', ...valid]));
    return deduped;
  } catch {
    return [...DEFAULT_UNLOCKED_LOCALES];
  }
}

export function saveUnlockedLocales(locales: StageThemeId[]): void {
  try {
    const normalized = Array.from(
      new Set<StageThemeId>(['harbour', ...locales.filter(isStageThemeId)])
    );
    localStorage.setItem(
      UNLOCKED_LOCALES_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    /* ignore storage write failures */
  }
}

export function loadClassicSongsPlayed(): string[] {
  try {
    const raw = localStorage.getItem(CLASSIC_SONGS_PROGRESS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === 'string'))
    );
  } catch {
    return [];
  }
}

export function saveClassicSongsPlayed(ids: string[]): void {
  try {
    const normalized = Array.from(new Set(ids));
    localStorage.setItem(
      CLASSIC_SONGS_PROGRESS_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    /* ignore storage write failures */
  }
}

export function loadJourneyProgress(): JourneyProgress {
  try {
    const raw = localStorage.getItem(JOURNEY_PROGRESS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_JOURNEY_PROGRESS, playedJukeboxIds: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_JOURNEY_PROGRESS, playedJukeboxIds: [] };
    }
    const obj = parsed as Partial<JourneyProgress>;
    const playedJukeboxIds = Array.isArray(obj.playedJukeboxIds)
      ? Array.from(
          new Set(
            obj.playedJukeboxIds.filter((item): item is string => typeof item === 'string')
          )
        )
      : [];
    return {
      playedJukeboxIds,
      invitedFullBand: Boolean(obj.invitedFullBand),
      built16PlusSteps: Boolean(obj.built16PlusSteps),
      exportedWav: Boolean(obj.exportedWav),
      setCustomNickname: Boolean(obj.setCustomNickname),
    };
  } catch {
    return { ...DEFAULT_JOURNEY_PROGRESS, playedJukeboxIds: [] };
  }
}

export function saveJourneyProgress(progress: JourneyProgress): void {
  try {
    const normalized: JourneyProgress = {
      playedJukeboxIds: Array.from(new Set(progress.playedJukeboxIds)),
      invitedFullBand: Boolean(progress.invitedFullBand),
      built16PlusSteps: Boolean(progress.built16PlusSteps),
      exportedWav: Boolean(progress.exportedWav),
      setCustomNickname: Boolean(progress.setCustomNickname),
    };
    localStorage.setItem(
      JOURNEY_PROGRESS_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    /* ignore storage write failures */
  }
}

export function loadParentUnlockAll(): boolean {
  try {
    return localStorage.getItem(PARENT_UNLOCK_ALL_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveParentUnlockAll(enabled: boolean): void {
  try {
    localStorage.setItem(PARENT_UNLOCK_ALL_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    /* ignore storage write failures */
  }
}
