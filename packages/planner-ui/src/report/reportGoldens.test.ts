/**
 * 2026-12-04: benefits and resulting cash flows now include SSA's announced
 * 3.6% COLA for the 2026 to 2027 matchInflation step; later inflation is unchanged.
 * These report characterizations reflect that engine worksheet-backed change.
 *
 * 2026-12-01: report characterization snapshots refreshed for published 2027
 * income-tax, SSA and Medicare components, December data vintage, provenance
 * and projection disclosures. Legal correctness is held by engine worksheets.
 *
 * Golden fixtures for the report pipeline over the reference cases from the
 * advisor-branding plan: single/couple, accumulation/retirement, survivor,
 * failure path, and incomplete data.
 *
 * Two layers share the same cases:
 *  - `goldens/*.report.html` locks the standalone report HTML byte for byte —
 *    the oracle that the report-model refactor restructures assembly without
 *    changing output;
 *  - `goldens/*.report-model.json` locks the edition-neutral ReportModel JSON
 *    contract that downstream renderers consume.
 *
 * The parameter source appendix (about 41 rows of figure, publisher and link)
 * is identical in every case, so it is asserted ONCE, not copied into every
 * golden. Every case still builds the full report, appendix included, and the
 * live appendix is compared with the shared goldens:
 *  - `goldens/parameter-sources.shared.json` is the model's
 *    `blocks.parameter-sources`;
 *  - `goldens/parameter-sources.shared.html` is the standalone report's
 *    "Parameter source appendix" section.
 * A case whose live appendix differs from the shared file fails, and so does
 * a drifted shared file. The per-case `*.report.html` and `*.report-model.json`
 * snapshots carry a short marker (`$ref` in JSON, a comment in HTML) where the
 * appendix belongs and keep everything else, ledgers and charts included. The
 * product still renders the whole appendix; only the snapshots are split.
 * Tax-pack PRs that move the appendix therefore touch two shared files instead
 * of eleven copies. Under `vitest -u` every case rewrites the same shared file
 * and the last writer wins, so the "appendix is identical in every case" test
 * at the bottom compares the cases with each other without touching the
 * goldens; after changing provenance, also run once without `-u`.
 *
 * Everything is pinned (fixed clock, fixed start year, deterministic example
 * ids), so any diff in these files is a real contract change and must be
 * reviewed as one.
 *
 * 2026-09-05: state-income-tax provenance figures in the committed goldens
 * were updated to match packages/engine/src/params/provenance.ts (Maine 2026
 * basic/age/phase-out appendix text; West Virginia 2026 §11-21-4j rate range
 * and Michigan ordinary retirement ceiling folded into the all-states group).
 * 2026-09-07: Delaware, Hawaii, Rhode Island, and Utah 2026 parameter
 * provenance wording updated in engine records and DOCS; report calculation
 * values unchanged in these examples — numeric state correction oracles live
 * in engine fixtures. State law oracle coverage lives in engine goldens and
 * DOCS/domain.
 * 2026-09-08: CA/MN provenance wording plus early-career-match CA observed
 * results refreshed in committed report goldens; not a new oracle.
 * 2026-09-08: Maine pension-cap provenance appendix refreshed to match the
 * engine's published $49,824 maximum and disclosed omissions. These report
 * examples have no calculation changes; the Maine numeric oracle is in the
 * engine's state-tax fixtures.
 * 2026-09-12: HECM provenance appendix text updated (provisional federal-pack
 * placeholder removed); example-couple and coast-fire reflect KY/CO state-tax
 * characterization changes. Committed report snapshot bytes are regenerated
 * separately; numeric oracles remain in engine fixtures.
 * 2026-09-25: example-couple's modeling notes lose "Spending withdrawals from
 * traditional accounts pushed income above the Roth-conversion target in some
 * years." (decision D-ROTH-TARGET-WARNING: the warning now needs the year's
 * sized metric to end above the target). Sam's share of each conversion is
 * dropped, so the two years with a spending draw on the IRAs, 2034 and 2035,
 * end about $94,753 and $70,301 under the top of the 22% bracket. No figure
 * in these goldens changed.
 * 2026-09-26 (B2-P1 slice 1, owner decision R15): the headline "Money lasts"
 * row names the last fully funded year and the first short year from the
 * engine's moneyLasts, "Through 2045 (runs short in 2046)" where it said
 * "Depletes in 2046" (under-saved-single; survivor-years and incomplete-data
 * likewise). No figure changed; report-model JSON goldens are unchanged.
 * 2026-09-26: wording only (decision D-PUBLIC-RECORD-WORDING): the page title
 * separator is a middle dot instead of a spaced hyphen, income rows read
 * "Wages (Alex)" and "Social Security (Alex)" instead of "Wages - Alex", and
 * the provenance rows say "parameter set" instead of "parameter pack", and
 * the TIPS curve source in the appendix is "refreshed annually with the
 * parameter sets". No figure in these goldens changed.
 * 2026-09-26 (decision D-ACA-2027-TABLE): 2027 is priced on its published
 * credit figures (Rev. Proc. 2026-26 and the HHS 2026 poverty guidelines).
 * example-couple (952% of the poverty line) and early-career-match (391%, a
 * contribution above the benchmark) show their 2027 ACA ledger row as a $0
 * credit, Actionable, where it read "Not modeled", Non-actionable; the first
 * gross-premium year is now 2028, so example-couple's gross-premium modeling
 * note moves after the Roth note it used to precede. Every report gains the
 * "ACA premium tax credit figures" provenance row and the model's
 * provenance.acaCoverageYears, and the parameter appendix's poverty-line and
 * ACA rows name both coverage years. No other figure changed.
 * 2026-09-27 (same decision, review finding F2): the ACA ledger block gains
 * projectedIncomeTaxNote, and the standalone report prints it under the ACA
 * table: "2027 is priced on published Marketplace figures, with income from
 * projected tax brackets." in example-couple (both HTML goldens) and
 * early-career-match, whose 2027 rows are priced while their income-tax
 * figures are projected; the other report models carry null. That sentence is
 * the only HTML change.
 * 2026-09-27 (same decision, review of #750): the parameter appendix's one
 * "ACA premium tax credit" row, which linked both years' schedules to Rev.
 * Proc. 2025-25, is two rows, "ACA premium tax credit, 2026 coverage" (Rev.
 * Proc. 2025-25) and "ACA premium tax credit, 2027 coverage" (Rev. Proc.
 * 2026-26, rp-26-26.pdf), in every golden and in each model's
 * parameter-sources block; nothing else in any golden changed.
 * 2026-09-27 (decision D-LIFE-TABLE-2023, its review's M3): the parameter
 * appendix and each model's parameter-sources block gain the "SSA period life
 * table" row (Table 4C6, the 2023 period table of the 2026 Trustees Report),
 * after the CPI-U row; nothing else in any golden changed.
 * 2026-09-28 (PR #759 review 1): the appendix and each model's
 * parameter-sources block gain the "SSA period life table, earlier edition"
 * row (the 2022 period table of the 2025 Trustees Report, at SSA's
 * table4c6_2022_TR2025.html), after the 2023 row, which the Assumptions card
 * cites for a planning age made on that table; nothing else changed.
 * 2026-09-28 (decision D-2027-PUBLISHED-FIGURES, widened after the survey of
 * every state): the parameter appendix and each model's parameter-sources
 * block gain one row per state whose enacted figures the engine now reads
 * (Hawaii, New York, Rhode Island, Virginia, Georgia, Delaware, Illinois,
 * Maine, Maryland, Oregon, California, Washington); the North Carolina row
 * links Session Law 2026-41's page; and the state income tax row names the
 * 2026 corrections, the November 3, 2026 votes and the changes that wait on a
 * determination. early-career-match (California) is the one golden whose
 * figures move: California's 10.3%, 11.3% and 12.3% bands end from 2031 under
 * Cal. Const. art. XIII, sec. 36(f)(2), so the 2060 Roth conversion year's tax
 * falls from $102,308 to $102,107 and 2085 to 2091 fall by $128 to $2,278 a
 * year; ending net worth rises from $17,028,288 to $17,036,797. No other
 * golden's figures changed.
 * 2026-09-28 (same decision, before independent review): the Washington row
 * adds that section 316 indexes the deduction every second year from 2029.
 * Nothing else in any golden changed.
 * 2026-09-28 (round-three review, F6): the appendix and each model gain the
 * "District of Columbia standard deduction, 2026 to 2029" row (D.C. Act
 * 26-416), and the state income tax row names its congressional review; no
 * golden's plan is in the District, so no figure changed.
 * 2026-09-28 (merge of main into the D-2027-PUBLISHED-FIGURES branch): the
 * goldens carry both sets of rows, main's Social Security and life table
 * rows and the branch's HSA and state rows, regenerated together.
 * 2026-09-28 (decision D-FI-CONVERSION-TAX): the FI number no longer prices a
 * Roth conversion's one-off tax as spending. example-couple's priced year,
 * 2028, converts $189,820, so its outflows are read from the same year with
 * the plan's conversions removed: FI target $4,406,941 -> $3,552,680 and
 * Coast-FIRE $4,153,964 -> $3,348,741. Every headline block gains fiBasis
 * (the priced year, its source and the withdrawal rate), and the FI target
 * row's note says what is priced. Nothing else in any golden changed.
 * 2026-09-28 (decision D-PEOPLE-ORDER, rule R4): the FI figures price the
 * household's later retirement, not the first-listed person's. No figure in
 * these goldens moves (each couple's later retirement is the first person's,
 * or the priced year is the same); fiBasis gains the person's name, their
 * retirement year and the household size, and the note names the person.
 * 2026-09-28 (independent review M1, M4): the FI note for a converting plan
 * says a conversion's tax and its later costs are left out (the base is read
 * without conversions whenever the plan converts), and fiBasis gains the
 * retirement rule and the person's last year alive. No figure moved.
 * 2026-09-29 (merge of main, after #762, into the people-order branch): the
 * goldens are regenerated with both changes, main's state rows and figures
 * and this branch's FI figures and notes; neither moves the other's figures.
 * 2026-09-29 (D-2027-ROLLOVER, second verification V2): the projected-figures
 * sentence says the two standard deductions that are not held (one that
 * follows the federal deduction, and the District of Columbia's and
 * Washington's, which their statutes index). Wording only; no figure changed.
 * 2026-09-29 (merge of main c2d61967, #765, into the D-2027-ROLLOVER
 * branch): the goldens are regenerated with both, main's FI figures and
 * notes and this branch's projected-figures sentence; neither moves the
 * other's figures.
 * 2026-10-08: the District of Columbia's permanent law, D.C. Law 26-189,
 * took effect October 2, 2026, so the "District of Columbia standard
 * deduction, 2026 to 2029" row cites it (publisher, link and figures text)
 * and the state income tax row no longer names a pending congressional
 * review. Wording only; no golden's plan is in the District, so no figure
 * changed.
 * 2026-11-03 (#766): the Roth-conversion summary reads in plain language
 * from the shared strategy-label formatter the printable page also uses:
 * example-couple's "Fill to topOfBracket (22), 2028-2036" becomes "Fill to
 * top of 22% bracket, 2028–2036". Wording only; no figure changed.
 * 2026-12-01: the parameter source appendix moved out of the per-case goldens
 * into parameter-sources.shared.json and parameter-sources.shared.html (see
 * the contract above); the per-case files carry a marker in its place. Pure
 * snapshot restructuring: no report figure or wording changed, and the full
 * appendix is still rendered by the product.
 * 2026-12-23 (HUD 2027 HECM maximum claim amount, FHA INFO 2026-29): the
 * "Parameter data basis" (PARAMETER_DATA_BASIS) adds "the HUD HECM maximum
 * claim amount" in every per-case golden. Wording only; no golden's plan
 * opens a HUD-validated HECM, so no figure changed.
 * 2026-12-28 (IRC 408A(c)(3) Roth IRA income limit): the shared parameter
 * appendix's "Contribution limits" row adds the 2026 Roth IRA phase-out start
 * ($153,000 single / $242,000 joint, Notice 2025-67), and the
 * "Retirement-plan limits, 2027" row adds the 2027 start ($158,000 /
 * $250,000, Notice 2026-66). early-career-match moves: its 2060 Roth IRA
 * contribution (6,945.97) is cut to 0 because 2059 modified AGI is past the
 * phase-out band (worksheet in examples.golden.test.ts). The money goes to
 * cash at 3%, not the Roth IRA at 7%, so ending net worth falls from
 * $17,096,797 to $17,054,147. The 2060 contributions and the later cash and
 * Roth balances in the ledger change, and the modeling notes add "Some
 * contributions were reduced to stay within IRS annual limits." No other
 * golden's figures changed.
 * 2026-12-28, first review round on the Roth IRA income limit: each settled
 * year is now measured on its own modified AGI as well. early-career-match's
 * wages grow faster than the inflation-indexed applicable dollar amount, so in
 * 2058 (prior-year MAGI $336,487 under the start, own $355,643 past the top
 * of the band) and 2059 (own $375,877, past the top) the contribution the
 * prior-year stand-in allowed is more than the year's own MAGI allows, and the
 * modeling notes add the warning naming 2058 and 2059. No figure changed.
 */
