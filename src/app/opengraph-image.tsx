import { ImageResponse } from "next/og";

export const alt = "KMates";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const pills = ["30 Tabletop & Trivia Games", "Online Room Codes", "Pass & Play", "AI Bots"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 76px",
          background:
            "radial-gradient(110% 80% at 50% 0%, rgba(245, 158, 11, 0.16) 0%, rgba(13, 15, 20, 0) 60%), radial-gradient(70% 70% at 90% 100%, rgba(56, 178, 122, 0.12) 0%, rgba(13, 15, 20, 0) 55%), #0D0F14",
          color: "#F5F2EB",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "10px 18px",
              borderRadius: 999,
              background: "rgba(21, 24, 33, 0.9)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              fontSize: 20,
              color: "#F59E0B",
              letterSpacing: "0.14em",
              fontWeight: 700,
            }}
          >
            <span>TABLETOP NIGHT-IN</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div style={{ width: 14, height: 14, borderRadius: 999, background: "#F59E0B" }} />
            <div style={{ width: 14, height: 14, borderRadius: 999, background: "#38B27A" }} />
            <div style={{ width: 14, height: 14, borderRadius: 999, background: "#4A90E2" }} />
            <div style={{ width: 14, height: 14, borderRadius: 999, background: "#E05252" }} />
          </div>
        </div>

        {/* Centerpiece emblem + KMates wordmark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 44,
          }}
        >
          <div
            style={{
              width: 196,
              height: 196,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 42,
              background: "#151821",
              border: "2px solid rgba(255, 255, 255, 0.12)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
            }}
          >
            <svg
              width="148"
              height="148"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="10"
                y="6"
                width="44"
                height="48"
                rx="12"
                transform="rotate(7 32 30)"
                fill="#1E2430"
                stroke="rgba(245, 158, 11, 0.45)"
                strokeWidth="1.8"
              />
              <rect
                x="6"
                y="8"
                width="48"
                height="48"
                rx="13"
                fill="#151821"
                stroke="rgba(255, 255, 255, 0.18)"
                strokeWidth="2"
              />
              <rect x="17" y="19" width="7.5" height="26" rx="3" fill="#F5F2EB" />
              <path
                d="M27.5 31.5L39.5 19.5C40.7 18.3 42.7 18.3 43.9 19.5C45.1 20.7 45.1 22.7 43.9 23.9L34.4 33.4L27.5 31.5Z"
                fill="#F59E0B"
              />
              <path
                d="M27.5 32.5L34.4 30.6L43.9 40.1C45.1 41.3 45.1 43.3 43.9 44.5C42.7 45.7 40.7 45.7 39.5 44.5L27.5 32.5Z"
                fill="#FBBF24"
              />
              <circle cx="45.5" cy="16.5" r="3.4" fill="#38B27A" />
            </svg>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 108,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                lineHeight: 1,
              }}
            >
              <span style={{ color: "#F5F2EB" }}>K</span>
              <span style={{ color: "#F59E0B" }}>Mates</span>
            </div>
            <div
              style={{
                fontSize: 30,
                color: "#9AA6B2",
                maxWidth: 740,
                lineHeight: 1.35,
              }}
            >
              Instant multiplayer board & party games across devices or on one shared screen.
            </div>
          </div>
        </div>

        {/* Bottom feature pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          {pills.map((pill) => (
            <div
              key={pill}
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: 16,
                background: "#151821",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                fontSize: 22,
                fontWeight: 600,
                color: "#F5F2EB",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
