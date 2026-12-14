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
  'An annuity premium exceeded its funding account balance and was reduced to the available amount.'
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
 * individual is the owner of the account that pays the premium, because that is
 * whose plan or IRA buys the contract and whose required-distribution base the
 * contract leaves. A caller-built funding account naming no owner falls back to
 * the contract's annuitant, and a contract naming neither is its own total, which
 * is the per-contract test this engine applied before it kept a running total.
 */
export function qlacPremiumOwnerKey(
  contract: Readonly<{ id: string; ownerPersonId: string | null }>,
  fundingAccount: Readonly<{ ownerPersonId: string | null }> | undefined,
): string {
  return fundingAccount?.ownerPersonId ??
    contract.ownerPersonId ??
    `\u0000contract:${contract.id}`
}

/** The indexed QLAC premium cap in force for a purchase year. */
export type QlacPremiumCapForYear = (year: number) => number

/**
 * The QLAC premium the Plan records as paid before the projection start, as the
 * same running total the purchase pass keeps.
 *
 * A Plan has no separate "QLAC premiums already paid" field: a contract bought
 * before the start is an annuity account whose purchase year precedes it, and
 * that is the record read here. Each is measured in purchase-year order, then
 * Plan order within a year (the order the purchase pass itself uses), against
 * its own year's indexed cap less everything its owner already paid, floored at
 * zero. The eligible amount is what the contract could have received and what
 * the owner's total is charged; a QLAC premium paid under some arrangement the
 * Plan does not carry at all is invisible here.
 */
export function qlacPremiumsPaidBeforeProjection(
  accounts: readonly Readonly<Account>[],
  projectionStartYear: number,
  capForYear: QlacPremiumCapForYear,
): {
  readonly byOwner: ReadonlyMap<string, number>
  readonly eligibleByContract: ReadonlyMap<string, number>
} {
  const accountById = new Map<string, Readonly<Account>>()
  for (const account of accounts) {
    if (!accountById.has(account.id)) accountById.set(account.id, account)
  }
  const prior = accounts
    .map((account, index) => ({ account, index }))
    .filter(({ account }) =>
      account.type === 'annuity' &&
      account.purchase?.qlac === true &&
      account.purchase.year < projectionStartYear &&
      accountById.has(account.purchase.fundingAccountId))
    .sort((left, right) => {
      const leftYear = (left.account as Extract<Account, { type: 'annuity' }>).purchase!.year
      const rightYear = (right.account as Extract<Account, { type: 'annuity' }>).purchase!.year
      return leftYear - rightYear || left.index - right.index
    })
  const byOwner = new Map<string, number>()
  const eligibleByContract = new Map<string, number>()
  for (const { account } of prior) {
    const contract = account as Extract<Account, { type: 'annuity' }>
    const purchase = contract.purchase!
    const key = qlacPremiumOwnerKey(contract, accountById.get(purchase.fundingAccountId))
    const paid = byOwner.get(key) ?? 0
    const eligible = Math.max(
      0,
      Math.min(purchase.premium, capForYear(purchase.year) - paid),
    )
    eligibleByContract.set(contract.id, eligible)
    byOwner.set(key, paid + eligible)
  }
  return { byOwner, eligibleByContract }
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
      warnings.push(
        qlacAlreadyPaid > 0
          ? `A QLAC premium above the ${formatWholeUsd(qlacRoom)} left of its owner's ${formatWholeUsd(qlacCap)} cap was reduced to that amount (premiums already paid for the owner's other QLACs count against the cap; the excess is not QLAC-eligible).`
          : `A QLAC premium above the ${formatWholeUsd(qlacCap)} cap was reduced to the cap (the excess is not QLAC-eligible).`,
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
