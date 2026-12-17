import type { CSSProperties } from 'react';
import type { InstrumentId } from '../types/band';

export type LookDirection = 'left' | 'right' | 'center';

export interface BandCharacterSvgProps {
  instrumentId: InstrumentId;
  active?: boolean;
  hitCount?: number;
  lookDirection?: LookDirection;
  size?: number;
  className?: string;
}

interface CharacterArtworkProps {
  id: InstrumentId;
  effectiveHit: number;
  leftHitKey: number;
  rightHitKey: number;
  isOddHit: boolean;
  lookDirection: LookDirection;
}

const XYLOPHONE_BARS = [
  { x: 29, h: 14, c: '#ef4444' },
  { x: 40, h: 13, c: '#f59e0b' },
  { x: 51, h: 12, c: '#eab308' },
  { x: 62, h: 11, c: '#22c55e' },
  { x: 73, h: 10, c: '#38bdf8' },
  { x: 84, h: 9, c: '#a855f7' },
] as const;

const MELODICA_WHITE_KEYS = [33, 40.7, 48.4, 56.1, 63.8, 71.5, 79.2] as const;

function getHeadGlanceStyle(
  direction: LookDirection,
  origin: string,
  deg = 4,
  tx = 2.5
): CSSProperties {
  const sign = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
  return {
    transformBox: 'view-box',
    transformOrigin: origin,
    transform: `translateX(${sign * tx}px) rotate(${sign * deg}deg)`,
    transition: 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  };
}

function getFaceShiftStyle(
  direction: LookDirection,
  tx = 1.5
): CSSProperties {
  const sign = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
  return {
    transform: `translateX(${sign * tx}px)`,
    transition: 'transform 220ms ease-out',
  };
}

