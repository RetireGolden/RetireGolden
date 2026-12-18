/**
 * What an IRA-funded qualified annuity purchase IS, and what this engine now
 * makes of it.
 *
 * The statutory chain is short and it is not in dispute. Section 408(d)(1)
 * taxes only an amount "paid or distributed out of an individual retirement
 * plan"; buying an annuity contract with the account pays nothing out, whether
 * the result is a section 408(b) individual retirement annuity — which section
 * 7701(a)(37)(B) makes an individual retirement plan in its own right — or an
 * annuity contract held as an asset of the section 408(a) trust. Publication
 * 590-B states both halves in two sentences: not taxed on receipt of the
 * contract, taxed when the payments start. Section 408(d)(2) then treats every
 * individual retirement plan as one contract and every distribution in a year
 * as one distribution, so the contract sits inside the Form 8606 line 6
 * denominator and its payments take the same share of basis as everything else
 * the aggregate pays out that year.
 *
 * THE ENGINE USED TO GET THE FIRST SENTENCE RIGHT AND THE REST WRONG, for one
 * structural reason: a Plan annuity account has no balance, so the premium left
 * the owned-IRA pool at the purchase pass and there was nowhere for it to land.
 * Two of the three consequences that followed are closed here and the third is
 * elsewhere:
 *
 *   - the line 6 denominator lost the contract, so the basis fraction was too
 *     large and the residual IRA recovered basis too fast. A contract-value
 *     channel now carries it, credited by the premium and debited by the
 *     payments, and added to line 6 beside the December 31 pool;
 *   - the payments were taxed in full, taking no share of the basis at all.
 *     They are minted as their own line-7 occurrence now and priced at the
 *     year's own fraction;
 *   - the required-distribution base lost the contract, which the regulations
 *     permit only for a QLAC — closed on 2026-08-07 by refusing the shape
 *     rather than by pricing it, so that suite now pins a refusal.
 *
 * A fourth rule is pinned here without being one of the three, because it is
 * about the QLAC cap rather than the character of the purchase: the cap is one
 * running total across every arrangement of an individual. The engine measured
 * each contract against the whole of it until 2026-12-14 and now keeps the
 * running total per owner.
 *
 * EVERY FIXTURE BELOW RUNS AT A 0 PERCENT RETURN, and that is not decoration.
 * It makes the contract's December 31 value exactly the premium less the
 * payments — a single premium, no growth, and nothing for a valuation to be
 * uncertain about — so the figures are arithmetic from the quoted authority
 * rather than a reading of the engine's contract-value convention. That
 * convention is where the fair market value none of this can supply is
 * registered, at `irc-408-d-2-C-annuity-contract-close-of-year-value`, and it
 * is deliberately not exercised here: a fixture that ran at a return would be
 * measuring the convention and calling it aggregation.
 */
import { expect, it } from 'vitest'

import { createEmptyPlan, parsePlan, type Account, type Plan } from '../../model/plan.js'
import { migratePlanToCurrent } from '../../model/migrations.js'
import { createFlatTaxCalculator } from '../../testing/flatTax.js'
import { simulatePlan } from '../../projection/simulate.js'
import { describeRule } from '../describeRule.js'

let counter = 0
const testIds = (): string => `approx-annuity-${++counter}`
const fixedNow = (): Date => new Date('2026-06-11T00:00:00.000Z')
const noTax = createFlatTaxCalculator(0)

/** One person, flat dollars, flat returns: every figure below is the statutory one. */
function soloPlan(dob: string): Plan {
  const plan = createEmptyPlan({ newId: testIds, now: fixedNow })
  plan.household.people[0] = {
    id: 'p1',
    name: 'Pat',
    dob,
    sex: 'average',
    retirementAge: null,
    longevity: { planningAge: 95, source: 'manual' },
  }
  plan.assumptions.inflationPct = 0
  plan.assumptions.defaultReturnPct = 0
  // Spending is funded from cash so that nothing but the requirement, the
  // premium, the conversion and the contract's own payments moves through the
  // IRA, and the annuity purchase is the only variable between two runs.
  plan.expenses.baseAnnual = 0
  plan.expenses.healthcare = {
    pre65MonthlyPremiumPerPerson: 0,
    applyAcaCredit: false,
    medicareExtrasMonthlyPerPerson: 0,
  }
  return plan
}

interface AnnuityHousehold {
  /** Birth date, which fixes the age and so the Uniform Lifetime divisor. */
  readonly dob: string
  readonly iraBalance: number
  readonly basis: number
  /** Zero for the counterfactual household that buys no contract. */
  readonly premium: number
  readonly conversion?: number
  /** Owner age at which the contract starts paying. */
  readonly startAge?: number
  readonly monthlyAmount?: number
  readonly qlac?: boolean
}

function household(spec: AnnuityHousehold): Plan {
  const plan = soloPlan(spec.dob)
  const ira: Account = {
    type: 'traditional',
    id: 'annuity-fixture-ira',
    name: 'IRA',
    ownerPersonId: 'p1',
    annualReturnPct: 0,
    kind: 'ira',
    balance: spec.iraBalance,
    annualContribution: 0,
    nondeductibleBasis: spec.basis,
  }
  plan.accounts = [
    {
      type: 'cash',
      id: 'annuity-fixture-cash',
      name: 'Cash',
      ownerPersonId: null,
      annualReturnPct: 0,
      balance: 500_000,
      annualContribution: 0,
    },
    ira,
    {
      type: 'roth',
      id: 'annuity-fixture-roth',
      name: 'Roth IRA',
      ownerPersonId: 'p1',
      annualReturnPct: null,
      kind: 'ira',
      balance: 0,
      annualContribution: 0,
    },
    ...(spec.premium > 0
      ? [{
        type: 'annuity' as const,
        id: 'annuity-fixture-contract',
        name: 'Qualified annuity',
        ownerPersonId: 'p1',
        annualReturnPct: null,
        // 76 is this household's age in the 2026 purchase year, so the default
        // contract is an immediate one. A deferred default would be refused at
        // parse for every suite below that does not opt into a QLAC: only a
        // QLAC may commence after the owner's required beginning date.
        startAge: spec.startAge ?? 76,
        monthlyAmount: spec.monthlyAmount ?? 0,
        colaPct: 0,
        taxablePct: 100,
        purchase: {
          year: 2026,
          premium: spec.premium,
          fundingAccountId: ira.id,
          taxQualification: 'qualified' as const,
          ...(spec.qlac === true ? { qlac: true } : {}),
        },
      }]
      : []),
  ]
  if (spec.conversion !== undefined && spec.conversion > 0) {
    plan.strategies.rothConversion = {
      mode: 'manual',
      conversions: [{ year: 2026, amount: spec.conversion }],
    }
  }
  return plan
}

function validate(plan: Plan): Plan {
  const parsed = parsePlan(plan)
  if (!parsed.ok) throw new Error(parsed.issues.join('; '))
  return parsed.plan
}

function project(plan: Plan) {
  return simulatePlan(validate(plan), { startYear: 2026, taxCalculator: noTax })
}

function yearOf(plan: Plan, year: number) {
  return project(plan).years.find((y) => y.year === year)!
}

// --------------------------------------------------------------------------
// The shared household. A 76-year-old in 2026 with a 1,000,000 dollar IRA that
// is 20 percent basis, taking the Uniform Lifetime requirement on a divisor of
// 23.7, and paying a 200,000 dollar qualified premium out of that same IRA. The
// premium is a fifth of the account on purpose: large enough that dropping it
// out of the denominator is unmistakable, small enough that the account still
// funds the requirement and the conversion out of what remains.
const IRA_BALANCE = 1_000_000
const IRA_BASIS = 200_000
const PREMIUM = 200_000
const CONVERSION = 100_000
const REQUIRED_DISTRIBUTION = IRA_BALANCE / 23.7
/** Form 8606 lines 7 and 8: the requirement, plus the conversion. */
const ANNUAL_GROSS = REQUIRED_DISTRIBUTION + CONVERSION

/**
 * Form 8606 line 9 on the compelled reading, at a 0 percent return.
 *
 * Line 6 is the December 31 value of every traditional IRA, which is what the
 * account kept PLUS the contract the account bought — the premium moved value
 * between two line-6 assets and destroyed none of it. Adding lines 7 and 8 back
 * under 408(d)(2)(C) therefore returns the opening balance exactly, and the
 * purchase is invisible to the form. Written as the sum rather than as
 * `IRA_BALANCE` so the cancellation is on the page and not in a comment.
 */
const STATUTORY_LINE9 =
  (IRA_BALANCE - PREMIUM - ANNUAL_GROSS) + PREMIUM + ANNUAL_GROSS
/** The engine's pool once the premium has left it and nothing has replaced it. */
const ENGINE_DENOMINATOR = IRA_BALANCE - PREMIUM

