/**
 * The year function's earnings test and marital status, as the projection
 * publishes them (decision D-SS-ANALYSIS-EARNINGS-TEST). Every case is a
 * worksheet case of the decision's derivation (section E) or of its
 * independent check, priced by hand there under 42 U.S.C. 402 and 403, 20 CFR
 * 404.412 and 404.434 to 404.440 and the POMS, and reproduced by two models
 * that import nothing from the engine.
 *
 * Every plan starts in 2026 with no inflation (a COLA factor of 1, and the
 * 2026 exempt amounts, $24,480 and $65,160, every year), no benefit cut, no tax
 * and a large cash account. A claim at a whole age pays the whole calendar year
 * it is attained (the claim-year convention).
 */
import { expect, it } from 'vitest'

import type { FormerSpouse, IncomeStream, Plan } from '../model/plan.js'
import { simulatePlan } from '../projection/simulate.js'
import { basePlan, cash, noTax, testIds, validate } from '../projection/simulate.test-support.js'
import { describeRule } from '../rules/describeRule.js'

type Person = Plan['household']['people'][number]

function person(id: string, dob: string, planningAge = 95): Person {
  return { id, name: id, dob, sex: 'average', retirementAge: 67, longevity: { planningAge, source: 'manual' } }
}

function ss(personId: string, pia: number, years: number, months = 0, formerSpouses?: FormerSpouse[]): IncomeStream {
  return { type: 'socialSecurity', id: testIds(), personId, piaMonthly: pia, earnings: null, claimAge: { years, months }, ...(formerSpouses ? { formerSpouses } : {}) }
}

/** Wages paid in the years the person's attained age is below `endAge`. */
function wages(personId: string, annualGross: number, endAge: number): IncomeStream {
  return { type: 'wages', id: testIds(), personId, annualGross, endAge, realGrowthPct: 0 }
}

/** Each person's published Social Security, by year: the sum of the person's stream rows, to the cent. */
function paidBy(people: Person[], incomes: IncomeStream[], inflationPct = 0): (personId: string, year: number) => number {
  const plan = basePlan()
  Object.assign(plan.assumptions, { inflationPct, ssCola: { mode: 'fixed', annualPct: inflationPct } }) // worksheet COLA
  plan.household.people = people
  if (people.length === 2) plan.household.filingStatus = 'marriedFilingJointly'
  plan.incomes = incomes
  plan.accounts = [cash(10_000_000)]
  const result = simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
  return (personId, year) => {
    const row = result.years.find((y) => y.year === year)!
    const paid = (row.socialSecurityStreams ?? []).filter((s) => s.personId === personId).reduce((sum, s) => sum + s.annualAmount, 0)
    return Math.round(paid * 100) / 100
  }
}

// Worksheet E5: W, born 1964-01-15, PIA 2,000, claims at 62 (1,400 a month), with
// $60,000 of 2026 wages; S, born 1964-01-20, PIA 400, claims at 62 (own 280, spouse
// part (1,000 - 400) x 0.65 = 390). W's excess floor((60,000 - 24,480)/2) = 17,760
// is charged against the family benefit on his record, 1,790 a month: January-
// September 16,110; October 1,650, leaving 140, shared 2,000 : 1,000 (93.33, 46.67).
// W is paid 2,893.33 and S 4,186.67; each has 10 crediting months (W's own, S's
// spouse), so from January 2031 W is paid 50 months early, 17,800, and S
// 280 + 600 x 0.691667 = 695 a month, 8,340. Charging his wages against his own
// benefit only (the engine to 2026-09-29): W 0 and S 8,040; 18,000 and 8,040.
describeRule('usc-42-403-b-1-worker-excess-charged-to-family', {
  note: 'the family charge and the two-to-one partial month',
  readings: {
    familyChargeSharedTwoToOne: { w2026: 2_893.33, s2026: 4_186.67, w2031: 17_800, s2031: 8_340 },
    workerExcessAgainstHisOwnBenefitOnly: { w2026: 0, s2026: 8_040, w2031: 18_000, s2031: 8_040 },
  },
  accepted: 'familyChargeSharedTwoToOne',
}, ({ accepted, readings }) => {
  it('charges the worker\'s excess against his benefit and the spouse benefit on his record (E5)', () => {
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1964-01-20')], [ss('W', 2_000, 62), ss('S', 400, 62), wages('W', 60_000, 63)])
    const observed = { w2026: paid('W', 2026), s2026: paid('S', 2026), w2031: paid('W', 2031), s2031: paid('S', 2031) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.workerExcessAgainstHisOwnBenefitOnly)
  })
})

