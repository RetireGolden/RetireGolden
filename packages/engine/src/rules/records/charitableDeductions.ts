/**
 * Charitable deduction records: the section 170 percentage ceilings, the 0.5% floor
 * and its ordering, the section 68 overall limitation, and the split-interest and
 * donor-advised-fund vehicles the engine does not model.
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
export const charitableDeductionRecords = {
  'irc-170-b-1-I-half-percent-floor': {
    title: 'The 0.5% floor on an itemizer’s charitable contributions',
    statement:
      'An itemizer may deduct a charitable contribution only to the extent the aggregate of such contributions exceeds 0.5 percent of the contribution base, which 170(b)(1)(H) defines as adjusted gross income before any net operating loss carryback. Because the allowance is only of the excess, a gift at or below the floor is disallowed in full rather than merely reduced.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(I)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Any charitable contribution otherwise allowable (without regard to this subparagraph) as a deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer\'s contribution base for the taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(H)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For purposes of this section, the term "contribution base" means adjusted gross income (computed without regard to any net operating loss carryback to the taxable year under section 172).',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-05',
    implementedBy: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts',
      'packages/engine/src/tax/federalTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts#stageAnnualQcdItemizedSection170Ledger',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts#annualCharitableDeductionParameters',
      'packages/engine/src/tax/federalTax.ts#charitableAfterFloor',
    ],
  },

  'irc-170-b-1-I-floor-ordering': {
    title: 'Order of the 0.5% floor and the percentage ceiling',
    statement:
      'The 0.5% itemizer floor reduces the contribution otherwise allowable after the percentage ceiling has been applied: max(0, min(C, L) - F), never min(C - F, L).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(I)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Any charitable contribution otherwise allowable (without regard to this subparagraph) as a deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer\'s contribution base for the taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-05',
    implementedBy: ['packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts'],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts#stageAnnualQcdItemizedSection170Ledger',
    ],
  },

  'irc-170-d-1-C-floor-carryforward-gate': {
    title: 'Floor-disallowed amounts carry forward only from a year with an excess',
    statement:
      'The amount disallowed by the 0.5% floor has no independent carryover. It survives only by increasing an excess already carried forward under another carryover rule, so in a year with no percentage-limit excess it is permanently lost.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(d)(1)(C)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of any taxable year from which an excess is carried forward (determined without regard to this subparagraph) under any carryover rule, the applicable carryover rule shall be applied by increasing the excess determined under such applicable carryover rule for the contribution year (before the application of subparagraph (B)) by the amount attributable to the charitable contributions to which such rule applies which is not allowed as a deduction for the contribution year by reason of subsection (b)(1)(I).',
    }, {
      kind: 'legislativeHistory',
      citation: 'JCT, General Explanation of P.L. 119-21 (JCS-1-26)',
      // Re-pointed 2026-09-23: JCT re-issued JCS-1-26 on 2026-09-18 with its
      // errata (JCS-1R-26) bound in, under a new attachment id; the old
      // 16f5eded… PDF returns 404. The errata do not touch section 70425, and
      // the quoted passage is unchanged.
      url: 'https://www.jct.gov/getattachment/968d7e03-275e-42f1-8252-b2f4b0873a7f/s-1-26.pdf',
      quotedText:
        'If a taxpayer has excess contributions in a taxable year, the taxpayer is permitted to carry forward the amount disallowed by the 0.5 percent floor.',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-23',
    implementedBy: ['packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts'],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts#stageAnnualQcdItemizedSection170Ledger',
    ],
  },

  'irc-170-b-1-I-ii-category-waterfall': {
    title: 'Category order in which the 0.5% floor is absorbed',
    statement:
      'The floor is consumed against contribution categories in the fixed order (D), (C), (B), (E), (A), (G), so subparagraph (G) contributions absorb it last. A single-category ledger must be told the floor already consumed by earlier categories.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The stable record id retains its historical I-ii suffix. The operative citation is IRC 170(b)(1)(I), clauses (i) through (vi), as quoted below; clause (ii) alone supplies only the second category.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(I)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Any charitable contribution otherwise allowable (without regard to this subparagraph) as a deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer\'s contribution base for the taxable year. The preceding sentence shall be applied- (i) first, by taking into account charitable contributions to which subparagraph (D) applies to the extent thereof, (ii) second, by taking into account charitable contributions to which subparagraph (C) applies to the extent thereof, (iii) third, by taking into account charitable contributions to which subparagraph (B) applies to the extent thereof, (iv) fourth, by taking into account charitable contributions to which subparagraph (E) applies to the extent thereof, (v) fifth, by taking into account charitable contributions to which subparagraph (A) applies to the extent thereof, and (vi) sixth, by taking into account charitable contributions to which subparagraph (G) applies to the extent thereof.',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-05',
    implementedBy: ['packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts'],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts#stageAnnualQcdItemizedSection170Ledger',
    ],
  },

  'irc-170-p-standard-deduction-carryover': {
    title: 'Carryover generated in a standard-deduction year',
    statement:
      'A year in which the taxpayer claims the 170(p) nonitemizer deduction still generates a five-year carryover, but only for contributions exceeding the percentage-of-contribution-base ceiling. The 170(p) dollar cap is not a carryover-generating limitation, so the slice between the cap and the ceiling is permanently lost. Re-verified 2026-11-03: 170(d)(1)(A), 170(d)(1)(C)(ii) and Treas. Reg. 1.170A-10(a)(2) read as quoted, and no IRS notice, regulation or publication found addresses a carryover generated in a 170(p) year. Publication 6196 (10-2026) and the IRS one-big-beautiful-bill provisions page state only the other direction, that prior-year carryovers do not qualify for the 170(p) deduction, which the cash-contributions-made-during-the-year text already gives and the engine already follows.',
    classification: 'unsettled',
    contraryReading:
      'Practitioner literature states without qualification that unused 170(p) amounts do not carry forward, which read literally would deny a carryover even above the ceiling. That shorthand describes the 170(p) allowance itself rather than 170(d)(1), and no published source addresses the question either way. The supporting regulation still cites section 144, repealed in 1976, and no post-OBBBA authority applies it.',
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(d)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of an individual, if the amount of charitable contributions described in subsection (b)(1)(A) payment of which is made within a taxable year ... exceeds 50 percent of the taxpayer\'s contribution base for such year, such excess shall be treated as a charitable contribution described in subsection (b)(1)(A) paid in each of the 5 succeeding taxable years in order of time ...',
    }, {
      kind: 'regulation',
      citation: 'Treas. Reg. 1.170A-10(a)(2)',
      url: 'https://www.law.cornell.edu/cfr/text/26/1.170A-10',
      quotedText:
        'The carryover provisions apply with respect to contributions made during a taxable year in excess of the applicable percentage limitation even though the taxpayer elects under section 144 to take the standard deduction in that year instead of itemizing the deduction allowable in computing taxable income for that year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(d)(1)(C)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For purposes of this subparagraph, the term "carryover rule" means- (I) subparagraph (A) of this paragraph, (II) subparagraphs (C)(ii), (D)(ii), (E)(ii), and (G)(ii) of subsection (b)(1), and (III) the second sentence of subsection (b)(1)(B).',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-03',
    implementedBy: ['packages/engine/src/actions/annualQcdStandardSection170pLedger.ts'],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdStandardSection170pLedger.ts#stageAnnualQcdStandardSection170pLedger',
    ],
  },

  // --- Registered 2026-08-03 from the second research batch ---------------

  'irc-68-overall-itemized-limitation': {
    title: 'Overall limitation on itemized deductions',
    statement:
      'Itemized deductions otherwise allowable are reduced by exactly 2/37 of the lesser of those deductions or the excess of taxable income, computed without regard to section 68 and increased by those deductions, over the dollar amount at which the 37 percent bracket begins. It applies after every other limitation on an itemized deduction.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Publication 505 states the rate as 5.4 percent, which is a truncation of 2/37 (0.0540540...), not the rule. The engine computes the exact rational because the difference is roughly $5.41 per $100,000 of limitation base and this provision only bites at incomes where that is real money. Note also that the amended section has no exempt categories and no 80 percent cap, both features of the pre-2018 Pease rule, so logic ported from that era would carry forward carve-outs that no longer exist. The indexed thresholds are the starts of the 37 percent rows in Rev. Proc. 2025-32 section 4.01, quoted below. Its filing-status rows map directly to the parameter carrier: joint and surviving-spouse share one row, while head of household, unmarried individuals, and married filing separately each retain their own row. This preserves the same rate-table convention as irc-1-j-2-progressive-ordinary-rate-schedule while retaining every status-specific threshold required by section 68.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 68(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section68&num=0&edition=prelim',
      quotedText:
        'the amount of the itemized deductions otherwise allowable for the taxable year (determined without regard to this section) shall be reduced by 2/37 of the lesser of- (1) such amount of itemized deductions, or (2) so much of the taxable income of the taxpayer for the taxable year (determined without regard to this section and increased by such amount of itemized deductions) as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins with respect to the taxpayer.',
    }, {
      kind: 'statute',
      citation: 'IRC 68(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section68&num=0&edition=prelim',
      quotedText:
        'This section shall be applied after the application of any other limitation on the allowance of any itemized deduction.',
    }, {
      kind: 'irsNotice',
      citation: 'Rev. Proc. 2025-32, section 4.01, Tables 1-4',
      url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
      quotedText:
        'TABLE 1 - Section 1(j)(2)(A) –Married Individuals Filing Joint Returns and Surviving Spouses … Over $768,700 $206,583.50 plus 37% of the excess over $768,700 … TABLE 2 - Section 1(j)(2)(B) - Heads of Households … Over $640,600 $191,171 plus 37% of the excess over $640,600 … TABLE 3 - Section 1(j)(2)(C) – Unmarried Individuals (other than Surviving Spouses and Heads of Households) … Over $640,600 $192,979.25 plus 37% of the excess over $640,600 … TABLE 4 - Section 1(j)(2)(D) – Married Individuals Filing Separate Returns … Over $384,350 $103,291.75 plus 37% of the excess over $384,350',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/actions/annualSection68ItemizedDeduction.ts',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts',
      'packages/engine/src/tax/federalTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/annualSection68ItemizedDeduction.ts#buildAnnualSection68ItemizedDeductionEvidence',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts#annualCharitableDeductionParameters',
      'packages/engine/src/tax/federalTax.ts#section68Reduction',
    ],
  },

  'irc-170-b-1-C-capital-gain-property-ceiling-not-modeled': {
    title: 'The 30 percent capital-gain-property ceiling is not an input or calculation surface',
    statement:
      'Section 170(b)(1)(C) limits certain capital-gain-property contributions to 30 percent of contribution base and orders them after other charitable contributions. The Plan carries one undifferentiated nonnegative charitable amount, not the contributed property\'s gain character, the section 170(b)(1)(A) recipient status, subsection (e)(1)(B) treatment, contribution ordering, or any carryforward. No accepted Plan fact identifies a contribution to which 170(b)(1)(C) applies, so the engine produces no capital-gain-property ceiling figure; a user-entered charitable amount is not such a claim.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'the gain character of contributed property: itemizedDeductionsSchema carries one undifferentiated nonnegative charitable amount',
      'the section 170(b)(1)(A) status of the recipient organization',
      'subsection (e)(1)(B) reduction treatment for the contributed property',
      'an ordering position among the year\'s other charitable contributions',
      'a contribution carryforward balance from an earlier year',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(C)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of charitable contributions described in subparagraph (A) of capital gain property to which subsection (e)(1)(B) does not apply, the total amount of contributions of such property which may be taken into account under subsection (a) for any taxable year shall not exceed 30 percent of the taxpayer\'s contribution base for such year. For purposes of this subsection, contributions of capital gain property to which this subparagraph applies shall be taken into account after all other charitable contributions (other than charitable contributions to which subparagraph (D) applies).',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#itemizedDeductionsSchema',
    ],
  },

  'irc-170-b-1-G-cash-percentage-ceiling': {
    title: 'Sixty percent ceiling for cash gifts to public charities',
    statement:
      'Cash contributions to public charities are allowed up to 60 percent of the contribution base reduced by contributions already taken into account under 170(b)(1)(A), with the excess carried forward five years. It is a combined ceiling, not an independent bucket stacked on the 50 percent limit.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The sixty-percent rate for cash gifts to public charities dates from taxable years beginning after December 31, 2017. The amendment note quoted below shows that clause (G)(i) formerly capped such contributions at 60 percent of contribution base for taxable years beginning after December 31, 2017, and before January 1, 2026; the operative (G)(i) text in the first authority below expresses the net-of-(A) combined formula and applies for taxable years beginning after December 31, 2025 under section 70425(c). effectiveFrom is 2026 because this record states that post-amendment combined reading.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For taxable years beginning after December 31, 2017, any contribution of cash to an organization described in subparagraph (A) shall be allowed as a deduction under subsection (a) to the extent that the aggregate of such contributions does not exceed the excess of- (I) 60 percent of the taxpayer\'s contribution base for the taxable year, over (II) the aggregate amount of contributions taken into account under subparagraph (A) for such taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'If the aggregate amount of contributions described in clause (i) exceeds the applicable limitation under clause (i) for any taxable year described in such clause, such excess shall be treated (in a manner consistent with the rules of subsection (d)(1)) as a charitable contribution to which clause (i) applies in each of the 5 succeeding years in order of time.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(iii)(I)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Contributions taken into account under this subparagraph shall not be taken into account under subparagraph (A).',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(iii)(II)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For each taxable year described in clause (i), and each taxable year to which any contribution under this subparagraph is carried over under clause (ii), subparagraph (A) shall be applied by reducing (but not below zero) the contribution limitation allowed for the taxable year under such subparagraph by the aggregate contributions allowed under this subparagraph for such taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(i), Editorial Notes, Amendments, 2025, prior text',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, §70425(b)(1), amended cl. (i) generally. Prior to amendment, text read as follows: "In the case of any contribution of cash to an organization described in subparagraph (A), the total amount of such contributions which may be taken into account under subsection (a) for any taxable year beginning after December 31, 2017, and before January 1, 2026, shall not exceed 60 percent of the taxpayer\'s contribution base for such year."',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-05',
    implementedBy: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts#stageAnnualQcdItemizedSection170Ledger',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts#annualCharitableDeductionParameters',
    ],
  },

  'irc-664-charitable-remainder-trust-payout-and-character-mechanics-not-modeled': {
    title: 'Charitable remainder trust payout, remainder, and distribution-character mechanics are not modelled',
    statement:
      'Section 664 applies to charitable remainder annuity trusts and unitrusts, exempts those trusts from income tax under section 664(c)(1) except for the unrelated-business taxable income excise under section 664(c)(2), and defines their required payout and charitable-remainder conditions. RetireGolden has no charitable-remainder trust entity; no initial or annual trust property value, payout rate or amount, annuitant or life/term, remainder recipient, trust income-category or corpus balance, basis, or trustee distribution. It therefore produces neither a section 664 qualification, exemption, payout, or remainder-value figure nor a section 664(b) beneficiary income-character result. A split-interest QCD is refused before settlement instead of supplying any of those trust facts.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a charitable-remainder trust entity in planSchema',
      'initial and annual trust property value',
      'the payout rate or annuity amount',
      'the annuitant and the measuring life or term of years',
      'the remainder recipient',
      'the trust\'s income-category and corpus balances and their basis',
      'a trustee distribution event',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The 5-to-50-percent payout bounds, the 10-percent remainder tests, the four-tier distribution ordering, and the CRAT probability-of-exhaustion question all share this absent CRT entity and payout surface. The supplied text of Treas. Reg. 1.664-2 contains no probability-of-exhaustion language to quote, so that practical test is not separately registered on this source set.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 664(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        'Notwithstanding any other provision of this subchapter, the provisions of this section shall, in accordance with regulations prescribed by the Secretary, apply in the case of a charitable remainder annuity trust and a charitable remainder unitrust.',
    }, {
      kind: 'statute',
      citation: 'IRC 664(c)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        'A charitable remainder annuity trust and a charitable remainder unitrust shall, for any taxable year, not be subject to any tax imposed by this subtitle.',
    }, {
      kind: 'statute',
      citation: 'IRC 664(c)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        'In the case of a charitable remainder annuity trust or a charitable remainder unitrust which has unrelated business taxable income (within the meaning of section 512, determined as if part III of subchapter F applied to such trust) for a taxable year, there is hereby imposed on such trust or unitrust an excise tax equal to the amount of such unrelated business taxable income.',
    }, {
      kind: 'statute',
      citation: 'IRC 664(d)(1)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        '(A) from which a sum certain (which is not less than 5 percent nor more than 50 percent of the initial net fair market value of all property placed in trust) is to be paid, not less often than annually, to one or more persons (at least one of which is not an organization described in section 170(c) and, in the case of individuals, only to an individual who is living at the time of the creation of the trust) for a term of years (not in excess of 20 years) or for the life or lives of such individual or individuals,',
    }, {
      kind: 'statute',
      citation: 'IRC 664(d)(1)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        '(D) the value (determined under section 7520) of such remainder interest is at least 10 percent of the initial net fair market value of all property placed in the trust.',
    }, {
      kind: 'statute',
      citation: 'IRC 664(d)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        '(A) from which a fixed percentage (which is not less than 5 percent nor more than 50 percent) of the net fair market value of its assets, valued annually, is to be paid, not less often than annually, to one or more persons (at least one of which is not an organization described in section 170(c) and, in the case of individuals, only to an individual who is living at the time of the creation of the trust) for a term of years (not in excess of 20 years) or for the life or lives of such individual or individuals,',
    }, {
      kind: 'statute',
      citation: 'IRC 664(d)(2)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        '(D) with respect to each contribution of property to the trust, the value (determined under section 7520) of such remainder interest in such property is at least 10 percent of the net fair market value of such property as of the date such property is contributed to the trust.',
    }, {
      kind: 'statute',
      citation: 'IRC 664(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section664&num=0&edition=prelim',
      quotedText:
        'Amounts distributed by a charitable remainder annuity trust or by a charitable remainder unitrust shall be considered as having the following characteristics in the hands of a beneficiary to whom is paid the annuity described in subsection (d)(1)(A) or the payment described in subsection (d)(2)(A): (1) First, as amounts of income (other than gains, and amounts treated as gains, from the sale or other disposition of capital assets) includible in gross income to the extent of such income of the trust for the year and such undistributed income of the trust for prior years; (2) Second, as a capital gain to the extent of the capital gain of the trust for the year and the undistributed capital gain of the trust for prior years; (3) Third, as other income to the extent of such income of the trust for the year and such undistributed income of the trust for prior years; and (4) Fourth, as a distribution of trust corpus.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#planSchema',
    ],
  },

  'irc-7520-and-2522-split-interest-valuation-not-modeled': {
    title: 'Section 7520 and section 2522 split-interest valuation are not modelled',
    statement:
      'Section 7520 values annuity, life-or-term, remainder, and reversionary interests under prescribed tables and a valuation-month interest rate. Section 2522 allows the gift-tax charitable deduction for a retained-property transfer only subject to its stated conditions, including charitable-remainder, pooled-income, guaranteed-annuity, and fixed-percentage forms. RetireGolden has no transfer or valuation date, applicable section 7520 rate, trust property value, payout terms, measuring lives or term, prescribed-table factors, retained interest, gift, or gift-tax calculation, so it produces no section 7520 or section 2522 split-interest valuation or deduction figure.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a transfer date and valuation date',
      'the applicable section 7520 interest rate for the valuation month',
      'trust property value and payout terms',
      'the measuring lives or term of years',
      'the prescribed-table valuation factors',
      'a retained interest, a gift, or any gift-tax calculation surface',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 7520(a)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section7520&num=0&edition=prelim',
      quotedText:
        'For purposes of this title, the value of any annuity, any interest for life or a term of years, or any remainder or reversionary interest shall be determined- (1) under tables prescribed by the Secretary, and (2) by using an interest rate (rounded to the nearest 2/10ths of 1 percent) equal to 120 percent of the Federal midterm rate in effect under section 1274(d)(1) for the month in which the valuation date falls.',
    }, {
      kind: 'statute',
      citation: 'IRC 2522(c)(2)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section2522&num=0&edition=prelim',
      quotedText:
        'Where a donor transfers an interest in property (other than an interest described in section 170(f)(3)(B)) to a person, or for a use, described in subsection (a) or (b) and an interest in the same property is retained by the donor, or is transferred or has been transferred (for less than an adequate and full consideration in money or money\'s worth) from the donor to a person, or for a use, not described in subsection (a) or (b), no deduction shall be allowed under this section for the interest which is, or has been transferred to the person, or for the use, described in subsection (a) or (b), unless- (A) in the case of a remainder interest, such interest is in a trust which is a charitable remainder annuity trust or a charitable remainder unitrust (described in section 664) or a pooled income fund (described in section 642(c)(5)), or (B) in the case of any other interest, such interest is in the form of a guaranteed annuity or is a fixed percentage distributed yearly of the fair market value of the property (to be determined yearly).',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#planSchema',
    ],
  },

  // --- Registered 2026-08-04: the charitable and section 68 cluster --------
  //
  // The engine holds exact staged implementations of the OBBBA charitable and
  // section 68 rules under packages/engine/src/actions. The live federal-tax path
  // now applies the 0.5 percent floor, the section 68 reduction and (since
  // 2026-12-21) the 170(p) nonitemizer allowance, but still omits the 60
  // percent cash ceiling and charitable carryforward for an itemizer. Settled records in this cluster (such as the 170(p) dollar cap)
  // are pinned by those staged ledgers, not by computeFederalTax. Of the two
  // projection records below, the cash-ceiling one pins what computeFederalTax
  // still omits; the 170(p) one was settled on 2026-12-21.

  'irc-170-p-nonitemizer-deduction-dollar-cap': {
    title: 'Dollar cap on the charitable deduction of a taxpayer who does not itemize',
    statement:
      'An individual who does not elect to itemize is still allowed a charitable deduction, but only for gifts made in cash to a 170(b)(1)(A) organization and only up to $1,000, or $2,000 on a joint return. The allowance is computed without regard to 170(b)(1)(G)(ii), 170(b)(1)(I), and 170(d)(1), so the 0.5 percent floor never reduces it and no carried-forward contribution can feed it; the 60 percent ceiling of (G)(i) is not on that list and does still apply. The cap is a flat statutory figure carrying no inflation adjustment.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The engine hard-codes $1,000 and $2,000 while the codified text quoted below reads "not in excess of 1,000 ($2,000 in the case of a joint return)", with no currency symbol on the first figure. That is a compilation artifact, not a reading: Pub. L. 119-21 section 70424(a) substituted "$1,000 ($2,000" for "$300 ($600" as a single quoted fragment, and the Office of the Law Revision Counsel reports it that way in its own amendment note, which is the second authority below. The engine takes the enacted figure. The other trap here is the predecessor: this subsection carried $300 ($600 joint) for 2021 under the CARES-era rule, and code or test data ported from that era is wrong by a factor of more than three in the taxpayer’s disfavour.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(p)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of any taxable year, if the individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal to the deduction, not in excess of 1,000 ($2,000 in the case of a joint return), which would be determined under this section if the only charitable contributions taken into account in determining such deduction were contributions made in cash during such taxable year (determined without regard to subsections (b)(1)(G)(ii), (b)(1)(I), and (d)(1)) to an organization described in section 170(b)(1)(A)',
    }, {
      kind: 'statute',
      citation: 'IRC 170(p), Editorial Notes, Amendments, 2025',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'in introductory provisions, struck out "beginning in 2021" after "In the case of any taxable year" and substituted "$1,000 ($2,000" for "$300 ($600".',
    }, {
      kind: 'statute',
      citation: 'Pub. L. 119-21, sec. 70424(b) (OBBBA)',
      url: 'https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm',
      quotedText:
        'Effective Date.--The amendments made by this section shall apply to taxable years beginning after December 31, 2025.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: [
      'packages/engine/src/actions/annualQcdStandardSection170pLedger.ts',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/actions/annualQcdStandardSection170pLedger.ts#stageAnnualQcdStandardSection170pLedger',
      'packages/engine/src/tax/annualCharitableDeductionParameters.ts#annualCharitableDeductionParameters',
    ],
  },

  'irc-170-b-1-G-projection-cash-ceiling-not-applied': {
    title: 'The 60 percent ceiling on cash gifts is not applied to the projected charitable deduction',
    statement:
      'For taxable years beginning after December 31, 2017 and before January 1, 2026, clause (G)(i) capped cash gifts to public charities at 60 percent of the contribution base. For taxable years beginning after December 31, 2025, the amended (G)(i) caps them at 60 percent of the contribution base reduced by contributions already taken into account under 170(b)(1)(A). In either period (G)(ii) carries the excess forward as a contribution of the same class in each of the 5 succeeding years. Not modelled: the live tax path applies the 170(b)(1)(I) floor from 2026 onward but no percentage ceiling to an itemizer in any year (the 170(p) nonitemizer allowance, which is capped at $1,000 or $2,000, does apply the (G)(i) ceiling), and holds no carryforward state of any kind, so a household giving above the ceiling receives in one year a deduction the statute spreads across as many as six, and receives nothing in the five that follow. The ceiling is deliberately not wired ahead of the carryforward: applying it alone would disallow dollars 170(b)(1)(G)(ii) merely defers and never return them, which is a worse answer than the present one rather than a partial fix. It also treats the whole supplied figure as cash to a public charity, which the plan schema cannot contradict -- an appreciated-property gift faces a 30 percent limit under 170(b)(1)(C) and would need a category the input does not carry. How (G) coordinates with the 50 percent (A) limit in the pre-2026 period is not fully on record here.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'This is the timing case the errorDirection doc comment describes, and the sign really does turn on the year rather than being undetermined. In the gift year the engine’s deduction is too large and tax is understated; in a succeeding year when the statutory carryforward is usable, the engine’s deduction is too small because the carryforward is absent, and tax is overstated. It need not net to zero: if a carryforward remains unused through expiry, the engine’s year-one generosity is a permanent understatement. Nor is an annual projection indifferent to which year a deduction lands in, since the year decides the bracket it offsets and the capital-gain stacking threshold. Itemized deductions do not directly reduce AGI or IRMAA MAGI. effectiveFrom is 2018 because the projection gap (no percentage ceiling and no carryforward) predates the 2025 amendment: packForYear supports earlier years by using the earliest published tax parameters as a stand-in, and computeFederalTax for 2025 returns the raw gift without applying any (G)(i) cap even under the pre-amendment 60-percent-of-base reading. The amendment note quoted below preserves that historical reading without pretending the post-amendment net-of-(A) formula governed 2018. The sibling settled record irc-170-b-1-G-cash-percentage-ceiling keeps effectiveFrom 2026 because it states the current combined ceiling only; this approximated record’s broader date reflects the wider temporal scope of the live omission, not a different claim about the statute. The correct implementation lives in packages/engine/src/actions/annualQcdItemizedSection170Ledger.ts and is registered at irc-170-b-1-G-cash-percentage-ceiling; the live path does not reach it.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For taxable years beginning after December 31, 2017, any contribution of cash to an organization described in subparagraph (A) shall be allowed as a deduction under subsection (a) to the extent that the aggregate of such contributions does not exceed the excess of- (I) 60 percent of the taxpayer\'s contribution base for the taxable year, over (II) the aggregate amount of contributions taken into account under subparagraph (A) for such taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(ii)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'If the aggregate amount of contributions described in clause (i) exceeds the applicable limitation under clause (i) for any taxable year described in such clause, such excess shall be treated (in a manner consistent with the rules of subsection (d)(1)) as a charitable contribution to which clause (i) applies in each of the 5 succeeding years in order of time.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(i), Editorial Notes, Amendments, 2025, prior text',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, §70425(b)(1), amended cl. (i) generally. Prior to amendment, text read as follows: "In the case of any contribution of cash to an organization described in subparagraph (A), the total amount of such contributions which may be taken into account under subsection (a) for any taxable year beginning after December 31, 2017, and before January 1, 2026, shall not exceed 60 percent of the taxpayer\'s contribution base for such year."',
    }, {
      kind: 'statute',
      citation: 'IRC 170, Editorial Notes, Effective Date of 2025 Amendment, Pub. L. 119-21, sec. 70425(c)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Pub. L. 119–21, title VII, §70425(c), July 4, 2025, 139 Stat. 237, provided that: "The amendments made by this section [amending this section] shall apply to taxable years beginning after December 31, 2025."',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2018,
    effectiveThrough: null,
    verifiedOn: '2026-09-05',
    implementedBy: ['packages/engine/src/tax/federalTax.ts'],
    implementedByFunctions: [
      'packages/engine/src/tax/federalTax.ts#itemizedTotal',
    ],
  },

  'irc-170-p-projection-nonitemizer-deduction-not-allowed': {
    title: 'The projection allows the nonitemizer charitable deduction on top of the standard deduction',
    statement:
      'For an individual who does not elect to itemize, 63(b) defines taxable income as adjusted gross income minus a list of deductions that includes both the standard deduction and the deduction provided in section 170(p), so the nonitemizer charitable allowance is additive to the standard deduction rather than a competitor to it. 170(p) allows the deduction that cash gifts made during the year to a 170(b)(1)(A) organization would produce, up to $1,000, or $2,000 on a joint return, computed without the 0.5 percent floor of (b)(1)(I) and without any carryover from an earlier year feeding it, but still under the 60 percent ceiling of (b)(1)(G)(i): 60 percent of the contribution base, which is adjusted gross income, with no (A) contributions to subtract because (G)(iii)(I) keeps (G) contributions out of (A). Because a nonitemizer subtracts both, the household itemizes only when its itemized total exceeds the standard deduction plus this allowance. computeFederalTax applies it from 2026 on and reports it as section170pDeduction; 56(b)(1)(D) does not name it, so it stays deducted in alternative minimum taxable income, which starts, as Form 6251 line 1b does, from AGI less the deductions taken even when that is negative. What is left over is three different things: gifts the dollar cap disallows are lost, because the cap is not a carryover rule; gifts above the 60 percent ceiling may still generate a five-year carryover in a standard-deduction year, which irc-170-p-standard-deduction-carryover registers as unsettled; and the projection carries no charitable carryforward state, so it neither creates nor uses one. Settled 2026-12-21; until then the projection discarded the charitable figure whenever the standard deduction won.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The plan collects one undifferentiated charitable figure (strategies.itemizedDeductions.charitable), and section170pAllowance reads it as the itemized path already does (irc-170-b-1-G-projection-cash-ceiling-not-applied): cash given during the year to a public charity. That assumption is registered on its own as irc-170-p-projection-charitable-figure-character-assumed, an approximation that needs a fact the plan does not collect, so this record states the rule the engine applies to a qualifying gift. For 2026 the cap and the 3/5 rate come from annualCharitableDeductionParameters; later years use the same $1,000, $2,000 and 3/5 figures written in the function, because only 2026 has that carrier and the statute gives these figures no inflation adjustment, so no later year\'s published parameters carry them. Years before 2026 get nothing: no projection reaches 2021, the only earlier year with an allowance ($300, or $600 joint), and 2022 through 2025 had none. The deduction is kept out of FederalTaxDetail.deduction, which a state that adds back the federal standard or itemized deduction reads. The zero-rate gain headroom recomputes it at each candidate gain, since its 60 percent ceiling grows with AGI. The optimizer\'s linear program prices the standard deduction without it, as it prices no itemized deduction either, and the full year-by-year projection re-prices its schedule. The exact-cent ledger in packages/engine/src/actions/annualQcdStandardSection170pLedger.ts, registered at irc-170-p-nonitemizer-deduction-dollar-cap, remains the standalone staged form of the same rule.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 63(b)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section63&num=0&edition=prelim',
      quotedText:
        'In the case of an individual who does not elect to itemize his deductions for the taxable year, for purposes of this subtitle, the term "taxable income" means adjusted gross income, minus- (1) the standard deduction, (2) the deduction for personal exemptions provided in section 151, (3) any deduction provided in section 199A, (4) the deduction provided in section 170(p),',
    }, {
      kind: 'statute',
      citation: 'IRC 170(p)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of any taxable year, if the individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal to the deduction, not in excess of 1,000 ($2,000 in the case of a joint return), which would be determined under this section if the only charitable contributions taken into account in determining such deduction were contributions made in cash during such taxable year (determined without regard to subsections (b)(1)(G)(ii), (b)(1)(I), and (d)(1)) to an organization described in section 170(b)(1)(A)',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For taxable years beginning after December 31, 2017, any contribution of cash to an organization described in subparagraph (A) shall be allowed as a deduction under subsection (a) to the extent that the aggregate of such contributions does not exceed the excess of- (I) 60 percent of the taxpayer\'s contribution base for the taxable year, over (II) the aggregate amount of contributions taken into account under subparagraph (A) for such taxable year.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(G)(iii)(I)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'Contributions taken into account under this subparagraph shall not be taken into account under subparagraph (A).',
    }, {
      kind: 'statute',
      citation: 'IRC 170(b)(1)(H)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'For purposes of this section, the term "contribution base" means adjusted gross income (computed without regard to any net operating loss carryback to the taxable year under section 172).',
    }, {
      kind: 'statute',
      citation: 'IRC 56(b)(1)(D)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section56&num=0&edition=prelim',
      quotedText:
        'Standard deduction and deduction for personal exemptions not allowed … The standard deduction under section 63(c), the deduction for personal exemptions under section 151, and the deduction under section 642(b) shall not be allowed.',
    }, {
      kind: 'formInstruction',
      citation: 'Form 6251 (2025), lines 1a and 1b',
      url: 'https://www.irs.gov/pub/irs-pdf/f6251.pdf',
      quotedText:
        'Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR, line 14 … Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zero, enter as a negative amount)',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-04',
    implementedBy: ['packages/engine/src/tax/federalTax.ts'],
    implementedByFunctions: [
      'packages/engine/src/tax/federalTax.ts#computeFederalTax',
      'packages/engine/src/tax/federalTax.ts#section170pAllowance',
    ],
  },

  'irc-170-p-projection-charitable-figure-character-assumed': {
    title: 'The projection assumes the charitable figure is cash given this year to a public charity',
    statement:
      'Section 170(p) allows a household that does not itemize only the deduction its cash contributions made during the year to a 170(b)(1)(A) organization would produce. A gift of property, a gift to an organization that is not a 170(b)(1)(A) organization, and a contribution carried over from an earlier year count for nothing. The plan collects one undifferentiated charitable amount (strategies.itemizedDeductions.charitable), with no field for the kind of gift, the recipient or the year it was paid, so section170pAllowance treats the whole amount as cash given this year to a public charity and allows it up to the cap. Where any of it is not, the engine allows a deduction the statute does not and understates tax by up to the cap times the household\'s marginal rate.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale:
      'Registered in the first review round of the change that settled irc-170-p-projection-nonitemizer-deduction-not-allowed, so the assumption stays visible after that record left the approximation list. The error runs one way: every input the plan can express is either a qualifying gift, which the engine gets right, or a non-qualifying one it treats as qualifying, never the reverse. The same one-figure reading on the itemized path, where a property gift would face the 30 percent ceiling instead, is part of irc-170-b-1-G-projection-cash-ceiling-not-applied.',
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 170(p)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'In the case of any taxable year, if the individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal to the deduction, not in excess of 1,000 ($2,000 in the case of a joint return), which would be determined under this section if the only charitable contributions taken into account in determining such deduction were contributions made in cash during such taxable year (determined without regard to subsections (b)(1)(G)(ii), (b)(1)(I), and (d)(1)) to an organization described in section 170(b)(1)(A)',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-12-21',
    implementedBy: ['packages/engine/src/tax/federalTax.ts', 'packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#itemizedDeductionsSchema',
      'packages/engine/src/tax/federalTax.ts#section170pAllowance',
    ],
  },

  // --- Registered 2026-08-27: WS4c Cluster 4 (DAF vehicle) -------------------
  //
  // Cluster 3 owns the engine-behavior classification of the 170(b)(1)(C)
  // 30 percent capital-gain-property ceiling. A gift of appreciated property
  // to a DAF has no distinct percentage surface once the DAF vehicle itself
  // is absent, so that limb is not minted here.

  'irc-4966-d-donor-advised-fund-vehicle-not-modeled': {
    title: 'A donor advised fund is not a modeled contribution vehicle',
    statement:
      'A donor advised fund is a separately identified fund owned and controlled by a sponsoring organization, with respect to which the donor has only advisory privileges; a section 170 deduction for a contribution to it is allowed only under the section 170(f)(18) conditions, including the sponsoring organization\'s acknowledgment of exclusive legal control over the assets contributed. Not modelled: the Plan has no donor-advised-fund account, contribution event, grant schedule, advisory-privilege, sponsoring-organization, or exclusive-legal-control fact, so no accepted input reaches this rule. Generic itemized charitable and QCD fields are not a DAF. The 4966 taxable-distribution excise and the 4967 more-than-incidental-benefit excise turn on the same absent vehicle and are folded here rather than given records of their own. A named QCD whose charity is designated a donor-advised fund is a different surface, already refused at irc-408-d-8-B-i-qualified-recipient.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'a donor-advised-fund account: itemizedDeductionsSchema carries only a generic charitable amount',
      'a contribution event into such a fund and a grant schedule out of it',
      'the donor\'s advisory privileges',
      'the sponsoring organization',
      'the sponsoring organization\'s acknowledgment of exclusive legal control',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [{
      kind: 'statute',
      citation: 'IRC 4966(d)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section4966&num=0&edition=prelim',
      quotedText:
        'The term "sponsoring organization" means any organization which- (A) is described in section 170(c) (other than in paragraph (1) thereof, and without regard to paragraph (2)(A) thereof), (B) is not a private foundation (as defined in section 509(a)), and (C) maintains 1 or more donor advised funds.',
    }, {
      kind: 'statute',
      citation: 'IRC 4966(d)(2)(A)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section4966&num=0&edition=prelim',
      quotedText:
        'Except as provided in subparagraph (B) or (C), the term "donor advised fund" means a fund or account- (i) which is separately identified by reference to contributions of a donor or donors, (ii) which is owned and controlled by a sponsoring organization, and (iii) with respect to which a donor (or any person appointed or designated by such donor) has, or reasonably expects to have, advisory privileges with respect to the distribution or investment of amounts held in such fund or account by reason of the donor\'s status as a donor.',
    }, {
      kind: 'statute',
      citation: 'IRC 170(f)(18)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'A deduction otherwise allowed under subsection (a) for any contribution to a donor advised fund (as defined in section 4966(d)(2)) shall only be allowed if-',
    }, {
      kind: 'statute',
      citation: 'IRC 170(f)(18)(B)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170&num=0&edition=prelim',
      quotedText:
        'the taxpayer obtains a contemporaneous written acknowledgment (determined under rules similar to the rules of paragraph (8)(C)) from the sponsoring organization (as so defined) of such donor advised fund that such organization has exclusive legal control over the assets contributed.',
    }, {
      kind: 'statute',
      citation: 'IRC 4966(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section4966&num=0&edition=prelim',
      quotedText:
        'There is hereby imposed on each taxable distribution a tax equal to 20 percent of the amount thereof. The tax imposed by this paragraph shall be paid by the sponsoring organization with respect to the donor advised fund.',
    }, {
      kind: 'statute',
      citation: 'IRC 4967(a)(1)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section4967&num=0&edition=prelim',
      quotedText:
        'There is hereby imposed on the advice of any person described in subsection (d) to have a sponsoring organization make a distribution from a donor advised fund which results in such person or any other person described in subsection (d) receiving, directly or indirectly, a more than incidental benefit as a result of such distribution, a tax equal to 125 percent of such benefit. The tax imposed by this paragraph shall be paid by any person described in subsection (d) who advises as to the distribution or who receives such a benefit as a result of the distribution.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/model/plan.ts'],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#itemizedDeductionsSchema',
    ],
  },
} satisfies Record<string, TaxRuleRecord>
