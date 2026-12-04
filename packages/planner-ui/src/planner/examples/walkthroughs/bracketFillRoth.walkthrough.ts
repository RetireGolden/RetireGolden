import { EXAMPLE_FIXED_YEAR } from '../buildContext'
import { buildBracketFillRoth } from '../buildBracketFillRoth'
import { accountIdOfType, type Walkthrough, type WalkthroughTable, type YearResult } from './walkthrough'

/**
 * "Bracket-fill Roth conversions", years 2026 and 2029 by hand.
 *
 * Re-derived 2026-09-27 for the household as decision
 * D-BRACKET-FILL-ROTH-EXAMPLE built it, with Riley holding a Roth IRA of her
 * own, from the plan's inputs and the engine's documented contracts without
 * running the engine, and independently recomputed; the full derivation with
 * every citation is DOCS/walkthroughs/bracket-fill-roth.md (parts III and IV;
 * parts I and II derive the household before the decision). Morgan (born
 * 1953-01-01, 73 in 2026) and Riley (born 1955-01-01, 71), married filing
 * jointly, Florida; the year's headline is that the household conversion is
 * split between the two owners by their IRA balances and both shares now
 * convert, so the 22% bracket fills.
 */

// Social Security: both claimed at 67y0m. Under the January-1 rule Morgan's
// effective birth year is 1952 and Riley's is 1954, both in the 1943 to 1954
// cohort with a full retirement age of 66y0m, so each has twelve months of
// delayed retirement credit at 2/3% a month: factor 1.08. Twelve payable
// months each (both claim years are before the projection); COLA factor 1.
// Riley's own 1,944 a month exceeds half of Morgan's PIA (1,250), so no
// spousal top-up applies.
const SS_MORGAN = 2_500 * 1.08 * 12 // 32,400
const SS_RILEY = 1_800 * 1.08 * 12 // 23,328
const SOCIAL_SECURITY = SS_MORGAN + SS_RILEY // 55,728

// RMD: Morgan's first RMD year (73 for a 1953 birth) on the entered 700,000 as
// the prior December 31 balance, Uniform Lifetime Table divisor 26.5; Riley,
// 71, has none until 2028.
const RMD = 700_000 / 26.5 // 26,415.09

// QCD: 10,000 for the household, routed from the RMD; only Morgan has an RMD,
// so the whole gift comes out of his RMD and offsets income in full.
const QCD = 10_000
const NET_RMD_CASH = RMD - QCD // 16,415.09

// The Roth conversion, fill to the top of the 22% bracket (joint). The sizing
// counts only the ordinary income before the conversion (the RMD net of the
// QCD) plus Social Security's taxable share recomputed at every candidate; it
// uses the joint standard deduction 32,200 with two age-65 additions of 1,650
// and the senior deduction of 6,000 per person phased out at 6% of MAGI over
// 150,000 (once per person, so the pair runs out at 250,000). At the root the
// 85% cap on taxable Social Security binds and MAGI sits inside the senior
// phase-out, so taxable income is 1.12 × AGI − 65,500; setting it to the 24%
// bracket's lower bound 211,400 gives the household root below. The bisection
// (the contract's "$0.01") lands 0.0038 below it. Nothing the sizing reads
// depends on a Roth account, so the root is the same as before the decision.
const STANDARD_DEDUCTION = 32_200 + 2 * 1_650 // 35,500
const TAXABLE_SS_CAP = 0.85 * SOCIAL_SECURITY // 47,368.80
const BRACKET_TOP_22 = 211_400
const AGI_AT_ROOT = (BRACKET_TOP_22 + 65_500) / 1.12 // 247,232.14
const HOUSEHOLD_ROOT = AGI_AT_ROOT - TAXABLE_SS_CAP - NET_RMD_CASH // 183,448.25

// The split: the household amount the bisection landed on (its lower bound,
// traced: 0.0038 below the root), rounded half-up to cents, is shared between
// the owners in proportion to their post-RMD traditional balances in exact
// cents, largest remainder. Each slice converts into its owner's own Roth IRA,
// and both owners now have one, so the executed total is the landing's cents.
// The contract leaves the landing open by a cent, so it allows two totals a
// cent apart (183,448.24 here, or 183,448.25 at a landing of 183,448.245 or
// more); the rows downstream take the ledger's cents.
const HOUSEHOLD_LANDING = 183_448.244678974151611328125 // the bisection's lower bound
const MORGAN_WEIGHT_CENTS = Math.round((700_000 - RMD) * 100) // 67,358,491
const RILEY_WEIGHT_CENTS = 400_000 * 100 // 40,000,000
const HOUSEHOLD_CENTS = Math.round(HOUSEHOLD_LANDING * 100) // 18,344,824
const MORGAN_CENTS = Math.round((HOUSEHOLD_CENTS * MORGAN_WEIGHT_CENTS) / (MORGAN_WEIGHT_CENTS + RILEY_WEIGHT_CENTS)) // 11,509,846
const RILEY_CENTS = HOUSEHOLD_CENTS - MORGAN_CENTS // 6,834,978: a two-part largest-remainder split sums to the whole
const CONVERSION_MORGAN = MORGAN_CENTS / 100 // 115,098.46
const CONVERSION_RILEY = RILEY_CENTS / 100 // 68,349.78
const ROTH_CONVERSION = HOUSEHOLD_CENTS / 100 // 183,448.24

// Tax: ordinary income is the net RMD plus the executed conversion; the 85%
// cap on taxable Social Security binds; the senior deduction is phased out per
// person against the joint MAGI, almost to nothing; the joint 2026 brackets
// are 10% to 24,800, 12% to 100,800 and 22% to 211,400. Florida 0; no AMT.
const ORDINARY_INCOME = NET_RMD_CASH + ROTH_CONVERSION // 199,863.33
const MAGI = ORDINARY_INCOME + TAXABLE_SS_CAP // 247,232.13
const SENIOR_DEDUCTION = 2 * (6_000 - 0.06 * (MAGI - 150_000)) // 332.14
const TAXABLE_INCOME = MAGI - STANDARD_DEDUCTION - SENIOR_DEDUCTION // 211,399.99, a cent under the top
const FEDERAL_TAX = 24_800 * 0.1 + (100_800 - 24_800) * 0.12 + (TAXABLE_INCOME - 100_800) * 0.22 // 35,932.00
const TAX = FEDERAL_TAX + 0

