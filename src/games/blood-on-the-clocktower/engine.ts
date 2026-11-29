import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import {
  CLOCKTOWER_ROLES,
  GOOD_ROLES_ORDER,
  type ClocktowerRoleId,
  type ClocktowerTeam,
} from "./roles";

export interface ClocktowerNomination {
  nominatorId: string;
  targetId: string;
  votes: Record<string, boolean>; // playerId -> voted yes/no
  votedIds: string[];
}

export interface ClocktowerPublicState {
  dayNumber: number;
  nightNumber: number;
  seatOrder: string[];
  aliveIds: string[];
  /** Dead players retain 1 precious Ghost Vote token for the rest of the match! */
  ghostVoteAvailable: Record<string, boolean>;
  revealedPlayerIds: string[];
  /** Tracks ONLY who completed their active night choice this night */
  nightPendingIds: string[];
  nightSubmittedIds: string[];
  /** Daytime nomination & execution block */
  activeNomination: ClocktowerNomination | null;
  nominatedTodayIds: string[];
  nominatorsTodayIds: string[];
  onTheBlockId: string | null;
  onTheBlockVotes: number;
  slayerUsed: boolean;
  townChronicle: string[];
  /** Populated ONLY on gameover! */
  finalRoles: Record<string, ClocktowerRoleId> | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface ClocktowerPrivateState {
  role: ClocktowerRoleId;
  team: ClocktowerTeam;
  /** Evil players see fellow Evil allies + 3 safe Good bluff roles */
  evilAllyIds: string[];
  evilBluffRoles: ClocktowerRoleId[];
  /** Chronological private night visions / whispers delivered only to this player */
  memos: string[];
  needsNightAction: boolean;
  nightTargetCount: 0 | 1 | 2;
}

export interface ClocktowerServerSecrets {
  roles: Record<string, ClocktowerRoleId>;
  evilBluffRoles: ClocktowerRoleId[];
  memosByPlayer: Record<string, string[]>;
  nightActions: Record<string, string[]>; // actorId -> chosen targetIds
  poisonedId: string | null;
  lastExecutedId: string | null;
}

type ClocktowerBundle = EngineStateBundle<
  ClocktowerPublicState,
  ClocktowerPrivateState,
  ClocktowerServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function getRequiredTargetsForPlayer(
  role: ClocktowerRoleId,
  nightNumber: number,
  isAlive: boolean
): 0 | 1 | 2 {
  if (!isAlive) return 0;
  const meta = CLOCKTOWER_ROLES[role];
  return nightNumber === 1 ? meta.nightTargetsN1 : meta.nightTargetsN2Plus;
}

function getNightPendingIds(
  seatOrder: readonly string[],
  aliveIds: readonly string[],
  roles: Record<string, ClocktowerRoleId>,
  nightNumber: number
): string[] {
  return seatOrder.filter(
    (pid) => getRequiredTargetsForPlayer(roles[pid], nightNumber, aliveIds.includes(pid)) > 0
  );
}

function buildPrivateMap(
  seatOrder: readonly string[],
  aliveIds: readonly string[],
  nightNumber: number,
  phase: string,
  submittedSet: ReadonlySet<string>,
  secrets: ClocktowerServerSecrets
): Record<string, ClocktowerPrivateState> {
  const evilIds = seatOrder.filter((id) => CLOCKTOWER_ROLES[secrets.roles[id]].team === "evil");
  const map: Record<string, ClocktowerPrivateState> = {};

  for (const pid of seatOrder) {
    const role = secrets.roles[pid];
    const meta = CLOCKTOWER_ROLES[role];
    const targetCount = getRequiredTargetsForPlayer(
      role,
      nightNumber,
      aliveIds.includes(pid)
    );

    map[pid] = {
      role,
      team: meta.team,
      evilAllyIds: meta.team === "evil" ? evilIds.filter((id) => id !== pid) : [],
      evilBluffRoles: meta.team === "evil" ? [...secrets.evilBluffRoles] : [],
      memos: [...(secrets.memosByPlayer[pid] ?? [])],
      needsNightAction:
        phase === "night" && targetCount > 0 && !submittedSet.has(pid),
      nightTargetCount: targetCount,
    };
  }
  return map;
}

function getLivingNeighbors(
  seatOrder: readonly string[],
  aliveIds: readonly string[],
  playerId: string
): [string | null, string | null] {
  const idx = seatOrder.indexOf(playerId);
  if (idx === -1) return [null, null];
  const n = seatOrder.length;
  let left: string | null = null;
  let right: string | null = null;

  for (let step = 1; step < n; step++) {
    const cand = seatOrder[(idx - step + n) % n];
    if (aliveIds.includes(cand)) {
      left = cand;
      break;
    }
  }
  for (let step = 1; step < n; step++) {
    const cand = seatOrder[(idx + step) % n];
    if (aliveIds.includes(cand) && cand !== left) {
      right = cand;
      break;
    }
  }
  return [left, right];
}

function finishClocktower(
  publicState: ClocktowerPublicState,
  secrets: ClocktowerServerSecrets,
  winnerTeam: ClocktowerTeam,
  headline: string,
  subheadline: string,
  ctx: GameEngineContext
): ClocktowerBundle {
  const winnerIds = publicState.seatOrder.filter(
    (id) => CLOCKTOWER_ROLES[secrets.roles[id]].team === winnerTeam
  );
  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) scoreDeltas[id] = 3;

