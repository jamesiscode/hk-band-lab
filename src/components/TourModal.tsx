import { useEffect, useState } from 'react';
import { Check, MapPin, Play, Trophy, Volume2, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { STAGE_LOCALE_BY_ID } from '../data/locales';
import {
  getLevelProgress,
  getMissionsForLevel,
  LEVEL_BY_ID,
  MISSION_LEVELS,
  TOTAL_MISSIONS,
  type MissionDef,
  type MissionLevel,
} from '../data/tour';
import type { Locale, StageThemeId } from '../types/band';
import {
  isSpeechSupported,
  playExampleNotes,
  speakText,
} from '../utils/missionAudio';

export interface TourModalProps {
  open: boolean;
  locale: Locale;
  nickname: string;
  completedIds: string[];
  activeMissionId: string | null;
  unlockedLocales: StageThemeId[];
  currentStageTheme: StageThemeId;
  onClose: () => void;
  onStartMission: (missionId: string) => void;
  onVisitStage: (stageId: StageThemeId) => void;
}

export function missionReadAloudText(mission: MissionDef, locale: Locale): string {
  const zh = locale === 'zh';
  const stepWord = I18N[locale].stepWord;
  const parts = mission.steps.map(
    (s, i) => `${stepWord} ${i + 1}: ${zh ? s.zh : s.en}`
  );
  return `${zh ? mission.titleZh : mission.titleEn}. ${parts.join('. ')}`;
}

export function TourModal({
  open,
  locale,
  nickname,
  completedIds,
  activeMissionId,
  unlockedLocales,
  currentStageTheme,
  onClose,
  onStartMission,
  onVisitStage,
}: TourModalProps) {
  const [level, setLevel] = useState<MissionLevel>('easy');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const zh = locale === 'zh';
  const copy = I18N[locale];
  const completedCount = completedIds.length;
  const progressPct = Math.round((completedCount / TOTAL_MISSIONS) * 100);
  const levelDef = LEVEL_BY_ID[level];
  const missions = getMissionsForLevel(level);
  const stageDef = STAGE_LOCALE_BY_ID[levelDef.stageId];
  const stageUnlocked = unlockedLocales.includes(levelDef.stageId);
  const levelDone = getLevelProgress(level, completedIds);
  const title = copy.passportTitle.replace(
    '{nickname}',
    nickname || (zh ? '小樂手' : 'Little Musician')
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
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
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{title}</h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                  {completedCount}/{TOTAL_MISSIONS}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-600">{copy.tourSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="shrink-0 cursor-pointer rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80"
            role="progressbar"
            aria-label={copy.overallProgress}
            aria-valuemin={0}
            aria-valuemax={TOTAL_MISSIONS}
            aria-valuenow={completedCount}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div role="tablist" className="mt-3 grid grid-cols-3 gap-1.5">
            {MISSION_LEVELS.map((l) => {
              const done = getLevelProgress(l.id, completedIds);
              const selected = l.id === level;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setLevel(l.id)}
                  className={`cursor-pointer rounded-2xl border-2 px-2 py-1.5 text-center text-xs font-extrabold transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-amber-50'
                  }`}
                >
                  <div>
                    <span aria-hidden="true">{l.emoji}</span> {zh ? l.nameZh : l.nameEn}
                  </div>
                  <div className="text-[10px] font-bold opacity-70">
                    {done}/7 · {zh ? l.ageZh : l.ageEn}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                stageUnlocked
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span aria-hidden="true">{stageDef.emoji}</span>
              <span>{zh ? stageDef.nameZh : stageDef.nameEn}</span>
              <span aria-hidden="true">{stageUnlocked ? '✅' : '🔒'}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                levelDone >= 7
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span aria-hidden="true">{levelDef.trophyEmoji}</span>
              <span>{zh ? levelDef.trophyZh : levelDef.trophyEn}</span>
              <span aria-hidden="true">{levelDone >= 7 ? '✅' : '🔒'}</span>
            </span>
            {stageUnlocked && currentStageTheme !== levelDef.stageId && (
              <button
                type="button"
                onClick={() => onVisitStage(levelDef.stageId)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-amber-950 hover:bg-amber-200"
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span>{copy.visitStage}</span>
              </button>
            )}
          </div>
        </div>

        <ul className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {missions.map((m) => {
            const done = completedIds.includes(m.id);
            const isActive = activeMissionId === m.id;
            return (
              <li
                key={m.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  done
                    ? 'border-emerald-300 bg-emerald-50/75'
                    : isActive
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-slate-200 bg-slate-50/75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xl" aria-hidden="true">{m.emoji}</span>
                    <h3 className="truncate text-sm font-extrabold text-slate-900">
                      {m.number}. {zh ? m.titleZh : m.titleEn}
                    </h3>
                  </div>
                  {done ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {copy.completedLabel}
                    </span>
                  ) : isActive ? (
                    <span className="shrink-0 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900">
                      {copy.activeMission}
                    </span>
                  ) : null}
                </div>

                <ol className="mt-2 space-y-1 text-xs font-bold text-slate-700">
                  {m.steps.map((s, i) => (
                    <li key={s.id} className="flex gap-1.5">
                      <span className="shrink-0 text-slate-400">{i + 1}.</span>
                      <span>{zh ? s.zh : s.en}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playExampleNotes(m.exampleNotes, m.exampleScale)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.hearExample}</span>
                  </button>
                  {isSpeechSupported() && (
                    <button
                      type="button"
                      onClick={() => speakText(missionReadAloudText(m, locale), locale)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-extrabold text-purple-800 hover:bg-purple-100"
                    >
                      <span aria-hidden="true">🗣️</span>
                      <span>{copy.readShort}</span>
                    </button>
                  )}
                  {!done && (
                    <button
                      type="button"
                      onClick={() => onStartMission(m.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition-opacity hover:opacity-90"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>{isActive ? copy.guideMe : copy.startMission}</span>
                    </button>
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
