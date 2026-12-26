import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  CopyPlus,
  Download,
  Lock,
  Minus,
  Music2,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { I18N } from '../data/i18n';
import { decodeSongFromUrl } from '../utils/shareLink';
import {
  createStarterSong,
  HK_INSTRUMENTS,
  INSTRUMENT_BY_ID,
  STARTER_DUO_IDS,
} from '../data/instruments';
import {
  getJourneyUnlockedStages,
  HK_STAGE_LOCALES,
  loadJourneyProgress,
  loadParentUnlockAll,
  saveJourneyProgress,
  saveParentUnlockAll,
  STAGE_LOCALE_BY_ID,
  VALID_STAGE_IDS,
  type JourneyProgress,
} from '../data/locales';
import type {
  BandSong,
  InstrumentId,
  Locale,
  ScaleId,
  StageThemeId,
  TimeSignatureId,
} from '../types/band';
import { bandAudio, type AudioDiagnostics } from '../utils/audioEngine';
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
  evaluateMissionSteps,
  getLevelForStage,
  getLevelProgress,
  getNextHighlight,
  getNextMission,
  isLevelComplete,
  isMissionComplete,
  isReadyToLatchPlay,
  LEVEL_BY_ID,
  loadSyncedTourState,
  MISSION_BY_ID,
  saveSyncedTourState,
  TOTAL_MISSIONS,
  type MissionDef,
  type MissionEvalContext,
  type TourProgressState,
} from '../data/tour';
import { LiveCoachBanner } from './LiveCoachBanner';
import { playExampleNotes, stopExample } from '../utils/missionAudio';
import {
  buildAllInstrumentPatterns,
  buildTrackPatterns,
  getPresetCategories,
  MUSIC_PRESETS,
  type MusicPreset,
} from '../data/demoSongs';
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

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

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
  const [journeyProgress, setJourneyProgress] = useState<JourneyProgress>(() =>
    loadJourneyProgress()
  );
  const journeyProgressRef = useRef<JourneyProgress>(journeyProgress);
  const [parentUnlockAll, setParentUnlockAll] = useState<boolean>(() =>
    loadParentUnlockAll()
  );
  const effectiveUnlockedLocales = useMemo<StageThemeId[]>(
    () => (parentUnlockAll ? [...VALID_STAGE_IDS] : unlockedLocales),
    [parentUnlockAll, unlockedLocales]
  );
  const effectiveUnlockedLocalesRef = useRef<StageThemeId[]>(
    effectiveUnlockedLocales
  );
  useEffect(() => {
    effectiveUnlockedLocalesRef.current = effectiveUnlockedLocales;
  }, [effectiveUnlockedLocales]);

  const [holdProgress, setHoldProgress] = useState<number>(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const holdCompletedRef = useRef<boolean>(false);

  const [lockedClueStage, setLockedClueStage] = useState<StageThemeId | null>(
    null
  );
  const [celebration, setCelebration] = useState<{
    text: string;
    stageId?: StageThemeId;
    nextMissionId?: string;
  } | null>(null);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [missionDone, setMissionDone] = useState(false);
  const [playLatched, setPlayLatched] = useState(false);
  const [extraInvites, setExtraInvites] = useState(0);
  const [notesToggledSincePreset, setNotesToggledSincePreset] = useState(0);
  const [producedThisMission, setProducedThisMission] = useState(false);
  const presetCompanionsRef = useRef<Partial<
    Record<InstrumentId, Record<number, number[]>>
  > | null>(null);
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
  const [audioDiag, setAudioDiag] = useState<AudioDiagnostics | null>(null);
  const [audioTestResult, setAudioTestResult] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => setInstallPrompt(null);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  };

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
    setCelebration(null);
  }, []);

  const markStudioProduced = useCallback(() => {
    setProducedThisMission(true);
  }, []);

  const announceUnlockedStages = useCallback(
    (newlyUnlocked: StageThemeId[]) => {
      if (newlyUnlocked.length === 0) return;
      void bandAudio.playUiChime('complete');
      setLockedClueStage((cur) => (cur && newlyUnlocked.includes(cur) ? null : cur));
      const names = newlyUnlocked
        .map((id) => {
          const loc = STAGE_LOCALE_BY_ID[id];
          return `${loc.emoji} ${locale === 'zh' ? loc.nameZh : loc.nameEn}`;
        })
        .join(' · ');
      const text = `🎉 ${I18N[locale].stageUnlockedToastPrefix} ${names}`;
      setCelebration({ text, stageId: newlyUnlocked[0] });
      if (unlockToastTimerRef.current !== null) {
        window.clearTimeout(unlockToastTimerRef.current);
      }
      unlockToastTimerRef.current = window.setTimeout(() => {
        setCelebration(null);
        unlockToastTimerRef.current = null;
      }, 8000);
    },
    [locale]
  );

  const checkAndPersistJourneyUnlocks = useCallback(
    (nextProgress: JourneyProgress, completedCount: number, silent = false) => {
      const journeyStages = getJourneyUnlockedStages(nextProgress, completedCount);
      const before = unlockedLocalesRef.current;
      const merged = saveSyncedTourState(tourProgressRef.current, [
        ...before,
        ...journeyStages,
      ]);
      const newlyUnlocked = merged.filter((id) => !before.includes(id));
      unlockedLocalesRef.current = merged;
      setUnlockedLocales(merged);
      if (!silent && newlyUnlocked.length > 0) {
        announceUnlockedStages(newlyUnlocked);
      }
    },
    [announceUnlockedStages]
  );

  const updateJourneyProgress = useCallback(
    (updater: (prev: JourneyProgress) => JourneyProgress | null, silent = false) => {
      const prev = journeyProgressRef.current;
      const next = updater(prev);
      if (!next) return;
      journeyProgressRef.current = next;
      setJourneyProgress(next);
      saveJourneyProgress(next);
      checkAndPersistJourneyUnlocks(
        next,
        tourProgressRef.current.completedMissionIds.length,
        silent
      );
    },
    [checkAndPersistJourneyUnlocks]
  );

  const cancelParentHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartRef.current = null;
    holdCompletedRef.current = false;
    setHoldProgress(0);
  }, []);

  const startParentHold = useCallback(() => {
    if (parentUnlockAll || holdTimerRef.current !== null) return;
    holdCompletedRef.current = false;
    holdStartRef.current = Date.now();
    setHoldProgress(0);
    holdTimerRef.current = window.setInterval(() => {
      const start = holdStartRef.current;
      if (start === null) return;
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, elapsed / 3000);
      setHoldProgress(ratio);
      if (elapsed >= 3000 && !holdCompletedRef.current) {
        holdCompletedRef.current = true;
        if (holdTimerRef.current !== null) {
          window.clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        holdStartRef.current = null;
        setHoldProgress(0);
        setParentUnlockAll(true);
        saveParentUnlockAll(true);
        dismissLockedClue();
        void bandAudio.playUiChime('complete');
        showToast(I18N[locale].parentModeEnabledToast);
      }
    }, 30);
  }, [parentUnlockAll, dismissLockedClue, showToast, locale]);

  const handleReturnToEarnedProgress = useCallback(() => {
    cancelParentHold();
    setParentUnlockAll(false);
    saveParentUnlockAll(false);
    if (!unlockedLocalesRef.current.includes(stageTheme)) {
      setStageTheme('harbour');
    }
    showToast(I18N[locale].parentModeDisabledToast);
  }, [cancelParentHold, stageTheme, showToast, locale]);

  const handleSelectStage = useCallback(
    (id: StageThemeId) => {
      if (!effectiveUnlockedLocalesRef.current.includes(id)) {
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

  const playbackGenRef = useRef(0);
  const playRequestedRef = useRef(false);

  const stopBandPlayback = useCallback(() => {
    playRequestedRef.current = false;
    playbackGenRef.current += 1;
    bandAudio.stop();
    setIsPlaying(false);
    setCountInBeat(null);
    setCurrentStep(0);
    setActiveInstruments([]);
  }, []);

  const startBandPlayback = useCallback(async (withCountIn: boolean) => {
    const gen = ++playbackGenRef.current;
    playRequestedRef.current = true;
    setIsPlaying(true);
    setCountInBeat(null);
    await bandAudio.start(
      songRef,
      (step, firingIds) => {
        if (playbackGenRef.current !== gen || !playRequestedRef.current) return;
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
        onCountIn: (beat) => {
          if (playbackGenRef.current !== gen || !playRequestedRef.current) return;
          setCountInBeat(beat);
        },
      }
    );
    if (!playRequestedRef.current) {
      if (bandAudio.isTransportPlaying()) {
        bandAudio.stop();
      }
      setIsPlaying(false);
      setCountInBeat(null);
    }
  }, []);

  const handleSelectPreset = async (p: MusicPreset) => {
    const wasPlaying = bandAudio.isTransportPlaying() || isPlaying;
    if (!wasPlaying) {
      setIsPlaying(false);
    }
    setCountInBeat(null);
    setCurrentStep(0);
    setActiveInstruments([]);
    setHitCounts(createInitialHitCounts());
    setCurrentPresetId(p.id);
    dismissLockedClue();
    setStageTheme(p.recommendedStage);
    setJukeboxOpen(false);

    setExtraInvites(0);
    setNotesToggledSincePreset(0);
    updateJourneyProgress((prev) =>
      prev.playedJukeboxIds.includes(p.id)
        ? null
        : { ...prev, playedJukeboxIds: [...prev.playedJukeboxIds, p.id] }
    );
    if (
      p.type === 'classic' &&
      getPresetCategories(p).some((c) => c === 'cantonese' || c === 'chinese') &&
      !tourProgressRef.current.classicSongsPlayed.includes(p.id)
    ) {
      const nextTour: TourProgressState = {
        ...tourProgressRef.current,
        classicSongsPlayed: [...tourProgressRef.current.classicSongsPlayed, p.id],
      };
      tourProgressRef.current = nextTour;
      setTourProgress(nextTour);
      saveSyncedTourState(nextTour, unlockedLocalesRef.current);
    }

    const presetTotalSteps = 32;
    const stepsPerBar = TIME_SIGNATURES[p.timeSignature].stepsPerBar;
    const bars = Math.max(1, Math.ceil(presetTotalSteps / stepsPerBar));
    const patterns = buildTrackPatterns(p, presetTotalSteps);
    presetCompanionsRef.current = buildAllInstrumentPatterns(p, presetTotalSteps);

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
    setCurrentStep(0);

    showToast(
      `🎶 ${locale === 'zh' ? '正在播放' : 'Now Playing'}: 《${locale === 'zh' ? p.title.zh : p.title.en}》`
    );

    if (wasPlaying) {
      bandAudio.hotSwapSong(nextSong);
    } else {
      await startBandPlayback(false);
    }
  };

  const currentPresetDef = useMemo(
    () => (currentPresetId ? MUSIC_PRESETS.find((x) => x.id === currentPresetId) : undefined),
    [currentPresetId]
  );
  const activeMission: MissionDef | null = activeMissionId
    ? (MISSION_BY_ID[activeMissionId] ?? null)
    : null;
  const missionCtx = useMemo<MissionEvalContext>(
    () => ({
      song,
      selectedInstrument,
      presetId: currentPresetId,
      presetType: currentPresetDef?.type ?? null,
      presetCategory: currentPresetDef?.category ?? null,
      presetCategories: currentPresetDef ? getPresetCategories(currentPresetDef) : [],
      extraInvites,
      notesToggledSincePreset,
      playLatched,
      producedThisMission,
    }),
    [
      song,
      selectedInstrument,
      currentPresetId,
      currentPresetDef,
      extraInvites,
      notesToggledSincePreset,
      playLatched,
      producedThisMission,
    ]
  );

  // Latch the "press Play" step once the earlier steps are satisfied.
  useEffect(() => {
    if (!activeMission || missionDone || nicknameModalOpen || playLatched) return;
    if (isPlaying && isReadyToLatchPlay(activeMission, missionCtx)) {
      setPlayLatched(true);
    }
  }, [activeMission, missionDone, nicknameModalOpen, playLatched, isPlaying, missionCtx]);

  // Complete the active mission as soon as every step is live-satisfied.
  useEffect(() => {
    if (!activeMission || missionDone || nicknameModalOpen) return;
    if (!isMissionComplete(activeMission, missionCtx)) return;
    setMissionDone(true);
    void bandAudio.playUiChime('complete');
    const prev = tourProgressRef.current;
    const nick = bandNickname.trim() || (locale === 'zh' ? '小樂手' : 'friend');
    const nextMission = getNextMission(
      activeMission.id,
      [...prev.completedMissionIds, activeMission.id]
    );
    let text = I18N[locale].missionCompleteToast
      .replace('{nickname}', nick)
      .replace(
        '{mission}',
        locale === 'zh' ? activeMission.titleZh : activeMission.titleEn
      );
    let stageId: StageThemeId | undefined;
    if (!prev.completedMissionIds.includes(activeMission.id)) {
      const next: TourProgressState = {
        ...prev,
        completedMissionIds: [...prev.completedMissionIds, activeMission.id],
      };
      const before = unlockedLocalesRef.current;
      const journeyStages = getJourneyUnlockedStages(
        journeyProgressRef.current,
        next.completedMissionIds.length
      );
      const normalized = saveSyncedTourState(next, [...before, ...journeyStages]);
      tourProgressRef.current = next;
      setTourProgress(next);
      unlockedLocalesRef.current = normalized;
      setUnlockedLocales(normalized);
      if (isLevelComplete(activeMission.level, next.completedMissionIds)) {
        const lvl = LEVEL_BY_ID[activeMission.level];
        const stage = STAGE_LOCALE_BY_ID[lvl.stageId];
        stageId = lvl.stageId;
        setLockedClueStage((cur) => (cur && normalized.includes(cur) ? null : cur));
        text = I18N[locale].levelCompleteToast
          .replace('{nickname}', nick)
          .replace('{level}', locale === 'zh' ? lvl.nameZh : lvl.nameEn)
          .replace('{trophy}', `${lvl.trophyEmoji} ${locale === 'zh' ? lvl.trophyZh : lvl.trophyEn}`)
          .replace('{stage}', `${stage.emoji} ${locale === 'zh' ? stage.nameZh : stage.nameEn}`);
      }
    }
    setCelebration({ text, stageId, nextMissionId: nextMission?.id });
    if (unlockToastTimerRef.current !== null) {
      window.clearTimeout(unlockToastTimerRef.current);
    }
    unlockToastTimerRef.current = window.setTimeout(() => {
      setCelebration(null);
      unlockToastTimerRef.current = null;
    }, 8000);
  }, [activeMission, missionDone, nicknameModalOpen, missionCtx, bandNickname, locale]);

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
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
      }
      playRequestedRef.current = false;
      playbackGenRef.current += 1;
      bandAudio.stop();
    };
  }, []);

  useEffect(() => {
    const wakeAudio = (e: Event) => {
      if (!bandAudio.isAudioRunning()) {
        void bandAudio.unlockAudio(e.type);
      }
    };
    window.addEventListener('click', wakeAudio, { passive: true });
    window.addEventListener('touchend', wakeAudio, { passive: true });
    window.addEventListener('keydown', wakeAudio, { passive: true });
    return () => {
      window.removeEventListener('click', wakeAudio);
      window.removeEventListener('touchend', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) {
      cancelParentHold();
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, cancelParentHold]);

  useEffect(() => {
    if (!settingsOpen) return;
    const refresh = () => setAudioDiag(bandAudio.getDiagnostics());
    refresh();
    const id = window.setInterval(refresh, 500);
    return () => window.clearInterval(id);
  }, [settingsOpen]);

  const handleClearCacheAndReload = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (err) {
      console.warn('[Diagnostics] Cache clear failed:', err);
    }
    window.location.reload();
  }, []);

  const copy = I18N[locale];
  const activeDef = INSTRUMENT_BY_ID[selectedInstrument];
  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );
  const enabledCount = enabledInstruments.length;

  const effectiveTotalSteps = getEffectiveTotalSteps(song);
  const initialMilestoneCheckRef = useRef(false);

  useEffect(() => {
    if (initialMilestoneCheckRef.current) return;
    initialMilestoneCheckRef.current = true;
    const hasNickname = bandNickname.trim().length > 0;
    const hasFullBand = enabledCount >= HK_INSTRUMENTS.length;
    const has16Plus = effectiveTotalSteps >= 16;
    const prev = journeyProgressRef.current;
    const changed =
      (hasNickname && !prev.setCustomNickname) ||
      (hasFullBand && !prev.invitedFullBand) ||
      (has16Plus && !prev.built16PlusSteps);
    if (changed) {
      updateJourneyProgress(
        (cur) => ({
          ...cur,
          setCustomNickname: cur.setCustomNickname || hasNickname,
          invitedFullBand: cur.invitedFullBand || hasFullBand,
          built16PlusSteps: cur.built16PlusSteps || has16Plus,
        }),
        true
      );
    } else {
      checkAndPersistJourneyUnlocks(
        prev,
        tourProgressRef.current.completedMissionIds.length,
        true
      );
    }
  }, [bandNickname, enabledCount, effectiveTotalSteps, updateJourneyProgress, checkAndPersistJourneyUnlocks]);

  useEffect(() => {
    if (!initialMilestoneCheckRef.current) return;
    if (enabledCount >= HK_INSTRUMENTS.length && !journeyProgressRef.current.invitedFullBand) {
      updateJourneyProgress((prev) =>
        prev.invitedFullBand ? null : { ...prev, invitedFullBand: true }
      );
    }
  }, [enabledCount, updateJourneyProgress]);

  useEffect(() => {
    if (!initialMilestoneCheckRef.current) return;
    if (effectiveTotalSteps >= 16 && !journeyProgressRef.current.built16PlusSteps) {
      updateJourneyProgress((prev) =>
        prev.built16PlusSteps ? null : { ...prev, built16PlusSteps: true }
      );
    }
  }, [effectiveTotalSteps, updateJourneyProgress]);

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

  const missionStatuses = activeMission
    ? evaluateMissionSteps(activeMission, missionCtx)
    : [];
  const prevMissionStepsRef = useRef<{
    missionId: string | null;
    doneIds: string[];
  }>({ missionId: null, doneIds: [] });

  useEffect(() => {
    if (!activeMission || nicknameModalOpen) {
      prevMissionStepsRef.current = { missionId: null, doneIds: [] };
      return;
    }
    const doneIds = missionStatuses.filter((s) => s.done).map((s) => s.step.id);
    if (prevMissionStepsRef.current.missionId !== activeMission.id) {
      prevMissionStepsRef.current = { missionId: activeMission.id, doneIds };
      return;
    }
    const newlyDone = doneIds.filter(
      (id) => !prevMissionStepsRef.current.doneIds.includes(id)
    );
    prevMissionStepsRef.current = { missionId: activeMission.id, doneIds };
    if (
      newlyDone.length > 0 &&
      !missionDone &&
      doneIds.length < missionStatuses.length
    ) {
      void bandAudio.playUiChime('step');
    }
  }, [activeMission, nicknameModalOpen, missionDone, missionStatuses]);

  const highlightTarget =
    activeMission && !missionDone
      ? getNextHighlight(activeMission, missionCtx)
      : undefined;
  const pulse = (on: boolean) => (on ? 'anim-coach-pulse ' : '');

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

  const recordingMaxTimerRef = useRef<number | null>(null);
  const finishRecordingRef = useRef<() => Promise<void>>(async () => {});

  const clearRecordingTimer = useCallback(() => {
    if (recordingMaxTimerRef.current !== null) {
      window.clearTimeout(recordingMaxTimerRef.current);
      recordingMaxTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearRecordingTimer();
    };
  }, [clearRecordingTimer]);

  const buildWavFilename = useCallback(
    (mimeType = '') => {
      const clean = (t: string) =>
        t
          .normalize('NFKC')
          .replace(/[^\p{L}\p{N}]+/gu, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40);
      const preset = currentPresetId ? song.titleEn : '';
      const titleText = clean(preset || STAGE_LOCALE_BY_ID[stageTheme].nameEn) || 'Beat';
      const nick = clean(bandNickname);
      const lowerMime = mimeType.toLowerCase();
      const ext = lowerMime.includes('wav')
        ? '.wav'
        : lowerMime.includes('webm')
          ? '.webm'
          : lowerMime.includes('ogg')
            ? '.ogg'
            : lowerMime.includes('mp4') || lowerMime.includes('aac')
              ? '.m4a'
              : '.webm';
      return `${nick || 'HK-Band-Lab'}-${titleText}${ext}`;
    },
    [bandNickname, currentPresetId, song.titleEn, stageTheme]
  );

  const finishRecording = useCallback(async () => {
    clearRecordingTimer();
    const blob = await bandAudio.stopRecording();
    setIsRecording(false);
    if (!blob || blob.size === 0) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildWavFilename(blob.type);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(
      `${bandNickname ? I18N[locale].greatJob.replace('{nickname}', bandNickname) + ' ' : ''}${I18N[locale].audioDownloaded}`
    );
    markStudioProduced();
    updateJourneyProgress((prev) =>
      prev.exportedWav ? null : { ...prev, exportedWav: true }
    );
  }, [clearRecordingTimer, showToast, locale, buildWavFilename, markStudioProduced, bandNickname, updateJourneyProgress]);

  finishRecordingRef.current = finishRecording;

  const handleToggleRecord = async () => {
    if (isRecording) {
      await finishRecording();
      return;
    }
    await bandAudio.unlockAudio();
    const started = await bandAudio.startRecording();
    if (!started) {
      setIsRecording(false);
      showToast(I18N[locale].recordingUnavailable);
      return;
    }
    clearRecordingTimer();
    recordingMaxTimerRef.current = window.setTimeout(() => {
      recordingMaxTimerRef.current = null;
      void finishRecordingRef.current();
    }, 90_000);
    setIsRecording(true);
    if (!isPlaying) await startBandPlayback(countInEnabled);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      if (isRecording) await finishRecording();
      stopBandPlayback();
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
    updateJourneyProgress((prev) =>
      prev.setCustomNickname ? null : { ...prev, setCustomNickname: true }
    );
  };

  const handleStartMission = (missionId: string) => {
    if (isPlaying) {
      if (isRecording) void finishRecording();
      stopBandPlayback();
    }
    dismissUnlockToast();
    setActiveMissionId(missionId);
    setMissionDone(false);
    setPlayLatched(false);
    setProducedThisMission(false);
    setTourOpen(false);
    setSettingsOpen(false);
  };

  const handleCloseCoach = () => {
    stopExample();
    setActiveMissionId(null);
    setMissionDone(false);
    setPlayLatched(false);
  };

  const handleInviteToStage = (id: InstrumentId) => {
    const wasEnabled = song.tracks[id].enabled;
    if (!wasEnabled) setExtraInvites((n) => n + 1);
    const companion = presetCompanionsRef.current?.[id];
    setSong((prev) => {
      const track = prev.tracks[id];
      const hasNotes = Object.values(track.pattern).some((rows) => rows.length > 0);
      let pattern = track.pattern;
      if (!hasNotes && companion) {
        const limit = getEffectiveTotalSteps(prev);
        pattern = {};
        for (const [stepKey, rows] of Object.entries(companion)) {
          if (Number(stepKey) < limit && rows.length > 0) {
            pattern[Number(stepKey)] = [...rows];
          }
        }
      }
      return {
        ...prev,
        tracks: {
          ...prev.tracks,
          [id]: { ...track, enabled: true, muted: false, pattern },
        },
      };
    });
    setSelectedInstrument(id);
    triggerStageTapAnimation(id);
    const def = INSTRUMENT_BY_ID[id];
    void bandAudio.previewNote(id, def.isPercussion ? 0 : 2, song.scale);
  };

  const handleRemoveFromStage = (id: InstrumentId) => {
    const currentlyEnabled = HK_INSTRUMENTS.filter(
      (inst) => song.tracks[inst.id].enabled
    );
    if (currentlyEnabled.length <= 1) {
      triggerStageTapAnimation(id);
      const def = INSTRUMENT_BY_ID[id];
      void bandAudio.previewNote(id, def.isPercussion ? 0 : 2, song.scale);
      showToast(copy.keepOneMusicianToast);
      return;
    }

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

    void bandAudio.playUiChime('step');
  };

  const handleToggleFullBand = () => {
    const isFullBand = enabledCount === HK_INSTRUMENTS.length;
    const nickPrefix = bandNickname ? `${bandNickname} · ` : '';

    if (!isFullBand) {
      const newlyInvitedCount = HK_INSTRUMENTS.filter(
        (inst) => !song.tracks[inst.id].enabled
      ).length;
      if (newlyInvitedCount > 0) {
        setExtraInvites((n) => n + newlyInvitedCount);
      }
      const companions = presetCompanionsRef.current;
      setSong((prev) => {
        const limit = getEffectiveTotalSteps(prev);
        const nextTracks = { ...prev.tracks };
        for (const inst of HK_INSTRUMENTS) {
          const track = prev.tracks[inst.id];
          const hasNotes = Object.values(track.pattern).some(
            (rows) => rows.length > 0
          );
          let pattern = track.pattern;
          const companion = companions?.[inst.id];
          if (!hasNotes && companion) {
            pattern = {};
            for (const [stepKey, rows] of Object.entries(companion)) {
              if (Number(stepKey) < limit && rows.length > 0) {
                pattern[Number(stepKey)] = [...rows];
              }
            }
          }
          nextTracks[inst.id] = {
            ...track,
            enabled: true,
            muted: track.enabled ? track.muted : false,
            pattern,
          };
        }
        return {
          ...prev,
          tracks: nextTracks,
        };
      });
      void bandAudio.playUiChime('complete');
      showToast(`🎉 ${nickPrefix}${copy.fullBandToast}`);
    } else {
      setSong((prev) => {
        const nextTracks = { ...prev.tracks };
        for (const inst of HK_INSTRUMENTS) {
          const track = prev.tracks[inst.id];
          nextTracks[inst.id] = {
            ...track,
            enabled: STARTER_DUO_IDS.includes(inst.id),
          };
        }
        return {
          ...prev,
          tracks: nextTracks,
        };
      });
      if (!STARTER_DUO_IDS.includes(selectedInstrument)) {
        setSelectedInstrument('chinese_drum');
      }
      void bandAudio.playUiChime('step');
      showToast(`🎸 ${nickPrefix}${copy.resetToTwoToast}`);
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
    const limit = getMaxBarsForOneMinute(song.bpm, song.timeSignature);
    if (song.bars >= limit) return;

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
    stopBandPlayback();
    setHitCounts(createInitialHitCounts());
    setCurrentPresetId(null);
    presetCompanionsRef.current = null;
    setExtraInvites(0);
    setNotesToggledSincePreset(0);
    dismissLockedClue();
    if (!effectiveUnlockedLocalesRef.current.includes(stageTheme)) {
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
      setNotesToggledSincePreset((n) => n + 1);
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

  const hotkeyRef = useRef<() => (e: KeyboardEvent) => void>(() => () => {});
  hotkeyRef.current = () => (e: KeyboardEvent) => {
    if (nicknameModalOpen || settingsOpen || tourOpen || jukeboxOpen || shareOpen) return;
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
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#fdfcf8] text-slate-800">
      {/* Unified Sticky Top Dock: Header + LiveCoachBanner */}
      <div className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm shadow-xs">
        {/* Kid-First Slim Header: Title + Nickname Pill + Jukebox + Share + Tour + Settings + Locale */}
        <header className="w-full border-b border-slate-100">
          <div className="mx-auto flex min-h-14 max-w-7xl 2xl:max-w-[1480px] flex-wrap items-center justify-between gap-1 px-2.5 py-1.5 sm:gap-2 sm:px-5 md:h-14 md:flex-nowrap md:py-0 2xl:gap-x-3">
            <div className="order-1 flex min-w-0 items-center gap-1.5 sm:gap-2 2xl:gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-white shadow-xs">
                <Music2 className="h-4 w-4" />
              </div>
              <h1 className="shrink-0 text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
                {copy.appTitle}
              </h1>
              <button
                type="button"
                onClick={() => setNicknameModalOpen(true)}
                title={copy.editNickname}
                aria-label={`${copy.editNickname}: ${bandNickname || copy.whoPlayingPlaceholder}`}
                className="inline-flex min-w-0 max-w-[120px] sm:max-w-[180px] items-center gap-1 rounded-full border border-amber-200 bg-amber-50/85 px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs font-extrabold text-amber-950 transition-colors hover:bg-amber-100 cursor-pointer"
              >
                <span aria-hidden="true" className="shrink-0">🎸</span>
                <span className="truncate">{bandNickname || copy.whoPlayingPlaceholder}</span>
                <Pencil className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'))
              }
              aria-label="Toggle language"
              className="order-2 md:order-3 inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold transition-colors hover:bg-slate-100 cursor-pointer"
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

            <div className="order-3 md:order-2 flex w-full md:w-auto items-center justify-end gap-1 sm:gap-2 2xl:gap-2.5 md:ml-auto">
              <button
                type="button"
                onClick={() => setJukeboxOpen(true)}
                className={`${pulse(highlightTarget === 'jukebox')}inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:opacity-90 cursor-pointer`}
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
                className={`${pulse(highlightTarget === 'share')}inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 cursor-pointer`}
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{copy.shareBeat}</span>
              </button>

              <button
                type="button"
                onClick={() => setTourOpen(true)}
                aria-label={`${copy.tourButton} (${tourProgress.completedMissionIds.length}/${TOTAL_MISSIONS})`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.tourButton}</span>
                <span>({tourProgress.completedMissionIds.length}/{TOTAL_MISSIONS})</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-label={copy.settings}
                className={`${pulse(highlightTarget === 'settings')}inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer`}
              >
                <Settings className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">{copy.settings}</span>
                <span className="hidden text-[11px] font-semibold text-slate-400 xl:inline">
                  · {song.bpm} {copy.bpmUnit}
                </span>
              </button>
            </div>
          </div>
        </header>

        {activeMission && (
          <LiveCoachBanner
            locale={locale}
            mission={activeMission}
            statuses={missionStatuses}
            completed={missionDone}
            hasNextMission={
              !!getNextMission(activeMission.id, tourProgress.completedMissionIds)
            }
            onHearExample={() =>
              playExampleNotes(activeMission.exampleNotes, activeMission.exampleScale)
            }
            onNextMission={() => {
              const next = getNextMission(
                activeMission.id,
                tourProgress.completedMissionIds
              );
              if (next) handleStartMission(next.id);
            }}
            onClose={handleCloseCoach}
          />
        )}
      </div>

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
        unlockedLocales={effectiveUnlockedLocales}
        onClose={() => setJukeboxOpen(false)}
        onSelect={(p) => void handleSelectPreset(p)}
      />
      <ShareModal
        open={shareOpen}
        locale={locale}
        song={song}
        nickname={bandNickname}
        isOffline={!isOnline}
        onClose={() => setShareOpen(false)}
        onCopied={() => {
          showToast(I18N[locale].shareLinkCopied);
          markStudioProduced();
        }}
      />
      <TourModal
        open={tourOpen}
        locale={locale}
        nickname={bandNickname}
        completedIds={tourProgress.completedMissionIds}
        activeMissionId={activeMissionId}
        unlockedLocales={effectiveUnlockedLocales}
        currentStageTheme={stageTheme}
        onClose={() => setTourOpen(false)}
        onStartMission={handleStartMission}
        onVisitStage={(id) => {
          handleTourUnlockedStage(id);
          setTourOpen(false);
        }}
      />
      {(celebration || toast) && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[70] flex w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 flex-col items-center gap-2">
          {celebration && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto anim-unlock-toast flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-4 py-3 text-white shadow-2xl"
            >
              <span className="min-w-0 text-sm font-extrabold leading-snug">
                {celebration.text}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                {celebration.stageId && (
                  <button
                    type="button"
                    onClick={() => handleTourUnlockedStage(celebration.stageId!)}
                    className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm transition-transform hover:brightness-105 active:scale-95 cursor-pointer"
                  >
                    {copy.tourNow}
                  </button>
                )}
                {celebration.nextMissionId && (
                  <button
                    type="button"
                    onClick={() => handleStartMission(celebration.nextMissionId!)}
                    className="rounded-full bg-gradient-to-r from-rose-400 to-amber-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm transition-transform hover:brightness-105 active:scale-95 cursor-pointer"
                  >
                    {copy.nextMission}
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
        unlockedLocales={effectiveUnlockedLocales}
        lockedClueStage={lockedClueStage}
        nickname={bandNickname}
        highlightTarget={highlightTarget}
        selectedInstrument={selectedInstrument}
        activeInstruments={activeInstruments}
        tappedInstrument={tappedInstrument}
        hitCounts={hitCounts}
        isPlaying={isPlaying}
        currentStep={currentStep}
        countInBeat={countInBeat}
        onSelectCharacter={handleSelectCharacter}
        onRemoveCharacter={handleRemoveFromStage}
        onTogglePlay={() => void handleTogglePlay()}
        onSelectStage={handleSelectStage}
        onDismissLockedClue={dismissLockedClue}
        onOpenTour={() => setTourOpen(true)}
      />

      {/* Unified Tap-to-Invite Band Dock + Circular-Dot Music Sheet */}
      <section className="shrink-0 border-t border-slate-100 bg-[#fafaf8] px-2 pb-3 pt-2 sm:px-6 sm:pb-5 sm:pt-2.5">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1480px] space-y-2 sm:space-y-2.5 2xl:space-y-3">
          {/* 10-Character Horizontal Tap-to-Invite Dock + Full Band Smart Toggle */}
          <div className="flex items-center gap-1 sm:gap-1.5 xl:gap-2 2xl:gap-2.5 overflow-x-auto pb-1.5 pt-0.5 sheet-scrollbar lg:justify-center">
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
                    className={`${pulse(highlightTarget === inst.id)}peer flex w-[58px] sm:w-[74px] xl:w-20 2xl:w-[86px] flex-col items-center gap-0.5 sm:gap-1 rounded-2xl border-2 px-1 py-1.5 sm:px-1.5 sm:py-2 transition-all cursor-pointer active:scale-95 ${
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
                      className="h-9 w-9 sm:h-12 sm:w-12 shrink-0"
                    />
                    <span
                      className={`w-full truncate text-center text-[10px] sm:text-[11px] font-extrabold leading-tight ${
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

            <div
              aria-hidden="true"
              className="mx-0.5 h-10 sm:h-12 w-px shrink-0 bg-slate-200/90"
            />

            <div className="shrink-0 pt-1.5">
              {(() => {
                const isFullBand = enabledCount === HK_INSTRUMENTS.length;
                const label = isFullBand ? copy.resetToTwo : copy.fullBand;
                const tooltip = isFullBand
                  ? copy.resetToTwoTooltip
                  : copy.fullBandTooltip;
                return (
                  <button
                    type="button"
                    onClick={handleToggleFullBand}
                    aria-pressed={isFullBand}
                    aria-label={tooltip}
                    title={tooltip}
                    className={`flex h-[68px] w-[64px] sm:h-[82px] sm:w-[82px] xl:w-[88px] 2xl:w-[94px] flex-col items-center justify-center gap-1 sm:gap-1.5 rounded-2xl border-2 px-1 py-1.5 sm:px-1.5 sm:py-2 transition-all cursor-pointer active:scale-95 ${
                      isFullBand
                        ? 'border-amber-300 bg-amber-50 text-amber-900 shadow-xs hover:border-amber-400 hover:bg-amber-100'
                        : 'border-rose-300 bg-gradient-to-b from-rose-500 to-amber-400 text-white shadow-sm hover:brightness-105'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl ${
                        isFullBand ? 'bg-amber-200/70 text-amber-900' : 'bg-white/25 text-white'
                      }`}
                    >
                      {isFullBand ? (
                        <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.25]" aria-hidden="true" />
                      ) : (
                        <Users className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.25]" aria-hidden="true" />
                      )}
                    </span>
                    <span className="w-full truncate text-center text-[10px] sm:text-[11px] font-extrabold leading-tight">
                      {label}
                    </span>
                  </button>
                );
              })()}
            </div>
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
            highlightTarget={highlightTarget}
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
            <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-3 sm:px-5 sm:py-4">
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

            <div className="flex-1 space-y-4 overflow-y-auto p-3.5 sm:space-y-5 sm:p-5">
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

              {/* Offline & Install */}
              <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-slate-700">
                    {copy.offlineInstallTitle}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                      isOnline
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {isOnline ? (
                      <Wifi className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <WifiOff className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {isOnline ? copy.offlineReadyBadge : copy.offlineActiveBadge}
                    </span>
                  </span>
                </div>
                {installPrompt && (
                  <button
                    type="button"
                    onClick={() => void handleInstallApp()}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-sky-600 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.installApp}</span>
                  </button>
                )}
                <p className="mt-2 text-[11px] font-semibold text-slate-500">
                  {copy.iosInstallHint}
                </p>
              </div>

              {/* Stage Backdrop Switcher */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-700">
                  <span>{copy.stageBackdrop}</span>
                  <span className="text-[11px] font-bold text-amber-800">
                    {effectiveUnlockedLocales.length}/{HK_STAGE_LOCALES.length}{' '}
                    {copy.unlockedLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {HK_STAGE_LOCALES.map((loc) => {
                    const isUnlocked = effectiveUnlockedLocales.includes(loc.id);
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
                !effectiveUnlockedLocales.includes(lockedClueStage) ? (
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
                            const clueLevel = getLevelForStage(lockedClueStage);
                            return clueLevel ? (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                                {clueLevel.emoji}{' '}
                                {locale === 'zh' ? clueLevel.nameZh : clueLevel.nameEn}{' '}
                                {getLevelProgress(
                                  clueLevel.id,
                                  tourProgress.completedMissionIds
                                )}
                                /7
                              </span>
                            ) : null;
                          })()}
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
                  !effectiveUnlockedLocales.includes(stageTheme) && (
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
                <div className="flex flex-wrap items-center justify-between gap-2">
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

              {/* Parent / Teacher Mode (Non-Destructive Hold 3s to Unlock All) */}
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950">
                    <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>{copy.parentModeTitle}</span>
                  </div>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200/70">
                    {unlockedLocales.length}/{HK_STAGE_LOCALES.length}{' '}
                    {copy.unlockedLabel}
                  </span>
                </div>
                <p className="text-[11px] font-semibold leading-snug text-indigo-900/75">
                  {copy.parentModeDesc}
                </p>

                {!parentUnlockAll ? (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      if (e.button !== 0 && e.pointerType === 'mouse') return;
                      startParentHold();
                    }}
                    onPointerUp={cancelParentHold}
                    onPointerLeave={cancelParentHold}
                    onPointerCancel={cancelParentHold}
                    onKeyDown={(e) => {
                      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                        e.preventDefault();
                        e.stopPropagation();
                        startParentHold();
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                        cancelParentHold();
                      }
                    }}
                    onBlur={cancelParentHold}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={copy.parentHoldToUnlock}
                    className="relative flex w-full select-none touch-none items-center justify-center gap-2 overflow-hidden rounded-xl border border-indigo-300 bg-white px-4 py-3 text-xs font-extrabold text-indigo-900 shadow-xs transition-colors hover:bg-indigo-50 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-indigo-500/25 via-amber-400/35 to-emerald-400/40 transition-[width] duration-75"
                      style={{ width: `${Math.round(holdProgress * 100)}%` }}
                    />
                    <Unlock className="relative z-10 h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                    <span className="relative z-10">
                      {holdProgress > 0
                        ? copy.parentHoldingCountdown.replace(
                            '{sec}',
                            Math.max(0.1, (1 - holdProgress) * 3).toFixed(1)
                          )
                        : copy.parentHoldToUnlock}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-900"
                    >
                      <Unlock className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>{copy.parentModeActivePill}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReturnToEarnedProgress}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100/70 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.parentReturnToEarned}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Compact Audio Diagnostics Card (for mobile/tablet debugging) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-slate-700">
                    Audio Diagnostics
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      diag-8
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isOnline
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isOnline ? 'online' : 'offline'}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-[10px] leading-relaxed text-slate-700 break-all space-y-0.5">
                  <div>
                    state: <strong>{audioDiag?.rawState ?? '—'}</strong> · init:{' '}
                    <strong>{audioDiag ? String(audioDiag.initialized) : '—'}</strong> · sr:{' '}
                    <strong>{audioDiag?.sampleRate ?? '—'}</strong> · t:{' '}
                    <strong>{audioDiag?.currentTime ?? '—'}</strong>
                  </div>
                  <div>
                    bound: <strong>{audioDiag ? String(audioDiag.gestureBound) : '—'}</strong> · by:{' '}
                    <strong>{audioDiag?.contextCreatedBy ?? '—'}</strong> · destMute:{' '}
                    <strong>{audioDiag ? String(audioDiag.destMuted) : '—'}</strong> · destVol:{' '}
                    <strong>{audioDiag?.destVolDb ?? '—'}</strong> · sameCtx:{' '}
                    <strong>{audioDiag ? String(audioDiag.destMatchesCtx) : '—'}</strong>
                  </div>
                  <div>
                    master: <strong>{song.masterVolume}%</strong> · muted:{' '}
                    <strong>{audioDiag ? String(audioDiag.masterMuted) : '—'}</strong> · db:{' '}
                    <strong>{audioDiag?.masterVolumeDb ?? '—'}</strong>
                  </div>
                  <div>
                    synths: melodic=<strong>{audioDiag?.melodicSynthCount ?? 0}</strong> · perc=
                    <strong>{audioDiag?.hasPercussion ? 'yes' : 'no'}</strong>
                  </div>
                  <div>
                    selected: <strong>{selectedInstrument}</strong> · en=
                    <strong>{String(song.tracks[selectedInstrument].enabled)}</strong> · mute=
                    <strong>{String(song.tracks[selectedInstrument].muted)}</strong> · vol=
                    <strong>{song.tracks[selectedInstrument].volume}</strong>
                  </div>
                  {audioDiag?.lastError && (
                    <div className="text-red-600 font-bold">
                      lastError: {audioDiag.lastError}
                    </div>
                  )}
                  {audioTestResult && (
                    <div className="text-sky-700 font-bold">
                      lastTest: {audioTestResult}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testRawWebAudioBeep();
                      setAudioTestResult(`raw: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Raw Beep
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testToneRawContextBeep();
                      setAudioTestResult(`toneRaw: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    ToneRaw
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testIsolatedRawBeep();
                      setAudioTestResult(`isoRaw: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Iso Raw
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testRawWithoutMaster();
                      setAudioTestResult(`noMaster: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    No Master
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testRawWithoutLimiter();
                      setAudioTestResult(`noLim: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    No Lim
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await bandAudio.testToneDirectBeep();
                      setAudioTestResult(`tone: ${res}`);
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Tone Beep
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await bandAudio.previewNote('chinese_drum', 0, song.scale);
                        setAudioTestResult('drum: OK');
                      } catch (err) {
                        const msg = err instanceof Error ? err.message : String(err);
                        setAudioTestResult(`drum: ERR: ${msg}`);
                      }
                      setAudioDiag(bandAudio.getDiagnostics());
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-2 py-2 text-[10px] font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Engine Drum
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleClearCacheAndReload()}
                  className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Clear Cache &amp; Reload
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