  const demonId = publicState.seatOrder.find((id) => secrets.roles[id] === "nightmare");
  const demonName = ctx.players.find((p) => p.id === demonId)?.nickname ?? "—";

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Nightmare (Demon)", value: demonName },
      { label: "Days Survived", value: String(publicState.dayNumber) },
      { label: "Living Villagers", value: String(publicState.aliveIds.length) },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      activeNomination: null,
      finalRoles: { ...secrets.roles },
      notice: headline,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(
      publicState.seatOrder,
      publicState.aliveIds,
      publicState.nightNumber,
      "gameover",
      new Set(),
      secrets
    ),
    serverSecrets: secrets,
    outcome,
  };
}

function resolveNightPhase(
  publicState: ClocktowerPublicState,
  secrets: ClocktowerServerSecrets,
  ctx: GameEngineContext
): ClocktowerBundle {
  const nameOf = (id: string) =>
    ctx.players.find((p) => p.id === id)?.nickname ?? "Villager";

  const nextMemos: Record<string, string[]> = {};
  for (const id of publicState.seatOrder) {
    nextMemos[id] = [...(secrets.memosByPlayer[id] ?? [])];
  }

  let nextAlive = [...publicState.aliveIds];
  const nextGhost = { ...publicState.ghostVoteAvailable };
  const nightNum = publicState.nightNumber;

  // 1. Poisoner strikes first
  const poisonerId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "poisoner" && nextAlive.includes(id)
  );
  const poisonedId =
    poisonerId && secrets.nightActions[poisonerId]?.[0]
      ? secrets.nightActions[poisonerId][0]
      : null;

  // 2. Monk protects (unless poisoned!)
  const monkId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "monk" && nextAlive.includes(id)
  );
  const protectedId =
    nightNum >= 2 &&
    monkId &&
    monkId !== poisonedId &&
    secrets.nightActions[monkId]?.[0]
      ? secrets.nightActions[monkId][0]
      : null;

  // 3. Nightmare strikes (from Night 2 onward)
  const demonId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "nightmare" && nextAlive.includes(id)
  );
  let slainId: string | null = null;
  if (nightNum >= 2 && demonId) {
    const rawTarget = secrets.nightActions[demonId]?.[0] ?? null;
    if (rawTarget && nextAlive.includes(rawTarget) && rawTarget !== protectedId) {
      slainId = rawTarget;
      nextAlive = nextAlive.filter((id) => id !== slainId);
      nextGhost[slainId] = true; // Dead player receives 1 Ghost Vote token!

      // Ravenkeeper ability: if slain at night (and not poisoned), learns a random living player's true role
      if (secrets.roles[slainId] === "ravenkeeper" && slainId !== poisonedId) {
        const candidates = publicState.seatOrder.filter((id) => id !== slainId);
        const peekId = candidates[Math.floor(Math.random() * candidates.length)];
        if (peekId) {
          const roleMeta = CLOCKTOWER_ROLES[secrets.roles[peekId]];
          nextMemos[slainId].push(
            `Night ${nightNum} (Ravenkeeper): Your ravens revealed ${nameOf(peekId)} is the ${roleMeta.nameEn}!`
          );
        }
      }
    }
  }

  // 4. Night 1 Bellringer info
  if (nightNum === 1) {
    const bellId = publicState.seatOrder.find((id) => secrets.roles[id] === "bellringer");
    if (bellId) {
      const otherTownsfolk = publicState.seatOrder.filter(
        (id) => id !== bellId && CLOCKTOWER_ROLES[secrets.roles[id]].team === "good"
      );
      const trueOne = otherTownsfolk[0];
      const decoy = publicState.seatOrder.find((id) => id !== bellId && id !== trueOne);
      if (trueOne && decoy) {
        const pair = shuffleArray([trueOne, decoy]);
        const shownRole =
          bellId === poisonedId
            ? CLOCKTOWER_ROLES[GOOD_ROLES_ORDER[Math.floor(Math.random() * GOOD_ROLES_ORDER.length)]]
            : CLOCKTOWER_ROLES[secrets.roles[trueOne]];
        nextMemos[bellId].push(
          `Night 1 (Bellringer): Between ${nameOf(pair[0])} and ${nameOf(pair[1])}, one is the ${shownRole.nameEn}.`
        );
      }
    }
  }

  // 5. Watchman neighbor aura
  const watchmanId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "watchman" && nextAlive.includes(id)
  );
  if (watchmanId) {
    const [n1, n2] = getLivingNeighbors(publicState.seatOrder, nextAlive, watchmanId);
    let evilNeighbors = 0;
    if (n1 && CLOCKTOWER_ROLES[secrets.roles[n1]].team === "evil") evilNeighbors += 1;
    if (n2 && CLOCKTOWER_ROLES[secrets.roles[n2]].team === "evil") evilNeighbors += 1;
    const reported =
      watchmanId === poisonedId ? (evilNeighbors === 0 ? 1 : 0) : evilNeighbors;
    nextMemos[watchmanId].push(
      `Night ${nightNum} (Watchman): You sense ${reported} Evil living neighbor(s) beside you.`
    );
  }

  // 6. Oracle Demon check
  const oracleId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "oracle" && nextAlive.includes(id)
  );
  if (oracleId) {
    const picks = secrets.nightActions[oracleId] ?? [];
    if (picks.length >= 2) {
      const hasDemon = picks.some((id) => secrets.roles[id] === "nightmare");
      const reported = oracleId === poisonedId ? !hasDemon : hasDemon;
      nextMemos[oracleId].push(
        `Night ${nightNum} (Oracle): Scanning ${nameOf(picks[0])} & ${nameOf(picks[1])} → ${reported ? "YES — Nightmare aura detected!" : "NO — Neither reads as the Nightmare."}`
      );
    }
  }

  // 7. Undertaker learns yesterday's executed role
  const undertakerId = publicState.seatOrder.find(
    (id) => secrets.roles[id] === "undertaker" && nextAlive.includes(id)
  );
  if (undertakerId && secrets.lastExecutedId) {
    const actual = CLOCKTOWER_ROLES[secrets.roles[secrets.lastExecutedId]];
    const fake = CLOCKTOWER_ROLES.watchman;
    const shown = undertakerId === poisonedId ? fake : actual;
    nextMemos[undertakerId].push(
      `Night ${nightNum} (Undertaker): Executed villager ${nameOf(secrets.lastExecutedId)} was the ${shown.nameEn}.`
    );
  }

  const nextSecrets: ClocktowerServerSecrets = {
    ...secrets,
    memosByPlayer: nextMemos,
    nightActions: {},
    poisonedId,
  };

  const dawnHeadline =
    nightNum === 1
      ? "Dawn of Day 1: The clocktower tolls — night visions have been whispered. Discuss and nominate!"
      : slainId
        ? `Dawn of Day ${publicState.dayNumber + 1}: ${nameOf(slainId)} perished in the night! (They retain 1 Ghost Vote.)`
        : `Dawn of Day ${publicState.dayNumber + 1}: A miraculous quiet night — nobody perished!`;

  const updatedPublic: ClocktowerPublicState = {
    ...publicState,
    dayNumber: nightNum === 1 ? 1 : publicState.dayNumber + 1,
    aliveIds: nextAlive,
    ghostVoteAvailable: nextGhost,
    nightPendingIds: [],
    nightSubmittedIds: [],
    activeNomination: null,
    nominatedTodayIds: [],
    nominatorsTodayIds: [],
    onTheBlockId: null,
    onTheBlockVotes: 0,
    townChronicle: [dawnHeadline, ...publicState.townChronicle].slice(0, 12),
    notice: dawnHeadline,
    turnEndsAt: computeDeadline(ctx),
  };

  // Check if Nightmare reduced living villagers to <= 2!
  if (nextAlive.length <= 2) {
    return finishClocktower(
      updatedPublic,
      nextSecrets,
      "evil",
      "The Nightmare Claims the Village!",
      `Only ${nextAlive.length} villagers remain alive as darkness falls over the Clocktower.`,
      ctx
    );
  }

  return {
    phase: "day",
    publicState: updatedPublic,
    privateStates: buildPrivateMap(
      publicState.seatOrder,
      nextAlive,
      nightNum,
      "day",
      new Set(),
      nextSecrets
    ),
    serverSecrets: nextSecrets,
    outcome: null,
  };
}

