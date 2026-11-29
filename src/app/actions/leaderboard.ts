"use server";

import { computeWinRate } from "@/lib/leaderboard/scoring";
import {
  createSupabaseServerClient,
  isPublicSupabaseConfigured,
} from "@/lib/supabase/server";
import type {
  LeaderboardEntry,
  LeaderboardTab,
  PlayerGameStat,
  PlayerProfileDetails,
} from "@/types/account";

interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  avatar_id: string;
  accent_color: string;
  created_at: string;
}

interface StatRow {
  user_id: string;
  game_id: string;
  trophies: number;
  wins: number;
  matches_played: number;
  current_streak: number;
}

export interface LeaderboardQueryResult {
  ok: boolean;
  error?: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
  totalPlayers: number;
  requiresSignInForRecent?: boolean;
}

function buildOverallEntries(
  profiles: ProfileRow[],
  stats: StatRow[]
): LeaderboardEntry[] {
  const byUser = new Map<
    string,
    {
      trophies: number;
      wins: number;
      matchesPlayed: number;
      bestStreak: number;
      bestGameId: string | null;
      bestGameTrophies: number;
    }
  >();

  for (const s of stats) {
    const cur = byUser.get(s.user_id) ?? {
      trophies: 0,
      wins: 0,
      matchesPlayed: 0,
      bestStreak: 0,
      bestGameId: null,
      bestGameTrophies: -1,
    };
    cur.trophies += s.trophies;
    cur.wins += s.wins;
    cur.matchesPlayed += s.matches_played;
    if (s.current_streak > cur.bestStreak) {
      cur.bestStreak = s.current_streak;
    }
    if (s.trophies > cur.bestGameTrophies) {
      cur.bestGameTrophies = s.trophies;
      cur.bestGameId = s.game_id;
    }
    byUser.set(s.user_id, cur);
  }

  const rows: Omit<LeaderboardEntry, "rank">[] = [];
  for (const p of profiles) {
    const agg = byUser.get(p.id);
    if (!agg || agg.matchesPlayed === 0) continue;
    rows.push({
      userId: p.id,
      username: p.username,
      displayName: p.display_name,
      avatarId: p.avatar_id,
      accentColor: p.accent_color,
      trophies: agg.trophies,
      wins: agg.wins,
      matchesPlayed: agg.matchesPlayed,
      winRate: computeWinRate(agg.wins, agg.matchesPlayed),
      currentStreak: agg.bestStreak,
      bestGameId: agg.bestGameId,
      bestGameTrophies: Math.max(0, agg.bestGameTrophies),
    });
  }

  rows.sort((a, b) => {
    if (b.trophies !== a.trophies) return b.trophies - a.trophies;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.winRate - a.winRate;
  });

  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

export async function getLeaderboardAction(input: {
  tab: LeaderboardTab;
  gameId?: string;
}): Promise<LeaderboardQueryResult> {
  if (!isPublicSupabaseConfigured()) {
    return {
      ok: true,
      entries: [],
      myEntry: null,
      totalPlayers: 0,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const viewerId = user && !user.is_anonymous ? user.id : null;

    if (input.tab === "recent") {
      if (!viewerId) {
        return {
          ok: true,
          entries: [],
          myEntry: null,
          totalPlayers: 0,
          requiresSignInForRecent: true,
        };
      }

      const { data: matchRows, error: matchErr } = await supabase
        .from("online_match_records")
        .select("participant_user_ids")
        .contains("participant_user_ids", [viewerId])
        .order("played_at", { ascending: false })
        .limit(30);

      if (matchErr) {
        return {
          ok: false,
          error: matchErr.message,
          entries: [],
          myEntry: null,
          totalPlayers: 0,
        };
      }

      const opponentSet = new Set<string>();
      for (const row of matchRows ?? []) {
        for (const uid of (row.participant_user_ids as string[]) ?? []) {
          if (uid !== viewerId) opponentSet.add(uid);
        }
      }

      if (opponentSet.size === 0) {
        return { ok: true, entries: [], myEntry: null, totalPlayers: 0 };
      }

      const targetIds = Array.from(opponentSet).concat(viewerId);
      const [{ data: profiles }, { data: stats }] = await Promise.all([
        supabase.from("profiles").select("*").in("id", targetIds),
        supabase.from("player_stats").select("*").in("user_id", targetIds),
      ]);

      const allRanked = buildOverallEntries(
        (profiles as ProfileRow[] | null) ?? [],
        (stats as StatRow[] | null) ?? []
      );
      const myEntry = allRanked.find((e) => e.userId === viewerId) ?? null;
      const opponents = allRanked
        .filter((e) => e.userId !== viewerId)
        .map((e, idx) => ({ ...e, rank: idx + 1 }));

      return {
        ok: true,
        entries: opponents,
        myEntry,
        totalPlayers: opponents.length,
      };
    }

    if (input.tab === "game" && input.gameId) {
      const [{ data: stats, error: statErr }, { data: profiles }] = await Promise.all([
        supabase
          .from("player_stats")
          .select("*")
          .eq("game_id", input.gameId)
          .order("trophies", { ascending: false })
          .order("wins", { ascending: false })
          .limit(100),
        supabase.from("profiles").select("*"),
      ]);

      if (statErr) {
        return {
          ok: false,
          error: statErr.message,
          entries: [],
          myEntry: null,
          totalPlayers: 0,
        };
      }

      const profileMap = new Map(
        ((profiles as ProfileRow[] | null) ?? []).map((p) => [p.id, p])
      );

      const ranked: LeaderboardEntry[] = [];
      for (const s of (stats as StatRow[] | null) ?? []) {
        const p = profileMap.get(s.user_id);
        if (!p || s.matches_played <= 0) continue;
        ranked.push({
          rank: ranked.length + 1,
          userId: p.id,
          username: p.username,
          displayName: p.display_name,
          avatarId: p.avatar_id,
          accentColor: p.accent_color,
          trophies: s.trophies,
          wins: s.wins,
          matchesPlayed: s.matches_played,
          winRate: computeWinRate(s.wins, s.matches_played),
          currentStreak: s.current_streak,
          bestGameId: s.game_id,
          bestGameTrophies: s.trophies,
        });
      }

      const myEntry = viewerId ? ranked.find((e) => e.userId === viewerId) ?? null : null;

      return {
        ok: true,
        entries: ranked.slice(0, 50),
        myEntry,
        totalPlayers: ranked.length,
      };
    }

    // Overall Top Players
    const [{ data: profiles, error: profErr }, { data: stats, error: statErr }] =
      await Promise.all([
        supabase.from("profiles").select("*"),
        supabase.from("player_stats").select("*"),
      ]);

    if (profErr || statErr) {
      return {
        ok: false,
        error: profErr?.message ?? statErr?.message ?? "Failed to load leaderboard.",
        entries: [],
        myEntry: null,
        totalPlayers: 0,
      };
    }

    const ranked = buildOverallEntries(
      (profiles as ProfileRow[] | null) ?? [],
      (stats as StatRow[] | null) ?? []
    );
    const myEntry = viewerId ? ranked.find((e) => e.userId === viewerId) ?? null : null;

    return {
      ok: true,
      entries: ranked.slice(0, 50),
      myEntry,
      totalPlayers: ranked.length,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unable to load leaderboard.",
      entries: [],
      myEntry: null,
      totalPlayers: 0,
    };
  }
}

export async function getPlayerProfileAction(
  userId: string
): Promise<{ ok: boolean; data?: PlayerProfileDetails; error?: string }> {
  if (!isPublicSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: profileRow, error: profErr }, { data: allProfiles }, { data: allStats }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("profiles").select("*"),
      supabase.from("player_stats").select("*"),
    ]);

  if (profErr || !profileRow) {
    return { ok: false, error: "Player profile not found." };
  }

  const overall = buildOverallEntries(
    (allProfiles as ProfileRow[] | null) ?? [],
    (allStats as StatRow[] | null) ?? []
  );
  const myOverall = overall.find((e) => e.userId === userId) ?? null;

  const userStats: PlayerGameStat[] = ((allStats as StatRow[] | null) ?? [])
    .filter((s) => s.user_id === userId && s.matches_played > 0)
    .sort((a, b) => b.trophies - a.trophies || b.wins - a.wins)
    .map((s) => ({
      gameId: s.game_id,
      trophies: s.trophies,
      wins: s.wins,
      matchesPlayed: s.matches_played,
      winRate: computeWinRate(s.wins, s.matches_played),
      currentStreak: s.current_streak,
    }));

  const p = profileRow as ProfileRow;

  return {
    ok: true,
    data: {
      profile: {
        id: p.id,
        username: p.username,
        displayName: p.display_name,
        avatarId: p.avatar_id,
        accentColor: p.accent_color,
        createdAt: p.created_at,
      },
      overallRank: myOverall?.rank ?? null,
      totalTrophies: myOverall?.trophies ?? 0,
      totalWins: myOverall?.wins ?? 0,
      matchesPlayed: myOverall?.matchesPlayed ?? 0,
      winRate: myOverall?.winRate ?? 0,
      bestStreak: myOverall?.currentStreak ?? 0,
      bestGameId: myOverall?.bestGameId ?? null,
      gameStats: userStats,
    },
  };
}
