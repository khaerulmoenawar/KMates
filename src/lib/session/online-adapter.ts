"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { getCatalogGame } from "@/games/catalog";
import { getGameEngine } from "@/games/engines";
import { ensureAuthSession } from "@/lib/supabase/auth";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { createId } from "@/lib/utils";
import type {
  AnimationCue,
  EngineStateBundle,
  GameAction,
  GameOutcome,
  LiveStrokePacket,
  MatchSeriesState,
  Player,
  ReactionPacket,
  RoomInfo,
  RoomSettings,
} from "@/types/game";
import { getDefaultSettingsForGame, normalizeRoomSettings } from "./match-settings";
import type {
  AnimationCueListener,
  GameSessionAdapter,
  LiveStrokeListener,
  ReactionListener,
  SessionSnapshot,
  SnapshotListener,
} from "./types";

export class OnlineSupabaseAdapter implements GameSessionAdapter {
  private roomCode: string;
  private snapshot: SessionSnapshot;
  private listeners = new Set<SnapshotListener>();
  private strokeListeners = new Set<LiveStrokeListener>();
  private cueListeners = new Set<AnimationCueListener>();
  private reactionListeners = new Set<ReactionListener>();
  private channel: RealtimeChannel | null = null;
  private accessToken: string | null = null;
  private userId: string | null = null;
  private hostHandoffTimer: ReturnType<typeof setTimeout> | null = null;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private noticeClearTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor(roomCode: string) {
    this.roomCode = roomCode.trim().toUpperCase();
    this.snapshot = {
      mode: "online",
      room: null,
      players: [],
      me: null,
      connectionStatus: "connecting",
      presentUserIds: [],
      hostHandoffNotice: null,
      publicState: null,
      myPrivateState: null,
      localPrivateStates: {},
      phase: "lobby",
      version: 0,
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

  private setSnapshot(patch: Partial<SessionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.emit();
  }

  private authHeaders(): HeadersInit {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }
    return headers;
  }

  private async fetchFullState(isInitialLookup = false): Promise<void> {
    if (this.destroyed || !this.userId) return;
    const supabase = getSupabaseBrowserClient();
    const normalizedCode = this.roomCode.trim().toUpperCase();

    const retryDelays = isInitialLookup ? [0, 200, 300] : [0];
    let roomRow: Record<string, unknown> | null = null;
    let roomErr: { message: string } | null = null;

    for (let attempt = 0; attempt < retryDelays.length; attempt++) {
      if (this.destroyed) return;
      if (retryDelays[attempt] > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
      }
      if (this.destroyed) return;

      const res = await supabase
        .from("rooms")
        .select("*")
        .eq("code", normalizedCode)
        .maybeSingle();

      if (!res.error && res.data) {
        roomRow = res.data as Record<string, unknown>;
        roomErr = null;
        break;
      }
      roomErr = res.error;
    }

    if (roomErr || !roomRow) {
      this.setSnapshot({
        connectionStatus: "offline",
        error: `Room "${normalizedCode}" could not be found.`,
      });
      return;
    }

    const activeGameId = String(roomRow.active_game_id ?? "mr-white");
    const catalog = getCatalogGame(activeGameId);
    const room: RoomInfo = {
      id: String(roomRow.id),
      code: String(roomRow.code).trim().toUpperCase(),
      hostUserId: String(roomRow.host_user_id),
      activeGameId,
      status: roomRow.status as RoomInfo["status"],
      settings: normalizeRoomSettings(
        roomRow.settings as Partial<RoomSettings> | null,
        catalog
      ),
    };

    const [{ data: playerRows }, { data: pubRow }, { data: privRow }] = await Promise.all([
      supabase
        .from("players")
        .select("*")
        .eq("room_id", room.id)
        .order("seat_order", { ascending: true }),
      supabase.from("public_game_state").select("*").eq("room_id", room.id).maybeSingle(),
      supabase
        .from("private_player_states")
        .select("*")
        .eq("room_id", room.id)
        .eq("user_id", this.userId)
        .maybeSingle(),
    ]);

    const prevHostUserId = this.snapshot.room?.hostUserId;

    const players: Player[] = (playerRows ?? []).map((p) => ({
      id: p.id,
      userId: p.user_id,
      nickname: p.nickname,
      avatar: p.avatar,
      color: p.color,
      isHost: p.is_host,
      isBot: p.is_bot,
      isConnected:
        p.is_bot ||
        this.snapshot.presentUserIds.length === 0 ||
        this.snapshot.presentUserIds.includes(p.user_id),
      score: p.score,
      seatOrder: p.seat_order,
    }));

    const me = players.find((p) => p.userId === this.userId) ?? null;

    let publicState: Record<string, unknown> | null = null;
    let outcome: GameOutcome | null = null;
    let matchSeries: MatchSeriesState | null = null;
    if (pubRow && pubRow.phase !== "lobby") {
      const raw = { ...(pubRow.state as Record<string, unknown>) };
      outcome = (raw.__outcome as GameOutcome | null | undefined) ?? null;
      matchSeries = (raw.__series as MatchSeriesState | null | undefined) ?? null;
      delete raw.__outcome;
      delete raw.__series;
      publicState = raw;
    }

    let hostHandoffNotice = this.snapshot.hostHandoffNotice;
    if (prevHostUserId && prevHostUserId !== room.hostUserId) {
      const newHost = players.find((p) => p.userId === room.hostUserId);
      if (newHost) {
        hostHandoffNotice = `${newHost.nickname} is now the room host.`;
        if (this.noticeClearTimer) clearTimeout(this.noticeClearTimer);
        this.noticeClearTimer = setTimeout(() => {
          this.setSnapshot({ hostHandoffNotice: null });
        }, 5000);
      }
    }

    const incomingVersion =
      typeof pubRow?.version === "number" ? pubRow.version : this.snapshot.version;
    const isStalePlayingFetch =
      room.status === "playing" &&
      this.snapshot.room?.status === "playing" &&
      this.snapshot.room.activeGameId === room.activeGameId &&
      typeof pubRow?.version === "number" &&
      pubRow.version < this.snapshot.version;

    this.setSnapshot({
      room,
      players,
      me,
      publicState: isStalePlayingFetch ? this.snapshot.publicState : publicState,
      myPrivateState: isStalePlayingFetch
        ? this.snapshot.myPrivateState
        : ((privRow?.secret_state as Record<string, unknown> | undefined) ?? null),
      phase: isStalePlayingFetch ? this.snapshot.phase : (pubRow?.phase ?? "lobby"),
      version: isStalePlayingFetch ? this.snapshot.version : incomingVersion,
      outcome: isStalePlayingFetch ? this.snapshot.outcome : outcome,
      matchSeries: isStalePlayingFetch ? this.snapshot.matchSeries : matchSeries,
      hostHandoffNotice,
    });

    this.scheduleHostBotMoveIfNeeded();
  }

  private scheduleHostBotMoveIfNeeded(): void {
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    const { room, me, publicState, phase, players } = this.snapshot;
    if (!room || room.status !== "playing" || !me?.isHost || !publicState) return;

    const engine = getGameEngine(room.activeGameId);
    if (!engine?.getBotAction) return;

    const syntheticBundle: EngineStateBundle = {
      phase,
      publicState,
      privateStates: {},
      serverSecrets: {},
      outcome: this.snapshot.outcome,
    };

    for (const bot of players.filter((p) => p.isBot)) {
      const action = engine.getBotAction(syntheticBundle, bot.id, {
        players,
        settings: room.settings,
        mode: "online",
        now: Date.now(),
      });
      if (action) {
        this.botTimer = setTimeout(() => {
          void this.dispatch(action, bot.id);
        }, 850);
        return;
      }
    }
  }

  private evaluateHostHandoff(presentUserIds: string[]): void {
    if (this.hostHandoffTimer) {
      clearTimeout(this.hostHandoffTimer);
      this.hostHandoffTimer = null;
    }

    const room = this.snapshot.room;
    if (!room || !this.userId || presentUserIds.length === 0) return;
    if (presentUserIds.includes(room.hostUserId)) return;

    this.hostHandoffTimer = setTimeout(async () => {
      if (this.destroyed || !this.snapshot.room) return;
      const latestPresent = this.snapshot.presentUserIds;
      if (latestPresent.includes(this.snapshot.room.hostUserId)) return;

      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("claim_host_if_vacant", {
        p_room_id: this.snapshot.room.id,
        p_present_user_ids: latestPresent,
      });

      if (!error) {
        this.pingRoomSync();
        await this.fetchFullState();
      }
    }, 1500);
  }

  private pingRoomSync(): void {
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "state_sync",
      payload: { at: Date.now() },
    });
  }

  public async connect(): Promise<void> {
    if (!isSupabaseConfigured()) {
      this.setSnapshot({
        connectionStatus: "offline",
        error:
          "Supabase environment variables are not configured. Use Local Pass & Play mode or add your Supabase credentials to .env.local.",
      });
      return;
    }

    try {
      this.setSnapshot({ connectionStatus: "connecting", error: null });
      const auth = await ensureAuthSession();
      this.userId = auth.userId;
      this.accessToken = auth.accessToken;

      await this.fetchFullState(true);
      const room = this.snapshot.room;
      if (!room || this.destroyed) return;

      const supabase = getSupabaseBrowserClient();
      const channel = supabase.channel(`kmates_room_${room.id}`, {
        config: {
          presence: { key: auth.userId },
          broadcast: { self: false },
        },
      });

      channel
        .on("presence", { event: "sync" }, () => {
          const state = channel.presenceState();
          const present = Object.keys(state);
          const players = this.snapshot.players.map((p) => ({
            ...p,
            isConnected: p.isBot || present.includes(p.userId),
          }));
          this.setSnapshot({ presentUserIds: present, players });
          this.evaluateHostHandoff(present);
        })
        .on("broadcast", { event: "state_sync" }, () => {
          void this.fetchFullState();
        })
        .on("broadcast", { event: "live_stroke" }, ({ payload }) => {
          const packet = payload as LiveStrokePacket;
          if (!packet) return;
          for (const handler of this.strokeListeners) {
            handler(packet);
          }
        })
        .on("broadcast", { event: "anim_cue" }, ({ payload }) => {
          const cue = payload as AnimationCue;
          if (!cue) return;
          for (const handler of this.cueListeners) {
            handler(cue);
          }
        })
        .on("broadcast", { event: "reaction" }, ({ payload }) => {
          const packet = payload as ReactionPacket;
          if (!packet) return;
          for (const handler of this.reactionListeners) {
            handler(packet);
          }
        })
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "rooms", filter: `id=eq.${room.id}` },
          () => {
            void this.fetchFullState();
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "players", filter: `room_id=eq.${room.id}` },
          () => {
            void this.fetchFullState();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "public_game_state",
            filter: `room_id=eq.${room.id}`,
          },
          () => {
            void this.fetchFullState();
          }
        )
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            this.setSnapshot({ connectionStatus: "connected" });
            await channel.track({
              userId: auth.userId,
              onlineAt: new Date().toISOString(),
            });
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            this.setSnapshot({ connectionStatus: "reconnecting" });
          } else if (status === "CLOSED") {
            this.setSnapshot({ connectionStatus: "offline" });
          }
        });

      this.channel = channel;
    } catch (err) {
      this.setSnapshot({
        connectionStatus: "offline",
        error: err instanceof Error ? err.message : "Unable to connect to online room.",
      });
    }
  }

  public disconnect(): void {
    this.destroyed = true;
    if (this.hostHandoffTimer) clearTimeout(this.hostHandoffTimer);
    if (this.botTimer) clearTimeout(this.botTimer);
    if (this.noticeClearTimer) clearTimeout(this.noticeClearTimer);
    if (this.channel) {
      const supabase = getSupabaseBrowserClient();
      void supabase.removeChannel(this.channel);
      this.channel = null;
    }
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

  public async dispatch(action: GameAction, actorIdOverride?: string): Promise<void> {
    this.setSnapshot({
      isBusy: true,
      pendingActionType: action.type,
      error: null,
    });
    try {
      const res = await fetch("/api/online/action", {
        method: "POST",
        headers: this.authHeaders(),
        body: JSON.stringify({
          roomCode: this.roomCode,
          action,
          actorIdOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Action rejected by server.");
      }

      this.setSnapshot({
        publicState: data.publicState,
        myPrivateState: data.myPrivateState ?? this.snapshot.myPrivateState,
        phase: data.phase,
        version: data.version,
        outcome: data.outcome ?? null,
        matchSeries: data.matchSeries ?? this.snapshot.matchSeries,
        isBusy: false,
        pendingActionType: null,
      });

      // Broadcast real-time animation trigger for synchronized motion across all devices
      if (action.type === "ROLL_DICE" || action.type === "ROLL_PYRAMID") {
        this.broadcastAnimationCue({ type: "dice_roll", actorId: this.snapshot.me?.id });
      } else if (action.type === "MOVE_TOKEN" || action.type === "MAKE_MOVE") {
        this.broadcastAnimationCue({ type: "piece_move", actorId: this.snapshot.me?.id });
      } else if (
        action.type === "REVEAL_CARD" ||
        action.type === "PLAY_CARD" ||
        action.type === "FLIP_MAT" ||
        action.type === "FORCE_REVEAL" ||
        action.type === "NEXT_ROUND"
      ) {
        this.broadcastAnimationCue({ type: "card_flip", actorId: this.snapshot.me?.id });
      }

      this.pingRoomSync();
      if (data.phase === "gameover") {
        await this.fetchFullState();
      } else {
        this.scheduleHostBotMoveIfNeeded();
      }
    } catch (err) {
      this.setSnapshot({
        isBusy: false,
        pendingActionType: null,
        error: err instanceof Error ? err.message : "Failed to send action.",
      });
    }
  }

  public async startGame(gameId?: string, continueSeries = false): Promise<void> {
    this.setSnapshot({ isBusy: true, error: null });
    try {
      const res = await fetch("/api/online/start", {
        method: "POST",
        headers: this.authHeaders(),
        body: JSON.stringify({
          roomCode: this.roomCode,
          gameId,
          continueSeries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start game.");
      }

      this.setSnapshot({
        publicState: data.publicState,
        myPrivateState: data.myPrivateState ?? null,
        phase: data.phase,
        version: data.version,
        outcome: data.outcome ?? null,
        matchSeries: data.matchSeries ?? null,
        isBusy: false,
      });

      this.broadcastAnimationCue({ type: "card_deal" });
      this.pingRoomSync();
      await this.fetchFullState();
    } catch (err) {
      this.setSnapshot({
        isBusy: false,
        error: err instanceof Error ? err.message : "Failed to start game.",
      });
    }
  }

  public async startNextSeriesRound(): Promise<void> {
    await this.startGame(this.snapshot.room?.activeGameId, true);
  }

  public async returnToLobby(): Promise<void> {
    await this.callRoomEndpoint({ intent: "return-lobby", code: this.roomCode });
  }

  public async switchGame(gameId: string): Promise<void> {
    const nextCatalog = getCatalogGame(gameId);
    const defaultSettings = getDefaultSettingsForGame(
      nextCatalog,
      this.snapshot.room?.settings.roundTimerSeconds ?? 60
    );
    await this.callRoomEndpoint({
      intent: "update-room",
      code: this.roomCode,
      activeGameId: gameId,
      settings: defaultSettings,
    });
    if (this.snapshot.room?.status !== "lobby") {
      await this.callRoomEndpoint({ intent: "return-lobby", code: this.roomCode });
    }
  }

  public async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    await this.callRoomEndpoint({
      intent: "update-room",
      code: this.roomCode,
      settings,
    });
  }

  public addLocalPlayer(
    _nickname: string,
    _avatar?: string,
    _color?: string,
    isBot = false
  ): void {
    if (!isBot) return;
    void this.callRoomEndpoint({ intent: "add-bot", code: this.roomCode });
  }

  public removeLocalPlayer(playerId: string): void {
    void this.callRoomEndpoint({
      intent: "remove-player",
      code: this.roomCode,
      playerId,
    });
  }

  public updateLocalPlayer(): void {
    // Online players customize their own nickname/avatar on join
  }

  private async callRoomEndpoint(payload: Record<string, unknown>): Promise<void> {
    this.setSnapshot({ isBusy: true, error: null });
    try {
      const res = await fetch("/api/online/room", {
        method: "POST",
        headers: this.authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Room update failed.");
      }
      this.setSnapshot({ isBusy: false });
      this.pingRoomSync();
      await this.fetchFullState();
    } catch (err) {
      this.setSnapshot({
        isBusy: false,
        error: err instanceof Error ? err.message : "Room request failed.",
      });
    }
  }

  public broadcastStroke(packet: LiveStrokePacket): void {
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "live_stroke",
      payload: packet,
    });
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
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "anim_cue",
      payload: fullCue,
    });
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
      playerId: sender?.id ?? "online",
      nickname: sender?.nickname ?? "Player",
      color: sender?.color ?? "#F59E0B",
      at: Date.now(),
    };
    for (const handler of this.reactionListeners) {
      handler(packet);
    }
    if (!this.channel) return;
    void this.channel.send({
      type: "broadcast",
      event: "reaction",
      payload: packet,
    });
  }

  public onReaction(handler: ReactionListener): () => void {
    this.reactionListeners.add(handler);
    return () => {
      this.reactionListeners.delete(handler);
    };
  }

  public clearError(): void {
    this.setSnapshot({ error: null });
  }
}
