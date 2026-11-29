import { shuffleArray } from "@/lib/engines/roles";
import { randomInt } from "@/lib/utils";
import type {
  EngineStateBundle,
  GameAction,
  GameEngine,
  GameEngineContext,
  GameOutcome,
} from "@/types/game";

export type CamelColor = "amber" | "crimson" | "emerald" | "cobalt" | "teal";

export const CAMEL_COLORS: CamelColor[] = [
  "amber",
  "crimson",
  "emerald",
  "cobalt",
  "teal",
];

export const CAMEL_META: Record<
  CamelColor,
  { name: string; nameId: string; hex: string; glyph: string }
> = {
  amber: { name: "Amber", nameId: "Kuning", hex: "#F59E0B", glyph: "camel" },
  crimson: { name: "Crimson", nameId: "Merah", hex: "#E05252", glyph: "camel" },
  emerald: { name: "Emerald", nameId: "Hijau", hex: "#38B27A", glyph: "camel" },
  cobalt: { name: "Cobalt", nameId: "Biru", hex: "#4A90E2", glyph: "camel" },
  teal: { name: "Teal", nameId: "Toska", hex: "#26B5B0", glyph: "camel" },
};

export interface DesertTile {
  space: number; // 2..15
  ownerId: string;
  effect: 1 | -1; // +1 Oasis, -1 Mirage
}

export interface LegBetTicket {
  camel: CamelColor;
  value: 5 | 3 | 2;
}

export interface CamelMoveLog {
  seq: number;
  actorId: string;
  camel: CamelColor;
  carried: CamelColor[];
  roll: 1 | 2 | 3;
  fromSpace: number;
  landedSpace: number;
  finalSpace: number;
  tileTriggered: "oasis" | "mirage" | null;
  summary: string;
}

export interface LegPayoutSummary {
  leg: number;
  firstPlace: CamelColor;
  secondPlace: CamelColor;
  coinDeltas: Record<string, number>;
}

export interface CamelUpPublicState {
  leg: number;
  turnOrder: string[];
  currentTurnIndex: number;
  /** Space index (1..19) -> bottom-to-top stack of camels on that tile */
  track: Record<number, CamelColor[]>;
  /** Camels still left inside the pyramid for this leg */
  pyramidRemaining: CamelColor[];
  /** Rolled results already popped this leg */
  rolledThisLeg: Array<{ camel: CamelColor; roll: 1 | 2 | 3 }>;
  /** Available leg betting stacks per camel (top ticket is index 0) */
  legTicketStacks: Record<CamelColor, Array<5 | 3 | 2>>;
  /** Leg tickets currently held by each player */
  playerLegTickets: Record<string, LegBetTicket[]>;
  /** Placed Oasis (+1) / Mirage (-1) tiles */
  desertTiles: DesertTile[];
  coins: Record<string, number>;
  /** Public counts ONLY (exact colors kept strictly in serverSecrets until race end!) */
  overallWinnerBetCount: number;
  overallLoserBetCount: number;
  lastMove: CamelMoveLog | null;
  legSummary: LegPayoutSummary | null;
  notice: string;
  turnEndsAt: number | null;
}

export interface CamelUpPrivateState {
  /** Which camel cards this player already spent on Overall Winner/Loser bets */
  usedOverallCamels: CamelColor[];
  myOverallBets: Array<{ kind: "winner" | "loser"; camel: CamelColor }>;
}

export interface CamelUpServerSecrets {
  overallWinnerBets: Array<{ playerId: string; camel: CamelColor }>;
  overallLoserBets: Array<{ playerId: string; camel: CamelColor }>;
}

type CamelUpBundle = EngineStateBundle<
  CamelUpPublicState,
  CamelUpPrivateState,
  CamelUpServerSecrets
>;

const TRACK_FINISH = 16;

function computeDeadline(ctx: GameEngineContext): number | null {
  return ctx.settings.roundTimerSeconds > 0
    ? ctx.now + ctx.settings.roundTimerSeconds * 1000
    : null;
}

