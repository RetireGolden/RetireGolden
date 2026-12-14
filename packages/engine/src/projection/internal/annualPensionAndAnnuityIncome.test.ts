import { describe, expect, it } from 'vitest'

import type { Account, Person } from '../../model/plan.js'
import { packForYear } from '../../params/index.js'
import type { PersonYearState } from '../types.js'
import {
  annualPensionAndAnnuityIncome,
  type AnnualPensionAndAnnuityIncomeInput,
} from './annualPensionAndAnnuityIncome.js'

const pat: Person = {
  id: 'p1',
  name: 'Pat',
  dob: '1966-01-01',
  sex: 'average',
  retirementAge: 60,
  longevity: { planningAge: 95, source: 'manual' },
}

const sam: Person = {
  id: 'p2',
  name: 'Sam',
  dob: '1966-01-01',
  sex: 'average',
  retirementAge: 60,
  longevity: { planningAge: 95, source: 'manual' },
}

function pension(
  id: string,
  monthlyAmount: number,
  source: 'private' | 'public',
): Extract<Account, { type: 'pension' }> {
  return {
    type: 'pension',
    id,
    name: id,
    ownerPersonId: pat.id,
    annualReturnPct: null,
    startAge: 60,
    monthlyAmount,
    colaPct: 0,
    survivorPct: 50,
    source,
  }
}

function annuity(
  taxQualification: 'qualified' | 'nonQualified',
  fundingAccountId = 'funding',
): Extract<Account, { type: 'annuity' }> {
  return {
    type: 'annuity',
    id: 'annuity',
    name: 'Annuity',
    ownerPersonId: pat.id,
    annualReturnPct: null,
    startAge: 60,
    monthlyAmount: 10_000 / 12,
    colaPct: 0,
    taxablePct: 100,
    purchase: {
      year: 2026,
      premium: 150_000,
      fundingAccountId,
      taxQualification,
    },
  }
}

function fundingIra(id = 'funding'): Extract<Account, { type: 'traditional' }> {
  return {
    type: 'traditional',
    id,
    name: id,
    ownerPersonId: pat.id,
    annualReturnPct: null,
    kind: 'ira',
    balance: 200_000,
    annualContribution: 0,
  }
}

function fundingEmployer401k(id = 'funding'): Extract<Account, { type: 'traditional' }> {
  return {
    type: 'traditional',
    id,
    name: id,
    ownerPersonId: pat.id,
    annualReturnPct: null,
    kind: 'employer',
    employerPlanType: '401k',
    balance: 200_000,
    annualContribution: 0,
  }
}

function fundingEmployerWithoutSubtype(id = 'funding'): Extract<Account, { type: 'traditional' }> {
  return {
    type: 'traditional',
    id,
    name: id,
    ownerPersonId: pat.id,
    annualReturnPct: null,
    kind: 'employer',
    balance: 200_000,
    annualContribution: 0,
  }
}

function annualInput(
  accounts: readonly Account[],
  peopleStates: readonly PersonYearState[] = [
    { personId: pat.id, ageAttained: 60, alive: true, lifeAge: 95 },
    { personId: sam.id, ageAttained: 60, alive: true, lifeAge: 95 },
  ],
): AnnualPensionAndAnnuityIncomeInput {
  const people = [pat, sam]
  return {
    accounts,
    people,
    personById: new Map(people.map((person) => [person.id, person])),
    peopleStates,
    anyAlive: peopleStates.some((state) => state.alive),
    lifeAgeOf: (person) => person.longevity.planningAge,
    runtimeOccurrenceKey: (kind, ...binding) =>
      JSON.stringify([kind, ...binding]),
    pack: packForYear(2026).pack,
    year: 2026,
    recordCashFlow: true,
    opening: {
      annuityIncome: 0,
      pensionIncome: 0,
      ordinaryIncome: 0,
      privateRetirementOrdinary: 0,
      publicPensionOrdinary: 0,
    },
    annuityInvestmentInContract: new Map(),
    annuityExclusionState: new Map(),
    annuityContractValue: new Map(),
    annuityContractPoolOwner: new Map(),
    annuityPayoutScaleByContract: new Map(),
  }
}