import { describe, expect, it } from 'vitest'

import { createEmptyPlan, type Plan } from '@retiregolden/engine/model/plan'
import type { ProjectionSummary } from '@retiregolden/engine/projection/compare'
import { EXAMPLE_FIXED_YEAR, exampleFixedNow, exampleIdFactory } from '../planner/examples/buildContext'
import { getExampleById } from '../planner/examples/registry'
import { projectPlan } from '../planner/useProjection'
import { buildStandaloneReportHtml, type ReportRecommendationEvidence } from './reportHtml'
import { buildReportModel, parseReportModel, serializeReportModel } from './reportModel'

// Noon UTC (repo convention, see EXAMPLE_FIXED_NOW_ISO): the report's
// prepared-date line renders in the local timezone, and noon keeps the
// calendar date stable across the timezones CI and dev machines run in.
const GOLDEN_PREPARED_AT = '2026-07-11T12:00:00.000Z'

const SHARED_SOURCES_JSON = 'parameter-sources.shared.json'
const SHARED_SOURCES_HTML = 'parameter-sources.shared.html'
const PARAMETER_SOURCES_BLOCK = 'parameter-sources'
const APPENDIX_SECTION = /<section><h2>Parameter source appendix[^<]*<\/h2>[\s\S]*?<\/section>/g
const APPENDIX_HTML_MARKER = `<!-- parameter source appendix: asserted once in ${SHARED_SOURCES_HTML} -->`

