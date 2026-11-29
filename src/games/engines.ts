import type { GameEngine } from "@/types/game";
import { codenamesEngine } from "./codenames/engine";
import { connect4Engine } from "./connect-4/engine";
import { fakeArtistEngine } from "./fake-artist/engine";
import { justOneEngine } from "./just-one/engine";
import { ludoEngine } from "./ludo/engine";
import { mrWhiteEngine } from "./mr-white/engine";
import { spyfallEngine } from "./spyfall/engine";
import { ularTanggaEngine } from "./ular-tangga/engine";
import { wavelengthEngine } from "./wavelength/engine";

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
  spyfall: spyfallEngine,
  wavelength: wavelengthEngine,
  "just-one": justOneEngine,
  "connect-4": connect4Engine,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameEngine(gameId: string): GameEngine<any, any, any> | null {
  return GAME_ENGINES[gameId] ?? null;
}
