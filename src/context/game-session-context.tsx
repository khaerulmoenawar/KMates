"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useGameSession } from "@/lib/session/use-game-session";
import type { GameSessionView, SessionMode } from "@/types/game";

const GameSessionContext = createContext<GameSessionView | null>(null);

interface GameSessionProviderProps {
  mode: SessionMode;
  roomCode?: string;
  initialGameId?: string;
  children: ReactNode;
}

/**
 * Shared Dual-Mode GameSessionProvider wrapping both Online (Supabase Realtime)
 * and Local (Pass & Play) sessions, exposing synchronized MatchSeriesState,
 * animation cues, and game controls to nested HUD, Recap, and Game components.
 */
export function GameSessionProvider({
  mode,
  roomCode,
  initialGameId = "mr-white",
  children,
}: GameSessionProviderProps) {
  const session = useGameSession({ mode, roomCode, initialGameId });
  return (
    <GameSessionContext.Provider value={session}>
      {children}
    </GameSessionContext.Provider>
  );
}

export function useActiveGameSession(): GameSessionView {
  const ctx = useContext(GameSessionContext);
  if (!ctx) {
    throw new Error("useActiveGameSession must be used inside GameSessionProvider");
  }
  return ctx;
}

export function useOptionalGameSession(): GameSessionView | null {
  return useContext(GameSessionContext);
}