// Worksheet E7b: E5's couple with $36,000 of S's wages too. W's charge takes her
// spouse part January-September and all but 46.67 of October; her own excess
// floor((36,000 - 24,480)/2) = 5,760 is then charged against what is left of her
// benefits: her own 280 in January-September (2,520), 326.67 in October and 670
// in November and December, 4,186.67 in all, so she is paid nothing (42 U.S.C.
// 403(b)(1); POMS RS 02501.150 A.1). Sparing her own old-age benefit in months
// his excess took her spouse benefit pays her 2,520; charging her wages against
// her whole 670 with his charge left out (the engine to 2026-09-29) pays 2,280.
describeRule('usc-42-403-b-1-worker-excess-charged-to-family', {
  note: 'her own excess against her own benefit after his',
  readings: {
    remainingAfterEarlierDeductions: 0,
    ownBenefitSparedWhileSpouseBenefitWithheld: 2_520,
    workerChargeLeftOut: 2_280,
  },
  accepted: 'remainingAfterEarlierDeductions',
}, ({ accepted, readings }) => {
  it('charges her excess against her own old-age benefit in months his excess took her spouse benefit (E7b)', () => {
    const paid = paidBy(
      [person('W', '1964-01-15'), person('S', '1964-01-20')],
      [ss('W', 2_000, 62), ss('S', 400, 62), wages('W', 60_000, 63), wages('S', 36_000, 63)],
    )
    expect(paid('S', 2026)).toBe(accepted)
    expect(paid('S', 2026)).not.toBe(readings.ownBenefitSparedWhileSpouseBenefitWithheld)
    expect(paid('S', 2026)).not.toBe(readings.workerChargeLeftOut)
    expect(paid('W', 2026)).toBe(2_893.33)
    // Twelve crediting months on each of her benefits: 400 x 0.75 + 600 x 0.70 = 720 a month.
    expect(paid('S', 2031)).toBe(8_640)
  })
})

// Worksheet E2: born 1960-07-15 (full retirement age 67 in July 2027), claimed at
// 62 in 2022 (1,400 a month), $100,000 of wages in 2026 and 2027. 2026 is withheld
// in full, 12 crediting months. In 2027 January-June earn 50,000, under 67,920 (SSA 91 FR 67380):
// nothing is withheld; from July she is paid 48 months early, 1,500: 2027 pays
// 8,400 + 9,000 = 17,400. E2b, $150,000: floor((75,000 - 67,920)/3) = 2,360, charged
// January-February, 2 more months: 6,040 + 6 x 1,516 2/3 = 15,140. E2c, born 1960-01-15
// (FRA month January 2027): no month before it, no FRA-year test, 18,000. Testing
// the whole year's wages (the engine to 2026-09-29): 6,386.67, 0 and 6,386.67.
describeRule('usc-42-403-f-3-fra-year-months-before-fra', {
  readings: {
    monthsBeforeTheFraMonth: { e2: 17_400, e2b: 15_140, e2c: 18_000 },
    wholeYearsWagesInTheFraYear: { e2: 6_386.67, e2b: 0, e2c: 6_386.67 },
  },
  accepted: 'monthsBeforeTheFraMonth',
}, ({ accepted, readings }) => {
  it('tests only the earnings of the months before the FRA month in its year (E2, E2b, E2c)', () => {
    const fraYear = (dob: string, amount: number) => paidBy([person('P', dob)], [ss('P', 2_000, 62), wages('P', amount, 68)])('P', 2027)
    const observed = { e2: fraYear('1960-07-15', 100_000), e2b: fraYear('1960-07-15', 150_000), e2c: fraYear('1960-01-15', 100_000) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.wholeYearsWagesInTheFraYear)
  })
})

// Worksheet E1: born 1964-03-10 (FRA month March 2031), PIA 2,000, claims at 62,
// $40,000 of 2026 wages. The claim is entitled from March 2026; the claim-year
// convention pays January and February, which cannot be charged (403(f)(1)(A)).
// The 7,760 excess is charged March-July and 760 of August: 6 crediting months.
// From March 2031 she is paid 54 months early, 2,000 x 0.725 = 1,450: 2031 pays
// 2 x 1,400 + 10 x 1,450 = 17,300, and 2032 17,400. Taking effect from January:
// 17,400 in 2031. Charging January and February, before entitlement, and
// crediting neither (the engine until the implementation review): 17,133.33.
describeRule('cfr-20-404-412-b-arf-effective-fra-month', {
  readings: {
    fromTheFraMonth: 17_300,
    fromJanuaryOfTheFraYear: 17_400,
  },
  accepted: 'fromTheFraMonth',
}, ({ accepted, readings }) => {
  it('pays the months before the FRA month at the unadjusted rate (E1, 2031)', () => {
    const paid = paidBy([person('P', '1964-03-10')], [ss('P', 2_000, 62), wages('P', 40_000, 63)])
    expect(paid('P', 2026)).toBe(9_040)
    expect(paid('P', 2031)).toBe(accepted)
    expect(paid('P', 2031)).not.toBe(readings.fromJanuaryOfTheFraYear)
    expect(paid('P', 2031)).not.toBe(17_133.33)
    expect(paid('P', 2032)).toBe(17_400)
  })
})

