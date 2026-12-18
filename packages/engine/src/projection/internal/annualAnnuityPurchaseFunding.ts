/**
 * Pure, ordered plan for the annual purchased-annuity funding phase.
 *
 * The balance overlay is positional: funding ids resolve to the first matching
 * balance, and later purchases see every earlier debit and basis sale. The
 * caller retains every live mutation, runtime occurrence/application write,
 * mutation ordinal, contract-value credit, and cross-year investment write.
 */
import { formatWholeUsd } from '../../internal/evidenceFormat.js'
import type { Account, Person } from '../../model/plan.js'
import {
  latestNonQlacQualifiedAnnuityStartAge,
  latestQlacAnnuityStartAge,
  guaranteedIncomeOwnerId,
} from '../../model/plan.js'
import { isSpendableInYear } from '../../strategies/accountEligibility.js'
import { socialSecurityDobParts } from '../../socialSecurity/annualTiming.js'
import { aggregateBasisSale } from '../../tax/aggregateBasisSale.js'
import type { RecordedAnnuityPurchase } from '../annualCashFlowYearSites.js'
import { ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS } from '../moneyTolerance.js'

export const ANNUITY_PURCHASE_SHORTFALL_WARNING =
  'An annuity premium exceeded its funding account balance and was reduced to the available amount; the contract\'s payments are scaled to the premium paid.'
export const LATE_QLAC_START_WARNING =
  'A QLAC that starts paying later than the first of the month after its owner\'s 85th birthday is not a QLAC; its premium still left the required-distribution base, which only a QLAC may do.'
export const LATE_NON_QLAC_QUALIFIED_START_WARNING =
  'A qualified annuity that starts paying after its owner\'s required beginning date was not marked a QLAC; its premium still left the required-distribution base, which only a QLAC may do.'

type FundingAccount = Extract<
  Account,
  { type: 'cash' | 'taxable' | 'equityComp' | 'traditional' | 'roth' | 'hsa' }
>

export interface AnnuityPurchaseFundingBalanceView {
  readonly account: Readonly<FundingAccount>
  readonly balance: number
  readonly costBasis: number
}

export interface AnnualAnnuityPurchaseFundingInput {
  /** Unsorted Plan order; duplicate annuity ids and positions remain distinct. */
  readonly accounts: readonly Readonly<Account>[]
  /** Unsorted balance order; a funding id resolves to its first position. */
  readonly balances: readonly AnnuityPurchaseFundingBalanceView[]
  readonly peopleById: ReadonlyMap<string, Person>
  readonly year: number
  readonly qlacPremiumCap: number
  readonly limitGrowth: number
  /**
   * QLAC premium already paid by each owner before this year's purchase pass,
   * keyed by {@link qlacPremiumOwnerKey}: every earlier projected year's funded
   * QLAC premium plus the pre-start purchases the Plan records
   * ({@link qlacPremiumsPaidBeforeProjection}). Read only; the pass keeps its
   * own copy so a second same-year contract is measured against the first.
   */
  readonly qlacPremiumsPaidByOwner: ReadonlyMap<string, number>
}

export type AnnualAnnuityPurchaseFundingRow =
  | Readonly<{ kind: 'none'; accountIndex: number }>
  | Readonly<{
      kind: 'purchase'
      accountIndex: number
      fundingIndex: number
      warnings: readonly string[]
      funded: number
      capitalGainOrLoss: number
      /** Null exactly when the inline phase did not fold gains or write basis. */
      capitalGainOrLossDelta: number | null
      closingBalance: number
      closingCostBasis: number | null
      record: RecordedAnnuityPurchase
      debit: Readonly<{
        accountId: string
        amountPlanDollars: number
      }> | null
    }>

/**
 * Whose QLAC premium limitation a purchase spends.
 *
 * Treas. Reg. 1.401(a)(9)-6(q)(2)(ii) reduces the limitation by the premiums
 * paid for every other QLAC "purchased for the employee" under any section
 * 401(a), 403(a), 403(b) or 408 arrangement, and 1.408-8(h) reads the employee
 * as the IRA owner: one running total per individual, across all of that
 * individual's plans and IRAs, never per account and never per household. The
 * individual is the living person the contract is bought for, which is the
 * contract's annuitant. Plan validation makes that the funding account's owner
 * for every qualified purchase but one: a surviving spouse buying from the dead
 * spouse's account, which keeps the dead owner's id (IRC 402(c)(9), the spouse
 * treated "as if the spouse were the employee"; planCrossFieldChecks.ts). Keying
 * by the annuitant puts that purchase on the survivor's own total, beside the
 * contracts the survivor buys from their own accounts, and leaves the dead
 * owner's earlier premiums on the dead owner's. A caller-built contract naming
 * no annuitant falls back to the funding account's owner, and one naming
 * neither is its own total, which is the per-contract test this engine applied
 * before it kept a running total.
 */