function CharacterArtwork({
  id,
  effectiveHit,
  leftHitKey,
  rightHitKey,
  isOddHit,
  lookDirection,
}: CharacterArtworkProps) {
  const isHit = effectiveHit > 0;

  switch (id) {
    case 'chinese_drum': {
      // Lion Dance Cub: alternating left-stick / right-stick + pulsing drumhead & ripples
      return (
        <g>
          {/* Head & ears with smooth glance + subtle beat nod */}
          <g style={getHeadGlanceStyle(lookDirection, '60px 44px')}>
            <g
              key={`cd-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '60px 44px' }}
            >
              <circle cx="33" cy="28" r="10" fill="#fde047" stroke="#991b1b" strokeWidth="2.2" />
              <circle cx="87" cy="28" r="10" fill="#fde047" stroke="#991b1b" strokeWidth="2.2" />
              <circle cx="60" cy="44" r="25" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.4" />
              <path d="M55 22 L60 11 L65 22 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
              <circle cx="47" cy="36" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
              <circle cx="73" cy="36" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
              <ellipse cx="60" cy="50" rx="18" ry="13" fill="#fef3c7" />
              <g style={getFaceShiftStyle(lookDirection)}>
                <circle cx="50" cy="47" r="3.2" fill="#0f172a" />
                <circle cx="70" cy="47" r="3.2" fill="#0f172a" />
                <circle cx="51" cy="45.8" r="1" fill="#ffffff" />
                <circle cx="71" cy="45.8" r="1" fill="#ffffff" />
                <ellipse cx="60" cy="52" rx="4.2" ry="2.8" fill="#ef4444" />
                <path d="M53 56 Q60 61 67 56" stroke="#7f1d1d" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>

          {/* Drum body */}
          <ellipse cx="60" cy="89" rx="26" ry="15" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.4" />
          {[40, 50, 60, 70, 80].map((x) => (
            <circle key={x} cx={x} cy="91" r="2" fill="#facc15" />
          ))}

          {/* Pulsing drumhead */}
          <g
            id="drumhead"
            key={`cd-d-${effectiveHit}`}
            className={isHit ? 'anim-hit-pulse' : ''}
            style={{ transformOrigin: '60px 79px' }}
          >
            <ellipse cx="60" cy="79" rx="24" ry="8.5" fill="#fef3c7" stroke="#92400e" strokeWidth="2.2" />
            <ellipse cx="60" cy="79" rx="15" ry="5" fill="none" stroke="#f59e0b" strokeWidth="1.3" opacity="0.65" />
          </g>

          {/* Concentric hit-ring ripples */}
          {isHit && (
            <g
              key={`cd-rp-${effectiveHit}`}
              className="anim-hit-ripple pointer-events-none"
              style={{ transformOrigin: '60px 79px' }}
            >
              <ellipse cx="60" cy="79" rx="25" ry="9" fill="none" stroke="#fbbf24" strokeWidth="2" />
              <ellipse cx="60" cy="79" rx="18" ry="6.2" fill="none" stroke="#f87171" strokeWidth="1.4" />
            </g>
          )}

          {/* Left stick arm (swings down on odd hits) */}
          <g
            id="left-stick"
            key={`cd-l-${leftHitKey}`}
            className={leftHitKey > 0 ? 'anim-strike-left' : ''}
            style={{ transformOrigin: '26px 56px' }}
          >
            <circle cx="28" cy="58" r="5.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
            <line x1="28" y1="58" x2="46" y2="66" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="47" cy="66.5" r="3.8" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
          </g>

          {/* Right stick arm (swings down on even hits) */}
          <g
            id="right-stick"
            key={`cd-r-${rightHitKey}`}
            className={rightHitKey > 0 ? 'anim-strike-right' : ''}
            style={{ transformOrigin: '94px 56px' }}
          >
            <circle cx="92" cy="58" r="5.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
            <line x1="92" y1="58" x2="74" y2="66" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="73" cy="66.5" r="3.8" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
          </g>
        </g>
      );
    }

    case 'woodblock': {
      // Bauhinia Turtle: mallet arm chops down sharply onto woodblock + acoustic wave arcs pop out
      return (
        <g>
          {/* Feet & tail */}
          <ellipse cx="38" cy="96" rx="10" ry="5.5" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <ellipse cx="78" cy="96" rx="10" ry="5.5" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <path d="M84 82 Q96 84 94 74 Q86 76 82 78Z" fill="#22c55e" stroke="#14532d" strokeWidth="2" />

          {/* Shell */}
          <path d="M28 84 C28 48, 86 48, 86 84 Z" fill="#d97706" stroke="#78350f" strokeWidth="2.4" />
          <rect x="25" y="81" width="64" height="8" rx="4" fill="#fbbf24" stroke="#78350f" strokeWidth="2.2" />

          {/* HK Bauhinia emblem */}
          <g transform="translate(57, 67)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-7"
                rx="3.4"
                ry="6"
                fill="#fce7f3"
                stroke="#be185d"
                strokeWidth="1"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.5" fill="#f43f5e" />
          </g>

          {/* Head */}
          <g style={getHeadGlanceStyle(lookDirection, '32px 54px', 4, 2)}>
            <g
              key={`wb-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '32px 54px' }}
            >
              <circle cx="32" cy="54" r="15.5" fill="#4ade80" stroke="#14532d" strokeWidth="2.3" />
              <g style={getFaceShiftStyle(lookDirection)}>
                <circle cx="27" cy="50" r="2.5" fill="#1e293b" />
                <circle cx="37" cy="50" r="2.5" fill="#1e293b" />
                <circle cx="28" cy="49" r="0.8" fill="#ffffff" />
                <circle cx="38" cy="49" r="0.8" fill="#ffffff" />
                <ellipse cx="23" cy="55" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
                <path d="M28 57 Q32 61 36 57" stroke="#14532d" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>

          {/* Woodblock body */}
          <g
            id="woodblock-body"
            key={`wb-b-${effectiveHit}`}
            className={isHit ? 'anim-hit-pulse' : ''}
            style={{ transformOrigin: '60px 91px' }}
          >
            <rect x="46" y="83" width="28" height="16" rx="6" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
            <line x1="51" y1="91" x2="69" y2="91" stroke="#451a03" strokeWidth="2.6" strokeLinecap="round" />
          </g>

          {/* Acoustic wave arcs */}
          {isHit && (
            <g
              key={`wb-w-${effectiveHit}`}
              className="anim-sound-wave pointer-events-none"
              style={{ transformOrigin: '60px 80px' }}
            >
              <path d="M49 77 Q60 70 71 77" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M43 72 Q60 63 77 72" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            </g>
          )}

          {/* Articulated mallet arm */}
          <g
            id="mallet-arm"
            key={`wb-m-${effectiveHit}`}
            className={isHit ? 'anim-mallet-chop' : ''}
            style={{ transformOrigin: '80px 67px' }}
          >
            <circle cx="80" cy="67" r="5" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
            <line x1="80" y1="67" x2="65" y2="74" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
            <circle cx="64" cy="75" r="4" fill="#fef3c7" stroke="#78350f" strokeWidth="1.8" />
          </g>
        </g>
      );
    }

    case 'triangle_tambourine': {
      // Tram Bell Buddy: striker arm taps suspended triangle + triangle shimmers + sparkle burst
      return (
        <g>
          {/* Trolley pole */}
          <line x1="60" y1="26" x2="72" y2="12" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="73" cy="12" r="2.5" fill="#f59e0b" />

          {/* Tram body */}
          <rect x="32" y="26" width="56" height="68" rx="11" fill="#047857" stroke="#064e3b" strokeWidth="2.4" />
          <rect x="36" y="30" width="48" height="28" rx="7" fill="#fef3c7" stroke="#064e3b" strokeWidth="1.8" />
          <rect x="43" y="23" width="34" height="9" rx="4" fill="#0284c7" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="60" cy="27.5" r="2" fill="#fde047" />

          {/* Friendly window face */}
          <g style={getHeadGlanceStyle(lookDirection, '60px 44px', 3, 3)}>
            <g
              key={`tt-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '60px 44px' }}
            >
              <circle cx="49" cy="43" r="3" fill="#0f172a" />
              <circle cx="71" cy="43" r="3" fill="#0f172a" />
              <circle cx="50" cy="42" r="1" fill="#ffffff" />
              <circle cx="72" cy="42" r="1" fill="#ffffff" />
              <ellipse cx="43" cy="48" rx="3" ry="1.8" fill="#fda4af" />
              <ellipse cx="77" cy="48" rx="3" ry="1.8" fill="#fda4af" />
              <path d="M54 49 Q60 54 66 49" stroke="#0f172a" strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </g>
          </g>

          {/* Lower deck windows & headlight */}
          <rect x="39" y="63" width="17" height="14" rx="3" fill="#bae6fd" stroke="#064e3b" strokeWidth="1.6" />
          <rect x="64" y="63" width="17" height="14" rx="3" fill="#bae6fd" stroke="#064e3b" strokeWidth="1.6" />
          <circle cx="60" cy="85" r="4.5" fill="#fde047" stroke="#854d0e" strokeWidth="1.8" />
          <circle cx="44" cy="96" r="5.8" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="76" cy="96" r="5.8" fill="#334155" stroke="#0f172a" strokeWidth="2" />

          {/* Suspended triangle */}
          <g
            id="suspended-triangle"
            key={`tt-t-${effectiveHit}`}
            className={isHit ? 'anim-triangle-shimmer' : ''}
            style={{ transformOrigin: '17px 54px' }}
          >
            <line x1="17" y1="53" x2="17" y2="62" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
            <polygon
              points="17,62 28,82 6,82"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <polygon
              points="17,62 28,82 6,82"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>

          {/* Sparkle burst on hit */}
          {isHit && (
            <g
              key={`tt-s-${effectiveHit}`}
              className="anim-sparkle-pop pointer-events-none"
              style={{ transformOrigin: '17px 72px' }}
            >
              <path d="M17 53 L19 58 L24 60 L19 62 L17 67 L15 62 L10 60 L15 58 Z" fill="#facc15" />
              <circle cx="6" cy="70" r="2" fill="#38bdf8" />
              <circle cx="29" cy="68" r="2" fill="#facc15" />
            </g>
          )}

          {/* Striker arm */}
          <g
            id="striker-arm"
            key={`tt-a-${effectiveHit}`}
            className={isHit ? 'anim-striker-tap' : ''}
            style={{ transformOrigin: '34px 66px' }}
          >
            <circle cx="34" cy="66" r="3.8" fill="#fde68a" stroke="#064e3b" strokeWidth="1.6" />
            <line x1="32" y1="67" x2="22" y2="74" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="22" cy="74" r="1.8" fill="#94a3b8" />
          </g>

          {/* Tambourine shaking on alternating hits */}
          <g
            id="tambourine-arm"
            key={`tt-tb-${rightHitKey}`}
            className={rightHitKey > 0 ? 'anim-tambourine-shake' : ''}
            style={{ transformOrigin: '88px 68px' }}
          >
            <line x1="88" y1="68" x2="94" y2="70" stroke="#064e3b" strokeWidth="3" strokeLinecap="round" />
            <circle cx="101" cy="72" r="10" fill="#fde68a" stroke="#b45309" strokeWidth="2.4" />
            <circle cx="101" cy="62" r="2.1" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
            <circle cx="110.5" cy="72" r="2.1" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
            <circle cx="101" cy="82" r="2.1" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
          </g>
        </g>
      );
    }

    case 'xylophone': {
      // Bamboo Panda: alternating left & right mallet paws + struck bar bright flash
      const struckBarIdx = isHit
        ? isOddHit
          ? (leftHitKey - 1) % 3
          : 3 + ((rightHitKey - 1) % 3)
        : -1;
      const struckBar = struckBarIdx >= 0 ? XYLOPHONE_BARS[struckBarIdx] : null;

      return (
        <g>
          {/* Body */}
          <ellipse cx="60" cy="73" rx="23" ry="17" fill="#ffffff" stroke="#1e293b" strokeWidth="2.3" />
          <path d="M40 68 Q60 76 80 68" stroke="#1e293b" strokeWidth="7.5" strokeLinecap="round" fill="none" />

          {/* Head & bamboo sprout */}
          <g style={getHeadGlanceStyle(lookDirection, '60px 45px')}>
            <g
              key={`xy-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '60px 45px' }}
            >
              <circle cx="38" cy="27" r="9" fill="#1e293b" />
              <circle cx="82" cy="27" r="9" fill="#1e293b" />
              <path d="M60 22 V13" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
              <ellipse
                cx="66"
                cy="14"
                rx="6"
                ry="3"
                fill="#4ade80"
                stroke="#15803d"
                strokeWidth="1.4"
                transform="rotate(-20 66 14)"
              />
              <circle cx="60" cy="45" r="22" fill="#ffffff" stroke="#1e293b" strokeWidth="2.3" />
              <g style={getFaceShiftStyle(lookDirection)}>
                <ellipse cx="50" cy="44" rx="6" ry="7.2" fill="#1e293b" transform="rotate(-14 50 44)" />
                <ellipse cx="70" cy="44" rx="6" ry="7.2" fill="#1e293b" transform="rotate(14 70 44)" />
                <circle cx="51" cy="43" r="2.2" fill="#ffffff" />
                <circle cx="69" cy="43" r="2.2" fill="#ffffff" />
                <ellipse cx="60" cy="51" rx="3.4" ry="2.2" fill="#1e293b" />
                <path d="M55 56 Q60 60 65 56" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>

          {/* Rainbow xylophone */}
          <rect x="24" y="82" width="72" height="18" rx="5" fill="#92400e" stroke="#451a03" strokeWidth="2.2" />
          {XYLOPHONE_BARS.map((bar) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={84}
              width="8"
              height={bar.h}
              rx="2.5"
              fill={bar.c}
              stroke="#1e293b"
              strokeWidth="1.2"
            />
          ))}

          {/* Bright bar flash overlay */}
          {struckBar && (
            <rect
              key={`xy-bf-${effectiveHit}`}
              x={struckBar.x}
              y={84}
              width="8"
              height={struckBar.h}
              rx="2.5"
              fill="#ffffff"
              className="anim-bar-flash pointer-events-none"
            />
          )}

          {/* Left mallet paw (odd hits) */}
          <g
            id="left-mallet-paw"
            key={`xy-l-${leftHitKey}`}
            className={leftHitKey > 0 ? 'anim-strike-left' : ''}
            style={{ transformOrigin: '33px 63px' }}
          >
            <circle cx="33" cy="64" r="5" fill="#1e293b" />
            <line x1="33" y1="64" x2="46" y2="74" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="47" cy="74.5" r="3.4" fill="#fde047" stroke="#78350f" strokeWidth="1.4" />
          </g>

          {/* Right mallet paw (even hits) */}
          <g
            id="right-mallet-paw"
            key={`xy-r-${rightHitKey}`}
            className={rightHitKey > 0 ? 'anim-strike-right' : ''}
            style={{ transformOrigin: '87px 63px' }}
          >
            <circle cx="87" cy="64" r="5" fill="#1e293b" />
            <line x1="87" y1="64" x2="74" y2="74" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="73" cy="74.5" r="3.4" fill="#fde047" stroke="#78350f" strokeWidth="1.4" />
          </g>
        </g>
      );
    }

    case 'piano_melodica': {
      // Pineapple Bun Kid: alternating left & right hands pressing down + key highlight flash
      const activeKeyIndex = isHit
        ? isOddHit
          ? (leftHitKey - 1) % 3
          : 4 + ((rightHitKey - 1) % 3)
        : -1;
      const activeKeyX =
        activeKeyIndex >= 0 ? MELODICA_WHITE_KEYS[activeKeyIndex] : null;

      return (
        <g>
          {/* Bun head & body */}
          <g style={getHeadGlanceStyle(lookDirection, '60px 64px', 4, 2)}>
            <g
              key={`pm-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '60px 58px' }}
            >
              <ellipse cx="60" cy="61" rx="30" ry="22" fill="#fde68a" stroke="#92400e" strokeWidth="2.4" />
              <path d="M31 51 C31 26, 89 26, 89 51 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2.4" />
              <path
                d="M44 33 L54 46 M60 29 L70 46 M46 44 L68 33"
                stroke="#b45309"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
              />
              <rect x="49" y="21" width="22" height="10" rx="3" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
              <g style={getFaceShiftStyle(lookDirection, 2)}>
                <circle cx="49" cy="56" r="3" fill="#1e293b" />
                <circle cx="71" cy="56" r="3" fill="#1e293b" />
                <circle cx="50" cy="55" r="1" fill="#ffffff" />
                <circle cx="72" cy="55" r="1" fill="#ffffff" />
                <ellipse cx="42" cy="61" rx="3.4" ry="2" fill="#fb7185" opacity="0.65" />
                <ellipse cx="78" cy="61" rx="3.4" ry="2" fill="#fb7185" opacity="0.65" />
                <path d="M55 62 Q60 66 65 62" stroke="#78350f" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>

          {/* Blow tube */}
          <path d="M28 84 Q18 76 34 64" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" fill="none" />

          {/* Melodica keyboard */}
          <rect x="28" y="76" width="64" height="20" rx="5" fill="#0ea5e9" stroke="#0369a1" strokeWidth="2.2" />
          <rect x="33" y="80" width="54" height="12" rx="2" fill="#ffffff" stroke="#0369a1" strokeWidth="1.4" />
          {activeKeyX !== null && (
            <rect
              key={`pm-kf-${effectiveHit}`}
              x={activeKeyX + 0.5}
              y="80.5"
              width="6.8"
              height="11"
              rx="1"
              fill="#fde047"
              className="anim-bar-flash pointer-events-none"
            />
          )}
          {[40.7, 48.4, 56.1, 63.8, 71.5, 79.2].map((x) => (
            <line key={x} x1={x} y1="80" x2={x} y2="92" stroke="#94a3b8" strokeWidth="1" />
          ))}
          {[38.8, 46.5, 61.9, 69.6, 77.3].map((x) => (
            <rect key={x} x={x} y="80" width="3.8" height="7" rx="1" fill="#0f172a" />
          ))}

          {/* Left hand pressing keys on odd hits */}
          <g
            id="left-hand"
            key={`pm-l-${leftHitKey}`}
            className={leftHitKey > 0 ? 'anim-key-press' : ''}
            style={{ transformOrigin: '44px 77px' }}
          >
            <ellipse cx="44" cy="77" rx="5.5" ry="4" fill="#fde68a" stroke="#92400e" strokeWidth="1.8" />
          </g>

          {/* Right hand pressing keys on even hits */}
          <g
            id="right-hand"
            key={`pm-r-${rightHitKey}`}
            className={rightHitKey > 0 ? 'anim-key-press' : ''}
            style={{ transformOrigin: '76px 77px' }}
          >
            <ellipse cx="76" cy="77" rx="5.5" ry="4" fill="#fde68a" stroke="#92400e" strokeWidth="1.8" />
          </g>
        </g>
      );
    }

    case 'guzheng': {
      // Junk Boat Crane: plucking wing sweeps across strings + strings ripple + golden note sparkle
      return (
        <g>
          {/* Red HK Junk Boat sail crest */}
          <path d="M62 14 L84 26 L78 40 L60 36 Z" fill="#ea580c" stroke="#9a3412" strokeWidth="2" />
          <line x1="65" y1="24" x2="78" y2="27" stroke="#fed7aa" strokeWidth="1.4" />
          <line x1="63" y1="30" x2="76" y2="33" stroke="#fed7aa" strokeWidth="1.4" />

          {/* Crane body & head */}
          <ellipse cx="60" cy="75" rx="20" ry="16" fill="#ffffff" stroke="#334155" strokeWidth="2.2" />
          <path d="M46 68 C40 50, 44 34, 54 32" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" fill="none" />
          <path d="M46 68 C40 50, 44 34, 54 32" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <g style={getHeadGlanceStyle(lookDirection, '53px 32px')}>
            <g
              key={`gz-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '53px 32px' }}
            >
              <circle cx="53" cy="32" r="13" fill="#ffffff" stroke="#334155" strokeWidth="2.2" />
              <ellipse cx="54" cy="21" rx="6" ry="3.5" fill="#ef4444" />
              <polygon points="41,32 25,36 41,39" fill="#f59e0b" stroke="#92400e" strokeWidth="1.8" />
              <circle cx="51" cy="31" r="2.6" fill="#0f172a" />
              <circle cx="52" cy="30" r="0.8" fill="#ffffff" />
            </g>
          </g>

          {/* Horizontal Guzheng body */}
          <polygon points="22,78 98,74 102,94 18,96" fill="#c2410c" stroke="#7c2d12" strokeWidth="2.2" />

          {/* Rippling strings */}
          <g
            id="guzheng-strings"
            key={`gz-s-${effectiveHit}`}
            className={isHit ? 'anim-string-vibrate' : ''}
            style={{ transformOrigin: '60px 85px' }}
          >
            <line x1="24" y1="81" x2="96" y2="78" stroke="#fef3c7" strokeWidth="1.4" />
            <line x1="23" y1="85" x2="97" y2="82" stroke="#fef3c7" strokeWidth="1.4" />
            <line x1="22" y1="89" x2="98" y2="86" stroke="#fef3c7" strokeWidth="1.4" />
            <line x1="21" y1="93" x2="99" y2="90" stroke="#fef3c7" strokeWidth="1.4" />
            <polygon points="48,79 51,85 45,85" fill="#fde047" />
            <polygon points="62,82 65,88 59,88" fill="#fde047" />
            <polygon points="76,85 79,91 73,91" fill="#fde047" />
          </g>

          {/* Plucking wing sweeping across horizontal strings */}
          <g
            id="pluck-wing"
            key={`gz-w-${effectiveHit}`}
            className={isHit ? (isOddHit ? 'anim-sweep-right' : 'anim-sweep-left') : ''}
            style={{ transformOrigin: '60px 70px' }}
          >
            <path
              d="M49 66 Q61 63 67 80 Q56 82 49 72 Z"
              fill="#ffffff"
              stroke="#334155"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="65" cy="80" r="2.2" fill="#f59e0b" />
          </g>

          {/* Golden note sparkle */}
          {isHit && (
            <g
              key={`gz-n-${effectiveHit}`}
              className="anim-note-puff pointer-events-none"
              style={{ transformOrigin: '66px 75px' }}
            >
              <circle cx="67" cy="75" r="2.6" fill="#fbbf24" />
              <path d="M69.5 75 V66 L76 64" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M52 68 L54 64 L56 68 L54 72 Z" fill="#fde047" />
            </g>
          )}
        </g>
      );
    }

    case 'guitar_bass': {
      // Star Ferry Sailor: strumming arm sweeps across guitar strings + strings vibrate
      return (
        <g>
          {/* Sailor shirt body */}
          <path d="M36 92 C36 68, 84 68, 84 92 Z" fill="#ffffff" stroke="#0f766e" strokeWidth="2.3" />
          <path d="M40 72 H80 L72 82 H48 Z" fill="#0d9488" />

          {/* Head & Star Ferry cap */}
          <g style={getHeadGlanceStyle(lookDirection, '60px 52px')}>
            <g
              key={`gb-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '60px 50px' }}
            >
              <circle cx="60" cy="52" r="19" fill="#fed7aa" stroke="#7c2d12" strokeWidth="2.2" />
              <path d="M38 41 C40 24, 80 24, 82 41 Z" fill="#ffffff" stroke="#0f766e" strokeWidth="2.3" />
              <rect x="37" y="39" width="46" height="6" rx="3" fill="#0f766e" />
              <polygon
                points="60,27 62,32 67,32 63,35 64,40 60,37 56,40 57,35 53,32 58,32"
                fill="#facc15"
                stroke="#854d0e"
                strokeWidth="1"
              />
              <g style={getFaceShiftStyle(lookDirection)}>
                <circle cx="52" cy="52" r="2.8" fill="#1e293b" />
                <circle cx="68" cy="52" r="2.8" fill="#1e293b" />
                <ellipse cx="45" cy="57" rx="3" ry="1.8" fill="#fb7185" opacity="0.6" />
                <ellipse cx="75" cy="57" rx="3" ry="1.8" fill="#fb7185" opacity="0.6" />
                <path d="M54 59 Q60 64 66 59" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>

          {/* Guitar & vibrating strings (inner transform keeps CSS animations free) */}
          <g transform="rotate(-18 60 82)">
            <rect x="54" y="68" width="44" height="7" rx="2.5" fill="#78350f" stroke="#451a03" strokeWidth="1.8" />
            <ellipse cx="42" cy="76" rx="18" ry="13" fill="#14b8a6" stroke="#115e59" strokeWidth="2.4" />
            <circle cx="44" cy="76" r="5" fill="#451a03" stroke="#fde68a" strokeWidth="1.5" />
            <g
              id="guitar-strings"
              key={`gb-s-${effectiveHit}`}
              className={isHit ? 'anim-string-vibrate' : ''}
              style={{ transformOrigin: '66px 74px' }}
            >
              <line x1="42" y1="73" x2="94" y2="70" stroke="#e2e8f0" strokeWidth="1.4" />
              <line x1="42" y1="76" x2="94" y2="73" stroke="#e2e8f0" strokeWidth="1.4" />
              <line x1="42" y1="79" x2="94" y2="76" stroke="#e2e8f0" strokeWidth="1.4" />
            </g>
          </g>

          {/* Strumming arm sweeping across strings */}
          <g
            id="strum-arm"
            key={`gb-a-${effectiveHit}`}
            className={isHit ? (isOddHit ? 'anim-strum-down' : 'anim-strum-up') : ''}
            style={{ transformOrigin: '38px 66px' }}
          >
            <line x1="38" y1="68" x2="49" y2="78" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
            <line x1="38" y1="68" x2="49" y2="78" stroke="#0f766e" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="51" cy="79" r="4" fill="#fed7aa" stroke="#7c2d12" strokeWidth="1.6" />
          </g>
        </g>
      );
    }

    case 'erhu': {
      // Red Lantern Sparrow: bow arm slides horizontally back and forth across erhu strings
      return (
        <g>
          {/* Mini Hanging Red Lantern */}
          <line x1="22" y1="22" x2="22" y2="34" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="22" cy="43" rx="8" ry="10" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <rect x="18" y="32" width="8" height="3" fill="#facc15" />
          <rect x="18" y="52" width="8" height="3" fill="#facc15" />
          <line x1="22" y1="55" x2="22" y2="62" stroke="#f59e0b" strokeWidth="2" />

          {/* Sparrow body */}
          <ellipse cx="56" cy="68" rx="21" ry="19" fill="#a16207" stroke="#451a03" strokeWidth="2.3" />
          <ellipse cx="56" cy="72" rx="14" ry="12" fill="#fef3c7" />

          {/* Sparrow head */}
          <g style={getHeadGlanceStyle(lookDirection, '56px 42px')}>
            <g
              key={`er-h-${effectiveHit}`}
              className={isHit ? 'anim-head-bob' : ''}
              style={{ transformOrigin: '56px 42px' }}
            >
              <circle cx="56" cy="42" r="17.5" fill="#b45309" stroke="#451a03" strokeWidth="2.3" />
              <ellipse cx="56" cy="47" rx="12.5" ry="9.5" fill="#fef3c7" />
              <g style={getFaceShiftStyle(lookDirection)}>
                <circle cx="48" cy="42" r="2.7" fill="#0f172a" />
                <circle cx="64" cy="42" r="2.7" fill="#0f172a" />
                <circle cx="49" cy="41" r="0.9" fill="#ffffff" />
                <circle cx="65" cy="41" r="0.9" fill="#ffffff" />
                <ellipse cx="42" cy="47" rx="2.8" ry="1.8" fill="#fb7185" opacity="0.65" />
                <ellipse cx="70" cy="47" rx="2.8" ry="1.8" fill="#fb7185" opacity="0.65" />
                <polygon points="53,46 59,46 56,52" fill="#f59e0b" stroke="#78350f" strokeWidth="1.4" />
              </g>
            </g>
          </g>

          {/* Upright Erhu */}
          <rect x="76" y="34" width="5" height="52" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1.6" />
          <circle cx="83" cy="38" r="2.5" fill="#fde047" />
          <circle cx="83" cy="45" r="2.5" fill="#fde047" />
          <polygon points="71,78 86,78 89,89 68,89" fill="#be123c" stroke="#451a03" strokeWidth="2" />

          {/* Vibrating Erhu strings */}
          <g
            id="erhu-strings"
            key={`er-s-${effectiveHit}`}
            className={isHit ? 'anim-string-vibrate' : ''}
            style={{ transformOrigin: '79px 62px' }}
          >
            <line x1="77.5" y1="38" x2="77.5" y2="78" stroke="#fef3c7" strokeWidth="1.1" />
            <line x1="80" y1="45" x2="80" y2="78" stroke="#fef3c7" strokeWidth="1.1" />
          </g>

          {/* Bow arm sliding horizontally back & forth */}
          <g
            id="bow-arm"
            key={`er-b-${effectiveHit}`}
            className={isHit ? (isOddHit ? 'anim-bow-push' : 'anim-bow-pull') : ''}
            style={{ transformOrigin: '64px 72px' }}
          >
            <ellipse cx="60" cy="71" rx="7" ry="4.5" fill="#a16207" stroke="#451a03" strokeWidth="1.8" />
            <line x1="54" y1="73" x2="100" y2="69" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="55" y1="75" x2="99" y2="71.5" stroke="#fef3c7" strokeWidth="1.4" />
          </g>
        </g>
      );
    }

    case 'recorder': {
      // Pink Dolphin: holds recorder to mouth, tilts gently, animated musical-note puffs float out of tip
      return (
        <g>
          <g style={getHeadGlanceStyle(lookDirection, '56px 76px', 2.5, 1.5)}>
            <g
              id="dolphin-tilt"
              key={`rc-t-${effectiveHit}`}
              className={isHit ? (isOddHit ? 'anim-wind-tilt-a' : 'anim-wind-tilt-b') : ''}
              style={{ transformOrigin: '56px 76px' }}
            >
              <path d="M74 86 Q96 92 98 76 Q88 80 82 76 Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2.2" />
              <path d="M62 24 Q72 16 74 28 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />
              <path
                d="M32 62 C28 32, 74 24, 82 54 C87 72, 76 92, 54 92 C38 92, 34 78, 32 62 Z"
                fill="#fbcfe8"
                stroke="#9d174d"
                strokeWidth="2.4"
              />
              <ellipse cx="30" cy="60" rx="10" ry="6" fill="#fbcfe8" stroke="#9d174d" strokeWidth="2.2" />
              <g style={getHeadGlanceStyle(lookDirection, '54px 52px', 3, 3)}>
                <circle cx="46" cy="48" r="3" fill="#1e293b" />
                <circle cx="62" cy="48" r="3" fill="#1e293b" />
                <circle cx="47" cy="47" r="1" fill="#ffffff" />
                <circle cx="63" cy="47" r="1" fill="#ffffff" />
                <ellipse cx="42" cy="54" rx="3.2" ry="2" fill="#f43f5e" opacity="0.5" />
                <path d="M48 56 Q54 61 60 56" stroke="#9d174d" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>

              {/* Recorder held to mouth */}
              <g transform="rotate(24 44 68)">
                <rect x="33" y="64" width="52" height="8" rx="3" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
                <rect x="33" y="64" width="12" height="8" rx="2" fill="#f43f5e" stroke="#78350f" strokeWidth="1.6" />
                <circle cx="53" cy="68" r="1.4" fill="#78350f" />
                <circle cx="60" cy="68" r="1.4" fill="#78350f" />
                <circle cx="67" cy="68" r="1.4" fill="#78350f" />
                <circle cx="74" cy="68" r="1.4" fill="#78350f" />
              </g>

              {/* Flippers gripping recorder */}
              <ellipse cx="44" cy="70" rx="7" ry="4" fill="#f472b6" stroke="#9d174d" strokeWidth="1.8" />
              <ellipse cx="64" cy="74" rx="7" ry="4" fill="#f472b6" stroke="#9d174d" strokeWidth="1.8" />
            </g>
          </g>

          {/* Animated musical-note puffs floating out of recorder tip */}
          {isHit && (
            <g
              id="note-puffs"
              key={`rc-p-${effectiveHit}`}
              className="anim-note-puff pointer-events-none"
              style={{ transformOrigin: '83px 82px' }}
            >
              <circle cx="85" cy="82" r="3" fill="#f9a8d4" opacity="0.85" />
              <circle cx="91" cy="77" r="2.6" fill="#ec4899" />
              <path d="M93.5 77 V67 L100 65" stroke="#ec4899" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <circle cx="97" cy="86" r="1.8" fill="#fbbf24" />
            </g>
          )}
        </g>
      );
    }

    case 'dizi': {
      // Peak Monkey: holds bamboo flute sideways to mouth, tilts playfully, musical-note puffs float out
      return (
        <g>
          <g
            id="monkey-flute-tilt"
            key={`dz-t-${effectiveHit}`}
            className={isHit ? (isOddHit ? 'anim-wind-tilt-a' : 'anim-wind-tilt-b') : ''}
            style={{ transformOrigin: '60px 76px' }}
          >
            {/* Tail */}
            <path d="M80 84 Q102 82 98 64 Q94 56 88 62" stroke="#92400e" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* Body */}
            <ellipse cx="60" cy="76" rx="20" ry="18" fill="#b45309" stroke="#451a03" strokeWidth="2.3" />
            <ellipse cx="60" cy="77" rx="12" ry="12" fill="#fed7aa" />

            {/* Ears, Head, Cap & Face turning together */}
            <g style={getHeadGlanceStyle(lookDirection, '60px 48px', 4, 2)}>
              {/* Ears */}
              <circle cx="38" cy="44" r="9" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
              <circle cx="38" cy="44" r="5" fill="#fed7aa" />
              <circle cx="82" cy="44" r="9" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
              <circle cx="82" cy="44" r="5" fill="#fed7aa" />
              {/* Head */}
              <circle cx="60" cy="46" r="19" fill="#b45309" stroke="#451a03" strokeWidth="2.3" />
              <ellipse cx="60" cy="50" rx="14" ry="11" fill="#fed7aa" />
              {/* Peak Tram crimson cap */}
              <path d="M43 34 C45 21, 75 21, 77 34 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
              <rect x="41" y="32" width="38" height="5" rx="2.5" fill="#fde047" stroke="#7f1d1d" strokeWidth="1.4" />
              {/* Face */}
              <g style={getFaceShiftStyle(lookDirection)}>
                <circle cx="53" cy="46" r="2.8" fill="#0f172a" />
                <circle cx="67" cy="46" r="2.8" fill="#0f172a" />
                <circle cx="54" cy="45" r="0.9" fill="#ffffff" />
                <circle cx="68" cy="45" r="0.9" fill="#ffffff" />
                <circle cx="60" cy="54" r="2.2" fill="#78350f" />
              </g>
            </g>

            {/* Sideways Bamboo Dizi flute held to mouth */}
            <rect x="43" y="56" width="56" height="7" rx="3" fill="#84cc16" stroke="#365314" strokeWidth="2" />
            {[58, 65, 72, 79, 86].map((x) => (
              <circle key={x} cx={x} cy="59.5" r="1.4" fill="#365314" />
            ))}
            {/* Paws holding flute */}
            <circle cx="55" cy="63" r="4" fill="#fed7aa" stroke="#451a03" strokeWidth="1.6" />
            <circle cx="75" cy="63" r="4" fill="#fed7aa" stroke="#451a03" strokeWidth="1.6" />
            {/* Red Chinese knot tassel */}
            <line x1="95" y1="63" x2="95" y2="79" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" />
            <circle cx="95" cy="65" r="3" fill="#facc15" stroke="#be123c" strokeWidth="1.4" />
          </g>

          {/* Animated musical-note puffs floating out of flute end */}
          {isHit && (
            <g
              id="flute-note-puffs"
              key={`dz-p-${effectiveHit}`}
              className="anim-note-puff pointer-events-none"
              style={{ transformOrigin: '100px 59px' }}
            >
              <circle cx="101" cy="59" r="3" fill="#bef264" opacity="0.9" />
              <circle cx="106" cy="53" r="2.6" fill="#65a30d" />
              <path d="M108.5 53 V43 L115 41" stroke="#65a30d" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <circle cx="109" cy="64" r="1.8" fill="#fbbf24" />
            </g>
          )}
        </g>
      );
    }
  }
}

export function BandCharacterSvg({
  instrumentId,
  active = false,
  hitCount = 0,
  lookDirection = 'center',
  size = 96,
  className = '',
}: BandCharacterSvgProps) {
  const effectiveHit = hitCount > 0 ? hitCount : active ? 1 : 0;
  const leftHitKey = Math.ceil(effectiveHit / 2);
  const rightHitKey = Math.floor(effectiveHit / 2);
  const isOddHit = effectiveHit % 2 === 1;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="106" rx="28" ry="5" fill="rgba(15, 23, 42, 0.1)" />
      <CharacterArtwork
        id={instrumentId}
        effectiveHit={effectiveHit}
        leftHitKey={leftHitKey}
        rightHitKey={rightHitKey}
        isOddHit={isOddHit}
        lookDirection={lookDirection}
      />
    </svg>
  );
}
