import { Plus } from 'lucide-react';
import { I18N } from '../data/i18n';
import { HK_INSTRUMENTS } from '../data/instruments';
import type { BandSong, InstrumentId, Locale } from '../types/band';
import { BandCharacterSvg } from './BandCharacterSvg';

interface FullBandStageProps {
  locale: Locale;
  song: BandSong;
  selectedInstrument: InstrumentId;
  activeInstruments: InstrumentId[];
  tappedInstrument: InstrumentId | null;
  hitCounts: Record<InstrumentId, number>;
  onSelectCharacter: (instrumentId: InstrumentId) => void;
  onOpenBandDrawer: () => void;
}

function FullBandStage({
  locale,
  song,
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
    count <= 3
      ? 'h-32 w-32 sm:h-40 sm:w-40 lg:h-44 lg:w-44'
      : count <= 6
        ? 'h-24 w-24 sm:h-32 sm:w-32 lg:h-36 lg:w-36'
        : 'h-20 w-20 sm:h-24 sm:w-24 lg:h-28 lg:w-28';

  return (
    <section
      aria-label={copy.stageSubtitle}
      className="relative flex flex-1 min-h-[300px] flex-col justify-end overflow-hidden bg-gradient-to-b from-[#edf7ff] via-[#fffdf7] to-[#fef4e4]"
    >
      {/* Subtle Pastel Victoria Harbour & Hong Kong Rooftop Horizon */}
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full sm:h-64"
        aria-hidden="true"
      >
        {/* Warm pastel sun & clouds */}
        <circle cx="960" cy="64" r="36" fill="#fef08a" opacity="0.55" />
        <ellipse cx="220" cy="48" rx="58" ry="15" fill="#ffffff" opacity="0.72" />
        <ellipse cx="258" cy="44" rx="34" ry="12" fill="#ffffff" opacity="0.82" />
        <ellipse cx="770" cy="40" rx="52" ry="13" fill="#ffffff" opacity="0.6" />

        {/* Soft pastel Victoria Peak hills */}
        <path
          d="M0 176 Q180 112 360 156 Q560 104 790 152 Q980 114 1200 148 L1200 184 L0 184 Z"
          fill="#e0e7ff"
          opacity="0.45"
        />

        {/* Subtle pastel HK Skyline & Rooftop Silhouette */}
        <g fill="#cbd5e1" opacity="0.4">
          {/* Harbour Observation Wheel */}
          <circle
            cx="175"
            cy="142"
            r="24"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="3.5"
          />
          <line
            x1="164"
            y1="166"
            x2="175"
            y2="142"
            stroke="#cbd5e1"
            strokeWidth="3"
          />
          <line
            x1="186"
            y1="166"
            x2="175"
            y2="142"
            stroke="#cbd5e1"
            strokeWidth="3"
          />

          {/* IFC Tower */}
          <rect x="275" y="72" width="34" height="96" rx="3" />
          <rect x="289" y="56" width="6" height="18" />

          {/* Rooftop & mid-rise cluster */}
          <rect x="330" y="114" width="28" height="54" rx="2" />
          <path d="M372 122 L390 108 L408 122 V168 H372 Z" />
          <rect x="424" y="118" width="32" height="50" rx="2" />

          {/* Bank of China geometric silhouette */}
          <polygon points="526,168 526,74 548,52 570,74 570,168" />
          <line
            x1="526"
            y1="104"
            x2="570"
            y2="144"
            stroke="#fffdf7"
            strokeWidth="2"
          />
          <line
            x1="570"
            y1="104"
            x2="526"
            y2="144"
            stroke="#fffdf7"
            strokeWidth="2"
          />

          {/* Eastern HK skyline & rooftops */}
          <rect x="652" y="108" width="36" height="60" rx="2" />
          <rect x="704" y="88" width="32" height="80" rx="4" />
          <path d="M824 128 L845 114 L866 128 V168 H824 Z" />
          <rect x="886" y="96" width="32" height="72" rx="3" />
          <rect x="934" y="118" width="40" height="50" rx="2" />
          <rect x="994" y="102" width="34" height="66" rx="3" />
        </g>

        {/* Soft pastel Victoria Harbour water ribbon */}
        <rect x="0" y="168" width="1200" height="32" fill="#bae6fd" opacity="0.48" />
        <g stroke="#ffffff" strokeWidth="2" opacity="0.65" strokeLinecap="round">
          <line x1="250" y1="181" x2="315" y2="181" />
          <line x1="540" y1="186" x2="615" y2="186" />
          <line x1="920" y1="179" x2="985" y2="179" />
        </g>

        {/* Warm cream stage terrace floor */}
        <rect x="0" y="198" width="1200" height="62" fill="#f7ebd8" />
        <line x1="0" y1="198" x2="1200" y2="198" stroke="#eddac0" strokeWidth="2" />
      </svg>

      {/* Airy Centered Band Performers */}
      <div className="relative z-10 flex w-full flex-col items-center justify-end px-4 pb-5 pt-6 sm:px-8 sm:pb-7">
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
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-8 md:gap-12">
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
                  className="group relative flex flex-col items-center cursor-pointer transition-transform duration-150 hover:-translate-y-1 active:scale-95 focus:outline-none"
                >
                  {/* Soft floor spotlight beneath selected character */}
                  {isSelected && (
                    <span
                      className="pointer-events-none absolute bottom-7 h-3.5 w-20 sm:w-24 rounded-full opacity-20 blur-[1px]"
                      style={{ backgroundColor: inst.color }}
                    />
                  )}

                  <BandCharacterSvg
                    instrumentId={inst.id}
                    active={isFiring && !effectivelyMuted}
                    hitCount={effectivelyMuted ? 0 : (hitCounts[inst.id] ?? 0)}
                    className={`${characterSizeClass} transition-opacity duration-150 ${
                      effectivelyMuted ? 'opacity-40' : 'opacity-100'
                    }`}
                  />

                  <span
                    className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold transition-all ${
                      isSelected
                        ? 'bg-white text-slate-800 shadow-xs ring-2'
                        : 'bg-white/60 text-slate-600 group-hover:bg-white/90'
                    }`}
                    style={
                      isSelected
                        ? { boxShadow: `0 0 0 2px ${inst.color}` }
                        : undefined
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
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- 3D Toy Duo Stage ---------------- */

export type StageThemeId = 'harbour' | 'nightmarket' | 'tram' | 'fireworks';

export const STAGE_THEMES: ReadonlyArray<{
  id: StageThemeId;
  src: string;
  en: string;
  zh: string;
}> = [
  { id: 'harbour', src: '/assets/bg-harbour.webp', en: 'Harbour', zh: '維港' },
  { id: 'nightmarket', src: '/assets/bg-nightmarket.webp', en: 'Night Market', zh: '夜市' },
  { id: 'tram', src: '/assets/bg-tram.webp', en: 'Tram', zh: '電車' },
  { id: 'fireworks', src: '/assets/bg-fireworks.webp', en: 'Fireworks', zh: '煙花' },
];

interface ArmRegion {
  row: number;
  icon: string;
  // percent rect of the character box: [x1, y1, x2, y2]
  rect: [number, number, number, number];
  src: string;
  hitSrc: string;
  popPos: { left: string; top: string };
}

const DRUM_IDLE = '/assets/lion-drum-idle.webp';
const DRUM_HIT = '/assets/lion-drum-hit.webp';
const GONG_IDLE = '/assets/lion-gong-idle.webp';
const GONG_HIT = '/assets/lion-gong-hit.webp';

const DRUM_ARMS: ArmRegion[] = [
  { row: 0, icon: '🥁', rect: [28, 55, 72, 72], src: DRUM_IDLE, hitSrc: DRUM_HIT, popPos: { left: '58%', top: '38%' } },
  { row: 1, icon: '🪵', rect: [56, 18, 86, 55], src: DRUM_IDLE, hitSrc: DRUM_HIT, popPos: { left: '78%', top: '24%' } },
];
const GONG_ARMS: ArmRegion[] = [
  { row: 2, icon: '🔔', rect: [30, 28, 57, 68], src: GONG_IDLE, hitSrc: GONG_HIT, popPos: { left: '30%', top: '24%' } },
  { row: 3, icon: '✨', rect: [78, 35, 100, 78], src: GONG_IDLE, hitSrc: GONG_HIT, popPos: { left: '88%', top: '22%' } },
];

const FLOOR_SHADOW = 'drop-shadow(0 14px 10px rgba(0,0,0,0.45))';
const ARM_MS = 170;

function clipRect([x1, y1, x2, y2]: [number, number, number, number]): string {
  return `polygon(${x1}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%)`;
}

function clipWithHoles(rects: Array<[number, number, number, number]>): string {
  const holes = rects
    .map(([x1, y1, x2, y2]) => `${x1}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%, ${x1}% ${y1}%`)
    .join(', ');
  return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${holes})`;
}

const fullImg: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  height: '100%',
  width: 'auto',
  maxWidth: 'none',
  userSelect: 'none',
  pointerEvents: 'none',
};

/** Stationary character: static idle body + two independently-animated arm layers. */
function ToyLion({
  arms,
  hits,
  label,
  className,
  style,
}: {
  arms: ArmRegion[];
  hits: number[];
  label: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const base = arms[0].src;
  return (
    <div
      role="img"
      aria-label={label}
      className={className}
      style={{ position: 'absolute', filter: FLOOR_SHADOW, ...style }}
    >
      {/* Body + instrument: never moves */}
      <img
        src={base}
        alt=""
        draggable={false}
        style={{ ...fullImg, clipPath: clipWithHoles(arms.map((a) => a.rect)) }}
      />
      {arms.map((arm) => {
        const n = hits[arm.row] ?? 0;
        return (
          <div key={arm.row}>
            <img
              key={`idle-${n}`}
              src={arm.src}
              alt=""
              draggable={false}
              style={{
                ...fullImg,
                clipPath: clipRect(arm.rect),
                animation: n > 0 ? `duo-arm-idle ${ARM_MS}ms steps(1, end)` : undefined,
              }}
            />
            {n > 0 && (
              <img
                key={`hit-${n}`}
                src={arm.hitSrc}
                alt=""
                draggable={false}
                style={{
                  ...fullImg,
                  clipPath: clipRect(arm.rect),
                  opacity: 0,
                  animation: `duo-arm-hit ${ARM_MS}ms steps(1, end)`,
                }}
              />
            )}
            {n > 0 && (
              <span
                key={`pop-${n}`}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: arm.popPos.left,
                  top: arm.popPos.top,
                  fontSize: 'clamp(22px, 4vw, 44px)',
                  lineHeight: 1,
                  pointerEvents: 'none',
                  animation: 'duo-pop 250ms ease-out forwards',
                }}
              >
                {arm.icon}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface DuoStageProps {
  locale: Locale;
  theme: StageThemeId;
  onThemeChange: (id: StageThemeId) => void;
  rowHits: number[];
}

function DuoStage({ locale, theme, onThemeChange, rowHits }: DuoStageProps) {
  const current = STAGE_THEMES.find((t) => t.id === theme) ?? STAGE_THEMES[0];
  return (
    <section
      aria-label="Duo stage"
      className="flex flex-col gap-2 bg-[#14110f] px-3 pb-3 pt-2 sm:px-6"
    >
      <style>{`
        @keyframes duo-pop { 0% { opacity: 1; transform: translateY(0) scale(1.15); } 100% { opacity: 0; transform: translateY(-34px) scale(1); } }
        @keyframes duo-arm-hit { 0%, 99.9% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes duo-arm-idle { 0%, 99.9% { opacity: 0; } 100% { opacity: 1; } }
      `}</style>
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-1.5">
        {STAGE_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onThemeChange(t.id)}
            aria-pressed={t.id === theme}
            className={`rounded-full px-3 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
              t.id === theme
                ? 'bg-amber-400 text-slate-900'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {locale === 'zh' ? t.zh : t.en}
          </button>
        ))}
      </div>

      <div
        className="relative mx-auto aspect-video w-full max-w-4xl overflow-hidden rounded-2xl bg-slate-800 bg-cover bg-center shadow-lg"
        style={{ backgroundImage: `url(${current.src})` }}
      >
        <ToyLion
          arms={DRUM_ARMS}
          hits={rowHits}
          label="Big Lion Drummer"
          style={{ left: '3%', bottom: '3%', height: '72%', aspectRatio: '611 / 600' }}
        />
        <ToyLion
          arms={GONG_ARMS}
          hits={rowHits}
          label="Little Lion Gong Buddy"
          style={{ right: '2%', bottom: '3%', height: '58%', aspectRatio: '827 / 600' }}
        />
      </div>
    </section>
  );
}

export interface BandStageProps extends FullBandStageProps {
  mode: 'duo' | 'full';
  duoTheme: StageThemeId;
  onDuoThemeChange: (id: StageThemeId) => void;
  duoRowHits: number[];
}

export function BandStage({
  mode,
  duoTheme,
  onDuoThemeChange,
  duoRowHits,
  ...fullProps
}: BandStageProps) {
  if (mode === 'duo') {
    return (
      <DuoStage
        locale={fullProps.locale}
        theme={duoTheme}
        onThemeChange={onDuoThemeChange}
        rowHits={duoRowHits}
      />
    );
  }
  return <FullBandStage {...fullProps} />;
}
