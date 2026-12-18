import { useEffect } from 'react';
import { Check, MapPin, Play, Share2, Trophy, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { STAGE_LOCALE_BY_ID } from '../data/locales';
import { HK_BAND_TOUR_STOPS, type TourStopId } from '../data/tour';
import type { Locale, StageThemeId } from '../types/band';

export interface TourModalProps {
  open: boolean;
  locale: Locale;
  completedIds: TourStopId[];
  unlockedLocales: StageThemeId[];
  currentStageTheme: StageThemeId;
  enabledCount: number;
  activeWithNotesCount: number;
  classicSongsPlayedCount: number;
  effectiveTotalSteps: number;
  onClose: () => void;
  onTryStop: (stopId: TourStopId) => void;
  onVisitStage: (stageId: StageThemeId) => void;
  onOpenShare: () => void;
}

export function TourModal({
  open,
  locale,
  completedIds,
  unlockedLocales,
  currentStageTheme,
  enabledCount,
  activeWithNotesCount,
  classicSongsPlayedCount,
  effectiveTotalSteps,
  onClose,
  onTryStop,
  onVisitStage,
  onOpenShare,
}: TourModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const zh = locale === 'zh';
  const copy = I18N[locale];
  const totalCount = HK_BAND_TOUR_STOPS.length;
  const completedCount = completedIds.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  const getStopProgressPill = (stopId: TourStopId): string | null => {
    if (stopId === 'stop_nightmarket') {
      return `${Math.min(enabledCount, 4)}/4 ${copy.membersUnit}`;
    }
    if (stopId === 'stop_tram') {
      return `${Math.min(classicSongsPlayedCount, 2)}/2 ${copy.songsUnit}`;
    }
    if (stopId === 'stop_fireworks') {
      return `${Math.min(effectiveTotalSteps, 32)}/32 ${copy.stepsUnit} · ${Math.min(activeWithNotesCount, 6)}/6 ${copy.instrumentsUnit}`;
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.tourTitle}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-100 bg-gradient-to-r from-amber-50/90 via-white to-rose-50/80 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-slate-900 shadow-xs">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {copy.tourTitle}
                </h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                  {completedCount}/{totalCount}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                {copy.tourSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="shrink-0 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <ul className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {HK_BAND_TOUR_STOPS.map((stop) => {
            const done = completedIds.includes(stop.id);
            const stageDef = stop.unlocksStage
              ? STAGE_LOCALE_BY_ID[stop.unlocksStage]
              : stop.stageId
                ? STAGE_LOCALE_BY_ID[stop.stageId]
                : null;
            const stageUnlocked = stop.stageId
              ? unlockedLocales.includes(stop.stageId)
              : false;
            const isOnStageNow =
              stop.stageId !== undefined && currentStageTheme === stop.stageId;
            const progressPill = !done ? getStopProgressPill(stop.id) : null;

            return (
              <li
                key={stop.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  done
                    ? 'border-emerald-300 bg-emerald-50/75'
                    : 'border-slate-200 bg-slate-50/75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700 shadow-2xs border border-slate-200/80">
                      <span aria-hidden="true">{stop.isBonus ? '⭐' : stop.emoji}</span>
                      <span>{zh ? stop.stopLabelZh : stop.stopLabelEn}</span>
                    </span>

                    {stop.openDay1 && (
                      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-800">
                        {copy.openDay1}
                      </span>
                    )}
                    {stop.isBonus && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
                        {copy.bonusMastery}
                      </span>
                    )}
                  </div>

                  {done ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {copy.completedLabel}
                    </span>
                  ) : (
                    progressPill && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                        {progressPill}
                      </span>
                    )
                  )}
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xl" aria-hidden="true">
                    {stop.badgeEmoji}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {zh ? stop.missionTitleZh : stop.missionTitleEn}
                  </h3>
                </div>

                <p className="mt-1 text-xs font-semibold italic text-slate-500">
                  {zh ? stop.clueZh : stop.clueEn}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-700">
                  {zh ? stop.goalZh : stop.goalEn}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                      done
                        ? 'border border-emerald-300 bg-white text-emerald-900'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <span aria-hidden="true">{stop.badgeEmoji}</span>
                    <span>{zh ? stop.badgeNameZh : stop.badgeNameEn}</span>
                    <span aria-hidden="true">{done ? '✅' : '🔒'}</span>
                  </span>

                  {stop.unlocksStage && stageDef && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                        stageUnlocked
                          ? 'border border-amber-300 bg-amber-50 text-amber-900'
                          : 'border border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <span aria-hidden="true">{stageDef.emoji}</span>
                      <span>{zh ? stageDef.shortZh : stageDef.shortEn}</span>
                      <span aria-hidden="true">{stageUnlocked ? '✅' : '🔒'}</span>
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {!done && stop.hasTryAction && (
                    <button
                      type="button"
                      onClick={() => onTryStop(stop.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>{copy.tryMission}</span>
                    </button>
                  )}

                  {!done && stop.id === 'stop_producer' && (
                    <button
                      type="button"
                      onClick={onOpenShare}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3.5 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 cursor-pointer"
                    >
                      <Share2 className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.shareNow}</span>
                    </button>
                  )}

                  {stop.stageId && stageUnlocked && !isOnStageNow && (
                    <button
                      type="button"
                      onClick={() => onVisitStage(stop.stageId!)}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer"
                    >
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.visitStage}</span>
                    </button>
                  )}

                  {stop.stageId && stageUnlocked && isOnStageNow && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/30 px-2.5 py-1 text-[11px] font-extrabold text-amber-950">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.onStageNow}</span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
