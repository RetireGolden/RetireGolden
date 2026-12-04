/**
 * The credit estimate's edges the worksheet cases do not reach (the slice
 * review's surviving mutants CR1, CR5 and QC2): 1937, the first covered year;
 * 1978, the first year of SSA's quarter-of-coverage amounts; and an entered
 * count of exactly 40.
 */
import { describe, expect, it } from 'vitest'

import { describeRule } from '../../rules/describeRule.js'
import { creditsForYear, estimateCredits } from './credits.js'

describe('creditsForYear', () => {
  it('credits 1937, the first year work was covered, at $50 a quarter, and nothing before it', () => {
    expect(creditsForYear(1937, 120)).toBe(2)
    expect(creditsForYear(1936, 120)).toBe(0)
  })

  it('counts 1978 at its own quarter-of-coverage amount, $250, not by $50 quarters', () => {
    expect(creditsForYear(1978, 600)).toBe(2)
    expect(creditsForYear(1977, 600)).toBe(4)
  })
})

describe('estimateCredits', () => {
  it('an entered count of exactly 40 is eligible, and 39 is not', () => {
    expect(estimateCredits([], 40)).toEqual({ credits: 40, eligible: true, estimated: false })
    expect(estimateCredits([], 39).eligible).toBe(false)
  })
})

// SSA 91 FR 67384, Quarter of Coverage Amount: $1,970 for 2027.
// Nine prior years at four credits give 36. floor(7,560 / 1,970) = 3,
// whereas the stale $1,890 would give four and incorrectly reach 40.
describeRule('ssa-91-fr-67380-quarter-of-coverage-2027', {
  readings: { published: { credits: 39, eligible: false, estimated: true }, stale2026: { credits: 40, eligible: true, estimated: true } },
  accepted: 'published',
}, ({ accepted, readings }) => {
  it('keeps 36 prior credits plus $7,560 in 2027 below the 40-credit threshold', () => {
    const prior = Array.from({ length: 9 }, (_, i) => ({ year: 2016 + i, amount: 8_000 }))
    expect(estimateCredits(prior, null).credits).toBe(36)
    const result = estimateCredits([...prior, { year: 2027, amount: 7_560 }], null)
    expect(creditsForYear(2027, 7_560)).toBe(3)
    expect(result).toEqual(accepted)
    expect(result).not.toEqual(readings.stale2026)
    expect(creditsForYear(2027, 1_969)).toBe(0)
    expect(creditsForYear(2027, 1_970)).toBe(1)
    expect(creditsForYear(2027, 7_880)).toBe(4)
    expect(estimateCredits([...prior, { year: 2027, amount: 7_560 }], 40)).toEqual({ credits: 40, eligible: true, estimated: false })
  })
})
