import { Check, Trophy, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import { HK_STAGE_LOCALES, STAGE_LOCALE_BY_ID } from '../data/locales';
import { getTourStopForStage } from '../data/tour';
import type {
  BandSong,
  InstrumentDef,
  InstrumentId,
  Locale,
  StageThemeId,
} from '../types/band';
import { TIME_SIGNATURES } from '../utils/musicMath';
import { BandCharacterSvg, type LookDirection } from './BandCharacterSvg';

export type { StageThemeId };

export const STAGE_THEMES: ReadonlyArray<{
  id: StageThemeId;
  src: string;
  emoji: string;
  en: string;
  zh: string;
}> = HK_STAGE_LOCALES.map((loc) => ({
  id: loc.id,
  src: loc.src,
  emoji: loc.emoji,
  en: loc.shortEn,
  zh: loc.shortZh,
}));

export interface FullBandStageProps {
  locale: Locale;
  song: BandSong;
  stageTheme: StageThemeId;
  unlockedLocales: StageThemeId[];
  lockedClueStage: StageThemeId | null;
  classicSongsPlayedCount: number;
  effectiveTotalSteps: number;
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  hitCounts: Record<InstrumentId, number>;
  isPlaying: boolean;
  currentStep: number;
  countInBeat: number | null;
  onSelectCharacter: (instrumentId: InstrumentId) => void;
  onSelectStage: (stageId: StageThemeId) => void;
  onDismissLockedClue: () => void;
  onOpenTour: () => void;
}

export type BandStageProps = FullBandStageProps;

function FullBandStage({
  locale,
  song,
  stageTheme,
  unlockedLocales,
  lockedClueStage,
  classicSongsPlayedCount,
  effectiveTotalSteps,
  selectedInstrument,
  activeInstruments,
  tappedInstrument,
  hitCounts,
  isPlaying,
  currentStep,
  countInBeat,
  onSelectCharacter,
  onSelectStage,
  onDismissLockedClue,
  onOpenTour,
}: FullBandStageProps) {
  const copy = I18N[locale];
  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );

  const anySolo = enabledInstruments.some(
    (inst) => song.tracks[inst.id].solo
  );

  const count = enabledInstruments.length;
  const characterSizeClass =
    count <= 4
      ? 'h-44 w-44 sm:h-56 sm:w-56 lg:h-64 lg:w-64'
      : 'h-36 w-36 sm:h-44 sm:w-44 lg:h-48 lg:w-48';

  const useStaggeredRows = count >= 5;
  const backCount = useStaggeredRows ? Math.floor(count / 2) : 0;
  const backRow = useStaggeredRows ? enabledInstruments.slice(0, backCount) : [];
  const frontRow = useStaggeredRows
    ? enabledInstruments.slice(backCount)
    : enabledInstruments;

  const xPosById: Partial<Record<InstrumentId, number>> = {};
  const assignRowPositions = (row: InstrumentDef[]) => {
    row.forEach((inst, idx) => {
      xPosById[inst.id] = row.length === 1 ? 0.5 : idx / (row.length - 1);
    });
  };
  if (useStaggeredRows) {
    assignRowPositions(backRow);
    assignRowPositions(frontRow);
  } else {
    assignRowPositions(frontRow);
  }

  const { beatGroupSize } = TIME_SIGNATURES[song.timeSignature];
  const beatIdx = Math.floor(currentStep / beatGroupSize);
  const grooveDurationSec = (120 / Math.max(40, song.bpm)).toFixed(3);

  const isGuestPass = !unlockedLocales.includes(stageTheme);
  const currentStageLocale = STAGE_LOCALE_BY_ID[stageTheme];
  const activeClueDef =
    lockedClueStage !== null && !unlockedLocales.includes(lockedClueStage)
      ? STAGE_LOCALE_BY_ID[lockedClueStage]
      : null;
  const activeClueStop = activeClueDef
    ? getTourStopForStage(activeClueDef.id)
    : undefined;

  const getClueProgressLabel = (id: StageThemeId): string | null => {
    if (id === 'nightmarket') {
      return `${Math.min(count, 4)}/4 ${copy.membersUnit}`;
    }
    if (id === 'tram') {
      return `${Math.min(classicSongsPlayedCount, 2)}/2 ${copy.songsUnit}`;
    }
    if (id === 'fireworks') {
      return `${Math.min(effectiveTotalSteps, 32)}/32 ${copy.stepsUnit}`;
    }
    return null;
  };

  const renderCharacter = (inst: InstrumentDef, stageIdx: number) => {
    const track = song.tracks[inst.id];
    const isSelected = selectedInstrument === inst.id;
    const isTapped = tappedInstrument === inst.id;
    const isFiring = activeInstruments.includes(inst.id) || isTapped;
    const effectivelyMuted =
      track.muted || track.volume <= 0 || (anySolo && !track.solo);

    const myX = xPosById[inst.id] ?? 0.5;
    let lookDirection: LookDirection = 'center';

    if (!isPlaying) {
      if (tappedInstrument && tappedInstrument !== inst.id) {
        const tapX = xPosById[tappedInstrument] ?? 0.5;
        if (tapX < myX - 0.05) lookDirection = 'left';
        else if (tapX > myX + 0.05) lookDirection = 'right';
      }
    } else if (!isFiring && !effectivelyMuted) {
      const otherFiring = activeInstruments.filter(
        (id) => id !== inst.id && xPosById[id] !== undefined
      );
      if (otherFiring.length > 0) {
        const avgX =
          otherFiring.reduce((sum, id) => sum + (xPosById[id] ?? 0.5), 0) /
          otherFiring.length;
        if (avgX < myX - 0.05) lookDirection = 'left';
        else if (avgX > myX + 0.05) lookDirection = 'right';
        else lookDirection = (beatIdx + stageIdx) % 2 === 0 ? 'left' : 'right';
      } else {
        const cycle = (beatIdx + stageIdx) % 4;
        if (cycle === 1) {
          lookDirection = myX > 0.05 ? 'left' : 'right';
        } else if (cycle === 3) {
          lookDirection = myX < 0.95 ? 'right' : 'left';
        }
      }
    }

    const shouldGroove =
      isPlaying && !isFiring && !isTapped && !effectivelyMuted;
    const grooveDelaySec = (
      -((stageIdx % 4) * (15 / Math.max(40, song.bpm)))
    ).toFixed(3);

    return (
      <button
        key={inst.id}
        type="button"
        onClick={() => onSelectCharacter(inst.id)}
        className={`group relative flex flex-col items-center cursor-pointer transition-transform duration-150 hover:z-30 hover:-translate-y-1 active:scale-95 focus:outline-none ${
          isSelected ? 'z-30' : 'z-10'
        }`}
      >
        {/* Soft borderless radial floor glow beneath selected character */}
        {isSelected && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 h-6 w-28 sm:w-36 rounded-full blur-[4px] opacity-75 transition-all duration-200"
            style={{
              background: `radial-gradient(ellipse at center, ${inst.color}55 0%, ${inst.color}24 55%, transparent 100%)`,
              boxShadow: `0 0 20px ${inst.color}44`,
            }}
          />
        )}

        {/* Soft grounded floor shadow beneath every character's feet */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-7 h-3.5 w-24 sm:w-32 rounded-full bg-amber-950/20 blur-[3px]"
        />

        <div
          className={`relative z-10 ${
            isTapped
              ? 'anim-stage-tap-bounce'
              : shouldGroove
                ? 'anim-idle-groove'
                : ''
          }`}
          style={
            shouldGroove
              ? {
                  animationDuration: `${grooveDurationSec}s`,
                  animationDelay: `${grooveDelaySec}s`,
                }
              : undefined
          }
        >
          <BandCharacterSvg
            instrumentId={inst.id}
            active={isFiring && !effectivelyMuted}
            hitCount={effectivelyMuted ? 0 : (hitCounts[inst.id] ?? 0)}
            lookDirection={lookDirection}
            className={`${characterSizeClass} transition-opacity duration-150 ${
              effectivelyMuted ? 'opacity-40' : 'opacity-100'
            }`}
          />
        </div>

        <span
          className={`relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full transition-all ${
            isSelected
              ? 'bg-white px-3.5 py-1 text-xs font-extrabold text-slate-900 shadow-md sm:text-sm'
              : 'bg-white/85 px-3 py-0.5 text-xs font-extrabold text-slate-700 shadow-xs backdrop-blur-[2px] group-hover:bg-white'
          }`}
          style={
            isSelected
              ? {
                  border: `2px solid ${inst.color}`,
                  boxShadow: `0 4px 14px ${inst.color}40`,
                }
              : undefined
          }
        >
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: inst.color }}
          />
          {copy.shortNames[inst.id]}
        </span>
      </button>
    );
  };

  return (
    <section
      aria-label={copy.stageSubtitle}
      className="relative flex flex-1 min-h-[300px] sm:min-h-[340px] lg:min-h-[380px] flex-col justify-end overflow-hidden bg-[#f7ebd8]"
    >
      {/* Layer 1: Zero-flicker crisp preloaded local .webp backdrops */}
      {HK_STAGE_LOCALES.map((t) => (
        <img
          key={t.id}
          src={t.src}
          alt=""
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center blur-0 saturate-95 contrast-100 transition-opacity duration-500 ${
            t.id === stageTheme ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Layer 2: Smooth bottom ~18% vertical fade into cream stage terrace floor (#f7ebd8) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] min-h-[54px] bg-[linear-gradient(to_top,#f7ebd8_0%,#f7ebd8_35%,rgba(247,235,216,0.72)_68%,rgba(247,235,216,0)_100%)]"
      />

      {/* Layer 3: Floating HK Locale Stage Switcher + Guest Pass + Unlock Clue Bubble */}
      <div className="pointer-events-none absolute inset-x-3 top-2.5 z-30 flex flex-col items-center gap-1.5">
        <div
          role="group"
          aria-label={copy.stageBackdrop}
          className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/80 bg-white/90 p-1 shadow-md backdrop-blur-sm"
        >
          {HK_STAGE_LOCALES.map((loc) => {
            const isUnlocked = unlockedLocales.includes(loc.id);
            const isCurrent = loc.id === stageTheme;
            const isActiveUnlocked = isCurrent && isUnlocked;
            const shortLabel = locale === 'zh' ? loc.shortZh : loc.shortEn;
            const fullLabel = locale === 'zh' ? loc.nameZh : loc.nameEn;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectStage(loc.id)}
                aria-pressed={isActiveUnlocked}
                title={
                  isUnlocked
                    ? `${fullLabel} (${copy.unlockedLabel})`
                    : `${fullLabel} (${copy.lockedLabel})`
                }
                aria-label={
                  isUnlocked
                    ? `${fullLabel} (${copy.unlockedLabel})`
                    : `${fullLabel} (${copy.lockedLabel})`
                }
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold transition-all cursor-pointer ${
                  isUnlocked
                    ? isActiveUnlocked
                      ? 'bg-amber-400 text-slate-900 shadow-xs'
                      : 'text-slate-700 hover:bg-amber-50 hover:text-slate-900'
                    : 'bg-slate-100/80 text-slate-400 opacity-65 hover:opacity-90'
                }`}
              >
                <span aria-hidden="true">{loc.emoji}</span>
                <span
                  className={
                    isActiveUnlocked ? 'inline' : 'hidden sm:inline'
                  }
                >
                  {shortLabel}
                </span>
                {isUnlocked ? (
                  <Check
                    className={`h-3 w-3 shrink-0 ${
                      isActiveUnlocked ? 'text-slate-900' : 'text-emerald-600'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <span className="text-[11px] leading-none" aria-hidden="true">
                    🔒
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Jukebox Guest Performance Pass Pill */}
        {isGuestPass && (
          <button
            type="button"
            onClick={() => onSelectStage(stageTheme)}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50/95 px-3 py-1 text-[11px] font-extrabold text-amber-900 shadow-sm backdrop-blur-xs hover:bg-amber-100 cursor-pointer"
          >
            <span aria-hidden="true">🎫</span>
            <span>
              {copy.guestPassBadge} ·{' '}
              {locale === 'zh'
                ? currentStageLocale.nameZh
                : currentStageLocale.nameEn}
            </span>
            <span aria-hidden="true">🔒</span>
          </button>
        )}

        {/* Friendly Bilingual Clue Bubble when a locked stage is tapped */}
        {activeClueDef && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto anim-clue-pop relative w-full max-w-sm rounded-2xl border-2 border-amber-300 bg-white/95 px-3.5 py-2.5 text-left shadow-xl backdrop-blur-sm"
          >
            <span
              aria-hidden="true"
              className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l-2 border-t-2 border-amber-300 bg-white"
            />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <span aria-hidden="true">{activeClueDef.emoji}</span>
                  <span aria-hidden="true">🔒</span>
                  <span>
                    {locale === 'zh'
                      ? activeClueDef.nameZh
                      : activeClueDef.nameEn}
                  </span>
                  {activeClueStop && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                      {locale === 'zh'
                        ? activeClueStop.missionTitleZh
                        : activeClueStop.missionTitleEn}
                    </span>
                  )}
                  {getClueProgressLabel(activeClueDef.id) && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {getClueProgressLabel(activeClueDef.id)}
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold leading-snug text-slate-600">
                  {locale === 'zh'
                    ? activeClueDef.clueZh
                    : activeClueDef.clueEn}
                </p>
                {stageTheme === activeClueDef.id && (
                  <p className="text-[11px] font-bold text-amber-700">
                    🎫 {copy.guestPassHint}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDismissLockedClue();
                    onOpenTour();
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-xs transition-transform hover:brightness-105 active:scale-95 cursor-pointer"
                >
                  <Trophy className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.openTour}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onDismissLockedClue}
                aria-label={copy.close}
                className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Woodblock Count-In Overlay */}
      {countInBeat !== null && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center"
        >
          <div
            key={`countin-${countInBeat}`}
            className="anim-countin-pop flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-amber-400 via-orange-400 to-rose-500 text-6xl sm:text-7xl font-extrabold text-white shadow-[0_14px_36px_rgba(245,158,11,0.45)]"
          >
            {countInBeat}
          </div>
        </div>
      )}

      {/* Airy Centered Band Performers */}
      <div className="relative z-10 flex w-full flex-col items-center justify-end px-3 pb-4 pt-14 sm:px-6 sm:pb-6 sm:pt-16">
        {enabledInstruments.length === 0 ? (
          <div className="my-8 flex flex-col items-center gap-3 rounded-3xl bg-white/90 px-6 py-5 text-center shadow-sm backdrop-blur-xs">
            <p className="text-sm font-extrabold text-slate-700">
              {copy.emptyStageHint}
            </p>
          </div>
        ) : useStaggeredRows ? (
          <div className="flex w-full flex-col items-center justify-end">
            {/* Back row slightly tucked behind front row so 5-10 large puppets fit comfortably */}
            <div className="relative z-10 -mb-5 flex flex-wrap items-end justify-center gap-x-1 gap-y-1 sm:-mb-7 sm:gap-x-3 lg:-mb-9 lg:gap-x-5">
              {backRow.map((inst, idx) => renderCharacter(inst, idx))}
            </div>
            {/* Front row */}
            <div className="relative z-20 flex flex-wrap items-end justify-center gap-x-1 gap-y-1 sm:gap-x-3 lg:gap-x-5">
              {frontRow.map((inst, idx) =>
                renderCharacter(inst, backRow.length + idx)
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-2 sm:gap-6 md:gap-10">
            {frontRow.map((inst, idx) => renderCharacter(inst, idx))}
          </div>
        )}
      </div>
    </section>
  );
}

export function BandStage(props: BandStageProps) {
  return <FullBandStage {...props} />;
}