// Medicare for two: Part B 202.90 a month each at tier 0 (the 2024 lookback
// reads the plan's seed of 0), no Part D surcharge, 250 a month of extras each.
const PART_B = 2 * 202.9 * 12 // 4,869.60
const MEDICARE_EXTRAS = 2 * 250 * 12 // 6,000
const HEALTHCARE = PART_B + MEDICARE_EXTRAS // 10,869.60
const BASE_SPENDING = 90_000 // the age-80 phase keys on Morgan and starts in 2033
const TOTAL_SPENDING = BASE_SPENDING + HEALTHCARE // 100,869.60

// Cash flow: the need after Social Security is spending plus tax less income;
// the net RMD cash is applied first and the rest, the conversion's tax
// included, is drawn from cash under the sequential order. Cash covers it.
const NET_PORTFOLIO_NEED = TOTAL_SPENDING + TAX - SOCIAL_SECURITY // 81,073.60
const CASH_DRAW = NET_PORTFOLIO_NEED - NET_RMD_CASH // 64,658.50
const WITHDRAWALS_TOTAL = CASH_DRAW + RMD // 91,073.60

// Growth: at year end on the post-flow balances; cash at 2%, the IRAs and the
// Roth IRAs at the plan default of 5%. Each slice leaves its owner's IRA and
// enters its owner's Roth IRA.
const CASH_END = (80_000 - CASH_DRAW) * 1.02 // 15,648.33
const IRA_MORGAN_END = (700_000 - RMD - CONVERSION_MORGAN) * 1.05 // 586,410.77
const IRA_RILEY_END = (400_000 - CONVERSION_RILEY) * 1.05 // 348,232.73
const ROTH_END = (50_000 + CONVERSION_MORGAN) * 1.05 // 173,353.38
const ROTH_RILEY_END = (0 + CONVERSION_RILEY) * 1.05 // 71,767.27
const INVESTABLE = CASH_END + IRA_MORGAN_END + IRA_RILEY_END + ROTH_END + ROTH_RILEY_END // 1,195,412.48

/** The household amount is sized by bisection to $0.01, returning the lower bound: at or below the root, never above. */
const BISECTION_TOLERANCE = 0.01
/**
 * The executed total is the landing rounded half up to the cent, so it lies
 * in (root − 0.015, root + 0.005): written as root − 0.005 within $0.01, a
 * band both allowed cent values fall inside. (Held to $0.01 of a cent value
 * instead, binary64 would put the other allowed value a hair outside.)
 */
const CONVERSION_CENT_TOLERANCE = 0.01

// Bridge the 2026 closes to 2029 using the bisection and fixed-point
// contracts derived independently in DOCS/walkthroughs/bracket-fill-roth.md, part V.
// Published 2027 tax/CMS parameters project two years to 2029. Cash flows
// and Medicare extras grow three years from 2026. The independently derived
// numerical traces and bridge closes are in the source worksheet, part V.
const INFL_2029 = 1.025 * 1.025 * 1.025
const HEALTH_2029 = 1.055 * 1.055 * 1.055
const CONVERSION_2027_MORGAN = 119_617.68
const CONVERSION_2027_RILEY = 73_932.8
const CONVERSION_2028_MORGAN = 112_132.4
const CONVERSION_2028_RILEY = 83_116.65
const IRA_MORGAN_OPEN_2029 = 174_942.22364515267
const IRA_RILEY_CLOSE_2027 = (IRA_RILEY_END - CONVERSION_2027_RILEY) * 1.05
const IRA_RILEY_OPEN_2029 = (IRA_RILEY_CLOSE_2027 - IRA_RILEY_CLOSE_2027 / 26.5 - CONVERSION_2028_RILEY) * 1.05
const ROTH_OPEN_2029 = ((ROTH_END + CONVERSION_2027_MORGAN) * 1.05 + CONVERSION_2028_MORGAN) * 1.05
const ROTH_RILEY_OPEN_2029 = ((ROTH_RILEY_END + CONVERSION_2027_RILEY) * 1.05 + CONVERSION_2028_RILEY) * 1.05
const SS_MORGAN_2029 = SS_MORGAN * INFL_2029
const SS_RILEY_2029 = SS_RILEY * INFL_2029
const SOCIAL_SECURITY_2029 = SOCIAL_SECURITY * INFL_2029
const RMD_MORGAN_2029 = IRA_MORGAN_OPEN_2029 / 23.7
const RMD_RILEY_2029 = IRA_RILEY_OPEN_2029 / 25.5
const RMD_2029 = RMD_MORGAN_2029 + RMD_RILEY_2029
const QCD_2029 = 10_000 * INFL_2029
const NET_RMD_CASH_2029 = RMD_2029 - QCD_2029
const TAXABLE_SS_CAP_2029 = 0.85 * SOCIAL_SECURITY_2029
const STANDARD_DEDUCTION_2029 = (33_200 + 2 * 1_700) * (1.025 * 1.025)
const BRACKET_10_TOP_2029 = 25_600 * (1.025 * 1.025)
const BRACKET_12_TOP_2029 = 104_050 * (1.025 * 1.025)
const BRACKET_TOP_22_2029 = 218_250 * (1.025 * 1.025)
const HOUSEHOLD_ROOT_2029 = BRACKET_TOP_22_2029 + STANDARD_DEDUCTION_2029 - TAXABLE_SS_CAP_2029 - NET_RMD_CASH_2029

const HOUSEHOLD_LANDING_2029 = 212_138.6796831898 // the bisection's lower bound
const HOUSEHOLD_CENTS_2029 = Math.round(HOUSEHOLD_LANDING_2029 * 100)
const MORGAN_WEIGHT_CENTS_2029 = Math.round((IRA_MORGAN_OPEN_2029 - RMD_MORGAN_2029) * 100)
const RILEY_WEIGHT_CENTS_2029 = Math.round((IRA_RILEY_OPEN_2029 - RMD_RILEY_2029) * 100)
const MORGAN_CENTS_2029 = Math.round((HOUSEHOLD_CENTS_2029 * MORGAN_WEIGHT_CENTS_2029) / (MORGAN_WEIGHT_CENTS_2029 + RILEY_WEIGHT_CENTS_2029))
const RILEY_CENTS_2029 = HOUSEHOLD_CENTS_2029 - MORGAN_CENTS_2029
const CONVERSION_2029 = HOUSEHOLD_CENTS_2029 / 100

