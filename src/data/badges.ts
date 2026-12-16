export interface BadgeDef {
  id: string;
  emoji: string;
  title: { en: string; zh: string };
  desc: { en: string; zh: string };
}

export const BADGES: BadgeDef[] = [
  { id: 'first_beat', emoji: '🥁', title: { en: 'First Beat', zh: '第一拍' }, desc: { en: 'Play your first rhythm.', zh: '第一次播放節奏。' } },
  { id: 'tempo_explorer', emoji: '⏱️', title: { en: 'Tempo Master', zh: '節拍大師' }, desc: { en: 'Try 5 different tempos (BPM).', zh: '試用 5 種不同速度。' } },
  { id: 'canton_classic', emoji: '🏮', title: { en: 'Heritage Musician', zh: '傳統音樂家' }, desc: { en: 'Play any Cantonese heritage song.', zh: '播放任何一首粵語傳統歌曲。' } },
  { id: 'creative_lab_pioneer', emoji: '🎨', title: { en: 'Creative Explorer', zh: '創意探險家' }, desc: { en: 'Play any of the 10 Creative Labs.', zh: '播放任何一個創意實驗室。' } },
  { id: 'stage_hopper', emoji: '🌆', title: { en: 'HK Explorer', zh: '香港小探險家' }, desc: { en: 'Visit all 4 stage backdrops.', zh: '到訪全部 4 個舞台背景。' } },
];

export type BadgeEvent =
  | { type: 'play' }
  | { type: 'bpm'; value: number }
  | { type: 'stage'; value: string }
  | { type: 'preset'; presetType: 'classic' | 'creative_lab'; category?: string };

interface BadgeStore {
  unlocked: Record<string, number>;
  bpms: number[];
  stages: string[];
}

const KEY = 'hkbandlab.badges.v1';

function load(): BadgeStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<BadgeStore>;
      return { unlocked: p.unlocked ?? {}, bpms: p.bpms ?? [], stages: p.stages ?? [] };
    }
  } catch {
    /* ignore */
  }
  return { unlocked: {}, bpms: [], stages: [] };
}

function save(s: BadgeStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function getUnlockedBadges(): Record<string, number> {
  return load().unlocked;
}

/** Record an event; returns badges newly unlocked by it. */
export function recordBadgeEvent(ev: BadgeEvent): BadgeDef[] {
  const s = load();
  const want = new Set<string>();
  if (ev.type === 'play') want.add('first_beat');
  if (ev.type === 'bpm') {
    if (!s.bpms.includes(ev.value)) s.bpms.push(ev.value);
    if (s.bpms.length >= 5) want.add('tempo_explorer');
  }
  if (ev.type === 'stage') {
    if (!s.stages.includes(ev.value)) s.stages.push(ev.value);
    if (['harbour', 'nightmarket', 'tram', 'fireworks'].every((t) => s.stages.includes(t))) want.add('stage_hopper');
  }
  if (ev.type === 'preset') {
    want.add('first_beat');
    if (ev.presetType === 'creative_lab') want.add('creative_lab_pioneer');
    if (ev.category === 'cantonese') want.add('canton_classic');
  }
  const fresh: BadgeDef[] = [];
  for (const id of want) {
    if (!s.unlocked[id]) {
      s.unlocked[id] = Date.now();
      const def = BADGES.find((b) => b.id === id);
      if (def) fresh.push(def);
    }
  }
  save(s);
  return fresh;
}
