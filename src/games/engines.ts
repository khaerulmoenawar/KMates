import type { GameEngine } from "@/types/game";
import { codenamesEngine } from "./codenames/engine";
import { fakeArtistEngine } from "./fake-artist/engine";
import { ludoEngine } from "./ludo/engine";
import { mrWhiteEngine } from "./mr-white/engine";
import { ularTanggaEngine } from "./ular-tangga/engine";

/**
 * Pure server- and client-safe game engine map (zero React or DOM imports).
 * Used identically by LocalDeviceAdapter (in-browser) and Next.js server API routes
 * (authoritative anti-cheat execution for OnlineSupabaseAdapter).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_ENGINES: Record<string, GameEngine<any, any, any>> = {
  "mr-white": mrWhiteEngine,
  codenames: codenamesEngine,
  "fake-artist": fakeArtistEngine,
  "ular-tangga": ularTanggaEngine,
  ludo: ludoEngine,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameEngine(gameId: string): GameEngine<any, any, any> | null {
  return GAME_ENGINES[gameId] ?? null;
}
