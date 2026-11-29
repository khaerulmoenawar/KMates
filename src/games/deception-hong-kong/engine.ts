import { shuffleArray } from "@/lib/engines/roles";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";
import {
  EVIDENCE_CARDS,
  METHOD_CARDS,
  SCENE_TILES,
  type CaseCard,
  type SceneTile,
} from "./deck";

export type DeceptionRole = "forensic" | "culprit" | "accomplice" | "investigator";

export interface SuspectDisplay {
  methods: CaseCard[];
  evidences: CaseCard[];
}

export interface AccusationLog {
  seq: number;
  accuserId: string;
  suspectId: string;
  methodId: string;
  evidenceId: string;
  solved: boolean;
}

export interface DeceptionPublicState {
  playerOrder: string[];
  forensicId: string;
  suspectIds: string[];
  /** Every non-forensic player's 4 public Method cards & 4 public Evidence cards */
  displays: Record<string, SuspectDisplay>;
  revealedPlayerIds: string[];
  /** 6 active Scene Tiles visible to the whole table */
  activeSceneTiles: SceneTile[];
  /** tileId -> chosen option index (0..5) placed silently by the Forensic Scientist */
  markers: Record<string, number>;
  swapsRemaining: number;
  /** Remaining official Golden Badges (1 per non-forensic player) */
  badgeAvailable: Record<string, boolean>;
  accusationLog: AccusationLog[];
  /** Populated ONLY on gameover! */
  revealedSolution: {
    culpritId: string;
    accompliceId: string | null;
    methodId: string;
    evidenceId: string;
  } | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface DeceptionPrivateState {
  role: DeceptionRole;
  /** Visible ONLY to Forensic Scientist, Culprit, and Accomplice! */
  culpritId: string | null;
  solutionMethodId: string | null;
  solutionEvidenceId: string | null;
}

export interface DeceptionServerSecrets {
  roles: Record<string, DeceptionRole>;
  culpritId: string;
  accompliceId: string | null;
  solutionMethodId: string | null;
  solutionEvidenceId: string | null;
  reserveTileIds: string[];
}

type DeceptionBundle = EngineStateBundle<
  DeceptionPublicState,
  DeceptionPrivateState,
  DeceptionServerSecrets
>;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function buildPrivateMap(
  playerOrder: readonly string[],
  secrets: DeceptionServerSecrets
): Record<string, DeceptionPrivateState> {
  const map: Record<string, DeceptionPrivateState> = {};
  for (const pid of playerOrder) {
    const role = secrets.roles[pid] ?? "investigator";
    const knowsTruth =
      role === "forensic" || role === "culprit" || role === "accomplice";
    map[pid] = {
      role,
      culpritId: knowsTruth ? secrets.culpritId : null,
      solutionMethodId: knowsTruth ? secrets.solutionMethodId : null,
      solutionEvidenceId: knowsTruth ? secrets.solutionEvidenceId : null,
    };
  }
  return map;
}

function finishCase(
  publicState: DeceptionPublicState,
  secrets: DeceptionServerSecrets,
  solvedByInvestigatorId: string | null,
  ctx: GameEngineContext
): DeceptionBundle {
  const solved = Boolean(solvedByInvestigatorId);
  const culpritName =
    ctx.players.find((p) => p.id === secrets.culpritId)?.nickname ?? "Culprit";
  const solverName = solvedByInvestigatorId
    ? ctx.players.find((p) => p.id === solvedByInvestigatorId)?.nickname ??
      "Investigator"
    : null;

  const culpritDisplay = publicState.displays[secrets.culpritId];
  const methodCard = culpritDisplay?.methods.find(
    (c) => c.id === secrets.solutionMethodId
  );
  const evidenceCard = culpritDisplay?.evidences.find(
    (c) => c.id === secrets.solutionEvidenceId
  );

  const winnerIds = publicState.playerOrder.filter((pid) => {
    const r = secrets.roles[pid];
    return solved
      ? r === "forensic" || r === "investigator"
      : r === "culprit" || r === "accomplice";
  });

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) {
    scoreDeltas[id] = id === solvedByInvestigatorId ? 3 : 2;
  }

  const outcome: GameOutcome = {
    headline: solved
      ? `Case Solved by ${solverName}!`
      : `${culpritName} Escaped Justice!`,
    subheadline: solved
      ? `Exposed ${culpritName} using ${methodCard?.en ?? "Method"} & ${evidenceCard?.en ?? "Evidence"}.`
      : `All badges spent! ${culpritName} concealed ${methodCard?.en ?? "Method"} & ${evidenceCard?.en ?? "Evidence"}.`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Culprit", value: culpritName },
      { label: "Method", value: methodCard?.en ?? "—" },
      { label: "Key Evidence", value: evidenceCard?.en ?? "—" },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      revealedSolution: {
        culpritId: secrets.culpritId,
        accompliceId: secrets.accompliceId,
        methodId: secrets.solutionMethodId ?? "",
        evidenceId: secrets.solutionEvidenceId ?? "",
      },
      notice: outcome.headline,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(publicState.playerOrder, secrets),
    serverSecrets: secrets,
    outcome,
  };
}

