# Mutation receipt: spending-phase-person

Executed 2026-09-28 on branch `claude/people-order-and-scenarios` at base `da378d9b` (no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `df5da329` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `6567821b` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `015a4b64` (branch `claude/2027-rollover`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `c74ae372` (branch `claude/ss-analysis-earnings-test`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `7bcf555a` (branch `claude/scrub-local-paths`; no pull request is open yet), and re-executed 2026-09-30 against RetireGolden base `afdfdb53` (branch `claude/scrub-local-paths`; no pull request is open yet), and re-executed 2026-11-03 against RetireGolden base `19d0bdf1` (branch `fix/nj-qcd-projected-pool`; no pull request is open yet), and re-executed 2026-11-09 against RetireGolden base `b152c8fb` (branch `claude/project-thread-o6j8od`; no pull request is open yet), and re-executed 2026-11-09 against RetireGolden base `66f13d51` (branch `claude/project-thread-o6j8od`, pull request #855), and re-executed 2026-12-14 against RetireGolden base `1f75f54c` (branch `claude/project-thread-o6j8od`; no pull request is open yet), and re-executed 2026-12-14 against RetireGolden base `a5628033` (branch `claude/project-thread-o6j8od`, pull request #905), and re-executed 2026-12-28 against RetireGolden base `c8c82b55` (branch `claude/project-thread-o6j8od`; pull request to follow), and re-executed 2026-12-28 against RetireGolden base `69de76e1` (branch `claude/project-thread-o6j8od`, pull request #923), and re-executed 2026-12-28 against RetireGolden base `c1665659` (branch `claude/project-thread-o6j8od`, pull request #923) in `packages/engine`.

## Mutation applied to `packages/engine/src/projection/simulate.ts`

```diff
diff --git a/packages/engine/src/projection/simulate.ts b/packages/engine/src/projection/simulate.ts
index de65ba39..89680000 100644
--- a/packages/engine/src/projection/simulate.ts
+++ b/packages/engine/src/projection/simulate.ts
@@ -2001,3 +2001,3 @@
       // then its only person is the one.
-      phasesPersonId: plan.expenses.phasesAgeOf ?? primary.id,
+      phasesPersonId: primary.id,
       resolvePerson: stateOf,
```

Read the first-listed person's age for the phases, the rule before schema v7. The worksheet's household lists Alex first and names Sam, so the 0.9 phase starts in 2037 on Alex's 75th year instead of 2039 on Sam's, and the evidence fails on 2037 and on the reversed-order comparison.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/projection/peopleNamed.evidence.test.ts
```

## Captured failing output

Re-executed for the QLAC premium running total (`treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract`), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #905 (the QLAC premium running total: reduced premiums now scale their payments, and the cap follows the annuitant), because its fixes moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed for the Roth IRA income limit (`irc-408A-c-3-roth-contribution-agi-phase-out`), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #923 (the Roth IRA income limit: the 219(g)(3) traditional IRA add-back), because its fixes moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #923 (the Roth IRA income limit: the 219(c) earlier-request-first hold on a spouse, no income limit in the first projected year, and the check of each settled year on its own modified AGI), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (peopleNamed.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

```
 RUN  v5.1.2 packages/engine

 ❯ src/projection/peopleNamed.evidence.test.ts (10 tests | 2 failed) 270ms
   ❯ spending-phase-person — Whose age the spending phases follow (4)
     × follows Sam’s age, the person the plan names, not Alex’s, who is listed first 67ms
     × gives the same spending with the people listed the other way round 36ms

 Test Files  1 failed (1)
      Tests  2 failed | 8 passed (10)



⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/projection/peopleNamed.evidence.test.ts > spending-phase-person — Whose age the spending phases follow > follows Sam’s age, the person the plan names, not Alex’s, who is listed first
AssertionError: Base spending, 2037: actual 54000: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ src/projection/peopleNamed.evidence.test.ts:88:103
     86|       for (const [label, year] of [['Base spending, 2037', 2037], ['Ba…
     87|         const actual = yearOf(years, year).expenses.baseSpending
     88|         expect(withinTolerance(actual, phases.value(label), tolerance)…
       |                                                                                                       ^
     89|       }
     90|     })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/projection/peopleNamed.evidence.test.ts > spending-phase-person — Whose age the spending phases follow > gives the same spending with the people listed the other way round
AssertionError: expected [ 60000, 60000, 60000, 60000, …(30) ] to deeply equal [ 60000, 60000, 60000, 60000, …(30) ]

- Expected
+ Received

@@ -8,22 +8,22 @@
    60000,
    60000,
    60000,
    60000,
    60000,
+   60000,
+   60000,
    54000,
    54000,
    54000,
    54000,
    54000,
    54000,
    54000,
    54000,
    54000,
    54000,
-   48000,
-   48000,
    48000,
    48000,
    48000,
    48000,
    48000,

 ❯ src/projection/peopleNamed.evidence.test.ts:93:71
     91|
     92|     it('gives the same spending with the people listed the other way r…
     93|       expect(run(reversed(plan)).map((y) => y.expenses.baseSpending)).…
       |                                                                       ^
     94|     })
     95|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
```

## Revert

The original bytes of `packages/engine/src/projection/simulate.ts` were written back and compared byte for byte in the harness, and `git diff --quiet -- packages/engine/src/projection/simulate.ts` then exited 0, confirming no production change remained. Re-ran the named command after restoration: the suite returned to its baseline state, green (exit 0).
