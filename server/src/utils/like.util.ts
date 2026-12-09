/**
 * F-14 (Q-8): escape `\`, `%` and `_` so user text is matched literally inside a LIKE/ILIKE
 * pattern with `ESCAPE '\'`. Not implemented yet (F-14 RED).
 */
export function escapeLikePattern(text: string): string {
  return text;
}