export const deceptionEngine: GameEngine<
  DeceptionPublicState,
  DeceptionPrivateState,
  DeceptionServerSecrets
> = {
  id: "deception-hong-kong",

  init(ctx) {
    const playerOrder = shuffleArray(ctx.players.slice(0, 12).map((p) => p.id));
    const forensicId = playerOrder[0];
    const suspectIds = playerOrder.slice(1);
    const shuffledSuspects = shuffleArray([...suspectIds]);
    const culpritId = shuffledSuspects[0];
    const accompliceId = playerOrder.length >= 6 ? shuffledSuspects[1] : null;

    const roles: Record<string, DeceptionRole> = {
      [forensicId]: "forensic",
      [culpritId]: "culprit",
    };
    if (accompliceId) roles[accompliceId] = "accomplice";
    for (const id of suspectIds) {
      if (!roles[id]) roles[id] = "investigator";
    }

    // Deal 4 unique Methods & 4 unique Evidences per suspect
    const methodPool = shuffleArray([...METHOD_CARDS]);
    const evidencePool = shuffleArray([...EVIDENCE_CARDS]);
    const displays: Record<string, SuspectDisplay> = {};
    const badgeAvailable: Record<string, boolean> = {};

    const cardsPerSuspect = suspectIds.length <= 8 ? 4 : 3;
    suspectIds.forEach((pid, idx) => {
      displays[pid] = {
        methods: methodPool.slice(idx * cardsPerSuspect, (idx + 1) * cardsPerSuspect),
        evidences: evidencePool.slice(idx * cardsPerSuspect, (idx + 1) * cardsPerSuspect),
      };
      badgeAvailable[pid] = true;
    });

    const fixedTiles = SCENE_TILES.filter((t) => t.fixed);
    const optionalTiles = shuffleArray(SCENE_TILES.filter((t) => !t.fixed));
    const activeSceneTiles = [...fixedTiles, ...optionalTiles.slice(0, 4)];
    const reserveTileIds = optionalTiles.slice(4).map((t) => t.id);

    const secrets: DeceptionServerSecrets = {
      roles,
      culpritId,
      accompliceId,
      solutionMethodId: null,
      solutionEvidenceId: null,
      reserveTileIds,
    };

    return {
      phase: "reveal_roles",
      publicState: {
        playerOrder,
        forensicId,
        suspectIds,
        displays,
        revealedPlayerIds: [],
        activeSceneTiles,
        markers: {},
        swapsRemaining: 2,
        badgeAvailable,
        accusationLog: [],
        revealedSolution: null,
        notice: "Inspect your secret role card privately.",
        turnEndsAt: null,
      },
      privateStates: buildPrivateMap(playerOrder, secrets),
      serverSecrets: secrets,
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): DeceptionBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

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
          return {
            ...current,
            phase: "culprit_setup",
            publicState: {
              ...publicState,
              revealedPlayerIds: nextRevealed,
              notice:
                "Culprit is secretly choosing 1 Method card and 1 Key Evidence card from their display...",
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

      case "SELECT_SOLUTION": {
        if (phase !== "culprit_setup") return current;
        if (actorId !== serverSecrets.culpritId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const methodId =
          typeof action.payload?.methodId === "string" ? action.payload.methodId : "";
        const evidenceId =
          typeof action.payload?.evidenceId === "string" ? action.payload.evidenceId : "";

        const display = publicState.displays[serverSecrets.culpritId];
        const validMethod = display?.methods.some((c) => c.id === methodId);
        const validEvidence = display?.evidences.some((c) => c.id === evidenceId);
        if (!validMethod || !validEvidence) return current;

        const nextSecrets: DeceptionServerSecrets = {
          ...serverSecrets,
          solutionMethodId: methodId,
          solutionEvidenceId: evidenceId,
        };
        const forensicName =
          ctx.players.find((p) => p.id === publicState.forensicId)?.nickname ??
          "Forensic Scientist";

        return {
          phase: "forensic_markers",
          publicState: {
            ...publicState,
            notice: `${forensicName} (Forensic Scientist) silently places 6 scene clue markers...`,
          },
          privateStates: buildPrivateMap(publicState.playerOrder, nextSecrets),
          serverSecrets: nextSecrets,
          outcome: null,
        };
      }

      case "SET_SCENE_MARKER": {
        if (phase !== "forensic_markers" && phase !== "investigation") return current;
        if (actorId !== publicState.forensicId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const tileId =
          typeof action.payload?.tileId === "string" ? action.payload.tileId : "";
        const optionIndex = Math.floor(Number(action.payload?.optionIndex));
        const tile = publicState.activeSceneTiles.find((t) => t.id === tileId);
        if (!tile || optionIndex < 0 || optionIndex >= tile.options.length) {
          return current;
        }

        return {
          ...current,
          publicState: {
            ...publicState,
            markers: {
              ...publicState.markers,
              [tileId]: optionIndex,
            },
          },
        };
      }

      case "PUBLISH_MARKERS": {
        if (phase !== "forensic_markers") return current;
        if (actorId !== publicState.forensicId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        const allMarked = publicState.activeSceneTiles.every(
          (t) => typeof publicState.markers[t.id] === "number"
        );
        if (!allMarked) return current;

        return {
          ...current,
          phase: "investigation",
          publicState: {
            ...publicState,
            notice:
              "Investigation open! Study the 6 Forensic Scene clues—each investigator has 1 Golden Badge to solve the case!",
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "SWAP_SCENE_TILE": {
        if (phase !== "investigation") return current;
        if (actorId !== publicState.forensicId && ctx.mode !== "local" && !isHost) {
          return current;
        }
        if (publicState.swapsRemaining <= 0 || serverSecrets.reserveTileIds.length === 0) {
          return current;
        }
        const replaceTileId =
          typeof action.payload?.tileId === "string" ? action.payload.tileId : "";
        const tileIdx = publicState.activeSceneTiles.findIndex(
          (t) => t.id === replaceTileId && !t.fixed
        );
        if (tileIdx === -1) return current;

        const [nextTileId, ...restReserve] = serverSecrets.reserveTileIds;
        const freshTile = SCENE_TILES.find((t) => t.id === nextTileId);
        if (!freshTile) return current;

        const nextTiles = [...publicState.activeSceneTiles];
        nextTiles[tileIdx] = freshTile;
        const nextMarkers = { ...publicState.markers };
        delete nextMarkers[replaceTileId];

        return {
          ...current,
          publicState: {
            ...publicState,
            activeSceneTiles: nextTiles,
            markers: nextMarkers,
            swapsRemaining: publicState.swapsRemaining - 1,
            notice: `Forensic Scientist replaced a scene tile with "${freshTile.titleEn}" — pick a marker on it!`,
          },
          serverSecrets: {
            ...serverSecrets,
            reserveTileIds: restReserve,
          },
        };
      }

      case "MAKE_ACCUSATION": {
        if (phase !== "investigation") return current;
        const accuserId =
          ctx.mode === "local" && typeof action.payload?.accuserId === "string"
            ? action.payload.accuserId
            : actorId;
        if (!publicState.badgeAvailable[accuserId]) return current;

        const suspectId =
          typeof action.payload?.suspectId === "string" ? action.payload.suspectId : "";
        const methodId =
          typeof action.payload?.methodId === "string" ? action.payload.methodId : "";
        const evidenceId =
          typeof action.payload?.evidenceId === "string" ? action.payload.evidenceId : "";

        if (!publicState.displays[suspectId]) return current;

        const solved =
          suspectId === serverSecrets.culpritId &&
          methodId === serverSecrets.solutionMethodId &&
          evidenceId === serverSecrets.solutionEvidenceId;

        const nextBadges = {
          ...publicState.badgeAvailable,
          [accuserId]: false,
        };
        const logEntry: AccusationLog = {
          seq: publicState.accusationLog.length + 1,
          accuserId,
          suspectId,
          methodId,
          evidenceId,
          solved,
        };
        const updatedPublic: DeceptionPublicState = {
          ...publicState,
          badgeAvailable: nextBadges,
          accusationLog: [logEntry, ...publicState.accusationLog],
        };

        if (solved) {
          return finishCase(updatedPublic, serverSecrets, accuserId, ctx);
        }

        // Check if ANY non-culprit/non-accomplice investigator still holds a badge
        const anyGoodBadgeLeft = publicState.suspectIds.some(
          (id) =>
            serverSecrets.roles[id] === "investigator" && nextBadges[id] === true
        );
        if (!anyGoodBadgeLeft) {
          return finishCase(updatedPublic, serverSecrets, null, ctx);
        }

        const accuserName =
          ctx.players.find((p) => p.id === accuserId)?.nickname ?? "Investigator";
        return {
          ...current,
          publicState: {
            ...updatedPublic,
            notice: `${accuserName}'s accusation was WRONG! Their Golden Badge is spent — keep investigating!`,
          },
        };
      }

      case "CONCLUDE_UNSOLVED": {
        if (phase !== "investigation") return current;
        if (actorId !== publicState.forensicId && !isHost && ctx.mode !== "local") {
          return current;
        }
        return finishCase(publicState, serverSecrets, null, ctx);
      }

      default:
        return current;
    }
  },
};
