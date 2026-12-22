/**
 * Federal income tax (planning-grade). This is the real calculator callers
 * inject; the flat-rate double at `testing/flatTax.ts` is a test fixture, not a
 * predecessor still awaiting replacement.
 *
 * Computation order per year:
 *   1. Taxable Social Security via provisional income (unindexed thresholds)
 *   2. AGI = ordinary + capital gains + taxable SS. Tax-exempt interest and
 *      income excluded under the §911/§931/§933 foreign and possessions
 *      exclusions affect §86 provisional income without becoming ordinary
 *      income or entering AGI directly. `foreignExclusionAddback` is the broad
 *      amount for §86, §151(d)(5)(C)(iii)(II) senior MAGI, and zero-rate LTCG
 *      headroom; optional `niitSection911A1NetAddback` is the narrow §1411(d)
 *      amount for the NIIT threshold leg, defaulting to the broad value when
 *      omitted.
 *   3. Deductions: assemble an itemized candidate (SALT capped at the
 *      §164(b)(7) limitation after its high-MAGI phasedown + mortgage
 *      interest + charitable after the §170 floor), apply the §68 overall
 *      limitation, then elect to itemize only when that reduced itemized total
 *      exceeds the standard deduction (with age-65 additions) plus the §170(p)
 *      nonitemizer charitable deduction a nonitemizer would also subtract
 *      (§63(b)(4)); the OBBBA senior deduction rides on top of whichever base
 *      wins (2025–2028, per-person 6%-of-MAGI phase-out)
 *   4. Ordinary brackets on non-preferential taxable income
 *   5. LTCG/qualified-dividend stacking at 0/15/20% on top of ordinary
 *   6. NIIT 3.8% of the lesser of net investment income or the nonnegative
 *      MAGI excess over the (unindexed) threshold
 *   7. Planning-grade AMT screen: modeled add-backs/preference items (the §63(c)
 *      standard deduction or itemized SALT, plus the §151 senior deduction on
 *      either branch per §56(b)(1)(D)), AMT exemption/phaseout, and
 *      preferential-rate-aware tentative minimum tax.
 *
 * Figures are read from the year's parameter pack, with the exact 2026 §170
 * floor, §170(p) nonitemizer cap, §170(b)(1)(G)(i) cash-percentage rate and §68
 * threshold/rate facts supplied by their authoritative carrier.
 * For a year no pack has been published, the caller supplies `inflationScale`
 * and the annually indexed figures -- rate brackets, standard deduction and
 * age-65 addition, capital-gain breakpoints, AMT exemption/phase-out/28%
 * threshold -- are carried forward with it (`indexFederalTaxPack`). The
 * unindexed ones are not:
 * the section 86 provisional-income tiers and the section 1411 NIIT thresholds
 * stay put by design, which is why more of a benefit becomes taxable and more
 * income meets NIIT as a plan runs on.
 *
 * Out of scope here (see DOCS/features/taxes.md): credits, full Form 6251
 * adjustments, the rest of Schedule A, early-withdrawal penalties
 * (projection-level), IRMAA (expense-side), state.
 *
 * @see DOCS/domain/domain-rules-reference.md §§1–3
 */

import { indexFederalTaxPack, packForYear, standardDeduction } from '../params/index.js'
import type { FilingStatus, ParameterPack, TaxBracket } from '../params/types.js'
import {
  taxParameterFilingStatus,
  type TaxCalculator,
  type TaxComputationIssue,
  type TaxComputationResult,
  type StateHsaBasisPoolComputationResult,
  type StateNjIraBasisPoolComputationResult,
  type StatePensionBasisPoolComputationResult,
  type TaxYearInput,
} from '../projection/types.js'
import {
  annualCharitableDeductionParameters,
  type AnnualCharitableDeductionParameters2026,
} from './annualCharitableDeductionParameters.js'

export interface FederalTaxDetail {
  year: number
  /** True when this year's figures use a stand-in parameter pack. */
  usesStandInPack: boolean
  taxableSocialSecurity: number
  /** Signed AGI before the return-level zero floor; used by ACA household MAGI assembly. */
  agiBeforeFloor: number
  agi: number
  /** Broad foreign-exclusion addback MAGI (§151 senior deduction and related). */
  magi: number
  /** Narrow §1411(d) net addback MAGI for the NIIT threshold leg only. */
  niitMagi: number
  /**
   * The standard deduction (with age-65 additions) or the reduced itemized
   * total, whichever the household uses, plus the senior deduction. It does
   * not include `section170pDeduction`, which a nonitemizer subtracts beside
   * it, so `taxableIncome` is `agi - deduction - section170pDeduction`
   * (floored at zero). Kept apart because a state that adds back "the federal
   * standard or itemized deduction" (Colorado's (p.7)) names neither 170(p)
   * nor anything else outside 63(c) and 63(d).
   */
  deduction: number
  /**
   * IRC §170(p) nonitemizer charitable deduction (2026 on): the plan's
   * charitable figure, read as cash to a 170(b)(1)(A) organization, up to
   * $1,000 ($2,000 on a joint return) and 60 percent of the contribution
   * base, with no 0.5 percent floor. 0 when the household itemizes.
   */
  section170pDeduction: number
  seniorDeduction: number
  /** True when the itemized total beat the standard deduction this year. */
  itemized: boolean
  /**
   * IRC §68 reduction applied to the itemized *candidate* this year; 0 when it
   * does not bite or the year predates it. Surfaced because `itemized` alone
   * cannot explain a deduction that shrank — without this the ledger shows a
   * smaller number and no reason for it.
   *
   * It is computed before the election, so it is not necessarily a reduction in
   * the deduction actually taken: a nonzero value alongside `itemized: false`
   * means §68 bit the itemized candidate and the standard deduction still won.
   * Only when `itemized` is true did this figure come out of `deduction`.
   */
  section68Limitation: number
  taxableIncome: number
  /** Taxable income taxed at ordinary rates (after preferential carve-out). */
  ordinaryTaxable: number
  /** LTCG + qualified dividends taxed via stacking. */
  preferentialIncome: number
  ordinaryTax: number
  capitalGainsTax: number
  /** AMT add-backs and preference items included in AMTI. */
  amtPreferenceItems: number
  alternativeMinimumTaxableIncome: number
  amtExemption: number
  tentativeMinimumTax: number
  alternativeMinimumTax: number
  niit: number
  totalTax: number
  /** Additional long-term gains realizable this year still taxed at 0% (gain-harvesting headroom). */
  zeroRateLtcgHeadroom: number
}

