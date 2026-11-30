import { formatEvidenceAge, formatEvidenceUsd } from '../../internal/evidenceFormat.js'
import type { Detector, InsightCard } from '../types.js'
import type { FormerSpouse, Plan } from '../../model/plan.js'
import type { SocialSecurityStreamActivity } from '../../projection/types.js'
import { annualSocialSecurityPayableMonths } from '../../projection/internal/annualSocialSecurity.js'
import { claimFactor } from '../../socialSecurity/claimFactor.js'
import {
  claimStartMonthIndex,
  spouseEntitlementAgeMonths,
  spouseReductionFactorAtAgeMonths,
} from '../../socialSecurity/dualEntitlement.js'
import {
  claimAgeTotalMonths,
  currentSpouseMonthlyUnderFamilyMaximum,
  disabilityFamilyMaximumAtStart,
  disabilityFamilyMaximumMonthly,
  workerFamilyMaximumMonthlyAt,
} from '../../socialSecurity/familyMaximum.js'
import {
  bestMaritalBenefit,
  formerSpouseSurvivorEntitlementAgeMonths,
  type MaritalBenefitCandidate,
} from '../../socialSecurity/maritalBenefits.js'
import { attainedAgeZeroMonthIndex } from '../../socialSecurity/nra.js'
import {
  inSsdiWindow,
  ssdiMonthsInYear,
  ssdiPriorClaimMonthsInYear,
  ssdiPriorClaimReductionMonths,
  ssdiReducedMonthlyBenefit,
  ssdiSchedule,
  type SsdiSchedule,
} from '../../socialSecurity/disability.js'
import { socialSecurityDobParts } from '../../socialSecurity/annualTiming.js'
import {
  resolveStreamPiaMonthly,
  socialSecurityColaAssumptionPct,
  type PiaAsOf,
} from '../../socialSecurity/piaFromEarnings.js'

type SocialSecurityIncome = Extract<Plan['incomes'][number], { type: 'socialSecurity' }>
type HouseholdPerson = Plan['household']['people'][number]

/** Former-spouse relationships that publish a survivor (not living-divorced spousal) benefit. */
const SURVIVOR_FORMER_RELATIONSHIPS: readonly FormerSpouse['relationship'][] = [
  'deceased',
  'surviving-divorced',
]

/**
 * Half a cent in plan dollars. `formatEvidenceUsd` rounds with
 * `Math.round(amount * 100)`, so amounts in (0, 0.005) render as `$0` and must
 * not be treated as a modeled positive benefit — same visible-cent floor as
 * missingDataBasis / flexibleGoals.
 */
const MIN_VISIBLE_CENT = 0.005

/** True when a published amount is a visible (non-$0-evidence) positive benefit. */
function isVisiblePositiveAmount(amount: number): boolean {
  return amount >= MIN_VISIBLE_CENT
}

function piaAsOf(plan: Plan, startYear: number): PiaAsOf {
  return { startYear, colaAssumptionPct: socialSecurityColaAssumptionPct(plan.assumptions) }
}

/**
 * Own PIA for the winning-anchor comparison — same resolver the sim uses:
 * entered `piaMonthly`, else AIME → bend points from earnings history, raised
 * by the cost-of-living increases from the eligibility year to the projection's
 * first year (42 U.S.C. 415(i)(2)(A)(iii)) when `asOf` is given; null `asOf`
 * serves callers that only test whether a PIA resolves. Returns null when
 * neither path yields a usable PIA (cannot prove a pre-horizon marital win over
 * own).
 */
function resolveOwnPiaMonthly(
  streamIncome: SocialSecurityIncome,
  claimant: HouseholdPerson,
  asOf: PiaAsOf | null,
): number | null {
  const resolved = resolveStreamPiaMonthly(streamIncome, claimant, asOf)
  return resolved.status === 'entered' || resolved.status === 'fromEarnings' ? resolved.piaMonthly : null
}

/**
 * The stream's disability schedule, or null when it has no disability input or
 * no disability month is payable before FRA — the same test simulatePlan uses
 * (socialSecurity/disability.ts#ssdiSchedule), so a stream simulate prices as a
 * retirement claim is one here too.
 */
function ssdiScheduleFor(
  streamIncome: SocialSecurityIncome | undefined,
  person: HouseholdPerson,
): SsdiSchedule | null {
  if (streamIncome?.disability === undefined) return null
  const { y, m, d } = socialSecurityDobParts(person)
  return ssdiSchedule({ year: y, month: m, day: d }, streamIncome.disability)
}

/**
 * The 402(q)(2) reduction months a disability schedule carries from the
 * stream's earlier reduced old-age claim, or null when the claim's first month
 * is not before the first disability month (disability.ts
 * #ssdiPriorClaimReductionMonths, as socialSecurity/householdYear.ts reads it).
 * No earnings-test credit is counted before the horizon.
 */
function ssdiPriorClaimFor(
  streamIncome: SocialSecurityIncome,
  person: HouseholdPerson,
  schedule: SsdiSchedule,
): number | null {
  const { y, m, d } = socialSecurityDobParts(person)
  return ssdiPriorClaimReductionMonths(schedule, claimStartMonthIndex({ year: y, month: m, day: d }, claimAgeTotalMonths(streamIncome.claimAge)))
}

/** Whether a year of a prior-claim disability stream is still an ordinary retirement year (before the first disability month's year). */
function beforeFirstDisabilityYear(schedule: SsdiSchedule, year: number): boolean {
  return year < Math.floor(schedule.firstPayableMonthIndex / 12)
}

/**
 * Sum of the claimant's own annual SS benefits at `ageAttained` — same
 * accumulation as the own pay sites in socialSecurity/householdYear.ts before a
 * former-spouse benefit can replace them. Each resolved stream contributes (SSDI
 * full PIA × the months its schedule pays that year, or retirement pia ×
 * claimFactor × payableMonths). Unresolved streams (null PIA and no usable
 * earnings) are skipped, matching that helper's resolved-PIA gate.
 *
 * Returns null when no stream yields a usable own PIA — caller cannot prove a
 * prior-year marital win over own (same enabling-event fallback as a single
 * null-own stream).
 */
function resolveOwnAnnualSum(
  plan: Plan,
  personId: string,
  claimant: HouseholdPerson,
  ageAttained: number,
  asOf: PiaAsOf,
): number | null {
  const { y: birthYear, m: birthMonth, d: birthDay } = socialSecurityDobParts(claimant)

  let sum = 0
  let anyResolved = false
  for (const stream of plan.incomes) {
    if (stream.type !== 'socialSecurity' || stream.personId !== personId) continue
    const pia = resolveOwnPiaMonthly(stream, claimant, asOf)
    if (pia === null) continue
    anyResolved = true

    // SSDI path: full PIA for the disability and converted months the schedule
    // pays that year (none in the waiting period) — same as sim. After an
    // earlier reduced old-age claim (402(q)(2)) the years before the first
    // disability month's year are retirement years, that year pays the reduced
    // old-age benefit before it, and the disability and converted months pay
    // the PIA reduced for the months of the earlier claim.
    const schedule = ssdiScheduleFor(stream, claimant)
    const priorReduction = schedule === null ? null : ssdiPriorClaimFor(stream, claimant, schedule)
    if (schedule !== null && !(priorReduction !== null && beforeFirstDisabilityYear(schedule, birthYear + ageAttained))) {
      const months = ssdiMonthsInYear(schedule, birthYear + ageAttained)
      if (priorReduction === null) {
        sum += pia * (months.disability + months.retirement)
        continue
      }
      const priorMonths = ssdiPriorClaimMonthsInYear(schedule, birthYear + ageAttained, annualSocialSecurityPayableMonths(ageAttained, stream.claimAge))
      sum += pia * claimFactor(birthYear, birthMonth, birthDay, stream.claimAge) * priorMonths +
        ssdiReducedMonthlyBenefit(pia, priorReduction) * (months.disability + months.retirement)
      continue
    }

    const months = annualSocialSecurityPayableMonths(ageAttained, stream.claimAge)
    if (months <= 0) continue
    const factor = claimFactor(birthYear, birthMonth, birthDay, stream.claimAge)
    sum += pia * factor * months
  }
  return anyResolved ? sum : null
}

