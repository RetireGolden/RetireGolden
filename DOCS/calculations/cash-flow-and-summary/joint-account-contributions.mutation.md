# Mutation receipt: joint-account-contributions

Executed 2026-09-28 on branch `claude/people-order-and-scenarios` at base `da378d9b` (no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `6567821b` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `7f6fdfc5` (branch `claude/scrub-local-paths`; no pull request is open yet), and re-executed 2026-09-30 against RetireGolden base `afdfdb53` (branch `claude/scrub-local-paths`; no pull request is open yet), and re-executed 2026-12-28 against RetireGolden base `c8c82b55` (branch `claude/project-thread-o6j8od`; pull request to follow), and re-executed 2026-12-28 against RetireGolden base `c1665659` (branch `claude/project-thread-o6j8od`, pull request #923) in `packages/engine`.

## Mutation applied to `packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts`

```diff
diff --git a/packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts b/packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts
index 61d109ae..555e1eac 100644
--- a/packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts
+++ b/packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts
@@ -419,3 +419,3 @@
       }
-    } else if (joint ? householdWages <= 0 : (input.wagesByPerson.get(ownerId) ?? 0) <= 0) {
+    } else if ((input.wagesByPerson.get(ownerId) ?? 0) <= 0) {
       desired = 0
```

Test the wages of the person the joint account resolves to (the first-listed person when the account names none), the rule before the decision. Pat, listed first, earns nothing, so the joint account takes nothing and the evidence fails on every year's balance.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/projection/peopleNamed.evidence.test.ts
```

## Captured failing output

The merge of claude/ss-review-fixes into the catalog-evidence branch moved the lines these receipts quote; the mutations are unchanged. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed for the Roth IRA income limit (`irc-408A-c-3-roth-contribution-agi-phase-out`), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #923 (the Roth IRA income limit: the 219(c) earlier-request-first hold on a spouse, no income limit in the first projected year, and the check of each settled year on its own modified AGI), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

```
 RUN  v5.1.2 packages/engine

 ❯ src/projection/peopleNamed.evidence.test.ts (10 tests | 2 failed) 263ms
   ❯ joint-account-contributions — When a jointly owned account takes contributions (3)
     × keeps contributing while the household has wages, after Pat, listed first, has stopped earning and died 24ms
     × gives the same contributions with the people listed the other way round 33ms

 Test Files  1 failed (1)
      Tests  2 failed | 8 passed (10)



⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/projection/peopleNamed.evidence.test.ts > joint-account-contributions — When a jointly owned account takes contributions > keeps contributing while the household has wages, after Pat, listed first, has stopped earning and died
AssertionError: Joint balance, end of 2026: actual 0: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ src/projection/peopleNamed.evidence.test.ts:225:102


⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/projection/peopleNamed.evidence.test.ts > joint-account-contributions — When a jointly owned account takes contributions > gives the same contributions with the people listed the other way round
AssertionError: expected [ 6000, 12000, 18000, 24000, …(31) ] to deeply equal [ +0, +0, +0, +0, +0, +0, +0, …(28) ]

- Expected
+ Received

  [
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
-   0,
+   6000,
+   12000,
+   18000,
+   24000,
+   30000,
+   36000,
+   42000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
+   48000,
  ]

 ❯ src/projection/peopleNamed.evidence.test.ts:230:67
    228|
    229|     it('gives the same contributions with the people listed the other …
    230|       expect(run(reversed(plan)).map((y) => y.balances['joint'])).toEq…
       |                                                                   ^
    231|     })
    232|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
```

## Revert

The original bytes of `packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts` were written back and compared byte for byte in the harness, and `git diff --quiet -- packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts` then exited 0, confirming no production change remained. Re-ran the named command after restoration: the suite returned to its baseline state, green (exit 0).