describeRule('irc-408-d-2-A-annuity-contract-outside-the-form-8606-aggregate', {
  readings: {
    // 408(d)(2)(A) with 7701(a)(37)(B), or Form 8606 line 6 read against a
    // trust that still holds the contract: line 9 is 1,000,000, the fraction is
    // 0.2, and the year's 142,194.09 of lines 7 and 8 carries 113,755.27 of
    // ordinary income.
    statuteKeepsTheContractInTheAggregate:
      ANNUAL_GROSS * (1 - IRA_BASIS / STATUTORY_LINE9),
    // What the engine used to do: the premium left the pool and landed nowhere,
    // so the denominator was 800,000, the fraction 0.25, and the same
    // distributions carried 106,645.57. Kept as a reading rather than deleted,
    // because a fixture that named only the answer could not fail if the
    // contract quietly left line 6 again.
    poolWithoutTheContractItBought:
      ANNUAL_GROSS * (1 - IRA_BASIS / ENGINE_DENOMINATOR),
  },
  accepted: 'statuteKeepsTheContractInTheAggregate',
  note: 'the line 6 denominator',
}, ({ accepted, readings }) => {
  const withContract = () => household({
    dob: '1950-01-01', // 76 in 2026
    iraBalance: IRA_BALANCE,
    basis: IRA_BASIS,
    premium: PREMIUM,
    conversion: CONVERSION,
  })
  const withoutContract = () => household({
    dob: '1950-01-01',
    iraBalance: IRA_BALANCE,
    basis: IRA_BASIS,
    premium: 0,
    conversion: CONVERSION,
  })

  it('recovers basis at the fraction the whole aggregate produces', () => {
    const year = yearOf(withContract(), 2026)

    // The reading rests on this requirement and this conversion. If either
    // moves, the figures below stop being about the denominator.
    expect(year.rmd).toBeCloseTo(REQUIRED_DISTRIBUTION, 6)
    expect(year.rothConversion).toBeCloseTo(CONVERSION, 6)
    expect(year.qcd).toBe(0)

    // TO THE CENT, NOT TO THE FLOAT, and now that this shape settles it has to
    // be. The settlement allocates basis in whole cents and allocates Form 8606
    // lines 7 and 8 independently, so it agrees with the closed form above to
    // within those roundings and not beyond; a tighter tolerance would be
    // pinning the quantization rather than the aggregation.
    expect(year.magi).toBeCloseTo(accepted, 2)
    expect(year.magi).toBeCloseTo(113_755.27, 2)
    expect(year.magi).not.toBeCloseTo(readings.poolWithoutTheContractItBought, 6)
    // What the missing contract was worth to this household in one year, back
    // when it was missing.
    expect(accepted - readings.poolWithoutTheContractItBought)
      .toBeCloseTo(7_109.70, 2)
  })

  it('makes a purchase the form cannot see invisible to the engine too', () => {
    // The cleanest statement available, and it is now an equality rather than a
    // gap. On the compelled reading the premium is a move between two line-6
    // assets, so the household that bought the contract and the household that
    // did not report the SAME ordinary income — the form has no term that
    // distinguishes them. Neither does the engine, to the cent.
    const bought = yearOf(withContract(), 2026)
    const kept = yearOf(withoutContract(), 2026)

    expect(kept.magi).toBeCloseTo(accepted, 2)
    // The two households agree to the FLOAT, not merely to the cent, which is
    // stronger than either agrees with the closed form: both run the same
    // settled allocation over the same line 9, so the same roundings fall the
    // same way on each.
    expect(bought.magi).toBeCloseTo(kept.magi, 9)
    expect(bought.magi - kept.magi).toBeCloseTo(0, 9)

    // And both arms take the same code path now, which is the other half of the
    // change: the household with the contract used to be refused by the exact
    // settlement with `annuityStageRequired` and priced by the legacy fallback.
    expect(kept.ownedNonRothIraAnnualReplay).toBeDefined()
    expect(bought.ownedNonRothIraAnnualReplay).toBeDefined()
  })

  it('carries the contract at the value the aggregate lost, and no more', () => {
    // The mechanism, pinned so a reader can check the denominator rather than
    // infer it from an income figure. The account keeps 657,805.91, the
    // contract holds the 200,000 premium, and the two plus the year's lines 7
    // and 8 are the 1,000,000 the household opened with.
    const year = yearOf(withContract(), 2026)
    const owner = year.ownedNonRothIraAnnualReplay!.annualReplay.ownerReplays[0]!
    expect(owner.annualObservation.aggregateYearEndApplicableBalanceAmount)
      .toBe(Math.round((IRA_BALANCE - PREMIUM - ANNUAL_GROSS) * 100))
    expect(owner.annualBasisRatio.denominatorMinorUnits)
      .toBe(Math.round(STATUTORY_LINE9 * 100))
    expect(owner.annualBasisRatio.numeratorMinorUnits)
      .toBe(IRA_BASIS * 100)
  })
})

// --------------------------------------------------------------------------
// The payment side. An 80-year-old, so the contract can start paying in the
// same year it is bought and the whole question fits inside one tax year: a
// 1,000,000 dollar IRA that is 20 percent basis, a 200,000 dollar premium, a
// 49,504.95 requirement on the age-80 divisor of 20.2, and 1,000 a month out of
// the contract from the start.
const PAYOUT_IRA_BALANCE = 1_000_000
const PAYOUT_BASIS = 200_000
const PAYOUT_PREMIUM = 200_000
const PAYOUT_MONTHLY = 1_000
const PAYOUT_ANNUAL = PAYOUT_MONTHLY * 12
const PAYOUT_REQUIRED_DISTRIBUTION = PAYOUT_IRA_BALANCE / 20.2
/**
 * The year's own taxable fraction, over the whole aggregate.
 *
 * Line 6 is the account's December 31 balance plus the contract's, and adding
 * the year's distributions back under 408(d)(2)(C) returns the opening balance
 * exactly: the premium moved value between two line-6 assets and the payment
 * came out of one of them, so at a flat return nothing was created or
 * destroyed. Written as the opening balance for that reason — line 9 is
 * 1,000,000 and the fraction is 0.2 — rather than as the sum of the parts,
 * which the suite above already pins from the other direction.
 */
const STATUTORY_TAXABLE_FRACTION =
  1 - PAYOUT_BASIS / PAYOUT_IRA_BALANCE