/**
 * Splits the report HTML into the appendix section (compared with the shared
 * golden) and the rest of the page, which keeps a marker where the appendix
 * was. Exactly one appendix section must exist: zero or several is a failure.
 */
function splitAppendixHtml(html: string): { appendix: string; rest: string } {
  const matches = html.match(APPENDIX_SECTION) ?? []
  if (matches.length !== 1) {
    throw new Error(`expected exactly one parameter source appendix section, found ${matches.length}`)
  }
  const appendix = matches[0]
  return { appendix: `${appendix}\n`, rest: html.replace(appendix, APPENDIX_HTML_MARKER) }
}

/**
 * Splits the serialized model into its parameter-sources block (compared with
 * the shared golden) and the rest of the model, which keeps a `$ref` where the
 * block was. Same two-space, trailing-newline layout as serializeReportModel.
 */
function splitSourcesJson(serialized: string): { sources: string; rest: string } {
  const model = JSON.parse(serialized) as { blocks: Record<string, unknown> }
  if (!(PARAMETER_SOURCES_BLOCK in model.blocks)) throw new Error('model has no parameter-sources block')
  const sources = `${JSON.stringify(model.blocks[PARAMETER_SOURCES_BLOCK], null, 2)}\n`
  model.blocks[PARAMETER_SOURCES_BLOCK] = { $ref: SHARED_SOURCES_JSON }
  return { sources, rest: `${JSON.stringify(model, null, 2)}\n` }
}

