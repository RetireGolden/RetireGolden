/**
 * Pins for the OBBBA charitable and section 68 cluster, kept together in one
 * file because they all turn on the same live deduction path.
 *
 * The engine holds an exact implementation of these rules under
 * `packages/engine/src/actions`: a section 170 ledger for itemizers, a section
 * 170(p) ledger for everyone else, a section 68 attribution chain, and the
 * exact-law parameters all three read. The live projection uses shared
 * parameters but does not call those staged ledgers. Its itemized deduction
 * comes from `itemizedTotal` in `tax/federalTax.ts`.
 *
 * The live path now applies the 0.5 percent floor, the section 68 reduction
 * and (since 2026-12-21) the 170(p) nonitemizer allowance, but still omits the
 * 60 percent ceiling and carryforward for an itemizer. So the first fixture
 * below drives the shelved ledger to show the rule IS implemented, the
 * approximated fixtures drive `computeFederalTax` to show that the number a
 * user sees does not come from there, and the settled fixtures pin what the
 * live path now computes.
 *
 * Every scenario sets `peopleAged65Plus: 0` so the OBBBA senior deduction is
 * out of the arithmetic and the only thing moving between two readings is the
 * limitation under test.
 */

import { describe, expect, it } from 'vitest'
import { describeRule } from '../describeRule.js'
import { computeFederalTax } from '../../tax/federalTax.js'
import type { TaxYearInput } from '../../projection/types.js'
import { parsePlan } from '../../model/plan.js'
import { couplePlan, singlePersonPlan, traditionalAccount } from '../../testing/planFixtures.js'
import type { RetirementActionEligibilityRuntimeEvidence } from '../../strategies/accountEligibility.js'
import type { QualifiedCharitableDistributionRequest } from '../../actions/contract.js'
import { asAccountId, asActionId, asAllocationId, asPersonId } from '../../actions/identity.js'
import { asPositiveUsdCents, asUsdCents } from '../../actions/money.js'
import { evaluateAnnualQcdExecutionPrerequisites } from '../../actions/annualQcdExecutionPrerequisite.js'
import type { AnnualQcdRmdPoolOpeningSnapshot } from '../../actions/annualQcdPhysicalExecution.js'
import type { ClassifyOwnedNonRothIraAnnualWithdrawalsInput } from '../../actions/ownedNonRothIraWithdrawalCharacter.js'
import {
  stageAnnualQcdStandardSection170pLedger,
  type AnnualQcdStandardSection170pTaxUnitInput,
} from '../../actions/annualQcdStandardSection170pLedger.js'

const TAX_YEAR = 2026
const PROJECTION_YEARS = [2025, 2026] as const

function taxpayer(
  ordinaryIncome: number,
  itemizedDeductions: TaxYearInput['itemizedDeductions'],
  filingStatus: TaxYearInput['filingStatus'] = 'single',
  year: number = TAX_YEAR,
): TaxYearInput {
  return {
    year,
    filingStatus,
    ordinaryIncome,
    capitalGains: 0,
    ssBenefits: 0,
    peopleAged65Plus: 0,
    itemizedDeductions,
  }
}

/**
 * Two of the gaps below are a *missing fact* rather than mis-sized arithmetic —
 * the engine has nowhere to put a contribution carryforward, and nowhere to put
 * a gift that should be deducted off the standard-deduction branch. A fixture
 * that feeds only the three fields `itemizedDeductions` has today would stay
 * green on the day someone adds the field and closes the gap. So each of those
 * fixtures also supplies the fact under the names a fix would plausibly give it
 * and asserts the answer does not move. The first commit that honours any of
 * these keys fails the fixture and names the record to reclassify.
 */
function withExtraFacts(
  items: NonNullable<TaxYearInput['itemizedDeductions']>,
  facts: Readonly<Record<string, number>>,
): NonNullable<TaxYearInput['itemizedDeductions']> {
  return { ...items, ...facts } as NonNullable<TaxYearInput['itemizedDeductions']>
}

/**
 * Drives the real section 170(p) ledger end to end, from a parsed Plan through
 * the QCD execution prerequisite and the tax-character post-pass, so the cap
 * under test is applied by the shipped code rather than by the fixture.
 *
 * `giftCents` is distributed from an IRA carrying no pre-tax dollars, which is
 * what makes the whole gift a section 170 contribution: 408(d)(8)(D) deems a
 * QCD to come out of otherwise-includible dollars first, so with none to find
 * nothing is excluded and the entire distribution is charitable-deduction
 * eligible. `contributionBaseCents` is set high enough that the 60 percent
 * ceiling of 170(b)(1)(G)(i) has spare capacity and the dollar cap is the only
 * limitation that binds.
 */
