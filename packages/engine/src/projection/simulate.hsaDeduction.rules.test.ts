import { describe, expect, it } from 'vitest'
import type { Account, Plan } from '../model/plan.js'
import { describeRule } from '../rules/describeRule.js'
import { cashAccount, singlePersonPlan, traditionalAccount, validatePlan } from '../testing/planFixtures.js'
import { computeStateTaxYearResult, createStateTaxCalculator } from '../tax/stateTax.js'
import { knownMoney, unknownMoney } from '../tax/stateRetirementFacts.js'
import type { StateHsaAccountYearFacts } from '../tax/stateRetirementFacts.js'
import type { TaxYearInput } from './internal/types/tax.js'
import { simulatePlan } from './simulate.js'

// Independent worksheets: DOCS/domain/state-tax-research/{NJ,CA}.md,
// NJ N.J.S.A.54A:3-1 exemption and 2026 single schedule in year2026.ts;
// CA 2026 single schedule/standard deduction in year2026.ts (FTB indexed pack).
// NJ: 100000 - 1000 = 99000; 280 + 262.50 + 175 + 1933.75 +
// 24000*.0637 = 4180.05. Missing facts: 94600 => 3899.77.
// CA: 100000 - 5706 = 94294; 110.79 + 303.70 + 607.52 + 965.40 +
// 1214.56 + 21570*.093 = 5207.98. Missing facts: 89894 => 4798.78.
// The employee deduction is separate from employer amounts (zero here).

type Asserted = number | null | undefined

function hsa(id: string, balance: number, annualContribution: number): Account {
  return { type: 'hsa', id, name: 'HSA', ownerPersonId: 'p1', balance, annualReturnPct: 0, annualContribution }
}

/** Complete annual evidence; `null` omits only the asserted deduction. */
function evidence(state: string, asserted: number | null, accountId = 'hsa') {
  return {
    state, taxYear: 2026, accountId, ownerPersonId: 'p1',
    ...(asserted === null ? {} : { federalHsaDeduction: asserted }), employerContributionExcludedFederally: 0,
    employerContributionAlreadyInStateWages: 0, interest: 0, dividends: 0,
    realizedGains: 0, unrealizedAppreciation: 0, qualifiedCashWithdrawals: 0,
    nonqualifiedDistributionFederalAmount: 0, stateBasisBeforeYear: 0,
    annualActivityComplete: true, provenance: { source: 'worksheet' as const, asOf: '2026-12-31' },
  }
}

function wagePlan(state: string, wages: number, accounts: Account[], asserted: Asserted): Plan {
  const plan = singlePersonPlan({ state, dob: '1981-01-01', planningAge: 60 })
  plan.incomes = wages === 0 ? [] : [{ type: 'wages', id: 'wages', personId: 'p1', annualGross: wages, endAge: null, realGrowthPct: 0 }]
  plan.accounts = accounts
  if (asserted !== undefined) plan.stateTaxFacts.hsaYearEvidence = [evidence(state, asserted)]
  return validatePlan(plan)
}

function priced(plan: Plan) {
  const result = simulatePlan(plan, { startYear: 2026, horizonEndYear: 2026, taxCalculator: createStateTaxCalculator() })
  const input = result.years[0]!.acceptedTaxInput!
  const tax = computeStateTaxYearResult(input, { hsaAccounts: input.stateHsaAccountYearFacts })
  expect(result.years[0]!.tax).toBeCloseTo(tax.totalTax, 2)
  return { input, tax, mismatch: tax.warnings.filter(w => w.code === 'state-hsa-deduction-mismatch') }
}

