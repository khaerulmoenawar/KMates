import { shuffleArray } from "@/lib/engines/roles";
import { allEligibleVoted, tallyVotes } from "@/lib/engines/voting";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type OnuwRole =
  | "werewolf"
  | "minion"
  | "seer"
  | "robber"
  | "troublemaker"
  | "drunk"
  | "insomniac"
  | "villager";

export interface OnuwRoleMeta {
  id: OnuwRole;
  team: "village" | "werewolf";
  name: string;
  nameId: string;
  nightPrompt: string;
  nightPromptId: string;
  actionType: "werewolf" | "minion" | "seer" | "robber" | "troublemaker" | "drunk" | "insomniac" | "none";
}

export const ONUW_ROLES: Record<OnuwRole, OnuwRoleMeta> = {
  werewolf: {
    id: "werewolf",
    team: "werewolf",
    name: "Werewolf",
    nameId: "Manusia Serigala",
    nightPrompt: "See fellow Werewolves. If you are alone, peek at 1 Center Card!",
    nightPromptId: "Lihat sesama Serigala. Jika sendirian, intip 1 Kartu Tengah!",
    actionType: "werewolf",
  },
  minion: {
    id: "minion",
    team: "werewolf",
    name: "Minion",
    nameId: "Antek Serigala",
    nightPrompt: "You know who the Werewolves are—protect them at all costs!",
    nightPromptId: "Kamu tahu siapa Serigalanya—lindungi mereka saat diskusi!",
    actionType: "minion",
  },
  seer: {
    id: "seer",
    team: "village",
    name: "Seer",
    nameId: "Peramal",
    nightPrompt: "Inspect 1 player's card OR peek at 2 Center Cards.",
    nightPromptId: "Intip kartu milik 1 pemain ATAU intip 2 Kartu Tengah.",
    actionType: "seer",
  },
  robber: {
    id: "robber",
    team: "village",
    name: "Robber",
    nameId: "Pencuri",
    nightPrompt: "Swap your card with another player and view your new role!",
    nightPromptId: "Tukar kartumu dengan pemain lain lalu lihat peran barumu!",
    actionType: "robber",
  },
  troublemaker: {
    id: "troublemaker",
    team: "village",
    name: "Troublemaker",
    nameId: "Pengacau",
    nightPrompt: "Secretly swap two OTHER players' cards without looking.",
    nightPromptId: "Tukar diam-diam kartu milik 2 pemain LAIN tanpa melihatnya.",
    actionType: "troublemaker",
  },
  drunk: {
    id: "drunk",
    team: "village",
    name: "Drunk",
    nameId: "Pemabuk",
    nightPrompt: "Swap your card with 1 Center Card without seeing what you got.",
    nightPromptId: "Tukar kartumu dengan 1 Kartu Tengah tanpa melihat isinya.",
    actionType: "drunk",
  },
  insomniac: {
    id: "insomniac",
    team: "village",
    name: "Insomniac",
    nameId: "Insomnia",
    nightPrompt: "Check your card at dawn to see if someone swapped your role!",
    nightPromptId: "Periksa kartumu di akhir malam apakah peranmu ditukar orang!",
    actionType: "insomniac",
  },
  villager: {
    id: "villager",
    team: "village",
    name: "Villager",
    nameId: "Warga Desa",
    nightPrompt: "No night power—listen closely at dawn to expose the Werewolves!",
    nightPromptId: "Tidak ada aksi malam—amati percakapan pagi untuk menangkap Serigala!",
    actionType: "none",
  },
};

export interface OnuwPublicState {
  playerOrder: string[];
  rolesInPlay: OnuwRole[];
  /** Sequential night turn order (follows canonical role wake-up order, with passive roles mixed seamlessly) */
  nightQueue: string[];
  nightIndex: number;
  votedPlayerIds: string[];
  notice: string;
  turnEndsAt: number | null;
  /** Strictly null until gameover */
  revealSummary: {
    startingRoles: Record<string, OnuwRole>;
    finalRoles: Record<string, OnuwRole>;
    centerCards: [OnuwRole, OnuwRole, OnuwRole];
    eliminatedIds: string[];
    voteCounts: Record<string, number>;
  } | null;
}

