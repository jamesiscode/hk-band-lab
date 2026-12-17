import { Plus } from 'lucide-react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import type { BandSong, InstrumentDef, InstrumentId, Locale } from '../types/band';
import { BandCharacterSvg } from './BandCharacterSvg';

export type StageThemeId = 'harbour' | 'nightmarket' | 'tram' | 'fireworks';

export const STAGE_THEMES: ReadonlyArray<{
  id: StageThemeId;
  src: string;
  en: string;
  zh: string;
}> = [
  { id: 'harbour', src: '/assets/bg-harbour.webp', en: 'Harbour', zh: '維港' },
  { id: 'nightmarket', src: '/assets/bg-nightmarket.webp', en: 'Night Market', zh: '夜市' },
  { id: 'tram', src: '/assets/bg-tram.webp', en: 'Peak Tram', zh: '山頂電車' },
  { id: 'fireworks', src: '/assets/bg-fireworks.webp', en: 'Fireworks', zh: '煙花' },
];

export interface FullBandStageProps {
  locale: Locale;
  song: BandSong;
  stageTheme: StageThemeId;
  onStageThemeChange: (id: StageThemeId) => void;
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  hitCounts: Record<InstrumentId, number>;
  onSelectCharacter: (instrumentId: InstrumentId) => void;
  onOpenBandDrawer: () => void;
}

export type BandStageProps = FullBandStageProps;

function FullBandStage({
  locale,
  song,
  stageTheme,
  onStageThemeChange,
  selectedInstrument,
  activeInstruments,
  tappedInstrument,
  hitCounts,
  onSelectCharacter,
  onOpenBandDrawer,
}: FullBandStageProps) {
  const copy = I18N[locale];
  const enabledInstruments = HK_INSTRUMENTS.filter(
    (inst) => song.tracks[inst.id].enabled
  );

  const anySolo = enabledInstruments.some(
    (inst) => song.tracks[inst.id].solo
  );

  const count = enabledInstruments.length;
  const characterSizeClass =
    count <= 4
      ? 'h-32 w-32 sm:h-40 sm:w-40 lg:h-44 lg:w-44'
      : 'h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40';

  const useStaggeredRows = count >= 5;
  const backCount = useStaggeredRows ? Math.floor(count / 2) : 0;
  const backRow = useStaggeredRows ? enabledInstruments.slice(0, backCount) : [];
  const frontRow = useStaggeredRows
    ? enabledInstruments.slice(backCount)
    : enabledInstruments;

  const renderCharacter = (inst: InstrumentDef) => {
    const track = song.tracks[inst.id];
    const isSelected = selectedInstrument === inst.id;
    const isFiring =
      activeInstruments.includes(inst.id) || tappedInstrument === inst.id;
    const effectivelyMuted =
      track.muted || track.volume <= 0 || (anySolo && !track.solo);

    return (
      <button
        key={inst.id}
        type="button"
        onClick={() => onSelectCharacter(inst.id)}
        className="group relative flex flex-col items-center cursor-pointer transition-transform duration-150 hover:-translate-y-1 active:scale-95 focus:outline-none"
      >
        {/* Soft grounded floor shadow beneath every character's feet */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-7 h-3 w-20 sm:w-24 rounded-full bg-amber-950/15 blur-[2px]"
        />

        {/* Soft floor spotlight beneath selected character */}
        {isSelected && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6.5 h-4 w-24 sm:w-28 rounded-full opacity-25 blur-[2px]"
            style={{ backgroundColor: inst.color }}
          />
        )}

        <BandCharacterSvg
          instrumentId={inst.id}
          active={isFiring && !effectivelyMuted}
          hitCount={effectivelyMuted ? 0 : (hitCounts[inst.id] ?? 0)}
          className={`${characterSizeClass} relative z-10 transition-opacity duration-150 ${
            effectivelyMuted ? 'opacity-40' : 'opacity-100'
          }`}
        />

        <span
          className={`relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold transition-all ${
            isSelected
              ? 'bg-white text-slate-800 shadow-xs ring-2'
              : 'bg-white/75 text-slate-600 group-hover:bg-white/95'
          }`}
          style={
            isSelected ? { boxShadow: `0 0 0 2px ${inst.color}` } : undefined
          }
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: inst.color }}
          />
          {copy.shortNames[inst.id]}
        </span>
      </button>
    );
  };

  return (
    <section
      aria-label={copy.stageSubtitle}
      className="relative flex flex-1 min-h-[300px] flex-col justify-end overflow-hidden bg-[#f7ebd8]"
    >
      {/* Layer 1: Zero-flicker preloaded local .webp backdrops with Storybook Stage Wash */}
      {STAGE_THEMES.map((t) => (
        <img
          key={t.id}
          src={t.src}
          alt=""
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.03] object-cover object-center blur-[2px] saturate-75 contrast-95 transition-opacity duration-500 ${
            t.id === stageTheme ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Layer 2: Warm translucent pastel scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#fffdf7]/55"
      />

      {/* Layer 3: Smooth bottom vertical gradient fading into cream stage terrace floor (#f7ebd8) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 sm:h-56 bg-[linear-gradient(to_top,#f7ebd8_0%,#f7ebd8_28%,rgba(247,235,216,0.78)_58%,rgba(247,235,216,0)_100%)]"
      />

      {/* Stage Locale Switcher in Top-Right Corner */}
      <div className="absolute right-3 top-3 z-20 sm:right-5 sm:top-4">
        <div
          role="group"
          aria-label={copy.stageBackdrop}
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/80 bg-white/75 p-1 shadow-xs backdrop-blur-sm"
        >
          {STAGE_THEMES.map((t) => {
            const active = t.id === stageTheme;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onStageThemeChange(t.id)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer sm:px-3 ${
                  active
                    ? 'bg-amber-400 text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:bg-white/90 hover:text-slate-900'
                }`}
              >
                {locale === 'zh' ? t.zh : t.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Airy Centered Band Performers */}
      <div className="relative z-10 flex w-full flex-col items-center justify-end px-4 pb-5 pt-14 sm:px-8 sm:pb-7 sm:pt-16">
        {enabledInstruments.length === 0 ? (
          <div className="my-8 flex flex-col items-center gap-3 rounded-3xl bg-white/85 px-6 py-5 text-center shadow-xs backdrop-blur-xs">
            <p className="text-sm font-bold text-slate-600">
              {copy.emptyStageHint}
            </p>
            <button
              type="button"
              onClick={onOpenBandDrawer}
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-sky-600 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {copy.band}
            </button>
          </div>
        ) : useStaggeredRows ? (
          <div className="flex w-full flex-col items-center justify-end gap-1 sm:gap-2">
            {/* Back row elevated slightly above front row with generous stagger gap */}
            <div className="relative z-10 flex flex-wrap items-end justify-center gap-x-5 gap-y-2 sm:gap-x-10 lg:gap-x-14">
              {backRow.map(renderCharacter)}
            </div>
            {/* Front row */}
            <div className="relative z-20 flex flex-wrap items-end justify-center gap-x-3 gap-y-2 sm:gap-x-7 lg:gap-x-10">
              {frontRow.map(renderCharacter)}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-8 md:gap-12">
            {frontRow.map(renderCharacter)}
          </div>
        )}
      </div>
    </section>
  );
}

export function BandStage(props: BandStageProps) {
  return <FullBandStage {...props} />;
}
