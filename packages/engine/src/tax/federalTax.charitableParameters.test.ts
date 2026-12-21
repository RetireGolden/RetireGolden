import { describe, expect, it, vi } from 'vitest'

import type { TaxYearInput } from '../projection/types.js'

const carrier = vi.hoisted(() => ({
  itemizerContributionFloorRate: { numerator: 1n, denominator: 100n },
  section68ThresholdByFilingStatusCents: {
    single: 70_000_000,
    headOfHousehold: 70_000_000,
    marriedFilingJointly: 90_000_000,
    marriedFilingSeparately: 45_000_000,
    qualifyingSurvivingSpouse: 90_000_000,
  },
  section68LimitationRate: { numerator: 1n, denominator: 10n },
  // Deliberately not the statute's $1,000 / $2,000 and 3/5, so a 2026 figure
  // that matches these came from the carrier and a later-year figure that
  // matches the statute did not.
  nonitemizerDeductionCapByFilingStatusCents: {
    single: 150_000,
    headOfHousehold: 150_000,
    marriedFilingJointly: 300_000,
    marriedFilingSeparately: 150_000,
    qualifyingSurvivingSpouse: 150_000,
  },
  cashContributionPercentageLimitRate: { numerator: 1n, denominator: 2n },
}))

vi.mock('./annualCharitableDeductionParameters.js', () => ({
  annualCharitableDeductionParameters: (year: number) => {
    if (year !== 2026) throw new RangeError(`Unexpected carrier year ${year}`)
    return carrier
  },
}))

import { computeFederalTax } from './federalTax.js'

function input(partial: Partial<TaxYearInput>): TaxYearInput {
  return {
    year: 2026,
    filingStatus: 'single',
    ordinaryIncome: 0,
    capitalGains: 0,
    ssBenefits: 0,
    peopleAged65Plus: 0,
    ...partial,
  }
}

describe('federal tax charitable parameter carrier', () => {
  it('uses the carrier itemizer floor rate on the live 2026 path', () => {
    const detail = computeFederalTax(input({
      ordinaryIncome: 100_000,
      itemizedDeductions: {
        stateAndLocalTaxes: 10_000,
        mortgageInterest: 0,
        charitable: 20_000,
      },
    }))

    expect(detail.section68Limitation).toBe(0)
    expect(detail.itemized).toBe(true)
    expect(detail.deduction).toBe(29_000)
  })

  it('uses the carrier section 68 threshold and rate on the live 2026 path', () => {
    // Mortgage interest rather than SALT: at $800,000 of MAGI the 164(b)(7)(B)
    // phasedown would hold SALT to $10,000 and the standard deduction would win.
    const detail = computeFederalTax(input({
      ordinaryIncome: 800_000,
      itemizedDeductions: {
        stateAndLocalTaxes: 0,
        mortgageInterest: 40_000,
        charitable: 0,
      },
    }))

    expect(detail.section68Limitation).toBe(4_000)
    expect(detail.itemized).toBe(true)
    expect(detail.deduction).toBe(36_000)
  })

  it('does not ask the 2026 carrier to stand in for an unpublished projection year', () => {
    const detail = computeFederalTax(input({
      year: 2028,
      ordinaryIncome: 100_000,
      inflationScale: 1,
      itemizedDeductions: {
        stateAndLocalTaxes: 10_000,
        mortgageInterest: 0,
        charitable: 20_000,
      },
    }))

    expect(detail.usesStandInPack).toBe(true)
    expect(detail.deduction).toBe(29_500)
  })

  it('uses the carrier 170(p) cap and cash ceiling on the live 2026 path', () => {
    // Standard-deduction household: $3,000 of charitable against a $16,100
    // standard deduction. Carrier cap $1,500 (not the statute's $1,000).
    const capped = computeFederalTax(input({
      ordinaryIncome: 100_000,
      itemizedDeductions: { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000 },
    }))
    expect(capped.itemized).toBe(false)
    expect(capped.section170pDeduction).toBe(1_500)
    // Carrier ceiling 1/2 of a $2,000 contribution base = $1,000 (the
    // statute's 3/5 would give $1,200).
    const ceilinged = computeFederalTax(input({
      ordinaryIncome: 2_000,
      itemizedDeductions: { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000 },
    }))
    expect(ceilinged.section170pDeduction).toBe(1_000)
  })

  it('uses the statutory 170(p) figures, not the carrier, in a later projection year', () => {
    const detail = computeFederalTax(input({
      year: 2028,
      ordinaryIncome: 100_000,
      inflationScale: 1,
      itemizedDeductions: { stateAndLocalTaxes: 0, mortgageInterest: 0, charitable: 3_000 },
    }))
    expect(detail.itemized).toBe(false)
    expect(detail.section170pDeduction).toBe(1_000)
  })
})
