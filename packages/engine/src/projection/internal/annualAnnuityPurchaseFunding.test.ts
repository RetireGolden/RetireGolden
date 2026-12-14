import { describe, expect, it } from 'vitest'

import type { Account, Person } from '../../model/plan.js'
import { ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS } from '../moneyTolerance.js'
import {
  ANNUITY_PURCHASE_SHORTFALL_WARNING,
  LATE_NON_QLAC_QUALIFIED_START_WARNING,
  LATE_QLAC_START_WARNING,
  annualAnnuityPurchaseFunding,
  qlacPremiumOwnerKey,
  qlacPremiumsPaidBeforeProjection,
  type AnnuityPurchaseFundingBalanceView,
} from './annualAnnuityPurchaseFunding.js'

const YEAR = 2026
const PRIMARY: Person = {
  id: 'p1',
  name: 'Pat',
  dob: '1940-01-01',
  sex: 'average',
  retirementAge: null,
  longevity: { planningAge: 100, source: 'manual' },
}

function annuity(
  id: string,
  premium: number,
  fundingAccountId = 'fund',
  overrides: Record<string, unknown> = {},
): Extract<Account, { type: 'annuity' }> {
  return {
    type: 'annuity',
    id,
    name: id,
    ownerPersonId: PRIMARY.id,
    annualReturnPct: null,
    startAge: 80,
    monthlyAmount: 0,
    colaPct: 0,
    taxablePct: 100,
    purchase: {
      year: YEAR,
      premium,
      fundingAccountId,
      taxQualification: 'nonQualified',
    },
    ...overrides,
  } as Extract<Account, { type: 'annuity' }>
}

function funding(
  type: 'cash' | 'taxable' | 'equityComp' | 'traditional',
  balance: number,
  costBasis = 0,
  id = 'fund',
  extra: Record<string, unknown> = {},
): AnnuityPurchaseFundingBalanceView {
  const account = {
    type,
    id,
    name: id,
    ownerPersonId: PRIMARY.id,
    annualReturnPct: 0,
    balance: 0,
    annualContribution: 0,
    ...(type === 'taxable' || type === 'equityComp' ? { costBasis: 0 } : {}),
    ...(type === 'equityComp'
      ? { vestingMode: 'final', vestDate: null }
      : {}),
    ...(type === 'traditional' ? { kind: 'ira' } : {}),
    ...extra,
  } as AnnuityPurchaseFundingBalanceView['account']
  return { account, balance, costBasis }
}

function call(
  accounts: readonly Account[],
  balances: readonly AnnuityPurchaseFundingBalanceView[],
  overrides: Partial<Parameters<typeof annualAnnuityPurchaseFunding>[0]> = {},
) {
  return annualAnnuityPurchaseFunding({
    accounts,
    balances,
    peopleById: new Map([[PRIMARY.id, PRIMARY]]),
    year: YEAR,
    qlacPremiumCap: 210_000,
    limitGrowth: 1,
    qlacPremiumsPaidByOwner: new Map(),
    ...overrides,
  })
}

describe('annualAnnuityPurchaseFunding — positional selection', () => {
  it('returns one row per Plan account and resolves the first duplicate funding id', () => {
    const other = funding('cash', 1).account
    const rows = call(
      [other, annuity('missing', 10, 'missing'), annuity('buy', 40)],
      [funding('cash', 25), funding('cash', 1_000)],
    )

    expect(rows.map((row) => row.kind)).toEqual(['none', 'none', 'purchase'])
    expect(rows.map((row) => row.accountIndex)).toEqual([0, 1, 2])
    const row = rows[2]!
    if (row.kind !== 'purchase') throw new Error('expected purchase')
    expect(row.fundingIndex).toBe(0)
    expect(row.funded).toBe(25)
    expect(row.closingBalance).toBe(0)
  })

  it('threads shared-source cash and taxable basis through Plan order', () => {
    const cashRows = call(
      [annuity('first', 60), annuity('second', 60)],
      [funding('cash', 100)],
    )
    const taxableRows = call(
      [annuity('first', 25), annuity('second', 25)],
      [funding('taxable', 100, 40)],
    )
    const [cashFirst, cashSecond] = cashRows
    const [taxFirst, taxSecond] = taxableRows
    if (
      cashFirst?.kind !== 'purchase' ||
      cashSecond?.kind !== 'purchase' ||
      taxFirst?.kind !== 'purchase' ||
      taxSecond?.kind !== 'purchase'
    ) throw new Error('expected purchases')

    expect([cashFirst.funded, cashSecond.funded]).toEqual([60, 40])
    expect(cashSecond.warnings).toEqual([ANNUITY_PURCHASE_SHORTFALL_WARNING])
    expect(taxFirst.capitalGainOrLossDelta).toBe(15)
    expect(taxFirst.closingCostBasis).toBe(30)
    expect(taxSecond.capitalGainOrLossDelta).toBe(15)
    expect(taxSecond.closingCostBasis).toBe(20)
    expect(taxSecond.closingBalance).toBe(50)
  })
})

