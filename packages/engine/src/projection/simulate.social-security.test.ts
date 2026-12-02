import { describe, expect, it } from 'vitest'

import { describeRule } from '../rules/describeRule.js'

import {
  formerSpouseSchema,
  parsePlan,
  socialSecurityIncomeSchema,
  type IncomeStream,
  type Plan,
} from '../model/plan.js'
import { year2026 } from '../params/data/year2026.js'
import { computePiaFromEarnings, isPiaFromEarningsError } from '../socialSecurity/piaFromEarnings.js'
import { AWI_BY_YEAR } from '../socialSecurity/ssaWageData.js'
import { simulatePlan } from './simulate.js'
import { ssdiNotPayableBeforeFraNeverClaimedWarning, ssdiNotPayableBeforeFraWarning } from './internal/annualSocialSecurity.js'
import { claimFactor } from '../socialSecurity/claimFactor.js'
import {
  basePlan,
  cash,
  noTax,
  socialSecurityIncomeIn,
  testIds,
  validate,
  wages,
} from './simulate.test-support.js'

// The prior-claim worksheet worker (born 1964-01-15, PIA 2,000, claim 62y0m,
// disability onset 65), with optional wages from the start year.
function priorClaimPerson(id: string, name: string, dob: string, planningAge: number): Plan['household']['people'][number] {
  return { id, name, dob, sex: 'average', retirementAge: null, longevity: { planningAge, source: 'manual' } }
}

function priorClaimPlan(options: { wagesAnnual?: number; wagesEndAge?: number; planningAge?: number }): Plan {
  const plan = basePlan()
  plan.household.people = [priorClaimPerson('p1', 'Pat', '1964-01-15', options.planningAge ?? 90)]
  plan.incomes = [{
    type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
    disability: { onsetAge: 65 }, claimAge: { years: 62, months: 0 },
  }]
  if (options.wagesAnnual !== undefined) plan.incomes.push({ ...wages(options.wagesAnnual), endAge: options.wagesEndAge ?? null } as IncomeStream)
  plan.accounts = [cash(2_000_000)]
  return plan
}

function priorClaimRun(plan: Plan, startYear: number): ReturnType<typeof simulatePlan> {
  return simulatePlan(validate(plan), { startYear, taxCalculator: noTax })
}

function yearOf(result: ReturnType<typeof simulatePlan>, year: number): ReturnType<typeof simulatePlan>['years'][number] {
  return result.years.find((candidate) => candidate.year === year)!
}

function cents(value: number): number {
  return Math.round(value * 100) / 100
}