export interface OnuwPrivateState {
  startingRole: OnuwRole;
  /** True if player is lone wolf and allowed to inspect 1 center card */
  isLoneWolf: boolean;
  knownWerewolfIds: string[];
  nightResult: string | null;
  completedNight: boolean;
}

export interface OnuwServerSecrets {
  startingRoles: Record<string, OnuwRole>;
  currentRoles: Record<string, OnuwRole>;
  centerCards: [OnuwRole, OnuwRole, OnuwRole];
  nightResults: Record<string, string | null>;
  completedNightIds: string[];
  ballots: Record<string, string>;
}

type OnuwBundle = EngineStateBundle<
  OnuwPublicState,
  OnuwPrivateState,
  OnuwServerSecrets
>;

const NIGHT_PRIORITY: Record<OnuwRole, number> = {
  werewolf: 1,
  minion: 2,
  seer: 3,
  robber: 4,
  troublemaker: 5,
  drunk: 6,
  insomniac: 7,
  villager: 8,
};

function selectRoleDeck(playerCount: number): OnuwRole[] {
  // Always playerCount + 3 Center Cards
  const total = playerCount + 3;
  const base: OnuwRole[] = [
    "werewolf",
    "werewolf",
    "seer",
    "robber",
    "troublemaker",
    "villager",
  ];
  const extras: OnuwRole[] = [
    "minion",
    "drunk",
    "insomniac",
    "villager",
    "villager",
    "villager",
    "villager",
  ];
  const deck = [...base];
  for (const r of extras) {
    if (deck.length >= total) break;
    deck.push(r);
  }
  return deck.slice(0, total);
}

function computeDawnTimer(ctx: GameEngineContext): number | null {
  if (ctx.settings.roundTimerSeconds <= 0) return null;
  const seconds = Math.max(120, Math.min(360, ctx.settings.roundTimerSeconds * 3));
  return ctx.now + seconds * 1000;
}

function buildPrivateMap(
  playerOrder: readonly string[],
  secrets: OnuwServerSecrets
): Record<string, OnuwPrivateState> {
  const wolfIds = playerOrder.filter((id) => secrets.startingRoles[id] === "werewolf");
  const map: Record<string, OnuwPrivateState> = {};

  for (const id of playerOrder) {
    const startRole = secrets.startingRoles[id];
    const isWolf = startRole === "werewolf";
    const isMinion = startRole === "minion";
    map[id] = {
      startingRole: startRole,
      isLoneWolf: isWolf && wolfIds.length === 1,
      knownWerewolfIds: isWolf
        ? wolfIds.filter((w) => w !== id)
        : isMinion
          ? wolfIds
          : [],
      nightResult: secrets.nightResults[id] ?? null,
      completedNight: secrets.completedNightIds.includes(id),
    };
  }
  return map;
}

