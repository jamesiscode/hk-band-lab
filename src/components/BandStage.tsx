import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, MapPin, Play, Square, Trophy, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import { HK_STAGE_LOCALES, STAGE_LOCALE_BY_ID } from '../data/locales';
import { getLevelForStage, type HighlightTarget } from '../data/tour';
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
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  hitCounts: Record<InstrumentId, number>;
  isPlaying: boolean;
  currentStep: number;
  countInBeat: number | null;
  onSelectCharacter?: (instrumentId: InstrumentId) => void;
  onRemoveCharacter: (instrumentId: InstrumentId) => void;
  onTogglePlay: () => void;
  onSelectStage: (stageId: StageThemeId) => void;
  onDismissLockedClue: () => void;
  onOpenTour: () => void;
  nickname: string;
  highlightTarget?: HighlightTarget;
}

export type BandStageProps = FullBandStageProps;

function FullBandStage({
  locale,
  song,
  stageTheme,
  unlockedLocales,
  lockedClueStage,
  selectedInstrument,
  activeInstruments,
  tappedInstrument,
  hitCounts,
  isPlaying,
  currentStep,
  countInBeat,
  onRemoveCharacter,
  onTogglePlay,
  onSelectStage,
  onDismissLockedClue,
  onOpenTour,
  nickname,
  highlightTarget,
}: FullBandStageProps) {
  const copy = I18N[locale];
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const [activeLocaleId, setActiveLocaleId] = useState<StageThemeId>(stageTheme);
  const [prevLocaleId, setPrevLocaleId] = useState<StageThemeId | null>(null);
  const [isRevealed, setIsRevealed] = useState(true);
  const activeLocaleRef = useRef<StageThemeId>(stageTheme);

  useEffect(() => {
    if (stageTheme === activeLocaleRef.current) return;
    const outgoing = activeLocaleRef.current;
    activeLocaleRef.current = stageTheme;
    setPrevLocaleId(outgoing);
    setActiveLocaleId(stageTheme);
    setIsRevealed(false);

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsRevealed(true);
      });
    });

    const timer = window.setTimeout(() => {
      setPrevLocaleId(null);
    }, 700);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [stageTheme]);

  useEffect(() => {
    if (!pickerOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        pickerRef.current &&
        event.target instanceof Node &&
        !pickerRef.current.contains(event.target)
      ) {
        setPickerOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [pickerOpen]);

  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );

  const anySolo = enabledInstruments.some(
    (inst) => song.tracks[inst.id].solo
  );

  const count = enabledInstruments.length;
  const characterSizeClass =
    count <= 4
      ? 'h-24 w-24 sm:h-48 sm:w-48 lg:h-60 lg:w-60'
      : 'h-16 w-16 sm:h-36 sm:w-36 lg:h-48 lg:w-48';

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
  const activeClueLevel = activeClueDef
    ? getLevelForStage(activeClueDef.id)
    : undefined;
  const stageBadge = nickname
    ? copy.stageOf.replace('{nickname}', nickname)
    : null;

  const renderCharacter = (inst: InstrumentDef, stageIdx: number) => {
    const track = song.tracks[inst.id];
    const isSelected = selectedInstrument === inst.id;
    const isTapped = tappedInstrument === inst.id;
    const isFiring = activeInstruments.includes(inst.id) || isTapped;
    const effectivelyMuted =
      track.muted || track.volume <= 0 || (anySolo && !track.solo);
    const removeLabel = copy.tapToRemoveFromStage.replace(
      '{name}',
      copy.shortNames[inst.id]
    );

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
        onClick={() => onRemoveCharacter(inst.id)}
        aria-label={removeLabel}
        title={removeLabel}
        className={`group relative flex flex-col items-center cursor-pointer transition-transform duration-150 hover:z-30 hover:-translate-y-1 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          isSelected ? 'z-30' : 'z-10'
        }`}
      >
        {/* Soft borderless radial floor glow beneath selected character */}
        {isSelected && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 sm:bottom-7 h-5 sm:h-6 w-14 sm:w-28 rounded-full blur-[4px] opacity-75 transition-all duration-200"
            style={{
              background: `radial-gradient(ellipse at center, ${inst.color}55 0%, ${inst.color}24 55%, transparent 100%)`,
              boxShadow: `0 0 20px ${inst.color}44`,
            }}
          />
        )}

        {/* Soft grounded floor shadow beneath every character's feet */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 sm:bottom-7 h-3 sm:h-3.5 w-14 sm:w-28 rounded-full bg-amber-950/20 blur-[3px]"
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
          className={`relative z-10 mt-0.5 inline-flex items-center gap-1 sm:mt-1 sm:gap-1.5 rounded-full transition-all ${
            isSelected
              ? 'bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-900 shadow-md sm:px-3 sm:py-1 sm:text-xs'
              : 'bg-white/85 px-2 py-0.5 text-[10px] font-extrabold text-slate-700 shadow-xs backdrop-blur-[2px] group-hover:bg-white sm:px-3 sm:py-1 sm:text-xs'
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
            className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: inst.color }}
          />
          {copy.shortNames[inst.id]}
        </span>
      </button>
    );
  };

  const activeBackdrop = STAGE_LOCALE_BY_ID[activeLocaleId];
  const prevBackdrop = prevLocaleId ? STAGE_LOCALE_BY_ID[prevLocaleId] : null;
  const mountedBackdrops =
    prevBackdrop && prevBackdrop.id !== activeBackdrop.id
      ? [prevBackdrop, activeBackdrop]
      : [activeBackdrop];

  return (
    <section
      aria-label={copy.stageSubtitle}
      className="relative z-0 flex flex-1 min-h-[200px] sm:min-h-[260px] lg:min-h-[220px] xl:min-h-[250px] flex-col justify-end overflow-hidden bg-[#f7ebd8]"
    >
      {/* Layer 1: Zero-flicker active + previous local .webp backdrops */}
      {mountedBackdrops.map((t) => {
        const isCurrent = t.id === activeBackdrop.id;
        return (
          <img
            key={t.id}
            src={t.src}
            alt=""
            draggable={false}
            decoding="async"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center blur-0 saturate-95 contrast-100 transition-opacity duration-500 ${
              isCurrent ? (isRevealed ? 'opacity-100' : 'opacity-0') : 'opacity-100'
            }`}
          />
        );
      })}

      {/* Layer 2: Smooth bottom ~18% vertical fade into cream stage terrace floor (#f7ebd8) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] min-h-[54px] bg-[linear-gradient(to_top,#f7ebd8_0%,#f7ebd8_35%,rgba(247,235,216,0.72)_68%,rgba(247,235,216,0)_100%)]"
      />

      {/* Play / Stop button: top-right header row on mobile, bottom-right beside performers on sm+ */}
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? copy.stop : copy.play}
        title={isPlaying ? copy.stop : copy.play}
        className={`${highlightTarget === 'play' ? 'anim-coach-pulse ' : ''}absolute right-2.5 top-2.5 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/90 text-white shadow-lg transition-all hover:scale-105 active:scale-95 sm:bottom-3 sm:right-3 sm:top-auto sm:h-12 sm:w-12 cursor-pointer ${
          isPlaying
            ? 'bg-slate-800 hover:bg-slate-900'
            : 'bg-sky-500 hover:bg-sky-600'
        }`}
      >
        {isPlaying ? (
          <Square className="h-4 w-4 fill-current sm:h-5 sm:w-5" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-5 w-5 fill-current sm:h-6 sm:w-6" aria-hidden="true" />
        )}
      </button>

      {/* Layer 3: Floating HK Locale Stage Switcher + Guest Pass + Unlock Clue Bubble */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex flex-col items-start gap-1.5 pr-12 sm:inset-x-3 sm:items-center sm:pr-0">
        {stageBadge && (
          <span className="pointer-events-auto inline-flex max-w-full items-center gap-1 truncate rounded-full border border-white/80 bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800 shadow-sm backdrop-blur-sm sm:px-3 sm:text-[11px]">
            <span aria-hidden="true">🎸</span>
            <span className="truncate">{stageBadge}</span>
          </span>
        )}
        <div ref={pickerRef} className="pointer-events-auto flex flex-col items-start sm:relative sm:items-center">
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            aria-expanded={pickerOpen}
            aria-haspopup="dialog"
            aria-label={`${copy.stageBackdrop}: ${locale === 'zh' ? currentStageLocale.nameZh : currentStageLocale.nameEn}`}
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-white/85 bg-white/92 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-800 shadow-md backdrop-blur-sm transition-all hover:bg-white active:scale-95 sm:gap-1.5 sm:px-3 sm:text-xs cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            <span aria-hidden="true">{currentStageLocale.emoji}</span>
            <span className="max-w-[120px] truncate sm:max-w-[220px]">
              {locale === 'zh' ? currentStageLocale.nameZh : currentStageLocale.nameEn}
            </span>
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
              {unlockedLocales.length}/{HK_STAGE_LOCALES.length}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
                pickerOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {pickerOpen && (
            <div
              role="dialog"
              aria-label={copy.pickerHeader}
              className="anim-clue-pop absolute left-1/2 top-full mt-2 w-[min(92vw,34rem)] -translate-x-1/2 rounded-2xl border border-amber-200 bg-white/97 p-3 shadow-2xl backdrop-blur-md"
            >
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <MapPin className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  <span>{copy.pickerHeader}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200/80">
                    {unlockedLocales.length}/{HK_STAGE_LOCALES.length} {copy.unlockedLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(false)}
                    aria-label={copy.close}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid max-h-[50dvh] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                {HK_STAGE_LOCALES.map((loc) => {
                  const isUnlocked = unlockedLocales.includes(loc.id);
                  const isCurrent = loc.id === stageTheme;
                  const primaryTitle = locale === 'zh' ? loc.nameZh : loc.nameEn;
                  const secondaryTitle = locale === 'zh' ? loc.nameEn : loc.nameZh;
                  const regionLabel = locale === 'zh' ? loc.regionZh : loc.regionEn;
                  const clueText = locale === 'zh' ? loc.clueZh : loc.clueEn;

                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onSelectStage(loc.id);
                        setPickerOpen(false);
                      }}
                      aria-pressed={isCurrent && isUnlocked}
                      aria-label={
                        isUnlocked
                          ? `${primaryTitle} (${copy.unlockedLabel})`
                          : `${primaryTitle} (${copy.lockedLabel})`
                      }
                      className={`group flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-all cursor-pointer ${
                        isCurrent
                          ? isUnlocked
                            ? 'border-amber-400 bg-amber-50 shadow-xs ring-1 ring-amber-300'
                            : 'border-amber-300 bg-amber-50/70'
                          : isUnlocked
                            ? 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/50'
                            : 'border-dashed border-slate-200 bg-slate-50/85 opacity-80 hover:opacity-100 hover:border-amber-200'
                      }`}
                    >
                      <div className="flex w-full items-start justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="shrink-0 text-base leading-none" aria-hidden="true">
                            {loc.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-extrabold leading-tight text-slate-900">
                              {primaryTitle}
                            </div>
                            <div className="truncate text-[10px] font-semibold leading-tight text-slate-400">
                              {secondaryTitle}
                            </div>
                          </div>
                        </div>
                        {isUnlocked ? (
                          isCurrent ? (
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-900">
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          ) : (
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          )
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        )}
                      </div>

                      <div className="flex w-full flex-wrap items-center gap-1">
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-600">
                          {regionLabel}
                        </span>
                        {isUnlocked && (
                          <span className="truncate rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            {locale === 'zh' ? loc.unlockBadgeZh : loc.unlockBadgeEn}
                          </span>
                        )}
                      </div>

                      {!isUnlocked && (
                        <p className="line-clamp-2 text-[10px] font-semibold leading-snug text-slate-500">
                          {clueText}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
                  {activeClueLevel && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                      {activeClueLevel.emoji}{' '}
                      {locale === 'zh' ? activeClueLevel.nameZh : activeClueLevel.nameEn}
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
      <div className="relative z-10 flex w-full flex-col items-center justify-end px-2 pb-3 pt-12 sm:px-6 sm:pr-16 sm:pb-6 sm:pt-16">
        {enabledInstruments.length === 0 ? (
          <div className="my-8 flex flex-col items-center gap-3 rounded-3xl bg-white/90 px-6 py-5 text-center shadow-sm backdrop-blur-xs">
            <p className="text-sm font-extrabold text-slate-700">
              {copy.emptyStageHint}
            </p>
          </div>
        ) : useStaggeredRows ? (
          <div className="flex w-full flex-col items-center justify-end">
            {/* Back row slightly tucked behind front row so 5-10 large puppets fit comfortably */}
            <div className="relative z-10 -mb-3 flex flex-wrap items-end justify-center gap-x-0.5 gap-y-0.5 sm:-mb-7 sm:gap-x-3 lg:-mb-9 lg:gap-x-5">
              {backRow.map((inst, idx) => renderCharacter(inst, idx))}
            </div>
            {/* Front row */}
            <div className="relative z-20 flex flex-wrap items-end justify-center gap-x-0.5 gap-y-0.5 sm:gap-x-3 lg:gap-x-5">
              {frontRow.map((inst, idx) =>
                renderCharacter(inst, backRow.length + idx)
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-1.5 sm:gap-6 md:gap-10">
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
