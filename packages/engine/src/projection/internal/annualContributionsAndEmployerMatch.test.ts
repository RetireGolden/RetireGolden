/**
 * Characterization guard for extracting the annual contribution/match phase.
 * Formula-level statutory behavior remains covered by the existing IRA, HSA,
 * 401(k), and Roth-catch-up tests. These cases pin the extraction hazards:
 * positional duplicate ids, operation order, exact folds, raw identities,
 * basis effects, routing, and purity/re-entry.
 */
import { describe, expect, it } from 'vitest'

import type { Account } from '../../model/plan.js'
import { hsaLimitsForYear, packForYear } from '../../params/index.js'
import {
  annualContributionsAndEmployerMatch,
  type AnnualContributionBalanceView,
  type AnnualContributionCreditOperation,
  type AnnualContributionsAndEmployerMatchInput,
  type AnnualEmployerMatchOperation,
} from './annualContributionsAndEmployerMatch.js'
import { rothIraIncomeLimitYear } from '../rothIraIncomeLimit.js'

const YEAR = 2026
const { pack } = packForYear(YEAR)
const HSA_LIMITS = { ...hsaLimitsForYear(YEAR).params, growth: 1 }

function balance(
  account: Account,
  amount = 'balance' in account ? account.balance : 0,
  costBasis = account.type === 'taxable' || account.type === 'equityComp'
    ? account.costBasis
    : 0,
): AnnualContributionBalanceView {
  return {
    account: account as AnnualContributionBalanceView['account'],
    balance: amount,
    costBasis,
  }
}

function account(
  type: AnnualContributionBalanceView['account']['type'],
  id: string,
  annualContribution: number,
  overrides: Record<string, unknown> = {},
): Account {
  const common = {
    type,
    id,
    name: id,
    ownerPersonId: 'p1',
    annualReturnPct: 0,
    balance: 100,
    annualContribution,
    ...overrides,
  }
  if (type === 'traditional' || type === 'roth') {
    return { ...common, kind: 'ira', ...overrides } as Account
  }
  if (type === 'taxable' || type === 'equityComp') {
    return { ...common, costBasis: 40 } as Account
  }
  return common as Account
}

function call(
  balances: readonly AnnualContributionBalanceView[],
  overrides: Partial<AnnualContributionsAndEmployerMatchInput> = {},
) {
  return annualContributionsAndEmployerMatch({
    balances,
    year: YEAR,
    startYear: YEAR,
    inflFactor: 1,
    limitGrowth: 1,
    hsaLimits: HSA_LIMITS,
    filingStatus: 'single',
    aliveCount: 1,
    peopleCount: 1,
    primaryPersonId: 'p1',
    wagesByPerson: new Map([['p1', 100_000]]),
    resolveOwnerState: () => ({ alive: true, ageAttained: 40 }),
    resolveOwnerBirthYear: () => 1986,
    resolveOwnerDob: () => '1986-01-01',
    resolveRothPoolKey: (row) =>
      row.kind === 'ira'
        ? `rothira:${row.ownerPersonId ?? 'p1'}`
        : `roth:${row.id}`,
    runtimeOccurrenceKey: (kind, ...binding) =>
      JSON.stringify([kind, ...binding]),
    iraHouseholdCompensationKey: 'ira:household-compensation',
    indexWithStatutoryRounding: (base, growth) => base * growth,
    pack,
    rothIraIncomeLimit: null,
    ...overrides,
  })
}

function contributions(
  result: ReturnType<typeof annualContributionsAndEmployerMatch>,
): readonly AnnualContributionCreditOperation[] {
  return result.operations.filter(
    (operation): operation is AnnualContributionCreditOperation =>
      operation.kind === 'contribution',
  )
}

function matches(
  result: ReturnType<typeof annualContributionsAndEmployerMatch>,
): readonly AnnualEmployerMatchOperation[] {
  return result.operations.filter(
    (operation): operation is AnnualEmployerMatchOperation =>
      operation.kind === 'employerMatch',
  )
}

