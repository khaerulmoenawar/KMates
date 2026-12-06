import type { WinConditionMode } from "@/types/game";

export type QuizAnswerMode = "choice" | "tile_reveal" | "type";

export interface QuizDeckOption {
  id: string;
  labelEn: string;
  labelId: string;
}

export interface QuizCustomOption {
  en: string;
  id: string;
  isCorrect?: boolean;
}

/**
 * Single question / visual card entry inside a quiz catalog.
 * `token` MUST be opaque (e.g., "f01", "c14") with NO answer text inside it
 * so inspecting public_game_state or Realtime payloads cannot reveal the answer online.
 */
export interface QuizItem {
  token: string;
  answerEn: string;
  answerId: string;
  aliases?: string[];
  deckTags: string[];
  difficulty: 1 | 2 | 3;
  hintEn: string;
  hintId: string;
  subtitleEn: string;
  subtitleId: string;
  factEn: string;
  factId: string;
  excludeTokens?: string[];
  /** Optional explicit prompt override (used by text trivia & dual-mode landmark questions) */
  promptEn?: string;
  promptId?: string;
  /** Optional explicit category badge (shown above question card without leaking answer) */
  badgeEn?: string;
  badgeId?: string;
  /** Optional topic key for text-trivia artwork badges */
  topicKey?: string;
  /** Optional curated 4-option list (first marked isCorrect or matched to answerEn) */
  customOptions?: QuizCustomOption[];
}

export interface QuizPublicOption {
  id: string;
  labelEn: string;
  labelId: string;
}

export interface QuizPublicQuestion {
  roundKey: string;
  token: string;
  difficulty: 1 | 2 | 3;
  promptEn: string;
  promptId: string;
  badgeEn: string | null;
  badgeId: string | null;
  topicKey: string | null;
  options: QuizPublicOption[];
  /** Shuffled order [0..3] in which the 2x2 shutter tiles peel back in `tile_reveal` mode */
  tileRevealOrder: number[];
}

export interface QuizRevealedSubmission {
  playerId: string;
  optionId: string | null;
  typedText: string | null;
  isCorrect: boolean;
  isExactMatch: boolean;
  pointsEarned: number;
  basePts: number;
  speedPts: number;
  streakPts: number;
  eaglePts: number;
  usedHint: boolean;
  usedFifty: boolean;
  responseMs: number | null;
  newStreak: number;
  timedOut: boolean;
}

export interface QuizRevealSummary {
  correctOptionId: string | null;
  answerEn: string;
  answerId: string;
  subtitleEn: string;
  subtitleId: string;
  factEn: string;
  factId: string;
  fastestPlayerId: string | null;
  submissions: QuizRevealedSubmission[];
}

export interface QuizLifelineCount {
  fifty: number;
  hint: number;
}

export interface QuizPublicState {
  gameId: string;
  round: number;
  maxRounds: number;
  targetScore: number;
  winCondition: WinConditionMode;
  step: "question" | "reveal";
  deckId: string;
  answerMode: QuizAnswerMode;
  timerSeconds: number;
  supportsTileReveal: boolean;
  supportsTypeMode: boolean;
  playerOrder: string[];
  scores: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  correctCounts: Record<string, number>;
  totalResponseMs: Record<string, number>;
  submittedPlayerIds: string[];
  lifelinesLeft: Record<string, QuizLifelineCount>;
  question: QuizPublicQuestion;
  roundStartedAt: number;
  turnEndsAt: number | null;
  /** True on Round 1 before any human player locks in, enabling instant host mode/deck picks */
  canConfigure: boolean;
  /** Strictly null while `step === "question"` to guarantee online anti-cheat isolation */
  reveal: QuizRevealSummary | null;
}

export interface QuizPrivateState {
  roundKey: string;
  submitted: boolean;
  selectedOptionId: string | null;
  typedText: string | null;
  hintTextEn: string | null;
  hintTextId: string | null;
  eliminatedOptionIds: string[];
}

export interface QuizStoredSubmission {
  optionId: string | null;
  typedText: string | null;
  submittedAt: number;
  usedHint: boolean;
  usedFifty: boolean;
  /** Number of shutter tiles still closed (0-4) when submitted in tile_reveal mode */
  closedTiles: number;
}

export interface QuizServerSecrets {
  deckTokens: string[];
  cursor: number;
  activeToken: string;
  correctOptionId: string | null;
  submissions: Record<string, QuizStoredSubmission>;
  botSkills: Record<string, number>;
}

export interface QuizEngineConfig {
  id: string;
  items: readonly QuizItem[];
  decks: readonly QuizDeckOption[];
  defaultDeckId?: string;
  defaultAnswerMode?: QuizAnswerMode;
  defaultPromptEn: string;
  defaultPromptId: string;
  defaultBlitzSeconds?: number;
  supportsTileReveal?: boolean;
  supportsTypeMode?: boolean;
  /** Optional per-deck prompt override (e.g., Landmark "Guess the Country" mode) */
  deckPromptOverride?: Record<string, { en: string; id: string }>;
}
