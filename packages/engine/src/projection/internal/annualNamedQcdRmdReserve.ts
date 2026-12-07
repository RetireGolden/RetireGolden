/**
 * The named-QCD RMD reserve: how much of each owner's forced cash
 * distribution a same-year named charitable gift satisfies instead.
 *
 * Treas. Reg. 1.408-8(g)(1) takes every IRA distribution into account against
 * section 401(a)(9) "regardless of whether the amount is includible in
 * income", and names a qualified charitable distribution as its example;
 * 1.408-8(b)(3) treats any amount distributed from an owner's IRAs as a
 * required distribution to the extent the owner's aggregate requirement is
 * not yet satisfied; and 1.408-8(e)(1)(i) lets that aggregate requirement be
 * taken from any one or more of the owner's IRAs. So a gift scheduled for the
 * year can carry part of the requirement, and only the balance has to leave
 * as taxable cash. Registered as
 * `treas-reg-1-408-8-g-projection-named-qcd-beyond-rmd`.
 *
 * The forced distributions run at phase rank 3 and the named gift settles at
 * rank 6, so the reserve is decided before the gift exists, by two dry runs
 * of the same pure executor:
 *
 * 1. SIZING. Each reserving owner's owned IRAs are shown with NONE of their
 *    planned forced take moved -- the most cash the reserve could ever hold
 *    back -- and each owner's requirement open by the most the reserve could
 *    hold. Sizing against the reduced take instead would be circular: a gift
 *    whose source the full cash take would empty could never execute in the
 *    sizing run, so it could never earn the reserve that would let it execute.
 *    The reserve per owner is min(the gift dollars that donor's batch
 *    executes, the owner's current-year owned-IRA cash take). The take
 *    excludes an April 1 catch-up of a deferred first-year requirement: the
 *    executor's requirement pool carries only the current year, so the
 *    catch-up stays cash (a disclosed limit: a gift dated before April 1 could
 *    lawfully count toward it). Gift dollars above the reserve remain an
 *    ordinary QCD beyond the requirement. The cut is placed on the gift's own
 *    source accounts first, then on the owner's other owned IRAs in ledger
 *    order -- 1.408-8(e)(1)(i) makes the placement free, and source-first
 *    keeps the source able to fund the gift: with the cut placed that way the
 *    source holds at least the gift the sizing run executed whenever the
 *    reserve is the gift itself, so verification turns only on the gift's
 *    character, not on its capacity.
 * 2. VERIFICATION. The executor again, over exactly the inputs the rank-6 run
 *    will read once the reserve is applied: each source net of its REDUCED
 *    take, each owner's requirement open by exactly the reserve. The reserve
 *    stands only if that run commits and satisfies at least the reserve for
 *    every owner. The executor is deterministic, so the real run, reading the
 *    same inputs, satisfies the same amount; the caller asserts it.
 *
 * What lets verification stand for rank 6 is that nothing between the ranks
 * changes an input the executor reads. It reads the gift sources' balances
 * (non-source balances are filtered out) and, for its pool capacity, the
 * pre-distribution owned-IRA snapshot, which no debit touches. Between the
 * ranks the phase runs, in order: the forced-distribution debit loop (exactly
 * the take the dry runs net out); the election-year owner draws, which debit
 * only accounts that opened the year as beneficiary accounts, never an
 * accepted gift source; the inherited-IRA distributions, on non-aggregated
 * accounts only; the legacy aggregate QCD, which stands down in any year with
 * a named request; and the 72(t) SEPP pass, the one debit that can reach an
 * owned IRA. So a source whose SEPP series pays this year
 * (`seppActiveThisYear`, the same `seppActive` gate that pass applies; an
 * expired election pays nothing and does not count) stands the reserve down.
 * A new debit added between the ranks must join that list or this guard.
 *
 * Where the verification does not hold -- a reserve that would enlarge a
 * gift past what its exclusion allows, so the batch refuses -- or a gift
 * source pays a SEPP distribution this year, the reserve stands down whole and
 * the year is exactly what it was without one: the requirement distributed in
 * cash, any gift beyond it. That is the fail-closed direction; the requirement
 * is never left undistributed.
 *
 * Pure: the caller owns the executor calls and every balance write.
 */