describeRule('irc-408-d-2-B-annuity-payment-outside-the-annual-basis-fraction', {
  readings: {
    // 408(d)(2)(B) with Publication 590-B: one distribution, one fraction. The
    // requirement and the annuity payment are 61,504.95 together; line 6 is the
    // 750,495.05 the account kept plus the 188,000 the contract still holds, so
    // line 9 is 1,000,000, the fraction is 0.2, and the year is 49,203.96.
    statuteAppliesOneFractionToEveryDistribution:
      (PAYOUT_REQUIRED_DISTRIBUTION + PAYOUT_ANNUAL) * STATUTORY_TAXABLE_FRACTION,
    // What the engine used to do: the year's fraction on the requirement and
    // 1.00 on the payment. Kept as a reading so the fixture still fails if the
    // fully-ordinary branch is ever quietly restored.
    paymentChargedInFullBesideTheRequirement:
      PAYOUT_REQUIRED_DISTRIBUTION * STATUTORY_TAXABLE_FRACTION + PAYOUT_ANNUAL,
  },
  accepted: 'statuteAppliesOneFractionToEveryDistribution',
  note: 'the payment’s share of basis',
}, ({ accepted, readings }) => {
  const paying = (monthlyAmount: number) => household({
    dob: '1946-01-01', // 80 in 2026, so the contract pays in its purchase year
    iraBalance: PAYOUT_IRA_BALANCE,
    basis: PAYOUT_BASIS,
    premium: PAYOUT_PREMIUM,
    startAge: 80,
    monthlyAmount,
  })

  it('prices the annuity payment at the fraction the aggregate produced', () => {
    const year = yearOf(paying(PAYOUT_MONTHLY), 2026)

    expect(year.rmd).toBeCloseTo(PAYOUT_REQUIRED_DISTRIBUTION, 6)
    expect(year.incomes.annuity).toBeCloseTo(PAYOUT_ANNUAL, 6)

    expect(year.magi).toBeCloseTo(accepted, 2)
    expect(year.magi).toBeCloseTo(49_203.96, 2)
    expect(year.magi)
      .not.toBeCloseTo(readings.paymentChargedInFullBesideTheRequirement, 6)
    // Exactly the basis share the payment used to be refused: 12,000 at 0.2.
    expect(readings.paymentChargedInFullBesideTheRequirement - accepted)
      .toBeCloseTo(2_400, 6)
  })

  it('adds the payment at its taxable share and not at its face', () => {
    // Isolating the claim from the size of the payment. Turning the contract's
    // payments on adds 9,600 to income, which is 12,000 at the year's own 0.8 —
    // and that is what "took its share of the basis" means arithmetically. The
    // full 12,000 is what it used to add.
    const silent = yearOf(paying(0), 2026)
    const paid = yearOf(paying(PAYOUT_MONTHLY), 2026)

    expect(silent.incomes.annuity).toBe(0)
    expect(paid.incomes.annuity).toBeCloseTo(PAYOUT_ANNUAL, 6)
    expect(paid.magi - silent.magi)
      .toBeCloseTo(PAYOUT_ANNUAL * STATUTORY_TAXABLE_FRACTION, 6)
    expect(paid.magi - silent.magi).toBeCloseTo(9_600, 6)
    expect(paid.magi - silent.magi).not.toBeCloseTo(PAYOUT_ANNUAL, 6)
    // THE SILENT RUN IS NOT A CONTROL FOR THE FRACTION, and saying so is the
    // point of asserting it separately: a contract that pays nothing still
    // holds its whole 200,000 premium in line 6, so its year runs at a
    // different denominator and a different fraction from the paying one. What
    // the difference above isolates is the payment, not the fraction.
    expect(silent.magi).toBeCloseTo(
      PAYOUT_REQUIRED_DISTRIBUTION *
        (1 - PAYOUT_BASIS / PAYOUT_IRA_BALANCE), 2,
    )
  })

  it('prices a payment the same whoever the contract is named for, and v7 names the funding owner', () => {
    // THE OWNER KEY, INVERTED FROM A DEFECT PIN. This assertion existed as a
    // standalone probe that pinned the OPPOSITE figure, because the projection
    // looked the settled character up under the contract's own owner while the
    // settlement published it under the pool owner -- the funding IRA's. On a
    // Plan that names one spouse's contract against the other's IRA the lookup
    // missed, the payment kept its whole face amount in income, and the
    // settlement spent the basis on the allocation it had already published:
    // tax charged, basis gone, every paying year, permanently.
    //
    // The two households below differ in ONE field, whose name is on the
    // contract, and the statute has no term that reads it. Section 408(d)(2)
    // aggregates one individual's retirement plans; which individual is decided
    // by whose dollars bought the contract, not by whose name the Plan put on
    // it. So their settlements were always identical to the cent -- same
    // denominator, same line-7 allocations, same carryforward -- and now their
    // incomes are too.
    const crossOwnerHousehold = (contractOwner: string | null): Plan => {
      const plan = createEmptyPlan({ newId: testIds, now: fixedNow })
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        {
          id: 'p1', name: 'Pat', dob: '1946-01-01', sex: 'average',
          retirementAge: null, longevity: { planningAge: 95, source: 'manual' },
        },
        {
          id: 'p2', name: 'Sam', dob: '1946-01-01', sex: 'average',
          retirementAge: null, longevity: { planningAge: 95, source: 'manual' },
        },
      ]
      plan.assumptions.inflationPct = 0
      plan.assumptions.defaultReturnPct = 0
      plan.expenses.baseAnnual = 0
      plan.expenses.healthcare = {
        pre65MonthlyPremiumPerPerson: 0,
        applyAcaCredit: false,
        medicareExtrasMonthlyPerPerson: 0,
      }
      // p2 owns the IRA that pays the premium, so p2 owns the aggregate.
      plan.accounts = [
        {
          type: 'cash', id: 'cross-cash', name: 'Cash', ownerPersonId: null,
          annualReturnPct: 0, balance: 500_000, annualContribution: 0,
        },
        {
          type: 'traditional', id: 'cross-ira', name: 'IRA',
          ownerPersonId: 'p2', annualReturnPct: 0, kind: 'ira',
          balance: PAYOUT_IRA_BALANCE, annualContribution: 0,
          nondeductibleBasis: PAYOUT_BASIS,
        },
        {
          type: 'annuity', id: 'cross-contract', name: 'Qualified annuity',
          ownerPersonId: contractOwner, annualReturnPct: null, startAge: 80,
          monthlyAmount: PAYOUT_MONTHLY, colaPct: 0, taxablePct: 100,
          purchase: {
            year: 2026, premium: PAYOUT_PREMIUM,
            fundingAccountId: 'cross-ira', taxQualification: 'qualified',
          },
        },
      ]
      return plan
    }
    // Schema v7 (decision D-PEOPLE-ORDER) refuses both other shapes at
    // parse: an IRA is "for the exclusive benefit of an individual" (IRC
    // 408(a)) and an IRA annuity "is not transferable by the owner" (IRC
    // 408(b)(1)), so the model names the funding IRA's owner, and an annuity
    // naming nobody names no one whose age and life it pays on
    // (irc-72-c-3-A-annuity-measured-on-named-lives). A stored plan carrying either is repaired at load to p2, the
    // funding owner, and says so. (A caller-built cross-owner plan no longer
    // reaches the settlement replay at all: the replay re-validates the plan
    // and refuses the shape.)
    expect(parsePlan(crossOwnerHousehold('p1')).ok).toBe(false)
    expect(parsePlan(crossOwnerHousehold(null)).ok).toBe(false)
    const loaded = (contractOwner: string | null) => {
      const migrated = migratePlanToCurrent(JSON.parse(JSON.stringify(crossOwnerHousehold(contractOwner))))
      if (!migrated.ok) throw new Error(JSON.stringify(migrated))
      return migrated
    }
    expect(loaded('p1').repairs).toContainEqual(expect.objectContaining({
      kind: 'annuityOwnerMatchedToFundingAccount', fromOwnerPersonId: 'p1', toOwnerPersonId: 'p2',
    }))
    expect(loaded(null).repairs).toContainEqual(expect.objectContaining({
      kind: 'guaranteedIncomeOwnerBackFilled', ownerPersonId: 'p2', basis: 'fundingAccountOwner', movesFigures: true,
    }))
    const settlementOf = (plan: Plan) => {
      const year = yearOf(plan, 2026)
      const owner = year.ownedNonRothIraAnnualReplay!.annualReplay.ownerReplays
        .find((entry) => entry.ownerPersonId === 'p2')!
      return { year, owner }
    }

    const sameOwner = settlementOf(crossOwnerHousehold('p2'))
    // A contract that was named for p1, as loaded: its annuitant is the funding owner.
    const crossOwner = settlementOf(loaded('p1').plan)
    // A contract that named NOBODY, as loaded: its annuitant is the funding owner.
    const unnamed = settlementOf(loaded(null).plan)

    // The settlements were never in question. Same pool, same denominator.
    for (const result of [sameOwner, crossOwner, unnamed]) {
      expect(result.owner.annualBasisRatio.denominatorMinorUnits)
        .toBe(PAYOUT_IRA_BALANCE * 100)
      expect(result.owner.line7AllocationEvidence.allocations.map((entry) => [
        entry.sourceAccountId, entry.grossAmount, entry.allocatedBasisAmount,
      ])).toEqual([
        ['cross-contract', PAYOUT_ANNUAL * 100, PAYOUT_ANNUAL * 20],
        ['cross-ira', 4_950_495, 990_099],
      ])
      expect(result.owner.nextYearOpeningBasisAmount)
        .toBe(sameOwner.owner.nextYearOpeningBasisAmount)
    }

    // AND NOW THE INCOMES AGREE, which is what changed. Each reports the one
    // statutory figure -- one fraction over the whole aggregate -- rather than
    // the 51,603.96 the cross-owner arm used to report by charging the payment
    // in full while its settlement handed the basis away.
    expect(sameOwner.year.magi).toBeCloseTo(accepted, 2)
    expect(crossOwner.year.magi).toBeCloseTo(accepted, 2)
    expect(unnamed.year.magi).toBeCloseTo(accepted, 2)
    expect(crossOwner.year.magi).toBeCloseTo(sameOwner.year.magi, 9)
    expect(unnamed.year.magi).toBeCloseTo(sameOwner.year.magi, 9)
    expect(crossOwner.year.magi).not.toBeCloseTo(
      readings.paymentChargedInFullBesideTheRequirement, 2)
    // The overstatement it used to carry, stated so the fixture names the size
    // of what it is preventing: the payment's whole basis share, every year.
    expect(readings.paymentChargedInFullBesideTheRequirement -
      accepted).toBeCloseTo(2_400, 2)
  })

  it('keeps a cross-owner contract whole across every paying year', () => {
    // The defect was permanent, not a purchase-year artefact: it recurred for
    // as long as the contract paid, and each year's overstatement was that
    // year's payment at that year's nontaxable fraction. A single-year fixture
    // could not have told a one-off from a recurrence, so this runs the shape
    // out and compares the whole series.
    const series = (contractOwner: string | null): number[] => {
      const plan = createEmptyPlan({ newId: testIds, now: fixedNow })
      plan.household.filingStatus = 'marriedFilingJointly'
      plan.household.people = [
        {
          id: 'p1', name: 'Pat', dob: '1950-01-01', sex: 'average',
          retirementAge: null, longevity: { planningAge: 84, source: 'manual' },
        },
        {
          id: 'p2', name: 'Sam', dob: '1950-01-01', sex: 'average',
          retirementAge: null, longevity: { planningAge: 84, source: 'manual' },
        },
      ]
      plan.assumptions.inflationPct = 0
      plan.assumptions.defaultReturnPct = 0
      plan.expenses.baseAnnual = 0
      plan.expenses.healthcare = {
        pre65MonthlyPremiumPerPerson: 0,
        applyAcaCredit: false,
        medicareExtrasMonthlyPerPerson: 0,
      }
      plan.accounts = [
        {
          type: 'cash', id: 'series-cash', name: 'Cash', ownerPersonId: null,
          annualReturnPct: 0, balance: 500_000, annualContribution: 0,
        },
        {
          type: 'traditional', id: 'series-ira', name: 'IRA',
          ownerPersonId: 'p2', annualReturnPct: 0, kind: 'ira',
          balance: 400_000, annualContribution: 0, nondeductibleBasis: 120_000,
        },
        {
          // Immediate, so the contract is one the regulations permit without
          // a QLAC declaration: 1.401(a)(9)-6(a)(3)(i) requires payments to
          // commence by the required beginning date, which for a 1950 birth is
          // age 76, and this owner is 76 in the purchase year.
          type: 'annuity', id: 'series-contract', name: 'Qualified annuity',
          ownerPersonId: contractOwner, annualReturnPct: null, startAge: 76,
          monthlyAmount: 500, colaPct: 0, taxablePct: 100,
          purchase: {
            year: 2026, premium: 60_000,
            fundingAccountId: 'series-ira', taxQualification: 'qualified',
          },
        },
      ]
      // Schema v7 refuses the cross-owner and unnamed shapes at parse and
      // repairs them at load to the funding owner (see the test above), so
      // each arm is loaded the way a stored plan is.
      const migrated = migratePlanToCurrent(JSON.parse(JSON.stringify(plan)))
      if (!migrated.ok) throw new Error(JSON.stringify(migrated))
      return simulatePlan(migrated.plan, {
        startYear: 2026, horizonEndYear: 2032, taxCalculator: noTax,
      }).years.map((year) => year.magi)
    }

    const control = series('p2')
    const cross = series('p1')
    const unnamed = series(null)
    // Every year, to the float. The contract pays from its purchase year on, so
    // every year in the series carries a payment that could have diverged.
    expect(cross).toEqual(control)
    expect(unnamed).toEqual(control)
    expect(control).toHaveLength(7)
    expect(control.every((magi) => magi > 0)).toBe(true)
  })
})

