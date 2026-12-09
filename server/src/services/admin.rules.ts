/**
 * F-17 (f-17 §1): the unique index on `users.email` is the race-safe guard behind the
 * existence check. Not implemented yet (F-17 RED): every error is returned unchanged.
 */
export function mapDuplicateEmail(error: unknown): unknown {
  return error;
}
