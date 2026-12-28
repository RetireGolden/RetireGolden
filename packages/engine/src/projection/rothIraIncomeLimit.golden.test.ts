/**
 * Hand-worksheet oracle tests for the IRC 408A(c)(3) Roth IRA income limit and
 * for decision D-ROTH-OVER-LIMIT-CUT-DOWN (2026-10-26): a planned Roth IRA
 * contribution above the limit is cut to it, so no section 4973(f) excess
 * arises and no excise is priced.
 *
 * Authorities for every expected value below:
 * - 408A(c)(3)(A): the 408A(c)(2) amount may not exceed the 408A(c)(2)(A)
 *   amount reduced, not below zero, by the amount bearing the same ratio to it
 *   as (modified AGI - applicable dollar amount) bears to 15,000 dollars
 *   (10,000 dollars on a joint return). Its last sentence applies 219(g)(2)(B)
 *   and (C) to the reduction: the reduction is rounded down to a multiple of
 *   10 dollars, and a limit left above zero is not reduced below 200 dollars.
 * - 408A(c)(3)(B)(i): modified AGI leaves out the amount a conversion adds to
 *   gross income under 408A(d)(3), and is otherwise determined as under
 *   219(g)(3), whose (A)(ii) computes it without the section 219 deduction:
 *   a deductible traditional IRA contribution is added back.
 * - Notice 2025-67: 2026 applicable dollar amounts 153,000 (single, head of
 *   household) and 242,000 (joint or qualifying surviving spouse); the joint
 *   figure matches the notice's 219(g)(7) range, which the registry has
 *   observed (242,000 to 252,000). DOCS/domain section 05 lists Notice
 *   2026-66's 2027 amounts: 158,000 and 250,000.
 * - 219(b)(5)(A): 7,500 dollar IRA limit for 2026 and 2027 (Notice 2025-67,
 *   Notice 2026-66); 219(b)(5)(B)(ii) catch-up 1,100 at 50 or older.
 *
 * The projection measures a year's limit on the PRIOR year's modified AGI
 * (the SSA-44 convention, disclosed on the 408A(c)(3) record); the first year
 * reads the Plan's entered `recentAnnualMagi`. The simulatePlan fixtures say
 * which year's figure each worksheet uses.
 */
import { describe, expect, it } from 'vitest'

import { createEmptyPlan, parsePlan, type Account, type Plan } from '../model/plan.js'
import { packForYear } from '../params/index.js'
import { describeRule } from '../rules/describeRule.js'
import { createFlatTaxCalculator } from '../testing/flatTax.js'
import {
  rothIraIncomeLimitYear,
  rothIraPhasedOutLimit,
  type RothIraIncomeLimitYear,
} from './rothIraIncomeLimit.js'
import { simulatePlan } from './simulate.js'

const pack2026 = packForYear(2026).pack

function single(modifiedAgi: number): RothIraIncomeLimitYear {
  return rothIraIncomeLimitYear({ filingStatus: 'single', modifiedAgi, pack: pack2026, limitGrowth: 1 })
}

