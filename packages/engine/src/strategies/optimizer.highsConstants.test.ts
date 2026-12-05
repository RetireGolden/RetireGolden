import { describe, expect, it } from 'vitest'
import { MODEL_STATUSES } from './optimizer.js'

describe('installed HiGHS status constants', () => {
  it('matches the optimizer reader exactly', async () => {
    // No locateFile: in Node the package loads its wasm from disk.
    const loadHighs = (await import('highs')).default as unknown as (options: object) => Promise<{
      constants: { modelStatus: Record<string, number>; solutionStatus: Record<string, number> }
    }>
    const highs = await loadHighs({})
    const expected = Object.fromEntries(MODEL_STATUSES.map(({ constant, code }) => [constant, code]))
    expect(MODEL_STATUSES).toHaveLength(20)
    expect(highs.constants.modelStatus).toEqual(expected)
    expect(highs.constants.solutionStatus).toEqual({ none: 0, infeasible: 1, feasible: 2 })
  })
})
