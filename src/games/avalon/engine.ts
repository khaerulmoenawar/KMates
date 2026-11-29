import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type AvalonRole = "merlin" | "servant" | "assassin" | "minion";
export type AvalonTeam = "good" | "evil";

export interface AvalonQuestRecord {
  questNumber: number; // 1..5
  requiredSize: number;
  failsRequired: number;
  teamIds: string[];
  successCount: number;
  failCount: number;
  result: "pending" | "good" | "evil";
}

export interface AvalonPublicState {
  playerOrder: string[];
  leaderIndex: number;
  questIndex: number; // 0..4
  quests: AvalonQuestRecord[];
  rejectedStreak: number; // 0..5 (5 = Evil wins!)
  proposedTeamIds: string[];
  revealedPlayerIds: string[];
  /** During team_vote: tracks ONLY who voted; published in lastVoteTally once complete */
  teamVotedIds: string[];
  lastVoteTally: Record<string, boolean> | null;
  /** During quest_mission: tracks ONLY who submitted their quest card */
  questSubmittedIds: string[];
  /** Only populated once phase === 'assassination' so the Assassin can take their shot */
  revealedAssassinId: string | null;
  /** Populated ONLY on gameover */
  finalRoles: Record<string, AvalonRole> | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface AvalonPrivateState {
  role: AvalonRole;
  team: AvalonTeam;
  /** Merlin sees all Evil players; Evil players see fellow Evil teammates; Servants see [] */
  knownEvilIds: string[];
}

export interface AvalonServerSecrets {
  roles: Record<string, AvalonRole>;
  teamVotes: Record<string, boolean>;
  questBallots: Record<string, "success" | "fail">;
}

type AvalonBundle = EngineStateBundle<
  AvalonPublicState,
  AvalonPrivateState,
  AvalonServerSecrets
>;

function getQuestSizes(playerCount: number): number[] {
  if (playerCount <= 5) return [2, 3, 2, 3, 3];
  if (playerCount === 6) return [2, 3, 4, 3, 4];
  if (playerCount === 7) return [2, 3, 3, 4, 4];
  return [3, 4, 4, 5, 5];
}

function getEvilCount(playerCount: number): number {
  if (playerCount <= 6) return 2;
  if (playerCount <= 9) return 3;
  return 4;
}

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function isEvilRole(role: AvalonRole): boolean {
  return role === "assassin" || role === "minion";
}

function buildPrivateStates(
  playerOrder: readonly string[],
  roles: Record<string, AvalonRole>
): Record<string, AvalonPrivateState> {
  const allEvilIds = playerOrder.filter((id) => isEvilRole(roles[id]));
  const map: Record<string, AvalonPrivateState> = {};

  for (const pid of playerOrder) {
    const role = roles[pid] ?? "servant";
    const team: AvalonTeam = isEvilRole(role) ? "evil" : "good";
    let knownEvilIds: string[] = [];
    if (role === "merlin") {
      knownEvilIds = [...allEvilIds];
    } else if (team === "evil") {
      knownEvilIds = allEvilIds.filter((id) => id !== pid);
    }
    map[pid] = { role, team, knownEvilIds };
  }
  return map;
}

function concludeAvalon(
  publicState: AvalonPublicState,
  secrets: AvalonServerSecrets,
  winnerTeam: AvalonTeam,
  headline: string,
  subheadline: string,
  ctx: GameEngineContext
): AvalonBundle {
  const winnerIds = publicState.playerOrder.filter(
    (id) => (isEvilRole(secrets.roles[id]) ? "evil" : "good") === winnerTeam
  );
  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) scoreDeltas[id] = 3;

  const merlinId = publicState.playerOrder.find((id) => secrets.roles[id] === "merlin");
  const assassinId = publicState.playerOrder.find((id) => secrets.roles[id] === "assassin");
  const merlinName = ctx.players.find((p) => p.id === merlinId)?.nickname ?? "—";
  const assassinName = ctx.players.find((p) => p.id === assassinId)?.nickname ?? "—";

  const goodWins = publicState.quests.filter((q) => q.result === "good").length;
  const evilWins = publicState.quests.filter((q) => q.result === "evil").length;

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Quests", value: `Good ${goodWins} – Evil ${evilWins}` },
      { label: "Merlin", value: merlinName },
      { label: "Assassin", value: assassinName },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      finalRoles: { ...secrets.roles },
      turnEndsAt: null,
    },
    privateStates: buildPrivateStates(publicState.playerOrder, secrets.roles),
    serverSecrets: secrets,
    outcome,
  };
}

