# Mutation receipt: income-annuity-annual

Executed 2026-09-18 on branch `claude/b1-p4-cards-slice-nine` at base `39f8f460`, and re-executed 2026-09-22 against RetireGolden base `4fe87f00` (branch `claude/b1-p4-cards-nine-ten`, pull request #729), and re-executed 2026-09-28 against RetireGolden base `da378d9b` (branch `claude/people-order-and-scenarios`; no pull request is open yet), and re-executed 2026-09-29 against RetireGolden base `015a4b64` (branch `claude/2027-rollover`; no pull request is open yet), and re-executed 2026-12-14 against RetireGolden base `a5628033` (branch `claude/project-thread-o6j8od`, pull request #905) in `packages/engine`.

## Mutation applied to `packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts`

```diff
@@ -332,7 +332,7 @@ export function annualPensionAndAnnuityIncome(
     })
     if (paidFraction <= 0) continue
 
-    const paid = grown * paidFraction
+    const paid = grown
     annuityIncome += paid
     let annuityTaxable: number
     let nonqualifiedExcludable = 0
```

This ignores the payout form's fraction, paying the joint annuitant the full post-COLA amount of $18,360 — the worksheet's second wrong reading.

## Command

```
NO_COLOR=1 FORCE_COLOR=0 node node_modules/vitest/vitest.mjs run src/projection/internal/annualPensionAndAnnuityIncome.evidence.test.ts
```

## Captured failing output

The merge of main (c2d61967: #764, #765) into this branch moved the lines these receipts quote or the tests they capture; the mutations are unchanged. The baseline is green (annualPensionAndAnnuityIncome.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

Re-executed after the first review round of #905 (the QLAC premium running total: reduced premiums now scale their payments, and the cap follows the annuitant), because its fixes moved the lines this receipt quotes; the mutation is unchanged, and the hunk header and capture are refreshed against this head. The baseline is green (annualPensionAndAnnuityIncome.evidence.test.ts passes on unmodified production, exit 0). Captured with `NO_COLOR=1` and `FORCE_COLOR=0`; stdout precedes stderr. Start time, duration and module-transform timing lines were removed, and the checkout's path is written from the repository root. Exit code: 1.

```
RUN  v5.1.2 packages/engine

 ❯ src/projection/internal/annualPensionAndAnnuityIncome.evidence.test.ts (6 tests | 1 failed) 125ms
   ❯ income-annuity-annual — Annual annuity income under the joint-survivor payout form (2)
     × continues 60 percent of a once-COLAd annuity to the joint annuitant: 11016.00 14ms

 Test Files  1 failed (1)
      Tests  1 failed | 5 passed (6)



⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/projection/internal/annualPensionAndAnnuityIncome.evidence.test.ts > income-annuity-annual — Annual annuity income under the joint-survivor payout form > continues 60 percent of a once-COLAd annuity to the joint annuitant: 11016.00
AssertionError: annuity: actual 18360, worksheet 11016: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ src/projection/internal/annualPensionAndAnnuityIncome.evidence.test.ts:174:9
    172|         withinTolerance(year.incomes.annuity, expected.annuity!, examp…
    173|         `annuity: actual ${year.incomes.annuity}, worksheet ${expected…
    174|       ).toBe(true)
       |         ^
    175|       // The worksheet's three wrong readings: life-only behaviour pay…
    176|       // the full post-COLA amount, and 60% of the monthly amount with…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

## Revert

The original bytes of `packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts` were written back and compared byte for byte in the harness, and `git diff --quiet -- packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts` then exited 0, confirming no production change remained. Re-ran the named command after restoration: the suite returned to its baseline state, green (exit 0).