/**
 * IRC 164(b)(7) schedules the SALT cap explicitly rather than indexing it: it
 * is 40,000 dollars for 2025, 40,400 for 2026, then 101 percent of the prior
 * year through 2029, and it REVERTS to 10,000 dollars for 2030 and after.
 *
 * The reversion is the part that cannot be approximated. Holding the 2026
 * figure flat, or projecting it at general inflation like an indexed limit,
 * overstates the deduction roughly fourfold for every projected year from 2030
 * on -- which for a retiree in a high-tax state is most of the horizon.
 *
 * The near end of the schedule needs the same care. 164(b)(7)(A)(i) names
 * calendar year 2025 exactly, not "2025 and earlier", so the 40,000 figure must
 * not be carried backwards: for the pre-OBBBA years the applicable limitation
 * was 10,000, and 164(b)(6) reaches no further back than taxable years
 * beginning after 2017 -- before that the deduction was uncapped. Spreading
 * 40,000 across those years overstates the cap fourfold, the same error in the
 * same direction as holding 40,400 past 2029.
 */
export function saltCapForYear(pack: ParameterPack, year: number): number {
  if (year <= 2017) return Number.POSITIVE_INFINITY
  if (year <= 2024) return 10_000
  if (year === 2025) return 40_000
  if (year >= 2030) return 10_000
  const stepped = pack.federalTax.saltCap * Math.pow(1.01, Math.max(0, year - pack.year))
  return stepped
}

/**
 * IRC 164(b)(7)(B): for taxable years beginning before 2030, the applicable
 * limitation amount is reduced by 30 percent of modified AGI over the threshold
 * amount, but not below $10,000. The threshold is $500,000 for 2025
 * ((ii)(I)), $505,000 for 2026 ((ii)(II)) and 101 percent of the preceding
 * year's figure for each year after ((ii)(III)); it is one figure for single
 * and joint returns alike (only
 * a separate return halves it, which the projection cannot file). Modified
 * AGI is AGI increased by income excluded under 911, 931 or 933 ((B)(iv)),
 * which is the `magi` computeFederalTax already carries.
 *
 * Like `saltCapForYear`, the 101 percent steps are carried unrounded: the
 * quoted text states no rounding rule.
 *
 * Before 2025 the limitation is $10,000 or uncapped (saltCapForYear) and
 * the reduction did not exist. From 2030 the scheduled limitation is already
 * $10,000, the reduction's own floor, and (B)(i) no longer applies.
 *
 * The (ii)(I) and (II) figures are statutory literals rather than pack data,
 * as are the 10,000 and 40,000 figures in `saltCapForYear`: the statute
 * writes each year's threshold, and only (III)'s 101 percent step continues
 * it, so there is no published annual figure for a pack to carry.
 */
export function saltLimitationAfterMagiPhasedown(
  pack: ParameterPack,
  year: number,
  magi: number,
): number {
  const scheduled = saltCapForYear(pack, year)
  if (year < 2025 || year >= 2030) return scheduled
  const threshold = year === 2025 ? 500_000 : 505_000 * Math.pow(1.01, year - 2026)
  // 30 percent as 3/10, multiplied before dividing.
  const reduction = (3 * Math.max(0, magi - threshold)) / 10
  return Math.max(10_000, scheduled - reduction)
}

/**
 * Itemized-deduction total (SALT capped) from its components, or 0 when none.
 *
 * The cap comes from `saltLimitationAfterMagiPhasedown` rather than straight
 * off the pack: for most years the statutory schedule decides it outright, the
 * pack figure is only the base the 2026-2029 steps compound from, and high
 * modified AGI reduces it toward $10,000.
 */
function itemizedTotal(
  saltLimitation: number,
  items: TaxYearInput['itemizedDeductions'],
  year: number,
  contributionBase: number,
  parameters: Readonly<AnnualCharitableDeductionParameters2026> | null,
): number {
  if (!items) return 0
  const salt = Math.min(Math.max(0, items.stateAndLocalTaxes), saltLimitation)
  const charitable = charitableAfterFloor(
    Math.max(0, items.charitable),
    contributionBase,
    year,
    parameters,
  )
  return salt + Math.max(0, items.mortgageInterest) + charitable
}

