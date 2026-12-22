import { afterEach, describe, expect, it, vi } from 'vitest'

import { describeRule } from '../rules/describeRule.js'

import { createEmptyPlan, parsePlan, type Plan } from '../model/plan.js'
import { EARLIEST_PACK_YEAR, EMBEDDED_REAL_YIELD_CURVE, LATEST_PACK_YEAR, packForYear } from '../params/index.js'
import { buildLadder } from '../ladder/ladderMath.js'
import { summarizeProjection } from '../projection/compare.js'
import { buildOptimizerInput } from '../projection/optimizePlan.js'
import { simulatePlan } from '../projection/simulate.js'
import {
  optimizeSchedule,
  type OptimizerInput,
  type OptimizerYear,
} from '../strategies/optimizer.js'
import type {
  StatePensionBasisPoolComputationResult,
  TaxCalculator,
  TaxYearInput,
} from '../projection/types.js'
import * as paramsModule from '../params/index.js'
import {
  applyCapitalLossCarryforward,
  combineTaxCalculators,
  computeFederalTax,
  createFederalTaxCalculator,
  saltCapForYear,
  saltLimitationAfterMagiPhasedown,
  taxableSocialSecurity,
} from './federalTax.js'


function validatePlan(plan: Plan): Plan {
  const parsed = parsePlan(plan)
  if (!parsed.ok) throw new Error(parsed.issues.join('; '))
  return parsed.plan
}

function input(partial: Partial<TaxYearInput>): TaxYearInput {
  return {
    year: 2026,
    filingStatus: 'single',
    ordinaryIncome: 0,
    capitalGains: 0,
    ssBenefits: 0,
    peopleAged65Plus: 0,
    ...partial,
  }
}

function optimizerZeroRateFixturePlan(): Plan {
  const plan = createEmptyPlan({
    newId: () => 'optimizer-flat-ltcg-fixture',
    now: () => new Date('2026-01-01T00:00:00.000Z'),
  })
  plan.assumptions.inflationPct = 0
  plan.assumptions.defaultReturnPct = 0
  plan.expenses.baseAnnual = 0
  plan.incomes = [{
    type: 'wages',
    id: 'optimizer-flat-ltcg-wages',
    personId: plan.household.people[0]!.id,
    annualGross: 16_100,
    endAge: null,
    realGrowthPct: 0,
  }]
  plan.accounts = [{
    type: 'taxable',
    id: 'optimizer-flat-ltcg-taxable',
    name: 'Taxable brokerage',
    ownerPersonId: null,
    annualReturnPct: null,
    balance: 1,
    costBasis: 0,
    annualContribution: 0,
  }]
  return plan
}

/** A one-rung, already-owned TIPS ladder whose maturity-year OID is visible in the cash-flow ledger. */
function tipsOidFixturePlan(annualWages = 0, ladderYear = 2027): Plan {
  let idCounter = 0
  const plan = createEmptyPlan({
    newId: () => `tips-oid-fixture-${++idCounter}`,
    now: () => new Date('2026-01-01T00:00:00.000Z'),
  })
  plan.assumptions.inflationPct = 3
  plan.assumptions.defaultReturnPct = 0
  plan.assumptions.healthcareExtraInflationPct = 0
  plan.expenses.baseAnnual = 0
  plan.expenses.healthcare = {
    pre65MonthlyPremiumPerPerson: 0,
    applyAcaCredit: false,
    medicareExtrasMonthlyPerPerson: 0,
  }
  plan.accounts = [{
    type: 'cash',
    id: 'tips-oid-cash',
    name: 'Cash',
    ownerPersonId: null,
    annualReturnPct: null,
    balance: 50_000,
    annualContribution: 0,
  }]
  if (annualWages > 0) {
    plan.incomes = [{
      type: 'recurring',
      id: 'tips-oid-wages',
      label: 'Ordinary wages',
      annualAmount: annualWages,
      startYear: null,
      endYear: null,
      inflationAdjusted: false,
      taxTreatment: 'ordinary',
    }]
  }
  plan.incomeFloor = {
    ladders: [{
      id: 'tips-oid-ladder',
      name: 'TIPS OID fixture',
      purpose: 'floor',
      startYear: ladderYear,
      endYear: ladderYear,
      annualRealAmount: 10_000,
    }],
  }
  return validatePlan(plan)
}

describe('ordinary brackets and standard deduction (2026)', () => {
  it('MFJ, $100k wages: 10% and 12% brackets after the standard deduction', () => {
    const d = computeFederalTax(input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 100_000 }))
    expect(d.deduction).toBe(32_200)
    expect(d.taxableIncome).toBe(67_800)
    // 10%×24,800 + 12%×43,000
    expect(d.ordinaryTax).toBeCloseTo(7_640, 6)
    expect(d.totalTax).toBeCloseTo(7_640, 6)
  })

  it('single, $250k wages: climbs through the 32% bracket', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 250_000 }))
    expect(d.taxableIncome).toBe(233_900)
    // 1,240 + 4,560 + 12,166 + 23,058 + 10,280
    expect(d.ordinaryTax).toBeCloseTo(51_304, 6)
  })

  it('zero income is zero tax', () => {
    const d = computeFederalTax(input({}))
    expect(d.totalTax).toBe(0)
    expect(d.taxableIncome).toBe(0)
  })
})

describe('Social Security taxation (provisional income)', () => {
  const pack = packForYear(2026).pack

  // IRC 86(a)(2)(A) is a sum, not a single percentage: 85 percent of the excess
  // over the adjusted base amount PLUS the tier-one amount already includible
  // between the base and adjusted base. Dropping that carry is the natural
  // misreading, and it understates inclusion by the whole tier-one band.
  //
  // Single filer, 20,000 of benefits, 30,000 of other AGI -> provisional 40,000.
  // Carry = min(10,000, 0.5 x (34,000 - 25,000)) = 4,500, which is the statute's
  // 4,500 cap arrived at from the threshold spread.
  // With carry:    0.85 x (40,000 - 34,000) + 4,500 = 9,600
  // Without carry: 0.85 x (40,000 - 34,000)         = 5,100
  describeRule('irc-86-a-taxable-social-security-two-tier', {
    readings: { tierOneCarriesIntoTheEightyFiveBand: 9_600, eightyFivePercentOfExcessAlone: 5_100 },
    accepted: 'tierOneCarriesIntoTheEightyFiveBand',
  }, ({ accepted, readings }) => {
    it('carries the capped tier-one amount into the 85 percent band', () => {
      const result = taxableSocialSecurity(pack, 'single', 30_000, 20_000)

      expect(result).toBeCloseTo(accepted, 6)
      expect(result).not.toBeCloseTo(readings.eightyFivePercentOfExcessAlone, 6)
    })
  })


  it('is zero below the first threshold', () => {
    expect(taxableSocialSecurity(pack, 'single', 10_000, 20_000)).toBe(0)
  })

  it('phases in at 50% between thresholds', () => {
    // provisional = 20,000 + 12,000 = 32,000 -> min(12,000, 0.5×7,000)
    expect(taxableSocialSecurity(pack, 'single', 20_000, 24_000)).toBeCloseTo(3_500, 6)
  })

  it('caps at 85% of benefits above the second threshold', () => {
    // provisional = 75,000 -> 0.85×41,000 + 4,500 = 39,350, capped at 25,500
    expect(taxableSocialSecurity(pack, 'single', 60_000, 30_000)).toBeCloseTo(25_500, 6)
  })

  it('flows into AGI in the full computation', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 20_000, ssBenefits: 24_000 }))
    expect(d.taxableSocialSecurity).toBeCloseTo(3_500, 6)
    expect(d.agi).toBeCloseTo(23_500, 6)
  })

  it('preserves signed pre-floor AGI without changing ordinary tax behavior', () => {
    const d = computeFederalTax(input({ capitalGains: -3_000 }))
    expect(d.agiBeforeFloor).toBe(-3_000)
    expect(d.agi).toBe(0)
    expect(d.magi).toBe(0)
    expect(d.taxableIncome).toBe(0)
    expect(d.totalTax).toBe(0)
  })
})

describe('section 1411 net investment income tax', () => {
  // IRC 1411(a)(1) taxes the LESSER of net investment income or the excess of
  // MAGI over the threshold. The natural misreading taxes the investment income
  // itself once the threshold is crossed, which overstates the tax whenever
  // income is mostly non-investment.
  //
  // Single filer, threshold 200,000. Ordinary 160,000 plus 50,000 of long-term
  // gains -> MAGI 210,000, so the excess is 10,000 while NII is 50,000.
  //   lesser-of:  0.038 x 10,000 = 380
  //   full NII:   0.038 x 50,000 = 1,900
  describeRule('irc-1411-a-net-investment-income-tax', {
    readings: { lesserOfNiiAndMagiExcess: 380, fullNetInvestmentIncome: 1_900 },
    accepted: 'lesserOfNiiAndMagiExcess',
  }, ({ accepted, readings }) => {
    it('taxes the smaller of investment income and the threshold excess', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 160_000,
        capitalGains: 50_000,
      }))

      expect(result.niit).toBeCloseTo(accepted, 6)
      expect(result.niit).not.toBeCloseTo(readings.fullNetInvestmentIncome, 6)
    })
  })
})

describe('modified adjusted gross income', () => {
  // IRC 1411(d) and 151(d)(5)(C)(iii)(II) define different foreign MAGI
  // addbacks. Discriminating vector: 2026 single, one person 65+, $10,000
  // taxable interest already INCLUDED in ordinaryIncome, no SS or capital
  // gains, inflationScale 1 via input() defaults. Established $20,000 section
  // 911(a)(1) earned-income exclusion plus $10,000 housing exclusion; zero
  // allocable deductions. Broad input is $30,000; narrow NIIT net addback is
  // $20,000.
  //
  // Primary worksheet (authority, not engine):
  //   A at $180,000 AGI: senior MAGI $210,000; NIIT MAGI $200,000 -> NIIT 0
  //   B at $70,000 AGI:  senior MAGI $100,000 -> 6,000 - 6% x 25,000 = 4,500
  //                      NIIT MAGI $90,000 -> NIIT 0
  // Omitted narrow at A reuses broad $30,000 -> NIIT MAGI $210,000 -> NIIT 380.
  // Narrow-for-both at B gives senior MAGI $90,000 -> senior deduction 5,100.
  // Allocation control at $185,000 AGI: broad $20,000; net NIIT $15,000 =
  //   $20,000 section 911(a)(1) excluded earned income - $5,000 section 911(d)(6)
  //   allocable reduction -> NIIT MAGI $200,000 and NIIT 0; gross $20,000 as the
  //   NIIT amount gives NIIT MAGI $205,000 and NIIT $190.
  describeRule('irc-1411-d-modified-agi-foreign-exclusion-addback', {
    readings: {
      acceptedCharacterized: { niit: 0, seniorDeduction: 4_500 },
      producedOmittedNarrow: { niit: 380, seniorDeduction: 4_500 },
      wrongNarrowForBoth: { niit: 0, seniorDeduction: 5_100 },
    },
    accepted: 'acceptedCharacterized',
    produced: 'producedOmittedNarrow',
  }, ({ accepted, produced, readings }) => {
    it('separates broad senior MAGI from narrow NIIT MAGI at computeFederalTax', () => {
      const shared = {
        peopleAged65Plus: 1,
        taxableInterestIncome: 10_000,
      }
      const broadForeignExclusionAddback = 30_000
      const narrowNiitNetAddback = 20_000

      const highAccepted = computeFederalTax(input({
        ...shared,
        ordinaryIncome: 180_000,
        foreignExclusionAddback: broadForeignExclusionAddback,
        niitSection911A1NetAddback: narrowNiitNetAddback,
      }))
      const lowAccepted = computeFederalTax(input({
        ...shared,
        ordinaryIncome: 70_000,
        foreignExclusionAddback: broadForeignExclusionAddback,
        niitSection911A1NetAddback: narrowNiitNetAddback,
      }))
      const highProduced = computeFederalTax(input({
        ...shared,
        ordinaryIncome: 180_000,
        foreignExclusionAddback: broadForeignExclusionAddback,
      }))
      const lowProduced = computeFederalTax(input({
        ...shared,
        ordinaryIncome: 70_000,
        foreignExclusionAddback: broadForeignExclusionAddback,
      }))
      const lowWrongNarrowForBoth = computeFederalTax(input({
        ...shared,
        ordinaryIncome: 70_000,
        foreignExclusionAddback: narrowNiitNetAddback,
        niitSection911A1NetAddback: narrowNiitNetAddback,
      }))

      const acceptedResult = {
        niit: highAccepted.niit,
        seniorDeduction: lowAccepted.seniorDeduction,
      }
      const producedResult = {
        niit: highProduced.niit,
        seniorDeduction: lowProduced.seniorDeduction,
      }
      const wrongNarrowForBothResult = {
        niit: lowWrongNarrowForBoth.niit,
        seniorDeduction: lowWrongNarrowForBoth.seniorDeduction,
      }

      expect(highAccepted.agi).toBe(180_000)
      expect(lowAccepted.agi).toBe(70_000)
      expect(highProduced.agi).toBe(180_000)
      expect(lowProduced.agi).toBe(70_000)

      expect(highAccepted.magi).toBe(210_000)
      expect(highAccepted.niitMagi).toBe(200_000)
      expect(lowAccepted.magi).toBe(100_000)
      expect(lowAccepted.niitMagi).toBe(90_000)

      expect(acceptedResult).toEqual(accepted)
      expect(producedResult).toEqual(produced)
      expect(wrongNarrowForBothResult).toEqual(readings.wrongNarrowForBoth)
      expect(producedResult).not.toEqual(accepted)
      expect(wrongNarrowForBothResult).not.toEqual(accepted)

      const section911A1ExcludedEarnedIncome = 20_000
      const allocableSection911D6Reduction = 5_000
      const netNiitAddback = section911A1ExcludedEarnedIncome - allocableSection911D6Reduction

      expect(netNiitAddback).toBe(15_000)

      const allocationAccepted = computeFederalTax(input({
        ordinaryIncome: 185_000,
        taxableInterestIncome: 10_000,
        foreignExclusionAddback: section911A1ExcludedEarnedIncome,
        niitSection911A1NetAddback: netNiitAddback,
      }))
      const allocationWrongGrossNiit = computeFederalTax(input({
        ordinaryIncome: 185_000,
        taxableInterestIncome: 10_000,
        foreignExclusionAddback: section911A1ExcludedEarnedIncome,
        niitSection911A1NetAddback: section911A1ExcludedEarnedIncome,
      }))

      expect(allocationAccepted.magi).toBe(205_000)
      expect(allocationAccepted.niitMagi).toBe(200_000)
      expect(allocationAccepted.niit).toBe(0)
      expect(allocationWrongGrossNiit.niitMagi).toBe(205_000)
      expect(allocationWrongGrossNiit.niit).toBe(190)
    })
  })

  describe('broad and narrow foreign-exclusion addbacks at computeFederalTax', () => {
    it('preserves legacy behavior when the narrow member is omitted', () => {
      const broadOnly = computeFederalTax(input({
        ordinaryIncome: 180_000,
        taxableInterestIncome: 10_000,
        foreignExclusionAddback: 30_000,
      }))
      expect(broadOnly.niit).toBe(380)
      expect(broadOnly.magi).toBe(210_000)
      expect(broadOnly.niitMagi).toBe(210_000)
    })

    it('honors explicit narrow zero with a nonzero broad at the NIIT leg only', () => {
      const d = computeFederalTax(input({
        ordinaryIncome: 180_000,
        taxableInterestIncome: 10_000,
        foreignExclusionAddback: 30_000,
        niitSection911A1NetAddback: 0,
      }))
      expect(d.magi).toBe(210_000)
      expect(d.niitMagi).toBe(180_000)
      expect(d.niit).toBe(0)
    })

    // Field-presence contract only: positive narrow without broad. Worksheet from
    // IRC 1411(d) and sibling irc-1411-d-modified-agi-foreign-exclusion-addback
    // (same $20,000 narrow / $10,000 investment-income setup as the describeRule
    // vector, but broad omitted). AGI $190,000 with $10,000 included interest;
    // narrow $20,000 -> senior/broad MAGI $190,000, NIIT MAGI $210,000, NIIT
    // $380. Does not certify full exclusion eligibility or gross/net mapping.
    it('accepts positive narrow addback without broad and without silent broad default', () => {
      const narrowOnly = {
        ordinaryIncome: 190_000,
        taxableInterestIncome: 10_000,
        niitSection911A1NetAddback: 20_000,
      }
      const narrowOnlyInput = input(narrowOnly)
      expect(narrowOnlyInput.foreignExclusionAddback).toBeUndefined()
      const d = computeFederalTax(narrowOnlyInput)
      expect(d.agi).toBe(190_000)
      expect(d.magi).toBe(190_000)
      expect(d.niitMagi).toBe(210_000)
      expect(d.niit).toBe(380)
    })

    // Unsaturated §86 control: ordinary 0, benefits 20k, broad addback 30k.
    // Primary sibling 2A fixture (worksheet above) retains senior phase-out
    // discrimination; senior 6000 here is unsaturated, not a phase-out proof.
    // PI 40k -> taxable SS 0.85*(40k-34k)+min(10k,4500)=9600; AGI 9600;
    // broad MAGI 39600. Narrow NIIT MAGI 9600 / 29600 / 39600. Rejected
    // source-swaps: narrow 0 -> taxable SS 0; narrow 20k -> 2500.
    it('unsaturated §86 broad-source transport', () => {
      const base = {
        ordinaryIncome: 0,
        peopleAged65Plus: 1,
        ssBenefits: 20_000,
        foreignExclusionAddback: 30_000,
      }
      const narrowZero = computeFederalTax(input({ ...base, niitSection911A1NetAddback: 0 }))
      const narrowTwenty = computeFederalTax(input({ ...base, niitSection911A1NetAddback: 20_000 }))
      const omitted = computeFederalTax(input(base))

      for (const d of [narrowZero, narrowTwenty, omitted]) {
        expect(d.taxableSocialSecurity).toBe(9_600)
        expect(d.agi).toBe(9_600)
        expect(d.magi).toBe(39_600)
        expect(d.seniorDeduction).toBe(6_000)
      }
      expect(narrowZero.niitMagi).toBe(9_600)
      expect(narrowTwenty.niitMagi).toBe(29_600)
      expect(omitted.niitMagi).toBe(39_600)
    })
  })

  // IRC 1411(c)(1)(A)(i) reaches gross income from interest, and section 103
  // interest never enters gross income, so tax-exempt interest is not net
  // investment income; 1411(d) adds back only the section 911 exclusion, so it
  // does not lift the threshold leg either. Both misreadings are natural
  // because sections 86 and 36B DO add tax-exempt interest back, and each one
  // produces a different wrong tax here.
  //
  // Single, 190,000 of ordinary income of which 10,000 is taxable interest,
  // plus 50,000 of tax-exempt interest and no Social Security:
  //   outside both legs: MAGI 190,000 stays under the 200,000 threshold -> 0
  //   in the MAGI leg:   min(10,000, 240,000 - 200,000) = 10,000       -> 380
  //   in both legs:      min(60,000, 240,000 - 200,000) = 40,000     -> 1,520
  describeRule('irc-1411-tax-exempt-interest-outside-both-niit-legs', {
    readings: { outsideBothLegs: 0, inTheMagiLegOnly: 380, inBothLegs: 1_520 },
    accepted: 'outsideBothLegs',
  }, ({ accepted, readings }) => {
    it('keeps tax-exempt interest out of investment income and out of the threshold leg', () => {
      const d = computeFederalTax(input({
        ordinaryIncome: 190_000,
        taxableInterestIncome: 10_000,
        taxExemptInterest: 50_000,
      }))

      // Section 103(a): the amount never reaches AGI or taxable income either.
      expect(d.agi).toBeCloseTo(190_000, 6)
      expect(d.magi).toBeCloseTo(190_000, 6)
      expect(d.taxableIncome).toBeCloseTo(173_900, 6)

      expect(d.niit).toBeCloseTo(accepted, 6)
      expect(d.niit).not.toBeCloseTo(readings.inTheMagiLegOnly, 6)
      expect(d.niit).not.toBeCloseTo(readings.inBothLegs, 6)
    })
  })
})

