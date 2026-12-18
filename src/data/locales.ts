import type { StageLocaleDef, StageThemeId } from '../types/band';

export const UNLOCKED_LOCALES_STORAGE_KEY = 'hk_band_lab_unlocked_locales';
export const CLASSIC_SONGS_PROGRESS_KEY = 'hk_band_lab_classic_songs_played';

export const VALID_STAGE_IDS: readonly StageThemeId[] = [
  'harbour',
  'nightmarket',
  'tram',
  'fireworks',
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
    unlockedByDefault: false,
    unlockBadgeEn: 'HK Grand Finale',
    unlockBadgeZh: '香港大合奏終曲',
    clueEn: 'Complete all 7 Hard missions to unlock Fireworks Celebration!',
    clueZh: '完成全部 7 個「高級」任務，即可解鎖維港煙花匯演！',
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