// --------------------------------------------------------------------------
// The seed, which trusts a premium the engine never watched move
// --------------------------------------------------------------------------

// A contract bought BEFORE the projection starts had its premium paid in a year
// the ledger never ran, so the channel has to open somewhere. It opens at the
// Plan's quoted premium less the payments the contract made in the meantime —
// and the quoted premium is not always what the contract received. A purchase
// INSIDE the projection funds `min(premium, spendable)`, so a premium larger
// than its funding account leaves the account empty and the contract short; a
// purchase before the projection has no balance left to have been short of, and
// nothing in the Plan records the shortfall.
//
// So one contract has two values, decided by nothing but which year the
// projection starts in. Both households below are the SAME household at the
// SAME instant: the second is the first, reopened a year later with the balance
// the first ended that year holding.
const SEED_IRA_BALANCE = 30_000
const SEED_QUOTED_PREMIUM = 90_000
const SEED_MONTHLY = 500
const SEED_ANNUAL_PAYMENT = SEED_MONTHLY * 12

function seedHousehold(iraBalance: number): Plan {
  const plan = soloPlan('1950-01-01') // 76 in 2026, so the contract pays at once
  plan.accounts = [
    {
      type: 'cash', id: 'seed-cash', name: 'Cash', ownerPersonId: null,
      annualReturnPct: 0, balance: 500_000, annualContribution: 0,
    },
    {
      type: 'traditional', id: 'seed-ira', name: 'IRA', ownerPersonId: 'p1',
      annualReturnPct: 0, kind: 'ira', balance: iraBalance,
      annualContribution: 0, nondeductibleBasis: 0,
    },
    {
      type: 'annuity', id: 'seed-contract', name: 'Qualified annuity',
      ownerPersonId: 'p1', annualReturnPct: null, startAge: 76,
      monthlyAmount: SEED_MONTHLY, colaPct: 0, taxablePct: 100,
      purchase: {
        year: 2026, premium: SEED_QUOTED_PREMIUM,
        fundingAccountId: 'seed-ira', taxQualification: 'qualified',
      },
    },
  ]
  return plan
}

/** The contract value the given projection publishes for `year`. */
function seedContractValue(plan: Plan, startYear: number, year: number): number {
  const parsed = parsePlan(plan)
  if (!parsed.ok) throw new Error(parsed.issues.join('; '))
  const result = simulatePlan(parsed.plan, {
    startYear, horizonEndYear: year, taxCalculator: noTax,
  }).years.find((entry) => entry.year === year)!
  return result.ownedNonRothIraPostGrowthSource!.ownerPools[0]!
    .annuityContractValues![0]!.contractValuePlanDollars
}

describeRule('irc-408-d-2-C-annuity-contract-close-of-year-value', {
  readings: {
    // What the contract actually received. The funding IRA held 30,000 against
    // a 90,000 quote, so 30,000 is what moved. Since 2026-12-14 a contract
    // funded short pays the share of its quote its premium bought
    // (annualAnnuityPurchaseFunding.ts#annuityPayoutScale), 30,000 / 90,000 of
    // 6,000 = 2,000 a year, so by the end of 2027 two of those have come back
    // out of it: 30,000 - 2 x 2,000 = 26,000.
    contractHoldsWhatTheAccountCouldPay:
      SEED_IRA_BALANCE - 2 * SEED_ANNUAL_PAYMENT * (SEED_IRA_BALANCE / SEED_QUOTED_PREMIUM),
    // What the seed assumes: the whole quoted premium, less the one payment
    // made before the later projection started, less the payment made in its
    // first year.
    seedTrustsTheQuotedPremium:
      SEED_QUOTED_PREMIUM - 2 * SEED_ANNUAL_PAYMENT,
  },
  accepted: 'contractHoldsWhatTheAccountCouldPay',
  produced: 'seedTrustsTheQuotedPremium',
  note: 'the pre-projection seed',
}, ({ accepted, produced }) => {
  it('opens a pre-projection contract at a premium it may never have received', () => {
    // The projection that watched the purchase happen. It funded what the
    // account could pay and the channel carries exactly that.
    const watched = seedContractValue(seedHousehold(SEED_IRA_BALANCE), 2026, 2027)
    expect(watched).toBeCloseTo(accepted, 6)
    expect(watched).toBeCloseTo(26_000, 6)

    // The same household reopened a year later, carrying the balance the first
    // projection ended 2026 with, so the two describe one household at one
    // instant and differ only in where the projection begins.
    const parsedWatched = parsePlan(seedHousehold(SEED_IRA_BALANCE))
    if (!parsedWatched.ok) throw new Error(parsedWatched.issues.join('; '))
    const balanceAfterPurchase = simulatePlan(parsedWatched.plan, {
      startYear: 2026, horizonEndYear: 2026, taxCalculator: noTax,
    }).years[0]!.balances['seed-ira']!
    expect(balanceAfterPurchase).toBeCloseTo(0, 6)

    const reopened = seedContractValue(
      seedHousehold(balanceAfterPurchase), 2027, 2027,
    )
    expect(reopened).toBeCloseTo(produced, 6)
    expect(reopened).toBeCloseTo(78_000, 6)
    expect(reopened).not.toBeCloseTo(accepted, 6)
    // The gap is the part of the quote the account could not pay, less the
    // larger payments the seeded contract, paying its whole quote, has made:
    // (90,000 - 30,000) - 2 x (6,000 - 2,000) = 52,000.
    expect(reopened - watched).toBeCloseTo(52_000, 6)
  })

  it('overstates the line 6 denominator and never understates it', () => {
    // DIRECTION. Funding is `min(premium, spendable)`, so the quote is an upper
    // bound on what the contract received and the seed can only be too high.
    // Too high a contract value is too large a line 6, a smaller basis
    // fraction, less basis recovered, and more tax — the one direction, unlike
    // the growth question this record also covers, where the sign follows the
    // return.
    expect(produced).toBeGreaterThan(accepted)

    // And where the quote WAS payable the two agree exactly, which is what
    // makes the gap the shortfall rather than an artefact of reopening.
    const payable = SEED_QUOTED_PREMIUM
    const watched = seedContractValue(seedHousehold(payable), 2026, 2027)
    const parsedWatched = parsePlan(seedHousehold(payable))
    if (!parsedWatched.ok) throw new Error(parsedWatched.issues.join('; '))
    const balanceAfterPurchase = simulatePlan(parsedWatched.plan, {
      startYear: 2026, horizonEndYear: 2026, taxCalculator: noTax,
    }).years[0]!.balances['seed-ira']!
    const reopened = seedContractValue(
      seedHousehold(balanceAfterPurchase), 2027, 2027,
    )
    expect(watched).toBeCloseTo(produced, 6)
    expect(reopened).toBeCloseTo(watched, 6)
  })
})

// --------------------------------------------------------------------------
// The required-distribution base. The same 76-year-old, no basis — basis plays
// no part in a required-distribution figure and leaving it out keeps the two
// arms below from borrowing anything from the two suites above. The contract
// starts paying at 85, which is nine years past this owner's required beginning
// date, and the two arms differ only in whether it is declared a QLAC.
const RMD_IRA_BALANCE = 1_000_000
const RMD_PREMIUM = 200_000
const DEFERRED_START_AGE = 85
/** 2026 is priced off the prior December 31, so the purchase cannot reach it. */
const FIRST_YEAR_DISTRIBUTION = RMD_IRA_BALANCE / 23.7
/** December 31, 2026 with the contract still counted, over the age-77 divisor. */
const BASE_WITH_CONTRACT =
  (RMD_IRA_BALANCE - RMD_PREMIUM - FIRST_YEAR_DISTRIBUTION) + RMD_PREMIUM
const SECOND_YEAR_WITH_CONTRACT = BASE_WITH_CONTRACT / 22.9
/** The same December 31, with the contract's value disregarded. */
const SECOND_YEAR_WITHOUT_CONTRACT =
  (RMD_IRA_BALANCE - RMD_PREMIUM - FIRST_YEAR_DISTRIBUTION) / 22.9

function deferredContract(qlac: boolean): Plan {
  return household({
    dob: '1950-01-01',
    iraBalance: RMD_IRA_BALANCE,
    basis: 0,
    premium: RMD_PREMIUM,
    startAge: DEFERRED_START_AGE,
    qlac,
  })
}

/**
 * The refusal that closed the gap, and what the gap used to be.
 *
 * This suite measured an arithmetic departure until 2026-08-07: a deferred
 * contract that was not a QLAC got the QLAC's exclusion from the
 * required-distribution base, and the second-year requirement came out at
 * 33,091.96 against a statutory 41,825.59 — 8,733.62 short, compounding. The
 * engine had exactly one mechanism (an annuity account holds no balance, so the
 * premium simply left the traditional one) and could not tell the contracts
 * apart because it never had a second.
 *
 * It still has one mechanism. What changed is which contracts may reach it:
 * plan validation now refuses a qualified purchase that is not flagged qlac and
 * whose payments commence later than the owner may defer them, so the shape the
 * old fixture measured has no expression in an accepted input. The readings
 * below therefore ask the question the rule now turns on — is the shape
 * admitted or refused — which is the same form the funding-arm fixture at the
 * bottom of this file takes for 408(d)(1). The figures the old fixture pinned
 * are not deleted; they are carried in the registry record's history, where a
 * later reader can find what the engine used to do without a fixture having to
 * construct a plan that no longer parses.
 */