describe('408A(c)(3)(A): the phased-out Roth IRA limit (2026 figures)', () => {
  it('reads the 2026 and 2027 applicable dollar amounts as published', () => {
    expect(pack2026.contributionLimits.rothIraPhaseOutStart).toEqual({ single: 153_000, marriedFilingJointly: 242_000 })
    expect(packForYear(2027).pack.contributionLimits.rothIraPhaseOutStart)
      .toEqual({ single: 158_000, marriedFilingJointly: 250_000 })
  })

  it('leaves the limit whole at or below the applicable dollar amount and zero at the top of the band', () => {
    // MAGI 153,000: excess 0, no reduction, 7,500. MAGI 168,000: excess
    // 15,000 = the whole band, so the limit is reduced to zero.
    expect(rothIraPhasedOutLimit(7_500, single(153_000))).toBe(7_500)
    expect(rothIraPhasedOutLimit(7_500, single(168_000))).toBe(0)
    expect(rothIraPhasedOutLimit(7_500, single(400_000))).toBe(0)
  })

  it('rounds the reduction down to 10 dollars, so the limit rounds up', () => {
    // Single, MAGI 160,001: excess 7,001.
    //   reduction = 7,500 x 7,001 / 15,000 = 3,500.50 -> rounded down to 3,500
    //   limit = 7,500 - 3,500 = 4,000
    // Rejected: no rounding, 3,999.50; the limit itself rounded down, 3,990.
    const limit = rothIraPhasedOutLimit(7_500, single(160_001))
    expect(limit).toBe(4_000)
    expect(limit).not.toBe(3_999.5)
    expect(limit).not.toBe(3_990)
  })

  it('reduces a catch-up-inclusive base and rounds its reduction', () => {
    // Single, age 50 or older: base 7,500 + 1,100 = 8,600; MAGI 163,000.
    //   reduction = 8,600 x 10,000 / 15,000 = 5,733.33 -> 5,730
    //   limit = 8,600 - 5,730 = 2,870
    // Rejected: no rounding 2,866.67; base without the catch-up 7,500 - 5,000
    // = 2,500.
    expect(rothIraPhasedOutLimit(8_600, single(163_000))).toBe(2_870)
  })

  it('does not reduce a limit left above zero below 200 dollars', () => {
    // Single, MAGI 167,800: excess 14,800.
    //   reduction = 7,500 x 14,800 / 15,000 = 7,400; 7,500 - 7,400 = 100
    //   219(g)(2)(B): above zero, so raised to 200. Rejected: 100.
    expect(rothIraPhasedOutLimit(7_500, single(167_800))).toBe(200)
  })

  it('uses the 10,000 dollar band and the joint amount on a joint return', () => {
    // Joint, MAGI 247,000: excess over 242,000 = 5,000.
    //   reduction = 7,500 x 5,000 / 10,000 = 3,750; limit 3,750.
    // Rejected: the 15,000 band, 7,500 - 2,500 = 5,000; the single amount,
    // MAGI far above 168,000, zero.
    const joint = rothIraIncomeLimitYear({
      filingStatus: 'marriedFilingJointly', modifiedAgi: 247_000, pack: pack2026, limitGrowth: 1,
    })
    expect(joint).toEqual({ modifiedAgi: 247_000, applicableDollarAmount: 242_000, phaseOutRange: 10_000 })
    expect(rothIraPhasedOutLimit(7_500, joint)).toBe(3_750)
  })

  it('gives a qualifying surviving spouse the joint amount and band, as the IRS notice does', () => {
    // Notice 2025-67 gives the 408A(c)(3)(B)(ii)(I) amount "for married
    // taxpayers filing a joint return or for taxpayers filing as a qualifying
    // widow(er)" (not observed live; see the record). MAGI 247,000: excess
    // over 242,000 is 5,000; 7,500 x 5,000 / 10,000 = 3,750; limit 3,750.
    // Rejected (the literal "any other taxpayer" reading): 247,000 is above
    // 153,000 + 15,000, so zero.
    const qss = rothIraIncomeLimitYear({
      filingStatus: 'qualifyingSurvivingSpouse', modifiedAgi: 247_000, pack: pack2026, limitGrowth: 1,
    })
    expect(qss).toEqual({ modifiedAgi: 247_000, applicableDollarAmount: 242_000, phaseOutRange: 10_000 })
    expect(rothIraPhasedOutLimit(7_500, qss)).toBe(3_750)
  })

  it('rounds a reduction just under a 10 dollar multiple down, not up', () => {
    // Compensation 7,499.99 holds the base; single, MAGI 160,500.01: excess
    // 7,500.01.
    //   reduction = 7,499.99 x 7,500.01 / 15,000 = (7,500^2 - 0.0001) / 15,000
    //             = 3,749.9999999933..., rounded to the next lowest multiple
    //             of 10: 3,740
    //   limit = 7,499.99 - 3,740 = 3,759.99
    // Rejected (a tolerance that rounds a quotient this close to 3,750 up):
    // 7,499.99 - 3,750 = 3,749.99.
    const limit = rothIraPhasedOutLimit(7_499.99, single(160_500.01))
    expect(limit).toBeCloseTo(3_759.99, 9)
    expect(limit).not.toBeCloseTo(3_749.99, 9)
  })

  it('reduces a compensation-held base, not the dollar limit', () => {
    // Compensation 5,000 holds the 408A(c)(2)(A) amount to 5,000. Single,
    // MAGI 160,000: reduction = 5,000 x 7,000 / 15,000 = 2,333.33 -> 2,330;
    // limit 2,670. Rejected: phase the dollar limit (4,000) and then hold to
    // compensation, min(4,000, 5,000) = 4,000.
    expect(rothIraPhasedOutLimit(5_000, single(160_000))).toBe(2_670)
  })
})

// --------------------------------------------------------------------------
// Through simulatePlan: the ledger.
// --------------------------------------------------------------------------

let counter = 0
const testIds = (): string => `roth-income-limit-${++counter}`
const fixedNow = (): Date => new Date('2026-06-11T00:00:00.000Z')
const noTax = createFlatTaxCalculator(0)

/** One person born 1990 (36 in 2026: no catch-up), flat dollars, no growth. */
function soloPlan(): Plan {
  const plan = createEmptyPlan({ newId: testIds, now: fixedNow })
  plan.household.people[0] = {
    id: 'p1', name: 'Pat', dob: '1990-06-15', sex: 'average', retirementAge: 70,
    longevity: { planningAge: 95, source: 'manual' },
  }
  plan.assumptions.inflationPct = 0
  plan.assumptions.defaultReturnPct = 0
  return plan
}

