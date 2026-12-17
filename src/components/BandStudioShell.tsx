import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  CopyPlus,
  Minus,
  Music2,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
  X,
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
  formatDurationForSteps,
  getDurationSecondsForSteps,
  getEffectiveTotalSteps,
  getMaxBarsForOneMinute,
  getTotalSteps,
  STEPPER_COUNTS,
  TIME_SIGNATURES,
  TIME_SIGNATURE_LIST,
} from '../utils/musicMath';
import { JukeboxDrawer } from './JukeboxDrawer';
import { BadgesModal } from './BadgesModal';
import { buildTrackPatterns, type MusicPreset } from '../data/demoSongs';
import { recordBadgeEvent, type BadgeDef } from '../data/badges';
import { BandCharacterSvg } from './BandCharacterSvg';
import { BandStage, STAGE_THEMES, type StageThemeId } from './BandStage';
import { SequencerGrid } from './SequencerGrid';

function createInitialHitCounts(): Record<InstrumentId, number> {
  return {
    woodblock: 0,
    triangle_tambourine: 0,
    chinese_drum: 0,
    xylophone: 0,
    recorder: 0,
    piano_melodica: 0,
    guitar_bass: 0,
    guzheng: 0,
    erhu: 0,
    dizi: 0,
  };
}

export function BandStudioShell() {
  const [locale, setLocale] = useState<Locale>('zh');
  const [stageTheme, setStageTheme] = useState<StageThemeId>('harbour');
  const [song, setSong] = useState<BandSong>(() => createStarterSong());
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentId>('chinese_drum');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [countInEnabled, setCountInEnabled] = useState(true);
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [activeInstruments, setActiveInstruments] = useState<InstrumentId[]>(
    []
  );
  const [tappedInstrument, setTappedInstrument] = useState<InstrumentId | null>(
    null
  );
  const [hitCounts, setHitCounts] = useState<Record<InstrumentId, number>>(
    createInitialHitCounts
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const songRef = useRef<BandSong>(song);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [currentPresetId, setCurrentPresetId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const announceBadges = useCallback(
    (fresh: BadgeDef[]) => {
      if (fresh.length === 0) return;
      const b = fresh[0];
      showToast(
        `🏆 ${locale === 'zh' ? '解鎖徽章' : 'Badge unlocked'}: ${b.emoji} ${locale === 'zh' ? b.title.zh : b.title.en}`
      );
    },
    [locale, showToast]
  );

  useEffect(() => {
    announceBadges(recordBadgeEvent({ type: 'stage', value: stageTheme }));
  }, [stageTheme, announceBadges]);

  useEffect(() => {
    announceBadges(recordBadgeEvent({ type: 'bpm', value: song.bpm }));
  }, [song.bpm, announceBadges]);

  useEffect(() => {
    if (isPlaying && countInBeat === null) {
      announceBadges(recordBadgeEvent({ type: 'play' }));
    }
  }, [isPlaying, countInBeat, announceBadges]);

  const startBandPlayback = useCallback(async (withCountIn: boolean) => {
    setIsPlaying(true);
    setCountInBeat(null);
    await bandAudio.start(
      songRef,
      (step, firingIds) => {
        setCurrentStep(step);
        setActiveInstruments(firingIds);
        if (firingIds.length > 0) {
          setHitCounts((prev) => {
            const next = { ...prev };
            for (const id of firingIds) {
              next[id] = next[id] + 1;
            }
            return next;
          });
        }
      },
      {
        countIn: withCountIn,
        onCountIn: (beat) => setCountInBeat(beat),
      }
    );
  }, []);

  const handleSelectPreset = async (p: MusicPreset) => {
    bandAudio.stop();
    setIsPlaying(false);
    setCountInBeat(null);
    setCurrentStep(0);
    setActiveInstruments([]);
    setHitCounts(createInitialHitCounts());
    setCurrentPresetId(p.id);
    setStageTheme(p.recommendedStage);
    setJukeboxOpen(false);

    const presetTotalSteps = 32;
    const stepsPerBar = TIME_SIGNATURES[p.timeSignature].stepsPerBar;
    const bars = Math.max(1, Math.ceil(presetTotalSteps / stepsPerBar));
    const patterns = buildTrackPatterns(p, presetTotalSteps);

    const base = createStarterSong();
    const tracks = { ...base.tracks };
    for (const id of Object.keys(tracks) as InstrumentId[]) {
      const pat = patterns[id];
      tracks[id] = {
        ...tracks[id],
        enabled: !!pat,
        muted: false,
        solo: false,
        pattern: pat ?? {},
      };
    }

    const enabledIds = HK_INSTRUMENTS.map((inst) => inst.id).filter(
      (id) => tracks[id].enabled
    );

    const featuredValid = (p.featuredInstruments ?? []).find(
      (tag): tag is InstrumentId =>
        tag in tracks && tracks[tag as InstrumentId].enabled
    );
    const firstMelodic = enabledIds.find(
      (id) => !INSTRUMENT_BY_ID[id].isPercussion
    );
    const preferredSelected =
      featuredValid ?? firstMelodic ?? enabledIds[0] ?? 'chinese_drum';
    setSelectedInstrument(preferredSelected);

    const nextSong: BandSong = {
      ...base,
      id: p.id,
      titleEn: p.title.en,
      titleZh: p.title.zh,
      bpm: p.defaultBpm,
      timeSignature: p.timeSignature,
      scale: p.scale,
      bars,
      totalSteps: presetTotalSteps,
      masterVolume: song.masterVolume,
      tracks,
    };
    songRef.current = nextSong;
    setSong(nextSong);

    announceBadges(
      recordBadgeEvent({
        type: 'preset',
        presetType: p.type,
        category: p.category,
      })
    );
    showToast(
      `🎶 ${locale === 'zh' ? '正在播放' : 'Now Playing'}: 《${locale === 'zh' ? p.title.zh : p.title.en}》`
    );

    await startBandPlayback(false);
  };

  useEffect(() => {
    songRef.current = song;
    bandAudio.updateLiveSong(song);
  }, [song]);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      bandAudio.stop();
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen]);

  const copy = I18N[locale];
  const activeDef = INSTRUMENT_BY_ID[selectedInstrument];
  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );
  const enabledCount = enabledInstruments.length;

  const effectiveTotalSteps = getEffectiveTotalSteps(song);
  const maxBars = getMaxBarsForOneMinute(song.bpm, song.timeSignature);
  const durationSeconds = getDurationSecondsForSteps(
    effectiveTotalSteps,
    song.bpm
  );
  const formattedDuration = formatDurationForSteps(
    effectiveTotalSteps,
    song.bpm
  );
  const durationPercent = Math.min(
    100,
    Math.round((durationSeconds / 60) * 100)
  );

  const triggerStageTapAnimation = useCallback((id: InstrumentId) => {
    setTappedInstrument(id);
    setHitCounts((prev) => ({
      ...prev,
      [id]: prev[id] + 1,
    }));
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
      setCountInBeat(null);
      setCurrentStep(0);
      setActiveInstruments([]);
      return;
    }

    await startBandPlayback(countInEnabled);
  };

  const handleSelectCharacter = (id: InstrumentId) => {
    setSelectedInstrument(id);
    triggerStageTapAnimation(id);
    const def = INSTRUMENT_BY_ID[id];
    const previewRow = def.isPercussion ? 0 : 2;
    void bandAudio.previewNote(id, previewRow, song.scale);
  };

  const handleInviteToStage = (id: InstrumentId) => {
    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          enabled: true,
          muted: false,
        },
      },
    }));
    setSelectedInstrument(id);
    triggerStageTapAnimation(id);
    const def = INSTRUMENT_BY_ID[id];
    void bandAudio.previewNote(id, def.isPercussion ? 0 : 2, song.scale);
  };

  const handleRemoveFromStage = (id: InstrumentId) => {
    const currentlyEnabled = HK_INSTRUMENTS.filter(
      (inst) => song.tracks[inst.id].enabled
    );
    if (currentlyEnabled.length <= 1) return;

    setSong((prev) => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: {
          ...prev.tracks[id],
          enabled: false,
        },
      },
    }));

    if (id === selectedInstrument) {
      const fallback = currentlyEnabled.find((inst) => inst.id !== id);
      if (fallback) {
        setSelectedInstrument(fallback.id);
      }
    }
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
      const stepsPerBar = TIME_SIGNATURES[nextTs].stepsPerBar;
      const currentSteps = getEffectiveTotalSteps(prev);
      const nextMaxBars = getMaxBarsForOneMinute(prev.bpm, nextTs);
      const nextBars = Math.min(
        Math.max(1, Math.ceil(currentSteps / stepsPerBar)),
        nextMaxBars
      );
      return {
        ...prev,
        timeSignature: nextTs,
        bars: nextBars,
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

  const handleChangeTotalSteps = (delta: -4 | 4) => {
    const currentSteps = getEffectiveTotalSteps(song);
    let nextSteps: number;
    if (delta > 0) {
      nextSteps = STEPPER_COUNTS.find((n) => n > currentSteps) ?? 32;
    } else {
      const smaller = [...STEPPER_COUNTS]
        .reverse()
        .find((n) => n < currentSteps);
      nextSteps = smaller ?? 8;
    }
    if (nextSteps === currentSteps) return;

    setSong((prev) => {
      const stepsPerBar = TIME_SIGNATURES[prev.timeSignature].stepsPerBar;
      const nextBars = Math.max(1, Math.ceil(nextSteps / stepsPerBar));
      return {
        ...prev,
        bars: nextBars,
        totalSteps: nextSteps,
      };
    });
    setCurrentStep((prevStep) => (prevStep >= nextSteps ? 0 : prevStep));
  };

  const handleAddBar = () => {
    setSong((prev) => {
      const limit = getMaxBarsForOneMinute(prev.bpm, prev.timeSignature);
      if (prev.bars >= limit) return prev;
      const nextBars = prev.bars + 1;
      return {
        ...prev,
        bars: nextBars,
        totalSteps: getTotalSteps(nextBars, prev.timeSignature),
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
        totalSteps: nextTotalSteps,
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
      const nextBars = prev.bars + 1;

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
        bars: nextBars,
        totalSteps: getTotalSteps(nextBars, prev.timeSignature),
        tracks: nextTracks,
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

  const handleResetSong = () => {
    bandAudio.stop();
    setIsPlaying(false);
    setCountInBeat(null);
    setCurrentStep(0);
    setActiveInstruments([]);
    setHitCounts(createInitialHitCounts());
    setCurrentPresetId(null);
    const starter = createStarterSong();
    songRef.current = starter;
    setSong(starter);
    setSelectedInstrument('chinese_drum');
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

  return (
    <div className="flex min-h-dvh flex-col bg-[#fdfcf8] text-slate-800">
      {/* Kid-First Slim Header: Title + Jukebox + Stage Switcher + Badges + Settings + Locale */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-white/95 px-3 backdrop-blur-xs sm:px-5">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-white shadow-xs">
            <Music2 className="h-4 w-4" />
          </div>
          <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            {copy.appTitle}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setJukeboxOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:opacity-90 cursor-pointer"
          >
            <span aria-hidden="true">🎵</span>
            <span>{copy.jukebox}</span>
          </button>

          {/* Compact Stage Switcher */}
          <div
            role="group"
            aria-label={copy.stageBackdrop}
            className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50/90 p-0.5"
          >
            {STAGE_THEMES.map((t) => {
              const active = t.id === stageTheme;
              const label = locale === 'zh' ? t.zh : t.en;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStageTheme(t.id)}
                  aria-pressed={active}
                  title={label}
                  aria-label={label}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span aria-hidden="true">{t.emoji}</span>
                  <span className={active ? 'inline' : 'hidden lg:inline'}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setBadgesOpen(true)}
            aria-label={copy.badges}
            className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-amber-800 hover:bg-amber-100 cursor-pointer"
          >
            <span aria-hidden="true">🏆</span>
            <span className="hidden md:inline">{copy.badges}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-label={copy.settings}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">{copy.settings}</span>
            <span className="hidden text-[11px] font-semibold text-slate-400 xl:inline">
              · {song.bpm} {copy.bpmUnit}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'))
            }
            aria-label="Toggle language"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <span
              className={locale === 'zh' ? 'text-slate-900' : 'text-slate-400'}
            >
              繁
            </span>
            <span className="text-slate-300">/</span>
            <span
              className={locale === 'en' ? 'text-slate-900' : 'text-slate-400'}
            >
              EN
            </span>
          </button>
        </div>
      </header>

      <JukeboxDrawer
        open={jukeboxOpen}
        locale={locale}
        currentId={currentPresetId}
        onClose={() => setJukeboxOpen(false)}
        onSelect={(p) => void handleSelectPreset(p)}
      />
      <BadgesModal
        open={badgesOpen}
        locale={locale}
        onClose={() => setBadgesOpen(false)}
      />
      {toast && (
        <div
          className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg"
          role="status"
        >
          {toast}
        </div>
      )}

      {/* Stage with 1.5x Dancing Puppets, Spotlights & Crisp Local .webp Backdrops */}
      <BandStage
        locale={locale}
        song={song}
        stageTheme={stageTheme}
        selectedInstrument={selectedInstrument}
        activeInstruments={activeInstruments}
        tappedInstrument={tappedInstrument}
        hitCounts={hitCounts}
        isPlaying={isPlaying}
        currentStep={currentStep}
        countInBeat={countInBeat}
        onSelectCharacter={handleSelectCharacter}
      />

      {/* Unified Tap-to-Invite Band Dock + Circular-Dot Music Sheet */}
      <section className="shrink-0 border-t border-slate-100 bg-[#fafaf8] px-3 pb-4 pt-2.5 sm:px-6 sm:pb-5">
        <div className="mx-auto max-w-6xl space-y-2.5">
          {/* 10-Character Horizontal Tap-to-Invite Dock */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 sheet-scrollbar lg:justify-center">
            {HK_INSTRUMENTS.map((inst) => {
              const isEnabled = song.tracks[inst.id].enabled;
              const isSelected = isEnabled && selectedInstrument === inst.id;

              return (
                <div key={inst.id} className="relative shrink-0 pt-1.5 pr-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      isEnabled
                        ? handleSelectCharacter(inst.id)
                        : handleInviteToStage(inst.id)
                    }
                    aria-pressed={isSelected}
                    title={
                      isEnabled
                        ? copy.shortNames[inst.id]
                        : `${copy.inviteToStage}: ${copy.shortNames[inst.id]}`
                    }
                    className={`peer flex w-[72px] sm:w-20 flex-col items-center gap-1 rounded-2xl border-2 px-1.5 py-2 transition-all cursor-pointer active:scale-95 ${
                      isEnabled
                        ? isSelected
                          ? 'bg-white shadow-md'
                          : 'bg-white/95 shadow-xs hover:shadow-sm'
                        : 'border-dashed border-slate-200 bg-slate-50/80 opacity-60 hover:opacity-100 hover:border-slate-300 hover:bg-white'
                    }`}
                    style={
                      isEnabled
                        ? {
                            borderColor: inst.color,
                            backgroundColor: isSelected
                              ? `${inst.color}18`
                              : '#ffffff',
                            boxShadow: isSelected
                              ? `0 0 0 2px ${inst.color}33, 0 6px 14px ${inst.color}2e`
                              : `0 2px 8px ${inst.color}1a`,
                          }
                        : undefined
                    }
                  >
                    <BandCharacterSvg
                      instrumentId={inst.id}
                      size={46}
                      className="h-11 w-11 sm:h-12 sm:w-12 shrink-0"
                    />
                    <span
                      className={`w-full truncate text-center text-[11px] font-extrabold leading-tight ${
                        isEnabled ? 'text-slate-800' : 'text-slate-500'
                      }`}
                    >
                      {copy.shortNames[inst.id]}
                    </span>
                  </button>

                  {isEnabled ? (
                    enabledCount > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFromStage(inst.id)}
                        aria-label={`${copy.removeFromStage} ${copy.shortNames[inst.id]}`}
                        title={copy.removeFromStage}
                        className="absolute right-0 top-0 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-colors hover:border-rose-500 hover:bg-rose-500 hover:text-white cursor-pointer"
                      >
                        <X className="h-3 w-3 stroke-[2.75]" />
                      </button>
                    )
                  ) : (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-600 shadow-2xs transition-colors peer-hover:bg-sky-500 peer-hover:text-white"
                    >
                      <Plus className="h-3 w-3 stroke-[2.75]" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Flat Circular-Dot Rhythm Grid */}
          <SequencerGrid
            locale={locale}
            song={song}
            instrument={activeDef}
            isPlaying={isPlaying}
            currentStep={currentStep}
            countInEnabled={countInEnabled}
            countInBeat={countInBeat}
            onTogglePlay={() => void handleTogglePlay()}
            onToggleCountIn={() => setCountInEnabled((prev) => !prev)}
            onToggleCell={handleToggleCell}
            onChangeTotalSteps={handleChangeTotalSteps}
          />
        </div>
      </section>

      {/* Settings Drawer (All Advanced Controls) */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[2px]"
          onClick={() => setSettingsOpen(false)}
        >
          <aside
            aria-label={copy.settings}
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-slate-600" />
                <h2 className="text-base font-extrabold text-slate-900">
                  {copy.settings}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label={copy.close}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                {copy.close}
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Stage Backdrop Switcher */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="mb-2 text-xs font-extrabold text-slate-700">
                  {copy.stageBackdrop}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {STAGE_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStageTheme(t.id)}
                      aria-pressed={t.id === stageTheme}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                        t.id === stageTheme
                          ? 'bg-amber-400 text-slate-900 shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-amber-50'
                      }`}
                    >
                      <span aria-hidden="true">{t.emoji}</span>
                      <span>{locale === 'zh' ? t.zh : t.en}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tempo Slider */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-700">
                  <span>{copy.tempo}</span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700">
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

              {/* Time Signature */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="mb-2 text-xs font-extrabold text-slate-700">
                  {copy.timeSignature}
                </div>
                <div className="flex flex-wrap gap-2">
                  {TIME_SIGNATURE_LIST.map((ts) => {
                    const selected = song.timeSignature === ts;
                    return (
                      <button
                        key={ts}
                        type="button"
                        onClick={() => handleTimeSignatureChange(ts)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-sky-500 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {ts}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale & Master Volume */}
              <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-700">
                    {copy.scale}
                  </span>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                    {(['pentatonic', 'major'] as const).map((scaleOption) => (
                      <button
                        key={scaleOption}
                        type="button"
                        onClick={() => handleScaleChange(scaleOption)}
                        className={`rounded-lg px-3 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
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

                <div className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="shrink-0 text-xs font-extrabold text-slate-700">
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
                  <span className="w-7 text-right text-xs font-extrabold text-slate-700">
                    {song.masterVolume}
                  </span>
                </div>
              </div>

              {/* Bar & 1-Minute Cap Controls */}
              <div className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    {formattedDuration} / 1:00
                  </span>
                  <span className="rounded-full border border-amber-200 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                    {song.bars >= maxBars ? copy.maxReached : copy.upToOneMin}
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-200/80">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${durationPercent}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-amber-950">
                    {song.bars}/{maxBars} {copy.bars}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRemoveBar}
                      disabled={song.bars <= 1}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                      {copy.barLabel}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBar}
                      disabled={song.bars >= maxBars}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      {copy.barLabel}
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateBar}
                      disabled={song.bars >= maxBars}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <CopyPlus className="h-3 w-3" />
                      {copy.duplicateBar}
                    </button>
                  </div>
                </div>
              </div>

              {/* Per-Instrument Mixer (Volume / Mute / Solo / Clear) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  {copy.instrumentMixer}
                </h3>

                {enabledInstruments.length === 0 ? (
                  <p className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs font-semibold text-slate-500">
                    {copy.emptyStageHint}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {enabledInstruments.map((inst) => {
                      const track = song.tracks[inst.id];
                      const noteCount = Object.values(track.pattern).reduce(
                        (sum, rows) => sum + rows.length,
                        0
                      );

                      return (
                        <div
                          key={inst.id}
                          className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <BandCharacterSvg
                                instrumentId={inst.id}
                                size={32}
                                className="shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-extrabold text-slate-800">
                                  {copy.shortNames[inst.id]}
                                </div>
                                <div className="text-[11px] font-semibold text-slate-400">
                                  {noteCount} {copy.notesCount}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleMute(inst.id)}
                                title={copy.mute}
                                aria-label={`${copy.mute} ${copy.shortNames[inst.id]}`}
                                className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                                  track.muted
                                    ? 'bg-slate-800 text-white'
                                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                M
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleSolo(inst.id)}
                                title={copy.solo}
                                aria-label={`${copy.solo} ${copy.shortNames[inst.id]}`}
                                className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                                  track.solo
                                    ? 'bg-amber-400 text-amber-950'
                                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-amber-50'
                                }`}
                              >
                                S
                              </button>
                              <button
                                type="button"
                                onClick={() => handleClearTrack(inst.id)}
                                title={copy.clearTrack}
                                aria-label={`${copy.clearTrack} ${copy.shortNames[inst.id]}`}
                                className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {track.muted || track.volume === 0 ? (
                              <VolumeX className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            )}
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={track.volume}
                              onChange={(e) =>
                                handleTrackVolumeChange(
                                  inst.id,
                                  Number(e.target.value)
                                )
                              }
                              aria-label={`${copy.trackVolume} ${copy.shortNames[inst.id]}`}
                              className="w-full accent-sky-500 cursor-pointer"
                            />
                            <span className="w-7 text-right text-[11px] font-bold text-slate-500">
                              {track.volume}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reset Song Button */}
              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleResetSong}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs font-extrabold text-rose-600 transition-colors hover:bg-rose-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {copy.resetSong}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
