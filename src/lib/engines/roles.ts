import { randomInt } from "@/lib/utils";

/**
 * Unbiased Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export interface RoleSlot<TRole extends string> {
  role: TRole;
  count: number;
}

/**
 * Distributes hidden roles fairly across playerIds and returns a map of playerId -> role.
 */
export function distributeRoles<TRole extends string>(
  playerIds: readonly string[],
  slots: readonly RoleSlot<TRole>[],
  fallbackRole: TRole
): Record<string, TRole> {
  const pool: TRole[] = [];
  for (const slot of slots) {
    for (let i = 0; i < slot.count; i++) {
      pool.push(slot.role);
    }
  }
  while (pool.length < playerIds.length) {
    pool.push(fallbackRole);
  }

  const shuffledRoles = shuffleArray(pool.slice(0, playerIds.length));
  const assignments: Record<string, TRole> = {};
  playerIds.forEach((id, idx) => {
    assignments[id] = shuffledRoles[idx];
  });
  return assignments;
}
