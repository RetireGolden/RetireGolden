import { describe, expect, it } from 'vitest'

import type { Plan } from '../../model/plan.js'
import { simulatePlan } from '../../projection/simulate.js'
import { basePlan, cash, noTax, testIds, validate } from '../../projection/simulate.test-support.js'
import { computePiaFromEarnings, isPiaFromEarningsError } from '../../socialSecurity/piaFromEarnings.js'
import { AWI_BY_YEAR } from '../../socialSecurity/ssaWageData.js'
import { singlePersonPlan } from '../../testing/planFixtures.js'
import type { DetectorContext } from '../types.js'
import { ssClaimMilestone } from './ssClaimMilestone.js'

type StreamSource = 'own-retirement' | 'ssdi' | 'spousal' | 'survivor' | 'none'

function withSsStreams(
  years: Array<{
    year: number
    people: { personId: string; ageAttained: number; alive: boolean }[]
    socialSecurityStreams?: {
      personId: string
      streamId: string
      source: StreamSource
      annualAmount: number
      claimInForce: boolean
      preWithholdingAnnual: number
      isSpousalSurvivorGateStream: boolean
    }[]
  }>,
  personId: string,
  streamId: string,
  firstClaimYear: number,
  annualAmount = 24_000,
  source: StreamSource = 'own-retirement',
  options: { claimInForceWithZeroPay?: boolean } = {},
) {
  for (const year of years) {
    const prior = (year.socialSecurityStreams ?? []).filter(
      (entry) => !(entry.personId === personId && entry.streamId === streamId),
    )
    const inForce = year.year >= firstClaimYear
    const pay = inForce
      ? (options.claimInForceWithZeroPay ? 0 : annualAmount)
      : 0
    year.socialSecurityStreams = [
      ...prior,
      {
        personId,
        streamId,
        source: inForce ? source : 'none',
        annualAmount: pay,
        claimInForce: inForce,
        preWithholdingAnnual: inForce ? annualAmount : 0,
        isSpousalSurvivorGateStream: true,
      },
    ]
  }
}

function context(ageAtStart = 67, claimYears = 67, claimMonths = 6, includesClaimYear = true): DetectorContext {
  const plan = singlePersonPlan({ dob: '1960-01-01' })
  plan.incomes = [
    {
      id: 'ss',
      type: 'socialSecurity',
      personId: 'p1',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: claimYears, months: claimMonths },
    },
  ] as never
  const finalYear = includesClaimYear ? Math.max(2026, 1960 + claimYears) : 2026
  const years = Array.from({ length: finalYear - 2026 + 1 }, (_, offset) => ({
    year: 2026 + offset,
    people: [{ personId: 'p1', ageAttained: ageAtStart + offset, alive: true }],
  }))
  const firstClaimYear = 1960 + claimYears
  if (includesClaimYear) {
    withSsStreams(years, 'p1', 'ss', firstClaimYear)
  } else {
    withSsStreams(years, 'p1', 'ss', 9999)
  }
  return {
    plan,
    params: { year: 2026 },
    projection: {
      startYear: 2026,
      result: { years },
    },
  } as unknown as DetectorContext
}

