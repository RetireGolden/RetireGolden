/**
 * Social Security records: the PIA formula and its adjustments, the claiming ages and
 * deemed filing, the spousal, survivor and disability benefit families, the earnings
 * test, the contribution and benefit base, and the taxation of benefits under
 * section 86.
 *
 * One slice of the tax rule registry. `../taxRuleRegistry.ts` composes every
 * slice into `TAX_RULE_REGISTRY`; read it for what a record must carry and why.
 * Records and the commentary attached to them were moved here verbatim, so a
 * block that says "above" or "below" may now point across a module boundary.
 */
import type { TaxRuleRecord } from '../taxRuleRegistry.js'

// `satisfies` without `as const`, matching the composed registry: keys and the
// union-typed fields (classification, kind, volatility) stay literal for
// describeRule's conditional typing, while the prose strings widen to `string`.
export const socialSecurityRecords = {
  'ssa-91-fr-67380-quarter-of-coverage-2027': {
    title: 'The published 2027 quarter-of-coverage amount is $1,970',
    statement: 'For calendar year 2027, one quarter of coverage requires $1,970 of covered earnings. SSA publishes the rounded determination as $1,970, replacing the 2026 $1,890 amount. The credit estimator reads the amount for the earnings year; $7,560 in 2027 earns three credits, not four, leaving a worker with 36 prior credits at 39 rather than 40.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: 'The published determination is used directly, not re-estimated from the wage index. The existing estimate aggregates rows by year, caps each year at four, and lets an entered count override the history; its broader counting limits remain in covered-work-credit-estimate.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'agencyGuidance',
      citation: 'SSA 91 FR 67384, Quarter of Coverage Amount',
      url: 'https://www.federalregister.gov/documents/full_text/html/2026/10/26/2026-21796.html',
      quotedText: "The earnings required for a quarter of coverage in 2027 is $1,970. A quarter of coverage is the basic unit for determining if a worker is insured under the Social Security program. For years before 1978, we generally credited an individual with (1) a quarter of coverage for each quarter in which they were paid wages of $50 or more or (2) four quarters of coverage for every tax year in which they earned $400 or more of self-employment income. Beginning in 1978, employers generally report wages annually instead of quarterly. With the change to yearly reporting, section 352(b) of the Social Security Amendments of 1977 amended section 213(d) of the Act to provide that a quarter of coverage would be credited for each $250 of an individual's total wages and self-employment income for calendar year 1978 up to a maximum of four quarters of coverage for the year. The amendment also provided a formula for years after 1978. ... Multiplying the 1978 quarter of coverage amount ($250) by the ratio of the national average wage index for 2025 ($72,800.33) to that for 1976 ($9,226.48) produces $1,972.59. We then round this amount to $1,970. Because $1,970 exceeds the current amount of $1,890, the quarter of coverage amount is $1,970 for 2027.",
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2027,
    effectiveThrough: 2027,
    verifiedOn: '2026-12-01',
    implementedBy: ['packages/engine/src/socialSecurity/ssaWageData.ts', 'packages/engine/src/socialSecurity/analysis/credits.ts'],
    implementedByFunctions: ['packages/engine/src/socialSecurity/ssaWageData.ts#QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR', 'packages/engine/src/socialSecurity/ssaWageData.ts#quarterOfCoverageAmountForYearOrLatest', 'packages/engine/src/socialSecurity/analysis/credits.ts#creditsForYear', 'packages/engine/src/socialSecurity/analysis/credits.ts#estimateCredits'],
  },

  'ssa-91-fr-67380-program-parameters-2027': {
    title: "Published 2027 Social Security parameters",
    statement: "SSA 91 FR 67380 (https://www.govinfo.gov/content/pkg/FR-2026-10-26/pdf/2026-21796.pdf) publishes a 3.6% increase effective December 2026 (January 2027 payments), $192,300 wage base, annual earnings-test exemptions $25,560/$67,920, and non-blind SGA $1,770/month. PIA bend points: $1,340/$8,077; family maximum bend points: $1,712/$2,471/$3,223. The 2025 AWI is $72,800.33. The COLA series keys the increase by its December effective year (2026). Under matchInflation, a projection spanning the 2026 to 2027 step uses this published COLA instead of that step of plan inflation; other steps use plan inflation. Fixed mode is unchanged. Published COLAs also index pre-projection PIA. The start-year factor remains one, since inputs are in start-year dollars.",
    classification: 'settled', contraryReading: null, errorDirection: null,
    conventionRationale: 'Published amounts apply at scale one in 2027; unannounced indexed years project from 2027 under D-2027-ROLLOVER. The supported filing statuses are single and joint.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'agencyGuidance',
      citation: 'SSA 91 FR 67380, summary and program determinations',
      url: 'https://www.govinfo.gov/content/pkg/FR-2026-10-26/html/2026-21796.htm',
      quotedText: "Under title II of the Social Security Act (Act), there will be a 3.6 percent cost-of-living increase in Social Security benefits effective December 2026. In addition, the national average wage index for 2025 is $72,800.33. The cost-of-living increase and national average wage index affect other program parameters as described below. ... (1) The Old-Age, Survivors, and Disability Insurance (OASDI) contribution and benefit base will be $192,300 for remuneration paid in 2027 and self-employment income earned in tax years beginning in 2027. (2) The monthly exempt amounts under the OASDI retirement earnings test for tax years ending in calendar year 2027 will be $2,130 for beneficiaries who will attain their Normal Retirement Age (NRA) (defined in the Retirement Earnings Test Exempt Amounts section below) after 2027 and $5,660 for those who attain NRA in 2027. (3) The dollar amounts (bend points) used in the primary insurance amount (PIA) formula for workers who become eligible for benefits or who die before becoming eligible, in 2027, will be $1,340 and $8,077. (4) The bend points used in the formula for computing maximum family benefits for workers who become eligible for retirement benefits, or who die before becoming eligible, in 2027, will be $1,712, $2,471, and $3,223. ... (7) The monthly amount of earnings deemed to constitute substantial gainful activity (SGA) for statutorily blind people under title II of the Act will be $2,950 in 2027. The corresponding amount of earnings for non-blind people with a determined disability under titles II and XVI of the Act will be $1,770.",
    }],
    volatility: 'annuallyIndexed', effectiveFrom: 2027, effectiveThrough: 2027,
    verifiedOn: '2026-12-01',
    implementedBy: ['packages/engine/src/params/data/year2027.ts', 'packages/engine/src/socialSecurity/ssaWageData.ts', 'packages/engine/src/socialSecurity/colaFactor.ts'],
    implementedByFunctions: ['packages/engine/src/params/data/year2027.ts#ssaProgram2027', 'packages/engine/src/socialSecurity/ssaWageData.ts#AWI_BY_YEAR', 'packages/engine/src/socialSecurity/ssaWageData.ts#PIA_BEND_POINTS', 'packages/engine/src/socialSecurity/ssaWageData.ts#FAMILY_MAXIMUM_BEND_POINTS', 'packages/engine/src/socialSecurity/ssaWageData.ts#WAGE_BASE_BY_YEAR', 'packages/engine/src/socialSecurity/ssaWageData.ts#COLA_PCT_BY_YEAR', 'packages/engine/src/socialSecurity/colaFactor.ts#socialSecurityColaFactor'],
  },

  'irc-86-a-taxable-social-security-two-tier': {
    title: 'Social Security inclusion is two tiers with a capped carry',
    statement:
      'Below the base amount no benefit is included. Between the base and adjusted base amounts the inclusion is the lesser of half the benefits or half the excess over the base. Above the adjusted base amount it is the lesser of 85 percent of the benefits or 85 percent of the excess over the adjusted base plus the tier-one amount, and that carried tier-one amount is itself capped.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The statute caps the carried amount at 4,500 dollars single and 6,000 joint. The engine computes half the spread between the base and adjusted base amounts instead, which equals those figures exactly (0.5 x (34,000 - 25,000) and 0.5 x (44,000 - 32,000)), so the cap stays correct if the thresholds are ever re-indexed, rather than drifting from two hard-coded constants.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 86(a)(1)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapB-partII-sec86.htm',
      quotedText:
        'Except as provided in paragraph (2), gross income for the taxable year of any taxpayer described in subsection (b) (notwithstanding section 207 of the Social Security Act) includes social security benefits in an amount equal to the lesser of— (A) one-half of the social security benefits received during the taxable year, or (B) one-half of the excess described in subsection (b)(1).',
    }, {
      kind: 'statute',
      citation: 'IRC 86(a)(2)',
      url: 'https://www.law.cornell.edu/uscode/text/26/86',
      quotedText:
        'the amount included in gross income under this section shall be equal to the lesser of— (A) the sum of— (i) 85 percent of such excess, plus (ii) the lesser of the amount determined under paragraph (1) or an amount equal to one-half of the difference between the adjusted base amount and the base amount of the taxpayer, or (B) 85 percent of the social security benefits received during the taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 86(b)(2)',
      url: 'https://www.law.cornell.edu/uscode/text/26/86',
      quotedText:
        'adjusted gross income— (A) determined without regard to this section and sections 85(c), 135, 137, 221, 911, 931, and 933, and (B) increased by the amount of interest received or accrued by the taxpayer during the taxable year which is exempt from tax.',
    }, {
      kind: 'statute',
      citation: 'IRC 86(c)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapB-partII-sec86.htm',
      quotedText:
        'For purposes of this section— (1) Base amount The term "base amount" means— (A) except as otherwise provided in this paragraph, $25,000, (B) $32,000 in the case of a joint return, and (C) zero in the case of a taxpayer who— (i) is married as of the close of the taxable year (within the meaning of section 7703) but does not file a joint return for such year, and (ii) does not live apart from his spouse at all times during the taxable year. (2) Adjusted base amount The term "adjusted base amount" means— (A) except as otherwise provided in this paragraph, $34,000, (B) $44,000 in the case of a joint return, and (C) zero in the case of a taxpayer described in paragraph (1)(C).',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: ['packages/engine/src/tax/federalTax.ts'],
    implementedByFunctions: [
      'packages/engine/src/tax/federalTax.ts#taxableSocialSecurity',
    ],
  },

  'usc-42-415-a-1-pia-bend-point-formula': {
    title: 'The PIA formula is marginal across two bend points',
    statement:
      'The primary insurance amount is 90 percent of average indexed monthly earnings up to the first bend point, plus 32 percent of the part between the first and second, plus 15 percent of the part above the second, rounded down to the nearest 10 cents. Each rate reaches only the earnings inside its own band.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The bend points are not fixed dollar figures. Section 415(a)(1)(B) sets them at 180 and 1,085 dollars for 1979 eligibility and re-derives them for every later year from the ratio of the national average wage index two years prior to the 1977 index, which is why the engine carries a table by eligibility year rather than a constant.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 415(a)(1)(A), (a)(1)(A)(i)-(iii)',
      url: 'https://www.law.cornell.edu/uscode/text/42/415',
      quotedText:
        'The primary insurance amount of an individual shall (except as otherwise provided in this section) be equal to the sum of\u2014 (i) 90 percent of the individual\u2019s average indexed monthly earnings (determined under subsection (b)) to the extent that such earnings do not exceed the amount established for purposes of this clause by subparagraph (B), (ii) 32 percent of the individual\u2019s average indexed monthly earnings to the extent that such earnings exceed the amount established for purposes of clause (i) but do not exceed the amount established for purposes of this clause by subparagraph (B), and (iii) 15 percent of the individual\u2019s average indexed monthly earnings to the extent that such earnings exceed the amount established for purposes of clause (ii), rounded, if not a multiple of $0.10, to the next lower multiple of $0.10, and thereafter increased as provided in subsection (i).',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: [
      'packages/engine/src/socialSecurity/piaFromEarnings.ts',
      'packages/engine/src/socialSecurity/ssaWageData.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#piaMonthlyFromAime',
      'packages/engine/src/socialSecurity/ssaWageData.ts#PIA_BEND_POINTS',
    ],
  },

  'cfr-20-404-410-early-retirement-reduction': {
    title: 'The early-claim reduction changes rate after 36 months',
    statement:
      'A retirement benefit claimed before full retirement age is reduced by 5/9 of 1 percent for each of the first 36 months of early entitlement and by 5/12 of 1 percent for each month beyond 36. The second rate is smaller, so the reduction slows rather than continuing at the initial pace.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The engine works in whole months before full retirement age and does not model the special rules for a benefit that is later recomputed, so the factor is a pure function of the month count.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.410(a)',
      url: 'https://www.law.cornell.edu/cfr/text/20/404.410',
      quotedText:
        'The reduction is 5/9 of 1 percent for each of the first 36 months and 5/12 of 1 percent for each month in excess of 36.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-03',
    implementedBy: ['packages/engine/src/socialSecurity/benefitFactor.ts',
      'packages/engine/src/socialSecurity/claimFactor.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/benefitFactor.ts#earlyRetirementFactor',
      'packages/engine/src/socialSecurity/claimFactor.ts#claimFactor',
    ],
  },

  'cfr-20-404-313-delayed-retirement-credit': {
    title: 'Delayed retirement credits accrue at the rate for the birth date and stop at 70',
    statement:
      'A retirement benefit claimed after full retirement age is increased for each month of delay, beginning with the month full retirement age is attained and ending with the month age 70 is attained, by the credit 404.313(b)(2) gives for the date of birth: 2/3 of 1 percent for anyone born after January 1, 1943, and a lower rate, from 5/8 of 1 percent down to 1/12 of 1 percent, for earlier births. Delaying past 70 earns nothing further.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A person reaching full retirement age in a projected year is necessarily born after January 1, 1943, so most claims use the 2/3 of 1 percent rate. The earlier rows matter for someone already past 70 whose benefit or whose survivor benefit the projection prices from an age reached before the projection starts, so benefitFactor.ts#delayedCreditMonthlyPct carries the whole table, keyed to the effective birth year (a January 1 birth counts in the prior year, as the table’s date ranges run from January 2).',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.313(a), (b)(2)',
      url: 'https://www.law.cornell.edu/cfr/text/20/404.313',
      quotedText:
        'You may earn a credit for each month during the period beginning with the month you attain full retirement age (as defined in \u00a7 404.409) and ending with the month you attain age 70 (72 before 1984). ... Credit percentages. The applicable credit amount for each month of delayed retirement can be found in the table below. If your date of birth is: The credit for each month you delay retirement is: Before 1/2/1917 1/12 of 1% 1/2/1917—1/1/1925 1/4 of 1% 1/2/1925—1/1/1927 7/24 of 1% 1/2/1927—1/1/1929 1/3 of 1% 1/2/1929—1/1/1931 3/8 of 1% 1/2/1931—1/1/1933 5/12 of 1% 1/2/1933—1/1/1935 11/24 of 1% 1/2/1935—1/1/1937 1/2 of 1% 1/2/1937—1/1/1939 13/24 of 1% 1/2/1939—1/1/1941 7/12 of 1% 1/2/1941—1/1/1943 5/8 of 1% After 1/1/1943 2/3 of 1%',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-26',
    implementedBy: ['packages/engine/src/socialSecurity/benefitFactor.ts',
      'packages/engine/src/socialSecurity/claimFactor.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/benefitFactor.ts#delayedCreditMonthlyPct',
      'packages/engine/src/socialSecurity/benefitFactor.ts#delayedRetirementFactor',
      'packages/engine/src/socialSecurity/claimFactor.ts#claimFactor',
    ],
  },

  'usc-42-416-l-retirement-age-schedule': {
    title: 'Retirement age keys on attaining age 62, not on birth year',
    statement:
      'Retirement age is 66 for an individual attaining early retirement age after 2004 and before 2017, 66 plus an age increase factor for one attaining it after 2016 and before 2022, and 67 for one attaining it after 2021. Early retirement age is 62 for an old-age benefit and 60 for a widow benefit, which is why survivors run a separate and earlier schedule.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Because the statute turns on attaining age 62 rather than on a birth year, the boundary moves for anyone born on 1 January: the Social Security Administration treats a person as attaining an age on the day before their birthday, so a 1 January 1960 birth attains 62 in 2021 and falls under the 66-plus-factor branch rather than the flat 67. The engine expresses this as an effective birth year of the prior calendar year.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'The term "retirement age" means- (A) with respect to an individual who attains early retirement age (as defined in paragraph (2)) before January 1, 2000, 65 years of age; (B) with respect to an individual who attains early retirement age after December 31, 1999, and before January 1, 2005, 65 years of age plus the number of months in the age increase factor (as determined under paragraph (3)) for the calendar year in which such individual attains early retirement age; (C) with respect to an individual who attains early retirement age after December 31, 2004, and before January 1, 2017, 66 years of age; (D) with respect to an individual who attains early retirement age after December 31, 2016, and before January 1, 2022, 66 years of age plus the number of months in the age increase factor (as determined under paragraph (3)) for the calendar year in which such individual attains early retirement age; and (E) with respect to an individual who attains early retirement age after December 31, 2021, 67 years of age.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'The term "early retirement age" means age 62 in the case of an old-age, wife\'s, or husband\'s insurance benefit, and age 60 in the case of a widow\'s or widower\'s insurance benefit.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: ['packages/engine/src/socialSecurity/nra.ts'],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/nra.ts#fraForBirthYear',
    ],
  },

  'usc-42-403-a-2-family-maximum-formula': {
    title: 'The family maximum is marginal across three bend points',
    statement:
      'The maximum family benefit is 150 percent of the primary insurance amount up to the first bend point, plus 272 percent of the part between the first and second, plus 134 percent of the part between the second and third, plus 175 percent of the part above the third, decreased to the next lower multiple of ten cents. Each rate reaches only the amount inside its own band.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The bend points here are not the ones used for the primary insurance amount itself; section 403(a)(2) has its own set, indexed separately, which is why the engine carries a second table rather than reusing the PIA bend points.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(a)(1)',
      url: 'https://www.law.cornell.edu/uscode/text/42/403',
      quotedText:
        'the total monthly benefits to which beneficiaries may be entitled under section 402 or 423 of this title for a month on the basis of the wages and self-employment income of such individual shall, except as provided by paragraphs (3) and (6) (but prior to any increases resulting from the application of paragraph (2)(A)(ii)(III) of section 415(i) of this title), be reduced as necessary so as not to exceed\u2014 (A) 150 percent of such individual\u2019s primary insurance amount to the extent that it does not exceed the amount established with respect to this subparagraph by paragraph (2), (B) 272 percent of such individual\u2019s primary insurance amount to the extent that it exceeds the amount established with respect to subparagraph (A) but does not exceed the amount established with respect to this subparagraph by paragraph (2), (C) 134 percent of such individual\u2019s primary insurance amount to the extent that it exceeds the amount established with respect to subparagraph (B) but does not exceed the amount established with respect to this subparagraph by paragraph (2), and (D) 175 percent of such individual\u2019s primary insurance amount to the extent that it exceeds the amount established with respect to subparagraph (C). Any such amount that is not a multiple of $0.10 shall be decreased to the next lower multiple of $0.10.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: [
      'packages/engine/src/socialSecurity/familyMaximum.ts',
      'packages/engine/src/socialSecurity/ssaWageData.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/familyMaximum.ts#familyMaximumMonthlyFromPia',
      'packages/engine/src/socialSecurity/ssaWageData.ts#FAMILY_MAXIMUM_BEND_POINTS',
    ],
  },

  'cfr-20-404-404-family-maximum-counts-the-worker-pia': {
    title: 'The family maximum counts the worker\'s primary insurance amount, not the benefit the worker is paid',
    statement:
      'When the benefits on one worker\'s record exceed the family maximum, the auxiliary benefits are reduced so that the total for a month, counting an amount equal to the worker\'s primary insurance amount, does not exceed the maximum; the worker\'s own benefit is not reduced. The room the auxiliaries share is therefore the family maximum less the PIA, whatever the worker is paid: delayed retirement credits that raise the worker\'s benefit, or an early claim that lowers it, leave the same room. A spouse\'s benefit is held to that room before it is reduced for age and before the spouse\'s own benefit is taken from it (20 CFR 404.410(b); 404.403(a)(5), Example 1). currentSpouseMonthlyUnderFamilyMaximum holds the current spouse\'s original benefit, half the worker\'s PIA, to the family maximum less the PIA (capAuxiliaryForFamilyMaximum), then subtracts her own PIA, reduces the excess for age and adds her own benefit back.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Until 2026-09-27 the engine subtracted the benefit the worker is paid, so a worker who delayed to 70 left less room than the regulation gives and a spouse was under-paid: a worker with a 1,000 PIA claiming at 70 (1,240) left 260 where the regulation leaves 500, and a spouse whose excess was 400 was paid 260 (slice 4 review, F3). The retirement and survivor maximum is at least 150 percent of the PIA before 42 U.S.C. 403(a)(1) decreases it to the next lower dime, so under it the room is at least half the PIA less that rounding (under 10 cents a month): a single current spouse is held back by at most those cents (a spouse with no own PIA on a worker PIA of 1,000.10 gets 500.00 of an original 500.05). The disability maximum of a worker on SSDI, the smaller of 85 percent of the AIME (not less than the PIA) and 150 percent of the PIA (20 CFR 404.403(d-1)), can leave no room at all, and the engine does not model it: it gives an SSDI worker the retirement and survivor maximum (usc-42-403-a-6-ssdi-family-maximum). With more auxiliaries the cap could bind, and the engine models no child benefits. The order matters only when the room is below half the PIA: with a room of 300 on a PIA of 1,000, a spouse with a PIA of 100 at full retirement age is paid 200 on the worker\'s record, where capping after the subtraction would pay 300. Until 2026-09-27 the engine capped after the subtraction and the age reduction, which under the retirement maximum moved no figure by more than cents. A divorced spouse\'s benefit is not reduced for the maximum (20 CFR 404.403(a)(3)), and the engine does not cap it.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.404',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.404',
      quotedText:
        'If a reduction of monthly benefits is required under the provisions of § 404.403, the monthly benefit amount of each of the persons entitled to a monthly benefits on the same earnings record (with the exception of the individual entitled to old-age or disability insurance benefits) is proportionately reduced so that the total benefits that can be paid in 1 month (including an amount equal to the primary insurance amount of the old-age or disability insurance beneficiary, when applicable) does not exceed the maximum family benefit',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.403(a)(5), Example 1',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.403',
      quotedText: 'Maximum—$900.00 Subtract primary insurance amount—$600.00 Amount available for wife and child—$300.00',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.756, B.1',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615756',
      quotedText: 'Determine family maximum. • Deduct PIA from maximum. • Divide b. by number of auxiliaries. (Result not to exceed OB)',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.730, 5',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615730',
      quotedText: 'EXCEPTION: Do not reduce the following for the maximum (even if a DMAX is involved):',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.410(b)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.410',
      quotedText:
        'Your wife\'s or husband\'s benefits before any reduction (see §§ 404.304 and 404.333) are reduced first (if necessary) for the family maximum under § 404.403. They are then reduced based on the number of months of entitlement prior to the month you attain full retirement age.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.403(a)(5), Example 1, dual entitlement',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.403',
      quotedText: 'Wife\'s benefit, reduced for maximum—$150.00 Subtract reduction due to dual entitlement—$120.00 Wife\'s benefit—$30.00',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.010, Aged Spouse',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615010',
      quotedText: 'Reduce the spouse\'s benefit (adjusted for the maximum if necessary) by the number of months of entitlement before FRA.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/socialSecurity/familyMaximum.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/familyMaximum.ts#capAuxiliaryForFamilyMaximum',
      'packages/engine/src/socialSecurity/familyMaximum.ts#currentSpouseMonthlyUnderFamilyMaximum',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts#resolveCurrentSpouseSpousalAnnualPriorYear',
    ],
  },

  'usc-42-403-a-2-D-family-maximum-eligibility-after-disability': {
    title: 'The family maximum\'s eligibility year follows an earlier disability',
    statement:
      'The bend points of the family maximum come from the worker\'s year of eligibility, which is generally the year the worker attains 62 or becomes disabled, whichever is earlier (20 CFR 404.403(a)(2)). 42 U.S.C. 403(a)(2)(D) does not count the year of attaining 62 when the worker was entitled to disability insurance benefits in any of the 12 months before, and counts instead the year of eligibility for that disability benefit. A disability benefit in the plan runs without a break from its first payable month to full retirement age, so familyMaximum.ts#familyMaximumEligibilityYear takes the earlier of the year the disability began and the year the worker attains 62 (the effective birth year plus 62) for a worker the plan gives one, and the year of attaining 62 otherwise. It takes that year from piaFromEarnings.ts#yearOfEligibilityWithDisability, the year the PIA is computed for, so a disability that began before 1979 leaves the year of 62 for the maximum as it does for the PIA: the maximum for an earlier year of eligibility is out of scope (a stated limit of usc-42-415-b-2-b-disability-freeze-aime-exclusion), and that year has no bend points on file. After the disability benefit converts at full retirement age, the retirement and survivor maximum is priced on that year\'s bend points (#workerFamilyMaximumMonthlyAt); 20 CFR 404.403(g)(3) computes the maximum after that conversion without regard to the disability maximum, which governs before it (usc-42-403-a-6-ssdi-family-maximum).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A worker born 1970-06-15 with a PIA of 2,000 and a disability that began in 2025 has a maximum of 3,528.20 on the 2025 bend points; until 2026-11-09 the engine used the year he attains 62, 2032, which falls back to the latest table on file (2026), and gave 3,435.50. With only a current spouse on the record no projected figure moves either way: under the retirement and survivor maximum the room above the PIA holds a spouse\'s whole original benefit in every year, apart from the dime rounding of the maximum. It would move with more auxiliaries on the record, which the plan cannot hold (usc-42-402-d-2-ssdi-child-auxiliary).',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(a)(2)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'A year shall not be counted as the year of an individual\'s death or eligibility for purposes of this paragraph or paragraph (8) in any case where such individual was entitled to a disability insurance benefit for any of the 12 months immediately preceding the month of such death or eligibility (but there shall be counted instead the year of the individual\'s eligibility for the disability insurance benefits to which he was entitled during such 12 months).',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.403(a)(2)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.403',
      quotedText:
        'However, where eligibility or death is in 1979 or later, the year of death, attainment of age 62, or beginning of current disability does not control if the insured individual was entitled to a disability benefit within the 12 month period preceding current eligibility or death. Instead the year in which the individual became eligible for the former disability insurance benefit is the year of eligibility.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-09',
    implementedBy: [
      'packages/engine/src/socialSecurity/familyMaximum.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/familyMaximum.ts#familyMaximumEligibilityYear',
      'packages/engine/src/socialSecurity/familyMaximum.ts#workerFamilyMaximumMonthlyAt',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#yearOfEligibilityWithDisability',
    ],
  },

  'usc-42-403-f-3-retirement-earnings-test': {
    title: 'The earnings test withholds half the excess, and in the FRA year a third of the excess of the months before FRA',
    statement:
      'Benefits are reduced by 50 percent of earnings above the lower exempt amount for a beneficiary who is under full retirement age throughout the year. In the year full retirement age is attained, only the earnings of the months before the month it is attained count, the excess is a third of those earnings above the higher exempt amount, and only those months are charged. The excess earnings are reduced to the next lower multiple of one dollar. The rate fixes the size of the deduction, not the amount paid out: section 403(b) makes the deduction from the payments the beneficiary is entitled to, so it stops at the benefits payable and never runs negative or reaches beyond the months that can be charged. socialSecurity/earningsTest.ts#excessEarnings computes the excess and #earningsTestYear charges it, for the projection and for the Social Security analysis models alike (socialSecurity/householdYear.ts#socialSecurityYear).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan holds a year of wages, not the wages of each month, so the engine spreads each year of wages evenly over its months: in the year full retirement age is reached, the earnings counted are the year\'s wages times the months before the FRA month over twelve, against the full higher exempt amount (20 CFR 404.430(a)(1) applies the full annual amount to the months before FRA). A plan whose wages stop in the year the full retirement age is reached still counts the months of that year before the FRA month, since the plan does not say in which month the work stopped; the grace year that month would open is recorded at cfr-20-404-435-grace-year-monthly-earnings-test. The month-by-month charging is usc-42-403-f-1-earnings-test-month-charging, the family charge usc-42-403-b-1-worker-excess-charged-to-family, and the FRA-year months usc-42-403-f-3-fra-year-months-before-fra. Until 2026-09-29 the engine applied one annual amount, tested the whole year\'s wages in the FRA year, and did not reduce the excess to the dollar. The companion test withholds 7,760 dollars from a benefit claimed at 62 on 40,000 dollars of 2026 wages, and 3,280 dollars in a 2027 FRA year (FRA month June) on 180,000 dollars of wages, five months of which, 75,000 dollars, exceed the higher amount by 9,840.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(3)',
      url: 'https://www.law.cornell.edu/uscode/text/42/403',
      quotedText:
        'For purposes of paragraph (1) and subsection (h), an individual\u2019s excess earnings for a taxable year shall be 33\u2153 percent of his earnings for such year in excess of the product of the applicable exempt amount as determined under paragraph (8) in the case of an individual who has attained (or, but for the individual\u2019s death, would have attained) retirement age (as defined in section 416(l) of this title) before the close of such taxable year, or 50 percent of his earnings for such year in excess of such product in the case of any other individual, multiplied by the number of months in such year ...',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'The excess earnings as derived under the first sentence of this paragraph, if not a multiple of $1, shall be reduced to the next lower multiple of $1.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(b)(1)',
      url: 'https://www.law.cornell.edu/uscode/text/42/403',
      quotedText:
        'Deductions, in such amounts and at such time or times as the Commissioner of Social Security shall determine, shall be made from any payment or payments under this subchapter to which an individual is entitled, and from any payment or payments to which any other persons are entitled on the basis of such individual\u2019s wages and self-employment income, until the total of such deductions equals\u2014 (A) such individual\u2019s benefit or benefits under section 402 of this title for any month, and (B) if such individual was entitled to old-age insurance benefits under section 402(a) of this title for such month, the benefit or benefits of all other persons for such month under section 402 of this title based on such individual\u2019s wages and self-employment income, if for such month he is charged with excess earnings, under the provisions of subsection (f) of this section, equal to the total of benefits referred to in clauses (A) and (B).',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/params/data/year2026.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/earningsTest.ts',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/earningsTest.ts#excessEarnings',
      'packages/engine/src/socialSecurity/earningsTest.ts#earningsTestYear',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts#householdPathYear',
    ],
  },

  'usc-42-402-b-2-spousal-half-of-pia': {
    title: 'A spousal benefit is half the PIA and earns no delayed credits',
    statement:
      'The wife or husband insurance benefit is one-half of the worker primary insurance amount. Because it is measured against the PIA rather than against what the worker actually receives, a worker who delays past full retirement age raises their own benefit but not the spousal one, and the spouse gains nothing by claiming after their own full retirement age.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Section 402(b)(2) is expressly subject to subsection (q), which supplies the early-claim reduction. The engine applies a steeper schedule for the spousal case than for a retirement benefit (25/36 of 1 percent for the first 36 months rather than 5/9), and the spouse base remains one-half of worker PIA without worker delayed credits. The composition with the claimant’s own benefit, the own benefit plus the separately reduced excess, is owned by `usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement` for a current and a divorced spouse alike. A two-person household is a product proxy for marriage and does not establish current-spouse eligibility or actual worker entitlement. Living-divorced entitlement is governed by `cfr-20-404-331-living-divorced-spouse-eligibility`. The ssClaimMilestone pin covers the numerical statutory base in a prior-year insight comparator, not proof of actual historical payment or payable ledger, or complete winner, month, family-maximum, or timing logic.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(b)(2)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap7-subchapII-sec402.htm',
      quotedText:
        'Except as provided in subsection (q), such wife\'s insurance benefit for each month shall be equal to one-half of the primary insurance amount of her husband (or, in the case of a divorced wife, her former husband) for such month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(c)(2)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap7-subchapII-sec402.htm',
      quotedText:
        'Except as provided in subsection (q), such husband\'s insurance benefit for each month shall be equal to one-half of the primary insurance amount of his wife (or, in the case of a divorced husband, his former wife) for such month.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: [
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/claimFactor.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts#resolveCurrentSpouseSpousalAnnualPriorYear',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/claimFactor.ts#spousalBenefitFactor',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#maritalBenefitFor',
    ],
  },
  'usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement': {
    title: 'A spouse or divorced-spouse benefit adds the reduced own benefit and the separately reduced excess',
    statement:
      'For an individual whose first month of wife’s or husband’s benefit at age 62 or older is also a month of old-age entitlement first begun before retirement age, and who is not entitled to disability insurance for the priced month, section 402(q)(3)(B) reduces the combined wife’s or husband’s amount by the paragraph (1) old-age reduction and separately by the reduction applicable to the unreduced wife’s or husband’s excess over the unreduced old-age benefit. Section 402(k)(3)(A) then offsets the reduced old-age benefit against that other benefit without taking the other benefit below zero. The payable total is therefore the reduced old-age benefit plus the separately reduced positive excess, and the excess is reduced for the months from the first month of the spouse benefit (402(q)(6)(A)(ii), with the certificate deemed filed in that month by 402(q)(5)(C)). dualEntitlement.ts#spouseDualEntitlementMonthly computes it for a current spouse (annualSocialSecurity.ts) and for a divorced spouse (maritalBenefits.ts): the own benefit as paid plus max(0, one half of the worker’s PIA minus the own PIA) times the spouse factor at the claimant’s age in the first month of the spouse benefit, the later of the claimant’s own claim and the month the worker’s benefit starts, or, for a divorced spouse, the first month the ex is 62 throughout.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Until 2026-09-27 the engine paid this composition only inside a narrow guard (both claims before the claimant’s full retirement age, the worker filing no later than the claimant, one stream each, no disability, married filing jointly) and elsewhere paid the larger of the own benefit and the reduced half of the worker’s PIA, with the spouse factor at the claimant’s own claim age; a divorced spouse always got that larger amount. Every path now uses the one helper. With deemed filing (section 402(r), for people who attain 62 after 2015), a claimant entitled to an own benefit is deemed to apply for a spouse benefit in the first month it is available, which is why the start is the later of the two months; for births before January 2, 1954 the one claim age cannot express a restricted application and prices them as if they applied for both. An own benefit with delayed credits is handled as POMS RS 00615.694 directs: the combined amount is computed without the credits and the own benefit with them is subtracted, so the claimant is paid the larger of the two. The companion tests price simultaneous early claims (a lower earner with an 800 PIA claiming at 62 beside a 4,000 PIA worker also at 62: 16,080 a year, not the 15,600 of the larger-of reading), a husband who claims at 70 when his wife claimed her 800 PIA at 62 (her spouse benefit starts unreduced at 70 years 5 months: 11,520 a year, not 9,360), and a single claimant whose ex is first 62 throughout a month when she is 63 years 9 months (707.50 dollars a month, 8,490 a year, not 7,800). A two-person household is the product proxy for marriage, and configured claim dates stand in for the months of application and entitlement; the family maximum caps a current spouse’s excess only. The identifier predates the divorced-spouse path and is kept so that references to the record stay valid.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(3)(A)-(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(3)(A) If the first month for which an individual both is entitled to a wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit and has attained age 62 (in the case of a wife\'s or husband\'s insurance benefit) or age 50 (in the case of a widow\'s or widower\'s insurance benefit) is a month for which such individual is also entitled to- (i) an old-age insurance benefit (to which such individual was first entitled for a month before he attains retirement age (as defined in section 416(l) of this title )), or (ii) a disability insurance benefit, then in lieu of any reduction under paragraph (1) (but subject to the succeeding paragraphs of this subsection) such wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit for each month shall be reduced as provided in subparagraph (B), (C), or (D). (B) For any month for which such individual is entitled to an old-age insurance benefit and is not entitled to a disability insurance benefit, such individual\'s wife\'s or husband\'s insurance benefit shall be reduced by the sum of- (i) the amount by which such old-age insurance benefit is reduced under paragraph (1) for such month, and (ii) the amount by which such wife\'s or husband\'s insurance benefit would be reduced under paragraph (1) for such month if it were equal to the excess of such wife\'s or husband\'s insurance benefit (before reduction under this subsection) over such old-age insurance benefit (before reduction under this subsection).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(k)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(3)(A) If an individual is entitled to an old-age or disability insurance benefit for any month and to any other monthly insurance benefit for such month, such other insurance benefit for such month, after any reduction under subsection (q), subsection (e)(2) or (f)(2), and any reduction under section 403(a) of this title , shall be reduced, but not below zero, by an amount equal to such old-age or disability insurance benefit (after reduction under such subsection (q)).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(6)(A)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'in the case of a wife\'s or husband\'s insurance benefit, with the first day of the first month for which a certificate described in paragraph (5)(A)(i) is effective, or',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(5)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual does not have in his or her care a child described in subparagraph (A)(ii) in the first month for which he or she is entitled to a wife\'s or husband\'s insurance benefit, and if such first month is a month before the month in which he or she attains retirement age (as defined in section 416(l) of this title), he or she shall be deemed to have filed in such first month the certificate described in subparagraph (A)(i).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00202.005, B.2.a',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300202005',
      quotedText:
        'be the divorced spouse (see RS 00202.005A) of a fully insured worker age 62 (the NH must be 62 throughout the first month of entitlement but need not have filed a claim for benefits);',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.250, A. Policy',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615250',
      quotedText:
        'When a person is entitled simultaneously to reduced RIB and a reduced spouse\'s benefit, first reduce the RIB PIA by the RIB reduction factor. Then subtract the RIB PIA from the unreduced spouse\'s benefit, and reduce the excess by the spouse\'s reduction factor. The reduced excess is the amount actually payable as a spouse. Add the reduced spouse\'s benefit to the reduced RIB to determine the full AB benefit. There is no entitlement to a reduced wife\'s (husband\'s) benefit if the wife\'s (husband\'s) own PIA equals or exceeds one-half of the husband\'s (wife\'s) PIA.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.694, A. Policy',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615694',
      quotedText:
        'If a beneficiary is entitled to their own RIB with DRCs and to benefits as an auxiliary/survivor, the combined payment amount is computed without consideration of the DRCs. The DRCs are then added to the RIB and that amount is subtracted from the combined payment amount to determine the amount payable as an auxiliary/survivor. See RS 00615.240 for reduced B benefits prior to A benefits.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/socialSecurity/dualEntitlement.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts#resolveCurrentSpouseSpousalAnnualPriorYear',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/socialSecurity/dualEntitlement.ts#spouseDualEntitlementMonthly',
      'packages/engine/src/socialSecurity/dualEntitlement.ts#spouseEntitlementAgeMonths',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#maritalBenefitFor',
    ],
  },
  'usc-42-402-worker-claim-window-62-to-70': {
    title: 'Worker old-age benefits are claimable from 62, and delayed credits stop at 70',
    statement:
      'Old-age insurance entitlement requires attaining age 62, and delayed retirement credit increment months accrue only for months prior to the month age 70 is attained. The floor is statutory: no worker claim exists before 62. The ceiling is economic: a claim after 70 remains lawful but pays the same monthly benefit as a claim at 70 with months of benefits forgone, so the engine models no claim age above 70.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The claim-age refusal above 70y0m is an engine convention, not a statutory bar: 402(w)(2)(A) stops increment months at 70, which makes every later claim weakly dominated, and the planner prices only claim ages that can change the benefit. The refusal below 62y0m tracks 402(a)(2) directly.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Every individual who- (1) is a fully insured individual (as defined in section 414(a) of this title ), (2) has attained age 62, and (3) has filed application for old-age insurance benefits or was entitled to disability insurance benefits for the month preceding the month in which he attained retirement age (as defined in section 416(l) of this title ), shall be entitled to an old-age insurance benefit for each month \u2026',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(w)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, the number of increment months for any individual shall be a number equal to the total number of the months- (A) which have elapsed after the month before the month in which such individual attained retirement age (as defined in section 416(l) of this title ) or (if later) December 1970 and prior to the month in which such individual attained age 70 \u2026',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/socialSecurity/claimFactor.ts',
      'packages/engine/src/socialSecurity/benefitFactor.ts',
      'packages/engine/src/socialSecurity/openClaims.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/claimFactor.ts#claimFactor',
      'packages/engine/src/socialSecurity/benefitFactor.ts#retirementBenefitPiaFactor',
      'packages/engine/src/socialSecurity/openClaims.ts#gridClaimAges',
    ],
  },
  'ssa-2026-trustees-oasdi-depletion-default-haircut': {
    title: 'The prebuilt Social Security haircut scenario is the 2026 Trustees combined-OASDI projection',
    statement:
      'The 2026 Trustees Report intermediate projection has the combined OASDI reserves depleted in the third quarter of 2034 with 83 percent of scheduled benefits payable at that time. The engine exports that projection as a constant - a 17 percent cut from 2034 - and the planning surface builds its prebuilt what-if scenario from it; the engine itself applies whatever haircut a plan carries, including none.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A projection scenario, not law: current law simply stops paying beyond trust fund income once reserves deplete, and Congress may act before 2034. Two simplifications are deliberate. The scenario holds the cut flat at 17 percent, where the report projects payability declining from 83 percent at depletion to 65 percent by 2100; the flat 17 percent cut is a one-step stand-in for a declining path. And the combined OASDI basis is used rather than the OASI-standalone projection (fourth quarter of 2032, 78 percent payable) because the combined basis is the conventional indicator of the program as a whole.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'agencyGuidance',
      citation: 'A Summary of the 2026 Annual Reports, Social Security and Medicare Boards of Trustees',
      url: 'https://www.ssa.gov/oact/trsum/',
      quotedText:
        'If these two legally separate trust funds were combined, then the OASDI reserves would be projected to become depleted in the third quarter of 2034 and 83 percent of scheduled Social Security benefits would be payable at that time, declining to 65 percent by 2100.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/params/index.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/index.ts#TRUSTEES_DEFAULT_SS_HAIRCUT',
    ],
  },
  'ssa-table-4c6-period-life-table-vintage': {
    title: 'The longevity tables are SSA\'s 2023 period life table (2026 Trustees Report)',
    statement:
      'The engine\'s death probabilities and life expectancies are SSA\'s Actuarial Life Table (Table 4C6) as the page presents it on 2026-09-27: the 2023 period table used in the 2026 Trustees Report, both columns for both sexes (life expectancy at 65: male 18.12, female 20.66; the death probability at 65: male 0.016455, female 0.010188). When SSA publishes the next edition, the embedded table trails it until a reviewed data change replaces it.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Settled by the classification rule (TaxRuleClassification in rules/taxRuleRegistry.ts): "approximated" is for a figure the engine computes that is knowably not the one the authority requires, and the embedded columns are the ones SSA publishes today (calculation record ssa-period-life-table). SSA replaces the table every year; that is what volatility annuallyIndexed carries, not a reason to call the record approximated: taxRuleDueOn puts it on the rules:due queue 120 days after verifiedOn, and verify:quotes re-reads the quoted introduction and row 65 against the live page, where they stop matching the day SSA posts the next edition. A new edition changes results (the Monte Carlo lifespans with longevity modelled, the percentile planning ages, the Social Security expected values and joint-and-survivor annuity multiples), so the refresh is a reviewed data change of longevity/ssaPeriodLifeTable.ts, not a silent one.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'agencyGuidance',
      citation: 'SSA Actuarial Life Table (Table 4C6)',
      url: 'https://www.ssa.gov/oact/STATS/table4c6.html',
      quotedText:
        'Here we present the 2023 period life table for the Social Security area population , as used in the 2026 Trustees Report (TR). \u2026 65 0.016455 79,084 18.12 0.010188 87,399 20.66',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/longevity/ssaPeriodLifeTable.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/longevity/ssaPeriodLifeTable.ts#SSA_PERIOD_LIFE_TABLE',
      'packages/engine/src/longevity/ssaPeriodLifeTable.ts#baselineRemainingYears',
    ],
  },

  'usc-42-402-r-1-2-deemed-filing-old-age-and-spousal': {
    title: 'Current eligible old-age and current-spouse benefits are deemed filed together',
    statement:
      'For a current deemed-filing claim, when an individual is eligible for a wife’s or husband’s insurance benefit and entitled to an old-age insurance benefit for a month, section 402(r) deems an application for the spouse benefit; it reciprocally deems an old-age application when the individual is entitled to the spouse benefit, subject to the provision’s stated exceptions. The post-2015 regime applies to individuals who attain age 62 in any calendar year after 2015, so every not-yet-claimed cohort in a 2026-or-later projection is inside it and no grandfathered restricted application survives. The engine represents a spouse claimant with one `claimAge` on their Social Security stream rather than allowing a restricted spouse-only claim that leaves the own old-age benefit unclaimed, and starts the spouse benefit, as the deemed application does, in the first month it is available: the later of that claim and the month the worker’s benefit starts, or for a divorced spouse the first month the ex is 62 throughout.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record owns deemed-filing application coupling and the Plan’s single-claim-age representation; the dollar composition of dual entitlement, including the spouse factor at that first month, is owned by `usc-42-402-q-3-B-k-3-A-current-spouse-dual-entitlement`. A two-person household and configured stream dates remain product proxies rather than proof of eligibility, application, or entitlement month. For people born before January 2, 1954, who could still restrict an application, the one claim age cannot express that choice.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(r)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is eligible for a wife\'s or husband\'s insurance benefit (except in the case of eligibility pursuant to clause (ii) of subsection (b)(1)(B) or subsection (c)(1)(B), as appropriate), in any month for which the individual is entitled to an old-age insurance benefit, such individual shall be deemed to have filed an application for wife\'s or husband\'s insurance benefits for such month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(r)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is eligible (but for subsection (k)(4)) for an old-age insurance benefit in any month for which the individual is entitled to a wife\'s or husband\'s insurance benefit (except in the case of entitlement pursuant to clause (ii) of subsection (b)(1)(B) or subsection (c)(1)(B), as appropriate), such individual shall be deemed to have filed an application for old-age insurance benefits- (A) for such month, or (B) if such individual is also entitled to a disability insurance benefit for such month, in the first subsequent month for which such individual is not entitled to a disability insurance benefit.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(r)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, an individual shall be deemed eligible for a benefit for a month if, upon filing application therefor in such month, he would be entitled to such benefit for such month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402, Editorial Notes, Effective Date of 2015 Amendment (BBA 2015 § 831(a)(3))',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'The amendments made by this subsection [amending this section] shall apply with respect to individuals who attain age 62 in any calendar year after 2015.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'pl-118-273-sec-2-3-wep-gpo-repeal': {
    title: 'WEP and GPO are repealed for title II monthly benefits after December 2023',
    statement:
      'Public Law 118-273, the Social Security Fairness Act signed January 5, 2025, repealed the Government Pension Offset by striking section 202(k)(5) and repealed the Windfall Elimination Provision by striking section 215(a)(7), (d)(3), and (f)(9). Its applicability rule makes those amendments apply to monthly insurance benefits payable under title II for months after December 2023. So a pension from work Social Security did not cover reduces neither the worker’s own benefit nor a spouse’s or survivor’s benefit in any year the planner projects, and the engine applies neither reduction: `annualSocialSecurity` pays the benefit from the PIA and the claim age alone. A worker born in 1960 with a 2,000 dollar PIA and a 3,000 dollar monthly teacher pension from uncovered work is paid 24,000 dollars at 67 in 2027, where the repealed WEP would have paid 17,856; a spouse with the same pension is paid the 12,000 dollar half-PIA spouse benefit, where the repealed GPO would have paid nothing. Before 2026-09-30 this record was out of scope for want of a WEP or GPO input; no such input can change the figure, because the facts it would collect could only trigger the provisions the law repealed.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A code sweep found no WEP or GPO adjustment in socialSecurity/benefitFactor.ts, socialSecurity/claimFactor.ts, socialSecurity/disability.ts, socialSecurity/familyMaximum.ts, socialSecurity/maritalBenefits.ts, socialSecurity/nra.ts, socialSecurity/piaFromEarnings.ts, socialSecurity/ssaWageData.ts, socialSecurity/survivorBenefit.ts, projection/internal/annualSocialSecurity.ts, or projection/simulate.ts. A benefit for a month before 2024 is outside the projection, which starts in the current year.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'P.L. 118-273, § 2(a)',
      url: 'https://www.govinfo.gov/content/pkg/PLAW-118publ273/pdf/PLAW-118publ273.pdf',
      quotedText:
        'Section 202(k) of the Social Security Act (42 U.S.C. 402(k)) is amended by striking paragraph (5).',
    }, {
      kind: 'statute',
      citation: 'P.L. 118-273, § 3(a)',
      url: 'https://www.govinfo.gov/content/pkg/PLAW-118publ273/pdf/PLAW-118publ273.pdf',
      // The enrolled text continues immediately into subsection (b), so the
      // terminal U+2026 honestly discloses that omitted continuation.
      quotedText:
        'Section 215 of the Social Security Act (42 U.S.C. 415) is amended— (1) in subsection (a), by striking paragraph (7); (2) in subsection (d), by striking paragraph (3); and (3) in subsection (f), by striking paragraph (9)…',
    }, {
      kind: 'statute',
      citation: 'P.L. 118-273, § 4',
      url: 'https://www.govinfo.gov/content/pkg/PLAW-118publ273/pdf/PLAW-118publ273.pdf',
      quotedText:
        'The amendments made by this Act shall apply with respect to monthly insurance benefits payable under title II of the Social Security Act for months after December 2023.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-30',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
    ],
  },

  'usc-42-402-r-survivor-deemed-filing-exemption': {
    title: 'Survivor benefits are exempt from deemed filing, but a whole-plan survivor/own switch is not representable',
    statement:
      'Section 402(r) addresses only old-age and wife’s or husband’s insurance benefits, not survivor benefits. SSA confirms that deemed filing does not apply to survivor benefits: a widow(er) entitled to survivor benefits is not deemed to file for retirement insurance benefits and may restrict the widow(er) application while delaying retirement insurance benefits. A survivor↔own claim-age sequence is therefore legally available, but the Plan has only one `claimAge` on each Social Security stream (clamped to ages 62–70) and no separate survivor claim age, so a survivor-only claim at 60 is independently unrepresentable. The whole-plan ledger consequently cannot price the sequence and produces no figure from it.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a survivor claim age separate from the stream\'s single claimAge, which is clamped to ages 62 through 70',
      'a restricted widow(er) application that delays retirement insurance benefits',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'model/plan.ts defines a Social Security stream with one `claimAge` whose years are schema-clamped to 62–70. annualSocialSecurity.ts starts both the own and the survivor benefit at that same stream field, reducing the survivor benefit from the later of that claim and the month of death, so no accepted Plan can supply the two claim dates a switch requires (including a survivor-only claim at 60). The separate planner-ui survivorSwitching view illustrates two dates but does not make them ledger inputs.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(r)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is eligible for a wife\'s or husband\'s insurance benefit (except in the case of eligibility pursuant to clause (ii) of subsection (b)(1)(B) or subsection (c)(1)(B), as appropriate), in any month for which the individual is entitled to an old-age insurance benefit, such individual shall be deemed to have filed an application for wife\'s or husband\'s insurance benefits for such month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(r)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is eligible (but for subsection (k)(4)) for an old-age insurance benefit in any month for which the individual is entitled to a wife\'s or husband\'s insurance benefit (except in the case of entitlement pursuant to clause (ii) of subsection (b)(1)(B) or subsection (c)(1)(B), as appropriate), such individual shall be deemed to have filed an application for old-age insurance benefits-',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS GN 00204.035, § B',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0200204035',
      quotedText:
        'Deemed filing does not apply to survivor benefits. For example, when a claimant becomes entitled to widow(er)s benefits (WIB), they are not deemed to file for RIB. The claimant may restrict the WIB application and delay filing for RIB.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'usc-42-402-e-2-widow-full-pia': {
    title: 'A widow benefit is the whole PIA, not half of it',
    statement:
      'The widow or widower insurance benefit is equal to the primary insurance amount of the deceased individual, that amount being the one determined after the subsection\u2019s own subparagraphs (B) and (C) have been applied. It is not the one-half fraction that applies to a spouse of a living worker, so the amount payable roughly doubles at the moment the relationship changes from spousal to survivor. The whole primary insurance amount is a floor on the survivor base rather than a ceiling on it: subparagraph (C) can deem it up to the deceased’s delayed-retirement-increased benefit, a limb registered and fixture-pinned separately at cfr-20-404-338-survivor-deceased-drc-pass-through.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record covers the whole-PIA limb only: its test holds the deceased at FRA so the whole-versus-half readings discriminate without delayed credits in play. The subparagraph (C) deeming that carries the deceased\u2019s delayed credits into the survivor base is pinned by a test at cfr-20-404-338-survivor-deceased-drc-pass-through. The early-deceased RIB-LIM amount and its ordering relative to the survivor\u2019s own age reduction are registered separately at poms-rs-00615-320-rib-lim-after-survivor-reduction.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(A)',
      url: 'https://www.law.cornell.edu/uscode/text/42/402',
      quotedText:
        'such widow\u2019s insurance benefit for each month shall be equal to the primary insurance amount (as determined for purposes of this subsection after application of subparagraphs (B) and (C)) of such deceased individual.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: ['packages/engine/src/socialSecurity/survivorBenefit.ts'],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorBenefitMonthly',
    ],
  },

  'usc-42-402-q-1-widow-survivor-early-reduction-schedule': {
    title: 'A survivor claim at 60 starts at 71.5 percent and rises to the survivor FRA amount',
    statement:
      'survivorBenefit.ts applies a 71.5 percent factor at age 60 and raises it linearly by month to 100 percent at the supplied survivor full retirement age. Section 402 permits widow(er) entitlement from age 60, measures the reduction period from the later of entitlement or age 60 through the month before retirement age, and reduces the benefit for that period; POMS confirms that the maximum reduction remains 28.5 percent as the survivor FRA changes. The helper therefore pays 71.5–100 percent of its deceased-benefit base by claim age, conditional on the separately registered survivor-FRA schedule.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record is confined to the reduction curve after a survivor FRA has been supplied. The survivor FRA schedule itself, keyed to the year the survivor turns 60, is recorded separately at usc-42-416-l-survivor-fra-age-60-attainment-cohorts; it is not a competing reading of this helper’s month interpolation. The month the reduction is measured from, the first month of widow(er) entitlement, is registered at usc-42-402-q-6-A-iii-widow-reduction-from-entitlement-month.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(1)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(B)(i) has attained age 60, or (ii) has attained age 50 but has not attained age 60 and is under a disability',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'if the first month for which an individual is entitled to an old-age, wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit is a month before the month in which such individual attains retirement age, the amount of such benefit for such month and for any subsequent month shall, subject to the succeeding paragraphs of this subsection, be reduced by-',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '19/40 of 1 percent of such amount if such benefit is a widow\'s or widower\'s insurance benefit, multiplied by',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(1)(B)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'the number of months in the reduction period for such benefit (determined under paragraph (6)), if such benefit is for a month before the month in which such individual attains retirement age, or',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(6)(A)(iii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'in the case of a widow\'s or widower\'s insurance benefit, with the first day of the first month for which such individual is entitled to such benefit or the first day of the month in which such individual attains age 60, whichever is the later, and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(6)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'ending with the last day of the month before the month in which such individual attains retirement age.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.301, § B.1.b',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615301',
      quotedText:
        'For people born after 1/1/40, FRA is gradually increased to age 67. However, the maximum reduction is still set at 28.5%. This causes the fractions involved in widow(er) reduction to vary depending on the date of birth.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: ['packages/engine/src/socialSecurity/survivorBenefit.ts'],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorReductionFactor',
    ],
  },

  'usc-42-402-q-6-A-iii-widow-reduction-from-entitlement-month': {
    title: 'A widow(er) benefit is reduced from its own first month of entitlement, not from an earlier own claim',
    statement:
      'annualSocialSecurity.ts reduces a current spouse’s widow(er) benefit for the months from the first month of widow(er) entitlement to the survivor’s full retirement age. Under the plan’s one claim age that month is the later of the survivor’s own configured claim month and January of the year after the worker died, the first month the projection pays the survivor (it keeps the worker alive through the last year of the life age); survivorBenefit.ts#widowEntitlementAgeMonths computes the survivor’s age in that month, and survivorReductionFactor adds the age-60 floor. A widow(er) benefit on a former spouse who died starts with the claimant’s own claim, since the plan holds no date of that death, unless a remarriage before 60 bars it until the current spouse’s death ends the later marriage: entitlement can then begin only with the month that marriage ended (POMS RS 00207.003 A), so the reduction runs from the January after the death, the first month the claimant is unmarried and the projection pays the benefit; householdYear.ts#socialSecurityYear takes that month from maritalBenefits.ts#formerSpouseSurvivorEntitlementAgeMonths. A remarriage at 60 or later is disregarded (42 U.S.C. 402(e)(3)(A); cfr-20-404-335-ordinary-widow-eligibility), so it bars nothing and the reduction runs from the own claim. Section 402(q)(6)(A)(iii) starts the widow(er) reduction period with the first month of entitlement or the month of age 60, whichever is later; section 402(q)(3)(E) keeps an old-age benefit claimed earlier from carrying its own reduction months into the widow(er) benefit; and 20 CFR 404.621(a)(4)(ii) lets a widow(er) choose entitlement from the month of death, while the month after it is equally lawful. From the survivor’s full-retirement-age month the reduction months are cut by the months of the widow(er) reduction period in which the widow(er) benefit itself was withheld under the earnings test (section 402(q)(7)(A)), which the projection counts separately from months withheld from the survivor’s own benefit before the death. The reduction period ends before the survivor full-retirement-age month, so a month withheld after it, while the survivor is still under the old-age full retirement age that governs the earnings test, is not credited to the widow(er) benefit.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan states a life age, not a date of death, so December of the last year alive is the latest month of death it allows, the same month the survivor of a worker who died before claiming is priced from, and the projection first pays the survivor in the January after it. Entitlement from the month of death itself (20 CFR 404.621(a)(4)(ii)) is not modeled for the months of the death year: the projection pays no survivor benefit for them, so it starts the reduction with January, the first month it pays, rather than count a month of reduction that buys no payment. A survivor is therefore reduced for her age in that January, or at her own later claim. Until 2026-09-27 the engine reduced the widow(er) benefit at the survivor’s own claim age, as if the survivor had been widowed when she first claimed her own benefit. The companion test prices a survivor born in September 1962 who claimed her own benefit at 62 and is widowed in December 2026, so that her widow(er) benefit starts in January 2027 at 772 months: her widow(er) factor is 1 minus 0.285 times 32 over 84, and as the survivor of a worker with a 2,600 dollar PIA who claimed at 63 she is paid the 2,145 dollar limit, 25,740 dollars in 2027, where a reduction at her own claim age gives 24,848.57. A second test holds that ten months withheld from her own benefit before the death are not credited to the widow(er) benefit at her full retirement age: 27,812.57 dollars in 2029 rather than 28,871.14. The crediting months are the months of each benefit\'s reduction period with a deduction (poms-rs-00615-482-arf-crediting-months), and they take effect in the survivor full-retirement-age month (cfr-20-404-412-b-arf-effective-fra-month). A third test takes a widow born in January 1960, whose survivor full retirement age of 66 and 8 months falls in September 2026 and whose old-age full retirement age in January 2027: of the eleven months her 2026 wages withhold, only January to August are in the widow(er) reduction period, so from 2027 her widow(er) benefit is priced 48 months early, 19,896 dollars a year, where crediting all eleven paid 20,152.50. For a former spouse who died, the plan holds no date of death, and the widow(er) benefit is taken to start with the claimant’s own claim, or, when a remarriage before 60 bars it until the current spouse’s death, with the January after that death (POMS RS 00207.003 A: “Entitlement can begin with the month the subsequent marriage terminated”; the projection pays no survivor benefit for the months of the death year, as above). Until the implementation review of D-SS-ANALYSIS-EARNINGS-TEST the engine reduced that benefit from the claimant’s own claim as well. Another companion test (the review’s case B) takes a claimant born in February 1964 who claims at 62 and remarried at 55 to a husband who dies in December 2030: from January 2031, at 803 months, one month before her survivor full retirement age, the benefit on her first husband, whose PIA was 3,000 dollars, pays 3,000 times (1 minus 0.285 over 84), 35,877.86 dollars a year, where the reduction from her own claim at 744 months pays 28,671.43. A further test holds the age-60 boundary: with the same first husband, a 1,200 dollar PIA of her own and a current husband with a 2,200 dollar PIA who dies in December 2032, a remarriage at exactly 60 is disregarded, so the benefit is reduced from her own claim and pays 28,671.43 dollars in 2033, while a remarriage at 59 bars it until the death and pays the unreduced 36,000 from January 2033, past her survivor full retirement age. The own old-age benefit’s reduction is credited with every withheld month of its own reduction period, including the months in which the widow(er) benefit was the one paid: a widow(er) entitled to both is paid the own benefit plus the widow(er) excess (402(k)(3)(A)), which the projection pays as the larger of the two, and the earnings test makes its deductions from every payment to which she is entitled (403(b)(1)), so in such a month the old-age benefit, too, was subject to deductions (402(q)(7)(A); 20 CFR 404.412(a)(1)). A second companion test prices a widow born in January 1965 with a 2,000 dollar PIA who claims at 62 in January 2027, widowed in 2026 by a worker with a 2,400 dollar PIA who claimed at 62: 60 months withheld from her widow(er) benefit through 2031 take her own benefit to 2,000 dollars in 2032, above the 1,980 dollar limit, so she is paid 24,000 dollars, where crediting only months in which her own benefit was the one paid would keep it at 1,400 and pay 23,760. The widow(er) and spouse counts are kept for each record the benefit is paid on, the current spouse or each former-spouse entry (householdYear.ts#auxiliaryBenefitSourceKey), because 402(q)(7)(A) excludes only the months in which “such benefit” was withheld: a third companion test gives the same widow a 1,000 dollar PIA and a former spouse with a 2,200 dollar PIA who died after claiming at full retirement age; the 60 months withheld from her current husband’s widow(er) benefit take it to the 1,980 dollar limit in 2032 and leave the former spouse’s at 1,752.14, so she is paid 23,760 dollars, where crediting them to both records would pay 26,400.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(6)(A)(iii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'in the case of a widow\'s or widower\'s insurance benefit, with the first day of the first month for which such individual is entitled to such benefit or the first day of the month in which such individual attains age 60, whichever is the later, and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(3)(E)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Notwithstanding subparagraph (A) of this paragraph, if the first month for which an individual is entitled to a widow\'s or widower\'s insurance benefit is a month for which such individual is also entitled to an old-age insurance benefit to which such individual was first entitled for that month or for a month before she or he became entitled to a widow\'s or widower\'s benefit, the reduction in such widow\'s or widower\'s insurance benefit shall be determined under paragraph (1).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(7)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, the "adjusted reduction period" for an individual\'s old-age, wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit is the reduction period prescribed in paragraph (6) for such benefit, excluding- (A) any month in which such benefit was subject to deductions under section 403(b), 403(c)(1), 403(d)(1), or 422(b) of this title,',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.410(c)(1)',
      url: 'https://www.law.cornell.edu/cfr/text/20/404.410',
      quotedText:
        'The number of months of entitlement prior to full retirement age is multiplied by .285 and then divided by the number of months in the period beginning with the month of attainment of age 60 and ending with the month immediately before the month of attainment of full retirement age.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.621(a)(4)(ii)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR7863a9f033e7183/section-404.621',
      quotedText:
        'You are a widow, widower, or surviving divorced spouse of the insured person who died in the month before you applied and you were at least age 60 in the month of death of the insured person on whose earnings record you are claiming benefits. In this case, you can be entitled beginning with the month the insured person died if you choose and if you file your application on or after July 1, 1983.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(b)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'Deductions, in such amounts and at such time or times as the Commissioner of Social Security shall determine, shall be made from any payment or payments under this subchapter to which an individual is entitled,',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.412(a)(1)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.412',
      quotedText:
        'The following months are not counted for purposes of reducing benefits in accordance with § 404.410; (1) Months subject to deduction under § 404.415 or § 404.417;',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00207.003 A',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300207003',
      quotedText: 'Entitlement can begin with the month the subsequent marriage terminated regardless if the marriage ended by death or divorce.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/nra.ts',
      'packages/engine/src/socialSecurity/survivorBenefit.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/nra.ts#attainedAgeMonthsInMonth',
      'packages/engine/src/socialSecurity/survivorBenefit.ts#widowEntitlementAgeMonths',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#formerSpouseSurvivorEntitlementAgeMonths',
    ],
  },

  'poms-rs-00615-320-rib-lim-after-survivor-reduction': {
    title: 'RIB-LIM is tested after the widow(er) age reduction',
    statement:
      'survivorBenefit.ts takes the widow(er) base as the deceased’s PIA, deemed up to the deceased’s old-age benefit when that is larger, and reduces it for the survivor’s age first. Only then, and only when the deceased was at some time entitled to an old-age benefit reduced for claiming before full retirement age, does it apply the limit of 42 U.S.C. 402(e)(2)(D): an amount greater than both the deceased’s actual reduced benefit and 82.5 percent of the PIA is cut to the larger of the two. A deceased who never claimed, claimed at or after full retirement age, or was paid disability benefits is not limited.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The code computes `min(max(PIA, actual) x factor, max(actual, 0.825 x PIA))` when the deceased was ever paid a reduced old-age benefit, and `max(PIA, actual) x factor` otherwise, where the factor is the widow(er) reduction for age. The two forms agree whenever the deceased’s actual benefit is at or above the PIA. The companion test sets a 2,000-dollar PIA, a 1,400-dollar deceased reduced benefit, and a survivor claim at 63 against a 66-year survivor FRA: the widow(er) amount after reduction for age is 2,000 x .8575 = 1,715, which exceeds both limits, so the survivor is paid the larger limit, 1,650 dollars. The engine until 2026-09-27 chose the 1,650-dollar limit first and reduced it again for age, paying 1,414.875; that reading is rejected in the same test. A second case pays the unlimited 1,715 dollars when the deceased was never paid a reduced benefit. The deceased’s actual benefit keeps any adjustment of the reduction factor for months withheld under the earnings test, as POMS RS 00615.320 B.2.c directs.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If the deceased individual (on the basis of whose wages and self-employment income a widow or surviving divorced wife is entitled to widow\'s insurance benefits under this subsection) was, at any time, entitled to an old-age insurance benefit which was reduced by reason of the application of subsection (q), the widow\'s insurance benefit of such widow or surviving divorced wife for any month shall, if the amount of the widow\'s insurance benefit of such widow or surviving divorced wife (as determined under subparagraph (A) and after application of subsection (q)) is greater than- (i) the amount of the old-age insurance benefit to which such deceased individual would have been entitled (after application of subsection (q)) for such month if such individual were still living and paragraph (5) or (6) of section 415(f) of this title were applied, where applicable, and (ii) 82½ percent of the primary insurance amount (as determined without regard to subparagraph (C)) of such deceased individual, be reduced to the amount referred to in clause (i), or (if greater) the amount referred to in clause (ii).',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.338(c)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.338',
      quotedText:
        'Your monthly benefit will be reduced if the insured person chooses to receive old-age benefits before reaching full retirement age. If so, your benefit will be reduced to the amount the insured person would be receiving if alive, or 82 1⁄2 percent of his or her primary insurance amount, whichever is larger.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § A.1',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText:
        'Consider the RIB LIM when the WIB is effective beginning 01/73 or later if the deceased NH was ever entitled to a reduced RIB or reduced DIB.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § A.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText: 'A widow(er)\'s benefit is limited to the larger of:',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § A.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText: '82 1/2 percent of the NH\'s death PIA, or',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § A.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText:
        'the reduced RIB or DIB amount to which the NH would have been entitled if they had lived (RIB LIM).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § A.3',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText:
        'The RIB LIM will apply when the WIB after adjustment for the family maximum and reduction for age is more than BOTH 82 1/2 percent of the NH\'s death PIA and the RIB or DIB if they were alive.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
      'packages/engine/src/socialSecurity/survivorBenefit.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#maritalBenefitFor',
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorBenefitMonthly',
    ],
  },

  'usc-42-402-i-lump-sum-death-payment': {
    title: 'The $255 Social Security lump-sum death payment is outside the Plan',
    statement:
      'The engine emits no Social Security lump-sum death payment. Section 402(i) and 20 CFR 404.390 permit a payment of up to $255 only for a fully or currently insured deceased worker and condition the normal widow(er) payment on living in the same household at death, with alternative payees and application rules if that condition is absent. A married couple where one dies is expressible as a same-household fact, but no accepted Plan input supplies fully or currently insured status as such, an application within two years, or the statutory alternative payee facts, and the engine has no death-payment surface, so no accepted Plan reaches this rule.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'fully or currently insured status as such',
      'an application filed within two years of death',
      'the statutory alternative-payee facts when the same-household condition is absent',
      'a death-payment surface for the engine to pay it out of',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The engine has no death-payment input or output at all (no simulate.ts pass emits a lump sum and no accepted input feeds one), and the further statutory facts (fully or currently insured status as such, the application within two years, alternative payees) have no Plan fields. A married couple where one dies is expressible, so outOfScope does not rest on unrepresentable household facts. A one-time $255 payment is an absence, not an approximation, because the engine emits no figure the rule could correct.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Upon the death, after August 1950, of an individual who died a fully or currently insured individual, an amount equal to three times such individual\'s primary insurance amount (as determined without regard to the amendments made by section 2201 of the Omnibus Budget Reconciliation Act of 1981, relating to the repeal of the minimum benefit provisions), or an amount equal to $255, whichever is the smaller, shall be paid in a lump sum to the person, if any, determined by the Commissioner of Social Security to be the widow or widower of the deceased and to have been living in the same household with the deceased at the time of death.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'No payment shall be made to any person under this subsection unless application therefor shall have been filed, by or on behalf of such person (whether or not legally competent), prior to the expiration of two years after the date of death of such insured individual, or unless such person was entitled to wife\'s or husband\'s insurance benefits, on the basis of the wages and self-employment income of such insured individual, for the month preceding the month in which such individual died.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.390',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR1c2245c503cd9d5/section-404.390',
      quotedText:
        'If a person is fully or currently insured when he or she dies, a lump-sum death payment of $255 may be paid to the widow or widower of the deceased if he or she was living in the same household with the deceased at the time of his or her death. If the insured is not survived by a widow(er) who meets this requirement, all or part of the $255 payment may be made to someone else as described in § 404.392.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-402-e-1-a-current-survivor-remarriage-before-60': {
    title: 'A current-spouse survivor’s later remarriage is outside the Plan',
    statement:
      'The current-couple survivor step-up has no accepted fact for a survivor’s remarriage after the worker dies, so it cannot apply the rule that remarriage before 60 ends widow(er) eligibility while remarriage after 60 is disregarded. The narrower former-spouse path does carry `remarriedAtAge`, and bars a deceased former spouse\'s survivor benefit after a remarriage below 60, or on a blank remarriage age, while the claimant is married; this out-of-scope record is limited to the unrepresentable current-spouse transition.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a remarriage of the surviving member of the current couple after the worker\'s death: only formerSpouseSchema carries remarriedAtAge',
      'the age at that remarriage, which decides whether widow(er) eligibility ends',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Absence-record surface is model/plan.ts: a Social Security stream for a current household spouse has no post-death remarriage age, date, or status. formerSpouseSchema has `remarriedAtAge` only for an already-deceased former spouse, which is why maritalBenefits.ts can model that separate input path but cannot supply the missing future fact for the current-couple survivor pass. No accepted Plan can therefore trigger the current-spouse rule without inventing a remarriage.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'of an individual who died a fully insured individual, if such widow or such surviving divorced wife- (A) is not married,',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'a widow or surviving divorced wife marries after attaining age 60 (or after attaining age 50 if she was entitled before such marriage occurred to benefits based on disability under this subsection), or',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText: 'such marriage shall be deemed not to have occurred.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.335(e)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.335',
      quotedText:
        'You are unmarried, unless for benefits for months after 1983 you meet one of the conditions in paragraphs (e)(1) through (3) of this section:',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.335(e)(1)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.335',
      quotedText: 'You remarried after you became 60 years old.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-402-d-2-child-survivor-benefit': {
    title: 'Child survivor benefits are outside the Plan',
    statement:
      'The engine does not create a child survivor benefit. A deceased worker’s eligible child receives three-fourths of the worker’s primary insurance amount under section 402(d)(2), and section 403(a) can reduce benefits on that worker’s record to the family maximum; the Plan has no child person, dependency, age/student/disability eligibility, or child Social Security stream through which either amount can be reached.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a child person in the household',
      'the child\'s dependency on the worker',
      'the age, student, or disability eligibility the benefit turns on',
      'a child Social Security stream to pay three-fourths of the PIA into',
      'the section 403(a) family maximum applied across one worker\'s record',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Absence-record surface is model/plan.ts: `household.hasQualifyingDependent` is a tax-filing boolean, not a child identity, dependency, age, student, disability, or Social Security-benefit record. familyMaximum.ts therefore caps only a modeled current-spouse auxiliary and has no child allocation to price. No accepted Plan supplies the trigger facts for a child survivor benefit.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(d)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Such child\'s insurance benefit for each month shall, if the individual on the basis of whose wages and self-employment income the child is entitled to such benefit has not died prior to the end of such month, be equal to one-half of the primary insurance amount of such individual for such month. Such child\'s insurance benefit for each month shall, if such individual has died in or prior to such month, be equal to three-fourths of the primary insurance amount of such individual.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'the total monthly benefits to which beneficiaries may be entitled under section 402 or 423 of this title for a month on the basis of the wages and self-employment income of such individual shall, except as provided by paragraphs (3) and (6) (but prior to any increases resulting from the application of paragraph (2)(A)(ii)(III) of section 415(i) of this title), be reduced as necessary so as not to exceed-',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-416-l-survivor-fra-age-60-attainment-cohorts': {
    title: 'The survivor full retirement age follows the year the survivor turns 60, from 65 up to 67',
    statement:
      'nra.ts keeps a survivor FRA separate from retirement FRA and follows the statutory schedule. Section 416(l) keys retirement age to the calendar year the claimant attains early retirement age, and sets that early age at 60 for survivor benefits, so the statutory survivor schedule is: 65 for an effective birth year of 1939 or earlier (age 60 before 2000); 65 years and 2 months for 1940, rising by 2 months a year to 65 years and 10 months for 1944 (age 60 in 2000 through 2004); 66 for 1945 through 1956 (age 60 in 2005 through 2016); 66 years and 2 months for 1957, rising to 66 years and 10 months for 1961 (age 60 in 2017 through 2021); and 67 for 1962 and later. 20 CFR 404.409(b) prints the same schedule by date of birth for every birth from January 2, 1912 onward. survivorFraForBirthYear returns the worker schedule of fraForBirthYear for the effective birth year two years earlier, because a survivor born in a given year turns 60 in the same calendar year that a worker born two years earlier turns 62, and section 416(l)(1) keys both schedules to that calendar year. Births before January 2, 1912, for which the regulation’s table gives an earlier age, are outside any projection RetireGolden runs and outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Until 2026-09-25 the engine kept a separate survivor table that departed from the statute at both ends: it stopped at 66 years and 8 months from an effective birth year of 1960 on (800 months, where the statute gives 802 for 1961 and 804 for 1962 or later), and for 1940 through 1950 it ran six birth years late (for 1946, 782 months against 792). Deriving the survivor schedule from the worker schedule leaves one table to maintain, so the two cannot drift again. The companion tests pin every cohort from 1939 to 1962 against the statutory months.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'with respect to an individual who attains early retirement age (as defined in paragraph (2)) before January 1, 2000, 65 years of age;',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'with respect to an individual who attains early retirement age after December 31, 1999, and before January 1, 2005, 65 years of age plus the number of months in the age increase factor (as determined under paragraph (3)) for the calendar year in which such individual attains early retirement age;',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'with respect to an individual who attains early retirement age after December 31, 2004, and before January 1, 2017, 66 years of age;',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'with respect to an individual who attains early retirement age after December 31, 2016, and before January 1, 2022, 66 years of age plus the number of months in the age increase factor (as determined under paragraph (3)) for the calendar year in which such individual attains early retirement age; and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(1)(E)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'with respect to an individual who attains early retirement age after December 31, 2021, 67 years of age.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'The term "early retirement age" means age 62 in the case of an old-age, wife\'s, or husband\'s insurance benefit, and age 60 in the case of a widow\'s or widower\'s insurance benefit.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'With respect to an individual who attains early retirement age in the 5-year period consisting of the calendar years 2000 through 2004, the age increase factor shall be equal to two-twelfths of the number of months in the period beginning with January 2000 and ending with December of the year in which the individual attains early retirement age.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 416(l)(3)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section416&num=0&edition=prelim',
      quotedText:
        'With respect to an individual who attains early retirement age in the 5-year period consisting of the calendar years 2017 through 2021, the age increase factor shall be equal to two-twelfths of the number of months in the period beginning with January 2017 and ending with December of the year in which the individual attains early retirement age.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.409(b)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.409',
      quotedText:
        'You may receive unreduced widow\'s or widower\'s benefits beginning with the month you attain the age shown. If your birth date is: Full retirement age is: Before 1/2/1912 62 years. 1/2/1912—1/1/1940 65 years. 1/2/1940—1/1/1941 65 years and 2 months. 1/2/1941—1/1/1942 65 years and 4 months. 1/2/1942—1/1/1943 65 years and 6 months. 1/2/1943—1/1/1944 65 years and 8 months. 1/2/1944—1/1/1945 65 years and 10 months. 1/2/1945—1/1/1957 66 years. 1/2/1957—1/1/1958 66 years and 2 months. 1/2/1958—1/1/1959 66 years and 4 months. 1/2/1959—1/1/1960 66 years and 6 months. 1/2/1960—1/1/1961 66 years and 8 months. 1/2/1961—1/1/1962 66 years and 10 months. 1/2/1962 and later 67 years.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-23',
    implementedBy: ['packages/engine/src/socialSecurity/nra.ts'],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/nra.ts#survivorFraForBirthYear',
    ],
  },

  'usc-42-402-e-2-a-survivor-own-delay-no-drc': {
    title: 'A survivor’s own delay past survivor FRA earns no delayed-retirement credits',
    statement:
      'survivorBenefit.ts stops the survivor age-reduction factor at 100 percent at survivor FRA and does not add a delayed-retirement-credit factor when the survivor waits longer. Section 402(e)(2)(A) fixes the widow(er) amount at the deceased worker’s PIA as adjusted under that subsection, while the DRC regulation defines credits as an increase to an old-age benefit. The survivor’s own delay after survivor FRA therefore does not increase the survivor amount.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This rule is intentionally distinct from the deceased worker’s DRC pass-through. The survivor amount is not a retirement claim by the survivor, so the helper permits the deceased’s already-earned credits in the base but does not manufacture new credits from the survivor’s post-FRA delay.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Except as provided in subsection (q) and subparagraph (D) of this paragraph, such widow\'s insurance benefit for each month shall be equal to the primary insurance amount (as determined for purposes of this subsection after application of subparagraphs (B) and (C)) of such deceased individual.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.313(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.313',
      quotedText:
        'Delayed retirement credits (DRCs) are credits we use to increase the amount of your old-age benefit amount.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: ['packages/engine/src/socialSecurity/survivorBenefit.ts'],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorBenefitMonthly',
    ],
  },

  'cfr-20-404-338-survivor-deceased-drc-pass-through': {
    title: 'The deceased worker’s delayed-retirement credits pass through to the survivor base',
    statement:
      'survivorBenefit.ts accepts the deceased worker’s actual claim-age-adjusted amount as the survivor base when it exceeds the PIA, as section 402(e)(2)(C) deems it. Section 404.338 expressly permits an increased survivor monthly amount where the insured person delayed filing and earned delayed-retirement credits. The engine therefore carries a deceased worker’s earned DRCs into the survivor base; it does not grant DRCs for the survivor’s own delay. This record covers a worker who claimed before death. For a worker who died before claiming, the base is the benefit the worker would have received for the month before the death, with the credits earned by then, registered as usc-42-402-e-survivor-of-worker-who-died-before-claiming.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The general DRC-accrual rule is registered at cfr-20-404-313-delayed-retirement-credit. This narrower record covers its survivor consequence and is tested without a survivor reduction so the test isolates whether the deceased worker’s actual increased amount survives into the base.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If such deceased individual was (or upon application would have been) entitled to an old-age insurance benefit which was increased (or subject to being increased) on account of delayed retirement under the provisions of subsection (w), then, for purposes of this subsection, such individual\'s primary insurance amount, if less than the old-age insurance benefit (increased, where applicable, under paragraph (5) or (6) of section 415(f) of this title and under section 415(i) of this title as if such individual were still alive in the case of an individual who has died) which he was receiving (or would upon application have received) for the month prior to the month in which he died, shall be deemed to be equal to such old-age insurance benefit, and (notwithstanding the provisions of paragraph (3) of such subsection (w)) the number of increment months shall include any month in the months of the calendar year in which he died, prior to the month in which he died, which satisfy the conditions in paragraph (2) of such subsection (w).',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.338(b)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.338',
      quotedText:
        'We may increase your monthly benefit amount if the insured person delays filing for benefits or requests voluntary suspension of benefits, and thereby earns delayed retirement credit (see § 404.313), and/or works before the year 2000 after reaching full retirement age (as defined in § 404.409(a)). The amount of your monthly benefit may change as explained in § 404.304.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/socialSecurity/survivorBenefit.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorBenefitMonthly',
    ],
  },

  'usc-42-402-e-survivor-of-worker-who-died-before-claiming': {
    title: 'When a worker dies before claiming, the survivor benefit starts after the death, on the benefit earned by then',
    statement:
      'When a worker dies without having claimed, annualSocialSecurity.ts prices the survivor base on the benefit the worker would upon application have received for the month before the death, whatever claim age the plan configured, and makes it available from the first year after the death. survivorBenefit.ts#neverClaimedDeceasedFactor counts delayed retirement credits from the month the worker attains full retirement age up to but not including the month of death, stopping before the month the worker attains 70, and applies no early-claim reduction, so the base is never below the PIA and the 82.5 percent limit cannot bind. Section 402(e)(1) entitles the widow(er) of an individual who died a fully insured individual, once the widow(er) is not married, has attained age 60 and has filed an application (and meets the provision’s other conditions), for each month beginning with the first month in which the widow(er) becomes so entitled; none of its conditions is that the worker had claimed. 20 CFR 404.337(a) starts entitlement with the first month the application covers in which every other requirement is met, and 404.621(a) lets an application reach back up to 6 months, but not into months that would be reduced for age unless the widow(er) was at least 60 in the month of death and applies in the following month, in which case entitlement can begin with the month of death. Under section 402(e)(2)(A) and (C) the base is the worker’s PIA, deemed up to the old-age benefit the worker would upon application have received for the month before the month of death; 20 CFR 404.313(e)(1) accordingly counts delayed retirement credits only up to but not including the month of death, 404.313(a) earns them only from the month the worker attains full retirement age, and section 402(w)(2)(A) counts only the months before the month the worker attains 70. Each credit is worth the percentage 404.313(b)(2) gives for the worker’s date of birth. The section 402(e)(2)(D) limit, the larger of the worker’s reduced benefit and 82.5 percent of the PIA, applies only where the worker was at any time entitled to an old-age benefit reduced under subsection (q), so a worker who never claimed passes on neither an early-claim reduction nor that limit. The survivor’s own single claim age also gates the survivor benefit: the survivor is paid from the first year after the death or from the year the survivor reaches that claim age, whichever is later, which is registered separately at usc-42-402-r-survivor-deemed-filing-exemption. The record covers a worker who dies at 62 or later. For a death before 62 the law computes the PIA with the death as the eligibility event, and section 402(e)(2)(B) can raise it for survivor purposes; the engine uses the PIA as entered, which the survivor-benefit calculation states as a limit, and this record makes no claim about that case.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan states a life age, not a date of death, and the ledger is annual: it keeps a person alive through the whole calendar year in which the life age is attained, so the engine takes December of that year, the latest month the life age allows, as the month of death. Credits then run through November and the survivor amount starts in January of the next year. A real death earlier in that year would let the survivor be paid sooner, by up to eleven months, since the law can pay from the month of death, and between full retirement age and 70 it would earn fewer credits; the engine does not model a death month inside the year. Whether the worker claimed before dying is decided the way the ledger pays claims, in whole years: a configured claim age whose year is the year of death counts as a claim made, and the survivor base is then the benefit the ledger paid him. An example, with no cost-of-living increases: a worker born in January 1962 has a 2,000 dollar primary insurance amount and a full retirement age of 67, plans to claim at 70, and dies at 64 in December 2026. The surviving spouse, born in January 1960, is 66, with her own 600 dollar benefit and a planned claim age of 67. She is paid 2,000 dollars a month from 2027: she is past her survivor full retirement age, so nothing is taken off, and the worker earned no delayed retirement credits before dying. Had he died at 69 in December 2031, he would have earned 35 months of credits, January 2029 through November 2031, and she would be paid 2,000 times 1.23333, or 2,466.67 dollars a month, from 2032, not the 2,480 dollars he would have received at 70. Until 2026-09-25 the engine priced the dead worker as a claim at the configured age, which paid her 600 dollars a month through 2031 and 2,480 from 2032 in the first case.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(1) The widow (as defined in section 416(c) of this title) and every surviving divorced wife (as defined in section 416(d) of this title) of an individual who died a fully insured individual, if such widow or such surviving divorced wife- (A) is not married, (B)(i) has attained age 60, or (ii) has attained age 50 but has not attained age 60 and is under a disability (as defined in section 423(d) of this title) which began before the end of the period specified in paragraph (4), (C)(i) has filed application for widow\'s insurance benefits, (ii) was entitled to wife\'s insurance benefits, on the basis of the wages and self-employment income of such individual, for the month preceding the month in which such individual died, and- (I) has attained retirement age (as defined in section 416(l) of this title), (II) is not entitled to benefits under subsection (a) or section 423 of this title, or (III) has in effect a certificate (described in paragraph (8)) filed by her with the Commissioner of Social Security, in accordance with regulations prescribed by the Commissioner of Social Security, in which she elects to receive widow\'s insurance benefits (subject to reduction as provided in subsection (q)), or (iii) was entitled, on the basis of such wages and self-employment income, to mother\'s insurance benefits for the month preceding the month in which she attained retirement age (as defined in section 416(l) of this title), and (D) is not entitled to old-age insurance benefits or is entitled to old-age insurance benefits each of which is less than the primary insurance amount (as determined after application of subparagraphs (B) and (C) of paragraph (2)) of such deceased individual, shall be entitled to a widow\'s insurance benefit for each month, beginning with- (E) if she satisfies subparagraph (B) by reason of clause (i) thereof, the first month in which she becomes so entitled to such insurance benefits, or',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Except as provided in subsection (q) and subparagraph (D) of this paragraph, such widow\'s insurance benefit for each month shall be equal to the primary insurance amount (as determined for purposes of this subsection after application of subparagraphs (B) and (C)) of such deceased individual.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(B)(i), (iii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(B)(i) For purposes of this subsection, in any case in which such deceased individual dies before attaining age 62 and section 415(a)(1) of this title (as in effect after December 1978) is applicable in determining such individual\'s primary insurance amount- ... (iii) This subparagraph shall apply with respect to any benefit under this subsection only to the extent its application does not result in a primary insurance amount for purposes of this subsection which is less than the primary insurance amount otherwise determined for such deceased individual under section 415 of this title.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If such deceased individual was (or upon application would have been) entitled to an old-age insurance benefit which was increased (or subject to being increased) on account of delayed retirement under the provisions of subsection (w), then, for purposes of this subsection, such individual\'s primary insurance amount, if less than the old-age insurance benefit (increased, where applicable, under paragraph (5) or (6) of section 415(f) of this title and under section 415(i) of this title as if such individual were still alive in the case of an individual who has died) which he was receiving (or would upon application have received) for the month prior to the month in which he died, shall be deemed to be equal to such old-age insurance benefit, and (notwithstanding the provisions of paragraph (3) of such subsection (w)) the number of increment months shall include any month in the months of the calendar year in which he died, prior to the month in which he died, which satisfy the conditions in paragraph (2) of such subsection (w).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(2)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If the deceased individual (on the basis of whose wages and self-employment income a widow or surviving divorced wife is entitled to widow\'s insurance benefits under this subsection) was, at any time, entitled to an old-age insurance benefit which was reduced by reason of the application of subsection (q), the widow\'s insurance benefit of such widow or surviving divorced wife for any month shall, if the amount of the widow\'s insurance benefit of such widow or surviving divorced wife (as determined under subparagraph (A) and after application of subsection (q)) is greater than- ... (ii) 82½ percent of the primary insurance amount (as determined without regard to subparagraph (C)) of such deceased individual, ... be reduced to the amount referred to in clause (i), or (if greater) the amount referred to in clause (ii).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(w)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, the number of increment months for any individual shall be a number equal to the total number of the months- (A) which have elapsed after the month before the month in which such individual attained retirement age (as defined in section 416(l) of this title) or (if later) December 1970 and prior to the month in which such individual attained age 70, and',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.313(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.313',
      quotedText:
        'You may earn a credit for each month during the period beginning with the month you attain full retirement age (as defined in § 404.409) and ending with the month you attain age 70 (72 before 1984). You earn a credit for each month for which you are fully insured and eligible but do not receive an old-age benefit either because you do not apply for benefits or because you elect to voluntarily suspend your benefits to earn DRCs.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.313(e)(1)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.313',
      quotedText:
        'If you earn delayed retirement credits during your lifetime, we will compute benefits for your surviving spouse or surviving divorced spouse based on your regular primary insurance amount plus the amount of those delayed retirement credits. All delayed retirement credits, including any earned during the year of death, can be used in computing the benefit amount for your surviving spouse or surviving divorced spouse beginning with the month of your death. We compute delayed retirement credits up to but not including the month of death.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.337(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.337',
      quotedText:
        'We will find you entitled to widow\'s or widower\'s benefits under § 404.335 or § 404.336 beginning with the first month covered by your application in which you meet all other requirements for entitlement.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.621(a)(2)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR7863a9f033e7183/section-404.621',
      quotedText:
        'If you file an application for old-age benefits, widow\'s or widower\'s benefits not based on disability, wife\'s, husband\'s, or child\'s benefits based on the earnings record of a person not entitled to disability benefits, or mother\'s, father\'s, or parent\'s benefits, after the first month you could have been entitled to them, you may receive benefits for up to 6 months immediately before the month in which your application is filed. Your benefits may begin with the first month in this 6-month period in which you meet all the requirements for entitlement.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.621(a)(3)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR7863a9f033e7183/section-404.621',
      quotedText:
        'If the effect of the payment of benefits for a month before the month you file would be to reduce your benefits because of your age, you cannot be entitled to old-age, wife\'s, husband\'s, widow\'s, or widower\'s benefits for any month before the month in which your application is filed, unless you meet one of the conditions in paragraph (a)(4) of this section.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.621(a)(4)(ii)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR7863a9f033e7183/section-404.621',
      quotedText:
        'You are a widow, widower, or surviving divorced spouse of the insured person who died in the month before you applied and you were at least age 60 in the month of death of the insured person on whose earnings record you are claiming benefits. In this case, you can be entitled beginning with the month the insured person died if you choose and if you file your application on or after July 1, 1983.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-23',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/socialSecurity/survivorBenefit.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/socialSecurity/survivorBenefit.ts#neverClaimedDeceasedFactor',
      'packages/engine/src/socialSecurity/survivorBenefit.ts#survivorBenefitMonthly',
    ],
  },

  'usc-42-402-k-3-a-survivor-own-dual-entitlement-offset': {
    title: 'Own retirement and survivor benefits combine to the higher amount, not both full amounts',
    statement:
      'annualSocialSecurity.ts pays a survivor the larger of their own retirement benefit and the survivor amount, not their sum. Section 402(k)(3)(A) reaches the same payable total by reducing the other monthly benefit, but not below zero, by the old-age benefit; POMS describes a widow(er) technically entitled on both records as paid at the higher rate. The engine’s max representation is therefore the benefit-total equivalent of the statutory offset.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The ledger publishes one Social Security amount rather than separate technical-entitlement components. That representation is valid for this rule because the statutory offset leaves the total equal to the larger amount; it must not be read as allowing both unreduced full benefits.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(k)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is entitled to an old-age or disability insurance benefit for any month and to any other monthly insurance benefit for such month, such other insurance benefit for such month, after any reduction under subsection (q), subsection (e)(2) or (f)(2), and any reduction under section 403(a) of this title, shall be reduced, but not below zero, by an amount equal to such old-age or disability insurance benefit (after reduction under such subsection (q)).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.301, § A.1',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615301',
      quotedText:
        'If the widow(er) files on both records and does not restrict their application, they will be technically entitled on both but paid the higher rate. Months of technical entitlement for which no payment was made cannot be eliminated from the widow(er)\'s RF at FRA.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'poms-rs-00615-482-arf-crediting-months': {
    title: 'Each month of a reduction period with a full or partial earnings-test deduction is a crediting month',
    statement:
      'The adjustment of the reduction factor removes from a benefit\'s reduction period every month in which that benefit was subject to an earnings-test deduction (42 U.S.C. 402(q)(7)(A)). POMS RS 00615.482 counts a month with either a full or a partial work deduction, and for a spouse benefit also a month in which the worker\'s excess was charged to it even when her prorated share of a partial month is her whole benefit. A beneficiary paid on two records is credited on each record separately (RS 00615.482 B.3 note): a month counts for a benefit when that benefit had a deduction. A partial month of a two-record beneficiary\'s own excess is charged to both records in proportion (POMS RS 02501.145 B.2), so both of her benefits have a deduction that month and both are credited. socialSecurity/earningsTest.ts#earningsTestYear reports each such month by benefit and by record: the own benefit, each spouse or divorced-spouse benefit and each widow(er) benefit keeps its own count, and only months of that benefit\'s own reduction period count, from its first month of entitlement to the month before its full retirement age (the survivor full retirement age for a widow(er) benefit).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The ledger pays a claim at a whole age for the whole calendar year it is attained, which for most birthdays includes months before the claim\'s first month of entitlement (the claim-year convention, social-security-payable-months). Those months are paid in full and never charged, since 403(f)(1)(A) charges no month for which the person was not entitled to a benefit (usc-42-403-f-1-earnings-test-month-charging), so every month charged is a month of entitlement, and every one before full retirement age is credited. The companion test gives a person born in January 1964, entitled from January 2026, a 2,000 dollar excess in each of five working years, charged 1,400 dollars to January and 600 to February: ten crediting months take the 60 months of reduction to 50 and pay 17,800 dollars a year after full retirement age, where the annual ratio the engine used until 2026-09-29 rounded to one month a year and paid 17,300. The same plan for a person born in June, entitled from June 2026, charges June and July, credits the same ten months and pays 17,800; this decision\'s first implementation charged January and February 2026, before entitlement, credited neither, and paid 17,600, until the implementation review. A second test gives a woman paid her own 280 dollars and 390 on her husband\'s record a 260 dollar excess, all charged to January: 151.34 falls on the spouse benefit and 108.66 on her own, both are credited, and from 2031 she is paid 8,090 dollars a year, where crediting only the spouse benefit, the one the engine charged first until the review of pull request 769, gives 8,070, and only her own 8,060 (the engine then credited both of a two-record beneficiary\'s benefits for any deduction, so its figures were already these).',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(7)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(A) any month in which such benefit was subject to deductions under section 403(b), 403(c)(1), 403(d)(1), or 422(b) of this title,',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'There shall be charged to the first month of such taxable year an amount of his excess earnings equal to the sum of the payments to which he and all other persons (excluding divorced spouses referred to in subsection (b)(2)) are entitled for such month under section 402 of this title on the basis of his wages and self-employment income (or the total of his excess earnings if such excess earnings are less than such sum), and the balance, if any, of such excess earnings shall be charged to each succeeding month in such year to the extent, in the case of each such month, of the sum of the payments to which such individual and all such other persons are entitled for such month under section 402 of this title on the basis of his wages and self-employment income, until the total of such excess has been so charged.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.415(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.415',
      quotedText:
        'Under the annual earnings test, we will reduce your monthly benefits (except disability insurance benefits based on the beneficiary\'s disability) by the amount of your excess earnings (as described in § 404.434), for each month in a taxable year (calendar year or fiscal year) in which you are under full retirement age (as defined in § 404.409(a)).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.482, § B.1',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615482',
      quotedText:
        'Grant crediting months in RIB cases for months of: • full or partial work deduction; or • simultaneous RIB-Disability Insurance Benefit (DIB) entitlement.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.482, § B.1 note',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615482',
      quotedText:
        'Proration of work deductions has no effect on the adjustment of the reduction factor, as stated under RS 02501.120B.3.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.482, § B.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615482',
      quotedText:
        'is subject to a full or partial work deduction based on the NH\u2019s work (including months for which the NH worked in which the full spouse\u2019s benefit is paid after the benefits for a partial month are prorated);',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.482, § B.3 note',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615482',
      quotedText:
        'When a beneficiary is dually entitled to RIB and/or auxiliary, survivor benefits, grant ARFs separately on each record.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.145, § B.2.a',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501145',
      quotedText:
        'Calculate the amount chargeable to each respective benefit in proportion to the amounts payable on each ER.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/claimFactor.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/earningsTest.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/claimFactor.ts#creditedAgeMonths',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/earningsTest.ts#earningsTestYear',
    ],
  },

  'usc-42-403-f-1-earnings-test-month-charging': {
    title: 'Excess earnings are charged to calendar months, first to last, and never to a month from full retirement age on',
    statement:
      'Section 403(f)(1) charges excess earnings to the first month\'s benefits and then to each succeeding month until the excess is charged, and never to a month for which the person was not entitled to a benefit or in which the person was at or above full retirement age; an excess not charged by December lapses. socialSecurity/earningsTest.ts#earningsTestYear charges each person\'s excess this way, month by month from January, against the benefits the person is entitled to that month, and reports each month with a full or partial deduction. The survivor switching model (socialSecurity/analysis/survivorSwitching.ts#strategyStreamWithEarningsTest) charges a widow(er)\'s excess the same way: in a month the claim-year convention pays the own benefit before its first month of entitlement, only the survivor benefit, to which the widow(er) is then entitled, is charged.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Under the claim-year convention a claim at a whole age pays the whole calendar year it is attained (social-security-payable-months), so the months of that year before the claim\'s first month of entitlement are paid, though the person is not entitled then. They are paid in full and never charged (403(f)(1)(A): "no part of the excess earnings of an individual shall be charged to any month (A) for which such individual was not entitled to a benefit"); the convention itself is the recorded departure. A benefit on another record that the convention pays before its own first month of entitlement (a spouse benefit that starts with the worker\'s later claim) is likewise not charged in those months, while the own benefit already entitled is. This decision\'s first implementation charged those months and credited none of them, until the implementation review. Until 2026-09-29 the engine withheld one annual amount and converted its ratio to the year\'s benefit into a rounded count of months. The companion test, which shares its observable with poms-rs-00615-482-arf-crediting-months, charges each year\'s 2,000 dollar excess to a 1,400 dollar January and 600 dollars of February: two deduction months a year, 17,800 dollars a year after full retirement age, where the annual ratio gave one and 17,300.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'There shall be charged to the first month of such taxable year an amount of his excess earnings equal to the sum of the payments to which he and all other persons (excluding divorced spouses referred to in subsection (b)(2)) are entitled for such month under section 402 of this title on the basis of his wages and self-employment income (or the total of his excess earnings if such excess earnings are less than such sum), and the balance, if any, of such excess earnings shall be charged to each succeeding month in such year to the extent, in the case of each such month, of the sum of the payments to which such individual and all such other persons are entitled for such month under section 402 of this title on the basis of his wages and self-employment income, until the total of such excess has been so charged.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'no part of the excess earnings of an individual shall be charged to any month (A) for which such individual was not entitled to a benefit under this subchapter, (B) in which such individual was at or above retirement age',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.095, § B',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501095',
      quotedText:
        'Withhold the excess earnings of the NH from the total family benefit. Therefore, suspensions or deductions apply to both the NH and the auxiliaries until the excess is charged or if the excess amount is greater than the total family benefit for the year, the entire year.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/earningsTest.ts',
      'packages/engine/src/socialSecurity/analysis/survivorSwitching.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/earningsTest.ts#earningsTestYear',
      'packages/engine/src/socialSecurity/analysis/survivorSwitching.ts#strategyStreamWithEarningsTest',
    ],
  },

  'usc-42-403-b-1-worker-excess-charged-to-family': {
    title: 'A worker\'s excess earnings are charged first against the family benefit on his record',
    statement:
      'A worker\'s excess earnings reduce all of his own benefits and the benefits of everyone paid on his record: section 403(b)(1) makes the deductions from "such individual\'s benefit or benefits", which includes a benefit he is paid on another record (a former spouse\'s), and from the benefits of all other persons based on his wages, and 20 CFR 404.434(b)(3) charges his excess first against the total family benefits on his record, and only then each auxiliary\'s own excess against what is left of her benefits. POMS RS 02501.145 charges the excess of a beneficiary entitled on two records to the total of all of them. Where the excess left in a month is less than that total, it is charged to each record in proportion to the amounts that record pays that month (RS 02501.145 B.2), and what is left of the family benefit on his own record is paid to each person there in proportion to the benefit each was originally entitled to, before the family maximum, the dual-entitlement reduction and the age reduction (404.439, which apportions the family benefits "payable on his earnings record"): for a worker and a spouse, his PIA to half of it, two to one; and a share above what a person is due goes to the other (404.440). A beneficiary paid on her own record and on another is charged her own excess on both, a partial month in proportion to the benefits due on each before any deduction for work, and the other record no more than what the worker\'s charge left of it (RS 02501.145 B.2, RS 02501.150 A.2). A spouse month is a crediting month whenever his excess was charged to it (POMS RS 00615.482 B.2). A beneficiary entitled on her own record too is charged her own excess against her own old-age benefit in a month his excess took her whole spouse benefit (403(b)(1), "remaining after such earlier deductions"; POMS RS 02501.150 A.1).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'In a couple the worker is the one a spouse benefit is paid on, the higher PIA, as the ledger chooses the lower earner\'s spouse benefit; the spouse benefit on his record is her total less her own old-age benefit, after the family maximum and the reductions (404.437). A living former spouse\'s record carries no plan earnings, and a divorced spouse of two years or more is independent of the ex\'s earnings (403(b)(2)); the plan has no divorce date, so two years or more is taken. Benefits and the partial-month shares are not rounded (404.304(f) rounds a benefit to the dollar; the engine does not, and 404.439 prorates before that rounding). Until 2026-09-29 the engine charged a worker\'s wages against his own benefit only; until the review of pull request 769 it shared a partial month two to one over everything the worker was paid, a benefit on a former spouse\'s record included, and charged a person paid on two records on the other record first. The apportioned parts are not rounded (RS 02501.145 B.2 rounds them down to a multiple of $.10). The companion tests give a worker with a 2,000 dollar PIA, claiming at 62 with 60,000 dollars of 2026 wages, and a spouse with a 400 dollar PIA, also claiming at 62: his 17,760 dollar excess takes their 1,790 dollar family benefit for nine months and 1,650 dollars of October, whose other 140 dollars are shared 93.33 and 46.67, so he is paid 2,893.33 dollars and she 4,186.67 in 2026, where the engine paid 0 and 8,040; with 36,000 dollars of her own wages too, her 5,760 dollar excess takes what is left of her benefits, and she is paid nothing, where charging her own old-age benefit only in months her spouse benefit was paid would pay 2,520. Two tests give the worker a widower\'s benefit on his first wife\'s record, whose PIA was 3,000 dollars, paid from his claim at 62 (he remarried at 60): 2,389.29 dollars a month, 989.29 of it on her record. His 17,760 dollar excess takes their 2,779.29 dollar total for six months and 1,084.29 of July, which falls 385.95 on her record and 698.33 on his, and the 1,091.67 left on his record is shared 727.78 and 363.89: he is paid 13,277.54 dollars and his wife 5,673.89 in 2026, where sharing two to one everything he is paid gives 13,251.43 and 5,700; with 61,830 dollars of wages, 12,558.98 and 5,477.45, where it gives 12,466.43 and 5,570. The unit test reproduces RS 02501.145\'s own example, before its rounding.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(b)(1)',
      url: 'https://www.law.cornell.edu/uscode/text/42/403',
      quotedText:
        'Deductions, in such amounts and at such time or times as the Commissioner of Social Security shall determine, shall be made from any payment or payments under this subchapter to which an individual is entitled, and from any payment or payments to which any other persons are entitled on the basis of such individual\u2019s wages and self-employment income, until the total of such deductions equals\u2014 (A) such individual\u2019s benefit or benefits under section 402 of this title for any month, and (B) if such individual was entitled to old-age insurance benefits under section 402(a) of this title for such month, the benefit or benefits of all other persons for such month under section 402 of this title based on such individual\u2019s wages and self-employment income, if for such month he is charged with excess earnings, under the provisions of subsection (f) of this section, equal to the total of benefits referred to in clauses (A) and (B).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(b)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'If a deduction has already been made under this subsection with respect to a person\'s benefit or benefits under section 402 of this title for a month, he shall be deemed entitled to payments under such section for such month for purposes of further deductions under this subsection, and for purposes of charging of each person\'s excess earnings under subsection (f), only to the extent of the total of his benefits remaining after such earlier deductions have been made.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.434(b)(1)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.434',
      quotedText:
        '(1) Insured individual\'s excess earnings. For each $1 of your excess earnings we will decrease by $1 the benefits to which you and all others are entitled (or deemed entitled\u2014see § 404.420) on your earnings record.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.434(b)(3)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.434',
      quotedText:
        'your excess earnings are charged first against the total family benefits payable (or deemed payable) on your earnings record, as described in paragraph (b)(1) of this section. Next, the excess earnings of a person entitled on your earnings record are charged against his or her own benefits remaining after part of your excess earnings have been charged against his/her benefits',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.439',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.439',
      quotedText:
        'The difference between the total benefits payable and the deductions made under the annual earnings test for such month is paid (if otherwise payable under title II of the Act) to each person in the proportion that the benefit to which each is entitled (before the application of the reductions described in § 404.403 for the family maximum, § 404.407 for entitlement to more than one type of benefit, and section 202(q) of the Act for entitlement to benefits before retirement age) and before the application of § 404.304(f) to round to the next lower dollar bears to the total of the benefits to which all of them are entitled',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.440',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.440',
      quotedText:
        'Where, under the apportionment described in § 404.439, a person\'s prorated share of the partial benefit exceeds the benefit rate to which he was entitled before excess earnings of the insured individual were charged, such person\'s share of the partial benefit is reduced to the amount he would have been paid had there been no deduction for excess earnings (see example).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.145, § A',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501145',
      quotedText:
        'If a beneficiary with excess earnings has entitlement to both retirement insurance benefits (RIB) and auxiliary/survivor benefits, charge the excess to the total of all benefits.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.145, § B.2.a',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501145',
      quotedText:
        'Calculate the amount chargeable to each respective benefit in proportion to the amounts payable on each ER.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.150, § A.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501150',
      quotedText:
        'For purposes of the initial apportionment of the beneficiary\'s excess to their spouse\'s benefit, consider the amount due to them without any deduction because of their own or their spouse\'s work. Regardless of this apportionment, only charge the beneficiary\'s excess earnings to the spouse\'s ER up to the amount paid to them after charging the spouse\'s excess earnings.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.439',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.439',
      quotedText:
        'Deductions are made against the total family benefits where the excess earnings (as described in § 404.430) of an individual entitled to old-age insurance benefits are charged to a month and require deductions in an amount less than the total family benefits payable on his earnings record for that month',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.150, § A.1',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501150',
      quotedText:
        'When a beneficiary has entitlement to both auxiliary benefits and retirement insurance benefits (RIB), charge the excess earnings against their auxiliary benefit to the extent that the auxiliary benefit is not subject to deductions because of the other NH\'s work. Charge the excess earnings to the RIB without regard to the other NH\'s excess earnings.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.482, § B.2',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615482',
      quotedText:
        'is subject to a full or partial work deduction based on the NH\u2019s work (including months for which the NH worked in which the full spouse\u2019s benefit is paid after the benefits for a partial month are prorated);',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/earningsTest.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/earningsTest.ts#earningsTestYear',
    ],
  },

  'usc-42-403-f-3-fra-year-months-before-fra': {
    title: 'In the year full retirement age is reached, only the months before the FRA month are tested',
    statement:
      'In the taxable year a person attains full retirement age, the earnings of the month it is attained and of every later month are left out of the excess earnings (42 U.S.C. 403(f)(3)), and no month from that month on is charged (403(f)(1)(B)); 20 CFR 404.434(c) applies the annual test to the earnings of the months before the FRA month. The year is the calendar year of the FRA month: for births from 2 April to 31 December 1959 that is the year after the one in which the FRA\'s whole years are reached, with months before the FRA month to test. A person whose FRA month is January has no month before it and no FRA-year test.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan has a year of wages; the months before the FRA month earn the year\'s wages times their number over twelve (usc-42-403-f-3-retirement-earnings-test). Until 2026-09-29 the engine tested the whole year\'s wages in the calendar year of the FRA\'s whole years and charged the whole year\'s benefit. The companion tests take a person born 15 July 1960, full retirement age in July 2027, who claimed at 62 and earns 100,000 dollars in 2026 and 2027: January to June earn 50,000, under the 65,160 dollar higher amount, so nothing is withheld in 2027 and she is paid 17,400 dollars, where the whole year\'s wages withheld 11,613.33 and paid 6,386.67; with 150,000 dollars the excess is 3,280 and she is paid 14,270 dollars, where the engine paid nothing; born 15 January 1960 (FRA month January 2027) she is paid 18,000 dollars, where the engine paid 6,386.67.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        "in determining an individual's excess earnings for the taxable year in which he attains retirement age (as defined in section 416(l) of this title), there shall be excluded any earnings of such individual for the month in which he attains such age and any subsequent month",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'no part of the excess earnings of an individual shall be charged to any month (A) for which such individual was not entitled to a benefit under this subchapter, (B) in which such individual was at or above retirement age',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.434(c)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.434',
      quotedText:
        'In the year that you reach full retirement age, the annual earnings test amount is applied to the earnings amounts of the months that precede your month of full retirement age.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/earningsTest.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/earningsTest.ts#excessEarnings',
      'packages/engine/src/socialSecurity/earningsTest.ts#earningsTestYear',
    ],
  },

  'cfr-20-404-412-b-arf-effective-fra-month': {
    title: 'The adjustment of the reduction factor takes effect in the month full retirement age is reached',
    statement:
      'A benefit reduced for an early claim is recomputed at full retirement age without its crediting months, and the increase is effective with the month of attainment of full retirement age (20 CFR 404.412(b)), not in January of that year. The months of that year before the FRA month are paid at the unadjusted rate; from the FRA month on the rate counts every crediting month so far, including months withheld earlier in the same year. A widow(er) benefit is adjusted from the survivor full-retirement-age month, and also in the month of 62 for the months withheld before 62 (404.412(b): "In the case of widow\'s or widower\'s benefits, this adjustment is made in the month of attainment of age 62 as well as the month of attainment of full retirement age"); the benefit of a deceased worker that prices the widow\'s limit is adjusted from the month he attained, or would have attained, full retirement age (POMS RS 00615.320 B.2.c).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'socialSecurity/claimFactor.ts#creditedAgeMonths takes the month priced and the benefit\'s FRA month; the year function prices the months before and after that month separately. Until 2026-09-29 the engine applied the adjustment from January of the year the FRA\'s whole years were reached. The ledger\'s widow(er) benefits start at 62 or later (a claim age is at least 62), so only the survivor switching model (socialSecurity/analysis/survivorSwitching.ts), whose survivor claims start from 60, has months withheld before 62. The companion test takes a person born 10 March 1964 who claims at 62 in 2026 with 40,000 dollars of wages: entitled from March, she cannot be charged in January or February, so 7,760 dollars are charged from March to July and 760 of August, six crediting months; from March 2031 she is paid 54 months early, 1,450 dollars a month, so 2031 pays 2 times 1,400 plus 10 times 1,450, 17,300 dollars, where the adjustment from January pays 17,400. The switching evidence (survivor-switching-expected-value, case E) takes a widow of 60 whose 16 months withheld before 62 raise her survivor benefit from 1,787.50 to 1,923.21 dollars a month from March 2028.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.412(b)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-E/section-404.412',
      quotedText:
        'Increases in benefit amounts based upon this adjustment are effective with the month of attainment of full retirement age. In the case of widow\'s or widower\'s benefits, this adjustment is made in the month of attainment of age 62 as well as the month of attainment of full retirement age.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(7)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, the "adjusted reduction period" for an individual\'s old-age, wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit is the reduction period prescribed in paragraph (6) for such benefit, excluding- (A) any month in which such benefit was subject to deductions under section 403(b), 403(c)(1), 403(d)(1), or 422(b) of this title,',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/socialSecurity/claimFactor.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
      'packages/engine/src/socialSecurity/analysis/survivorSwitching.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/claimFactor.ts#creditedAgeMonths',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#maritalBenefitFor',
      'packages/engine/src/socialSecurity/analysis/survivorSwitching.ts#strategyStreamWithEarningsTest',
    ],
  },

  'poms-rs-00615-320-b-2-c-deceased-crediting-months': {
    title: 'The widow\'s limit uses the deceased\'s benefit with his own crediting months, from his FRA month',
    statement:
      'The widow\'s limit holds a widow(er) benefit to the larger of 82.5 percent of the deceased\'s PIA and the reduced benefit he would have been entitled to if he had lived (42 U.S.C. 402(e)(2)(D)). That benefit carries the adjustment of the reduction factor for the months his own benefit was withheld under the earnings test while he was alive, effective with the month he attained, or would have attained, full retirement age (POMS RS 00615.320 B.2.c, RS 00615.598). The projection keeps a deceased\'s crediting months after his death, and the year function prices his benefit with them from his FRA month, in the ledger and on each path the analysis models weight.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Months from the month of death on are never credited, since no earnings test is charged after the death. Until 2026-09-29 the ledger applied the deceased\'s months from January of the year of his full retirement age and the analysis models ignored them. The companion test takes a worker born in January 1964 with a 2,000 dollar PIA who claims at 62 and earns 60,000 dollars a year from 2026 to 2028, so all 36 months are withheld and credited, and dies in December 2032; his widow, with a 1,200 dollar PIA of her own claimed at 67, is paid the limit on his credited benefit, 24 months early, 1,733.33 dollars a month, 20,800 dollars in 2033, where his benefit as claimed would hold her at 82.5 percent of his PIA, 19,800.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.320, § B.2.c',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615320',
      quotedText:
        "Apply the ARF based on deductions to a deceased NH's RIB for months in which they were alive. Any resulting rate change in the RIB is effective or would be effective with the month the deceased NH actually attained or would have attained FRA.",
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.598, § A',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615598',
      quotedText:
        "DNH's are eligible for an ARF if deductions were made for at least one month prior to FRA or death, if earlier. An ARF for NH's who died before FRA can be given no earlier than the month they would have attained FRA.",
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00615.598, § B',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300615598',
      quotedText: 'Consider as crediting months only months NH was alive.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'usc-42-403-f-5-earnings-counted': {
    title: 'Only wages count as earnings for the earnings test',
    statement:
      'Section 403(f)(5)(A) counts as earnings the wages for services rendered in the year plus net earnings from self-employment, less a net loss. The engine counts a person\'s wage streams, gross, in the year they are paid. It does not count a recurring income, which names no person even when its label says it is part-time work; equity-compensation vesting, whose years of service the plan does not record (20 CFR 404.428(d) counts wages in the year the services were rendered); or self-employment income, which the plan has no input for. A person with such income is tested on less than the law counts, so the engine pays more before full retirement age and credits fewer months back, and the effect on tax runs both ways.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The plan\'s recurring income has a label but no person, so it cannot be charged to anyone\'s benefit, and whether it is pay for work is not recorded; one answerable question, whose work the income is, would settle it, and it also bears on payroll tax and earned-income rules, so it is left to its own decision. The companion test enters a person\'s 40,000 dollars of 2026 work as a recurring income: her benefit claimed at 62 is paid in full, 16,800 dollars, where the same amount entered as wages withholds 7,760 and pays 9,040.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(f)(5)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        "An individual's earnings for a taxable year shall be (i) the sum of his wages for services rendered in such year and his net earnings from self-employment for such year, minus (ii) any net loss from self-employment for such year.",
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/wageIncomeStreams.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#recurringIncomeSchema',
      'packages/engine/src/projection/internal/wageIncomeStreams.ts#wageIncomeStreams',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts#planWages',
    ],
  },

  'usc-42-402-b-1-C-divorced-spouse-after-widowhood': {
    title: 'A couple member widowed by the current spouse can be paid on a living ex\'s record',
    statement:
      'A divorced spouse is entitled only while not married (42 U.S.C. 402(b)(1)(C); 20 CFR 404.331(c)). A person in a couple is married while the current spouse lives; the current spouse\'s death ends that marriage, and the divorced-spouse benefit on a living ex\'s record can begin with the month after the month of death (POMS RS 00202.046), deemed filed with the old-age benefit the person is entitled to (402(r)(1)). The year function treats a couple member as unmarried from January after the current spouse\'s death, the first month the ledger pays a survivor, and reduces the divorced-spouse benefit for the person\'s age in the later of the own claim, the first month the ex is 62 throughout and that January.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan states a life age, not a date of death, so the ledger\'s month of death is December and a survivor is first paid in January; a claimant at or past full retirement age in the month of death could be entitled from that month (RS 00202.010 A.2), which the ledger does not pay. Until 2026-09-29 the engine priced a living ex\'s record only for a one-person household, even after the current spouse\'s death. The companion test takes a woman born in February 1962 with a 400 dollar PIA, claimed at 64, whose husband dies in December 2027, and a living ex with a 4,000 dollar PIA after a 12-year marriage: from 2028 she is paid 320 dollars plus 1,600 dollars reduced for her 791 months, 1,775.56 a month, 21,306.67 dollars, where the widow benefit alone paid 7,920.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(b)(1)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText: '(C) in the case of a divorced wife, is not married, and',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 00202.046',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0300202046',
      quotedText:
        'However, if the subsequent marriage ended because of death, there is no equivalent deeming provision and the \u201cthroughout the month\u201d provision applies. Therefore, the first month of entitlement or re-entitlement would be the month after the month of death unless the claimant attains FRA in or before the month of death',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-29',
    implementedBy: [
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/maritalBenefits.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/socialSecurity/maritalBenefits.ts#maritalBenefitFor',
    ],
  },

  'cfr-20-404-435-grace-year-monthly-earnings-test': {
    title: 'The grace-year monthly earnings test preserves non-service-month benefits',
    statement:
      'The first grace year can pay a full benefit for a non-service month even when annual earnings are substantial. The Plan accepts one annual wage amount and optional annual stop age, but no month-by-month wages, self-employment service, grace-year, or non-service-month facts; the year function (socialSecurity/householdYear.ts, which the projection and the analysis models share) spreads the year\'s wages evenly over its months and charges the excess over every month it pays. Spread evenly, a month earns more than the monthly exempt amount whenever the year has any excess, so no non-service month can arise from the plan\'s inputs. Because a first-retirement-year claimant still reaches that pass and receives an annual projected figure, this is an approximation rather than an out-of-scope rule. In an affected grace year the engine pays less benefit than the monthly test; whether that understates or overstates the resulting tax depends on how the spending shortfall is funded, since a traditional-account withdrawal replacing at-most-85-percent-taxable benefit dollars is fully taxable.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The accepted Plan input is defined in model/plan.ts: `wagesIncomeSchema` has `annualGross` and `endAge`, while a Social Security stream has one `claimAge`; neither carries service by calendar month, monthly wages, a grace-year designation, or non-service months. annualSocialSecurity.ts applies its annual earnings test to the emitted annual wage amount. The companion test gives the engine one 60,000-dollar annual wage total and stands that single observed annual figure against both authority limbs: (1) six July-through-December non-service months and (2) service in all twelve months. The monthly rule pays 8,400 dollars only in the first limb; the annual proxy observably pays zero for both, because the Plan carries no service-month fact and the annual test withholds the entire year\'s benefit. That collapse of one engine input against both limbs is the approximation.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.435(a), (a)(7)',
      url: 'https://www.ecfr.gov/current/title-20/section-404.435',
      quotedText:
        'We will not reduce your benefits on account of excess earnings for any month in which you, the beneficiary— ... (7) Had a non-service month in your grace year (see paragraph (b) of this section). A non-service month is any month in which you, while entitled to retirement or survivors benefits: (i) Do not work in self-employment (see paragraphs (c) and (d) of this section); (ii) Do not perform services for wages greater than the monthly exempt amount set for that month (see paragraph (e) of this section and § 404.430); and (iii) Do not work in non-covered remunerative activity on 7 or more days in a month while outside the United States. A non-service month occurs even if there are no excess earnings in the year.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.435(b)(1)',
      url: 'https://www.ecfr.gov/current/title-20/section-404.435',
      quotedText:
        'A beneficiary\'s initial grace year is the first taxable year in which the beneficiary has a non-service month (see paragraph (a)(7) of this section) in or after the month in which the beneficiary is entitled to a retirement, auxiliary, or survivor\'s benefit.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.030, § A',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501030',
      quotedText:
        'The MET allows payment of benefits to a beneficiary even if they have substantial earnings prior to the month of entitlement (MOE). It allows a beneficiary who returns to substantial work later in that year to keep the benefits paid during those months when they were not working.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS RS 02501.030, § C',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0302501030',
      quotedText:
        'A NSM is any month of entitlement, before FRA, that an entitled beneficiary neither earns wages of more than the monthly exempt amount nor performs substantial services in self-employment.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/model/plan.ts#wagesIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'cfr-20-404-640-application-withdrawal-repayment': {
    title: 'Withdrawal of a benefit application with repayment is outside the Plan',
    statement:
      'A timely approved withdrawal with repayment treats the benefit application as never filed. The Plan represents one claim age per Social Security stream and has no application, withdrawal request, approval, repayment, claim reset, or replacement-claim action. No accepted Plan can therefore trigger this rule; changing a scalar claim age is not evidence that an already-filed application was withdrawn and repaid.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a benefit application distinct from the stream\'s scalar claimAge',
      'a withdrawal request and its approval',
      'the repayment of benefits already received',
      'a claim reset or replacement-claim action',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Absence-record surface is model/plan.ts: `socialSecurityIncomeSchema` stores a single `claimAge` alongside PIA and earnings inputs, with no first-entitlement month, written withdrawal request, approval/consent status, repayment amount, prior withdrawal, claim reset, or replacement-claim date. Its `strategiesSchema.retirementActions` accepts no Social Security application-withdrawal or repayment action. No accepted Plan can supply the conjunctive trigger facts without inventing them.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.640(b)(3)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR25e4230c435dfbf/section-404.640',
      quotedText:
        'All benefits already paid based on the application being withdrawn are repaid or we are satisfied that they will be repaid.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.640(b)(4)(i)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR25e4230c435dfbf/section-404.640',
      quotedText:
        'The request for withdrawal is filed within 12 months of the first month of entitlement; and',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.640(d)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-G/subject-group-ECFR25e4230c435dfbf/section-404.640',
      quotedText:
        'If we approve a request to withdraw an application, the application will be considered as though it was never filed. If we disapprove a request for withdrawal, the application is treated as though the request was never filed.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS GN 00206.005, § A first bullet (12-month RIB filing)',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0200206005',
      quotedText:
        'The NH receiving Retirement Insurance Benefits (RIB) must submit the withdrawal request within 12 months of the first month of entitlement;',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS GN 00206.005, § A second bullet (repayment)',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0200206005',
      quotedText:
        'The beneficiary who requests a WD of their benefit application must repay all benefits he or she received, before we approve the withdrawal request. This includes Medicare payments (i.e., Hospital Insurance (HI) expenses paid by CMS, and Supplementary Medical Insurance (SMI) premiums withheld by SSA) and voluntary tax withholding (VTW) for closed tax years.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-415-f-2-post-entitlement-pia-recomputation': {
    title: 'Post-entitlement covered earnings can recompute a higher PIA',
    statement:
      'Covered earnings in a year for any part of which a worker is entitled to old-age benefits can require a PIA recomputation, effective the following January when it raises the PIA by at least one dollar. Higher post-entitlement earnings can enter the computation base and replace lower indexed years. simulate.ts resolves earnings-derived PIA once before the projection loop and never feeds projected wage income back into piaFromEarnings.ts, so it omits an otherwise higher benefit; whether that understates or overstates tax depends on how the spending shortfall is funded, since a traditional-account withdrawal replacing at-most-85-percent-taxable benefit dollars is fully taxable.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'simulate.ts has a real PIA-from-earnings path, so this is not an absence record: before projecting any year it resolves each Social Security stream\'s PIA once from `socialSecurityIncomeSchema.earnings` and optional pre-retirement `earningsProjection`. Later `wagesIncomeSchema` income is not appended to that history or recomputed. Closing 415(f)(2) also requires widening the base-year window in piaFromEarnings.ts (`computePiaFromEarnings` clamps `lastBaseYear` to eligibility-1), which is why that file stays in implementedBy. The companion test gives a fully insured worker ten AWI-level covered years (2013-2022), claims at 2029 FRA, and supplies 10,000 dollars of covered wages in 2030. The authority-side recomputation replaces a zero in the top-35 set: indexed earnings rise by 10,000, AIME from 1,518 to 1,542, and 2024 second-band PIA from 1,166.60 to 1,174.30 (delta 7.70, above the one-dollar threshold). Both are raised by the published 2024 and 2025 cost-of-living increases (2.5 and 2.8 percent, each floored to the dime) and by the plan\'s zero inflation for the increases not yet announced, to 1,229.10 and 1,237.30, so 2031 pays 14,847.60; the engine observably leaves the initially resolved PIA, 1,229.10, in force and pays 14,749.20.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 415(a)(1)(A)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        '32 percent of the individual\'s average indexed monthly earnings to the extent that such earnings exceed the amount established for purposes of clause (i) but do not exceed the amount established for purposes of this clause by subparagraph (B), and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(a)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'rounded, if not a multiple of $0.10, to the next lower multiple of $0.10, and thereafter increased as provided in subsection (i).',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(A)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'The number of an individual\'s benefit computation years equals the number of elapsed years reduced- (i) in the case of an individual who is entitled to old-age insurance benefits (except as provided in the second sentence of this subparagraph), or who has died, by 5 years, and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(B)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'the term "benefit computation years" means those computation base years, equal in number to the number determined under subparagraph (A), for which the total of such individual\'s wages and self-employment income, after adjustment under paragraph (3), is the largest;',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(B)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'the term "computation base years" means the calendar years after 1950 and before- (I) in the case of an individual entitled to old-age insurance benefits, the year in which occurred (whether by reason of section 402(j)(1) of this title or otherwise) the first month of that entitlement; or (II) in the case of an individual who has died (without having become entitled to old-age insurance benefits), the year succeeding the year of his death; except that such term excludes any calendar year entirely included in a period of disability; and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(f)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'If an individual has wages or self-employment income for a year after 1978 for any part of which he is entitled to old-age or disability insurance benefits, the Commissioner of Social Security shall, at such time or times and within such period as the Commissioner may by regulation prescribe, recompute the individual\'s primary insurance amount for that year.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(f)(2)(C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'A recomputation of any individual\'s primary insurance amount under this paragraph shall be made as provided in subsection (a)(1) as though the year with respect to which it is made is the last year of the period specified in subsection (b)(2)(B)(ii); and subsection (b)(3)(A) shall apply with respect to any such recomputation as it applied in the computation of such individual\'s primary insurance amount prior to the application of this subsection.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(f)(2)(D)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'in the case of an individual who did not die in that year, for monthly benefits beginning with benefits for January of the following year; or',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(f)(4)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'A recomputation shall be effective under this subsection only if it increases the primary insurance amount by at least $1.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(b)(2)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-C/subject-group-ECFR7fa0e3667334188/section-404.211',
      quotedText:
        'The year you become entitled to benefits and following years may be used as computation base years in a recomputation if their use would result in a higher primary insurance amount.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(2)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-C/subject-group-ECFR7fa0e3667334188/section-404.211',
      quotedText:
        'For benefit computation years, we use the years with the highest amounts of earnings after indexing. They may include earnings from years that were not indexed, and must include years of no earnings if you do not have sufficient years with earnings.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#computePiaFromEarnings',
    ],
  },

  'usc-42-402-e-1-b-ii-cfr-20-404-335-disabled-widow-age-50-prescribed-period': {
    title: 'A disabled widow(er) may qualify at 50 only with timely statutory disability',
    statement:
      'A widow(er) may be entitled from age 50 rather than age 60 only while disabled and only when the disability began within the prescribed seven-year period. The Plan cannot make that claim: its Social Security stream has a single retirement `claimAge` clamped to 62–70, a worker-SSDI `disability.onsetAge` that is not linked to a deceased-worker record, and no DWB disability determination, death/last-entitlement date, prescribed-period, waiting-period, SSI, or application facts. No accepted Plan therefore reaches the disabled-widow(er) branch or produces a DWB amount.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a survivor claim age below 62: claimAge is clamped to ages 62 through 70',
      'a disabled-widow(er) disability determination linked to a deceased worker\'s record, rather than the worker\'s own disability.onsetAge',
      'the death or last-entitlement date the prescribed seven-year period runs from',
      'the waiting period, SSI, and application facts the branch also turns on',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This folds the age-50 and seven-year limbs into one record. Section 402(e)(1)(B)(ii) makes the age exception conditional on disability beginning before paragraph (4)\'s period ends, and 20 CFR 404.335(c)(1) supplies the seven-year timing test. A separate record would name the same missing DWB claim surface and would not identify an independent implemented calculation. The generic survivor path and the generic worker-SSDI onset field do not make a DWB claim: formerSpouseSchema has no death date or prescribed-period anchor, and the disability object has only an onset age.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(e)(1)(B)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'has attained age 50 but has not attained age 60 and is under a disability (as defined in section 423(d) of this title) which began before the end of the period specified in paragraph (4),',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.335(c), (c)(1)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR219bf3e41a78e9f/section-404.335',
      quotedText:
        "You are at least 60 years old; or you are at least 50 years old and have a disability as defined in § 404.1505 and you meet all of the conditions in paragraphs (c)(1) through (4) of this section: (1) Your disability started not later than 7 years after the insured died or 7 years after you were last entitled to mother's or father's benefits or to widow's or widower's benefits based upon a disability, whichever occurred last.",
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS DI 10110.001, § A',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0410110001',
      quotedText:
        'To be eligible for DWB benefits, a widow(er) must have attained age 50, but not attained age 60.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS DI 10110.001, § D',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0410110001',
      quotedText:
        'To qualify for disability benefits, a widow(er) (including certain surviving divorced spouses) must be found disabled before the end of a certain prescribed period as defined in the law.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-403-a-6-ssdi-family-maximum': {
    title: 'The SSDI family maximum is AIME-based, not the retirement/survivor bend-point formula',
    statement:
      'For a worker entitled to disability insurance benefits, the family maximum is the smaller of 85 percent of AIME (but no less than 100 percent of PIA) and 150 percent of PIA. While the worker is entitled to those benefits, from his first disability month to the month before full retirement age, the engine holds the current spouse on his record to that maximum (familyMaximum.ts#workerFamilyMaximumMonthlyAt). For a PIA computed from an earnings history it takes the 85 percent from that computation\'s own AIME, raised by each cost-of-living increase before the projection\'s first year with the PIA and decreased to the dime after each nonzero increase (#disabilityFamilyMaximumAtStart); from the first year the ledger\'s COLA factor carries it with every benefit, unrounded, as it carries the PIA. The projection passes it to the year function, and the Social Security analysis paths take it from their caller (analysis/householdPaths.ts#householdPathYear), whose benefits-only ranking, OASDI return and survivor-switching tables do not price a disability claimant. A PIA entered directly comes with no AIME, and for it the engine takes the 150 percent ceiling, the largest maximum the statute allows; that leaves a single spouse room for half the PIA, as the retirement and survivor maximum the engine used for every disabled worker until 2026-11-09 did. For an AIME of 500 and an entered PIA of 450 the statutory maximum is 450 a month (5,400 a year with the companion spouse), while the ceiling of 675 lets the companion household receive 8,100 a year.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'Section 403(a)(6)\'s 85/100/150 percentages are the controlling disability-family formula; 20 CFR 404.403(d-1) states it the same way and rounds neither amount. POMS RS 00615.736 is omitted here because it instructs the ordinary PIA bend-point maximum for people who become disabled (the retirement and survivor reading this record rejects). What stays approximated needs a fact: the AIME behind an entered PIA. Taking the ceiling can only overstate the maximum, by up to half the PIA when 85 percent of the AIME is below the PIA, but the sign is not one-sided in taxpayer-tax terms: a too-large Social Security amount changes taxable benefits, and a spending shortfall can instead be funded with withdrawals whose tax character depends on the account used. An earnings-derived AIME is that of the disability computation when the disability began before the year the worker attains 62 (usc-42-415-b-2-b-disability-freeze-aime-exclusion), and the maximum is applied to the AIME and PIA that computation gives. An example on the earnings path: fourteen years of earnings equal to the national average wage index, for a worker who attains 62 and becomes disabled in 2026, give an AIME of 2,328 and a PIA of 1,490.80, so the maximum is 1,978.80 and a spouse at full retirement age with no benefit of her own is paid 488.00 a month, not 745.40.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 403(a)(6)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        "Notwithstanding any of the preceding provisions of this subsection other than paragraphs (3)(A), (3)(C), (3)(D), (4), and (5) (but subject to section 415(i)(2)(A)(ii) of this title), the total monthly benefits to which beneficiaries may be entitled under sections 402 and 423 of this title for any month on the basis of the wages and self-employment income of an individual entitled to disability insurance benefits shall be reduced (before the application of section 424a of this title) to the smaller of- (A) 85 percent of such individual's average indexed monthly earnings (or 100 percent of his primary insurance amount, if larger), or (B) 150 percent of such individual's primary insurance amount.",
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-09',
    implementedBy: [
      'packages/engine/src/socialSecurity/familyMaximum.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/analysis/householdPaths.ts#householdPathYear',
      'packages/engine/src/socialSecurity/familyMaximum.ts#disabilityFamilyMaximumAtStart',
      'packages/engine/src/socialSecurity/familyMaximum.ts#disabilityFamilyMaximumMonthly',
      'packages/engine/src/socialSecurity/familyMaximum.ts#workerFamilyMaximumMonthlyAt',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
    ],
  },

  'usc-42-402-c-2-ssdi-spouse-auxiliary': {
    title: 'An SSDI spouse auxiliary is one-half PIA before the disability-family reduction',
    statement:
      'A husband or wife qualifies on the record of a living worker entitled to disability insurance benefits without that worker claiming old-age benefits (42 U.S.C. 402(b)(1) and (c)(1)), and the spouse benefit is one-half of the worker\'s PIA before the family maximum reduces it. The engine pays the current spouse on a disabled worker\'s record from the later of the spouse\'s own claim month and the worker\'s first disability month, and reduces it for the spouse\'s age in that month; the worker\'s retirement claim age plays no part unless his reduced old-age claim started before his first disability month, when the spouse benefit is enabled from that claim instead (402(b)(1), (c)(1); usc-42-423-a-2-402-q-retirement-claim-before-disability-onset), and after his full retirement age the spouse benefit continues on the converted benefit. When earnings above SGA suspend the worker\'s disability benefit for a year, section 425(a) suspends the spouse benefit on his record for the same months (in the year of his first disability month after such a claim, only from that month), and the engine then pays the spouse her own benefit only (householdYear.ts#socialSecurityYear), while still publishing the suspended benefit as due before withholding, as it does his. The family maximum that holds the spouse benefit while the worker is entitled to disability benefits is usc-42-403-a-6-ssdi-family-maximum.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The SGA test is annual (cfr-20-404-1592-trial-work-period and cfr-20-404-1592a-extended-period-of-eligibility record its limits), so a suspended year suspends the spouse benefit for the whole year as well, except the months before the worker\'s first disability month in its year after a prior old-age claim. The spouse benefit follows the worker\'s gate stream (the last resolved occurrence, whose PIA and claim age it already takes): its disability facts start it, and its suspension suspends it. The claim-milestone insight\'s reconstruction of the prior year follows the start month and the maximum, and counts a spouse benefit as already paying at the start only when the year before paid her a spouse benefit above her own under the maximum then in force (a disability maximum equal to his PIA leaves her nothing until he converts); the plan\'s wages are the start year\'s, so when the worker had wages in a prior year inside his disability window it cannot say whether the suspension applied and treats the spouse benefit\'s amount that year as unknown. Until 2026-11-09 the engine gated the spouse on the worker\'s 62 to 70 claim age and zeroed only the worker on an SGA suspension: a 58-year-old worker on disability benefits with a 2,000 dollar PIA and a 67-year-old spouse with no benefit of her own received 24,000 dollars a year until the worker\'s claim age instead of 36,000, and in a suspended year the spouse was still paid 12,000.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(c)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        "in the case of a husband or divorced husband (as so defined) of- (I) an individual entitled to old-age insurance benefits, if such husband or divorced husband has not attained retirement age (as defined in section 416(l) of this title), or (II) an individual entitled to disability insurance benefits, the first month throughout which he is such a husband or divorced husband and meets the criteria specified in subparagraphs (B), (C), and (D) (if in such month he meets the criterion specified in subparagraph (A)), whichever is earlier, and ending with the month preceding the month in which any of the following occurs:",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(c)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        "Except as provided in subsection (q), such husband's insurance benefit for each month shall be equal to one-half of the primary insurance amount of his wife (or, in the case of a divorced husband, his former wife) for such month.",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 425(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section425&num=0&edition=prelim',
      quotedText:
        'Whenever the benefits of an individual entitled to a disability insurance benefit are suspended for any month, the benefits of any individual entitled thereto under subsection (b), (c), or (d) of section 402 of this title, on the basis of the wages and self-employment income of such individual, shall be suspended for such month.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-09',
    implementedBy: [
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/socialSecurity/familyMaximum.ts',
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts#auxiliaryAlreadyPayingAtHorizonStart',
      'packages/engine/src/insights/detectors/ssClaimMilestone.ts#resolveCurrentSpouseSpousalAnnualPriorYear',
      'packages/engine/src/socialSecurity/familyMaximum.ts#currentSpouseMonthlyUnderFamilyMaximum',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
    ],
  },

  'usc-42-402-d-2-ssdi-child-auxiliary': {
    title: 'Living-child SSDI auxiliary benefits are outside the Plan',
    statement:
      'The engine does not create a child SSDI auxiliary. A living disabled worker\'s eligible child receives one-half of the worker\'s primary insurance amount under section 402(d)(2), and section 403(a) can reduce benefits on that worker\'s record to the family maximum; the Plan has no child person, dependency, age/student/disability eligibility, or child Social Security stream through which either amount can be reached.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a child person in householdSchema',
      'the child\'s dependency on the disabled worker',
      'the age, student, or disability eligibility the benefit turns on',
      'a child Social Security stream to pay one-half of the PIA into',
      'the section 403(a) family maximum applied across one worker\'s record',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Absence-record surface is model/plan.ts: `household.hasQualifyingDependent` is a tax-filing boolean, not a child identity, dependency, age, student, disability, or Social Security-benefit record. familyMaximum.ts therefore caps only a modeled current-spouse auxiliary and has no child allocation to price. No accepted Plan supplies the trigger facts for a living-child SSDI auxiliary.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 402(d)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        "Such child's insurance benefit for each month shall, if the individual on the basis of whose wages and self-employment income the child is entitled to such benefit has not died prior to the end of such month, be equal to one-half of the primary insurance amount of such individual for such month.",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 403(a)(6)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        "Notwithstanding any of the preceding provisions of this subsection other than paragraphs (3)(A), (3)(C), (3)(D), (4), and (5) (but subject to section 415(i)(2)(A)(ii) of this title), the total monthly benefits to which beneficiaries may be entitled under sections 402 and 423 of this title for any month on the basis of the wages and self-employment income of an individual entitled to disability insurance benefits shall be reduced (before the application of section 424a of this title) to the smaller of- (A) 85 percent of such individual's average indexed monthly earnings (or 100 percent of his primary insurance amount, if larger), or (B) 150 percent of such individual's primary insurance amount.",
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#householdSchema',
    ],
  },

  'cfr-20-404-1584-blind-sga-monthly-amount': {
    title: 'Blind SGA is a separate wage-indexed monthly amount',
    statement:
      'For 2026, the statutorily blind SGA amount is 2,830 dollars per month, distinct from the 1,690-dollar non-blind amount in the parameter pack. The regulation supplies a separate blindness rule whose post-1995 increases depend on the national average wage index. The Plan has no statutory-blindness fact and the parameter pack has only `sgaMonthlyNonBlind`, so no accepted input can select the blind amount or route it to the SSDI gate; the engine does not produce a blind-SGA figure.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a statutory-blindness fact on socialSecurityIncomeSchema',
      'a blind SGA monthly amount in the parameter pack, which carries only sgaMonthlyNonBlind',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This follows the authority shape of cfr-20-404-1574-b-2-sga-non-blind-monthly-amount: the current-year amount is a wage-indexed determination, not an OACT table lookup. The staged eCFR text establishes that blindness has a distinct guideline and wage-indexing method. The implementation surface is absent in both model/plan.ts and params/types.ts/year2026.ts: there is no blindness input, `sgaMonthlyBlind`, or branch selecting one.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.1584(d)(3)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR3694c7fc1368ec8/section-404.1584',
      quotedText:
        'For taxable years beginning 1978, if you are blind, the law provides different earnings guidelines for determining if your earnings from your work activities are substantial gainful activity. Ordinarily, we consider your work to be substantial gainful activity, if your average monthly earnings are more than those shown in Table I. For years after 1977 and before 1996, increases in the substantial gainful activity guideline were linked to increases in the monthly exempt amount under the retirement earnings test for individuals aged 65 to 69. Beginning with 1996, increases in the substantial gainful activity amount have depended only on increases in the national average wage index.',
    }, {
      kind: 'regulation',
      citation: 'SSA, Cost-of-Living Increase and Other Determinations for 2026, 90 FR 49047 (Nov. 3, 2025)',
      url: 'https://www.govinfo.gov/content/pkg/FR-2025-11-03/html/2025-19763.htm',
      quotedText:
        'Because $2,830 exceeds the current amount of $2,700, the monthly SGA amount for statutorily blind individuals is $2,830 for 2026.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/params/types.ts',
      'packages/engine/src/params/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/params/types.ts#sgaMonthlyNonBlind',
    ],
  },

  'cfr-20-404-1592-trial-work-period': {
    title: 'The nine-service-month trial work period preserves SSDI',
    statement:
      'During one trial work period, a disabled beneficiary may perform services in as many as nine nonconsecutive months without those services showing that disability ended. The annual engine instead suspends every pre-FRA SSDI benefit when annual wages exceed twelve non-blind SGA months, with no service-month count, trial-work start, application, entitlement, self-employment-hours, or monthly wage facts. A working-SSDI Plan is expressible and returns zero benefits where a first qualifying service month is still protected, so the annual output is an approximation.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The companion test assigns the same 20,281-dollar 2026 total either to a first January service month or to a ninth December service month after entitlement, leaving the other eleven months at zero in each case. Both are still protected trial-work months, so the authority-side annual benefit remains 24,000 dollars on a 2,000-dollar PIA. The annual Plan makes those distinct monthly cases identical and annualSocialSecurity.ts treats both as annual SGA, returning a suspended annual benefit. The opposite monthly concentration can make an annual total look harmless while an SGA month is payable differently, and replacement-spending taxation depends on its funding source; neither tax direction is one-sided.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.1592(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592',
      quotedText:
        'The trial work period is a period during which you may test your ability to work and still be considered disabled. It begins and ends as described in paragraph (e) of this section. During this period, you may perform services (see paragraph (b) of this section) in as many as 9 months, but these months do not have to be consecutive. We will not consider those services as showing that your disability has ended until you have performed services in at least 9 months.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.1592(b)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592',
      quotedText:
        'When used in this section, services means any activity (whether legal or illegal), even though it is not substantial gainful activity, which is done in employment or self-employment for pay or profit, or is the kind normally done for pay or profit.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/disability.ts#ssdiSuspendedBySga',
    ],
  },

  'cfr-20-404-1592a-extended-period-of-eligibility': {
    title: 'The 36-month extended period of eligibility tests SGA by month',
    statement:
      'After nine months of trial work, the extended period of eligibility can run for 36 months. The first post-trial-work SGA month and the next two months remain payable, later payments stop only for months with SGA, and benefits restart in a non-SGA month without a new application. The engine has no trial-work completion or reentitlement state and compares only annual wages to annualized SGA, so it returns an annual SSDI amount that can disagree with the required monthly sequence for an otherwise expressible working-SSDI Plan.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The companion tests use the same expressible 20,281-dollar annual wage total after trial work has ended. When it is earned in January alone, January and the next two months are payable under the grace rule and payment restarts from April, for a 24,000-dollar annual benefit on a 2,000-dollar PIA. When it is spread at more than monthly SGA across all twelve months, only the three grace months are payable, for 6,000 dollars. annualSocialSecurity.ts cannot distinguish the two monthly histories and produces its whole-year SGA suspension for both. The taxpayer-tax direction changes with the monthly pattern and with the account used to fill any spending shortfall.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.1592a(a)(2)(i)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592a',
      quotedText:
        'If we determine under paragraph (a)(1) of this section that your disability ceased during the reentitlement period because you perform substantial gainful activity, you will be paid benefits for the first month after the trial work period in which you do substantial gainful activity (i.e., the month your disability ceased) and the two succeeding months, whether or not you do substantial gainful activity in those succeeding months. After those three months, we will stop your benefits for any month in which you do substantial gainful activity.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.1592a(a)(2)(i)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592a',
      quotedText:
        'If your benefits are stopped because you do substantial gainful activity, they may be started again without a new application and a new determination of disability if you stop doing substantial gainful activity in a month during the reentitlement period. In determining whether you do substantial gainful activity in a month for purposes of stopping or starting benefits during the reentitlement period, we will consider only your work in, or earnings for, that month.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.1592a(b)(2)(ii)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592a',
      quotedText:
        'The last day of the 36th month following the end of your trial work period if you were entitled to benefits after December 1987 or if the 15-month period described in paragraph (b)(2)(i) of this section had not ended as of January 1988.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/disability.ts#ssdiSuspendedBySga',
    ],
  },

  'cfr-20-404-1592b-expedited-reinstatement': {
    title: 'Expedited reinstatement is available within 60 months of work termination',
    statement:
      'A former disability beneficiary whose entitlement terminated because of work may request reinstatement if substantial gainful activity stops within 60 months, the current impairment is the same as or related to the prior impairment, and the person is disabled. The Plan has no prior termination, termination date, request, current/prior-impairment relationship, or reinstatement state, so no accepted input reaches expedited reinstatement and the engine produces no EXR figure.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a prior disability entitlement that terminated because of work, and its termination date',
      'a reinstatement request',
      'the relationship between the current impairment and the prior one',
      'a reinstatement state for the projection to carry',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A `disability.onsetAge` is a prospective worker-SSDI switch, not a terminated-entitlement history or a medical finding. Treating a new onset age as a reinstatement would invent all of the facts that distinguish EXR from a new application. The annual SGA suspension is not EXR workflow and must not be presented as one.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.1592b',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592b',
      quotedText:
        'The expedited reinstatement provision provides you another option for regaining entitlement to benefits when we previously terminated your entitlement to disability benefits due to your work activity. The expedited reinstatement provision provides you the option of requesting that your prior entitlement to disability benefits be reinstated, rather than filing a new application for a new period of entitlement.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.1592b',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-P/subject-group-ECFR47cbdc321ec526a/section-404.1592b',
      quotedText:
        'Since January 1, 2001, you can request to be reinstated to benefits if you stop doing substantial gainful activity within 60 months of your prior termination. You must not be able to do substantial gainful activity because of your medical condition. Your current impairment must be the same as or related to your prior impairment and you must be disabled.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
    ],
  },

  'usc-42-415-b-2-b-disability-freeze-aime-exclusion': {
    title: 'A disability computation changes AIME indexing and computation years',
    statement:
      'Under the general AIME rule, the indexing year is the second year before the earliest year the worker reaches 62, becomes disabled, or dies before 62. Elapsed years end with the year before that earliest event, and post-June-1980 DIB generally uses one dropout year per five elapsed years, capped at five and subject to a two-computation-year minimum; for benefits payable after June 1981, a separate child-care dropout may increase the dropout when its requirements are met. Computation-base years wholly within an established period of disability and elapsed years wholly or partly within it are excluded unless counting the disability years produces a higher PIA. `computePiaFromEarnings` takes the stream\'s disability (`disability`, which `streamPiaFromEarningsInput` sets through `disabilityComputationFacts` from `disability.onsetAge` and `disability.onsetMonth`: the onset year and the first month of entitlement, the first payable month). When the onset year is before the year the worker attains 62 it is the year of eligibility: the indexing year is the second year before it, its bend points price the PIA, cost-of-living increases run from it, the elapsed years end with the year before it (so the onset year and every later year, which a disability that runs from onset to full retirement age covers in whole or in part, are left out), and, for a first entitlement after June 1980, the dropout is one fifth of the elapsed years, fraction disregarded, at most five; for an entitlement before July 1980 it is the usual five. At least two computation years are averaged. Reported or projected earnings in the window years before the onset count as for any other computation: the plan\'s onset says the worker was not disabled before it. An onset in or after the year of 62 leaves the ordinary computation. The plan\'s disability, from its onset to the conversion at full retirement age, is the only period of disability it holds, so no prior disability entitlement changes the indexing year, and the initial disability computation has no period years inside its window to exclude or count. A later recomputation that could count the period\'s years, or earnings in them, for a higher PIA is not made; that is the still-open usc-42-415-f-2-post-entitlement-pia-recomputation. Stated limits: an onset before 1979 keeps the ordinary computation for the year of 62, because the computation for an earlier year of eligibility is out of scope (refusing it would leave the stream unpaid), and the retirement and survivor family maximum on that record is priced on the same year of 62 (piaFromEarnings.ts#yearOfEligibilityWithDisability serves both), not on the onset year, whose maximum is out of scope too; and the year of eligibility is the onset year even for a late-year onset whose waiting period begins the next January. Subpart C treats the worker as attaining 62 at the start of the waiting period, and whether that later year instead prices the PIA and starts its cost-of-living increases is unresolved here. The child-care dropout applies only when the disability dropout is fewer than three years, that is, to fewer than fifteen elapsed years; the earliest onset the plan accepts, age 40, leaves at least eighteen (ages 22 through 39), so it never applies to a plan. Computation-base years outside the elapsed span (years before age 22, and the onset year) stay with usc-42-415-b-2-b-ii-iii-initial-computation-base-window, and earnings after entitlement are not fed back (usc-42-415-f-2-post-entitlement-pia-recomputation).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'A worker born 1964-06-15 whose disability began in 2019 (age 55), with covered earnings equal to each year\'s published national average wage index for 1986 through 2018 and none after. The year of eligibility is 2019 and the indexing year 2017, so the 32 years through 2017 become 50,321.89 dollars each and 2018 stays at its nominal 52,145.80. The 33 elapsed years 1986 through 2018 give min(floor(33 / 5), 5) = 5 dropout years and 28 computation years, so the AIME is floor((27 × 50,321.89 + 52,145.80) / 336) = 4,198, and the 2019 bend points (926 and 5,583) give a PIA of 0.9 × 926 + 0.32 × (4,198 minus 926) = 1,880.44, rounded down to 1,880.40. Raised by the published increases for 2019 through 2025 (1.6, 1.3, 5.9, 8.7, 3.2, 2.5 and 2.8 percent, each rounded down to the dime) it is 2,422.00 a month in 2026, 29,064.00 a year. Until 2026-11-23 the engine ignored the onset: it indexed to 2024, averaged 35 of the 40 years 1986 through 2025 for an AIME of 5,487, priced it on the 2026 bend points at 2,501.70 and paid 30,020.40 a year. A reading that takes the 2017 index but keeps the ordinary 35-year divisor gives an AIME of 3,958. With earnings for 1991 through 2008 only and an onset in 2009 (age 45), the 23 elapsed years give four dropout years and 19 computation years, an AIME of 3,193 and, on the 2009 bend points, a PIA of 1,453.20; the ordinary five-year dropout would average 18 years, for 3,371. A worker born 1939-06-15 disabled from January 1979, first entitled in June 1979, keeps the usual five-year dropout: 10,000 of 1978 earnings over 13 of 18 elapsed years is an AIME of 64 and a 1979 PIA of 57.60, where one for five would give 15 years, 55 and 49.50.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(A)(ii)',
      url: 'https://www.ssa.gov/OP_Home/ssact/title02/0215.htm',
      quotedText:
        'in the case of an individual who is entitled to disability insurance benefits, by the number of years equal to one-fifth of such individual\u2019s elapsed years (disregarding any resulting fractional part of a year), but not by more than 5 years.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(B)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'the term "computation base years" means the calendar years after 1950 and before- (I) in the case of an individual entitled to old-age insurance benefits, the year in which occurred (whether by reason of section 402(j)(1) of this title or otherwise) the first month of that entitlement; or (II) in the case of an individual who has died (without having become entitled to old-age insurance benefits), the year succeeding the year of his death; except that such term excludes any calendar year entirely included in a period of disability; and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(2)(B)(iii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section415&num=0&edition=prelim',
      quotedText:
        'the term "number of elapsed years" means (except as otherwise provided by section 104(j)(2) of the Social Security Amendments of 1972) the number of calendar years after 1950 (or, if later, the year in which the individual attained age 21) and before the year in which the individual died, or, if it occurred earlier (but after 1960), the year in which he attained age 62; except that such term excludes any calendar year any part of which is included in a period of disability.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(3)(A)',
      url: 'https://www.ssa.gov/OP_Home/ssact/title02/0215.htm',
      quotedText:
        'Except as provided by subparagraph (B), the wages paid in and self-employment income credited to each of an individual\u2019s computation base years for purposes of the selection therefrom of benefit computation years under paragraph (2) shall be deemed to be equal to the product of\u2014 (i) the wages and self-employment income paid in or credited to such year (as determined without regard to this subparagraph), and (ii) the quotient obtained by dividing\u2014 (I) the national average wage index (as defined in section 209(k)(1)) for the second calendar year preceding the earliest of the year of the individual\u2019s death, eligibility for an old-age insurance benefit, or eligibility for a disability insurance benefit (except that the year in which the individual dies, or becomes eligible, shall not be considered as such year if the individual was entitled to disability insurance benefits for any month in the 12-month period immediately preceding such death or eligibility, but there shall be counted instead the year of the individual\u2019s eligibility for the disability insurance benefit to which he was entitled in such 12-month period), by (II) the national average wage index (as so defined) for the computation base year for which the determination is made.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 415(b)(3)(B)',
      url: 'https://www.ssa.gov/OP_Home/ssact/title02/0215.htm',
      quotedText:
        'Wages paid in or self-employment income credited to an individual\u2019s computation base year which\u2014 (i) occurs after the second calendar year specified in subparagraph (A)(ii)(I), or (ii) is a year treated under subsection (f)(2)(C) as though it were the last year of the period specified in paragraph (2)(B)(ii), shall be available for use in determining an individual\u2019s benefit computation years, but without applying subparagraph (A) of this paragraph.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(b)(2)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'Computation base years do not include years wholly within a period of disability unless your primary insurance amount would be higher by using the disability years. In such situations, we count all the years during the period of disability, even if you had no earnings in some of them.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(d)(1)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'As a general rule, your indexing year is the second year before the earliest of the year you reach age 62, or become disabled or die before age 62.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(d)(3)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'We round the results to the nearer penny. (The quotient for your indexing year is 1.0; this means that your earnings in that year are used in their actual dollar amount; any earnings after your indexing year that may be used in computing your average indexed monthly earnings are also used in their actual dollar amount.)',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(1)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'We count the years beginning with 1951, or (if later) the year you reach age 22, and ending with the earliest of the year before you reach age 62, become disabled, or die.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(1)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'Years wholly or partially within a period of disability (as defined in \u00a7 404.1501(b) of subpart P of this part) are not counted unless your primary insurance amount would be higher. In that case, we count all the years during the period of disability, even though you had no earnings in some of those years.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(1)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'These are your elapsed years. From your elapsed years, we then subtract up to 5 years, the exact number depending on the kind of benefits to which you are entitled. You cannot, under this procedure, have fewer than 2 benefit computation years.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(3)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'Where the worker is first entitled to disability insurance benefits (DIB) after June 1980, there is an exception to the usual 5 year dropout provision explained in paragraph (e)(2) of this section. (For entitlement before July 1980, we use the usual dropout.) We call this exception the disability dropout.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(3)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'We divide the elapsed years by 5 and disregard any fraction. The result, which may not exceed 5, is the number of dropout years. We subtract that number from the number of elapsed years to get the number of benefit computation years, which may not be fewer than 2.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(4)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'For benefits payable after June 1981, the disability dropout might be increased by the child care dropout. If the number of disability dropout years is fewer than 3, we will drop out a benefit computation year for each benefit computation year that the worker meets the child care requirement and had no earnings, until the total of all dropout years is 3.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(e)(4)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'The child care requirement for any year is that the worker must have been living with his or her child (or his or her spouse\'s child) substantially throughout any part of any calendar year that the child was alive and under age 3.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.211(f)',
      url: 'https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm',
      quotedText:
        'After we have indexed your earnings and found your benefit computation years, we compute your average indexed monthly earnings by\u2014 (1) Totalling your indexed earnings in your benefit computation years; (2) Dividing the total by the number of months in your benefit computation years; and (3) Rounding the quotient to the next lower whole dollar. if not already a multiple of $1.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA national average wage index series, 2016–2018',
      url: 'https://www.ssa.gov/oact/COLA/awiseries.html',
      quotedText:
        '2016 48,642.15 1.13% 2017 50,321.89 3.45% 2018 52,145.80 3.62%',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-23',
    implementedBy: [
      'packages/engine/src/socialSecurity/piaFromEarnings.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#computePiaFromEarnings',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#disabilityComputationFacts',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#piaInputFromEarnings',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#streamPiaFromEarningsInput',
      'packages/engine/src/socialSecurity/piaFromEarnings.ts#yearOfEligibilityWithDisability',
    ],
  },

  'usc-42-423-c-2-ssdi-five-month-waiting-period': {
    title: 'SSDI begins only after a five-month waiting period',
    statement:
      'Disability insurance benefits begin with the first month after a waiting period of five consecutive calendar months throughout which the worker has been under a disability, a month counting only when the disability began on or before its first day, and end with the month before the month the worker attains full retirement age, when the same PIA continues as the old-age benefit without a new application. disability.ts#ssdiFirstPayableMonthIndex places the first payable month in the onset year (birth year plus `disability.onsetAge`) at the sixth month after `disability.onsetMonth`, reading the month as an onset after the 1st, and reads a blank month as January 1 (waiting January to May, first payable June). annualSocialSecurity.ts pays the PIA for each month from the first payable month (ssdiMonthsInYear), splits the year that holds the FRA month between disability and converted old-age months, and when the first payable month is at or after the FRA month (ssdiSchedule returns null) pays no disability benefit, prices the stream as a retirement claim at its claim age and warns. Restated 2026-09-27 (decision D-APPROX-FACTS): until then the engine paid a full year from the onset-age year, five to seventeen months more than the statute allows.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The plan gives the month the disability began but not the day, so the month is read as an onset after the 1st: the next five months are the waiting period and the first payment is for the sixth month after it. A disability that began on the 1st of a month counts that month and is paid one month sooner, so the engine then pays one month too few. At full retirement age that month can decide whether there is a disability benefit at all: a worker who reaches full retirement age in June 2037 and became disabled on December 1, 2036 is paid one disability month, May, and then the automatic conversion, while read as after the 1st the first payment would fall in June itself, so the engine finds no disability benefit and uses the retirement claim age. When the month is left blank it is read as January 1, the earliest start and so the largest amount the statute allows for the onset year: for a 2,000 dollar PIA the engine pays 14,000 in that year where a disability that began in mid March is paid 8,000. The engine also takes the application as timely, so the 12 months of retroactivity in 42 U.S.C. 423(b) and the rule that the waiting period can begin no earlier than the 17th month before the application never limit it, and it always applies the waiting period, which is not required for a worker entitled to disability benefits within the five years before, or for amyotrophic lateral sclerosis. More benefit raises taxable Social Security income, while less benefit is replaced by withdrawals that may be fully taxable, so the direction of the tax error depends on how spending is funded.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 423(c)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        'The term "waiting period" means, in the case of any application for disability insurance benefits, the earliest period of five consecutive calendar months- (A) throughout which the individual with respect to whom such application is filed has been under a disability, and',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 423(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        'shall be entitled to a disability insurance benefit (i) for each month beginning with the first month after his waiting period (as defined in subsection (c)(2)) in which he becomes so entitled to such insurance benefits,',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 423(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        'and ending with the month preceding whichever of the following months is the earliest: the month in which he dies, the month in which he attains retirement age (as defined in section 416(l) of this title), or, subject to subsection (e), the termination month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(a)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        '(3) has filed application for old-age insurance benefits or was entitled to disability insurance benefits for the month preceding the month in which he attained retirement age (as defined in section 416(l) of this title),',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 423(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        'An individual who would have been entitled to a disability insurance benefit for any month had he filed application therefor before the end of such month shall be entitled to such benefit for such month if such application is filed before the end of the 12th month immediately succeeding such month.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 423(c)(2)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        '(B)(i) which begins not earlier than with the first day of the seventeenth month before the month in which such application is filed if such individual is insured for disability insurance benefits in such seventeenth month,',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.315(a)(4)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.315',
      quotedText:
        '(4) You have been disabled for 5 full consecutive months or no waiting period is required. The 5-month waiting period begins with a month in which you were both insured for disability and disabled. Your waiting period can begin no earlier than the 17th month before the month you apply—no matter how long you were disabled before then. No waiting period is required if:',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.315(a)(4)(i)-(ii)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.315',
      quotedText:
        '(i) You were previously entitled to disability benefits or to a period of disability under § 404.320 any time within 5 years of the month you again became disabled; or (ii) You have been medically determined to have amyotrophic lateral sclerosis, and we approved your application for disability insurance benefits on or after July 23, 2020.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.316(a)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.316',
      quotedText:
        'If a waiting period is required, your benefits cannot begin earlier than the first month following that period.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.316(b)(2)',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.316',
      quotedText:
        '(2) The month before the month you attain full retirement age as defined in § 404.409 (at full retirement age your disability benefits will be automatically changed to old-age benefits);',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS DI 10105.070',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0410105070',
      quotedText:
        'The NH has been under a disability for the entire month; i.e., the date of onset is on or before the first day of the month; and',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS DI 10105.070',
      url: 'https://secure.ssa.gov/poms.nsf/lnx/0410105070',
      quotedText:
        'Entitlement to the DIB begins with the first full calendar month after the waiting period in which all other requirements are met, except where the NH limits the retroactivity of the application.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/disability.ts#ssdiFirstPayableMonthIndex',
      'packages/engine/src/socialSecurity/disability.ts#ssdiSchedule',
      'packages/engine/src/socialSecurity/disability.ts#ssdiMonthsInYear',
    ],
  },

  'usc-42-423-a-2-402-q-retirement-claim-before-disability-onset': {
    title: 'A reduced old-age entitlement before disability entitlement carries into DIB',
    statement:
      'When a worker\'s reduced old-age benefit starts before his first payable disability month, section 423(a)(2)\'s 402(q) exception and section 402(q)(2) reduce the disability benefit as the old-age benefit would be reduced had retirement age been attained in the first disability month, and the reduced old-age benefit is paid until disability benefits begin. socialSecurity/householdYear.ts#socialSecurityYear takes the claim\'s first month (dualEntitlement.ts#claimStartMonthIndex) and, when it is before the first payable disability month (disability.ts#ssdiPriorClaimReductionMonths), prices every year before that month\'s year as an ordinary retirement claim; in that year pays the reduced old-age benefit for the months before it under the claim-year convention (disability.ts#ssdiPriorClaimMonthsInYear) and the reduced disability benefit from it; and from then on pays the PIA times the early-retirement factor for the months from the claim\'s first month to the first disability month, less any months the earnings test withheld (402(q)(7)(A)) (disability.ts#ssdiReducedMonthlyBenefit), read month by month so a month withheld earlier in the same year counts. In that year the earnings test charges the old-age months before the first disability month and not the disability months, and a suspension for earnings above substantial gainful activity (425(a)) takes the disability months, and the spouse benefit on his record in them, but not the old-age months before them. The converted old-age benefit from the full-retirement-age month keeps that same reduction, because 402(q)(7)(F) leaves the months of disability entitlement out of the adjusted reduction period. Only the worker\'s own disability-month dollars count as ssdiPaid: not the old-age months before them, not the converted months, and not a spouse or survivor benefit paid with them. The worker counts as having been reduced for a survivor\'s widow\'s limit (402(e)(2)(D)), and a spouse on his record may be entitled from the earlier old-age claim (402(b)(1), (c)(1)). A claim whose first month is at or after the first disability month changes nothing: the disability benefit is the full PIA. A worker who died in a year before the first disability month\'s year is priced as the retirement claimant he was.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Hand worksheet (the companion test\'s case): born 1964-01-15, FRA 67 in January 2031, PIA 2,000, claim 62y0m (January 2026), disability onset 65 with a blank month (first payable month June 2029). Before 2029 the old-age benefit is 70 percent (60 months early): 16,800 a year. The 402(q)(2) reduction months run January 2026 to May 2029, 41 months, so the factor is 1 - (36 x 5/9 + 5 x 5/12)/100 = 0.7791666..., 1,558.33 a month: 2029 pays 5 x 1,400 + 7 x 1,558.33 = 17,908.33 (10,908.33 of it SSDI), 2030 pays 18,700, and the converted benefit from 2031 pays 18,700. Corrected 2026-11-30: before this change the rationale computed the DIB reduction over 36 months (an 80 percent factor, 19,200 in 2030), which ignored the five-month waiting period that places the first disability month. The companion tests also pin the earnings test\'s deduction months before disability (28,480 of 2026 wages: two months, a 39-month reduction, 18,900 in 2030), the earnings test and its credits in the year that holds both the first disability month and FRA (a worker born 1959-12-15: 14,128.33 in 2026, 5,900 of it SSDI), SGA in the first disability year (7,000 of old-age months kept; the spouse paid 3,250 before June), ssdiPaid beside a spouse excess, the widow\'s limit after a reduced DIB (19,800), and a death before the first disability month (19,800, not the 21,733.33 of a DIB that never began). Until 2026-11-30 the first disability year was treated whole: the earnings test skipped its old-age months, SGA suspended them, and ssdiPaid took the worker\'s own disability share of his whole paid year, so it counted part of a spouse excess. Stated limits: the annual SGA test reads the whole year\'s wages, as for any disability year; and the claim-age comparisons on the Social Security analysis page do not rank claim ages for a disability stream: they hold it at its plan claim age and say so, although a claim before the first disability month changes the benefit.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 423(a)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        "Except as provided in section 402(q) of this title and section 415(b)(2)(A)(ii) of this title, such individual's disability insurance benefit for any month shall be equal to his primary insurance amount for such month determined under section 415 of this title",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'Subject to paragraph (9), if the first month for which an individual is entitled to an old-age, wife\'s, husband\'s, widow\'s, or widower\'s insurance benefit is a month before the month in which such individual attains retirement age, the amount of such benefit for such month and for any subsequent month shall, subject to the succeeding paragraphs of this subsection, be reduced by-',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim',
      quotedText:
        'If an individual is entitled to a disability insurance benefit for a month after a month for which such individual was entitled to an old-age insurance benefit, such disability insurance benefit for each month shall be reduced by the amount such old-age insurance benefit would be reduced under paragraphs (1) and (4) for such month had such individual attained retirement age (as defined in section 416(l) of this title) in the first month for which he most recently became entitled to a disability insurance benefit.',
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 402(q)(7)(F)',
      url: 'https://www.ssa.gov/OP_Home/ssact/title02/0202.htm',
      quotedText: 'any month for which such individual was entitled to a disability insurance benefit',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/socialSecurity/householdYear.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/socialSecurity/disability.ts#ssdiPriorClaimReductionMonths',
      'packages/engine/src/socialSecurity/disability.ts#ssdiPriorClaimMonthsInYear',
      'packages/engine/src/socialSecurity/disability.ts#ssdiReducedMonthlyBenefit',
      'packages/engine/src/socialSecurity/householdYear.ts#socialSecurityYear',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },

  'usc-42-423-a-2-cfr-20-404-317-ssdi-full-pia-fra-conversion': {
    title: 'SSDI pays the full PIA until retirement age, then the PIA continues as retirement',
    statement:
      'The monthly SSDI benefit equals the worker\'s PIA, not an early-retirement-reduced amount, unless a reduced old-age claim started before the first disability month. Disability entitlement ends before the month retirement age is attained; the engine pays the same PIA for the months from the FRA month as the converted old-age benefit, publishes the source as own retirement from the year that holds the FRA month, and does not award delayed credits. That is the correct payable-dollar continuation for the modeled worker-only SSDI path once the disability benefit is payable. This record is limited to that unreduced-amount identity: the five-month waiting period, which decides the first payable month, is registered separately at usc-42-423-c-2-ssdi-five-month-waiting-period; the disability computation of the PIA itself is registered at usc-42-415-b-2-b-disability-freeze-aime-exclusion, which takes the year the disability began as the year of eligibility; the Subpart C eligibility-year computation treats the worker as attaining 62 at the start of the waiting period, and for a late-year onset whose waiting period begins the next year that record leaves unresolved which of the two years prices the PIA; and a reduced retirement claim whose first month precedes the first disability month, which reduces the disability benefit and the converted old-age benefit under 402(q)(2), is registered at usc-42-423-a-2-402-q-retirement-claim-before-disability-onset. Workers\'-compensation and public-disability offsets remain unmodeled and unregistered.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The stream\'s `claimAge` is deliberately ignored while its disability onset is active before FRA, unless the claim\'s first month precedes the first disability month (usc-42-423-a-2-402-q-retirement-claim-before-disability-onset), so importing the ordinary age-62 factor would give the wrong amount. At FRA the code stays on the SSDI branch and only relabels the published source to own retirement at the same full PIA, rather than treating the change as a new claim or a DRC opportunity. The companion test extends the observed object through the first post-FRA year so the no-DRC continuation is pinned, and adds a 1959-born (FRA 66y10m) cohort observation around the gate, which places full retirement age by month.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 423(a)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        "Except as provided in section 402(q) of this title and section 415(b)(2)(A)(ii) of this title, such individual's disability insurance benefit for any month shall be equal to his primary insurance amount for such month determined under section 415 of this title",
    }, {
      kind: 'statute',
      citation: '42 U.S.C. 423(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim',
      quotedText:
        'ending with the month preceding whichever of the following months is the earliest: the month in which he dies, the month in which he attains retirement age (as defined in section 416(l) of this title), or, subject to subsection (e), the termination month.',
    }, {
      kind: 'regulation',
      citation: '20 CFR 404.317',
      url: 'https://www.ecfr.gov/current/title-20/chapter-III/part-404/subpart-D/subject-group-ECFR545f4aa361a6356/section-404.317',
      quotedText:
        'Your monthly benefit is equal to the primary insurance amount (PIA). This amount is computed under the rules in subpart C of this part as if it was an old-age benefit',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/disability.ts#ssdiMonthlyBenefit',
    ],
  },

  'usc-42-426-b-disability-trial-work-medicare-continuation': {
    title: 'Disabled-worker Medicare continuation after trial work is not modeled',
    statement:
      'For a disabled worker whose trial-work period has ended and whose entitlement later terminates, section 426(b) deems the worker still entitled for qualifying consecutive months, capped at 78 months; it also substitutes 15 months for the 36-month termination rule when fixing that end point. SSA POMS DI 28055.001 and the SSA Red Book Extended Medicare Coverage page state the operative beneficiary-facing formulation as at least 93 consecutive months after the nine-month TWP for qualifying continuing disability — not 36 months of cash-benefit EPE added to another 93. Cash-benefit TWP/EPE approximation remains separately attributed; this record does not claim a Medicare coverage engine. The Plan has only the year and month an SSDI disability began: it cannot represent trial-work timing, termination, continuing impairment, the substantial-gainful-activity counterfactual, or a Medicare Part A entitlement interval, and the engine produces no coverage result from those facts. assertSsdiMedicareContinuationNotDeterminedFromCashBenefitFacts pins that boundary.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'trial-work-period timing: the stream carries only the year and month the disability began',
      'the later termination of entitlement',
      'continuing impairment after that termination',
      'the substantial-gainful-activity counterfactual the deeming rule turns on',
      'a Medicare Part A entitlement interval to extend',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This is an input and result boundary, not a cash-benefit TWP/EPE trim. socialSecurityIncomeSchema carries only disability.onsetAge and disability.onsetMonth; annualSocialSecurity.ts prices an annual SSDI cash stream. disability.ts#inSsdiWindow and ssdiSuspendedBySga remain cash-benefit enforcers and are not Medicare-continuation determinations. assertSsdiMedicareContinuationNotDeterminedFromCashBenefitFacts enumerates the missing Part A facts and the 93-month authority floor. A generic healthcare expense cannot invent an entitlement interval. Do not add 36 months of EPE to another 93.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 U.S.C. 426(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section426&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, an individual who has had a period of trial work which ended as provided in section 422(c)(4)(A) of this title, and whose entitlement to benefits or status as a qualified railroad retirement beneficiary as described in paragraph (2) has subsequently terminated, shall be deemed to be entitled to such benefits or to occupy such status (notwithstanding the termination of such entitlement or status) for the period of consecutive months throughout all of which the physical or mental impairment, on which such entitlement or status was based, continues, and throughout all of which such individual would have been entitled to monthly insurance benefits under this subchapter or as a qualified railroad retirement beneficiary had such individual been unable to engage in substantial gainful activity, but not in excess of 78 such months.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA POMS DI 28055.001',
      url: 'https://secure.ssa.gov/apps10/poms.nsf/lnx/0428055001',
      quotedText:
        'Extended Medicare coverage, effective October 2000 provides 78 months of extended Medicare eligibility to persons whose disability ceased due to SGA and continue to have a disabling impairment. Counting the first 15 months of the EPE, this provision allows for continued premium-free hospital insurance (HI), and supplemental medical insurance, for at least 93 months after the TWP.',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA Red Book, Extended Medicare Coverage (SSDI only)',
      url: 'https://www.ssa.gov/redbook/eng/extended-medicare-coverage.htm',
      quotedText:
        'Most individuals with disabilities who are working will continue to receive Medicare coverage for at least 93 consecutive months (7 years and 9 months) following the 9-month Trial Work Period (TWP).',
    }, {
      kind: 'agencyGuidance',
      citation: 'SSA Red Book, Extended Medicare Coverage (SSDI only), When does this start?',
      url: 'https://www.ssa.gov/redbook/eng/extended-medicare-coverage.htm',
      quotedText:
        'The 93 months start the month after the last month of your TWP.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/socialSecurity/disability.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#socialSecurityIncomeSchema',
      'packages/engine/src/socialSecurity/disability.ts#assertSsdiMedicareContinuationNotDeterminedFromCashBenefitFacts',
    ],
  },
  'irc-86-b-2-provisional-income-modified-agi': {
    title: 'What enters provisional income for taxing Social Security',
    statement:
      'The figure compared against the base amounts is modified adjusted gross income plus one-half of the benefits received, where modified AGI is AGI computed without regard to sections 85(c), 135, 137, 221, 911, 931, and 933 and increased by tax-exempt interest. Tax-exempt interest and excluded foreign earned income therefore raise the taxable share of benefits without ever entering AGI.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The engine adds back only the 911, 931, and 933 exclusions and tax-exempt interest. The other four add-backs in 86(b)(2)(A) are sections 85(c), 135, 137, and 221, which cover unemployment compensation, education savings bond interest, adoption assistance, and student loan interest. None can plausibly appear in a household this engine models alongside Social Security benefits, so omitting them is a scope decision rather than a reading of the statute. Note the base amounts in 86(c) carry no inflation adjustment and have not moved since 1983 and 1993, which is why the engine holds them as unindexed constants.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 86(b)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section86&num=0&edition=prelim',
      quotedText:
        'A taxpayer is described in this subsection if- (A) the sum of- (i) the modified adjusted gross income of the taxpayer for the taxable year, plus (ii) one-half of the social security benefits received during the taxable year, exceeds (B) the base amount.',
    }, {
      kind: 'statute',
      citation: 'IRC 86(b)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section86&num=0&edition=prelim',
      quotedText:
        'For purposes of this subsection, the term "modified adjusted gross income" means adjusted gross income- (A) determined without regard to this section and sections 85(c), 135, 137, 221, 911, 931, and 933, and (B) increased by the amount of interest received or accrued by the taxpayer during the taxable year which is exempt from tax.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-03',
    implementedBy: ['packages/engine/src/tax/federalTax.ts'],
    implementedByFunctions: [
      'packages/engine/src/tax/federalTax.ts#taxableSocialSecurity',
    ],
  },
  'irc-86-c-provisional-income-thresholds': {
    title: 'The Social Security base amounts are fixed dollars, and the joint figure is not double',
    statement:
      'The two provisional-income thresholds that gate benefit taxation are the base amount, 25,000 for an unmarried filer and 32,000 on a joint return, and the adjusted base amount, 34,000 and 44,000. Section 86(c) states fixed-dollar base and adjusted-base amounts without an indexing clause in that subsection. Two errors follow from forgetting that. Scaling them with an inflation factor understates taxable Social Security in every projected year, because the whole design of the section is that a rising nominal benefit crosses a still threshold. And the joint amounts are not twice the unmarried ones -- 32,000 against 25,000 and 44,000 against 34,000 -- so the doubling that holds for the standard deduction must not be carried across to these.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The base amount is zero rather than 25,000 for a married taxpayer who files separately and did not live apart from the spouse for the whole year, which makes the whole benefit taxable at the 85 percent rate. The engine has no married-filing-separately status, so that case cannot arise; the record notes it because a later filing status added without reading 86(c)(1)(C) would inherit the unmarried figure and understate the tax by the largest margin the section allows.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 86(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section86&num=0&edition=prelim',
      quotedText:
        'Base amount and adjusted base amount For purposes of this section- (1) Base amount The term "base amount" means- (A) except as otherwise provided in this paragraph, $25,000, (B) $32,000 in the case of a joint return, and (C) zero in the case of a taxpayer who- (i) is married as of the close of the taxable year (within the meaning of section 7703) but does not file a joint return for such year, and (ii) does not live apart from his spouse at all times during the taxable year. (2) Adjusted base amount The term "adjusted base amount" means- (A) except as otherwise provided in this paragraph, $34,000, (B) $44,000 in the case of a joint return, and (C) zero in the case of a taxpayer described in paragraph (1)(C).',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 1994,
    effectiveThrough: null,
    verifiedOn: '2026-08-03',
    implementedBy: [
      'packages/engine/src/params/data/year2026.ts',
      'packages/engine/src/tax/federalTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/tax/federalTax.ts#taxableSocialSecurity',
    ],
  },
  'usc-42-430-b-contribution-and-benefit-base': {
    title: 'The OASDI contribution and benefit base is wage-indexed, not price-indexed',
    statement:
      'The Social Security taxable wage base for 2026 is 184,500. It is not a price-indexed figure. Section 230(b) of the Act sets it to the larger of the base already in effect and the 1994 base of 60,600 multiplied by the ratio of the national average wage index for the second preceding year to that for 1992, rounded to the nearest multiple of 300. For 2026 that product is 184,548.71 and it rounds to 184,500. Average wages have grown faster than consumer prices over almost every long window, so a projection that carries the base forward on a consumer-price factor understates it, and because the two rates compound the gap widens every year rather than staying a fixed percentage.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The published parameters carry the base but no engine calculator reads it yet, and the engine has no national-average-wage path to carry it forward on: the plan supplies a general inflation assumption and nothing else. When a calculator does read it, scaling by general inflation will be a stand-in for wage indexing rather than a reading of section 230, and this record is where that has to be said. The same caution applies to the retirement earnings test exempt amounts, which are wage-indexed by the same ratio.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 USC 430(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section430&num=0&edition=prelim',
      quotedText:
        'The amount of such contribution and benefit base shall (subject to subsection (c)) be the amount of the contribution and benefit base in effect in the year in which the determination is made or, if larger, the product of- (1) $60,600, and (2) the ratio of (A) the national average wage index (as defined in section 409(k)(1) of this title) for the calendar year before the calendar year in which the determination under subsection (a) is made to (B) the national average wage index (as so defined) for 1992, with such product, if not a multiple of $300, being rounded to the next higher multiple of $300 where such product is a multiple of $150 but not of $300 and to the nearest multiple of $300 in any other case.',
    }, {
      kind: 'regulation',
      citation: 'SSA, Cost-of-Living Increase and Other Determinations for 2026, 90 FR 49047 (Nov. 3, 2025)',
      url: 'https://www.govinfo.gov/content/pkg/FR-2025-11-03/html/2025-19763.htm',
      quotedText:
        'Multiplying the 1994 OASDI contribution and benefit base ($60,600) by the ratio of the national average wage index for 2024 ($69,846.57 as determined above) to that for 1992 ($22,935.42) produces $184,548.71. We round this amount to $184,500. Because $184,500 exceeds the current base amount of $176,100, the OASDI contribution and benefit base is $184,500 for 2026.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-12-01',
    implementedBy: [
      'packages/engine/src/params/data/year2026.ts',
      'packages/engine/src/params/types.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/params/types.ts#ParameterPack',
    ],
  },
  'usc-42-403-f-8-earnings-test-exempt-amounts': {
    title: 'The earnings test exempt amounts are wage-indexed, and the higher one is not a multiple of the lower',
    statement:
      'Section 203(f)(8)(B) of the Act sets each monthly exempt amount to the larger of the amount already in effect and a base monthly amount scaled by the ratio of the national average wage index for the second preceding year to that for a fixed reference year, rounded to the nearest multiple of 10. The two amounts run off different bases and different reference years: 670 against 1992 for a beneficiary below normal retirement age throughout the year, and 2,500 against 2000 for the year normal retirement age is attained. The annual amounts are exactly twelve times the monthly ones, giving 24,480 and 65,160 for 2026. Because the index is wages rather than prices, and because the two amounts are separately derived, neither one can be obtained by scaling the other or by applying the benefit cost-of-living increase to last year figure.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The projection carries both exempt amounts forward on the general inflation assumption because the engine has no national-average-wage path, and the plan supplies no wage growth input from which one could be built. That is a stand-in rather than a reading of section 203(f)(8)(B), and it biases the projected exempt amount low in the direction that withholds more benefit than the Act would, since wages have historically outrun prices. It is recorded here rather than left in the code because the fix is a new assumption rather than a change of formula.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: '42 USC 403(f)(8)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section403&num=0&edition=prelim',
      quotedText:
        'Except as otherwise provided in subparagraph (D), the exempt amount which is applicable to individuals described in such subparagraph and the exempt amount which is applicable to other individuals, for each month of a particular taxable year, shall each be whichever of the following is the larger- (i) the corresponding exempt amount which is in effect with respect to months in the taxable year in which the determination under subparagraph (A) is made, or (ii) the product of the corresponding exempt amount which is in effect with respect to months in the taxable year ending after 2001 and before 2003 (with respect to individuals described in subparagraph (D)) or the taxable year ending after 1993 and before 1995 (with respect to other individuals), and the ratio of- (I) the national average wage index (as defined in section 409(k)(1) of this title) for the calendar year before the calendar year in which the determination under subparagraph (A) is made, to (II) the national average wage index (as so defined) for 2000 (with respect to individuals described in subparagraph (D)) or 1992 (with respect to other individuals), with such product, if not a multiple of $10, being rounded to the next higher multiple of $10 where such product is a multiple of $5 but not of $10 and to the nearest multiple of $10 in any other case.',
    }, {
      kind: 'regulation',
      citation: 'SSA, Cost-of-Living Increase and Other Determinations for 2026, 90 FR 49047 (Nov. 3, 2025)',
      url: 'https://www.govinfo.gov/content/pkg/FR-2025-11-03/html/2025-19763.htm',
      quotedText:
        'Multiplying the 1994 retirement earnings test monthly exempt amount of $670 by the ratio of the national average wage index for 2024 ($69,846.57) to that for 1992 ($22,935.42) produces $2,040.39. We round this to $2,040. Because $2,040 exceeds the current exempt amount of $1,950, the lower retirement earnings test monthly exempt amount is $2,040 for 2026. The lower annual exempt amount is $24,480 under the retirement earnings test. ... Multiplying the 2002 retirement earnings test monthly exempt amount of $2,500 by the ratio of the national average wage index for 2024 ($69,846.57) to that for 2000 ($32,154.82) produces $5,430.49. We round this to $5,430. Because $5,430 exceeds the current exempt amount of $5,180, the higher retirement earnings test monthly exempt amount is $5,430 for 2026. The higher annual exempt amount is $65,160 under the retirement earnings test.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-12-01',
    implementedBy: [
      'packages/engine/src/params/data/year2026.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
    ],
  },
  'cfr-20-404-1574-b-2-sga-non-blind-monthly-amount': {
    title: 'The non-blind substantial gainful activity amount is set by regulation and wage-indexed',
    statement:
      'The monthly earnings level that ordinarily shows substantial gainful activity for a non-blind beneficiary is fixed by regulation rather than by the Act, which supplies a formula only for the statutorily blind amount. Under 20 CFR 404.1574(b)(2)(ii) it is redetermined each year as the larger of the amount for the previous year and 700 multiplied by the ratio of the national average wage index for the second preceding year to that for 1998, rounded to the nearest multiple of 10. For 2026 that product is 1,694.05 and the amount is 1,690 a month, which the determination states supersedes 1,620. Two consequences follow. The figure moves with wages rather than prices, so carrying it forward on a consumer-price factor drifts low. And because it gates the whole SSDI benefit for the year rather than reducing it, an amount one year stale flips the benefit off for a beneficiary earning between the old and new levels.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The projection compares annual wages against twelve times the monthly amount, which is an annual-granularity stand-in: the regulation applies the level to average monthly earnings, so a beneficiary whose earnings are concentrated in part of the year is treated differently by the two. The regulation is also carried forward on the general inflation assumption rather than on the national average wage index, for want of a wage path in the engine. The Federal Register determination that fixes the year figure is registered under the regulation authority kind, which is also where the underlying 20 CFR provision sits; the enum has no member for an agency determination published in the Federal Register, and adding one is a schema decision rather than a research finding.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'regulation',
      citation: '20 CFR 404.1574(b)(2)(ii)',
      url: 'https://www.ecfr.gov/current/title-20/section-404.1574',
      quotedText:
        'Beginning January 1, 2001, and each year thereafter, they average more than the larger of: (A) The amount for the previous year, or (B) An amount adjusted for national wage growth, calculated by multiplying $700 by the ratio of the national average wage index for the year 2 calendar years before the year for which the amount is being calculated to the national average wage index for the year 1998. We will then round the resulting amount to the next higher multiple of $10 where such amount is a multiple of $5 but not of $10 and to the nearest multiple of $10 in any other case.',
    }, {
      kind: 'regulation',
      citation: 'SSA, Cost-of-Living Increase and Other Determinations for 2026, 90 FR 49047 (Nov. 3, 2025)',
      url: 'https://www.govinfo.gov/content/pkg/FR-2025-11-03/html/2025-19763.htm',
      quotedText:
        'Section 223(d)(4)(A) of the Act specifies the formula for determining the SGA amount for statutorily blind individuals under title II while our regulations (20 CFR 404.1574 and 416.974) specify the formula for determining the SGA amount for non-blind individuals with a determined disability. ... Multiplying the 2000 monthly SGA amount for non-blind individuals with a determined disability ($700) by the ratio of the national average wage index for 2024 ($69,846.57) to that for 1998 ($28,861.44) produces $1,694.05. We then round this amount to $1,690. Because $1,690 exceeds the current amount of $1,620, the monthly SGA amount for non-blind individuals with a determined disability is $1,690 for 2026.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-12-01',
    implementedBy: [
      'packages/engine/src/params/data/year2026.ts',
      'packages/engine/src/socialSecurity/disability.ts',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts',
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/data/year2026.ts#year2026',
      'packages/engine/src/projection/internal/annualSocialSecurity.ts#annualSocialSecurity',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/socialSecurity/disability.ts#ssdiSuspendedBySga',
    ],
  },
  'irc-3101-a-oasdi-employee-tax-rate': {
    title: 'The employee-side OASDI rate is a flat statutory percentage',
    statement:
      'IRC 3101(a) imposes the old-age, survivors, and disability insurance tax on the employee at 6.2 percent of wages. The subsection states a single percentage, with no table of future rates and no cost-of-living provision, so the rate has been 6.2 percent since 1990 and moves only by legislation. The employer pays the same again under 3111(a) and a self-employed individual pays the combined 12.4 percent under 1401(a), which is why a lifetime-contributions readout has to say which side of the payroll tax it is describing: quoting 12.4 for an employee doubles what the person actually paid, and quoting 6.2 for a self-employed person halves it.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The rate is carried as the 2026 row of socialSecurity/oasdiTaxRates.ts, the SSA table of OASDI tax rates by year, and read by the paid-in figure of the Social Security analysis (socialSecurity/analysis/oasdiReturn.ts#oasdiPaidIn), which applies each year\'s effective rate; a year after the table uses this current-law row.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 3101(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section3101&num=0&edition=prelim',
      quotedText:
        'In addition to other taxes, there is hereby imposed on the income of every individual a tax equal to 6.2 percent of the wages (as defined in section 3121(a)) received by the individual with respect to employment (as defined in section 3121(b)).',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 1990,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/socialSecurity/oasdiTaxRates.ts',
      'packages/engine/src/socialSecurity/analysis/oasdiReturn.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/socialSecurity/oasdiTaxRates.ts#OASDI_TAX_RATE_BY_YEAR',
      'packages/engine/src/socialSecurity/analysis/oasdiReturn.ts#oasdiPaidIn',
    ],
  },
} satisfies Record<string, TaxRuleRecord>
