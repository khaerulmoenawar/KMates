import { cn } from "@/lib/utils";

interface KMatesLogoProps {
  /** Pixel dimensions of the emblem icon (defaults to 36) */
  size?: number;
  /** Render the bold "KMates" wordmark alongside the emblem */
  showWordmark?: boolean;
  /** Optional small mono subtitle below the wordmark */
  subtitle?: string;
  className?: string;
}

/**
 * Original geometric KMates vector emblem:
 * A dark bevelled tabletop die/card tile housing a razor-sharp geometric "K" monogram
 * with warm amber-gold (#F59E0B) facet and an emerald (#38B27A) tabletop pip.
 */
export function KMatesLogoMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {/* Back tilted tabletop card silhouette */}
      <rect
        x="10"
        y="6"
        width="44"
        height="48"
        rx="12"
        transform="rotate(7 32 30)"
        fill="#1E2430"
        stroke="rgba(245, 158, 11, 0.35)"
        strokeWidth="1.5"
      />
      {/* Front obsidian die/tile emblem */}
      <rect
        x="6"
        y="8"
        width="48"
        height="48"
        rx="13"
        fill="#151821"
        stroke="rgba(255, 255, 255, 0.14)"
        strokeWidth="1.75"
      />
      {/* Top chamfer highlight */}
      <path
        d="M19 9.5H41"
        stroke="rgba(255, 255, 255, 0.22)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Bold geometric K stem (warm ivory) */}
      <rect x="17" y="19" width="7" height="26" rx="3" fill="#F5F2EB" />
      {/* Upper diagonal arm (amber-gold) */}
      <path
        d="M27.5 31.5L39.5 19.5C40.7 18.3 42.7 18.3 43.9 19.5C45.1 20.7 45.1 22.7 43.9 23.9L34.4 33.4L27.5 31.5Z"
        fill="#F59E0B"
      />
      {/* Lower diagonal leg (bright gold) */}
      <path
        d="M27.5 32.5L34.4 30.6L43.9 40.1C45.1 41.3 45.1 43.3 43.9 44.5C42.7 45.7 40.7 45.7 39.5 44.5L27.5 32.5Z"
        fill="#FBBF24"
      />
      {/* Tabletop die corner pip (emerald) */}
      <circle cx="45.5" cy="16.5" r="3" fill="#38B27A" />
    </svg>
  );
}

export function KMatesLogo({
  size = 36,
  showWordmark = true,
  subtitle,
  className,
}: KMatesLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5 select-none shrink-0", className)}>
      <KMatesLogoMark size={size} />
      {showWordmark && (
        <span className="flex flex-col leading-none whitespace-nowrap">
          <span className="font-display font-bold tracking-tight text-ink-primary text-base sm:text-lg leading-none">
            <span>K</span>
            <span className="text-brass">Mates</span>
          </span>
          {subtitle && (
            <span className="hidden sm:block mt-0.5 text-[10px] font-mono uppercase tracking-[0.16em] text-ink-muted">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