describe('IRC 103 municipal-bond interest exclusion', () => {
  // IRC 103(a) excludes state and local bond interest from gross income by
  // direct inclusion. Munis can still raise AGI only through section 86
  // taxable Social Security. The rejected reading treats the same $50,000 as
  // ordinary interest, raising AGI and taxable income by the amount the
  // statute excludes.
  describeRule('irc-103-a-state-local-bond-interest-exclusion', {
    readings: {
      excludedFromGrossIncome: { agi: 190_000, taxableIncome: 173_900 },
      includedInGrossIncome: { agi: 240_000, taxableIncome: 223_900 },
    },
    accepted: 'excludedFromGrossIncome',
  }, ({ accepted, readings }) => {
    it('keeps municipal-bond interest out of federal AGI and taxable income by direct inclusion', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 190_000,
        taxExemptInterest: 50_000,
      }))
      const observed = { agi: result.agi, taxableIncome: result.taxableIncome }

      expect(observed).toEqual(accepted)
      expect(observed).not.toEqual(readings.includedInGrossIncome)
    })

    // Section 86 path: munis raise provisional income and therefore the
    // taxable-SS inclusion that enters AGI, without the interest itself
    // entering AGI. Single, $24,000 of benefits and $20,000 of munis:
    //   with munis: taxable SS $3,500 → AGI $3,500
    //   without munis: taxable SS $0 → AGI $0
    //   if munis were ordinary income: AGI would include the $20,000
    it('raises AGI only by the taxable-Social-Security increment when munis enter provisional income', () => {
      const withMunis = computeFederalTax(input({
        ssBenefits: 24_000,
        taxExemptInterest: 20_000,
      }))
      const withoutMunis = computeFederalTax(input({
        ssBenefits: 24_000,
      }))
      const asOrdinaryInterest = computeFederalTax(input({
        ordinaryIncome: 20_000,
        ssBenefits: 24_000,
      }))

      expect(withMunis.taxableSocialSecurity).toBeCloseTo(3_500, 6)
      expect(withoutMunis.taxableSocialSecurity).toBe(0)
      expect(withMunis.agi).toBeCloseTo(3_500, 6)
      expect(withoutMunis.agi).toBe(0)
      // AGI moved only by the taxable-SS increment, not by the $20,000 itself.
      expect(withMunis.agi - withoutMunis.agi).toBeCloseTo(
        withMunis.taxableSocialSecurity - withoutMunis.taxableSocialSecurity,
        6,
      )
      expect(withMunis.agi).toBeLessThan(asOrdinaryInterest.agi)
      expect(asOrdinaryInterest.agi).toBeGreaterThan(20_000)
    })
  })
})

describe('section 1211 capital loss limitation', () => {
  // IRC 1211(b) allows a net capital loss against ordinary income only up to
  // the lower of 3,000 dollars or the excess of losses over gains. The rest is
  // not forfeited -- 1212(b) carries it forward -- so the discriminating point
  // is how much lands in THIS year, not whether the loss is usable at all.
  //
  // A 10,000 loss with no gains: 3,000 is deducted now and 7,000 carries.
  describeRule('irc-1211-b-capital-loss-ordinary-offset', {
    readings: { cappedAtThreeThousand: 3_000, wholeLossAgainstOrdinary: 10_000 },
    accepted: 'cappedAtThreeThousand',
  }, ({ accepted, readings }) => {
    it('deducts only the annual cap and carries the rest forward', () => {
      const result = applyCapitalLossCarryforward(0, 80_000, -10_000, 3_000)

      expect(result.usedAgainstOrdinary).toBe(accepted)
      expect(result.usedAgainstOrdinary).not.toBe(readings.wholeLossAgainstOrdinary)
      // 1212(b): the balance is carried, not forfeited.
      expect(result.remaining).toBe(7_000)
    })
  })
})

describe('section 1212 capital-loss carryforward', () => {
  // IRC 1212(b)(1) makes the unabsorbed loss a loss in the succeeding year.
  // Opening pool $10,000: year one burns the $3,000 section 1211 allowance
  // against ordinary income (remaining $7,000). Year two's $10,000 gain absorbs
  // that pool, leaving $3,000 preferential gain. At this income that is $450 of
  // capital-gains tax; the rejected reading forfeits the pool and taxes all
  // $10,000, $1,500. Year three still has a live pool path (remaining $0 after
  // year two) so the no-expiration claim is not a single-year accident.
  // Fixture locks against the 2026 pack via createFederalTaxCalculator.
  function carryforwardSimulatePlan(): Plan {
    const plan = createEmptyPlan({
      newId: () => 'carryforward-1212-fixture',
      now: () => new Date('2026-01-01T00:00:00.000Z'),
    })
    plan.household.people[0] = {
      id: 'p1',
      name: 'Pat',
      dob: '1962-06-15',
      sex: 'average',
      retirementAge: 64,
      longevity: { planningAge: 90, source: 'manual' },
    }
    plan.household.capitalLossCarryforward = 10_000
    plan.assumptions.inflationPct = 0
    plan.assumptions.defaultReturnPct = 0
    plan.expenses.baseAnnual = 40_000
    plan.incomes = [
      {
        type: 'recurring',
        id: 'pension',
        label: 'Pension',
        annualAmount: 120_000,
        startYear: 2026,
        endYear: null,
        inflationAdjusted: false,
        taxTreatment: 'ordinary',
      },
      {
        type: 'oneTime',
        id: 'gain-2027',
        label: 'Stock sale 2027',
        year: 2027,
        inflationAdjusted: false,
        amount: 10_000,
        taxTreatment: 'capitalGain',
      },
      {
        type: 'oneTime',
        id: 'gain-2028',
        label: 'Stock sale 2028',
        year: 2028,
        inflationAdjusted: false,
        amount: 1_000,
        taxTreatment: 'capitalGain',
      },
    ]
    plan.accounts = [{
      type: 'cash',
      id: 'cash',
      name: 'Cash',
      ownerPersonId: null,
      annualReturnPct: 0,
      balance: 500_000,
      annualContribution: 0,
    }]
    return plan
  }

  describeRule('irc-1212-b-capital-loss-carryforward', {
    readings: { carriesIntoTheSucceedingYear: 450, expiresAfterFirstAllowance: 1_500 },
    accepted: 'carriesIntoTheSucceedingYear',
  }, ({ accepted, readings }) => {
    it('threads the unabsorbed pool through simulatePlan into year-two capital-gains tax', () => {
      const result = simulatePlan(validatePlan(carryforwardSimulatePlan()), {
        startYear: 2026,
        horizonEndYear: 2028,
        taxCalculator: createFederalTaxCalculator(),
      })
      const y2026 = result.years.find((y) => y.year === 2026)!
      const y2027 = result.years.find((y) => y.year === 2027)!
      const y2028 = result.years.find((y) => y.year === 2028)!

      expect(y2026.capitalLossCarryforwardRemaining).toBe(7_000)
      expect(y2027.advisoryFederalTax!.detail.capitalGainsTax).toBe(accepted)
      expect(y2027.advisoryFederalTax!.detail.capitalGainsTax).not.toBe(readings.expiresAfterFirstAllowance)
      expect(y2027.capitalLossCarryforwardRemaining).toBe(0)
      // Year three still projects with the exhausted pool — no fixed expiration year.
      expect(y2028.capitalLossCarryforwardRemaining).toBe(0)
      expect(y2028.advisoryFederalTax!.detail.capitalGainsTax).toBeGreaterThan(0)
    })
  })
})

describe('section 1212(b)(2) zero-income allowance preservation', () => {
  // With ordinary income 0 and a $10,000 opening pool, section 1212(b)(2) treats
  // as short-term capital gain only the lesser of the section 1211(b) allowance
  // or adjusted taxable income — so the pool stays $10,000. The engine burns
  // $3,000 anyway, leaving $7,000.
  describeRule('irc-1212-b-2-zero-income-section-1211-allowance-preserves-carryforward', {
    readings: { statutePreservesPool: 10_000, engineBurnsThreeThousand: 7_000 },
    accepted: 'statutePreservesPool',
    produced: 'engineBurnsThreeThousand',
  }, ({ accepted, produced }) => {
    it('burns the annual allowance from the pool even when ordinary income is zero', () => {
      const result = applyCapitalLossCarryforward(10_000, 0, 0, 3_000)

      expect(result.usedAgainstOrdinary).toBe(3_000)
      expect(result.remaining).toBe(produced)
      expect(result.remaining).not.toBe(accepted)
    })
  })
})

describe('section 55 alternative minimum tax', () => {
  // IRC 55(a) imposes the AMT as the EXCESS of the tentative minimum tax over
  // the regular tax. Treating the tentative amount as the tax owed is the
  // natural misreading and would add a phantom liability to every year where
  // regular tax already exceeds it -- which is most of them.
  //
  // Single filer, 200,000 ordinary. Taxable is 183,900 after the 16,100
  // standard deduction, and that deduction is added back as a preference, so
  // AMTI is 200,000. Below the 500,000 phase-out start the exemption is the
  // full 90,100, leaving a 109,900 taxable excess taxed at 26 percent = 28,574.
  // Regular tax on 183,900 is larger, so nothing is owed.
  describeRule('irc-55-a-amt-is-the-excess-over-regular-tax', {
    readings: { excessOverRegularTax: 0, tentativeMinimumTaxItself: 28_574 },
    accepted: 'excessOverRegularTax',
  }, ({ accepted, readings }) => {
    it('owes nothing when the regular tax already exceeds the tentative amount', () => {
      const result = computeFederalTax(input({ ordinaryIncome: 200_000 }))

      expect(result.tentativeMinimumTax).toBeCloseTo(readings.tentativeMinimumTaxItself, 6)
      expect(result.alternativeMinimumTax).toBe(accepted)
    })
  })

  // Pub. L. 119-21 substitutes 50 percent for 25 percent from 2026. A reader
  // checking the unamended text of 55(d) will conclude the pack is wrong, so
  // this fixture exists to answer that objection with a number.
  //
  // IRC 55(d)(4)(A)(ii)(I)-(II) substitutes a 1,000,000 joint threshold
  // and 50 percent of it for an unmarried taxpayer; subclause (IV) substitutes
  // a 50 percent phase-out rate for 25 percent from 2026. Exemptions are the
  // indexed 2026 pack figures (90,100 single / 140,200 joint) under
  // irc-55-d-exemption-phase-out-rate.
  //
  // Single filer, AMTI 600,000 -- 100,000 over the 500,000 threshold:
  //   at 50 percent: 90,100 - 50,000 = 40,100
  //   at 25 percent: 90,100 - 25,000 = 65,100
  //
  // MFJ, AMTI 1,100,000 -- 100,000 over the 1,000,000 threshold:
  //   at 50 percent: 140,200 - 50,000 = 90,200
  //   at 25 percent: 140,200 - 25,000 = 115,200
  //
  // The unmodified 112,500 single / 150,000 joint thresholds make both
  // fixture exemptions negative, so the section 55(d)(2) floor produces 0.
  describeRule('irc-55-d-exemption-phase-out-rate', {
    readings: {
      current2026Substitutions: { single: 40_100, marriedFilingJointly: 90_200 },
      rateStillTwentyFivePercent: { single: 65_100, marriedFilingJointly: 115_200 },
      unmodified112500And150000Thresholds: { single: 0, marriedFilingJointly: 0 },
    },
    accepted: 'current2026Substitutions',
  }, ({ accepted, readings }) => {
    it('reduces the exemption by fifty cents per dollar above the threshold', () => {
      const single = computeFederalTax(input({ ordinaryIncome: 600_000 }))
      const mfj = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 1_100_000,
      }))

      expect(single.amtExemption).toBe(accepted.single)
      expect(single.amtExemption).not.toBe(readings.rateStillTwentyFivePercent.single)
      expect(single.amtExemption).not.toBe(readings.unmodified112500And150000Thresholds.single)

      expect(mfj.amtExemption).toBe(accepted.marriedFilingJointly)
      expect(mfj.amtExemption).not.toBe(readings.rateStillTwentyFivePercent.marriedFilingJointly)
      expect(mfj.amtExemption).not.toBe(readings.unmodified112500And150000Thresholds.marriedFilingJointly)
    })
  })
})

