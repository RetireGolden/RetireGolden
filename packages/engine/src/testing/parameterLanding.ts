/**
 * Illustrative publications for the parameter test seam (decision
 * D-2027-ROLLOVER, review L10, 2026-09-29).
 *
 * `landedComponents(['irsRetirementPlanLimits'], 2028, { 'rmd.qcdAnnualLimit':
 * 117_000 })` is the published component table with a 2028 record added to
 * each named component: every field the component owns, copied from the 2026
 * base pack, then any overrides. Land a year no agency has published yet
 * (2028 today): `composeParameterPack` reads the first record of a year, so a
 * record appended for an already-published year is shadowed by the real one. The figures are illustrative, never an
 * agency's; what they prove is the mechanism, that a landed publisher is read
 * as published while every other one is still projected. Pair it with
 * `params/index.ts#withParameterComponents`, which puts it in force for the
 * readers and clears the year cache.
 */
import {
  PARAMETER_COMPONENTS,
  withParameterComponents,
  type ParameterComponent,
  type ParameterComponentKey,
} from '../params/index.js'
import { swapActiveParameterComponents } from '../params/components.js'
import { packFieldValue } from '../params/components.js'
import { year2026 } from '../params/data/year2026.js'

export function landedComponents(
  keys: readonly ParameterComponentKey[],
  year: number,
  overrides: Readonly<Record<string, unknown>> = {},
): Readonly<Record<ParameterComponentKey, ParameterComponent>> {
  const table = { ...PARAMETER_COMPONENTS } as Record<ParameterComponentKey, ParameterComponent>
  for (const key of keys) {
    const component = PARAMETER_COMPONENTS[key]
    const values: Record<string, unknown> = {}
    for (const field of component.fields) {
      values[field] = field in overrides ? overrides[field] : structuredClone(packFieldValue(year2026, field))
    }
    table[key] = {
      ...component,
      years: [...component.years, { year, source: `illustrative ${year} publication (test)`, values }],
    }
  }
  return Object.freeze(table)
}

/** Test-only counterpart to the synchronous seam: retain the table until
 * the body settles, then restore both the active table and cached year views.
 * Parameter-table tests run serially within their isolated test file. */
export async function withAsyncParameterComponents<T>(
  components: Readonly<Record<ParameterComponentKey, ParameterComponent>>,
  body: () => T | Promise<T>,
): Promise<T> {
  const previous = swapActiveParameterComponents(components)
  withParameterComponents(components, () => undefined)
  try {
    return await body()
  } finally {
    swapActiveParameterComponents(previous)
    withParameterComponents(previous, () => undefined)
  }
}