import {
  ledgerCentsToPlanDollars,
  planDollarsToLedgerCents,
  type ExecuteAnnualQcdsResult,
} from '../../actions/index.js'

export interface AnnualNamedQcdRmdReserveAccount {
  readonly accountId: string
  readonly ownerPersonId: string
  /** Owned IRA in this year's owner aggregation (1.408-8(e)(2)(i)). */
  readonly ownedIraThisYear: boolean
  /**
   * True when the account's 72(t) SEPP series pays a distribution this year
   * (`seppActive`); an expired or not-yet-started election is false.
   */
  readonly seppActiveThisYear: boolean
}

export interface AnnualNamedQcdRmdReservableInput {
  /** One row per logical account, in ledger order. */
  readonly accounts: readonly Readonly<AnnualNamedQcdRmdReserveAccount>[]
  /** The planned forced take per logical account, before any reserve. */
  readonly plannedTakeByAccount: ReadonlyMap<string, number>
  /**
   * Per owner, the part of the planned owned-IRA take that pays a prior-year
   * deferred first requirement due April 1 of this year.
   */
  readonly aprilFirstCatchUpByOwner: ReadonlyMap<string, number>
}

export interface AnnualNamedQcdRmdReserveInput extends AnnualNamedQcdRmdReservableInput {
  /** The sizing dry run, or null when no named gift can be sized. */
  readonly sizingRun: Readonly<ExecuteAnnualQcdsResult> | null
}

export interface AnnualNamedQcdRmdReserveResult {
  /** Plan dollars held out of each owner's forced cash distribution. */
  readonly reserveByOwner: ReadonlyMap<string, number>
  /** Plan dollars cut from each logical account's forced take. */
  readonly cutByAccount: ReadonlyMap<string, number>
}

/**
 * The stand-down: no reserve. A fresh value on every call, so no caller can
 * reach another pass's maps through a shared singleton.
 */
export function noNamedQcdRmdReserve(): AnnualNamedQcdRmdReserveResult {
  return Object.freeze({
    reserveByOwner: new Map<string, number>(),
    cutByAccount: new Map<string, number>(),
  })
}

/**
 * Step 1's balance view: each reserving owner's owned IRAs with their whole
 * planned take held back, the most cash the reserve could keep in them.
 */
export function annualNamedQcdRmdSizingCut(
  input: Readonly<AnnualNamedQcdRmdReservableInput>,
  reservableByOwner: ReadonlyMap<string, number>,
): ReadonlyMap<string, number> {
  const cut = new Map<string, number>()
  for (const row of input.accounts) {
    if (!row.ownedIraThisYear || !reservableByOwner.has(row.ownerPersonId)) continue
    const take = Math.max(0, input.plannedTakeByAccount.get(row.accountId) ?? 0)
    if (take > 0) cut.set(row.accountId, take)
  }
  return cut
}

function ownedIrasOf(
  accounts: readonly Readonly<AnnualNamedQcdRmdReserveAccount>[],
  ownerId: string,
): readonly Readonly<AnnualNamedQcdRmdReserveAccount>[] {
  return accounts.filter((row) => row.ownedIraThisYear && row.ownerPersonId === ownerId)
}

/**
 * The most each owner's forced cash take could hold out: the current-year
 * owned-IRA take, less any April 1 catch-up riding on it.
 */
