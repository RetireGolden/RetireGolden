import { describe, expect, it } from 'vitest'
import { singlePersonPlan, cashAccount, validatePlan } from '../testing/planFixtures.js'
import type { Account } from '../model/plan.js'
import { HECM_MODELED_DEBT_TIMING_ISSUE } from './internal/hecmLineState.js'
import { simulatePlan } from './simulate.js'

const provenance = {
  source: 'HUD H4 closing and servicer monthly assessment worksheet',
  asOf: '2026-12-31',
}

function hudLedgerFromOpening(openingBalance: number, complete = true) {
  return Array.from({ length: complete ? 12 : 1 }, (_, index) => ({
    assessmentDate: `2026-${String(index + 1).padStart(2, '0')}-28`,
    outstandingBalanceBeforeMip: openingBalance * (1 + 0.005 / 12) ** index,
    provenance,
  }))
}

function hudProperty(overrides: {
  drawPolicy?: 'coordinated' | 'lastResort'
  growthRatePct?: number
  completeLedger?: boolean
  treatment?: 'disburseAtModeledClosing' | 'alreadyIncludedInStartingCash'
  expenses?: number
  cash?: number
  horizon?: number
} = {}) {
  const openingBalance = 129_982.5
  const hasTreatmentOverride = Object.prototype.hasOwnProperty.call(overrides, 'treatment')
  // An observed closing advance is represented by starting cash. Preserve
  // that control when the caller leaves treatment at its fixture default, but
  // keep an explicitly undefined treatment unknown so production validation
  // can refuse it rather than silently choosing a cash-ownership policy.
  const treatment = hasTreatmentOverride
    ? overrides.treatment
    : 'alreadyIncludedInStartingCash' as const
  const initialCash =
    overrides.cash ?? (treatment === 'alreadyIncludedInStartingCash' ? 100_000 : 0)
  const plan = singlePersonPlan({ dob: '1964-01-01', planningAge: 80 })
  plan.expenses.baseAnnual = overrides.expenses ?? 0
  plan.expenses.healthcare = {
    pre65MonthlyPremiumPerPerson: 0,
    applyAcaCredit: false,
    medicareExtrasMonthlyPerPerson: 0,
  }
  plan.assumptions.defaultReturnPct = 0
  plan.assumptions.inflationPct = 0
  const complete = overrides.completeLedger ?? true
  plan.accounts = [
    cashAccount('cash', initialCash),
    {
      id: 'home',
      name: 'Home',
      type: 'property',
      ownerPersonId: 'p1',
      annualReturnPct: 0,
      value: 2_000_000,
      primaryResidence: true,
      plannedSaleYear: null,
      expectedNetProceeds: null,
      hecm: {
        openYear: 2026,
        growthRatePct: overrides.growthRatePct ?? 0,
        drawPolicy: overrides.drawPolicy ?? 'lastResort',
        calculationMode: 'hudValidated',
        hudTransactionKind: 'ordinaryOrigination',
        caseAssignmentDate: '2026-01-01',
        closingDate: '2026-01-01',
        appraisedValue: 2_000_000,
        verifiedPrincipalLimitFactorPct: 50,
        principalLimitFactorProvenance: { ...provenance, kind: 'quoted' },
        otherClosingCosts: 5_000,
        closingDayBorrowerAdvance: 100_000,
        ...(treatment === undefined
          ? {}
          : { closingDayBorrowerAdvanceTreatment: treatment }),
        firstMipPeriodConvention: 'fullCalendarMonths',
        mipAssessmentLedgerEvidence: {
          completeThroughDate: '2026-12-31',
          noUnrepresentedTransactionsAfterLastAssessment: true,
          provenance,
        },
        outstandingBalanceAtMipAssessmentByMonth: hudLedgerFromOpening(
          openingBalance,
          complete,
        ),
      },
    } as Account,
  ]
  return validatePlan(plan)
}

function runPlan(overrides: Parameters<typeof hudProperty>[0] = {}) {
  const horizon = overrides.horizon ?? 2026
  return simulatePlan(hudProperty(overrides), {
    startYear: 2026,
    horizonEndYear: horizon,
    taxCalculator: { compute: () => 0 },
  })
}

describe('HUD HECM actual annual ledger', () => {
  it('posts the closing advance once and the complete compounded assessment balance', () => {
    const modeled = runPlan({ treatment: 'disburseAtModeledClosing' })
    const observed = runPlan({ treatment: 'alreadyIncludedInStartingCash' })
    expect(modeled.years[0]!.hecmLoanBalance).toBeCloseTo(129_982.5 * (1 + 0.005 / 12) ** 12, 6)
    expect(modeled.endingInvestable).toBe(100_000)
    expect(observed.endingInvestable).toBe(100_000)
    expect(modeled.years[0]!.hecmComputation?.status).toBe('complete')
  })

  it('publishes incomplete for missing assessments and unknown closing cash ownership', () => {
    expect(runPlan({ completeLedger: false }).years[0]!.hecmComputation?.status).toBe(
      'incomplete',
    )
    const refused = runPlan({ treatment: undefined })
    expect(refused.endingInvestable).toBe(0)
    expect(refused.years[0]!.hecmComputation?.status).toBe('incomplete')
  })
})