describe('annualContributionsAndEmployerMatch — positional planning', () => {
  it('keeps compatible duplicate-id requests positional with indexed runtime identity', () => {
    const rows = [
      balance(account('traditional', 'duplicate', 1, {
        ownerPersonId: 'p1',
      })),
      balance(account('traditional', 'duplicate', 4, {
        ownerPersonId: 'p1',
      })),
    ]
    const result = call(rows, {
      wagesByPerson: new Map([['p1', 6]]),
    })

    // Each planner row retains its own authored request: 1 for row 0 and 4 for
    // row 1. No public-id lookup is allowed to overwrite either position.
    expect(result.operations.map((operation) => operation.kind)).toEqual([
      'contribution', 'contribution',
    ])
    expect(result.operationIdentities).toEqual([
      { kind: 'contribution', balanceIndex: 0 },
      { kind: 'contribution', balanceIndex: 1 },
    ])
    expect(result.expectedOperationIdentities).toEqual(
      result.operationIdentities,
    )
    expect(result.expectedContributionBalanceIndices).toEqual([0, 1])
    expect(result.operationIdentities).not.toBe(result.operations)
    expect(result.expectedOperationIdentities)
      .not.toBe(result.operationIdentities)
    expect(result.expectedOperationIdentities[0])
      .not.toBe(result.operationIdentities[0])
    const credits = contributions(result)
    expect(credits.map((row) => [
      row.balanceIndex,
      row.balanceBefore,
      row.balanceAfter,
      row.credited,
      row.record.ownerPersonId,
    ])).toEqual([
      [0, 100, 101, 1, 'p1'],
      [1, 100, 104, 4, 'p1'],
    ])
    expect(credits[0]!.sourceAccount).toBe(rows[0]!.account)
    expect(credits[1]!.sourceAccount).toBe(rows[1]!.account)
    expect(credits[0]!.retirementOccurrence).toEqual(expect.objectContaining({
      producerOccurrenceKey: JSON.stringify([
        'ownedIraContribution', 'duplicate', 0,
      ]),
      kind: 'ownedIraContribution',
      ownerPersonId: 'p1',
      sourceAccountId: 'duplicate',
      grossAmountPlanDollars: 1,
    }))
    expect(credits[0]!.retirementApplication).toEqual(expect.objectContaining({
      balanceIndex: 0,
      sourceBalanceBeforePlanDollars: 100,
      creditedAmountPlanDollars: 1,
      sourceBalanceAfterPlanDollars: 101,
    }))
    expect(credits[1]!.retirementOccurrence).toEqual(expect.objectContaining({
      producerOccurrenceKey: JSON.stringify([
        'ownedIraContribution', 'duplicate', 1,
      ]),
    }))
    expect(credits[1]!.retirementApplication).toEqual(expect.objectContaining({
      balanceIndex: 1,
      producerOccurrenceKey: JSON.stringify([
        'ownedIraContribution', 'duplicate', 1,
      ]),
    }))
    expect(credits[1]!.rothContributionPoolKey).toBeNull()
    expect(credits[1]!.rothContributionBasisDelta).toBe(0)
    expect(result.totals).toEqual({
      contributions: 5,
      ownedNonRothIraContributions: 5,
      employerMatch: 0,
      preTaxContributions: 5,
      traditionalInflow: 5,
      otherInflow: 0,
      taxableInflow: 0,
    })
  })

  it('preserves exact row order and left-associated cancellation-sensitive folds', () => {
    const amounts = [1e13, 0.011, 0.011] as const
    const rows = amounts.map((amount, index) =>
      balance(account('cash', `cash-${index}`, amount)))
    const result = call(rows, {
      wagesByPerson: new Map([['p1', 2e13]]),
    })
    let exact = 0
    for (const amount of amounts) exact += amount

    expect(contributions(result).map((row) => row.balanceIndex)).toEqual([
      0, 1, 2,
    ])
    expect(result.totals.contributions).toBe(exact)
    expect(result.totals.otherInflow).toBe(exact)
    expect(result.totals.contributions)
      .not.toBe(amounts[0] + (amounts[1] + amounts[2]))
  })

  it('independently witnesses a warning followed by a zero-credit row', () => {
    const result = call([
      balance(account('traditional', 'fills-limit', pack.contributionLimits.ira)),
      balance(account('traditional', 'zero-credit', 1)),
    ], {
      wagesByPerson: new Map([['p1', 100_000]]),
    })

    expect(result.operations.map((operation) => operation.kind)).toEqual([
      'contribution', 'warning', 'contribution',
    ])
    expect(contributions(result).map((operation) => operation.credited))
      .toEqual([pack.contributionLimits.ira, 0])
    expect(result.operationIdentities).toEqual([
      { kind: 'contribution', balanceIndex: 0 },
      { kind: 'warning' },
      { kind: 'contribution', balanceIndex: 1 },
    ])
    expect(result.expectedOperationIdentities).toEqual(
      result.operationIdentities,
    )
    expect(result.expectedContributionBalanceIndices).toEqual([0, 1])
    for (let index = 0; index < result.operationIdentities.length; index++) {
      expect(result.expectedOperationIdentities[index])
        .not.toBe(result.operationIdentities[index])
    }
  })

  it('excludes a zero-wage non-employer request from required publications', () => {
    const result = call([
      balance(account('traditional', 'zero-wage-ira', 1_000)),
    ], {
      wagesByPerson: new Map([['p1', 0]]),
    })

    expect(result.operations).toEqual([])
    expect(result.operationIdentities).toEqual([])
    expect(result.expectedOperationIdentities).toEqual([])
    expect(result.expectedContributionBalanceIndices).toEqual([])
    expect(result.totals.contributions).toBe(0)
  })

  it.each([
    ['traditional' as const, pack.contributionLimits.ira],
    ['roth' as const, pack.contributionLimits.ira],
    ['hsa' as const, HSA_LIMITS.selfOnly],
  ])('keeps same-owner %s limit and basis rows in exact left-fold order', (
    type,
    limit,
  ) => {
    const amounts = [limit - 1e-12, 4e-13, 4e-13] as const
    const rows = amounts.map((amount, index) =>
      balance(account(type, `${type}-${index}`, amount)))
    const result = call(rows, {
      wagesByPerson: new Map([['p1', 20_000]]),
    })
    const credits = contributions(result)
    let exact = 0
    for (const amount of amounts) exact += amount

    expect(credits.map((row) => row.credited)).toEqual(amounts)
    for (const [index, credit] of credits.entries()) {
      expect(credit.sourceAccount).toBe(rows[index]!.account)
    }
    expect(result.totals.contributions).toBe(exact)
    expect(result.totals.contributions)
      .not.toBe(amounts[0] + (amounts[1] + amounts[2]))
    if (type === 'roth') {
      expect(credits.map((row) => row.rothContributionPoolKey))
        .toEqual(['rothira:p1', 'rothira:p1', 'rothira:p1'])
      expect(credits.map((row) => row.rothContributionBasisDelta))
        .toEqual(amounts)
    } else {
      expect(result.totals.preTaxContributions).toBe(exact)
    }
  })

  it('names a Roth pool only on a Roth row that credits something, with the credit as its basis delta', () => {
    // annualContributionReconciliationPhase starts a Roth IRA's five-year
    // period on a contribution only when `rothContributionBasisDelta > 0`,
    // inside its own `credited > 0` branch. This is why that guard is never
    // false there: a Roth row that credits nothing carries no pool key, and
    // one that credits carries its credit as the delta.
    const cells = (rows: readonly AnnualContributionCreditOperation[]) =>
      rows.map((row) => [row.credited, row.rothContributionPoolKey, row.rothContributionBasisDelta])
    // The second Roth IRA finds the owner's IRA limit already used by the first.
    const result = call([
      balance(account('roth', 'roth-first', pack.contributionLimits.ira)),
      balance(account('roth', 'roth-second', 1_000)),
    ])
    expect(cells(contributions(result))).toEqual([
      [pack.contributionLimits.ira, 'rothira:p1', pack.contributionLimits.ira],
      [0, null, 0],
    ])
  })

  it('returns taxable basis and aged-IRA section-219 effects explicitly', () => {
    const result = call([
      balance(account('taxable', 'brokerage', 25)),
      balance(account('traditional', 'aged-ira', 30)),
    ], {
      year: 2026,
      resolveOwnerState: () => ({ alive: true, ageAttained: 71 }),
      resolveOwnerBirthYear: () => 1955,
      resolveOwnerDob: () => '1955-01-01',
    })
    const credits = contributions(result)
    expect(credits[0]).toEqual(expect.objectContaining({
      balanceIndex: 0,
      costBasisBefore: 40,
      costBasisAfter: 65,
    }))
    expect(credits[1]).toEqual(expect.objectContaining({
      balanceIndex: 1,
      qcdSection219OwnerPersonId: 'p1',
      qcdSection219Amount: 30,
    }))
    expect(result.totals.taxableInflow).toBe(25)
  })

  it('keeps the defensive null-DOB IRA offset path inert', () => {
    const result = call([
      balance(account('traditional', 'null-dob-ira', 30)),
    ], {
      resolveOwnerState: () => ({ alive: true, ageAttained: 71 }),
      resolveOwnerBirthYear: () => 1955,
      resolveOwnerDob: () => null,
    })

    expect(contributions(result)[0]).toEqual(expect.objectContaining({
      qcdSection219OwnerPersonId: null,
      qcdSection219Amount: 0,
    }))
  })
})

