import { Check, Circle, Volume2, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { MissionDef, MissionStepStatus } from '../data/tour';
import type { Locale } from '../types/band';

export interface LiveCoachBannerProps {
  locale: Locale;
  mission: MissionDef;
  statuses: MissionStepStatus[];
  /** True right after the mission finished. */
  completed: boolean;
  hasNextMission: boolean;
  onHearExample: () => void;
  onNextMission: () => void;
  onClose: () => void;
}

export function LiveCoachBanner({
  locale,
  mission,
  statuses,
  completed,
  hasNextMission,
  onHearExample,
  onNextMission,
  onClose,
}: LiveCoachBannerProps) {
  const copy = I18N[locale];
  const zh = locale === 'zh';
  const firstOpenIdx = statuses.findIndex((s) => !s.done);

  return (
    <div
      role="region"
      aria-label={copy.coachLabel}
      aria-live="polite"
      className="border-b-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-rose-50 px-3 py-1.5 shadow-sm sm:px-6 sm:py-2"
    >
      <div className="mx-auto flex max-w-7xl 2xl:max-w-[1480px] flex-wrap items-center gap-x-4 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xl" aria-hidden="true">
            {completed ? '🎉' : mission.emoji}
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-amber-700">
              {copy.coachLabel}
            </div>
            <div className="truncate text-sm font-extrabold text-slate-900">
              {zh ? mission.titleZh : mission.titleEn}
            </div>
          </div>
        </div>

        <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {statuses.map(({ step, done }, idx) => {
            const isNext = !completed && idx === firstOpenIdx;
            return (
              <li
                key={step.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold sm:text-xs ${
                  done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : isNext
                      ? 'border-amber-400 bg-white text-slate-900 shadow-xs ring-2 ring-amber-300/60'
                      : 'border-slate-200 bg-white/80 text-slate-500'
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                )}
                <span>{zh ? step.zh : step.en}</span>
              </li>
            );
          })}
        </ol>

        <div className="flex shrink-0 items-center gap-1.5">
          {completed && hasNextMission && (
            <button
              type="button"
              onClick={onNextMission}
              className="rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:opacity-90 cursor-pointer"
            >
              {copy.nextMission}
            </button>
          )}
          <button
            type="button"
            onClick={onHearExample}
            className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-extrabold text-sky-800 hover:bg-sky-100 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.hearExample}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
