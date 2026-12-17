import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import type { BandSong, InstrumentDef, InstrumentId, Locale } from '../types/band';
import { TIME_SIGNATURES } from '../utils/musicMath';
import { BandCharacterSvg, type LookDirection } from './BandCharacterSvg';

export type StageThemeId = 'harbour' | 'nightmarket' | 'tram' | 'fireworks';

export const STAGE_THEMES: ReadonlyArray<{
  id: StageThemeId;
  src: string;
  emoji: string;
  en: string;
  zh: string;
}> = [
  { id: 'harbour', src: '/assets/bg-harbour.webp', emoji: '🌊', en: 'Harbour', zh: '維港' },
  { id: 'nightmarket', src: '/assets/bg-nightmarket.webp', emoji: '🏮', en: 'Night Market', zh: '夜市' },
  { id: 'tram', src: '/assets/bg-tram.webp', emoji: '🚋', en: 'Peak Tram', zh: '山頂電車' },
  { id: 'fireworks', src: '/assets/bg-fireworks.webp', emoji: '🎆', en: 'Fireworks', zh: '煙花' },
];

export interface FullBandStageProps {
  locale: Locale;
  song: BandSong;
  stageTheme: StageThemeId;
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  hitCounts: Record<InstrumentId, number>;
  isPlaying: boolean;
  currentStep: number;
  countInBeat: number | null;
  onSelectCharacter: (instrumentId: InstrumentId) => void;
}

export type BandStageProps = FullBandStageProps;

