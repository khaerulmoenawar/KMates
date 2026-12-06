/**
 * Bilingual-safe normalization & Levenshtein fuzzy matcher for Type-to-Guess mode.
 * Strips diacritics, punctuation, leading articles ("the ", "fc ", "ac ", "as ", "cf "),
 * and tolerates minor typos so fast mobile typing always feels fair.
 */

const PREFIX_NOISE = /^(the|fc|cf|sc|ac|as|ss|rc|cd|fk|sk|afc|ssc|psv|al)\s+/i;
const SUFFIX_NOISE = /\s+(fc|cf|sc|united|city|club)$/i;

export function normalizeQuizText(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`.&\-_,/()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export function matchQuizTypedAnswer(
  typed: string,
  acceptedList: readonly string[]
): { matched: boolean; exact: boolean } {
  const normTyped = normalizeQuizText(typed);
  if (!normTyped) return { matched: false, exact: false };

  const compactTyped = normTyped.replace(/\s+/g, "");
  const strippedTyped = normTyped.replace(PREFIX_NOISE, "").trim();

  for (const candidate of acceptedList) {
    const normCand = normalizeQuizText(candidate);
    if (!normCand) continue;
    const compactCand = normCand.replace(/\s+/g, "");
    const strippedCand = normCand.replace(PREFIX_NOISE, "").trim();

    if (
      normTyped === normCand ||
      compactTyped === compactCand ||
      (strippedTyped.length >= 3 && strippedTyped === strippedCand)
    ) {
      return { matched: true, exact: true };
    }
  }

  // Fuzzy pass (tolerates 1 typo for length 4-7, 2 typos for length >= 8)
  for (const candidate of acceptedList) {
    const normCand = normalizeQuizText(candidate);
    if (normCand.length < 4) continue;
    const candidatesToCheck = [
      normCand,
      normCand.replace(PREFIX_NOISE, "").trim(),
      normCand.replace(SUFFIX_NOISE, "").trim(),
    ].filter((c) => c.length >= 4);

    for (const target of candidatesToCheck) {
      const maxDist = target.length >= 9 ? 2 : 1;
      if (Math.abs(normTyped.length - target.length) > maxDist) continue;
      if (levenshteinDistance(normTyped, target) <= maxDist) {
        return { matched: true, exact: false };
      }
      if (
        strippedTyped.length >= 4 &&
        Math.abs(strippedTyped.length - target.length) <= maxDist &&
        levenshteinDistance(strippedTyped, target) <= maxDist
      ) {
        return { matched: true, exact: false };
      }
    }
  }

  return { matched: false, exact: false };
}
