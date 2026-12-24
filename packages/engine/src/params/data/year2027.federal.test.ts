/** Published values transcribed from Rev. Proc. 2026-35 §§3.01/03/11/15/44/46,
 * SSA 91 FR 67380, CMS 91 FR 74570 + November 17 fact sheet and CY 2027
 * Rate Announcement Attachment V. URLs are in the corresponding rule records.
 * These expected values are source transcriptions, not engine output. */
import { expect, it } from 'vitest'
import { describeRule } from '../../rules/describeRule.js'
import { ACA_COVERAGE_YEARS, componentScale, packForYear } from '../index.js'
import { flatInflationPath } from '../indexingScale.js'
import { computeFederalTax } from '../../tax/federalTax.js'
import { medicareAnnualPremiumPerPerson } from '../../tax/medicare.js'
import { AWI_BY_YEAR, PIA_BEND_POINTS, FAMILY_MAXIMUM_BEND_POINTS, COLA_PCT_BY_YEAR } from '../../socialSecurity/ssaWageData.js'
import { excessEarnings } from '../../socialSecurity/earningsTest.js'
import { simulatePlan } from '../../projection/simulate.js'
import { basePlan, cash, noTax, validate, socialSecurityIncomeIn } from '../../projection/simulate.test-support.js'

const pack = packForYear(2027).pack

describeRule('irs-rev-proc-2026-35-income-tax-parameters-2027', {
  readings: { published: 16_600, previous: 16_100, historicalPreLandingProjection: 16_502.5 }, accepted: 'published',
}, ({ accepted }) => {
  it('reads all modeled income-tax dollars from the revenue procedure', () => {
    expect(pack.federalTax.standardDeduction).toEqual({ single: accepted, marriedFilingJointly: 33_200 })
    expect(pack.federalTax.age65Addition).toEqual({ single: 2_100, marriedFilingJointly: 1_700 })
    expect(pack.federalTax.brackets.single.map(b => b.lowerBound)).toEqual([0, 12_800, 52_025, 109_125, 208_325, 264_550, 661_375])
    expect(pack.federalTax.brackets.marriedFilingJointly.map(b => b.lowerBound)).toEqual([0, 25_600, 104_050, 218_250, 416_650, 529_100, 793_650])
    for (const brackets of [pack.federalTax.brackets.single, pack.federalTax.brackets.marriedFilingJointly]) expect(brackets.map(b => b.ratePct)).toEqual([10, 12, 22, 24, 32, 35, 37])
    expect(pack.capitalGains).toEqual({ rate15StartsAbove: { single: 51_050, marriedFilingJointly: 102_100 }, rate20StartsAbove: { single: 563_200, marriedFilingJointly: 633_600 } })
    expect(pack.federalTax.amt).toMatchObject({ exemption: { single: 93_000, marriedFilingJointly: 144_700 }, exemptionPhaseOutStart: { single: 515_950, marriedFilingJointly: 1_031_900 }, rate28StartsAbove: 252_500 })
    expect(pack.transferTax).toEqual({ annualGiftExclusionPerDonee: 20_000, basicExclusionAmount: 15_480_000 })
  })
  it('taxes the dollar above the first bracket start at 12%, for single and joint', () => {
    for (const [filingStatus, deduction, boundary, tax] of [
      ['single', 16_600, 12_800, 1_280], ['marriedFilingJointly', 33_200, 25_600, 2_560],
    ] as const) {
      const calc = (extra: number) => computeFederalTax({ year: 2027, filingStatus, ordinaryIncome: deduction + boundary + extra, capitalGains: 0, ssBenefits: 0, peopleAged65Plus: 0 })
      expect(calc(0).ordinaryTax).toBeCloseTo(tax, 6)
      expect(calc(1).ordinaryTax).toBeCloseTo(tax + 0.12, 6)
    }
  })
})

describeRule('ssa-91-fr-67380-program-parameters-2027', {
  readings: { published: 192_300, previous: 184_500 }, accepted: 'published',
}, ({ accepted }) => {
  it('reads every SSA pack field and the announced year tables as published', () => {
    expect(AWI_BY_YEAR[2025]).toBe(72_800.33)
    expect(PIA_BEND_POINTS[2027]).toEqual({ first: 1_340, second: 8_077 })
    expect(FAMILY_MAXIMUM_BEND_POINTS[2027]).toEqual({ first: 1_712, second: 2_471, third: 3_223 })
    expect(COLA_PCT_BY_YEAR[2026]).toBe(3.6)
    expect(pack.socialSecurity).toEqual({ colaPct: 3.6, taxableWageBase: accepted, earningsTestBelowFraAnnual: 25_560, earningsTestFraYearAnnual: 67_920, sgaMonthlyNonBlind: 1_770 })
  })
  it('withholds nothing at the exempt amount and one dollar at two dollars above it', () => {
    const input = { year: 2027, fraMonthIndex: 2030 * 12, belowFraExemptAnnual: pack.socialSecurity.earningsTestBelowFraAnnual, fraYearExemptAnnual: pack.socialSecurity.earningsTestFraYearAnnual }
    expect(excessEarnings({ ...input, wages: 25_560 })).toBe(0)
    expect(excessEarnings({ ...input, wages: 25_562 })).toBe(1)
  })
  it('applies the announced 2027 COLA to projection benefits under matchInflation', () => {
    const plan = basePlan()
    plan.assumptions.ssCola = { mode: 'matchInflation' }
    plan.assumptions.inflationPct = 2.5
    plan.household.people[0]!.dob = '1950-06-15'
    plan.incomes = [{ id: 'ss', type: 'socialSecurity', personId: 'p1', piaMonthly: 1_000, earnings: null, claimAge: { years: 66, months: 0 } }]
    plan.accounts = [cash(1_000_000)]
    const result = simulatePlan(validate(plan), { startYear: 2026, horizonEndYear: 2028, taxCalculator: noTax })
    expect(pack.socialSecurity.colaPct).toBe(3.6)
    // SSA 2027 fact sheet + COLA-factor hand worksheet: $1,000 x 1.036 x 12.
    // Previously $12,300 with 2.5% inflation; now $12,432 (a $132 increase).
    expect(socialSecurityIncomeIn(result, 2026)).toBe(12_000)
    expect(socialSecurityIncomeIn(result, 2027)).toBe(12_432)
    expect(socialSecurityIncomeIn(result, 2028)).toBeCloseTo(12_742.8, 8)
    expect(socialSecurityIncomeIn(result, 2027) / socialSecurityIncomeIn(result, 2026)).toBeCloseTo(1.036, 8)
  })
})