// The check's C.7 item 4: H, born 1964-01-15, PIA 2,000, claims at 62 and earns
// $60,000 a year 2026-2028, so all 36 months are withheld and credited; he dies in
// December 2032. W, born 1964-01-20, PIA 1,200 (no spouse benefit, half of his PIA
// being less), claims at 67. From 2033 she is paid the widow's limit on his
// benefit as if he were alive, 24 months early from his January 2031 FRA month:
// 2,000 x 0.866667 = 1,733.33 a month, 20,800. His benefit as claimed, 1,400,
// holds her at 82.5% of his PIA, 1,650 a month, 19,800.
describeRule('poms-rs-00615-320-b-2-c-deceased-crediting-months', {
  readings: {
    deceasedBenefitWithHisCreditingMonths: 20_800,
    deceasedBenefitAsClaimed: 19_800,
  },
  accepted: 'deceasedBenefitWithHisCreditingMonths',
}, ({ accepted, readings }) => {
  it('holds the widow to the limit on the deceased\'s credited benefit', () => {
    const paid = paidBy(
      [person('H', '1964-01-15', 68), person('W', '1964-01-20')],
      [ss('H', 2_000, 62), ss('W', 1_200, 67), wages('H', 60_000, 65)],
    )
    expect(paid('H', 2031)).toBe(20_800)
    expect(paid('W', 2033)).toBe(accepted)
    expect(paid('W', 2033)).not.toBe(readings.deceasedBenefitAsClaimed)
  })
})

// L9: E1's $40,000 of 2026 work entered as a recurring "Part-time work" income:
// the benefit claimed at 62 is paid in full, 16,800; as wages it withholds
// 7,760 and pays 9,040.
describeRule('usc-42-403-f-5-earnings-counted', {
  readings: {
    workIncomeCountsAsEarnings: 9_040,
    onlyWageStreamsCount: 16_800,
  },
  accepted: 'workIncomeCountsAsEarnings',
  produced: 'onlyWageStreamsCount',
}, ({ accepted, produced }) => {
  it('does not test a recurring income, which names no person', () => {
    const recurring: IncomeStream = {
      type: 'recurring', id: testIds(), label: 'Part-time work', annualAmount: 40_000, startYear: 2026, endYear: 2026, inflationAdjusted: false, taxTreatment: 'ordinary',
    }
    const paid = paidBy([person('P', '1964-03-10')], [ss('P', 2_000, 62), recurring])
    expect(paid('P', 2026)).toBe(produced)
    expect(paid('P', 2026)).not.toBe(accepted)
  })
})

// The implementation review's case B: J, born 1964-02-10, PIA 600, claims at 62
// (February 2026, 420 a month). Her first husband died: PIA 3,000, claimed at his
// full retirement age, married 20 years. She remarried at 55, to H, born
// 1962-03-20, PIA 1,000 (half of it is below hers, so no spouse benefit), who
// claims at 67 and dies in December 2030. The remarriage before 60 bars the
// benefit on her first husband while it lasts; from January 2031 she is
// unmarried, and entitlement can begin then (POMS RS 00207.003 A), so the
// reduction runs from that month (402(q)(6)(A)(iii)): 803 months, 1 month before
// her survivor full retirement age, 3,000 x (1 - 0.285 x 1/84) = 2,989.82 a
// month, 35,877.86. Reduced from her own claim at 744 months: 2,389.29,
// 28,671.43. As a bar for life (the engine before this decision): the widow
// benefit on H, 996.61 a month, 11,959.29.
describeRule('usc-42-402-q-6-A-iii-widow-reduction-from-entitlement-month', {
  note: 'a remarriage before 60 that ends with the current spouse\'s death',
  readings: {
    entitledFromTheJanuaryAfterTheDeath: 35_877.86,
    reducedFromTheOwnClaim: 28_671.43,
    barredForLife: 11_959.29,
  },
  accepted: 'entitledFromTheJanuaryAfterTheDeath',
}, ({ accepted, readings }) => {
  it('reduces the benefit freed by the end of a pre-60 remarriage from its own first month of entitlement (case B)', () => {
    const first: FormerSpouse = { id: 'first', relationship: 'deceased', dob: '1958-05-10', piaMonthly: 3_000, marriageYears: 20, remarriedAtAge: 55 }
    const paid = paidBy([person('H', '1962-03-20', 68), person('J', '1964-02-10')], [ss('H', 1_000, 67), ss('J', 600, 62, 0, [first])])
    expect(paid('J', 2029)).toBe(5_040)
    expect(paid('J', 2030)).toBe(5_040)
    expect(paid('J', 2031)).toBe(accepted)
    expect(paid('J', 2031)).not.toBe(readings.reducedFromTheOwnClaim)
    expect(paid('J', 2031)).not.toBe(readings.barredForLife)
    // Claiming at 67 (February 2031), both readings pay the unreduced 3,000.
    const at67 = paidBy([person('H', '1962-03-20', 68), person('J', '1964-02-10')], [ss('H', 1_000, 67), ss('J', 600, 67, 0, [first])])
    expect(at67('J', 2031)).toBe(36_000)
  })
})

