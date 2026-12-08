/**
 * What a projection run publishes: the composed annual `YearResult` and the
 * whole-run `ProjectionResult` around it.
 *
 * One slice of the projection type surface. `../../types.ts` re-exports every
 * slice, so `projection/types.js` stays the single public specifier for all of
 * them; the package export map blocks `projection/internal/*`, so this module
 * is not separately importable. Declarations and the commentary attached to
 * them were moved here verbatim, so a block that says "above" or "below" may
 * now point across a module boundary.
 */
import type {
  AnnualQcdExecutionPrerequisiteEvidence,
  AnnualRetirementActionPublication,
  ExecuteAnnualQcdsResult,
  ExecuteConversionLinkedWithdrawalGroupsResult,
  ExecuteOrdinaryWithdrawalsResult,
  ExecuteRothConversionsResult,
} from '../../../actions/index.js'
import type { FederalTaxDetail } from '../../../tax/federalTax.js'
import type { RmdShortfallExciseResult } from '../../../rmd/rmdShortfallExcise.js'
import type { YearAcaResult } from './aca.js'
import type {
  EmployerRothAccountActivity,
  InheritedAccountYearEvidence,
  OwnedRothIraPoolActivity,
  OwnedTraditionalIraAggregateActivity,
  QualifiedAnnuityPaymentActivity,
  SocialSecurityStreamActivity,
} from './accountActivity.js'
import type { YearCashFlow } from './cashFlow.js'
import type {
  SimulatorAnnualOwnedNonRothIraPostGrowthSource,
  SimulatorCommittedOwnedNonRothIraAnnualReplay,
} from './ownedIraReplay.js'
import type {
  SimulatorAnnualRetirementRuntimeApplicationSource,
  SimulatorAnnualRetirementRuntimeSource,
} from './retirementRuntime.js'
import type {
  ProjectedFilingStatus,
  TaxComputationResult,
  TaxYearInput,
} from './tax.js'
import type {
  PersonYearState,
  YearExpenses,
  YearIncomes,
  YearWithdrawals,
} from './yearLedger.js'

/**
 * Final §1.408-8(c)(3) owner-RMD obligation for an account that changed from
 * beneficiary treatment during this tax year.  This is deliberately separate
 * from inherited-account evidence, whose required amount remains the immutable
 * beneficiary/decedent trigger counterfactual.
 */
export interface ElectionYearOwnerRmdObligation {
  accountId: string
  ownerPersonId: string
  requiredAmount: number
  creditedAcceptedDistributionAmount: number
  creditedDistributionEvidence:
    | 'none'
    | 'completed-current-year-beneficiary-history'
    | 'section402c2j4-actual-pre-election-distribution'
  /** Remaining after accepted actual distributions, before this pass's take. */
  unpaidAmount: number
  /** Actual owner-RMD cash settled by this pass. */
  settledAmount: number
  /** Known unsatisfied owner requirement after the actual settlement. */
  unsatisfiedAmount: number
}

