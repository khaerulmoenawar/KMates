"use client";

import { useId } from "react";

interface CrestSvgProps {
  /** Opaque anti-cheat token ("c01".."c40") — strictly wordless crests with no club names */
  token: string;
  className?: string;
}

function starPts(cx: number, cy: number, r: number, ir = r * 0.4): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * (Math.PI / 180);
    const rad = i % 2 === 0 ? r : ir;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return pts.join(" ");
}

function RoyalCrown({
  x = 100,
  y = 32,
  scale = 1,
  fill = "#F2C037",
  accent = "#C8102E",
}: {
  x?: number;
  y?: number;
  scale?: number;
  fill?: string;
  accent?: string;
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <path
        d="M-30,10 L-36,-12 L-16,-2 L0,-20 L16,-2 L36,-12 L30,10 Z"
        fill={fill}
        stroke="#7A5600"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="-28" y="8" width="56" height="8" rx="3" fill={fill} stroke="#7A5600" strokeWidth="1.6" />
      <circle cx="0" cy="-22" r="3.5" fill={fill} />
      <circle cx="-18" cy="-8" r="3" fill={accent} />
      <circle cx="0" cy="-4" r="3.5" fill={accent} />
      <circle cx="18" cy="-8" r="3" fill={accent} />
      <circle cx="-36" cy="-14" r="2.8" fill={fill} />
      <circle cx="36" cy="-14" r="2.8" fill={fill} />
    </g>
  );
}

function MiniBall({ cx = 100, cy = 148, r = 13 }: { cx?: number; cy?: number; r?: number }) {
  return (
    <g transform={`translate(${cx},${cy})`}>
      <circle r={r} fill="#F5F2EB" stroke="#1A1D24" strokeWidth="2" />
      <polygon points={starPts(0, 0, r * 0.44, r * 0.44)} fill="#1A1D24" />
      <path
        d={`M0,${-r * 0.44} V${-r} M${r * 0.42},${-r * 0.14} L${r * 0.95},${-r * 0.3} M${-r * 0.42},${-r * 0.14} L${-r * 0.95},${-r * 0.3} M${r * 0.26},${r * 0.36} L${r * 0.6},${r * 0.8} M${-r * 0.26},${r * 0.36} L${-r * 0.6},${r * 0.8}`}
        stroke="#1A1D24"
        strokeWidth="1.4"
      />
    </g>
  );
}

const CLASSIC_SHIELD =
  "M34,38 H166 V122 C166,166 132,190 100,204 C68,190 34,166 34,122 Z";

const POINTED_SHIELD =
  "M36,42 Q100,28 164,42 V120 C164,164 128,188 100,204 C72,188 36,164 36,120 Z";

/**
 * Minimalist, wordless custom vector football/soccer club crests.
 * Zero club name letters inside badges so players guess by iconic heraldry & colors!
 */
