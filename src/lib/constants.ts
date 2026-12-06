export interface AvatarOption {
  id: string;
  label: string;
}

export const PLAYER_AVATARS: AvatarOption[] = [
  { id: "fox", label: "Fox" },
  { id: "owl", label: "Owl" },
  { id: "wolf", label: "Wolf" },
  { id: "bear", label: "Bear" },
  { id: "cat", label: "Cat" },
  { id: "tiger", label: "Tiger" },
  { id: "panda", label: "Panda" },
  { id: "frog", label: "Frog" },
  { id: "octopus", label: "Octopus" },
  { id: "dragon", label: "Dragon" },
  { id: "penguin", label: "Penguin" },
  { id: "raccoon", label: "Raccoon" },
  { id: "lion", label: "Lion" },
  { id: "rabbit", label: "Rabbit" },
  { id: "shark", label: "Shark" },
  { id: "bot", label: "Bot" },
];

/**
 * Distinct, color-blind-aware high-contrast tabletop player colors
 * tuned for obsidian dark surfaces.
 */
export const PLAYER_COLORS: string[] = [
  "#F59E0B", // Warm Amber-Gold
  "#E05252", // Crimson
  "#38B27A", // Emerald
  "#4A90E2", // Cobalt
  "#26B5B0", // Teal
  "#EA7A47", // Terracotta
  "#D96B90", // Rose
  "#84C341", // Lime Leaf
  "#54B4E8", // Sky Blue
  "#F0C84B", // Sun Gold
  "#E86F68", // Coral
  "#68C49E", // Mint Jade
  "#CF8B50", // Ochre
  "#6AA4D9", // Steel Blue
  "#B5C452", // Olive Gold
  "#E095A8", // Dusty Blush
];

export const TIMER_PRESETS: Array<{ label: string; seconds: number }> = [
  { label: "Off", seconds: 0 },
  { label: "15s", seconds: 15 },
  { label: "30s", seconds: 30 },
  { label: "60s", seconds: 60 },
  { label: "90s", seconds: 90 },
  { label: "2m", seconds: 120 },
];

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export const BOT_NAMES = [
  "Atlas Bot",
  "Kibo Bot",
  "Nova Bot",
  "Tango Bot",
  "Vega Bot",
  "Echo Bot",
];

export function getAvatarLabel(avatarId: string): string {
  return PLAYER_AVATARS.find((a) => a.id === avatarId)?.label ?? "Player";
}