describe('annualPensionAndAnnuityIncome', () => {
  it('returns opening folds unchanged when the plan has no pension or annuity', () => {
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([]),
      opening: {
        annuityIncome: 101,
        pensionIncome: 202,
        ordinaryIncome: 303,
        privateRetirementOrdinary: 404,
        publicPensionOrdinary: 505,
      },
    })

    expect(result).toEqual({
      annuityIncome: 101,
      pensionIncome: 202,
      ordinaryIncome: 303,
      privateRetirementOrdinary: 404,
      publicPensionOrdinary: 505,
      qualifiedAnnuityPayments: [],
      rows: [],
      characterizedRetirementDistributions: [],
      stateRetirementDistributionFacts: [],
    })
  })

  it('preserves every nonzero opening fold while adding the annual phase', () => {
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([pension('private-pension', 1_000, 'private')]),
      opening: {
        annuityIncome: 101,
        pensionIncome: 202,
        ordinaryIncome: 303,
        privateRetirementOrdinary: 404,
        publicPensionOrdinary: 505,
      },
    })

    expect(result.annuityIncome).toBe(101)
    expect(result.pensionIncome).toBe(12_202)
    expect(result.ordinaryIncome).toBe(12_303)
    expect(result.privateRetirementOrdinary).toBe(12_404)
    expect(result.publicPensionOrdinary).toBe(505)
  })

  it('preserves last-wins people and first-wins annual-state lookup', () => {
    const firstDuplicate = {
      ...pat,
      name: 'First duplicate',
      dob: '1970-01-01',
    } satisfies Person
    const lastDuplicate = {
      ...pat,
      name: 'Last duplicate',
      dob: '1966-01-01',
    } satisfies Person
    const people = [firstDuplicate, lastDuplicate, sam]
    const result = annualPensionAndAnnuityIncome({
      ...annualInput(
        [pension('private-pension', 1_000, 'private')],
        [
          { personId: pat.id, ageAttained: 56, alive: false, lifeAge: 95 },
          { personId: pat.id, ageAttained: 60, alive: true, lifeAge: 95 },
          { personId: sam.id, ageAttained: 60, alive: true, lifeAge: 95 },
        ],
      ),
      people,
      personById: new Map(people.map((person) => [person.id, person])),
    })

    expect(result.pensionIncome).toBe(6_000)
    expect(result.rows[0]).toEqual({
      kind: 'pension',
      accountId: 'private-pension',
      record: {
        accountId: 'private-pension',
        payeePersonId: sam.id,
        amount: 6_000,
        source: 'private',
      },
    })
  })

  it('folds living and survivor pension payments into the correct state-tax subsets', () => {
    const living = annualPensionAndAnnuityIncome(annualInput([
      pension('private-pension', 1_000, 'private'),
      pension('public-pension', 500, 'public'),
    ]))
    expect(living.pensionIncome).toBe(18_000)
    expect(living.ordinaryIncome).toBe(18_000)
    expect(living.privateRetirementOrdinary).toBe(12_000)
    expect(living.publicPensionOrdinary).toBe(6_000)
    expect(living.stateRetirementDistributionFacts).toEqual([
      expect.objectContaining({
        ownerPersonId: 'p1',
        sourceKind: 'ordinaryPrivatePension',
        federallyIncludedAmount: 12_000,
        cause: 'ordinary',
        minimumAgeAtDistributionYears: 60,
        earlyDistributionDisqualifier: 'false',
      }),
      expect.objectContaining({
        ownerPersonId: 'p1',
        sourceKind: 'unknownPublic',
        federallyIncludedAmount: 6_000,
        cause: 'ordinary',
      }),
    ])
    expect(living.rows).toEqual([
      {
        kind: 'pension',
        accountId: 'private-pension',
        record: {
          accountId: 'private-pension',
          payeePersonId: 'p1',
          amount: 12_000,
          source: 'private',
        },
      },
      {
        kind: 'pension',
        accountId: 'public-pension',
        record: {
          accountId: 'public-pension',
          payeePersonId: 'p1',
          amount: 6_000,
          source: 'public',
        },
      },
    ])

    const survivor = annualPensionAndAnnuityIncome(annualInput(
      [pension('private-pension', 1_000, 'private')],
      [
        { personId: pat.id, ageAttained: 63, alive: false, lifeAge: 62 },
        { personId: sam.id, ageAttained: 63, alive: true, lifeAge: 95 },
      ],
    ))
    expect(survivor.pensionIncome).toBe(6_000)
    expect(survivor.rows[0]).toEqual({
      kind: 'pension',
      accountId: 'private-pension',
      record: {
        accountId: 'private-pension',
        payeePersonId: 'p2',
        amount: 6_000,
        source: 'private',
      },
    })

    const ownerDiedBeforeStart = annualPensionAndAnnuityIncome({
      ...annualInput(
        [pension('private-pension', 1_000, 'private')],
        [
          { personId: pat.id, ageAttained: 63, alive: false, lifeAge: 59 },
          { personId: sam.id, ageAttained: 63, alive: true, lifeAge: 95 },
        ],
      ),
      lifeAgeOf: () => 59,
    })
    expect(ownerDiedBeforeStart.pensionIncome).toBe(0)
    expect(ownerDiedBeforeStart.rows).toEqual([])
  })

  it('plans the Pub 939 exclusion write without mutating the supplied map', () => {
    const exclusionState = new Map<string, { ratio: number; remaining: number }>()
    const input = {
      ...annualInput([annuity('nonQualified')]),
      annuityInvestmentInContract: new Map([['annuity', 150_000]]),
      annuityExclusionState: exclusionState,
    }

    const result = annualPensionAndAnnuityIncome(input)
    // Independent Pub 939 worksheet: age-60 Table V multiple 24.2;
    // expected return = $10,000 × 24.2 = $242,000; exclusion ratio =
    // $150,000 / $242,000; taxable payment = $10,000 × (1 - ratio).
    const ratio = 150_000 / 242_000
    const excluded = 10_000 * ratio
    expect(result.annuityIncome).toBeCloseTo(10_000, 9)
    expect(result.ordinaryIncome).toBeCloseTo(10_000 - excluded, 9)
    expect(result.rows[0]).toEqual(expect.objectContaining({
      kind: 'annuity',
      exclusionStateWrite: {
        accountId: 'annuity',
        value: {
          ratio,
          remaining: 150_000 - excluded,
        },
      },
    }))
    expect(exclusionState.size).toBe(0)
  })

  it('does not mutate a carried Pub 939 exclusion entry', () => {
    const carried = { ratio: 0.25, remaining: 8_000 }
    const exclusionState = new Map([['annuity', carried]])
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([annuity('nonQualified')]),
      annuityExclusionState: exclusionState,
    })

    expect(result.annuityIncome).toBeCloseTo(10_000, 9)
    expect(result.ordinaryIncome).toBeCloseTo(7_500, 9)
    expect(result.rows[0]).toEqual(expect.objectContaining({
      kind: 'annuity',
      exclusionStateWrite: {
        accountId: 'annuity',
        value: { ratio: 0.25, remaining: 5_500 },
      },
    }))
    expect(exclusionState.get('annuity')).toBe(carried)
    expect(carried).toEqual({ ratio: 0.25, remaining: 8_000 })
  })

  it('applies the stated taxable percentage to an already-owned annuity', () => {
    const result = annualPensionAndAnnuityIncome(annualInput([{
      type: 'annuity',
      id: 'owned-annuity',
      name: 'Owned annuity',
      ownerPersonId: pat.id,
      annualReturnPct: null,
      startAge: 60,
      monthlyAmount: 10_000 / 12,
      colaPct: 0,
      taxablePct: 37,
    }]))

    expect(result.annuityIncome).toBe(10_000)
    expect(result.ordinaryIncome).toBe(3_700)
    expect(result.privateRetirementOrdinary).toBe(3_700)
  })

  it('suppresses pension income from the elected lump-sum year onward', () => {
    const elected = {
      ...pension('commuted-pension', 1_000, 'private'),
      lumpSumOffer: { amount: 200_000, electionYear: 2026 },
      lumpSumElection: { rolloverAccountId: 'ira' },
    } satisfies Account

    const result = annualPensionAndAnnuityIncome(annualInput([elected]))

    expect(result.pensionIncome).toBe(0)
    expect(result.ordinaryIncome).toBe(0)
    expect(result.rows).toEqual([])
  })

  it('returns a qualified-contract debit and publication without mutating contract state', () => {
    const contractValues = new Map([['annuity', 5_000]])
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([annuity('qualified')]),
      annuityContractValue: contractValues,
      annuityContractPoolOwner: new Map([['annuity', pat.id]]),
      runtimeOccurrenceKey: (kind, ...binding) =>
        `sentinel:${kind}:${binding.join(':')}`,
    })

    // IRC 408(d)(2)(B) puts the full $10,000 payment into current ordinary
    // income here even though the contract-value channel can debit only $5,000;
    // the annual settlement applies any Form 8606 basis later.
    expect(result.annuityIncome).toBe(10_000)
    expect(result.ordinaryIncome).toBe(10_000)
    expect(result.privateRetirementOrdinary).toBe(10_000)
    expect(result.qualifiedAnnuityPayments).toEqual([{
      annuityAccountId: 'annuity',
      payment: 10_000,
      fundingOwnerPersonId: pat.id,
    }])
    expect(result.rows[0]).toEqual(expect.objectContaining({
      kind: 'annuity',
      contractDistribution: {
        annuityAccountId: 'annuity',
        poolOwnerPersonId: pat.id,
        grossAmountPlanDollars: 10_000,
        contractValueAfter: 0,
        occurrence: expect.objectContaining({
          producerOccurrenceKey:
            'sentinel:annuityContractDistribution:annuity',
          kind: 'annuityContractDistribution',
          grossAmountPlanDollars: 10_000,
          ownerPersonId: pat.id,
          sourceAccountId: 'annuity',
        }),
        application: expect.objectContaining({
          applicationKind: 'debit',
          producerOccurrenceKey:
            'sentinel:annuityContractDistribution:annuity',
          sourceBalanceBeforePlanDollars: 5_000,
          appliedAmountPlanDollars: 5_000,
          sourceBalanceAfterPlanDollars: 0,
        }),
      },
    }))
    expect(contractValues.get('annuity')).toBe(5_000)
  })

  it('omits cash-flow records when capture is disabled without omitting effects', () => {
    const nonqualified = {
      ...annuity('nonQualified'),
      id: 'nonqualified-annuity',
    } satisfies Account
    const qualified = {
      ...annuity('qualified'),
      id: 'qualified-annuity',
    } satisfies Account
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([
        pension('private-pension', 1_000, 'private'),
        nonqualified,
        qualified,
      ]),
      recordCashFlow: false,
      annuityInvestmentInContract: new Map([
        ['nonqualified-annuity', 150_000],
      ]),
      annuityContractValue: new Map([['qualified-annuity', 5_000]]),
      annuityContractPoolOwner: new Map([['qualified-annuity', pat.id]]),
    })

    expect(result.pensionIncome).toBe(12_000)
    expect(result.annuityIncome).toBe(20_000)
    expect(result.ordinaryIncome).toBeCloseTo(25_801.652892561982, 9)
    expect(result.rows.map((row) => row.record)).toEqual([null, null, null])
    expect(result.rows[0]).toEqual({
      kind: 'pension',
      accountId: 'private-pension',
      record: null,
    })
    expect(result.rows[1]).toEqual(expect.objectContaining({
      kind: 'annuity',
      accountId: 'nonqualified-annuity',
      exclusionStateWrite: {
        accountId: 'nonqualified-annuity',
        value: {
          ratio: 0.6198347107438017,
          remaining: 143_801.65289256198,
        },
      },
    }))
    expect(result.rows[2]).toEqual(expect.objectContaining({
      kind: 'annuity',
      accountId: 'qualified-annuity',
      contractDistribution: expect.objectContaining({
        annuityAccountId: 'qualified-annuity',
        contractValueAfter: 0,
      }),
    }))
    expect(result.qualifiedAnnuityPayments).toHaveLength(1)
  })

  it('emits IRA-funded qualified annuity source facts from the funding account', () => {
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([fundingIra(), annuity('qualified')]),
      recordCashFlow: false,
      annuityContractPoolOwner: new Map([['annuity', pat.id]]),
    })
    expect(result.stateRetirementDistributionFacts).toContainEqual(expect.objectContaining({
      accountId: 'annuity',
      sourceOwnerPersonId: pat.id,
      ownerPersonId: pat.id,
      sourceKind: 'ira',
      grossDistribution: 10_000,
      federallyIncludedAmount: 10_000,
      recipientAgeYears: 60,
      accountTaxTreatment: 'traditional',
      qualifiedPlanType: 'ira',
      minimumAgeAtDistributionYears: 60,
      earlyDistributionDisqualifier: 'false',
    }))
    expect(result.ordinaryIncome).toBe(10_000)
  })

  it('labels a 401(k)-funded qualified annuity as employer plan, not IRA', () => {
    const captureOff = annualPensionAndAnnuityIncome({
      ...annualInput([fundingEmployer401k(), annuity('qualified')]),
      recordCashFlow: false,
    })
    expect(captureOff.stateRetirementDistributionFacts).toContainEqual(expect.objectContaining({
      accountId: 'annuity',
      sourceOwnerPersonId: pat.id,
      ownerPersonId: pat.id,
      sourceKind: 'employerPlan',
      qualifiedPlanType: '401k',
      grossDistribution: 10_000,
      federallyIncludedAmount: 10_000,
    }))
    expect(captureOff.qualifiedAnnuityPayments).toEqual([])
    expect(captureOff.rows[0]?.record).toBeNull()

    const captureOn = annualPensionAndAnnuityIncome({
      ...annualInput([fundingEmployer401k(), annuity('qualified')]),
      recordCashFlow: true,
    })
    expect(captureOn.rows[0]).toEqual(expect.objectContaining({
      kind: 'annuity',
      record: expect.objectContaining({ qualifiedIraFunded: false }),
    }))
  })

  it('preserves employer-plan identity when the optional subtype is omitted', () => {
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([fundingEmployerWithoutSubtype(), annuity('qualified')]),
      recordCashFlow: false,
    })
    const fact = result.stateRetirementDistributionFacts.find((row) => row.accountId === 'annuity')
    expect(fact).toEqual(expect.objectContaining({
      sourceKind: 'employerPlan',
      accountTaxTreatment: 'traditional',
      grossDistribution: 10_000,
      federallyIncludedAmount: 10_000,
    }))
    expect(fact).not.toHaveProperty('qualifiedPlanType')
    expect(result.qualifiedAnnuityPayments).toEqual([])
  })

  it('keeps a qualified annuity crossing-year recipient unknown despite year-end age', () => {
    const crossingPat = { ...pat, dob: '1967-01-01' }
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([fundingIra(), { ...annuity('qualified'), startAge: 59 }], [
        { personId: pat.id, ageAttained: 59, alive: true, lifeAge: 95 },
        { personId: sam.id, ageAttained: 59, alive: true, lifeAge: 95 },
      ]),
      people: [crossingPat, sam],
      personById: new Map([[crossingPat.id, crossingPat], [sam.id, sam]]),
    })
    const fact = result.stateRetirementDistributionFacts.find((row) => row.accountId === 'annuity')
    expect(fact).toEqual(expect.objectContaining({
      minimumAgeAtDistributionYears: 59,
      earlyDistributionDisqualifier: 'unknown',
    }))
  })

  it('does not default a qualified annuity to IRA when funding is missing', () => {
    const result = annualPensionAndAnnuityIncome({
      ...annualInput([annuity('qualified', 'missing-funding')]),
      recordCashFlow: false,
    })
    expect(result.stateRetirementDistributionFacts).toContainEqual(expect.objectContaining({
      accountId: 'annuity',
      sourceKind: 'ordinaryPrivatePension',
      grossDistribution: 10_000,
      federallyIncludedAmount: 10_000,
    }))
    expect(result.stateRetirementDistributionFacts[0]?.qualifiedPlanType).toBeUndefined()
    expect(result.stateRetirementDistributionFacts[0]?.accountTaxTreatment).toBeUndefined()
  })

  it('emits only the taxable portion of a nonqualified annuity without labeling it an IRA', () => {
    const account = { ...annuity('nonQualified'), purchase: undefined, taxablePct: 40 }
    const result = annualPensionAndAnnuityIncome({ ...annualInput([account]), recordCashFlow: false })
    expect(result.stateRetirementDistributionFacts).toContainEqual(expect.objectContaining({
      sourceKind: 'ordinaryPrivatePension',
      grossDistribution: 10_000,
      federallyIncludedAmount: 4_000,
    }))
    expect(result.stateRetirementDistributionFacts[0]?.accountTaxTreatment).toBeUndefined()
    expect(result.ordinaryIncome).toBe(4_000)
  })
})
