import {
  Bell,
  Bird,
  Bug,
  Coins,
  Compass,
  Crosshair,
  Eye,
  Feather,
  FileText,
  Fingerprint,
  Flame,
  FlaskConical,
  KeyRound,
  Landmark,
  Lock,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Watch,
  Wrench,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Geometric vector silhouettes for Camel Up racing tokens */
export function CamelTokenSvg({
  color,
  className,
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-4 h-4 shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M4 17V12.5C4 10.5 6 9 7.8 9C9.3 9 10 10.5 11.2 10.5C12.4 10.5 13 8.5 14.5 8.5C15.8 8.5 16.5 9.8 17.4 9.8L18.5 7.5H20.5L21 9.5L19.2 11V17M6.5 17V13.5M14.5 17V13.5"
        stroke={color ?? "currentColor"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp geometric SVG card suits for Blackjack & card games */
export function CardSuitSvg({
  suit,
  className,
}: {
  suit: "S" | "H" | "D" | "C";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-3.5 h-3.5 inline-block shrink-0", className)}
      aria-hidden="true"
    >
      {suit === "H" && (
        <path d="M12 20.5L4.4 12.9C2.5 11 2.5 7.9 4.4 6C6.3 4.1 9.3 4.1 11.2 6L12 6.8L12.8 6C14.7 4.1 17.7 4.1 19.6 6C21.5 7.9 21.5 11 19.6 12.9L12 20.5Z" />
      )}
      {suit === "D" && <path d="M12 3L20 12L12 21L4 12L12 3Z" />}
      {suit === "S" && (
        <path d="M12 3.5L19.2 11.4C20.8 13.1 20.4 15.8 18.4 17C16.6 18 14.4 17.4 13.4 15.8L14.5 20.5H9.5L10.6 15.8C9.6 17.4 7.4 18 5.6 17C3.6 15.8 3.2 13.1 4.8 11.4L12 3.5Z" />
      )}
      {suit === "C" && (
        <path d="M12 4C10 4 8.5 5.5 8.5 7.5C8.5 8.6 9 9.5 9.8 10.1C9.2 9.9 8.6 9.8 8 9.8C6 9.8 4.5 11.3 4.5 13.3C4.5 15.3 6 16.8 8 16.8C9.4 16.8 10.6 16 11.1 14.9L10 20.5H14L12.9 14.9C13.4 16 14.6 16.8 16 16.8C18 16.8 19.5 15.3 19.5 13.3C19.5 11.3 18 9.8 16 9.8C15.4 9.8 14.8 9.9 14.2 10.1C15 9.5 15.5 8.6 15.5 7.5C15.5 5.5 14 4 12 4Z" />
      )}
    </svg>
  );
}

/** Clean geometric vector chess pieces (Zero Unicode chess glyphs) */
export function ChessPieceSvg({
  type,
  color,
  className,
}: {
  type: "k" | "q" | "r" | "b" | "n" | "p";
  color: "w" | "b";
  className?: string;
}) {
  const fill = color === "w" ? "#F5F2EB" : "#181C26";
  const stroke = color === "w" ? "#151821" : "#F59E0B";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-[76%] h-[76%]", className)}
      aria-hidden="true"
    >
      {type === "p" && (
        <>
          <circle cx="16" cy="10" r="4.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M12.5 15.5H19.5L21 24H11L12.5 15.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8.5" y="24" width="15" height="3.5" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
      {type === "r" && (
        <>
          <path d="M9 6H12.5V9H14.5V6H17.5V9H19.5V6H23V12L20.5 14V23.5H11.5V14L9 12V6Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8" y="23.5" width="16" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
      {type === "n" && (
        <>
          <path d="M11 23.5L12.5 16L9 14L10.5 8.5L15 6L21 9.5L22 16L19.5 18.5L21 23.5H11Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="14.5" cy="10.5" r="1.2" fill={stroke} />
          <rect x="8" y="23.5" width="16" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
      {type === "b" && (
        <>
          <circle cx="16" cy="6.2" r="2" fill={fill} stroke={stroke} strokeWidth="1.8" />
          <path d="M16 8.5C12.2 11 11 14.5 12 18.5L10.5 23.5H21.5L20 18.5C21 14.5 19.8 11 16 8.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 14L18 18" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="23.5" width="16" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
      {type === "q" && (
        <>
          <path d="M6.5 10L11 17L16 8.5L21 17L25.5 10L22.5 23.5H9.5L6.5 10Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="6.5" cy="9" r="1.6" fill={stroke} />
          <circle cx="16" cy="7" r="1.8" fill={stroke} />
          <circle cx="25.5" cy="9" r="1.6" fill={stroke} />
          <rect x="8" y="23.5" width="16" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
      {type === "k" && (
        <>
          <path d="M16 4.5V9.5M13.5 7H18.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M9.5 11.5H22.5L20.5 23.5H11.5L9.5 11.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8" y="23.5" width="16" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

/** Geometric vector silhouettes for Cockroach Poker critters */
export function CritterSvg({
  critter,
  color,
  className,
}: {
  critter: string;
  color?: string;
  className?: string;
}) {
  const stroke = color ?? "currentColor";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-6 h-6 shrink-0", className)}
      aria-hidden="true"
    >
      {critter === "spider" && (
        <>
          <circle cx="12" cy="13" r="4" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="1.8" />
          <circle cx="12" cy="7.5" r="2.2" fill={stroke} fillOpacity="0.35" stroke={stroke} strokeWidth="1.6" />
          <path d="M8 11L4 8M8 13L3.5 13.5M8.5 15L4.5 18.5M16 11L20 8M16 13L20.5 13.5M15.5 15L19.5 18.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {critter === "moth" && (
        <>
          <path d="M12 8C9 5 4.5 6 4.5 10C4.5 13.5 8 15 11 14L12 13L13 14C16 15 19.5 13.5 19.5 10C19.5 6 15 5 12 8Z" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 7V18" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {critter === "scorpion" && (
        <>
          <path d="M12 16C12 16 16 15 17 11.5C17.8 8.5 16 6 13.5 6" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="10.5" cy="15" r="3.2" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" />
          <path d="M7.5 13.5L5 11L6.5 9.5M8 16.5L5.5 18.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {critter === "toad" && (
        <>
          <circle cx="8.5" cy="8.5" r="2" stroke={stroke} strokeWidth="1.7" />
          <circle cx="15.5" cy="8.5" r="2" stroke={stroke} strokeWidth="1.7" />
          <rect x="5" y="10" width="14" height="8.5" rx="4.2" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="1.7" />
          <path d="M9 15H15" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
      {critter === "bat" && (
        <path d="M3 10C5.5 9.5 7.5 11 9.5 11.5L11 9L12 10.5L13 9L14.5 11.5C16.5 11 18.5 9.5 21 10C19.5 13 18 15 16 15.5C14.8 14.5 13.5 14.5 12 16.5C10.5 14.5 9.2 14.5 8 15.5C6 15 4.5 13 3 10Z" fill={stroke} fillOpacity="0.28" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
      )}
      {(critter === "beetle" ||
        !["spider", "moth", "scorpion", "toad", "bat"].includes(critter)) && (
        <>
          <ellipse cx="12" cy="13.5" rx="5" ry="6" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="1.8" />
          <path d="M12 7.5V19.5M7 11L4.5 9.5M7 15.5L4.5 17M17 11L19.5 9.5M17 15.5L19.5 17M10 7.5L8.5 5M14 7.5L15.5 5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Crisp lucide-react vector emblem for Clocktower Grimoire roles */
export function ClocktowerRoleIcon({
  roleId,
  className,
}: {
  roleId: string;
  className?: string;
}) {
  const cls = cn("w-5 h-5 shrink-0", className);
  switch (roleId) {
    case "bellringer":
      return <Bell className={cls} />;
    case "watchman":
      return <Eye className={cls} />;
    case "oracle":
      return <Sparkles className={cls} />;
    case "undertaker":
      return <Skull className={cls} />;
    case "monk":
      return <Shield className={cls} />;
    case "ravenkeeper":
      return <Bird className={cls} />;
    case "slayer":
      return <Crosshair className={cls} />;
    case "mayor":
      return <Landmark className={cls} />;
    case "nightmare":
      return <Flame className={cls} />;
    case "poisoner":
      return <FlaskConical className={cls} />;
    default:
      return <Flame className={cls} />;
  }
}

/** Crisp lucide-react vector icon for Deception: Case File means & evidence cards */
export function CaseCardIcon({
  glyphKey,
  className,
}: {
  glyphKey: string;
  className?: string;
}) {
  const cls = cn("w-4 h-4 shrink-0", className);
  switch (glyphKey) {
    case "flask":
      return <FlaskConical className={cls} />;
    case "wrench":
      return <Wrench className={cls} />;
    case "zap":
      return <Zap className={cls} />;
    case "flame":
      return <Flame className={cls} />;
    case "bug":
      return <Bug className={cls} />;
    case "sword":
      return <Swords className={cls} />;
    case "target":
      return <Crosshair className={cls} />;
    case "watch":
      return <Watch className={cls} />;
    case "key":
      return <KeyRound className={cls} />;
    case "compass":
      return <Compass className={cls} />;
    case "coin":
      return <Coins className={cls} />;
    case "lock":
      return <Lock className={cls} />;
    case "feather":
      return <Feather className={cls} />;
    case "fingerprint":
      return <Fingerprint className={cls} />;
    case "file":
      return <FileText className={cls} />;
    default:
      return <Search className={cls} />;
  }
}
