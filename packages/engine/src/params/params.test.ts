import { describe, expect, it } from 'vitest'

import { deriveRbdComparison } from '../rmd/applicableAge.js'
import { describeRule } from '../rules/describeRule.js'
import { TAX_RULE_REGISTRY } from '../rules/taxRuleRegistry.js'
import { SGA_ANNUAL_MONTHS, ssdiSuspendedBySga } from '../socialSecurity/disability.js'

import {
  annuityExpectedReturnMultiple,
  EARLIEST_PACK_YEAR,
  irmaaTierForMagi,
  irmaaTierThreshold,
  type IrmaaThresholdYear,
  LATEST_PACK_YEAR,
  packForYear,
  partBMonthlyPremium,
  rmdStartAgeForBirthYear,
  standardDeduction,
  uniformLifetimeDivisor,
  TRUSTEES_DEFAULT_SS_HAIRCUT,
} from './index.js'

describe('packForYear', () => {
  it('returns the exact pack for a published year', () => {
    const { pack, isStandIn } = packForYear(2026)
    expect(pack.year).toBe(2026)
    expect(isStandIn).toBe(false)
  })

  it('falls back to the latest pack for future years', () => {
    const { pack, isStandIn } = packForYear(LATEST_PACK_YEAR + 10)
    expect(pack.year).toBe(LATEST_PACK_YEAR)
    expect(isStandIn).toBe(true)
  })

  it('falls back to the earliest pack for past years', () => {
    const { pack, isStandIn } = packForYear(EARLIEST_PACK_YEAR - 5)
    expect(pack.year).toBe(EARLIEST_PACK_YEAR)
    expect(isStandIn).toBe(true)
  })
})

describe('2026 pack contents', () => {
  const pack = packForYear(2026).pack

  it('pins the CMS CY 2026 Part D $2,100 OOP threshold rather than the 2025 $2,000 amount', () => {
    // CMS Final CY 2026 Part D Redesign Program Instructions §§10/100:
    // “the $2,000 annual out-of-pocket (OOP) threshold for CY 2025 ... should
    // be read to be $2,100 for the purposes of CY 2026”. This is evidence only;
    // the Plan has no Part D claims from which to calculate drug spending.
    expect(pack.medicare.partDAnnualOutOfPocketThreshold).toBe(2_100)
    expect(pack.medicare.partDAnnualOutOfPocketThreshold).not.toBe(2_000)
  })

  it('pins 2026 gift/estate evidence without relabeling historical amounts or inventing a gift-tax result', () => {
    // Rev. Proc. 2025-32 §4.42(1) sets $19,000 per donee; IRC 2010(c)(3)(A)
    // sets the 2026 basic exclusion at $15,000,000. $38,000 is two $19,000
    // donor amounts only with the separately required gift-splitting/dual-donor facts.
    const annual = pack.transferTax.annualGiftExclusionPerDonee
    expect(annual).toBe(19_000)
    expect(annual * 2).toBe(38_000)
    expect(annual).not.toBe(18_000)
    expect(annual * 2).not.toBe(36_000)
    expect(pack.transferTax.basicExclusionAmount).toBe(15_000_000)
  })

  it('keeps a five-year 529 election allocation tied to the same annual exclusion', () => {
    // IRC 529(c)(2)(B) allows an election to treat a qualifying contribution
    // ratably over five years. $95,000 / 5 = the sourced $19,000 annual share;
    // another $1,000 gift in that year is not a fresh exclusion.
    const fiveYearElection = 95_000
    const annualAllocated = fiveYearElection / 5
    expect(annualAllocated).toBe(pack.transferTax.annualGiftExclusionPerDonee)
    expect(annualAllocated + 1_000).toBeGreaterThan(pack.transferTax.annualGiftExclusionPerDonee)
  })

  it('distinguishes an IRMAA decrease within one band from a decrease into a lower band', () => {
    // POMS HI 01120.005 A defines a significant reduction as one that
    // decreases or eliminates IRMAA for a specific tax year. This checks only
    // that reduction limb; it does not infer an LCE, request, or SSA approval.
    expect(irmaaTierForMagi(pack, 136_000, 'single')).toBe(1)
    expect(irmaaTierForMagi(pack, 110_000, 'single')).toBe(1)
    expect(irmaaTierForMagi(pack, 108_999, 'single')).toBe(0)
  })

  it('has seven ascending ordinary brackets per status', () => {
    for (const status of ['single', 'marriedFilingJointly'] as const) {
      const brackets = pack.federalTax.brackets[status]
      expect(brackets).toHaveLength(7)
      expect(brackets[0]).toEqual({ lowerBound: 0, ratePct: 10 })
      expect(brackets.at(-1)!.ratePct).toBe(37)
      for (let i = 1; i < brackets.length; i++) {
        expect(brackets[i]!.lowerBound).toBeGreaterThan(brackets[i - 1]!.lowerBound)
        expect(brackets[i]!.ratePct).toBeGreaterThan(brackets[i - 1]!.ratePct)
      }
    }
  })

  it('MFJ thresholds are double single through the 32% bracket', () => {
    const s = pack.federalTax.brackets.single
    const m = pack.federalTax.brackets.marriedFilingJointly
    for (let i = 1; i <= 4; i++) {
      expect(m[i]!.lowerBound).toBe(s[i]!.lowerBound * 2)
    }
  })

  it('IRMAA tiers ascend in both threshold and applicable percentage', () => {
    const tiers = pack.medicare.irmaaTiers
    expect(tiers).toHaveLength(5)
    for (let i = 1; i < tiers.length; i++) {
      expect(tiers[i]!.magiOver.single).toBeGreaterThan(tiers[i - 1]!.magiOver.single)
      expect(tiers[i]!.applicablePct).toBeGreaterThan(tiers[i - 1]!.applicablePct)
    }
    expect(tiers.map((t) => t.applicablePct)).toEqual([35, 50, 65, 80, 85])
  })

  it('uniform lifetime table is monotonically decreasing from 72 to 120', () => {
    for (let age = 73; age <= 120; age++) {
      const prev = uniformLifetimeDivisor(pack, age - 1)!
      const cur = uniformLifetimeDivisor(pack, age)!
      expect(cur).toBeLessThanOrEqual(prev)
    }
    expect(uniformLifetimeDivisor(pack, 73)).toBe(26.5)
    expect(uniformLifetimeDivisor(pack, 125)).toBe(2.0)
    expect(uniformLifetimeDivisor(pack, 71)).toBeUndefined()
  })

  it('annuity expected-return multiple matches Pub 939 Table V, interpolating and clamping', () => {
    expect(annuityExpectedReturnMultiple(pack, 65)).toBe(20.0)
    expect(annuityExpectedReturnMultiple(pack, 70)).toBe(16.0)
    // Half-way between 65 (20.0) and 66 (19.2) → 19.6.
    expect(annuityExpectedReturnMultiple(pack, 65.5)).toBeCloseTo(19.6, 5)
    // Clamp outside the table's [50, 95] range.
    expect(annuityExpectedReturnMultiple(pack, 40)).toBe(annuityExpectedReturnMultiple(pack, 50))
    expect(annuityExpectedReturnMultiple(pack, 110)).toBe(annuityExpectedReturnMultiple(pack, 95))
  })
})

