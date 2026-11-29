import { shuffleArray } from "@/lib/engines/roles";
import { normalizeWord, randomInt } from "@/lib/utils";
import type { EngineStateBundle, GameAction, GameEngine, GameEngineContext, GameOutcome } from "@/types/game";
import { CODENAMES_WORDS } from "./words";

export type CodenamesTeam = "red" | "blue";
export type CodenamesCardRole = "red" | "blue" | "neutral" | "assassin";

export interface CodenamesBoardCard {
  index: number;
  word: string;
  revealed: boolean;
  /** Strictly null until revealed so operatives cannot inspect hidden colors in publicState */
  revealedRole: CodenamesCardRole | null;
}

export interface CodenamesClueEntry {
  team: CodenamesTeam;
  word: string;
  count: number;
  spymasterId: string;
  guessedWords: Array<{ word: string; role: CodenamesCardRole }>;
}

export interface CodenamesPublicState {
  teams: Record<string, CodenamesTeam>;
  spymasters: Record<CodenamesTeam, string | null>;
  startingTeam: CodenamesTeam;
  currentTeam: CodenamesTeam;
  cards: CodenamesBoardCard[];
  remaining: Record<CodenamesTeam, number>;
  currentClue: {
    word: string;
    count: number;
    team: CodenamesTeam;
    spymasterId: string;
  } | null;
  guessesRemaining: number;
  clueHistory: CodenamesClueEntry[];
  notice: string | null;
  turnEndsAt: number | null;
  /** Only populated after game ends */
  revealedKeycard: CodenamesCardRole[] | null;
}

export interface CodenamesPrivateState {
  team: CodenamesTeam;
  isSpymaster: boolean;
  /** Only populated for the Red and Blue Spymasters! Operatives receive null. */
  keycard: CodenamesCardRole[] | null;
}

export interface CodenamesServerSecrets {
  keycard: CodenamesCardRole[];
}

type CodenamesBundle = EngineStateBundle<
  CodenamesPublicState,
  CodenamesPrivateState,
  CodenamesServerSecrets
>;

function buildPrivateStates(
  teams: Record<string, CodenamesTeam>,
  spymasters: Record<CodenamesTeam, string | null>,
  keycard: CodenamesCardRole[]
): Record<string, CodenamesPrivateState> {
  const map: Record<string, CodenamesPrivateState> = {};
  for (const [playerId, team] of Object.entries(teams)) {
    const isSpymaster = spymasters.red === playerId || spymasters.blue === playerId;
    map[playerId] = {
      team,
      isSpymaster,
      keycard: isSpymaster ? [...keycard] : null,
    };
  }
  return map;
}

function autoBalanceTeams(playerIds: readonly string[]): {
  teams: Record<string, CodenamesTeam>;
  spymasters: Record<CodenamesTeam, string | null>;
} {
  const shuffled = shuffleArray(playerIds);
  const teams: Record<string, CodenamesTeam> = {};
  const redIds: string[] = [];
  const blueIds: string[] = [];

  shuffled.forEach((id, idx) => {
    const team: CodenamesTeam = idx % 2 === 0 ? "red" : "blue";
    teams[id] = team;
    if (team === "red") redIds.push(id);
    else blueIds.push(id);
  });

  return {
    teams,
    spymasters: {
      red: redIds[0] ?? null,
      blue: blueIds[0] ?? null,
    },
  };
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildOutcome(
  state: CodenamesPublicState,
  secrets: CodenamesServerSecrets,
  winningTeam: CodenamesTeam,
  reason: string
): CodenamesBundle {
  const winnerIds = Object.entries(state.teams)
    .filter(([, team]) => team === winningTeam)
    .map(([id]) => id);

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = 2;
  }

  const outcome: GameOutcome = {
    headline: `${winningTeam === "red" ? "Red" : "Blue"} Team Wins!`,
    subheadline: reason,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Red Left", value: String(state.remaining.red) },
      { label: "Blue Left", value: String(state.remaining.blue) },
      { label: "Clues Given", value: String(state.clueHistory.length) },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...state,
      currentClue: null,
      guessesRemaining: 0,
      turnEndsAt: null,
      revealedKeycard: [...secrets.keycard],
      cards: state.cards.map((c, idx) => ({
        ...c,
        revealedRole: secrets.keycard[idx],
      })),
    },
    privateStates: buildPrivateStates(state.teams, state.spymasters, secrets.keycard),
    serverSecrets: secrets,
    outcome,
  };
}