const TAX_AT_CEILING_2029 = BRACKET_10_TOP_2029 * 0.1 + (BRACKET_12_TOP_2029 - BRACKET_10_TOP_2029) * 0.12 + (BRACKET_TOP_22_2029 - BRACKET_12_TOP_2029) * 0.22

const MEDICARE_PREMIUMS_2029 = 2 * (418.8 * 12 + 39.7 * 12) * (1.055 * 1.055)
const IRMAA_SURCHARGE_2029 = 2 * ((418.8 - 209.4) * 12 + 39.7 * 12) * (1.055 * 1.055)
const HEALTHCARE_2029 = MEDICARE_PREMIUMS_2029 + MEDICARE_EXTRAS * HEALTH_2029
const BASE_SPENDING_2029 = BASE_SPENDING * INFL_2029
const TOTAL_SPENDING_2029 = BASE_SPENDING_2029 + HEALTHCARE_2029
const IRMAA_TIER_3_FLOOR_2029 = 354_000 * (1.025 * 1.025)

const MAGI_2029 = (CONVERSION_2029 + TOTAL_SPENDING_2029 - SOCIAL_SECURITY_2029 + TAXABLE_SS_CAP_2029 + TAX_AT_CEILING_2029 - 0.24 * (STANDARD_DEDUCTION_2029 + BRACKET_TOP_22_2029)) / 0.76
const TAX_2029 = TAX_AT_CEILING_2029 + 0.24 * (MAGI_2029 - STANDARD_DEDUCTION_2029 - BRACKET_TOP_22_2029) + 0
const NET_PORTFOLIO_NEED_2029 = TOTAL_SPENDING_2029 + TAX_2029 - SOCIAL_SECURITY_2029
const WITHDRAWALS_TRADITIONAL_2029 = MAGI_2029 - CONVERSION_2029 - TAXABLE_SS_CAP_2029 + QCD_2029
const IRA_RILEY_END_2029 = (IRA_MORGAN_OPEN_2029 + IRA_RILEY_OPEN_2029 - CONVERSION_2029 - WITHDRAWALS_TRADITIONAL_2029) * 1.05
const ROTH_END_2029 = (ROTH_OPEN_2029 + MORGAN_CENTS_2029 / 100) * 1.05
const ROTH_RILEY_END_2029 = (ROTH_RILEY_OPEN_2029 + RILEY_CENTS_2029 / 100) * 1.05
const INVESTABLE_2029 = 0 + 0 + IRA_RILEY_END_2029 + ROTH_END_2029 + ROTH_RILEY_END_2029

const SOCIAL_SECURITY_2027 = SOCIAL_SECURITY * 1.025
const TOTAL_SPENDING_2027 = BASE_SPENDING * 1.025 + 2 * 209.4 * 12 + MEDICARE_EXTRAS * 1.055
const TAX_AT_CEILING_2027 = 25_600 * 0.1 + (104_050 - 25_600) * 0.12 + (218_250 - 104_050) * 0.22
const MAGI_2027 = (193_550.48 + TOTAL_SPENDING_2027 - SOCIAL_SECURITY_2027 - CASH_END + 0.85 * SOCIAL_SECURITY_2027 + TAX_AT_CEILING_2027 - 0.24 * (36_600 + 218_250)) / 0.76

/**
 * The bands the published contracts give. The funding fixed point is
 * accepted within 0.005 of its residual, and each drawn dollar costs 24%, so
 * the draw sits within 0.005 / 0.76 = 1/152 of the exact root, as do MAGI and
 * the withdrawals (2027's MAGI too); grown at 5% for the year-end balances,
 * 1.05/152. Tax and the need move by 24% of the draw's band and keep half a
 * cent.
 */
const DRAW_FIXED_POINT_TOLERANCE = 0.0066
/** Where the executed conversion's cents come from: the contract leaves them open by one cent, the traced landing picks one. */
const CENTS_SOURCE = "the executed conversion's cents from the traced sizeRothConversion lower bound (body)"
/** Where the fixed point's band comes from. */
const FIXED_POINT_SOURCE = 'annualFundingFixedPoint.ts; projection/moneyTolerance.ts (the half-cent residual)'
const DRAW_FIXED_POINT_GROWN_TOLERANCE = 0.007