function examplePlan(id: string): Plan {
  const example = getExampleById(id)
  if (!example) throw new Error(`example ${id} missing from registry`)
  return example.build()
}

/** A plan still being set up: no income, nothing that can fund spending. */
function incompleteDataPlan(): Plan {
  return createEmptyPlan({
    newId: exampleIdFactory('golden-incomplete'),
    now: exampleFixedNow,
    name: 'Incomplete plan',
  })
}

/**
 * Deterministic modeled-findings evidence (mirrors the shape the optimizer
 * emits) so the goldens exercise the findings block without running the LP
 * solver in this suite.
 */
function syntheticFindings(summary: ProjectionSummary): ReportRecommendationEvidence {
  return {
    objectiveId: 'max-after-tax-estate',
    objectiveLabel: 'Maximize after-tax estate',
    recommendationState: 'beneficial',
    winnerLabel: 'Fill the 12% bracket',
    winnerSource: 'candidate',
    validation: {
      // Whole dollars: raw engine floats differ in the last digit across
      // platforms (libm), which would make the committed goldens unstable.
      baselineAfterTaxEstate: Math.round(summary.endingAfterTaxEstate),
      candidateAfterTaxEstate: Math.round(summary.endingAfterTaxEstate) + 1000,
      afterTaxEstateDelta: 1000,
      endingNetWorthDelta: 1200,
      lifetimeTaxDelta: 300,
      moneyLastsYearsDelta: 0,
      requestedConversionTotal: 50_000,
      executedConversionTotal: 49_500,
      executedConversionRatio: 0.99,
      firstMateriallyUnexecutedYear: null,
      traditionalDepletionYear: null,
      recommendationState: 'beneficial',
    },
    candidates: [
      {
        candidateId: 'bracket-10',
        label: 'Fill the 10% bracket',
        afterTaxEstateDelta: 500,
        lifetimeTaxDelta: 100,
        moneyLastsYearsDelta: 0,
        lossReason: 'Trailed the selected recommendation by $500.',
      },
    ],
    // example-couple's own claim-age outcome since B2-P1 slice 5: its 2028 and
    // 2029 Marketplace credits cannot be priced, so the search refuses and the
    // report prints the Optimize card's refusal, each year with its reason.
    claimAge: {
      outcome: 'aca-unpriced',
      unpricedAca: [
        { year: 2028, reasons: ['tax-year-parameters-unsupported'] },
        { year: 2029, reasons: ['tax-year-parameters-unsupported'] },
      ],
      alreadyClaimed: [],
      combinationsEvaluated: 1,
      winningClaimLabel: null,
      jointExactEstate: 1_000_000,
      currentClaimExactEstate: 1_000_000,
      claimChangeEstateGain: 0,
      estateYear: 2059,
    },
  }
}