function resolveDayVote(bundle: OnuwBundle, ctx: GameEngineContext): OnuwBundle {
  const { publicState, serverSecrets } = bundle;
  const tally = tallyVotes(serverSecrets.ballots, publicState.playerOrder);

  // Official One Night Ultimate Werewolf rule:
  // If everyone receives at most 1 vote, NOBODY is eliminated! Otherwise all tied top-voted players are eliminated.
  const eliminatedIds = tally.topVotes >= 2 ? tally.leaders : [];

  const finalWolfIds = publicState.playerOrder.filter(
    (id) => serverSecrets.currentRoles[id] === "werewolf"
  );
  const finalMinionIds = publicState.playerOrder.filter(
    (id) => serverSecrets.currentRoles[id] === "minion"
  );
  const anyWolfEliminated = eliminatedIds.some(
    (id) => serverSecrets.currentRoles[id] === "werewolf"
  );

  let villageWins = false;
  let headline = "";
  let subheadline = "";

  if (finalWolfIds.length === 0) {
    // No Werewolf among players -> Village wins ONLY if nobody died (or only Minion died)
    if (eliminatedIds.length === 0) {
      villageWins = true;
      headline = "Village Wins! (No Werewolves)";
      subheadline = "All Werewolves were sleeping in the Center — peaceful tie saved the village!";
    } else {
      villageWins = false;
      headline = "Chaos! Innocent Eliminated";
      subheadline = "There were NO Werewolves among the players, yet someone was voted out!";
    }
  } else if (anyWolfEliminated) {
    villageWins = true;
    headline = "Village Wins!";
    subheadline = "A Werewolf was caught at Dawn!";
  } else {
    villageWins = false;
    headline = "Werewolves Win!";
    subheadline =
      eliminatedIds.length === 0
        ? "Nobody was eliminated — the Werewolves survived undetected!"
        : "The village eliminated an innocent instead of a Werewolf!";
  }

  const winnerIds = publicState.playerOrder.filter((id) => {
    const role = serverSecrets.currentRoles[id];
    const team = ONUW_ROLES[role].team;
    if (finalWolfIds.length === 0 && !villageWins && finalMinionIds.length > 0) {
      return role === "minion";
    }
    return villageWins ? team === "village" : team === "werewolf";
  });

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = villageWins ? 1 : 2;
  }

  const outcome: GameOutcome = {
    headline,
    subheadline,
    winnerIds,
    scoreDeltas,
    highlights: [
      {
        label: "Center Cards",
        value: serverSecrets.centerCards
          .map((r) => ONUW_ROLES[r].name)
          .join(", "),
      },
      {
        label: "Eliminated",
        value:
          eliminatedIds.length > 0
            ? eliminatedIds
                .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "?")
                .join(", ")
            : "Nobody",
      },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      turnEndsAt: null,
      revealSummary: {
        startingRoles: { ...serverSecrets.startingRoles },
        finalRoles: { ...serverSecrets.currentRoles },
        centerCards: [...serverSecrets.centerCards] as [OnuwRole, OnuwRole, OnuwRole],
        eliminatedIds,
        voteCounts: tally.counts,
      },
    },
    privateStates: buildPrivateMap(publicState.playerOrder, serverSecrets),
    serverSecrets,
    outcome,
  };
}

export const oneNightWerewolfEngine: GameEngine<
  OnuwPublicState,
  OnuwPrivateState,
  OnuwServerSecrets
