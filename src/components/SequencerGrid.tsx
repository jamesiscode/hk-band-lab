import { useEffect, useRef, useState } from 'react';
import { Minus, Play, Plus, Square } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { HighlightTarget } from '../data/tour';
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
  countInEnabled: boolean;
  countInBeat: number | null;
  onTogglePlay: () => void;
  isRecording: boolean;
  onToggleRecord: () => void;
  onToggleCountIn: () => void;
  onToggleCell: (stepIndex: number, rowIndex: number) => void;
  onChangeTotalSteps: (delta: -4 | 4) => void;
  highlightTarget?: HighlightTarget;
}

export function SequencerGrid({
  locale,
  song,
  instrument,
  isPlaying,
  currentStep,
  countInEnabled,
  countInBeat,
  onTogglePlay,
  isRecording,
  onToggleRecord,
  onToggleCountIn,
  onToggleCell,
  onChangeTotalSteps,
  highlightTarget,
}: SequencerGridProps) {
  const copy = I18N[locale];
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const tsConfig = TIME_SIGNATURES[song.timeSignature];
  const { stepsPerBar, beatGroupSize } = tsConfig;
  const totalSteps = getEffectiveTotalSteps(song);
  const track = song.tracks[instrument.id];

  const prevTotalStepsRef = useRef(totalSteps);

  const scaleNotes = getScaleNotes(song.scale);
  const scaleSolfege = getScaleSolfege(song.scale);
  const rowCount = instrument.isPercussion ? 3 : 8;

  const colWidthPx = isMobile
    ? instrument.isPercussion
      ? 38
      : 34
    : instrument.isPercussion
      ? 48
      : 44;
  const stickyOffsetPx = isMobile
    ? instrument.isPercussion
      ? 68
      : 58
    : instrument.isPercussion
      ? 96
      : 76;

  // Scroll right when kids tap +4 so newly added step columns come right into view
  useEffect(() => {
    if (totalSteps > prevTotalStepsRef.current) {
      const container = scrollContainerRef.current;
      if (container) {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
      }
    }
    prevTotalStepsRef.current = totalSteps;
  }, [totalSteps]);

  // Smoothly auto-scroll ONLY the horizontal sheet container during playback
  useEffect(() => {
    if (!isPlaying || countInBeat !== null) return;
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
  }, [currentStep, isPlaying, countInBeat, colWidthPx, stickyOffsetPx]);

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
  const showPlayhead = isPlaying && countInBeat === null;

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white p-2.5 shadow-xs sm:px-5 sm:py-4 2xl:px-6 2xl:py-5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4 2xl:gap-5">
        {/* Left/Top Transport Cluster: Play/Stop + Record + 1-Tap Woodblock Count-In Pill */}
        <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-b border-slate-100 pb-2 sm:w-auto sm:flex-col sm:border-b-0 sm:pb-0 md:flex-row">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? copy.stop : copy.play}
            className={`${highlightTarget === 'play' ? 'anim-coach-pulse ' : ''}flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-all hover:scale-105 active:scale-95 sm:h-16 sm:w-16 cursor-pointer ${
              isPlaying
                ? 'bg-slate-800 hover:bg-slate-900'
                : 'bg-sky-500 hover:bg-sky-600'
            }`}
          >
            {isPlaying ? (
              <Square className="h-4 w-4 fill-current sm:h-6 sm:w-6" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current sm:h-7 sm:w-7" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleRecord}
            aria-pressed={isRecording}
            aria-label={isRecording ? copy.stopRecording : copy.recordAudio}
            title={isRecording ? copy.stopRecording : copy.recordAudio}
            className={`${highlightTarget === 'record' ? 'anim-coach-pulse ' : ''}inline-flex flex-col items-center justify-center gap-0.5 rounded-2xl border px-2.5 py-1.5 text-[11px] font-extrabold leading-tight transition-all cursor-pointer active:scale-95 ${
              isRecording
                ? 'border-rose-300 bg-rose-50 text-rose-600 animate-pulse'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-1 whitespace-nowrap">
              <span aria-hidden="true" className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 rounded-full bg-rose-500 shadow-[0_0_0_2px_rgba(244,63,94,0.25)]" />
              {isRecording ? copy.recordingInProgress : copy.recordAudio}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleCountIn}
            aria-pressed={countInEnabled}
            title={countInEnabled ? copy.countInOn : copy.countInOff}
            className={`inline-flex flex-col items-center justify-center rounded-2xl px-2.5 py-1.5 text-[11px] font-extrabold leading-tight transition-all cursor-pointer active:scale-95 ${
              countInEnabled
                ? 'bg-amber-400 text-slate-900 shadow-xs ring-2 ring-amber-200'
                : 'border border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            }`}
          >
            <span className="tracking-wider">1·2·3</span>
            <span className="text-[10px] font-bold opacity-85">
              {copy.countIn}
            </span>
          </button>
        </div>

        {/* Scrollable Flat Circular-Dot Sheet + Right-Edge Docked Step Expander */}
        <div
          ref={scrollContainerRef}
          className="sheet-scrollbar flex-1 overflow-x-auto pb-1"
        >
          <div className="inline-flex items-stretch">
            <div className="inline-block align-top">
              {/* Subtle Bar Divider Header */}
              <div className="flex items-center">
                <div
                  className={`sticky left-0 z-20 shrink-0 bg-white pr-1.5 sm:pr-2 ${
                    instrument.isPercussion ? 'w-[68px] sm:w-24' : 'w-[58px] sm:w-20'
                  }`}
                />
                <div className="flex">
                  {barSegments.map((seg) => (
                    <div
                      key={seg.barIdx}
                      style={{ width: `${seg.stepCount * colWidthPx}px` }}
                      className={`px-1.5 sm:px-2 pb-1 text-[10px] sm:text-[11px] font-bold text-slate-400 ${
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
                        className={`sticky left-0 z-20 flex shrink-0 items-center bg-white/95 pr-1.5 sm:pr-2 backdrop-blur-xs ${
                          instrument.isPercussion
                            ? 'h-9 sm:h-12 2xl:h-[52px] w-[68px] sm:w-24'
                            : 'h-7 sm:h-9 2xl:h-10 w-[58px] sm:w-20 justify-between'
                        }`}
                      >
                        {instrument.isPercussion && drumLabel ? (
                          <span className="truncate text-[11px] sm:text-xs font-bold text-slate-500">
                            {locale === 'zh'
                              ? drumLabel.labelZh
                              : drumLabel.labelEn}
                          </span>
                        ) : (
                          <>
                            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">
                              {solfegeName}
                            </span>
                            <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-600">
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
                            showPlayhead && currentStep === stepIdx;

                          return (
                            <div
                              key={stepIdx}
                              style={{
                                width: `${colWidthPx}px`,
                                backgroundColor: isPlayhead
                                  ? `${instrument.color}14`
                                  : undefined,
                              }}
                              className={`flex shrink-0 items-center justify-center transition-colors ${
                                instrument.isPercussion
                                  ? 'h-9 sm:h-12 2xl:h-[52px]'
                                  : 'h-7 sm:h-9 2xl:h-10'
                              } ${
                                isBarStart
                                  ? 'border-l-2 border-slate-300/90'
                                  : isFourStepBoundary
                                    ? 'border-l border-slate-200/90'
                                    : ''
                              } ${
                                isPlayhead
                                  ? ''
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
                                className="group flex h-full w-full items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                              >
                                <span
                                  className={`rounded-full transition-all duration-150 ${
                                    isCellActive
                                      ? instrument.isPercussion
                                        ? `h-6 w-6 sm:h-8 sm:w-8 2xl:h-9 2xl:w-9 ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'group-hover:scale-105'
                                          }`
                                        : `h-5 w-5 sm:h-7 sm:w-7 2xl:h-8 2xl:w-8 ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'group-hover:scale-105'
                                          }`
                                      : instrument.isPercussion
                                        ? `h-3.5 w-3.5 sm:h-4 sm:w-4 2xl:h-[18px] 2xl:w-[18px] ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'bg-slate-200/85 group-hover:bg-slate-300 group-hover:scale-110'
                                          }`
                                        : `h-3 w-3 sm:h-3.5 sm:w-3.5 2xl:h-4 2xl:w-4 ${
                                            isPlayhead
                                              ? 'scale-110'
                                              : 'bg-slate-200/85 group-hover:bg-slate-300 group-hover:scale-110'
                                          }`
                                  }`}
                                  style={
                                    isCellActive
                                      ? {
                                          backgroundColor: instrument.color,
                                          boxShadow: isPlayhead
                                            ? `0 0 0 4px ${instrument.color}38, 0 2px 8px ${instrument.color}55`
                                            : `0 2px 6px ${instrument.color}44`,
                                        }
                                      : isPlayhead
                                        ? {
                                            backgroundColor: `${instrument.color}45`,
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

            {/* Docked Right-Edge +4 / -4 Step Expander */}
            <div className="ml-2 sm:ml-2.5 flex shrink-0 flex-col items-center">
              <div className="pb-1 text-[10px] sm:text-[11px] font-extrabold text-slate-500 whitespace-nowrap">
                {totalSteps} {copy.stepsUnit}
              </div>

              <button
                type="button"
                onClick={() => onChangeTotalSteps(4)}
                disabled={!canGrowSteps}
                aria-label={copy.addSteps}
                title={copy.addSteps}
                className={`${highlightTarget === 'stepper' ? 'anim-coach-pulse ' : ''}flex w-12 sm:w-16 min-h-[72px] sm:min-h-[84px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-dashed transition-all hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer`}
                style={
                  canGrowSteps
                    ? {
                        borderColor: `${instrument.color}66`,
                        backgroundColor: `${instrument.color}12`,
                        color: instrument.color,
                      }
                    : {
                        borderColor: '#cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#94a3b8',
                      }
                }
              >
                <Plus className="h-5 w-5 stroke-[2.75]" />
                <span className="text-xs font-extrabold">+4</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTotalSteps(-4)}
                disabled={!canShrinkSteps}
                aria-label={copy.removeSteps}
                title={copy.removeSteps}
                className="mt-1.5 inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 shadow-2xs transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <Minus className="h-3 w-3" />
                <span>4</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
