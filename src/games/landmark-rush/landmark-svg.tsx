"use client";

import { useId } from "react";

interface LandmarkSvgProps {
  /** Opaque anti-cheat token ("l01".."l30") — atmospheric illuminated silhouettes */
  token: string;
  className?: string;
}

const SKY_PALETTES: Array<[string, string, string]> = [
  ["#161D35", "#2B2C52", "#F59E0B"],
  ["#0F2433", "#1A4054", "#26B5B0"],
  ["#24162E", "#4A2545", "#F97316"],
  ["#132238", "#1E3A5F", "#60A5FA"],
  ["#1E1B2E", "#3B2640", "#FBBF24"],
];

/**
 * Renders 30 atmospheric twilight-lit vector architectural silhouettes offline.
 */
export function LandmarkSvg({ token, className = "w-full h-full" }: LandmarkSvgProps) {
  const uid = useId().replace(/:/g, "");
  const idxNum = Math.max(0, (parseInt(token.slice(1), 10) || 1) - 1);
  const [skyTop, skyMid, glow] = SKY_PALETTES[idxNum % SKY_PALETTES.length];
  const sil = "#0B0E16";
  const rim = "rgba(255,255,255,0.22)";

  const renderArchitecture = () => {
    switch (token) {
      case "l01": // Eiffel Tower
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            <rect x="158.5" y="16" width="3" height="16" />
            <path d="M160,28 L167,92 L182,132 L212,172 H186 C180,146 140,146 134,172 H108 L138,132 L153,92 Z" />
            <rect x="132" y="128" width="56" height="7" rx="1" />
            <rect x="145" y="92" width="30" height="6" rx="1" />
            <rect x="152" y="54" width="16" height="4" rx="1" />
            {/* Open lattice cutout feel */}
            <polygon points="160,58 153,90 167,90" fill={glow} opacity="0.28" stroke="none" />
            <polygon points="160,99 144,126 176,126" fill={glow} opacity="0.22" stroke="none" />
          </g>
        );
      case "l02": // Pyramids of Giza
        return (
          <g>
            <polygon points="10,172 86,88 158,172" fill="#101521" />
            <polygon points="86,88 158,172 110,172" fill={glow} opacity="0.14" />
            <polygon points="78,172 178,52 276,172" fill={sil} stroke={rim} strokeWidth="0.8" />
            <polygon points="178,52 276,172 214,172" fill={glow} opacity="0.18" />
            <polygon points="214,172 268,108 314,172" fill="#0F1420" stroke={rim} strokeWidth="0.7" />
          </g>
        );
      case "l03": // Taj Mahal
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="52" y="158" width="216" height="14" />
            {/* 4 outer minarets */}
            {[62, 92, 228, 258].map((x, i) => {
              const h = i === 0 || i === 3 ? 72 : 56;
              return (
                <g key={x}>
                  <polygon points={`${x - 4},158 ${x + 4},158 ${x + 2.5},${158 - h} ${x - 2.5},${158 - h}`} />
                  <circle cx={x} cy={158 - h - 4} r="4" />
                  <line x1={x} y1={158 - h - 8} x2={x} y2={158 - h - 14} stroke={rim} strokeWidth="1.2" />
                </g>
              );
            })}
            {/* Main mausoleum body */}
            <rect x="104" y="108" width="112" height="50" />
            {/* Onion dome */}
            <path d="M160,46 C160,46 130,68 134,94 C136,102 142,106 142,108 H178 C178,106 184,102 186,94 C190,68 160,46 160,46 Z" />
            <line x1="160" y1="32" x2="160" y2="48" stroke={glow} strokeWidth="2" />
            {/* Flanking chhatri domes */}
            <path d="M122,82 C112,92 114,104 116,108 H128 C130,104 132,92 122,82 Z" />
            <path d="M198,82 C188,92 190,104 192,108 H204 C206,104 208,92 198,82 Z" />
            {/* Glowing center Iwan arch */}
            <path d="M144,158 V128 Q160,112 176,128 V158 Z" fill={glow} opacity="0.34" stroke="none" />
            {/* Reflection line */}
            <rect x="148" y="175" width="24" height="18" fill={glow} opacity="0.16" stroke="none" />
          </g>
        );
      case "l04": // Colosseum
        return (
          <g>
            {/* Broken terraced upper exterior wall */}
            <path
              d="M52,172 V84 Q52,72 64,72 H178 L188,96 H226 L236,114 H268 V172 Z"
              fill={sil}
              stroke={rim}
              strokeWidth="0.9"
            />
            {/* Glowing arched bays across 3 tiers */}
            {[0, 1, 2].map((row) =>
              Array.from({ length: 10 }, (_, col) => {
                const x = 64 + col * 20;
                const y = 148 - row * 24;
                if (row === 2 && col >= 6) return null;
                if (row === 1 && col >= 8) return null;
                return (
                  <path
                    key={`${row}_${col}`}
                    d={`M${x},${y + 18} V${y + 7} A6,6 0 0,1 ${x + 12},${y + 7} V${y + 18} Z`}
                    fill={glow}
                    opacity={0.34 - row * 0.05}
                  />
                );
              })
            )}
          </g>
        );
      case "l05": // Statue of Liberty
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {/* Pedestal */}
            <polygon points="122,172 198,172 188,144 132,144" />
            <rect x="136" y="128" width="48" height="16" />
            {/* Robed figure */}
            <path d="M142,128 L146,74 L138,68 L138,34 L144,34 L147,62 L156,64 L160,52 L166,64 L178,76 L176,128 Z" />
            {/* Tablet */}
            <rect x="171" y="74" width="12" height="18" rx="1" transform="rotate(-12 177 83)" />
            {/* Spiked crown */}
            {[-65, -42, -20, 0, 20, 42, 65].map((a) => (
              <line
                key={a}
                x1="160"
                y1="52"
                x2={160 + Math.sin((a * Math.PI) / 180) * 18}
                y2={52 - Math.cos((a * Math.PI) / 180) * 18}
                stroke={sil}
                strokeWidth="2.5"
              />
            ))}
            {/* Glowing torch flame */}
            <circle cx="141" cy="27" r="10" fill={glow} opacity="0.35" stroke="none" />
            <path d="M141,16 C135,23 137,31 141,34 C145,31 147,23 141,16 Z" fill={glow} stroke="none" />
          </g>
        );
      case "l06": // Sydney Opera House
        return (
          <g fill={sil} stroke={rim} strokeWidth="1">
            <polygon points="34,172 286,172 276,154 44,154" />
            {/* Iconic interlocking sail shells */}
            <path d="M50,154 C54,122 72,96 98,84 C92,112 96,138 110,154 Z" />
            <path d="M88,154 C94,108 122,68 158,52 C148,96 154,132 174,154 Z" />
            <path d="M138,154 C146,118 168,86 198,74 C190,108 194,134 210,154 Z" />
            <path d="M196,154 C202,126 220,100 244,90 C238,116 242,138 256,154 Z" />
            <path d="M242,154 C248,136 258,120 274,114 C270,132 272,144 278,154 Z" />
            {/* Harbor water glints */}
            <line x1="60" y1="180" x2="140" y2="180" stroke={glow} strokeWidth="2" opacity="0.28" />
            <line x1="170" y1="186" x2="250" y2="186" stroke={glow} strokeWidth="1.6" opacity="0.2" />
          </g>
        );
      case "l07": // Big Ben
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            <rect x="46" y="142" width="110" height="30" />
            <polygon points="46,142 54,126 62,142" />
            {/* Clock tower shaft */}
            <rect x="136" y="70" width="48" height="102" />
            {/* Stepped Gothic spire */}
            <polygon points="132,70 160,18 188,70" />
            <rect x="148" y="42" width="24" height="14" />
            <line x1="160" y1="8" x2="160" y2="20" stroke={glow} strokeWidth="2" />
            {/* Illuminated golden clock face */}
            <circle cx="160" cy="96" r="16" fill={glow} opacity="0.88" stroke="#111" strokeWidth="2" />
            <line x1="160" y1="96" x2="160" y2="85" stroke="#111" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="160" y1="96" x2="168" y2="96" stroke="#111" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case "l08": // Burj Khalifa
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.7">
            {/* Neighboring skyline scale context */}
            <rect x="52" y="136" width="24" height="36" opacity="0.7" />
            <rect x="84" y="146" width="20" height="26" opacity="0.65" />
            <rect x="220" y="138" width="22" height="34" opacity="0.7" />
            <rect x="250" y="148" width="24" height="24" opacity="0.65" />
            {/* Iconic stepped tapering spire */}
            <rect x="128" y="146" width="64" height="26" />
            <rect x="136" y="122" width="48" height="24" />
            <rect x="143" y="98" width="34" height="24" />
            <rect x="149" y="76" width="22" height="22" />
            <rect x="153" y="54" width="14" height="22" />
            <rect x="156" y="34" width="8" height="20" />
            <polygon points="158,34 160,8 162,34" />
            {/* Subtle vertical beacon lights */}
            <line x1="160" y1="18" x2="160" y2="170" stroke={glow} strokeWidth="1.2" opacity="0.45" strokeDasharray="3 5" />
          </g>
        );
      case "l09": // Mount Fuji
        return (
          <g>
            {/* Large warm glowing sun behind */}
            <circle cx="222" cy="64" r="30" fill={glow} opacity="0.52" />
            {/* Classic wide symmetrical cone */}
            <path
              d="M12,172 Q98,136 136,66 H184 Q222,136 308,172 Z"
              fill={sil}
              stroke={rim}
              strokeWidth="0.9"
            />
            {/* Iconic white snow cap */}
            <path
              d="M136,66 H184 L204,104 L186,96 L176,112 L160,98 L146,110 L134,96 L116,104 Z"
              fill="#F1F5F9"
              opacity="0.92"
            />
            {/* Floating mist band */}
            <rect x="30" y="150" width="260" height="8" rx="4" fill="#FFFFFF" opacity="0.09" />
          </g>
        );
      case "l10": // Borobudur Temple
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {/* Stepped mandala terraces */}
            <rect x="38" y="152" width="244" height="20" />
            <rect x="58" y="134" width="204" height="18" />
            <rect x="82" y="116" width="156" height="18" />
            <rect x="108" y="100" width="104" height="16" />
            {/* Iconic bell-shaped stupas lining the terraces */}
            {[72, 98, 222, 248].map((x) => (
              <g key={`b_${x}`}>
                <path d={`M${x - 9},134 C${x - 9},122 ${x - 4},118 ${x},114 C${x + 4},118 ${x + 9},122 ${x + 9},134 Z`} />
                <line x1={x} y1="114" x2={x} y2="107" stroke={rim} strokeWidth="1.4" />
              </g>
            ))}
            {[114, 134, 186, 206].map((x) => (
              <g key={`t_${x}`}>
                <path d={`M${x - 8},100 C${x - 8},88 ${x - 4},84 ${x},80 C${x + 4},84 ${x + 8},88 ${x + 8},100 Z`} />
                <line x1={x} y1="80" x2={x} y2="73" stroke={rim} strokeWidth="1.3" />
              </g>
            ))}
            {/* Grand Central Stupa */}
            <path d="M138,100 C138,74 148,60 160,52 C172,60 182,74 182,100 Z" />
            <rect x="157" y="34" width="6" height="20" />
          </g>
        );
      case "l11": // Monas (Jakarta)
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            {/* Base pedestal & cup (cawan) */}
            <rect x="92" y="160" width="136" height="12" />
            <polygon points="104,136 216,136 196,160 124,160" />
            {/* Slender obelisk shaft */}
            <polygon points="150,48 170,48 175,136 145,136" />
            {/* Observation deck */}
            <rect x="142" y="42" width="36" height="7" rx="1" />
            {/* Glowing gold flame crown */}
            <circle cx="160" cy="28" r="14" fill={glow} opacity="0.32" stroke="none" />
            <path d="M160,12 C151,22 153,36 160,42 C167,36 169,22 160,12 Z" fill="#FBBF24" stroke="none" />
          </g>
        );
      case "l12": // Petronas Twin Towers
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {[116, 204].map((cx) => (
              <g key={cx}>
                <rect x={cx - 19} y="92" width="38" height="80" />
                <rect x={cx - 16} y="68" width="32" height="24" />
                <rect x={cx - 12} y="48" width="24" height="20" />
                <polygon points={`${cx - 8},48 ${cx},14 ${cx + 8},48`} />
                <line x1={cx} y1="68" x2={cx} y2="168" stroke={glow} strokeWidth="1" opacity="0.35" strokeDasharray="3 4" />
              </g>
            ))}
            {/* Iconic double-deck Skybridge + diagonal struts */}
            <rect x="135" y="106" width="50" height="8" />
            <line x1="135" y1="130" x2="160" y2="114" stroke={sil} strokeWidth="3.5" />
            <line x1="185" y1="130" x2="160" y2="114" stroke={sil} strokeWidth="3.5" />
          </g>
        );
      case "l13": // Marina Bay Sands
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            {/* Three iconic sloping split towers */}
            {[86, 152, 218].map((x) => (
              <g key={x}>
                <polygon points={`${x},172 ${x + 14},172 ${x + 24},78 ${x + 14},78`} />
                <polygon points={`${x + 28},172 ${x + 16},172 ${x + 22},78 ${x + 32},78`} />
              </g>
            ))}
            {/* Sweeping ship-shaped cantilevered SkyPark */}
            <path d="M52,66 Q160,54 276,68 L266,82 H74 C60,82 52,74 52,66 Z" />
            <line x1="74" y1="72" x2="262" y2="72" stroke={glow} strokeWidth="1.8" opacity="0.55" />
          </g>
        );
      case "l14": // Leaning Tower of Pisa
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            <g transform="translate(160,172) rotate(11)">
              <rect x="-24" y="-128" width="48" height="128" />
              <rect x="-17" y="-148" width="34" height="20" />
              {/* 6 colonnade gallery stripes */}
              {[-22, -44, -66, -88, -110, -128].map((y) => (
                <g key={y}>
                  <rect x="-27" y={y} width="54" height="4" />
                  <line x1="-22" y1={y + 10} x2="22" y2={y + 10} stroke={glow} strokeWidth="2.5" opacity="0.32" strokeDasharray="4 4" />
                </g>
              ))}
            </g>
          </g>
        );
      case "l15": // Golden Gate Bridge
        return (
          <g>
            {/* Suspension deck */}
            <rect x="8" y="128" width="304" height="8" fill={sil} />
            {/* Twin Art Deco stepped towers */}
            {[96, 224].map((x) => (
              <g key={x} fill={sil} stroke={rim} strokeWidth="0.7">
                <rect x={x - 12} y="44" width="6" height="128" />
                <rect x={x + 6} y="44" width="6" height="128" />
                <rect x={x - 11} y="54" width="22" height="5" />
                <rect x={x - 11} y="76" width="22" height="5" />
                <rect x={x - 11} y="98" width="22" height="6" />
              </g>
            ))}
            {/* Sweeping parabolic main cables */}
            <path
              d="M8,126 Q56,114 96,46 Q160,148 224,46 Q264,114 312,126"
              fill="none"
              stroke={sil}
              strokeWidth="4.5"
            />
            {/* Vertical suspender cables */}
            {Array.from({ length: 15 }, (_, i) => {
              const x = 108 + i * 7.5;
              const t = (x - 160) / 64;
              const y = 46 + (1 - t * t) * 58;
              return <line key={i} x1={x} y1={y} x2={x} y2="128" stroke={sil} strokeWidth="1.2" opacity="0.85" />;
            })}
          </g>
        );
      case "l16": // Christ the Redeemer
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {/* Corcovado mountain peak */}
            <path d="M24,172 Q104,132 132,120 H188 Q216,132 296,172 Z" />
            {/* Pedestal */}
            <rect x="144" y="102" width="32" height="20" />
            {/* Outstretched iconic figure */}
            <path d="M148,102 L152,58 H96 V48 H151 L154,34 C154,28 166,28 166,34 L169,48 H224 V58 H168 L172,102 Z" />
            {/* Subtle halo behind head */}
            <circle cx="160" cy="40" r="24" fill="none" stroke={glow} strokeWidth="1.5" opacity="0.3" />
          </g>
        );
      case "l17": // Stonehenge
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="50" y="114" width="18" height="58" rx="2" />
            <rect x="78" y="108" width="19" height="64" rx="2" />
            <rect x="44" y="96" width="60" height="16" rx="3" />
            <rect x="118" y="88" width="22" height="84" rx="2" />
            <rect x="158" y="86" width="22" height="86" rx="2" />
            <rect x="112" y="72" width="76" height="18" rx="3" />
            <rect x="200" y="100" width="20" height="72" rx="2" />
            <rect x="234" y="106" width="19" height="66" rx="2" />
            <rect x="195" y="88" width="64" height="16" rx="3" />
            <rect x="266" y="124" width="14" height="48" rx="2" transform="rotate(8 273 148)" />
          </g>
        );
      case "l18": // Torii Gate (Miyajima)
        return (
          <g>
            {/* Upper curved kasagi lintel */}
            <path
              d="M52,56 Q160,72 268,56 L262,72 Q160,84 58,72 Z"
              fill={sil}
              stroke={rim}
              strokeWidth="0.9"
            />
            {/* Lower nuki beam */}
            <rect x="78" y="92" width="164" height="11" rx="2" fill={sil} />
            {/* Main vertical pillars + side support legs */}
            <rect x="108" y="70" width="16" height="102" fill={sil} />
            <rect x="196" y="70" width="16" height="102" fill={sil} />
            <rect x="88" y="114" width="9" height="58" fill={sil} />
            <rect x="223" y="114" width="9" height="58" fill={sil} />
            <rect x="82" y="122" width="46" height="6" fill={sil} />
            <rect x="192" y="122" width="46" height="6" fill={sil} />
            {/* Center plaque */}
            <rect x="152" y="74" width="16" height="22" fill={glow} opacity="0.45" />
            {/* Water shimmer */}
            <line x1="90" y1="180" x2="230" y2="180" stroke={glow} strokeWidth="2" opacity="0.25" />
          </g>
        );
      case "l19": // Angkor Wat (5 lotus towers)
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="34" y="148" width="252" height="24" />
            <rect x="64" y="128" width="192" height="20" />
            {[
              [62, 102, 22],
              [112, 74, 28],
              [160, 44, 34],
              [208, 74, 28],
              [258, 102, 22],
            ].map(([cx, topY, w], i) => (
              <path
                key={i}
                d={`M${cx - w / 2},132 L${cx - w * 0.36},${topY + 26} Q${cx},${topY - 6} ${cx + w * 0.36},${topY + 26} L${cx + w / 2},132 Z`}
              />
            ))}
            {/* Reflecting pool highlight */}
            <rect x="108" y="176" width="104" height="4" rx="2" fill={glow} opacity="0.25" stroke="none" />
          </g>
        );
      case "l20": // Chichen Itza
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {Array.from({ length: 8 }, (_, i) => {
              const w = 228 - i * 22;
              const y = 160 - i * 12;
              return <rect key={i} x={160 - w / 2} y={y} width={w} height="13" />;
            })}
            {/* Temple of Kukulcan atop */}
            <rect x="136" y="46" width="48" height="22" />
            <rect x="150" y="54" width="20" height="14" fill={glow} opacity="0.35" stroke="none" />
            {/* Central steep grand staircase */}
            <polygon points="142,68 178,68 192,172 128,172" fill="#141926" stroke={rim} strokeWidth="1" />
          </g>
        );
      case "l21": // Parthenon
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            <rect x="40" y="156" width="240" height="16" />
            <rect x="48" y="146" width="224" height="10" />
            {/* Iconic triangular pediment */}
            <polygon points="44,82 160,44 276,82" />
            <rect x="52" y="82" width="216" height="14" />
            {/* 8 Doric columns */}
            {Array.from({ length: 8 }, (_, i) => (
              <rect key={i} x={60 + i * 27} y="96" width="12" height="50" />
            ))}
          </g>
        );
      case "l22": // Brandenburg Gate
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="48" y="82" width="224" height="18" />
            <rect x="110" y="68" width="100" height="14" />
            {/* Quadriga chariot & horses silhouette */}
            <path d="M126,68 L134,44 L148,52 L160,36 L172,52 L186,44 L194,68 Z" />
            {/* 6 grand columns */}
            {Array.from({ length: 6 }, (_, i) => (
              <rect key={i} x={60 + i * 37.5} y="100" width="14" height="72" />
            ))}
            {/* Side gatehouses */}
            <rect x="26" y="124" width="28" height="48" />
            <rect x="266" y="124" width="28" height="48" />
          </g>
        );
      case "l23": // CN Tower
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="54" y="142" width="26" height="30" opacity="0.65" />
            <rect x="234" y="136" width="28" height="36" opacity="0.65" />
            {/* Tapered shaft */}
            <polygon points="154,68 166,68 176,172 144,172" />
            {/* Iconic SkyPod doughnut */}
            <ellipse cx="160" cy="68" rx="34" ry="11" />
            <rect x="136" y="64" width="48" height="6" fill={glow} opacity="0.55" stroke="none" />
            {/* Upper bulb + needle */}
            <ellipse cx="160" cy="44" rx="10" ry="6" />
            <polygon points="157,58 160,8 163,58" />
          </g>
        );
      case "l24": // Taipei 101
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <polygon points="128,172 192,172 182,146 138,146" />
            {/* 8 flared bamboo-box tiers */}
            {Array.from({ length: 7 }, (_, i) => {
              const y = 132 - i * 14;
              return (
                <polygon
                  key={i}
                  points={`136,${y} 184,${y} 177,${y + 14} 143,${y + 14}`}
                />
              );
            })}
            <rect x="148" y="34" width="24" height="14" />
            <polygon points="157,34 160,10 163,34" />
          </g>
        );
      case "l25": // Moai Statues
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            {/* Rolling volcanic hillside */}
            <path d="M0,172 Q120,148 320,164 V172 Z" />
            {[
              [90, 1.0, 0],
              [172, 1.22, -4],
              [246, 0.85, 4],
            ].map(([x, sc, rot], i) => (
              <g key={i} transform={`translate(${x},164) scale(${sc}) rotate(${rot})`}>
                <path d="M-20,0 L-18,-56 L-26,-60 L-16,-78 L16,-84 L24,-64 L16,-48 L22,-22 L12,-14 L18,0 Z" />
                {/* Deep brow & long stone nose highlight */}
                <path d="M-16,-56 L-2,-56 L-8,-32 L-16,-32" fill="none" stroke={glow} strokeWidth="1.4" opacity="0.38" />
              </g>
            ))}
          </g>
        );
      case "l26": // Arc de Triomphe
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            <path d="M72,172 V54 H248 V172 H198 V116 A38,38 0 0,0 122,116 V172 Z" />
            <rect x="64" y="48" width="192" height="11" />
            <rect x="68" y="78" width="184" height="7" fill={glow} opacity="0.22" stroke="none" />
            <rect x="86" y="108" width="22" height="36" fill={glow} opacity="0.16" stroke="none" />
            <rect x="212" y="108" width="22" height="36" fill={glow} opacity="0.16" stroke="none" />
          </g>
        );
      case "l27": // Great Wall of China
        return (
          <g>
            {/* Distant mountain ridges */}
            <path d="M0,172 L72,102 L148,144 L236,78 L320,136 V172 Z" fill="#121826" />
            {/* Winding fortified wall & watchtowers */}
            <path
              d="M0,152 Q80,104 144,126 T272,82 L320,104 V172 H0 Z"
              fill={sil}
              stroke={rim}
              strokeWidth="1"
            />
            {[
              [82, 92, 34],
              [192, 82, 36],
              [268, 56, 32],
            ].map(([x, y, w], i) => (
              <g key={i} fill={sil} stroke={rim} strokeWidth="0.9">
                <rect x={x} y={y} width={w} height="34" />
                <rect x={x - 3} y={y - 6} width={w + 6} height="7" />
                <rect x={x + w * 0.35} y={y + 10} width={w * 0.3} height="12" fill={glow} opacity="0.38" stroke="none" />
              </g>
            ))}
          </g>
        );
      case "l28": // Hagia Sophia
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            {/* 4 tall pencil minarets */}
            {[54, 86, 234, 266].map((x) => (
              <g key={x}>
                <rect x={x - 4} y="56" width="8" height="116" />
                <polygon points={`${x - 5},56 ${x},26 ${x + 5},56`} />
                <rect x={x - 6} y="82" width="12" height="4" />
              </g>
            ))}
            {/* Massive main hall & cascading semi-domes */}
            <rect x="86" y="114" width="148" height="58" />
            <path d="M98,116 A32,26 0 0,1 160,116" />
            <path d="M160,116 A32,26 0 0,1 222,116" />
            <path d="M114,106 A46,44 0 0,1 206,106 Z" />
            <line x1="160" y1="48" x2="160" y2="62" stroke={glow} strokeWidth="2" />
            {/* Tiny arched windows along drum of dome */}
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={122 + i * 11.5} y="98" width="5" height="9" rx="2" fill={glow} opacity="0.45" stroke="none" />
            ))}
          </g>
        );
      case "l29": // Space Needle
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.9">
            {/* Hourglass waist legs */}
            <path d="M132,172 Q154,116 146,72 H174 Q166,116 188,172 H174 Q160,126 146,172 Z" />
            <rect x="157" y="72" width="6" height="100" />
            {/* Iconic flying-saucer observation halo */}
            <ellipse cx="160" cy="64" rx="56" ry="12" />
            <ellipse cx="160" cy="56" rx="40" ry="8" />
            <rect x="122" y="61" width="76" height="5" rx="2" fill={glow} opacity="0.5" stroke="none" />
            <polygon points="157,48 160,14 163,48" />
          </g>
        );
      case "l30": // Sagrada Familia
        return (
          <g fill={sil} stroke={rim} strokeWidth="0.8">
            <rect x="78" y="128" width="164" height="44" />
            {/* Iconic cluster of Gaudí organic parabolic spires */}
            {[
              [96, 62, 18],
              [120, 44, 20],
              [160, 22, 28],
              [200, 44, 20],
              [224, 62, 18],
              [142, 54, 16],
              [178, 54, 16],
            ].map(([cx, topY, w], i) => (
              <g key={i}>
                <path d={`M${cx - w / 2},130 Q${cx - w * 0.25},${topY + 24} ${cx},${topY} Q${cx + w * 0.25},${topY + 24} ${cx + w / 2},130 Z`} />
                <circle cx={cx} cy={topY - 3} r="3" fill={glow} opacity="0.7" stroke="none" />
              </g>
            ))}
            {/* Triple cathedral portals */}
            <path d="M148,172 V146 Q160,132 172,146 V172 Z" fill={glow} opacity="0.35" stroke="none" />
          </g>
        );
      default:
        return <rect x="120" y="80" width="80" height="92" fill={sil} />;
    }
  };

  return (
    <div
      className={`rounded-2xl overflow-hidden shadow-[0_18px_44px_-12px_rgba(0,0,0,0.78)] ring-1 ring-white/15 select-none ${className}`}
    >
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label="World landmark silhouette puzzle"
      >
        <defs>
          <linearGradient id={`sky_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="72%" stopColor={skyMid} />
            <stop offset="100%" stopColor={glow} stopOpacity="0.45" />
          </linearGradient>
          <radialGradient id={`halo_${uid}`} cx="50%" cy="76%" r="54%">
            <stop offset="0%" stopColor={glow} stopOpacity="0.55" />
            <stop offset="100%" stopColor={glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill={`url(#sky_${uid})`} />
        <rect width="320" height="200" fill={`url(#halo_${uid})`} />
        {/* Crisp twinkling night stars */}
        {[
          [38, 28, 1.3],
          [82, 46, 1.0],
          [116, 22, 1.2],
          [208, 26, 1.4],
          [258, 42, 1.1],
          [286, 24, 1.2],
          [48, 66, 0.9],
          [274, 70, 0.9],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity="0.45" />
        ))}
        {/* Monument Silhouette */}
        {renderArchitecture()}
        {/* Ground plane */}
        <rect y="171" width="320" height="29" fill="#090C13" />
      </svg>
    </div>
  );
}