/**
 * IRC §170(b)(1)(I) floor: a charitable contribution is allowed only to the
 * extent the aggregate exceeds 0.5 percent of the contribution base, which
 * §170(b)(1)(H) defines as adjusted gross income. Added by OBBBA for taxable
 * years beginning after 2025, hence the year gate.
 *
 * Two things this deliberately does not do.
 *
 * It does not apply the §170(b)(1)(I)(i)-(vi) category waterfall, which consumes
 * the floor against the (D) through (A) categories before it reaches (G) cash
 * gifts. `itemizedDeductions.charitable` is one undifferentiated figure, so
 * there are no categories to walk and the whole floor lands on the only line
 * there is. Registered separately rather than hidden here.
 *
 * It does not carry the disallowed amount forward. §170(d)(1)(C)(i) lets
 * floor-disallowed dollars survive only by enlarging an excess that some other
 * carryover rule is already carrying from the same year, so for a household
 * giving below the percentage ceiling — the ordinary retiree — the disallowance
 * is permanent and there is nothing to carry. The ceiling itself is not wired,
 * so no such excess can arise here.
 *
 * The carrier supplies 0.5 percent as an exact integer ratio. Spelling it
 * `0.005 * base` introduces a float intermediate into a figure that feeds an
 * equality comparison against the standard deduction.
 */
function charitableAfterFloor(
  charitable: number,
  contributionBase: number,
  year: number,
  parameters: Readonly<AnnualCharitableDeductionParameters2026> | null,
): number {
  if (year < 2026 || charitable <= 0) return charitable
  // Only 2026 has an authoritative carrier. Later projection years retain the
  // established stand-in computation without asking that carrier to stand in.
  const floor = parameters === null
    ? (Math.max(0, contributionBase) * 5) / 1_000
    : (Math.max(0, contributionBase)
      * Number(parameters.itemizerContributionFloorRate.numerator))
      / Number(parameters.itemizerContributionFloorRate.denominator)
  return Math.max(0, charitable - floor)
}

/**
 * IRC §170(p) nonitemizer charitable deduction, which §63(b)(4) subtracts from
 * AGI beside the standard deduction for an individual who does not elect to
 * itemize. It is the §170 deduction computed as if the only contributions were
 * cash gifts made during the year to a §170(b)(1)(A) organization, capped at
 * $1,000 ($2,000 on a joint return), and computed without regard to
 * §170(b)(1)(G)(ii), (b)(1)(I) and (d)(1): a carryover from an earlier year
 * never feeds it, and the 0.5 percent floor never reduces it. Three different
 * things are left over and must not be conflated. Gifts the dollar cap
 * disallows are lost: the cap is not a carryover rule (170(d)(1)(C)(ii)).
 * Gifts above the 60 percent ceiling may generate a five-year carryover even
 * in a standard-deduction year, a reading registered as unsettled
 * (irc-170-p-standard-deduction-carryover). And this projection carries no
 * charitable carryforward state at all, so it neither creates nor uses one
 * (irc-170-b-1-G-projection-cash-ceiling-not-applied). The
 * (G)(i) ceiling is not on that list, so it still applies: 60 percent of the
 * contribution base (AGI, §170(b)(1)(H)), less contributions taken into
 * account under (A), of which there are none, because (G)(iii)(I) keeps (G)
 * contributions out of (A).
 *
 * `charitable` is one undifferentiated figure, read here as it is on the
 * itemized path (irc-170-b-1-G-projection-cash-ceiling-not-applied): cash to
 * a public charity. For 2026 the cap and the 60 percent rate come from the
 * authoritative carrier. Later years do not ask that carrier to stand in,
 * exactly as the floor and section 68 above do not; they use the same
 * statutory figures written here, which carry no inflation adjustment, so
 * they are not scaled with a stand-in pack and no later pack publishes them.
 * The gift's character (cash, to a 170(b)(1)(A) organization, this year) is
 * an assumption registered as
 * irc-170-p-projection-charitable-figure-character-assumed. Before 2026 the subsection gave
 * nothing for 2022-2025 and only $300 ($600) for 2021, which no projection
 * reaches, so earlier years get none.
 */
function section170pAllowance(
  charitable: number,
  contributionBase: number,
  filingStatus: TaxYearInput['filingStatus'],
  year: number,
  parameters: Readonly<AnnualCharitableDeductionParameters2026> | null,
): number {
  if (year < 2026 || charitable <= 0) return 0
  const cap = parameters === null
    ? (filingStatus === 'marriedFilingJointly' ? 2_000 : 1_000)
    : parameters.nonitemizerDeductionCapByFilingStatusCents[filingStatus] / 100
  const ceiling = parameters === null
    ? (Math.max(0, contributionBase) * 3) / 5
    : (Math.max(0, contributionBase)
      * Number(parameters.cashContributionPercentageLimitRate.numerator))
      / Number(parameters.cashContributionPercentageLimitRate.denominator)
  return Math.min(charitable, cap, ceiling)
}

/**
 * IRC §68 overall limitation on itemized deductions.
 *
 * The base does not depend on the itemized total, and that is the statute's
 * doing rather than a simplification. §68(a)(2) reaches taxable income
 * "(determined without regard to this section and increased by such amount of
 * itemized deductions)". The first parenthetical strips §68's own output from
 * its input; the second adds the itemized deductions back, so they cancel and
 * the base collapses to AGI less the deductions that are not itemized. No fixed
 * point is required here, and none should be introduced — the caller's tax
 * solvers rely on this being a closed form.
 *
 * `qualifiedBusinessIncomeDeduction` is absent from the subtraction because
 * §199A is not modelled anywhere in this engine. That is a genuine zero rather
 * than an omission: there is no QBI figure to subtract.
 *
 * Suspended by TCJA for 2018 through 2025 and replaced — not revived — by
 * OBBBA for 2026 onward, so the year gate is a real statutory boundary. The
 * pre-2018 Pease rule was a different computation (3 percent of excess AGI,
 * capped at 80 percent of deductions, with exempt categories) and is out of
 * scope; a year before 2026 gets no reduction rather than the wrong one.
 */