describe('rmdStartAgeForBirthYear (SECURE 2.0)', () => {
  // IRC 401(a)(9)(C)(v) is written on attainment windows, not a rising
  // sequence. A 1960 birth attains 73 in 2033 -- outside the "73 before 2033"
  // window -- and 74 in 2034, which lands in the "attains 74 after 2032" rule
  // and gives 75. There is no cohort with an applicable age of 74, so reading
  // the schedule as a progression through 74 invents a year that does not
  // exist and would defer a whole cohort's first distribution by a year.
  describeRule('irc-401-a-9-C-v-applicable-age', {
    readings: { statuteSkipsSeventyFour: 75, progressionThroughSeventyFour: 74 },
    accepted: 'statuteSkipsSeventyFour',
  }, ({ accepted, readings }) => {
    it('sends the first post-window cohort straight to 75', () => {
      expect(rmdStartAgeForBirthYear(1960)).toBe(accepted)
      expect(rmdStartAgeForBirthYear(1960)).not.toBe(readings.progressionThroughSeventyFour)
      // 1959 attains 73 in 2032, still inside the window.
      expect(rmdStartAgeForBirthYear(1959)).toBe(73)
    })
  })

  it('maps cohorts to 72/73/75', () => {
    expect(rmdStartAgeForBirthYear(1950)).toBe(72)
    expect(rmdStartAgeForBirthYear(1951)).toBe(73)
    expect(rmdStartAgeForBirthYear(1959)).toBe(73)
    expect(rmdStartAgeForBirthYear(1960)).toBe(75)
    expect(rmdStartAgeForBirthYear(1975)).toBe(75)
  })
})

describe('partBMonthlyPremium', () => {
  const pack = packForYear(2026).pack

  it('returns the standard premium below the first tier', () => {
    expect(partBMonthlyPremium(pack, 109_000, 'single')).toBe(202.9)
    expect(partBMonthlyPremium(pack, 50_000, 'marriedFilingJointly')).toBe(202.9)
  })

  it('reads CMS\'s published tier totals above the thresholds, not the standard premium times the share', () => {
    // CMS 2026: $284.10 at the 35% tier (202.90 x 1.4 would be 284.06).
    expect(partBMonthlyPremium(pack, 109_001, 'single')).toBe(284.1)
    // Top tier: $689.90 (202.90 x 3.4 would be 689.86).
    expect(partBMonthlyPremium(pack, 500_000, 'single')).toBe(689.9)
    expect(partBMonthlyPremium(pack, 750_000, 'marriedFilingJointly')).toBe(689.9)
  })

  it('treats tier thresholds as cliffs', () => {
    const atEdge = partBMonthlyPremium(pack, 137_000, 'single')
    const overEdge = partBMonthlyPremium(pack, 137_001, 'single')
    expect(overEdge).toBeGreaterThan(atEdge)
    const belowTopEdge = partBMonthlyPremium(pack, 499_999, 'single')
    const atTopEdge = partBMonthlyPremium(pack, 500_000, 'single')
    expect(atTopEdge).toBeGreaterThan(belowTopEdge)
  })
})

describe('standardDeduction', () => {
  const pack = packForYear(2026).pack

  it('adds the 65+ amounts per qualifying person', () => {
    expect(standardDeduction(pack, 'single', 0)).toBe(16_100)
    expect(standardDeduction(pack, 'single', 1)).toBe(16_100 + 2_050)
    expect(standardDeduction(pack, 'marriedFilingJointly', 2)).toBe(32_200 + 2 * 1_650)
  })
})