/**
 * Sum of the person's own monthly SS rates at `ageAttained` — same accumulation
 * as the own monthly benefits in socialSecurity/householdYear.ts (pre-former /
 * pre-spousal). Used for the current-spouse top-up excess (the family maximum
 * counts the worker's PIA, not this rate). In the year of a prior-claim
 * stream's first disability month (402(q)(2)) the rate changes at that month:
 * given `monthIndex`, the reduced old-age rate before it and the reduced DIB
 * rate from it; without one, the rate in force at the end of the year.
 */
function resolveOwnMonthlyRate(
  plan: Plan,
  personId: string,
  person: HouseholdPerson,
  ageAttained: number,
  asOf: PiaAsOf,
  monthIndex?: number,
): number | null {
  const { y: birthYear, m: birthMonth, d: birthDay } = socialSecurityDobParts(person)

  let sum = 0
  let anyResolved = false
  for (const stream of plan.incomes) {
    if (stream.type !== 'socialSecurity' || stream.personId !== personId) continue
    const pia = resolveOwnPiaMonthly(stream, person, asOf)
    if (pia === null) continue
    anyResolved = true

    const schedule = ssdiScheduleFor(stream, person)
    const priorReduction = schedule === null ? null : ssdiPriorClaimFor(stream, person, schedule)
    if (schedule !== null && !(priorReduction !== null && beforeFirstDisabilityYear(schedule, birthYear + ageAttained))) {
      if (priorReduction !== null && monthIndex !== undefined && monthIndex < schedule.firstPayableMonthIndex) {
        if (annualSocialSecurityPayableMonths(ageAttained, stream.claimAge) > 0) sum += pia * claimFactor(birthYear, birthMonth, birthDay, stream.claimAge)
        continue
      }
      const months = ssdiMonthsInYear(schedule, birthYear + ageAttained)
      if (months.disability + months.retirement > 0) {
        sum += priorReduction === null ? pia : ssdiReducedMonthlyBenefit(pia, priorReduction)
      }
      continue
    }

    if (annualSocialSecurityPayableMonths(ageAttained, stream.claimAge) <= 0) continue
    sum += pia * claimFactor(birthYear, birthMonth, birthDay, stream.claimAge)
  }
  return anyResolved ? sum : null
}

/**
 * Current-spouse spousal total annual that householdYear.ts would assign
 * the claimant in the prior year (lower-earner top-up, family-max capped) — 0
 * when not eligible. Mirrors its current-spouse pass after the former-spouse menu:
 * the shared dual-entitlement composition at the claimant's age in the first
 * month of the spouse benefit, from the configured claim ages (no earnings-test
 * credit before the horizon). A worker on disability benefits starts the spouse
 * benefit from his first disability month and holds it to his disability
 * maximum while he is entitled to them, as the ledger does. Null (unknown)
 * when the prior year fell in his disability window, the maximum left her a
 * spouse benefit above her own, and the plan gives him wages that year: the
 * ledger suspends his benefit, and the spouse's on his record (42 U.S.C. 425(a)), for wages above SGA, and the plan's wages are
 * the start year's, so they cannot say whether that year's were above it.
 */
function resolveCurrentSpouseSpousalAnnualPriorYear(args: {
  plan: Plan
  claimantPersonId: string
  claimantAgePrior: number
  coPersonId: string
  coPersonAgePrior: number
  asOf: PiaAsOf
  /** 'auxiliary': only the spouse benefit above the claimant's own benefit, month by month. */
  measure?: 'total' | 'auxiliary'
}): number | null {
  const {
    plan,
    claimantPersonId,
    claimantAgePrior,
    coPersonId,
    coPersonAgePrior,
    asOf,
  } = args
  const measure = args.measure ?? 'total'
  const claimant = plan.household.people.find((row) => row.id === claimantPersonId)
  const coPerson = plan.household.people.find((row) => row.id === coPersonId)
  if (claimant === undefined || coPerson === undefined) return 0

  // Gate stream = last *resolved* SS income (sim ssStreamByPerson last-wins /
  // isSpousalSurvivorGateStream — unresolved streams are skipped for gating).
  const claimantStream = lastSsIncomeForPerson(plan, claimantPersonId)
  const coStream = lastSsIncomeForPerson(plan, coPersonId)
  if (claimantStream === undefined || coStream === undefined) return 0

  const claimantPia = resolveOwnPiaMonthly(claimantStream, claimant, asOf)
  const coPia = resolveOwnPiaMonthly(coStream, coPerson, asOf)
  if (claimantPia === null || coPia === null) return 0

  const claimantMonths = annualSocialSecurityPayableMonths(
    claimantAgePrior,
    claimantStream.claimAge,
  )
  const coSchedule = ssdiScheduleFor(coStream, coPerson)
  const coPriorYear = socialSecurityDobParts(coPerson).y + coPersonAgePrior
  // An earlier reduced old-age claim (402(q)(2)) is paid before his first
  // disability month and starts the spouse benefit itself (402(b)(1)).
  const coPriorClaim = coSchedule !== null && ssdiPriorClaimFor(coStream, coPerson, coSchedule) !== null
  const coRetirementMonths = annualSocialSecurityPayableMonths(coPersonAgePrior, coStream.claimAge)
  const coDisabilityMonths = coSchedule === null ? null : ssdiMonthsInYear(coSchedule, coPriorYear)
  const coMonths = coDisabilityMonths === null || (coPriorClaim && beforeFirstDisabilityYear(coSchedule!, coPriorYear))
    ? coRetirementMonths
    : coDisabilityMonths.disability + coDisabilityMonths.retirement +
      (coPriorClaim ? ssdiPriorClaimMonthsInYear(coSchedule!, coPriorYear, coRetirementMonths) : 0)
  const spousalMonths = Math.min(claimantMonths, coMonths)
  if (spousalMonths <= 0) return 0

  const higherIsClaimant = claimantPia >= coPia
  // Current-spouse top-up pays only the lower earner.
  if (higherIsClaimant) return 0
  // A suspension (425(a)) can change the year only when it had a spouse
  // benefit above her own to suspend; with no room under the maximum the
  // answer is definite whatever his wages were.
  const suspensionUnknown = coDisabilityMonths !== null && inSsdiWindow(coDisabilityMonths) && hadWagesAtAge(plan, coPerson, coPersonAgePrior)

  const higher = {
    person: coPerson,
    stream: coStream,
    pia: coPia,
  }
  const lower = {
    person: claimant,
    stream: claimantStream,
    pia: claimantPia,
    age: claimantAgePrior,
  }

  const lowerDobParts = socialSecurityDobParts(lower.person)
  const lowerDob = {
    year: lowerDobParts.y,
    month: lowerDobParts.m,
    day: lowerDobParts.d,
  }
  const higherDobParts = socialSecurityDobParts(higher.person)
  const higherDob = {
    year: higherDobParts.y,
    month: higherDobParts.m,
    day: higherDobParts.d,
  }
  const spouseFactor = spouseReductionFactorAtAgeMonths(
    lowerDob,
    spouseEntitlementAgeMonths(
      lowerDob,
      claimAgeTotalMonths(lower.stream.claimAge),
      coSchedule !== null && !coPriorClaim
        ? coSchedule.firstPayableMonthIndex
        : claimStartMonthIndex(higherDob, claimAgeTotalMonths(higher.stream.claimAge)),
    ),
  )
  // Her own rate month by month: it changes in the year of her first
  // disability month after a prior old-age claim.
  const lowerOwnMonthlyAt = (monthIndex: number): number =>
    resolveOwnMonthlyRate(plan, lower.person.id, lower.person, lower.age, asOf, monthIndex) ?? 0
  const lowerRateVaries = lowerOwnMonthlyAt(coPriorYear * 12) !== lowerOwnMonthlyAt(coPriorYear * 12 + 11)
  // Half the worker's PIA held first to the room above his PIA, then the
  // own-PIA subtraction and the age reduction, as the ledger composes it, in
  // each month both are paid (the maximum changes at a disabled worker's full
  // retirement age).
  const coDisability = coSchedule === null || coStream.disability === undefined
    ? null
    : {
      onsetYear: higherDob.year + coStream.disability.onsetAge,
      firstPayableMonthIndex: coSchedule.firstPayableMonthIndex,
      fraMonthIndex: coSchedule.fraMonthIndex,
      disabilityMaximumMonthly: disabilityFamilyMaximumAtStart(resolveStreamPiaMonthly(coStream, coPerson, asOf), asOf)
        ?? disabilityFamilyMaximumMonthly(higher.pia, null),
    }
  const composedMonthlyAt = (monthIndex: number): number => currentSpouseMonthlyUnderFamilyMaximum({
    workerPiaMonthly: higher.pia,
    workerDob: higherDob,
    familyMaximumMonthly: workerFamilyMaximumMonthlyAt({ piaMonthly: higher.pia, dob: higherDob, disability: coDisability }, monthIndex),
    ownPiaMonthly: lower.pia,
    ownActualMonthly: lowerOwnMonthlyAt(monthIndex),
    spouseFactor,
  })
  const auxiliaryMonthlyAt = (monthIndex: number): number => Math.max(0, composedMonthlyAt(monthIndex) - lowerOwnMonthlyAt(monthIndex))
  const spousalTotalMonthlyAt = (monthIndex: number): number => measure === 'total'
    ? composedMonthlyAt(monthIndex)
    : auxiliaryMonthlyAt(monthIndex)
  if (coDisability === null && !lowerRateVaries) return spousalTotalMonthlyAt(coPriorYear * 12) * spousalMonths
  let annual = 0
  let auxiliary = 0
  for (let month = 12 - spousalMonths; month < 12; month++) {
    annual += spousalTotalMonthlyAt(coPriorYear * 12 + month)
    auxiliary += auxiliaryMonthlyAt(coPriorYear * 12 + month)
  }
  if (suspensionUnknown && isVisiblePositiveAmount(auxiliary)) return null
  return annual
}

