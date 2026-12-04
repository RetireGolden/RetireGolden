# Mutation receipt: pia-cost-of-living-since-eligibility

Executed 2026-09-27 against RetireGolden base `2d5fd40c` (branch `claude/social-security-law-2`; no pull request is open yet) for the new record under decision D-SS-LAW-2, and re-executed 2026-09-27 against RetireGolden base `20b95c74` (branch `claude/b2p1-slice4-ss-models`; no pull request is open yet) and re-executed 2026-11-23 against RetireGolden base `92fbc55a` (branch `claude/project-thread-o6j8od`; no pull request is open yet) and re-executed 2026-11-23 against RetireGolden base `96639648` (branch `claude/project-thread-o6j8od`; no pull request is open yet) and re-executed 2026-11-23 against RetireGolden base `a3310e82` (branch `claude/project-thread-o6j8od`; no pull request is open yet) in `packages/engine`.

## Mutation applied to `packages/engine/src/socialSecurity/piaFromEarnings.ts`

```diff
diff --git a/packages/engine/src/socialSecurity/piaFromEarnings.ts b/packages/engine/src/socialSecurity/piaFromEarnings.ts
index 0274d1c..595e654 100644
--- a/packages/engine/src/socialSecurity/piaFromEarnings.ts
+++ b/packages/engine/src/socialSecurity/piaFromEarnings.ts
@@ -410,7 +410,7 @@ export function piaWithCostOfLivingIncreases(
 ): PiaWithCostOfLivingIncreases {
   let pia = piaMonthly
   const standInYears: number[] = []
-  for (let year = eligibilityYear; year <= throughYear; year++) {
+  for (let year = eligibilityYear; year < eligibilityYear; year++) {
     const published = COLA_PCT_BY_YEAR[year]
     if (published === undefined) standInYears.push(year)
     pia = floorToDime(pia * (1 + (published ?? standInPct) / 100))
```

This applies no increase at all, leaving the eligibility-year PIA in place as the engine did until 2026-09-27 (the worksheet's first wrong reading): case A publishes $34,156.80 for 2027.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts
```

## Captured failing output

Re-executed 2026-12-01 against the 2027 parameter landing in progress, based
on `de3363dd`, because the published 2027 records changed the fixture's title
and inputs. The documented production mutation is unchanged. The mutant failed; the
original production bytes were restored and the named baseline suite passed.
The failing output below was captured with NO_COLOR=1 and FORCE_COLOR=0;
only volatile timing summary lines and the local checkout path were removed.
Exit code: 1.

```
RUN  v5.1.1 packages/engine

 ❯ src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts (4 tests | 3 failed) 47ms
   ❯ pia-cost-of-living-since-eligibility — An earnings-history PIA raised by the cost-of-living increases since eligibility (4)
     × cases A and B: the published chain, floored to the dime each year (3,364.40 and 3,379.20) 3ms
     × case A: the ledger pays the start-year PIA (40,372.80 in 2027, not 34,156.80) 42ms
     × case C: unannounced years use the plan's COLA assumption, with a warning (42,662.40 in 2028) 0ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts > pia-cost-of-living-since-eligibility — An earnings-history PIA raised by the cost-of-living increases since eligibility > cases A and B: the published chain, floored to the dime each year (3,364.40 and 3,379.20)
AssertionError: caseA PIA 2846.4 is not within 0.005 of the worksheet's 3364.4: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ expectWithin src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:45:5
     43|     withinTolerance(actual, expected, { abs: 0.005 }),
     44|     `${label} ${actual} is not within 0.005 of the worksheet's ${expec…
     45|   ).toBe(true)
       |     ^
     46| }
     47|
 ❯ src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:84:7

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/3]⎯

 FAIL  src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts > pia-cost-of-living-since-eligibility — An earnings-history PIA raised by the cost-of-living increases since eligibility > case A: the ledger pays the start-year PIA (40,372.80 in 2027, not 34,156.80)
AssertionError: caseA 2027 34156.8 is not within 0.005 of the worksheet's 40372.8: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ expectWithin src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:45:5
     43|     withinTolerance(actual, expected, { abs: 0.005 }),
     44|     `${label} ${actual} is not within 0.005 of the worksheet's ${expec…
     45|   ).toBe(true)
       |     ^
     46| }
     47|
 ❯ src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:95:7

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts > pia-cost-of-living-since-eligibility — An earnings-history PIA raised by the cost-of-living increases since eligibility > case C: unannounced years use the plan's COLA assumption, with a warning (42,662.40 in 2028)
AssertionError: caseC PIA 2846.4 is not within 0.005 of the worksheet's 3555.2: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ expectWithin src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:45:5
     43|     withinTolerance(actual, expected, { abs: 0.005 }),
     44|     `${label} ${actual} is not within 0.005 of the worksheet's ${expec…
     45|   ).toBe(true)
       |     ^
     46| }
     47|
 ❯ src/socialSecurity/piaFromEarnings.costOfLiving.evidence.test.ts:102:7

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯


 Test Files  1 failed (1)
      Tests  3 failed | 1 passed (4)
```

## Revert

The original production bytes were restored in a `finally` block and compared
byte for byte. The named command was rerun after restoration and passed
(exit 0). No mutation remains in the production file.
