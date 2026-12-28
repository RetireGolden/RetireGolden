# Mutation receipt: aca-coverage-year-parameters

Executed 2026-09-27 against RetireGolden base `ef8a0e5f` (branch `claude/aca-2027-coverage-year`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `a5d07d32` (branch `claude/aca-2027-coverage-year`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `7d1a6225` (branch `claude/receipt-drift`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `fe28be3c` (branch `claude/b2p1-slice2-display-math`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `15478aa9` (branch `claude/social-security-law-2`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `5f917180` (branch `claude/social-security-law-2`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `2d5fd40c` (branch `claude/social-security-law-2`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `c9e60e7c` (branch `claude/social-security-law-2`, pull request #755), and re-executed 2026-09-27 against RetireGolden base `32763d9d` (branch `claude/ssdi-month-and-roth-clock`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `4fde8e43` (branch `claude/ssdi-month-and-roth-clock`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `20b95c74` (branch `claude/b2p1-slice4-ss-models`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `719afc7f` (branch `claude/b2p1-slice4-ss-models`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `8de4a471` (branch `claude/b2p1-slice4-ss-models`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `1176b2e5` (branch `claude/b2p1-slice5-sweeps`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `dc0c6c3f` (branch `claude/b2p1-slice5-sweeps`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `a8d4a81f` (branch `claude/2027-published-figures`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `6567821b` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `015a4b64` (branch `claude/2027-rollover`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `c74ae372` (branch `claude/ss-analysis-earnings-test`; no pull request is open yet), and re-executed 2026-11-03 against RetireGolden base `19d0bdf1` (branch `fix/nj-qcd-projected-pool`; no pull request is open yet), and re-executed 2026-11-09 against RetireGolden base `b152c8fb` (branch `claude/project-thread-o6j8od`; no pull request is open yet), and re-executed 2026-11-09 against RetireGolden base `66f13d51` (branch `claude/project-thread-o6j8od`, pull request #855), and re-executed 2026-12-14 against RetireGolden base `1f75f54c` (branch `claude/project-thread-o6j8od`; no pull request is open yet), and re-executed 2026-12-14 against RetireGolden base `a5628033` (branch `claude/project-thread-o6j8od`, pull request #905), and re-executed 2026-12-28 against RetireGolden base `c8c82b55` (branch `claude/project-thread-o6j8od`; pull request to follow), and re-executed 2026-12-28 against RetireGolden base `69de76e1` (branch `claude/project-thread-o6j8od`, pull request #923), and re-executed 2026-12-28 against RetireGolden base `c1665659` (branch `claude/project-thread-o6j8od`, pull request #923) in `packages/engine`.

## Mutation applied to `packages/engine/src/projection/simulate.ts`

```diff
diff --git a/packages/engine/src/projection/simulate.ts b/packages/engine/src/projection/simulate.ts
index de65ba39..cefd0965 100644
--- a/packages/engine/src/projection/simulate.ts
+++ b/packages/engine/src/projection/simulate.ts
@@ -1422,10 +1422,10 @@ export function simulatePlan(plan: Plan, opts: SimulateOptions): ProjectionResul
     const {
       params: acaParameters,
       isStandIn: acaParametersStandIn,
-    } = acaParametersForCoverageYear(year)
+    } = acaParametersForCoverageYear(pack.year)
     const acaFplScale = acaParametersStandIn
       ? inflFactorFrom(acaParameters.coverageYear, year)
-      : 1
+      : inflFactorFrom(pack.year, year)
     const annualRetirementRuntimeOccurrences:
       SimulatorAnnualRetirementRuntimeOccurrence[] = []
     const recordAnnualRetirementRuntimeOccurrence = (
```

This prices each year on the block of its income-tax pack's year with the poverty line scaled by plan inflation from that year, which is how the ledger read the credit figures before they had their own coverage-year block: a 2027 year is priced on the 2026 table with the 2025 guidelines times 1.025, the worksheet's first wrong reading.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/params/acaCoverageYears.evidence.test.ts
```

## Captured failing output

Re-executed 2026-12-01 against the 2027 parameter landing in progress, based
on `de3363dd`, because the published 2027 records changed the fixture's title
and inputs. The documented production mutation is unchanged. The mutant failed; the
original production bytes were restored and the named baseline suite passed.
The failing output below was captured with NO_COLOR=1 and FORCE_COLOR=0;
only volatile timing summary lines and the local checkout path were removed.
Exit code: 1.

Re-executed for the QLAC premium running total (`treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract`), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (acaCoverageYears.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #905 (the QLAC premium running total: reduced premiums now scale their payments, and the cap follows the annuitant), because its fixes moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (acaCoverageYears.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed for the Roth IRA income limit (`irc-408A-c-3-roth-contribution-agi-phase-out`), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (acaCoverageYears.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #923 (the Roth IRA income limit: the 219(g)(3) traditional IRA add-back), because its fixes moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (acaCoverageYears.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #923 (the Roth IRA income limit: the 219(c) earlier-request-first hold on a spouse, no income limit in the first projected year, and the check of each settled year on its own modified AGI), because that change moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (acaCoverageYears.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

```
 RUN  v5.1.2 packages/engine

 ❯ src/params/acaCoverageYears.evidence.test.ts (4 tests | 1 failed) 47ms
   ❯ aca-coverage-year-parameters — ACA credit figures by coverage year (4)
     × publishes the same credit through the ledger, with the published line and published income-tax parameters 43ms

 Test Files  1 failed (1)
      Tests  1 failed | 3 passed (4)



⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/params/acaCoverageYears.evidence.test.ts > aca-coverage-year-parameters — ACA credit figures by coverage year > publishes the same credit through the ledger, with the published line and published income-tax parameters
AssertionError: expected 16041.249999999998 to be 15960 // Object.is equality

- Expected
+ Received

- 15960
+ 16041.249999999998

 ❯ src/params/acaCoverageYears.evidence.test.ts:103:38
    101|       expect(aca.supportCodes).toEqual(['actionable'])
    102|       expect(aca.householdMagi).toBe(inputs.householdMagi)
    103|       expect(aca.federalPovertyLine).toBe(expected.federalPovertyLine)
       |                                      ^
    104|       expectWithin(aca.fplPct!, expected.fplPct!, { abs: inputs.percen…
    105|       expectWithin(aca.modeledAllowablePtc!, expected.credit!, example…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

## Revert

The original production bytes were restored in a `finally` block and compared
byte for byte. The named command was rerun after restoration and passed
(exit 0). No mutation remains in the production file.
