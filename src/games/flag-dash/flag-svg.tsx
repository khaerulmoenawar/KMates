"use client";

import { useId } from "react";

interface FlagSvgProps {
  /** Opaque anti-cheat token ("f01".."f64") — intentionally contains zero country names */
  token: string;
  className?: string;
}

function starPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  startAngleDeg = -90
): string {
  const coords: string[] = [];
  const step = Math.PI / points;
  const start = (startAngleDeg * Math.PI) / 180;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = start + i * step;
    coords.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return coords.join(" ");
}

function UnionJackGroup({ clipId }: { clipId: string }) {
  return (
    <g clipPath={`url(#${clipId})`}>
      <rect width="300" height="200" fill="#012169" />
      {/* St. Andrew white diagonal saltire */}
      <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="40" />
      {/* St. Patrick counterchanged red diagonals */}
      <polygon points="0,0 16,0 150,89 150,100" fill="#C8102E" />
      <polygon points="300,0 300,11 166,100 150,100" fill="#C8102E" />
      <polygon points="0,200 0,189 134,100 150,100" fill="#C8102E" />
      <polygon points="300,200 284,200 150,111 150,100" fill="#C8102E" />
      {/* St. George white fimbriation & red cross */}
      <path d="M150,0 V200 M0,100 H300" stroke="#FFFFFF" strokeWidth="66" />
      <path d="M150,0 V200 M0,100 H300" stroke="#C8102E" strokeWidth="40" />
    </g>
  );
}

/**
 * Renders 64 crisp, geometrically accurate 3:2 vector national flags offline
 * with zero external image requests and zero answer strings in DOM attributes.
 */