function cash(balance: number): Account {
  return { type: 'cash', id: testIds(), name: 'Cash', ownerPersonId: null, annualReturnPct: null, balance, annualContribution: 0 }
}

function rothIra(contribution: number): Account {
  return {
    type: 'roth', id: testIds(), name: 'Roth IRA', ownerPersonId: 'p1', annualReturnPct: null,
    kind: 'ira', balance: 0, annualContribution: contribution,
  }
}

function traditionalIra(balance: number): Account {
  return {
    type: 'traditional', id: testIds(), name: 'IRA', ownerPersonId: 'p1', annualReturnPct: null,
    kind: 'ira', balance, annualContribution: 0,
  }
}

function run(plan: Plan, endYear = 2027) {
  const parsed = parsePlan(plan)
  if (!parsed.ok) throw new Error(parsed.issues.join('; '))
  return simulatePlan(parsed.plan, { startYear: 2026, taxCalculator: noTax, horizonEndYear: endYear })
}

const LIMIT_WARNING = 'Some contributions were reduced to stay within IRS annual limits.'

describe('simulatePlan: a Roth IRA contribution cut to the 408A(c)(3) limit', () => {
  it('cuts each year to the limit measured on the prior year\'s modified AGI', () => {
    // Wages 160,000 in 2026 and 2027; a 7,500 Roth IRA contribution each year;
    // the Plan enters 160,000 as its recent MAGI. No tax, growth or inflation.
    // 2026: prior-year MAGI is the entered 160,000; excess over 153,000 is
    //   7,000; reduction 7,500 x 7,000 / 15,000 = 3,500; limit 4,000.
    // 2027: prior-year MAGI is 2026's ledger AGI, wages 160,000 (the Roth
    //   contribution is not deductible, and nothing else is income); 2027's
    //   applicable dollar amount is 158,000 (Notice 2026-66, published, so not
    //   scaled), excess 2,000; reduction 7,500 x 2,000 / 15,000 = 1,000; limit
    //   6,500.
    // Rejected readings: no phase-out [7,500, 7,500]; the 2026 amount carried
    // into 2027 [4,000, 4,000].
    const plan = soloPlan()
    plan.assumptions.recentAnnualMagi = 160_000
    plan.incomes = [{ type: 'wages', id: testIds(), personId: 'p1', annualGross: 160_000, endAge: null, realGrowthPct: 0 }]
    const roth = rothIra(7_500)
    plan.accounts = [cash(0), roth]

    const result = run(plan)
    const [y2026, y2027] = [2026, 2027].map((year) => result.years.find((row) => row.year === year)!)

    expect(y2026!.magi).toBeCloseTo(160_000, 6)
    expect(y2026!.contributions).toBeCloseTo(4_000, 6)
    expect(y2027!.contributions).toBeCloseTo(6_500, 6)
    expect(y2026!.penalties).toBe(0)
    expect(y2027!.penalties).toBe(0)
    expect(y2026!.balances[roth.id]).toBeCloseTo(4_000, 6)
    expect(y2027!.balances[roth.id]).toBeCloseTo(10_500, 6)
    expect(result.warnings).toContain(LIMIT_WARNING)
  })

  it('leaves the year\'s Roth conversion out of the modified AGI next year reads', () => {
    // 2026: wages 150,000 and a manual 20,000 conversion of a traditional IRA
    //   with no basis. The ledger MAGI is 170,000; 408A(c)(3)(B)(i) leaves the
    //   20,000 out, so the Roth modified AGI is 150,000.
    // 2027 (wages 150,000): 150,000 is under 2027's 158,000, so the whole
    //   7,500 is allowed. Rejected (conversion counted): 170,000 - 158,000 =
    //   12,000; reduction 7,500 x 12,000 / 15,000 = 6,000; limit 1,500.
    // 2026 reads the entered recent MAGI of 150,000, under 153,000: 7,500.
    const plan = soloPlan()
    plan.assumptions.recentAnnualMagi = 150_000
    plan.incomes = [{ type: 'wages', id: testIds(), personId: 'p1', annualGross: 150_000, endAge: null, realGrowthPct: 0 }]
    plan.accounts = [cash(0), traditionalIra(20_000), rothIra(7_500)]
    plan.strategies.rothConversion = { mode: 'manual', conversions: [{ year: 2026, amount: 20_000 }] }

    const result = run(plan)
    const y2026 = result.years.find((row) => row.year === 2026)!
    const y2027 = result.years.find((row) => row.year === 2027)!

    expect(y2026.rothConversion).toBeCloseTo(20_000, 6)
    expect(y2026.magi).toBeCloseTo(170_000, 6)
    expect(y2026.contributions).toBeCloseTo(7_500, 6)
    expect(y2027.contributions).toBeCloseTo(7_500, 6)
    expect(y2027.contributions).not.toBeCloseTo(1_500, 6)
  })
  it('adds the deducted traditional IRA contribution back to the modified AGI next year reads', () => {
    // Wages 163,000 in 2026 and 2027; a 1,000 traditional IRA contribution
    // (first in Plan order) and a 6,500 Roth IRA request, the rest of the
    // 7,500 219(b)(5)(A) limit, each year. The Plan enters 150,000 as its
    // recent MAGI, under 2026's 153,000, so 2026 allows the whole 6,500.
    // 2026: the ledger deducts the traditional contribution, AGI 162,000.
    //   219(g)(3)(A)(ii), which 408A(c)(3)(B)(i) applies, computes modified
    //   AGI without that deduction: 163,000.
    // 2027: 163,000 - 158,000 = 5,000; reduction 7,500 x 5,000 / 15,000 =
    //   2,500; limit 5,000, under the 6,500 room: Roth 5,000.
    // Rejected (the deduction left in): 162,000 - 158,000 = 4,000; reduction
    // 7,500 x 4,000 / 15,000 = 2,000; Roth 5,500.
    const plan = soloPlan()
    plan.assumptions.recentAnnualMagi = 150_000
    plan.incomes = [{ type: 'wages', id: testIds(), personId: 'p1', annualGross: 163_000, endAge: null, realGrowthPct: 0 }]
    const traditional: Account = {
      type: 'traditional', id: testIds(), name: 'IRA', ownerPersonId: 'p1', annualReturnPct: null,
      kind: 'ira', balance: 0, annualContribution: 1_000,
    }
    const roth = rothIra(6_500)
    plan.accounts = [cash(0), traditional, roth]

    const result = run(plan)
    const y2026 = result.years.find((row) => row.year === 2026)!
    const y2027 = result.years.find((row) => row.year === 2027)!

    expect(y2026.magi).toBeCloseTo(162_000, 6)
    expect(y2026.balances[roth.id]).toBeCloseTo(6_500, 6)
    expect(y2027.balances[roth.id] - y2026.balances[roth.id]).toBeCloseTo(5_000, 6)
    expect(y2027.balances[roth.id] - y2026.balances[roth.id]).not.toBeCloseTo(5_500, 6)
    expect(y2027.balances[traditional.id]).toBeCloseTo(2_000, 6)
  })
})