// Case B's facts with the remarriage age left blank, the calculation validation
// round of 2026-11-16. J, born 1964-02-10, PIA 600, claims at 62 (February 2026,
// 600 x 0.70 = 420 a month, 5,040 a year). Her first husband (PIA 3,000, claimed
// at his full retirement age, married 20 years) died; she is married to H, born
// 1962-03-20, PIA 1,000, who claims at 67 and dies in December 2030.
//
// Worksheet. 20 CFR 404.335(e) (and 404.336(e) for a surviving divorced wife):
// "You are unmarried, unless ... (1) You remarried after you became 60 years
// old." While H lives J is married, and the blank age establishes no (e)(1)
// remarriage at 60 or later, so nothing is paid on her first husband's record
// in 2029 and 2030: her own 5,040. From January 2031 she is unmarried, and
// entitlement can begin then (POMS RS 00207.003 A), so the reduction runs from
// that month (42 U.S.C. 402(q)(6)(A)(iii)): her attained-age zero month is
// February 1964 (index 23,569), January 2031 is index 24,372, so 803 months,
// 1 month before her survivor full retirement age of 67 (804 months);
// 84 months lie between 60 and 67, so 3,000 x (1 - 0.285 x 1/84) = 2,989.82 a
// month, 35,877.86 a year (2,989.8214 x 12).
//
// Rejected: the blank read as no remarriage (the engine before 2026-11-16): paid
// from her own claim at 744 months, 60 months early, 3,000 x (1 - 0.285 x
// 60/84) = 2,389.29 a month, 28,671.43 in every year from 2026, H alive or not.
// Rejected: the blank read as a bar for life: the widow benefit on H from
// January 2031, 1,000 x (1 - 0.285/84) = 996.61 a month, 11,959.29.
const blankRemarriageCaseB = (relationship: 'deceased' | 'surviving-divorced') => {
  const first: FormerSpouse = { id: 'first', relationship, dob: '1958-05-10', piaMonthly: 3_000, marriageYears: 20, remarriedAtAge: null }
  const paid = paidBy([person('H', '1962-03-20', 68), person('J', '1964-02-10')], [ss('H', 1_000, 67), ss('J', 600, 62, 0, [first])])
  return [paid('J', 2029), paid('J', 2030), paid('J', 2031)]
}
const blankRemarriageReadings = {
  readings: {
    marriedWithoutAnExceptionThenEntitledFromTheJanuaryAfterTheDeath: [5_040, 5_040, 35_877.86],
    blankReadAsNoRemarriage: [28_671.43, 28_671.43, 28_671.43],
    blankBarsForLife: [5_040, 5_040, 11_959.29],
  },
  accepted: 'marriedWithoutAnExceptionThenEntitledFromTheJanuaryAfterTheDeath',
} as const

describeRule('cfr-20-404-335-ordinary-widow-eligibility', {
  note: 'a blank remarriage age in a couple, through the whole household year',
  ...blankRemarriageReadings,
}, ({ accepted, readings }) => {
  it('pays nothing on a deceased spouse\'s record while the claimant is married on a blank remarriage age, then from the January after the current spouse\'s death', () => {
    const amounts = blankRemarriageCaseB('deceased')
    expect(amounts).toEqual(accepted)
    expect(amounts).not.toEqual(readings.blankReadAsNoRemarriage)
    expect(amounts).not.toEqual(readings.blankBarsForLife)
  })
})

describeRule('cfr-20-404-336-e-surviving-divorced-remarriage', {
  note: 'a blank remarriage age in a couple, through the whole household year',
  ...blankRemarriageReadings,
}, ({ accepted, readings }) => {
  it('pays nothing on a surviving-divorced record while the claimant is married on a blank remarriage age, then from the January after the current spouse\'s death', () => {
    const amounts = blankRemarriageCaseB('surviving-divorced')
    expect(amounts).toEqual(accepted)
    expect(amounts).not.toEqual(readings.blankReadAsNoRemarriage)
    expect(amounts).not.toEqual(readings.blankBarsForLife)
  })
})