export function FlagSvg({ token, className = "w-full h-full" }: FlagSvgProps) {
  const uid = useId().replace(/:/g, "");
  const frameClip = `fg_${uid}`;
  const subClip = `fs_${uid}`;

  const renderFlagBody = () => {
    switch (token) {
      case "f01": // Japan
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <circle cx="150" cy="100" r="60" fill="#BC002D" />
          </>
        );
      case "f02": // Indonesia
        return (
          <>
            <rect width="300" height="100" fill="#CE1126" />
            <rect y="100" width="300" height="100" fill="#FFFFFF" />
          </>
        );
      case "f03": // Poland
        return (
          <>
            <rect width="300" height="100" fill="#FFFFFF" />
            <rect y="100" width="300" height="100" fill="#DC143C" />
          </>
        );
      case "f04": // France
        return (
          <>
            <rect width="100" height="200" fill="#002395" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#ED2939" />
          </>
        );
      case "f05": // Italy
        return (
          <>
            <rect width="100" height="200" fill="#009246" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#CE2B37" />
          </>
        );
      case "f06": // Germany
        return (
          <>
            <rect width="300" height="66.67" fill="#111111" />
            <rect y="66.67" width="300" height="66.67" fill="#DD0000" />
            <rect y="133.33" width="300" height="66.67" fill="#FFCE00" />
          </>
        );
      case "f07": // Netherlands
        return (
          <>
            <rect width="300" height="66.67" fill="#AE1C28" />
            <rect y="66.67" width="300" height="66.67" fill="#FFFFFF" />
            <rect y="133.33" width="300" height="66.67" fill="#21468B" />
          </>
        );
      case "f08": // Belgium
        return (
          <>
            <rect width="100" height="200" fill="#111111" />
            <rect x="100" width="100" height="200" fill="#FAE042" />
            <rect x="200" width="100" height="200" fill="#ED2939" />
          </>
        );
      case "f09": // Ireland
        return (
          <>
            <rect width="100" height="200" fill="#169B62" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#FF883E" />
          </>
        );
      case "f10": // Ivory Coast
        return (
          <>
            <rect width="100" height="200" fill="#F77F00" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#009E60" />
          </>
        );
      case "f11": // Austria
        return (
          <>
            <rect width="300" height="66.67" fill="#ED2939" />
            <rect y="66.67" width="300" height="66.67" fill="#FFFFFF" />
            <rect y="133.33" width="300" height="66.67" fill="#ED2939" />
          </>
        );
      case "f12": // Hungary
        return (
          <>
            <rect width="300" height="66.67" fill="#CD2A3E" />
            <rect y="66.67" width="300" height="66.67" fill="#FFFFFF" />
            <rect y="133.33" width="300" height="66.67" fill="#436F4D" />
          </>
        );
      case "f13": // Russia
        return (
          <>
            <rect width="300" height="66.67" fill="#FFFFFF" />
            <rect y="66.67" width="300" height="66.67" fill="#0039A6" />
            <rect y="133.33" width="300" height="66.67" fill="#D52B1E" />
          </>
        );
      case "f14": // Ukraine
        return (
          <>
            <rect width="300" height="100" fill="#0057B7" />
            <rect y="100" width="300" height="100" fill="#FFD700" />
          </>
        );
      case "f15": // Bulgaria
        return (
          <>
            <rect width="300" height="66.67" fill="#FFFFFF" />
            <rect y="66.67" width="300" height="66.67" fill="#00966E" />
            <rect y="133.33" width="300" height="66.67" fill="#D62612" />
          </>
        );
      case "f16": // Romania
        return (
          <>
            <rect width="100" height="200" fill="#002B7F" />
            <rect x="100" width="100" height="200" fill="#FCD116" />
            <rect x="200" width="100" height="200" fill="#CE1126" />
          </>
        );
      case "f17": // Sweden
        return (
          <>
            <rect width="300" height="200" fill="#006AA7" />
            <rect x="93" width="38" height="200" fill="#FECC02" />
            <rect y="81" width="300" height="38" fill="#FECC02" />
          </>
        );
      case "f18": // Norway
        return (
          <>
            <rect width="300" height="200" fill="#BA0C2F" />
            <rect x="82" width="48" height="200" fill="#FFFFFF" />
            <rect y="76" width="300" height="48" fill="#FFFFFF" />
            <rect x="94" width="24" height="200" fill="#00205B" />
            <rect y="88" width="300" height="24" fill="#00205B" />
          </>
        );
      case "f19": // Denmark
        return (
          <>
            <rect width="300" height="200" fill="#C8102E" />
            <rect x="95" width="30" height="200" fill="#FFFFFF" />
            <rect y="85" width="300" height="30" fill="#FFFFFF" />
          </>
        );
      case "f20": // Finland
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <rect x="86" width="46" height="200" fill="#003580" />
            <rect y="77" width="300" height="46" fill="#003580" />
          </>
        );
      case "f21": // Iceland
        return (
          <>
            <rect width="300" height="200" fill="#02529C" />
            <rect x="84" width="44" height="200" fill="#FFFFFF" />
            <rect y="78" width="300" height="44" fill="#FFFFFF" />
            <rect x="95" width="22" height="200" fill="#DC1E35" />
            <rect y="89" width="300" height="22" fill="#DC1E35" />
          </>
        );
      case "f22": // Switzerland
        return (
          <>
            <rect width="300" height="200" fill="#DA291C" />
            <rect x="131" y="38" width="38" height="124" fill="#FFFFFF" />
            <rect x="88" y="81" width="124" height="38" fill="#FFFFFF" />
          </>
        );
      case "f23": // United Kingdom
        return <UnionJackGroup clipId={frameClip} />;
      case "f24": {
        // United States (13 stripes + 50 stars)
        const sh = 200 / 13;
        const stars: Array<{ x: number; y: number }> = [];
        const cw = 128;
        const ch = sh * 7;
        for (let row = 0; row < 9; row++) {
          const isSix = row % 2 === 0;
          const cols = isSix ? 6 : 5;
          const y = ((row + 1) / 10) * ch;
          for (let col = 0; col < cols; col++) {
            const x = isSix
              ? ((col + 0.5) / 6) * (cw - 8) + 4
              : ((col + 1) / 6) * (cw - 8) + 4;
            stars.push({ x, y });
          }
        }
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            {Array.from({ length: 7 }, (_, i) => (
              <rect
                key={i}
                y={i * 2 * sh}
                width="300"
                height={sh}
                fill="#B22234"
              />
            ))}
            <rect width={cw} height={ch} fill="#3C3B6E" />
            {stars.map((s, idx) => (
              <polygon
                key={idx}
                points={starPoints(s.x, s.y, 4.1, 1.65)}
                fill="#FFFFFF"
              />
            ))}
          </>
        );
      }
      case "f25": // Canada (11-point maple leaf)
        return (
          <>
            <rect width="75" height="200" fill="#D80621" />
            <rect x="75" width="150" height="200" fill="#FFFFFF" />
            <rect x="225" width="75" height="200" fill="#D80621" />
            <path
              d="M150 32 L139 54 L126 48 L131 80 L112 67 L107 79 L91 74 L98 99 L88 106 L116 127 L111 139 L146 134 L145 168 L155 168 L154 134 L189 139 L184 127 L212 106 L202 99 L209 74 L193 79 L188 67 L169 80 L174 48 L161 54 Z"
              fill="#D80621"
            />
          </>
        );
      case "f26": // Brazil
        return (
          <>
            <rect width="300" height="200" fill="#009C3B" />
            <polygon points="150,24 272,100 150,176 28,100" fill="#FFDF00" />
            <defs>
              <clipPath id={subClip}>
                <circle cx="150" cy="100" r="46" />
              </clipPath>
            </defs>
            <circle cx="150" cy="100" r="46" fill="#002776" />
            <g clipPath={`url(#${subClip})`}>
              <path
                d="M96,95 Q152,70 206,112"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="10"
              />
              {/* Representative white constellation stars (no motto text spoiler) */}
              {[
                [154, 72, 2.2],
                [122, 108, 2.1],
                [135, 118, 2.4],
                [149, 122, 2.3],
                [149, 107, 1.9],
                [142, 114, 1.8],
                [156, 114, 1.8],
                [168, 124, 2.2],
                [179, 117, 1.9],
                [150, 134, 1.7],
                [128, 126, 1.7],
              ].map(([cx, cy, r], i) => (
                <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" />
              ))}
            </g>
          </>
        );
      case "f27": // Argentina
        return (
          <>
            <rect width="300" height="66.67" fill="#74ACDF" />
            <rect y="66.67" width="300" height="66.67" fill="#FFFFFF" />
            <rect y="133.33" width="300" height="66.67" fill="#74ACDF" />
            <polygon
              points={starPoints(150, 100, 26, 13, 16)}
              fill="#F6B40E"
              stroke="#85340A"
              strokeWidth="0.7"
            />
            <circle
              cx="150"
              cy="100"
              r="11.5"
              fill="#F6B40E"
              stroke="#85340A"
              strokeWidth="1"
            />
          </>
        );
      case "f28": // Colombia
        return (
          <>
            <rect width="300" height="100" fill="#FCD116" />
            <rect y="100" width="300" height="50" fill="#003893" />
            <rect y="150" width="300" height="50" fill="#CE1126" />
          </>
        );
      case "f29": // Peru
        return (
          <>
            <rect width="100" height="200" fill="#D91023" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#D91023" />
          </>
        );
      case "f30": // Chile
        return (
          <>
            <rect width="300" height="100" fill="#FFFFFF" />
            <rect y="100" width="300" height="100" fill="#D52B1E" />
            <rect width="100" height="100" fill="#0039A6" />
            <polygon points={starPoints(50, 50, 27, 10.5)} fill="#FFFFFF" />
          </>
        );
      case "f31": // Cuba
        return (
          <>
            <rect width="300" height="40" fill="#002A8F" />
            <rect y="40" width="300" height="40" fill="#FFFFFF" />
            <rect y="80" width="300" height="40" fill="#002A8F" />
            <rect y="120" width="300" height="40" fill="#FFFFFF" />
            <rect y="160" width="300" height="40" fill="#002A8F" />
            <polygon points="0,0 135,100 0,200" fill="#CF142B" />
            <polygon points={starPoints(46, 100, 25, 9.8)} fill="#FFFFFF" />
          </>
        );
      case "f32": // Jamaica
        return (
          <>
            <rect width="300" height="200" fill="#009B3A" />
            <polygon points="0,0 150,100 0,200" fill="#111111" />
            <polygon points="300,0 150,100 300,200" fill="#111111" />
            <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FED100" strokeWidth="30" />
          </>
        );
      case "f33": // South Africa
        return (
          <>
            <rect width="300" height="100" fill="#E03C31" />
            <rect y="100" width="300" height="100" fill="#001489" />
            <path
              d="M0,0 L142,100 L0,200 M130,100 L300,100"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="62"
              strokeLinejoin="miter"
            />
            <path
              d="M0,0 L142,100 L0,200 M130,100 L300,100"
              fill="none"
              stroke="#007749"
              strokeWidth="38"
              strokeLinejoin="miter"
            />
            <polygon points="0,24 108,100 0,176" fill="#FFB81C" />
            <polygon points="0,42 82,100 0,158" fill="#111111" />
          </>
        );
      case "f34": {
        // South Korea (Taegeuk + 4 exact trigrams: Geon, Ri, Gam, Gon)
        const renderTrigram = (
          cx: number,
          cy: number,
          angleDeg: number,
          broken: [boolean, boolean, boolean]
        ) => (
          <g transform={`translate(${cx},${cy}) rotate(${angleDeg})`}>
            {broken.map((isBroken, row) => {
              const y = (row - 1) * 11;
              return isBroken ? (
                <g key={row}>
                  <rect x="-22" y={y - 3.3} width="20" height="6.6" fill="#111111" />
                  <rect x="2" y={y - 3.3} width="20" height="6.6" fill="#111111" />
                </g>
              ) : (
                <rect key={row} x="-22" y={y - 3.3} width="44" height="6.6" fill="#111111" />
              );
            })}
          </g>
        );
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <g transform="translate(150,100) rotate(33.7)">
              <circle r="48" fill="#CD2E3A" />
              <path d="M-48,0 A48,48 0 0,0 48,0 Z" fill="#0047A0" />
              <circle cx="-24" cy="0" r="24" fill="#CD2E3A" />
              <circle cx="24" cy="0" r="24" fill="#0047A0" />
            </g>
            {/* Top-left: Geon (3 solid) */}
            {renderTrigram(82, 54, -33.7, [false, false, false])}
            {/* Bottom-right: Gon (3 broken) */}
            {renderTrigram(218, 146, -33.7, [true, true, true])}
            {/* Top-right: Gam (broken, solid, broken) */}
            {renderTrigram(218, 54, 33.7, [true, false, true])}
            {/* Bottom-left: Ri (solid, broken, solid) */}
            {renderTrigram(82, 146, 33.7, [false, true, false])}
          </>
        );
      }
      case "f35": // China
        return (
          <>
            <rect width="300" height="200" fill="#DE2910" />
            <polygon points={starPoints(50, 50, 29, 11.2)} fill="#FFDE00" />
            <polygon points={starPoints(100, 22, 9.5, 3.7, 5, 22)} fill="#FFDE00" />
            <polygon points={starPoints(120, 42, 9.5, 3.7, 5, 45)} fill="#FFDE00" />
            <polygon points={starPoints(120, 70, 9.5, 3.7, 5, -18)} fill="#FFDE00" />
            <polygon points={starPoints(100, 90, 9.5, 3.7, 5, 10)} fill="#FFDE00" />
          </>
        );
      case "f36": // Vietnam
        return (
          <>
            <rect width="300" height="200" fill="#DA251D" />
            <polygon points={starPoints(150, 100, 56, 21.5)} fill="#FFCD00" />
          </>
        );
      case "f37": // Thailand
        return (
          <>
            <rect width="300" height="33.33" fill="#A51931" />
            <rect y="33.33" width="300" height="33.33" fill="#F4F5F8" />
            <rect y="66.67" width="300" height="66.67" fill="#2D2A4A" />
            <rect y="133.33" width="300" height="33.33" fill="#F4F5F8" />
            <rect y="166.67" width="300" height="33.33" fill="#A51931" />
          </>
        );
      case "f38": {
        // Singapore
        const stars = Array.from({ length: 5 }, (_, i) => {
          const a = ((-90 + i * 72) * Math.PI) / 180;
          return { x: 89 + Math.cos(a) * 19, y: 50 + Math.sin(a) * 19 };
        });
        return (
          <>
            <rect width="300" height="100" fill="#EF3340" />
            <rect y="100" width="300" height="100" fill="#FFFFFF" />
            <circle cx="62" cy="50" r="32" fill="#FFFFFF" />
            <circle cx="74" cy="50" r="29" fill="#EF3340" />
            {stars.map((s, i) => (
              <polygon key={i} points={starPoints(s.x, s.y, 7.2, 2.8)} fill="#FFFFFF" />
            ))}
          </>
        );
      }
      case "f39": {
        // Malaysia (14 stripes, blue canton, crescent + 14-point star)
        const sh = 200 / 14;
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} y={i * 2 * sh} width="300" height={sh} fill="#CC0001" />
            ))}
            <rect width="150" height={sh * 8} fill="#010066" />
            <circle cx="66" cy={sh * 4} r="36" fill="#FFCC00" />
            <circle cx="76" cy={sh * 4} r="31" fill="#010066" />
            <polygon
              points={starPoints(102, sh * 4, 24, 11, 14)}
              fill="#FFCC00"
            />
          </>
        );
      }
      case "f40": // Philippines
        return (
          <>
            <rect width="300" height="100" fill="#0038A8" />
            <rect y="100" width="300" height="100" fill="#CE1126" />
            <polygon points="0,0 148,100 0,200" fill="#FFFFFF" />
            {/* 8-ray golden sun */}
            <g transform="translate(52,100)">
              {Array.from({ length: 8 }, (_, i) => (
                <polygon
                  key={i}
                  points="-4.2,-12 0,-32 4.2,-12"
                  fill="#FCD116"
                  transform={`rotate(${i * 45})`}
                />
              ))}
              <circle r="16" fill="#FCD116" />
            </g>
            <polygon points={starPoints(18, 28, 9.5, 3.7)} fill="#FCD116" />
            <polygon points={starPoints(18, 172, 9.5, 3.7)} fill="#FCD116" />
            <polygon points={starPoints(122, 100, 9.5, 3.7)} fill="#FCD116" />
          </>
        );
      case "f41": // India (24-spoke Ashoka Chakra)
        return (
          <>
            <rect width="300" height="66.67" fill="#FF9933" />
            <rect y="66.67" width="300" height="66.67" fill="#FFFFFF" />
            <rect y="133.33" width="300" height="66.67" fill="#138808" />
            <g transform="translate(150,100)">
              <circle r="25" fill="none" stroke="#000080" strokeWidth="3.2" />
              <circle r="4.2" fill="#000080" />
              {Array.from({ length: 24 }, (_, i) => (
                <line
                  key={i}
                  x1="0"
                  y1="-4"
                  x2="0"
                  y2="-24"
                  stroke="#000080"
                  strokeWidth="1.2"
                  transform={`rotate(${i * 15})`}
                />
              ))}
            </g>
          </>
        );
      case "f42": // Bangladesh
        return (
          <>
            <rect width="300" height="200" fill="#006A4E" />
            <circle cx="135" cy="100" r="60" fill="#F42A41" />
          </>
        );
      case "f43": // Pakistan
        return (
          <>
            <rect width="75" height="200" fill="#FFFFFF" />
            <rect x="75" width="225" height="200" fill="#01411C" />
            <g transform="translate(187,100) rotate(-35)">
              <circle cx="0" cy="0" r="52" fill="#FFFFFF" />
              <circle cx="14" cy="-8" r="46" fill="#01411C" />
              <polygon points={starPoints(28, -16, 17, 6.8)} fill="#FFFFFF" />
            </g>
          </>
        );
      case "f44": // Turkey
        return (
          <>
            <rect width="300" height="200" fill="#E30A17" />
            <circle cx="110" cy="100" r="50" fill="#FFFFFF" />
            <circle cx="123" cy="100" r="40" fill="#E30A17" />
            <polygon points={starPoints(173, 100, 24, 9.2, 5, 180)} fill="#FFFFFF" />
          </>
        );
      case "f45": {
        // Greece (9 stripes + cross canton)
        const sh = 200 / 9;
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            {Array.from({ length: 5 }, (_, i) => (
              <rect key={i} y={i * 2 * sh} width="300" height={sh} fill="#0D5EAF" />
            ))}
            <rect width={sh * 5} height={sh * 5} fill="#0D5EAF" />
            <rect x={sh * 2} width={sh} height={sh * 5} fill="#FFFFFF" />
            <rect y={sh * 2} width={sh * 5} height={sh} fill="#FFFFFF" />
          </>
        );
      }
      case "f46": // Czechia
        return (
          <>
            <rect width="300" height="100" fill="#FFFFFF" />
            <rect y="100" width="300" height="100" fill="#D7141A" />
            <polygon points="0,0 150,100 0,200" fill="#11457E" />
          </>
        );
      case "f47": // Nigeria
        return (
          <>
            <rect width="100" height="200" fill="#008751" />
            <rect x="100" width="100" height="200" fill="#FFFFFF" />
            <rect x="200" width="100" height="200" fill="#008751" />
          </>
        );
      case "f48": // Ghana
        return (
          <>
            <rect width="300" height="66.67" fill="#CE1126" />
            <rect y="66.67" width="300" height="66.67" fill="#FCD116" />
            <rect y="133.33" width="300" height="66.67" fill="#006B3F" />
            <polygon points={starPoints(150, 102, 29, 11.2)} fill="#111111" />
          </>
        );
      case "f49": // Senegal
        return (
          <>
            <rect width="100" height="200" fill="#00853F" />
            <rect x="100" width="100" height="200" fill="#FDEF42" />
            <rect x="200" width="100" height="200" fill="#E31B23" />
            <polygon points={starPoints(150, 100, 31, 12)} fill="#00853F" />
          </>
        );
      case "f50": {
        // Morocco (emerald pentagram stroke on deep red)
        const r = 42;
        const pts = [0, 2, 4, 1, 3].map((k) => {
          const a = ((-90 + k * 72) * Math.PI) / 180;
          return `${(150 + Math.cos(a) * r).toFixed(2)},${(100 + Math.sin(a) * r).toFixed(2)}`;
        });
        return (
          <>
            <rect width="300" height="200" fill="#C1272D" />
            <polygon
              points={pts.join(" ")}
              fill="none"
              stroke="#006233"
              strokeWidth="8.5"
              strokeLinejoin="miter"
            />
          </>
        );
      }
      case "f51": // Tunisia
        return (
          <>
            <rect width="300" height="200" fill="#E70013" />
            <circle cx="150" cy="100" r="50" fill="#FFFFFF" />
            <circle cx="150" cy="100" r="36" fill="#E70013" />
            <circle cx="159" cy="100" r="29" fill="#FFFFFF" />
            <polygon points={starPoints(166, 100, 18, 7, 5, 180)} fill="#E70013" />
          </>
        );
      case "f52": // Algeria
        return (
          <>
            <rect width="150" height="200" fill="#006233" />
            <rect x="150" width="150" height="200" fill="#FFFFFF" />
            <defs>
              <mask id={subClip}>
                <rect width="300" height="200" fill="white" />
                <circle cx="161" cy="100" r="40" fill="black" />
              </mask>
            </defs>
            <circle cx="150" cy="100" r="50" fill="#D21034" mask={`url(#${subClip})`} />
            <polygon points={starPoints(171, 100, 22, 8.5, 5, 180)} fill="#D21034" />
          </>
        );
      case "f53": // UAE
        return (
          <>
            <rect x="75" width="225" height="66.67" fill="#00732F" />
            <rect x="75" y="66.67" width="225" height="66.67" fill="#FFFFFF" />
            <rect x="75" y="133.33" width="225" height="66.67" fill="#111111" />
            <rect width="75" height="200" fill="#FF0000" />
          </>
        );
      case "f54": {
        // Qatar (9 serrated points, maroon)
        const teeth = 9;
        const step = 200 / teeth;
        let d = "M0,0 H82 ";
        for (let i = 0; i < teeth; i++) {
          d += `L108,${(i * step + step / 2).toFixed(2)} L82,${((i + 1) * step).toFixed(2)} `;
        }
        d += "H0 Z";
        return (
          <>
            <rect width="300" height="200" fill="#8A1538" />
            <path d={d} fill="#FFFFFF" />
          </>
        );
      }
      case "f55": // Israel
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <rect y="18" width="300" height="26" fill="#0038B8" />
            <rect y="156" width="300" height="26" fill="#0038B8" />
            <polygon
              points="150,58 186,121 114,121"
              fill="none"
              stroke="#0038B8"
              strokeWidth="6.5"
            />
            <polygon
              points="150,142 186,79 114,79"
              fill="none"
              stroke="#0038B8"
              strokeWidth="6.5"
            />
          </>
        );
      case "f56": // Seychelles
        return (
          <>
            <rect width="300" height="200" fill="#007A3D" />
            <polygon points="0,200 300,66.67 300,133.33" fill="#FFFFFF" />
            <polygon points="0,200 200,0 300,0 300,66.67" fill="#D62828" />
            <polygon points="0,200 100,0 200,0" fill="#FCD856" />
            <polygon points="0,200 0,0 100,0" fill="#003F87" />
          </>
        );
      case "f57": // Palau
        return (
          <>
            <rect width="300" height="200" fill="#0085CA" />
            <circle cx="132" cy="100" r="58" fill="#FFD100" />
          </>
        );
      case "f58": // Greenland
        return (
          <>
            <rect width="300" height="100" fill="#FFFFFF" />
            <rect y="100" width="300" height="100" fill="#D00C33" />
            <path d="M56,100 A58,58 0 0,1 172,100 Z" fill="#D00C33" />
            <path d="M56,100 A58,58 0 0,0 172,100 Z" fill="#FFFFFF" />
          </>
        );
      case "f59": // Panama
        return (
          <>
            <rect width="150" height="100" fill="#FFFFFF" />
            <rect x="150" width="150" height="100" fill="#D21034" />
            <rect y="100" width="150" height="100" fill="#005293" />
            <rect x="150" y="100" width="150" height="100" fill="#FFFFFF" />
            <polygon points={starPoints(75, 50, 24, 9.2)} fill="#005293" />
            <polygon points={starPoints(225, 150, 24, 9.2)} fill="#D21034" />
          </>
        );
      case "f60": // Trinidad & Tobago
        return (
          <>
            <rect width="300" height="200" fill="#DA1A35" />
            <polygon points="0,0 78,0 300,200 222,200" fill="#FFFFFF" />
            <polygon points="15,0 63,0 285,200 237,200" fill="#111111" />
          </>
        );
      case "f61": // Laos
        return (
          <>
            <rect width="300" height="50" fill="#CE1126" />
            <rect y="50" width="300" height="100" fill="#002868" />
            <rect y="150" width="300" height="50" fill="#CE1126" />
            <circle cx="150" cy="100" r="39" fill="#FFFFFF" />
          </>
        );
      case "f62": // Australia
        return (
          <>
            <rect width="300" height="200" fill="#00008B" />
            <defs>
              <clipPath id={subClip}>
                <rect width="300" height="200" />
              </clipPath>
            </defs>
            <g transform="scale(0.5)">
              <UnionJackGroup clipId={subClip} />
            </g>
            {/* 7-point Commonwealth Star */}
            <polygon points={starPoints(75, 150, 28, 12.5, 7)} fill="#FFFFFF" />
            {/* Southern Cross (4 x 7-point + 1 x 5-point Epsilon) */}
            <polygon points={starPoints(225, 36, 13, 5.8, 7)} fill="#FFFFFF" />
            <polygon points={starPoints(189, 86, 13, 5.8, 7)} fill="#FFFFFF" />
            <polygon points={starPoints(258, 75, 13, 5.8, 7)} fill="#FFFFFF" />
            <polygon points={starPoints(225, 162, 13, 5.8, 7)} fill="#FFFFFF" />
            <polygon points={starPoints(242, 108, 7.2, 3, 5)} fill="#FFFFFF" />
          </>
        );
      case "f63": // New Zealand
        return (
          <>
            <rect width="300" height="200" fill="#00247D" />
            <defs>
              <clipPath id={subClip}>
                <rect width="300" height="200" />
              </clipPath>
            </defs>
            <g transform="scale(0.5)">
              <UnionJackGroup clipId={subClip} />
            </g>
            {[
              [224, 38, 13.5],
              [190, 84, 12.5],
              [256, 76, 11.5],
              [224, 160, 15],
            ].map(([cx, cy, r], i) => (
              <polygon
                key={i}
                points={starPoints(cx, cy, r, r * 0.4, 5)}
                fill="#CC142B"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinejoin="miter"
              />
            ))}
          </>
        );
      case "f64": {
        // Bahrain (5 serrated points, bright red)
        const teeth = 5;
        const step = 200 / teeth;
        let d = "M0,0 H76 ";
        for (let i = 0; i < teeth; i++) {
          d += `L118,${(i * step + step / 2).toFixed(2)} L76,${((i + 1) * step).toFixed(2)} `;
        }
        d += "H0 Z";
        return (
          <>
            <rect width="300" height="200" fill="#CE1126" />
            <path d={d} fill="#FFFFFF" />
          </>
        );
      }
      default:
        return <rect width="300" height="200" fill="#1c202c" />;
    }
  };

  return (
    <div
      className={`rounded-2xl overflow-hidden shadow-[0_18px_42px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/20 bg-[#0D0F14] select-none ${className}`}
    >
      <svg
        viewBox="0 0 300 200"
        className="w-full h-full block"
        role="img"
        aria-label="National flag puzzle"
      >
        <defs>
          <clipPath id={frameClip}>
            <rect width="300" height="200" />
          </clipPath>
          <linearGradient id={`sheen_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.11" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.0" />
            <stop offset="72%" stopColor="#000000" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${frameClip})`}>
          {renderFlagBody()}
          {/* Subtle woven-cloth specular sheen for tactile tabletop polish */}
          <rect width="300" height="200" fill={`url(#sheen_${uid})`} />
        </g>
      </svg>
    </div>
  );
}
