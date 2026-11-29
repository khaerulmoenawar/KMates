import type {
  AnimationCue,
  GameAction,
  GameOutcome,
  LiveStrokePacket,
  MatchSeriesState,
  Player,
  RoomInfo,
  RoomSettings,
  SessionMode,
} from "@/types/game";

export interface SessionSnapshot {
  mode: SessionMode;
  room: RoomInfo | null;
  players: Player[];
  me: Player | null;
  connectionStatus: "connected" | "connecting" | "reconnecting" | "offline" | "local";
  presentUserIds: string[];
  hostHandoffNotice: string | null;
  publicState: Record<string, unknown> | null;
  myPrivateState: Record<string, unknown> | null;
  localPrivateStates: Record<string, Record<string, unknown>>;
  phase: string;
  version: number;
  outcome: GameOutcome | null;
  matchSeries: MatchSeriesState | null;
  error: string | null;
  isBusy: boolean;
}

export type SnapshotListener = (snapshot: SessionSnapshot) => void;
export type LiveStrokeListener = (packet: LiveStrokePacket) => void;
export type AnimationCueListener = (cue: AnimationCue) => void;

export interface GameSessionAdapter {
  connect: () => Promise<void>;
  disconnect: () => void;
  getSnapshot: () => SessionSnapshot;
  subscribe: (listener: SnapshotListener) => () => void;
  dispatch: (action: GameAction, actorIdOverride?: string) => Promise<void>;
  startGame: (gameId?: string, continueSeries?: boolean) => Promise<void>;
  startNextSeriesRound: () => Promise<void>;
  returnToLobby: () => Promise<void>;
  switchGame: (gameId: string) => Promise<void>;
  updateSettings: (settings: Partial<RoomSettings>) => Promise<void>;
  addLocalPlayer: (nickname: string, avatar?: string, color?: string, isBot?: boolean) => void;
  removeLocalPlayer: (playerId: string) => void;
  updateLocalPlayer: (
    playerId: string,
    patch: Partial<Pick<Player, "nickname" | "avatar" | "color">>
  ) => void;
  broadcastStroke: (packet: LiveStrokePacket) => void;
  onLiveStroke: (handler: LiveStrokeListener) => () => void;
  broadcastAnimationCue: (cue: Omit<AnimationCue, "id" | "at">) => void;
  onAnimationCue: (handler: AnimationCueListener) => () => void;
  clearError: () => void;
}
