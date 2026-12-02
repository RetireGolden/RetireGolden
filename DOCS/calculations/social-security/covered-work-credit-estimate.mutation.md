# Mutation receipt: covered-work-credit-estimate

Executed 2026-09-27 against RetireGolden base `20b95c74` (branch `claude/b2p1-slice4-ss-models`; no pull request is open yet), and re-executed 2026-09-28 against RetireGolden base `deeb732a` (branch `claude/b2p1-slice4-ss-models`, pull request #757) in `packages/engine`.

## Mutation applied to `packages/engine/src/socialSecurity/analysis/credits.ts`

```diff
diff --git a/packages/engine/src/socialSecurity/analysis/credits.ts b/packages/engine/src/socialSecurity/analysis/credits.ts
index e0593f04..dd39cb41 100644
--- a/packages/engine/src/socialSecurity/analysis/credits.ts
+++ b/packages/engine/src/socialSecurity/analysis/credits.ts
@@ -32,7 +32,7 @@ export interface CreditEstimate {
  */
 export function creditsForYear(year: number, amount: number): number {
   if (!(amount > 0) || year < FIRST_WAGE_BASE_YEAR) return 0
-  const quarterAmount = quarterOfCoverageAmountForYearOrLatest(year) ?? PRE_1978_QUARTER_WAGES
+  const quarterAmount = 1_810
   return Math.min(MAX_CREDITS_PER_YEAR, Math.floor(amount / quarterAmount))
 }
 
```

This applies the 2025 amount, $1,810, to every year, the retired rule and the worksheet's first wrong reading: case A falls to 5 credits and case B to 5.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/socialSecurity/analysis/credits.evidence.test.ts
```

## Captured failing output

Re-executed 2026-12-01 against PR #880 follow-up 3, based on `b8715bea`,
after separating the historical SSA table from the registered 2027
determination. The documented production mutation is unchanged. The mutant
failed with exit code 1 and the failed tests captured below. After the
original production bytes were restored and compared, the named suite
passed with exit code 0.
The failing output below was captured with NO_COLOR=1 and FORCE_COLOR=0;
only volatile timing summary lines and the local checkout path were removed.
Exit code: 1.

```
RUN  v5.1.1 packages/engine

 ❯ src/socialSecurity/analysis/credits.evidence.test.ts (6 tests | 3 failed) 7ms
   ❯ covered-work-credit-estimate — Covered-work credit estimate (6)
     × case A: each year at its own quarter-of-coverage amount (11, where one 2025 amount gave 5) 4ms
     × case B: a year before 1978 counts at most one credit per $50, up to four (15) 1ms
     × carries SSA's quarter-of-coverage amount for every year 1978 to 2027, 2027's $1,970 included 1ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/socialSecurity/analysis/credits.evidence.test.ts > covered-work-credit-estimate — Covered-work credit estimate > case A: each year at its own quarter-of-coverage amount (11, where one 2025 amount gave 5)
AssertionError: expected { credits: 5, eligible: false, …(1) } to deeply equal { credits: 11, eligible: false, …(1) }

- Expected
+ Received

  {
-   "credits": 11,
+   "credits": 5,
    "eligible": false,
    "estimated": true,
  }

 ❯ src/socialSecurity/analysis/credits.evidence.test.ts:36:24
     34|     it('case A: each year at its own quarter-of-coverage amount (11, w…
     35|       const estimate = estimateCredits(caseA, null)
     36|       expect(estimate).toEqual({ credits: credits('A'), eligible: elig…
       |                        ^
     37|       expect(estimate.credits).not.toBe(worksheetNumber(rows.get('A')!…
     38|     })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/3]⎯

 FAIL  src/socialSecurity/analysis/credits.evidence.test.ts > covered-work-credit-estimate — Covered-work credit estimate > case B: a year before 1978 counts at most one credit per $50, up to four (15)
AssertionError: expected { credits: 5, eligible: false, …(1) } to deeply equal { credits: 15, eligible: false, …(1) }

- Expected
+ Received

  {
-   "credits": 15,
+   "credits": 5,
    "eligible": false,
    "estimated": true,
  }

 ❯ src/socialSecurity/analysis/credits.evidence.test.ts:41:44
     39|
     40|     it('case B: a year before 1978 counts at most one credit per $50, …
     41|       expect(estimateCredits(caseB, null)).toEqual({ credits: credits(…
       |                                            ^
     42|       expect(creditsForYear(1975, 900)).toBe(4)
     43|       expect(creditsForYear(1975, 120)).toBe(2)

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  src/socialSecurity/analysis/credits.evidence.test.ts > covered-work-credit-estimate — Covered-work credit estimate > carries SSA's quarter-of-coverage amount for every year 1978 to 2027, 2027's $1,970 included
AssertionError: expected 4 to be 3 // Object.is equality

- Expected
+ Received

- 3
+ 4

 ❯ src/socialSecurity/analysis/credits.evidence.test.ts:82:43
     80|       // A later year uses the latest published amount.
     81|       expect(creditsForYear(2030, 7_880)).toBe(4)
     82|       expect(creditsForYear(2030, 7_879)).toBe(3)
       |                                           ^
     83|     })
     84|   },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯


 Test Files  1 failed (1)
      Tests  3 failed | 3 passed (6)
```

## Revert

The original production bytes were restored in a `finally` block and compared
byte for byte. The named command was rerun after restoration and passed
(exit 0). No mutation remains in the production file.
