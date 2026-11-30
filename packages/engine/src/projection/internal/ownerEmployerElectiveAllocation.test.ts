import { describe, expect, it } from 'vitest'

import { describeRule } from '../../rules/describeRule.js'
import { allocateOwnerEmployerElectivesAcrossPlans } from './ownerEmployerElectiveAllocation.js'

const BASE = 24_500
const CATCH_UP = 8_000

describe('allocateOwnerEmployerElectivesAcrossPlans', () => {
  it('keeps one owner-wide §402(g)/§414(v) budget across two employer plans', () => {
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [
        {
          groupKey: 'p1\0plan-a',
          ownerId: 'p1',
          employerPlanId: 'plan-a',
          requests: [
            {
              accountId: 'a-trad',
              type: 'traditional',
              desired: 20_000,
              priorCalendarYearFicaWages: 200_000,
            },
            {
              accountId: 'a-roth',
              type: 'roth',
              desired: 0,
              priorCalendarYearFicaWages: 200_000,
            },
          ],
          prior: {
            status: 'known',
            totalElectiveDeferrals: 10_000,
            designatedRothElectiveDeferrals: 0,
            asOfDate: '2026-06-01',
          },
        },
        {
          groupKey: 'p1\0plan-b',
          ownerId: 'p1',
          employerPlanId: 'plan-b',
          requests: [
            {
              accountId: 'b-trad',
              type: 'traditional',
              desired: 20_000,
              priorCalendarYearFicaWages: 200_000,
            },
            {
              accountId: 'b-roth',
              type: 'roth',
              desired: 0,
              priorCalendarYearFicaWages: 200_000,
            },
          ],
          prior: {
            status: 'known',
            totalElectiveDeferrals: 5_000,
            designatedRothElectiveDeferrals: 0,
            asOfDate: '2026-06-01',
          },
        },
      ],
      contributionYear: 2026,
      baseLimit: BASE,
      catchUpLimit: CATCH_UP,
      wageThreshold: 150_000,
      compensationByOwner: new Map([['p1', 200_000]]),
    })

    let incrementalTotal = 0
    for (const amount of result.allocatedByAccountId.values()) incrementalTotal += amount
    // Priors already consumed 15,000 of the 32,500 owner annual budget.
    expect(incrementalTotal).toBeLessThanOrEqual(BASE + CATCH_UP - 15_000 + 1e-9)
    expect(incrementalTotal).toBeGreaterThan(0)
  })

  it('keeps per-plan Roth catch-up destinations and does not cross-redirect', () => {
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [
        {
          groupKey: 'p1\0plan-a',
          ownerId: 'p1',
          employerPlanId: 'plan-a',
          requests: [
            {
              accountId: 'a-trad',
              type: 'traditional',
              desired: 30_000,
              priorCalendarYearFicaWages: 200_000,
            },
            {
              accountId: 'a-roth',
              type: 'roth',
              desired: 0,
              priorCalendarYearFicaWages: 200_000,
            },
          ],
        },
        {
          groupKey: 'p1\0plan-b',
          ownerId: 'p1',
          employerPlanId: 'plan-b',
          requests: [
            {
              accountId: 'b-trad',
              type: 'traditional',
              desired: 30_000,
              priorCalendarYearFicaWages: 200_000,
            },
            {
              accountId: 'b-roth',
              type: 'roth',
              desired: 0,
              priorCalendarYearFicaWages: 200_000,
            },
          ],
        },
      ],
      contributionYear: 2026,
      baseLimit: BASE,
      catchUpLimit: CATCH_UP,
      wageThreshold: 150_000,
      compensationByOwner: new Map([['p1', 200_000]]),
    })

    const planA = result.allocationByGroupKey.get('p1\0plan-a')!
    const planB = result.allocationByGroupKey.get('p1\0plan-b')!
    expect(planA.catchUpRothAccountId).toBe('a-roth')
    expect(planB.catchUpRothAccountId).toBe('b-roth')
    expect(planA.redirectedCatchUpBySource.has('b-trad')).toBe(false)
    expect(planB.redirectedCatchUpBySource.has('a-trad')).toBe(false)
    // Owner merge must not publish a single cross-plan Roth destination.
    expect(result.allocationByOwner.get('p1')!.catchUpRothAccountId).toBeUndefined()
  })

  it('treats missing history on an explicit plan id as unknown, not known zero', () => {
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [
        {
          groupKey: 'p1\0plan-a',
          ownerId: 'p1',
          employerPlanId: 'plan-a',
          requests: [
            {
              accountId: 'a-trad',
              type: 'traditional',
              desired: 5_000,
              priorCalendarYearFicaWages: 200_000,
            },
          ],
          prior: { status: 'unknown' },
        },
      ],
      contributionYear: 2026,
      baseLimit: BASE,
      catchUpLimit: CATCH_UP,
      wageThreshold: 150_000,
      compensationByOwner: new Map([['p1', 200_000]]),
    })
    const allocation = result.allocationByGroupKey.get('p1\0plan-a')!
    expect(allocation.priorContributionsStatus).toBe('unknown')
    expect(allocation.additionalRothCatchUpStillRequired).toBeNull()
  })
})