export function qlacPremiumOwnerKey(
  contract: Readonly<{ id: string; ownerPersonId: string | null }>,
  fundingAccount: Readonly<{ ownerPersonId: string | null }> | undefined,
): string {
  return contract.ownerPersonId ??
    fundingAccount?.ownerPersonId ??
    `\u0000contract:${contract.id}`
}

/**
 * The QLAC premium the Plan records as paid before the projection start, per
 * owner, as the opening value of the running total the purchase pass keeps.
 *
 * A Plan has no separate "QLAC premiums already paid" field: a contract bought
 * before the start is an annuity account whose purchase year precedes it, and
 * that is the record read here. Each counts at its RECORDED premium. That money
 * has already moved, the entered funding balance is read as net of it, and
 * (q)(2)(ii)(B) counts the premiums paid for every other contract intended to
 * be a QLAC, not the part of them a later reading would accept. The engine does
 * not re-judge a historical purchase against the cap of its year: it carries
 * no QLAC cap before 2026, and a Plan has no field recording whether an
 * over-limit premium was corrected or refunded. A household whose recorded
 * premium already reflects a correction is counted at that corrected figure.
 * A QLAC premium paid under an arrangement the Plan does not carry is invisible
 * here.
 */
export function qlacPremiumsPaidBeforeProjection(
  accounts: readonly Readonly<Account>[],
  projectionStartYear: number,
): ReadonlyMap<string, number> {
  const accountById = new Map<string, Readonly<Account>>()
  for (const account of accounts) {
    if (!accountById.has(account.id)) accountById.set(account.id, account)
  }
  const byOwner = new Map<string, number>()
  for (const account of accounts) {
    if (
      account.type !== 'annuity' ||
      account.purchase?.qlac !== true ||
      account.purchase.year >= projectionStartYear ||
      !accountById.has(account.purchase.fundingAccountId)
    ) continue
    const key = qlacPremiumOwnerKey(account, accountById.get(account.purchase.fundingAccountId))
    byOwner.set(key, (byOwner.get(key) ?? 0) + Math.max(0, account.purchase.premium))
  }
  return byOwner
}

/**
 * The fraction of a purchased contract's quoted payments it pays, given what
 * its premium actually bought.
 *
 * A premium reduced at the purchase pass (to the room left under the QLAC cap,
 * or to what the funding account could pay) buys a smaller contract than the
 * one the Plan quoted. The engine holds no annuity pricing, so it scales the
 * quote linearly: funded / requested premium, a convention rather than an
 * actuarial price (a smaller premium buys a proportionally smaller income at
 * the same quoted rate). A premium funded in full, within the shared half-cent
 * funding tolerance, keeps the quote unchanged; a premium funded with nothing
 * pays nothing.
 */
export function annuityPayoutScale(requestedPremium: number, funded: number): number {
  if (!(requestedPremium > 0)) return 1
  if (funded >= requestedPremium - ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS) return 1
  return Math.max(0, funded) / requestedPremium
}