function reconcile(state: 'NJ' | 'CA', modeled: number, asserted: Asserted) {
  const { input, tax, mismatch } = priced(wagePlan(state, 100000, [hsa('hsa', 10000, modeled)], asserted))
  expect(input.ordinaryIncome).toBe(100000 - modeled)
  const incomplete = asserted === undefined
  expect(tax.totalTax).toBeCloseTo(state === 'NJ' ? (incomplete ? 3899.77 : 4180.05) : (incomplete ? 4798.78 : 5207.98), 2)
  if (incomplete) expect(tax.status).toBe('incomplete')
  if (asserted !== undefined) {
    expect(input.stateHsaAccountYearFacts![0]!.federalHsaDeduction).toEqual({ known: true, amount: modeled })
    expect(mismatch.length).toBe(asserted !== null && asserted !== modeled ? 1 : 0)
  }
  return tax.taxableIncome
}

describeRule('nj-hsa-state-basis-nonconformity', {
  readings: { addBackNettedDeduction: 99000, keepFederalDeduction: 94600 },
  accepted: 'addBackNettedDeduction',
  note: 'modeled employee deduction through simulatePlan',
}, ({ accepted }) => {
  it('NJ restores a modeled deduction with complete other evidence', () => {
    expect(reconcile('NJ', 4400, null)).toBe(accepted)
  })
  it('NJ restores a modeled deduction its assertion agrees with', () => {
    expect(reconcile('NJ', 4400, 4400)).toBe(accepted)
  })
  it('NJ restores the modeled deduction over a conflicting assertion', () => {
    expect(reconcile('NJ', 4400, 2200)).toBe(accepted)
  })
})

describeRule('state-hsa-evidence-runtime-merge-and-completeness', {
  readings: { runtimeZeroWins: 94294, assertedWins: 98694 },
  accepted: 'runtimeZeroWins',
  note: 'CA asserted-only deduction through simulatePlan',
}, ({ accepted }) => {
  it('CA prices the netted zero, not an unmodeled asserted deduction', () => {
    expect(reconcile('CA', 0, 4400)).toBe(accepted)
  })
  it('NJ prices the netted zero, not an unmodeled asserted deduction', () => {
    expect(reconcile('NJ', 0, 4400)).toBe(99000)
  })
  it('CA keeps a modeled addback with complete other evidence', () => {
    expect(reconcile('CA', 4400, null)).toBe(accepted)
  })
  it('CA keeps a modeled addback its assertion agrees with', () => {
    expect(reconcile('CA', 4400, 4400)).toBe(accepted)
  })
  it('CA keeps the modeled addback over a conflicting assertion', () => {
    expect(reconcile('CA', 4400, 2200)).toBe(accepted)
  })
})

describe('HSA deduction controls', () => {
  for (const state of ['NJ', 'CA'] as const) {
    it(`${state} keeps missing annual evidence incomplete`, () => {
      expect(reconcile(state, 4400, undefined)).toBe(state === 'NJ' ? 94600 : 89894)
    })
    it(`${state} zero-deduction HSA control`, () => {
      expect(reconcile(state, 0, 0)).toBe(state === 'NJ' ? 99000 : 94294)
    })
    it(`${state} plan with no HSA account is a known-empty collection`, () => {
      const { input, tax } = priced(wagePlan(state, 100000, [], undefined))
      expect(input.stateHsaAccountYearFacts).toEqual([])
      expect(tax.warnings.some(w => w.code.includes('hsa'))).toBe(false)
      expect(tax.taxableIncome).toBe(state === 'NJ' ? 99000 : 94294)
      expect(tax.totalTax).toBeCloseTo(state === 'NJ' ? 4180.05 : 5207.98, 2)
    })
  }
})

