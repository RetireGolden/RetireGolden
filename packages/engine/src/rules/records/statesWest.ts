/**
 * State records for the West: AK, AZ, CA, CO, HI, ID, MT, NV, NM, OR, UT, WA, WY.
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
export const westStateRecords = {
  'nv-const-10-1-9-no-personal-income-tax': {
    title: 'Nevada may not tax the personal income of a natural person',
    statement:
      'The Nevada Constitution forbids an income tax on the wages OR the personal income of natural persons, reserving to the Legislature only the income or revenue of a business conducted for profit. The bar is not confined to earned income, so a Nevada retiree\'s pension, IRA and 401(k) distributions, Social Security and capital gains are all beyond the state\'s reach. The pack models this as `hasIncomeTax: false`, which makes the whole state base zero rather than exempting income category by category.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NV',
    authority: [{
      kind: 'statute',
      citation: 'Nev. Const. art. 10, sec. 1(9)',
      url: 'https://www.leg.state.nv.us/const/nvconst.html',
      quotedText:
        'No income tax shall be levied upon the wages or personal income of natural persons. Notwithstanding the foregoing provision, and except as otherwise provided in subsection 1 of this Section, taxes may be levied upon the income or revenue of any business in whatever form it may be conducted for profit in the State.',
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
      'packages/engine/src/params/state/data/year2026.ts#NV',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },
  // ---------------------------------------------------------------------------
  // The remaining no-individual-income-tax states, researched 2026-08-05.
  //
  // Nevada, Texas and Florida were registered in the first state slice above.
  // Alaska, South Dakota, Tennessee and Wyoming are the rest of the seven, and
  // they are here in one block because they share a problem the earlier three
  // did not have: what has to be established is an ABSENCE, and an absence has
  // no operative language. There is no section to quote, because the point is
  // that no section exists.
  //
  // That splits the seven into two grades, and the grade is the most important
  // thing each record below carries:
  //
  //   Constitutional — a prohibition addressed to a natural person's income.
  //   It carries the whole claim by itself, because the legislature CANNOT
  //   levy: the absence is not a policy fact that could change between pack
  //   refreshes. Nevada, Texas and Tennessee (for earned income only).
  //
  //   Statutory absence — no imposition exists in the code. That is a fact
  //   about what is missing, so the record rests on the revenue department's
  //   or the legislature's own affirmative statement of the negative, and the
  //   state is one ordinary session away from changing. South Dakota and
  //   Wyoming, and Tennessee again for everything a retiree actually lives on.
  //
  // Alaska sits between them and closer to the top: 43.20.012(a) is not an
  // absence at all but an express statutory exclusion of individuals from the
  // only income tax Alaska has, which needs no negative inference. What it
  // lacks is permanence.
  //
  // Two of these records quote an authority that appears to CONTRADICT the
  // statement above it. That is deliberate and it is the whole reason the
  // record is trustworthy. South Dakota's constitution expressly EMPOWERS its
  // legislature to tax incomes, and Wyoming's conditions an income tax on a
  // full credit rather than barring one — so a reader who saw only "no income
  // tax" would come away believing both states are locked the way Nevada is.
  // Quoting the provision that runs the other way is what stops that, and what
  // tells the annual re-verification pass which of these five can move.
  // ---------------------------------------------------------------------------

  'ak-stat-43-20-012-a-tax-does-not-apply-to-individuals': {
    title: 'Alaska’s net income tax does not apply to an individual',
    statement:
      'Alaska has one income tax, the Alaska Net Income Tax Act of chapter 43.20, and 43.20.012(a) states in terms that the tax imposed by that chapter does not apply to an individual or to a fiduciary. What the chapter does impose, at 43.20.011(e), falls on the taxable income of every CORPORATION. So no wage, capital gain, Social Security benefit, pension, or IRA or 401(k) distribution of an Alaska individual is subject to Alaska income tax, which is what the pack encodes as `hasIncomeTax: false`. This is a stronger footing than an absence: the exclusion is enumerated, so nobody has to be persuaded that a list of impositions is exhaustive. It is a weaker footing than Nevada\'s or Texas\'s: Alaska has no constitutional bar on an income tax, and a later legislature can amend 43.20.012(a) by simple majority.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AK',
    authority: [{
      // The print-fetch URL rather than the practitioner one. akleg.gov serves
      // its statutes through an AJAX endpoint: `statutes.asp#43.20.012`
      // resolves in a browser and returns a shell to everything else, so a
      // citation to it could never be checked against the text it claims to
      // quote. This URL is the same publisher serving the same chapter, and it
      // is the one that actually contains the words below.
      kind: 'statute',
      citation: 'Alaska Stat. 43.20.012(a)',
      url: 'https://www.akleg.gov/basis/statutes.asp?media=print&type=fetch&secEnd=43.20.030',
      quotedText:
        'The tax imposed by this chapter does not apply to (1) an individual; (2) a fiduciary;',
    }, {
      // Quoted so the record is not read as "Alaska has no income tax". It has
      // one; individuals are excluded from it. Without this the reader cannot
      // tell whether the exclusion above is the whole chapter or a carve-out
      // from something broader.
      kind: 'statute',
      citation: 'Alaska Stat. 43.20.011(e)',
      url: 'https://www.akleg.gov/basis/statutes.asp?media=print&type=fetch&secEnd=43.20.030',
      quotedText:
        'There is imposed for each taxable year upon the entire taxable income of every corporation derived from sources within the state a tax computed as follows:',
    }],
    volatility: 'staticStatute',
    // Not 1981. The individual tax was dismantled in two steps — 43.20.010 in
    // 1975 and the rate schedules that had moved to 43.20.011(a)-(d) in 1980 —
    // and neither session law is published on akleg.gov in any form. The only
    // evidence of either is the codifier's bracketed note in the current
    // statute, which this record deliberately does not quote: akleg.gov serves
    // latin-1, so the section sign in "[Repealed, § 13 ch 70 SLA 1975.]" cannot
    // survive as text and a quote carrying it could never be verified. A start
    // year inferred from a repeal nobody can read is a guess.
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#AK',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'wy-stat-39-12-101-no-state-or-local-income-tax': {
    title: 'Wyoming levies no income tax, and no local one is possible',
    statement:
      'Wyoming\'s entire statutory income tax chapter is one section, and it imposes nothing. Title 39 chapter 12 consists of 39-12-101 alone, which preempts the field of income, earning and wage-based taxation to the state and forbids every county, city, town and other political subdivision to impose, levy or collect one. So the state-level negative the pack carries as `hasIncomeTax: false` is a statutory absence — the field is simply empty — while the LOCAL negative is affirmative, quotable and stronger: no Wyoming local income tax can exist, whatever rate a caller supplies. Article 15, section 18 of the Wyoming Constitution does not change the first half. It is not a prohibition but a condition on imposition: no income tax without a full credit for the sales, use and ad valorem taxes the same taxpayer paid that year. That is a severe practical deterrent and a legal presupposition that an income tax MAY be imposed, so Wyoming, like South Dakota, is one session away from changing.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:WY',
    authority: [{
      // The whole chapter, quoted in full. The line after it in the title is
      // "CHAPTER 13 - AD VALOREM TAXATION"; the former income tax chapter is
      // printed as "39-7-101. Repealed By Laws 1998, ch. 5, § 4."
      kind: 'statute',
      citation: 'Wyo. Stat. § 39-12-101',
      url: 'https://www.wyoleg.gov/statutes/compress/title39.pdf',
      quotedText:
        'The state of Wyoming does hereby preempt for itself the field of imposing and levying income taxes, earning taxes, or any other form of tax based on wages or other income and no county, city, town or other political subdivision shall have the right to impose, levy or collect such taxes.',
    }, {
      // Quoted for what it is NOT. "No tax shall be imposed upon income
      // WITHOUT allowing full credit" is a condition, and a reader told only
      // that Wyoming has a constitutional provision about income tax would
      // reasonably assume a bar.
      kind: 'statute',
      citation: 'Wyo. Const. art. 15, § 18',
      url: 'https://sos.wyo.gov/Forms/Publications/WYConstitution.pdf',
      quotedText:
        'No tax shall be imposed upon income without allowing full credit against such tax liability for all sales, use, and ad valorem taxes paid in the taxable year by the same taxpayer to any taxing authority in Wyoming.',
    }],
    volatility: 'staticStatute',
    // The pack year, for South Dakota's reason: no primary source was found
    // establishing when Wyoming last levied an individual income tax or whether
    // it ever did. 39-12-101 states no operative date of its own.
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#WY',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetail',
    ],
  },

  // ---------------------------------------------------------------------------
  // Arizona — 2026-08-05.
  //
  // Two things about these citations, said once.
  //
  // The URL for the rate is load-bearing and counter-intuitive. Laws 2021
  // chapters 411 and 412 both amended A.R.S. 43-1011 and were never blended, so
  // azleg publishes two versions of the section. `/ars/43/01011.htm` — the URL
  // any reasonable citation would reach for — is the chapter 411 version, whose
  // rate table stops at the 2019-2021 graduated schedule and never prints
  // paragraph 9. The 2.5% flat rate is only on `/ars/43/01011.01.htm`. The
  // `.01` is a versioning artifact in the filename; there is no A.R.S.
  // 43-1011.01.
  //
  // And azleg publishes no session-law history for most of Title 43. Only
  // 43-1011's two versions carry a source note, so the effective years on the
  // records below rest on each statute's own "for taxable years beginning from
  // and after" language where it has one, and otherwise on the year the current
  // text is known to have been operative. Where a record would want a
  // `legislativeHistory` authority there is nothing on the host to point at.
  // ---------------------------------------------------------------------------

  'ars-43-1011-a-9-flat-rate': {
    title: 'Arizona taxes individual income at a flat 2.5%',
    statement:
      'A.R.S. 43-1011(A)(9) imposes a single rate of 2.5% on Arizona taxable income, with no graduated bands and no dependence on filing status. The paragraph is conditioned on the revenue notice of 43-243(B)(2); that notice was given, 43-243(D) directs the department to use paragraph 9 from the following taxable year, and 43-243(E) makes the notice a one-time event, so the rate cannot ratchet back. The department has applied 2.5% since tax year 2023 and the 2025 return still computes tax as 2.5% of line 45. The pack carries a single bracket at 2.5% for both filing statuses.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1011(A)(9)',
      url: 'https://www.azleg.gov/ars/43/01011.01.htm',
      quotedText:
        'Subject to subsection F of this section, for taxable years beginning from and after December 31 of the year in which notice is provided to the department pursuant to section 43-243, subsection B, paragraph 2, the tax is 2.5% of taxable income.',
    }, {
      kind: 'statute',
      citation: 'A.R.S. 43-243(D)',
      url: 'https://www.azleg.gov/ars/43/00243.htm',
      quotedText:
        'On receipt of the notice required pursuant to subsection B, paragraph 2 of this section, the department shall use the tax rates provided in section 43-1011, subsection A, paragraph 9 for taxable years beginning from and after December 31 of the year in which the notice required pursuant to subsection B, paragraph 2 of this section is received.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140, line 46',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText: '46 Tax: Multiply line 45 by 2.5% (.025). Enter the result',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2023,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetail',
    ],
  },

  'ars-43-1041-standard-deduction-published-amount': {
    title: 'Arizona’s standard deduction is its own amount, indexed in the federal manner',
    statement:
      'A.R.S. 43-1041(A) prescribes Arizona’s own standard deductions, and 43-1041(H) directs the department to adjust those amounts for inflation "in the same manner in which" the federal basic standard deduction is adjusted under IRC 63. That is a borrowed method, not an incorporated amount: no provision of Title 43 says the Arizona deduction equals the federal one, and 43-105(A) excludes from Arizona’s conformity any change to the Code enacted after January 1, 2026 (for taxable years beginning after December 31, 2025). The pack therefore carries Arizona’s published figures — $15,750 single and $31,500 joint for 2025, the most recent the department has published — with NO `standardDeductionConformity` tag, which is also what keeps the federal age-65 additional standard deduction off the Arizona base, since Arizona grants no such addition. Arizona was tagged `federal` until 2026-08-05; the published amounts have in fact equalled the federal basic deduction in every year checked, but that is administrative practice rather than Arizona law, and the tag was importing a federal age-65 amount alongside it. A part-year resident’s Form 140PY taxes the Arizona taxable income at 2.5% (line 56) and allows the whole standard deduction (2025 instructions: “The standard deduction is not prorated”), while the exemptions are multiplied by the Arizona income ratio (line 51). From 2026-10-07 a slice of a year split between states keeps the whole deduction, where before it prorated it by months. From 2026-10-08 the slice is the income received in the months resident, a dated distribution in the slice of its month and the rest by the months (tax/statePartYear.ts#allocateSplitYear); the exemptions take the line 27 ratio, Arizona gross income over federal AGI; and the $2,500 government pension subtraction keeps its whole cap against the pension in the Arizona column (the 2026 figures’ partYear, tax/stateTax.ts#computeSplitYearResult). With $100,000 of ordinary income spread evenly and a $40,000 Roth conversion in the six months resident, a single filer of 50 pays $1,856.25, or $856.25 with the conversion in the other state’s months, where the months share of the income gave $1,356.25 either way. A single filer of 50 with $100,000 of ordinary income, resident six months: $1,053.13, now $856.25.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1041(A)(1)',
      url: 'https://www.azleg.gov/ars/43/01041.htm',
      quotedText:
        'In the case of a single person or a married person filing separately, the standard deduction is $15,750, subject to subsection H of this section.',
    }, {
      kind: 'statute',
      citation: 'A.R.S. 43-1041(H)',
      url: 'https://www.azleg.gov/ars/43/01041.htm',
      quotedText:
        'For each taxable year beginning from and after December 31, 2019, the department shall adjust the dollar amounts prescribed by subsection A, paragraphs 1, 2 and 3 of this section for inflation in the same manner in which the federal basic standard deduction is adjusted for inflation pursuant to section 63 of the internal revenue code.',
    }, {
      kind: 'statute',
      citation: 'A.R.S. 43-105(A)',
      url: 'https://www.azleg.gov/ars/43/00105.htm',
      quotedText:
        'For the purposes of computing income tax pursuant to this title, for taxable years beginning from and after December 31, 2025, "internal revenue code" means the United States internal revenue code of 1986, as amended, in effect on January 1, 2026, including those provisions that became effective during 2025 with the specific adoption of all retroactive effective dates, but excluding any changes to the code enacted after January 1, 2026.',
    }, {
      // The published dollar amounts, from the short form's own deduction line
      // rather than from the booklet's "What's New" bullet list, which reflows
      // through a two-column page and cannot be quoted as printed.
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140A, line 18',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        '18 Standard deduction: If you checked filing status box 4 enter $31,500; box 5 enter $23,625; or box 6 or 7 enter $15,750.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Form 140PY instructions, lines 51, 53 and 56',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140PYi.pdf',
      quotedText:
        'Line 51 - Prorated Exemptions Multiply the amount on line 50 by the Arizona income ratio from line 27 and enter the result. … Line 56 - Tax Amount Multiply line 55 by 2.5% (.025) and enter the result. … Tax Tip: The standard deduction is not prorated.',
    }],
    // The amount moves every year under (H) even though the mechanism is
    // statutory, so this falls due with the autumn figures rather than on the
    // annual statutory pass.
    volatility: 'annuallyIndexed',
    effectiveFrom: 2020,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/params/state/data/year2026.ts#AZ.partYear',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
    ],
  },

  'ars-43-1022-10-social-security-railroad-exclusion': {
    title: 'Arizona subtracts every federally taxable Social Security dollar',
    statement:
      'A.R.S. 43-1022(10) subtracts from Arizona gross income the amount included in federal adjusted gross income under IRC 86 — Social Security and railroad retirement benefits — with no income threshold, age condition or cap; Form 140 line 30 uses the same scope for taxpayers who included such social security or railroad retirement benefits on the federal return. The pack expresses it as `taxesSocialSecurity: false`, so no federally taxable benefit dollar reaches the 2.5% rate at any income level.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1022(10)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'The amount included in federal adjusted gross income pursuant to section 86 of the internal revenue code, relating to taxation of social security and railroad retirement benefits.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 30',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'If you included such social security or railroad retirement benefits as income on your federal return, use line 30 to subtract this income.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'ars-43-1022-26-uniformed-services-exclusion': {
    title: 'Arizona excludes uniformed-services retired and retainer pay in full',
    statement:
      'For taxable years beginning after December 31, 2020, A.R.S. 43-1022(26)(c) subtracts from Arizona gross income the full amount of benefits, annuities and pensions received as retired or retainer pay of the uniformed services of the United States — no cap, no age condition, no phase-out — where the same paragraph capped the subtraction at $2,500 through 2018 and $3,500 for 2019 and 2020. The department extends it to each spouse on a joint return and to a surviving spouse receiving payments from the uniformed services. The pack expresses it by listing AZ in `PUBLIC_PENSION_OVERRIDES` as `{ kind: \'full\' }`, which is also what stops the public rule being copied onto private retirement income: Arizona subtracts nothing for a private pension or an IRA, and must keep subtracting nothing.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1022(26)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'Benefits, annuities and pensions received as retired or retainer pay of the uniformed services of the United States in amounts as follows: (a) For taxable years through December 31, 2018, an amount totaling not more than $2,500. (b) For taxable years beginning from and after December 31, 2018 through December 31, 2020, an amount totaling not more than $3,500. (c) For taxable years beginning from and after December 31, 2020, the full amount received.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 29b',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'If you received benefits, annuities and pensions as retired or retainer pay of the uniformed services of the United States, you may subtract 100% of the amount you received. If you are married and filing a joint return and both you and your spouse each received such income, each spouse may subtract 100% of the amount received. If you are the surviving spouse of a deceased military veteran, and are receiving payments from the uniformed services of the United States, you may exclude 100% of the payments you received.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PUBLIC_PENSION_OVERRIDES',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ars-43-1022-no-private-retirement-exclusion': {
    title: 'Arizona grants no exclusion for a private pension, annuity or IRA distribution',
    statement:
      'The subtractions that turn Arizona gross income into Arizona adjusted gross income are the closed enumeration of A.R.S. 43-1022. Two of its paragraphs reach retirement income — uniformed-services retired pay under (26) and government pensions under (2) — and none of them reaches a private pension, a commercial annuity, or a distribution from a traditional IRA or 401(k), so that income is taxed in full at 2.5%. The pack keeps `retirementPrivate` at `{ kind: \'none\' }`, and the entry for Arizona in `PUBLIC_PENSION_OVERRIDES` leaves `retirementRuleShared` false, so the public bucket’s exclusion cannot spill onto the private one.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      // A negative claim's evidence is the closedness of the enumeration. The
      // opening line makes the list exhaustive; the return's own subtraction
      // line for pensions names only the government ones.
      kind: 'statute',
      citation: 'A.R.S. 43-1022',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'In computing Arizona adjusted gross income, the following amounts shall be subtracted from Arizona gross income:',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140, line 29a',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        '29a Exclusion for federal, Arizona state or local government pensions (up to $2,500 per taxpayer)',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ars-43-1022-2-government-pension-exclusion': {
    title: 'Arizona caps a civil-service pension subtraction at $2,500, and the modeled state rules exempt it in full',
    statement:
      'A.R.S. 43-1022(2) subtracts benefits, annuities and pensions "in an amount totaling not more than $2,500" received from the federal civil-service and foreign-service retirement systems and any other retirement system established by federal law other than uniformed-services retired pay, and from the Arizona State Retirement System, the Corrections Officer Retirement Plan, the Public Safety Personnel Retirement System, the Elected Officials\' Retirement Plan, the Arizona Board of Regents and community-college optional programs, and county, city or town plans. Each spouse may claim their own $2,500, and a public pension from another state qualifies for nothing. Not modelled. `retirementPublic` is one flag covering every public pension the input model can carry, and it is set to `full` for the sake of 43-1022(26)’s uniformed-services exclusion, so a federal, Arizona state or Arizona local government pension is exempted outright when Arizona exempts only $2,500 of it. The error runs toward the taxpayer: an Arizona civil-service retiree is shown a state tax lower than they owe, by 2.5% of everything above $2,500.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1022(2)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'Benefits, annuities and pensions in an amount totaling not more than $2,500 received from one or more of the following: (a) The United States government service retirement and disability fund, the United States foreign service retirement and disability system and any other retirement system or plan established by federal law, except retired or retainer pay of the uniformed services of the United States that qualifies for a subtraction under paragraph 26 of this section.',
    }, {
      kind: 'statute',
      citation: 'A.R.S. 43-1022(2)(b)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'The Arizona state retirement system, the corrections officer retirement plan, the public safety personnel retirement system, the elected officials\' retirement plan, an optional retirement program established by the Arizona board of regents under section 15-1628, an optional retirement program established by a community college district board under section 15-1451 or a retirement plan established for employees of a county, city or town in this state.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 29a',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'If you received pension income from any of the sources listed below, subtract the amount you received or $2,500, whichever is less.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 29a, each-spouse amount',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'If both you and your spouse receive such pension income, each spouse may subtract the amount received or $2,500, whichever is less.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 29a, out-of-state public pensions',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'NOTE: Public retirement pensions from states other than Arizona do not qualify for this subtraction.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/types.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PUBLIC_PENSION_OVERRIDES',
      'packages/engine/src/params/state/types.ts#StateRetirementExclusion',
      'packages/engine/src/tax/stateTax.ts#retirementExclusion',
    ],
  },

  'ars-43-1022-22-long-term-capital-gain-subtraction': {
    title: 'Arizona subtracts 25% of long-term gain on a post-2011 asset only',
    statement:
      'A.R.S. 43-1022(22) subtracts a share of net long-term capital gain included in federal adjusted gross income, but only gain "derived from an investment in an asset acquired after December 31, 2011", and subdivision (c) sets that share at twenty-five percent for taxable years after 2014 while adding that no subtraction is allowed at all where the acquisition date cannot be verified. The pack carries `capitalGainsTaxablePct: 75`, which is right for an asset bought after 2011 and wrong for one bought before. Not modelled: the engine holds no acquisition date for the position a gain came from, so it applies the seventy-five percent inclusion to every Arizona gain, including one on a long-held pre-2012 holding that Arizona taxes in full. The error runs toward the taxpayer on exactly the households most likely to have one — a retiree realizing a position held for fifteen years — at 2.5% of the quarter Arizona does not exclude.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1022(22)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'An amount of any net long-term capital gain included in federal adjusted gross income for the taxable year that is derived from an investment in an asset acquired after December 31, 2011, as follows:',
    }, {
      kind: 'statute',
      citation: 'A.R.S. 43-1022(22)(c)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText:
        'For taxable years beginning from and after December 31, 2014, twenty-five percent of the net long-term capital gain included in federal adjusted gross income. For the purposes of this paragraph, a transferee that receives an asset by gift or at the death of a transferor is considered to have acquired the asset when the asset was acquired by the transferor. If the date an asset is acquired cannot be verified, a subtraction under this paragraph is not allowed.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140 instructions, Line 24',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText:
        'You may subtract 25% (.25) of any net long-term capital gain included in your federal adjusted gross income that is derived from an investment in an asset acquired after December 31, 2011.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2015,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/types.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#AZ.capitalGainsTaxablePct',
      'packages/engine/src/params/state/types.ts#StateTaxParams',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'ars-43-1023-e-age-65-exemption': {
    title: 'Arizona’s age-65 relief is a flat $2,100 exemption the state tax parameters do not model',
    statement:
      'A.R.S. 43-1023(E) allows an exemption of $2,100 to a taxpayer who has attained age 65 before the close of the taxable year, and a second $2,100 for a spouse who has on a joint return. It reaches the return through 43-1022(1), which subtracts the 43-1023 exemptions from Arizona gross income — so it sits above the deduction line, and it is not an addition to the standard deduction. Nothing in 43-1023 indexes it. Not modelled: the pack has one age-65 field, `standardDeductionAge65Addition`, and `conformStateStandardDeduction` attaches it only to a state whose deduction IS the federal one, which Arizona’s is not. So an Arizona household aged 65 or over is charged 2.5% on $2,100 per person that Arizona exempts. Modelling it through the conformity tag was the alternative and is worse: that path attaches the FEDERAL age-65 addition, a different figure under a different statute, indexed every year while Arizona’s $2,100 is frozen, so the gap between the two would widen in every projected year of a plan.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'overstatesTax',
    conventionRationale: null,
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'A.R.S. 43-1023(E)',
      url: 'https://www.azleg.gov/ars/43/01023.htm',
      quotedText:
        'A taxpayer is allowed an exemption of $2,100: 1. If the taxpayer has attained sixty-five years of age before the close of the taxable year filing a separate or joint return and the taxpayer is not claimed as a dependent by another taxpayer. 2. For the taxpayer\'s spouse if the spouse has attained sixty-five years of age before the close of the taxable year, a joint return is filed and the spouse is not a dependent of another taxpayer.',
    }, {
      // Where the exemption enters the return, and why it is not a deduction:
      // 43-1022(1) subtracts it from Arizona GROSS income, so it is gone before
      // 43-1001(11) reaches taxable income by taking the article 4 deductions
      // off Arizona adjusted gross income. 43-1001 is not cited alongside it
      // because that page carries under 1,600 characters of text and the quote
      // verifier cannot tell so short a document from a shell page.
      kind: 'statute',
      citation: 'A.R.S. 43-1022(1)',
      url: 'https://www.azleg.gov/ars/43/01022.htm',
      quotedText: 'The amount of exemptions allowed by section 43-1023.',
    }, {
      kind: 'formInstruction',
      citation: '2025 Arizona Form 140, line 38',
      url: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2025_140Booklet.pdf',
      quotedText: '38 Age 65 or over: Multiply the number in box 8 by $2,100',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2021,
    effectiveThrough: null,
    verifiedOn: '2026-08-05',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  // ---------------------------------------------------------------------------
  // WS4d Batch A — 2026-08-27.
  //
  // These records deliberately cover only the parts of the Batch A packs whose
  // staged primary texts carry operative language. The CA, CO, DC, and GA
  // records below use the refreshed sources; they are not reconstructed from
  // the old matrix. Alabama is registered separately below from the 2025 Form
  // 40 booklet and the DOR individual-income-tax page (verified 2026-08-28).
  // ---------------------------------------------------------------------------

  'ars-43-1022-35-federal-senior-deduction-subtraction': {
    title: 'Arizona subtracts the federal senior deduction for 2025 to 2028',
    statement:
      'Laws 2026, ch. 140 (H.B. 4168, signed June 13, 2026) adds A.R.S. 43-1022(35): for taxable years beginning from and after December 31, 2024, Arizona subtracts, to the extent not already excluded, the amount deducted for a qualified individual under IRC 151(d)(5)(C), the federal senior deduction of $6,000 for each person 65 or older, reduced by 6% of modified AGI above $75,000 ($150,000 joint). Section 35(A) makes the change retroactive to 2025, and 43-105 now adopts the Internal Revenue Code as in effect on January 1, 2026, under which the federal deduction is allowed only for taxable years beginning before 2029, so the subtraction ends after 2028. The 2026 figures (params/state/data/year2026.ts) mark Arizona as subtracting the federal senior deduction, and the engine subtracts the same federal figure it computes for the return (irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out), which is zero from 2029. Before the survey of 2026-09-28 it did not, overstating Arizona tax by $150 for each person 65 or older below the phase-out. Settled for the subtraction; Arizona’s own $2,100 age-65 exemption is the separate record ars-43-1023-e-age-65-exemption.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The session law’s markup renders the reference to section 151 with spaces inside the parentheses, so the quote elides it.',
    jurisdiction: 'state:AZ',
    authority: [{
      kind: 'statute',
      citation: 'Laws 2026, ch. 140 (H.B. 4168), section 15, adding A.R.S. 43-1022(35)',
      url: 'https://www.azleg.gov/legtext/57leg/2R/laws/0140.htm',
      quotedText:
        '35. For taxable years beginning from and after December 31, 2024, to the extent not already excluded from Arizona gross income under the internal revenue code, the amount deducted for a qualified individual under section 151 … of the internal revenue code. 36. For taxable years beginning from and after December 31, 2024 through December 31, 2025',
    }, {
      kind: 'statute',
      citation: 'Laws 2026, ch. 140 (H.B. 4168), section 12, A.R.S. 43-105(A)',
      url: 'https://www.azleg.gov/legtext/57leg/2R/laws/0140.htm',
      quotedText:
        'For the purposes of computing income tax pursuant to this title, for taxable years beginning from and after December 31, 2025, "internal revenue code" means the United States internal revenue code of 1986, as amended, in effect on January 1, 2026',
    }, {
      kind: 'statute',
      citation: 'Laws 2026, ch. 140 (H.B. 4168), section 35(A)',
      url: 'https://www.azleg.gov/legtext/57leg/2R/laws/0140.htm',
      quotedText:
        'Sec. 35. Retroactivity A. Sections 42-1001, 43-105, 43-1022, 43-1041, 43-1121 and 43-1122, Arizona Revised Statutes, as amended by this act, apply retroactively to taxable years beginning from and after December 31, 2024.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2028,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AZ',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateEnactedLaw.ts#federalSeniorDeductionSubtraction',
    ],
  },

  'ca-ftb-2026-540-es-standard-deduction': {
    title: 'California\'s 2026 estimated-tax worksheet lists $5,706/$11,412 standard deductions',
    statement:
      'California FTB\'s 2026 estimated-tax worksheet lists a $5,706 standard deduction for single/MFS and $11,412 for MFJ/HOH/QSS. The pack stores those published amounts in its supported single/MFJ deduction cells. Settled only for that deduction instruction and mapping: itemization, credits, unsupported filing-status routing, the separate tax-table calculation, the additional tax above $1 million, final 2026 resident-return figures, and whole-return accuracy are outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record transcribes a 2026 estimated-tax instruction, not a final 2026 resident-return schedule. The record expires after 2026. Because stateParamsFor reuses the latest per-state tax data in later plan years, any later-year use is a stand-in using the 2026 per-state tax data rather than a claim that these amounts remain legally current.',
    jurisdiction: 'state:CA',
    authority: [{
      kind: 'formInstruction',
      citation: 'California FTB, 2026 Form 540-ES Instructions, Estimated Tax Worksheet line 2b',
      url: 'https://www.ftb.ca.gov/forms/2026/2026-540-es-instructions.html',
      quotedText:
        '$5,706 single or married/RDP filing separately … $11,412 married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP',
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
      'packages/engine/src/params/state/data/year2026.ts#CA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'ca-const-art-13-sec-36-f-2-top-bands-end-2031': {
    title: 'California’s 10.3%, 11.3% and 12.3% bands end from 2031, unless Proposition 3 passes on November 3, 2026',
    statement:
      'Cal. Const. art. XIII, sec. 36(f)(2), added by Proposition 30 and extended by Proposition 55, modifies the 9.3% bracket of RTC 17041(a) for taxable years beginning on or after January 1, 2012 and before January 1, 2031, taxing income above three higher thresholds at 10.3%, 11.3% and 12.3%; paragraph (D) makes it inoperative on December 1, 2031. From 2031, taxable income above the 9.3% threshold is taxed at 9.3%. The 1% Mental Health Services Tax of RTC 17043 has no end date and is not modeled. The figures enacted for 2031 (params/state/data/enacted2031.ts) carry the schedule without the three bands, at the thresholds the 2026 figures carry. On $1,000,000 of single taxable income that is $89,438.64 against $103,836.61. A vote is pending: Proposition 3, an initiative constitutional amendment the Secretary of State lists for the November 3, 2026 ballot, would make the higher rates permanent. The enacted law is loaded as current law, and this record and the 2031 figures are revisited when the vote is decided. Settled for the law in force on 2026-09-28.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Enacted law with a vote pending is loaded as current law, with the vote named and dated (decision of 2026-09-28, State income tax follows each state’s enacted law). Proposition 3’s text was not read; its title, from the Secretary of State’s list, is what is quoted.',
    jurisdiction: 'state:CA',
    authority: [{
      kind: 'statute',
      citation: 'Cal. Const. art. XIII, §36(f)(2)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CONS&sectionNum=SEC.%2036.&article=XIII',
      quotedText:
        '(2) For any taxable year beginning on or after January 1, 2012, and before January 1, 2031, with respect to the tax imposed pursuant to Section 17041 of the Revenue and Taxation Code, the income tax bracket and the rate of 9.3 percent set forth in paragraph (1) of subdivision (a) of Section 17041 of the Revenue and Taxation Code shall be modified by each of the following:',
    }, {
      kind: 'statute',
      citation: 'Cal. Const. art. XIII, §36(f)(2)(D)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CONS&sectionNum=SEC.%2036.&article=XIII',
      quotedText:
        'the modified tax brackets and tax rates established and imposed by this paragraph shall be deemed to be established and imposed under Section 17041 of the Revenue and Taxation Code. (D) This paragraph shall become inoperative on December 1, 2031.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'California Secretary of State, Qualified Statewide Ballot Measures, November 3, 2026',
      url: 'https://www.sos.ca.gov/elections/ballot-measures/qualified-ballot-measures',
      quotedText:
        'Proposition 3 Provides Permanent Funding for Schools and Health Care by Extending Existing Tax on High Incomes. Initiative Constitutional Amendment.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2031,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2031.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2031.ts#states.CA',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'ca-rtc-17132-9-10-military-retirement-exclusions': {
    title: 'California excludes up to $20,000 of military retirement pay and $20,000 of Survivor Benefit Plan annuities for 2025 to 2029',
    statement:
      'RTC 17132.9 excludes from gross income, for taxable years beginning on or after January 1, 2025 and before January 1, 2030, up to $20,000 of retirement pay a qualified taxpayer receives from the federal government for service in the uniformed services; 17132.10 excludes up to $20,000 of annuity payments under a Department of Defense Survivor Benefit Plan. A qualified taxpayer has federal AGI not above $250,000 for spouses filing jointly or a surviving spouse, or $125,000 otherwise. Both sections are repealed on December 1, 2030. The 2026 figures (params/state/data/year2026.ts) carry the caps and limits, the figures enacted for 2030 (enacted2030.ts) end them, and the engine excludes a pension the plan marks as military retirement or military survivor benefit. Each cap is read per return, because the statute defines spouses filing a joint return as one qualified taxpayer; if the cap is per spouse, the engine understates the exclusion for a couple who both receive military retirement. Before the survey of 2026-09-28 California taxed both in full, overstating tax by up to $1,860 at 9.3% for each. Settled for the caps and AGI limits; whole-return accuracy is outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CA',
    authority: [{
      kind: 'statute',
      citation: 'Cal. Rev. & Tax. Code §17132.9(a)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17132.9.',
      quotedText:
        '(a) For taxable years beginning on or after January 1, 2025, and before January 1, 2030, gross income shall not include retirement pay received by a qualified taxpayer during the taxable year, not to exceed twenty thousand dollars ($20,000), from the federal government for service in the uniformed services.',
    }, {
      kind: 'statute',
      citation: 'Cal. Rev. & Tax. Code §17132.9(b)(1)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17132.9.',
      quotedText:
        '(A) In the case of a surviving spouse or spouses filing a joint return, adjusted gross income, as required to be shown on the federal tax return for the same taxable year, does not exceed two hundred fifty thousand dollars ($250,000). (B) In the case of any other individual, adjusted gross income, as required to be shown on the federal tax return for the same taxable year, does not exceed one hundred twenty-five thousand dollars ($125,000).',
    }, {
      kind: 'statute',
      citation: 'Cal. Rev. & Tax. Code §17132.10(a)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17132.10.',
      quotedText:
        '(a) For taxable years beginning on or after January 1, 2025, and before January 1, 2030, gross income shall not include annuity payments received by a qualified taxpayer during the taxable year, not to exceed twenty thousand dollars ($20,000), pursuant to a United States Department of Defense Survivor Benefit Plan.',
    }],
    volatility: 'sunsetting',
    effectiveFrom: 2026,
    effectiveThrough: 2029,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/data/enacted2030.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CA',
      'packages/engine/src/params/state/data/enacted2030.ts#states.CA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateEnactedLaw.ts#californiaMilitaryExclusions',
    ],
  },

  'ca-rtc-17087-social-security-exclusion': {
    title: 'California does not apply IRC 86 to Social Security or Tier 1 Railroad benefits',
    statement:
      'California says IRC section 86 does not apply, so federally taxable Social Security and Tier 1 Railroad benefits are not part of the California base. The pack\'s `taxesSocialSecurity: false` omits precisely that federal inclusion. This source does not decide California\'s treatment of pension or IRA income, so the separate `{ kind: \'none\' }` data choice is deliberately not claimed by this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CA',
    authority: [{
      kind: 'statute',
      citation: 'Cal. Rev. & Tax. Code 17087(a)',
      url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17087.',
      quotedText:
        'Section 86 of the Internal Revenue Code, relating to Social Security and Tier 1 Railroad Retirement Benefits, shall not apply.',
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
      'packages/engine/src/params/state/data/year2026.ts#CA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'co-crs-39-22-104-federal-base-and-pension-cap': {
    title: 'Colorado applies recipient-level Social Security and pension shared caps',
    statement: 'Colorado starts from federal taxable income. The characterized path applies each recipient’s $20,000 age-55–64 or $24,000 age-65-plus combined pension and Social Security cap. It increases the cap to federally taxable Social Security when that exceeds the ordinary ceiling at age 65+, or at ages 55–64 when AGI is at most $75,000 individual/$95,000 joint. Social Security uses the cap first; remaining capacity applies to eligible pension income. Joint benefits require recipient allocation; premature IRA distributions do not qualify merely as pensions. Unknown age, source, allocation, or relevant AGI produces incomplete status.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CO',
    authority: [{
      kind: 'statute',
      citation: 'Colo. Rev. Stat. 39-22-104(1.7)(c), (2)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'Except as otherwise provided in section 39-22-627, subject to subsection (2) of this section, with respect to taxable years commencing on or after January 1, 2022, a tax of four and forty one-hundredths percent is imposed on the federal taxable income, as determined pursuant to section 63 of the internal revenue code, of every individual, estate, and trust. … Prior to the application of the rate of tax prescribed in subsection (1), (1.5), or (1.7) of this section, the federal taxable income shall be modified as provided in subsections (3) and (4) of this section.',
    }, {
      kind: 'statute',
      citation: 'Colo. Rev. Stat. 39-22-104(4)(f)(III)(A), (D)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'Amounts subtracted under this subsection (4)(f) are capped at twenty thousand dollars per tax year for any individual who is fifty-five years of age or older but less than sixty-five years of age at the close of the taxable year. ... "Pensions and annuities" includes distributions from individual retirement arrangements and self-employed retirement accounts to the extent that such distributions are not deemed to be premature distributions for federal income tax purposes, amounts received from fully matured privately purchased annuities, social security benefits, and amounts paid from any such sources by reason of permanent disability or death of the person entitled to receive the benefits.',
    }, {
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(f)(III)(A), (V)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText: 'Amounts subtracted under this subsection (4)(f) are capped at twenty thousand dollars per tax year for any individual who is fifty-five years of age or older but less than sixty-five years of age at the close of the taxable year. For income tax years commencing on or after January 1, 2025, the cap set forth in this subsection (4)(f)(III)(A) is calculated by first considering the total amount of social security benefits a taxpayer received that were included in federal taxable income at the close of the taxable year. If the total amount of such social security benefits exceeds the cap set forth in this subsection (4)(f)(III)(A), and the taxpayer\'s adjusted gross income for the applicable tax year is less than or equal to seventy-five thousand dollars if filing individually or ninety-five thousand dollars if filing jointly, then the cap is increased to an amount equal to the total amount of such social security benefits. … For the purpose of determining the subtraction allowed by this subsection (4)(f), in the case of a joint return, social security benefits included in federal taxable income shall be apportioned in a ratio of the gross social security benefits of each taxpayer to the total gross social security benefits of both taxpayers.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateColoradoTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CO',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateColoradoTax.ts#coloradoSsPensionSubtraction',
    ],
  },

  'co-crs-39-22-104-social-security-inclusion': {
    title: 'Colorado raises the combined cap to eligible taxable Social Security',
    statement: 'Colorado raises the combined pension-and-annuity cap to taxable Social Security above $24,000 at age 65+, and above $20,000 at ages 55–64 when the statutory AGI threshold is met. For Social Security below the ordinary cap, the remaining cap can exclude other qualifying pension income. Only the federally included share is eligible, allocated by recipient; gross benefits are not the subtraction base.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CO',
    authority: [{
      kind: 'statute',
      citation: 'Colo. Rev. Stat. 39-22-104(4)(f)(III)(B)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'Amounts subtracted under this subsection (4)(f) are capped at twenty-four thousand dollars per tax year for any individual who is sixty-five years of age or older at the close of the taxable year. For income tax years commencing on or after January 1, 2022, the cap set forth in this subsection (4)(f)(III)(B) is calculated by first considering the total amount of social security benefits a taxpayer received that were included in federal taxable income at the close of the taxable year. If the total amount of such social security benefits exceeds the cap set forth in this subsection (4)(f)(III)(B), then the cap is increased to an amount equal to the total amount of such social security benefits.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateColoradoTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CO',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateColoradoTax.ts#coloradoSsPensionSubtraction',
    ],
  },

  'co-crs-39-22-104-federal-taxable-income-senior-deduction': {
    title: 'Colorado taxes federal taxable income, so the federal senior deduction reduces Colorado tax for 2025 to 2028',
    statement:
      'C.R.S. 39-22-104(1.7)(c) imposes 4.40% on federal taxable income as determined under IRC 63, before the Colorado modifications in subsections (3) and (4). Federal taxable income is AGI less the deductions IRC 63 allows, which include the section 151(d)(5)(C) senior deduction of $6,000 for each person 65 or older, reduced by 6% of modified AGI above $75,000 ($150,000 joint), for taxable years beginning before 2029; Colorado’s additions for 2026 do not add it back. The 2026 figures (params/state/data/year2026.ts) mark Colorado as carrying the federal senior deduction, and the engine subtracts the same federal figure it computes for the return (irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out), which is zero from 2029. Before the survey of 2026-09-28 it did not, overstating Colorado tax by $264 for each person 65 or older below the phase-out. Settled for the deduction inside federal taxable income; the high-AGI addback and the pension subtraction are their own records.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CO',
    authority: [{
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(1.7)(c)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'with respect to taxable years commencing on or after January 1, 2022, a tax of four and forty one-hundredths percent is imposed on the federal taxable income, as determined pursuant to section 63 of the internal revenue code, of every individual, estate, and trust.',
    }, {
      kind: 'statute',
      citation: 'IRC 151(d)(5)(C)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section151&num=0&edition=prelim',
      quotedText:
        'In the case of a taxable year beginning before January 1, 2029, there shall be allowed a deduction in an amount equal to $6,000 for each qualified individual with respect to the taxpayer.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2028,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CO',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateEnactedLaw.ts#federalSeniorDeductionSubtraction',
    ],
  },

  'hi-hrs-235-2-4-a-2-f-2026-standard-deduction': {
    title: 'Hawaii’s TY2026 standard deduction is $8,000 single and $16,000 joint',
    statement:
      'For tax year 2026, Hawaii’s standard deduction is $8,000 for an unmarried individual and $16,000 on a joint return. The pack models supported single and married-filing-jointly statuses only; head-of-household, married-filing-separately, and surviving-spouse limbs are outside this record. Personal exemptions, itemization, and whole-return accuracy are also outside this record. A part-year resident’s Form N-15 (Rev. 2025) multiplies the standard deduction and the exemptions by the ratio of Hawaii AGI to total AGI (lines 37, 40b and 42b) and takes the tax from the ordinary table (line 44). From 2026-10-07 a slice of a year split between states keeps the table whole, where before it scaled it with the months too. From 2026-10-08 the slice is the income received in the months resident (tax/statePartYear.ts#allocateSplitYear), and the ratio is line 37’s, line 35 Column B over Column A, Hawaii AGI over total AGI without the excluded pensions and Social Security, where before the months stood for it (the 2026 figures’ partYear, tax/stateTax.ts#computeSplitYearResult). With $100,000 spread evenly and a $40,000 Roth conversion in the six months resident, a single filer of 50 pays $5,340.34, or $2,477.49 with the conversion in the other state’s months, where the months share gave $3,907.20 either way. A single filer of 50 with $100,000 of ordinary income, resident six months: $2,941.60, now $2,395.20.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The Hawaii Department of Taxation’s unofficial HRS compilation labels itself as of 2025-12-31; the operative subsection and effective-year language are nevertheless explicit. Later phased increases under Act 46 beyond tax year 2027, from the §235-2.4(a)(2)(G) phase beginning 2028, are the record hi-hrs-235-2-4-a-2-g-to-i-standard-deduction-steps. Hawaii’s private-pension approximation remains registered separately at `hi-hrs-235-7-pension-and-social-security`.',
    jurisdiction: 'state:HI',
    authority: [{
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.4(a)(2)(F)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(F) For taxable years beginning after December 31, 2025: (i) $16,000 in the case of a joint return as provided by section 235-93 or a surviving spouse (as defined in section 2(a) of the Internal Revenue Code); (ii) $12,000 in the case of a head of household (as defined in section 2(b) of the Internal Revenue Code); (iii) $8,000 in the case of an individual who is not married and who is not a surviving spouse or head of household; or (iv) $8,000 in the case of a married individual filing a separate return;',
    }, {
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.4(a)(2)(G) (next phase)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(G) For taxable years beginning after December 31, 2027:',
    }, {
      kind: 'formInstruction',
      citation: 'Form N-15 (Rev. 2025), lines 37, 40b, 42b, 43 and 44',
      url: 'https://files.hawaii.gov/tax/forms/2025/n15_i.pdf',
      quotedText:
        '37 Ratio of Hawaii AGI to Total AGI. Divide line 35, Column B, by line 35, Column A (Compute to 3 decimal places and round to 2 decimal places). … Multiply line 40a by the ratio on line 37 … Multiply line 42a by the ratio on line 37 … 43 Taxable Income. Line 41 minus line 42b (but not less than zero). … 44 Tax. Fill in oval if from: Tax Table; Tax Rate Schedule; or Capital Gains Tax Worksheet',
    }],
    volatility: 'sunsetting',
    effectiveFrom: 2026,
    effectiveThrough: 2027,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.HI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/params/state/data/year2026.ts#HI.partYear',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
    ],
  },

  'hi-hrs-235-2-3-social-security-subtraction': {
    title: 'Hawaii makes IRC section 86 nonoperative for federally included Social Security',
    statement:
      'Hawaii\'s conformity section lists IRC section 86 among the Code provisions that are not operative for Hawaii income-tax purposes, so the federally taxable share of Social Security and tier 1 railroad retirement benefits does not enter the Hawaii base. The pack expresses that limb as `taxesSocialSecurity: false` in `computeStateTaxableIncome`. This record registers only that federal-inclusion subtraction; it does not claim railroad-benefit eligibility typing, pension exclusions under section 235-7, or whole-return accuracy.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The Hawaii Department of Taxation\'s unofficial HRS compilation is labeled as of 2025-12-31; the quoted lead-in and paragraph (3) are nevertheless explicit. Later conformity changes beyond that compilation are not certified here.',
    jurisdiction: 'state:HI',
    authority: [{
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.3(b)(3)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(b) The following Internal Revenue Code subchapters, parts of subchapters, sections, subsections, and parts of subsections shall not be operative for the purposes of this chapter, unless otherwise provided: … (3) Section 86 (with respect to social security and tier 1 railroad retirement benefits);',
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
      'packages/engine/src/params/state/data/year2026.ts#states.HI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'hi-hrs-235-7-pension-and-social-security': {
    title: 'Hawaii excludes every pension for past services, not only public pensions',
    statement:
      'Hawaii excludes public-retirement-system benefits and any compensation received as a pension for past services from gross, adjusted gross, and taxable income. The public-pension override correctly makes the public bucket full, but the `privateRetirementIncome` bucket combines private pensions with IRAs and other distributions, so the pack gives it `{ kind: \'none\' }`. A private pension is therefore taxed even though the statute excludes it. The output overstates tax for that source-covered limb; treating the entire bucket as exempt would instead overreach to private IRA distributions, which the staged text does not establish. No staged source here states the separate `taxesSocialSecurity: false` behavior, so that limb is intentionally not claimed by this record. Whether Hawaii excludes a traditional IRA converted to a Roth IRA is not determined; the engine taxes it with the rest of the private bucket.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'overstatesTax',
    conventionRationale: null,
    jurisdiction: 'state:HI',
    authority: [{
      kind: 'statute',
      citation: 'Haw. Rev. Stat. 235-7(a), lead-in',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(a) There shall be excluded from gross income, adjusted gross income, and taxable income:',
    }, {
      kind: 'statute',
      citation: 'Haw. Rev. Stat. 235-7(a)(2)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        'Rights, benefits, and other income exempted from taxation by section 88-91, having to do with the state retirement system, and the rights, benefits, and other income, comparable to the rights, benefits, and other income exempted by section 88-91, under any other public retirement system;',
    }, {
      kind: 'statute',
      citation: 'Haw. Rev. Stat. 235-7(a)(3)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText: 'Any compensation received in the form of a pension for past services;',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/types.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#PUBLIC_PENSION_OVERRIDES',
      'packages/engine/src/params/state/data/year2026.ts#states.HI',
      'packages/engine/src/params/state/types.ts#StateRetirementExclusion',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'id-code-63-3022-federal-standard-and-ss': {
    title: 'Idaho subtracts the federally included Social Security and Railroad amount',
    statement:
      'Idaho deducts every amount that IRC 86 included in gross income for Social Security and Railroad benefits. The state’s `taxesSocialSecurity: false` setting therefore removes the same federally taxable share before Idaho brackets apply. The staged section does not define Idaho taxable income or the standard-deduction reference, so this record deliberately registers only the Social Security behavior despite its planned umbrella id.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ID',
    authority: [{
      kind: 'statute',
      citation: 'Idaho Code 63-3022(l)',
      url: 'https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3022/',
      quotedText:
        'Deduct any amounts included in gross income under the provisions of section 86 of the Internal Revenue Code relating to certain social security and railroad benefits.',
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
      'packages/engine/src/params/state/data/year2026.ts#ID',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'id-h559-2026-conformity-senior-deduction': {
    title: 'Idaho adopts the Internal Revenue Code as of January 1, 2026, so the federal senior deduction applies for 2025 to 2028',
    statement:
      'H.B. 559 (2026, signed February 10, 2026, retroactive to January 1, 2025) amends Idaho Code 63-3004 so that the Internal Revenue Code means the Code as in effect on January 1, 2026, with exceptions for section 85 and research expenditures only. Idaho taxable income starts from federal taxable income, so it takes the section 151(d)(5)(C) senior deduction of $6,000 for each person 65 or older, reduced by 6% of modified AGI above $75,000 ($150,000 joint), which the adopted Code allows for taxable years beginning before 2029; the State Tax Commission’s instructions show how to claim it. The 2026 figures (params/state/data/year2026.ts) mark Idaho as carrying the federal senior deduction, and the engine subtracts the same federal figure it computes for the return (irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out), which is zero from 2029. Before the survey of 2026-09-28 it did not, overstating Idaho tax by $318 for each person 65 or older below the phase-out and above the zero band. Settled for the deduction; the retirement benefits deduction is its own record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The session law prints the amended conformity date with the stricken year beside the new one, so the conformity is quoted from the Tax Commission’s release and the act’s effective clause.',
    jurisdiction: 'state:ID',
    authority: [{
      kind: 'statute',
      citation: 'H.B. 559 (2026), section 4',
      url: 'https://legislature.idaho.gov/wp-content/uploads/sessioninfo/2026/legislation/H0559.pdf',
      quotedText:
        'An emergency existing therefor, which emergency is hereby … declared to exist, this act shall be in full force and effect on and after its … passage and approval, and retroactively to January 1, 2025.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Idaho State Tax Commission, press release of March 3, 2026, File now to get your conformity deductions',
      url: 'https://tax.idaho.gov/pressrelease/file-now-to-get-your-conformity-deductions/',
      quotedText:
        'show how to claim the enhanced senior deduction and the deductions for tips from wages, car loan interest, and overtime compensation.',
    }, {
      kind: 'statute',
      citation: 'IRC 151(d)(5)(C)(i)',
      url: 'https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section151&num=0&edition=prelim',
      quotedText:
        'In the case of a taxable year beginning before January 1, 2029, there shall be allowed a deduction in an amount equal to $6,000 for each qualified individual with respect to the taxpayer.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2028,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.ID',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncomeResult',
      'packages/engine/src/tax/stateEnactedLaw.ts#federalSeniorDeductionSubtraction',
    ],
  },

  'id-form-43-part-year-resident-period': {
    title: 'Idaho taxes a part-year resident on the income of the months resident, with the deduction prorated and the zero band whole',
    statement:
      'A part-year resident files Form 43. Line 38 is the Idaho percentage, line 31 Column B over Column A; line 39 multiplies the deduction on line 37 by it; line 41 subtracts the result from line 31 Column B to give Idaho taxable income; and the line 42 tax worksheet subtracts the whole $4,811 ($9,622 joint) before applying 5.3%, the same zero band a full-year resident has (2025 instructions). The 2026 figures carry the method as the partYear of params/state/data/year2026.ts. From 2026-10-07 a slice of a year split between states keeps the zero band whole. From 2026-10-08 the slice is the income received in the months resident (tax/statePartYear.ts#allocateSplitYear), and the deduction takes the Idaho percentage, line 31 Column B over Column A, total adjusted income after the Idaho additions and subtractions, where before the months stood for it (tax/stateTax.ts#computeSplitYearResult). With $100,000 spread evenly and a $40,000 Roth conversion in the six months resident, a single filer of 50 pays $3,966.47, or $2,090.27 with the conversion in the other state’s months, where the months share gave $3,028.37 either way. Until 2026-10-07 the slice also scaled the zero band with the months: a single filer of 50 with $100,000 of ordinary income, resident six months and six in Texas, paid $2,095.86 of Idaho tax where Form 43 gives $1,968.37. From 2026-10-08 the retirement benefits deduction is cut to the share of the benefits received while resident, as Form 39NR cuts it, never more than the slice’s own benefits earn (va-code-58-1-322-03-2-personal-exemptions states the limits that remain). The 2025 instructions are the latest published; the 2026 return is taken to keep the method.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ID',
    authority: [{
      kind: 'formInstruction',
      citation: '2025 Idaho Form 43 instructions, lines 38, 39 and 41, and the line 42 tax worksheet',
      url: 'https://tax.idaho.gov/wp-content/uploads/forms/EIN00046/EIN00046_03-02-2026.pdf',
      quotedText:
        '38. Idaho percentage. Divide line 31, Column B, by line 31, Column A … Multiply amount on line 37 by the percentage on line 38 and enter the result here … Idaho taxable income. Subtract lines 39 and 40 from line 31, Column B … 2. Enter the amount for your filing status: • Single or married filing separately, enter $4,811 • Married filing jointly, head of household, or qualifying surviving spouse, enter $9,622 3. Subtract line 2 from line 1. Enter the subtotal … 4. Multiply subtotal by 5.3% … 5. Idaho tax. Enter the total here and on Form 43, line 42.',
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
      'packages/engine/src/params/state/data/year2026.ts#ID.partYear',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
    ],
  },

  'mt-mca-15-30-2120-federal-taxable-income-base': {
    title: 'Montana starts from federal taxable income, so federally taxable Social Security stays in the base',
    statement:
      'Montana taxable income means federal taxable income adjusted as provided in 15-30-2120, and the subtraction list in 15-30-2120(3), quoted below END-TO-END so the negative is checkable rather than an absence-from-excerpt, contains no Social Security item of any kind, so the federally taxable share of benefits stays in the Montana base - `taxesSocialSecurity: true`. Starting from federal TAXABLE income also imports the federal standard deduction directly, which is what `standardDeductionConformity: \'federal\'` encodes and what the 2026 department withholding notice confirms. This record supersedes mt-mca-15-30-2110-federal-agi-social-security: former 15-30-2110 was repealed by Secs. 65 and 70(1) of Ch. 503, L. 2021 (SB 399). The income-tested Social Security subtraction and the $3,600 pension exclusion that the research corpus and the predecessor record\'s 2013-compilation source DESCRIBED lived in that repealed section; whether or not they read exactly as described, the quoted, complete current subtraction list settles the operative claim on its own - so under current law those reliefs are a NO-GRANT, not an unmodeled subtraction, which closes the BLOCKED-SOURCE residual the predecessor record carried. The age-65 subtraction current law DOES grant is registered separately as mt-mca-15-30-2120-3-g-age-65-subtraction.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:MT',
    authority: [{
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2101(22) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0010/0150-0300-0210-0010.html',
      quotedText:
        '"Montana taxable income" means federal taxable income as determined for federal income tax purposes and adjusted as provided in 15-30-2120',
    }, {
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2120(1) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText:
        'The items in subsection (2) are added to and the items in subsection (3) are subtracted from federal taxable income to determine Montana taxable income.',
    }, {
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2120(3) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      // Online 2025 MCA compilation dropped already-expired (3)(r) (property-tax
      // rebate under 15-1-2307; terminated June 30, 2026 per sec. 29, Ch. 767,
      // L. 2025). Quote now ends at (q); (3)(a)'s still-literal "(3)(r)" cross-
      // reference is preserved as published. Source hygiene only — no new law.
      quotedText:
        '(3) To the extent they are included as income or gain or not already excluded as a deduction or expense in determining federal taxable income, the following are subtracted from federal taxable income: (a) a deduction for an income distribution from an estate or trust to a beneficiary in accordance with sections 651 and 661 of the Internal Revenue Code, 26 U.S.C. 651 and 661, recalculated according to the additions and subtractions in subsections (2) and (3)(b) through (3)(r); (b) if exempt from taxation by Montana under federal law: (i) interest from obligations of the United States government and exempt-interest dividends attributable to that interest; and (ii) railroad retirement benefits; (c) (i) salary received from the armed forces by residents of Montana who are serving on active duty in the regular armed forces and who entered into active duty from Montana; (ii) the salary received by residents of Montana for active duty in the national guard. For the purposes of this subsection (3)(c)(ii), "active duty" means duty performed under an order issued to a national guard member pursuant to: (A) Title 10, U.S.C.; or (B) Title 32, U.S.C., for a homeland defense activity, as defined in 32 U.S.C. 901, or a contingency operation, as defined in 10 U.S.C. 101, and the person was a member of a unit engaged in a homeland defense activity or contingency operation. (iii) the amount received by a beneficiary pursuant to 10-1-1201 ; and (iv) all payments made under the World War I bonus law, the Korean bonus law, and the veterans\' bonus law. Any income tax that has been or may be paid on income received from the World War I bonus law, Korean bonus law, and the veterans\' bonus law is considered an overpayment and must be refunded upon the filing of an amended return and a verified claim for refund on forms prescribed by the department in the same manner as other income tax refund claims are paid. (d) annual contributions and income in a medical care savings account provided for in Title 15, chapter 61, and any withdrawal for payment of eligible medical expenses or for the long-term care of the employee or account holder or a dependent of the employee or account holder; (e) contributions or earnings withdrawn from a family education savings account provided for in Title 15, chapter 62, or from a qualified tuition program established and maintained by another state as provided in section 529(b)(1)(A)(ii) of the Internal Revenue Code, 26 U.S.C. 529(b)(1)(A)(ii), for qualified education expenses, as defined in 15-62-103 , of a designated beneficiary; (f) interest and other income related to contributions that were made prior to January 1, 2024, that are retained in a first-time home buyer savings account provided for in Title 15, chapter 63, and any withdrawal for payment of eligible costs for the first-time purchase of a single-family residence; (g) for each taxpayer that has attained the age of 65, an additional subtraction of $5,500; (h) the amount of a scholarship to an eligible student by a student scholarship organization pursuant to 15-30-3104 ; (i) a payment received by a private landowner for providing public access to public land pursuant to Title 76, chapter 17, part 1; (j) the amount of any refund or credit for overpayment of income taxes imposed by this state or any other taxing jurisdiction to the extent included in gross income for federal income tax purposes but not previously allowed as a deduction for Montana income tax purposes; (k) the recovery during the tax year of any amount deducted in any prior tax year to the extent that the recovered amount did not reduce the taxpayer\'s Montana income tax in the year deducted; (l) the amount of the gain recognized from the sale or exchange of a mobile home park as provided in 15-31-163 ; (m) payments from the Montana end of watch trust as provided in 2-15-2041 ; (n) (i) subject to subsection (9), a portion of military pensions or military retirement income as calculated pursuant to subsection (8) that is received by a retired member of: (A) the armed forces of the United States, as defined in 10 U.S.C. 101; (B) the Montana army national guard or the army national guard of other states; (C) the Montana air national guard or the air national guard of other states; or (D) a reserve component, as defined in 38 U.S.C. 101, of the United States armed forces; and (ii) subject to subsection (9), up to 50% of all income received as survivor benefits for military service provided for in subsections (3)(n)(i)(A) through (3)(n)(i)(D); (o) subject to subsection (10), for each taxpayer that is a qualified volunteer firefighter or volunteer emergency care provider, an additional subtraction of $3,000; (p) income received from the manufacture of ammunition components by an entity, owner, or partner engaged in the primary business of the manufacture of ammunition components as provided in 30-20-207 ; and (q) income attributable to providing a bona fide loan in an arms\'-length transaction to a manufacturer of ammunition components as provided in 30-20-208 .',
    }, {
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2110 (repealed) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0100/0150-0300-0210-0100.html',
      quotedText: 'Repealed. Secs. 65, 70(1), Ch. 503, L. 2021.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Montana Department of Revenue, Updated Montana Wage Withholding Tables and MW-4 Now Available (2026)',
      url: 'https://revenue.mt.gov/news/recent-news/2026-withholding-updates',
      quotedText:
        'Additionally, recent federal legislation changed the standard deductions amounts which affect Montana taxable income. The withholding tax tables were updated to also reflect these changes.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-04',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/index.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#MT',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'mt-mca-15-30-2120-3-g-age-65-subtraction': {
    title: 'Montana subtracts $5,500 per taxpayer at 65, inflation-adjusted; the state tax parameters have no such knob',
    statement:
      'For each taxpayer that has attained the age of 65, 15-30-2120(3)(g) subtracts an additional $5,500 from federal taxable income, and 15-30-2120(7) directs the department to multiply that subtraction by the inflation factor each year (rounded to the nearest $10), so the operative figure grows above the statutory floor. The pack carries `retirement: { kind: \'none\' }`, and while the schema does have one age-keyed relief path - the federal standard-deduction age-65 addition that flows through conformity against `peopleAged65Plus` - it has no state-subtraction knob, so beyond that federal addition the engine taxes the full base. Produced pin: on the fixture household (single, age 65, $90,000 ordinary income, $16,100 federal-conformed deduction) the engine leaves Montana taxable income at $73,900 where the statute reads at most $68,400 - overstating tax by the top-bracket rate on the subtraction, about $311 at 5.65% on the $5,500 floor alone, and by more once the (7) inflation factor lifts it. A married couple who have both attained 65 doubles the gap.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'overstatesTax',
    conventionRationale:
      'The record pins the $5,500 statutory floor rather than the department\'s inflation-adjusted figure for the tax year: the floor is in the quoted statute, while the adjusted amount is published administratively under 15-30-2120(7) and no primary source for the 2026 figure is staged. The floor understates the size of the overstatement, never the direction.',
    jurisdiction: 'state:MT',
    authority: [{
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2120(3)(g) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText: 'for each taxpayer that has attained the age of 65, an additional subtraction of $5,500;',
    }, {
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2120(7)(a) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText:
        'By November 1 of each year, the department shall multiply the subtractions from federal taxable income in subsections (3)(g) and (3)(o) by the inflation factor for that tax year for a taxpayer that either: (i) has attained the age of 65; or (ii) is a qualified volunteer firefighter or volunteer emergency care provider.',
    }, {
      kind: 'statute',
      citation: 'Mont. Code Ann. 15-30-2120(7)(b) (2025)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText: 'The department shall round the results in subsection (7)(a) to the nearest $10.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-29',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#MT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'mt-hb337-2026-ordinary-rate-schedule': {
    title: 'Montana HB 337 publishes TY2026 ordinary two-bracket rates for supported single and MFJ filers',
    statement:
      'Montana Department of Revenue guidance on HB 337 lists Tax Year 2026 ordinary income tax brackets of 4.7% on taxable income from $0 to $47,500 single (and married filing separately) and $0 to $95,000 married filing jointly, and 5.65% above those thresholds. The pack stores those breakpoints and rates for single and married filing jointly. Federal-conformed standard deductions flow through `mt-mca-15-30-2120-federal-taxable-income-base` and are not re-quoted here. Settled only for that TY2026 ordinary two-bracket schedule on supported single and MFJ cells; the separate long-term capital gains table, Tax Year 2027 brackets, head-of-household, married-filing-separate, age-65 subtractions, and whole-return accuracy are outside this record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:MT',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Montana DOR, HB337 effective year scope',
      url: 'https://revenuefiles.mt.gov/news/recent-news/HB-337',
      quotedText:
        'House Bill 337 (HB337) changes income taxes for individuals by expanding the bracket for the lower rate and reducing the upper rate. These changes apply to tax years 2026 and 2027, as shown below:',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Montana DOR, HB337: Tax Year 2026 Income Tax Brackets table',
      url: 'https://revenuefiles.mt.gov/news/recent-news/HB-337',
      quotedText:
        'Tax Year 2026 Income Tax Brackets\nTax Year 2026 – Montana Individual Income Tax Rates\nTax rate on taxable income*\nMarried filing Jointly and Surviving Spouse\nHead of Household\nSingle and Married filing Separately\n4.7% on taxable income*\n$0.00 to $95,000\n$0.00 to $71,250\n$0.00 to $47,500\n5.65% on taxable income*\nover $95,000\nover $71,250\nover $47,500',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Montana DOR, HB337: ordinary-income scope note',
      url: 'https://revenuefiles.mt.gov/news/recent-news/HB-337',
      quotedText:
        '*taxable income does not include long-term capital gains',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#MT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  // Batch C state records — verified against the staged sources on 2026-08-27.
  'nm-stat-7-2-5-14-social-security-and-federal-standard': {
    title: 'New Mexico applies an income-tested Social Security exemption',
    statement:
      'New Mexico does not exempt every dollar of Social Security. The Taxation and Revenue Department describes the exemption as beginning in 2022 but limits it by filing status and income: a single filer must be below $100,000, a joint filer, surviving spouse, or head of household below $150,000, and a married-separate filer below $75,000. The pack\'s `taxesSocialSecurity: false` is therefore a conservative boolean for low-income retirees but understates a high-income retiree\'s New Mexico tax. This record registers that source-backed Social Security limb. The federal-standard-deduction component remains covered by the federal conformity record `irc-63-c-7-B-ii-conformed-state-deduction-tracks-federal`; the staged New Mexico statutes index did not expose operative NMSA §7-2-5.14 text, so no separate New Mexico deduction reading is asserted here.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'understatesTax',
    conventionRationale: null,
    jurisdiction: 'state:NM',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'New Mexico Taxation and Revenue Department, Social Security Income Tax Exemption',
      url: 'https://www.tax.newmexico.gov/social-security-income-tax-exemption/',
      quotedText:
        'Beginning with tax year 2022, most seniors will be exempt from paying taxes on their Social Security benefits when they file their New Mexico Personal Income Tax returns. Tax relief from the new Social Security exemption is expected to total $84.1 million in the first year. The exemption is available to single taxpayers with less than $100,000 in income, to married couples filing jointly, surviving spouses and heads of household with under $150,000 in income, and to married couples filing separately with under $75,000 in income.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#NM',
      'packages/engine/src/params/state/index.ts#conformStateStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'nm-nmsa-7-2-7-individual-income-tax-rates': {
    title: 'New Mexico taxes single and joint taxable income on the HB 252 §7-2-7 rate schedules from 2025 onward',
    statement:
      'NMSA §7-2-7, as amended by HB 252 SECTION 5, assigns graduated rates for any taxable year beginning on or after January 1, 2025: Schedule A for married individuals filing joint returns, heads of household, and surviving spouses, and Schedule B for single individuals and for estates and trusts. The pack\'s `brackets` carry those single and married-filing-jointly thresholds and rates; `bracketTax` applies them to modeled taxable income. Settled only for those supported filing statuses and schedule cells; estates, trusts, head-of-household, surviving-spouse, married-filing-separate, and whole-return accuracy are outside this record. Social Security exemption remains at `nm-stat-7-2-5-14-social-security-and-federal-standard`.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NM',
    // Schedule A and Schedule B are quoted as separate authorities. Ellipses omit PDF line numbers and page furniture only; they do not omit statutory words.
    authority: [{
      kind: 'statute',
      citation: 'NMSA §7-2-7 (HB 252 SECTION 5), effective period',
      url: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
      quotedText:
        '7-2-7. INDIVIDUAL INCOME TAX RATES.--The tax imposed … by Section 7-2-3 NMSA 1978 shall be at the following rates … for any taxable year beginning on or after January 1, 2025:',
    }, {
      kind: 'statute',
      citation: 'NMSA §7-2-7 (HB 252 SECTION 5), Schedule A',
      url: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
      quotedText:
        'A. For married individuals filing joint returns, \u2026 heads of household and surviving spouses: \u2026 For taxable income: \u2026 The tax shall be: \u2026 Not over $8,000 \u2026 1.5% of taxable income \u2026 Over $8,000 but not over $25,000 \u2026 $120 plus 3.2% of \u2026 excess over $8,000 \u2026 Over $25,000 but not over $50,000 \u2026 $664 plus 4.3% of \u2026 excess over $25,000 \u2026 Over $50,000 but not over $100,000 \u2026 $1,739 plus 4.7% of \u2026 excess over $50,000 \u2026 Over $100,000 but not over $315,000 \u2026 $4,089 plus 4.9% of \u2026 excess over $100,000 \u2026 Over $315,000 \u2026 $14,624 plus 5.9% of \u2026 excess over $315,000.',
    }, {
      kind: 'statute',
      citation: 'NMSA §7-2-7 (HB 252 SECTION 5), Schedule B',
      url: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
      quotedText:
        'B. For single individuals and for estates and \u2026 trusts: \u2026 For taxable income: \u2026 The tax shall be: \u2026 Not over $5,500 \u2026 1.5% of taxable income \u2026 Over $5,500 but not over $16,500 \u2026 $82.50 plus 3.2% of \u2026 excess over $5,500 \u2026 Over $16,500 but not over $33,500 \u2026 $434.50 plus 4.3% of \u2026 excess over $16,500 \u2026 Over $33,500 but not over $66,500 \u2026 $1,165.50 plus 4.7% of \u2026 excess over $33,500 \u2026 Over $66,500 but not over $210,000 \u2026 $2,716.50 plus 4.9% of \u2026 excess over $66,500 \u2026 Over $210,000 \u2026 $9,748 plus 5.9% of \u2026 excess over $210,000.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2025,
    effectiveThrough: null,
    verifiedOn: '2026-09-10',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#NM',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetail',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'or-lro-2026-rate-schedule-and-standard-deduction': {
    title: 'Oregon publishes TY2026 indexed brackets and basic deductions represented by continuous marginal breakpoints',
    statement:
      'For tax year 2026, Oregon\'s resident income tax uses four rates — 4.75%, 6.75%, 8.75%, and 9.9% — on an annually indexed schedule adopted under ORS 316.037 in lieu of the statutory base table, with ORS 316.042 making a joint return twice the tax on half the joint taxable income. The Oregon Legislative Revenue Office Report #1-26 publishes the TY2026 single schedule at taxable-income breakpoints $4,550, $11,400, and $125,000 and the joint schedule at $9,100, $22,800, and $250,000, with basic standard deductions of $2,910 for single and married-filing-separately filers and $5,820 for joint returns. The pack stores those TY2026 single and MFJ deduction and breakpoint cells. Approximated: bracketTax applies continuous marginal rates at breakpoint thresholds and does not replicate LRO\'s printed whole-dollar base-tax constants ($216, $679, $432, and $1,357 at the gate\'s boundary taxable-income coordinates). Supported pack scope is single and married filing jointly only; head-of-household $4,685, age or blind additions, exemption credits, reduced business rates, and other return modifications are documented but unsupported.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale:
      'The signed gap at LRO boundary coordinates is +$0.125 at single $4,550 taxable, −$0.50 at single $11,400, +$0.25 at joint $9,100, and $0 at joint $22,800, so the continuous engine neither uniformly over- nor under-states relative to LRO\'s printed whole-dollar table. This record registers the continuous-breakpoint representation authorized for the current single/MFJ per-state parameter fields and does not claim exact replication of Oregon\'s printed table or whole-return fidelity. Primary gate evidence is LRO Report #1-26; final resident-return closure is outside this record. The record expires after TY2026.',
    jurisdiction: 'state:OR',
    authority: [{
      kind: 'statute',
      citation: 'Or. Rev. Stat. §316.037(1)(b)',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText:
        'For tax years beginning in each calendar year, the Department of Revenue shall adopt a table that shall apply in lieu of the table contained in paragraph (a) of this subsection, as follows:',
    }, {
      kind: 'statute',
      citation: 'Or. Rev. Stat. §316.037(1)(b)(B)',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText: 'The rate applicable to any rate bracket as adjusted under subparagraph (A) of this paragraph may not be changed.',
    }, {
      kind: 'statute',
      citation: 'Or. Rev. Stat. §316.042',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText:
        'In the case of a joint return of spouses in a marriage, pursuant to ORS 316.122 or pursuant to ORS 316.367, the tax imposed by ORS 316.037 shall be twice the tax which would be imposed if the taxable income were cut in half.',
    }, {
      kind: 'statute',
      citation: 'Or. Rev. Stat. §316.695(1)(c)(C)(i)',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText:
        'For purposes of subparagraph (A) of this paragraph for tax years beginning on or after January 1, 2003, the Department of Revenue shall annually recompute the basic standard deduction for each category of return filer listed under subparagraph (B) of this paragraph.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Oregon Legislative Revenue Office, Oregon Public Finance: Basic Facts, Report #1-26, page C2, TY2026 basic deductions',
      url: 'https://apps.oregonlegislature.gov/liz/2026R1/Downloads/CommitteeMeetingDocument/312065',
      quotedText:
        'The Oregon standard deductions for tax year 2026 are $5,820 on joint returns, $2,910 on single and married-filing-separate returns and $4,685 for head-of-household returns.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Oregon Legislative Revenue Office, Oregon Public Finance: Basic Facts, Report #1-26, page C2, TY2026 single and joint rate schedule breakpoints',
      url: 'https://apps.oregonlegislature.gov/liz/2026R1/Downloads/CommitteeMeetingDocument/312065',
      quotedText:
        '2026 TAX YEAR RATE SCHEDULE … SINGLE RETURNS … JOINT RETURNS … Not over $4,550 … Not over $9,100 … $4,550 to $11,400 … $9,100 to $22,800 … $11,400 to $125,000 … $22,800 to $250,000 … Over $125,000 … Over $250,000',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Oregon Legislative Revenue Office, Oregon Public Finance: Basic Facts, Report #1-26, page C2, TY2026 printed whole-dollar base taxes',
      url: 'https://apps.oregonlegislature.gov/liz/2026R1/Downloads/CommitteeMeetingDocument/312065',
      quotedText:
        '$4,550 to $11,400 $216 + 6.75% of income over $4,550 … $9,100 to $22,800 $432 + 6.75% of income over $9,100 … $11,400 to $125,000 $679 + 8.75% of income over $11,400 … $22,800 to $250,000 $1,357 + 8.75% of income over $22,800',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.OR',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'or-stat-316-054-social-security-exclusion': {
    title: 'Oregon subtracts federally taxable Social Security from federal taxable income',
    statement:
      'Oregon starts its resident income-tax base with federal taxable income and then subtracts every Social Security benefit included in federal gross income under Internal Revenue Code section 86. The pack\'s `taxesSocialSecurity: false` expresses that full subtraction; Oregon has no separate retirement exclusion in this record, so private and public retirement distributions remain in the ordinary base.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:OR',
    authority: [{
      kind: 'statute',
      citation: 'Or. Rev. Stat. §316.054',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText:
        '316.054 Social Security benefits to be subtracted from federal taxable income. In addition to the other modifications to federal taxable income contained in this chapter, there shall be subtracted from federal taxable income the amount of any Social Security benefits, as defined in section 86 of the Internal Revenue Code (Title II Social Security or tier 1 railroad retirement benefits) included in gross income for federal income tax purposes under section 86 of the Internal Revenue Code.',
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
      'packages/engine/src/params/state/data/year2026.ts#states.OR',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'or-oar-150-316-0065-railroad-benefits-not-modeled': {
    title: 'Oregon does not tax Railroad Retirement Board benefits: tier 1 comes off with Social Security and tier 2 and the other annuities under OAR 150-316-0065',
    statement:
      '45 U.S.C. 231m(a) forbids any state tax on an annuity or supplemental annuity under the Railroad Retirement Act. 2025 Publication OR-17 (rev. 01-29-26) says the Act prohibits states from taxing certain railroad benefits and pertains to all benefits the Railroad Retirement Board issues; Oregon subtracts tier 1 benefits with Social Security under ORS 316.054, and administrative rule extends the subtraction to the other supplemental RRB benefits, including tier 2, windfall, vested dual and supplemental annuities, under OAR 150-316-0065. There is no Oregon subtraction for retirement benefits paid by private railroad employers. For an Oregon year `characterizedRetirementDelta` subtracts the federally included amount of every pension whose source is Railroad Tier I, Railroad Tier II or Railroad Retirement Act (other) (`railroadRetirementActSubtraction`); a railroad employer’s own plan is tagged as a private pension and is not subtracted, and none of the three counts as a qualifying pension for the ORS 316.157 retirement income credit. A single filer aged 60 with 100,000 dollars of ordinary income that includes a 20,000 dollar tier II annuity has Oregon taxable income of 77,090 dollars after the 2,910 dollar standard deduction and is charged 6,426.375 dollars for 2026; before 2026-09-30 the engine taxed the annuity like any pension and charged 8,176.375, the difference being the 20,000 dollars at the 8.75 percent rate. Settled for a pension tagged with one of the three railroad sources. Railroad unemployment and sickness benefits have no income type in the plan and are outside this record. Title II Social Security remains at `or-stat-316-054-social-security-exclusion`. The publication quoted is for tax year 2025, and the federal statute carries the rule to later years. The id keeps its earlier suffix.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:OR',
    authority: [{
      kind: 'formInstruction',
      citation: 'Oregon Department of Revenue, 2025 Publication OR-17 (rev. 01-29-26), title page',
      url: 'https://www.oregon.gov/dor/forms/FormsPubs/publication-or-17_101-431_2025.pdf',
      quotedText:
        '2025 Publication OR-17 ... 150-101-431 (Rev. 01-29-26)',
    }, {
      kind: 'formInstruction',
      citation: 'Oregon Department of Revenue, 2025 Publication OR-17 (rev. 01-29-26), Railroad Retirement Board benefits (ORS 316.054)',
      url: 'https://www.oregon.gov/dor/forms/FormsPubs/publication-or-17_101-431_2025.pdf',
      quotedText:
        'The Railroad Retirement Act of 1974 prohibits states from taxing certain railroad benefits. This act pertains to all benefits issued by the Railroad Retirement Board (RRB). Oregon allows a subtraction for Tier 1 RRB benefits (the same as for Social Security benefits).',
    }, {
      kind: 'formInstruction',
      citation: 'Oregon Department of Revenue, 2025 Publication OR-17 (rev. 01-29-26), supplemental RRB benefits under OAR 150-316-0065',
      url: 'https://www.oregon.gov/dor/forms/FormsPubs/publication-or-17_101-431_2025.pdf',
      quotedText:
        'The subtraction has been extended by administrative rule to the other supplemental RRB benefits including Tier 2, windfall, vested dual, supplemental annuities, unemployment, and sickness (OAR 150-316-0065).',
    }, {
      kind: 'formInstruction',
      citation: 'Oregon Department of Revenue, 2025 Publication OR-17 (rev. 01-29-26), private railroad-employer pensions',
      url: 'https://www.oregon.gov/dor/forms/FormsPubs/publication-or-17_101-431_2025.pdf',
      quotedText:
        'There is no Oregon subtraction for retirement benefits paid by private railroad employers.',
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
      'packages/engine/src/params/state/data/year2026.ts#states.OR',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#mapPensionSourceToStateKind',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#federalRailroadRetirementActKinds',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#railroadRetirementActSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'ut-code-59-10-114-2-d-railroad-benefits-not-modeled': {
    title: 'Utah subtracts qualifying Railroad Retirement Act of 1974 benefits included in federal AGI',
    statement:
      'The quoted Utah Code §59-10-114(2)(d) version effective October 14, 2025 subtracts from adjusted gross income the amount of a railroad retirement benefit paid in accordance with the Railroad Retirement Act of 1974 to a resident or nonresident individual for the taxable year, to the extent that benefit is included in adjusted gross income on the individual\'s federal return for that year. That October 14 date is the quoted edition\'s effective date, not the original enactment of the railroad exclusion. `computeStateTaxDetailResult` applies that subtraction only to characterized Railroad Retirement Act benefits with a known federally included amount; a private railroad-employer pension is not treated as an RRA benefit. The input is incomplete, rather than zero, when the source or federal-inclusion fact is not established. The subtraction is distinct from the Social Security benefits credit at `ut-code-59-10-114-social-security-tax-credit`; a RRB amount already subtracted is not eligible Social Security-credit base.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: 'Utah Code §59-10-114, edition effective 10/14/2025',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S114_2025101420251206.pdf',
      quotedText:
        'Effective 10/14/2025 59-10-114 Additions to and subtractions from adjusted gross income of an individual.',
    }, {
      kind: 'statute',
      citation: 'Utah Code §59-10-114(2)(d)',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S114_2025101420251206.pdf',
      quotedText:
        '(d) the amount of a railroad retirement benefit: (i) paid: (A) in accordance with The Railroad Retirement Act of 1974, 45 U.S.C. Sec. 231 et seq.; (B) to a resident or nonresident individual; and (C) for the taxable year; and (ii) to the extent that railroad retirement benefit is included in adjusted gross income on that resident or nonresident individual\'s federal individual income tax return for that taxable year;',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2025,
    effectiveThrough: null,
    verifiedOn: '2026-09-09',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.UT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahRailroadSubtraction',
    ],
  },

  'ut-code-59-10-104-2026-individual-rate': {
    title: 'Utah taxes resident individuals at 4.45% for tax years beginning in 2026',
    statement:
      'For taxable years beginning on or after January 1, 2026, Utah imposes a single 4.45 percent rate on a resident individual’s Utah taxable income. The pack carries one flat bracket at that rate for supported single and married-filing-jointly statuses; `bracketTax` applies it to the modeled Utah base before credits. Utah’s taxpayer, Social Security, retirement, and military credits are outside this pre-credit rate record.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'This record registers only the enacted flat rate on modeled taxable income. The separate Social Security benefits credit is registered at `ut-code-59-10-114-social-security-tax-credit`. Whole-return accuracy is outside this record.',
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: '2026 Utah S.B. 60, enrolled, §3 (amending Utah Code §59-10-104)',
      url: 'https://le.utah.gov/~2026/bills/sbillenr/SB0060.pdf',
      quotedText:
        '(1) A tax is imposed on the state taxable income of a resident individual as provided in this section.',
    }, {
      kind: 'statute',
      citation: '2026 Utah S.B. 60, enrolled, §3 (4.45% rate)',
      url: 'https://le.utah.gov/~2026/bills/sbillenr/SB0060.pdf',
      quotedText:
        '(2) For purposes of Subsection (1), for a taxable year, the tax is an amount equal to the … product of: … (a) the resident individual\'s state taxable income for that taxable year; and … (b) 4.45%.',
    }, {
      kind: 'statute',
      citation: '2026 Utah S.B. 60, enrolled, §§4-5',
      url: 'https://le.utah.gov/~2026/bills/sbillenr/SB0060.pdf',
      quotedText:
        'Section 4. Effective Date. … This bill takes effect on May 6, 2026. … Section 5. Retrospective operation. … This bill has retrospective operation for a taxable year beginning on or after January 1, … 2026.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#UT',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
    ],
  },

  'ut-code-59-10-114-social-security-tax-credit': {
    title: 'Utah taxes Social Security but offers a separate Social Security benefits credit',
    statement:
      'Effective January 1, 2026, Utah permits a claimant receiving a Social Security benefit to claim a nonrefundable credit equal to the percentage in §59-10-104(2) multiplied by the benefit included in state taxable income. The credit is reduced by 2.5 cents for each dollar of modified adjusted gross income above $54,000 for a single return or $90,000 for a joint return. S.B. 60 makes the referenced §59-10-104(2) rate 4.45 percent for tax years beginning in 2026. `computeStateTaxDetailResult` uses the characterized amount actually included in Utah taxable income, subtracts any overlapping RRB amount already removed under §59-10-114(2)(d), applies the filing-status phaseout on MAGI less the railroad annuity Utah subtracts, as the TC-40 worksheet does (ut-tc-40-social-security-credit-railroad-magi), and caps the nonrefundable credit at remaining Utah liability. Missing inclusion, MAGI, or overlap evidence is incomplete rather than a zero credit, except that no Social Security in Utah taxable income is a zero credit at any MAGI. The credit is an alternative to the general retirement credit at §59-10-1019 and may be paired with the military credit at §59-10-1043.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: 'Utah Code §59-10-1042(2), effective Jan. 1, 2026',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1042_2026010120250507.pdf',
      quotedText:
        '(2) Except as provided in Section 59-10-1002.2 and Subsections (3) and (4), each claimant on a return that receives a social security benefit may claim a nonrefundable tax credit against taxes otherwise due under this part equal to the product of: (a) the percentage listed in Subsection 59-10-104(2); and (b) the claimant\'s social security benefit that is included in the claimant\'s state taxable income for the taxable year.',
    }, {
      kind: 'statute',
      citation: 'Utah Code §59-10-1042(4), effective Jan. 1, 2026',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1042_2026010120250507.pdf',
      quotedText:
        '(4) The tax credit allowed by Subsection (2) claimed on a return filed under this part shall be reduced by $.025 for each dollar by which modified adjusted gross income for purposes of the return exceeds: (a) for a return filed under this chapter that is allowed a married filing separately status, $45,000; (b) for a return filed under this chapter that is allowed a single filing status, $54,000; (c) for a return filed under this chapter that is allowed a head of household filing status, $90,000; or (d) for a return filed under this chapter that is allowed a joint filing status, $90,000.',
    }, {
      kind: 'statute',
      citation: '2026 Utah S.B. 60, enrolled, §3 (referenced rate)',
      url: 'https://le.utah.gov/~2026/bills/sbillenr/SB0060.pdf',
      quotedText:
        '(2) For purposes of Subsection (1), for a taxable year, the tax is an amount equal to the … product of: … (a) the resident individual\'s state taxable income for that taxable year; and … (b) 4.45%.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#UT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
    ],
  },

  'ut-code-59-10-1019-retirement-credit': {
    title: 'Utah provides a $450 nonrefundable retirement credit to each eligible claimant',
    statement:
      'Utah Code §59-10-1019 makes a claimant born on or before December 31, 1952 eligible regardless of whether the claimant is retired. Each eligible claimant may claim a $450 nonrefundable credit, reduced by 2.5 cents for each dollar of return modified adjusted gross income above the stated filing-status threshold. A return claiming the Social Security credit under §59-10-1042 or the military retirement credit under §59-10-1043 cannot claim this alternative. `computeStateTaxDetailResult` applies the return-level election, phaseout, and liability cap; exact dates of birth and Utah MAGI are required rather than inferred from a rounded age or an ordinary-income amount, except that a return whose claimants were all born after December 31, 1952 has no credit at any MAGI and needs neither MAGI nor filing status.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: 'Utah Code §59-10-1019(1)(a), edition effective 03/23/2022',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1019_2022032320220323.pdf',
      quotedText: '"Eligible claimant" means a claimant, regardless of whether that claimant is retired, who was born on or before December 31, 1952.',
    }, {
      kind: 'statute',
      citation: 'Utah Code §59-10-1019(2)–(4), edition effective 03/23/2022',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1019_2022032320220323.pdf',
      quotedText: 'Except as provided in Section 59-10-1002.2 and Subsections (3) and (4), each eligible claimant may claim a nonrefundable tax credit of $450 against taxes otherwise due under this part. ... An eligible claimant may not: ... claim a tax credit under this section for a taxable year if a tax credit under Section 59-10-1042 or 59-10-1043 is claimed on the claimant\'s return for the same taxable year. ... The tax credit allowed by Subsection (2) claimed on a return filed under this part shall be reduced by $.025 for each dollar by which modified adjusted gross income for purposes of the return exceeds:',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2022,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.UT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahRetirementCredit',
    ],
  },

  'ut-code-59-10-114-2-i-401a-prior-state-tax-subtraction': {
    title: 'Utah subtracts a federally included qualified-plan distribution previously taxed by another state',
    statement:
      'Utah Code §59-10-114(2)(i) permits the specified subtraction only for a distribution from a qualified IRC §401(a) retirement plan that is included in federal adjusted gross income and was taxed by another state, the District of Columbia, or a United States possession in the contribution year. `computeStateTaxDetailResult` requires the §401(a) identity and the prior-tax state evidence, and limits the subtraction to characterized federally included dollars and remaining state basis. IRA, 403(b), and 457 distributions do not satisfy this record merely because they are retirement distributions. A 401(k) label alone neither establishes nor disproves qualification under section 401(a); actual plan and prior-tax history control.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: 'Utah Code §59-10-114(2)(i), edition effective 10/14/2025',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S114_2025101420251206.pdf',
      quotedText: '(i) an amount of a distribution from a qualified retirement plan under Section 401(a), Internal Revenue Code, if: (i) the amount of the distribution is included in adjusted gross income on the resident or nonresident individual\'s federal individual income tax return for the taxable year; and (ii) for the taxable year when the amount of the distribution was contributed to the qualified retirement plan, the amount of the distribution: (A) was not included in adjusted gross income on the resident or nonresident individual\'s federal individual income tax return for the taxable year; and (B) was taxed by another state of the United States, the District of Columbia, or a possession of the United States;',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2025,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.UT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahPriorTaxed401aSubtraction',
    ],
  },

  'wa-dor-no-broad-individual-income-tax': {
    title: 'Washington has no broad individual income-tax figure in the per-state tax data',
    statement:
      'Washington\'s staged Department of Revenue page describes a capital-gains excise that applies only to individuals and only on sales or exchanges of long-term capital assets under RCW 82.87, not a broad tax on wages, pensions, IRA distributions, or Social Security. The pack therefore keeps `hasIncomeTax: false`, so the ordinary-income state-tax path returns zero and `capitalGainsAsOrdinary: true` is inert on that path. The separate capital-gains excise levy itself is registered at `wa-rcw-82-87-capital-gains-excise` and is not settled by this record. Through 2027 only: ESSB 6346 imposes a broad tax from 2028 (wa-essb-6346-2028-income-tax).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:WA',
    authority: [{
      kind: 'stateAgencyPublication',
      citation: 'Washington Department of Revenue, Capital gains tax',
      url: 'https://dor.wa.gov/taxes-rates/other-taxes/capital-gains-tax',
      quotedText:
        'The 2021 Washington State Legislature passed ESSB 5096 ( RCW 82.87 ) which created a 7% tax on the sale or exchange of long-term capital assets such as stocks, bonds, business interests, or other investments and tangible assets. This tax only applies to individuals.',
    }, {
      kind: 'statute',
      citation: 'Wash. Rev. Code §82.87.040(1)',
      url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.040',
      quotedText:
        '(1)(a) Beginning January 1, 2022, an excise tax is imposed on the sale or exchange of long-term capital assets. Only individuals are subject to payment of the tax, which equals seven percent multiplied by an individual\'s Washington capital gains. (b) Beginning January 1, 2025, an additional excise tax is imposed on the sale or exchange of long-term capital assets, which equals 2.90 percent multiplied by the portion of an individual\'s Washington capital gains exceeding $1,000,000.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2027,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#WA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },

  'wa-essb-6346-2028-income-tax': {
    title: 'Washington taxes income above a $1,000,000 deduction at 9.9% from 2028, unless Initiative 645 passes on November 3, 2026',
    statement:
      'ESSB 6346 (chapter 238, Laws of 2026, approved March 30, 2026) imposes from January 1, 2028 a tax on individuals of 9.90% of Washington taxable income (section 201). Washington base income is federal adjusted gross income as modified (section 101(11)); long-term capital gains are deducted from it (section 302(1)); and Washington taxable income is base income less a standard deduction of $1,000,000 per individual, or $1,000,000 combined for spouses or registered domestic partners however they file (section 314), indexed from October 2029 (section 316). Taxable Social Security and retirement distributions are in federal AGI, and the act allows no subtraction for them. The figures enacted for 2028 (params/state/data/enacted2028.ts) switch Washington’s income tax on: 9.9% above a $1,000,000 deduction for a single filer or a couple, the federally taxable share of Social Security included, capital gains outside the base, and the deduction indexed as section 316 provides from 2029 (wa-essb-6346-s316-standard-deduction-indexing). On $1,500,000 of ordinary income in 2028 that is $49,500 a year; a couple with $3,000,000 owes $198,000. A vote is pending: Initiative 645, certified by the Secretary of State and on the November 3, 2026 ballot, repeals chapter 238, Laws of 2026; and section 1202 voids the act if a court of final jurisdiction invalidates section 201. The enacted law is loaded as current law, and this record and the 2028 figures are revisited when the vote is decided. Short-term capital gains, which the act keeps in the base, fall outside it in the engine along with long-term gains. Section 302(3) adds back, for a filer who owes the RCW 82.87 capital gains tax that year, the Washington capital gains taxed under it plus the amount deducted under RCW 82.87.060(1), and section 205 credits the capital gains tax against the income tax; the engine models neither, nor the RCW 82.87 excise itself (wa-rcw-82-87-capital-gains-excise), so it leaves every long-term gain out of the Washington base, which understates the income tax of such a filer before the credit. Settled for the law in force on 2026-09-28, with section 302(3) a stated limit.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'Enacted law with a vote pending is loaded as current law, with the vote named and dated (decision of 2026-09-28, State income tax follows each state’s enacted law). The Secretary of State’s scan of Initiative 645’s text has no text layer; its title, which names chapter 238, Laws of 2026 as the chapter it repeals, was read on the page image, and the certification is quoted from the signature statistics page. The session law carries line numbers, so each quote stops at a line end and resumes after an elision.',
    jurisdiction: 'state:WA',
    authority: [{
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 201',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'Sec. 201. TAX IMPOSED—RATES. (1) Beginning January … 1, 2028, a tax is imposed on the receipt of Washington taxable … income. Only individuals are subject to payment of the tax, which … equals 9.90 percent multiplied by an individual’s Washington taxable',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 314',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'Sec. 314. ONE MILLION DOLLAR STANDARD DEDUCTION. … deduction of $1,000,000 per individual, or in the case of spouses or … state registered domestic partners, their combined standard deduction … is $1,000,000, regardless of whether they file joint or separate',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 302(1)',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'Sec. 302. LONG-TERM CAPITAL GAINS AND LOSSES. (1) … In computing a taxpayer’s Washington base income, the taxpayer must … term capital gains that have been included in computing federal',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 302(3)',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'income, a taxpayer must add to the taxpayer’s federal adjusted gross … income the amount of Washington capital gains subject to tax under … chapter 82.87 RCW for the same taxable year, plus the amount deducted … under RCW 82.87.060(1).',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, approval',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText: 'Approved by the Governor March 30, 2026. Filed in Office of Secretary of State March 31, 2026.',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Washington Secretary of State, Submitted Signature Statistics, Initiative 645',
      url: 'https://www.sos.wa.gov/elections/initiatives-referenda/submitted-signature-statistics',
      quotedText: 'IP26-645 33,244 509,365 Certified 15,281 --- 12,936 --- … IP26-645 concerns state and local taxes.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2028,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2028.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2028.ts#states.WA',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
    ],
  },
  'wa-essb-6346-s316-standard-deduction-indexing': {
    title: 'Washington indexes its $1,000,000 deduction every second October from 2029, by one year’s inflation, for that year’s own tax year',
    statement:
      'ESSB 6346 (chapter 238, Laws of 2026), section 316(1): beginning October 2029 and each October of an odd-numbered year after, the Department of Revenue multiplies the current standard deduction by one plus the percentage by which the most current consumer price index available on October 1 exceeds the index for the prior 12-month period (the index for urban wage earners and clerical workers, section 316(2)), rounds the result to the nearest $1,000, makes no adjustment that would reduce it, and the adjusted amount takes effect for taxes due in the following calendar year. The engine reads that as the tax year in which the adjustment is made, whose tax is due the following April, so the deduction changes for 2029 and every second year after (2031, 2033 and on), each time by one 12-month change, and grows at about half the rate of inflation. The figures enacted for 2028 (params/state/data/enacted2028.ts) mark the deduction with that schedule, and tax/stateEnactedLaw.ts#statutorilyIndexedStandardDeduction projects it at the plan’s inflation: the yearly rate that compounds to the year’s cumulative inflation factor, which is the plan’s rate when its inflation is constant and the path’s average rate along a Monte Carlo series. At 2.5% a year the deduction is $1,025,000 for 2029 and 2030, $1,051,000 for 2031 and 2032, $1,077,000 for 2033 and 2034, and $1,104,000 for 2035; a single filer with $1,500,000 of Washington base income owes $47,025 for 2029 and $44,451 for 2031, where the deduction held at $1,000,000 gave $49,500. Unsettled because the Department has published no income-tax deduction yet; the reading taken is the act’s own usage and the Department’s under the same words for the capital gains tax.',
    classification: 'unsettled',
    contraryReading:
      'The adjustment made each October applies to the next tax year, so the first change is for 2030: taxes due in the following calendar year read as the following tax year. The deduction would then be $1,000,000 for 2029 and a year behind after, the same in even years and one step lower in odd ones. At 2.5% a year a single filer with $1,500,000 of Washington base income would owe $2,475 more for 2029 ($49,500 against $47,025), $2,574 more for 2031 ($47,025 against $44,451) and $2,673 more for 2035 ($41,877 against $39,204).',
    errorDirection: null,
    conventionRationale:
      'The act uses the same words for the tax year whose return is due the next year: sections 204 and 205 begin in tax year 2028 with taxes due in 2029. The Department applies the identical wording of the capital gains tax (RCW 82.87.150) to the tax year in which each adjustment is made: its page lists the deduction for 2025, set after the 2025 adjustment, as the latest, with none yet for 2026. The plan’s general inflation stands in for the consumer price index the section names. The session law carries line numbers, so each quote stops at a line end and resumes after an elision.',
    jurisdiction: 'state:WA',
    authority: [{
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 316(1)',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'Sec. 316. INDEX FOR INFLATION. (1) Beginning … October 2029 and each October of an odd-numbered year thereafter, the … department must adjust the standard deduction under section 314 of … this act by multiplying the current standard deduction amount by one … plus the percentage by which the most current consumer price index … available on October 1st of the current year exceeds the consumer … price index for the prior 12-month period, and rounding the result to … the nearest $1,000',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 316(1), no reduction and effective year',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'If an adjustment under this subsection (1) would … reduce the standard deduction amount, the department must not adjust … calculated under this subsection (1) takes effect for taxes due in … the following calendar year',
    }, {
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 205(1), the act’s usage of taxes due',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'TAXES. (1) Beginning in tax year 2028 with taxes due in 2029, a … nonrefundable credit is allowed against taxes due under this chapter',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Washington Department of Revenue, Capital gains tax, deductions',
      url: 'https://dor.wa.gov/taxes-rates/other-taxes/capital-gains-tax',
      quotedText:
        'The standard deduction for 2025 is $278,000. In 2024 the standard deduction was $270,000 per year per individual, married couple, or domestic partnership.',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2029,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2028.ts',
      'packages/engine/src/tax/stateEnactedLaw.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2028.ts#states.WA',
      'packages/engine/src/tax/stateEnactedLaw.ts#statutorilyIndexedStandardDeduction',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxYearResult',
    ],
  },
  'wa-essb-6346-s301-direct-qcd-conformity': {
    title: 'Washington excludes a qualified charitable distribution from its 2028 income tax because the federal return excludes it',
    statement:
      'ESSB 6346 (chapter 238, Laws of 2026), section 301: Washington base income starts from federal adjusted gross income, and an item of income excluded from federal adjusted gross income is excluded from the tax unless sections 302 through 309 include it. None of those sections includes a qualified charitable distribution, so the IRC 408(d)(8) exclusion carries into Washington from 2028, the first year of the tax. The figures enacted for 2028 (params/state/data/enacted2028.ts) mark Washington’s direct-QCD policy as conforming from 2028, so a Washington year with a direct QCD is priced exactly rather than marked incomplete. Before this record the policy was unset, so from 2028 every Washington plan with a QCD was marked incomplete and the optimizer set its recommendations aside. Unknown direct-transfer eligibility and split-interest transfers still do not silently conform.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The session law carries line numbers, so the quote stops at a line end and resumes after an elision.',
    jurisdiction: 'state:WA',
    authority: [{
      kind: 'statute',
      citation: 'ESSB 6346, ch. 238, Laws of 2026, section 301',
      url: 'https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf',
      quotedText:
        'deduction. If an item of income is excluded from federal adjusted … gross income, it is excluded from the tax under this chapter unless … specifically included as provided in sections 302 through 309 of this',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2028,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2028.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateQcdHsa.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2028.ts#states.WA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateQcdHsa.ts#stateDirectQcdCollectionAdjustment',
    ],
  },
  'wa-rcw-82-87-capital-gains-excise': {
    title: 'Washington’s long-term capital-gains excise is absent from the state-tax surface',
    statement:
      'RCW 82.87.040 imposes a separate excise on an individual’s Washington capital gains from sales or exchanges of long-term capital assets, with a further tier above $1,000,000, and RCW 82.87.050 excepts retirement-savings vehicles. Typed absence: `model/plan.ts` and `params/types.ts` do not carry the holding-period, Washington allocation, adjusted-capital-gain, exemption, deduction, or $1,000,000 tier facts needed to price that levy, and `tax/stateTax.ts` has no refusal naming the missing excise — with `hasIncomeTax: false` a capital-gain input emits zero state tax and continues, so the ordinary path never surfaces the levy.',
    classification: 'outOfScope',
    outOfScope: {
      shape: 'inexpressibleInput',
      missingInputFacts: [
      'the holding period that makes a capital asset long-term',
      'the Washington allocation of the gain',
      'adjusted capital gain after the statutory exemptions and deductions',
      'the 1,000,000-dollar tier boundary in the ParameterPack',
      ],
    },
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:WA',
    authority: [{
      kind: 'statute',
      citation: 'Wash. Rev. Code §82.87.040(1)',
      url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.040',
      quotedText:
        '(1)(a) Beginning January 1, 2022, an excise tax is imposed on the sale or exchange of long-term capital assets. Only individuals are subject to payment of the tax, which equals seven percent multiplied by an individual\'s Washington capital gains. (b) Beginning January 1, 2025, an additional excise tax is imposed on the sale or exchange of long-term capital assets, which equals 2.90 percent multiplied by the portion of an individual\'s Washington capital gains exceeding $1,000,000.',
    }, {
      kind: 'statute',
      citation: 'Wash. Rev. Code §82.87.050, lead-in',
      url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.050',
      quotedText:
        'This chapter does not apply to the sale or exchange of:',
    }, {
      kind: 'statute',
      citation: 'Wash. Rev. Code §82.87.050(3)',
      url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.050',
      quotedText:
        '(3) Assets held under a retirement savings account under Title 26 U.S.C. Sec. 401(k) of the internal revenue code, a tax-sheltered annuity or custodial account described in Title 26 U.S.C. Sec. 403(b) of the internal revenue code, a deferred compensation plan under Title 26 U.S.C. Sec. 457(b) of the internal revenue code, an individual retirement account or individual retirement annuity described in Title 26 U.S.C. Sec. 408 of the internal revenue code, a Roth individual retirement account described in Title 26 U.S.C. Sec. 408A of the internal revenue code, an employee defined contribution program, an employee defined benefit plan, or a similar retirement savings vehicle, whether foreign or domestic, that penalizes withdrawals until the legal or beneficial owner reaches a certain age;',
    }, {
      kind: 'stateAgencyPublication',
      citation: 'Washington Department of Revenue, Capital gains tax',
      url: 'https://dor.wa.gov/taxes-rates/other-taxes/capital-gains-tax',
      quotedText:
        'The 2021 Washington State Legislature passed ESSB 5096 ( RCW 82.87 ) which created a 7% tax on the sale or exchange of long-term capital assets such as stocks, bonds, business interests, or other investments and tangible assets. This tax only applies to individuals.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: [
      'packages/engine/src/model/plan.ts',
      'packages/engine/src/params/types.ts',
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/model/plan.ts#planSchema',
      'packages/engine/src/params/state/data/year2026.ts#WA',
      'packages/engine/src/params/types.ts#ParameterPack',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetail',
    ],
  },
  'co-39-22-104-p-7-high-income-addback': {
    title: 'Colorado limits federal deductions for high-AGI returns in 2026',
    statement: 'For federal AGI at least $300,000, add back the claimed federal standard or itemized deduction exceeding $1,000 single or $2,000 joint. Below that threshold no subsection (p.7) addback applies. The actual federal deduction used is required; applying another Colorado standard deduction would count it twice.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CO',
    authority: [
      {
        kind: 'statute',
        citation: 'C.R.S. 39-22-104(3)(p.7)',
        url: 'https://olls.info/crs/crs2026-title-39.htm',
        quotedText: 'For income tax years commencing on or after January 1, 2026, for taxpayers who claim itemized deductions as defined in section 63 (d) of the internal revenue code or the standard deduction as defined in section 63 (c) of the internal revenue code and who have a federal adjusted gross income in the income tax year equal to or exceeding three hundred thousand dollars: … For a taxpayer who files a single return, the amount by which the itemized deductions deducted from gross income under section 63 (a) of the internal revenue code exceed, or the standard deduction deducted from gross income under section 63 (c) of the internal revenue code exceeds one thousand dollars; and … For taxpayers who file a joint return, the amount by which the itemized deductions deducted from gross income under section 63 (a) of the internal revenue code exceed, or the standard deduction deducted from gross income under section 63 (c) of the internal revenue code exceeds two thousand dollars.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateColoradoTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CO',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateColoradoTax.ts#coloradoHighAgiFederalDeductionAddback',
    ],
  },
  'id-code-63-3022a-qualified-retirement-deduction': {
    title: 'Idaho permits only named and individually eligible retirement benefits',
    statement: 'Eligible CSRS/FSRDS and specified Idaho firefighter/police benefits require age 65 or age 62 and disability. Military has its distinct disabled/age-62/employment-filing test. Married taxpayers must file jointly. FERS and generic private or public plans are excluded. The statutory maximum is reduced by household Social Security and Railroad Retirement benefits and cannot exceed qualifying federally included income. Survivor and remarriage facts remain necessary where applicable.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:ID',
    authority: [
      {
        kind: 'statute',
        citation: 'Idaho Code 63-3022A(1)–(3)',
        url: 'https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3022a/',
        quotedText: 'If such individual has either attained age sixty-five (65) years or has attained age sixty-two (62) years and is classified as disabled: (i) Retirement annuities paid to a retired employee or the unmarried widow or widower of a retired employee by the United States of America under the: 1. Civil service retirement system; or 2. Foreign service retirement and disability system; or 3. Offset program of the civil service retirement system or foreign service retirement and disability system. (ii) Retirement benefits paid from the firefighters’ retirement fund of the state of Idaho to a retired firefighter or the unremarried widow or widower of a retired firefighter. (iii) Retirement benefits paid to a retired Idaho city police officer: 1. By a city or its agent in regard to a police retirement fund that no longer admits new members and on January 1, 2012, was administered by a city in this state; or 2. In regard to a police retirement fund that no longer admits new members and on January 1, 2012, was administered by the public employee retirement system of Idaho; or 3. By the public employee retirement system of Idaho to a retired police officer in regard to Idaho employment not included in the federal social security retirement system; or 4. An unremarried widow or widower of a person described in 1., 2., or 3. of this subparagraph. … Retirement benefits paid by the United States of America to a retired member of the military services of the United States, or the unremarried widow or widower of such member, who: (i) Is classified as disabled, as defined in subsection (4) of this section; (ii) Has attained the age of sixty-two (62) years by the end of the tax year; or (iii) Was employed during the tax year and received sufficient income from such employment to be required to file a federal return under section 6012(a)(1) of the Internal Revenue Code. … The amount of retirement benefits that may be deducted from taxable income shall be an amount not in excess of maximum retirement benefits under the social security act, as amended, on the date on which this act is passed and approved, including adjustments to be made based on consumer price index adjustments provided in section 215 of the social security act. The state tax commission shall ascertain benefit changes made in accordance with the social security act and publish the appropriate deduction amounts provided by this section reflecting such changes annually. … Taxpayers not described in paragraphs (a), (b), (c), and (d) of this subsection may not deduct any amount of retirement benefits under this section. This includes retirement benefits paid by the federal employees retirement system or foreign service pension system. … The total deduction under this section may not exceed the total amount of retirement benefits or annuities that are described in subsection (1) of this section and that are included in the taxpayer’s gross income in the tax year. If the taxpayer or the taxpayer’s spouse receives retirement benefits under the federal railroad retirement act or the federal social security act in the tax year, then the amount of any retirement annuities computed under subsection (2) of this section shall be reduced by the amount of such federal railroad retirement act and federal social security act retirement benefits received by either the taxpayer or the taxpayer’s spouse, and the lesser of the amount so computed or the total amount of retirement benefits or annuities that are described in subsection (1) of this section and that are included in the taxpayer’s gross income shall constitute the allowable deduction.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.ID',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#idahoQualifiedRetirementDeduction',
    ],
  },
  'mt-long-term-capital-gain-schedule': {
    title: 'Montana stacks long-term gains above ordinary taxable income',
    statement: 'TY2026 net long-term capital gains use 3.0% and 4.1%, with the rate boundary shared with ordinary income: $47,500 single/MFS, $71,250 HOH and $95,000 joint/QSS. Ordinary taxable income consumes the lower band first. A return cannot apply the full lower capital-gain band again independently of ordinary income.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:MT',
    authority: [
      {
        kind: 'stateAgencyPublication',
        citation: 'Montana DOR HB337 notice',
        url: 'https://revenuefiles.mt.gov/news/recent-news/HB-337',
        quotedText: 'The rates on long-term capital gains remain at 3.0% and 4.1%; however, the bill does adjust the brackets to match the new ranges for ordinary income.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.MT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#montanaLtcgTax',
    ],
  },
  'mt-mca-15-30-2103-2027-rate-schedule': {
    title: 'Montana taxes TY2027 income at 4.7% and 5.4%, with breaks at $65,000, $97,500 and $130,000',
    statement:
      'MCA 15-30-2103, in the version effective January 1, 2027 (HB 337, Ch. 227, L. 2025), taxes Montana taxable income at 4.7% on the first $130,000 for a joint return or surviving spouse, $97,500 for a head of household, and $65,000 for a single filer and for a married individual filing separately, and at 5.4% above. Net long-term capital gains are taxed at 3.0% up to the same break less nonqualified taxable income and 4.1% above. Subsection (3) indexes the breaks by the modified inflation factor, which divides the June CPI of the year before the tax year by the June 2026 CPI under (4)(a) and 15-30-2101(12); for 2027 that factor is exactly 1, so the statutory breaks are the 2027 breaks and the first indexed ones are 2028\'s. The rates enacted for 2027 (params/state/data/enacted2027.ts) carry these ordinary brackets for all four filing statuses and the capital-gain schedule, read as enacted rather than projected from 2026, and hold them nominally for later years, so the 2028 indexing is not applied. Settled for the 2027 schedule. The standard deduction is not a figure of this schedule: Montana adopts the federal standard deduction, which follows the federal figure and the projection’s inflation scale, and the other fields are the 2026 figures; later years are outside this record. The plan models single and married filing jointly: head of household needs a dependent, which the plan does not collect, so the head-of-household figures here are used only on a state return whose filing status is set to head of household (in the planner, the state filing status under Assumptions, State tax worksheet facts).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The 2027 version indexes its breaks from a June 2026 base, so its first adjustment is for 2028 and the 2027 breaks are the ones printed in the statute. Later years hold the 2027 breaks rather than index them, as every state schedule does after its latest published year.',
    jurisdiction: 'state:MT',
    authority: [{
      kind: 'statute',
      citation: 'MCA 15-30-2103 (effective January 1, 2027), heading',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(Effective January 1, 2027) Rate of tax -- net long-term capital gains -- definitions.',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(1)(a) (effective January 1, 2027), joint return and surviving spouse',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(i) on the first $130,000 of Montana taxable income or any part of that income, 4.7%; (ii) on any Montana taxable income in excess of $130,000 or any part of that income, 5.4%;',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(1)(b) (effective January 1, 2027), head of household',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(i) on the first $97,500 of Montana taxable income or any part of that income, 4.7%; (ii) on any Montana taxable income in excess of $97,500 or any part of that income, 5.4%;',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(1)(c) (effective January 1, 2027), single',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(c) for every individual other than a surviving spouse or head of household who is not a married individual: (i) on the first $65,000 of Montana taxable income or any part of that income, 4.7%; (ii) on any Montana taxable income in excess of $65,000 or any part of that income, 5.4%;',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(1)(d) (effective January 1, 2027), married filing separately',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(d) for every married individual who does not make a joint return and for every estate or trust not exempt from taxation under the Internal Revenue Code: (i) on the first $65,000 of Montana taxable income or any part of that income, 4.7%; (ii) on any Montana taxable income in excess of $65,000 or any part of that income, 5.4%.',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(2)(a) (effective January 1, 2027), joint net long-term capital gains',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(i) on the first $130,000 less nonqualified taxable income of net long-term capital gains, 3.0%; (ii) on net long-term capital gains that exceed $130,000 less nonqualified taxable income or any part of that income, 4.1%,',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(2)(b) (effective January 1, 2027), head of household net long-term capital gains',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(i) on the first $97,500 less nonqualified taxable income of net long-term capital gains, 3.0%;',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(2)(c) (effective January 1, 2027), single net long-term capital gains',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(i) on the first $65,000 less nonqualified taxable income of net long-term capital gains, 3.0%;',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(3) (effective January 1, 2027), indexing',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(3) By November 1 of each year, the department shall multiply the bracket amounts contained in subsections (1) and (2) by the modified inflation factor for the following tax year and round the cumulative brackets to the nearest $100.',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2103(4)(a) (effective January 1, 2027), modified inflation factor',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html',
      quotedText:
        '(a) "Modified inflation factor" has the same meaning as "inflation factor" as defined in 15-30-2101, except that the consumer price index for June 2026 is substituted for the consumer price index for June 2023.',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2101(12), inflation factor',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0010/0150-0300-0210-0010.html',
      quotedText:
        '"Inflation factor" means a number determined for each tax year by dividing the consumer price index for June of the previous tax year by the consumer price index for June 2023.',
    }],
    volatility: 'annuallyIndexed',
    effectiveFrom: 2027,
    effectiveThrough: 2027,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.MT',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
      'packages/engine/src/tax/stateWestExtras.ts#montanaLtcgTax',
    ],
  },
  'or-316-157-retirement-income-credit': {
    title: 'Oregon caps the age-62 retirement credit by net pension and liability',
    statement: 'An eligible recipient age 62 or older receives 9% of net qualifying pension income, capped by remaining Oregon liability. Net pension is capped at $7,500 nonjoint/$15,000 joint, reduced by household Social Security/Tier-I benefits and household income above $15,000/$30,000. Only qualifying pension included in Oregon taxable income enters; a gross pension amount alone does not establish the credit. The credit cannot be claimed for tax years from 2032 (or-laws-2009-c913-s36-retirement-credit-ends-2032). For a part-year resident Form OR-40-P multiplies the tax by the Oregon percentage on line 45 and subtracts the standard credits of Schedule OR-ASC-NP, this one (code 811) among them, on lines 50 to 53, figured on the pension in the Oregon column (Publication OR-17): the slice of a year split between states takes the credit after its ratio, on its own rows (tax/stateTax.ts#computeSplitYearResult). Before 2026-10-08 the slice was the months share of the year without the household facts, so it dropped the credit: a single filer of 66 with a $12,000 pension and $8,000 of interest, six months resident, $588.19 where the form gives $363.19.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:OR',
    authority: [
      {
        kind: 'statute',
        citation: 'ORS 316.157',
        url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
        quotedText: '(1) In the case of an eligible individual, there shall be allowed as a credit against the taxes otherwise due under this chapter for the taxable year an amount equal to the lesser of the tax liability of the taxpayer or nine percent of net pension income. (2) For purposes of this section: (a) “Eligible individual” means any individual who is receiving pension income and who has attained 62 years of age before the close of the taxable year. (b) “Household income” means the aggregate income of the taxpayer and the spouse of the taxpayer who reside in the household, that was received during the taxable year for which a credit is claimed, except that “household income” does not include Social Security benefits received by the taxpayer or the spouse of the taxpayer. (c) “Income” means “adjusted gross income” as defined in the federal Internal Revenue Code, as amended and in effect on December 31, 2023, even when the amendments take effect or become operative after that date, relating to the measurement of taxable income of individuals, estates and trusts, with the following modifications: (A) There shall be added to adjusted gross income the following items of otherwise exempt income: (i) The gross amount of any otherwise exempt pension less return of investment, if any. (ii) Child support received by the taxpayer. (iii) Inheritances. (iv) Gifts and grants, the sum of which are in excess of $500 per year. (v) Amounts received by a taxpayer or spouse of a taxpayer for support from a parent who is not a member of the taxpayer’s household. (vi) Life insurance proceeds. (vii) Accident and health insurance proceeds, except reimbursement of incurred medical expenses. (viii) Personal injury damages. (ix) Sick pay that is not included in federal adjusted gross income. (x) Strike benefits excluded from federal gross income. (xi) Worker’s compensation, except for reimbursement of medical expense. (xii) Military pay and benefits. (xiii) Veteran’s benefits. (xiv) Payments received under the federal Social Security Act that are excluded from federal gross income. (xv) Welfare payments, except as follows: (I) Payments for medical care, drugs and medical supplies, if the payments are not made directly to the welfare recipient; (II) In-home services authorized and approved by the Department of Human Services; and (III) Direct or indirect reimbursement of expenses paid or incurred for participation in work or training programs. (xvi) Nontaxable dividends. (xvii) Nontaxable interest not included in federal adjusted gross income. (xviii) Rental allowance paid to a minister that is excluded from federal gross income. (xix) Income from sources without the United States that is excluded from federal gross income. (B) Adjusted gross income shall be increased due to the disallowance of the following deductions: (i) The amount of the net loss, in excess of $1,000, from all dispositions of tangible or intangible properties. (ii) The amount of the net loss, in excess of $1,000, from the operation of a farm or farms. (iii) The amount of the net loss, in excess of $1,000, from all operations of a trade or business, profession or other activity entered into for the production or collection of income. (iv) The amount of the net loss, in excess of $1,000, from tangible or intangible property held for the production of rents, royalties or other income. (v) The amount of any net operating loss carryovers or carrybacks included in federal adjusted gross income. (vi) The amount, in excess of $5,000, of the combined deductions or other allowances for depreciation, amortization or depletion. (vii) The amount added or subtracted, as required within the context of this section, for adjustments made under ORS 316.680 (2)(d) and 316.707 to 316.737. (C) “Income” does not include the following: (i) Any governmental grant that must be used by the taxpayer for rehabilitation of the homestead of the taxpayer. (ii) Any refund of Oregon personal income taxes that were imposed under this chapter. (d) “Net pension income” means: (A) For eligible individuals filing a joint return, the lesser of the pension income of the eligible individuals received during the taxable year or the excess, if any, of $15,000 over the sum of the following amounts: (i) Any Social Security benefits received by the eligible individual, or by the spouse of the individual, during the taxable year; and (ii) The excess, if any, of household income over $30,000. (B) For an eligible individual filing a return other than a joint return, the lesser of the pension income of the eligible individual received during the taxable year or the excess, if any, of $7,500 over the sum of the following amounts: (i) Any Social Security benefits received by the eligible individual during the taxable year; and (ii) The excess, if any, of household income over $15,000. (e) “Pension income” means income included in Oregon taxable income from: (A) Distributions from or pursuant to an employee pension benefit plan, as defined in section 3(2) of the Employee Retirement Income Security Act of 1974, which satisfies the requirements of section 401 of the Internal Revenue Code; (B) Distributions from or pursuant to a public retirement system of this state or a political subdivision of this state, or a public retirement system created by an Act of this state or a political subdivision of this state, or the public retirement system of any other state or local government; (C) Distributions from or pursuant to a federal retirement system created by the federal government for any officer or employee of the United States, including any person retired from service in the United States Civil Service, the Armed Forces of the United States or any agency or subdivision thereof; (D) Distributions or withdrawals from or pursuant to an eligible deferred compensation plan which satisfies the requirements of section 457 of the Internal Revenue Code; (E) Distributions or withdrawals from or pursuant to an individual retirement account, annuity or trust or simplified employee pension which satisfies the requirements of section 408 of the Internal Revenue Code; and (F) Distributions or withdrawals from or pursuant to an employee annuity, including custodial accounts treated as annuities, subject to section 403 (a) or (b) of the Internal Revenue Code. (f) “Social Security benefits” means Social Security benefits, as defined in section 86 of the Internal Revenue Code (Title II Social Security or tier 1 railroad retirement benefits).',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2031,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.OR',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateTax.ts#oregonRetirementCredit',
      'packages/engine/src/tax/stateTax.ts#computeSplitYearResult',
      'packages/engine/src/tax/stateWestExtras.ts#oregonRetirementIncomeCredit',
    ],
  },
  'or-laws-2009-c913-s36-retirement-credit-ends-2032': {
    title: 'Oregon’s retirement income credit cannot be claimed for tax years from 2032',
    statement:
      'Oregon Laws 2009, chapter 913, section 36, as last amended by Oregon Laws 2025, chapter 562, section 5 and printed as a note to ORS 316.157, provides that the retirement income credit may not be claimed for tax years beginning on or after January 1, 2032. The 2026 session did not change it. The figures enacted for 2032 (params/state/data/enacted2032.ts) end the credit’s block, and the engine prices no credit, and asks for none of its facts, from 2032. Before the survey of 2026-09-28 the engine kept the credit in every year, understating tax by up to the credit, $675 for a single filer at 65 with a $10,000 pension and $15,000 of household income. Settled for the end date.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:OR',
    authority: [{
      kind: 'statute',
      citation: 'Or. Laws 2009, ch. 913, §36, as amended by Or. Laws 2025, ch. 562, §5 (note to ORS 316.157)',
      url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors316.html',
      quotedText:
        'Sec. 36. A credit may not be claimed under ORS 316.157 for tax years beginning on or after January 1, 2032. [2009 c.913 §36; 2013 c.750 §9; 2019 c.579 §27; 2025 c.562 §5]',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2032,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2032.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2032.ts#states.OR',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
    ],
  },

  'ut-code-59-10-1043-military-retirement-credit': {
    title: 'Utah credits taxable military retirement at the current state rate',
    statement: 'The military credit equals 4.45% for TY2026 of qualifying military retirement, including qualifying survivor pay, included in federal AGI. Social Security, IRA/401(k) withdrawals and nonmilitary federal pensions are excluded. The return may combine military with Social Security credit, or elect general retirement credit instead. Nonrefundable liability and residency apportionment limits apply; no carryforward is created. The credit has no phase-out, so the election needs MAGI only when a competing credit can depend on it: a return with no claimant born on or before December 31, 1952 has no retirement credit and one with no Social Security in Utah taxable income has no Social Security credit, at any MAGI. Before 2026-10-07 the projection never supplied the 59-10-114 additions MAGI needs (ut-code-59-10-114-1-additions-in-utah-magi) and the election demanded MAGI regardless, so the military credit was withheld in every projected year: a single filer with $100,000 of military pay paid $4,450.00, incomplete, where the credit leaves $0.00.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [
      {
        kind: 'statute',
        citation: 'Utah Code 59-10-1043(1)–(3)',
        url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1043_2022032320220323.pdf',
        quotedText: '(1) As used in this section: (a) (i) "Military retirement pay" means retirement pay, including survivor benefits, that relates to service in the armed forces or the reserve components, as described in 10 U.S.C. Sec. 10101. (ii) "Military retirement pay" does not include: (A) Social Security income; (B) 401(k) or IRA distributions; or (C) income from other sources. (b) "Survivor benefits" means the retired pay portion of the benefits described in 10 U.S.C. Secs. 1447 through 1455. (2) Except as provided in Section 59-10-1002.2, a claimant who receives military retirement pay may claim a nonrefundable tax credit against taxes equal to the product of: (a) the percentage listed in Subsection 59-10-104(2); and (b) the amount of military retirement pay that is included in adjusted gross income on the claimant\'s federal income tax return for the taxable year. (3) A claimant may not: (a) carry forward or carry back the amount of a tax credit that exceeds the claimant\'s tax liability for the taxable year; or (b) claim a tax credit under this section for a taxable year if a tax credit under Section 59-10-1019 is claimed on the claimant\'s return for the same taxable year.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.UT',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahMilitaryRetirementCredit',
      'packages/engine/src/tax/stateWestExtras.ts#utahSelectNonrefundableCredit',
      'packages/engine/src/tax/stateWestExtras.ts#utahRetirementCredit',
      'packages/engine/src/tax/stateWestExtras.ts#utahSocialSecurityCredit',
    ],
  },
  'ca-hsa-state-basis-nonconformity': {
    title: 'California taxes HSA contributions and current earnings without taxing basis twice',
    statement: 'California reverses the federal HSA deduction and excluded employer contributions and includes current HSA interest, dividends and realized gains. Federally taxable nonqualified HSA withdrawals are removed from that federal starting component; qualified cash withdrawals are not a second deduction. Separate state basis and disposition facts prevent taxing principal twice. Unknown annual activity or basis is incomplete, not known zero. State basis must remain keyed by owner/account and be committed only for an accepted annual result.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CA',
    authority: [
      {
        kind: 'formInstruction',
        citation: 'FTB 2025 Schedule CA, lines 1h, 2, 8f and 13',
        url: 'https://www.ftb.ca.gov/forms/2025/2025-540-ca-instructions.html',
        quotedText: 'Interest or earnings in an HSA are taxable in the year earned. … California law does not conform.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateQcdHsa.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.CA',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateQcdHsa.ts#californiaHsaAccountAdjustment',
      'packages/engine/src/tax/stateQcdHsa.ts#californiaHsaCollectionAdjustment',
    ],
  },
  'state-hsa-evidence-runtime-merge-and-completeness': {
    title: 'The year’s HSA facts are the residence state’s own evidence, merged with the projection and withheld when incomplete',
    statement: 'California taxes HSA interest and earnings in the year earned and does not conform to the federal treatment (FTB 2025 Schedule CA instructions). So an asserted California year fact cannot be dropped, and another state’s fact cannot stand in for it. The engine selects the year’s HSA facts once, for the projection’s residence state (the year-end state): that state’s asserted HSA year evidence, overlaid by the projection’s runtime rows. An empty runtime list is merged the same way as any other, so the state’s evidence rows are still returned. Every present runtime federal HSA deduction, including zero, replaces an asserted deduction because it is the amount actually netted from projection ordinary income. A differing asserted deduction is retained only as a mismatch diagnostic; it does not change the priced delta, but like every exactness warning it marks the year incomplete. A difference within half a cent is float residue, not a conflict. The netted deduction sums an account’s compatible duplicate rows and excludes what the zero floor on ordinary income discarded: max(0, S + D) − max(0, S) for signed ordinary income S and total deduction D, allocated in plan account order. A caller with no contribution map omits the runtime deduction. Other present runtime amounts also replace evidence. With no rows the year is a known-empty collection when a runtime list was supplied or the plan marks that state’s HSA year complete, and is otherwise unavailable. A year the plan marks unknown for that state is unavailable even when rows exist. With no residence state the facts are unavailable, never every state’s rows for one account together. This is year-level selection, not slice-level pricing: in a move year every slice receives the one year-end-state collection, a California or New Jersey slice that is not the year-end state is marked incomplete (state-rich-split-year-adapter-required, stateHsaAccountYearFacts) while still priced on that collection, and only the year-end state’s completeness mark is read. No simulatePlan path is known to have reached the old empty-list result: plan validation requires HSA evidence to name a plan HSA account, and the funding caller projects a row for every HSA account.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: 'CONVENTIONS THE AUTHORITY DOES NOT SUPPLY. The FTB instruction settles only that California HSA earnings are taxable in the year earned. Which plan inputs make up the year, and what is withheld, are engine input conventions chosen to withhold an incomplete year or keep asserted facts, never to produce a knowingly different figure: the merge of evidence with runtime rows, runtime deduction precedence including zero, netting after the ordinary-income floor, the half-cent mismatch tolerance, the known-empty and unknown marks, and the no-state result. The pricing itself is ca-hsa-state-basis-nonconformity, and New Jersey’s, which keeps its own state basis the same way, is nj-hsa-state-basis-nonconformity; the conformity selector in StateTaxParams (hsaConformity) decides which state prices these facts at all. Pricing a move year’s non-year-end slice on its own state’s facts is not built and is a follow-up.',
    jurisdiction: 'state:CA',
    authority: [
      {
        kind: 'formInstruction',
        citation: 'FTB 2025 Schedule CA, lines 1h, 2, 8f and 13',
        url: 'https://www.ftb.ca.gov/forms/2025/2025-540-ca-instructions.html',
        quotedText: 'Interest or earnings in an HSA are taxable in the year earned. … California law does not conform.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-11-03',
    implementedBy: [
      'packages/engine/src/params/state/types.ts',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/types.ts#StateTaxParams',
      'packages/engine/src/projection/internal/stateRetirementFactsAdapter.ts#hsaAccountYearFactsForYear',
    ],
  },
  'hi-head-of-household-rate-schedule': {
    title: 'Hawaii uses the head-of-household schedule',
    statement: 'HRS 235-51 supplies a distinct head-of-household schedule. Its first band ends at $14,400 and is taxed at 1.4%, then 3.2% through $21,600, 5.5% through $28,800, with the remaining statutory bands in the versioned pack. HOH does not borrow single or joint bands. This record concerns the rate schedule on an established taxable-income base, not all Hawaii credits or filing eligibility. These bands are the table for taxable years beginning after December 31, 2024, through 2026; the tables from 2027 and from 2029, as Act 24, SLH 2026 set them, are the record hi-act-24-2026-rate-schedules. The plan models single and married filing jointly: head of household needs a dependent, which the plan does not collect, so the head-of-household figures here are used only on a state return whose filing status is set to head of household (in the planner, the state filing status under Assumptions, State tax worksheet facts).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:HI',
    authority: [
      {
        kind: 'statute',
        citation: 'HRS 235-51(b), HOH table effective after December 31, 2024',
        url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
        quotedText: 'There is hereby imposed on the taxable income of every head of a household a tax determined in accordance with the following table:',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: 2026,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.HI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#hawaiiTaxForStatus',
    ],
  },
  'hi-act-24-2026-rate-schedules': {
    title: 'Hawaii taxes from 2027 on the Act 24 tables: lower second and third rates and a 13% top band',
    statement:
      'Act 24, SLH 2026 (S.B. 3125 S.D. 1 H.D. 1 C.D. 2, approved May 21, 2026), section 2, amends HRS 235-51. It strikes the tables Act 46, SLH 2024 had set for any taxable year beginning after December 31, 2026 and after December 31, 2028, before either took effect, and inserts new ones for (a) a joint return or surviving spouse, (b) a head of household and (c) an unmarried individual or a married individual filing separately. For 2027 and 2028 the second and third rates fall to 2.50% and 5.00%, the 7.90% band goes, the 11.00% band runs to $1,000,000 joint, $750,000 head of household and $500,000 single, and 13.00% applies above those amounts. The joint table taxes 1.40% to $28,800, then 2.50% to $38,400, 5.00% to $48,000, 6.40% to $72,000, 6.80% to $96,000, 7.20% to $250,000, 7.60% to $350,000, 8.25% to $450,000, 9.00% to $550,000, 10.00% to $650,000, 11.00% to $1,000,000 and 13.00% above (base $88,729.00); the single table breaks at half the joint amounts and the head-of-household table at three quarters. From 2029 the bands up to 7.20% widen again (joint 1.40% to $38,400, 2.50% to $48,000, 5.00% to $72,000, 6.40% to $96,000, 6.80% to $250,000 and 7.20% to $350,000), the 7.60% band goes, and the bands from 8.25% and the 13.00% thresholds stay (joint base $86,936.00 at $1,000,000). Section 9(2) applies section 2 to taxable years beginning after December 31, 2026, with no condition. The figures enacted for 2027 and 2029 (params/state/data/enacted2027.ts and enacted2029.ts) carry all three tables with the whole-dollar base tax the statute prints on each band and hold the 2029 tables for later years. On $100,000 of taxable income that is $5,890.00 single, $4,579.00 joint and $5,234.00 head of household for 2027 and 2028, and $5,293.00, $3,786.00 and $4,539.00 from 2029, against $6,491.20, $5,382.40 and $5,936.80 on the 2026 tables; on $1,200,000 single the 13.00% band makes 2027 $135,365.00 against $122,216.20. Settled for the rate tables on an established taxable income; the standard deduction steps are the record hi-hrs-235-2-4-a-2-g-to-i-standard-deduction-steps, and credits and whole-return accuracy are outside this record. The plan models single and married filing jointly: head of household needs a dependent, which the plan does not collect, so the head-of-household figures here are used only on a state return whose filing status is set to head of household (in the planner, the state filing status under Assumptions, State tax worksheet facts).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The act is quoted from the conference draft its status page names as the enacted version, and its approval from the Governor’s message; the unofficial HRS compilation, current to December 31, 2025, still prints the Act 46 tables that Act 24 struck. The printed whole-dollar bases differ from a continuous marginal computation by less than a dollar; the enacted-year tables carry the printed bases.',
    jurisdiction: 'state:HI',
    authority: [{
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 2, HRS 235-51(a), joint table for any taxable year beginning after December 31, 2026, second and third bands',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'Over $28,800 but $403.00 plus 2.50% of not over $38,400 excess over $28,800 Over $38,400 but $643.00 plus 5.00% of not over $48,000 excess over $38,400',
    }, {
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 2, HRS 235-51(a), joint table after December 31, 2026, top bands',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'Over $650,000 but $50,229.00 plus 11.00% of not over $1,000,000 excess over $650,000 Over $1,000,000 $88,729.00 plus 13.00% of excess over $1,000,000.',
    }, {
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 2, HRS 235-51(a), joint table for any taxable year beginning after December 31, 2028',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'Not over $38,400 1.40% of taxable income Over $38,400 but $538.00 plus 2.50% of not over $48,000 excess over $38,400 … Over $650,000 but $48,436.00 plus 11.00% of not over $1,000,000 excess over $650,000 Over $1,000,000 $86,936.00 plus 13.00% of excess over $1,000,000.',
    }, {
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 2, HRS 235-51(b), head-of-household tables after December 31, 2026 and after December 31, 2028, top bands',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'Over $487,500 but $37,672.00 plus 11.00% of not over $750,000 excess over $487,500 Over $750,000 $66,547.00 plus 13.00% of excess over $750,000. … Over $487,500 but $36,327.00 plus 11.00% of not over $750,000 excess over $487,500 Over $750,000 $65,202.00 plus 13.00% of excess over $750,000.',
    }, {
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 2, HRS 235-51(c), single tables after December 31, 2026 and after December 31, 2028',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'Over $325,000 but $25,115.00 plus 11.00% of not over $500,000 excess over $325,000 Over $500,000 $44,365.00 plus 13.00% of excess over $500,000. … Over $125,000 but $6,993.00 plus 7.20% of not over $175,000 excess over $125,000 Over $175,000 but $10,593.00 plus 8.25% of not over $225,000 excess over $175,000',
    }, {
      kind: 'statute',
      citation: 'Act 24, SLH 2026, section 9(2)',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/SB3125_CD2_.HTM',
      quotedText:
        'SECTION 9. This Act shall take effect upon its approval; provided that: … (2) Sections 2, 3, and 4 shall apply to taxable years beginning after December 31, 2026;',
    }, {
      kind: 'legislativeHistory',
      citation: 'Governor’s Message No. 1124 (May 21, 2026), approving S.B. 3125 as Act 24',
      url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/GM1124_.PDF',
      quotedText:
        'This is to inform you that on May 21,2026, the following bill was signed into law:',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2027,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2027.ts',
      'packages/engine/src/params/state/data/enacted2029.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2027.ts#states.HI',
      'packages/engine/src/params/state/data/enacted2029.ts#states.HI',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#bracketTax',
      'packages/engine/src/tax/stateWestExtras.ts#hawaiiTaxForStatus',
    ],
  },
  'hi-hrs-235-2-4-a-2-g-to-i-standard-deduction-steps': {
    title: 'Hawaii raises its standard deduction for taxable years after 2027, 2029 and 2030',
    statement:
      'HRS 235-2.4(a)(2), as amended by Act 46, SLH 2024, sets the Hawaii standard deduction for a joint return or surviving spouse, a head of household, and a single filer or a married individual filing separately at $18,000, $13,500 and $9,000 for taxable years beginning after December 31, 2027 ((G)); $20,000, $15,000 and $10,000 after December 31, 2029 ((H)); and $24,000, $18,000 and $12,000 after December 31, 2030 ((I)), the last step. The figures enacted for 2028, 2030 and 2031 (params/state/data/enacted2028.ts, enacted2030.ts and enacted2031.ts) carry the single and joint amounts and hold the 2031 amounts for later years. The state figures carry no separate head-of-household deduction, so a head of household is priced on the single amount, as in 2026. Settled for the single and joint amounts; the head-of-household amount, itemized deductions and whole-return accuracy are outside this record. The plan models single and married filing jointly: head of household needs a dependent, which the plan does not collect, so the head-of-household figures here are used only on a state return whose filing status is set to head of household (in the planner, the state filing status under Assumptions, State tax worksheet facts).',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale:
      'The Department of Taxation’s HRS compilation is unofficial and current to December 31, 2025; its history note applies the 2024 amendment to taxable years beginning after December 31, 2023, with no condition, and Act 35, SLH 2026, section 3 reprints subparagraphs (F) to (I) with the same amounts and years. The 2026 and 2027 amount is the record hi-hrs-235-2-4-a-2-f-2026-standard-deduction.',
    jurisdiction: 'state:HI',
    authority: [{
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.4(a)(2)(G)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(G) For taxable years beginning after December 31, 2027: (i) $18,000 in the case of a joint return as provided by section 235-93 or a surviving spouse (as defined in section 2(a) of the Internal Revenue Code); (ii) $13,500 in the case of a head of household (as defined in section 2(b) of the Internal Revenue Code); (iii) $9,000 in the case of an individual who is not married and who is not a surviving spouse or head of household; or (iv) $9,000 in the case of a married individual filing a separate return;',
    }, {
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.4(a)(2)(H)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(H) For taxable years beginning after December 31, 2029: (i) $20,000 in the case of a joint return as provided by section 235-93 or a surviving spouse … (iii) $10,000 in the case of an individual who is not married and who is not a surviving spouse or head of household; or',
    }, {
      kind: 'statute',
      citation: 'Haw. Rev. Stat. §235-2.4(a)(2)(I)',
      url: 'https://files.hawaii.gov/tax/legal/hrs/hrs_235.pdf',
      quotedText:
        '(I) For taxable years beginning after December 31, 2030: (i) $24,000 in the case of a joint return as provided by section 235-93 or a surviving spouse (as defined in section 2(a) of the Internal Revenue Code); (ii) $18,000 in the case of a head of household (as defined in section 2(b) of the Internal Revenue Code); (iii) $12,000 in the case of an individual who is not married and who is not a surviving spouse or head of household; or',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2028,
    effectiveThrough: null,
    verifiedOn: '2026-09-28',
    implementedBy: [
      'packages/engine/src/params/state/data/enacted2028.ts',
      'packages/engine/src/params/state/data/enacted2030.ts',
      'packages/engine/src/params/state/data/enacted2031.ts',
      'packages/engine/src/params/state/index.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/enacted2028.ts#states.HI',
      'packages/engine/src/params/state/data/enacted2030.ts#states.HI',
      'packages/engine/src/params/state/data/enacted2031.ts#states.HI',
      'packages/engine/src/params/state/index.ts#stateParamsFor',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxableIncome',
    ],
  },
  'state-direct-qcd-conformity-policies': {
    title: 'Arkansas direct QCDs use the adopted 2017 federal ceiling',
    statement: 'Arkansas adopts the listed federal retirement provisions, including IRC 408, as in effect January 1, 2017. Its direct IRA-to-charity QCD exclusion therefore uses the adopted $100,000 annual per-owner ceiling, not the current federal indexed ceiling. This is an inference from express adoption, corroborated by DFA’s expenditure inventory, not a claimed 2026 QCD-specific ruling. Eligibility, direct transfer, otherwise-taxable amounts and prior-year-to-date transfers must be established. Excess interacts with separately supported Arkansas retirement deductions once. Unknown policy or eligibility facts remain incomplete; split-interest transactions do not inherit this direct-QCD treatment.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:AR',
    authority: [
      {
        kind: 'statute',
        citation: 'Arkansas Act 155 (2017) section 18, amendment replaces 2015 with 2017',
        url: 'https://www.arkleg.state.ar.us/Home/FTPDocument?path=%2FACTS%2F2017R%2FPublic%2FACT155.pdf',
        quotedText: 'Title 26 U.S.C. §§ 72, 219, 402-404, 406-416, and 457, … as in effect on January 1, 2015 2017; and',
      },
      {
        kind: 'irsPublication',
        citation: 'IRS Publication 590-B (2016), adopted-era direct QCD ceiling',
        url: 'https://www.irs.gov/pub/irs-prior/p590b--2016.pdf',
        quotedText: 'The maximum annual exclusion for QCDs is $100,000.',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateQcdHsa.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.AR',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateQcdHsa.ts#stateDirectQcdCollectionAdjustment',
    ],
  },
  'hi-direct-qcd-conformity': {
    title: 'Hawaii 2026 adopts direct QCD exclusion with the 2025 federal Code',
    statement: 'Hawaii Act 35 (2026) updates the Code adoption to December 31, 2025 for taxable years after December 31, 2025, subject to enumerated exceptions. The direct IRC 408(d)(8) exclusion survives those exceptions; retaining the federal excluded amount requires no extra state subtraction. This is a statutory adoption inference. Unknown direct-transfer eligibility and unsupported split-interest transactions do not silently conform.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:HI',
    authority: [
      {
        kind: 'statute',
        citation: 'Hawaii Act 35 (2026), section 2 (amended date 2025), section 7',
        url: 'https://data.capitol.hawaii.gov/sessions/session2026/bills/GM1135_.PDF',
        quotedText: '"Internal Revenue Code" means subtitle A, chapter 1, … of the federal Internal Revenue Code of 1986, as amended as of … December 31, … 2025, as it applies to the determination of … gross income, adjusted gross income, ordinary income and loss, … and taxable income',
      },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-09-12',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateQcdHsa.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#states.HI',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateQcdHsa.ts#stateDirectQcdCollectionAdjustment',
    ],
  },
  'co-crs-39-22-104-4-y-military-retirement-subtraction': {
    title: 'Colorado subtracts up to $15,000 of military retirement under 55 through 2028, and from 55 it is a pension in the shared subtraction',
    statement:
      'C.R.S. 39-22-104(4)(y) subtracts the military retirement benefits of a qualified individual, one under 55 at the close of the year, up to $15,000, for income tax years before January 1, 2029; military retirement benefits are those received as a result of the individual\u2019s own service. From 55 there is no military limb: (4)(f)(I) subtracts amounts received as pensions or annuities from any source, so military retired pay shares the $20,000 (55 to 64) or $24,000 (65 and older) subtraction with Social Security. Under 55, (4)(f)(II) subtracts a pension received because of the death of the person originally entitled to it, which a Survivor Benefit Plan annuity is, so a pension tagged Military survivor benefit takes the $20,000 pension subtraction at any age. Before 2026-10-07 the engine left military pay out of the pension subtraction and gave it no under-55 limb: a single filer with $100,000 of military pay paid $3,691.60 at 45 and at 60 and $3,403.40 at 65, where the law charges $3,031.60, $2,811.60 and $2,347.40, the same as a private pension from 55. The under-55 limb ends with 2028 in the enacted 2029 figures.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:CO',
    authority: [{
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(y)(I)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'For income tax years commencing on or after January 1, 2019, but prior to January 1, 2029, an amount equal to a qualified individual\'s military retirement benefits included in federal adjusted gross income, but not to exceed the following amounts:',
    }, {
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(y)(I)(D)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText: 'Fifteen thousand dollars for income tax years commencing on or after January 1, 2022, but before January 1, 2029.',
    }, {
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(y)(II)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        '"Military retirement benefits" means any retirement benefits received as a result of the individual\'s service in the armed forces of the United States. (B) "Qualified individual" means an individual who is under fifty-five years of age at the close of the taxable year.',
    }, {
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(f)(I)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'For income tax years commencing on or after January 1, 1989, amounts received as pensions or annuities from any source by any individual who is fifty-five years of age or older at the close of the taxable year, to the extent included in federal adjusted gross income;',
    }, {
      kind: 'statute',
      citation: 'C.R.S. 39-22-104(4)(f)(II)',
      url: 'https://olls.info/crs/crs2026-title-39.htm',
      quotedText:
        'For income tax years commencing on or after January 1, 1989, amounts received as pensions or annuities from any source by any individual who is less than fifty-five years of age at the close of the taxable year if such benefits are received because of the death of the person originally entitled to receive such benefits and only to the extent such benefits are included in federal adjusted gross income;',
    }],
    volatility: 'sunsetting',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/params/state/data/enacted2029.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#CO.militaryRetirementExclusion',
      'packages/engine/src/params/state/data/enacted2029.ts#CO.militaryRetirementExclusion',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#militaryRetirementSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'nm-nmsa-7-2-5-13-armed-forces-retirement-exemption': {
    title: 'New Mexico exempts $30,000 of armed forces retirement pay per retiree or surviving spouse',
    statement:
      'NMSA 7-2-5.13, as amended by 2024 HB 252 for taxable years beginning on or after January 1, 2025, lets an armed forces retiree, one who qualified by years of service or disability to separate with lifetime benefits, or the surviving spouse of one, claim an exemption of $30,000 of armed forces retirement pay included in net income. A pension tagged Military retirement or Military survivor benefit takes up to $30,000 a recipient, and the rest is taxed as New Mexico taxes other retirement income. Before 2026-10-07 the engine gave nothing: a single filer with $100,000 of military pay paid $3,569.10 at 60, where the law charges $2,124.30. The 2026 session was not checked for a later amendment.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:NM',
    authority: [{
      kind: 'statute',
      citation: 'NMSA 1978 7-2-5.13(A), as amended by 2024 N.M. Laws, HB 252, section 32; PDF line numbers retained',
      url: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
      quotedText:
        'An individual who is an armed forces retiree 2 or the surviving spouse of an armed forces retiree may claim 3 an exemption in an amount equal to thirty thousand dollars 4 ($30,000) of armed forces retirement pay includable, except 5 for this exemption, in net income.',
    }, {
      kind: 'statute',
      citation: 'NMSA 1978 7-2-5.13(B); PDF line numbers retained',
      url: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
      quotedText:
        'As used in this section, "armed forces 7 retiree" means a former member of the armed forces of the 8 United States who has qualified by years of service or 9 disability to separate from military service with lifetime 10 benefits.',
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
      'packages/engine/src/params/state/data/year2026.ts#NM.militaryRetirementExclusion',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#militaryRetirementSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },

  'mt-mca-15-30-2120-3-n-military-retirement-subtraction': {
    title: 'Montana subtracts 50% of military retirement, limited to Montana wages, and 50% of a military survivor benefit, for five years',
    statement:
      'MCA 15-30-2120(3)(n)(i) and (8) subtract the lesser of the Montana source wage income on the return and 50% of the taxpayer\u2019s military retirement income; (3)(n)(ii) subtracts up to 50% of survivor benefits for military service, with no wage limit. Under (9) either may be claimed only by a person who became a resident on or after June 30, 2023, or was a resident before receiving the pay and remained one, only for 5 consecutive years after meeting that test, and not after claiming it and becoming a nonresident. The engine takes Montana wages from the household\u2019s wage streams (a recurring income names no person and may not be pay for work, so it is not counted) and applies both subtractions in the five tax years that start with the later of 2024 and the year the pension\u2019s payments began, from the pension\u2019s start age. Approximated: the plan does not hold the year the household became a Montana resident or whether the subtraction was claimed before a move away, so the engine reads every recipient as a resident before the pay began. A retiree who moved to Montana after June 30, 2023 and after the pay began has a window starting the year of the move, later than the engine\u2019s, and one who moved in before that date after the pay began is not eligible at all, so the error runs both ways. A survivor of a retiree in the plan, whose payments start at the retiree\u2019s death, has no first payment year on the row and gets nothing, with the year marked incomplete. Before 2026-10-07 the engine gave neither subtraction: a single filer with $100,000 of military pay and a $20,000 wage stream paid $5,419.10 at 60 (now $4,289.10), and one with $100,000 of survivor benefit paid $4,289.10 (now $1,593.30) in the window.',
    classification: 'approximated',
    contraryReading: null,
    errorDirection: 'bothDirections',
    conventionRationale: null,
    jurisdiction: 'state:MT',
    authority: [{
      kind: 'statute',
      citation: 'MCA 15-30-2120(8)(a)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText:
        '(8) (a) Subject to subsection (9), the subtraction in subsection (3)(n)(i) is equal to the lesser of: (i) the amount of Montana source wage income on the return; or (ii) 50% of the taxpayer\'s military pension or military retirement income.',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2120(3)(n)(ii)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText:
        '(ii) subject to subsection (9), up to 50% of all income received as survivor benefits for military service provided for in subsections (3)(n)(i)(A) through (3)(n)(i)(D);',
    }, {
      kind: 'statute',
      citation: 'MCA 15-30-2120(9)',
      url: 'https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0200/0150-0300-0210-0200.html',
      quotedText:
        '(9) The subtractions in subsection (3)(n): (a) may only be claimed by a person who: (i) became a resident of the state on or after June 30, 2023; or (ii) was a resident of the state before receiving military pension or military retirement income and remained a resident after receiving military pension or military retirement income; (b) may only be claimed for 5 consecutive years after satisfying the provisions of subsection (9)(a); and (c) are not available if a taxpayer claimed the exemption before becoming a nonresident.',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts',
      'packages/engine/src/projection/internal/annualStateHouseholdFacts.ts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts',
      'packages/engine/src/tax/stateTax.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#MT.militaryRetirementExclusion',
      'packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts#annualPensionAndAnnuityIncome',
      'packages/engine/src/projection/internal/annualStateHouseholdFacts.ts#buildAnnualStateHouseholdFacts',
      'packages/engine/src/tax/stateRailroadAndMilitary.ts#militaryRetirementSubtraction',
      'packages/engine/src/tax/stateTax.ts#characterizedRetirementDelta',
    ],
  },
  'ut-code-59-10-114-1-additions-in-utah-magi': {
    title: 'Utah MAGI adds the 59-10-114 additions, and a plan holds none beyond the tax-exempt interest MAGI already counts',
    statement:
      'The modified adjusted gross income that phases out Utah\u2019s retirement credit (59-10-1019(1)(e)) and Social Security credit (59-10-1042(1)(d)) is adjusted gross income, plus interest left out of it, plus the additions 59-10-114 requires. Of those additions, (1)(a) to (d) and (f) to (j) (a lump sum distribution, a child\u2019s income, a medical care savings account or my529 withdrawal, a trust distribution, a reimbursed adoption expense, a pass-through entity tax) are things a plan cannot hold, and the out-of-state municipal interest of (1)(e) is tax-exempt interest, which MAGI already counts as interest left out of adjusted gross income; the TC-40 credit worksheets count it once, taking code 57 back out of total income before adding federal line 2a. So the projection supplies the additions as 0, and a stored household-year assertion still wins. Before 2026-10-07 it supplied nothing, so every projected Utah year lacked MAGI: the retirement, Social Security and military credits were withheld and the year marked incomplete, whether or not MAGI could change them. A single filer born in 1950 with $25,920 of Social Security and a $20,000 pension paid $1,067.11 in 2026, incomplete, where the $450 retirement credit leaves $617.11; one born in 1956 with Social Security and $20,000 of other income paid $1,063.55, incomplete, now $890.00 with a $173.55 Social Security credit; a military retiree with $100,000 paid $4,450.00, incomplete, now $0.00.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'statute',
      citation: 'Utah Code 59-10-1042(1)(d), effective Jan. 1, 2026',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1042_2026010120250507.pdf',
      quotedText:
        '(i) adjusted gross income for the taxable year for which a tax credit is claimed under this section; (ii) any interest income that is not included in adjusted gross income for the taxable year described in Subsection (1)(d)(i); and (iii) any addition to adjusted gross income required by Section 59-10-114 for the taxable year described in Subsection (1)(d)(i).',
    }, {
      kind: 'statute',
      citation: 'Utah Code 59-10-114(1)(e)',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S114_2025101420251206.pdf',
      quotedText:
        '(e) except as provided in Subsection (5), for bonds, notes, and other evidences of indebtedness acquired on or after January 1, 2003, the interest from bonds, notes, and other evidences of indebtedness: (i) issued by one or more of the following entities: (A) a state other than this state;',
    }, {
      kind: 'formInstruction',
      citation: '2025 TC-40 instructions, Retirement Credit Worksheet, lines 2 to 6',
      url: 'https://files.tax.utah.gov/tax/forms/2025/tc-40inst.pdf',
      quotedText:
        '2. Enter the amount from TC-40, line 6 (Total income) … 3. Enter municipal bond interest from TC-40, Schedule A, Part 1, code 57 … 4. Line 2 minus line 3 … 5. Enter tax exempt interest from federal form 1040 or 1040-SR, line 2a … 6. Modified Adjusted Gross Income Add lines 4 and 5',
    }],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/params/state/data/year2026.ts',
      'packages/engine/src/projection/internal/annualStateHouseholdFacts.ts',
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/params/state/data/year2026.ts#UT.utahRetirementCredits',
      'packages/engine/src/projection/internal/annualStateHouseholdFacts.ts#buildAnnualStateHouseholdFacts',
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahRetirementCredit',
      'packages/engine/src/tax/stateWestExtras.ts#utahSocialSecurityCredit',
    ],
  },

  'ut-tc-40-social-security-credit-railroad-magi': {
    title: 'Utah\u2019s Social Security credit phases out on income after the railroad retirement subtraction, as the TC-40 worksheet computes it',
    statement:
      'Decision D-UTAH-RAILROAD-MAGI. The 2025 TC-40 Social Security Credit Worksheet starts its income from TC-40 line 9, Utah taxable income, which is after the line 8 subtractions, the code 78 subtraction of a Railroad Retirement Act annuity among them (59-10-114(2)(d)); the Retirement Credit Worksheet starts from line 6, total income, before any subtraction. The engine follows the form: the Social Security credit\u2019s MAGI is the retirement credit\u2019s less the federally included railroad annuity the engine subtracts, and the retirement credit keeps it. The statute reads otherwise. 59-10-1042(1)(d) and 59-10-1019(1)(e) define MAGI alike, as adjusted gross income plus excluded interest plus the 59-10-114 additions, with no subtraction taken off, so the annuity is in both. Whether 45 U.S.C. 231m(a) itself bars counting a Railroad Retirement Act annuity in a phase-out is unsettled: the section bars a tax on the annuity, not its use as a measure, and no decision either way was found. A single filer born in 1956 with $32,000 of Social Security, a $20,000 tier II annuity and $20,000 of other income has federal AGI of $63,200 and Utah taxable income of $43,200; the credit of 4.45% x $23,200 = $1,032.40 is not phased out on the form\u2019s $43,200 (Utah tax $890.00), where the statute\u2019s $63,200 would take $230.00 of it (Utah tax $1,120.00, the engine\u2019s figure before 2026-10-07). The form\u2019s line 9 also nets the other line 8 subtractions (U.S. obligation interest, the state refund, code 77 Native American income, the 401(a) subtraction); the engine nets only the railroad annuity, so with those the Social Security credit can still be phased out more than the form does.',
    classification: 'unsettled',
    contraryReading:
      'The statute: 59-10-1042(1)(d) MAGI is adjusted gross income plus excluded interest plus the 59-10-114 additions, with no 59-10-114(2) subtraction taken off, so the federally included railroad annuity stays in the Social Security credit\u2019s phase-out as it does in the retirement credit\u2019s ($1,120.00 in the worked case), unless 45 U.S.C. 231m(a) is read to bar it from both.',
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'state:UT',
    authority: [{
      kind: 'formInstruction',
      citation: '2025 TC-40 instructions, Social Security Credit Worksheet, line 5',
      url: 'https://files.tax.utah.gov/tax/forms/2025/tc-40inst.pdf',
      quotedText: '5. Enter the amount from TC-40, line 9 (Utah taxable income/loss)',
    }, {
      kind: 'formInstruction',
      citation: '2025 TC-40 instructions, Retirement Credit Worksheet, line 2',
      url: 'https://files.tax.utah.gov/tax/forms/2025/tc-40inst.pdf',
      quotedText: '2. Enter the amount from TC-40, line 6 (Total income)',
    }, {
      kind: 'formInstruction',
      citation: '2025 TC-40 instructions, code 78 Railroad Retirement Income',
      url: 'https://files.tax.utah.gov/tax/forms/2025/tc-40inst.pdf',
      quotedText:
        'Federal law does not permit states to tax railroad retirement, disability income, unemployment income, and sickness benefits received from the Railroad Retirement Board and reported on form RRB-1099.',
    }, {
      kind: 'statute',
      citation: 'Utah Code 59-10-1042(1)(d), effective Jan. 1, 2026',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1042_2026010120250507.pdf',
      quotedText:
        '(iii) any addition to adjusted gross income required by Section 59-10-114 for the taxable year described in Subsection (1)(d)(i).',
    }, {
      kind: 'statute',
      citation: 'Utah Code 59-10-1019(1)(e)',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1019_2022032320220323.pdf',
      quotedText:
        '(i) adjusted gross income for the taxable year for which a tax credit is claimed under this section; (ii) any interest income that is not included in adjusted gross income for the taxable year described in Subsection (1)(e)(i); and (iii) any addition to adjusted gross income required by Section 59-10-114 for the taxable year described in Subsection (1)(e)(i).',
    }, {
      kind: 'statute',
      citation: 'Utah Code 59-10-114(2)(d)',
      url: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S114_2025101420251206.pdf',
      quotedText:
        '(d) the amount of a railroad retirement benefit: (i) paid: (A) in accordance with The Railroad Retirement Act of 1974, 45 U.S.C. Sec. 231 et seq.;',
    }],
    volatility: 'awaitingGuidance',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-10-07',
    implementedBy: [
      'packages/engine/src/tax/stateTax.ts',
      'packages/engine/src/tax/stateWestExtras.ts',
      'packages/engine/src/params/state/data/year2026.ts',
    ],
    implementedByFunctions: [
      'packages/engine/src/tax/stateTax.ts#computeStateTaxDetailResult',
      'packages/engine/src/tax/stateWestExtras.ts#utahSocialSecurityCredit',
      'packages/engine/src/params/state/data/year2026.ts#UT.utahRetirementCredits',
    ],
  },
} satisfies Record<string, TaxRuleRecord>