export interface YearResult {
  year: number
  /**
   * Exact cumulative general-inflation factor used by this simulation year:
   * the left-to-right product of `(1 + rate)` over the years `startYear` to
   * `year - 1`, starting from 1, so exactly 1 in the start year. The rate is
   * the plan's general `inflationPct / 100` in a deterministic run and the
   * path's own yearly series in a Monte Carlo run; never the healthcare rate
   * or the Social Security COLA. Every today's-dollar figure divides the
   * year's nominal amount by it (projection/dollarBasis.ts).
   * `simulatePlan` always publishes it; optionality preserves compatibility
   * for external consumers that construct partial YearResult fixtures.
   */
  inflationScale?: number
  people: PersonYearState[]
  /** Filing treatment used for federal/state thresholds in this projection year. */
  filingStatus: ProjectedFilingStatus
  incomes: YearIncomes
  expenses: YearExpenses
  /**
   * Optional identity-bearing annual cash-flow reporting detail. `simulatePlan`
   * publishes it only when the capture option defined by DOCS/features/year-cash-flow.md (landing with the capture workstream) is enabled;
   * optionality also preserves external fixture compatibility. Its presence
   * never changes this year's economic outputs. Absence means detail was not
   * captured, not that the year had no cash flow.
   */
  cashFlow?: Readonly<YearCashFlow>
  /**
   * Contributions actually made this year, summed over every contributing
   * account: each account's desired amount (its schedule phase amount grown by
   * its escalation and by inflation within the owner's age window, or its flat
   * annual amount grown by inflation; 0 when the owner is dead or, for a
   * wage-linked account, has no wages) trimmed to the applicable limit group
   * (the IRA limit with the age-50 catch-up shared across an owner's
   * traditional and Roth IRAs, the HSA family or self-only limit with the
   * age-55 catch-up, the employer-plan deferral limit with its age-banded
   * catch-up) and to the §415(c) room min(limit, wages) less amounts already
   * used. A shortfall against the desired amount raises the contribution-limit
   * warning.
   */
  contributions: number
  /**
   * Employee contributions credited specifically to complete owner-wide
   * non-Roth IRA pools. Published independently from runtime occurrence
   * records so source replay can prove that no physical credit was omitted.
   */
  ownedNonRothIraContributions?: number
  /**
   * Independently published live owned-IRA balances after every annual
   * mutation and immediately before growth. This authoritative boundary lets
   * source replay bind per-account applications without inferring stochastic
   * or allocation returns from year-end balances.
   */
  ownedNonRothIraBalancesBeforeGrowth?:
    Readonly<Record<string, number>>
  /** Physical pre-growth owned-IRA rows used to validate positional events. */
  ownedNonRothIraPhysicalBalancesBeforeGrowth?: readonly Readonly<{
    sourceAccountId: string
    balanceIndex: number
    balancePlanDollars: number
  }>[]
  /** Physical owned-IRA openings, including rows newly entering via S2. */
  ownedNonRothIraPhysicalOpeningBalances?: readonly Readonly<{
    sourceAccountId: string
    balanceIndex: number
    balancePlanDollars: number
  }>[]
  /**
   * Per-owner owned Roth-IRA pool assumed-basis consequential verdicts this
   * year. Published fact from the ledger's own execution — the
   * one-source-of-truth channel for insight detectors. Consumers must not
   * re-derive free-cover arithmetic. `simulatePlan` always publishes it
   * (possibly empty); optionality preserves fixture compatibility.
   */
  ownedRothIraPoolActivity?: readonly Readonly<OwnedRothIraPoolActivity>[]
  /**
   * Per-account employer Roth activity this year. Published fact from the
   * ledger's own execution — detectors must not re-derive it. `simulatePlan`
   * always publishes it (possibly empty); optionality preserves fixtures.
   */
  employerRothAccountActivity?: readonly Readonly<EmployerRothAccountActivity>[]
  /**
   * Per-owner Form 8606 owned-traditional-IRA aggregate activity this year
   * (excludes inherited and employer sources by construction). Published fact
   * from the ledger's own execution — detectors must not re-derive attribution
   * from household withdrawal/conversion totals. `simulatePlan` always
   * publishes it (possibly empty); optionality preserves fixtures.
   */
  ownedTraditionalIraAggregateActivity?:
    readonly Readonly<OwnedTraditionalIraAggregateActivity>[]
  /**
   * Qualified annuity payments actually paid this year, keyed by contract.
   * Published fact from the ledger's own execution — detectors must not
   * re-derive payout-form gates. Zero-payment contracts are omitted.
   * `simulatePlan` always publishes the array (possibly empty).
   */
  qualifiedAnnuityPayments?: readonly Readonly<QualifiedAnnuityPaymentActivity>[]
  /**
   * Per-stream Social Security activity this year. Published fact from the
   * ledger's own execution — detectors must not re-derive stream precedence,
   * benefit source, claim-in-force, or paid amounts. One entry per
   * `socialSecurity` income stream (including not-yet-claimed streams).
   * `simulatePlan` always publishes the array (possibly empty); optionality
   * preserves fixtures.
   */
  socialSecurityStreams?: readonly Readonly<SocialSecurityStreamActivity>[]
  /**
   * Employer match made this year, summed over accounts with a match and an
   * owner with wages: `min(elective deferral landed, capPctOfPay/100 × wages) ×
   * matchPct/100`, then capped by the owner's remaining §415(c) room for that
   * plan; computed after every elective deferral has landed.
   */
  employerMatch: number
  /**
   * Forced traditional-account cash distributions (included in
   * withdrawals.traditional). In a year with a named QCD this is the cash
   * part only: the part of the requirement the gift satisfies is held out of
   * the forced distribution by the RMD reserve and leaves as the gift, so the
   * year's requirement is this plus `qcdActionExecution.totalRmdSatisfiedAmount`
   * (each record's `rmdRequiredAmount` carries the requirement itself). The
   * aggregate `qcdAnnual` arm instead publishes the whole requirement here and
   * its routed gift as `qcdFromRmd`.
   */
  rmd: number
  /**
   * Final owner-RMD obligations for verified midyear spouse elections.  The
   * beneficiary/decedent counterfactual remains separately in
   * `inheritedAccounts`; consumers must not substitute it for this result.
   */
  electionYearOwnerRmdObligations?: readonly Readonly<ElectionYearOwnerRmdObligation>[]
  /** IRC §4974 excise included in `penalties`, never in `tax`, AGI, or MAGI. */
  rmdShortfallExciseTax?: number
  /** Per-applicable-plan required, timely-paid, shortfall, rate, and tax evidence. */
  rmdShortfallExciseDetails?: readonly Readonly<RmdShortfallExciseResult>[]
  /** Penalty-free 72(t) SEPP distributions this year (included in withdrawals.traditional). */
  sepp: number
  /**
   * Forced inherited-IRA distributions this year (traditional + Roth character).
   * Equals the sum of each `inheritedAccounts[]` row's executed required amount
   * (annual/year-of-death) plus final-sweep amounts; voluntary draws are not
   * included. Traditional forced dollars also join `withdrawals.traditional`
   * and ordinary income; Roth forced dollars join `withdrawals.roth`, and only
   * the taxable earnings of a non-qualified one reach ordinary income.
   */
  inheritedDistribution: number
  /**
   * Ordinary income from this year's forced inherited-IRA distributions: each
   * traditional row's executed amount in full, plus, for a non-qualified
   * inherited Roth distribution, its characterized taxable earnings, which are
   * ordinary income under IRC 408A(d) and Treas. Reg. 1.408A-6; a qualified
   * Roth distribution adds 0. It is an income figure, not a withdrawal
   * category: the traditional rows are inside `withdrawals.traditional`, while
   * a Roth distribution, taxable earnings included, is withdrawn from a Roth
   * account and is counted in `withdrawals.roth` only (decision
   * D-INHERITED-ROTH-SLICE, 2026-09-25). Without a non-qualified Roth
   * distribution it equals the traditional share of `inheritedDistribution`.
   */
  inheritedTraditionalDistribution: number
  /**
   * Per-account inherited-IRA execution evidence for the year. Present whenever
   * the plan carries any inherited account; one row per inherited account whose
   * beneficiary is alive in the year (and a successor-scope flag row after a
   * beneficiary death).
   */
  inheritedAccounts?: InheritedAccountYearEvidence[]
  /**
   * Gross qualified charitable distributions for the year — the physical gift,
   * not the excludable portion after the 408(d)(8)(A) second-sentence offset.
   * Exclusion from income is a separate tax-character channel
   * (`qcdIncomeOffset` / MAGI), not a shrinkage of this total. The owned-IRA
   * source series reconciles this figure to the overlay plus every moving QCD
   * occurrence. The excludable slice (`qcdIncomeOffset`) is the qualified part
   * of the from-RMD portion of the gift, allocated in this order: `qualified =
   * min(gift, aggregate includible amount)`; the non-qualified remainder
   * (`gift − qualified`) is charged against the from-RMD portion first, so
   * `qualifiedFromRmd = fromRmd − min(fromRmd, gift − qualified)`; the offset is
   * `min(qualifiedFromRmd, qualified − the §408(d)(8)(A) second-sentence offset
   * for post-70½ deductible contributions)`. Whatever part of that §219 offset
   * the from-RMD qualified slice does not absorb, plus any non-qualified
   * dollars beyond the RMD, is `qcdNonQualifiedOrdinaryIncome`; dollars given
   * beyond the RMD that are qualified never entered income. `rmd` stays gross;
   * only the year's cash inflow is reduced by the from-RMD gift. The per-donor limit is the pack's
   * `rmd.qcdAnnualLimit` indexed with the limit growth, and the age gate is an
   * annual proxy for 70½ (age attained 71, or 70 with a birth month of June or
   * earlier).
   */
  qcd: number
  /**
   * Dollars moved traditional → Roth this year (taxed as ordinary income, no
   * penalty). A fill-to-target strategy sizes ONE household amount by bisection
   * (to $0.01, the lower bound) as the largest that keeps its metric at or under
   * the ceiling: topOfBracket holds federal taxable income at the bracket's
   * upper bound; irmaaTier, acaCliff and fixedMagi hold MAGI under the tier
   * threshold, 400% of the FPL, or the entered ceiling (federal engine with the
   * Social Security phase-in). That amount is then split between the owners of
   * traditional balances pro rata (exact cents, after any unsatisfied RMD is
   * reserved), and each share converts only into that owner's own Roth IRA: an
   * owner with none loses the share (a warning names them), so this can be less.
   * With one convertible owner nothing is split, and the amount converts as
   * sized when that owner holds a Roth IRA (without one it is trimmed like any
   * other share); with two or more the split is in exact cents, so when every
   * share converts this is the sized amount rounded half up to the cent, which
   * can exceed it by up to half a cent.
   */
  rothConversion: number
  /**
   * The live balances the shared aggregate-conversion allocation policy
   * weighted this year's owners by, keyed by account ID.
   *
   * THE KEYS CARRY NO ORDER, and a consumer must not read one into them. This
   * is a plain object, so JavaScript enumerates any integer-like key first and
   * in numeric order regardless of insertion — an account whose ID is `"12"`
   * moves to the front — and nothing in the Plan schema forbids such an ID.
   * Plan order is real and load-bearing for this policy (it decides the owner
   * slices, the destination search, and the order sources are drawn from), but
   * it lives in `plan.accounts` and is recovered by joining on it, which is
   * exactly what `optimizerAggregateConversionPromotion.ts` does before it
   * allocates. A caller that iterates these keys instead is reading an order
   * this field never had.
   *
   * These are the exact figures
   * `actions/aggregateRothConversionOwnerAllocation.ts` read, captured at the
   * instant it read them: after the year's forced distributions (Treas. Reg.
   * 1.408A-4 A-6(b) puts the RMD first) and before anything below drains a
   * source. They are pre-drain by definition, so they are not the year's
   * closing balances and never agree with `balances` for a converting account.
   *
   * WHY IT IS PUBLISHED. The optimizer's promotion path has to name whose
   * dollars moved, out of which account, into which — and the owner weights
   * that decide it are a fact about this projection, not about the Plan. A
   * promotion that re-derived them from the Plan's opening balances, or from
   * any other year's, would put a second-source number on a schedule a person
   * is invited to act on. This field is what the ledger saw.
   *
   * THE SET IS EXACTLY `participatesInAggregateRothConversionAllocation`:
   * every owned non-inherited traditional account (employer plans included)
   * and every Roth account of both kinds. A designated Roth account is in it
   * although no conversion may land in one, because it is what tells an owner
   * who holds only that kind apart from an owner who holds no Roth at all.
   * Nothing else is: cash, taxable, equity compensation, HSA, inherited
   * traditional, property and debt are absent because the policy reads none of
   * them.
   *
   * WHY IT MIGHT BE ABSENT, in full. `simulatePlan` publishes it for exactly
   * the years in which the aggregate allocation policy ran, so absence means
   * one of:
   *
   * - the year had a named conversion request, which makes the named executor
   *   authoritative and forces the aggregate mode to `none`;
   * - the Plan's conversion strategy is `mode: 'none'`;
   * - nobody in the household was alive in the year;
   * - a `fillToTarget` strategy whose window does not cover the year;
   * - a `fillToTarget` sizing that produced nothing to convert — an invalid
   *   bracket target, non-actionable ACA evidence, a safety-net floor trim, or
   *   simply no headroom — or a `manual`/`optimized` schedule with no entry for
   *   the year; in every one of those the sized household amount failed the
   *   `> AGGREGATE_ROTH_CONVERSION_EPSILON_PLAN_DOLLARS` test
   *   (`projection/moneyTolerance.ts`) and the policy was never called;
   * - the `YearResult` was constructed by an external consumer rather than by
   *   `simulatePlan`, which is what the optionality is for.
   *
   * Presence says the policy was asked, and nothing more. It does not say the
   * household converted: the policy may have refused it for want of any Roth
   * IRA, or trimmed an owner who has none, and the year then publishes this
   * snapshot beside a `rothConversion` of zero.
   *
   * The amount it was asked FOR is the sibling field
   * `aggregateRothConversionAllocationDesired`, published from the same call.
   */
  aggregateRothConversionAllocationBalances?: Readonly<Record<string, number>>
  /**
   * The household conversion amount the aggregate allocation policy was asked
   * for this year, in Plan dollars, BEFORE the policy trimmed any owner.
   *
   * WHY IT IS PUBLISHED SEPARATELY FROM `rothConversion`. `rothConversion` is
   * what the ledger moved, which for a household with an owner who holds no
   * Roth IRA is strictly less than the figure the policy was handed: that
   * owner's slice is dropped, and the difference never converts. A promotion
   * path that re-allocated the executed total would slice the surviving
   * owners' figure across the whole household a second time and trim the same
   * absent owner again, converting less than the ledger did for no reason
   * anyone chose. This field is the figure the ledger's own allocation
   * answers, so re-running the policy on it reproduces that allocation exactly.
   *
   * It is the amount AFTER the sizing pass and after the safety-net floor trim
   * — both decide how much the household is asking to convert — and BEFORE the
   * identity trim, which decides how much of that request can lawfully land.
   *
   * PUBLISHED IN EXACTLY THE YEARS
   * `aggregateRothConversionAllocationBalances` is, at the same instant and
   * from the same call: presence on one is presence on the other, and every
   * cause of absence listed on that field is a cause of absence here. Two
   * fields rather than one nested object because the balances are a map and
   * this is a scalar, and each is read on its own.
   *
   * Presence says the policy was asked for this much. It does not say the
   * household converted it.
   */
  aggregateRothConversionAllocationDesired?: number
  /**
   * Projection-only raw source capture for legacy retirement-account
   * mutations. A later replay consumer owns journal validation, structural
   * identity derivation, and sealing; this field changes no legacy movement.
   * `simulatePlan` always publishes it, while optionality preserves source
   * compatibility for external consumers that construct `YearResult` values.
   */
  retirementRuntimeSource?:
    Readonly<SimulatorAnnualRetirementRuntimeSource>
  /**
   * Raw owned non-Roth IRA balance applications observed at their live ledger
   * mutation sites. Additive only; no validation, identity, or sealing has run.
   */
  retirementRuntimeApplicationSource?:
    Readonly<SimulatorAnnualRetirementRuntimeApplicationSource>
  /**
   * Projection-only raw post-growth balances for every complete owner-wide
   * owned non-Roth IRA pool. This additive source does not affect simulation
   * economics and is not itself a validated or sealed annual observation.
   * `simulatePlan` always publishes it, while optionality preserves source
   * compatibility for external consumers that construct `YearResult` values.
   */
  ownedNonRothIraPostGrowthSource?:
    Readonly<SimulatorAnnualOwnedNonRothIraPostGrowthSource>
  /**
   * Present only for a private annual-pass attempt whose complete contiguous
   * replay exactly matched the basis character used by simulator economics.
   * A blocked or rolled-back replay is represented by absence, never by an
   * empty substitute. A year without a settlement attempt is also absent.
   */
  ownedNonRothIraAnnualReplay?:
    Readonly<SimulatorCommittedOwnedNonRothIraAnnualReplay>
  /**
   * Exact-cent ordinary-executor evidence. Named conversions publish through
   * `rothConversionActionExecution` instead of this legacy mixed-kind result.
   */
  retirementActionExecution?: ExecuteOrdinaryWithdrawalsResult
  /**
   * Canonical identity-bearing publication across annual action executors.
   * Present when the ordinary executor result is publication-eligible: either
   * clean execution evidence or conflict-only schedule diagnostics. Omitted for
   * legacy-only action-year-mismatch or duplicate-action-ID schedule issues,
   * which remain on `retirementActionExecution`. Executor-specific artifacts
   * remain on their dedicated result fields.
   */
  retirementActionPublication?: AnnualRetirementActionPublication
  /**
   * The year's conversion-linked withdrawal groups, executed.
   *
   * Present only in a year that declares at least one linked group, because a
   * year with none has nothing to say about them and an empty result would be
   * indistinguishable from a year whose groups were all evaluated to nothing.
   *
   * Nothing here moves a dollar, and the type says so: every group carries
   * `movement: 'none'` and the result carries `status: 'refused'`. What it
   * carries that the publication's records cannot is the merged schedule the
   * group's two legs would occupy, and — when the funding evaluation was
   * refused rather than made — which of its inputs was missing.
   */
  conversionLinkedWithdrawalGroupExecution?:
    Readonly<ExecuteConversionLinkedWithdrawalGroupsResult>
  /**
   * Request-keyed named Roth-conversion movement evidence. A non-actionable
   * result is published when annual basis, RMD-reserve, or funding proof is
   * unavailable; absence means no named conversion request existed this year.
   */
  rothConversionActionExecution?: ExecuteRothConversionsResult
  /**
   * Planning-prerequisite evidence for the named QCD requests this year that
   * the QCD executor published: the donor's exact age 70½ threshold date, the
   * resolved source and copied charity designation, and the annual stages that
   * remain unestablished. It establishes what is proven before any gift moves,
   * never that one moved or became actionable.
   *
   * Neither absence nor a short array proves what the year requested. A single
   * QCD is omitted when it shares an execution slot with a non-QCD action and
   * so stayed with the ordinary-withdrawal executor — and a year whose every
   * QCD is routed away like that has no field at all. The whole field is also
   * absent when the prerequisite batch failed closed on malformed input or a
   * legacy diagnostics-only year published no executor sources at all.
   * `retirementActionPublication` remains the authority on which requests were
   * published and by which executor, and this field is never present without
   * it.
   */
  qcdActionPrerequisites?:
    readonly Readonly<AnnualQcdExecutionPrerequisiteEvidence>[]
  /**
   * Request-keyed named charitable-distribution movement evidence, and the sole
   * authority on whether a gift moved. A committed result carries each gift's
   * executed cents, its execution date and sequence, and the complete post-pass
   * derived facts behind them; a staged result carries the issue that stopped
   * the year and no derived facts at all. Absence means no named QCD reached
   * its own executor this year.
   *
   * It never replaces `qcdActionPrerequisites`, which keeps publishing what was
   * proven before any gift moved. The two are always present together.
   */
  qcdActionExecution?: ExecuteAnnualQcdsResult
  /** Early-withdrawal penalties plus IRC §4974 RMD-shortfall excise; not in `tax`. */
  penalties: number
  /**
   * MAGI realized this year: `max(0, ordinary income realized + realized
   * gains + qualified dividends + taxable Social Security + tax-exempt
   * interest)`, where the ordinary-income term is already floored at zero (it
   * is ordinary income after the capital-loss carryforward), so a capital-loss
   * deduction with nothing else realized is the only way the sum goes negative. It is the IRMAA base two years later (the premium year reads
   * the ledger's `year − 2` value, or `year − 1` when an SSA-44 life-changing
   * event makes that lower; the first two projection years fall back to the
   * plan's `historicalAnnualMagiByYear[year]` or its `recentAnnualMagi`) and
   * the ACA credit base in its own year. Untaxed Social Security and foreign
   * income are not added back separately; foreign income enters only through
   * the taxable-Social-Security provisional income.
   */
  magi: number
  /** Present only in years with a credit-enabled Marketplace premium. */
  aca?: YearAcaResult
  /** Medicare premiums charged this year (Part B incl. IRMAA + Part D surcharge, all covered people; excludes the user's "extras"). */
  medicarePremiums: number
  /** IRMAA-only portion of medicarePremiums (Part B and Part D surcharges above standard Part B). */
  irmaaSurcharge: number
  /** IRMAA tier the year's Medicare premiums were priced at (0 = standard premium; 1–5 = surcharge tiers). */
  irmaaTier: number
  /**
   * MAGI figure the year's IRMAA tier decision actually read (SSA-44 / two-year
   * lookback), not the current-year MAGI on `magi`. `simulatePlan` always
   * publishes it; optionality preserves compatibility for external consumers
   * that construct partial `YearResult` fixtures. Absence is evidence-absent —
   * never approximate the lookback from `magi`.
   */
  irmaaLookbackMagi?: number
  /**
   * Which arm of the MAGI fallback chain
   * (`magiHistory` → `historicalAnnualMagiByYear` → `recentAnnualMagi`)
   * supplied the SELECTED lookback figure on `irmaaLookbackMagi`.
   * `'planFallback'` is the coarse `recentAnnualMagi` stand-in (often 0) — not
   * evidence for implementation claims. Published beside `irmaaLookbackMagi`
   * whenever that field is; absence is evidence-absent.
   */
  irmaaLookbackMagiSource?: 'projected' | 'historicalInput' | 'planFallback'
  /**
   * Calendar year whose MAGI was selected for `irmaaLookbackMagi`. Under SSA-44
   * `min(year-2, year-1)`, this is the year of the minimum (ties keep year-2).
   * Published beside `irmaaLookbackMagi` whenever that field is; absence is
   * evidence-absent.
   */
  irmaaLookbackMagiYear?: number
  /**
   * MAGI boundary the household would have to stay under to avoid the NEXT
   * surcharge tier, priced by the simulator with its own inflation path and
   * IRMAA filing status (POMS HI 01101.020 QSS-on-single mapping). `null` when
   * no alive person had Medicare months this year (pre-enrollment — do not
   * treat as a live boundary) OR at the frozen top tier. Gate is Medicare
   * activity, not `irmaaTier === 0` (a low-MAGI enrollee still gets distance
   * to the first surcharge). `simulatePlan` always publishes it; optionality
   * preserves compatibility for external consumers that construct partial
   * `YearResult` fixtures. Absence (`undefined`) is evidence-absent — never
   * reconstruct the threshold from `inflationScale` or pack tables.
   */
  irmaaNextTierThreshold?: number | null
  /**
   * Advisory recomputation for planning surfaces: the exact `TaxYearInput`
   * handed to `computeFederalTax` for the gain-harvesting headroom probe, and
   * the `FederalTaxDetail` it returned. `detail.totalTax` is NOT the year's
   * settled liability (`tax` is — the funding solves can differ). Consumers
   * must treat absence as evidence-absent, never approximate. `simulatePlan`
   * always publishes it; optionality preserves compatibility for external
   * consumers that construct partial `YearResult` fixtures.
   */
  advisoryFederalTax?: Readonly<{ input: TaxYearInput; detail: FederalTaxDetail }>
  /** Federal alternative minimum tax included in `tax` when the planning-grade AMT screen binds. */
  amt: number
  /**
   * Additional long-term gains realizable this year still taxed at 0%
   * (gain-harvesting advisory): 0 when taxable income with no extra gains
   * already reaches the 15% long-term-gains threshold
   * (pack.capitalGains.rate15StartsAbove for the filing status); otherwise the
   * largest extra gain, by bisection to $0.01, that keeps max(0, ordinary
   * income excluding Social Security + gains + qualified dividends + the extra
   * gain + the resulting taxable Social Security − deduction) at or under that
   * threshold. Without benefits that is threshold − taxable income. The
   * threshold is the year's: the published figure in a year with its own tax
   * figures, and in a later year the latest published figure indexed to that
   * year by the plan's general inflation, as the brackets and the deduction
   * are (a single filer at 2.5%: 49,450 in 2026, 50,686.25 in 2027).
   *
   * It is room in the 0% band, not room at no tax: it ignores the capital-loss
   * carryforward (the extra gain is not netted through it, and a gain that
   * uses up the $3,000 loss deduction is not priced), and benefits made
   * taxable by the gain are counted in taxable income but not priced as the
   * ordinary income they are. The largest gain that raises federal tax by $0
   * is projection/yearFigures.ts#taxFreeGainsRoom.
   */
  ltcgZeroHeadroom: number
  /** Benefits withheld by the retirement earnings test (working early claimants). */
  ssEarningsTestWithheld: number
  /**
   * SSDI paid this year (included in `incomes.socialSecurity`; 0 when disability
   * is off): the disability months only. In the year that holds the month full
   * retirement age is attained, the months from it on are the converted old-age
   * benefit and are not counted here, nor is any later year.
   */
  ssdiPaid: number
  /**
   * Total tax for the year at the accepted funding fixed point: the composed
   * calculator's amount, which is the federal total (regular income tax + AMT
   * + NIIT) plus the state calculator's amount plus any further calculator
   * the caller composes. Penalties are not in it (see `penalties`).
   */
  tax: number
  /** Accepted dated election routing, shared by live execution and replay. */
  spousalElectionAtYearEnd?: readonly { accountId: string; status: string; ownerTreatment?: boolean; evaluationContext?: string; simulationId?: string; missingFacts?: readonly string[] }[]
  spousalOwnerTreatment?: readonly { accountId: string; ownerTreatment: boolean }[]
  hecmComputation?: { status: 'complete' | 'incomplete'; issues: readonly string[] }
  /**
   * Optional exactness channel for the year's composed tax computation.
   * When present, `tax` equals `taxComputation.amount`. Incomplete status
   * means fail-closed established facts — not an exact ranking signal.
   * Absence preserves fixture compatibility and legacy numeric-only calculators.
   */
  taxComputation?: TaxComputationResult
  /**
   * Exact TaxYearInput accepted by the year's funding fixed-point evaluation.
   * Relocation and counterfactual drivers must commit this input rather than
   * inferring from the last tax-calculator probe call.
   */
  acceptedTaxInput?: TaxYearInput
  withdrawals: YearWithdrawals
  /**
   * Signed capital gain-or-loss realized this year: the gain embedded in
   * taxable withdrawals + the gain from rebalancing sales + the gain from
   * named retirement-action executions, summed in that order.
   */
  realizedGains: number
  /** Taxable account interest + dividends generated this year. */
  taxableYield: number
  /** Tax-exempt interest characterized for this year's program bases: in a known ACA contract year, the greater of the attested household total and the plan-generated subset; otherwise the account-generated total. */
  taxExemptInterest: number
  /** Capital-loss carryforward applied against this year's realized gains. */
  capitalLossUsedAgainstGains: number
  /** Capital-loss carryforward applied against ordinary income (≤ annual limit). */
  capitalLossUsedAgainstOrdinary: number
  /** Capital-loss carryforward balance carried into next year. */
  capitalLossCarryforwardRemaining: number
  /**
   * Surplus cash flow invested: `max(0, cash inflows − expenses.total −
   * contributions − tax − penalties)` at the accepted funding fixed point,
   * deposited to the lowest-id cash account, else the lowest-id taxable
   * account (whose cost basis grows by the same amount), else tracked as
   * unassigned cash with a warning. No cap.
   */
  surplusInvested: number
  /**
   * Spending the portfolio could not cover this year: the funding shortfall
   * that remains after every withdrawal and any HECM backstop draw, in nominal
   * dollars (0 when the year was fully funded). depletionYear is the first
   * year this exceeds ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS.
   */
  shortfall: number
  /**
   * Required-floor spending the portfolio could not cover this year — the
   * serious failure signal (a portfolio shortfall is charged to the
   * discretionary layer first and only reaches the floor once it is exhausted).
   * Nominal dollars of the year.
   */
  requiredShortfall: number
  /**
   * Target-lifestyle miss this year: a guardrail's deliberate discretionary cut
   * plus any portfolio shortfall that ate into funded discretionary spending.
   * Not the same as running out of money for essentials (see requiredShortfall).
   * Nominal dollars of the year.
   */
  targetShortfall: number
  /** Ideal spending not funded this year, in nominal dollars of the year. */
  idealShortfall: number
  /** Excess/opportunistic spending not funded this year, in nominal dollars of the year. */
  excessShortfall: number
  /** Guardrail action taken this year under a withdrawal-rate policy ('hold' when inactive). */
  guardrailAction: 'hold' | 'cut' | 'raise'
  /**
   * Flexible one-time-goal outcomes this year; all six are 0 when no guardrail
   * policy is active (every goal then funds in its target year). The scheduler
   * visits goals by classification rank (required, target, ideal, excess), then
   * priority, then plan order. A `fixed` goal funds unconditionally in its
   * target year. A movable or skippable goal is funded when the remaining
   * flexible-goal budget covers its inflated amount, partially funded (for the
   * budget) when partial funding is allowed and the budget clears its minimum
   * funding share, otherwise deferred to the next year until `latestYear`,
   * where it is skipped for good and its amount is added to the layer totals
   * as intended spending that never happened. fundedAmount sums what funded
   * and partially funded goals paid; unfundedAmount sums the unpaid remainder
   * of partial fundings and the full amount of skipped goals; deferred goals
   * count only in `deferred`. The budget the ledger hands the scheduler is 0
   * whenever the guardrail is cutting (a movable or skippable goal then
   * defers, or skips at `latestYear`); in a non-cutting year it is the
   * remaining upside budget when goals may be pulled forward (a raise, or a
   * multiplier above 1) and otherwise unlimited, so a partial funding can
   * arise only in a pull-forward year. The budget constrains a goal only when
   * it is funded before its target year (pulled forward) or the year is
   * cutting; a movable or skippable goal in or after its target year in a
   * non-cutting year funds in full, and a skip at latestYear therefore
   * happens only in a cutting year. A movable or skippable goal enters the
   * schedule in its target year, or from its earliest year when goals may be
   * pulled forward, and leaves it after latestYear; a goal not in the
   * schedule has no outcome that year. Nominal dollars of the year.
   */
  flexibleGoals: {
    funded: number
    partiallyFunded: number
    deferred: number
    skipped: number
    fundedAmount: number
    unfundedAmount: number
  }
  /**
   * End-of-year balance per id (after flows and growth), one map for four
   * channels written in this order, a later channel overwriting an equal id:
   * investable accounts (post-growth, post-flow), then property values by
   * property id, then debt balances by debt id, then permanent-life cash
   * values by policy id. Each entry is its channel's own full-year figure.
   * An investable account held in several plan rows under one id is one
   * logical account: its entry is the one aggregate value of all its rows,
   * so a consumer summing by account adds it once per id, not once per row
   * (projection/yearFigures.ts#balancesByCategory).
   */
  balances: Record<string, number>
  /**
   * Sum of every investable account balance at year end (cash, taxable,
   * equity compensation, traditional, Roth and HSA accounts) plus unassigned
   * cash. Unassigned cash is nonzero only when a surplus deposit finds no
   * cash or taxable account to land in (it is then held at 0% growth and a
   * warning is added); a plan with either account type publishes 0 there.
   * Property, debts, insurance cash value and the TIPS ladder are not in
   * it; `netWorth` adds them.
   */
  investableTotal: number
  /** Permanent-life cash value at year end (an asset, but held out of withdrawals). */
  insuranceCashValue: number
  /**
   * Remaining TIPS-ladder principal at year end (nominal book value: unmatured
   * face × inflation to date, ignoring rate moves). A dedicated asset held out
   * of withdrawals — counted in netWorth, not investableTotal. 0 without ladders.
   * Per ladder: Σ face over rungs with maturityOffset > offset, × the ladder's
   * funding scale (1 when fully funded) × the cumulative inflation factor from
   * the start year; offset = year − anchor year (0 in the purchase year), and
   * once no one is alive the offset freezes at the last living year so the
   * face stops shrinking.
   */
  ladderValue: number
  /** Income-tax-free life death benefit paid into the estate/beneficiary this year. */
  deathBenefit: number
  /**
   * Tax-free HECM line-of-credit loan proceeds drawn this year (0 without a
   * HECM): the coordinated draw the ACA/tax funding solve accepted under the
   * plan's draw policy, plus the backstop draw any open line makes against a
   * true portfolio shortfall regardless of policy.
   */
  hecmDraw: number
  /** Total HECM loan balance at year end, before the non-recourse floor (0 without a HECM). */
  hecmLoanBalance: number
  /**
   * investableTotal + property + insuranceCashValue + ladderValue − debt −
   * HECM loans (each capped at its home's value: non-recourse).
   */
  netWorth: number
  /**
   * Nominal dollars the portfolio must supply this year: total expenses plus
   * tax plus penalties, less total incomes, floored at zero —
   * `max(0, expenses.total + tax + penalties − incomes.total)`.
   *
   * Published so no consumer restates the formula. A year whose incomes cover
   * every outflow needs nothing from the portfolio and publishes 0; the floor
   * makes this a *need* and never a surplus (surplus is `surplusInvested`).
   * It is what the year required, not what the portfolio managed to supply —
   * a year that could not fund it still publishes the need and records the
   * gap in `shortfall`. Nominal, like every other dollar on this row.
   */
  netPortfolioNeed: number
  /**
   * Surplus cash held outside every modeled account at year end, because a
   * surplus found no cash or taxable account to land in (the ledger warns and
   * holds it at 0% growth). It is inside `investableTotal` and in no account's
   * entry in `balances`, so a chart that stacks balances by account type is
   * short of `investableTotal` by exactly this. 0 in a plan with a cash or
   * taxable account. Nominal dollars at year end. `simulatePlan` always
   * publishes it; optionality preserves compatibility for external consumers
   * that construct partial `YearResult` fixtures, and absence is
   * evidence-absent, never 0.
   */
  unassignedCash?: number
}

