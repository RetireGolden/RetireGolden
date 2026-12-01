/**
 * The words every page uses for projected parameter years (decision
 * D-2027-ROLLOVER, 2026-09-28): which figures a year projects, from which
 * publication, at the plan's inflation. The facts are the engine's
 * (`@retiregolden/engine/params` components); this pins the wording and that
 * a 2026 or 2027 start first marks 2028.
 */
import { describe, expect, it } from 'vitest'

import {
  isParameterYearProjected,
  parameterFiguresCsvValue,
  projectedComponentsIn,
  projectedParametersFrom,
  projectedParametersSentence,
  statuteIndexedStateDeductions,
} from './projectedParameters'

describe('projected parameter years', () => {
  const plan = { inflationPct: 2.5, healthcareExtraInflationPct: 3 }

  it('2026 and 2027 indexed figures are published; 2028 projects all five publishers from 2027', () => {
    expect(isParameterYearProjected(2026)).toBe(false)
    expect(isParameterYearProjected(2027)).toBe(false)
    // Rev. Proc. 2026-35, SSA 91 FR 67380 and CMS 91 FR 74570 now
    // join the already loaded retirement-plan and HSA publications.
    expect(projectedComponentsIn(2027)).toEqual([])
    const in2028 = projectedComponentsIn(2028).map((component) => [component.label, component.fromYear])
    expect(in2028).toContainEqual(['retirement-plan limits (with the QCD limit)', 2027])
    expect(in2028).toContainEqual(['HSA limits', 2027])
  })

  it('says so, from the first projected year, with Medicare at healthcare inflation and the state figures held (review M1, M3)', () => {
    const sentence =
      'From 2028, tax brackets, retirement-plan limits (with the QCD limit), HSA limits, Social Security figures, and Medicare premiums are projected from their 2027 figures. ' +
      "Until RetireGolden loads each agency's own figures, they grow at this plan's 2.5% inflation assumption, " +
      'and Medicare premiums at its 5.5% healthcare inflation (its inflation plus its healthcare premium); ' +
      "the agencies' figures will differ. " +
      "State income tax uses each state's enacted schedules where RetireGolden has loaded them, and otherwise the " +
      "state's 2026 figures held without growth, except the standard deduction: one that follows the federal " +
      "deduction moves with it, and the District of Columbia's from 2027 and Washington's from 2029, which their " +
      "own statutes index to inflation, grow at this plan's 2.5% inflation assumption."
    expect(projectedParametersSentence(2026, plan)).toBe(sentence)
    // A plan that starts in 2027 also first projects in 2028.
    expect(projectedParametersSentence(2027, plan)).toBe(sentence)
    expect(projectedParametersSentence(2026, { inflationPct: 4, healthcareExtraInflationPct: 1 })).toContain(
      "at this plan's 4% inflation assumption, and Medicare premiums at its 5% healthcare inflation",
    )
    expect(projectedParametersSentence(2026, { inflationPct: 4, healthcareExtraInflationPct: 1 })).toContain(
      "grow at this plan's 4% inflation assumption.",
    )
    expect(projectedParametersSentence(2026, plan)).not.toContain('publishes')
    // From 2030 the District's deduction is the federal one (D.C. Law 26-189),
    // so a plan that starts then names only Washington's statute.
    expect(projectedParametersSentence(2030, plan)).toContain(
      "moves with it, and Washington's from 2030, which its statute indexes to inflation, grows at this plan's 2.5% inflation assumption.",
    )
  })

  it('names every state whose own statute indexes its deduction, from its first indexed year (V2)', () => {
    expect(statuteIndexedStateDeductions(2026, 2038)).toEqual([
      { code: 'DC', name: 'the District of Columbia', fromYear: 2027 },
      { code: 'WA', name: 'Washington', fromYear: 2029 },
    ])
    expect(statuteIndexedStateDeductions(2027, 2028).map((state) => state.code)).toEqual(['DC'])
    expect(statuteIndexedStateDeductions(2030, 2042).map((state) => state.code)).toEqual(['WA'])
    // The sentence gives each a name, not its code.
    for (const state of statuteIndexedStateDeductions(2026, 2080)) expect(state.name).not.toBe(state.code)
  })

  it('marks each CSV year, with no comma, and says the state figures from 2027', () => {
    const held = 'state enacted where loaded else 2026 held; federal-following state deductions move with federal'
    expect(parameterFiguresCsvValue(2026)).toBe('published')
    expect(parameterFiguresCsvValue(2027)).toBe(`federal published; ${held}; DC deduction statute-indexed at plan inflation`)
    expect(parameterFiguresCsvValue(2028)).toBe(`federal projected from 2027; ${held}; DC deduction statute-indexed at plan inflation`)
    expect(parameterFiguresCsvValue(2029)).toContain(`${held}; DC and WA deductions statute-indexed at plan inflation`)
    expect(parameterFiguresCsvValue(2030)).toContain(`${held}; WA deduction statute-indexed at plan inflation`)
    for (const year of [2026, 2027, 2028, 2029, 2030, 2040]) expect(parameterFiguresCsvValue(year)).not.toContain(',')
  })

  it('lists them as data for the assumptions export', () => {
    expect(projectedParametersFrom(2026).map(({ fromYear, figures, projectedFrom }) => ({ fromYear, figures, projectedFrom }))).toEqual([
      { fromYear: 2028, figures: 'tax brackets', projectedFrom: 2027 },
      { fromYear: 2028, figures: 'retirement-plan limits (with the QCD limit)', projectedFrom: 2027 },
      { fromYear: 2028, figures: 'HSA limits', projectedFrom: 2027 },
      { fromYear: 2028, figures: 'Social Security figures', projectedFrom: 2027 },
      { fromYear: 2028, figures: 'Medicare premiums', projectedFrom: 2027 },
    ])
  })
})