function compare1959(ownerDeathYear: number, decedentHadStartedRmds: boolean): string {
  const result = deriveRbdComparison({
    ownerBirthYear: 1959,
    ownerDeathYear,
    decedentHadStartedRmds,
  })
  if (result.kind === 'resolved') return result.comparison
  if (
    result.reason === 'born-1959-applicable-age-contested' ||
    result.reason === 'assertion-contradicts-derivation'
  ) {
    return `needs-review:${result.reason}`
  }
  throw new Error(`unexpected needs-review reason in 1959 fixture: ${result.reason}`)
}

const born1959DeriveCases = [
  [2032, false],
  [2033, false],
  [2033, true],
  [2034, false],
  [2035, false],
  [2035, true],
  [2036, true],
] as const

describe('applicable age for the 1959 cohort', () => {
  // IRC §401(a)(9)(C)(v) clause (I) attains 73 in 2032 (before 1 January 2033); clause (II)
  // attains 74 in 2033 (after 31 December 2032). The cited final paragraph leaves this contest
  // reserved; the proposed-regulation reading selects 73 for owner living RMD.
  // Worksheet: 1959 + 73 = 2032 attain year → IRC §401(a)(9)(C)(i) RBD April 1, 2033.
  // Worksheet: 1959 + 75 = 2034 attain year → RBD April 1, 2035.
  // At equal candidate RBD year, this input model uses asserted decedentHadStartedRmds to break
  // year-only ties (model convention, not exact death date); cases at 2033 and 2035 exercise both assertions.
  describeRule('treas-reg-1-401-a-9-2-b-2-v-applicable-age-1959', {
    readings: {
      proposedRegulationAgeSeventyThreeConditionalInheritedRefusal: {
        selectedOwnerRmdAge: 73,
        deriveRbdComparison: [
          'before-rbd',
          'before-rbd',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'on-or-after-rbd',
          'on-or-after-rbd',
        ],
      },
      seventyThreeCollapsedEverywhere: {
        selectedOwnerRmdAge: 73,
        deriveRbdComparison: [
          'before-rbd',
          'before-rbd',
          'on-or-after-rbd',
          'needs-review:assertion-contradicts-derivation',
          'needs-review:assertion-contradicts-derivation',
          'on-or-after-rbd',
          'on-or-after-rbd',
        ],
      },
      seventyFiveCollapsedEverywhere: {
        selectedOwnerRmdAge: 75,
        deriveRbdComparison: [
          'before-rbd',
          'before-rbd',
          'needs-review:assertion-contradicts-derivation',
          'before-rbd',
          'before-rbd',
          'on-or-after-rbd',
          'on-or-after-rbd',
        ],
      },
      blanketBorn1959Refusal: {
        selectedOwnerRmdAge: 73,
        deriveRbdComparison: [
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
          'needs-review:born-1959-applicable-age-contested',
        ],
      },
    },
    accepted: 'proposedRegulationAgeSeventyThreeConditionalInheritedRefusal',
  }, ({ accepted, readings }) => {
    it('fixes owner RMD at 73 and refuses inherited comparison only when contested candidates disagree', () => {
      const observed = {
        selectedOwnerRmdAge: rmdStartAgeForBirthYear(1959),
        deriveRbdComparison: born1959DeriveCases.map(([year, started]) =>
          compare1959(year, started),
        ),
      }
      expect(observed).toEqual(accepted)
      expect(observed).not.toEqual(readings.seventyThreeCollapsedEverywhere)
      expect(observed).not.toEqual(readings.seventyFiveCollapsedEverywhere)
      expect(observed).not.toEqual(readings.blanketBorn1959Refusal)
      expect(rmdStartAgeForBirthYear(1958)).toBe(73)
      expect(rmdStartAgeForBirthYear(1960)).toBe(75)
    })
  })
})


/**
 * Parameter-pack provenance.
 *
 * Every figure below is a published number that some authority fixes and some
 * authority (or none) indexes. Each fixture names the value the authority
 * produces alongside the value a live misreading produces -- a stale year, the
 * wrong index, a joint figure assumed to be double, a step function treated as
 * continuous -- so the two cannot both pass.
 */
