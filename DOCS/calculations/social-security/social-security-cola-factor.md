## Claim

Kind: model. `projection/internal/annualSocialSecurity.ts#annualSocialSecurity`, and through it `socialSecurity/householdYear.ts#socialSecurityYear`, receives an `ssColaFactor` that compounds from the projection start, with factor 1 in the first year, using either plan/path inflation with the announced 2027 exception below or its fixed `ssCola` rate. The implied fixed-rate formula for year offset `n` is `(1 + rate)^n`.

## Justification

“Compounds from the projection start” and “factor 1 in the first year” imply exponent zero in the start year, then one additional factor per elapsed projection year. The fixed example uses `year2026.socialSecurity.colaPct = 2.8` as the stated fixed `ssCola` rate.

## Inputs

| Input | Value | Unit |
|---|---:|---|
| Projection start year | 2026 | year |
| Fixed COLA rate | 2.8 | percent/year |
| Evaluated years | 2026, 2027, 2028 | years |

The rate is `params/data/year2026.ts#year2026.socialSecurity.colaPct = 2.8`.

## Arithmetic

2026: `1.028^0 = 1`.

2027: `1.028^1 = 1.028`.

2028: `1.028^2 = 1.056784`.

For a `$2,000` start-year monthly amount, the corresponding values are `$2,000`, `$2,056`, and `$2,113.568` before any separate rounding.

## Expected

Exact derived factors: `1`, `1.028`, `1.056784`. Fixture tolerance: `1e-12`, because these are two short multiplications of an exactly specified decimal rate and no output rounding is stated here.

## Wrong readings

- Applying COLA once in the first projection year produces factors `1.028`, `1.056784`, `1.086373952`.
- Simple addition produces third-year factor `1.056`, losing compounding.
- Combining plan inflation and fixed `ssCola` applies two rates when the comment describes alternatives.

## Family

outputs: none.

feeds: `social-security-benefit-annual`, `social-security-break-even`, `social-security-expected-present-value`.

## Provenance

Derived by: codex (gpt-5.6-sol), 2026-09-18, from the signatures-and-comments extract only, without executing the engine or reading any implementation body. Reviewed by: cursor (composer-2.5), 2026-09-18, by independent recomputation without executing the engine; see REVIEW-2026-09-18-round-four.md in this directory.

Revision 2026-09-27 (B2-P1 slice 4, owner decision R6): the factor and the haircut are two functions, `socialSecurity/colaFactor.ts#socialSecurityColaFactor` and `#socialSecurityHaircutFactor`. `projection/simulate.ts#simulatePlan` calls them with its own inflation-factor function, so a Monte Carlo path's inflation series still drives its factor and no path moves (the independent check's correction 6); the break-even chart and the benefits-only expected value call the same two on the plan's deterministic inflation, so their dollars are the plan's. The worksheet's cases are unchanged. Restated by claude (opus 5.5); not yet reviewed at the time.

Reviewed by: Grok (grok-4.7), 2026-09-29, `DOCS/calculations/reviews/REVIEW-2026-09-29-grok-3-after-769.md`.

Under matchInflation, projections spanning the 2026 to 2027 step use SSA's
announced 3.6% COLA for that step (effective December 2026, payable January
2027), replacing plan/path inflation for that step only. Every other step,
including 2028 onward, keeps plan/path inflation. Fixed user-set COLA is unchanged.
The start-year factor stays one: a projection starting in 2027 already has
start-year PIA dollars (earnings-history PIA indexing includes December 2026),
so the ledger does not apply the increase again.
Sources: [SSA COLA announcement](https://www.ssa.gov/cola/) and
[2027 fact sheet](https://www.ssa.gov/news/en/cola/factsheets/2027.html).

## Announced 2027 worksheet (2026-12-04 decision)

For matchInflation starting in 2026 with 2.5% plan inflation, factors for
2026/2027/2028/2029 are 1, 1.036, 1.0619, 1.0884475.
A $1,000 monthly start-year benefit pays $12,432 in 2027 ($1,036/month),
instead of the previous $12,300 ($1,025/month). In 2028 it pays $12,742.80.
For a 2025 start, retain the 2025 to 2026 inflation step: 1.025 x 1.036.
A path with 10% inflation into 2027 and 4% into 2028 has factors
1.036 and 1.07744: replace the 10% step, rather than combining the rates.
Fixed 2.8% keeps the earlier worksheet unchanged. Starting in 2027 has factor
1, then 1.025 in 2028. A $1,000 eligibility-year PIA in 2026 is already
$1,036 after pre-projection indexing through December 2026, so its 2027
ledger benefit is $12,432, not $12,879.552 (a second 3.6% increase).
These are hand multiplications from the SSA announcement and the stated model;
projection factors do not add SSA monthly-payment or dime rounding.

## Scope and compatibility decision

The maintainer's 2026-12-04 decision is deliberately **2027 only**: replace
the 2026→2027 step and preserve plan inflation for **every other projection
step**, including the equally announced 2025→2026 step. This preserves the
existing historical-scenario behavior outside the requested change; it is
not a general mode that substitutes all published COLAs. Extending the
exception to earlier announced years would change additional scenarios and
requires a separate modeling decision.

Accepted limitation: a 2025-start projection with 2.5% inflation uses 1.025
into 2026, rather than the announced 1.028. A 2026-start earnings-history PIA
already includes that published increase through pre-projection indexing.
Amounts anchored to different start-year PIAs therefore need not agree across
start years. That historical projection/indexing distinction predates this
change and is intentionally retained, rather than silently reinterpreted.
The dedicated historical-step fixture in `socialSecurity/colaFactor.test.ts`
pins 1.025 into 2026 and 1.025 × 1.036 into 2027 for a 2025 start.