describe('annualAnnuityPurchaseFunding — exact arithmetic and warnings', () => {
  it('uses the equity-comp basis ratio and leaves unvested shares untouched', () => {
    const vested = call(
      [annuity('vested', 32)],
      [funding('equityComp', 80, 20)],
    )[0]!
    const unvested = call(
      [annuity('unvested', 32)],
      [funding('equityComp', 80, 20, 'fund', {
        vestingMode: 'cliff',
        vestDate: '2027-01-01',
      })],
    )[0]!
    if (vested.kind !== 'purchase' || unvested.kind !== 'purchase') {
      throw new Error('expected purchases')
    }
    expect(vested.capitalGainOrLossDelta).toBe(24)
    expect(vested.closingCostBasis).toBe(12)
    expect(vested.closingBalance).toBe(48)
    expect(unvested.funded).toBe(0)
    expect(unvested.capitalGainOrLossDelta).toBe(0)
    expect(unvested.closingCostBasis).toBe(20)
    expect(unvested.closingBalance).toBe(80)
  })

  it('preserves the equity-comp basis/gain evaluation association', () => {
    const openingBalance = 0.2
    const openingCostBasis = 0.1
    const funded = 0.1
    const row = call(
      [annuity('equity-fp', funded)],
      [funding('equityComp', openingBalance, openingCostBasis)],
    )[0]!
    if (row.kind !== 'purchase') throw new Error('expected purchase')

    const basisRatio = Math.min(1, openingCostBasis / openingBalance)
    const associatedGain = funded * (1 - basisRatio)
    const regroupedGain = (funded * (openingBalance - openingCostBasis)) /
      openingBalance
    const associatedBasis = Math.max(
      0,
      openingCostBasis - funded * basisRatio,
    )
    const regroupedBasis = Math.max(
      0,
      openingCostBasis - (funded * openingCostBasis) / openingBalance,
    )
    expect(associatedGain).not.toBe(regroupedGain)
    expect(associatedBasis).not.toBe(regroupedBasis)
    expect(row.capitalGainOrLoss).toBe(associatedGain)
    expect(row.capitalGainOrLossDelta).toBe(associatedGain)
    expect(row.closingCostBasis).toBe(associatedBasis)
  })

  // Treas. Reg. 1.401(a)(9)-6(q)(1)(ii)-(iii) sets the QLAC start boundary;
  // paragraph (q)(2)(ii) supplies the indexed premium cap exercised here.
  it('emits late-start, cap, and shortfall warnings in original order', () => {
    const account = annuity('qlac', 300, 'fund', {
      startAge: 86,
      purchase: {
        year: YEAR,
        premium: 300,
        fundingAccountId: 'fund',
        taxQualification: 'qualified',
        qlac: true,
      },
    })
    const row = call([account], [funding('traditional', 150)], {
      qlacPremiumCap: 100,
      limitGrowth: 2,
    })[0]!
    if (row.kind !== 'purchase') throw new Error('expected purchase')
    expect(row.funded).toBe(150)
    expect(row.warnings).toEqual([
      LATE_QLAC_START_WARNING,
      'A QLAC premium above the $200 cap was reduced to the cap (the excess is not QLAC-eligible).',
      ANNUITY_PURCHASE_SHORTFALL_WARNING,
    ])
  })

  // Treas. Reg. 1.401(a)(9)-6(a)(3)(i) is the non-QLAC start boundary.
  // An annuitant outside the household has no birth date to measure the
  // start against, so it is never measured on the first-listed person's
  // (decision D-PEOPLE-ORDER): no late-start warning, and no fallback.
  it('measures the non-QLAC start on the annuitant alone, never on a fallback person', () => {
    const account = annuity('qualified', 10, 'fund', {
      ownerPersonId: 'missing-owner',
      startAge: 100,
      purchase: {
        year: YEAR,
        premium: 10,
        fundingAccountId: 'fund',
        taxQualification: 'qualified',
      },
    })
    const row = call([account], [funding('traditional', 10)])[0]!
    if (row.kind !== 'purchase') throw new Error('expected purchase')
    expect(row.warnings).toEqual([])
    const named = call([{ ...account, ownerPersonId: PRIMARY.id }], [funding('traditional', 10)])[0]!
    if (named.kind !== 'purchase') throw new Error('expected purchase')
    expect(named.warnings).toEqual([LATE_NON_QLAC_QUALIFIED_START_WARNING])
  })

  it('refuses an annuity that names no annuitant (a parsed plan names one on every annuity)', () => {
    const account = annuity('qualified', 10, 'fund', {
      ownerPersonId: null,
      purchase: { year: YEAR, premium: 10, fundingAccountId: 'fund', taxQualification: 'qualified' },
    })
    expect(() => call([account], [funding('traditional', 10)])).toThrow(/names no owner/)
  })

  it('gates late-start warnings by qualification and QLAC shape', () => {
    const purchase = (
      taxQualification: 'qualified' | 'nonQualified',
      qlac?: true,
    ) => ({
      year: YEAR,
      premium: 300,
      fundingAccountId: 'fund',
      taxQualification,
      ...(qlac === true ? { qlac: true as const } : {}),
    })
    const rows = call([
      annuity('qualified-qlac-at-age-85', 300, 'fund', {
        startAge: 85,
        purchase: purchase('qualified', true),
      }),
      annuity('nonqualified-qlac-late', 300, 'fund', {
        startAge: 100,
        purchase: purchase('nonQualified', true),
      }),
      annuity('qualified-nonqlac-late', 300, 'fund', {
        startAge: 100,
        purchase: purchase('qualified'),
      }),
      annuity('nonqualified-nonqlac-late', 300, 'fund', {
        startAge: 100,
        purchase: purchase('nonQualified'),
      }),
    ], [funding('traditional', 2_000)], {
      qlacPremiumCap: 100,
      limitGrowth: 2,
    })
    const actual = rows.map((row) => {
      if (row.kind !== 'purchase') throw new Error('expected purchase')
      return row.warnings
    })
    // Both QLACs belong to one owner, so the second is measured against what
    // the first left of that owner's cap (Treas. Reg. 1.401(a)(9)-6(q)(2)(ii)):
    // the first spent all $200, leaving $0.
    expect(actual).toEqual([
      ['A QLAC premium above the $200 cap was reduced to the cap (the excess is not QLAC-eligible).'],
      ['A QLAC premium above the $0 left of its owner\'s $200 cap was reduced to that amount (premiums already paid for the owner\'s other QLACs count against the cap; the excess is not QLAC-eligible).'],
      [LATE_NON_QLAC_QUALIFIED_START_WARNING],
      [],
    ])
  })

  it('warns only beyond the shared half-cent tolerance and retains zero rows', () => {
    const within = call(
      [annuity('within', 100 + ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS)],
      [funding('cash', 100)],
    )[0]!
    const short = call(
      [annuity(
        'short',
        100 + ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS + Number.EPSILON * 100,
      )],
      [funding('cash', 100)],
    )[0]!
    const zero = call([annuity('zero', 0)], [funding('cash', 0)])[0]!
    if (
      within.kind !== 'purchase' ||
      short.kind !== 'purchase' ||
      zero.kind !== 'purchase'
    ) throw new Error('expected purchases')
    expect(within.warnings).toEqual([])
    expect(short.warnings).toEqual([ANNUITY_PURCHASE_SHORTFALL_WARNING])
    expect(zero.record.funded).toBe(0)
    expect(zero.debit).toBeNull()
    expect(zero.capitalGainOrLossDelta).toBeNull()
  })
})

