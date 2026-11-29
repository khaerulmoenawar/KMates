export interface AvatarOption {
  id: string;
  label: string;
  glyph: string;
}

export const PLAYER_AVATARS: AvatarOption[] = [
  { id: "fox", label: "Fox", glyph: "🦊" },
  { id: "owl", label: "Owl", glyph: "🦉" },
  { id: "wolf", label: "Wolf", glyph: "🐺" },
  { id: "bear", label: "Bear", glyph: "🐻" },
  { id: "cat", label: "Cat", glyph: "🐱" },
  { id: "tiger", label: "Tiger", glyph: "🐯" },
  { id: "panda", label: "Panda", glyph: "🐼" },
  { id: "frog", label: "Frog", glyph: "🐸" },
  { id: "octopus", label: "Octopus", glyph: "🐙" },
  { id: "dragon", label: "Dragon", glyph: "🐲" },
  { id: "penguin", label: "Penguin", glyph: "🐧" },
  { id: "raccoon", label: "Raccoon", glyph: "🦝" },
  { id: "lion", label: "Lion", glyph: "🦁" },
  { id: "rabbit", label: "Rabbit", glyph: "🐰" },
  { id: "shark", label: "Shark", glyph: "🦈" },
  { id: "bot", label: "Bot", glyph: "🤖" },
];

/**
 * Distinct, color-blind-aware high-contrast tabletop player colors
 * tuned for dark slate surfaces (no muddy purples).
 */
export const PLAYER_COLORS: string[] = [
  "#E5A93C", // Warm Brass / Amber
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

export function getAvatarGlyph(avatarId: string): string {
  return PLAYER_AVATARS.find((a) => a.id === avatarId)?.glyph ?? "🎲";
}