// The second verification's gap S3, the age-60 boundary of case B's rule. J,
// born 1964-02-10, PIA 1,200, claims at 62 (February 2026). Her first husband
// died: PIA 3,000, claimed at his full retirement age, married 20 years. H, born
// 1962-03-20, PIA 2,200, claims at 67 and dies in December 2032. A remarriage at
// 60 is disregarded (42 U.S.C. 402(e)(3)(A): "marries after attaining age 60"),
// so the benefit on her first husband is paid from her own claim and reduced
// from it, 744 months: 3,000 x (1 - 0.285 x 60/84) = 2,389.29 a month, 28,671.43
// in 2033, more than the widow benefit on H, 2,200. Remarried at 59, the
// benefit is barred until H's death and starts in January 2033, at 827 months,
// past her survivor full retirement age: 3,000 a month, 36,000, which is what a
// remarriage at 60 would pay if it barred the benefit too.
describeRule('usc-42-402-q-6-A-iii-widow-reduction-from-entitlement-month', {
  note: 'a remarriage at exactly 60 does not bar the benefit, so its reduction runs from the own claim',
  readings: {
    remarriageAt60Disregarded: 28_671.43,
    remarriageAt60BarsUntilTheDeath: 36_000,
  },
  accepted: 'remarriageAt60Disregarded',
}, ({ accepted, readings }) => {
  it('reduces from the own claim when the remarriage was at 60, and from the January after the death when it was at 59', () => {
    const first = (remarriedAtAge: number): FormerSpouse => ({ id: 'first', relationship: 'deceased', dob: '1958-05-10', piaMonthly: 3_000, marriageYears: 20, remarriedAtAge })
    const paidAt = (remarriedAtAge: number) =>
      paidBy([person('H', '1962-03-20', 70), person('J', '1964-02-10')], [ss('H', 2_200, 67), ss('J', 1_200, 62, 0, [first(remarriedAtAge)])])
    expect(paidAt(60)('J', 2033)).toBe(accepted)
    expect(paidAt(60)('J', 2033)).not.toBe(readings.remarriageAt60BarsUntilTheDeath)
    expect(paidAt(59)('J', 2033)).toBe(readings.remarriageAt60BarsUntilTheDeath)
  })
})

// L11: H, born 1961-02-15, PIA 800, claimed at 64, dies in December 2027. J, born
// 1962-02-15, PIA 400, claimed at 64 (320 a month), has a living ex with a 4,000
// PIA after a 12-year marriage. From January 2028 J is unmarried: the divorced-
// spouse benefit, reduced for her 791 months then, 320 + 1,600 x (1 - 13 x 25/36%)
// = 1,775.56 a month, 21,306.67, is larger than the widow benefit on H, 660 a month.
describeRule('usc-42-402-b-1-C-divorced-spouse-after-widowhood', {
  readings: {
    unmarriedFromJanuaryAfterTheDeath: 21_306.67,
    marriedForLife: 7_920,
  },
  accepted: 'unmarriedFromJanuaryAfterTheDeath',
}, ({ accepted, readings }) => {
  it('pays a widowed couple member on a living ex\'s record from January after the death', () => {
    const ex: FormerSpouse = { id: 'ex', relationship: 'divorced', dob: '1958-06-15', piaMonthly: 4_000, marriageYears: 12, remarriedAtAge: null }
    const paid = paidBy([person('H', '1961-02-15', 66), person('J', '1962-02-15')], [ss('H', 800, 64), ss('J', 400, 64, 0, [ex])])
    expect(paid('J', 2027)).toBe(3_840)
    expect(paid('J', 2028)).toBe(accepted)
    expect(paid('J', 2028)).not.toBe(readings.marriedForLife)
  })
})

// L10 / worksheet E9: a single woman born 1960-01-15 (old-age FRA January 2027,
// survivor FRA 66y8m, September 2026), own PIA 500 claimed at 62 in 2022, with a
// deceased spouse (PIA 2,000, claimed at FRA, 20 years married): widow(er)
// benefit 1 - 0.285 x 56/80, 1,601 a month. $60,000 of 2026 wages: 17,760 is
// charged January-August (12,808), then against 1,658 from September; 11 deduction
// months, of which January-August are in the widow(er) reduction period. From
// 2027 she is paid 48 months early: 0.829 x 2,000 x 12 = 19,896. Crediting all 11
// months (the engine to 2026-09-29): 20,152.50.
describeRule('usc-42-402-q-6-A-iii-widow-reduction-from-entitlement-month', {
  note: 'months withheld after the survivor full-retirement-age month are not credited',
  readings: {
    onlyMonthsOfTheWidowReductionPeriod: 19_896,
    everyMonthWithheldWhileTheWidowBenefitWasPaid: 20_152.5,
  },
  accepted: 'onlyMonthsOfTheWidowReductionPeriod',
}, ({ accepted, readings }) => {
  it('credits the widow(er) benefit only with months before the survivor FRA month (E9)', () => {
    const deceased: FormerSpouse = { id: 'dec', relationship: 'deceased', dob: '1957-06-10', piaMonthly: 2_000, marriageYears: 20, remarriedAtAge: null }
    const paid = paidBy([person('P', '1960-01-15')], [ss('P', 500, 62, 0, [deceased]), wages('P', 60_000, 67)])
    expect(paid('P', 2026)).toBe(1_680)
    expect(paid('P', 2027)).toBe(accepted)
    expect(paid('P', 2027)).not.toBe(readings.everyMonthWithheldWhileTheWidowBenefitWasPaid)
  })
})