describe('social security', () => {
  // Section 423(a)(2) starts this worker at their full PIA, not the 70-percent
  // retirement factor that would attach to an ordinary age-62 claim. The same
  // PIA carries through the FRA source conversion and the first post-FRA year
  // (no DRC): the worker is 60 in 2026, reaches FRA 67 in 2033, and is 68 in 2034.
  describeRule('usc-42-423-a-2-cfr-20-404-317-ssdi-full-pia-fra-conversion', {
    readings: {
      fullPiaThroughFirstPostFraYear: { beforeFra: 24_000, atFra: 24_000, firstPostFraYear: 24_000 },
      earlyRetirementFactorThroughFirstPostFraYear: { beforeFra: 16_800, atFra: 16_800, firstPostFraYear: 16_800 },
    },
    accepted: 'fullPiaThroughFirstPostFraYear',
    note: 'integer FRA 67 cohort',
  }, ({ accepted, readings }) => {
    it('pays the full PIA during SSDI, at FRA, and in the first post-FRA year', () => {
      const plan = basePlan()
      plan.incomes = [{
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
      }]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const observed = {
        beforeFra: socialSecurityIncomeIn(result, 2026),
        atFra: socialSecurityIncomeIn(result, 2033),
        firstPostFraYear: socialSecurityIncomeIn(result, 2034),
      }

      expect(observed).toEqual(accepted)
      expect(observed).not.toEqual(readings.earlyRetirementFactorThroughFirstPostFraYear)
    })
  })

  // Born 1959 → FRA 66y10m, attained in April 2026. The SSDI schedule places
  // FRA by month (disability months to March 2026, the converted benefit from
  // April). Observe the unreduced-amount path around that month; if the
  // cohort misbehaves, stop and print rather than pin settled.
  describeRule('usc-42-423-a-2-cfr-20-404-317-ssdi-full-pia-fra-conversion', {
    readings: {
      fullPiaAroundNonIntegerFra: { beforeFraYears: 24_000, atFraYears: 24_000, afterFraYears: 24_000 },
      earlyRetirementAroundNonIntegerFra: { beforeFraYears: 16_800, atFraYears: 16_800, afterFraYears: 16_800 },
    },
    accepted: 'fullPiaAroundNonIntegerFra',
    note: '1959 FRA 66y10m cohort',
  }, ({ accepted, readings }) => {
    it('observes the unreduced PIA for a 66y10m FRA cohort around fra.years', () => {
      const plan = basePlan()
      plan.household.people[0] = {
        id: 'p1', name: 'Pat', dob: '1959-06-15', sex: 'average',
        retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
      }
      plan.incomes = [{
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
      }]
      plan.accounts = [cash(2_000_000)]

      // Age 65 in 2024, age 66 (fra.years) in 2025, age 67 in 2026.
      const result = simulatePlan(validate(plan), { startYear: 2024, taxCalculator: noTax })
      const observed = {
        beforeFraYears: socialSecurityIncomeIn(result, 2024),
        atFraYears: socialSecurityIncomeIn(result, 2025),
        afterFraYears: socialSecurityIncomeIn(result, 2026),
      }

      // If this cohort misbehaves around the FRA month, print and stop rather
      // than pinning a settled identity that is not true.
      if (
        observed.beforeFraYears !== 24_000 ||
        observed.atFraYears !== 24_000 ||
        observed.afterFraYears !== 24_000
      ) {
        throw new Error(`1959 FRA 66y10m cohort misbehaved: ${JSON.stringify(observed)}`)
      }

      expect(observed).toEqual(accepted)
      expect(observed).not.toEqual(readings.earlyRetirementAroundNonIntegerFra)
    })
  })

  // The independent check's worker (D-APPROX-FACTS): born 1970-06-15, so FRA
  // 67 is attained in June 2037; PIA 2,000, no COLA; onsetAge 60, so the onset
  // year is 2030. Onset after the 1st of month M: waiting M+1 to M+5, first
  // payable M+6 (42 U.S.C. 423(a)(1), (c)(2); POMS DI 10105.070).
  function ssdiWorkerPlan(disability: { onsetAge: number; onsetMonth?: number }, claimAgeYears = 62): Plan {
    const plan = basePlan()
    plan.household.people[0] = {
      id: 'p1', name: 'Pat', dob: '1970-06-15', sex: 'average',
      retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
    }
    plan.incomes = [{
      type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
      disability, claimAge: { years: claimAgeYears, months: 0 },
    }]
    plan.accounts = [cash(2_000_000)]
    return plan
  }
  const ssdiRun = (plan: Plan) => simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

  // A blank month reads as January 1 (waiting January to May, first payable
  // June: 7 months in 2030), the largest amount the statute allows for the
  // onset year. For a worker whose disability in fact began in mid-March 2030
  // the statute pays September to December, 8,000.
  describeRule('usc-42-423-c-2-ssdi-five-month-waiting-period', {
    readings: {
      marchOnsetStatute: 8_000,
      blankMonthReadAsJanuaryFirst: 14_000,
    },
    accepted: 'marchOnsetStatute',
    produced: 'blankMonthReadAsJanuaryFirst',
    note: 'blank onset month',
  }, ({ accepted, produced }) => {
    it('reads a blank onset month as January 1 and pays seven months in the onset year', () => {
      const observed = socialSecurityIncomeIn(ssdiRun(ssdiWorkerPlan({ onsetAge: 60 })), 2030)

      expect(observed).toBeCloseTo(produced, 6)
      expect(observed).not.toBeCloseTo(accepted, 6)
    })

    it('pays the statute amount once the month is given', () => {
      const result = ssdiRun(ssdiWorkerPlan({ onsetAge: 60, onsetMonth: 3 }))
      expect(socialSecurityIncomeIn(result, 2030)).toBeCloseTo(accepted, 6)
      expect(socialSecurityIncomeIn(result, 2031)).toBeCloseTo(24_000, 6)
    })
  })

  // The month is read as an onset after the 1st. An onset on July 1, 2030 has
  // July as its first waiting month and December 2030 as its first payable
  // month (2,000 in 2030); read as after the 1st, the waiting period is August
  // to December and nothing is paid until January 2031.
  describeRule('usc-42-423-c-2-ssdi-five-month-waiting-period', {
    readings: {
      julyFirstOnsetStatute: 2_000,
      monthReadAsAfterTheFirst: 0,
    },
    accepted: 'julyFirstOnsetStatute',
    produced: 'monthReadAsAfterTheFirst',
    note: 'onset on the 1st',
  }, ({ accepted, produced }) => {
    it('pays nothing in 2030 for a July onset, one month later than an onset on July 1 allows', () => {
      const observed = socialSecurityIncomeIn(ssdiRun(ssdiWorkerPlan({ onsetAge: 60, onsetMonth: 7 })), 2030)

      expect(observed).toBeCloseTo(produced, 6)
      expect(observed).not.toBeCloseTo(accepted, 6)
    })
  })

  // At the full-retirement-age edge the one-month limit decides whether there
  // is a disability benefit at all. An onset on December 1, 2036 has December
  // to April as its waiting period, May 2037 as its one disability month and
  // the automatic conversion from June (42 U.S.C. 402(a)(3)): 8 x 2,000 in 2037.
  // Read as after the 1st, the first payable month would be June 2037, the FRA
  // month itself, so there is no disability benefit and the claim at 70 governs.
  describeRule('usc-42-423-c-2-ssdi-five-month-waiting-period', {
    readings: {
      decemberFirstOnsetStatute: 16_000,
      noDisabilityBenefitClaimAtSeventy: 0,
    },
    accepted: 'decemberFirstOnsetStatute',
    produced: 'noDisabilityBenefitClaimAtSeventy',
    note: 'full retirement age edge',
  }, ({ accepted, produced }) => {
    it('falls through to the claim age, with a warning, when the first payable month is the FRA month', () => {
      const result = ssdiRun(ssdiWorkerPlan({ onsetAge: 66, onsetMonth: 12 }, 70))
      const observed = socialSecurityIncomeIn(result, 2037)

      expect(observed).toBeCloseTo(produced, 6)
      expect(observed).not.toBeCloseTo(accepted, 6)
      expect(result.warnings).toContain(ssdiNotPayableBeforeFraWarning('Pat'))
      // The engine's claim-year convention pays 12 months at 70 in 2040
      // (1.24 x 2,000 x 12); the statute starts in June 2040 (17,360).
      expect(socialSecurityIncomeIn(result, 2040)).toBeCloseTo(29_760, 6)
    })

    it('pays one disability month and converts at FRA for a November 2036 onset', () => {
      const result = ssdiRun(ssdiWorkerPlan({ onsetAge: 66, onsetMonth: 11 }, 70))
      const y2037 = result.years.find((row) => row.year === 2037)!
      expect(y2037.incomes.socialSecurity).toBeCloseTo(16_000, 6)
      expect(y2037.ssdiPaid).toBeCloseTo(2_000, 6)
      expect(result.warnings).not.toContain(ssdiNotPayableBeforeFraWarning('Pat'))
    })
  })

  it("names the person whose disability date leaves no disability month, so a couple's two streams are told apart", () => {
    // Pat's December 2036 onset leaves none (first payable June 2037, her FRA
    // month); Sam, born the same day, has a 2030 onset and is paid SSDI.
    const plan = ssdiWorkerPlan({ onsetAge: 66, onsetMonth: 12 }, 70)
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people.push({
      id: 'p2', name: 'Sam', dob: '1970-06-15', sex: 'average',
      retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
    })
    plan.incomes.push({
      type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 2_000, earnings: null,
      disability: { onsetAge: 60, onsetMonth: 3 }, claimAge: { years: 62, months: 0 },
    })
    const result = ssdiRun(plan)
    expect(result.warnings).toContain(ssdiNotPayableBeforeFraWarning('Pat'))
    expect(result.warnings).not.toContain(ssdiNotPayableBeforeFraWarning('Sam'))
    expect(ssdiNotPayableBeforeFraWarning('Pat')).toBe(
      "The date Pat's disability began leaves no Social Security disability month before full retirement age (the first payment would fall at or after it), so Pat's benefit is priced as a retirement claim at the claim age.",
    )
  })

  it('says the stream was priced as never claimed, not as a retirement claim, when the worker died before the claim age', () => {
    // Pat, born 1960-06-15 (FRA 67, June 2027), has a December 2026 onset:
    // first payable June 2027, her FRA month, so there is no disability month.
    // She claims at 70 (2030) but has a life age of 62: she died in 2022,
    // before the projection starts and before 2030. Her stream is then priced
    // as never claimed, Sam's widow benefit on the benefit Pat would have had
    // for the month before her death (402(e)(2)(C)), so the warning says that
    // and not that the benefit is priced as a retirement claim at the claim age.
    const plan = ssdiWorkerPlan({ onsetAge: 66, onsetMonth: 12 }, 70)
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people[0] = { ...plan.household.people[0]!, dob: '1960-06-15', longevity: { planningAge: 62, source: 'manual' } }
    plan.household.people.push({
      id: 'p2', name: 'Sam', dob: '1960-06-15', sex: 'average',
      retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
    })
    plan.incomes.push({
      type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 500, earnings: null,
      claimAge: { years: 67, months: 0 },
    })
    const result = ssdiRun(plan)
    expect(result.warnings).toContain(ssdiNotPayableBeforeFraNeverClaimedWarning('Pat'))
    expect(result.warnings).not.toContain(ssdiNotPayableBeforeFraWarning('Pat'))
    expect(ssdiNotPayableBeforeFraNeverClaimedWarning('Pat')).toBe(
      "The date Pat's disability began leaves no Social Security disability month before full retirement age (the first payment would fall at or after it), and Pat died before the claim age, so the survivor benefit is priced as if Pat never claimed.",
    )
  })

  // Hand worksheet (42 U.S.C. 402(q)(1), (q)(2), (q)(7)(F), 423(a)(2), (c)(2)).
  // Worker born 1964-01-15: FRA 67y0m, attained January 2031. PIA 2,000, flat
  // dollars. Claim 62y0m: first old-age month January 2026, 60 months before
  // FRA, so 36 x 5/9% + 24 x 5/12% = 30% and 1,400.00/month: 16,800.00 a year
  // in 2026 to 2028. Disability onset 65 with a blank month reads as January 1,
  // 2029; waiting January to May, first payable DIB month June 2029.
  // 402(q)(2): the DIB is reduced as if retirement age were attained in June
  // 2029, so the reduction months are January 2026 to May 2029 = 41:
  // 36 x 5/9% + 5 x 5/12% = 20% + 2.08333% = 22.08333%, factor 0.7791666...,
  // 1,558.333.../month. 2029: January to May old-age 5 x 1,400 = 7,000.00,
  // June to December DIB 7 x 1,558.333 = 10,908.33 (the SSDI part), total
  // 17,908.33. 2030: 12 x 1,558.333 = 18,700.00. From January 2031 the
  // converted old-age benefit keeps the same reduction (402(q)(7)(F) leaves the
  // DIB months out of the adjusted reduction period): 18,700.00.
  // Rejected readings: full-PIA DIB that ignores the prior claim (the engine
  // before this change); the 70% old-age benefit running through the
  // disability; at FRA reverting to the 70% claim-age factor or to the full
  // PIA; a 36-month reduction that ignores the waiting period (80%).
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      reducedRetirementThenQ2ReducedDib: {
        y2026: 16_800, y2028: 16_800, y2029: 17_908.33, ssdi2029: 10_908.33, y2030: 18_700, y2031: 18_700,
      },
      fullPiaDibIgnoringPriorClaim: {
        y2026: 0, y2028: 0, y2029: 14_000, ssdi2029: 14_000, y2030: 24_000, y2031: 24_000,
      },
      reducedRetirementContinuesThroughDisability: {
        y2026: 16_800, y2028: 16_800, y2029: 16_800, ssdi2029: 0, y2030: 16_800, y2031: 16_800,
      },
      fraRevertsToClaimAgeFactor: {
        y2026: 16_800, y2028: 16_800, y2029: 17_908.33, ssdi2029: 10_908.33, y2030: 18_700, y2031: 16_800,
      },
      fraRevertsToFullPia: {
        y2026: 16_800, y2028: 16_800, y2029: 17_908.33, ssdi2029: 10_908.33, y2030: 18_700, y2031: 24_000,
      },
      thirtySixMonthReductionIgnoringWaitingPeriod: {
        y2026: 16_800, y2028: 16_800, y2029: 18_200, ssdi2029: 11_200, y2030: 19_200, y2031: 19_200,
      },
    },
    accepted: 'reducedRetirementThenQ2ReducedDib',
  }, ({ accepted }) => {
    it('pays the reduced old-age benefit before disability, then a DIB reduced for the months of the earlier claim', () => {
      const plan = basePlan()
      plan.household.people[0] = {
        id: 'p1', name: 'Pat', dob: '1964-01-15', sex: 'average',
        retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
      }
      plan.incomes = [{
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 65 }, claimAge: { years: 62, months: 0 },
      }]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const cents = (value: number): number => Math.round(value * 100) / 100
      const observed = {
        y2026: cents(socialSecurityIncomeIn(result, 2026)),
        y2028: cents(socialSecurityIncomeIn(result, 2028)),
        y2029: cents(socialSecurityIncomeIn(result, 2029)),
        ssdi2029: cents(result.years.find((year) => year.year === 2029)!.ssdiPaid),
        y2030: cents(socialSecurityIncomeIn(result, 2030)),
        y2031: cents(socialSecurityIncomeIn(result, 2031)),
      }

      expect(observed).toEqual(accepted)
    })
  })

  // The guard: a claim at 66y0m (first old-age month January 2030) comes after
  // the first payable DIB month (June 2029), so 402(q)(2) has no earlier
  // old-age month to carry and the DIB is the full PIA (423(a)(2)): 7 x 2,000
  // = 14,000 in 2029 and 24,000 in 2030. Applying the 66y0m claim's own
  // reduction (12 months, 6.667%, 1,866.67/month) would give 22,400 in 2030.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      fullPiaWithNoEarlierClaim: { y2029: 14_000, y2030: 24_000 },
      claimAgeReductionApplied: { y2029: 13_066.67, y2030: 22_400 },
    },
    accepted: 'fullPiaWithNoEarlierClaim',
    note: 'claim after the first disability month',
  }, ({ accepted }) => {
    it('pays the full PIA when the claim age falls after the first disability month', () => {
      const plan = basePlan()
      plan.household.people[0] = {
        id: 'p1', name: 'Pat', dob: '1964-01-15', sex: 'average',
        retirementAge: null, longevity: { planningAge: 90, source: 'manual' },
      }
      plan.incomes = [{
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 65 }, claimAge: { years: 66, months: 0 },
      }]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const cents = (value: number): number => Math.round(value * 100) / 100
      expect({
        y2029: cents(socialSecurityIncomeIn(result, 2029)),
        y2030: cents(socialSecurityIncomeIn(result, 2030)),
      }).toEqual(accepted)
    })
  })

  // A spouse on the same worker's record. Both born 1964-01-15 (FRA 67y0m),
  // both claim at 62y0m (January 2026); the spouse's own PIA is 0. 402(b)(1)
  // qualifies the spouse of an individual entitled to old-age benefits, so the
  // spouse benefit starts with the worker's January 2026 claim, at the spouse's
  // age 62y0m: 60 months early, 36 x 25/36% + 24 x 5/12% = 35%, so
  // 0.65 x (50% x 2,000) = 650/month, 7,800 a year. The retirement family
  // maximum and, during disability months, the 150-percent disability ceiling
  // (3,000 for an entered PIA) both leave at least 1,000 of room above the
  // worker's 2,000 PIA, so neither binds. 2026: worker 16,800 + spouse 7,800 =
  // 24,600. 2030: worker 18,700 + spouse 7,800 = 26,500. The rejected reading
  // starts the spouse benefit only at the worker's first disability month
  // (June 2029, spouse age 65y5m, 19 months early: 1 - 19 x 25/36% =
  // 0.8680555..., 868.06/month): nothing in 2026 beyond the worker's 16,800,
  // and 18,700 + 10,416.67 = 29,116.67 in 2030.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      spouseEntitledFromEarlierOldAgeClaim: { y2026: 24_600, y2030: 26_500 },
      spouseEntitledOnlyFromFirstDisabilityMonth: { y2026: 16_800, y2030: 29_116.67 },
    },
    accepted: 'spouseEntitledFromEarlierOldAgeClaim',
    note: 'spouse on the worker record',
  }, ({ accepted }) => {
    it('starts the spouse benefit with the worker\'s earlier reduced old-age claim', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Pat', dob: '1964-01-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Sam', dob: '1964-01-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 65 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const cents = (value: number): number => Math.round(value * 100) / 100
      expect({
        y2026: cents(socialSecurityIncomeIn(result, 2026)),
        y2030: cents(socialSecurityIncomeIn(result, 2030)),
      }).toEqual(accepted)
    })
  })

  // The earnings test's deduction months before disability leave the 402(q)(2)
  // reduction period (402(q)(7)(A)). The worksheet worker (born 1964-01-15,
  // PIA 2,000, claim 62y0m, onset 65, first DIB month June 2029) earns 28,480
  // in 2026 only. 2026 below-FRA exempt amount 24,480 (flat dollars): excess
  // (28,480 - 24,480) / 2 = 2,000, withheld from January (1,400) and February
  // (600), so two deduction months: 2026 pays 16,800 - 2,000 = 14,800. The
  // credits change no old-age month before FRA (20 CFR 404.412(b): the
  // adjustment takes effect at FRA), so 2027 and 2028 stay 16,800. The DIB
  // reduction months are 41 - 2 = 39: 36 x 5/9% + 3 x 5/12% = 21.25%, factor
  // 0.7875, 1,575.00/month. 2029: 5 x 1,400 + 7 x 1,575 = 7,000 + 11,025 =
  // 18,025 (SSDI 11,025); 2030: 12 x 1,575 = 18,900. Ignoring the credits
  // keeps the 41-month DIB of the first worksheet (17,908.33; 18,700).
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      deductionMonthsLeaveReductionPeriod: { y2026: 14_800, y2028: 16_800, y2029: 18_025, ssdi2029: 11_025, y2030: 18_900 },
      deductionMonthsIgnored: { y2026: 14_800, y2028: 16_800, y2029: 17_908.33, ssdi2029: 10_908.33, y2030: 18_700 },
    },
    accepted: 'deductionMonthsLeaveReductionPeriod',
    note: 'earnings-test credits before disability',
  }, ({ accepted }) => {
    it('takes the earnings test\'s deduction months out of the reduction the DIB carries', () => {
      const result = priorClaimRun(priorClaimPlan({ wagesAnnual: 28_480, wagesEndAge: 63 }), 2026)
      expect({
        y2026: cents(socialSecurityIncomeIn(result, 2026)),
        y2028: cents(socialSecurityIncomeIn(result, 2028)),
        y2029: cents(socialSecurityIncomeIn(result, 2029)),
        ssdi2029: cents(yearOf(result, 2029).ssdiPaid),
        y2030: cents(socialSecurityIncomeIn(result, 2030)),
      }).toEqual(accepted)
    })
  })

  // SGA suspends disability benefits (425(a)), not the old-age months before
  // the first disability month. The worksheet worker starts in 2029 and earns
  // 22,000 that year: above 12 x the 1,770 SGA amount (21,240)
  // from SSA 91 FR 67380, so the June to
  // December DIB is suspended, and below the 25,560 exempt amount, so the
  // earnings test takes nothing from the January to May old-age months:
  // 5 x 1,400 = 7,000, SSDI 0. With no wages in 2030 the DIB is paid:
  // 12 x 1,558.33 = 18,700.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      sgaSuspendsDisabilityMonthsOnly: { y2029: 7_000, ssdi2029: 0, y2030: 18_700 },
      sgaSuspendsWholeYear: { y2029: 0, ssdi2029: 0, y2030: 18_700 },
    },
    accepted: 'sgaSuspendsDisabilityMonthsOnly',
    note: 'SGA in the first disability year',
  }, ({ accepted }) => {
    it('keeps the old-age months before the first disability month when SGA suspends the DIB', () => {
      const result = priorClaimRun(priorClaimPlan({ wagesAnnual: 22_000, wagesEndAge: 66 }), 2029)
      expect({
        y2029: cents(socialSecurityIncomeIn(result, 2029)),
        ssdi2029: cents(yearOf(result, 2029).ssdiPaid),
        y2030: cents(socialSecurityIncomeIn(result, 2030)),
      }).toEqual(accepted)
    })
  })

  // The spouse benefit on his record is suspended with his DIB (425(a)) only
  // from the first disability month. The SGA case above with Sam (born
  // 1964-01-15, PIA 0, claim 62) on the worker's record: 650/month (the
  // spouse worksheet above). 2029: Pat 7,000; Sam January to May 5 x 650 =
  // 3,250, June to December suspended: 10,250. Suspending Sam's whole year
  // with the worker's gives 7,000; not suspending it gives 14,800; the engine
  // before this change suspended both whole years: 0.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      spouseSuspendedFromFirstDisabilityMonth: { y2029: 10_250 },
      spouseSuspendedWholeYear: { y2029: 7_000 },
      spouseNotSuspended: { y2029: 14_800 },
      bothSuspendedWholeYear: { y2029: 0 },
    },
    accepted: 'spouseSuspendedFromFirstDisabilityMonth',
    note: 'spouse under SGA in the first disability year',
  }, ({ accepted }) => {
    it('suspends the spouse benefit on his record only from his first disability month', () => {
      const plan = priorClaimPlan({ wagesAnnual: 22_000, wagesEndAge: 66 })
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people.push(priorClaimPerson('p2', 'Sam', '1964-01-15', 90))
      plan.incomes.push({ type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 62, months: 0 } })
      expect({ y2029: cents(socialSecurityIncomeIn(priorClaimRun(plan, 2029), 2029)) }).toEqual(accepted)
    })
  })

  // The earnings test charges the old-age months before the first disability
  // month in its year, and its deduction months there shorten the DIB's
  // reduction. Worker born 1959-12-15: FRA 66y10m, October 2026; PIA 2,000.
  // Claim 62y0m (December 2021), 58 months early: 36 x 5/9% + 22 x 5/12% =
  // 29.1667%, 1,416.67/month. Onset December of the year he is 66 (2025):
  // first DIB month June 2026, so 54 months of old-age entitlement before it.
  // 2026 wages 100,000; in the FRA year only earnings before the FRA month
  // count, 100,000 x 9/12 = 75,000, against the 65,160 exempt amount at one
  // dollar in three: 3,280, withheld from January, February and part of
  // March: three deduction months. DIB reduction 54 - 3 = 51 months: 20% +
  // 15 x 5/12% = 26.25%, 1,475.00/month. SGA does not reach the year that
  // holds the FRA month. 2026: 5 x 1,416.67 - 3,280 + 4 x 1,475 (June to
  // September, SSDI 5,900) + 3 x 1,475 (converted, October to December) =
  // 14,128.33; 2027: 12 x 1,475 = 17,700. With no earnings test on those
  // months: 7,083.33 + 7 x 1,450 (54 months, 27.5%) = 17,233.33 and 17,400;
  // with the test but no credits: 13,953.33 and 17,400.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      earningsTestOnOldAgeMonthsWithCredits: { y2026: 14_128.33, ssdi2026: 5_900, withheld2026: 3_280, y2027: 17_700 },
      noEarningsTestInDisabilityYear: { y2026: 17_233.33, ssdi2026: 5_800, withheld2026: 0, y2027: 17_400 },
      earningsTestWithoutCredits: { y2026: 13_953.33, ssdi2026: 5_800, withheld2026: 3_280, y2027: 17_400 },
    },
    accepted: 'earningsTestOnOldAgeMonthsWithCredits',
    note: 'earnings test in the first disability year',
  }, ({ accepted }) => {
    it('charges the old-age months before the first disability month and credits their deduction months', () => {
      const plan = priorClaimPlan({ wagesAnnual: 100_000, wagesEndAge: 68 })
      plan.household.people[0] = { ...plan.household.people[0]!, dob: '1959-12-15' }
      plan.incomes[0] = { ...plan.incomes[0]!, disability: { onsetAge: 66, onsetMonth: 12 } } as IncomeStream
      const result = priorClaimRun(plan, 2026)
      expect({
        y2026: cents(socialSecurityIncomeIn(result, 2026)),
        ssdi2026: cents(yearOf(result, 2026).ssdiPaid),
        withheld2026: cents(yearOf(result, 2026).ssEarningsTestWithheld),
        y2027: cents(socialSecurityIncomeIn(result, 2027)),
      }).toEqual(accepted)
    })
  })

  // ssdiPaid holds the disabled worker's own disability-month dollars only.
  // Pat is the worksheet worker; Sam, also born 1964-01-15, has PIA 5,000 and
  // an ordinary claim at 62 (3,500/month). Pat's spouse excess on Sam's record
  // is (2,500 - 2,000) x 0.65 = 325/month all year. 2029: Sam 42,000; Pat
  // 7,000 + 10,908.33 + 3,900 = 21,808.33; total 63,808.33, of which SSDI is
  // the June to December DIB, 10,908.33. The rejected reading applies Pat's
  // own-stream ratio 10,908.33 / 17,908.33 to her whole paid year,
  // 21,808.33 x that = 13,283.90.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      ownDisabilityMonthsOnly: { y2029: 63_808.33, ssdi2029: 10_908.33 },
      ownRatioOfWholePaidYear: { y2029: 63_808.33, ssdi2029: 13_283.9 },
    },
    accepted: 'ownDisabilityMonthsOnly',
    note: 'SSDI dollars beside a spouse excess',
  }, ({ accepted }) => {
    it('counts only the own disability-month dollars as SSDI beside a spouse excess', () => {
      const plan = priorClaimPlan({})
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people.push(priorClaimPerson('p2', 'Sam', '1964-01-15', 90))
      plan.incomes.push({ type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 5_000, earnings: null, claimAge: { years: 62, months: 0 } })
      const result = priorClaimRun(plan, 2026)
      expect({
        y2029: cents(socialSecurityIncomeIn(result, 2029)),
        ssdi2029: cents(yearOf(result, 2029).ssdiPaid),
      }).toEqual(accepted)
    })
  })

  // A widow(er) on a worker whose DIB was reduced for a prior claim takes the
  // widow's limit (402(e)(2)(D)): the larger of his benefit, 1,558.33, and
  // 82.5% of his PIA, 1,650. The worksheet worker dies in December 2030 (life
  // age 66); Sam, born 1950-01-15 and long past survivor FRA, has PIA 0.
  // 2031: 12 x 1,650 = 19,800. A worker never counted as reduced would leave
  // Sam the unreduced 2,000 (24,000); paying only his benefit gives 18,700.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      widowLimitOnReducedWorker: { y2031: 19_800 },
      workerNeverReduced: { y2031: 24_000 },
      deceasedBenefitOnly: { y2031: 18_700 },
    },
    accepted: 'widowLimitOnReducedWorker',
    note: 'survivor after a reduced DIB',
  }, ({ accepted }) => {
    it('holds the widow benefit to the widow\'s limit after a reduced DIB', () => {
      const plan = priorClaimPlan({ planningAge: 66 })
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people.push(priorClaimPerson('p2', 'Sam', '1950-01-15', 95))
      plan.incomes.push({ type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 70, months: 0 } })
      const result = priorClaimRun(plan, 2026)
      expect({ y2031: cents(socialSecurityIncomeIn(result, 2031)) }).toEqual(accepted)
    })
  })

  // A worker who dies before his first disability month was never entitled to
  // the DIB; his survivor is priced on his old-age claim. The worksheet
  // worker earns 200,000 in 2026 and 2027: every month is withheld (24
  // deduction months), and he dies in December 2027 (life age 63). From his
  // FRA his benefit would be credited to age 64y0m, 36 months early, 1,600;
  // before it, 1,400. Sam (born 1950-01-15, PIA 0) takes the widow's limit,
  // the larger of that and 82.5% x 2,000 = 1,650: 19,800 in 2032. Pricing him
  // as if the DIB had begun in June 2029 (41 - 24 = 17 reduction months,
  // 9.444%, 1,811.11) would give 21,733.33.
  describeRule('usc-42-423-a-2-402-q-retirement-claim-before-disability-onset', {
    readings: {
      oldAgeClaimPricesSurvivor: { y2032: 19_800 },
      futureDibPricesSurvivor: { y2032: 21_733.33 },
    },
    accepted: 'oldAgeClaimPricesSurvivor',
    note: 'death before the first disability month',
  }, ({ accepted }) => {
    it('prices the survivor on the old-age claim when the worker dies before his first disability month', () => {
      const plan = priorClaimPlan({ wagesAnnual: 200_000, wagesEndAge: 64, planningAge: 63 })
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people.push(priorClaimPerson('p2', 'Sam', '1950-01-15', 95))
      plan.incomes.push({ type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 70, months: 0 } })
      const result = priorClaimRun(plan, 2026)
      expect({ y2032: cents(socialSecurityIncomeIn(result, 2032)) }).toEqual(accepted)
    })
  })

  // Section 403(a)(6) gives the DI household a maximum of
  // min(max(85% x 500 AIME, 100% x 450 PIA), 150% x 450 PIA) = 450/month.
  // A worker PIA of 450 plus a spouse auxiliary of 225 therefore caps at
  // 450/month = 5,400/year. The PIA here is entered, so the plan holds no AIME
  // (the needs-fact residue of the record): the engine takes the 150 percent
  // ceiling, 675/month, which lets the 675/month sum through, and the
  // household observably receives 8,100/year.
  describeRule('usc-42-403-a-6-ssdi-family-maximum', {
    readings: {
      disabilityAimeMaximum: 5_400,
      ceilingWithoutAime: 8_100,
    },
    accepted: 'disabilityAimeMaximum',
    produced: 'ceilingWithoutAime',
    note: 'an entered PIA, with no AIME',
  }, ({ accepted, produced }) => {
    it('takes the 150 percent ceiling for an SSDI worker whose PIA is entered', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Spouse', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 450, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const observed = socialSecurityIncomeIn(result, 2026)

      expect(observed).toBeCloseTo(produced, 6)
      expect(observed).not.toBeCloseTo(accepted, 6)
    })
  })

  // The disability maximum from an earnings history (oracle, 42 U.S.C.
  // 403(a)(6); 20 CFR 404.403(d-1)). The worker, born 1964-06-15, attains 62
  // and becomes disabled in 2026 (onset January, read as after the 1st, so the
  // waiting period is February to June and the first payable month is July
  // 2026; 42 U.S.C. 423(c)(2)). Disability in the year of 62 keeps the
  // disability computation equal to the retirement one: the year of
  // eligibility is 2026 either way, the indexing year 2024 (415(b)(3)(A)), the
  // elapsed years 1986 to 2025, forty, and the dropout five both ways (one
  // fifth of 40 capped at five, 415(b)(2)(A)), so 35 computation years.
  //
  // Earnings in each of the fourteen years 2004 to 2017 equal that year's
  // national average wage index, so each indexes to the 2024 index, 69,846.57
  // (SSA, ssa.gov/oact/cola/AWI.html), below every year's wage base:
  //   AIME = floor(14 x 69,846.57 / 420) = floor(2,328.22) = 2,328
  //   (indexing to the nearer penny, 20 CFR 404.211(d)(3), or to the dollar,
  //   as the engine does, gives the same 2,328)
  //   PIA, 2026 bend points 1,286 / 7,749 (ssa.gov/oact/cola/bendpoints.html):
  //     0.90 x 1,286 + 0.32 x (2,328 - 1,286) = 1,157.40 + 333.44 = 1,490.84,
  //     decreased to the dime, 1,490.80; no cost-of-living increase applies
  //     before 2026, the year of eligibility and the first projected year.
  //   Disability maximum: 85% x 2,328 = 1,978.80, above the PIA and below
  //     150% x 1,490.80 = 2,236.20, so 1,978.80; room 1,978.80 - 1,490.80 = 488.00.
  // The spouse, born 1958-06-15, has no benefit of her own and claims at 67
  // (in 2025), after her full retirement age of 66 and 8 months, so her
  // benefit is half the PIA, 745.40, held to the room: 488.00, unreduced.
  // 2027, a full year: 12 x 1,490.80 + 12 x 488.00 = 17,889.60 + 5,856.00 = 23,745.60.
  // 2026, July to December for both: 6 x (1,490.80 + 488.00) = 11,872.80.
  // The retirement and survivor maximum (2026 family bend points 1,643 /
  // 2,371 / 3,093): 1.50 x 1,490.80 = 2,236.20, room 745.40, so the spouse
  // would get her whole 745.40: 2027 = 17,889.60 + 8,944.80 = 26,834.40.
  // 2031 holds his full retirement age (67, June 2031): January to May under
  // the disability maximum, 5 x 1,978.80 = 9,894.00, and June to December
  // under the retirement and survivor maximum on the bend points of his
  // disability's year of eligibility, 2026 (403(a)(2)(D)), 2,236.20 a month,
  // 7 x 2,236.20 = 15,653.40: 25,547.40. Held to the disability maximum all
  // year it would be 23,745.60; to the retirement maximum all year, 26,834.40.
  // The same worker with the PIA of 1,490.80 entered instead: the engine has no
  // AIME and takes the 150 percent ceiling, 2,236.20, so 2027 pays 26,834.40
  // where the statute, on the same AIME of 2,328, pays 23,745.60.
  describeRule('usc-42-403-a-6-ssdi-family-maximum', {
    readings: {
      statute: { fromEarnings2027: 23_745.6, fromEarningsFraYear: 25_547.4, entered2027: 23_745.6 },
      ceilingWithoutAime: { fromEarnings2027: 23_745.6, fromEarningsFraYear: 25_547.4, entered2027: 26_834.4 },
    },
    accepted: 'statute',
    produced: 'ceilingWithoutAime',
    note: 'from an earnings history, through his full retirement age',
  }, ({ accepted, produced }) => {
    const disabilityMaximum = { fullYear: 23_745.6, firstYear: 11_872.8 }
    const retirementMaximum = { fullYear: 26_834.4, firstYear: 13_417.2 }
    const earnings = Array.from({ length: 14 }, (_, index) => ({ year: 2004 + index, amount: AWI_BY_YEAR[2004 + index]! }))
    const household = (piaMonthly: number | null) => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Spouse', dob: '1958-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly, earnings: piaMonthly === null ? earnings : null,
          disability: { onsetAge: 62, onsetMonth: 1 }, claimAge: { years: 70, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]
      return simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    }

    it('holds the spouse to 85 percent of the AIME the earnings history gives, until his full retirement age', () => {
      // The inputs the worksheet rests on, from the earnings computation itself.
      const computed = computePiaFromEarnings({ dobYear: 1964, dobMonth: 6, dobDay: 15, earnings, lastEarningsYear: 2017, projection: null })
      if (isPiaFromEarningsError(computed)) throw new Error(computed.message)
      expect(computed.aime).toBe(2_328)
      expect(computed.piaMonthly).toBeCloseTo(1_490.8, 9)

      const result = household(null)
      expect(socialSecurityIncomeIn(result, 2026)).toBeCloseTo(disabilityMaximum.firstYear, 6)
      expect(socialSecurityIncomeIn(result, 2026)).not.toBeCloseTo(retirementMaximum.firstYear, 0)
      expect(socialSecurityIncomeIn(result, 2027)).toBeCloseTo(accepted.fromEarnings2027, 6)
      expect(socialSecurityIncomeIn(result, 2027)).not.toBeCloseTo(retirementMaximum.fullYear, 0)
      expect(socialSecurityIncomeIn(result, 2031)).toBeCloseTo(accepted.fromEarningsFraYear, 6)
      expect(socialSecurityIncomeIn(result, 2031)).not.toBeCloseTo(disabilityMaximum.fullYear, 0)
      expect(socialSecurityIncomeIn(result, 2031)).not.toBeCloseTo(retirementMaximum.fullYear, 0)
    })

    it('takes the ceiling for the same PIA entered, with no AIME', () => {
      const observed = socialSecurityIncomeIn(household(1_490.8), 2027)
      expect(observed).toBeCloseTo(produced.entered2027, 6)
      expect(observed).not.toBeCloseTo(accepted.entered2027, 0)
    })
  })

  // Section 402(c)(1) makes the spouse eligible on a living disabled worker's
  // record without waiting for the worker's ordinary claimAge, and section 425(a)
  // suspends auxiliaries when the worker's disability benefit is suspended for
  // wages above annual SGA. Both cases have an entered PIA of 2,000 and a
  // spouse with no own benefit, at her full retirement age (66 and 10 months,
  // born 1959) by her claim at 67, so her benefit is half the PIA, 1,000 a
  // month, unreduced. The family maximum leaves room for all of it: an entered
  // PIA is held to its 150 percent ceiling, 3,000 (room 1,000), and the
  // statute's own maximum is the same, since a PIA of 2,000 on any recent bend
  // points (2025: 1,226 / 7,391, AIME about 4,028) has 85 percent of its AIME
  // above 150 percent of it.
  //   gate: the worker (born 1967, disabled January 2025, first paid June 2025)
  //     is on disability benefits all 2026: 24,000 + 12 x 1,000 = 36,000. The
  //     former engine waited for his claim age of 62 (2029): 24,000.
  //   suspension: wages of 20,281 exceed 12 x the 2026 SGA of 1,690 = 20,280,
  //     so the worker's 2026 benefit is suspended, and with it the spouse's on
  //     his record: 0. The former engine paid the spouse 12,000.
  //   below her full retirement age: the same worker, claim age 70, and a
  //     spouse born 1963-01-02 (full retirement age 67, January 2030) who
  //     claims at 62 in January 2025. Her spouse benefit starts with his, June
  //     2025, and is reduced for her age then: 42 U.S.C. 402(q)(1) reduces it
  //     when "the first month for which an individual is entitled to ... [a]
  //     wife's ... insurance benefit is a month before" retirement age, and
  //     402(q)(6)(A)(ii) starts the reduction period with that month. That is
  //     55 months before January 2030; SSA's spouse reduction, 25/36 of 1
  //     percent for each of the first 36 months and 5/12 of 1 percent for each
  //     further month (ssa.gov/benefits/retirement/planner/applying7.html),
  //     takes 25 % + 19 x 5/12 % = 32.9167 %, so 1,000 x 0.670833 = 670.83 a
  //     month, and 2026 pays 24,000 + 12 x 670.8333 = 24,000 + 8,050 = 32,050. Reduced at his retirement claim month (2037, past her full
  //     retirement age) it would be 36,000; at her own claim month (60 months
  //     early, 35 %), 24,000 + 7,800 = 31,800. The former engine paid her
  //     nothing before his claim age: 24,000.
  describeRule('usc-42-402-c-2-ssdi-spouse-auxiliary', {
    readings: {
      statute: { claimAgeGate: 36_000, suspension: 0, belowFullRetirementAge: 32_050 },
      formerEngine: { claimAgeGate: 24_000, suspension: 12_000, belowFullRetirementAge: 24_000 },
    },
    accepted: 'statute',
  }, ({ accepted, readings }) => {
    it('starts the SSDI spouse auxiliary with the worker\'s disability benefit, not his claimAge', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        // Onset at 58 in 2025, so 2026 is a full year of disability benefits.
        { id: 'p1', name: 'Disabled worker', dob: '1967-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Eligible spouse', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const observed = socialSecurityIncomeIn(result, 2026)

      expect(observed).toBeCloseTo(accepted.claimAgeGate, 6)
      expect(observed).not.toBeCloseTo(readings.formerEngine.claimAgeGate, 6)
    })

    it('reduces a spouse below her full retirement age from the worker\'s first disability month', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1967-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Younger spouse', dob: '1963-01-02', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 70, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const observed = socialSecurityIncomeIn(simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }), 2026)
      expect(observed).toBeCloseTo(accepted.belowFullRetirementAge, 6)
      expect(observed).not.toBeCloseTo(readings.formerEngine.belowFullRetirementAge, 0)
      // Reduced at his retirement claim month, or at her own claim month.
      expect(observed).not.toBeCloseTo(36_000, 0)
      expect(observed).not.toBeCloseTo(31_800, 0)
    })

    it('suspends the spouse on the SSDI worker\'s record with him when wages exceed annual SGA', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Eligible spouse', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        wages(20_281),
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const observed = socialSecurityIncomeIn(result, 2026)

      expect(observed).toBeCloseTo(accepted.suspension, 6)
      expect(observed).not.toBeCloseTo(readings.formerEngine.suspension, 6)
    })

    it('keeps paying a suspended worker\'s spouse her own benefit', () => {
      // Section 425(a) suspends only benefits "on the basis of the wages and
      // self-employment income of such individual": the spouse's own benefit
      // stays paid. Her PIA of 600 claimed at 67, two months after her FRA of
      // 66 and 10 months, earns two delayed credits of 2/3 of 1 percent each
      // (20 CFR 404.313(b)(2)): 600 x (1 + 2 x 2/3 %) = 608.00, 12 x 608 =
      // 7,296. Paid as before: the larger of that and her PIA plus the
      // unreduced excess, 600 + (1,000 - 600) = 1,000 (POMS RS 00615.694),
      // 12 x 1,000 = 12,000.
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Eligible spouse', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        wages(20_281),
        {
          type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 600, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      expect(socialSecurityIncomeIn(result, 2026)).toBeCloseTo(7_296, 6)
      expect(socialSecurityIncomeIn(result, 2026)).not.toBeCloseTo(12_000, 6)
    })
  })

  // Accepted plans may repeat a Social Security stream id (parsePlan does not
  // reject it); the gate is the last resolved occurrence, and its PIA, claim
  // age and disability facts go together. Spouse figures as in the gate case
  // above: an entered PIA of 2,000 has the 150 percent ceiling, 3,000, room
  // 1,000, so a spouse past her full retirement age with no own benefit is
  // paid 1,000 a month, 12,000 a year, while the worker is on disability.
  describe('a repeated stream id keys the spouse benefit to the gate occurrence', () => {
    const spouseIn = (result: ReturnType<typeof simulatePlan>, year: number): number =>
      (result.years.find((row) => row.year === year)?.socialSecurityStreams ?? [])
        .filter((row) => row.personId === 'p2')
        .reduce((sum, row) => sum + row.annualAmount, 0)

    it('takes the disability start month from the last occurrence, not the first', () => {
      // First occurrence: no disability, claim age 62 (2029). Last: disabled
      // at 58 (January 2025, first paid June 2025). The spouse is paid all
      // 2026, 12,000; read from the first occurrence she would wait for 2029.
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1967-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Eligible spouse', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      plan.incomes = [
        { type: 'socialSecurity', id: 'ss-dup', personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
        {
          type: 'socialSecurity', id: 'ss-dup', personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      expect(spouseIn(simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }), 2026)).toBeCloseTo(12_000, 6)
    })

    it('does not keep an earlier occurrence\'s earnings-derived maximum for a later entered PIA', () => {
      // First occurrence: the earnings worksheet above (maximum 1,978.80);
      // last: the same id with an entered PIA of 2,000, the gate PIA. Its own
      // maximum is the ceiling, 3,000, so a full 2027 pays the spouse 12,000;
      // the first occurrence's 1,978.80, below the PIA of 2,000, would leave
      // her nothing.
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Disabled worker', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Spouse', dob: '1958-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      const earnings = Array.from({ length: 14 }, (_, index) => ({ year: 2004 + index, amount: AWI_BY_YEAR[2004 + index]! }))
      plan.incomes = [
        {
          type: 'socialSecurity', id: 'ss-dup', personId: 'p1', piaMonthly: null, earnings,
          disability: { onsetAge: 62, onsetMonth: 1 }, claimAge: { years: 70, months: 0 },
        },
        {
          type: 'socialSecurity', id: 'ss-dup', personId: 'p1', piaMonthly: 2_000, earnings: null,
          disability: { onsetAge: 62, onsetMonth: 1 }, claimAge: { years: 70, months: 0 },
        },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      expect(spouseIn(simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }), 2027)).toBeCloseTo(12_000, 6)
    })
  })

  function annualSgaWorkIncentivePlan(): Plan {
    const plan = basePlan()
    plan.incomes = [
      wages(20_281),
      {
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
      },
    ]
    plan.accounts = [cash(2_000_000)]
    return plan
  }

  // Authority-side paired monthly limbs (same 20,281 annual wages): a first
  // January service month and a ninth December service month are both still
  // protected trial-work months, so the whole 2,000 × 12 benefit remains payable.
  describeRule('cfr-20-404-1592-trial-work-period', {
    readings: {
      protectedTrialWorkMonthsKeepFullBenefit: {
        firstServiceMonthJanuary: 24_000,
        ninthServiceMonthDecember: 24_000,
      },
      annualSgaSuspendsWholeBenefit: {
        firstServiceMonthJanuary: 0,
        ninthServiceMonthDecember: 0,
      },
    },
    accepted: 'protectedTrialWorkMonthsKeepFullBenefit',
    produced: 'annualSgaSuspendsWholeBenefit',
  }, ({ accepted, produced }) => {
    it('cannot distinguish protected first and ninth trial-work months from annual SGA', () => {
      const observed = socialSecurityIncomeIn(
        simulatePlan(validate(annualSgaWorkIncentivePlan()), { startYear: 2026, taxCalculator: noTax }),
        2026,
      )
      const annualProjection = {
        firstServiceMonthJanuary: observed,
        ninthServiceMonthDecember: observed,
      }

      expect(annualProjection).toEqual(produced)
      expect(annualProjection).not.toEqual(accepted)
    })
  })

  // Same annual wages after trial work: January-only SGA keeps 12 months payable
  // under the grace/restart rule; every-month SGA pays only three grace months.
  describeRule('cfr-20-404-1592a-extended-period-of-eligibility', {
    readings: {
      monthlyEpeGraceAndRestart: {
        januaryOnlySga: 24_000,
        everyMonthSga: 6_000,
      },
      annualSgaSuspendsWholeBenefit: {
        januaryOnlySga: 0,
        everyMonthSga: 0,
      },
    },
    accepted: 'monthlyEpeGraceAndRestart',
    produced: 'annualSgaSuspendsWholeBenefit',
  }, ({ accepted, produced }) => {
    it('cannot distinguish January-only EPE from every-month SGA on annual wages', () => {
      const observed = socialSecurityIncomeIn(
        simulatePlan(validate(annualSgaWorkIncentivePlan()), { startYear: 2026, taxCalculator: noTax }),
        2026,
      )
      const annualProjection = {
        januaryOnlySga: observed,
        everyMonthSga: observed,
      }

      expect(annualProjection).toEqual(produced)
      expect(annualProjection).not.toEqual(accepted)
    })
  })

  it('has no accepted DWB age-50, blind-SGA, or EXR state surface', () => {
    const streamFields = Object.keys(socialSecurityIncomeSchema.shape)
    expect(socialSecurityIncomeSchema.shape.claimAge.safeParse({ years: 50, months: 0 }).success).toBe(false)
    for (const absent of [
      'disabledWidowClaim',
      'disabledWidowDetermination',
      'blind',
      'blindnessDetermination',
      'priorDisabilityTermination',
      'expeditedReinstatementRequest',
      'currentImpairmentRelation',
    ] as const) {
      expect(streamFields.includes(absent)).toBe(false)
    }
    // Records name formerSpouseSchema (no death-date/prescribed-period anchor)
    // and the pack (no sgaMonthlyBlind), not trial-work/EPE counters.
    const formerFields = Object.keys(formerSpouseSchema.shape)
    expect(formerFields.includes('deathDate')).toBe(false)
    expect(formerFields.includes('prescribedPeriodStart')).toBe(false)
    expect(formerFields.includes('prescribedPeriodEnd')).toBe(false)

    const packSs = Object.keys(year2026.socialSecurity)
    expect(packSs.includes('sgaMonthlyNonBlind')).toBe(true)
    expect(packSs.includes('sgaMonthlyBlind')).toBe(false)
  })

  // Section 402(r)(2) bites when a claimant seeks spouse-only at claim age: they
  // are deemed to file for their own old-age benefit too. At 62 the two year-one
  // annual figures discriminate that direction:
  //
  //   own PIA 2,000 × 70% retirement factor × 12 = 16,800  (deemed own filed)
  //   spouse PIA 3,000 × 50% × 65% spousal factor × 12 = 11,700
  //
  // Rejected restricted-spousal reading: pay only the spousal amount (11,700)
  // and leave own unclaimed. Deemed reading: own is also filed, so the year-one
  // benefit is 16,800 (own exceeds spouse). Both workers have claimed, so
  // worker-filing eligibility and the family maximum are not this fixture's
  // question. A max(own, spouse) path with own already above spouse would not
  // discriminate spouse-deeming under (r)(1); this fixture targets (r)(2).
  describeRule('usc-42-402-r-1-2-deemed-filing-old-age-and-spousal', {
    readings: {
      deemedOwnAlsoFiled: 16_800,
      restrictedSpouseOnlyLeavesOwnUnclaimed: 11_700,
    },
    accepted: 'deemedOwnAlsoFiled',
  }, ({ accepted, readings }) => {
    it('deems own filed so year-one benefit is the own amount, not restricted spouse-only', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Lower', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
        { id: 'p2', name: 'Higher', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      ]
      const lowerStreamId = testIds()
      plan.incomes = [
        { type: 'socialSecurity', id: lowerStreamId, personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      plan.accounts = [cash(2_000_000)]

      const year = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }).years[0]!
      const lower = year.socialSecurityStreams?.find((stream) => stream.streamId === lowerStreamId)
      if (lower === undefined) throw new Error('expected lower current-spouse Social Security stream')

      expect(lower.source).toBe('own-retirement')
      expect(lower.annualAmount).toBeCloseTo(accepted, 6)
      expect(lower.annualAmount).not.toBeCloseTo(readings.restrictedSpouseOnlyLeavesOwnUnclaimed, 6)
    })

    it('exposes exactly one claimAge and no restricted-application vocabulary on the SS stream', () => {
      // Bind the schema vocabulary itself (plan.test.ts gate pattern): a
      // restricted spouse-only application cannot be expressed because the
      // stream carries one claimAge and none of the restricted-claim fields.
      const fields = Object.keys(socialSecurityIncomeSchema.shape)
      expect(fields.filter((name) => name === 'claimAge')).toHaveLength(1)
      expect('claimAge' in socialSecurityIncomeSchema.shape).toBe(true)
      for (const absent of [
        'restrictedApplication',
        'restrictedSpouseClaim',
        'spouseOnlyClaim',
        'ownClaimAge',
        'survivorClaimAge',
      ] as const) {
        expect(absent in socialSecurityIncomeSchema.shape).toBe(false)
      }
    })
  })

  // Section 402(q)(3)(B) reduces the unreduced spouse excess separately from
  // the claimant's own RIB, and section 402(k)(3)(A) leaves reduced own plus
  // that reduced excess. Both 1964-01-02 claim-age dates are 2026-01-02; the
  // full 2027 row removes first-year proration. The 2026 worker family maximum
  // for PIA 4,000 is 6,999.30, leaving 4,199.30 above the worker's 2,800 own
  // amount, so the 780 auxiliary is not capped.
  describeRule('usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement', {
    readings: {
      reducedOwnPlusReducedExcess: 16_080,
      maxReducedOwnOrReducedHalfPia: 15_600,
      reducedOwnPlusReducedHalfPia: 22_320,
    },
    accepted: 'reducedOwnPlusReducedExcess',
  }, ({ accepted, readings }) => {
    it('adds reduced own and the separately reduced spouse excess in the full year after simultaneous early claims', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Lower', dob: '1964-01-02', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
        { id: 'p2', name: 'Worker', dob: '1964-01-02', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      ]
      const lowerStreamId = testIds()
      plan.incomes = [
        { type: 'socialSecurity', id: lowerStreamId, personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 62, months: 0 } },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 4_000, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      plan.accounts = [cash(5_000_000)]
      plan.assumptions.ssCola = { mode: 'fixed', annualPct: 0 }
      plan.assumptions.ssHaircut = null

      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
      const fullYear = result.years.find((year) => year.year === 2027)
      if (fullYear === undefined) throw new Error('expected full 2027 projection year')
      const lower = fullYear.socialSecurityStreams?.find((stream) => stream.streamId === lowerStreamId)
      if (lower === undefined) throw new Error('expected lower current-spouse Social Security stream')

      expect(lower.preWithholdingAnnual).toBeCloseTo(accepted, 6)
      expect(lower.preWithholdingAnnual).not.toBeCloseTo(readings.maxReducedOwnOrReducedHalfPia, 6)
      expect(lower.preWithholdingAnnual).not.toBeCloseTo(readings.reducedOwnPlusReducedHalfPia, 6)
    })
  })

  // A worker who files later starts the spouse benefit later. The claimant, born
  // 1964-03-10 with an 800 PIA, claims at 62 (560 a month); her husband, born
  // 1964-08-20 with a 2,400 PIA, claims at 70 in August 2034, when she is 845
  // months old and past her full retirement age of 804 months, so the excess is
  // unreduced: 560 + (1,200 - 800) = 960 a month, 11,520 in 2034. The rejected
  // reading, the engine's until 2026-09-27, paid the larger of her own 560 and
  // half his PIA reduced at her own claim age, 1,200 x 0.65 = 780 (9,360).
  describeRule('usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement', {
    note: 'a worker who files after the claimant',
    readings: {
      ownPlusExcessReducedAtTheSpouseStart: 11_520,
      largerOfOwnAndHalfReducedAtOwnClaim: 9_360,
    },
    accepted: 'ownPlusExcessReducedAtTheSpouseStart',
  }, ({ accepted, readings }) => {
    it('reduces the excess at the claimant’s age when the worker files, and adds it to her own benefit', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Lower', dob: '1964-03-10', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
        { id: 'p2', name: 'Worker', dob: '1964-08-20', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      ]
      const lowerStreamId = testIds()
      plan.incomes = [
        { type: 'socialSecurity', id: lowerStreamId, personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 62, months: 0 } },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 2_400, earnings: null, claimAge: { years: 70, months: 0 } },
      ]
      plan.accounts = [cash(5_000_000)]

      const year = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }).years.find((row) => row.year === 2034)!
      const lower = year.socialSecurityStreams?.find((stream) => stream.streamId === lowerStreamId)
      if (lower === undefined) throw new Error('expected lower current-spouse Social Security stream')

      expect(lower.source).toBe('spousal')
      expect(lower.preWithholdingAnnual).toBeCloseTo(accepted, 6)
      expect(lower.preWithholdingAnnual).not.toBeCloseTo(readings.largerOfOwnAndHalfReducedAtOwnClaim, 6)
    })
  })

  // A divorced spouse is paid the same composition. The single claimant, born
  // 1964-06-15 with an 800 PIA, claims at 62 (560 a month); her ex, born
  // 1966-02-10 with a 2,000 PIA and married 12 years, attains 62 on February 9,
  // 2028 and is 62 throughout March 2028 (POMS RS 00202.005 B.2.a), when she is
  // 765 months old: 39 months early, spouse factor
  // 1 - (36 x 25/36 + 3 x 5/12)/100 = 0.7375. She is paid
  // 560 + (1,000 - 800) x 0.7375 = 707.50 a month, 8,490 in 2028, where the
  // larger of her own 560 and 1,000 x 0.65 gave 650 (7,800), and a start in
  // the attainment month itself (764 months) would give 706.67 (8,480).
  describeRule('usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement', {
    note: 'a divorced spouse',
    readings: {
      ownPlusExcessReducedWhenTheExIs62Throughout: 8_490,
      startInTheMonthTheExAttains62: 8_480,
      largerOfOwnAndHalfReducedAtOwnClaim: 7_800,
    },
    accepted: 'ownPlusExcessReducedWhenTheExIs62Throughout',
  }, ({ accepted, readings }) => {
    it('pays a divorced spouse her own benefit plus the excess reduced when the ex is first 62 throughout a month', () => {
      const plan = basePlan()
      plan.household.people = [
        { id: 'p1', name: 'Single', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      ]
      plan.incomes = [{
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 800,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [{ id: 'ex', relationship: 'divorced', dob: '1966-02-10', piaMonthly: 2_000, marriageYears: 12, remarriedAtAge: null }],
      }]
      plan.accounts = [cash(5_000_000)]

      const year = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }).years.find((row) => row.year === 2028)!
      expect(year.incomes.socialSecurity).toBeCloseTo(accepted, 6)
      expect(year.incomes.socialSecurity).not.toBeCloseTo(readings.largerOfOwnAndHalfReducedAtOwnClaim, 6)
      expect(year.incomes.socialSecurity).not.toBeCloseTo(readings.startInTheMonthTheExAttains62, 6)
    })
  })

  it('starts at the claim-age year with the claiming factor applied', () => {
    const plan = basePlan()
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2000, earnings: null, claimAge: { years: 70, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const beforeClaim = result.years.find((y) => y.year === 2035)! // age 69
    const atClaim = result.years.find((y) => y.year === 2036)! // age 70
    expect(beforeClaim.incomes.socialSecurity).toBe(0)
    // Born 1966 -> FRA 67 -> claiming at 70 = 36 months of DRC at 2/3%/mo = 1.24.
    expect(atClaim.incomes.socialSecurity).toBeCloseTo(2000 * 12 * 1.24, 6)
  })

  it('reduces early claims and prorates the first calendar year by claim months', () => {
    const plan = basePlan()
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2000, earnings: null, claimAge: { years: 62, months: 6 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const first = result.years.find((y) => y.year === 2028)! // age 62
    const second = result.years.find((y) => y.year === 2029)!
    // 54 months early: 36×5/9% + 18×5/12% = 27.5% reduction.
    const fullYear = 2000 * 12 * 0.725
    expect(second.incomes.socialSecurity).toBeCloseTo(fullYear, 6)
    expect(first.incomes.socialSecurity).toBeCloseTo(fullYear * (6 / 12), 6)
  })

  it('pays a divorced-spousal benefit when it beats the own benefit (single, 10-yr marriage)', () => {
    const plan = basePlan() // single, born 1966, FRA 67
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 1_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          { id: 'ex1', relationship: 'divorced', dob: '1958-01-01', piaMonthly: 3_000, marriageYears: 12, remarriedAtAge: null },
        ],
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const atClaim = result.years.find((y) => y.year === 2033)! // age 67, factor 1
    // max(own 1000×12, divorced-spousal 0.5×3000×12) = 18,000.
    expect(atClaim.incomes.socialSecurity).toBeCloseTo(18_000, 6)
  })

  it('does not pay divorced-spousal under a 10-year marriage', () => {
    const plan = basePlan()
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 1_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          { id: 'ex1', relationship: 'divorced', dob: '1958-01-01', piaMonthly: 3_000, marriageYears: 9, remarriedAtAge: null },
        ],
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    expect(result.years.find((y) => y.year === 2033)!.incomes.socialSecurity).toBeCloseTo(12_000, 6)
  })

  it('withholds surviving-divorced survivor benefit under ten years but pays it at ten years', () => {
    // Oracle: 404.336(a)(2) ten-year duration; claimant FRA 67 unreduced survivor
    // equals deceased PIA 2,400/mo when the deceased is treated as claimed at FRA.
    const makePlan = (marriageYears: number): Plan => {
      const plan = basePlan()
      plan.incomes = [
        {
          type: 'socialSecurity',
          id: testIds(),
          personId: 'p1',
          piaMonthly: 1_000,
          earnings: null,
          claimAge: { years: 67, months: 0 },
          formerSpouses: [
            {
              id: 'ex',
              relationship: 'surviving-divorced',
              dob: '1950-06-15',
              piaMonthly: 2_400,
              marriageYears,
              remarriedAtAge: null,
            },
          ],
        },
      ]
      plan.accounts = [cash(2_000_000)]
      return plan
    }

    const shortMarriage = simulatePlan(validate(makePlan(0.75)), { startYear: 2026, taxCalculator: noTax }).years.find(
      (y) => y.year === 2033,
    )!.incomes.socialSecurity
    expect(shortMarriage).toBeCloseTo(12_000, 6)

    const tenYears = simulatePlan(validate(makePlan(10)), { startYear: 2026, taxCalculator: noTax }).years.find(
      (y) => y.year === 2033,
    )!.incomes.socialSecurity
    expect(tenYears).toBeCloseTo(28_800, 6)
  })

  it('keeps the legacy deceased relationship on the ordinary-widow nine-month duration', () => {
    const plan = basePlan()
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 1_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          {
            id: 'ex',
            relationship: 'deceased',
            dob: '1950-06-15',
            piaMonthly: 2_400,
            marriageYears: 0.75,
            remarriedAtAge: null,
          },
        ],
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const survivorIncome = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax }).years.find(
      (y) => y.year === 2033,
    )!.incomes.socialSecurity
    expect(survivorIncome).toBeCloseTo(28_800, 6)
  })

  it('pays survivor on a deceased former spouse, and a remarriage before 60 bars it only while the later marriage lasts', () => {
    const deceased = (remarriedAtAge: number | null): IncomeStream => ({
      type: 'socialSecurity',
      id: 'ss-surv',
      personId: 'p1',
      piaMonthly: 1_000,
      earnings: null,
      claimAge: { years: 67, months: 0 },
      formerSpouses: [{ id: 'late', relationship: 'deceased', dob: '1955-01-01', piaMonthly: 2_400, marriageYears: 20, remarriedAtAge }],
    })

    const preserved = basePlan()
    preserved.incomes = [deceased(null)]
    preserved.accounts = [cash(2_000_000)]
    const survivorIncome = simulatePlan(validate(preserved), { startYear: 2026, taxCalculator: noTax }).years.find(
      (y) => y.year === 2033,
    )!.incomes.socialSecurity
    expect(survivorIncome).toBeCloseTo(28_800, 6) // 2400×12, beats own 12,000

    // Living alone, she is unmarried: the later marriage has ended, and a
    // remarriage before 60 no longer bars the benefit (POMS RS 00207.003 A).
    const endedLaterMarriage = basePlan()
    endedLaterMarriage.incomes = [deceased(55)]
    endedLaterMarriage.accounts = [cash(2_000_000)]
    const unmarried = simulatePlan(validate(endedLaterMarriage), { startYear: 2026, taxCalculator: noTax }).years.find(
      (y) => y.year === 2033,
    )!.incomes.socialSecurity
    expect(unmarried).toBeCloseTo(28_800, 6)

    // In a couple the remarriage age is the current marriage: the bar holds while
    // the current spouse lives and lifts from January after the death. He has no
    // benefit, dies at 70 in December 2035, and she is paid her own 12,000, then
    // the 28,800 survivor benefit from 2036.
    const married = basePlan()
    married.household.filingStatus = 'marriedFilingJointly'
    married.household.people.push({ id: 'p2', name: 'Lee', dob: '1965-03-10', sex: 'average', retirementAge: null, longevity: { planningAge: 70, source: 'manual' } })
    married.incomes = [deceased(55)]
    married.accounts = [cash(2_000_000)]
    const years = simulatePlan(validate(married), { startYear: 2026, taxCalculator: noTax }).years
    expect(years.find((y) => y.year === 2035)!.incomes.socialSecurity).toBeCloseTo(12_000, 6)
    expect(years.find((y) => y.year === 2036)!.incomes.socialSecurity).toBeCloseTo(28_800, 6)
  })

  // 42 U.S.C. 403(f)(3): 50% above the lower exempt amount before FRA, 33 1/3%
  // above the higher exempt amount in the FRA-attainment year, counting there
  // only the earnings of the months before the FRA month; the excess is reduced
  // to the next lower dollar. Below FRA:
  //   (40,000 - 24,480) / 2 = 7,760
  // FRA year (FRA month June 2027, five months before it) on 180,000 of wages:
  //   (180,000 x 5/12 - 65,160) / 3 = (75,000 - 65,160) / 3 = 3,280,
  // charged to January (1,400), February (1,400) and March (480).
  // Flat /2 on that excess would be 4,920; omitting the FRA-year rate is 0; the
  // whole year's wages, (180,000 - 65,160) / 3 = 38,280, would withhold all five
  // months before the FRA month, 7,000.
  describeRule('usc-42-403-f-3-retirement-earnings-test', {
    readings: {
      statutoryRates: { belowFra: 7_760, fraYear: 2_360 },
      fraYearTreatmentAppliedEarly: { belowFra: 0, fraYear: 2_360 },
      flatHalfRate: { belowFra: 7_760, fraYear: 3_540 },
      noFraYearWithholding: { belowFra: 7_760, fraYear: 0 },
      wholeYearWagesInTheFraYear: { belowFra: 7_760, fraYear: 7_000 },
    },
    accepted: 'statutoryRates',
  }, ({ accepted, readings }) => {
    it('withholds half the below-FRA excess and one-third of the FRA-year excess', () => {
      const belowFraPlan = basePlan()
      belowFraPlan.household.people[0]! = {
        ...belowFraPlan.household.people[0]!,
        dob: '1964-06-15', // 62 in 2026, FRA 67
        retirementAge: 68,
      }
      belowFraPlan.incomes = [
        wages(40_000),
        { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      belowFraPlan.accounts = [cash(2_000_000)]

      const belowFraResult = simulatePlan(validate(belowFraPlan), { startYear: 2026, taxCalculator: noTax })
      const belowFraYear = belowFraResult.years.find((y) => y.year === 2026)!

      const fraYearPlan = basePlan()
      fraYearPlan.household.people[0]! = {
        ...fraYearPlan.household.people[0]!,
        dob: '1960-06-15', // 67 in 2027, FRA 67
        retirementAge: 68,
      }
      fraYearPlan.incomes = [
        wages(180_000),
        { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
      ]
      fraYearPlan.accounts = [cash(2_000_000)]

      const fraYearResult = simulatePlan(validate(fraYearPlan), { startYear: 2027, taxCalculator: noTax })
      const fraYearObserved = fraYearResult.years.find((y) => y.year === 2027)!

      const observed = {
        belowFra: belowFraYear.ssEarningsTestWithheld,
        fraYear: fraYearObserved.ssEarningsTestWithheld,
      }

      expect(observed.belowFra).toBeCloseTo(accepted.belowFra, 6)
      expect(observed.fraYear).toBeCloseTo(accepted.fraYear, 6)
      expect(observed).not.toEqual(readings.fraYearTreatmentAppliedEarly)
      expect(observed.fraYear).not.toBeCloseTo(readings.flatHalfRate.fraYear, 6)
      expect(observed.fraYear).not.toBeCloseTo(readings.noFraYearWithholding.fraYear, 6)
      expect(observed.fraYear).not.toBeCloseTo(readings.wholeYearWagesInTheFraYear.fraYear, 6)
      // SSA 91 FR 67380: five pre-FRA wage months earn $75,000;
      // (75,000 - 67,920)/3 = 2,360, two deduction months.
      // 7,000 - 2,360 + 7 × (1,400 + 2×(2,000/1200×5)) = 14,556 2/3.
      expect(fraYearObserved.incomes.socialSecurity).toBeCloseTo(14_556.6666666667, 6)
    })
  })

  it('withholds benefits under the earnings test while working before FRA', () => {
    const plan = basePlan()
    plan.household.people[0]! = {
      ...plan.household.people[0]!,
      dob: '1964-06-15', // 62 in 2026, FRA 67
      retirementAge: 68,
    }
    plan.incomes = [
      wages(60_000),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Claim at 62 -> 70% of PIA = 1,400 a month, entitled from June 2026 (she
    // attains 62 on June 14). Below FRA the excess is (60k−24,480)/2 = 17,760.
    // January-May are paid under the claim-year convention and, before the first
    // month of entitlement, cannot be charged (403(f)(1)(A)): 7,000 is paid, and
    // June-December, 9,800, are withheld.
    const age62 = result.years.find((y) => y.year === 2026)!
    expect(age62.incomes.socialSecurity).toBeCloseTo(7_000, 6)
    expect(age62.ssEarningsTestWithheld).toBeCloseTo(9_800, 6)

    const age66 = result.years.find((y) => y.year === 2030)!
    expect(age66.incomes.socialSecurity).toBe(0)

    // FRA year (FRA month June 2031): the five months before it earn 25,000,
    // under 65,160 -> no withholding. The 62 claim is entitled from June 2026,
    // so the months withheld from then through 2030 are the crediting months,
    // 7 + 48 = 55 (January-May 2026 are paid under the claim-year convention but
    // are not in the reduction period). From June 2031 the benefit is priced at
    // 744 + 55 = 799 months, 5 early: 2,000 x 0.972222 = 1,944.44. 2031 pays
    // 5 x 1,400 + 7 x 1,944.44 = 20,611.11, and 2032 23,333.33.
    const age67 = result.years.find((y) => y.year === 2031)!
    expect(age67.incomes.socialSecurity).toBeCloseTo(20_611.111111, 5)
    expect(age67.ssEarningsTestWithheld).toBe(0)
    expect(result.years.find((y) => y.year === 2032)!.incomes.socialSecurity).toBeCloseTo(23_333.333333, 5)

    expect(result.warnings.join(' ')).toContain('earnings test')
  })

  it('credits withheld earnings-test months back at full retirement age', () => {
    // Born 1964 (62 in 2026, FRA 67), claims at 62, high wages fully withhold the
    // benefit through 66 (60 months), then stops working at FRA.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-06-15', retirementAge: 67 }
    plan.incomes = [
      wages(200_000),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // 62-66: fully withheld from the June 2026 entitlement month; January-May
    // 2026 are paid under the claim-year convention and not charged.
    expect(result.years.find((y) => y.year === 2026)!.incomes.socialSecurity).toBeCloseTo(5 * 1_400, 6)
    expect(result.years.find((y) => y.year === 2030)!.incomes.socialSecurity).toBe(0)
    // From the June 2031 FRA month: the 55 months withheld in the reduction
    // period (June 2026 on) credit the claim from 744 to 799 months, 1,944.44 a
    // month; the months before June are paid at the 62 rate.
    expect(result.years.find((y) => y.year === 2031)!.incomes.socialSecurity).toBeCloseTo(20_611.111111, 5)
    expect(result.years.find((y) => y.year === 2032)!.incomes.socialSecurity).toBeCloseTo(23_333.333333, 5)
  })

  it('applies the earnings test to a marital-history benefit (not just own)', () => {
    // Single divorced person, 62, big wages: the divorced-spousal benefit beats
    // own but must also be withheld by the earnings test.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-07-01', retirementAge: 67 }
    plan.incomes = [
      wages(200_000),
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 800,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [{ id: 'ex', relationship: 'divorced', dob: '1958-01-01', piaMonthly: 4_000, marriageYears: 15, remarriedAtAge: null }],
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    // Divorced-spousal (560 + 1,200 x 0.65 = 1,340 a month) lifts the benefit,
    // entitled from June 2026 (born July 1, she attains 62 on June 30); the high
    // wages withhold every month from June. January-May are paid under the
    // claim-year convention and not charged (403(f)(1)(A)).
    expect(result.years.find((y) => y.year === 2026)!.incomes.socialSecurity).toBeCloseTo(5 * 1_340, 6)
    expect(result.years.find((y) => y.year === 2027)!.incomes.socialSecurity).toBe(0)
  })

  it('credits a mid-year first claim only for the months of its reduction period', () => {
    // Claim 62y6m, work (and be fully withheld) only the partial first year,
    // retiring at 63. The claim-year convention pays July-December, but a person
    // born on July 1 attains 62y6m in December 2026, the first month of the
    // reduction period: of the six months withheld only December is credited, so
    // from the June 2031 FRA month the claim is priced at 751 months, 53 early:
    // 2,000 x 0.729167 = 1,458.33. 2031 pays 5 x 1,450 + 7 x 1,458.33 = 17,458.33.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-07-01', retirementAge: 63 }
    plan.incomes = [
      wages(200_000),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 6 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    expect(result.years.find((y) => y.year === 2031)!.incomes.socialSecurity).toBeCloseTo(17_458.333333, 5)
    expect(result.years.find((y) => y.year === 2032)!.incomes.socialSecurity).toBeCloseTo(17_500, 6)
  })

  it('credits only the months actually withheld (partial)', () => {
    // Works (and is withheld) only at 62-63, retiring at 64 -> 24 months credited,
    // so the FRA-recomputed claim age is 64, not 67.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-06-15', retirementAge: 64 }
    plan.incomes = [
      wages(200_000),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // 64-66 (before FRA, no wages): the original reduced 62 benefit, 0.70 × PIA.
    expect(result.years.find((y) => y.year === 2028)!.incomes.socialSecurity).toBeCloseTo(16_800, 6)
    // From the June 2031 FRA month: 7 + 12 = 19 crediting months (June 2026 on),
    // 763 months, 41 early -> 0.779167 × PIA = 1,558.33; 2031 pays
    // 5 × 1,400 + 7 × 1,558.33 = 17,908.33 and 2032 18,700.
    expect(result.years.find((y) => y.year === 2031)!.incomes.socialSecurity).toBeCloseTo(17_908.333333, 5)
    expect(result.years.find((y) => y.year === 2032)!.incomes.socialSecurity).toBeCloseTo(18_700, 6)
  })

  function partialDeductionArfIncomeAfterFra(dob = '1964-01-15'): number {
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob, retirementAge: 67 }
    plan.incomes = [
      // 28,480 - 24,480 = 4,000; the annual test withholds 2,000 dollars in
      // each below-FRA year the wages run (2026 through 2030).
      wages(28_480),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    // 2032 is a full calendar year after the FRA month, so the observable carries
    // the ARF-adjusted rate without FRA-year proration.
    return socialSecurityIncomeIn(result, 2032)
  }

  // A person born 1964-01-15, entitled from January 2026, in each of the five
  // below-FRA working years (2026-2030) carries a 2,000-dollar excess, charged
  // 1,400 dollars to January and 600 to February. POMS credits both the full and
  // the partial work-deduction month, ten crediting months in all: the 60
  // reduction months from a 62y0m claim shrink to 50, the reduction is
  // 36 x 5/9% + 14 x 5/12% = 25.8333%, and a post-FRA year pays
  // 24,000 x 0.7416667 = 17,800. Counting only full months, or the annual ratio
  // the engine rounded to one crediting month a year until 2026-09-29, pays
  // 17,300.
  describeRule('poms-rs-00615-482-arf-crediting-months', {
    readings: {
      pomsCreditsFullAndPartialWorkDeductionMonths: 17_800,
      annualRatioRoundsToOneCreditingMonthPerYear: 17_300,
    },
    accepted: 'pomsCreditsFullAndPartialWorkDeductionMonths',
  }, ({ accepted, readings }) => {
    it('credits the full and the partial deduction month of each working year', () => {
      const postFraIncome = partialDeductionArfIncomeAfterFra()
      expect(postFraIncome).toBeCloseTo(accepted, 6)
      expect(postFraIncome).not.toBeCloseTo(readings.annualRatioRoundsToOneCreditingMonthPerYear, 6)
    })

    it('charges from the first month of entitlement: a June birth\'s January-May 2026 are paid under the claim-year convention and not charged, so June and July are the deduction months', () => {
      // Born 1964-06-15, entitled from June 2026: January-May cannot be charged
      // (403(f)(1)(A)), so 2026's excess is charged to June and July, both
      // crediting months: 10 in all, 50 months early, 24,000 x 0.7416667 =
      // 17,800. Charging January and February, before entitlement, and crediting
      // neither (the engine until the implementation review) paid 17,600.
      expect(partialDeductionArfIncomeAfterFra('1964-06-15')).toBeCloseTo(17_800, 6)
      expect(partialDeductionArfIncomeAfterFra('1964-06-15')).not.toBeCloseTo(17_600, 6)
    })
  })

  // This independently pins the statute's charging order that supplies the
  // full/partial deduction months used by the preceding ARF fixture.
  describeRule('usc-42-403-f-1-earnings-test-month-charging', {
    readings: {
      firstThenSucceedingMonthCharging: 17_800,
      annualFractionRoundedToOneMonthPerYear: 17_300,
    },
    accepted: 'firstThenSucceedingMonthCharging',
    note: 'shares the ARF observable',
  }, ({ accepted, readings }) => {
    it('charges the first month and then the next, each a deduction month', () => {
      const postFraIncome = partialDeductionArfIncomeAfterFra()
      expect(postFraIncome).toBeCloseTo(accepted, 6)
      expect(postFraIncome).not.toBeCloseTo(readings.annualFractionRoundedToOneMonthPerYear, 6)
    })
  })

  // One engine input: the Plan carries no service-month fact, so a single
  // annual wage projection stands against both authority limbs below. That
  // collapse is the approximation — not a birthday-relative stop encoded by
  // a fractional retirementAge.
  // Born 1964-01-15, so the claim at 62 is entitled from January 2026 and no
  // month is paid under the claim-year convention before it.
  function graceYearAnnualIncome(): number {
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-01-15', retirementAge: 67 }
    plan.incomes = [
      wages(60_000),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), {
      startYear: 2026,
      horizonEndYear: 2026,
      taxCalculator: noTax,
    })
    return socialSecurityIncomeIn(result, 2026)
  }

  // Authority-side paired monthly limbs (same 60,000 annual wages; the Plan
  // cannot say how they were distributed within 2026):
  //
  // - sixNonServiceMonthsAfterJune: 60,000 was earned January-June and the
  //   claimant neither worked nor rendered substantial service July-December;
  //   six × (2,000 × 70%) = 8,400 of monthly-test benefits are payable.
  // - serviceInAllTwelveMonths: the same annual wages are earned while service
  //   continues through December, so there is no non-service-month payment.
  //
  // produced applies the single observed annual figure to both limbs because
  // the annual test withholds the whole year: (60,000 - 24,480) / 2 exceeds
  // the year-one benefit.
  describeRule('cfr-20-404-435-grace-year-monthly-earnings-test', {
    readings: {
      monthlyTestDistinguishesServiceMonths: {
        sixNonServiceMonthsAfterJune: 8_400,
        serviceInAllTwelveMonths: 0,
      },
      annualProjectionIgnoresServiceMonthDistribution: {
        sixNonServiceMonthsAfterJune: 0,
        serviceInAllTwelveMonths: 0,
      },
    },
    accepted: 'monthlyTestDistinguishesServiceMonths',
    produced: 'annualProjectionIgnoresServiceMonthDistribution',
  }, ({ accepted, produced }) => {
    it('cannot preserve a grace-year non-service-month benefit from annual wages alone', () => {
      const observed = graceYearAnnualIncome()
      const annualProjection = {
        sixNonServiceMonthsAfterJune: observed,
        serviceInAllTwelveMonths: observed,
      }

      expect(annualProjection).toEqual(produced)
      expect(annualProjection).not.toEqual(accepted)
    })
  })

  it('does not accept a Social Security application withdrawal, repayment, or replacement claim', () => {
    // The SS stream itself has a single scalar claimAge rather than the facts
    // that section 404.640 joins together.
    const fields = Object.keys(socialSecurityIncomeSchema.shape)
    expect(fields.filter((name) => name === 'claimAge')).toHaveLength(1)
    for (const absent of [
      'firstEntitlementMonth',
      'withdrawalRequestMonth',
      'withdrawalApproval',
      'repaymentAmount',
      'priorWithdrawal',
      'replacementClaimAge',
    ] as const) {
      expect(absent in socialSecurityIncomeSchema.shape).toBe(false)
    }

    // model/plan.ts also rejects an attempt to place the missing transition in
    // retirementActions: there is no Social Security withdrawal action kind.
    const plan = basePlan()
    plan.strategies.retirementActions = [{
      actionId: testIds(),
      kind: 'socialSecurityApplicationWithdrawal',
      personId: 'p1',
      requestYear: 2026,
      repaymentAmount: 1,
    }] as never
    const parsed = parsePlan(plan)
    if (parsed.ok) throw new Error('expected an unsupported Social Security withdrawal action to be rejected')
    expect(parsed.ok).toBe(false)
    expect(
      parsed.issues.some(
        (issue) =>
          issue.includes('retirementActions')
          || issue.includes('socialSecurityApplicationWithdrawal'),
      ),
    ).toBe(true)
  })

  // Ten AWI-level covered years (2013-2022): each indexes to floor(AWI_2022) =
  // 63,795, giving ≥40 quarters (fully insured) with hand-derivable AIME.
  function insuredAwiEarningsBeforeClaim(): { year: number; amount: number }[] {
    return Array.from({ length: 10 }, (_, index) => {
      const year = 2013 + index
      const amount = AWI_BY_YEAR[year]
      if (amount === undefined) throw new Error(`expected published AWI for ${year}`)
      return { year, amount }
    })
  }

  function postFraRecomputationIncome(): number {
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1962-06-15', retirementAge: 70 }
    plan.incomes = [
      // This 2030 wage is covered post-FRA work after the 2029 claim, not
      // an earnings-history input. The annual projection should recompute it
      // for January 2031, but the engine resolves PIA before this pass starts.
      wages(10_000),
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: null,
        earnings: insuredAwiEarningsBeforeClaim(),
        claimAge: { years: 67, months: 0 },
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), {
      startYear: 2030,
      horizonEndYear: 2031,
      taxCalculator: noTax,
    })
    return socialSecurityIncomeIn(result, 2031)
  }

  // Worker born 1962-06-15 (eligibility 2024, indexing year 2022, FRA claim
  // 2029). Ten AWI-level years 2013-2022 end before the claim and supply ≥40
  // quarters. Each indexes to 63,795; after the five-year dropout the top-35
  // sum is 637,950 and AIME is floor(637,950 / 420) = 1,518. 2024 bend points
  // are 1,174 / 7,078, so second-band PIA is floorToDime(0.9×1,174 +
  // 0.32×(1,518−1,174)) = 1,166.60 and the FRA baseline year pays 13,999.20.
  // The 10,000-dollar 2030 entitlement-year wage replaces a zero in the
  // top-35 (post-age-60 years are not indexed): sum 647,950, AIME 1,542,
  // PIA floorToDime(0.9×1,174 + 0.32×(1,542−1,174)) = 1,174.30 (delta 7.70
  // ≥ $1). Both PIAs are raised by the published 2024 and 2025 cost-of-living
  // increases, 2.5% and 2.8% floored to the dime each time (415(i)(2)(A)), and
  // then by SSA 91 FR 67380's published December 2026 increase of 3.6%
  // (each floored to the dime), and zero assumed COLA for 2027-2029:
  // 1,166.60 → 1,195.70 → 1,229.10 and 1,174.30 → 1,203.60 → 1,237.30. January
  // With the now-published 2026 COLA, recomputed 2031 PIA is 1,281.80.
  // The engine resolves PIA once pre-loop and ignores the post-claim wage:
  // 1,229.10 → 1,273.30 and 1,237.30 → 1,281.80, so
  // resolved-once pays 15,279.60 and recomputation would pay 15,381.60.
  describeRule('usc-42-415-f-2-post-entitlement-pia-recomputation', {
    readings: {
      mandatoryHigherPiaFromPostFraEntitlementYearWages: 15_381.6,
      piaResolvedOnceBeforeProjection: 15_279.6,
    },
    accepted: 'mandatoryHigherPiaFromPostFraEntitlementYearWages',
    produced: 'piaResolvedOnceBeforeProjection',
  }, ({ accepted, produced }) => {
    it('does not recompute a higher PIA from post-FRA covered wages', () => {
      const recomputedYearIncome = postFraRecomputationIncome()
      expect(recomputedYearIncome).toBeCloseTo(produced, 6)
      expect(recomputedYearIncome).not.toBeCloseTo(accepted, 6)
    })
  })

  // In the survivor year p1's own benefit is 12,000 and the deceased worker's
  // survivor amount is 36,000. Section 402(k)(3)(A)'s offset leaves 36,000;
  // the rejected reading pays the two full amounts, 48,000. A second limb swaps
  // the PIAs so own is 36,000 and the deceased's survivor amount is 12,000: the
  // offset leaves own 36,000, not the sum 48,000 and not the smaller survivor
  // amount alone.
  describeRule('usc-42-402-k-3-a-survivor-own-dual-entitlement-offset', {
    readings: {
      statutoryHigherBenefitOnly: 36_000,
      bothOwnAndSurvivorPaid: 48_000,
      smallerSurvivorAlone: 12_000,
    },
    accepted: 'statutoryHigherBenefitOnly',
  }, ({ accepted, readings }) => {
    it('steps the survivor up to the deceased spouse’s larger benefit without adding both', () => {
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'Low', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
        { id: 'p2', name: 'High', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 75, source: 'manual' } },
      ]
      plan.incomes = [
        { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 67, months: 0 } },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(5_000_000)]
      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

      // Both claimed at FRA (factor 1), COLA 0. Low earner's own is 12,000 but the
      // spousal top-up lifts it to 50% of the high PIA = 18,000; high earner 36,000.
      const bothAlive = result.years.find((y) => y.year === 2035)
      if (bothAlive === undefined) throw new Error('expected deceased worker’s last alive year')
      expect(bothAlive.incomes.socialSecurity).toBeCloseTo(54_000, 6)

      // p2 dies after 2035: p1 steps up to p2's 36,000 (survivor supersedes spousal).
      const survivorYear = result.years.find((y) => y.year === 2036)
      if (survivorYear === undefined) throw new Error('expected survivor year after p2’s death')
      expect(survivorYear.incomes.socialSecurity).toBeCloseTo(accepted, 6)
      expect(survivorYear.incomes.socialSecurity).not.toBeCloseTo(readings.bothOwnAndSurvivorPaid, 6)
    })

    it('keeps the survivor’s own larger benefit when the deceased’s amount is smaller', () => {
      // Own PIA 3,000 → 36,000/yr; deceased PIA 1,000 → 12,000/yr survivor amount.
      // Section 402(k)(3)(A) leaves 36,000; rejected readings pay 48,000 (sum) or
      // 12,000 (survivor alone).
      const plan = basePlan()
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        { id: 'p1', name: 'High', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
        { id: 'p2', name: 'Low', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 75, source: 'manual' } },
      ]
      plan.incomes = [
        { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 3_000, earnings: null, claimAge: { years: 67, months: 0 } },
        { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 1_000, earnings: null, claimAge: { years: 67, months: 0 } },
      ]
      plan.accounts = [cash(5_000_000)]
      const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

      const survivorYear = result.years.find((y) => y.year === 2036)
      if (survivorYear === undefined) throw new Error('expected survivor year after p2’s death')
      expect(survivorYear.incomes.socialSecurity).toBeCloseTo(accepted, 6)
      expect(survivorYear.incomes.socialSecurity).not.toBeCloseTo(readings.bothOwnAndSurvivorPaid, 6)
      expect(survivorYear.incomes.socialSecurity).not.toBeCloseTo(readings.smallerSurvivorAlone, 6)
    })
  })

  it('floors the survivor step-up at 82.5% of PIA (RIB-LIM) when the deceased claimed early', () => {
    // Both born 1960 (survivor FRA 66y8m). p2 PIA 3,000 claimed at 62 (70% = 25,200/yr)
    // and dies at 67. p1 PIA 1,000 claims at 67 (FRA ⇒ no widow reduction). After p2
    // dies, p1 steps up to max(p2 actual, 82.5% × PIA) = 29,700 (the RIB-LIM floor
    // lifts the survivor above p2's reduced 25,200, but below 100% of PIA).
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 66, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 67, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // 2027: p2 (age 67) is dead; p1 (age 67) steps up to the RIB-LIM floor.
    const y2027 = result.years.find((y) => y.year === 2027)!
    expect(y2027.incomes.socialSecurity).toBeCloseTo(0.825 * 3_000 * 12, 6)
    expect(y2027.incomes.socialSecurity).toBeGreaterThan(3_000 * 0.70 * 12) // above p2's reduced benefit
    expect(y2027.incomes.socialSecurity).toBeLessThan(3_000 * 12) // below 100% of PIA
  })

  it('reduces the survivor step-up for an early-claim widow before survivor FRA, at her age when it is first paid', () => {
    // p1 born 1964-06-15 (survivor FRA 67 = 804 months), PIA 1,000, claims at 62.
    // p2 born 1960-06-15, PIA 3,000, claimed at 62, dies at 66 (December 2026,
    // the ledger's month of death). The widow benefit is first paid in January
    // 2027, when p1 is 751 months old (402(q)(6)(A)(iii)), not at her own claim
    // (744 months): factor = 1 - 0.285 × (804 - 751)/84 = 0.820179. The PIA
    // reduced for age, 3,000 × 0.820179 = 2,460.54, is below the RIB-LIM limit
    // max(2,100, 2,475) = 2,475, so it is paid (402(e)(2)(D) applies the limit
    // after the age reduction); payable = 2,460.54 × 12.
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 66, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 62, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y2027 = result.years.find((y) => y.year === 2027)!
    const expectedSurvivor = 3_000 * (1 - (0.285 * (804 - 751)) / 84) * 12
    expect(y2027.incomes.socialSecurity).toBeCloseTo(expectedSurvivor, 4)
    expect(y2027.incomes.socialSecurity).toBeLessThan(0.825 * 3_000 * 12) // reduced below the FRA-claim amount
  })

  it('survivor step-up: deceased claimed at FRA ⇒ 100% of PIA at the survivor FRA', () => {
    // Feature-off-style default: deceased (p2) claimed at FRA and p1 is past survivor
    // FRA ⇒ no RIB-LIM floor binds and no widow reduction ⇒ p1 gets 100% of p2's PIA
    // (matches the pre-precision behaviour for the common at-FRA case).
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 66, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 67, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y2027 = result.years.find((y) => y.year === 2027)!
    expect(y2027.incomes.socialSecurity).toBeCloseTo(3_000 * 12, 6)
  })

  it('SSDI pays the full PIA (no early reduction) before 62 and converts at FRA', () => {
    // Born 1960 (FRA 67); PIA 2,000; disability onset at 55 (well before 62). No
    // wages ⇒ no SGA suspension. SSDI = full PIA from onset, continuous through FRA.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1960-06-15', retirementAge: 67 }
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        disability: { onsetAge: 55 },
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Age 66 (2026, SSDI window) and age 67 (2027, FRA conversion): full PIA.
    // FRA is attained in June 2027, so January to May are disability months
    // and June on is the converted old-age benefit (the same PIA).
    const y2026 = result.years.find((y) => y.year === 2026)!
    const y2027 = result.years.find((y) => y.year === 2027)!
    const y2028 = result.years.find((y) => y.year === 2028)!
    expect(y2026.incomes.socialSecurity).toBeCloseTo(2_000 * 12, 6)
    expect(y2026.ssdiPaid).toBeCloseTo(2_000 * 12, 6)
    expect(y2027.incomes.socialSecurity).toBeCloseTo(2_000 * 12, 6)
    expect(y2027.ssdiPaid).toBeCloseTo(2_000 * 5, 6)
    expect(y2028.incomes.socialSecurity).toBeCloseTo(2_000 * 12, 6)
    expect(y2028.ssdiPaid).toBe(0)
  })

  it('SSDI is suspended when wages exceed Substantial Gainful Activity (SGA)', () => {
    // Same worker, now earning $60k (above the 2026 SGA × 12 = $19,440) through
    // 2027, the year she attains FRA (June), and retiring at 68. The annual SGA
    // test applies only to a year wholly in the disability window
    // (disability.ts#inSsdiWindow): 2027 holds the FRA month, from which the
    // benefit is the converted old-age benefit that SGA does not reach, and an
    // annual plan cannot place the year's wages in the five disability months,
    // so that year is paid in full though the wages continue.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1960-06-15', retirementAge: 68 }
    plan.incomes = [
      wages(60_000),
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        disability: { onsetAge: 55 },
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Age 66 (working, in window): SGA suspends SSDI. Age 67 (the FRA year,
    // still working): not suspended, five disability months and seven of the
    // converted benefit, as in the year without wages above.
    const y2026 = result.years.find((y) => y.year === 2026)!
    const y2027 = result.years.find((y) => y.year === 2027)!
    expect(y2026.incomes.socialSecurity).toBe(0)
    expect(y2026.ssdiPaid).toBe(0)
    expect(y2027.incomes.wages).toBeCloseTo(60_000, 6)
    expect(y2027.incomes.socialSecurity).toBeCloseTo(2_000 * 12, 6)
    expect(y2027.ssdiPaid).toBeCloseTo(2_000 * 5, 6)
    expect(result.warnings.join(' ')).toContain('SGA')
  })

  it('counts each disability stream of one person by its own months in the FRA year (two streams)', () => {
    // The plan schema admits two Social Security streams for one person.
    // Born 1960-09-15, FRA 67 is attained in September 2027. Stream A (PIA
    // 1,000) has a 2020 onset, so in 2027 it pays January to August as
    // disability (8 months) and September to December converted (4). Stream B
    // (PIA 500) began in September 2026, so its first payment is for March
    // 2027: March to August disability (6), September to December converted
    // (4). 2027 SSDI is each stream's own disability months, 8 x 1,000 +
    // 6 x 500 = 11,000, of a total 12 x 1,000 + 10 x 500 = 17,000; one share
    // over the combined benefit would give 17,000 x 6/10 = 10,200 or
    // 17,000 x 8/12 = 11,333.33.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1960-09-15', retirementAge: null }
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 67, months: 0 }, disability: { onsetAge: 60 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 500, earnings: null, claimAge: { years: 67, months: 0 }, disability: { onsetAge: 66, onsetMonth: 9 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y = (year: number) => result.years.find((row) => row.year === year)!
    expect(y(2026).incomes.socialSecurity).toBeCloseTo(12 * 1_000, 6)
    expect(y(2026).ssdiPaid).toBeCloseTo(12 * 1_000, 6)
    expect(y(2027).incomes.socialSecurity).toBeCloseTo(12 * 1_000 + 10 * 500, 6)
    expect(y(2027).ssdiPaid).toBeCloseTo(8 * 1_000 + 6 * 500, 6)
    expect(y(2028).incomes.socialSecurity).toBeCloseTo(12 * 1_500, 6)
    expect(y(2028).ssdiPaid).toBe(0)
  })

  it('SSDI is off by default: a normal plan pays no SSDI anywhere (feature-off regression)', () => {
    const plan = basePlan()
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    expect(result.years.every((y) => y.ssdiPaid === 0)).toBe(true)
  })

  it('SSDI onset at/after FRA is ignored — falls through to normal retirement', () => {
    // Born 1960 (FRA 67); PIA 2,000; claimAge 67; disability onsetAge 70 (>= FRA).
    // SSDI can't start post-FRA, so the normal retirement path should apply: at 67
    // the person claims retirement (full PIA at FRA), NOT zero from 67–69.
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1960-06-15', retirementAge: 67 }
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        disability: { onsetAge: 70 },
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Age 67 (2027): the person claimed retirement at FRA → full PIA (not SSDI, not 0).
    const y2027 = result.years.find((y) => y.year === 2027)!
    expect(y2027.incomes.socialSecurity).toBeCloseTo(2_000 * 12, 6)
    expect(y2027.ssdiPaid).toBe(0)
    // The fall-through is said, not silent.
    expect(result.warnings).toContain(ssdiNotPayableBeforeFraWarning('Pat'))
  })

  it('tops the lower earner up to the spousal benefit while both are alive', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      // Low earner's own (800/mo) is below half the high PIA (4000/mo); both claim at FRA 67.
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 67, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 4_000, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Both at FRA (factor 1), COLA 0. Low own = 9,600; spousal = 50% × 48,000 = 24,000.
    // High = 48,000. Household = 24,000 + 48,000.
    const y2030 = result.years.find((y) => y.year === 2030)! // both 68
    expect(y2030.incomes.socialSecurity).toBeCloseTo(72_000, 6)
  })

  it('pays the spouse up to the family maximum less the worker\'s PIA, not less his benefit with delayed credits (20 CFR 404.404)', () => {
    // The slice 4 review's case (F3). The worker, born 1964-01-15, has a PIA
    // of 1,000 and claims at 70 in 2034: 1,000 x 1.24 = 1,240 a month. His
    // family maximum (eligibility year 2026) is 1.50 x 1,000 = 1,500. The
    // spouse, born 1964-06-15 with a PIA of 100, claims at her FRA of 67 in
    // 2031; once he files she is also paid the excess of half his PIA over
    // hers, 500 - 100 = 400, unreduced (she is past FRA by then). The room is
    // 1,500 - 1,000 = 500, so the 400 is paid in full: 100 + 400 = 500 a month.
    // 2035 (both paid all year): 12 x (1,240 + 500) = 20,880. Counting his
    // 1,240 instead leaves 260: 12 x (1,240 + 100 + 260) = 19,200.
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Worker', dob: '1964-01-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'Spouse', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 70, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 100, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y2035 = result.years.find((y) => y.year === 2035)!
    expect(y2035.incomes.socialSecurity).toBeCloseTo(12 * (1_240 + 100 + 400), 6)
    expect(y2035.incomes.socialSecurity).not.toBeCloseTo(12 * (1_240 + 100 + 260), 0)
  })

  it('leaves the same room above the PIA when the worker claims early (20 CFR 404.404)', () => {
    // A real early claim. The worker, born 1964-01-15, has a PIA of 1,000.10
    // and claims at 62 in 2026: 70 percent, 700.07 a month. His family maximum
    // (eligibility 2026) is 1.50 x 1,000.10 = 1,500.15, floored to the dime,
    // 1,500.10, so the room above his PIA is 500.00. The spouse, born the same
    // day with no own PIA, claims at her FRA of 67 in 2031: her original
    // benefit, half his PIA, 500.05, is held to the 500.00 of room, unreduced.
    // 2032: 12 x (700.07 + 500.00) = 14,400.84. Counting his reduced 700.07
    // instead would leave 800.03 of room and pay her the whole 500.05:
    // 12 x (700.07 + 500.05) = 14,401.44.
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Worker', dob: '1964-01-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'Spouse', dob: '1964-01-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000.1, earnings: null, claimAge: { years: 62, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y2032 = result.years.find((y) => y.year === 2032)!
    expect(y2032.incomes.socialSecurity).toBeCloseTo(12 * (0.7 * 1_000.1 + 500), 6)
    expect(y2032.incomes.socialSecurity).not.toBeCloseTo(12 * (0.7 * 1_000.1 + 0.5 * 1_000.1), 2)
  })

  it('does not pay spousal before the higher earner has claimed', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 67, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 4_000, earnings: null, claimAge: { years: 70, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Low earner claimed (67), high earner has not (claims 70). No spousal yet:
    // only the low earner's own 9,600.
    const y2030 = result.years.find((y) => y.year === 2030)! // both 68
    expect(y2030.incomes.socialSecurity).toBeCloseTo(9_600, 6)
  })

  it('prorates former-spouse marital benefits by the claim month in the first year', () => {
    const plan = basePlan()
    plan.household.people[0]! = { ...plan.household.people[0]!, dob: '1964-07-01', retirementAge: null }
    plan.incomes = [
      {
        type: 'socialSecurity',
        id: testIds(),
        personId: 'p1',
        piaMonthly: 800,
        earnings: null,
        claimAge: { years: 62, months: 6 },
        formerSpouses: [{ id: 'ex', relationship: 'divorced', dob: '1958-01-01', piaMonthly: 4_000, marriageYears: 15, remarriedAtAge: null }],
      },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // Born 1964 -> FRA 67. At 62y6m (54 months early) her own 800 is paid at 72.5%
    // (580) and the excess of half the ex PIA over it, 2,000 - 800, at the spouse
    // factor 67.5% (810): 1,390 a month (402(q)(3)(B), (k)(3)(A)). Only the six
    // payable months after the claim month are paid in 2026.
    expect(result.years.find((y) => y.year === 2026)!.incomes.socialSecurity).toBeCloseTo((800 * 0.725 + (2_000 - 800) * 0.675) * 6, 6)
  })

  it('withholds current-spouse spousal benefits before FRA and credits them at FRA', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1964-06-15', sex: 'average', retirementAge: 67, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      wages(200_000, 'p1'),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 62, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 4_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    const highAnnual = 4_000 * 12 * claimFactor(1959, 6, 15, { years: 62, months: 0 })

    // Low earner's spousal benefit (560 + 1,200 x 0.65 = 1,340) beats their own
    // benefit at 62, but their wages withhold it from June 2026, the first month
    // of entitlement to both; January-May are paid under the claim-year
    // convention and not charged (403(f)(1)(A)). The household still receives
    // the high earner's benefit.
    const y2026 = result.years.find((y) => y.year === 2026)!
    expect(y2026.incomes.socialSecurity).toBeCloseTo(highAnnual + 1_340 * 5, 6)
    expect(y2026.ssEarningsTestWithheld).toBeCloseTo(1_340 * 7, 6)

    // From the June 2031 FRA month, the 55 months withheld in the reduction
    // period (June 2026 on) credit both reductions to 799 months: own
    // 800 x 0.972222 = 777.78, spouse excess 1,200 x 0.965278 = 1,158.33.
    const y2032 = result.years.find((y) => y.year === 2032)!
    expect(y2032.incomes.socialSecurity).toBeCloseTo(highAnnual + (777.7777777777778 + 1_158.3333333333333) * 12, 6)
    expect(y2032.incomes.socialSecurity - highAnnual).toBeCloseTo(23_233.333333, 5)
  })

  it('leaves a spouse uncapped by the family maximum when the worker delays: the room is above his PIA, not his benefit (20 CFR 404.404)', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1960-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 100, earnings: null, claimAge: { years: 70, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 1_000, earnings: null, claimAge: { years: 70, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // PIA 1,000 is below the first 2022 family-max bend point, so MFB = 150% PIA
    // = 1,500. The worker delayed to 124% PIA (1,240), but the room the spouse
    // shares is the maximum less his PIA, 500 (20 CFR 404.404), which holds her
    // whole excess of 500 - 100 = 400. Her own 124/mo (100 PIA x 1.24 at 70) and
    // the combination: the larger of her own benefit and her own PIA plus the
    // excess, 100 + 400 = 500 (the DRCs sit inside the 500, POMS RS 00615.694),
    // so the household is 1,240 + 500 a month. Counting his 1,240 left only 260
    // of room and paid her 124 + 260 = 384.
    const y2030 = result.years.find((y) => y.year === 2030)!
    expect(y2030.incomes.socialSecurity).toBeCloseTo((1_240 + 500) * 12, 6)
    expect(y2030.incomes.socialSecurity).not.toBeCloseTo((1_240 + 124 + 260) * 12, 0)
  })

  it('prorates current-spouse spousal benefits by both claim months', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Low', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'High', dob: '1962-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 800, earnings: null, claimAge: { years: 67, months: 6 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 4_000, earnings: null, claimAge: { years: 67, months: 6 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const highHalfYear = 4_000 * claimFactor(1962, 6, 15, { years: 67, months: 6 }) * 6
    const lowSpousalHalfYear = 0.5 * 4_000 * 6
    expect(result.years.find((y) => y.year === 2029)!.incomes.socialSecurity).toBeCloseTo(
      highHalfYear + lowSpousalHalfYear,
      6,
    )
  })

  it('withholds current-spouse survivor benefits before FRA and credits them at survivor FRA', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Survivor', dob: '1964-06-15', sex: 'average', retirementAge: 67, longevity: { planningAge: 95, source: 'manual' } },
      { id: 'p2', name: 'Deceased', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 66, source: 'manual' } },
    ]
    plan.incomes = [
      wages(200_000, 'p1'),
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 62, months: 0 } },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(5_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    // The widow(er) benefit, 3,000 x 0.796429 = 2,389.29 at 744 months, is
    // entitled from June 2026, her claim month (the death was in 2025); the
    // claim-year convention pays January-May, which cannot be charged.
    const y2026 = result.years.find((y) => y.year === 2026)!
    expect(y2026.incomes.socialSecurity).toBeCloseTo(5 * 3_000 * (1 - 0.285 * 60 / 84), 6)
    expect(y2026.ssEarningsTestWithheld).toBeCloseTo(7 * 3_000 * (1 - 0.285 * 60 / 84), 6)

    // The deceased claimed early, so RIB-LIM holds the survivor benefit at 82.5%
    // of the PIA. From the June 2031 survivor FRA month, the 55 months withheld
    // in the widow(er) reduction period (June 2026 on) credit the reduction to
    // 799 months, whose 2,949.11 the limit holds at 2,475; before June she is
    // paid 2,389.29, reduced at 744 months: 29,271.43 in 2031, 29,700 after.
    expect(result.years.find((y) => y.year === 2031)!.incomes.socialSecurity).toBeCloseTo(29_271.428571, 5)
    expect(result.years.find((y) => y.year === 2032)!.incomes.socialSecurity).toBeCloseTo(0.825 * 3_000 * 12, 6)
  })

  it('applies the trust-fund haircut from its start year', () => {
    const plan = basePlan()
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2000, earnings: null, claimAge: { years: 62, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    plan.assumptions.ssHaircut = { fromYear: 2034, cutPct: 19 }
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const y2033 = result.years.find((y) => y.year === 2033)!
    const y2034 = result.years.find((y) => y.year === 2034)!
    expect(y2034.incomes.socialSecurity).toBeCloseTo(y2033.incomes.socialSecurity * 0.81, 6)
  })

  it('warns and skips when neither PIA nor earnings are provided', () => {
    const plan = basePlan()
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: null, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
    expect(result.years.every((y) => y.incomes.socialSecurity === 0)).toBe(true)
    expect(result.warnings.join(' ')).toContain('no PIA')
  })

  it('derives PIA from an earnings history (AIME → bend points)', () => {
    const plan = basePlan()
    plan.household.people[0]!.dob = '1962-06-15' // eligibility 2024: published tables
    const earnings = []
    for (let y = 1984; y <= 2023; y++) earnings.push({ year: y, amount: 60_000 })
    plan.incomes = [
      { type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: null, earnings, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })

    const expected = computePiaFromEarnings({
      dobYear: 1962,
      dobMonth: 6,
      dobDay: 15,
      earnings,
      lastEarningsYear: 2023,
    })
    if (isPiaFromEarningsError(expected)) throw new Error(expected.code)
    expect(expected.piaMonthly).toBeGreaterThan(1_000)

    // The eligibility-year (2024) PIA is raised by the 2024 and 2025
    // cost-of-living increases, 2.5% and 2.8%, each floored to the dime
    // (42 U.S.C. 415(i)(2)(A)), to reach the 2026 start year's dollars.
    const floorToDime = (value: number): number => Math.floor(value * 10 + 1e-9) / 10
    const piaAtStart = floorToDime(floorToDime(expected.piaMonthly * 1.025) * 1.028)
    expect(piaAtStart).toBeGreaterThan(expected.piaMonthly)
    const claimYear = result.years.find((y) => y.year === 2029)! // age 67 = FRA: factor 1
    expect(claimYear.incomes.socialSecurity).toBeCloseTo(piaAtStart * 12, 6)
  })
})