function FullBandStage({
  locale,
  song,
  stageTheme,
  selectedInstrument,
  activeInstruments,
  tappedInstrument,
  hitCounts,
  isPlaying,
  currentStep,
  countInBeat,
  onSelectCharacter,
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
      ? 'h-44 w-44 sm:h-56 sm:w-56 lg:h-64 lg:w-64'
      : 'h-36 w-36 sm:h-44 sm:w-44 lg:h-48 lg:w-48';

  const useStaggeredRows = count >= 5;
  const backCount = useStaggeredRows ? Math.floor(count / 2) : 0;
  const backRow = useStaggeredRows ? enabledInstruments.slice(0, backCount) : [];
  const frontRow = useStaggeredRows
    ? enabledInstruments.slice(backCount)
    : enabledInstruments;

  const xPosById: Partial<Record<InstrumentId, number>> = {};
  const assignRowPositions = (row: InstrumentDef[]) => {
    row.forEach((inst, idx) => {
      xPosById[inst.id] = row.length === 1 ? 0.5 : idx / (row.length - 1);
    });
  };
  if (useStaggeredRows) {
    assignRowPositions(backRow);
    assignRowPositions(frontRow);
  } else {
    assignRowPositions(frontRow);
  }

  const { beatGroupSize } = TIME_SIGNATURES[song.timeSignature];
  const beatIdx = Math.floor(currentStep / beatGroupSize);
  const grooveDurationSec = (120 / Math.max(40, song.bpm)).toFixed(3);

  const renderCharacter = (inst: InstrumentDef, stageIdx: number) => {
    const track = song.tracks[inst.id];
    const isSelected = selectedInstrument === inst.id;
    const isTapped = tappedInstrument === inst.id;
    const isFiring = activeInstruments.includes(inst.id) || isTapped;
    const effectivelyMuted =
      track.muted || track.volume <= 0 || (anySolo && !track.solo);

    const myX = xPosById[inst.id] ?? 0.5;
    let lookDirection: LookDirection = 'center';

    if (!isPlaying) {
      if (tappedInstrument && tappedInstrument !== inst.id) {
        const tapX = xPosById[tappedInstrument] ?? 0.5;
        if (tapX < myX - 0.05) lookDirection = 'left';
        else if (tapX > myX + 0.05) lookDirection = 'right';
      }
    } else if (!isFiring && !effectivelyMuted) {
      const otherFiring = activeInstruments.filter(
        (id) => id !== inst.id && xPosById[id] !== undefined
      );
      if (otherFiring.length > 0) {
        const avgX =
          otherFiring.reduce((sum, id) => sum + (xPosById[id] ?? 0.5), 0) /
          otherFiring.length;
        if (avgX < myX - 0.05) lookDirection = 'left';
        else if (avgX > myX + 0.05) lookDirection = 'right';
        else lookDirection = (beatIdx + stageIdx) % 2 === 0 ? 'left' : 'right';
      } else {
        const cycle = (beatIdx + stageIdx) % 4;
        if (cycle === 1) {
          lookDirection = myX > 0.05 ? 'left' : 'right';
        } else if (cycle === 3) {
          lookDirection = myX < 0.95 ? 'right' : 'left';
        }
      }
    }

    const shouldGroove =
      isPlaying && !isFiring && !isTapped && !effectivelyMuted;
    const grooveDelaySec = (
      -((stageIdx % 4) * (15 / Math.max(40, song.bpm)))
    ).toFixed(3);

    return (
      <button
        key={inst.id}
        type="button"
        onClick={() => onSelectCharacter(inst.id)}
        className={`group relative flex flex-col items-center cursor-pointer transition-transform duration-150 hover:z-30 hover:-translate-y-1 active:scale-95 focus:outline-none ${
          isSelected ? 'z-30' : 'z-10'
        }`}
      >
        {/* Soft grounded floor shadow beneath every character's feet */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-7 h-3.5 w-24 sm:w-32 rounded-full bg-amber-950/20 blur-[3px]"
        />

        {/* Glowing floor spotlight ring beneath selected character */}
        {isSelected && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 h-7 w-32 sm:w-40 rounded-full border-2 transition-all duration-200"
            style={{
              borderColor: `${inst.color}cc`,
              background: `radial-gradient(ellipse at center, ${inst.color}42 0%, ${inst.color}1a 62%, transparent 100%)`,
              boxShadow: `0 0 22px ${inst.color}66, inset 0 0 10px ${inst.color}33`,
            }}
          />
        )}

        <div
          className={`relative z-10 ${
            isTapped
              ? 'anim-stage-tap-bounce'
              : shouldGroove
                ? 'anim-idle-groove'
                : ''
          }`}
          style={
            shouldGroove
              ? {
                  animationDuration: `${grooveDurationSec}s`,
                  animationDelay: `${grooveDelaySec}s`,
                }
              : undefined
          }
        >
          <BandCharacterSvg
            instrumentId={inst.id}
            active={isFiring && !effectivelyMuted}
            hitCount={effectivelyMuted ? 0 : (hitCounts[inst.id] ?? 0)}
            lookDirection={lookDirection}
            className={`${characterSizeClass} transition-opacity duration-150 ${
              effectivelyMuted ? 'opacity-40' : 'opacity-100'
            }`}
          />
        </div>

        <span
          className={`relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full transition-all ${
            isSelected
              ? 'bg-white px-3.5 py-1 text-xs font-extrabold text-slate-900 shadow-md sm:text-sm'
              : 'bg-white/85 px-3 py-0.5 text-xs font-extrabold text-slate-700 shadow-xs backdrop-blur-[2px] group-hover:bg-white'
          }`}
          style={
            isSelected
              ? {
                  border: `2px solid ${inst.color}`,
                  boxShadow: `0 4px 14px ${inst.color}40`,
                }
              : undefined
          }
        >
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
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
      className="relative flex flex-1 min-h-[300px] sm:min-h-[340px] lg:min-h-[380px] flex-col justify-end overflow-hidden bg-[#f7ebd8]"
    >
      {/* Layer 1: Zero-flicker crisp preloaded local .webp backdrops */}
      {STAGE_THEMES.map((t) => (
        <img
          key={t.id}
          src={t.src}
          alt=""
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center blur-0 saturate-95 contrast-100 transition-opacity duration-500 ${
            t.id === stageTheme ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Layer 2: Smooth bottom ~18% vertical fade into cream stage terrace floor (#f7ebd8) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] min-h-[54px] bg-[linear-gradient(to_top,#f7ebd8_0%,#f7ebd8_35%,rgba(247,235,216,0.72)_68%,rgba(247,235,216,0)_100%)]"
      />

      {/* Woodblock Count-In Overlay */}
      {countInBeat !== null && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center"
        >
          <div
            key={`countin-${countInBeat}`}
            className="anim-countin-pop flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-amber-400 via-orange-400 to-rose-500 text-6xl sm:text-7xl font-extrabold text-white shadow-[0_14px_36px_rgba(245,158,11,0.45)]"
          >
            {countInBeat}
          </div>
        </div>
      )}

      {/* Airy Centered Band Performers */}
      <div className="relative z-10 flex w-full flex-col items-center justify-end px-3 pb-4 pt-6 sm:px-6 sm:pb-6 sm:pt-8">
        {enabledInstruments.length === 0 ? (
          <div className="my-8 flex flex-col items-center gap-3 rounded-3xl bg-white/90 px-6 py-5 text-center shadow-sm backdrop-blur-xs">
            <p className="text-sm font-extrabold text-slate-700">
              {copy.emptyStageHint}
            </p>
          </div>
        ) : useStaggeredRows ? (
          <div className="flex w-full flex-col items-center justify-end">
            {/* Back row slightly tucked behind front row so 5-10 large puppets fit comfortably */}
            <div className="relative z-10 -mb-5 flex flex-wrap items-end justify-center gap-x-1 gap-y-1 sm:-mb-7 sm:gap-x-3 lg:-mb-9 lg:gap-x-5">
              {backRow.map((inst, idx) => renderCharacter(inst, idx))}
            </div>
            {/* Front row */}
            <div className="relative z-20 flex flex-wrap items-end justify-center gap-x-1 gap-y-1 sm:gap-x-3 lg:gap-x-5">
              {frontRow.map((inst, idx) =>
                renderCharacter(inst, backRow.length + idx)
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-2 sm:gap-6 md:gap-10">
            {frontRow.map((inst, idx) => renderCharacter(inst, idx))}
          </div>
        )}
      </div>
    </section>
  );
}

export function BandStage(props: BandStageProps) {
  return <FullBandStage {...props} />;
}