describe('capital gains stacking', () => {
  // IRC 1(h)(1) measures the preferential bands from where ordinary taxable
  // income ends, not from zero. Taxing the gain independently is the natural
  // misreading and it can zero the liability outright.
  //
  // Single filer, 2026. 56,100 ordinary and 20,000 of gains, less the 16,100
  // standard deduction, gives 40,000 of ordinary taxable income with the gain
  // sitting from 40,000 to 60,000. The 15 percent band opens above 49,450:
  //   stacked:      (60,000 - 49,450) x 0.15 = 1,582.50
  //   from zero:    20,000 sits entirely below 49,450, so nothing is taxed
  describeRule('irc-1-h-capital-gain-stacked-on-ordinary', {
    readings: { stackedOnOrdinaryIncome: 1_582.5, taxedIndependentlyFromZero: 0 },
    accepted: 'stackedOnOrdinaryIncome',
  }, ({ accepted, readings }) => {
    it('measures the preferential bands from the top of ordinary income', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 56_100,
        capitalGains: 20_000,
      }))

      expect(result.ordinaryTaxable).toBe(40_000)
      expect(result.capitalGainsTax).toBeCloseTo(accepted, 6)
      expect(result.capitalGainsTax).not.toBeCloseTo(readings.taxedIndependentlyFromZero, 6)
    })
  })

  // Single filer, 2026 pack only. $16,100 of ordinary income exactly absorbs the
  // standard deduction, so $600,000 of modeled preferential gain fills the
  // $0 layer to $49,450, the $15 layer from $49,450 through $545,500, and then
  // the $20 layer. The statutory result is
  //   ($545,500 - $49,450) x 0.15 + ($600,000 - $545,500) x 0.20 = $85,307.50.
  // The rejected reading leaves the top layer at 15 percent, producing
  //   ($600,000 - $49,450) x 0.15 = $82,582.50.
  // This fixture locks the rates and layer order against the 2026 pack only.
  describeRule('irc-1-h-1-0-15-20-preferential-rate-schedule', {
    readings: { statutoryZeroFifteenTwentyLayers: 85_307.5, flatFifteenAboveZeroLayer: 82_582.5 },
    accepted: 'statutoryZeroFifteenTwentyLayers',
  }, ({ accepted, readings }) => {
    it('moves modeled preferential gain into the 20 percent layer above the second breakpoint', () => {
      const result = computeFederalTax(input({ ordinaryIncome: 16_100, capitalGains: 600_000 }))

      expect(result.capitalGainsTax).toBeCloseTo(accepted, 6)
      expect(result.capitalGainsTax).not.toBeCloseTo(readings.flatFifteenAboveZeroLayer, 6)
    })
  })

  it('keeps gains in the 0% bracket when ordinary income is low (MFJ)', () => {
    const d = computeFederalTax(
      input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 50_000, capitalGains: 80_000 }),
    )
    expect(d.ordinaryTaxable).toBe(17_800)
    expect(d.preferentialIncome).toBe(80_000)
    expect(d.capitalGainsTax).toBe(0) // stack tops out at 97,800 < 98,900
    expect(d.ordinaryTax).toBeCloseTo(1_780, 6)
  })

  it('taxes only the portion stacked above the 0% threshold at 15%', () => {
    const d = computeFederalTax(
      input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 50_000, capitalGains: 100_000 }),
    )
    // Stack runs 17,800 -> 117,800; 0% to 98,900, then 15% on 18,900.
    expect(d.capitalGainsTax).toBeCloseTo(2_835, 6)
  })

  it('stacks qualified dividends at preferential rates while including them in AGI', () => {
    const d = computeFederalTax(
      input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 50_000, qualifiedDividends: 100_000 }),
    )
    expect(d.agi).toBe(150_000)
    expect(d.preferentialIncome).toBe(100_000)
    expect(d.capitalGainsTax).toBeCloseTo(2_835, 6)
  })

  it('does not let capital losses offset qualified dividends', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 100_000, capitalGains: -3_000, qualifiedDividends: 50_000 }))
    expect(d.agi).toBe(147_000)
    expect(d.preferentialIncome).toBe(50_000)
  })

  it('applies NIIT over the MAGI threshold', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 150_000, capitalGains: 100_000 }))
    expect(d.magi).toBe(250_000)
    expect(d.niitMagi).toBe(250_000)
    expect(d.niit).toBeCloseTo(1_900, 6) // 3.8% × min(100k, 50k over 200k)
    expect(d.capitalGainsTax).toBeCloseTo(15_000, 6) // all gains in the 15% layer
    expect(d.ordinaryTax).toBeCloseTo(24_734, 6)
    expect(d.totalTax).toBeCloseTo(41_634, 6)
  })

  it('includes taxable interest and dividends in NIIT investment income', () => {
    const d = computeFederalTax(
      input({
        ordinaryIncome: 250_000,
        capitalGains: 30_000,
        qualifiedDividends: 20_000,
        taxableInterestIncome: 10_000,
        ordinaryDividends: 5_000,
      }),
    )
    expect(d.magi).toBe(300_000)
    expect(d.niitMagi).toBe(300_000)
    expect(d.niit).toBeCloseTo(65_000 * 0.038, 6)
  })
})

describe('optimizer flat preferential-rate approximation', () => {
  // Both readings are marginal RATES. The statutory side is the exact-tax delta
  // on the same plan facts the optimizer sees (with vs without one more dollar
  // of modeled preferential gain). The produced side is buildOptimizerInput's
  // flat taxable-bucket rate.
  describeRule('irc-1-h-optimizer-flat-fifteen-percent-preferential-rate', {
    readings: { statutoryZeroLayerMarginal: 0, optimizerFlatRate: 0.15 },
    accepted: 'statutoryZeroLayerMarginal',
    produced: 'optimizerFlatRate',
    note: 'zero-percent layer dollar',
  }, ({ accepted, produced }) => {
    it('prices a zero-layer marginal dollar at 15 percent inside the linearized solve', () => {
      const plan = optimizerZeroRateFixturePlan()
      const wages = 16_100
      const withoutGain = computeFederalTax(input({ ordinaryIncome: wages, capitalGains: 0 }))
      const withGain = computeFederalTax(input({ ordinaryIncome: wages, capitalGains: 1 }))
      const statutoryMarginal = withGain.capitalGainsTax - withoutGain.capitalGainsTax
      const optimizerInput = buildOptimizerInput(plan, {
        startYear: 2026,
        taxCalculator: createFederalTaxCalculator(),
      })

      expect(statutoryMarginal).toBe(accepted)
      expect(optimizerInput.ltcgRate).toBe(produced)
      expect(optimizerInput.ltcgRate).not.toBe(accepted)
      expect(plan.accounts[0]).toMatchObject({ balance: 1, costBasis: 0 })
      expect(plan.incomes[0]).toMatchObject({ annualGross: wages })
    })
  })

  // Gain far above the 2026 single maximum 15-percent rate amount ($545,500)
  // so the statutory marginal dollar is in the 20-percent layer.
  function optimizerTwentyPercentFixturePlan(): Plan {
    const plan = createEmptyPlan({
      newId: () => 'optimizer-flat-ltcg-20pct-fixture',
      now: () => new Date('2026-01-01T00:00:00.000Z'),
    })
    plan.assumptions.inflationPct = 0
    plan.assumptions.defaultReturnPct = 0
    plan.expenses.baseAnnual = 0
    plan.incomes = [{
      type: 'wages',
      id: 'optimizer-flat-ltcg-20-wages',
      personId: plan.household.people[0]!.id,
      annualGross: 16_100,
      endAge: null,
      realGrowthPct: 0,
    }]
    plan.accounts = [{
      type: 'taxable',
      id: 'optimizer-flat-ltcg-20-taxable',
      name: 'Taxable brokerage',
      ownerPersonId: null,
      annualReturnPct: null,
      balance: 600_000,
      costBasis: 0,
      annualContribution: 0,
    }]
    return plan
  }

  describeRule('irc-1-h-optimizer-flat-fifteen-percent-preferential-rate', {
    readings: { statutoryTwentyLayerMarginal: 0.20, optimizerFlatRate: 0.15 },
    accepted: 'statutoryTwentyLayerMarginal',
    produced: 'optimizerFlatRate',
    note: 'twenty-percent layer dollar',
  }, ({ accepted, produced }) => {
    it('prices a twenty-percent-layer marginal dollar at 15 percent inside the linearized solve', () => {
      const plan = optimizerTwentyPercentFixturePlan()
      const wages = 16_100
      expect(plan.accounts[0]).toMatchObject({ balance: 600_000, costBasis: 0 })
      expect(plan.incomes[0]).toMatchObject({ annualGross: wages })
      const taxable = plan.accounts[0]!
      if (taxable.type !== 'taxable') throw new Error('expected taxable account')
      const baseGain = taxable.balance - taxable.costBasis
      const withoutExtra = computeFederalTax(input({ ordinaryIncome: wages, capitalGains: baseGain }))
      const withExtra = computeFederalTax(input({ ordinaryIncome: wages, capitalGains: baseGain + 1 }))
      const statutoryMarginal = withExtra.capitalGainsTax - withoutExtra.capitalGainsTax
      const optimizerInput = buildOptimizerInput(plan, {
        startYear: 2026,
        taxCalculator: createFederalTaxCalculator(),
      })

      expect(statutoryMarginal).toBeCloseTo(accepted, 10)
      expect(optimizerInput.ltcgRate).toBe(produced)
      expect(optimizerInput.ltcgRate).not.toBe(accepted)
    })
  })
})

describe('wash-sale disallowance approximation', () => {
  // One engine input: taxable $40,000 / basis $50,000 (embedded $10,000 loss),
  // sold in full in year one. Wages ($80,000) absorb the section 1211(b) $3,000
  // ordinary offset; the one-time goal is wages + balance so the wage stream
  // cannot fund the spend alone and the taxable account must be sold in full.
  // Pre-Medicare (age 60) so no premium drain. The Plan cannot express a
  // replacement purchase inside the 61-day window — that collapse is the
  // approximation.
  //
  // Authority-side paired limbs (same sale; the Plan cannot say whether a
  // substantially identical replacement was bought):
  //
  // - replacementInsideSixtyOneDayWindow: §1091(a) disallows the loss → $0
  //   deductible against ordinary income.
  // - noReplacementPurchase: the loss is allowed → $3,000 section 1211(b)
  //   ordinary offset.
  //
  // produced applies the single observed ordinary-offset figure to both limbs.
  const WASH_SALE_BALANCE = 40_000
  const WASH_SALE_BASIS = 50_000
  const WASH_SALE_LOSS = WASH_SALE_BALANCE - WASH_SALE_BASIS
  const WASH_SALE_WAGES = 80_000

  function washSaleSimulatePlan(): Plan {
    const plan = createEmptyPlan({
      newId: () => 'wash-sale-1091-fixture',
      now: () => new Date('2026-01-01T00:00:00.000Z'),
    })
    plan.household.people[0] = {
      id: 'p1',
      name: 'Pat',
      dob: '1966-06-15',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 90, source: 'manual' },
    }
    plan.assumptions.inflationPct = 0
    plan.assumptions.defaultReturnPct = 0
    plan.expenses.baseAnnual = 0
    plan.expenses.oneTimeGoals = [{
      id: 'force-full-sale',
      label: 'Force full taxable sale',
      year: 2026,
      amount: WASH_SALE_WAGES + WASH_SALE_BALANCE,
    }]
    plan.incomes = [{
      type: 'wages',
      id: 'wash-sale-wages',
      personId: 'p1',
      annualGross: WASH_SALE_WAGES,
      endAge: null,
      realGrowthPct: 0,
    }]
    plan.accounts = [{
      type: 'taxable',
      id: 'brokerage',
      name: 'Brokerage',
      ownerPersonId: null,
      annualReturnPct: null,
      balance: WASH_SALE_BALANCE,
      costBasis: WASH_SALE_BASIS,
      interestYieldPct: 0,
      dividendYieldPct: 0,
      qualifiedRatio: 0,
      reinvestDividends: true,
      annualContribution: 0,
    }]
    return plan
  }

  describeRule('irc-1091-a-wash-sale-thirty-day-window', {
    readings: {
      washSaleDeductionDependsOnReplacement: {
        replacementInsideSixtyOneDayWindow: 0,
        noReplacementPurchase: 3_000,
      },
      engineDeductsWithoutReplacementFact: {
        replacementInsideSixtyOneDayWindow: 3_000,
        noReplacementPurchase: 3_000,
      },
    },
    accepted: 'washSaleDeductionDependsOnReplacement',
    produced: 'engineDeductsWithoutReplacementFact',
  }, ({ accepted, produced }) => {
    it('deducts a realized taxable-sale loss without a replacement-purchase fact', () => {
      const plan = validatePlan(washSaleSimulatePlan())
      const result = simulatePlan(plan, {
        startYear: 2026,
        horizonEndYear: 2026,
        taxCalculator: createFederalTaxCalculator(),
      })
      const year = result.years.find((y) => y.year === 2026)!
      expect(year.realizedGains).toBe(WASH_SALE_LOSS)

      const observed = year.capitalLossUsedAgainstOrdinary
      const engineProjection = {
        replacementInsideSixtyOneDayWindow: observed,
        noReplacementPurchase: observed,
      }

      expect(engineProjection).toEqual(produced)
      expect(engineProjection).not.toEqual(accepted)
    })
  })
})

describe('basis at death approximation', () => {
  // Couple (both 60 in 2026, pre-Medicare so no premium drain): p2 dies in 2026.
  // Taxable $100,000 / basis $40,000 (embedded $60,000).
  // Statute steps basis to FMV, so a post-death sale realizes $0 embedded-gain tax.
  // simulate.ts never writes FMV onto costBasis, so the surviving path realizes
  // the original $60,000 embedded gain. compare.ts's estate metric separately
  // charges heirs $0 on that taxable balance (implicit step-up) — asserted here
  // as the other half of bothDirections, not as the produced pin.
  const EMBEDDED_GAIN = 60_000
  const TAXABLE_BALANCE = 100_000
  const TAXABLE_BASIS = 40_000

  function basisAtDeathPlan(): Plan {
    const plan = createEmptyPlan({
      newId: () => 'basis-at-death-fixture',
      now: () => new Date('2026-01-01T00:00:00.000Z'),
    })
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      {
        id: 'p1',
        name: 'Pat',
        dob: '1966-06-15',
        sex: 'average',
        retirementAge: null,
        longevity: { planningAge: 90, source: 'manual' },
      },
      {
        id: 'p2',
        name: 'Sam',
        dob: '1966-06-15',
        sex: 'average',
        retirementAge: null,
        longevity: { planningAge: 60, source: 'manual' },
      },
    ]
    plan.assumptions.inflationPct = 0
    plan.assumptions.defaultReturnPct = 0
    plan.assumptions.heirTaxRatePct = 25
    // No recurring spend in the death year (taxable stays whole for the estate
    // metric). A 2027 one-time goal forces a full post-death taxable sale.
    plan.expenses.baseAnnual = 0
    plan.expenses.oneTimeGoals = [{
      id: 'post-death-draw',
      label: 'Post-death draw',
      year: 2027,
      amount: TAXABLE_BALANCE,
    }]
    plan.incomes = []
    plan.accounts = [
      {
        type: 'taxable',
        id: 'brokerage',
        name: 'Brokerage',
        ownerPersonId: null,
        annualReturnPct: null,
        balance: TAXABLE_BALANCE,
        costBasis: TAXABLE_BASIS,
        interestYieldPct: 0,
        dividendYieldPct: 0,
        qualifiedRatio: 0,
        reinvestDividends: true,
        annualContribution: 0,
        estateBeneficiary: { destination: 'nonSpouse', charityPct: 0 },
      },
    ]
    return plan
  }

  describeRule('irc-1014-a-1-basis-at-death-fair-market-value', {
    readings: {
      steppedUpZeroPostDeathSaleGain: 0,
      // Observed: the 2027 sale realizes the full original embedded gain.
      originalBasisPostDeathSaleGain: EMBEDDED_GAIN,
    },
    accepted: 'steppedUpZeroPostDeathSaleGain',
    produced: 'originalBasisPostDeathSaleGain',
  }, ({ accepted, produced }) => {
    it('keeps original basis on a post-death taxable sale while the estate metric assumes step-up', () => {
      const plan = validatePlan(basisAtDeathPlan())
      const opts = {
        startYear: 2026,
        taxCalculator: createFederalTaxCalculator(),
        deathAgeByPersonId: { p2: 60 },
      }

      // Death-year ending balances still hold the taxable account — compare.ts
      // charges heirs nothing on its embedded gain (implicit full step-up).
      const throughDeath = simulatePlan(plan, { ...opts, horizonEndYear: 2026 })
      const deathSummary = summarizeProjection(plan, throughDeath, { conversionFreeRun: null })
      const taxableRow = deathSummary.estateBreakdown.find((row) => row.accountId === 'brokerage')
      expect(taxableRow!.grossBalance).toBe(TAXABLE_BALANCE)
      expect(taxableRow!.heirTax).toBe(0)
      expect(taxableRow!.heirTax).not.toBe(EMBEDDED_GAIN * 0.25)

      // Survivor year must sell the taxable account; basis was never stepped up.
      const throughSurvivor = simulatePlan(plan, { ...opts, horizonEndYear: 2027 })
      const postDeath = throughSurvivor.years.find((y) => y.year === 2027)!
      expect(postDeath.realizedGains).toBe(produced)
      expect(postDeath.realizedGains).not.toBe(accepted)
    })
  })
})