describe('Social Security claim milestone detector', () => {
  it('flags a claim within one year as attention with exact claim evidence', () => {
    const card = ssClaimMilestone.screen(context())

    // Published first claim-in-force year = 2027 (dobYear + claimAge.years).
    expect(card).toMatchObject({
      severity: 'attention',
      plannerRoute: 'social-security-analysis',
      evidence: [
        { label: "Pat's modeled claim age (configured filing age)", value: '67 years 6 months' },
        { label: "Pat's attained age in first payable year", value: '67', year: 2027 },
        { label: 'Age at projection start (2026)', value: '67', year: 2026 },
        { label: 'Modeled first claim year (claim in force; partial when claim months > 0)', value: '2027', year: 2027 },
        { label: "Pat's modeled benefit in first claim year (own retirement)", value: '$24,000', year: 2027 },
      ],
    })
  })

  it('uses the published first claim-in-force year for non-January birthdays', () => {
    const ctx = context()
    ctx.plan.household.people[0]!.dob = '1960-11-15'
    const card = ssClaimMilestone.screen(ctx)
    // Milestone year is the published first claim-in-force year (2027).
    expect(card?.evidence.find((e) => e.label.startsWith('Modeled first claim year'))?.value).toBe('2027')
  })

  it('uses info for a decision two model years away and stays silent just beyond two years', () => {
    expect(ssClaimMilestone.screen(context(66, 68, 0))?.severity).toBe('info')
    expect(ssClaimMilestone.screen(context(67, 69, 1))).toBeNull()
  })

  it('stays silent when the published benefit source is SSDI', () => {
    const ctx = context()
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 24_000, 'ssdi')
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number } }
    income.disability = { onsetAge: 60 }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires when disability.onsetAge is at/after FRA (invalid SSDI falls through to retirement)', () => {
    // simulate treats onsetAge >= FRA as invalid SSDI metadata and publishes
    // normal own-retirement — never source `ssdi`. The detector must not
    // suppress that stream as an automatic FRA conversion.
    const ctx = context(66, 67, 0)
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number }; piaMonthly: number }
    income.disability = { onsetAge: 70 } // FRA for 1960 birth is 67
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    // Truthful publication: own-retirement only (no ssdi year), claim in 2027.
    withSsStreams(years, 'p1', 'ss', 2027, 24_000, 'own-retirement')

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (own retirement)",
          value: '$24,000',
          year: 2027,
        },
      ]),
    })
  })

  it('uses effectiveBirthYear for the disability FRA gate (1960-01-01 → FRA 66y10m, October 2026)', () => {
    // Jan-1 DOB uses prior calendar year for FRA. 1960-01-01 → effective 1959 →
    // FRA 66y10m, attained in October 2026 (the day-before-birthday rule). A
    // May 2026 onset is first payable in November 2026, after that month, so
    // there is no disability benefit. Calendar-year FRA for 1960 is 67
    // (January 2027); without the Jan-1 rule, November would wrongly count as
    // a disability month and suppress a horizon-start own-retirement stream as
    // an automatic FRA conversion. claimAge.years = 67 so the claim-age
    // pre-horizon arm (age > claimAge.years) does not fire at age 67 — only the
    // disability FRA gate can suppress.
    const ctx = context(67, 67, 0)
    expect(ctx.plan.household.people[0]!.dob).toBe('1960-01-01')
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number; onsetMonth?: number }; piaMonthly: number }
    income.disability = { onsetAge: 66, onsetMonth: 5 }
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'own-retirement',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    // November 2026 is not before the October 2026 FRA month → not a
    // conversion suppress. Without effectiveBirthYear it would be (January 2027).
    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
    })
  })

  it('stays silent when the first payable disability month falls in the FRA year (no SSDI year before it)', () => {
    // Born 1960-06-15: FRA 67 in June 2027. A November 2026 onset has December
    // to April as its waiting period and May 2027 as its one disability month,
    // so 2027 pays May plus June to December and publishes own-retirement (the
    // benefit in force at year end) with no earlier ssdi year. That is the
    // automatic conversion, not a filing decision.
    const ctx = context(66, 67, 0)
    ctx.plan.household.people[0]!.dob = '1960-06-15'
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number; onsetMonth?: number }; piaMonthly: number }
    income.disability = { onsetAge: 66, onsetMonth: 11 }
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 16_000, 'own-retirement')

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when SSDI converts to own-retirement at FRA (no application)', () => {
    // Pre-FRA years publish source ssdi; FRA year publishes own-retirement for
    // the same dollars. That conversion is not a filing decision.
    const ctx = context(66, 67, 0)
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number }; piaMonthly: number }
    income.disability = { onsetAge: 55 }
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      const atFra = year.year >= 2027
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: atFra ? 'own-retirement' : 'ssdi',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when post-FRA converted own-retirement is already in force at horizon start', () => {
    // Horizon starts at FRA with source own-retirement on a disability stream —
    // automatic conversion already happened; not a claim milestone.
    const ctx = context(67, 67, 0)
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number }; piaMonthly: number }
    income.disability = { onsetAge: 55 }
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'own-retirement',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when an SSDI-at-start stream later transitions to survivor', () => {
    // Stream already paying SSDI at horizon start; source becomes 'survivor' later.
    // That is not a new filing decision — pre-horizon must include SSDI-at-start rows.
    const ctx = context(55, 67, 0)
    const income = ctx.plan.incomes[0] as { disability?: { onsetAge: number }; piaMonthly: number }
    income.disability = { onsetAge: 50 }
    income.piaMonthly = 2_000
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      const survivor = year.year >= 2027
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: survivor ? 'survivor' : 'ssdi',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires when a zero-benefit SSDI stream at start later pays an auxiliary claim', () => {
    // Zero-PIA SSDI can publish claim-in-force with $0/$0 at horizon start.
    // That is not "already claimed" — a later positive auxiliary (spousal)
    // claim on the same stream must still surface.
    const ctx = context(66, 62, 0)
    const income = ctx.plan.incomes[0] as {
      disability?: { onsetAge: number }
      piaMonthly: number
    }
    income.disability = { onsetAge: 50 }
    income.piaMonthly = 0
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-spouse',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 70, months: 0 },
    } as never)
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => ({
      year: 2026 + offset,
      people: [
        { personId: 'p1', ageAttained: 66 + offset, alive: true },
        { personId: 'p2', ageAttained: 66 + offset, alive: true },
      ],
      socialSecurityStreams: [] as {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[],
    })) as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      const auxiliary = year.year >= 2028
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: auxiliary ? 'spousal' : 'ssdi',
          annualAmount: auxiliary ? 12_000 : 0,
          claimInForce: true,
          preWithholdingAnnual: auxiliary ? 12_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2028 },
      ]),
    })
  })

  it('fires for a claim at 68 years 1 month exactly two model years away', () => {
    const card = ssClaimMilestone.screen(context(66, 68, 1))

    expect(card?.severity).toBe('info')
    expect(card?.evidence).toContainEqual({
      label: "Pat's modeled claim age (configured filing age)",
      value: '68 years 1 month',
    })
    expect(card?.evidence).toContainEqual({
      label: "Pat's attained age in first payable year",
      value: '68',
      year: 2028,
    })
    expect(card?.evidence).toContainEqual({
      label: 'Modeled first claim year (claim in force; partial when claim months > 0)',
      value: '2028',
      year: 2028,
    })
  })

  it('stays silent when the published claim never becomes in force', () => {
    const ctx = context()
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 9999)
    const income = ctx.plan.incomes[0] as { piaMonthly: number | null; earnings: unknown[] | null }
    income.piaMonthly = null
    income.earnings = null

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when claim is never in force across the horizon', () => {
    const ctx = context()
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 9999)

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires when claim is in force even if earnings-test withholding zeros the paid amount', () => {
    const ctx = context()
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 24_000, 'own-retirement', {
      claimInForceWithZeroPay: true,
    })

    const card = ssClaimMilestone.screen(ctx)
    expect(card).toMatchObject({
      severity: 'attention',
    })
    // Fully withheld: pre-withholding (claim-age-sensitive) and paid $0, ≤5 evidence.
    expect(card?.evidence).toEqual(
      expect.arrayContaining([
        {
          label: "Pat's pre-withholding modeled benefit in first claim year (own retirement)",
          value: '$24,000',
          year: 2027,
        },
        {
          label:
            "Pat's paid amount in first claim year (earnings test / SGA withheld to $0; own retirement)",
          value: '$0',
          year: 2027,
        },
      ]),
    )
    expect(card?.evidence.length).toBeLessThanOrEqual(5)
    // Age-at-start is omitted to stay within the GOVERNANCE cap when dual benefit rows are present.
    expect(card?.evidence.some((e) => e.label.startsWith('Age at projection start'))).toBe(false)
  })

  it('stays silent for a pre-horizon claim already in force at the start year', () => {
    // Claim age 62; person is 70 at horizon start — first published in-force row
    // is year 0 of the projection, but the filing decision already happened.
    const ctx = context(70, 62, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    // context() sets first claim year to dobYear + claimYears = 2022; force
    // in-horizon continuation from the start year instead.
    withSsStreams(years, 'p1', 'ss', 2026, 24_000, 'own-retirement')

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when claim is in force but nothing is modeled pre-withholding', () => {
    // $0 paid with $0 pre-withholding is not an earnings-test story — unmodeled.
    // Claim age year is 2022 (dob 1960 + 62); in-horizon zeros have no filing-age
    // transition, so the unmodeled-zero skip applies (distinct from override filing).
    const ctx = context(70, 62, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'own-retirement',
          annualAmount: 0,
          claimInForce: true,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires for a spousal-source claim from the published first claim-in-force year', () => {
    const ctx = context(66, 68, 0)
    const income = ctx.plan.incomes[0] as { piaMonthly: number }
    income.piaMonthly = 0
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-spouse',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 70, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people.push({ personId: 'p2', ageAttained: year.year - 1960, alive: true })
    }
    withSsStreams(years, 'p1', 'ss', 2028, 12_000, 'spousal')
    withSsStreams(years, 'p2', 'ss-spouse', 9999)

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
      evidence: expect.arrayContaining([
        { label: 'Modeled first claim year (claim in force)', value: '2028', year: 2028 },
      ]),
    })
  })

  it('uses the published first claim-in-force year for a survivor-source benefit', () => {
    const ctx = context(66, 68, 0)
    const income = ctx.plan.incomes[0] as { piaMonthly: number }
    income.piaMonthly = 0
    ctx.plan.household.people.push({
      id: 'p2', name: 'Sam', dob: '1960-01-01', sex: 'average', retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-spouse', type: 'socialSecurity', personId: 'p2', piaMonthly: 2_000,
      earnings: null, claimAge: { years: 68, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people.push({ personId: 'p2', ageAttained: year.year - 1960, alive: year.year < 2028 })
    }
    withSsStreams(years, 'p1', 'ss', 2028, 24_000, 'survivor')

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (survivor)", value: '$24,000', year: 2028 },
      ]),
    })
  })

  it('stays silent when a published claim starts beyond the two-year window', () => {
    const ctx = context(66, 68, 0)
    const income = ctx.plan.incomes[0] as { piaMonthly: number }
    income.piaMonthly = 0
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2030, 12_000, 'spousal')

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires for a former-spouse spousal source from published stream activity', () => {
    const ctx = context(66, 68, 0)
    const income = ctx.plan.incomes[0] as { piaMonthly: number; formerSpouses?: unknown[] }
    income.piaMonthly = 0
    income.formerSpouses = [{
      id: 'former-spouse',
      relationship: 'divorced',
      dob: '1950-01-01',
      piaMonthly: 2_000,
      marriageYears: 12,
      remarriedAtAge: null,
    }]
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2028, 12_000, 'spousal')

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
    })
  })

  it('fires when a living former spouse first reaches eligibility age 62 at the start year', () => {
    // Claimant already past own claim age; first positive spousal at horizon start
    // because the living former spouse turns 62 in 2026 — enabling event at start,
    // not pre-horizon already-paying.
    const ctx = context(66, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            // Age 62 at start year 2026 → first eligibility year.
            dob: '1964-01-01',
            piaMonthly: 2_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 12_000,
          claimInForce: true,
          preWithholdingAnnual: 12_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2026 },
      ]),
    })
  })

  it('stays silent when former-spouse spousal is already paying and the ex was eligible pre-horizon', () => {
    // Living former spouse already well past 62 before start — enabling event
    // predates the horizon; positive spousal at start is already-paying.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01', // age 76 at 2026
            piaMonthly: 2_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 12_000,
          claimInForce: true,
          preWithholdingAnnual: 12_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when already-paying former-spouse spousal wins over earnings-resolved own PIA', () => {
    // piaMonthly null but usable earnings: winning-anchor prior-year comparison
    // must resolve own PIA through the earnings path (same as the sim) before
    // comparing to the former-spouse benefit. Null PIA alone used to short-
    // circuit and misclassify the start-row spousal as a NEW entitlement.
    const earnings = []
    for (let y = 1984; y <= 2023; y++) earnings.push({ year: y, amount: 5_000 })
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01', // age 76 at 2026 — eligible well before start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when already-paying former-spouse spousal has null own PIA and no usable earnings', () => {
    // Claim age pre-horizon; living former already eligible pre-horizon; published
    // payable aux at start. Without entered PIA or earnings the detector cannot
    // prove a prior-year win over own — but the enabler predates the horizon, so
    // the start-year aux is already-paying (enabling-event rule), not a new claim.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01', // age 76 at 2026 — eligible well before start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('does not treat an ineligible living former spouse as a pre-horizon enabling event', () => {
    // Age-only gate would treat a long-ago-born ex as already-eligible pre-horizon
    // even when marriageYears < 10 cannot enable divorced-spousal under
    // maritalBenefitFor. Positive spousal at start must still surface.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01', // age 76 at 2026 — age-only would pass
            piaMonthly: 2_000,
            marriageYears: 9, // short of DIVORCED_MIN_MARRIAGE_YEARS
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 12_000,
          claimInForce: true,
          preWithholdingAnnual: 12_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
      ]),
    })
  })

  it('does not treat an eligible low-PIA former spouse as already-paying when they never won over own', () => {
    // Older eligible ex produces less than own benefit pre-horizon; a second
    // high-PIA ex turns 62 at start and causes the first actual spousal payment.
    // Eligibility alone would suppress the NEW start-year entitlement.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000, // own > 50% of low-PIA ex
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'low-pia-ex',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before start
            piaMonthly: 500, // 50% * factor << own
            marriageYears: 12,
            remarriedAtAge: null,
          },
          {
            id: 'high-pia-ex',
            relationship: 'divorced',
            dob: '1964-01-01', // turns 62 in 2026 — first eligibility at start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 18_000,
          claimInForce: true,
          preWithholdingAnnual: 18_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
      ]),
    })
  })

  it('stays silent when the projection does not reach a claim-in-force year', () => {
    expect(ssClaimMilestone.screen(context(67, 67, 6, false))).toBeNull()
  })

  it('selects the most imminent qualifying claim in household order', () => {
    const ctx = context(66, 68, 0)
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-p2',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 67, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people.push({ personId: 'p2', ageAttained: year.year - 1960, alive: true })
    }
    withSsStreams(years, 'p1', 'ss', 2028)
    withSsStreams(years, 'p2', 'ss-p2', 2027)

    expect(ssClaimMilestone.screen(ctx)?.title).toBe("Sam's Social Security claim is imminent")
  })

  it('attributes claim-age evidence to the stream that is claim-in-force', () => {
    const ctx = context(66, 68, 0)
    ctx.plan.incomes.push({
      id: 'ss-imminent',
      type: 'socialSecurity',
      personId: 'p1',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 67, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    // Only the imminent stream is claim-in-force in 2027; the later-claim stream is not.
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p1',
          streamId: 'ss-imminent',
          source: year.year >= 2027 ? 'own-retirement' : 'none',
          annualAmount: year.year >= 2027 ? 24_000 : 0,
          claimInForce: year.year >= 2027,
          preWithholdingAnnual: year.year >= 2027 ? 24_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '67 years 0 months' },
        { label: "Pat's attained age in first payable year", value: '67', year: 2027 },
      ]),
    })
  })

  it('prefers a positive-paying sibling over a zero-pay gate stream in the same claim year', () => {
    // Own-retirement pays; a zero-PIA spousal/survivor gate stream also becomes
    // claim-in-force the same year — report the paying stream and its amounts.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-own',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
      {
        id: 'ss-gate',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      const inForce = year.year >= 2027
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-gate',
          source: inForce ? 'spousal' : 'none',
          annualAmount: 0,
          claimInForce: inForce,
          preWithholdingAnnual: inForce ? 0 : 0,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p1',
          streamId: 'ss-own',
          source: inForce ? 'own-retirement' : 'none',
          annualAmount: inForce ? 24_000 : 0,
          claimInForce: inForce,
          preWithholdingAnnual: inForce ? 24_000 : 0,
          isSpousalSurvivorGateStream: false,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '67 years 0 months' },
        { label: "Pat's attained age in first payable year", value: '67', year: 2027 },
        { label: "Pat's modeled benefit in first claim year (own retirement)", value: '$24,000', year: 2027 },
      ]),
    })
  })

  it('continues past an already-claimed sibling to surface a later imminent stream', () => {
    // Stream A already claimed years ago (in force at horizon start); stream B
    // claims next year. Pre-horizon skip is per stream — B still fires.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-already',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 1_500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
      {
        id: 'ss-imminent',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 71, months: 0 },
      },
    ] as never
    // Extend horizon through the imminent claim year (age 71 → 2027).
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => ({
      year: 2026 + offset,
      people: [{ personId: 'p1', ageAttained: 70 + offset, alive: true }],
      socialSecurityStreams: [
        {
          personId: 'p1',
          streamId: 'ss-already',
          source: 'own-retirement' as StreamSource,
          annualAmount: 18_000,
          claimInForce: true,
          preWithholdingAnnual: 18_000,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p1',
          streamId: 'ss-imminent',
          source: (2026 + offset >= 2027 ? 'own-retirement' : 'none') as StreamSource,
          annualAmount: 2026 + offset >= 2027 ? 24_000 : 0,
          claimInForce: 2026 + offset >= 2027,
          preWithholdingAnnual: 2026 + offset >= 2027 ? 24_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ],
    })) as never

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '71 years 0 months' },
        // dob 1960 → age 67 in 2027 (annual-ledger); fixture people.ageAttained is independent.
        { label: "Pat's attained age in first payable year", value: '67', year: 2027 },
        // age 67 < claimAge 71 → payableMonths 0 (< 12) keeps the partial footnote.
        { label: 'Modeled first claim year (claim in force; partial when claim months > 0)', value: '2027', year: 2027 },
        { label: "Pat's modeled benefit in first claim year (own retirement)", value: '$24,000', year: 2027 },
      ]),
    })
  })

  it('continues past a zero-PIA claim-in-force row to a later positive sibling stream', () => {
    // Zero-PIA stream is claim-in-force with both amounts zero (unmodeled) but its
    // claim-age year (2022 = 1960+62) is pre-horizon — no filing-age transition
    // in-window. A sibling stream starts a positive claim in 2028 — the empty
    // row must not abort the person's search.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-zero-pia',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
      {
        id: 'ss-sibling',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 68, months: 0 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-zero-pia',
            source: 'own-retirement' as StreamSource,
            annualAmount: 0,
            claimInForce: true,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: true,
          },
          {
            personId: 'p1',
            streamId: 'ss-sibling',
            source: (y >= 2028 ? 'own-retirement' : 'none') as StreamSource,
            annualAmount: y >= 2028 ? 24_000 : 0,
            claimInForce: y >= 2028,
            preWithholdingAnnual: y >= 2028 ? 24_000 : 0,
            isSpousalSurvivorGateStream: false,
          },
        ],
      }
    }) as never

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '68 years 0 months' },
        { label: "Pat's attained age in first payable year", value: '68', year: 2028 },
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2028',
          year: 2028,
        },
        { label: "Pat's modeled benefit in first claim year (own retirement)", value: '$24,000', year: 2028 },
      ]),
    })
  })

  it('fires for a claimInForce stream zeroed by auxiliary override at its filing age', () => {
    // Gate stream already pays an auxiliary benefit; sibling own-retirement reaches
    // filing age with claimInForce true while override zeroes source/amounts.
    // Published contract: claimInForce is the filing fact — still a real decision.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-gate',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
      {
        id: 'ss-own',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      const ownFiling = y >= 2027
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-gate',
            source: 'spousal' as StreamSource,
            annualAmount: 12_000,
            claimInForce: true,
            preWithholdingAnnual: 12_000,
            isSpousalSurvivorGateStream: true,
          },
          {
            personId: 'p1',
            streamId: 'ss-own',
            // Override zeroes published source/amounts; claimInForce remains the filing fact.
            source: (ownFiling ? 'none' : 'none') as StreamSource,
            annualAmount: 0,
            claimInForce: ownFiling,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: false,
          },
        ],
      }
    }) as never

    // Gate is already-paying pre-horizon (positive spousal at start past claim age
    // with no household co-person — living former path not used; claim age 62 and
    // age 66). Own stream filing at 2027 still surfaces via filing-age transition.
    // Single household + positive spousal at start: auxiliaryAlreadyPaying needs
    // former spouse or co-person. Without either, former-spouse arm returns true
    // for spousal past claim age → gate is pre-horizon. Own stream fires.
    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '67 years 0 months' },
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2027',
          year: 2027,
        },
        {
          label: "Pat's modeled benefit in first claim year (claim in force; none)",
          value: '$0',
          year: 2027,
        },
      ]),
    })
  })

  it('stays silent for unresolved empty stream rows (source none, not in force)', () => {
    // Unresolved streams publish { source: 'none', claimInForce: false, $0 }.
    // Milestone must treat them as unmodeled, not as filing decisions.
    const ctx = context(66, 68, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: false,
        },
      ]
    }
    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent for a zero-PIA sibling zeroed by auxiliary override at its claim-age year', () => {
    // Pin: aux override pays on the gate stream; a zero-PIA sibling reaches its
    // configured claim year with claimInForce + $0. Override-filing must require
    // a positive own resolved benefit — nothing would pay from this sibling's
    // own record, so the transition stays silent (distinct from positive-PIA
    // override-hidden filing).
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-gate',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
      {
        id: 'ss-zero-sibling',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      const siblingFiling = y >= 2027
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-gate',
            source: 'spousal' as StreamSource,
            annualAmount: 12_000,
            claimInForce: true,
            preWithholdingAnnual: 12_000,
            isSpousalSurvivorGateStream: true,
          },
          {
            personId: 'p1',
            streamId: 'ss-zero-sibling',
            source: 'none' as StreamSource,
            annualAmount: 0,
            claimInForce: siblingFiling,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: false,
          },
        ],
      }
    }) as never

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent for a plain zero-PIA claimInForce row at filing age with no auxiliary', () => {
    // Valid zero-PIA stream: claimInForce true, both amounts $0, configured
    // filing year in horizon — same published shape as override-hidden filing,
    // but no gate stream paying an auxiliary source. Must stay unmodeled.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-zero-pia',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      const atFiling = y >= 2027
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-zero-pia',
            source: (atFiling ? 'own-retirement' : 'none') as StreamSource,
            annualAmount: 0,
            claimInForce: atFiling,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: true,
          },
        ],
      }
    }) as never

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent when an SSDI sibling is zeroed by auxiliary override at its claim-age year', () => {
    // SSDI sets claimInForce at its pay site; auxiliary override then zeroes
    // source/amounts on the sibling. That is not a retirement filing — the
    // override-filing-transition path must exclude SSDI-source-suppressed streams.
    // Former-spouse PIA must beat summed own (incl. the SSDI sibling) so the
    // start-year spousal is already-paying under the same ssOwnByPerson gate
    // the sim uses — otherwise the aux row would look like a NEW entitlement.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-aux',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01',
            piaMonthly: 8_000, // 50% × factor > SSDI $2,000/mo own
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
      {
        id: 'ss-ssdi',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        disability: { onsetAge: 55 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      const atClaimAgeYear = y >= 2027
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-aux',
            source: 'spousal' as StreamSource,
            annualAmount: 36_000,
            claimInForce: true,
            preWithholdingAnnual: 36_000,
            isSpousalSurvivorGateStream: true,
          },
          {
            personId: 'p1',
            streamId: 'ss-ssdi',
            // Override zeroed: claimInForce remains from SSDI pay site; not a filing.
            source: 'none' as StreamSource,
            annualAmount: 0,
            claimInForce: atClaimAgeYear,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: false,
          },
        ],
      }
    }) as never

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('reports attained age at the first payable year when an auxiliary benefit pays after configured claim age', () => {
    // Configured claim age 62; spousal first pays in 2028 when Pat is 68.
    // Claim-age evidence must not be read as the age in the payable year.
    const ctx = context(66, 62, 0)
    const income = ctx.plan.incomes[0] as { piaMonthly: number }
    income.piaMonthly = 0
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-spouse',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 70, months: 0 },
    } as never)
    // context(66, 62) only builds through 2026 (dobYear+claimYears < start); extend to payable year.
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => ({
      year: 2026 + offset,
      people: [
        { personId: 'p1', ageAttained: 66 + offset, alive: true },
        { personId: 'p2', ageAttained: 66 + offset, alive: true },
      ],
      socialSecurityStreams: [] as {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[],
    })) as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2028, 12_000, 'spousal')
    withSsStreams(years, 'p2', 'ss-spouse', 9999)

    const card = ssClaimMilestone.screen(ctx)
    expect(card).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'info',
      rationale: expect.stringContaining('configured claim age of 62 years 0 months'),
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '62 years 0 months' },
        { label: "Pat's attained age in first payable year", value: '68', year: 2028 },
        {
          // Pre-horizon filing age; first payable year receives all 12 months.
          label: 'Modeled first claim year (claim in force)',
          value: '2028',
          year: 2028,
        },
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2028 },
      ]),
    })
    expect(card?.rationale).toContain('attained age 68')
  })

  it('keeps a zero-PIA retirement stream out of pre-horizon so a later auxiliary claim can fire', () => {
    // Stream is claim-in-force at horizon start with both amounts $0 (zero PIA).
    // Pre-horizon must require a positive published amount — same rule as SSDI —
    // so a later auxiliary amount on the same stream still surfaces.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-zero-pia',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      const auxiliary = year.year >= 2027
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-zero-pia',
          source: auxiliary ? 'spousal' : 'own-retirement',
          annualAmount: auxiliary ? 12_000 : 0,
          claimInForce: true,
          preWithholdingAnnual: auxiliary ? 12_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '62 years 0 months' },
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2027 },
      ]),
    })
  })

  it('fires for a first-year auxiliary entitlement when own claim age is pre-horizon', () => {
    // Zero-PIA claimant filed at 62; age 66 at the 2026 horizon. First becomes
    // entitled to a positive spousal amount in the projection's first year when
    // the co-spouse's claim is also first-year (enabling event in year one) —
    // not already-paying pre-horizon. claimAge pre-horizon must not suppress.
    const ctx = context(66, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-zero-pia',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-spouse',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      // Co-spouse first claims in 2026 (age 66 == claim age) — year-one enabling event.
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people.push({ personId: 'p2', ageAttained: year.year - 1960, alive: true })
      const spouseClaiming = year.year >= 2026
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-zero-pia',
          source: spouseClaiming ? 'spousal' : 'none',
          annualAmount: spouseClaiming ? 12_000 : 0,
          claimInForce: spouseClaiming,
          preWithholdingAnnual: spouseClaiming ? 12_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-spouse',
          source: spouseClaiming ? 'own-retirement' : 'none',
          annualAmount: spouseClaiming ? 24_000 : 0,
          claimInForce: spouseClaiming,
          preWithholdingAnnual: spouseClaiming ? 24_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '62 years 0 months' },
        {
          // Filed pre-horizon (claim age 62); first aux year pays all 12 months.
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2026 },
      ]),
    })
  })

  it('stays silent when an auxiliary benefit is already paying at the horizon start', () => {
    // Ordinary couple: both claimed years before the horizon; lower earner has
    // a positive spousal top-up at start. That is already-paying pre-horizon,
    // not a new entitlement transition within the horizon.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-lower',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1954-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-higher',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_500,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      // p1 age 70 at 2026; p2 age 72 at 2026 — both well past claim age.
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true },
        { personId: 'p2', ageAttained: 72 + (year.year - 2026), alive: true },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-lower',
          source: 'spousal',
          annualAmount: 15_000,
          claimInForce: true,
          preWithholdingAnnual: 15_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-higher',
          source: 'own-retirement',
          annualAmount: 30_000,
          claimInForce: true,
          preWithholdingAnnual: 30_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('uses co-spouse last-wins gate stream claim age for already-paying classification', () => {
    // Co-spouse has two streams with unequal claim ages. Plan-order first is
    // early (62); last / gate stream is 66 (first claim year at horizon start).
    // First-wins would wrongly treat age 66 > 62 as pre-horizon enabling;
    // last-wins (ssStreamByPerson / isSpousalSurvivorGateStream) keeps the
    // year-one enabling claim — spousal at start still fires.
    const ctx = context(66, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-zero-pia',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push(
      {
        id: 'ss-spouse-early',
        type: 'socialSecurity',
        personId: 'p2',
        piaMonthly: 1_000,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      } as never,
      {
        id: 'ss-spouse-gate',
        type: 'socialSecurity',
        personId: 'p2',
        piaMonthly: 2_000,
        earnings: null,
        // Gate stream (last-wins): first claim year at horizon start (age 66).
        claimAge: { years: 66, months: 0 },
      } as never,
    )
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people.push({ personId: 'p2', ageAttained: year.year - 1960, alive: true })
      const spouseClaiming = year.year >= 2026
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-zero-pia',
          source: spouseClaiming ? 'spousal' : 'none',
          annualAmount: spouseClaiming ? 12_000 : 0,
          claimInForce: spouseClaiming,
          preWithholdingAnnual: spouseClaiming ? 12_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-spouse-early',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p2',
          streamId: 'ss-spouse-gate',
          source: spouseClaiming ? 'own-retirement' : 'none',
          annualAmount: spouseClaiming ? 24_000 : 0,
          claimInForce: spouseClaiming,
          preWithholdingAnnual: spouseClaiming ? 24_000 : 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$12,000', year: 2026 },
      ]),
    })
  })

  it('fires for survivor at horizon start when co-spouse first deceased year is the start', () => {
    // Claimant past own claim age; co-spouse's first modeled deceased year is
    // the projection start (lifeAge + 1 at start, alive false). Survivor
    // benefit at start is a new entitlement — death-at-start must fire, not
    // be treated as already-paying pre-horizon. Death timing reads published
    // lifeAge / alive flags — not plan planningAge.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-survivor',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    // DOB 1960, lifeAge 65 → last alive 2025, first deceased year 2026 (= start).
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      // Plan planningAge deliberately differs from published lifeAge below —
      // detector must not read this for death timing.
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_500,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      // ageAttained 66 = lifeAge + 1 at 2026 — first deceased year at start.
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 66 + (year.year - 2026), alive: false, lifeAge: 65 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-survivor',
          source: 'survivor',
          annualAmount: 30_000,
          claimInForce: true,
          preWithholdingAnnual: 30_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (survivor)", value: '$30,000', year: 2026 },
      ]),
    })
  })

  it('stays silent for survivor already paying when co-spouse died before the horizon', () => {
    // Co-spouse's first deceased year predates the projection start
    // (ageAttained > lifeAge + 1 at start). Positive survivor at start is
    // already-paying pre-horizon — not a new entitlement.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-survivor',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    // DOB 1960, lifeAge 60 → last alive 2020, first deceased 2021 (before 2026).
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_500,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      // ageAttained 66 > lifeAge + 1 (61) — death-before-start.
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 66 + (year.year - 2026), alive: false, lifeAge: 60 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-survivor',
          source: 'survivor',
          annualAmount: 30_000,
          claimInForce: true,
          preWithholdingAnnual: 30_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent under deathAgeByPersonId override when plan planningAge still looks mid-life', () => {
    // Pin: plan planningAge 95 would classify age 66 as death-at-start
    // (66 === 95+1 is false, but 66 > 96 is also false → old code fired).
    // Published lifeAge 60 (deathAge override) makes 66 > 61 → already paying.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-survivor',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_500,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        // deathAgeByPersonId: 60 — published alive/lifeAge, not plan planningAge 95.
        { personId: 'p2', ageAttained: 66 + (year.year - 2026), alive: false, lifeAge: 60 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-survivor',
          source: 'survivor',
          annualAmount: 30_000,
          claimInForce: true,
          preWithholdingAnnual: 30_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('stays silent for a pre-horizon survivor benefit from a deceased former spouse', () => {
    // Household co-person is alive; survivor is from a deceased former spouse
    // on the claimant's stream (not household co-death). Positive survivor at
    // start past claim age is already-paying, not a new claim.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-survivor',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'ex-deceased',
            relationship: 'deceased',
            dob: '1950-01-01',
            piaMonthly: 2_500,
            marriageYears: 15,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1956-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-current-spouse',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 1_800,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true },
        { personId: 'p2', ageAttained: 70 + (year.year - 2026), alive: true },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-survivor',
          source: 'survivor',
          annualAmount: 18_000,
          claimInForce: true,
          preWithholdingAnnual: 18_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-current-spouse',
          source: 'own-retirement',
          annualAmount: 22_000,
          claimInForce: true,
          preWithholdingAnnual: 22_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('formats sub-dollar positive benefits with cents', () => {
    const ctx = context(66, 67, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 0.4)

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (own retirement)",
          value: '$0.40',
          year: 2027,
        },
      ]),
    })
  })

  it('formats non-integral benefits at and above $0.50 with cents', () => {
    const ctx = context(66, 67, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 0.6)

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (own retirement)",
          value: '$0.60',
          year: 2027,
        },
      ]),
    })
  })

  it('formats larger non-integral benefits with cents and grouping', () => {
    const ctx = context(66, 67, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 1234.56)

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (own retirement)",
          value: '$1,234.56',
          year: 2027,
        },
      ]),
    })
  })

  it('formats claim age with singular year and month forms for 1', () => {
    // Use an imminent claim (2027) with configured filing age 1y 1m solely to
    // exercise formatAge grammar in evidence/rationale.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 1, months: 1 },
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027)

    const card = ssClaimMilestone.screen(ctx)
    expect(card?.evidence[0]).toEqual({
      label: "Pat's modeled claim age (configured filing age)",
      value: '1 year 1 month',
    })
    expect(card?.rationale).toContain('1 year 1 month')
  })

  it('compares former-spouse win against summed own across all claimant streams', () => {
    // Stream with former spouses has zero own PIA; a sibling stream carries a
    // large resolved own benefit. Sim sums both into ssOwnByPerson before the
    // former-spouse replace check — single-stream own would wrongly treat the
    // former benefit as already-winning pre-horizon and suppress a NEW start-
    // year spousal that only appears because a second ex turns 62 at start.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-former-menu',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'low-pia-ex',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before start
            piaMonthly: 500, // 50% << sibling own
            marriageYears: 12,
            remarriedAtAge: null,
          },
          {
            id: 'high-pia-ex',
            relationship: 'divorced',
            dob: '1964-01-01', // turns 62 in 2026 — first win at start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
      {
        id: 'ss-own-sibling',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 2_000, // dominates low-pia-ex alone
        earnings: null,
        claimAge: { years: 62, months: 0 },
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-former-menu',
          source: 'spousal',
          annualAmount: 18_000,
          claimInForce: true,
          preWithholdingAnnual: 18_000,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p1',
          streamId: 'ss-own-sibling',
          source: 'none',
          annualAmount: 0,
          claimInForce: true,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
      ]),
    })
  })

  it('considers best former benefit across split records on all claimant streams', () => {
    // Former-spouse records split across two streams: the start-year published
    // aux lands on the stream whose high-PIA ex first becomes eligible at
    // start, but a sibling stream already carries a pre-horizon winning former.
    // Single-stream formers-only comparison would treat start as NEW and fire;
    // the sim's pass takes the best former across streams against summed own.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-new-ex',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 0,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'new-ex-at-start',
            relationship: 'divorced',
            dob: '1964-01-01', // turns 62 in 2026 — first eligibility at start
            piaMonthly: 4_000, // 50% × 12 = 24_000 > own at start
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
      {
        id: 'ss-prior-ex',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 800, // own annual 9_600; prior ex spousal 12_000 wins pre-horizon
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'already-winning-ex',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before start
            piaMonthly: 2_000, // 50% × 12 = 12_000 > own 9_600
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-new-ex',
          // Larger former at start pays here; siblings zeroed (sim publication).
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p1',
          streamId: 'ss-prior-ex',
          source: 'none',
          annualAmount: 0,
          claimInForce: true,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    // Already-paying former-spouse source (sibling stream's pre-horizon win) —
    // do not re-fire when a second ex becomes eligible at start.
    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('does not treat a zero-PIA prior-year eligible former as an enabler (positive ex first pays at start)', () => {
    // Pin: age-eligible zero-PIA ex could not have paid pre-horizon — must not
    // set anyEligibleFormer / null-own already-paying. A positive-PIA second ex
    // first reaches 62 at start → NEW entitlement fires (same shape as the
    // low-vs-high former menu, with the low ex at piaMonthly 0).
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-former-menu',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'zero-pia-ex',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before start
            piaMonthly: 0, // age-eligible but could not have paid
            marriageYears: 12,
            remarriedAtAge: null,
          },
          {
            id: 'high-pia-ex',
            relationship: 'divorced',
            dob: '1964-01-01', // turns 62 in 2026 — first win at start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-former-menu',
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2026',
          year: 2026,
        },
      ]),
    })
  })

  it('does not treat a former on a not-yet-paying stream as a prior-year enabler', () => {
    // Pin: formers live on a stream whose claim age is first reached at the
    // horizon start (prior year payableMonthsAtAge === 0). The ex is
    // age-eligible and high-PIA, but the sim's former-spouse pass skips
    // streams with no payable months — that record enables nothing pre-horizon.
    // Start-year spousal is a NEW entitlement when the stream begins paying.
    const ctx = context(70, 70, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-late-claim-formers',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 70, months: 0 },
        formerSpouses: [
          {
            id: 'high-pia-ex',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before start
            piaMonthly: 4_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-late-claim-formers',
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: 'Modeled first claim year (claim in force; partial when claim months > 0)',
          value: '2026',
          year: 2026,
        },
      ]),
    })
  })

  it('recognizes auxiliary override paying through a non-gate unresolved stream', () => {
    // Former-spouse pass pays on an unresolved (non-gate) stream and zeros the
    // resolved sibling. Override-recognition must not require the gate marker —
    // published source/amounts identify the aux so the zeroed sibling's filing
    // at claim age still surfaces.
    const ctx = context(66, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-unresolved-aux',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01',
            piaMonthly: 3_000,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
      {
        id: 'ss-own-resolved',
        type: 'socialSecurity',
        personId: 'p1',
        // Below half the ex's 3,000, so the divorced-spouse benefit has an
        // excess to pay (own plus reduced excess, 42 U.S.C. 402(k)(3)(A)).
        piaMonthly: 1_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    ctx.projection.result.years = Array.from({ length: 3 }, (_, offset) => {
      const y = 2026 + offset
      const ownFiling = y >= 2027
      return {
        year: y,
        people: [{ personId: 'p1', ageAttained: 66 + offset, alive: true }],
        socialSecurityStreams: [
          {
            personId: 'p1',
            streamId: 'ss-unresolved-aux',
            // Paying aux on non-gate / unresolved stream (gate is last resolved).
            source: 'spousal' as StreamSource,
            annualAmount: 18_000,
            claimInForce: true,
            preWithholdingAnnual: 18_000,
            isSpousalSurvivorGateStream: false,
          },
          {
            personId: 'p1',
            streamId: 'ss-own-resolved',
            source: 'none' as StreamSource,
            annualAmount: 0,
            claimInForce: ownFiling,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: true,
          },
        ],
      }
    }) as never

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled claim age (configured filing age)", value: '67 years 0 months' },
        {
          label: 'Modeled first claim year (claim in force)',
          value: '2027',
          year: 2027,
        },
        {
          label: "Pat's modeled benefit in first claim year (claim in force; none)",
          value: '$0',
          year: 2027,
        },
      ]),
    })
  })

  it('stays silent for a sub-half-cent published benefit (visible-cent floor)', () => {
    // Amounts in (0, 0.005) render as $0 evidence via Math.round — same floor as
    // missingDataBasis. Must not fire with a "$0" modeled-benefit evidence row.
    const ctx = context(66, 67, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 0.004)

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires at the half-cent visible benefit threshold', () => {
    // 0.005 rounds to $0.01 — guaranteed nonzero rendered amount.
    const ctx = context(66, 67, 0)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    withSsStreams(years, 'p1', 'ss', 2027, 0.005)

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (own retirement)",
          value: '$0.01',
          year: 2027,
        },
      ]),
    })
  })

  it('keeps already-paying former-spouse survivor pre-horizon when household dies at start', () => {
    // Claimant already receives survivor from a deceased FORMER spouse. Household
    // co-spouse's first deceased year is the projection start (death-at-start).
    // Precedence: already-paying former-spouse source stays pre-horizon — do not
    // reclassify as a new household-death entitlement.
    const ctx = context(70, 62, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-survivor',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'ex-deceased',
            relationship: 'deceased',
            dob: '1950-01-01',
            piaMonthly: 2_500,
            marriageYears: 15,
            // Married the current spouse at 60: 20 CFR 404.335(e)(1) lets the survivor benefit be paid while married; a blank age would not.
            remarriedAtAge: 60,
          },
        ],
      },
    ] as never
    // DOB 1960, lifeAge 65 → last alive 2025, first deceased year 2026 (= start).
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1960-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 65, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_500,
      earnings: null,
      claimAge: { years: 66, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 66 + (year.year - 2026), alive: false, lifeAge: 65 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-survivor',
          source: 'survivor',
          annualAmount: 30_000,
          claimInForce: true,
          preWithholdingAnnual: 30_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires death-at-start survivor when former survivor lost to current-spouse spousal pre-horizon (three-way)', () => {
    // Prior-year sources (monthly, unreduced claim ages): own $500, deceased-former
    // survivor $600 (payable while married only because the record shows a
    // remarriage at 60; a blank age would refuse it outright), current-spouse
    // spousal $1,000. Former beats own but loses to current-spouse — former never
    // paid. Household death-at-start is a NEW
    // survivor entitlement and must fire (not former-survivor pre-horizon silence).
    const ctx = context(70, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-claimant',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          {
            id: 'ex-deceased',
            relationship: 'deceased',
            dob: '1950-01-01',
            piaMonthly: 600, // survivor monthly ~600; annual 7_200 > own 6_000
            marriageYears: 15,
            // Married the current spouse at 60: 20 CFR 404.335(e)(1) lets the survivor benefit be paid while married; a blank age would not.
            remarriedAtAge: 60,
          },
        ],
      },
    ] as never
    // DOB 1956, start age 70, lifeAge 69 → first deceased year age 70 = start.
    // Prior year age 69 ≥ claim 67 so current-spouse spousal was claim-eligible.
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1956-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 69, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000, // 50% spousal raw = $1,000/mo; annual 12_000 > former 7_200
      earnings: null,
      claimAge: { years: 67, months: 0 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 70 + (year.year - 2026), alive: false, lifeAge: 69 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-claimant',
          // Household survivor step-up at death-at-start (new entitlement).
          source: 'survivor',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          // ageAtFirstPayableYear = startYear − dobYear (1960) = 66 < claimAge 67
          // → partial-year label even though published survivor pays at start.
          label: 'Modeled first claim year (claim in force; partial when claim months > 0)',
          value: '2026',
          year: 2026,
        },
        {
          label: "Pat's modeled benefit in first claim year (survivor)",
          value: '$24,000',
          year: 2026,
        },
      ]),
    })
  })

  // The prior-year current-spouse competitor on a disabled worker's record
  // (42 U.S.C. 402(c)(1): the spouse of an individual entitled to disability
  // benefits). The three-way household above, with the decedent born
  // 1966-01-01, disabled at 55 (2021, first paid June 2021), claim age 67, and
  // dying at 59 in December 2025, so 2026 is the first deceased year. In 2025
  // he was 59, eight years before his claim age, but paid disability benefits
  // all year, so the current-spouse benefit was paid all year: own 500 plus
  // the excess 1,000 - 500, 1,000 a month (his entered PIA of 2,000 has the
  // 150 percent ceiling, 3,000, room 1,000), 12,000 against the deceased
  // former's 7,200. The former never paid, so the survivor benefit at the start
  // is a new entitlement. Read from the claim age, nothing was paid in 2025,
  // the former's 7,200 beat the own 6,000 and the opening survivor row would be
  // silenced as already paying.
  function disabledDecedentContext(): DetectorContext {
    const ctx = context(70, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-claimant',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          // Married the current spouse at 60: 20 CFR 404.335(e)(1) lets the survivor benefit be paid while married; a blank age would not.
          { id: 'ex-deceased', relationship: 'deceased', dob: '1950-01-01', piaMonthly: 600, marriageYears: 15, remarriedAtAge: 60 },
        ],
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1966-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 59, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-decedent',
      type: 'socialSecurity',
      personId: 'p2',
      piaMonthly: 2_000,
      earnings: null,
      claimAge: { years: 67, months: 0 },
      disability: { onsetAge: 55 },
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 60 + (year.year - 2026), alive: false, lifeAge: 59 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-claimant',
          source: 'survivor',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }
    return ctx
  }

  it('prices the prior-year current-spouse competitor from a disabled worker\'s first disability month, not his claim age', () => {
    expect(ssClaimMilestone.screen(disabledDecedentContext())).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (survivor)", value: '$24,000', year: 2026 },
      ]),
    })
  })

  it('cannot rank the prior-year current-spouse competitor when the disabled worker had wages that year', () => {
    // Wages of 60,000 a year for the decedent: the ledger suspends a disability
    // benefit, and the spouse benefit on his record, for wages above 12 x SGA
    // (42 U.S.C. 425(a); 2025: 12 x 1,620 = 19,440), and the plan's wages are
    // the start year's, which cannot say what 2025's were. With 2025's wages
    // above SGA the spouse benefit was suspended and the former's 7,200 was
    // paid, so the survivor row continues an entitlement; the detector treats
    // an unprovable displacement as already paying, as it does a former it
    // cannot rank against an own benefit.
    const ctx = disabledDecedentContext()
    ctx.plan.incomes.push({ id: 'w-p2', type: 'wages', personId: 'p2', annualGross: 60_000, endAge: null, realGrowthPct: 0 } as never)
    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  function disabledWorkerSpouseContext(disability: { onsetAge: number; onsetMonth?: number }): DetectorContext {
    // Pat (born 1958 by the published ages, claimed at 62, PIA 500) is paid a
    // spouse benefit on Sam's record at the start. Sam, born 1967-01-01, is 59,
    // eleven years before his claim age of 70, and paid disability benefits.
    const ctx = context(68, 62, 0)
    ctx.plan.incomes = [
      { id: 'ss-lower', type: 'socialSecurity', personId: 'p1', piaMonthly: 500, earnings: null, claimAge: { years: 62, months: 0 } },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1967-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    ctx.plan.incomes.push({
      id: 'ss-higher', type: 'socialSecurity', personId: 'p2', piaMonthly: 2_500, earnings: null,
      claimAge: { years: 70, months: 0 }, disability,
    } as never)
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 68 + (year.year - 2026), alive: true },
        { personId: 'p2', ageAttained: 59 + (year.year - 2026), alive: true },
      ]
      year.socialSecurityStreams = [
        { personId: 'p1', streamId: 'ss-lower', source: 'spousal', annualAmount: 15_000, claimInForce: true, preWithholdingAnnual: 15_000, isSpousalSurvivorGateStream: true },
        { personId: 'p2', streamId: 'ss-higher', source: 'ssdi', annualAmount: 30_000, claimInForce: true, preWithholdingAnnual: 30_000, isSpousalSurvivorGateStream: true },
      ]
    }
    return ctx
  }

  it('stays silent for a spouse benefit already paying on a worker disabled before the horizon, below his claim age', () => {
    // Disabled at 57 (January 2024): first paid June 2024, before 2026, so the
    // spouse benefit on his record was paying before the start (402(c)(1)).
    expect(ssClaimMilestone.screen(disabledWorkerSpouseContext({ onsetAge: 57 }))).toBeNull()
  })

  it('reads the disability of the gate\'s last occurrence when a stream id repeats', () => {
    // Income ids may repeat, and the ledger's gate is the last resolved
    // occurrence (householdYear.ts gateByPerson). A first occurrence of
    // ss-higher with no disability followed by the disabled one: the spouse
    // benefit was paying before the start, as in the case above, so the
    // detector stays silent. Reading the first occurrence would fall back to
    // his claim age of 70 and announce the spouse benefit as a new claim.
    const ctx = disabledWorkerSpouseContext({ onsetAge: 57 })
    const disabled = ctx.plan.incomes[1]
    ctx.plan.incomes.splice(1, 0, { ...disabled, disability: undefined } as never)
    expect(ssClaimMilestone.screen(ctx)).toBeNull()
  })

  it('fires for a spouse benefit on a worker whose first disability month falls in the start year', () => {
    // Disabled in September 2025 at 58: waiting October 2025 to February 2026,
    // first paid March 2026, so the spouse benefit begins inside the horizon.
    expect(ssClaimMilestone.screen(disabledWorkerSpouseContext({ onsetAge: 58, onsetMonth: 9 }))).toMatchObject({
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$15,000', year: 2026 },
      ]),
    })
  })

  it('skips trailing unresolved streams when selecting prior-year spousal gate/winner (resolved-then-unresolved)', () => {
    // Same three-way as above (former beats own, loses to current-spouse spousal)
    // but each person has a resolved stream followed by an unresolved sibling
    // (null PIA, no earnings — published source none / zero rows). Sim
    // ssStreamByPerson last-wins only among resolved streams; prior-year gate
    // selection must mirror that. Plan-order last (unresolved) would yield
    // null PIA → current-spouse spousal annual 0 → former wrongly "won" pre-
    // horizon → death-at-start silenced.
    const ctx = context(70, 67, 0)
    ctx.plan.incomes = [
      {
        id: 'ss-claimant-resolved',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: 500,
        earnings: null,
        claimAge: { years: 67, months: 0 },
        formerSpouses: [
          {
            id: 'ex-deceased',
            relationship: 'deceased',
            dob: '1950-01-01',
            piaMonthly: 600,
            marriageYears: 15,
            // Married the current spouse at 60: 20 CFR 404.335(e)(1) lets the survivor benefit be paid while married; a blank age would not.
            remarriedAtAge: 60,
          },
        ],
      },
      {
        // Trailing unresolved — must not become the gate/winner stream.
        id: 'ss-claimant-unresolved',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      },
    ] as never
    ctx.plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1956-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 69, source: 'manual' },
    })
    ctx.plan.incomes.push(
      {
        id: 'ss-decedent-resolved',
        type: 'socialSecurity',
        personId: 'p2',
        piaMonthly: 2_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      } as never,
      {
        id: 'ss-decedent-unresolved',
        type: 'socialSecurity',
        personId: 'p2',
        piaMonthly: null,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      } as never,
    )
    const years = ctx.projection.result.years as Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    for (const year of years) {
      year.people = [
        { personId: 'p1', ageAttained: 70 + (year.year - 2026), alive: true, lifeAge: 95 },
        { personId: 'p2', ageAttained: 70 + (year.year - 2026), alive: false, lifeAge: 69 },
      ]
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss-claimant-resolved',
          source: 'survivor',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          // Gate = last resolved (sim skips unresolved for ssStreamByPerson).
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p1',
          streamId: 'ss-claimant-unresolved',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: false,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent-resolved',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: true,
        },
        {
          personId: 'p2',
          streamId: 'ss-decedent-unresolved',
          source: 'none',
          annualAmount: 0,
          claimInForce: false,
          preWithholdingAnnual: 0,
          isSpousalSurvivorGateStream: false,
        },
      ]
    }

    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
      evidence: expect.arrayContaining([
        {
          label: "Pat's modeled benefit in first claim year (survivor)",
          value: '$24,000',
          year: 2026,
        },
      ]),
    })
  })
  // The already-paying test compares the former-spouse benefit with the own
  // PIA the projection pays from: the earnings history's eligibility-year PIA
  // raised by the cost-of-living increases through the year before the start
  // (pia-cost-of-living-since-eligibility). Born 1960-05-01 with $50,000 in each
  // year 1982-2021, the earnings give 2,846.40 for 2022 and the 2022-2025
  // increases raise it to 3,364.40; the plan's fixed 3% COLA would take a 2026
  // increase to 3,465.30. A divorced spouse's benefit exceeds the own benefit
  // only when half the ex's PIA exceeds the own PIA.
  function earningsResolvedDivorcedContext(exPiaMonthly: number): DetectorContext {
    const ctx = context(70, 62, 0)
    ctx.plan.household.people[0] = { ...ctx.plan.household.people[0]!, dob: '1960-05-01' }
    ctx.plan.assumptions.ssCola = { mode: 'fixed', annualPct: 3 }
    const earnings = Array.from({ length: 40 }, (_, i) => ({ year: 1982 + i, amount: 50_000 }))
    ctx.plan.incomes = [
      {
        id: 'ss',
        type: 'socialSecurity',
        personId: 'p1',
        piaMonthly: null,
        earnings,
        claimAge: { years: 62, months: 0 },
        formerSpouses: [
          {
            id: 'former-spouse',
            relationship: 'divorced',
            dob: '1950-01-01', // eligible well before the start
            piaMonthly: exPiaMonthly,
            marriageYears: 12,
            remarriedAtAge: null,
          },
        ],
      },
    ] as never
    const years = ctx.projection.result.years as Array<{
      socialSecurityStreams?: unknown[]
    }>
    for (const year of years) {
      year.socialSecurityStreams = [
        {
          personId: 'p1',
          streamId: 'ss',
          source: 'spousal',
          annualAmount: 24_000,
          claimInForce: true,
          preWithholdingAnnual: 24_000,
          isSpousalSurvivorGateStream: true,
        },
      ]
    }
    return ctx
  }

  it('prices the own PIA with the cost-of-living increases since eligibility: an ex PIA of 6,000 never won (3,000 < 3,364.40)', () => {
    // Half of 6,000 is above the eligibility-year 2,846.40 but below the
    // 3,364.40 the projection pays from, so the divorced-spouse benefit never
    // beat the own benefit before the horizon and the start-year spousal claim
    // is new. Read at the eligibility-year PIA it would have won and been
    // suppressed as already paying.
    expect(ssClaimMilestone.screen(earningsResolvedDivorcedContext(6_000))).toMatchObject({
      title: "Pat's Social Security claim is imminent",
      severity: 'attention',
    })
  })

  it('raises the own PIA only through the year before the start: an ex PIA of 6,800 already won (3,400 > 3,364.40)', () => {
    // Half of 6,800 is above 3,364.40, so the benefit was already paying and
    // the detector stays silent. Raising the PIA through the start year itself,
    // by the plan's 3% for 2026 (3,465.30), would make it new.
    expect(ssClaimMilestone.screen(earningsResolvedDivorcedContext(6_800))).toBeNull()
  })
  // The year before the start is a disability waiting period (D-APPROX-FACTS).
  // Pat, born 1960-01-01 (full retirement age 66y10m, attained in October 2026),
  // became disabled in July 2025: the waiting period is August to December 2025
  // and the first SSDI payment is for January 2026 (42 U.S.C. 423(c)(2)). Her
  // old-age claim at 62 (December 2021) came before that first disability
  // month, so the projection pays her the reduced old-age benefit, 708.33 a
  // month, through 2025 (402(q)(2)): the detector's prior-year own sum
  // (resolveOwnAnnualSum) and own monthly rate (resolveOwnMonthlyRate) must
  // read that benefit for 2025, as the ledger does, and not a year of her PIA.
  describe('a prior year that is a disability waiting period', () => {
    type Rows = Array<{
      year: number
      people: { personId: string; ageAttained: number; alive: boolean; lifeAge?: number }[]
      socialSecurityStreams?: {
        personId: string
        streamId: string
        source: StreamSource
        annualAmount: number
        claimInForce: boolean
        preWithholdingAnnual: number
        isSpousalSurvivorGateStream: boolean
      }[]
    }>
    const julyOnsetIn2025 = { onsetAge: 65, onsetMonth: 7 }

    it('keeps a divorced-spouse benefit that was the only benefit paid in the waiting year as already paying', () => {
      // 2025: her disability benefit is still in its waiting period (first
      // payable January 2026), and her old-age claim at 62 (December 2021,
      // 58 months before her FRA of 66y10m) came before it, so her own benefit
      // is that reduced old-age benefit, 1,000 x 0.7083 = 708.33 a month
      // (42 U.S.C. 402(q)(2)). The divorced-spouse benefit is her own
      // benefit plus the reduced excess of half the ex's 4,000 PIA over her
      // 1,000 PIA (402(k)(3)(A)): 708.33 + 1,000 x 0.658, about 16,400 for the
      // year. It beat the own benefit and was paid, so the 2026 spousal row is
      // not a new claim.
      const ctx = context(66, 62, 0)
      ctx.plan.incomes = [
        {
          id: 'ss',
          type: 'socialSecurity',
          personId: 'p1',
          piaMonthly: 1_000,
          earnings: null,
          claimAge: { years: 62, months: 0 },
          disability: julyOnsetIn2025,
          formerSpouses: [
            {
              id: 'former-spouse',
              relationship: 'divorced',
              dob: '1950-01-01', // eligible well before the start
              piaMonthly: 4_000,
              marriageYears: 12,
              remarriedAtAge: null,
            },
          ],
        },
      ] as never
      for (const year of ctx.projection.result.years as Rows) {
        year.socialSecurityStreams = [
          {
            personId: 'p1',
            streamId: 'ss',
            source: 'spousal',
            annualAmount: 19_900,
            claimInForce: true,
            preWithholdingAnnual: 19_900,
            isSpousalSurvivorGateStream: true,
          },
        ]
      }

      expect(ssClaimMilestone.screen(ctx)).toBeNull()
    })

    it('keeps a former-spouse survivor benefit that outranked the current-spouse top-up in the waiting year as already paying', () => {
      // Pat (PIA 1,000, claim 62) is married to Sam (PIA 3,000, claimed at 67
      // in 2023), who dies at the start (life age 69, first year dead 2026),
      // and she is the widow of an earlier spouse (PIA 1,500, claimed at his
      // full retirement age). In 2025, her disability waiting year, the three
      // sources were:
      //   own:                her reduced old-age benefit from the claim at
      //     62, which came before her first disability month (402(q)(2)):
      //     1,000 x 0.7083 (58 months before her FRA of 66y10m) = 708.33;
      //   Sam's spousal top-up: her own 708.33 plus the reduced excess of
      //     1,500 over her 1,000 PIA, 500 x 0.708 (her spousal entitlement at
      //     63y0m, when Sam claimed), about 1,062 a month;
      //   the widow benefit:  1,500 reduced for her claim at 62, 54 of the 78
      //     months before her survivor FRA of 66y6m (x 0.803), about 1,204 a
      //     month.
      // The widow benefit was the highest and was paid, so the 2026 survivor
      // row stays already paying (the precedence in the test above). Read with
      // her PIA as the 2025 own rate, the top-up would be about 1,354 a month,
      // would have outranked the widow benefit, and the death at the start
      // would announce a new survivor claim.
      const ctx = context(66, 62, 0)
      ctx.plan.incomes = [
        {
          id: 'ss-claimant',
          type: 'socialSecurity',
          personId: 'p1',
          piaMonthly: 1_000,
          earnings: null,
          claimAge: { years: 62, months: 0 },
          disability: julyOnsetIn2025,
          formerSpouses: [
            {
              id: 'ex-deceased',
              relationship: 'deceased',
              dob: '1950-01-01',
              piaMonthly: 1_500,
              marriageYears: 15,
              // Married the current spouse at 60: 20 CFR 404.335(e)(1) lets the survivor benefit be paid while married; a blank age would not.
              remarriedAtAge: 60,
            },
          ],
        },
      ] as never
      ctx.plan.household.people.push({
        id: 'p2',
        name: 'Sam',
        dob: '1956-01-01',
        sex: 'average',
        retirementAge: null,
        longevity: { planningAge: 69, source: 'manual' },
      })
      ctx.plan.incomes.push({
        id: 'ss-decedent',
        type: 'socialSecurity',
        personId: 'p2',
        piaMonthly: 3_000,
        earnings: null,
        claimAge: { years: 67, months: 0 },
      } as never)
      for (const year of ctx.projection.result.years as Rows) {
        year.people = [
          { personId: 'p1', ageAttained: 66 + (year.year - 2026), alive: true, lifeAge: 95 },
          { personId: 'p2', ageAttained: 70 + (year.year - 2026), alive: false, lifeAge: 69 },
        ]
        year.socialSecurityStreams = [
          {
            personId: 'p1',
            streamId: 'ss-claimant',
            source: 'survivor',
            annualAmount: 36_000,
            claimInForce: true,
            preWithholdingAnnual: 36_000,
            isSpousalSurvivorGateStream: true,
          },
          {
            personId: 'p2',
            streamId: 'ss-decedent',
            source: 'none',
            annualAmount: 0,
            claimInForce: false,
            preWithholdingAnnual: 0,
            isSpousalSurvivorGateStream: true,
          },
        ]
      }

      expect(ssClaimMilestone.screen(ctx)).toBeNull()
    })
  })
})