/**
 * Whether the plan gives the person a wage stream in force at `ageAttained`:
 * the wage rows' own stop test (projection/internal/wageIncomeStreams.ts, the
 * stream's `endAge`, else the person's `retirementAge`).
 */
function hadWagesAtAge(plan: Plan, person: HouseholdPerson, ageAttained: number): boolean {
  return plan.incomes.some((income) => {
    if (income.type !== 'wages' || income.personId !== person.id || income.annualGross <= 0) return false
    const stopAge = income.endAge ?? person.retirementAge
    return stopAge === null || ageAttained < stopAge
  })
}

/**
 * True when a former-spouse marital benefit was the *actual* paying source in
 * the year before the horizon start — the same sequential highest-wins gate
 * used by householdYear.ts (own → former menu → current-spouse top-up).
 *
 * Former-spouse records may be split across multiple SS streams for the same
 * claimant. householdYear.ts walks every stream's formers against the
 * person's own benefits; this gate mirrors that by taking the best prior-year
 * former annual across ALL of the claimant's streams (each priced on that
 * stream's claim age / payable months) and comparing it to competing sources.
 *
 * When a current spouse was still alive and claim-eligible in the prior year,
 * their spousal top-up competes: a former survivor that beats own but loses to
 * current-spouse spousal never paid, so a household-death survivor at start is
 * a NEW entitlement (not already-paying former-survivor suppression).
 *
 * Returns:
 *  - true  → prior-year win (already-paying enabler)
 *  - false → no eligible former benefit, or another source still larger
 *  - null  → eligible former benefit but no usable own PIA on any stream
 *            (cannot prove a win; callers treat as already-paying when the
 *            enabler itself predates the horizon), unless current-spouse
 *            spousal already beats the former amount
 */
interface PriorYearFormerSpouseArgs {
  plan: Plan
  personId: string
  projectedAge: number
  startYear: number
  /** Relationship filter matching the caller's enabling-event arm. */
  formerRelationships: readonly FormerSpouse['relationship'][]
  claimantIsSingle: boolean
  /**
   * The first month the claimant is unmarried, as the ledger reads it
   * (householdYear.ts): -Infinity for a household of one, January after the
   * current spouse's death for a couple member whose spouse had died, null
   * while the current spouse is alive.
   */
  claimantUnmarriedFromMonthIndex: number | null
}

/**
 * The largest former-spouse benefit the claimant was paid in the year before
 * the start, by the ledger's former-spouse pass (householdYear.ts): each
 * stream's records are priced only when the stream has payable months that
 * year, and a survivor benefit that a remarriage before 60, or a blank
 * remarriage age, barred until the current spouse's death starts, and is
 * reduced from, the later of the own claim and the January after that death (maritalBenefits.ts#formerSpouseSurvivorEntitlementAgeMonths; POMS RS
 * 00207.003 A). Null when no record paid a visible amount. Exported for its
 * test.
 */
