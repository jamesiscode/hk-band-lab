import { Sparkles, VolumeX } from 'lucide-react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import type {
  BandSong,
  InstrumentId,
  Locale,
} from '../types/band';
import { TIME_SIGNATURES } from '../utils/musicMath';
import { BandCharacterSvg } from './BandCharacterSvg';

interface BandStageProps {
  locale: Locale;
  song: BandSong;
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  isPlaying: boolean;
  currentStep: number;
  onSelectCharacter: (instrumentId: InstrumentId) => void;
}

export function BandStage({
  locale,
  song,
  selectedInstrument,
  activeInstruments,
  tappedInstrument,
  isPlaying,
  currentStep,
  onSelectCharacter,
}: BandStageProps) {
  const copy = I18N[locale];
  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );

  const anySolo = enabledInstruments.some(
    (inst) => song.tracks[inst.id].solo
  );

  const tsConfig = TIME_SIGNATURES[song.timeSignature];
  const currentBar = Math.floor(currentStep / tsConfig.stepsPerBar) + 1;
  const stepInBar = currentStep % tsConfig.stepsPerBar;
  const currentBeat = Math.floor(stepInBar / tsConfig.beatGroupSize) + 1;

  return (
    <section
      aria-label={copy.stageSubtitle}
      className="relative overflow-hidden rounded-3xl border-2 border-amber-200/80 bg-gradient-to-b from-sky-200 via-amber-100 to-rose-100 shadow-lg"
    >
      {/* Victoria Harbour SVG Backdrop */}
      <svg
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hk-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="55%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#fda4af" />
          </linearGradient>
          <linearGradient id="hk-harbour" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <rect width="1200" height="240" fill="url(#hk-sky)" />
        {/* Warm sun */}
        <circle cx="940" cy="82" r="46" fill="#fef08a" opacity="0.7" />
        {/* Soft clouds */}
        <ellipse cx="180" cy="48" rx="54" ry="16" fill="#ffffff" opacity="0.55" />
        <ellipse cx="215" cy="44" rx="34" ry="14" fill="#ffffff" opacity="0.65" />
        <ellipse cx="760" cy="38" rx="60" ry="15" fill="#ffffff" opacity="0.45" />

        {/* Victoria Peak Silhouette */}
        <path
          d="M0 165 Q140 95 290 142 Q430 88 610 152 Q840 100 1050 148 L1200 132 L1200 180 L0 180 Z"
          fill="#6366f1"
          opacity="0.22"
        />

        {/* HK Skyline Silhouettes (Observation Wheel, IFC, Bank of China) */}
        <g fill="#334155" opacity="0.28">
          {/* Harbour Wheel */}
          <circle cx="170" cy="126" r="28" fill="none" stroke="#334155" strokeWidth="4" />
          <line x1="158" y1="152" x2="170" y2="126" stroke="#334155" strokeWidth="4" />
          <line x1="182" y1="152" x2="170" y2="126" stroke="#334155" strokeWidth="4" />

          {/* IFC Tower */}
          <rect x="270" y="54" width="38" height="106" rx="3" />
          <rect x="286" y="38" width="6" height="18" />

          {/* Mid-rise skyline */}
          <rect x="330" y="92" width="30" height="68" />
          <rect x="372" y="78" width="34" height="82" />
          <rect x="424" y="102" width="28" height="58" />

          {/* Bank of China geometric tower */}
          <polygon points="520,160 520,56 544,32 568,56 568,160" />
          <line x1="520" y1="90" x2="568" y2="132" stroke="#fef3c7" strokeWidth="2" />
          <line x1="568" y1="90" x2="520" y2="132" stroke="#fef3c7" strokeWidth="2" />

          {/* Eastern Towers */}
          <rect x="650" y="88" width="36" height="72" />
          <rect x="702" y="68" width="34" height="92" rx="4" />
          <rect x="850" y="96" width="42" height="64" />
          <rect x="910" y="74" width="32" height="86" />
          <rect x="960" y="105" width="44" height="55" />
          <rect x="1030" y="86" width="36" height="74" />
        </g>

        {/* Victoria Harbour Water & Shimmer */}
        <rect x="0" y="156" width="1200" height="44" fill="url(#hk-harbour)" />
        <g stroke="#fde68a" strokeWidth="2" opacity="0.45" strokeLinecap="round">
          <line x1="910" y1="168" x2="975" y2="168" />
          <line x1="895" y1="178" x2="960" y2="178" />
          <line x1="250" y1="174" x2="320" y2="174" />
          <line x1="530" y1="171" x2="600" y2="171" />
        </g>

        {/* Warm Wooden Classroom Stage Floor */}
        <rect x="0" y="192" width="1200" height="48" fill="#d97706" />
        <rect x="0" y="192" width="1200" height="6" fill="#fef3c7" opacity="0.55" />
      </svg>

      {/* Festive Classroom Bunting & Swaying HK Lanterns */}
      <div className="pointer-events-none relative z-10 flex items-start justify-between px-4 pt-2">
        <div className="flex items-start gap-2">
          <div className="animate-lantern-sway origin-top flex flex-col items-center">
            <div className="h-3 w-0.5 bg-amber-800" />
            <div className="flex h-8 w-7 items-center justify-center rounded-full border-2 border-amber-300 bg-red-600 shadow-sm">
              <div className="h-5 w-3 rounded-full border border-amber-300/70" />
            </div>
            <div className="h-2.5 w-1 bg-amber-400" />
          </div>
          <div
            className="animate-lantern-sway origin-top hidden sm:flex flex-col items-center"
            style={{ animationDelay: '0.6s' }}
          >
            <div className="h-2 w-0.5 bg-amber-800" />
            <div className="flex h-7 w-6 items-center justify-center rounded-full border-2 border-amber-300 bg-rose-600 shadow-sm">
              <div className="h-4 w-2.5 rounded-full border border-amber-300/70" />
            </div>
            <div className="h-2 w-1 bg-amber-400" />
          </div>
        </div>

        {/* Center Stage Banner & Live Position Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-extrabold text-slate-800 shadow-sm backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {copy.stageSubtitle}
          </span>
          {isPlaying && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white shadow-sm">
              <span className="h-2 w-2 rounded-full bg-amber-300 animate-ping" />
              {copy.barLabel} {currentBar}/{song.bars} · {copy.beatLabel}{' '}
              {currentBeat}
            </span>
          )}
        </div>

        <div className="flex items-start gap-2">
          <div
            className="animate-lantern-sway origin-top hidden sm:flex flex-col items-center"
            style={{ animationDelay: '0.35s' }}
          >
            <div className="h-2 w-0.5 bg-amber-800" />
            <div className="flex h-7 w-6 items-center justify-center rounded-full border-2 border-amber-300 bg-rose-600 shadow-sm">
              <div className="h-4 w-2.5 rounded-full border border-amber-300/70" />
            </div>
            <div className="h-2 w-1 bg-amber-400" />
          </div>
          <div
            className="animate-lantern-sway origin-top flex flex-col items-center"
            style={{ animationDelay: '0.9s' }}
          >
            <div className="h-3 w-0.5 bg-amber-800" />
            <div className="flex h-8 w-7 items-center justify-center rounded-full border-2 border-amber-300 bg-red-600 shadow-sm">
              <div className="h-5 w-3 rounded-full border border-amber-300/70" />
            </div>
            <div className="h-2.5 w-1 bg-amber-400" />
          </div>
        </div>
      </div>

      {/* Stage Performers */}
      <div className="relative z-10 px-4 pb-4 pt-3">
        {enabledInstruments.length === 0 ? (
          <div className="mx-auto my-6 max-w-md rounded-2xl bg-white/90 px-5 py-4 text-center text-sm font-bold text-slate-700 shadow-sm">
            {copy.emptyStageHint}
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-5">
            {enabledInstruments.map((inst) => {
              const track = song.tracks[inst.id];
              const isSelected = selectedInstrument === inst.id;
              const isFiring =
                activeInstruments.includes(inst.id) ||
                tappedInstrument === inst.id;
              const effectivelyMuted =
                track.muted ||
                track.volume <= 0 ||
                (anySolo && !track.solo);

              return (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => onSelectCharacter(inst.id)}
                  className={`group relative flex flex-col items-center rounded-2xl px-3 py-2 transition-all cursor-pointer ${
                    isSelected
                      ? `bg-white/92 shadow-lg ring-4 ${inst.ringClass} -translate-y-1`
                      : 'bg-white/75 hover:bg-white/92 shadow-sm hover:-translate-y-0.5'
                  } ${effectivelyMuted ? 'opacity-60' : 'opacity-100'}`}
                >
                  {/* Status badges */}
                  <div className="absolute -top-2 right-1 flex gap-1">
                    {track.solo && (
                      <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-amber-950 shadow-xs">
                        S
                      </span>
                    )}
                    {track.muted && (
                      <span className="inline-flex items-center rounded-full bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <VolumeX className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>

                  <BandCharacterSvg
                    instrumentId={inst.id}
                    active={isFiring && !effectivelyMuted}
                    size={76}
                  />

                  <div className="mt-1 text-center leading-tight">
                    <div className="text-xs font-extrabold text-slate-900">
                      {locale === 'zh' ? inst.characterZh : inst.characterEn}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600">
                      {locale === 'zh' ? inst.nameZh : inst.nameEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <p className="mt-2.5 text-center text-xs font-bold text-amber-950/90 drop-shadow-xs">
          {copy.stageTapHint}
        </p>
      </div>
    </section>
  );
}