describe('annualContributionsAndEmployerMatch — employer routing and re-entry', () => {
  it('routes high-earner catch-up, keeps it in the source match base, and orders match last', () => {
    const baseLimit = pack.contributionLimits.employee401k
    const catchUp = pack.contributionLimits.superCatchUp60to63
    const requested = baseLimit + catchUp
    const traditional = account('traditional', 'pre-tax-plan', requested, {
      kind: 'employer',
      priorCalendarYearFicaWages:
        pack.contributionLimits.rothCatchUpWageThreshold + 1,
      employerMatch: { matchPct: 50, capPctOfPay: 100 },
    })
    const roth = account('roth', 'roth-plan', 0, {
      kind: 'employer',
    })
    const result = call([balance(traditional), balance(roth)], {
      wagesByPerson: new Map([['p1', 100_000]]),
      resolveOwnerState: () => ({ alive: true, ageAttained: 60 }),
      resolveOwnerBirthYear: () => 1966,
      resolveOwnerDob: () => '1966-01-01',
    })
    const credits = contributions(result)
    const matchRows = matches(result)
    expect(result.operations.map((operation) => operation.kind)).toEqual([
      'contribution', 'contribution', 'employerMatch',
    ])
    expect(credits.map((row) => [
      row.balanceIndex,
      row.credited,
      row.record.requested,
    ])).toEqual([
      [0, baseLimit, baseLimit],
      [1, catchUp, catchUp],
    ])
    expect(credits[0]!.retirementOccurrence?.kind)
      .toBe('employerPlanEmployeeContribution')
    expect(credits[0]!.retirementOccurrence?.producerOccurrenceKey).toBe(
      JSON.stringify(['employerPlanEmployeeContribution', 'pre-tax-plan', 0]),
    )
    expect(credits[1]!.rothContributionPoolKey).toBe('roth:roth-plan')
    expect(matchRows).toHaveLength(1)
    expect(matchRows[0]).toEqual(expect.objectContaining({
      balanceIndex: 0,
      balanceBefore: 100 + baseLimit,
      balanceAfter: 100 + baseLimit + requested * 0.5,
      retirementOccurrence: expect.objectContaining({
        kind: 'employerPlanEmployerMatch',
        producerOccurrenceKey: JSON.stringify([
          'employerPlanEmployerMatch', 'pre-tax-plan', 0,
        ]),
        grossAmountPlanDollars: requested * 0.5,
      }),
      record: {
        destinationAccountId: 'pre-tax-plan',
        ownerPersonId: 'p1',
        amount: requested * 0.5,
      },
    }))
    expect(result.totals.employerMatch).toBe(requested * 0.5)
    expect(result.totals.traditionalInflow)
      .toBe(baseLimit + requested * 0.5)
    expect(result.totals.otherInflow).toBe(catchUp)
  })

  it('caps employer match at the exact remaining 415(c) room', () => {
    const baseLimit = pack.contributionLimits.employee401k
    const wages = 30_000
    const traditional = account('traditional', 'binding-415c', baseLimit, {
      kind: 'employer',
      employerMatch: { matchPct: 100, capPctOfPay: 100 },
    })
    const result = call([balance(traditional)], {
      wagesByPerson: new Map([['p1', wages]]),
    })
    const [match] = matches(result)
    const remaining415c = wages - baseLimit

    expect(match).toEqual(expect.objectContaining({
      sourceAccount: traditional,
      balanceBefore: 100 + baseLimit,
      balanceAfter: 100 + baseLimit + remaining415c,
      record: expect.objectContaining({ amount: remaining415c }),
    }))
    expect(result.totals.employerMatch).toBe(remaining415c)
  })

  it('mutates no inputs and holds no state across repeated planning', () => {
    const rows = [
      balance(account('traditional', 'ira', 1_000)),
      balance(account('taxable', 'taxable', 2_000)),
    ]
    const wages = new Map([['p1', 10_000]])
    const first = call(rows, { wagesByPerson: wages })
    const second = call(rows, { wagesByPerson: wages })
    expect(second).toStrictEqual(first)
    expect(rows.map((row) => [row.balance, row.costBasis])).toEqual([
      [100, 0], [100, 40],
    ])
    expect([...wages]).toEqual([['p1', 10_000]])
  })
})

