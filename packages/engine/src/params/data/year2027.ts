/**
 * Tax year 2027 figures, one record per publisher whose figures have landed.
 *
 * Not a parameter pack. Since decision D-2027-ROLLOVER (../components.ts) a
 * later year lands publisher by publisher: each record here is a
 * `ParameterComponentYear` whose `values` give every field its component
 * owns, and ../components.ts lists it in that component's `years`. A year's
 * view (`packForYear(2027)`) reads a landed component as published and
 * projects every other one from its own latest year.
 *
 * Landed: the IRS retirement-plan limits, Notice 2026-66
 * (https://www.irs.gov/pub/irs-drop/n-26-66.pdf; IR-2026-136), read from the
 * notice itself.
 *
 * Not landed yet, so still projected from 2026: the IRS income-tax figures
 * (Rev. Proc. 2026-35), SSA's program figures (91 FR 67380) and CMS's
 * Medicare premiums are published, but each moves figures that hand-worked
 * evidence fixtures pin for 2027 and later, so each lands in its own change
 * with those worksheets redone. HUD's 2027 HECM limit is not yet published.
 * The HSA limits (../hsaLimitYears.ts) and the premium tax credit's coverage
 * years (../acaCoverageYears.ts) have their own modules.
 *
 * @see DOCS/domain/domain-rules-reference/05-retirement-accounts-contribution-limits-2026.md
 */

import type { ParameterComponentYear } from '../components.js'

/**
 * Notice 2026-66, "2027 Amounts Relating to Retirement Plans and IRAs, as
 * Adjusted for Changes in Cost-of-Living". Registered under
 * irs-notice-2026-66-retirement-plan-limits-2027 and
 * irc-408-d-8-A-annual-qcd-limit-2027.
 */
export const irsRetirementPlanLimits2027: ParameterComponentYear = Object.freeze({
  year: 2027,
  source: 'Notice 2026-66',
  values: Object.freeze({
    // Section 402(g)(1): "increased from $24,500 to $25,500".
    'contributionLimits.employee401k': 25_500,
    // Section 414(v)(2)(B)(i): "increased from $8,000 to $8,500".
    'contributionLimits.catchUp50': 8_500,
    // Section 414(v)(2)(E)(i), individuals who attain 60, 61, 62 or 63 in
    // 2027: "increases from $11,250 to $11,750".
    'contributionLimits.superCatchUp60to63': 11_750,
    // Section 414(v)(7)(A): "The Roth catch-up wage threshold for 2026, which
    // ... is used to determine whether an individual's catch-up contributions
    // ... for 2027 must be designated as Roth contributions, is increased from
    // $150,000 to $155,000." The field holds the threshold that governs the
    // year's catch-ups and is compared with the preceding calendar year's FICA
    // wages, exactly as the 2026 pack holds Notice 2025-67's $150,000.
    'contributionLimits.rothCatchUpWageThreshold': 155_000,
    // Section 219(b)(5)(A) "remains $7,500"; 219(b)(5)(B)(ii) "remains $1,100".
    'contributionLimits.ira': 7_500,
    'contributionLimits.iraCatchUp50': 1_100,
    // Section 415(c)(1)(A): "increased in 2027 from $72,000 to $75,000".
    'contributionLimits.section415cLimit': 75_000,
    // Sections 401(a)(17), 404(l), 408(k)(3)(C) and 408(k)(6)(D)(ii):
    // "increased from $360,000 to $375,000".
    'contributionLimits.section401a17CompensationLimit': 375_000,
    // Section 408(d)(8)(A): "increased from $111,000 to $114,000".
    'rmd.qcdAnnualLimit': 114_000,
    // Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): "increased from $210,000 to $220,000".
    'annuities.qlacPremiumCap': 220_000,
  }),
})
