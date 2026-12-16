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

interface PopSpec {
  row: number;
  icon: string;
  left: string;
  top: string;
}

// Pop-out anchors (percent of each puppet box)
const DRUM_POPS: PopSpec[] = [
  { row: 0, icon: '🥁', left: '46%', top: '44%' }, // above drum center
  { row: 1, icon: '🪵', left: '66%', top: '44%' }, // above teak rim
];
const GONG_POPS: PopSpec[] = [
  { row: 2, icon: '🔔', left: '73%', top: '50%' }, // above singing bowl
  { row: 3, icon: '✨', left: '13%', top: '34%' }, // above chime bell
];

function FloorShadow({ cx, cy }: { cx: number; cy: number }) {
  return <ellipse cx={cx} cy={cy} rx="65" ry="12" fill="rgba(0,0,0,0.35)" filter="url(#duo-blur)" />;
}

/** Arm that pivots on its shoulder. Rest = raised, strike = instant drop (0ms). */
function Arm({
  hits,
  shoulder,
  rest,
  anim,
  children,
}: {
  hits: number;
  shoulder: [number, number];
  rest: number;
  anim: string;
  children: React.ReactNode;
}) {
  return (
    <g
      key={`arm-${hits}`}
      style={{
        transformOrigin: `${shoulder[0]}px ${shoulder[1]}px`,
        transform: `rotate(${rest}deg)`,
        animation: hits > 0 ? `${anim} 260ms ease-out` : undefined,
      }}
    >
      {children}
    </g>
  );
}

function Pops({ pops, hits }: { pops: PopSpec[]; hits: number[] }) {
  return (
    <>
      {pops.map((pop) => {
        const n = hits[pop.row] ?? 0;
        if (n === 0) return null;
        return (
          <span
            key={`pop-${pop.row}-${n}`}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: pop.left,
              top: pop.top,
              fontSize: 'clamp(22px, 4vw, 44px)',
              lineHeight: 1,
              pointerEvents: 'none',
              animation: 'duo-pop 600ms ease-out forwards',
            }}
          >
            {pop.icon}
          </span>
        );
      })}
    </>
  );
}

function Defs({ id, c1, c2, c3 }: { id: string; c1: string; c2: string; c3: string }) {
  return (
    <defs>
      <filter id="duo-blur" x="-30%" y="-100%" width="160%" height="300%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
      <radialGradient id={`${id}-fur`} cx="38%" cy="30%" r="75%">
        <stop offset="0%" stopColor={c1} />
        <stop offset="55%" stopColor={c2} />
        <stop offset="100%" stopColor={c3} />
      </radialGradient>
      <radialGradient id={`${id}-wood`} cx="35%" cy="30%" r="80%">
        <stop offset="0%" stopColor="#d9954f" />
        <stop offset="60%" stopColor="#a8622a" />
        <stop offset="100%" stopColor="#6b3a17" />
      </radialGradient>
      <radialGradient id={`${id}-skin`} cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#fff6e0" />
        <stop offset="100%" stopColor="#e9cf9e" />
      </radialGradient>
      <radialGradient id={`${id}-gold`} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#fff1a8" />
        <stop offset="55%" stopColor="#f5b82e" />
        <stop offset="100%" stopColor="#b9770e" />
      </radialGradient>
    </defs>
  );
}