describe('annualAnnuityPurchaseFunding — purity and freshness', () => {
  it('mutates no input and retains no state across calls', () => {
    const accounts = [annuity('first', 60), annuity('second', 60)]
    const balances = [funding('taxable', 100, 40)]
    const before = structuredClone({ accounts, balances })
    const first = call(accounts, balances)
    const second = call(accounts, balances)

    expect({ accounts, balances }).toEqual(before)
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
    expect(second[0]).not.toBe(first[0])
    if (first[0]?.kind !== 'purchase' || second[0]?.kind !== 'purchase') {
      throw new Error('expected purchases')
    }
    expect(second[0].record).not.toBe(first[0].record)
    expect(second[0].debit).not.toBe(first[0].debit)
  })
})

// Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): the limitation as of a payment date is the
// indexed cap less the premiums already paid for that contract and for every
// other QLAC purchased for the same individual. Hand figures: cap 100 x growth 2
// = 200 throughout.
describe('annualAnnuityPurchaseFunding — the QLAC cap as one running total per owner', () => {
  const qlac = (id: string, premium: number, fundingAccountId = 'fund', year = YEAR) =>
    annuity(id, premium, fundingAccountId, {
      startAge: 85,
      purchase: { year, premium, fundingAccountId, taxQualification: 'qualified', qlac: true },
    })
  const roomWarning = (room: string, cap: string) =>
    `A QLAC premium above the ${room} left of its owner's ${cap} cap was reduced to that amount (premiums already paid for the owner's other QLACs count against the cap; the excess is not QLAC-eligible).`

  it('measures a purchase against what earlier years already spent, without mutating the input', () => {
    const paid = new Map([[PRIMARY.id, 150]])
    const row = call([qlac('later', 120)], [funding('traditional', 1_000)], {
      qlacPremiumCap: 100,
      limitGrowth: 2,
      qlacPremiumsPaidByOwner: paid,
    })[0]!
    if (row.kind !== 'purchase') throw new Error('expected purchase')
    // 200 - 150 = 50 of room; 70 stays in the funding account.
    expect(row.funded).toBe(50)
    expect(row.closingBalance).toBe(950)
    expect(row.warnings).toEqual([roomWarning('$50', '$200')])
    expect([...paid.entries()]).toEqual([[PRIMARY.id, 150]])
  })

  it('spends the room in Plan order within a year and floors it at zero', () => {
    const rows = call(
      [qlac('first', 120), qlac('second', 120), qlac('third', 30)],
      [funding('traditional', 1_000)],
      { qlacPremiumCap: 100, limitGrowth: 2 },
    )
    const funded = rows.map((row) => {
      if (row.kind !== 'purchase') throw new Error('expected purchase')
      return [row.funded, row.warnings]
    })
    // 120 of 200; then 80 left of 200; then 0 left.
    expect(funded).toEqual([
      [120, []],
      [80, [roomWarning('$80', '$200')]],
      [0, [roomWarning('$0', '$200')]],
    ])
  })

  it('charges only what was funded, so a short first purchase leaves room for the next', () => {
    const rows = call(
      [qlac('short', 150, 'small'), qlac('next', 120, 'large')],
      [funding('traditional', 40, 0, 'small'), funding('traditional', 1_000, 0, 'large')],
      { qlacPremiumCap: 100, limitGrowth: 2 },
    )
    const [short, next] = rows
    if (short?.kind !== 'purchase' || next?.kind !== 'purchase') throw new Error('expected purchases')
    // 40 paid of 150; 200 - 40 = 160 of room covers the whole 120.
    expect(short.funded).toBe(40)
    expect(next.funded).toBe(120)
    expect(next.warnings).toEqual([])
  })

  it('keeps one total per owner of the funding account, never one per household', () => {
    const spouse = { ...PRIMARY, id: 'p2', name: 'Sam' }
    const rows = call(
      [qlac('mine', 150, 'mine-ira'), qlac('theirs', 150, 'their-ira')],
      [
        funding('traditional', 1_000, 0, 'mine-ira'),
        funding('traditional', 1_000, 0, 'their-ira', { ownerPersonId: spouse.id }),
      ],
      {
        qlacPremiumCap: 100,
        limitGrowth: 2,
        peopleById: new Map([[PRIMARY.id, PRIMARY], [spouse.id, spouse]]),
      },
    )
    expect(rows.map((row) => row.kind === 'purchase' ? row.funded : null)).toEqual([150, 150])
  })

  it('keys a premium by the funding owner, then the annuitant, then the contract alone', () => {
    expect(qlacPremiumOwnerKey({ id: 'c', ownerPersonId: 'annuitant' }, { ownerPersonId: 'payer' })).toBe('payer')
    expect(qlacPremiumOwnerKey({ id: 'c', ownerPersonId: 'annuitant' }, { ownerPersonId: null })).toBe('annuitant')
    expect(qlacPremiumOwnerKey({ id: 'c', ownerPersonId: null }, undefined)).not.toBe(
      qlacPremiumOwnerKey({ id: 'd', ownerPersonId: null }, undefined),
    )
  })

  it('seeds the pre-start total in purchase-year order, then Plan order, against each year\'s cap', () => {
    const ira = funding('traditional', 0).account
    const accounts: Account[] = [
      ira,
      qlac('2024-b', 90, 'fund', 2024),
      qlac('2023', 100, 'fund', 2023),
      qlac('2024-a', 90, 'fund', 2024),
      qlac('in-projection', 90, 'fund', 2026),
      qlac('dangling', 90, 'missing', 2023),
      annuity('not-a-qlac', 90, 'fund', { purchase: { year: 2023, premium: 90, fundingAccountId: 'fund', taxQualification: 'qualified' } }),
    ]
    // Caps: 2023 -> 150, 2024 -> 200. 2023: 100 of 150. 2024-b (listed first in
    // the Plan): min(90, 200 - 100) = 90. 2024-a: min(90, 200 - 190) = 10.
    const seeded = qlacPremiumsPaidBeforeProjection(accounts, 2026, (year) => (year === 2023 ? 150 : 200))
    expect([...seeded.eligibleByContract.entries()]).toEqual([
      ['2023', 100],
      ['2024-b', 90],
      ['2024-a', 10],
    ])
    expect([...seeded.byOwner.entries()]).toEqual([[PRIMARY.id, 200]])
  })
})
