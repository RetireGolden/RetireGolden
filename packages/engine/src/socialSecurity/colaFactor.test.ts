import { describe, expect, it } from 'vitest'
import { socialSecurityColaFactor } from './colaFactor.js'
import { planInflationFactorFrom } from './analysis/breakEven.js'
import { piaWithCostOfLivingIncreases } from './piaFromEarnings.js'

// Hand worksheet: DOCS/calculations/social-security/social-security-cola-factor.md.
// SSA's 2027 fact sheet specifies 3.6%; plan inflation here deliberately differs.
describe('announced 2027 COLA under matchInflation', () => {
  const mode = { mode: 'matchInflation' } as const
  const inflation = (from: number, to: number) => 1.025 ** (to - from)
  const factor = (start: number, year: number) => socialSecurityColaFactor(mode, inflation, start, year)

  it('replaces only the 2026 to 2027 step, retaining earlier and later inflation', () => {
    expect(factor(2026, 2026)).toBe(1)
    expect(factor(2026, 2027)).toBeCloseTo(1.036, 12)
    expect(factor(2026, 2028)).toBeCloseTo(1.0619, 12)
    expect(factor(2026, 2029)).toBeCloseTo(1.0884475, 12)
  })

  it('intentionally preserves plan inflation into 2026 for a 2025 start despite the published 2.8%', () => {
    // 2026-12-04 scope/compatibility decision in the cited worksheet:
    // only the step into 2027 changes. Earlier announced steps stay as before.
    expect(factor(2025, 2026)).toBeCloseTo(1.025, 12)
    expect(factor(2025, 2026)).not.toBeCloseTo(1.028, 12)
    expect(factor(2025, 2027)).toBeCloseTo(1.0619, 12)
  })

  it('replaces the path step into 2027 while preserving the path after it', () => {
    const levels: Record<number, number> = { 2026: 1, 2027: 1.1, 2028: 1.144 }
    const path = (from: number, to: number) => {
      // SS analysis supplies a basis anchored to its projection start only.
      if (from !== 2026) throw new RangeError('basis starts in 2026')
      return levels[to]! / levels[from]!
    }
    expect(socialSecurityColaFactor(mode, path, 2026, 2027)).toBeCloseTo(1.036, 12)
    expect(socialSecurityColaFactor(mode, path, 2026, 2028)).toBeCloseTo(1.07744, 12)
  })

  it('uses the analysis inflation basis without requesting a different start year', () => {
    const basis = planInflationFactorFrom(2.5, 2026, 2028)
    expect(socialSecurityColaFactor(mode, basis, 2026, 2027)).toBeCloseTo(1.036, 12)
    expect(socialSecurityColaFactor(mode, basis, 2026, 2028)).toBeCloseTo(1.0619, 12)
  })

  it('leaves fixed mode unchanged even across the announced step', () => {
    expect(socialSecurityColaFactor({ mode: 'fixed', annualPct: 2.8 }, inflation, 2026, 2027)).toBeCloseTo(1.028, 12)
    expect(socialSecurityColaFactor({ mode: 'fixed', annualPct: 2.8 }, inflation, 2026, 2028)).toBeCloseTo(1.056784, 12)
  })

  it('does not count the announced increase twice when starting in 2027', () => {
    // 42 USC 415(i)(2)(A)(ii)-(iii): pre-projection indexing already applied it.
    const indexed = piaWithCostOfLivingIncreases(1_000, 2026, 2026, 2.5)
    expect(indexed.piaMonthly).toBe(1_036)
    expect(factor(2027, 2027)).toBe(1)
    expect(indexed.piaMonthly * 12 * factor(2027, 2027)).toBe(12_432)
    expect(factor(2027, 2028)).toBeCloseTo(1.025, 12)
    expect(factor(2028, 2029)).toBeCloseTo(1.025, 12)
  })
})