describe('parameter pack provenance', () => {
  const pack = packForYear(2026).pack
  const NATIONAL_AVERAGE_WAGE_INDEX_2024 = 69_846.57
  const NATIONAL_AVERAGE_WAGE_INDEX_2000 = 32_154.82
  const NATIONAL_AVERAGE_WAGE_INDEX_1998 = 28_861.44
  const NATIONAL_AVERAGE_WAGE_INDEX_1992 = 22_935.42
  const roundToNearest = (amount: number, step: number): number => Math.round(amount / step) * step

  // The 2026 determination multiplies the 2000 amount of $700 by the ratio of
  // the national average wage index for 2024 to that for 1998, producing
  // $1,694.05, rounds it to $1,690, and names $1,620 as the amount superseded.
  // The projection compares annual wages against twelve times the monthly
  // figure, so a stale month is not a small error: it suspends the benefit
  // outright for someone earning between the old level and the new one.
  describeRule('cfr-20-404-1574-b-2-sga-non-blind-monthly-amount', {
    readings: { determination2026: 20_280, superseded2025Amount: 19_440 },
    accepted: 'determination2026',
    note: 'Values are the annual gate the projection uses, twelve times the published monthly amount.',
  }, ({ accepted, readings }) => {
    it('derives the monthly amount from the wage index the regulation names', () => {
      const statutory = roundToNearest(
        700 * (NATIONAL_AVERAGE_WAGE_INDEX_2024 / NATIONAL_AVERAGE_WAGE_INDEX_1998),
        10,
      )
      expect(statutory).toBe(1_690)
      expect(pack.socialSecurity.sgaMonthlyNonBlind).toBe(statutory)
    })

    it('gates SSDI on the 2026 substantial gainful activity amount', () => {
      const annualSgaLimit = pack.socialSecurity.sgaMonthlyNonBlind * SGA_ANNUAL_MONTHS
      expect(annualSgaLimit).toBe(accepted)
      expect(annualSgaLimit).not.toBe(readings.superseded2025Amount)
      // Wages between the superseded amount and the current one. The benefit
      // survives under the 2026 determination and is suspended under the 2025
      // one, which is the whole consequence of carrying the stale figure.
      expect(ssdiSuspendedBySga(20_000, annualSgaLimit)).toBe(false)
    })
  })

  // 42 USC 1395r(i)(5)(C) does two things to the 500,000 amounts, and a fixture
  // that catches only the first is how a permanent freeze gets shipped.
  // (i)(5)(C)(i) takes them out of the (i)(5)(A) adjustment; (i)(5)(C)(ii)
  // brings them back for calendar years after 2027, measured against August
  // 2026 rather than August 2006, which is one year behind the general base.
  //
  // Premium year 2032 at 2 percent separates all three candidate readings:
  //   uniform scale   500,000 x 1.02^6 = 563,081.21
  //   frozen forever  500,000
  //   frozen, resumed 500,000 x 1.02^5 = 552,040.40, rounded by (i)(5)(B)
  //                   to the nearest 1,000 = 552,000
  // The tier consequences separate them as a pair too: at 555,000 of MAGI the
  // statute and a permanent freeze both give the top tier while a uniform scale
  // does not, and at 520,000 the statute and a uniform scale agree on the tier
  // below while a permanent freeze does not.
  describeRule('usc-42-1395r-i-5-C-top-irmaa-threshold-frozen', {
    readings: {
      statuteFrozenThenResumed: 552_000,
      frozenForeverWithNoResumption: 500_000,
      uniformScaleAcrossAllTiers: 563_081.21,
    },
    accepted: 'statuteFrozenThenResumed',
    note: 'Values are the top-tier MAGI floor for a single filer in a 2032 premium year at 2 percent inflation.',
  }, ({ accepted, readings }) => {
    const at = (premiumYear: number): IrmaaThresholdYear => ({
      premiumYear,
      inflationFactorToYear: (year: number): number =>
        year <= pack.year ? 1 : Math.pow(1.02, year - pack.year),
    })

    it('resumes indexing after 2027 from a base one year behind the general one', () => {
      expect(irmaaTierThreshold(pack, 4, 'single', at(2032))).toBe(accepted)
      expect(irmaaTierThreshold(pack, 4, 'single', at(2032)))
        .not.toBe(readings.frozenForeverWithNoResumption)
      expect(irmaaTierThreshold(pack, 4, 'single', at(2032)))
        .not.toBeCloseTo(readings.uniformScaleAcrossAllTiers, 0)
      // The first resumed year carries exactly one year of growth, which is
      // what makes the August 2026 base one year behind the August 2006 one.
      expect(irmaaTierThreshold(pack, 4, 'single', at(2028))).toBe(510_000)
    })

    it('separates the three readings by the tier a household lands in', () => {
      // Above the resumed floor and above a permanent freeze, below a uniform scale.
      expect(irmaaTierForMagi(pack, 555_000, 'single', at(2032))).toBe(5)
      // Below the resumed floor, but a permanent freeze would put this in the top tier.
      expect(irmaaTierForMagi(pack, 520_000, 'single', at(2032))).toBe(4)
    })

    it('holds the top tier still for every premium year through 2027', () => {
      expect(irmaaTierThreshold(pack, 4, 'single', at(2027))).toBe(500_000)
      expect(irmaaTierForMagi(pack, 505_000, 'single', at(2027))).toBe(5)
      // A uniform scale would have put the 2027 floor at 510,000 and dropped
      // this household a tier.
      expect(irmaaTierForMagi(pack, 505_000, 'single', at(2027))).not.toBe(4)
    })

    it('never stops indexing the rows beneath the top one', () => {
      expect(irmaaTierThreshold(pack, 0, 'single', at(2027))).toBeCloseTo(111_180, 6)
      // 110,000 clears the pack-year floor of 109,000 but not the projected one.
      expect(irmaaTierForMagi(pack, 110_000, 'single', at(2027))).toBe(0)
      expect(irmaaTierForMagi(pack, 110_000, 'single')).toBe(1)
      // The carve-out reaches only the 500,000 amounts, so the fourth row keeps
      // running off the August 2006 base with no gap in 2028.
      expect(irmaaTierThreshold(pack, 3, 'single', at(2032)))
        .toBeCloseTo(205_000 * Math.pow(1.02, 6), 6)
    })

    it('carves out the 150 percent joint figure with the individual one', () => {
      expect(irmaaTierThreshold(pack, 4, 'marriedFilingJointly', at(2027))).toBe(750_000)
      expect(irmaaTierThreshold(pack, 4, 'marriedFilingJointly', at(2032))).toBe(828_000)
      expect(irmaaTierForMagi(pack, 757_000, 'marriedFilingJointly', at(2027))).toBe(5)
      // Every row beneath the last is an exact double; the last is not.
      expect(pack.medicare.irmaaTiers[0]!.magiOver.marriedFilingJointly)
        .toBe(pack.medicare.irmaaTiers[0]!.magiOver.single * 2)
      expect(pack.medicare.irmaaTiers[4]!.magiOver.marriedFilingJointly)
        .toBe(pack.medicare.irmaaTiers[4]!.magiOver.single * 1.5)
    })

    /** An inflation path anchored at an arbitrary pack year, per the contract. */
    const atFromPack = (packYear: number, premiumYear: number): IrmaaThresholdYear => ({
      premiumYear,
      inflationFactorToYear: (year: number): number =>
        year <= packYear ? 1 : Math.pow(1.02, year - packYear),
    })

    it('keeps rounding the top row once a post-freeze pack carries it forward', () => {
      // (C)(i) removes the 500,000 amounts from (A) with no end date, so the
      // top row of a post-2027 pack is still increased under (C) and (i)(5)(B)
      // rounds it. Rounding one branch of the same statutory row and not the
      // other would move a household across the cliff on the pack year alone.
      // 500,000 x 1.02^3 = 530,604 -> 531,000.
      const postFreezePack = { ...pack, year: 2028 }
      expect(irmaaTierThreshold(postFreezePack, 4, 'single', atFromPack(2028, 2031))).toBe(531_000)
      expect(irmaaTierThreshold(postFreezePack, 4, 'single', atFromPack(2028, 2031)))
        .not.toBeCloseTo(530_604, 0)
      // The rows beneath it keep their pre-existing unrounded (A) treatment,
      // which is what the rule records; 205,000 x 1.02^3 = 217,547.64, not
      // the 218,000 rounding would give.
      expect(irmaaTierThreshold(postFreezePack, 3, 'single', atFromPack(2028, 2031)))
        .toBeCloseTo(205_000 * Math.pow(1.02, 3), 6)
    })

    it('refuses a pack year that cannot measure from the August 2026 base when no explicit base is given', () => {
      // (i)(5)(C)(i) carries no end date of its own, so a 2027 pack is
      // publishable and would reach the resumed branch. A factor that starts at
      // its own year cannot reach back to August 2026, so without
      // inflationFactorBetween a 2029 premium year would price the 2027-to-2029
      // span where (C)(ii) asks for 2026-to-2028 -- a wrong answer that looks
      // like a right one. The refusal keeps a caller that cannot carry the base
      // from shipping that silently.
      const laterPack = { ...pack, year: 2027 }
      expect(() => irmaaTierThreshold(laterPack, 4, 'single', at(2029))).toThrow(/August 2026/u)
      // The carve-out reaches only the top row, so every row beneath it still
      // indexes off such a pack rather than being taken down with it.
      expect(() => irmaaTierThreshold(laterPack, 3, 'single', at(2029))).not.toThrow()
      // And the frozen years never reach the branch at all, from any pack year.
      expect(irmaaTierThreshold(laterPack, 4, 'single', at(2027))).toBe(500_000)
    })

    it('measures a 2027 pack\'s resumed top row from the August 2026 base on a varying inflation path', () => {
      // A synthetic 2027 pack (the 2026 figures under a 2027 year, which is
      // what a published 2027 pack's still-frozen top row looks like) and an
      // inflation path that varies by year: 3% into 2027, 2% into 2028, 5% into
      // 2029, 2.5% after. (C)(ii) measures a 2029 premium year from August 2026
      // to August 2028, which the engine reads as the path from 2026 to 2028:
      // 500,000 x 1.03 x 1.02 = 525,300, rounded under (i)(5)(B) to 525,000.
      // Anchoring at the 2027 pack instead would take 2027 to 2029:
      // 500,000 x 1.02 x 1.05 = 535,500 -> 536,000. At a constant rate the two
      // agree, which is why the path varies.
      const rates: Record<number, number> = { 2027: 0.03, 2028: 0.02, 2029: 0.05 }
      const between = (fromYear: number, toYear: number): number => {
        let factor = 1
        for (let year = fromYear + 1; year <= toYear; year++) factor *= 1 + (rates[year] ?? 0.025)
        return factor
      }
      const atOnPath = (packYear: number, premiumYear: number): IrmaaThresholdYear => ({
        premiumYear,
        inflationFactorToYear: (year: number): number => between(packYear, year),
        inflationFactorBetween: between,
      })
      const pack2027 = { ...pack, year: 2027 }

      expect(irmaaTierThreshold(pack2027, 4, 'single', atOnPath(2027, 2029))).toBe(525_000)
      expect(irmaaTierThreshold(pack2027, 4, 'single', atOnPath(2027, 2029))).not.toBe(536_000)
      // The first resumed year carries one year of the base's growth, 3%.
      expect(irmaaTierThreshold(pack2027, 4, 'single', atOnPath(2027, 2028))).toBe(515_000)
      // The same path read from the 2026 pack gives the same row: the base, not
      // the pack year, decides it.
      expect(irmaaTierThreshold(pack, 4, 'single', atOnPath(2026, 2029))).toBe(525_000)
      // The joint row is 150 percent of 500,000 and follows the same base:
      // 750,000 x 1.0506 = 787,950 -> 788,000.
      expect(irmaaTierThreshold(pack2027, 4, 'marriedFilingJointly', atOnPath(2027, 2029))).toBe(788_000)
      // Tier selection prices the whole table without throwing.
      expect(irmaaTierForMagi(pack2027, 530_000, 'single', atOnPath(2027, 2029))).toBe(5)
      // The rows beneath keep indexing from the pack's own year: 205,000 x
      // 1.02 x 1.05, unrounded.
      expect(irmaaTierThreshold(pack2027, 3, 'single', atOnPath(2027, 2029))).toBeCloseTo(205_000 * 1.02 * 1.05, 6)
    })
  })

  // The promulgated premium is 50 percent of the aged monthly actuarial rate
  // plus a repayment amount required under current law. Half of 405.40 is
  // 202.70; the notice promulgates 202.90.
  describeRule('usc-42-1395r-a-3-part-b-standard-premium', {
    readings: { promulgatedStandardPremium: 202.9, halfOfTheAgedActuarialRateAlone: 202.7 },
    accepted: 'promulgatedStandardPremium',
    note: 'The twenty cents between them is the repayment amount, which the promulgated figure carries and a re-derivation from the actuarial rate drops.',
  }, ({ accepted, readings }) => {
    const agedMonthlyActuarialRate2026 = 405.4

    it('carries the promulgated premium rather than half the actuarial rate', () => {
      expect(pack.medicare.partBStandardMonthly).toBe(accepted)
      expect(pack.medicare.partBStandardMonthly).not.toBe(readings.halfOfTheAgedActuarialRateAlone)
      expect(agedMonthlyActuarialRate2026 / 2).toBeCloseTo(readings.halfOfTheAgedActuarialRateAlone, 10)
      expect(pack.medicare.partBStandardMonthly - agedMonthlyActuarialRate2026 / 2).toBeCloseTo(0.2, 10)
    })
  })

  // Section 230(b) scales the 1994 base by the ratio of national average wages,
  // not by the benefit cost-of-living increase. Both roundings are to the
  // nearest 300, so the gap between the readings is the index and nothing else.
  describeRule('usc-42-430-b-contribution-and-benefit-base', {
    readings: { wageIndexedUnderSection230b: 184_500, priceIndexedFromThePriorBase: 180_900 },
    accepted: 'wageIndexedUnderSection230b',
    note: 'The price reading takes the 2025 base of 176,100 and the benefit increase the same notice announces for 2026.',
  }, ({ accepted, readings }) => {
    it('derives the base from the wage index rather than from prices', () => {
      const statutory = roundToNearest(
        60_600 * (NATIONAL_AVERAGE_WAGE_INDEX_2024 / NATIONAL_AVERAGE_WAGE_INDEX_1992),
        300,
      )
      expect(statutory).toBe(accepted)
      expect(pack.socialSecurity.taxableWageBase).toBe(accepted)

      const priceIndexed = roundToNearest(176_100 * (1 + pack.socialSecurity.colaPct / 100), 300)
      expect(priceIndexed).toBe(readings.priceIndexedFromThePriorBase)
      expect(pack.socialSecurity.taxableWageBase).not.toBe(priceIndexed)
    })
  })

  // The same wage index governs the earnings test exempt amounts, off two
  // different base amounts and two different reference years.
  describeRule('usc-42-403-f-8-earnings-test-exempt-amounts', {
    readings: { wageIndexedUnderSection203f8B: 24_480, priceIndexedFromThePriorAmount: 24_000 },
    accepted: 'wageIndexedUnderSection203f8B',
    note: 'Values are the lower annual exempt amount, twelve times the monthly one.',
  }, ({ accepted, readings }) => {
    it('derives the lower exempt amount from the wage index rather than from prices', () => {
      const statutoryMonthly = roundToNearest(
        670 * (NATIONAL_AVERAGE_WAGE_INDEX_2024 / NATIONAL_AVERAGE_WAGE_INDEX_1992),
        10,
      )
      expect(statutoryMonthly * 12).toBe(accepted)
      expect(pack.socialSecurity.earningsTestBelowFraAnnual).toBe(accepted)

      const priceIndexed = roundToNearest(1_950 * (1 + pack.socialSecurity.colaPct / 100), 10) * 12
      expect(priceIndexed).toBe(readings.priceIndexedFromThePriorAmount)
      expect(pack.socialSecurity.earningsTestBelowFraAnnual).not.toBe(priceIndexed)
    })

    it('derives the higher exempt amount from its own base and reference year', () => {
      const statutoryMonthly = roundToNearest(
        2_500 * (NATIONAL_AVERAGE_WAGE_INDEX_2024 / NATIONAL_AVERAGE_WAGE_INDEX_2000),
        10,
      )
      expect(statutoryMonthly * 12).toBe(65_160)
      expect(pack.socialSecurity.earningsTestFraYearAnnual).toBe(65_160)
      // Not a multiple of the lower amount, so neither can stand in for the other.
      expect(pack.socialSecurity.earningsTestFraYearAnnual % pack.socialSecurity.earningsTestBelowFraAnnual)
        .not.toBe(0)
    })
  })

  // Section 86(c) states four dollar figures without an indexing clause in that
  // subsection. The joint amounts are not double the unmarried ones, which is
  // the habit the standard deduction teaches and this rule has to survive.
  describeRule('irc-86-c-provisional-income-thresholds', {
    readings: { statuteJointIsNotDouble: 44_000, jointDoublesLikeTheStandardDeduction: 68_000 },
    accepted: 'statuteJointIsNotDouble',
    note: 'Values are the joint adjusted base amount, above which up to 85 percent of the benefit is included.',
  }, ({ accepted, readings }) => {
    it('keeps the joint amounts at the figures the statute states', () => {
      expect(pack.ssBenefitTaxation.tier85Start.marriedFilingJointly).toBe(accepted)
      expect(pack.ssBenefitTaxation.tier85Start.marriedFilingJointly)
        .not.toBe(readings.jointDoublesLikeTheStandardDeduction)
      expect(pack.ssBenefitTaxation.tier50Start.marriedFilingJointly).toBe(32_000)
      expect(pack.ssBenefitTaxation.tier50Start.marriedFilingJointly)
        .not.toBe(pack.ssBenefitTaxation.tier50Start.single * 2)
    })

    it('is the opposite of the standard deduction, which does double', () => {
      expect(pack.federalTax.standardDeduction.marriedFilingJointly)
        .toBe(pack.federalTax.standardDeduction.single * 2)
    })
  })

  // 414(v)(7)(E) rounds any increase down to a multiple of 5,000, so the
  // threshold stands still for a year or more and then jumps a whole step. It
  // is never the base amount scaled by a year of inflation.
  describeRule('irc-414-v-7-E-roth-catch-up-wage-threshold', {
    readings: { adjusted2026Threshold: 150_000, unadjustedStatutoryBase: 145_000 },
    accepted: 'adjusted2026Threshold',
  }, ({ accepted, readings }) => {
    it('carries the adjusted threshold on a five-thousand-dollar step', () => {
      expect(pack.contributionLimits.rothCatchUpWageThreshold).toBe(accepted)
      expect(pack.contributionLimits.rothCatchUpWageThreshold).not.toBe(readings.unadjustedStatutoryBase)
      expect((accepted - readings.unadjustedStatutoryBase) % 5_000).toBe(0)
    })
  })

  // Notice 2025-67 raises the 415(c)(1)(A) limit from 70,000 to 72,000, a whole
  // 415(d)(4)(B) step. Every limit that borrows the same mechanism sits on its
  // own step, which is the point of recording the mechanism rather than a year.
  describeRule('irc-415-d-cost-of-living-adjustment-anchor', {
    readings: { adjusted2026Limit: 72_000, priorYear2025Limit: 70_000 },
    accepted: 'adjusted2026Limit',
  }, ({ accepted, readings }) => {
    it('moves the annual additions limit on a thousand-dollar step', () => {
      expect(pack.contributionLimits.section415cLimit).toBe(accepted)
      expect(pack.contributionLimits.section415cLimit).not.toBe(readings.priorYear2025Limit)
      expect((accepted - readings.priorYear2025Limit) % 1_000).toBe(0)
    })

    it('leaves every borrowing limit on the step its own provision names', () => {
      expect(pack.contributionLimits.rothCatchUpWageThreshold % 5_000).toBe(0)
      expect(pack.annuities.qlacPremiumCap % 10_000).toBe(0)
    })

    // Primary-source excerpts, not values inferred from registry prose:
    // uscode.house.gov/us/usc/t26/s402/ (g)(4), s414/ (v)(2)(C),
    // (v)(7)(E), and s401/ (SECURE 2.0 §202(a)(2)(B) statutory note).
    // In §202, subsection (c) addresses effective dates and enforcement;
    // the QLAC inflation provision is (a)(2)(B).
    const anchor = TAX_RULE_REGISTRY['irc-415-d-cost-of-living-adjustment-anchor']
    const borrowingAuthorities = [
      {
        citation: 'IRC 402(g)(4)',
        url: 'https://uscode.house.gov/us/usc/t26/s402/',
        mechanism: 'at the same time and in the same manner as under section 415(d)',
        base: 'the base period shall be the calendar quarter beginning July 1, 2005',
        rounding: 'rounded to the next lowest multiple of $500',
      },
      {
        citation: 'IRC 414(v)(2)(C)',
        url: 'https://uscode.house.gov/us/usc/t26/s414/',
        mechanism: 'at the same time and in the same manner as adjustments under section 415(d)',
        base: 'the base period taken into account shall be the calendar quarter beginning July 1, 2005',
        rounding: 'rounded to the next lower multiple of $500',
      },
      {
        citation: 'IRC 414(v)(7)(E)',
        url: 'https://uscode.house.gov/us/usc/t26/s414/',
        mechanism: 'at the same time and in the same manner as adjustments under 415(d)',
        base: 'the base period taken into account shall be the calendar quarter beginning July 1, 2023',
        rounding: 'rounded to the next lower multiple of $5,000',
      },
      {
        citation: 'SECURE 2.0 Act §202(a)(2)(B)',
        url: 'https://uscode.house.gov/us/usc/t26/s401/',
        mechanism: 'will be adjusted at the same time and in the same manner as the limits are adjusted under section 415(d)',
        base: 'the base period shall be the calendar quarter beginning July 1 of the year of enactment of this Act',
        rounding: 'rounded to the next lowest multiple of $10,000',
      },
    ] as const
    function expectBorrowingAuthority({ citation, url, mechanism, base, rounding }: typeof borrowingAuthorities[number]): void {
      const authority = anchor.authority.find((entry) => entry.citation.includes(citation))
      expect(authority).toBeDefined()
      expect(authority?.kind).toBe('statute')
      expect(authority?.url).toBe(url)
      for (const excerpt of [mechanism, base, rounding]) {
        expect(authority?.quotedText).toContain(excerpt)
      }
      if (citation === 'IRC 414(v)(2)(C)') {
        expect(authority?.quotedText).toContain('the base period taken into account shall be the calendar quarter beginning July 1, 2024')
      }
    }

    it('quotes the 402(g)(4) borrowing mechanism, base and rounding', () => {
      expectBorrowingAuthority(borrowingAuthorities[0])
    })

    it('quotes the 414(v)(2)(C) borrowing mechanism, bases and rounding', () => {
      expectBorrowingAuthority(borrowingAuthorities[1])
    })

    it('quotes the 414(v)(7)(E) borrowing mechanism, base and rounding', () => {
      expectBorrowingAuthority(borrowingAuthorities[2])
    })

    it('quotes the SECURE 2.0 202(a)(2)(B) borrowing mechanism, base and rounding', () => {
      expectBorrowingAuthority(borrowingAuthorities[3])
    })

    it('documents both published annual additions limits without replacing 2026', () => {
      // IRS Notices 2025-67 and 2026-66, first page, 415(c)(1)(A).
      // https://www.irs.gov/pub/irs-drop/n-25-67.pdf
      // https://www.irs.gov/pub/irs-drop/n-26-66.pdf
      const notice2026 = anchor.authority.find((entry) => entry.citation.includes('Notice 2025-67'))
      expect(notice2026?.quotedText).toContain('The limitation for defined contribution plans under section 415(c)(1)(A) is increased in 2026 from $70,000 to $72,000.')
      const notice2027 = anchor.authority.find((entry) => entry.citation.includes('Notice 2026-66'))
      expect(notice2027?.kind).toBe('irsNotice')
      expect(notice2027?.url).toBe('https://www.irs.gov/pub/irs-drop/n-26-66.pdf')
      expect(notice2027?.quotedText).toBe('The limitation for defined contribution plans under section 415(c)(1)(A) is increased in 2027 from $72,000 to $75,000.')
      expect(anchor.statement).toContain('For 2026 that limit is 72,000, up from 70,000.')
      expect(anchor.statement).toContain('For 2027 that limit is 75,000, up from 72,000.')
      expect(packForYear(2027).pack.contributionLimits.section415cLimit).toBe(75_000)
      expect(anchor.classification).toBe('settled')
      expect(anchor.errorDirection).toBeNull()
    })

    it('uses the canonical 415 statute URL and no view.xhtml authorities', () => {
      const statute = anchor.authority.find((entry) => entry.citation.startsWith('IRC 415(d)'))
      expect(statute?.url).toBe('https://uscode.house.gov/us/usc/t26/s415/')
      expect(anchor.authority.every((entry) => !entry.url.includes('view.xhtml'))).toBe(true)
    })
  })

  // The regulation adjusts the 200,000 base like the 415(d) limits but rounds
  // increments down to a multiple of 10,000, and Notice 2025-67 states the cap
  // remains 210,000 for 2026. A pack that fell back to the base would be a
  // whole step low and would refuse a premium the regulation allows.
  describeRule('treas-reg-1-401-a-9-6-q-2-qlac-premium-dollar-limit', {
    readings: { publishedCap2026: 210_000, unadjustedRegulationBase: 200_000 },
    accepted: 'publishedCap2026',
  }, ({ accepted, readings }) => {
    it('carries the published cap on a ten-thousand-dollar step', () => {
      expect(pack.annuities.qlacPremiumCap).toBe(accepted)
      expect(pack.annuities.qlacPremiumCap).not.toBe(readings.unadjustedRegulationBase)
      expect((accepted - readings.unadjustedRegulationBase) % 10_000).toBe(0)
    })
  })
})

describe('trustees default haircut', () => {
  // The 2026 Trustees Report's combined-OASDI intermediate projection:
  // depletion Q3 2034, 83 percent payable (a 17 percent cut). The rejected
  // reading takes the OASI-standalone projection instead - depletion Q4 2032,
  // 78 percent payable - which the conventionRationale deliberately declines.
  describeRule('ssa-2026-trustees-oasdi-depletion-default-haircut', {
    readings: {
      combinedOasdiIntermediate: { fromYear: 2034, cutPct: 17 },
      oasiStandaloneProjection: { fromYear: 2032, cutPct: 22 },
    },
    accepted: 'combinedOasdiIntermediate',
  }, ({ accepted }) => {
    it('defaults to the combined-OASDI depletion projection', () => {
      expect(TRUSTEES_DEFAULT_SS_HAIRCUT).toEqual(accepted)
    })
  })
})
