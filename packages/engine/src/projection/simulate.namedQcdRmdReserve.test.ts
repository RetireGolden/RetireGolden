import { describe, expect, it } from 'vitest'

import { asAccountId, asActionId, asAllocationId, asPersonId } from '../actions/identity.js'
import { asPositiveUsdCents, asUsdCents } from '../actions/money.js'
import type { QualifiedCharitableDistributionRequest } from '../actions/contract.js'
import type { Account, Plan } from '../model/plan.js'
import {
  cashAccount,
  singlePersonPlan,
  traditionalAccount,
  validatePlan,
} from '../testing/planFixtures.js'
import { validateOwnedNonRothIraRuntimeSourceSeries } from '../internal/ownedNonRothIraRuntimeSourceSeries.js'
import { createFlatTaxCalculator } from '../testing/flatTax.js'
import { simulatePlan } from './simulate.js'
import type { YearResult } from './types.js'

/**
 * The named-QCD RMD reserve, on a hand worksheet.
 *
 * Authority: Treas. Reg. 1.408-8(g)(1) takes a qualified charitable
 * distribution into account in determining whether section 401(a)(9) is
 * satisfied; 1.408-8(b)(3) treats any amount distributed from the owner's IRAs
 * as a required distribution to the extent the year's total requirement is
 * not yet satisfied; IRC 408(d)(8)(A) excludes the gift from gross income.
 * So a gift scheduled for the year meets that much of the requirement, and
 * only the balance is paid in cash and taxed.
 *
 * Every requirement below is the prior December 31 balance over the Uniform
 * Lifetime Table divisor (Treas. Reg. 1.401(a)(9)-9(c)) the 2026 pack carries:
 * 24.6 at age 75 (`params/data/year2026.ts`). The donor is born 1951-03-01:
 * 75 in 2026, 70 and a half on 2021-09-01, applicable age 73. The household
 * has no other income and the tax calculator is flat zero, so MAGI is exactly
 * the year's taxable IRA cash distribution.
 *
 * The rejected reading in every case is the engine before the reserve: the
 * whole requirement paid in cash at phase rank 3 and the gift debited on top
 * at rank 6 (`treas-reg-1-408-8-g-projection-named-qcd-beyond-rmd`).
 */

const TAX_YEAR = 2026
const DOB = '1951-03-01'
const THRESHOLD_YEAR = 2021
const DIVISOR_AGE_75 = 24.6
const IRA_DOLLARS = 500_000
/** 500,000 / 24.6 = 20,325.203252... */
const R = IRA_DOLLARS / DIVISOR_AGE_75

function ira(id: string, balance: number, extra: Partial<Extract<Account, { type: 'traditional' }>> = {}) {
  const account = traditionalAccount(id, balance, 'p1', 'ira')
  if (account.type !== 'traditional') throw new Error('expected IRA')
  return { ...account, annualReturnPct: 0, ...extra }
}

function namedQcd(dollars: number, sourceAccountId = 'ira', year = TAX_YEAR): QualifiedCharitableDistributionRequest {
  const amount = asPositiveUsdCents(Math.round(dollars * 100))
  return {
    actionId: asActionId('qcd-action'),
    kind: 'qcd',
    year,
    executionDate: `${year}-08-01`,
    executionSequence: 1,
    requestedAmount: amount,
    provenance: { source: 'manual' },
    donorPersonId: asPersonId('p1'),
    allocation: {
      allocationId: asAllocationId('qcd-allocation'),
      sourceAccountId: asAccountId(sourceAccountId),
      requestedAmount: amount,
    },
    charity: {
      designationId: 'charity-1',
      name: 'Public charity',
      designationKind: 'eligiblePublicCharity',
      directFromCustodianAttested: true,
      eligibleOrganizationAttested: true,
      notDonorAdvisedFundOrSupportingOrganizationAttested: true,
      notSplitInterestEntityAttested: true,
      entireDistributionOtherwiseDeductibleAttested: true,
    },
  }
}