export function priorYearFormerSpouseBenefit(args: PriorYearFormerSpouseArgs): { monthly: number; annual: number } | null {
  const { plan, personId, projectedAge, startYear, formerRelationships, claimantIsSingle, claimantUnmarriedFromMonthIndex } = args
  const claimant = plan.household.people.find((row) => row.id === personId)
  if (claimant === undefined) return null

  const claimantDobParts = socialSecurityDobParts(claimant)
  const claimantDob = {
    year: claimantDobParts.y,
    month: claimantDobParts.m,
    day: claimantDobParts.d,
  }
  const claimantZero = attainedAgeZeroMonthIndex(claimantDob)
  const priorYear = startYear - 1
  const claimantAgePrior = projectedAge - 1
  const asOf = piaAsOf(plan, startYear)
  // A divorced spouse's candidate is the own benefit plus the reduced excess, so
  // the menu takes the claimant's own PIA (the gate stream's, as the ledger does)
  // and own benefit in the prior year; no own benefit prices as zero.
  const gateStream = lastSsIncomeForPerson(plan, personId)
  const ownPiaMonthly = gateStream === undefined ? 0 : (resolveOwnPiaMonthly(gateStream, claimant, asOf) ?? 0)
  const ownActualMonthly = resolveOwnMonthlyRate(plan, personId, claimant, claimantAgePrior, asOf) ?? 0
  const unmarriedFrom =
    claimantUnmarriedFromMonthIndex !== null && Number.isFinite(claimantUnmarriedFromMonthIndex)
      ? { claimantUnmarriedFromMonthIndex }
      : {}

  // Mirror the former-spouse pass in householdYear.ts: each stream's formers are priced
  // only when that stream has positive payable months in the year (claim age
  // reached — the same shared annual payable-month gate before the menu).
  // An age-eligible former on a stream that had not begun paying enables nothing.
  let best: { monthly: number; annual: number } | null = null
  for (const stream of plan.incomes) {
    if (stream.type !== 'socialSecurity' || stream.personId !== personId) continue
    const formers = (stream.formerSpouses ?? []).filter((former) =>
      formerRelationships.includes(former.relationship),
    )
    if (formers.length === 0) continue
    const formerPayableMonths = annualSocialSecurityPayableMonths(
      claimantAgePrior,
      stream.claimAge,
    )
    if (formerPayableMonths <= 0) continue
    let bestPrior: MaritalBenefitCandidate | null = null
    for (const former of formers) {
      const survivorMonths = formerSpouseSurvivorEntitlementAgeMonths(
        former,
        claimantZero,
        claimAgeTotalMonths(stream.claimAge),
        claimantUnmarriedFromMonthIndex,
      )
      // One record at a time: the survivor entitlement month is the record's own.
      const candidate = bestMaritalBenefit([former], {
        claimantDob,
        claimantClaimAge: stream.claimAge,
        claimantOwnPiaMonthly: ownPiaMonthly,
        claimantOwnActualMonthly: ownActualMonthly,
        claimantSurvivorClaimAge: { years: Math.floor(survivorMonths / 12), months: survivorMonths % 12 },
        claimantAge: claimantAgePrior,
        year: priorYear,
        claimantIsSingle,
        ...unmarriedFrom,
      })
      if (candidate && (bestPrior === null || candidate.monthly > bestPrior.monthly)) bestPrior = candidate
    }
    if (bestPrior === null) continue
    // Age-eligible formers with zero PIA (or sub-cent residue) could not have
    // paid — do not treat them as a prior-year enabler. A zero-PIA ex plus a
    // positive ex first eligible at start must still fire as NEW entitlement.
    const formerAnnual = bestPrior.monthly * formerPayableMonths
    if (!isVisiblePositiveAmount(formerAnnual)) continue
    if (best === null || formerAnnual > best.annual) best = { monthly: bestPrior.monthly, annual: formerAnnual }
  }
  return best
}

function formerSpouseWonOverOwnPriorYear(args: PriorYearFormerSpouseArgs & {
  /**
   * When set, include the current-spouse spousal total as a competing prior-year
   * source (sim highest-wins). Omit for single-household / co already dead.
   */
  currentSpouseCompetitor?: {
    coPersonId: string
    coPersonAgePrior: number
  }
}): boolean | null {
  const { plan, personId, projectedAge, startYear, currentSpouseCompetitor } = args
  const claimant = plan.household.people.find((row) => row.id === personId)
  if (claimant === undefined) return false
  const claimantAgePrior = projectedAge - 1
  const asOf = piaAsOf(plan, startYear)

  const formerPrior = priorYearFormerSpouseBenefit(args)
  if (formerPrior === null) return false
  const bestFormerAnnual = formerPrior.annual

  // Current-spouse top-up competes after the former menu (sim sequential max).
  const currentSpousalAnnual =
    currentSpouseCompetitor === undefined
      ? 0
      : resolveCurrentSpouseSpousalAnnualPriorYear({
          plan,
          claimantPersonId: personId,
          claimantAgePrior,
          coPersonId: currentSpouseCompetitor.coPersonId,
          coPersonAgePrior: currentSpouseCompetitor.coPersonAgePrior,
          asOf,
        })

  const ownAnnual = resolveOwnAnnualSum(plan, personId, claimant, claimantAgePrior, asOf)
  if (ownAnnual === null) {
    // Cannot prove former > own; if current-spouse already beats former, former
    // was never the paying source.
    if (currentSpousalAnnual !== null && currentSpousalAnnual > bestFormerAnnual) return false
    return null
  }

  // Highest wins across own / former / current — former is the actual prior-year
  // source only when it strictly beats own and is not displaced by current-spouse.
  if (!(bestFormerAnnual > ownAnnual)) return false
  // A current-spouse benefit that may have been suspended cannot prove the
  // former was displaced.
  if (currentSpousalAnnual === null) return null
  if (currentSpousalAnnual > bestFormerAnnual) return false
  return true
}

/**
 * True when this stream's configured claim-age year is `year`
 * (`dobYear + claimAge.years` on the annual ledger). Used to treat claimInForce
 * rows zeroed by an auxiliary override as real filing events — distinct from
 * unmodeled zeros that have no filing-age transition.
 */
function isFilingAgeTransition(
  streamIncome: SocialSecurityIncome | undefined,
  year: number,
  dobYear: number,
): boolean {
  return streamIncome !== undefined && year === dobYear + streamIncome.claimAge.years
}

/**
 * True when this person has a published auxiliary (spousal/survivor) row with a
 * visible positive amount in `yearStreams`. The former-spouse pass can pay
 * through a non-gate / unresolved stream and zero resolved siblings — do not
 * require `isSpousalSurvivorGateStream`. Published source + amounts identify
 * the override. Required before treating a claimInForce row with zero published
 * amounts as an override-hidden filing — a plain zero-PIA stream publishes the
 * same shape with no auxiliary and must stay unmodeled.
 */
function personPayingAuxiliaryOverride(
  yearStreams: readonly SocialSecurityStreamActivity[],
  personId: string,
): boolean {
  for (const entry of yearStreams) {
    if (entry.personId !== personId) continue
    if (entry.source !== 'spousal' && entry.source !== 'survivor') continue
    if (
      isVisiblePositiveAmount(entry.annualAmount) ||
      isVisiblePositiveAmount(entry.preWithholdingAnnual)
    ) {
      return true
    }
  }
  return false
}

/**
 * True when this stream is on a valid SSDI path (a disability month is payable
 * before the FRA month) with no earlier reduced old-age claim. SSDI is not a
 * retirement filing, and neither is its automatic conversion at FRA;
 * claimInForce rows zeroed by an auxiliary override on an SSDI sibling must not
 * enter the filing-age transition path. A stream whose old-age claim starts
 * before its first disability month (402(q)(2)) does file at its claim age, so
 * its own-retirement rows are a filing like any other.
 */
function isSsdiPathStream(
  streamIncome: SocialSecurityIncome | undefined,
  person: HouseholdPerson,
): boolean {
  const schedule = ssdiScheduleFor(streamIncome, person)
  return schedule !== null && ssdiPriorClaimFor(streamIncome!, person, schedule) === null
}

/**
 * True when `year` is the claim year (the ledger's birth year + claim-age years)
 * of a stream whose reduced old-age claim starts before its first disability
 * month (402(q)(2)). When that is also the first disability month's year, the
 * ledger publishes the year as `ssdi` (the benefit in force at its end), yet
 * the year holds the old-age filing.
 */
function isPriorClaimFilingYear(
  streamIncome: SocialSecurityIncome | undefined,
  person: HouseholdPerson,
  year: number,
): boolean {
  const schedule = ssdiScheduleFor(streamIncome, person)
  return schedule !== null &&
    ssdiPriorClaimFor(streamIncome!, person, schedule) !== null &&
    year === socialSecurityDobParts(person).y + streamIncome!.claimAge.years
}

function formatSource(source: SocialSecurityStreamActivity['source']): string {
  switch (source) {
    case 'own-retirement':
      return 'own retirement'
    case 'ssdi':
      return 'SSDI'
    case 'spousal':
      return 'spousal'
    case 'survivor':
      return 'survivor'
    case 'none':
      return 'none'
  }
}

