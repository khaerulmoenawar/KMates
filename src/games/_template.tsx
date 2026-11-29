"use client";

/**
 * ============================================================================
 * KMates Game Plugin Template (`src/games/_template.tsx`)
 * ============================================================================
 * Use this file as a blueprint to add any upcoming game from `catalog.ts`
 * (e.g., Wavelength, Just One, Spyfall, Love Letter, Skull, Connect 4)
 * WITHOUT modifying any core session, auth, or lobby files!
 *
 * Steps to add a new game in 3 files:
 *   1. Create `src/games/<your-game>/engine.ts` implementing `GameEngine`:
 *      - Split state cleanly into `publicState`, `privateStates`, and `serverSecrets`.
 *      - Register the engine inside `src/games/engines.ts`.
 *   2. Create `src/games/<your-game>/game.tsx` using this template as a starting point.
 *   3. Register a `next/dynamic` loader in `src/games/registry.ts` and flip
 *      `status: "playable"` on the game's entry in `src/games/catalog.ts`.
 * ============================================================================
 */

import { useState } from "react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { Button } from "@/components/ui/button";
import { soundFx } from "@/lib/engines/audio";
import { useTurnTimer } from "@/lib/engines/timer";
import { formatClock } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameComponentProps,
  GameEngine,
} from "@/types/game";

// ----------------------------------------------------------------------------
// 1. Define Split Public / Private / Server-Secret State Types
// ----------------------------------------------------------------------------

interface TemplatePublicState {
  round: number;
  activePlayerId: string;
  revealedPlayerIds: string[];
  turnEndsAt: number | null;
}

interface TemplatePrivateState {
  secretCard: string;
}

interface TemplateServerSecrets {
  winningCard: string;
}

// ----------------------------------------------------------------------------
// 2. Pure Authoritative Game Engine (runs in-browser Locally & on API Online)
// ----------------------------------------------------------------------------

export const templateGameEngine: GameEngine<
  TemplatePublicState,
  TemplatePrivateState,
  TemplateServerSecrets
> = {
  id: "template-example",

  init(ctx): EngineStateBundle<
    TemplatePublicState,
    TemplatePrivateState,
    TemplateServerSecrets
  > {
    const privateStates: Record<string, TemplatePrivateState> = {};
    for (const player of ctx.players) {
      privateStates[player.id] = { secretCard: "Example Secret Card" };
    }

    return {
      phase: "reveal",
      publicState: {
        round: 1,
        activePlayerId: ctx.players[0]?.id ?? "",
        revealedPlayerIds: [],
        turnEndsAt:
          ctx.settings.roundTimerSeconds > 0
            ? ctx.now + ctx.settings.roundTimerSeconds * 1000
            : null,
      },
      privateStates,
      serverSecrets: {
        winningCard: "Example Secret Card",
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    if (action.type === "CONFIRM_REVEAL") {
      const targetId =
        ctx.mode === "local" && typeof action.payload?.playerId === "string"
          ? action.payload.playerId
          : actorId;
      const revealed = Array.from(
        new Set([...current.publicState.revealedPlayerIds, targetId])
      );
      const allDone = revealed.length >= ctx.players.length;
      return {
        ...current,
        phase: allDone ? "playing" : "reveal",
        publicState: {
          ...current.publicState,
          revealedPlayerIds: revealed,
        },
      };
    }

    if (action.type === "FINISH_DEMO_ROUND") {
      return {
        ...current,
        phase: "gameover",
        outcome: {
          headline: "Round Complete!",
          subheadline: "Every game inherits Scoreboard, Confetti, and Play Again automatically.",
          winnerIds: [actorId],
          scoreDeltas: { [actorId]: 1 },
        },
      };
    }

    return current;
  },
};

// ----------------------------------------------------------------------------
// 3. Dual-Mode React Component Consuming `session` from `useGameSession()`
// ----------------------------------------------------------------------------

export default function TemplateGameComponent({ session }: GameComponentProps) {
  const state = session.publicState as TemplatePublicState | null;
  const mySecret = session.myPrivateState as TemplatePrivateState | null;
  const [statusNote, setStatusNote] = useState("Ready to play!");

  const { remainingSeconds } = useTurnTimer({
    endsAt: state?.turnEndsAt,
  });

  if (!state) return null;

  // Automatic Scoreboard & Play Again Screen
  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame(session.room?.activeGameId)}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // Local Pass-and-Play Privacy Shield Example
  if (session.phase === "reveal" && session.mode === "local") {
    const nextPlayer = session.players.find(
      (p) => !state.revealedPlayerIds.includes(p.id)
    );
    if (nextPlayer) {
      const secret = session.getLocalPrivateState(
        nextPlayer.id
      ) as TemplatePrivateState | null;
      return (
        <PrivacyShield
          player={nextPlayer}
          onConfirm={() =>
            void session.dispatch({
              type: "CONFIRM_REVEAL",
              payload: { playerId: nextPlayer.id },
            })
          }
          renderSecret={() => (
            <p className="font-display text-2xl font-bold text-brass">
              {secret?.secretCard ?? "Hidden"}
            </p>
          )}
        />
      );
    }
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-6 gap-4 max-w-md mx-auto text-center">
      <div className="surface-card rounded-2xl p-5 w-full space-y-3">
        <p className="font-mono text-xs text-brass uppercase">
          Round {state.round}
          {remainingSeconds !== null ? ` • ${formatClock(remainingSeconds)}` : ""}
        </p>
        <h2 className="font-display text-xl font-bold text-ink-primary">
          {statusNote}
        </h2>
        {session.mode === "online" && mySecret && (
          <p className="text-xs text-ink-secondary">
            Your RLS-protected secret: {mySecret.secretCard}
          </p>
        )}
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("turnAlert");
            setStatusNote("Dispatched!");
            void session.dispatch({ type: "FINISH_DEMO_ROUND" });
          }}
        >
          Dispatch Sample Action
        </Button>
      </div>
    </div>
  );
}
