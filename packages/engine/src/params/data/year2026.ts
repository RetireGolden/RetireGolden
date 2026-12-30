/**
 * Tax year 2026 parameter pack (post-OBBBA current law).
 *
 * Sources (verified June 2026) — see DOCS/domain/domain-rules-reference.md:
 * - Brackets/deductions/AMT: IRS inflation adjustments; Tax Foundation 2026 tables
 * - Capital gains/NIIT: IRS; Kiplinger 2026 LTCG thresholds
 * - Limits: IRS IR news release (401(k) $24,500; IRA $7,500)
 * - RMD: IRS Pub 590-B Uniform Lifetime Table (2022+); QCD $111,000 (2026)
 * - Medicare: CMS 2026 ($202.90 standard Part B); IRMAA tiers per statute
 * - Social Security: SSA 2026 COLA fact sheet
 * - FPL and ACA table: the 2026 coverage-year block (../acaCoverageYears.ts)
 * - HSA limits: the 2026 block of ../hsaLimitYears.ts (Rev. Proc. 2025-19)
 */

import type { ParameterPack } from '../types.js'
import { acaCoverageYear2026 } from '../acaCoverageYears.js'
import { hsaLimitYear2026 } from '../hsaLimitYears.js'

export const year2026: ParameterPack = {
  year: 2026,

  federalTax: {
    brackets: {
      single: [
        { lowerBound: 0, ratePct: 10 },
        { lowerBound: 12_400, ratePct: 12 },
        { lowerBound: 50_400, ratePct: 22 },
        { lowerBound: 105_700, ratePct: 24 },
        { lowerBound: 201_775, ratePct: 32 },
        { lowerBound: 256_225, ratePct: 35 },
        { lowerBound: 640_600, ratePct: 37 },
      ],
      marriedFilingJointly: [
        { lowerBound: 0, ratePct: 10 },
        { lowerBound: 24_800, ratePct: 12 },
        { lowerBound: 100_800, ratePct: 22 },
        { lowerBound: 211_400, ratePct: 24 },
        { lowerBound: 403_550, ratePct: 32 },
        { lowerBound: 512_450, ratePct: 35 },
        { lowerBound: 768_700, ratePct: 37 },
      ],
    },
    standardDeduction: { single: 16_100, marriedFilingJointly: 32_200 },
    age65Addition: { single: 2_050, marriedFilingJointly: 1_650 },
    // OBBBA SALT cap: $40,000 for 2025, +1%/yr → $40,400 for 2026.
    saltCap: 40_400,
    // Net capital loss deductible against ordinary income (IRC §1211(b)); fixed
    // at $3,000 since 1978, never indexed.
    capitalLossOrdinaryOffsetLimit: 3_000,
    // IRC §121 home-sale gain exclusion; statutory since 1997, never indexed.
    section121Exclusion: { single: 250_000, marriedFilingJointly: 500_000 },
    seniorDeduction: {
      amountPerPerson: 6_000,
      magiPhaseOutStart: { single: 75_000, marriedFilingJointly: 150_000 },
      phaseOutRatePct: 6,
      lastApplicableYear: 2028,
    },
    amt: {
      exemption: { single: 90_100, marriedFilingJointly: 140_200 },
      exemptionPhaseOutStart: { single: 500_000, marriedFilingJointly: 1_000_000 },
      exemptionPhaseOutRatePct: 50,
      rate28StartsAbove: 244_500,
      rate26Pct: 26,
      rate28Pct: 28,
    },
  },

  capitalGains: {
    rate15StartsAbove: { single: 49_450, marriedFilingJointly: 98_900 },
    rate20StartsAbove: { single: 545_500, marriedFilingJointly: 613_700 },
  },

  niit: {
    ratePct: 3.8,
    magiThreshold: { single: 200_000, marriedFilingJointly: 250_000 },
  },

  ssBenefitTaxation: {
    tier50Start: { single: 25_000, marriedFilingJointly: 32_000 },
    tier85Start: { single: 34_000, marriedFilingJointly: 44_000 },
  },

  contributionLimits: {
    employee401k: 24_500,
    catchUp50: 8_000,
    // IRS Notice 2025-67 holds the ages 60–63 amount at 11,250 for 2026 while
    // the ordinary catch-up rises 7,500 -> 8,000. That gap is the statutory
    // rounding, not a pinned amount: 414(v)(2)(C)(i) indexes this figure off
    // the July 1 2024 base quarter and rounds the *increase* down to a
    // multiple of 500, and the 2026 cycle factor of 1.0288 produces a 324
    // dollar increase that floors to zero. Treasury prescribes exactly this
    // in 26 CFR 1.414(v)-1(c)(2)(iii)(B), which names 11,250 as the initial
    // amount that gets indexed.
    superCatchUp60to63: 11_250,
    rothCatchUpWageThreshold: 150_000,
    ira: 7_500,
    iraCatchUp50: 1_100,
    // The 2026 block of ../hsaLimitYears.ts (Rev. Proc. 2025-19). The ledger
    // reads the limits through that module, which also holds 2027's.
    hsaSelfOnly: hsaLimitYear2026.selfOnly,
    hsaFamily: hsaLimitYear2026.family,
    hsaCatchUp55: 1_000,
    section415cLimit: 72_000,
    // Notice 2025-67: the annual compensation limitation under sections
    // 401(a)(17), 404(l), 408(k)(3)(C), and 408(k)(6)(D)(ii) is increased from
    // 350,000 to 360,000.
    section401a17CompensationLimit: 360_000,
    // Notice 2025-67: the Roth IRA contribution phase-out range is 153,000 to
    // 168,000 dollars for single filers and heads of household and 242,000 to
    // 252,000 dollars for married couples filing jointly. The joint start is
    // the same indexed 150,000 dollar base as the 219(g)(7) range for a
    // nonparticipant married to an active participant, which the notice also
    // puts at 242,000 to 252,000 (irc-219-g-traditional-ira-deduction-phaseout).
    rothIraPhaseOutStart: { single: 153_000, marriedFilingJointly: 242_000 },
  },

  rmd: {
    uniformLifetimeTable: {
      72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0,
      79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0,
      86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8,
      93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8,
      100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6, 106: 4.3,
      107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3, 113: 3.1,
      114: 3.0, 115: 2.9, 116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3, 120: 2.0,
    },
    // Single Life Table, Treas. Reg. 1.401(a)(9)-9(b) Table 1 to Paragraph (b),
    // transcribed entry for entry from the eCFR text of the section. Ages 0
    // through 119 are the table's own rows; the 120 entry is its "120 and
    // over" row. Unisex, like every table under 1.401(a)(9)-9, and fixed by
    // regulation rather than indexed, so it moves only when Treasury amends
    // the section.
    // Source: https://www.ecfr.gov/current/title-26/section-1.401(a)(9)-9
    singleLifeTable: {
      0: 84.6, 1: 83.7, 2: 82.8, 3: 81.8, 4: 80.8, 5: 79.8, 6: 78.8, 7: 77.9,
      8: 76.9, 9: 75.9, 10: 74.9, 11: 73.9, 12: 72.9, 13: 71.9, 14: 70.9,
      15: 69.9, 16: 69.0, 17: 68.0, 18: 67.0, 19: 66.0, 20: 65.0, 21: 64.1,
      22: 63.1, 23: 62.1, 24: 61.1, 25: 60.2, 26: 59.2, 27: 58.2, 28: 57.3,
      29: 56.3, 30: 55.3, 31: 54.4, 32: 53.4, 33: 52.5, 34: 51.5, 35: 50.5,
      36: 49.6, 37: 48.6, 38: 47.7, 39: 46.7, 40: 45.7, 41: 44.8, 42: 43.8,
      43: 42.9, 44: 41.9, 45: 41.0, 46: 40.0, 47: 39.0, 48: 38.1, 49: 37.1,
      50: 36.2, 51: 35.3, 52: 34.3, 53: 33.4, 54: 32.5, 55: 31.6, 56: 30.6,
      57: 29.8, 58: 28.9, 59: 28.0, 60: 27.1, 61: 26.2, 62: 25.4, 63: 24.5,
      64: 23.7, 65: 22.9, 66: 22.0, 67: 21.2, 68: 20.4, 69: 19.6, 70: 18.8,
      71: 18.0, 72: 17.2, 73: 16.4, 74: 15.6, 75: 14.8, 76: 14.1, 77: 13.3,
      78: 12.6, 79: 11.9, 80: 11.2, 81: 10.5, 82: 9.9, 83: 9.3, 84: 8.7, 85: 8.1,
      86: 7.6, 87: 7.1, 88: 6.6, 89: 6.1, 90: 5.7, 91: 5.3, 92: 4.9, 93: 4.6,
      94: 4.3, 95: 4.0, 96: 3.7, 97: 3.4, 98: 3.2, 99: 3.0, 100: 2.8, 101: 2.6,
      102: 2.5, 103: 2.3, 104: 2.2, 105: 2.1, 106: 2.1, 107: 2.1, 108: 2.0,
      109: 2.0, 110: 2.0, 111: 2.0, 112: 2.0, 113: 1.9, 114: 1.9, 115: 1.8,
      116: 1.8, 117: 1.6, 118: 1.4, 119: 1.1, 120: 1.0,
    },
    qcdAnnualLimit: 111_000,
  },

  annuities: {
    // QLAC premium cap under Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): a base
    // $200,000, adjusted like the section 415(d) limits but rounded down to a
    // multiple of $10,000, so it moves in whole ten-thousand-dollar steps.
    // Notice 2025-67 publishes the 2026 figure and it remains $210,000.
    qlacPremiumCap: 210_000,
    // IRS Pub 939 Table V — Ordinary Life Annuities, One Life — expected-return
    // multiples (remaining life expectancy in years) by age at the annuity
    // starting date. Drives the non-qualified exclusion ratio (Pub 939 General
    // Rule). Source: IRS Publication 939, Table V.
    expectedReturnMultiples: {
      50: 33.1, 51: 32.2, 52: 31.3, 53: 30.4, 54: 29.5, 55: 28.6, 56: 27.7,
      57: 26.8, 58: 25.9, 59: 25.0, 60: 24.2, 61: 23.3, 62: 22.5, 63: 21.6,
      64: 20.8, 65: 20.0, 66: 19.2, 67: 18.4, 68: 17.6, 69: 16.8, 70: 16.0,
      71: 15.3, 72: 14.6, 73: 13.9, 74: 13.2, 75: 12.5, 76: 11.9, 77: 11.2,
      78: 10.6, 79: 10.0, 80: 9.5, 81: 8.9, 82: 8.4, 83: 7.9, 84: 7.4,
      85: 6.9, 86: 6.5, 87: 6.1, 88: 5.7, 89: 5.3, 90: 5.0, 91: 4.7, 92: 4.4,
      93: 4.1, 94: 3.9, 95: 3.7,
    },
  },

  hecm: {
    // HUD HECM principal-limit factors at a 5.875% expected rate, as published
    // for 2026 (percent of home value available as the initial principal
    // limit, by age of the youngest borrower). Planning default only — the UI
    // asks for the lender-quoted line size first. Primary authority: HUD's
    // HECM PLF tables (https://www.hud.gov/hud-partners/single-family-home-equity-conversion-mortgages,
    // published as spreadsheets by age × expected rate); values here are the
    // 2026 chart summarized at https://reverse.mortgage/age-requirements
    // (net of nothing — upfront costs are modeled separately via
    // upfrontCostPct). On refresh, prefer reading the HUD tables directly.
    principalLimitFactorPctByAge: {
      62: 35.1, 65: 37.2, 70: 40.9, 75: 43.8, 80: 48.2, 85: 54.4, 90: 61.4,
    },
    plfExpectedRatePct: 5.875,
    // Note rate near the 2026 expected rate + 0.5% annual MIP — the "~7–8%
    // growth at 2026 rates" planning figure (Pfau's buffer-asset articles).
    defaultGrowthRatePct: 7.5,
    // Mortgagee Letter 2025-22: 2026 case-assignment MCA (including special
    // exception areas). HUD-validated openings only.
    maximumClaimAmount: 1_249_125,
    // ML 2017-12 / Handbook 4000.1 II.B: initial MIP 2% of MCA; annual 0.50%.
    initialMipPct: 2,
    annualMipPct: 0.5,
  },

  medicare: {
    partBStandardMonthly: 202.9,
    // CMS Final CY 2026 Part D Redesign Program Instructions §§10/100: $2,100.
    partDAnnualOutOfPocketThreshold: 2_100,
    // CMS, "2026 Medicare Parts A & B Premiums and Deductibles" (fact sheet,
    // https://www.cms.gov/newsroom/fact-sheets/2026-medicare-parts-b-premiums-deductibles,
    // retrieved 2026-09-29): per tier, the Part B "Total Monthly Premium Amount"
    // with full Part B coverage (partBTotalMonthly, read as published rather
    // than re-derived as the standard premium times applicablePct / 25, which
    // misses by cents) and the Part D income-related monthly adjustment amount
    // (partDSurchargeMonthly). The rule record usc-42-1395r-i-irmaa-applicable-percentage
    // quotes the tier-one rows.
    irmaaTiers: [
      {
        magiOver: { single: 109_000, marriedFilingJointly: 218_000 },
        applicablePct: 35,
        partBTotalMonthly: 284.1,
        partDSurchargeMonthly: 14.5,
      },
      {
        magiOver: { single: 137_000, marriedFilingJointly: 274_000 },
        applicablePct: 50,
        partBTotalMonthly: 405.8,
        partDSurchargeMonthly: 37.5,
      },
      {
        magiOver: { single: 171_000, marriedFilingJointly: 342_000 },
        applicablePct: 65,
        partBTotalMonthly: 527.5,
        partDSurchargeMonthly: 60.4,
      },
      {
        magiOver: { single: 205_000, marriedFilingJointly: 410_000 },
        applicablePct: 80,
        partBTotalMonthly: 649.2,
        partDSurchargeMonthly: 83.3,
      },
      {
        magiOver: { single: 500_000, marriedFilingJointly: 750_000 },
        applicablePct: 85,
        partBTotalMonthly: 689.9,
        partDSurchargeMonthly: 91.0,
      },
    ],
  },

  socialSecurity: {
    colaPct: 2.8,
    taxableWageBase: 184_500,
    earningsTestBelowFraAnnual: 24_480,
    earningsTestFraYearAnnual: 65_160,
    // SSDI Substantial Gainful Activity (non-blind), 2026. The determination
    // multiplies the 2000 amount of $700 by the ratio of the national average
    // wage index for 2024 to that for 1998, giving $1,694.05, rounded to
    // $1,690; it names $1,620 as the 2025 amount this supersedes. Source: SSA,
    // Cost-of-Living Increase and Other Determinations for 2026, 90 FR 49047.
    sgaMonthlyNonBlind: 1_690,
  },

  // HHS 2025 poverty guidelines (the 2026 Marketplace coverage year's) and the
  // Rev. Proc. 2025-25 Applicable Percentage Table: one object each, owned by
  // the 2026 coverage-year block in ../acaCoverageYears.ts.
  federalPovertyLine: acaCoverageYear2026.federalPovertyLine,

  aca: acaCoverageYear2026.aca,

  transferTax: {
    // Rev. Proc. 2025-32 §4.42(1): calendar-year 2026 present-interest annual
    // gift exclusion $19,000 per donee. Chapter 12 not computed at runtime.
    annualGiftExclusionPerDonee: 19_000,
    // IRC 2010(c)(3)(A) / IRS gift-tax FAQ: 2026 basic exclusion $15,000,000.
    basicExclusionAmount: 15_000_000,
  },
}
