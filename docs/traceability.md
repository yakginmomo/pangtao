# Pangtao: Requirements Traceability

Related documents: [SRS](srs.md) · [Feature inventory](features.md) · [System-Level SDS](system-sds.md) · [Three-sprint plan](sprints/plan.md)

## 1. Requirements-to-feature-to-sprint traceability

AC and test IDs follow the convention AC-NN.k and TEST-NN.k, where NN is the feature number. Test levels: U unit, A API/database integration, E end-to-end. Sprint 1 IDs are fixed in Part E; later-sprint rows get contracts before implementation.

| Requirement | Feature | Sprint | Planned verification |
|---|---|---|---|
| FR-01 | F-01 | 1 | AC-01.x / TEST-01.x · A, E |
| FR-02 | F-01 | 1 | AC-01.x / TEST-01.x · A, E |
| FR-03 | F-01 | 1 | AC-01.x / TEST-01.x · A |
| FR-04 | F-01; F-09 to F-13 (new routes); F-14 to F-17 | 1, 2, 3 | AC-01.x / TEST-01.x · A (role and ownership); Sprint 2: AC-09.8, 10.8, 11.6, 12.6, 13.8 · A; Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-14.8, 15.5, 16.6, 17.5 · A |
| FR-05 | F-02 | 1 | AC-02.x / TEST-02.x · A |
| FR-06 | F-02 | 1 | AC-02.x / TEST-02.x · A, E |
| FR-07 | F-17 | 3 | AC-17.1–17.7 / TEST-17.1–17.7 (F-17 1.0, tested on `sprint-3-staging`, PR #88, §5) · U, A, E |
| FR-08 | F-03, F-08 | 1 | AC-03.x / TEST-03.x · U, A, E (accounts and balances API); AC-08.x / TEST-08.x · U, A, E (income/expense totals) |
| FR-09 | F-09 | 2 | AC-09.1–09.10 / TEST-09.1–09.10 (F-09 1.0) · U, A, E |
| FR-10 | F-04 | 1 | AC-04.x / TEST-04.x · U, A |
| FR-11 | F-12 | 2 | AC-12.1–12.7 / TEST-12.1–12.7 (F-12 1.1) · A, E |
| FR-12 | F-05 | 1 | AC-05.x / TEST-05.x · U, A, E |
| FR-13 | F-06 | 1 | AC-06.x / TEST-06.x · U, A, E |
| FR-14 | F-10 | 2 | AC-10.1–10.7, 10.10 / TEST-10.1–10.7, 10.10 (F-10 1.0) · U, A, E |
| FR-15 | F-11 | 2 | AC-11.1–11.8 / TEST-11.1–11.8 (F-11 1.0) · U, A, E |
| FR-16 | F-13 | 2 | AC-13.1–13.10 / TEST-13.1–13.10 (F-13 1.1) · U, A, E |
| FR-17 | F-07 | 1 | AC-07.x / TEST-07.x · A, E |
| FR-18 | F-14 | 3 | AC-14.1–14.9 / TEST-14.1–14.9 (F-14 1.0, tested on `sprint-3-staging`, PR #86, §5) · U, A, E |
| FR-19 | F-15 | 3 | AC-15.1–15.5, 15.9 / TEST-15.1–15.5, 15.9 (F-15 1.0, accepted in `v0.3.0`) · A, E |
| FR-20 | F-15 | 3 | AC-15.6–15.9 / TEST-15.6–15.9 (F-15 1.0, accepted in `v0.3.0`) · A, E |
| FR-21 | F-10 | 2 | AC-10.8, 10.9 / TEST-10.8, 10.9 (F-10 1.0) · A, E |
| FR-22 | F-08 | 1 | AC-08.x / TEST-08.x · U, A, E |
| FR-23 | F-16 | 3 | AC-16.1–16.3, 16.5–16.8 / TEST-16.1–16.3, 16.5–16.8 (F-16 1.0, tested on `sprint-3-staging`, PR #87, §5) · U, A, E |
| FR-24 | F-16 | 3 | AC-16.4–16.8 / TEST-16.4–16.8 (F-16 1.0, tested on `sprint-3-staging`, PR #87, §5) · U, A, E |
| FR-25 | F-07 | 1 | AC-07.3 / TEST-07.3 · A; detail screen checked end to end |
| BR-01 | F-01 (all routes), F-03, F-07, F-08; F-09 to F-13; F-14 to F-16 | 1, 2, 3 | AC-01.x, 03.x, 07.x, 08.x · A (cross-user access); AC-01.9 verified by TEST-07.4 (f-01 v1.1); Sprint 2: AC-09.3 (names unique per user), 09.8, 10.6, 10.8, 11.6, 12.6, 13.8 · A; Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-14.8, 15.5, 16.6 · A |
| BR-02 | F-01 (all routes), F-02, F-03, F-07, F-08; F-09 to F-13; F-14 to F-17 | 1, 2, 3 | AC-01.x, 02.x, 03.x, 07.x, 08.x · A (admin denied financial data); Sprint 2: AC-09.8, 10.8, 11.6, 12.6, 13.8 · A; Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-14.8, 15.5, 16.6 (Administrator 403), AC-17.1, 17.2 (new user has no financial records created by the Administrator) · A |
| BR-03 | F-02 | 1 | AC-02.x · A |
| BR-04 | F-04, F-05, F-06; F-12, F-13 | 1, 2 | AC-04.x, 05.x, 06.x · U, A; Sprint 2: AC-12.2 (corrected opening amount), AC-13.3 (edited amounts) · A; F-10 and F-11 reuse the F-05/F-06 amount checks |
| BR-05 | F-05, F-06; F-11, F-13 | 1, 2 | AC-05.x, 06.x · U, A; Sprint 2: AC-11.3 (mixed transfer and expense lines), AC-13.3 (edit re-checks the sum) · U, A |
| BR-06 | F-05, F-06 (subset); F-10, F-11 (rest) | 1, 2 | AC-05.x (incl. AC-05.6, AC-05.13), 06.x · U, A; Sprint 2 rows: AC-10.1–10.3, 10.6 (F-10), AC-11.1, 11.2, 11.5 (F-11), AC-13.3 (edit re-checks targets) · U, A |
| BR-07 | F-03, F-05, F-06; F-10 to F-13 | 1, 2 | AC-03.x, 05.x, 06.x · U, A; Sprint 2: AC-10.1–10.4, 10.7, 11.1–11.3, 12.1, 12.3, 13.1, 13.2, 13.5 · U, A |
| BR-08 | F-08; F-10 to F-13; F-16 | 1, 2, 3 | AC-08.x · U, A; Sprint 2: AC-10.5, 11.4 (loans and transfers excluded), AC-12.1 (opening corrections excluded), AC-13.1, 13.5 (edits and voids reflected) · U, A; Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-16.1, 16.2, 16.4, 16.7 (category and monthly reports use the F-08 rules) · U, A |
| BR-09 | F-05, F-08 | 1 | AC-05.x, 08.x · A, E |
| BR-10 | F-04, F-05, F-06; F-11 to F-13 | 1, 2 | AC-04.6, AC-05.8, AC-06.6 (future date) · U, A; v2.0 (Lab 7): AC-05.14 · U, A, AC-05.15 · E, AC-06.12 · A (90-day Payment/Receipt limit); Sprint 2: AC-11.7 (transfers), AC-12.2 (opening corrections: no 90-day limit), AC-13.3, 13.4 (edits: changed date checked, unchanged date kept) · U, A |
| BR-11 | F-04, F-12 | 1, 2 | AC-04.x · A; AC-12.1, 12.3, 12.4 (F-12) · A |
| BR-12 | F-13; F-14, F-15, F-16 | 2, 3 | AC-13.5, 13.6 / TEST-13.5, 13.6, 13.10 (F-13 1.1) · A, E; until F-13 merges, F-07 history lists non-voided transactions only (f-07 1.2); Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-14.6 (filtered history keeps voided rows), AC-15.4 (voided favorites), AC-16.2 (reports exclude voided) · A |
| BR-13 | F-02 | 1 | AC-02.x · A |
| BR-14 | F-04, F-05, F-06 (archived rule), F-09 (lifecycle), F-10 to F-13 | 1, 2 | AC-04.10 · A, E; AC-05.12 / TEST-05.12 · A (archived source); AC-05.13 · U, A (archived target, BR-06); AC-06.10 / TEST-06.10 · A (archived receiving account); Sprint 2: AC-09.2 (subtype valid for type), AC-09.3 (unique names), AC-09.5 (type and subtype fixed), AC-09.6, 09.7 (archive and unarchive), AC-10.6, 11.5 (archived loan or Cash target), AC-12.5 (archived account's opening balance), AC-13.3, 13.4 (edits: newly chosen archived account rejected, archived account kept in the same role) · U, A |
| BR-15 | F-15 | 3 | AC-15.6–15.8 / TEST-15.6–15.8 (F-15 1.0, accepted in `v0.3.0`) · A, E |
| BR-16 | F-05, F-06; F-10, F-13 | 1, 2 | AC-05.10, AC-06.4 / TEST-05.10, TEST-06.4 · A; Sprint 2: AC-10.6 (Loan Given source rejected), AC-13.3 (edit re-checks the source type) · U, A |
| NFR-01 | F-01 | 1 | AC-01.x · A |
| NFR-02 | F-01 (all routes) | 1, re-run in 2, 3 | AC-01.x · A route-list test; Sprint 2 routes added to it (F-09, F-10, F-12, F-13 DoD), anonymous 401 in AC-09.8, 10.8, 11.6, 12.6, 13.8 · A; Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): routes added by F-15, F-16, F-17 (DoD), anonymous 401 in AC-14.8, 15.5, 16.6, 17.5; full list on the release commit in AC-18.6 · A; F-18: anonymous and expired-session 401 → `/login` on every screen in `tests/e2e/usability.spec.ts` (§5 F-18) · E |
| NFR-03 | F-03; F-18 | 1, re-run in 2, 3 | AC-03.x · U, A invariant test; re-run with transfers, loans, edits and voids: AC-11.4, AC-10.5, AC-13.9 · U, A; F-18: invariant over the 10,000-transaction performance ledger (`npm run perf:invariant`), difference 0 satang on `3748af1` and on the release commit `37b4793` (`v1.0.0`) ([evidence](sprints/sprint-3/evidence/f-18/nfr-07-timing.md), AC-18.6) |
| NFR-04 | F-01; F-18 | 1, re-run in 3 | AC-01.x · A; F-18: forced service failure on the six Sprint 3 routes returns the safe 500 body (AC-18.5 / TEST-18.5, `tests/api/hardening.api.test.ts`, §5 F-18) · A |
| NFR-05 | F-19 (local run verified in Sprint 1; Docker in Lab 5 #23) | 1 local, Lab 5 Docker | README run-through; clean-clone container run (§3, Lab 5 #23) |
| NFR-06 | F-19 (local restart check in Sprint 1; redeploy in Lab 5) | 1 local, Lab 5 | Restart check; Lab 5 evidence |
| NFR-07 | F-18 | 3 | AC-18.1 / TEST-18.1 (F-18 1.0): `npm run perf:nfr07` over the 10,000-transaction ledger; every p95 ≤ 64.6 ms on `3748af1`, and ≤ 15.0 ms on the release commit `37b4793` (`v1.0.0`, another machine) ([timing table](sprints/sprint-3/evidence/f-18/nfr-07-timing.md), §5 F-18); deployed spot check on `pangtao-00014-jsk` not run yet |
| NFR-08 | F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08 (Sprint 1 screens); F-09 to F-13 (Sprint 2 screens); F-14 to F-17 (Sprint 3 screens); F-18 (all) | 1 (built screens), 2 (built screens), 3 | E checks plus checklist; Sprint 2: AC-09.9, 09.10, 10.9, 10.10, 11.8, 12.7, 13.10 · E (inline validation, loading/empty/error states, 360 px); Sprint 3 (F-15 accepted in `v0.3.0`; F-14, F-16 and F-17 tested; results in §5): AC-14.9, 15.9, 16.8, 17.7 · E; all screens: AC-18.2–18.5 / TEST-18.2–18.5 (checklist in F-18 §2.2; results and defects S3-01 to S3-04 in §5 F-18) · E, A |
| NFR-09 | F-19 | 1 local, Lab 5 CI | Coverage gate in CI (`unit-api-tests` job); CI runs |
| NFR-10 | F-01 | 1 | AC-01.6, AC-01.12, AC-01.13 / TEST-01.6, TEST-01.12, TEST-01.13 · A |

## 2. Coverage and change status

Baseline v1.0 contains 25 FR, 16 BR and 10 NFR. Every one is mapped to a feature or system responsibility and a sprint. Sprint 1 carries 13 FR (FR-01–06, 08, 10, 12, 13, 17, 22, 25), Sprint 2 carries 6 (FR-09, 11, 14, 15, 16, 21) and Sprint 3 carries 6 (FR-07, 18, 19, 20, 23, 24). **Uncovered requirements: none.**

| Version | Date | Change | Approved |
|---|---|---|---|
| v1.0 | 7 Nov 2026 | Initial baseline | Team |
| v1.1 | 10 Nov 2026 | F-01 contract v1.1: AC-01.9 verification moved to F-07 (TEST-07.4); no requirement added or dropped | Teammate review, PR #10 (approved and merged) |
| v1.2 | 11 Nov 2026 | F-03 contract v1.1: F-03 creates the full ledger schema (accounts, transactions, allocation_lines); AC-03.4 invariant wording made explicit for Loan Taken openings; no requirement added or dropped | Teammate review, PR #12 (approved and merged) |
| v1.3 | 12 Nov 2026 | System-Level SDS §1 corrected to match the code: services call Prisma directly (no separate repository layer), the route guard is `access(...)`, the repository layout lists `tests/unit`, `tests/helpers` and `scripts/`, the runtime is Node.js 20 or later, and brute-force limiting counts failed attempts only (as SRS NFR-10 and F-01 state). Feature inventory and sprint README list BR-01 for F-07, matching the F-07 contract and this matrix. F-01 contract v1.4: §2.2 aligned with web app route guarding (Administrator on User page redirected to `/admin/users`, API 401 redirects to `/login`). §3 below added with actual Sprint 1 test results. Product DoD 1.1 and F-01 contract 1.3–1.4 (sprint README §5): results are recorded in the PR and, from Lab 5, in CI; the committed per-feature evidence folder is removed and kept in git history. No requirement added or dropped. FR-08 is traced to F-03 (accounts and balances API) and F-08 (income/expense totals), and the verification record names the feature baseline plus this documentation commit rather than `cec8b61` alone | Teammate review, PR #13 (approved and merged) |
| v1.4 | 13 Nov 2026 | F-07 contract v1.1: TEST-07.9 (E) added for the empty and error states of AC-07.6; history lists non-voided transactions until F-13 delivers BR-12; real index name `transactions_user_id_txn_date_created_at_idx` in §2.3 and §5. No requirement added or dropped | Teammate review, PR #17 (approved and merged) |
| v1.5 | 13 Nov 2026 | F-08 contract 1.0: AC-08.1–AC-08.9 verified at unit, API and E2E levels; §3 records the F-08 failing-first and implementation commits. No requirement added or dropped | Teammate review, PR #18 (changes requested, addressed, approved and merged) |
| v1.6 | 14 Nov 2026 | F-01 contract v1.5 (Lab 5): the AC-01.12 counter is stored in the new `login_attempts` table and, behind Cloud Run, keyed by the client IP from `X-Forwarded-For` (`TRUST_PROXY`); expired windows are deleted on every login attempt. System-Level SDS §1, §2 (table and ER diagram), §6 and §7 updated to match, and §7 no longer claims Zod validation of the environment. §3 gains the Lab 5 tested version, and its status line now records the Sprint 1 release on `main` (PR #20). No requirement added or dropped | Teammate review, PR #29 (changes requested, addressed, approved and merged) |
| v1.7 | 15 Nov 2026 | Lab 5 #23 (containerize): System-Level SDS §7 lists `APP_PORT` and the `GIT_SHA` default and marks `LOG_LEVEL` as reserved, and §8 now says `docker compose up -d` starts PostgreSQL only while `--profile app` adds the `migrate` job and the app container. NFR-05 evidence names the clean-clone container run, and §3 gains the Lab 5 #23 tested version. No requirement added or dropped | Teammate review, PR #32 (approved and merged) |
| v1.8 | 15 Nov 2026 | Lab 5 #24 (CI): `.github/workflows/ci.yml` runs lint, type-check, build, unit and API tests with the coverage gate, E2E and the Docker build on pull requests. System-Level SDS §8 describes the four checks (E2E on every PR, not only the release PR); the deployment guide gains a CI row and section (pull-request runs test GitHub's merge commit; the run summary names failed and flaky tests), and the `TEST_DATABASE_URL` and `SEED_DEFAULT_PASSWORD` rows note the CI values. NFR-09 evidence names the CI gate. §3 gains the Lab 5 #24 tested version, and its #23 entry no longer says #31 tracks the P2028 failures. That error recurred on this branch and is addressed: the server's Prisma client waits up to 5 s instead of 2 s for a pooled connection (System-Level SDS §1), checked by `tests/api/transaction-wait.api.test.ts`; the CI runs on this PR show whether it recurs. No requirement added or dropped | Teammate review, PR #33 (approved and merged) |
| v1.9 | 17 Nov 2026 | Lab 5 #27 (repeatable release, Student Guide 7.7): the login subtitle changes so the second pipeline release is visible on the public URL. The deployment guide records the public URL, its running-commit row points to §6, and §6 gains the Cloud Run revision history and migration job checks. No requirement added or dropped | Teammate review, PR #40 (approved and merged) |
| v2.0 | 25 Nov 2026 | Lab 7 change request (Issue #49): BR-10 revised. A Payment or Receipt dated more than 90 days before today in Bangkok time is rejected with the new code 400 `DATE_TOO_OLD`; opening balances, summaries, history and rows already saved are unchanged. F-05 1.3 and F-06 1.3 add AC-05.14, AC-05.15 and AC-06.12 with TEST-05.14, TEST-05.15 and TEST-06.12; F-04 1.2 is wording only. Recorded before implementation. Impact analysis: `docs/labs/lab-07/change-impact.md`. No requirement added or dropped | Teammate review, PR #50 (approved and merged before implementation) |
| v2.1 | 26 Nov 2026 | Sprint 2 contracts F-09 1.0 to F-13 1.0 and Sprint 2 README 1.0, recorded before implementation. **Requirement revision (narrowed), F-10 Q-1:** SRS §4 limited a Loan Taken (card) source to Expense lines "in Sprint 1", which left card lending and card-to-Cash moves open; v2.1 makes the Expense-only rule permanent, so every loan and transfer row uses a Cash source. The SRS §4 matrix table is unchanged. Contract revisions: F-05 1.4 and F-06 1.4 move the TEST-05.13/TEST-06.11 cases that the Sprint 2 rows make valid to TEST-11.1, TEST-11.2 and TEST-10.3; F-07 1.2 returns voided transactions in history from F-13 (BR-12), and F-13 §2.4 lists the F-07 tests whose expected values change with it. §1 maps every Sprint 2 AC to FR-04, 09, 11, 14, 15, 16, 21, BR-01, 02, 04, 05, 06, 07, 08, 10, 11, 12, 14, 16 and NFR-02, 03, 08. New error codes `ACCOUNT_NAME_EXISTS` and `TRANSACTION_VOIDED` (Sprint 2 README §2.6). No requirement added or dropped; no AC removed | Teammate review, PR #63 (changes requested twice, addressed, approved and merged) |
| v2.2 | 27 Nov 2026 | F-11 1.1 (Sprint 2 README §6): TEST-11.8's Receive step corrected to receive into Bank Account from Wallet, so its expected balances (Bank 49,200.00, Wallet 800.00 THB) follow from SRS §4; 1.0's step moved the money the other way. §2.4 names the unit pair tables of TEST-05.13/TEST-06.11 and F-10 TEST-10.10's target-group list, which change with the matrix. Test specification only: no requirement, rule, AC or behaviour changes | Teammate review, PR for Issue #58 |
| v2.3 | 27 Nov 2026 | F-13 1.1 and F-07 1.3 (Sprint 2 README §6, Sprint 1 README §5): history items and the transaction detail also return `createdAt`, and a void leaves `updatedAt` unchanged, so the "Edited" mark in F-13 §2.2 can be computed (`updatedAt` later than `createdAt`). Recorded before the F-13 tests. No requirement, AC or TEST added or dropped | Teammate review pending (F-13 PR, Issue #61) |
| v2.4 | 27 Nov 2026 | F-12 1.1 (Sprint 2 README §6): removing an opening balance leaves `updated_at` unchanged, as a void does in f-13 1.1, so a removed opening balance that was never corrected is not marked "Edited"; a correction still changes it. TEST-12.3 asserts it. Recorded before the fix and its failing test. No requirement, AC or TEST added or dropped | Teammate review, F-13 PR #70 (changes requested) |
| v2.5 | 27 Nov 2026 | Sprint 3 contracts F-14 1.0 to F-18 1.0 and Sprint 3 README 1.0, recorded before implementation (Deliverable 2 Part C). §1 maps every Sprint 3 AC to FR-04, 07, 18, 19, 20, 23, 24, BR-01, 02, 08, 12, 15 and NFR-02, 07, 08, all marked planned until executed. Contract revision: F-07 1.4 (`GET /transactions` accepts the F-14/F-15 filters and rejects unknown parameters; items gain `isFavorite`; F-15 §2.4 lists the two F-07 tests whose key list changes). New error code `EMAIL_EXISTS` (Sprint 3 README §2.5). plan.md §1: the 29 Nov checkpoint needs F-15 only, with F-14 after it (previously F-14 and F-15). No requirement added or dropped; no AC removed | Teammate review pending (Chawin) |

All assumptions and decisions (A-01–A-04, D-01–D-07) are fully resolved and agreed by the team; zero open items remain.

## 3. Sprint 1 verification results

Actual tests and results for every Sprint 1 acceptance criterion. Automated test names start with their test ID, for example `TEST-03.3 (AC-03.3): …`, so each row can be found by searching the file for the ID.

**Tested version:** `sprint-1-staging` at commit `cec8b61` (merge of PR #12), 12 Nov 2026, plus this documentation and verification commit on `docs/sprint-1-align-contracts` (its head commit is recorded in the PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 44 passed, 0 failed, 0 skipped, service-layer line coverage 98.41%, build succeeded, `npx playwright test` 4 passed, 0 failed, 0 skipped (TEST-02.4 end-to-end added). **F-04:** branch `feature/F-04-opening-balance`, failing-first commit `f03c53a`, implementation commit `d831c3d`, UI/E2E/traceability commit `1fa5afa`, review failing-first commit `968d5f9`, plus the review-fix commit at this PR's head (recorded in the F-04 PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 61 passed, 0 failed, 0 skipped, service-layer line coverage 98.13% (`opening-balance.service.ts` 97.05%), build succeeded, `npx playwright test` 7 passed, 0 failed, 0 skipped (the extra F-04 spec covers the §2.2 dialog at desktop and 360 px, the archived-row rule and the expired-session redirect; it is not part of the contract STS). **F-05:** branch `feature/F-05-payment-charge`, contract 1.2 commit `1645b2d`, failing-first commit `f3b0a32`, implementation commit at this PR's head (recorded in the F-05 PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 82 passed, 0 failed, 0 skipped, service-layer line coverage 98.62% (`transaction.service.ts` and `allocation.rules.ts` 100%), build succeeded, `npx playwright test` 9 passed, 0 failed, 0 skipped. **F-06:** branch `feature/F-06-received-money`, contract 1.2 commit `b26ea54`, failing-first commit `ccac71a`, implementation commit at this PR's head (recorded in the F-06 PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 98 passed, 0 failed, 0 skipped, service-layer line coverage 98.7% (`transaction.service.ts` and `allocation.rules.ts` 100%), build succeeded, `npx playwright test` 10 passed, 0 failed, 0 skipped. On Windows the E2E run was made with `TEMP`/`TMP` outside `%TEMP%`, because Playwright otherwise stalls deleting the browser profile after the tests pass (all specs; fixed separately on `chore/playwright-temp-dir`). **F-07:** branch `feature/F-07-transaction-history`, contract 1.1 commit `64e4b0d`, failing-first commit `4a8d6fe`, implementation commit at this PR's head (recorded in the F-07 PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 109 passed, 0 failed, 0 skipped, service-layer line coverage 98.86% (`transaction.service.ts` 100%), build succeeded, `npx playwright test` 14 passed, 0 failed, 0 skipped. **F-08:** branch `feature/F-08-income-expense-summary`, contract 1.0, failing-first commit `bb79797`, implementation commit at this PR's head (recorded in the F-08 PR description per DoD 1.1). Commands: `npm run verify` on that tree: lint and type-check clean, `npm test` 125 passed, 0 failed, 0 skipped, service-layer line coverage 98.95% (`summary.service.ts` and `summary.engine.ts` 100%), build succeeded, `npx playwright test` 19 passed, 0 failed, 0 skipped. Extra F-08 coverage beyond TEST-08.7: the dashboard widget, cache refresh after a new payment, inline custom-range validation, the skeleton/error/retry states, the 360 px layout, and a parity test that runs the pure engine and the SQL aggregation over the same ledger. On Windows, a terminal opened as `c:\…` made v8 count every source file twice (once at 0%) and fail the 80% gate although all tests passed; `vitest.config.ts` now pins the root to an uppercase drive letter, and the run above was made from `c:\…`. Update this table and the tested version whenever a feature merges into staging.

**Lab 5 tested version (#22, cloud readiness):** branch `chore/lab5-cloud-ready`, failing-first commits `9e5398a` and `915a37c`, implementation commit `f25fbc1`, plus the review-fix commit at the head of PR #29 (recorded in the PR description per DoD 1.1). Commands on that tree: lint and type-check clean, `npm test` 131 passed, 0 failed, 0 skipped, service-layer line coverage 99.01% (`login-attempt.service.ts` 100%), build succeeded, `npx playwright test` 19 passed, 0 failed, 0 skipped.

**Lab 5 tested version (#23, containerize):** branch `chore/lab5-containerize`, image commits `09de27b` and `78d0339`, plus the review-fix commit at the head of its PR (documentation, `.dockerignore` and comments; recorded in the PR description). Commands on that tree: lint and type-check clean, `npm test` 131 passed, 0 failed, 0 skipped, service-layer line coverage 99.01%, build succeeded, `npx playwright test` 19 passed, 0 failed, 0 skipped in each of the last four full runs (two earlier full runs each failed TEST-08.7 with Prisma P2028 before the development database was re-seeded; #31 was closed as not planned; the same error came back while verifying #24 and is addressed there, see the #24 entry). C-03: a fresh clone of `78d0339` with only `SEED_DEFAULT_PASSWORD` set in `.env` ran `GIT_SHA=$(git rev-parse HEAD) docker compose --profile app up -d --build` (`GIT_SHA` only labels the build; without it the log shows `commit local`); `migrate` exited 0 after applying migrations and seeding, `app` became healthy and logged `[production] commit 78d0339…`, `GET /api/v1/health` returned `{"status":"ok"}`, a seeded user logged in (200) and `/` served the web app. The image runs as `node` (uid 1000) and contains no `.env`, `tests`, `docs` or `.git`. After the review fix, a `docker build --target build` with planted `server/.env.local`, `web/.env.production` and `server/planted.pem` showed none of them in the build stage and nothing inlined into `web/dist`.

**Lab 5 tested version (#24, CI):** branch `chore/lab5-ci` from `sprint-2-staging` at `8c649cd` (merge of PR #32). Failing-test commit `99ee514`; implementation commit `898b62e`. Local commands on `898b62e`: lint and type-check clean, `npm test` 132 passed, 0 failed, 0 skipped, service-layer line coverage 99.01%, build succeeded, `npx playwright test` 19 passed, 0 failed, 0 skipped, 0 flaky. Earlier runs: the first full E2E run on the branch failed with test timeouts across several specs (not investigated); at `78aee4c` one test failed (the F-08 360 px skeleton and retry test), whose opening-balance POST returned 500 with Prisma P2028, the error #31 recorded for TEST-08.7. The likely cause is Prisma's default 2-second wait for a pooled connection: `tests/api/transaction-wait.api.test.ts` reproduces P2028 with a one-connection pool. Its first version failed at `99ee514` (it used its own client, and the server option did not exist yet); the current version runs on the server's own client and fails again when the option is removed from `server/src/prisma.ts`. The server now waits up to 5 s (`TRANSACTION_OPTIONS`). The CI runs on this PR show whether E2E failures or flaky retries remain: the E2E job's summary names any failed test and any test that passed only after a retry. CI on PR #33: run [43690133827](https://github.com/Finyakginshabu/pangtao/actions/runs/43690133827) (`898b62e`) and run [43690457894](https://github.com/Finyakginshabu/pangtao/actions/runs/43690457894) (`dd241c0`, which changes only this file), each testing the merge into `sprint-2-staging`: all four checks passed in both, unit and API 132 passed, 0 failed, 0 skipped, service-layer line coverage 99.01%, E2E 19 passed, 0 failed, 0 skipped, 0 flaky.

**Lab 7 tested version (#49, BR-10 90-day limit):** branch `feature/F-05-backdate-limit` from `docs/update-contract` at `fcbd92f` (contract revision, merged into `sprint-2-staging` by PR #50 as `c07b47d`). Failing-test commit `676e90c`, run on `fcbd92f`, whose `server/`, `web/` and `prisma/` are identical to the pre-change `main` at `41bb484`: TEST-05.14 and TEST-06.12 failed with `expected 201 to be 400` (the T−91 request was saved), and TEST-05.15 failed because the date input had no `min`. Fixture commit `84dadca` dates the transaction fixtures relative to today; implementation commit `5b16bc7`. Commands on `5b16bc7` (no tracked changes): lint and both type-checks clean, `npm test` 137 passed, 0 failed, 0 skipped, service-layer line coverage 99.02%, build succeeded, `npx playwright test` 20 passed, 0 failed, 0 skipped, 0 flaky.

| AC | Test | Level | Actual test file | Result |
|---|---|---|---|---|
| AC-01.1 to AC-01.8 | TEST-01.1 to TEST-01.8 | A | `tests/api/auth.api.test.ts` | PASS |
| AC-01.9 | TEST-07.4 (f-01 v1.1) | A | `tests/api/transaction-history.api.test.ts` | PASS; failing-first `4a8d6fe` |
| AC-01.10 to AC-01.13 | TEST-01.10 to TEST-01.13 | A | `tests/api/auth.api.test.ts` | PASS; extra AC-01.12 cases (f-01 v1.5): behind a proxy and across a restart, failing-first `9e5398a`; window expiry and reset on success, failing-first `915a37c` |
| AC-01.14 | TEST-01.14 | E | `tests/e2e/auth.spec.ts` | PASS |
| AC-02.1 to AC-02.3 | TEST-02.1 to TEST-02.3 | A | `tests/api/admin.api.test.ts` | PASS |
| AC-02.4 | TEST-02.4 | A, E | `tests/api/admin.api.test.ts` and `tests/e2e/admin-users.spec.ts` | PASS at both levels |
| AC-02.5 to AC-02.7 | TEST-02.5 to TEST-02.7 | A | `tests/api/admin.api.test.ts` | PASS |
| AC-02.8 | TEST-02.8 | E | `tests/e2e/admin-users.spec.ts` | PASS |
| AC-02.9 | TEST-02.9 | A | `tests/api/admin.api.test.ts` | PASS |
| AC-03.1, AC-03.2 | TEST-03.1, TEST-03.2 | A | `tests/api/accounts.api.test.ts` | PASS |
| AC-03.3, AC-03.4 | TEST-03.3, TEST-03.4 | U, A | `tests/unit/balance.engine.test.ts` and `tests/api/accounts.api.test.ts` | PASS at both levels |
| AC-03.5 | TEST-03.5 | A | `tests/api/accounts.api.test.ts` | PASS |
| AC-03.6 | TEST-03.6 | E | `tests/e2e/dashboard.spec.ts` | PASS |
| AC-04.1, AC-04.2 | TEST-04.1, TEST-04.2 | A | `tests/api/opening-balance.api.test.ts` | PASS |
| AC-04.3 | TEST-04.3 | U, A | `tests/unit/opening-balance.test.ts` and `tests/api/opening-balance.api.test.ts` | PASS at both levels |
| AC-04.4 | TEST-04.4 | A | `tests/api/opening-balance.api.test.ts` | PASS; failing-first `f03c53a`, implementation `d831c3d` |
| AC-04.5 | TEST-04.5 | A | `tests/api/opening-balance.api.test.ts` | PASS; failing-first `f03c53a`, implementation `d831c3d` |
| AC-04.6 | TEST-04.6 | U, A | `tests/unit/opening-balance.test.ts` and `tests/api/opening-balance.api.test.ts` | PASS at both levels |
| AC-04.7 to AC-04.9 | TEST-04.7 to TEST-04.9 | A | `tests/api/opening-balance.api.test.ts` | PASS |
| AC-04.10 | TEST-04.10 | A, E | `tests/api/opening-balance.api.test.ts` and `tests/e2e/opening-balance.spec.ts` | PASS at both levels; failing-first `968d5f9` |
| AC-05.1 to AC-05.3 | TEST-05.1 to TEST-05.3 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-05.4 | TEST-05.4 | U, A | `tests/unit/allocation.rules.test.ts` and `tests/api/transactions.api.test.ts` | PASS at both levels; failing-first `f3b0a32`; extra API case for UAT finding CE-F-01 (#46, Lab 6 controlled exercise): a Bank payment with one line below the total leaves every balance unchanged, failing-first `d082577` |
| AC-05.5 | TEST-05.5 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-05.6 | TEST-05.6 | A | `tests/api/transactions.api.test.ts` | PASS; failing-first `f3b0a32` |
| AC-05.7, AC-05.8 | TEST-05.7, TEST-05.8 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-05.9 | TEST-05.9 | E | `tests/e2e/transactions.spec.ts` | PASS |
| AC-05.10, AC-05.11 | TEST-05.10, TEST-05.11 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-05.12 | TEST-05.12 | A | `tests/api/transactions.api.test.ts` | PASS; failing-first `f3b0a32` |
| AC-05.13 | TEST-05.13 | U, A | `tests/unit/allocation.rules.test.ts` and `tests/api/transactions.api.test.ts` | PASS at both levels |
| AC-05.14 | TEST-05.14 | U, A | `tests/unit/date.util.test.ts` and `tests/api/transactions.api.test.ts` | PASS at both levels; failing-first `676e90c` (API level; the unit test arrives with the helper it tests) |
| AC-05.15 | TEST-05.15 | E | `tests/e2e/transactions.spec.ts` | PASS; failing-first `676e90c` |
| AC-06.1, AC-06.2 | TEST-06.1, TEST-06.2 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-06.3 | TEST-06.3 | U, A | `tests/unit/allocation.rules.test.ts` and `tests/api/transactions.api.test.ts` | PASS at both levels; failing-first `ccac71a` |
| AC-06.4 | TEST-06.4 | A | `tests/api/transactions.api.test.ts` | PASS; failing-first `ccac71a` |
| AC-06.5, AC-06.6 | TEST-06.5, TEST-06.6 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-06.7 | TEST-06.7 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-06.8 | TEST-06.8 | E | `tests/e2e/transactions.spec.ts` | PASS |
| AC-06.9 | TEST-06.9 | A | `tests/api/transactions.api.test.ts` | PASS |
| AC-06.10 | TEST-06.10 | A | `tests/api/transactions.api.test.ts` | PASS; failing-first `ccac71a` |
| AC-06.11 | TEST-06.11 | U, A | `tests/unit/allocation.rules.test.ts` and `tests/api/transactions.api.test.ts` | PASS at both levels; failing-first `ccac71a` |
| AC-06.12 | TEST-06.12 | A | `tests/api/transactions.api.test.ts` | PASS; failing-first `676e90c` |
| AC-07.1 to AC-07.3 | TEST-07.1 to TEST-07.3 | A | `tests/api/transaction-history.api.test.ts` | PASS |
| AC-07.4 | TEST-07.4 | A | `tests/api/transaction-history.api.test.ts` | PASS; failing-first `4a8d6fe` (fails on the owner's 200 control, not on the missing route's 404) |
| AC-07.5 | TEST-07.5, TEST-07.7 | A | `tests/api/transaction-history.api.test.ts` | PASS |
| AC-07.6 | TEST-07.6, TEST-07.9 | E | `tests/e2e/transaction-history.spec.ts` | PASS |
| AC-07.7 | TEST-07.8 | A | `tests/api/transaction-history.api.test.ts` | PASS |
| AC-08.1, AC-08.2 | TEST-08.1 | A | `tests/api/summary.api.test.ts` | PASS |
| AC-08.3 | TEST-08.2, TEST-08.6 | U, A | `tests/unit/summary.engine.test.ts` and `tests/api/summary.api.test.ts` | PASS at both levels; failing-first `bb79797` |
| AC-08.4 | TEST-08.3 | A | `tests/api/summary.api.test.ts` | PASS |
| AC-08.5 | TEST-08.4 | A | `tests/api/summary.api.test.ts` | PASS |
| AC-08.6 | TEST-08.5 | A | `tests/api/summary.api.test.ts` | PASS |
| AC-08.7 | TEST-08.7 | E | `tests/e2e/summary.spec.ts` | PASS |
| AC-08.8 | TEST-08.8 | A | `tests/api/summary.api.test.ts` | PASS |
| AC-08.9 | TEST-08.9 | A | `tests/api/summary.api.test.ts` | PASS |

**Status by feature:** F-01 to F-08 are implemented, merged into `sprint-1-staging` (F-08 through PR #18) and released on `main` through the Sprint 1 release PR #20 (`bec5575`); F-07's TEST-07.4 passes, which completes F-01 AC-01.9. `sprint-2-staging` starts from that release. Lab 5 changes (from #22) target `sprint-2-staging` and reach `main` through the release pipeline (#27).

**Where results are recorded:** in each feature PR description (tested commit, counts, AC-to-test table, failing-test and implementation commits) and, from Lab 5 #24, in the CI run on that PR (test summary on the run page). Earlier per-feature output files are in git history (sprint README §5, DoD 1.1).

## 4. Sprint 2 verification results

Actual tests and results for each Sprint 2 feature, in the same form as §3. Automated test names start with their test ID, so each row can be found by searching the file for the ID. The tested commit and the CI run are recorded in the feature's PR description (DoD 1.1); until a feature merges its row stays "not yet".

### F-09 Account management (contract 1.0, Issue #57)

**Tested version:** branch `feature/F-09-account-management` from `sprint-2-staging` at `f388bea` (merge of PR #65). Failing-test commit `eafc03c`; implementation commits `8f7c80b` (server) and `f85f513` (Accounts screen), then the review-fix commit at this PR's head (recorded in the F-09 PR description per DoD 1.1). Commands on the tree with the review fix (Docker `app` container stopped, so E2E used this branch's server): lint and both type-checks clean, `npm test` 150 passed, 0 failed, 0 skipped (16 files), service-layer line coverage 98.84%, build succeeded, `npx playwright test` 23 passed, 0 failed, 0 skipped, 0 flaky. CI on `fa7231e` (before the review fix): run [45865562142](https://github.com/yakginmomo/pangtao/actions/runs/45865562142), all four checks passed.

**Failing-first.** At `eafc03c` the nine new API tests and the NFR-02 route-list test (TEST-01.7) failed on the pre-change code: the account requests returned 404 because `POST /accounts` and `PATCH /accounts/:id` did not exist. Two disclosures:

- The unit half of TEST-09.2 (`tests/unit/account.rules.test.ts`) was added with the implementation, because before it a unit test could only fail on a missing import; AC-09.2 is shown failing first through its API test.
- `eafc03c` spelled the new route-list entry `/api/v1/accounts`; the route table records the collection path as `/api/v1/accounts/` (as it does for the existing `GET`). The implementation commit corrects only that spelling; the expected access level (`USER`) and the method are unchanged.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-09.1 | TEST-09.1 | A | `tests/api/account-management.api.test.ts` | PASS |
| AC-09.2 | TEST-09.2 | U, A | `tests/unit/account.rules.test.ts` and `tests/api/account-management.api.test.ts` | PASS at both levels; failing-first `eafc03c` (API) |
| AC-09.3 | TEST-09.3, and the parallel-create test (untagged) | A | `tests/api/account-management.api.test.ts` | PASS; failing-first `eafc03c` |
| AC-09.4 | TEST-09.4 | A | `tests/api/account-management.api.test.ts` | PASS |
| AC-09.5 | TEST-09.5 | A | `tests/api/account-management.api.test.ts` | PASS; failing-first `eafc03c` |
| AC-09.6 | TEST-09.6 | A | `tests/api/account-management.api.test.ts` | PASS; failing-first `eafc03c` |
| AC-09.7 | TEST-09.7 | A | `tests/api/account-management.api.test.ts` | PASS |
| AC-09.8 | TEST-09.8; NFR-02 route list in TEST-01.7 | A | `tests/api/account-management.api.test.ts` and `tests/api/auth.api.test.ts` | PASS (TEST-09.8 opens with an owner control, so Bob's 404 is an ownership result) |
| AC-09.9 | TEST-09.9 | E | `tests/e2e/accounts.spec.ts` | PASS locally and in CI run 45865562142 (`fa7231e`) |
| AC-09.10 | TEST-09.10 | E | `tests/e2e/accounts.spec.ts` | PASS locally and in CI run 45865562142 (`fa7231e`) |

**Mutation checks (PR #66 review).** The failing-first commit only shows that the endpoint was missing (404). To show that each rule is enforced, the rule was disabled in the implementation, the matching test was run, and the file was restored from a saved copy. These runs are not commits.

| AC | Rule disabled | Test run | Result with the rule disabled |
|---|---|---|---|
| AC-09.2 | `superRefine` subtype check in `CreateAccountBodySchema` | TEST-09.2 (API) | FAIL: `expected 500 to be 400` for CASH with `CREDIT_CARD` (the database CHECK constraint rejects it, but as a server error) |
| AC-09.3 | Name check in `assertNameFree` and the unique-violation mapping | TEST-09.3 | FAIL: `expected 500 to be 409` |
| AC-09.3 | Only the unique-violation mapping (`mapDuplicateName`) | unit mapping test; the real PostgreSQL violation test | FAIL both: the Prisma error comes back unmapped |
| AC-09.5 | `.strict()` on `UpdateAccountBodySchema` | TEST-09.5 | FAIL: `expected 200 to be 400` for `{ name, colour }` |
| AC-09.6 | `isArchived` never written by `updateAccount` | TEST-09.6; TEST-09.7 | FAIL both: the archived flag is not set |
| AC-09.6 | Archived Payment source accepted (`checkPaymentAccounts`, F-05) | TEST-09.6 | FAIL: `expected 201 to be 400` |
| AC-09.6 | Archived line target accepted (`checkTargets`, F-05) | TEST-09.6 | FAIL: `expected 201 to be 400` |
| AC-09.6 | Opening balance accepted on an archived account (`opening-balance.service.ts`, F-04) | TEST-09.6 | FAIL: `expected 201 to be 400` |

The same mutation exposed a weak test. With only the unique-violation mapping disabled, the parallel-create test (two simultaneous creates) still passed, because the name check normally wins the race and returns the 409 itself, so that test does not prove the mapping. The mapping therefore moved into `account.rules.ts` as a pure function and is pinned by two deterministic tests: a unit test, and a test that takes the real error PostgreSQL raises for a duplicate `(user_id, name)` and passes it through the mapping. The mapping also now acts only on a violation whose target includes `name`; a unique violation on another key is returned unchanged. The parallel-create test stays as an end-to-end check, not as evidence for the mapping.

**Status:** **accepted** (updated 27 Nov 2026, Issue #78). F-09 merged into `sprint-2-staging` by PR #66 (`b0e8682`) and released to `main` in PR #71 (`0d66ae2`, tag `v0.2.0`), deployed as `pangtao-00011-28l`. The deploy run [45890385872](https://github.com/yakginmomo/pangtao/actions/runs/45890385872) on `0d66ae2` passed: 198 unit and API tests and 32 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: the Sprint 2 journey post-deploy checks PD2-8 to PD2-16 passed on `pangtao-00011-28l` (re-runs and deviations in the [release record](sprints/sprint-2/release-v0.2.0.md) §2.2–§2.3). Earlier status text is in git history.

### F-10 Loans (contract 1.0, Issue #60)

**Tested version:** branch `feature/F-10-loans` from `sprint-2-staging` at `b0e8682` (merge of PR #66). Failing-test commit `0d5a7fb`; implementation commits `bd4fb87` (matrix rows, `GET /loans`) and `838d5c6` (Loans screen and form groups). `npm run verify` on `838d5c6` (Docker `app` container stopped, so E2E used this branch's server): lint and both type-checks clean, 163 unit and API tests passed, 0 failed, 0 skipped (18 files), service-layer line coverage 98.90%, build succeeded, 25 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR.

**Failing-first.** At `0d5a7fb`, on the pre-change code, the new matrix rows failed with `INVALID_TARGET_ACCOUNT` where 201 (API) or no error (unit) was expected: TEST-10.1, 10.2, 10.3 (U and A), 10.4, 10.5, 10.7 and 10.8. The NFR-02 route list (TEST-01.7) failed because `GET /api/v1/loans/` was not declared. Three disclosures:

- TEST-10.6 (U and A) and the unit half of TEST-10.5 already passed at `0d5a7fb`. They assert that the card source, Loan Given sources, archived targets and the form-crossing rows stay rejected, and that the summary engine ignores loan lines (BR-08). Both held before F-10, so they are regression guards, not failing-first evidence.
- TEST-10.5 and TEST-10.8 failed at `0d5a7fb` in their setup (the first loan transaction was rejected), not on the summary or on `GET /loans`. The mutation checks below show that TEST-10.8 checks the overview itself.
- The E2E tests TEST-10.9 and TEST-10.10 were added with the screen in `838d5c6`, not before it. The DoD asks failing-first evidence for the rules (AC-10.1, 10.2, 10.3, 10.5, 10.8), which the API tests carry.

**Existing tests changed with the matrix (f-05 1.4, f-06 1.4).** In `bd4fb87`, the same commit as the matrix change:

- TEST-06.11 (API, `tests/api/transactions.api.test.ts`): the Credit Card target case is removed, as f-10 §2.4 lists; it is accepted borrowing and is asserted in TEST-10.3. The archived, self, Wallet and Dining cases stay; Wallet stays until F-11 (TEST-11.2).
- TEST-05.13 and TEST-06.11 (unit, `tests/unit/allocation.rules.test.ts`): these loop over every source and target type against an expected matrix. The expected matrix now also accepts Cash → Loan Given (Payment) and Cash ← Loan Given / Loan Taken (Receipt), as AC-05.13 and AC-06.11 v1.4 state. Every pair is still asserted, and every other pair is still rejected. f-10 §2.4 names only the API case; the unit tables are recorded here.

**Mutation checks.** Each rule in `loans.service.ts` was disabled, TEST-10.8 was run, and the file was restored from a saved copy. These runs are not commits.

| AC | Rule disabled | Result with the rule disabled |
|---|---|---|
| AC-10.8 | Archived accounts with a zero balance no longer left out | FAIL: `owedToMe.items` has 2 items, expected 1 (`Old loan` listed) |
| AC-10.8 | Total not summed (always 0) | FAIL: `expected +0 to be 150000` |
| AC-10.8 | Loan Given accounts also listed under `owedByMe` | FAIL: `owedByMe.items` has 4 items, expected 3 |

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-10.1 | TEST-10.1 | U, A | `tests/unit/loans.rules.test.ts`, `tests/api/loans.api.test.ts` | PASS; failing-first `0d5a7fb` |
| AC-10.2 | TEST-10.2 | U, A | `tests/unit/loans.rules.test.ts`, `tests/api/loans.api.test.ts` | PASS; failing-first `0d5a7fb` |
| AC-10.3 | TEST-10.3 | U, A | `tests/unit/loans.rules.test.ts`, `tests/api/loans.api.test.ts` | PASS; failing-first `0d5a7fb` |
| AC-10.4 | TEST-10.4 | A | `tests/api/loans.api.test.ts` | PASS |
| AC-10.5 | TEST-10.5 | U, A | `tests/unit/loans.rules.test.ts`, `tests/api/loans.api.test.ts` | PASS; API failing-first `0d5a7fb` (in setup); unit is a BR-08 regression guard |
| AC-10.6 | TEST-10.6 | U, A | `tests/unit/loans.rules.test.ts`, `tests/api/loans.api.test.ts` | PASS; regression guard (passed before F-10) |
| AC-10.7 | TEST-10.7 | A | `tests/api/loans.api.test.ts` | PASS |
| AC-10.8 | TEST-10.8; NFR-02 route list in TEST-01.7 | A | `tests/api/loans.api.test.ts`, `tests/api/auth.api.test.ts` | PASS; failing-first `0d5a7fb` (route list; TEST-10.8 in setup) and the mutation checks above |
| AC-10.9 | TEST-10.9 | E | `tests/e2e/loans.spec.ts` | PASS locally |
| AC-10.10 | TEST-10.10 | E | `tests/e2e/loans.spec.ts` | PASS locally |

TEST-10.9 needs "Alice with no loan accounts", but every seeded user owns a Credit Card (Loan Taken). The test archives that zero-balance card for the empty-state step, which `GET /loans` then leaves out (f-10 §1), and unarchives it afterwards.

**Status:** **accepted** (updated 27 Nov 2026, Issue #78). F-10 merged into `sprint-2-staging` by PR #67 (`92916f0`) and released to `main` in PR #71 (`0d66ae2`, tag `v0.2.0`), deployed as `pangtao-00011-28l`. The deploy run [45890385872](https://github.com/yakginmomo/pangtao/actions/runs/45890385872) on `0d66ae2` passed: 198 unit and API tests and 32 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: the Sprint 2 journey post-deploy checks PD2-8 to PD2-16 passed on `pangtao-00011-28l` (re-runs and deviations in the [release record](sprints/sprint-2/release-v0.2.0.md) §2.2–§2.3). Earlier status text is in git history.

### F-11 Transfers (contract 1.1, Issue #58)

**Tested version:** branch `feature/F-11-transfers` from `sprint-2-staging` at `92916f0` (merge of PR #67, F-10). Failing-test commit `0d4d17b`; implementation commit `3114e9d` (matrix rows); contract correction `8a40972` (f-11 1.1, traceability v2.2); form commit `5b1ceeb`. `npm run verify` on `5b1ceeb` (Docker `app` container stopped, so E2E used this branch's server): lint and both type-checks clean, 174 unit and API tests passed, 0 failed, 0 skipped (20 files), service-layer line coverage 98.90%, build succeeded, 26 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR.

**Failing-first.** At `0d4d17b`, on the pre-change code, a Cash target failed with `INVALID_TARGET_ACCOUNT` where 201 (API) or no error (unit) was expected: TEST-11.1, 11.2 (U and A), 11.3 and 11.4 (API). TEST-11.7's T−91 transfer returned `INVALID_TARGET_ACCOUNT` instead of `DATE_TOO_OLD`, because the target check runs before the date check. Three disclosures:

- TEST-11.5 (U and A), TEST-11.6 and the unit half of TEST-11.4 already passed at `0d4d17b`. They assert that the source itself, archived Cash targets, a card source with a Cash line and another user's account stay rejected, and that the engines agree on a ledger with transfers. These held before F-11, so they are regression guards, not failing-first evidence.
- The API half of TEST-11.4 failed at `0d4d17b` in its setup (the first transfer was rejected), not on the summary. A mutation check shows it checks the summary itself: with the summary query counting lines to Cash accounts as expense, TEST-11.4 fails (`income/expense` no longer match `3,000,000 / 120,000`). The file was restored from a saved copy; the run is not a commit.
- TEST-11.8 (E2E) was added with the form in `5b1ceeb`. Its first run exposed a contract error: f-11 1.0's Receive step moved 200.00 THB from Bank into Wallet, but its expected result needed the opposite direction. f-11 1.1 (`8a40972`) corrects the step before the test was committed; the expected balances are unchanged (Sprint 2 README §6).

**Existing tests changed with the matrix (f-05 1.4, f-06 1.4, f-11 1.1 §2.4).**

- In `3114e9d`: TEST-05.13 (API) loses its Wallet case, now accepted in TEST-11.1; TEST-06.11 (API) loses its Wallet case, now accepted in TEST-11.2. The unit pair tables of TEST-05.13 and TEST-06.11 now accept Cash → Cash on both forms; every pair is still asserted.
- In `5b1ceeb`: F-10 TEST-10.10's exact target-group lists end with **Transfer to** and **Transfer from**, as f-10 §2.2 specifies.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-11.1 | TEST-11.1 | U, A | `tests/unit/transfers.rules.test.ts`, `tests/api/transfers.api.test.ts` | PASS; failing-first `0d4d17b` |
| AC-11.2 | TEST-11.2 | U, A | `tests/unit/transfers.rules.test.ts`, `tests/api/transfers.api.test.ts` | PASS; failing-first `0d4d17b` |
| AC-11.3 | TEST-11.3 | A | `tests/api/transfers.api.test.ts` | PASS; failing-first `0d4d17b` |
| AC-11.4 | TEST-11.4 | U, A | `tests/unit/transfers.rules.test.ts`, `tests/api/transfers.api.test.ts` | PASS; API failing-first `0d4d17b` (in setup) and the mutation check above; unit is a regression guard |
| AC-11.5 | TEST-11.5 | U, A | `tests/unit/transfers.rules.test.ts`, `tests/api/transfers.api.test.ts` | PASS; regression guard (passed before F-11) |
| AC-11.6 | TEST-11.6 | A | `tests/api/transfers.api.test.ts` | PASS; regression guard (passed before F-11) |
| AC-11.7 | TEST-11.7 | A | `tests/api/transfers.api.test.ts` | PASS; failing-first `0d4d17b` |
| AC-11.8 | TEST-11.8 | E | `tests/e2e/transfers.spec.ts` | PASS locally (step as corrected in f-11 1.1) |

**Status:** **accepted** (updated 27 Nov 2026, Issue #78). F-11 merged into `sprint-2-staging` by PR #68 (`df027a3`) and released to `main` in PR #71 (`0d66ae2`, tag `v0.2.0`), deployed as `pangtao-00011-28l`. The deploy run [45890385872](https://github.com/yakginmomo/pangtao/actions/runs/45890385872) on `0d66ae2` passed: 198 unit and API tests and 32 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: the Sprint 2 journey post-deploy checks PD2-8 to PD2-16 passed on `pangtao-00011-28l` (re-runs and deviations in the [release record](sprints/sprint-2/release-v0.2.0.md) §2.2–§2.3). Earlier status text is in git history.

### F-12 Opening balance management (contract 1.1, Issue #59)

**Tested version:** branch `feature/F-12-opening-balance-management` from `sprint-2-staging` at `df027a3` (merge of PR #68, F-11). Failing-test commit `dcf8042`; implementation commits `3ef345b` (both endpoints) and `46e2d27` (Dashboard actions and dialogs); review defect red `5d60992`, green `ec3dde5` (below). `npm run verify` on `ec3dde5` (Docker `app` container stopped, so E2E used this branch's server): lint and both type-checks clean, 182 unit and API tests passed, 0 failed, 0 skipped (21 files), service-layer line coverage 98.99%, build succeeded, 27 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR.

**Failing-first.** At `dcf8042`, on the pre-change code, `PATCH /accounts/:id/opening-balance` and `POST /accounts/:id/opening-balance/void` did not exist, so every new API test failed with 404 where 200 or 400 was expected, and the NFR-02 route list (TEST-01.7) missed both routes. TEST-12.2, TEST-12.4 and TEST-12.6 open with an owner control that must return 200, so their expected 400 and 404 results cannot pass against a missing route. Two disclosures:

- A missing route shows the tests reach the endpoints, not that each rule is enforced, so the DoD's three rule ACs also have mutation checks below.
- TEST-12.7 (E2E) was added with the Dashboard actions in `46e2d27`, not before it. The DoD asks failing-first evidence for the rules (AC-12.1, 12.3, 12.5), which the API tests carry.

**Mutation checks.** Each rule in `opening-balance.service.ts` was replaced, the matching test was run, and the file was restored from a saved copy. These runs are not commits.

| AC | Rule replaced | Result |
|---|---|---|
| AC-12.1 | Correcting voids the opening balance and inserts a new row instead of updating it in place | TEST-12.1 FAIL: the returned transaction is not the original id |
| AC-12.3 | Removing deletes the row instead of voiding it (D-04) | TEST-12.3 FAIL: `No Transaction found` for the original id |
| AC-12.5 | The archived-account check skipped | TEST-12.5 FAIL: `expected 200 to be 400` |

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-12.1 | TEST-12.1 | A | `tests/api/opening-balance-management.api.test.ts` | PASS; failing-first `dcf8042` and the mutation check above |
| AC-12.2 | TEST-12.2 | A | `tests/api/opening-balance-management.api.test.ts` | PASS; failing-first `dcf8042` (owner control) |
| AC-12.3 | TEST-12.3 | A | `tests/api/opening-balance-management.api.test.ts` | PASS; failing-first `dcf8042` and the mutation check above |
| AC-12.4 | TEST-12.4 | A | `tests/api/opening-balance-management.api.test.ts` | PASS; failing-first `dcf8042` (owner control) |
| AC-12.5 | TEST-12.5 | A | `tests/api/opening-balance-management.api.test.ts` | PASS; failing-first `dcf8042` and the mutation check above |
| AC-12.6 | TEST-12.6; NFR-02 route list in TEST-01.7 | A | `tests/api/opening-balance-management.api.test.ts`, `tests/api/auth.api.test.ts` | PASS; failing-first `dcf8042` (owner control, route list) |
| AC-12.7 | TEST-12.7 | E | `tests/e2e/opening-balance-management.spec.ts` | PASS locally, including the PR #69 review case below |

The f-12 §5 DoD checks are the untagged tests "two parallel removes of the same opening balance give one 200 and one 404" and "the NFR-03 invariant holds after a corrected and a removed opening balance" in the same API file; both pass and both failed at `dcf8042`.

**PR #69 review defect (f-12 §2.2).** In the edit dialog, Save compared the raw amount text with the pre-filled `50000.00`, while the request compared parsed satang, so retyping the same amount as `50000` enabled Save and sent `PATCH {}` (400 and a banner). Red `5d60992`: TEST-12.7 types `50000`, `50,000.00` and `50000.0` and expects Save to stay disabled and no PATCH after Enter; it failed on `46e2d27` with Save enabled for `50000`. Green `ec3dde5`: "unchanged" compares the parsed amount and the date, disables Save and stops submit, so a request always names a changed field.

**F-13 PR #70 review defect (f-12 1.1).** With F-13, history and detail return voided rows and mark a transaction "Edited" when `updatedAt` is later than `createdAt`. The remove let Prisma's `@updatedAt` move `updated_at`, so a removed opening balance that was never corrected showed both "Voided on" and "Edited". Contract `9c9b9b1` (f-12 1.1, traceability v2.4); red `542c290`: TEST-12.3 failed with `expected 1795723472184 to be 1795723472178` on the `updatedAt` check; green `e2b78bc`: the remove writes the saved `updated_at`, as the F-13 void does. Fixed on the F-13 branch, after F-12 was merged.

**Status:** **accepted** (updated 27 Nov 2026, Issue #78). F-12 merged into `sprint-2-staging` by PR #69 (`ae7aa09`) and released to `main` in PR #71 (`0d66ae2`, tag `v0.2.0`), deployed as `pangtao-00011-28l`. The deploy run [45890385872](https://github.com/yakginmomo/pangtao/actions/runs/45890385872) on `0d66ae2` passed: 198 unit and API tests and 32 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: the Sprint 2 journey post-deploy checks PD2-8 to PD2-16 passed on `pangtao-00011-28l` (re-runs and deviations in the [release record](sprints/sprint-2/release-v0.2.0.md) §2.2–§2.3). Earlier status text is in git history.

### F-13 Edit and void transactions (contract 1.1, Issue #61)

**Tested version:** branch `feature/F-13-edit-void` from `sprint-2-staging` at `df027a3` (merge of PR #68, F-11), so edits are checked against the Sprint 2 matrix (F-10 and F-11 merged first). Contract revision `3567cdb` (f-13 1.1, f-07 1.3, traceability v2.3); failing-test commit `972b5df`; implementation commit `49a8d81`, where `npm run verify` passed (190 unit and API tests, 31 E2E). F-12 (PR #69) merged into `sprint-2-staging` meanwhile, and `40fc961` merges it into this branch (merged rather than rebased, so the commits above stay valid; conflicts only in the NFR-02 route list, System-Level SDS §3 and §5, and this section). `npm run verify` on `40fc961` (Docker `app` container stopped, so E2E used this branch's server): lint and both type-checks clean, 198 unit and API tests passed, 0 failed, 0 skipped (23 files), service-layer line coverage 98.71%, build succeeded, 32 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR. After the PR #70 review: the F-12 fix above (`9c9b9b1`, `542c290`, `e2b78bc`) and `617a8b7`, where the edit form's date picker keeps `min` at T−90 and still shows a saved older date. `npm run verify` on `617a8b7`: lint and both type-checks clean, 198 unit and API tests passed, 0 failed, 0 skipped (23 files), service-layer line coverage 98.71%, build succeeded, 32 E2E tests passed, 0 failed, 0 skipped.

**Failing-first.** At `972b5df`, on the pre-change code, every API test in `tests/api/edit-void.api.test.ts` failed because neither endpoint existed (404 where 200, 400, 403 or 409 was expected): TEST-13.1 to 13.8, plus the f-13 1.1 `updatedAt`/`createdAt` check and the malformed or unknown id check. TEST-13.3 and TEST-13.4 (unit) failed with `checkTransactionVersion is not a function`. TEST-01.7 failed because its route list expects both endpoints. All five E2E tests failed with the Edit and Void controls missing. Three disclosures:

- TEST-13.9 (unit) already passed at `972b5df`: the balance engine skipped voided rows and read whatever lines are stored before F-13, so it is a regression guard. The API half of TEST-13.9 failed in its setup (the edit returned 404), not on the invariant.
- In TEST-13.8, Bob's 404 matched at `972b5df` only because the route was missing; the test failed on the Administrator's expected 403. At `49a8d81` the 404 comes from the ownership check.
- TEST-13.10 changed in `49a8d81`: at 360 px the line input is below the fold, so the test now scrolls it into view before checking it is in the viewport. The no-horizontal-overflow check is unchanged.

**Existing tests changed with the history query (f-07 1.2, 1.3; f-13 §2.4).** In `49a8d81`, as listed in f-13 §2.4: TEST-07.1 (`total: 5`, the voided payment first with `voidedAt` set), TEST-07.2 (`total: 5`, items card charge and salary), TEST-07.3 (`voidedAt: null`; `ITEM_KEYS` gains `voidedAt`, `createdAt` and `updatedAt`), the past-the-end page (`total: 5`), the renamed "a voided transaction is returned by id, marked as voided (f-07 1.2)", and the index test's `EXPLAIN` without the voided filter (still `transactions_user_id_txn_date_created_at_idx`). The F-05 and F-06 tests pass unchanged on the shared validator.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-13.1 | TEST-13.1 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.2 | TEST-13.2 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.3 | TEST-13.3 | U, A | `tests/unit/edit-void.rules.test.ts`, `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.4 | TEST-13.4 | U, A | `tests/unit/edit-void.rules.test.ts`, `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.5 | TEST-13.5 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.6 | TEST-13.6 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.7 | TEST-13.7 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` |
| AC-13.8 | TEST-13.8 | A | `tests/api/edit-void.api.test.ts` | PASS; failing-first `972b5df` (on the Administrator case) |
| AC-13.9 | TEST-13.9 | U, A | `tests/unit/edit-void.rules.test.ts`, `tests/api/edit-void.api.test.ts` | PASS; API failing-first `972b5df` (in setup); unit is a regression guard |
| AC-13.10 | TEST-13.10 | E | `tests/e2e/edit-void.spec.ts` | PASS locally; failing-first `972b5df` |

**Status:** **accepted** (updated 27 Nov 2026, Issue #78). F-13 merged into `sprint-2-staging` by PR #70 (`a05a0fb`) and released to `main` in PR #71 (`0d66ae2`, tag `v0.2.0`), deployed as `pangtao-00011-28l`. The deploy run [45890385872](https://github.com/yakginmomo/pangtao/actions/runs/45890385872) on `0d66ae2` passed: 198 unit and API tests and 32 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: the Sprint 2 journey post-deploy checks PD2-8 to PD2-16 passed on `pangtao-00011-28l` (re-runs and deviations in the [release record](sprints/sprint-2/release-v0.2.0.md) §2.2–§2.3). Earlier status text is in git history.

## 5. Sprint 3 verification results

### F-16 Category summary and monthly report (contract 1.0, Issue #76)

**Tested version:** branch `feature/F-16-category-monthly-report` from `sprint-3-staging` (`aa5230a`). Failing-test commit `dc7affc`; implementation commit `a9fc31e`; mobile-header fix `3c1fa90`. `npm run verify` on `3c1fa90`: lint and both type-checks clean, 240 unit and API tests passed, 0 failed, 0 skipped (29 files), service-layer line coverage 98.75% (`summary.engine.ts` 100%, `summary.service.ts` 100%), build succeeded, 44 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR.

**Failing-first.** At `dc7affc`, on the pre-change code:
- All seven API tests in `tests/api/reports.api.test.ts` failed: the two routes did not exist, so each request returned 404 instead of 200.
- The three unit tests in `tests/unit/reports.test.ts` failed against stubs for `computeShares`, `computeExpenseByAccount` and `currentYear`.
- `TEST-01.7` in `tests/api/auth.api.test.ts` failed, because the two routes were not declared.
- All three `TEST-16.8` E2E tests in `tests/e2e/reports.spec.ts` failed, because there was no Reports screen.

**Test corrections after RED.** Neither correction weakens an assertion:
- The F-08 helper in `reports.api.test.ts` compares `income`, `expense` and `net` only, because F-08 also returns `from` and `to`.
- `TEST-16.8` expects the Dashboard after saving a new Payment, as f-05 §1 step 6 specifies, not the detail page.

**Existing tests.** The F-08 tests (`tests/api/summary.api.test.ts`, `tests/unit/summary.engine.test.ts`) did not change and pass. The F-08 query now uses the shared counted-lines fragment instead of a copy. `TEST-01.7` lists both new routes.

**Regression found and fixed.** On `a9fc31e`, the seventh nav link ("Reports") made the header wrap onto an extra line at 360 px. That pushed the Dashboard's third section out of view, and the existing `TEST-03.6` in `tests/e2e/dashboard.spec.ts` failed. Fixed in `3c1fa90`: nav links use narrower side padding below 640 px. `TEST-03.6` is unchanged and passes. The header was later rebuilt in PR #90 (`3be1470`): below 1100 px the links, the user and Log out move into a panel that a Menu button opens, so the bar stays one row. `TEST-03.6` still passes unchanged.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-16.1 | TEST-16.1 | A | `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.2 | TEST-16.2 | A | `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.3 | TEST-16.3 | U, A | `tests/unit/reports.test.ts`, `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.4 | TEST-16.4 | A | `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.5 | TEST-16.5 | U, A | `tests/unit/reports.test.ts`, `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.6 | TEST-16.6; NFR-02 route list in TEST-01.7 | A | `tests/api/reports.api.test.ts`, `tests/api/auth.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.7 | TEST-16.7 | U, A | `tests/unit/reports.test.ts`, `tests/api/reports.api.test.ts` | PASS; failing-first `dc7affc` |
| AC-16.8 | TEST-16.8 | E | `tests/e2e/reports.spec.ts` | PASS locally; failing-first `dc7affc` |

**Status:** **tested** (9 Dec 2026). PR #87 merged into `sprint-3-staging` as `4f00076`, with CI passing on the PR head `d269c3c`.

### F-14 Search and filter history (contract 1.0, Issue #74)

**Tested version:** branch `feature/F-14-search-filter` from `sprint-3-staging` (`b26051c`). Failing-test commit `f989915`; implementation commit `0e26df9`; review-defect failing-test commit `7792656` and fix commit `04e76b8`. `npm run verify` on `04e76b8`: lint and both type-checks clean, 230 unit and API tests passed, 0 failed, 0 skipped (27 files), service-layer line coverage 98.63%, build succeeded, 41 E2E tests passed, 0 failed, 0 skipped. (On `0e26df9`, before the review: 227 unit and API, 38 E2E, 0 failed, 0 skipped.) CI runs on the PR.

**Failing-first.** At `f989915`, on the pre-change code, all eight API tests in `tests/api/search-filter.api.test.ts` failed: `TEST-14.1` to `14.6` received 400 instead of 200 (the strict F-15 schema rejected the new parameters as unknown), `TEST-14.7` received `Unknown field: from` instead of a validation of `from`, and `TEST-14.8` received 400 instead of 404. In `tests/unit/search-filter.test.ts`, `TEST-14.4` U failed on `escapeLikePattern` (a stub returning its input) and the schema case accepting every filter failed; the thirteen `TEST-14.7` U parameter cases already passed, because the strict schema rejected those parameters as unknown. All three `TEST-14.9` E2E tests in `tests/e2e/search-filter.spec.ts` failed (no filter panel).

**Existing tests changed.** None changed. The F-07 index test in `tests/api/transaction-history.api.test.ts` gains, in `0e26df9`, an `EXPLAIN` of a filtered page built by `buildHistoryWhere` (date range, account, text and amount range) that still starts from `transactions_user_id_txn_date_created_at_idx` (f-14 §5). A category filter that matches only a few lines is planned from `allocation_lines` instead, which is cheaper; F-18 times both against NFR-07. The NFR-02 route list is unchanged (no new route).

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-14.1 | TEST-14.1 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.2 | TEST-14.2 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.3 | TEST-14.3 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.4 | TEST-14.4 | U, A | `tests/unit/search-filter.test.ts`, `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.5 | TEST-14.5 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.6 | TEST-14.6 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.7 | TEST-14.7 | U, A | `tests/unit/search-filter.test.ts`, `tests/api/search-filter.api.test.ts` | PASS; API failing-first `f989915` |
| AC-14.8 | TEST-14.8 | A | `tests/api/search-filter.api.test.ts` | PASS; failing-first `f989915` |
| AC-14.9 | TEST-14.9 | U, E | `tests/unit/history-filters.test.ts`, `tests/e2e/search-filter.spec.ts` | PASS locally; failing-first `f989915`, review defects `7792656` |

**Review defects (PR #86, changes requested by the reviewer).** Fixed failing-first: RED `7792656`, GREEN `04e76b8`. At `7792656`, the three unit tests in `tests/unit/history-filters.test.ts` and three new `TEST-14.9` E2E tests failed on assertions, and the three earlier `TEST-14.9` E2E tests still passed:
- A URL amount of 17 or more digits made the chip formatter throw (`formatSatang` needs a safe integer), which blanked the page. Chips now format URL amounts with BigInt, and the inline error says the amount is above the maximum.
- A 404 dropped both `accountId` and `categoryId`. Only the filter account whose id is not in the User's accounts is now cleared (f-14 §2.2 "clears that filter"). The E2E test stopped at this URL check at `7792656`, so its reload step, which checks that the notice does not return, ran only from `04e76b8`.
- `favorite=false` had no chip, so the page did not count it as filtered.
- An error loading the accounts left the filter selects silently empty. A banner with Retry now shows.

**Status:** **tested** (9 Dec 2026). PR #86 merged into `sprint-3-staging` as `aa5230a`, with CI passing on the PR head `d79481c`.

### F-15 Favorites and duplicate (contract 1.0, Issue #73)

**Tested version:** branch `feature/F-15-favorites-duplicate` from `sprint-3-staging` (`e007832`). Failing-test commit `1764d74`; backend implementation commit `84d41bd`; frontend implementation commit `fee71b1`. `npm run verify` on `fee71b1`: lint and both type-checks clean, 204 unit and API tests passed, 0 failed, 0 skipped (24 files), service-layer line coverage 98.54%, build succeeded, 35 E2E tests passed, 0 failed, 0 skipped. CI runs on the PR.

**Failing-first.** At `1764d74`, on the pre-change code, all six API tests in `tests/api/favorites.api.test.ts` failed (`TEST-15.1`, `15.2`, `15.4`, `15.5`, `15.7` received 404 from the missing `PATCH /api/v1/transactions/:id/favorite` route; `TEST-15.3` received 200 instead of 400 on `GET /transactions?favorite=yes`), and `TEST-01.7` in `tests/api/auth.api.test.ts` failed because `PATCH /api/v1/transactions/:id/favorite` was not declared.

**Existing tests changed with the history query (f-07 1.4, f-15 §2.4).** In `84d41bd`: `ITEM_KEYS` in `tests/api/transaction-history.api.test.ts` gains `isFavorite`, and `TEST-07.1` and `TEST-07.3` assert `isFavorite: false` on the demo ledger. No other F-07, F-05 or F-06 test changed.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-15.1 | TEST-15.1 | A | `tests/api/favorites.api.test.ts` | PASS; failing-first `1764d74` |
| AC-15.2 | TEST-15.2 | A | `tests/api/favorites.api.test.ts` | PASS; failing-first `1764d74` |
| AC-15.3 | TEST-15.3 | A | `tests/api/favorites.api.test.ts` | PASS; failing-first `1764d74` |
| AC-15.4 | TEST-15.4 | A | `tests/api/favorites.api.test.ts` | PASS; failing-first `1764d74` |
| AC-15.5 | TEST-15.5; NFR-02 route list in TEST-01.7 | A | `tests/api/favorites.api.test.ts`, `tests/api/auth.api.test.ts` | PASS; failing-first `1764d74` |
| AC-15.6 | TEST-15.6 | E | `tests/e2e/favorites-duplicate.spec.ts` | PASS locally |
| AC-15.7 | TEST-15.7 | A, E | `tests/api/favorites.api.test.ts`, `tests/e2e/favorites-duplicate.spec.ts` | PASS; API failing-first `1764d74` |
| AC-15.8 | TEST-15.8 | E | `tests/e2e/favorites-duplicate.spec.ts` | PASS locally |
| AC-15.9 | TEST-15.9 | E | `tests/e2e/favorites-duplicate.spec.ts` | PASS locally |

**Status:** **accepted** (updated 27 Nov 2026, Issue #79). F-15 merged into `sprint-3-staging` by PR #81 (`49018bc`) and released to `main` in PR #84 (`b023708`, tag `v0.3.0`), deployed as `pangtao-00012-29s`. The deploy run [45948980771](https://github.com/yakginmomo/pangtao/actions/runs/45948980771) on `b023708` passed: 204 unit and API tests and 35 E2E tests, 0 failed, 0 skipped. **Accepted** on 27 Nov 2026: post-deploy checks PD3-1 to PD3-11 (Sprint 3 journey steps 2, 5 and 6 and persistence) passed on `pangtao-00012-29s` (re-run and deviations in the [release record](sprints/sprint-3/release-v0.3.0.md) §2.2–§2.3). Earlier status text is in git history.

### F-17 Administrator creates a user (contract 1.0, Issue #75)

**Tested version:** branch `feature/F-17-admin-create-user` from `sprint-3-staging` (`aa5230a`). Failing-test commit `447a2d2`; implementation commit `dd57d18`; preflight review fixes RED `95d464c`, GREEN `1e8991e`; merge of `sprint-3-staging` (`4f00076`, with F-16) as `2926e7c`. `npm run verify` on `2926e7c`: lint and both type-checks clean, 260 unit and API tests passed, 0 failed, 0 skipped (31 files), service-layer line coverage 98.54%, build succeeded, 48 E2E tests passed, 0 failed, 0 skipped. CI runs on PR #88.

**Failing-first.** At `447a2d2`, on the pre-change code:
- All six API tests in `tests/api/admin-create-user.api.test.ts` failed: `POST /admin/users` did not exist, so each request returned 404 instead of 201, 400 or 403.
- Ten of the twelve unit tests in `tests/unit/admin-create-user.test.ts` failed against stubs for `CreateUserSchema` (accepts any body unchanged) and `mapDuplicateEmail` (returns every error unchanged). The missing-email case and the boundary case passed against the stub.
- `TEST-01.7` in `tests/api/auth.api.test.ts` failed, because the route was not declared.
- All four E2E tests in `tests/e2e/admin-create-user.spec.ts` failed, because there was no Create user button.

**Preflight review fixes.** At `95d464c`, `TEST-17.7` failed: the dialog accepted `erin@example.c`, which the server's email check rejects, so no inline error appeared. Fixed in `1e8991e`, where the dialog uses the same email pattern as the server. The same commit adds the two API tests described below and drops an unrelated re-indent of the Dashboard's opening-balance block.

**Race guard and order of checks.** The two parallel requests in `TEST-17.3` do not reliably reach the unique index at the same moment: with the P2002 mapping removed, the test still passed in three runs. Two extra API tests in `tests/api/admin-create-user.api.test.ts` prove the guard directly: "a unique-index violation on the insert … is 409 EMAIL_EXISTS, never a 500" (returns 500 with the mapping removed) and "an existing email is refused by the check, before any insert is attempted" (sees an insert with the check removed). The unit test "a unique violation on users.email maps to 409 EMAIL_EXISTS" covers the mapping itself.

**Existing tests.** The F-02 tests (`tests/api/admin.api.test.ts`, `tests/e2e/admin-users.spec.ts`) did not change and pass. The Users screen now loads its list through TanStack Query (`adminUsersQueryKey`), which create and enable/disable both invalidate; enable/disable now also returns to `/login` on a 401. The Dashboard shows a "no accounts" card linking to Accounts for any User with no accounts (f-17 §1 step 4). `TEST-01.7` lists the new route.

| AC | TEST | Level | Test file | Result |
|---|---|---|---|---|
| AC-17.1 | TEST-17.1 | A | `tests/api/admin-create-user.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.2 | TEST-17.2 | A | `tests/api/admin-create-user.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.3 | TEST-17.3 | U, A | `tests/unit/admin-create-user.test.ts`, `tests/api/admin-create-user.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.4 | TEST-17.4 | U, A | `tests/unit/admin-create-user.test.ts`, `tests/api/admin-create-user.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.5 | TEST-17.5; NFR-02 route list in TEST-01.7 | A | `tests/api/admin-create-user.api.test.ts`, `tests/api/auth.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.6 | TEST-17.6 | A | `tests/api/admin-create-user.api.test.ts` | PASS; failing-first `447a2d2` |
| AC-17.7 | TEST-17.7 | E | `tests/e2e/admin-create-user.spec.ts` | PASS locally; failing-first `447a2d2`, `95d464c` |

**Status:** **tested** (9 Dec 2026). PR #88 merged into `sprint-3-staging` as `9843f41`, with CI passing on the PR head `8b05388`.

### F-18 Product hardening (contract 1.0, Issue #77)

**Tested version:** branch `feature/F-18-hardening` from `sprint-3-staging` (`9843f41`, F-14 to F-17 merged).
- **Commits:** tooling `3748af1`; failing tests `dd1fb4e` (RED); fixes `fea7b24` (GREEN); more passing tests, `5e36452` (Login 500), `d8d3d5e` (detail not-found) and `1cc7bf1` (PR #89 review: dialog box check, aborted read and write, Edit save 500, every field check); review nits `1c7cefe`.
- **`npm run verify` on `1c7cefe`:** lint and both type-checks clean; 266 unit and API tests passed, 0 failed, 0 skipped (32 files); service-layer line coverage 98.53%; build succeeded; 76 E2E tests passed, 0 failed, 0 skipped. Earlier runs on this branch also passed: 70 E2E on `fea7b24`, 72 on `d8d3d5e`.
- Checked by Supichaya on 9 Dec 2026.

**NFR-07 (AC-18.1).** On `3748af1`, `npm run perf:nfr07` measured the production image against the 10,000-transaction performance ledger. Every p95 was at most 64.6 ms against the 500 ms target. The full table, the machine and the method are in [nfr-07-timing.md](sprints/sprint-3/evidence/f-18/nfr-07-timing.md). No endpoint missed the target, so no index was added: no migration and no System-Level SDS §2 change. The release run on `37b4793` (`v1.0.0`), on 10 Dec 2026 on another machine, also passed: every p95 was at most 15.0 ms, and the script exited with 0. The table is in the same file. Still open: the deployed spot check on the `v1.0.0` revision `pangtao-00014-jsk`, which f-18 §1 records separately from AC-18.1.

**NFR-08 checklist (f-18 §2.2).** Every cell is checked by an automated E2E test in `tests/e2e/usability.spec.ts` at 360 × 740, unless another file is named. No cell needed a manual check. Key to the test names:
- **S:** the per-screen sweep, "`<screen>`: loading, error banner with Retry, 360 px and 401 → /login".
- **Em:** "a user with no data sees the empty state…".
- **D:** "Login and Not permitted, and every dialog, fit 360 px". A `position: fixed` dialog never adds to the page's `scrollWidth`, so each modal (opening balance, remove opening balance, void, Create user, disable user) is also checked directly: its box must lie inside 0–360 px and its content must not scroll sideways. The inline forms and panels are covered by the page check.
- **F:** "Login, transaction, account, filter and Create user forms…". For the transaction form it checks the total, the line amount and a future date, and that no POST is sent.
- **F2:** "opening-balance date, Reports range and year, and Create user name and password show a message before any request". It asserts that no write request is sent.
- **S3-NN:** the defect tests below.

| Screen | Loading | Empty | Error + Retry | Field validation | 360 px | 401 → /login |
|---|---|---|---|---|---|---|
| Login | — | — | E: banner on a wrong password (`auth.spec.ts`); a 500 keeps the input and Submit retries (TEST-18.5): PASS | E (F): PASS | E (D): PASS | — |
| Dashboard | E (S): PASS | E (Em, F-17 no-accounts card): PASS | E (S): PASS | E (S3-01: amount, date; F2: date): PASS after fix | E (S, Em, D: opening and remove dialogs): PASS | E (S): PASS |
| Accounts | E (S): PASS | E (Em: "No accounts of this type." with New account): PASS | E (S): PASS | E (F: name; S3-02: name, type, subtype): PASS after fix | E (S, Em, D: archive dialog, new-account form): PASS | E (S): PASS |
| Transactions (with filters) | E (S): PASS | E (Em: no rows; `search-filter.spec.ts`: no matches): PASS | E (S): PASS | E (F: filters): PASS | E (S, Em, D: open filter panel): PASS | E (S): PASS |
| Transaction detail | E (S): PASS | — (not-found message: "Transaction detail for an id that does not exist…"): PASS | E (S): PASS | — | E (S, D: void dialog): PASS | E (S): PASS |
| New / Edit / Duplicate | E (S, three screens): PASS | E (Em: New with no accounts): PASS | E (S; TEST-18.5: New save 500 and aborted save, Edit save 500): PASS | E (F: total, line amount, date): PASS | E (S, Em): PASS | E (S; submit with an expired session in TEST-18.5): PASS |
| Favorites | E (S): PASS | E (Em): PASS | E (S): PASS | — | E (S, Em): PASS | E (S): PASS |
| Summary | E (S): PASS | E (Em: the 0.00 ฿ zero state, f-08 §2.2): PASS | E (S): PASS | E (S3-03: range): PASS after fix | E (S, Em): PASS | E (S): PASS |
| Reports | E (S): PASS | E (Em: both sections): PASS | E (S: both sections): PASS | E (F2: range, year; S3-04): PASS after fix | E (S, Em): PASS | E (S): PASS |
| Loans | E (S): PASS | E (Em: link to Accounts): PASS | E (S): PASS | — | E (S, Em): PASS | E (S): PASS |
| Users (+ Create user) | E (S): PASS | — | E (S): PASS | E (F: email; F2: name, password): PASS | E (S, D: create and disable dialogs): PASS | E (S: through a write, since the guard keeps the Administrator on Users): PASS |
| Not permitted | — | — | — | — | E (D): PASS | — |

**Failure handling (AC-18.5).**
- **E:** in `tests/e2e/usability.spec.ts`:
  - a Payment whose save answers 500 keeps all seven fields and saves exactly once on retry;
  - a Payment whose save is aborted (network failure) keeps the fields, saves nothing, and saves once on retry;
  - an Edit whose save (PATCH) answers 500 keeps the change, alters nothing, and saves once on retry;
  - a read whose request is aborted (the history list) shows the error banner, and Retry recovers;
  - a double click on Save sends one POST;
  - an expired session on submit redirects to `/login` and saves nothing;
  - a Login that answers 500 keeps the input.
- **A:** `tests/api/hardening.api.test.ts` forces an unexpected service error on each of the six Sprint 3 routes: GET `/transactions` with filters, GET `/transactions?favorite=true`, PATCH `/transactions/:id/favorite`, GET `/summary/categories`, GET `/summary/monthly` and POST `/admin/users`. Each returns the generic 500 `INTERNAL_ERROR` body with `X-Request-Id`, and no SQL, table name, path or stack.

**Defects found and fixed.** Failing-first: at `dd1fb4e`, each test below failed on its assertion. Each passes at `fea7b24`.

| ID | Severity | Where | Failure | Test | RED | GREEN |
|---|---|---|---|---|---|---|
| S3-01 | Minor | Opening-balance dialog (Dashboard) | A server `VALIDATION_ERROR` showed as a generic banner, not on the field it names; Date was never marked invalid | "S3-01: opening balance dialog…" | `dd1fb4e` | `fea7b24` |
| S3-02 | Minor | Accounts: New account and rename | Every server validation error showed "Request validation failed" under Name, whatever field it named | "S3-02: New account and rename…" | `dd1fb4e` | `fea7b24` |
| S3-03 | Minor | Summary range | A server `VALIDATION_ERROR` on `from` or `to` showed as a banner with Retry, which cannot fix it, not on the range | "S3-03: Summary range…" | `dd1fb4e` | `fea7b24` |
| S3-04 | Minor | Reports range and year | The same as S3-03, for `from`, `to` and `year` | "S3-04: Reports range and year…" | `dd1fb4e` | `fea7b24` |

All four are minor: the client checks the same rules first, so a user only meets them if the client and server rules drift apart. The fix adds a shared `validationIssues()` in `web/src/api/http.ts`, and no API response changes.

**NFR-03 and NFR-02.** The invariant over the performance ledger holds, with a difference of 0 satang and SQL balances equal to the engine on all 11 accounts ([evidence](sprints/sprint-3/evidence/f-18/nfr-07-timing.md)). The NFR-02 route-list test, TEST-01.7, passes with every Sprint 3 route.

| AC | TEST | Level | Test file or script | Result |
|---|---|---|---|---|
| AC-18.1 | TEST-18.1 | Measurement | `scripts/perf/nfr-07.mjs` (`npm run perf:nfr07`) | PASS on `3748af1` (p95 ≤ 64.6 ms) and on the release commit `37b4793`, `v1.0.0` (p95 ≤ 15.0 ms). The deployed spot check on `pangtao-00014-jsk` (recorded separately, f-18 §1) is not run yet |
| AC-18.2 | TEST-18.2 | E | `tests/e2e/usability.spec.ts` | PASS (checklist above) |
| AC-18.3 | TEST-18.3 | E | `tests/e2e/usability.spec.ts` | PASS; failing-first `dd1fb4e` (S3-01 to S3-04) |
| AC-18.4 | TEST-18.4 | E | `tests/e2e/usability.spec.ts` | PASS |
| AC-18.5 | TEST-18.5 | E, A | `tests/e2e/usability.spec.ts`, `tests/api/hardening.api.test.ts` | PASS |
| AC-18.6 | TEST-18.6 | U, A, E, M | `npm run verify`, CI on the release PR, `npm run perf:invariant`, Sprint 1 to 3 journeys | Partly run. On the release commit `37b4793` (`v1.0.0`): `npm run verify` PASS (266 unit and API tests in 32 files and 81 E2E tests, all with 0 failed and 0 skipped; service-layer line coverage 98.54%; the NFR-02 route list, TEST-01.7, is in the suite) and the invariant PASS (difference 0 satang). CI on release PR #93 passed on its head `298ada0`. Not run yet: the Sprint 1, 2 and 3 journeys on the deployed revision `pangtao-00014-jsk`. |

**Status:** **implemented** (9 Dec 2026). AC-18.1 to AC-18.5 are **tested**: PR #89 merged into `sprint-3-staging` as `09254c3`, with CI passing on the PR head `4dad3bb`. AC-18.6 is partly run: on the `v1.0.0` release commit `37b4793` (10 Dec 2026), the full suite and the invariant pass, but the three journeys have not yet been run on its deployed revision `pangtao-00014-jsk`. So by Sprint 3 README §7.1 (lowest AC status), F-18 is reported as implemented until AC-18.6 passes.

**After the merge.** PR #90 (UI polish, `fix/polish`) merged as `3be1470`, with CI passing on its head `8063609`. `3be1470` has the same tree as `8063609`, where `npm run verify` reported lint and both type-checks clean, 266 unit and API tests passed (32 files), service-layer line coverage 98.54%, build succeeded and 81 E2E tests passed, all with 0 failed and 0 skipped. The five extra E2E tests are the new `tests/e2e/navigation.spec.ts`. PR #90 changes only the web app and the E2E tests; the F-18 tests above pass on it unchanged. Release PR #91 (`sprint-3-staging` → `main`) then merged as `05e1ce4`, with CI passing on its head `78eda85`. `78eda85` merges `main` into staging and has the same code as `3be1470`. Deploy run [48334383657](https://github.com/yakginmomo/pangtao/actions/runs/48334383657) on `05e1ce4` succeeded: its four test jobs passed, and revision `pangtao-00013-zl9` serves 100% of traffic. Release PR #93 then merged as `37b4793`, tagged `v1.0.0`, with CI passing on its head `298ada0`. Outside `docs/`, `37b4793` has the same code as `05e1ce4`. Deploy run [48342362681](https://github.com/yakginmomo/pangtao/actions/runs/48342362681) on `37b4793` succeeded: its four test jobs passed, it deployed revision `pangtao-00014-jsk`, and the smoke test passed `/` and `/api/v1/health` (the login check was skipped because no smoke credentials are configured).
