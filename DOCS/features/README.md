# Feature catalog

What RetireGolden does today, by module — the index to the planner's capabilities. Each module notes
where it lives in code; deeper "how it works and why" docs sit alongside this file in `features/`.
Financial rules and current-year numbers are in
[domain-rules-reference.md](../domain/domain-rules-reference.md).

**Deep dives:** [social-security.md](social-security.md) · [taxes.md](taxes.md) ·
[roth-and-withdrawals.md](roth-and-withdrawals.md) ·
[monte-carlo-and-scenarios.md](monte-carlo-and-scenarios.md) · [insurance.md](insurance.md) ·
[optimizer.md](optimizer.md) · [learning-center.md](learning-center.md) · [longevity.md](longevity.md) ·
[plan-file-format.md](plan-file-format.md) · [planning-record.md](planning-record.md) ·
[imports-and-migration.md](imports-and-migration.md) ·
[household-map.md](household-map.md) · [year-cash-flow.md](year-cash-flow.md) ·
[document-text-extraction.md](document-text-extraction.md) ·
[document-parsing-spike.md](document-parsing-spike.md) ·
[published-only-modules.md](published-only-modules.md)

**Code:** pure engine in `packages/engine/src/` (model/params/tax/rmd/strategies/projection/montecarlo/
scenarios/decisions/spending/ladder/insights); Social Security math in `packages/planner-ui/src/socialSecurity/`; planner UI
in `packages/planner-ui/src/planner/`; see [code-map.md](../code-map.md).

---

## 1. Household and profiles

1–2 adults; DOB, sex (longevity baseline), planned retirement date/age per person. Filing status
single or married-filing-jointly (MFS/HoH out of scope). State of residence drives state tax and can
change at a future year (mid-plan moves). Longevity per person produces a planning age (overridable);
the plan horizon runs to the later death age, with survivor years modeled after the first death
(filing status flips to single, survivor SS benefit, RMD changes). The planning age can also be set from
a **survival percentile** — "the age I/we have a 25% (or 10%) chance of reaching", single or joint
("either of us" for couples), from SSA's period life table (the 2023 table of the 2026 Trustees Report)
([engine/montecarlo/survival.ts](../../packages/engine/src/montecarlo/survival.ts)) with an optional
proportional-hazards adjustment derived from the saved longevity questionnaire. The picked age is written
once with provenance (`longevity.source = 'percentile'`) and never silently recomputed; typing a number
still overrides. Children/dependents appear only as expense line items.

## 2. Accounts

Each account has an owner (a person; 401(k)/IRA/HSA are individual-only), balance, allocation or
expected return, and contribution/withdrawal rules.

Investable accounts (taxable/traditional/Roth/HSA) can opt into a **four-class asset allocation**
(US stocks / international stocks / bonds / cash) instead of a single expected return: growth becomes the
class-blended return, glidepaths (static / linear / staged / custom year targets) compile to per-year
targets, annual rebalancing trades back to target (realizing taxable gains through the basis machinery;
opt-out honored), a brokerage account's taxable yield follows the mix, and Monte Carlo shocks each class
with documented correlations. Class assumptions are an editable Assumptions-level table with sourced
defaults; accounts without an allocation are unchanged. Rules + sources:
[domain-rules-reference.md §15](../domain/domain-rules-reference/15-asset-classes-allocation-and-rebalancing-opt-in.md). The decision engine's
`assetLocationGenerator` proposes bounded asset-location swaps (bonds → traditional, stocks →
taxable/Roth) as plan patches priced on the exact ledger. When multiple accounts opt into static allocation,
the Insights `asset-location` card previews the exact-ledger winner.

An account can also carry an optional **estate beneficiary destination** (spouse rollover / non-spouse heir /
charity %) that replaces the flat heir-tax haircut in the after-tax estate metric, and an annuity account can
carry an optional **purchase event** — trading liquid assets for guaranteed income mid-plan (SPIA or a
deferred **QLAC**), with exclusion-ratio taxation and, for a QLAC, its premium excluded from the RMD base.
The decision engine's `annuityPurchaseGenerator` proposes bounded purchase candidates (cover-the-floor SPIA /
QLAC-at-cap / no-purchase) on the same exact ledger. Rules + sources:
[domain-rules-reference.md §17](../domain/domain-rules-reference/17-guaranteed-income-annuity-purchases.md).

