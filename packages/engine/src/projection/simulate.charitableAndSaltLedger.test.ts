/**
 * Annual-ledger oracles for the §170(p) nonitemizer charitable deduction and
 * the §164(b)(7)(B) high-MAGI SALT phasedown, driven through `simulatePlan`
 * rather than `computeFederalTax`, so a regression that drops the charitable
 * or SALT figure from the projection's rebuilt tax inputs fails here even
 * though the calculator fixtures stay green.
 *
 * Both plans: one person born 1966 (60 in 2026, no senior deduction, no RMD),
 * filing single, a flat annual ordinary pension (the only income), $10,000 of
 * spending from cash, zero inflation and returns, federal tax only. The
 * year's `tax` is then the federal liability alone.
 */
import { expect, it } from 'vitest'

import type { Plan } from '../model/plan.js'
import { describeRule } from '../rules/describeRule.js'
import { createFederalTaxCalculator } from '../tax/federalTax.js'
import { simulatePlan } from './simulate.js'
import { basePlan, cash, testIds, validate } from './simulate.test-support.js'

function plan(pension: number, itemized: NonNullable<Plan['strategies']['itemizedDeductions']>): Plan {
  const p = basePlan()
  p.household.filingStatus = 'single'
  p.expenses.baseAnnual = 10_000
  p.incomes = [
    { type: 'recurring', id: testIds(), label: 'Pension', annualAmount: pension, startYear: 2026, endYear: null, inflationAdjusted: false, taxTreatment: 'ordinary' },
  ]
  p.accounts = [cash(50_000)]
  p.strategies.itemizedDeductions = itemized
  return validate(p)
}

function year2026(p: Plan) {
  const result = simulatePlan(p, { startYear: 2026, taxCalculator: createFederalTaxCalculator() })
  return result.years.find((y) => y.year === 2026)!
}

// Hand worksheet, 2026 single (Rev. Proc. 2025-32 brackets: 10% to $12,400,
// 12% to $50,400, 22% to $105,700), IRC 63(b)(4) and 170(p):
//   AGI $100,000 (pension). Itemized: $5,000 SALT + ($3,000 - 0.5% x
//   $100,000) = $7,500 < $16,100 + $1,000, so no election.
//   170(p) = min($3,000, $1,000, 60% x $100,000) = $1,000.
//   Taxable income = $100,000 - $16,100 - $1,000 = $82,900.
//   Tax = $1,240 + 12% x $38,000 ($4,560) + 22% x $32,500 ($7,150) = $12,950.
//   Rejected reading (allowance discarded): taxable $83,900, tax $13,170.
describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
  readings: { statute: 12_950, rejectedAllowanceDiscarded: 13_170 },
  accepted: 'statute',
  note: 'through simulatePlan: the annual ledger takes the allowance',
}, ({ accepted, readings }) => {
  it('prices the year with the capped allowance beside the standard deduction', () => {
    const y = year2026(plan(100_000, { stateAndLocalTaxes: 5_000, mortgageInterest: 0, charitable: 3_000 }))
    expect(y.advisoryFederalTax?.detail.section170pDeduction).toBe(1_000)
    expect(y.advisoryFederalTax?.detail.taxableIncome).toBe(82_900)
    expect(y.tax).toBeCloseTo(accepted, 6)
    expect(Math.abs(y.tax - readings.rejectedAllowanceDiscarded)).toBeGreaterThan(1)
  })
})

// Hand worksheet, 2026 single, IRC 164(b)(7)(A)(ii) and (B)(i)-(iv):
//   AGI = MAGI = $600,000 (pension). Excess over $505,000 is $95,000;
//   30% x $95,000 = $28,500; limitation $40,400 - $28,500 = $11,900.
//   Itemized: $11,900 + $30,000 mortgage interest = $41,900 (section 68 starts
//   at $640,600, so no reduction). Taxable income $600,000 - $41,900 =
//   $558,100. Tax: $1,240 + $4,560 + 22% x $55,300 ($12,166) + 24% x $96,075
//   ($23,058) + 32% x $54,450 ($17,424) + 35% x $301,875 ($105,656.25)
//   = $164,104.25. AMT does not bind (AMTI $570,000 less the phased exemption,
//   at 26/28%, stays under the regular tax); no investment income, so no NIIT.
//   Rejected reading (scheduled $40,400 kept): itemized $70,400, taxable
//   $529,600, tax $164,104.25 - 35% x $28,500 = $154,129.25.
describeRule('irc-164-b-7-B-magi-phasedown', {
  readings: { statute: 164_104.25, rejectedScheduledCapKept: 154_129.25 },
  accepted: 'statute',
  note: 'through simulatePlan: the annual ledger reduces the SALT limitation',
}, ({ accepted, readings }) => {
  it('prices the year with the phased-down SALT limitation', () => {
    const y = year2026(plan(600_000, { stateAndLocalTaxes: 100_000, mortgageInterest: 30_000, charitable: 0 }))
    expect(y.advisoryFederalTax?.detail.deduction).toBeCloseTo(41_900, 6)
    expect(y.amt).toBe(0)
    expect(y.tax).toBeCloseTo(accepted, 6)
    expect(Math.abs(y.tax - readings.rejectedScheduledCapKept)).toBeGreaterThan(1)
  })
})
