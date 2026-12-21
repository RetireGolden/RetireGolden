# Taxes (federal + state)

The tax engine is what separates RetireGolden from most free planners: it models the interacting cascade —
Social-Security taxation → IRMAA → ACA cliff → NIIT → senior-deduction phase-out — that is the whole point
of Roth-conversion and withdrawal planning. It targets **planning-grade**, not filing-grade, accuracy.
Current-year figures and citations live in [domain-rules-reference.md](../domain/domain-rules-reference.md);
all dollar values come from versioned parameter packs, never hardcoded.
The source-verified [tax-strategy coverage and claim-control inventory](../domain/tax-strategy-coverage-inventory.md)
states which modeled results can support cockpit-v1 comparisons or actions and which require narrower wording
or prerequisite engine work.
Statutory authority is not restated in these pages. It lives in the typed, frozen rule registry — the per-domain
record modules in [engine/rules/records/](../../packages/engine/src/rules/records), composed by
[taxRuleRegistry.ts](../../packages/engine/src/rules/taxRuleRegistry.ts) — one record per rule with
the operative language quoted rather than paraphrased, the reading taken, the jurisdiction, the date last verified,
the engine sources implementing it, and a classification: `settled` where the engine returns the authority's
figure, `approximated` where it returns a knowably-wrong one — with a required `errorDirection` saying which way it
errs — `outOfScope` where it refuses to answer, and `unsettled` where it is working without controlling
authority. Cite the record ID; do not paraphrase the statute here.

**Code:** [engine/tax/federalTax.ts](../../packages/engine/src/tax/federalTax.ts),
[engine/tax/stateTax.ts](../../packages/engine/src/tax/stateTax.ts),
[engine/tax/aca.ts](../../packages/engine/src/tax/aca.ts),
[engine/tax/medicare.ts](../../packages/engine/src/tax/medicare.ts); parameter packs in
[engine/params/](../../packages/engine/src/params/) (federal base in `data/year2026.ts`, published 2027 components in `data/year2027.ts`, state in `params/state/`).
The projection runs federal and state as two calculators over one income input
([engine/projection/simulate.ts](../../packages/engine/src/projection/simulate.ts)).

## Federal engine

The Plan accepts optional, year-keyed `annualFederalTaxFacts.foreignIncomeAdjustments`
with separate general-federal and NIIT amounts and explicit source provenance.
Validation and persistence retain known, not-applicable, and unknown facts; omitted
facts default to an empty list. The annual expense pass resolves these facts internally,
but tax pricing and published projection results do not yet consume that resolution.
There is no planner editor for these fields. Supplying them in an imported plan does
not change taxes or establish recommendation support. The direct calculator can accept
separate broad and narrow addbacks when a caller supplies them, but the annual projection
still omits the narrow input and therefore uses the documented broad-value compatibility
fallback.

Computed each year inside the projection loop. The ledger is **nominal**, so for a year with no published
parameter pack the annually-indexed federal figures are carried forward at the plan's inflation rate before
income meets them (`indexFederalTaxPack`): rate-bracket bounds (IRC 1(j)(3)(B)), the standard deduction and
age-65 addition (63(c)(7)(B)(ii), 63(c)(4)), the 15%/20% capital-gain breakpoints (1(j)(5)(C)), the AMT exemption and phase-out threshold (55(d)(4)(A), indexed by 55(d)(4)(B)), and the 26/28-percent AMT breakpoint (55(b)(1)(A), indexed by 55(d)(3)(A) and 55(d)(3)(B)(i)). The statutory rounding
steps and the C-CPI-U basis are not reproduced — the same two approximations `limitScale` makes for the
contribution limits. Figures with **no** indexing provision are deliberately left flat and creep by design:
the §86 provisional-income tiers, the §1411 NIIT thresholds, the §121 exclusion, the §1211(b) $3,000 offset
and the §151(d)(5)(C) senior deduction; the SALT cap follows its own §164(b)(7) schedule, reduced for high MAGI
by the 2025–2029 phasedown, whose 2026 threshold of $505,000 steps at 101% a year (`irc-164-b-7-B-magi-phasedown`). The optimizer LP reads the same projected pack, so it
prices conversions on the thresholds the exact ledger will apply.
State brackets are a separate question and are still held nominal (see `params/state/index.ts`).

- **Ordinary income stack:** wages, interest, non-qualified dividends, traditional withdrawals/conversions,
  pension/annuity taxable parts, and **taxable Social Security** (provisional-income 0/50/85% tiers — the
  thresholds are statutorily unindexed, so more benefit becomes taxable over time; this is modeled, not
  indexed). For contribution years 2026+, a high-earner employer-plan catch-up that meets the
  §414(v)(7)(A) Box 3 wage test is designated Roth (or dropped if the plan has no Roth feature), so it
  does not reduce ordinary income / MAGI the way a pre-tax catch-up would
  (`irc-414-v-7-A-high-earner-roth-catch-up-mandate`).
- **LTCG + qualified dividends** stack at 0/15/20% on top of ordinary income; the 0%-bracket headroom is
  surfaced as a gain-harvesting opportunity.
- **Deductions:** standard deduction + age-65 additions + the **$6,000/person senior deduction
  (2025–2028)** — a major Roth-conversion interaction for 65+ planners; itemized as a
  simple user-entered total (SALT cap, mortgage interest, charitable) where it beats the standard
  deduction plus the §170(p) nonitemizer charitable deduction. From 2026 a household that does not itemize
  still deducts its charitable figure, up to $1,000 ($2,000 joint) and 60% of AGI, with no 0.5% floor
  (`irc-170-p-projection-nonitemizer-deduction-not-allowed`); the figure is read as cash given this year to a
  public charity (`irc-170-p-projection-charitable-figure-character-assumed`, needs-fact), gifts above the cap
  are lost (the cap is not a carryover rule), gifts above the 60% ceiling may still carry over five years
  (unsettled, `irc-170-p-standard-deduction-carryover`), and the projection carries no charitable carryforward
  state at all. `FederalTaxDetail.section170pDeduction` reports the allowance beside `deduction`. The high-MAGI SALT phasedown
  (2025–2029) reduces the SALT cap by 30% of MAGI above $500,000 for 2025 and $505,000 for 2026 (101% a year
  after), not below $10,000
  (`irc-164-b-7-B-magi-phasedown`).
  Qualified mortgage-insurance premiums are omitted from that total even though the statute treats
  them as qualified residence interest (`irc-163-h-3-E-i-pmi-qualified-residence-interest-restart`,
  approximated / `overstatesTax`). Unreimbursed medical expenses are omitted from that total
  (`irc-213-a-medical-expense-deduction`, approximated / `overstatesTax`); the prescribed-drug,
  cosmetic-surgery, and LTC-premium-age-cap limbs share that missing medical input rather than
  distinct tax figures. The section 199A qualified-business-income deduction and the section 162(l)
  self-employed health-insurance deduction are out of scope
  (`irc-199A-a-qualified-business-income-deduction-not-modeled`,
  `irc-162-l-1-self-employed-health-insurance-not-modeled`): the Plan has no pass-through or
  self-employment facts.
  IRC §151(d)(5)(C)(iii)(I) phases out the **per-person** $6,000 at 6% of MAGI over the threshold, so
  each qualifying person's share runs out separately and two people 65+ reach zero at the same MAGI as one.
  Traditional-IRA deposits are currently treated as pre-tax without the §219(g) active-participant deduction
  phase-out; they may therefore understate tax at high income. The SECURE Act age-cap repeal is honored, but
  IRA/Roth excess-contribution excise is not priced (domain rules §5).
- **MAGI:** NIIT (§1411(d)) adds only the net §911(a)(1) foreign earned-income exclusion after the
  §911(d)(6) disallowances; the senior deduction phase-out (§151(d)(5)(C)(iii)(II)) and the
  high-MAGI SALT phasedown (IRC §164(b)(7)(B)(iv), `irc-164-b-7-B-magi-phasedown`) use the broader
  amounts excluded under §§911, 931, or 933. The direct federal calculator accepts those as separate
  inputs: `foreignExclusionAddback` remains the broad §86/senior-MAGI carrier, while optional
  `niitSection911A1NetAddback` feeds only the NIIT threshold leg and the result exposes `niitMagi`.
  If the narrow input is omitted, the calculator reuses the broad value as the documented compatibility
  approximation; explicit zero does not fall back. Direct Roth-conversion sizing carries
  `foreignExclusionAddback` and `niitSection911A1NetAddback` into each `computeFederalTax` call it uses
  to price a candidate amount, but its sizing metrics read only taxable income, ACA MAGI components, or
  signed pre-floor AGI plus characterized tax-exempt interest — none of them reads `niit` or `niitMagi`,
  and no NIIT-aware sizing amount correction is claimed. The annual projection does not yet pass the
  internally resolved narrow value to tax pricing, so annual planner results continue to use the
  compatibility path and are not recommendation-ready on this basis
  (`irc-1411-d-modified-agi-foreign-exclusion-addback`). The SALT phasedown reads the broad MAGI.
