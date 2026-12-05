# Walkthrough reference: "Bracket-fill Roth conversions", year 2026 by hand

> Fixture revision 2026-12-04: this historical hand worksheet now explicitly
> selects fixed 2.5% Social Security COLA, preserving its independent arithmetic.
> References below to the original inflation-matched COLA describe that historical
> assumption. The current library example keeps matchInflation and uses SSA's
> announced 3.6% step into 2027; its later-year figures and example copy differ.
> See [the COLA-factor worksheet](../calculations/social-security/social-security-cola-factor.md).

The current 2027-and-later worksheet is part V, added on 2026-12-01 for
the published 2027 parameter landing. Earlier 2027-and-later calculations below
are retained as historical derivations and are superseded by that part; the
2026 calculations remain current.


**Read this first (2026-09-28, decision D-PEOPLE-ORDER, plan schema v7).** The spending phases now name the person
whose age they follow: the example writes `expenses.phasesAgeOf: Morgan` (`buildBracketFillRoth.ts` line 60), and the
engine reads that field, not `people[0]`. Wherever a row below says the age-80 phase keys on "the primary (first)
person" (part I rows 7 and 90 and the input table's `expenses.phases` line; part II row 9; the wrong readings), read "Morgan, whom
`phasesAgeOf` names": Morgan is still the person, so no figure in any part changes. Listing Riley first would now give
the same figures, where before it would have moved the phase to Riley's age.

**Read this first (2026-09-27).** Owner decision D-BRACKET-FILL-ROTH-EXAMPLE gave Riley a Roth IRA of her own, so both
spouses' shares of the household conversion now convert and the example fills the bracket it is named for. Parts I and
II below derive the household before that decision, in which Riley held no Roth account and her share was dropped;
they are kept as the approved record of that derivation and no longer describe the example. **Parts III (2026) and IV
(2029, with 2027 and 2028 as bridges), at the end of this file, derive the household as it now is**, and the rows
module and its test hold the engine to them. Their independent check is `REVIEW-2026-09-27.md`.

**Retired Social Security citations (2026-09-27, decision D-SS-LAW-2).** Parts I and II cite `socialSecurity/currentSpouseBenefit.ts` and the worksheets `current-spouse-excess-poms-order` and `current-spouse-excess-fallback`. D-SS-LAW-2 removed them: every spouse path now uses `socialSecurity/dualEntitlement.ts#spouseDualEntitlementMonthly`, and the worksheet is `dual-entitlement-composition` (an absolute $0.005 fixture tolerance), which the walkthrough module cites. Those citations, their line numbers and their tolerances are kept below as the history of the 2026-09-22 derivation; the figures they support are unchanged, and row 19 gives the current references.

Independent hand derivation of the first projection year of the curated example `bracket-fill-roth`
(`packages/planner-ui/src/planner/examples/buildBracketFillRoth.ts`), for the public walkthrough page and the test
that will hold the engine to it.