describe('standard deduction structure', () => {
  // IRC 63(c)(2)(A) defines the joint amount AS 200 percent of the unmarried
  // one, so the two are not independently indexed figures that happen to sit
  // near a 2:1 ratio -- the ratio is the rule. Carrying them as unrelated pack
  // constants invites them drifting apart at a future re-index, and nothing
  // downstream would notice.
  describeRule('irc-63-c-2-joint-standard-deduction-doubles', {
    readings: { exactlyTwiceTheUnmarriedAmount: 2, anyOtherRatio: 1.95 },
    accepted: 'exactlyTwiceTheUnmarriedAmount',
  }, ({ accepted, readings }) => {
    it('keeps the joint amount at exactly twice the unmarried one', () => {
      // Every published pack, not the helper's default year alone. The drift
      // this rule guards against arrives *with* a pack refresh, so a fixture
      // pinned to one year would go on passing through the very refresh that
      // broke the ratio -- green, and blind to the only event that matters.
      const publishedYears = Array.from(
        { length: LATEST_PACK_YEAR - EARLIEST_PACK_YEAR + 1 },
        (_, offset) => EARLIEST_PACK_YEAR + offset,
      ).filter((year) => !packForYear(year).isStandIn)

      // An empty sweep would pass vacuously, which is the failure this file
      // exists to refuse.
      expect(publishedYears).toContain(LATEST_PACK_YEAR)

      for (const year of publishedYears) {
        // peopleAged65Plus is pinned rather than left to the helper's
        // default: the senior deduction rides on top of whichever base is
        // larger, so a nonzero value would land in BOTH figures and pull the
        // ratio off two while the pack relationship was still intact. The
        // assertion still goes through computeFederalTax on purpose -- see
        // the note below.
        const single = computeFederalTax(input({
          year, ordinaryIncome: 100_000, peopleAged65Plus: 0,
        }))
        const joint = computeFederalTax(input({
          year, filingStatus: 'marriedFilingJointly', ordinaryIncome: 100_000,
          peopleAged65Plus: 0,
        }))

        // Read off the computed deduction, not pack.federalTax.standardDeduction.
        // Asserting on the pack constants would prove only that two numbers in
        // a data file sit at 2:1, and would stay green if federalTax.ts stopped
        // sourcing the joint amount from the pack at all -- a silent pass for
        // the failure that would actually reach a user. Going through the
        // engine costs a loud, labelled red if an unrelated deduction ever
        // contaminates the ratio, which is the cheaper of the two mistakes.
        const ratio = joint.deduction / single.deduction
        expect(ratio, `pack ${year}`).toBeCloseTo(accepted, 10)
        expect(ratio, `pack ${year}`).not.toBeCloseTo(readings.anyOtherRatio, 3)
      }
    })
  })
})

describe('SALT cap schedule', () => {
  // IRC 164(b)(7) is a written schedule, not an indexed figure, and 2030 is a
  // REVERSION: 40,400 in 2026, stepping 101 percent a year, then 10,000 flat.
  // Holding the 2026 cap -- or projecting it at general inflation like an
  // indexed limit -- overstates the deduction roughly fourfold for every year
  // from 2030 on, which for a retiree in a high-tax state is most of a horizon.
  //
  // 2030, single, 50,000 of state tax and 30,000 of mortgage interest:
  //   cap reverts to 10,000:  10,000 + 30,000 = 40,000 itemized
  //   2026 cap held:          40,400 + 30,000 = 70,400 itemized
  describeRule('irc-164-b-7-salt-cap-schedule', {
    readings: { revertsToTenThousand: 40_000, holdsTheTwentyTwentySixCap: 70_400 },
    accepted: 'revertsToTenThousand',
  }, ({ accepted, readings }) => {
    it('drops the cap to ten thousand for years after 2029', () => {
      const d = computeFederalTax(input({
        year: 2030,
        ordinaryIncome: 300_000,
        itemizedDeductions: { stateAndLocalTaxes: 50_000, mortgageInterest: 30_000, charitable: 0 },
      }))

      expect(d.deduction).toBeCloseTo(accepted, 6)
      expect(d.deduction).not.toBeCloseTo(readings.holdsTheTwentyTwentySixCap, 6)
    })

    // 164(b)(7)(A)(iii) compounds on "the dollar amount in effect ... for the
    // preceding calendar year", so each step multiplies the year before it and
    // the run compounds off the 2026 base: 40,400 -> 40,804 -> 41,212.04 ->
    // 41,624.1604. Stepping off the 2025 figure instead, or applying a single
    // one percent to the whole run, both land low.
    it('compounds the one percent steps on the preceding year through 2029', () => {
      const pack = packForYear(2026).pack

      expect(saltCapForYear(pack, 2026)).toBeCloseTo(40_400, 6)
      expect(saltCapForYear(pack, 2027)).toBeCloseTo(40_804, 6)
      expect(saltCapForYear(pack, 2028)).toBeCloseTo(41_212.04, 6)
      expect(saltCapForYear(pack, 2029)).toBeCloseTo(41_624.1604, 6)
      expect(saltCapForYear(pack, 2030)).toBe(10_000)
    })

    // (A)(i) names calendar year 2025 exactly, not "2025 and earlier". The
    // pre-OBBBA applicable limitation was 10,000, and 164(b)(6) itself reaches
    // only taxable years beginning after 2017 -- earlier ones were uncapped.
    // Carrying 40,000 backwards overstates the cap fourfold, the same error in
    // the same direction as holding 40,400 past 2029.
    it('does not carry the 2025 figure back before the schedule begins', () => {
      const pack = packForYear(2026).pack

      expect(saltCapForYear(pack, 2025)).toBe(40_000)
      expect(saltCapForYear(pack, 2024)).toBe(10_000)
      expect(saltCapForYear(pack, 2018)).toBe(10_000)
      expect(saltCapForYear(pack, 2017)).toBe(Number.POSITIVE_INFINITY)
    })
  })
})

describe('SALT high-MAGI phasedown (2026-2029)', () => {
  // Hand worksheet, IRC 164(b)(7)(A)(ii) and (B)(i)-(iv). Single filer, 2026:
  // the scheduled limitation is $40,400 and the threshold amount $505,000.
  // AGI $605,000 + $100,000 of section 911/931/933 excluded income = $705,000
  // MAGI ((B)(iv)). MAGI excess $200,000 x 30% = $60,000 reduction ((B)(i)),
  // $40,400 - $60,000 is below the floor, so the limitation is $10,000
  // ((B)(iii)). With $100,000 of SALT paid and $30,000 of mortgage interest:
  //   statute (MAGI, floor):       $10,000 SALT + $30,000 interest = $40,000
  //   rejected AGI-based phasedown: AGI excess $100,000 -> $30,000 reduction
  //                                -> $10,400 SALT + $30,000       = $40,400
  //   rejected no phasedown:        $40,400 SALT + $30,000         = $70,400
  // AGI is below the $640,600 section 68 threshold, so no other itemized
  // limitation obscures the figure; every reading itemizes.
  describeRule('irc-164-b-7-B-magi-phasedown', {
    readings: {
      statuteAppliesTheTenThousandDollarFloor: 40_000,
      agiBasedPhasedownInsteadOfMagi: 40_400,
      scheduledCapWithoutPhasedown: 70_400,
    },
    accepted: 'statuteAppliesTheTenThousandDollarFloor',
    note: '2026 MAGI $705,000 reaches the $10,000 SALT floor',
  }, ({ accepted, readings }) => {
    const mortgageInterest = 30_000

    it('measures the phasedown on MAGI and stops it at $10,000', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 605_000,
        foreignExclusionAddback: 100_000,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest, charitable: 0 },
      }))
      const pack = packForYear(2026).pack

      expect(result.agi).toBe(605_000)
      expect(result.magi).toBe(705_000)
      expect(result.section68Limitation).toBe(0)
      expect(result.itemized).toBe(true)
      expect(saltCapForYear(pack, 2026)).toBe(40_400)
      expect(saltLimitationAfterMagiPhasedown(pack, 2026, result.magi)).toBe(10_000)
      expect(result.deduction).toBe(accepted)
      expect(result.deduction).not.toBe(readings.agiBasedPhasedownInsteadOfMagi)
      expect(result.deduction).not.toBe(readings.scheduledCapWithoutPhasedown)
    })

    it('adds back the phased-down SALT, not the scheduled cap, for AMT', () => {
      // 56(b)(1)(A)(ii) disallows the taxes deducted; Form 6251 line 2a takes
      // Schedule A line 7, which is the limited amount: $10,000.
      const result = computeFederalTax(input({
        ordinaryIncome: 605_000,
        foreignExclusionAddback: 100_000,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest, charitable: 0 },
      }))
      expect(result.amtPreferenceItems).toBe(10_000)
    })
  })

  // Mid-phase, joint return. Hand worksheet: MFJ, 2026, AGI $555,000, no
  // excluded income. (B)(ii)(II) gives one $505,000 threshold with no joint
  // doubling, so the excess is $50,000 and the reduction 30% x $50,000 =
  // $15,000: limitation $25,400, itemized $25,400 + $30,000 = $55,400.
  // A reading that doubled the threshold for a joint return ($1,010,000)
  // would leave the full $40,400 and an itemized total of $70,400.
  describeRule('irc-164-b-7-B-magi-phasedown', {
    readings: {
      oneThresholdForJointAndSingle: 55_400,
      rejectedJointThresholdDoubled: 70_400,
    },
    accepted: 'oneThresholdForJointAndSingle',
    note: 'mid-phase joint return: 30 percent of the excess over $505,000',
  }, ({ accepted, readings }) => {
    it('reduces the limitation by 30 percent of the excess on a joint return', () => {
      const result = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 555_000,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest: 30_000, charitable: 0 },
      }))

      expect(result.magi).toBe(555_000)
      expect(result.section68Limitation).toBe(0)
      expect(result.itemized).toBe(true)
      expect(result.deduction).toBe(accepted)
      expect(result.deduction).not.toBe(readings.rejectedJointThresholdDoubled)
    })

    it('leaves a household at or below the threshold with the scheduled cap', () => {
      const result = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 505_000,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest: 30_000, charitable: 0 },
      }))
      expect(result.deduction).toBe(70_400)
    })
  })

  // 2025. (B)(ii)(I) sets the threshold at $500,000 and (A)(i) the
  // limitation at $40,000. Hand worksheet (single, 2025, AGI $600,000, SALT
  // $100,000, mortgage interest $30,000): excess $100,000, reduction $30,000,
  // limitation $10,000, itemized $40,000. Rejected (2026's $505,000 used for
  // 2025): excess $95,000, reduction $28,500, $11,500, itemized $41,500.
  // Rejected (no phasedown before 2026): $40,000 + $30,000 = $70,000. Section
  // 68 has no effect before 2026.
  describeRule('irc-164-b-7-B-magi-phasedown', {
    readings: {
      statute2025Threshold: 40_000,
      rejected2026ThresholdIn2025: 41_500,
      rejectedNoPhasedownIn2025: 70_000,
    },
    accepted: 'statute2025Threshold',
    note: '2025 threshold is $500,000',
  }, ({ accepted, readings }) => {
    it('applies the phasedown in 2025 against $500,000', () => {
      const pack = packForYear(2025).pack
      expect(saltLimitationAfterMagiPhasedown(pack, 2025, 600_000)).toBe(10_000)
      const result = computeFederalTax(input({
        year: 2025,
        ordinaryIncome: 600_000,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest: 30_000, charitable: 0 },
      }))
      expect(result.itemized).toBe(true)
      expect(result.deduction).toBe(accepted)
      expect(result.deduction).not.toBe(readings.rejected2026ThresholdIn2025)
      expect(result.deduction).not.toBe(readings.rejectedNoPhasedownIn2025)
    })

    it('leaves 2024 at the $10,000 cap, before the phasedown existed', () => {
      const pack = packForYear(2024).pack
      expect(saltLimitationAfterMagiPhasedown(pack, 2024, 2_000_000)).toBe(10_000)
    })
  })

  // Later years. (B)(ii)(III) steps the threshold to 101 percent of the
  // preceding year's: 2027 = $505,000 x 1.01 = $510,050, and (A)(iii) steps
  // the limitation to $40,400 x 1.01 = $40,804. Single, 2027,
  // AGI $610,050: excess $100,000, reduction $30,000, limitation $10,804.
  // A reading that held the threshold at $505,000 would find an excess of
  // $105,050, a reduction of $31,515 and $9,289, floored to $10,000.
  // From 2030 the scheduled limitation is $10,000 and (B)(i) has lapsed.
  describeRule('irc-164-b-7-B-magi-phasedown', {
    readings: {
      thresholdStepsWithTheSchedule: 10_804,
      rejectedThresholdHeldAt2026Figure: 10_000,
    },
    accepted: 'thresholdStepsWithTheSchedule',
    note: '2027 threshold is 101 percent of 2026',
  }, ({ accepted, readings }) => {
    it('steps the threshold to $510,050 for 2027', () => {
      const pack = packForYear(2027).pack
      const limitation = saltLimitationAfterMagiPhasedown(pack, 2027, 610_050)
      expect(limitation).toBeCloseTo(accepted, 6)
      expect(Math.abs(limitation - readings.rejectedThresholdHeldAt2026Figure)).toBeGreaterThan(1)

      const result = computeFederalTax(input({
        year: 2027,
        ordinaryIncome: 610_050,
        itemizedDeductions: { stateAndLocalTaxes: 100_000, mortgageInterest: 30_000, charitable: 0 },
      }))
      expect(result.deduction).toBeCloseTo(accepted + 30_000, 6)
    })

    it('applies no phasedown from 2030, when the schedule is already $10,000', () => {
      const pack = packForYear(2026).pack
      expect(saltLimitationAfterMagiPhasedown(pack, 2030, 2_000_000)).toBe(10_000)
      expect(saltLimitationAfterMagiPhasedown(pack, 2030, 0)).toBe(10_000)
    })
  })
})

