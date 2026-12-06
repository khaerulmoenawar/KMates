"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { GameModuleLoading } from "@/components/session/game-loading";
import type { GameComponentProps, GamePlugin } from "@/types/game";
import { getCatalogGame } from "./catalog";

/**
 * Code-split dynamic module registry.
 * Mobile devices only download JavaScript for the active game rather than the whole catalog.
 */
const DYNAMIC_GAME_COMPONENTS: Record<string, ComponentType<GameComponentProps>> = {
  // Phase 1
  "mr-white": dynamic(() => import("./mr-white/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  codenames: dynamic(() => import("./codenames/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "fake-artist": dynamic(() => import("./fake-artist/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "ular-tangga": dynamic(() => import("./ular-tangga/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  ludo: dynamic(() => import("./ludo/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 2
  spyfall: dynamic(() => import("./spyfall/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  wavelength: dynamic(() => import("./wavelength/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "just-one": dynamic(() => import("./just-one/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "connect-4": dynamic(() => import("./connect-4/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 3
  "love-letter": dynamic(() => import("./love-letter/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  skull: dynamic(() => import("./skull/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "liars-dice": dynamic(() => import("./liars-dice/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  blackjack: dynamic(() => import("./blackjack/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 4
  "one-night-werewolf": dynamic(() => import("./one-night-werewolf/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "herd-mentality": dynamic(() => import("./herd-mentality/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "cockroach-poker": dynamic(() => import("./cockroach-poker/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  chess: dynamic(() => import("./chess/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 5
  "camel-up": dynamic(() => import("./camel-up/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  telestrations: dynamic(() => import("./telestrations/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  monikers: dynamic(() => import("./monikers/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  avalon: dynamic(() => import("./avalon/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 6 (Complete 24/24 Catalog)
  jinxo: dynamic(() => import("./jinxo/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "deception-hong-kong": dynamic(() => import("./deception-hong-kong/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "blood-on-the-clocktower": dynamic(() => import("./blood-on-the-clocktower/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  // Phase 7 — Quiz & Visual Guessing Arena (30/30 Catalog)
  "flag-dash": dynamic(() => import("./flag-dash/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "club-crest": dynamic(() => import("./club-crest/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "brand-blitz": dynamic(() => import("./brand-blitz/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "landmark-rush": dynamic(() => import("./landmark-rush/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "higher-lower": dynamic(() => import("./higher-lower/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
  "trivia-arena": dynamic(() => import("./trivia-arena/game"), {
    ssr: false,
    loading: GameModuleLoading,
  }),
};

export function getGamePlugin(gameId: string): GamePlugin | null {
  const meta = getCatalogGame(gameId);
  const Component = DYNAMIC_GAME_COMPONENTS[gameId];
  if (!meta || !Component) return null;
  return { meta, Component };
}
