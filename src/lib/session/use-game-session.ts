"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GameSessionView, SessionMode } from "@/types/game";
import { LocalDeviceAdapter } from "./local-adapter";
import { OnlineSupabaseAdapter } from "./online-adapter";
import type { GameSessionAdapter, SessionSnapshot } from "./types";

interface UseGameSessionOptions {
  mode: SessionMode;
  roomCode?: string;
  initialGameId?: string;
}

/**
 * Unified Dual-Mode Game Session Hook.
 * Every game component consumes this single hook without branching on database code—
 * swapping seamlessly between OnlineSupabaseAdapter and LocalDeviceAdapter.
 */
export function useGameSession({
  mode,
  roomCode,
  initialGameId = "mr-white",
}: UseGameSessionOptions): GameSessionView {
  const adapter = useMemo<GameSessionAdapter>(() => {
    return mode === "online" && roomCode
      ? new OnlineSupabaseAdapter(roomCode)
      : new LocalDeviceAdapter(initialGameId);
  }, [mode, roomCode, initialGameId]);

  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() =>
    adapter.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = adapter.subscribe((nextSnap) => {
      setSnapshot(nextSnap);
    });
    void adapter.connect();
    return () => {
      unsubscribe();
      adapter.disconnect();
    };
  }, [adapter]);

  const getLocalPrivateState = useCallback(
    (playerId: string) => {
      return snapshot.localPrivateStates[playerId] ?? null;
    },
    [snapshot.localPrivateStates]
  );

  return useMemo<GameSessionView>(
    () => ({
      mode: snapshot.mode,
      room: snapshot.room,
      players: snapshot.players,
      me: snapshot.me,
      isHost: snapshot.mode === "local" ? true : Boolean(snapshot.me?.isHost),
      connectionStatus: snapshot.connectionStatus,
      presentUserIds: snapshot.presentUserIds,
      hostHandoffNotice: snapshot.hostHandoffNotice,
      publicState: snapshot.publicState,
      myPrivateState: snapshot.myPrivateState,
      getLocalPrivateState,
      phase: snapshot.phase,
      version: snapshot.version,
      outcome: snapshot.outcome,
      matchSeries: snapshot.matchSeries,
      error: snapshot.error,
      isBusy: snapshot.isBusy,
      pendingActionType: snapshot.pendingActionType,
      dispatch: (action, actorIdOverride) =>
        adapter.dispatch(action, actorIdOverride),
      startGame: (gameId, continueSeries) =>
        adapter.startGame(gameId, continueSeries),
      startNextSeriesRound: () => adapter.startNextSeriesRound(),
      returnToLobby: () => adapter.returnToLobby(),
      switchGame: (gameId) => adapter.switchGame(gameId),
      updateSettings: (settings) => adapter.updateSettings(settings),
      addLocalPlayer: (nickname, avatar, color, isBot) =>
        adapter.addLocalPlayer(nickname, avatar, color, isBot),
      removeLocalPlayer: (playerId) => adapter.removeLocalPlayer(playerId),
      updateLocalPlayer: (playerId, patch) =>
        adapter.updateLocalPlayer(playerId, patch),
      broadcastStroke: (packet) => adapter.broadcastStroke(packet),
      onLiveStroke: (handler) => adapter.onLiveStroke(handler),
      broadcastAnimationCue: (cue) => adapter.broadcastAnimationCue(cue),
      onAnimationCue: (handler) => adapter.onAnimationCue(handler),
      broadcastReaction: (emoji) => adapter.broadcastReaction(emoji),
      onReaction: (handler) => adapter.onReaction(handler),
      clearError: () => adapter.clearError(),
    }),
    [adapter, getLocalPrivateState, snapshot]
  );
}