function section68Reduction(
  pack: ParameterPack,
  filingStatus: TaxYearInput['filingStatus'],
  taxStatus: FilingStatus,
  itemizedBeforeLimitation: number,
  agi: number,
  seniorDeduction: number,
  year: number,
  parameters: Readonly<AnnualCharitableDeductionParameters2026> | null,
): number {
  if (year < 2026 || itemizedBeforeLimitation <= 0) return 0
  let threshold: number
  let numerator: number
  let denominator: number
  if (parameters !== null) {
    threshold = parameters.section68ThresholdByFilingStatusCents[filingStatus] / 100
    numerator = Number(parameters.section68LimitationRate.numerator)
    denominator = Number(parameters.section68LimitationRate.denominator)
  } else {
    const brackets = pack.federalTax.brackets[taxStatus]
    // §68(a)(2) names "the dollar amount at which the 37 percent rate bracket
    // under section 1 begins", so the bracket is found by its rate rather than
    // by being last. If a future stand-in pack ever tops out below 37 percent,
    // its top bracket remains the established honest stand-in.
    const thirtySeven = brackets.find((bracket) => bracket.ratePct === 37)
      ?? brackets[brackets.length - 1]
    if (thirtySeven === undefined) return 0
    threshold = thirtySeven.lowerBound
    numerator = 2
    denominator = 37
  }
  const base = Math.max(0, agi - seniorDeduction - threshold)
  // Multiply by the selected exact-ratio numerator before dividing by its
  // denominator. Evaluating the ratio first can leave a floating intermediate
  // that only rounds back to the right answer by luck. Left unrounded, like
  // every other figure on this path; the exact-cent ledger rounds half-up at
  // the cent and the two agree to within half a cent.
  return (numerator * Math.min(itemizedBeforeLimitation, base)) / denominator
}

/**
 * Room left in the 0% long-term-capital-gains bracket this year: additional
 * preferential income that could be realized and still be taxed at 0%. Gains
 * stack on top of ordinary taxable income, so the 0% layer runs up to the 15%
 * threshold.
 *
 * For retirees on Social Security this is NOT simply `threshold − taxableIncome`:
 * realizing gains raises provisional income, which can make more of the benefit
 * taxable, so taxable income climbs faster than $1 per gain dollar. We solve for
 * the largest additional gain that keeps taxable income at the threshold,
 * modeling that SS phase-in (the dominant interaction). The deduction is held
 * fixed — the second-order senior-deduction MAGI phase-out is not modeled.
 * The one exception is the §170(p) nonitemizer charitable deduction, which a
 * caller passes as `section170pAllowanceAt` (the allowance at a given AGI):
 * its 60 percent-of-AGI ceiling can grow with the gain, so it is recomputed
 * at every candidate rather than held at the starting AGI's figure (single,
 * 2026, no income, a $1,000 cash gift: $66,550 of room, not $65,550). The
 * itemize election itself is still held at the starting year's answer.
 *
 * Nor is it `threshold − taxableIncome` when income is below the deduction:
 * taxable income is floored at 0, and the first gain dollars only use up the
 * unused deduction, so the room is the threshold plus that unused deduction
 * (single, 2026, no benefits: $10,000 of ordinary income leaves $55,550 of
 * room, $0 leaves $65,550).
 * @see DOCS/domain/domain-rules-reference.md §2
 */
export function zeroRateLtcgHeadroom(
  pack: ParameterPack,
  filingStatus: FilingStatus,
  ordinaryExcludingSs: number,
  currentGains: number,
  currentQualifiedDividends: number,
  ssBenefits: number,
  deduction: number,
  taxExemptInterest = 0,
  foreignExclusionAddback = 0,
  section170pAllowanceAt: (agi: number) => number = () => 0,
): number {
  const threshold = pack.capitalGains.rate15StartsAbove[filingStatus]
  const taxableIncomeAt = (extraGains: number): number => {
    const agiExcludingSs = ordinaryExcludingSs + currentGains + currentQualifiedDividends + extraGains
    const taxableSs = taxableSocialSecurity(
      pack,
      filingStatus,
      agiExcludingSs,
      ssBenefits,
      taxExemptInterest,
      foreignExclusionAddback,
    )
    const agi = agiExcludingSs + taxableSs
    return Math.max(0, agi - deduction - section170pAllowanceAt(agi))
  }
  if (taxableIncomeAt(0) >= threshold) return 0
  // Nondecreasing in extraGains (taxable Social Security never falls as AGI
  // rises, and above the zero floor the slope is 1 to 1.85); binary-search the
  // largest gain that keeps taxable income at the threshold. The search keeps
  // taxableIncomeAt(lo) <= threshold and needs a bracket whose upper end
  // reaches it.
  //
  // `threshold` is that upper end whenever taxableIncomeAt(threshold) exceeds
  // the threshold, which holds once income before the gain covers the
  // deduction. It does not when that income is below the deduction: the floor
  // at 0 absorbs the first gain dollars, so the root lies at or above the
  // threshold. The search then runs from the threshold to
  // threshold + deduction − incomeBeforeGain, where taxable income before the
  // floor is threshold + taxable Social Security ≥ threshold, so the root lies
  // inside; and that end is at least the threshold, because
  // taxableIncomeAt(threshold) <= threshold means incomeBeforeGain plus the
  // taxable benefit does not exceed the deduction. A negative income offset
  // (a net capital loss carried in `ordinaryExcludingSs`) widens it by the
  // same amount. The first bracket is unchanged, so every figure it produced
  // while it held the root stays bit-identical. The one boundary it did not:
  // when income before the gain plus the benefit taxable at a gain equal to
  // the threshold exactly equals the deduction, the root is the threshold
  // itself, which the old search returned as about $0.01 under it and this
  // one returns exactly (single, 2026, no benefits: $16,100 of income gives
  // $49,450 rather than about $49,449.99). A §170(p) allowance that grows with
  // AGI keeps the function nondecreasing (it rises at most 0.6 per dollar of
  // AGI) and widens the second bracket by at most its largest value, so the
  // upper end adds that value.
  let lo = 0
  let hi = threshold
  if (taxableIncomeAt(hi) <= threshold) {
    const incomeBeforeGain = ordinaryExcludingSs + currentGains + currentQualifiedDividends
    lo = threshold
    hi = threshold + deduction + section170pAllowanceAt(Number.POSITIVE_INFINITY) - incomeBeforeGain
  }
  for (let i = 0; i < 60 && hi - lo > 0.01; i++) {
    const mid = (lo + hi) / 2
    if (taxableIncomeAt(mid) <= threshold) lo = mid
    else hi = mid
  }
  return lo
}

