# Mutation receipt: social-security-cola-factor

Re-executed 2026-12-04 after adding the announced 2027 matchInflation step.
The fixed-mode mutant escalates the first year, violating the worksheet.
The prior execution history is retained in the [pre-refresh receipt](https://github.com/RetireGolden/RetireGolden/blob/fad053568b2e391f25f14e41388cf0e662eea33b/DOCS/calculations/social-security/social-security-cola-factor.mutation.md).

## Baseline

Re-executed the recorded command on the unmodified production file on
2026-12-04 before applying the mutant: exit 0, 1 test file passed,
4 tests passed. The intervening mutant run returned exit 1, with 2 failed
and 2 passed tests, reproducing the failure captured below.

## Mutation applied to `packages/engine/src/socialSecurity/colaFactor.ts`

```diff
--- a/packages/engine/src/socialSecurity/colaFactor.ts
+++ b/packages/engine/src/socialSecurity/colaFactor.ts
@@ -32,7 +32,7 @@
   }
   return ssCola.mode === 'matchInflation'
     ? inflationFactorFrom(startYear, year)
-    : Math.pow(1 + ssCola.annualPct / 100, year - startYear)
+    : Math.pow(1 + ssCola.annualPct / 100, year - startYear + 1)
 }
 
 /** The trust-fund haircut for `year`: 1 − cutPct/100 from `fromYear` on, and 1 before it or with no haircut. */
```

## Command

```
pnpm --filter @retiregolden/engine exec vitest run src/projection/internal/annualSocialSecurity.evidence.test.ts
```

## Captured failing output

Exit code: 1

```

 RUN  v5.1.1 packages/engine

 ❯ src/projection/internal/annualSocialSecurity.evidence.test.ts (4 tests | 2 failed) 34ms
   ❯ social-security-cola-factor — Social Security COLA factor (2)
     × compounds 2.8% from the projection start, leaving the first year unescalated 29ms
     × does not escalate the first projection year 3ms

 Test Files  1 failed (1)
      Tests  2 failed | 2 passed (4)
   Start at  17:27:47
   Duration  696ms (transform 51%, import 43%, tests 6%)

undefined
packages/engine:
 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command failed with exit code 1: vitest run src/projection/internal/annualSocialSecurity.evidence.test.ts

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/projection/internal/annualSocialSecurity.evidence.test.ts > social-security-cola-factor — Social Security COLA factor > compounds 2.8% from the projection start, leaving the first year unescalated
AssertionError: monthly amount in 2026 2056 is not within {"abs":0.005} of the worksheet's 2000: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ expectWithin src/projection/internal/annualSocialSecurity.evidence.test.ts:23:5
     21|     withinTolerance(actual, expected, tolerance),
     22|     `${label} ${actual} is not within ${JSON.stringify(tolerance)} of …
     23|   ).toBe(true)
       |     ^
     24| }
     25|
 ❯ src/projection/internal/annualSocialSecurity.evidence.test.ts:153:9
 ❯ src/projection/internal/annualSocialSecurity.evidence.test.ts:146:13

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/projection/internal/annualSocialSecurity.evidence.test.ts > social-security-cola-factor — Social Security COLA factor > does not escalate the first projection year
AssertionError: start-year benefit 24672 is not within {"abs":0.005} of the worksheet's 24000: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ expectWithin src/projection/internal/annualSocialSecurity.evidence.test.ts:23:5
     21|     withinTolerance(actual, expected, tolerance),
     22|     `${label} ${actual} is not within ${JSON.stringify(tolerance)} of …
     23|   ).toBe(true)
       |     ^
     24| }
     25|
 ❯ src/projection/internal/annualSocialSecurity.evidence.test.ts:167:7

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯

```

## Revert

Restored the exact saved bytes of `packages/engine/src/socialSecurity/colaFactor.ts`
in a finally block and verified byte-for-byte equality. `git diff --quiet --
packages/engine/src/socialSecurity/colaFactor.ts` returned exit 0. Re-ran the
same recorded command after restoration: exit 0, 1 test file passed,
4 tests passed. Thus the baseline and restored runs are green around the
red mutant run; no mutant remains in production.
