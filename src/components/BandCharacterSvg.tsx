import type { InstrumentId } from '../types/band';

interface BandCharacterSvgProps {
  instrumentId: InstrumentId;
  active?: boolean;
  size?: number;
  className?: string;
}

function MusicalSparkles({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <g className="pointer-events-none">
      <g className="animate-note-sparkle">
        <circle cx="18" cy="22" r="3" fill="#f59e0b" />
        <path
          d="M21 22V10L29 8V18"
          stroke="#f59e0b"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="26" cy="19" r="3" fill="#f59e0b" />
      </g>
      <g
        className="animate-note-sparkle"
        style={{ animationDelay: '0.18s' }}
      >
        <circle cx="96" cy="20" r="3.2" fill="#f43f5e" />
        <path
          d="M99 20V8L106 11"
          stroke="#f43f5e"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <path
        d="M14 48L17 44L20 48L17 52Z"
        fill="#fbbf24"
        className="animate-note-sparkle"
      />
      <path
        d="M103 44L106 40L109 44L106 48Z"
        fill="#34d399"
        className="animate-note-sparkle"
      />
    </g>
  );
}

function CharacterArtwork({ id }: { id: InstrumentId }) {
  switch (id) {
    case 'woodblock':
      // Bauhinia Turtle playing wooden woodblock & mallet
      return (
        <g>
          {/* Feet & tail */}
          <ellipse cx="38" cy="96" rx="10" ry="6" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <ellipse cx="78" cy="96" rx="10" ry="6" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <path d="M84 82 Q96 84 94 74 Q86 76 82 78Z" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
          {/* Shell */}
          <path
            d="M28 84 C28 48, 86 48, 86 84 Z"
            fill="#d97706"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          <rect x="25" y="81" width="64" height="8" rx="4" fill="#fbbf24" stroke="#78350f" strokeWidth="2.2" />
          {/* HK Bauhinia emblem on shell */}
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
          <circle cx="32" cy="54" r="16" fill="#4ade80" stroke="#14532d" strokeWidth="2.4" />
          <circle cx="27" cy="50" r="2.5" fill="#1e293b" />
          <circle cx="37" cy="50" r="2.5" fill="#1e293b" />
          <circle cx="28" cy="49" r="0.8" fill="#ffffff" />
          <circle cx="38" cy="49" r="0.8" fill="#ffffff" />
          <ellipse cx="23" cy="55" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
          <path d="M28 57 Q32 61 36 57" stroke="#14532d" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Woodblock & Mallet */}
          <rect x="46" y="83" width="26" height="16" rx="6" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
          <line x1="50" y1="91" x2="68" y2="91" stroke="#451a03" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="76" y1="68" x2="61" y2="83" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
          <circle cx="60" cy="83" r="4" fill="#fef3c7" stroke="#78350f" strokeWidth="1.8" />
        </g>
      );

    case 'triangle_tambourine':
      // Tram Bell Buddy (HK green/cream double-decker Ding Ding tram)
      return (
        <g>
          {/* Trolley pole */}
          <line x1="60" y1="26" x2="72" y2="12" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="73" cy="12" r="2.5" fill="#f59e0b" />
          {/* Tram Body */}
          <rect x="30" y="26" width="60" height="68" rx="11" fill="#047857" stroke="#064e3b" strokeWidth="2.5" />
          <rect x="34" y="30" width="52" height="28" rx="7" fill="#fef3c7" stroke="#064e3b" strokeWidth="1.8" />
          {/* Destination sign */}
          <rect x="42" y="23" width="36" height="9" rx="4" fill="#0284c7" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="60" cy="27.5" r="2" fill="#fde047" />
          {/* Face in upper deck window */}
          <circle cx="49" cy="43" r="3" fill="#0f172a" />
          <circle cx="71" cy="43" r="3" fill="#0f172a" />
          <circle cx="50" cy="42" r="1" fill="#ffffff" />
          <circle cx="72" cy="42" r="1" fill="#ffffff" />
          <ellipse cx="42" cy="48" rx="3.2" ry="2" fill="#fda4af" />
          <ellipse cx="78" cy="48" rx="3.2" ry="2" fill="#fda4af" />
          <path d="M54 49 Q60 54 66 49" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Lower deck windows & headlight */}
          <rect x="38" y="63" width="18" height="14" rx="3" fill="#bae6fd" stroke="#064e3b" strokeWidth="1.6" />
          <rect x="64" y="63" width="18" height="14" rx="3" fill="#bae6fd" stroke="#064e3b" strokeWidth="1.6" />
          <circle cx="60" cy="85" r="4.5" fill="#fde047" stroke="#854d0e" strokeWidth="1.8" />
          {/* Wheels */}
          <circle cx="43" cy="96" r="6" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="77" cy="96" r="6" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          {/* Triangle in left hand */}
          <polygon points="18,62 30,82 10,82" fill="none" stroke="#cbd5e1" strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="25" y1="68" x2="34" y2="62" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
          {/* Tambourine in right hand */}
          <circle cx="96" cy="72" r="11" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
          <circle cx="96" cy="61" r="2.2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
          <circle cx="106" cy="72" r="2.2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
          <circle cx="96" cy="83" r="2.2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
        </g>
      );

    case 'chinese_drum':
      // Lion Dance Cub playing big red Chinese Drum
      return (
        <g>
          {/* Fluffy lion mane & ears */}
          <circle cx="34" cy="30" r="10" fill="#fde047" stroke="#991b1b" strokeWidth="2.2" />
          <circle cx="86" cy="30" r="10" fill="#fde047" stroke="#991b1b" strokeWidth="2.2" />
          <circle cx="60" cy="46" r="26" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.5" />
          {/* Golden forehead horn */}
          <path d="M55 24 L60 13 L65 24 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
          {/* Pom-pom eyebrows */}
          <circle cx="47" cy="37" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <circle cx="73" cy="37" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          {/* Face */}
          <ellipse cx="60" cy="52" rx="19" ry="14" fill="#fef3c7" />
          <circle cx="50" cy="48" r="3.4" fill="#0f172a" />
          <circle cx="70" cy="48" r="3.4" fill="#0f172a" />
          <circle cx="51" cy="46.8" r="1.1" fill="#ffffff" />
          <circle cx="71" cy="46.8" r="1.1" fill="#ffffff" />
          <ellipse cx="60" cy="53" rx="4.5" ry="3" fill="#ef4444" />
          <path d="M53 58 Q60 63 67 58" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Red & Gold Chinese Big Drum */}
          <ellipse cx="60" cy="86" rx="26" ry="15" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.5" />
          <ellipse cx="60" cy="76" rx="23" ry="8" fill="#fef3c7" stroke="#92400e" strokeWidth="2.2" />
          {/* Gold drum studs */}
          {[40, 50, 60, 70, 80].map((x) => (
            <circle key={x} cx={x} cy="88" r="2" fill="#facc15" />
          ))}
          {/* Drumsticks */}
          <line x1="28" y1="60" x2="50" y2="75" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="51" cy="75" r="3.5" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
          <line x1="92" y1="60" x2="70" y2="75" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="69" cy="75" r="3.5" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
        </g>
      );

    case 'xylophone':
      // Bamboo Panda playing rainbow xylophone
      return (
        <g>
          {/* Ears */}
          <circle cx="38" cy="27" r="9" fill="#1e293b" />
          <circle cx="82" cy="27" r="9" fill="#1e293b" />
          {/* Bamboo sprout */}
          <path d="M60 22 V13" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="66" cy="14" rx="6" ry="3" fill="#4ade80" stroke="#15803d" strokeWidth="1.4" transform="rotate(-20 66 14)" />
          {/* Body */}
          <ellipse cx="60" cy="73" rx="23" ry="18" fill="#ffffff" stroke="#1e293b" strokeWidth="2.4" />
          <path d="M40 68 Q60 76 80 68" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" fill="none" />
          {/* Head */}
          <circle cx="60" cy="45" r="22" fill="#ffffff" stroke="#1e293b" strokeWidth="2.4" />
          {/* Eye patches */}
          <ellipse cx="50" cy="44" rx="6" ry="7.5" fill="#1e293b" transform="rotate(-14 50 44)" />
          <ellipse cx="70" cy="44" rx="6" ry="7.5" fill="#1e293b" transform="rotate(14 70 44)" />
          <circle cx="51" cy="43" r="2.2" fill="#ffffff" />
          <circle cx="69" cy="43" r="2.2" fill="#ffffff" />
          <ellipse cx="60" cy="51" rx="3.5" ry="2.2" fill="#1e293b" />
          <path d="M55 56 Q60 60 65 56" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Xylophone bars */}
          <rect x="24" y="82" width="72" height="18" rx="5" fill="#92400e" stroke="#451a03" strokeWidth="2.2" />
          {[
            { x: 29, h: 14, c: '#ef4444' },
            { x: 40, h: 13, c: '#f59e0b' },
            { x: 51, h: 12, c: '#eab308' },
            { x: 62, h: 11, c: '#22c55e' },
            { x: 73, h: 10, c: '#38bdf8' },
            { x: 84, h: 9, c: '#a855f7' },
          ].map((bar) => (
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
          {/* Mallets */}
          <line x1="36" y1="68" x2="46" y2="83" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="46" cy="83" r="3" fill="#fde047" stroke="#78350f" strokeWidth="1.4" />
          <line x1="84" y1="68" x2="75" y2="83" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="75" cy="83" r="3" fill="#fde047" stroke="#78350f" strokeWidth="1.4" />
        </g>
      );

    case 'recorder':
      // HK Chinese White / Pink Dolphin playing Soprano Recorder
      return (
        <g>
          {/* Tail & fin */}
          <path d="M74 86 Q96 92 98 76 Q88 80 82 76 Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2.2" />
          <path d="M62 24 Q72 16 74 28 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />
          {/* Body */}
          <path
            d="M32 62 C28 32, 74 24, 82 54 C87 72, 76 92, 54 92 C38 92, 34 78, 32 62 Z"
            fill="#fbcfe8"
            stroke="#9d174d"
            strokeWidth="2.5"
          />
          {/* Cute snout */}
          <ellipse cx="30" cy="60" rx="10" ry="6" fill="#fbcfe8" stroke="#9d174d" strokeWidth="2.2" />
          {/* Eyes & blush */}
          <circle cx="46" cy="48" r="3" fill="#1e293b" />
          <circle cx="62" cy="48" r="3" fill="#1e293b" />
          <circle cx="47" cy="47" r="1" fill="#ffffff" />
          <circle cx="63" cy="47" r="1" fill="#ffffff" />
          <ellipse cx="42" cy="54" rx="3.2" ry="2" fill="#f43f5e" opacity="0.5" />
          <path d="M48 56 Q54 61 60 56" stroke="#9d174d" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Soprano Recorder */}
          <g transform="rotate(24 44 68)">
            <rect x="34" y="64" width="52" height="8" rx="3" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
            <rect x="34" y="64" width="12" height="8" rx="2" fill="#f43f5e" stroke="#78350f" strokeWidth="1.6" />
            <circle cx="54" cy="68" r="1.4" fill="#78350f" />
            <circle cx="61" cy="68" r="1.4" fill="#78350f" />
            <circle cx="68" cy="68" r="1.4" fill="#78350f" />
            <circle cx="75" cy="68" r="1.4" fill="#78350f" />
          </g>
          {/* Flippers */}
          <ellipse cx="44" cy="70" rx="7" ry="4" fill="#f472b6" stroke="#9d174d" strokeWidth="1.8" />
          <ellipse cx="64" cy="74" rx="7" ry="4" fill="#f472b6" stroke="#9d174d" strokeWidth="1.8" />
        </g>
      );

    case 'piano_melodica':
      // Pineapple Bun Kid (HK Bo Lo Bao) playing Melodica
      return (
        <g>
          {/* Bun Base */}
          <ellipse cx="60" cy="64" rx="30" ry="22" fill="#fde68a" stroke="#92400e" strokeWidth="2.4" />
          {/* Crispy Bo Lo crust */}
          <path
            d="M31 54 C31 28, 89 28, 89 54 Z"
            fill="#f59e0b"
            stroke="#92400e"
            strokeWidth="2.4"
          />
          {/* Criss-cross pineapple crust lines */}
          <path d="M44 35 L54 48 M60 31 L70 48 M46 46 L68 35" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
          {/* Melting butter pat hat */}
          <rect x="49" y="23" width="22" height="10" rx="3" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
          {/* Face */}
          <circle cx="49" cy="58" r="3" fill="#1e293b" />
          <circle cx="71" cy="58" r="3" fill="#1e293b" />
          <circle cx="50" cy="57" r="1" fill="#ffffff" />
          <circle cx="72" cy="57" r="1" fill="#ffffff" />
          <ellipse cx="42" cy="63" rx="3.4" ry="2" fill="#fb7185" opacity="0.65" />
          <ellipse cx="78" cy="63" rx="3.4" ry="2" fill="#fb7185" opacity="0.65" />
          <path d="M55 64 Q60 68 65 64" stroke="#78350f" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Melodica */}
          <rect x="28" y="75" width="64" height="20" rx="5" fill="#0ea5e9" stroke="#0369a1" strokeWidth="2.2" />
          <rect x="33" y="79" width="54" height="12" rx="2" fill="#ffffff" stroke="#0369a1" strokeWidth="1.4" />
          {[39, 46, 53, 60, 67, 74, 81].map((x) => (
            <line key={x} x1={x} y1="79" x2={x} y2="91" stroke="#94a3b8" strokeWidth="1" />
          ))}
          {[44, 51, 65, 72].map((x) => (
            <rect key={x} x={x} y="79" width="3.8" height="7" rx="1" fill="#0f172a" />
          ))}
          {/* Tube */}
          <path d="M28 83 Q18 76 34 65" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'guitar_bass':
      // Star Ferry Sailor strumming Guitar & Bass
      return (
        <g>
          {/* Sailor Shirt Body */}
          <path d="M36 92 C36 68, 84 68, 84 92 Z" fill="#ffffff" stroke="#0f766e" strokeWidth="2.4" />
          <path d="M40 72 H80 L72 82 H48 Z" fill="#0d9488" />
          {/* Head */}
          <circle cx="60" cy="52" r="19" fill="#fed7aa" stroke="#7c2d12" strokeWidth="2.2" />
          {/* Star Ferry Sailor Cap */}
          <path d="M38 41 C40 24, 80 24, 82 41 Z" fill="#ffffff" stroke="#0f766e" strokeWidth="2.4" />
          <rect x="37" y="39" width="46" height="6" rx="3" fill="#0f766e" />
          <polygon points="60,27 62,32 67,32 63,35 64,40 60,37 56,40 57,35 53,32 58,32" fill="#facc15" stroke="#854d0e" strokeWidth="1" />
          {/* Face */}
          <circle cx="52" cy="52" r="2.8" fill="#1e293b" />
          <circle cx="68" cy="52" r="2.8" fill="#1e293b" />
          <ellipse cx="45" cy="57" rx="3" ry="1.8" fill="#fb7185" opacity="0.6" />
          <ellipse cx="75" cy="57" rx="3" ry="1.8" fill="#fb7185" opacity="0.6" />
          <path d="M54 59 Q60 64 66 59" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Guitar/Bass tilted */}
          <g transform="rotate(-18 60 82)">
            <rect x="54" y="68" width="44" height="7" rx="2.5" fill="#78350f" stroke="#451a03" strokeWidth="1.8" />
            <ellipse cx="42" cy="76" rx="18" ry="13" fill="#14b8a6" stroke="#115e59" strokeWidth="2.4" />
            <circle cx="44" cy="76" r="5" fill="#451a03" stroke="#fde68a" strokeWidth="1.5" />
            <line x1="44" y1="73" x2="94" y2="70" stroke="#e2e8f0" strokeWidth="1.2" />
            <line x1="44" y1="76" x2="94" y2="73" stroke="#e2e8f0" strokeWidth="1.2" />
          </g>
        </g>
      );

    case 'guzheng':
      // Junk Boat Crane plucking Guzheng
      return (
        <g>
          {/* Red HK Junk Boat sail crest */}
          <path d="M62 14 L84 26 L78 40 L60 36 Z" fill="#ea580c" stroke="#9a3412" strokeWidth="2" />
          <line x1="65" y1="24" x2="78" y2="27" stroke="#fed7aa" strokeWidth="1.4" />
          <line x1="63" y1="30" x2="76" y2="33" stroke="#fed7aa" strokeWidth="1.4" />
          {/* Crane Neck & Body */}
          <ellipse cx="60" cy="76" rx="20" ry="16" fill="#ffffff" stroke="#334155" strokeWidth="2.2" />
          <path d="M46 68 C40 50, 44 34, 54 32" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" fill="none" />
          <path d="M46 68 C40 50, 44 34, 54 32" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="53" cy="32" r="13" fill="#ffffff" stroke="#334155" strokeWidth="2.2" />
          {/* Red crane crown */}
          <ellipse cx="54" cy="21" rx="6" ry="3.5" fill="#ef4444" />
          {/* Beak & Eye */}
          <polygon points="41,32 25,36 41,39" fill="#f59e0b" stroke="#92400e" strokeWidth="1.8" />
          <circle cx="51" cy="31" r="2.6" fill="#0f172a" />
          <circle cx="52" cy="30" r="0.8" fill="#ffffff" />
          {/* Guzheng */}
          <polygon points="22,78 98,74 102,94 18,96" fill="#c2410c" stroke="#7c2d12" strokeWidth="2.2" />
          <line x1="24" y1="81" x2="96" y2="78" stroke="#fef3c7" strokeWidth="1.3" />
          <line x1="23" y1="85" x2="97" y2="82" stroke="#fef3c7" strokeWidth="1.3" />
          <line x1="22" y1="89" x2="98" y2="86" stroke="#fef3c7" strokeWidth="1.3" />
          <line x1="21" y1="93" x2="99" y2="90" stroke="#fef3c7" strokeWidth="1.3" />
          {/* Guzheng bridges */}
          <polygon points="48,79 51,85 45,85" fill="#fde047" />
          <polygon points="62,82 65,88 59,88" fill="#fde047" />
          <polygon points="76,85 79,91 73,91" fill="#fde047" />
        </g>
      );

    case 'erhu':
      // Red Lantern Sparrow bowing Erhu
      return (
        <g>
          {/* Mini Hanging Red Lantern */}
          <line x1="24" y1="22" x2="24" y2="34" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="24" cy="43" rx="8" ry="10" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <rect x="20" y="32" width="8" height="3" fill="#facc15" />
          <rect x="20" y="52" width="8" height="3" fill="#facc15" />
          <line x1="24" y1="55" x2="24" y2="62" stroke="#f59e0b" strokeWidth="2" />
          {/* Sparrow Body */}
          <ellipse cx="62" cy="68" rx="22" ry="20" fill="#a16207" stroke="#451a03" strokeWidth="2.4" />
          <ellipse cx="62" cy="72" rx="15" ry="13" fill="#fef3c7" />
          {/* Head */}
          <circle cx="62" cy="42" r="18" fill="#b45309" stroke="#451a03" strokeWidth="2.4" />
          <ellipse cx="62" cy="47" rx="13" ry="10" fill="#fef3c7" />
          {/* Eyes & Beak */}
          <circle cx="54" cy="42" r="2.8" fill="#0f172a" />
          <circle cx="70" cy="42" r="2.8" fill="#0f172a" />
          <circle cx="55" cy="41" r="0.9" fill="#ffffff" />
          <circle cx="71" cy="41" r="0.9" fill="#ffffff" />
          <ellipse cx="48" cy="47" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
          <ellipse cx="76" cy="47" rx="3" ry="1.8" fill="#fb7185" opacity="0.65" />
          <polygon points="59,46 65,46 62,52" fill="#f59e0b" stroke="#78350f" strokeWidth="1.4" />
          {/* Erhu */}
          <rect x="78" y="34" width="5" height="52" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1.6" />
          <circle cx="84" cy="38" r="2.5" fill="#fde047" />
          <circle cx="84" cy="45" r="2.5" fill="#fde047" />
          <polygon points="73,78 88,78 91,89 70,89" fill="#be123c" stroke="#451a03" strokeWidth="2" />
          {/* Bow */}
          <line x1="48" y1="76" x2="100" y2="70" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="50" y1="78" x2="99" y2="73" stroke="#fef3c7" strokeWidth="1.4" />
        </g>
      );

    case 'dizi':
      // Peak Monkey playing Bamboo Flute with red tassel
      return (
        <g>
          {/* Tail */}
          <path d="M80 84 Q102 82 98 64 Q94 56 88 62" stroke="#92400e" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Ears */}
          <circle cx="38" cy="44" r="9" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
          <circle cx="38" cy="44" r="5" fill="#fed7aa" />
          <circle cx="82" cy="44" r="9" fill="#b45309" stroke="#451a03" strokeWidth="2.2" />
          <circle cx="82" cy="44" r="5" fill="#fed7aa" />
          {/* Body */}
          <ellipse cx="60" cy="76" rx="20" ry="18" fill="#b45309" stroke="#451a03" strokeWidth="2.4" />
          <ellipse cx="60" cy="77" rx="12" ry="12" fill="#fed7aa" />
          {/* Head */}
          <circle cx="60" cy="46" r="19" fill="#b45309" stroke="#451a03" strokeWidth="2.4" />
          <ellipse cx="60" cy="50" rx="14" ry="11" fill="#fed7aa" />
          {/* Peak Tram crimson cap */}
          <path d="M43 34 C45 21, 75 21, 77 34 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <rect x="41" y="32" width="38" height="5" rx="2.5" fill="#fde047" stroke="#7f1d1d" strokeWidth="1.4" />
          {/* Face */}
          <circle cx="53" cy="46" r="2.8" fill="#0f172a" />
          <circle cx="67" cy="46" r="2.8" fill="#0f172a" />
          <circle cx="54" cy="45" r="0.9" fill="#ffffff" />
          <circle cx="68" cy="45" r="0.9" fill="#ffffff" />
          <path d="M55 55 Q60 59 65 55" stroke="#451a03" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Bamboo Dizi Flute */}
          <rect x="40" y="61" width="58" height="7" rx="3" fill="#84cc16" stroke="#365314" strokeWidth="2" />
          {[56, 63, 70, 77, 84].map((x) => (
            <circle key={x} cx={x} cy="64.5" r="1.4" fill="#365314" />
          ))}
          {/* Red Chinese knot tassel */}
          <line x1="94" y1="68" x2="94" y2="83" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" />
          <circle cx="94" cy="70" r="3" fill="#facc15" stroke="#be123c" strokeWidth="1.4" />
        </g>
      );
  }
}

export function BandCharacterSvg({
  instrumentId,
  active = false,
  size = 84,
  className = '',
}: BandCharacterSvgProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ellipse
        cx="60"
        cy="106"
        rx="28"
        ry="5.5"
        fill="rgba(15, 23, 42, 0.16)"
      />
      <g className={active ? 'animate-band-bounce origin-bottom' : 'origin-bottom'}>
        <CharacterArtwork id={instrumentId} />
      </g>
      <MusicalSparkles active={active} />
    </svg>
  );
}