const TABLE_2029: WalkthroughTable = {
  year: 2029,
  why: "Three years on (2027 and 2028 bridged in the derivation): both spouses take RMDs and the gift is shared between them by RMD size; the household conversion is split by IRA balance and both shares convert, so the bracket fills again; the senior deduction has ended; Medicare is priced on 2027's MAGI, which carries that year's filled bracket and its first large IRA draw, at the second income-surcharge tier; and, with the cash gone since 2027, the year's need is drawn from the IRAs above the filled bracket, taxed at 24%, emptying Morgan's IRA, as a fixed point the ledger accepts within half a cent of balancing.",
  rows: [
      { key: 'age-morgan', label: "Morgan's age attained", hand: 76, unit: 'count', derivation: '2029 − 1953', contract: 'PersonYearState.ageAttained', select: (year, plan) => year.people.find((p) => p.personId === personId(plan, 0))?.ageAttained },
      { key: 'age-riley', label: "Riley's age attained", hand: 74, unit: 'count', derivation: '2029 − 1955', contract: 'PersonYearState.ageAttained', select: (year, plan) => year.people.find((p) => p.personId === personId(plan, 1))?.ageAttained },
      { key: 'filing-status', label: 'Filing status', hand: 'marriedFilingJointly', derivation: 'both alive', contract: 'YearResult.filingStatus', select: (year) => year.filingStatus },
      { key: 'ss-morgan', label: "Morgan's Social Security", hand: SS_MORGAN_2029, derivation: '2,500 × 1.08 × 12 × 1.025³ (the COLA factor from the start year)', contract: 'worksheets social-security-benefit-annual, social-security-cola-factor', select: (year, plan) => streamOf(year, plan, 0) },
      { key: 'ss-riley', label: "Riley's Social Security", hand: SS_RILEY_2029, derivation: '1,800 × 1.08 × 12 × 1.025³; the spousal candidate is not larger than her own benefit', contract: 'worksheets social-security-benefit-annual, social-security-spousal-top-up', select: (year, plan) => streamOf(year, plan, 1) },
      { key: 'social-security', label: 'Social Security, gross for the year', hand: SOCIAL_SECURITY_2029, derivation: '55,728 × 1.025³', contract: 'YearIncomes.socialSecurity', select: (year) => year.incomes.socialSecurity },
      { key: 'income-total', label: 'Total income', hand: SOCIAL_SECURITY_2029, derivation: 'Social Security only', contract: 'worksheet income-total-annual', select: (year) => year.incomes.total },
      { key: 'rmd', label: 'Required minimum distributions, both IRAs', hand: RMD_2029, derivation: "Morgan’s independently traced 2028 close / 23.7 plus Riley’s 2028 close / 25.5. The bridge and exact-cent splits are in DOCS/walkthroughs/bracket-fill-roth.md part V.", contract: 'worksheet rmd-uniform-lifetime-divisor; simulate.ts (prior December 31 balances)', select: (year) => year.rmd },
      { key: 'qcd', label: 'Qualified charitable distribution', hand: QCD_2029, derivation: "10,000 × 1.025³ = 10,768.90625, shared in proportion to each owner’s RMD.", contract: 'strategiesSchema.qcdAnnual; annualLegacyQcdGiftPlan (attribution across owners); worksheet qcd-limit-and-age-proxy', select: (year) => year.qcd },
      { key: 'conversion-sized', label: 'Household conversion amount (sized)', hand: HOUSEHOLD_ROOT_2029, tolerance: BISECTION_TOLERANCE, bound: 'below', derivation: "(218,250 + 36,600) × 1.025² − 0.85 × Social Security − net RMD cash. No senior deduction in 2029. The closed root is 212,138.680509; bisection returns the lower bound.", contract: 'YearResult.aggregateRothConversionAllocationDesired; rothConversion.ts#sizeRothConversion (to $0.01, the lower bound); params/index.ts#indexFederalTaxPack', select: (year) => year.aggregateRothConversionAllocationDesired },
      { key: 'roth-conversion', label: 'Roth conversion executed (both spouses)', hand: HOUSEHOLD_ROOT_2029 - 0.005, tolerance: CONVERSION_CENT_TOLERANCE, derivation: "The independent trace lands at 212,138.679683, rounding half up to 21,213,868 cents. Largest remainder splits Morgan 9,784,162 cents and Riley 11,429,706 cents. The row retains the contract’s cent band around the closed root.", contract: 'YearResult.rothConversion (the per-owner split, in exact cents); rothConversion.ts#sizeRothConversion (the traced lower bound, body); worksheets exact-cent-pro-rata-half-up, exact-cent-largest-remainder-slices', select: (year) => year.rothConversion },
      { key: 'magi', label: 'Modified adjusted gross income', hand: MAGI_2029, tolerance: DRAW_FIXED_POINT_TOLERANCE, derivation: "(Executed conversion + spending − Social Security + capped taxable Social Security + tax at bracket ceiling − 24% × (standard deduction + ceiling)) / 0.76. Each extra IRA dollar is drawn to fund its own 24% tax.", contract: 'worksheet medicare-magi-composition; YearResult.magi; annualFundingFixedPoint.ts (accepted within 0.005 of its residual); projection/moneyTolerance.ts', select: (year) => year.magi },
      { key: 'tax', label: 'Income tax (federal plus Florida)', hand: TAX_2029, derivation: "Use 2027 joint brackets grown by 1.025². Tax up to the 22% ceiling is 38,976.08625; add 24% of taxable income above that ceiling. No senior deduction after 2028; Florida zero.", contract: 'worksheets federal-ordinary-bracket-tax, tax-total-annual; tax/federalTax.ts#seniorDeductionAmount (year > lastApplicableYear)', select: (year) => year.tax },
      { key: 'amt', label: 'Alternative minimum tax', hand: 0, derivation: "AMTI less published joint exemption 144,700 × 1.025², taxed at 26% below the indexed 28% breakpoint. Tentative minimum remains below regular tax.", contract: 'worksheet federal-amt-screen', select: (year) => year.amt },
      { key: 'penalties', label: 'Penalties', hand: 0, derivation: 'both RMDs taken; both past 59½; a conversion is never penalized', contract: 'worksheet tax-penalties-annual', select: (year) => year.penalties },
      { key: 'realized-gains', label: 'Realized capital gains', hand: 0, derivation: 'no taxable account', contract: 'worksheet tax-realized-gains-annual', select: (year) => year.realizedGains },
      { key: 'ltcg-zero-headroom', label: 'Room left in the 0% capital-gain band', hand: 0, derivation: "Ordinary taxable income exceeds the published 2027 joint zero-rate maximum 102,100 × 1.025², leaving no room.", contract: 'worksheet year-result-ltcg-zero-headroom', select: (year) => year.ltcgZeroHeadroom },
      { key: 'irmaa-lookback-year', label: 'IRMAA lookback year', hand: 2027, unit: 'year', derivation: '2029 − 2', contract: 'worksheet medicare-irmaa-two-year-lookback', select: (year) => year.irmaaLookbackMagiYear },
      { key: 'irmaa-lookback-source', label: 'IRMAA lookback source', hand: 'projected', derivation: '2027 is in the ledger', contract: 'YearResult.irmaaLookbackMagiSource', select: (year) => year.irmaaLookbackMagiSource },
      { key: 'irmaa-lookback-magi', label: 'IRMAA lookback MAGI', hand: MAGI_2027, tolerance: DRAW_FIXED_POINT_TOLERANCE, derivation: "The independent 2027 fixed-point MAGI is 327,465.228464; the 2029 premium uses that year.", contract: 'YearResult.irmaaLookbackMagi; ' + FIXED_POINT_SOURCE, select: (year) => year.irmaaLookbackMagi },
      { key: 'irmaa-tier', label: 'IRMAA tier', hand: 2, unit: 'count', derivation: "2027 MAGI lies above 282,000 × 1.025² and below 354,000 × 1.025², so tier 2.", contract: 'params/index.ts#irmaaTierForMagi, #irmaaTierThreshold; worksheet medicare-irmaa-first-tier-boundary (the method)', select: (year) => year.irmaaTier },
      { key: 'irmaa-next-threshold', label: 'Next IRMAA threshold', hand: IRMAA_TIER_3_FLOOR_2029, derivation: "Published 2027 tier-three joint floor 354,000 × 1.025² = 371,921.25.", contract: 'YearResult.irmaaNextTierThreshold; rule record usc-42-1395r-i-5-C-top-irmaa-threshold-frozen', select: (year) => year.irmaaNextTierThreshold ?? undefined },
      { key: 'medicare-premiums', label: 'Medicare premiums, both', hand: MEDICARE_PREMIUMS_2029, derivation: "Two people × 12 × (published 2027 tier-two Part B 418.80 + Part D surcharge 39.70) × 1.055² = 12,247.7271.", contract: 'tax/medicare.ts#medicareAnnualPremiumPerPerson; registry usc-42-1395r-i-irmaa-applicable-percentage; worksheets medicare-irmaa-first-tier-boundary (the tier table), medicare-base-part-b-premium', select: (year) => year.medicarePremiums },
      { key: 'irmaa-surcharge', label: 'IRMAA surcharge', hand: IRMAA_SURCHARGE_2029, derivation: "Two × 12 × (418.80 − 209.40 + 39.70) × 1.055² = 6,654.10866.", contract: 'YearResult.irmaaSurcharge', select: (year) => year.irmaaSurcharge },
      { key: 'base-spending', label: 'Base spending', hand: BASE_SPENDING_2029, derivation: '90,000 × 1.025³; the age-80 phase keys on Morgan and starts in 2033', contract: 'worksheet spending-base-annual', select: (year) => year.expenses.baseSpending },
      { key: 'healthcare', label: 'Healthcare', hand: HEALTHCARE_2029, derivation: "Projected published premiums 12,247.7271 + user-entered extras 6,000 × 1.055³ = 19,293.17535.", contract: 'worksheet spending-healthcare-annual', select: (year) => year.expenses.healthcare },
      { key: 'spending-total', label: 'Total spending', hand: TOTAL_SPENDING_2029, derivation: "90,000 × 1.025³ + healthcare = 116,213.3316.", contract: 'worksheet spending-total-annual', select: (year) => year.expenses.total },
      { key: 'portfolio-need', label: 'Portfolio need after income', hand: NET_PORTFOLIO_NEED_2029, derivation: '116,213.33 + tax 67,578.52 − Social Security 60,012.96', contract: 'worksheet portfolio-need-annual; ' + CENTS_SOURCE, select: (year) => year.netPortfolioNeed },
      { key: 'withdrawal-cash', label: 'Withdrawn from cash', hand: 0, derivation: 'the cash account has been empty since 2027', contract: 'worksheet withdrawals-by-category-annual', select: (year) => year.withdrawals.cash },
      { key: 'withdrawal-traditional', label: 'Withdrawn from the IRAs', hand: WITHDRAWALS_TRADITIONAL_2029, tolerance: DRAW_FIXED_POINT_TOLERANCE, derivation: "Gross RMD plus the need draw; equivalently MAGI − executed conversion − taxable Social Security + QCD. Morgan’s remaining balance is drawn first, then Riley’s; the half-cent residual supplies the stated tolerance.", contract: 'worksheets withdrawals-by-category-annual; withdrawalStrategySchema sequential order; ' + FIXED_POINT_SOURCE, select: (year) => year.withdrawals.traditional },
      { key: 'withdrawal-roth', label: 'Withdrawn from the Roth IRAs', hand: 0, derivation: 'the conversion is not a withdrawal', contract: 'YearWithdrawals.total composition', select: (year) => year.withdrawals.roth },
      { key: 'withdrawal-total', label: 'Total withdrawals', hand: WITHDRAWALS_TRADITIONAL_2029, tolerance: DRAW_FIXED_POINT_TOLERANCE, derivation: "Gross RMD plus need-based IRA draw; equivalently MAGI − conversion − taxable Social Security + QCD. The half-cent residual contract supplies the stated tolerance.", contract: 'worksheet withdrawals-total-annual; ' + CENTS_SOURCE, select: (year) => year.withdrawals.total },
      { key: 'surplus', label: 'Surplus invested', hand: 0, derivation: "Social Security plus net RMD cash is below total spending plus tax; there is no surplus.", contract: 'worksheet surplus-invested-annual', select: (year) => year.surplusInvested },
      { key: 'shortfall', label: 'Shortfall', hand: 0, derivation: "The combined remaining IRAs cover the full draw; Riley’s IRA retains a positive balance.", contract: 'worksheet spending-shortfall-annual', select: (year) => year.shortfall },
      { key: 'balance-cash', label: 'Cash, year end', hand: 0, derivation: 'empty since 2027', contract: 'worksheet accounts-balance-per-account-annual', select: (year, plan) => year.balances[accountIdOfType(plan, 'cash')] },
      { key: 'balance-ira-morgan', label: "Morgan's traditional IRA, year end", hand: 0, derivation: "Morgan’s opening IRA less his RMD, conversion and first-in-order need draw is exhausted; Riley’s account funds the remainder.", contract: 'worksheet accounts-balance-per-account-annual; annualWithdrawalPlanning.ts (the order within a category)', select: (year, plan) => year.balances[traditionalOf(plan, 0)] },
      { key: 'balance-ira-riley', label: "Riley's traditional IRA, year end", hand: IRA_RILEY_END_2029, tolerance: DRAW_FIXED_POINT_GROWN_TOLERANCE, derivation: "(Both IRA openings − executed conversion − all traditional withdrawals) × 1.05. Openings are independently traced in part V.", contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[traditionalOf(plan, 1)] },
      { key: 'balance-roth', label: "Morgan's Roth IRA, year end", hand: ROTH_END_2029, derivation: "(Morgan’s 2028 Roth close + his 97,841.62 conversion) × 1.05 = 565,510.298805.", contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[accountIdOfType(plan, 'roth')] },
      { key: 'balance-roth-riley', label: "Riley's Roth IRA, year end", hand: ROTH_RILEY_END_2029, derivation: "(Riley’s 2028 Roth close + her 114,297.06 conversion) × 1.05 = 380,314.062001.", contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[rothOf(plan, 1)] },
      { key: 'investable', label: 'Investable total', hand: INVESTABLE_2029, tolerance: DRAW_FIXED_POINT_GROWN_TOLERANCE, derivation: "Riley’s remaining IRA plus the two grown Roth accounts; cash and Morgan’s IRA are zero.", contract: 'worksheet accounts-investable-total-annual; ' + CENTS_SOURCE, select: (year) => year.investableTotal },
      { key: 'net-worth', label: 'Net worth', hand: INVESTABLE_2029, tolerance: DRAW_FIXED_POINT_GROWN_TOLERANCE, derivation: "Investable assets only.", contract: 'worksheet accounts-net-worth-annual; ' + CENTS_SOURCE, select: (year) => year.netWorth },
  ],
}