describeRule('cms-2027-medicare-parameters', {
  readings: { published: 209.4, previous: 202.9 }, accepted: 'published',
}, ({ accepted }) => {
  it('reads all modeled CMS figures, including the separate Part D benefit parameter', () => {
    expect(pack.medicare.partBStandardMonthly).toBe(accepted)
    expect(pack.medicare.partDAnnualOutOfPocketThreshold).toBe(2_400)
    expect(pack.medicare.irmaaTiers.map(t => t.magiOver)).toEqual([
      { single: 112_000, marriedFilingJointly: 224_000 }, { single: 141_000, marriedFilingJointly: 282_000 },
      { single: 177_000, marriedFilingJointly: 354_000 }, { single: 212_000, marriedFilingJointly: 424_000 }, { single: 500_000, marriedFilingJointly: 750_000 },
    ])
    expect(pack.medicare.irmaaTiers.map(t => t.partBTotalMonthly)).toEqual([293.1, 418.8, 544.4, 670, 711.8])
    expect(pack.medicare.irmaaTiers.map(t => t.partDSurchargeMonthly)).toEqual([15.4, 39.7, 64, 88.3, 96.4])
    expect(pack.medicare.irmaaTiers.map(t => t.applicablePct)).toEqual([35, 50, 65, 80, 85])
  })
  it('uses strict lower floors and the inclusive frozen top floor', () => {
    const at = { premiumYear: 2027, inflationFactorToYear: () => 1 }
    expect(medicareAnnualPremiumPerPerson(pack, 112_000, 'single', at).irmaaTier).toBe(0)
    expect(medicareAnnualPremiumPerPerson(pack, 112_001, 'single', at).partBAnnual).toBeCloseTo(293.1 * 12, 8)
    expect(medicareAnnualPremiumPerPerson(pack, 499_999, 'single', at).irmaaTier).toBe(4)
    expect(medicareAnnualPremiumPerPerson(pack, 500_000, 'single', at).irmaaTier).toBe(5)
  })
})

it('loads 2027 at scale one; 2028 projects from 2027, leaving statute intact', () => {
  for (const key of ['irsIncomeTax', 'ssaProgram', 'cmsMedicare'] as const) {
    expect(packForYear(2027).components[key]).toMatchObject({ baseYear: 2027, standIn: false })
    expect(componentScale(packForYear(2027), key, 2027, flatInflationPath(0.1))).toBe(1)
    expect(packForYear(2028).components[key]).toMatchObject({ baseYear: 2027, standIn: true })
    expect(componentScale(packForYear(2028), key, 2028, flatInflationPath(0.1))).toBeCloseTo(1.1, 8)
  }
  expect(packForYear(2027).isStandIn).toBe(false)
  expect(pack.federalTax.saltCap).toBe(40_400)
  expect(pack.federalTax.seniorDeduction!.amountPerPerson).toBe(6_000)
})

// FHA INFO 2026-29 (2026-12-02), quoted on HUD's FHA Single Family lender
// page: "The maximum claim amount (MCA) for all FHA-insured Title II HECMs
// will be $1,283,100 (150 percent of ... Freddie Mac['s] national conforming
// limit of $855,400)", for case numbers assigned January 1 through December
// 31, 2027. ML 2017-12's MIP rates (2% initial, 0.50% annual) are unchanged.
// 1.5 × 855,400 = 1,283,100. HUD's limit is not grown when unpublished, so
// 2028 carries 2027's as a stand-in (which the validated HECM mode refuses).
it('loads the HUD 2027 HECM maximum claim amount and keeps the MIP rates', () => {
  expect(1.5 * 855_400).toBe(1_283_100)
  expect(packForYear(2027).components.hudHecm).toMatchObject({ baseYear: 2027, standIn: false, source: 'FHA INFO 2026-29 (2026-12-02)' })
  expect(pack.hecm).toMatchObject({ maximumClaimAmount: 1_283_100, initialMipPct: 2, annualMipPct: 0.5 })
  expect(packForYear(2026).pack.hecm.maximumClaimAmount).toBe(1_249_125)
  expect(packForYear(2028).components.hudHecm).toMatchObject({ baseYear: 2027, standIn: true })
  expect(packForYear(2028).pack.hecm.maximumClaimAmount).toBe(1_283_100)
})

// The reach spec excludes only the currently unreachable projected-income
// informational arm. Fail when an ACA publication reopens that window, so
// its range and corpus must be restored instead of silently leaving it out.
it('holds the publication-horizon reason for the unreachable ACA informational arm', () => {
  for (const block of ACA_COVERAGE_YEARS) {
    expect(packForYear(block.coverageYear).components.irsIncomeTax.standIn,
      `Restore annualAcaResultPublication.ts line 221 to the reach spec and advance an1 to ${block.coverageYear}`,
    ).toBe(false)
  }
})
