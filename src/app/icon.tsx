import { ImageResponse } from "next/og";

export function generateImageMetadata() {
  return [
    {
      contentType: "image/png",
      size: { width: 32, height: 32 },
      id: "32",
    },
    {
      contentType: "image/png",
      size: { width: 64, height: 64 },
      id: "64",
    },
  ];
}

export default async function Icon({
  id,
}: {
  id: Promise<string>;
}) {
  const resolvedId = await id;
  const dim = resolvedId === "32" ? 32 : 64;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0D0F14",
          borderRadius: dim === 32 ? 8 : 16,
        }}
      >
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="4"
            y="4"
            width="56"
            height="56"
            rx="15"
            fill="#151821"
            stroke="#F59E0B"
            strokeWidth="3"
          />
          <rect x="16" y="16" width="9" height="32" rx="3.5" fill="#F5F2EB" />
          <path
            d="M28 32L42.5 17.5C44 16 46.5 16 48 17.5C49.5 19 49.5 21.5 48 23L36 35L28 32Z"
            fill="#F59E0B"
          />
          <path
            d="M28 32L36 29L48 41C49.5 42.5 49.5 45 48 46.5C46.5 48 44 48 42.5 46.5L28 32Z"
            fill="#FBBF24"
          />
          <circle cx="49" cy="14" r="4" fill="#38B27A" />
        </svg>
      </div>
    ),
    {
      width: dim,
      height: dim,
    }
  );
}
