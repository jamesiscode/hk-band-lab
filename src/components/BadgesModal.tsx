import { X } from 'lucide-react';
import { BADGES, getUnlockedBadges } from '../data/badges';
import type { Locale } from '../types/band';

export function BadgesModal({ open, locale, onClose }: { open: boolean; locale: Locale; onClose: () => void }) {
  if (!open) return null;
  const zh = locale === 'zh';
  const unlocked = getUnlockedBadges();
  const count = BADGES.filter((b) => unlocked[b.id]).length;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Badges">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold">🏆 {zh ? '成就徽章' : 'Badges'} ({count}/{BADGES.length})</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="space-y-2">
          {BADGES.map((b) => {
            const got = !!unlocked[b.id];
            return (
              <li key={b.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${got ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                <span className={`text-3xl ${got ? '' : 'grayscale'}`}>{b.emoji}</span>
                <div>
                  <div className="text-sm font-extrabold text-slate-900">{zh ? b.title.zh : b.title.en}</div>
                  <div className="text-xs font-semibold text-slate-500">{zh ? b.desc.zh : b.desc.en}</div>
                </div>
                <span className="ml-auto text-lg">{got ? '✅' : '🔒'}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
