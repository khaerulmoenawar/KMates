import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 30% 20%, #1F2433 0%, #0D0F14 75%)",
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
    ),
    {
      ...size,
    }
  );
}