function bracketTax(brackets: TaxBracket[], taxable: number): number {
  let tax = 0
  for (let i = 0; i < brackets.length; i++) {
    const lower = brackets[i]!.lowerBound
    const upper = i + 1 < brackets.length ? brackets[i + 1]!.lowerBound : Infinity
    if (taxable <= lower) break
    tax += (Math.min(taxable, upper) - lower) * (brackets[i]!.ratePct / 100)
  }
  return tax
}

/**
 * Taxable share of Social Security benefits (IRC §86).
 * Provisional income = AGI excluding SS + tax-exempt interest + excluded
 * foreign earned income + 50% of benefits.
 */
export function taxableSocialSecurity(
  pack: ParameterPack,
  filingStatus: FilingStatus,
  agiExcludingSs: number,
  ssBenefits: number,
  taxExemptInterest = 0,
  foreignExclusionAddback = 0,
): number {
  if (ssBenefits <= 0) return 0
  const t50 = pack.ssBenefitTaxation.tier50Start[filingStatus]
  const t85 = pack.ssBenefitTaxation.tier85Start[filingStatus]
  const provisional =
    agiExcludingSs +
    Math.max(0, taxExemptInterest) +
    Math.max(0, foreignExclusionAddback) +
    0.5 * ssBenefits

  if (provisional <= t50) return 0
  if (provisional <= t85) return Math.min(0.5 * ssBenefits, 0.5 * (provisional - t50))
  const tier1 = Math.min(0.5 * ssBenefits, 0.5 * (t85 - t50))
  return Math.min(0.85 * ssBenefits, 0.85 * (provisional - t85) + tier1)
}

/** OBBBA senior deduction (IRC §151(d)(5)(C)), expiring after `lastApplicableYear`. */
function seniorDeductionAmount(
  pack: ParameterPack,
  year: number,
  filingStatus: FilingStatus,
  peopleAged65Plus: number,
  magi: number,
): number {
  const rule = pack.federalTax.seniorDeduction
  if (!rule || peopleAged65Plus <= 0 || year > rule.lastApplicableYear) return 0
  // §151(d)(5)(C)(i) allows the $6,000 "for each qualified individual", and
  // (iii)(I) reduces "the $6,000 amount in clause (i)" by 6% of modified AGI
  // over the threshold. What the phase-out consumes is therefore the
  // per-individual amount, so the reduction is taken once for each qualified
  // individual and not once against the return's combined total. Schedule 1-A
  // Part V works the same way: line 35 computes the reduced amount once, lines
  // 36a and 36b each enter that reduced amount, and line 37 adds them. A joint
  // return with two spouses 65+ consequently runs out at $250,000 of modified
  // AGI, the same point one qualified individual runs out.
  const phaseOut = Math.max(0, magi - rule.magiPhaseOutStart[filingStatus]) * (rule.phaseOutRatePct / 100)
  return Math.max(0, rule.amountPerPerson - phaseOut) * peopleAged65Plus
}

/** LTCG/QDI stacked on top of ordinary taxable income at 0/15/20%. */
function capitalGainsTaxStacked(
  pack: ParameterPack,
  filingStatus: FilingStatus,
  ordinaryTaxable: number,
  preferentialIncome: number,
): number {
  if (preferentialIncome <= 0) return 0
  const t15 = pack.capitalGains.rate15StartsAbove[filingStatus]
  const t20 = pack.capitalGains.rate20StartsAbove[filingStatus]
  const from = ordinaryTaxable
  const to = ordinaryTaxable + preferentialIncome

  // The layer below t15 is the 0% bracket and contributes no tax.
  const at15 = Math.max(0, Math.min(to, t20) - Math.max(from, t15))
  const at20 = Math.max(0, to - Math.max(from, t20))
  return at15 * 0.15 + at20 * 0.2
}

function amtExemptionAmount(pack: ParameterPack, filingStatus: FilingStatus, amti: number): number {
  const rule = pack.federalTax.amt
  const base = rule.exemption[filingStatus]
  const phaseOut = Math.max(0, amti - rule.exemptionPhaseOutStart[filingStatus]) * (rule.exemptionPhaseOutRatePct / 100)
  return Math.max(0, base - phaseOut)
}

function amtOrdinaryRateTax(pack: ParameterPack, taxableExcess: number): number {
  if (taxableExcess <= 0) return 0
  const rule = pack.federalTax.amt
  const firstLayer = Math.min(taxableExcess, rule.rate28StartsAbove) * (rule.rate26Pct / 100)
  const secondLayer = Math.max(0, taxableExcess - rule.rate28StartsAbove) * (rule.rate28Pct / 100)
  return firstLayer + secondLayer
}

