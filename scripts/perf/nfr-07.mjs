// F-18 §1 NFR-07 timing script (TEST-18.1).
//
//   npm run perf:nfr07
//
// Logs in once, then for each endpoint sends PERF_WARMUP warm-up requests (default 10) and
// PERF_REQUESTS timed requests (default 100) one after another, timing each at the HTTP client
// (request sent to body read). Prints a markdown table with p50, p95 and max per endpoint, the
// commit and the machine, and exits 1 if any p95 is above PERF_TARGET_MS (default 500) or any
// request does not return 200, so a run can be the failing test of a performance defect.
//
// Environment (never committed; see .env.example):
//   PERF_BASE_URL   default http://localhost:8080 (the production build: docker compose --profile app)
//   PERF_EMAIL      default perf@example.test (the performance ledger, npm run perf:seed)
//   PERF_PASSWORD   default SEED_DEFAULT_PASSWORD
//   PERF_WARMUP     warm-up requests per endpoint, default 10
//   PERF_REQUESTS   timed requests per endpoint, default 100
//   PERF_TARGET_MS  p95 target in milliseconds, default 500 (NFR-07)
// Only PERF_BASE_URL and PERF_PASSWORD are listed in .env.example (f-18 §2.3).
//
// Deployed spot check (Q-16): PERF_BASE_URL=<service URL> PERF_EMAIL=alice@example.test
// PERF_WARMUP=0 PERF_REQUESTS=20, with that revision's demo password in PERF_PASSWORD.
import { execSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const BASE_URL = (process.env.PERF_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
const EMAIL = process.env.PERF_EMAIL || 'perf@example.test';
const PASSWORD = process.env.PERF_PASSWORD || process.env.SEED_DEFAULT_PASSWORD;
const WARMUP = Number(process.env.PERF_WARMUP ?? 10);
const REQUESTS = Number(process.env.PERF_REQUESTS ?? 100);
const TARGET_MS = Number(process.env.PERF_TARGET_MS ?? 500);
const TIME_ZONE = 'Asia/Bangkok';

if (!PASSWORD) {
  console.error('Set PERF_PASSWORD (or SEED_DEFAULT_PASSWORD) in the environment or .env.');
  process.exit(2);
}

function bangkokDate(offsetDays) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(Date.now() + offsetDays * 86_400_000)
  );
}

async function login() {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(BASE_URL).origin },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (res.status !== 200) {
    throw new Error(`Login as ${EMAIL} failed with HTTP ${res.status}. Is the ledger seeded (npm run perf:seed)?`);
  }
  const sid = res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .find((pair) => pair.startsWith('sid='));
  if (!sid) throw new Error('Login returned no session cookie.');
  return sid;
}

async function timed(url, cookie) {
  const start = performance.now();
  const res = await fetch(url, { headers: { Cookie: cookie } });
  await res.arrayBuffer();
  return { ms: performance.now() - start, status: res.status };
}

/** The k-th percentile by nearest rank: p95 of 100 sorted times is the 95th. */
function percentile(sorted, k) {
  return sorted[Math.max(0, Math.ceil((k / 100) * sorted.length) - 1)];
}

function commit() {
  try {
    const sha = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const dirty = execSync('git status --porcelain --untracked-files=no', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    return dirty ? `${sha} (with uncommitted changes)` : sha;
  } catch {
    return 'unknown';
  }
}

function machine() {
  const cpus = os.cpus();
  const ram = (os.totalmem() / 1024 ** 3).toFixed(1);
  return `${cpus[0]?.model.trim() ?? 'unknown CPU'} (${cpus.length} logical cores), ${ram} GB RAM, ${os.type()} ${os.release()} ${os.arch()}, Node ${process.version}`;
}

async function main() {
  const cookie = await login();

  const accountsRes = await fetch(`${BASE_URL}/api/v1/accounts`, { headers: { Cookie: cookie } });
  const accounts = (await accountsRes.json()).items ?? [];
  const dining = accounts.find((account) => account.type === 'EXPENSE' && account.name === 'Dining') ?? accounts.find((a) => a.type === 'EXPENSE');
  if (!dining) throw new Error('The user has no Expense account to filter by.');

  const filtered = new URLSearchParams({ limit: '50', categoryId: dining.id, q: 'lunch', from: bangkokDate(-180) });
  const endpoints = [
    ['Balances (F-03)', '/api/v1/accounts'],
    ['History, 50 rows (F-07)', '/api/v1/transactions?limit=50'],
    ['Income and expense summary (F-08)', '/api/v1/summary/income-expense'],
    ['Filtered history (F-14)', `/api/v1/transactions?${filtered}`],
    ['Favorites (F-15)', '/api/v1/transactions?limit=50&favorite=true'],
    ['Category summary (F-16)', '/api/v1/summary/categories'],
    ['Monthly report (F-16)', '/api/v1/summary/monthly'],
    ['Loans (F-10)', '/api/v1/loans'],
  ];

  const results = [];
  for (const [name, endpoint] of endpoints) {
    const url = `${BASE_URL}${endpoint}`;
    for (let i = 0; i < WARMUP; i++) await timed(url, cookie);
    const times = [];
    const statuses = new Set();
    for (let i = 0; i < REQUESTS; i++) {
      const { ms, status } = await timed(url, cookie);
      times.push(ms);
      statuses.add(status);
    }
    times.sort((a, b) => a - b);
    const p95 = percentile(times, 95);
    const ok = statuses.size === 1 && statuses.has(200) && p95 <= TARGET_MS;
    results.push({ name, endpoint, p50: percentile(times, 50), p95, max: times[times.length - 1], statuses: [...statuses], ok });
  }

  const fmt = (ms) => ms.toFixed(1);
  // Ids in the filtered URL are shown as placeholders, so the table holds no record id.
  const shown = (endpoint) => endpoint.replace(/categoryId=[0-9a-f-]+/, 'categoryId=<Dining>');
  const lines = [
    `NFR-07 timing (F-18 TEST-18.1): ${new Date().toISOString()}`,
    '',
    `- Commit: ${commit()}`,
    `- Machine: ${machine()}`,
    `- Target: ${BASE_URL}, user ${EMAIL}; ${WARMUP} warm-up then ${REQUESTS} sequential timed requests per endpoint; p95 target ${TARGET_MS} ms`,
    '',
    '| Endpoint | Request | p50 (ms) | p95 (ms) | max (ms) | HTTP | Result |',
    '|---|---|---|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.name} | \`GET ${shown(r.endpoint)}\` | ${fmt(r.p50)} | ${fmt(r.p95)} | ${fmt(r.max)} | ${r.statuses.join(', ')} | ${r.ok ? 'PASS' : 'FAIL'} |`
    ),
  ];
  console.log(lines.join('\n'));

  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    console.error(`\n${failed.length} endpoint(s) missed the target or returned an error: ${failed.map((r) => r.name).join('; ')}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(2);
});