describeRule('treas-reg-1-401-a-9-6-a-3-i-annuity-payments-commence-by-the-required-beginning-date', {
  readings: {
    // 1.401(a)(9)-5(a)(5)(iii) permits the bifurcation only if the contract
    // satisfies 1.401(a)(9)-6, and (a)(3)(i) requires its payments to commence
    // by the required beginning date. (q)(1)(iii) excuses a QLAC and nothing
    // else, so a contract starting at 85 for an owner who bought it at 76 is a
    // shape with no legal expression, and validation says so.
    parseRefusesADeferredContractThatIsNotAQlac: 'refused',
    // What the engine did until the refusal landed: admit it, and hand it the
    // exclusion 1.401(a)(9)-5(b)(4) reserves for a QLAC.
    schemaWouldAdmitItAndExcludeItFromTheBase: 'accepted',
  },
  accepted: 'parseRefusesADeferredContractThatIsNotAQlac',
  note: 'a deferred contract that is not a QLAC',
}, ({ accepted, readings }) => {
  it('refuses a deferred contract that is not a QLAC', () => {
    const parsed = parsePlan(deferredContract(false))
    const outcome = parsed.ok ? 'accepted' : 'refused'
    expect(outcome).toBe(accepted)
    expect(outcome).not.toBe(readings.schemaWouldAdmitItAndExcludeItFromTheBase)
    if (parsed.ok) throw new Error('expected the deferred non-QLAC contract to be refused')
    // Named on the contract's own start age, and naming the two controls that
    // fix it, because a refusal a household cannot act on is a lockout.
    expect(parsed.issues.join('; ')).toContain(
      'a qualified annuity purchase that is not a QLAC cannot defer past the owner\'s required beginning date',
    )
    expect(parsed.issues.join('; ')).toContain(
      'lower "Start age", or tick "QLAC (qualified longevity annuity)"',
    )
  })

  it('admits the same contract the moment it is declared a QLAC', () => {
    // The other side of the boundary, so the refusal above is about the
    // exemption in (q)(1)(iii) and not about some unrelated defect in the
    // fixture's plan. One field apart, opposite outcomes.
    expect(parsePlan(deferredContract(true)).ok).toBe(true)
  })

  it('admits an immediate contract bought after the required beginning date', () => {
    // The refusal is about DEFERRAL, not about age. This owner's required
    // beginning date went years ago, so every contract they could buy commences
    // after it; refusing on the required beginning date alone would forbid the
    // ordinary immediate annuity, which the regulation allows.
    const immediate = household({
      dob: '1950-01-01',
      iraBalance: RMD_IRA_BALANCE,
      basis: 0,
      premium: RMD_PREMIUM,
      startAge: 76, // the owner's age in the 2026 purchase year
    })
    expect(parsePlan(immediate).ok).toBe(true)
  })

  it('leaves the requirement on the household that bought no contract untouched', () => {
    // The figure the old accepted reading named, kept as a live assertion
    // because it is what the refusal protects: a household that keeps its
    // 1,000,000 in the IRA takes 41,825.59 in 2027, and no admissible plan can
    // now pay a premium out of that base and defer everything it buys.
    const untouched = household({
      dob: '1950-01-01', iraBalance: RMD_IRA_BALANCE, basis: 0, premium: 0,
    })
    expect(yearOf(untouched, 2027).rmd).toBeCloseTo(SECOND_YEAR_WITH_CONTRACT, 6)
    expect(yearOf(untouched, 2027).rmd).toBeCloseTo(41_825.59, 2)
  })
})

/**
 * The other end of the QLAC's deferral, and the reason the excuse above is not
 * the whole story.
 *
 * (q)(1)(iii) lets a QLAC ignore the required beginning date; (q)(1)(ii) then
 * requires the same contract to name an annuity starting date no later than the
 * first of the month after the owner's 85th birthday. A contract past that is
 * not a QLAC, so it holds neither the excuse nor 1.401(a)(9)-5(b)(4)'s
 * exclusion — and the engine has one mechanism, which would hand it both. The
 * readings are in the admitted/refused form the neighbouring suite takes,
 * because what the rule turns on is which shapes a Plan may express.
 */
function qlacStartingAt(startAge: number, dob = '1950-01-01'): Plan {
  return household({ dob, iraBalance: RMD_IRA_BALANCE, basis: 0, premium: RMD_PREMIUM, startAge, qlac: true })
}

describeRule('treas-reg-1-401-a-9-6-q-1-ii-qlac-commences-by-the-85th-birthday', {
  readings: {
    // A January-born owner's deadline is February 1 of the year they attain 85,
    // so a contract the engine commences on January 1 of the year they attain
    // 86 is late and validation says so.
    parseRefusesAQlacThatCommencesPastThe85thBirthday: 'refused',
    // What the schema alone would take: any start age up to 95, with the
    // required-distribution exclusion for every one of those years.
    schemaWouldAdmitAnyStartAgeUpTo95: 'accepted',
  },
  accepted: 'parseRefusesAQlacThatCommencesPastThe85thBirthday',
  note: 'a QLAC deferred past 85',
}, ({ accepted, readings }) => {
  it('refuses a QLAC that commences after the owner’s 85th birthday', () => {
    const parsed = parsePlan(qlacStartingAt(86))
    const outcome = parsed.ok ? 'accepted' : 'refused'
    expect(outcome).toBe(accepted)
    expect(outcome).not.toBe(readings.schemaWouldAdmitAnyStartAgeUpTo95)
    if (parsed.ok) throw new Error('expected the QLAC deferred past 85 to be refused')
    expect(parsed.issues.join('; ')).toContain(
      'a QLAC must commence by the first of the month after the owner\'s 85th birthday: it must start paying by age 85',
    )
  })

  it('admits the same contract one year earlier', () => {
    // One field apart, opposite outcomes, so the refusal is about the ceiling
    // and not about some unrelated defect in the fixture's plan.
    expect(parsePlan(qlacStartingAt(85)).ok).toBe(true)
  })

  it('gives a December-born owner the extra year the deadline actually gives them', () => {
    // (q)(1)(ii)'s deadline is the first day of the month NEXT FOLLOWING the
    // 85th anniversary. For a December birthday that day is January 1 of the
    // next calendar year, which is exactly where the projection commences a
    // contract with a start age of 86 — the last day the regulation permits. A
    // November birthday one day earlier gets no such year: its deadline is
    // December 1 of the previous calendar year.
    expect(parsePlan(qlacStartingAt(86, '1950-12-01')).ok).toBe(true)
    expect(parsePlan(qlacStartingAt(87, '1950-12-01')).ok).toBe(false)
    expect(parsePlan(qlacStartingAt(86, '1950-11-30')).ok).toBe(false)
  })

  it('does not send the household to a refusal the other box would give them', () => {
    // The remedy the message names has to be a remedy. Unticking QLAC on a
    // start age of 86 lands on the required-beginning-date bound, which for
    // this owner is 76 — lower still — so the message says why that would not
    // help rather than offering it.
    const parsed = parsePlan(qlacStartingAt(86))
    if (parsed.ok) throw new Error('expected a refusal')
    expect(parsed.issues.join('; ')).toContain(
      'unticking "QLAC (qualified longevity annuity)" would not help, because a qualified purchase that is not a QLAC must start paying by age 76',
    )
  })

  it('warns rather than staying silent for a caller that skips the parse', () => {
    // simulatePlan takes a Plan by type, not by parse, so the shape can still
    // reach the purchase pass in memory — and when it does, the premium leaves
    // the required-distribution base for a contract that is not a QLAC.
    const projected = simulatePlan(qlacStartingAt(86), { startYear: 2026, taxCalculator: noTax })
    expect([...projected.warnings].some((w) => w.includes('is not a QLAC; its premium still left'))).toBe(true)
  })
})

describeRule('treas-reg-1-401-a-9-5-b-4-qlac-excluded-from-the-rmd-account-balance', {
  readings: {
    // 1.401(a)(9)-5(b)(4), carried to IRAs by 1.408-8(h)(1): the QLAC's value
    // is out of the base, so the base is what stayed behind.
    regulationDisregardsTheQlacValue: SECOND_YEAR_WITHOUT_CONTRACT,
    // Without the carve-out a QLAC would be an ordinary deferred contract and
    // its value would drive a requirement for the twelve years before it pays.
    noCarveOutForALongevityContract: SECOND_YEAR_WITH_CONTRACT,
  },
  accepted: 'regulationDisregardsTheQlacValue',
  note: 'the QLAC carve-out',
}, ({ accepted, readings }) => {
  it('computes the requirement on what the account kept', () => {
    const second = yearOf(deferredContract(true), 2027)
    expect(second.rmd).toBeCloseTo(accepted, 6)
    expect(second.rmd).toBeCloseTo(33_091.96, 2)
    expect(second.rmd).not.toBeCloseTo(readings.noCarveOutForALongevityContract, 6)
  })

  it('reaches the regulation’s base by a mechanism that is not the regulation', () => {
    // Recorded because the coincidence is the whole reason this rule is settled
    // while its neighbour spent time approximated. The regulation excludes the
    // VALUE of a contract from a balance that still notionally contains it; the
    // engine never puts a value there, because an annuity account holds no
    // balance. On a QLAC the two agree exactly.
    //
    // This assertion used to run the same household with `qlac: false` and show
    // the two requirements were identical — the engine could not tell the
    // contracts apart. It cannot state that any more, and for the right reason:
    // the shape is refused at parse, so there is no ordinary-contract
    // requirement to compare against. The mirror is therefore drawn against the
    // refusal instead, and the figures this rule pins do not move, because the
    // mechanism that produces them never changed.
    const qlacYear = yearOf(deferredContract(true), 2027)
    expect(qlacYear.rmd).toBeCloseTo(SECOND_YEAR_WITHOUT_CONTRACT, 6)
    expect(parsePlan(deferredContract(false)).ok).toBe(false)
    expect(accepted).toBeCloseTo(SECOND_YEAR_WITHOUT_CONTRACT, 6)
  })
})