describe('annualContributionsAndEmployerMatch — the 408A(c)(3) Roth IRA income limit', () => {
  // Every case: single, owner 40 (no catch-up), so the 219(b)(5)(A) dollar
  // limit is 7,500 (Notice 2025-67), and modified AGI 160,000 against the 2026
  // applicable dollar amount 153,000 (Notice 2025-67): excess 7,000 of the
  // 15,000 dollar band. 408A(c)(3)(A) reduces the 408A(c)(2)(A) amount by
  // 7,000 / 15,000 of itself, the reduction rounded down to 10 dollars
  // (219(g)(2)(C)).
  const incomeLimit = {
    rothIraIncomeLimit: { modifiedAgi: 160_000, applicableDollarAmount: 153_000, phaseOutRange: 15_000 },
  }

  function credited(result: ReturnType<typeof annualContributionsAndEmployerMatch>): number[] {
    return contributions(result).map((operation) => operation.credited)
  }

  it('cuts a Roth IRA contribution to the phased-out limit and warns', () => {
    // 7,500 x 7,000 / 15,000 = 3,500; limit 7,500 - 3,500 = 4,000.
    // Rejected: no phase-out, 7,500.
    const result = call([balance(account('roth', 'roth', 7_500))], incomeLimit)
    expect(credited(result)).toEqual([4_000])
    expect(result.operations.filter((operation) => operation.kind === 'warning')).toHaveLength(1)
    expect(result.totals.contributions).toBe(4_000)
  })

  it('phases out the 408A(c)(2)(A) amount, not the room the traditional IRA leaves', () => {
    // Traditional 3,000 first (Plan order), then Roth 7,500.
    //   408A(c)(2) room = 7,500 - 3,000 = 4,500
    //   408A(c)(3) limit on the (2)(A) amount = 4,000
    //   Roth = min(4,500, 4,000) = 4,000
    // Rejected: phasing the 4,500 room itself, 4,500 - 4,500 x 7,000 / 15,000
    // = 2,400.
    const result = call([
      balance(account('traditional', 'trad', 3_000)),
      balance(account('roth', 'roth', 7_500)),
    ], incomeLimit)
    expect(credited(result)).toEqual([3_000, 4_000])
  })

  it('holds the owner\'s Roth IRAs to one aggregate limit', () => {
    // Two Roth IRAs asking 3,000 each against one 4,000 limit: 3,000 then
    // 1,000. Rejected (a limit per account): 3,000 and 3,000.
    const result = call([
      balance(account('roth', 'roth-a', 3_000)),
      balance(account('roth', 'roth-b', 3_000)),
    ], incomeLimit)
    expect(credited(result)).toEqual([3_000, 1_000])
  })

  it('phases out a compensation-held base', () => {
    // Wages 5,000 hold the (2)(A) amount to 5,000 (219(b)(1)(B)).
    //   reduction 5,000 x 7,000 / 15,000 = 2,333.33 -> 2,330; limit 2,670.
    // Rejected: phase the dollar limit to 4,000 and then hold to the 5,000 of
    // compensation, 4,000.
    const result = call([balance(account('roth', 'roth', 7_500))], {
      ...incomeLimit,
      wagesByPerson: new Map([['p1', 5_000]]),
    })
    expect(credited(result)).toEqual([2_670])
  })

  it('leaves a traditional IRA contribution unreduced', () => {
    // 408A(c)(3) limits Roth IRAs only; the traditional deposit keeps the
    // whole 7,500.
    const result = call([balance(account('traditional', 'trad', 7_500))], incomeLimit)
    expect(credited(result)).toEqual([7_500])
  })

  it('leaves a designated Roth deferral to an employer plan unreduced', () => {
    // 408A(c)(3) reaches Roth IRAs, not a 402A designated Roth account: the
    // 7,500 deferral is well inside the 24,500 402(g) limit.
    const result = call([
      balance(account('roth', 'roth-401k', 7_500, { kind: 'employer' })),
    ], incomeLimit)
    expect(credited(result)).toEqual([7_500])
  })
})