**Annuity depth v2 + pension and home-equity decisions** (2026-07-08, all opt-in/no-op-default;
[domain rules §19](../domain/domain-rules-reference/19-annuity-payout-forms-the-annuitization-sweep.md)): annuities carry a **payout form** — life-only
(default), life with an N-year **period certain**, or **joint & survivor** with a chosen continuation share —
with non-qualified exclusion-ratio taxation extended per form
([engine/projection/annuityForms.ts](../../packages/engine/src/projection/annuityForms.ts), planning-grade
Pub 939 approximations); **annuity ladders** (multiple dated purchases) are first-class, and the candidate
generator adds a laddered SPIA option (the SPIA candidates, the sweep and the annuitization insight illustrate on
the older person's life, whoever is listed first, and name them). An **annuitization sweep** ("how much to annuitize?") runs a 0–30%
allocation grid through shared-path Monte Carlo against a sourced SPIA payout-rate table
([engine/decisions/spiaQuotes.ts](../../packages/engine/src/decisions/spiaQuotes.ts); user quotes override) and
reports the success-vs-legacy frontier with allocation-matched glidepath controls (Kitces attribution).
Pensions can record a **lump-sum offer**; under the engine's assumption that the offer is eligible for a
direct rollover, electing commutes the pension into a tax-free rollover in the election year, with a
decision view comparing the annuity's PV at a curve-anchored discount rate plus a discount-rate × longevity sensitivity table
([engine/decisions/pensionElection.ts](../../packages/engine/src/decisions/pensionElection.ts)). A primary
residence can opt into a **HECM line of credit** (buffer asset, Pfau): line sized from a lender quote or the
published HUD PLF pack, line and loan balance compounding, **coordinated** (draw after a down-market year) or
**last-resort** draw policies, non-recourse honored end to end. Insights detectors: `annuitization-headroom`,
`pension-election-pending`, `hecm-buffer-candidate`.

| Type | Key modeling details |
|------|----------------------|
| Taxable brokerage | Cost basis (single aggregate basis ratio, not per-lot); dividends/interest taxed annually (qualified vs ordinary); withdrawals realize gains via basis ratio; step-up at death |
| Traditional IRA / 401(k) / 403(b) | Pre-tax; RMDs per owner age (§7); early-withdrawal penalty pre-59½ (Rule of 55 / 72(t) modeled as SEPP); source of Roth conversions |
| Roth IRA / Roth 401(k) | Tax-free growth; no RMDs (Roth 401(k) RMD-free since 2024); 5-year/ordering rules surfaced as warnings |
| HSA | Pre-65 qualified-expense withdrawals tax-free; post-65 non-medical taxed as ordinary (no penalty). HSA coverage and Medicare Part A entitlement/backdating are not plan inputs, and the §4973 excess-contribution excise is not modeled (domain rules §5). |
| Cash / savings | Interest taxed as ordinary; spending buffer |
| Pension (DB) | The participant (named, never "Joint", since plan schema v7), start age on that person's age, monthly amount, COLA yes/no/fixed %, survivor % to the other household member; optional **lump-sum offer + election** (under the engine's eligible-direct-rollover assumption, commutes to a tax-free traditional rollover — §19) |
| Annuity (SPIA-style) | The annuitant (named since plan schema v7; one bought from an IRA or 401(k) names that account's owner, and the other household member is the second annuitant), payout, start, COLA, taxable %; **payout forms** (life-only / period certain / joint & survivor — §19); optional mid-plan **purchase** (SPIA/QLAC) funded from another account, taxed by exclusion ratio (non-qualified) or fully (qualified) — §17; ladders of dated purchases |
| Home / real estate | Net-worth line; optional planned sale year (§121 exclusion); rental as income stream; optional **HECM line of credit** buffer on a primary residence (§19, non-recourse) |
| Debts / mortgage | Amortizing payment to payoff year; affects expenses, not investable assets |
| Equity comp (RSU/ESPP) | Brokerage-like holding (value + basis) with a vesting/availability date so locked funds aren't counted until vested. Named execution's full-ordinary-income character is a disclosed §83 timing approximation, not grant-tax treatment (see [Roth and withdrawals](roth-and-withdrawals.md#identity-bearing-ordinary-withdrawals)). |

## 3. Income streams

Wages/self-employment until each person's retirement date (drives FICA, contributions). **Social
Security** is the ported, deepened engine — PIA from earnings history (AIME → bend points) or quick PIA
entry, mySSA XML import, monthly claiming, spousal/survivor plus divorced-spousal and survivor records,
earnings test, and an optional trust-fund haircut toggle (~17% from 2034, user-adjustable). WEP/GPO are
**not modeled** — repealed January 2025. Pensions/annuities per §2; rental; one-time events
(inheritance, sale proceeds). Full detail: [social-security.md](social-security.md).

**Survivorship — the household stops being paid at the last death; the portfolio does not stop
settling.** The rule
([domain rules §19](../domain/domain-rules-reference/19-annuity-payout-forms-the-annuitization-sweep.md))
is that there is no post-household cash-flow path, and its scope is flows **to and from the
household**, not every number in the year.

*Gated on survivorship.* Wages stop at their own earner's death. Recurring and one-time income
streams carry no person link ([household-map.md](household-map.md)), so they stop when the
*household* does, not when any one person does. TIPS ladder cash stops and unmatured principal
freezes into the estate. On the spending side, one-time goals are skipped and lifestyle
spending scales to zero. The rule is held even where it costs the plan money: a period-certain
annuity's remaining guaranteed payments, which a real contract would pay a beneficiary or the
estate, are not paid either, and §19 records that understatement rather than excepting it.

*Not gated, and deliberately so.* Assets the estate still holds keep settling to the horizon.
Distributed taxable-account yield still accrues, a planned property sale in a post-death year
still closes, and scheduled debt service still runs. These are movements of a portfolio that
outlives the household, not payments to it, so reading §19 as "no number moves after the last
death" would be wrong. If you are adding a flow, the question the rule asks is whether a living
person is on one end of it.

Post-death years are ordinary rather than exotic: a stochastic-longevity Monte Carlo path can
die decades before the horizon, and an explicit `horizonEndYear` runs past the last planning age
by construction.

**Units — both income kinds carry the same inflation election.** `inflationAdjusted` on a
recurring or one-time stream means the amount is entered in **today's dollars** and grown to
the year it pays; off means it is entered in **that year's dollars** and taken as written. The
amount's own field label says which reading is in force ("Amount (today's $)" against "Amount
(2050 $)") rather than leaving the user to guess.

**Which reading a one-time stream has depends on where the plan came from, and the two differ.**
A stream authored in the editor since plan schema v5 has the election **on**, and only then does
it read the same way as its mirror image on the spending side: `expenses.oneTimeGoals[].amount`
is always today's dollars and is always inflated to the goal year, so an on-election $100k
windfall and a $100k goal in the same future year are the same real amount. A stream in a plan
**migrated from v4 has the election off** and keeps its nominal amount, so the same pairing in a
migrated file is *not* the same real amount until someone turns the election on. Goals never
carried an election either way.

That split is deliberate. Before v5 a one-time amount had no election and was never inflated, so
**the v4 → v5 migration writes `false`**: it is the only value that reprojects an existing file
to the numbers its owner last saw, and writing `true` would silently restate every stored
windfall upward on first load. The editor authors *new* streams **on** because that is what
someone entering a future amount alongside a goal means. The field is required rather than
optional precisely because no single default is right for both cases. See
[plan-file-format.md](plan-file-format.md) for the migration contract.

**TIPS income floor** (`plan.incomeFloor`, `engine/ladder/`, Income floor page): TIPS ladders as plan
artifacts delivering a level real income over a calendar window — an essential-spending floor or a
**Social Security bridge** (the SS Optimizer sizes one from the forgone age-62 benefit × gap years,
adds it in one click, and prices bridge + delayed claim vs claim-at-62 on the same ledger and seeded MC
paths; `bridgeLadderGenerator` proposes it to the decision engine). Rungs are solved back-to-front and
priced on an embedded Treasury real-yield curve (provenance `real-yield-curve`, annual refresh, "curve
as of" shown); purchase funding transfers out of cash/taxable (gains realized pro-rata) and cash flows
run through the ledger with real TIPS taxation — coupons + inflation accretion are federal ordinary
income (NIIT included) but **state-exempt** (`TaxYearInput.usGovernmentInterest`, 31 U.S.C. §3124);
maturing principal is a tax-free return; unmatured face rides in net worth. A **funded-ratio card**
(Results + Income floor) discounts required-floor spending and guaranteed income from the same ledger
years on the TIPS curve, counted from the household's later retirement, whose it is named for a couple — Pfau's pension-accounting lens; `ss-bridge-gap` / `income-floor-funded`
Insights detectors surface the levers. Opt-in FedInvest CUSIP prices (the app's only cross-origin request;
cache-first; zero-network CSV import fallback) sanity-check quotes. Simplifications documented in
`engine/ladder/ladderMath.ts` (annual coupons, synthetic rungs (coupon floor can price above face), planning-grade OID).

## 4. Spending model

Baseline annual spending (today's dollars), inflation-adjusted, with optional go-go / slow-go / no-go
retirement-phase multipliers at user-set ages. **Spending-shape presets** (constant-real / retirement
smile / retirement **smirk** (Blanchett-median −1%/yr real) / front-loaded travel / a custom annual real
delta) compile to ordinary phase rows the user can edit afterwards
([engine/spending/shapePresets.ts](../../packages/engine/src/spending/shapePresets.ts)); the "How much can I
spend?" page can re-solve the plan **per shape** to show the initial-spending uplift each shape supports,
and also prices the published **SWR rules** (Bengen 4.7% / Morningstar 3.9% / ERN CAPE) on the user's own
ledger ([engine/decisions/swrComparator.ts](../../packages/engine/src/decisions/swrComparator.ts)). An
opt-in **amortized spending policy** (`expenses.spendingPolicy.mode = 'abw'`; the ABW/VPW/TPAW family)
replaces the fixed baseline: each year's lifestyle target is the actual start-of-year portfolio amortized
over the remaining horizon (the plan's end, or the age at which at least one member of the household is still alive
with 25 or 10 percent probability, walked on both people's survival curves to the end of the table so a much
younger partner is not cut short and the order of the people does not matter) at an expected real return (fixed / CAPE earnings yield / TIPS real yield) with
an optional spending tilt, funded through the normal tax cascade
([engine/spending/abw.ts](../../packages/engine/src/spending/abw.ts)). **Spending guardrails** ration the
discretionary spending layer year by year — classic **Guyton-Klinger** withdrawal-rate bands, or
**risk-based guardrails** where cuts/raises trigger on real dollar-balance thresholds solved from a target
probability-of-success band on shared Monte Carlo paths
([engine/spending/guardrails.ts](../../packages/engine/src/spending/guardrails.ts),
[engine/montecarlo/riskBasedGuardrails.ts](../../packages/engine/src/montecarlo/riskBasedGuardrails.ts)); the
required floor is never cut, and the Monte Carlo page reports the **adjustment outlook** (P(any cut),
median/p90 deepest cut, cut years, longest spell, P(raise)) for any guardrail plan. An optional **survivor
spending percentage** scales base + phase spending in years when only one member of a couple is alive
(one-time goals and separately-modeled healthcare/debt/property costs are unaffected). An optional
**bequest target** (today's dollars) sets the after-tax-estate floor used by the **"How much can I
spend?"** solver page and the estate-floor optimizer objective — see [optimizer.md](optimizer.md).
Results offers an honest **bucket reporting lens** (the engine's [projection/bucketLens.ts](../../packages/engine/src/projection/bucketLens.ts) allocates it; [planner/bucketLens.ts](../../packages/planner-ui/src/planner/bucketLens.ts) holds only the preset labels):
the projected balances re-read as "next N years of net spending" buckets, reconciling to the ledger totals
every year, with the Estrada/Kitces evidence note — the plan is always simulated total-return.
One-time goals (amount + year). Healthcare:

- **Pre-65:** explicit per-year ACA contracts feed current-year household MAGI, tax-family/dependent facts,
  covered months, enrollment premium, and SLCSP benchmark into the exact tax/withdrawal fixed point. The
  ledger reports gross premium, modeled allowable credit, economic net premium, the restored **400% FPL
  cliff**, and typed readiness. Missing or unsupported facts fund gross premium; this is not APTC cash timing
  or a filing-grade Form 8962 reconciliation.
- **65+:** Medicare Part B/D premiums from parameter tables **plus IRMAA** from MAGI two years prior (§6).
  Opt-in **SSA-44 redetermination** (`expenses.healthcare.ssa44`) models Form SSA-44 relief after a
  qualifying life-changing event (a couple's first death; optionally each retirement year): affected premium
  years use min(lookback, prior-year) MAGI, priced in-solve by the Roth optimizer and never raising a premium
  ([domain rules §7](../domain/domain-rules-reference/07-medicare-and-irmaa-2026.md)).
- Optional long-term-care shock (deterministic episode + Monte-Carlo shock) — see [insurance.md](insurance.md).

## 5. Contributions and accumulation (pre-retirement)

Per-year contributions by account with annual-limit enforcement (401(k), IRA, HSA — data-driven),
age-50 catch-ups, the age 60–63 super catch-up, and the Roth catch-up mandate for prior-year Box 3
FICA wages that **exceed** $150k (2026+; user-entered on the employer account). Employer match (simple % formulas). Contributions support **time-aware phases**
(`contributionPhaseSchema`: per-phase amount with optional `fromAge`/`toAge` window and annual `escalationPct`
for salary-growth ramps), so an early-career accumulator's rising savings are modeled honestly. A phase's ages
are its owner's; a jointly owned cash, taxable or equity-compensation account in a couple names the person whose
age its schedule follows (`contributionScheduleAgeOf`), and it takes contributions while anyone in the household
is alive: its schedule on that person's age, its plain annual amount while the household has wages, whoever is
listed first (decision D-PEOPLE-ORDER).

The annual ceilings are not a plan-document compliance engine: SIMPLE 401(k) status, vesting, the 403(b) 15-year
catch-up, and the 457(b) final-three-year catch-up are absent rather than inferred. Qualified-plan compensation
and catch-up permission are approximated ceilings rather than refusals. A traditional IRA deposit is modeled as
pre-tax even though §219(g)'s workplace-plan deduction phase-out
is not calculated. A Roth IRA contribution is held to the §408A(c)(3) income limit, measured on the prior projected
year's modified AGI (no limit is applied in the first projected year), and a planned amount above it is cut with the
contribution-limit warning (decision D-ROTH-OVER-LIMIT-CUT-DOWN), so on the modified AGI the limit is measured on no
IRA or Roth IRA excess, and no §4973 excise, arises. Where the year's own modified AGI would allow less (or more), a
projection warning names the year; an excess so named is not priced. The HSA excess-contribution excise is not
priced. See domain rules §5 for the registered boundaries and authorities.

For accumulators and the FIRE movement the projection also derives **financial-independence metrics** on the
Results and Report pages (`ProjectionSummary` in
[engine/projection/compare.ts](../../packages/engine/src/projection/compare.ts)): per-year and average
pre-retirement **savings rate**, the **FI number** (the spending of the household's later retirement year, the
year the last person to retire stops working, in today's dollars, ÷ the assumed safe withdrawal rate,
`assumptions.safeWithdrawalRatePct`, default 4%; a Roth conversion's one-off tax in that year is left out, read
from the same year of the plan run without its conversions, and `fiBasis` says which year, whose retirement and
which run were priced), the **FI year/age** the deflated investable balance first crosses it, and the
**Coast-FIRE number** (the FI number discounted by real growth to today over the years to that retirement). Which
person is listed first changes none of them (decision D-PEOPLE-ORDER). See the
`buildCoastFire` / `buildBaristaFire` examples and the FIRE Learning Center category.

## 6. Tax engine (federal + state)

Annual computation inside the projection loop ([tax/federalTax.ts](../../packages/engine/src/tax/federalTax.ts),
[tax/stateTax.ts](../../packages/engine/src/tax/stateTax.ts)); full detail in [taxes.md](taxes.md):

- Ordinary income stack: wages, interest, non-qualified dividends, traditional withdrawals/conversions,
  pension/annuity taxable parts, taxable SS (exact ledger: provisional-income 0/50/85% tiers, unindexed; optimizer proxy `irc-86-a-optimizer-taxable-social-security-linearization` omits statutory benefit caps and freezes near-cap baselines — exact ledger re-prices).
- **LTCG + qualified dividends** stack at 0/15/20% on top of ordinary income; the 0% bracket surfaces a
  gain-harvesting opportunity.
- Deductions: standard + age-65 additions + **$6,000/person senior deduction (2025–2028, MAGI phase-out)**;
  itemized as a simple user total. NIIT 3.8% over $200k/$250k MAGI (unindexed).
- **Capital-loss carryforward**: a starting net loss nets against realized gains, then up to $3,000/yr of
  ordinary income, lowering AGI (and the SS/IRMAA/ACA cascade); shown depleting per year.
- Early-withdrawal penalty (10% pre-59½), with Rule-of-55 / 72(t) SEPP exceptions.
- **IRMAA** from MAGI(year−2) applied to Medicare premiums, with cliff-edge warnings. **ACA PTC** pre-65
  from reconciled current-year ACA household MAGI, explicit tax-family/coverage facts, and the 400% cliff.
- **State income tax**: per-state brackets and retirement-income exclusions for all 50 states + DC, plus
  mid-plan state moves ([domain/state-tax-research/](../domain/state-tax-research/) holds the per-state research).
- Output: full year-by-year tax detail (AGI, MAGI variants, taxable income, marginal + effective rates,
  IRMAA tier) as table + chart.

## 7. RMDs and QCDs

SECURE 2.0 start ages 73 (born 1951–1959) / **75 (born 1960+)**; Uniform Lifetime Table (Joint Life when
a spouse is >10 yrs younger). RMDs forced into the ledger as taxable income whether or not spending needs
them (excess reinvested into taxable). A user-set household QCD amount routes RMD dollars out of income; the
qualified portion of the gift is deemed pre-tax, so it leaves income and returns no basis, while any portion
beyond a donor's aggregate includible amount is not qualified and stays on Form 8606 line 7 (2026 limit $111k,
data-driven, and every eligible donor has their own). It is **not** conditional on an RMD — the pre-RMD window from 70½ is open, and dollars
beyond the owner's RMD are debited straight from donor-owned IRAs. Separately, a named `qcd` retirement
action identifies the donor, the source IRA, and the charity, and the annual ledger commits it per donor
([taxes.md § Named QCD actions](taxes.md#named-qcd-actions)). A **QLAC** annuity purchase (§2,
[domain rules §17](../domain/domain-rules-reference/17-guaranteed-income-annuity-purchases.md)) removes its premium from the RMD base until the
deferred payouts begin. The inherited-account **10-year rule** is modeled (forced
distributions to the post-death deadline — [strategies/inheritedIra.ts](../../packages/engine/src/strategies/inheritedIra.ts)).
Code: [rmd/rmd.ts](../../packages/engine/src/rmd/rmd.ts).

## 8. Roth conversions

A marquee feature — two modes (full detail in [roth-and-withdrawals.md](roth-and-withdrawals.md)):

1. **Manual:** per-year conversion amounts, instantly reflected in tax/IRMAA/ACA outputs.
2. **Strategy ("fill to target"):** convert each year up to a chosen ceiling — top of a tax bracket, an
   IRMAA tier edge, the ACA 400% FPL cliff, or a fixed MAGI ([strategies/](../../packages/engine/src/strategies/)).

Conversions are taxable ordinary income with no early-withdrawal penalty; interactions surfaced
explicitly (SS taxation, IRMAA +2yr, ACA PTC, NIIT, senior-deduction phase-out, widow's penalty, future
RMD reduction). A convert-vs-don't view compares lifetime taxes and ending after-tax wealth. Beyond the
strategies, a true MILP **optimizer** co-optimizes conversions and withdrawals — wrapped in an exact-ledger
convergence loop with in-solve taxable-gain, state-bracket, taxable-SS phase-in (`irc-86-a-optimizer-taxable-social-security-linearization` — omitted caps and near-cap freeze; exact ledger re-prices), and IRMAA-lookback fidelity,
plus an opt-in **co-optimized Social Security claim age**; the strict Owl parity gate (§13) proves the result
meets or beats Owl on every parity fixture — see [optimizer.md](optimizer.md).

Both modes are aggregate: a year and a household amount. A named `rothConversion` retirement action is the
identity-bearing path, naming owner, source accounts, and destination Roth, and the annual ledger commits it —
optionally as an atomic group with the sibling withdrawal that funds its tax. An aggregate optimizer winner is
withheld until the promotion loop can name those identities and its own exact-ledger run earns the
recommendation ([optimizer.md § Promoting an aggregate conversion schedule](optimizer.md#promoting-an-aggregate-conversion-schedule)).

## 9. Withdrawal strategy

When spending exceeds income, the engine drains accounts per strategy: **sequential** (cash → taxable →
traditional → Roth; HSA for medical), **proportional**, or **bracket-targeted** (traditional up to a
bracket ceiling, remainder from taxable/Roth — pairs with conversion strategies). Always overlaid with
RMDs first and pre-59½ penalty avoidance where possible. See [roth-and-withdrawals.md](roth-and-withdrawals.md).

## 10. Projection engine (deterministic)

Annual ledger from the plan's start year to end of plan ([projection/simulate.ts](../../packages/engine/src/projection/simulate.ts)): the clock's year for a user plan, 2026 (`EXAMPLE_FIXED_YEAR`) for a library example (planner-ui `projectionStartYear`).
Each year: income → contributions → spending need → RMDs → withdrawals/conversions → taxes (fixed-point
iteration over the circular tax-on-withdrawal dependency) → growth → end-of-year balances. Computed in
nominal dollars, displayed in today's or nominal dollars (toggle). Survivor transition handles filing
status, SS step-up, pension survivor %, and the expense adjustment. Outputs: net worth by account type,
income vs. spending, tax detail, ending estate (pre/post-tax), and a full per-year drill-down.

## 11. Monte Carlo

The **same** annual engine driven by stochastic returns/inflation in a Web Worker pool
([packages/planner-ui/src/mc/](../../packages/planner-ui/src/mc/), [engine/montecarlo/](../../packages/engine/src/montecarlo/)); seedable RNG
for reproducibility. **15 pluggable return models** behind one `MarketModelConfig` interface — lognormal IID
per asset class with correlation and historical bootstrap (Shiller annual data), plus Student-t,
regime-switching, CAPE-conditioned, stationary/empirical bootstrap, GARCH, inflation-regime,
reversed-history, and user-shock variants — selectable on the Monte Carlo page (default unchanged).
1,000 paths default / 10,000 on demand. Outputs: success probability,
percentile fan chart, after-tax ending-estate distribution, depletion probability by year, expected
shortfall, spending-shortfall metrics, same-path frontiers (including the **annuitization sweep** frontier,
§2), the guardrail **adjustment outlook** (§4), and historical stress windows. Mortality-weighting
via the longevity module feeds the LTC shock. See [monte-carlo-and-scenarios.md](monte-carlo-and-scenarios.md).

## 12. Scenarios and comparison

A plan holds named **scenarios** (base + clones with overrides: retire at 62 vs 65, convert vs not, 17%
SS cut, LTC shock). Side-by-side compare of success %, lifetime taxes, ending estate, key-year table, and
a diff of changed assumptions ([engine/scenarios/](../../packages/engine/src/scenarios/),
[planner/ScenariosPage.tsx](../../packages/planner-ui/src/planner/ScenariosPage.tsx)). Whole separate **plans** can also be
duplicated and compared ([planner/ComparePlansPage.tsx](../../packages/planner-ui/src/planner/ComparePlansPage.tsx)); its depletion-age row gives the
older person's age on each side, named in the row, whoever is listed first.
Alongside the preserved legacy deep-override format, the engine exposes a versioned operation document
with baseline preconditions, stable diffs, conflict detection, atomic apply/revert, composition, and
legacy migration when a base snapshot is available.

Two dedicated what-if views on the Explore rail run the user's **actual plan** through the same exact ledger:

- **Relocation Compare** (`/plan/:id/relocation`, 2026-07-09): "where should I retire?" — up to 5 candidate
  states (optional split-year move, flat local rate, cost-of-living spending delta) each run in a Web Worker
  ([engine/projection/relocation.ts](../../packages/engine/src/projection/relocation.ts),
  [src/relocation/](../../packages/planner-ui/src/relocation/)), ranked by lifetime state+local tax, total taxes & penalties,
  ending after-tax estate, and Monte Carlo success on **shared market paths**. A per-state driver drill-down
  attributes lifetime state tax to SS treatment, retirement-income exclusions, and capital-gain treatment
  through the production calculator. Candidates are ordinary scenario patches (proven byte-identical to
  editing the plan's state) and "Add as scenario" round-trips exactly. Income-tax-only scope is stated
  prominently; no "best state" is recommended. The `state-relocation` detector runs the same sweep over a
  zero-income-tax shortlist.
- **Survivor transition view** (`/plan/:id/survivor`, couples-only, 2026-07-09): sweeps earlier first-death
  timings (ages 70–90, either spouse first) via `deathAgeByPersonId` overrides
  ([projection/survivorTransition.ts](../../packages/engine/src/projection/survivorTransition.ts), in the engine
  since B2-P1 slice 5) — filing-status timeline, survivor SS step, tax on similar MAGI across the transition, the
  Medicare premium difference with and without SSA-44 over the whole projection (its relief years' part named),
  the years with survivor required spending not covered, and the convert-early lever: Roth conversions that fill
  the 12% bracket **added to** the plan's own through the year of the first death (owner decision R16), in dollars
  of the timing's last year. Each row keeps its estate change visible; expandable **Conversion details**
  hold the lifetime tax change, dollar year, per-year explanation, and ledger notes so repeated prose
  does not stretch the table's rows on phones. Disclosure names include the person and timing.
  The full details expand for browser printing and restore their screen state afterwards. Educational framing throughout:
  timings are chosen scenarios, never predictions. The `widows-penalty-roth` detector quantifies the survivor
  bracket jump and points at SSA-44 when relief is unmodeled.

## 13. Reports and export

Print-styled report route (browser print-to-PDF: plan summary, assumptions, charts, year-by-year
appendix) — [planner/ReportPage.tsx](../../packages/planner-ui/src/planner/ReportPage.tsx). Results, Report, and Optimize
can also download a self-contained HTML report generated by
[`report/reportHtml.ts`](../../packages/planner-ui/src/report/reportHtml.ts): assumptions, parameter provenance, warnings,
annual ledger data, and optimizer recommendation evidence when available. Report data is assembled by the
edition-neutral [`report/reportModel.ts`](../../packages/planner-ui/src/report/reportModel.ts) (`buildReportModel` —
stable block ids, deterministic JSON serialization, CSV table export; published as the
`@retiregolden/planner-ui/report-model` subpath), which the HTML builder renders; golden HTML and
report-model fixtures for the reference cases live in
[`report/goldens/`](../../packages/planner-ui/src/report/goldens). Advisor-authored recommendation blocks exist in
the model only as host-supplied content — never auto-populated (see the decision-support boundary posture doc). Plus JSON backup/restore
(versioned envelope) + clear-all-data ([data/v2Backup.ts](../../packages/planner-ui/src/data/v2Backup.ts)) and CSV export
of the annual ledger. Local regression review lives in [`cases/`](../../app/src/cases/): `pnpm cases`
emits stable exact-ledger manifests over the example library or imported plans/scenario sets, and
`pnpm cases:diff` flags unexpected changes; `pnpm owl-parity` re-prices the optimizer against a pinned
[Owl](https://github.com/mdlacasse/Owl) oracle on a shared fixture matrix — the proof run is
`pnpm owl-parity --install-owl --strict-owl`; without a working Owl/Python install the gate reports
**skipped** and exits 0 (see [optimizer.md](optimizer.md)).

**Results per-year cash-flow drill-down:** the Results year table's Flow selector opens the selected year in
cash-flow or transfer Sankey views, keeps the complete accessible detail table, and downloads the selected-year
detail CSV from the captured engine `YearResult.cashFlow` (Sankey views, the complete table, and the detail CSV
apply only to years the engine fully accounts for; a year that cannot shows an explanation instead, and its
download contains only a summary row); it never recomputes money math. The selector and
dialog live in [`ResultsPage.tsx`](../../packages/planner-ui/src/planner/ResultsPage.tsx) and
[`planner/yearCashFlow/`](../../packages/planner-ui/src/planner/yearCashFlow). The contract and UI deep dive is
[`year-cash-flow.md`](year-cash-flow.md).
(The old jsPDF/html2canvas export was removed during the v2 cutover.)

## 14. Data management and trust

IndexedDB persistence, schema-versioned with migrations, autosave
([data/planStore.ts](../../packages/planner-ui/src/data/planStore.ts), [engine/model/](../../packages/engine/src/model/)). Annual
**parameter packs** (tax brackets, limits, SSA tables, Medicare/FPL numbers) are versioned data files with
source URLs — refreshing each fall is a data PR, not a code change
([engine/params/](../../packages/engine/src/params/), [maintenance-schedule.md](../maintenance-schedule.md)).
Assumption provenance shows each default's source and date in the UI
([planner/ProvenancePanel.tsx](../../packages/planner-ui/src/planner/ProvenancePanel.tsx)). Educational tool — not
tax/legal/investment advice; rules change.

The **trust & transparency layer** ("show your work", 2026-07-08) sits on top: a per-plan **assumptions
card** at `/plan/:id/assumptions-card` tags every live assumption user-set / app default / published source
with copy-as-text/JSON exports ([planner/assumptionsExport.ts](../../packages/planner-ui/src/planner/assumptionsExport.ts)).
The card and Disclaimer render source URLs as named links and omit internal audit IDs from the prose;
state details and limitations expand on demand and automatically for browser printing. Tables wrap within their cards at phone widths.
The text/JSON exports retain the complete catalog text and source URLs.
**"Why this number?"** explainer panels unpack the Monte Carlo success % (model/seed/precision,
depletion-year trace, sequence sensitivity), the optimizer recommendation (objective, winner, dollar margins
over every beaten alternative from the exact-ledger tournament), and the spending-solver answer; field ⓘ
bubbles can cite the parameter's provenance entry (IRS/CMS/SSA) directly; and an in-app **"How RetireGolden is
tested"** page at `/how-tested` (linked from Results and the Disclaimer) presents the one-auditable-ledger
story, external-oracle suites with build-time counts, the optimizer parity harness, and the deliberate
simplifications stated as prominently as the strengths.

## 15. Planner home

The planner home at `/` ([`PlanPickerPage.tsx`](../../packages/planner-ui/src/planner/PlanPickerPage.tsx)) is **adaptive**:

- **First-time visitors** (no saved user plans) see a welcome hero with trust cues, four getting-started path
  cards in a 2×2 grid (*Learn the basics* → Learning Center, *Try an example* → `/examples`, *Build your own* →
  new plan, *Import from a file* → `/import`), and a curated **Start here** article list (one link per row).
- **Returning users** (≥1 saved plan) see **Your plans** first with New plan / Compare actions; getting-started
guidance is collapsed behind a slim *New here? Getting started* disclosure (state in
`retiregolden.home.welcomeDismissed`, reset by Clear all data).

Section components live in [`planner/home/`](../../packages/planner-ui/src/planner/home/). Inside a plan,
[`PlanWorkspace.tsx`](../../packages/planner-ui/src/planner/PlanWorkspace.tsx) adds **Your plans / {name}** breadcrumb and a
**← Your plans** rail link back to `/`.

## 16. Example library

The **Example library** lives at `/examples` ([`ExamplesPage.tsx`](../../packages/planner-ui/src/planner/examples/ExamplesPage.tsx))
— **24 curated teaching households** (the original eight, eight early-investing/FIRE accumulators, and eight
July-2026 depth-wave plans — four feature demos each paired with a matched control for side-by-side Compare)
that users can open in the full planner without cluttering **Your plans**. The dedicated route keeps the
planner home focused on the user's own plans as the library grows. Examples are built from the same scenario
shapes as the golden/characterization test fixtures but use realistic inflation and returns; each has a
golden test pinning headline KPIs.

- **Registry:** [planner/examples/](../../packages/planner-ui/src/planner/examples/) (`registry.ts`, per-example `build*`
  factories). The legacy `createSamplePlan()` entry point now delegates to the **Example couple** registry
  builder.
- **Demo storage:** lazy — nothing is written until first **Open**. Each example uses a reserved id
  `example:<id>` with `origin: 'example'`. Edits autosave to that demo record but demos are filtered out of
  **Your plans** and backup export (`listUserPlanSummaries()`). Compare Plans lists the examples opened on
  this device beside the user's plans.
- **A fixed year (decision D-2027-ROLLOVER):** every example is a 2026 snapshot and runs from
  `EXAMPLE_FIXED_YEAR` (2026) on every page whatever the clock says (`projectionStartYear` in
  `packages/planner-ui/src/startYear.ts`), so its figures, warnings, Insights and Market success are the same
  on 1 January 2027 as today (`examples.nextYearClock.test.ts` holds all 29 byte-identical). The banner says
  the example is set in 2026, its money labels read "2026 dollars", and from 2027 it says what Save to my
  plans changes: the copy is the household's own plan and runs from the clock's year. Two examples compared
  run from 2026; an example beside a user plan runs from the clock's year, and Compare says so. Re-dating the
  library to a later year is a scheduled editorial job after that year's figures are loaded: every builder
  writes its calendar years relative to `EXAMPLE_FIXED_YEAR`.
- **Save to My Plans:** atomic convert — delete the demo record and put a fresh-id user plan in one
  transaction; `PlanContext.discardPendingSave()` prevents the unmount flush from resurrecting the demo.
  **Duplicate** on a demo also yields a user plan (`origin: 'user'`).
- **Learning Center:** new **Example Plans** category — one `ready` article per example, bidirectionally
  linked (library card / preview banner → article; article → **Open this example in the planner**). See
  [learning-center.md](learning-center.md).

## 17. Household map

A one-page topology view at `/plan/:id/household-map` (Explore rail): people, income sources,
accounts, property, debts, insurance, TIPS ladders, and categorical estate destinations as a
deterministic layered diagram, every box deep-linking to the screen where that item is edited.
Derived by the pure `buildHouseholdGraph` selector
([householdMap/householdGraph.ts](../../packages/planner-ui/src/householdMap/householdGraph.ts) —
engine types only, no ledger math) with
per-node completeness flags (missing estate destinations, absent Social Security records, planned
sales without basis, 0%-survivor pensions), entered-value totals reconciled against the report
model, an amounts-hiding privacy toggle whose view model carries no dollar strings, Letter-landscape
print styles, and an explicit "Not in the model" panel for relationships the schema cannot express
(dependents, trusts, named beneficiaries, debt collateral). Full detail:
[household-map.md](household-map.md).