export function CrestSvg({ token, className = "w-full h-full" }: CrestSvgProps) {
  const uid = useId().replace(/:/g, "");
  const clip = `cc_${uid}`;

  const renderCrest = () => {
    switch (token) {
      case "c01": // Real Madrid
        return (
          <>
            <RoyalCrown x={100} y={40} scale={1.08} fill="#F5BE2E" accent="#C8102E" />
            <defs>
              <clipPath id={clip}>
                <circle cx="100" cy="126" r="64" />
              </clipPath>
            </defs>
            <circle cx="100" cy="126" r="71" fill="#F5BE2E" stroke="#8C6708" strokeWidth="2.5" />
            <circle cx="100" cy="126" r="64" fill="#FFFFFF" />
            <g clipPath={`url(#${clip})`}>
              <polygon points="18,162 150,52 182,86 50,196" fill="#00529F" />
              <polygon points="24,168 156,58 176,80 44,190" fill="#512DA8" opacity="0.55" />
            </g>
            {/* Geometric royal gold filigree rings (wordless) */}
            <circle cx="100" cy="126" r="36" fill="none" stroke="#F5BE2E" strokeWidth="10" />
            <circle cx="100" cy="126" r="22" fill="none" stroke="#00529F" strokeWidth="5" />
            <circle cx="100" cy="126" r="64" fill="none" stroke="#F5BE2E" strokeWidth="4" />
          </>
        );
      case "c02": {
        // FC Barcelona (pot-shaped crest)
        const barcaPath =
          "M32,46 Q68,54 100,34 Q132,54 168,46 Q160,82 172,110 C172,158 140,186 100,202 C60,186 28,158 28,110 Q40,82 32,46 Z";
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={barcaPath} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              {/* Top left St George Cross */}
              <rect x="20" y="20" width="80" height="84" fill="#FFFFFF" />
              <rect x="52" y="20" width="18" height="84" fill="#DB0030" />
              <rect x="20" y="57" width="80" height="18" fill="#DB0030" />
              {/* Top right Catalan Senyera */}
              <rect x="100" y="20" width="80" height="84" fill="#FFED02" />
              {[108, 126, 144, 162].map((x) => (
                <rect key={x} x={x} y="20" width="9" height="84" fill="#DB0030" />
              ))}
              {/* Middle gold band (wordless) */}
              <rect x="20" y="98" width="160" height="24" fill="#EDBB00" />
              {/* Lower Blaugrana stripes */}
              <rect x="20" y="122" width="160" height="90" fill="#004D98" />
              {[44, 88, 132].map((x) => (
                <rect key={x} x={x} y="122" width="24" height="90" fill="#A50044" />
              ))}
              {/* Divider strokes */}
              <line x1="100" y1="20" x2="100" y2="98" stroke="#181733" strokeWidth="4" />
              <line x1="20" y1="98" x2="180" y2="98" stroke="#181733" strokeWidth="4" />
              <line x1="20" y1="122" x2="180" y2="122" stroke="#181733" strokeWidth="4" />
            </g>
            <MiniBall cx={100} cy={156} r={17} />
            <path d={barcaPath} fill="none" stroke="#EDBB00" strokeWidth="7" strokeLinejoin="round" />
            <path d={barcaPath} fill="none" stroke="#181733" strokeWidth="2.5" strokeLinejoin="round" />
          </>
        );
      }
      case "c03": // Manchester United
        return (
          <>
            <path
              d="M32,48 Q100,22 168,48 L156,158 Q100,206 44,158 Z"
              fill="#FBE122"
              stroke="#DA291C"
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <path
              d="M52,66 H148 V138 C148,166 124,182 100,190 C76,182 52,166 52,138 Z"
              fill="#DA291C"
              stroke="#1A1A1A"
              strokeWidth="3"
            />
            {/* Ship upper bay */}
            <rect x="54" y="68" width="92" height="36" fill="#FBE122" />
            <path d="M68,96 Q100,104 132,96 L124,88 H76 Z" fill="#1A1A1A" />
            <polygon points="86,88 86,72 100,82" fill="#DA291C" />
            <polygon points="103,88 103,70 118,82" fill="#DA291C" />
            <line x1="54" y1="104" x2="146" y2="104" stroke="#1A1A1A" strokeWidth="3" />
            {/* Iconic golden trident motif */}
            <path
              d="M100,174 V118 M80,122 V136 Q100,148 120,136 V122 M80,122 L76,129 M120,122 L124,129 M100,114 L95,123 H105 Z"
              fill="none"
              stroke="#FBE122"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Top/Bottom curved ribbons (wordless) */}
            <path d="M32,48 Q100,22 168,48" fill="none" stroke="#DA291C" strokeWidth="14" strokeLinecap="round" />
            <circle cx="64" cy="40" r="4" fill="#FBE122" />
            <circle cx="136" cy="40" r="4" fill="#FBE122" />
          </>
        );
      case "c04": // Manchester City
        return (
          <>
            <circle cx="100" cy="112" r="78" fill="#6CABDD" stroke="#1C2C5B" strokeWidth="4" />
            <circle cx="100" cy="112" r="64" fill="#FFFFFF" />
            <circle cx="100" cy="112" r="50" fill="#6CABDD" stroke="#1C2C5B" strokeWidth="2.5" />
            <defs>
              <clipPath id={clip}>
                <path d="M64,74 H136 V122 C136,144 118,158 100,166 C82,158 64,144 64,122 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="60" y="70" width="80" height="42" fill="#6CABDD" />
              {/* Gold sailing ship */}
              <path d="M74,104 H126 L120,111 H80 Z" fill="#D4AF37" />
              <polygon points="84,102 84,84 97,98" fill="#D4AF37" />
              <polygon points="99,102 99,80 114,98" fill="#D4AF37" />
              <rect x="60" y="112" width="80" height="58" fill="#1C2C5B" />
              {/* Three diagonal white river stripes */}
              <path d="M56,162 L114,106 M76,172 L136,112 M96,178 L148,126" stroke="#6CABDD" strokeWidth="9" />
            </g>
            {/* Lancashire red rose */}
            <circle cx="100" cy="136" r="12" fill="#D71920" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="100" cy="136" r="4.5" fill="#F2C037" />
            <path
              d="M64,74 H136 V122 C136,144 118,158 100,166 C82,158 64,144 64,122 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.5"
            />
          </>
        );
      case "c05": // Liverpool
        return (
          <>
            {/* Twin gold Shankly flames */}
            <path d="M30,152 V92 M170,152 V92" stroke="#00B2A9" strokeWidth="7" strokeLinecap="round" />
            <path d="M30,86 C20,74 28,58 30,52 C38,62 40,76 30,86 Z" fill="#F6EB61" stroke="#C8102E" strokeWidth="2" />
            <path d="M170,86 C160,74 168,58 170,52 C178,62 180,76 170,86 Z" fill="#F6EB61" stroke="#C8102E" strokeWidth="2" />
            {/* Inner shield */}
            <path
              d="M46,54 Q100,26 154,54 V134 C154,170 126,192 100,204 C74,192 46,170 46,134 Z"
              fill="#C8102E"
              stroke="#00B2A9"
              strokeWidth="6"
            />
            <path d="M48,68 Q100,46 152,68" fill="none" stroke="#F6EB61" strokeWidth="4" />
            {/* Stylized Liver Bird silhouette */}
            <path
              d="M100,176 C84,166 78,148 84,132 L64,104 C78,100 88,108 94,116 L96,94 C90,90 92,80 100,80 C108,80 112,86 108,92 L118,90 L107,98 L106,116 C114,106 126,100 138,104 L116,134 C122,150 114,168 100,176 Z"
              fill="#FFFFFF"
            />
            <circle cx="102" cy="86" r="1.8" fill="#C8102E" />
          </>
        );
      case "c06": // Arsenal
        return (
          <>
            <path d={POINTED_SHIELD} fill="#EF0107" stroke="#9C824A" strokeWidth="9" />
            <path
              d="M42,48 Q100,36 158,48 V118 C158,158 124,180 100,195 C76,180 42,158 42,118 Z"
              fill="none"
              stroke="#063672"
              strokeWidth="6"
            />
            {/* Split crimson shadow */}
            <path d="M100,40 Q132,42 156,49 V118 C156,156 124,178 100,192 Z" fill="#DB0007" opacity="0.55" />
            {/* Iconic Gold Cannon facing right */}
            <g transform="translate(100,122)">
              <path
                d="M-44,-14 L46,-20 L48,-6 L-44,2 Z"
                fill="#FFFFFF"
                stroke="#9C824A"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <circle cx="-48" cy="-6" r="5" fill="#9C824A" />
              <path d="M-42,6 L14,2 L26,26 H-48 Z" fill="#9C824A" />
              <circle cx="-12" cy="16" r="20" fill="#EF0107" stroke="#FFFFFF" strokeWidth="5" />
              <circle cx="-12" cy="16" r="5" fill="#9C824A" />
              {[0, 45, 90, 135].map((a) => (
                <line
                  key={a}
                  x1="-30"
                  y1="16"
                  x2="6"
                  y2="16"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  transform={`rotate(${a} -12 16)`}
                />
              ))}
            </g>
          </>
        );
      case "c07": // Chelsea
        return (
          <>
            <circle cx="100" cy="112" r="78" fill="#034694" stroke="#DBA111" strokeWidth="5" />
            <circle cx="100" cy="112" r="70" fill="none" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="100" cy="112" r="50" fill="#FFFFFF" stroke="#DBA111" strokeWidth="3.5" />
            <circle cx="100" cy="112" r="45" fill="#034694" />
            {/* Heraldic lion + staff silhouette */}
            <line x1="118" y1="74" x2="118" y2="152" stroke="#EE242C" strokeWidth="5" strokeLinecap="round" />
            <circle cx="118" cy="72" r="5" fill="#DBA111" />
            <path
              d="M84,148 L92,126 L78,118 C72,102 82,84 96,82 C108,82 114,90 108,100 L122,104 L112,114 L106,112 L106,128 L114,148 H102 L98,136 L94,148 Z"
              fill="#FFFFFF"
              stroke="#DBA111"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M84,126 C66,122 64,98 74,90" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
            {/* Twin red roses & mini footballs on outer blue band */}
            <circle cx="40" cy="112" r="8" fill="#EE242C" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="160" cy="112" r="8" fill="#EE242C" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="100" cy="48" r="6" fill="#FFFFFF" />
            <circle cx="100" cy="176" r="6" fill="#FFFFFF" />
          </>
        );
      case "c08": // Tottenham Hotspur
        return (
          <>
            <circle cx="100" cy="112" r="80" fill="#F8FAFC" stroke="#132257" strokeWidth="4" />
            {/* Vintage football */}
            <circle cx="100" cy="158" r="24" fill="#132257" />
            <path d="M80,152 Q100,140 120,152 M80,164 Q100,176 120,164 M100,134 V182" stroke="#F8FAFC" strokeWidth="2.5" fill="none" />
            {/* Sleek minimalist cockerel silhouette */}
            <path
              d="M92,136 L90,118 C72,116 62,100 66,80 C70,68 78,60 88,58 C78,70 76,82 82,92 C86,74 96,52 110,44 C118,40 124,44 126,50 L136,52 L126,58 C126,68 118,74 114,80 C118,96 112,114 102,120 L106,136 Z"
              fill="#132257"
            />
            {/* Comb */}
            <path d="M108,44 L112,34 L118,41 L124,35 L124,46" fill="#132257" />
          </>
        );
      case "c09": // Bayern Munich
        return (
          <>
            <circle cx="100" cy="112" r="80" fill="#DC052D" stroke="#FFFFFF" strokeWidth="4" />
            <circle cx="100" cy="112" r="72" fill="none" stroke="#0066B2" strokeWidth="4" />
            <defs>
              <clipPath id={clip}>
                <circle cx="100" cy="112" r="52" />
              </clipPath>
            </defs>
            <circle cx="100" cy="112" r="54" fill="#FFFFFF" />
            <g clipPath={`url(#${clip})`}>
              <rect x="40" y="50" width="120" height="124" fill="#FFFFFF" />
              <g transform="translate(100,112) rotate(-25) skewX(18)">
                {Array.from({ length: 7 }, (_, r) =>
                  Array.from({ length: 7 }, (_, c) =>
                    (r + c) % 2 === 0 ? (
                      <rect
                        key={`${r}_${c}`}
                        x={(c - 3.5) * 24}
                        y={(r - 3.5) * 20}
                        width="24"
                        height="20"
                        fill="#0066B2"
                      />
                    ) : null
                  )
                )}
              </g>
            </g>
            <circle cx="100" cy="112" r="52" fill="none" stroke="#FFFFFF" strokeWidth="4" />
          </>
        );
      case "c10": // Borussia Dortmund (iconic yellow/black bold circle, wordless geometry)
        return (
          <>
            <circle cx="100" cy="112" r="80" fill="#FDE100" stroke="#111111" strokeWidth="8" />
            <circle cx="100" cy="112" r="66" fill="none" stroke="#111111" strokeWidth="5" />
            {/* Iconic abstract black geometric bars evoking BVB grid without letters */}
            <rect x="52" y="106" width="96" height="12" rx="2" fill="#111111" />
            <polygon points="72,62 94,62 84,102 62,102" fill="#111111" />
            <polygon points="106,62 128,62 138,102 116,102" fill="#111111" />
            <circle cx="84" cy="142" r="14" fill="none" stroke="#111111" strokeWidth="10" />
            <circle cx="118" cy="142" r="14" fill="none" stroke="#111111" strokeWidth="10" />
            {/* 2 gold stars above */}
            <polygon points={starPts(82, 20, 10)} fill="#FDE100" stroke="#111111" strokeWidth="1.5" />
            <polygon points={starPts(118, 20, 10)} fill="#FDE100" stroke="#111111" strokeWidth="1.5" />
          </>
        );
      case "c11": // Paris Saint-Germain
        return (
          <>
            <circle cx="100" cy="112" r="78" fill="#004170" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="100" cy="112" r="58" fill="#004170" stroke="#DA291C" strokeWidth="2.5" />
            <circle cx="100" cy="112" r="54" fill="#004170" stroke="#FFFFFF" strokeWidth="2" />
            {/* Stylized red Eiffel Tower */}
            <path
              d="M100,56 L109,106 L136,154 H116 Q100,132 84,154 H64 L91,106 Z"
              fill="#DA291C"
            />
            <rect x="83" y="112" width="34" height="7" fill="#FFFFFF" />
            <rect x="75" y="130" width="50" height="7" fill="#FFFFFF" />
            {/* Golden Fleur-de-lis inside arch */}
            <path
              d="M100,141 C96,149 94,158 100,164 C106,158 104,149 100,141 Z M90,152 C92,160 98,162 100,158 C102,162 108,160 110,152"
              fill="#CEAB5D"
            />
          </>
        );
      case "c12": // AC Milan
        return (
          <>
            <polygon points={starPts(100, 18, 12)} fill="#F5BE2E" />
            <defs>
              <clipPath id={clip}>
                <ellipse cx="100" cy="118" rx="54" ry="74" />
              </clipPath>
            </defs>
            <ellipse cx="100" cy="118" rx="62" ry="82" fill="#111111" stroke="#F5BE2E" strokeWidth="3" />
            <ellipse cx="100" cy="118" rx="54" ry="74" fill="#FFFFFF" />
            <g clipPath={`url(#${clip})`}>
              {/* Left half Rossoneri stripes */}
              <rect x="40" y="40" width="60" height="156" fill="#FB090B" />
              <rect x="52" y="40" width="14" height="156" fill="#111111" />
              <rect x="78" y="40" width="14" height="156" fill="#111111" />
              {/* Right half white with red St George cross */}
              <rect x="100" y="40" width="60" height="156" fill="#FFFFFF" />
              <rect x="122" y="40" width="15" height="156" fill="#FB090B" />
              <rect x="100" y="110" width="60" height="16" fill="#FB090B" />
              <line x1="100" y1="40" x2="100" y2="196" stroke="#111111" strokeWidth="3" />
              {/* Top & bottom dark caps */}
              <rect x="40" y="40" width="120" height="22" fill="#111111" />
              <rect x="40" y="174" width="120" height="22" fill="#111111" />
            </g>
            <ellipse cx="100" cy="118" rx="54" ry="74" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
          </>
        );
      case "c13": // Inter Milan (2 stars + iconic blue/black/gold concentric monogram arcs)
        return (
          <>
            <polygon points={starPts(82, 20, 11)} fill="#F5BE2E" />
            <polygon points={starPts(118, 20, 11)} fill="#F5BE2E" />
            <circle cx="100" cy="116" r="76" fill="#010E80" stroke="#111111" strokeWidth="8" />
            <circle cx="100" cy="116" r="62" fill="#111111" />
            <circle cx="100" cy="116" r="52" fill="#010E80" stroke="#F5BE2E" strokeWidth="4" />
            {/* Interlocking geometric symmetry */}
            <circle cx="100" cy="116" r="34" fill="none" stroke="#FFFFFF" strokeWidth="7" />
            <path d="M100,76 V156 M76,144 L100,88 L124,144" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="100" cy="116" r="10" fill="#F5BE2E" />
          </>
        );
      case "c14": // Juventus (minimalist dual sweeping black/white curves)
        return (
          <>
            <rect x="24" y="24" width="152" height="176" rx="28" fill="#111111" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
            <path
              d="M62,56 H134 V122 C134,158 106,178 68,186 L62,166 C94,160 112,144 112,120 V74 H62 Z"
              fill="#FFFFFF"
            />
            <path
              d="M62,90 H98 V116 C98,136 84,148 62,154 L58,136 C72,132 80,124 80,114 V106 H62 Z"
              fill="#FFFFFF"
            />
            {[74, 100, 126].map((x) => (
              <polygon key={x} points={starPts(x, 38, 6.5)} fill="#F5BE2E" />
            ))}
          </>
        );
      case "c15": // AS Roma
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={CLASSIC_SHIELD} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="34" width="140" height="86" fill="#F0BC42" />
              <rect x="30" y="120" width="140" height="90" fill="#8E1F2F" />
              <rect x="30" y="114" width="140" height="10" fill="#1A1A1A" />
            </g>
            {/* Wolf silhouette motif */}
            <path
              d="M66,102 L72,82 L82,82 L116,80 L128,70 L138,76 L130,86 L124,104 H116 L116,92 H86 L82,104 Z"
              fill="#1A1A1A"
            />
            <circle cx="94" cy="103" r="4" fill="#1A1A1A" />
            <circle cx="106" cy="103" r="4" fill="#1A1A1A" />
            <polygon points={starPts(100, 158, 18)} fill="#F0BC42" />
            <path d={CLASSIC_SHIELD} fill="none" stroke="#F0BC42" strokeWidth="7" />
          </>
        );
      case "c16": // Atlético Madrid
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={POINTED_SHIELD} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="30" width="140" height="180" fill="#FFFFFF" />
              {[42, 74, 106, 138].map((x) => (
                <rect key={x} x={x} y="30" width="18" height="180" fill="#CB3524" />
              ))}
              {/* Upper-left navy triangle with 7 silver stars */}
              <polygon points="30,30 144,30 30,136" fill="#272E61" />
              {[
                [48, 48],
                [68, 48],
                [88, 48],
                [108, 48],
                [48, 68],
                [48, 88],
                [48, 108],
              ].map(([x, y], i) => (
                <polygon key={i} points={starPts(x, y, 5.2)} fill="#FFFFFF" />
              ))}
              {/* Tree & bear silhouette */}
              <circle cx="76" cy="76" r="11" fill="#38B27A" />
              <rect x="73" y="84" width="6" height="14" fill="#FFFFFF" />
            </g>
            <path d={POINTED_SHIELD} fill="none" stroke="#272E61" strokeWidth="8" />
          </>
        );
      case "c17": // Valencia (bat on golden striped shield)
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d="M40,66 H160 V128 C160,168 128,190 100,204 C72,190 40,168 40,128 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="36" y="62" width="128" height="148" fill="#FDBE11" />
              {[52, 78, 104, 130].map((x) => (
                <rect key={x} x={x} y="92" width="14" height="118" fill="#EE3524" />
              ))}
              <rect x="36" y="62" width="128" height="32" fill="#004C99" />
              <rect x="36" y="92" width="128" height="22" fill="#FFFFFF" />
            </g>
            <MiniBall cx={100} cy={146} r={18} />
            <path
              d="M40,66 H160 V128 C160,168 128,190 100,204 C72,190 40,168 40,128 Z"
              fill="none"
              stroke="#111111"
              strokeWidth="5"
            />
            {/* Iconic sweeping black Bat silhouette */}
            <path
              d="M100,32 L94,24 L92,36 C74,26 42,30 22,52 C42,48 52,58 60,64 C72,56 84,58 92,64 L100,72 L108,64 C116,58 128,56 140,64 C148,58 158,48 178,52 C158,30 126,26 108,36 L106,24 Z"
              fill="#111111"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </>
        );
      case "c18": // Ajax (11-stroke minimalist red-line hero profile + 3 gold stars)
        return (
          <>
            {[72, 100, 128].map((x) => (
              <polygon key={x} points={starPts(x, 22, 10)} fill="#F5BE2E" />
            ))}
            <circle cx="100" cy="118" r="74" fill="#FFFFFF" stroke="#D2122E" strokeWidth="7" />
            <circle cx="100" cy="118" r="60" fill="none" stroke="#D2122E" strokeWidth="2.5" />
            {/* 11 crisp crimson strokes forming Greek helmet & profile */}
            <g stroke="#D2122E" strokeWidth="4.2" strokeLinecap="round" fill="none">
              <path d="M62,102 C62,74 88,62 114,66 C132,70 144,86 142,108" />
              <path d="M56,112 C56,82 74,64 102,58" />
              <path d="M126,78 C118,88 120,104 128,112" />
              <path d="M126,112 L134,126 L124,130" />
              <path d="M124,130 L122,146 L108,154" />
              <path d="M108,110 H120" />
              <path d="M112,138 H122" />
              <path d="M74,98 C86,90 102,88 114,94" />
              <path d="M70,118 C80,106 96,104 106,116" />
              <path d="M72,136 C82,126 94,126 100,140" />
              <path d="M80,158 C88,150 96,154 96,166" />
            </g>
          </>
        );
      case "c19": // Celtic (4-leaf clover shamrock)
        return (
          <>
            <polygon points={starPts(100, 20, 11)} fill="#F5BE2E" />
            <circle cx="100" cy="118" r="74" fill="#018749" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="100" cy="118" r="54" fill="#FFFFFF" />
            {/* 4-leaf clover in emerald */}
            <g transform="translate(100,116)" fill="#018749">
              {[0, 90, 180, 270].map((a) => (
                <path
                  key={a}
                  d="M0,0 C-18,-8 -26,-28 -10,-38 C-2,-42 0,-32 0,-28 C0,-32 2,-42 10,-38 C26,-28 18,-8 0,0 Z"
                  transform={`rotate(${a + 45})`}
                />
              ))}
              <path d="M0,4 Q4,26 16,42" stroke="#018749" strokeWidth="6" fill="none" strokeLinecap="round" />
            </g>
          </>
        );
      case "c20": // Sporting CP
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={CLASSIC_SHIELD} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="30" width="140" height="180" fill="#008057" />
              {[78, 108, 138, 168].map((y) => (
                <rect key={y} x="30" y={y} width="140" height="15" fill="#FFFFFF" />
              ))}
              <rect x="30" y="34" width="140" height="36" fill="#006644" />
            </g>
            {/* Proud golden rampant lion */}
            <path
              d="M84,162 L92,134 L76,120 C72,100 84,84 100,82 C112,82 120,90 116,102 L128,108 L118,118 L110,116 L110,136 L120,162 H106 L100,144 L94,162 Z"
              fill="#F5BE2E"
              stroke="#004D33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d={CLASSIC_SHIELD} fill="none" stroke="#F5BE2E" strokeWidth="7" />
          </>
        );
      case "c21": // FC Porto
        return (
          <>
            <RoyalCrown x={100} y={32} scale={0.95} fill="#D4AF37" accent="#00428C" />
            <defs>
              <clipPath id={clip}>
                <path d="M40,48 H160 V128 C160,168 128,190 100,204 C72,190 40,168 40,128 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="36" y="44" width="128" height="166" fill="#FFFFFF" />
              {[44, 80, 116, 148].map((x) => (
                <rect key={x} x={x} y="44" width="18" height="166" fill="#00428C" />
              ))}
            </g>
            <circle cx="100" cy="126" r="30" fill="#00428C" stroke="#D4AF37" strokeWidth="4" />
            <MiniBall cx={100} cy={126} r={20} />
            <path
              d="M40,48 H160 V128 C160,168 128,190 100,204 C72,190 40,168 40,128 Z"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="6"
            />
          </>
        );
      case "c22": // Benfica
        return (
          <>
            {/* Spread-wing eagle */}
            <path
              d="M100,32 C84,32 76,38 72,46 C50,36 28,42 18,58 C40,56 54,64 66,70 L100,76 L134,70 C146,64 160,56 182,58 C172,42 150,36 128,46 C124,38 116,32 100,32 Z"
              fill="#B48828"
              stroke="#4D370A"
              strokeWidth="2"
            />
            {/* Golden bicycle wheel */}
            <circle cx="100" cy="128" r="64" fill="none" stroke="#F5BE2E" strokeWidth="8" />
            <circle cx="100" cy="128" r="56" fill="#181C24" />
            {[0, 30, 60, 90, 120, 150].map((a) => (
              <line
                key={a}
                x1="44"
                y1="128"
                x2="156"
                y2="128"
                stroke="#F5BE2E"
                strokeWidth="2"
                opacity="0.7"
                transform={`rotate(${a} 100 128)`}
              />
            ))}
            {/* Red/white split inner shield */}
            <defs>
              <clipPath id={clip}>
                <path d="M62,84 H138 V136 C138,158 118,172 100,180 C82,172 62,158 62,136 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="60" y="82" width="40" height="102" fill="#E30613" />
              <rect x="100" y="82" width="40" height="102" fill="#FFFFFF" />
              <path d="M58,152 L142,102" stroke="#008844" strokeWidth="10" />
            </g>
            <MiniBall cx={100} cy={130} r={14} />
            <path
              d="M62,84 H138 V136 C138,158 118,172 100,180 C82,172 62,158 62,136 Z"
              fill="none"
              stroke="#F5BE2E"
              strokeWidth="4"
            />
          </>
        );
      case "c23": // Newcastle United
        return (
          <>
            {/* Castle turret top */}
            <path
              d="M72,58 V30 H82 V38 H92 V30 H108 V38 H118 V30 H128 V58 Z"
              fill="#CBD5E1"
              stroke="#1E293B"
              strokeWidth="2.5"
            />
            <polygon points="100,12 128,22 100,30" fill="#41B6E6" />
            <line x1="100" y1="12" x2="100" y2="32" stroke="#F5BE2E" strokeWidth="3" />
            <defs>
              <clipPath id={clip}>
                <path d="M40,56 H160 V132 C160,170 128,192 100,204 C72,192 40,170 40,132 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="36" y="54" width="128" height="154" fill="#FFFFFF" />
              {[44, 80, 116, 150].map((x) => (
                <rect key={x} x={x} y="54" width="18" height="154" fill="#111111" />
              ))}
            </g>
            <path
              d="M40,56 H160 V132 C160,170 128,192 100,204 C72,192 40,170 40,132 Z"
              fill="none"
              stroke="#F5BE2E"
              strokeWidth="7"
            />
            {/* Sky blue ribbon at base */}
            <path d="M46,166 Q100,184 154,166 L146,184 Q100,200 54,184 Z" fill="#41B6E6" stroke="#F5BE2E" strokeWidth="2" />
          </>
        );
      case "c24": // West Ham United (twin crossed golden hammers!)
        return (
          <>
            <path d={CLASSIC_SHIELD} fill="#7A263A" stroke="#1BB1E7" strokeWidth="9" />
            <path d={CLASSIC_SHIELD} fill="none" stroke="#F3D459" strokeWidth="3" />
            {/* Left hammer */}
            <g transform="translate(100,120) rotate(-42)">
              <rect x="-5.5" y="-44" width="11" height="96" rx="3" fill="#F3D459" stroke="#4D1623" strokeWidth="2" />
              <path d="M-24,-54 H24 L20,-34 H-20 Z" fill="#F3D459" stroke="#4D1623" strokeWidth="2" />
            </g>
            {/* Right hammer */}
            <g transform="translate(100,120) rotate(42)">
              <rect x="-5.5" y="-44" width="11" height="96" rx="3" fill="#F3D459" stroke="#4D1623" strokeWidth="2" />
              <path d="M-24,-54 H24 L20,-34 H-20 Z" fill="#F3D459" stroke="#4D1623" strokeWidth="2" />
            </g>
          </>
        );
      case "c25": // Wolverhampton Wanderers (iconic golden hexagon + geometric wolf head)
        return (
          <>
            <polygon
              points="56,34 144,34 186,112 144,190 56,190 14,112"
              fill="#FDB913"
              stroke="#111111"
              strokeWidth="12"
              strokeLinejoin="miter"
            />
            {/* Geometric sharp wolf face */}
            <polygon
              points="56,66 78,86 122,86 144,66 150,118 124,148 100,164 76,148 50,118"
              fill="#111111"
            />
            {/* Angular white/gold eyes */}
            <polygon points="68,108 92,118 76,124" fill="#FFFFFF" />
            <polygon points="132,108 108,118 124,124" fill="#FFFFFF" />
            {/* Cheek geometric slits */}
            <polygon points="56,120 74,132 62,134" fill="#FDB913" />
            <polygon points="144,120 126,132 138,134" fill="#FDB913" />
            {/* Nose bridge */}
            <polygon points="92,146 108,146 100,156" fill="#FDB913" />
          </>
        );
      case "c26": // Aston Villa
        return (
          <>
            <path d={CLASSIC_SHIELD} fill="#670E36" stroke="#95BFE5" strokeWidth="9" />
            <rect x="38" y="42" width="124" height="28" fill="#95BFE5" />
            <polygon points={starPts(136, 92, 11)} fill="#FFFFFF" />
            {/* Proud yellow rampant lion */}
            <path
              d="M78,174 L86,142 L68,128 C64,104 78,84 96,82 C110,82 118,92 114,106 L128,112 L118,124 L108,122 L108,144 L118,174 H102 L96,154 L90,174 Z"
              fill="#FEE505"
            />
            <path d="M74,136 C56,128 56,104 68,94" stroke="#FEE505" strokeWidth="6" fill="none" strokeLinecap="round" />
          </>
        );
      case "c27": // AS Monaco
        return (
          <>
            <RoyalCrown x={100} y={32} scale={1.0} fill="#F5BE2E" accent="#E51B22" />
            <defs>
              <clipPath id={clip}>
                <path d="M38,48 H162 V124 C162,166 130,190 100,204 C70,190 38,166 38,124 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="34" y="44" width="132" height="164" fill="#FFFFFF" />
              <polygon points="34,44 166,44 34,178" fill="#E51B22" />
              {/* Diagonal gold trim */}
              <line x1="34" y1="178" x2="166" y2="44" stroke="#F5BE2E" strokeWidth="6" />
            </g>
            <path
              d="M38,48 H162 V124 C162,166 130,190 100,204 C70,190 38,166 38,124 Z"
              fill="none"
              stroke="#F5BE2E"
              strokeWidth="7"
            />
          </>
        );
      case "c28": // Feyenoord
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <circle cx="100" cy="112" r="70" />
              </clipPath>
            </defs>
            <circle cx="100" cy="112" r="78" fill="#D4AF37" />
            <g clipPath={`url(#${clip})`}>
              <rect x="25" y="36" width="75" height="152" fill="#ED1C24" />
              <rect x="100" y="36" width="75" height="152" fill="#FFFFFF" />
            </g>
            <circle cx="100" cy="112" r="70" fill="none" stroke="#111111" strokeWidth="6" />
            <circle cx="100" cy="112" r="36" fill="#111111" stroke="#D4AF37" strokeWidth="5" />
            <polygon points={starPts(100, 112, 20)} fill="#D4AF37" />
          </>
        );
      case "c29": // Galatasaray
        return (
          <>
            {[58, 86, 114, 142].map((x) => (
              <polygon key={x} points={starPts(x, 26, 9.5)} fill="#FDB912" />
            ))}
            <path d="M40,48 H160 V126 C160,168 128,190 100,204 C72,190 40,168 40,126 Z" fill="#111111" stroke="#FDB912" strokeWidth="5" />
            <defs>
              <clipPath id={clip}>
                <ellipse cx="100" cy="122" rx="48" ry="64" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="46" y="54" width="54" height="136" fill="#A90432" />
              <rect x="100" y="54" width="54" height="136" fill="#FDB912" />
            </g>
            <ellipse cx="100" cy="122" rx="48" ry="64" fill="none" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M74,98 A28,28 0 1,1 74,146" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
            <circle cx="114" cy="122" r="14" fill="#A90432" stroke="#FFFFFF" strokeWidth="4" />
          </>
        );
      case "c30": // Boca Juniors
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={CLASSIC_SHIELD} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="34" width="140" height="174" fill="#003E85" />
              <rect x="30" y="96" width="140" height="36" fill="#F3B229" />
              {/* Iconic scatter of golden championship stars */}
              {[
                [56, 56],
                [78, 56],
                [100, 56],
                [122, 56],
                [144, 56],
                [66, 76],
                [88, 76],
                [112, 76],
                [134, 76],
                [58, 150],
                [80, 150],
                [100, 150],
                [120, 150],
                [142, 150],
                [76, 170],
                [100, 170],
                [124, 170],
                [100, 188],
              ].map(([x, y], i) => (
                <polygon key={i} points={starPts(x, y, 6)} fill="#F3B229" />
              ))}
            </g>
            <path d={CLASSIC_SHIELD} fill="none" stroke="#F3B229" strokeWidth="7" />
          </>
        );
      case "c31": // River Plate
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <path d={POINTED_SHIELD} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="28" width="140" height="182" fill="#FFFFFF" />
              {/* Bold diagonal crimson sash */}
              <polygon points="18,166 154,24 182,52 46,194" fill="#EB192E" />
            </g>
            <path d={POINTED_SHIELD} fill="none" stroke="#111111" strokeWidth="8" />
            <path d={POINTED_SHIELD} fill="none" stroke="#EB192E" strokeWidth="3.5" />
          </>
        );
      case "c32": // Flamengo
        return (
          <>
            <polygon points={starPts(100, 18, 12)} fill="#F5BE2E" />
            <defs>
              <clipPath id={clip}>
                <path d="M36,38 H164 V124 C164,166 130,190 100,204 C70,190 36,166 36,124 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="32" y="34" width="136" height="174" fill="#111111" />
              {[56, 98, 140, 182].map((y) => (
                <rect key={y} x="32" y={y} width="136" height="21" fill="#C52613" />
              ))}
              {/* Scarlet upper-left canton */}
              <rect x="32" y="34" width="66" height="68" fill="#C52613" stroke="#111111" strokeWidth="3" />
              <circle cx="65" cy="68" r="14" fill="none" stroke="#FFFFFF" strokeWidth="5" />
            </g>
            <path
              d="M36,38 H164 V124 C164,166 130,190 100,204 C70,190 36,166 36,124 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.5"
            />
          </>
        );
      case "c33": // Inter Miami (pastel pink & black + twin mirror herons + eclipse!)
        return (
          <>
            <circle cx="100" cy="112" r="80" fill="#F7B5CD" stroke="#231F20" strokeWidth="7" />
            <circle cx="100" cy="112" r="64" fill="none" stroke="#231F20" strokeWidth="3" />
            <circle cx="100" cy="112" r="54" fill="#231F20" />
            {/* Rising pink eclipse sun */}
            <circle cx="100" cy="96" r="16" fill="#F7B5CD" />
            {[0, 30, 60, 90, 120, 150, 180].map((a) => (
              <line
                key={a}
                x1="100"
                y1="96"
                x2={100 + Math.cos((-a * Math.PI) / 180) * 32}
                y2={96 + Math.sin((-a * Math.PI) / 180) * 32}
                stroke="#F7B5CD"
                strokeWidth="2.5"
              />
            ))}
            {/* Twin stylized mirrored white herons */}
            <path
              d="M90,154 L94,126 C78,124 68,110 74,94 L66,80 L80,82 C88,92 86,104 94,112 L98,154 Z"
              fill="#FFFFFF"
            />
            <path
              d="M110,154 L106,126 C122,124 132,110 126,94 L134,80 L120,82 C112,92 114,104 106,112 L102,154 Z"
              fill="#FFFFFF"
            />
          </>
        );
      case "c34": // Al-Nassr
        return (
          <>
            <RoyalCrown x={100} y={32} scale={0.98} fill="#FFE600" accent="#0038A8" />
            <circle cx="100" cy="122" r="72" fill="#FFE600" stroke="#0038A8" strokeWidth="8" />
            <circle cx="100" cy="122" r="56" fill="#0038A8" />
            {/* Stylized Arabian peninsula golden map silhouette */}
            <path
              d="M66,84 L88,78 L114,96 L138,112 L134,132 L100,156 L82,150 L62,102 Z"
              fill="#FFE600"
            />
            <rect x="44" y="114" width="112" height="16" rx="4" fill="#0038A8" stroke="#FFE600" strokeWidth="3" />
          </>
        );
      case "c35": // Persib Bandung
        return (
          <>
            {[58, 86, 114, 142].map((x) => (
              <polygon key={x} points={starPts(x, 22, 9)} fill="#F5BE2E" />
            ))}
            <defs>
              <clipPath id={clip}>
                <path d="M36,42 Q100,32 164,42 V124 C164,166 130,190 100,204 C70,190 36,166 36,124 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="34" width="140" height="86" fill="#F5BE2E" />
              {/* Iconic green/blue mountain silhouette */}
              <polygon points="36,118 82,66 118,98 142,78 168,118" fill="#1E7B4C" />
              <rect x="30" y="116" width="140" height="92" fill="#0052A5" />
              {/* Sweeping white ocean waves */}
              <path d="M30,136 Q52,126 74,136 T118,136 T162,136 T180,136" stroke="#FFFFFF" strokeWidth="7" fill="none" />
              <path d="M30,158 Q52,148 74,158 T118,158 T162,158 T180,158" stroke="#FFFFFF" strokeWidth="7" fill="none" />
              <path d="M30,180 Q52,170 74,180 T118,180 T162,180 T180,180" stroke="#FFFFFF" strokeWidth="7" fill="none" />
            </g>
            <path
              d="M36,42 Q100,32 164,42 V124 C164,166 130,190 100,204 C70,190 36,166 36,124 Z"
              fill="none"
              stroke="#0052A5"
              strokeWidth="8"
            />
            <path
              d="M36,42 Q100,32 164,42 V124 C164,166 130,190 100,204 C70,190 36,166 36,124 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          </>
        );
      case "c36": // Persija Jakarta (Monas obelisk silhouette on fierce crimson-orange!)
        return (
          <>
            <polygon points={starPts(100, 18, 12)} fill="#F5BE2E" />
            <path d={POINTED_SHIELD} fill="#D92027" stroke="#F5BE2E" strokeWidth="7" />
            <path
              d="M44,50 Q100,38 156,50 V120 C156,156 124,178 100,192 C76,178 44,156 44,120 Z"
              fill="#F36F21"
              opacity="0.35"
            />
            {/* Iconic Monas monument silhouette */}
            <path d="M100,56 C94,64 96,72 100,76 C104,72 106,64 100,56 Z" fill="#F5BE2E" />
            <rect x="93" y="76" width="14" height="5" rx="1" fill="#FFFFFF" />
            <polygon points="95,81 105,81 108,146 92,146" fill="#FFFFFF" />
            <polygon points="74,146 126,146 118,162 82,162" fill="#FFFFFF" />
            <rect x="66" y="162" width="68" height="10" rx="2" fill="#F5BE2E" />
            {/* Side wave brackets */}
            <path d="M62,102 Q54,124 68,142 M138,102 Q146,124 132,142" stroke="#F5BE2E" strokeWidth="5" fill="none" strokeLinecap="round" />
          </>
        );
      case "c37": // Persebaya Surabaya
        return (
          <>
            <path d={CLASSIC_SHIELD} fill="#008C45" stroke="#FFEB3B" strokeWidth="8" />
            <circle cx="100" cy="118" r="48" fill="#006837" stroke="#FFFFFF" strokeWidth="3.5" />
            {/* Iconic intertwined yin-yang duel curve (Sura & Baya motif) */}
            <path
              d="M100,72 A46,46 0 0,1 142,134 C124,128 114,116 108,102 C102,90 92,82 78,86 A44,44 0 0,1 100,72 Z"
              fill="#FFEB3B"
            />
            <path
              d="M100,164 A46,46 0 0,1 58,102 C76,108 86,120 92,134 C98,146 108,154 122,150 A44,44 0 0,1 100,164 Z"
              fill="#FFFFFF"
            />
            {/* Monument needle at center */}
            <polygon points="100,82 106,144 94,144" fill="#FFEB3B" stroke="#006837" strokeWidth="2" />
          </>
        );
      case "c38": // Arema FC
        return (
          <>
            <path d={POINTED_SHIELD} fill="#003DA5" stroke="#E31E24" strokeWidth="8" />
            <path d={POINTED_SHIELD} fill="none" stroke="#F5BE2E" strokeWidth="3" />
            {/* Roaring golden geometric lion head */}
            <polygon
              points="100,56 122,68 140,94 132,126 116,154 100,164 84,154 68,126 60,94 78,68"
              fill="#F5BE2E"
              stroke="#002366"
              strokeWidth="2.5"
            />
            <polygon
              points="100,76 118,92 114,122 100,136 86,122 82,92"
              fill="#003DA5"
            />
            <polygon points="88,100 97,106 89,110" fill="#FFFFFF" />
            <polygon points="112,100 103,106 111,110" fill="#FFFFFF" />
            <polygon points="94,118 106,118 100,126" fill="#E31E24" />
            <path d="M88,136 Q100,146 112,136" stroke="#E31E24" strokeWidth="4" fill="none" />
          </>
        );
      case "c39": // Bayer Leverkusen
        return (
          <>
            {/* Twin gold lion supporters */}
            <path d="M18,144 C12,108 26,76 48,68 L54,84 C38,94 34,116 40,140 Z" fill="#F5BE2E" />
            <path d="M182,144 C188,108 174,76 152,68 L146,84 C162,94 166,116 160,140 Z" fill="#F5BE2E" />
            <circle cx="100" cy="114" r="64" fill="#E32221" stroke="#111111" strokeWidth="8" />
            <circle cx="100" cy="114" r="46" fill="#FFFFFF" />
            {/* Classic red cross center */}
            <rect x="88" y="72" width="24" height="84" rx="4" fill="#E32221" />
            <rect x="58" y="102" width="84" height="24" rx="4" fill="#E32221" />
            <circle cx="100" cy="114" r="10" fill="#111111" />
          </>
        );
      case "c40": // PSV Eindhoven
        return (
          <>
            <polygon points={starPts(82, 24, 11)} fill="#F5BE2E" />
            <polygon points={starPts(118, 24, 11)} fill="#F5BE2E" />
            <defs>
              <clipPath id={clip}>
                <ellipse cx="100" cy="118" rx="74" ry="58" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="20" y="56" width="160" height="124" fill="#FFFFFF" />
              {[60, 88, 116, 144, 168].map((y) => (
                <rect key={y} x="20" y={y} width="160" height="14" fill="#ED1C24" />
              ))}
              {/* Triangular pennant wave */}
              <polygon points="48,74 156,118 48,162" fill="#FFFFFF" stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
              <polygon points="60,88 134,118 60,148" fill="#ED1C24" />
            </g>
            <ellipse cx="100" cy="118" rx="74" ry="58" fill="none" stroke="#F5BE2E" strokeWidth="7" />
          </>
        );
      default:
        return <circle cx="100" cy="110" r="68" fill="#1c202c" />;
    }
  };

  return (
    <div
      className={`rounded-3xl bg-[#0F131C]/90 border border-white/10 p-3 sm:p-4 shadow-[0_18px_44px_-14px_rgba(0,0,0,0.8)] select-none flex items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 200 220"
        className="w-full h-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.55)]"
        role="img"
        aria-label="Football club crest puzzle"
      >
        {renderCrest()}
      </svg>
    </div>
  );
}