describe('HUD HECM modeled draw vs servicer ledger (r1-3/r1-4)', () => {
  const openingBalance = 129_982.5
  const observedAfterMip = openingBalance * (1 + 0.005 / 12) ** 12

  it('preserves a backstop draw through complete servicer replacement (r1-3)', () => {
    const draw = 10_000
    const growth = 1.065
    const result = runPlan({
      cash: 0,
      expenses: draw,
      growthRatePct: (growth - 1) * 100,
      treatment: 'alreadyIncludedInStartingCash',
    })
    const year = result.years[0]!
    // The annual growth multiplier conserves the modeled draw as an all-in
    // planning estimate, but the fixture has no draw date; complete observed
    // servicing evidence therefore cannot certify the whole HUD balance.
    expect(year.hecmDraw).toBeCloseTo(draw, 2)
    expect(year.hecmLoanBalance).toBeCloseTo(observedAfterMip + draw * growth, 4)
    expect(year.hecmComputation?.status).toBe('incomplete')
    expect(year.hecmComputation?.issues).toContain(HECM_MODELED_DEBT_TIMING_ISSUE)
  })

  it('preserves a coordinated draw while disclosing missing year-two timing evidence (r1-3)', () => {
    const growth = 1.065
    const plan = hudProperty({
      drawPolicy: 'coordinated',
      growthRatePct: (growth - 1) * 100,
      horizon: 2027,
      treatment: 'alreadyIncludedInStartingCash',
      expenses: 40_000,
    })
    plan.accounts.unshift({
      type: 'taxable',
      id: 'brokerage',
      name: 'Brokerage',
      ownerPersonId: null,
      annualReturnPct: null,
      balance: 500_000,
      costBasis: 500_000,
      annualContribution: 0,
    })
    plan.assumptions.defaultReturnPct = -10
    const result = simulatePlan(plan, {
      startYear: 2026,
      horizonEndYear: 2027,
      taxCalculator: { compute: () => 0 },
    })
    const year = result.years.find((candidate) => candidate.year === 2027)!
    expect(year.hecmDraw).toBeGreaterThan(0)
    expect(year.hecmLoanBalance).toBeGreaterThan(observedAfterMip * growth)
    expect(year.hecmComputation?.status).toBe('incomplete')
    expect(year.hecmComputation?.issues).toContain(
      'The assessment ledger is not verified complete through year end.',
    )
    expect(year.hecmComputation?.issues).toContain(HECM_MODELED_DEBT_TIMING_ISSUE)
  })

  it('discloses growthRatePct estimate for a partial ledger without freezing debt (r1-4)', () => {
    const growth = 1.065
    const result = runPlan({
      completeLedger: false,
      growthRatePct: (growth - 1) * 100,
      treatment: 'alreadyIncludedInStartingCash',
    })
    const year = result.years[0]!
    expect(year.hecmComputation?.status).toBe('incomplete')
    expect(year.hecmLoanBalance).toBeCloseTo(openingBalance * growth, 2)
  })

  it('carries modeled debt forward so year-two debt exceeds observed-only growth', () => {
    const draw = 10_000
    const growth = 1.065
    const result = runPlan({
      cash: 0,
      expenses: draw,
      growthRatePct: (growth - 1) * 100,
      horizon: 2027,
      treatment: 'alreadyIncludedInStartingCash',
    })
    const yearOneDebt = observedAfterMip + draw * growth
    expect(result.years[0]!.hecmLoanBalance).toBeCloseTo(yearOneDebt, 4)
    expect(result.years[1]!.hecmLoanBalance).toBeGreaterThan(result.years[0]!.hecmLoanBalance)
    expect(result.years[1]!.hecmLoanBalance).toBeGreaterThan(observedAfterMip * growth)
    // Carrying the modeled component is intentional; its missing draw/accrual
    // timing remains incomplete on the following year as well.
    expect(result.years[1]!.hecmComputation?.status).toBe('incomplete')
    expect(result.years[1]!.hecmComputation?.issues).toContain(HECM_MODELED_DEBT_TIMING_ISSUE)
  })

  it('keeps exact ledger totals when there is no modeled draw', () => {
    const result = runPlan({ growthRatePct: 0, treatment: 'alreadyIncludedInStartingCash' })
    expect(result.years[0]!.hecmLoanBalance).toBeCloseTo(129_982.5 * (1 + 0.005 / 12) ** 12, 6)
    expect(result.years[0]!.hecmDraw).toBe(0)
  })
})