// The implementation review's gap ET14: the worker's two-thirds share of a
// partial month is held to his own benefit (20 CFR 404.440). W, born
// 1964-01-15, PIA 2,000, claims at 62 (1,400 a month) with $24,680 of 2026
// wages: an excess of 100. S, born 1959-01-20, PIA 100, claims at 67: her own
// 101.33 (two months of credits) and the spouse benefit on his record bring her
// total to 1,000 (the combination without her credits, POMS RS 00615.694), 898.67
// on his record. January's family benefit is 2,298.67; the 100 charged leaves
// 2,198.67, whose two thirds, 1,465.78, is more than his 1,400, so his share is
// 1,400 and hers the rest: he is paid 16,800 and she 12,000 - 100 = 11,900.
// Uncapped, he would be paid 16,865.78 and she 11,834.22.
describeRule('usc-42-403-b-1-worker-excess-charged-to-family', {
  note: 'the worker\'s share of a partial month held to his own benefit',
  readings: {
    workerShareHeldToHisBenefit: { w: 16_800, s: 11_900 },
    workerShareUncapped: { w: 16_865.78, s: 11_834.22 },
  },
  accepted: 'workerShareHeldToHisBenefit',
}, ({ accepted, readings }) => {
  it('gives the other the part of the worker\'s share above his own benefit (404.440)', () => {
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1959-01-20')], [ss('W', 2_000, 62), ss('S', 100, 67), wages('W', 24_680, 63)])
    const observed = { w: paid('W', 2026), s: paid('S', 2026) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.workerShareUncapped)
  })
})

// The implementation review's gap ET15: E5 with W's wages at $57,700, an excess
// of 16,610. January-September take 9 x 1,790 = 16,110; October the last 500,
// leaving 1,290, of which her third, 430, is more than her 390, so she is paid
// her whole 390 that month. His excess was still charged to that month, so it
// is one of her 10 spouse crediting months (POMS RS 00615.482 B.2): from January
// 2031 she is paid 280 + 600 x 0.691667 = 695 a month, 8,340. Crediting only a
// month in which her own share was reduced: 9 months, 8,310.
describeRule('poms-rs-00615-482-arf-crediting-months', {
  note: 'a spouse month the worker\'s excess was charged to, her prorated share paid in full',
  readings: {
    creditedWheneverHisExcessWasCharged: 8_340,
    creditedOnlyWhenHerShareWasReduced: 8_310,
  },
  accepted: 'creditedWheneverHisExcessWasCharged',
}, ({ accepted, readings }) => {
  it('credits the spouse benefit in a partial month whose prorated share is her whole benefit (RS 00615.482 B.2)', () => {
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1964-01-20')], [ss('W', 2_000, 62), ss('S', 400, 62), wages('W', 57_700, 63)])
    expect(paid('S', 2031)).toBe(accepted)
    expect(paid('S', 2031)).not.toBe(readings.creditedOnlyWhenHerShareWasReduced)
  })
})

// The implementation review's gap HY21: a former spouse's widow(er) benefit is
// charged, and credited, only from its first month of entitlement. P, born
// 1964-06-15, own PIA 500, claims at 62, entitled from June 2026; a deceased
// former spouse's record, PIA 2,000 claimed at his full retirement age: the
// widow(er) benefit, reduced at 744 months, is 1,592.86 a month. $60,000 of 2026
// wages, an excess of 17,760, withholds June-December, 7 months, all credited;
// January-May are paid under the claim-year convention, 7,964.29. From her June
// 2031 survivor full-retirement-age month she is priced at 751 months, 1,640.36:
// 2031 pays 5 x 1,592.86 + 7 x 1,640.36 = 19,446.79. Charged and credited from
// January: 1,354.29 in 2026 and 19,684.29 in 2031.
describeRule('poms-rs-00615-482-arf-crediting-months', {
  note: 'a former spouse\'s widow(er) benefit, from its first month of entitlement',
  readings: {
    fromItsFirstMonthOfEntitlement: { y2026: 7_964.29, y2031: 19_446.79 },
    fromJanuaryOfTheClaimYear: { y2026: 1_354.29, y2031: 19_684.29 },
  },
  accepted: 'fromItsFirstMonthOfEntitlement',
}, ({ accepted, readings }) => {
  it('charges and credits a former spouse\'s widow(er) benefit only from its first month of entitlement', () => {
    const deceased: FormerSpouse = { id: 'dec', relationship: 'deceased', dob: '1962-05-10', piaMonthly: 2_000, marriageYears: 20, remarriedAtAge: null }
    const paid = paidBy([person('P', '1964-06-15')], [ss('P', 500, 62, 0, [deceased]), wages('P', 60_000, 63)])
    const observed = { y2026: paid('P', 2026), y2031: paid('P', 2031) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.fromJanuaryOfTheClaimYear)
  })
})