/**
 * One window year of the analysis-only bracket-fill lever
 * (`SimulateOptions.additionalBracketFill`): the plan's own aggregate
 * conversion target and the fill to the top of the bracket, both sized on the
 * same state of the year, which of the two the year selected, and what the
 * ledger said when it converted less than the selected target asked.
 */
export interface AdditionalBracketFillYear {
  year: number
  /** The plan's own aggregate conversion target for the year (plan dollars; 0 outside its window or with no strategy). */
  ownTargetPlanDollars: number
  /** The conversion that brings taxable income to the top of the bracket, capped at the convertible balance (plan dollars). */
  fillTargetPlanDollars: number
  /** The convertible traditional balance both targets were sized on (plan dollars). */
  convertiblePlanDollars: number
  /** 'fill' when the fill was larger than the plan's own target and replaced it for the year; otherwise 'own'. */
  selected: 'own' | 'fill'
  /** A named conversion action suppressed the aggregate strategy this year, so neither target converts. */
  suppressedByNamedConversions: boolean
  /**
   * The messages the fill's own sizing raised (a trim to keep the conversion's
   * tax payable above the taxable safety-net floor, a target the year's pack
   * cannot size); empty when it raised none. When the fill is selected these
   * are also the projection's warnings.
   */
  fillNotes: readonly string[]
  /**
   * The messages the ledger raised this year when the conversion it executed
   * fell short of the selected target (no Roth account for an owner's share to
   * land in, an employer balance not yet distributable, a traditional balance
   * short of the request); empty when it raised none. They are also the
   * projection's warnings, which name each message once for the whole run.
   */
  ledgerNotes: readonly string[]
}

