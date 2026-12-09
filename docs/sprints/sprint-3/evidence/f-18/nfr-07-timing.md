# F-18 NFR-07 timing and NFR-03 invariant over the performance ledger

TEST-18.1 (AC-18.1) and the NFR-03 part of TEST-18.6 (AC-18.6), run on 9 December 2026 by Supichaya. The method is in [f-18-hardening.md](../../f-18-hardening.md) §1 and §2.3.

## Setup

- **Commit:** `3748af1` on `feature/F-18-hardening`. The application code is the same as `sprint-3-staging` at `9843f41` (F-14 to F-17 merged): `3748af1` adds only the scripts. The script printed "with uncommitted changes" because of a local, unrelated `.gitignore` edit that is not in the build.
- **Build:** the production image (`NODE_ENV=production`), started with `POSTGRES_DB=pangtao_db_perf GIT_SHA=3748af1 docker compose --profile app up -d --build`. The startup line reads `commit 3748af1`.
- **Ledger:** `npm run perf:seed` builds `pangtao_db_perf` with one User, `perf@example.test`. The User has 11 accounts: the seed's nine plus a Loan Given and a Loan Taken account. The ledger has 10,000 transactions from 2025-12-09 to 2026-12-09, of which 187 are voided and 515 are favorites, with 17,653 allocation lines. The random seed is fixed, so every run builds the same ledger.
- **Machine:** AMD Ryzen 7 8845HS w/ Radeon 780M Graphics (16 logical cores), 15.3 GB RAM, Windows 11 (Windows_NT 10.0.26300 x64). Docker Desktop runs the app and PostgreSQL 16; the client is Node v25.5.0 on the same machine.
- **Method:** `npm run perf:nfr07` logs in once. For each endpoint it sends 10 warm-up requests, then 100 timed requests one after another. Each request is timed at the HTTP client, from send until the body is read. p95 is the 95th of the 100 sorted times.

## NFR-07 timing (TEST-18.1)

| Endpoint | Request | p50 (ms) | p95 (ms) | max (ms) | HTTP | Result |
|---|---|---|---|---|---|---|
| Balances (F-03) | `GET /api/v1/accounts` | 34.8 | 41.9 | 56.2 | 200 | PASS |
| History, 50 rows (F-07) | `GET /api/v1/transactions?limit=50` | 23.6 | 27.5 | 36.6 | 200 | PASS |
| Income and expense summary (F-08) | `GET /api/v1/summary/income-expense` | 7.9 | 9.4 | 10.7 | 200 | PASS |
| Filtered history (F-14) | `GET /api/v1/transactions?limit=50&categoryId=<Dining>&q=lunch&from=2026-06-12` | 53.0 | 59.7 | 80.9 | 200 | PASS |
| Favorites (F-15) | `GET /api/v1/transactions?limit=50&favorite=true` | 23.4 | 26.6 | 33.1 | 200 | PASS |
| Category summary (F-16) | `GET /api/v1/summary/categories` | 19.6 | 21.6 | 24.4 | 200 | PASS |
| Monthly report (F-16) | `GET /api/v1/summary/monthly` | 56.3 | 64.6 | 94.5 | 200 | PASS |
| Loans (F-10) | `GET /api/v1/loans` | 32.6 | 37.0 | 59.8 | 200 | PASS |

All eight p95 values are at or below 500 ms, and the script exited with 0. The slowest is the monthly report, at a p95 of 64.6 ms. No endpoint missed the target, so there is no performance defect and no index was added: no migration, and no change to System-Level SDS §2.

## NFR-03 invariant over the same ledger

`npm run perf:invariant` printed:

```
NFR-03 invariant over the performance ledger (pangtao_db_perf, perf@example.test)
- Transactions: 10000; accounts: 11
- SQL balance = engine balance on 11 of 11 accounts
- Net worth 9697544083 satang; openings + income - expense 9697544083 satang; difference 0 satang
```

The production SQL balances (`listAccountBalances`, which `GET /accounts` serves) equal the pure balance engine on every account. Net worth equals signed openings plus income minus expense with a difference of 0 satang.

## Still to do at release

- AC-18.1 asks for this run on the `v1.0.0` release-candidate commit. The F-18 fixes after `3748af1` change only the web app, not the API, but the run is repeated on the release commit anyway.
- The deployed spot check (Q-16) has not been run. It needs the `v1.0.0` revision, because the revision deployed now (`v0.3.0`) has neither the F-14 filters nor the F-16 routes. Run it as `PERF_BASE_URL=<service URL> PERF_EMAIL=alice@example.test PERF_WARMUP=0 PERF_REQUESTS=20 npm run perf:nfr07`, with that revision's demo password set in `PERF_PASSWORD` (never written down), and record the revision name.