// SSA 91 FR 67380: 2027 exemptions are 25,560 and 67,920.
// At 2.5% plan inflation, lower: 12×1,435 - floor((41,000-25,560)/2)=9,500.
// Higher: floor((76,875-67,920)/3)=2,985, charged in three months;
// 6×1,435 -2,985 +6×1,563.125 =15,003.75. The former proxy below differs.
// The implementation review's gaps HY12 and HY26: after the latest published
// year the exempt amounts grow at the plan's inflation (the recorded stand-in).
// At 2.5% inflation with fixed 2.5% worksheet COLA: born 1964-01-15, PIA 2,000,
// claims at 62, $40,000 of wages in 2026 and 2027 (41,000 in 2027): the 2027
// lower amount is 24,480 x 1.025 = 25,092, the excess floor((41,000 - 25,092)/2)
// = 7,954, and 2027 pays 12 x 1,435 - 7,954 = 9,266 (at 24,480: 8,960). Born
// 1960-07-15 (FRA month July 2027), claimed at 62, $150,000 a year: 2027's six
// months before July earn 76,875 against 65,160 x 1.025 = 66,789, an excess of
// 3,362, charged January to March; from July, 15 crediting months, 2,050 x 0.7625
// = 1,563.13: 2027 pays 6 x 1,435 - 3,362 + 6 x 1,563.13 = 14,626.75 (at 65,160:
// 14,083.75).
describeRule('usc-42-403-f-8-earnings-test-exempt-amounts', {
  note: 'published 2027 exemptions override the plan inflation proxy, in the ledger',
  readings: {
    published2027: { lower2027: 9_500, higher2027: 15_003.75 },
    carriedAtThePlansInflation: { lower2027: 9_266, higher2027: 14_626.75 },
    heldAtThe2026Amounts: { lower2027: 8_960, higher2027: 14_083.75 },
  },
  accepted: 'published2027',
}, ({ accepted, readings }) => {
  it('tests 2027 against the published 2027 amounts', () => {
    const lower = paidBy([person('P', '1964-01-15')], [ss('P', 2_000, 62), wages('P', 40_000, 64)], 2.5)
    const higher = paidBy([person('P', '1960-07-15')], [ss('P', 2_000, 62), wages('P', 150_000, 68)], 2.5)
    const observed = { lower2027: lower('P', 2027), higher2027: higher('P', 2027) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.heldAtThe2026Amounts)
  })
})

// PR #769 review, issue 1: a person paid on two records whose own excess is
// charged in a month. S, born 1964-01-20, PIA 400, claims at 62: her own 280 and
// the spouse benefit on W's record, (1,000 - 400) x 0.65 = 390. W, born
// 1964-01-15, PIA 2,000, claims at 62 and has no wages. S earns $25,000 in
// 2026, an excess of 260, all charged to January. A partial month is charged to
// each record in proportion to the benefits due on it (POMS RS 02501.145 B.2):
// 260 x 390/670 = 151.34 to the spouse benefit and 108.66 to her own, so both
// have a deduction that month, and each record's benefit is credited on its own
// (RS 00615.482 B.1 and B.3 note). From January 2031 her own benefit is priced
// 59 months early, 400 x (1 - 36 x 5/9% - 23 x 5/12%) = 281.67, and the spouse
// part 600 x (1 - 36 x 25/36% - 23 x 5/12%) = 392.50: 674.17 a month, 8,090.
// Crediting only the benefit charged first gives 8,070 (the spouse benefit) or
// 8,060 (her own).
describeRule('poms-rs-00615-482-arf-crediting-months', {
  note: 'a partial month charged to both records of a person paid on two',
  readings: {
    bothRecordsCredited: 8_090,
    onlyTheSpouseBenefitCredited: 8_070,
    onlyHerOwnBenefitCredited: 8_060,
  },
  accepted: 'bothRecordsCredited',
}, ({ accepted, readings }) => {
  it('credits both of her benefits for a month her own excess is charged against them (RS 02501.145 B.2; RS 00615.482 B.3 note)', () => {
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1964-01-20')], [ss('W', 2_000, 62), ss('S', 400, 62), wages('S', 25_000, 63)])
    expect(paid('S', 2026)).toBe(7_780)
    expect(paid('S', 2031)).toBe(accepted)
    expect(paid('S', 2031)).not.toBe(readings.onlyTheSpouseBenefitCredited)
    expect(paid('S', 2031)).not.toBe(readings.onlyHerOwnBenefitCredited)
  })
})