function CubFace({ cx, cy, id, cheek }: { cx: number; cy: number; id: string; cheek: string }) {
  return (
    <g>
      <ellipse cx={cx - 14} cy={cy - 26} rx="20" ry="11" fill="#ffffff" opacity="0.35" />
      <ellipse cx={cx} cy={cy + 12} rx="22" ry="16" fill={`url(#${id}-skin)`} />
      <circle cx={cx - 27} cy={cy + 10} r="8" fill={cheek} opacity="0.7" />
      <circle cx={cx + 27} cy={cy + 10} r="8" fill={cheek} opacity="0.7" />
      <path d={`M${cx - 26} ${cy - 2} q9 -11 18 0`} stroke="#3b1d12" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d={`M${cx + 8} ${cy - 2} q9 -11 18 0`} stroke="#3b1d12" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <ellipse cx={cx} cy={cy + 6} rx="6" ry="4.5" fill="#5a2a22" />
      <path
        d={`M${cx} ${cy + 10} v4 M${cx} ${cy + 14} q-8 8 -15 0 M${cx} ${cy + 14} q8 8 15 0`}
        stroke="#5a2a22"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

function DrummerPuppet({ hits }: { hits: number[] }) {
  const id = 'dr';
  const left = hits[0] ?? 0;
  const right = hits[1] ?? 0;
  return (
    <>
      <svg viewBox="0 0 400 320" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        <Defs id={id} c1="#ff7b6b" c2="#e03828" c3="#ad1b0e" />
        <FloorShadow cx={200} cy={298} />
        {/* Stationary body */}
        <ellipse cx="200" cy="215" rx="56" ry="64" fill={`url(#${id}-fur)`} />
        <ellipse cx="200" cy="225" rx="34" ry="42" fill={`url(#${id}-skin)`} opacity="0.85" />
        {/* Head with ears */}
        <circle cx="152" cy="64" r="20" fill={`url(#${id}-fur)`} />
        <circle cx="152" cy="64" r="10" fill="#ffb3a8" />
        <circle cx="248" cy="64" r="20" fill={`url(#${id}-fur)`} />
        <circle cx="248" cy="64" r="10" fill="#ffb3a8" />
        <circle cx="200" cy="108" r="56" fill="#8e1408" opacity="0.55" />
        <circle cx="200" cy="106" r="50" fill={`url(#${id}-fur)`} />
        <CubFace cx={200} cy={104} id={id} cheek="#ff9d92" />
        {/* Chinese drum */}
        <rect x="130" y="240" width="140" height="52" rx="12" fill={`url(#${id}-wood)`} />
        <ellipse cx="200" cy="292" rx="70" ry="10" fill="#6b3a17" />
        <rect x="130" y="256" width="140" height="6" fill="#d4342a" opacity="0.8" />
        <rect x="130" y="276" width="140" height="6" fill="#d4342a" opacity="0.8" />
        <ellipse cx="200" cy="240" rx="70" ry="16" fill={`url(#${id}-skin)`} />
        <ellipse cx="200" cy="240" rx="70" ry="16" fill="none" stroke="#7a4a1d" strokeWidth="7" />
        <ellipse cx="190" cy="237" rx="30" ry="5" fill="#ffffff" opacity="0.4" />
        {/* Row 0: left arm, drum center */}
        <Arm hits={left} shoulder={[156, 178]} rest={-70} anim="duo-strike-l">
          <path d="M156 178 L184 222" stroke={`#e03828`} strokeWidth="17" strokeLinecap="round" />
          <path d="M156 176 L182 218" stroke="#ff7b6b" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <line x1="184" y1="222" x2="198" y2="240" stroke="#8a5424" strokeWidth="5" strokeLinecap="round" />
          <circle cx="198" cy="240" r="5.5" fill="#c68642" />
          <circle cx="184" cy="222" r="10" fill="#ff7b6b" />
        </Arm>
        {/* Row 1: right arm, teak rim */}
        <Arm hits={right} shoulder={[244, 178]} rest={-70} anim="duo-strike-r">
          <path d="M244 178 L262 222" stroke="#e03828" strokeWidth="17" strokeLinecap="round" />
          <path d="M243 176 L260 218" stroke="#ff7b6b" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <line x1="262" y1="222" x2="268" y2="240" stroke="#8a5424" strokeWidth="5" strokeLinecap="round" />
          <circle cx="268" cy="240" r="5.5" fill="#c68642" />
          <circle cx="262" cy="222" r="10" fill="#ff7b6b" />
        </Arm>
      </svg>
      <Pops pops={DRUM_POPS} hits={hits} />
    </>
  );
}

function GongBuddyPuppet({ hits }: { hits: number[] }) {
  const id = 'gb';
  const bowl = hits[2] ?? 0;
  const chime = hits[3] ?? 0;
  return (
    <>
      <svg viewBox="0 0 380 300" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        <Defs id={id} c1="#7ee8bd" c2="#34d399" c3="#059669" />
        <FloorShadow cx={170} cy={284} />
        <FloorShadow cx={292} cy={284} />
        {/* Chime stand */}
        <rect x="26" y="50" width="8" height="234" rx="4" fill={`url(#${id}-wood)`} />
        <rect x="26" y="50" width="70" height="8" rx="4" fill={`url(#${id}-wood)`} />
        <line x1="62" y1="58" x2="62" y2="106" stroke="#b9770e" strokeWidth="2.5" />
        <g style={{ transformOrigin: '62px 58px', animation: chime > 0 ? 'duo-swing 600ms ease-out' : undefined }} key={`bell-${chime}`}>
          <path d="M44 150 Q44 106 62 106 Q80 106 80 150 Z" fill={`url(#${id}-gold)`} />
          <rect x="42" y="148" width="40" height="7" rx="3.5" fill="#b9770e" />
          <circle cx="62" cy="160" r="6" fill={`url(#${id}-gold)`} />
        </g>
        {/* Body */}
        <ellipse cx="170" cy="214" rx="48" ry="58" fill={`url(#${id}-fur)`} />
        <ellipse cx="170" cy="222" rx="28" ry="38" fill="#fff3c9" opacity="0.85" />
        <ellipse cx="140" cy="268" rx="20" ry="12" fill={`url(#${id}-fur)`} />
        <ellipse cx="200" cy="268" rx="20" ry="12" fill={`url(#${id}-fur)`} />
        {/* Head */}
        <circle cx="130" cy="82" r="16" fill={`url(#${id}-fur)`} />
        <circle cx="130" cy="82" r="8" fill="#fcd34d" />
        <circle cx="210" cy="82" r="16" fill={`url(#${id}-fur)`} />
        <circle cx="210" cy="82" r="8" fill="#fcd34d" />
        <circle cx="170" cy="118" r="48" fill="#f5b82e" opacity="0.9" />
        <circle cx="170" cy="117" r="42" fill={`url(#${id}-fur)`} />
        <CubFace cx={170} cy={116} id={id} cheek="#fbbf9a" />
        {/* Singing bowl on dark wood stand */}
        <rect x="248" y="262" width="88" height="22" rx="6" fill="#3b2314" />
        <rect x="256" y="250" width="72" height="16" rx="6" fill="#4d2e1a" />
        <path d="M250 214 Q292 276 334 214 Z" fill={`url(#${id}-gold)`} />
        <ellipse cx="292" cy="214" rx="42" ry="9" fill="#8a5a12" />
        <ellipse cx="292" cy="214" rx="42" ry="9" fill="none" stroke="#ffe27a" strokeWidth="3" />
        <ellipse cx="278" cy="230" rx="14" ry="5" fill="#ffffff" opacity="0.35" />
        {/* Row 2: left arm with padded mallet -> bowl */}
        <Arm hits={bowl} shoulder={[205, 178]} rest={-65} anim="duo-strike-l">
          <path d="M205 178 L236 200" stroke="#34d399" strokeWidth="16" strokeLinecap="round" />
          <path d="M205 176 L234 196" stroke="#7ee8bd" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          <circle cx="236" cy="200" r="9" fill="#7ee8bd" />
          <line x1="236" y1="200" x2="258" y2="210" stroke="#8a5424" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="262" cy="212" r="8" fill="#fbf2dc" stroke="#d9c79c" strokeWidth="2" />
        </Arm>
        {/* Row 3: right arm -> chime bell */}
        <Arm hits={chime} shoulder={[135, 178]} rest={55} anim="duo-strike-c">
          <path d="M135 178 L98 168" stroke="#34d399" strokeWidth="16" strokeLinecap="round" />
          <path d="M135 175 L100 165" stroke="#7ee8bd" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          <circle cx="96" cy="168" r="9" fill="#7ee8bd" />
          <line x1="96" y1="168" x2="80" y2="160" stroke="#8a5424" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="78" cy="158" r="5" fill="#f5b82e" />
        </Arm>
      </svg>
      <Pops pops={GONG_POPS} hits={hits} />
    </>
  );
}

/** Stationary 3D-clay puppet: only the arms move on a hit. */
function ToyPuppet({
  label,
  style,
  children,
}: {
  label: string;
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div role="img" aria-label={label} style={{ position: 'absolute', ...style }}>
      {children}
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
  return (
    <section
      aria-label="Duo stage"
      className="flex flex-col gap-2 bg-[#14110f] px-3 pb-3 pt-2 sm:px-6"
    >
      <style>{`
        @keyframes duo-pop { 0% { opacity: 1; transform: translateY(0) scale(1.15); } 100% { opacity: 0; transform: translateY(-28px) scale(1); } }
        @keyframes duo-strike-l { 0%, 55% { transform: rotate(0deg); } 100% { transform: rotate(-70deg); } }
        @keyframes duo-strike-r { 0%, 55% { transform: rotate(0deg); } 100% { transform: rotate(-70deg); } }
        @keyframes duo-strike-c { 0%, 55% { transform: rotate(0deg); } 100% { transform: rotate(55deg); } }
        @keyframes duo-swing { 0% { transform: rotate(10deg); } 30% { transform: rotate(-8deg); } 60% { transform: rotate(4deg); } 100% { transform: rotate(0deg); } }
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

      <div className="relative isolate mx-auto aspect-video w-full max-w-4xl overflow-hidden rounded-2xl bg-slate-800 shadow-lg">
        {/* Zero-flicker: all backdrops permanently stacked and preloaded */}
        {STAGE_THEMES.map((t) => (
          <img
            key={t.id}
            src={t.src}
            alt=""
            draggable={false}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              t.id === theme ? 'opacity-100 z-1' : 'opacity-0 z-0 pointer-events-none'
            }`}
          />
        ))}
        <ToyPuppet
          label="Big Lion Drummer"
          style={{ left: '4%', bottom: '3%', height: '72%', aspectRatio: '400 / 320', zIndex: 2 }}
        >
          <DrummerPuppet hits={rowHits} />
        </ToyPuppet>
        <ToyPuppet
          label="Little Lion Gong Buddy"
          style={{ right: '3%', bottom: '3%', height: '60%', aspectRatio: '380 / 300', zIndex: 2 }}
        >
          <GongBuddyPuppet hits={rowHits} />
        </ToyPuppet>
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