export const avalonEngine: GameEngine<
  AvalonPublicState,
  AvalonPrivateState,
  AvalonServerSecrets
> = {
  id: "avalon",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.slice(0, 10).map((p) => p.id));
    const count = playerOrder.length;
    const evilTotal = getEvilCount(count);

    const roleDeck: AvalonRole[] = ["merlin", "assassin"];
    for (let i = 1; i < evilTotal; i++) roleDeck.push("minion");
    while (roleDeck.length < count) roleDeck.push("servant");

    const shuffledRoles = shuffleArray(roleDeck);
    const roles: Record<string, AvalonRole> = {};
    playerOrder.forEach((pid, idx) => {
      roles[pid] = shuffledRoles[idx];
    });

    const sizes = getQuestSizes(count);
    const quests: AvalonQuestRecord[] = sizes.map((size, idx) => ({
      questNumber: idx + 1,
      requiredSize: size,
      failsRequired: idx === 3 && count >= 7 ? 2 : 1,
      teamIds: [],
      successCount: 0,
      failCount: 0,
      result: "pending",
    }));

    return {
      phase: "reveal_roles",
      publicState: {
        playerOrder,
        leaderIndex: 0,
        questIndex: 0,
        quests,
        rejectedStreak: 0,
        proposedTeamIds: [],
        revealedPlayerIds: [],
        teamVotedIds: [],
        lastVoteTally: null,
        questSubmittedIds: [],
        revealedAssassinId: null,
        finalRoles: null,
        notice: "Secret Role Briefing: inspect your loyalty card privately.",
        turnEndsAt: null,
      },
      privateStates: buildPrivateStates(playerOrder, roles),
      serverSecrets: {
        roles,
        teamVotes: {},
        questBallots: {},
      },
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): AvalonBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    const leaderId = publicState.playerOrder[publicState.leaderIndex];
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    switch (action.type) {
      case "CONFIRM_ROLE": {
        if (phase !== "reveal_roles") return current;
        const targetId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.playerOrder.includes(targetId)) return current;

        const nextRevealed = Array.from(
          new Set([...publicState.revealedPlayerIds, targetId])
        );
        if (nextRevealed.length >= publicState.playerOrder.length) {
          const leaderName =
            ctx.players.find((p) => p.id === leaderId)?.nickname ?? "Leader";
          const q = publicState.quests[0];
          return {
            ...current,
            phase: "propose_team",
            publicState: {
              ...publicState,
              revealedPlayerIds: nextRevealed,
              notice: `Quest 1: ${leaderName} proposes ${q.requiredSize} knights.`,
              turnEndsAt: computeDeadline(ctx),
            },
          };
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            revealedPlayerIds: nextRevealed,
          },
        };
      }

      case "PROPOSE_TEAM": {
        if (phase !== "propose_team") return current;
        if (actorId !== leaderId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const quest = publicState.quests[publicState.questIndex];
        const rawIds = Array.isArray(action.payload?.teamIds)
          ? (action.payload.teamIds as unknown[]).filter(
              (id): id is string =>
                typeof id === "string" && publicState.playerOrder.includes(id)
            )
          : [];
        const uniqueTeam = Array.from(new Set(rawIds));
        if (uniqueTeam.length !== quest.requiredSize) return current;

        const leaderName =
          ctx.players.find((p) => p.id === leaderId)?.nickname ?? "Leader";

        return {
          ...current,
          phase: "team_vote",
          publicState: {
            ...publicState,
            proposedTeamIds: uniqueTeam,
            teamVotedIds: [],
            lastVoteTally: null,
            notice: `${leaderName} proposed a Quest ${quest.questNumber} team! Vote Approve or Reject.`,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            teamVotes: {},
          },
        };
      }

      case "CAST_TEAM_VOTE": {
        if (phase !== "team_vote") return current;
        const voterId =
          ctx.mode === "local" && typeof action.payload?.voterId === "string"
            ? action.payload.voterId
            : actorId;
        if (!publicState.playerOrder.includes(voterId)) return current;

        const approve = Boolean(action.payload?.approve);
        const nextVotes = { ...serverSecrets.teamVotes, [voterId]: approve };
        const votedIds = Object.keys(nextVotes);

        if (votedIds.length < publicState.playerOrder.length) {
          return {
            ...current,
            publicState: {
              ...publicState,
              teamVotedIds: votedIds,
            },
            serverSecrets: {
              ...serverSecrets,
              teamVotes: nextVotes,
            },
          };
        }

        // Tally all votes
        const approves = Object.values(nextVotes).filter(Boolean).length;
        const rejects = votedIds.length - approves;
        const passed = approves > rejects;

        if (passed) {
          return {
            ...current,
            phase: "quest_mission",
            publicState: {
              ...publicState,
              rejectedStreak: 0,
              teamVotedIds: votedIds,
              lastVoteTally: nextVotes,
              questSubmittedIds: [],
              notice: `Team Approved (${approves}–${rejects})! Quest knights secretly choose Success or Fail.`,
              turnEndsAt: computeDeadline(ctx),
            },
            serverSecrets: {
              ...serverSecrets,
              teamVotes: nextVotes,
              questBallots: {},
            },
          };
        }

        // Rejected!
        const nextRejected = publicState.rejectedStreak + 1;
        if (nextRejected >= 5) {
          return concludeAvalon(
            {
              ...publicState,
              rejectedStreak: nextRejected,
              lastVoteTally: nextVotes,
            },
            serverSecrets,
            "evil",
            "Evil Triumphs by Deadlock!",
            "Five consecutive quest proposals were rejected — chaos reigns in Camelot.",
            ctx
          );
        }

        const nextLeaderIdx =
          (publicState.leaderIndex + 1) % publicState.playerOrder.length;
        const nextLeaderName =
          ctx.players.find((p) => p.id === publicState.playerOrder[nextLeaderIdx])
            ?.nickname ?? "Next Leader";

        return {
          ...current,
          phase: "propose_team",
          publicState: {
            ...publicState,
            leaderIndex: nextLeaderIdx,
            rejectedStreak: nextRejected,
            proposedTeamIds: [],
            teamVotedIds: [],
            lastVoteTally: nextVotes,
            notice: `Team Rejected (${approves}–${rejects}, ${nextRejected}/5)! Leadership passes to ${nextLeaderName}.`,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            teamVotes: {},
          },
        };
      }

      case "GROUP_TEAM_DECISION": {
        if (phase !== "team_vote" || ctx.mode !== "local") return current;
        const approved = Boolean(action.payload?.approve);
        const syntheticVotes: Record<string, boolean> = {};
        for (const id of publicState.playerOrder) syntheticVotes[id] = approved;

        if (approved) {
          return {
            ...current,
            phase: "quest_mission",
            publicState: {
              ...publicState,
              rejectedStreak: 0,
              teamVotedIds: [...publicState.playerOrder],
              lastVoteTally: syntheticVotes,
              questSubmittedIds: [],
              notice: "Table Approved the team! Quest knights submit secret mission cards.",
              turnEndsAt: computeDeadline(ctx),
            },
            serverSecrets: {
              ...serverSecrets,
              teamVotes: syntheticVotes,
              questBallots: {},
            },
          };
        }

        const nextRejected = publicState.rejectedStreak + 1;
        if (nextRejected >= 5) {
          return concludeAvalon(
            {
              ...publicState,
              rejectedStreak: nextRejected,
              lastVoteTally: syntheticVotes,
            },
            serverSecrets,
            "evil",
            "Evil Triumphs by Deadlock!",
            "Five consecutive proposals were rejected!",
            ctx
          );
        }

        const nextLeaderIdx =
          (publicState.leaderIndex + 1) % publicState.playerOrder.length;
        const nextLeaderName =
          ctx.players.find((p) => p.id === publicState.playerOrder[nextLeaderIdx])
            ?.nickname ?? "Next Leader";

        return {
          ...current,
          phase: "propose_team",
          publicState: {
            ...publicState,
            leaderIndex: nextLeaderIdx,
            rejectedStreak: nextRejected,
            proposedTeamIds: [],
            teamVotedIds: [],
            lastVoteTally: syntheticVotes,
            notice: `Proposal Rejected (${nextRejected}/5)! Crown passes to ${nextLeaderName}.`,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            teamVotes: {},
          },
        };
      }

      case "SUBMIT_QUEST_CARD": {
        if (phase !== "quest_mission") return current;
        const knightId =
          ctx.mode === "local" && typeof action.payload?.knightId === "string"
            ? action.payload.knightId
            : actorId;
        if (!publicState.proposedTeamIds.includes(knightId)) return current;

        const knightRole = serverSecrets.roles[knightId];
        // Good knights can ONLY play Success! Evil knights may choose Success or Fail.
        const requested = action.payload?.choice === "fail" ? "fail" : "success";
        const enforcedChoice: "success" | "fail" =
          isEvilRole(knightRole) ? requested : "success";

        const nextBallots: Record<string, "success" | "fail"> = {
          ...serverSecrets.questBallots,
          [knightId]: enforcedChoice,
        };
        const submittedIds = Object.keys(nextBallots);

        if (submittedIds.length < publicState.proposedTeamIds.length) {
          return {
            ...current,
            publicState: {
              ...publicState,
              questSubmittedIds: submittedIds,
            },
            serverSecrets: {
              ...serverSecrets,
              questBallots: nextBallots,
            },
          };
        }

        // Resolve Quest outcome!
        const failCount = Object.values(nextBallots).filter((v) => v === "fail").length;
        const successCount = submittedIds.length - failCount;
        const currentQuest = publicState.quests[publicState.questIndex];
        const questSucceeded = failCount < currentQuest.failsRequired;

        const nextQuests = publicState.quests.map((q, idx) =>
          idx === publicState.questIndex
            ? {
                ...q,
                teamIds: [...publicState.proposedTeamIds],
                successCount,
                failCount,
                result: questSucceeded ? ("good" as const) : ("evil" as const),
              }
            : q
        );

        const goodScore = nextQuests.filter((q) => q.result === "good").length;
        const evilScore = nextQuests.filter((q) => q.result === "evil").length;

        const updatedPublic: AvalonPublicState = {
          ...publicState,
          quests: nextQuests,
          questSubmittedIds: submittedIds,
          notice: questSucceeded
            ? `Quest ${currentQuest.questNumber} SUCCEEDED! (${successCount} Success, ${failCount} Fail)`
            : `Quest ${currentQuest.questNumber} SABOTAGED! (${successCount} Success, ${failCount} Fail)`,
        };

        if (evilScore >= 3) {
          return concludeAvalon(
            updatedPublic,
            serverSecrets,
            "evil",
            "Minions of Mordred Conquer Avalon!",
            `Evil sabotaged 3 quests (Final tally: Evil ${evilScore} – Good ${goodScore}).`,
            ctx
          );
        }

        if (goodScore >= 3) {
          const assassinId =
            publicState.playerOrder.find((id) => serverSecrets.roles[id] === "assassin") ??
            publicState.playerOrder[0];
          const assassinName =
            ctx.players.find((p) => p.id === assassinId)?.nickname ?? "Assassin";

          return {
            ...current,
            phase: "assassination",
            publicState: {
              ...updatedPublic,
              revealedAssassinId: assassinId,
              notice: `Good completed 3 Quests! ${assassinName} (The Assassin) gets ONE shot to assassinate Merlin!`,
              turnEndsAt: null,
            },
            serverSecrets: {
              ...serverSecrets,
              questBallots: {},
            },
          };
        }

        const nextLeaderIdx =
          (publicState.leaderIndex + 1) % publicState.playerOrder.length;
        const nextQuestIdx = publicState.questIndex + 1;
        const nextLeaderName =
          ctx.players.find((p) => p.id === publicState.playerOrder[nextLeaderIdx])
            ?.nickname ?? "Next Leader";

        return {
          ...current,
          phase: "propose_team",
          publicState: {
            ...updatedPublic,
            leaderIndex: nextLeaderIdx,
            questIndex: nextQuestIdx,
            proposedTeamIds: [],
            teamVotedIds: [],
            questSubmittedIds: [],
            notice: `${updatedPublic.notice} — Quest ${nextQuestIdx + 1}: ${nextLeaderName} selects ${nextQuests[nextQuestIdx].requiredSize} knights.`,
            turnEndsAt: computeDeadline(ctx),
          },
          serverSecrets: {
            ...serverSecrets,
            questBallots: {},
          },
        };
      }

      case "ASSASSINATE": {
        if (phase !== "assassination") return current;
        const assassinId = publicState.revealedAssassinId;
        if (actorId !== assassinId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.playerOrder.includes(targetId)) return current;

        const targetName =
          ctx.players.find((p) => p.id === targetId)?.nickname ?? "Knight";
        const hitMerlin = serverSecrets.roles[targetId] === "merlin";

        if (hitMerlin) {
          return concludeAvalon(
            publicState,
            serverSecrets,
            "evil",
            "Merlin Was Assassinated — Evil Steals Victory!",
            `The Assassin struck true on ${targetName} and shattered Arthur's realm!`,
            ctx
          );
        }

        return concludeAvalon(
          publicState,
          serverSecrets,
          "good",
          "Loyal Servants of Arthur Triumph!",
          `The Assassin missed on ${targetName} — Merlin stays safe and Good wins Avalon!`,
          ctx
        );
      }

      default:
        return current;
    }
  },
};