- **NIIT** 3.8% of the lesser of net investment income or the nonnegative MAGI excess over $200k single / $250k MFJ (unindexed). **Early-withdrawal penalty** 10% pre-59½, with the
  Rule-of-55 / 72(t) **SEPP** exceptions ([strategies/sepp.ts](../../packages/engine/src/strategies/sepp.ts)).
  Both SEPP methods consume the IRS **Single Life Table** from the parameter pack as an engine convention among
  the tables Notice 2022-6 permits: the required-minimum-distribution method divides balance by that expectancy,
  and fixed amortization uses the same expectancy as the term in its interest-bearing annuity formula. The table
  is unisex and fixed by regulation, so nothing in the SEPP path takes a sex; a
  SEPP on an employer plan additionally requires separation from service, proved in the annual ledger from the
  owner's plan retirement age (domain rules §11).
- **RMD-shortfall excise:** the annual ledger prices IRC §4974 at 25% of each applicable plan's computed
  `required − distributed-by-deadline` shortfall and includes it in `YearResult.penalties`, never `tax` or MAGI.
  Partial payment reduces the base dollar for dollar. Explicit correction evidence earns 10% only when the whole
  miss comes from the same plan/aggregable IRA or 403(b) group and both the corrective distribution and Form 5329
  filing fall before the earliest statutory window endpoint. Requested or denied reasonable-error waivers stay at
  the otherwise-applicable rate; only a modeled grant or, for 2025-and-later tax years, one of the final
  regulation's two automatic-waiver fact patterns reaches zero
  (`treas-reg-54-4974-1-g-2-edb-ten-year-election-automatic-waiver`,
  `treas-reg-54-4974-1-g-3-year-of-death-automatic-waiver`). The default first distribution calendar year
  attempts payment in the attainment year; any unpaid remainder has no §4974 tax there and is taxed in the
  calendar year containing its April 1 deadline beside that year's separate current-year miss. An opt-in
  first-year deferral instead holds the whole amount until April 1 with zero attainment-year credit
  (`treas-reg-54-4974-1-f-first-year-rbd-excise-tax`). When the default path fully funds the first-year
  requirement, money outputs are unchanged but the public excise-detail row that previously carried
  `reason: 'noShortfall'` with `taxYear: 2026` no longer appears — no first-year residual survives. The
  deadline-year excise is exposed only when that calendar year is inside the simulation horizon; a projection
  ending in the first distribution calendar year does not publish the carried remainder or a later excise row, and
  no public pending-obligation field was added. For a default first-year miss, `rmdShortfallReliefElections`
  must key the published obligation id with the April-deadline tax year — e.g.
  `rmdShortfallObligationId(ownedIras, 2026, 2027)` — not the two-argument `…(ownedIras, 2026)` form that
  resolves to `:tax-2026`. Correction evidence prices the excise only; the corrective account
  movement and its income character remain separate ledger inputs. See [domain rules §6](../domain/domain-rules-reference/06-rmds-secure-20.md).