// The detector on the ledger's own output for a worker on disability benefits
// (simulatePlan, zero inflation, no haircut).
function simulatedContext(plan: Plan, startYear: number): DetectorContext {
  const valid = validate(plan)
  const result = simulatePlan(valid, { startYear, taxCalculator: noTax })
  return { plan: valid, params: { year: startYear }, projection: { startYear, result } } as unknown as DetectorContext
}

function spouseActivity(ctx: DetectorContext, year: number): { annualAmount: number; preWithholdingAnnual: number } {
  const rows = (ctx.projection.result.years.find((row) => row.year === year)?.socialSecurityStreams ?? []).filter((row) => row.personId === 'p2')
  return {
    annualAmount: rows.reduce((sum, row) => sum + row.annualAmount, 0),
    preWithholdingAnnual: rows.reduce((sum, row) => sum + row.preWithholdingAnnual, 0),
  }
}

describe('a spouse on a disabled worker\'s record under the disability maximum', () => {
  // A worker born 1964-06-15, disabled in January 2026 (first paid July 2026),
  // claim age 70, with earnings equal to the national average wage index in
  // each of `years` years from 2004; each indexes to the 2024 index, 69,846.57
  // (ssa.gov/oact/cola/AWI.html), over 35 computation years (420 months).
  // His spouse, born 1958-06-15, has no benefit of her own and claimed at 67.
  //   Three years: AIME = floor(3 x 69,846.57 / 420) = floor(498.90) = 498; PIA
  //   on 2026 bend points (1,286 / 7,749) = 0.90 x 498 = 448.20. The
  //   disability maximum, min(max(0.85 x 498 = 423.30, 448.20), 1.5 x 448.20
  //   = 672.30) = 448.20 (42 U.S.C. 403(a)(6)), equals the PIA and leaves her
  //   nothing. From his full retirement age, June 2031, the retirement and
  //   survivor maximum on 2026 family bend points (1,643 / 2,371 / 3,093) is
  //   1.5 x 448.20 = 672.30, room 224.10, half the PIA: June to December 2031
  //   pay her 7 x 224.10 = 1,568.70, her first spouse payment.
  //   Fourteen years (the earnings worksheet of
  //   simulate.social-security.test.ts): maximum 1,978.80, room 488.00, paid
  //   her from July 2026, so by 2031 her spouse benefit is already paying.
  // SSA 91 FR 67380 adds December 2026 COLA 3.6% before a 2030/2031
  // start: floorDime(448.20×1.036)=464.30. Retirement maximum
  // floorDime(1.5×464.30)=696.40, room 232.10; seven months=$1,624.70.
  // Fourteen years: PIA 1490.80→1544.40; disability max 1978.80→2050.00;
  // room 505.60×12=$6,067.20. Unannounced increases use zero assumption.
  function household(years: number): Plan {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Sam', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      { id: 'p2', name: 'Pat', dob: '1958-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
    ]
    const earnings = Array.from({ length: years }, (_, index) => ({ year: 2004 + index, amount: AWI_BY_YEAR[2004 + index]! }))
    plan.incomes = [
      {
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: null, earnings,
        disability: { onsetAge: 62, onsetMonth: 1 }, claimAge: { years: 70, months: 0 },
      },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    return plan
  }

  it('rests on an AIME of 498 and a PIA of 448.20', () => {
    const earnings = Array.from({ length: 3 }, (_, index) => ({ year: 2004 + index, amount: AWI_BY_YEAR[2004 + index]! }))
    const computed = computePiaFromEarnings({ dobYear: 1964, dobMonth: 6, dobDay: 15, earnings, lastEarningsYear: 2006, projection: null })
    if (isPiaFromEarningsError(computed)) throw new Error(computed.message)
    expect(computed.aime).toBe(498)
    expect(computed.piaMonthly).toBeCloseTo(448.2, 9)
  })

  it('announces her first spouse payment in the conversion year when the projection starts then', () => {
    const ctx = simulatedContext(household(3), 2031)
    expect(spouseActivity(ctx, 2031).annualAmount).toBeCloseTo(1_624.7, 6)
    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      severity: 'attention',
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$1,624.70', year: 2031 },
      ]),
    })
  })

  it('announces the same payment a year ahead from a 2030 start', () => {
    const ctx = simulatedContext(household(3), 2030)
    expect(spouseActivity(ctx, 2030).annualAmount).toBe(0)
    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$1,624.70', year: 2031 },
      ]),
    })
  })

  // With wages for the worker in 2030 the plan cannot say whether SGA
  // suspended his 2030 benefit (42 U.S.C. 425(a)), but a suspension takes
  // away only a spouse benefit there was room for: under the 448.20 maximum
  // there was none, so 2030 paid her nothing either way and 2031 is still her
  // first spouse payment. Under the 1,978.80 maximum the 488.00 a month could
  // have been suspended, so the prior year cannot be ranked and reads as
  // already paying.
  function withWorkerWages(plan: Plan, annualGross: number): Plan {
    plan.incomes.unshift({ type: 'wages', id: testIds(), personId: 'p1', annualGross, endAge: 67, realGrowthPct: 0 })
    return plan
  }

  for (const annualGross of [1, 1_200]) {
    it(`announces her first spouse payment with ${annualGross} of worker wages when the maximum left no room`, () => {
      const ctx = simulatedContext(withWorkerWages(household(3), annualGross), 2031)
      expect(spouseActivity(ctx, 2031).annualAmount).toBeCloseTo(1_624.7, 6)
      expect(ssClaimMilestone.screen(ctx)).toMatchObject({
        severity: 'attention',
        evidence: expect.arrayContaining([
          { label: "Pat's modeled benefit in first claim year (spousal)", value: '$1,624.70', year: 2031 },
        ]),
      })
      expect(ssClaimMilestone.screen(simulatedContext(withWorkerWages(household(3), annualGross), 2030))).toMatchObject({
        evidence: expect.arrayContaining([
          { label: "Pat's modeled benefit in first claim year (spousal)", value: '$1,624.70', year: 2031 },
        ]),
      })
    })
  }

  it('reads a prior year with room and worker wages as already paying', () => {
    expect(ssClaimMilestone.screen(simulatedContext(withWorkerWages(household(14), 1_200), 2031))).toBeNull()
  })

  it('stays silent when the maximum left her room before the start', () => {
    // 2030 after published 3.6% COLA: maximum 2,050.00−PIA 1,544.40
    // leaves 505.60/month, or 6,067.20 already paid.
    const ctx = simulatedContext(household(14), 2031)
    expect(ssClaimMilestone.screen(ctx)).toBeNull()
    expect(spouseActivity(simulatedContext(household(14), 2030), 2030).annualAmount).toBeCloseTo(6_067.2, 6)
  })
})