interface GoldenCase {
  slug: string
  covers: string
  plan: () => Plan
  withFindings?: boolean
}

/** The reference cases from the advisor-branding plan's acceptance criteria. */
const GOLDEN_CASES: GoldenCase[] = [
  { slug: 'example-couple', covers: 'couple near retirement', plan: () => examplePlan('example-couple'), withFindings: true },
  { slug: 'under-saved-single', covers: 'single retiree, failure path (depletion)', plan: () => examplePlan('under-saved-single') },
  { slug: 'early-career-match', covers: 'accumulation', plan: () => examplePlan('early-career-match') },
  { slug: 'survivor-years', covers: 'survivor years', plan: () => examplePlan('survivor-years') },
  { slug: 'incomplete-data', covers: 'plan still being set up', plan: incompleteDataPlan },
]

function projectGoldenCase(goldenCase: GoldenCase) {
  const plan = goldenCase.plan()
  const { result, summary } = projectPlan(plan, EXAMPLE_FIXED_YEAR)
  const findings = goldenCase.withFindings ? syntheticFindings(summary) : null
  return { plan, result, summary, findings }
}

describe('standalone report HTML goldens', () => {
  for (const goldenCase of GOLDEN_CASES) {
    it(`matches the committed report HTML for ${goldenCase.slug} (${goldenCase.covers})`, async () => {
      const { plan, result, summary, findings } = projectGoldenCase(goldenCase)
      const html = buildStandaloneReportHtml({
        plan,
        result,
        summary,
        startYear: EXAMPLE_FIXED_YEAR,
        preparedAtIso: GOLDEN_PREPARED_AT,
        recommendationEvidence: findings,
      })
      const { appendix, rest } = splitAppendixHtml(html)
      await expect(appendix).toMatchFileSnapshot(`./goldens/${SHARED_SOURCES_HTML}`)
      await expect(rest).toMatchFileSnapshot(`./goldens/${goldenCase.slug}.report.html`)
    })
  }

  it('matches the committed report HTML for example-couple with host branding', async () => {
    const { plan, result, summary } = projectGoldenCase(GOLDEN_CASES[0]!)
    const html = buildStandaloneReportHtml({
      plan,
      result,
      summary,
      startYear: EXAMPLE_FIXED_YEAR,
      preparedAtIso: GOLDEN_PREPARED_AT,
      branding: {
        productName: 'Acme Wealth Planner',
        logoDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
        logoAlt: 'Acme Wealth',
        accentColor: '#123456',
        footerNote: 'Prepared by Acme Wealth Advisors LLC. For client review only.',
      },
    })
    const { appendix, rest } = splitAppendixHtml(html)
    await expect(appendix).toMatchFileSnapshot(`./goldens/${SHARED_SOURCES_HTML}`)
    await expect(rest).toMatchFileSnapshot('./goldens/example-couple.branded.report.html')
  })
})

