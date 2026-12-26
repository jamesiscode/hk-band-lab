import { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  CLASSIC_PRESETS,
  CREATIVE_LAB_PRESETS,
  getPresetCategories,
  type MusicPreset,
  type PresetCategory,
} from '../data/demoSongs';
import { STAGE_LOCALE_BY_ID } from '../data/locales';
import type { Locale, StageThemeId } from '../types/band';

const TAG_NAMES: Record<string, { en: string; zh: string }> = {
  dizi: { en: 'Dizi', zh: '笛子' },
  guzheng: { en: 'Guzheng', zh: '古箏' },
  woodblock: { en: 'Woodblock', zh: '木魚' },
  erhu: { en: 'Erhu', zh: '二胡' },
  chinese_drum: { en: 'Chinese Drum', zh: '中國鼓' },
  gong: { en: 'Gong', zh: '鑼' },
  xylophone: { en: 'Xylophone', zh: '木琴' },
  recorder: { en: 'Recorder', zh: '直笛' },
  piano_melodica: { en: 'Piano/Melodica', zh: '鋼琴/口風琴' },
  guitar_bass: { en: 'Guitar/Bass', zh: '結他/低音' },
  triangle_tambourine: { en: 'Triangle/Tambourine', zh: '三角鐵/鈴鼓' },
  singing_bowl: { en: 'Singing Bowl', zh: '頌缽' },
  full_band: { en: 'Full East-West Band', zh: '中西全樂隊' },
};

const CATEGORIES: { id: PresetCategory; en: string; zh: string }[] = [
  { id: 'cantonese', en: 'Cantonese', zh: '粵語' },
  { id: 'chinese', en: 'Chinese', zh: '中國' },
  { id: 'western', en: 'Western', zh: '西洋' },
  { id: 'celebration', en: 'Celebration', zh: '慶祝' },
];

interface Props {
  open: boolean;
  locale: Locale;
  currentId: string | null;
  unlockedLocales: StageThemeId[];
  onClose: () => void;
  onSelect: (preset: MusicPreset) => void;
}

export function JukeboxDrawer({
  open,
  locale,
  currentId,
  unlockedLocales,
  onClose,
  onSelect,
}: Props) {
  const [tab, setTab] = useState<'classic' | 'creative_lab'>('classic');
  const [cat, setCat] = useState<PresetCategory | 'all'>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const zh = locale === 'zh';
  const classics = CLASSIC_PRESETS.filter(
    (p) => cat === 'all' || getPresetCategories(p).includes(cat)
  );
  const rawList = tab === 'classic' ? classics : CREATIVE_LAB_PRESETS;
  const list = Array.from(new Map(rawList.map((p) => [p.id, p])).values());
  const pill = (active: boolean) =>
    `rounded-full py-1 text-xs font-extrabold cursor-pointer transition-colors ${
      active ? 'bg-amber-500 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-amber-50'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Jukebox"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 sm:px-4 sm:py-3">
          <h2 className="text-base font-extrabold text-slate-900">🎵 {zh ? '音樂庫 Jukebox' : 'Jukebox 音樂庫'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1.5 sm:gap-2 px-3 sm:px-4 pt-3">
          <button type="button" onClick={() => setTab('classic')} className={`flex-1 whitespace-nowrap px-2 text-[11px] sm:px-3 sm:text-xs ${pill(tab === 'classic')}`}>
            🏮 {zh ? '經典歌曲' : 'Classic Songs'} ({CLASSIC_PRESETS.length})
          </button>
          <button type="button" onClick={() => setTab('creative_lab')} className={`flex-1 whitespace-nowrap px-2 text-[11px] sm:px-3 sm:text-xs ${pill(tab === 'creative_lab')}`}>
            🎨 {zh ? '創意實驗室' : 'Creative Labs'} ({CREATIVE_LAB_PRESETS.length})
          </button>
        </div>

        {tab === 'classic' && (
          <div className="flex flex-wrap gap-1.5 px-3 sm:px-4 pt-3">
            <button type="button" onClick={() => setCat('all')} className={`px-3 ${pill(cat === 'all')}`}>
              {zh ? '全部' : 'All'} ({CLASSIC_PRESETS.length})
            </button>
            {CATEGORIES.map((c) => {
              const count = CLASSIC_PRESETS.filter((p) =>
                getPresetCategories(p).includes(c.id)
              ).length;
              return (
                <button key={c.id} type="button" onClick={() => setCat(c.id)} className={`px-3 ${pill(cat === c.id)}`}>
                  {zh ? c.zh : c.en} ({count})
                </button>
              );
            })}
          </div>
        )}

        <ul className="flex-1 space-y-2 overflow-y-auto p-3 sm:p-4">
          {list.map((p) => {
            const stageDef = STAGE_LOCALE_BY_ID[p.recommendedStage];
            const stageUnlocked = unlockedLocales.includes(p.recommendedStage);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect(p)}
                  className={`w-full rounded-2xl border p-3 text-left transition-colors cursor-pointer hover:bg-amber-50 ${
                    currentId === p.id ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      《{p.title.zh}》 <span className="text-xs font-semibold text-slate-500">{p.title.en}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-slate-400">
                      {p.defaultBpm} BPM · {p.timeSignature}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        stageUnlocked
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                          : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                      }`}
                    >
                      <span aria-hidden="true">{stageDef.emoji}</span>
                      <span>{zh ? stageDef.shortZh : stageDef.shortEn}</span>
                      {!stageUnlocked && <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />}
                    </span>
                    {!stageUnlocked && (
                      <span className="text-[10px] font-bold text-amber-700">
                        🎫 {zh ? '客席通行證' : 'Guest Pass'}
                      </span>
                    )}
                  </div>
                  {p.type === 'creative_lab' && (
                    <>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {p.featuredInstruments?.map((t) => (
                          <span key={t} className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                            {TAG_NAMES[t] ? (zh ? TAG_NAMES[t].zh : TAG_NAMES[t].en) : t}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-500">{zh ? p.description?.zh : p.description?.en}</p>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
