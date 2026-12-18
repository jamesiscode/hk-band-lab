import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  CopyPlus,
  Minus,
  Music2,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { I18N } from '../data/i18n';
import { decodeSongFromUrl } from '../utils/shareLink';
import {
  createStarterSong,
  HK_INSTRUMENTS,
  INSTRUMENT_BY_ID,
} from '../data/instruments';
import {
  HK_STAGE_LOCALES,
  STAGE_LOCALE_BY_ID,
} from '../data/locales';
import type {
  BandSong,
  InstrumentId,
  Locale,
  ScaleId,
  StageThemeId,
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
import { ShareModal } from './ShareModal';
import { TourModal } from './TourModal';
import { WelcomeNicknameModal } from './WelcomeNicknameModal';
import {
  evaluateTourStops,
  getActiveInstrumentsWithNotesCount,
  getTourStopById,
  getTourStopForStage,
  HK_BAND_TOUR_STOPS,
  loadSyncedTourState,
  saveSyncedTourState,
  type TourProgressState,
  type TourStopDef,
  type TourStopId,
} from '../data/tour';
import { buildTrackPatterns, type MusicPreset } from '../data/demoSongs';
import { BandCharacterSvg } from './BandCharacterSvg';
import { BandStage } from './BandStage';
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

const NICKNAME_STORAGE_KEY = 'hk_band_lab_nickname';

export function BandStudioShell() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('hk_band_lab_locale');
      return saved === 'zh' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [isRecording, setIsRecording] = useState(false);
  const [stageTheme, setStageTheme] = useState<StageThemeId>('harbour');
  const [initialSynced] = useState(() => loadSyncedTourState());
  const [tourProgress, setTourProgress] = useState<TourProgressState>(
    initialSynced.tour
  );
  const tourProgressRef = useRef<TourProgressState>(initialSynced.tour);
  const [unlockedLocales, setUnlockedLocales] = useState<StageThemeId[]>(
    initialSynced.unlockedLocales
  );
  const unlockedLocalesRef = useRef<StageThemeId[]>(
    initialSynced.unlockedLocales
  );
  const [lockedClueStage, setLockedClueStage] = useState<StageThemeId | null>(
    null
  );
  const [tourToastStop, setTourToastStop] = useState<TourStopDef | null>(null);
  const [isPresetUntouched, setIsPresetUntouched] = useState(false);
  const [starterHeritageEdited, setStarterHeritageEdited] = useState(false);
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
  const [shareOpen, setShareOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [bandNickname, setBandNickname] = useState<string>(() => {
    try {
      return (localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '').trim();
    } catch {
      return '';
    }
  });
  const [nicknameModalOpen, setNicknameModalOpen] = useState<boolean>(
    () => bandNickname.trim().length === 0
  );
  const [currentPresetId, setCurrentPresetId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const lockedClueTimerRef = useRef<number | null>(null);
  const unlockToastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const dismissLockedClue = useCallback(() => {
    if (lockedClueTimerRef.current !== null) {
      window.clearTimeout(lockedClueTimerRef.current);
      lockedClueTimerRef.current = null;
    }
    setLockedClueStage(null);
  }, []);

  const showLockedClue = useCallback((id: StageThemeId) => {
    setLockedClueStage(id);
    if (lockedClueTimerRef.current !== null) {
      window.clearTimeout(lockedClueTimerRef.current);
    }
    lockedClueTimerRef.current = window.setTimeout(() => {
      setLockedClueStage(null);
      lockedClueTimerRef.current = null;
    }, 6000);
  }, []);

  const dismissUnlockToast = useCallback(() => {
    if (unlockToastTimerRef.current !== null) {
      window.clearTimeout(unlockToastTimerRef.current);
      unlockToastTimerRef.current = null;
    }
    setTourToastStop(null);
  }, []);

  const commitTourUpdate = useCallback(
    (
      baseTour: TourProgressState,
      candidateStopIds: TourStopId[],
      preferredStage?: StageThemeId
    ) => {
      const existingCompleted = new Set<TourStopId>(baseTour.completedIds);
      const freshStops = candidateStopIds
        .filter((id) => !existingCompleted.has(id))
        .map((id) => getTourStopById(id));

      const mergedCompleted = Array.from(
        new Set<TourStopId>([...baseTour.completedIds, ...candidateStopIds])
      );
      const mergedLocalesInput = [...unlockedLocalesRef.current];
      for (const stop of freshStops) {
        if (
          stop.unlocksStage &&
          !mergedLocalesInput.includes(stop.unlocksStage)
        ) {
          mergedLocalesInput.push(stop.unlocksStage);
        }
      }

      const finalTour: TourProgressState = {
        ...baseTour,
        completedIds: mergedCompleted,
      };

      const normalizedLocales = saveSyncedTourState(
        finalTour,
        mergedLocalesInput
      );
      const syncedCompleted = Array.from(
        new Set<TourStopId>([
          ...finalTour.completedIds,
          ...HK_BAND_TOUR_STOPS.filter(
            (s) => s.unlocksStage && normalizedLocales.includes(s.unlocksStage)
          ).map((s) => s.id),
        ])
      );
      const syncedTour: TourProgressState = {
        ...finalTour,
        completedIds: syncedCompleted,
      };

      tourProgressRef.current = syncedTour;
      setTourProgress(syncedTour);
      unlockedLocalesRef.current = normalizedLocales;
      setUnlockedLocales(normalizedLocales);

      if (freshStops.length > 0) {
        setLockedClueStage((prev) =>
          prev && normalizedLocales.includes(prev) ? null : prev
        );

        const primary =
          (preferredStage
            ? freshStops.find((s) => s.unlocksStage === preferredStage)
            : undefined) ??
          freshStops.find((s) => s.unlocksStage !== undefined) ??
          freshStops[0];

        setTourToastStop(primary);
        if (unlockToastTimerRef.current !== null) {
          window.clearTimeout(unlockToastTimerRef.current);
        }
        unlockToastTimerRef.current = window.setTimeout(() => {
          setTourToastStop(null);
          unlockToastTimerRef.current = null;
        }, 7500);
      }
    },
    []
  );

  const markStudioProduced = useCallback(() => {
    if (
      tourProgressRef.current.studioProduced &&
      tourProgressRef.current.completedIds.includes('stop_producer')
    ) {
      return;
    }
    const nextTour: TourProgressState = {
      ...tourProgressRef.current,
      studioProduced: true,
    };
    commitTourUpdate(nextTour, ['stop_producer']);
  }, [commitTourUpdate]);

  const handleSelectStage = useCallback(
    (id: StageThemeId) => {
      if (!unlockedLocalesRef.current.includes(id)) {
        showLockedClue(id);
        return;
      }
      dismissLockedClue();
      setStageTheme(id);
    },
    [showLockedClue, dismissLockedClue]
  );

  const handleTourUnlockedStage = useCallback(
    (id: StageThemeId) => {
      setStageTheme(id);
      dismissUnlockToast();
      dismissLockedClue();
      setSettingsOpen(false);
    },
    [dismissUnlockToast, dismissLockedClue]
  );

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
    setIsPresetUntouched(true);
    setStarterHeritageEdited(false);
    dismissLockedClue();
    setStageTheme(p.recommendedStage);
    setJukeboxOpen(false);

    const prevTour = tourProgressRef.current;
    let nextClassics = prevTour.classicSongsPlayed;
    if (
      p.type === 'classic' &&
      (p.category === 'cantonese' || p.category === 'chinese') &&
      !nextClassics.includes(p.id)
    ) {
      nextClassics = [...nextClassics, p.id];
    }
    const nextGrand = prevTour.playedGrandEnsemble || p.id === 'lab_grand';
    const nextTour: TourProgressState = {
      ...prevTour,
      classicSongsPlayed: nextClassics,
      playedGrandEnsemble: nextGrand,
    };

    const candidateStops: TourStopId[] = [];
    if (nextClassics.length >= 2) {
      candidateStops.push('stop_tram');
    }
    if (nextGrand) {
      candidateStops.push('stop_fireworks');
    }

    if (
      nextClassics !== prevTour.classicSongsPlayed ||
      nextGrand !== prevTour.playedGrandEnsemble ||
      candidateStops.some((id) => !prevTour.completedIds.includes(id))
    ) {
      commitTourUpdate(nextTour, candidateStops, p.recommendedStage);
    }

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

    showToast(
      `🎶 ${locale === 'zh' ? '正在播放' : 'Now Playing'}: 《${locale === 'zh' ? p.title.zh : p.title.en}》`
    );

    await startBandPlayback(false);
  };

  useEffect(() => {
    if (nicknameModalOpen) return;
    const satisfied = evaluateTourStops({
      song,
      isPresetUntouched,
      starterHeritageEdited,
      classicSongsPlayedCount: tourProgress.classicSongsPlayed.length,
      playedGrandEnsemble: tourProgress.playedGrandEnsemble,
      studioProduced: tourProgress.studioProduced,
    });
    const newlySatisfied = satisfied.filter(
      (id) => !tourProgressRef.current.completedIds.includes(id)
    );
    if (newlySatisfied.length > 0) {
      commitTourUpdate(tourProgressRef.current, newlySatisfied);
    }
  }, [
    song,
    isPresetUntouched,
    starterHeritageEdited,
    tourProgress,
    nicknameModalOpen,
    commitTourUpdate,
  ]);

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
      if (lockedClueTimerRef.current !== null) {
        window.clearTimeout(lockedClueTimerRef.current);
      }
      if (unlockToastTimerRef.current !== null) {
        window.clearTimeout(unlockToastTimerRef.current);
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

  useEffect(() => {
    try {
      localStorage.setItem('hk_band_lab_locale', locale);
    } catch {
      /* ignore */
    }
  }, [locale]);

  useEffect(() => {
    const shared = decodeSongFromUrl(window.location.search);
    if (!shared || !shared.tracks) return;
    const base = createStarterSong();
    const tracks = { ...base.tracks };
    for (const id of Object.keys(tracks) as InstrumentId[]) {
      const t = shared.tracks[id];
      tracks[id] = t ? { ...tracks[id], ...t } : { ...tracks[id], enabled: false, pattern: {} };
    }
    const timeSignature = shared.timeSignature ?? base.timeSignature;
    const totalSteps = shared.totalSteps ?? base.totalSteps;
    const stepsPerBar = TIME_SIGNATURES[timeSignature].stepsPerBar;
    const firstEnabled = HK_INSTRUMENTS.map((i) => i.id).find((id) => tracks[id].enabled);
    setIsPresetUntouched(true);
    setStarterHeritageEdited(false);
    setSong({
      ...base,
      bpm: shared.bpm ?? base.bpm,
      timeSignature,
      scale: shared.scale ?? base.scale,
      totalSteps,
      bars: Math.max(1, Math.ceil((totalSteps ?? stepsPerBar) / stepsPerBar)),
      tracks,
    });
    if (firstEnabled) setSelectedInstrument(firstEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildWavFilename = useCallback(() => {
    const clean = (t: string) =>
      t
        .normalize('NFKC')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
    const preset = currentPresetId ? song.titleEn : '';
    const titleText = clean(preset || STAGE_LOCALE_BY_ID[stageTheme].nameEn) || 'Beat';
    const nick = clean(bandNickname);
    return `${nick || 'HK-Band-Lab'}-${titleText}.wav`;
  }, [bandNickname, currentPresetId, song.titleEn, stageTheme]);

  const finishRecording = useCallback(async () => {
    const blob = await bandAudio.stopRecording();
    setIsRecording(false);
    if (!blob || blob.size === 0) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildWavFilename();
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(I18N[locale].audioDownloaded);
    markStudioProduced();
  }, [showToast, locale, buildWavFilename, markStudioProduced]);

  const handleToggleRecord = async () => {
    if (isRecording) {
      await finishRecording();
      return;
    }
    await bandAudio.unlockAudio();
    await bandAudio.startRecording();
    setIsRecording(true);
    if (!isPlaying) await startBandPlayback(countInEnabled);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      if (isRecording) await finishRecording();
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
    if (isPlaying) return;
    triggerStageTapAnimation(id);
    const def = INSTRUMENT_BY_ID[id];
    const previewRow = def.isPercussion ? 0 : 2;
    void bandAudio.previewNote(id, previewRow, song.scale);
  };

  const handleConfirmNickname = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBandNickname(trimmed);
    try {
      localStorage.setItem(NICKNAME_STORAGE_KEY, trimmed);
    } catch {
      /* ignore */
    }
    setNicknameModalOpen(false);
  };

  const handleTryTourStop = (stopId: TourStopId) => {
    setIsPresetUntouched(false);
    const enable = (prev: BandSong, id: InstrumentId): BandSong => ({
      ...prev,
      tracks: {
        ...prev.tracks,
        [id]: { ...prev.tracks[id], enabled: true, muted: false },
      },
    });
    let focus: InstrumentId = selectedInstrument;
    setSong((prev) => {
      let next = prev;
      if (stopId === 'stop_harbour') {
        const stepsPerBar = TIME_SIGNATURES['2/4'].stepsPerBar;
        next = {
          ...next,
          timeSignature: '2/4',
          bars: Math.max(1, Math.ceil(getEffectiveTotalSteps(next) / stepsPerBar)),
        };
        next = enable(next, 'chinese_drum');
      } else if (stopId === 'stop_nightmarket') {
        next = enable(enable(next, 'chinese_drum'), 'xylophone');
      } else if (stopId === 'stop_tram') {
        next = { ...next, scale: 'pentatonic' };
        next = enable(next, 'guzheng');
      } else if (stopId === 'stop_fireworks') {
        const stepsPerBar = TIME_SIGNATURES[next.timeSignature].stepsPerBar;
        next = {
          ...next,
          totalSteps: 32,
          bars: Math.max(1, Math.ceil(32 / stepsPerBar)),
        };
      }
      return next;
    });
    if (stopId === 'stop_harbour') focus = 'chinese_drum';
    else if (stopId === 'stop_nightmarket') focus = 'xylophone';
    else if (stopId === 'stop_tram') focus = 'guzheng';
    setSelectedInstrument(focus);
    setTourOpen(false);
  };

  const handleInviteToStage = (id: InstrumentId) => {
    setIsPresetUntouched(false);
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

    setIsPresetUntouched(false);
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
    setIsPresetUntouched(false);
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
    setIsPresetUntouched(false);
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

    setIsPresetUntouched(false);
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
    const limit = getMaxBarsForOneMinute(song.bpm, song.timeSignature);
    if (song.bars >= limit) return;

    setIsPresetUntouched(false);
    setSong((prev) => {
      const prevLimit = getMaxBarsForOneMinute(prev.bpm, prev.timeSignature);
      if (prev.bars >= prevLimit) return prev;
      const nextBars = prev.bars + 1;
      return {
        ...prev,
        bars: nextBars,
        totalSteps: getTotalSteps(nextBars, prev.timeSignature),
      };
    });
  };

  const handleRemoveBar = () => {
    setIsPresetUntouched(false);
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
    const limit = getMaxBarsForOneMinute(song.bpm, song.timeSignature);
    if (song.bars >= limit) return;

    setIsPresetUntouched(false);
    setSong((prev) => {
      const prevLimit = getMaxBarsForOneMinute(prev.bpm, prev.timeSignature);
      if (prev.bars >= prevLimit) return prev;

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
    setIsPresetUntouched(false);
    if (id === 'guzheng' || id === 'dizi') {
      setStarterHeritageEdited(true);
    }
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
    setIsPresetUntouched(false);
    setStarterHeritageEdited(false);
    dismissLockedClue();
    if (!unlockedLocalesRef.current.includes(stageTheme)) {
      setStageTheme('harbour');
    }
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

    setIsPresetUntouched(false);
    if (selectedInstrument === 'guzheng' || selectedInstrument === 'dizi') {
      setStarterHeritageEdited(true);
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

  const hotkeyRef = useRef<() => (e: KeyboardEvent) => void>(() => () => {});
  hotkeyRef.current = () => (e: KeyboardEvent) => {
    if (nicknameModalOpen) return;
    const el = e.target as HTMLElement | null;
    if (
      el &&
      (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
    ) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') {
      if (el && el.tagName === 'BUTTON') el.blur();
      e.preventDefault();
      if (!e.repeat) void handleTogglePlay();
      return;
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => hotkeyRef.current()(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[#fdfcf8] text-slate-800">
      {/* Kid-First Slim Header: Title + Nickname Pill + Jukebox + Share + Tour + Settings + Locale */}
      <header className="sticky top-0 z-30 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-slate-100 bg-white/95 px-3 py-1.5 backdrop-blur-xs sm:px-5 md:h-14 md:flex-nowrap md:py-0">
        <div className="flex min-w-0 items-center gap-2 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-white shadow-xs">
            <Music2 className="h-4 w-4" />
          </div>
          <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            {copy.appTitle}
          </h1>
          <button
            type="button"
            onClick={() => setNicknameModalOpen(true)}
            title={copy.editNickname}
            aria-label={`${copy.editNickname}: ${bandNickname || copy.whoPlayingPlaceholder}`}
            className="inline-flex max-w-[136px] sm:max-w-[180px] items-center gap-1 rounded-full border border-amber-200 bg-amber-50/85 px-2.5 py-1 text-[11px] sm:text-xs font-extrabold text-amber-950 transition-colors hover:bg-amber-100 cursor-pointer"
          >
            <span aria-hidden="true">🎸</span>
            <span className="truncate">{bandNickname || copy.whoPlayingPlaceholder}</span>
            <Pencil className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
          </button>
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

          <button
            type="button"
            onClick={() => {
              setShareOpen(true);
              markStudioProduced();
            }}
            aria-label={copy.shareBeat}
            className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{copy.shareBeat}</span>
          </button>

          <button
            type="button"
            onClick={() => setTourOpen(true)}
            aria-label={`${copy.tour} (${tourProgress.completedIds.length}/${HK_BAND_TOUR_STOPS.length})`}
            className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            <span className="hidden md:inline">{copy.tour}</span>
            <span>({tourProgress.completedIds.length}/{HK_BAND_TOUR_STOPS.length})</span>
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

      <WelcomeNicknameModal
        open={nicknameModalOpen}
        mandatory={bandNickname.trim().length === 0}
        locale={locale}
        initialValue={bandNickname}
        onToggleLocale={() => setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'))}
        onConfirm={handleConfirmNickname}
        onClose={() => setNicknameModalOpen(false)}
      />

      <JukeboxDrawer
        open={jukeboxOpen}
        locale={locale}
        currentId={currentPresetId}
        onClose={() => setJukeboxOpen(false)}
        onSelect={(p) => void handleSelectPreset(p)}
      />
      <ShareModal
        open={shareOpen}
        locale={locale}
        song={song}
        onClose={() => setShareOpen(false)}
        onCopied={() => {
          showToast(I18N[locale].shareLinkCopied);
          markStudioProduced();
        }}
      />
      <TourModal
        open={tourOpen}
        locale={locale}
        completedIds={tourProgress.completedIds}
        unlockedLocales={unlockedLocales}
        currentStageTheme={stageTheme}
        enabledCount={enabledCount}
        activeWithNotesCount={getActiveInstrumentsWithNotesCount(song)}
        classicSongsPlayedCount={tourProgress.classicSongsPlayed.length}
        effectiveTotalSteps={effectiveTotalSteps}
        onClose={() => setTourOpen(false)}
        onTryStop={handleTryTourStop}
        onVisitStage={(id) => {
          handleTourUnlockedStage(id);
          setTourOpen(false);
        }}
        onOpenShare={() => {
          setTourOpen(false);
          setShareOpen(true);
          markStudioProduced();
        }}
      />
      {(tourToastStop || toast) && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[70] flex w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 flex-col items-center gap-2">
          {tourToastStop && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto anim-unlock-toast flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-4 py-3 text-white shadow-2xl"
            >
              <div className="flex min-w-0 items-center gap-2 text-sm font-extrabold">
                <span className="text-lg shrink-0" aria-hidden="true">
                  🎉
                </span>
                <span className="truncate">
                  {(() => {
                    const badgeName =
                      locale === 'zh'
                        ? tourToastStop.badgeNameZh
                        : tourToastStop.badgeNameEn;
                    const stageDef = tourToastStop.unlocksStage
                      ? STAGE_LOCALE_BY_ID[tourToastStop.unlocksStage]
                      : null;
                    if (stageDef) {
                      const stageName =
                        locale === 'zh' ? stageDef.nameZh : stageDef.nameEn;
                      return `${copy.unlockedPrefix} ${tourToastStop.badgeEmoji} ${badgeName} ${copy.andJoiner} ${stageDef.emoji} ${stageName}${locale === 'zh' ? '！' : '!'}`;
                    }
                    return `${copy.unlockedPrefix} ${tourToastStop.badgeEmoji} ${badgeName}${locale === 'zh' ? '！' : '!'}`;
                  })()}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {tourToastStop.unlocksStage ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleTourUnlockedStage(tourToastStop.unlocksStage!)
                    }
                    className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm transition-transform hover:brightness-105 active:scale-95 cursor-pointer"
                  >
                    {copy.tourNow}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      dismissUnlockToast();
                      setTourOpen(true);
                    }}
                    className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm transition-transform hover:brightness-105 active:scale-95 cursor-pointer"
                  >
                    {copy.viewTour}
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissUnlockToast}
                  aria-label={copy.close}
                  className="rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {toast && (
            <div
              className="pointer-events-auto rounded-full bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg"
              role="status"
            >
              {toast}
            </div>
          )}
        </div>
      )}

      {/* Stage with 1.5x Dancing Puppets, Spotlights & Crisp Local .webp Backdrops */}
      <BandStage
        locale={locale}
        song={song}
        stageTheme={stageTheme}
        unlockedLocales={unlockedLocales}
        lockedClueStage={lockedClueStage}
        classicSongsPlayedCount={tourProgress.classicSongsPlayed.length}
        effectiveTotalSteps={effectiveTotalSteps}
        selectedInstrument={selectedInstrument}
        activeInstruments={activeInstruments}
        tappedInstrument={tappedInstrument}
        hitCounts={hitCounts}
        isPlaying={isPlaying}
        currentStep={currentStep}
        countInBeat={countInBeat}
        onSelectCharacter={handleSelectCharacter}
        onSelectStage={handleSelectStage}
        onDismissLockedClue={dismissLockedClue}
        onOpenTour={() => setTourOpen(true)}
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
            isRecording={isRecording}
            onToggleRecord={() => void handleToggleRecord()}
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
              {/* Band Nickname */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-600">
                    {copy.bandNicknameLabel}
                  </div>
                  <div className="mt-0.5 truncate text-sm font-extrabold text-slate-900">
                    🎸 {bandNickname || copy.whoPlayingPlaceholder}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    setNicknameModalOpen(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.editNickname}</span>
                </button>
              </div>

              {/* Stage Backdrop Switcher */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-700">
                  <span>{copy.stageBackdrop}</span>
                  <span className="text-[11px] font-bold text-amber-800">
                    {unlockedLocales.length}/{HK_STAGE_LOCALES.length}{' '}
                    {copy.unlockedLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {HK_STAGE_LOCALES.map((loc) => {
                    const isUnlocked = unlockedLocales.includes(loc.id);
                    const isActiveUnlocked =
                      loc.id === stageTheme && isUnlocked;
                    const shortLabel =
                      locale === 'zh' ? loc.shortZh : loc.shortEn;
                    const fullLabel =
                      locale === 'zh' ? loc.nameZh : loc.nameEn;

                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectStage(loc.id)}
                        aria-pressed={isActiveUnlocked}
                        aria-label={
                          isUnlocked
                            ? `${fullLabel} (${copy.unlockedLabel})`
                            : `${fullLabel} (${copy.lockedLabel})`
                        }
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                          isUnlocked
                            ? isActiveUnlocked
                              ? 'bg-amber-400 text-slate-900 shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-amber-50'
                            : 'border border-dashed border-slate-300 bg-slate-100/80 text-slate-400 opacity-70 hover:opacity-95'
                        }`}
                      >
                        <span aria-hidden="true">{loc.emoji}</span>
                        <span className="truncate">{shortLabel}</span>
                        {isUnlocked ? (
                          <Check
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActiveUnlocked
                                ? 'text-slate-900'
                                : 'text-emerald-600'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            className="text-xs leading-none"
                            aria-hidden="true"
                          >
                            🔒
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {lockedClueStage &&
                !unlockedLocales.includes(lockedClueStage) ? (
                  <div className="mt-3 anim-clue-pop rounded-xl border border-amber-300 bg-white p-3 text-left shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-slate-900">
                          <span aria-hidden="true">
                            {STAGE_LOCALE_BY_ID[lockedClueStage].emoji}
                          </span>
                          <span aria-hidden="true">🔒</span>
                          <span>
                            {locale === 'zh'
                              ? STAGE_LOCALE_BY_ID[lockedClueStage].nameZh
                              : STAGE_LOCALE_BY_ID[lockedClueStage].nameEn}
                          </span>
                          {(() => {
                            const clueStop = getTourStopForStage(lockedClueStage);
                            return clueStop ? (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                                {locale === 'zh'
                                  ? clueStop.missionTitleZh
                                  : clueStop.missionTitleEn}
                              </span>
                            ) : null;
                          })()}
                          {lockedClueStage === 'nightmarket' && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              {Math.min(enabledCount, 4)}/4 {copy.membersUnit}
                            </span>
                          )}
                          {lockedClueStage === 'tram' && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              {Math.min(tourProgress.classicSongsPlayed.length, 2)}/2{' '}
                              {copy.songsUnit}
                            </span>
                          )}
                          {lockedClueStage === 'fireworks' && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              {Math.min(effectiveTotalSteps, 32)}/32{' '}
                              {copy.stepsUnit}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold leading-snug text-slate-600">
                          {locale === 'zh'
                            ? STAGE_LOCALE_BY_ID[lockedClueStage].clueZh
                            : STAGE_LOCALE_BY_ID[lockedClueStage].clueEn}
                        </p>
                        {stageTheme === lockedClueStage && (
                          <p className="text-[11px] font-bold text-amber-700">
                            🎫 {copy.guestPassHint}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            dismissLockedClue();
                            setSettingsOpen(false);
                            setTourOpen(true);
                          }}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-xs hover:brightness-105 cursor-pointer"
                        >
                          <Trophy className="h-3 w-3" aria-hidden="true" />
                          <span>{copy.openTour}</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={dismissLockedClue}
                        aria-label={copy.close}
                        className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  !unlockedLocales.includes(stageTheme) && (
                    <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white/90 px-3 py-2 text-[11px] font-bold text-amber-800">
                      <span aria-hidden="true">🎫</span>
                      <span>
                        {copy.guestPassBadge}:{' '}
                        {locale === 'zh'
                          ? STAGE_LOCALE_BY_ID[stageTheme].nameZh
                          : STAGE_LOCALE_BY_ID[stageTheme].nameEn}
                      </span>
                    </div>
                  )
                )}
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
