import { useEffect, useRef } from 'react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import type {
  BandSong,
  InstrumentDef,
  InstrumentId,
  Locale,
} from '../types/band';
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
  onToggleCell: (stepIndex: number, rowIndex: number) => void;
  onSelectInstrument: (instrumentId: InstrumentId) => void;
}

const ROW_BADGE_CLASSES = [
  'bg-rose-100 text-rose-800 border-rose-200',
  'bg-orange-100 text-orange-800 border-orange-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-lime-100 text-lime-800 border-lime-200',
  'bg-emerald-100 text-emerald-800 border-emerald-200',
  'bg-sky-100 text-sky-800 border-sky-200',
  'bg-indigo-100 text-indigo-800 border-indigo-200',
  'bg-purple-100 text-purple-800 border-purple-200',
];

export function SequencerGrid({
  locale,
  song,
  instrument,
  isPlaying,
  currentStep,
  onToggleCell,
  onSelectInstrument,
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

  const enabledTracks = HK_INSTRUMENTS.filter(
    (item) => song.tracks[item.id].enabled
  );

  // Smoothly auto-scroll ONLY the horizontal sheet container during playback
  useEffect(() => {
    if (!isPlaying) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const stickyOffset = 152;
    const stepColWidth = 48;
    const playheadCenter = stickyOffset + currentStep * stepColWidth + stepColWidth / 2;
    const visibleWidth = container.clientWidth - stickyOffset;
    if (visibleWidth <= 0) return;

    const currentScroll = container.scrollLeft;
    const relativeX = playheadCenter - stickyOffset - currentScroll;

    if (relativeX > visibleWidth * 0.72 || relativeX < 16) {
      const targetLeft = Math.max(
        0,
        currentStep * stepColWidth - visibleWidth * 0.35
      );
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [currentStep, isPlaying]);

  const stepIndices = Array.from({ length: totalSteps }, (_, idx) => idx);
  const barIndices = Array.from({ length: song.bars }, (_, idx) => idx);
  const rowIndices = Array.from({ length: rowCount }, (_, idx) => idx);

  return (
    <div className="space-y-3">
      {/* Compact Full-Band Overview Bar */}
      {enabledTracks.length > 0 && (
        <div className="rounded-2xl border border-amber-200/80 bg-white/90 p-3 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              {copy.fullBandOverview}
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {song.bars} {copy.bars} · {song.timeSignature} · {totalSteps}{' '}
              steps
            </span>
          </div>
          <div className="space-y-1.5">
            {enabledTracks.map((item) => {
              const itemTrack = song.tracks[item.id];
              const isSelected = item.id === instrument.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectInstrument(item.id)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50 ring-2 ring-amber-300'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.bgClass}`}
                  />
                  <span className="w-28 shrink-0 truncate text-xs font-bold text-slate-700">
                    {locale === 'zh' ? item.nameZh : item.nameEn}
                  </span>
                  <div
                    className="grid flex-1 gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))`,
                    }}
                  >
                    {stepIndices.map((s) => {
                      const active = (itemTrack.pattern[s]?.length ?? 0) > 0;
                      const isPlayhead = isPlaying && currentStep === s;
                      const isBarStart = s > 0 && s % stepsPerBar === 0;
                      return (
                        <div
                          key={s}
                          className={`h-3 rounded-[3px] transition-colors ${
                            isBarStart ? 'ml-0.5' : ''
                          } ${
                            isPlayhead
                              ? 'ring-2 ring-slate-900'
                              : ''
                          } ${
                            active
                              ? item.bgClass
                              : 'bg-slate-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Horizontally Scrollable Multi-Bar Interactive Music Sheet */}
      <div
        ref={scrollContainerRef}
        className="sheet-scrollbar relative overflow-x-auto rounded-2xl border-2 border-amber-200 bg-white shadow-md"
      >
        <div className="inline-block min-w-full align-top">
          {/* Bar Header Row */}
          <div className="flex border-b border-amber-200 bg-amber-50/90">
            <div className="sticky left-0 z-20 flex w-36 sm:w-40 shrink-0 items-center justify-between border-r-2 border-amber-200 bg-amber-100/95 px-3 py-2">
              <span className="text-xs font-extrabold text-amber-950">
                {locale === 'zh' ? instrument.nameZh : instrument.nameEn}
              </span>
            </div>
            <div className="flex">
              {barIndices.map((barIdx) => (
                <div
                  key={barIdx}
                  style={{ width: `${stepsPerBar * 48}px` }}
                  className={`flex items-center justify-between px-3 py-1.5 text-xs font-extrabold text-amber-900 ${
                    barIdx > 0 ? 'border-l-2 border-amber-400' : ''
                  } ${barIdx % 2 === 1 ? 'bg-amber-100/50' : ''}`}
                >
                  <span>
                    {copy.barLabel} {barIdx + 1}
                  </span>
                  <span className="text-[11px] font-bold text-amber-700/80">
                    {song.timeSignature}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Step / Beat Subheader Row */}
          <div className="flex border-b border-slate-200 bg-slate-50/90">
            <div className="sticky left-0 z-20 flex w-36 sm:w-40 shrink-0 items-center border-r-2 border-amber-200 bg-slate-100/95 px-3 py-1 text-[11px] font-bold text-slate-500">
              {instrument.isPercussion
                ? locale === 'zh'
                  ? '敲擊聲部'
                  : 'Drum Voices'
                : copy.scales[song.scale]}
            </div>
            <div className="flex">
              {stepIndices.map((stepIdx) => {
                const stepInBar = stepIdx % stepsPerBar;
                const isBarStart = stepIdx > 0 && stepInBar === 0;
                const isBeatStart = stepInBar % beatGroupSize === 0;
                const beatNumber = Math.floor(stepInBar / beatGroupSize) + 1;
                const isPlayhead = isPlaying && currentStep === stepIdx;

                return (
                  <div
                    key={stepIdx}
                    className={`flex w-12 shrink-0 items-center justify-center py-1 text-[11px] font-extrabold transition-colors ${
                      isBarStart ? 'border-l-2 border-amber-400' : 'border-l border-slate-100'
                    } ${
                      isPlayhead
                        ? 'bg-amber-300 text-slate-950'
                        : isBeatStart
                          ? 'text-slate-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {isBeatStart ? beatNumber : '·'}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Note / Percussion Grid Rows */}
          <div>
            {rowIndices.map((rowIdx) => {
              const drumLabel = instrument.drumRows?.[rowIdx];
              const noteName = scaleNotes[rowIdx];
              const solfegeName = scaleSolfege[rowIdx];
              const badgeStyle =
                ROW_BADGE_CLASSES[rowIdx % ROW_BADGE_CLASSES.length];

              return (
                <div
                  key={rowIdx}
                  className="flex border-b border-slate-100 last:border-b-0"
                >
                  {/* Sticky Left Row Label */}
                  <div className="sticky left-0 z-20 flex w-36 sm:w-40 shrink-0 items-center justify-between gap-2 border-r-2 border-amber-200 bg-white/98 px-3 py-1.5 backdrop-blur-xs">
                    {instrument.isPercussion && drumLabel ? (
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-slate-800">
                          {locale === 'zh'
                            ? drumLabel.labelZh
                            : drumLabel.labelEn}
                        </div>
                        <div className="truncate text-[10px] font-semibold text-slate-400">
                          {locale === 'zh'
                            ? drumLabel.labelEn
                            : drumLabel.labelZh}
                        </div>
                      </div>
                    ) : (
                      <>
                        <span
                          className={`inline-flex min-w-[38px] items-center justify-center rounded-lg border px-1.5 py-0.5 text-xs font-extrabold ${badgeStyle}`}
                        >
                          {solfegeName}
                        </span>
                        <span className="text-xs font-extrabold text-slate-700">
                          {noteName}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Step Cells */}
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
                          className={`flex w-12 shrink-0 items-center justify-center p-1 transition-colors ${
                            isBarStart
                              ? 'border-l-2 border-amber-400'
                              : 'border-l border-slate-100'
                          } ${
                            isPlayhead
                              ? 'bg-amber-100/90'
                              : isEvenBeatGroup
                                ? 'bg-white'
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
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all cursor-pointer active:scale-90 ${
                              isCellActive
                                ? `${instrument.bgClass} border-transparent text-white shadow-sm ${
                                    isPlayhead ? 'scale-105 ring-2 ring-amber-300' : ''
                                  }`
                                : `border-slate-200 bg-white/90 hover:border-amber-300 hover:bg-amber-50 ${
                                    isPlayhead ? 'border-amber-400 bg-amber-50/80' : ''
                                  }`
                            }`}
                          >
                            {isCellActive ? (
                              <span className="h-2.5 w-2.5 rounded-full bg-white/95 shadow-xs" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-200" />
                            )}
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
  );
}
