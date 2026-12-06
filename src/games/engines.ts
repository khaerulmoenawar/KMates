import type { GameEngine } from "@/types/game";
import { avalonEngine } from "./avalon/engine";
import { blackjackEngine } from "./blackjack/engine";
import { clocktowerEngine } from "./blood-on-the-clocktower/engine";
import { brandBlitzEngine } from "./brand-blitz/engine";
import { camelUpEngine } from "./camel-up/engine";
import { chessEngine } from "./chess/engine";
import { clubCrestEngine } from "./club-crest/engine";
import { cockroachPokerEngine } from "./cockroach-poker/engine";
import { codenamesEngine } from "./codenames/engine";
import { connect4Engine } from "./connect-4/engine";
import { deceptionEngine } from "./deception-hong-kong/engine";
import { fakeArtistEngine } from "./fake-artist/engine";
import { flagDashEngine } from "./flag-dash/engine";
import { herdMentalityEngine } from "./herd-mentality/engine";
import { higherLowerEngine } from "./higher-lower/engine";
import { jinxoEngine } from "./jinxo/engine";
import { justOneEngine } from "./just-one/engine";
import { landmarkRushEngine } from "./landmark-rush/engine";
import { liarsDiceEngine } from "./liars-dice/engine";
import { loveLetterEngine } from "./love-letter/engine";
import { ludoEngine } from "./ludo/engine";
import { monikersEngine } from "./monikers/engine";
import { mrWhiteEngine } from "./mr-white/engine";
import { oneNightWerewolfEngine } from "./one-night-werewolf/engine";
import { skullEngine } from "./skull/engine";
import { spyfallEngine } from "./spyfall/engine";
import { telestrationsEngine } from "./telestrations/engine";
import { triviaArenaEngine } from "./trivia-arena/engine";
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
  // Phase 4
  "one-night-werewolf": oneNightWerewolfEngine,
  "herd-mentality": herdMentalityEngine,
  "cockroach-poker": cockroachPokerEngine,
  chess: chessEngine,
  // Phase 5
  "camel-up": camelUpEngine,
  telestrations: telestrationsEngine,
  monikers: monikersEngine,
  avalon: avalonEngine,
  // Phase 6
  jinxo: jinxoEngine,
  "deception-hong-kong": deceptionEngine,
  "blood-on-the-clocktower": clocktowerEngine,
  // Phase 7 — Quiz & Visual Guessing Arena (30/30 Catalog)
  "flag-dash": flagDashEngine,
  "club-crest": clubCrestEngine,
  "brand-blitz": brandBlitzEngine,
  "landmark-rush": landmarkRushEngine,
  "higher-lower": higherLowerEngine,
  "trivia-arena": triviaArenaEngine,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameEngine(gameId: string): GameEngine<any, any, any> | null {
  return GAME_ENGINES[gameId] ?? null;
}