describe('qualified mortgage-insurance premium approximation (2026)', () => {
  // Mirrors irc-213-a-medical-expense-deduction: statute treats a hypothesized
  // premium as qualified residence interest → higher itemized total; the engine
  // has no PMI input → produced total without it.
  //
  // Single filer, AGI $80,000 (below the $100,000 phaseout), $30,000 SALT (under
  // the $40,400 2026 cap), $20,000 mortgage interest, $5,000 qualifying PMI:
  //   statute: $30,000 + $20,000 + $5,000 = $55,000
  //   engine:  $30,000 + $20,000           = $50,000
  // Observed produced pin: $50,000.
  const producedEngineItemizedTotal = 50_000

  describeRule('irc-163-h-3-E-i-pmi-qualified-residence-interest-restart', {
    readings: { statuteTreatsPremiumAsInterest: 55_000, engineOmitsPmiEntirely: producedEngineItemizedTotal },
    accepted: 'statuteTreatsPremiumAsInterest',
    produced: 'engineOmitsPmiEntirely',
    note: 'qualifying PMI omitted from itemized total for a household already itemizing',
  }, ({ accepted, produced }) => {
    const pmiPremiums = 5_000
    const grossIncome = 80_000
    const otherItemized = { stateAndLocalTaxes: 30_000, mortgageInterest: 20_000, charitable: 0 }
    const asMortgageInterest = (
      items: { stateAndLocalTaxes: number, mortgageInterest: number, charitable: number },
      premium: number,
    ) => ({ ...items, mortgageInterest: items.mortgageInterest + premium })
    const withExtraFacts = (
      items: typeof otherItemized,
      facts: Readonly<Record<string, number>>,
    ) => ({ ...items, ...facts }) as typeof otherItemized

    it('omits qualifying PMI from the itemized total', () => {
      const detail = computeFederalTax(input({
        ordinaryIncome: grossIncome,
        itemizedDeductions: otherItemized,
      }))

      expect(detail.agi).toBe(grossIncome)
      expect(detail.itemized).toBe(true)
      expect(detail.section68Limitation).toBe(0)
      expect(detail.deduction).toBe(produced)
      expect(detail.deduction).not.toBe(accepted)
    })

    it('ignores PMI however it is supplied under plausible field names', () => {
      const supplied = computeFederalTax(input({
        ordinaryIncome: grossIncome,
        itemizedDeductions: withExtraFacts(otherItemized, {
          mortgageInsurancePremiums: pmiPremiums,
          qualifiedMortgageInsurancePremiums: pmiPremiums,
          pmi: pmiPremiums,
          privateMortgageInsurance: pmiPremiums,
        }),
      }))

      expect(supplied.deduction).toBe(produced)
    })

    it('reaches the statutory deduction only when the premium is smuggled in as mortgage interest', () => {
      const statutory = computeFederalTax(input({
        ordinaryIncome: grossIncome,
        itemizedDeductions: asMortgageInterest(otherItemized, pmiPremiums),
      }))

      expect(statutory.deduction).toBe(accepted)
      expect(accepted - produced).toBe(pmiPremiums)
    })

    it('overstates tax, by the deduction it cannot see at the marginal rate', () => {
      const engine = computeFederalTax(input({
        ordinaryIncome: grossIncome,
        itemizedDeductions: otherItemized,
      }))
      const statutory = computeFederalTax(input({
        ordinaryIncome: grossIncome,
        itemizedDeductions: asMortgageInterest(otherItemized, pmiPremiums),
      }))

      expect(engine.alternativeMinimumTax).toBe(0)
      expect(statutory.alternativeMinimumTax).toBe(0)
      // errorDirection: 'overstatesTax'.
      expect(engine.totalTax).toBeGreaterThan(statutory.totalTax)
    })
  })
})

describe('age-based deductions', () => {
  // IRC 63(f)(1) grants the additional amount separately for the taxpayer under
  // (A) and for a qualifying spouse under (B). On a joint return with two
  // qualifying people it is taken twice. Treating it as one household amount
  // is the natural misreading and understates the deduction by a full share.
  //
  // MFJ, both 65+: 32,200 base + 2 x 1,650 + 12,000 senior = 47,500.
  // One household share instead: 32,200 + 1,650 + 12,000 = 45,850.
  describeRule('irc-63-f-additional-standard-deduction-aged', {
    readings: { perQualifyingPerson: 47_500, oneAmountPerHousehold: 45_850 },
    accepted: 'perQualifyingPerson',
  }, ({ accepted, readings }) => {
    it('takes the addition once for each person who has attained 65', () => {
      const result = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 100_000,
        peopleAged65Plus: 2,
      }))

      expect(result.deduction).toBe(accepted)
      expect(result.deduction).not.toBe(readings.oneAmountPerHousehold)
    })
  })

  it('adds 65+ amounts and the OBBBA senior deduction (MFJ, both 65+)', () => {
    const d = computeFederalTax(
      input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 100_000, peopleAged65Plus: 2 }),
    )
    expect(d.seniorDeduction).toBe(12_000)
    expect(d.deduction).toBe(32_200 + 2 * 1_650 + 12_000)
    expect(d.ordinaryTax).toBeCloseTo(5_804, 6)
  })

  // IRC 151(d)(5)(C)(iii)(I) reduces "the $6,000 amount in clause (i)", and
  // clause (i) allows that amount "for each qualified individual". The
  // reduction therefore runs on the per-individual amount and is taken once per
  // qualified individual. Applying it to the return's combined base instead is
  // the natural misreading, and it leaves a joint return with two spouses 65+
  // still carrying a deduction all the way to 350,000 of modified AGI.
  //
  // MFJ, both 65+, 200,000 of modified AGI:
  //   per qualified individual: (6,000 - 6% x 50,000) x 2 = 3,000 x 2 = 6,000
  //   combined base:            2 x 6,000 - 6% x 50,000   = 12,000 - 3,000 = 9,000
  describeRule('irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out', {
    readings: { reducedPerQualifiedIndividual: 6_000, reducedOnTheCombinedBase: 9_000 },
    accepted: 'reducedPerQualifiedIndividual',
    note: 'the exact ledger amount',
  }, ({ accepted, readings }) => {
    it('reduces each qualified individual amount, not the combined total', () => {
      const d = computeFederalTax(
        input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 200_000, peopleAged65Plus: 2 }),
      )

      expect(d.magi).toBe(200_000)
      expect(d.seniorDeduction).toBeCloseTo(accepted, 6)
      expect(d.seniorDeduction).not.toBeCloseTo(readings.reducedOnTheCombinedBase, 6)
    })

    it('exhausts two shares at the same modified AGI as one share', () => {
      // 6% x (250,000 - 150,000) = 6,000 zeroes the clause (i) amount itself,
      // so neither spouse has anything left to claim. The combined-base reading
      // would still allow 12,000 - 6,000 = 6,000 to the couple here, and would
      // not run out until 350,000.
      const couple = computeFederalTax(
        input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 250_000, peopleAged65Plus: 2 }),
      )
      const single = computeFederalTax(
        input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 250_000, peopleAged65Plus: 1 }),
      )

      expect(couple.seniorDeduction).toBe(0)
      expect(single.seniorDeduction).toBe(0)
      expect(couple.seniorDeduction).not.toBeCloseTo(readings.reducedPerQualifiedIndividual, 6)
    })
  })

  it('drops the senior deduction after its statutory last year', () => {
    const d = computeFederalTax(input({ year: 2030, ordinaryIncome: 100_000, peopleAged65Plus: 1 }))
    expect(d.seniorDeduction).toBe(0)
    expect(d.usesStandInPack).toBe(true) // 2030 rides the 2026 pack
  })
})

describe('calculators', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('federal calculator matches the detailed computation', () => {
    const calc = createFederalTaxCalculator()
    const i = input({ ordinaryIncome: 80_000, capitalGains: 10_000, ssBenefits: 20_000 })
    expect(calc.compute(i)).toBe(computeFederalTax(i).totalTax)
  })

  it('combined calculator sums its parts', () => {
    const flat: TaxCalculator = { compute: (i) => Math.max(0, i.ordinaryIncome) * 0.05 }
    const combined = combineTaxCalculators(createFederalTaxCalculator(), flat)
    const i = input({ ordinaryIncome: 100_000 })
    expect(combined.compute(i)).toBeCloseTo(computeFederalTax(i).totalTax + 5_000, 6)
  })

  it('runs one federal walk per combined compute when factory builtins are present', () => {
    const i = input({ ordinaryIncome: 100_000 })
    const combined = combineTaxCalculators(createFederalTaxCalculator(), {
      compute: (enriched) => Math.max(0, enriched.ordinaryIncome) * 0.05,
    })
    const expected = computeFederalTax(i).totalTax + 5_000
    const spy = vi.spyOn(paramsModule, 'packForYear')

    combined.compute(i)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(combined.compute(i)).toBeCloseTo(expected, 6)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('runs one federal walk per combined computeResult when factory builtins are present', () => {
    const i = input({ ordinaryIncome: 100_000 })
    const combined = combineTaxCalculators(createFederalTaxCalculator(), {
      compute: () => 40,
      computeResult: () => ({ amount: 40, status: 'complete', issues: [] }),
    })
    const expected = computeFederalTax(i).totalTax + 40
    const spy = vi.spyOn(paramsModule, 'packForYear')

    combined.computeResult!(i)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(combined.computeResult!(i).amount).toBeCloseTo(expected, 6)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('still invokes overridden factory compute and computeResult callbacks', () => {
    const federal = createFederalTaxCalculator()
    const originalCompute = federal.compute
    let computeCalls = 0
    let computeResultCalls = 0
    federal.compute = (enriched) => {
      computeCalls += 1
      return originalCompute(enriched) + 7
    }
    federal.computeResult = () => {
      computeResultCalls += 1
      return { amount: 99, status: 'complete', issues: [] }
    }

    const i = input({ ordinaryIncome: 50_000 })
    const federalTax = computeFederalTax(i)
    const combined = combineTaxCalculators(federal, { compute: () => 3 })
    const spy = vi.spyOn(paramsModule, 'packForYear')

    expect(combined.compute(i)).toBe(federalTax.totalTax + 7 + 3)
    expect(combined.computeResult!(i)).toEqual({
      amount: 99 + 3,
      status: 'complete',
      issues: [],
    })
    expect(computeCalls).toBe(1)
    expect(computeResultCalls).toBe(1)
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('enriches arbitrary custom calculators without reusing the builtin shortcut', () => {
    let seen: TaxYearInput | undefined
    const custom: TaxCalculator = {
      compute: (enriched) => {
        seen = enriched
        return 12
      },
    }
    const i = input({ ordinaryIncome: 80_000, ssBenefits: 10_000 })
    const combined = combineTaxCalculators(custom)
    const federal = computeFederalTax(i)
    const spy = vi.spyOn(paramsModule, 'packForYear')

    expect(combined.compute(i)).toBe(12)
    expect(seen?.stateHouseholdFacts).toEqual({
      federalAgi: federal.agi,
      federalDeductionUsed: federal.deduction,
      federalTaxableIncome: federal.taxableIncome,
      federalSeniorDeduction: federal.seniorDeduction,
      federallyIncludedSocialSecurity: federal.taxableSocialSecurity,
    })
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('preserves duplicate factory builtins while still running one federal walk', () => {
    const i = input({ ordinaryIncome: 75_000 })
    const expected = computeFederalTax(i).totalTax * 2
    const combined = combineTaxCalculators(
      createFederalTaxCalculator(),
      createFederalTaxCalculator(),
    )
    const spy = vi.spyOn(paramsModule, 'packForYear')

    expect(combined.compute(i)).toBeCloseTo(expected, 6)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('combined computeResult unions incomplete child issues without changing numeric sum', () => {
    // Authority-independent composition contract: amount is the sum of child
    // amounts; incomplete status propagates when any child is incomplete.
    const exact: TaxCalculator = {
      compute: () => 100,
      computeResult: () => ({ amount: 100, status: 'complete', issues: [] }),
    }
    const incomplete: TaxCalculator = {
      compute: () => 40,
      computeResult: () => ({
        amount: 40,
        status: 'incomplete',
        issues: [
          {
            code: 'unknown-state-qcd-policy',
            message: 'QCD policy unknown for NJ',
            missingFacts: ['stateQcdPolicy'],
          },
        ],
      }),
    }
    const combined = combineTaxCalculators(exact, incomplete)
    const result = combined.computeResult!(input({ ordinaryIncome: 1 }))
    expect(result.amount).toBe(140)
    expect(result.status).toBe('incomplete')
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'unknown-state-qcd-policy' }),
    ])
    expect(combined.compute(input({ ordinaryIncome: 1 }))).toBe(140)
  })

  it('preserves incomplete status and basis pools when a factory builtin is composed', () => {
    const hsaPools = [{
      state: 'CA' as const,
      accountId: 'hsa',
      ownerPersonId: 'p',
      status: 'complete' as const,
      openingBasis: 100,
      basisAdded: 0,
      basisConsumed: 10,
      closingBasis: 90,
    }]
    const njPools = [{
      state: 'NJ' as const,
      ownerPersonId: 'p',
      status: 'complete' as const,
      openingBasis: 200,
      basisConsumed: 20,
      closingBasis: 180,
    }]
    const pensionPools: StatePensionBasisPoolComputationResult[] = [{
      state: 'PA',
      accountId: 'pension',
      ownerPersonId: 'p',
      kind: 'pension',
      status: 'complete',
      openingBasis: 300,
      basisConsumed: 30,
      closingBasis: 270,
    }]
    const stateLike: TaxCalculator = {
      compute: () => 25,
      computeResult: () => ({
        amount: 25,
        status: 'incomplete',
        issues: [{ code: 'state-pack-missing', message: 'pack missing', missingFacts: ['pack'] }],
        hsaBasisPools: hsaPools,
        njIraBasisPools: njPools,
        pensionBasisPools: pensionPools,
      }),
    }
    const i = input({ ordinaryIncome: 60_000 })
    const expected = computeFederalTax(i).totalTax + 25
    const combined = combineTaxCalculators(createFederalTaxCalculator(), stateLike)
    const spy = vi.spyOn(paramsModule, 'packForYear')
    const result = combined.computeResult!(i)

    expect(result.amount).toBeCloseTo(expected, 6)
    expect(result.status).toBe('incomplete')
    expect(result.issues).toEqual([expect.objectContaining({ code: 'state-pack-missing' })])
    expect(result.hsaBasisPools).toEqual(hsaPools)
    expect(result.njIraBasisPools).toEqual(njPools)
    expect(result.pensionBasisPools).toEqual(pensionPools)
    expect(spy).toHaveBeenCalledTimes(1)
  })
})

describe('itemized deductions (2026)', () => {
  it('uses the standard deduction when itemized is smaller', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 100_000, itemizedDeductions: { stateAndLocalTaxes: 3_000, mortgageInterest: 2_000, charitable: 1_000 } }))
    expect(d.itemized).toBe(false)
    expect(d.deduction).toBe(16_100) // standard, single
  })

  it('uses itemized when it beats the standard deduction', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 100_000, itemizedDeductions: { stateAndLocalTaxes: 8_000, mortgageInterest: 12_000, charitable: 5_000 } }))
    // AGI 100,000, so 170(b)(1)(I) disallows the first 0.5% = 500 of the gift:
    // 5,000 - 500 = 4,500 allowed. SALT 8,000 is under the 40,400 cap.
    //   itemized before 68:  8,000 + 12,000 + 4,500 = 24,500
    //   68(a)(2) base:       100,000 - 0 senior - 640,600 (37% start) < 0 -> 0
    //   68 reduction:        2/37 x min(24,500, 0) = 0
    // 24,500 > 16,100 standard, so the election goes to itemizing.
    expect(d.itemized).toBe(true)
    expect(d.section68Limitation).toBe(0)
    expect(d.deduction).toBe(24_500)
    expect(d.taxableIncome).toBe(75_500)
  })

  it('caps the SALT component at the pack saltCap', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 200_000, itemizedDeductions: { stateAndLocalTaxes: 60_000, mortgageInterest: 0, charitable: 0 } }))
    expect(d.deduction).toBe(40_400) // SALT capped, beats standard
    expect(d.itemized).toBe(true)
  })

  it('adds the OBBBA senior deduction on top of itemized', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 60_000, peopleAged65Plus: 1, itemizedDeductions: { stateAndLocalTaxes: 20_000, mortgageInterest: 5_000, charitable: 0 } }))
    // itemized 25,000 > standard(16,100+2,050); senior 6,000 (MAGI 60k < 75k phase-out) on top.
    expect(d.itemized).toBe(true)
    expect(d.deduction).toBe(31_000)
  })
})

