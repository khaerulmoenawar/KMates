import type { ComponentType } from "react";

export type SessionMode = "online" | "local";

export type RoomStatus = "lobby" | "playing" | "finished";

export type GameCategory =
  | "social-deduction"
  | "word-clue"
  | "drawing"
  | "bluffing"
  | "board-card";

export type PlayModeTag = "Online" | "Pass & Play" | "Bots";

export interface Player {
  id: string;
  userId: string;
  nickname: string;
  avatar: string;
  color: string;
  isHost: boolean;
  isBot: boolean;
  isConnected: boolean;
  score: number;
  seatOrder: number;
}

export interface RoomSettings {
  roundTimerSeconds: number; // 0 = untimed
}

export interface RoomInfo {
  id: string;
  code: string;
  hostUserId: string;
  activeGameId: string;
  status: RoomStatus;
  settings: RoomSettings;
}

export interface GameRuleSection {
  title: string;
  points: string[];
}

export interface GameCatalogEntry {
  id: string;
  name: string;
  tagline: string;
  category: GameCategory;
  tags: PlayModeTag[];
  minPlayers: number;
  maxPlayers: number;
  durationLabel: string;
  accentHex: string;
  iconName:
    | "mask"
    | "grid"
    | "palette"
    | "ladder"
    | "dice"
    | "moon"
    | "shield"
    | "clock"
    | "search"
    | "eye"
    | "sparkles"
    | "waves"
    | "message"
    | "pencil"
    | "theater"
    | "users"
    | "bug"
    | "crown"
    | "skull"
    | "heart"
    | "trophy"
    | "cards"
    | "circle-dot";
  supportsHiddenRoles: boolean;
  supportsBots: boolean;
  status: "playable" | "coming_soon";
  rules: GameRuleSection[];
}

export interface GameAction {
  type: string;
  payload?: Record<string, unknown>;
}

export interface ScoreDelta {
  [playerId: string]: number;
}

export interface GameOutcome {
  headline: string;
  subheadline: string;
  winnerIds: string[];
  scoreDeltas: ScoreDelta;
  highlights?: Array<{ label: string; value: string }>;
}

export interface EngineStateBundle<
  TPublic = Record<string, unknown>,
  TPrivate = Record<string, unknown>,
  TSecrets = Record<string, unknown>,
> {
  phase: string;
  publicState: TPublic;
  privateStates: Record<string, TPrivate>;
  serverSecrets: TSecrets;
  outcome?: GameOutcome | null;
}

export interface GameEngineContext {
  players: Player[];
  settings: RoomSettings;
  mode: SessionMode;
  now: number;
}

export interface GameEngine<
  TPublic = Record<string, unknown>,
  TPrivate = Record<string, unknown>,
  TSecrets = Record<string, unknown>,
> {
  id: string;
  init: (ctx: GameEngineContext) => EngineStateBundle<TPublic, TPrivate, TSecrets>;
  reduce: (
    current: EngineStateBundle<TPublic, TPrivate, TSecrets>,
    action: GameAction,
    actorId: string,
    ctx: GameEngineContext
  ) => EngineStateBundle<TPublic, TPrivate, TSecrets>;
  /**
   * Optional bot decision generator for games that support AI bots.
   * Returns an action to execute for the given bot player, or null if no move is available.
   */
  getBotAction?: (
    current: EngineStateBundle<TPublic, TPrivate, TSecrets>,
    botId: string,
    ctx: GameEngineContext
  ) => GameAction | null;
}

export interface LiveStrokePoint {
  x: number; // Normalized 0..1
  y: number; // Normalized 0..1
}

export interface LiveStrokePacket {
  strokeId: string;
  playerId: string;
  color: string;
  width: number;
  points: LiveStrokePoint[];
  isComplete: boolean;
}

export interface GameSessionView<
  TPublic = Record<string, unknown>,
  TPrivate = Record<string, unknown>,
> {
  mode: SessionMode;
  room: RoomInfo | null;
  players: Player[];
  me: Player | null;
  isHost: boolean;
  connectionStatus: "connected" | "connecting" | "reconnecting" | "offline" | "local";
  presentUserIds: string[];
  hostHandoffNotice: string | null;
  publicState: TPublic | null;
  /**
   * In Online Mode, this is ONLY the signed-in user's own RLS-isolated secret state.
   * In Local Mode, games access a specific player's secret ONLY via `getLocalPrivateState(playerId)`
   * inside the Hold-to-Reveal PrivacyShield.
   */
  myPrivateState: TPrivate | null;
  getLocalPrivateState: (playerId: string) => TPrivate | null;
  phase: string;
  version: number;
  outcome: GameOutcome | null;
  error: string | null;
  isBusy: boolean;
  // Session mutations
  dispatch: (action: GameAction, actorIdOverride?: string) => Promise<void>;
  startGame: (gameId?: string) => Promise<void>;
  returnToLobby: () => Promise<void>;
  switchGame: (gameId: string) => Promise<void>;
  updateSettings: (settings: Partial<RoomSettings>) => Promise<void>;
  // Local roster helpers
  addLocalPlayer: (nickname: string, avatar?: string, color?: string, isBot?: boolean) => void;
  removeLocalPlayer: (playerId: string) => void;
  updateLocalPlayer: (playerId: string, patch: Partial<Pick<Player, "nickname" | "avatar" | "color">>) => void;
  // Realtime live stroke streaming (e.g. Fake Artist)
  broadcastStroke: (packet: LiveStrokePacket) => void;
  onLiveStroke: (handler: (packet: LiveStrokePacket) => void) => () => void;
  clearError: () => void;
}

export interface GameComponentProps {
  session: GameSessionView;
  onOpenRules: () => void;
}

export interface GamePlugin {
  meta: GameCatalogEntry;
  Component: ComponentType<GameComponentProps>;
}
