import { describe, expect, it } from 'vitest'

import type { ExecuteAnnualQcdsResult } from '../../actions/index.js'
import {
  NO_NAMED_QCD_RMD_RESERVE,
  annualNamedQcdRmdReservable,
  annualNamedQcdRmdReserve,
  annualNamedQcdRmdReserveHolds,
} from './annualNamedQcdRmdReserve.js'

/**
 * The reserve's sizing arithmetic, on hand figures. Each expected value is
 * the worksheet min(gift executed, current-year owned-IRA cash take), with the
 * take net of any April 1 catch-up (Treas. Reg. 1.408-8(g)(1), (b)(3),
 * (e)(1)(i)); the end-to-end projection is pinned in
 * `simulate.namedQcdRmdReserve.test.ts`.
 */

function committedRun(
  gifts: readonly { donor: string; source: string; cents: number; satisfiedCents?: number }[],
): ExecuteAnnualQcdsResult {
  return {
    committed: true,
    evidence: gifts.map((gift) => ({
      donorPersonId: gift.donor,
      sourceAccountId: gift.source,
      executedAmount: gift.cents,
      outcome: 'executed',
      rmdCoordination: { rmdSatisfiedAmount: gift.satisfiedCents ?? 0 },
    })),
  } as unknown as ExecuteAnnualQcdsResult
}

const accounts = [
  { accountId: 'ira-a', ownerPersonId: 'p1', ownedIraThisYear: true, hasSeppElection: false },
  { accountId: 'ira-b', ownerPersonId: 'p1', ownedIraThisYear: true, hasSeppElection: false },
  { accountId: 'k401', ownerPersonId: 'p1', ownedIraThisYear: false, hasSeppElection: false },
  { accountId: 'ira-p2', ownerPersonId: 'p2', ownedIraThisYear: true, hasSeppElection: false },
]
const plannedTakeByAccount = new Map([
  ['ira-a', 6_000],
  ['ira-b', 4_000],
  ['k401', 9_000],
  ['ira-p2', 5_000],
])

describe('annualNamedQcdRmdReservable', () => {
  it('sums only the owner IRAs and nets an April 1 catch-up', () => {
    // p1: 6,000 + 4,000 = 10,000 of IRA take (the 401(k) is not reservable:
    // 408(d)(8)(B) reaches only an IRA), less a 3,000 catch-up = 7,000.
    // p2: 5,000. Rejected: 19,000 for p1 (the 401(k) counted), 10,000 (the
    // catch-up counted).
    const reservable = annualNamedQcdRmdReservable({
      accounts,
      plannedTakeByAccount,
      aprilFirstCatchUpByOwner: new Map([['p1', 3_000]]),
    })
    expect(reservable.get('p1')).toBe(7_000)
    expect(reservable.get('p2')).toBe(5_000)
  })
})

describe('annualNamedQcdRmdReserve', () => {
  const base = { accounts, plannedTakeByAccount, aprilFirstCatchUpByOwner: new Map<string, number>() }

  it('reserves the smaller of the gift and the take, cutting the source first', () => {
    // p1 gives 8,000 from ira-b; take 10,000. Reserve 8,000: ira-b's own 4,000
    // first, then 4,000 of ira-a. Rejected: a cut on ira-a first.
    const result = annualNamedQcdRmdReserve({
      ...base,
      sizingRun: committedRun([{ donor: 'p1', source: 'ira-b', cents: 800_000 }]),
    })
    expect(result.reserveByOwner.get('p1')).toBe(8_000)
    expect(result.cutByAccount.get('ira-b')).toBe(4_000)
    expect(result.cutByAccount.get('ira-a')).toBe(4_000)
    expect(result.cutByAccount.has('k401')).toBe(false)
    expect(result.reserveByOwner.has('p2')).toBe(false)
  })

  it('caps the reserve at the take when the gift is larger', () => {
    // p2 gives 12,000; take 5,000. Reserve 5,000; the other 7,000 is beyond.
    const result = annualNamedQcdRmdReserve({
      ...base,
      sizingRun: committedRun([{ donor: 'p2', source: 'ira-p2', cents: 1_200_000 }]),
    })
    expect(result.reserveByOwner.get('p2')).toBe(5_000)
    expect(result.cutByAccount.get('ira-p2')).toBe(5_000)
  })

  it('reserves nothing for an uncommitted run or a SEPP source', () => {
    expect(annualNamedQcdRmdReserve({ ...base, sizingRun: null }))
      .toBe(NO_NAMED_QCD_RMD_RESERVE)
    expect(annualNamedQcdRmdReserve({
      ...base,
      sizingRun: { committed: false } as unknown as ExecuteAnnualQcdsResult,
    })).toBe(NO_NAMED_QCD_RMD_RESERVE)
    expect(annualNamedQcdRmdReserve({
      ...base,
      accounts: accounts.map((row) =>
        row.accountId === 'ira-a' ? { ...row, hasSeppElection: true } : row),
      sizingRun: committedRun([{ donor: 'p1', source: 'ira-a', cents: 100_000 }]),
    })).toBe(NO_NAMED_QCD_RMD_RESERVE)
  })
})

describe('annualNamedQcdRmdReserveHolds', () => {
  const reserve = {
    reserveByOwner: new Map([['p1', 8_000]]),
    cutByAccount: new Map([['ira-b', 8_000]]),
  }

  it('holds only when the run satisfied at least the reserve, in cents', () => {
    expect(annualNamedQcdRmdReserveHolds(
      committedRun([{ donor: 'p1', source: 'ira-b', cents: 800_000, satisfiedCents: 800_000 }]),
      reserve,
    )).toBe(true)
    expect(annualNamedQcdRmdReserveHolds(
      committedRun([{ donor: 'p1', source: 'ira-b', cents: 800_000, satisfiedCents: 799_999 }]),
      reserve,
    )).toBe(false)
    expect(annualNamedQcdRmdReserveHolds(undefined, reserve)).toBe(false)
    expect(annualNamedQcdRmdReserveHolds(undefined, NO_NAMED_QCD_RMD_RESERVE)).toBe(true)
  })
})