function createFreshLegTickets(): Record<CamelColor, Array<5 | 3 | 2>> {
  return {
    amber: [5, 3, 2],
    crimson: [5, 3, 2],
    emerald: [5, 3, 2],
    cobalt: [5, 3, 2],
    teal: [5, 3, 2],
  };
}

function buildPrivateMap(
  turnOrder: readonly string[],
  secrets: CamelUpServerSecrets
): Record<string, CamelUpPrivateState> {
  const map: Record<string, CamelUpPrivateState> = {};
  for (const id of turnOrder) {
    const myBets: Array<{ kind: "winner" | "loser"; camel: CamelColor }> = [];
    for (const b of secrets.overallWinnerBets) {
      if (b.playerId === id) myBets.push({ kind: "winner", camel: b.camel });
    }
    for (const b of secrets.overallLoserBets) {
      if (b.playerId === id) myBets.push({ kind: "loser", camel: b.camel });
    }
    map[id] = {
      usedOverallCamels: myBets.map((b) => b.camel),
      myOverallBets: myBets,
    };
  }
  return map;
}

/**
 * Returns camels ordered from 1st place (furthest space, highest on stack) to 5th place.
 */
export function rankCamels(track: Record<number, CamelColor[]>): CamelColor[] {
  const spaces = Object.keys(track)
    .map(Number)
    .sort((a, b) => b - a);

  const ranked: CamelColor[] = [];
  for (const sp of spaces) {
    const stack = track[sp] ?? [];
    for (let i = stack.length - 1; i >= 0; i--) {
      ranked.push(stack[i]);
    }
  }
  return ranked;
}

export function findCamelSpace(
  track: Record<number, CamelColor[]>,
  camel: CamelColor
): { space: number; stackIndex: number } {
  for (const [k, stack] of Object.entries(track)) {
    const idx = stack.indexOf(camel);
    if (idx !== -1) {
      return { space: Number(k), stackIndex: idx };
    }
  }
  return { space: 1, stackIndex: 0 };
}

function cloneTrack(track: Record<number, CamelColor[]>): Record<number, CamelColor[]> {
  const copy: Record<number, CamelColor[]> = {};
  for (const [k, stack] of Object.entries(track)) {
    if (stack.length > 0) copy[Number(k)] = [...stack];
  }
  return copy;
}

export function canPlaceDesertTile(
  space: number,
  ownerId: string,
  track: Record<number, CamelColor[]>,
  tiles: readonly DesertTile[]
): boolean {
  if (space < 2 || space > 15) return false;
  if ((track[space]?.length ?? 0) > 0) return false;
  for (const t of tiles) {
    if (t.ownerId === ownerId) continue; // player may relocate their own tile
    if (Math.abs(t.space - space) <= 1) return false;
  }
  return true;
}

function scoreLegPayouts(
  publicState: CamelUpPublicState
): { nextCoins: Record<string, number>; summary: LegPayoutSummary } {
  const ranking = rankCamels(publicState.track);
  const first = ranking[0];
  const second = ranking[1];
  const nextCoins = { ...publicState.coins };
  const coinDeltas: Record<string, number> = {};

  for (const pid of publicState.turnOrder) {
    let delta = 0;
    const tickets = publicState.playerLegTickets[pid] ?? [];
    for (const t of tickets) {
      if (t.camel === first) delta += t.value;
      else if (t.camel === second) delta += 1;
      else delta -= 1;
    }
    const prev = nextCoins[pid] ?? 0;
    const updated = Math.max(0, prev + delta);
    coinDeltas[pid] = updated - prev;
    nextCoins[pid] = updated;
  }

  return {
    nextCoins,
    summary: {
      leg: publicState.leg,
      firstPlace: first,
      secondPlace: second,
      coinDeltas,
    },
  };
}

