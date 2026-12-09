/**
 * F-18 §2.3: the performance ledger lives in its own database, never the development or test one.
 *
 * - PERF_DATABASE_URL, if set, is used as-is (an override for an unusual setup; not in .env.example,
 *   which lists only the two variables of f-18 §2.3).
 * - Otherwise DATABASE_URL with "_perf" appended to the database name (pangtao_db -> pangtao_db_perf).
 *
 * Safety: refuses any database whose name does not end in "_perf", or that is the development database.
 */
import '../../server/src/env.js';

export const PERF_EMAIL = 'perf@example.test';

export function resolvePerfDatabaseUrl(): string {
  const devUrl = process.env.DATABASE_URL?.trim();
  const explicit = process.env.PERF_DATABASE_URL?.trim();
  if (!explicit && !devUrl) {
    throw new Error('DATABASE_URL (or PERF_DATABASE_URL) must be set in .env to build the performance ledger.');
  }

  const url = new URL(explicit || devUrl!);
  if (!explicit) url.pathname = `${url.pathname}_perf`;

  const dbName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!dbName.endsWith('_perf')) {
    throw new Error(`Refusing to use database "${dbName}": the performance database name must end with "_perf".`);
  }
  if (devUrl) {
    const dev = new URL(devUrl);
    if (dev.host === url.host && dev.pathname === url.pathname) {
      throw new Error(`Refusing to use the development database "${dbName}" for performance data.`);
    }
  }
  return url.toString();
}

/** The database name only, for log lines (the URL holds a password and is never printed). */
export function databaseName(url: string): string {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
}

/** Point Prisma at the performance database. Call before importing anything that creates a client. */
export function usePerfDatabase(): string {
  const url = resolvePerfDatabaseUrl();
  process.env.DATABASE_URL = url;
  return url;
}

/** Deterministic PRNG (mulberry32), so every run builds the same ledger. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