function tentativeMinimumTax(
  pack: ParameterPack,
  filingStatus: FilingStatus,
  taxableExcess: number,
  preferentialIncome: number,
): number {
  if (taxableExcess <= 0) return 0
  const amtPreferentialIncome = Math.min(Math.max(0, preferentialIncome), taxableExcess)
  const ordinaryAmtExcess = taxableExcess - amtPreferentialIncome
  return (
    amtOrdinaryRateTax(pack, ordinaryAmtExcess) +
    capitalGainsTaxStacked(pack, filingStatus, ordinaryAmtExcess, amtPreferentialIncome)
  )
}

/** One year's result of applying a capital-loss carryforward to income. */
export interface CarryforwardNetting {
  /** Ordinary income — unchanged; the deductible loss rides the capital line, not ordinary income. */
  ordinaryAfter: number
  /**
   * Net capital gain after the pool absorbs realized gains and the deductible
   * net loss is taken: positive when gains remain, negative (down to
   * −ordinaryOffsetLimit) when a net loss is deducted. Feeds the tax engine's
   * signed `capitalGains` input.
   */
  netCapitalGain: number
  /** Realized gains the pool absorbed this year. */
  usedAgainstGains: number
  /** Net loss deducted against income this year (≤ the annual limit); reduces AGI. */
  usedAgainstOrdinary: number
  /** Pool carried into next year. */
  remaining: number
}

/**
 * Apply a net capital-loss carryforward and the current signed capital result
 * to one year (IRC §1211(b)/§1212): use the opening pool against current gains,
 * add a current loss to what remains, then deduct up to `ordinaryOffsetLimit`
 * ($3,000) of the available loss as a *negative* figure on the
 * return's capital-gain line that reduces AGI (and so provisional income, taxable
 * SS, and MAGI) regardless of how much other income there is, **not** an offset
 * capped at ordinary income. The rest carries forward indefinitely. Pure — the
 * projection threads the depleting pool year-to-year and feeds the netted figures
 * to BOTH the federal and state calculators, so the AGI cascade falls out. Single
 * pool, no short-/long-term split (a documented planning simplification); the
 * §1212 carryover-worksheet preservation of a deduction "wasted" in a year with
 * no taxable income to absorb it is not modeled (immaterial outside zero-income
 * years). @see DOCS/features/taxes.md
 */
export function applyCapitalLossCarryforward(
  carryforward: number,
  ordinaryIncome: number,
  capitalGains: number,
  ordinaryOffsetLimit: number,
): CarryforwardNetting {
  const openingPool = Math.max(0, carryforward)
  const currentGain = Math.max(0, capitalGains)
  const currentLoss = Math.max(0, -capitalGains)
  const ordinary = Math.max(0, ordinaryIncome)
  const usedAgainstGains = Math.min(openingPool, currentGain)
  const availableLoss = openingPool - usedAgainstGains + currentLoss
  const usedAgainstOrdinary = Math.min(
    availableLoss,
    Math.max(0, ordinaryOffsetLimit),
  )
  const remaining = availableLoss - usedAgainstOrdinary
  return {
    ordinaryAfter: ordinary,
    netCapitalGain:
      currentGain - usedAgainstGains - usedAgainstOrdinary,
    usedAgainstGains,
    usedAgainstOrdinary,
    remaining,
  }
}