// --------------------------------------------------------------------------
// The QLAC premium cap, as a running total rather than a per-contract
// allowance. The same 76-year-old and the same 1,000,000 dollar IRA, buying TWO
// QLACs of 150,000 each. Neither premium reaches the cap on its own, which is the
// point: only a running total can see the pair exceed it.
//
// HAND WORKSHEET. Uniform Lifetime Table divisors, Treas. Reg.
// 1.401(a)(9)-9(c): 23.7 at age 76 (2026), 22.9 at 77 (2027), 22.0 at 78
// (2028). Caps: 210,000 for 2026 (Notice 2025-67) and 220,000 for 2027 (Notice
// 2026-66); the fixture runs at 0 percent inflation, so the projected-year
// factor on a published year is 1. Every return is 0 percent and spending is
// paid from cash, so the IRA moves only by the requirement and the premiums.
//   2026 requirement: 1,000,000 / 23.7 = 42,194.09 (prior December 31, which no
//     2026 premium can reach, so every reading below agrees on it).
//   Same-year pair, 2026: the first premium has the whole 210,000 and uses
//     150,000; (q)(2)(ii)(B) leaves the second 210,000 - 150,000 = 60,000, and
//     the excess 90,000 stays in the IRA under the engine's settled
//     single-contract convention (treas-reg-1-401-a-9-6-q-2-qlac-premium-dollar-limit).
//     December 31, 2026: 1,000,000 - 42,194.09 - 210,000 = 747,805.91;
//     2027 requirement 747,805.91 / 22.9 = 32,655.28.
//     Rejected (a cap per contract): 1,000,000 - 42,194.09 - 300,000 =
//     657,805.91; / 22.9 = 28,725.15. Gap 3,930.13.
//   Cross-year, 150,000 in 2026 then 150,000 in 2027: December 31, 2026 is
//     1,000,000 - 42,194.09 - 150,000 = 807,805.91; 2027 requirement
//     807,805.91 / 22.9 = 35,275.37 on every reading. The 2027 premium has
//     220,000 - 150,000 = 70,000 of room, so 80,000 stays in the IRA.
//     December 31, 2027: 807,805.91 - 35,275.37 - 70,000 = 702,530.54;
//     2028 requirement 702,530.54 / 22.0 = 31,933.21.
//     Rejected (a cap per contract): 807,805.91 - 35,275.37 - 150,000 =
//     622,530.54; / 22.0 = 28,296.84.
//     Rejected (the 2026 cap carried into 2027): room 60,000;
//     712,530.54 / 22.0 = 32,387.75.
const QLAC_CAP_2026 = 210_000
const QLAC_CAP_2027 = 220_000
const TWIN_QLAC_PREMIUM = 150_000
/** December 31, 2026 with only the statutory total outside the base. */
const SECOND_YEAR_AT_THE_RUNNING_TOTAL =
  (RMD_IRA_BALANCE - QLAC_CAP_2026 - FIRST_YEAR_DISTRIBUTION) / 22.9
/** The same December 31 with both premiums outside it. */
const SECOND_YEAR_AT_A_CAP_PER_CONTRACT =
  (RMD_IRA_BALANCE - 2 * TWIN_QLAC_PREMIUM - FIRST_YEAR_DISTRIBUTION) / 22.9

/** A second contract of the same shape, named and dated as given. */
function withSecondQlac(plan: Plan, premium: number, year: number, ownerPersonId = 'p1', fundingAccountId?: string): Plan {
  const first = plan.accounts.find((a) => a.type === 'annuity')!
  if (first.type !== 'annuity' || first.purchase === undefined) {
    throw new Error('fixture built no annuity contract')
  }
  plan.accounts = [...plan.accounts, {
    ...first,
    id: 'annuity-fixture-contract-2',
    name: 'Second QLAC',
    ownerPersonId,
    purchase: {
      ...first.purchase,
      year,
      premium,
      fundingAccountId: fundingAccountId ?? first.purchase.fundingAccountId,
    },
  }]
  return plan
}

function oneQlac(premium: number): Plan {
  return household({
    dob: '1950-01-01',
    iraBalance: RMD_IRA_BALANCE,
    basis: 0,
    premium,
    startAge: DEFERRED_START_AGE,
    qlac: true,
  })
}

/** The shared household with a second QLAC of the same size and year. */
function twoQlacs(): Plan {
  return withSecondQlac(oneQlac(TWIN_QLAC_PREMIUM), TWIN_QLAC_PREMIUM, 2026)
}

const capWarnings = (warnings: Iterable<string>) =>
  [...warnings].filter((w) => w.includes('QLAC premium above'))
/** The cap warning for a contract measured against what its owner has left. */
const roomWarning = (room: string, cap: string, contract = 'Second QLAC', owner = 'Pat') =>
  `A QLAC premium above the ${room} left of its owner's ${cap} cap was reduced to that amount for "${contract}" (owned by ${owner}): premiums already paid for the owner's other QLACs count against the cap, the excess is not QLAC-eligible, and the contract's payments are scaled to the premium paid.`

describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    // (q)(2)(ii) reduces the limitation by the premiums already paid for any
    // OTHER contract intended to be a QLAC under any 401(a)/403(a)/403(b)/408
    // arrangement, so the second purchase has 60,000 of allowance left and the
    // excess 90,000 stays in the base: 747,805.91 over 22.9.
    regulationSpendsOneRunningTotal: SECOND_YEAR_AT_THE_RUNNING_TOTAL,
    // Rejected, and what the engine produced before 2026-12-14: each purchase
    // is measured against the whole cap on its own, neither one exceeds it,
    // and 300,000 leaves the base.
    eachContractGetsTheWholeCap: SECOND_YEAR_AT_A_CAP_PER_CONTRACT,
  },
  accepted: 'regulationSpendsOneRunningTotal',
  note: 'two contracts against one cap',
}, ({ accepted, readings }) => {
  it('holds the second same-year QLAC to what the first left of the cap', () => {
    const projected = project(twoQlacs())
    const first = projected.years.find((y) => y.year === 2026)!
    const second = projected.years.find((y) => y.year === 2027)!

    expect(first.rmd).toBeCloseTo(FIRST_YEAR_DISTRIBUTION, 6)
    expect(first.rmd).toBeCloseTo(42_194.09, 2)
    expect(second.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(32_655.28, 2)
    expect(second.rmd).not.toBeCloseTo(readings.eachContractGetsTheWholeCap, 2)
    expect(readings.eachContractGetsTheWholeCap).toBeCloseTo(28_725.15, 2)
    expect(accepted - readings.eachContractGetsTheWholeCap).toBeCloseTo(3_930.13, 2)
  })

  it('warns that the second premium was reduced to the room left', () => {
    // The over-limit convention is the settled single-contract one, so the
    // warning is too; what changes is that a pair under the cap one at a time
    // is now caught.
    expect(capWarnings(project(twoQlacs()).warnings)).toEqual([
      roomWarning('$60,000', '$210,000'),
    ])
  })
})

const CROSS_YEAR_SECOND_REQUIREMENT =
  (RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - TWIN_QLAC_PREMIUM) / 22.9
const CROSS_YEAR_DECEMBER_2027 = (room: number) =>
  RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - TWIN_QLAC_PREMIUM -
    CROSS_YEAR_SECOND_REQUIREMENT - room

describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    // (q)(2)(ii)(A)-(B): the 2027 limitation is the 2027 cap less the 150,000
    // already paid in 2026, so 70,000 leaves the base and 80,000 stays.
    runningTotalAgainstTheYearsOwnCap:
      CROSS_YEAR_DECEMBER_2027(QLAC_CAP_2027 - TWIN_QLAC_PREMIUM) / 22.0,
    // Rejected: the old per-contract test, under which the whole 150,000 leaves.
    eachContractGetsTheWholeCap: CROSS_YEAR_DECEMBER_2027(TWIN_QLAC_PREMIUM) / 22.0,
    // Rejected: the running total measured against the 2026 cap, ignoring the
    // (q)(4)(ii)(A) adjustment that put 2027 at 220,000.
    runningTotalAgainstAStaleCap:
      CROSS_YEAR_DECEMBER_2027(QLAC_CAP_2026 - TWIN_QLAC_PREMIUM) / 22.0,
  },
  accepted: 'runningTotalAgainstTheYearsOwnCap',
  note: 'a premium paid in an earlier projected year',
}, ({ accepted, readings }) => {
  const crossYear = () => withSecondQlac(oneQlac(TWIN_QLAC_PREMIUM), TWIN_QLAC_PREMIUM, 2027)

  it('carries the earlier year\'s premium into the next year\'s limitation', () => {
    const projected = project(crossYear())
    const year2027 = projected.years.find((y) => y.year === 2027)!
    const year2028 = projected.years.find((y) => y.year === 2028)!

    expect(year2027.rmd).toBeCloseTo(CROSS_YEAR_SECOND_REQUIREMENT, 6)
    expect(year2027.rmd).toBeCloseTo(35_275.37, 2)
    expect(year2028.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(31_933.21, 2)
    expect(year2028.rmd).not.toBeCloseTo(readings.eachContractGetsTheWholeCap, 2)
    expect(readings.eachContractGetsTheWholeCap).toBeCloseTo(28_296.84, 2)
    expect(year2028.rmd).not.toBeCloseTo(readings.runningTotalAgainstAStaleCap, 2)
    expect(readings.runningTotalAgainstAStaleCap).toBeCloseTo(32_387.75, 2)
    expect(capWarnings(projected.warnings)).toEqual([
      roomWarning('$70,000', '$220,000'),
    ])
  })
})