describe('a spouse benefit suspended with the worker\'s disability benefit', () => {
  // Worker born 1964-06-15, entered PIA 2,000, disabled at 58 (2022), wages of
  // 20,281 until 63. Spouse born 1959-06-15, no own benefit, claims at 67 in
  // 2026, past her full retirement age of 66 and 10 months: half the PIA,
  // 1,000 a month, within the 3,000 ceiling. 2026 wages exceed 12 x the 2026
  // SGA of 1,690 = 20,280, so 425(a) suspends her 2026 benefit with his: due
  // 12,000 before withholding, paid 0. From 2027 (no wages) she is paid 12,000.
  // Her claim year is 2026; 2027 only resumes payment.
  it('publishes her suspended year as due, and does not announce 2027 as her first claim year', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'p1', name: 'Sam', dob: '1964-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
      { id: 'p2', name: 'Pat', dob: '1959-06-15', sex: 'average', retirementAge: null, longevity: { planningAge: 90, source: 'manual' } },
    ]
    plan.incomes = [
      { type: 'wages', id: testIds(), personId: 'p1', annualGross: 20_281, endAge: 63, realGrowthPct: 0 },
      {
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
        disability: { onsetAge: 58 }, claimAge: { years: 62, months: 0 },
      },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const ctx = simulatedContext(plan, 2026)
    expect(spouseActivity(ctx, 2026)).toEqual({ annualAmount: 0, preWithholdingAnnual: 12_000 })
    expect(spouseActivity(ctx, 2027).annualAmount).toBeCloseTo(12_000, 6)
    const card = ssClaimMilestone.screen(ctx)
    const years = (card?.evidence ?? []).map((row) => row.year)
    expect(years).not.toContain(2027)
  })
})

