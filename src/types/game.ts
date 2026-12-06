import type { ComponentType } from "react";

export type SessionMode = "online" | "local";

export type RoomStatus = "lobby" | "playing" | "finished";

export type GameCategory =
  | "social-deduction"
  | "word-clue"
  | "drawing"
  | "bluffing"
  | "board-card"
  | "trivia-quiz";

export type PlayModeTag = "Online" | "Pass & Play" | "Bots";

export type WinConditionMode = "fixed_rounds" | "target_score" | "best_of";

export type MatchFormatKind = "rounds_or_score" | "best_of";

export interface MatchSettingsSchema {
  kind: MatchFormatKind;
  defaultWinCondition: WinConditionMode;
  roundPresets?: number[];
  defaultRounds?: number;
  scorePresets?: number[];
  defaultTargetScore?: number;
  bestOfPresets?: number[];
  defaultBestOf?: number;
}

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
  winCondition: WinConditionMode;
  roundCount: number; // Used when winCondition === 'fixed_rounds'
  targetScore: number; // Used when winCondition === 'target_score'
  bestOf: number; // 1 or 3 when winCondition === 'best_of'
}

export interface MatchSeriesRoundRecord {
  round: number;
  headline: string;
  winnerIds: string[];
  scoreDeltas: ScoreDelta;
}

export interface MatchSeriesState {
  currentRound: number;
  winCondition: WinConditionMode;
  roundCount: number;
  targetScore: number;
  bestOf: number;
  seriesScores: Record<string, number>;
  previousScores: Record<string, number>;
  roundHistory: MatchSeriesRoundRecord[];
  /** True when the entire multi-round / best-of / target-score match has concluded */
  isSeriesComplete: boolean;
  /** True when the active game handles round progression internally (e.g. Wavelength, Herd Mentality, Blackjack) */
  managedInternally: boolean;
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
    | "circle-dot"
    | "flag"
    | "globe"
    | "badge"
    | "landmark"
    | "brain"
    | "arrow-up-down";
  supportsHiddenRoles: boolean;
  supportsBots: boolean;
  /** If true, the game engine internally runs multi-round scoring using settings.roundCount/targetScore */
  internalMultiRound?: boolean;
  matchSettings: MatchSettingsSchema;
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
  /** Server-verified online trophy deltas keyed by userId (present only on completed ranked online matches) */
  trophyDeltas?: Record<string, number>;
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
  getBotAction?: (
    current: EngineStateBundle<TPublic, TPrivate, TSecrets>,
    botId: string,
    ctx: GameEngineContext
  ) => GameAction | null;
}

export interface LiveStrokePoint {
  x: number;
  y: number;
}

export interface LiveStrokePacket {
  strokeId: string;
  playerId: string;
  color: string;
  width: number;
  points: LiveStrokePoint[];
  isComplete: boolean;
}

export type AnimationCueType =
  | "dice_roll"
  | "piece_move"
  | "piece_capture"
  | "card_deal"
  | "card_flip"
  | "wrong_shake"
  | "elimination";

export interface AnimationCue {
  id: string;
  type: AnimationCueType;
  actorId?: string;
  meta?: Record<string, string | number | boolean>;
  at: number;
}

export interface ReactionPacket {
  id: string;
  emoji: string;
  playerId: string;
  nickname: string;
  color: string;
  at: number;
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
  myPrivateState: TPrivate | null;
  getLocalPrivateState: (playerId: string) => TPrivate | null;
  phase: string;
  version: number;
  outcome: GameOutcome | null;
  matchSeries: MatchSeriesState | null;
  error: string | null;
  isBusy: boolean;
  /** Non-null during in-flight online actions so UI can display instant optimistic feedback */
  pendingActionType: string | null;
  // Session mutations
  dispatch: (action: GameAction, actorIdOverride?: string) => Promise<void>;
  startGame: (gameId?: string, continueSeries?: boolean) => Promise<void>;
  startNextSeriesRound: () => Promise<void>;
  returnToLobby: () => Promise<void>;
  switchGame: (gameId: string) => Promise<void>;
  updateSettings: (settings: Partial<RoomSettings>) => Promise<void>;
  // Local roster helpers
  addLocalPlayer: (nickname: string, avatar?: string, color?: string, isBot?: boolean) => void;
  removeLocalPlayer: (playerId: string) => void;
  updateLocalPlayer: (
    playerId: string,
    patch: Partial<Pick<Player, "nickname" | "avatar" | "color">>
  ) => void;
  // Realtime live stroke streaming, reactions & synchronized animation cues
  broadcastStroke: (packet: LiveStrokePacket) => void;
  onLiveStroke: (handler: (packet: LiveStrokePacket) => void) => () => void;
  broadcastAnimationCue: (cue: Omit<AnimationCue, "id" | "at">) => void;
  onAnimationCue: (handler: (cue: AnimationCue) => void) => () => void;
  broadcastReaction: (emoji: string) => void;
  onReaction: (handler: (packet: ReactionPacket) => void) => () => void;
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
