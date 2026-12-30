/**
 * Roth account records: the section 408A contribution ceiling and phase-out, the
 * qualified-distribution and conversion-recapture tests, the distribution ordering
 * layers, and the designated Roth and PLESA subaccounts under section 402A.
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
export const rothAccountRecords = {
  'irc-408A-c-2-roth-shares-the-section-219-ceiling': {
    title: 'Roth and traditional IRA contributions share one annual ceiling',
    statement:
      'Section 408A(c)(2) limits aggregate contributions to all Roth IRAs to the maximum amount allowable as a deduction under section 219 reduced by contributions made for the same year to all other individual retirement plans. Holding both a traditional and a Roth IRA does not create a second ceiling.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The engine expresses this by putting traditional and Roth IRAs owned by the same person into a single annual limit group rather than by ordering one before the other. Ordering would matter if the two ceilings differed, and under this section they do not.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(c)(2)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'The aggregate amount of contributions for any taxable year to all Roth IRAs maintained for the benefit of an individual shall not exceed the excess (if any) of— (A) the maximum amount allowable as a deduction under section 219 with respect to such individual for such taxable year (computed without regard to subsection (g) of such section), over (B) the aggregate amount of contributions for such taxable year to all other individual retirement plans (other than Roth IRAs) maintained for the benefit of the individual.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-03',
    implementedBy: [
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts#annualContributionsAndEmployerMatch',
    ],
  },
  'irc-408A-c-3-roth-contribution-agi-phase-out': {
    title: 'The Roth IRA contribution limit phases out with modified AGI, measured on the prior year',
    statement:
      'Section 408A(c)(3)(A) holds the amount 408A(c)(2) allows to Roth IRAs to the 408A(c)(2)(A) amount reduced, but not below zero, by the share of it that the excess of modified AGI over the applicable dollar amount bears to 15,000 dollars, or 10,000 dollars on a joint return, with the reduction rounded down to a multiple of 10 dollars and a limit left above zero kept at 200 dollars or more (219(g)(2)(B) and (C), which 408A(c)(3)(A) applies). Modified AGI is determined as under 219(g)(3), so without the section 219 deduction, and leaves out the income a conversion adds under 408A(d)(3) (408A(c)(3)(B)(i)). The applicable dollar amounts are 153,000 dollars for a single filer and 242,000 dollars on a joint return or for a qualifying surviving spouse, whom the IRS\'s notice groups with joint filers, for 2026 (Notice 2025-67) and 158,000 and 250,000 dollars for 2027 (Notice 2026-66); a later year grows them at the plan\'s inflation from 2027. projection/internal/annualContributionsAndEmployerMatch.ts#annualContributionsAndEmployerMatch computes each owner\'s 408A(c)(2)(A) amount (the section 219 dollar limit with any catch-up, held under 219(b)(1) to the owner\'s own compensation, or for a strictly lesser-earning spouse under 219(c) to the combined compensation less the other spouse\'s IRA contributions), reduces it with projection/rothIraIncomeLimit.ts#rothIraPhasedOutLimit in exact whole-cent arithmetic, and holds the owner\'s Roth IRA contributions for the year, in Plan account order, to the smaller of that and the 408A(c)(2) room the traditional IRA contributions leave. Earlier requests come first: a greater earner\'s later IRA contribution is held to the largest amount, up to its request, that leaves the lesser-earning spouse a 219(c) amount whose limit still covers that spouse\'s Roth IRA contributions already credited. Because the reduction is rounded down to 10 dollars, the limit is a saw-tooth in that amount rather than rising with it, so a larger contribution can be allowed where a smaller one is held (projection/rothIraIncomeLimit.ts#rothIraMinimumBaseForLimit searches up from the smallest amount the contribution could leave). Following decision D-ROTH-OVER-LIMIT-CUT-DOWN (2026-10-26), a planned contribution above the limit is cut to it and the shortfall is not contributed, as for the other annual limits, so, measured on the modified AGI the projection uses, no section 4973(f) excess arises (irc-4973-a-b-f-ira-and-roth-excess-contribution-excise). The modified AGI is the PRIOR projected year\'s: projection/simulate.ts#simulatePlan records each projected year\'s AGI (its MAGI less tax-exempt interest) less the taxable part of its Roth conversions plus its traditional IRA contributions, which the ledger deducts. The first projected year has no prior projected year and applies no income limit. Once each year settles, simulatePlan measures the limit again on that year\'s own modified AGI and warns, naming the years, where an owner\'s Roth IRA contributions are more than that allows or were cut below it. Until 2026-12-28 the engine applied no phase-out, so a Roth IRA contribution was allowed at any income.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The statute measures the limit on the taxable year\'s own modified AGI. A year\'s contributions are placed before its withdrawals are funded, and those withdrawals, and the taxable Social Security and capital gains they bring, decide the year\'s AGI, so the year\'s own figure would be circular with the contribution. The prior projected year\'s modified AGI stands in, the convention the engine already uses where current-year MAGI would be circular with withdrawals (SSA-44 IRMAA relief, projection/simulate.ts). The stand-in errs both ways: in a year whose income falls from the year before (wages that stop or drop, a one-time sale the year before), the limit is cut below what the statute allows, and in a year whose income jumps, a contribution the statute disallows is let through and, under the cut-down decision, no excise is priced for it. The first projected year applies no income limit, so a high earner\'s first-year Roth IRA contribution is let through in the same way: the Plan\'s entered MAGI (historicalAnnualMagiByYear, recentAnnualMagi) is the IRMAA figure, which also counts tax-exempt interest and conversions and serves the two-year IRMAA lookback, and the plan holds no figure for the prior year\'s Roth modified AGI. Each such year is named in a projection warning measured on the year\'s own settled modified AGI, so neither error is silent. Further limits: of the section 219(g)(3) adjustments only the traditional IRA deduction is added back; the plan records no section 135 savings bond interest, section 137 adoption assistance, section 221 student loan interest or section 911 foreign income, so those are not; the applicable dollar amounts after 2027 grow at the plan\'s inflation without the 408A(c)(3)(D) rounding to 1,000 dollars; a qualifying surviving spouse takes the joint amount and the 10,000 dollar band, as the IRS notice groups that filer with joint returns, although the statute names only a joint return, so a surviving spouse with modified AGI between the single and joint amounts is allowed more than a literal reading would allow; and the plan has no married-filing-separately status, so the zero applicable dollar amount and section 219(g)(4) for spouses who lived apart are never reached. The new authority quotes added on 2026-12-28 were not observed against their sources (DOCS/operations/quote-fidelity-ledger.json records them as UNFETCHABLE pending a networked verify-quotes run), and one reading rests on them: 219(g)(2)(C) by its own words rounds the amount its paragraph determines, which read alone would round the reduced limit down, while the engine rounds the reduction down, so the limit rounds up (single, 7,500 dollars, modified AGI 160,001 dollars: 4,000 dollars rather than 3,990 dollars), on 408A(c)(3)(A)\'s last sentence applying those rules to any reduction. If the source wording differs, a limit inside the band moves by less than 10 dollars a year.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(c)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'The amount determined under paragraph (2) for any taxable year shall not exceed an amount equal to the amount determined under paragraph (2)(A) for such taxable year, reduced (but not below zero) by the amount which bears the same ratio to such amount as- (i) the excess of- (I) the taxpayer\'s adjusted gross income for such taxable year, over (II) the applicable dollar amount, bears to (ii) $15,000 ($10,000 in the case of a joint return or a married individual filing a separate return).',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(c)(3)(A), last sentence',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'The rules of subparagraphs (B) and (C) of section 219(g)(2) shall apply to any reduction under this subparagraph.',
    }, {
      kind: 'statute',
      citation: 'IRC 219(g)(2)(B) and (C)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section219&num=0&edition=prelim',
      quotedText:
        'below $200 unless (without regard to this subparagraph) such limitation is reduced to zero. … Any amount determined under this paragraph which is not a multiple of $10 shall be rounded to the next lowest multiple of $10.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(c)(3)(B)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'adjusted gross income shall be determined in the same manner as under section 219(g)(3), except that any amount included in gross income under subsection (d)(3) shall not be taken into account',
    }, {
      kind: 'irsNotice',
      citation: 'Notice 2025-67, Roth IRA adjusted gross income limitations',
      url: 'https://www.irs.gov/pub/irs-drop/n-25-67.pdf',
      quotedText:
        'The AGI limitation under section 408A(c)(3)(B)(ii)(I) for determining the maximum Roth IRA contribution for married taxpayers filing a joint return or for taxpayers filing as a qualifying widow(er) is increased from $236,000 to $242,000. The AGI limitation under section 408A(c)(3)(B)(ii)(II) for all other taxpayers (other than married taxpayers filing separate returns) is increased from $150,000 to $153,000.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/projection/rothIraIncomeLimit.ts',
      'packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#rothAccountSchema',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/projection/rothIraIncomeLimit.ts#rothIraIncomeLimitYear',
      'packages/engine/src/projection/rothIraIncomeLimit.ts#rothIraPhasedOutLimit',
      'packages/engine/src/projection/rothIraIncomeLimit.ts#rothIraMinimumBaseForLimit',
      'packages/engine/src/projection/internal/annualContributionsAndEmployerMatch.ts#annualContributionsAndEmployerMatch',
    ],
  },

  'irc-408A-d-2-roth-qualified-distribution': {
    title: 'Roth qualified distribution and the five-taxable-year period',
    statement:
      'A Roth distribution escapes gross income only if it is qualified, and that takes two things at once: one of the events in 408A(d)(2)(A), which are attaining age 59.5, death, disability, and a qualified special purpose distribution, and a distribution made after the 5-taxable year period beginning with the first taxable year for which the individual made any Roth IRA contribution, one period per owner for all Roth IRAs (Treas. Reg. 1.408A-6 A-2). Failing it taxes only earnings, since contributions and conversions come out first (408A(d)(4)(B); A-4, A-8), and at 59.5 or later adds no 72(t) tax. splitRothWithdrawal tests the age event as attained age 60 (ROTH_QUALIFIED_AGE) and the period from the owner Roth IRA pool\'s fiveYearPeriodStartYear. The plan does not collect the first year, so the engine knows the period only in two cases: when a person\'s Roth IRAs hold nothing at the start, simulatePlan seeds the period as not started and the plan\'s own first contribution or conversion starts it (startRothFiveYearPeriod); and when a surviving spouse treats a late spouse\'s Roth IRA as her own, the earlier of the two first years carries over (A-7(b), rothFiveYearPeriodAfterTreatAsOwn). A Roth IRA that holds money at the start is presumed past its period. Restated 2026-09-27 (decision D-APPROX-FACTS): until then no period was modeled.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'Two independent errors remain, and this record states both because neither covers the other. First, the plan does not collect the year each person first put money into any Roth IRA, so the five year period is presumed, and the presumption errs both ways. A Roth IRA that holds money when the plan starts is presumed past its period: for one first funded less than five years before the start, earnings withdrawn at 60 or older after every contribution and conversion dollar has come out are shown tax free where the statute makes them ordinary income, which under-taxes. A person whose Roth IRAs hold nothing at the start is presumed never to have had one, so the plan\'s own first contribution or conversion starts the period: for someone who funded a Roth IRA before and later emptied or closed it, the true period began earlier, and earnings the statute treats as qualified are taxed, which over-taxes. Second, the attained-age-60 test is the same annual proxy registered for the traditional path as irc-72-t-2-A-i-age-59-half-annual-proxy, appearing here as ROTH_QUALIFIED_AGE, and because attained age is the calendar-year age it runs both ways by up to about six months depending on the birth month rather than in a single direction. The death, disability and special purpose events are not modeled for Roth IRAs. Designated Roth accounts in employer plans are held to the attained-age test with no five-year period at all, since their pools carry no fiveYearPeriodStartYear, and to the same order: the missing per-plan period of 26 U.S.C. 402A(d)(2)(B) is registered as irc-402A-d-2-designated-roth-five-year-period, and a nonqualified distribution from one, which the statute splits pro rata between contributions and earnings (Treas. Reg. 1.402A-1 A-3), comes out contributions first. Two further limits are stated here until each has its own record. Conversion principal already in a Roth IRA when the plan starts has no conversion layer: it is treated as contributions when it is included in the contribution basis, and as earnings when it is left out of an entered basis. And a rollover from a designated Roth account into a Roth IRA, which also starts the period (Treas. Reg. 1.408A-10 A-4(a)), is not modeled. Nothing from this path is filing-grade on the taxability of Roth earnings.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(2)(A)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'The term “qualified distribution” means any payment or distribution— (i) made on or after the date on which the individual attains age 59½, (ii) made to a beneficiary (or to the estate of the individual) on or after the death of the individual, (iii) attributable to the individual’s being disabled (within the meaning of section 72(m)(7)), or (iv) which is a qualified special purpose distribution.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(2)(B)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'A payment or distribution from a Roth IRA shall not be treated as a qualified distribution under subparagraph (A) if such payment or distribution is made within the 5-taxable year period beginning with the first taxable year for which the individual made a contribution to a Roth IRA (or such individual’s spouse, or employer in the case of a simple retirement account (as defined in section 408(p)) or simplified employee pension (as defined in section 408(k)), made a contribution to a Roth IRA) established for such individual.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(1)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText: 'Any qualified distribution from a Roth IRA shall not be includible in gross income.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-6 A-2',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-6',
      quotedText:
        "A-2. The 5-taxable-year period described in A-1 of this section begins on the first day of the individual's taxable year for which the first regular contribution is made to any Roth IRA of the individual or, if earlier, the first day of the individual's taxable year in which the first conversion contribution is made to any Roth IRA of the individual.",
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-6 A-2',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-6',
      quotedText:
        'Thus, each Roth IRA owner has only one 5-taxable-year period described in A-1 of this section for all the Roth IRAs of which he or she is the owner.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-6 A-4',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-6',
      quotedText:
        "is includible in the owner's gross income to the extent that the amount of the distribution, when added to the amount of all prior distributions from the owner's Roth IRAs (whether or not they were qualified distributions) and reduced by the amount of those prior distributions previously includible in gross income, exceeds the owner's contributions to all his or her Roth IRAs.",
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-6 A-5(b)',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-6',
      quotedText: 'The exceptions under section 72(t) also apply to such a distribution.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-6 A-7(b)',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-6',
      quotedText:
        "However, if a surviving spouse treats the Roth IRA as his or her own, the 5-taxable-year period with respect to any of the surviving spouse's Roth IRAs (including the one that the surviving spouse treats as his or her own) ends at the earlier of the end of either the 5-taxable-year period for the decedent or the 5-taxable-year period applicable to the spouse's own Roth IRAs.",
    }, {
      kind: 'statute',
      citation: 'IRC 402A(d)(2)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'A payment or distribution from a designated Roth account shall not be treated as a qualified distribution if such payment or distribution is made within the 5-taxable-year period beginning with the earlier of- (i) the first taxable year for which the individual made a designated Roth contribution to any designated Roth account established for such individual under the same applicable retirement plan, or',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.402A-1 A-4(b)',
      url: 'https://www.ecfr.gov/current/title-26/section-1.402A-1',
      quotedText:
        "Generally, an employee's 5-taxable-year period of participation is determined separately for each plan (within the meaning of section 414(l)) in which the employee participates.",
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/strategies/rothBasis.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/projection/internal/annualContributionReconciliationPhase.ts',
      'packages/engine/src/projection/internal/annualAggregateRothConversionPhase.ts',
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/strategies/rothBasis.ts#ROTH_QUALIFIED_AGE',
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
      'packages/engine/src/strategies/rothBasis.ts#startRothFiveYearPeriod',
      'packages/engine/src/strategies/rothBasis.ts#rothFiveYearPeriodAfterTreatAsOwn',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/projection/internal/annualContributionReconciliationPhase.ts#annualContributionReconciliationPhase',
      'packages/engine/src/projection/internal/annualAggregateRothConversionPhase.ts#annualAggregateRothConversionPhase',
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts#annualForcedDistributionQcdAndRetirementActionsPhase',
    ],
  },

  'irc-402A-d-2-designated-roth-five-year-period': {
    title: 'The five-taxable-year period of a designated Roth account is not modeled',
    statement:
      'A distribution from a designated Roth account in an employer plan is qualified, and so not included in gross income, only if it is made on or after one of the events in 408A(d)(2)(A) other than a qualified special purpose distribution, which are attaining age 59.5, death and disability, and after the 5-taxable-year period beginning with the first taxable year for which the individual made a designated Roth contribution under the same plan, or under an earlier plan whose designated Roth account was rolled into it (26 U.S.C. 402A(d)(1), (d)(2); Treas. Reg. 1.402A-1 A-4(a)). The engine gives a designated Roth account no five-year period: simulatePlan seeds the period only on the Roth IRA pool of each person, and the treat-as-own handoff of a surviving spouse carries the first year of the late spouse only onto a Roth IRA pool (isRothIraPoolKey), so a designated Roth pool carries no fiveYearPeriodStartYear and splitRothWithdrawal treats a distribution from it at attained age 60 or later as qualified, whether the account holds money when the plan starts or starts empty and is funded by the plan.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale:
      'The plan does not collect the year each person first made a designated Roth contribution under each employer plan, so the period cannot be placed for an account that holds money at the start, and the engine does not start one when the plan funds an empty designated Roth account either, as it does for a Roth IRA. The error runs one way. The period can only make a distribution nonqualified, so leaving it out can only leave out income the statute taxes: earnings withdrawn at 60 or older inside the period are shown tax free where the statute includes them in income. Before the age event the distribution is nonqualified whatever the period, so the period changes nothing there (the engine tests 59.5 as attained age 60, registered as irc-72-t-2-A-i-age-59-half-annual-proxy). A nonqualified distribution from a designated Roth account is taxed pro rata between contributions and earnings (Treas. Reg. 1.402A-1 A-3), where the engine takes contributions first; that separate limit is stated on irc-408A-d-2-roth-qualified-distribution. Nothing from this path is filing-grade on the taxability of designated Roth earnings.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 402A(d)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText: 'Any qualified distribution from a designated Roth account shall not be includible in gross income.',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(d)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'The term "qualified distribution" has the meaning given such term by section 408A(d)(2)(A) (without regard to clause (iv) thereof).',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(d)(2)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'A payment or distribution from a designated Roth account shall not be treated as a qualified distribution if such payment or distribution is made within the 5-taxable-year period beginning with the earlier of- (i) the first taxable year for which the individual made a designated Roth contribution to any designated Roth account established for such individual under the same applicable retirement plan, or (ii) if a rollover contribution was made to such designated Roth account from a designated Roth account previously established for such individual under another applicable retirement plan, the first taxable year for which the individual made a designated Roth contribution to such previously established account.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.402A-1 A-4(a)',
      url: 'https://www.ecfr.gov/current/title-26/section-1.402A-1',
      quotedText:
        'The 5-taxable-year period of participation described in A-2 of this section for a plan is the period of 5 consecutive taxable years that begins with the first day of the first taxable year in which the employee makes a designated Roth contribution to any designated Roth account established for the employee under the same plan and ends when 5 consecutive taxable years have been completed.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: [
      'packages/engine/src/strategies/rothBasis.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/projection/internal/annualRothBasisPoolKey.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/projection/internal/annualRothBasisPoolKey.ts#isRothIraPoolKey',
    ],
  },

  'irc-408A-d-3-F-roth-conversion-recapture': {
    title: 'Five-year recapture on a conversion layer tapped early',
    statement:
      'Where a portion of a Roth distribution is properly allocable to a conversion and the distribution falls within the 5-taxable year period beginning with the taxable year of that conversion, section 72(t) applies as if that portion were includible in gross income, even though the conversion itself was not a taxable distribution and the portion is not taxed again. The recapture reaches only so much of the conversion as was includible in income at the time, so converted nondeductible basis recaptures nothing.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Each conversion runs its own clock, because 408A(d)(3)(F)(i)(II) begins the period with the taxable year of that contribution and not with the year the Roth was opened. That is why the layers are held separately and drawn oldest first, and it is why this record is distinct from the account-level five-year period in irc-408A-d-2-roth-qualified-distribution: one decides whether earnings are taxable, this one decides whether already-taxed conversion principal carries the additional tax. Two things about the surrounding code so this is not read as broader than it is. The period is counted in calendar years, which is exact for the calendar-year taxpayers the engine models and would not be for a fiscal-year taxpayer it does not. And the recapture lifts through the 72(t) exceptions themselves, so the 59.5 boundary applies to it; the engine uses its attained-age-60 proxy for that boundary, recorded under irc-408A-d-2-roth-qualified-distribution.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(F)(i)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'If— (I) any portion of a distribution from a Roth IRA is properly allocable to a qualified rollover contribution described in this paragraph; and (II) such distribution is made within the 5-taxable year period beginning with the taxable year in which such contribution was made, then section 72(t) shall be applied as if such portion were includible in gross income.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(F)(ii)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'Clause (i) shall apply only to the extent of the amount of the qualified rollover contribution includible in gross income under subparagraph (A)(i).',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(C)',
      url: 'https://www.law.cornell.edu/uscode/text/26/408A',
      quotedText:
        'The conversion of an individual retirement plan (other than a Roth IRA) to a Roth IRA shall be treated for purposes of this paragraph as a distribution to which this paragraph applies.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-03',
    implementedBy: [
      'packages/engine/src/strategies/rothBasis.ts',
      // A committed named conversion starts its own clock like any other. Its
      // layer carries the whole gross as the taxable portion, which is what
      // (F)(ii) requires of a conversion made at a zero basis numerator:
      // nothing was excluded from income, so nothing escapes the recapture.
      'packages/engine/src/projection/simulate.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/strategies/rothBasis.ts#ROTH_SEASONING_YEARS',
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
    ],
  },
  'irc-408A-d-3-A-i-zero-basis-conversion-includible': {
    title: 'A zero-basis traditional-IRA conversion is wholly includible',
    statement:
      'A Roth conversion includes in gross income what the distribution would have included absent the qualified rollover. With a proven zero annual traditional-IRA basis numerator, section 408(d)(2) returns no basis, so the conversion’s full gross is includible.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(A)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'Notwithstanding sections 402(c), 403(b)(8), 408(d)(3), and 457(e)(16), in the case of any distribution to which this paragraph applies- (i) there shall be included in gross income any amount which would be includible were it not part of a qualified rollover contribution,',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-4, A-7(a)',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-4',
      quotedText:
        'Any amount that is converted to a Roth IRA is includible in gross income as a distribution according to the rules of section 408(d)(1) and (2) for the taxable year in which the amount is distributed or transferred from the traditional IRA. Thus, any portion of the distribution or transfer that is treated as a return of basis under section 408(d)(1) and (2) is not includible in gross income as a result of the conversion.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/actions/rothConversionExecution.ts',
      'packages/engine/src/strategies/accountEligibility.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/strategies/accountEligibility.ts#resolveOwnerAggregatedIraBasis',
      'packages/engine/src/actions/rothConversionExecution.ts#executeRothConversions',
    ],
  },

  'irc-408A-d-4-B-roth-distribution-ordering': {
    title: 'Roth withdrawals consume contributions, conversions, then earnings',
    statement:
      'For a nonqualified Roth IRA distribution, regular contributions are consumed first, qualified rollover contributions are consumed next on a first-in, first-out basis, and earnings are reached last. The engine therefore spends direct contribution basis before conversion layers and conversion principal before earnings. The within-conversion allocation is registered separately because the engine currently does not consume its taxable portion first. This record covers Roth IRAs only: splitRothWithdrawal also splits withdrawals from designated Roth accounts, where section 402A and Treas. Reg. 1.402A-1 A-3 prorate a nonqualified distribution under 72(e)(8) instead; that is a stated limit of irc-408A-d-2-roth-qualified-distribution (scope restated 2026-09-27, decision D-APPROX-FACTS).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record covers Roth IRAs. The engine applies the same order to withdrawals from a designated Roth account in an employer plan, where the law instead splits a nonqualified distribution pro rata between contributions and earnings, treating the account as a separate contract; that difference is stated as a limit on the qualified distribution record (irc-408A-d-2-roth-qualified-distribution) and is not settled here.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(4)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'For purposes of applying this section and section 72 to any distribution from a Roth IRA, such distribution shall be treated as made- (i) from contributions to the extent that the amount of such distribution, when added to all previous distributions from the Roth IRA, does not exceed the aggregate contributions to the Roth IRA; and (ii) from such contributions in the following order: (I) Contributions other than qualified rollover contributions to which paragraph (3) applies. (II) Qualified rollover contributions to which paragraph (3) applies on a first-in, first-out basis.',
    }, {
      kind: 'irsPublication',
      citation: 'IRS Publication 590-B (2025), Ordering Rules for Distributions',
      url: 'https://www.irs.gov/publications/p590b',
      quotedText:
        'Order the distributions as follows. Regular contributions. Conversion and rollover contributions, on a first-in, first-out basis (generally, total conversions and rollovers from the earliest year first). … Earnings on contributions.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.402A-1 A-3',
      url: 'https://www.ecfr.gov/current/title-26/section-1.402A-1',
      quotedText:
        'the portion of any distribution that is includible in gross income as an amount allocable to income on the contract and the portion not includible in gross income as an amount allocable to investment in the contract is determined under section 72(e)(8), treating the designated Roth account as a separate contract.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-27',
    implementedBy: ['packages/engine/src/strategies/rothBasis.ts'],
    implementedByFunctions: [
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
    ],
  },

  'irc-408A-d-4-B-converted-layer-taxable-portion-first': {
    title: 'A converted Roth layer must consume its taxable portion first',
    statement:
      'Within a qualified rollover contribution, a Roth distribution must be allocated first to the portion included in gross income at conversion. For an unseasoned conversion, that portion is subject to section 72(t) as if currently includible, and section 72(t) imposes its additional tax on the includible portion. The engine instead prorates taxable principal across each partial withdrawal. Thus, from a 10,000 conversion with 4,000 taxable principal, a 4,000 early withdrawal produces 160 of additional tax rather than the statutory 400, understating tax.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale:
      'Known defect, registered without changing the calculation. `splitRothWithdrawal` computes each partial taxable take as take × taxableAmount / layer.amount, so it leaves 2,400 taxable principal after a 4,000 withdrawal from the 10,000/4,000 layer. Section 408A(d)(4)(B) instead allocates that withdrawal entirely to the taxable portion first. The 240 of additional tax that reading would have imposed is deferred only if the remaining taxable principal is tapped while still unseasoned and pre-59½; otherwise it is permanently omitted. The same pro-rata take lives in `applyConversionPrincipalDebt` and `assumedSeedConsequentialSpill` in this file; a fix must change those copies together. The test pins the current 160 produced value until a separately authorized implementation fix changes it.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(4)(B)(ii)(II), final sentence',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'Any distribution allocated to a qualified rollover contribution under clause (ii)(II) shall be allocated first to the portion of such contribution required to be included in gross income.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(F)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'If- (I) any portion of a distribution from a Roth IRA is properly allocable to a qualified rollover contribution described in this paragraph; and (II) such distribution is made within the 5-taxable year period beginning with the taxable year in which such contribution was made, then section 72(t) shall be applied as if such portion were includible in gross income.',
    }, {
      kind: 'statute',
      citation: 'IRC 72(t)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section72&num=0&edition=prelim',
      quotedText:
        'If any taxpayer receives any amount from a qualified retirement plan (as defined in section 4974(c)), the taxpayer\'s tax under this chapter for the taxable year in which such amount is received shall be increased by an amount equal to 10 percent of the portion of such amount which is includible in gross income.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-25',
    implementedBy: ['packages/engine/src/strategies/rothBasis.ts'],
    implementedByFunctions: [
      'packages/engine/src/strategies/rothBasis.ts#applyConversionPrincipalDebt',
      'packages/engine/src/strategies/rothBasis.ts#assumedSeedConsequentialSpill',
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
    ],
  },

  'irc-408A-d-4-B-same-year-conversion-aggregation': {
    title: 'Same-year Roth conversions are ordered in aggregate, taxable portion first',
    statement:
      'Within a single conversion year, Publication 590-B orders that year’s conversions and rollovers in aggregate and allocates the year’s taxable portion before its nontaxable portion. The engine instead pushes one conversion layer per named action and consumes layers in array order, so a same-year nontaxable layer can be consumed before a same-year taxable layer and understate section 72(t) on an early withdrawal.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale:
      'Known defect, registered without changing the calculation. Pub 590-B’s year-aggregate reading takes the year’s taxable conversion principal before any nontaxable principal from that year. The engine records one layer per named conversion action (projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts) and `splitRothWithdrawal` walks those layers in array order, so a nontaxable 2024 layer ahead of a taxable 2024 layer can be fully consumed first. In the test (two same-year $5,000 layers with the nontaxable one first, then a $5,000 draw at age 50), year-aggregate taxable-first yields $500 of additional tax; array order yields $0. The per-contribution FIFO record cannot carry this gap because both layers share a year.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(4)(B)(ii)(II)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        '(II) Qualified rollover contributions to which paragraph (3) applies on a first-in, first-out basis. Any distribution allocated to a qualified rollover contribution under clause (ii)(II) shall be allocated first to the portion of such contribution required to be included in gross income.',
    }, {
      kind: 'irsPublication',
      citation: 'IRS Publication 590-B (2025), Ordering Rules for Distributions',
      url: 'https://www.irs.gov/publications/p590b',
      quotedText:
        'Order the distributions as follows. Regular contributions. Conversion and rollover contributions, on a first-in, first-out basis (generally, total conversions and rollovers from the earliest year first). … Taxable portion (the amount required to be included in gross income because of the conversion or rollover) first. Nontaxable portion. Earnings on contributions.',
    }, {
      kind: 'irsPublication',
      citation: 'IRS Publication 590-B (2025), Aggregation rules',
      url: 'https://www.irs.gov/publications/p590b',
      quotedText:
        'Add together all conversion and rollover contributions made during the year.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/strategies/rothBasis.ts',
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts#annualForcedDistributionQcdAndRetirementActionsPhase',
      'packages/engine/src/strategies/rothBasis.ts#splitRothWithdrawal',
    ],
  },
  'irc-408A-d-3-B-conversion-destination-must-be-a-roth-ira': {
    title: 'A conversion must land in a Roth IRA, never a designated Roth account',
    statement:
      'The paragraph that makes a conversion taxable is 408A(d)(3), and (B) applies it only to a distribution which is contributed to a Roth IRA maintained for the benefit of such individual; (C) then treats the conversion of an individual retirement plan other than a Roth IRA to a Roth IRA as a distribution to which the paragraph applies, and (A)(i) is what includes the amount in gross income. A Roth IRA is an individual retirement plan designated as a Roth IRA at the time the plan is established. A designated Roth account is a different thing: it is a separate account the employer’s applicable retirement plan establishes for that employee’s designated Roth contributions and the earnings on them. Treas. Reg. 1.408A-4 A-1(b) names the three methods by which an amount can be converted, and each of the three ends in a Roth IRA. The only route by which a designated Roth account takes a taxable rollover is 402A(c)(4), and (B) confines that route to a distribution from the same plan which maintains the account, so a distribution out of an IRA cannot reach one; 408A(c)(5)(A) closes the same question from the receiving side, admitting nothing into a Roth IRA that is not a qualified rollover contribution. The aggregate drain also takes employer traditional balances, for which the 402A(c)(4) in-plan route does exist in law -- but only into the designated Roth account maintained under the same plan, an identity the Plan schema cannot establish, so the destination policy is one rule for every source. The projection reads the vehicle and not only the type: the aggregate destination search keeps each owner’s first account of kind ira in Plan order, so an employer designated Roth account is never credited, and an owner who holds no Roth IRA -- including one whose only Roth is a designated Roth account -- has their slice trimmed and is named in a warning saying the conversion can land only in that person’s own Roth IRA and that opening one would let the share convert. The caller-supplied destination on the named-action path is refused separately, by the conversion-employer-destination-unsupported eligibility reason.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Two choices sit under this record and only one of them is the engine’s. WHICH of an owner’s several Roth IRAs receives the dollars remains a convention: the first in Plan order, arbitrary between two accounts of the same kind, exactly as the sibling record irc-408-d-3-A-i-conversion-benefits-the-distributee already states. WHETHER an employer designated Roth account may receive them is not a convention at all, because 402A(c)(4)(B) settles it. Where the engine did have to choose is what to do for an owner who holds both kinds with the designated Roth account earlier in Plan order, and it passes over that account rather than refusing the slice. Plan order is insertion order and nothing else in this codebase reads it as a preference, so refusing would let array position decide a five-figure answer: a household holding a Roth 401(k) at index 1 and a Roth IRA at index 3 would convert nothing, while the same household with the two swapped converted in full. Trimming is kept for the owner who genuinely has no lawful destination, and that owner is named. A second reason keeps designated Roth accounts out of the candidate set entirely: a pre-tax employer balance CAN reach a designated Roth account under 402A(c)(4), but only the one maintained under the same plan, and the Plan schema carries no plan-identity link between an employer traditional account and an employer Roth account (kind ira against kind employer is the whole discriminant), so the engine cannot establish "such plan" from its data even where the route exists. A Roth IRA is the only destination whose lawfulness this engine can verify. Reading the vehicle also files the conversion layer in the right basis pool: rothPoolKey aggregates an owner’s Roth IRAs under one key and gives each employer Roth account its own, so a layer credited to the wrong account would carry its 408A(d)(3)(F) five-year clock into a pool that later Roth withdrawals never read. What this record does NOT reach is whether the source balance was distributable in the first place; that is registered separately as irc-401-k-2-B-i-employer-plan-conversion-source-not-gated-by-distributability.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(A), complete',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapD-partI-subpartA-sec408A.htm',
      quotedText:
        'Notwithstanding sections 402(c), 403(b)(8), 408(d)(3), and 457(e)(16), in the case of any distribution to which this paragraph applies— (i) there shall be included in gross income any amount which would be includible were it not part of a qualified rollover contribution, (ii) section 72(t) shall not apply, and (iii) unless the taxpayer elects not to have this clause apply, any amount required to be included in gross income for any taxable year beginning in 2010 by reason of this paragraph shall be so included ratably over the 2-taxable-year period beginning with the first taxable year beginning in 2011. Any election under clause (iii) for any distributions during a taxable year may not be changed after the due date for such taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(B), complete',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapD-partI-subpartA-sec408A.htm',
      quotedText:
        'This paragraph shall apply to a distribution from an eligible retirement plan (as defined by section 402(c)(8)(B)) maintained for the benefit of an individual which is contributed to a Roth IRA maintained for the benefit of such individual in a qualified rollover contribution. This paragraph shall not apply to a distribution which is a qualified rollover contribution from a Roth IRA or a qualified rollover contribution from a designated Roth account which is a rollover contribution described in section 402A(c)(3)(A).',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(d)(3)(C)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapD-partI-subpartA-sec408A.htm',
      quotedText:
        'The conversion of an individual retirement plan (other than a Roth IRA) to a Roth IRA shall be treated for purposes of this paragraph as a distribution to which this paragraph applies.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(b)',
      url: 'https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleA-chap1-subchapD-partI-subpartA-sec408A.htm',
      quotedText:
        'For purposes of this title, the term "Roth IRA" means an individual retirement plan (as defined in section 7701(a)(37)) which is designated (in such manner as the Secretary may prescribe) at the time of establishment of the plan as a Roth IRA. Such designation shall be made in such manner as the Secretary may prescribe.',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(b)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'A program shall not be treated as a qualified Roth contribution program unless the applicable retirement plan- (A) establishes separate accounts ("designated Roth accounts") for the designated Roth contributions of each employee and any earnings properly allocable to the contributions, and (B) maintains separate recordkeeping with respect to each account.',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(c)(4)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'In the case of an applicable retirement plan which includes a qualified Roth contribution program, this paragraph shall apply to a distribution from such plan other than from a designated Roth account which is contributed in a qualified rollover contribution (within the meaning of section 408A(e)) to the designated Roth account maintained under such plan for the benefit of the individual to whom the distribution is made.',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.408A-4, A-1(b), complete',
      url: 'https://www.ecfr.gov/current/title-26/section-1.408A-4',
      quotedText:
        'An amount can be converted by any of three methods— (1) An amount distributed from a traditional IRA is contributed (rolled over) to a Roth IRA within the 60-day period described in section 408(d)(3)(A)(i); (2) An amount in a traditional IRA is transferred in a trustee-to-trustee transfer from the trustee of the traditional IRA to the trustee of the Roth IRA; or (3) An amount in a traditional IRA is transferred to a Roth IRA maintained by the same trustee. For purposes of sections 408 and 408A, redesignating a traditional IRA as a Roth IRA is treated as a transfer of the entire account balance from a traditional IRA to a Roth IRA.',
    }, {
      kind: 'statute',
      citation: 'IRC 408A(c)(5)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim',
      quotedText:
        'No rollover contribution may be made to a Roth IRA unless it is a qualified rollover contribution.',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(c)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'A rollover contribution of any payment or distribution from a designated Roth account which is otherwise allowable under this chapter may be made only if the contribution is to- (i) another designated Roth account of the individual from whose account the payment or distribution was made, or (ii) a Roth IRA of such individual.',
    }, {
      kind: 'irsNotice',
      citation: 'Notice 2010-84, A-1',
      url: 'https://www.irs.gov/irb/2010-51_IRB',
      quotedText:
        'An “in-plan Roth rollover” is a distribution from an individual’s plan account, other than a designated Roth account, that is rolled over to the individual’s designated Roth account in the same plan, pursuant to new § 402A(c)(4) of the Code.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/actions/aggregateRothConversionOwnerAllocation.ts',
      'packages/engine/src/projection/internal/annualAggregateRothConversionPlan.ts',
      'packages/engine/src/projection/simulate.ts',
      'packages/engine/src/strategies/accountEligibility.ts',
      'packages/engine/src/actions/retirementActionCandidateIdentityAllocator.ts',
      'packages/engine/src/actions/ownedNonRothIraAnnualPhysicalTransaction.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/aggregateRothConversionOwnerAllocation.ts#allocateAggregateRothConversionByOwner',
      'packages/engine/src/projection/internal/annualAggregateRothConversionPlan.ts#annualAggregateRothConversionPlan',
      'packages/engine/src/projection/simulate.ts#simulatePlan',
      'packages/engine/src/strategies/accountEligibility.ts#evaluateRetirementActionEligibility',
      'packages/engine/src/actions/retirementActionCandidateIdentityAllocator.ts#conversionDestinationIssue',
      'packages/engine/src/actions/ownedNonRothIraAnnualPhysicalTransaction.ts#preparePlanOwnedNonRothIraAnnualPhysicalTransaction',
    ],
  },

  'irc-402A-c-4-E-in-plan-roth-transfer-not-modeled': {
    title: 'Optional in-plan transfer of otherwise nondistributable amounts is not modeled',
    statement:
      'Section 402A(c)(4)(E) permits, but does not require, an applicable retirement plan with a qualified Roth contribution program to let an individual elect a transfer of an amount not otherwise distributable under the plan to that individual\'s designated Roth account. The transfer is treated as a distribution to which section 402A(c)(4) applies and as contributed in a qualified rollover contribution. Notice 2013-74 confirms that the transferred amount and its applicable earnings retain the distribution restrictions that applied before the in-plan Roth rollover. The Plan cannot express the plan\'s optional feature, the source amount\'s pre-transfer distribution restriction, or an identity linking the employer traditional and designated Roth accounts to one plan, and the retirement-action contract has no in-plan-Roth-transfer vocabulary. No accepted engine input therefore reaches this rule.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'the plan\'s optional qualified-Roth-contribution-program feature',
      'the source amount\'s pre-transfer distribution restriction',
      'an identity linking traditionalAccountSchema and rothAccountSchema entries to one employer plan',
      'in-plan-Roth-transfer vocabulary in persistedRetirementActionRequestSchema',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This is a schema boundary, not a conversion result. traditionalAccountSchema and rothAccountSchema record only an employer account kind and an optional plan class; neither records a particular employer-plan identity, an in-plan-Roth feature election, or the restriction carried by a transferred amount. retirementActionRequestSchema and the separately persisted request union have no in-plan transfer arm. The plan-model tests (model/plan.test.ts) and the action-contract tests (actions/contract.test.ts) check that the plan and action vocabulary has none of these; the Roth-conversion execution tests (actions/rothConversionExecution.test.ts) separately check that named Roth conversions refuse an employer designated Roth destination.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 402A(c)(4)(E)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'the plan may allow an individual to elect to have the plan transfer any amount not otherwise distributable under the plan to a designated Roth account maintained for the benefit of the individual,',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(c)(4)(E)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'such transfer shall be treated as a distribution to which this paragraph applies which was contributed in a qualified rollover contribution (within the meaning of section 408A(e)) to such account, and',
    }, {
      kind: 'irsNotice',
      citation: 'IRS Notice 2013-74, Q&A-3',
      url: 'https://www.irs.gov/pub/irs-drop/n-13-74.pdf',
      quotedText:
        'Yes. If an amount is rolled over to a designated Roth account pursuant to § 402A(c)(4)(E), then, notwithstanding Revenue Ruling 2004-12, the amount rolled over and applicable earnings remain subject to the distribution restrictions that were applicable to the amount before the in-plan Roth rollover.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-26',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/actions/contract.ts',
      'packages/engine/src/strategies/accountEligibility.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/contract.ts#persistedRetirementActionRequestSchema',
      'packages/engine/src/model/plan.ts#rothAccountSchema',
      'packages/engine/src/model/plan.ts#traditionalAccountSchema',
      'packages/engine/src/strategies/accountEligibility.ts#evaluateConversion',
    ],
  },

  'irc-402A-e-1-A-plesa-optional-designated-roth-subaccount': {
    title: 'A PLESA is an optional designated-Roth subaccount of an employer plan',
    statement:
      'An applicable retirement plan may include a pension-linked emergency savings account (PLESA), which section 402A(e) generally treats as a designated Roth account. RetireGolden does not model a PLESA subaccount, its separate contribution and earnings records, or a plan feature election, so no accepted plan input reaches this rule.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a PLESA subaccount on rothAccountSchema or traditionalAccountSchema',
      'the PLESA\'s separate contribution and earnings records',
      'the sponsor\'s plan-feature election to offer one',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This is a schema refusal, not a zero-dollar result: traditionalAccountSchema and rothAccountSchema have no PLESA subaccount, separate earnings, or plan-feature fields, and the retirement-action unions have no PLESA arm. The absent account vocabulary is pinned in the plan-model tests (model/plan.test.ts) and the absent action vocabulary in the action-contract tests (actions/contract.test.ts). The enacting provision is SECURE 2.0 section 127(e)(1), not section 115.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 402A(e)(1)(A)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'An applicable retirement plan- (A) may- (i) include a pension-linked emergency savings account established pursuant to section 801 of the Employee Retirement Income Security Act of 1974, which, except as otherwise provided in this subsection, shall be treated for purposes of this title as a designated Roth account, and',
    }, {
      kind: 'legislativeHistory',
      citation: 'P.L. 117-328, division T, title I, section 127(e)(1)',
      url: 'https://www.govinfo.gov/content/pkg/PLAW-117publ328/pdf/PLAW-117publ328.pdf',
      quotedText:
        'Section 402A is amended by redesignating subsection (e) as subsection (f) and by inserting after subsection (d) the following new subsection: ‘‘(e) PENSION-LINKED EMERGENCY SAVINGS ACCOUNTS.— …',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-30',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/actions/contract.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/contract.ts#persistedRetirementActionRequestSchema',
      'packages/engine/src/model/plan.ts#rothAccountSchema',
      'packages/engine/src/model/plan.ts#traditionalAccountSchema',
    ],
  },

  'irc-402A-e-3-A-plesa-participant-contribution-cap': {
    title: 'PLESA participant contributions stop at the indexed or sponsor-set lower cap',
    statement:
      'No contribution may be accepted to a PLESA if participant contributions would exceed the lesser of the published indexed clause-(i) amount ($2,600 for 2026 under Notice 2025-67 and $2,700 for 2027 under Notice 2026-66) or the lower amount selected by the plan sponsor. RetireGolden cannot accept a PLESA contribution, balance, or sponsor cap, so it produces no cap result.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a PLESA participant contribution',
      'a PLESA balance to test the cap against',
      'the lower cap a plan sponsor may select',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The cap turns on a PLESA-only participant-contribution balance and a sponsor-selected lower cap. Neither field exists on traditionalAccountSchema or rothAccountSchema, and there is no PLESA contribution action; the plan-model tests (model/plan.test.ts) and the action-contract tests (actions/contract.test.ts) explicitly check that those fields and that action are absent. Notice 2024-22 confirms that the lower sponsor amount is an independent statutory limb, not an inferred account limit.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 402A(e)(3)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'Subject to subparagraph (B), no contribution shall be accepted to a pension-linked emergency savings account to the extent such contribution would cause the portion of the account balance attributable to participant contributions to exceed the lesser of- (i) $2,500; or (ii) an amount determined by the plan sponsor of the pension-linked emergency savings account. In the case of contributions made in taxable years beginning after December 31, 2024, the Secretary shall adjust the amount under clause (i) at the same time and in the same manner as the adjustment made under section 415(d), except that the base period shall be the calendar quarter beginning July 1, 2023. Any increase under the preceding sentence which is not a multiple of $100 shall be rounded to the next lowest multiple of $100.',
    }, {
      kind: 'irsNotice',
      citation: 'IRS Notice 2024-22, section II (Background)',
      url: 'https://www.irs.gov/pub/irs-drop/n-24-22.pdf',
      quotedText:
        'Subject to certain excess contribution rules, section 402A(e)(3)(A) provides that no contribution shall be accepted to a PLESA to the extent such contribution would cause the portion of the account balance attributable to participant contributions to exceed the lesser of (i) $2,500 or (ii) an amount determined by the plan sponsor of the PLESA.',
    }, {
      kind: 'irsNotice',
      citation: 'IRS Notice 2025-67',
      url: 'https://www.irs.gov/pub/irs-drop/n-25-67.pdf',
      quotedText:
        'Cost-of-Living Adjusted Limitations for 2026 ... The limitation under section 402A(e)(3)(A)(i) concerning pension-linked emergency savings accounts that may be included in certain types of defined contribution plans is increased from $2,500 to $2,600.',
    }, {
      kind: 'irsNotice',
      citation: 'IRS Notice 2026-66',
      url: 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf',
      quotedText:
        'Cost-of-Living Adjusted Limitations for 2027 ... The limitation under section 402A(e)(3)(A)(i) concerning pension-linked emergency savings accounts that may be included in certain types of defined contribution plans is increased from $2,600 to $2,700.',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-30',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/actions/contract.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/contract.ts#persistedRetirementActionRequestSchema',
      'packages/engine/src/model/plan.ts#rothAccountSchema',
      'packages/engine/src/model/plan.ts#traditionalAccountSchema',
    ],
  },

  'irc-402A-e-7-B-i-plesa-distribution-qualified-roth-treatment': {
    title: 'A PLESA distribution receives designated-Roth qualified-distribution treatment',
    statement:
      'A PLESA distribution made under section 402A(e)(7)(A) is treated as a qualified distribution for section 402A(d), whose qualified designated-Roth distributions are not includible in gross income. RetireGolden has no PLESA earnings ledger or distribution path, so it cannot apply that treatment.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a PLESA earnings ledger',
      'a PLESA distribution action in persistedRetirementActionRequestSchema',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This rule requires the PLESA source, separately allocated earnings, and a PLESA withdrawal. The plan schema has none of those fields, and the action contract has no PLESA distribution kind; their absences are the schema and vocabulary checks in the plan-model tests (model/plan.test.ts) and the action-contract tests (actions/contract.test.ts).',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 402A(e)(7)(B)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'Any distribution from a pension-linked emergency savings account in accordance with subparagraph (A)- (i) shall be treated as a qualified distribution for purposes of subsection (d), and',
    }, {
      kind: 'statute',
      citation: 'IRC 402A(d)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim',
      quotedText:
        'Any qualified distribution from a designated Roth account shall not be includible in gross income.',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-30',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/actions/contract.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/contract.ts#persistedRetirementActionRequestSchema',
      'packages/engine/src/model/plan.ts#rothAccountSchema',
      'packages/engine/src/model/plan.ts#traditionalAccountSchema',
    ],
  },
} satisfies Record<string, TaxRuleRecord>