/**
 * True when this stream published `source: 'ssdi'` in any projection year at or
 * before `throughYear`. Used so automatic SSDI→retirement conversion at FRA
 * (same dollars, `source: 'own-retirement'`) is not treated as a filing decision.
 */
function streamPublishedSsdiThrough(
  years: readonly { year: number; socialSecurityStreams?: readonly SocialSecurityStreamActivity[] }[],
  streamId: string,
  throughYear: number,
): boolean {
  for (const year of years) {
    if (year.year > throughYear) continue
    for (const entry of year.socialSecurityStreams ?? []) {
      if (entry.streamId === streamId && entry.source === 'ssdi') return true
    }
  }
  return false
}

/**
 * Last *resolved* socialSecurity income for a person — matches the
 * `gateByPerson` last-wins precedence in socialSecurity/householdYear.ts (unresolved
 * streams with no PIA resolution are skipped by its resolved-PIA gate) and the
 * published `isSpousalSurvivorGateStream` marker. Plan-order last among
 * resolved only: a trailing unresolved sibling (null PIA / no usable earnings)
 * must not displace the resolved gate/winner stream used for prior-year
 * current-spouse spousal pricing.
 */
function lastSsIncomeForPerson(plan: Plan, personId: string, streamId?: string): SocialSecurityIncome | undefined {
  const person = plan.household.people.find((row) => row.id === personId)
  if (person === undefined) return undefined
  let last: SocialSecurityIncome | undefined
  for (const candidate of plan.incomes) {
    if (candidate.type !== 'socialSecurity' || candidate.personId !== personId) continue
    // With a stream id, only that id's occurrences: income ids may repeat, and
    // the gate is the last resolved occurrence, not the first row with the id.
    if (streamId !== undefined && candidate.id !== streamId) continue
    // Skip unresolved (no published PIA resolution) — householdYear.ts
    // never writes them into gateByPerson for spousal/survivor gating.
    if (resolveOwnPiaMonthly(candidate, person, null) === null) continue
    last = candidate
  }
  return last
}

/**
 * Effective last full year of life for a person from the projection's published
 * people series — never plan `planningAge`. Prefers the sim-published `lifeAge`
 * on any person-year row; otherwise recovers the max `ageAttained` among years
 * the person is still alive (the alive→dead transition). Returns null when the
 * person is never alive and no `lifeAge` was published (cannot place first
 * deceased year).
 */
function effectiveLifeAgeFromPublishedPeople(
  years: readonly {
    people: readonly {
      personId: string
      ageAttained: number
      alive: boolean
      lifeAge?: number
    }[]
  }[],
  personId: string,
): number | null {
  let publishedLifeAge: number | null = null
  let maxAliveAge: number | null = null
  for (const year of years) {
    for (const person of year.people) {
      if (person.personId !== personId) continue
      if (typeof person.lifeAge === 'number' && Number.isFinite(person.lifeAge)) {
        publishedLifeAge = person.lifeAge
      }
      if (person.alive) {
        maxAliveAge =
          maxAliveAge === null ? person.ageAttained : Math.max(maxAliveAge, person.ageAttained)
      }
    }
  }
  if (publishedLifeAge !== null) return publishedLifeAge
  return maxAliveAge
}

/**
 * True when a positive auxiliary row at the horizon start is already-paying
 * pre-horizon (not a new in-horizon entitlement transition).
 *
 * Distinguishes via published start-year rows only: positive aux with the same
 * source at start, no earlier in-horizon zero, and the enabling event already
 * present at start (co-spouse claim-in-force pre-horizon, co-spouse death
 * *before* the horizon for household survivor, a deceased or surviving-divorced
 * former spouse on the claimant's stream for former-spouse survivor, or a living
 * former spouse whose
 * marital benefit already *won* over own benefit pre-horizon — eligibility alone
 * is not enough when the published auxiliary first appears because a different
 * enabler arrives at start). A first-year NEW entitlement — spouse claims or
 * dies in year one (including death-at-start: first modeled deceased year is
 * the projection start), or a living former spouse first reaches eligibility
 * age (62) at start — returns false so the start-year row can still fire.
 *
 * Household co-death uses the projection's published people series only —
 * never plan `planningAge`. simulatePlan sets `alive` from the run's effective
 * life age (`deathAgeByPersonId` override when present, else planningAge) and
 * publishes that life age on each person-year so the first deceased year is
 * recoverable when the co-spouse is already dead at the horizon start (no
 * in-horizon alive→dead transition to observe).
 *
 * Death-before-start: not alive at start and start age > lifeAge + 1.
 * Death-at-start (new entitlement): not alive at start and start age ===
 * lifeAge + 1 (first modeled deceased year is the projection start).
 * Life age is read from published person-year `lifeAge` or recovered as the
 * max ageAttained among years the co-person is still alive.
 *
 * Exception: a deceased-former-spouse survivor that was the *actual* prior-year
 * paying source (highest wins across own / former / current-spouse) stays
 * already-paying even when household death-at-start is another enabling event.
 * A former amount that lost to current-spouse spousal never paid — death-at-start
 * household survivor is then a NEW entitlement.
 */