/** One position-keyed row per Plan account, in Plan order. */
export function annualAnnuityPurchaseFunding(
  input: AnnualAnnuityPurchaseFundingInput,
): readonly AnnualAnnuityPurchaseFundingRow[] {
  const shadow = input.balances.map(({ balance, costBasis }) => ({
    balance,
    costBasis,
  }))
  const rows: AnnualAnnuityPurchaseFundingRow[] = []
  // The running total this pass spends, so a second contract bought in the same
  // year is measured against the first. Plan order is the within-year order.
  const qlacPaid = new Map(input.qlacPremiumsPaidByOwner)

  for (const [accountIndex, account] of input.accounts.entries()) {
    if (
      account.type !== 'annuity' ||
      !account.purchase ||
      account.purchase.year !== input.year
    ) {
      rows.push({ kind: 'none', accountIndex })
      continue
    }
    const fundingIndex = input.balances.findIndex(
      ({ account: fundingAccount }) =>
        fundingAccount.id === account.purchase!.fundingAccountId,
    )
    if (fundingIndex < 0) {
      rows.push({ kind: 'none', accountIndex })
      continue
    }

    const funding = input.balances[fundingIndex]!
    const opening = shadow[fundingIndex]!
    const warnings: string[] = []
    let premium = account.purchase.premium
    // Last line rather than the only one. `parsePlan` refuses a qualified
    // purchase that starts paying later than its shape permits — past the
    // owner's required beginning date when it is not a QLAC (Treas. Reg.
    // 1.401(a)(9)-6(a)(3)(i), excused by (q)(1)(iii) for a QLAC alone), and
    // past the first of the month after the owner's 85th birthday when it is
    // one ((q)(1)(ii)) — and a stored document carrying either shape is stood
    // down at load. `simulatePlan` still takes a `Plan` by type rather than by
    // parse, so a caller that built one in memory can reach this pass with the
    // shape intact — and when it does, the premium leaves the traditional
    // balance for a contract that holds no balance, which is the required-
    // distribution exclusion 1.401(a)(9)-5(b)(4) reserves for a QLAC. Say so
    // rather than let it pass silently, the same way the statutory premium cap
    // is enforced here and not only at parse.
    // The annuitant's own birth date (every annuity names one, schema v7); a
    // caller-built plan naming someone outside the household gets no warning,
    // since there is no birth date to measure against.
    const owner = account.purchase.taxQualification === 'qualified'
      ? input.peopleById.get(guaranteedIncomeOwnerId(account))
      : undefined
    if (owner !== undefined && account.purchase?.taxQualification === 'qualified') {
      if (account.purchase.qlac === true) {
        if (
          account.startAge >
          latestQlacAnnuityStartAge(socialSecurityDobParts(owner).m)
        ) {
          warnings.push(LATE_QLAC_START_WARNING)
        }
      } else if (
        account.startAge >
        latestNonQlacQualifiedAnnuityStartAge(
          socialSecurityDobParts(owner).y,
          account.purchase.year,
        )
      ) {
        warnings.push(LATE_NON_QLAC_QUALIFIED_START_WARNING)
      }
    }
    // Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): the limitation as of this payment is
    // the indexed cap LESS every QLAC premium the owner has already paid, on
    // this contract or any other. The over-limit convention is the engine's
    // settled single-contract one (reduce, warn, the excess stays where it was
    // and is not QLAC-eligible); what the running total changes is only how
    // much room there is.
    const qlacCap = input.qlacPremiumCap * input.limitGrowth
    const qlacOwnerKey = account.purchase.qlac
      ? qlacPremiumOwnerKey(account, funding.account)
      : null
    const qlacAlreadyPaid = qlacOwnerKey === null ? 0 : qlacPaid.get(qlacOwnerKey) ?? 0
    const qlacRoom = Math.max(0, qlacCap - qlacAlreadyPaid)
    if (qlacOwnerKey !== null && premium > qlacRoom) {
      premium = qlacRoom
      const ownerName = input.peopleById.get(qlacOwnerKey)?.name ?? null
      const contract = `"${account.name}" (${ownerName === null ? 'no named owner' : `owned by ${ownerName}`})`
      warnings.push(
        qlacAlreadyPaid > 0
          ? `A QLAC premium above the ${formatWholeUsd(qlacRoom)} left of its owner's ${formatWholeUsd(qlacCap)} cap was reduced to that amount for ${contract}: premiums already paid for the owner's other QLACs count against the cap, the excess is not QLAC-eligible, and the contract's payments are scaled to the premium paid.`
          : `A QLAC premium above the ${formatWholeUsd(qlacCap)} cap was reduced to the cap for ${contract}: the excess is not QLAC-eligible, and the contract's payments are scaled to the premium paid.`,
      )
    }

    const spendable = isSpendableInYear(funding.account, input.year)
      ? opening.balance
      : 0
    const funded = Math.min(premium, spendable)
    if (funded < premium - ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS) {
      warnings.push(ANNUITY_PURCHASE_SHORTFALL_WARNING)
    }

    let capitalGainOrLoss = 0
    let capitalGainOrLossDelta: number | null = null
    let closingCostBasis: number | null = null
    if (funding.account.type === 'taxable') {
      const sale = aggregateBasisSale({
        openingFairMarketValue: opening.balance,
        openingCostBasis: opening.costBasis,
        saleProceeds: funded,
      })
      capitalGainOrLoss = sale.realizedCapitalGainOrLoss
      capitalGainOrLossDelta = sale.realizedCapitalGainOrLoss
      closingCostBasis = sale.remainingCostBasis
    } else if (funding.account.type === 'equityComp' && opening.balance > 0) {
      const basisRatio = Math.min(1, opening.costBasis / opening.balance)
      capitalGainOrLoss = funded * (1 - basisRatio)
      capitalGainOrLossDelta = capitalGainOrLoss
      closingCostBasis = Math.max(
        0,
        opening.costBasis - funded * basisRatio,
      )
    }
    if (qlacOwnerKey !== null) qlacPaid.set(qlacOwnerKey, qlacAlreadyPaid + funded)
    const closingBalance = opening.balance - funded
    shadow[fundingIndex] = {
      balance: closingBalance,
      costBasis: closingCostBasis ?? opening.costBasis,
    }
    const record: RecordedAnnuityPurchase = {
      fundingAccountId: funding.account.id,
      annuityAccountId: account.id,
      funded,
      capitalGainOrLoss,
    }
    rows.push({
      kind: 'purchase',
      accountIndex,
      fundingIndex,
      warnings,
      funded,
      capitalGainOrLoss,
      capitalGainOrLossDelta,
      closingBalance,
      closingCostBasis,
      record,
      debit: funded > 0
        ? { accountId: funding.account.id, amountPlanDollars: funded }
        : null,
    })
  }
  return rows
}
