/**
 * Pure planner for the annual contribution and employer-match phase.
 *
 * The helper never mutates caller balances, basis pools, warnings, or runtime
 * journals. It returns one ordered operation stream; `simulatePlan` remains the
 * owner of those mutations and applies each operation at its original site.
 */
import type { Account } from '../../model/plan.js'
import type { ParameterPack } from '../../params/types.js'
import {
  acceptsContributions,
  isAggregatedIra,
} from '../../strategies/accountEligibility.js'
import { addCalendarMonths } from '../../actions/civilDate.js'
import {
  employerMatchElectiveBase,
  indexRothCatchUpWageThreshold,
  type EmployerElectiveRequest,
} from '../employerRothCatchUp.js'
import {
  allocateOwnerEmployerElectivesAcrossPlans,
  type EmployerElectiveAllocationWithPrior,
} from './ownerEmployerElectiveAllocation.js'
import type {
  RecordedContribution,
  RecordedEmployerMatch,
} from '../annualCashFlowYearSites.js'
import type {
  SimulatorAnnualRetirementRuntimeOccurrence,
} from '../annualRetirementRuntimeJournal.js'
import type {
  ProjectedFilingStatus,
  SimulatorRetirementRuntimeApplication,
} from '../types.js'
import { ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS } from '../moneyTolerance.js'
import {
  rothIraMinimumBaseForLimit,
  rothIraPhasedOutLimit,
  type RothIraIncomeLimitYear,
} from '../rothIraIncomeLimit.js'

type ContributionAccount = Extract<Account, {
  type: 'cash' | 'taxable' | 'equityComp' | 'traditional' | 'roth' | 'hsa'
}>

type RuntimeApplicationWithoutOrdinal =
  SimulatorRetirementRuntimeApplication extends infer Application
    ? Application extends SimulatorRetirementRuntimeApplication
      ? Omit<Application, 'mutationOrdinal'>
      : never
    : never

export interface AnnualContributionBalanceView {
  readonly account: ContributionAccount
  readonly balance: number
  readonly costBasis: number
}

export interface AnnualContributionOwnerState {
  readonly alive: boolean
  readonly ageAttained: number
}

/**
 * Verified same-year elective history for one (owner, employerPlanId) group.
 * Matches `EmployerPriorElectiveContributions` on the elective-deferral leaf.
 */
export type AnnualEmployerPriorElectiveContributions =
  | { readonly status: 'unknown' }
  | {
      readonly status: 'known'
      readonly designatedRothElectiveDeferrals: number
      readonly totalElectiveDeferrals: number
      readonly asOfDate: string
    }

/**
 * The IRC 223(b)(2) base limits the year's HSA contributions are held to, with
 * the scale to apply to them. They come from `params/hsaLimitYears.ts`, not the
 * pack: the IRS publishes them each May, so a year can have its own published
 * limits (read at a `growth` of exactly 1) while its income-tax figures are
 * still projected, and a later year grows them from the latest published year.
 */
export interface AnnualHsaBaseLimits {
  /** IRC 223(b)(2)(A), self-only coverage, in that published year's dollars. */
  readonly selfOnly: number
  /** IRC 223(b)(2)(B), family coverage, in that published year's dollars. */
  readonly family: number
  /** Cumulative plan inflation from the published year to this year; 1 for a published year. */
  readonly growth: number
}

export interface AnnualContributionsAndEmployerMatchInput {
  readonly balances: readonly AnnualContributionBalanceView[]
  readonly year: number
  readonly startYear: number
  readonly inflFactor: number
  readonly limitGrowth: number
  /** The HSA base limits and their scale; the age-55 catch-up stays in `pack`. */
  readonly hsaLimits: AnnualHsaBaseLimits
  readonly filingStatus: ProjectedFilingStatus
  readonly aliveCount: number
  readonly peopleCount: number
  readonly primaryPersonId: string
  readonly wagesByPerson: ReadonlyMap<string, number>
  readonly resolveOwnerState: (ownerPersonId: string) => AnnualContributionOwnerState
  readonly resolveOwnerBirthYear: (ownerPersonId: string) => number
  readonly resolveOwnerDob: (ownerPersonId: string) => string | null
  readonly resolveRothPoolKey: (
    account: Extract<Account, { type: 'roth' }>,
  ) => string
  readonly runtimeOccurrenceKey: (
    kind: SimulatorAnnualRetirementRuntimeOccurrence['kind'],
    ...binding: readonly unknown[]
  ) => string
  readonly iraHouseholdCompensationKey: string
  readonly indexWithStatutoryRounding: (
    base: number,
    growth: number,
  ) => number
  readonly pack: ParameterPack
  /**
   * Optional prior elective history keyed by `${ownerPersonId}\0${employerPlanId}`.
   * Accounts without `employerPlanId` keep the owner-wide legacy path.
   */
  readonly employerPriorElectiveByPlanKey?: ReadonlyMap<
    string,
    AnnualEmployerPriorElectiveContributions
  >
  /**
   * IRC 408A(c)(3) facts for the year: the modified AGI the Roth IRA limit is
   * measured on, the applicable dollar amount and the band. Null applies no
   * income phase-out (a unit test of the other limits).
   */
  readonly rothIraIncomeLimit: RothIraIncomeLimitYear | null
}

