import { randomInt } from "@/lib/utils";

export function rollDie(sides = 6): number {
  return randomInt(1, sides);
}

// =============================================================================
// Ular Tangga (Snakes & Ladders) 10x10 Board Geometry
// =============================================================================

export interface BoardLink {
  from: number;
  to: number;
}

export const ULAR_TANGGA_LADDERS: BoardLink[] = [
  { from: 4, to: 25 },
  { from: 13, to: 46 },
  { from: 33, to: 49 },
  { from: 42, to: 63 },
  { from: 50, to: 69 },
  { from: 62, to: 81 },
  { from: 74, to: 92 },
];

export const ULAR_TANGGA_SNAKES: BoardLink[] = [
  { from: 27, to: 5 },
  { from: 40, to: 3 },
  { from: 43, to: 18 },
  { from: 54, to: 31 },
  { from: 66, to: 45 },
  { from: 76, to: 58 },
  { from: 89, to: 53 },
  { from: 99, to: 41 },
];

export interface GridCoord {
  row: number;
  col: number;
}

/**
 * Converts a 1..100 Ular Tangga square number to 0-indexed (row, col)
 * where row 9 col 0 is square 1 (bottom-left) and row 0 col 0 is square 100 (top-left).
 */
export function squareToGridCoord(square: number): GridCoord {
  const clamped = Math.max(1, Math.min(100, square));
  const rowFromBottom = Math.floor((clamped - 1) / 10);
  const row = 9 - rowFromBottom;
  const offset = (clamped - 1) % 10;
  const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
  return { row, col };
}

/**
 * Converts a 1..100 Ular Tangga square into SVG viewBox center coordinates (0..1000).
 */
export function squareToSvgPoint(square: number): { x: number; y: number } {
  const { row, col } = squareToGridCoord(square);
  return {
    x: col * 100 + 50,
    y: row * 100 + 50,
  };
}

/**
 * Returns squares in visual top-to-bottom, left-to-right grid render order (100 cells).
 */
export function getUlarTanggaGridSquares(): number[] {
  const cells: number[] = [];
  for (let row = 0; row < 10; row++) {
    const rowFromBottom = 9 - row;
    for (let col = 0; col < 10; col++) {
      const offset = rowFromBottom % 2 === 0 ? col : 9 - col;
      cells.push(rowFromBottom * 10 + offset + 1);
    }
  }
  return cells;
}

// =============================================================================
// Ludo 15x15 Cross-Track Board Geometry
// =============================================================================

export type LudoSeatIndex = 0 | 1 | 2 | 3;

export const LUDO_SEAT_COLORS: Record<
  LudoSeatIndex,
  { name: string; hex: string; softBg: string; border: string }
> = {
  0: { name: "Crimson", hex: "#E05252", softBg: "rgba(224, 82, 82, 0.22)", border: "#E05252" },
  1: { name: "Emerald", hex: "#38B27A", softBg: "rgba(56, 178, 122, 0.22)", border: "#38B27A" },
  2: { name: "Amber", hex: "#E5A93C", softBg: "rgba(229, 169, 60, 0.22)", border: "#E5A93C" },
  3: { name: "Cobalt", hex: "#4A90E2", softBg: "rgba(74, 144, 226, 0.22)", border: "#4A90E2" },
};

/**
 * 52 clockwise outer-ring coordinates on a 15x15 grid (0-indexed row, col).
 */
export const LUDO_OUTER_TRACK: readonly GridCoord[] = [
  // 0..4: Seat 0 (Red) start arm going right
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  // 5..10: Up col 6
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  { row: 2, col: 6 }, // 8: Star Safe
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  // 11: Top center turn
  { row: 0, col: 7 },
  // 12..17: Down col 8
  { row: 0, col: 8 },
  { row: 1, col: 8 }, // 13: Seat 1 (Green) Start
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  // 18..23: Right along row 6
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  { row: 6, col: 12 }, // 21: Star Safe
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  // 24: Right center turn
  { row: 7, col: 14 },
  // 25..30: Left along row 8
  { row: 8, col: 14 },
  { row: 8, col: 13 }, // 26: Seat 2 (Amber) Start
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  // 31..36: Down col 8
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  { row: 12, col: 8 }, // 34: Star Safe
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  // 37: Bottom center turn
  { row: 14, col: 7 },
  // 38..43: Up col 6
  { row: 14, col: 6 },
  { row: 13, col: 6 }, // 39: Seat 3 (Cobalt) Start
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  // 44..49: Left along row 8
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  { row: 8, col: 2 }, // 47: Star Safe
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  // 50..51: Left center turn + wrap to 0
  { row: 7, col: 0 },
  { row: 6, col: 0 },
];

export const LUDO_SEAT_START_INDEX: Record<LudoSeatIndex, number> = {
  0: 0,
  1: 13,
  2: 26,
  3: 39,
};

export const LUDO_SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const LUDO_HOME_COLUMNS: Record<LudoSeatIndex, readonly GridCoord[]> = {
  0: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  1: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  2: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  3: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

export const LUDO_YARD_SLOTS: Record<LudoSeatIndex, readonly GridCoord[]> = {
  0: [
    { row: 1.5, col: 1.5 },
    { row: 1.5, col: 3.5 },
    { row: 3.5, col: 1.5 },
    { row: 3.5, col: 3.5 },
  ],
  1: [
    { row: 1.5, col: 10.5 },
    { row: 1.5, col: 12.5 },
    { row: 3.5, col: 10.5 },
    { row: 3.5, col: 12.5 },
  ],
  2: [
    { row: 10.5, col: 10.5 },
    { row: 10.5, col: 12.5 },
    { row: 12.5, col: 10.5 },
    { row: 12.5, col: 12.5 },
  ],
  3: [
    { row: 10.5, col: 1.5 },
    { row: 10.5, col: 3.5 },
    { row: 12.5, col: 1.5 },
    { row: 12.5, col: 3.5 },
  ],
};

export const LUDO_FINISH_SLOTS: Record<LudoSeatIndex, GridCoord> = {
  0: { row: 7, col: 6.35 },
  1: { row: 6.35, col: 7 },
  2: { row: 7, col: 7.65 },
  3: { row: 7.65, col: 7 },
};

export function ludoProgressToTrackIndex(seat: LudoSeatIndex, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_SEAT_START_INDEX[seat] + progress) % 52;
}

/**
 * Resolves any Ludo token's progress (-1 yard, 0..50 track, 51..55 home column, 56 finish)
 * into a 15x15 fractional board coordinate for smooth layoutId positioning.
 */
export function ludoTokenToCoord(
  seat: LudoSeatIndex,
  tokenIndex: number,
  progress: number
): GridCoord {
  if (progress < 0) {
    return LUDO_YARD_SLOTS[seat][tokenIndex % 4];
  }
  if (progress <= 50) {
    const idx = ludoProgressToTrackIndex(seat, progress)!;
    return LUDO_OUTER_TRACK[idx];
  }
  if (progress <= 55) {
    return LUDO_HOME_COLUMNS[seat][progress - 51];
  }
  return LUDO_FINISH_SLOTS[seat];
}
