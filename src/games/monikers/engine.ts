import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import { MONIKERS_CARDS, type MonikersCard } from "./cards";

export type MonikersTeam = "crimson" | "cobalt";

export interface MonikersPublicState {
  /** 1 = Describe, 2 = One Word, 3 = Charades */
  round: 1 | 2 | 3;
  teams: Record<string, MonikersTeam>;
  teamScores: Record<MonikersTeam, number>;
  rosters: Record<MonikersTeam, string[]>;
  teamCursor: Record<MonikersTeam, number>;
  activeTeam: MonikersTeam;
  activeClueGiverId: string;
  deckSize: number;
  remainingCount: number;
  turnPointsEarned: number;
  turnClaimedTitles: string[];
  lastTurnSummary: string;
  turnEndsAt: number | null;
}

export interface MonikersPrivateState {
  isClueGiver: boolean;
  /** Strictly visible ONLY to the active Clue-Giver while active_turn runs! */
  activeCard: MonikersCard | null;
}

export interface MonikersServerSecrets {
  poolIds: string[];
  remainingIds: string[];
  skippedIds: string[];
}

type MonikersBundle = EngineStateBundle<
  MonikersPublicState,
  MonikersPrivateState,
  MonikersServerSecrets
>;

const CARD_BY_ID = new Map(MONIKERS_CARDS.map((c) => [c.id, c]));

function buildPrivateMap(
  playerIds: readonly string[],
  clueGiverId: string,
  activeCard: MonikersCard | null
): Record<string, MonikersPrivateState> {
  const map: Record<string, MonikersPrivateState> = {};
  for (const id of playerIds) {
    const isGiver = id === clueGiverId;
    map[id] = {
      isClueGiver: isGiver,
      activeCard: isGiver ? activeCard : null,
    };
  }
  return map;
}

function advanceTurnToOtherTeam(
  publicState: MonikersPublicState,
  secrets: MonikersServerSecrets,
  summary: string
): MonikersBundle {
  const nextTeam: MonikersTeam =
    publicState.activeTeam === "crimson" ? "cobalt" : "crimson";
  const nextRoster = publicState.rosters[nextTeam];
  const nextCursorVal = (publicState.teamCursor[nextTeam] ?? 0) % Math.max(1, nextRoster.length);
  const nextGiverId = nextRoster[nextCursorVal] ?? publicState.activeClueGiverId;

  // Return any skipped cards back into the shuffled remaining bowl
  const combinedRemaining = shuffleArray([
    ...secrets.remainingIds,
    ...secrets.skippedIds,
  ]);
  const nextSecrets: MonikersServerSecrets = {
    ...secrets,
    remainingIds: combinedRemaining,
    skippedIds: [],
  };

  return {
    phase: "ready_turn",
    publicState: {
      ...publicState,
      activeTeam: nextTeam,
      activeClueGiverId: nextGiverId,
      teamCursor: {
        ...publicState.teamCursor,
        [nextTeam]: (nextCursorVal + 1) % Math.max(1, nextRoster.length),
      },
      remainingCount: combinedRemaining.length,
      turnPointsEarned: 0,
      turnClaimedTitles: [],
      lastTurnSummary: summary,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(Object.keys(publicState.teams), nextGiverId, null),
    serverSecrets: nextSecrets,
    outcome: null,
  };
}

function finishMatch(
  publicState: MonikersPublicState,
  secrets: MonikersServerSecrets,
  ctx: GameEngineContext
): MonikersBundle {
  const crimsonPts = publicState.teamScores.crimson;
  const cobaltPts = publicState.teamScores.cobalt;

  let headline = "Monikers Draw!";
  let winnerIds = ctx.players.map((p) => p.id);
  if (crimsonPts > cobaltPts) {
    headline = "Crimson Team Wins Monikers!";
    winnerIds = publicState.rosters.crimson;
  } else if (cobaltPts > crimsonPts) {
    headline = "Cobalt Team Wins Monikers!";
    winnerIds = publicState.rosters.cobalt;
  }

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) scoreDeltas[id] = 3;

  const outcome: GameOutcome = {
    headline,
    subheadline: `Final 3-round score: Crimson ${crimsonPts} – Cobalt ${cobaltPts}.`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Crimson Score", value: String(crimsonPts) },
      { label: "Cobalt Score", value: String(cobaltPts) },
      { label: "Deck Size", value: `${publicState.deckSize} cards × 3 rounds` },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      remainingCount: 0,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(
      Object.keys(publicState.teams),
      publicState.activeClueGiverId,
      null
    ),
    serverSecrets: secrets,
    outcome,
  };
}