export interface AnnualContributionWarningOperation {
  readonly kind: 'warning'
  readonly message: string
}

export interface AnnualContributionCreditOperation {
  readonly kind: 'contribution'
  /** Index into the caller's balance array; account ids may collide. */
  readonly balanceIndex: number
  /** Exact positional account supplied by the caller; duplicate ids are valid. */
  readonly sourceAccount: ContributionAccount
  readonly balanceBefore: number
  readonly balanceAfter: number
  readonly costBasisBefore: number
  readonly costBasisAfter: number
  readonly credited: number
  readonly retirementOccurrence:
    Readonly<SimulatorAnnualRetirementRuntimeOccurrence> | null
  readonly retirementApplication:
    Readonly<RuntimeApplicationWithoutOrdinal> | null
  readonly rothContributionPoolKey: string | null
  readonly rothContributionBasisDelta: number
  readonly qcdSection219OwnerPersonId: string | null
  readonly qcdSection219Amount: number
  readonly record: Readonly<RecordedContribution>
}

export interface AnnualEmployerMatchOperation {
  readonly kind: 'employerMatch'
  /** Index into the caller's balance array; account ids may collide. */
  readonly balanceIndex: number
  /** Exact positional account supplied by the caller; duplicate ids are valid. */
  readonly sourceAccount: ContributionAccount
  readonly balanceBefore: number
  readonly balanceAfter: number
  readonly retirementOccurrence:
    Readonly<SimulatorAnnualRetirementRuntimeOccurrence> | null
  readonly record: Readonly<RecordedEmployerMatch>
}

export type AnnualContributionAndMatchOperation =
  | AnnualContributionWarningOperation
  | AnnualContributionCreditOperation
  | AnnualEmployerMatchOperation

export type AnnualContributionAndMatchOperationIdentity =
  | Readonly<{ kind: 'warning' }>
  | Readonly<{
      kind: 'contribution' | 'employerMatch'
      balanceIndex: number
    }>

export interface AnnualContributionsAndEmployerMatchTotals {
  readonly contributions: number
  readonly ownedNonRothIraContributions: number
  readonly employerMatch: number
  readonly preTaxContributions: number
  readonly traditionalInflow: number
  readonly otherInflow: number
  readonly taxableInflow: number
}

/**
 * One owner's IRC 408A(c)(3) facts for the year, for an owner with a Roth IRA
 * contribution request, for the check on the year's own modified AGI once the
 * year settles.
 */
export interface AnnualRothIraOwner {
  readonly ownerPersonId: string
  /**
   * The 408A(c)(2)(A) amount the income limit reduces, once every contribution
   * of the year is placed: the section 219 dollar limit with any catch-up,
   * held to the owner's compensation (219(b)(1)), or for a strictly
   * lesser-earning spouse to the combined compensation less the other
   * spouse's IRA contributions (219(c)).
   */
  readonly base: number
  /** The owner's Roth IRA contributions credited this year. */
  readonly credited: number
  /** Whether the income limit, on the stand-in modified AGI, cut a request. */
  readonly cut: boolean
}

export interface AnnualContributionsAndEmployerMatchResult {
  readonly operations: readonly AnnualContributionAndMatchOperation[]
  /**
   * Identity channel emitted with the operation stream. The caller reconciles
   * it with both the stream and the independently planned expectation below.
   */
  readonly operationIdentities:
    readonly AnnualContributionAndMatchOperationIdentity[]
  /**
   * Expected operation order derived at the planning decision sites rather
   * than from `emit`. Keeping this witness separate means a coordinated
   * omission or insertion in the emitted stream still fails closed.
   */
  readonly expectedOperationIdentities:
    readonly AnnualContributionAndMatchOperationIdentity[]
  /**
   * Physical contribution rows derived from request eligibility before the
   * operation loop. This does not repeat limit or dollar arithmetic.
   */
  readonly expectedContributionBalanceIndices: readonly number[]
  readonly totals: Readonly<AnnualContributionsAndEmployerMatchTotals>
  readonly employerAllocationByOwner:
    ReadonlyMap<string, Readonly<EmployerElectiveAllocationWithPrior>>
  /**
   * Per (owner, employerPlanId) allocation. Match basis and Roth catch-up
   * destinations must read this map — never a cross-plan owner merge.
   */
  readonly employerAllocationByGroupKey:
    ReadonlyMap<string, Readonly<EmployerElectiveAllocationWithPrior>>
  /** Owners with a Roth IRA request, in the order their first one was placed. */
  readonly rothIraOwners: readonly Readonly<AnnualRothIraOwner>[]
}

const CONTRIBUTION_LIMIT_WARNING =
  'Some contributions were reduced to stay within IRS annual limits.'

function isEmployerPlanAccount(account: Account): account is Extract<
  Account,
  { type: 'traditional' | 'roth' }
