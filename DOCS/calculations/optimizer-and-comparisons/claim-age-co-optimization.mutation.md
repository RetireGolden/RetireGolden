# Mutation receipt: claim-age-co-optimization

Line references reanchored on 2026-12-01 after the 2027 parameter landing;
the historical failing assertions below are unchanged. This is a mechanical
source-location update, not a claim that the mutant was re-executed.


Executed 2026-09-18 on branch `claude/b1-p4-cards-slice-fourteen` at base `a4a278ef`, and re-executed 2026-09-22 against RetireGolden base `fca01300` (branch `claude/b1-p4-cards-eleven-fourteen`, pull request #730), and re-executed 2026-09-26 against RetireGolden base `a3265275` (branch `claude/engine-law-fixes`, pull request #744), and re-executed 2026-09-27 against RetireGolden base `7d1a6225` (branch `claude/receipt-drift`; no pull request is open yet), and re-executed 2026-09-27 against RetireGolden base `373a40f0` (branch `claude/b2p1-slice3-comparisons`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `1176b2e5` (branch `claude/b2p1-slice5-sweeps`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `edf7cdb1` (branch `claude/b2p1-slice5-sweeps`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `dc0c6c3f` (branch `claude/b2p1-slice5-sweeps`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `df5da329` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `7f6fdfc5` (branch `claude/scrub-local-paths`; no pull request is open yet) in `packages/engine`.

## Mutation applied to `packages/engine/src/decisions/generators.ts`

```diff
diff --git a/packages/engine/src/decisions/generators.ts b/packages/engine/src/decisions/generators.ts
index afe781d5..9f3fbb24 100644
--- a/packages/engine/src/decisions/generators.ts
+++ b/packages/engine/src/decisions/generators.ts
@@ -359,7 +359,7 @@ export const socialSecurityClaimGenerator: CandidateGenerator = {
       if (person !== undefined && isClaimAlreadyMade(person, stream.claimAge, startYear)) continue
       const personLabel = person?.name ?? 'household member'
       for (const claim of canonicalClaimAges(person)) {
-        if (stream.claimAge.years === claim.years && stream.claimAge.months === claim.months) continue
+
         if (person !== undefined && isClaimAlreadyMade(person, claim, startYear)) continue
         const incomes = ctx.plan.incomes.map((income) =>
           income === stream ? { ...stream, claimAge: { years: claim.years, months: claim.months } } : income,
```

Stop skipping the stream's own current claim age — the worksheet's first wrong reading. The `70y0m` stream then generates all three canonical ages rather than the two that differ from it, and the published count becomes `1 + 3 = 4` instead of `3`. The generator assertion and the co-optimizer run both see it.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/projection/optimizePlan.evidence.test.ts
```

## Captured failing output

Re-executed after the Codex review of 2026-09-29 added the current-claim-wins fixture's PIA-year pins to optimizePlan.evidence.test.ts, which moved lines this receipt quotes; the mutation is unchanged. The baseline is green (optimizePlan.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

```
RUN  v5.0.0 packages/engine

 ❯ src/projection/optimizePlan.evidence.test.ts (23 tests | 4 failed) 719ms
   ❯ claim-age-co-optimization — Claim age co-optimization (9)
     × generates 2 candidates for an open claim at 70y0m, so 3 combinations are evaluated 14ms
     × offers no canonical age already passed: a 70-year-old claiming at 70 has none to try, and says so 6ms
     × searches the open claim of a couple whose other claim is already made, and holds that one 10ms
     × holds the current claim, so the joint estate IS the current-claim estate 215ms

 Test Files  1 failed (1)
      Tests  4 failed | 19 passed (23)

             persist transforms across runs with fsModuleCache: true
             learn more: https://vitest.dev/guide/improving-performance#caching-between-reruns


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/projection/optimizePlan.evidence.test.ts > claim-age-co-optimization — Claim age co-optimization > generates 2 candidates for an open claim at 70y0m, so 3 combinations are evaluated
AssertionError: expected [ …(3) ] to deeply equal [ …(2) ]

- Expected
+ Received

  [
    "Pat claims Social Security at 62",
    "Pat claims Social Security at 67 (FRA)",
+   "Pat claims Social Security at 70",
  ]

 ❯ src/projection/optimizePlan.evidence.test.ts:967:69
    965|       // Born 1966-01-01: full retirement age 67; 62 falls in 2028 and…
    966|       // 2033, both open. The stream's own 70y0m is skipped: 3 - 1 = 2.
    967|       expect(candidates.map((candidate) => candidate.label).sort()).to…
       |                                                                     ^
    968|         'Pat claims Social Security at 62',
    969|         'Pat claims Social Security at 67 (FRA)',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/4]⎯

 FAIL  src/projection/optimizePlan.evidence.test.ts > claim-age-co-optimization — Claim age co-optimization > offers no canonical age already passed: a 70-year-old claiming at 70 has none to try, and says so
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ src/projection/optimizePlan.evidence.test.ts:978:48
    976|       const plan = claimPlan(inputs.pastAgesFixture!)
    977|       // Born 1956-01-01: 62 fell in 2018 and 66y2m in 2022, both befo…
    978|       expect(generatedCandidates(plan).length).toBe(example.expected.p…
       |                                                ^
    979|       const joint = await optimizePlanCoOptimizingClaimAge(plan, feder…
    980|       expect(joint.claimAge.outcome).toBe('no-age-left')

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/4]⎯

 FAIL  src/projection/optimizePlan.evidence.test.ts > claim-age-co-optimization — Claim age co-optimization > searches the open claim of a couple whose other claim is already made, and holds that one
AssertionError: expected [ …(3) ] to deeply equal [ …(2) ]

- Expected
+ Received

  [
    "Sam claims Social Security at 62",
    "Sam claims Social Security at 67 (FRA)",
+   "Sam claims Social Security at 70",
  ]

 ❯ src/projection/optimizePlan.evidence.test.ts:1007:84
    1005|       })
    1006|       // Pat claimed at 62 in 2025, before the plan: no candidate move…
    1007|       expect(generatedCandidates(plan).map((candidate) => candidate.la…
       |                                                                                    ^
    1008|         'Sam claims Social Security at 62',
    1009|         'Sam claims Social Security at 67 (FRA)',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/4]⎯

 FAIL  src/projection/optimizePlan.evidence.test.ts > claim-age-co-optimization — Claim age co-optimization > holds the current claim, so the joint estate IS the current-claim estate
AssertionError: expected 4 to be 3 // Object.is equality

- Expected
+ Received

- 3
+ 4

 ❯ src/projection/optimizePlan.evidence.test.ts:1049:52
    1047|     it('holds the current claim, so the joint estate IS the current-cl…
    1048|       const joint = await optimizePlanCoOptimizingClaimAge(claimPlan(i…
    1049|       expect(joint.claimAge.combinationsEvaluated).toBe(example.expect…
       |                                                    ^
    1050|       // No traditional balance, so every conversion schedule is empty…
    1051|       // claim candidate clears the $1,000 switch margin.

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/4]⎯
```

## Revert

The original bytes of `packages/engine/src/decisions/generators.ts` were written back and compared byte for byte in the harness, and `git diff --quiet -- packages/engine/src/decisions/generators.ts` then exited 0, confirming no production change remained. Re-ran the named command after restoration: the suite returned to its baseline state, green (exit 0).