function donorPlan(options: {
  readonly id: string
  readonly requests: readonly QualifiedCharitableDistributionRequest[]
  readonly accounts?: readonly Account[]
  readonly dob?: string
  readonly thresholdYear?: number
}): Plan {
  const plan = singlePersonPlan({ dob: options.dob ?? DOB, planningAge: 95 })
  plan.id = options.id
  plan.accounts = [...(options.accounts ?? [ira('ira', IRA_DOLLARS), cashAccount('cash', 200_000)])]
  plan.strategies.qcdAnnual = 0
  plan.strategies.retirementActions = [...options.requests]
  const years: number[] = []
  for (let taxYear = options.thresholdYear ?? THRESHOLD_YEAR; taxYear <= TAX_YEAR + 1; taxYear += 1) {
    years.push(taxYear)
  }
  plan.retirementActionEligibilityFacts = {
    iraClassifications: plan.accounts
      .filter((account) => account.type === 'traditional' && account.kind === 'ira')
      .map((account) => ({
        sourceAccountId: account.id,
        subtype: 'traditional' as const,
        evidenceId: `classification-${account.id}`,
        provenance: { source: 'manual' as const },
      })),
    sepSimpleActivities: [],
    deductibleIraContributions: years.map((taxYear) => ({
      donorPersonId: 'p1',
      taxYear,
      amountCents: asUsdCents(0),
      evidenceId: `contribution-${taxYear}`,
      provenance: { source: 'manual', sourceId: `ledger-${taxYear}` },
    })),
  }
  return plan
}

function project(plan: Plan, endYear = TAX_YEAR): YearResult[] {
  return simulatePlan(validatePlan(plan), {
    startYear: TAX_YEAR,
    horizonEndYear: endYear,
    taxCalculator: createFlatTaxCalculator(0),
  }).years
}

function run(plan: Plan): YearResult {
  const year = project(plan)[0]
  if (year === undefined) throw new Error('missing tax year')
  return year
}

describe('a named gift below the requirement', () => {
  // Worksheet: R = 500,000 / 24.6 = 20,325.20; gift 20,000 <= R.
  //   reserve           = min(20,000, 20,325.20)    = 20,000.00
  //   cash distribution = 20,325.20 - 20,000         =    325.20
  //   ordinary income   = 325.20 (the gift is excluded, 408(d)(8)(A))
  //   IRA out           = 325.20 + 20,000            = 20,325.20 = R
  // Rejected (old engine): income 20,325.20; IRA out 20,325.20 + 20,000 = 40,325.20.
  const GIFT = 20_000
  const year = run(donorPlan({ id: 'reserve-below', requests: [namedQcd(GIFT)] }))

  it('pays only the unsatisfied balance in cash and taxes only that', () => {
    expect(R).toBeCloseTo(20_325.20, 2)
    expect(year.rmd).toBeCloseTo(R - GIFT, 6)
    expect(year.rmd).toBeCloseTo(325.20, 2)
    expect(year.magi).toBeCloseTo(R - GIFT, 6)
    expect(year.magi).not.toBeCloseTo(R, 2)
    expect(year.qcd).toBeCloseTo(GIFT, 6)
  })

  it('draws the IRA down by the requirement once', () => {
    expect(IRA_DOLLARS - year.balances.ira!).toBeCloseTo(R, 6)
    expect(IRA_DOLLARS - year.balances.ira!).not.toBeCloseTo(R + GIFT, 2)
  })

  it('publishes the satisfied amount and why', () => {
    const execution = year.qcdActionExecution
    expect(execution?.committed).toBe(true)
    if (execution?.committed !== true) return
    expect(execution.totalRmdSatisfiedAmount).toBe(2_000_000)
    expect(execution.evidence[0].rmdCoordination).toMatchObject({
      rmdRequiredAmount: 2_032_520,
      rmdRemainingBefore: 2_000_000,
      rmdSatisfiedAmount: 2_000_000,
      rmdRemainingAfter: 0,
      coordination: 'satisfiedFromTheRemainingRequirement',
    })
  })

  it('closes the owned-IRA runtime source series', () => {
    const plan = donorPlan({ id: 'reserve-below-series', requests: [namedQcd(GIFT)] })
    expect(validateOwnedNonRothIraRuntimeSourceSeries(
      validatePlan(plan), TAX_YEAR, project(plan),
    ).status).toBe('ownedNonRothIraRuntimeSourceSeriesComplete')
  })
})