> & { readonly kind: 'employer' } {
  return (account.type === 'traditional' || account.type === 'roth') &&
    account.kind === 'employer'
}

export function annualContributionsAndEmployerMatch(
  input: AnnualContributionsAndEmployerMatchInput,
): AnnualContributionsAndEmployerMatchResult {
  const operations: AnnualContributionAndMatchOperation[] = []
  const operationIdentities: AnnualContributionAndMatchOperationIdentity[] = []
  const expectedOperationIdentities:
    AnnualContributionAndMatchOperationIdentity[] = []
  const emit = (operation: AnnualContributionAndMatchOperation): void => {
    operationIdentities.push(
      operation.kind === 'warning'
        ? { kind: operation.kind }
        : {
            kind: operation.kind,
            balanceIndex: operation.balanceIndex,
          },
    )
    operations.push(operation)
  }
  const shadowBalances = input.balances.map((state) => state.balance)
  const shadowCostBases = input.balances.map((state) => state.costBasis)
  let contributions = 0
  let ownedNonRothIraContributions = 0
  let employerMatch = 0
  let preTaxContributions = 0
  let traditionalInflow = 0
  let otherInflow = 0
  let taxableInflow = 0
  const groupUsed = new Map<string, number>()
  /** §415(c) annual additions keyed by employer-plan group, not owner-wide §402(g). */
  const addition415cUsed = new Map<string, number>()
  const iraCompensationIsShared = // IRC 219(b)(1)/(c): share compensation only for living MFJ spouses.
    input.filingStatus === 'marriedFilingJointly' && input.aliveCount === 2
  const iraCompensationRemaining = new Map<string, number>()
  /** Each owner's Roth IRA contributions so far this year (408A(c)(3) is an aggregate ceiling). */
  const rothIraUsedByOwner = new Map<string, number>()
  /**
   * Each owner with a Roth IRA request: the section 219 dollar limit the
   * owner's 408A(c)(2)(A) amount is held to, the compensation pool it draws
   * on, whether 219(c) measures it from the other spouse's compensation, and
   * whether the income limit cut a request.
   */
  const rothIraOwnerFacts = new Map<string, {
    readonly limit: number
    /** The compensation pool's key. */
    readonly pool: string
    /** 219(c) applies: the owner is the strictly lesser-earning spouse. */
    readonly lesser: boolean
    cut: boolean
  }>()
  /**
   * The owner's 408A(c)(2)(A) amount as the year stands. 219(b)(1) holds it to
   * the owner's own compensation, which `limit` already carries for an
   * equal or greater earner sharing the household pool; a strictly lesser
   * earner (219(c)) and an owner with a pool of their own read the pool left
   * plus the owner's own IRA contributions, that is, the compensation before
   * the owner's own contributions.
   */
  const section408AC2AAmount = (
    ownerId: string,
    facts: { readonly limit: number; readonly pool: string; readonly lesser: boolean },
  ): number => {
    if (iraCompensationIsShared && !facts.lesser) return facts.limit
    return Math.min(
      facts.limit,
      (iraCompensationRemaining.get(facts.pool) ?? 0) +
        (groupUsed.get(`${ownerId}:ira`) ?? 0),
    )
  }
  const employerPlanScopeKey = (
    ownerId: string,
    account: ContributionAccount,
  ): string => {
    if (
      (account.type === 'traditional' || account.type === 'roth') &&
      account.kind === 'employer' &&
      'employerPlanId' in account &&
      typeof account.employerPlanId === 'string'
    ) {
      return `${ownerId}\0${account.employerPlanId}`
    }
    return `${ownerId}:employer`
  }
  if (iraCompensationIsShared) {
    let combined = 0
    for (const wages of input.wagesByPerson.values()) combined += wages
    iraCompensationRemaining.set(input.iraHouseholdCompensationKey, combined)
  } else {
    for (const [personId, wages] of input.wagesByPerson) {
      iraCompensationRemaining.set(personId, wages)
    }
  }
  // IRC 414(v)(2): ordinary 50+ uses limitGrowth; 60-63 indexes the greater-of output with statutory rounding.
  const employerCatchUpForAge = (age: number): number =>
    age >= 60 && age <= 63
      ? input.indexWithStatutoryRounding(
          input.pack.contributionLimits.superCatchUp60to63,
          input.limitGrowth,
        )
      : age >= 50
        ? input.pack.contributionLimits.catchUp50 * input.limitGrowth
        : 0

  // A zero-scheduled Roth employer row must enter 414(v)(7) so redirected catch-up has a Roth destination.
  // Contribution rows stay positional when public ids collide; never key a request by id.
  const desiredByBalanceIndex = new Map<number, number>()
  const employerRowKey = (balanceIndex: number): string => String(balanceIndex)
  // The household's wages this year (a joint account's wage test).
  let householdWages = 0
  for (const wages of input.wagesByPerson.values()) householdWages += Math.max(0, wages)
  for (const [balanceIndex, state] of input.balances.entries()) {
    const account = state.account
    const hasSchedule = 'contributionSchedule' in account &&
      account.contributionSchedule && account.contributionSchedule.length > 0
    if (
      account.annualContribution <= 0 &&
      !hasSchedule &&
      !isEmployerPlanAccount(account)
    ) continue
    if (!acceptsContributions(account)) continue
    // A jointly owned account (no owner) belongs to the household, not to
    // whoever is listed first (decision D-PEOPLE-ORDER, rule R3): it takes
    // contributions while anyone is alive, its plain annual contribution while
    // the household has wages, and its schedule by the age of the person it
    // names (`contributionScheduleAgeOf`; in a one-person plan, that person).
    const joint = account.ownerPersonId === null
    const ownerId = account.ownerPersonId ??
      ('contributionScheduleAgeOf' in account ? account.contributionScheduleAgeOf : undefined) ??
      input.primaryPersonId
    const ownerState = input.resolveOwnerState(ownerId)
    if (joint ? input.aliveCount <= 0 : !ownerState.alive) continue

    let desired = 0
    if (hasSchedule) {
      const ownerBirthYear = input.resolveOwnerBirthYear(ownerId)
      const ownerAgeAtStartYear = input.startYear - ownerBirthYear
      for (const phase of account.contributionSchedule!) {
        const fromAge = phase.fromAge ?? 0
        const toAge = phase.toAge ?? 120
        const age = ownerState.ageAttained
        if (age >= fromAge && age <= toAge) {
          const phaseStartYear = phase.fromAge !== null
            ? input.startYear + (phase.fromAge - ownerAgeAtStartYear)
            : input.startYear
          const yearsElapsed = Math.max(0, input.year - phaseStartYear)
          desired += phase.annualAmount *
            Math.pow(1 + phase.escalationPct / 100, yearsElapsed) *
            input.inflFactor
        }
      }
      if (
        isEmployerPlanAccount(account) &&
        (input.wagesByPerson.get(ownerId) ?? 0) <= 0
      ) {
        desired = 0
      }
    } else if (joint ? householdWages <= 0 : (input.wagesByPerson.get(ownerId) ?? 0) <= 0) {
      desired = 0
    } else {
      desired = account.annualContribution * input.inflFactor
    }
    desiredByBalanceIndex.set(balanceIndex, desired)
  }
  const expectedContributionBalanceIndices = input.balances.flatMap(
    (state, balanceIndex) => {
      if (!desiredByBalanceIndex.has(balanceIndex)) return []
      const desired = desiredByBalanceIndex.get(balanceIndex) ?? 0
      return desired > 0 || isEmployerPlanAccount(state.account)
        ? [balanceIndex]
        : []
    },
  )

  /**
   * Group key: owner-wide legacy (`${ownerId}`) or explicit plan group
   * (`${ownerId}\0${employerPlanId}`). Explicit ids never mix with legacy.
   */
  const employerRequestsByGroup =
    new Map<string, {
      ownerId: string
      employerPlanId: string | null
      requests: EmployerElectiveRequest[]
    }>()
  const employeeLandedByEmployerRowKey = new Map<string, number>()
  const employerGroupKeyByRowKey = new Map<string, string>()
  for (const [balanceIndex, state] of input.balances.entries()) {
    const account = state.account
    if (
      !isEmployerPlanAccount(account) ||
      !desiredByBalanceIndex.has(balanceIndex)
    ) continue
    const ownerId = account.ownerPersonId ?? input.primaryPersonId
    const employerPlanId =
      'employerPlanId' in account && typeof account.employerPlanId === 'string'
        ? account.employerPlanId
        : null
    const groupKey =
      employerPlanId === null ? ownerId : `${ownerId}\0${employerPlanId}`
    const rowKey = employerRowKey(balanceIndex)
    employerGroupKeyByRowKey.set(rowKey, groupKey)
    const group = employerRequestsByGroup.get(groupKey) ?? {
      ownerId,
      employerPlanId,
      requests: [],
    }
    group.requests.push({
      accountId: rowKey,
      type: account.type,
      desired: desiredByBalanceIndex.get(balanceIndex) ?? 0,
      priorCalendarYearFicaWages: account.priorCalendarYearFicaWages ?? 0,
    })
    employerRequestsByGroup.set(groupKey, group)
  }

  // One shared owner annual §402(g)/§414(v) budget; per-plan Roth destinations.
  const ownerCatchUpLimitByOwner = new Map<string, number>()
  for (const group of employerRequestsByGroup.values()) {
    if (ownerCatchUpLimitByOwner.has(group.ownerId)) continue
    const age = input.resolveOwnerState(group.ownerId).ageAttained
    ownerCatchUpLimitByOwner.set(group.ownerId, employerCatchUpForAge(age))
  }
  const ownerWideGroups = [...employerRequestsByGroup.entries()].map(
    ([groupKey, group]) => {
      // Explicit employerPlanId with no history row is unknown, not known-zero.
      // Omitted priorContributions remains only for the ungrouped legacy path.
      let prior: AnnualEmployerPriorElectiveContributions | undefined
      if (group.employerPlanId !== null) {
        prior =
          input.employerPriorElectiveByPlanKey?.get(groupKey) ??
          { status: 'unknown' }
      }
      return {
        groupKey,
        ownerId: group.ownerId,
        employerPlanId: group.employerPlanId,
        requests: group.requests,
        prior,
      }
    },
  )
  // Catch-up limit is per owner (age); when owners differ, allocate each owner's
  // groups with that owner's catch-up. Base/wage threshold are household-year
  // constants from the pack.
  const employerAllocated = new Map<string, number>()
  const employerAllocationByOwner =
    new Map<string, EmployerElectiveAllocationWithPrior>()
  const employerAllocationByGroupKey =
    new Map<string, EmployerElectiveAllocationWithPrior>()
  const owners = [...new Set(ownerWideGroups.map((group) => group.ownerId))].sort()
  for (const ownerId of owners) {
    const ownerGroups = ownerWideGroups.filter((group) => group.ownerId === ownerId)
    const allocated = allocateOwnerEmployerElectivesAcrossPlans({
      groups: ownerGroups,
      contributionYear: input.year,
      baseLimit: input.pack.contributionLimits.employee401k * input.limitGrowth,
      catchUpLimit: ownerCatchUpLimitByOwner.get(ownerId) ?? 0,
      wageThreshold: indexRothCatchUpWageThreshold(
        input.pack.contributionLimits.rothCatchUpWageThreshold,
        input.limitGrowth,
      ),
      compensationByOwner: input.wagesByPerson,
    })
    for (const [groupKey, allocation] of allocated.allocationByGroupKey) {
      employerAllocationByGroupKey.set(groupKey, allocation)
    }
    for (const [accountId, amount] of allocated.allocatedByAccountId) {
      employerAllocated.set(accountId, amount)
    }
    for (const [mergedOwnerId, allocation] of allocated.allocationByOwner) {
      employerAllocationByOwner.set(mergedOwnerId, allocation)
    }
  }

  for (
    let balanceIndex = 0;
    balanceIndex < input.balances.length;
    balanceIndex++
  ) {
    const state = input.balances[balanceIndex]!
    const account = state.account
    if (!desiredByBalanceIndex.has(balanceIndex)) continue
    const ownerId = account.ownerPersonId ?? input.primaryPersonId
    const ownerState = input.resolveOwnerState(ownerId)
    const desired = desiredByBalanceIndex.get(balanceIndex) ?? 0
    const isEmployerAccount = isEmployerPlanAccount(account)
    const rowKey = employerRowKey(balanceIndex)
    if (desired <= 0 && !isEmployerAccount) continue

    let allowed = desired
    let groupKey: string | null = null
    let compensationKey: string | null = null
    let section219c = false
    let limit = Infinity
    const age = ownerState.ageAttained
    if (isEmployerAccount) {
      groupKey = `${ownerId}:employer`
      allowed = employerAllocated.get(rowKey) ?? 0
    } else if (
      (account.type === 'traditional' || account.type === 'roth') &&
      account.kind === 'ira'
    ) {
      groupKey = `${ownerId}:ira` // IRC 408A(c)(2): traditional and Roth share the owner's limit.
      const catchUp = age >= 50 ? input.pack.contributionLimits.iraCatchUp50 : 0
      limit = (input.pack.contributionLimits.ira + catchUp) * input.limitGrowth
      compensationKey = iraCompensationIsShared
        ? input.iraHouseholdCompensationKey
        : ownerId
      if (iraCompensationIsShared) {
        const ownerCompensation = input.wagesByPerson.get(ownerId) ?? 0
        let spouseCompensation = 0
        for (const [personId, wages] of input.wagesByPerson) {
          if (personId !== ownerId) spouseCompensation += wages
        }
        // IRC 219(c)(2)(B): section (c) applies only when own compensation is strictly less.
        if (ownerCompensation >= spouseCompensation) {
          limit = Math.min(limit, ownerCompensation)
        } else {
          section219c = true
        }
      }
    } else if (account.type === 'hsa') { // IRC 223(b)(5) divides one family base but not either spouse's whole (b)(3) catch-up; 223(g)(1) indexes only the base.
      groupKey = `${ownerId}:hsa`
      const hasFamilyCoverage = input.peopleCount === 2
      const dividesFamilyLimit = hasFamilyCoverage &&
        input.filingStatus === 'marriedFilingJointly' && input.aliveCount === 2
      const base = hasFamilyCoverage
        ? input.hsaLimits.family /
          (dividesFamilyLimit ? 2 : 1)
        : input.hsaLimits.selfOnly
      const catchUp = age >= 55
        ? input.pack.contributionLimits.hsaCatchUp55
        : 0
      limit = base * input.hsaLimits.growth + catchUp
    }
    if (groupKey !== null && !isEmployerAccount) {
      const used = groupUsed.get(groupKey) ?? 0
      allowed = Math.max(0, Math.min(desired, limit - used))
      // IRC 408A(c)(3)(A): the owner's Roth IRA contributions are also held to
      // the 408A(c)(2)(A) amount phased out by modified AGI (see
      // section408AC2AAmount). Over the limit, the contribution is cut, not
      // charged the 4973 excise (decision D-ROTH-OVER-LIMIT-CUT-DOWN).
      if (account.type === 'roth' && compensationKey !== null) {
        const facts = rothIraOwnerFacts.get(ownerId) ?? {
          limit,
          pool: compensationKey,
          lesser: section219c,
          cut: false,
        }
        rothIraOwnerFacts.set(ownerId, facts)
        if (input.rothIraIncomeLimit !== null) {
          const phasedOut = rothIraPhasedOutLimit(
            section408AC2AAmount(ownerId, facts),
            input.rothIraIncomeLimit,
          )
          const rothUsed = rothIraUsedByOwner.get(ownerId) ?? 0
          const incomeLimited = Math.max(0, Math.min(allowed, phasedOut - rothUsed))
          if (incomeLimited < allowed - ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS) {
            facts.cut = true
          }
          allowed = incomeLimited
        }
      }
    }
    // IRC 415(c)(1)-(2) charges non-catch-up deferrals first; 414(v)(3)(A) excludes catch-up from the lesser-of-dollar-or-pay cap.
    const section415cKey = employerPlanScopeKey(ownerId, account)
    const used415c = addition415cUsed.get(section415cKey) ?? 0
    let countableEmployee = 0
    if (isEmployerAccount) {
      const catchUp = employerAllocationByOwner.get(ownerId)
        ?.catchUpByAccount.get(rowKey) ?? 0
      const countable = Math.max(0, allowed - catchUp)
      const limit415c = Math.min(
        input.pack.contributionLimits.section415cLimit * input.limitGrowth,
        input.wagesByPerson.get(ownerId) ?? 0,
      )
      countableEmployee = Math.max(
        0,
        Math.min(countable, limit415c - used415c),
      )
      allowed = countableEmployee + catchUp
    }

    if (groupKey !== null) {
      if (compensationKey !== null) {
        const compensation = iraCompensationRemaining.get(compensationKey) ?? 0
        allowed = Math.max(0, Math.min(allowed, compensation))
        // IRC 219(c)(1)(B) with 408A(c)(3)(A): a contribution of the greater
        // earner shrinks the lesser-earning spouse's compensation, and so the
        // 408A(c)(2)(A) amount that spouse's income limit reduces. Earlier
        // requests come first, as for every scarce IRA room here: this one is
        // the largest amount up to `allowed` that leaves an amount whose limit
        // still covers the Roth IRA contributions already credited to that
        // spouse. The limit is a saw-tooth in the amount, so the smallest
        // amount that is enough is searched from the lowest one this
        // contribution could leave, not from zero: an amount above that one
        // need not be enough.
        if (input.rothIraIncomeLimit !== null) {
          for (const [otherId, facts] of rothIraOwnerFacts) {
            if (otherId === ownerId || !facts.lesser || facts.pool !== compensationKey) continue
            const otherRoth = rothIraUsedByOwner.get(otherId) ?? 0
            if (otherRoth <= 0) continue
            // The other spouse's (2)(A) amount is min(limit, before - x) after
            // x of this contribution (see section408AC2AAmount).
            const before = compensation + (groupUsed.get(`${otherId}:ira`) ?? 0)
            const lowest = before - allowed
            if (lowest >= facts.limit) continue
            // An amount at or above `limit` is held to `limit`. `before` only
            // falls during the year, so if it is at least `limit` now, every
            // Roth IRA contribution of that spouse so far was credited against
            // `limit` itself, which therefore covers them; if it is below,
            // `before - limit` allows nothing.
            const enough = Math.min(
              facts.limit,
              rothIraMinimumBaseForLimit(otherRoth, input.rothIraIncomeLimit, Math.max(0, lowest)),
            )
            allowed = Math.max(0, Math.min(allowed, before - enough))
          }
        }
        iraCompensationRemaining.set(compensationKey, compensation - allowed)
      }
      if (
        !isEmployerAccount &&
        allowed < desired - ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS
      ) {
        expectedOperationIdentities.push({ kind: 'warning' })
        emit({ kind: 'warning', message: CONTRIBUTION_LIMIT_WARNING })
      }
      groupUsed.set(groupKey, (groupUsed.get(groupKey) ?? 0) + allowed)
      if (account.type === 'roth' && compensationKey !== null) {
        rothIraUsedByOwner.set(
          ownerId,
          (rothIraUsedByOwner.get(ownerId) ?? 0) + allowed,
        )
      }
    }

    const planGroupKey = employerGroupKeyByRowKey.get(rowKey)
    const catchUpAllocation = planGroupKey === undefined
      ? undefined
      : employerAllocationByGroupKey.get(planGroupKey)
    const redirectedFromHere = catchUpAllocation
      ?.redirectedCatchUpBySource.get(rowKey) ?? 0
    const redirectedOntoHere = catchUpAllocation !== undefined &&
      catchUpAllocation.catchUpRothAccountId === rowKey
      ? [...catchUpAllocation.redirectedCatchUpBySource.values()].reduce(
          (sum, amount) => sum + amount,
          0,
        )
      : 0
    const postRoutingRequested =
      Math.max(0, desired - redirectedFromHere) + redirectedOntoHere
    const contributionOwnerPersonId = 'ownerPersonId' in account
      ? account.ownerPersonId ?? null
      : null
    const record: RecordedContribution = {
      destinationAccountId: account.id,
      ownerPersonId: contributionOwnerPersonId,
      requested: postRoutingRequested,
      credited: allowed <= 0 ? 0 : allowed,
    }
    const balanceBefore = shadowBalances[balanceIndex]!
    const costBasisBefore = shadowCostBases[balanceIndex]!
    expectedOperationIdentities.push({ kind: 'contribution', balanceIndex })
    if (allowed <= 0) {
      emit({
        kind: 'contribution',
        balanceIndex,
        sourceAccount: account,
        balanceBefore,
        balanceAfter: balanceBefore,
        costBasisBefore,
        costBasisAfter: costBasisBefore,
        credited: 0,
        retirementOccurrence: null,
        retirementApplication: null,
        rothContributionPoolKey: null,
        rothContributionBasisDelta: 0,
        qcdSection219OwnerPersonId: null,
        qcdSection219Amount: 0,
        record,
      })
      continue
    }

    if (isEmployerAccount) {
      addition415cUsed.set(section415cKey, used415c + countableEmployee)
    }
    const balanceAfter = balanceBefore + allowed
    shadowBalances[balanceIndex] = balanceAfter
    const contributionKind = account.type === 'traditional'
      ? account.kind === 'employer'
        ? 'employerPlanEmployeeContribution' as const
        : 'ownedIraContribution' as const
      : null
    const producerOccurrenceKey = contributionKind === null
      ? null
      : input.runtimeOccurrenceKey(
          contributionKind,
          account.id,
          balanceIndex,
        )
    const retirementOccurrence = contributionKind === null
      ? null
      : {
          producerOccurrenceKey: producerOccurrenceKey!,
          kind: contributionKind,
          grossAmountPlanDollars: allowed,
          ownerPersonId: account.type === 'traditional'
            ? account.ownerPersonId
            : null,
          sourceAccountId: account.id,
          executionDate: null,
          executionSequence: null,
          movementAuthorityId: null,
        } satisfies SimulatorAnnualRetirementRuntimeOccurrence
    const retirementApplication =
      contributionKind !== null && isAggregatedIra(account)
        ? {
            applicationKind: 'credit' as const,
            producerOccurrenceKey: producerOccurrenceKey!,
            simulatorPhase: 'employeeContribution' as const,
            ownerPersonId: account.ownerPersonId,
            sourceAccountId: account.id,
            balanceIndex,
            sourceBalanceBeforePlanDollars: balanceBefore,
            creditedAmountPlanDollars: allowed,
            sourceBalanceAfterPlanDollars: balanceAfter,
          }
        : null
    let costBasisAfter = costBasisBefore
    if (account.type === 'taxable' || account.type === 'equityComp') {
      costBasisAfter += allowed
      shadowCostBases[balanceIndex] = costBasisAfter
    }
    const rothContributionPoolKey = account.type === 'roth'
      ? input.resolveRothPoolKey(account)
      : null
    let qcdSection219OwnerPersonId: string | null = null
    let qcdSection219Amount = 0
    contributions += allowed
    if (isAggregatedIra(account)) ownedNonRothIraContributions += allowed
    if (account.type === 'traditional' && account.kind === 'ira') {
      const ownerDob = input.resolveOwnerDob(ownerId)
      const thresholdDate = ownerDob === null
        ? null
        : addCalendarMonths(ownerDob, 846)
      const thresholdYear = thresholdDate === null
        ? null
        : Number(thresholdDate.slice(0, 4))
      if (thresholdYear !== null && input.year >= thresholdYear) {
        qcdSection219OwnerPersonId = ownerId
        qcdSection219Amount = allowed
      }
    }
    if (account.type === 'traditional' || account.type === 'hsa') {
      preTaxContributions += allowed
    }
    if (account.type === 'traditional') traditionalInflow += allowed
    else otherInflow += allowed
    if (account.type === 'taxable' || account.type === 'equityComp') {
      taxableInflow += allowed
    }
    if (isEmployerAccount) {
      employeeLandedByEmployerRowKey.set(rowKey, allowed)
    }
    emit({
      kind: 'contribution',
      balanceIndex,
      sourceAccount: account,
      balanceBefore,
      balanceAfter,
      costBasisBefore,
      costBasisAfter,
      credited: allowed,
      retirementOccurrence,
      retirementApplication,
      rothContributionPoolKey,
      rothContributionBasisDelta: account.type === 'roth' ? allowed : 0,
      qcdSection219OwnerPersonId,
      qcdSection219Amount,
      record,
    })
  }

  for (const [, group] of employerRequestsByGroup) {
    let desiredTotal = 0
    let landedTotal = 0
    for (const request of group.requests) {
      desiredTotal += request.desired
      landedTotal += employeeLandedByEmployerRowKey.get(request.accountId) ?? 0
    }
    if (
      landedTotal <
      desiredTotal - ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS
    ) {
      expectedOperationIdentities.push({ kind: 'warning' })
      emit({ kind: 'warning', message: CONTRIBUTION_LIMIT_WARNING })
    }
  }
  // Employer match lands after deferrals and consumes only the remaining IRC 415(c) room.
  for (
    let balanceIndex = 0;
    balanceIndex < input.balances.length;
    balanceIndex++
  ) {
    const state = input.balances[balanceIndex]!
    const account = state.account
    if (
      !isEmployerPlanAccount(account) ||
      !desiredByBalanceIndex.has(balanceIndex)
    ) continue
    if (!account.employerMatch) continue
    const ownerId = account.ownerPersonId ?? input.primaryPersonId
    const rowKey = employerRowKey(balanceIndex)
    const matchInfo = account.employerMatch
    const ownerWages = input.wagesByPerson.get(ownerId) ?? 0
    if (ownerWages <= 0) continue
    const planGroupKey = employerGroupKeyByRowKey.get(rowKey)
    const allocation = planGroupKey === undefined
      ? undefined
      : employerAllocationByGroupKey.get(planGroupKey)
    const electiveForMatch = allocation === undefined
      ? employeeLandedByEmployerRowKey.get(rowKey) ?? 0
      : employerMatchElectiveBase({
          accountId: rowKey,
          employeeLandedByAccountId: employeeLandedByEmployerRowKey,
          allocatedByAccountId: employerAllocated,
          redirectedCatchUpBySource: allocation.redirectedCatchUpBySource,
          catchUpRothAccountId: allocation.catchUpRothAccountId,
        })
    const planCompensation = account.type === 'traditional' && account.employerPlanType === '457b' ? ownerWages : Math.min(ownerWages, input.pack.contributionLimits.section401a17CompensationLimit * input.limitGrowth) // IRC 401(a)(17) reaches a 401(k)/403(b)-style plan, not a 457(b).
    const baseMatch = Math.min(electiveForMatch, (matchInfo.capPctOfPay / 100) * planCompensation)
    let matchVal = baseMatch * (matchInfo.matchPct / 100)
    const limit415c = Math.min(
      input.pack.contributionLimits.section415cLimit * input.limitGrowth,
      ownerWages,
    )
    const match415cKey = employerPlanScopeKey(ownerId, account)
    const usedSoFar = addition415cUsed.get(match415cKey) ?? 0
    const remaining415cLimit = Math.max(0, limit415c - usedSoFar)
    matchVal = Math.min(matchVal, remaining415cLimit)
    if (matchVal <= 0) continue

    const balanceBefore = shadowBalances[balanceIndex]!
    const balanceAfter = balanceBefore + matchVal
    shadowBalances[balanceIndex] = balanceAfter
    const kind = account.type === 'traditional'
      ? 'employerPlanEmployerMatch' as const
      : null
    const retirementOccurrence = kind === null
      ? null
      : {
          producerOccurrenceKey: input.runtimeOccurrenceKey(
            kind,
            account.id,
            balanceIndex,
          ),
          kind,
          grossAmountPlanDollars: matchVal,
          ownerPersonId: account.ownerPersonId,
          sourceAccountId: account.id,
          executionDate: null,
          executionSequence: null,
          movementAuthorityId: null,
        } satisfies SimulatorAnnualRetirementRuntimeOccurrence
    const record: RecordedEmployerMatch = {
      destinationAccountId: account.id,
      ownerPersonId: account.ownerPersonId ?? null,
      amount: matchVal,
    }
    expectedOperationIdentities.push({ kind: 'employerMatch', balanceIndex })
    emit({
      kind: 'employerMatch',
      balanceIndex,
      sourceAccount: account,
      balanceBefore,
      balanceAfter,
      retirementOccurrence,
      record,
    })
    employerMatch += matchVal
    if (account.type === 'traditional') traditionalInflow += matchVal
    else otherInflow += matchVal
    addition415cUsed.set(match415cKey, usedSoFar + matchVal)
  }

  return {
    operations,
    operationIdentities,
    expectedOperationIdentities,
    expectedContributionBalanceIndices,
    totals: {
      contributions,
      ownedNonRothIraContributions,
      employerMatch,
      preTaxContributions,
      traditionalInflow,
      otherInflow,
      taxableInflow,
    },
    employerAllocationByOwner,
    employerAllocationByGroupKey,
    rothIraOwners: [...rothIraOwnerFacts].map(([ownerPersonId, facts]) => ({
      ownerPersonId,
      base: section408AC2AAmount(ownerPersonId, facts),
      credited: rothIraUsedByOwner.get(ownerPersonId) ?? 0,
      cut: facts.cut,
    })),
  }
}