describe('HUD HECM case-assignment year selects the published ceiling (FHA INFO 2026-29)', () => {
  // A HUD-validated ordinary origination opened in its case-assignment year:
  // appraisal $1,400,000, quoted PLF 50%, no financed costs, no closing-day
  // advance, no growth, no servicer ledger, and enough cash that the line is
  // never drawn. Opening debt is the initial MIP alone (ML 2017-12: 2% of MCA):
  //   2026 (ML 2025-22, MCA $1,249,125): 1,249,125 × 2% = 24,982.50
  //   2027 (FHA INFO 2026-29, MCA $1,283,100): 1,283,100 × 2% = 25,662
  //   2028: no HUD publication, so the opening is refused.
  // The case-assignment year selects the ceiling, not the closing or the
  // simulation year, so a case assigned on December 31 that closes on January
  // 1 reads the earlier year's ceiling.
  function caseYearPlan(caseAssignmentDate: string, closingDate: string) {
    const openYear = Number(closingDate.slice(0, 4))
    const plan = singlePersonPlan({ dob: '1955-01-01', planningAge: 90 })
    plan.expenses.baseAnnual = 0
    plan.expenses.healthcare = {
      pre65MonthlyPremiumPerPerson: 0,
      applyAcaCredit: false,
      medicareExtrasMonthlyPerPerson: 0,
    }
    plan.assumptions.defaultReturnPct = 0
    plan.assumptions.inflationPct = 0
    plan.accounts = [
      cashAccount('cash', 50_000),
      {
        id: 'home',
        name: 'Home',
        type: 'property',
        ownerPersonId: 'p1',
        annualReturnPct: 0,
        value: 1_400_000,
        primaryResidence: true,
        plannedSaleYear: null,
        expectedNetProceeds: null,
        hecm: {
          openYear,
          growthRatePct: 0,
          drawPolicy: 'lastResort',
          calculationMode: 'hudValidated',
          hudTransactionKind: 'ordinaryOrigination',
          caseAssignmentDate,
          closingDate,
          appraisedValue: 1_400_000,
          verifiedPrincipalLimitFactorPct: 50,
          principalLimitFactorProvenance: { ...provenance, kind: 'quoted' },
          otherClosingCosts: 0,
          closingDayBorrowerAdvance: 0,
        },
      } as Account,
    ]
    return validatePlan(plan)
  }
  const refusal = (caseYear: number) =>
    `HECM HUD-validated opening for home refused: unpublished or stand-in case-year MCA/MIP parameters for ${caseYear}.`
  function run(caseYear: number, caseAssignmentDate = `${caseYear}-01-01`, closingDate = `${caseYear}-01-01`) {
    const openYear = Number(closingDate.slice(0, 4))
    const result = simulatePlan(caseYearPlan(caseAssignmentDate, closingDate), {
      startYear: openYear,
      horizonEndYear: openYear,
      taxCalculator: { compute: () => 0 },
    })
    return result.years[0]!
  }

  it('opens a 2027 case at the $1,283,100 ceiling', () => {
    const year = run(2027)
    expect(year.hecmDraw).toBe(0)
    expect(year.hecmLoanBalance).toBeCloseTo(25_662, 6)
    expect(year.hecmComputation?.issues ?? []).not.toContain(refusal(2027))
  })

  it('keeps a 2026 case at the $1,249,125 ceiling', () => {
    const year = run(2026)
    expect(year.hecmDraw).toBe(0)
    expect(year.hecmLoanBalance).toBeCloseTo(24_982.5, 6)
  })

  it('reads a case assigned in 2026 and closed in 2027 at the 2026 ceiling', () => {
    // Case 2026-12-31 (ML 2025-22): 1,249,125 × 2% = 24,982.50, not the
    // 2027 closing year's 1,283,100 × 2% = 25,662.
    const year = run(2026, '2026-12-31', '2027-01-01')
    expect(year.year).toBe(2027)
    expect(year.hecmDraw).toBe(0)
    expect(year.hecmLoanBalance).toBeCloseTo(24_982.5, 6)
  })

  it('opens a case assigned in 2027 and closed in 2028 at the 2027 ceiling', () => {
    // Case 2027-12-31 (FHA INFO 2026-29): 1,283,100 × 2% = 25,662. The
    // unpublished 2028 closing year does not refuse it.
    const year = run(2027, '2027-12-31', '2028-01-01')
    expect(year.year).toBe(2028)
    expect(year.hecmDraw).toBe(0)
    expect(year.hecmLoanBalance).toBeCloseTo(25_662, 6)
    expect(year.hecmComputation?.issues ?? []).not.toContain(refusal(2028))
  })

  it('still refuses a 2028 case, which HUD has not published', () => {
    const year = run(2028)
    expect(year.hecmLoanBalance).toBe(0)
    expect(year.hecmComputation?.status).toBe('incomplete')
    expect(year.hecmComputation?.issues).toContain(refusal(2028))
  })
})