it.each([{ compensation: 200000, expected: 24500 }, { compensation: 30000, expected: 22000 }])(
  'preserves real prior Roth/total without consuming it twice (compensation $compensation)', ({ compensation, expected }) => {
    // IRC402(g)/414(v):8000 actual YTD Roth +24500 requested =32500 annual.
    // With30000 compensation only22000 additional dollars fit. Prior Roth
    // already covers the8000 mandate; there is no new Roth redirection.
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [{ groupKey: 'p/plan', ownerId: 'p', employerPlanId: 'plan',
        prior: { status: 'known', designatedRothElectiveDeferrals: 8000,
          totalElectiveDeferrals: 8000, asOfDate: '2026-06-01' },
        requests: [{ accountId: 'traditional', type: 'traditional', desired: 24500, priorCalendarYearFicaWages: 200000 },
          { accountId: 'roth', type: 'roth', desired: 0, priorCalendarYearFicaWages: 200000 }] }],
      contributionYear: 2026, baseLimit: BASE, catchUpLimit: CATCH_UP,
      wageThreshold: 150000, compensationByOwner: new Map([['p', compensation]]),
    })
    expect(result.allocatedByAccountId.get('traditional')).toBe(expected)
    expect(result.allocatedByAccountId.get('roth') ?? 0).toBe(0)
    expect(result.allocationByGroupKey.get('p/plan')?.priorContributionsStatus).toBe('known')
  })

it('retains actual over-compensation history rather than creating incremental room', () => {
  const result = allocateOwnerEmployerElectivesAcrossPlans({
    groups: [{ groupKey: 'p/plan', ownerId: 'p', employerPlanId: 'plan',
      prior: { status: 'known', designatedRothElectiveDeferrals: 8000,
        totalElectiveDeferrals: 35000, asOfDate: '2026-06-01' },
      requests: [{ accountId: 'traditional', type: 'traditional', desired: 100, priorCalendarYearFicaWages: 200000 }] }],
    contributionYear: 2026, baseLimit: BASE, catchUpLimit: CATCH_UP,
    wageThreshold: 150000, compensationByOwner: new Map([['p', 30000]]),
  })
  expect([...result.allocatedByAccountId.values()].reduce((sum, amount) => sum + amount, 0)).toBe(0)
})

// Two employer plans of one owner, each with verified year-to-date history.
// Section 402(g)(1) and (g)(3) make the elective deferral limit the
// individual's, aggregated over every plan, and section 414(v)(2)(B) adds the
// catch-up on top: 24,500 + 8,000 = 32,500 for the year in all. Plan A
// already took 10,000 and plan B 5,000, so 32,500 - 15,000 = 17,500 of room
// is left for the year, and plan A (first by groupKey; which plan takes the
// room is the module's ordering convention, not a statutory rule) asks for
// 20,000 while plan B asks for nothing more. Wages are under the Roth
// catch-up threshold, so no Roth routing is involved.
//   each prior counted once:          17,500 (32,500 - 10,000 - 5,000)
//   other plans' priors ignored:      20,000 (32,500 - 10,000 leaves 22,500)
//   plan A's own prior counted twice:  7,500 (32,500 - 15,000 - 10,000)
describeRule('irc-402-g-1-elective-deferral-aggregate', {
  readings: { eachPriorCountedOnce: 17_500, otherPlansPriorsIgnored: 20_000, ownPriorCountedTwice: 7_500 },
  accepted: 'eachPriorCountedOnce',
  note: 'known priors of every plan consume the owner budget exactly once',
}, ({ accepted, readings }) => {
  it('leaves 17,500 of room after 10,000 and 5,000 already deferred in two plans', () => {
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [
        {
          groupKey: 'p1\0plan-a', ownerId: 'p1', employerPlanId: 'plan-a',
          requests: [{ accountId: 'a-trad', type: 'traditional', desired: 20_000, priorCalendarYearFicaWages: 100_000 }],
          prior: { status: 'known', totalElectiveDeferrals: 10_000, designatedRothElectiveDeferrals: 0, asOfDate: '2026-06-01' },
        },
        {
          groupKey: 'p1\0plan-b', ownerId: 'p1', employerPlanId: 'plan-b',
          requests: [{ accountId: 'b-trad', type: 'traditional', desired: 0, priorCalendarYearFicaWages: 100_000 }],
          prior: { status: 'known', totalElectiveDeferrals: 5_000, designatedRothElectiveDeferrals: 0, asOfDate: '2026-06-01' },
        },
      ],
      contributionYear: 2026,
      baseLimit: BASE,
      catchUpLimit: CATCH_UP,
      wageThreshold: 150_000,
      compensationByOwner: new Map([['p1', 200_000]]),
    })
    const planA = result.allocatedByAccountId.get('a-trad')
    expect(planA).toBe(accepted)
    expect(planA).not.toBe(readings.otherPlansPriorsIgnored)
    expect(planA).not.toBe(readings.ownPriorCountedTwice)
    expect(result.allocatedByAccountId.get('b-trad') ?? 0).toBe(0)
  })
})