describe('AMT screen (2026)', () => {
  // IRC 56(b)(1)(D) disallows the section 63(c) standard deduction, the
  // deduction for personal exemptions under section 151, and the section 642(b)
  // deduction. The senior deduction is allowed by section 151(d)(5)(C), so the
  // election to itemize -- which governs only the section 63(c) amount -- does
  // not carry it into AMTI. Adding it back only on the standard-deduction
  // branch is the natural misreading: that branch is accidentally right because
  // the total deduction already contains the senior amount.
  //
  // MFJ, both 65+, 140,000 ordinary, itemizing 30,000 SALT + 20,000 mortgage.
  // Modified AGI is under the 150,000 phase-out start, so the senior deduction
  // is the full 12,000 and this fixture does not also turn on the phase-out.
  //   taxable income:        140,000 - (50,000 + 12,000) = 78,000
  //   senior disallowed:     78,000 + 30,000 SALT + 12,000 = 120,000
  //   senior left in AMTI:   78,000 + 30,000 SALT          = 108,000
  describeRule('irc-56-b-1-D-section-151-deduction-disallowed-for-amt', {
    readings: { addedBackOnBothBranches: 120_000, survivesTheItemizedBranch: 108_000 },
    accepted: 'addedBackOnBothBranches',
  }, ({ accepted, readings }) => {
    it('adds the senior deduction back on a return that itemizes', () => {
      const d = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 140_000,
        peopleAged65Plus: 2,
        itemizedDeductions: { stateAndLocalTaxes: 30_000, mortgageInterest: 20_000, charitable: 0 },
      }))

      expect(d.itemized).toBe(true)
      expect(d.seniorDeduction).toBe(12_000)
      expect(d.taxableIncome).toBe(78_000)
      expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(accepted, 6)
      expect(d.alternativeMinimumTaxableIncome)
        .not.toBeCloseTo(readings.survivesTheItemizedBranch, 6)
    })

    it('adds it back on a return that takes the standard deduction too', () => {
      // Both 63(c) and 151 are disallowed, so nothing on line 14 of the return
      // survives into AMTI and the result is AGI itself.
      const d = computeFederalTax(input({
        filingStatus: 'marriedFilingJointly',
        ordinaryIncome: 140_000,
        peopleAged65Plus: 2,
      }))

      expect(d.itemized).toBe(false)
      expect(d.deduction).toBe(35_500 + 12_000)
      expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(140_000, 6)
    })
  })

  it('is zero when tentative minimum tax does not exceed regular tax', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 100_000 }))
    expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(100_000, 6)
    expect(d.alternativeMinimumTax).toBe(0)
    expect(d.totalTax).toBeCloseTo(d.ordinaryTax + d.capitalGainsTax + d.niit, 6)
  })

  it('adds only the tentative-minimum-tax excess over regular income tax', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 100_000, amtPreferenceItems: 300_000 }))
    expect(d.amtPreferenceItems).toBeCloseTo(300_000 + d.deduction, 6)
    expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(400_000, 6)
    expect(d.tentativeMinimumTax).toBeGreaterThan(d.ordinaryTax + d.capitalGainsTax)
    expect(d.alternativeMinimumTax).toBeCloseTo(d.tentativeMinimumTax - d.ordinaryTax - d.capitalGainsTax, 6)
    expect(d.totalTax).toBeCloseTo(d.ordinaryTax + d.capitalGainsTax + d.alternativeMinimumTax + d.niit, 6)
  })

  it('preserves preferential rates for LTCG and qualified dividends in tentative minimum tax', () => {
    const d = computeFederalTax(input({ capitalGains: 800_000 }))
    const expectedPreferentialTmt = (545_500 - 49_450) * 0.15 + (800_000 - 545_500) * 0.2
    const naiveAmtRateTax = 244_500 * 0.26 + (800_000 - 244_500) * 0.28
    expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(800_000, 6)
    expect(d.tentativeMinimumTax).toBeCloseTo(expectedPreferentialTmt, 6)
    expect(d.tentativeMinimumTax).toBeLessThan(naiveAmtRateTax - 90_000)
  })

  it('treats qualifying surviving spouse as the joint AMT and regular-tax table', () => {
    const qss = computeFederalTax(input({ filingStatus: 'qualifyingSurvivingSpouse', ordinaryIncome: 120_000 }))
    const mfj = computeFederalTax(input({ filingStatus: 'marriedFilingJointly', ordinaryIncome: 120_000 }))
    expect(qss.deduction).toBe(mfj.deduction)
    expect(qss.ordinaryTax).toBe(mfj.ordinaryTax)
    expect(qss.amtExemption).toBe(mfj.amtExemption)
  })
})

describe('zeroRateLtcgHeadroom (gain-harvesting advisory)', () => {
  it('reports room up to the 15% threshold when taxable income is low (no SS)', () => {
    // Single, $30k ordinary − $16,100 standard = $13,900 taxable; 0% LTCG to $49,450.
    const d = computeFederalTax(input({ ordinaryIncome: 30_000 }))
    expect(d.zeroRateLtcgHeadroom).toBeCloseTo(49_450 - 13_900, 0)
  })

  it('is zero once taxable income is above the 15% threshold', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 120_000 }))
    expect(d.zeroRateLtcgHeadroom).toBe(0)
  })

  it('shrinks as realized gains fill the 0% bracket (no SS)', () => {
    const noGains = computeFederalTax(input({ ordinaryIncome: 30_000 })).zeroRateLtcgHeadroom
    const withGains = computeFederalTax(input({ ordinaryIncome: 30_000, capitalGains: 10_000 })).zeroRateLtcgHeadroom
    expect(withGains).toBeCloseTo(noGains - 10_000, 0)
  })

  it('accounts for Social Security phase-in (less than the naive estimate)', () => {
    // Single, $40k SS, no other income. Naively the whole $49,450 looks free, but
    // realizing gains makes more SS taxable, so the safe 0% harvest is smaller.
    const d = computeFederalTax(input({ ordinaryIncome: 0, ssBenefits: 40_000 }))
    expect(d.zeroRateLtcgHeadroom).toBeGreaterThan(0)
    expect(d.zeroRateLtcgHeadroom).toBeLessThan(45_000)
    // Realized gains stay below the threshold: confirm taxable income holds at it.
    const realized = computeFederalTax(input({ ordinaryIncome: 0, ssBenefits: 40_000, capitalGains: d.zeroRateLtcgHeadroom }))
    expect(realized.taxableIncome).toBeLessThanOrEqual(49_450 + 1)
  })

  /**
   * D-ZERO-RATE-HEADROOM. Single, 2026, under 65: threshold 49,450 and
   * standard deduction 16,100. With ordinary income O below the deduction,
   * taxable income is max(0, O + g − 16,100), so the largest gain keeping it
   * at 49,450 is 49,450 + 16,100 − O: the threshold plus the unused deduction.
   * The search stopped at the threshold before, publishing about 49,450 here.
   */
  it('adds the unused deduction to the room when ordinary income is below the deduction', () => {
    for (const [ordinaryIncome, root] of [[10_000, 55_550], [0, 65_550], [16_000, 49_550]] as const) {
      const headroom = computeFederalTax(input({ ordinaryIncome })).zeroRateLtcgHeadroom
      expect(headroom, `ordinary ${ordinaryIncome}`).toBeLessThanOrEqual(root)
      expect(headroom, `ordinary ${ordinaryIncome}`).toBeGreaterThanOrEqual(root - 0.01)
    }
  })

  it('returns the threshold exactly when income before the gain equals the deduction', () => {
    // 16,100 of ordinary income against the 16,100 deduction: the root is the
    // threshold itself, and the second bracket is empty, so no search runs.
    expect(computeFederalTax(input({ ordinaryIncome: 16_100 })).zeroRateLtcgHeadroom).toBe(49_450)
  })

  it('uses the filing status own threshold and deduction below the deduction (married filing jointly)', () => {
    // 2026 joint: 0% LTCG up to 98,900 of taxable income, standard deduction
    // 32,200, both from params/data/year2026.ts. With no income the room is
    // 98,900 + 32,200 = 131,100; a bound hard-wired to the single deduction
    // would stop at 98,900 + 16,100 = 115,000.
    const headroom = computeFederalTax(input({ filingStatus: 'marriedFilingJointly' })).zeroRateLtcgHeadroom
    expect(headroom).toBeLessThanOrEqual(131_100)
    expect(headroom).toBeGreaterThanOrEqual(131_100 - 0.01)
  })

  it('carries a net capital loss offset into the below-deduction room', () => {
    // $2,000 ordinary and a $3,000 net capital loss (the most a year may take
    // against ordinary income): income before the gain is −1,000, so the room
    // is 49,450 + 16,100 + 1,000 = 66,550.
    const headroom = computeFederalTax(input({ ordinaryIncome: 2_000, capitalGains: -3_000 })).zeroRateLtcgHeadroom
    expect(headroom).toBeLessThanOrEqual(66_550)
    expect(headroom).toBeGreaterThanOrEqual(66_550 - 0.01)
  })

  it('solves the below-deduction room with Social Security phase-in', () => {
    // $10,000 of benefits and nothing else. Provisional income is g + 5,000;
    // past the 34,000 second tier the taxable benefit is
    // min(8,500, 0.85 (g + 5,000 − 34,000) + 4,500). The root solves
    // g + 8,500 − 16,100 = 49,450: g = 57,050, where 0.85 × 28,050 + 4,500 =
    // 28,342.50 keeps the benefit capped at 8,500.
    const d = computeFederalTax(input({ ssBenefits: 10_000 }))
    expect(d.zeroRateLtcgHeadroom).toBeLessThanOrEqual(57_050)
    expect(d.zeroRateLtcgHeadroom).toBeGreaterThanOrEqual(57_050 - 0.01)
    const realized = computeFederalTax(input({ ssBenefits: 10_000, capitalGains: d.zeroRateLtcgHeadroom }))
    expect(realized.taxableIncome).toBeLessThanOrEqual(49_450)
    expect(realized.capitalGainsTax).toBe(0)
    const over = computeFederalTax(input({ ssBenefits: 10_000, capitalGains: d.zeroRateLtcgHeadroom + 0.02 }))
    expect(over.taxableIncome).toBeGreaterThan(49_450)
  })
})

describe('applyCapitalLossCarryforward', () => {
  const LIMIT = 3_000

  it('absorbs realized gains first, then deducts $3k as a net loss, carrying the rest', () => {
    // $50k pool, $2k gain, $40k income: gain absorbed, $3k net-loss deduction, $45k carries.
    const r = applyCapitalLossCarryforward(50_000, 40_000, 2_000, LIMIT)
    expect(r.usedAgainstGains).toBe(2_000)
    expect(r.usedAgainstOrdinary).toBe(3_000)
    expect(r.netCapitalGain).toBe(-3_000) // gains absorbed, then a $3k deductible net loss
    expect(r.ordinaryAfter).toBe(40_000) // ordinary income itself is unchanged
    expect(r.remaining).toBe(45_000)
  })

  it('still deducts $3k in a year with no realized gains', () => {
    const r = applyCapitalLossCarryforward(50_000, 40_000, 0, LIMIT)
    expect(r.usedAgainstGains).toBe(0)
    expect(r.usedAgainstOrdinary).toBe(3_000)
    expect(r.netCapitalGain).toBe(-3_000)
    expect(r.remaining).toBe(47_000)
  })

  it('only offsets the gains it can when the pool is smaller than the gains', () => {
    const r = applyCapitalLossCarryforward(1_000, 40_000, 5_000, LIMIT)
    expect(r.usedAgainstGains).toBe(1_000)
    expect(r.netCapitalGain).toBe(4_000) // gains remain, taxed
    expect(r.usedAgainstOrdinary).toBe(0) // pool exhausted by gains
    expect(r.remaining).toBe(0)
  })

  it('a large gain can consume the whole pool, leaving nothing to deduct', () => {
    const r = applyCapitalLossCarryforward(50_000, 40_000, 50_000, LIMIT)
    expect(r.netCapitalGain).toBe(0)
    expect(r.usedAgainstOrdinary).toBe(0)
    expect(r.remaining).toBe(0)
  })

  it('deducts the full $3k even when other income is below $3k (the loss is a capital line, not an ordinary offset)', () => {
    // Regression for the SS/AGI cascade: the deduction is NOT capped at other income.
    const r = applyCapitalLossCarryforward(50_000, 1_000, 0, LIMIT)
    expect(r.usedAgainstOrdinary).toBe(3_000)
    expect(r.netCapitalGain).toBe(-3_000)
    expect(r.ordinaryAfter).toBe(1_000)
    expect(r.remaining).toBe(47_000)
  })

  it('depletes over multiple years until exhausted', () => {
    let pool = 8_000
    const used: number[] = []
    for (let y = 0; y < 4; y++) {
      const r = applyCapitalLossCarryforward(pool, 40_000, 0, LIMIT)
      used.push(r.usedAgainstOrdinary)
      pool = r.remaining
    }
    expect(used).toEqual([3_000, 3_000, 2_000, 0]) // $8k drains in 3 years
    expect(pool).toBe(0)
  })

  it('is a no-op when the pool is zero', () => {
    const r = applyCapitalLossCarryforward(0, 40_000, 10_000, LIMIT)
    expect(r.ordinaryAfter).toBe(40_000)
    expect(r.netCapitalGain).toBe(10_000)
    expect(r.remaining).toBe(0)
  })

  it.each([
    {
      carryforward: 0,
      ordinaryIncome: 50_000,
      current: -20_000,
      limit: LIMIT,
      netCapitalGain: -3_000,
      remaining: 17_000,
      usedAgainstGains: 0,
      usedAgainstOrdinary: 3_000,
    },
    {
      carryforward: 5_000,
      ordinaryIncome: 50_000,
      current: -10_000,
      limit: LIMIT,
      netCapitalGain: -3_000,
      remaining: 12_000,
      usedAgainstGains: 0,
      usedAgainstOrdinary: 3_000,
    },
    {
      carryforward: 10_000,
      ordinaryIncome: 50_000,
      current: 8_000,
      limit: LIMIT,
      netCapitalGain: -2_000,
      remaining: 0,
      usedAgainstGains: 8_000,
      usedAgainstOrdinary: 2_000,
    },
    {
      carryforward: 10_000,
      ordinaryIncome: 50_000,
      current: 15_000,
      limit: LIMIT,
      netCapitalGain: 5_000,
      remaining: 0,
      usedAgainstGains: 10_000,
      usedAgainstOrdinary: 0,
    },
    {
      carryforward: 0,
      ordinaryIncome: 50_000,
      current: -2_000,
      limit: LIMIT,
      netCapitalGain: -2_000,
      remaining: 0,
      usedAgainstGains: 0,
      usedAgainstOrdinary: 2_000,
    },
    {
      carryforward: 0,
      ordinaryIncome: 50_000,
      current: -20_000,
      limit: 0,
      netCapitalGain: 0,
      remaining: 20_000,
      usedAgainstGains: 0,
      usedAgainstOrdinary: 0,
    },
    {
      carryforward: 0,
      ordinaryIncome: 0,
      current: -20_000,
      limit: LIMIT,
      netCapitalGain: -3_000,
      remaining: 17_000,
      usedAgainstGains: 0,
      usedAgainstOrdinary: 3_000,
    },
  ])('nets signed current capital result %#', (expected) => {
    const result = applyCapitalLossCarryforward(
      expected.carryforward,
      expected.ordinaryIncome,
      expected.current,
      expected.limit,
    )

    expect(result).toEqual({
      ordinaryAfter: Math.max(0, expected.ordinaryIncome),
      netCapitalGain: expected.netCapitalGain,
      usedAgainstGains: expected.usedAgainstGains,
      usedAgainstOrdinary: expected.usedAgainstOrdinary,
      remaining: expected.remaining,
    })
  })

  it('reduces taxable Social Security even with little other income (bot-flagged case)', () => {
    // $60k SS, $1k other income, $3k net loss from the carryforward and no gains:
    // the loss lowers provisional income, so less SS is taxable and MAGI drops.
    const loss = applyCapitalLossCarryforward(50_000, 1_000, 0, LIMIT)
    const base = computeFederalTax(input({ ordinaryIncome: 1_000, ssBenefits: 60_000 }))
    const withLoss = computeFederalTax(
      input({ ordinaryIncome: loss.ordinaryAfter, capitalGains: loss.netCapitalGain, ssBenefits: 60_000 }),
    )
    expect(base.taxableSocialSecurity).toBeCloseTo(3_000, 0)
    expect(withLoss.taxableSocialSecurity).toBeCloseTo(1_500, 0) // $3k loss → $1.5k less taxable SS
    expect(withLoss.magi).toBeLessThan(base.magi)
  })

  it('floors AGI/MAGI at zero when a net capital loss exceeds other income', () => {
    const d = computeFederalTax(input({ ordinaryIncome: 1_000, capitalGains: -3_000 }))
    expect(d.agi).toBe(0)
    expect(d.taxableIncome).toBe(0)
    expect(d.totalTax).toBe(0)
  })
})

/**
 * Registered rules covering the rate schedules, the deduction stack, the AMT
 * add-backs, and the NIIT carve-out for plan distributions. Every expected
 * figure below was derived from the statute and the 2026 revenue procedure
 * before the engine was consulted; the rejected readings name the misreading
 * each fixture exists to exclude.
 */
