import { describe, expect, it } from 'vitest'

import type { ExecuteAnnualQcdsResult } from '../../actions/index.js'
import {
  annualNamedQcdRmdReservable,
  annualNamedQcdRmdReserve,
  annualNamedQcdRmdReserveHolds,
  annualNamedQcdRmdSizingCut,
  noNamedQcdRmdReserve,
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
  { accountId: 'ira-a', ownerPersonId: 'p1', ownedIraThisYear: true, seppActiveThisYear: false },
  { accountId: 'ira-b', ownerPersonId: 'p1', ownedIraThisYear: true, seppActiveThisYear: false },
  { accountId: 'k401', ownerPersonId: 'p1', ownedIraThisYear: false, seppActiveThisYear: false },
  { accountId: 'ira-p2', ownerPersonId: 'p2', ownedIraThisYear: true, seppActiveThisYear: false },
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

  it('keeps back on each source the gift it carries before anything else', () => {
    // p1 gives 2,000 from ira-a and 4,000 from ira-b; takes 6,000 and 4,000.
    // Reserve min(6,000, 10,000) = 6,000: ira-a keeps back its 2,000 gift,
    // ira-b its 4,000. Rejected (ledger order alone): 6,000 on ira-a and
    // nothing on ira-b, which leaves ira-b's own take to empty it under its
    // 4,000 gift.
    const result = annualNamedQcdRmdReserve({
      ...base,
      sizingRun: committedRun([
        { donor: 'p1', source: 'ira-a', cents: 200_000 },
        { donor: 'p1', source: 'ira-b', cents: 400_000 },
      ]),
    })
    expect(result.reserveByOwner.get('p1')).toBe(6_000)
    expect(result.cutByAccount.get('ira-a')).toBe(2_000)
    expect(result.cutByAccount.get('ira-b')).toBe(4_000)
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

  it('reserves nothing for an uncommitted run or a source paying a SEPP series', () => {
    const none = noNamedQcdRmdReserve()
    expect(annualNamedQcdRmdReserve({ ...base, sizingRun: null })).toEqual(none)
    expect(annualNamedQcdRmdReserve({
      ...base,
      sizingRun: { committed: false } as unknown as ExecuteAnnualQcdsResult,
    })).toEqual(none)
    expect(annualNamedQcdRmdReserve({
      ...base,
      accounts: accounts.map((row) =>
        row.accountId === 'ira-a' ? { ...row, seppActiveThisYear: true } : row),
      sizingRun: committedRun([{ donor: 'p1', source: 'ira-a', cents: 100_000 }]),
    })).toEqual(none)
  })

  it('hands every stand-down its own empty maps', () => {
    // A shared stand-down value would let one pass's write reach the next.
    const first = annualNamedQcdRmdReserve({ ...base, sizingRun: null })
    const second = annualNamedQcdRmdReserve({ ...base, sizingRun: null })
    expect(first.reserveByOwner.size).toBe(0)
    expect(first.cutByAccount.size).toBe(0)
    expect(first.cutByAccount).not.toBe(second.cutByAccount)
    expect(first.reserveByOwner).not.toBe(second.reserveByOwner)
  })
})

describe('annualNamedQcdRmdSizingCut', () => {
  it('holds back the whole take of each reserving owner\'s IRAs and nothing else', () => {
    // Sizing shows the most cash the reserve could keep in the IRAs: for p1,
    // ira-a 6,000 and ira-b 4,000; never the 401(k) (not reservable), and
    // nothing for p2, who has no reservable amount in this call. Rejected: a
    // sizing view net of the whole take, which would refuse a gift the full
    // cash take empties its source for.
    const cut = annualNamedQcdRmdSizingCut(
      { accounts, plannedTakeByAccount, aprilFirstCatchUpByOwner: new Map() },
      new Map([['p1', 10_000]]),
    )
    expect([...cut]).toEqual([['ira-a', 6_000], ['ira-b', 4_000]])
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
    expect(annualNamedQcdRmdReserveHolds(undefined, noNamedQcdRmdReserve())).toBe(true)
  })
})