**Provenance.** Derived 2026-09-22 by Claude (Opus 5.5 subagent) against the repository checkout the repository checkout at
`0907b126` (branch `claude/b1-p5-walkthroughs`). `git status --short` listed 36 modified files (37 after the rebase noted
below), every one of them under
`DOCS/operations/` (coverage JSON and Markdown); no source file, parameter pack, worksheet, domain-rules page or
walkthrough file is modified, so every file cited below is the committed version. While I worked, the branch was
rebased by another session: HEAD is now `6169e390` (onto #731 `2019cbf8`, then `fbd3b1ec` and "Walkthrough rows carry an
explicit unit for the site"), and `0907b126` is no longer an ancestor. `git diff --stat 0907b126 HEAD` touches nine
files: two doc-comment or catalog-string edits (`socialSecurity/currentSpouseBenefit.ts`,
`rules/calculations/socialSecurity.ts`), an optional `unit` field on `WalkthroughRow` (`walkthroughs/walkthrough.ts`),
the two sibling row files, and four coverage or evidence JSON files. None changes behavior this plan reaches. Line
numbers below are those of `0907b126`; the one that shifts at the new HEAD is `currentSpouseBenefit.ts` line 98, now
line 100 (that module was removed on 2026-09-27; see the note at the top). The rows author should give the age, count and year rows the new `unit`. I did not run the engine, run any
test, or execute any TypeScript or JavaScript, and I modified no repository file. I did the arithmetic by hand and
checked it with exact rational arithmetic (Python `fractions`). I replayed one bisection (the conversion sizer) and
one exact-cent split (the owner allocation) in Python IEEE-754 doubles and integers, written from the loop text; that
replay is my own arithmetic, not engine code. The rules come from the calculation worksheets (`DOCS/calculations/**`),
the engine's doc comments, the parameter pack, the rule-registry records (`packages/engine/src/rules/records/*.ts`),
the calculation records (`packages/engine/src/rules/calculations/*.ts`) and `DOCS/domain/domain-rules-reference/*`.
Where no contract says enough I read the function body, and the source column says "(body)": the conversion
bisection, the owner split of the household conversion, the QCD owner routing, the current-spouse guard, and the
fixed-point coordinator.

Disclosures. (1) The walkthrough test projects through `runWalkthrough` (`examples/walkthroughs/walkthrough.ts`), which
calls `projectPlan` (`planner-ui/src/projection.ts`), which calls `taxCalculatorFor` (`planner-ui/src/planTaxCalculator.ts`);
I read all three. (2) From `examples.golden.test.ts` I read the harness lines (1–18 and 273) and, only after section 2
was complete, the one `EXPECTED` line for this example (line 147), which holds whole-run aggregates. Section 4 uses its
`lifetimeRoth` as a loose cross-check; no figure in section 2 comes from it. (3) I did not open
`DOCS/operations/ca-mn-parameter-correction-2026-09-08/ca-mn-cases-{before,after}.json`, which mention this example, or
anything else that could carry engine output for it. (4) I read the two sibling derivations
(`DOCS/walkthroughs/rmd-irmaa.md`, `early-retiree-aca.md`) and their checks (`REVIEW-2026-09-22.md`) and reuse their
settled findings, each re-verified against the files and cited again below.

**Rounding convention.** None of the contracts used here states a rounding step for Social Security, the RMD, taxable
Social Security, the senior deduction, tax, the withdrawals or the growth; the ledger carries unrounded
binary-floating-point dollars. Of the 42 worksheets cited here, 22 set an absolute $0.005 fixture tolerance (every
dollar composition, for example `portfolio-need-annual`, `tax-total-annual`, `roth-conversion-annual` and
`accounts-investable-total-annual`), which is `ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` (`projection/moneyTolerance.ts`
line 11); 16 state exact equality because their chosen inputs are whole dollars, whole years, enumerations or exact
integer cents; 2, `delayed-retirement-credit-factor` and `social-security-cola-factor`, state 1e-12 for exact ratio
arithmetic; 2, the two current-spouse worksheets, state 1e-9 dollars (one of them adding "exact to cents" for its
integer-dollar combined result; both retired on 2026-09-27, see the note at the top). The full list is at the end of this paragraph. This plan's figures are not whole
dollars (the RMD is a multiple of 1/53), so each figure is given as its exact value (a fraction, or a terminating
decimal) and then rounded half-up to the cent for display. **A test should compare against the exact value with
tolerance 0.005, not against the cent-rounded display value summed downstream.** Two things differ from the siblings:

- **The executed conversion is cent-quantized by the engine itself.** Because two owners hold convertible balances,
  the household amount is split between them in exact integer cents (row 53), so `rothConversion` is exactly
  115,098.46. That figure is also robust to the bisection: every landing the "$0.01" contract allows gives the same
  115,098.46 (row 57), so it can be compared at 0.005.
- **The household amount before the split is bisection-sized** and published as
  `aggregateRothConversionAllocationDesired`. It lands at 183,448.244678974151611328125, 0.003838546 below the closed-form
  root 183,448.248517520215633…; a 0.005 comparison against the closed form passes today, but the contract promises only
  a one-sided $0.01 (section 3, A4). Pin the traced value or assert root − 0.01 < value ≤ root.

Worksheets cited, by stated tolerance. **$0.005 (22):** `social-security-benefit-annual`, `rmd-joint-life-divisor`,
`roth-conversion-annual`, `federal-ltcg-stacking`, `tax-total-annual`, `tax-realized-gains-annual`,
`medicare-irmaa-first-tier-boundary`, `medicare-base-part-b-premium`, `spending-healthcare-annual`,
`spending-base-annual`, `spending-total-annual`, `portfolio-need-annual`, `withdrawals-by-category-annual`,
`withdrawals-total-annual`, `spending-shortfall-annual`, `surplus-invested-annual`, `year-result-ltcg-zero-headroom`,
`income-total-annual`, `income-taxable-yield-annual`, `accounts-balance-per-account-annual`,
`accounts-investable-total-annual`, `accounts-net-worth-annual`. **Exact (16):** `social-security-payable-months`,
`normal-retirement-age`, `rmd-uniform-lifetime-divisor`, `rmd-applicable-age-attain-year`, `qcd-limit-and-age-proxy`,
`qcd-income-offset-qualified-slice`, `exact-cent-pro-rata-half-up`, `exact-cent-largest-remainder-slices`,
`federal-taxable-social-security-tiers`, `federal-standard-deduction-age-65`, `federal-ordinary-bracket-tax`,
`federal-amt-screen`, `tax-penalties-annual`, `medicare-irmaa-two-year-lookback`, `irmaa-lookback-selection`,
`medicare-magi-composition`. **1e-12 (2):** `delayed-retirement-credit-factor`, `social-security-cola-factor`.
**1e-9 (2):** `current-spouse-excess-poms-order`, `current-spouse-excess-fallback` (both retired on 2026-09-27 and
replaced by `dual-entitlement-composition`, $0.005; see the note at the top).

---

## 1. Inputs, as built

The plan comes from `createExamplePlan` (in `buildContext.ts`), which calls `createEmptyPlan` with a fixed clock and
deterministic ids, then replaces `assumptions` and `strategies` with the example baselines merged with this builder's
overrides. `buildBracketFillRoth` then replaces `household`, `accounts`, `incomes` and `expenses`, and calls
`parseExamplePlan`. That helper writes `acaYears` only when `applyAcaCredit` is true and the pre-65 premium is
positive (`buildContext.ts` lines 81–86); here `applyAcaCredit` is false and the premium is 0, so it only validates.

### 1a. Projection call (how the year is run)

| Item | Value | Source |
|---|---|---|
| `SimulateOptions.startYear` | 2026 (`EXAMPLE_FIXED_YEAR`) | `examples/walkthroughs/walkthrough.ts#runWalkthrough` (`projectPlan(plan, { startYear: EXAMPLE_FIXED_YEAR })`); `planner-ui/src/projection.ts#projectPlan` (lines 68–79) |
| Tax calculator | `combineTaxCalculators(createFederalTaxCalculator(), createStateTaxCalculator({ overridePct: 0, localPct: 0 }))` | `planner-ui/src/planTaxCalculator.ts#taxCalculatorFor`; the same stack as the golden harness (`examples.golden.test.ts` lines 10–18); `tax/federalTax.ts#combineTaxCalculators` doc ("Penalties are never a member of the sum") |
| Market series | none (deterministic) | `SimulateOptions.market` doc |
| Fixed "now" | `2026-06-29T12:00:00.000Z`; stamps `createdAtIso`/`updatedAtIso` only | `buildContext.ts#EXAMPLE_FIXED_NOW_ISO`; `SimulateOptions` carries no date |
| End year | **2049** = max(1953 + 92, 1955 + 94) = max(2045, 2049) | `simulate.ts` line 489 (`endYear = … Math.max(...people.map((p) => dobYear(p) + lifeAgeOf(p)))`) |
| First-year RMD deferral elections | none; `projectPlan` passes no `rmdFirstYearDeferrals` | `SimulateOptions.rmdFirstYearDeferrals` doc ("default projections attempt it in the attainment year") |
| `captureAnnualCashFlow` | off | `projectPlan` (only when asked) |

### 1b. Plan facts

| Field | Value | Set by | Note |
|---|---|---|---|
| `name` | Bracket-fill Roth conversions | builder | |
| plan `id` / person ids | `bracket-fill-roth--seq-1` / `bracket-fill-roth--p1` (Morgan), `--p2` (Riley) | `exampleIdFactory` / builder | `createEmptyPlan` draws the person id (`seq-0`) before the plan id (`seq-1`); the default person is replaced |
| `household.filingStatus` / `hasQualifyingDependent` | `marriedFilingJointly` / false | builder | |
| `household.state` / `stateMoves` / `capitalLossCarryforward` | `FL` / [] / 0 | builder | |
| Person 1 (primary, `people[0]`) | **Morgan**, dob `1953-01-01`, `male`, retirementAge 65, longevity `{ planningAge: 92, source: 'manual' }` | builder | primary person: `simulate.ts` line 410 (`const primary = people[0]!`) |
| Person 2 | **Riley**, dob `1955-01-01`, `female`, retirementAge 65, `{ planningAge: 94 }` | builder | both born on January 1 (matters for Riley's FRA, row 13) |
| Cash `--cash` | 80,000; `annualReturnPct` 2; owner null; contribution 0 | builder | |
| Traditional `--ira-m` | kind `ira`; 700,000; `annualReturnPct` null (so 5); owner Morgan; no `nondeductibleBasis`; no `spouseSoleBeneficiary` | builder | |
| Traditional `--ira-r` | kind `ira`; 400,000; null (so 5); owner Riley; no basis; no `spouseSoleBeneficiary` | builder | |
| Roth `--roth` | kind `ira`; 50,000; null (so 5); owner **Morgan** | builder | the household's only Roth account; **Riley holds no Roth** |
| Taxable account | none | builder | so no yield, no basis-ratio sale |
| Social Security `--ss-m` | Morgan; `piaMonthly` 2,500; `earnings` null; `claimAge` 67y0m; no disability; no former spouses | builder | |
| Social Security `--ss-r` | Riley; `piaMonthly` 1,800; `earnings` null; `claimAge` 67y0m; no disability; no former spouses | builder | |
| `expenses.baseAnnual` | 90,000 (today's dollars; excludes healthcare) | builder | |
| `expenses.phases` | `[{ fromAge: 80, multiplier: 0.85 }]` | builder | "Phase applies from this age of the primary (first) person" (`expensePhaseSchema.fromAge` doc, `model/plan.ts` line 1972) |
| `expenses.requiredAnnual` / `idealAnnual` / `excessAnnual` / `oneTimeGoals` / `spendingPolicy` / `survivorSpendingPct` | absent / absent / absent / [] / absent / absent | (absent) | required layer = `baseAnnual` (`expensePlanSchema.requiredAnnual` doc, "Absent ⇒ equals baseAnnual") |
| `expenses.healthcare` | `pre65MonthlyPremiumPerPerson` 0; `applyAcaCredit` false; `medicareExtrasMonthlyPerPerson` 250; no `ssa44`; no `acaYears` | builder | |
| `insurance`, `careEvents`, `scenarios`, etc. | [] | `createEmptyPlan` | |

### 1c. Assumptions (baseline `EXAMPLE_BASELINE_ASSUMPTIONS` merged with this builder's overrides)

| Assumption | Value | Origin |
|---|---|---|
| `inflationPct` | 2.5 | baseline |
| `healthcareExtraInflationPct` | **3** | override (baseline 2); health factor is additive, 1 + 0.025 + 0.03 per year (`simulate.ts` line 520) |
| `defaultReturnPct` | **5** | override (baseline 6); "Applied to any account with annualReturnPct = null" (`assumptionsSchema` doc) |
| `ssCola` / `ssHaircut` | `{ mode: 'matchInflation' }` / null | baseline |
| `stateEffectiveTaxPct` / `localIncomeTaxPct` | 0 / 0 | baseline |
| `recentAnnualMagi` / `historicalAnnualMagiByYear` | 0 / absent | baseline / (absent) |
| `heirTaxRatePct` / `safeWithdrawalRatePct` | 25 / 4 | baseline; estate and FI metrics only |

### 1d. Strategies (baseline `EXAMPLE_BASELINE_STRATEGIES` merged with this builder's overrides)

| Strategy | Value | Origin |
|---|---|---|
| `withdrawalOrder` | `{ mode: 'sequential' }`: cash, taxable, vested equity comp, traditional, Roth, HSA | baseline; `withdrawalStrategySchema` doc; `annualWithdrawalPlanning.ts#SEQUENTIAL_ORDER` (line 67) |
| `rothConversion` | `{ mode: 'fillToTarget', target: 'topOfBracket', targetValue: 22, startYear: 2026, endYear: 2034 }` | override. `targetValue` is the bracket **rate** ("Bracket rate (e.g. 24) when target=topOfBracket", `rothConversionStrategySchema` doc) |
| `qcdAnnual` | **10,000** (today's dollars) | override; "Qualified charitable distributions per year (today's dollars), routed from RMDs when age-eligible" (`strategiesSchema.qcdAnnual` doc) |
| `retirementActions` | [] (so no named conversion or named QCD suppresses the aggregate arms) | baseline |
| `itemizedDeductions` / `taxableSafetyNetFloor` / `survivorReserveTarget` | absent (standard deduction; safety-net floor 0, `simulate.ts` line 854) | |

---

## 2. Year 2026 by hand

Order of the year (`projection/simulate.ts` header): ages, income, expenses, contributions, then the forced
distributions and the QCD (`annualForcedDistributionQcdAndRetirementActionsPhase`, called at line 2398), then the
aggregate Roth conversion (`annualAggregateRothConversionPhase`, line 2494; the header's bullet "Roth conversions run
after RMDs"), then the fixed-point tax and withdrawal iteration (`annualFundingApplicationAndClosePhase`, line 2582),
then flows, property events, growth and the snapshot. The header's own arrow list omits the conversion step and names it
only in a later bullet; the ACA sibling's check recorded the same (its C16).

Every factor is 1 in 2026: general `inflFactorFrom(2026, 2026) = 1`; health `healthInflFactorFrom(2026, 2026) = 1`;
the pack-year scale and the conversion-sizing scale `inflFactorFrom(pack.year 2026, 2026) = 1`; `limitGrowth = 1`.
2026 has its own published pack (`params/data/year2026.ts`), so nothing is indexed and nothing is a stand-in.

### 2a. Timeline and people

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 1 | Morgan's `ageAttained` | **73** | 2026 − 1953 | `yearLedger.ts#PersonYearState.ageAttained`; `simulate.ts` line 1553 (`year - dobYear(p)`, calendar birth year) |
| 2 | Riley's `ageAttained` | **71** | 2026 − 1955 | same |
| 3 | `alive` / `lifeAge` | true / 92 (Morgan); true / 94 (Riley) | 73 ≤ 92; 71 ≤ 94 | `PersonYearState.alive` doc; `simulate.ts` line 1555 |
| 4 | Full or partial year | **Full calendar year**: 12 months of spending, Social Security and Medicare for both | `SimulateOptions` carries only `startYear`; no year-row contract has a start-year proration term; the 2026-06-29 "now" does not reach the ledger | `simulate.ts#SimulateOptions`; section 3, A1 |
| 5 | Filing status | `marriedFilingJointly` | household status with two people alive | `simulate.ts` lines 443–449 (`filingStatusFor`); `YearResult.filingStatus` doc |
| 6 | People counted 65+ (age-65 additions, senior deduction) | **2** | both alive and ≥ 65 | `annualAggregateRothConversionPhase.ts` line 302 (`peopleStates.filter((s) => s.alive && s.ageAttained >= 65).length`); worksheet `federal-standard-deduction-age-65` |
| 7 | Primary person (the spending-phase age) | Morgan | `people[0]` | `simulate.ts` line 410; `expensePhaseSchema.fromAge` doc |

### 2b. Social Security

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 8 | Morgan: effective birth year for FRA | 1952 | born January 1, so the prior calendar year | `socialSecurity/nra.ts` header line 3 ("Jan 1 DOB uses prior calendar year"), `#effectiveBirthYear` lines 8–15 |
| 9 | Morgan: FRA | 66y0m (792 months) | the 1943–1954 cohort; the calendar year 1953 gives the same | `nra.ts` line 35 (body, "`if (y >= 1943 && y <= 1954) return { years: 66, extraMonths: 0 }`"). The `normal-retirement-age` worksheet derives only the 1960-and-later endpoint and does not support this cohort |
| 10 | Morgan: months claimed after FRA / DRC cap | 12 / 48 | 67 × 12 − 792 = 804 − 792 = 12; cap 70 × 12 − 792 = 48 | `socialSecurity/claimFactor.ts#claimFactor` (line 22ff, body) |
| 11 | Morgan: claim-age factor | **1.08** (27/25) | 1 + 12 × (2/3)/100 = 1 + 8/100 | worksheet `delayed-retirement-credit-factor`; `benefitFactor.ts` line 22 ("DRC: 2/3% of PIA per month after FRA, up to age 70") |
| 12 | Riley: effective birth year for FRA | **1954** | born January 1, 1955, so 1954 | `nra.ts` header line 3, `#effectiveBirthYear` |
| 13 | Riley: FRA | **66y0m (792 months)** | 1954 is in the 1943–1954 cohort. **The calendar year 1955 would give 66y2m** (`nra.ts` line 36), so here the January 1 rule changes a published figure | `nra.ts` lines 35–36 (body); section 3, A8 |
| 14 | Riley: months after FRA / factor | 12 / **1.08** (27/25) | 804 − 792 = 12, cap 48; 1 + 12 × (2/3)/100 | same as rows 10–11 |
| 15 | Payable months in 2026 | **12** each | The claim year is the year `ageAttained` equals 67: 2020 for Morgan, 2022 for Riley. 2026 is after both, so 12 | worksheet `social-security-payable-months`; `annualSocialSecurity.ts#annualSocialSecurityPayableMonths` (lines 59–66) |
| 16 | COLA factor / haircut factor | 1 / 1 | `matchInflation` compounds from the projection start, so 1 in 2026 whatever the claim year; `ssHaircut` null | `YearIncomes.socialSecurity` doc ("COLA factor: the inflation factor from the start year under matchInflation"); worksheet `social-security-cola-factor` ("factor 1 in the first year"); `simulate.ts` lines 1653–1660 |
| 17 | Morgan's own benefit | 2,700.00 a month; **32,400.00** a year | 2,500 × 1.08; × 12 × 1 × 1 | worksheet `social-security-benefit-annual`; `YearIncomes.socialSecurity` doc |
| 18 | Riley's own benefit | 1,944.00 a month; **23,328.00** a year | 1,800 × 1.08; × 12 × 1 × 1 | same |
| 19 | Spousal candidate for Riley (the lower PIA) | **no top-up**; Riley stays on her own 23,328 | Every spouse path prices dual entitlement with `dualEntitlement.ts#spouseDualEntitlementMonthly`: max(own, min(own, own PIA) + max(0, 0.5 × the higher PIA − own PIA) × spouse factor) = max(1,944, 1,800 + max(0, 1,250 − 1,800) × 1) = 1,944 (the spouse factor is 1 at or after FRA and earns no delayed credits); the family-maximum cap of a zero excess is 0; the candidate 1,944 × 12 = 23,328 is not larger than her own 23,328, so it does not replace it. Morgan, the higher PIA, gets no spousal candidate. (This row was derived on 2026-09-22 against the helper then in force, a guarded POMS-order helper in `currentSpouseBenefit.ts` that returned null because Riley's configured claim, 804 months, is not before her FRA, 792, and a fallback that gave excess = max(0, 1,250 − 1,944) = 0; decision D-SS-LAW-2 replaced both on 2026-09-27, with the same figure here.) | `YearIncomes.socialSecurity` doc ("a divorced-spouse or current-spouse candidate (the claimant's own monthly held at the own PIA, plus the spouse factor × max(0, 0.5 × the other person's PIA − the claimant's own PIA), and never less than the own monthly … replaces the running amount only when larger"); `dualEntitlement.ts#spouseDualEntitlementMonthly` lines 69–74; `claimFactor.ts` line 77 ("no delayed credits on spousal benefits"); `annualSocialSecurity.ts` lines 317–403, the current-spouse pass (body); worksheet `dual-entitlement-composition`; section 3, A7. Line numbers in this row are those of the D-SS-LAW-2 change (RetireGolden #755), not of `0907b126` |
| 20 | **`incomes.socialSecurity`** | **55,728.00** | 32,400 + 23,328 | worksheet `social-security-benefit-annual`; `YearIncomes.socialSecurity` doc |
| 21 | `socialSecurityStreams` | `--ss-m`: source `own-retirement`, `annualAmount` 32,400, `claimInForce` true; `--ss-r`: `own-retirement`, 23,328, true | one stream per person, each its person's gate stream | `YearResult.socialSecurityStreams` doc; `annualSocialSecurity.ts` lines 438–477 (body) |
| 22 | `ssEarningsTestWithheld` / `ssdiPaid` | 0 / 0 | no wages; both past FRA; no disability | `YearResult` docs |

**The Social Security rule, stated plainly.** Each person's own benefit is `piaMonthly` × claim-age factor (from the
*effective* birth year's FRA, with 2/3% a month of delayed credit capped at 70) × payable months × COLA factor ×
haircut factor. For a couple, the lower PIA's holder is also offered a spousal amount, own benefit + max(0, half the
higher PIA × the spousal factor − own benefit), and takes it only if larger. Here half of Morgan's PIA (1,250) is
below Riley's own 1,944, so no reading of the spousal rule changes 2026. Both claims were made before the projection
(2020 and 2022), and the COLA factor is still exactly 1 in 2026: the entered PIAs are read as 2026-dollar PIAs with the
full delayed credit applied (section 3, A2).

### 2c. RMD and QCD

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 23 | Morgan: RMD applicable age / first RMD year | 73 / **2026** | 1953 is in 1951–1959, so 73; 1953 + 73 = 2026 | `params/index.ts#rmdStartAgeForBirthYear` line 139 ("`if (birthYear <= 1959) return 73`"); domain rules §6 ("Owner living RMD start age … 1951–1959 → **73**") |
| 24 | Riley: RMD in 2026 | **none** (first RMD year **2028**) | 1955 gives applicable age 73, attained in 2028. At 71, `requiredMinimumDistribution` returns 0 ("`if (ageAttained < rmdStartAgeForBirthYear(birthYear)) return 0`"); the Uniform Lifetime Table starts at 72 in any case | `params/index.ts` line 139; `rmd/rmd.ts` line 43; worksheet `rmd-applicable-age-attain-year` (it derives exactly this cohort: born 1955, age 73, attained 2028, RBD 2029-04-01, but through the inherited-IRA function `applicableAgeAttainYears`, not the owner path; both give 73) |
| 25 | Table | **Uniform Lifetime** | The Joint Life table needs the spouse to be the sole beneficiary *and* more than ten years younger. `spouseSoleBeneficiary` is absent (so no spouse is passed), and the gap is 2 years anyway | `rmd/rmd.ts` header lines 4–6 and line 47 (`ageAttained - opts.spouse.ageAttained > 10`); `annualOwnerRmdPlan.ts` line 165; `traditionalAccountSchema.spouseSoleBeneficiary` doc (`model/plan.ts` lines 1075–1079); worksheet `rmd-joint-life-divisor` (the "more than ten" condition) |
| 26 | Divisor | **26.5** | `year2026.rmd.uniformLifetimeTable[73]` | `params/data/year2026.ts` line 103; worksheet `rmd-uniform-lifetime-divisor` |
| 27 | Balance used | **700,000**, the entered balance read as the 2025-12-31 balance | captured before any 2026 flow | `simulate.ts` line 1354 ("Prior Dec 31 balances (RMD base) — captured before this year's flows"); `annualOwnerRmdPlan.ts#AnnualOwnerRmdPlanInput.startOfYearBalance` ("Aggregate prior-Dec-31 balance"); section 3, A1 |
| 28 | First-year deferral | none; the whole first-year amount is taken in 2026 | no election is passed, and the full take leaves no April-1 remainder | `SimulateOptions.rmdFirstYearDeferrals` doc; domain rules §6 ("First-year April 1 split"); `annualOwnerRmdPlan.ts` lines 277–297 (body) |
| 29 | **`rmd`** (gross, forced) | **26,415.09** (exact 1,400,000/53 = 26,415.094339622641509…) | 700,000 ÷ 26.5 | worksheet `rmd-uniform-lifetime-divisor`; `YearResult.rmd` doc |
| 30 | QCD donors | **Morgan and Riley** | Both have attained 71 (Riley exactly 71; at 71 the birth month does not matter) | worksheet `qcd-limit-and-age-proxy`; `YearResult.qcd` doc ("age attained 71, or 70 with a birth month of June or earlier"); `annualLegacyQcdGiftPlan.ts` line 92 (body) |
| 31 | QCD requested / caps | 10,000 / 111,000 per donor / 222,000 for the household | min(10,000 × `inflFactor` 1, 111,000 × `limitGrowth` 1 × 2 donors). `qcdAnnual` is one household figure, capped at the sum of the donors' limits | `strategiesSchema.qcdAnnual` doc; `year2026.ts` line 137; `annualLegacyQcdGiftPlan.ts` lines 104–107 (body); section 3, A6 |
| 32 | How the 10,000 is routed and whose IRA gives it | **10,000 from Morgan's RMD; Riley gives nothing** | `qcdFromRmd` = min(10,000, owned-IRA RMD total 26,415.09) = 10,000. The from-RMD gift is attributed to owners in proportion to their share of the owned-IRA RMD; only Morgan has one, so he takes all of it (his routable amount is min(26,415.09, 111,000)). Beyond-RMD remainder 10,000 − 10,000 = 0, so no IRA is debited for a gift, and Riley's 111,000 capacity goes unused | `annualLegacyQcdGiftPlan.ts` lines 108–160 (body); the call-site comment in `annualForcedDistributionQcdAndRetirementActionsPhase.ts` lines 1231–1239 ("The from-RMD half is attributed in proportion to each owner's share of the owned-IRA required distribution the gift is capped against"); domain rules §6 (the QCD paragraph) |
| 33 | **`qcd`** (gross gift) | **10,000.00** | | `YearResult.qcd` doc |
| 34 | QCD income offset | **10,000.00** | qualified = min(10,000, Morgan's aggregate includible amount 700,000 − basis 0) = 10,000; non-qualified 0, so qualified-from-RMD = 10,000; §408(d)(8)(A) second-sentence offset 0 (no post-70½ deductible contributions); offset = min(10,000, 10,000 − 0) | worksheet `qcd-income-offset-qualified-slice`; `YearResult.qcd` doc; `annualLegacyQcdOwnerCharacterPlan.ts` (body) |
| 35 | `rmd` stays gross | 26,415.09 | the gift reduces only the year's cash inflow | `YearResult.qcd` doc ("`rmd` stays gross; only the year's cash inflow is reduced by the from-RMD gift") |
| 36 | Cash reaching the household from the RMD | **16,415.09** (exact 870,000/53 = 16,415.094339622641509…) | 26,415.094340 − 10,000 | same |
| 37 | Taxable part of the RMD | **16,415.09** | 26,415.094340 − 10,000 offset; no basis | worksheet `qcd-income-offset-qualified-slice` |

### 2d. The Roth conversion: sized for the household, executed for Morgan only

This is the year's headline, and it is not what the example's copy promises. The strategy sizes one household amount
that would bring federal taxable income to the top of the 22% bracket. The engine then splits that amount between the
two owners in proportion to their convertible balances and converts each share only into that owner's own Roth IRA.
**Riley holds no Roth account, so her share is dropped with a warning, and only Morgan's share converts.** Taxable
income ends the year well inside the 22% bracket, not at its top.

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 38 | Strategy active in 2026 | yes | `fillToTarget`, 2026 ∈ [2026, 2034], no named conversion action | `annualAggregateRothConversionTargetPlan.ts` lines 226–227, 252–254 (body) |
| 39 | Runs after the RMD and the QCD | yes | The conversion phase reads balances after the forced distribution; Morgan's RMD is fully taken, so nothing is reserved | `annualAggregateRothConversionPhase.ts` line 301 ("Roth conversions (after RMDs — RMDs must be satisfied first)"); registry record `treas-reg-1-408A-4-a-6-rmd-precedes-conversion` (`rules/records/requiredMinimumDistributions.ts` line 579); `annualAggregateRothConversionPlan.ts` lines 174–200 (body; `iraRmdUnsatisfiedByOwner` is empty) |
| 40 | **What counts toward the bracket top: ordinary income before the conversion** | **16,415.09** | `incomeBeforeConversion` = ordinary income 0 − pre-tax contributions 0 + RMD 26,415.09 − RMD basis 0 − annuity basis 0 − QCD offset 10,000 − named-QCD offset 0 + non-qualified QCD 0 + SEPP 0 − SEPP basis 0 + inherited ordinary 0 + action ordinary 0. It is Morgan's RMD net of the QCD, nothing else | `ConversionSizingInput.ordinaryIncomeBase` doc ("Ordinary income before any conversion (wages − pre-tax contributions + RMD − QCD + pensions etc.)"); `annualAggregateRothConversionPhase.ts` lines 310–325 (body) |
| 41 | The other sizing inputs | capital gains 0, qualified dividends 0, tax-exempt interest 0, Social Security 55,728, people 65+ 2, scale 1, no itemized deductions | Social Security enters as gross benefits; its taxable share is recomputed by the federal engine at every candidate conversion, so the §86 phase-in and the 85% cap are inside the sizing. **Need-based withdrawals and the year's tax are not inputs**: sizing runs before the funding solve | `strategies/rothConversion.ts` header ("Sizing is solved by bisection against the federal tax engine … taxable Social Security phases in at up to 1.85× per converted dollar"); the `sizing` block passed to `annualAggregateRothConversionTargetPlan` (`annualAggregateRothConversionPhase.ts` lines 484–504, body) |
| 42 | Metric the conversion fills | **federal taxable income after the deduction** | `topOfBracket` returns `detail.taxableIncome` | `YearResult.rothConversion` doc ("topOfBracket holds federal taxable income at the chosen bracket's upper bound"); `rothConversion.ts#metricFor` line 98 |
| 43 | Deduction the sizing uses | **35,500 + the senior deduction at the candidate's own MAGI** | Joint standard deduction 32,200 + 2 × 1,650 age-65 additions = 35,500; plus the OBBBA senior deduction, **2 × max(0, 6,000 − 6% × (MAGI − 150,000))**: the phase-out is taken once per qualifying person, so the pair runs out at 250,000, not 350,000. No itemized deductions; scale 1 | `year2026.ts` lines 40–41, 49–54; `params/index.ts#standardDeduction` (lines 391–399); `federalTax.ts#seniorDeductionAmount` (line 363; its in-body comment: "A joint return with two spouses 65+ consequently runs out at $250,000 of modified AGI"); header step 3; registry record `irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out` (`rules/records/individualIncomeTax.ts` line 321); domain rules §1 ("a couple with two people 65+ reaches zero at $250,000 of MAGI, the same point one person does, not $350,000"); section 3, A11 |
| 44 | Bracket bound (the ceiling) | **211,400** | Rate 22 is the MFJ ladder's third entry (lower bound 100,800); the ceiling is the next entry's lower bound, 211,400 (the 24% bracket), × indexing scale 1 | `rothConversion.ts#ceilingFor` lines 114–124 ("`return brackets[i + 1]!.lowerBound`"); `year2026.federalTax.brackets.marriedFilingJointly` (lines 30–38; 211,400 on line 34) |
| 45 | Taxable income at zero conversion | **0** | ordinary 16,415.09; provisional 16,415.09 + 27,864 = 44,279.09, so taxable SS = min(47,368.80, 0.85 × 279.09 + 6,000) = 6,237.23; AGI 22,652.32; deduction 35,500 + 12,000 = 47,500; TI = max(0, −24,847.68) = 0 | `federalTax.ts#computeFederalTax`; worksheet `federal-taxable-social-security-tiers` |
| 46 | Closed-form root | **S\* = 340,296,501/1,855 = 183,448.248517520215633…** | At the root, taxable SS is capped (47,368.80) and MAGI is inside the senior phase-out, so senior = 12,000 − 0.12 × (AGI − 150,000) and TI = 1.12 × AGI − 65,500. Setting TI = 211,400 gives AGI\* = 276,900/1.12 = 1,730,625/7 = 247,232.142857… (senior 332.142857…); ordinary income = AGI\* − 47,368.80 = 6,995,217/35; S\* = 6,995,217/35 − 870,000/53 | derivation from rows 40–44 |
| 47 | Bisection trace (the contract says "to $0.01") | **lo = 384,718,853,225/2,097,152 = 183,448.244678974151611328125** | `hi` starts at max(211,400 − 0, 1,000) = 211,400; its metric is 239,683.89 > 211,400, so it never doubles. The loop halves while hi − lo > 0.01: 25 halvings, ending width 211,400/2²⁵ = 26,425/2²² = 0.0063002109527587890625. Midpoints 22 and 23 (183,448.28248023987, 183,448.25727939606) lower `hi`; midpoint 24 (183,448.24467897415, TI 211,399.995700828…) becomes `lo`; midpoint 25 (183,448.2509791851043701171875, TI 211,400.002757065…) becomes `hi`. It returns `lo`, **0.003838546 below S\***. No midpoint came within 0.0024 of the root, so floating-point noise cannot have flipped a comparison | `rothConversion.ts#sizeRothConversion` lines 173–186 (body); `YearResult.rothConversion` doc ("by bisection (to $0.01)"); section 3, A4 |
| 48 | Gross amount and safety-net trim | desired = lo | Morgan's and Riley's IRAs carry no basis, so each source's taxable fraction is 1 and gross = taxable; the first convertible source (Morgan's IRA, 673,584.91) covers it. The safety-net floor is 0, so there is no trim | `annualAggregateRothConversionTargetPlan.ts#grossAmountForTaxable` lines 161–184 and lines 297–304 (body) |
| 49 | **`aggregateRothConversionAllocationDesired`** | **183,448.244678974151611328125** (display 183,448.24) | row 47 | `YearResult.aggregateRothConversionAllocationDesired` doc ("the amount AFTER the sizing pass and after the safety-net floor trim … and BEFORE the identity trim") |
| 50 | **`aggregateRothConversionAllocationBalances`** (the owner weights) | `--ira-m` **673,584.91** (exact 35,700,000/53 = 673,584.905660377358491…); `--ira-r` **400,000**; `--roth` **50,000** | Gross convertible balances after the RMD and before any drain; cash is not in the reading set | `actions/aggregateRothConversionOwnerAllocation.ts` lines 343–351 (body) and `participatesInAggregateRothConversionAllocation`; `YearResult.aggregateRothConversionAllocationBalances` doc; registry record `irc-408-d-3-A-i-conversion-benefits-the-distributee` (`rules/records/iraBasisAndRollovers.ts` line 400: "splits the sized household amount between owners pro rata by exact-cent largest remainder") |
| 51 | The split in integer cents | household A = **18,344,824**; Morgan's weight **67,358,491**; Riley's **40,000,000**; total **107,358,491** | Each figure is its float's decimal spelling rounded half-up to the cent: "183448.24467897415" → 18,344,824; "673584.9056603773" → 67,358,491; 400,000 → 40,000,000 | `actions/planBalanceAdapter.ts#planDollarsToLedgerCents` (lines 25–54, body); allocation module lines 380–387 (body) |
| 52 | Morgan's slice | **11,509,846 cents = 115,098.46** | exact share 18,344,824 × 67,358,491 / 107,358,491 = 1,235,679,662,300,584/107,358,491 = 11,509,845.665589543 cents; its remainder 71,456,689 is at least half of 107,358,491, so it rounds up | worksheet `exact-cent-pro-rata-half-up`; `actions/exactCentProRata.ts#exactCentLargestRemainderSlices` |
| 53 | Riley's slice | **6,834,978 cents = 68,349.78** | exact share 6,834,978.334410457 cents; remainder 35,901,802 < half, so it rounds down. 11,509,846 + 6,834,978 = 18,344,824, so there is no drift to settle | worksheet `exact-cent-largest-remainder-slices` |
| 54 | Destinations | Morgan's slice → **Morgan's Roth IRA** (`--roth`, his first Roth IRA in Plan order). Riley's slice → **none: trimmed** (reason `ownerHoldsNoRothAccount`) | A conversion must land in the same person's own Roth IRA; Riley holds no Roth account of any kind. The year adds the warning "Riley has no Roth account, so Riley’s share of the Roth conversion was skipped — a conversion has to land in the same person’s own Roth. Opening a Roth IRA for Riley would let that share convert." | registry records `irc-408-d-3-A-i-conversion-benefits-the-distributee` ("trims the slice of an owner who holds no Roth of their own -- naming that person in a warning") and `irc-408A-d-3-B-conversion-destination-must-be-a-roth-ira` (`rules/records/rothAccounts.ts` line 318); allocation module lines 353–408 (body); `annualAggregateRothConversionPhase.ts` lines 680–690 (body) |
| 55 | The movement | **115,098.46 out of Morgan's IRA (`--ira-m`) into Morgan's Roth IRA**; Riley's IRA is not touched | draw = min(673,584.91, 115,098.46); Riley has no remaining slice | allocation module lines 414–439 (body); `annualAggregateRothConversionPhase.ts` lines 704–830 (body) |
| 56 | **`rothConversion`** | **115,098.46** (exact 5,754,923/50) | the sum of the executed credits | `YearResult.rothConversion` doc; `YearResult.aggregateRothConversionAllocationDesired` doc ("`rothConversion` is what the ledger moved, which for a household with an owner who holds no Roth IRA is strictly less than the figure the policy was handed: that owner's slice is dropped, and the difference never converts"); section 3, A3 |
| 57 | Is 115,098.46 sensitive to the bisection? | **No** | The contract allows any `lo` in (S\* − 0.01, S\*] = (183,448.2385…, 183,448.2485…]. Every value there rounds to 18,344,824 or 18,344,825 cents, and those give Morgan 11,509,845.6656 or 11,509,846.2930 cents, both 11,509,846. So `rothConversion` can be held at 0.005 even though it comes from a bisection | rows 51–52 |
| 58 | Shortfall warning | none | A trimmed owner is excluded from `convertibleTargetPlanDollars` (115,098.46), and 115,098.46 is not below it | allocation module line 410 (body); `annualAggregateRothConversionPhase.ts` lines 853–880 (body) |
| 59 | Conversion character | fully taxable, never penalized | no basis, so no Form 8606 nontaxable share; a conversion carries no 10% additional tax | `simulate.ts` header ("conversion taxes … are never penalized"); domain rules §10 |
| 60 | 22% bracket room the year leaves unused | **76,551.76** (76,551.763139622…) | 211,400 − taxable income 134,848.236860 (row 70). It is 1.12 × (S\* − 115,098.46): the dropped share, grossed by the senior phase-out | rows 46, 70 |

### 2e. Income, AGI, deductions, federal tax

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 61 | `taxableYield`, interest, dividends / `taxExemptInterest` | 0 / 0 | no taxable account; a cash account produces no yield row | worksheet `income-taxable-yield-annual`; `distributedTaxableYieldRows.ts` header; section 3, A9 |
| 62 | **`incomes.total`** | **55,728.00** | Social Security only | worksheet `income-total-annual`; `YearIncomes.total` doc |
| 63 | `realizedGains` | 0 | no sale, no rebalancing, no actions | worksheet `tax-realized-gains-annual` |
| 64 | **Ordinary income** (the tax input) | **131,513.55** (exact 348,510,919/2,650 = 131,513.554339622641509…) | ordinary base = income before the conversion 16,415.094340 + the taxable conversion 115,098.46; need-based traditional withdrawals 0 | `annualFundingApplicationAndClosePhase.ts` line 682 (body, `ordinaryBase = incomeBeforeConversion + totalRothConversionTaxable`) |
| 65 | Provisional income | 159,377.55 (159,377.554339622641509…) | 131,513.554340 + tax-exempt 0 + foreign addback 0 + ½ × 55,728 (27,864) | `federalTax.ts#taxableSocialSecurity`; worksheet `federal-taxable-social-security-tiers` (single-filer column; section 3, A5); domain rules §3 |
| 66 | Taxable SS: 85% formula before the cap | 104,070.92 (104,070.921188679245283…) | tier 1 = min(27,864, ½ × (44,000 − 32,000)) = 6,000; 0.85 × (159,377.554340 − 44,000) + 6,000 = 98,070.921189 + 6,000 | same; `year2026.ssBenefitTaxation.tier50Start.marriedFilingJointly` 32,000 and `.tier85Start` 44,000 (lines 76–77), unindexed |
| 67 | **Taxable Social Security** | **47,368.80** | min(0.85 × 55,728 = 47,368.80, 104,070.92). **The 85% cap binds.** It binds once ordinary income exceeds 64,805.176470588… (44,000 + 41,368.80/0.85 − 27,864); the couple is 66,708.38 past that point | same |
| 68 | **AGI** / **`magi`** (published) | **178,882.35** (exact 474,038,239/2,650 = 178,882.354339622641509…) | 131,513.554340 + 47,368.80. MAGI = max(0, ordinary 131,513.554340 + gains 0 + qualified dividends 0 + taxable SS 47,368.80 + tax-exempt 0), the same number | `federalTax.ts` header step 2; worksheet `medicare-magi-composition`; `YearResult.magi` doc; `annualFundingApplicationAndClosePhase.ts` lines 1321–1330 (body) |
| 69 | Standard deduction (joint, two people 65+) | **35,500** | 32,200 + 2 × 1,650 | worksheet `federal-standard-deduction-age-65` (single-filer case; section 3, A5); `year2026.federalTax.standardDeduction.marriedFilingJointly` and `.age65Addition.marriedFilingJointly` (lines 40–41) |
| 70 | Senior deduction | **8,534.12** (exact 565,385,283/66,250 = 8,534.117479245283019…) | senior MAGI = AGI + broad foreign addback 0 = 178,882.354340; per-person phase-out 6% × (178,882.354340 − 150,000) = 6% × 28,882.354340 = 1,732.941260; per person 6,000 − 1,732.941260 = 4,267.058740; × 2 people. 2026 ≤ `lastApplicableYear` 2028 | `federalTax.ts#seniorDeductionAmount` (line 363) and header step 3 ("rides on top of whichever base wins"); `year2026.federalTax.seniorDeduction` (lines 49–54); registry record `irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out`; domain rules §1 |
| 71 | Total deduction | 44,034.12 (44,034.117479245283019…) | max(35,500, itemized 0) + 8,534.117479 | `federalTax.ts` header step 3 |
| 72 | **Taxable income** | **134,848.24** (exact 4,466,847,846/33,125 = 134,848.236860377358491…) | 178,882.354340 − 44,034.117479; equivalently 1.12 × AGI − 65,500 | `federalTax.ts#computeFederalTax` |
| 73 | Ordinary tax by bracket (joint 2026) | 10%: **2,480.00**; 12%: **9,120.00**; 22%: **7,490.61** (7,490.612109283018868…) | 24,800 × 10%; (100,800 − 24,800) × 12%; (134,848.236860 − 100,800) × 22% = 34,048.236860 × 0.22 | worksheet `federal-ordinary-bracket-tax` (single-filer ladder; section 3, A5); `year2026.federalTax.brackets.marriedFilingJointly` (lines 30–38) |
| 74 | **Federal regular income tax** | **19,090.61** (exact 15,809,413,153/828,125 = 19,090.612109283018868…) | 2,480 + 9,120 + 7,490.612109. Marginal bracket 22%; each further ordinary dollar costs 22% × 1.12 = **24.64%** (taxable SS is capped; the two senior deductions shrink by 12 cents) | same |
| 75 | LTCG tax / NIIT | 0 / 0 | no preferential income; no net investment income (conversions and IRA distributions are not NII), and MAGI is under the 250,000 joint threshold anyway | worksheet `federal-ltcg-stacking`; `year2026.niit` (lines 70–73) |
| 76 | AMT screen, **`amt`** | **0** | AMTI = TI 134,848.236860 + standard 35,500 + senior 8,534.117479 = 178,882.354340; exemption 140,200 (phase-out starts at 1,000,000); excess 38,682.354340; TMT = 26% × 38,682.354340 = 10,057.412128; AMT = max(0, 10,057.41 − 19,090.61) = 0 | worksheet `federal-amt-screen` (single-filer case); `federalTax.ts` header step 7; `year2026.federalTax.amt` (lines 55–62) |
| 77 | Florida state and local tax | **0** | FL `hasIncomeTax: false`; the override 0 does not apply ("takes precedence when set above zero"); local tax is gated on `hasIncomeTax` | `params/state/data/year2026.ts` FL entry (lines 337–343); `tax/stateTax.ts` header |
| 78 | **`tax`** (composed) | **19,090.61** (exact 15,809,413,153/828,125) | federal 19,090.612109 + state 0 + local 0. `YearResult` has no state field | worksheet `tax-total-annual`; `YearResult.tax` doc; section 3, A10 |
| 79 | `ltcgZeroHeadroom` | 0 | TI with no extra gains (134,848.24) already exceeds `year2026.capitalGains.rate15StartsAbove.marriedFilingJointly` 98,900 | worksheet `year-result-ltcg-zero-headroom`; `year2026.ts` line 66 |

### 2f. IRMAA and healthcare

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 80 | IRMAA lookback year | **2024** | premium year 2026 − 2; no SSA-44 | worksheets `medicare-irmaa-two-year-lookback`, `irmaa-lookback-selection`; `annualHealthcareExpenses.ts` line 93 |
| 81 | **`irmaaLookbackMagi`** / **`irmaaLookbackMagiSource`** / **`irmaaLookbackMagiYear`** | **0 / `planFallback` / 2024** | 2024 is before the ledger and `historicalAnnualMagiByYear` is absent, so the baseline `recentAnnualMagi` 0 is used | `YearResult.magi` doc (first two projection years fall back); `YearResult.irmaaLookbackMagiSource` doc; `simulate.ts` lines 867–878 (`resolveMagiFor`); `assumptionsSchema.recentAnnualMagi` doc |
| 82 | Tier-1 floor (joint, 2026) / **`irmaaTier`** | 218,000 / **0** | `year2026.medicare.irmaaTiers[0].magiOver.marriedFilingJointly` × 1; 0 is not > 218,000 | `year2026.ts` line 193; `params/index.ts#irmaaTierForMagi` (strict "greater than" below the top tier); worksheet `medicare-irmaa-first-tier-boundary` (single-filer case) |
| 83 | Medicare months / marketplace months | 12 / 0 for each person | 73 and 71 are past 65 | `YearExpenses.healthcare` doc; `annualHealthcareExpenses.ts` lines 116–128 (body) |
| 84 | Part B per person / Part D surcharge | **2,434.80** / 0 | 202.90 × (25/25) × premium scale 1 × 12; tier 0 | worksheet `medicare-base-part-b-premium`; `tax/medicare.ts#medicareAnnualPremiumPerPerson`; `year2026.medicare.partBStandardMonthly` (line 187) |
| 85 | **`medicarePremiums`** / **`irmaaSurcharge`** | **4,869.60** / **0** | 2 × 2,434.80 × 12/12 | `YearResult.medicarePremiums` doc ("all covered people; excludes the user's 'extras'") |
| 86 | `irmaaNextTierThreshold` | 218,000 | Medicare active, tier 0, so the next is tier 1 at the joint floor × 1 | `YearResult.irmaaNextTierThreshold` doc |
| 87 | Medicare extras | **6,000.00** | 250 × 12 Medicare months × health factor 1, per person, × 2 | worksheet `spending-healthcare-annual`; `YearExpenses.healthcare` doc; `annualHealthcareExpenses.ts` line 185 |
| 88 | **`expenses.healthcare`** | **10,869.60** | 4,869.60 + 6,000.00 | same |
| 89 | The year's own MAGI against the premium it will set (context) | 178,882.35 vs 2028's tier-1 floor 229,036.25 | 218,000 × 1.025² = 229,036.25; 50,153.90 of headroom. Not what 2026 reads; it is what 2028 reads (source `projected`) | `YearResult.magi` doc ("the IRMAA base two years later"); `irmaaTierThreshold` (lower tiers index at general inflation) |

### 2g. Spending and cash flow

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 90 | **`expenses.baseSpending`** | **90,000.00** | `baseAnnual` 90,000 × inflation 1 × phase multiplier 1 × survivor factor 1. **The age-80 phase does not apply yet**: it keys on the primary person's age, Morgan's 73 < 80 (it first applies in 2033). Riley's age plays no part | worksheet `spending-base-annual`; `YearExpenses.baseSpending` doc; `annualLifestyleLayers.ts` lines 62–72 (body; `primaryAge >= phase.fromAge`); `annualExpenseAssemblyPhase.ts` line 256 (`primaryAge: stateOf(primaryPersonId).ageAttained`); `expensePhaseSchema.fromAge` doc |
| 91 | `oneTimeGoals`, `debtService`, `propertyCosts`, `insurancePremiums`, `careCost`, `ltcBenefit` | 0 each | none in the plan | `YearExpenses` docs |
| 92 | **`expenses.total`** | **100,869.60** | 90,000 + 10,869.60 | worksheet `spending-total-annual`; `YearExpenses.total` doc |
| 93 | `requiredSpending` / `targetSpending` / `intendedSpending` / `idealSpending` / `excessSpending` / `guardrailFactor` | 100,869.60 / 100,869.60 / 100,869.60 / 0 / 0 / 1 | healthcare counts as required; required lifestyle = base; no policy | `YearExpenses` layer docs |
| 94 | **`netPortfolioNeed`** | **64,232.21** (exact 64,232.212109283018868…) | max(0, 100,869.60 + tax 19,090.612109 + penalties 0 − incomes 55,728) | worksheet `portfolio-need-annual`; `YearResult.netPortfolioNeed` doc |
| 95 | Net RMD cash applied first | 16,415.09 | row 36 | domain rules §11 ("RMDs always first"); `annualFundingApplicationAndClosePhase.ts` lines 709–718 (body, `baseCashInflows` adds `rmdTotal − qcdFromRmd`) |
| 96 | The conversion's cash and its tax | the conversion brings **no** cash in; its tax is paid **from cash**, inside the need | Without the conversion the year's tax would be 0 (row 118), so all 19,090.61 is the conversion's. It rides the need; nothing is withheld from the IRA | `simulate.ts` header ("conversion taxes ride the normal withdrawal flow, so they come from cash/taxable first"); domain rules §10; `baseCashInflows` has no conversion term |
| 97 | **Gap after Social Security and the net RMD cash** (need-based withdrawal) | **47,817.12** (exact 39,598,550,653/828,125 = 47,817.117769660377358…) | 64,232.212109 − 16,415.094340. Equivalently the pre-tax gap 100,869.60 − 72,143.094340 = 28,726.505660 plus the tax 19,090.612109 | `YearWithdrawals` doc |
| 98 | Which account funds it | **Cash**: 47,817.12 of its 80,000 | sequential order, cash first; cash covers it all, so neither IRA (beyond the RMD) nor the Roth is touched. No liquid-reserve floor | `SEQUENTIAL_ORDER`; `annualWithdrawalPlanning.ts` (body, `drainCategory` in Plan order); `annualFundingApplicationAndClosePhase.ts` line 911 (reserve 0 when the floor is 0) |
| 99 | Fixed point | converges on the **second** evaluation | seeded with the pre-tax need 100,869.60 − 72,143.094340 = 28,726.505660 (`spendingUsesBeforeTax − baseCashInflows`); the first evaluation returns 47,817.117770, which the second reproduces (a cash draw adds no income, so the tax does not move). The count is published only in ACA-active years; a test must not assert it | `annualFundingFixedPoint.ts` header ("WHAT IT TAKES: the pre-tax cash need …", line 5), `spendingUsesBeforeTax` doc (line 48), convergence at `ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` (`annualFundingApplicationAndClosePhase.ts` line 1065) |
| 100 | Cash inflows = outflows | 119,960.21 = 119,960.21 | inflows: SS 55,728 + net RMD cash 16,415.094340 + cash draw 47,817.117770 = 119,960.212109; outflows: expenses 100,869.60 + tax 19,090.612109 | identity |
| 101 | `surplusInvested` | **0** | max(0, 72,143.094340 − 100,869.60 − 0 − 19,090.612109 − 0) = max(0, −47,817.117770). The accepted cash inflows are incomes plus the net RMD cash; the need-based draw is not an inflow, so the surplus is 0 by a 47,817.12 margin | worksheet `surplus-invested-annual`; `YearResult.surplusInvested` doc; `annualFundingApplicationAndClosePhase.ts` lines 1068, 1190 (body); section 3, B2 |
| 102 | `shortfall` / `requiredShortfall` / `targetShortfall` | 0 / 0 / 0 | fully funded | worksheet `spending-shortfall-annual` |

### 2h. Withdrawals (published)

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 103 | `withdrawals.cash` | **47,817.12** (47,817.117769660377358…) | row 97 | worksheet `withdrawals-by-category-annual` |
| 104 | `withdrawals.taxable` / `.roth` / `.hsa` | 0 / 0 / 0 | **The conversion is not a withdrawal**: `YearWithdrawals.total` composes need-based draws, RMDs, SEPP, inherited forced distributions and action proceeds, and no conversion | `YearWithdrawals.total` doc |
| 105 | `withdrawals.traditional` | **26,415.09** | need-based traditional 0 + the RMD (gross, the QCD included) | `YearResult.rmd` doc ("included in withdrawals.traditional"); `YearWithdrawals.total` doc |
| 106 | **`withdrawals.total`** | **74,232.21** (exact 74,232.212109283018868…) | 47,817.117770 + 26,415.094340. Check: need 64,232.212109 + QCD 10,000 | worksheet `withdrawals-total-annual` |

### 2i. Year-end balances

**Growth timing.** Growth is applied at year end, on the post-flow balance: the RMD, the conversion (Morgan's IRA out,
Morgan's Roth in) and the cash draw all happen first, then each account grows by its full annual rate. Sources: the
`simulate.ts` header ("apply flows → property events → growth → snapshot"); the `annualPostSolveAccountGrowth.ts`
header ("the closing pre-growth balance states"); `YearResult.balances` doc ("after flows and growth"). Rates: cash 2%
(its own `annualReturnPct`, no shock); both IRAs and the Roth 5% (`annualReturnPct` null, so `defaultReturnPct` 5;
`annualPostSolveAccountGrowth.ts` line 128).

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 107 | Cash, pre-growth / growth | 32,182.88 (32,182.882230339622642…) / 643.66 (643.657644606792453…) | 80,000 − 47,817.117770; × 2% | worksheet `accounts-balance-per-account-annual` |
| 108 | **`balances['bracket-fill-roth--cash']`** | **32,826.54** (exact 1,359,223,916,697/41,406,250 = 32,826.539874946415094…) | × 1.02 | `YearResult.balances` doc |
| 109 | Morgan's IRA, pre-growth / growth | 558,486.45 (exact 1,479,989,081/2,650 = 558,486.445660377358491…) / 27,924.32 (27,924.322283018867925…) | 700,000 − RMD 26,415.094340 − conversion 115,098.46; × 5%. **The conversion leaves Morgan's IRA** | same |
| 110 | **`balances['bracket-fill-roth--ira-m']`** | **586,410.77** (exact 31,079,770,701/53,000 = 586,410.767943396226415…) | × 1.05. Also the prior-Dec-31 base for Morgan's 2027 RMD | same |
| 111 | Riley's IRA, pre-growth / growth | 400,000 / 20,000 | no RMD, no gift, no conversion (her share was trimmed) | same |
| 112 | **`balances['bracket-fill-roth--ira-r']`** | **420,000.00** | 400,000 × 1.05. The prior-Dec-31 base for 2027 (and her 2028 first RMD is on the 2027 close) | same |
| 113 | Morgan's Roth IRA, pre-growth / growth | 165,098.46 / 8,254.923 | 50,000 + 115,098.46; × 5% | same |
| 114 | **`balances['bracket-fill-roth--roth']`** | **173,353.38** (exactly 173,353.383) | 165,098.46 × 1.05 | same |
| 115 | Unassigned cash | 0 | a cash account exists and the surplus is 0 | `YearResult.investableTotal` doc |
| 116 | **`investableTotal`** | **1,212,590.69** (exact 50,208,833,291,697/41,406,250 = 1,212,590.690818342641509…) | 32,826.539875 + 586,410.767943 + 420,000 + 173,353.383. The rounded parts also sum to it: 32,826.54 + 586,410.77 + 420,000.00 + 173,353.38 = 1,212,590.69 | worksheet `accounts-investable-total-annual` |
| 117 | `netWorth` | 1,212,590.69 | no property, debt, insurance, ladder or HECM | worksheet `accounts-net-worth-annual` |

### 2j. What the conversion cost (a counterfactual; no published field)

The example teaches "lifetime tax vs ending Roth balance". These rows show what the 2026 conversion cost in 2026 on the
same contracts, and why the first dollars were cheap and the last ones dear.

| # | Figure | Value | Derivation |
|---|---|---|---|
| 118 | Without any conversion | ordinary 16,415.09; taxable SS 6,237.23; AGI 22,652.32; senior 12,000; TI **0**; tax **0**; cash draw 28,726.51 | row 45; deductions 47,500 exceed AGI |
| 119 | The conversion's tax | **19,090.61**, all of the year's tax: **16.59%** of the 115,098.46 converted, against a 22% bracket and a 24.64% last-dollar rate | 19,090.612109 / 115,098.46 = 0.16586331 |
| 120 | Layer 1: 0 to 13,431.18 | 0% | fills the deductions: AGI rises 1.85 per converted dollar (taxable SS phasing in) until AGI reaches 47,500 |
| 121 | Layer 2: 13,431.18 to 26,836.58 | 18.5% (10% × 1.85): **2,480.00** | TI 0 → 24,800 |
| 122 | Layer 3: 26,836.58 to 48,390.08 | 22.2% (12% × 1.85): **4,784.88** | until taxable SS reaches the 85% cap (ordinary 64,805.18) |
| 123 | Layer 4: 48,390.08 to 84,516.11 | 12%: **4,335.12** | SS capped; TI 64,673.98 → 100,800 |
| 124 | Layer 5: 84,516.11 to 86,216.11 | 22%: **374.00** | TI 100,800 → 102,500, AGI 148,300 → 150,000 |
| 125 | Layer 6: 86,216.11 to 115,098.46 | 24.64% (22% × 1.12): **7,116.61** | senior phase-out; TI 102,500 → 134,848.24 |
| 126 | Sum of layers | **19,090.61** (19,090.612109283…) | 0 + 2,480 + 4,784.877176 + 4,335.122824 + 374 + 7,116.612109; equals row 74 |

### 2k. Penalties and other published zeros

| # | Figure | Value | Rule | Contract source |
|---|---|---|---|---|
| 127 | **`penalties`** (incl. `rmdShortfallExciseTax`) | **0** | Morgan's RMD is fully distributed; no need-based traditional, Roth or HSA withdrawal; both are past 59½; a conversion is never penalized | worksheet `tax-penalties-annual`; `YearResult.penalties` doc; `simulate.ts` header |
| 128 | Other published zeros | `contributions`, `employerMatch`, `sepp`, `inheritedDistribution`, `hecmDraw`, `ladderValue`, `insuranceCashValue`, `deathBenefit`, `capitalLoss*` all 0; `guardrailAction` `hold`; no `aca` | none in the plan | `YearResult` docs |

### 2l. Wrong readings a test should reject (all exact, computed from the same inputs)

Where a wrong reading moves the sizing root, the value shown uses that reading's closed-form root rounded to the cent
(the engine's bisection would land within $0.01 below it); every other input is the engine's.

| Wrong reading | What it produces | Correct |
|---|---|---|
| **The bracket is filled** (Riley's share converts too, as if she held a Roth IRA) | conversions 183,448.24 (Morgan 115,098.46 + Riley 68,349.78); TI 211,399.99; tax **35,931.997901**; MAGI 247,232.13, which is **above 2028's tier-1 floor 229,036.25** (a 2028 IRMAA surcharge); cash draw 64,658.503562; cash year-end 15,648.33; Riley's IRA 348,232.73 | `rothConversion` 115,098.46; tax 19,090.612109; MAGI 178,882.35 (tier 0 in 2028) |
| The whole household amount converts out of Morgan's IRA (the "fill the bracket" reading with the owner split ignored) | `rothConversion` 183,448.244679; tax 35,931.999054; Morgan's IRA year-end 514,643.49; Roth 245,120.66 | same; and a cross-owner conversion is unlawful (registry record `irc-408-d-3-A-i-conversion-benefits-the-distributee`) |
| Weight the owner split by the opening balances (700,000 / 400,000) | Morgan's slice 116,739.79; tax 19,495.035821 | weights after the RMD: 115,098.46 |
| Split the household amount equally | Morgan's slice 91,724.12; tax 13,331.174733 | 115,098.46 |
| Phase the senior deduction out once against the couple's combined 12,000 (zero at 350,000) | sizing root 188,951.95; Morgan's slice 118,551.58; senior 10,059.87; TI 136,775.60; tax 19,514.632616 | per person, zero at 250,000: senior 8,534.117479; tax 19,090.612109 |
| Omit the senior deduction | sizing root 183,116.11; slice 114,890.07; TI 143,173.96; tax 20,922.272155 | TI 134,848.236860 |
| Riley's FRA from her calendar birth year 1955 (66y2m) | Riley's factor 16/15, benefit 23,040; SS 55,440; taxable SS 47,124; slice 115,252.05; tax 19,068.137965 | factor 1.08; 23,328; SS 55,728 |
| Apply the pack's 2.8% COLA in the start year | SS 57,288.384; taxable SS 48,695.1264; slice 114,266.30; tax 19,212.374710 | SS 55,728 |
| Split the QCD 5,000 / 5,000, Riley's half from her IRA beyond her (zero) RMD | ordinary before conversion 21,415.09; slice 112,485.26; tax 19,678.719629; Riley's IRA 414,750 | all 10,000 from Morgan's RMD; ordinary 16,415.09; Riley's IRA 420,000 |
| Read `qcdAnnual` as 10,000 per donor | `qcd` 20,000, Riley's 10,000 debited from her IRA, so her weight falls to 39,000,000 cents; slice 116,180.63; Riley's IRA 409,500 | `qcd` 10,000 |
| Do not exclude the QCD from income | ordinary before conversion 26,415.09; slice 108,824.30; tax 20,008.659085 | 16,415.09; 19,090.612109 |
| Aggregate both spouses' IRAs for one RMD | 1,100,000 / 26.5 = 41,509.43 | Morgan only: 26,415.094340 (each owner's RMD is on that owner's own IRAs) |
| Give Riley an RMD at 71 (for example the table's first row, 27.4) | 14,598.54 | none until 2028 |
| Use the age-74 divisor 25.5 (or 27.4 for 72) for Morgan | 27,450.98 (or 25,547.45) | 26,415.094340 |
| Count the conversion as a withdrawal, or as spendable cash | `withdrawals.traditional` 141,513.55 and total 189,330.67; or a cash draw of −67,281.34 (a surplus) | traditional 26,415.09; total 74,232.21; cash draw 47,817.12 |
| Withhold the conversion's tax from Morgan's IRA | cash draw 28,726.51; cash year-end 52,298.96; Morgan's IRA 566,365.63 (withholding would itself be a distribution) | tax from cash: 32,826.54 and 586,410.77 |
| Price 2026 IRMAA on 2026's own MAGI | tier still 0 (178,882.35 ≤ 218,000). **Premiums cannot tell these apart**; only `irmaaLookbackMagi` 0, `…Source` `planFallback`, `…Year` 2024 can | lookback 2024 |
| Apply the age-80 phase already in 2026 | base spending 76,500 | 90,000 (Morgan, the primary person, is 73; the phase first applies in 2033) |
| Grow before withdrawing (beginning-of-year growth) | cash 33,782.88; Morgan's IRA 593,486.45; Roth 167,598.46 | 32,826.54; 586,410.77; 173,353.38 |
| Pro-rate 2026 to the half year after the fixed "now" | roughly half the spending, Social Security and Medicare | full year |

---

## 3. Contracts I could not find or found ambiguous

Each item says what the engine's contracts support, what the alternatives are, and which reading this document uses.
None of them changes a 2026 figure *under the engine's own contracts*; A3 changes what the example appears to teach.

**A1. The start year is a full year, and the entered balances are the prior Dec 31 balances.** The same finding as both
siblings, re-verified: `SimulateOptions` carries no date (`simulate.ts` lines 183–247), no year-row contract has a
start-year proration term, and the in-function comment at `simulate.ts` line 1354 reads "Prior Dec 31 balances (RMD
base) — captured before this year's flows". Candidate readings: (a) full-year 2026 on the entered balances, with
700,000 as Morgan's 2025-12-31 balance (**used**); (b) the half year after the 2026-06-29 "now". The page should say (a)
out loud.

**A2. What dollars `piaMonthly` is in, for benefits already being paid.** Morgan's claim year is 2020 and Riley's 2022,
both before the projection. The COLA factor is 1 in 2026 and the full claim-age factor applies to the entered PIA, so
the engine reads 2,500 and 1,800 as 2026-dollar PIAs. The own-stream schema says only "Quick mode: PIA entered
directly". Candidates: (a) 2026-dollar PIAs, 2,700 and 1,944 a month (**the engine's rule, used**); (b) PIAs as of the
claim, with the 2021–2026 COLAs still to compound. The page should tell users to enter the PIA restated in current
dollars (or the current payment ÷ 1.08).

**A3. The conversion is sized for the household and executed for Morgan only; the 22% bracket is not filled.** This is
the finding that matters for the page.
- *What is documented.* The registry record `irc-408-d-3-A-i-conversion-benefits-the-distributee` (settled) states the
  whole rule: snapshot each owner's gross convertible balance after the RMD, split the sized household amount pro rata
  by exact-cent largest remainder, drain only that owner's accounts, credit only that owner's Roth, and trim the slice
  of an owner with no Roth, naming them in a warning. `YearResult.aggregateRothConversionAllocationDesired` says the
  published `rothConversion` is "strictly less than the figure the policy was handed" for such a household.
- *What is silent or misleading.* The `YearResult.rothConversion` doc says only that the amount "is drawn from
  traditional balances after any unsatisfied RMD is reserved from them", and the calculation record
  `roth-conversion-annual` (`rules/calculations/roth.ts` line 47) says the row publishes "the gross movement actually
  executed, capped by the traditional balance left after the RMD reserve". Neither mentions the owner split or the
  trim, and the `roth-conversion-annual` worksheet has one owner. Read alone, both suggest the published figure is the
  sized amount.
- *What the example says.* The learn body (`learn/content/examplePlanBodies.ts` line 86) says the couple has "a
  strategy to fill the 22% bracket with Roth conversions"; the registry card (`examples/registry.ts` line 91) teaches
  "Converting up to a bracket top". In 2026 the engine converts 115,098.46, taxable income ends at 134,848.24, and
  76,551.76 of the 22% band stays empty. In my forward estimate (section 4) Morgan's IRA is empty by the end of 2031,
  and 2032–2034 convert nothing although the window runs to 2034.
- *Candidate readings.* (a) Size for the household, then trim the owner with no Roth (**the engine's rule, used**:
  115,098.46). (b) Size against the owners who can lawfully convert, which here would put the whole 183,448.24 through
  Morgan's IRA (his 673,584.91 covers it); lawful, and what "fill the bracket" suggests, but not what the engine does.
  (c) Convert Riley's share into Morgan's Roth: unlawful, excluded by the record.
- *Recommendation.* Not an engine defect under its registered contracts. It is a product choice for Nathan: either give
  Riley a Roth IRA in the example (the golden aggregates would move), or keep the example and have the page teach the
  trim, quoting the warning. Separately, the `rothConversion` doc and the `roth-conversion-annual` record would each
  benefit from one clause naming the owner split and trim. The warning is projection-level (`ProjectionResult.warnings`),
  so a walkthrough row, whose selector reads only the year row and the plan, cannot assert it (B6).

**A4. Bisection-sized versus cent-quantized.** `aggregateRothConversionAllocationDesired` is the raw bisection result
and carries the contract's one-sided $0.01 error bar; the `roth-conversion-annual` worksheet asserts $0.005, while its
calculation record's limits say "The bisection's $0.01 stopping width is a real error bar on the published dollar"
(the ACA sibling's check, its C3, found the same split). Here it lands 0.003838546 below the closed form, inside 0.005
by the luck of the grid (step 0.0063). `rothConversion`, by contrast, passes through the exact-cent owner split and is
the same 115,098.46 for every landing the contract allows (row 57). Recommendation: assert `rothConversion` at 0.005;
pin `aggregateRothConversionAllocationDesired` at the traced 183,448.244678974151611328125 or assert
S\* − 0.01 < value ≤ S\*.

**A5. No joint-filer worksheet.** The worksheets for the bracket tax, the standard deduction with age-65 additions,
taxable Social Security, the AMT screen and the IRMAA tier boundary all derive the single-filer column only; a grep of
`DOCS/calculations` finds no married-filing-jointly case outside an insight and a Monte Carlo worksheet. The joint
figures here (brackets 24,800 / 100,800 / 211,400, the 32,200 + 2 × 1,650 deduction, the 32,000 / 44,000 SS tiers, the
140,200 AMT exemption, the 218,000 IRMAA floor, the 150,000 senior threshold) rest on the pack's `marriedFilingJointly`
column read through the same functions. Unambiguous, but the citations for rows 66–76 and 82 are method citations,
not reviewed joint derivations.

**A6. How the household QCD is divided between two donors.** `strategiesSchema.qcdAnnual` says only "per year … routed
from RMDs when age-eligible". That it is one household figure capped at the sum of the donors' limits, and that the
from-RMD gift is attributed in proportion to each owner's share of the owned-IRA RMD, is stated in the
`annualLegacyQcdGiftPlan` header and body and in a call-site comment, not in a `YearResult` contract (the `qcd` doc
names the per-donor limit only). Candidates: (a) household 10,000, routed from the RMD pro rata by RMD share, so all
from Morgan in 2026 (**used**); (b) 10,000 per donor (20,000); (c) an even split with Riley's half debited from her IRA.
(b) and (c) change ordinary income, the owner weights and Riley's balance (table 2l). From 2028, when Riley has an RMD
too, reading (a) splits the gift between them by RMD share.

**A7. Which spousal formula applies.** The guarded POMS-order helper applies only when the claimant claims before FRA;
Riley claims after, so the fallback ("reduce-then-subtract") runs. Both formulas give a zero excess here (half of
Morgan's PIA, 1,250, is below Riley's own 1,944 whatever factor is applied), so nothing in 2026 can discriminate them.
The spousal amount also earns no delayed credits (`claimFactor.ts` line 58).

**A8. Two birth-year conventions, and here one of them moves a figure.** FRA uses the January-1 effective birth year
(`nra.ts`); `ageAttained`, the RMD start, the QCD age proxy, the Medicare months and the spending phase use the calendar
birth year. No contract states the pair. For Morgan it changes nothing (1952 and 1953 both give 66y0m). **For Riley it
does**: 1954 gives 66y0m and 12 delayed months (23,328), while 1955 would give 66y2m and 10 (23,040). The engine's
reading matches SSA's rule that a person born on January 1 belongs to the prior year's cohort; the page should state it
because a reader who looks up "born 1955" in SSA's table will expect 66 and 2 months.

**A9. Cash-account growth is untaxed.** The siblings' finding, re-verified: `distributedTaxableYieldRows.ts` returns no
yield for a non-taxable account and the cash schema has no yield fields. The 643.66 of cash growth never enters income.
Under the 1099-INT reading, ordinary income would rise by about 643.66 and tax by about 24.64% of it (158.60), circular
with the cash draw.

**A10. Florida's zero is recorded only inside `tax`.** The siblings' finding: `YearResult` has no state field. Prefer
asserting `tax` = 19,090.612109 and, separately, that a direct state-calculator call on `acceptedTaxInput` returns 0.

**A11. The senior deduction still has no worksheet, and here its reading is load-bearing.** Since the siblings, the
per-person reading has a settled registry record (`irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out`) and
explicit domain-rules text (§1), and the `seniorDeductionAmount` comment argues it from Schedule 1-A. No
`DOCS/calculations` worksheet derives it (`federal-standard-deduction-age-65` only warns not to confuse the two). It
matters twice in 2026: inside the sizing (the combined reading moves the root by 5,503.71) and in the year's tax
(combined: senior 10,059.87 at a different conversion; per person: 8,534.12).

**B1. The fixed-point seed and evaluation count.** Stated only in `annualFundingFixedPoint.ts` (header and the
`spendingUsesBeforeTax` doc); not observable from the row without ACA. Row 99 records the mechanism; no test should pin it.

**B2. What "cash inflows" means in `surplusInvested`.** As the siblings found: the doc and worksheet do not say whether
need-based withdrawals are inflows; the code excludes them (`annualFundingApplicationAndClosePhase.ts` lines 1068,
1190). Row 101 uses the code's reading: 0 by a 47,817.12 margin, not by cancellation.

**B3. Medicare start for a first-of-the-month birthday.** Both are born on January 1; the prior-month eligibility rule
is not modeled (`annualHealthcareExpenses.ts` in-body comment at lines 120–121). No effect at 73 and 71.

**B4. The claim factor is a float.** 1 + 12 × (2/3)/100 is computed in binary floating point: 12 × fl(2/3) is exactly
halfway between two doubles and rounds to 8, so the factor is fl(1.08), Morgan's monthly benefit is exactly 2,700, and
Riley's is 1,944.0000000000002 (her annual 23,328.000000000004). The household sum still rounds to exactly 55,728. The
0.005 tolerance covers every such residue.

**B5. Twelve Medicare months at 66 or older is stated only in code.** As the siblings found (`annualHealthcareExpenses`
body). Unambiguous.

**B6. The trim warning cannot be a walkthrough row.** `WalkthroughRow.select` reads `(year, plan)`; the warning lives on
`ProjectionResult.warnings`. If the page quotes the warning, the test should check `result.warnings` separately.

**B7. Section 4 is an estimate, not a derivation.** Its figures come from my own simplified forward loop and are not to
be pinned.

---

## 4. Suggested later year: **2029** (instructive, not a knife-edge), with **2033** as the third

**What happens after 2026, in outline.** 2027 is a stand-in year (brackets, standard deduction and age-65 additions
indexed by 1.025; the §86 tiers and the senior-deduction threshold unindexed). Cash has only 32,826.54 left, so 2027 is
the year **cash runs out and the first need-based traditional withdrawal appears**, from Morgan's IRA first (Plan order
within the traditional category), and the fixed point iterates because that draw is taxable. 2028 is the **first year
the IRMAA lookback reads a projected MAGI**, 2026's 178,882.35 from row 68 (source `projected`), against a tier-1 floor
of 229,036.25: tier 0. It is also Riley's first RMD year, so the QCD is split between the two owners by RMD share, and
the last year of the senior deduction. The brief's description of 2029 ("the lookback reads a projected MAGI that
includes a conversion") is therefore first true in 2028; 2029 adds the senior deduction's expiry.

**2029: instructive, and not a knife-edge.**
- The senior deduction is gone (2029 > `lastApplicableYear` 2028), so the sizing root moves to where taxable income =
  AGI − the indexed standard deduction alone.
- The lookback reads 2027's projected MAGI, which includes a conversion and the first traditional draw: about 194,728
  against a floor of 218,000 × 1.025³ = 234,762.16, so tier 0 with about 40,034 of headroom. That margin is wide, so it
  is not a knife-edge, but it also means the premiums cannot show the lookback; only the three lookback fields can.
- Both spouses take RMDs (Morgan at 76, divisor 23.7; Riley at 74, divisor 25.5), and the QCD, 10,000 × 1.025³ =
  10,768.91, is split between them by RMD share (about 4,543 from Morgan's, 6,226 from Riley's).
- The owner weights have moved: Morgan's post-RMD balance is about 289,448 against Riley's 428,103, so Morgan's share
  of the household amount falls to about 40%, and the conversion to about 78,828.
- Nothing sits near a threshold in my estimate: taxable income about 166,527 against an indexed 22% top of about
  227,654.68; taxable SS capped with a wide margin; Morgan's IRA covers both the conversion and the draw.
- Cost of deriving it by hand: 2027 and 2028 must be derived first, each with a traditional-draw fixed point.

**2033: instructive, not a knife-edge, but a longer chain.** Morgan turns 80, so the 0.85 phase applies (base about
90,000 × 1.025⁷ × 0.85 = 90,934.46). Morgan's IRA is empty from the end of 2031 in my estimate, so Riley is the only
convertible owner: the household amount (about 232,335) is still sized and published as
`aggregateRothConversionAllocationDesired`, and all of it is trimmed, so `rothConversion` is 0 inside the window, the
end state of A3 and exactly the case the `aggregateRothConversionAllocationBalances` doc describes ("the year then
publishes this snapshot beside a `rothConversion` of zero"). The QCD comes entirely from Riley's RMD; taxable Social
Security returns to the phase-in formula (about 34,403, below its cap of about 56,307); taxable income is in the 12%
band. None of it is near a threshold, but it needs the whole 2027–2032 chain.

**Rough figures** (my own forward loop on the same contracts; an estimate to orient the next derivation, not a
derivation; a test must not pin them):

| Year | Conversion (sized → executed) | Need-based traditional draw | AGI / MAGI | Senior | Taxable income | Tax | Lookback MAGI (year) vs tier-1 floor |
|---|---|---|---|---|---|---|---|
| 2027 | 191,772.98 → 109,869.90 | 23,558.50 (cash exhausted at 32,826.54) | 194,727.92 | 6,632.65 | 151,707.77 | 22,535.31 | 0 (2025, `planFallback`) vs 223,450 |
| 2028 | 185,144.15 → 93,519.25 | 51,804.23 | 219,578.64 | 3,650.56 | 178,630.89 | 28,187.38 | 178,882.35 (2026) vs 229,036.25 |
| 2029 | 195,417.58 → 78,828.19 | 55,461.80 | 204,756.70 | 0 | 166,527.08 | 25,246.76 | 194,727.92 (2027) vs 234,762.16 |
| 2030 | 205,896.32 → 54,645.62 | 55,555.98 | 176,836.68 | 0 | 137,651.32 | 18,609.37 | 219,578.64 (2028) vs 240,631.21 |
| 2031 | 215,783.58 → 20,572.00 | 54,237.61 (Morgan's IRA empties) | 138,370.71 | 0 | 98,205.72 | 11,223.51 | 204,756.70 (2029) vs 246,646.99 |
| 2033 | 232,335.28 → 0 | 39,448.67 (from Riley's IRA) | 78,695.87 | 0 | 36,497.53 | 3,790.11 | 138,370.71 (2031) vs 259,133.49 |

No year in the window reaches an IRMAA surcharge. Under the "bracket is filled" wrong reading, 2026's MAGI (247,232)
would put 2028 in tier 1.

**Loose whole-run cross-check (not evidence for any 2026 figure other than the conversion).** My loop's six executed
conversions, 115,098.46 + 109,869.90 + 93,519.25 + 78,828.19 + 54,645.62 + 20,572.00, sum to **472,533.42**, and the
example's published whole-run `lifetimeRoth` (`examples.golden.test.ts` line 147) is **472,533.42**. Under the
"bracket is filled" reading the 2026 conversion alone would be 183,448.24, and the sum would be far larger. The agreement
supports the readings used here together: the owner split with Riley's share trimmed, the per-person senior phase-out,
the QCD routed from Morgan's RMD, cash first, then Morgan's IRA before Riley's for need-based draws. Agreement to the
cent is partly luck: the loop rounds each Morgan share from a float product rather than through the engine's integer
cent weights. I did not check `lifetimeTax` or `endingInvestable`, which need the survivor years 2046–2049.

---

# Part II: year 2029 by hand (with 2027 and 2028 as bridges)

Independent hand derivation of the later year that section 4 of part I above recommends for the curated example
`bracket-fill-roth`, whose rows are the second table in
`packages/planner-ui/src/planner/examples/walkthroughs/bracketFillRoth.walkthrough.ts`. Section numbers below are
part II's own; "the 2026 document" and "part I" both mean the sections above.

**Provenance.** Derived 2026-09-22 by Claude (Opus 5.5 subagent) against the committed tree at `e814bd02` (the
content of RetireGolden #732 as merged, "the owner split starts from the bisection landing's cents, as the engine
does"; the three files that differ at engine main `faa68edc` are not on this plan's path). I start
from the approved 2026 table (`bracket-fill-roth.md` rows 1–128, approved in `REVIEW-2026-09-22.md`) and take its
closing balances as given. I did not run the engine, run any test, or execute any TypeScript or JavaScript, and I
modified no repository file. I did the arithmetic by hand and checked it in exact rationals (Python `fractions`).

Three steps in these years land where a loop stops, not where a closed form says: the conversion sizer's bisection
(`strategies/rothConversion.ts#sizeRothConversion`), the funding coordinator's direct iteration and bisection
(`projection/internal/annualFundingFixedPoint.ts`), and the exact-cent owner split
(`actions/aggregateRothConversionOwnerAllocation.ts`). I replayed those three in Python IEEE-754 doubles and integers,
written from the loop text. The replay is my own arithmetic, not engine code. **Calibration:** the same replay
reproduces the approved 2026 figures bit for bit: household landing 384,718,853,225/2,097,152, cent split
11,509,846 / 6,834,978, closing balances 32,826.53987494642 / 586,410.7679433962 / 420,000 / 173,353.383, investable
1,212,590.6908183428.

I did not open `examples.golden.test.ts`, the evidence JSON under `DOCS/operations/walkthroughs/`, the example's
test file, or anything else that could carry engine output for this example. The one engine-output figure I use is
the whole-run `lifetimeRoth` of 472,533.42, as quoted in the approved derivation's section 4, and I use it only as a
loose after-the-fact check (section 6, A2). Where no contract says enough I read the function body, and the source
column says "(body)".

**Rounding and tolerance (read this before writing rows).** The convention is the same as 2026: the ledger carries
unrounded binary-float dollars, and each figure below is given exact, then rounded half-up to the cent for display.
A test compares the exact value at `ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` = 0.005 (`projection/moneyTolerance.ts`
line 11) unless the row says otherwise. Three things are new in these years:

1. **The funding fixed point accepts a half-cent residual, not a half-cent withdrawal.** The coordinator stops when
   |requiredNeed − need| ≤ 0.005. With a marginal tax cost c per withdrawn dollar, that puts the accepted need within
   0.005/(1 − c) of the true fixed point: 0.00663 in 2027 and 2028 (c = 22% × 1.12 = 24.64%) and 0.00641 in 2029
   (c = 22%). In none of the three years does it converge within its 8 direct evaluations (the error shrinks only
   about 4× per evaluation), so every landing comes from its bisection. **The 2029 landing is 0.0063129 below the
   closed-form fixed point**, with residual +0.0049241 (accepted with 0.0000759 to spare). Eight 2029 rows therefore
   sit more than 0.005 from their closed-form values: the need-based draw, `withdrawals.traditional`,
   `withdrawals.total`, AGI (= `magi`), taxable income, and, grown at 5%, Morgan's IRA close, `investableTotal` and
   `netWorth`. The table gives the exact consequences of the traced landing as its values and the closed form next
   to every affected row (section 6, A1); the rows module holds the closed forms within 0.005 / (1 − c), and that
   band grown at 5% for the balances.
2. **The household amount is the sizing bisection's lower bound.** As in 2026, hand = S\* with tolerance 0.01 and
   `bound: 'below'`.
3. **The executed conversion is cent-quantized, and no year's cents survive every landing the contracts allow.**
   2029's 78,828.19 is the same for every 2029 sizing landing while Morgan's 2028 close is as the ledger holds it;
   but the 2027 and 2028 draw landings the contracts allow can raise that close by 0.0095–0.0137, which with a low
   2029 sizing landing gives 78,828.18, and with the 2027 and 2028 conversion cents also free 78,828.20 is reachable
   (row 34; the check's §2). 2027's 109,869.91 and 2028's 93,519.25 each depend on where that year's own bisection
   landed: a landing lower in the one-cent band the contract allows gives 109,869.90 or 93,519.24. 2029 inherits the
   traced 2027 and 2028 values. The engine is deterministic and the replay follows its loop text, so the traced chain
   is what the ledger holds; the rows module takes the 2028 closes and the executed 2027 and 2028 conversions as the
   ledger holds them and holds 2029's executed conversion to $0.01 (section 6, A2).

---


**Revision 1 (2026-09-23).** Revised after the independent check (`REVIEW-2026-09-22.md`, the "year 2029" section
for this example), which agreed with every figure and rejected on four narrow points, each corrected here as its §2–§3
state: row 34's robustness claim now says the executed conversion is robust only while the 2029 opening balance is
pinned (the 2027 and 2028 draw landings the contracts allow can move it down a cent with a low 2029 landing, and up
a cent once the 2027 and 2028 conversion cents are free too); two figures in the
wrong-readings table were each a cent off (221,150.83 and 3,527.55); the senior-deduction expiry test is on line 371
of `federalTax.ts`; row 31's decimal spellings are not the shortest ones JavaScript prints (the cents are
unaffected); and the list of rows more than 0.005 from their closed forms now includes Morgan's IRA close,
`investableTotal` and `netWorth`. The rows module holds the closed forms within the bands the published contracts
give (see the check's §1c) rather than pinning the ledger's landings. No figure changed.

**Revision 3 (2026-09-23).** After the pull-request review: section 7's hand-values bullet now says the rows module
writes the closed forms and takes only the 2028 closes and the executed conversions from the ledger; the traced
landings are listed for reference. No figure changed.

**Revision 2 (2026-09-23).** Revised after the re-check of revision 1: the three passages that still recommended
pinning the traced values at 0.005 (rounding-note point 3, section 6 A1 and section 7's tolerances bullet) and the
last wrong-readings row now say what the rows module does; the rows list reads eight; row 31's note says what row 30
shows; and the one-cent wording matches row 34. No figure changed.

## 1. What changes after 2026

The inputs are those of `bracket-fill-roth.md` section 1 (Morgan born 1953-01-01, Riley born 1955-01-01, MFJ,
Florida; cash 80,000 at 2%; Morgan's IRA 700,000, Riley's IRA 400,000 and Morgan's Roth IRA 50,000, all at 5%; PIAs
of 2,500 and 1,800 claimed at 67; fill to the top of the 22% bracket from 2026 to 2034; QCD 10,000 in today's dollars;
spending 90,000 with the 0.85 phase from Morgan's 80 (Morgan named by `expenses.phasesAgeOf` since schema v7); Medicare extras 250 a month each; inflation 2.5%, health extra 3%).

### 1a. Factors and the stand-in pack

| Year | n | General factor `inflFactorFrom(2026, y)` | Health factor `healthInflFactorFrom(2026, y)` | Pack |
|---|---|---|---|---|
| 2027 | 1 | 1.025 | 1.055 | 2026 pack as stand-in (`isStandIn` true), indexing scale 1.025 |
| 2028 | 2 | 1.050625 | 1.113025 | same, scale 1.050625 |
| 2029 | 3 | **1.076890625** (float 1.0768906249999999) | **1.174241375** (float 1.1742413749999998) | same, scale 1.076890625 |

Sources: `simulate.ts` lines 515–535 (a per-year product of 1 + 0.025, and of 1 + 0.025 + 0.03 for health);
`params/index.ts#packForYear` (line 48: a year past the latest pack gets the latest pack with `isStandIn: true`);
`simulate.ts#limitScale` (line 542) → `params/indexingScale.ts#indexingScaleFor` (above the latest pack year the scale
is the cumulative general factor from the pack year). The conversion sizer receives
`inflFactorFrom(pack.year, year)` (`annualAggregateRothConversionPhase.ts` line 494) and the funding solve receives
`limitGrowth`. With one pack and no market series the two are the same number. The factor is published as
`YearResult.inflationScale` (`types/result.ts` lines 77–82).

The general factor carries the Social Security COLA under `matchInflation` (`simulate.ts` lines 1653–1656), base
spending, the QCD request, the QCD per-donor cap (`limitGrowth`), and the lower IRMAA floors. The health factor
carries the Part B premium (`healthInflFactorFrom(pack.year, year)`, `annualHealthcareExpenses.ts` line 169) and the
extras (from the start year, line 185). The start year is the pack year, so the two agree (`YearExpenses.healthcare`
doc, `yearLedger.ts` lines 100–115).

### 1b. Indexed and unindexed figures (married filing jointly)

| Figure | 2026 | 2027 | 2028 | 2029 | Rule |
|---|---|---|---|---|---|
| 12% bracket starts | 24,800 | 25,420 | 26,055.50 | 26,706.8875 | `indexFederalTaxPack` (brackets) |
| 22% bracket starts | 100,800 | 103,320 | 105,903 | 108,550.575 | same |
| 24% bracket starts (**the conversion ceiling**) | 211,400 | 216,685 | 222,102.125 | **227,654.678125** | same; `ceilingFor` indexes the ladder the same way (`rothConversion.ts` lines 114–124) |
| Standard deduction + 2 × age-65 addition | 32,200 + 3,300 = 35,500 | 33,005 + 3,382.50 = 36,387.50 | 33,830.125 + 3,467.0625 = 37,297.1875 | 34,675.878125 + 3,553.7390625 = **38,229.6171875** | both indexed |
| AMT exemption (phase-out start) | 140,200 (1,000,000) | 143,705 (1,025,000) | 147,297.625 (1,050,625) | 150,980.065625 (1,076,890.625) | indexed |
| 15% LTCG rate starts | 98,900 | 101,372.50 | 103,906.8125 | 106,504.4828125 | indexed |
| IRMAA tier-1 floor | 218,000 | 223,450 | 229,036.25 | **234,762.15625** | × general factor, unrounded (`irmaaTierThreshold`, lower-row branch) |
| QCD request (household) | 10,000 | 10,250 | 10,506.25 | 10,768.90625 | `qcdAnnual × inflFactor` |
| QCD cap per donor | 111,000 | 113,775 | 116,619.375 | 119,534.859375 | `qcdAnnualLimit × limitGrowth` |
| Part B per person per year (tier 0) | 2,434.80 | 2,568.714 | 2,709.99327 | 2,859.04289985 | 202.90 × 12 × health factor |
| Medicare extras per person per year | 3,000 | 3,165 | 3,339.075 | 3,522.724125 | 250 × 12 × health factor |

**Not indexed** (the `indexFederalTaxPack` doc, `params/index.ts` lines 54–101, "Figures deliberately left alone";
domain rules §1, "Indexing in projected years"): the §86 tiers 32,000 / 44,000; the senior deduction (6,000 per
person, phase-out from 150,000 MAGI at 6%) **and its `lastApplicableYear` 2028**; the NIIT threshold 250,000.

### 1c. Order of the year, and the three loops

The year runs ages → income → expenses → contributions → RMDs and QCDs → Roth conversions → the fixed-point
tax/withdrawal iteration → flows → growth → snapshot (`simulate.ts` header, lines 13–17). **The conversion is sized
before the funding solve, so it never sees the need-based IRA draw.**

- **Sizing** (`rothConversion.ts` lines 146–186, body): `hi = max(ceiling − metric(0), 1,000)`, doubled while
  `metric(hi) ≤ ceiling` (never here), then halved while `hi − lo > 0.01`. It returns `lo`.
- **Owner split** (allocation module lines 343–408, body): the household amount and each owner's post-RMD
  convertible balance are converted to cents (the float's decimal spelling rounded half-up,
  `planBalanceAdapter.ts` lines 25–54), then split by `exactCentLargestRemainderSlices`. An owner with no Roth IRA is
  trimmed.
- **Funding fixed point** (`annualFundingFixedPoint.ts` lines 19 and 105–206, body): it is seeded with the pre-tax
  need and runs up to 8 direct evaluations. If none has |residual| ≤ 0.005, it bisects over [0, U], where
  U = max(1, n₇, f(n₇)) is doubled while its residual exceeds 0.005. It returns the first midpoint with
  |f(n) − n| ≤ 0.005.

---

## 2. Bridge: 2027 (every figure 2029 depends on)

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| B1 | Ages; filing; people 65+ | Morgan 74, Riley 72; MFJ; 2 | 2027 − 1953; 2027 − 1955 | as 2026 rows 1–6 |
| B2 | Social Security | 33,210.00 + 23,911.20 = **57,121.20** | 32,400 × 1.025; 23,328 × 1.025. Half of Morgan's PIA stays below Riley's own benefit, so there is no spousal top-up | `YearIncomes.socialSecurity` doc (`yearLedger.ts` lines 35–49); `simulate.ts` 1653–1656 |
| B3 | Base spending / healthcare / `expenses.total` | 92,250.00 / 11,467.428 / **103,717.428** | 90,000 × 1.025; 2 × (2,568.714 + 3,165) | worksheets `spending-base-annual`, `spending-healthcare-annual` |
| B4 | IRMAA | lookback 2025, `planFallback`, 0; floor 223,450; tier 0 | 2025 is before the ledger; `recentAnnualMagi` is 0 | `YearResult.magi` doc ("the first two projection years fall back"); worksheet `irmaa-lookback-selection` (its second-year case) |
| B5 | RMD | Morgan **22,996.5007036626** (586,410.7679433962 ÷ 25.5, age 74); Riley none (72) | prior December 31 = the 2026 close | `rmd/rmd.ts` line 51; `year2026.rmd.uniformLifetimeTable` |
| B6 | QCD | **10,250**, all from Morgan's RMD | request 10,000 × 1.025; cap 2 × 113,775. Both are donors (74 and 72), but only Morgan has an owned-IRA RMD, so the whole from-RMD gift is his. Beyond-RMD part 0, so Riley's IRA is not debited | `annualLegacyQcdGiftPlan.ts` lines 104–160 (body) |
| B7 | Income before conversion | **12,746.5007036626** | 22,996.5007036626 − 10,250 | `annualAggregateRothConversionPhase.ts` lines 310–325 (body) |
| B8 | Closed-form sizing root | S\* = **191,772.9792963374** | Taxable income at zero conversion is 0. At the root, taxable Social Security is capped (0.85 × 57,121.20 = 48,553.02) and MAGI exceeds 250,000, so both senior deductions are 0 and TI = AGI − 36,387.50. So AGI\* = 216,685 + 36,387.50 = 253,072.50, and S\* = 253,072.50 − 48,553.02 − 12,746.5007036626 | `federalTax.ts#seniorDeductionAmount` (line 363); `rothConversion.ts#metricFor` |
| B9 | Bisection landing = `aggregateRothConversionAllocationDesired` | **191,772.97770470378** (= 6,589,269,339,985,919/2³⁵); S\* − lo = 0.0015916 | hi = 216,684.99999999997 (the float of 211,400 × 1.025); no doubling; 25 halvings; final width 0.0064577 | `rothConversion.ts` lines 173–186 (body) |
| B10 | Owner split | A = 19,177,298 cents; weights 56,341,427 (563,414.2672397336) and 42,000,000; Morgan **10,986,991** (exact share 10,986,990.6131); Riley 8,190,307 (81,903.07), dropped | largest remainder; Riley holds no Roth | allocation module lines 343–408 (body); registry `irc-408-d-3-A-i-conversion-benefits-the-distributee` |
| B11 | **`rothConversion`** | **109,869.91**, out of `--ira-m` into `--roth` | **Not robust.** The contract allows any lo in (S\* − 0.01, S\*]. A landing below 191,772.975 rounds to A = 19,177,297, which gives 10,986,990 (**109,869.90**) | section 6, A2 |
| B12 | Ordinary base / cash inflows / pre-tax need | 122,616.4107036626 / 69,867.7007036626 / 33,849.7272963374 | 12,746.5007 + 109,869.91; 57,121.20 + 22,996.5007 − 10,250; 103,717.428 − 69,867.7007 | `annualFundingApplicationAndClosePhase.ts` lines 682, 709–718, 1058 |
| B13 | Which accounts fund the need | **All of the cash** (32,826.5398749464), then **Morgan's IRA** (`--ira-m`, the first traditional account in Plan order). Riley's IRA is not touched | cash runs out this year | `annualWithdrawalPlanning.ts` lines 67, 225–270 (body) |
| B14 | Fixed point | closed form n\* = 56,385.0392735311; **engine landing 56,385.0422776630** (= 968,687,650,264,559/2³⁴), residual −0.0022639 | Each drawn dollar costs 24.64% (22% × 1.12, senior phase-out). 8 direct evaluations; the last residual is 0.9365. U = 2 × 56,384.7330848 = 112,769.4661696; the 23rd midpoint is accepted; 34 evaluations in all | `annualFundingFixedPoint.ts` lines 105–206 (body) |
| B15 | Need-based traditional draw | **23,558.5024027165** (closed form 23,558.4993985847) | landing − cash | — |
| B16 | Taxable SS; AGI = `magi` | 48,553.02 (cap; the formula gives 117,125.19); **194,727.9331063791** | ordinary 146,174.9131063791 + 48,553.02 | `federalTax.ts#taxableSocialSecurity`; `YearResult.magi` doc |
| B17 | Senior; deduction; taxable income | 6,632.6480272345; 43,020.1480272345; **151,707.7850791446** | senior = 2 × (6,000 − 0.06 × 44,727.9331) | `federalTax.ts` lines 363–380 |
| B18 | `tax` | 2,542 + 9,348 + 10,645.3127174118 = **22,535.3127174118** (closed form 22,535.3119771937) | AMT 0 (26% × (194,727.93 − 143,705) = 13,265.96); Florida 0 | worksheets `federal-ordinary-bracket-tax`, `federal-amt-screen` (method) |
| B19 | 22% band left empty | 64,977.21 | 216,685 − 151,707.785 | — |
| B20 | Need; withdrawals | `netPortfolioNeed` 69,131.5407174118; cash 32,826.5398749464; traditional 46,555.0031063791 (23,558.5024 + 22,996.5007); total 79,381.5429813255; surplus 0 | The landing withdraws 0.0022639 more than needed. No account receives it, because `surplusInvested` counts only inflows | `YearWithdrawals.total` doc; `annualFundingApplicationAndClosePhase.ts` line 1190 |
| B21 | Closing balances | cash **0**; Morgan **451,485.1475788680** (= 429,985.8548370171 × 1.05); Riley **441,000**; Roth **297,384.45765** (= (173,353.383 + 109,869.91) × 1.05); investable 1,189,869.6052288678 | Morgan pre-growth = 586,410.7679433962 − 22,996.5007036626 − 109,869.91 − 23,558.5024027165. At the closed-form n\*, Morgan's close would be 451,485.1507332064 | `annualPostSolveAccountGrowth.ts` line 137 |
| B22 | Carried into 2029 | the 2027 `magi` 194,727.9331063791 is the 2029 IRMAA base; Riley's 441,000 is her first-RMD base | | `YearResult.magi` doc |

## 3. Bridge: 2028

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| C1 | Ages; filing; people 65+ | Morgan 75, Riley **73** (her first RMD year); MFJ; 2 | 1955 cohort applicable age 73 | `params/index.ts#rmdStartAgeForBirthYear` (line 137); domain rules §6 |
| C2 | Social Security | 34,040.25 + 24,508.98 = **58,549.23** | × 1.050625 | as B2 |
| C3 | Base / healthcare / total | 94,556.25 / 12,098.13654 / **106,654.38654** | 2 × (2,709.99327 + 3,339.075) | as B3 |
| C4 | IRMAA | lookback **2026, `projected`, 178,882.3543396226** (2026 row 68); floor 229,036.25; tier 0; headroom 50,153.8957 | the first year that reads a ledger MAGI | `simulate.ts#resolveMagiFor` (lines 867–878) |
| C5 | RMDs | Morgan **18,353.0547796288** (451,485.1475788680 ÷ 24.6); Riley **16,641.5094339623** (= 882,000/53 = 441,000 ÷ 26.5), taken in 2028; total 34,994.5642135910 | No first-year deferral election is passed, so the first-year amount is taken in the year it arises | `SimulateOptions.rmdFirstYearDeferrals` doc; `annualOwnerRmdPlan.ts` line 226 (body); domain rules §6 ("First-year April 1 split") |
| C6 | QCD 10,506.25 | Morgan **5,510.0495208792**, Riley **4,996.2004791208** | Morgan (`--p1`, first in sorted id order) gets 10,506.25 × 18,353.0548 / 34,994.5642; Riley (last) gets the remainder | `annualLegacyQcdGiftPlan.ts` lines 108–150 (body) |
| C7 | Income before conversion | **24,488.3142135910** | 34,994.5642 − 10,506.25 | as B7 |
| C8 | Closed-form root | S\* = **185,144.1527864090** | AGI\* = 222,102.125 + 37,297.1875 = 259,399.3125 (> 250,000, so no senior deduction at the root); cap 49,766.8455 | as B8 |
| C9 | Landing | **185,144.14927251262** (= 6,361,504,529,369,471/2³⁵); S\* − lo = 0.0035139; width 0.0066192 | 25 halvings | as B9 |
| C10 | Owner split | A = 18,514,415; weights 43,313,209 (433,132.0927992392) and 42,435,849 (424,358.4905660377); Morgan **9,351,925** (exact 9,351,924.6172); Riley 9,162,490 (91,624.90), dropped | | as B10 |
| C11 | **`rothConversion`** | **93,519.25** | Robust to the 2027 landing (a weight of 43,313,209 or 43,313,210 gives the same slice), **not** to its own: a landing below 185,144.145 gives A = 18,514,414 and **93,519.24** | section 6, A2 |
| C12 | Ordinary base / inflows / pre-tax need | 118,007.5642135910 / 83,037.5442135910 / 23,616.8423264090 | cash is 0, so the whole need comes from Morgan's IRA | as B12–B13 |
| C13 | Fixed point | closed form n\* = 51,804.2272158145; **landing 51,804.2271129729** (= 1,779,979,689,958,201/2³⁵), residual +0.0000775 | 34 evaluations | as B14 |
| C14 | Taxable SS; AGI = `magi` | 49,766.8455 (cap); **219,578.6368265639** | ordinary 169,811.7913265639 | as B16 |
| C15 | Senior; deduction; TI | **3,650.5635808123** (the senior deduction's last year); 40,947.7510808123; **178,630.8857457516** | 2 × (6,000 − 0.06 × 69,578.6368) | as B17 |
| C16 | `tax` | 2,605.55 + 9,581.70 + 16,000.1348640654 = **28,187.3848640654** | AMT 0 (18,793.06 < 28,187.38) | as B18 |
| C17 | Need; withdrawals | `netPortfolioNeed` 76,292.5414040654; traditional = total = 86,798.7913265640 (51,804.2271 + 34,994.5642); cash 0 | | |
| C18 | Closing balances | Morgan **302,199.0464705796** (= 287,808.6156862663 × 1.05); Riley **445,576.4150943396** (= 23,615,550/53); Roth **410,448.8930325**; cash 0; investable 1,158,224.3545974193 | At the closed-form fixed points of 2027 and 2028, Morgan's close would be 302,199.0496746512 (+0.0032) | |

---

## 4. Year 2029 in full

"Tol." is the absolute tolerance for a test row, against the **Value** column, which is the exact value under the
traced landings. A "closed form" entry is the value at the exact fixed point (or root) with the same opening
balances. "Chain" is the value with every year's fixed point exact, from 2026 on.

### 4a. Timeline and pack

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 1 | Morgan's `ageAttained` | **76** | 2029 − 1953 | `PersonYearState.ageAttained` | exact |
| 2 | Riley's `ageAttained` | **74** | 2029 − 1955 | same | exact |
| 3 | `filingStatus`; people 65+ | `marriedFilingJointly`; 2 | both alive | `YearResult.filingStatus` doc; `annualAggregateRothConversionPhase.ts` line 302 | exact |
| 4 | Pack | the 2026 pack standing in (`isStandIn`) | no 2029 pack is published | `params/index.ts#packForYear` (line 48) | — |
| 5 | **`inflationScale`** | **1.076890625** | 1.025³, a per-year product | `YearResult.inflationScale` doc; `simulate.ts` 515–531 | 1e-12 |
| 6 | Health factor | 1.174241375 | 1.055³ | `simulate.ts` 533–535 | — |
| 7 | Indexed federal figures | ceiling 227,654.678125; deduction 38,229.6171875; AMT exemption 150,980.065625; LTCG 15% start 106,504.4828125 | table 1b | `params/index.ts#indexFederalTaxPack` (line 102 and its doc); `federalTax.ts` line 512 | — |
| 8 | Senior deduction | **none** | 2029 > `lastApplicableYear` 2028 (`indexFederalTaxPack` copies the rule unchanged) | `federalTax.ts#seniorDeductionAmount` line 371 ("`year > rule.lastApplicableYear`", the guard that returns 0); `year2026.ts` `seniorDeduction`; domain rules §1 ("tax years 2025–2028") | — |
| 9 | Spending phase | **inactive** | keyed on Morgan, the primary person: 76 < 80; first applies in 2033 | `annualLifestyleLayers.ts` (body, `primaryAge >= phase.fromAge`); `expensePhaseSchema.fromAge` doc | — |

### 4b. Social Security

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 10 | COLA factor | 1.076890625 | `matchInflation`: the general factor from the start year | `YearIncomes.socialSecurity` doc; worksheet `social-security-cola-factor` (fixed-rate case, method) | — |
| 11 | Morgan's stream (`--ss-m`, `own-retirement`) | **34,891.26** (exact 34,891.25625) | 2,500 × 1.08 × 12 × 1.076890625 | worksheet `social-security-benefit-annual`; 2026 rows 8–11 | 0.005 |
| 12 | Riley's stream (`--ss-r`, `own-retirement`) | **25,121.70** (exact 25,121.7045) | 1,800 × 1.08 × 12 × 1.076890625. The spousal candidate is still below her own benefit (half of Morgan's PIA, 1,250, against her 1,944, both × COLA) | 2026 rows 12–19 | 0.005 |
| 13 | **`incomes.socialSecurity`** = **`incomes.total`** | **60,012.96** (exact 60,012.96075) | 55,728 × 1.076890625; no other income | `YearIncomes.total` doc; worksheet `income-total-annual` | 0.005 |

### 4c. RMDs and the QCD

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 14 | Morgan's RMD | **12,751.01** (exact 12,751.0146190118) | 302,199.0464705796 (row C18) ÷ 23.7 (Uniform Lifetime, age 76) | `rmd/rmd.ts` line 51; `simulate.ts` line 1354 ("Prior Dec 31 balances"); worksheet `rmd-uniform-lifetime-divisor` | 0.005 |
| 15 | Riley's RMD | **17,473.58** (exact 926,100/53 = 17,473.5849056604) | 445,576.4150943396 (= 23,615,550/53) ÷ 25.5 (age 74). Her second RMD year. Uniform table, because `spouseSoleBeneficiary` is absent | as row 14; 2026 row 25 | 0.005 |
| 16 | **`rmd`** | **30,224.60** (exact 30,224.5995246722) | 12,751.0146 + 17,473.5849 | `YearResult.rmd` doc | 0.005 |
| 17 | QCD request, donors, caps | 10,768.90625; donors both (76, 74); cap 119,534.859375 each | 10,000 × 1.076890625; `qcdAnnual` is one household figure | worksheet `qcd-limit-and-age-proxy`; `annualLegacyQcdGiftPlan.ts` lines 92–107 (body); 2026 A6 | — |
| 18 | **QCD routing rule** (both owners now have an RMD) | Morgan **4,543.1364909377**; Riley **6,225.7697590623**; beyond-RMD 0 | The from-RMD gift is min(request, owned-IRA RMD total) = 10,768.90625. It is attributed to owners in person-id order (`--p1` Morgan, then `--p2` Riley). Each owner except the last gets gift × own RMD ÷ RMD total, capped by that owner's own RMD and remaining donor limit; the last owner takes the remainder. Morgan: 10,768.90625 × 12,751.0146 / 30,224.5995 | `annualLegacyQcdGiftPlan.ts` lines 108–150 (body); call-site comment `annualForcedDistributionQcdAndRetirementActionsPhase.ts` lines 1231–1239 | 0.005 (not a year-row field) |
| 19 | **`qcd`** | **10,768.91** (exact 10,768.90625) | 4,543.1365 + 6,225.7698 | `YearResult.qcd` doc | 0.005 |
| 20 | QCD income offset | 10,768.90625 | Each owner's qualified slice is their whole gift (no basis) | worksheet `qcd-income-offset-qualified-slice`; `YearResult.qcd` doc | — |
| 21 | RMD cash reaching the household | 19,455.6932746722 | 30,224.5995 − 10,768.90625 | `YearResult.qcd` doc ("`rmd` stays gross") | — |

### 4d. The Roth conversion: sized for the household, executed for Morgan only

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 22 | Strategy active | yes | 2029 ∈ [2026, 2034]; no named conversion | `annualAggregateRothConversionTargetPlan.ts` (body) | — |
| 23 | Ordinary income before the conversion | **19,455.6932746722** | RMD 30,224.5995 − QCD offset 10,768.90625, nothing else | `ConversionSizingInput.ordinaryIncomeBase` doc; `annualAggregateRothConversionPhase.ts` lines 310–325 (body) | — |
| 24 | Other sizing inputs | gross SS 60,012.96075; people 65+ 2; scale 1.076890625; no itemized deductions; gains 0. **The need-based draw and the year's tax are not inputs** | sizing runs before the funding solve | the sizing block, `annualAggregateRothConversionPhase.ts` lines 484–504 (body); `simulate.ts` header | — |
| 25 | Metric at zero conversion | **0** | provisional 49,462.1736 → taxable SS = 0.85 × 5,462.1736 + 6,000 = 10,642.8476; AGI 30,098.5409 < 38,229.6172 | `federalTax.ts#computeFederalTax` | — |
| 26 | Ceiling | **227,654.678125** | the 24% bracket's lower bound × 1.076890625 | `rothConversion.ts#ceilingFor` lines 114–124 | — |
| 27 | Closed-form root | **S\* = 195,417.5854003278** | At every candidate there is no senior deduction (expired) and taxable SS is capped at 0.85 × 60,012.96075 = 51,011.0166375, so TI = AGI − 38,229.6171875. AGI\* = 227,654.678125 + 38,229.6171875 = 265,884.2953125; S\* = 265,884.2953125 − 51,011.0166375 − 19,455.6932746722 | rows 23–26 | — |
| 28 | Bisection trace | lo = **3,357,248,438,267,449/2³⁴ = 195,417.5786969396867789328…** | hi starts at 227,654.67812499998 and never doubles. 25 halvings, final width 0.0067846. The last two midpoints, 195,417.5922662 (TI +0.0068659 over the ceiling) and 195,417.5854816 (TI +0.0000812 over), both become `hi`. S\* − lo = 0.0067034. No comparison was within 1e-5 of a flip | `rothConversion.ts` lines 173–186 (body); `YearResult.rothConversion` doc ("to $0.01, the lower bound") | — |
| 29 | **`aggregateRothConversionAllocationDesired`** | **195,417.58** (exact lo above) | lo; no safety-net trim (floor 0) | `YearResult.aggregateRothConversionAllocationDesired` doc | **hand S\* = 195,417.5854003278, tolerance 0.01, `bound: 'below'`** |
| 30 | `aggregateRothConversionAllocationBalances` | `--ira-m` 289,448.0318515678; `--ira-r` 428,102.8301886792; `--roth` 410,448.8930325 (published, carries no weight) | post-RMD, before any drain | `YearResult.aggregateRothConversionAllocationBalances` doc; `annualAggregateRothConversionPlan.ts` lines 202–209 (body) | 0.005 each |
| 31 | The split in cents | A = **19,541,758**; Morgan's weight **28,944,803**; Riley's **42,810,283**; total 71,755,086 | the shortest decimal spellings JavaScript prints for the three doubles (row 30 shows the exact values to ten places, not the stored doubles; the cents are unaffected), rounded half-up | `planBalanceAdapter.ts` lines 25–54 (body) | — |
| 32 | Morgan's slice | **7,882,819 cents** | exact share 7,882,818.725681; remainder 52,071,326 ≥ half of 71,755,086 | worksheets `exact-cent-pro-rata-half-up`, `exact-cent-largest-remainder-slices` | — |
| 33 | Riley's slice | 11,658,939 cents = **116,589.39, dropped** (`ownerHoldsNoRothAccount`); the year repeats the warning naming Riley | 7,882,819 + 11,658,939 = 19,541,758; no drift | registry `irc-408-d-3-A-i-conversion-benefits-the-distributee`; allocation module lines 396–404 (body) | — |
| 34 | Robustness | **robust while the 2029 opening balance is pinned; ±1 cent otherwise** | With Morgan's 2028 close as the ledger holds it, the contract allows lo ∈ (S\* − 0.01, S\*], which gives A ∈ {19,541,758, 19,541,759}, and every combination with Morgan's weight in 28,944,802–28,944,805 gives 7,882,819. But the 2027 and 2028 draw landings the contracts allow move the 2029 root together with Morgan's weight: an opening 0.0095–0.0137 higher with a low 2029 landing gives 7,882,818, and with the 2027 and 2028 conversion cents also free 7,882,820 is reachable. A test that must survive every allowed landing holds this row to $0.01 | rows 28–32; section 6, A1–A2; the check's §2 | — |
| 35 | **`rothConversion`** | **78,828.19** (exact 7,882,819/100) | Out of Morgan's IRA (`--ira-m`) into Morgan's Roth IRA (`--roth`); Riley's IRA is not touched. Morgan's share of the household amount is now 40.3% (it was 62.7% in 2026) | `YearResult.rothConversion` doc (lines 243–255, "an owner with none loses the share … so this can be less") | 0.005 |

### 4e. IRMAA and healthcare

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 36 | **`irmaaLookbackMagiYear`** | **2027** | 2029 − 2; no SSA-44 | `annualHealthcareExpenses.ts` line 93; worksheets `medicare-irmaa-two-year-lookback`, `irmaa-lookback-selection` | exact |
| 37 | **`irmaaLookbackMagiSource`** | **`projected`** | 2027 is in the ledger's MAGI history | `simulate.ts#resolveMagiFor` lines 867–878; `YearResult.irmaaLookbackMagiSource` doc | exact |
| 38 | **`irmaaLookbackMagi`** | **194,727.93** (exact 194,727.9331063791, row B16) | the 2027 MAGI, which includes that year's 109,869.91 conversion and its first traditional draw. Chain: 194,727.9301022473 | `YearResult.irmaaLookbackMagi` doc | 0.005 |
| 39 | Floor; **`irmaaTier`** | 234,762.15625; **0** | 218,000 × 1.076890625, unrounded; 194,727.93 is not above it (headroom 40,034.2231) | `params/index.ts#irmaaTierThreshold` (lower-row branch, "the engine does not" round); `irmaaTierForMagi` (strict "greater than") | exact (tier) |
| 40 | Medicare months | 12 each | both past 65 | `annualHealthcareExpenses.ts` lines 116–128 (body) | — |
| 41 | **`medicarePremiums`** / **`irmaaSurcharge`** | **5,718.09** (exact 5,718.0857997) / **0** | Part B 202.90 × 12 × 1.174241375 = 2,859.04289985 per person, × 2; no Part D surcharge | `tax/medicare.ts#medicareAnnualPremiumPerPerson` (`premiumScale`); worksheet `medicare-base-part-b-premium` (method) | 0.005 |
| 42 | **`irmaaNextTierThreshold`** | **234,762.16** (exact 234,762.15625) | Medicare is active and the tier is 0, so this is tier 1's floor | `YearResult.irmaaNextTierThreshold` doc | 0.005 |
| 43 | Medicare extras | 7,045.45 (exact 7,045.44825) | 250 × 12 × 1.174241375 × 2 | `YearExpenses.healthcare` doc | — |
| 44 | **`expenses.healthcare`** | **12,763.53** (exact 12,763.5340497) | 5,718.0857997 + 7,045.44825 = 10,869.60 × 1.174241375 | worksheet `spending-healthcare-annual` | 0.005 |

### 4f. Spending and the pre-tax need

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 45 | **`expenses.baseSpending`** | **96,920.16** (exact 96,920.15625) | 90,000 × 1.076890625 × phase 1 × survivor 1 | worksheet `spending-base-annual`; row 9 | 0.005 |
| 46 | **`expenses.total`** | **109,683.69** (exact 109,683.6902997) | 96,920.15625 + 12,763.5340497 | worksheet `spending-total-annual` | 0.005 |
| 47 | Cash inflows (`baseCashInflows`) | 79,468.6540246722 | SS 60,012.96075 + RMD 30,224.5995 − QCD from RMD 10,768.90625 | `annualFundingApplicationAndClosePhase.ts` lines 709–718 (body) | — |
| 48 | Pre-tax need (the fixed point's seed) | 30,215.0362750278 | 109,683.6902997 − 79,468.6540247 | `annualFundingFixedPoint.ts` header, `spendingUsesBeforeTax` doc | — |

### 4g. The need-based IRA draw

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 49 | Which IRA, in which order | **Morgan's IRA (`--ira-m`) only.** Cash is 0 (spent in 2027); there is no taxable or equity-compensation account; so the draw comes from the traditional category, in Plan order: `--ira-m` first (210,619.8418515678 available after the RMD and the conversion), and `--ira-r` is never reached | sequential order cash → taxable → equity comp → traditional → Roth → HSA; within a category, Plan account order | `annualWithdrawalPlanning.ts#SEQUENTIAL_ORDER` (line 67), `drainCategory` (lines 225–270, body); `YearWithdrawals` doc (category order only); domain rules §11 | — |
| 50 | Is the draw taxable, and does it feed back? | **Yes, ordinary income** (no basis), so each drawn dollar adds 22% tax, which is drawn too: a fixed point. **It does not change the conversion:** sizing ran first (row 24) | tax input = ordinary base + need-based traditional draw | `annualFundingCandidateEvaluation.ts` lines 266–275 (body); `annualFundingApplicationAndClosePhase.ts` line 682 | — |
| 51 | Closed-form fixed point | **n\* = 55,461.7990057124** | n = 30,215.0362750278 + T, where T = 12,491.93125 + 0.22 × (98,283.8832746722 + n + 51,011.0166375 − 38,229.6171875 − 108,550.575). So 0.78 n = 30,215.0362750278 + 12,491.93125 + 553.2356994279 = 43,260.2032244557 | rows 26, 47–50 | — |
| 52 | **Engine landing** | **55,461.79269279938** (= 1,905,652,686,344,841/2³⁵); n\* − landing = **0.0063129** | 8 direct evaluations: 30,215.0363 → 49,907.5112 → 54,239.8557 → 55,192.9715 → 55,402.6569 → 55,448.7878 → 55,458.9365 → 55,461.1693; the last residual is 0.4912. U = 55,461.6605 (residual 0.108) doubled to 110,923.3209237931. Bisection: the 22nd midpoint has residual +0.0049240722 ≤ 0.005 and is accepted; 33 evaluations in all | `annualFundingFixedPoint.ts` line 19 (`DEFAULT_DIRECT_ITERATION_LIMIT = 8`) and lines 105–206 (body); section 6, A1 | — |
| 53 | Need-based traditional draw | **55,461.79** (exact 55,461.7926927994) | the landing; there is no cash | closed form 55,461.7990057 (Δ 0.0063) | 0.005 against this value |

### 4h. Income, AGI, deductions, federal tax (at the accepted landing)

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 54 | Ordinary income (the tax input) | **153,745.68** (exact 153,745.6759674716) | 19,455.6932746722 + 78,828.19 + 55,461.7926927994 | `annualFundingCandidateEvaluation.ts` (body) | — |
| 55 | Provisional income / 85% formula | 183,752.1563424716 / 124,789.3328911008 | + ½ × 60,012.96075; 0.85 × (183,752.16 − 44,000) + 6,000 (the 32,000/44,000 tiers are unindexed) | `federalTax.ts#taxableSocialSecurity`; worksheet `federal-taxable-social-security-tiers` (method) | — |
| 56 | Taxable Social Security | **51,011.02** (exact 51,011.0166375) | min(0.85 × 60,012.96075, 124,789.33): **the 85% cap binds**, as it does from ordinary income of 66,947.66 up | same | 0.005 (not a year-row field) |
| 57 | AGI = **`magi`** | **204,756.69** (exact 204,756.6926049716) | 153,745.6759674716 + 51,011.0166375. Closed form 204,756.6989179 (Δ 0.0063). This is the 2031 IRMAA base (below 2031's floor of 246,646.99) | `YearResult.magi` doc; worksheet `medicare-magi-composition`; `annualFundingApplicationAndClosePhase.ts` lines 1321–1330 (body) | 0.005 against this value |
| 58 | Deduction | **38,229.62** (exact 38,229.6171875) | 34,675.878125 + 2 × 1,776.86953125; no senior deduction | `params/index.ts#standardDeduction` (line 391); worksheet `federal-standard-deduction-age-65` (method) | — |
| 59 | Taxable income | **166,527.08** (exact 166,527.0754174716) | 204,756.6926 − 38,229.6172. Closed form 166,527.0817304 (Δ 0.0063) | `federalTax.ts#computeFederalTax` | 0.005 (not a year-row field) |
| 60 | Tax by bracket (joint 2029) | 10%: 2,670.68875; 12%: 9,821.2425; 22%: 12,754.8300918437 | 26,706.8875 × 10%; 81,843.6875 × 12%; (166,527.0754 − 108,550.575) × 22% | worksheet `federal-ordinary-bracket-tax` (method); `federalTax.ts#bracketTax` | — |
| 61 | Federal regular tax | **25,246.76** (exact 25,246.7613418437) | the sum. Marginal rate 22%, no senior phase-out, SS capped. Closed form 25,246.7627307 (Δ 0.0014) | same | — |
| 62 | LTCG / NIIT | 0 / 0 | no preferential income or net investment income | `federalTax.ts` header steps 5–6 | — |
| 63 | AMT screen, **`amt`** | **0** | AMTI = TI + deduction = 204,756.6926; exemption 150,980.065625 (no phase-out below 1,076,890.625); TMT = 26% × 53,776.6270 = 13,981.9230 < 25,246.76 | worksheet `federal-amt-screen` (method); `federalTax.ts` lines 590–605 | exact 0 |
| 64 | Florida | 0 | `hasIncomeTax: false` | 2026 row 77 | — |
| 65 | **`tax`** | **25,246.76** (exact 25,246.7613418437) | federal + 0 | `YearResult.tax` doc ("at the accepted funding fixed point"); worksheet `tax-total-annual` | 0.005 |
| 66 | `ltcgZeroHeadroom` | 0 | TI 166,527.08 > 106,504.48 | worksheet `year-result-ltcg-zero-headroom` | exact 0 |
| 67 | 22% band left empty (context) | 61,127.60 | 227,654.678125 − 166,527.0754. The draw adds income, but Riley's dropped 116,589.39 leaves more room than the draw fills | rows 33, 59 | — |

### 4i. Cash flow and withdrawals

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 68 | **`netPortfolioNeed`** | **74,917.49** (exact 74,917.4908915437) | max(0, 109,683.6902997 + 25,246.7613418 + 0 − 60,012.96075). Closed form 74,917.4922804 (Δ 0.0014) | `YearResult.netPortfolioNeed` doc; worksheet `portfolio-need-annual` | 0.005 |
| 69 | The fixed point's `requiredNeed` at the landing (not published) | 55,461.7976168716 | 74,917.4908915 − 19,455.6932747. The draw falls short of it by the accepted residual, 0.0049240722, and no account absorbs the difference | `annualFundingCandidateEvaluation.ts` line 468 (body) | — |
| 70 | `withdrawals.cash` / `.taxable` / `.roth` / `.hsa` | 0 / 0 / 0 / 0 | the conversion is not a withdrawal | `YearWithdrawals.total` doc (`yearLedger.ts` lines 166–180) | exact 0 |
| 71 | **`withdrawals.traditional`** | **85,686.39** (exact 85,686.3922174716) | need-based 55,461.7926928 + RMD 30,224.5995247 (the QCD included). Closed form 85,686.3985304 (Δ 0.0063) | `YearResult.rmd` doc ("included in withdrawals.traditional"); worksheet `withdrawals-by-category-annual` | 0.005 against this value |
| 72 | **`withdrawals.total`** | **85,686.39** (exact 85,686.3922174716) | = need 74,917.4908915 + QCD 10,768.90625 − residual 0.0049240722 | worksheet `withdrawals-total-annual` | 0.005 against this value |
| 73 | `surplusInvested` / `shortfall` / `requiredShortfall` / `targetShortfall` | 0 / 0 / 0 / 0 | max(0, 79,468.65 − 109,683.69 − 25,246.76) = 0; fully funded | worksheets `surplus-invested-annual`, `spending-shortfall-annual` | exact 0 |

### 4j. Year-end balances (growth after flows: cash 2%, IRAs and Roth 5%)

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 74 | Morgan's IRA pre-growth | 155,158.0491587684 | 302,199.0464705796 − 12,751.0146190118 − 78,828.19 − 55,461.7926927994 | `annualPostSolveAccountGrowth.ts` header, line 137 | — |
| 75 | **`balances['bracket-fill-roth--ira-m']`** | **162,915.95** (exact 162,915.9516167068) | × 1.05. At the closed-form 2029 fixed point: 162,915.9449881 (Δ 0.0066). Chain: 162,915.9483524 (Δ 0.0033) | worksheet `accounts-balance-per-account-annual`; `YearResult.balances` doc | 0.005 against this value |
| 76 | **`balances['bracket-fill-roth--ira-r']`** | **449,507.97** (exact 47,647,845/106 = 449,507.9716981132) | (445,576.4150943396 − 17,473.5849056604) × 1.05; no gift beyond her RMD, no conversion, no draw | same | 0.005 |
| 77 | **`balances['bracket-fill-roth--roth']`** | **513,740.94** (exact 513,740.937184125) | (410,448.8930325 + 78,828.19) × 1.05. The Roth closes: 2026 173,353.383; 2027 297,384.45765; 2028 410,448.8930325 | same | 0.005 |
| 78 | **`balances['bracket-fill-roth--cash']`** | **0** | empty since 2027; 0 × 1.02 | same | 0.005 |
| 79 | **`investableTotal`** | **1,126,164.86** (exact 1,126,164.8604989450) | 0 + 162,915.9516 + 449,507.9717 + 513,740.9372; unassigned cash 0. At the closed-form 2029 fixed point: 1,126,164.8538704 | worksheet `accounts-investable-total-annual` | 0.005 against this value |
| 80 | `netWorth` | 1,126,164.86 | no property, debt, insurance, ladder or HECM | worksheet `accounts-net-worth-annual` | 0.005 |

### 4k. Penalties, zeros and warnings

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 81 | **`penalties`** | **0** | both RMDs fully taken; both owners past 59½; a conversion is never penalized | worksheet `tax-penalties-annual` | exact 0 |
| 82 | Other published zeros | `contributions`, `employerMatch`, `sepp`, `inheritedDistribution`, `hecmDraw`, `realizedGains`, `taxableYield`, `taxExemptInterest` all 0; `guardrailAction` `hold`; no `aca` | none in the plan | `YearResult` docs | exact |
| 83 | Warnings (projection-level, not assertable from a row) | Riley's trim warning, as in 2026, and no other: the Roth-conversion target warning is not raised in 2027, 2028 or 2029 | The target warning needs a fill-to-target conversion, `rothConversion > 0`, a need-based traditional draw above 0.01, **and** the year's final value of the metric the conversion was sized against (taxable income here), priced from the year's realized figures, more than a cent above the ceiling (decision D-ROTH-TARGET-WARNING, 2026-09-25). The first three hold from 2027, when cash runs out, but taxable income ends 64,977.21 / 43,471.24 / 61,127.60 below the ceiling in 2027 / 2028 / 2029, so the fourth fails. `planner-ui` `bracketFillRothWarning.test.ts` holds this for 2027 to 2029 | `annualFundingApplicationAndClosePhase.ts` lines 1346 to 1364 (body: the check that follows the year's federal detail); section 6, A3 | not applicable (projection-level text) |

**The 2029 rule, stated plainly.** Everything federal that Congress indexes is carried forward from the 2026 pack at
2.5% a year. The §86 thresholds and the senior deduction are not, and the senior deduction ends after 2028. The
household amount is sized, before any spending withdrawal, as the conversion that would bring taxable income to
227,654.68. It is split between the spouses by their IRA balances after both RMDs; Riley holds no Roth, so her
116,589.39 is dropped and Morgan converts 78,828.19. The 10,768.91 gift comes out of both RMDs in proportion to their
size. Cash ran out in 2027, so the year's shortfall (spending plus tax, less Social Security and the RMD cash) comes
out of Morgan's IRA, the first IRA in the plan. That draw is taxed, so it is solved as a fixed point, and the
engine's solver stops within half a cent of balance, not within half a cent of the exact answer. Medicare is priced
on 2027's MAGI against a 234,762.16 floor: tier 0.

---

## 5. Wrong readings a test should reject

The 2029 opening balances are held at the traced 2028 close unless the row says "2027–2029". A figure shown as
"about" was computed at the reading's own exact fixed point; the engine's landing could put it within about a cent.
A changed household amount is shown at its bisection landing.

| Wrong reading | What it produces in 2029 | Correct |
|---|---|---|
| **Keep the senior deduction in 2029** (ignore `lastApplicableYear` 2028) | senior 5,619.39; about: draw 53,876.84, tax 23,661.81, TI 159,322.73, MAGI 203,171.74, Morgan's IRA 164,580.15. The conversion is unchanged (78,828.19), because at the sizing root MAGI is 265,884 and the deduction would be 0 anyway | senior 0; draw 55,461.79; tax 25,246.76; TI 166,527.08; MAGI 204,756.69; 162,915.95 |
| **Price IRMAA on 2028's MAGI (219,578.64) or 2029's own (204,756.69)**, against the indexed floor | tier 0 either way, **so premiums cannot tell them apart**. Only the lookback fields do: `irmaaLookbackMagi` 219,578.64 or 204,756.69, `irmaaLookbackMagiYear` 2028 or 2029 | 194,727.93, 2027, `projected` |
| Price IRMAA on 2028's MAGI against the **unindexed** 218,000 floor | **tier 1**: `medicarePremiums` 8,413.96, `irmaaSurcharge` 2,695.87, healthcare 15,459.40; about: draw 58,918.04, tax 26,007.14 | tier 0; 5,718.09; 0; 12,763.53 |
| Price IRMAA on 2027's MAGI against the unindexed 218,000 floor | tier 0 (194,727.93 < 218,000): **indistinguishable** in 2029 | — |
| Round the lower IRMAA floors to the nearest 1,000, as the statute's (i)(5)(B) would | `irmaaNextTierThreshold` 235,000 | 234,762.16 (the engine rounds only the top row) |
| **Index the §86 thresholds** (32,000 / 44,000 × 1.076890625 = 34,460.50 / 47,383.19) | **no 2029 figure changes, so this row cannot reject it.** The 85% cap binds at the year (ordinary 153,745.68, against a cap point of 66,947.66, or 69,788.08 if indexed) and at every sizing candidate that matters; at zero conversion TI is 0 either way. The same holds in 2027 and 2028. A year below the cap point (the approved section 4 estimates 2033) would show it | taxable SS 51,011.02 |
| **Route the whole QCD from Morgan's RMD** once Riley has one | **no year-row scalar changes**: the gift fits inside Morgan's 12,751.01 RMD, and the total offset, income, conversion, tax and balances are the same. The split is visible only in per-owner channels I did not derive (the `ownedTraditionalIraAggregateActivity` assumed-basis `distributions`, and the capture-only cash-flow maps) | Morgan 4,543.14, Riley 6,225.77 (row 18) |
| Read `qcdAnnual` as 10,768.91 **per donor** | `qcd` 21,537.81; household amount 206,186.49; conversion 83,172.19; about: draw 67,455.94, tax 26,471.99 | 10,768.91; 195,417.58; 78,828.19 |
| **Convert Riley's share** (as if she held a Roth IRA) | conversions 195,417.58 (78,828.19 + 116,589.39); about: draw 90,670.88, TI 318,325.55 (into the 24% bracket), tax 60,455.84, MAGI 356,555.17 (which would put 2031 in IRMAA tier 2: floor 310,005.85), Riley's IRA 327,089.11, Roth 636,159.80 | 78,828.19; TI 166,527.08; tax 25,246.76 |
| Convert the whole household amount out of Morgan's IRA | `rothConversion` 195,417.58; Morgan's IRA about 3,527.55; the tax as in the row above | 78,828.19 (a cross-owner conversion is unlawful) |
| **Draw the need from Riley's IRA first** (2029 only) | tax unchanged; Morgan's IRA 221,150.83, Riley's 391,273.08 | 162,915.95; 449,507.97 |
| The same, 2027–2029 | 2029 conversion 99,122.98 (Morgan's weight grows); draw 61,244.00 from Riley's IRA; tax 30,970.93; Morgan 274,226.09, Riley 303,425.95, Roth 540,666.27 | as the table |
| **Grow before withdrawing** (2029 only) | Morgan 170,268.00, Riley 450,381.65, Roth 509,799.53, investable 1,130,449.18 | 162,915.95; 449,507.97; 513,740.94; 1,126,164.86 |
| **Size the conversion net of the need-based draw** (the draw in the sizing base) | household amount 145,621.34; conversion 58,741.22; about: draw 49,796.24, tax 19,581.21 | 195,417.58; 78,828.19 |
| Treat the need-based draw as untaxed, or stop the fixed point after one pass | draw 43,260.20 and tax 13,045.17; or draw 49,907.51 and tax 19,692.47 | 55,461.79; 25,246.76 |
| No stand-in indexing in 2029 (the 2026 figures at face value) | household amount 176,433.29; conversion 71,170.24; about: draw 55,114.31, tax 24,899.28 | 195,417.58; 78,828.19 |
| Inflate Part B and the extras at general inflation, not the health rate | healthcare 11,705.37; about: draw 54,105.18, tax 24,948.31 | 12,763.53 |
| Apply the pack's 2.8% COLA from 2026 | SS 60,541.45; conversion 78,646.98 | 60,012.96; 78,828.19 |
| Apply the age-80 spending cut already | base 82,382.13; about: draw 36,823.31 | 96,920.16 (Morgan is 76; first in 2033) |
| Riley's RMD on Morgan's age-76 divisor (or one aggregated RMD at 23.7) | Riley's RMD 18,800.69; `rmd` 31,551.70 | 17,473.58; 30,224.60 |
| Riley's RMD on her first-year divisor 26.5 | 16,814.20 | 17,473.58 (age 74: 25.5) |
| Weight the owner split by the December 31 balances (before the RMD) | Morgan's slice 78,974.25 | 78,828.19 |
| Count the conversion as a withdrawal | `withdrawals.traditional` 164,514.58 | 85,686.39 |
| Hold the rows to the closed-form fixed point at 0.005 | fails on the draw, `withdrawals.traditional`, `withdrawals.total`, `magi` and TI (Δ 0.0063), and on Morgan's IRA close, `investableTotal` and `netWorth` (Δ 0.0066) | hold the closed forms within the contract band 0.005 / (1 − c), grown at 5% for the balances (section 6, A1) |

---

## 6. Contracts I could not find or found ambiguous

**A1. The funding fixed point's acceptance is on the residual, and the published withdrawal is the landing, not the
fixed point.** *Documented:* `YearResult.tax` says "at the accepted funding fixed point"; the
`projection-money-tolerance-thresholds` worksheet says half a cent is "the annual fixed-point acceptance budget";
the `annualFundingFixedPoint.ts` header promises "convergence evidence". *Stated only in the body:* the 8-evaluation
direct limit (line 19), the bisection over [0, U] with U doubled (lines 128–195), and the acceptance test
|requiredNeed − need| ≤ 0.005. *Consequence:* with marginal cost c, the published need-based draw can sit anywhere
within 0.005/(1 − c) of the fixed point: 0.00663 in 2027–2028, 0.00641 in 2029. The traced landings are +0.0030041
(2027), −0.0001028 (2028) and −0.0063129 (2029) from n\*. The published cash identity misses by the residual: 2029
withdraws 0.0049241 less than spending plus tax, and 2027 withdraws 0.0022639 more, which is never deposited
(`surplusInvested` counts only inflows). *Reading used:* the engine's (body), with the landing replayed from the loop
text. *Recommendation for the rows (revision 2):* hold the closed forms within the contract band: ±0.0065 on the draw,
`withdrawals.*`, `magi` and TI, half a cent on `tax` and `netPortfolioNeed` (their band is ±0.0015), and ±0.007 on
Morgan's IRA and the investable total with the 2028 closes taken as the ledger holds them (with every year's landing
free the balances would need about ±0.021, since three years of landings compound there). The closed forms are given
beside the traced values. *Documentation gap:* one sentence in the coordinator header ("the accepted need is
within tolerance/(1 − marginal rate) of the fixed point, and the withdrawal published is that need") would make this
derivable from the contracts.

**A2. The executed conversion is grid-dependent in 2027 and 2028.** The `rothConversion` contract fixes the household
amount only to (S\* − 0.01, S\*], and the cent split then rounds. In 2026 every allowed landing gave the same cents,
by luck. In 2027 the traced landing (S\* − 0.0015916) gives A = 19,177,298 and **109,869.91**; any allowed landing
below 191,772.975 gives 109,869.90. In 2028 the traced landing gives **93,519.25**, and one below 185,144.145 gives
93,519.24. 2029 is robust given the traced 2027 and 2028 values (row 34). *Reading used:* the traced landings.

*A discrepancy with the approved derivation's estimate:* its section 4 shows 2027 as 109,869.90. That rough loop, by
its own note, rounded Morgan's share "from a float product rather than through the engine's integer cent weights":
191,772.9777 × 563,414.2672 / 983,414.2672 = 109,869.9047. The engine rounds the household amount to cents first
(19,177,298, up by 0.23 of a cent), and that lifts the slice to 10,986,990.61 cents, hence .91. *After-the-fact
check:* extending my replay to 2034 gives 115,098.46 + 109,869.91 + 93,519.25 + 78,828.19 + 54,645.62 + 20,571.99 =
**472,533.42**, the golden `lifetimeRoth` the approved section 4 quotes. The rough loop's figures (109,869.90 and
20,572.00) sum to the same total, so this check agrees but **does not discriminate the 2027 cent**. The 2027 cent
rests on the replay of `sizeRothConversion`: every comparison there was at least 0.0016 from a flip, and the
cent-rounding of lo has 0.27 of a cent to spare.

**A3. The sizing ignores the need-based draw, and the warning about it is false for this household.** The
`rothConversion` doc says topOfBracket "holds federal taxable income at the bracket's upper bound". That is true of
the sizing metric (which excludes the draw), not of the year's taxable income. The warning at
`annualFundingApplicationAndClosePhase.ts` lines 1276–1284 fires whenever a fill-to-target conversion and a
need-based traditional draw happen in the same year, without comparing income with the ceiling. Here the trim leaves
room, so the claim "pushed income above the Roth-conversion target" is false in 2027, 2028 and 2029 (TI 64,977.21,
43,471.24 and 61,127.60 below). Had Riley held a Roth IRA, the draw would have put 2029's TI 90,670.87 above the
ceiling (section 5). *Recommendation:* gate the warning on the year's TI exceeding the ceiling, or reword it as "may
have pushed". The warning is projection-level (`ProjectionResult.warnings`), so a row cannot assert it (2026 B6).
*Resolved 2026-09-25 (decision D-ROTH-TARGET-WARNING):* the first option was taken. The warning now fires only when
the year's final value of the metric the conversion was sized against ends more than a cent above the ceiling, and
this projection no longer raises it. The check now sits at `annualFundingApplicationAndClosePhase.ts` lines 1346 to
1364, after the year's federal detail.

**A4. Which IRA the need comes from.** The category order is documented (`YearWithdrawals` doc,
`withdrawalStrategySchema` doc, domain rules §11). The order within the traditional category is body-only:
`drainCategory` walks `states` in Plan first-ID order (`annualWithdrawalPlanning.ts` lines 225–234;
`annualLogicalBalanceLedger.ts`, "ID order comes from the first"). *Reading used:* Morgan's IRA first, which leaves
Riley's IRA untouched from 2027 to 2029. (In my forward replay Morgan's IRA empties in 2031 and the draws then move
to Riley's.) Nothing documents that one spouse's IRA is drained before the other's in this order; the page should
say so.

**A5. QCD routing between two RMD owners.** `YearResult.qcd` states the per-donor cap and the age proxy only. The
household scalar, the from-RMD attribution in proportion to each owner's RMD share, the person-id sort, the
last-owner remainder and the redistribution of a capped owner's share are in the `annualLegacyQcdGiftPlan` header
and body and in a call-site comment. *Reading used:* those. No scalar row can observe the split (section 5).

**A6. Stand-in indexing.** This is documented and unambiguous (`indexFederalTaxPack` doc, `federalTax.ts` header,
`rothConversion.ts` header, domain rules §1). Two approximations are named there and used here: plan inflation
instead of C-CPI-U, and no statutory rounding (so 26,706.8875, not a rounded bracket). The lower IRMAA floors are
also left unrounded (the `irmaaTierThreshold` comment names the (i)(5)(B) rounding it does not apply to them). The
sizer's `inflFactorFrom(pack.year, year)` and the tax's `limitGrowth` are the same number here; they are different
expressions of one path.

**A7. The senior deduction in the bridge years.** Under the engine's per-person rule, the deduction is **zero at the
sizing root** in 2027 and 2028 (MAGI 253,072.50 and 259,399.31, both above 250,000) but positive in the year actually
taxed (6,632.65 and 3,650.56), because Riley's share is dropped. The combined misreading of 2026 A11, which reaches
zero only at 350,000, would still give 5,815.65 at 2027's root and 5,436.04 at 2028's, so it would move those
conversions, their taxes and draws, and through them the 2029 opening balances. In 2029 the deduction has expired
under either reading. The rule is unambiguous (registry record and domain rules §1), but no worksheet derives it
(2026 A11).

**A8. IRMAA in the third projection year.** The lookback resolves through `magiHistory`, with source `projected`.
Only the `YearResult.magi` doc states the fallback for the first two years, and 2029 is past both. The floor indexes
at the general factor from the pack year, and the premium at the health factor from the pack year. The
`YearExpenses.healthcare` doc states that split, and the extras use the start year, which is the same year here.
Unambiguous.

**A9. No worksheet covers a stand-in year, a two-owner QCD, a traditional-draw fixed point, or the draw order within
a category.** The worksheets cited derive 2026 single-filer cases (2026 A5). The COLA worksheet derives the
fixed-rate path only, and the QCD worksheet uses limit growth 1. Every 2029 citation to a worksheet is a method
citation.

**B1. The evaluation counts** (34, 34, 33) are not published without ACA. Rows must not assert them.

**B2. Knife-edges.** Two comparisons in the three years are close. 2029's accepted funding residual is 0.0049240722,
which is 0.0000759 below the 0.005 threshold. 2029's last sizing midpoint puts TI 0.0000812 over the ceiling. Float
noise at these magnitudes is about 1e-10, five orders of magnitude smaller, so the replay's decision is the engine's
in both cases. Every other loop comparison is at least 0.0016 from a flip, and every cent rounding has at least 0.1 of
a cent to spare.

**B3. The cash identity residuals** (A1) are not in any published field; `surplusInvested` stays 0 by a wide margin
every year.

**B4. Warnings are not assertable from a row** (2026 B6): Riley's trim warning every year from 2026 to 2031. The
spending-withdrawal warning (A3) is not raised in 2027 to 2029, where taxable income ends below the ceiling (row 83).

---

## 7. Notes for the rows author

- **Hand values (revision 3):** the closed forms, not the traced landings: the rows module writes the 2029 draw,
  MAGI and withdrawals as their exact fixed point on the ledger's 2028 closes and holds them within the contract bands
  below. The only ledger values it takes as given are the 2028 closes and the executed conversions, which are what
  2029 starts from: Morgan's 2028 close 302,199.0464705796 and the conversions `109_869.91`, `93_519.25` and
  `78_828.19`. For reference, the traced landings are `LANDING_2027 = 191_772.97770470378`,
  `NEED_2027 = 56_385.04227766296`, `LANDING_2028 = 185_144.14927251262`, `NEED_2028 = 51_804.227112972905`,
  `LANDING_2029 = 195_417.5786969397` and `NEED_2029 = 55_461.79269279938`. Other 2029 figures are expressions of the
  inputs and those values, for
  example `SS = 55_728 * 1.025 ** 3`, `RMD_RILEY = 441_000 * (1 - 1 / 26.5) * 1.05 / 25.5`, and
  `ROTH_END = (((173_353.383 + 109_869.91) * 1.05 + 93_519.25) * 1.05 + 78_828.19) * 1.05` (starting from the 2026
  close). Morgan's IRA needs the whole chain:
  `(((586_410.7679433962 − 22_996.5007036626 − 109_869.91 − 23_558.5024027165) × 1.05 − rmdM28 − 93_519.25 − 51_804.2271129729) × 1.05 − rmdM29 − 78_828.19 − 55_461.7926927994) × 1.05`,
  where each RMD is that year's opening balance over its divisor.
- **Tolerances (revision 2):** the closed forms within the contract bands: 0.0065 on `magi` and the withdrawal rows,
  0.007 on Morgan's IRA, `investableTotal` and `netWorth` (the 2028 closes as the ledger holds them) and on the 2027
  lookback MAGI, 0.005 elsewhere. `aggregateRothConversionAllocationDesired`: hand S\* = 195,417.5854003278,
  tolerance 0.01, `bound: 'below'`. `rothConversion`: 78,828.19 within 0.01 (row 34).
  `inflationScale`: 1e-12. Counts, years and strings are exact.
- **Suggested 2029 rows** (the 2026 set moved forward, plus what is new): ages; filing status; `inflationScale`;
  both SS streams and the total; `rmd`; `qcd`; `aggregateRothConversionAllocationDesired`; `rothConversion`;
  `magi`; `tax`; `amt`; `penalties`; `ltcgZeroHeadroom`; the three lookback fields; `irmaaTier`;
  `irmaaNextTierThreshold`; `medicarePremiums`; `irmaaSurcharge`; `baseSpending`; `healthcare`; `expenses.total`;
  `netPortfolioNeed`; `withdrawals.cash`, `.traditional`, `.roth`, `.total`; `surplusInvested`; `shortfall`; all
  four balances; `investableTotal`; `netWorth`.
- **Page copy points this year teaches:** the senior deduction's expiry (it cannot be seen in the conversion, only
  in the tax); Medicare priced on 2027 with the conversion inside it; the QCD shared by RMD size; the draw coming
  from Morgan's IRA because it is first in the plan; the solver's half-cent; and the unfilled bracket, now
  61,127.60 wide even after the draw.

---

# Part III: year 2026 for the household as decided (Riley holds a Roth IRA)

Independent hand derivation of the first projection year of `bracket-fill-roth` after owner decision
D-BRACKET-FILL-ROTH-EXAMPLE (decided 2026-09-25: "Give Riley a Roth IRA in the example, so both shares convert and the
bracket fills as the copy says"; `calculations/bidirectional-validation-plan-2026-09-13/decisions-2026-09-25.md` line 51
and `decision-backlog.md` line 101 in the Docs repository, read at commit `973ed0b`). Parts I and II
above derive the old household, in which Riley held no Roth account; parts III and IV derive the same two walkthrough
years for the household as it now is. "Part I" and "part II" mean those sections; "old" means the old household.

**Revision 1 (2026-09-27).** Revised after the independent check (approve with notes). No row value, display or
tolerance changed, and no figure a row holds changed; one derived difference in a trace row was wrong and is corrected.
The changes: part IV §4 row 20 gives S\* − lo as 0.0047430 (it said 0.0047469, which is the hand's distance to
210,091.83); part IV §2 B11 labels 444,895.11 as what Morgan's IRA holds after the RMD and the conversion (372,484.97 is
what is left after the draw); the last 2029 wrong reading (part IV §5) says a 0.005 band passes today but would reject
landings the contract allows; part IV §6 B1 gives the true smallest cent margins; part III §4 counts five IRMAA rows;
part IV §6 A6 no longer contradicts its own parenthesis and says what the combined senior reading does to 2027 and to the
2029 lookback; part IV §6 A1 and the
rows' contract strings cite the published half-cent acceptance (`projection/moneyTolerance.ts` lines 1–11,
`DOCS/walkthroughs/INDEX.md`) beside the body; part III §4 says the per-draw conversion lines exist on
`YearResult.cashFlow` but only when cash-flow capture is on, which the walkthrough harness does not request; part IV
rounding point 5 adds `roth-conversion`; §8 orders the tightest margins by share of band; part III §3 A1 records that its
three documentation findings have since been addressed; `rows.md` counts five IRMAA rows and centres the two per-owner
rows whose cents can move; and the provenance names no local machine paths. After the re-check approved revision 1, the
implementer applied its one remaining wording correction and a pointer fix when appending this text: A6 now says the
combined misreading also moves 2028's sizing root (to 198,472.92 with the earlier years held; the re-check computed it),
and B1 points to part III §2 for Morgan's weight margin. No figure changed.

**Provenance.** Derived 2026-09-27 by Claude (Opus 5.5 subagent) against a worktree at engine main `4a80669e` plus the
one account line of the decision (present, uncommitted, in
`packages/planner-ui/src/planner/examples/buildBracketFillRoth.ts` lines 45–49 while I worked). During the derivation
another session committed four commits on top of `4a80669e` in that worktree (HEAD `84b02a73`: three D-TREASURY commits
and D-WALKTHROUGH-WORKSHEET-WORDING). `git diff --stat 4a80669e 84b02a73` touches the Treasury yield curve and its
evidence, report goldens, coverage JSON, doc comments in `types/result.ts` (`ltcgZeroHeadroom`), `types/yearLedger.ts`
(`YearExpenses.healthcare`) and `types/aca.ts`, three worksheets (`roth-conversion-annual`, `spending-healthcare-annual`,
`year-result-ltcg-zero-headroom`) and their calculation records; none changes behavior on this plan's path. Every line
number below is a `4a80669e` line number (read with `git show 4a80669e:<path>`), except where a citation says
`84b02a73`. I read the approved derivation (parts I and II), its independent checks in
`DOCS/walkthroughs/REVIEW-2026-09-22.md` (the two bracket-fill sections and their re-checks), the rows module
`bracketFillRoth.walkthrough.ts`, its harness `walkthrough.ts`, `DOCS/walkthroughs/INDEX.md`, the example builder and
`buildContext.ts`, `planner-ui/src/projection.ts`, `planTaxCalculator.ts`, and the engine source on the path
(listed in the source columns), the parameter pack, the registry records and the worksheets cited. I did **not** run the
engine, run any test, or execute any TypeScript or JavaScript from the repository, and I modified no repository file. I
did not open `examples.golden.test.ts`, `examples.spendingSolver.golden.test.ts`, `DOCS/operations/walkthroughs/*.json`,
`bracketFillRothWarning.test.ts`, `DOCS/operations/ca-mn-parameter-correction-2026-09-08/*`, the implementer's scratch
engine outputs, any other test file, or any test log. I did the arithmetic in exact rationals
(Python `fractions`) and replayed the three loops (the conversion bisection `sizeRothConversion`, the exact-cent owner
split `exactCentLargestRemainderSlices` with `planDollarsToLedgerCents`, and the funding coordinator's direct iteration and
bisection `solveFundingRoot`) in Python IEEE-754 doubles and integers, written by me from the loop text; the replay is my
own arithmetic, not engine code (my scripts, kept outside the repository: `replay.py`, `exact.py`, `wrong.py`).
**Calibration:** with Riley's Roth IRA removed, the replay reproduces the approved old-household figures bit
for bit: 2026 household landing 384,718,853,225/2²¹, cent split 11,509,846 / 6,834,978, closes 32,826.53987494642 /
586,410.7679433962 / 420,000 / 173,353.38300000003, investable 1,212,590.6908183428; and the approved 2027–2029 trace
(2027 landing 6,589,269,339,985,919/2³⁵ and need 56,385.04227766296 in 34 evaluations; 2028 landing 185,144.14927251262
and need 51,804.227112972905 in 34; 2029 landing 195,417.5786969397 and need 55,461.79269279938 in 33; 2029 closes
162,915.95161670676 / 449,507.97169811325 / 513,740.93718412507, investable 1,126,164.8604989452). My exact-rational
companion reproduces the approved closed forms (2027 n\* 56,385.0392735311; 2029 n\* 55,461.7990057124 at the traced
2028 close, 55,461.7988705195 on the chain).

**Rounding and tolerance.** As in parts I and II: the ledger carries unrounded binary-float dollars; each figure is given
exact (a fraction or terminating decimal, else ten places) and rounded half-up to the cent for display; a test compares
the exact value at `ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` = 0.005 (`projection/moneyTolerance.ts` line 11) unless the
row says otherwise. One thing is new and it matters for every year: **both owners now convert, so the executed
conversion is the household landing rounded half-up to the cent** (the two slices sum to it exactly), not one owner's
slice. The contract fixes the landing only to (S\* − 0.01, S\*], and any half-open interval one cent wide contains exactly
one half-cent point, so **every year's executed total has two contract-allowed values one cent apart**; the traced
landing picks one. In 2026 the traced landing gives 183,448.24; a landing at or above 183,448.245 would give 183,448.25.
Section 3, A2 says what that does to the rows.

---

## 1. Inputs, as built

Everything in part I section 1 holds, re-verified against `buildBracketFillRoth.ts` and `buildContext.ts` at `4a80669e`,
with one addition.

| Item | Value | Source |
|---|---|---|
| New account | `{ type: 'roth', id: 'bracket-fill-roth--roth-r', name: 'Riley Roth IRA', ownerPersonId: p2 (Riley), annualReturnPct: null (so 5), kind: 'ira', balance: 0, annualContribution: 0 }`, appended after Morgan's Roth IRA, so Plan order is cash, `--ira-m`, `--ira-r`, `--roth`, `--roth-r` | `buildBracketFillRoth.ts` lines 45–49 (the decision's line; comment lines 45–48) |
| Everything else | unchanged: Morgan 1953-01-01, Riley 1955-01-01, MFJ, Florida; cash 80,000 at 2%; IRAs 700,000 / 400,000 and Morgan's Roth 50,000 at 5%; PIAs 2,500 / 1,800 claimed at 67; fill to the top of 22% from 2026 to 2034; QCD 10,000 (today's dollars); spending 90,000 with the 0.85 phase from Morgan's 80 (Morgan named by `expenses.phasesAgeOf` since schema v7); extras 250 a month each; inflation 2.5%, health extra 3%; `recentAnnualMagi` 0 | part I §1b–1d; `buildBracketFillRoth.ts` lines 8–64; `buildContext.ts` lines 26–44 |
| End year | 2049, unchanged | `simulate.ts` line 490 |
| Projection call and tax stack | unchanged: `projectPlan(plan, { startYear: 2026 })` → `simulatePlan` with federal + state (override 0, local 0) | `walkthrough.ts` line 127; `planTaxCalculator.ts` lines 12–20; `projection.ts` (the #752 change there is the dollar-basis view only) |

A zero-balance Roth IRA takes part in the allocation as a destination and in the published snapshot, and nowhere else:
`participatesInAggregateRothConversionAllocation` admits every Roth account (allocation module lines 231–241), the
destination search keeps each owner's first Roth IRA in Plan order (lines 353–365), and the weight loop reads only
convertible traditional balances above zero (lines 343–351). It grows at 5% like the other Roth.

---

## 2. Year 2026 by hand

The year runs as in part I §2 (`simulate.ts` header lines 15–17: ages → income → expenses → contributions → RMDs and
QCDs → Roth conversions → the fixed-point tax/withdrawal iteration → flows → growth → snapshot). Every factor is 1.
Rows that part I derived and that the new account cannot reach are restated with their values and a pointer; the rows
that move are derived in full.

### 2a. Timeline, Social Security, RMD, QCD (unchanged)

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 1 | Ages; alive; filing; people 65+; primary | Morgan **73**, Riley **71**; both alive; `marriedFilingJointly`; 2; Morgan | part I rows 1–7 | `PersonYearState.ageAttained`; `simulate.ts` line 411 (`people[0]`); `annualAggregateRothConversionPhase.ts` line 302 |
| 2 | Morgan's own benefit | **32,400.00** | 2,500 × 1.08 × 12 × COLA 1; FRA 66y0m (January-1 rule, cohort 1943–1954); 12 months of delayed credit at 2/3% | part I rows 8–11, 17; `socialSecurity/benefitFactor.ts#delayedCreditMonthlyPct` (new in #744: 2/3 for effective birth years 1943 and later, so unchanged here); worksheets `social-security-benefit-annual`, `delayed-retirement-credit-factor` |
| 3 | Riley's own benefit | **23,328.00** (float 23,328.000000000004) | 1,800 × 1.08 × 12; effective birth year 1954, FRA 66y0m; half of Morgan's PIA (1,250) is below her 1,944, so no spousal top-up | part I rows 12–19; `annualSocialSecurity.ts` (body) |
| 4 | **`incomes.socialSecurity`** = **`incomes.total`** | **55,728.00** | 32,400 + 23,328 (the float sum is exactly 55,728) | worksheet `income-total-annual`; `YearIncomes.socialSecurity` doc |
| 5 | **`rmd`** | **26,415.09** (exact 1,400,000/53) | Morgan's first RMD year: 700,000 ÷ 26.5; Riley (71) has none until 2028 | part I rows 23–29; `params/index.ts#rmdStartAgeForBirthYear` (line 148); `rmd/rmd.ts` lines 35–51; worksheet `rmd-uniform-lifetime-divisor` |
| 6 | **`qcd`**; income offset | **10,000.00**; 10,000 | household request 10,000 × 1, capped at 2 × 111,000; all from Morgan's RMD (the only owned-IRA RMD) | part I rows 30–37; `annualLegacyQcdGiftPlan.ts` lines 82–160 (body); worksheets `qcd-limit-and-age-proxy`, `qcd-income-offset-qualified-slice` |
| 7 | Net RMD cash = ordinary income before the conversion | **16,415.09** (exact 870,000/53) | 26,415.094340 − 10,000 | `annualAggregateRothConversionPhase.ts` lines 310–325 (body); `ConversionSizingInput.ordinaryIncomeBase` doc |

### 2b. The Roth conversion: sized for the household, split, and now executed for both owners

The sizing is exactly part I's: nothing it reads (income before the conversion, gross Social Security, people 65+, the
indexing scale, the bracket) depends on a Roth account.

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 8 | Metric, ceiling, deduction | federal taxable income; **211,400**; 35,500 + 2 × max(0, 6,000 − 6% × (MAGI − 150,000)) | the 24% bracket's lower bound × 1; the senior deduction taken per person | `strategies/rothConversion.ts#metricFor` line 106, `#ceilingFor` lines 125–132; `federalTax.ts#seniorDeductionAmount` lines 395–407; part I rows 42–44 |
| 9 | Closed-form root | **S\* = 340,296,501/1,855 = 183,448.248517520215633…** | at the root taxable SS is capped (47,368.80) and MAGI 247,232.142857 is inside the phase-out, so TI = 1.12 × AGI − 65,500 = 211,400 | part I row 46 |
| 10 | Bisection landing | **lo = 384,718,853,225/2²¹ = 183,448.244678974151611328125**, 0.003838546 below S\* | hi₀ = 211,400, no doubling, 25 halvings, final width 0.0063002; the 24th midpoint is `lo` (TI 0.0042992 under), the 25th `hi` (0.0027571 over) | `rothConversion.ts#sizeRothConversion` lines 158–201 (body); part I row 47; replay identical to the approved trace |
| 11 | **`aggregateRothConversionAllocationDesired`** | **183,448.24** (exact lo) | `grossAmountForTaxable` returns lo (Morgan's IRA covers it, taxable fraction 1); floor 0, no trim | `annualAggregateRothConversionTargetPlan.ts` lines 177–200, 326–333 (body); `YearResult.aggregateRothConversionAllocationDesired` doc (`types/result.ts` lines 331–359) |
| 12 | `aggregateRothConversionAllocationBalances` | `--ira-m` 673,584.9056603773; `--ira-r` 400,000; `--roth` 50,000; **`--roth-r` 0** | post-RMD, before any drain; the new account is in the published set (a Roth), carries no weight | `annualAggregateRothConversionPlan.ts` lines 202–209 (body); allocation module lines 231–241 |
| 13 | The split in integer cents | A = **18,344,824**; weights **67,358,491** and **40,000,000**; W = 107,358,491 | the shortest decimal spellings "183448.24467897415", "673584.9056603773", "400000", half-up | `actions/planBalanceAdapter.ts` lines 11–55 (body); allocation module lines 373–387 (body) |
| 14 | Morgan's slice | **11,509,846 cents = 115,098.46** | exact 11,509,845.665590; remainder 71,456,689 ≥ W/2 | worksheet `exact-cent-pro-rata-half-up`; `exactCentProRata.ts#exactCentLargestRemainderSlices` |
| 15 | Riley's slice | **6,834,978 cents = 68,349.78** | exact 6,834,978.334410; remainder 35,901,802 < W/2; 11,509,846 + 6,834,978 = A, no drift | worksheet `exact-cent-largest-remainder-slices` |
| 16 | Destinations | Morgan → `--roth`; **Riley → `--roth-r`**; no trim, no trim warning | each owner's first Roth IRA in Plan order | allocation module lines 353–408 (body); registry `irc-408-d-3-A-i-conversion-benefits-the-distributee` (`rules/records/iraBasisAndRollovers.ts` line 400) and `irc-408A-d-3-B-conversion-destination-must-be-a-roth-ira` (`rothAccounts.ts` line 318) |
| 17 | The movements | 115,098.46 out of `--ira-m` into `--roth`; **68,349.78 out of `--ira-r` into `--roth-r`** | draws in Plan order: min(673,584.91, 115,098.46), then min(400,000, 68,349.78) | allocation module lines 414–439; `annualAggregateRothConversionPhase.ts` lines 704–845 (body) |
| 18 | **`rothConversion`** | **183,448.24** (exact 4,586,206/25; float 183,448.24) | (0 + 115,098.46) + 68,349.78, the sum of the executed credits | `annualAggregateRothConversionPhase.ts` lines 792–793; `YearResult.rothConversion` doc (`types/result.ts` lines 254–265) |
| 19 | Robust to the bisection? | **Morgan's slice yes, Riley's slice and the total no** | The contract allows lo ∈ (S\* − 0.01, S\*] = (183,448.2385, 183,448.2485], so A ∈ {18,344,824, 18,344,825}. At …825 Morgan's exact share is 11,509,846.2930 (still 11,509,846) and Riley's 6,834,978.7070, which rounds **up** to 6,834,979: the total would be **183,448.25**. The traced landing is 0.00032 of a dollar below the half-cent 183,448.245, on the engine's own dyadic grid | rows 10, 13–15; section 3, A2 |
| 20 | Shortfall warning | none | 183,448.24 is not below the convertible target 183,448.24 − 0.01 | `annualAggregateRothConversionPhase.ts` line 853 |
| 21 | Character | fully taxable, never penalized | no basis in either IRA; a conversion carries no 10% additional tax | part I row 59 |
| 22 | How full the 22% bracket is | **0.0095396226** of room left (exact 316/33,125) | TI 211,399.990460 (row 30); = 1.12 × (S\* − 183,448.24). At the other allowed landing TI would be 211,400.001660, **0.00166 over** the ceiling | rows 9, 30 |

**The conversion rule, stated plainly.** The strategy sizes one household amount, 183,448.24, as the conversion that would
bring joint taxable income to the top of the 22% bracket. The engine splits it between the spouses by their IRA balances
after the RMD, in exact cents: Morgan 62.7% (115,098.46), Riley 37.3% (68,349.78). Each share moves from that person's
own IRA into that person's own Roth IRA. Riley now has one, so nothing is dropped and the bracket is filled to within a
cent.

### 2c. Income, AGI, deductions, federal tax

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 23 | `taxableYield`, `taxExemptInterest`, `realizedGains` | 0 / 0 / 0 | no taxable account; cash yields nothing | part I rows 61, 63 |
| 24 | **Ordinary income** (the tax input) | **199,863.33** (exact 264,818,918/1,325 = 199,863.334339622642) | 16,415.094340 + 183,448.24; need-based traditional withdrawals 0 | `annualFundingApplicationAndClosePhase.ts` line 693 (body, `ordinaryBase = incomeBeforeConversion + totalRothConversionTaxable`) |
| 25 | Provisional income | 227,727.33 (227,727.334339622642) | + ½ × 55,728 | `federalTax.ts#taxableSocialSecurity` (lines 371–392); worksheet `federal-taxable-social-security-tiers` (method) |
| 26 | **Taxable Social Security** | **47,368.80** | min(0.85 × 55,728, 0.85 × (227,727.33 − 44,000) + 6,000 = 162,168.23): the cap binds | same |
| 27 | **AGI = `magi`** | **247,232.13** (exact 327,582,578/1,325 = 247,232.134339622642) | 199,863.334340 + 47,368.80 | worksheet `medicare-magi-composition`; `YearResult.magi` doc (`types/result.ts` lines 461–473); `annualFundingApplicationAndClosePhase.ts` lines 1322–1332 (body) |
| 28 | Senior deduction | **332.14** (exact 11,002,266/33,125 = 332.143879245283) | per person 6,000 − 6% × (247,232.134340 − 150,000) = 6,000 − 5,833.928060 = 166.071940; × 2. **Almost fully phased out** (it reaches 0 at 250,000) | `federalTax.ts#seniorDeductionAmount` lines 395–407 (line 403 the year gate; 2026 ≤ 2028); registry `irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out` (`individualIncomeTax.ts` line 321) |
| 29 | Total deduction | 35,832.14 (35,832.143879245283) | 32,200 + 2 × 1,650 + 332.143879 | `params/index.ts#standardDeduction` (line 416); `year2026.ts` lines 41–42; worksheet `federal-standard-deduction-age-65` (method) |
| 30 | **Taxable income** | **211,399.99** (exact 7,002,624,684/33,125 = 211,399.990460377358) | 247,232.134340 − 35,832.143879 = 1.12 × AGI − 65,500 | `federalTax.ts#computeFederalTax` (lines 527–666) |
| 31 | Ordinary tax by bracket | 2,480.00 + 9,120.00 + **24,332.00** (24,331.997901283019) | 24,800 × 10%; 76,000 × 12%; (211,399.990460 − 100,800) × 22% | worksheet `federal-ordinary-bracket-tax` (method); `federalTax.ts#bracketTax` (line 355) |
| 32 | **`tax`** | **35,932.00** (exact 29,756,185,762/828,125 = 35,931.997901283019) | federal regular 35,931.997901 + AMT 0 + NIIT 0 + Florida 0. Marginal: each further ordinary dollar would cost 22% × 1.12 = 24.64% | worksheet `tax-total-annual`; `YearResult.tax` doc (`types/result.ts` lines 552–559); `federalTax.ts#combineTaxCalculators` |
| 33 | AMT screen, **`amt`** | **0** | AMTI = 211,399.990460 + 35,500 + 332.143879 = 247,232.134340; exemption 140,200; excess 107,032.134340 × 26% = 27,828.354928 < 35,931.997901 | worksheet `federal-amt-screen` (method); `federalTax.ts` lines 606–636 |
| 34 | NIIT / `ltcgZeroHeadroom` | 0 / **0** | no investment income (MAGI is under 250,000 anyway); TI 211,399.99 already exceeds the 98,900 threshold | `federalTax.ts` lines 638–641, `#zeroRateLtcgHeadroom` (the #745 change touches only incomes below the deduction); worksheet `year-result-ltcg-zero-headroom` |

### 2d. IRMAA and healthcare (unchanged)

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 35 | `irmaaLookbackMagiYear` / `…Source` / **`irmaaLookbackMagi`** | 2024 / `planFallback` / **0** | 2024 is before the ledger; the baseline `recentAnnualMagi` 0 | `simulate.ts#resolveMagiFor` lines 868–880; `annualHealthcareExpenses.ts` line 98; worksheets `medicare-irmaa-two-year-lookback`, `irmaa-lookback-selection` |
| 36 | **`irmaaTier`** / **`irmaaNextTierThreshold`** | **0** / **218,000** | 0 is not above 218,000 × 1 | `params/index.ts#irmaaTierForMagi` (line 359, strict ">" below the top), `#irmaaTierThreshold` (line 310); `year2026.ts` line 194 |
| 37 | **`medicarePremiums`** / **`irmaaSurcharge`** | **4,869.60** / **0** | 2 × 202.90 × 12 | `tax/medicare.ts` lines 28–61; worksheet `medicare-base-part-b-premium` |
| 38 | **`expenses.healthcare`** | **10,869.60** | 4,869.60 + 2 × 250 × 12 | worksheet `spending-healthcare-annual` |
| 39 | Context: this year's MAGI against the premium it sets | 247,232.13 against 2028's tier-1 floor **229,036.25**: **18,195.88 over**, and under the tier-2 floor 287,871.25 | 218,000 × 1.025², 274,000 × 1.025² (lower floors index at general inflation, unrounded) | `YearResult.magi` doc ("the IRMAA base two years later"); `params/index.ts` line 310. So 2028 Medicare is priced at **tier 1** (Part IV §3, C3). The old household's 178,882.35 left 50,153.90 of room |

### 2e. Spending, cash flow and withdrawals

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 40 | **`expenses.baseSpending`** / **`expenses.total`** | **90,000.00** / **100,869.60** | 90,000 × 1 (Morgan 73 < 80); + healthcare | worksheets `spending-base-annual`, `spending-total-annual` |
| 41 | **`netPortfolioNeed`** | **81,073.60** (exact 67,139,073,262/828,125 = 81,073.597901283019) | max(0, 100,869.60 + 35,931.997901 + 0 − 55,728) | worksheet `portfolio-need-annual`; `annualYearResultAssembly.ts` lines 308–311 |
| 42 | Cash inflows | 72,143.09 (72,143.094339622642) | SS 55,728 + RMD 26,415.094340 − QCD from the RMD 10,000 | `annualFundingApplicationAndClosePhase.ts` lines 720–729 (body) |
| 43 | Fixed point | seeded with the pre-tax need 28,726.505660; the first evaluation returns 64,658.503562, which the second reproduces (a cash draw adds no income); **2 evaluations** | the need is below the cash balance, so no taxable withdrawal | `annualFundingFixedPoint.ts` lines 105–126, 208–211 (body) |
| 44 | Which account funds it | **cash**: 64,658.50 of 80,000; no IRA or Roth draw | sequential order, cash first | `annualWithdrawalPlanning.ts` lines 67–74, 182–235, 270 (body) |
| 45 | **`withdrawals.cash`** | **64,658.50** (exact 53,545,323,262/828,125 = 64,658.503561660377) | 81,073.597901 − 16,415.094340 | worksheet `withdrawals-by-category-annual` |
| 46 | **`withdrawals.traditional`** / `.roth` | **26,415.09** / **0** | need-based 0 + the gross RMD; **the conversion is not a withdrawal** | `YearResult.rmd` doc (line 188: "included in withdrawals.traditional"); `annualFundingApplicationAndClosePhase.ts` lines 2011–2031 |
| 47 | **`withdrawals.total`** | **91,073.60** (exact 75,420,323,262/828,125 = 91,073.597901283019) | 64,658.503562 + 26,415.094340 = need 81,073.597901 + QCD 10,000 | worksheet `withdrawals-total-annual` |
| 48 | Cash identity | 136,801.60 = 136,801.60 | inflows SS 55,728 + net RMD cash 16,415.094340 + cash draw 64,658.503562 = 136,801.597901; outflows 100,869.60 + 35,931.997901 | identity |
| 49 | **`surplusInvested`** / **`shortfall`** | **0** / **0** | max(0, 72,143.094340 − 100,869.60 − 35,931.997901) = max(0, −64,658.503562) | worksheets `surplus-invested-annual`, `spending-shortfall-annual`; `annualFundingApplicationAndClosePhase.ts` line 1201 |

### 2f. Year-end balances (growth after flows: cash 2%, IRAs and Roth IRAs 5%)

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| 50 | **`balances[--cash]`** | **15,648.33** (exact 323,969,256,819/20,703,125 = 15,648.326367106415; float 15,648.326367106436) | (80,000 − 64,658.503562) × 1.02 = 15,341.496438 × 1.02 | worksheet `accounts-balance-per-account-annual`; `annualPostSolveAccountGrowth.ts` lines 128–137 |
| 51 | **`balances[--ira-m]`** | **586,410.77** (exact 31,079,770,701/53,000), unchanged | (700,000 − 26,415.094340 − 115,098.46) × 1.05 | same |
| 52 | **`balances[--ira-r]`** | **348,232.73** (exactly 348,232.731) | (400,000 − 68,349.78) × 1.05 = 331,650.22 × 1.05 | same |
| 53 | **`balances[--roth]`** (Morgan) | **173,353.38** (exactly 173,353.383), unchanged | (50,000 + 115,098.46) × 1.05 | same |
| 54 | **`balances[--roth-r]`** (Riley) | **71,767.27** (exactly 71,767.269) | (0 + 68,349.78) × 1.05 | same |
| 55 | **`investableTotal`** = **`netWorth`** | **1,195,412.48** (exact 24,748,773,944,319/20,703,125 = 1,195,412.477310502642) | 15,648.326367 + 586,410.767943 + 348,232.731 + 173,353.383 + 71,767.269; no property, debt or ladder | worksheets `accounts-investable-total-annual`, `accounts-net-worth-annual`; `annualSnapshot.ts` lines 90–95; `annualYearResultAssembly.ts` line 295 |

### 2g. What the conversion cost (a counterfactual; no published field)

| # | Figure | Value | Derivation |
|---|---|---|---|
| 56 | Without any conversion | TI 0, tax 0, cash draw 28,726.51 | part I row 118 |
| 57 | The conversion's tax | **35,932.00**, all of the year's tax: **19.59%** of 183,448.24 converted | 35,931.997901 ÷ 183,448.24 = 0.195870 |
| 58 | Layers 1–5 | as part I rows 120–124: 0% to 13,431.18; 18.5% to 26,836.58 (2,480.00); 22.2% to 48,390.08 (4,784.88); 12% to 84,516.11 (4,335.12); 22% to 86,216.11 (374.00) | unchanged: the first 86,216.11 of any conversion prices the same |
| 59 | Layer 6: 86,216.11 to 183,448.24 | **24.64%** (22% × 1.12, inside the per-person senior phase-out): **23,958.00** (23,957.997901) | 97,232.134340 × 0.2464; the sum of the six layers is 35,931.997901 |

### 2h. Penalties, zeros and warnings

| # | Figure | Value | Rule | Contract source |
|---|---|---|---|---|
| 60 | **`penalties`** | **0** | Morgan's RMD fully taken; no pre-59½ draw; conversions never penalized | worksheet `tax-penalties-annual` |
| 61 | Other published zeros | `contributions`, `employerMatch`, `sepp`, `inheritedDistribution`, `hecmDraw`, `ladderValue`, `insuranceCashValue`, `deathBenefit`, `capitalLoss*` all 0; `guardrailAction` `hold`; no `aca` | none in the plan | `YearResult` docs |
| 62 | Warnings (projection-level) | **none from the conversion**: no trim warning (both owners hold a Roth IRA), no shortfall warning; the Roth-target overshoot warning is not raised in 2026 (no need-based traditional draw) | the overshoot check needs a traditional draw above 0.01 and the year's final TI more than a cent above the ceiling | `annualAggregateRothConversionPhase.ts` lines 680–690, 853; `annualFundingApplicationAndClosePhase.ts` lines 1363–1375 (decision D-ROTH-TARGET-WARNING, #745) |

### 2i. Wrong readings a test should reject (all exact, computed from the same inputs)

Where a reading moves the sizing root, the executed conversion shown is that reading's root rounded to the cent (the
engine's landing could round a cent lower); every other input is the engine's.

| Wrong reading | What it produces | Correct |
|---|---|---|
| **Riley's share dropped** (the old household; as if she held no Roth IRA) | `rothConversion` 115,098.46; MAGI 178,882.35; tax 19,090.612109; cash draw 47,817.117770; cash 32,826.54; Riley's IRA 420,000; Riley's Roth 0 | 183,448.24; 247,232.13; 35,931.997901; 64,658.503562; 15,648.33; 348,232.73; 71,767.27 |
| Convert the whole household amount out of Morgan's IRA (one owner, so the raw landing, no cents) | `rothConversion` 183,448.244679; tax 35,931.999054; Morgan's IRA 514,643.49; Morgan's Roth 245,120.66; Riley's IRA 420,000; Riley's Roth 0 | 183,448.24 split; a cross-owner source is unlawful (registry `irc-408-d-3-A-i-…`) |
| Weight the split by the opening balances (700,000 / 400,000) | slices 116,739.79 / 66,708.45; **tax, MAGI and cash unchanged**; Morgan's IRA 584,687.37, Riley's 349,956.13, Roths 175,076.78 / 70,043.87 | post-RMD weights: 115,098.46 / 68,349.78; 586,410.77 / 348,232.73 |
| Split equally | 91,724.12 each; Morgan's IRA 610,953.82, Riley's 323,689.67, Roths 148,810.33 / 96,310.33 | as above |
| Phase the senior deduction out once against the combined 12,000 | root 188,951.95 (118,551.58 + 70,400.37); senior 5,835.85; MAGI 252,735.84; TI 211,399.995; tax 35,931.998900 | root 183,448.25; senior 332.14; MAGI 247,232.13 |
| Omit the senior deduction | root 183,116.11 (114,890.07 + 68,226.04); MAGI 246,900.00; tax 35,932.001042 | 183,448.24 |
| Riley's FRA from her calendar birth year 1955 (66y2m) | SS 55,440; root 183,693.05 (115,252.05 + 68,441.00); cash draw 64,946.51 | SS 55,728; 183,448.24; 64,658.50 |
| Apply the pack's 2.8% COLA in the start year | SS 57,288.384; root 182,121.92; cash draw 63,098.12 | 55,728; 183,448.24 |
| Split the QCD 5,000 / 5,000, Riley's half from her IRA | root 178,448.25 (112,485.26 + 65,962.99); cash draw 59,658.51; Riley's IRA 345,488.86 | 183,448.24; 64,658.50; 348,232.73 |
| Read `qcdAnnual` as 10,000 per donor | `qcd` 20,000; Riley's weight 39,000,000 cents; slices 116,180.63 / 67,267.61; Riley's IRA 338,869.01 | 10,000; 115,098.46 / 68,349.78 |
| Do not exclude the QCD from income | root 173,448.25 (108,824.30 + 64,623.95); **MAGI and tax within a cent of the correct ones** (the root absorbs the 10,000; MAGI 247,232.14, tax 35,932.000398) | `rothConversion` 183,448.24 |
| One RMD over both IRAs | `rmd` 41,509.43 | 26,415.09 |
| Count the conversion as a withdrawal | `withdrawals.traditional` 209,863.33, total 274,521.84 | 26,415.09; 91,073.60 |
| **Price 2026 IRMAA on 2026's own MAGI** (247,232.13 > 218,000) | **tier 1**: `medicarePremiums` 7,165.44, `irmaaSurcharge` 2,295.84, healthcare 13,165.44, cash draw 66,954.34, cash 13,306.57. Unlike the old household, premiums now tell the readings apart | lookback 2024 `planFallback` 0: tier 0, 4,869.60, 0 |
| Apply the age-80 phase already | base 76,500; cash draw 51,158.50 | 90,000 |
| Grow before withdrawing | cash 16,941.50; Morgan's IRA 593,486.45; Riley's 351,650.22; Roths 167,598.46 / 68,349.78 | 15,648.33; 586,410.77; 348,232.73; 173,353.38 / 71,767.27 |
| Hold `rothConversion` to its landing at 0.005 as if it were one owner's robust slice | passes today (183,448.24), but a landing ≥ 183,448.245 is allowed and gives 183,448.25 | the contract band (S\* − 0.015, S\* + 0.005) (section 3, A2) |

---

## 3. Contracts I could not find, found ambiguous, or found wrong (2026)

Part I's A1 (full year, prior-Dec-31 balances), A2 (PIA dollars), A5 (no joint-filer worksheet), A7 (spousal formula),
A8 (two birth-year conventions), A9 (cash growth untaxed), A10 (Florida's zero inside `tax`), B1 (seed and count), B2
(surplus inflows), B3–B5 hold unchanged; I re-verified each against `4a80669e`. Part I's A3 (the trim) no longer applies
to this household; its documentation part was done: the `YearResult.rothConversion` comment now names the split and the
trim (`types/result.ts` lines 254–265). What is new:

**A1. The published conversion is the landing's cents, and it can exceed both the lower bound and the root.** With two
converting owners the household amount is converted to cents half-up (`planDollarsToLedgerCents`) and split with no
drift, so `rothConversion` = cents(lo)/100. That value lies in [lo − 0.005, lo + 0.005), so in (S\* − 0.015, S\* + 0.005).
The `rothConversion` doc says the household amount is sized "(to $0.01, the lower bound)" and that the executed figure
"can be less" when an owner has no Roth IRA; it does not say the executed figure can be up to half a cent **more** than
the sized amount, or than the root. In 2026 the traced value (183,448.24) is below both; the other allowed landing gives
183,448.25, 0.0015 above the root, and TI 211,400.00166, over the ceiling. Part IV shows it happening on the traced
landings in 2027 (+0.0007 above the root) and 2029 (+0.00025).
- *Wrong, at `84b02a73`:* the `roth-conversion-annual` worksheet as reworded by D-WALKTHROUGH-WORKSHEET-WORDING
  (unreviewed) says "Tolerance, as the `YearResult.rothConversion` contract states it: one-sided, the published figure is
  at or below the root and within $0.01 of it". For a two-owner split that is false (2027's published 191,772.98 is
  0.0007 above its root). The calculation record's second limit ("the sized amount is the ceiling, and a traditional
  balance smaller than it (or an RMD reserve) lowers what the row shows", `rules/calculations/roth.ts` line 65) is also
  false for two owners. And the decision asked for "a limit on `roth-conversion-annual` naming the per-owner split":
  the worksheet's claim names it at `84b02a73`, but the record's limits still do not.
- *Recommendation:* one clause on the `rothConversion` doc and on the worksheet: "with two or more converting owners the
  published figure is the sized amount rounded half-up to the cent, so it can sit up to half a cent above the sized
  amount". The rows here use the band (S\* − 0.015, S\* + 0.005).
- *Status at revision 1:* addressed after this derivation was written. At engine `1a804da3` the worksheet's Expected
  section states the two-owner rounding (the one-sided band only for one convertible owner), the record's second limit
  reads "the sized amount is the ceiling (to within half a cent: with two or more convertible owners it is first split
  in exact cents, so the executed total is the sized amount rounded half up to the cent)", and the record carries a limit
  naming the per-owner split (`e629f309`). The clause on the `YearResult.rothConversion` comment was in the
  implementer's worktree, uncommitted, when this revision was made. The text above records the state at `84b02a73`.

**A2. Every executed total has two contract-allowed values, and the rows downstream of it depend on which.** The band
(S\* − 0.01, S\*] always contains exactly one half-cent point, so the contract alone leaves the executed cents open by one
cent in every year. In 2026: 183,448.24 (traced; Riley 68,349.78) or 183,448.25 (Riley 68,349.79). At the second value
MAGI is +0.01, senior −0.0012, TI +0.0112, tax +0.0024972, the need and the cash draw +0.0024972, cash −0.0025472, Riley's
IRA −0.0105, Riley's Roth +0.0105 and the investable total −0.0025472. *Reading used:* the ledger's cents, as the approved
rows module already does (it computes the cents from the traced `HOUSEHOLD_LANDING`), so every downstream row keeps
0.005; the conversion row itself carries the band. The engine's own dyadic grid decides it here by 0.00032 of a dollar
(100 × lo = 18,344,824.4679), about 10⁷ times the float noise, so the replayed decision is the engine's.
*Documentation gap:* nothing says a walkthrough may take the landing's cents as given; the approved part II does so for
2027–2028 and says so; this part does so for 2026 and says so here.

**A3. No worksheet for a two-owner split in a projection.** The exact-cent worksheets derive the split in isolation; the
`roth-conversion-annual` worksheet has one pooled balance. The split here rests on the allocation module's body and the
registry record's statement, as in part I.

**A4. Morgan's slice is robust, Riley's is not.** Morgan gets 11,509,846 cents at either allowed A; Riley 6,834,978 or
6,834,979. Nothing in the contracts says which owner absorbs the landing's cent; largest remainder decides it (Riley's
remainder is the larger at A = …825).

**B1. The warning set changed.** The trim warning is gone. The overshoot warning (D-ROTH-TARGET-WARNING, implemented
in RetireGolden #745 at `annualFundingApplicationAndClosePhase.ts` lines 1363–1375) is not raised in 2026 and is raised
from 2027 (part IV). Warnings are projection-level (`ProjectionResult.warnings`); a row cannot assert them (part I B6).

---

## 4. Notes for the rows author (2026)

- **Unchanged rows (same hand, same tolerance):** `age-morgan`, `age-riley`, `filing-status`, `ss-morgan`, `ss-riley`,
  `social-security`, `income-total`, `rmd`, `qcd`, `conversion-sized` (hand S\* = 340,296,501/1,855, tolerance 0.01,
  `bound: 'below'`), `amt`, `penalties`, `realized-gains`, `ltcg-zero-headroom`, the five IRMAA rows (lookback year,
  source and MAGI, tier, next threshold),
  `medicare-premiums`, `irmaa-surcharge`, `base-spending`, `healthcare`, `spending-total`, `withdrawal-traditional`,
  `withdrawal-roth`, `surplus`, `shortfall`, `balance-ira-morgan`, `balance-roth`. Their derivation strings that say
  "only Morgan converts" or quote the old tax need the new figures (`amt`: AMTI 247,232.13, TMT 27,828.35;
  `ltcg-zero-headroom`: TI 211,399.99; `surplus`: inflows 72,143.09 − 100,869.60 − 35,932.00).
- **Changed rows:** `roth-conversion`, `magi`, `tax`, `portfolio-need`, `withdrawal-cash`, `withdrawal-total`,
  `balance-cash`, `balance-ira-riley`, `investable`, `net-worth`. **New:** `balance-roth-riley`.
- **Expressions.** Keep `HOUSEHOLD_LANDING` and `HOUSEHOLD_CENTS`; `MORGAN_CENTS = Math.round(HOUSEHOLD_CENTS *
  MORGAN_WEIGHT_CENTS / (MORGAN_WEIGHT_CENTS + RILEY_WEIGHT_CENTS))` (11,509,846), `RILEY_CENTS = HOUSEHOLD_CENTS −
  MORGAN_CENTS` (6,834,978; valid because a two-part largest-remainder split always sums to A), `ROTH_CONVERSION =
  HOUSEHOLD_CENTS / 100`. Then `ORDINARY_INCOME = NET_RMD_CASH + ROTH_CONVERSION`, `MAGI = ORDINARY_INCOME +
  TAXABLE_SS_CAP`, `SENIOR_DEDUCTION = 2 * (6_000 − 0.06 * (MAGI − 150_000))`, `TAXABLE_INCOME = MAGI −
  STANDARD_DEDUCTION − SENIOR_DEDUCTION`, `FEDERAL_TAX` as now, `CASH_DRAW = NET_PORTFOLIO_NEED − NET_RMD_CASH`,
  `IRA_RILEY_END = (400_000 − RILEY_CENTS / 100) * 1.05`, `ROTH_RILEY_END = (RILEY_CENTS / 100) * 1.05`, and the
  investable total gains `ROTH_RILEY_END`.
- **`roth-conversion` tolerance.** Do not write hand = 183,448.24 with tolerance 0.01: in binary64 183,448.25 −
  183,448.24 = 0.010000000009313226 > 0.01, so the row would reject the other value the contract allows. Write hand
  `HOUSEHOLD_ROOT − 0.005` (183,448.2435175202) with tolerance 0.01: that is the band (S\* − 0.015, S\* + 0.005), which
  contains both 183,448.24 (margin 0.0035) and 183,448.25 (margin 0.0065). The same float fact applies to the approved
  2029 row (78,828.19 ± 0.01 rejects 78,828.18; Part IV §6, A3).
- **Selectors.** `balance-roth` reads `accountIdOfType(plan, 'roth')`, the first Roth account: still Morgan's `--roth`,
  since Riley's is appended after it. `balance-roth-riley` needs a selector by owner, like `traditionalOf`: the Roth
  account whose `ownerPersonId` is `personId(plan, 1)`.
- **Per-owner shares** (115,098.46 and 68,349.78) have no selector in the walkthrough. `YearResult.cashFlow` carries
  per-draw conversion lines (source, destination, owner, amount) only when a projection is run with
  `captureAnnualCashFlow`, and the harness calls `projectPlan(plan, { startYear })` without it (`walkthrough.ts`
  line 127); no other year-row field carries a per-owner conversion (`ownedTraditionalIraAggregateActivity` carries
  only assumed-basis consequences). Keep them in the derivation strings, not as rows.
- **Displays and sources.** `conversion-sized` displays 183,448.25 (the root) while the engine publishes 183,448.24 (the
  landing), as in the approved table; `roth-conversion`'s hand is a band centre (183,448.2435, displays .24), not a
  figure. Name the traced `sizeRothConversion` lower bound (body) as the source of the executed cents in every row that
  carries them.
- **Walkthrough text.** `inputs` must drop "Riley holds no Roth account" and add "Riley's Roth IRA 0". The first
  `contractNotes` entry (the dropped share, 76,551.76 of empty band) no longer holds; replace it with the split rule and
  "both shares convert; taxable income ends 0.0095 below the top of the 22% bracket". The QCD, FRA, senior-deduction
  (now: nearly fully phased out, 332.14) and spending-phase notes stand. The last note must say the executed conversion
  is the landing's cents with a one-cent band in both years (it is no longer exact in 2026). The 2026 `why` must drop
  "executed only for the spouse who holds a Roth IRA".

---

# Part IV: year 2029 for the household as decided (with 2027 and 2028 as bridges)

**Revision 2026-09-29 (the Medicare IRMAA amounts come from CMS's published table).** The engine now reads CMS's
published total Part B premium for each IRMAA tier instead of the standard premium times the applicable percentage over
25 (worksheet `medicare-irmaa-first-tier-boundary`). 2028 is the only year here in a tier where the two differ: at tier
1, Part B is 284.10 × 12 × 1.113025 = 3,794.524830 a person, not 202.90 × 35/25 × 12 × 1.113025 = 3,793.990578, so §3 C3's
`medicarePremiums` is **7,976.38236** (was 7,975.313856), C4's healthcare **14,654.53236** (was 14,653.463856), and the
2028 fixed point draws about 1.41 more from Morgan's IRA: the ledger's 2028 `magi` is 354,300.25168441515 (was
354,298.8457519252), its `tax` 60,527.28290425964 (was 60,526.9454804621), and **Morgan's 2028 close
177,683.12712224785** (was 177,684.6033513623). 2027 and 2029's Medicare rows do not move (2027 is at tier 0 and
2029 at tier 2, whose published total, 405.80, equals 202.90 × 50/25), and the 2027 and 2028 executed conversions
keep their cents. 2029 opens on the new Morgan close, so Morgan's RMD is 7,497.18 (was 7,497.24), the net RMD cash
4,781.38 (was 4,781.44), the household root 210,091.9020 and the traced landing 210,091.89606565362 (was
210,091.83500391064), executed as 21,009,190 cents (was 21,009,184): Morgan 97,295.11 and Riley 112,796.79 (were
97,295.52 and 112,796.32). Then `magi` 384,777.83 (was 384,777.75), `tax` 67,229.28 (was 67,229.26),
`netPortfolioNeed` 123,674.92 (was 123,674.90), the IRA withdrawals 134,443.82 (was 134,443.80), Riley's IRA
40,426.65 (was 40,428.28), Morgan's Roth IRA 562,512.79 (was 562,513.22), Riley's 377,005.09 (was 377,004.59) and the
investable total 979,944.52 (was 979,946.09). The tables below keep the figures as first derived; the walkthrough's
rows (`packages/planner-ui/src/planner/examples/walkthroughs/bracketFillRoth.walkthrough.ts`) and their evidence
(`DOCS/operations/walkthroughs/bracket-fill-roth.json`) carry the moved ones.

**Provenance.** As part III (same session, same checkout, same method and exclusions). I start from the part III 2026
closes as my replay and exact companion reproduce them and carry them forward; nothing is taken from the old household's
part II except methods and the calibration.

**Rounding and tolerance (read this before writing rows).**
1. **The funding fixed point accepts a half-cent residual.** The marginal cost of a drawn IRA dollar is now **24%** in all
   three years (taxable income sits in the 24% bracket, taxable Social Security is capped, the senior deduction is zero
   because MAGI exceeds 250,000 in 2027 and 2028 and has expired in 2029, AMT and NIIT are slack, Florida is 0). The band
   is 0.005 / (1 − 0.24) = **1/152 = 0.0065789** on the draw, `magi` and the withdrawal rows, 0.24/152 = 0.0015789 on
   `tax` and `netPortfolioNeed`, and 1.05/152 = 0.0069079 on a balance that carries the draw. No year converges in its 8
   direct evaluations; every landing comes from the bisection (§2 B12, §3 C11, §4 row 44).
2. **The household amount is the sizing bisection's lower bound:** hand = S\*, tolerance 0.01, `bound: 'below'`.
3. **The executed conversion is the landing's cents** (part III §3, A1–A2): two allowed values a cent apart every year;
   downstream rows take the ledger's cents.
4. **2029 opens on the ledger's 2028 closes**, as in part II. Morgan's 2028 close carries the 2027 and 2028 draw landings;
   Riley's 2028 close carries only the executed cents (she draws nothing before 2029). New in this household: `magi`,
   `tax`, `netPortfolioNeed` and both withdrawal rows of 2029 **do not depend on the opening balances or on the 2027 and
   2028 landings at all** (given 2029's executed cents), so they are closed forms of the inputs (§4 row 51).
5. **A closed form and the engine's landing can display different cents** although both sit inside the band. In 2029
   that happens on four rows: `roth-conversion`, whose hand S\* − 0.005 is a band centre, not a figure (it displays
   210,091.83 while the engine executes 210,091.84); `irmaa-lookback-magi` (closed 325,482.6337 shows .63, the ledger
   325,482.6354 shows .64),
   `balance-ira-riley` (40,428.2826 → .28 against 40,428.2857 → .29), and `investable` / `net-worth` (979,946.0937 →
   .09 against 979,946.0969 → .10). A page that prints the engine's figure beside the hand value will show a one-cent
   difference there; that is the half-cent acceptance, not an error.

---

## 1. What changes after 2026

The factors, the stand-in pack and the indexed and unindexed figures of part II §1a–1b hold unchanged (re-verified:
`params/index.ts#packForYear` lines 59–64, only the 2026 pack exists; `#indexFederalTaxPack` lines 113–146;
`simulate.ts` lines 516–543). Two rows are added for this household:

| Figure | 2026 | 2027 | 2028 | 2029 | Rule |
|---|---|---|---|---|---|
| IRMAA tier-2 floor (joint) | 274,000 | 280,850 | 287,871.25 | **295,068.03125** | × general factor, unrounded (`irmaaTierThreshold` line 310) |
| IRMAA tier-3 floor (joint) | 342,000 | 350,550 | 359,313.75 | **368,296.59375** | same |
| Tax at the ceiling (10% + 12% + 22% layers) | 35,932 | 36,830.30 | 37,751.0575 | **38,694.8339375** | 2,480 + 9,120 + 24,332 at 2026, × the factor |

The 24% bracket runs from the ceiling to the 32% bound 403,550 × factor (413,638.75 in 2027, 423,979.72 in 2028,
434,579.21 in 2029); every year's taxable income stays inside it.

---

## 2. Bridge: 2027

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| B1 | Ages; filing; 65+ | Morgan 74, Riley 72; MFJ; 2 | | part II B1 |
| B2 | Social Security | **57,121.20** (33,210 + 23,911.20) | × 1.025 | part II B2 |
| B3 | Base / healthcare / `expenses.total` | 92,250 / 11,467.428 / **103,717.428** | tier 0: the lookback is 2025, `planFallback`, 0 | part II B3–B4 |
| B4 | RMD; QCD | Morgan **22,996.5007036626** (586,410.7679433962 ÷ 25.5); Riley none; QCD **10,250**, all from Morgan's RMD | Morgan's IRA is the old household's (same 2026 slice) | part II B5–B6 |
| B5 | Income before conversion | **12,746.5007036626** | | part II B7 |
| B6 | Closed-form root | S\* = **86,393,727,173/450,500 = 191,772.9792963374** | AGI\* = 216,685 + 36,387.50 = 253,072.50 (> 250,000, so no senior deduction at the root); cap 48,553.02 | part II B8 (identical inputs) |
| B7 | Landing = `aggregateRothConversionAllocationDesired` | **6,589,269,339,985,919/2³⁵ = 191,772.97770470378**; S\* − lo = 0.0015916 | identical to the old trace (the sizing reads nothing that changed) | `rothConversion.ts` lines 193–201 (body) |
| B8 | Owner split | A = **19,177,298**; weights **56,341,427** (563,414.2672397336) and **34,823,273** (348,232.731); W = 91,164,700. Morgan exact 11,851,915.6573 → **11,851,916**; Riley exact 7,325,382.3427 → **7,325,382**; no drift | Riley's weight is her new IRA balance after her 2026 conversion | allocation module lines 373–387 |
| B9 | **`rothConversion`** | **191,772.98** = Morgan **118,519.16** (→ `--roth`) + Riley **73,253.82** (→ `--roth-r`) | **Not robust:** a landing below 191,772.975 gives A = 19,177,297, Morgan 11,851,915 (118,519.15) and a total of 191,772.97. The traced total is **0.0007037 above the root**, so taxable income before any draw is 216,685.0007037, over the ceiling | part III §3, A1–A2 |
| B10 | Ordinary base / cash inflows / pre-tax need | 204,519.4807036626 / 69,867.7007036626 / 33,849.7272963374 | 12,746.5007 + 191,772.98; 57,121.20 + 22,996.5007 − 10,250 | `annualFundingApplicationAndClosePhase.ts` lines 693, 720–729 |
| B11 | Which accounts fund the need | **all of the cash** (15,648.3263671064), then **Morgan's IRA** (444,895.11 available after the RMD and the conversion, 372,484.97 left after the draw); Riley's IRA untouched | cash runs out this year, as in the old household (there with 32,826.54) | `annualWithdrawalPlanning.ts` lines 225–235, 270 (body) |
| B12 | Fixed point | closed form **n\* = 88,058.4593909354**; landing **3,025,665,682,202,635/2³⁵ = 88,058.46103358301** (+0.0016426), residual −0.0012484 | n\* = (P + 36,830.30 + 0.24 × (T − S\*) − 0.24 × cash)/0.76 with T − S\* = +0.0007036626. 8 direct evaluations (33,849.7273 → 75,048.3637 → 84,936.0364 → 87,309.0779 → 87,878.6078 → 88,015.2950 → 88,048.0999 → 88,055.9731; last residual 1.8896); U₀ = 88,057.86268661375 (residual +0.4535), doubled once; the 24th midpoint is accepted; **35 evaluations** | `annualFundingFixedPoint.ts` lines 19, 105–204 (body) |
| B13 | Need-based traditional draw | **72,410.1346664766** (closed 72,410.1330238290) | landing − cash | — |
| B14 | Taxable SS; senior; deduction | 48,553.02 (cap); **0** (MAGI > 250,000; the old household had 6,632.65); 36,387.50 | | `federalTax.ts` lines 395–407 |
| B15 | AGI = **`magi`** | **325,482.6353701392** (closed **325,482.6337274916**) | 204,519.4807036626 + 72,410.1346664766 + 48,553.02. Closed form without the landing: [T + E − SS − cash + cap + 36,830.30 − 0.24 × (36,387.50 + 216,685)] / 0.76 | `YearResult.magi` doc |
| B16 | TI; `tax` | **289,095.1353701392** (72,410.1353701392 over the ceiling); 2,542 + 9,348 + 24,940.30 + 0.24 × 72,410.1353701392 = **54,208.7324888334** (closed 54,208.7320945980) | AMT 0 (TMT 47,262.19); Florida 0 | worksheets `federal-ordinary-bracket-tax`, `federal-amt-screen` (method) |
| B17 | Need; withdrawals | `netPortfolioNeed` 100,804.9604888334; cash 15,648.3263671064; traditional 95,406.6353701392; total 111,054.9617372456; surplus 0 | | as 2026 |
| B18 | Closes | cash **0**; Morgan **391,109.2212019199** (= 372,484.9725732570 × 1.05; closed 391,109.2229266999); Riley **288,727.85655** (= (348,232.731 − 73,253.82) × 1.05); Morgan's Roth **306,466.17015**; Riley's Roth **152,272.14345**; investable 1,138,575.3913519199 | | `annualPostSolveAccountGrowth.ts` line 137 |
| B19 | Warning | the overshoot warning **is raised**: a fill-to-target year with a conversion, a need-based traditional draw above 0.01, and final TI 72,410.14 over the ceiling (more than 0.01) | | `annualFundingApplicationAndClosePhase.ts` lines 1363–1375 |
| B20 | Carried into 2029 | the 2027 `magi` is the 2029 IRMAA base | | `YearResult.magi` doc |

## 3. Bridge: 2028

| # | Figure | Value | Derivation | Contract source |
|---|---|---|---|---|
| C1 | Ages | Morgan 75, Riley **73** (her first RMD year) | | part II C1 |
| C2 | Social Security | **58,549.23** | × 1.050625 | part II C2 |
| C3 | IRMAA | lookback **2026, `projected`, 247,232.1343396226** (part III row 27); tier-1 floor 229,036.25, tier-2 floor 287,871.25: **tier 1**; Part B 202.90 × 35/25 × 1.113025 × 12 = 3,793.990578 and Part D 14.50 × 12 × 1.113025 = 193.66635 per person: **`medicarePremiums` 7,975.313856**, **`irmaaSurcharge` 2,555.327316**; `irmaaNextTierThreshold` 287,871.25 | the old household's 2026 MAGI gave tier 0 | `simulate.ts#resolveMagiFor`; `tax/medicare.ts` lines 28–61; `params/index.ts` lines 295–370; registry `usc-42-1395r-i-irmaa-applicable-percentage` (`medicareAndHealthCoverage.ts` line 366) |
| C4 | Base / healthcare / total | 94,556.25 / **14,653.463856** / **109,209.713856** | healthcare = 7,975.313856 + 2 × 3,339.075 | worksheet `spending-healthcare-annual` |
| C5 | RMDs | Morgan **15,898.7488293463** (391,109.2212019199 ÷ 24.6); Riley **10,895.3908132075** (288,727.85655 ÷ 26.5, taken in full in her first year); total 26,794.1396425539 | | part II C5 |
| C6 | QCD 10,506.25 | Morgan **6,234.0583469617**, Riley **4,272.1916530383** | by RMD share, Morgan (`--p1`) first, Riley the remainder | `annualLegacyQcdGiftPlan.ts` lines 104–158 (body) |
| C7 | Income before conversion | **16,287.8896425539** | | |
| C8 | Root; landing | S\* = **193,344.5773574461** (AGI\* 259,399.3125, senior 0, cap 49,766.8455); lo = **6,643,268,928,315,263/2³⁵ = 193,344.57256817442**, S\* − lo = 0.0047893; hi₀ 222,102.12499999997; 25 halvings; width 0.0066192 | | as B6–B7 |
| C9 | Owner split | A = **19,334,457**; weights **37,521,047** (375,210.4723725735) and **27,783,247** (277,832.4657367924); Morgan exact 11,108,749.9057 → **11,108,750**; Riley 8,225,707.0943 → **8,225,707** | | as B8 |
| C10 | **`rothConversion`** | **193,344.57** = Morgan **111,087.50** + Riley **82,257.07** | 0.0073574 below the root. **Not robust:** a landing at or above 193,344.575 gives A = 19,334,458, Riley 8,225,708 and 193,344.58. Morgan's weight carries the 2027 draw landing, but no allowed landing moves his exact share across a half cent | part III §3, A2 |
| C11 | Fixed point | all from **Morgan's IRA** (264,122.97 available); closed form **n\* = 94,899.5394048145**; landing **6,521,446,773,162,781/2³⁶ = 94,899.54060937134** (+0.0012046), residual −0.0009155; 8 direct (last residual 2.1098); U₀ 94,898.87315256373 (residual +0.5064), doubled once; 24th midpoint; **35 evaluations** | n\* = (P + 37,751.0575 + 0.24 × (T − S\*))/0.76, T − S\* = −0.0073574461 | as B12 |
| C12 | **`magi`** | **354,298.8457519252** (closed 354,298.8445473684, the same with any opening balance) | ordinary 304,532.0002519252 + cap 49,766.8455 | |
| C13 | Senior; TI; `tax` | **0** (MAGI > 250,000 in the deduction's last year; old household 3,650.56); **317,001.6582519252** (94,899.5332519252 over the ceiling); **60,526.9454804621** (closed 60,526.9451913684); AMT 0 (TMT 53,820.32) | | |
| C14 | Need; withdrawals | `netPortfolioNeed` 111,187.4293364621; traditional = total = 121,693.6802519252; cash 0 | | |
| C15 | Closes | Morgan **177,684.6033513623** (= 169,223.4317632022 × 1.05; chain closed form 177,684.6064271660); Riley **205,354.1655236321** (= (288,727.85655 − 10,895.3908132075 − 82,257.07) × 1.05; no draw, so exact given the cents); Morgan's Roth **438,431.3536575**; Riley's Roth **246,255.6741225**; cash 0; investable 1,067,725.7966549944 (chain 1,067,725.7997307981) | | |
| C16 | Warning | raised again (a set, so once per projection) | | |

---

## 4. Year 2029 in full

"Tol." is the absolute tolerance a test row can carry, against the **Value** column's closed form where one is given.
"Traced" is the exact consequence of the replayed landings. "Closed form" is the exact fixed point (or root) opened on the
ledger's 2028 closes. "Chain" is the value with every year's fixed point exact from 2026 on (executed cents held).

### 4a. Timeline and pack

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 1 | Morgan's `ageAttained` | **76** | 2029 − 1953 | `PersonYearState.ageAttained` | exact |
| 2 | Riley's `ageAttained` | **74** | 2029 − 1955 | same | exact |
| 3 | `filingStatus`; people 65+ | `marriedFilingJointly`; 2 | | `YearResult.filingStatus` doc | exact |
| 4 | Pack, factor | the 2026 pack standing in; general 1.076890625 (float 1.0768906249999999), health 1.174241375 | | `params/index.ts#packForYear` (line 59); `simulate.ts` lines 516–543 | — |
| 5 | Indexed federal figures | ceiling **227,654.678125**; deduction 38,229.6171875; 22% start 108,550.575; 12% start 26,706.8875; AMT exemption 150,980.065625; 15% LTCG start 106,504.4828125 | table 1b of part II | `indexFederalTaxPack` | — |
| 6 | Senior deduction | **none** | 2029 > `lastApplicableYear` 2028 (it would be 0 anyway: MAGI > 250,000) | `federalTax.ts` line 403 | — |
| 7 | Spending phase | inactive (Morgan 76 < 80) | Morgan is the person `expenses.phasesAgeOf` names | `annualLifestyleLayers.ts` lines 62–65 (body) | — |

### 4b. Social Security (unchanged)

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 8 | Morgan's stream | **34,891.26** (exact 34,891.25625) | 2,500 × 1.08 × 12 × 1.076890625 | worksheets `social-security-benefit-annual`, `social-security-cola-factor` (method) | 0.005 |
| 9 | Riley's stream | **25,121.70** (exact 25,121.7045) | 1,800 × 1.08 × 12 × 1.076890625; the spousal candidate equals, not exceeds, her own | same | 0.005 |
| 10 | **`incomes.socialSecurity`** = **`incomes.total`** | **60,012.96** (exact 60,012.96075) | 55,728 × 1.076890625 | worksheet `income-total-annual` | 0.005 |

### 4c. RMDs and the QCD

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 11 | Morgan's RMD | **7,497.24** (7,497.2406477368) | 177,684.6033513623 (C15, the ledger's close) ÷ 23.7. Chain: 7,497.2407775176 | `rmd/rmd.ts` line 51; `simulate.ts` line 1367 | 0.005 |
| 12 | Riley's RMD | **8,053.10** (8,053.1045303385) | 205,354.1655236321 ÷ 25.5 (age 74, her second RMD year; Uniform table) | same | 0.005 |
| 13 | **`rmd`** | **15,550.35** (15,550.3451780753) | 7,497.2406 + 8,053.1045 (old household 30,224.60) | `YearResult.rmd` doc | 0.005 |
| 14 | QCD request, donors, caps | 10,768.90625; both; 119,534.859375 each | | `annualLegacyQcdGiftPlan.ts` lines 90–107 (body) | — |
| 15 | QCD routing | Morgan **5,191.9800328934**, Riley **5,576.9262171066**; beyond-RMD 0 | gift × own RMD ÷ total, Morgan first, Riley the remainder; each share fits inside its owner's RMD | lines 108–158 (body) | — |
| 16 | **`qcd`** | **10,768.91** (exact 10,768.90625) | | `YearResult.qcd` doc | 0.005 |
| 17 | RMD cash reaching the household = income before the conversion | **4,781.4389280753** | 15,550.3452 − 10,768.90625 | `annualAggregateRothConversionPhase.ts` lines 310–325 (body) | — |

### 4d. The Roth conversion

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 18 | Metric at zero conversion | **0** | provisional 34,787.9193 → taxable SS (34,787.9193 − 32,000)/2 = 1,393.9596; AGI 6,175.3986 < 38,229.6172 | `federalTax.ts#computeFederalTax` | — |
| 19 | Closed-form root | **S\* = 210,091.8397469247** | AGI\* = 227,654.678125 + 38,229.6171875 = 265,884.2953125 (no senior deduction; taxable SS capped at 51,011.0166375 at every bisection midpoint); S\* = 265,884.2953125 − 51,011.0166375 − 4,781.4389280753. Chain: 210,091.8396171439 | rows 5, 17 | — |
| 20 | Bisection trace | lo = **3,609,350,241,993,697/2³⁴ = 210,091.83500391064** | hi₀ = 227,654.67812499998, no doubling, 25 halvings, width 0.0067846. Last midpoints: 210,091.85535782 (+0.0156109, hi), 210,091.82821927 (−0.0115277, lo), 210,091.84178855 (+0.0020416, hi), 210,091.83500391 (−0.0047430, lo). S\* − lo = 0.0047430 | `rothConversion.ts` lines 158–201 (body) | — |
| 21 | `grossAmountForTaxable` | **= lo exactly** | **Morgan's post-RMD IRA (170,187.36) no longer covers the household amount**: the loop takes all of it, then 39,904.47 from Riley's; balM + (lo − balM) = lo in binary64 (the subtraction is exact) | `annualAggregateRothConversionTargetPlan.ts` lines 177–200 (body) | — |
| 22 | **`aggregateRothConversionAllocationDesired`** | **210,091.84** (exact lo) | no safety-net trim | `YearResult.aggregateRothConversionAllocationDesired` doc | **hand S\* = 210,091.8397469247, 0.01, `bound: 'below'`** |
| 23 | `aggregateRothConversionAllocationBalances` | `--ira-m` 170,187.3627036255; `--ira-r` 197,301.0609932936 (double 197,301.06099329353); `--roth` 438,431.3536575; `--roth-r` 246,255.6741225 | post-RMD, pre-drain | allocation module lines 231–241 | 0.005 each |
| 24 | Split in cents | A = **21,009,184**; weights **17,018,736** and **19,730,106**; W = 36,748,842 | "210091.83500391064" → 21,009,183.500391 cents, rounded up: **it clears the half cent by 0.0000039 of a dollar** | `planBalanceAdapter.ts` lines 25–55 (body) | — |
| 25 | Slices | Morgan exact 9,729,551.6433 → **9,729,552 = 97,295.52**; Riley 11,279,632.3567 → **11,279,632 = 112,796.32**; no drift | largest remainder | worksheets `exact-cent-pro-rata-half-up`, `exact-cent-largest-remainder-slices` | — |
| 26 | Robustness | **±1 cent under the contract, with Morgan absorbing it** | A = …183 (any landing below 210,091.835) gives Morgan 9,729,551 and a total of 210,091.83. On the engine's grid the landing is decided (S\* sits 0.0047 above one grid point and 0.0020 below the next), and the cents by 3.9 millionths of a dollar. With the 2027 and 2028 draw landings free, Morgan's weight moves by up to ±1.36 cents ((1.05² + 1.05)/152 × (1 − 1/23.7)) and his exact share by ±0.42 cents, enough to cross the half cent 0.14 of a cent below it, so his slice (and the two Roth closes) depend on the ledger's 2028 close too | part III §3, A2 | — |
| 27 | **`rothConversion`** | **210,091.84** (float 210,091.84000000003) = Morgan **97,295.52** (`--ira-m` → `--roth`) + Riley **112,796.32** (`--ira-r` → `--roth-r`) | **0.0002531 above the root**: taxable income before the draw ends 0.0002531 over the ceiling | `YearResult.rothConversion` doc | **hand S\* − 0.005 = 210,091.8347469247, 0.01** |

### 4e. IRMAA and healthcare

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 28 | **`irmaaLookbackMagiYear`** / **`…Source`** | **2027** / **`projected`** | | `annualHealthcareExpenses.ts` line 98; `simulate.ts#resolveMagiFor` | exact |
| 29 | **`irmaaLookbackMagi`** | **325,482.63** (closed 325,482.6337274916; traced 325,482.6353701392) | the 2027 MAGI (B15), which carries that year's two-owner conversion and a 72,410 draw | `YearResult.irmaaLookbackMagi` doc | **1/152 → 0.0066** |
| 30 | Floors; **`irmaaTier`** | tier-2 floor 295,068.03125, tier-3 floor 368,296.59375; **2** | 325,482.63 is above the first, 30,414.60 over, and 42,813.96 under the second: not a knife-edge | `params/index.ts#irmaaTierForMagi` (strict ">"), line 310 | exact |
| 31 | Part B, Part D per person | 202.90 × 50/25 × 1.174241375 × 12 = **5,718.0857997**; 37.50 × 12 × 1.174241375 = **528.40861875** | the standard premium scaled by the applicable percentage over 25; the tier's Part D surcharge for every Medicare person | `tax/medicare.ts` lines 28–61; registry `usc-42-1395r-i-irmaa-applicable-percentage`; worksheet `medicare-irmaa-first-tier-boundary` (tier 1, single filer: method only) | — |
| 32 | **`medicarePremiums`** | **12,492.99** (exact 12,492.9888369) | 2 × (5,718.0857997 + 528.40861875) | `YearResult.medicarePremiums` doc | 0.005 |
| 33 | **`irmaaSurcharge`** | **6,774.90** (exact 6,774.9030372) | 2 × ((405.80 − 202.90) × 12 × 1.174241375 + 528.40861875) | `YearResult.irmaaSurcharge` doc | 0.005 |
| 34 | **`irmaaNextTierThreshold`** | **368,296.59** (exact 368,296.59375; float 368,296.59374999994) | tier 2, so the tier-3 floor | `YearResult.irmaaNextTierThreshold` doc; `annualHealthcareExpenses.ts` lines 197–206 | 0.005 |
| 35 | Medicare extras | 7,045.45 (exact 7,045.44825) | 250 × 12 × 1.174241375 × 2 | | — |
| 36 | **`expenses.healthcare`** | **19,538.44** (exact 19,538.4370869) | 12,492.9888369 + 7,045.44825 | worksheet `spending-healthcare-annual` | 0.005 |

### 4f. Spending and the pre-tax need

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 37 | **`expenses.baseSpending`** | **96,920.16** (exact 96,920.15625) | 90,000 × 1.076890625 | worksheet `spending-base-annual` | 0.005 |
| 38 | **`expenses.total`** | **116,458.59** (exact 116,458.5933369) | + healthcare | worksheet `spending-total-annual` | 0.005 |
| 39 | Cash inflows | 64,794.3996780753 | SS 60,012.96075 + RMD 15,550.3452 − QCD 10,768.90625 | `annualFundingApplicationAndClosePhase.ts` lines 720–729 | — |
| 40 | Pre-tax need (the seed) | 51,664.1936588247 | 116,458.5933369 − 64,794.3996781 | `annualFundingFixedPoint.ts` lines 208–211 | — |

### 4g. The need-based IRA draw

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 41 | Which IRA, in which order | **all of Morgan's IRA, then Riley's.** Cash is 0 (since 2027). Morgan's IRA holds **72,891.8427036255** after his RMD and his conversion; the need exceeds it, so it is **drained to exactly 0** and **46,001.61** comes from Riley's IRA (84,504.74 available) | sequential category order, Plan order within the category | `annualWithdrawalPlanning.ts` lines 67–74, 182–235 (body); `YearWithdrawals` doc (category only); part II §6 A4 | — |
| 42 | Is the draw taxable, does it feed back | yes, ordinary income at **24%** in both IRAs (no basis); it does not change the conversion (sized first) | | `annualFundingCandidateEvaluation.ts` lines 268–280 (body) | — |
| 43 | Closed-form fixed point | **n\* = 118,893.4574435036** | n = P + 38,694.8339375 + 0.24 × (TI − 227,654.678125), TI = ordinary base 214,873.2789280753 + n + 51,011.0166375 − 38,229.6171875, so 0.76 n = 51,664.1936588247 + 38,694.8339375 + 0.24 × 0.0002530753 = 90,359.0276570628. Chain: 118,893.4573137229 | rows 17, 27, 40 | — |
| 44 | **Engine landing** | **2,042,573,993,723,457/2³⁴ = 118,893.45441732189**; n\* − landing = **0.0030262** | 8 direct evaluations: 51,664.1937 → 102,758.4341 → 115,021.0518 → 117,964.0801 → 118,670.4069 → 118,839.9253 → 118,880.6097 → 118,890.3740 (last residual 2.3434). U₀ = 118,892.71741527032 (residual +0.5624), doubled once. Bisection: last midpoints 118,893.1709550 (+0.2177313), 118,893.3977249 (+0.0453862), 118,893.5111098 (−0.0407864), **118,893.4544173 (+0.0022999, accepted, the 22nd)**; **33 evaluations** | `annualFundingFixedPoint.ts` lines 19, 105–204 (body) | — |
| 45 | Draw from Riley's IRA | **46,001.61** (traced 46,001.6117136964; closed 46,001.6147398781) | landing − 72,891.8427036255 | — | — |

### 4h. Income, AGI, deductions, federal tax (traced; closed forms beside)

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 46 | Ordinary income | 333,766.7333453972 | 214,873.2789280753 + 118,893.4544173219 | `annualFundingCandidateEvaluation.ts` (body) | — |
| 47 | Taxable SS | **51,011.02** (51,011.0166375) | the cap binds (the 85% formula gives 277,807.23) | worksheet `federal-taxable-social-security-tiers` (method) | — |
| 48 | AGI = **`magi`** | **384,777.75** (closed **384,777.7530090789**; traced 384,777.7499828972) | ordinary + taxable SS | `YearResult.magi` doc; worksheet `medicare-magi-composition` | **1/152 → 0.0066**, against the closed form |
| 49 | Deduction; TI | 38,229.6171875; **346,548.13** (traced 346,548.1327953972, 118,893.4546703972 over the ceiling; closed 346,548.1358215789) | no senior deduction | `federalTax.ts#computeFederalTax` | — |
| 50 | Tax by bracket | 2,670.68875 + 9,821.2425 + 26,202.9026875 + 0.24 × 118,893.4546703972 (28,534.4291208953) | the fourth layer is new: this year's draw is taxed at 24% | worksheet `federal-ordinary-bracket-tax` (method) | — |
| 51 | **`tax`** | **67,229.26** (closed **67,229.2637846789**; traced 67,229.2630583953) | AMT 0 (AMTI 384,777.7500, excess over 150,980.065625 = 233,797.6844, × 26% = 60,787.3979 < regular); NIIT 0; Florida 0. **Closed form without any opening balance:** MAGI\* = [T + E − SS + cap + 38,694.8339375 − 0.24 × (38,229.6171875 + 227,654.678125)] / 0.76, where T = 210,091.84, E = 116,458.5933369: the RMD cancels because it enters both the income and the cash that reduces the draw | `YearResult.tax` doc ("at the accepted funding fixed point"); worksheets `tax-total-annual`, `federal-amt-screen` (method) | 0.24/152 = 0.0016 → 0.005 |
| 52 | NIIT; `ltcgZeroHeadroom`; `amt`; `penalties`; `realizedGains` | 0; **0** (TI > 106,504.48); **0**; **0**; **0** | | `federalTax.ts` lines 638–641; worksheets `year-result-ltcg-zero-headroom`, `federal-amt-screen`, `tax-penalties-annual`, `tax-realized-gains-annual` | exact 0 |
| 53 | 22% band left empty | **none: the year ends 118,893.45 over the top of the 22% bracket** | the conversion alone fills the band to 0.00025 over; the need-based draw then lands wholly in 24% | rows 27, 49 | — |

### 4i. Cash flow and withdrawals

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 54 | **`netPortfolioNeed`** | **123,674.90** (closed **123,674.8963715789**; traced 123,674.8956452953) | 116,458.5933369 + tax − 60,012.96075 | worksheet `portfolio-need-annual` | 0.005 |
| 55 | `requiredNeed` at the landing (not published) | 118,893.4567172200 | the draw falls short of it by the accepted residual 0.0022999 | `annualFundingCandidateEvaluation.ts` line 467 (body) | — |
| 56 | `withdrawals.cash` / `.roth` / `.taxable` / `.hsa` | 0 / 0 / 0 / 0 | the conversion is not a withdrawal | `YearWithdrawals.total` doc | exact 0 |
| 57 | **`withdrawals.traditional`** = **`withdrawals.total`** | **134,443.80** (closed **134,443.8026215789**; traced 134,443.7995953972) | draw + both RMDs; closed form = MAGI\* − T − cap + QCD, independent of the openings | worksheets `withdrawals-by-category-annual`, `withdrawals-total-annual` | **1/152 → 0.0066** |
| 58 | `surplusInvested` / `shortfall` | 0 / 0 | fully funded (Riley's IRA still holds 38,503.13 after the draw) | worksheets `surplus-invested-annual`, `spending-shortfall-annual` | exact 0 |

### 4j. Year-end balances (growth after flows)

| # | Figure | Value | Derivation | Contract source | Tol. |
|---|---|---|---|---|---|
| 59 | **`balances[--ira-m]`** | **0** | drained by the need-based draw (row 41); 0 × 1.05. Exactly 0 at every landing the contracts allow: the need exceeds his balance by 46,001.61 | worksheet `accounts-balance-per-account-annual` | exact 0 (0.005) |
| 60 | **`balances[--ira-r]`** | **40,428.28** (closed **40,428.2825660862**; traced 40,428.2857435771; chain 40,428.2857956801) | (197,301.0609932936 − 112,796.32 − draw from Riley) × 1.05. Closed form: (Morgan's 2028 close + Riley's 2028 close − 210,091.84 − `withdrawals.traditional`) × 1.05, because Morgan's IRA empties | same | **1.05/152 → 0.007**, with the 2028 closes as the ledger holds them |
| 61 | **`balances[--roth]`** (Morgan) | **562,513.22** (exactly 562,513.217340375) | (438,431.3536575 + 97,295.52) × 1.05; the closes 173,353.383 → 306,466.17015 → 438,431.3536575 | same | 0.005 |
| 62 | **`balances[--roth-r]`** (Riley) | **377,004.59** (exactly 377,004.593828625) | (246,255.6741225 + 112,796.32) × 1.05; the closes 71,767.269 → 152,272.14345 → 246,255.6741225 | same | 0.005 |
| 63 | **`balances[--cash]`** | **0** | empty since 2027 | same | 0.005 |
| 64 | **`investableTotal`** = **`netWorth`** | **979,946.09** (closed **979,946.0937350863**; traced 979,946.0969125771; chain 979,946.0969646801) | 0 + 0 + 40,428.2826 + 562,513.2173 + 377,004.5938; = 1.05 × (the four 2028 closes − `withdrawals.traditional`) | worksheets `accounts-investable-total-annual`, `accounts-net-worth-annual` | **0.007** |

### 4k. Warnings

| # | Figure | Value | Contract source |
|---|---|---|---|
| 65 | Projection warnings (not assertable from a row) | the overshoot warning ("Spending withdrawals from traditional accounts pushed income above the Roth-conversion target in some years."), raised from 2027: final TI ends 72,410.14 / 94,899.53 / 118,893.45 over the ceiling in 2027 / 2028 / 2029. No trim warning, no reduced-conversion warning (each owner's IRA covers his or her slice) | `annualFundingApplicationAndClosePhase.ts` lines 1363–1375; `annualAggregateRothConversionPhase.ts` lines 680–690, 853–880 |

**The 2029 rule, stated plainly.** Federal figures Congress indexes are the 2026 ones × 1.025³; the §86 thresholds are
not, and the senior deduction has ended. The strategy sizes 210,091.84 as the conversion that brings taxable income to
227,654.68, splits it by the spouses' IRA balances after their RMDs (Morgan 97,295.52, Riley 112,796.32), and both
convert. Medicare is priced on 2027's MAGI of 325,482.63, which carries that year's conversion and its first large
need-based draw: tier 2, 12,492.99 of premiums, 6,774.90 of it surcharge. The cash ran out in 2027, so the year's need
comes from the IRAs, all of Morgan's first (it empties) and then 46,001.61 of Riley's, and every dollar of it is taxed in
the 24% bracket, above the target the conversion filled. The solver stops within half a cent of balance.

---

## 5. Wrong readings a test should reject (2029)

Opened on the ledger's 2028 closes; each reading at its own exact fixed point ("about" within a cent of the engine).

| Wrong reading | What it produces in 2029 | Correct |
|---|---|---|
| **Riley's share dropped** (the old rule; no Roth for Riley) | `rothConversion` 97,295.52; about: draw 84,030.56, MAGI 237,118.54, TI 198,888.92, tax 32,366.37, Riley's IRA 195,470.46, Riley's Roth 258,568.46 | 210,091.84; 118,893.46; 384,777.75; 67,229.26; 40,428.28; 377,004.59 |
| **Price 2029 IRMAA on 2029's own MAGI** | **tier 3**: premiums 16,569.20, surcharge 10,851.12, healthcare 23,614.65; about: draw 124,256.90, tax 68,516.49 | tier 2; 12,492.99; 6,774.90; 19,538.44 |
| Price it on 2028's MAGI (354,298.85) | tier 2 as well: **premiums cannot tell them apart**; only `irmaaLookbackMagi` 354,298.85 and `irmaaLookbackMagiYear` 2028 do | 325,482.63, 2027 |
| Use the unindexed floors (218,000 / 274,000 / 342,000) | tier 2 as well; `irmaaNextTierThreshold` **342,000** | 368,296.59 |
| Stop at the first IRMAA tier | tier 1: premiums 8,413.96, surcharge 2,695.87; about: draw 113,526.31, Riley's IRA 46,063.79 | tier 2 |
| **Keep the senior deduction after 2028** | **no 2029 figure changes** (MAGI is above 250,000, where it is 0 anyway): this reading cannot be rejected in 2029, nor in 2027 or 2028 | — |
| Index the §86 thresholds | no figure changes (the cap binds at the year and at the root) | — |
| **Draw Riley's IRA before Morgan's** | Riley's IRA 0, Morgan's 40,428.28 (the same total) | Morgan 0, Riley 40,428.28 |
| **Size the conversion net of the need-based draw** | household amount 119,732.81; about: draw 90,359.03, TI at the ceiling, tax 38,694.83, MAGI 265,884.29 | 210,091.84; 67,229.26 |
| Treat the draw as untaxed, or stop the fixed point after one pass | draw 90,359.03 and tax 38,694.83; or need 102,758.43 and tax 51,094.24 | 118,893.46; 67,229.26 |
| No stand-in indexing (2026 figures at face value) | household amount 191,107.54; about: MAGI 362,158.14, tax 63,593.95 | 210,091.84; 384,777.75; 67,229.26 |
| Inflate Part B and the extras at general inflation | healthcare 17,918.60; about: draw 116,762.09, tax 66,717.74 | 19,538.44 |
| Apply the pack's 2.8% COLA from 2026 | household amount 209,642.63; about: tax 67,062.37 | 210,091.84 |
| Read `qcdAnnual` as 10,768.91 per donor | `qcd` 21,537.81; household amount 214,873.28; about: tax 68,739.19, Riley's IRA 22,514.99 | 10,768.91; 210,091.84 |
| Do not exclude the QCD from income | household amount 199,322.93; MAGI and tax within a cent of the correct ones (384,777.75, 67,229.26) | `rothConversion` 210,091.84 |
| Apply the age-80 spending cut already | base 82,382.13; about: draw 99,764.48, tax 62,638.31 | 96,920.16 (first in 2033) |
| Weight the split by the December 31 balances | slices 97,457.72 / 112,634.12; the Roths 562,683.53 / 376,834.28 (the IRA closes do not change, since Morgan's empties) | 562,513.22 / 377,004.59 |
| Riley's RMD on Morgan's divisor 23.7, or her first-year 26.5 | 8,664.73 (`rmd` 16,161.97), or 7,749.21 (15,246.45) | 8,053.10; 15,550.35 |
| Count the conversion as a withdrawal | `withdrawals.traditional` 344,535.64 | 134,443.80 |
| Grow before withdrawing | Morgan's IRA still drained (0), Riley's 57,655.06, Roths 557,648.44 / 371,364.78, investable 986,668.28 | 0; 40,428.28; 562,513.22 / 377,004.59; 979,946.09 |
| Hold `magi` and the withdrawal rows to the closed form at 0.005 | passes today (the landing is 0.0030262 below), but would reject landings the contract allows, up to 0.0065789 away | the band 1/152 |

---

## 6. Contracts I could not find, found ambiguous, or found wrong (2027–2029)

**A1. The fixed point's band** (part II §6 A1, re-verified at `annualFundingFixedPoint.ts` lines 19, 105–204). Now
1/152 on the draw-type rows every year. The traced landings sit +0.0016426 (2027), +0.0012046 (2028) and −0.0030262 (2029)
from n\*. The half-cent acceptance itself is published: `projection/moneyTolerance.ts` lines 1–11 (the ledger
"accepts its total annual residual at or below half a cent"), and `DOCS/walkthroughs/INDEX.md` states the walkthrough
rule that such a fixed point gives that band divided by one less the marginal rate. Only the mechanics (8 direct
evaluations, the bisection over [0, U], acceptance on the residual) are body-only.

**A2. Executed cents** (part III §3, A1–A2). The traced cents are 191,772.98 (0.0007 above its root), 193,344.57 and
210,091.84 (0.00025 above its root). The contract allows 191,772.97, 193,344.58 and 210,091.83 as well. In 2029 the
landing's cents are decided by 0.0000039 of a dollar on the engine's grid.

**A3. The approved rows module's 2029 conversion band is a hair too narrow.** `ROTH_CONVERSION_2029 = 78_828.19` with
`CONVERSION_CENT_TOLERANCE = 0.01` rejects 78,828.18, the value its own comment says the earlier landings allow: in
binary64 78,828.18 − 78,828.19 = −0.010000000009313226. The same holds for any "cents ± 0.01" row. Use hand = S\* − 0.005
with 0.01, or a tolerance a little above a cent.

**A4. The draw order inside the traditional category is load-bearing now.** It was body-only in part II (A4), where it
left Riley's IRA untouched. Here it empties Morgan's IRA in 2029 and takes 46,001.61 from Riley's. The category order is
documented (`YearWithdrawals` doc, domain rules §11); the Plan order within a category is `drainCategory` walking the
states (`annualWithdrawalPlanning.ts` lines 225–235). Not documented; the page should say so.

**A5. IRMAA beyond the first tier.** The only tier worksheet is `medicare-irmaa-first-tier-boundary` (single filer,
tier 1). Tier 2 here rests on the pack table (`year2026.ts` lines 191–217), `irmaaTierForMagi`, `medicareAnnualPremiumPerPerson`
and the applicable-percentage record: the premium is the standard one scaled by 50/25, and the record
`usc-42-1395r-a-3-part-b-standard-premium` (line 955) says tier premiums derived this way differ from CMS's published
table by a few cents. The Part D surcharge is charged to every Medicare month although the plan has no Part D
enrollment input (`medicare.ts` lines 42–58, body). The lower floors are left unrounded (the `irmaaTierThreshold` comment
at lines 306–309 names the (i)(5)(B) rounding it does not apply). Method citations; not a figure in doubt.

**A6. The senior deduction is invisible from 2027 on under the engine's reading, and the misreading shows only
in the sizing of 2027 and 2028.** In the old household it was 6,632.65 in 2027 and 3,650.56 in 2028; here MAGI exceeds 250,000 in both
years, where the per-person reading gives 0. The combined misreading (one phase-out against 12,000, zero only at
350,000) is not 0 in 2027: at 2027's root (MAGI 253,072.50) it gives 5,815.65, so it moves the sizing root itself, and
priced consistently it gives a 2027 root of 197,259.44 (+5,486.46), MAGI 332,367.57 (senior 1,057.95) and tax
55,607.21. That 2027 MAGI is 2029's `irmaa-lookback-magi`, so the misreading moves that row by about +6,885 (the tier
stays 2: 295,068.03 < 332,367.57 < 368,296.59). In 2028 it also moves the sizing root (to 198,472.92 with the earlier years held), though the year's final MAGI is
above 350,000, where it gives 0; and 2029's own deduction has expired, so no reading of 2029's own senior deduction changes a 2029 figure. The rule is unambiguous
(registry record and domain rules §1), but no worksheet derives it (part I A11).

**A7. The 2029 balances depend on the earlier landings through Morgan's drained IRA.** Riley's close is the two IRAs'
opening total less the conversion and the withdrawals, grown; Morgan's 2028 close carries the 2027 and 2028 landings.
With the 2028 closes as the ledger holds them the band is 1.05/152; with every landing free (cents pinned) it is
(1.05³ + 1.05² + 1.05)/152 = 0.0217771. `magi`, `tax`, `netPortfolioNeed` and the withdrawal rows do not depend on the
openings (§4 row 51), so they need no ledger constant at all. The Roth closes depend on the ledger's cents, and 2029's
per-owner cents depend on Morgan's 2028 close (§4 row 26).

**A8. The brief's expected shape, checked.** "Cash runs out sooner" and "the need-based draws start earlier" do not hold
in calendar terms: both households exhaust cash and take their first need-based IRA draw in 2027. What changes is size:
the 2026 cash draw is 64,658.50 (old 47,817.12), leaving 15,648.33 (old 32,826.54), and the first IRA draw is 72,410.13
(old 23,558.50). The rest holds: the draws sit above the ceiling and are taxed at 24%; the overshoot warning is now true;
the senior deduction phases out (to 332.14 in 2026, 0 after); 2027's MAGI puts 2029 Medicare into **tier 2**, and 2026's
puts 2028 into tier 1.

**B1. Knife-edges.** 2029's landing cents: 0.0000039 of a dollar (grid-decided, not a float question: the landing is an
exact dyadic grid point). Every loop comparison in the three years is at least 0.0016 from a flip (the closest: 2027's
sizing midpoint at −0.0015916, 2027's funding midpoint at +0.0067295 against 0.005); every other cent rounding in
2027–2029 has at least 0.07 of a cent to spare (the smallest: 2028's Riley weight, 277,832.4657367924 → 27,783,246.574
cents, 0.074 from the half cent; no landing enters that balance). In 2026 the landing's A has 0.032 of a cent and
Morgan's weight 0.066 (part III §2, rows 13 and 19). Float noise at these magnitudes is about 1e-11.

**B2. Evaluation counts** (35, 35, 33) are not published without ACA; rows must not assert them.

---

## 7. Is 2029 a good year to show?

**Yes; keep it.** Nothing a row asserts sits on a contract-level knife-edge once the 2028 closes are taken as the ledger
holds them, as part II already does: the IRMAA tier has 30,414.60 and 42,813.96 of margin, Morgan's IRA empties by a
46,001.61 margin, the funding landing is accepted with 0.0027 to spare. The one hair-trigger (the landing's cents, by
3.9 millionths of a dollar) is inside the one-cent band the conversion row carries anyway. And the year teaches more than
2029 did before: IRMAA tier 2 from the 2027 fill plus its draw, the senior deduction gone, a need taxed in the 24%
bracket above the filled 22%, the true overshoot warning, and one spouse's IRA running dry so the other's takes the rest.

**2028 is the fallback** if the rows author prefers fewer moving parts: one bridge, IRMAA tier 1 from the 2026 fill, a
single IRA funding the need, no emptied account. **No later year is better:** Riley's IRA closes 2029 at 40,428.29 and
Morgan's at 0, so 2030 sizes 220,245.11 against less than 39,000 of convertible balance (a single owner, so no cents),
converts what is left after her RMD and QCD, and raises "A requested Roth conversion exceeded the available traditional
balance and was reduced."; from 2031 there is nothing to convert although the window runs to 2034, and the need is drawn
from the Roth IRAs, whose character (Riley's five-year clock from 2026) would need a derivation of its own. 2029's MAGI
(384,777.75) also sits only 2,163.86 under 2031's tier-3 floor (386,941.61), a near miss a 2031 walkthrough would have to
handle.

---

## 8. Notes for the rows author (2029)

- **Ledger constants (the only ones):** `IRA_MORGAN_OPEN_2029 = 177_684.6033513623` (the 2028 close; chain closed form
  177,684.6064271660) and the executed cents `CONVERSION_2027 = 191_772.98` (Morgan 118,519.16, Riley 73,253.82),
  `CONVERSION_2028 = 193_344.57` (Morgan 111,087.50, Riley 82,257.07), and 2029's `HOUSEHOLD_LANDING_2029 =
  210_091.83500391064` → cents 21,009,184 → Morgan 9,729,552, Riley 11,279,632 (write the split as the 2026 one:
  `Math.round(A * wM / (wM + wR))` with wM = 17,018,736 and wR = 19,730,106 from the openings less the RMDs; Riley = A −
  Morgan). For reference, the traced landings: `NEED_2027 = 88_058.46103358301`, `NEED_2028 = 94_899.54060937134`,
  `NEED_2029 = 118_893.45441732189`; sizing `191_772.97770470378`, `193_344.57256817442`, `210_091.83500391064`.
- **Openings as expressions:** Riley's 2028 close `((400_000 − 68_349.78) * 1.05 − 73_253.82) * 1.05` then
  `(x − x / 26.5 − 82_257.07) * 1.05` (205,354.1655236321; no landing in it); Morgan's Roth
  `((173_353.383 + 118_519.16) * 1.05 + 111_087.50) * 1.05`; Riley's Roth `((68_349.78 * 1.05 + 73_253.82) * 1.05 +
  82_257.07) * 1.05`.
- **Closed forms:** `S29 = 227_654.678125 + 38_229.6171875 − 0.85 * SS29 − (RMD29 − QCD29)` in the module's float
  spellings; `TAX_AT_CEILING_2029 = 2_670.68875 + 9_821.2425 + 26_202.9026875`; `MAGI_2029 = (CONVERSION_2029 +
  TOTAL_SPENDING_2029 − SS29 + CAP29 + TAX_AT_CEILING_2029 − 0.24 * (STANDARD_DEDUCTION_2029 + BRACKET_TOP_22_2029)) /
  0.76`; `TAX_2029 = TAX_AT_CEILING_2029 + 0.24 * (MAGI_2029 − STANDARD_DEDUCTION_2029 − BRACKET_TOP_22_2029)`;
  `NET_PORTFOLIO_NEED_2029 = TOTAL_SPENDING_2029 + TAX_2029 − SS29`; `WITHDRAWALS_TRADITIONAL_2029 = MAGI_2029 −
  CONVERSION_2029 − CAP29 + QCD29`; `IRA_RILEY_END_2029 = (IRA_MORGAN_OPEN_2029 + IRA_RILEY_OPEN_2029 − CONVERSION_2029 −
  WITHDRAWALS_TRADITIONAL_2029) * 1.05`; `IRA_MORGAN_END_2029 = 0`. The module's `ordinaryTax2029` helper stops at 22%;
  it needs the 24% layer. The 2027 lookback: `MAGI_2027 = (191_772.98 + 103_717.428 − 57_121.2 − CASH_END + 48_553.02 +
  36_830.3 − 0.24 * (36_387.5 + 216_685)) / 0.76` = 325,482.6337274916, with `CASH_END` the 2026 cash close.
- **Tolerances:** 0.0066 on `magi`, `withdrawal-traditional`, `withdrawal-total` and `irmaa-lookback-magi` (1/152 =
  0.0065789); 0.007 on `balance-ira-riley`, `investable` and `net-worth` (1.05/152 = 0.0069079, the 2028 closes as the
  ledger holds them); `conversion-sized` hand S\*, 0.01 `below`; `roth-conversion` hand S\* − 0.005, 0.01; 0.005 elsewhere
  (`tax` and `portfolio-need` have a band of 0.0016). Every one is the contract bound rounded up, and the traced
  landings pass each. The tightest, as a share of the band: `roth-conversion` +0.0052531 (53%), `conversion-sized`
  −0.0047430 (47%), `magi` and the two withdrawal rows −0.0030262 (46%), Riley's IRA, `investable` and `net-worth`
  +0.0031775 (45%), `irmaa-lookback-magi` +0.0016426 (25%).
- **Changed rows:** `rmd`, `conversion-sized`, `roth-conversion`, `magi`, `tax`, `irmaa-lookback-magi`, `irmaa-tier`,
  `irmaa-next-threshold`, `medicare-premiums`, `irmaa-surcharge`, `healthcare`, `spending-total`, `portfolio-need`,
  `withdrawal-traditional`, `withdrawal-total`, `balance-ira-morgan`, `balance-ira-riley`, `balance-roth`, `investable`,
  `net-worth`. **Unchanged:** the ages, filing status, the three Social Security rows, `income-total`, `qcd`, `amt`,
  `penalties`, `realized-gains`, `ltcg-zero-headroom`, `irmaa-lookback-year`, `irmaa-lookback-source`, `base-spending`,
  `withdrawal-cash`, `withdrawal-roth`, `surplus`, `shortfall`, `balance-cash`. **New:** `balance-roth-riley`.
- **The `why` for 2029** must be rewritten: both spouses convert and the bracket fills; the need, drawn from both IRAs
  after Morgan's empties, is taxed at 24% above the filled bracket and the overshoot warning is true; Medicare is priced
  on 2027's MAGI at tier 2; the senior deduction has ended.
- **Page copy points:** the per-owner split and both shares landing; the cent the landing leaves open; the IRMAA
  consequence two years later (tier 1 in 2028, tier 2 in 2029), which is the cost side of filling the bracket; the need
  taxed at 24%; the traditional money nearly gone by the end of 2029.

## Part V — Published 2027 parameters and independent bridge (2026-12-01)

Source basis: [Rev. Proc. 2026-35 §§3.01, 3.03, 3.11, 3.15](https://www.irs.gov/pub/irs-drop/rp-26-35.pdf)
for tax parameters; [CMS 91 FR 74570](https://www.govinfo.gov/content/pkg/FR-2026-11-19/pdf/2026-23601.pdf)
and [the official 2027 fact sheet](https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles)
for premiums and IRMAA. These amounts apply unscaled in 2027; subsequent
parameter years project from 2027. Plan spending, QCD, COLA assumptions and
user-entered Medicare extras still grow from the 2026 plan start. This historical
fixture's fixed 2.5% COLA does not substitute SSA's announced 3.6%; the current
matchInflation library default does apply it to the step into 2027.

The 2026 closes and cents remain unchanged. Define, for year y >= 2027:
k=1.025^(y−2027), i=1.025^(y−2026), h=1.055^(y−2026). Joint deduction,
including two aged additions, is D=36,600k; the 22% ceiling is C=218,250k;
10%/12% upper bounds are 25,600k and 104,050k. RMDs use each prior close
and that owner's Uniform Lifetime divisor. QCD is 10,000i; net RMD is RMD−QCD;
SS=55,728i. At the conversion root, taxable SS is .85SS and the senior
deduction has fully phased out (AGI>250,000). Thus conversion root = C+D−.85SS−netRMD.

For the independent cent trace, evaluate the full section 86 joint taxable-SS
formula even below the root: zero through provisional income 32,000;
50% of the excess through 44,000; then 85% of the excess above 44,000 plus
min(6,000, .5SS), capped at .85SS. Apply two senior deductions of
max(0,6,000−.06max(0,AGI−150,000)) through 2028. Bracket-fill taxable income
is AGI−D−senior. Starting [0,max(C−metric(0),1000)], double the upper
endpoint until it exceeds C; bisect until width <= .01, taking the lower
endpoint, then round half up to cents. The two-owner largest-remainder
weights are post-RMD IRA balances rounded to cents. This trace is a separate
worksheet over the statutory formulas; it does not call the engine.

| Year | Closed conversion root | Traced lower endpoint | Executed total | Morgan slice | Riley slice |
|---|---:|---:|---:|---:|---:|
|2027|193,550.4792963374|193,550.47883838415|193,550.48|119,617.68|73,932.80|
|2028|195,249.0598415855|195,249.0532569587|195,249.05|112,132.40|83,116.65|
|2029|212,138.68050909232|212,138.6796831898|212,138.68|97,841.62|114,297.06|

The funding trace is independently evaluated from the marginal tax worksheet.
Let n be need after SS and net RMD cash; extra IRA draw=max(0,n−openingCash),
AGI=netRMD+conversion+.85SS+extraDraw, and requirement(n)=spending+tax(AGI)−SS−netRMD.
Start n=spending−SS−netRMD; evaluate up to eight direct iterations, then bracket
from zero to max(1,last n,last requirement), doubling the upper bound if
necessary, and bisect until abs(requirement(n)−n)<=.005. This is the existing
explicit half-cent acceptance convention, not a new law or a relaxed assertion.
Tax uses the seven published 2027 brackets multiplied by k.

Medicare: 2027 standard premiums 2×209.4×12=5,025.6. In 2028, 2026 MAGI
puts both people in tier 1: 2×(293.1+15.4)×12×1.055=7,811.22. In 2029,
2027 MAGI puts them in tier 2: 2×(418.8+39.7)×12×1.055²=12,247.7271.
Extras remain 6,000h. Spending is 90,000i plus premiums plus extras.

|Year|Spending|Accepted need n|Morgan IRA close|Riley IRA close|Morgan Roth close|Riley Roth close|
|---|---:|---:|---:|---:|---:|---:|
|2027|103,605.6|88,263.55367546869|389,740.4279279399|288,014.92755|307,619.61615|152,985.07245|
|2028|109,045.62|95,153.27953478883|174,942.22364515267|203,731.27920382083|440,739.6169575|247,906.8085725|

These traces pin the same numerical-convention inputs that the earlier worksheet
pinned; the asserted 2029 MAGI and draw remain closed-form answers with the
original .005/.76 tolerance. In 2029, RMD is 15,370.990353407706; net RMD
4,602.084103407709; SS 60,012.96075; deduction 38,452.875; ceiling 229,298.90625;
tax at the ceiling 38,976.08625. Healthcare is 19,293.17535 and spending 116,213.3316.

Let X be executed conversion. Exact fixed-point MAGI is
(X+spending−SS+.85SS+taxAtCeiling−.24(D+C))/.76 = 386,928.5871546052.
Tax=taxAtCeiling+.24(MAGI−D−C)=67,578.51966710525. Total traditional withdrawals
are MAGI−X−.85SS+QCD=134,547.7967671052. Morgan's IRA empties; Riley's close
is (both opening IRAs−X−withdrawals)×1.05=33,586.37738596172. The two Roth closes
are 565,510.298805375 and 380,314.062001125; investable 979,410.7381924618.
The existing closed-root and fixed-point tolerances remain unchanged. Tax/SS/CMS
parameter source changes, rather than a characterization regeneration, explain
all later-year differences.

Copy check (2026-12-01 correction): the taxable-income excess over the
22% ceiling is the accepted extra draw, with the conversion cent residual.
In 2027, 88,263.55367546869 need less 15,648.3263671064 opening cash
is about 72,615.23; in 2028 it is about 95,153.27. In 2029,
386,928.5871546052 − 38,452.875 − 229,298.90625 = 119,176.8059046052.
The historical fixed-rate worksheet rounds to $72,615, $95,153 and $119,177.
Current default example copy is held separately to the announced-COLA projection.
The income-tax scale is k above, not cumulative inflation i from 2026.