describe('a named gift above the requirement', () => {
  // Worksheet: gift 30,000 > R = 20,325.20.
  //   reserve           = min(30,000, 20,325.20) = 20,325.20 (2,032,520 cents)
  //   cash distribution = 0; ordinary income from the IRA = 0
  //   IRA out           = the 30,000 gift; 30,000 - 20,325.20 = 9,674.80 of it
  //                       is a QCD beyond the requirement
  // Rejected (old engine): income 20,325.20; IRA out 20,325.20 + 30,000 = 50,325.20.
  const GIFT = 30_000
  const year = run(donorPlan({ id: 'reserve-above', requests: [namedQcd(GIFT)] }))

  it('pays no cash, taxes nothing, and moves only the gift', () => {
    expect(year.rmd).toBe(0)
    expect(year.magi).toBeCloseTo(0, 6)
    expect(year.magi).not.toBeCloseTo(R, 2)
    expect(year.qcd).toBeCloseTo(GIFT, 6)
    expect(IRA_DOLLARS - year.balances.ira!).toBeCloseTo(GIFT, 6)
    expect(IRA_DOLLARS - year.balances.ira!).not.toBeCloseTo(R + GIFT, 2)
  })

  it('reports the whole requirement satisfied by the gift', () => {
    const execution = year.qcdActionExecution
    expect(execution?.committed).toBe(true)
    if (execution?.committed !== true) return
    expect(execution.totalRmdSatisfiedAmount).toBe(2_032_520)
    expect(execution.evidence[0].rmdCoordination).toMatchObject({
      rmdRequiredAmount: 2_032_520,
      rmdRemainingBefore: 2_032_520,
      rmdSatisfiedAmount: 2_032_520,
      rmdRemainingAfter: 0,
      coordination: 'satisfiedFromTheRemainingRequirement',
    })
  })
})

describe('the reserve carries into the next year', () => {
  // Worksheet at a 5 percent return, credited on the balance left after the
  // year's distributions:
  //   2026 close = (500,000 - 20,325.20) x 1.05 = 503,658.54
  //   rejected   = (500,000 - 20,325.20 - 20,000) x 1.05 = 482,658.54
  //   difference = 20,000 x 1.05 = 21,000
  it('leaves the IRA higher by the gift plus its growth', () => {
    const years = project(donorPlan({
      id: 'reserve-next-year',
      accounts: [ira('ira', IRA_DOLLARS, { annualReturnPct: 5 }), cashAccount('cash', 200_000)],
      requests: [namedQcd(20_000)],
    }), TAX_YEAR + 1)
    const close2026 = (IRA_DOLLARS - R) * 1.05
    expect(close2026).toBeCloseTo(503_658.54, 2)
    expect(years[0]?.balances.ira).toBeCloseTo(close2026, 6)
    expect(years[0]?.balances.ira).not.toBeCloseTo((IRA_DOLLARS - R - 20_000) * 1.05, 0)
    // And the 2027 requirement is that higher balance over the age 76 divisor,
    // 23.7: 503,658.54 / 23.7 = 21,251.42, all of it cash with no gift.
    expect(years[1]?.rmd).toBeCloseTo(close2026 / 23.7, 6)
  })
})