export function annualNamedQcdRmdReservable(
  input: Readonly<AnnualNamedQcdRmdReservableInput>,
): ReadonlyMap<string, number> {
  const reservable = new Map<string, number>()
  const owners = new Set(input.accounts
    .filter((row) => row.ownedIraThisYear)
    .map((row) => row.ownerPersonId))
  for (const ownerId of owners) {
    const take = ownedIrasOf(input.accounts, ownerId).reduce(
      (sum, row) => sum + Math.max(0, input.plannedTakeByAccount.get(row.accountId) ?? 0),
      0,
    )
    const amount = Math.max(0, take - (input.aprilFirstCatchUpByOwner.get(ownerId) ?? 0))
    if (amount > 0) reservable.set(ownerId, amount)
  }
  return reservable
}

/** Step 1: size the reserve from the sizing dry run. */
export function annualNamedQcdRmdReserve(
  input: Readonly<AnnualNamedQcdRmdReserveInput>,
): AnnualNamedQcdRmdReserveResult {
  const run = input.sizingRun
  if (run === null || !run.committed) return noNamedQcdRmdReserve()
  const accountById = new Map(input.accounts.map((row) => [row.accountId, row] as const))
  const sourceIds = new Set(run.evidence
    .filter((entry) => entry.executedAmount > 0)
    .map((entry) => String(entry.sourceAccountId)))
  if ([...sourceIds].some((id) => accountById.get(id)?.seppActiveThisYear !== false)) {
    return noNamedQcdRmdReserve()
  }

  const giftByOwner = new Map<string, number>()
  for (const entry of run.evidence) {
    const ownerId = String(entry.donorPersonId)
    giftByOwner.set(
      ownerId,
      (giftByOwner.get(ownerId) ?? 0) + ledgerCentsToPlanDollars(entry.executedAmount),
    )
  }

  const reservable = annualNamedQcdRmdReservable(input)
  const reserveByOwner = new Map<string, number>()
  const cutByAccount = new Map<string, number>()
  for (const [ownerId, gift] of giftByOwner) {
    const reserve = Math.min(gift, reservable.get(ownerId) ?? 0)
    if (!(reserve > 0)) continue
    const ownedIras = ownedIrasOf(input.accounts, ownerId)
    const ordered = [
      ...ownedIras.filter((row) => sourceIds.has(row.accountId)),
      ...ownedIras.filter((row) => !sourceIds.has(row.accountId)),
    ]
    let remaining = reserve
    for (const row of ordered) {
      if (remaining <= 0) break
      const take = Math.max(0, input.plannedTakeByAccount.get(row.accountId) ?? 0)
      const cut = Math.min(take, remaining)
      if (cut <= 0) continue
      cutByAccount.set(row.accountId, cut)
      remaining -= cut
    }
    // Floating residue only: the owner's takes sum to at least the reserve.
    reserveByOwner.set(ownerId, reserve - Math.max(0, remaining))
  }
  if (reserveByOwner.size === 0) return noNamedQcdRmdReserve()
  return Object.freeze({ reserveByOwner, cutByAccount })
}

/**
 * Exact cents a committed run satisfied for each donor's requirement.
 */
export function annualNamedQcdRmdSatisfiedCentsByOwner(
  run: Readonly<ExecuteAnnualQcdsResult> | undefined,
): ReadonlyMap<string, number> {
  const satisfied = new Map<string, number>()
  if (run?.committed !== true) return satisfied
  for (const entry of run.evidence) {
    const ownerId = String(entry.donorPersonId)
    satisfied.set(
      ownerId,
      (satisfied.get(ownerId) ?? 0) + entry.rmdCoordination.rmdSatisfiedAmount,
    )
  }
  return satisfied
}

/**
 * Step 2, and the caller's rank-6 assertion: did this run satisfy at least
 * the reserve for every reserving owner?
 */
export function annualNamedQcdRmdReserveHolds(
  run: Readonly<ExecuteAnnualQcdsResult> | undefined,
  reserve: Readonly<AnnualNamedQcdRmdReserveResult>,
): boolean {
  const satisfied = annualNamedQcdRmdSatisfiedCentsByOwner(run)
  for (const [ownerId, amount] of reserve.reserveByOwner) {
    if ((satisfied.get(ownerId) ?? 0) < planDollarsToLedgerCents(amount)) return false
  }
  return true
}