function finishRace(
  publicState: CamelUpPublicState,
  secrets: CamelUpServerSecrets,
  ctx: GameEngineContext
): CamelUpBundle {
  const { nextCoins: afterLegCoins, summary: legSummary } = scoreLegPayouts(publicState);
  const ranking = rankCamels(publicState.track);
  const raceWinner = ranking[0];
  const raceLoser = ranking[ranking.length - 1];

  const finalCoins = { ...afterLegCoins };
  const OVERALL_PAYOUTS = [8, 5, 3, 2, 1];

  let winOrder = 0;
  for (const bet of secrets.overallWinnerBets) {
    if (bet.camel === raceWinner) {
      const reward = OVERALL_PAYOUTS[Math.min(winOrder, OVERALL_PAYOUTS.length - 1)];
      finalCoins[bet.playerId] = (finalCoins[bet.playerId] ?? 0) + reward;
      winOrder += 1;
    } else {
      finalCoins[bet.playerId] = Math.max(0, (finalCoins[bet.playerId] ?? 0) - 1);
    }
  }

  let loseOrder = 0;
  for (const bet of secrets.overallLoserBets) {
    if (bet.camel === raceLoser) {
      const reward = OVERALL_PAYOUTS[Math.min(loseOrder, OVERALL_PAYOUTS.length - 1)];
      finalCoins[bet.playerId] = (finalCoins[bet.playerId] ?? 0) + reward;
      loseOrder += 1;
    } else {
      finalCoins[bet.playerId] = Math.max(0, (finalCoins[bet.playerId] ?? 0) - 1);
    }
  }

  const bestCoins = Math.max(...publicState.turnOrder.map((id) => finalCoins[id] ?? 0));
  const winnerIds = publicState.turnOrder.filter((id) => (finalCoins[id] ?? 0) === bestCoins);
  const winnerNames = winnerIds
    .map((id) => ctx.players.find((p) => p.id === id)?.nickname ?? "Player")
    .join(" & ");

  const scoreDeltas: Record<string, number> = {};
  for (const id of winnerIds) scoreDeltas[id] = 3;

  const outcome: GameOutcome = {
    headline: `${winnerNames} Wins Desert Derby!`,
    subheadline: `${CAMEL_META[raceWinner].name} crossed the finish line first! Top purse: ${bestCoins} gold coins.`,
    winnerIds,
    scoreDeltas,
    highlights: [
      { label: "Winning Camel", value: CAMEL_META[raceWinner].name },
      { label: "Last Place Camel", value: CAMEL_META[raceLoser].name },
      { label: "Top Purse", value: `${bestCoins} Coins` },
    ],
  };

  return {
    phase: "gameover",
    publicState: {
      ...publicState,
      coins: finalCoins,
      legSummary,
      notice: `${CAMEL_META[raceWinner].name} won the race! Overall bets settled.`,
      turnEndsAt: null,
    },
    privateStates: buildPrivateMap(publicState.turnOrder, secrets),
    serverSecrets: secrets,
    outcome,
  };
}

export const camelUpEngine: GameEngine<
  CamelUpPublicState,
  CamelUpPrivateState,
  CamelUpServerSecrets
