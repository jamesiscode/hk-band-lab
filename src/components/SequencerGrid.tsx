import { useEffect, useRef } from 'react';
import { Minus, Play, Plus, Square } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { BandSong, InstrumentDef, Locale } from '../types/band';
import {
  getEffectiveTotalSteps,
  getScaleNotes,
  getScaleSolfege,
  MAX_STEPPER_STEPS,
  MIN_STEPPER_STEPS,
  TIME_SIGNATURES,
} from '../utils/musicMath';

interface SequencerGridProps {
  locale: Locale;
  song: BandSong;
  instrument: InstrumentDef;
  isPlaying: boolean;
  currentStep: number;
  onTogglePlay: () => void;
  onToggleCell: (stepIndex: number, rowIndex: number) => void;
  onChangeTotalSteps: (delta: -4 | 4) => void;
}

export function SequencerGrid({
  locale,
  song,
  instrument,
  isPlaying,
  currentStep,
  onTogglePlay,
  onToggleCell,
  onChangeTotalSteps,
}: SequencerGridProps) {
  const copy = I18N[locale];
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const tsConfig = TIME_SIGNATURES[song.timeSignature];
  const { stepsPerBar, beatGroupSize } = tsConfig;
  const totalSteps = getEffectiveTotalSteps(song);
  const track = song.tracks[instrument.id];

  const scaleNotes = getScaleNotes(song.scale);
  const scaleSolfege = getScaleSolfege(song.scale);
  const rowCount = instrument.isPercussion ? 3 : 8;

  const colWidthPx = instrument.isPercussion ? 48 : 44;
  const stickyOffsetPx = instrument.isPercussion ? 96 : 76;

  // Smoothly auto-scroll ONLY the horizontal sheet container during playback
  useEffect(() => {
    if (!isPlaying) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const playheadCenter =
      stickyOffsetPx + currentStep * colWidthPx + colWidthPx / 2;
    const visibleWidth = container.clientWidth - stickyOffsetPx;
    if (visibleWidth <= 0) return;

    const currentScroll = container.scrollLeft;
    const relativeX = playheadCenter - stickyOffsetPx - currentScroll;

    if (relativeX > visibleWidth * 0.72 || relativeX < 12) {
      const targetLeft = Math.max(
        0,
        currentStep * colWidthPx - visibleWidth * 0.35
      );
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [currentStep, isPlaying, colWidthPx, stickyOffsetPx]);

  const stepIndices = Array.from({ length: totalSteps }, (_, idx) => idx);
  const rowIndices = Array.from({ length: rowCount }, (_, idx) => idx);

  const barSegments: Array<{ barIdx: number; stepCount: number }> = [];
  for (
    let start = 0, barIdx = 0;
    start < totalSteps;
    start += stepsPerBar, barIdx++
  ) {
    barSegments.push({
      barIdx,
      stepCount: Math.min(stepsPerBar, totalSteps - start),
    });
  }

  const canShrinkSteps = totalSteps > MIN_STEPPER_STEPS;
  const canGrowSteps = totalSteps < MAX_STEPPER_STEPS;

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white px-3 py-3 shadow-xs sm:px-5 sm:py-4">
      {/* Top Toolbar: Active Instrument Info + 8..32 Stepper Controls */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: instrument.color }}
          />
          <span className="truncate text-xs font-extrabold text-slate-800 sm:text-sm">
            {locale === 'zh' ? instrument.nameZh : instrument.nameEn}
          </span>
          <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
            · {locale === 'zh' ? instrument.characterZh : instrument.characterEn}
          </span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => onChangeTotalSteps(-4)}
            disabled={!canShrinkSteps}
            aria-label={copy.removeSteps}
            title={copy.removeSteps}
            className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-extrabold text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3 w-3" />
            <span>4</span>
          </button>
          <span className="min-w-[66px] text-center text-xs font-extrabold text-slate-700">
            {totalSteps} {copy.stepsUnit}
          </span>
          <button
            type="button"
            onClick={() => onChangeTotalSteps(4)}
            disabled={!canGrowSteps}
            aria-label={copy.addSteps}
            title={copy.addSteps}
            className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-extrabold text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>4</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        {/* Iconic Rhythm-Style Circular Play / Stop Button */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? copy.stop : copy.play}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-all hover:scale-105 active:scale-95 sm:h-16 sm:w-16 cursor-pointer ${
            isPlaying
              ? 'bg-slate-800 hover:bg-slate-900'
              : 'bg-sky-500 hover:bg-sky-600'
          }`}
        >
          {isPlaying ? (
            <Square className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
          ) : (
            <Play className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" />
          )}
        </button>

        {/* Scrollable Flat Circular-Dot Sheet */}
        <div
          ref={scrollContainerRef}
          className="sheet-scrollbar flex-1 overflow-x-auto pb-1"
        >
          <div className="inline-flex items-stretch">
            <div className="inline-block align-top">
              {/* Subtle Bar Divider Header */}
              <div className="flex items-center">
                <div
                  className={`sticky left-0 z-20 shrink-0 bg-white pr-2 ${
                    instrument.isPercussion ? 'w-20 sm:w-24' : 'w-16 sm:w-20'
                  }`}
                />
                <div className="flex">
                  {barSegments.map((seg) => (
                    <div
                      key={seg.barIdx}
                      style={{ width: `${seg.stepCount * colWidthPx}px` }}
                      className={`px-2 pb-1 text-[11px] font-bold text-slate-400 ${
                        seg.barIdx > 0 ? 'border-l-2 border-slate-300/90' : ''
                      }`}
                    >
                      {copy.barLabel} {seg.barIdx + 1}
                    </div>
                  ))}
                </div>
              </div>

              {/* Dot Rows */}
              <div>
                {rowIndices.map((rowIdx) => {
                  const drumLabel = instrument.drumRows?.[rowIdx];
                  const noteName = scaleNotes[rowIdx];
                  const solfegeName = scaleSolfege[rowIdx];

                  return (
                    <div key={rowIdx} className="flex items-center">
                      {/* Sticky Left Row Label */}
                      <div
                        className={`sticky left-0 z-20 flex shrink-0 items-center bg-white/95 pr-2 backdrop-blur-xs ${
                          instrument.isPercussion
                            ? 'h-11 sm:h-12 w-20 sm:w-24'
                            : 'h-8 sm:h-9 w-16 sm:w-20 justify-between'
                        }`}
                      >
                        {instrument.isPercussion && drumLabel ? (
                          <span className="truncate text-xs font-bold text-slate-500">
                            {locale === 'zh'
                              ? drumLabel.labelZh
                              : drumLabel.labelEn}
                          </span>
                        ) : (
                          <>
                            <span className="text-[11px] font-bold text-slate-400">
                              {solfegeName}
                            </span>
                            <span className="text-[11px] font-extrabold text-slate-600">
                              {noteName}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Step Dot Cells */}
                      <div className="flex">
                        {stepIndices.map((stepIdx) => {
                          const stepInBar = stepIdx % stepsPerBar;
                          const isBarStart = stepIdx > 0 && stepInBar === 0;
                          const isFourStepBoundary =
                            !isBarStart && stepIdx > 0 && stepIdx % 4 === 0;
                          const beatGroup = Math.floor(stepInBar / beatGroupSize);
                          const isEvenBeatGroup = beatGroup % 2 === 0;
                          const isCellActive = Boolean(
                            track.pattern[stepIdx]?.includes(rowIdx)
                          );
                          const isPlayhead =
                            isPlaying && currentStep === stepIdx;

                          return (
                            <div
                              key={stepIdx}
                              style={{ width: `${colWidthPx}px` }}
                              className={`flex shrink-0 items-center justify-center transition-colors ${
                                instrument.isPercussion
                                  ? 'h-11 sm:h-12'
                                  : 'h-8 sm:h-9'
                              } ${
                                isBarStart
                                  ? 'border-l-2 border-slate-300/90'
                                  : isFourStepBoundary
                                    ? 'border-l border-slate-200/90'
                                    : ''
                              } ${
                                isPlayhead
                                  ? 'bg-sky-50/90'
                                  : isEvenBeatGroup
                                    ? 'bg-transparent'
                                    : 'bg-slate-50/80'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onToggleCell(stepIdx, rowIdx)}
                                aria-pressed={isCellActive}
                                aria-label={`${
                                  locale === 'zh'
                                    ? instrument.nameZh
                                    : instrument.nameEn
                                } ${copy.barLabel} ${
                                  Math.floor(stepIdx / stepsPerBar) + 1
                                } step ${stepInBar + 1} ${
                                  instrument.isPercussion
                                    ? drumLabel?.labelEn ?? ''
                                    : noteName
                                }`}
                                className="group flex h-full w-full items-center justify-center cursor-pointer focus:outline-none"
                              >
                                <span
                                  className={`rounded-full transition-all duration-150 ${
                                    isCellActive
                                      ? instrument.isPercussion
                                        ? `h-7 w-7 sm:h-8 sm:w-8 ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'group-hover:scale-105'
                                          }`
                                        : `h-6 w-6 sm:h-7 sm:w-7 ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'group-hover:scale-105'
                                          }`
                                      : instrument.isPercussion
                                        ? `h-4 w-4 ${
                                            isPlayhead
                                              ? 'bg-sky-200 scale-110'
                                              : 'bg-slate-200/85 group-hover:bg-slate-300 group-hover:scale-110'
                                          }`
                                        : `h-3.5 w-3.5 ${
                                            isPlayhead
                                              ? 'bg-sky-200 scale-110'
                                              : 'bg-slate-200/85 group-hover:bg-slate-300 group-hover:scale-110'
                                          }`
                                  }`}
                                  style={
                                    isCellActive
                                      ? {
                                          backgroundColor: instrument.color,
                                          boxShadow: isPlayhead
                                            ? `0 0 0 4px ${instrument.color}33`
                                            : undefined,
                                        }
                                      : undefined
                                  }
                                />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