describe('registered rules: rate schedules, deductions, AMT, NIIT', () => {
  // IRC 1(j)(2) is a bracket table, so each rate reaches only the slice of
  // taxable income inside its own bracket. Applying the top applicable rate to
  // the whole amount is the natural misreading and overstates tax by two
  // thirds here. Treating the second cumulative bound 50,400 as the 12%
  // segment width never reaches 22%: 12,400 x 10% + 47,600 x 12% = 6,952.
  //
  // Single, 76,100 ordinary less the 16,100 standard deduction = 60,000.
  //   12,400 x 10% = 1,240; 38,000 x 12% = 4,560; 9,600 x 22% = 2,112 -> 7,912
  //   which is also the revenue procedure shortcut 5,800 + 22% over 50,400.
  //   Top rate on the whole amount: 60,000 x 22% = 13,200.
  describeRule('irc-1-j-2-progressive-ordinary-rate-schedule', {
    readings: {
      eachSliceAtItsOwnRate: 7_912,
      topRateOnTheWholeAmount: 13_200,
      secondCumulativeBoundAsWidth: 6_952,
    },
    accepted: 'eachSliceAtItsOwnRate',
  }, ({ accepted, readings }) => {
    const PACK = packForYear(2026).pack
    const OPENING_OTHER = 1_000_000
    function optimizerYear(over: Partial<OptimizerYear> = {}): OptimizerYear {
      return {
        year: 2026, pack: PACK, filingStatus: 'single', ordinaryIncomeBase: 0,
        spendingNeed: 0, exogenousCash: 0, rmdDivisor: null,
        inheritedDistribution: 0, inheritedDistributionDivisor: null,
        peopleAged65Plus: 0, inflationScale: 1, growth: 0, stateRate: 0,
        tradInflow: 0, otherInflow: 0, ...over,
      }
    }
    function optimizerInput(y: OptimizerYear, openingTrad = 0): OptimizerInput {
      return {
        years: [y], openingTrad, openingInheritedTrad: 0, openingOther: OPENING_OTHER,
        openingTaxable: 0, taxableBasisRatio: 1, ltcgRate: 0,
        irmaaLookback: true, seniorDeduction: false,
        liquidationRate: 1, realDollarFactor: 1,
        options: { timeLimitSec: 5, maxConversionPerYear: openingTrad },
      }
    }

    it('taxes each bracket slice at its own rate', async () => {
      const result = computeFederalTax(input({ ordinaryIncome: 76_100 }))

      expect(result.taxableIncome).toBe(60_000)
      expect(result.ordinaryTax).toBeCloseTo(accepted, 6)
      expect(result.ordinaryTax).not.toBeCloseTo(readings.topRateOnTheWholeAmount, 6)
      expect(result.ordinaryTax).not.toBeCloseTo(readings.secondCumulativeBoundAsWidth, 6)

      // Same 76,100 ordinary / 16,100 standard / TI 60,000 facts through the
      // genuine one-year optimizeSchedule entry. Cash tax paid from openingOther
      // is 7,912 (ending 992,088 is exactly six-digit representable), so this
      // checks LP bracket cash pricing, not only the federalTaxOn readout.
      const inpt = optimizerInput(optimizerYear({ ordinaryIncomeBase: 76_100 }), 0)
      const sol = await optimizeSchedule(inpt)
      expect(sol.status).toBe('optimal')
      expect(sol.schedule).toHaveLength(1)
      const row = sol.schedule[0]!
      expect(row.taxableOrdinary).toBe(60_000)
      expect(row.conversion).toBeCloseTo(0, 8)
      expect(row.withdrawTraditional).toBeCloseTo(0, 8)
      expect(sol.lifetimeTax).toBe(accepted)
      expect(OPENING_OTHER - row.endOther).toBe(accepted)
    }, 60_000)
  })

  // IRC 1(h)(11)(A) folds qualified dividend income into net capital gain for
  // the preferential schedule, even though it is ordinary gross income that
  // enters AGI in full. Taxing it at ordinary rates is the natural misreading.
  //
  // Single, 46,100 ordinary plus 10,000 of qualified dividends: AGI 56,100,
  // taxable 40,000 after the standard deduction. The dividends stack above
  // 30,000 of ordinary taxable income and the whole stack sits below the
  // 49,450 maximum zero rate amount, so:
  //   preferential: ordinary tax on 30,000 only = 1,240 + 2,112 = 3,352
  //   as ordinary income: 40,000 through the table = 4,552
  describeRule('irc-1-h-11-qualified-dividends-as-net-capital-gain', {
    readings: { foldedIntoNetCapitalGain: 3_352, taxedAtOrdinaryRates: 4_552 },
    accepted: 'foldedIntoNetCapitalGain',
  }, ({ accepted, readings }) => {
    it('runs qualified dividends through the preferential stack', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 46_100,
        qualifiedDividends: 10_000,
      }))

      expect(result.agi).toBe(56_100) // in AGI in full, unlike a tax-exempt item
      expect(result.preferentialIncome).toBe(10_000)
      expect(result.capitalGainsTax).toBe(0)
      expect(result.ordinaryTax + result.capitalGainsTax).toBeCloseTo(accepted, 6)
      expect(result.ordinaryTax + result.capitalGainsTax)
        .not.toBeCloseTo(readings.taxedAtOrdinaryRates, 6)
    })
  })

  // IRC 86(b)(2) defines modified AGI for provisional income: (A) excludes
  // the 911/931/933 foreign-income exclusions from the AGI base while still
  // requiring those amounts in provisional income, and (B) increases MAGI by
  // tax-exempt interest. Either add-back raises the taxable share of benefits
  // without the excluded amount or interest itself entering AGI. This fixture
  // is a broad add-back carrier only — it does not test exclusion eligibility
  // or any NIIT claim. Reading provisional income as AGI plus half the benefits
  // is the natural misreading and here it zeroes the inclusion outright.
  //
  // Tax-exempt interest arm — single, 24,000 of benefits and 20,000 of
  // tax-exempt interest:
  //   with the (B) add-back: provisional 20,000 + 12,000 = 32,000, between the
  //     25,000 base and the 34,000 adjusted base, so 0.5 x 7,000 = 3,500
  //   without it: provisional 12,000, under the base amount, so nothing
  //
  // Foreign exclusion arm — single, 10,000 ordinary, 20,000 of benefits,
  // 10,000 excluded under 911/931/933 and carried via foreignExclusionAddback:
  //   with the (A) add-back: provisional 10,000 + 10,000 + 10,000 = 30,000,
  //     between the 25,000 base and the 34,000 adjusted base,
  //     so 0.5 x (30,000 - 25,000) = 2,500 taxable SS; AGI 10,000 + 2,500 =
  //     12,500; the excluded 10,000 itself never enters AGI
  //   without it: provisional 10,000 + 10,000 = 20,000, under the base amount
  describeRule('irc-86-b-2-provisional-income-modified-agi', {
    readings: {
      statutoryModifiedAgi: { taxExemptInterestCase: 3_500, foreignExclusionCase: 2_500 },
      foreignExclusionOmitted: { taxExemptInterestCase: 3_500, foreignExclusionCase: 0 },
      agiPlusHalfBenefitsOnly: { taxExemptInterestCase: 0, foreignExclusionCase: 0 },
    },
    accepted: 'statutoryModifiedAgi',
  }, ({ accepted, readings }) => {
    it('counts tax-exempt interest in provisional income', () => {
      const result = computeFederalTax(input({
        ssBenefits: 24_000,
        taxExemptInterest: 20_000,
      }))

      expect(result.taxableSocialSecurity).toBeCloseTo(accepted.taxExemptInterestCase, 6)
      expect(result.taxableSocialSecurity).not.toBeCloseTo(readings.agiPlusHalfBenefitsOnly.taxExemptInterestCase, 6)
      expect(result.agi).toBe(3_500) // the interest itself never enters AGI
    })

    it('includes a foreign exclusion in provisional income without taxing the exclusion itself', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 10_000,
        ssBenefits: 20_000,
        foreignExclusionAddback: 10_000,
      }))
      // Provisional income is 30,000, so $2,500 of SS becomes taxable. The
      // excluded $10,000 itself never enters AGI.
      expect(result.taxableSocialSecurity).toBeCloseTo(accepted.foreignExclusionCase, 6)
      expect(result.taxableSocialSecurity).not.toBeCloseTo(readings.foreignExclusionOmitted.foreignExclusionCase, 6)
      expect(result.agi).toBeCloseTo(12_500, 6)
    })
  })

  // IRC 63(e)(1) makes itemizing an election that displaces the standard
  // deduction, while 63(d)(2) puts the section 151 senior deduction outside
  // the definition of itemized deductions, so it is additive to whichever base
  // is used. Two misreadings are excluded: never modelling the election, and
  // giving the senior deduction only to non-itemizers.
  //
  // Single, one person 65 or over, 70,000 ordinary, 20,000 of state and local
  // taxes. Standard base 16,100 + 2,050 = 18,150; senior 6,000 because MAGI is
  // under the 75,000 phase-out start.
  //   elect and add on top: 20,000 + 6,000 = 26,000
  //   always standard:      18,150 + 6,000 = 24,150
  //   senior denied to an itemizer: 20,000
  describeRule('irc-63-b-e-itemize-election-and-section-151-additivity', {
    readings: {
      itemizedPlusSeniorDeduction: 26_000,
      alwaysStandard: 24_150,
      seniorDeductionForNonItemizersOnly: 20_000,
    },
    accepted: 'itemizedPlusSeniorDeduction',
  }, ({ accepted, readings }) => {
    it('itemizes when larger and adds the senior deduction on top', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 70_000,
        peopleAged65Plus: 1,
        itemizedDeductions: { stateAndLocalTaxes: 20_000, mortgageInterest: 0, charitable: 0 },
      }))

      expect(result.itemized).toBe(true)
      expect(result.deduction).toBeCloseTo(accepted, 6)
      expect(result.deduction).not.toBeCloseTo(readings.alwaysStandard, 6)
      expect(result.deduction).not.toBeCloseTo(readings.seniorDeductionForNonItemizersOnly, 6)
    })
  })

  // IRC 67(h) disallows every miscellaneous itemized deduction permanently. A
  // direct computeFederalTax call can still carry hostile facts on
  // itemizedDeductions — 3,000 of advisory fees and 2,000 of tax-preparation
  // fees — under the names a fix would plausibly use; itemizedTotal reads only
  // SALT, mortgage interest, and charitable under today's input scope, so the
  // calculator ignores them and 20,000 SALT alone is still the produced answer.
  // The pre-2018 67(a) two percent floor is the misreading: 5,000 of fees less
  // a 2,000 floor on 100,000 AGI would add 3,000 for 23,000 total.
  //
  // Single, 100,000 ordinary, 20,000 of state and local taxes.
  describeRule('irc-67-h-miscellaneous-itemized-permanently-disallowed', {
    readings: { permanentlyDisallowed: 20_000, twoPercentFloorStillApplies: 23_000 },
    accepted: 'permanentlyDisallowed',
  }, ({ accepted, readings }) => {
    const baseItemized = { stateAndLocalTaxes: 20_000, mortgageInterest: 0, charitable: 0 }
    const withExtraFacts = (
      items: typeof baseItemized,
      facts: Readonly<Record<string, number>>,
    ) => ({ ...items, ...facts }) as typeof baseItemized

    it('offers no channel by which a miscellaneous itemized deduction is allowed', () => {
      const itemizedWithMiscFees = withExtraFacts(baseItemized, {
        advisoryFees: 3_000,
        taxPreparationFees: 2_000,
      })
      expect(itemizedWithMiscFees).toMatchObject({
        advisoryFees: 3_000,
        taxPreparationFees: 2_000,
      })

      const result = computeFederalTax(input({
        ordinaryIncome: 100_000,
        itemizedDeductions: itemizedWithMiscFees,
      }))

      expect(result.itemized).toBe(true)
      expect(result.deduction).toBeCloseTo(accepted, 6)
      expect(result.deduction).not.toBeCloseTo(readings.twoPercentFloorStillApplies, 6)
    })
  })

  // IRC 56(b)(1)(A)(ii) disallows the taxes described in 164(a)(1)-(3) for AMT
  // purposes and reaches nothing else, so an itemizer adds back the state and
  // local component alone. Adding back nothing, and adding back the whole
  // itemized total, are the two misreadings on either side of it.
  //
  // Single, 300,000 ordinary, 60,000 of state and local taxes capped at 40,400,
  // 10,000 charitable. 170(b)(1)(I) disallows 0.5% of the 300,000 contribution
  // base, so 10,000 - 1,500 = 8,500 of the gift is allowed; 68 does not reach a
  // 300,000 AGI at all, since the 37% bracket starts at 640,600. Itemized total
  // 40,400 + 8,500 = 48,900, taxable income 300,000 - 48,900 = 251,100.
  //   capped SALT only:      251,100 + 40,400 = 291,500
  //   no add-back:           251,100
  //   whole itemized total:  251,100 + 48,900 = 300,000
  describeRule('irc-56-b-1-A-ii-state-and-local-taxes-disallowed-for-amt', {
    readings: {
      cappedStateAndLocalTaxesOnly: 291_500,
      noAddBack: 251_100,
      wholeItemizedTotal: 300_000,
    },
    accepted: 'cappedStateAndLocalTaxesOnly',
  }, ({ accepted, readings }) => {
    it('adds back capped state and local taxes but leaves charitable gifts alone', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 300_000,
        itemizedDeductions: { stateAndLocalTaxes: 60_000, mortgageInterest: 0, charitable: 10_000 },
      }))

      expect(result.taxableIncome).toBe(251_100)
      expect(result.alternativeMinimumTaxableIncome).toBeCloseTo(accepted, 6)
      expect(result.alternativeMinimumTaxableIncome).not.toBeCloseTo(readings.noAddBack, 6)
      expect(result.alternativeMinimumTaxableIncome).not.toBeCloseTo(readings.wholeItemizedTotal, 6)
    })
  })

  // IRC 55(b)(3) caps the tentative minimum tax by carving net capital gain out
  // of the taxable excess and taxing it at the section 1(h) rates, so long-term
  // gain is never reached by the 26 and 28 percent layers. Omitting the cap is
  // the natural misreading and it invents a large minimum tax on a gain year.
  //
  // Single, 300,000 ordinary and 400,000 of gain: AGI 700,000, taxable 683,900,
  // the 16,100 standard deduction added back, so AMTI is 700,000. That is
  // 200,000 past the 500,000 phase-out start, so the 90,100 exemption is gone
  // at 50 cents per dollar and the taxable excess is the whole 700,000.
  //   with the cap: 26%/28% on the 300,000 ordinary remainder = 79,110, plus
  //     the gain stacked above it: (545,500 - 300,000) x 15% = 36,825 and
  //     (700,000 - 545,500) x 20% = 30,900 -> 146,835
  //   without it: 244,500 x 26% + 455,500 x 28% = 191,110
  describeRule('irc-55-b-3-amt-net-capital-gain-maximum-rate', {
    readings: { preferentialRatesSurviveIntoTheAmt: 146_835, gainAtAmtOrdinaryRates: 191_110 },
    accepted: 'preferentialRatesSurviveIntoTheAmt',
  }, ({ accepted, readings }) => {
    it('caps the tentative minimum tax on capital gain at the preferential rates', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 300_000,
        capitalGains: 400_000,
      }))

      expect(result.alternativeMinimumTaxableIncome).toBeCloseTo(700_000, 6)
      expect(result.amtExemption).toBe(0) // fully phased out, so the excess is all of AMTI
      expect(result.tentativeMinimumTax).toBeCloseTo(accepted, 6)
      expect(result.tentativeMinimumTax).not.toBeCloseTo(readings.gainAtAmtOrdinaryRates, 6)
    })
  })

  // IRC 1411(c)(5) keeps a distribution from a 401(a), 403, 408, 408A or
  // 457(b) plan out of net investment income entirely, while 1411(a)(1)(B)
  // still counts it in modified AGI. Treating the distribution as investment
  // income is the natural misreading and it more than triples the tax here.
  //
  // Single, 270,000 of ordinary income of which 20,000 is taxable interest and
  // the rest an IRA distribution, against the 200,000 threshold.
  //   excluded: net investment income is the 20,000 of interest -> 760
  //   included: the lesser leg becomes the 70,000 MAGI excess -> 2,660
  describeRule('irc-1411-c-5-plan-distributions-excluded-from-nii', {
    readings: { distributionIsNotInvestmentIncome: 760, distributionIsInvestmentIncome: 2_660 },
    accepted: 'distributionIsNotInvestmentIncome',
  }, ({ accepted, readings }) => {
    it('leaves plan distributions out of net investment income but not out of modified AGI', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 270_000,
        taxableInterestIncome: 20_000,
      }))

      expect(result.magi).toBe(270_000)
      expect(result.niitMagi).toBe(270_000) // the distribution still lifts the NIIT threshold leg
      expect(result.niit).toBeCloseTo(accepted, 6)
      expect(result.niit).not.toBeCloseTo(readings.distributionIsInvestmentIncome, 6)
    })
  })

  // IRC 57(a)(5)(A) adds interest on specified private activity bonds to AMTI.
  // The plan model carries tax-exempt interest as one annual amount with no
  // issue-level detail, so the engine treats all of it as non-preference and
  // adds none of it back — disclosed in the registry, pinned here so the day a
  // PAB path lands this fixture fails and the record gets reclassified.
  //
  // Single, 300,000 of ordinary income and 100,000 of tax-exempt interest that
  // is stipulated to be entirely specified-PAB interest, no Social Security.
  // Taxable income 283,900 plus the 16,100 standard-deduction add-back:
  //   treated as non-preference (engine): AMTI 300,000
  //   specified-PAB interest added back:  AMTI 400,000
  describeRule('irc-57-a-5-private-activity-bond-interest-amt-preference', {
    readings: { treatedAsNonPreference: 300_000, specifiedPabInterestAddedBack: 400_000 },
    accepted: 'specifiedPabInterestAddedBack',
    produced: 'treatedAsNonPreference',
  }, ({ accepted, produced }) => {
    it('adds no tax-exempt interest to AMTI, even when it is all PAB interest', () => {
      const result = computeFederalTax(input({
        ordinaryIncome: 300_000,
        taxExemptInterest: 100_000,
      }))

      expect(result.taxableIncome).toBe(283_900)
      expect(result.alternativeMinimumTaxableIncome).toBeCloseTo(produced, 6)
      expect(result.alternativeMinimumTaxableIncome).not.toBeCloseTo(accepted, 6)
    })
  })
})

