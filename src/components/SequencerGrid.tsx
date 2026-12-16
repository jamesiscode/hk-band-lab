import { useEffect, useRef } from 'react';
import { Play, Plus, Square } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { BandSong, InstrumentDef, Locale } from '../types/band';
import {
  getScaleNotes,
  getScaleSolfege,
  getTotalSteps,
  TIME_SIGNATURES,
} from '../utils/musicMath';

interface SequencerGridProps {
  locale: Locale;
  song: BandSong;
  instrument: InstrumentDef;
  isPlaying: boolean;
  currentStep: number;
  maxBars: number;
  onTogglePlay: () => void;
  onToggleCell: (stepIndex: number, rowIndex: number) => void;
  onAddBar: () => void;
}

export function SequencerGrid({
  locale,
  song,
  instrument,
  isPlaying,
  currentStep,
  maxBars,
  onTogglePlay,
  onToggleCell,
  onAddBar,
}: SequencerGridProps) {
  const copy = I18N[locale];
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const tsConfig = TIME_SIGNATURES[song.timeSignature];
  const { stepsPerBar, beatGroupSize } = tsConfig;
  const totalSteps = getTotalSteps(song.bars, song.timeSignature);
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
  const barIndices = Array.from({ length: song.bars }, (_, idx) => idx);
  const rowIndices = Array.from({ length: rowCount }, (_, idx) => idx);

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white px-3 py-3 shadow-xs sm:px-5 sm:py-4">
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
                  {barIndices.map((barIdx) => (
                    <div
                      key={barIdx}
                      style={{ width: `${stepsPerBar * colWidthPx}px` }}
                      className={`px-2 pb-1 text-[11px] font-bold text-slate-400 ${
                        barIdx > 0 ? 'border-l border-slate-200/90' : ''
                      }`}
                    >
                      {copy.barLabel} {barIdx + 1}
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
                          const beatGroup = Math.floor(stepInBar / beatGroupSize);
                          const isEvenBeatGroup = beatGroup % 2 === 0;
                          const isCellActive = Boolean(
                            track.pattern[stepIdx]?.includes(rowIdx)
                          );
                          const isPlayhead = isPlaying && currentStep === stepIdx;

                          return (
                            <div
                              key={stepIdx}
                              style={{ width: `${colWidthPx}px` }}
                              className={`flex shrink-0 items-center justify-center transition-colors ${
                                instrument.isPercussion
                                  ? 'h-11 sm:h-12'
                                  : 'h-8 sm:h-9'
                              } ${
                                isBarStart ? 'border-l border-slate-200/90' : ''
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
                                            isPlayhead ? 'scale-110' : 'group-hover:scale-105'
                                          }`
                                        : `h-6 w-6 sm:h-7 sm:w-7 ${
                                            isPlayhead ? 'scale-110' : 'group-hover:scale-105'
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

            {/* Compact + Bar Pill at Far Right Edge */}
            <button
              type="button"
              onClick={onAddBar}
              disabled={song.bars >= maxBars}
              title={song.bars >= maxBars ? copy.maxReached : copy.addBar}
              aria-label={copy.addBar}
              className="ml-2 mt-5 flex w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Duo Mode: Chrome Music Lab-style 4-row dot grid ---------------- */

const DUO_ROW_LABELS: ReadonlyArray<{ icon: string; en: string; zh: string; color: string }> = [
  { icon: '🥁', en: 'Big Lion: Drum Center', zh: '大鼓心', color: '#ef4444' },
  { icon: '🪵', en: 'Big Lion: Teak Rim', zh: '鼓邊', color: '#b45309' },
  { icon: '🔔', en: 'Little Lion: Singing Bowl', zh: '大鑼 / 頌缽', color: '#eab308' },
  { icon: '✨', en: 'Little Lion: Chime Bell', zh: '輕鑼 / 碰鈴', color: '#14b8a6' },
];

interface DuoGridProps {
  locale: Locale;
  pattern: boolean[][];
  isPlaying: boolean;
  currentStep: number;
  bpm: number;
  onTogglePlay: () => void;
  onToggleCell: (row: number, step: number) => void;
  onBpmChange: (bpm: number) => void;
}

export function DuoGrid({
  locale,
  pattern,
  isPlaying,
  currentStep,
  bpm,
  onTogglePlay,
  onToggleCell,
  onBpmChange,
}: DuoGridProps) {
  return (
    <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold text-white shadow-xs transition-colors cursor-pointer ${
            isPlaying ? 'bg-slate-700 hover:bg-slate-800' : 'bg-rose-500 hover:bg-rose-600'
          }`}
        >
          {isPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isPlaying ? (locale === 'zh' ? '停止' : 'Stop') : locale === 'zh' ? '播放' : 'Play'}
        </button>
        <label className="flex min-w-[180px] flex-1 items-center gap-2 text-xs font-extrabold text-slate-700">
          <span className="shrink-0">{locale === 'zh' ? '速度' : 'Tempo'}</span>
          <input
            type="range"
            min={76}
            max={136}
            step={1}
            value={bpm}
            onChange={(e) => onBpmChange(Number(e.target.value))}
            aria-label="Tempo"
            className="w-full accent-rose-500 cursor-pointer"
          />
          <span className="w-16 shrink-0 text-right">{bpm} BPM</span>
        </label>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px] space-y-1.5 sm:min-w-0">
          {DUO_ROW_LABELS.map((meta, row) => (
            <div key={row} className="flex items-center gap-2">
              <div className="w-24 shrink-0 text-[11px] font-extrabold leading-tight text-slate-700 sm:w-44">
                <span className="mr-1">{meta.icon}</span>
                <span className="hidden sm:inline">{meta.en} </span>
                <span className="text-slate-500">({meta.zh})</span>
              </div>
              <div
                className="grid flex-1 grid-cols-32 gap-0.5 sm:gap-1"
                style={{ gridTemplateColumns: 'repeat(32, minmax(0, 1fr))' }}
              >
                {pattern[row].map((on, step) => {
                  const isHead = isPlaying && currentStep === step;
                  const isBarStart = step % 8 === 0;
                  const isBeatStart = step % 4 === 0;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => onToggleCell(row, step)}
                      aria-label={`${meta.en} step ${step + 1}`}
                      aria-pressed={on}
                      className={`aspect-square w-full rounded-full transition-transform active:scale-90 cursor-pointer ${
                        isBarStart
                          ? 'border-2 border-slate-400'
                          : isBeatStart
                            ? 'border border-slate-300'
                            : 'border border-slate-200'
                      } ${isHead ? 'ring-2 ring-amber-400' : ''}`}
                      style={{
                        backgroundColor: on
                          ? meta.color
                          : isBarStart
                            ? '#cbd5e1'
                            : isBeatStart
                              ? '#e2e8f0'
                              : '#f1f5f9',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