> = {
  id: "camel-up",

  init(ctx) {
    const turnOrder = shuffleArray(ctx.players.slice(0, 8).map((p) => p.id));
    const coins: Record<string, number> = {};
    const playerLegTickets: Record<string, LegBetTicket[]> = {};
    for (const id of turnOrder) {
      coins[id] = 3; // Classic 3 starting coins
      playerLegTickets[id] = [];
    }

    // Roll all 5 camels onto spaces 1..3 randomly to start the race
    const track: Record<number, CamelColor[]> = {};
    for (const color of shuffleArray(CAMEL_COLORS)) {
      const startSpace = randomInt(1, 3);
      track[startSpace] = [...(track[startSpace] ?? []), color];
    }

    const firstName =
      ctx.players.find((p) => p.id === turnOrder[0])?.nickname ?? "Player 1";
    const secrets: CamelUpServerSecrets = {
      overallWinnerBets: [],
      overallLoserBets: [],
    };

    return {
      phase: "playing",
      publicState: {
        leg: 1,
        turnOrder,
        currentTurnIndex: 0,
        track,
        pyramidRemaining: shuffleArray([...CAMEL_COLORS]),
        rolledThisLeg: [],
        legTicketStacks: createFreshLegTickets(),
        playerLegTickets,
        desertTiles: [],
        coins,
        overallWinnerBetCount: 0,
        overallLoserBetCount: 0,
        lastMove: null,
        legSummary: null,
        notice: `Leg 1 begins! ${firstName} goes first — shake the pyramid, place a leg bet, or set a desert tile.`,
        turnEndsAt: computeDeadline(ctx),
      },
      privateStates: buildPrivateMap(turnOrder, secrets),
      serverSecrets: secrets,
      outcome: null,
    };
  },

  reduce(current, action: GameAction, actorId, ctx): CamelUpBundle {
    const { phase, publicState, serverSecrets } = current;
    if (phase === "gameover") return current;

    // Advance from leg summary overlay into the next leg
    if (phase === "leg_summary" && action.type === "NEXT_LEG") {
      const playerLegTickets: Record<string, LegBetTicket[]> = {};
      for (const id of publicState.turnOrder) playerLegTickets[id] = [];
      const nextStarter =
        ctx.players.find((p) => p.id === publicState.turnOrder[publicState.currentTurnIndex])
          ?.nickname ?? "Player";

      return {
        phase: "playing",
        publicState: {
          ...publicState,
          leg: publicState.leg + 1,
          pyramidRemaining: shuffleArray([...CAMEL_COLORS]),
          rolledThisLeg: [],
          legTicketStacks: createFreshLegTickets(),
          playerLegTickets,
          desertTiles: [],
          legSummary: null,
          notice: `Leg ${publicState.leg + 1} begins! ${nextStarter}'s turn.`,
          turnEndsAt: computeDeadline(ctx),
        },
        privateStates: current.privateStates,
        serverSecrets,
        outcome: null,
      };
    }

    if (phase !== "playing") return current;

    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    const activePlayer = ctx.players.find((p) => p.id === activeId);
    const activeName = activePlayer?.nickname ?? "Player";
    const isHost = ctx.players.find((p) => p.id === actorId)?.isHost ?? false;

    if (
      actorId !== activeId &&
      ctx.mode !== "local" &&
      !(activePlayer?.isBot && isHost)
    ) {
      return current;
    }

    const nextTurnIndex = (publicState.currentTurnIndex + 1) % publicState.turnOrder.length;

    switch (action.type) {
      case "ROLL_PYRAMID": {
        if (publicState.pyramidRemaining.length === 0) return current;
        const pickIdx = randomInt(0, publicState.pyramidRemaining.length - 1);
        const camel = publicState.pyramidRemaining[pickIdx];
        const nextPyramid = publicState.pyramidRemaining.filter((_, i) => i !== pickIdx);
        const roll = randomInt(1, 3) as 1 | 2 | 3;

        const nextTrack = cloneTrack(publicState.track);
        const { space: fromSpace, stackIndex } = findCamelSpace(nextTrack, camel);
        const sourceStack = nextTrack[fromSpace] ?? [];
        const carried = sourceStack.slice(stackIndex);
        const remainingHere = sourceStack.slice(0, stackIndex);

        if (remainingHere.length > 0) nextTrack[fromSpace] = remainingHere;
        else delete nextTrack[fromSpace];

        const landedSpace = fromSpace + roll;
        let finalSpace = landedSpace;
        let tileTriggered: "oasis" | "mirage" | null = null;
        const nextCoins = {
          ...publicState.coins,
          [activeId]: (publicState.coins[activeId] ?? 0) + 1,
        };

        const hitTile = publicState.desertTiles.find((t) => t.space === landedSpace);
        if (hitTile) {
          nextCoins[hitTile.ownerId] = (nextCoins[hitTile.ownerId] ?? 0) + 1;
          if (hitTile.effect === 1) {
            finalSpace = landedSpace + 1;
            tileTriggered = "oasis";
            // Oasis lands ON TOP of camels on finalSpace
            nextTrack[finalSpace] = [...(nextTrack[finalSpace] ?? []), ...carried];
          } else {
            finalSpace = Math.max(1, landedSpace - 1);
            tileTriggered = "mirage";
            // Mirage slides UNDERNEATH camels on finalSpace
            nextTrack[finalSpace] = [...carried, ...(nextTrack[finalSpace] ?? [])];
          }
        } else {
          nextTrack[finalSpace] = [...(nextTrack[finalSpace] ?? []), ...carried];
        }

        const seq = (publicState.lastMove?.seq ?? 0) + 1;
        const carryText =
          carried.length > 1 ? ` (+${carried.length - 1} stacked)` : "";
        const tileText =
          tileTriggered === "oasis"
            ? " Hit Oasis (+1)!"
            : tileTriggered === "mirage"
              ? " Hit Mirage (-1)!"
              : "";
        const summary = `${activeName} shook the pyramid (+1 coin): ${CAMEL_META[camel].name}${carryText} rolled ${roll} → #${finalSpace}!${tileText}`;

        const updatedPublic: CamelUpPublicState = {
          ...publicState,
          currentTurnIndex: nextTurnIndex,
          track: nextTrack,
          pyramidRemaining: nextPyramid,
          rolledThisLeg: [...publicState.rolledThisLeg, { camel, roll }],
          coins: nextCoins,
          lastMove: {
            seq,
            actorId: activeId,
            camel,
            carried,
            roll,
            fromSpace,
            landedSpace,
            finalSpace,
            tileTriggered,
            summary,
          },
          notice: summary,
          turnEndsAt: computeDeadline(ctx),
        };

        // Did any camel cross space 16? Race over!
        if (finalSpace > TRACK_FINISH) {
          return finishRace(updatedPublic, serverSecrets, ctx);
        }

        // Did the 5th and final die pop out of the pyramid? End leg & pay leg tickets!
        if (nextPyramid.length === 0) {
          const { nextCoins: settledCoins, summary: legSummary } =
            scoreLegPayouts(updatedPublic);
          return {
            phase: "leg_summary",
            publicState: {
              ...updatedPublic,
              coins: settledCoins,
              legSummary,
              notice: `Leg ${publicState.leg} complete! ${CAMEL_META[legSummary.firstPlace].name} leads ahead of ${CAMEL_META[legSummary.secondPlace].name}.`,
              turnEndsAt: null,
            },
            privateStates: current.privateStates,
            serverSecrets,
            outcome: null,
          };
        }

        return {
          ...current,
          publicState: updatedPublic,
        };
      }

      case "BET_LEG": {
        const camel = action.payload?.camel as CamelColor;
        if (!CAMEL_COLORS.includes(camel)) return current;
        const stack = publicState.legTicketStacks[camel] ?? [];
        if (stack.length === 0) return current;

        const [ticketVal, ...restStack] = stack;
        const nextStacks = {
          ...publicState.legTicketStacks,
          [camel]: restStack,
        };
        const nextTickets = {
          ...publicState.playerLegTickets,
          [activeId]: [
            ...(publicState.playerLegTickets[activeId] ?? []),
            { camel, value: ticketVal },
          ],
        };

        return {
          ...current,
          publicState: {
            ...publicState,
            currentTurnIndex: nextTurnIndex,
            legTicketStacks: nextStacks,
            playerLegTickets: nextTickets,
            notice: `${activeName} grabbed the ${ticketVal}-coin leg bet on ${CAMEL_META[camel].name}!`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "PLACE_TILE": {
        const space = Math.floor(Number(action.payload?.space));
        const effect = action.payload?.effect === -1 ? -1 : 1;
        if (!canPlaceDesertTile(space, activeId, publicState.track, publicState.desertTiles)) {
          return current;
        }
        const nextTiles = [
          ...publicState.desertTiles.filter((t) => t.ownerId !== activeId),
          { space, ownerId: activeId, effect: effect as 1 | -1 },
        ];
        return {
          ...current,
          publicState: {
            ...publicState,
            currentTurnIndex: nextTurnIndex,
            desertTiles: nextTiles,
            notice: `${activeName} placed ${effect === 1 ? "an Oasis (+1)" : "a Mirage (-1)"} on tile #${space}.`,
            turnEndsAt: computeDeadline(ctx),
          },
        };
      }

      case "BET_OVERALL": {
        const kind = action.payload?.kind === "loser" ? "loser" : "winner";
        const camel = action.payload?.camel as CamelColor;
        if (!CAMEL_COLORS.includes(camel)) return current;

        const myPrivate = current.privateStates[activeId];
        if (myPrivate?.usedOverallCamels.includes(camel)) return current;

        const nextSecrets: CamelUpServerSecrets = {
          overallWinnerBets:
            kind === "winner"
              ? [...serverSecrets.overallWinnerBets, { playerId: activeId, camel }]
              : serverSecrets.overallWinnerBets,
          overallLoserBets:
            kind === "loser"
              ? [...serverSecrets.overallLoserBets, { playerId: activeId, camel }]
              : serverSecrets.overallLoserBets,
        };

        return {
          phase: "playing",
          publicState: {
            ...publicState,
            currentTurnIndex: nextTurnIndex,
            overallWinnerBetCount: nextSecrets.overallWinnerBets.length,
            overallLoserBetCount: nextSecrets.overallLoserBets.length,
            notice: `${activeName} placed a secret Overall ${kind === "winner" ? "Winner" : "Loser"} wager!`,
            turnEndsAt: computeDeadline(ctx),
          },
          privateStates: buildPrivateMap(publicState.turnOrder, nextSecrets),
          serverSecrets: nextSecrets,
          outcome: null,
        };
      }

      default:
        return current;
    }
  },

  getBotAction(current, botId) {
    if (current.phase === "leg_summary") {
      return { type: "NEXT_LEG" };
    }
    if (current.phase !== "playing") return null;

    const { publicState, privateStates } = current;
    const activeId = publicState.turnOrder[publicState.currentTurnIndex];
    if (activeId !== botId) return null;

    const ranking = rankCamels(publicState.track);
    const leader = ranking[0];
    const trailer = ranking[ranking.length - 1];
    const leaderPos = findCamelSpace(publicState.track, leader).space;
    const myUsed = privateStates[botId]?.usedOverallCamels ?? [];

    // 1. Late-race overall bet if leader is ahead of space 11 and card available
    if (leaderPos >= 11 && !myUsed.includes(leader) && Math.random() < 0.55) {
      return { type: "BET_OVERALL", payload: { kind: "winner", camel: leader } };
    }
    if (leaderPos >= 10 && !myUsed.includes(trailer) && Math.random() < 0.35) {
      return { type: "BET_OVERALL", payload: { kind: "loser", camel: trailer } };
    }

    // 2. Grab top leg bet ticket on the current leader if 5 or 3 is open and <= 3 dice remain
    const leaderTickets = publicState.legTicketStacks[leader] ?? [];
    if (
      leaderTickets.length > 0 &&
      leaderTickets[0] >= 3 &&
      publicState.pyramidRemaining.length <= 3 &&
      Math.random() < 0.65
    ) {
      return { type: "BET_LEG", payload: { camel: leader } };
    }

    // 3. Occasionally place an Oasis right in front of the leading stack
    const candidateSpace = leaderPos + 2;
    if (
      !publicState.desertTiles.some((t) => t.ownerId === botId) &&
      canPlaceDesertTile(candidateSpace, botId, publicState.track, publicState.desertTiles) &&
      Math.random() < 0.3
    ) {
      return {
        type: "PLACE_TILE",
        payload: { space: candidateSpace, effect: 1 },
      };
    }

    // 4. Default reliable coin + progress action: shake the pyramid!
    return { type: "ROLL_PYRAMID" };
  },
};