describe('a reduced old-age claim before the first disability month (402(q)(2))', () => {
  function person(id: string, name: string, dob: string, planningAge = 90): Plan['household']['people'][number] {
    return { id, name, dob, sex: 'average', retirementAge: null, longevity: { planningAge, source: 'manual' } }
  }

  // Worker born 1964-01-15 (FRA 67y0m, January 2031), PIA 2,000, claims at
  // 65y0m (January 2029); disability onset 65 with a blank month (January 1,
  // 2029), first payable DIB month June 2029. The claim is 24 months early,
  // 24 x 5/9% = 13.333%, so 1,733.33/month January to May. The DIB is reduced for the 5 months of
  // old-age entitlement before June (402(q)(2)): 5 x 5/9% = 2.7778%,
  // 1,944.44/month June to December. 2029: 5 x 1,733.33 + 7 x 1,944.44 =
  // 8,666.67 + 13,611.11 = 22,277.78, published as SSDI (the benefit in force
  // at the end of the year), yet it holds the January 2029 filing.
  function sameYearClaim(): Plan {
    const plan = basePlan()
    plan.household.people = [person('p1', 'Pat', '1964-01-15')]
    plan.incomes = [{
      type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: 2_000, earnings: null,
      disability: { onsetAge: 65 }, claimAge: { years: 65, months: 0 },
    }]
    plan.accounts = [cash(2_000_000)]
    return plan
  }

  for (const startYear of [2028, 2029]) {
    it(`announces the filing in the first disability year from a ${startYear} start`, () => {
      const ctx = simulatedContext(sameYearClaim(), startYear)
      expect(ssClaimMilestone.screen(ctx)).toMatchObject({
        evidence: expect.arrayContaining([
          { label: "Pat's modeled benefit in first claim year (SSDI)", value: '$22,277.78', year: 2029 },
        ]),
      })
    })
  }

  // The same worker claiming at 62y0m (January 2026) with an onset in May of
  // the year he is 62: first DIB month November 2026, 10 months after the
  // claim. 2026: 10 x 1,400 (30% off for 60 months) + 2 x 2,000 x (1 - 10 x
  // 5/9%) = 14,000 + 3,777.78 = 17,777.78, published as SSDI.
  it('announces a January filing whose disability benefit begins that November', () => {
    const plan = sameYearClaim()
    plan.incomes[0] = { ...plan.incomes[0]!, disability: { onsetAge: 62, onsetMonth: 5 }, claimAge: { years: 62, months: 0 } } as Plan['incomes'][number]
    expect(ssClaimMilestone.screen(simulatedContext(plan, 2026))).toMatchObject({
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (SSDI)", value: '$17,777.78', year: 2026 },
      ]),
    })
  })

  // Pat, born 1960-01-15 (FRA 67y0m; survivor FRA 66y8m), PIA 1,000, claims
  // at 62 (January 2022, 60 months early, 700.00); onset 65 with a blank month,
  // first DIB month June 2025, reduced for 41 months (20% + 5 x 5/12%), 779.17.
  // Sam, born 1956-01-15, PIA 3,000, claims at 67 (January 2023) and dies in
  // December 2025. Pat's spouse excess on Sam's record is (1,500 - 1,000) x
  // 0.70 (her age 63y0m when he claimed: 36 x 25/36% + 12 x 5/12% = 30%) =
  // 350. Her deceased former spouse (PIA 1,400; she remarried at 60, which
  // does not bar the benefit) pays a widow benefit from her claim at 62y0m:
  // 1 - 28.5% x (80 - 24) / 80 = 0.8005, 1,120.70. In 2025 the widow benefit
  // beat the top-up from January to May (1,120.70 > 700 + 350) and lost from
  // June (779.17 + 350 = 1,129.17), so it was paid before the start and the
  // 2026 survivor row is no new entitlement. Priced month by month the top-up
  // is 5 x 1,050 + 7 x 1,129.17 = 13,154.17 against the widow benefit's
  // 12 x 1,120.70 = 13,448.40; at one end-of-year rate it would be 13,550 and
  // would read the widow benefit as never paid.
  function formerWidowHousehold(): Plan {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [person('p1', 'Pat', '1960-01-15', 95), person('p2', 'Sam', '1956-01-15', 69)]
    plan.incomes = [
      {
        type: 'socialSecurity', id: 'ss-pat', personId: 'p1', piaMonthly: 1_000, earnings: null,
        disability: { onsetAge: 65 }, claimAge: { years: 62, months: 0 },
        formerSpouses: [{
          id: 'ex-deceased', relationship: 'deceased', dob: '1950-01-01', piaMonthly: 1_400, marriageYears: 15, remarriedAtAge: 60,
        }],
      },
      { type: 'socialSecurity', id: 'ss-sam', personId: 'p2', piaMonthly: 3_000, earnings: null, claimAge: { years: 67, months: 0 } },
    ] as Plan['incomes']
    plan.accounts = [cash(2_000_000)]
    return plan
  }

  it('prices her own rate month by month when ranking a former widow benefit against the top-up', () => {
    // The ledger's 2025, run from that year: 5 x 1,120.70 + 7 x 1,129.17.
    const ledger2025 = simulatedContext(formerWidowHousehold(), 2025).projection.result.years.find((row) => row.year === 2025)!
    const pat2025 = (ledger2025.socialSecurityStreams ?? []).filter((row) => row.personId === 'p1').reduce((sum, row) => sum + row.annualAmount, 0)
    expect(pat2025).toBeCloseTo(13_507.67, 2)
    expect(ssClaimMilestone.screen(simulatedContext(formerWidowHousehold(), 2026))).toBeNull()
  })

  // The three-AWI-year worker above (PIA 448.20, born 1964-06-15, FRA June
  // 2031) claims at 62 (July 2026) and is disabled at 65 (first DIB month June
  // 2029). His spouse, born 1963-06-15 with no benefit of her own, claims at
  // 67 (June 2030); her spouse benefit is enabled by his earlier old-age
  // claim. In 2030 he is entitled to disability benefits and the disability
  // maximum, 448.20, equals his PIA and leaves her nothing; from June 2031
  // the retirement maximum, 696.40, leaves 232.10: 7 x 232.10 = 1,624.70 is
  // her first spouse payment, a new entitlement in 2031.
  it('ranks the year before the start for a spouse whose worker claimed before his disability', () => {
    const plan = basePlan()
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [person('p1', 'Sam', '1964-06-15'), person('p2', 'Pat', '1963-06-15')]
    const earnings = Array.from({ length: 3 }, (_, index) => ({ year: 2004 + index, amount: AWI_BY_YEAR[2004 + index]! }))
    plan.incomes = [
      {
        type: 'socialSecurity', id: testIds(), personId: 'p1', piaMonthly: null, earnings,
        disability: { onsetAge: 65 }, claimAge: { years: 62, months: 0 },
      },
      { type: 'socialSecurity', id: testIds(), personId: 'p2', piaMonthly: 0, earnings: null, claimAge: { years: 67, months: 0 } },
    ]
    plan.accounts = [cash(2_000_000)]
    const ctx = simulatedContext(plan, 2031)
    expect(spouseActivity(simulatedContext(plan, 2030), 2030).annualAmount).toBe(0)
    expect(spouseActivity(ctx, 2031).annualAmount).toBeCloseTo(1_624.7, 6)
    expect(ssClaimMilestone.screen(ctx)).toMatchObject({
      evidence: expect.arrayContaining([
        { label: "Pat's modeled benefit in first claim year (spousal)", value: '$1,624.70', year: 2031 },
      ]),
    })
  })
})
