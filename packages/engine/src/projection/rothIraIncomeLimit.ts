/**
 * IRC 408A(c)(3): the Roth IRA contribution limit phased out by modified AGI.
 *
 * Section 408A(c)(3)(A) holds the amount determined under 408A(c)(2) (the
 * section 219 ceiling less the year's traditional IRA contributions) to the
 * 408A(c)(2)(A) amount reduced, but not below zero, by the same fraction of
 * it that the excess of modified AGI over the applicable dollar amount bears
 * to 15,000 dollars (10,000 dollars on a joint return). The rules of section
 * 219(g)(2)(B) and (C) apply to the reduction: the reduction is rounded down to
 * a multiple of 10 dollars, and a limit the reduction leaves above zero is not
 * reduced below 200 dollars. Rounding the reduction (so the limit rounds up),
 * rather than the reduced limit itself, rests on 408A(c)(3)(A)'s sentence
 * applying those rules "to any reduction", a quote not yet checked against its
 * source; the record names that reading as at risk.
 *
 * Decision D-ROTH-OVER-LIMIT-CUT-DOWN (2026-10-26): a planned contribution above
 * this limit is cut to it, so on the modified AGI the limit is measured on the
 * ledger holds no section 4973(f) excess and prices no excise
 * (`irc-4973-a-b-f-ira-and-roth-excess-contribution-excise`).
 *
 * The year's own modified AGI is known only after the year's withdrawals are
 * funded, and contributions are placed before them, so `simulatePlan` measures
 * the limit on the PRIOR year's modified AGI: the convention SSA-44 IRMAA
 * relief already uses where current-year MAGI would be circular with the
 * year's withdrawals. The first projection year reads the Plan's entered
 * prior-year MAGI. See `irc-408A-c-3-roth-contribution-agi-phase-out`.
 */
import type { ParameterPack } from '../params/types.js'
import type { ProjectedFilingStatus } from './internal/types/tax.js'

/** 408A(c)(3)(A)(ii): the band on a joint return. */
export const ROTH_IRA_PHASE_OUT_RANGE_JOINT = 10_000
/** 408A(c)(3)(A)(ii): the band for any other filer this engine models. */
export const ROTH_IRA_PHASE_OUT_RANGE_OTHER = 15_000
/** 219(g)(2)(C), applied by 408A(c)(3)(A): the reduction's rounding step. */
export const ROTH_IRA_REDUCTION_ROUNDING_STEP = 10
/** 219(g)(2)(B), applied by 408A(c)(3)(A): the floor of a limit left above zero. */
export const ROTH_IRA_MINIMUM_UNPHASED_LIMIT = 200

/** The year's facts the 408A(c)(3) reduction reads, resolved by the caller. */
export interface RothIraIncomeLimitYear {
  /** 408A(c)(3)(B)(i) modified AGI the year's limit is measured on. */
  readonly modifiedAgi: number
  /** 408A(c)(3)(B)(ii) applicable dollar amount, already indexed for the year. */
  readonly applicableDollarAmount: number
  /** 408A(c)(3)(A)(ii) band: 10,000 on a joint return, else 15,000. */
  readonly phaseOutRange: number
}

/**
 * The applicable dollar amount and band for a filing status. A joint return
 * takes the joint amount and the 10,000 dollar band, and so does a qualifying
 * surviving spouse: the IRS's annual notice gives the 408A(c)(3)(B)(ii)(I)
 * amount "for married taxpayers filing a joint return or for taxpayers filing
 * as a qualifying widow(er)". A single filer takes the other amount and the
 * 15,000 dollar band.
 */
export function rothIraIncomeLimitYear(input: {
  readonly filingStatus: ProjectedFilingStatus
  readonly modifiedAgi: number
  readonly pack: ParameterPack
  /** The retirement-plan limits' scale for the year; 1 in a published year. */
  readonly limitGrowth: number
}): RothIraIncomeLimitYear {
  const joint = input.filingStatus !== 'single'
  const starts = input.pack.contributionLimits.rothIraPhaseOutStart
  return {
    modifiedAgi: Math.max(0, input.modifiedAgi),
    applicableDollarAmount:
      (joint ? starts.marriedFilingJointly : starts.single) * input.limitGrowth,
    phaseOutRange: joint
      ? ROTH_IRA_PHASE_OUT_RANGE_JOINT
      : ROTH_IRA_PHASE_OUT_RANGE_OTHER,
  }
}

/** Whole cents, so the reduction's rounding is exact integer arithmetic. */
function toCents(dollars: number): number {
  return Math.round(dollars * 100)
}

/**
 * The 408A(c)(3)(A) ceiling on the year's aggregate Roth IRA contributions for
 * one individual whose 408A(c)(2)(A) amount is `base` (the section 219 dollar
 * limit with any catch-up, held to compensation, before any contribution).
 *
 * The reduction is computed in whole cents: the number of 10 dollar steps is
 * floor(base x excess / (band x 1,000)), all in cents, so the 219(g)(2)(C)
 * rounding to the next lowest multiple of 10 dollars is a true floor: a
 * quotient on a multiple of 10 is that multiple, and one a fraction of a cent
 * below it is not rounded up. The division is exact: both operands are exact
 * integers and the numerator is below 2^53, so a quotient that is not an
 * integer lies at least 1 / divisor from every integer, more than the half a
 * unit in its last place (quotient x 2^-53) that rounding can move it.
 */
export function rothIraPhasedOutLimit(
  base: number,
  year: RothIraIncomeLimitYear,
): number {
  const amount = Math.max(0, base)
  const excess = toCents(year.modifiedAgi) - toCents(year.applicableDollarAmount)
  const range = toCents(year.phaseOutRange)
  if (amount === 0 || excess <= 0) return amount
  if (excess >= range) return 0
  const product = toCents(amount) * excess
  if (!Number.isSafeInteger(product)) throw new RangeError('Roth IRA limit out of range')
  const reduced = amount -
    Math.floor(product / (range * 1_000)) * ROTH_IRA_REDUCTION_ROUNDING_STEP
  return Math.min(amount, Math.max(ROTH_IRA_MINIMUM_UNPHASED_LIMIT, reduced))
}
