/**
 * The ledger's two yearly scalings of a Social Security benefit: the
 * cost-of-living factor since the projection's first year and the
 * trust-fund haircut. `simulatePlan` multiplies every benefit by both, and the
 * Social Security analysis models (the break-even chart and the expected-value
 * ranking) call the same two functions, so their dollars are the plan's.
 *
 * @see DOCS/calculations/social-security/social-security-cola-factor.md
 */
import type { Assumptions } from '../model/plan.js'
import { COLA_PCT_BY_YEAR } from './ssaWageData.js'

/**
 * The cost-of-living factor for `year`, exactly 1 in `startYear`: the plan's
 * inflation factor, replacing only the step into 2027 with SSA's announced
 * December 2026 increase, or the fixed annual COLA compounded from the start.
 * The supplied inflation function follows the Monte Carlo path when present.
 */
export function socialSecurityColaFactor(
  ssCola: Assumptions['ssCola'],
  inflationFactorFrom: (fromYear: number, toYear: number) => number,
  startYear: number,
  year: number,
): number {
  // January 2027 payments use the December 2026 COLA (SSA 91 FR 67380).
  // Split the path around that step so neither inflation nor a start-year PIA
  // already indexed through December 2026 counts the increase a second time.
  if (ssCola.mode === 'matchInflation' && startYear <= 2026 && year >= 2027) {
    return inflationFactorFrom(startYear, 2026)
      * (1 + COLA_PCT_BY_YEAR[2026]! / 100)
      * (inflationFactorFrom(startYear, year) / inflationFactorFrom(startYear, 2027))
  }
  return ssCola.mode === 'matchInflation'
    ? inflationFactorFrom(startYear, year)
    : Math.pow(1 + ssCola.annualPct / 100, year - startYear)
}

/** The trust-fund haircut for `year`: 1 − cutPct/100 from `fromYear` on, and 1 before it or with no haircut. */
export function socialSecurityHaircutFactor(ssHaircut: Assumptions['ssHaircut'], year: number): number {
  return ssHaircut && year >= ssHaircut.fromYear ? 1 - ssHaircut.cutPct / 100 : 1
}