// A QLAC the Plan dates before the projection start counts too: a Plan has no
// separate "premiums already paid" field, and a contract bought before the start
// is an annuity account whose purchase year precedes it. It counts at its
// RECORDED premium: (q)(2)(ii)(B) counts the premiums paid for every other
// contract intended to be a QLAC, the money has already moved, and the engine
// carries no QLAC cap before 2026 to re-judge it against. 150,000 recorded in
// 2024, then a 150,000 QLAC in 2026: the 2026 premium has 210,000 - 150,000 =
// 60,000 of room, so 90,000 stays in the IRA. The entered IRA balance is
// already net of the 2024 premium, so December 31, 2026 is 1,000,000 -
// 42,194.09 - 60,000 = 897,805.91 and the 2027 requirement 897,805.91 / 22.9 =
// 39,205.50. Rejected (the pre-start contract ignored, the per-contract
// engine): 1,000,000 - 42,194.09 - 150,000 = 807,805.91; / 22.9 = 35,275.37.
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    preStartPremiumCounts:
      (RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - (QLAC_CAP_2026 - TWIN_QLAC_PREMIUM)) / 22.9,
    preStartPremiumIgnored: CROSS_YEAR_SECOND_REQUIREMENT,
  },
  accepted: 'preStartPremiumCounts',
  note: 'a QLAC bought before the projection start',
}, ({ accepted, readings }) => {
  it('charges the pre-start premium against the first projected purchase', () => {
    const projected = project(withSecondQlac(oneQlac(TWIN_QLAC_PREMIUM), TWIN_QLAC_PREMIUM, 2024))
    const second = projected.years.find((y) => y.year === 2027)!
    expect(second.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(39_205.50, 2)
    expect(second.rmd).not.toBeCloseTo(readings.preStartPremiumIgnored, 2)
    expect(readings.preStartPremiumIgnored).toBeCloseTo(35_275.37, 2)
    expect(capWarnings(projected.warnings)).toEqual([
      roomWarning('$60,000', '$210,000', 'Qualified annuity'),
    ])
  })
})

// Recorded pre-start premiums count in full, not the part a cap would accept.
// Two 150,000 QLACs recorded in 2024 and 2025 (300,000 together), then a
// 150,000 QLAC in 2027 from the same IRA. The recorded total already exceeds
// the 2027 cap of 220,000, so the 2027 premium has no room and stays in the
// IRA. 2026 requirement 1,000,000 / 23.7 = 42,194.09; December 31, 2026 is
// 957,805.91; 2027 requirement 957,805.91 / 22.9 = 41,825.59; December 31,
// 2027 is 957,805.91 - 41,825.59 - 0 = 915,980.33 and the 2028 requirement
// 915,980.33 / 22.0 = 41,635.47. Rejected (the pre-start history haircut to a
// 210,000 cap, so 220,000 - 210,000 = 10,000 of room): 905,980.33 / 22.0 =
// 41,180.92.
const PRE_START_DECEMBER_2026 = RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION
const PRE_START_DECEMBER_2027 = (room: number) =>
  PRE_START_DECEMBER_2026 - PRE_START_DECEMBER_2026 / 22.9 - room
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    recordedPremiumsCountInFull: PRE_START_DECEMBER_2027(0) / 22.0,
    recordedPremiumsHaircutToTheCap:
      PRE_START_DECEMBER_2027(QLAC_CAP_2027 - QLAC_CAP_2026) / 22.0,
  },
  accepted: 'recordedPremiumsCountInFull',
  note: 'recorded pre-start premiums above the cap',
}, ({ accepted, readings }) => {
  it('leaves no room after recorded premiums already past the cap', () => {
    const plan = oneQlac(TWIN_QLAC_PREMIUM)
    const first = plan.accounts.find((a) => a.type === 'annuity')!
    if (first.type !== 'annuity' || first.purchase === undefined) throw new Error('fixture built no annuity contract')
    plan.accounts = [
      ...plan.accounts.filter((a) => a !== first),
      { ...first, id: 'qlac-2024', name: 'QLAC 2024', purchase: { ...first.purchase, year: 2024 } },
      { ...first, id: 'qlac-2025', name: 'QLAC 2025', purchase: { ...first.purchase, year: 2025 } },
      { ...first, id: 'qlac-2027', name: 'QLAC 2027', purchase: { ...first.purchase, year: 2027 } },
    ]
    const projected = project(plan)
    const year2028 = projected.years.find((y) => y.year === 2028)!
    expect(year2028.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(41_635.47, 2)
    expect(year2028.rmd).not.toBeCloseTo(readings.recordedPremiumsHaircutToTheCap, 2)
    expect(readings.recordedPremiumsHaircutToTheCap).toBeCloseTo(41_180.92, 2)
    expect(capWarnings(projected.warnings)).toEqual([
      roomWarning('$0', '$220,000', 'QLAC 2027'),
    ])
  })
})

// The quote follows the premium. Two QLACs of 150,000 in 2026, each quoting
// 1,000 a month from the owner's age 85 (2035, born 1950), no COLA. The second
// has 60,000 of room, so it buys 60,000 / 150,000 = 0.4 of its quote under the
// engine's linear pricing convention (annualAnnuityPurchaseFunding.ts
// #annuityPayoutScale): 2035 annuity income 12,000 + 0.4 x 12,000 = 16,800.
// Rejected (the full quote paid on a premium that was never paid): 24,000.
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    paymentsFollowThePremiumPaid: 12 * 1_000 + 12 * 1_000 * ((QLAC_CAP_2026 - TWIN_QLAC_PREMIUM) / TWIN_QLAC_PREMIUM),
    fullQuoteOnAReducedPremium: 2 * 12 * 1_000,
  },
  accepted: 'paymentsFollowThePremiumPaid',
  note: 'the payments of a reduced contract',
}, ({ accepted, readings }) => {
  it('pays a reduced contract the share of its quote its premium bought', () => {
    const plan = withSecondQlac(household({
      dob: '1950-01-01',
      iraBalance: RMD_IRA_BALANCE,
      basis: 0,
      premium: TWIN_QLAC_PREMIUM,
      startAge: DEFERRED_START_AGE,
      monthlyAmount: 1_000,
      qlac: true,
    }), TWIN_QLAC_PREMIUM, 2026)
    const year2035 = project(plan).years.find((y) => y.year === 2035)!
    expect(year2035.incomes.annuity).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(16_800, 6)
    expect(year2035.incomes.annuity).not.toBeCloseTo(readings.fullQuoteOnAReducedPremium, 2)
  })
})

// A surviving spouse buys for themself, even from the dead spouse's account.
// Alex (born 1962, planning age 68) dies after 2030; Sam (born 1964) buys two
// 150,000 QLACs in 2032, one from Sam's own IRA and one from Alex's 401(k),
// which keeps Alex's id (IRC 402(c)(9): the spouse is treated "as if the spouse
// were the employee"; planCrossFieldChecks.ts). Both are purchased for Sam, so
// both spend Sam's one cap: 220,000 (Notice 2026-66, 0 percent inflation) less
// 150,000 leaves the second 70,000, 70,000 / 150,000 of its 1,000-a-month
// quote. Paid from Sam's age 80, 2044: 12,000 + 12,000 x 7 / 15 = 17,600.
// Rejected (keyed by the dead owner's id, so a separate allowance): 24,000.
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    survivorSpendsOneCap: 12 * 1_000 + 12 * 1_000 * ((QLAC_CAP_2027 - TWIN_QLAC_PREMIUM) / TWIN_QLAC_PREMIUM),
    deadOwnersAccountGetsItsOwnCap: 2 * 12 * 1_000,
  },
  accepted: 'survivorSpendsOneCap',
  note: "a surviving spouse buying from the decedent's account",
}, ({ accepted, readings }) => {
  function survivor(): Plan {
    const plan = createEmptyPlan({ newId: testIds, now: fixedNow })
    plan.household.filingStatus = 'marriedFilingJointly'
    plan.household.people = [
      { id: 'alex', name: 'Alex', dob: '1962-04-15', sex: 'male', retirementAge: 66, longevity: { planningAge: 68, source: 'manual' } },
      { id: 'sam', name: 'Sam', dob: '1964-09-02', sex: 'female', retirementAge: 64, longevity: { planningAge: 95, source: 'manual' } },
    ]
    plan.assumptions.inflationPct = 0
    plan.assumptions.defaultReturnPct = 0
    plan.expenses.baseAnnual = 30_000
    plan.expenses.healthcare = { pre65MonthlyPremiumPerPerson: 0, applyAcaCredit: false, medicareExtrasMonthlyPerPerson: 0 }
    const qlac = (id: string, name: string, fundingAccountId: string): Account => ({
      type: 'annuity', id, name, ownerPersonId: 'sam', annualReturnPct: null, startAge: 80,
      monthlyAmount: 1_000, colaPct: 0, taxablePct: 100,
      purchase: { year: 2032, premium: TWIN_QLAC_PREMIUM, fundingAccountId, taxQualification: 'qualified', qlac: true },
    })
    plan.accounts = [
      { type: 'cash', id: 'cash', name: 'Cash', ownerPersonId: null, annualReturnPct: 0, balance: 2_000_000, annualContribution: 0 },
      { type: 'traditional', id: 'sam-ira', name: 'Sam IRA', ownerPersonId: 'sam', annualReturnPct: 0, kind: 'ira', balance: 400_000, annualContribution: 0, nondeductibleBasis: 0 },
      { type: 'traditional', id: 'alex-401k', name: 'Alex 401(k)', ownerPersonId: 'alex', annualReturnPct: 0, kind: 'employer', balance: 400_000, annualContribution: 0 },
      qlac('sam-own', 'Sam QLAC', 'sam-ira'),
      qlac('sam-from-alex', 'QLAC from Alex 401(k)', 'alex-401k'),
    ]
    return plan
  }

  it("holds both of the survivor's purchases to the survivor's one cap", () => {
    const projected = project(survivor())
    const year2044 = projected.years.find((y) => y.year === 2044)!
    expect(year2044.incomes.annuity).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(17_600, 6)
    expect(year2044.incomes.annuity).not.toBeCloseTo(readings.deadOwnersAccountGetsItsOwnCap, 2)
    expect(capWarnings(projected.warnings)).toEqual([
      roomWarning('$70,000', '$220,000', 'QLAC from Alex 401(k)', 'Sam'),
    ])
  })
})

