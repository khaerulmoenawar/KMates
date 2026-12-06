"use client";

import { getCatalogGame } from "@/games/catalog";
import { getGameEngine } from "@/games/engines";
import { BOT_NAMES, PLAYER_AVATARS, PLAYER_COLORS } from "@/lib/constants";
import { createId } from "@/lib/utils";
import type {
  AnimationCue,
  EngineStateBundle,
  GameAction,
  LiveStrokePacket,
  MatchSeriesState,
  Player,
  ReactionPacket,
  RoomSettings,
} from "@/types/game";
import {
  advanceSeriesOnRoundEnd,
  createInitialMatchSeries,
  getDefaultSettingsForGame,
  normalizeRoomSettings,
  prepareNextSeriesRound,
} from "./match-settings";
import type {
  AnimationCueListener,
  GameSessionAdapter,
  LiveStrokeListener,
  ReactionListener,
  SessionSnapshot,
  SnapshotListener,
} from "./types";

const LOCAL_ROSTER_KEY = "kmates_local_roster_v1";

function createStarterPlayers(): Player[] {
  const defaults = [
    { name: "Player 1", avatar: "fox", color: PLAYER_COLORS[0] },
    { name: "Player 2", avatar: "owl", color: PLAYER_COLORS[1] },
    { name: "Player 3", avatar: "wolf", color: PLAYER_COLORS[2] },
    { name: "Player 4", avatar: "bear", color: PLAYER_COLORS[3] },
  ];
  return defaults.map((d, idx) => {
    const id = `local_seat_${idx + 1}`;
    return {
      id,
      userId: id,
      nickname: d.name,
      avatar: d.avatar,
      color: d.color,
      isHost: idx === 0,
      isBot: false,
      isConnected: true,
      score: 0,
      seatOrder: idx,
    };
  });
}

