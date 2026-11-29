export interface VoteTallyResult {
  counts: Record<string, number>;
  leaders: string[];
  topVotes: number;
  isTie: boolean;
  totalVotes: number;
}

/**
 * Aggregates voterId -> targetId ballots and identifies leaders and ties.
 */
export function tallyVotes(
  ballots: Record<string, string>,
  eligibleTargets?: readonly string[]
): VoteTallyResult {
  const counts: Record<string, number> = {};
  if (eligibleTargets) {
    for (const id of eligibleTargets) {
      counts[id] = 0;
    }
  }

  let totalVotes = 0;
  for (const targetId of Object.values(ballots)) {
    if (!targetId) continue;
    counts[targetId] = (counts[targetId] ?? 0) + 1;
    totalVotes += 1;
  }

  let topVotes = 0;
  for (const c of Object.values(counts)) {
    if (c > topVotes) topVotes = c;
  }

  const leaders =
    topVotes > 0
      ? Object.entries(counts)
          .filter(([, c]) => c === topVotes)
          .map(([id]) => id)
      : [];

  return {
    counts,
    leaders,
    topVotes,
    isTie: leaders.length > 1,
    totalVotes,
  };
}

export function allEligibleVoted(
  ballots: Record<string, string>,
  eligibleVoterIds: readonly string[]
): boolean {
  return eligibleVoterIds.every((id) => Boolean(ballots[id]));
}
