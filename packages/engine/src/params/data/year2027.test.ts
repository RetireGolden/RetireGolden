/**
 * The 2027 retirement-plan limits, Notice 2026-66, landed as the
 * `irsRetirementPlanLimits` component's 2027 record (decision
 * D-2027-ROLLOVER).
 *
 * Every expected value is read from the notice
 * (https://www.irs.gov/pub/irs-drop/n-26-66.pdf), not from the code:
 *   402(g)(1) elective deferral          24,500 -> 25,500
 *   414(v)(2)(B)(i) age-50 catch-up        8,000 ->  8,500
 *   414(v)(2)(E)(i) ages 60-63 catch-up   11,250 -> 11,750
 *   414(v)(7)(A) Roth catch-up threshold 150,000 -> 155,000
 *     ("for 2026", deciding whether 2027 catch-ups must be Roth)
 *   415(c)(1)(A)                          72,000 -> 75,000
 *   401(a)(17)                           360,000 -> 375,000
 *   219(b)(5)(A) IRA / (B)(ii) catch-up   remain 7,500 / 1,100
 *   408(d)(8)(A) QCD                     111,000 -> 114,000
 *   QLAC premium, 1.401(a)(9)-6(q)(2)(ii) 210,000 -> 220,000
 *
 * Each fixture runs 2027 at an inflation rate high enough that the 2026
 * figure grown by the plan's inflation (the reading before this landing) is
 * a different number from the published one, so the fixtures fail if the
 * 2027 record is removed.
 */
import { expect, it } from 'vitest'

import type { Plan } from '../../model/plan.js'
import { simulatePlan } from '../../projection/simulate.js'
import { basePlan, cash, noTax, validate, wages } from '../../projection/simulate.test-support.js'
import { describeRule } from '../../rules/describeRule.js'
import { componentScale, packForYear } from '../index.js'
import { flatInflationPath } from '../indexingScale.js'

/** One employer 401(k) asking for more than any limit allows, run 2026-2027. */
function contributions2027(opts: {
  dob: string
  inflationPct: number
  priorCalendarYearFicaWages?: number
}): number {
  const plan = basePlan()
  plan.assumptions.inflationPct = opts.inflationPct
  plan.household.people[0]! = { ...plan.household.people[0]!, dob: opts.dob, retirementAge: 70 }
  plan.incomes = [wages(300_000)]
  plan.accounts = [
    cash(1_000_000),
    {
      id: 'k401', name: '401k', type: 'traditional', kind: 'employer',
      ownerPersonId: 'p1', balance: 0, annualReturnPct: 0, annualContribution: 60_000,
      ...(opts.priorCalendarYearFicaWages === undefined
        ? {}
        : { priorCalendarYearFicaWages: opts.priorCalendarYearFicaWages }),
    } as Plan['accounts'][number],
  ]
  const result = simulatePlan(validate(plan), { startYear: 2026, horizonEndYear: 2027, taxCalculator: noTax })
  return result.years.find((row) => row.year === 2027)!.contributions
}

describeRule('irs-notice-2026-66-retirement-plan-limits-2027', {
  // Under 50 in 2027, so only the 402(g)(1) limit binds. At 10% inflation the
  // 2026 limit grown a year is 24,500 x 1.1 = 26,950.
  readings: { published: 25_500, grownFrom2026: 26_950, heldAt2026: 24_500 },
  accepted: 'published',
  note: 'the 402(g)(1) elective deferral limit',
}, ({ accepted, readings }) => {
  it('caps a 2027 deferral at 25,500 whatever the plan inflation', () => {
    const got = contributions2027({ dob: '1990-06-15', inflationPct: 10 })
    expect(got).toBeCloseTo(accepted, 6)
    expect(got).not.toBeCloseTo(readings.grownFrom2026, 6)
    expect(contributions2027({ dob: '1990-06-15', inflationPct: 0 })).toBeCloseTo(accepted, 6)
  })
})

describeRule('irs-notice-2026-66-retirement-plan-limits-2027', {
  // 52 in 2027. Grown from 2026 at 10%: (24,500 + 8,000) x 1.1 = 35,750.
  readings: { published: 34_000, grownFrom2026: 35_750, heldAt2026: 32_500 },
  accepted: 'published',
  note: 'the 414(v)(2)(B)(i) age-50 catch-up',
}, ({ accepted, readings }) => {
  it('allows 25,500 + 8,500 at age 52 in 2027', () => {
    const got = contributions2027({ dob: '1975-06-15', inflationPct: 10 })
    expect(got).toBeCloseTo(accepted, 6)
    expect(got).not.toBeCloseTo(readings.grownFrom2026, 6)
  })
})

describeRule('irs-notice-2026-66-retirement-plan-limits-2027', {
  // 61 in 2027. Grown from 2026 at 10%: the deferral 24,500 x 1.1 = 26,950,
  // and the ages 60-63 amount's increase 11,250 x 0.1 = 1,125 rounds down to
  // 1,000 (414(v)(2)(C)(i)), so 12,250: 39,200 in all.
  readings: { published: 37_250, grownFrom2026: 39_200, heldAt2026: 35_750 },
  accepted: 'published',
  note: 'the 414(v)(2)(E)(i) ages 60-63 catch-up',
}, ({ accepted, readings }) => {
  it('allows 25,500 + 11,750 at age 61 in 2027', () => {
    const got = contributions2027({ dob: '1966-06-15', inflationPct: 10 })
    expect(got).toBeCloseTo(accepted, 6)
    expect(got).not.toBeCloseTo(readings.grownFrom2026, 6)
    expect(got).not.toBeCloseTo(readings.heldAt2026, 6)
  })
})