function loadSavedPlayers(): Player[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_ROSTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Player[];
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed.slice(0, 16).map((p, idx) => ({
        ...p,
        isHost: idx === 0,
        isConnected: true,
        seatOrder: idx,
      }));
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export class LocalDeviceAdapter implements GameSessionAdapter {
  private snapshot: SessionSnapshot;
  private bundle: EngineStateBundle | null = null;
  private listeners = new Set<SnapshotListener>();
  private strokeListeners = new Set<LiveStrokeListener>();
  private cueListeners = new Set<AnimationCueListener>();
  private reactionListeners = new Set<ReactionListener>();
  private botTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(initialGameId = "mr-white") {
    const players = createStarterPlayers();
    const initialCatalog = getCatalogGame(initialGameId);
    this.snapshot = {
      mode: "local",
      room: {
        id: "local-table",
        code: "LOCL",
        hostUserId: players[0]?.userId ?? "local-host",
        activeGameId: initialGameId,
        status: "lobby",
        settings: getDefaultSettingsForGame(initialCatalog, 60),
      },
      players,
      me: players[0] ?? null,
      connectionStatus: "local",
      presentUserIds: players.map((p) => p.userId),
      hostHandoffNotice: null,
      publicState: null,
      myPrivateState: null,
      localPrivateStates: {},
      phase: "lobby",
      version: 1,
      outcome: null,
      matchSeries: null,
      error: null,
      isBusy: false,
      pendingActionType: null,
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  private persistRoster(players: Player[]): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LOCAL_ROSTER_KEY, JSON.stringify(players));
    } catch {
      // Ignore quota errors
    }
  }

  private clearBotTimer(): void {
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }

  private scheduleBotMoveIfNeeded(): void {
    this.clearBotTimer();
    const room = this.snapshot.room;
    if (!room || room.status !== "playing" || !this.bundle) return;

    const engine = getGameEngine(room.activeGameId);
    if (!engine?.getBotAction) return;

    const bots = this.snapshot.players.filter((p) => p.isBot);
    for (const bot of bots) {
      const botAction = engine.getBotAction(this.bundle, bot.id, {
        players: this.snapshot.players,
        settings: room.settings,
        mode: "local",
        now: Date.now(),
      });
      if (botAction) {
        this.botTimer = setTimeout(() => {
          void this.dispatch(botAction, bot.id);
        }, 720);
        return;
      }
    }
  }

  public async connect(): Promise<void> {
    const saved = loadSavedPlayers();
    if (saved && this.snapshot.phase === "lobby" && this.snapshot.room) {
      this.snapshot = {
        ...this.snapshot,
        players: saved,
        me: saved[0] ?? null,
        presentUserIds: saved.map((p) => p.userId),
        room: {
          ...this.snapshot.room,
          hostUserId: saved[0]?.userId ?? "local-host",
        },
      };
    }
    this.emit();
  }

  public disconnect(): void {
    this.clearBotTimer();
  }

  public getSnapshot(): SessionSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async startGame(gameId?: string, continueSeries = false): Promise<void> {
    this.clearBotTimer();
    const room = this.snapshot.room;
    if (!room) return;

    const targetGameId = gameId || room.activeGameId;
    const catalog = getCatalogGame(targetGameId);
    const engine = getGameEngine(targetGameId);

    if (!catalog || !engine) {
      this.snapshot = {
        ...this.snapshot,
        error: "This game is scheduled for an upcoming expansion batch.",
      };
      this.emit();
      return;
    }

    if (this.snapshot.players.length < catalog.minPlayers) {
      this.snapshot = {
        ...this.snapshot,
        error: `${catalog.name} requires at least ${catalog.minPlayers} players (add ${catalog.minPlayers - this.snapshot.players.length} more).`,
      };
      this.emit();
      return;
    }

    const normalizedSettings = normalizeRoomSettings(room.settings, catalog);
    const nextSeries: MatchSeriesState =
      continueSeries && this.snapshot.matchSeries
        ? prepareNextSeriesRound(this.snapshot.matchSeries)
        : createInitialMatchSeries(this.snapshot.players, normalizedSettings, catalog);

    const bundle = engine.init({
      players: this.snapshot.players,
      settings: normalizedSettings,
      mode: "local",
      now: Date.now(),
    });

    this.bundle = bundle;
    this.snapshot = {
      ...this.snapshot,
      room: {
        ...room,
        activeGameId: targetGameId,
        settings: normalizedSettings,
        status: "playing",
      },
      publicState: bundle.publicState,
      myPrivateState: null,
      localPrivateStates: bundle.privateStates,
      phase: bundle.phase,
      version: this.snapshot.version + 1,
      outcome: bundle.outcome ?? null,
      matchSeries: nextSeries,
      error: null,
    };
    this.emit();
    this.broadcastAnimationCue({ type: "card_deal" });
    this.scheduleBotMoveIfNeeded();
  }

  public async startNextSeriesRound(): Promise<void> {
    const room = this.snapshot.room;
    if (!room) return;
    await this.startGame(room.activeGameId, true);
  }

  public async dispatch(action: GameAction, actorIdOverride?: string): Promise<void> {
    const room = this.snapshot.room;
    if (!room || !this.bundle) return;

    const engine = getGameEngine(room.activeGameId);
    if (!engine) return;

    const actorId =
      actorIdOverride ?? this.snapshot.me?.id ?? this.snapshot.players[0]?.id ?? "";
    const prevPhase = this.bundle.phase;
    const nextBundle = engine.reduce(this.bundle, action, actorId, {
      players: this.snapshot.players,
      settings: room.settings,
      mode: "local",
      now: Date.now(),
    });

    this.bundle = nextBundle;

    let nextPlayers = this.snapshot.players;
    let nextStatus = room.status;
    let nextSeries = this.snapshot.matchSeries;

    if (prevPhase !== "gameover" && nextBundle.phase === "gameover" && nextBundle.outcome) {
      nextStatus = "finished";
      nextPlayers = this.snapshot.players.map((p) => {
        const delta = nextBundle.outcome?.scoreDeltas[p.id] ?? 0;
        return delta !== 0 ? { ...p, score: p.score + delta } : p;
      });
      this.persistRoster(nextPlayers);

      if (nextSeries) {
        nextSeries = advanceSeriesOnRoundEnd(nextSeries, nextBundle.outcome);
      }
    }

    this.snapshot = {
      ...this.snapshot,
      room: { ...room, status: nextStatus },
      players: nextPlayers,
      me: nextPlayers[0] ?? null,
      publicState: nextBundle.publicState,
      localPrivateStates: nextBundle.privateStates,
      phase: nextBundle.phase,
      version: this.snapshot.version + 1,
      outcome: nextBundle.outcome ?? null,
      matchSeries: nextSeries,
      error: null,
    };
    this.emit();
    this.scheduleBotMoveIfNeeded();
  }

  public async returnToLobby(): Promise<void> {
    this.clearBotTimer();
    const room = this.snapshot.room;
    if (!room) return;
    this.bundle = null;
    this.snapshot = {
      ...this.snapshot,
      room: { ...room, status: "lobby" },
      publicState: null,
      myPrivateState: null,
      localPrivateStates: {},
      phase: "lobby",
      outcome: null,
      matchSeries: null,
      error: null,
    };
    this.emit();
  }

  public async switchGame(gameId: string): Promise<void> {
    this.clearBotTimer();
    const room = this.snapshot.room;
    if (!room) return;
    const nextCatalog = getCatalogGame(gameId);
    this.bundle = null;
    this.snapshot = {
      ...this.snapshot,
      room: {
        ...room,
        activeGameId: gameId,
        settings: getDefaultSettingsForGame(nextCatalog, room.settings.roundTimerSeconds),
        status: "lobby",
      },
      publicState: null,
      myPrivateState: null,
      localPrivateStates: {},
      phase: "lobby",
      outcome: null,
      matchSeries: null,
      error: null,
    };
    this.emit();
  }

  public async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    const room = this.snapshot.room;
    if (!room) return;
    const catalog = getCatalogGame(room.activeGameId);
    const merged = normalizeRoomSettings({ ...room.settings, ...settings }, catalog);
    this.snapshot = {
      ...this.snapshot,
      room: {
        ...room,
        settings: merged,
      },
    };
    this.emit();
  }

  public addLocalPlayer(
    nickname: string,
    avatar?: string,
    color?: string,
    isBot = false
  ): void {
    if (this.snapshot.players.length >= 16) return;
    const usedColors = new Set(this.snapshot.players.map((p) => p.color));
    const botCount = this.snapshot.players.filter((p) => p.isBot).length;
    const id = createId(isBot ? "bot" : "local");

    const resolvedName =
      nickname.trim().slice(0, 24) ||
      (isBot
        ? BOT_NAMES[botCount % BOT_NAMES.length]
        : `Player ${this.snapshot.players.length + 1}`);
    const resolvedAvatar =
      avatar ||
      (isBot
        ? "bot"
        : PLAYER_AVATARS[this.snapshot.players.length % (PLAYER_AVATARS.length - 1)].id);
    const resolvedColor =
      color ||
      PLAYER_COLORS.find((c) => !usedColors.has(c)) ||
      PLAYER_COLORS[this.snapshot.players.length % PLAYER_COLORS.length];

    const newPlayer: Player = {
      id,
      userId: id,
      nickname: resolvedName,
      avatar: resolvedAvatar,
      color: resolvedColor,
      isHost: this.snapshot.players.length === 0,
      isBot,
      isConnected: true,
      score: 0,
      seatOrder: this.snapshot.players.length,
    };

    const players = [...this.snapshot.players, newPlayer];
    this.persistRoster(players);
    this.snapshot = {
      ...this.snapshot,
      players,
      me: players[0] ?? null,
      presentUserIds: players.map((p) => p.userId),
      error: null,
    };
    this.emit();
  }

  public removeLocalPlayer(playerId: string): void {
    if (this.snapshot.players.length <= 2) return;
    const remaining = this.snapshot.players
      .filter((p) => p.id !== playerId)
      .map((p, idx) => ({ ...p, isHost: idx === 0, seatOrder: idx }));
    this.persistRoster(remaining);
    this.snapshot = {
      ...this.snapshot,
      players: remaining,
      me: remaining[0] ?? null,
      presentUserIds: remaining.map((p) => p.userId),
    };
    this.emit();
  }

  public updateLocalPlayer(
    playerId: string,
    patch: Partial<Pick<Player, "nickname" | "avatar" | "color">>
  ): void {
    const updated = this.snapshot.players.map((p) =>
      p.id === playerId ? { ...p, ...patch } : p
    );
    this.persistRoster(updated);
    this.snapshot = {
      ...this.snapshot,
      players: updated,
      me: updated[0] ?? null,
    };
    this.emit();
  }

  public broadcastStroke(packet: LiveStrokePacket): void {
    for (const handler of this.strokeListeners) {
      handler(packet);
    }
  }

  public onLiveStroke(handler: LiveStrokeListener): () => void {
    this.strokeListeners.add(handler);
    return () => {
      this.strokeListeners.delete(handler);
    };
  }

  public broadcastAnimationCue(cue: Omit<AnimationCue, "id" | "at">): void {
    const fullCue: AnimationCue = {
      ...cue,
      id: createId("cue"),
      at: Date.now(),
    };
    for (const handler of this.cueListeners) {
      handler(fullCue);
    }
  }

  public onAnimationCue(handler: AnimationCueListener): () => void {
    this.cueListeners.add(handler);
    return () => {
      this.cueListeners.delete(handler);
    };
  }

  public broadcastReaction(emoji: string): void {
    const sender = this.snapshot.me ?? this.snapshot.players[0];
    const packet: ReactionPacket = {
      id: createId("react"),
      emoji,
      playerId: sender?.id ?? "local",
      nickname: sender?.nickname ?? "Table",
      color: sender?.color ?? "#F59E0B",
      at: Date.now(),
    };
    for (const handler of this.reactionListeners) {
      handler(packet);
    }
  }

  public onReaction(handler: ReactionListener): () => void {
    this.reactionListeners.add(handler);
    return () => {
      this.reactionListeners.delete(handler);
    };
  }

  public clearError(): void {
    this.snapshot = { ...this.snapshot, error: null };
    this.emit();
  }
}