describe('annualContributionsAndEmployerMatch — the 408A(c)(3) limit for a married couple filing jointly', () => {
  // Both spouses 40 (no catch-up): 219(b)(5)(A) dollar limit 7,500 (Notice
  // 2025-67). The 2026 joint applicable dollar amount is 242,000 with the
  // 10,000 dollar band (408A(c)(3)(A)(ii), Notice 2025-67). 219(c)(1)(B) lets
  // the strictly lesser-earning spouse count the other spouse's compensation
  // less that spouse's IRA contributions (deductible, nondeductible and
  // Roth); the greater earner's 408A(c)(2)(A) amount is that spouse's own
  // 219(b)(1) limit.
  function joint(
    rows: readonly AnnualContributionBalanceView[],
    wages: readonly [number, number],
    modifiedAgi: number,
  ) {
    return call(rows, {
      filingStatus: 'marriedFilingJointly',
      aliveCount: 2,
      peopleCount: 2,
      wagesByPerson: new Map([['p1', wages[0]], ['p2', wages[1]]]),
      rothIraIncomeLimit: rothIraIncomeLimitYear({
        filingStatus: 'marriedFilingJointly', modifiedAgi, pack, limitGrowth: 1,
      }),
    })
  }
  const p2 = { ownerPersonId: 'p2' }
  const credited = (result: ReturnType<typeof annualContributionsAndEmployerMatch>): number[] =>
    contributions(result).map((operation) => operation.credited)

  it('measures each spouse against their own limit on the 10,000 dollar band and aggregates each spouse\'s Roth IRAs', () => {
    // Wages p1 9,000, p2 100 (a plain annual contribution needs the owner's
    // wages); modified AGI 245,000: excess 3,000 of 10,000.
    // p1 (greater earner): 408A(c)(2)(A) amount min(7,500, 9,000) = 7,500;
    //   reduction 7,500 x 3,000 / 10,000 = 2,250; limit 5,250. Credited 5,250.
    // p2 (lesser, 219(c)): compensation 100 + 9,000 - 5,250 = 3,850, so the
    //   (2)(A) amount is 3,850; reduction 3,850 x 0.3 = 1,155 -> 1,150
    //   (219(g)(2)(C)); limit 2,700 across both of p2's Roth IRAs: 2,000, then
    //   700.
    // Rejected: a limit per account [5,250, 2,000, 2,000]; the 15,000 band
    // (p1 7,500 - 1,500 = 6,000; p2 base 100 + 9,000 - 6,000 = 3,100, limit
    // 3,100 - 620 = 2,480) [6,000, 2,000, 480]; p2's base read as the pool
    // left after p2's own first contribution, 1,850 (limit 1,850 - 550 =
    // 1,300, nothing left after 2,000) [5,250, 2,000, 0].
    const result = joint([
      balance(account('roth', 'roth-p1', 7_500)),
      balance(account('roth', 'roth-p2-a', 2_000, p2)),
      balance(account('roth', 'roth-p2-b', 2_000, p2)),
    ], [9_000, 100], 245_000)
    expect(credited(result)).toEqual([5_250, 2_000, 700])
    expect(result.rothIraOwners).toEqual([
      { ownerPersonId: 'p1', base: 7_500, credited: 5_250, cut: true },
      { ownerPersonId: 'p2', base: 3_850, credited: 2_700, cut: true },
    ])
  })

  it('does not shrink the greater earner\'s amount by the lesser earner\'s contributions', () => {
    // Wages p1 8,000 (greater), p2 1,000 (lesser); modified AGI 245,000.
    // p2's traditional IRA 4,000 comes first: 219(c) compensation 1,000 +
    //   8,000 = 9,000, so 4,000 is allowed.
    // p1's Roth: 408A(c)(2)(A) amount min(7,500, 8,000) = 7,500 under
    //   219(b)(1), unaffected by p2; limit 7,500 - 2,250 = 5,250. p2's 4,000
    //   stays within 219(c) only while p1 contributes at most 1,000 + 8,000 -
    //   4,000 = 5,000, so p1's Roth is 5,000.
    // Rejected (p1's amount read from the pool p2 left, 5,000, so its limit
    // 5,000 - 1,500 = 3,500): [4,000, 3,500].
    const result = joint([
      balance(account('traditional', 'trad-p2', 4_000, p2)),
      balance(account('roth', 'roth-p1', 7_500)),
    ], [8_000, 1_000], 245_000)
    expect(credited(result)).toEqual([4_000, 5_000])
  })

  it('holds a later contribution of the greater earner to what keeps the lesser earner\'s earlier Roth within its limit', () => {
    // Wages p1 500 (lesser), p2 6,500 (greater); modified AGI 247,000:
    // excess 5,000, so each limit is the (2)(A) amount less half of it, the
    // reduction rounded down to 10 dollars.
    // p1's 3,500 Roth comes first: 219(c) compensation 500 + 6,500 = 7,000,
    //   (2)(A) amount 7,000, limit 3,500; credited 3,500.
    // p2's 3,500 traditional IRA: x of it leaves p1 a 219(c) compensation of
    //   7,000 - x. Earlier requests come first, so x may not bring p1's limit
    //   below the 3,500 already credited. 6,990 keeps it (reduction 3,495 ->
    //   3,490, limit 3,500); anything below 6,990 does not (6,989.99 gives
    //   3,499.99). So x = 7,000 - 6,990 = 10, with the limit warning.
    // Rejected: both in full [3,500, 3,500], which leaves p1 a (2)(A) amount
    //   of 3,500 and a limit of 1,750, so 1,750 of p1's Roth would be an excess;
    //   p1's Roth revisited after p2's contribution [1,750, 3,500].
    const result = joint([
      balance(account('roth', 'roth-p1', 3_500)),
      balance(account('traditional', 'trad-p2', 3_500, p2)),
    ], [500, 6_500], 247_000)
    expect(credited(result)).toEqual([3_500, 10])
    expect(result.operations.filter((operation) => operation.kind === 'warning')).toHaveLength(1)
    expect(result.rothIraOwners).toEqual([
      { ownerPersonId: 'p1', base: 6_990, credited: 3_500, cut: false },
    ])
  })

  describe('the hold where the limit is not monotone in the (2)(A) amount', () => {
    // Wages p1 500 (lesser), p2 6,510 (greater); modified AGI 247,000: excess
    // 5,000 of the 10,000 band, so a (2)(A) amount b has reduction b / 2
    // rounded down to a multiple of 10 (219(g)(2)(C)), that is 10 x floor(b /
    // 20), and limit b - 10 x floor(b / 20). The limit climbs a dollar per
    // dollar of b inside each 20 dollar step and drops 10 at each multiple of
    // 20, so it is a saw-tooth, not monotone.
    // p1's 3,505 Roth comes first: 219(c) compensation 500 + 6,510 = 7,010,
    //   (2)(A) amount min(7,500, 7,010) = 7,010, reduction 10 x 350 = 3,500,
    //   limit 3,510; credited 3,505.
    // p2's traditional IRA c (p2's own ceiling min(7,500, 6,510) = 6,510)
    //   leaves p1 the amount 7,010 - c, which must keep p1's limit at 3,505:
    //   7,005 to 7,010 (step 350, limit b - 3,500): 3,505 to 3,510, enough.
    //   7,000 to 7,004.99 (step 350): 3,500 to 3,504.99, short.
    //   6,995 to 6,999.99 (step 349, limit b - 3,490): 3,505 to 3,509.99,
    //     enough.
    //   below 6,995: step 349 gives under 3,505, and lower steps lower still.
    // So the amounts that keep the 3,505 are 6,995 to 6,999.99 and 7,005 up,
    // with a gap at 7,000 to 7,004.99. Earlier requests come first, so c is
    // the largest amount up to p2's request whose 7,010 - c is outside the gap.
    const rows = (traditional: number) => [
      balance(account('roth', 'roth-p1', 3_505)),
      balance(account('traditional', 'trad-p2', traditional, p2)),
    ]
    const warnings = (result: ReturnType<typeof annualContributionsAndEmployerMatch>) =>
      result.operations.filter((operation) => operation.kind === 'warning')

    it('holds a 10 dollar request to 5, since the full 10 lands in the gap', () => {
      // c = 10 leaves 7,000, limit 7,000 - 3,500 = 3,500 < 3,505. c from 5.01
      //   to 9.99 leaves 7,000.01 to 7,004.99, also in the gap. c = 5 leaves
      //   7,005, limit 3,505. So 5, with the limit warning.
      // Rejected: the full 10 (the hold read as "stay at or above the
      //   smallest amount that keeps 3,505", 6,995, which leaves room for 15).
      const result = joint(rows(10), [500, 6_510], 247_000)
      expect(credited(result)).toEqual([3_505, 5])
      expect(warnings(result)).toHaveLength(1)
      expect(result.rothIraOwners).toEqual([
        { ownerPersonId: 'p1', base: 7_005, credited: 3_505, cut: false },
      ])
    })

    it('allows a 12 dollar request in full, past the gap', () => {
      // c = 12 leaves 6,998: step 349, limit 6,998 - 3,490 = 3,508. Enough,
      //   so the whole 12 is credited and no warning is raised.
      // Rejected: 5 (the hold read as "stay at or above 7,005", the smallest
      //   amount from which every larger one keeps 3,505).
      const result = joint(rows(12), [500, 6_510], 247_000)
      expect(credited(result)).toEqual([3_505, 12])
      expect(warnings(result)).toHaveLength(0)
      expect(result.rothIraOwners).toEqual([
        { ownerPersonId: 'p1', base: 6_998, credited: 3_505, cut: false },
      ])
    })

    it('holds a 30 dollar request to 15, the bottom of the lower step\'s good stretch', () => {
      // c = 30 leaves 6,980: step 349, limit 3,490. Short. Within step 349 the
      //   limit reaches 3,505 from 6,995 up, so c = 7,010 - 6,995 = 15
      //   (limit 6,995 - 3,490 = 3,505); 15.01 leaves 6,994.99, limit
      //   3,504.99. So 15, with the limit warning.
      // Rejected: 5 (stay at or above 7,005), and the full 30.
      const result = joint(rows(30), [500, 6_510], 247_000)
      expect(credited(result)).toEqual([3_505, 15])
      expect(warnings(result)).toHaveLength(1)
      expect(result.rothIraOwners).toEqual([
        { ownerPersonId: 'p1', base: 6_995, credited: 3_505, cut: false },
      ])
    })
  })
})