export const monikersEngine: GameEngine<
  MonikersPublicState,
  MonikersPrivateState,
  MonikersServerSecrets
> = {
  id: "monikers",

  init(ctx) {
    const shuffledPlayers = shuffleArray(ctx.players.map((p) => p.id));
    const teams: Record<string, MonikersTeam> = {};
    const rosters: Record<MonikersTeam, string[]> = { crimson: [], cobalt: [] };

    shuffledPlayers.forEach((pid, idx) => {
      const team: MonikersTeam = idx % 2 === 0 ? "crimson" : "cobalt";
      teams[pid] = team;
      rosters[team].push(pid);
    });

    const deckSize = Math.min(20, MONIKERS_CARDS.length);
    const poolIds = shuffleArray(MONIKERS_CARDS.map((c) => c.id)).slice(0, deckSize);
    const activeClueGiverId = rosters.crimson[0] ?? shuffledPlayers[0];

    return {
      phase: "ready_turn",
      publicState: {
        round: 1,
        teams,
        teamScores: { crimson: 0, cobalt: 0 },
        rosters,
        teamCursor: { crimson: 1 % Math.max(1, rosters.crimson.length), cobalt: 0 },
        activeTeam: "crimson",
        activeClueGiverId,
        deckSize,
        remainingCount: poolIds.length,
        turnPointsEarned: 0,
        turnClaimedTitles: [],
        lastTurnSummary:
          "Round 1 (Describe): Say anything except the card title!",
        turnEndsAt: null,
      },
      privateStates: buildPrivateMap(shuffledPlayers, activeClueGiverId, null),
      serverSecrets: {
        poolIds,
        remainingIds: [...poolIds],
        skippedIds: [],
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): MonikersBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    const allPlayerIds = Object.keys(publicState.teams);
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
    const isAuthorizedGiver =
      ctx.mode === "local" ||
      actorId === publicState.activeClueGiverId ||
      isHost;

    switch (action.type) {
      case "START_TURN": {
        if (phase !== "ready_turn" || !isAuthorizedGiver) return current;
        const pool =
          serverSecrets.remainingIds.length > 0
            ? [...serverSecrets.remainingIds]
            : shuffleArray([...serverSecrets.skippedIds]);
        if (pool.length === 0) return current;

        const topCard = CARD_BY_ID.get(pool[0]) ?? null;
        const turnDuration =
          ctx.settings.roundTimerSeconds > 0 ? ctx.settings.roundTimerSeconds : 60;

        return {
          phase: "active_turn",
          publicState: {
            ...publicState,
            remainingCount: pool.length,
            turnPointsEarned: 0,
            turnClaimedTitles: [],
            turnEndsAt: ctx.now + turnDuration * 1000,
          },
          privateStates: buildPrivateMap(
            allPlayerIds,
            publicState.activeClueGiverId,
            topCard
          ),
          serverSecrets: {
            ...serverSecrets,
            remainingIds: pool,
            skippedIds: [],
          },
          outcome: null,
        };
      }

      case "MARK_CORRECT": {
        if (phase !== "active_turn" || !isAuthorizedGiver) return current;
        if (serverSecrets.remainingIds.length === 0) return current;

        const [claimedId, ...rest] = serverSecrets.remainingIds;
        const card = CARD_BY_ID.get(claimedId);
        const pts = card?.points ?? 1;

        const nextScores = {
          ...publicState.teamScores,
          [publicState.activeTeam]:
            publicState.teamScores[publicState.activeTeam] + pts,
        };
        const nextClaimedTitles = card
          ? [...publicState.turnClaimedTitles, card.title]
          : publicState.turnClaimedTitles;
        const nextTurnPts = publicState.turnPointsEarned + pts;

        // Refill from skipped cards if main stack emptied mid-turn
        const nextRemaining =
          rest.length > 0 ? rest : shuffleArray([...serverSecrets.skippedIds]);
        const nextSkipped = rest.length > 0 ? serverSecrets.skippedIds : [];

        // Did the entire 20-card bowl just empty for this round?!
        if (nextRemaining.length === 0) {
          const updatedPublic: MonikersPublicState = {
            ...publicState,
            teamScores: nextScores,
            remainingCount: 0,
            turnPointsEarned: nextTurnPts,
            turnClaimedTitles: nextClaimedTitles,
            turnEndsAt: null,
          };

          if (publicState.round >= 3) {
            return finishMatch(updatedPublic, {
              ...serverSecrets,
              remainingIds: [],
              skippedIds: [],
            }, ctx);
          }

          return {
            phase: "round_recap",
            publicState: {
              ...updatedPublic,
              lastTurnSummary: `Round ${publicState.round} cleared! The exact same ${publicState.deckSize} cards reshuffle for Round ${publicState.round + 1}.`,
            },
            privateStates: buildPrivateMap(
              allPlayerIds,
              publicState.activeClueGiverId,
              null
            ),
            serverSecrets: {
              ...serverSecrets,
              remainingIds: [],
              skippedIds: [],
            },
            outcome: null,
          };
        }

        const nextCard = CARD_BY_ID.get(nextRemaining[0]) ?? null;
        return {
          phase: "active_turn",
          publicState: {
            ...publicState,
            teamScores: nextScores,
            remainingCount: nextRemaining.length + nextSkipped.length,
            turnPointsEarned: nextTurnPts,
            turnClaimedTitles: nextClaimedTitles,
          },
          privateStates: buildPrivateMap(
            allPlayerIds,
            publicState.activeClueGiverId,
            nextCard
          ),
          serverSecrets: {
            ...serverSecrets,
            remainingIds: nextRemaining,
            skippedIds: nextSkipped,
          },
          outcome: null,
        };
      }

      case "SKIP_CARD": {
        if (phase !== "active_turn" || !isAuthorizedGiver) return current;
        if (serverSecrets.remainingIds.length === 0) return current;

        const [skippedId, ...rest] = serverSecrets.remainingIds;
        const nextSkipped = [...serverSecrets.skippedIds, skippedId];
        const nextRemaining =
          rest.length > 0 ? rest : shuffleArray(nextSkipped);
        const finalSkipped = rest.length > 0 ? nextSkipped : [];
        const nextCard = CARD_BY_ID.get(nextRemaining[0]) ?? null;

        return {
          phase: "active_turn",
          publicState: {
            ...publicState,
            remainingCount: nextRemaining.length + finalSkipped.length,
          },
          privateStates: buildPrivateMap(
            allPlayerIds,
            publicState.activeClueGiverId,
            nextCard
          ),
          serverSecrets: {
            ...serverSecrets,
            remainingIds: nextRemaining,
            skippedIds: finalSkipped,
          },
          outcome: null,
        };
      }

      case "END_TURN": {
        if (phase !== "active_turn" || !isAuthorizedGiver) return current;
        const giverName =
          ctx.players.find((p) => p.id === publicState.activeClueGiverId)
            ?.nickname ?? "Player";
        const summary = `${giverName} scored +${publicState.turnPointsEarned} pts (${publicState.turnClaimedTitles.length} cards)!`;
        return advanceTurnToOtherTeam(publicState, serverSecrets, summary);
      }

      case "START_NEXT_ROUND": {
        if (phase !== "round_recap") return current;
        const nextRound = Math.min(3, publicState.round + 1) as 1 | 2 | 3;
        const reshuffled = shuffleArray([...serverSecrets.poolIds]);
        // Trailing team starts the new round!
        const starterTeam: MonikersTeam =
          publicState.teamScores.cobalt < publicState.teamScores.crimson
            ? "cobalt"
            : "crimson";
        const starterRoster = publicState.rosters[starterTeam];
        const cursorVal =
          (publicState.teamCursor[starterTeam] ?? 0) %
          Math.max(1, starterRoster.length);
        const starterId = starterRoster[cursorVal] ?? publicState.activeClueGiverId;

        const roundRule =
          nextRound === 2
            ? "Round 2 (One Word): Give ONLY ONE single word per card!"
            : "Round 3 (Charades): Pure silent acting — no speaking allowed!";

        return {
          phase: "ready_turn",
          publicState: {
            ...publicState,
            round: nextRound,
            activeTeam: starterTeam,
            activeClueGiverId: starterId,
            teamCursor: {
              ...publicState.teamCursor,
              [starterTeam]: (cursorVal + 1) % Math.max(1, starterRoster.length),
            },
            remainingCount: reshuffled.length,
            turnPointsEarned: 0,
            turnClaimedTitles: [],
            lastTurnSummary: roundRule,
            turnEndsAt: null,
          },
          privateStates: buildPrivateMap(allPlayerIds, starterId, null),
          serverSecrets: {
            poolIds: serverSecrets.poolIds,
            remainingIds: reshuffled,
            skippedIds: [],
          },
          outcome: null,
        };
      }

      default:
        return current;
    }
  },
};