// PR #769 review, issue 2: the worker is also paid a survivor benefit on a
// former spouse's record. W, born 1964-01-15, PIA 2,000, claims at 62 (1,400);
// his first wife died (PIA 3,000, claimed at her full retirement age, married
// 20 years) and he remarried at 60, so the widower's benefit is paid from his
// claim, 3,000 x (1 - 0.285 x 60/84) = 2,389.29, of which 989.29 is paid on her
// record. S, born 1964-01-20, PIA 400, claims at 62: 280 and 390 on W's record.
// W's $60,000 of 2026 wages leave an excess of 17,760, charged against all of
// his benefits and the family benefit on his record, 2,779.29 a month
// (403(b)(1)(A), (B); RS 02501.145 A, B.1): January to June 16,675.71, and in
// July the last 1,084.29. The July charge falls on each record in proportion
// to what it pays him (RS 02501.145 B.2): 1,084.29 x 989.29/2,779.29 = 385.95
// on his first wife's record, 698.33 on his own. What is left on his record,
// 1,790 - 698.33 = 1,091.67, is shared two to one (20 CFR 404.439): W 727.78,
// S 363.89. W is paid 727.78 + 603.33 in July, and 2026 pays him 13,277.54 and
// S 5,673.89. Sharing two to one everything he is paid (the engine before this
// review) pays W 13,251.43 and S 5,700.
describeRule('usc-42-403-b-1-worker-excess-charged-to-family', {
  note: 'a worker also paid on a former spouse\'s record: each record charged in proportion, the split two to one only on his own',
  readings: {
    apportionedByRecordThenTwoToOne: { w: 13_277.54, s: 5_673.89 },
    twoToOneOverEverythingHeIsPaid: { w: 13_251.43, s: 5_700 },
  },
  accepted: 'apportionedByRecordThenTwoToOne',
}, ({ accepted, readings }) => {
  it('charges the worker\'s partial month to each record in proportion and shares only his own record two to one (RS 02501.145 B.2; 404.439)', () => {
    const first: FormerSpouse = { id: 'first', relationship: 'deceased', dob: '1962-05-10', piaMonthly: 3_000, marriageYears: 20, remarriedAtAge: 60 }
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1964-01-20')], [ss('W', 2_000, 62, 0, [first]), ss('S', 400, 62), wages('W', 60_000, 63)])
    const observed = { w: paid('W', 2026), s: paid('S', 2026) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.twoToOneOverEverythingHeIsPaid)
    // Every month charged, January to July, was a deduction on each of the
    // three benefits either way, so the later years agree: from January 2031
    // the spouse part is priced 53 months early, 600 x (1 - 25% - 17 x 5/12%)
    // = 407.50, and S is paid 12 x (280 + 407.50) = 8,250.
    expect(paid('S', 2031)).toBe(8_250)
  })
})

// The same household with $61,830 of W's wages, an excess of 18,675: July's last
// 1,999.29 falls 711.63 on his first wife's record and 1,287.66 on his own,
// leaving 502.34 there, W 334.89 and S 167.45, neither above what each is due.
// 2026 pays W 12,558.98 and S 5,477.45; two to one over everything he is paid,
// 12,466.43 and 5,570.
describeRule('usc-42-403-b-1-worker-excess-charged-to-family', {
  note: 'a worker also paid on a former spouse\'s record, no share capped',
  readings: {
    apportionedByRecordThenTwoToOne: { w: 12_558.98, s: 5_477.45 },
    twoToOneOverEverythingHeIsPaid: { w: 12_466.43, s: 5_570 },
  },
  accepted: 'apportionedByRecordThenTwoToOne',
}, ({ accepted, readings }) => {
  it('apportions a partial month by record when no share reaches what the person is due', () => {
    const first: FormerSpouse = { id: 'first', relationship: 'deceased', dob: '1962-05-10', piaMonthly: 3_000, marriageYears: 20, remarriedAtAge: 60 }
    const paid = paidBy([person('W', '1964-01-15'), person('S', '1964-01-20')], [ss('W', 2_000, 62, 0, [first]), ss('S', 400, 62), wages('W', 61_830, 63)])
    const observed = { w: paid('W', 2026), s: paid('S', 2026) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.twoToOneOverEverythingHeIsPaid)
  })
})

// PR #769 review, issue 3: a full-retirement-age year for a birth with FRA
// months (66 and 10 months for 1959). Born 1959-06-15: FRA month April 2026.
// Claimed at 62 in June 2021, 58 months early: 2,000 x (1 - 36 x 5/9% - 22 x
// 5/12%) = 1,416.67 a month. $300,000 of 2026 wages: the three months before
// April earn 75,000, an excess of floor((75,000 - 65,160)/3) = 3,280, charged
// January, February and 446.67 of March: three crediting months, so from April
// she is paid 55 months early, 1,441.67. 2026 pays 3 x 1,416.67 - 3,280 +
// 9 x 1,441.67 = 13,945, and 2027 17,300. Testing the year she attains 66
// (2025, the whole-years rule) leaves 2026 untested: 17,000 in each year. One
// month more before April (four) withholds January to March in full: 12,975;
// one month fewer (two) earns 50,000, under the higher amount: 17,000.
describeRule('usc-42-403-f-3-fra-year-months-before-fra', {
  note: 'a full-retirement-age year with FRA months: born 1959, FRA 66 and 10 months',
  readings: {
    theMonthsBeforeTheFraMonth: { y2026: 13_945, y2027: 17_300 },
    theYearOfTheWholeYears: { y2026: 17_000, y2027: 17_000 },
    oneMonthTooMany: { y2026: 12_975, y2027: 17_300 },
  },
  accepted: 'theMonthsBeforeTheFraMonth',
}, ({ accepted, readings }) => {
  it('tests 2026 for a person born 1959-06-15, against the three months before April', () => {
    const paid = paidBy([person('P', '1959-06-15')], [ss('P', 2_000, 62), wages('P', 300_000, 68)])
    const observed = { y2026: paid('P', 2026), y2027: paid('P', 2027) }
    expect(observed).toEqual(accepted)
    expect(observed).not.toEqual(readings.theYearOfTheWholeYears)
    expect(observed).not.toEqual(readings.oneMonthTooMany)
  })
})