// Ordinary income is floored at zero before pricing, so a contribution larger
// than the income it nets is not all netted. NJ.md: no IRC 223 deduction, so
// NJ income is the $3,000 of wages. Worksheet: signed ordinary 3000 - 4400 =
// -1400, priced as 0; netted deduction max(0, -1400 + 4400) - max(0, -1400)
// = 3000; NJ taxable 0 + 3000 - 1000 exemption = 2000. Adding back the whole
// $4,400 gives 3400; adding back nothing gives 0.
describeRule('nj-hsa-state-basis-nonconformity', {
  readings: { nettedOnly: 2000, wholeContribution: 3400, noAddback: 0 },
  accepted: 'nettedOnly',
  note: 'contribution beyond floored ordinary income',
}, ({ accepted }) => {
  it('adds back only the part of a $4,400 contribution that $3,000 of wages absorbed', () => {
    const { input, tax } = priced(wagePlan('NJ', 3000, [cashAccount('cash', 50000), hsa('hsa', 10000, 4400)], 4400))
    expect(input.ordinaryIncome).toBe(0)
    expect(input.stateHsaAccountYearFacts![0]!.federalHsaDeduction).toEqual({ known: true, amount: 3000 })
    expect(tax.taxableIncome).toBe(accepted)
  })
})

// Two compatible physical rows of one HSA are one logical account; each
// contributes $2,200, so $4,400 is netted from ordinary income and NJ adds
// back all of it: 100000 - 4400 + 4400 - 1000 = 99000. Reading only the
// last physical row adds back 2200: 96800.
describeRule('nj-hsa-state-basis-nonconformity', {
  readings: { summedRows: 99000, lastRowOnly: 96800 },
  accepted: 'summedRows',
  note: 'duplicate physical HSA rows',
}, ({ accepted }) => {
  it('adds back the deduction netted by both physical rows of one HSA', () => {
    const { input, tax } = priced(wagePlan('NJ', 100000, [hsa('hsa', 10000, 2200), hsa('hsa', 10000, 2200)], null))
    expect(input.ordinaryIncome).toBe(95600)
    expect(input.stateHsaAccountYearFacts).toHaveLength(1)
    expect(tax.taxableIncome).toBe(accepted)
  })
})

// A $100.10 contribution to a $100,000 HSA is measured as a balance delta,
// which carries float residue (100100.1 - 100000 !== 100.1). An agreeing
// $100.10 assertion is not a conflict: zero mismatch warnings, not one.
describeRule('state-hsa-evidence-runtime-merge-and-completeness', {
  readings: { halfCentAgreement: 0, exactFloatComparison: 1 },
  accepted: 'halfCentAgreement',
  note: 'cents contribution agreeing with its assertion',
}, ({ accepted }) => {
  it('does not report float residue as a deduction mismatch', () => {
    const { input, mismatch } = priced(wagePlan('NJ', 100000, [hsa('hsa', 100000, 100.1)], 100.1))
    const deduction = input.stateHsaAccountYearFacts![0]!.federalHsaDeduction
    expect(deduction.known && Math.abs(deduction.amount - 100.1)).toBeLessThan(1e-6)
    expect(mismatch.length).toBe(accepted)
  })
})

describe('HSA deduction mismatch and unknown deduction status', () => {
  const row = (deduction: StateHsaAccountYearFacts['federalHsaDeduction'], asserted?: number): StateHsaAccountYearFacts => ({
    accountId: 'hsa', ownerPersonId: 'p1', federalHsaDeduction: deduction,
    ...(asserted === undefined ? {} : { assertedFederalHsaDeduction: asserted }),
    employerContributionExcludedFederally: knownMoney(0), employerContributionAlreadyInStateWages: knownMoney(0),
    interest: knownMoney(0), dividends: knownMoney(0), realizedGains: knownMoney(0),
    unrealizedAppreciation: knownMoney(0), qualifiedCashWithdrawals: knownMoney(0),
    nonqualifiedCashWithdrawals: knownMoney(0), nonqualifiedDistributionFederalAmount: knownMoney(0),
    stateBasisBeforeYear: knownMoney(0), annualActivityComplete: true,
  })
  const input: TaxYearInput = { year: 2026, state: 'NJ', filingStatus: 'single', ordinaryIncome: 95600,
    capitalGains: 0, ssBenefits: 0, peopleAged65Plus: 0, agesAlive: [45] }
  const nj = (facts: StateHsaAccountYearFacts) => computeStateTaxYearResult(input, { hsaAccounts: [facts], qcdEvents: [] })

  it('prices the runtime deduction but marks a conflicting assertion incomplete', () => {
    const agreeing = nj(row(knownMoney(4400)))
    const conflicting = nj(row(knownMoney(4400), 2200))
    expect(agreeing.status).toBe('complete')
    expect(conflicting.taxableIncome).toBe(agreeing.taxableIncome)
    expect(conflicting.taxableIncome).toBe(99000)
    expect(conflicting.status).toBe('incomplete')
    expect(conflicting.warnings.map(w => w.code)).toEqual(['state-hsa-deduction-mismatch'])
  })

  it('fails closed for an NJ row with no federal deduction', () => {
    const result = nj(row(unknownMoney()))
    expect(result.status).toBe('incomplete')
    expect(result.warnings.find(w => w.code === 'state-hsa-money-unknown')?.missingFacts).toEqual(['federalHsaDeduction'])
  })
})

