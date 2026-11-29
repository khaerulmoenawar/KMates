import { cn } from "@/lib/utils";

interface AvatarSvgProps {
  avatarId: string;
  color?: string;
  className?: string;
}

/**
 * Original geometric vector avatar emblems for KMates players.
 * Zero Unicode emojis — crisp scalable SVG marks tuned for dark obsidian badges.
 */
export function AvatarSvg({
  avatarId,
  color = "#F59E0B",
  className,
}: AvatarSvgProps) {
  const stroke = "#F5F2EB";

  const renderShape = () => {
    switch (avatarId) {
      case "fox":
        return (
          <>
            <path d="M5 5L10 9H14L19 5L18 14L12 19L6 14L5 5Z" fill={color} fillOpacity="0.28" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M9 12.5H9.01M15 12.5H15.01" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M10.5 15.5L12 17L13.5 15.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "owl":
        return (
          <>
            <path d="M6 8C6 6 8 5 12 5C16 5 18 6 18 8V15C18 17.5 15.5 19 12 19C8.5 19 6 17.5 6 15V8Z" fill={color} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" />
            <circle cx="9.2" cy="11" r="2.2" stroke={stroke} strokeWidth="1.6" />
            <circle cx="14.8" cy="11" r="2.2" stroke={stroke} strokeWidth="1.6" />
            <path d="M12 13L10.8 15H13.2L12 13Z" fill={color} />
          </>
        );
      case "wolf":
        return (
          <>
            <path d="M6 4.5L9.5 8.5H14.5L18 4.5L19 13L12 19.5L5 13L6 4.5Z" fill={color} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M8.5 11.5L10.2 12.5M15.5 11.5L13.8 12.5" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M10 15.5L12 17L14 15.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "bear":
        return (
          <>
            <circle cx="7.2" cy="7.5" r="2.3" stroke={stroke} strokeWidth="1.6" fill={color} fillOpacity="0.28" />
            <circle cx="16.8" cy="7.5" r="2.3" stroke={stroke} strokeWidth="1.6" fill={color} fillOpacity="0.28" />
            <circle cx="12" cy="13" r="6" fill="#151821" stroke={stroke} strokeWidth="1.7" />
            <circle cx="9.8" cy="12" r="1" fill={stroke} />
            <circle cx="14.2" cy="12" r="1" fill={stroke} />
            <ellipse cx="12" cy="15" rx="2.3" ry="1.6" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1.2" />
          </>
        );
      case "cat":
        return (
          <>
            <path d="M6 6L9.5 9.5H14.5L18 6V14.5C18 17 15.5 19 12 19C8.5 19 6 17 6 14.5V6Z" fill={color} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="9.5" cy="12.5" r="1.1" fill={stroke} />
            <circle cx="14.5" cy="12.5" r="1.1" fill={stroke} />
            <path d="M4 14H7M17 14H20M11 15.5H13" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
      case "tiger":
        return (
          <>
            <circle cx="12" cy="12.5" r="6.5" fill={color} fillOpacity="0.26" stroke={stroke} strokeWidth="1.7" />
            <path d="M12 6V9M9 6.8L10 9.2M15 6.8L14 9.2" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="9.5" cy="12.5" r="1.1" fill={stroke} />
            <circle cx="14.5" cy="12.5" r="1.1" fill={stroke} />
            <path d="M10 15.6C10.8 16.4 13.2 16.4 14 15.6" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
      case "panda":
        return (
          <>
            <circle cx="7.2" cy="7.5" r="2.2" fill={stroke} />
            <circle cx="16.8" cy="7.5" r="2.2" fill={stroke} />
            <circle cx="12" cy="13" r="6" fill={color} fillOpacity="0.22" stroke={stroke} strokeWidth="1.7" />
            <ellipse cx="9.5" cy="12.2" rx="1.7" ry="1.3" fill={stroke} />
            <ellipse cx="14.5" cy="12.2" rx="1.7" ry="1.3" fill={stroke} />
            <path d="M11 15.2H13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case "frog":
        return (
          <>
            <circle cx="8.5" cy="8.5" r="2.3" fill={color} fillOpacity="0.35" stroke={stroke} strokeWidth="1.6" />
            <circle cx="15.5" cy="8.5" r="2.3" fill={color} fillOpacity="0.35" stroke={stroke} strokeWidth="1.6" />
            <path d="M5.5 13.5C5.5 10.8 8.3 9.5 12 9.5C15.7 9.5 18.5 10.8 18.5 13.5C18.5 16.8 15.6 18.5 12 18.5C8.4 18.5 5.5 16.8 5.5 13.5Z" fill="#151821" stroke={stroke} strokeWidth="1.7" />
            <path d="M8.5 14.8C9.8 16 14.2 16 15.5 14.8" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
          </>
        );
      case "octopus":
        return (
          <>
            <path d="M7 11.5C7 8 9.2 5.5 12 5.5C14.8 5.5 17 8 17 11.5C17 13.8 15.5 15 12 15C8.5 15 7 13.8 7 11.5Z" fill={color} fillOpacity="0.28" stroke={stroke} strokeWidth="1.7" />
            <path d="M7 15.5L5.5 18.5M10 15.5L9.5 19M14 15.5L14.5 19M17 15.5L18.5 18.5" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="10" cy="11" r="1" fill={stroke} />
            <circle cx="14" cy="11" r="1" fill={stroke} />
          </>
        );
      case "dragon":
        return (
          <>
            <path d="M5 7L9 9L12 5L15 9L19 7L17.5 15L12 19L6.5 15L5 7Z" fill={color} fillOpacity="0.28" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M9 12L10.8 13M15 12L13.2 13" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <path d="M10 16H14" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case "penguin":
        return (
          <>
            <path d="M7 11C7 7.4 9.2 5.5 12 5.5C14.8 5.5 17 7.4 17 11V16.5C17 17.8 15.2 19 12 19C8.8 19 7 17.8 7 16.5V11Z" fill={color} fillOpacity="0.24" stroke={stroke} strokeWidth="1.7" />
            <circle cx="9.8" cy="10.2" r="1" fill={stroke} />
            <circle cx="14.2" cy="10.2" r="1" fill={stroke} />
            <path d="M10.5 12.6L12 14.5L13.5 12.6H10.5Z" fill={color} />
          </>
        );
      case "raccoon":
        return (
          <>
            <path d="M5.5 7L9 9H15L18.5 7L18 14.5L12 19L6 14.5L5.5 7Z" fill={color} fillOpacity="0.24" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <rect x="7.5" y="10.8" width="9" height="3" rx="1.5" fill={color} fillOpacity="0.55" />
            <circle cx="9.8" cy="12.3" r="0.9" fill={stroke} />
            <circle cx="14.2" cy="12.3" r="0.9" fill={stroke} />
          </>
        );
      case "lion":
        return (
          <>
            <path d="M12 4.5L14.3 6.5L17.3 6.7L17.8 9.7L19.5 12L17.8 14.3L17.3 17.3L14.3 17.5L12 19.5L9.7 17.5L6.7 17.3L6.2 14.3L4.5 12L6.2 9.7L6.7 6.7L9.7 6.5L12 4.5Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="4.3" fill="#151821" stroke={stroke} strokeWidth="1.5" />
            <circle cx="10.5" cy="11.5" r="0.85" fill={stroke} />
            <circle cx="13.5" cy="11.5" r="0.85" fill={stroke} />
          </>
        );
      case "rabbit":
        return (
          <>
            <rect x="8" y="4.5" width="2.8" height="6.5" rx="1.4" fill={color} fillOpacity="0.3" stroke={stroke} strokeWidth="1.5" />
            <rect x="13.2" y="4.5" width="2.8" height="6.5" rx="1.4" fill={color} fillOpacity="0.3" stroke={stroke} strokeWidth="1.5" />
            <circle cx="12" cy="14.3" r="4.8" fill="#151821" stroke={stroke} strokeWidth="1.7" />
            <circle cx="10.3" cy="13.7" r="0.9" fill={stroke} />
            <circle cx="13.7" cy="13.7" r="0.9" fill={stroke} />
            <circle cx="12" cy="15.5" r="0.9" fill={color} />
          </>
        );
      case "shark":
        return (
          <>
            <path d="M12 4.5L18.5 13L15.5 18.5H8.5L5.5 13L12 4.5Z" fill={color} fillOpacity="0.26" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="9.6" cy="12" r="1" fill={stroke} />
            <circle cx="14.4" cy="12" r="1" fill={stroke} />
            <path d="M9 15.5L10.5 14.3L12 15.5L13.5 14.3L15 15.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "bot":
        return (
          <>
            <path d="M12 4.5V7.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="4.5" r="1.2" fill={color} />
            <rect x="5.5" y="7.5" width="13" height="10.5" rx="3" fill={color} fillOpacity="0.26" stroke={stroke} strokeWidth="1.7" />
            <rect x="8.3" y="10.6" width="2.4" height="2.4" rx="0.6" fill={stroke} />
            <rect x="13.3" y="10.6" width="2.4" height="2.4" rx="0.6" fill={stroke} />
            <path d="M9.5 15.3H14.5" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <polygon points="12,4.5 19,12 12,19.5 5,12" fill={color} fillOpacity="0.28" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="2.2" fill={color} />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-full", className)}
      aria-hidden="true"
    >
      {renderShape()}
    </svg>
  );
}
