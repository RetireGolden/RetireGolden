/**
 * State records for the Northeast: CT, ME, MA, NH, NJ, NY, PA, RI, VT.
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
export const northeastStateRecords = {
  'pa-pit-retirement-benefits-not-compensation': {
    title: 'Pennsylvania does not tax a retired employee’s plan distributions',
    statement:
      'A distribution from an old age or retirement benefit plan — the regulation names IRAs, SEPs, Keoghs and federally qualified employer plans — is outside Pennsylvania compensation when it is made upon or after the recipient\'s retirement from service after reaching a specific age or after a stated period of employment. The test is the PLAN\'s age or service condition, not any single age fixed by Pennsylvania law. Approximated: the pack encodes it as `{ kind: \'full\', minAge: 60 }`, a flat age test, which is why a Pennsylvania retiree pays no state tax on retirement income here at all. A traditional IRA converted in full to a Roth IRA is not taxed at any age, registered at pa-40-roth-ira-conversion-not-taxable.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale: null,
    jurisdiction: 'state:PA',
    authority: [{
      kind: 'regulation',
      citation: '61 Pa. Code 101.6(c)(8)(iii)(A)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter101/s101.6.html',
      quotedText:
        'Amounts distributed to an individual from a plan shall be included in income to the extent that contributions were not previously included in this income except for either of the following: (I) Distributions made upon or after his retirement from service after reaching a specific age or after a stated period of employment. (II) Distributions transferred into another plan, where the transferred amounts are not included in income for Federal income tax purposes.',
    }, {
      kind: 'regulation',
      citation: '61 Pa. Code 101.6(c)(8)(i)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter101/s101.6.html',
      quotedText:
        'Scope. For the purpose of this section, the term plan includes Individual Retirement plans (IRA), Simplified Employee Pension Plans (SEP), Keogh plans, Federally qualified employe pension plans and similar old age or retirement benefit plans.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'pa-pit-no-capital-loss-carryforward': {
    title: 'A Pennsylvania capital loss is recognized only in its own year',
    statement:
      'Pennsylvania taxes the net of a year\'s own gains and losses on the disposition of property, and a loss is recognized only in the taxable year in which the transaction giving rise to it is closed and completed. A loss therefore has nowhere to go once its year ends: it neither carries back nor carries forward, and a prior-year federal carryforward cannot reduce a Pennsylvania gain. This is the sole consumer of `capitalLossCarryforwardConformity: \'currentYearOnly\'`, which makes the state base read `realizedCapitalGainsBeforeCarryforward` instead of the carryforward-netted `capitalGains` the federal ledger produces.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:PA',
    authority: [{
      kind: 'regulation',
      citation: '61 Pa. Code 103.13(a)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter103/s103.13.html',
      quotedText:
        'Gain or loss. A gain on the disposition of property is recognized in the taxable year in which the amount realized from the conversion of the property into cash or other property exceeds the adjusted basis of the property. A loss is recognized only with respect to transactions entered into for gain, profit or income and only in the taxable year in which the transaction, in respect to which loss is claimed, is closed and completed by an identifiable event which fixes the amount of the loss so there is no possibility of eventual recoupment.',
    }, {
      kind: 'regulation',
      citation: '61 Pa. Code 103.13(e)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter103/s103.13.html',
      quotedText:
        'Gain or loss on property acquired on or after June 1, 1971. The amount subject to tax shall be the net gains or net income less net losses derived from the sale, exchange or other disposition of property … real or personal, tangible or intangible … to the extent that the value of that which is received or receivable is greater than or, in the case of a loss, less than the basis of the taxpayer.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'pa-pit-social-security-not-compensation': {
    title: 'Pennsylvania never taxes Social Security as compensation',
    statement:
      'Pennsylvania\'s Personal Income Tax Guide lists Social Security payments among income items never taxable as Pennsylvania compensation. That is what `taxesSocialSecurity: false` encodes: the benefit never reaches the compensation base the flat rate applies to. This record settles only that treatment; it does not certify Pennsylvania\'s complete income taxonomy, retirement-plan eligibility, or Railroad Retirement routing from the shared `ssBenefits` input.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:PA',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Pennsylvania Department of Revenue, Personal Income Tax Guide: Gross Compensation, Income Items Never Taxable as PA Compensation',
      url: 'https://www.pa.gov/agencies/revenue/forms-and-publications/pa-personal-income-tax-guide/gross-compensation',
      quotedText:
        'Income Items Never Taxable as PA Compensation \u2026 Retirement income, such as: distributions from eligible Pennsylvania retirement plans* after retirement age; Social Security payments; railroad retirement benefits',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.PA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'me-1040me-roth-conversion-not-pension-income': {
    title: 'Maine gives no pension income deduction for a Roth conversion',
    statement:
      'Maine’s pension income deduction reaches retirement benefits a taxpayer receives. The 2025 Form 1040ME instructions say a conversion of benefits from one account to another does not qualify for it, a traditional IRA converted to a Roth IRA being their example, because the taxpayer receives no retirement or IRA benefit at the conversion. The engine leaves the conversion part of a retirement row (`rothConversionAmount`, marked on both conversion paths by projection/internal/annualStateRetirementEvents.ts#stateRetirementEventsFromAccountAmounts) out of Maine’s pension pool (tax/stateTax.ts#characterizedRetirementDelta), an in-plan Roth rollover included, since the instruction speaks of any account. Until 2026-10-06 the engine deducted a conversion like a withdrawal: $30,000 converted by a 70-year-old was deducted in full under the $49,824 maximum, understating Maine tax by the tax on $30,000. Settled for conversions; the pension deduction’s own limits stay with me-mrs-36-5122-2-m2-m3-2026-pension-deduction, and a year split between states, priced without the characterized rows, still deducts a conversion.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Maine Revenue Services, 2025 Form 1040ME instructions, Schedule 1S, pension income deduction',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/25_1040me_gen_instr_w_cover_pg.pdf',
      quotedText:
        'Note that a conversion of benefits from one account to another does not qualify for the pension income deduction. For example, a deduction may not be taken when a taxpayer converts a traditional IRA to a Roth IRA. The taxpayer, in this case, does not receive a retirement or IRA benefit at the time of conversion.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-06',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts',
      'packages/engine/src/tax/stateRetirementFacts.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.ME',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts#stateRetirementEventsFromAccountAmounts',
      'packages/engine/src/tax/stateRetirementFacts.ts#rothConversionPart',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'pa-40-roth-ira-conversion-not-taxable': {
    title: 'Pennsylvania does not tax a traditional IRA converted in full to a Roth IRA, at any age',
    statement:
      'The 2025 PA-40 instructions say no Pennsylvania tax is due on the difference between the amount distributed from a traditional IRA and the previous contributions when the entire withdrawal is rolled over trustee to trustee to a Roth IRA, or the entire amount received is invested in a Roth IRA within 60 days; federal tax withheld from the rollover must also be put into the new IRA. The rule has no age condition. The engine subtracts the conversion part of every `ira` row (`rothConversionAmount`) at any age, ahead of the age-60 retirement rule (tax/stateTax.ts#characterizedRetirementDelta); the engine converts whole amounts and pays the tax from other money, so the whole conversion reaches the Roth. Until 2026-10-06 it taxed the conversion of an owner under 60 at 3.07%, $1,228 on $40,000, and before #710 at every age. Settled for IRA conversions. Not covered: an in-plan Roth rollover from a 401(k), 403(b) or 457(b) plan, which the instructions do not address and 61 Pa. Code 101.6(c)(8)(iii)(A)(II) exempts only when not included in federal income, so the engine keeps such a row under the age-60 rule and whether Pennsylvania taxes it is not determined; and a year split between states, priced without the characterized rows, which still taxes a conversion under 60.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:PA',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Pennsylvania Department of Revenue, 2025 PA-40 instructions, Roth IRA Rollover',
      url: 'https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforindividuals/pit/documents/2025/2025_pa-40in.pdf',
      quotedText:
        'Roth IRA Rollover You do not have to pay PA tax on the difference between the amount distributed from your traditional IRA and your previous contributions: 1. If you rolled over the entire withdrawal directly (trustee to trustee) from the traditional IRA to the Roth IRA; or 2. If you withdrew from the traditional IRA and within 60 days invested the entire (100 percent) amount you received into a Roth IRA.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Pennsylvania Department of Revenue, 2025 PA-40 instructions, Roth IRA Rollover, federal tax withheld',
      url: 'https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforindividuals/pit/documents/2025/2025_pa-40in.pdf',
      quotedText:
        'CAUTION: If federal tax is withheld from a rollover distribution, the amount of federal tax withheld must also be reimbursed into the new IRA account in order for the rollover to be considered nontaxable for PA PIT purposes.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-06',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts',
      'packages/engine/src/tax/stateRetirementFacts.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.PA',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts#stateRetirementEventsFromAccountAmounts',
      'packages/engine/src/tax/stateRetirementFacts.ts#rothConversionPart',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ny-tsb-m-98-7-i-roth-conversion-at-59-and-a-half': {
    title: 'New York excludes Roth conversion income only if the taxpayer is 59 and a half at the conversion, read on January 1 when the plan gives no conversion date',
    statement:
      'TSB-M-98(7)I lets a taxpayer exclude up to $20,000 of conversion income under the pension and annuity exclusion only if the taxpayer is 59 and a half at the time of the conversion. The engine counts the conversion part of a row toward the $20,000 only when it is marked as converted at 59 and a half or older (`rothConversionAmountAtAge59HalfOrOlder`): a named conversion is tested on its execution date when the plan gives one, every other conversion on January 1 of the year, the earliest it could have happened (projection/internal/annualStateRetirementEvents.ts#stateRetirementEventsFromAccountAmounts, tax/stateTax.ts#characterizedRetirementDelta). The plan holds no date for the conversions the aggregate strategy makes, so in the year the owner reaches 59 and a half such a conversion gets no exclusion even when it came after the half birthday, overstating New York tax by up to the tax on $20,000. Until 2026-10-06 the engine excluded a conversion whenever the owner was 59 at the end of the year: $30,000 converted at 59 and a quarter had $20,000 excluded. The six months the pack cannot see for other distributions stay with ny-tax-612-c-3-a-pension-annuity-exclusion. An in-plan Roth rollover is held to the same age; whether New York excludes it at all, when its instructions allow only periodic payments from a 401(k) plan, is not determined.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'overstatesTax',
    conventionRationale: null,
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, TSB-M-98(7)I, Conversion Income, Immediate Recognition',
      url: 'https://www.tax.ny.gov/pdf/memos/income/m98_7i.pdf',
      quotedText:
        'If a taxpayer rolls over or converts a traditional IRA to a Roth IRA, and does not qualify or does not elect to report the conversion income over a four-year period, the taxpayer can exclude up to $20,000 of the conversion income if the taxpayer is age 59 ½ at the time of the conversion.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-06',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts',
      'packages/engine/src/tax/stateRetirementFacts.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.NY',
      'packages/engine/src/projection/internal/annualForcedDistributionQcdAndRetirementActionsPhase.ts#annualForcedDistributionQcdAndRetirementActionsPhase',
      'packages/engine/src/projection/internal/annualStateRetirementEvents.ts#stateRetirementEventsFromAccountAmounts',
      'packages/engine/src/tax/stateRetirementFacts.ts#rothConversionPartAtAge59HalfOrOlder',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ct-cgs-12-701-20-b-xxviii-xxix-ira-distribution-schedule': {
    title: 'Connecticut subtracts IRA distributions, a Roth conversion included, on a federal AGI schedule that reaches zero at $100,000, or $150,000 on a joint return',
    statement:
      'From 2026 Connecticut subtracts any distribution from an individual retirement account other than a Roth IRA, to the extent included in federal AGI, by the schedule of 12-701(a)(20)(B)(xxviii) for an unmarried individual, a married individual filing separately or a head of household: 100% below $75,000 of federal AGI, then 85%, 70%, 55%, 40%, 25% and 10% for each $2,500 band to $89,999, 5% to $94,999, 2.5% to $99,999 and none from $100,000; and (xxix) for a joint return: 100% below $100,000, the same steps for each $5,000 band to $129,999, 5% to $139,999, 2.5% to $149,999 and none from $150,000. A Roth conversion is a distribution from a traditional IRA, so it follows the same schedule. The engine applies the schedule to every `ira` row but a Roth IRA’s, at the year’s federal AGI (tax/stateNortheastExtras.ts#connecticutIraSubtractionFraction, tax/stateTax.ts#characterizedRetirementDelta): a conversion is a row of the traditional IRA it leaves and stays in, while a row whose account is a Roth IRA, such as an inherited Roth’s earnings taxed before its five-year clock, gets no subtraction. That federal AGI is the year’s whole figure, the projection’s household facts or the federal computation of the full-year input (tax/stateTax.ts#federalFactsFor). A qualifying surviving spouse, being unmarried, reads the first schedule, as the 2025 Form CT-1040 phase-out table lists only single, married-separate and head-of-household returns beside joint ones. Until 2026-10-06 the engine subtracted every IRA dollar at any AGI: a single filer with $78,000 of federal AGI and a $30,000 IRA distribution had $30,000 subtracted where the law allows $21,000, and at $120,000 where it allows none. Pensions and annuities follow the identical schedules of (xxi) and (xxii) by statute, but the engine still subtracts them in full, as registered at ct-cgs-12-701-20-b-social-security-retirement. From 2026-10-08 a year split between states reaches the schedule: Connecticut’s slice is the tax on the whole year as a resident, the schedule applied at the year’s federal AGI to the year’s rows, times line 6 over line 5 of the CT-1040NR/PY, Connecticut-source income with its modifications over Connecticut AGI (tax/stateTax.ts#computeSplitYearResult). Until then each slice was priced on the coarse inputs without the characterized rows, so the Connecticut slice took its share of the year’s private retirement income off in full through the pack’s rule at any federal AGI, and the year was marked incomplete (state-rich-split-year-adapter-required): six months in Connecticut with $150,000 of federal AGI and a $30,000 IRA distribution, half the Connecticut tax on $150,000, $3,875.00, where the coarse slice took $15,000 off.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CT',
    authority: [{
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(xxviii)(III)',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'To the extent properly includable in gross income for federal income tax purposes, for a person who files a return under the federal income tax as an unmarried individual whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars, or as a married individual filing separately whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars, or as a head of household whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars, … (III) for the taxable year commencing January 1, 2026, and each taxable year thereafter, any distribution from an individual retirement account other than a Roth individual retirement account. The subtraction under this clause shall be made in accordance with the following schedule:',
    }, {
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(xxix)(III)',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'To the extent properly includable in gross income for federal income tax purposes, for married individuals who file a return under the federal income tax as married individuals filing jointly whose federal adjusted gross income for such taxable year is less than one hundred fifty thousand dollars, … (III) for the taxable year commencing January 1, 2026, and each taxable year thereafter, any distribution from an individual retirement account other than a Roth individual retirement account. The subtraction under this clause shall be made in accordance with the following schedule:',
    }, {
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(xxviii), schedule',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'Less than $75,000 100.0% $75,000 but not over $77,499 85.0% $77,500 but not over $79,999 70.0% $80,000 but not over $82,499 55.0% $82,500 but not over $84,999 40.0% $85,000 but not over $87,499 25.0% $87,500 but not over $89,999 10.0% $90,000 but not over $94,999 5.0% $95,000 but not over $99,999 2.5% $100,000 and over 0.0%',
    }, {
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(xxix), schedule',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'Less than $100,000 100.0% $100,000 but not over $104,999 85.0% $105,000 but not over $109,999 70.0% $110,000 but not over $114,999 55.0% $115,000 but not over $119,999 40.0% $120,000 but not over $124,999 25.0% $125,000 but not over $129,999 10.0% $130,000 but not over $139,999 5.0% $140,000 but not over $149,999 2.5% $150,000 and over 0.0%',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-06',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateNortheastExtras.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#CT',
      'packages/engine/src/tax/stateNortheastExtras.ts#connecticutIraSubtractionFraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ny-tax-612-c-3-a-pension-annuity-exclusion': {
    title: 'New York’s $20,000 pension exclusion requires attaining 59½',
    statement:
      'New York subtracts up to $20,000 of pension and annuity income, including IRA and self-employed plan distributions, received by an individual who has ATTAINED THE AGE OF FIFTY-NINE AND ONE-HALF. Half a year is the whole of the condition, and the pack cannot express it: `StateRetirementExclusion.minAge` is compared against an integer age, so `{ capPerPerson: 20000, minAge: 59 }` grants the full exclusion from the birthday rather than six months later. A New Yorker who is 59 but not yet 59½ is given a $20,000 subtraction the statute does not allow them, and the engine reports less New York tax than they owe. A Roth conversion is tested on the age at the conversion instead, registered at ny-tsb-m-98-7-i-roth-conversion-at-59-and-a-half.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale: null,
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'statute',
      citation: 'N.Y. Tax Law 612(c)(3-a)',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/612',
      quotedText:
        'Pensions and annuities received by an individual who has attained the age of fifty-nine and one-half, not otherwise excluded pursuant to paragraph three of this subsection, to the extent includible in gross income for federal income tax purposes, but not in excess of twenty thousand dollars, which are periodic payments attributable to personal services performed by such individual prior to his retirement from employment, which arise (i) from an employer-employee relationship or (ii) from contributions to a retirement plan which are deductible for federal income tax purposes.',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law 612(c)(3-a), second sentence',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/612',
      quotedText:
        'However, the term "pensions and annuities" shall also include distributions received by an individual who has attained the age of fifty-nine and one-half from an individual retirement account or an individual retirement annuity, as defined in section four hundred eight of the internal revenue code, and distributions received by an individual who has attained the age of fifty-nine and one-half from self-employed individual and owner-employee retirement plans which qualify under section four hundred one of the internal revenue code, whether or not the payments are periodic in nature.',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law 612(c)',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/612',
      quotedText:
        'Modifications reducing federal adjusted gross income. There shall be subtracted from federal adjusted gross income:',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.NY',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ny-dtf-qualified-government-pension-full-subtraction': {
    title: 'DTF allows a full subtraction for qualifying New York State, local, or federal-government pension when correctly routed',
    statement:
      'Given an independently established qualifying New York State or local government pension or federal-government pension, including a qualifying military pension, and only its federally included qualifying amount correctly routed to `publicPensionIncome`, the supported calculation subtracts that amount in full through `retirementPublic: { kind: \'full\' }` without the private $20,000 cap or private age gate registered at `ny-tax-612-c-3-a-pension-annuity-exclusion`. The `public` enum is a caller routing category, not evidence of a qualifying governmental issuer or eligible portion; when those facts are absent the coarse public bucket instead subtracts every routed dollar and is registered as approximated at `ny-government-pension-issuer-qualification-not-modeled`. This record certifies only that conditional subtraction calculation, not issuer eligibility, automatic routing, every public pension, a military input feature, Optional Retirement Program employment-attributable limits beyond what the source states, or whole-return correctness. Social Security is registered at `ny-dtf-social-security-subtraction`; non-Tier-1 railroad benefits are registered at `ny-it225-s122-non-ss-railroad-benefits-not-modeled`. The annual pension producer routes explicit `source: \'public\'` to `publicPensionIncome` and is a read-only routing dependency, not a statutory issuer enforcer.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Pensions of New York State, local governments, and the federal government',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'If you received a pension or other distribution from a New York State or local government pension plan or federal government pension plan, you may subtract the amount of distribution that was included in your federal adjusted gross income, regardless of your age or of the form the payment(s) take.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: federal government pensions including military',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'The United States, its territories, possessions (or political subdivisions thereof), or any agency, instrumentality of the United States (including the military), or the District of Columbia.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Optional Retirement Program limitation',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'New York State, including the State and City Universities of New York and the New York State Education Department, who belongs to the Optional Retirement Program. Optional Retirement Program members may only subtract that portion attributable to employment with the State or City University of New York or the New York State Education Department.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PUBLIC_PENSION_OVERRIDES',
      'packages/engine/src/params/state/data/year2026.ts#states.NY',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ny-government-pension-issuer-qualification-not-modeled': {
    title: 'New York subtracts qualifying governmental pensions only, but the coarse public bucket removes every `publicPensionIncome` dollar',
    statement:
      'New York Department of Taxation and Finance guidance allows a full subtraction only for distributions from a New York State or local government pension plan or a federal government pension plan, including military pensions under the United States or its agencies, to the extent included in federal adjusted gross income — and, for Optional Retirement Program members, only the portion attributable to employment with the State, City University of New York, or the New York State Education Department. Approximated: the 2026 pack sets `retirementPublic: { kind: \'full\' }` through `PUBLIC_PENSION_OVERRIDES`, so `retirementExclusion` subtracts every `publicPensionIncome` dollar without an issuer check or an ORP employment-attributable portion check. The plan says more than private or public: a pension’s `source` can be federal civil service, state or local public, military retirement or military survivor benefit (`pensionSourceKindSchema` in model/stateTaxPlanFacts.ts), and `stateEligibility.planJurisdiction` can name the plan’s state. The New York rule uses neither: every dollar in the public group, those sources with the legacy `public` and unknown public ones, is subtracted in full whether or not its issuer is one the guidance names, and an Optional Retirement Program member’s employment-attributable portion has no plan fact at all. Until 2026-09-30 this record said the source was only private or public, which had stopped being true. That coarse bucket understates tax when a routed `public` amount is not a qualifying governmental pension or includes a non-qualifying ORP excess; it does not claim every out-of-state public pension is taxable. The conditional full subtraction once eligibility is established is registered at `ny-dtf-qualified-government-pension-full-subtraction`.',
    classification: 'approximated',
    contraryReading:
      'Department guidance ties the full subtraction to qualifying New York State, local, or federal-government issuers and, for Optional Retirement Program members, to the employment-attributable portion only. A $60,000 ORP distribution fully included in federal adjusted gross income but entirely outside SUNY, CUNY, or New York State Education Department employment adds $60,000 to New York adjusted gross income relative to the same household without that distribution; age 40 keeps the private $20,000 exclusion from applying.',
    errorDirection: 'understatesTax',
    conventionRationale:
      'The public bucket is one `{ kind: \'full\' }` flag: the New York rule reads neither the pension’s source kind nor its plan state, no plan fact holds an Optional Retirement Program portion, and `annualPensionAndAnnuityIncome` routes explicit `source: \'public\'` to `publicPensionIncome` without validating it. The pin uses the 2026 observed model window (baseline ordinary income $90,000 at age 40, scenario ordinary income $150,000 with $60,000 routed `publicPensionIncome`), not a new enactment. Absolute totals of $82,000 in both limbs on main are a routing observation, not the legal oracle.',
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Pensions of New York State, local governments, and the federal government',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'If you received a pension or other distribution from a New York State or local government pension plan or federal government pension plan, you may subtract the amount of distribution that was included in your federal adjusted gross income, regardless of your age or of the form the payment(s) take.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: federal government pensions including military',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'The United States, its territories, possessions (or political subdivisions thereof), or any agency, instrumentality of the United States (including the military), or the District of Columbia.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Optional Retirement Program limitation',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'New York State, including the State and City Universities of New York and the New York State Education Department, who belongs to the Optional Retirement Program. Optional Retirement Program members may only subtract that portion attributable to employment with the State or City University of New York or the New York State Education Department.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/types.ts',
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PUBLIC_PENSION_OVERRIDES',
      'packages/engine/src/params/state/types.ts#StateRetirementExclusion',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
      'packages/engine/src/model/plan.ts#pensionSchema',
      'packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts#annualPensionAndAnnuityIncome',
    ],
  },

  'ny-dtf-social-security-subtraction': {
    title: 'DTF allows federally included Social Security to be subtracted in New York adjusted gross income',
    statement:
      'New York Department of Taxation and Finance guidance allows Social Security benefits included in federal adjusted gross income to be subtracted when computing New York adjusted gross income. That is what `taxesSocialSecurity: false` encodes: the pack takes the allowed full subtraction and the federally taxable share never reaches the New York base. Tier I Railroad Retirement provenance, part-year allocation, and unsupported filing statuses remain outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Social Security',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'Social security benefits that are included in federal adjusted gross income may be subtracted from your federal adjusted gross income when computing your New York adjusted gross income.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.NY',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'ny-it225-s122-non-ss-railroad-benefits-not-modeled': {
    title: 'New York subtracts railroad retirement: tier I with Social Security, tier II and the supplemental annuity on IT-225 S-122',
    statement:
      '45 U.S.C. 231m(a) forbids any state tax on an annuity or supplemental annuity under the Railroad Retirement Act. New York Department of Taxation and Finance guidance applies it in two places: Social Security equivalent tier 1 railroad retirement benefits included in federal adjusted gross income are subtracted (IT-201 line 27), and supplemental annuity or tier 2 benefits under the Railroad Retirement Act of 1974, or benefits under the Railroad Unemployment Insurance Act, that are exempt from state income taxes under Title 45 are subtracted on Form IT-225 with code S-122. For a New York year `characterizedRetirementDelta` subtracts the federally included amount of every pension whose source is Railroad Tier I, Railroad Tier II or Railroad Retirement Act (other) (`railroadRetirementActSubtraction`); the three are outside the 20,000 dollar pension and annuity exclusion pool, so the subtraction takes nothing from it. A single filer with 100,000 dollars of ordinary income that includes a 20,000 dollar tier II annuity has New York taxable income of 72,000 dollars after the 8,000 dollar standard deduction and pays 3,723.00 dollars for 2026; before 2026-09-30 the engine taxed the annuity like any pension and charged 4,859.75. Settled for a pension tagged with one of the three railroad sources. A railroad employer’s own plan is a private pension and is not subtracted; railroad unemployment insurance benefits have no income type in the plan and are outside this record, as are part-year allocation and whole-return IT-225 accuracy. The id keeps its earlier suffix.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Railroad Retirement benefits (IT-225 code S-122)',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'If you included in your federal adjusted gross income either: supplemental annuity or Tier 2 benefits received under the Railroad Retirement Act of 1974, or benefits received under the Railroad Unemployment Insurance Act, and those benefits are exempt from state income taxes under Title 45 of the United States Code, you may subtract the amount of those benefits from your federal adjusted gross income when computing your New York adjusted gross income using Form IT-225 . See IT-225-I, New York State Modifications, code S-122 Certain railroad retirement income and railroad unemployment insurance benefits.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'New York State Department of Taxation and Finance, Information for retired persons: Social Security equivalent Railroad Retirement benefits',
      url: 'https://www.tax.ny.gov/pit/file/information_for_seniors.htm',
      quotedText:
        'Social Security equivalent Tier 1 railroad retirement benefits that are included in federal adjusted gross income may be subtracted from your federal adjusted gross income when computing your New York adjusted gross income.',
    }, {
      kind: 'statute',
      citation: '45 U.S.C. 231m(a)',
      url: 'https://uscode.house.gov/view.xhtml?edition=prelim&num=0&req=granuleid%3AUSC-prelim-title45-section231m',
      quotedText:
        '(a) Except as provided in subsection (b) of this section and the Internal Revenue Code of 1986 [26 U.S.C. 1 et seq.], notwithstanding any other law of the United States, or of any State, territory, or the District of Columbia, no annuity or supplemental annuity shall be assignable or be subject to any tax or to garnishment, attachment, or other legal process under any circumstances whatsoever, nor shall the payment thereof be anticipated',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-30',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.NY',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#mapPensionSourceToStateKind',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#federalRailroadRetirementActKinds',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#railroadRetirementActSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ny-tax-601-2027-rate-cuts-and-2033-top-rate': {
    title: 'New York cuts its five lowest rates for 2027 to 2032 and its top rate to 8.82% from 2033',
    statement:
      'New York Tax Law 601(a), for a joint return or a surviving spouse, and 601(c), for an unmarried individual or a married individual filing separately, set in paragraph (viii) of each the tables for taxable years beginning after 2026 and before 2033. The five lowest rates fall by 0.1 point from 2026, to 3.80%, 4.30%, 5.05%, 5.30% and 5.80%, over the same bands: joint breaks at $17,150, $23,600, $27,900 and $161,550, single at $8,500, $11,700, $13,900 and $80,650. 6.85% applies over $323,200 joint and $215,400 single, and 9.65% over $2,155,350 joint and $1,077,550 single, as in 2026. Paragraph (ix) of each, for taxable years beginning after 2032, keeps those rates and bands but replaces 9.65% with 8.82% as the top rate, with no band above it. The figures enacted for 2027 and 2033 (params/state/data/enacted2027.ts and enacted2033.ts) carry the joint and single tables with the base tax the statute prints on each band. As for 2026, the 10.30% and 10.90% bands over $5,000,000 and $25,000,000 in paragraph (viii) are not carried, so the engine understates tax on New York taxable income over $5,000,000 from 2027 to 2032. Settled for the joint and single tables up to $5,000,000; the head-of-household table in 601(b), the supplemental tax in 601(d-1) that recaptures the benefit of the lower bands at higher incomes, credits and whole-return accuracy are outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'nysenate.gov refuses scripted requests (HTTP 403), so each quote was checked against the page as read in a browser on 2026-09-28, the revision of 2025-07-11, and the ledger records the source as unfetchable. The statute prints a whole-dollar base on each band; the enacted-year tables carry the printed bases.',
    jurisdiction: 'state:NY',
    authority: [{
      kind: 'statute',
      citation: 'N.Y. Tax Law §601(a)(1)(B)(viii), joint table for taxable years after 2026 and before 2033',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/601',
      quotedText:
        '(viii) For taxable years beginning after two thousand twenty-six and before two thousand thirty-three the following rates shall apply: If the New York taxable income is: The tax is: Not over $17,150 3.80% of the New York taxable income Over $17,150 but not over $23,600 $652 plus 4.30% of excess over $17,150',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law §601(a)(1)(B)(viii), joint table, fourth band',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/601',
      quotedText:
        'Over $27,900 but not over $161,550 $1,146 plus 5.30% of excess over $27,900 Over $161,550 but not over $323,200 $8,229 plus 5.80% of excess over $161,550',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law §601(a)(1)(B)(ix), joint table for taxable years after 2032, top band',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/601',
      quotedText:
        'Over $2,155,350 $143,107 plus 8.82% of excess over $2,155,350',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law §601(c)(1)(B)(viii), single table for taxable years after 2026 and before 2033',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/601',
      quotedText:
        'Not over $8,500 3.80% of the New York taxable income Over $8,500 but not over $11,700 $323 plus 4.30% of excess over $8,500',
    }, {
      kind: 'statute',
      citation: 'N.Y. Tax Law §601(c)(1)(B)(ix), single table for taxable years after 2032, top band',
      url: 'https://www.nysenate.gov/legislation/laws/TAX/601',
      quotedText:
        '(ix) For taxable years beginning after two thousand thirty-two the following rates shall apply: If the New York taxable income is: The tax is: Not over $8,500 3.80% of the New York taxable income … Over $1,077,550 $70,983 plus 8.82% of excess over $1,077,550',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2027,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/data/enacted2033.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.NY',
      'packages/engine/src/params/state/data/enacted2033.ts#states.NY',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'me-pl-2025-c650-k-15-federal-standard-deduction-from-2027': {
    title: 'Maine’s standard deduction equals the federal standard deduction from 2027',
    statement:
      'P.L. 2025, c. 650, Part K, section K-15 (L.D. 2212, approved April 10, 2026) enacts 36 M.R.S. 5124-C(1-D): for tax years beginning on or after January 1, 2027, a resident individual’s standard deduction is equal to the federal standard deduction, subject to the phase-out under subsection 2. The same Part sets 2026 at Maine’s own $15,700 single and $31,400 joint plus the IRC 63(c)(3) additional amount. The figures enacted for 2027 (params/state/data/enacted2027.ts) tag Maine’s deduction as the federal one, so it is the federal basic amount moved by the projection’s inflation scale, $16,100 and $32,200 at the 2026 federal figures, and the federal age-65 addition attaches with it as it did in 2026; the phase-out still applies. Reading the federal standard deduction to include the IRC 63(c)(3) additional amount is the reading Maine Revenue Services applied to the same words in subsection 1-A for 2020 to 2024; Maine law does not define the term. The Revisor’s statute page had not been updated with subsection 1-D when this was verified. Settled for the basic amount; the age-65 reading is stated here, and the phase-out is the record mrs-36-5124-c-2-standard-deduction-phaseout.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'statute',
      citation: 'P.L. 2025, c. 650, Pt. K, §K-15, enacting 36 M.R.S. §5124-C(1-D)',
      url: 'https://legislature.maine.gov/legis/bills/getPDF.asp?paper=HP1491&item=37&snum=132',
      quotedText:
        '1-D. Amount; on or after January 1, 2027. For tax years beginning on or after January 1, 2027, the standard deduction of a resident individual is equal to the federal standard deduction, subject to the phase-out under subsection 2.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2027,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.ME',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
    ],
  },

  'mrs-36-5124-c-1-b-decoupled-standard-deduction': {
    title: 'Maine’s 2026 standard deduction uses Maine’s basic plus the federal age-65 addition',
    statement:
      'For tax years beginning on or after January 1, 2026, and for Maine adjusted gross income below the §5124-C(2) phase-out, a Maine resident\'s standard deduction uses Maine\'s published basic standard deduction amount plus the IRC 63(f)(1) age additional amount incorporated through IRC 63(c)(3) for a taxpayer — and, on a joint return, an eligible spouse — who has attained age 65 before the close of the taxable year, and is no longer the whole federal standard deduction that subsection 1-A carried through 2025. This settled component is age-only and filing-status-scoped to the single and married amounts the engine models; it does not settle blindness under IRC 63(f)(2) or head-of-household basic amounts. From 2027 the deduction equals the federal one (me-pl-2025-c650-k-15-federal-standard-deduction-from-2027).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record settles only the published-basic-plus-age-65-addition component for tax years beginning 2026. The combined total is then subject to the §5124-C(2) phase-out through sibling `mrs-36-5124-c-2-standard-deduction-phaseout`. The unmodeled personal exemption can move complete-return tax the other way, so this record does not assert a net Form 1040ME tax direction. Pre-2026 inputs use the sole 2026 per-state tax data as a parameter stand-in and are not certified historical Maine dollar amounts; projected future age amounts scale with assumed plan inflation rather than a statutory COLA oracle. It does not register Maine\'s personal exemption, blindness (not modeled; the engine\'s age counter drives only IRC 63(f) age relief, not blindness), head-of-household amounts, or any other return line. A test’s taxable income in this subset is taxable income computed from the per-state tax data, not Form 1040ME taxable income. The statutory $12,000 basic in §5124-C(1-B)(A) is the statutory base subject to index; the $15,700 / $31,400 in the per-state tax data are the MRS-published figures for 2026. Reconciling that indexed statutory base to the published table is separate research beyond this record. Maine must NOT be tagged `standardDeductionConformity: \'federal\'`: that tag federally scales a borrowed basic amount and is not how Maine adopts only the federal age additional amount while setting its own basic. The federal conformity sibling (`irc-63-c-7-B-ii-conformed-state-deduction-tracks-federal`) does not decide Maine\'s roster; decoupling the basic is untagging, while Maine\'s IRC 63(c)(3)/63(f)(1) age adoption is registered here. Implementation is filing-status-scoped to single and married amounts the engine models; MFS and HOH are not represented.',
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(1-B)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'Amount; on or after January 1, 2026. For tax years beginning on or after January 1, 2026, the standard deduction of a resident individual is equal to the sum of the basic standard deduction and the additional standard deduction, subject to the phase-out under subsection 2.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(1-B)(A)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'The basic standard deduction is: (1) For single individuals and married persons filing separate returns, $12,000; (2) For individuals filing as heads of households, the amount allowed under subparagraph (1) multiplied by 1.5; and (3) For individuals filing married joint returns or surviving spouses, the amount allowed under subparagraph (1) multiplied by 2.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(1-B)(B)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'The additional standard deduction is the amount allowed under the Code, Section 63(c)(3).',
    }, {
      kind: 'statute',
      citation: 'IRC 63(c)(3)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section63&num=0&edition=prelim',
      quotedText:
        'For purposes of paragraph (1), the additional standard deduction is the sum of each additional amount to which the taxpayer is entitled under subsection (f).',
    }, {
      kind: 'statute',
      citation: 'IRC 63(f)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section63&num=0&edition=prelim',
      quotedText:
        'The taxpayer shall be entitled to an additional amount of $600- (A) for himself if he has attained age 65 before the close of his taxable year, and (B) for the spouse of the taxpayer if the spouse has attained age 65 before the close of the taxable year and an additional exemption is allowable to the taxpayer for such spouse under section 151(b).',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(1-A)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'Amount; before January 1, 2026. For tax years beginning on or after January 1, 2020 and before January 1, 2026, the standard deduction of a resident individual is equal to the federal standard deduction, subject to the phase-out under subsection 2.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'MRS 2026 individual income tax rate schedule (rev. May 20, 2026), Standard Deduction',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf',
      quotedText:
        'Standard Deduction: Single - $15,700 Married Filing Jointly - $31,400',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'MRS 2026 individual income tax rate schedule (rev. May 20, 2026), Additional Amount for Age or Blindness',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf',
      quotedText:
        'Additional Amount for Age or Blindness: $1,650 if married … $2,050 if unmarried (single or head of household)',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5403(2)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5403.html',
      quotedText:
        'On or about September 15th of each year as specified in this section, the assessor shall multiply the cost-of-living adjustment for taxable years beginning in the succeeding calendar year by the following: … Standard deductions. In 2025 and each year thereafter, by the dollar amount contained in section 5124‑C, subsection 1‑B, paragraph A, subparagraph (1)',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-06',
    implementedBy: [
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#ME',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'mrs-36-5124-c-2-standard-deduction-phaseout': {
    title: 'Maine’s standard deduction phases out proportionally above the published Maine AGI start',
    statement:
      'For tax years beginning on or after January 1, 2026, a resident individual\'s Maine standard deduction — the sum of the basic standard deduction and the additional standard deduction under §5124-C(1-B) — must be reduced by an amount equal to that total standard deduction multiplied by a fraction whose numerator is the taxpayer\'s Maine adjusted gross income less the inflation-adjusted start amount for the filing status, except that the numerator may not be less than zero, and whose denominator is the statutory range for that status, capped so the fraction is never more than one. For single individuals and married persons filing separate returns the statutory start base is $80,000 and the denominator is $75,000; for individuals filing married joint returns or surviving spouses permitted to file a joint return the statutory start base is $160,000 and the denominator is $150,000. The 2026 published starts are $102,250 if single or married filing separately and $204,550 if married filing jointly or qualifying surviving spouse, with those same statutory ranges. This record settles only that proportional reduction given a supplied annual Maine AGI and those applicable published parameters for the single and married filing statuses the engine models.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Narrow formula record: it settles the §5124-C(2) proportional reduction of the already-determined total standard deduction once annual Maine AGI and the applicable published start/range parameters are supplied. It does not certify construction of Maine AGI, Form 1040ME additions or subtractions, the personal exemption, blindness, or any other return line; the test’s taxable income here is the taxable-income component modeled from the per-state tax data after that phased standard deduction, not Form 1040ME taxable income. The StateTax consumer remains partial: the engine\'s modeled Maine AGI is a proxy (§5122 additions not all representable). From 2026-10-08 a year split between states takes Schedule NR\'s credit form, the part-year method va-code-58-1-322-03-2-personal-exemptions records for Maine: the tax as a full-year resident, whose phase-out fraction is chosen from the full year\'s modeled income, times the resident period\'s share of that income. Until then the slice was the months share of a full-year resident\'s tax, its fraction also chosen from full-year modeled income, not from the slice\'s prorated income. Effective 2026+; the per-state tax data carries only the 2026 parameters, and they are the parameter stand-in for other years. Starts are annually indexed under §5403(4) while the statutory range widths stay fixed; projected or historical parameter fallbacks are nominal and are not certified future or historical Maine figures. The worksheet displays the fraction to four decimal places; this engine retains the exact ratio and does not claim cent-for-cent form reproduction at arbitrary incomes. Sibling `mrs-36-5124-c-1-b-decoupled-standard-deduction` remains the basic-plus-age component before this phase-out. Implementation is filing-status-scoped to single and married amounts the engine models; MFS and HOH are not represented.',
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(1-B)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'Amount; on or after January 1, 2026. For tax years beginning on or after January 1, 2026, the standard deduction of a resident individual is equal to the sum of the basic standard deduction and the additional standard deduction, subject to the phase-out under subsection 2.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(2)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'Phase-out. The standard deduction of the taxpayer must be reduced by an amount equal to the total standard deduction multiplied by the following fraction:',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(2)(A)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'For single individuals and married persons filing separate returns, the numerator is the taxpayer\'s Maine adjusted gross income less $80,000, except that the numerator may not be less than zero, and the denominator is $75,000. In no case may the fraction calculated pursuant to this paragraph produce a result that is more than one. The $80,000 amount used to calculate the numerator in this paragraph must be adjusted for inflation in accordance with section 5403, subsection 4;',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5124-C(2)(C)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html',
      quotedText:
        'For individuals filing married joint returns or surviving spouses permitted to file a joint return, the numerator is the taxpayer\'s Maine adjusted gross income less $160,000, except that the numerator may not be less than zero, and the denominator is $150,000. In no case may the fraction calculated pursuant to this paragraph produce a result that is more than one. The $160,000 amount used to calculate the numerator in this paragraph must be adjusted for inflation in accordance with section 5403, subsection 4.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'MRS 2026 Estimated Tax Worksheet, Line 6a: Phaseout of Itemized / Standard Deductions Worksheet (rev. December 2025)',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_item_stand_%20ded_phaseout_wksht_0.pdf',
      quotedText:
        'You must use this Worksheet to calculate the reduction of your standard deduction amount or itemized deduction amount if your estimated Maine adjusted gross income for 2026 is greater than $102,250 if single or married filing separately; $153,400 if head of household; or $204,550 if married filing jointly or qualifying surviving spouse.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'MRS 2026 Estimated Tax Worksheet, Line 6a: Phaseout worksheet lines 7–8 (rev. December 2025)',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_item_stand_%20ded_phaseout_wksht_0.pdf',
      quotedText:
        'Multiply line 6 by line 5.…Subtract line 7 from line 6. Enter this amount on your 2026 Estimated Tax Worksheet, line 6a.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. 5403(4)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5403.html',
      quotedText:
        'On or about September 15th of each year as specified in this section, the assessor shall multiply the cost-of-living adjustment for taxable years beginning in the succeeding calendar year by the following: … Individual income tax standard deduction and itemized deduction phase-out. Beginning in 2018 and each year thereafter, by the dollar amount contained in the numerator of the fraction specified in section 5124‑C, subsection 2, paragraphs A, B and C',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-06',
    implementedBy: [
      'packages/engine/src/tax/stateStandardDeduction.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/tax/stateStandardDeduction.ts#phaseOutStandardDeduction',
      'packages/engine/src/params/state/data/year2026.ts#ME',
    ],
  },

  'me-mrs-36-5122-2-m2-m3-2026-pension-deduction': {
    title: 'Maine’s 2026 nonmilitary pension deduction maximum is $49,824 before offset and phaseout',
    statement:
      'For tax year 2026, Maine\'s nonmilitary pension deduction amount is $49,824 before the statutory Social Security and Railroad Retirement reduction and the federal-adjusted-gross-income phaseout in §5122(2)(M-3), and the deductible amount may not exceed qualifying retirement-plan benefits included in federal adjusted gross income. Approximated: the pack models retirement as one flat per-person cap at the published maximum and cannot classify every eligible distribution, subtract gross Social Security or Railroad Retirement from the nonmilitary maximum, or enforce the M-3 phaseout (the separate full military deduction of M-2(1)(b) is taken on characterized rows before this cap: me-mrs-36-5122-2-m-2-1-b-military-retirement-deduction) — so it can misstate tax in either direction outside isolated fixtures where federal AGI is below the unindexed M-3 applicable-amount base for the filing status, a single qualifying primary recipient is represented, and there is no gross Social Security or Railroad Retirement. Approximated further: on MFJ returns `retirementExclusion` multiplies `capPerPerson` by `agesAlive.length` because the plan schema cannot attribute retirement income to each spouse separately, so a one-recipient household can be over-excluded when both spouses are marked alive. A Roth conversion never qualifies, registered at me-1040me-roth-conversion-not-pension-income.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The July 2026 MRS Form 1040ES-ME instructions publish the exact 2026 maximum; the parameter refresh aligned the flat cap to $49,824. The statutory limbs in §5122(2)(M-2) and (M-3) still bound what the flat cap omits. M-3 phases on federal AGI against an indexed applicable amount defined in the quoted authority, not Maine\'s §5124-C standard-deduction phaseout. This record settles only that published TY2026 maximum and the lesser-of-benefits-included-in-federal-AGI limb for the nonmilitary deduction before offset and phaseout. It does not certify plan qualification under M-2, military separation under M-2(1)(b), the gross Social Security/RRB reduction, the M-3 AGI phaseout, per-recipient MFJ attribution, personal exemption, blindness, unsupported filing statuses, historical or future years, or whole Form 1040ME accuracy. The test’s taxable income here is taxable income modeled from the per-state tax data after the flat cap, not Form 1040ME taxable income. The gross-benefit offset remains unmodeled, so the with-offset test stays discriminating; `agesAlive.length` doubling remains unmodeled for MFJ one-recipient cases.',
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Maine Revenue Services, 2026 Form 1040ES-ME Instructions, revised July 2026, worksheet line 2 note',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_1040es_fillable.pdf',
      quotedText:
        'Note that the maximum pension income deduction is increased to $49,824 for tax year 2026.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Maine Revenue Services, 2026 Form 1040ES-ME Instructions, revised July 2026, pension maximum basis',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_1040es_fillable.pdf',
      quotedText:
        'The maximum pension income deduction is equal to the annual social security benefit for an individual at the retirement age, as defined in 42 USC § 416(l), as of January 1, 2026.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(1)(a)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'Excluding military retirement plan benefits, an amount that is the lesser of: (i) The aggregate of retirement plan benefits under employee retirement plans or individual retirement accounts included in the individual’s federal adjusted gross income; and (ii) The pension deduction amount reduced by the total amount of the individual’s social security benefits and railroad retirement benefits paid by the United States, but not less than $0; and',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(1)(b)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'An amount equal to the aggregate of retirement benefits under military retirement plans included in the individual’s federal adjusted gross income; and',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(2)(d)(iv)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'For tax years beginning on or after January 1, 2024, the maximum annual benefit that an individual eligible to retire at the retirement age, as defined in 42 United States Code, Section 416(l), as of January 1st of the tax year may receive under the federal Social Security Act and amendments to that Act as of June 28, 2023.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-3)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'For tax years beginning on or after January 1, 2025, the amount in paragraph M‑2, subparagraph (1), division (a) must be reduced by an amount equal to the total amount in paragraph M‑2, subparagraph (1), division (a) multiplied by a fraction, the numerator of which is the taxpayer\'s federal adjusted gross income less the applicable amount, except that the numerator may not be less than zero, and the denominator of which is $50,000 in the case of a married individual filing a separate return and $100,000 in all other filing cases. The fraction contained in this paragraph may not produce a result that is more than one. The applicable amount must be adjusted for inflation in accordance with section 5403, subsection 11.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-3), applicable amount definition',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'For purposes of this paragraph, "applicable amount" means: (1) For individuals filing as single individuals, $125,000; (2) For individuals filing as heads of households, $187,500; (3) For individuals filing married joint returns or as surviving spouses, $250,000; or (4) For married individuals filing separate returns, 1/2 of the applicable amount under subparagraph (3);',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5403(11)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5403.html',
      quotedText:
        'Beginning in 2025 and each year thereafter, by the dollar amount of the applicable amounts specified in section 5122, subsection 2, paragraph M‑3, except that for the purposes of this subsection, notwithstanding section 5402, subsection 1‑B, the "cost-of-living adjustment" is the Chained Consumer Price Index for the 12-month period ending June 30th of the preceding calendar year divided by the Chained Consumer Price Index for the 12-month period ending June 30, 2024.',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5403, COLA rounding',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5403.html',
      quotedText:
        'Except for subsection 5, paragraph A and subsection 9, if the dollar amount of each item, adjusted by the application of the cost-of-living adjustment, is not a multiple of $50, any increase must be rounded to the next lowest multiple of $50.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Maine Revenue Services, 2025 Form 1040ME General Instructions, Schedule 1S line 4 instructions, PDF page 7 (MFJ per-recipient allocation)',
      url: 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/25_1040me_gen_instr_w_cover_pg.pdf',
      quotedText:
        'Eligible pension income does not include benefits earned by another person, except in the case of a surviving spouse. Only the individual who earned the benefit from prior employment may claim the pension income for the deduction.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-08',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#ME',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ct-cgs-12-701-20-b-social-security-retirement': {
    title: 'Connecticut’s Social Security and pension subtractions are income-tested',
    statement:
      'Connecticut subtracts all federally taxable Social Security for a single filer with federal adjusted gross income below $75,000, but above that threshold subtracts only the difference between the federally includable amount and the lesser of twenty-five percent of benefits received or twenty-five percent of the IRC §86(b)(1) excess — so a high-AGI filer retains part of the federally taxable share in Connecticut adjusted gross income rather than receiving a full exclusion or keeping the entire federally taxable amount. Its pension and annuity schedule likewise allows 100 percent below $75,000 and zero at $100,000 and over for a single filer. Approximated in both directions: the pack always taxes federally taxable Social Security without the above-threshold partial subtraction, overstating tax relative to the statutory partial-exclusion limb and also overstating tax for the low-income full-subtraction limb; its unconditional `{ kind: \'full\' }` retirement exclusion removes a high-income pension that the schedule taxes, understating tax. The engine has no state AGI-band or retirement-subtraction-percentage field, so it cannot select either schedule from an accepted input. IRA distributions, a Roth conversion included, follow their own schedule, registered at ct-cgs-12-701-20-b-xxviii-xxix-ira-distribution-schedule; the identical pension schedule of (xxi) and (xxii) is still not applied.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale: null,
    jurisdiction: 'state:CT',
    authority: [{
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(x)(III)',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'For the taxable year commencing January 1, 2019, and each taxable year thereafter, for a person who files a return under the federal income tax as an unmarried individual whose federal adjusted gross income for such taxable year is less than seventy-five thousand dollars, or as a married individual filing separately whose federal adjusted gross income for such taxable year is less than seventy-five thousand dollars, or for a husband and wife who file a return under the federal income tax as married individuals filing jointly whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars or a person who files a return under the federal income tax as a head of household whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars, an amount equal to the Social Security benefits includable for federal income tax purposes; and',
    }, {
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(x)(IV)',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'For the taxable year commencing January 1, 2019, and each taxable year thereafter, for a person who files a return under the federal income tax as an unmarried individual whose federal adjusted gross income for such taxable year is seventy-five thousand dollars or more, or as a married individual filing separately whose federal adjusted gross income for such taxable year is seventy-five thousand dollars or more, or for a husband and wife who file a return under the federal income tax as married individuals filing jointly whose federal adjusted gross income from such taxable year is one hundred thousand dollars or more or for a person who files a return under the federal income tax as a head of household whose federal adjusted gross income for such taxable year is one hundred thousand dollars or more, an amount equal to the difference between the amount of Social Security benefits includable for federal income tax purposes and the lesser of twenty-five per cent of the Social Security benefits received during the taxable year, or twenty-five per cent of the excess described in Section 86(b)(1) of the Internal Revenue Code;',
    }, {
      kind: 'statute',
      citation: 'Conn. Gen. Stat. 12-701(a)(20)(B)(xxi), table 32',
      url: 'https://www.cga.ct.gov/current/pub/chap_229.htm',
      quotedText:
        'To the extent properly includable in gross income for federal income tax purposes, … any pension or annuity income for the taxable year commencing on or after January 1, 2024, and each taxable year thereafter, in accordance with the following schedule, for a person who files a return under the federal income tax as an unmarried individual whose federal adjusted gross income for such taxable year is less than one hundred thousand dollars … Federal Adjusted Gross Income Deduction … $100,000 and over 0.0%',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-10',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/types.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#CT',
      'packages/engine/src/params/state/types.ts#StateRetirementExclusion',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  "ma-gen-laws-ch62-s2-public-pension-exclusion": {
    "title": "Massachusetts contributory public-pension source boundary",
    "statement": "Section 2(a)(2)(E) excludes qualifying contributory U.S. and Massachusetts public pensions and specified military benefits. Other-state public plans require established reciprocity. A generic public-pension aggregate cannot prove these conditions. The characterized retirement path evaluates the source facts; unknown source or reciprocity produces an incomplete disclosure. A full public-pension shortcut is not statutory authority.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:MA",
    "authority": [
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §2(a)(2)(E)",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section2",
        "quotedText": "Income from any contributory annuity, pension, endowment or retirement fund of the United States government or the commonwealth or any political subdivision thereof including the optional retirement system established by section forty of chapter fifteen A, to which the employee has contributed, or any income received from the United States government as retirement pay for a retired member of the Uniformed Services of the United States, as defined in 10 U.S.C. section 1072, regardless of whether the retiree contributed to the retirement system, or any income received from the United States government as survivorship benefits under 10 U.S.C. sections 1431 to 1460, inclusive."
      },
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §3B(a)(4), reciprocal contributory public pensions",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section3",
        "quotedText": "any income from a contributory annuity, pension, endowment or retirement fund of any other state or any political subdivision thereof, to the extent that income from any such similar fund established under the laws of the commonwealth is not subject to taxation in such other state or political subdivision."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#states.MA",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#massachusettsRetirementAdjustment"
    ]
  },

  'ma-gen-laws-ch62-s2-social-security': {
    title: 'Massachusetts deducts Social Security included in federal gross income',
    statement:
      'Massachusetts gross income deducts Social Security benefits included in federal gross income under IRC section 86. That is what `taxesSocialSecurity: false` encodes: the federally taxable share is subtracted back out and never reaches the Massachusetts base.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:MA',
    authority: [{
      kind: 'statute',
      citation: 'Mass. Gen. Laws ch. 62, §2(a)(2)(H)',
      url: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section2',
      quotedText:
        'Social security benefits included in federal gross income under section eighty-six of the Code.',
    }, {
      kind: 'statute',
      citation: 'Mass. Gen. Laws ch. 62, §2(a)(2)',
      url: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section2',
      quotedText:
        'The items to be deducted therefrom are:--',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.MA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'nh-rsa-77-taxation-of-incomes-repealed': {
    title: 'New Hampshire’s Taxation of Incomes chapter is gone from 2025',
    statement:
      'RSA Chapter 77, titled Taxation of Incomes, is repealed in its entirety. The General Court’s own chapter page states the whole chapter was repealed, and the compiler’s note names the act and the date: repealed by 2021, 91:99, II, effective January 1, 2025. From that date New Hampshire levies no individual income tax, which is what the pack’s `hasIncomeTax: false` encodes for 2026 — no wage, capital gain, Social Security benefit, pension, or IRA or 401(k) distribution reaches a New Hampshire rate, because there is no Chapter 77 left to impose one. The date is 2025 and not 2021: the 2021 session law that repealed the chapter set the effective date at January 1, 2025. This negative is statutory. Nothing in the staged source is a constitutional bar, so a later session can put a tax back, and this record belongs on the annual re-verification list for that reason rather than out of routine.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NH',
    authority: [{
      // Markup-stripped text of the chapter heading on the official RSA
      // repeal page. &#150; is quoted as U+0096, which is what the numeric
      // reference names, rather than rewritten as U+2013 (the glyph a
      // browser's Windows-1252 substitution would show). 49 characters.
      kind: 'statute',
      citation: 'N.H. Rev. Stat. Ann. ch. 77 (repealed), chapter heading',
      url: 'https://www.gencourt.state.nh.us/rsa/html/V/77/77-mrg.htm',
      quotedText: 'Chapter 77 Repealed \u0096 Entire Chapter was repealed',
    }, {
      // Markup-stripped compiler’s note on the same page. 49 characters.
      kind: 'statute',
      citation: 'N.H. Rev. Stat. Ann. ch. 77 (repealed), compiler’s note',
      url: 'https://www.gencourt.state.nh.us/rsa/html/V/77/77-mrg.htm',
      quotedText: '[Repealed by 2021, 91:99, II, eff. Jan. 1, 2025.]',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2025,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#NH',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'nj-njit12-social-security-exclusion': {
    title: 'New Jersey does not tax Social Security benefits',
    statement:
      'New Jersey\'s Division of Taxation lists Social Security benefits among items not subject to New Jersey tax that should not be included on a New Jersey return. That is what `taxesSocialSecurity: false` encodes: the benefit never reaches the New Jersey base. Pension exclusions and Railroad Retirement treatment remain outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NJ',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New Jersey Division of Taxation, Exempt (Nontaxable) Income',
      url: 'https://www.nj.gov/treasury/taxation/njit12.shtml',
      quotedText:
        'Certain items of income are not subject to New Jersey tax and should not be included when you file a New Jersey return. Below is a partial list of such items. Social Security benefits;',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.NJ',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'nj-stat-54a-6-10-retirement-income-exclusion': {
    title: 'New Jersey’s pension exclusion is for a person 62 or older, only with gross income of $150,000 or less, and steps down above $100,000',
    statement:
      'From 2021 New Jersey excludes pension, annuity and retirement plan payments, IRA distributions included, received by a person 62 or older, or by one disabled as the Social Security Act defines it, but only if gross income for the year is not more than $150,000. At or below $100,000 of gross income the exclusion is the payments up to $100,000 on a joint return or $75,000 on a single, head of household or surviving spouse return; above $100,000 it is 50% (joint) or 37.5% (other returns) of the payments to $125,000, and 25% or 18.75% to $150,000. The NJ-1040 line 28a worksheet takes the lesser of the qualifying payments and that amount, and on a joint return counts only the payments of a spouse who qualifies, as the statute’s payments received by any person who is 62 or older require. The engine computes the exclusion after every other New Jersey adjustment and tests the base at that point as gross income (tax/stateTax.ts#computeStateTaxableIncomeResult, tax/stateNortheastExtras.ts#newJerseyPensionExclusion); it reads each recipient’s age on the last day of the year, as line 28a does, and counts a Roth conversion like any other IRA distribution, as GIT-2 reports it on line 20a. Until 2026-10-06 the engine gave $50,000 for each household member 62 or older with no income test: a single filer of 65 with $200,000 of gross income including an $80,000 pension had $50,000 excluded where the law allows none, and one whose whole $80,000 income was pension had $50,000 excluded where the law allows $75,000. Settled for the age, income and payment tests. Not modeled: the unclaimed exclusion of line 28b and the special exclusion for a retiree outside Social Security; and married filing separately, not a plan filing status. Line 28a excludes income reported on line 20a, and an owner IRA withdrawal is on line 20a at its Worksheet C line 7 amount whenever the owner’s Worksheet C is computable, a QCD’s New Jersey taxable portion included, so those are the payments counted (tax/stateTax.ts#newJerseyOwnerIraLine20a, nj-direct-qcd-ira-basis-treatment); a QCD’s owner was 70½ or older on the transfer, so 62 or older at year end. Until 2026-11-03 the engine counted the federal amount of such a withdrawal and left a QCD New Jersey taxes out of the payments. In a year split between states, line 28a tests the whole year’s New Jersey gross income and, at $100,000 or less, prorates the maximum by the months resident, against the payments received while resident (tax/stateTax.ts#computeSplitYearResult, from 2026-10-08; before, the slice was tested against bounds scaled with the months, which agreed only when income was spread evenly). The slice is taxed on the ordinary table, unscaled, as NJ-1040 taxes a part-year resident’s resident-period income (nj-stat-54a-3-1-personal-exemptions); until 2026-10-07 its brackets were scaled with the months too, which overstated New Jersey tax on a split year with income above the lowest band. Social Security is registered separately at nj-njit12-social-security-exclusion.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NJ',
    authority: [{
      kind: 'statute',
      citation: 'N.J.S.A. 54A:6-10(b)(1), as amended by P.L.2021, c.129',
      url: 'https://pub.njleg.gov/bills/2020/AL21/129_.HTM',
      quotedText:
        'for taxable years beginning on or after January 1, 2020, … of up to $100,000 for a married couple filing jointly, $50,000 for a married person filing separately, or $75,000 for an individual filing as a single taxpayer or an individual determining tax pursuant to subsection a. of N.J.S.54A:2-1;',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:6-10(b)(1), as amended by P.L.2021, c.129 (age and qualifying payments)',
      url: 'https://pub.njleg.gov/bills/2020/AL21/129_.HTM',
      quotedText:
        'which are received as an annuity, endowment or life insurance contract, or payments of any such amounts which are received as pension, disability, or retirement benefits, under any public or private plan, whether the consideration therefor is contributed by the employee or employer or both, by any person who is 62 years of age or older or who, by virtue of disability, is or would be eligible to receive payments under the federal Social Security Act.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:6-10(b)(2), as amended by P.L.2021, c.129',
      url: 'https://pub.njleg.gov/bills/2020/AL21/129_.HTM',
      quotedText:
        'For taxable years beginning on or after January 1, 2021, the exclusion provided by this subsection shall only be allowed if the taxpayer has gross income for the taxable year of not more than $150,000.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:6-10(b)(1), as amended by P.L.2021, c.129 (phase-down)',
      url: 'https://pub.njleg.gov/bills/2020/AL21/129_.HTM',
      quotedText:
        'for taxable years beginning on or after January 1, 2021, for a taxpayer with gross income in excess of $100,000, but not more than $125,000, 50 percent of payments for a married couple filing jointly, 25 percent of payments for a married couple filing separately, or 37.5 percent of payments for an individual filing as a single taxpayer or individual determining tax pursuant to subsection a. of N.J.S.54A:2-1;',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:6-10(b)(1), as amended by P.L.2021, c.129 ($125,000–$150,000 band)',
      url: 'https://pub.njleg.gov/bills/2020/AL21/129_.HTM',
      quotedText:
        'for taxable years beginning on or after January 1, 2021, for a taxpayer with gross income in excess of $125,000, but not more than $150,000, 25 percent of payments for a married couple filing jointly, 12.5 percent of payments for a married couple filing separately, or 18.75 percent of payments for an individual filing as a single taxpayer or individual determining tax pursuant to subsection a. of N.J.S.54A:2-1',
    }, {
      kind: 'formInstruction',
      citation: 'NJ Division of Taxation, 2025 Form NJ-1040 instructions, line 28a',
      url: 'https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf',
      quotedText: 'You can exclude all or part of the income reported on line 20a if you meet the following qualifications:',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-10-06',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateNortheastExtras.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#NJ',
      'packages/engine/src/tax/stateNortheastExtras.ts#newJerseyPensionExclusion',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateTax.ts#newJerseyPensionPayments',
      'packages/engine/src/tax/stateTax.ts#newJerseyOwnerIraLine20a',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
    ],
  },

  'ri-dot-adv-2025-22-2026-deduction-and-rate-schedule': {
    title: 'Rhode Island’s TY2026 standard deduction and bracket thresholds are inflation-adjusted',
    statement:
      'For tax year 2026, Rhode Island publishes an $11,200 standard deduction for a single return and $22,400 for a married-filing-jointly return, with a uniform three-rate schedule stepping at $82,050 and $186,450 at 3.75%, 4.75%, and 5.99%. Personal exemptions, the standard-deduction phaseout calculation, unsupported filing statuses, and whole-return accuracy are outside this modeled subtotal.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'These are annually inflation-adjusted publication amounts for tax year 2026 only; later years require a later advisory. Rhode Island’s Social Security and pension modifications remain disclosed separately at `ri-gen-laws-44-30-12-social-security-and-pension-modification`.',
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, TY2026 scope',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'PROVIDENCE, R.I. – The Rhode Island Division of Taxation today provides the standard deduction amounts, tax bracket ranges, and other key items for Rhode Island Personal Income Tax for tax years beginning on or after January 1, 2026.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, standard deduction table',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Rhode Island standard deduction amounts by Tax Year Filing status 2025 2026 Single $10,900 $11,200 Married filing jointly* $21,800 $22,400 Head of household $16,350 $16,800 Married filing separately $10,900 $11,200 *Or qualifying widow or widower.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, TY2026 uniform rate schedule',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Uniform tax rate schedule for Tax Year 2026 (Personal Income Tax) Taxable income: Over But not over Pay + percent on excess of the amount over $ 0 $ 82,050 $ -- 3.75% $ 0 82,050 186,450 3,076.88 4.75% 82,050 186,450 8,035.88 5.99% 186,450',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, deduction phaseout range',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Phase-out range for standard deduction, exemption amounts by Tax Year 2025 2026 $254,250 to $283,250 $261,000 to $290,800',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#RI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'ri-44-30-2-6-high-income-surtax': {
    title: 'Rhode Island adds a surtax on taxable income over $1,000,000: 1% for 2027, 2% for 2028, 3% from 2029',
    statement:
      'The FY 2027 budget, H 7127 Sub A as amended, Article 6, section 5, adds 44-30-2.6(c)(3)(A)(I)(2): a high-income surtax on the Rhode Island taxable income of married individuals filing jointly, a qualifying widow(er), a head of household, an unmarried individual and a married individual filing separately, at 1% of Rhode Island taxable income over $1,000,000 for tax years beginning in 2027, 2% for 2028 and 3% from 2029. The threshold is the same for every filing status. Subparagraph (E)(III) indexes it for inflation from 2028 on a 2026 base year. Article 6 took effect upon passage, and the Division of Taxation’s summary of July 22, 2026 describes the surtax as enacted. The figures enacted for 2027, 2028 and 2029 (params/state/data/enacted2027.ts to enacted2029.ts) carry it as a band over $1,000,000 at 6.99%, 7.99% and 8.99%, the 5.99% top rate plus the surtax, and hold the threshold at $1,000,000, which overstates the surtax slightly from 2028 until the indexed threshold is published. The lower bands are the 2026 indexed amounts, standing in until 2027’s are published. Settled for the surtax rates and the 2027 threshold; the estate and trust surtax, the indexed threshold from 2028 and whole-return accuracy are outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The enrolled budget article is quoted because the codified section on the General Assembly site returned no page when this was verified on 2026-09-28. The bill text carries line numbers, so each quote stops at a line end and resumes after an elision.',
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 5, adding R.I. Gen. Laws §44-30-2.6(c)(3)(A)(I)(2)(i)',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        '(2) High-income surtax. (i) For tax years beginning on or after January 1, 2027, until the … a tax at one percent … (1%) of Rhode Island taxable income over one million dollars ($1,000,000).',
    }, {
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 5, §44-30-2.6(c)(3)(A)(I)(2)(ii) and (iii)',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        'separate returns and bankruptcy estates, a tax at two percent (2%) of Rhode Island taxable income … estates, a tax at three percent (3%) of Rhode Island taxable income over one million dollars',
    }, {
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 5, §44-30-2.6(c)(3)(E)(III)',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        'and 44-30-2.6(c)(3)(A)(II)(2), the base tax year and the base year shall be 2026.',
    }, {
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 6',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        'SECTION 6. This article shall take effect upon passage.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, Summary of Legislative Changes, July 22, 2026, High-Income Surtax',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-07/2026_summary_of_legislative_changes.pdf',
      quotedText:
        'imposes a surtax of 1% on personal income over $1 million for the tax year beginning January 1, 2027. For the tax year beginning January 1, 2028, the surtax will increase to 2%. For the tax year beginning January 1, 2029, the surtax will increase to 3%, where it will remain.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2027,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/data/enacted2028.ts',
      'packages/engine/src/params/state/data/enacted2029.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.RI',
      'packages/engine/src/params/state/data/enacted2028.ts#states.RI',
      'packages/engine/src/params/state/data/enacted2029.ts#states.RI',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'ri-gen-laws-44-30-12-social-security-and-pension-modification': {
    title: 'Rhode Island allows the pension modification only below its federal-AGI limits, and not for IRA distributions',
    statement:
      'Rhode Island’s pension and annuity modification, 44-30-12(c)(9), up to $50,000 of taxable pension and annuity income from tax year 2025, is allowed only to a filer at full retirement age whose federal AGI is less than the amount the Social Security modification uses in (c)(8)(i)(A) for an unmarried, head-of-household or married-separate filer and (c)(8)(i)(B) for a joint filer or qualifying widow(er): the statute starts at $80,000 and $100,000 and indexes them, and the Division of Taxation prints $107,000 and $133,750 for tax year 2025, the latest it has published. The Division’s 2025 RI-1040 instructions add that the modification does not include IRA distributions. The engine applies both: at or above the limit for the filing status the modification is zero (tax/stateEnactedLaw.ts#rhodeIslandPensionModificationAllowed, reading the limits the figures carry for the Social Security modification), and a characterized IRA distribution does not count toward it. A single filer at 67 with $150,000 of federal AGI including a $60,000 pension pays $5,772.50 for 2026; with the $50,000 cap and no AGI test the engine charged $3,397.50, and at the earlier $20,000 cap $4,822.50. Before the round-three review of 2026-09-28 this record was approximated. Settled for the AGI test and the IRA exclusion on characterized distributions; the aggregate retirement income a caller supplies without characterized distributions cannot tell a pension from an IRA and still counts both, the limits for years after 2025 are held at the 2025 amounts, and military pensions, which (c)(11) subtracts separately, are the record ri-code-44-30-12-c-11-military-pension-not-modeled. The Division’s retirement income guide excludes every kind of IRA, so an IRA converted to a Roth IRA gets no modification. Whether an in-plan Roth rollover from a 401(k), 403(b) or 457(b) plan qualifies is not determined; the engine counts it like a pension.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-1(a)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-I/44-30-1.htm',
      quotedText:
        'A Rhode Island personal income tax determined in accordance with the rates set forth in § 44-30-2 is imposed for each taxable year (which shall be the same as the taxable year for federal income tax purposes) on the Rhode Island income of every individual, estate, and trust.',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(8)(i)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(8) Modification for taxable Social Security income. (i) For tax years beginning on or after January 1, 2016: (A) For a person who has attained the age used for calculating full or unreduced Social Security retirement benefits who files a return as an unmarried individual, head of household, or married filing separate whose federal adjusted gross income for the taxable year is less than eighty thousand dollars ($80,000); or (B) A married individual filing jointly or individual filing qualifying widow(er) who has attained the age used for calculating full or unreduced Social Security retirement benefits whose joint federal adjusted gross income for the taxable year is less than one hundred thousand dollars ($100,000), an amount equal to the Social Security benefits includible in federal adjusted gross income.',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(8)(ii)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(ii) Adjustment for inflation. The dollar amount contained in subsections (c)(8)(i)(A) and (c)(8)(i)(B) of this section shall be increased annually by an amount equal to:',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(9)(i)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(9) Modification of taxable retirement income from certain pension plans or annuities. (i) For tax years beginning on or after January 1, 2017, until the tax year beginning January 1, 2022, a modification shall be allowed for up to fifteen thousand dollars ($15,000), and for tax years beginning on or after January 1, 2023, until the tax year beginning January 1, 2024, a modification shall be allowed for up to twenty thousand dollars ($20,000), and for tax years beginning on or after January 1, 2025, a modification shall be allowed for up to fifty thousand dollars ($50,000), of taxable pension and/or annuity income that is included in federal adjusted gross income for the taxable year:',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(9)(i)(A)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(A) For a person who has attained the age used for calculating full or unreduced Social Security retirement benefits who files a return as an unmarried individual, head of household, or married filing separate whose federal adjusted gross income for such taxable year is less than the amount used for the modification contained in subsection (c)(8)(i)(A) of this section an amount not to exceed $15,000 for tax years beginning on or after January 1, 2017, until the tax year beginning January 1, 2022, and an amount not to exceed twenty thousand dollars ($20,000) for tax years beginning on or after January 1, 2023, until the tax year beginning January 1, 2024, and an amount not to exceed fifty thousand dollars ($50,000) for tax years beginning on or after January 1, 2025, of taxable pension and/or annuity income includible in federal adjusted gross income; or',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(9)(i)(B)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(B) For a married individual filing jointly or individual filing qualifying widow(er) who has attained the age used for calculating full or unreduced Social Security retirement benefits whose joint federal adjusted gross income for such taxable year is less than the amount used for the modification contained in subsection (c)(8)(i)(B) of this section an amount not to exceed $15,000 for tax years beginning on or after January 1, 2017, until the tax year beginning January 1, 2022, and an amount not to exceed twenty thousand dollars ($20,000) for tax years beginning on or after January 1, 2023, until the tax year beginning January 1, 2024, and an amount not to exceed fifty thousand dollars ($50,000) for tax years beginning on or after January 1, 2025, of taxable pension and/or annuity income includible in federal adjusted gross income.',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI-1040 resident instructions, Schedule M line 1t',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2025%201040R%20Instructions%20122025.pdf',
      quotedText:
        'This decreasing modification amount should NOT include any amounts for … IRAs listed on line 4b of your Federal Form 1040 or Federal Form 1040-SR.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#RI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
      'packages/engine/src/tax/stateEnactedLaw.ts#rhodeIslandPensionModificationAllowed',
    ],
  },

  'ri-gen-laws-44-30-12-c-8-c-9-2026-modifications': {
    title: 'Rhode Island subtracts Social Security below its AGI limits at full retirement age, and up to $50,000 of pension from 2025',
    statement:
      'R.I. Gen. Laws 44-30-12(c)(8) subtracts the Social Security benefits included in federal AGI for a filer who has reached full retirement age and whose federal AGI is below $80,000 (unmarried, head of household or married filing separately) or $100,000 (joint or qualifying widow(er)), each indexed from 2000; the Division of Taxation prints $107,000 and $133,750 for tax year 2025, the latest it has published. 44-30-12(c)(9) allows a modification of up to $50,000 of taxable pension and annuity income from tax year 2025, up from $20,000 in 2023 and 2024; the ceiling is flat, and only the AGI test is indexed. The 2026 figures (params/state/data/year2026.ts) carry the Social Security modification at those limits for a filer, or on a joint return either spouse, aged 67 or older at the end of the year, which is full retirement age for everyone reaching it from 2026, and the $50,000 pension cap at the same age. The 2025 limits stand in for 2026, which overstates tax for a filer between them and the 2026 limits. On a joint return where only one spouse has reached full retirement age, the Division’s modification worksheet subtracts only that spouse’s share, the included benefits times that spouse’s gross benefits over the couple’s; the engine does the same when the plan knows each person’s benefits (tax/stateEnactedLaw.ts#rhodeIslandSocialSecurityModification), and without them subtracts the whole. Before the survey of 2026-09-28 the engine taxed the Social Security of every Rhode Island filer and capped the pension modification at $20,000. Settled for the modifications at the latest published limits; the pension modification’s own AGI test and its exclusion of IRA distributions are the record ri-gen-laws-44-30-12-social-security-and-pension-modification, and from 2027 the Social Security modification drops the age test (ri-h7127-2027-social-security-modification-without-age-test).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Full retirement age is 67 for anyone born in 1960 or later and 66 and 10 months for anyone born in 1959, so every filer who reaches it in 2026 or later is 67 by the end of that year; the age at year end is the test the engine reads.',
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(8)(i)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        '(8) Modification for taxable Social Security income. (i) For tax years beginning on or after January 1, 2016: (A) For a person who has attained the age used for calculating full or unreduced Social Security retirement benefits who files a return as an unmarried individual, head of household, or married filing separate whose federal adjusted gross income for the taxable year is less than eighty thousand dollars ($80,000); or',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(9)(i), the ceiling from tax year 2025',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        'and for tax years beginning on or after January 1, 2025, a modification shall be allowed for up to fifty thousand dollars ($50,000), of taxable pension and/or annuity income that is included in federal adjusted gross income for the taxable year:',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, Social Security modification income limits by tax year',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Filing status 2024 2025 Single $104,200 $107,000 Married filing jointly* $130,250 $133,750',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, pension modification from tax year 2025',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Starting with Tax Year 2025, if the taxpayer meets all requirements, he or she may reduce federal AGI, for Rhode Island tax purposes, by up to $50,000 of federally taxable pension/401(k)/403(b)/annuity income (via the Rhode Island modification).',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 Modification Worksheet, Taxable Social Security Income, Step 2',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-01/Social%20Security%20Worksheet_b.pdf',
      quotedText:
        'If you AND your spouse, if applicable, were born on or before 03/01/1959, enter 1.0000 on line 12 and skip lines 8 through 10.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#RI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
      'packages/engine/src/tax/stateEnactedLaw.ts#rhodeIslandSocialSecurityModification',
    ],
  },

  'ri-h7127-2027-social-security-modification-without-age-test': {
    title: 'Rhode Island drops the full-retirement-age test from its Social Security modification from 2027',
    statement:
      'The FY 2027 budget, H 7127 Sub A as amended, Article 6, section 5, ends 44-30-12(c)(8)(i) with tax year 2026 and adds (c)(8)(ii): for tax years beginning on or after January 1, 2027, an unmarried individual, head of household or married individual filing separately whose federal AGI is less than $80,000, or a joint filer or qualifying widow(er) whose joint federal AGI is less than $100,000, subtracts the Social Security benefits included in federal AGI, with no full-retirement-age test; both amounts are indexed from a 2000 base year under the renumbered (c)(8)(iii). Article 6 took effect upon passage, and the Division of Taxation’s summary of July 22, 2026 describes the change as enacted. The pension modification in (c)(9) keeps its full-retirement-age test. The figures enacted for 2027 (params/state/data/enacted2027.ts) carry the modification without the age test, at the latest limits the Division has published, $107,000 and $133,750 for tax year 2025, held until later ones are published, which slightly overstates tax for a filer between those and the indexed limits. Settled for dropping the age test; the indexed limits for later years, the pension modification’s AGI test and whole-return accuracy are outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The enrolled budget article is quoted because the codified section on the General Assembly site had not been updated when this was verified on 2026-09-28. The bill text carries line numbers, so each quote stops at a line end and resumes after an elision.',
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 5, R.I. Gen. Laws §44-30-12(c)(8)(i), as amended to end with tax year 2026',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        '(8) Modification for taxable Social Security income. … (i) For tax years beginning on or after January 1, 2016, until the tax year beginning January',
    }, {
      kind: 'statute',
      citation: '2026 H 7127 Sub A as amended, Article 6, section 5, adding R.I. Gen. Laws §44-30-12(c)(8)(ii)',
      url: 'https://webserver.rilegislature.gov/BillText/BillText26/HouseText26/H7127Aaa.pdf',
      quotedText:
        '(ii) For the tax years beginning on or after January 1, 2027: … (A) For a person who files a return as an unmarried individual, head of household, or … (B) A married individual filing jointly or individual filing qualifying widow(er) whose joint … ($100,000), an amount equal to the Social Security benefits includible in federal adjusted gross',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, Summary of Legislative Changes, July 22, 2026, Social Security Relief',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-07/2026_summary_of_legislative_changes.pdf',
      quotedText:
        'eliminates the age threshold requirement for tax years beginning on or after January 1, 2027 (while keeping the income threshold).',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, ADV 2025-22, Social Security modification income limits by tax year',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
      quotedText:
        'Filing status 2024 2025 Single $104,200 $107,000 Married filing jointly* $130,250 $133,750',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2027,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.RI',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateEnactedLaw.ts#rhodeIslandSocialSecurityModification',
    ],
  },

  'ri-code-44-30-12-c-11-military-pension-not-modeled': {
    title: 'Rhode Island subtracts a military service pension in full under 44-30-12(c)(11), with no age or income test and survivors included',
    statement:
      'For tax years beginning on or after January 1, 2023, R.I. Gen. Laws 44-30-12(c)(11) lets a taxpayer subtract the military service pension benefits included in federal adjusted gross income, with military service defined as in 20 C.F.R. 212.2, and (c)(11)(iii) keeps the (c)(11) modification, alone or with the (c)(9) pension and annuity modification, from exceeding the military service pension received. The Division of Taxation’s Publication 2026-01 says the modification has no income or age requirements, that a surviving spouse receiving the pension is also eligible, and that income claimed under it cannot also be claimed for the pension and annuity modification; the 2025 instructions report it on Schedule M line 1v and keep it off line 1t. For a Rhode Island year `characterizedRetirementDelta` subtracts the federally included amount of every pension whose source is Military retirement or Military survivor benefit (`rhodeIslandMilitaryServicePensionModification`) before the (c)(9) federal AGI test, and leaves those pensions out of the (c)(9) pool. A single filer aged 62 with 100,000 dollars of ordinary income that includes a 40,000 dollar military retirement pension has Rhode Island taxable income of 48,800 dollars after the 11,200 dollar standard deduction and pays 1,830.00 dollars for 2026; before 2026-09-30 the engine priced the pension under (c)(9) alone, which allows nothing before full retirement age, and charged 3,397.50. At 68 with 150,000 dollars, above the (c)(9) AGI limit, the filer pays 3,872.50 where the engine charged 5,772.50; at 68 with 100,000 dollars and a 30,000 dollar private pension beside the military one, the military pension comes off in full and the private one under (c)(9), and the filer pays 705.00 where the shared 50,000 dollar cap charged 1,455.00. Settled for a pension tagged Military retirement or Military survivor benefit: the tag is the taxpayer’s statement that the pension is paid for military service. The id keeps its earlier suffix; the general pension modification is registered at `ri-gen-laws-44-30-12-social-security-and-pension-modification`.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, Retirement Income Tax Guide, Section 2: Military Service Pension Modification (Publication 2026-01, tax year 2025)',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-02/PUB_2026-01_Retirement_Income_Guide.pdf',
      quotedText:
        'For tax years beginning on or after January 1, 2023, military service pensions are fully exempt from Rhode Island Personal Income Tax. R.I. Gen. Laws § 44-30-12(c)(11) allows for a modification reducing federal AGI for taxpayers receiving military service pensions. When filing a Rhode Island Personal Income Tax return, a taxpayer will be able to subtract the amount of the military service pension benefits that were included in their federal AGI.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, Retirement Income Tax Guide, Section 2: no income or age requirements (Publication 2026-01, tax year 2025)',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-02/PUB_2026-01_Retirement_Income_Guide.pdf',
      quotedText:
        'Unlike the Pension and Annuity Income Modification, there are no income or age requirements. The full amount of taxable military service pension income qualifies for this modification.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Rhode Island Division of Taxation, Retirement Income Tax Guide, Section 2: surviving spouses and the pension modification (Publication 2026-01, tax year 2025)',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-02/PUB_2026-01_Retirement_Income_Guide.pdf',
      quotedText:
        'In addition, a surviving spouse who has received military pension benefits on behalf of a spouse who served in the armed forces is also eligible for the Military Service Pension Modification. Military service pension income claimed for the Military Service Pension Modification cannot also be claimed for the Pension and Annuity Income Modification.',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI-1040 Resident booklet instructions, Schedule M line 1t, note on a military service pension',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2025%201040R%20Instructions%20122025.pdf',
      quotedText:
        'Pursuant to R.I. Gen. Laws § 44-30-12(c)(11), beginning with tax year 2023, there is a decreasing modification solely for reporting a military service pension. Accordingly, do not include any amount related to a military service pension on this line.',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(11)(i)(A)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        'For the tax years beginning on January 1, 2023, a taxpayer may subtract from federal adjusted gross income the taxpayer’s military service pension benefits included in federal adjusted gross income;',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(11)(ii)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        'As used in this subsection, the term “military service” shall have the same meaning as set forth in 20 C.F.R. § 212.2;',
    }, {
      kind: 'statute',
      citation: 'R.I. Gen. Laws §44-30-12(c)(11)(iii)',
      url: 'https://webserver.rilegislature.gov/Statutes/TITLE44/44-30/44-II/44-30-12.htm',
      quotedText:
        'At no time shall the modification allowed under this subsection alone or in conjunction with subsection (c)(9) exceed the amount of the military service pension received in the tax year for which the modification is claimed;',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2023,
    effectiveThrough: null,
    verifiedOn: '2026-09-30',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#RI',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#mapPensionSourceToStateKind',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#rhodeIslandMilitaryServicePensionModification',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ri-schedule-m-1d-railroad-benefits-not-modeled': {
    title: 'Rhode Island exempts federally included Railroad Retirement benefits on Schedule M line 1d, with no age or income test',
    statement:
      '45 U.S.C. 231m(a) forbids any state tax on an annuity or supplemental annuity under the Railroad Retirement Act, and the 2025 Rhode Island resident instructions say that under the Federal 1974 Railroad Retirement Act the entire amount of Railroad Retirement benefits included in gross income for federal income tax purposes is exempt from state income taxes, subtracted on Schedule M line 1d and kept out of the line 1t pension and annuity modification. For a Rhode Island year `characterizedRetirementDelta` subtracts the federally included amount of every pension whose source is Railroad Tier I, Railroad Tier II or Railroad Retirement Act (other) (`railroadRetirementActSubtraction`) before the 44-30-12(c)(9) federal AGI test, so the subtraction holds at any income and any age, and the three are outside the (c)(9) pool. A single filer aged 60 with 100,000 dollars of ordinary income that includes a 20,000 dollar tier II annuity has Rhode Island taxable income of 68,800 dollars after the 11,200 dollar standard deduction and pays 2,580.00 dollars for 2026; before 2026-09-30 the engine taxed the annuity like any pension and charged 3,397.50. Settled for a pension tagged with one of the three railroad sources. A railroad employer’s own plan is a private pension and is not subtracted; railroad unemployment and sickness benefits have no income type in the plan and are outside this record. The instructions quoted are for tax year 2025, and the federal statute carries the rule to later years. The Social Security and pension modifications are registered at `ri-gen-laws-44-30-12-social-security-and-pension-modification`. The id keeps its earlier suffix.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:RI',
    authority: [{
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI-1040 Resident booklet instructions, title page',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2025%201040R%20Instructions%20122025.pdf',
      quotedText:
        'The RI-1040 Resident booklet contains returns and instructions for filing the 2025 Rhode Island Resident Individual Income Tax Return.',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI-1040 Resident booklet instructions, Schedule M line 1d',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2025%201040R%20Instructions%20122025.pdf',
      quotedText:
        'Line 1d – Under the Federal 1974 Railroad Retirement Act, the entire amount of Railroad Retirement benefits included in gross income for federal income tax purposes are exempt from state income taxes.',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI-1040 Resident booklet instructions, Schedule M line 1t, note on Railroad Retirement benefits',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2025%201040R%20Instructions%20122025.pdf',
      quotedText:
        'Do not include amounts related to Railroad Retirement benefits included in your gross income for federal tax purposes on this line. These amounts should be reported on line 1d.',
    }, {
      kind: 'formInstruction',
      citation: 'Rhode Island Division of Taxation, 2025 RI Schedule M, line 1d',
      url: 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-01/2025%20RI%20Schedule%20M_w.pdf',
      quotedText:
        'Railroad Retirement benefits paid by the Railroad Retirement Board',
    }, {
      kind: 'statute',
      citation: '45 U.S.C. 231m(a)',
      url: 'https://uscode.house.gov/view.xhtml?edition=prelim&num=0&req=granuleid%3AUSC-prelim-title45-section231m',
      quotedText:
        '(a) Except as provided in subsection (b) of this section and the Internal Revenue Code of 1986 [26 U.S.C. 1 et seq.], notwithstanding any other law of the United States, or of any State, territory, or the District of Columbia, no annuity or supplemental annuity shall be assignable or be subject to any tax or to garnishment, attachment, or other legal process under any circumstances whatsoever, nor shall the payment thereof be anticipated',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2025,
    effectiveThrough: null,
    verifiedOn: '2026-09-30',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#RI',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#mapPensionSourceToStateKind',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#federalRailroadRetirementActKinds',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#railroadRetirementActSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'vt-stat-32-5830e-social-security-inclusion': {
    title: 'Vermont excludes federally taxable Social Security only below AGI thresholds',
    statement:
      'Vermont taxable income starts with federal adjusted gross income and decreases by the portion of federally taxable Social Security that section 5830e requires to be excluded. For a single, separate, head-of-household, or surviving-spouse return, all federally taxable benefits are excluded at or below $55,000 of federal AGI, reduced proportionally through $65,000, and none is excluded at or above $65,000; joint thresholds are $70,000 and $80,000. The pack\'s `taxesSocialSecurity: true` omits that low- and middle-income subtraction and therefore overstates tax for eligible retirees.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'overstatesTax',
    conventionRationale: null,
    jurisdiction: 'state:VT',
    authority: [{
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(1)(A)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(A) If the federal adjusted gross income of the taxpayer is less than or equal to $55,000.00, all federally taxable benefits received under the federal Social Security Act shall be excluded.',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(1)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(1) For taxpayers whose filing status is single, married filing separately, head of household, or surviving spouse:',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(1)(B)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(B) If the federal adjusted gross income of the taxpayer is greater than $55,000.00 but less than $65,000.00, the percentage of federally taxable benefits received under the Social Security Act to be excluded shall be proportional to the amount of the taxpayer’s federal adjusted gross income over $55,000.00, determined by:',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(1)(C)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(C) If the federal adjusted gross income of the taxpayer is equal to or greater than $65,000.00, no amount of the federally taxable benefits received under the Social Security Act shall be excluded under this section.',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(2)(A)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(A) If the federal adjusted gross income of the taxpayer is less than or equal to $70,000.00, all federally taxable benefits received under the Social Security Act shall be excluded.',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(2)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(2) For taxpayers whose filing status is married filing jointly:',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(2)(B)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(B) If the federal adjusted gross income of the taxpayer is greater than $70,000.00 but less than $80,000.00, the percentage of federally taxable benefits received under the Social Security Act to be excluded shall be proportional to the amount of the taxpayer’s federal adjusted gross income over $70,000.00, determined by:',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5830e(a)(2)(C)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05830e',
      quotedText:
        '(C) If the federal adjusted gross income of the taxpayer is equal to or greater than $80,000.00, no amount of the federally taxable benefits received under the Social Security Act shall be excluded under this section.',
    }, {
      kind: 'statute',
      citation: '32 V.S.A. §5811(21)(B)(iv)',
      url: 'https://legislature.vermont.gov/statutes/section/32/151/05811',
      quotedText:
        '(iv) the portion of certain retirement income and federally taxable benefits received under the federal Social Security Act that is required to be excluded under section 5830e of this chapter;',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Vermont Department of Taxes, Social Security Exemption',
      url: 'https://tax.vermont.gov/individuals/income-tax-returns/social-security-exemption',
      quotedText:
        'Vermont’s personal income tax exemption of Social Security benefits reduces tax liabilities mainly for lower- and middle-income Vermonters who are retired or disabled. It does this by excluding from taxable income all or part of taxable Social Security benefits reported on the federal Form 1040, U.S. Individual Income Tax Return, which are included in federal AGI.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#VT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },
  "ct-personal-exemption-and-ct-agi-schedule": {
    "title": "Connecticut personal exemption uses Connecticut AGI and discrete steps",
    "statement": "The exemption uses Connecticut adjusted gross income, not federal AGI. Each $1,000 or fraction above the filing-status threshold removes $1,000 of exemption, floored at zero. The state schedule distinguishes single, MFS, HOH, and MFJ/qualifying surviving spouse. Unknown Connecticut AGI or status cannot establish an exemption. This record covers the personal-exemption worksheet, not rate-recapture or property-tax credits.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:CT",
    "authority": [
      {
        "kind": "statute",
        "citation": "§12-702(a)(1), married filing separately",
        "url": "https://www.cga.ct.gov/current/pub/chap_229.htm",
        "quotedText": "(a)(1)(A) Any person, other than a trust or estate, subject to the tax under this chapter for any taxable year who files under the federal income tax for such taxable year as a married individual filing separately or, for taxable years commencing prior to January 1, 2000, who files income tax for such taxable year as an unmarried individual shall be entitled to a personal exemption of twelve thousand dollars in determining Connecticut taxable income for purposes of this chapter. (B) In the case of any such taxpayer whose Connecticut adjusted gross income for the taxable year exceeds twentyfour thousand dollars, the exemption amount shall be reduced by one thousand dollars for each one thousand dollars, or fraction thereof, by which the taxpayer's Connecticut adjusted gross income for the taxable year exceeds said amount. In no event shall the reduction exceed one hundred per cent of the exemption."
      },
      {
        "kind": "statute",
        "citation": "§12-702(a)(2) introductory provision and (I), single",
        "url": "https://www.cga.ct.gov/current/pub/chap_229.htm",
        "quotedText": "(2) For taxable years commencing on or after January 1, 2000, any person, other than a trust or estate, subject to the tax under this chapter for any taxable year who files under the federal income tax for such taxable year as an unmarried individual shall be entitled to a personal exemption in determining Connecticut taxable income for purposes of this chapter as follows: ... (I) For taxable years commencing on or after January 1, 2016, fifteen thousand dollars. In the case of any such taxpayer whose Connecticut adjusted gross income for the taxable year exceeds thirty thousand dollars, the exemption amount shall be reduced by one thousand dollars for each one thousand dollars, or fraction thereof, by which the taxpayer's Connecticut adjusted gross income for the taxable year exceeds said amount. In no event shall the reduction exceed one hundred per cent of the exemption."
      },
      {
        "kind": "statute",
        "citation": "§12-702(b), head of household",
        "url": "https://www.cga.ct.gov/current/pub/chap_229.htm",
        "quotedText": "(b) (1) Any person subject to tax under this chapter who files a return under the federal income tax for such taxable year as a head of household, as defined in Section 2(b) of the Internal Revenue Code, shall be entitled to a personal exemption of nineteen thousand dollars in determining Connecticut taxable income for purposes of this chapter. (2) In the case of any such taxpayer whose Connecticut adjusted gross income for the taxable year exceeds thirty-eight thousand dollars, the exemption amount shall be reduced by one thousand dollars for each one thousand dollars, or fraction thereof, by which the taxpayer's Connecticut adjusted gross income for the taxable year exceeds the said amount. In no event shall the reduction exceed one hundred per cent of the exemption."
      },
      {
        "kind": "statute",
        "citation": "§12-702(c)(1) first sentence and (2), joint and surviving spouse",
        "url": "https://www.cga.ct.gov/current/pub/chap_229.htm",
        "quotedText": "(c) (1) Any husband and wife subject to tax under this chapter for any taxable year who file a return under the federal income tax for such taxable year as married individuals filing a joint return or any person who files a return for such taxable year as a surviving spouse, as defined in Section 2(a) of the Internal Revenue Code, shall be entitled to a single personal exemption of twentyfour thousand dollars in determining Connecticut taxable income for purposes of this chapter. ... (2) In the case of any such taxpayer whose Connecticut adjusted gross income for the taxable year exceeds forty-eight thousand dollars, the exemption amount shall be reduced by one thousand dollars for each one thousand dollars, or fraction thereof, by which the taxpayer's Connecticut adjusted gross income for the taxable year exceeds the said amount. In no event shall the reduction exceed one hundred per cent of the exemption."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#CT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#connecticutPersonalExemption"
    ]
  },

  "ma-personal-exemptions-and-surtax": {
    "title": "Massachusetts personal exemptions and TY2026 surtax threshold",
    "statement": "The 2026 surtax adds 4% only to taxable income above $1,107,750. Personal exemptions are $4,400 single/MFS, $6,800 HOH and $8,800 joint, plus $700 for each qualifying age-65 taxpayer. These are personal exemptions, not a standard deduction. Full filing status and eligible-person counts are required. Short-term capital gain classification is a separate issue from this ordinary/LTCG computation.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:MA",
    "authority": [
      {
        "kind": "stateAgencyPublication",
        "citation": "Massachusetts DOR, tax rates, tax year 2026",
        "url": "https://www.mass.gov/info-details/massachusetts-tax-rates",
        "quotedText": "5.00% Tax year 2026: For income exceeding $1,107,750, there is an additional surtax of 4%."
      },
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §3(b)(1)-(3)",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section3",
        "quotedText": "an additional exemption of seven hundred dollars if the taxpayer had attained the age of sixty-five before the close of his taxable year."
      }
    ],
    "volatility": "annuallyIndexed",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#states.MA",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#massachusettsPersonalExemption"
    ]
  },

  "ma-private-pension-basis-recovery": {
    "title": "Massachusetts previously taxed contributions are recovered once",
    "statement": "For covered private retirement arrangements, Massachusetts excludes distributions until previously Massachusetts-taxed contributions have been recovered. Federal basis is not a substitute for Massachusetts basis. Opening basis, covered plan type, actual distribution and prior recoveries must be known. Account/owner basis must decrease by accepted recovery so a later year cannot recover it again.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:MA",
    "authority": [
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §2(a)(2)(F)",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section2",
        "quotedText": "Income from annuity, stock bonus, pension, profit-sharing, annuity or deferred-payment plans or contracts described in sections four hundred and three (b) or four hundred and four of the Code or individual retirement accounts, individual retirement annuities or retirement bonds described in sections four hundred and eight or four hundred and nine of the Code, until an aggregate amount of such income has been deducted under this subparagraph equal to the aggregate of all amounts previously subjected to taxation under this chapter; provided, that this subparagraph shall not apply to income from the optional retirement system established by section forty of chapter fifteen A."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#states.MA",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#massachusettsPrivateBasisTaxable"
    ]
  },

  "ma-rrb-and-public-pension-exclusions": {
    "title": "Massachusetts source-specific public, military and railroad exclusions",
    "statement": "The public-pension exclusion requires a contributory U.S./Massachusetts public system or established out-of-state reciprocal treatment. Missing jurisdiction does not prove an in-state system; noncontributory public pensions are not covered merely because they are public. Uniformed-services retired pay and qualifying survivor benefits have their own exclusion. Tier I, Tier II and specified railroad lump sums are exempt. Only federally included amounts can be removed from the federal base.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:MA",
    "authority": [
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §2(a)(2)(E)",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section2",
        "quotedText": "Income from any contributory annuity, pension, endowment or retirement fund of the United States government or the commonwealth or any political subdivision thereof including the optional retirement system established by section forty of chapter fifteen A, to which the employee has contributed, or any income received from the United States government as retirement pay for a retired member of the Uniformed Services of the United States, as defined in 10 U.S.C. section 1072, regardless of whether the retiree contributed to the retirement system, or any income received from the United States government as survivorship benefits under 10 U.S.C. sections 1431 to 1460, inclusive."
      },
      {
        "kind": "stateAgencyPublication",
        "citation": "Massachusetts DOR, railroad retirement benefits",
        "url": "https://www.mass.gov/info-details/tax-treatment-of-government-pensions-in-massachusetts",
        "quotedText": "Tier I or Tier II railroad retirement benefits are exempt from Massachusetts taxation. Railroad retirement lump-sum payments, commonly known as the insurance lump-sum payment and the residual payment, are exempt from Massachusetts taxation."
      },
      {
        "kind": "statute",
        "citation": "Mass. Gen. Laws ch.62 §3B(a)(4), reciprocal contributory public pensions",
        "url": "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter62/Section3",
        "quotedText": "any income from a contributory annuity, pension, endowment or retirement fund of any other state or any political subdivision thereof, to the extent that income from any such similar fund established under the laws of the commonwealth is not subject to taxation in such other state or political subdivision."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#states.MA",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#massachusettsRetirementAdjustment"
    ]
  },

  "nj-stat-54a-6-26-military-pension-exclusion": {
    "title": "New Jersey excludes U.S. military pension and survivor payments",
    "statement": "Qualifying U.S. military pension and military survivor benefits are excluded without an age or income cap. OPM civil-service pensions remain taxable even when military service earns pension credit. This military exclusion is separate from the income-tested ordinary pension exclusion, and the same payment must not consume both pools.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:NJ",
    "authority": [
      {
        "kind": "statute",
        "citation": "N.J.S.A.54A:6-26; P.L.2001 c.84 §1",
        "url": "https://pub.njleg.gov/bills/2000/PL01/84_.PDF",
        "quotedText": "Gross income shall not include military pension payments or military survivor's benefit payments paid to individuals by the United States with respect to service in the Armed Forces of the United States."
      },
      {
        "kind": "stateAgencyPublication",
        "citation": "NJ Division of Taxation, military pension and survivor payments",
        "url": "https://www.nj.gov/treasury/taxation/military/taxinformation.shtml",
        "quotedText": "Federal civil service pensions or annuities issued by the U.S. Office of Personnel Management are taxable in New Jersey, even if the pension or annuity is based on credit for military service."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateNortheastExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#NJ",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateNortheastExtras.ts#newJerseyMilitaryExemption"
    ]
  },

  "vt-2026-rates-standard-deduction-minimum-tax": {
    "title": "Vermont TY2026 indexed rates and deduction inputs derive from enacted CPI formulas",
    "statement": "The enacted CPI-U adjustment and completed September 2024–August 2025 window establish 2026 amounts; the final return booklet is corroboration, not a prerequisite. Standard deductions are $7,850 single/MFS, $11,800 HOH and $15,700 joint/QSS, with $5,400 per personal exemption and $1,300 per §63(f) qualification. Four full filing-status schedules retain rates 3.35%, 6.60%, 7.60% and 8.75%. Use continuous marginal arithmetic, including $18,915.55 at the MFJ top threshold. IN-114 remains explicitly preliminary. The minimum-tax comparison has its own sibling record.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:VT",
    "authority": [
      {
        "kind": "statute",
        "citation": "32 V.S.A. section 5811(21)(C)(i)-(iii), (D)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05811",
        "quotedText": "shall be adjusted annually for inflation ... using the Consumer Price Index and the same methodology as ... 26 U.S.C. § 1(f)(3)"
      },
      {
        "kind": "statute",
        "citation": "32 V.S.A. section 5822(a)(1)-(4), (b)(2)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05822",
        "quotedText": "The amounts of taxable income shown in the tables ... shall be adjusted annually for inflation by the Commissioner of Taxes"
      },
      {
        "kind": "statute",
        "citation": "26 U.S.C. section 1(f)(3)-(7)",
        "url": "https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section1&num=0&edition=prelim",
        "quotedText": "average ... as of the close of the 12-month period ending on August 31"
      }
    ],
    "volatility": "annuallyIndexed",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#VT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult"
    ]
  },

  "vt-32-5822-a-6-minimum-tax": {
    "title": "Vermont minimum tax compares ordinary tax with the adjusted 3% floor",
    "statement": "Only when federal AGI exceeds $150,000, compare ordinary income tax with 3% of federal AGI after the statutory U.S.-obligation adjustment. Exactly $150,000 does not trigger the floor. Unknown U.S.-obligation adjustment cannot be replaced by zero. Consume the year pack threshold and rate.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:VT",
    "authority": [
      {
        "kind": "statute",
        "citation": "32 V.S.A. §5822(a)(6)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05822",
        "quotedText": "If the federal adjusted gross income of the taxpayer exceeds $150,000.00, then the tax calculated under this subsection shall be the greater of the tax calculated under subdivisions (1)-(5) of this subsection or three percent of the taxpayer’s federal adjusted gross income."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateWestExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#VT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateWestExtras.ts#vermontMinimumTaxComparison"
    ]
  },

  "vt-32-5830e-retirement-election": {
    "title": "Vermont civil-service and contributory exclusion is elected against Social Security",
    "statement": "Eligible civil-service/contributory income receives up to $10,000, phased out over AGI $55,000–$65,000 single or $70,000–$80,000 joint. Other contributory public systems must be based on earnings not covered by Social Security. Elect only one of §5830e(a), (b), or (c). Military exclusion under (d) may coexist. Missing election or qualifying-system facts are incomplete, not an automatic best-of grant.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:VT",
    "authority": [
      {
        "kind": "statute",
        "citation": "32 V.S.A. §5830e(b),(c),(e)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05830e",
        "quotedText": "If the federal adjusted gross income of the taxpayer is less than or equal to $55,000.00, the first $10,000.00 of income received from the Civil Service Retirement System shall be excluded. … If the federal adjusted gross income of the taxpayer is less than or equal to $70,000.00, the first $10,000.00 of income received from the Civil Service Retirement System shall be excluded. … Other retirement income, except U.S. military retirement income pursuant to subsection (d) of this section, received by a taxpayer of this State shall be excluded pursuant to subsection (b) of this section as though the income were received from the Civil Service Retirement System and shall be subject to the limitations under subsection (e) of this section, provided that: … the income is received from a contributory annuity, pension, endowment, or retirement system of: (A) the U.S. government or a political subdivision or instrumentality of the U.S. government; (B) this State or a political subdivision or instrumentality of this State; or (C) another state or a political subdivision or instrumentality of another state; and (2) the contributory system from which the income is received was based on earnings that were not covered by the Social Security Act. … A taxpayer of this State who is eligible during the taxable year for more than one of the exclusions under subsections (a), (b), and (c) of this section shall elect only one of the exclusions for which the taxpayer is eligible."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateWestExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#VT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateWestExtras.ts#vermontCivilServiceExclusion"
    ]
  },

  "vt-32-5830e-d-military-survivor": {
    "title": "Vermont military and survivor exclusion can coexist with the civil/SS election",
    "statement": "For every filing status, included U.S. military retirement/survivor benefits are fully excluded at AGI up to $125,000, proportionally reduced over $125,000–$175,000, and zero at $175,000 or more. This exclusion may coexist with the chosen Social Security or civil-service exclusion. Unknown military source is not qualifying income.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:VT",
    "authority": [
      {
        "kind": "statute",
        "citation": "32 V.S.A. §5830e(d),(e)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05830e",
        "quotedText": "If the federal adjusted gross income of the taxpayer is less than or equal to $125,000.00, all federally taxable U.S. military retirement income and survivor benefit income shall be excluded. … If the federal adjusted gross income of the taxpayer is greater than $125,000.00 but less than $175,000.00, the percentage of federally taxable U.S. military retirement income and survivor benefit income to be excluded shall be proportional to the amount of the taxpayer’s federal adjusted gross income over $125,000.00, … If the federal adjusted gross income of the taxpayer is equal to or greater than $175,000.00, no amount of the federally taxable U.S. military retirement income and survivor benefit income received shall be excluded under this section. … A taxpayer of this State who is eligible during the taxable year for the military retirement and survivor benefit exclusion under subsection (d) of this section may elect that exclusion regardless of whether the taxpayer also elects an exclusion under subsections (a)–(c) of this section."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateWestExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#VT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateWestExtras.ts#vermontMilitaryExclusion"
    ]
  },

  "vt-32-5823-railroad-exclusion": {
    "title": "Vermont excludes federally protected railroad income once",
    "statement": "Tier I and Tier II Railroad Retirement included in the federal base are excluded from Vermont income. Remove only the federally included amount and do not duplicate a subtraction already taken elsewhere. Ordinary nonrailroad pensions do not qualify.",
    "classification": "settled",
    "contraryReading": null,
    "errorDirection": null,
    "conventionRationale": null,
    "jurisdiction": "state:VT",
    "authority": [
      {
        "kind": "statute",
        "citation": "32 V.S.A. §5823(a)(1)",
        "url": "https://legislature.vermont.gov/statutes/section/32/151/05823",
        "quotedText": "(1) income exempted from State taxation under the laws of the United States and not subtracted under subdivision 5811(21)(B)(i) of this chapter;"
      },
      {
        "kind": "formInstruction",
        "citation": "2025 Schedule IN-112 instructions, page 4, line 14, railroad retirement",
        "url": "https://tax.vermont.gov/sites/tax/files/documents/IN-112-Instr-2025.pdf",
        "quotedText": "Railroad Retirement. Enter the amount you received in 2025 for Regular Railroad Retirement Benefits (Tier 1) and Supplemental Railroad Annuity Payments (Tier 2). This income is taxable at the federal level, but exempt from Vermont income tax. If you receive Social Security that includes Tier 1 or Tier 2 benefits, enter only the portion included in your federal Adjusted Gross Income."
      }
    ],
    "volatility": "staticStatute",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateWestExtras.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#VT",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateWestExtras.ts#vermontRailroadExclusion"
    ]
  },

  "nj-hsa-state-basis-nonconformity": {
    "title": "New Jersey HSA contributions and ordinary account categories require separate state accounting",
    "statement": "IRC §223 HSA contributions have no New Jersey deduction. Add back the federal employee HSA deduction actually netted from the engine ordinary-income starting point, separately from employer contributions excluded federally. Employer/employee contribution inclusions must not duplicate amounts already in state wages. Under the explicit ordinary-category design assumption, recognize interest, dividends and realized gains with New Jersey lot basis; unrealized appreciation is not a realized gain. A cash distribution is not automatically a second income event. Unknown cash/in-kind characterization, annual activity or basis produces incomplete results. The archived 2010 agency HSA answer settles contributions, but does not settle every distribution lifecycle; A2634 is proposed, not enacted.",
    "classification": "unsettled",
    "contraryReading": "A future HSA-specific Division ruling could classify distributions independently of underlying ordinary category income.",
    "errorDirection": null,
    "conventionRationale": "Restore the federal employee HSA deduction actually netted from ordinary income, after the engine's zero floor on ordinary income, separately from excluded employer contributions not already in state wages. Apply the enumerated ordinary income categories with separate state basis and no automatic second cash-withdrawal inclusion; unknown classification remains incomplete. The official August 2010 archive index (https://www.nj.gov/treasury/taxation/enewsarc/august2010.shtml, which moved from the whatsnewarc path) lists the Summer 2010 publication under August 19, 2010, authenticating it; its headline is not operative tax authority. The original summer10.pdf URL returned HTTP 404 during the September 12, 2026 research check and again on September 23, 2026, when the whole State Tax News PDF folder was gone from nj.gov with no official copy elsewhere, so the historical quoted answer is retained with that fetch limitation rather than represented as a fresh successful download.",
    "jurisdiction": "state:NJ",
    "authority": [
      {
        "kind": "stateAgencyPublication",
        "citation": "New Jersey State Tax News, Summer 2010, p.4, Contributions to Health Savings Accounts; official archive index authenticates the preserved publication",
        "url": "https://www.nj.gov/treasury/taxation/pdf/pubs/stn/summer10.pdf",
        "quotedText": "The Division replied that the New Jersey Gross Income Tax Act does not allow any deduction for contributions made to a health savings account, which refers to an account established under IRC §223."
      },
      {
        "kind": "stateAgencyPublication",
        "citation": "NJ Division of Taxation, OBBBA and the New Jersey Gross Income Tax",
        "url": "https://www.nj.gov/treasury/taxation/individuals/obbba.shtml",
        "quotedText": "the New Jersey Gross Income Tax (GIT) has defined categories of income and deductions and is not computed based on federal adjusted gross income."
      }
    ],
    "volatility": "awaitingGuidance",
    "effectiveFrom": 2026,
    "effectiveThrough": null,
    "verifiedOn": "2026-09-12",
    "implementedBy": [
      "packages/engine/src/tax/stateTax.ts",
      "packages/engine/src/params/state/data/year2026.ts",
      "packages/engine/src/tax/stateQcdHsa.ts"
    ],
    "implementedByFunctions": [
      "packages/engine/src/params/state/data/year2026.ts#NJ",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult",
      "packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult",
      "packages/engine/src/tax/stateQcdHsa.ts#newJerseyHsaAccountAdjustment"
    ]
  },

  "nj-direct-qcd-ira-basis-treatment": {
  "title": "New Jersey direct charitable IRA transfers retain the state IRA basis calculation",
  "statement": "New Jersey independently computes the taxable portion of a traditional IRA distribution. A federal QCD exclusion is not a blanket New Jersey subtraction; the taxable transfer is determined using Worksheet C with the owner annual distribution denominator and unrecovered New Jersey contributions. Prior recoveries and all annual withdrawals must be counted once. Unknown owner basis or incomplete annual totals produce incomplete results. An exempt-obligation amount asserted on one IRA is kept when another IRA of the same owner omits the field. A negative exempt-obligation amount is rejected rather than clamped to zero. Basis rows match New Jersey regardless of case, and an asserted full liquidation is honored. A projected year with no IRA-basis evidence for an owner fills Worksheet C from the projection ledger: line 1 is the December 31 value after the year's investment return (the balance left after the year's distributions, grown as the ledger grows it), line 2 counts every IRA distribution of the year once (QCDs, other distributions and Roth conversions), and line 4b is the immediately preceding year's Part II carry (its line 4b less its line 8) plus the year's modeled contributions. The carry opens from the basis evidence of the year before the projection or from an accepted earlier projected year. With no basis evidence in any year, or a year without a Worksheet C in between, a projected QCD is detected and left incomplete and is not priced at a zero basis. A line 1 the year-end ledger does not confirm makes the year incomplete, and so does an owner whose IRA aggregate holds an IRA-funded annuity contract, which is on no ledger row and which no New Jersey authority found says how to value on line 1. An IRA held as several physical rows grows each row by its own return; a need-based draw on such an IRA, which is not split between its rows, leaves the year incomplete unless the rows grow alike. Wherever an owner's Worksheet C is computable, in evidence and projected years alike, every traditional IRA withdrawal of the owner (a QCD, an ordinary or need-based draw, an RMD or a Roth conversion) is on line 20a at its gross times the line 6 decimal, which replaces its federally included amount; the portions add to line 7, and the line 28a pension exclusion counts them (nj-stat-54a-6-10-retirement-income-exclusion). A part-year resident's withdrawals received in the New Jersey months take the whole year's decimal. Where Worksheet C is not computable, an ordinary withdrawal keeps its federal amount and a QCD stays incomplete. A1290 is proposed legislation, not a current charitable carve-out.",
  "classification": "settled",
  "contraryReading": null,
  "errorDirection": null,
  "conventionRationale": null,
  "jurisdiction": "state:NJ",
  "authority": [
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, GIT-1 & 2, January 2026, Reporting Taxable and Excludable Retirement Income and Worksheet C",
      "url": "https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1%262.pdf",
      "quotedText": "The excludable portion of a distribution is the amount that represents your previously taxed contributions to the plan."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, GIT-1 & 2, January 2026, Roth IRA conversion",
      "url": "https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1%262.pdf",
      "quotedText": "If you convert a traditional IRA to a Roth IRA, any amount from the existing IRA that would be taxable if withdrawn must be included in your income on line 20a, Form NJ-1040 or line 22, column A, Form NJ-1040NR. Residents must also report the excludable portion of the converted IRA on line 20b, Form NJ-1040."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, GIT-1 & 2, January 2026, IRA withdrawals, Total Value",
      "url": "https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1%262.pdf",
      "quotedText": "Total Value means the value of the IRA on December 31 of the tax year (including contributions made for the tax year from January 1 through April 15 of the following year), plus total IRA distributions during the tax year."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, 2025 Form NJ-1040 instructions, Worksheet C line 8",
      "url": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
      "quotedText": "Excludable portion of this year\u2019s withdrawal. Subtract line 7 from line 2. Enter here and on line 20b, Form NJ-1040."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, 2025 Form NJ-1040 instructions, line 20b IRA withdrawal",
      "url": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
      "quotedText": "IRA withdrawal. Include the amount from Worksheet C, line 8. If you converted an existing IRA to a rollover Roth IRA, report the excludable portion on this line."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, 2025 Form NJ-1040 instructions, Worksheet C line 7",
      "url": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
      "quotedText": "Taxable portion of this year\u2019s withdrawal. Multiply line 2 by decimal amount on line 6. Enter here and on line 20a, Form NJ-1040."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, 2025 Form NJ-1040 instructions, line 20a",
      "url": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
      "quotedText": "The New Jersey taxable amount may be different from the federal amount."
    },
    {
      "kind": "formInstruction",
      "citation": "NJ Division of Taxation, 2025 Form NJ-1040 instructions, line 20a, part-year residents",
      "url": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
      "quotedText": "Part-Year Residents. Include only the taxable amounts you received while you were a resident of New Jersey."
    }
  ],
  "volatility": "staticStatute",
  "effectiveFrom": 2026,
  "effectiveThrough": null,
  "verifiedOn": "2026-09-12",
  "implementedBy": [
    "packages/engine/src/tax/stateQcdHsa.ts",
    "packages/engine/src/tax/stateTax.ts",
    "packages/engine/src/params/state/data/year2026.ts",
    "packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts",
    "packages/engine/src/projection/internal/stateNjIraBasisLifecycle.ts"
  ],
  "implementedByFunctions": [
    "packages/engine/src/tax/stateQcdHsa.ts#stateDirectQcdCollectionAdjustment",
    "packages/engine/src/tax/stateQcdHsa.ts#newJerseyWorksheetCTaxableAmount",
    "packages/engine/src/tax/stateTax.ts#computeStateTaxYearResult",
    "packages/engine/src/params/state/data/year2026.ts#NJ",
    "packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#njIraOwnerPoolsForYear",
    "packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#njIraLedgerOwnerPools",
    "packages/engine/src/projection/internal/stateNjIraBasisLifecycle.ts#applyAcceptedNjIraBasisToYearFacts",
    "packages/engine/src/projection/internal/stateNjIraBasisLifecycle.ts#seedAcceptedNjIraBasisFromEvidence",
    "packages/engine/src/projection/internal/stateNjIraBasisLifecycle.ts#reconcileProjectedNjIraYearEnd",
    "packages/engine/src/tax/stateTax.ts#njIraBasisPools",
    "packages/engine/src/tax/stateTax.ts#newJerseyOwnerIraLine20a",
    "packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult"
  ]
},
  'me-mrs-36-5122-2-m-2-1-b-military-retirement-deduction': {
    title: 'Maine deducts military retirement plan benefits in full, outside the capped pension deduction',
    statement:
      'For each primary recipient of retirement plan benefits, 36 M.R.S. 5122(2)(M-2)(1) deducts the capped amount of division (a), which excludes military retirement plan benefits, plus the whole of division (b), the military retirement plan benefits included in federal adjusted gross income. Division (b) has no cap, no Social Security or railroad offset and no M-3 phaseout, and a primary recipient includes the surviving spouse of the person on whose service the benefits are based. A pension tagged Military retirement or Military survivor benefit is deducted in full and does not take room under the $49,824 division (a) maximum, which the household\u2019s other pensions keep (me-mrs-36-5122-2-m2-m3-2026-pension-deduction). Before 2026-10-07 the engine put military pay in that capped pool: a single filer with $100,000 of military pay paid $2,066.83 at 60, and one with $50,000 of military pay and a $50,000 private pension at 70 paid $1,928.45, where the law charges nothing on either. From 2026 a military retirement plan is any of the uniformed services of 37 U.S.C. 101(3).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ME',
    authority: [{
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(1)(b)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'An amount equal to the aggregate of retirement benefits under military retirement plans included in the individual’s federal adjusted gross income; and',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(2)(c)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        'For tax years beginning on or after January 1, 2026, "military retirement plan" means retirement plan benefits received as a result of service in the active or reserve components of the uniformed services of the United States as defined in 37 United States Code, Section 101(3).',
    }, {
      kind: 'statute',
      citation: '36 M.R.S. §5122(2)(M-2)(2)(e)',
      url: 'https://legislature.maine.gov/statutes/36/title36sec5122.html',
      quotedText:
        '"Primary recipient" means the individual upon whose earnings or contributions the retirement plan benefits are based or the surviving spouse of that individual.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#ME.militaryRetirementExclusion',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#militaryRetirementSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'pa-code-61-101-6-c-3-uniformed-services-retired-pay': {
    title: 'Pennsylvania does not tax a uniformed service\u2019s retired pay, at any age',
    statement:
      'Under 61 Pa. Code 101.6(c)(3), compensation does not include any retired or retainer pay of a member or former member of a uniformed service computed under 10 U.S.C. 1401, so it is not taxable at any age; the age-60 reading the pack uses for other retirement income (pa-pit-retirement-benefits-not-compensation) does not reach it. A pension tagged Military retirement is excluded in full at any age. Before 2026-10-07 the engine excluded it only from 60: a single filer with $100,000 of it paid $3,070.00 at 45 and at 55, where the law charges nothing. A Survivor Benefit Plan annuity is paid under 10 U.S.C. 1450, not computed under 1401, and whether the death-benefit rules of the same section reach it was not settled from the primary text, so a pension tagged Military survivor benefit keeps the general rule, excluded from 60.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:PA',
    authority: [{
      kind: 'regulation',
      citation: '61 Pa. Code 101.6(c)(3)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter101/s101.6.html',
      quotedText:
        '(3) Federal old age insurance benefits payable under 42 U.S.C.A. § 401, Railroad Retirement Act benefits payable under 45 U.S.C.A. § 228 or § 231 or any retired or retainer pay of a member or former member of a uniformed service computed under 10 U.S.C.A. § 1401.',
    }, {
      kind: 'regulation',
      citation: '61 Pa. Code 101.6(c)',
      url: 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter101/s101.6.html',
      quotedText: '(c) Compensation does not mean or include any of the following:',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PA.militaryRetirementExclusion',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#militaryRetirementSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },
  'nj-stat-54a-3-1-personal-exemptions': {
    title: 'New Jersey allows personal exemptions: $1,000 each taxpayer and spouse, $1,000 at 65, $1,000 blind or disabled, $6,000 veteran',
    statement:
      'N.J.S.A. 54A:3-1, as amended by P.L.2019, c.146, allows against New Jersey gross income a $1,000 exemption for the taxpayer and $1,000 for a spouse who does not file separately; $1,000 for each of them 65 or older at the close of the year; $1,000 for each blind or disabled; and $6,000 for a taxpayer who is a veteran honorably discharged or released under honorable circumstances from active duty. The engine takes them from gross income after the pension exclusion\u2019s income test, as NJ-1040 line 13 does: two regular exemptions on a joint return and one otherwise; the 65-or-older count from the claimants\u2019 dates of birth, each age read on December 31 itself, as the 2025 NJ-1040 instructions date it (65 or older on the last day of the tax year, born in 1960 or earlier, so a January 1, 1961 birthday counts from the following year); blindness from the plan\u2019s stored taxpayer eligibility and disability from a pension marked for a disabled recipient; and a veteran for the owner of a pension tagged Military retirement, not its survivor. That last is an inference the plan cannot confirm: retired pay implies service ending under honorable conditions, but a reserve or Guard retiree whose service never included active duty does not qualify, and the one-time veteran documentation is assumed filed. Not modeled: the $1,500 exemption for each dependent and the additional $1,000 for each dependent attending college, since the plan collects no dependents, and a domestic partner\u2019s exemption. A part-year resident\u2019s exemptions are prorated by the months resident under (c). Before 2026-10-07 none was modeled: a single filer at 60 with $50,000 of income paid $1,270.00, now $1,214.75; at 66, $1,159.50; a joint couple both 66, $805.00, now $735.00; a single veteran at 66 with a $30,000 military pension and $50,000 of other income, $1,270.00, now $828.00. New Jersey has no part-year return: a part-year resident files NJ-1040 for the months resident, and it taxes the income received while resident on the ordinary tax table (2025 NJ-1040 instructions). From 2026-10-07 a slice of a year split between states does the same: it keeps the table whole and prorates only the exemptions, where before it scaled the table with the months too; from 2026-10-08 it is the income received in the months resident (tax/statePartYear.ts#allocateSplitYear; the 2026 figures\u2019 partYear, tax/stateTax.ts#computeSplitYearResult). A single filer of 50 with $100,000 of ordinary income, resident six months: $2,090.03, now $1,242.38. The engine prices the rate schedule, not the table\u2019s $50 rows.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NJ',
    authority: [{
      kind: 'statute',
      citation: 'N.J.S.A. 54A:3-1(a), as amended by P.L.2019, c.146',
      url: 'https://pub.njleg.gov/bills/2018/PL19/146_.HTM',
      quotedText: 'Each taxpayer shall be allowed a personal exemption of $1,000.00 which may be taken as a deduction from his New Jersey gross income.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:3-1(b)1, 3 and 4',
      url: 'https://pub.njleg.gov/bills/2018/PL19/146_.HTM',
      quotedText:
        'For the taxpayer\'s spouse, or domestic partner as defined in section 3 of P.L.2003, c.246 (C.26:8A-3), who does not file separately - $1,000.00. … Taxpayer 65 years of age or over at the close of the taxable year - $1,000.00. … Taxpayer\'s spouse 65 years of age or over at the close of the taxable year - $1,000.00.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:3-1(b)5 and 6',
      url: 'https://pub.njleg.gov/bills/2018/PL19/146_.HTM',
      quotedText: 'Blind or disabled taxpayer - $1,000.00. … Blind or disabled spouse - $1,000.00.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:3-1(b)7',
      url: 'https://pub.njleg.gov/bills/2018/PL19/146_.HTM',
      quotedText:
        'Taxpayer who is a veteran honorably discharged or released under honorable circumstances from active duty in the Armed Forces of the United States, a reserve component thereof, or the National Guard of New Jersey in a federal active duty status, as those terms are used in N.J.S.38A:1-1 - $6,000.',
    }, {
      kind: 'statute',
      citation: 'N.J.S.A. 54A:3-1(b)2 and (c)',
      url: 'https://pub.njleg.gov/bills/2018/PL19/146_.HTM',
      quotedText:
        'For each dependent who qualifies as a dependent of the taxpayer during the taxable year for federal income tax purposes - $1,500.00. … The personal exemptions allowed under this section shall be limited to that percentage which the total number of months within a taxpayer\'s taxable year under this act bears to 12.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Form NJ-1040 instructions, line 7, Senior 65+',
      url: 'https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf',
      quotedText: 'You can claim a $1,000 exemption if you were 65 or older on the last day of the tax year (born in 1960 or earlier).',
    }, {
      kind: 'formInstruction',
      citation: '2025 Form NJ-1040 instructions, Part-Year Residents, line 30 and line 43',
      url: 'https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf',
      quotedText:
        'Part-Year Residents. There is no part-year resident return. You may have to file both Form NJ-1040 to report income you received for the part of the year you were a resident and Form NJ-1040NR if you had income from New Jersey sources for the part of the year you were a nonresident. … Part-Year Residents. Prorate the total on line 13 for the time you were a New Jersey resident and enter the amount on line 30. For this calculation, 15 days or more is considered a month. … Line 43 – Tax on Amount on Line 42 If the income on line 42 is less than $100,000, use the Tax Table on page 54. Otherwise, calculate the tax by using the Tax Rate Schedules on page 63.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#NJ.newJerseyPersonalExemptions',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
      'packages/engine/src/params/state/data/year2026.ts#NJ.partYear',
    ],
  },
} satisfies Record<string, TaxRuleRecord>