export const clocktowerEngine: GameEngine<
  ClocktowerPublicState,
  ClocktowerPrivateState,
  ClocktowerServerSecrets
> = {
  id: "blood-on-the-clocktower",

  init(ctx) {
    const seatOrder = shuffleArray(ctx.players.slice(0, 15).map((p) => p.id));
    const count = seatOrder.length;
    const minionCount = count >= 10 ? 2 : 1;

    const evilRoles: ClocktowerRoleId[] = ["nightmare", "poisoner"];
    for (let i = 1; i < minionCount; i++) evilRoles.push("cultist");

    const goodNeeded = Math.max(1, count - evilRoles.length);
    const shuffledGood = shuffleArray([...GOOD_ROLES_ORDER]);
    const dealtGood: ClocktowerRoleId[] = [];
    for (let i = 0; i < goodNeeded; i++) {
      dealtGood.push(shuffledGood[i % shuffledGood.length]);
    }
    const evilBluffRoles = shuffledGood
      .filter((r) => !dealtGood.includes(r))
      .slice(0, 3);
    while (evilBluffRoles.length < 3) {
      evilBluffRoles.push(GOOD_ROLES_ORDER[evilBluffRoles.length]);
    }

    const deck = shuffleArray([...evilRoles, ...dealtGood]);
    const roles: Record<string, ClocktowerRoleId> = {};
    const memosByPlayer: Record<string, string[]> = {};
    const ghostVoteAvailable: Record<string, boolean> = {};

    seatOrder.forEach((pid, idx) => {
      roles[pid] = deck[idx];
      memosByPlayer[pid] = [];
      ghostVoteAvailable[pid] = false;
    });

    const secrets: ClocktowerServerSecrets = {
      roles,
      evilBluffRoles,
      memosByPlayer,
      nightActions: {},
      poisonedId: null,
      lastExecutedId: null,
    };

    const nightPendingIds = getNightPendingIds(seatOrder, seatOrder, roles, 1);

    return {
      phase: "reveal_roles",
      publicState: {
        dayNumber: 1,
        nightNumber: 1,
        seatOrder,
        aliveIds: [...seatOrder],
        ghostVoteAvailable,
        revealedPlayerIds: [],
        nightPendingIds,
        nightSubmittedIds: [],
        activeNomination: null,
        nominatedTodayIds: [],
        nominatorsTodayIds: [],
        onTheBlockId: null,
        onTheBlockVotes: 0,
        slayerUsed: false,
        townChronicle: ["The Clocktower Grimoire opens. Inspect your secret role privately."],
        finalRoles: null,
        notice: "Inspect your secret Gothic Village role card.",
        turnEndsAt: null,
      },
      privateStates: buildPrivateMap(
        seatOrder,
        seatOrder,
        1,
        "reveal_roles",
        new Set(),
        secrets
      ),
      serverSecrets: secrets,
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): ClocktowerBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
    const nameOf = (id: string) =>
      ctx.players.find((p) => p.id === id)?.nickname ?? "Villager";

    switch (action.type) {
      case "CONFIRM_ROLE": {
        if (phase !== "reveal_roles") return current;
        const targetId =
          ctx.mode === "local" && typeof action.payload?.playerId === "string"
            ? action.payload.playerId
            : actorId;
        if (!publicState.seatOrder.includes(targetId)) return current;

        const nextRevealed = Array.from(
          new Set([...publicState.revealedPlayerIds, targetId])
        );

        if (nextRevealed.length >= publicState.seatOrder.length) {
          const pending = getNightPendingIds(
            publicState.seatOrder,
            publicState.aliveIds,
            serverSecrets.roles,
            1
          );
          if (pending.length === 0) {
            return resolveNightPhase(
              { ...publicState, revealedPlayerIds: nextRevealed },
              serverSecrets,
              ctx
            );
          }
          return {
            phase: "night",
            publicState: {
              ...publicState,
              revealedPlayerIds: nextRevealed,
              nightPendingIds: pending,
              nightSubmittedIds: [],
              notice: "Night 1 falls — active roles secretly submit their midnight powers!",
              turnEndsAt: computeDeadline(ctx),
            },
            privateStates: buildPrivateMap(
              publicState.seatOrder,
              publicState.aliveIds,
              1,
              "night",
              new Set(),
              serverSecrets
            ),
            serverSecrets,
            outcome: null,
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

      case "NIGHT_CHOICE": {
        if (phase !== "night") return current;
        const chooserId =
          ctx.mode === "local" && typeof action.payload?.actorId === "string"
            ? action.payload.actorId
            : actorId;
        if (!publicState.nightPendingIds.includes(chooserId)) return current;

        const role = serverSecrets.roles[chooserId];
        const needed = getRequiredTargetsForPlayer(
          role,
          publicState.nightNumber,
          publicState.aliveIds.includes(chooserId)
        );
        const rawTargets = Array.isArray(action.payload?.targetIds)
          ? (action.payload.targetIds as unknown[]).filter(
              (id): id is string =>
                typeof id === "string" && publicState.seatOrder.includes(id)
            )
          : [];
        const unique = Array.from(new Set(rawTargets));
        if (unique.length !== needed) return current;
        if (role === "monk" && unique[0] === chooserId) return current;

        const nextNightActions = {
          ...serverSecrets.nightActions,
          [chooserId]: unique,
        };
        const submittedIds = Object.keys(nextNightActions);
        const nextSecrets: ClocktowerServerSecrets = {
          ...serverSecrets,
          nightActions: nextNightActions,
        };

        if (submittedIds.length >= publicState.nightPendingIds.length) {
          return resolveNightPhase(publicState, nextSecrets, ctx);
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            nightSubmittedIds: submittedIds,
          },
          privateStates: buildPrivateMap(
            publicState.seatOrder,
            publicState.aliveIds,
            publicState.nightNumber,
            "night",
            new Set(submittedIds),
            nextSecrets
          ),
          serverSecrets: nextSecrets,
        };
      }

      case "RESOLVE_NIGHT": {
        if (phase !== "night") return current;
        if (!isHost && ctx.mode !== "local") return current;
        return resolveNightPhase(publicState, serverSecrets, ctx);
      }

      case "SLAYER_SHOT": {
        if (phase !== "day" || publicState.slayerUsed) return current;
        const shooterId =
          ctx.mode === "local" && typeof action.payload?.shooterId === "string"
            ? action.payload.shooterId
            : actorId;
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
        if (!publicState.aliveIds.includes(shooterId) || !publicState.aliveIds.includes(targetId)) {
          return current;
        }
        if (serverSecrets.roles[shooterId] !== "slayer") return current;

        const healthySlayer = shooterId !== serverSecrets.poisonedId;
        if (healthySlayer && serverSecrets.roles[targetId] === "nightmare") {
          const nextAlive = publicState.aliveIds.filter((id) => id !== targetId);
          return finishClocktower(
            {
              ...publicState,
              aliveIds: nextAlive,
              slayerUsed: true,
              townChronicle: [
                `${nameOf(shooterId)} (Slayer) fired a silver bolt and SLEW the Nightmare (${nameOf(targetId)})!`,
                ...publicState.townChronicle,
              ],
            },
            serverSecrets,
            "good",
            `${nameOf(shooterId)} Slew the Nightmare!`,
            `A legendary daytime Slayer shot felled ${nameOf(targetId)} — Good wins immediately!`,
            ctx
          );
        }

        const missText = `${nameOf(shooterId)} fired a Slayer shot at ${nameOf(targetId)} — nothing happened!`;
        return {
          ...current,
          publicState: {
            ...publicState,
            slayerUsed: true,
            townChronicle: [missText, ...publicState.townChronicle].slice(0, 12),
            notice: missText,
          },
        };
      }

      case "NOMINATE": {
        if (phase !== "day") return current;
        const nominatorId =
          ctx.mode === "local" && typeof action.payload?.nominatorId === "string"
            ? action.payload.nominatorId
            : actorId;
        const targetId =
          typeof action.payload?.targetId === "string" ? action.payload.targetId : "";

        if (
          !publicState.aliveIds.includes(nominatorId) ||
          !publicState.aliveIds.includes(targetId)
        ) {
          return current;
        }
        if (
          publicState.nominatorsTodayIds.includes(nominatorId) ||
          publicState.nominatedTodayIds.includes(targetId)
        ) {
          return current;
        }

        return {
          ...current,
          phase: "vote",
          publicState: {
            ...publicState,
            activeNomination: {
              nominatorId,
              targetId,
              votes: {},
              votedIds: [],
            },
            nominatorsTodayIds: [...publicState.nominatorsTodayIds, nominatorId],
            nominatedTodayIds: [...publicState.nominatedTodayIds, targetId],
            notice: `${nameOf(nominatorId)} nominated ${nameOf(targetId)} for execution! Cast votes (dead players may spend their 1 Ghost Vote!).`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "CAST_VOTE": {
        if (phase !== "vote" || !publicState.activeNomination) return current;
        const voterId =
          ctx.mode === "local" && typeof action.payload?.voterId === "string"
            ? action.payload.voterId
            : actorId;
        if (!publicState.seatOrder.includes(voterId)) return current;

        const isAlive = publicState.aliveIds.includes(voterId);
        const canGhostVote = !isAlive && publicState.ghostVoteAvailable[voterId];
        let yesVote = Boolean(action.payload?.vote);
        if (!isAlive && !canGhostVote) {
          yesVote = false;
        }

        const nextVotes = {
          ...publicState.activeNomination.votes,
          [voterId]: yesVote,
        };
        const votedIds = Object.keys(nextVotes);

        // Eligible voters: all living + dead who still have a ghost vote
        const eligibleCount = publicState.seatOrder.filter(
          (id) =>
            publicState.aliveIds.includes(id) || publicState.ghostVoteAvailable[id]
        ).length;

        if (votedIds.length < eligibleCount) {
          return {
            ...current,
            publicState: {
              ...publicState,
              activeNomination: {
                ...publicState.activeNomination,
                votes: nextVotes,
                votedIds,
              },
            },
          };
        }

        // Resolve nomination tally
        const yesCount = Object.values(nextVotes).filter(Boolean).length;
        const threshold = Math.ceil(publicState.aliveIds.length / 2);
        const nextGhost = { ...publicState.ghostVoteAvailable };
        for (const [vid, v] of Object.entries(nextVotes)) {
          if (v && !publicState.aliveIds.includes(vid)) {
            nextGhost[vid] = false; // Ghost vote consumed!
          }
        }

        let nextBlockId = publicState.onTheBlockId;
        let nextBlockVotes = publicState.onTheBlockVotes;
        let summary = `${nameOf(publicState.activeNomination.targetId)} received ${yesCount} vote(s) (needed ${threshold}) — spared for now.`;

        if (yesCount >= threshold) {
          if (yesCount > nextBlockVotes) {
            nextBlockId = publicState.activeNomination.targetId;
            nextBlockVotes = yesCount;
            summary = `${nameOf(nextBlockId)} is NOW ON THE BLOCK with ${yesCount} votes!`;
          } else if (yesCount === nextBlockVotes && nextBlockId) {
            nextBlockId = null;
            summary = `Tie at ${yesCount} votes! Nobody is on the execution block.`;
          }
        }

        return {
          ...current,
          phase: "day",
          publicState: {
            ...publicState,
            ghostVoteAvailable: nextGhost,
            activeNomination: null,
            onTheBlockId: nextBlockId,
            onTheBlockVotes: nextBlockVotes,
            townChronicle: [summary, ...publicState.townChronicle].slice(0, 12),
            notice: summary,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "END_DAY": {
        if (phase !== "day") return current;
        if (!isHost && ctx.mode !== "local") return current;

        let nextAlive = [...publicState.aliveIds];
        const nextGhost = { ...publicState.ghostVoteAvailable };
        const execId = publicState.onTheBlockId;
        let duskText = "Dusk falls with no execution today.";

        if (execId && nextAlive.includes(execId)) {
          nextAlive = nextAlive.filter((id) => id !== execId);
          nextGhost[execId] = true; // Executed villager gains 1 Ghost Vote!
          duskText = `At Dusk, the town executed ${nameOf(execId)}!`;

          // Did the town execute the Nightmare (Demon)?!
          if (serverSecrets.roles[execId] === "nightmare") {
            return finishClocktower(
              {
                ...publicState,
                aliveIds: nextAlive,
                ghostVoteAvailable: nextGhost,
                townChronicle: [duskText, ...publicState.townChronicle],
              },
              serverSecrets,
              "good",
              "The Nightmare Has Been Executed!",
              `${nameOf(execId)} was the Demon — the Townsfolk save the Clocktower!`,
              ctx
            );
          }

          if (nextAlive.length <= 2) {
            return finishClocktower(
              {
                ...publicState,
                aliveIds: nextAlive,
                ghostVoteAvailable: nextGhost,
                townChronicle: [duskText, ...publicState.townChronicle],
              },
              serverSecrets,
              "evil",
              "Evil Conquers the Village!",
              `After executing ${nameOf(execId)}, only ${nextAlive.length} villagers remain alive.`,
              ctx
            );
          }
        } else if (nextAlive.length === 3) {
          // Check peaceful Mayor victory!
          const mayorId = nextAlive.find(
            (id) =>
              serverSecrets.roles[id] === "mayor" && id !== serverSecrets.poisonedId
          );
          if (mayorId) {
            return finishClocktower(
              {
                ...publicState,
                townChronicle: [
                  `Peaceful Dusk with 3 survivors — Mayor ${nameOf(mayorId)} secures victory!`,
                  ...publicState.townChronicle,
                ],
              },
              serverSecrets,
              "good",
              "Mayor Secures Peaceful Village Victory!",
              `${nameOf(mayorId)} (Mayor) survived to the final 3 with no execution!`,
              ctx
            );
          }
        }

        // Transition into next Night!
        const nextNightNum = publicState.nightNumber + 1;
        const nextSecrets: ClocktowerServerSecrets = {
          ...serverSecrets,
          lastExecutedId: execId,
          nightActions: {},
        };
        const pending = getNightPendingIds(
          publicState.seatOrder,
          nextAlive,
          nextSecrets.roles,
          nextNightNum
        );

        const nightState: ClocktowerPublicState = {
          ...publicState,
          nightNumber: nextNightNum,
          aliveIds: nextAlive,
          ghostVoteAvailable: nextGhost,
          nightPendingIds: pending,
          nightSubmittedIds: [],
          activeNomination: null,
          onTheBlockId: null,
          onTheBlockVotes: 0,
          townChronicle: [duskText, ...publicState.townChronicle].slice(0, 12),
          notice: `${duskText} Night ${nextNightNum} begins — active roles awaken!`,
          turnEndsAt: computeDeadline(ctx),
        };

        if (pending.length === 0) {
          return resolveNightPhase(nightState, nextSecrets, ctx);
        }

        return {
          phase: "night",
          publicState: nightState,
          privateStates: buildPrivateMap(
            publicState.seatOrder,
            nextAlive,
            nextNightNum,
            "night",
            new Set(),
            nextSecrets
          ),
          serverSecrets: nextSecrets,
          outcome: null,
        };
      }

      default:
        return current;
    }
  },
};