type BuiltPlan = ReturnType<Walkthrough['build']>
const personId = (plan: BuiltPlan, index: 0 | 1) => plan.household.people[index]!.id
const streamOf = (year: YearResult, plan: BuiltPlan, index: 0 | 1) =>
  year.socialSecurityStreams?.find((stream) => stream.personId === personId(plan, index))?.annualAmount
const ownedAccountOf = (plan: BuiltPlan, type: 'traditional' | 'roth', index: 0 | 1) => {
  const account = plan.accounts.find((a) => a.type === type && a.ownerPersonId === personId(plan, index))
  if (!account) throw new Error(`no ${type} account for person ${index}`)
  return account.id
}
const traditionalOf = (plan: BuiltPlan, index: 0 | 1) => ownedAccountOf(plan, 'traditional', index)
const rothOf = (plan: BuiltPlan, index: 0 | 1) => ownedAccountOf(plan, 'roth', index)

export const BRACKET_FILL_ROTH_WALKTHROUGH: Walkthrough = {
  id: 'bracket-fill-roth',
  title: 'Bracket-fill Roth conversions',
  exampleId: 'bracket-fill-roth',
  review: 'DOCS/walkthroughs/REVIEW-2026-09-27.md',
  inputs:
    'Morgan (born 1953-01-01, planning to 92) and Riley (born 1955-01-01, planning to 94), married filing jointly, Florida. Cash reserve 80,000 at 2%; Morgan\'s traditional IRA 700,000, Riley\'s traditional IRA 400,000, Morgan\'s Roth IRA 50,000 and Riley\'s Roth IRA 0, all at the plan default return of 5%. Social Security PIAs of 2,500 (Morgan) and 1,800 (Riley) a month, each claimed at 67. Roth conversions filled to the top of the 22% bracket from 2026 to 2034 and a 10,000 qualified charitable distribution each year. Spending 90,000 a year, cut to 85% from Morgan\'s age 80, plus 250 a month of Medicare extras each. Inflation 2.5%, healthcare inflation 5.5%; no market series.',
  contractNotes: [
    'This historical hand worksheet explicitly uses fixed 2.5% COLA. The current library example uses matchInflation, including the announced 3.6% step into 2027; its later-year figures differ.',
    'The conversion is sized once for the household, then split between the owners in proportion to their traditional balances after the RMD, in exact cents; each share can convert only into that owner\'s own Roth IRA. Both spouses hold one, so both shares convert (in 2026, Morgan 115,098.46 and Riley 68,349.78) and taxable income ends a cent under the top of the 22% bracket the strategy targets. Until decision D-BRACKET-FILL-ROTH-EXAMPLE Riley held no Roth IRA, her share was dropped, and the bracket was never filled.',
    'Riley\'s full retirement age is 66y0m because a January-1 birth counts as the prior calendar year (1954); read as 1955 it would be 66y2m and her benefit 23,040 instead of 23,328. Age attained, the RMD start and the Medicare months use the calendar year.',
    'The 2026 senior deduction of 6,000 is phased out per person at 6% of the joint MAGI over 150,000, so a couple loses both at 250,000 of MAGI, not 350,000; at 247,232.13 only 332.14 is left.',
    'The household\'s 10,000 charitable distribution is routed from the RMD, and only Morgan has one in 2026, so the whole gift leaves his IRA and Riley gives nothing.',
    'The spending cut at 80 keys on the primary person, Morgan, and first applies in 2033.',
    'The first projection year is a full calendar year on the entered balances; both PIAs are read in start-year dollars (COLA factor 1); cash growth is untaxed; Florida\'s zero has no field; the funding fixed point is seeded with the pre-tax need and converges on its second evaluation.',
    'The household conversion amount is sized by bisection to $0.01 below the exact root, so that row carries a one-sided $0.01 tolerance. With two owners converting, the executed total is that amount rounded half up to the cent, so it can sit half a cent above the root or a cent and a half below it: both years hold it in that band. The contract leaves the cents open by one, so the rows downstream take the ledger\'s cents, which the bisection\'s traced lower bound fixes (in 2026 by 0.00032 of a dollar); they name that source.',
    'The need-based draw that follows the conversion is sized after it, so in the years the cash no longer covers the need (from 2027) the draw lands above the filled bracket, taxed at 24%, and the projection warns that spending withdrawals pushed income above the conversion target, which is now true.',
  ],
  tables: [{
    year: EXAMPLE_FIXED_YEAR,
    why: 'The first projection year: Morgan\'s first required distribution with the charitable gift taken from it, a household conversion sized to the top of the 22% bracket and executed for both spouses into their own Roth IRAs, two senior deductions phased out almost to nothing against the joint MAGI, and Medicare for two at tier 0.',
    rows: [
      { key: 'age-morgan', label: "Morgan's age attained", hand: 73, unit: 'count', derivation: '2026 − 1953', contract: 'PersonYearState.ageAttained', select: (year, plan) => year.people.find((p) => p.personId === personId(plan, 0))?.ageAttained },
      { key: 'age-riley', label: "Riley's age attained", hand: 71, unit: 'count', derivation: '2026 − 1955', contract: 'PersonYearState.ageAttained', select: (year, plan) => year.people.find((p) => p.personId === personId(plan, 1))?.ageAttained },
      { key: 'filing-status', label: 'Filing status', hand: 'marriedFilingJointly', derivation: 'household status with both alive', contract: 'YearResult.filingStatus', select: (year) => year.filingStatus },
      { key: 'ss-morgan', label: "Morgan's Social Security", hand: SS_MORGAN, derivation: '2,500 × 1.08 (12 months of delayed credit past FRA 66y0m) × 12 × COLA factor 1', contract: 'worksheets social-security-benefit-annual, delayed-retirement-credit-factor; nra.ts (January-1 rule, 1943–1954 cohort)', select: (year, plan) => streamOf(year, plan, 0) },
      { key: 'ss-riley', label: "Riley's Social Security", hand: SS_RILEY, derivation: '1,800 × 1.08 (effective birth year 1954, FRA 66y0m, 12 months of delayed credit) × 12; own 1,944 a month exceeds half of Morgan\'s PIA, so no spousal top-up', contract: 'worksheets social-security-benefit-annual, dual-entitlement-composition; nra.ts#effectiveBirthYear', select: (year, plan) => streamOf(year, plan, 1) },
      { key: 'social-security', label: 'Social Security, household', hand: SOCIAL_SECURITY, derivation: '32,400 + 23,328', contract: 'YearIncomes.socialSecurity', select: (year) => year.incomes.socialSecurity },
      { key: 'income-total', label: 'Total income', hand: SOCIAL_SECURITY, derivation: 'Social Security only', contract: 'worksheet income-total-annual', select: (year) => year.incomes.total },
      { key: 'rmd', label: 'Required minimum distribution (Morgan)', hand: RMD, derivation: '700,000 ÷ 26.5; Riley, 71, has none until 2028', contract: 'worksheet rmd-uniform-lifetime-divisor; params/index.ts#rmdStartAgeForBirthYear (the owner path: 73 for births 1951 to 1959) and domain rules §6', select: (year) => year.rmd },
      { key: 'qcd', label: 'Qualified charitable distribution', hand: QCD, derivation: '10,000 × inflation factor 1, all from Morgan\'s RMD, offsetting income in full', contract: 'worksheets qcd-limit-and-age-proxy, qcd-income-offset-qualified-slice', select: (year) => year.qcd },
      { key: 'conversion-sized', label: 'Conversion sized for the household', hand: HOUSEHOLD_ROOT, tolerance: BISECTION_TOLERANCE, bound: 'below', derivation: '(211,400 + 65,500) ÷ 1.12 − 47,368.80 − 16,415.09 = 183,448.25: the amount that brings joint taxable income to the top of the 22% bracket with the 85% cap binding and both senior deductions in phase-out; sized by bisection to $0.01 below', contract: 'YearResult.aggregateRothConversionAllocationDesired; strategies/rothConversion.ts (topOfBracket by bisection)', select: (year) => year.aggregateRothConversionAllocationDesired },
      { key: 'roth-conversion', label: 'Roth conversion executed (both spouses)', hand: HOUSEHOLD_ROOT - 0.005, tolerance: CONVERSION_CENT_TOLERANCE, derivation: 'the bisection lands at 183,448.2447 (its lower bound), 18,344,824 cents, split by the two IRAs\' post-RMD balances (67,358,491 : 40,000,000 cents, largest remainder): Morgan 115,098.46 into his Roth IRA and Riley 68,349.78 into hers, 183,448.24 in all; a landing at or above 183,448.245 would give 183,448.25, so the row holds the band from the root less 1.5 cents to the root plus half a cent, and its value is that band\'s centre, not a published figure: the engine executes 183,448.24', contract: 'worksheets exact-cent-pro-rata-half-up, exact-cent-largest-remainder-slices, roth-conversion-annual; registry irc-408-d-3-A-i-conversion-benefits-the-distributee; YearResult.rothConversion', select: (year) => year.rothConversion },
      { key: 'magi', label: 'Modified adjusted gross income', hand: MAGI, derivation: '16,415.09 net RMD + 183,448.24 conversion + 47,368.80 taxable Social Security (the 85% cap binds)', contract: 'worksheets federal-taxable-social-security-tiers, medicare-magi-composition; YearResult.magi; ' + CENTS_SOURCE, select: (year) => year.magi },
      { key: 'tax', label: 'Income tax (federal plus Florida)', hand: TAX, derivation: 'taxable income 247,232.13 − 35,500 − 332.14 (two senior deductions, almost gone) = 211,399.99; 10% of 24,800 + 12% of 76,000 + 22% of 110,599.99 = 35,932.00; Florida 0', contract: 'worksheets federal-standard-deduction-age-65, federal-ordinary-bracket-tax, tax-total-annual; tax/federalTax.ts#seniorDeductionAmount; ' + CENTS_SOURCE, select: (year) => year.tax },
      { key: 'amt', label: 'Alternative minimum tax', hand: 0, derivation: 'AMTI 247,232.13 − exemption 140,200 = 107,032.13 × 26% = 27,828.35, below the regular tax', contract: 'worksheet federal-amt-screen', select: (year) => year.amt },
      { key: 'penalties', label: 'Penalties', hand: 0, derivation: 'RMD fully taken; a conversion is never penalized', contract: 'worksheet tax-penalties-annual', select: (year) => year.penalties },
      { key: 'realized-gains', label: 'Realized capital gains', hand: 0, derivation: 'no taxable account', contract: 'worksheet tax-realized-gains-annual', select: (year) => year.realizedGains },
      { key: 'ltcg-zero-headroom', label: 'Room left in the 0% capital-gain band', hand: 0, derivation: 'taxable income 211,399.99 already exceeds the joint 15% breakpoint 98,900', contract: 'worksheet year-result-ltcg-zero-headroom', select: (year) => year.ltcgZeroHeadroom },
      { key: 'irmaa-lookback-year', label: 'IRMAA lookback year', hand: 2024, unit: 'year', derivation: '2026 − 2', contract: 'worksheets medicare-irmaa-two-year-lookback, irmaa-lookback-selection', select: (year) => year.irmaaLookbackMagiYear },
      { key: 'irmaa-lookback-source', label: 'IRMAA lookback source', hand: 'planFallback', derivation: '2024 is before the ledger and no historical MAGI is entered', contract: 'YearResult.irmaaLookbackMagiSource', select: (year) => year.irmaaLookbackMagiSource },
      { key: 'irmaa-lookback-magi', label: 'IRMAA lookback MAGI', hand: 0, derivation: 'the example baseline seeds recentAnnualMagi at 0', contract: 'YearResult.irmaaLookbackMagi', select: (year) => year.irmaaLookbackMagi },
      { key: 'irmaa-tier', label: 'IRMAA tier', hand: 0, unit: 'count', derivation: '0 is not above the joint tier-1 floor of 218,000', contract: 'worksheet medicare-irmaa-first-tier-boundary', select: (year) => year.irmaaTier },
      { key: 'irmaa-next-threshold', label: 'Next IRMAA threshold', hand: 218_000, derivation: 'the joint tier-1 floor × inflation factor 1', contract: 'YearResult.irmaaNextTierThreshold', select: (year) => year.irmaaNextTierThreshold ?? undefined },
      { key: 'medicare-premiums', label: 'Medicare premiums (both)', hand: PART_B, derivation: '2 × 202.90 × 12 at tier 0; no Part D surcharge', contract: 'worksheet medicare-base-part-b-premium; YearResult.medicarePremiums', select: (year) => year.medicarePremiums },
      { key: 'irmaa-surcharge', label: 'IRMAA surcharge', hand: 0, derivation: 'tier 0', contract: 'YearResult.irmaaSurcharge', select: (year) => year.irmaaSurcharge },
      { key: 'base-spending', label: 'Base spending', hand: BASE_SPENDING, derivation: '90,000 × inflation factor 1; the age-80 cut keys on Morgan (73) and starts in 2033', contract: 'worksheet spending-base-annual; expensePhaseSchema.fromAge', select: (year) => year.expenses.baseSpending },
      { key: 'healthcare', label: 'Healthcare', hand: HEALTHCARE, derivation: '4,869.60 Part B + 2 × 250 × 12 extras', contract: 'worksheet spending-healthcare-annual', select: (year) => year.expenses.healthcare },
      { key: 'spending-total', label: 'Total spending', hand: TOTAL_SPENDING, derivation: '90,000 + 10,869.60', contract: 'worksheet spending-total-annual', select: (year) => year.expenses.total },
      { key: 'portfolio-need', label: 'Portfolio need after income', hand: NET_PORTFOLIO_NEED, derivation: '100,869.60 + tax 35,932.00 − Social Security 55,728', contract: 'worksheet portfolio-need-annual; ' + CENTS_SOURCE, select: (year) => year.netPortfolioNeed },
      { key: 'withdrawal-cash', label: 'Withdrawn from cash', hand: CASH_DRAW, derivation: '81,073.60 − 16,415.09 net RMD cash; the conversion\'s tax rides this draw; cash covers it', contract: 'worksheet withdrawals-by-category-annual; withdrawalStrategySchema sequential order; ' + CENTS_SOURCE, select: (year) => year.withdrawals.cash },
      { key: 'withdrawal-traditional', label: 'Withdrawn from the IRAs', hand: RMD, derivation: 'the gross RMD, QCD included; the conversion is not a withdrawal', contract: 'YearWithdrawals.total composition; YearResult.rmd', select: (year) => year.withdrawals.traditional },
      { key: 'withdrawal-roth', label: 'Withdrawn from the Roth IRAs', hand: 0, derivation: 'nothing drawn', contract: 'worksheet withdrawals-by-category-annual', select: (year) => year.withdrawals.roth },
      { key: 'withdrawal-total', label: 'Total withdrawals', hand: WITHDRAWALS_TOTAL, derivation: '64,658.50 + 26,415.09 (= need 81,073.60 + QCD 10,000)', contract: 'worksheet withdrawals-total-annual; ' + CENTS_SOURCE, select: (year) => year.withdrawals.total },
      { key: 'surplus', label: 'Surplus invested', hand: 0, derivation: 'max(0, inflows 72,143.09 − spending 100,869.60 − tax 35,932.00) = 0', contract: 'worksheet surplus-invested-annual', select: (year) => year.surplusInvested },
      { key: 'shortfall', label: 'Shortfall', hand: 0, derivation: 'fully funded', contract: 'worksheet spending-shortfall-annual', select: (year) => year.shortfall },
      { key: 'balance-cash', label: 'Cash, year end', hand: CASH_END, derivation: '(80,000 − 64,658.50) × 1.02', contract: 'worksheet accounts-balance-per-account-annual; annualPostSolveAccountGrowth.ts (growth after flows); ' + CENTS_SOURCE, select: (year, plan) => year.balances[accountIdOfType(plan, 'cash')] },
      { key: 'balance-ira-morgan', label: "Morgan's IRA, year end", hand: IRA_MORGAN_END, derivation: '(700,000 − 26,415.09 RMD − 115,098.46 conversion) × 1.05', contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[traditionalOf(plan, 0)] },
      { key: 'balance-ira-riley', label: "Riley's IRA, year end", hand: IRA_RILEY_END, derivation: '(400,000 − 68,349.78 conversion) × 1.05: no RMD and no gift at 71', contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[traditionalOf(plan, 1)] },
      { key: 'balance-roth', label: "Morgan's Roth IRA, year end", hand: ROTH_END, derivation: '(50,000 + 115,098.46) × 1.05', contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[accountIdOfType(plan, 'roth')] },
      { key: 'balance-roth-riley', label: "Riley's Roth IRA, year end", hand: ROTH_RILEY_END, derivation: '(0 + 68,349.78) × 1.05', contract: 'worksheet accounts-balance-per-account-annual; ' + CENTS_SOURCE, select: (year, plan) => year.balances[rothOf(plan, 1)] },
      { key: 'investable', label: 'Investable total', hand: INVESTABLE, derivation: '15,648.33 + 586,410.77 + 348,232.73 + 173,353.38 + 71,767.27', contract: 'worksheet accounts-investable-total-annual; ' + CENTS_SOURCE, select: (year) => year.investableTotal },
      { key: 'net-worth', label: 'Net worth', hand: INVESTABLE, derivation: 'investable only', contract: 'worksheet accounts-net-worth-annual; ' + CENTS_SOURCE, select: (year) => year.netWorth },
    ],
  }, TABLE_2029],
  build: () => {
    const plan = buildBracketFillRoth()
    // Preserve the independently derived worksheet; leave the library default unchanged.
    plan.assumptions.ssCola = { mode: 'fixed', annualPct: 2.5 }
    return plan
  },
}