/** The sizing half of #AdditionalBracketFillYear, before the year executes (the target coordinator's result). */
export type AdditionalBracketFillTarget = Omit<AdditionalBracketFillYear, 'ledgerNotes'>

export interface ProjectionResult {
  /** The first projected calendar year; its inflation factor is exactly 1, so it is the year of "today's dollars". */
  startYear: number
  /** The last projected calendar year, inclusive: the year the ending figures are in. */
  endYear: number
  years: YearResult[]
  /**
   * First year whose funding shortfall after any HECM backstop draw exceeds
   * ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS (half a cent, the ledger's own
   * residual budget), else null. A residual at or below that budget is not
   * depletion.
   */
  depletionYear: number | null
  /** The last year row's `investableTotal` (0 when the projection has no rows), nominal dollars of endYear. */
  endingInvestable: number
  /** The last year row's `netWorth` (0 when the projection has no rows), nominal dollars of endYear. */
  endingNetWorth: number
  /**
   * Remaining nondeductible (after-tax) traditional-IRA basis at the horizon,
   * capped per owner at their ending aggregated-IRA balance. This is after-tax
   * money an heir inherits tax-free (they file a separate Form 8606), so the
   * after-tax estate metric excludes it from the traditional heir tax. 0 when
   * no IRA carries nondeductible basis.
   */
  endingNondeductibleIraBasis: number
  /** Modeling caveats hit during this run (e.g. SS stream without a PIA). */
  warnings: string[]
  /**
   * Present only when the run was given `SimulateOptions.additionalBracketFill`:
   * one row per committed year of its window, in year order.
   */
  additionalBracketFill?: AdditionalBracketFillYear[]
}