// Guard: two contracts that TOGETHER stay under the cap are untouched. 100,000 +
// 100,000 = 200,000 against 210,000; December 31, 2026 is 1,000,000 -
// 42,194.09 - 200,000 = 757,805.91, and 757,805.91 / 22.9 = 33,091.96, the
// same figure a single 200,000 QLAC produces in the suite above.
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    pairUnderTheCapIsWhollyEligible:
      (RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - 200_000) / 22.9,
    // Rejected: a running total that refused the second contract outright
    // rather than measuring it against the room left.
    secondContractRefused:
      (RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - 100_000) / 22.9,
  },
  accepted: 'pairUnderTheCapIsWhollyEligible',
  note: 'two contracts under the cap together',
}, ({ accepted, readings }) => {
  it('leaves both premiums outside the base and warns about nothing', () => {
    const projected = project(withSecondQlac(oneQlac(100_000), 100_000, 2026))
    const second = projected.years.find((y) => y.year === 2027)!
    expect(second.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(33_091.96, 2)
    expect(second.rmd).not.toBeCloseTo(readings.secondContractRefused, 2)
    expect(capWarnings(projected.warnings)).toEqual([])
  })
})

// Per owner, not per household. Two spouses, both born 1950-01-01, each with a
// 1,000,000 dollar IRA, each paying a 150,000 QLAC out of their OWN IRA in 2026.
// (q)(2)(ii)(B) counts other contracts "purchased for the employee", and
// 1.408-8(h) reads the employee as the IRA owner, so each spouse has a whole
// 210,000 cap and neither premium is reduced. Each December 31, 2026 balance is
// 1,000,000 - 42,194.09 - 150,000 = 807,805.91, each 2027 requirement
// 807,805.91 / 22.9 = 35,275.37, the household's 70,550.73.
// Rejected (one cap per household): the second spouse's contract gets the
// 60,000 the first left, so that IRA keeps 90,000 more: 897,805.91 / 22.9 =
// 39,205.50, household 35,275.37 + 39,205.50 = 74,480.87.
describeRule('treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract', {
  readings: {
    oneCapPerIndividual: 2 * CROSS_YEAR_SECOND_REQUIREMENT,
    oneCapPerHousehold:
      CROSS_YEAR_SECOND_REQUIREMENT +
        (RMD_IRA_BALANCE - FIRST_YEAR_DISTRIBUTION - (QLAC_CAP_2026 - TWIN_QLAC_PREMIUM)) / 22.9,
  },
  accepted: 'oneCapPerIndividual',
  note: 'a couple, one cap each',
}, ({ accepted, readings }) => {
  function couple(): Plan {
    const plan = oneQlac(TWIN_QLAC_PREMIUM)
    plan.household.people.push({
      id: 'p2',
      name: 'Sam',
      dob: '1950-01-01',
      sex: 'average',
      retirementAge: null,
      longevity: { planningAge: 95, source: 'manual' },
    })
    plan.accounts = [...plan.accounts, {
      type: 'traditional',
      id: 'annuity-fixture-ira-2',
      name: 'Spouse IRA',
      ownerPersonId: 'p2',
      annualReturnPct: 0,
      kind: 'ira',
      balance: RMD_IRA_BALANCE,
      annualContribution: 0,
      nondeductibleBasis: 0,
    }]
    return withSecondQlac(plan, TWIN_QLAC_PREMIUM, 2026, 'p2', 'annuity-fixture-ira-2')
  }

  it('gives each spouse a whole cap of their own', () => {
    const projected = project(couple())
    const second = projected.years.find((y) => y.year === 2027)!
    expect(second.rmd).toBeCloseTo(accepted, 6)
    expect(accepted).toBeCloseTo(70_550.73, 2)
    expect(second.rmd).not.toBeCloseTo(readings.oneCapPerHousehold, 2)
    expect(readings.oneCapPerHousehold).toBeCloseTo(74_480.87, 2)
    expect(capWarnings(projected.warnings)).toEqual([])
  })
})

// --------------------------------------------------------------------------
// The one thing the engine gets right, and the schema arm that keeps the
// contrary reading unreachable.
const CHARACTER_IRA_BALANCE = 1_000_000
const CHARACTER_PREMIUM = 200_000
/**
 * No basis, deliberately. With the account fully pre-tax the pro-rata fraction
 * is 1 and the two readings differ by exactly the premium, so the fixture
 * measures the character of the purchase and nothing else.
 */
const CHARACTER_REQUIRED_DISTRIBUTION = CHARACTER_IRA_BALANCE / 23.7

describeRule('irc-408-d-1-ira-annuity-premium-is-not-a-distribution', {
  readings: {
    // 408(d)(1) reaches only what is paid or distributed OUT. The premium is a
    // trustee-to-trustee transfer or an investment of the trust; either way the
    // year's income is the required distribution alone.
    statuteTaxesNothingAtPurchase: CHARACTER_REQUIRED_DISTRIBUTION,
    // The rejected reading: the premium is a distribution the owner then spends
    // on a contract, which would put the whole 200,000 on line 7.
    distributionAndPurchaseAddsThePremiumToLine7:
      CHARACTER_REQUIRED_DISTRIBUTION + CHARACTER_PREMIUM,
  },
  accepted: 'statuteTaxesNothingAtPurchase',
  note: 'the character of the premium',
}, ({ accepted, readings }) => {
  const noBasisHousehold = (premium: number) => household({
    dob: '1950-01-01',
    iraBalance: CHARACTER_IRA_BALANCE,
    basis: 0,
    premium,
  })

  it('reports no income for a 200,000 dollar premium paid out of the IRA', () => {
    const year = yearOf(noBasisHousehold(CHARACTER_PREMIUM), 2026)
    expect(year.magi).toBeCloseTo(accepted, 6)
    expect(year.magi).toBeCloseTo(42_194.09, 2)
    expect(year.magi).not.toBeCloseTo(readings.distributionAndPurchaseAddsThePremiumToLine7, 6)
  })

  it('reports the same income as the household that bought nothing', () => {
    const bought = yearOf(noBasisHousehold(CHARACTER_PREMIUM), 2026)
    const kept = yearOf(noBasisHousehold(0), 2026)
    expect(bought.magi).toBeCloseTo(kept.magi, 6)
  })
})

describeRule('irc-408-d-1-ira-annuity-premium-is-not-a-distribution', {
  readings: {
    // Plan validation refuses a non-qualified purchase drawn on a traditional
    // account, so the distribution-and-purchase shape has no expression in an
    // accepted input at all — the rejected reading above is not merely wrong
    // here, it is unreachable.
    schemaRefusesANonQualifiedPremiumDrawnOnAnIra: 'refused',
    schemaWouldAdmitADistributionAndPurchase: 'accepted',
  },
  accepted: 'schemaRefusesANonQualifiedPremiumDrawnOnAnIra',
  note: 'the funding arms',
}, ({ accepted, readings }) => {
  /**
   * The same plan with the tax qualification flipped. A `nonQualified` purchase
   * is the engine's name for the distribution-and-purchase shape: it prices the
   * payments under the section 72 exclusion ratio, which presupposes after-tax
   * dollars went into the contract.
   */
  function nonQualifiedFromTheIra(): Plan {
    const plan = household({
      dob: '1950-01-01', iraBalance: CHARACTER_IRA_BALANCE, basis: 0, premium: CHARACTER_PREMIUM,
    })
    const contract = plan.accounts.find((a) => a.type === 'annuity')!
    if (contract.type !== 'annuity' || contract.purchase === undefined) {
      throw new Error('fixture built no annuity purchase')
    }
    contract.purchase = { ...contract.purchase, taxQualification: 'nonQualified' }
    return plan
  }

  it('refuses to draw a non-qualified premium from a traditional account', () => {
    const parsed = parsePlan(nonQualifiedFromTheIra())
    const outcome = parsed.ok ? 'accepted' : 'refused'
    expect(outcome).toBe(accepted)
    expect(outcome).not.toBe(readings.schemaWouldAdmitADistributionAndPurchase)
    if (parsed.ok) throw new Error('expected the non-qualified IRA premium to be refused')
    expect(parsed.issues.join('; ')).toContain(
      'a non-qualified annuity purchase must be funded from cash, taxable, or equity-comp savings',
    )
  })

  it('admits the qualified arm from the same account', () => {
    // The other side of the boundary, so the assertion above is about the
    // funding rule and not about some unrelated defect in the fixture's plan.
    const parsed = parsePlan(household({
      dob: '1950-01-01', iraBalance: CHARACTER_IRA_BALANCE, basis: 0, premium: CHARACTER_PREMIUM,
    }))
    expect(parsed.ok).toBe(true)
  })
})
