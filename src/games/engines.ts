import type { GameEngine } from "@/types/game";
import { blackjackEngine } from "./blackjack/engine";
import { codenamesEngine } from "./codenames/engine";
import { connect4Engine } from "./connect-4/engine";
import { fakeArtistEngine } from "./fake-artist/engine";
import { justOneEngine } from "./just-one/engine";
import { liarsDiceEngine } from "./liars-dice/engine";
import { loveLetterEngine } from "./love-letter/engine";
import { ludoEngine } from "./ludo/engine";
import { mrWhiteEngine } from "./mr-white/engine";
import { skullEngine } from "./skull/engine";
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
  // Phase 1
  "mr-white": mrWhiteEngine,
  codenames: codenamesEngine,
  "fake-artist": fakeArtistEngine,
  "ular-tangga": ularTanggaEngine,
  ludo: ludoEngine,
  // Phase 2
  spyfall: spyfallEngine,
  wavelength: wavelengthEngine,
  "just-one": justOneEngine,
  "connect-4": connect4Engine,
  // Phase 3
  "love-letter": loveLetterEngine,
  skull: skullEngine,
  "liars-dice": liarsDiceEngine,
  blackjack: blackjackEngine,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameEngine(gameId: string): GameEngine<any, any, any> | null {
  return GAME_ENGINES[gameId] ?? null;
}