function auxiliaryAlreadyPayingAtHorizonStart(args: {
  entry: SocialSecurityStreamActivity
  personId: string
  projectedAge: number
  claimAgeYears: number | undefined
  firstProjectionYear: {
    year: number
    people: readonly {
      personId: string
      ageAttained: number
      alive: boolean
      lifeAge?: number
    }[]
    socialSecurityStreams?: readonly SocialSecurityStreamActivity[]
  }
  /** Full projection year series — death timing reads alive transitions here. */
  projectionYears: readonly {
    year: number
    people: readonly {
      personId: string
      ageAttained: number
      alive: boolean
      lifeAge?: number
    }[]
  }[]
  plan: Plan
}): boolean {
  const { entry, personId, projectedAge, claimAgeYears, firstProjectionYear, projectionYears, plan } =
    args
  // First possible own-claim year is not "already paying" — keep NEW entitlements.
  if (claimAgeYears !== undefined && projectedAge <= claimAgeYears) return false

  const streamIncome = plan.incomes.find(
    (candidate): candidate is SocialSecurityIncome =>
      candidate.type === 'socialSecurity' && candidate.id === entry.streamId,
  )
  const hasSurvivorFormerSpouse =
    streamIncome?.formerSpouses?.some((former) =>
      SURVIVOR_FORMER_RELATIONSHIPS.includes(former.relationship),
    ) === true

  const coPerson = plan.household.people.find((candidate) => candidate.id !== personId)
  if (entry.source === 'survivor') {
    if (coPerson === undefined) {
      // Former-spouse survivor (no household co-person): positive past claim age at start.
      return true
    }
    const coState = firstProjectionYear.people.find((row) => row.personId === coPerson.id)
    if (coState === undefined || coState.alive) {
      // Survivor from a deceased former spouse on this stream while household
      // co-person is still alive — death is a plan fact, not an in-horizon event.
      return hasSurvivorFormerSpouse
    }
    // Household co-spouse not alive at start. Parallel to first-claim-year
    // enabling: only death *before* the horizon is pre-horizon. Effective life
    // age comes from published person-year data (deathAge override or the
    // alive-series max), never plan planningAge — first deceased year has
    // ageAttained === lifeAge + 1. When that year is the projection start,
    // death occurs AT start (new entitlement) — do not suppress. Ages past
    // that first deceased year mean death-before-start (already paying).
    //
    // Precedence: a deceased-former survivor that *actually paid* pre-horizon
    // (highest of own / former / current-spouse) stays pre-horizon even when
    // household death-at-start is another enabling event. Former > own alone
    // is not enough when current-spouse spousal was the larger prior-year
    // source — that former never paid, so death-at-start is NEW. When the
    // deceased former never won pre-horizon, fall through to death-timing.
    const lifeAge = effectiveLifeAgeFromPublishedPeople(projectionYears, coPerson.id)
    if (hasSurvivorFormerSpouse) {
      // Current-spouse top-up only competed while the co-person was still alive
      // in the prior year (death-at-start → prior alive; death-before-start → not).
      const coAliveInPriorYear =
        lifeAge !== null && coState.ageAttained === lifeAge + 1
      const win = formerSpouseWonOverOwnPriorYear({
        plan,
        personId,
        projectedAge,
        startYear: firstProjectionYear.year,
        formerRelationships: SURVIVOR_FORMER_RELATIONSHIPS,
        // Survivor records only (the divorced-spousal arm is N/A here): the
        // claimant is unmarried in the prior year when the co-person had died
        // before it, which lifts the bar of a remarriage before 60, as the
        // ledger reads it (POMS RS 00207.003 A).
        claimantIsSingle: !coAliveInPriorYear,
        // The ledger's unmarried month: January after the co-person's death.
        claimantUnmarriedFromMonthIndex: coAliveInPriorYear
          ? null
          : lifeAge === null
            ? -Infinity
            : (socialSecurityDobParts(coPerson).y + lifeAge + 1) * 12,
        currentSpouseCompetitor: coAliveInPriorYear
          ? {
              coPersonId: coPerson.id,
              coPersonAgePrior: coState.ageAttained - 1,
            }
          : undefined,
      })
      // true / null (eligible former, no usable own) → already-paying.
      if (win !== false) return true
    }
    if (lifeAge === null) {
      // No published life age and never alive in the series — cannot place the
      // first deceased year; treat opening death as pre-horizon (already paying).
      return true
    }
    // First deceased year age is lifeAge + 1; ages past that are death-before-start.
    if (coState.ageAttained > lifeAge + 1) return true
    return false
  }

  // Spousal: enabling event = co-spouse already claim-in-force pre-horizon, or a
  // living former spouse whose marital benefit already won pre-horizon.
  if (coPerson === undefined) {
    // Former-spouse spousal (single household): pre-horizon only when a living
    // former spouse was eligible under the marital-benefit menu *and* that benefit
    // actually displaced the claimant's summed own benefit before start — the
    // same "larger of own vs marital" rule that householdYear.ts uses
    // when publishing the auxiliary (its own sites sum ALL resolved streams; formers may be split
    // across streams). Mere eligibility of a low-PIA ex is not already-paying
    // when the published start-year spousal row first appears because a second
    // ex turns 62 at start. First eligibility year at start (e.g. ex turns 62
    // in the start year) is a NEW entitlement — evaluate the year before start.
    const anyLivingFormerOnClaimant = plan.incomes.some(
      (income) =>
        income.type === 'socialSecurity' &&
        income.personId === personId &&
        income.formerSpouses?.some((former) => former.relationship === 'divorced') === true,
    )
    if (!anyLivingFormerOnClaimant) {
      // No living former on any of the claimant's streams: treat positive past
      // claim age as pre-horizon.
      return true
    }
    const win = formerSpouseWonOverOwnPriorYear({
      plan,
      personId,
      projectedAge,
      startYear: firstProjectionYear.year,
      formerRelationships: ['divorced'],
      claimantIsSingle: true,
      claimantUnmarriedFromMonthIndex: -Infinity,
    })
    // null = eligible former, no usable own on any stream → already-paying
    // (enabling-event rule; do not treat null own as a new in-horizon entitlement).
    if (win === null) return true
    return win
  }
  const coState = firstProjectionYear.people.find(
    (row) => row.personId === coPerson.id && row.alive,
  )
  if (coState === undefined) return true
  const coClaiming = (firstProjectionYear.socialSecurityStreams ?? []).some(
    (row) =>
      row.personId === coPerson.id &&
      row.claimInForce &&
      (isVisiblePositiveAmount(row.annualAmount) ||
        isVisiblePositiveAmount(row.preWithholdingAnnual)),
  )
  if (!coClaiming) return false
  // Prefer the published gate stream (sim last-wins); fall back to last plan income.
  const gateStreamId = (firstProjectionYear.socialSecurityStreams ?? []).find(
    (row) => row.personId === coPerson.id && row.isSpousalSurvivorGateStream,
  )?.streamId
  const coIncome = lastSsIncomeForPerson(plan, coPerson.id, gateStreamId)
  // A co-spouse on disability benefits enables the spouse benefit from his
  // first disability month, whatever his claim age (42 U.S.C. 402(b)(1),
  // (c)(1)), as the ledger pays it. His entitlement alone does not make it
  // already paying: the disability maximum (403(a)(6)) can equal his PIA and
  // leave her nothing until he converts at full retirement age. It is
  // pre-horizon when the year before the start paid her a spouse benefit
  // above her own; a year his wages may have suspended (425(a)) cannot be
  // ranked and reads as already paying. A reduced old-age claim before his
  // first disability month (402(q)(2)) enables it from that claim instead,
  // under the same test: the maximum can still leave her nothing before it.
  const coSchedule = ssdiScheduleFor(coIncome, coPerson)
  if (coSchedule !== null) {
    const { y, m, d } = socialSecurityDobParts(coPerson)
    const enablingMonthIndex = ssdiPriorClaimFor(coIncome!, coPerson, coSchedule) === null
      ? coSchedule.firstPayableMonthIndex
      : claimStartMonthIndex({ year: y, month: m, day: d }, claimAgeTotalMonths(coIncome!.claimAge))
    if (enablingMonthIndex >= firstProjectionYear.year * 12) return false
    const priorAuxiliary = resolveCurrentSpouseSpousalAnnualPriorYear({
      plan,
      claimantPersonId: personId,
      claimantAgePrior: projectedAge - 1,
      coPersonId: coPerson.id,
      coPersonAgePrior: coState.ageAttained - 1,
      asOf: piaAsOf(plan, firstProjectionYear.year),
      measure: 'auxiliary',
    })
    return priorAuxiliary === null || isVisiblePositiveAmount(priorAuxiliary)
  }
  // Co-spouse claim-in-force at start with age past their claim age = pre-horizon
  // enabling event. If co-spouse is in their first claim year (age == claimAge),
  // the enabling claim occurs in year one — not already-paying.
  if (coIncome !== undefined && coState.ageAttained > coIncome.claimAge.years) {
    return true
  }
  return false
}

/**
 * Highlights Social Security claim decisions occurring in the next two model years.
 *
 * Reads the ledger's published per-stream SS activity (`socialSecurityStreams`)
 * — claim-in-force, benefit source, and paid amounts — and never re-derives
 * PIA, spousal/survivor anchors, or SSDI path selection from plan inputs.
 *
 * Keys on the first year a non-SSDI stream is claim-in-force (the filing
 * decision), not the first positive paid amount, so earnings-test withholding
 * to $0 does not hide or delay a real claim. Automatic FRA conversion of SSDI
 * to own-retirement (no application) is excluded even when the published
 * source is no longer `ssdi`. Auxiliary (spousal/survivor) entitlements key on
 * the first year the published auxiliary amount becomes positive within the
 * horizon (a transition) — not the configured own-benefit claim age. An
 * auxiliary already positive at the horizon start with the same source is
 * pre-horizon (already paying), not a new entitlement; a later in-horizon
 * transition (e.g. spouse claims or dies after start) still surfaces.
 */