// A high earner (200,000 of prior-year FICA wages, over the 150,000
// threshold) with two plans. Plan A already holds 8,000 of designated Roth
// deferrals this year and asks for nothing more; plan B has no history and
// asks for 24,500 pre-tax. The owner's 32,500 less plan A's 8,000 leaves
// 24,500, which plan B takes: 32,500 - 8,000 = 24,500 total, so plan B's base
// slice is 24,500 - 8,000 = 16,500 (the 402(g) amount net of plan A's 8,000)
// and the remaining 8,000 is catch-up. The record reads T.D. 10033,
// 1.414(v)-2(b)(1), plan by plan: only designated Roth deferrals made under
// the plan whose catch-up is being tested count toward its Roth catch-up
// requirement, so plan B's 8,000 catch-up must be designated Roth and moves
// to its own Roth account. Crediting plan A's Roth against plan B would leave
// the whole 24,500 pre-tax.
//   plan-local offset:     b-trad 16,500, b-roth 8,000
//   cross-plan credit:     b-trad 24,500, b-roth 0
describeRule('irc-414-v-2-d-6-prior-designated-roth-offset', {
  readings: { planLocalOffset: [16_500, 8_000], crossPlanCredit: [24_500, 0] },
  accepted: 'planLocalOffset',
  note: 'another plan’s prior designated Roth does not offset this plan’s Roth catch-up',
}, ({ accepted, readings }) => {
  it('routes plan B’s 8,000 catch-up to its own Roth account despite plan A’s prior Roth', () => {
    const result = allocateOwnerEmployerElectivesAcrossPlans({
      groups: [
        {
          groupKey: 'p1\0plan-a', ownerId: 'p1', employerPlanId: 'plan-a',
          requests: [
            { accountId: 'a-trad', type: 'traditional', desired: 0, priorCalendarYearFicaWages: 200_000 },
            { accountId: 'a-roth', type: 'roth', desired: 0, priorCalendarYearFicaWages: 200_000 },
          ],
          prior: { status: 'known', totalElectiveDeferrals: 8_000, designatedRothElectiveDeferrals: 8_000, asOfDate: '2026-06-01' },
        },
        {
          groupKey: 'p1\0plan-b', ownerId: 'p1', employerPlanId: 'plan-b',
          requests: [
            { accountId: 'b-trad', type: 'traditional', desired: 24_500, priorCalendarYearFicaWages: 200_000 },
            { accountId: 'b-roth', type: 'roth', desired: 0, priorCalendarYearFicaWages: 200_000 },
          ],
          prior: { status: 'known', totalElectiveDeferrals: 0, designatedRothElectiveDeferrals: 0, asOfDate: '2026-06-01' },
        },
      ],
      contributionYear: 2026,
      baseLimit: BASE,
      catchUpLimit: CATCH_UP,
      wageThreshold: 150_000,
      compensationByOwner: new Map([['p1', 200_000]]),
    })
    const planB = [result.allocatedByAccountId.get('b-trad') ?? 0, result.allocatedByAccountId.get('b-roth') ?? 0]
    expect(planB).toEqual(accepted)
    expect(planB).not.toEqual(readings.crossPlanCredit)
    expect(result.allocationByGroupKey.get('p1\0plan-b')!.redirectedCatchUpBySource.get('b-trad')).toBe(8_000)
  })
})