describe('no reserve where the gift is not eligible', () => {
  it('changes nothing for a donor under 70 and a half with no requirement', () => {
    // Born 1960-03-01: 66 in 2026, no requirement and no QCD eligibility.
    const options = {
      dob: '1960-03-01',
      thresholdYear: 2030,
    }
    const gifted = run(donorPlan({ id: 'reserve-young', requests: [namedQcd(20_000)], ...options }))
    const ungifted = run(donorPlan({ id: 'reserve-young-none', requests: [], ...options }))
    expect(gifted.rmd).toBe(0)
    expect(gifted.qcd).toBe(0)
    expect(gifted.balances.ira).toBe(IRA_DOLLARS)
    expect(gifted.magi).toBeCloseTo(ungifted.magi, 6)
  })

  it('pays the whole requirement in cash when the gift names a workplace plan', () => {
    // 408(d)(8)(B) reaches only an IRA, so a gift sourced from a 401(k) is
    // refused and reserves nothing. Worksheet: IRA R = 20,325.20 and 401(k)
    // 100,000 / 24.6 = 4,065.04, both paid in cash: 24,390.24 of income.
    // Rejected (a reserve that ignored the source): 24,390.24 - 20,000.
    const accounts = [
      ira('ira', IRA_DOLLARS),
      traditionalAccount('plan401k', 100_000, 'p1', 'employer'),
      cashAccount('cash', 200_000),
    ]
    const gifted = run(donorPlan({
      id: 'reserve-employer-source',
      accounts,
      requests: [namedQcd(20_000, 'plan401k')],
    }))
    const ungifted = run(donorPlan({ id: 'reserve-employer-source-none', accounts, requests: [] }))
    const required = R + 100_000 / DIVISOR_AGE_75
    expect(required).toBeCloseTo(24_390.24, 2)
    expect(gifted.qcd).toBe(0)
    expect(gifted.rmd).toBeCloseTo(required, 6)
    expect(gifted.magi).toBeCloseTo(ungifted.magi, 6)
    expect(gifted.balances.ira).toBeCloseTo(IRA_DOLLARS - R, 6)
  })
})

describe('the reserve stands down rather than leave a requirement unpaid', () => {
  // A gift capped by its source balance, whose cap the reserve would lift.
  // IRA 100,000 with 4,050 of nondeductible basis; R = 100,000 / 24.6 =
  // 4,065.04; gift requested 96,000. The aggregate includible amount the
  // exclusion is capped at (408(d)(8)(D)) is 100,000 - 4,050 = 95,950.
  //   Without a reserve the source holds 100,000 - 4,065.04 = 95,934.95 (whole
  //   cents) when the gift runs, so 95,934.95 moves, inside 95,950, and
  //   commits.
  //   With one, the cash would stay and the full 96,000 would move, past
  //   95,950: a taxable remainder section 170 would have to consider, which
  //   refuses the whole batch.
  // So the reserve stands down: the requirement is paid in cash in full, and
  // the gift settles as it did before the reserve existed. Rejected: a cash
  // distribution of 0 beside a gift that never settled, which would leave the
  // 4,065.04 requirement unpaid.
  const BASIS = 4_050
  const required = 100_000 / DIVISOR_AGE_75
  const year = run(donorPlan({
    id: 'reserve-stands-down',
    accounts: [ira('ira', 100_000, { nondeductibleBasis: BASIS }), cashAccount('cash', 200_000)],
    requests: [namedQcd(96_000)],
  }))

  it('pays the whole requirement in cash and settles the capped gift', () => {
    expect(required).toBeCloseTo(4_065.04, 2)
    expect(year.rmd).toBeCloseTo(required, 6)
    expect(year.qcd).toBe(95_934.95)
    const execution = year.qcdActionExecution
    expect(execution?.committed).toBe(true)
    if (execution?.committed !== true) return
    expect(execution.totalRmdSatisfiedAmount).toBe(0)
    expect(execution.evidence[0].rmdCoordination.coordination)
      .toBe('requirementAlreadyDistributedBeforeTheGift')
  })
})