function section170pLedger(
  giftCents: number,
  contributionBaseCents: number,
  joint = false,
): ReturnType<typeof stageAnnualQcdStandardSection170pLedger> {
  // Only p1 gives, on either return. A joint fixture is the same single gift
  // against a two-member tax unit, which is exactly the case the record is
  // about: the $2,000 figure is a per-return cap the spouses share, not a
  // second $1,000 that has to be earned by a second gift.
  const donors = [asPersonId('p1')]
  const members = joint ? [asPersonId('p1'), asPersonId('p2')] : [asPersonId('p1')]
  const requests: QualifiedCharitableDistributionRequest[] = [{
    actionId: asActionId('qcd-under-test'),
    kind: 'qcd',
    year: TAX_YEAR,
    executionDate: '2026-08-01',
    executionSequence: 1,
    requestedAmount: asPositiveUsdCents(giftCents),
    provenance: { source: 'manual' },
    donorPersonId: asPersonId('p1'),
    allocation: {
      allocationId: asAllocationId('allocation-qcd-under-test'),
      sourceAccountId: asAccountId('ira-p1'),
      requestedAmount: asPositiveUsdCents(giftCents),
    },
    charity: {
      designationId: 'public-charity',
      name: 'Public charity',
      designationKind: 'eligiblePublicCharity',
      directFromCustodianAttested: true,
      eligibleOrganizationAttested: true,
      notDonorAdvisedFundOrSupportingOrganizationAttested: true,
      notSplitInterestEntityAttested: true,
      entireDistributionOtherwiseDeductibleAttested: true,
    },
  }]
  const rawPlan = joint
    ? couplePlan({ p1Dob: '1955-01-31', p2Dob: '1955-01-31', p1PlanningAge: 90, p2PlanningAge: 90 })
    : singlePersonPlan({ dob: '1955-01-31', planningAge: 90 })
  rawPlan.accounts = donors.map((donor) => traditionalAccount(`ira-${donor}`, 1_000_000, donor))
  rawPlan.strategies.retirementActions = [...requests]
  rawPlan.retirementActionEligibilityFacts = {
    iraClassifications: donors.map((donor) => ({
      sourceAccountId: asAccountId(`ira-${donor}`),
      subtype: 'traditional' as const,
      evidenceId: `classification-${donor}`,
      provenance: { source: 'manual' as const },
    })),
    sepSimpleActivities: [],
    deductibleIraContributions: donors.flatMap((donorPersonId) =>
      [2025, 2026].map((taxYear) => ({
        donorPersonId,
        taxYear,
        amountCents: asUsdCents(0),
        evidenceId: `contribution-${donorPersonId}-${taxYear}`,
        provenance: { source: 'manual' as const, sourceId: `ledger-${donorPersonId}-${taxYear}` },
      }))),
  }
  const parsed = parsePlan(rawPlan)
  if (!parsed.ok) throw new Error('invalid Plan fixture')
  const runtimeEvidence: RetirementActionEligibilityRuntimeEvidence = {
    personAliveEvidence: requests.map((entry) => ({
      evidenceId: `alive-${entry.actionId}`, actionId: entry.actionId, personId: entry.donorPersonId,
      actionYear: TAX_YEAR, actionDate: entry.executionDate ?? null, alive: true,
    })),
    priorQcdOffsetEvidence: requests.map((entry) => ({
      evidenceId: `offset-${entry.actionId}`, actionId: entry.actionId,
      donorPersonId: entry.donorPersonId, actionYear: TAX_YEAR,
      actionDate: entry.executionDate ?? null, priorOffsetApplied: asUsdCents(0),
    })),
  }
  const prerequisite = evaluateAnnualQcdExecutionPrerequisites({
    taxYear: TAX_YEAR, plan: parsed.plan, requests, runtimeEvidence,
  })
  if (prerequisite.status !== 'evaluated') throw new Error('invalid prerequisite fixture')
  const rmdPools: AnnualQcdRmdPoolOpeningSnapshot[] = donors.map((donor) => ({
    predicate: 'annualQcdOwnedIraRmdPoolOpeningSnapshot', poolId: `rmd-${donor}-${TAX_YEAR}`,
    taxYear: TAX_YEAR, donorPersonId: donor, scope: 'ownedIra',
    sourceAccountIds: [asAccountId(`ira-${donor}`)], rmdRequiredAmount: asUsdCents(0),
    rmdSatisfiedBefore: asUsdCents(0), rmdRemainingBefore: asUsdCents(0),
    upstreamEvidenceId: `rmd-source-${donor}`,
  }))
  const poolCapacityInputs = donors.map((donor): ClassifyOwnedNonRothIraAnnualWithdrawalsInput => {
    // Every dollar in the pool is basis, so nothing is excludable as a QCD and
    // the whole gift reaches section 170. See the doc comment above.
    const physical = donor === 'p1' ? giftCents : 0
    return {
      ownerPersonId: donor, ownerWideNonRothIraPoolId: `pool-${donor}-${TAX_YEAR}`,
      completePoolEvidence: {
        predicate: 'completeOwnedNonRothIraPoolForOwnerAndTaxYear', ownerPersonId: donor,
        ownerWideNonRothIraPoolId: `pool-${donor}-${TAX_YEAR}`, taxYear: TAX_YEAR,
        accountIds: [asAccountId(`ira-${donor}`)],
        yearEndApplicablePoolBalanceAmount: asUsdCents(0), evidenceId: `complete-pool-${donor}`,
      },
      annualBasisRecordEvidenceId: `basis-record-${donor}`, taxYear: TAX_YEAR,
      poolMembers: [{
        sourceAccountId: asAccountId(`ira-${donor}`), ownerPersonId: donor,
        accountType: 'traditional', accountKind: 'ira', inheritanceStatus: 'owned',
        subtype: 'traditional', yearEndApplicableBalanceAmount: asUsdCents(0),
        iraClassificationEvidenceId: `tax-classification-${donor}`,
        accountOwnershipEvidenceId: `tax-ownership-${donor}`,
      }],
      annualFacts: {
        openingBasisAmount: asUsdCents(physical),
        taxYearNondeductibleContributionAmount: asUsdCents(0),
        postYearNondeductibleContributionExcludedAmount: asUsdCents(0),
        yearEndApplicablePoolBalanceAmount: asUsdCents(0), outstandingRolloverAmount: asUsdCents(0),
        rolloverRepaymentAdjustmentAmount: asUsdCents(0), form8606Line7DistributionAmount: asUsdCents(0),
        form8606Line8NetConversionAmount: asUsdCents(0),
      },
      line7Distributions: [], line8Conversions: [],
    }
  })
  const suffix = joint ? 'joint' : 'p1'
  const taxUnit: AnnualQcdStandardSection170pTaxUnitInput = {
    taxUnit: {
      taxUnitId: `tax-unit-${suffix}`,
      taxUnitMemberPersonIds: members.map((member) => asPersonId(member)) as [ReturnType<typeof asPersonId>, ...ReturnType<typeof asPersonId>[]],
      federalFilingStatus: joint ? 'marriedFilingJointly' : 'single',
      stateFilingStatusId: joint ? 'state-joint' : 'state-single',
      taxUnitEvidenceId: `tax-unit-evidence-${suffix}`, taxYear: TAX_YEAR,
    },
    annualTaxLiabilityEvidenceId: `liability-${suffix}`, taxInputSnapshotId: `tax-input-${suffix}`,
    liabilityRun: { liabilityRunKind: 'committedAnnual', candidateFundingVectorEvidenceId: null },
    sourceTaxYears: {
      standardDeduction: TAX_YEAR, priorQualifyingCashContributions: TAX_YEAR, cashPercentageLimit: TAX_YEAR,
    },
    sourceTaxUnitIds: {
      standardDeduction: `tax-unit-${suffix}`, priorQualifyingCashContributions: `tax-unit-${suffix}`,
      cashPercentageLimit: `tax-unit-${suffix}`,
    },
    adjustedGrossIncomeBeforeCharitableDeductionCents: contributionBaseCents,
    unchangedItemizedDeductionCents: 0,
    standardDeductionCents: joint ? 3_220_000 : 1_610_000,
    selectedStandardDeductionEvidenceId: `standard-${suffix}`,
    contributionBaseCents,
    contributionBaseEvidenceId: `contribution-base-${suffix}`,
    priorQualifyingCashContributionUsedCents: 0,
    priorQualifyingCashContributionEvidenceId: `prior-gift-${suffix}`,
    priorCashPercentageLimitUsedCents: 0,
    cashPercentageLimitEvidenceId: `cash-capacity-${suffix}`,
  }
  return stageAnnualQcdStandardSection170pLedger({
    postPassInput: {
      physicalInput: {
        prerequisite, plan: parsed.plan, runtimeEvidence,
        openingBalances: donors.map((donor) => ({
          accountId: asAccountId(`ira-${donor}`),
          openingBalance: asUsdCents(donor === 'p1' ? giftCents : 0),
        })),
        rmdPools,
      },
      poolCapacityInputs,
    },
    taxUnits: [taxUnit],
  })
}