// IRC 4973(a) and (f): the 6 percent excise falls on Roth contributions above
// the amount 408A(c)(2) and (c)(3) allow. Under decision
// D-ROTH-OVER-LIMIT-CUT-DOWN the ledger cuts a planned contribution to that
// amount, so the year ends with no excess and no excise on the modified AGI
// the limit reads.
// Worksheet: single, wages 400,000 in 2026 and 2027, recent MAGI 400,000, a
// planned 100 dollar Roth IRA contribution. Modified AGI 400,000 is above the
// top of the band (168,000 in 2026; 173,000 in 2027), so the limit is zero in
// both years.
//   cut-down reading: contribution 0, excess 0, excise 0, penalties 0.
//   rejected (contribute, then pay the excise): contribution 100, excess 100,
//   excise min(100, December 31 value 100) x 0.06 = 6 in 2026; in 2027 the
//   carried 100 plus the new 100 is 200, excise 12.
describeRule('irc-4973-a-b-f-ira-and-roth-excess-contribution-excise', {
  readings: {
    cutToTheLimitNoExcess: { contributions: [0, 0], penalties: [0, 0] },
    contributeAndPayTheExcise: { contributions: [100, 100], penalties: [6, 12] },
  },
  accepted: 'cutToTheLimitNoExcess',
  note: 'a Roth contribution above a zero 408A(c)(3) limit',
}, ({ accepted, readings }) => {
  it('cuts the contribution to zero and prices no excise', () => {
    const plan = soloPlan()
    plan.assumptions.recentAnnualMagi = 400_000
    plan.incomes = [{ type: 'wages', id: testIds(), personId: 'p1', annualGross: 400_000, endAge: null, realGrowthPct: 0 }]
    plan.accounts = [cash(0), rothIra(100)]

    const result = run(plan)
    const years = [2026, 2027].map((year) => result.years.find((row) => row.year === year)!)

    expect(years.map((row) => row.contributions)).toEqual(accepted.contributions)
    expect(years.map((row) => row.penalties)).toEqual(accepted.penalties)
    expect(years.map((row) => row.contributions)).not.toEqual(readings.contributeAndPayTheExcise.contributions)
  })
})