export const ssClaimMilestone: Detector = {
  id: 'ss-claim-milestone',
  category: 'social-security',
  version: 1,
  screen(ctx): InsightCard | null {
    const firstProjectionYear = ctx.projection.result.years[0]
    if (firstProjectionYear === undefined || firstProjectionYear.year !== ctx.projection.startYear) return null
    let selectedCard: InsightCard | null = null
    let smallestYearsToClaim = Infinity
    const projectionYears = ctx.projection.result.years

    for (const person of ctx.plan.household.people) {
      const projectedPerson = firstProjectionYear.people.find(
        (candidate) => candidate.personId === person.id && candidate.alive,
      )
      if (projectedPerson === undefined) continue

      // Streams already claim-in-force at the horizon start are pre-horizon
      // filings — skip those streams, not the person, so a sibling stream that
      // claims later still surfaces. Include paying SSDI-at-start rows and
      // post-FRA converted own-retirement on a disability path: a later source
      // transition (e.g. SSDI→survivor) is not a new filing decision, and FRA
      // conversion requires no application.
      // A zero-benefit stream (both published amounts $0) is not "already
      // claimed" — keep it out of pre-horizon so a later auxiliary claim on the
      // same stream can still fire (zero-PIA retirement / SSDI auxiliary path).
      // Calendar birth year for ageAttained alignment with simulatePlan; the
      // SSDI path test places FRA by month exactly as the sim does.
      const { y: birthYear } = socialSecurityDobParts(person)
      const preHorizonStreamIds = new Set<string>()
      for (const entry of firstProjectionYear.socialSecurityStreams ?? []) {
        if (entry.personId !== person.id || !entry.claimInForce) continue
        const hasPositivePublishedAmount =
          isVisiblePositiveAmount(entry.annualAmount) ||
          isVisiblePositiveAmount(entry.preWithholdingAnnual)
        // Already-claimed only when a visible positive amount is published (or
        // was paid pre-withholding). Sub-half-cent residues render as $0 and
        // stay unmodeled. Zero-PIA retirement streams stay eligible for a
        // later auxiliary claim on the same stream id.
        if (!hasPositivePublishedAmount) continue
        const streamIncome = ctx.plan.incomes.find(
          (candidate): candidate is SocialSecurityIncome =>
            candidate.type === 'socialSecurity' && candidate.id === entry.streamId,
        )
        // An SSDI row is pre-horizon unless the start year is the claim year of
        // an earlier reduced old-age claim, which files in it.
        if (entry.source === 'ssdi') {
          if (!isPriorClaimFilingYear(streamIncome, person, firstProjectionYear.year)) preHorizonStreamIds.add(entry.streamId)
          continue
        }
        // Disability path with own-retirement published at horizon start =
        // automatic FRA conversion already in force (not a filing). Gate on the
        // same validity check simulate uses: a disability month payable before
        // the FRA month. When there is none, simulate prices the stream as a
        // retirement claim (never publishes `ssdi`); do not suppress those
        // streams as a non-filing conversion.
        if (
          entry.source === 'own-retirement' &&
          isSsdiPathStream(streamIncome, person)
        ) {
          preHorizonStreamIds.add(entry.streamId)
          continue
        }
        // Auxiliary sources (spousal/survivor): claimAge is the own-benefit
        // filing age, not when the auxiliary entitlement becomes payable.
        // Key on a transition to positive within the horizon — not claim age.
        // Already-paying pre-horizon: positive at the start year with the same
        // auxiliary source, no earlier in-horizon zero row, and the enabling
        // event already present at start (co-spouse pre-horizon claim-in-force
        // via last-wins gate stream, household co-spouse death-before-start,
        // or a deceased former spouse on this stream). First-year NEW
        // entitlements (spouse claims or dies in year one — including
        // death-at-start when the first modeled deceased year is the
        // projection start; co-spouse not yet pre-horizon-established) stay
        // out of this set so the search below can still fire at yearsToClaim = 0.
        if (entry.source === 'spousal' || entry.source === 'survivor') {
          if (
            auxiliaryAlreadyPayingAtHorizonStart({
              entry,
              personId: person.id,
              projectedAge: projectedPerson.ageAttained,
              claimAgeYears: streamIncome?.claimAge.years,
              firstProjectionYear,
              projectionYears,
              plan: ctx.plan,
            })
          ) {
            preHorizonStreamIds.add(entry.streamId)
          }
          continue
        }
        if (
          streamIncome !== undefined &&
          projectedPerson.ageAttained > streamIncome.claimAge.years
        ) {
          preHorizonStreamIds.add(entry.streamId)
        }
      }

      // Earliest claim-in-force year among this person's non-SSDI, non-pre-horizon
      // streams that model a filing: positive paid or pre-withholding, or a
      // claimInForce row zeroed by auxiliary override whose claim age falls in
      // this year (filing-age transition). Unmodeled zeros (both amounts ≤ 0,
      // no auxiliary override in force, or no filing-age transition) are skipped
      // so later sibling streams still surface. Also skip own-retirement that
      // follows a published SSDI year on the same stream, or that sits on a
      // valid SSDI path (FRA conversion: a year that pays disability months and
      // then the FRA month publishes own-retirement with no SSDI year before it).
      const ssdiPathStreamIds = new Set(
        ctx.plan.incomes
          .filter((income): income is SocialSecurityIncome => income.type === 'socialSecurity' && income.personId === person.id)
          .filter((income) => isSsdiPathStream(income, person))
          .map((income) => income.id),
      )
      let firstClaimYear: number | null = null
      let firstClaimStream: SocialSecurityStreamActivity | null = null
      for (const year of projectionYears) {
        const yearStreams = year.socialSecurityStreams ?? []
        const streams = yearStreams.filter(
          (entry: SocialSecurityStreamActivity) => {
            if (
              entry.personId !== person.id ||
              !entry.claimInForce ||
              (
                entry.source === 'ssdi' &&
                !isPriorClaimFilingYear(
                  ctx.plan.incomes.find(
                    (candidate): candidate is SocialSecurityIncome =>
                      candidate.type === 'socialSecurity' && candidate.id === entry.streamId,
                  ),
                  person,
                  year.year,
                )
              ) ||
              (
                entry.source === 'own-retirement' &&
                (
                  ssdiPathStreamIds.has(entry.streamId) ||
                  streamPublishedSsdiThrough(projectionYears, entry.streamId, year.year - 1)
                )
              ) ||
              preHorizonStreamIds.has(entry.streamId)
            ) {
              return false
            }
            // Visible positive paid or pre-withholding → modeled benefit (incl. withheld).
            // Sub-half-cent residues render as $0 evidence and stay unmodeled.
            if (
              isVisiblePositiveAmount(entry.annualAmount) ||
              isVisiblePositiveAmount(entry.preWithholdingAnnual)
            ) {
              return true
            }
            // Zeroed-by-override filing: claimInForce stays true while auxiliary
            // override zeroes source/amounts. Require a published auxiliary
            // (spousal/survivor with visible amounts) on this person this year —
            // including when the former-spouse pass pays through a non-gate /
            // unresolved stream and zeros resolved siblings. A plain zero-PIA
            // stream (claimInForce + $0, no aux) matches the zeroed shape at
            // its configured filing year and must stay unmodeled (silent).
            // Zero-PIA siblings also stay silent under override: nothing would
            // pay from their own record — only a positive own resolved benefit
            // can be a real override-hidden filing transition.
            // SSDI is not a filing: a valid SSDI sibling (or any stream that
            // published source ssdi) zeroed by auxiliary override must not
            // enter this path even when claimAge.years coincides with the year.
            if (!personPayingAuxiliaryOverride(yearStreams, person.id)) return false
            const streamIncome = ctx.plan.incomes.find(
              (candidate): candidate is SocialSecurityIncome =>
                candidate.type === 'socialSecurity' && candidate.id === entry.streamId,
            )
            if (
              isSsdiPathStream(streamIncome, person) ||
              streamPublishedSsdiThrough(projectionYears, entry.streamId, year.year)
            ) {
              return false
            }
            if (streamIncome === undefined) return false
            const ownResolvedPia = resolveOwnPiaMonthly(streamIncome, person, null)
            if (ownResolvedPia === null || !isVisiblePositiveAmount(ownResolvedPia)) {
              return false
            }
            return isFilingAgeTransition(streamIncome, year.year, birthYear)
          },
        )
        if (streams.length === 0) continue
        // Same-year preference: visible positive payment, then gate stream, then order.
        const preferred =
          streams.find((entry) => isVisiblePositiveAmount(entry.annualAmount)) ??
          streams.find((entry) => isVisiblePositiveAmount(entry.preWithholdingAnnual)) ??
          streams.find((entry) => entry.isSpousalSurvivorGateStream) ??
          streams[0]!
        firstClaimYear = year.year
        firstClaimStream = preferred
        break
      }
      if (firstClaimYear === null || firstClaimStream === null) continue

      const yearsToClaim = firstClaimYear - ctx.projection.startYear
      if (yearsToClaim < 0 || yearsToClaim > 2) continue

      const benefitStartProjectionYear = ctx.projection.result.years.find(
        (year) => year.year === firstClaimYear,
      )
      const benefitStartPerson = benefitStartProjectionYear?.people.find(
        (candidate) => candidate.personId === person.id && candidate.alive,
      )
      if (benefitStartPerson === undefined) continue

      const income = ctx.plan.incomes.find(
        (entry): entry is SocialSecurityIncome =>
          entry.type === 'socialSecurity' && entry.id === firstClaimStream!.streamId,
      )
      if (income === undefined) continue

      const claimMonths = income.claimAge.years * 12 + income.claimAge.months
      // Annual-ledger attained age in the first payable year (year − birth year),
      // matching simulatePlan's ageAttained. Auxiliary benefits (spousal/survivor)
      // often first pay later than the configured filing age — report both ages
      // so claim-age evidence is not read as the age in the payable year.
      const ageAtFirstPayableYear = firstClaimYear - birthYear

      if (yearsToClaim >= smallestYearsToClaim) continue

      const paidAmount = firstClaimStream.annualAmount
      const preWithholding = firstClaimStream.preWithholdingAnnual
      const sourceLabel = formatSource(firstClaimStream.source)
      // Visible-cent floor: sub-half-cent amounts render as $0 and are not
      // treated as modeled positives (same convention as missingDataBasis).
      const paidVisible = isVisiblePositiveAmount(paidAmount)
      const preWithholdingVisible = isVisiblePositiveAmount(preWithholding)
      const fullyWithheld = !paidVisible && preWithholdingVisible
      const ssdiSuppressed =
        isSsdiPathStream(income, person) ||
        streamPublishedSsdiThrough(projectionYears, firstClaimStream.streamId, firstClaimYear)
      const zeroedFiling =
        !paidVisible &&
        !preWithholdingVisible &&
        !ssdiSuppressed &&
        isFilingAgeTransition(income, firstClaimYear, birthYear)
      // Unmodeled zero/sub-cent without a filing-age transition should not reach here.
      if (!paidVisible && !preWithholdingVisible && !zeroedFiling) continue

      // Benefit evidence stays within the GOVERNANCE two-to-five cap. Fully
      // withheld claims need both the claim-age-sensitive pre-withholding amount
      // and the withheld-to-$0 paid entry — free a slot by omitting age-at-start.
      const benefitEvidence: InsightCard['evidence'] = fullyWithheld
        ? [
            {
              label:
                `${person.name}'s pre-withholding modeled benefit in first claim year ` +
                `(${sourceLabel})`,
              value: formatEvidenceUsd(preWithholding),
              year: firstClaimYear,
            },
            {
              label:
                `${person.name}'s paid amount in first claim year ` +
                `(earnings test / SGA withheld to $0; ${sourceLabel})`,
              value: '$0',
              year: firstClaimYear,
            },
          ]
        : paidVisible
          ? [
              {
                label: `${person.name}'s modeled benefit in first claim year (${sourceLabel})`,
                value: formatEvidenceUsd(paidAmount),
                year: firstClaimYear,
              },
            ]
          : [
              // Zeroed-by-override filing: amounts cleared; claim facts carry the signal.
              {
                label:
                  `${person.name}'s modeled benefit in first claim year ` +
                  `(claim in force; ${sourceLabel})`,
                value: '$0',
                year: firstClaimYear,
              },
            ]

      const claimAgeLabel = formatEvidenceAge(claimMonths)
      // Annual ledger ages are whole years; configured months are evidence-only.
      // Use the dual-age rationale when the first payable year is not the claim-age year.
      const agesAlign = ageAtFirstPayableYear === income.claimAge.years
      const rationale = agesAlign
        ? `The model starts ${person.name}'s Social Security at age ${claimAgeLabel} in ${firstClaimYear}. ` +
          'The modeled benefit amount depends on the claim age; confirm it against the Social Security analysis before filing.'
        : `The model uses a configured claim age of ${claimAgeLabel} for ${person.name}, with the first modeled payable year ${firstClaimYear} ` +
          `(attained age ${ageAtFirstPayableYear}). The modeled benefit amount depends on the claim age; confirm it against the Social Security analysis before filing.`

      // Partial-year wording only when the filing actually truncates months in
      // the first payable year (annualSocialSecurityPayableMonths < 12). Pre-horizon filers
      // receiving all 12 months in an auxiliary first-benefit year must not
      // carry the "partial when claim months > 0" qualifier.
      const firstYearPayableMonths = annualSocialSecurityPayableMonths(
        ageAtFirstPayableYear,
        income.claimAge,
      )
      const firstClaimYearLabel =
        firstYearPayableMonths < 12
          ? 'Modeled first claim year (claim in force; partial when claim months > 0)'
          : 'Modeled first claim year (claim in force)'

      selectedCard = {
        id: 'ss-claim-milestone',
        category: 'social-security',
        title: `${person.name}'s Social Security claim is imminent`,
        rationale,
        impact: {
          qualitative: 'The modeled benefit amount depends on the claim age; review it in the Social Security analysis before filing.',
        },
        exact: false,
        confidence: 'high',
        severity: yearsToClaim <= 1 ? 'attention' : 'info',
        evidence: [
          { label: `${person.name}'s modeled claim age (configured filing age)`, value: claimAgeLabel },
          {
            label: `${person.name}'s attained age in first payable year`,
            value: String(ageAtFirstPayableYear),
            year: firstClaimYear,
          },
          ...(fullyWithheld
            ? []
            : [
                {
                  label: `Age at projection start (${firstProjectionYear.year})`,
                  value: String(projectedPerson.ageAttained),
                  year: firstProjectionYear.year,
                },
              ]),
          {
            label: firstClaimYearLabel,
            value: String(firstClaimYear),
            year: firstClaimYear,
          },
          ...benefitEvidence,
        ],
        plannerRoute: 'social-security-analysis',
        action: { kind: 'advisory' },
      }
      smallestYearsToClaim = yearsToClaim
    }

    return selectedCard
  },
}