function stagedLedger(giftCents: number, contributionBaseCents: number, joint = false) {
  const result = section170pLedger(giftCents, contributionBaseCents, joint)
  if (result.status !== 'annualQcdStandardSection170pStaged') {
    throw new Error(result.issues[0]?.detail ?? 'ledger did not stage')
  }
  return result.taxUnits[0]!
}

describe('charitable and section 68 rules', () => {
  // IRC 170(p) allows a non-electing individual up to $1,000 ($2,000 joint) of
  // cash gifts to a 170(b)(1)(A) organization. The predecessor figure matters:
  // this subsection carried $300 ($600 joint) for 2021, and Pub. L. 119-21
  // §70424(a) substituted "$1,000 ($2,000" for "$300 ($600" effective for
  // taxable years beginning after 2025. Code or test data ported from the
  // CARES-era rule is wrong by more than a factor of three, so that is the
  // reading this fixture has to be able to see, and it is what the second
  // reading below stands for.
  //
  // The gift is $5,000 against a $100,000 contribution base, so the 60 percent
  // ceiling has $60,000 of capacity and the dollar cap is the only limitation
  // that binds.
  describeRule('irc-170-p-nonitemizer-deduction-dollar-cap', {
    readings: { statuteThousandDollarCap: 100_000, rejectedPreObbbaThreeHundredCap: 30_000 },
    accepted: 'statuteThousandDollarCap',
    note: 'a gift far above the cap, with percentage-ceiling capacity to spare',
  }, ({ accepted, readings }) => {
    const giftCents = 500_000
    const contributionBaseCents = 10_000_000

    it('claims the statutory cap and not the CARES-era figure', () => {
      const ledger = stagedLedger(giftCents, contributionBaseCents)

      expect(ledger.filingTreatment).toBe('standardDeduction')
      expect(ledger.statutoryLimitCents).toBe(accepted)
      expect(ledger.statutoryLimitCents).not.toBe(readings.rejectedPreObbbaThreeHundredCap)
      expect(ledger.annualClaimedDeductionCents).toBe(accepted)
      // The cap binds, not the ceiling: 60% of the contribution base is
      // $60,000 and the gift is $5,000, so capacity is never the constraint.
      expect(ledger.cashPercentageLimitAmountCents).toBe(6_000_000)
      expect(ledger.openingState.cashPercentageLimitCapacityRemainingCents).toBe(6_000_000)
      expect(ledger.finalState.remainingStatutoryLimitCents).toBe(0)
    })

    it('adds the capped amount to the standard deduction rather than replacing it', () => {
      // 63(b) lists the standard deduction and the 170(p) deduction as separate
      // subtractions from AGI, so the ledger reports their sum.
      const ledger = stagedLedger(giftCents, contributionBaseCents)

      expect(ledger.finalTotalDeductionAppliedCents).toBe(1_610_000 + accepted)
    })

    it('doubles the cap on a joint return and only there', () => {
      // 170(p) writes the joint figure as a parenthetical on the same sentence,
      // so it is a per-return cap the spouses share, not a per-person one.
      expect(stagedLedger(giftCents, contributionBaseCents, true).statutoryLimitCents).toBe(200_000)
      expect(stagedLedger(giftCents, contributionBaseCents).statutoryLimitCents).toBe(100_000)
    })

    it('loses the excess over the cap outright, because 170(p) is not a carryover rule', () => {
      // 170(d)(1)(C)(ii) lists the carryover rules and 170(p) is not among
      // them, so with ceiling capacity to spare the unclaimed $4,000 is gone.
      const action = stagedLedger(giftCents, contributionBaseCents).orderedActionEvidence[0]!

      expect(action.eligibleContributionCents).toBe(giftCents)
      expect(action.claimedByActionCents).toBe(accepted)
      expect(action.limitationCarryforwardCents).toBe(0)
      expect(action.unclaimedWithoutCarryforwardCents).toBe(giftCents - accepted)
    })
  })

  // IRC 170(b)(1)(I) allows a charitable contribution only to the extent the
  // aggregate exceeds 0.5 percent of the contribution base, which 170(b)(1)(H)
  // defines as adjusted gross income.
  //
  // $200,000 of AGI puts the floor at $1,000, so of a $20,000 gift the statute
  // allows $19,000. With $30,000 of SALT (under the $40,400 2026 cap) the
  // itemized total is $49,000 rather than $50,000; both figures beat the
  // $16,100 standard deduction, so the election is not what separates them.
  // The 60 percent ceiling is $120,000 here and never binds, which keeps this
  // fixture on the floor alone.
  describeRule('irc-170-b-1-I-half-percent-floor', {
    readings: { statuteAllowsOnlyTheExcess: 49_000, rejectedNoFloor: 50_000 },
    accepted: 'statuteAllowsOnlyTheExcess',
  }, ({ accepted, readings }) => {
    const agi = 200_000
    const gift = 20_000
    const salt = 30_000
    // 0.5 percent as an exact integer ratio. Writing it as 0.005 * agi makes the
    // expected value a float intermediate, and every assertion below is a toBe
    // against an exact integer.
    const floorFor = (base: number): number => (base * 5) / 1_000

    it('allows only the excess over the floor', () => {
      const detail = computeFederalTax(taxpayer(agi, {
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: gift,
      }))

      expect(floorFor(agi)).toBe(1_000)
      expect(detail.itemized).toBe(true)
      expect(detail.deduction).toBe(accepted)
      expect(detail.deduction).not.toBe(readings.rejectedNoFloor)
      // What the engine used to over-deduct was the lesser of the gift and
      // the floor. This gift is twenty times the floor, so the lesser is the
      // floor itself; a gift at or below $1,000 would have been disallowed in
      // full and the difference would have been the whole gift instead. The
      // block below pins that case.
      expect(readings.rejectedNoFloor - detail.deduction).toBe(floorFor(agi))
    })

    it('allows nothing for a gift that does not clear the floor', () => {
      // The other side of "only to the extent it exceeds": a gift below the
      // floor is not reduced, it is disallowed entirely. Without this the
      // fixture could pass on an engine that subtracted the floor and let the
      // result go negative.
      const detail = computeFederalTax(taxpayer(agi, {
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: 400,
      }))

      expect(400).toBeLessThan(floorFor(agi))
      expect(detail.deduction).toBe(salt)
    })

    it('does not reach a year the floor does not govern', () => {
      // OBBBA added (I) for taxable years beginning after 2025, so a 2025
      // return with identical figures keeps the whole gift.
      const detail = computeFederalTax({
        ...taxpayer(agi, { stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: gift }),
        year: 2025,
      })

      expect(detail.deduction).toBe(readings.rejectedNoFloor)
    })
  })

  // IRC 170(b)(1)(G)(i) caps cash gifts to public charities at 60 percent of
  // the contribution base — the pre-2026 reading is 60 percent of base alone;
  // from 2026 the amended reading is 60 percent of base reduced by (A) gifts.
  // (G)(ii) carries the excess forward five years. The engine deducts the
  // whole gift at once and holds no carryforward state.
  //
  // $100,000 of AGI puts the ceiling at $60,000, so an $80,000 gift leaves
  // $20,000 to carry. From 2026 the 0.5 percent floor takes a further $500
  // from BOTH readings; in 2025 the floor does not govern, so the gap is
  // $20,000 in each year but the absolute figures differ.
  //
  // A 2025 call uses packForYear's first-pack stand-in only to isolate the
  // static charitable ceiling omission — it is not filing-grade tax-rate
  // validation for that year.
  describeRule('irc-170-b-1-G-projection-cash-ceiling-not-applied', {
    readings: {
      ceilingApplied: [70_000, 69_500],
      engineAllowsTheWholeGift: [90_000, 89_500],
    },
    accepted: 'ceilingApplied',
    produced: 'engineAllowsTheWholeGift',
    note: 'an $80,000 gift against a $100,000 contribution base',
  }, ({ accepted, produced }) => {
    const agi = 100_000
    const gift = 80_000
    const salt = 10_000
    const items = { stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: gift }
    // 60 percent as an exact ratio, for the same reason as the floor above.
    const ceiling = (agi * 6) / 10
    const carriedForward = gift - ceiling
    const floorFor = (year: number): number => year >= 2026 ? (agi * 5) / 1_000 : 0

    it('deducts a gift above the ceiling in full in the year it is made', () => {
      for (const [index, year] of PROJECTION_YEARS.entries()) {
        const detail = computeFederalTax(taxpayer(agi, items, 'single', year))

        expect(ceiling).toBe(60_000)
        expect(detail.itemized).toBe(true)
        expect(detail.deduction).toBe(produced[index])
        expect(detail.deduction).not.toBe(accepted[index])
        expect(detail.deduction - accepted[index]).toBe(carriedForward)
      }
    })

    it('understates tax in the gift year', () => {
      for (const [index, year] of PROJECTION_YEARS.entries()) {
        const engine = computeFederalTax(taxpayer(agi, items, 'single', year))
        const statutory = computeFederalTax(taxpayer(agi, {
          stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: ceiling,
        }, 'single', year))

        expect(statutory.deduction).toBe(accepted[index])
        expect(engine.taxableIncome).toBe(agi - produced[index])
        expect(statutory.taxableIncome).toBe(agi - accepted[index])
        expect(engine.totalTax).toBeLessThan(statutory.totalTax)
      }
    })

    it('overstates tax in the following year, which is why the direction is bothDirections', () => {
      // Same household, 2027, no new gift. The statute deducts the $20,000
      // carried forward and the engine deducts nothing, so the sign flips.
      // errorDirection: 'bothDirections' — and it does not net to zero,
      // because a carryforward the household never has income to absorb simply
      // expires after five years and the year-one generosity becomes permanent.
      const nextYear = 2027
      const floor = floorFor(nextYear)
      const engineNextYear = computeFederalTax(taxpayer(agi, {
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: 0,
      }, 'single', nextYear))
      const statutoryNextYear = computeFederalTax(taxpayer(agi, {
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: carriedForward,
      }, 'single', nextYear))

      expect(engineNextYear.itemized).toBe(false)
      expect(engineNextYear.deduction).toBe(16_600) // Rev. Proc. 2026-35 §3.15
      // The carryforward is synthesised by routing it through the charitable
      // input, so the floor bites it here as well. Whether 170(d)(1)(C)(i)
      // would floor a carryover a second time in its own right is a separate
      // question this fixture does not settle -- what it pins is the sign,
      // and the sign does not turn on that.
      expect(statutoryNextYear.deduction).toBe(salt + carriedForward - floor)
      expect(engineNextYear.totalTax).toBeGreaterThan(statutoryNextYear.totalTax)
    })

    it('has nowhere to put a carryforward, however it is supplied', () => {
      // The missing half of this rule is a fact the input model cannot carry.
      // Offering it under the names a fix would give it must change nothing
      // until someone actually reads one of them.
      const supplied = computeFederalTax(taxpayer(agi, withExtraFacts({
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: 0,
      }, {
        charitableCarryforward: carriedForward,
        charitableCarryover: carriedForward,
        priorYearCharitableCarryforward: carriedForward,
        contributionCarryforward: carriedForward,
      })))

      expect(supplied.deduction).toBe(16_100)
      expect(supplied.itemized).toBe(false)
    })
  })

  // IRC 68(a) reduces itemized deductions by 2/37 of the lesser of those
  // deductions or the excess of taxable income (computed without regard to
  // section 68 and increased by those deductions) over the 37 percent bracket
  // start, and 68(b) applies it after every other limitation.
  //
  // A single filer with $800,000 of AGI and $37,000 of SALT is chosen so the
  // arithmetic is exact rather than repeating: taxable income increased by the
  // itemized deductions is the AGI itself, $800,000, which exceeds the 2026
  // single threshold of $640,600 by $159,400. The lesser of that and the
  // $37,000 of deductions is $37,000, and 2/37 of $37,000 is exactly $2,000.
  //
  // This fixture pins the LIVE projection path. The sibling fixture in
  // annualSection68ItemizedDeduction.test.ts pins a different question on the
  // exact-cent ledger -- whether the reduction uses the exact rational or
  // Publication 505's truncated 5.4 percent -- which is why both exist and why
  // this one carries a note.
  describeRule('irc-68-overall-itemized-limitation', {
    readings: { statuteReducesTheItemizedTotal: 35_000, rejectedNoOverallLimitation: 37_000 },
    accepted: 'statuteReducesTheItemizedTotal',
    note: 'the live projection path applies it',
  }, ({ accepted, readings }) => {
    const agi = 800_000
    const salt = 37_000
    const bracketStart = 640_600
    // 68(a) reduces by 2/37 of the lesser figure. Multiply first, divide last:
    // 2/37 is not representable, so computing it before the multiplication
    // leaves an intermediate that only happens to land on an integer.
    const reduction = (2 * Math.min(salt, agi - bracketStart)) / 37

    it('reduces the itemized total on the live path', () => {
      // The $37,000 is entered as mortgage interest here, not SALT: at $800,000
      // of MAGI the 164(b)(7)(B) phasedown holds SALT to $10,000
      // (irc-164-b-7-B-magi-phasedown), and the standard deduction would win.
      // Section 68 names no component, so the reduction is the same.
      const detail = computeFederalTax(taxpayer(agi, {
        stateAndLocalTaxes: 0, mortgageInterest: salt, charitable: 0,
      }))

      expect(reduction).toBe(2_000)
      expect(detail.itemized).toBe(true)
      expect(detail.deduction).toBe(accepted)
      expect(detail.deduction).not.toBe(readings.rejectedNoOverallLimitation)
      expect(detail.section68Limitation).toBe(reduction)
      expect(detail.taxableIncome).toBe(765_000)
    })

    it('leaves a household below the bracket threshold untouched', () => {
      // What confines the limitation to high income: at $200,000 of AGI the
      // (a)(2) excess is zero, so the full itemized total survives. Without
      // this the fixture could pass on an engine that reduced everyone.
      const detail = computeFederalTax(taxpayer(200_000, {
        stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: 0,
      }))

      expect(200_000).toBeLessThan(bracketStart)
      expect(detail.section68Limitation).toBe(0)
      expect(detail.deduction).toBe(readings.rejectedNoOverallLimitation)
    })

    it('does not reach a year the limitation does not govern', () => {
      // TCJA suspended section 68 for 2018 through 2025 and OBBBA replaced it
      // for 2026 onward, so the year gate is statutory rather than a modelling
      // convenience. A 2025 return with the same figures keeps every dollar.
      const detail = computeFederalTax({
        ...taxpayer(agi, { stateAndLocalTaxes: salt, mortgageInterest: 0, charitable: 0 }),
        year: 2025,
      })

      expect(detail.section68Limitation).toBe(0)
    })
  })

  // IRC 63(b) subtracts BOTH the standard deduction and the section 170(p)
  // deduction from AGI for a non-electing individual, so the nonitemizer
  // charitable allowance rides on top of the standard deduction. Settled
  // 2026-12-21: computeFederalTax reports it as `section170pDeduction`, beside
  // (not inside) `deduction`, and takes it out of taxable income.
  //
  // Hand worksheet (single, 2026, nobody 65, no other income):
  //   AGI $100,000; SALT $5,000; cash gift $3,000.
  //   Itemized: $5,000 + ($3,000 - 0.5% x $100,000 = $2,500) = $7,500.
  //   Nonitemizer: $16,100 standard + 170(p) min($3,000, $1,000 cap,
  //   60% x $100,000) = $1,000, total $17,100 > $7,500, so no election.
  //   Taxable income = $100,000 - $16,100 - $1,000 = $82,900.
  //   Rejected reading (allowance discarded on the standard branch): $83,900.
  //   Tax difference: $1,000 sits in the 22% band ($50,400-$105,700), $220.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statute: 82_900, rejectedAllowanceDiscarded: 83_900 },
    accepted: 'statute',
    note: 'a $3,000 cash gift by a household that takes the standard deduction',
  }, ({ accepted, readings }) => {
    const agi = 100_000
    const items = { stateAndLocalTaxes: 5_000, mortgageInterest: 0, charitable: 3_000 }

    it('subtracts the capped allowance beside the standard deduction', () => {
      const detail = computeFederalTax(taxpayer(agi, items))

      expect(detail.itemized).toBe(false)
      expect(detail.deduction).toBe(16_100)
      expect(detail.section170pDeduction).toBe(1_000)
      expect(detail.taxableIncome).toBe(accepted)
      expect(detail.taxableIncome).not.toBe(readings.rejectedAllowanceDiscarded)
    })

    it('lowers tax by the allowance at the household\'s marginal rate', () => {
      const gave = computeFederalTax(taxpayer(agi, items))
      const gaveNothing = computeFederalTax(taxpayer(agi, { ...items, charitable: 0 }))

      expect(gaveNothing.taxableIncome).toBe(readings.rejectedAllowanceDiscarded)
      expect(gaveNothing.section170pDeduction).toBe(0)
      expect(gaveNothing.totalTax - gave.totalTax).toBeCloseTo(220, 6)
    })

    it('keeps the allowance in alternative minimum taxable income', () => {
      // 56(b)(1)(D) disallows the 63(c) standard deduction, the 151 deduction
      // and the 642(b) deduction; 170(p) is none of them. AMTI = taxable income
      // $82,900 + the $16,100 standard deduction = $99,000, not $100,000.
      const detail = computeFederalTax(taxpayer(agi, items))
      expect(detail.alternativeMinimumTaxableIncome).toBe(99_000)
    })

    it('gives nothing before 2026, when the subsection allowed nothing', () => {
      const detail = computeFederalTax(taxpayer(agi, items, 'single', 2025))
      expect(detail.section170pDeduction).toBe(0)
    })
  })

  // The character of the gift is assumed, not collected. 170(p) counts only
  // cash given during the year to a 170(b)(1)(A) organization, so a $3,000
  // gift of appreciated stock earns nothing. Hand worksheet (single, 2026,
  // nobody 65): AGI $100,000, no other deduction, the $3,000 entered as the
  // plan's charitable figure but given as property.
  //   Statute: 170(p) = $0; taxable = $100,000 - $16,100 = $83,900.
  //   Engine: the figure is read as cash, 170(p) = $1,000; taxable $82,900.
  // The plan has no field that could say it was property, so the names a
  // future field might take are offered too and change nothing.
  describeRule('irc-170-p-projection-charitable-figure-character-assumed', {
    readings: { statutePropertyGiftEarnsNothing: 83_900, engineReadsTheFigureAsCash: 82_900 },
    accepted: 'statutePropertyGiftEarnsNothing',
    produced: 'engineReadsTheFigureAsCash',
    note: 'a $3,000 gift of property entered as the charitable figure',
  }, ({ accepted, produced }) => {
    it('allows the property gift as if it were cash', () => {
      const detail = computeFederalTax(taxpayer(100_000, withExtraFacts({
        stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000,
      }, { charitableProperty: 3_000, nonCashCharitable: 3_000, charitableCash: 0 })))
      expect(detail.section170pDeduction).toBe(1_000)
      expect(detail.taxableIncome).toBe(produced)
      expect(detail.taxableIncome).not.toBe(accepted)
    })

    it('understates tax by the allowance at the marginal rate', () => {
      // errorDirection: 'understatesTax'. $1,000 in the 22% band: $220.
      const engine = computeFederalTax(taxpayer(100_000, { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000 }))
      const statute = computeFederalTax(taxpayer(100_000, { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 0 }))
      expect(statute.taxableIncome).toBe(accepted)
      expect(statute.totalTax - engine.totalTax).toBeCloseTo(220, 6)
    })
  })

  // AMTI keeps the allowance even when regular taxable income floors at zero.
  // Form 6251 line 1b starts from AGI less the deductions taken, "if less than
  // zero, enter as a negative amount"; 56(b)(1)(D) then adds back only the
  // standard deduction. Hand worksheet (single, 2026, nobody 65): AGI $10,000,
  // cash gift $1,000, $300,000 of other AMT preference items.
  //   170(p) = min($1,000, $1,000 cap, 60% x $10,000 = $6,000) = $1,000.
  //   Line 1b: $10,000 - $16,100 - $1,000 = -$7,100; + $16,100 standard
  //   deduction + $300,000 = $309,000.
  //   Rejected (allowance lost): $310,000. Rejected (floored taxable income
  //   $0 before the add-back): $0 + $16,100 + $300,000 = $316,100.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteSignedLine1b: 309_000, rejectedAllowanceLost: 310_000, rejectedFlooredTaxableIncome: 316_100 },
    accepted: 'statuteSignedLine1b',
    note: 'AMTI keeps the allowance when taxable income is floored at zero',
  }, ({ accepted, readings }) => {
    const amtInput = (charitable: number): TaxYearInput => ({
      ...taxpayer(10_000, { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable }),
      amtPreferenceItems: 300_000,
    })

    it('starts AMTI from the signed line 1b figure', () => {
      const detail = computeFederalTax(amtInput(1_000))
      expect(detail.taxableIncome).toBe(0)
      expect(detail.section170pDeduction).toBe(1_000)
      expect(detail.alternativeMinimumTaxableIncome).toBe(accepted)
      expect(detail.alternativeMinimumTaxableIncome).not.toBe(readings.rejectedFlooredTaxableIncome)
    })

    it('gives the gift its AMT effect', () => {
      const without = computeFederalTax(amtInput(0))
      expect(without.alternativeMinimumTaxableIncome).toBe(readings.rejectedAllowanceLost)
    })
  })

  // The zero-rate gain headroom recomputes the allowance at each candidate
  // gain, because its 60 percent ceiling grows with AGI. Hand worksheet
  // (single, 2026, no income, cash gift $1,000): at $0 of AGI the allowance is
  // $0, but once a gain g makes 60% x g >= $1,000 it is the full $1,000, so
  // taxable income g - $16,100 - $1,000 reaches the $49,450 zero-rate top at
  // g = $66,550. Rejected (allowance held at the starting AGI's $0): $65,550.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteRecomputedAllowance: 66_550, rejectedAllowanceHeldAtStart: 65_550 },
    accepted: 'statuteRecomputedAllowance',
    note: 'zero-rate gain headroom recomputes the allowance with the gain',
  }, ({ accepted, readings }) => {
    it('finds $66,550 of room', () => {
      const detail = computeFederalTax(taxpayer(0, { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 1_000 }))
      expect(detail.section170pDeduction).toBe(0)
      expect(Math.abs(detail.zeroRateLtcgHeadroom - accepted)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(detail.zeroRateLtcgHeadroom - readings.rejectedAllowanceHeldAtStart)).toBeGreaterThan(900)
    })
  })

  // No 0.5 percent floor. 170(p) is computed "without regard to" (b)(1)(I),
  // so a gift under the cap is allowed in full. Hand worksheet (single, 2026):
  //   AGI $100,000; cash gift $800.
  //   Statute: 170(p) = $800; taxable = $100,000 - $16,100 - $800 = $83,100.
  //   Rejected floor reading: $800 - $500 = $300; taxable $83,600.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteNoFloor: 83_100, rejectedHalfPercentFloorApplied: 83_600 },
    accepted: 'statuteNoFloor',
    note: 'the 0.5 percent floor does not reduce the nonitemizer allowance',
  }, ({ accepted, readings }) => {
    it('allows an $800 gift in full', () => {
      const detail = computeFederalTax(taxpayer(100_000, {
        stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 800,
      }))
      expect(detail.section170pDeduction).toBe(800)
      expect(detail.taxableIncome).toBe(accepted)
      expect(detail.taxableIncome).not.toBe(readings.rejectedHalfPercentFloorApplied)
    })
  })

  // The joint cap. Hand worksheet (married filing jointly, 2026, nobody 65):
  //   AGI $100,000; cash gift $3,000; no other itemized deduction.
  //   Statute: cap $2,000 on a joint return; taxable = $100,000 - $32,200 -
  //   $2,000 = $65,800. Rejected one-cap-per-return reading ($1,000): $66,800.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteJointCap: 65_800, rejectedSingleCapOnJointReturn: 66_800 },
    accepted: 'statuteJointCap',
    note: 'a joint return is capped at $2,000',
  }, ({ accepted, readings }) => {
    it('allows $2,000 on a joint return', () => {
      const detail = computeFederalTax(taxpayer(100_000, {
        stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000,
      }, 'marriedFilingJointly'))
      expect(detail.itemized).toBe(false)
      expect(detail.deduction).toBe(32_200)
      expect(detail.section170pDeduction).toBe(2_000)
      expect(detail.taxableIncome).toBe(accepted)
      expect(detail.taxableIncome).not.toBe(readings.rejectedSingleCapOnJointReturn)
    })

    it('holds a surviving spouse, who files no joint return, to $1,000', () => {
      const detail = computeFederalTax(taxpayer(100_000, {
        stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000,
      }, 'qualifyingSurvivingSpouse'))
      expect(detail.section170pDeduction).toBe(1_000)
    })
  })

  // The election weighs the itemized total against standard + 170(p).
  // Hand worksheet (single, 2026): AGI $100,000; SALT $16,000; cash gift
  // $1,000. Itemized: $16,000 + ($1,000 - $500 floor) = $16,500.
  // Nonitemizer: $16,100 + $1,000 = $17,100 > $16,500, so the household does
  // not itemize: taxable $100,000 - $17,100 = $82,900. Rejected reading
  // (compare against the standard deduction alone, so $16,500 > $16,100 wins
  // and itemizes): taxable $83,500.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteElectionCountsTheAllowance: 82_900, rejectedStandardAloneComparison: 83_500 },
    accepted: 'statuteElectionCountsTheAllowance',
    note: 'the itemize election compares against standard plus 170(p)',
  }, ({ accepted, readings }) => {
    it('stays on the standard branch when standard plus the allowance is larger', () => {
      const detail = computeFederalTax(taxpayer(100_000, {
        stateAndLocalTaxes: 16_000, mortgageInterest: 0, charitable: 1_000,
      }))
      expect(detail.itemized).toBe(false)
      expect(detail.section170pDeduction).toBe(1_000)
      expect(detail.taxableIncome).toBe(accepted)
      expect(detail.taxableIncome).not.toBe(readings.rejectedStandardAloneComparison)
    })

    it('itemizes, with no allowance, once the itemized total is larger', () => {
      // SALT $18,000: itemized $18,500 > $17,100; deduction $18,500 and no
      // 170(p), since an itemizer cannot also take it.
      const detail = computeFederalTax(taxpayer(100_000, {
        stateAndLocalTaxes: 18_000, mortgageInterest: 0, charitable: 1_000,
      }))
      expect(detail.itemized).toBe(true)
      expect(detail.deduction).toBe(18_500)
      expect(detail.section170pDeduction).toBe(0)
      expect(detail.taxableIncome).toBe(81_500)
    })
  })

  // The (G)(i) ceiling still applies: 170(p) excepts (G)(ii), (I) and (d)(1),
  // not (G)(i). Hand worksheet (single, 2026): AGI $1,000, cash gift $3,000.
  // 60% x $1,000 = $600, below the $1,000 cap. Rejected reading (cap only):
  // $1,000. Taxable income is $0 either way, so the allowance is read off
  // `section170pDeduction`.
  describeRule('irc-170-p-projection-nonitemizer-deduction-not-allowed', {
    readings: { statuteSixtyPercentCeiling: 600, rejectedCapOnly: 1_000 },
    accepted: 'statuteSixtyPercentCeiling',
    note: 'the 60 percent cash ceiling still binds a very low income',
  }, ({ accepted, readings }) => {
    it('limits the allowance to 60 percent of AGI', () => {
      const detail = computeFederalTax(taxpayer(1_000, {
        stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000,
      }))
      expect(detail.section170pDeduction).toBe(accepted)
      expect(detail.section170pDeduction).not.toBe(readings.rejectedCapOnly)
    })
  })
})