export function computeFederalTax(input: TaxYearInput): FederalTaxDetail {
  const { year, filingStatus } = input
  const taxStatus = taxParameterFilingStatus(filingStatus)
  const ordinary = Math.max(0, input.ordinaryIncome)
  // `capitalGains` is signed: after a carryforward absorbs realized gains, the
  // deductible net loss (≤ the annual limit) arrives negative — the 1040 carries
  // it on the capital-gain line, so it reduces AGI / provisional income / taxable
  // SS / MAGI even when there is little or no other income.
  const netCapital = input.capitalGains
  const gains = Math.max(0, netCapital)
  const qualifiedDividends = Math.max(0, input.qualifiedDividends ?? 0)
  const ss = Math.max(0, input.ssBenefits)
  const { pack: publishedPack, isStandIn } = packForYear(year)
  // A stand-in pack carries the figures as published for ITS year. The income
  // arriving here is nominal for `year`, so the annually-indexed thresholds have
  // to be carried forward with it; `indexFederalTaxPack` is a no-op at scale 1
  // and leaves the statutorily unindexed figures alone at any scale.
  const pack = indexFederalTaxPack(publishedPack, input.inflationScale ?? 1)
  const charitableParameters = year === 2026
    ? annualCharitableDeductionParameters(2026)
    : null

  const agiExcludingSs = ordinary + netCapital + qualifiedDividends // a net capital loss can drive this below zero
  const taxableSs = taxableSocialSecurity(
    pack,
    taxStatus,
    agiExcludingSs,
    ss,
    input.taxExemptInterest,
    input.foreignExclusionAddback,
  )
  const agiBeforeFloor = agiExcludingSs + taxableSs
  const agi = Math.max(0, agiBeforeFloor) // return-level floor for tax / MAGI / IRMAA
  // §86(b)(2)(A) provisional income and §151(d)(5)(C)(iii)(II) senior MAGI use
  // the broad foreign-exclusion addback; §1411(d) NIIT threshold MAGI uses the
  // optional narrow net addback when supplied. Omission of the narrow member
  // reuses the broad amount (irc-1411-d-modified-agi-foreign-exclusion-addback).
  // The calculator accepts characterized inputs; it does not determine exclusion
  // eligibility or gross/net certification.
  const broadForeignAddback = Math.max(0, input.foreignExclusionAddback ?? 0)
  const niitForeignAddback = Math.max(
    0,
    input.niitSection911A1NetAddback ?? input.foreignExclusionAddback ?? 0,
  )
  const magi = agi + broadForeignAddback
  const niitMagi = agi + niitForeignAddback

  const senior = seniorDeductionAmount(pack, year, taxStatus, input.peopleAged65Plus, magi)
  // The OBBBA senior deduction applies whether you take the standard deduction or
  // itemize, so it rides on top of whichever base is larger.
  const standardBase = standardDeduction(pack, taxStatus, input.peopleAged65Plus)
  // §170(b)(1)(H) defines the contribution base as adjusted gross income, and
  // the charitable deduction is below the line, so `agi` does not depend on it.
  // §164(b)(7)(B)(iv) modified AGI is the same AGI-plus-§911/931/933 figure
  // as `magi`; the phasedown is the same figure on the itemized path and on
  // the AMT add-back below.
  const saltLimitation = saltLimitationAfterMagiPhasedown(pack, year, magi)
  const itemizedBeforeSection68 = itemizedTotal(
    saltLimitation,
    input.itemizedDeductions,
    year,
    agi,
    charitableParameters,
  )
  // §68(b) applies this "after the application of any other limitation on the
  // allowance of any itemized deduction", so it runs on the assembled total and
  // nothing may be added to that total afterwards. The election below compares
  // the reduced figure, because a household elects between the standard
  // deduction and what it may actually deduct, not what it could have.
  const section68Limitation = section68Reduction(
    pack,
    filingStatus,
    taxStatus,
    itemizedBeforeSection68,
    agi,
    senior,
    year,
    charitableParameters,
  )
  const itemized = itemizedBeforeSection68 - section68Limitation
  // A household that does not itemize subtracts the §170(p) deduction beside
  // the standard deduction (§63(b)(1), (4)), so the election weighs the
  // itemized total against both together. On a tie the standard branch wins,
  // as it did before the allowance existed.
  const nonitemizerCharitable = section170pAllowance(
    Math.max(0, input.itemizedDeductions?.charitable ?? 0),
    agi,
    filingStatus,
    year,
    charitableParameters,
  )
  const useItemized = itemized > standardBase + nonitemizerCharitable
  const deduction = (useItemized ? itemized : standardBase) + senior
  const section170pDeduction = useItemized ? 0 : nonitemizerCharitable

  // Signed before the zero floor: Form 6251 line 1b starts AMTI from AGI less
  // the deductions taken, negative if need be, so a floored regular taxable
  // income cannot swallow a deduction the AMT still allows (the §170(p) one).
  const taxableIncomeBeforeFloor = agi - deduction - section170pDeduction
  const taxableIncome = Math.max(0, taxableIncomeBeforeFloor)
  const preferentialIncome = Math.min(gains + qualifiedDividends, taxableIncome)
  const ordinaryTaxable = taxableIncome - preferentialIncome

  const ordinaryTax = bracketTax(pack.federalTax.brackets[taxStatus], ordinaryTaxable)
  const capitalGainsTax = capitalGainsTaxStacked(pack, taxStatus, ordinaryTaxable, preferentialIncome)

  // Deliberately the pre-§68 SALT figure. §68 reduces the aggregate of itemized
  // deductions and names no component, so "how much SALT survived" has no
  // answer once it applies. Form 6251 line 2a takes Schedule A line 7, which is
  // the SALT deduction before the overall limitation, so the add-back is
  // measured there too. Prorating §68 across components to answer a question
  // the statute does not ask would invent a number.
  const saltPreference = useItemized
    ? Math.min(Math.max(0, input.itemizedDeductions?.stateAndLocalTaxes ?? 0), saltLimitation)
    : 0
  // §56(b)(1)(D) disallows "the standard deduction under section 63(c), the
  // deduction for personal exemptions under section 151, and the deduction
  // under section 642(b)". Only the first of those turns on the election to
  // itemize. The senior deduction is allowed by §151(d)(5)(C), so it is
  // disallowed on either branch — Form 6251 line 1a removes Schedule 1-A line
  // 37 (the senior deduction alone, not the rest of that schedule) from total
  // deductions with no itemized-or-standard condition attached. The §170(p)
  // deduction is none of the three, so it stays deducted in AMTI.
  const disallowedDeductionAddback = (useItemized ? 0 : standardBase) + senior
  const amtPreferenceItems = Math.max(0, input.amtPreferenceItems ?? 0) + saltPreference + disallowedDeductionAddback
  const alternativeMinimumTaxableIncome = Math.max(0, taxableIncomeBeforeFloor + amtPreferenceItems)
  const amtExemption = amtExemptionAmount(pack, taxStatus, alternativeMinimumTaxableIncome)
  const amtTaxableExcess = Math.max(0, alternativeMinimumTaxableIncome - amtExemption)
  const tmt = tentativeMinimumTax(pack, taxStatus, amtTaxableExcess, gains + qualifiedDividends)
  const regularIncomeTax = ordinaryTax + capitalGainsTax
  const alternativeMinimumTax = Math.max(0, tmt - regularIncomeTax)

  const investmentIncome =
    gains + qualifiedDividends + Math.max(0, input.taxableInterestIncome ?? 0) + Math.max(0, input.ordinaryDividends ?? 0)
  const niitBase = Math.min(investmentIncome, Math.max(0, niitMagi - pack.niit.magiThreshold[taxStatus]))
  const niit = niitBase * (pack.niit.ratePct / 100)

  return {
    year,
    usesStandInPack: isStandIn,
    taxableSocialSecurity: taxableSs,
    agiBeforeFloor,
    agi,
    magi,
    niitMagi,
    deduction,
    section170pDeduction,
    seniorDeduction: senior,
    itemized: useItemized,
    section68Limitation,
    taxableIncome,
    ordinaryTaxable,
    preferentialIncome,
    ordinaryTax,
    capitalGainsTax,
    amtPreferenceItems,
    alternativeMinimumTaxableIncome,
    amtExemption,
    tentativeMinimumTax: tmt,
    alternativeMinimumTax,
    niit,
    totalTax: regularIncomeTax + alternativeMinimumTax + niit,
    zeroRateLtcgHeadroom: zeroRateLtcgHeadroom(
      pack,
      taxStatus,
      ordinary + Math.min(0, netCapital),
      gains,
      qualifiedDividends,
      ss,
      deduction,
      input.taxExemptInterest,
      input.foreignExclusionAddback,
      useItemized
        ? () => 0
        : (contributionBase) => section170pAllowance(
          Math.max(0, input.itemizedDeductions?.charitable ?? 0),
          contributionBase,
          filingStatus,
          year,
          charitableParameters,
        ),
    ),
  }
}

