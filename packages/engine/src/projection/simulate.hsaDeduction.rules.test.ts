import { expect, it } from 'vitest'
import { singlePersonPlan, validatePlan } from '../testing/planFixtures.js'
import { computeStateTaxYearResult, createStateTaxCalculator } from '../tax/stateTax.js'
import { simulatePlan } from './simulate.js'

// Independent worksheets: DOCS/domain/state-tax-research/{NJ,CA}.md,
// NJ N.J.S.A.54A:3-1 exemption and 2026 single schedule in year2026.ts;
// CA 2026 single schedule/standard deduction in year2026.ts (FTB indexed pack).
// NJ: 100000 - 1000 = 99000; 280 + 262.50 + 175 + 1933.75 +
// 24000*.0637 = 4180.05. Missing facts: 94600 => 3899.77.
// CA: 100000 - 5706 = 94294; 110.79 + 303.70 + 607.52 + 965.40 +
// 1214.56 + 21570*.093 = 5207.98. Missing facts: 89894 => 4798.78.
// The employee deduction is separate from employer amounts (zero here).
for (const state of ['NJ', 'CA']) {
  for (const [name, modeled, asserted] of [
    ['modeled-only, incomplete evidence', 4400, undefined],
    ['modeled-only, complete other evidence', 4400, null],
    ['asserted-only', 0, 4400],
    ['both agreeing', 4400, 4400],
    ['mismatch', 4400, 2200],
    ['no-HSA control', 0, 0],
  ] as const) {
    it(`${state} reconciles ${name} through the projection and state calculator`, () => {
      const plan = singlePersonPlan({ state, dob: '1981-01-01', planningAge: 60 })
      plan.incomes = [{ type: 'wages', id: 'wages', personId: 'p1', annualGross: 100000, endAge: null, realGrowthPct: 0 }]
      plan.accounts = [{ type: 'hsa', id: 'hsa', name: 'HSA', ownerPersonId: 'p1', balance: 10000, annualReturnPct: 0, annualContribution: modeled }]
      if (asserted !== undefined) plan.stateTaxFacts.hsaYearEvidence = [{
        state, taxYear: 2026, accountId: 'hsa', ownerPersonId: 'p1',
        ...(asserted === null ? {} : { federalHsaDeduction: asserted }), employerContributionExcludedFederally: 0,
        employerContributionAlreadyInStateWages: 0, interest: 0, dividends: 0,
        realizedGains: 0, unrealizedAppreciation: 0, qualifiedCashWithdrawals: 0,
        nonqualifiedDistributionFederalAmount: 0, stateBasisBeforeYear: 0,
        annualActivityComplete: true, provenance: { source: 'worksheet', asOf: '2026-12-31' },
      }]
      const result = simulatePlan(validatePlan(plan), { startYear: 2026, horizonEndYear: 2026, taxCalculator: createStateTaxCalculator() })
      const input = result.years[0]!.acceptedTaxInput!
      expect(input.ordinaryIncome).toBe(100000 - modeled)
      const tax = computeStateTaxYearResult(input, { hsaAccounts: input.stateHsaAccountYearFacts })
      expect(result.years[0]!.tax).toBeCloseTo(tax.totalTax, 2)
      const incomplete = asserted === undefined
      expect(tax.taxableIncome, JSON.stringify(tax)).toBe(state === 'NJ' ? (incomplete ? 94600 : 99000) : (incomplete ? 89894 : 94294))
      expect(tax.totalTax).toBeCloseTo(state === 'NJ' ? (incomplete ? 3899.77 : 4180.05) : (incomplete ? 4798.78 : 5207.98), 2)
      if (incomplete) expect(tax.status).toBe('incomplete')
      if (asserted !== undefined) {
        expect(input.stateHsaAccountYearFacts![0]!.federalHsaDeduction).toEqual({ known: true, amount: modeled })
        expect(tax.warnings.some(w => w.code === 'state-hsa-deduction-mismatch')).toBe(asserted !== null && asserted !== modeled)
      }
    })
  }
}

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