export const codenamesEngine: GameEngine<
  CodenamesPublicState,
  CodenamesPrivateState,
  CodenamesServerSecrets
> = {
  id: "codenames",

  init(ctx) {
    const playerIds = ctx.players.map((p) => p.id);
    const { teams, spymasters } = autoBalanceTeams(playerIds);
    const startingTeam: CodenamesTeam = randomInt(0, 1) === 0 ? "red" : "blue";
    const otherTeam: CodenamesTeam = startingTeam === "red" ? "blue" : "red";

    const chosenWords = shuffleArray(CODENAMES_WORDS).slice(0, 25);
    const keycardPool: CodenamesCardRole[] = [
      ...Array(9).fill(startingTeam),
      ...Array(8).fill(otherTeam),
      ...Array(7).fill("neutral"),
      "assassin",
    ];
    const keycard = shuffleArray(keycardPool);

    const cards: CodenamesBoardCard[] = chosenWords.map((word, index) => ({
      index,
      word,
      revealed: false,
      revealedRole: null,
    }));

    return {
      phase: "setup_teams",
      publicState: {
        teams,
        spymasters,
        startingTeam,
        currentTeam: startingTeam,
        cards,
        remaining: {
          red: startingTeam === "red" ? 9 : 8,
          blue: startingTeam === "blue" ? 9 : 8,
        },
        currentClue: null,
        guessesRemaining: 0,
        clueHistory: [],
        notice: "Assign Red and Blue teams and choose each team's Spymaster.",
        turnEndsAt: null,
        revealedKeycard: null,
      },
      privateStates: buildPrivateStates(teams, spymasters, keycard),
      serverSecrets: { keycard },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    switch (action.type) {
      case "SET_TEAM": {
        if (phase !== "setup_teams") return current;
        const targetId =
          typeof action.payload?.playerId === "string" ? action.payload.playerId : actorId;
        const team = action.payload?.team === "blue" ? "blue" : "red";
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (targetId !== actorId && ctx.mode !== "local" && !isHost) return current;

        const nextTeams: Record<string, CodenamesTeam> = {
          ...publicState.teams,
          [targetId]: team,
        };
        const nextSpymasters = { ...publicState.spymasters };
        if (nextSpymasters.red === targetId && team !== "red") nextSpymasters.red = null;
        if (nextSpymasters.blue === targetId && team !== "blue") nextSpymasters.blue = null;

        return {
          ...current,
          publicState: {
            ...publicState,
            teams: nextTeams,
            spymasters: nextSpymasters,
          },
          privateStates: buildPrivateStates(nextTeams, nextSpymasters, serverSecrets.keycard),
        };
      }

      case "SET_SPYMASTER": {
        if (phase !== "setup_teams") return current;
        const targetId =
          typeof action.payload?.playerId === "string" ? action.payload.playerId : actorId;
        const team: CodenamesTeam = action.payload?.team === "blue" ? "blue" : "red";
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (targetId !== actorId && ctx.mode !== "local" && !isHost) return current;

        const nextTeams: Record<string, CodenamesTeam> = {
          ...publicState.teams,
          [targetId]: team,
        };
        const nextSpymasters = { ...publicState.spymasters, [team]: targetId };
        const other: CodenamesTeam = team === "red" ? "blue" : "red";
        if (nextSpymasters[other] === targetId) {
          nextSpymasters[other] = null;
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            teams: nextTeams,
            spymasters: nextSpymasters,
          },
          privateStates: buildPrivateStates(nextTeams, nextSpymasters, serverSecrets.keycard),
        };
      }

      case "AUTO_BALANCE": {
        if (phase !== "setup_teams") return current;
        const { teams, spymasters } = autoBalanceTeams(ctx.players.map((p) => p.id));
        return {
          ...current,
          publicState: {
            ...publicState,
            teams,
            spymasters,
          },
          privateStates: buildPrivateStates(teams, spymasters, serverSecrets.keycard),
        };
      }

      case "BEGIN_MATCH": {
        if (phase !== "setup_teams") return current;
        const nextTeams = { ...publicState.teams };
        const nextSpymasters = { ...publicState.spymasters };

        const redMembers = Object.entries(nextTeams)
          .filter(([, t]) => t === "red")
          .map(([id]) => id);
        const blueMembers = Object.entries(nextTeams)
          .filter(([, t]) => t === "blue")
          .map(([id]) => id);

        if (!nextSpymasters.red && redMembers.length > 0) nextSpymasters.red = redMembers[0];
        if (!nextSpymasters.blue && blueMembers.length > 0) nextSpymasters.blue = blueMembers[0];

        const starterLabel = publicState.startingTeam === "red" ? "Red" : "Blue";

        return {
          ...current,
          phase: "spymaster_clue",
          publicState: {
            ...publicState,
            teams: nextTeams,
            spymasters: nextSpymasters,
            notice: `${starterLabel} Team goes first with 9 words to find. Waiting for Spymaster clue.`,
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateStates(nextTeams, nextSpymasters, serverSecrets.keycard),
        };
      }

      case "GIVE_CLUE": {
        if (phase !== "spymaster_clue") return current;
        const activeSpymasterId = publicState.spymasters[publicState.currentTeam];
        const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
        if (
          activeSpymasterId &&
          actorId !== activeSpymasterId &&
          ctx.mode !== "local" &&
          !isHost
        ) {
          return current;
        }

        const rawWord = typeof action.payload?.word === "string" ? action.payload.word.trim() : "";
        const singleWord = rawWord.split(/\s+/)[0]?.toUpperCase() ?? "";
        if (!singleWord) return current;

        // Enforce Codenames rule: clue cannot directly match any unrevealed board word
        const normClue = normalizeWord(singleWord);
        const conflictsBoard = publicState.cards.some(
          (card) => !card.revealed && normalizeWord(card.word) === normClue
        );
        if (conflictsBoard) {
          return {
            ...current,
            publicState: {
              ...publicState,
              notice: `Clue "${singleWord}" matches an unrevealed card on the board. Choose another word!`,
            },
          };
        }

        const rawCount = typeof action.payload?.count === "number" ? action.payload.count : 1;
        const count = Math.max(0, Math.min(9, Math.floor(rawCount)));
        const guessesRemaining = count === 0 ? 9 : count + 1;

        const clueEntry: CodenamesClueEntry = {
          team: publicState.currentTeam,
          word: singleWord,
          count,
          spymasterId: activeSpymasterId ?? actorId,
          guessedWords: [],
        };

        return {
          ...current,
          phase: "operative_guess",
          publicState: {
            ...publicState,
            currentClue: {
              word: singleWord,
              count,
              team: publicState.currentTeam,
              spymasterId: activeSpymasterId ?? actorId,
            },
            guessesRemaining,
            clueHistory: [...publicState.clueHistory, clueEntry],
            notice: `${publicState.currentTeam === "red" ? "Red" : "Blue"} operatives: tap cards matching "${singleWord}" (${count === 0 ? "∞" : count}).`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "REVEAL_CARD": {
        if (phase !== "operative_guess") return current;
        const cardIndex = typeof action.payload?.cardIndex === "number" ? action.payload.cardIndex : -1;
        if (cardIndex < 0 || cardIndex >= 25) return current;
        if (publicState.cards[cardIndex].revealed) return current;

        const actorTeam = publicState.teams[actorId];
        const isActiveSpymaster = publicState.spymasters[publicState.currentTeam] === actorId;
        const teamSize = Object.values(publicState.teams).filter(
          (t) => t === publicState.currentTeam
        ).length;
        // In online 4+ player games, only active team's operatives can tap; in 2-3p / local allow team play
        if (
          ctx.mode === "online" &&
          teamSize >= 2 &&
          (actorTeam !== publicState.currentTeam || isActiveSpymaster)
        ) {
          return current;
        }

        const trueRole = serverSecrets.keycard[cardIndex];
        const nextCards = publicState.cards.map((card, idx) =>
          idx === cardIndex ? { ...card, revealed: true, revealedRole: trueRole } : card
        );

        const nextRemaining = { ...publicState.remaining };
        if (trueRole === "red") nextRemaining.red = Math.max(0, nextRemaining.red - 1);
        if (trueRole === "blue") nextRemaining.blue = Math.max(0, nextRemaining.blue - 1);

        const nextHistory = [...publicState.clueHistory];
        if (nextHistory.length > 0) {
          const lastIdx = nextHistory.length - 1;
          nextHistory[lastIdx] = {
            ...nextHistory[lastIdx],
            guessedWords: [
              ...nextHistory[lastIdx].guessedWords,
              { word: publicState.cards[cardIndex].word, role: trueRole },
            ],
          };
        }

        const updatedState: CodenamesPublicState = {
          ...publicState,
          cards: nextCards,
          remaining: nextRemaining,
          clueHistory: nextHistory,
        };

        const activeTeam = publicState.currentTeam;
        const opposingTeam: CodenamesTeam = activeTeam === "red" ? "blue" : "red";

        // 1. Assassin hit -> instant loss for active team
        if (trueRole === "assassin") {
          return buildOutcome(
            updatedState,
            serverSecrets,
            opposingTeam,
            `${activeTeam === "red" ? "Red" : "Blue"} uncovered the Assassin ("${publicState.cards[cardIndex].word}")!`
          );
        }

        // 2. Did either team uncover all of their agents?
        if (nextRemaining.red === 0) {
          return buildOutcome(
            updatedState,
            serverSecrets,
            "red",
            "Red Team identified every single field agent!"
          );
        }
        if (nextRemaining.blue === 0) {
          return buildOutcome(
            updatedState,
            serverSecrets,
            "blue",
            "Blue Team identified every single field agent!"
          );
        }

        // 3. Correct guess for active team
        if (trueRole === activeTeam) {
          const left = publicState.guessesRemaining - 1;
          if (left <= 0) {
            return {
              ...current,
              phase: "spymaster_clue",
              publicState: {
                ...updatedState,
                currentTeam: opposingTeam,
                currentClue: null,
                guessesRemaining: 0,
                notice: `Direct hit on "${publicState.cards[cardIndex].word}"! Max guesses reached — ${opposingTeam === "red" ? "Red" : "Blue"} Spymaster is up.`,
                turnEndsAt: computeDeadline(ctx),
              },
            };
          }
          return {
            ...current,
            publicState: {
              ...updatedState,
              guessesRemaining: left,
              notice: `Agent confirmed ("${publicState.cards[cardIndex].word}")! ${left} guess${left === 1 ? "" : "es"} left or end turn.`,
            },
          };
        }

        // 4. Neutral bystander or opponent agent -> turn ends immediately
        const hitLabel =
          trueRole === "neutral"
            ? "an Innocent Bystander"
            : `${opposingTeam === "red" ? "Red" : "Blue"}'s Agent`;

        return {
          ...current,
          phase: "spymaster_clue",
          publicState: {
            ...updatedState,
            currentTeam: opposingTeam,
            currentClue: null,
            guessesRemaining: 0,
            notice: `"${publicState.cards[cardIndex].word}" was ${hitLabel}! Turn passes to ${opposingTeam === "red" ? "Red" : "Blue"}.`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "END_GUESSING": {
        if (phase !== "operative_guess") return current;
        const opposingTeam: CodenamesTeam = publicState.currentTeam === "red" ? "blue" : "red";
        return {
          ...current,
          phase: "spymaster_clue",
          publicState: {
            ...publicState,
            currentTeam: opposingTeam,
            currentClue: null,
            guessesRemaining: 0,
            notice: `Turn ended. ${opposingTeam === "red" ? "Red" : "Blue"} Spymaster, submit your clue.`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      default:
        return current;
    }
  },
};