describeRule('irs-notice-2026-66-retirement-plan-limits-2027', {
  // 52 in 2027 with 152,000 of 2026 FICA wages from the sponsoring employer
  // and no Roth account for the owner. Against Notice 2026-66's 155,000 the
  // wages do not exceed the threshold, so the pre-tax catch-up stands:
  // 25,500 + 8,500 = 34,000. Against 2026's 150,000 (and 150,000 grown at 2%,
  // whose 3,000 increase rounds down to no 5,000 step) the catch-up must be
  // Roth, and with no Roth program it is 0 (T.D. 10033, 1.414(v)-2(b)(2)):
  // 25,500.
  readings: { thresholdIs155k: 34_000, thresholdIs150k: 25_500 },
  accepted: 'thresholdIs155k',
  note: 'the Roth catch-up wage threshold applied to 2026 wages',
}, ({ accepted, readings }) => {
  it('does not subject 152,000 of 2026 wages to the 2027 Roth catch-up mandate', () => {
    const got = contributions2027({ dob: '1975-06-15', inflationPct: 2, priorCalendarYearFicaWages: 152_000 })
    expect(got).toBeCloseTo(accepted, 6)
    expect(got).not.toBeCloseTo(readings.thresholdIs150k, 6)
  })

  it('holds the boundary at 155,000: exactly the threshold does not exceed it, a dollar more does', () => {
    expect(contributions2027({ dob: '1975-06-15', inflationPct: 2, priorCalendarYearFicaWages: 155_000 }))
      .toBeCloseTo(readings.thresholdIs155k, 6)
    expect(contributions2027({ dob: '1975-06-15', inflationPct: 2, priorCalendarYearFicaWages: 155_001 }))
      .toBeCloseTo(readings.thresholdIs150k, 6)
  })
})

describeRule('irs-notice-2026-66-retirement-plan-limits-2027', {
  readings: {
    notice202666: {
      employee401k: 25_500, catchUp50: 8_500, superCatchUp60to63: 11_750,
      rothCatchUpWageThreshold: 155_000, ira: 7_500, iraCatchUp50: 1_100,
      section415cLimit: 75_000, section401a17CompensationLimit: 375_000,
      rothIraPhaseOutStart: { single: 158_000, marriedFilingJointly: 250_000 },
    },
    notice202567: {
      employee401k: 24_500, catchUp50: 8_000, superCatchUp60to63: 11_250,
      rothCatchUpWageThreshold: 150_000, ira: 7_500, iraCatchUp50: 1_100,
      section415cLimit: 72_000, section401a17CompensationLimit: 360_000,
      rothIraPhaseOutStart: { single: 153_000, marriedFilingJointly: 242_000 },
    },
  },
  accepted: 'notice202666',
  note: 'the 2027 view reads every limit the notice publishes, read as published',
}, ({ accepted, readings }) => {
  it('reads the notice’s figures for 2027, unscaled, and 2026’s for 2026', () => {
    const lookup = packForYear(2027)
    expect(lookup.components.irsRetirementPlanLimits).toEqual({
      key: 'irsRetirementPlanLimits', baseYear: 2027, standIn: false, source: 'Notice 2026-66',
    })
    expect(componentScale(lookup, 'irsRetirementPlanLimits', 2027, flatInflationPath(0.1))).toBe(1)
    expect(lookup.pack.contributionLimits).toMatchObject(accepted)
    expect(packForYear(2026).pack.contributionLimits).toMatchObject(readings.notice202567)
  })

  it('grows 2028 from the 2027 figures, not from 2026’s', () => {
    const lookup = packForYear(2028)
    expect(lookup.components.irsRetirementPlanLimits).toMatchObject({ baseYear: 2027, standIn: true })
    expect(lookup.pack.contributionLimits).toMatchObject(accepted)
  })
})

describeRule('irc-408-d-8-A-annual-qcd-limit-2027', {
  readings: { notice202666: 114_000, notice202567: 111_000 },
  accepted: 'notice202666',
}, ({ accepted, readings }) => {
  it('reads the 2027 QCD limit as published', () => {
    expect(packForYear(2027).pack.rmd.qcdAnnualLimit).toBe(accepted)
    expect(packForYear(2026).pack.rmd.qcdAnnualLimit).toBe(readings.notice202567)
  })
})

describeRule('treas-reg-1-401-a-9-6-q-2-qlac-premium-dollar-limit', {
  readings: { notice202666: 220_000, notice202567: 210_000 },
  accepted: 'notice202666',
  note: 'the 2027 premium cap',
}, ({ accepted, readings }) => {
  it('reads the 2027 QLAC premium cap as published', () => {
    expect(packForYear(2027).pack.annuities.qlacPremiumCap).toBe(accepted)
    expect(packForYear(2026).pack.annuities.qlacPremiumCap).toBe(readings.notice202567)
  })
})
