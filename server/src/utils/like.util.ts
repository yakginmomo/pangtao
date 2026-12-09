/**
 * F-14 (Q-8): escape `\`, `%` and `_` so user text is matched literally inside a LIKE/ILIKE
 * pattern with `ESCAPE '\'`. The backslash goes first, so the escapes added for `%` and `_`
 * are not escaped again.
 */
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
