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
 * this limit is cut to it, so, measured on the modified AGI the projection
 * uses, the ledger holds no section 4973(f) excess and prices no excise
 * (`irc-4973-a-b-f-ira-and-roth-excess-contribution-excise`).
 *
 * The year's own modified AGI is known only after the year's withdrawals are
 * funded, and contributions are placed before them, so `simulatePlan` measures
 * the limit on the PRIOR projected year's modified AGI: the convention SSA-44
 * IRMAA relief already uses where current-year MAGI would be circular with the
 * year's withdrawals. The first projected year has no prior projected year and
 * applies no income limit (the Plan's entered MAGI is the IRMAA figure, a
 * different income definition for a different lookback year). After each year
 * settles, `simulatePlan` measures the limit again on the year's own modified
 * AGI and warns, naming the year, where that would have allowed less or more.
 * See `irc-408A-c-3-roth-contribution-agi-phase-out`.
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
 * floor(numerator / denominator) for a non-negative safe-integer numerator and
 * a positive integer denominator, exactly. Both operands are exact, so the
 * quotient q is correctly rounded. A quotient that is not an integer lies at
 * least 1 / denominator from every integer, while rounding moves it by at most
 * half a unit in its last place, q x 2^-53; that is less than 1 / denominator
 * because the numerator is below 2^53. So rounding never lands it on an
 * integer, and the floor is exact.
 */
function floorDivide(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator)) throw new RangeError('Roth IRA limit out of range')
  return Math.floor(numerator / denominator)
}

/**
 * The 408A(c)(3)(A) ceiling on the year's aggregate Roth IRA contributions for
 * one individual whose 408A(c)(2)(A) amount is `base` (the section 219 dollar
 * limit with any catch-up, held to compensation, before any contribution).
 *
 * The reduction is computed in whole cents with exact integer division: in
 * cents, the number of 10 dollar steps is floor(base x excess / (band x
 * 1,000)). So the 219(g)(2)(C) rounding to the next lowest multiple of 10
 * dollars is a true floor: a quotient on a multiple of 10 is that multiple, and
 * one a fraction of a cent below it is not rounded up.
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
  const reduced = amount -
    floorDivide(toCents(amount) * excess, range * 1_000) *
      ROTH_IRA_REDUCTION_ROUNDING_STEP
  return Math.min(amount, Math.max(ROTH_IRA_MINIMUM_UNPHASED_LIMIT, reduced))
}

/**
 * The smallest 408A(c)(2)(A) amount, in whole cents of a dollar, at or above
 * `atLeast` whose phased-out limit is at least `target`: how far a spouse's
 * later IRA contribution may shrink a lesser-earning spouse's 219(c)
 * compensation, from where it stands down to `atLeast`, before a Roth IRA
 * contribution already credited to that spouse would exceed the limit.
 * `Infinity` when no amount allows a positive target (modified AGI at or above
 * the top of the band).
 *
 * Within the band the limit is not monotone in the amount: the $10 rounding
 * makes it a saw-tooth, which climbs a cent per cent inside a step and drops
 * at the step's end. So the amounts that reach a target need not be every
 * amount above some threshold; there can be gaps, and the answer depends on
 * where the search starts.
 *
 * In cents, with E the excess of modified AGI and D the band times 1,000, step
 * k holds the amounts b with k = floor(b x E / D), that is kD <= bE < (k + 1)D,
 * and the limit there is b - 1,000k (above the 200 dollar floor whenever the
 * target is). So step k reaches the target T exactly from T + 1,000k up to the
 * step's end, and it has such an amount only when (T + 1,000k)E < (k + 1)D,
 * that is k(D - 1,000E) > TE - D. D - 1,000E > 0 inside the band, so the steps
 * that can reach T are exactly k >= kT = floor((TE - D) / (D - 1,000E)) + 1
 * (0 when TE < D). Let s = max(atLeast, T) (no amount below T reaches it) and
 * K = max(floor(sE / D), kT). Every amount from s up that reaches T lies in a
 * step k >= K. The answer is c = max(s, T + 1,000K, ceil(KD / E)), in step K:
 * each of the three terms is below (K + 1)D / E (s because its step is at most
 * K; T + 1,000K because K >= kT; ceil(KD / E) because E < D), and c reaches T.
 * An amount in step K that reaches T is at least each term, and an amount in a
 * later step is at least ceil((K + 1)D / E) > c, so c is the smallest.
 */
export function rothIraMinimumBaseForLimit(
  target: number,
  year: RothIraIncomeLimitYear,
  atLeast = 0,
): number {
  const goal = toCents(target)
  const start = Math.max(0, toCents(atLeast), goal)
  const excess = toCents(year.modifiedAgi) - toCents(year.applicableDollarAmount)
  const divisor = toCents(year.phaseOutRange) * 1_000
  if (goal > 0 && excess * 1_000 >= divisor) return Infinity
  // At or below the applicable amount the limit is the base; within the band
  // 219(g)(2)(B) keeps at least min(base, 200 dollars). Either way an amount
  // reaches a target of at most 200 dollars exactly when it is the target or
  // more.
  if (excess <= 0 || goal <= ROTH_IRA_MINIMUM_UNPHASED_LIMIT * 100) {
    return start / 100
  }
  const surplus = goal * excess - divisor
  const firstReachingStep = surplus < 0
    ? 0
    : floorDivide(surplus, divisor - 1_000 * excess) + 1
  const step = Math.max(floorDivide(start * excess, divisor), firstReachingStep)
  return Math.max(
    start,
    goal + step * 1_000,
    floorDivide(step * divisor + excess - 1, excess),
  ) / 100
}
