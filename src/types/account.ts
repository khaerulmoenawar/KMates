export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarId: string;
  accentColor: string;
  createdAt: string;
}

export interface PlayerGameStat {
  gameId: string;
  trophies: number;
  wins: number;
  matchesPlayed: number;
  winRate: number;
  currentStreak: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarId: string;
  accentColor: string;
  trophies: number;
  wins: number;
  matchesPlayed: number;
  winRate: number;
  currentStreak: number;
  bestGameId: string | null;
  bestGameTrophies: number;
}

export interface PlayerProfileDetails {
  profile: UserProfile;
  overallRank: number | null;
  totalTrophies: number;
  totalWins: number;
  matchesPlayed: number;
  winRate: number;
  bestStreak: number;
  bestGameId: string | null;
  gameStats: PlayerGameStat[];
}

export interface AccountSummary {
  status: "registered" | "guest" | "anonymous";
  userId: string | null;
  profile: UserProfile | null;
  totalTrophies: number;
  totalWins: number;
  matchesPlayed: number;
  winRate: number;
  bestGameId: string | null;
}

export type LeaderboardTab = "overall" | "game" | "recent";
