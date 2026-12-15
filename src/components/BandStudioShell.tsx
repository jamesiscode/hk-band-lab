import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  CopyPlus,
  Languages,
  Minus,
  Music2,
  Play,
  Plus,
  Square,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { I18N } from '../data/i18n';
import {
  createStarterSong,
  HK_INSTRUMENTS,
  INSTRUMENT_BY_ID,
} from '../data/instruments';
import type {
  BandSong,
  InstrumentId,
  Locale,
  ScaleId,
  TimeSignatureId,
} from '../types/band';
import { bandAudio } from '../utils/audioEngine';
import {
  formatSongDuration,
  getMaxBarsForOneMinute,
  getSongDurationSeconds,
  getTotalSteps,
  TIME_SIGNATURES,
  TIME_SIGNATURE_LIST,
} from '../utils/musicMath';
import { BandCharacterSvg } from './BandCharacterSvg';
import { BandStage } from './BandStage';
import { SequencerGrid } from './SequencerGrid';

export function BandStudioShell() {
  const [locale, setLocale] = useState<Locale>('zh');
  const [song, setSong] = useState<BandSong>(() => createStarterSong());
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentId>('xylophone');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [activeInstruments, setActiveInstruments] = useState<InstrumentId[]>(
    []
  );
  const [tappedInstrument, setTappedInstrument] = useState<InstrumentId | null>(
    null
  );

  const songRef = useRef<BandSong>(song);
  const tapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    songRef.current = song;
    bandAudio.updateLiveSong(song);
  }, [song]);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      bandAudio.stop();
    };
  }, []);

  const copy = I18N[locale];
  const activeDef = INSTRUMENT_BY_ID[selectedInstrument];
  const activeTrack = song.tracks[selectedInstrument];

  const maxBars = getMaxBarsForOneMinute(song.bpm, song.timeSignature);
  const durationSeconds = getSongDurationSeconds(
    song.bars,
    song.bpm,
    song.timeSignature
  );
  const formattedDuration = formatSongDuration(
    song.bars,
    song.bpm,
    song.timeSignature
  );
  const durationPercent = Math.min(100, Math.round((durationSeconds / 60) * 100));
  const enabledCount = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  ).length;

  const triggerStageTapAnimation = useCallback((id: InstrumentId) => {
    setTappedInstrument(id);
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
    }
    tapTimerRef.current = window.setTimeout(() => {
      setTappedInstrument(null);
      tapTimerRef.current = null;
    }, 320);
  }, []);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      bandAudio.stop();
      setIsPlaying(false);
      setCurrentStep(0);
      setActiveInstruments([]);
      return;
    }

    setIsPlaying(true);
    await bandAudio.start(songRef, (step, firingIds) => {
      setCurrentStep(step);
      setActiveInstruments(firingIds);
    });
  };

  const handleSelectCharacter = (id: InstrumentId) => {
    setSelectedInstrument(id);
    triggerStageTapAnimation(id);
    const def = INSTRUMENT_BY_ID[id];
    const previewRow = def.isPercussion ? 0 : 2;
    void bandAudio.previewNote(id, previewRow, song.scale);
  };

  const handleBpmChange = (nextBpm: number) => {
    const clampedBpm = Math.max(60, Math.min(180, nextBpm));
    setSong((prev) => {
      const nextMaxBars = getMaxBarsForOneMinute(
        clampedBpm,
        prev.timeSignature
      );
      return {
        ...prev,
        bpm: clampedBpm,
        bars: Math.min(prev.bars, nextMaxBars),
      };
    });
  };

  const handleTimeSignatureChange = (nextTs: TimeSignatureId) => {
    setSong((prev) => {
      const nextMaxBars = getMaxBarsForOneMinute(prev.bpm, nextTs);
      return {
        ...prev,
        timeSignature: nextTs,
        bars: Math.min(prev.bars, nextMaxBars),
      };
    });
  };

  const handleScaleChange = (nextScale: ScaleId) => {
    setSong((prev) => ({
      ...prev,
      scale: nextScale,
    }));
  };

  const handleMasterVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, nextVol));
    setSong((prev) => ({
      ...prev,
      masterVolume: clamped,
    }));
  };

  const handleAddBar = () => {
    setSong((prev) => {
      const limit = getMaxBarsForOneMinute(prev.bpm, prev.timeSignature);
      if (prev.bars >= limit) return prev;
      return {
        ...prev,
        bars: prev.bars + 1,
      };
    });
  };

  const handleRemoveBar = () => {
    setSong((prev) => {
      if (prev.bars <= 1) return prev;
      const nextBars = prev.bars - 1;
      const nextTotalSteps = getTotalSteps(nextBars, prev.timeSignature);

      const nextTracks = { ...prev.tracks };
      for (const inst of HK_INSTRUMENTS) {
        const track = prev.tracks[inst.id];
        const filteredPattern: Record<number, number[]> = {};
        for (const [stepKey, rows] of Object.entries(track.pattern)) {
          const stepNum = Number(stepKey);
          if (stepNum < nextTotalSteps && rows.length > 0) {
            filteredPattern[stepNum] = rows;
          }
        }
        nextTracks[inst.id] = {
          ...track,
          pattern: filteredPattern,
        };
      }

      return {
        ...prev,
        bars: nextBars,
        tracks: nextTracks,
      };
    });
  };

  const handleDuplicateBar = () => {
    setSong((prev) => {
      const limit = getMaxBarsForOneMinute(prev.bpm, prev.timeSignature);
      if (prev.bars >= limit) return prev;

      const { stepsPerBar } = TIME_SIGNATURES[prev.timeSignature];
      const sourceBarStart = (prev.bars - 1) * stepsPerBar;
      const destBarStart = prev.bars * stepsPerBar;

      const nextTracks = { ...prev.tracks };
      for (const inst of HK_INSTRUMENTS) {
        const track = prev.tracks[inst.id];
        const nextPattern = { ...track.pattern };
        for (let offset = 0; offset < stepsPerBar; offset++) {
          const sourceRows = track.pattern[sourceBarStart + offset];
          if (sourceRows && sourceRows.length > 0) {
            nextPattern[destBarStart + offset] = [...sourceRows];
          }
        }
        nextTracks[inst.id] = {
          ...track,
          pattern: nextPattern,
        };
      }

      return {
        ...prev,
        bars: prev.bars + 1,
        tracks: nextTracks,
      };
    });
  };

  const handleToggleEnabled = (id: InstrumentId) => {
    setSong((prev) => {
      const track = prev.tracks[id];
      const nextEnabled = !track.enabled;
      return {
        ...prev,
        tracks: {
          ...prev.tracks,
          [id]: {
            ...track,
            enabled: nextEnabled,
          },
        },
      };
    });
  };

  const handleTrackVolumeChange = (id: InstrumentId, nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, nextVol));
    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          volume: clamped,
        },
      },
    }));
  };

  const handleToggleMute = (id: InstrumentId) => {
    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          muted: !prev.tracks[id].muted,
        },
      },
    }));
  };

  const handleToggleSolo = (id: InstrumentId) => {
    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          solo: !prev.tracks[id].solo,
        },
      },
    }));
  };

  const handleClearTrack = (id: InstrumentId) => {
    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          pattern: {},
        },
      },
    }));
  };

  const handleToggleCell = (stepIndex: number, rowIndex: number) => {
    const currentlyActive = Boolean(
      song.tracks[selectedInstrument].pattern[stepIndex]?.includes(rowIndex)
    );

    if (!currentlyActive) {
      void bandAudio.previewNote(selectedInstrument, rowIndex, song.scale);
      triggerStageTapAnimation(selectedInstrument);
    }

    setSong((prev) => {
      const track = prev.tracks[selectedInstrument];
      const existingRows = track.pattern[stepIndex] ?? [];
      const isRowOn = existingRows.includes(rowIndex);

      const nextRows = isRowOn
        ? existingRows.filter((r) => r !== rowIndex)
        : [...existingRows, rowIndex].sort((a, b) => a - b);

      const nextPattern = { ...track.pattern };
      if (nextRows.length === 0) {
        delete nextPattern[stepIndex];
      } else {
        nextPattern[stepIndex] = nextRows;
      }

      return {
        ...prev,
        tracks: {
          ...prev.tracks,
          [selectedInstrument]: {
            ...track,
            enabled: isRowOn ? track.enabled : true,
            pattern: nextPattern,
          },
        },
      };
    });
  };

  const activeCellCount = Object.values(activeTrack.pattern).reduce(
    (sum, rows) => sum + rows.length,
    0
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50/60 to-rose-50 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
        {/* Top Playful Control Bar */}
        <header className="rounded-3xl border-2 border-amber-200 bg-white/95 p-4 shadow-lg sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md">
                <Music2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {copy.appTitle}
                </h1>
                <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                  {copy.appSubtitle} ·{' '}
                  <span className="text-amber-700">
                    {locale === 'zh' ? song.titleZh : song.titleEn}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Bilingual Toggle Pill */}
              <button
                type="button"
                onClick={() =>
                  setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'))
                }
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <Languages className="h-4 w-4 text-amber-600" />
                {copy.langToggle}
              </button>

              {/* Play / Stop Transport */}
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition-all active:scale-95 cursor-pointer ${
                  isPlaying
                    ? 'bg-slate-800 hover:bg-slate-900'
                    : 'bg-rose-500 hover:bg-rose-600'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    {copy.stop}
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {copy.play}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Controls Grid: Meter, Tempo, Scale, Master Volume, 1-Minute Bar Builder */}
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            {/* Meter Selector */}
            <div className="xl:col-span-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="mb-1.5 text-xs font-extrabold text-slate-600">
                {copy.timeSignature}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TIME_SIGNATURE_LIST.map((ts) => {
                  const selected = song.timeSignature === ts;
                  return (
                    <button
                      key={ts}
                      type="button"
                      onClick={() => handleTimeSignatureChange(ts)}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
                      }`}
                    >
                      {ts}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tempo Slider */}
            <div className="xl:col-span-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-slate-600">
                <span>{copy.tempo}</span>
                <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-rose-700">
                  {song.bpm} {copy.bpmUnit}
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={180}
                step={1}
                value={song.bpm}
                onChange={(e) => handleBpmChange(Number(e.target.value))}
                aria-label={copy.tempo}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            {/* Scale + Master Volume */}
            <div className="xl:col-span-3 flex flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-600">
                  {copy.scale}
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                  {(['pentatonic', 'major'] as const).map((scaleOption) => (
                    <button
                      key={scaleOption}
                      type="button"
                      onClick={() => handleScaleChange(scaleOption)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
                        song.scale === scaleOption
                          ? 'bg-emerald-500 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {copy.scales[scaleOption]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 shrink-0 text-slate-600" />
                <span className="text-xs font-extrabold text-slate-600 shrink-0">
                  {copy.masterVolume}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={song.masterVolume}
                  onChange={(e) =>
                    handleMasterVolumeChange(Number(e.target.value))
                  }
                  aria-label={copy.masterVolume}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <span className="w-8 text-right text-xs font-extrabold text-slate-700">
                  {song.masterVolume}
                </span>
              </div>
            </div>

            {/* Live 1-Minute Timer & Bar Controls */}
            <div className="xl:col-span-3 flex flex-col justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                  {formattedDuration} / 1:00
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-amber-800 border border-amber-200">
                  {song.bars >= maxBars ? copy.maxReached : copy.upToOneMin}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-200/80">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${durationPercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-extrabold text-amber-950">
                  {song.bars}/{maxBars} {copy.bars}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={handleRemoveBar}
                    disabled={song.bars <= 1}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2 py-1 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title={copy.removeBar}
                  >
                    <Minus className="h-3 w-3" />
                    {copy.barLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddBar}
                    disabled={song.bars >= maxBars}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-2 py-1 text-[11px] font-extrabold text-white hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title={copy.addBar}
                  >
                    <Plus className="h-3 w-3" />
                    {copy.barLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateBar}
                    disabled={song.bars >= maxBars}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2 py-1 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title={copy.duplicateBar}
                  >
                    <CopyPlus className="h-3 w-3" />
                    {copy.duplicateBar}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Animated Victoria Harbour Band Stage */}
        <BandStage
          locale={locale}
          song={song}
          selectedInstrument={selectedInstrument}
          activeInstruments={activeInstruments}
          tappedInstrument={tappedInstrument}
          isPlaying={isPlaying}
          currentStep={currentStep}
          onSelectCharacter={handleSelectCharacter}
        />

        {/* Band Roster & Mixer Strip */}
        <section className="rounded-3xl border-2 border-amber-200 bg-white/95 p-4 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-rose-500" />
              <h2 className="text-base font-extrabold text-slate-900">
                {copy.bandMembers} ({enabledCount}/10)
              </h2>
            </div>
            <p className="text-xs font-semibold text-slate-500">
              {copy.bandMembersHint}
            </p>
          </div>

          {/* 10 HK Instruments Roster Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {HK_INSTRUMENTS.map((inst) => {
              const track = song.tracks[inst.id];
              const isSelected = selectedInstrument === inst.id;
              const isFiring =
                isPlaying &&
                track.enabled &&
                activeInstruments.includes(inst.id);

              return (
                <div
                  key={inst.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-2.5 transition-all ${
                    isSelected
                      ? `border-slate-800 bg-amber-50/70 shadow-sm ring-2 ${inst.ringClass}`
                      : track.enabled
                        ? 'border-amber-200 bg-white hover:border-amber-300'
                        : 'border-slate-200 bg-slate-50/70 opacity-80 hover:opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectCharacter(inst.id)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    <BandCharacterSvg
                      instrumentId={inst.id}
                      active={isFiring}
                      size={44}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span
                          className={`inline-block h-2 w-2 shrink-0 rounded-full ${inst.bgClass}`}
                        />
                        <span className="truncate text-xs font-extrabold text-slate-900">
                          {locale === 'zh' ? inst.nameZh : inst.nameEn}
                        </span>
                      </div>
                      <div className="truncate text-[11px] font-bold text-slate-500">
                        {locale === 'zh' ? inst.characterZh : inst.characterEn}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {copy.categories[inst.category]}
                        </span>
                        {track.muted && (
                          <span className="rounded-md bg-slate-700 px-1 text-[10px] font-bold text-white">
                            M
                          </span>
                        )}
                        {track.solo && (
                          <span className="rounded-md bg-amber-400 px-1 text-[10px] font-extrabold text-amber-950">
                            S
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(inst.id)}
                      className={`flex-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                        track.enabled
                          ? `${inst.bgClass} text-white shadow-xs`
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {track.enabled ? copy.inBand : copy.joinBand}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Instrument Mixer & Sheet Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${activeDef.bgClass} text-white shadow-xs`}
              >
                <BandCharacterSvg instrumentId={selectedInstrument} size={36} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    {copy.activeSheet}:{' '}
                    {locale === 'zh' ? activeDef.nameZh : activeDef.nameEn}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 border border-amber-200">
                    {activeCellCount} {copy.notesCount}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  {copy.liveEditHint}
                </p>
              </div>
            </div>

            {/* Per-Instrument Volume / Mute / Solo / Clear */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                {activeTrack.muted || activeTrack.volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-slate-600" />
                )}
                <span className="text-xs font-extrabold text-slate-600">
                  {copy.trackVolume}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeTrack.volume}
                  onChange={(e) =>
                    handleTrackVolumeChange(
                      selectedInstrument,
                      Number(e.target.value)
                    )
                  }
                  aria-label={copy.trackVolume}
                  className="w-24 accent-amber-500 cursor-pointer"
                />
                <span className="w-7 text-right text-xs font-extrabold text-slate-700">
                  {activeTrack.volume}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleToggleMute(selectedInstrument)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  activeTrack.muted
                    ? 'bg-slate-800 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {copy.mute}
              </button>

              <button
                type="button"
                onClick={() => handleToggleSolo(selectedInstrument)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  activeTrack.solo
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-amber-50'
                }`}
              >
                {copy.solo}
              </button>

              <button
                type="button"
                onClick={() => handleClearTrack(selectedInstrument)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {copy.clearTrack}
              </button>
            </div>
          </div>

          {/* Interactive Sequencer Grid */}
          <SequencerGrid
            locale={locale}
            song={song}
            instrument={activeDef}
            isPlaying={isPlaying}
            currentStep={currentStep}
            onToggleCell={handleToggleCell}
            onSelectInstrument={setSelectedInstrument}
          />
        </section>
      </div>
    </div>
  );
}