// Projected years start from Rev. Proc. 2026-35's published 2027 figures.
// At scale 2: deduction 33,200, brackets 25,600 / 104,050 / 218,250.
// Wages 133,200 -> taxable 100,000 -> 2,560 + 74,400 x 12% = 11,488.
// With all figures frozen: taxable 116,600 -> 1,280 + 4,707 + 12,562
// + 7,475 x 24% = 20,343. Deduction alone frozen: taxable 116,600
// -> 2,560 + 9,414 + 12,550 x 22% = 14,735.
// Wages 33,200 plus gains 150,000: indexed gains threshold 102,100 gives
// 7,185 tax. Frozen gain breakpoint alone: (150,000 - 51,050) x 15% = 14,842.50.
// Frozen deduction alone: 1,660 ordinary + 64,500 x 15% = 11,335.
// Everything frozen: 1,736 ordinary + 115,550 x 15% = 19,068.50.
describe('indexed federal figures in a stand-in year', () => {
  const PROJECTED_YEAR = 2046
  const DOUBLED = 2

  describeRule('irc-1-j-3-B-rate-tables-adjusted-each-year', {
    readings: {
      allIndexed: { ordinaryScenario: 11_488, capitalGainScenario: 7_185 },
      everythingFrozen: { ordinaryScenario: 20_343, capitalGainScenario: 19_068.5 },
      deductionFrozenOnly: { ordinaryScenario: 14_735, capitalGainScenario: 11_335 },
      capitalGainBreakpointsFrozenOnly: { ordinaryScenario: 11_488, capitalGainScenario: 14_842.5 },
    },
    accepted: 'allIndexed',
  }, ({ accepted, readings }) => {
    it('prices nominal wages on the rate tables prescribed for that year', () => {
      const d = computeFederalTax(input({
        year: PROJECTED_YEAR,
        ordinaryIncome: 133_200,
        inflationScale: DOUBLED,
      }))

      expect(d.usesStandInPack).toBe(true)
      expect(d.deduction).toBeCloseTo(33_200, 6)
      expect(d.taxableIncome).toBeCloseTo(100_000, 6)
      expect(d.ordinaryTax).toBeCloseTo(accepted.ordinaryScenario, 6)
      expect(d.ordinaryTax).not.toBeCloseTo(readings.everythingFrozen.ordinaryScenario, 6)
      expect(d.ordinaryTax).not.toBeCloseTo(readings.deductionFrozenOnly.ordinaryScenario, 6)
    })

    it('leaves a published year exactly as published', () => {
      // The default scale is 1, and 2026 has its own pack: the same 132,200 of
      // wages retain the 2026 calculation, independent of the later publication.
      const d = computeFederalTax(input({ year: 2026, ordinaryIncome: 132_200 }))
      expect(d.usesStandInPack).toBe(false)
      expect(d.ordinaryTax).toBeCloseTo(20_462, 6) // Rev. Proc. 2025-32: taxable 116,100, 18,446 + 10,400 x 24%
    })

    it('starts the 15% layer at the breakpoint prescribed for that year', () => {
      const d = computeFederalTax(input({
        year: PROJECTED_YEAR,
        ordinaryIncome: 33_200,
        capitalGains: 150_000,
        inflationScale: DOUBLED,
      }))

      expect(d.ordinaryTaxable).toBeCloseTo(0, 6)
      expect(d.totalTax).toBeCloseTo(accepted.capitalGainScenario, 6)
      expect(d.totalTax).not.toBeCloseTo(readings.capitalGainBreakpointsFrozenOnly.capitalGainScenario, 6)
      expect(d.totalTax).not.toBeCloseTo(readings.everythingFrozen.capitalGainScenario, 6)
    })
  })

  // IRC 55(d)(4)(B) indexes the exemption AND the phase-out threshold; the
  // phaseout threshold is $515,950 single in Rev. Proc. 2026-35, and is
  // doubled to $1,031,900 here. 632,200 of wages -> AMTI 632,200 under every
  // reading, so the three answers differ only in which AMT figures moved.
  it('projects the AMT exemption and its phase-out threshold together', () => {
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      ordinaryIncome: 632_200,
      inflationScale: DOUBLED,
    }))

    expect(d.alternativeMinimumTaxableIncome).toBeCloseTo(632_200, 6)
    expect(d.amtExemption).toBeCloseTo(186_000, 6) // 93,000 x 2, below the 1,031,900 threshold
    expect(d.amtExemption).not.toBeCloseTo(127_875, 6) // exemption indexed, threshold left at 515,950
    expect(d.amtExemption).not.toBeCloseTo(34_875, 6) // neither indexed
  })

  // The mirror-image error. IRC 151(d)(4) indexes only the paragraph (1)
  // exemption amount and is expressly subordinate to paragraph (5), where the
  // senior deduction lives, so neither the 6,000 dollars nor the 75,000 dollar
  // threshold ever moves. 2028 (its last applicable year), single, one person
  // 65+, 100,000 of MAGI:
  //   statute        6,000 - 6% x 25,000  = 4,500
  //   both indexed   12,000, phase-out entirely escaped (threshold 150,000)
  //   amount only    12,000 - 6% x 25,000 = 10,500
  describeRule('irc-151-d-5-C-senior-deduction-not-indexed', {
    readings: { statute: 4_500, bothIndexed: 12_000, amountIndexedOnly: 10_500 },
    accepted: 'statute',
  }, ({ accepted, readings }) => {
    it('holds the amount and the phase-out threshold flat in a projected year', () => {
      const d = computeFederalTax(input({
        year: 2028,
        ordinaryIncome: 100_000,
        peopleAged65Plus: 1,
        inflationScale: DOUBLED,
      }))

      expect(d.seniorDeduction).toBeCloseTo(accepted, 6)
      expect(d.seniorDeduction).not.toBeCloseTo(readings.bothIndexed, 6)
      expect(d.seniorDeduction).not.toBeCloseTo(readings.amountIndexedOnly, 6)
      // The standard deduction beside it DID move: (16,600 + 2,100) doubled.
      expect(d.deduction).toBeCloseTo(37_400 + 4_500, 6)
    })
  })

  it('leaves the section 86 provisional-income thresholds where Congress left them', () => {
    // 20,000 of benefits and 30,000 of other income -> provisional 40,000,
    // above the 34,000 tier-two start. Scaling the tiers to 50,000/68,000 would
    // drop the taxable share to zero, which is the whole reason the engine says
    // more of a benefit becomes taxable as a plan runs on.
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      ordinaryIncome: 30_000,
      ssBenefits: 20_000,
      inflationScale: DOUBLED,
    }))

    expect(d.taxableSocialSecurity).toBeCloseTo(9_600, 6) // 0.85x6,000 + 4,500 tier-one carry
    expect(d.taxableSocialSecurity).not.toBeCloseTo(0, 6)
  })

  it('leaves the section 1411 NIIT thresholds where Congress left them', () => {
    // 300,000 of gain, single: 100,000 over the unindexed 200,000 threshold.
    // A doubled threshold would zero the NIIT line entirely.
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      capitalGains: 300_000,
      inflationScale: DOUBLED,
    }))

    expect(d.niit).toBeCloseTo(3_800, 6)
    expect(d.niit).not.toBeCloseTo(0, 6)
  })

  it('leaves the SALT cap on its statutory schedule rather than an index', () => {
    // 164(b)(7) reverts the cap to 10,000 for 2030 and after. That is a
    // schedule, not a cost-of-living adjustment: the inflation factor must not
    // reach it.
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      ordinaryIncome: 300_000,
      itemizedDeductions: { stateAndLocalTaxes: 50_000, mortgageInterest: 30_000, charitable: 0 },
      inflationScale: DOUBLED,
    }))

    expect(d.itemized).toBe(true)
    expect(d.deduction).toBeCloseTo(40_000, 6) // 10,000 capped SALT + 30,000 interest
  })

  // A plan may assume negative inflation, and the projection deflates its
  // income when it does. IRC 1(f)(3)(A) floors the adjustment at zero only
  // against the base year, so an indexed amount can fall below the prior year's
  // -- it just cannot fall below the printed statutory figure. Freezing the
  // thresholds while the income shrinks would be bracket creep run backwards.
  const HALVED = 0.5

  it('carries the indexed figures DOWN when the plan assumes deflation', () => {
    // Rev. Proc. 2026-35: half-scale deduction 8,300, bands 6,400/26,012.50.
    // Wages 34,312.50 -> taxable 26,012.50 -> 640 + 19,612.50 x12%=2,993.50.
    // Frozen figures: taxable 17,712.50 -> 1,280 +4,912.50x12%=1,869.50.
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      ordinaryIncome: 34_312.5,
      inflationScale: HALVED,
    }))

    expect(d.deduction).toBeCloseTo(8_300, 6)
    expect(d.taxableIncome).toBeCloseTo(26_012.5, 6)
    expect(d.ordinaryTax).toBeCloseTo(2_993.5, 6)
    expect(d.ordinaryTax).not.toBeCloseTo(1_869.5, 6)
  })

  it('does not drag the unindexed figures down with a deflating scale either', () => {
    // The section 1411 threshold is 200,000 single under every reading. Halving
    // it to 100,000 would double the NIIT line; the guard has to hold in both
    // directions, not just against a scale above 1.
    const d = computeFederalTax(input({
      year: PROJECTED_YEAR,
      capitalGains: 300_000,
      inflationScale: HALVED,
    }))

    expect(d.niit).toBeCloseTo(3_800, 6)
    expect(d.niit).not.toBeCloseTo(7_600, 6)
  })
})

// The one-rung ladder is already owned at the 2026 projection boundary and
// matures in 2027. Its real face is solved by the same curve used by the
// projection; the 3% 2027 index move therefore gives a positive OID amount of
// face × (1.03 - 1), which must be reported as a standalone tax character.
const positiveOidBuild = buildLadder({
  annualRealIncome: 10_000,
  firstPayoutOffset: 2,
  payoutYears: 1,
  curve: EMBEDDED_REAL_YIELD_CURVE,
})
const positiveOidAmount = positiveOidBuild.rungs[0]!.face * (1.03 - 1)

describeRule('treas-reg-1-1275-7-d-4-positive-inflation-adjustment-oid', {
  readings: {
    positiveInflationAdjustmentIsOid: positiveOidAmount,
    positiveInflationAdjustmentIsTaxFreePrincipal: 0,
  },
  accepted: 'positiveInflationAdjustmentIsOid',
  note: '2027 positive indexation is a phantom OID character',
}, ({ accepted, readings }) => {
  it('records positive inflation accretion as OID in the cash-flow ledger', () => {
    const result = simulatePlan(tipsOidFixturePlan(), {
      startYear: 2026,
      taxCalculator: createFederalTaxCalculator(),
      horizonEndYear: 2027,
      captureAnnualCashFlow: true,
    })
    const year = result.years.find((item) => item.year === 2027)!
    const oid = year.cashFlow?.taxCharacterMetadata.find(
      (entry) => entry.taxCharacter.kind === 'tipsPhantomOidIncome',
    )

    expect(oid).toBeDefined()
    expect(oid!.taxCharacter.amountPlanDollars).toBeCloseTo(accepted, 6)
    expect(oid!.taxCharacter.amountPlanDollars).not.toBeCloseTo(
      readings.positiveInflationAdjustmentIsTaxFreePrincipal,
      6,
    )
    const coupon = positiveOidBuild.rungs[0]!.face *
      (positiveOidBuild.rungs[0]!.couponRatePct / 100) * 1.03
    expect(year.magi).toBeCloseTo(accepted + coupon, 6)
  })
})

// The paired market path is +3% from 2025 to 2026 followed by -20% from
// 2026 to 2027. The rung matures in 2028 (firstPayoutOffset 4 from the 2024
// already-owned anchor), so 2027 is a non-maturity coupon year and the
// authority side needs no minimum-guarantee / par-floor payment. Under the
// regulation, the negative adjustment reduces current interest, permits only
// the bounded ordinary loss supported by prior inclusions, and carries any
// excess. The engine's Math.max(0, ...) clamp emits no negative OID, so it
// leaves the coupon taxable. Produced MAGI is wages plus that full coupon.
const DEFLATION_WAGES = 100_000
const deflationBuild = buildLadder({
  annualRealIncome: 10_000,
  firstPayoutOffset: 4,
  payoutYears: 1,
  curve: EMBEDDED_REAL_YIELD_CURVE,
})
const deflationFace = deflationBuild.rungs[0]!.face
const deflationCouponRate = deflationBuild.rungs[0]!.couponRatePct / 100
const factor2026 = 1.03
const factor2027 = 1.03 * 0.8
// Prior inclusions are the 2025 coupon plus the 2026 coupon and positive OID.
// In 2027 the regulation first reduces the coupon by the deflation magnitude;
// any remaining excess is an ordinary loss limited by those prior inclusions.
const priorInterestInclusions =
  deflationFace * deflationCouponRate +
  deflationFace * deflationCouponRate * factor2026 +
  deflationFace * (factor2026 - 1)
const currentInterestBeforeDeflation = deflationFace * deflationCouponRate * factor2027
const deflationMagnitude = deflationFace * (factor2026 - factor2027)
const authorityReducedInterest = Math.max(0, currentInterestBeforeDeflation - deflationMagnitude)
const authorityOrdinaryLoss = Math.min(
  Math.max(0, deflationMagnitude - currentInterestBeforeDeflation),
  priorInterestInclusions,
)
const authorityDeflationMagi = DEFLATION_WAGES + authorityReducedInterest - authorityOrdinaryLoss
const engineDeflationMagi = DEFLATION_WAGES + currentInterestBeforeDeflation

describeRule('treas-reg-1-1275-7-f-1-deflation-adjustment-income', {
  readings: {
    authorityReducesAndLimitsDeflationYearInterest: authorityDeflationMagi,
    engineClampsDeflationAndLeavesCouponTaxable: engineDeflationMagi,
  },
  accepted: 'authorityReducesAndLimitsDeflationYearInterest',
  produced: 'engineClampsDeflationAndLeavesCouponTaxable',
  note: 'paired positive-inflation then deflation path; 2027 non-maturity',
}, ({ accepted, produced }) => {
  it('pins the engine output while distinguishing the deflation reading', () => {
    const result = simulatePlan(tipsOidFixturePlan(DEFLATION_WAGES, 2028), {
      startYear: 2025,
      taxCalculator: createFederalTaxCalculator(),
      market: { inflationPct: [3, -20] },
      horizonEndYear: 2027,
    })
    const year = result.years.find((item) => item.year === 2027)!

    expect(year.tax).toBeGreaterThan(0)
    expect(year.magi).toBe(produced)
    expect(year.magi).not.toBe(accepted)
  })
})
