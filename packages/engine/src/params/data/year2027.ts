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
 * Income-tax, SSA and Medicare records below are also published for 2027, as
 * is HUD's 2027 HECM maximum claim amount (FHA INFO 2026-29).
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
    // Section 408A(c)(3): the Roth IRA phase-out range is 158,000 to 173,000
    // dollars for single filers and heads of household and 250,000 to 260,000
    // dollars for joint filers (DOCS/domain/domain-rules-reference/
    // 05-retirement-accounts-contribution-limits-2026.md, which lists the
    // notice's 2027 figures); the joint start again equals the 219(g)(7)
    // spousal range's.
    'contributionLimits.rothIraPhaseOutStart': Object.freeze({ single: 158_000, marriedFilingJointly: 250_000 }),
    // Section 408(d)(8)(A): "increased from $111,000 to $114,000".
    'rmd.qcdAnnualLimit': 114_000,
    // Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): "increased from $210,000 to $220,000".
    'annuities.qlacPremiumCap': 220_000,
  }),
})

/** Rev. Proc. 2026-35 §§3.01, 3.03, 3.11, 3.15, 3.44, 3.46. */
export const irsIncomeTax2027: ParameterComponentYear = Object.freeze({
  year: 2027,
  source: 'Rev. Proc. 2026-35',
  values: {
    'federalTax.brackets': {
      single: [
        { lowerBound: 0, ratePct: 10 },
        { lowerBound: 12_800, ratePct: 12 },
        { lowerBound: 52_025, ratePct: 22 },
        { lowerBound: 109_125, ratePct: 24 },
        { lowerBound: 208_325, ratePct: 32 },
        { lowerBound: 264_550, ratePct: 35 },
        { lowerBound: 661_375, ratePct: 37 },
      ],
      marriedFilingJointly: [
        { lowerBound: 0, ratePct: 10 },
        { lowerBound: 25_600, ratePct: 12 },
        { lowerBound: 104_050, ratePct: 22 },
        { lowerBound: 218_250, ratePct: 24 },
        { lowerBound: 416_650, ratePct: 32 },
        { lowerBound: 529_100, ratePct: 35 },
        { lowerBound: 793_650, ratePct: 37 },
      ],
    },
    'federalTax.standardDeduction': { single: 16_600, marriedFilingJointly: 33_200 },
    'federalTax.age65Addition': { single: 2_100, marriedFilingJointly: 1_700 },
    'federalTax.amt.exemption': { single: 93_000, marriedFilingJointly: 144_700 },
    'federalTax.amt.exemptionPhaseOutStart': { single: 515_950, marriedFilingJointly: 1_031_900 },
    'federalTax.amt.rate28StartsAbove': 252_500,
    capitalGains: {
      rate15StartsAbove: { single: 51_050, marriedFilingJointly: 102_100 },
      rate20StartsAbove: { single: 563_200, marriedFilingJointly: 633_600 },
    },
    transferTax: { annualGiftExclusionPerDonee: 20_000, basicExclusionAmount: 15_480_000 },
  },
})

/** SSA 91 FR 67380: December 2026 COLA payable January 2027. */
export const ssaProgram2027: ParameterComponentYear = Object.freeze({
  year: 2027,
  source: 'SSA 91 FR 67380',
  values: {
    socialSecurity: {
      colaPct: 3.6,
      taxableWageBase: 192_300,
      earningsTestBelowFraAnnual: 25_560,
      earningsTestFraYearAnnual: 67_920,
      sgaMonthlyNonBlind: 1_770,
    },
  },
})

/** CMS 91 FR 74570 and November 17 fact sheet; Part D OOP: CY 2027 Rate Announcement. */
export const cmsMedicare2027: ParameterComponentYear = Object.freeze({
  year: 2027,
  source: 'CMS 91 FR 74570; 2027 Medicare fact sheet; CY 2027 Rate Announcement',
  values: {
    medicare: {
      partBStandardMonthly: 209.4,
      partDAnnualOutOfPocketThreshold: 2_400,
      irmaaTiers: [
        { magiOver: { single: 112_000, marriedFilingJointly: 224_000 }, applicablePct: 35, partBTotalMonthly: 293.1, partDSurchargeMonthly: 15.4 },
        { magiOver: { single: 141_000, marriedFilingJointly: 282_000 }, applicablePct: 50, partBTotalMonthly: 418.8, partDSurchargeMonthly: 39.7 },
        { magiOver: { single: 177_000, marriedFilingJointly: 354_000 }, applicablePct: 65, partBTotalMonthly: 544.4, partDSurchargeMonthly: 64 },
        { magiOver: { single: 212_000, marriedFilingJointly: 424_000 }, applicablePct: 80, partBTotalMonthly: 670, partDSurchargeMonthly: 88.3 },
        { magiOver: { single: 500_000, marriedFilingJointly: 750_000 }, applicablePct: 85, partBTotalMonthly: 711.8, partDSurchargeMonthly: 96.4 },
      ],
    },
  },
})

/**
 * FHA INFO 2026-29 (December 2, 2026), the calendar-year 2027 loan limits, as
 * published on HUD's FHA INFO page
 * (https://www.hud.gov/hud-partners/single-family-fha-info) and quoted on its
 * FHA Single Family lender page
 * (https://www.hud.gov/hud-partners/single-family-lender): "The maximum claim
 * amount (MCA) for all FHA-insured Title II HECMs will be $1,283,100 (150
 * percent of Federal Home Loan Mortgage Corporation's (Freddie Mac) national
 * conforming limit of $855,400)", for FHA case numbers assigned January 1
 * through December 31, 2027. Registered under hud-hecm-mca-mip-limits. The
 * MIP rates (ML 2017-12: 2% initial, 0.50% annual) are not republished
 * yearly; they stay with the tables-and-defaults component, so a 2027 case
 * reads them unchanged.
 */
export const hudHecm2027: ParameterComponentYear = Object.freeze({
  year: 2027,
  source: 'FHA INFO 2026-29 (2026-12-02)',
  values: Object.freeze({
    'hecm.maximumClaimAmount': 1_283_100,
  }),
})
