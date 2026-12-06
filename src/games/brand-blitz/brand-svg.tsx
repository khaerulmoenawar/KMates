"use client";

import { useId } from "react";

interface BrandSvgProps {
  /** Opaque anti-cheat token ("b01".."b40") — strictly wordless iconic brand marks */
  token: string;
  className?: string;
}

/**
 * Renders 40 crisp, wordless geometric vector brand emblems inside tailored contrast tiles.
 * Zero external image URLs, zero answer leaks in DOM attributes, works 100% offline.
 */
export function BrandSvg({ token, className = "w-full h-full" }: BrandSvgProps) {
  const uid = useId().replace(/:/g, "");

  const renderMark = () => {
    switch (token) {
      case "b01": // Nike
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#111318" />
            <path
              d="M168,72 L68,118 C50,126 36,120 34,104 C33,94 38,83 47,74 C40,86 42,99 54,102 C63,104 74,100 88,95 Z"
              fill="#FFFFFF"
            />
          </>
        );
      case "b02": // Adidas (3 ascending angled bars)
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F8FAFC" />
            <defs>
              <clipPath id={`ad_${uid}`}>
                <rect x="20" y="34" width="160" height="106" />
              </clipPath>
            </defs>
            <g clipPath={`url(#ad_${uid})`} fill="#111111">
              <rect x="44" y="106" width="24" height="58" transform="rotate(-30 44 106)" />
              <rect x="74" y="84" width="24" height="84" transform="rotate(-30 74 84)" />
              <rect x="104" y="62" width="24" height="110" transform="rotate(-30 104 62)" />
            </g>
          </>
        );
      case "b03": // Apple
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F4F5F7" />
            {/* Leaf */}
            <path
              d="M100,66 C100,48 112,35 128,34 C129,51 116,65 100,66 Z"
              fill="#111111"
            />
            {/* Classic bitten silhouette */}
            <path
              d="M148,116 C148,98 162,89 163,88 C154,75 141,73 136,73 C124,72 113,80 107,80 C101,80 91,73 81,73 C68,73 56,81 49,93 C35,117 45,153 59,173 C66,182 74,193 84,192 C94,192 98,186 110,186 C122,186 125,192 136,192 C147,192 154,182 160,173 C168,162 171,151 171,150 C171,150 148,141 148,116 Z"
              fill="#111111"
              transform="translate(-4,-16) scale(0.96)"
            />
          </>
        );
      case "b04": // McDonald's
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#DA291C" />
            <path
              d="M36,154 C36,92 52,48 70,48 C85,48 94,76 100,118 C106,76 115,48 130,48 C148,48 164,92 164,154 H142 C142,108 134,74 127,74 C118,74 111,106 108,144 H92 C89,106 82,74 73,74 C66,74 58,108 58,154 Z"
              fill="#FFC72C"
            />
          </>
        );
      case "b05": // Spotify
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#121212" />
            <circle cx="100" cy="100" r="68" fill="#1DB954" />
            <g transform="rotate(6 100 100)" fill="none" stroke="#121212" strokeLinecap="round">
              <path d="M58,82 C84,72 118,73 144,86" strokeWidth="11.5" />
              <path d="M64,104 C86,96 114,97 136,108" strokeWidth="9.5" />
              <path d="M70,124 C89,118 112,119 129,128" strokeWidth="7.8" />
            </g>
          </>
        );
      case "b06": // YouTube
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F8FAFC" />
            <rect x="28" y="50" width="144" height="100" rx="28" fill="#FF0000" />
            <polygon points="84,76 130,100 84,124" fill="#FFFFFF" />
          </>
        );
      case "b07": // Mastercard
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#141414" />
            <defs>
              <clipPath id={`mc_${uid}`}>
                <circle cx="74" cy="100" r="46" />
              </clipPath>
            </defs>
            <circle cx="74" cy="100" r="46" fill="#EB001B" />
            <circle cx="126" cy="100" r="46" fill="#F79E1B" />
            <circle cx="126" cy="100" r="46" fill="#FF5F00" clipPath={`url(#mc_${uid})`} />
          </>
        );
      case "b08": // Target
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <circle cx="100" cy="100" r="66" fill="#CC0000" />
            <circle cx="100" cy="100" r="44" fill="#FFFFFF" />
            <circle cx="100" cy="100" r="22" fill="#CC0000" />
          </>
        );
      case "b09": // Audi
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#111318" />
            {[46, 82, 118, 154].map((cx) => (
              <circle
                key={cx}
                cx={cx}
                cy="100"
                r="26"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="7.5"
              />
            ))}
          </>
        );
      case "b10": // Mercedes-Benz
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#0F131A" />
            <circle cx="100" cy="100" r="66" fill="none" stroke="#E2E8F0" strokeWidth="8" />
            <polygon
              points="100,36 109,94 156,132 100,111 44,132 91,94"
              fill="#F1F5F9"
            />
            <polygon points="100,36 100,100 91,94" fill="#94A3B8" />
            <polygon points="156,132 100,100 109,94" fill="#94A3B8" />
            <polygon points="44,132 100,100 100,111" fill="#94A3B8" />
          </>
        );
      case "b11": // BMW
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#141820" />
            <circle cx="100" cy="100" r="70" fill="#111111" stroke="#CBD5E1" strokeWidth="5" />
            <circle cx="100" cy="100" r="46" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
            <path d="M100,100 L100,55 A45,45 0 0,0 55,100 Z" fill="#0066B1" />
            <path d="M100,100 L145,100 A45,45 0 0,1 100,145 Z" fill="#0066B1" />
            <circle cx="100" cy="100" r="45" fill="none" stroke="#CBD5E1" strokeWidth="2.5" />
          </>
        );
      case "b12": // Toyota
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#12151C" />
            <ellipse cx="100" cy="100" rx="68" ry="46" fill="none" stroke="#E5E7EB" strokeWidth="9" />
            <ellipse cx="100" cy="79" rx="44" ry="19" fill="none" stroke="#E5E7EB" strokeWidth="7.5" />
            <ellipse cx="100" cy="100" rx="18" ry="43" fill="none" stroke="#E5E7EB" strokeWidth="7.5" />
          </>
        );
      case "b13": // Mitsubishi
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <g transform="translate(100,114)" fill="#E60012">
              <polygon points="0,0 -24,-40 0,-80 24,-40" />
              <polygon points="0,0 -48,0 -72,40 -24,40" />
              <polygon points="0,0 48,0 72,40 24,40" />
            </g>
          </>
        );
      case "b14": // Tesla
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <path
              d="M36,54 Q100,32 164,54 L158,64 Q100,45 42,64 Z"
              fill="#CC0000"
            />
            <path
              d="M44,72 Q72,62 92,64 L100,76 L108,64 Q128,62 156,72 L144,86 C130,80 120,79 114,82 L100,164 L86,82 C80,79 70,80 56,86 Z"
              fill="#CC0000"
            />
          </>
        );
      case "b15": // Shell
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <path
              d="M72,158 L64,142 L34,116 C28,72 58,40 100,40 C142,40 172,72 166,116 L136,142 L128,158 Z"
              fill="#FBCE07"
              stroke="#DD1D21"
              strokeWidth="11"
              strokeLinejoin="round"
            />
            {[-48, -32, -16, 0, 16, 32, 48].map((a) => (
              <line
                key={a}
                x1="100"
                y1="146"
                x2={100 + Math.sin((a * Math.PI) / 180) * 86}
                y2={146 - Math.cos((a * Math.PI) / 180) * 90}
                stroke="#DD1D21"
                strokeWidth="6"
                strokeLinecap="round"
              />
            ))}
          </>
        );
      case "b16": // Pepsi
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <defs>
              <clipPath id={`pp_${uid}`}>
                <circle cx="100" cy="100" r="66" />
              </clipPath>
            </defs>
            <g clipPath={`url(#pp_${uid})`}>
              <circle cx="100" cy="100" r="66" fill="#FFFFFF" />
              <path d="M24,24 H176 V92 C140,78 96,122 24,106 Z" fill="#E32934" />
              <path d="M24,126 C92,138 144,98 176,108 V176 H24 Z" fill="#004B93" />
            </g>
            <circle cx="100" cy="100" r="66" fill="none" stroke="#E2E8F0" strokeWidth="3" />
          </>
        );
      case "b17": // Airbnb (Bélo)
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <path
              d="M100,40 C86,40 76,56 64,82 C52,108 42,126 46,142 C51,158 70,164 86,154 C94,149 100,141 100,141 C100,141 106,149 114,154 C130,164 149,158 154,142 C158,126 148,108 136,82 C124,56 114,40 100,40 Z"
              fill="none"
              stroke="#FF5A5F"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <path
              d="M100,136 C86,120 82,106 88,96 C92,90 98,88 100,88 C102,88 108,90 112,96 C118,106 114,120 100,136 Z"
              fill="none"
              stroke="#FF5A5F"
              strokeWidth="10"
              strokeLinejoin="round"
            />
          </>
        );
      case "b18": // Instagram
        return (
          <>
            <defs>
              <radialGradient id={`ig_${uid}`} cx="30%" cy="107%" r="130%">
                <stop offset="0%" stopColor="#FDF497" />
                <stop offset="10%" stopColor="#FDF497" />
                <stop offset="45%" stopColor="#FD5949" />
                <stop offset="68%" stopColor="#D6249F" />
                <stop offset="96%" stopColor="#285AEB" />
              </radialGradient>
            </defs>
            <rect width="200" height="200" rx="44" fill={`url(#ig_${uid})`} />
            <rect
              x="44"
              y="44"
              width="112"
              height="112"
              rx="30"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
            />
            <circle cx="100" cy="100" r="27" fill="none" stroke="#FFFFFF" strokeWidth="12" />
            <circle cx="133" cy="67" r="7.5" fill="#FFFFFF" />
          </>
        );
      case "b19": // Telegram
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F8FAFC" />
            <circle cx="100" cy="100" r="70" fill="#26A5E4" />
            <path
              d="M52,99 L142,64 C146,62 150,66 148,71 L132,142 C131,147 126,149 122,146 L94,125 L80,138 C78,140 76,139 76,136 L78,114 L126,77 L71,109 L52,103 C49,102 49,100 52,99 Z"
              fill="#FFFFFF"
            />
          </>
        );
      case "b20": // TikTok
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#0B0B0D" />
            <g transform="translate(-5,-4)">
              <path
                d="M116,44 V120 C116,138 102,152 84,152 C66,152 52,138 52,120 C52,102 66,88 84,88 C88,88 92,89 95,90 V109 C92,107 88,106 84,106 C76,106 70,112 70,120 C70,128 76,134 84,134 C92,134 98,128 98,120 V44 H116 C118,62 132,74 148,75 V93 C135,92 124,87 116,78 Z"
                fill="#25F4EE"
              />
            </g>
            <g transform="translate(5,4)">
              <path
                d="M116,44 V120 C116,138 102,152 84,152 C66,152 52,138 52,120 C52,102 66,88 84,88 C88,88 92,89 95,90 V109 C92,107 88,106 84,106 C76,106 70,112 70,120 C70,128 76,134 84,134 C92,134 98,128 98,120 V44 H116 C118,62 132,74 148,75 V93 C135,92 124,87 116,78 Z"
                fill="#FE2C55"
              />
            </g>
            <path
              d="M116,44 V120 C116,138 102,152 84,152 C66,152 52,138 52,120 C52,102 66,88 84,88 C88,88 92,89 95,90 V109 C92,107 88,106 84,106 C76,106 70,112 70,120 C70,128 76,134 84,134 C92,134 98,128 98,120 V44 H116 C118,62 132,74 148,75 V93 C135,92 124,87 116,78 Z"
              fill="#FFFFFF"
            />
          </>
        );
      case "b21": // Microsoft
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F8FAFC" />
            <rect x="42" y="42" width="54" height="54" fill="#F25022" />
            <rect x="104" y="42" width="54" height="54" fill="#7FBA00" />
            <rect x="42" y="104" width="54" height="54" fill="#00A4EF" />
            <rect x="104" y="104" width="54" height="54" fill="#FFB900" />
          </>
        );
      case "b22": // Google Chrome
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <defs>
              <clipPath id={`ch_${uid}`}>
                <circle cx="100" cy="100" r="68" />
              </clipPath>
            </defs>
            <g clipPath={`url(#ch_${uid})`}>
              {/* Red top segment */}
              <path d="M100,72 H174 V26 H28 L74,112 Z" fill="#EA4335" />
              {/* Yellow right segment */}
              <path d="M100,72 H174 V174 H88 L124,114 Z" fill="#FBBC04" />
              {/* Green left-bottom segment */}
              <path d="M26,48 L76,114 L124,114 L88,174 H26 Z" fill="#34A853" />
            </g>
            <circle cx="100" cy="100" r="31" fill="#FFFFFF" />
            <circle cx="100" cy="100" r="24" fill="#4285F4" />
          </>
        );
      case "b23": // Google Drive
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            {/* Left Green bar */}
            <polygon points="78,44 100,82 56,156 34,118" fill="#0F9D58" />
            {/* Right Yellow bar */}
            <polygon points="78,44 122,44 166,118 122,118" fill="#FFC107" />
            {/* Bottom Blue bar */}
            <polygon points="56,156 144,156 166,118 78,118" fill="#4285F4" />
          </>
        );
      case "b24": // Xbox
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#0E1116" />
            <defs>
              <clipPath id={`xb_${uid}`}>
                <circle cx="100" cy="100" r="66" />
              </clipPath>
            </defs>
            <circle cx="100" cy="100" r="66" fill="#107C10" />
            <g clipPath={`url(#xb_${uid})`} fill="none" stroke="#FFFFFF" strokeWidth="18" strokeLinecap="round">
              <path d="M46,52 Q100,86 154,156" />
              <path d="M154,52 Q100,86 46,156" />
            </g>
            <circle cx="100" cy="100" r="66" fill="none" stroke="#107C10" strokeWidth="4" />
          </>
        );
      case "b25": // Nintendo Switch
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#E60012" />
            {/* Left hollow Joy-Con */}
            <path
              d="M84,42 H66 C52,42 42,52 42,66 V134 C42,148 52,158 66,158 H84 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="11"
              strokeLinejoin="round"
            />
            <circle cx="64" cy="76" r="10.5" fill="#FFFFFF" />
            {/* Right solid Joy-Con */}
            <path
              d="M112,38 H134 C150,38 162,50 162,66 V134 C162,150 150,162 134,162 H112 Z"
              fill="#FFFFFF"
            />
            <circle cx="136" cy="116" r="11" fill="#E60012" />
          </>
        );
      case "b26": // Figma
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#1E1E1E" />
            <path d="M62,58 A22,22 0 0,1 84,36 H100 V80 H84 A22,22 0 0,1 62,58 Z" fill="#F24E1E" />
            <path d="M100,36 H116 A22,22 0 0,1 116,80 H100 Z" fill="#FF7262" />
            <path d="M62,102 A22,22 0 0,1 84,80 H100 V124 H84 A22,22 0 0,1 62,102 Z" fill="#A259FF" />
            <circle cx="122" cy="102" r="22" fill="#1ABCFE" />
            <path d="M62,146 A22,22 0 0,1 84,124 H100 V146 A22,22 0 0,1 62,146 Z" fill="#0ACF83" />
          </>
        );
      case "b27": // Slack
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            {/* Top-left Sky Blue */}
            <rect x="44" y="76" width="46" height="19" rx="9.5" fill="#36C5F0" />
            <path d="M80,44 A9.5,9.5 0 1,1 70.5,53.5 V44 Z" fill="#36C5F0" transform="translate(0,14)" />
            <circle cx="80.5" cy="57.5" r="9.5" fill="#36C5F0" />
            {/* Top-right Green */}
            <rect x="104" y="44" width="19" height="46" rx="9.5" fill="#2EB67D" />
            <circle cx="142.5" cy="80.5" r="9.5" fill="#2EB67D" />
            {/* Bottom-right Amber */}
            <rect x="110" y="105" width="46" height="19" rx="9.5" fill="#ECB22E" />
            <circle cx="119.5" cy="142.5" r="9.5" fill="#ECB22E" />
            {/* Bottom-left Magenta */}
            <rect x="77" y="110" width="19" height="46" rx="9.5" fill="#E01E5A" />
            <circle cx="57.5" cy="119.5" r="9.5" fill="#E01E5A" />
          </>
        );
      case "b28": // Dropbox
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <g fill="#0061FF">
              <polygon points="70,46 100,66 70,86 40,66" />
              <polygon points="130,46 160,66 130,86 100,66" />
              <polygon points="40,106 70,86 100,106 70,126" />
              <polygon points="100,106 130,86 160,106 130,126" />
              <polygon points="70,132 100,112 130,132 100,152" />
            </g>
          </>
        );
      case "b29": // Domino's
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <g transform="translate(100,100) rotate(45)">
              <rect x="-34" y="-66" width="68" height="62" rx="10" fill="#E31837" />
              <circle cx="0" cy="-35" r="10.5" fill="#FFFFFF" />
              <rect x="-34" y="4" width="68" height="62" rx="10" fill="#006491" />
              <circle cx="-14" cy="22" r="9.5" fill="#FFFFFF" />
              <circle cx="14" cy="48" r="9.5" fill="#FFFFFF" />
            </g>
          </>
        );
      case "b30": // Olympic Games
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <g fill="none" strokeWidth="8.5">
              <circle cx="50" cy="86" r="24" stroke="#0081C8" />
              <circle cx="100" cy="86" r="24" stroke="#111111" />
              <circle cx="150" cy="86" r="24" stroke="#EE334E" />
              <circle cx="75" cy="114" r="24" stroke="#FCB131" />
              <circle cx="125" cy="114" r="24" stroke="#00A651" />
            </g>
          </>
        );
      case "b31": // Gojek (Solv icon)
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <path
              d="M72,150 A58,58 0 1,1 128,150"
              fill="none"
              stroke="#00AA13"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <circle cx="100" cy="100" r="23" fill="#00AA13" />
          </>
        );
      case "b32": // Pertamina
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            {/* Skewed iconic forward P-arrow bars */}
            <polygon points="88,42 134,42 120,74 74,74" fill="#ED1C24" />
            <polygon points="104,80 154,80 140,114 90,114" fill="#8DC63F" />
            <polygon points="56,120 112,120 96,158 40,158" fill="#0072BC" />
            <polygon points="74,80 96,80 82,114 60,114" fill="#0072BC" />
          </>
        );
      case "b33": // WhatsApp
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#25D366" />
            <path
              d="M100,40 C66,40 40,66 40,99 C40,111 44,122 50,131 L42,160 L72,152 C80,157 90,159 100,159 C134,159 160,133 160,99 C160,66 134,40 100,40 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <path
              d="M76,74 C72,74 68,80 68,86 C68,104 92,128 112,130 C118,130 126,126 128,120 L118,112 L111,117 C103,114 87,100 84,91 L90,84 Z"
              fill="#FFFFFF"
            />
          </>
        );
      case "b34": // Snapchat
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFC00" />
            <path
              d="M100,42 C74,42 62,62 62,88 C62,96 63,102 63,102 C56,101 50,104 51,110 C52,114 59,116 64,118 C61,128 52,137 38,140 C42,146 52,148 64,148 C68,154 74,158 84,154 C90,152 96,158 100,158 C104,158 110,152 116,154 C126,158 132,154 136,148 C148,148 158,146 162,140 C148,137 139,128 136,118 C141,116 148,114 149,110 C150,104 144,101 137,102 C137,102 138,96 138,88 C138,62 126,42 100,42 Z"
              fill="#FFFFFF"
              stroke="#111111"
              strokeWidth="7"
              strokeLinejoin="round"
            />
          </>
        );
      case "b35": // Discord
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#5865F2" />
            <path
              d="M138,62 C128,57 118,54 108,52 L104,60 C97,59 91,59 84,60 L80,52 C70,54 60,57 50,62 C34,88 28,114 32,138 C44,147 56,152 68,156 L74,145 C68,143 63,140 58,137 C60,135 61,134 62,133 C82,142 106,142 126,133 C127,134 128,135 130,137 C125,140 120,143 114,145 L120,156 C132,152 144,147 156,138 C160,110 152,85 138,62 Z"
              fill="#FFFFFF"
              transform="translate(6,0)"
            />
            <ellipse cx="78" cy="108" rx="11" ry="13" fill="#5865F2" />
            <ellipse cx="122" cy="108" rx="11" ry="13" fill="#5865F2" />
          </>
        );
      case "b36": // Twitch
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#9146FF" />
            <polygon points="48,38 158,38 158,116 128,146 98,146 76,166 76,146 48,146" fill="#FFFFFF" />
            <polygon points="62,52 144,52 144,108 122,130 92,130 78,142 78,130 62,130" fill="#9146FF" />
            <rect x="92" y="72" width="12" height="32" rx="2" fill="#FFFFFF" />
            <rect x="118" y="72" width="12" height="32" rx="2" fill="#FFFFFF" />
          </>
        );
      case "b37": // Beats
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#F8FAFC" />
            <circle cx="100" cy="100" r="68" fill="#E01F3D" />
            <line x1="74" y1="36" x2="74" y2="108" stroke="#FFFFFF" strokeWidth="14" />
            <circle cx="100" cy="108" r="32" fill="none" stroke="#FFFFFF" strokeWidth="14" />
          </>
        );
      case "b38": // Chanel
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#FFFFFF" />
            <path
              d="M114,68 A40,40 0 1,0 114,132"
              fill="none"
              stroke="#111111"
              strokeWidth="16"
            />
            <path
              d="M86,68 A40,40 0 1,1 86,132"
              fill="none"
              stroke="#111111"
              strokeWidth="16"
            />
          </>
        );
      case "b39": // Rolex
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#006039" />
            <path
              d="M62,148 L44,76 L72,118 L72,62 L90,114 L100,52 L110,114 L128,62 L128,118 L156,76 L138,148 Z"
              fill="#D4AF37"
              stroke="#A17F1A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <ellipse cx="100" cy="148" rx="38" ry="11" fill="#006039" stroke="#D4AF37" strokeWidth="6" />
            {[
              [44, 72],
              [72, 58],
              [100, 48],
              [128, 58],
              [156, 72],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="6.5" fill="#E5C158" />
            ))}
          </>
        );
      case "b40": // Volkswagen
        return (
          <>
            <rect width="200" height="200" rx="34" fill="#001E50" />
            <circle cx="100" cy="100" r="66" fill="none" stroke="#FFFFFF" strokeWidth="9" />
            <path
              d="M66,46 L100,104 L134,46"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M46,82 L76,152 L100,110 L124,152 L154,82"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
      default:
        return <rect width="200" height="200" rx="34" fill="#1c202c" />;
    }
  };

  return (
    <div
      className={`rounded-3xl overflow-hidden shadow-[0_18px_44px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/15 select-none ${className}`}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full block"
        role="img"
        aria-label="Brand logo puzzle"
      >
        {renderMark()}
      </svg>
    </div>
  );
}