describe('report model JSON goldens', () => {
  for (const goldenCase of GOLDEN_CASES) {
    it(`matches the committed report model for ${goldenCase.slug} (${goldenCase.covers})`, async () => {
      const { plan, result, summary, findings } = projectGoldenCase(goldenCase)
      const model = buildReportModel({
        plan,
        result,
        summary,
        startYear: EXAMPLE_FIXED_YEAR,
        generatedAtIso: GOLDEN_PREPARED_AT,
        modeledFindings: findings,
      })
      const serialized = serializeReportModel(model)
      // The full model, appendix included, must still parse; the snapshot
      // below only swaps the shared block for a `$ref`.
      expect(parseReportModel(serialized)).toMatchObject({ ok: true })
      // splitSourcesJson re-serializes the model, so pin the producer's own
      // bytes first: two-space indent and one trailing newline.
      expect(serialized).toBe(`${JSON.stringify(JSON.parse(serialized), null, 2)}\n`)
      const { sources, rest } = splitSourcesJson(serialized)
      await expect(sources).toMatchFileSnapshot(`./goldens/${SHARED_SOURCES_JSON}`)
      await expect(rest).toMatchFileSnapshot(`./goldens/${goldenCase.slug}.report-model.json`)
    })
  }

  it('never marks a funded reference case as incomplete, and always marks the setup case', () => {
    for (const goldenCase of GOLDEN_CASES) {
      const { plan, result, summary } = projectGoldenCase(goldenCase)
      const model = buildReportModel({
        plan,
        result,
        summary,
        startYear: EXAMPLE_FIXED_YEAR,
        generatedAtIso: GOLDEN_PREPARED_AT,
      })
      expect(model.blocks['household'].incompleteData, goldenCase.slug).toBe(goldenCase.slug === 'incomplete-data')
    }
  })
})

describe('shared parameter source appendix goldens', () => {
  it('has the same appendix in every case, one HTML table row per model source', () => {
    // Compares the cases with each other, so it still bites under
    // `vitest -u`, where every case overwrites the one shared golden.
    const seen = GOLDEN_CASES.map((goldenCase) => {
      const { plan, result, summary } = projectGoldenCase(goldenCase)
      const html = buildStandaloneReportHtml({
        plan,
        result,
        summary,
        startYear: EXAMPLE_FIXED_YEAR,
        preparedAtIso: GOLDEN_PREPARED_AT,
      })
      const model = buildReportModel({
        plan,
        result,
        summary,
        startYear: EXAMPLE_FIXED_YEAR,
        generatedAtIso: GOLDEN_PREPARED_AT,
      })
      const { sources } = splitSourcesJson(serializeReportModel(model))
      const { appendix } = splitAppendixHtml(html)
      const rows = appendix.match(/<tr><td>/g) ?? []
      const sourceCount = (model.blocks['parameter-sources'] as { sources: unknown[] }).sources.length
      expect(sourceCount, goldenCase.slug).toBeGreaterThan(0)
      expect(rows.length, goldenCase.slug).toBe(sourceCount)
      return { slug: goldenCase.slug, sources, appendix }
    })
    const [first, ...others] = seen
    for (const other of others) {
      expect(other.sources, `${other.slug} vs ${first!.slug} parameter-sources`).toBe(first!.sources)
      expect(other.appendix, `${other.slug} vs ${first!.slug} appendix HTML`).toBe(first!.appendix)
    }
  })

  it('leaves the appendix out of the per-case snapshots, with a marker where it belongs', () => {
    const { rest: htmlRest } = splitAppendixHtml(
      '<p>a</p><section><h2>Parameter source appendix: figures as of X</h2><table></table></section>\n<p>b</p>',
    )
    expect(htmlRest).toBe(`<p>a</p>${APPENDIX_HTML_MARKER}\n<p>b</p>`)
    expect(() => splitAppendixHtml('<p>none</p>')).toThrow(/found 0/)
    const { sources, rest } = splitSourcesJson('{"blocks":{"parameter-sources":{"sources":[1]},"x":2}}')
    expect(sources).toBe('{\n  "sources": [\n    1\n  ]\n}\n')
    expect(JSON.parse(rest)).toEqual({ blocks: { 'parameter-sources': { $ref: SHARED_SOURCES_JSON }, x: 2 } })
  })
})
