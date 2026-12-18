import { X } from 'lucide-react';
import { MISSIONS, type Mission } from '../data/missions';
import type { Locale } from '../types/band';

export function MissionsModal({
  open,
  locale,
  completed,
  onClose,
  onTry,
}: {
  open: boolean;
  locale: Locale;
  completed: string[];
  onClose: () => void;
  onTry: (m: Mission) => void;
}) {
  if (!open) return null;
  const zh = locale === 'zh';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Missions">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold">🎯 {zh ? '節奏任務' : 'Beat Missions'} ({completed.length}/{MISSIONS.length})</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="space-y-2">
          {MISSIONS.map((m) => {
            const done = completed.includes(m.id);
            return (
              <li key={m.id} className={`rounded-2xl border p-3 ${done ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{m.emoji}</span>
                  <div className="text-sm font-extrabold text-slate-900">{zh ? m.titleZh : m.titleEn}</div>
                  {done && (
                    <span className="ml-auto rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-extrabold text-white">
                      ✅ {zh ? '已完成' : 'Completed'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold italic text-slate-500">{zh ? m.clueZh : m.clueEn}</p>
                <p className="mt-1 text-xs font-bold text-slate-700">{zh ? m.goalZh : m.goalEn}</p>
                {!done && (
                  <button type="button" onClick={() => onTry(m)} className="mt-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3 py-1.5 text-xs font-extrabold text-white hover:opacity-90 cursor-pointer">
                    {zh ? '開始任務' : 'Try Mission'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