// The aggregate conversion sizer prices conversion probes before funding.
// Those probes must carry the same netted deduction as the final year, not
// the asserted $2,200 (#882). Probes are the calls whose state distributions
// include the sizer's conversion-probe event.
it('prices aggregate Roth conversion probes with the modeled HSA deduction', () => {
  const roth: Account = { type: 'roth', kind: 'ira', id: 'roth', name: 'Roth', ownerPersonId: 'p1', balance: 0, annualReturnPct: 0, annualContribution: 0 }
  const plan = wagePlan('NJ', 100000, [cashAccount('cash', 5000), traditionalAccount('ira', 200000), roth, hsa('hsa', 10000, 4400)], 2200)
  plan.strategies.rothConversion = { mode: 'fillToTarget', target: 'topOfBracket', targetValue: 24, startYear: 2026, endYear: 2026 }
  plan.strategies.taxableSafetyNetFloor = 4000
  const calculator = createStateTaxCalculator()
  const probes: TaxYearInput[] = []
  simulatePlan(validatePlan(plan), { startYear: 2026, horizonEndYear: 2026, taxCalculator: { ...calculator, compute: (taxInput) => {
    if (taxInput.stateRetirementDistributions?.some(f => f.eventId?.startsWith('conversion-probe:'))) probes.push(taxInput)
    return calculator.compute(taxInput)
  } } })
  expect(probes.length).toBeGreaterThan(0)
  for (const probe of probes) {
    expect(probe.stateHsaAccountYearFacts?.[0]?.federalHsaDeduction).toEqual({ known: true, amount: 4400 })
    expect(probe.stateHsaAccountYearFacts?.[0]?.assertedFederalHsaDeduction).toBe(2200)
  }
})

it('NJ legacy facts add the employee deduction separately from employer wages', () => {
  // NJ.md: no employee deduction; excluded employer contributions are restored
  // only outside amounts already in state wages. 95600 + 4400 + (3000-1000)
  // - 1000 exemption = 101000. Single schedule: 2651.25 + 26000*.0637 = 4307.45.
  const result = computeStateTaxYearResult({ year: 2026, state: 'NJ', filingStatus: 'single',
    ordinaryIncome: 95600, capitalGains: 0, ssBenefits: 0, peopleAged65Plus: 0, agesAlive: [45] }, {
    hsaFacts: { federalHsaDeduction: 4400, employerContributionExcludedFederally: 3000,
      employerContributionAlreadyInStateWages: 1000, interest: 0, dividends: 0, realizedGains: 0,
      unrealizedAppreciation: 0, qualifiedCashWithdrawals: 0, stateBasisBeforeYear: 0,
      nonqualifiedDistributionFederalAmount: 0 },
  })
  expect(result.taxableIncome).toBe(101000)
  expect(result.totalTax).toBeCloseTo(4307.45, 2)
})