> = {
  id: "one-night-werewolf",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.slice(0, 10).map((p) => p.id));
    const roleDeck = selectRoleDeck(playerOrder.length);
    const shuffledDeck = shuffleArray(roleDeck);

    const startingRoles: Record<string, OnuwRole> = {};
    const currentRoles: Record<string, OnuwRole> = {};
    playerOrder.forEach((id, idx) => {
      startingRoles[id] = shuffledDeck[idx];
      currentRoles[id] = shuffledDeck[idx];
    });
    const centerCards: [OnuwRole, OnuwRole, OnuwRole] = [
      shuffledDeck[playerOrder.length],
      shuffledDeck[playerOrder.length + 1],
      shuffledDeck[playerOrder.length + 2],
    ];

    // Order night actions in official priority so Robber acts before Troublemaker, Insomniac sees final state!
    const nightQueue = [...playerOrder].sort(
      (a, b) => NIGHT_PRIORITY[startingRoles[a]] - NIGHT_PRIORITY[startingRoles[b]]
    );

    const secrets: OnuwServerSecrets = {
      startingRoles,
      currentRoles,
      centerCards,
      nightResults: {},
      completedNightIds: [],
      ballots: {},
    };

    return {
      phase: "night",
      publicState: {
        playerOrder,
        rolesInPlay: roleDeck,
        nightQueue,
        nightIndex: 0,
        votedPlayerIds: [],
        notice: "Night falls! Each player wakes privately in order to check their card & act.",
        turnEndsAt: null,
        revealSummary: null,
      },
      privateStates: buildPrivateMap(playerOrder, secrets),
      serverSecrets: secrets,
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx) {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    if (action.type === "NIGHT_ACTION" && phase === "night") {
      const activeId = publicState.nightQueue[publicState.nightIndex];
      const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
      if (actorId !== activeId && ctx.mode !== "local" && !isHost) {
        return current;
      }

      const startRole = serverSecrets.startingRoles[activeId];
      const nextCurrentRoles = { ...serverSecrets.currentRoles };
      const nextCenter = [...serverSecrets.centerCards] as [
        OnuwRole,
        OnuwRole,
        OnuwRole,
      ];
      const nextResults = { ...serverSecrets.nightResults };

      const nameOf = (pid: string) =>
        ctx.players.find((p) => p.id === pid)?.nickname ?? "Player";

      const kind = typeof action.payload?.kind === "string" ? action.payload.kind : "done";

      if (startRole === "werewolf") {
        const wolfIds = publicState.playerOrder.filter(
          (id) => serverSecrets.startingRoles[id] === "werewolf" && id !== activeId
        );
        if (wolfIds.length > 0) {
          nextResults[activeId] = `Your fellow Werewolf: ${wolfIds.map(nameOf).join(", ")}.`;
        } else if (kind === "peek_center") {
          const idx = Math.max(0, Math.min(2, Number(action.payload?.centerIndex ?? 0)));
          nextResults[activeId] = `Lone Wolf peek — Center Card #${idx + 1} is ${ONUW_ROLES[nextCenter[idx]].name}!`;
        } else {
          nextResults[activeId] = "You are the Lone Werewolf.";
        }
      } else if (startRole === "minion") {
        const wolfIds = publicState.playerOrder.filter(
          (id) => serverSecrets.startingRoles[id] === "werewolf"
        );
        nextResults[activeId] =
          wolfIds.length > 0
            ? `The Werewolves are: ${wolfIds.map(nameOf).join(", ")}.`
            : "No player started as a Werewolf — survive the vote to win!";
      } else if (startRole === "seer") {
        if (kind === "peek_player" && typeof action.payload?.targetId === "string") {
          const tid = action.payload.targetId;
          if (publicState.playerOrder.includes(tid) && tid !== activeId) {
            nextResults[activeId] = `${nameOf(tid)} holds ${ONUW_ROLES[nextCurrentRoles[tid]].name}.`;
          }
        } else if (kind === "peek_two_center") {
          const c1 = Math.max(0, Math.min(2, Number(action.payload?.c1 ?? 0)));
          const c2 = Math.max(0, Math.min(2, Number(action.payload?.c2 ?? 1)));
          nextResults[activeId] = `Center #${c1 + 1}: ${ONUW_ROLES[nextCenter[c1]].name} • Center #${c2 + 1}: ${ONUW_ROLES[nextCenter[c2]].name}.`;
        }
      } else if (startRole === "robber") {
        if (kind === "rob" && typeof action.payload?.targetId === "string") {
          const tid = action.payload.targetId;
          if (publicState.playerOrder.includes(tid) && tid !== activeId) {
            const stolen = nextCurrentRoles[tid];
            nextCurrentRoles[tid] = nextCurrentRoles[activeId];
            nextCurrentRoles[activeId] = stolen;
            nextResults[activeId] = `You robbed ${nameOf(tid)} — your NEW role is ${ONUW_ROLES[stolen].name}!`;
          }
        } else {
          nextResults[activeId] = "You chose not to rob anyone.";
        }
      } else if (startRole === "troublemaker") {
        const t1 = typeof action.payload?.target1 === "string" ? action.payload.target1 : "";
        const t2 = typeof action.payload?.target2 === "string" ? action.payload.target2 : "";
        if (
          kind === "swap" &&
          t1 &&
          t2 &&
          t1 !== t2 &&
          t1 !== activeId &&
          t2 !== activeId &&
          publicState.playerOrder.includes(t1) &&
          publicState.playerOrder.includes(t2)
        ) {
          const tmp = nextCurrentRoles[t1];
          nextCurrentRoles[t1] = nextCurrentRoles[t2];
          nextCurrentRoles[t2] = tmp;
          nextResults[activeId] = `You secretly swapped ${nameOf(t1)} and ${nameOf(t2)}!`;
        } else {
          nextResults[activeId] = "You left everyone's cards untouched.";
        }
      } else if (startRole === "drunk") {
        const idx = Math.max(0, Math.min(2, Number(action.payload?.centerIndex ?? 0)));
        const tmp = nextCurrentRoles[activeId];
        nextCurrentRoles[activeId] = nextCenter[idx];
        nextCenter[idx] = tmp;
        nextResults[activeId] = `You swapped your card with Center #${idx + 1} (you don't know your new role!).`;
      } else if (startRole === "insomniac") {
        const finalRole = nextCurrentRoles[activeId];
        nextResults[activeId] =
          finalRole === "insomniac"
            ? "Dawn check: you are STILL the Insomniac."
            : `Dawn check: someone swapped you! Your FINAL role is ${ONUW_ROLES[finalRole].name}!`;
      } else {
        nextResults[activeId] = "You slept peacefully until Dawn.";
      }

      const nextSecrets: OnuwServerSecrets = {
        ...serverSecrets,
        currentRoles: nextCurrentRoles,
        centerCards: nextCenter,
        nightResults: nextResults,
      };

      // Note: Do NOT immediately advance nightIndex on action so player can read their nightResult!
      // Player taps CONFIRM_NIGHT_DONE to pass the night turn cleanly.
      return {
        ...current,
        privateStates: buildPrivateMap(publicState.playerOrder, nextSecrets),
        serverSecrets: nextSecrets,
      };
    }

    if (action.type === "CONFIRM_NIGHT_DONE" && phase === "night") {
      const activeId = publicState.nightQueue[publicState.nightIndex];
      const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
      if (actorId !== activeId && ctx.mode !== "local" && !isHost) return current;

      const completed = Array.from(
        new Set([...serverSecrets.completedNightIds, activeId])
      );
      const nextSecrets: OnuwServerSecrets = {
        ...serverSecrets,
        completedNightIds: completed,
      };
      const nextIdx = publicState.nightIndex + 1;

      if (nextIdx >= publicState.nightQueue.length) {
        return {
          ...current,
          phase: "day_vote",
          publicState: {
            ...publicState,
            nightIndex: nextIdx,
            votedPlayerIds: [],
            notice: "DAWN BREAKS! Debate who got swapped, then cast ONE decisive vote!",
            turnEndsAt: computeDawnTimer(ctx),
          },
          privateStates: buildPrivateMap(publicState.playerOrder, nextSecrets),
          serverSecrets: nextSecrets,
        };
      }

      return {
        ...current,
        publicState: {
          ...publicState,
          nightIndex: nextIdx,
        },
        privateStates: buildPrivateMap(publicState.playerOrder, nextSecrets),
        serverSecrets: nextSecrets,
      };
    }

    if (action.type === "CAST_VOTE" && phase === "day_vote") {
      const voterId =
        ctx.mode === "local" && typeof action.payload?.voterId === "string"
          ? action.payload.voterId
          : actorId;
      const targetId =
        typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
      if (!publicState.playerOrder.includes(voterId)) return current;
      if (!publicState.playerOrder.includes(targetId) || targetId === voterId) return current;

      const nextBallots = { ...serverSecrets.ballots, [voterId]: targetId };
      const nextBundle: OnuwBundle = {
        ...current,
        publicState: {
          ...publicState,
          votedPlayerIds: Object.keys(nextBallots),
        },
        serverSecrets: { ...serverSecrets, ballots: nextBallots },
      };

      if (allEligibleVoted(nextBallots, publicState.playerOrder)) {
        return resolveDayVote(nextBundle, ctx);
      }
      return nextBundle;
    }

    if (action.type === "GROUP_ELIMINATE" && phase === "day_vote") {
      const targetId =
        typeof action.payload?.targetId === "string" ? action.payload.targetId : "";
      const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
      if (ctx.mode !== "local" && !isHost) return current;

      const ballots: Record<string, string> = {};
      if (targetId === "NOBODY") {
        // Every player votes for the next player in a circle -> 1 vote each -> nobody dies!
        publicState.playerOrder.forEach((id, i) => {
          ballots[id] = publicState.playerOrder[(i + 1) % publicState.playerOrder.length];
        });
      } else if (publicState.playerOrder.includes(targetId)) {
        for (const id of publicState.playerOrder) {
          if (id !== targetId) ballots[id] = targetId;
        }
      } else {
        return current;
      }

      return resolveDayVote(
        { ...current, serverSecrets: { ...serverSecrets, ballots } },
        ctx
      );
    }

    if (action.type === "FORCE_RESOLVE_VOTE" && phase === "day_vote") {
      const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;
      if (ctx.mode !== "local" && !isHost) return current;
      return resolveDayVote(current, ctx);
    }

    return current;
  },
};