- **QCD:** a modeled household QCD's qualified portion is excluded from ordinary income, and the gift counts toward an RMD when one is due. It
  is **not** conditional on an RMD: the pre-RMD window from 70½ (resolved from the birth month at annual
  granularity — attained 71, or attained 70 with a January–June birth month) to the applicable RMD age is open,
  and dollars requested beyond the owner's IRA RMD are debited straight from donor-owned aggregated IRAs, shrinking
  every later RMD base. The qualified portion of the gift is deemed pre-tax under 408(d)(8)(D), so it returns no
  basis and leaves both the line-7 numerator and the line-9 denominator of the Form 8606 computation; the excess
  past the donor's aggregate includible amount is not qualified and stays on line 7 with its gross in the
  denominator, rather than becoming a line-8 conversion. The household number is charged to the donors whose IRAs fund it
  before it is measured, each donor is then held to their own annual limit, and a couple with two eligible donors
  may exclude up to two of them. The post-70½ deductible-contribution offset in the second sentence of
  408(d)(8)(A) is applied on this arm as a lifetime running total (domain rules §6): only §219 for years
  ending on or after 70½ counts, a pre-start named QCD that makes already-taken reductions unprovable
  fails the exclusion closed, and the published `qcd` total stays the gross gift. A named `qcd`
  action is the separate, per-donor arm, with its own eligibility, limit, and offset treatment
  ([Named QCD actions](#named-qcd-actions)); a named request stands the aggregate arm down for its year.
- **Planning-grade AMT screen:** AMTI starts from taxable income before its zero floor (AGI minus the
  deductions, kept negative when the deductions exceed AGI, as Form 6251 line 1b reads) plus modeled AMT add-backs (the §63(c)
  standard deduction for non-itemizers, itemized SALT (after the high-MAGI phasedown) when itemizing, the §151
  senior deduction on either branch per §56(b)(1)(D); the §170(p) nonitemizer charitable deduction is not added
  back, and any advanced calculator-only
  preference items supplied by tests or future integrations). The engine applies the year’s published or projected AMT exemption,
  exemption phase-out, and tentative minimum tax, preserving LTCG/qualified-dividend preferential rates, then
  adds the excess over regular tax when AMT binds. This is a conversion-risk screen, not a Form 6251
  substitute.
- **IRMAA:** Medicare Part B/D surcharges from **MAGI two years prior** by default (a conversion at 63+ hits
  Medicare pricing), subject to the statute’s 42 U.S.C. 1395r(i)(4)(B)(ii) and (4)(C) exceptions; the brackets are
  cliffs, so bracket-edge warnings show "$1 over costs $X/yr"
  ([medicare.ts](../../packages/engine/src/tax/medicare.ts)). The **top** tier ($500k/$750k) is frozen through
  premium year 2027 and then resumes indexing off an August 2026 base; the four tiers beneath it index without
  interruption (domain rules §7). Realized IRMAA MAGI history adds tax-exempt interest to AGI; the (A)(i)
  foreign-exclusion addback that already raises ACA MAGI is not yet written into that lookback feed
  (`usc-42-1395r-i-4-a-i-irmaa-magi-foreign-exclusion-addback`).
- **SSA-44 redetermination (opt-in, `expenses.healthcare.ssa44`):** after a qualifying life-changing event —
  a couple's first death, and optionally each person's retirement year — the two following premium years
  price IRMAA on **min(lookback MAGI, prior-year MAGI)**, the planning-grade stand-in for the current-year
  estimate Form SSA-44 lets a beneficiary submit (domain rules §7). The optimizer shifts those years'
  IRMAA-binary source to (t−1) in-solve. Off/absent = the plain lookback; the couples' **Survivor
  transition** view shows the with/without delta per death timing.
- **ACA planning-year premium tax credit** (pre-65): the exact ledger reconciles current-year healthcare
  cash need, withdrawals, tax, and ACA household MAGI before reporting a result
  ([aca.ts](../../packages/engine/src/tax/aca.ts)). ACA MAGI is final federal AGI plus nontaxable Social
  Security, characterized tax-exempt interest (which can now be account-generated, with an attested ACA
  contract amount governing its year via max(attested, generated), and the plan-derived/contradicted
  support codes marking provenance), explicit foreign-exclusion addbacks, and required-filer
  dependent MAGI. An unknown contract amount is satisfied by plan-generated interest only when that year's
  generation is positive, marked `tax-exempt-interest-plan-derived`. Addbacks affect ACA MAGI without
  becoming ordinary taxable income; the foreign-exclusion amount also participates in Social Security
  provisional income under §86. Signed federal AGI is preserved through ACA component assembly and only
  the final household total is floored at zero.
- An explicit per-year contract separates the tax family and required-filer dependents from covered members
  and months, carries the 48/DC versus Alaska/Hawaii poverty table, and supplies separate enrollment and
  SLCSP benchmark premiums. The result labels gross enrollment premium, applicable SLCSP, modeled allowable
  PTC, and economic net premium.
- The modeled 2026 schedule has the exact 133% step and treats exactly 400% FPL as eligible and above 400%
  as the cliff. Below 100%, missing/unknown material facts, unsupported filing/eligibility mechanics, and
  non-convergence fund gross premium with typed non-actionable evidence.
- **Age-65 transition:** Medicare eligibility starts in the birth month of the year a member turns 65, so
  that year is prorated — `birthMonth − 1` marketplace months feed the household ACA pool and the remaining
  months carry Part B/D (and Medicare extras). The credit itself is computed **monthly**
  (`acaEconomicPremiumByMonth`): each covered month compares its SLCSP with
  `expectedContribution/12`, capped by enrollment premium, so a
  five-month transition owes five-twelfths of the expected contribution, not a full year of it.
  Planning-grade: the born-on-the-1st prior-month rule is not modeled.
- This is not APTC cash timing and does not calculate a Form 8962 refund, repayment, or balance due. APTC
  transaction detail, Form 8814, special allocation/MFS exceptions, and self-employed deduction interactions
  remain outside the model and must be asserted not applicable or the result is non-actionable.
- The standard planner UI does not yet author the additive `expenses.healthcare.acaYears` contract; it can
  only set the legacy monthly-premium and credit toggle. Plans created or saved through that UI with the
  toggle enabled therefore intentionally fail closed to gross premium and `missing-year-contract` evidence.
  Actionable current-year ACA pricing currently requires a schema/API/import-authored contract.
- **Survivor filing status:** married-couple projections retain MFJ treatment in the year one spouse dies.
  After that, survivor years file single unless `household.hasQualifyingDependent` is enabled, in which case
  the next two years use qualifying-surviving-spouse treatment (MFJ brackets/deduction for tax parameters).
  IRMAA is the exception: SSA's threshold tables group QSS with single/HOH filers (POMS HI 01101.020), so
  QSS years price Medicare premiums at the single thresholds.

The engine emits full per-year tax detail (AGI, MAGI variants, taxable income, marginal + effective rates,
IRMAA tier) for the results table, charts, and CSV.

## Capital-loss carryforward

A starting net capital loss (e.g. an ESPP sold at a loss) is a common attribute a near-retiree brings to
the plan, and current-year aggregate-basis sales can add a new signed loss to the same pool. The rule
([`applyCapitalLossCarryforward`](../../packages/engine/src/tax/federalTax.ts)):

1. Net the opening carryforward against this year's realized gains, then add any current-year signed loss;
2. then up to **$3,000/yr** against ordinary income (a fixed, never-indexed pack constant,
   `capitalLossOrdinaryOffsetLimit`);
3. remainder carries forward indefinitely.

Crucially it applies **before AGI**, so the offset cascades: lower AGI → lower provisional income (less
taxable SS) → lower MAGI (IRMAA/ACA). The netting is a pure boundary helper applied to *both* the federal
and state calculators, and the depleting pool threads year-to-year through `simulate.ts` like the Roth
basis pools — so every withdrawal/conversion probe inherits the benefit. The results page shows it
deplete, with a first-year callout and a combined "you can realize ~$X in gains tax-free this year" figure
(remaining pool + 0%-bracket headroom). It is a **single pool** (no short/long-term split). Legacy taxable
withdrawals, individually owned taxable ordinary-withdrawal actions, annual rebalances, and taxable funding
of annuity or TIPS purchases use the same aggregate-basis economics. Action execution performs that
calculation in exact integer cents; the legacy paths use the shared planning-dollar helper. Basis above fair
market value is preserved rather than capped, so those paths can emit a negative signed result; a full sale
recovers all remaining aggregate basis.
This remains a planning aggregate, not tax-lot or wash-sale accounting. The optimizer conservatively floors
its MILP capital-gain base at zero; fixed action character is included in that conservative base, and every
candidate is repriced by the authoritative exact-ledger re-run.

## Taxable ordinary-withdrawal actions

The annual projection executes a named taxable brokerage source only when it can construct immutable,
exact-cent evidence for an individually owned account and one unambiguous projected annual tax unit. Supported
units are a single living member filing single or qualifying surviving spouse, or exactly two living members
filing jointly. The owner must belong to that unit and has an exact 1/1 beneficial share. Joint brokerage
ownership, married-filing-separately and other multiple-tax-unit attribution remain unsupported and fail
closed without moving the account.

Opening fair market value and aggregate basis cross into the action ledger independently. An invalid basis
therefore produces `withdrawal-taxable-basis-unsupported` without concealing a valid balance. Each sale
atomically commits its exact closing balance and closing basis; sequential actions use the prior action's
closing values, and a same-year residual legacy sale uses the action-adjusted balance and basis. Capital-gain
and capital-loss character is summed in integer cents and crosses back into the annual tax model once. The
signed result participates in conversion and bracket sizing, withdrawal tax probes, carryforward, federal and
state tax, MAGI/ACA/IRMAA, optimizer inputs, realized-gain results, and taxable-withdrawal reporting. Sale
proceeds enter liquidity once and are not also treated as income or as a second account debit.

This is still annual, planning-grade valuation: the account's current annual state is used for the action even
when the request has a civil execution date. Dated market valuation, tax lots, wash sales, joint attribution,
and filed-return state tax-unit reconstruction are not modeled.

Cash, taxable, and equity-compensation ordinary withdrawals carry typed `notApplicable` /
`nonRetirementSource` penalty coverage rather than a computed section 72(t) amount: that additional tax reaches
an amount received from a qualified retirement plan
([IRC §72(t)(1)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section72&num=0&edition=prelim);
`irc-72-t-1-qualified-retirement-plan-scope`). See also the domain-rules-reference non-retirement penalty scope
bullet listing all three sources.

## Named Roth-conversion actions

A `rothConversion` retirement action names an owner, its source accounts, and a destination Roth, and the annual
projection commits it: sources are debited and the Roth credited inside the year's ledger, outside the legacy
withdrawal map so no account is debited twice, with a conversion basis layer opened for the 5-year clock. Zero- and
nonzero-basis owners move identical dollars
([actions/rothConversionExecution.ts](../../packages/engine/src/actions/rothConversionExecution.ts)).

Admission turns on the Form 8606 basis **numerator being known**, not on its being zero. Reading `zeroBasis` as the
admission predicate would make admission depend on the settlement that admission governs, which is circular. At a
proven-zero numerator the executor states the whole gross as taxable
(`irc-408A-d-3-A-i-zero-basis-conversion-includible`). At a positive one it commits the dollars and
states **no** character — the taxable and nontaxable figures go null together, and half-stating the pair is
rejected — and the annual settlement supplies the Form 8606 line-10 ratio back through the assumption vector the
annual pass already iterates, so the year holds one answer to the owner's pro-rata question rather than a second
mid-year one. The conversion layer's recapture amount is then the credited dollars net of that basis return, per
§408A(d)(3)(F)(ii): at a positive numerator the basis rolled into the Roth was never included in income, so it
carries no recapture.

Still refused, with balances unchanged and an exact reason: withholding from conversion principal, and a request
larger than the source. There is no partial-execution arm: a conversion that would be trimmed blocks rather than
converting what fits. An employer plan cannot be a named source or a named destination — the source is refused
`conversion-plan-availability-unknown` because no dated rollover-availability evidence exists for it, and an
employer designated Roth is refused `conversion-employer-destination-unsupported` as a destination. The legacy
aggregate schedules convert an employer balance to a Roth IRA only when a §401(k)(2)(B)(i) event is provable from
Plan facts (attained age 60 or attained age at or past `retirementAge`); otherwise the source is fail-closed
(`irc-401-k-2-B-i-employer-plan-conversion-source-not-gated-by-distributability`). In-plan Roth of otherwise
nondistributable amounts under §402A(c)(4)(E) is a different enacted act and is not modelled.

The named-conversion path does not model employer-plan after-tax allocation across simultaneous rollover
destinations (`irs-notice-2014-54-employer-plan-after-tax-rollover-allocation`).

It also cannot represent an optional in-plan Roth transfer of an otherwise nondistributable amount:
the Plan has no same-plan identity, plan-feature, or carried distribution-restriction facts
(`irc-402A-c-4-E-in-plan-roth-transfer-not-modeled`). Employer-plan employee-contribution/basis and
plan-permission facts for a mega-backdoor Roth path are likewise outside the accepted Plan and action
vocabulary (`irc-401-m-employee-contribution-mega-backdoor-roth-not-modeled`).

## Conversion-linked tax funding

A named conversion may declare `taxFunding: { kind: 'linkedWithdrawal' }` naming a sibling ordinary-withdrawal
action that pays its tax, and the annual projection now moves the pair or neither of them
([actions/conversionLinkedWithdrawalGroup.ts](../../packages/engine/src/actions/conversionLinkedWithdrawalGroup.ts),
[actions/conversionLinkedWithdrawalGroupExecution.ts](../../packages/engine/src/actions/conversionLinkedWithdrawalGroupExecution.ts)).
The group's disposition is a two-arm union: `executedAsAtomicGroup`, or `refusedPendingGroupExecution` carrying the
refusal kind and reason.

Pricing the funding requires three runs of the same annual pass, because the amount of tax a conversion causes is
not knowable from the conversion alone:

1. a **T0 counterfactual** with the group's conversions absent;
2. a **staging probe** of the year with them provisionally staged, run inside a *simulator annual-pass
   transaction* ([projection/annualPassTransaction.ts](../../packages/engine/src/projection/annualPassTransaction.ts))
   whose snapshot is always rolled back, so the probe can be read without ever having happened;
3. the **committed run**, which executes only what the probe authorized.

Each of those three passes mints an `AnnualLiabilityRunBinding`
([actions/annualLiabilityRunIdentity.ts](../../packages/engine/src/actions/annualLiabilityRunIdentity.ts)) whose
`liabilityRunKind` is `committedAnnual`, `baselineT0`, or `candidateT1`; only a candidate run may name a funding
vector, and a baseline slot holding a candidate identity (or two runs colliding on one identity) is a typed
refusal rather than a silent mispricing. The requirement each group must fund is
`annualGroupRequiredFundingAmount` — the exact rational `max(0, T1 − T0)`, quantized once nearest-cent-half-up and
split across the group's conversions by largest remainders. `fundedAmount` is the separate observation of what the
dedicated withdrawal actually executed, and the two are reconciled rather than assumed equal.

Authorization is per pair, keyed on the conversion action ID and the withdrawal action ID together, and is read
off the discarded probe's own facts rather than its summary status: both legs whole, movement coherent, ordering
complete, the annual funding evaluated, and every member satisfied. Release is then all-or-nothing across one
filing unit's year — the candidate set is scoped to that year in both the ledger and the executor, and one
unsatisfiable pair withholds every pair in it. If a withdrawal leg then executes short, the release is revoked
after the fact and the publication layer asserts that no half-moved group survives.

**Reachable only for a proven-zero-basis owner.** The chain is mechanical and worth stating plainly: at a positive
Form 8606 basis numerator the conversion executor commits dollars but states no character, that null taxable
figure becomes a null allocation weight, and the funding evaluation refuses a weight nobody can state rather than
reading it as zero. So a group whose conversion owner has any positive nondeductible basis is refused, and because
release is all-or-nothing, a single such owner refuses that year's other groups with it. An owner whose basis is
merely *unproven* never reaches the group at all: the conversion itself is refused
`conversion-basis-evidence-missing` first.

## The optimizer and named conversions

The optimizer no longer refuses an action-bearing plan in the engine: `buildOptimizerInput` admits one, and the LP
nets committed action movement into its per-year balance recursion (`committedActionMovement` — four signed
balance scalars plus withdrawal proceeds, with an account in no bucket failing closed by throwing). The typed
`optimizerUnsupportedRetirementActions` predicate survives as the Optimize page's own gate, which still declines to
run for a plan carrying actions.

The `identityIncomplete` veto on an aggregate schedule also stands: a household figure per year names no owner,
source, or destination, and cannot become a recommendation however well it prices. What changed is that the veto
is now conditional rather than absolute — a schedule whose conversions are named retirement-action requests the
exact ledger executed is exempt, and the promotion loop can produce one. See
[optimizer.md § Promoting an aggregate conversion schedule](optimizer.md#promoting-an-aggregate-conversion-schedule).

What the LP still does not model is the *income* consequence of a committed action. `ordinaryIncomeBase` excludes
every conversion, because the LP re-decides conversions as its own variable, and no exogenous term carries a
committed conversion's ordinary income — so a named-conversion year understates the solve's tax by the tax on the
converted amount. `strategies.qcdAnnual` has no LP term of its own either: its income offset survives only as a
constant baked into the probe's ordinary-income base, and nothing in the LP represents that a QCD can satisfy an
RMD without generating income. Both are absences in the linearization, and the exact-ledger tournament prices
every candidate regardless.

## Named QCD actions

A `qcd` retirement action names a donor, one source account, an exact-cent allocation, and a charity designation,
and the annual projection commits it: `simulate.ts` calls the execution prerequisite, the physical staging, and the
executor in sequence, and the executor is the only QCD module in the tree that can report `committed: true`
([actions/annualQcdExecution.ts](../../packages/engine/src/actions/annualQcdExecution.ts)). Source opening
balances cross into the action ledger through `planDollarsToFlooredLedgerCents`, so a movement can never be
authorized against a rounded-up half cent the account does not hold. When a charitable distribution exceeds the
amount that can be a QCD, the non-QCD remainder stays on Form 8606 line 7 and does not create a line-8 conversion
(`form-1040-line-4b-and-form-8606-line-7-qcd-remainder`).

Eligibility is per donor and exact, whereas the aggregate arm resolves the same donor's age at annual granularity.
The donor's age-70½
threshold is the exact civil date 846 calendar months from the birth date with a month-end clamp
(`irc-408-d-8-B-ii-age-70-half`, registered `unsettled` — no provision addressed to 408(d)(8)(B)(ii) resolves a
month-end or leap-day birth), and the gift's scheduled date must fall in the action year and on or after it. The
source must resolve as an owned, non-inherited traditional IRA with a recorded classification fact. An employer
plan is refused (`irc-408-d-8-B-employer-plan-source-exclusion`); an ongoing SEP or SIMPLE IRA is refused
(`irc-408-d-8-B-ongoing-sep-simple-source-exclusion`) — those are legal source distinctions. Inherited and Roth
IRAs are legally possible QCD sources under the recorded limits but unsupported in the current product; they fail
closed with typed refusals (`irc-408-d-8-beneficiary-ira-source`, `irc-408-d-8-roth-ira-source`), and structural
replay confinement to owned, traditional IRAs is the implementation. An effective spouse treat-as-own election may
fold an inherited source into the projection basis pool, but QCD eligibility still refuses every inherited marker
(see `irc-408-d-8-beneficiary-ira-source`). The charity
must be designated `eligiblePublicCharity` with the direct-transfer, eligible-organization, and
not-a-DAF-or-supporting-organization attestations all true (`irc-408-d-8-B-i-qualified-recipient`), or the
action is refused `qcd-direct-charity-unconfirmed`; a split-interest designation is separately refused
`qcd-split-interest-unsupported` (`irc-408-d-8-F-split-interest-sublimit`,
`irc-408-d-8-F-i-split-interest-direct-payment`), and a missing whole-distribution-deductibility attestation
`qcd-entire-distribution-deductibility-unconfirmed`. An accepted QCD is already age-70½-eligible, so it is never
an under-59½ distribution and carries no freestanding §72(t) exception
(`irc-72-t-1-qcd-not-early-distribution-exception`).

The post-70½ deductible-contribution offset **is** applied on this arm, from
`retirementActionEligibilityFacts.deductibleIraContributions` and a per-donor lifetime running total the annual
pass carries. A donor whose contribution history the projection cannot prove is failed closed
`qcd-contribution-history-unknown` rather than offset by an assumed zero. The annual exclusion limit must be a
sourced figure for the action's own tax year: a gift scheduled past the parameter pack is blocked
by the tax-character post-pass with a `taxParameterUnavailable` issue, moves nothing, and stands the aggregate
arm down for that year too (`irc-408-d-8-A-named-qcd-limit-after-the-pack-year`, `outOfScope` — the aggregate arm
extrapolates its limit by plan inflation and the named arm deliberately does not inherit that, because only the
named arm claims an action executed). Until later annual stages establish the personal indexed limit, the
eligibility prerequisite also attaches `qcd-tax-year-limit-unsupported` as a missing annual-stage placeholder;
that code names an unestablished stage, not a year-specific calendar test, and is not the post-pass refusal.

Two boundaries are worth reading before citing this arm:

- **RMD coordination is modeled by an RMD reserve.** Before the forced distributions are paid, the part of each
  donor's owned-IRA requirement a scheduled same-year named gift will satisfy is held out of the cash
  distribution (`projection/internal/annualNamedQcdRmdReserve.ts`), and the gift then satisfies it (Treas. Reg.
  1.408-8(g)(1), (b)(3)). Only the balance is paid in cash and taxed, `YearResult.rmd` is that cash amount, and the
  IRA gives up the requirement once. The record carries `rmdSatisfiedAmount` and
  `coordination: 'satisfiedFromTheRemainingRequirement'`; a gift above the requirement is a QCD beyond it for the
  excess. The reserve is sized by a dry run of the same executor with every reservable cash take held back (so a
  gift whose source the full cash take would empty can still execute) and verified by a second over exactly the
  inputs the gift will see, so every eligibility gate bounds it; where the check fails (a gift the reserve would
  grow past its exclusion), or a gift source pays a 72(t) series that year (an expired election does not count),
  the reserve stands down, the requirement is paid in cash, and the record says
  `requirementAlreadyDistributedBeforeTheGift`. That value is per gift and means only that this gift satisfied
  nothing: with two gifts in a year it is also what a second gift carries once the first met the requirement, so
  the planner reads the donor's other gifts before saying the requirement was paid in cash. An April 1 catch-up
  of a deferred first-year requirement (opt-in deferral only) is never reserved, even for a gift dated before
  April 1 that could lawfully count toward it; that shape overstates cash income. Registered
  `settled` (`treas-reg-1-408-8-g-projection-named-qcd-beyond-rmd`). The aggregate `qcdAnnual` arm reaches the
  same answer through its `qcdFromRmd` overlay, and the two arms never apply in one year.
- **§170 deduction treatment is a refusal, not a calculation.** The tax-character post-pass classifies each gift's
  `charitableDeductionRequirement`, and the executor refuses the whole batch — `charitableDeductionUnsupported`,
  surfaced as `qcd-nonqcd-deduction-unsupported` — whenever any gift leaves a positive §170 amount to deduct. A
  wholly excluded QCD leaves no §170 amount either (`irc-408-d-8-E-excluded-qcd-no-section-170-double-benefit`).
  The §170 and §68 ledger modules that would compute one exist under `engine/actions/` and are reachable from
  nothing in `projection/` or `tax/federalTax.ts`; the live behavior is what the registry records pin
  (`irc-170-b-1-G-projection-cash-ceiling-not-applied`, `approximated`, and
  `irc-170-p-projection-nonitemizer-deduction-not-allowed`, `settled` since 2026-12-21 because
  `computeFederalTax` now computes the nonitemizer allowance itself), not the shelved implementation.

Below the executor, the `annualQcd*` evidence, finalization, and §170 deduction stack is still standalone: eight
of the twelve modules are reachable only from each other and the package barrel, and each reports
`movement: notCommitted`.

Every committed named QCD is also bound in both directions to the runtime source series
([internal/ownedNonRothIraRuntimeSourceSeries.ts](../../packages/engine/src/internal/ownedNonRothIraRuntimeSourceSeries.ts)):
each `namedQcd` occurrence must rejoin exactly one committed gift in exact cents, and every committed gift must
have its occurrence, so neither a forged occurrence nor an unrecorded movement survives the settlement pass.

## Taxable brokerage yield

Taxable brokerage accounts can model annual tax drag before withdrawals. Each taxable account may specify:

- `interestYieldPct`: taxable interest generated from the start-of-year balance.
- `dividendYieldPct`: dividends generated from the start-of-year balance.
- `qualifiedRatio`: share of dividends taxed federally at qualified-dividend / long-term capital-gain rates.
- `taxExemptInterestYieldPct`: municipal-bond (and similar) interest generated as a percent of start-of-year
  balance. Excluded from ordinary income and AGI; included in Social Security provisional income, ACA household
  MAGI, and IRMAA MAGI history per the domain rules section 20 matrix. Follows `reinvestDividends` and the
  total-return yield subtraction like the taxable yields. Never derived from the allocation blend, and a bond
  sleeve's yield belongs in exactly one of the two interest fields (`interestYieldPct` or this field).
- `reinvestDividends`: whether generated yield is reinvested into the account or paid into annual cash flow.

Interest and non-qualified dividends are ordinary income. Qualified dividends are **not** treated as realized
capital gains: capital-loss carryforwards apply on the capital-gain line, so a net loss still reduces AGI and
taxable income (which can indirectly lower the tax on a year's income, qualified dividends included), but the
qualified-dividend amount itself always enters the preferential-rate stack in full — it is never directly
reduced by the carryforward. Qualified dividends count in AGI/MAGI, Social-Security provisional income, ACA,
IRMAA, NIIT, and state taxable-income bases.

When yield is reinvested, the gross generated amount is added back to the taxable account after price growth and
also increases cost basis, so later pro-rata withdrawals do not overstate capital gains. The account's expected
return remains a total-return assumption: the engine subtracts the modeled interest/dividend yield from end-of-year
price growth to avoid counting the same return twice.

## State income tax

Per-state income tax for **all 50 states + DC**, modeling the "big levers" (~90% of real-world impact):
graduated/flat brackets, standard deduction, whether the state taxes Social Security (~9 do; the rest
exempt), and the major **age-based retirement-income exclusions** (private retirement and public pension buckets).
Source data comes from each state's own revenue department, statutes and forms, with PolicyEngine-US and the
Tax Foundation used only as cross-checks and change-detectors — never as the cited source
([TEMPLATE.md § Sourcing rules](../domain/state-tax-research/TEMPLATE.md)). The per-state research is captured
in [domain/state-tax-research/](../domain/state-tax-research/) and transcribed into dated packs under
`engine/params/state/`.

Each state pack (`StateTaxParams`) carries `hasIncomeTax`, `taxesSocialSecurity`, `standardDeduction`,
`brackets` (single / MFJ), separate `retirementPrivate` and `retirementPublic` exclusions (`none` / `full` /
`capped` with `capPerPerson` and `minAge`), and capital-gain treatment metadata. State taxable income =
ordinary + qualified dividends + taxable capital gains where the state includes them + (taxable SS if the
state taxes it) - private/public retirement exclusions - standard deduction, floored at 0, then bracketed.
West Virginia’s 2026 brackets are **2.11%–4.58%** on shared single/MFJ bounds under §11-21-4j (SB 392,
retroactive to January 1, 2026); Social Security is already fully exempt in the pack from 2026.
Michigan’s 2026 ordinary retirement path is a **$67,610 / $135,220** combined qualifying ceiling (not a
full exemption); the shared capped pack rule remains a coarse approximation of qualification, elections,
and the pre-1946 public exception.
Maine's §5122(2)(M-2) pension-income deduction carries the MRS July 2026 Form 1040ES-ME **$49,824**
per-person TY2026 maximum (`me-mrs-36-5122-2-m2-m3-2026-pension-deduction`,
[ME.md](../domain/state-tax-research/ME.md);
[MRS 2026 Form 1040ES-ME Instructions](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_1040es_fillable.pdf)).
The flat cap does not verify plan qualification, reduce by gross Social Security/Railroad Retirement, or
apply the M-3 federal-AGI phaseout; personal exemption and whole Form 1040ME accuracy remain outside this
bounded claim. Military retirement plan benefits come off in full outside the cap under (M-2)(1)(b), one of
the state military rules the pack's `militaryRetirementExclusion` carries (see the domain rules reference,
section 9).
Virginia's relief at 65 is not a retirement exclusion but the §58.1-322.03(5) **age deduction**: $12,000 per
qualifying taxpayer against income of every kind, reduced $1 for each $1 of adjusted federal AGI (federal AGI
less taxable Social Security and Tier 1) above $50,000 single or $75,000 married, computed as Form 760's
worksheet does (`va-code-58-1-322-03-age-deduction-and-social-security`,
[VA.md](../domain/state-tax-research/VA.md)). Its pack carries `retirement: { kind: 'none' }` and
`virginiaAgeDeduction`.
New Jersey's pension exclusion is the income-tested one of 54A:6-10(b), `newJerseyPensionExclusion` on the
pack: nothing above $150,000 of New Jersey gross income, the qualifying spouse's payments up to $100,000 joint or
$75,000 otherwise at $100,000 or less, and a percent of the payments between
(`nj-stat-54a-6-10-retirement-income-exclusion`). Connecticut subtracts IRA distributions by its federal-AGI
schedule, `connecticutIraDistributionSchedule` (`ct-cgs-12-701-20-b-xxviii-xxix-ira-distribution-schedule`).
A Roth conversion is marked on each state retirement row (`rothConversionAmount`, and the part made at 59 and a
half or older), so a state can treat it apart from a withdrawal: Maine, Pennsylvania, South Carolina, Michigan
and New York do (see section 9 of the domain rules reference).

**2026 parameter corrections (DE, HI, RI, UT):** Delaware §1102(a)(14) 5.55%
(`de-code-30-1102-a-14-rate-schedule`, [DE.md](../domain/state-tax-research/DE.md)), Hawaii
§235-2.4(a)(2)(F) $8,000/$16,000 through tax years beginning after 2025
(`hi-hrs-235-2-4-a-2-f-2026-standard-deduction`, [HI.md](../domain/state-tax-research/HI.md); the
§235-2.4(a)(2)(G) phase from 2028 is not carried), Rhode Island ADV 2025-22 TY2026 deduction and schedule
(`ri-dot-adv-2025-22-2026-deduction-and-rate-schedule`, [RI.md](../domain/state-tax-research/RI.md); re-read
ADV each autumn), and Utah S.B. 60 / §59-10-104 4.45% (`ut-code-59-10-104-2026-individual-rate`,
[UT.md](../domain/state-tax-research/UT.md)). State-only plan fixtures pin the modeled subtotal; whole-return
accuracy is not claimed.

Eight jurisdictions - CO, DC, IA, ID, MO, MT, ND, NM - do not publish a standard deduction of their own.
Their packs carry a copy of the **federal** figure, tagged `standardDeductionConformity: 'federal'` (for CO
and ND the brackets run on federal taxable income, so the field is what converts the engine's gross base into
that base). Because `indexFederalTaxPack` projects the federal original past the pack year under IRC
63(c)(7)(B)(ii), `conformStateStandardDeduction` moves that copy by exactly the same factor - otherwise
one engine would hold two values for one statutory amount in a single projected year and tax the whole
widening gap at the state rate. Whole-federal adoption also implies the IRC 63(c)(3) age-65 addition,
because 63(c)(1) makes "the standard deduction" the basic plus additional. This is not state indexing:
nothing else in the pack moves, including the brackets and the retirement-exclusion caps, which are state
figures under state law. SC decoupled from the federal deduction for 2026 and is deliberately untagged for
both basic and age-addition conformity. Maine also decoupled the **basic** for 2026 — its pack carries
Maine's published **$15,700 / $31,400** without `standardDeductionConformity: 'federal'` — but separately
tags `standardDeductionAge65AdditionConformity: 'federal'` so the resolver attaches only the federal
age-65 additional amount ($2,050 unmarried / $1,650 per eligible person married) without federally scaling
Maine's basic (`mrs-36-5124-c-1-b-decoupled-standard-deduction`). Maine's §5124-C(2) proportional
phase-out of the combined basic-plus-age total is modeled through `standardDeductionPhaseout` on the
pack and `phaseOutStandardDeduction` (`mrs-36-5124-c-2-standard-deduction-phaseout`), using a modeled
Maine-AGI proxy rather than certified Form 1040ME AGI. AZ left the whole-federal list on
2026-08-05: A.R.S. §43-1041(A) sets Arizona's own amounts and (H) borrows only the federal indexation
*method*, so the pack now carries Arizona's published figure untagged
(`ars-43-1041-standard-deduction-published-amount`). A state that publishes its own fixed statutory age
addition instead carries it in `standardDeductionAge65Addition` without either conformity tag (Delaware:
`de-code-30-1108-standard-deduction`).

That field never holds a state **personal exemption**, in any pack entry. IN publishes no standard deduction
at all and subtracts flat per-person exemptions instead - $1,000 per filer, $1,000 per person aged 65+, $1,000
per person blind, $500 more below $40,000 of AGI - and MS stacks $6,000/$12,000 plus $1,500 per person aged
65+ on top of a standard deduction the pack does carry. Neither is modelled
(`ic-6-3-1-3-5-exemptions-not-a-standard-deduction`, `ms-27-7-21-personal-and-age-65-exemptions`), and folding
either in would do two things: make one state an unmarked exception to a fifty-one-state convention, and turn
a conservative over-charge into a flattering under-charge for any household below the age the other half of
the amount is conditioned on.

`localRatePct` is a **caller** input - `assumptions.localIncomeTaxPct`, or a relocation candidate's own field,
both defaulting to zero - and no `StateTaxParams` field carries a per-state default. Indiana is where that
bites hardest: all 92 counties levy on the identical base the state rate runs on, about $1,400 a year at a
mid-range 2% on $70,000 against $2,065 of state tax, so an Indiana projection under-charges unless a rate is
supplied (`ic-6-3-6-2-2-county-income-tax-shares-the-state-base`). No default was invented, because the
published county rates span sixfold and Indiana publishes no statewide figure to stand for them.

Capital-loss carryforward conformity is state-aware where it changes decisions. The default conforms to the
federal net capital-gain line. Pennsylvania uses current-year-only conformity, so a federal prior-year loss
carryforward does not erase PA-taxable current-year gains. CA/MN/NJ source metadata documents their ordinary
capital-gain treatment in the 2026 pack. Three income-taxing states exclude part of a gain by statute and
carry the included share explicitly: ND 60% (40% excluded), AR 50%, and AZ 75% (a 25% subtraction that reaches
only assets acquired after 2011). MO subtracts the whole gain, which `capitalGainsAsOrdinary: false` already
says. The share is applied to the modeled gain at ordinary state rates - none of these is a preferential
*rate*. The no-income-tax states also carry `capitalGainsAsOrdinary: false`, where the field is inert but
still surfaced by the relocation drill-down; WA is the deliberate exception. IN and MS are the two states
where the plain `capitalGainsAsOrdinary: true` with no share is simply **correct** and must survive a sweep
for the ND/AR/AZ pattern: Indiana's base is federal AGI with no gain modification in its closed list, and
Mississippi's department states outright that it has no different rate for capital gains
(`ms-capital-gains-taxed-as-ordinary`).

Private retirement income includes private pensions, annuities, traditional IRA/401(k) withdrawals, RMDs, SEPP,
and inherited-traditional distributions. Pension accounts can be marked as private or public / military; public
pension income flows through the public-pension bucket for states whose research notes a separate exemption.
States **without** a separate public-pension law carry one all-retirement rule (`retirementRuleShared`): a
capped exclusion there applies once to the combined private + public retirement income, never once per bucket.

- **Mid-plan moves:** `household.state` is the starting residence; an optional `household.stateMoves`
  list switches the rules from a given year onward. Each move has a `fromMonth` (older plans default to July),
  so the move year is split between prior/new state by month. The state calculator prorates income, standard
  deductions, bracket thresholds, and per-person retirement caps for each state segment, then sums the state
  tax. Taxable Social Security is the exception: it is computed **once** from full-year income against
  full-year federal thresholds and then apportioned to each segment by months (recomputing it per slice would
  understate it). Future years use the new state for all 12 months. (`stateMoves` was added with Zod defaults
  and required **no migration** for that field.)
- **Flat-rate override:** `assumptions.stateEffectiveTaxPct` remains a per-plan manual override; when a
  real pack exists and the override is 0, the pack is used. A results warning shows when a state falls back
  to the flat override.
- **Local income tax:** `assumptions.localIncomeTaxPct` is an optional flat percentage applied to computed
  state taxable income. It is intended for planning common local layers (for example Maryland counties,
  NYC/Yonkers, Michigan cities, and Ohio municipalities) without maintaining a locality-specific tax pack.
  Local tax is a tax output only; it does not feed MAGI, ACA, IRMAA, or Social Security taxation.
- **Relocation Compare** (`/plan/:id/relocation`, Explore rail;
  [engine/projection/relocation.ts](../../packages/engine/src/projection/relocation.ts)): runs the user's actual
  plan once per candidate state (≤5, each expressed as a scenario patch over the existing state/`stateMoves`
  fields — no new persistence) in a Web Worker, ranked by lifetime state+local tax, lifetime taxes &
  penalties, ending after-tax estate, and a shared-path Monte Carlo success rate. A per-state drill-down
  attributes the ledger's recorded state-tax lines to the pack's big levers (SS treatment,
  retirement-income exclusions incl. the separate public-pension bucket, capital-gain treatment) by
  re-pricing each recorded year with one rule neutralized through the identical calculator path
  (`computeStateTaxYearTotal`). Candidates clear a flat-rate override (it would mask the packs) and can
  carry a local-rate and a flat spending-delta knob; "Add as scenario" round-trips to exactly the row the
  sweep ran. Income tax only — property/sales/COL are named as out of model in the UI. The
  `state-relocation` Insights detector's `evaluate()` runs the same sweep over a zero-income-tax shortlist
  and quantifies the lifetime state-tax drag in today's dollars, framed neutrally.

## Account depth (HSA, nondeductible basis, property sales)

Opt-in account-level tax depth (all additive with no-op defaults, so pre-existing plans are unchanged). Full
rules and citations: [domain rules §16](../domain/domain-rules-reference/16-account-eligibility-hsa-nondeductible-basis.md).

- **Account eligibility service** (`engine/strategies/accountEligibility.ts`) centralizes the
  withdraw / convert / RMD / spendable / penalty rules so every consumer (ledger, optimizer input, decision
  generators) shares one implementation — e.g. the inherited-IRA "not convertible, never penalized" rule.
- **Inherited IRA schedules.** When beneficiary facts classify a regime, `projection/simulate.ts` executes
  `classifyInheritedRegime` / `inheritedRequirementForYear` (`strategies/inheritedIra.ts`) in the annual
  ledger: forced year-of-death, annual, and final-sweep amounts; voluntary planner draws beyond the
  requirement; per-account `InheritedAccountYearEvidence` (regime, limitation, disclosure, refusal); and
  scenario-comparison inherited totals. Supported regime keys (matrix §3, condensed):
  `ten-year-with-annual-rmds` (the 2021–2024 notice relief ends before 2025:
  `irs-notice-2022-53-2023-54-2024-35-inherited-rmd-transition-relief`), `ten-year-no-annual`, `edb-life-expectancy`, `edb-ten-year-elected` (unsettled),
  `spouse-remain-beneficiary`, `spouse-treat-as-own-transition` (death-year election:
  `treas-reg-1-408-8-c-3-spouse-as-own-death-year-rmd`), `spouse-ten-year-elected` (unsettled),
  `roth-ten-year-no-annual`, `roth-edb-life-expectancy`, plus `roth-taxability-evidence` on every Roth row.
  **Fail closed:** death before 2020, successor beneficiary; pre-RBD non-designated beneficiaries under
  the five-year rule
  (`irc-401-a-9-B-ii-non-designated-beneficiary-five-year-rule`,
  `treas-reg-54-4974-1-c-five-year-deadline-rmd`); post-RBD estates, trusts, and other entity classes under
  the same X3 refusal (including a see-through trust that would qualify under Treas. Reg. 1.401(a)(9)-4(f))
  without that five-year citation; multiple beneficiaries without
  separate-account facts (`treas-reg-1-401-a-9-8-a-1-ii-separate-account-deadline`), missing or contradictory facts, and a post-RBD ten-year election → typed refusal;
  classifier refusals other than X1 project on the labeled `legacy-planning-approximation` path with the refusal
  on the evidence row. Legacy two-field accounts (no beneficiary block) stay on that labeled path. No schema fact
  can assert SECURE 2.0 §327 spouse-as-employee treatment; that posture is disclosed on spouse life-expectancy
  rows rather than refused as an assertion the plan cannot make. Planning-grade only — not filing-grade
  compliance. Named residuals: §1.402(c)-2(j)(4) catch-up (S2 timing-gate disclosure
  `treat-as-own-timing-gate-unverified`), non-qualified inherited-Roth earnings tax (K3 disclosure), post-S2
  contribution/conversion/QCD enablement for validators without year context, and Roth S2-flip basis migration
  into the owned Roth pool. **Accounts** is the input surface (beneficiary-details panel). **Results** is the full
  per-account inherited schedule (professional-confirmation marker when classification is unsettled or a
  limitation, disclosure, or refusal is present). **Report** keeps a compact appendix. CSV export carries
  required/executed/voluntary amounts, requirement kinds, and a confirm-with-professional flag (plus a short note
  when a waiver or limitation is present). The Learning Center inherited-IRA article explains the schedules. See
  [inherited-IRA regime matrix](../domain/inherited-ira-regime-matrix.md).
- **HSA medical-expense subledger.** An HSA can cap qualified (tax- and penalty-free) withdrawals at the
  household's modeled medical costs (`capByMedicalExpenses`), assume every withdrawal qualifies
  (`assumeAllQualified`), or keep the legacy behavior; `reimburseLater` accumulates unreimbursed out-of-pocket
  medical costs as a carryover future withdrawals can draw tax-free. A spouse-designated HSA continues under
  IRC §223(f)(8)(A) in the after-tax estate metric (zero inclusion). A designated non-spouse destination uses
  ending gross as the terminal inclusion base ([`estateHsaIncomeBase`](../../packages/engine/src/projection/estateHsaIncome.ts)) and omits the §223(f)(8)(B)(ii)(I) predeath-expense reduction;
  omitted `beneficiary` is a legacy convention mapped to the spouse-equivalent default, not a statutory
  designation. The HSA account still does not establish HDHP coverage, Medicare Part A
  enrollment, or retroactive entitlement; those facts can make a contribution excess, and the §4973 6% excise on
  that excess is not included in `YearResult.penalties` (domain rules §5).
- **Nondeductible IRA basis.** `nondeductibleBasis` (Form 8606) makes withdrawals and conversions part
  tax-free basis, pro-rata across the owner's aggregated IRAs. The actions package also exposes a pure
  annual exact-cent substrate for owned traditional/SEP/SIMPLE IRAs: it requires a prevalidated complete
  owner-wide pool and complete line 1-8 facts, builds separate once-rounded line-7/line-8 ledgers, and
  derives allocation-bound line-7 basis-return/ordinary-income character. A second pure prerequisite
  boundary binds that character to explicit owner, source, and civil-date evidence; excludes basis from
  penalty exposure; applies the exact 59½ and SIMPLE two-year thresholds; and calculates a provisional
  per-allocation exact-cent candidate before exceptions. Caller-explicit positive disability evidence
  can finalize zero penalty
  for matching under-59½ ordinary-income allocations when it proves the owner qualified on or before
  the exact distribution date; that result bypasses SIMPLE participation/rate evidence. Otherwise a
  `penaltyApplies` result requires explicit negative proof of age, death, IRA SEPP, disability, and
  other-exception scope. The no-SEPP record must say `none` with null election/schedule IDs, and the
  no-other-exception attestation is planning evidence rather than filing-grade legal adjudication.
  Complete penalty-applicable allocations are grouped by owner, year, and exact rational rate. The
  boundary sums each bucket's exposure with bigint arithmetic, rounds the bucket penalty once
  nearest-cent-half-up, then allocates cents by floor quotas and largest remainders with canonical
  identity tie-breaking; public immutable bucket evidence makes that conservation auditable. A
  non-circular applicability ID binds each member's character, rate, identity, and complete rejected-
  exception tuple into the shared bucket ID, so changing one member's exception evidence changes every
  member final ID in that bucket. Missing
  evidence on any same-rate member leaves the whole bucket `exceptionEvaluationRequired`, while a
  complete different-rate bucket may finalize; malformed or contradictory evidence fails closed. A
  public pure annual finalization gate composes both boundaries over
  staged executed-gross withdrawals and atomically publishes an owner/year evidence bundle only when
  every taxable allocation is final under the age-59½, disability zero-penalty, or fully evidenced
  penalty-applicable arms. Basis-only
  allocations require coverage but no evaluation; unresolved allocations instead return typed
  `withdrawal-penalty-evidence-missing` issues and suppress the whole bundle. The gate reports
  `movement: notCommitted`; it is not executor/simulator integration or action readiness and does not
  change the legacy projection path. A separate pure
  `stageOwnedNonRothIraOrdinaryWithdrawalMovements` API accepts one owner/year of dated IRA-only
  ordinary-withdrawal requests, exact-cent openings, and immutable owned traditional/SEP/SIMPLE
  source proofs. It stages canonical sequential physical candidates, including partial and
  unavailable outcomes, and emits only positive actually staged cents as line-7 inputs directly
  consumable by the annual gate. Its `movementCandidateId` binds all requests, source facts,
  before/after evidence, and line-7 entries. A pure
  `coordinateOwnedNonRothIraAnnualWithdrawalCandidate` API now owns that handoff: it exact-rejoins
  requested source facts to the annual pool, derives candidate-bound scheduled-date penalty evidence,
  and binds the movement, line-7 allocation, and finalization evidence IDs. That generated date
  evidence is not external actual-execution proof. All four result arms remain
  `movement: notCommitted` and `actionability: notEstablished`; the coordinator can bind a
  `penaltyApplies` evidence outcome but neither commits balances nor integrates with execution or simulation.
  The pure `coordinatePlanOwnedNonRothIraAnnualWithdrawalCandidate` boundary now adds
  Plan-identity-authoritative, runtime-snapshot-bound planning evidence: it derives the complete
  Plan owner/year ordinary-withdrawal batch and owned non-Roth IRA pool rather than accepting
  caller-authored requests or account identities. It requires a Plan classification for every pool
  member plus complete, common-ledger-run opening and Form 8606 year-end snapshots, annual basis and
  line-7 completeness (including an explicit no-omitted-activity attestation), complete line-8 inventory,
  and exact alive evidence before staging. The boundary derives annual totals internally, but every
  arm still reports `movement: notCommitted` and `actionability: notEstablished`; it neither commits
  movement nor supplies execution or simulation authority.
  The pure `buildAnnualRetirementPhysicalEventInventory` API now creates the complete chronology input
  required before that authority can be integrated. It derives Plan traditional-account allocations and
  combines them with an exact Plan/year/ledger-run runtime inventory for RMD, automatic SEPP, legacy
  withdrawal/conversion, in-year IRA and employer-plan account-balance contribution inflows,
  and configured employer match. Aggregate legacy QCD reclassification, annuity funding, rollover
  inflows, and other traditional transfers remain unresolved until a later contract binds their producer
  and physical endpoints. Following-year IRA
  contributions designated for the prior tax year remain separate annual-basis facts rather than events
  in this calendar-year chronology. A shared movement authority may cover multiple source members only
  under the same owner/kind/origin/date/sequence binding; upstream evidence stays member-specific and the
  attestation's upstream lineage is structurally bound. Missing identity or chronology remains a
  typed unresolved record and blocks the inventory; no December 31 date, source, or sequence is inferred.
  Successful output groups the globally ordered stream by owned-IRA pool and provisionally separates
  Form 8606 line 7, line 8, QCD-awaiting-stage, and non-Form-8606/foreign-pool activity. Those categories
  are routing inputs only: the API changes no balance or basis, calculates no character, tax, or penalty,
  and leaves movement uncommitted and actionability unestablished.
  The standalone-only `buildPlanOwnedNonRothIraAnnualPostCandidateClassificationInput` boundary now
  binds the canonical candidate, complete owner-wide December 31 pool, basis, and contribution-window
  evidence into a frozen classifier input without classifying or executing it; see
  [domain rules §16](../domain/domain-rules-reference/16-account-eligibility-hsa-nondeductible-basis.md).
  Separately, `validateOwnedNonRothIraSeppCurrentPaymentCandidate` validates one current named SEPP
  payment as a provisional schedule-state transition. Its raw payment record references the canonical
  distribution and prior terminal state rather than restating caller-computed actual gross, character,
  prior totals, or dates. It requires exact prior scheduled/actual-qualifying equality, rejects a reused
  distribution evidence ID from complete supplied history, derives current actual gross and taxable
  character from canonical coverage, and retains all-basis gross with zero prospective ordinary income.
  The first previous state is the annual opening; every later previous state is the predecessor's derived
  after state, and the structural history ID binds that terminal lineage. New history, after-state, and
  candidate IDs are fixed-width SHA-256 structural digests; legacy opening and canonical coverage IDs
  retain their existing formula. For public compatibility, an empty legacy history may omit terminal
  proof and infer the opening while retaining its opaque history ID; populated history without terminal
  proof is typed nonconforming.
  It always reports pending annual reconciliation and explicitly establishes no penalty treatment,
  movement, actionability, finalization, binding, readiness, execution, or simulation authority. It is
  not connected to the penalty evaluator, annual finalizer, or coordinator. The pure
  `reconcileOwnedNonRothIraSeppAnnualSchedule` API now revalidates a complete election/source/year tuple:
  it reconstructs histories and the predecessor chain internally, orders same-day stable identities by
  locale-independent UTF-16 code units, takes character coverage only from a
  structurally verified complete inventory, requires an exact inventory/payment bijection, rejects
  lifetime and current-year replay/forks/duplicates/omissions/extras, requires prior-election history to
  end exactly the day before the tax year, rejects lifetime distribution IDs reused by current
  non-distribution evidence, and requires scheduled and actual terminal gross to equal the annual
  schedule. Its new structural IDs are fixed-width digests. All-basis payments remain gross members but add zero
  prospective ordinary exposure. “Complete” is relative only to the supplied inventory. The penalty
  prerequisite now accepts routed raw annual inputs, derives all canonical character coverage first,
  builds the full source-account inventory internally, reconciles, and exact-rejoins payments. Only a
  complete `reconciled` route produces final `iraSeppQualified` zero-penalty evidence; every non-success
  route remains `exceptionEvaluationRequired` and supplies no negative-SEPP authority. Submitted routes
  cannot coexist with no-SEPP evidence. All-basis payments remain schedule members without evaluations;
  age and disability precede SEPP; qualified SIMPLE payments bypass participation/rate facts while fallback
  SIMPLE remains 25%/10%. The annual finalizer and coordinator now forward raw routes, consume complete
  qualified outcomes, preserve full route diagnostics when blocked, and transitively bind compact route
  results into finalization and candidate evidence. A public staged-date ID builder reproduces the
  coordinator's deterministic planning-evidence formula, but exact rejoin stays inside the coordinator.
  This establishes no actionability, movement, readiness, execution, or simulation.
- **Property disposition.** Setting `costBasis` on a property replaces the tax-free `expectedNetProceeds`
  estimate with exact treatment: capital gain above basis net of `sellingCostPct`, the §121 primary-residence
  exclusion, and ordinary-income depreciation recapture. Gains flow through the capital-gains stack.
- **Taxable safety-net floor.** `strategies.taxableSafetyNetFloor` keeps a minimum liquid reserve intact —
  spending draws other accounts first and fill-to-target conversions are trimmed to respect it.

## Guaranteed income and estate depth

Opt-in tax treatment for annuity purchases and the after-tax estate (all additive with no-op defaults). Full
rules and citations: [domain rules §17](../domain/domain-rules-reference/17-guaranteed-income-annuity-purchases.md).

- **Annuity purchase taxation.** A purchased **non-qualified** annuity (cash/taxable-funded) taxes each
  payout by the **IRS Pub 939 exclusion ratio** — the premium is recovered tax-free over the expected-return
  period, so only the earnings portion is ordinary income; the account's `taxablePct` is derived from the
  ratio. A **qualified** (traditional-funded) purchase is fully ordinary income, and its premium leaving the
  traditional balance shrinks future RMDs; a **QLAC** additionally defers the premium out of the RMD base
  until payouts begin (capped at the SECURE 2.0 statutory limit, one running total per individual across
  every QLAC bought for that person, including earlier years' and recorded pre-start purchases; the excess
  over the room left stays in the RMD base with a warning, and a contract whose premium was reduced pays
  its quote scaled by funded / requested premium).
- **Estate beneficiary + heir tax by class.** The after-tax estate no longer applies one flat traditional
  haircut: each account's `estateBeneficiary` routes its ending balance to a spouse (no terminal income-tax
  haircut under the comparison convention — assumes continued deferral at the horizon; does not establish a
  valid rollover/treat-as-own election or estimate spouse later distribution taxes), a
  non-spouse heir (pre-tax classes taxed at the class heir rate; Roth/taxable-stepped-up/cash untaxed), or
  charity (`charityPct` untaxed). `assumptions.heirTaxByClass` can price the `traditional` and `hsa` classes
  at different heir brackets; an omitted class falls back to the flat `heirTaxRatePct`.

## Recommendation income coverage

Every recommendation surface — candidate generators, scenario patches, Insights detectors, optimizer
approximations, and preview cards — must price the same ledger-known income and cash-flow sources that the
projection ledger prices. Do not rebuild a simplified income model inside a recommendation path.

The developer checklist lives in [standards.md](../standards.md#recommendation-income-coverage-checklist). The
named fixture suite
[`packages/planner-ui/src/integration/incomeCoverage.test.ts`](../../packages/planner-ui/src/integration/incomeCoverage.test.ts) proves that
candidate generators and detectors preserve one-time income, contributions and employer match, taxable gains
and qualified dividends, and Social Security taxability when those sources change the recommendation. Add or
update a fixture whenever a new recommendation path touches AGI, MAGI, taxable income, balances, or spending
need.

## Documented simplifications

- **Big levers only:** no state-specific credits, jurisdiction-specific local tax packs, AMT-likes, or
  income-phaseout of exclusions (caps are modeled as hard caps); public-pension treatment follows the local
  state-research notes and does not model every small, service-date-specific, or income-limited
  government-pension rule. High-income state investment surtaxes and many preferential state CG rules remain
  noted rather than fully modeled unless a state pack explicitly encodes them.
- **Federal:** planning-grade - the AMT screen includes known preference items but not every Form 6251
  adjustment; per-lot basis and every minor phase-out are simplified by design. Nondeductible IRA basis and the
  Form 8606 pro-rata rule are modeled when the optional `nondeductibleBasis` field is set (see
  [Account depth](#account-depth-hsa-nondeductible-basis-property-sales) above); absent the field, IRAs are
  treated as fully pre-tax.
- Capital-loss: single pool, opening balance only, no wash-sale / section 1256 / section 1212-worksheet preservation;
  state conformity is modeled only for the encoded high-impact cases, not every per-state worksheet nuance.
- **Charitable and NUA scope:** generic itemized-charitable, QCD, and charitable-estate fields do not model a
  donor-advised fund (`irc-4966-d-donor-advised-fund-vehicle-not-modeled`). There is no DAF
  contribution/bunching/grant workflow and no appreciated-property transfer or DAF-specific deduction
  treatment. A named QCD whose charity is designated a donor-advised fund,
  supporting organization, or split-interest entity is refused by name rather than modeled.
  Net unrealized appreciation (NUA) is also absent: equity-comp aggregate basis is not a qualified-plan
  employer-stock NUA election. Neither DAF nor NUA may be presented as a modeled opportunity or action.
- **Implementation actions:** annual ledger outputs are household planning estimates, not custodian-ready
  instructions. In particular, **aggregate** Roth-conversion schedules — manual, fill-to-target, and
  optimizer-produced — do not identify an owner, source account, or destination account; a named `rothConversion`
  action does, and is the only conversion path that commits to identified accounts. The aggregate `qcdAnnual`
  input does not identify the eligible person, IRA, charity, or direct transfer; a named `qcd` action names all
  four, and its charity designation is an attested input rather than a verified organization. Neither named arm
  establishes legal eligibility, a custodian instruction, or a filed form. Withdrawal-order results report
  account-category totals; sequential and bracket-targeted draws
  consume same-category accounts in plan-array order, so those totals do not identify an implementation-ready
  owner/account source either. The engine does not select security lots, establish deadlines or legal
  eligibility, populate tax forms, transmit an instruction, or record professional confirmation. See the
  [claim-control inventory](../domain/tax-strategy-coverage-inventory.md) before turning any result into cockpit
  copy or an implementation checklist.

## Related

[roth-and-withdrawals.md](roth-and-withdrawals.md) (conversions that drive most of the tax planning) ·
[optimizer.md](optimizer.md) (which co-optimizes against this engine) ·
[social-security.md](social-security.md) (benefit taxation).

For the employee-deduction component of the CA and NJ HSA adjustments, only the federal deduction actually netted from projection ordinary income is added back: the modeled contribution, less any part the zero floor on ordinary income discarded. Both adjustments also keep their other components (excluded employer contributions, earnings, and CA's nonqualified-distribution subtraction). Runtime deductions, including zero, override asserted evidence. A conflicting assertion does not change the priced amount, but its `state-hsa-deduction-mismatch` warning marks the year incomplete. Incomplete annual evidence still produces a zero adjustment and an incomplete result. See [NJ research](../domain/state-tax-research/NJ.md) and `state-hsa-evidence-runtime-merge-and-completeness`.