interface BuiltinFederalCalculatorBinding {
  originalCompute: TaxCalculator['compute']
  originalComputeResult?: TaxCalculator['computeResult']
}

/** Tracks factory-built federal calculators without retaining caller overrides. */
const builtinFederalCalculatorRegistry = new WeakMap<TaxCalculator, BuiltinFederalCalculatorBinding>()

function isUnmodifiedBuiltinFederalCalculator(calculator: TaxCalculator): boolean {
  const binding = builtinFederalCalculatorRegistry.get(calculator)
  if (binding === undefined) return false
  return (
    calculator.compute === binding.originalCompute &&
    calculator.computeResult === binding.originalComputeResult
  )
}

function deriveFederalEnrichment(input: TaxYearInput): {
  enriched: TaxYearInput
  federal: FederalTaxDetail
} {
  const federal = computeFederalTax(input)
  return {
    federal,
    enriched: {
      ...input,
      stateHouseholdFacts: {
        ...input.stateHouseholdFacts,
        federalAgi: federal.agi,
        federalDeductionUsed: federal.deduction,
        federalTaxableIncome: federal.taxableIncome,
        federalSeniorDeduction: federal.seniorDeduction,
        federallyIncludedSocialSecurity: federal.taxableSocialSecurity,
      },
    },
  }
}

function builtinFederalComputationResult(federal: FederalTaxDetail): TaxComputationResult {
  return {
    amount: federal.totalTax,
    status: 'complete',
    issues: [],
  }
}

/** Federal engine behind the projection's pluggable interface. */
export function createFederalTaxCalculator(): TaxCalculator {
  const compute: TaxCalculator['compute'] = (input) => computeFederalTax(input).totalTax
  const calculator: TaxCalculator = { compute }
  builtinFederalCalculatorRegistry.set(calculator, {
    originalCompute: compute,
    originalComputeResult: undefined,
  })
  return calculator
}

/**
 * Sums every calculator's amount over one shared federally enriched input: an
 * unmodified built-in federal calculator contributes that shared derivation's
 * federal total rather than recomputing it, and every other calculator
 * computes on the enriched input. Penalties are never a member of the sum.
 */
export function combineTaxCalculators(...calculators: TaxCalculator[]): TaxCalculator {
  return {
    compute: (input) => {
      const { enriched, federal } = deriveFederalEnrichment(input)
      return calculators.reduce((sum, calculator) => {
        if (isUnmodifiedBuiltinFederalCalculator(calculator)) {
          return sum + federal.totalTax
        }
        return sum + calculator.compute(enriched)
      }, 0)
    },
    computeResult: (input) => {
      const { enriched, federal } = deriveFederalEnrichment(input)
      let amount = 0
      let incomplete = false
      const issues: TaxComputationIssue[] = []
      const hsaBasisPools: StateHsaBasisPoolComputationResult[] = []
      const njIraBasisPools: StateNjIraBasisPoolComputationResult[] = []
      const pensionBasisPools: StatePensionBasisPoolComputationResult[] = []
      for (const calculator of calculators) {
        const result: TaxComputationResult = isUnmodifiedBuiltinFederalCalculator(calculator)
          ? builtinFederalComputationResult(federal)
          : calculator.computeResult !== undefined
            ? calculator.computeResult(enriched)
            : {
                amount: calculator.compute(enriched),
                status: 'complete' as const,
                issues: [],
              }
        amount += result.amount
        if (result.status === 'incomplete') incomplete = true
        issues.push(...result.issues)
        if (result.hsaBasisPools !== undefined) hsaBasisPools.push(...result.hsaBasisPools)
        if (result.njIraBasisPools !== undefined) njIraBasisPools.push(...result.njIraBasisPools)
        if (result.pensionBasisPools !== undefined) pensionBasisPools.push(...result.pensionBasisPools)
      }
      return {
        amount,
        status: incomplete ? 'incomplete' : 'complete',
        issues,
        ...(hsaBasisPools.length === 0 ? {} : { hsaBasisPools }),
        ...(njIraBasisPools.length === 0 ? {} : { njIraBasisPools }),
        ...(pensionBasisPools.length === 0 ? {} : { pensionBasisPools }),
      }
    },
  }
}
