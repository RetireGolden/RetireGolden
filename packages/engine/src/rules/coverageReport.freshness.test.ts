import { describe, expect, it } from 'vitest'
import { APPROXIMATION_KINDS, type ApproximationEntry, type ApproximationKind } from './approximationKinds.js'
import {
  BASELINE_UNSWEPT,
  COVERAGE_ATTESTATIONS,
} from './coverageAttestations.js'
import {
  CALCULATION_RECORD_MODULES,
  CALCULATION_REGISTRY,
  calculationIds,
  mutationReceiptPathOf,
  type CalculationRecord,
} from './calculationRegistry.js'
import { OUTPUT_FAMILIES, type OutputFamily } from './outputFamilies.js'
import {
  buildCalculationCoverageReport,
  buildCoverageReport,
  describeRuleCallEnd,
  walkthroughEntriesOf,
  type CalculationCoverageRecord,
} from './coverageReport.js'
import { declaredSymbolLinesOf, symbolAnchorLine, type DeclaredSymbol } from './symbolLines.js'
import {
  TAX_RULE_RECORD_MODULES,
  TAX_RULE_REGISTRY,
  TAX_RULE_VOLATILITIES,
  taxRuleDueOn,
  taxRuleIds,
  taxRulesDueForVerification,
} from './taxRuleRegistry.js'
import committedJson from '../../../../DOCS/operations/rule-coverage.json?raw'
import committedMarkdown from '../../../../DOCS/operations/rule-coverage.md?raw'
import {
  isGeneratedCalculationShardText,
  isGeneratedShardText,
  testSourcesInGlobShape,
} from '../../scripts/rules-coverage.mjs'

// Vite requires the options to be inline object literals.
const testSources = import.meta.glob('../**/*.test.{ts,mts,cts,tsx}', { query: '?raw', import: 'default', eager: true })
const engineSources = import.meta.glob('../**/*.ts', { query: '?raw', import: 'default', eager: true })
const operationJsonSources = import.meta.glob('../../../../DOCS/operations/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const committedShardSources = import.meta.glob('../../../../DOCS/operations/rule-coverage/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const committedCalculationShardSources = import.meta.glob(
  '../../../../DOCS/operations/calculation-coverage/*.json',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)
// Every package's fixtures, the same inventory the generator reads (packages/*/src).
const goldenSources = import.meta.glob('../../../*/src/**/*.external.golden.test.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})
// Every external golden anywhere in the app or the packages, by path only: a
// fixture outside packages/<package>/src would escape both inventories.
const everyGoldenPath = Object.keys(
  import.meta.glob('../../../../{app,packages}/**/*.external.golden.test.ts', { query: '?raw', import: 'default', eager: true }),
)
// The walkthrough directory holds one test file per walkthrough (rmd-irmaa
// and early-retiree-aca first); walkthroughEntriesOf turns their it() titles
// into the computed census, and the generator lists the same directory, so
// both sides publish the same entries. Were the directory ever empty, Vite
// would expand the glob to {} and both sides would publish an empty census.
const walkthroughSources = import.meta.glob(
  '../../../../packages/planner-ui/src/planner/examples/walkthroughs/*.test.{ts,tsx}',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)
const oracleRegistrySources = import.meta.glob('../../../../DOCS/external-oracles.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const calculationDocSources = import.meta.glob('../../../../DOCS/calculations/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
/** Committed shard text keyed by file name (`statesWest.json`). */
const committedShards = new Map(
  Object.entries(committedShardSources).map(([path, source]) => [
    path.slice(path.lastIndexOf('/') + 1),
    source as string,
  ]),
)
const quoteFidelityLedger = Object.entries(operationJsonSources)
  .find(([path]) => path.endsWith('/quote-fidelity-ledger.json'))?.[1] ?? null

function normalizeNewlines(source: string): string {
  return source.replace(/\r\n/g, '\n')
}

/** Shifts a probe date; the expected values themselves only ever come from the built manifest. */
function dayBefore(isoDate: string): string {
  const date = new Date(isoDate + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

/**
 * Test-source lines keyed by EXACT canonical path (the same fold the builder
 * applies to glob keys), for the per-test line binds - a suffix match could
 * silently pick a same-named file from another directory.
 */
const testSourcesByCanonicalPath = new Map(
  Object.entries(testSources).map(([key, source]) => [
    key.replace(/^\.\.\//u, 'packages/engine/src/').replace(/^\.\//u, 'packages/engine/src/rules/'),
    source as string,
  ]),
)
const testSourceLineCache = new Map<string, readonly string[]>()
function testSourceLinesOf(fixturePath: string): readonly string[] {
  const cached = testSourceLineCache.get(fixturePath)
  if (cached !== undefined) return cached
  const source = testSourcesByCanonicalPath.get(fixturePath)
  if (source === undefined) throw new Error(fixturePath + ' is not a test source the glob can see')
  const lines = source.split('\n')
  testSourceLineCache.set(fixturePath, lines)
  return lines
}

/** Engine source text for a repo-relative pin path; Vite emits same-directory keys as `./name`. */
function engineSourceOf(path: string): string {
  const globKey = path
    .replace(/^packages\/engine\/src\/rules\//u, './')
    .replace(/^packages\/engine\/src\//u, '../')
  const source = engineSources[globKey] as string | undefined
  if (source === undefined) throw new Error(path + ' is not an engine source file the glob can see')
  return source
}

const symbolLineTables = new Map<string, ReadonlyMap<string, DeclaredSymbol>>()
// Whether `line` shows `name` in declaration position: as its own token (not
// preceded by an identifier character, `$` or `.`) and followed, after
// optional whitespace, by :, (, =, <, {, comma, or line end. Plain string
// scanning, not a RegExp built from the name.
function declaresMember(line: string, name: string): boolean {
  if (name.length === 0) return false
  for (let at = line.indexOf(name); at >= 0; at = line.indexOf(name, at + 1)) {
    const before = at === 0 ? '' : line[at - 1]!
    if (/[\w$.]/u.test(before)) continue
    const rest = line.slice(at + name.length).trimStart()
    if (rest === '' || ':(=<,{'.includes(rest[0]!)) return true
  }
  return false
}

function symbolLineFor(path: string, symbol: string): number {
  let table = symbolLineTables.get(path)
  if (table === undefined) {
    table = declaredSymbolLinesOf(path, engineSourceOf(path))
    symbolLineTables.set(path, table)
  }
  return symbolAnchorLine(table, path, symbol)
}

const committedCalculationShards = new Map(
  Object.entries(committedCalculationShardSources).map(([path, source]) => [
    path.slice(path.lastIndexOf('/') + 1),
    source as string,
  ]),
)
const committedCalculationJson =
  Object.entries(operationJsonSources).find(([path]) => path.endsWith('/calculation-coverage.json'))?.[1] ??
  null

/** Vite keys a glob match relative to this file; the generator keys it relative to the repository. */
function repoPathOfGlobKey(key: string): string {
  const parts = ['packages', 'engine', 'src', 'rules']
  for (const segment of key.split('/')) {
    if (segment === '..') parts.pop()
    else if (segment !== '.') parts.push(segment)
  }
  return parts.join('/')
}

const externalGoldenSources = Object.fromEntries(
  Object.entries(goldenSources).map(([path, source]) => [repoPathOfGlobKey(path), source as string]),
)

function calculationDocTextFor(path: string): string | null {
  const key = '../../../../' + path.replace(/\\/gu, '/')
  return calculationDocSources[key] ?? null
}

const calculationReport = buildCalculationCoverageReport({
  registry: CALCULATION_REGISTRY,
  recordModules: CALCULATION_RECORD_MODULES,
  families: OUTPUT_FAMILIES,
  attestations: COVERAGE_ATTESTATIONS,
  testSources,
  externalGoldenSources,
  oracleRegistryText: (Object.values(oracleRegistrySources)[0] as string | undefined) ?? null,
  walkthroughs: walkthroughEntriesOf(walkthroughSources as Record<string, string>),
  symbolLineFor,
  docTextFor: calculationDocTextFor,
})

const report = buildCoverageReport({
  registry: TAX_RULE_REGISTRY,
  attestations: COVERAGE_ATTESTATIONS,
  baselineUnswept: BASELINE_UNSWEPT,
  testSources,
  quoteFidelityLedger,
  dueOnFor: taxRuleDueOn,
  symbolLineFor,
  recordModules: TAX_RULE_RECORD_MODULES,
  approximationKinds: APPROXIMATION_KINDS,
})

describe('rules coverage report artifacts', () => {
  it('matches the deterministic report builder', () => {
    expect(report.manifest.registry.total).toBe(taxRuleIds.length)
    const classificationTotal = Object.values(report.manifest.registry.byClassification)
      .reduce((sum, count) => sum + count, 0)
    expect(classificationTotal).toBe(report.manifest.registry.total)
    expect(report.manifest.attestations.totalFiles).toBe(Object.keys(COVERAGE_ATTESTATIONS).length)
    expect(normalizeNewlines(committedMarkdown)).toBe(normalizeNewlines(report.markdown))
    expect(normalizeNewlines(committedJson)).toBe(normalizeNewlines(report.json))
  })

  // The index alone is no longer the ledger: pinning it while the shards drift
  // would publish stale per-rule payloads under a fresh-looking index. The
  // committed shard SET is compared both ways, so a renamed module's orphan
  // file fails here rather than lingering as a second source of truth.
  it('matches every committed coverage shard, with no orphan shard files', () => {
    const generated = new Map(
      report.shards.map((shard) => [shard.path.slice(shard.path.lastIndexOf('/') + 1), shard.json]),
    )
    expect([...committedShards.keys()].sort()).toEqual([...generated.keys()].sort())
    for (const [fileName, json] of generated) {
      expect(normalizeNewlines(committedShards.get(fileName) ?? ''), fileName).toBe(normalizeNewlines(json))
    }
  })

  // The split's correctness condition, asserted against the registry rather
  // than against the builder: the shards partition the rules — every id exactly
  // once, none dropped, none duplicated across two shards.
  it('partitions every registry rule across the shards exactly once', () => {
    const shardedIds = report.shards.flatMap((shard) => shard.shard.rules.map((rule) => rule.id))
    expect(shardedIds.length).toBe(taxRuleIds.length)
    expect([...shardedIds].sort()).toEqual([...taxRuleIds].sort())
    expect(report.manifest.shards.map(({ module, ruleCount }) => [module, ruleCount])).toEqual(
      report.shards.map((shard) => [shard.module, shard.shard.rules.length]),
    )
    // Each shard holds exactly the ids its record module registers — the shard
    // boundary IS the record module, which is what makes the dispatch lock
    // narrow enough to be worth having.
    const recordIdsByModule = new Map(
      TAX_RULE_RECORD_MODULES.map(([name, records]) => [name, Object.keys(records).sort()]),
    )
    for (const shard of report.shards) {
      expect(shard.shard.rules.map((rule) => rule.id), shard.module).toEqual(recordIdsByModule.get(shard.module))
      expect(shard.shard.module, shard.module).toBe(shard.module)
      expect(shard.shard.version, shard.module).toBe(5)
    }
  })

  it('refuses to publish a rule that belongs to no record module', () => {
    expect(() =>
      buildCoverageReport({
        registry: TAX_RULE_REGISTRY,
        attestations: COVERAGE_ATTESTATIONS,
        baselineUnswept: BASELINE_UNSWEPT,
        testSources,
        quoteFidelityLedger: null,
        dueOnFor: taxRuleDueOn,
        symbolLineFor,
        recordModules: [],
        approximationKinds: APPROXIMATION_KINDS,
      }),
    ).toThrow(/belongs to no record module/)
  })

  // The generator sweeps its shard directory so a renamed module cannot leave
  // an orphan behind. That sweep must recognise its OWN output rather than
  // deleting whatever .json it finds: a draft or scratch file somebody put
  // there is not a report writer's to destroy.
  it('recognises a generated shard by its kind, and nothing else', () => {
    // A real shard the builder just produced, so the accepted case is the
    // actual published text rather than a hand-written lookalike.
    const realShard = report.shards.find(({ module }) => module === 'statesWest')
    expect(realShard).toBeDefined()
    expect(isGeneratedShardText(realShard!.json)).toBe(true)
    // The index is NOT a shard: it carries the manifest kind, and sweeping it
    // would delete the file naming every shard.
    expect(isGeneratedShardText(report.json)).toBe(false)

    for (const [label, text] of [
      ['foreign kind', JSON.stringify({ kind: 'someone.elses.file', keep: true })],
      ['no kind at all', JSON.stringify({ notes: 'a draft somebody parked here' })],
      ['unparseable', '{ not json'],
      ['empty', ''],
      // Valid JSON that is not a plain object: `null` is the trap a bare
      // typeof check would call an object and delete.
      ['bare array', '[1, 2, 3]'],
      ['json null', 'null'],
      ['json string', '"retiregolden.rules-coverage.shard"'],
    ] as const) {
      expect(isGeneratedShardText(text), label).toBe(false)
    }
  })

  // Binds the freshness test to the coverage script's glob walk, not only to the
  // report builder. Raw keys legitimately differ in two ways — Vite emits
  // same-directory files as `./name` while the script walk emits `../rules/name`,
  // and import.meta.glob never includes the importing module — so the contract is
  // equality of the CANONICAL fixture paths the builder derives, which is the only
  // form that reaches the committed artifacts.
  it('aligns script test-source glob keys with the Vite glob', () => {
    const thisModule = 'coverageReport.freshness.test.ts'
    const canonical = (path: string): string =>
      path.replace(/^\.\.\//u, 'packages/engine/src/').replace(/^\.\//u, 'packages/engine/src/rules/')
    const canonicalize = (sources: Readonly<Record<string, string>>): Map<string, string> =>
      new Map(
        Object.entries(sources)
          .filter(([path]) => !path.endsWith(thisModule))
          .map(([path, source]) => [canonical(path), source as string]),
      )
    const fromScript = canonicalize(testSourcesInGlobShape() as Record<string, string>)
    const fromGlob = canonicalize(testSources as Record<string, string>)
    expect([...fromScript.keys()].sort()).toEqual([...fromGlob.keys()].sort())
    for (const [key, source] of fromScript) {
      expect(fromGlob.get(key), key).toBe(source)
    }
  })

  // The dueOn each row PUBLISHES is the value under test — read from the built
  // manifest, never recomputed here, so a drifting builder formula fails instead
  // of being mirrored by a local copy of the same arithmetic.
  it('agrees taxRulesDueForVerification due dates with the report builder', () => {
    for (const volatility of TAX_RULE_VOLATILITIES) {
      const manifestRule = report.rules.find(
        (candidate) => TAX_RULE_REGISTRY[candidate.id as keyof typeof TAX_RULE_REGISTRY]?.volatility === volatility,
      )
      expect(manifestRule, 'manifest rule for volatility ' + volatility).toBeDefined()
      expect(taxRulesDueForVerification(manifestRule!.dueOn)).toContain(manifestRule!.id)
      expect(taxRulesDueForVerification(dayBefore(manifestRule!.dueOn))).not.toContain(manifestRule!.id)
    }
  })
})

/** A registry-shaped record that exists only inside this suite, for driving the builder on a chosen justification. */
function syntheticCalculationRecord(justification: CalculationRecord['justification']): CalculationRecord {
  return {
    title: 'Synthetic record',
    purpose: 'Exists only inside this test.',
    kind: 'formula',
    outputs: ['spending-base-annual'],
    statement: 'q = 1',
    formula: null,
    justification,
    limits: [],
    implementedBy: ['packages/engine/src/spending/abw.ts'],
    implementedByFunctions: ['packages/engine/src/spending/abw.ts#abwAnnualPayment'],
    verifiedOn: '2026-09-14',
    provenance: { derivedBy: 'deriving-agent', implementedBy: 'implementing-agent', reviewedBy: 'reviewing-agent' },
  }
}

describe('calculation coverage report artifacts', () => {
  it('finds every external golden fixture under packages/<package>/src, where the census reads them', () => {
    const paths = everyGoldenPath.map(repoPathOfGlobKey)
    expect(paths.length).toBeGreaterThan(0)
    expect(paths.filter((path) => !/^packages\/[^/]+\/src\//u.test(path))).toEqual([])
    expect([...paths].sort()).toEqual(Object.keys(externalGoldenSources).sort())
  })

  it('matches the deterministic calculation report builder', () => {
    if (committedCalculationJson === null) {
      throw new Error('committed calculation-coverage.json must be found by the glob')
    }
    expect(normalizeNewlines(committedCalculationJson)).toBe(normalizeNewlines(calculationReport.json))
  })

  it('matches every committed calculation-coverage shard, with no orphan shard files', () => {
    const generated = new Map(
      calculationReport.shards.map((shard) => [shard.path.slice(shard.path.lastIndexOf('/') + 1), shard.json]),
    )
    expect([...committedCalculationShards.keys()].sort()).toEqual([...generated.keys()].sort())
    for (const [fileName, json] of generated) {
      expect(normalizeNewlines(committedCalculationShards.get(fileName) ?? ''), fileName).toBe(
        normalizeNewlines(json),
      )
    }
  })

  it('recognises a generated calculation shard by its kind, and nothing else', () => {
    const realShard = calculationReport.shards[0]
    expect(realShard).toBeDefined()
    expect(isGeneratedCalculationShardText(realShard!.json)).toBe(true)
    expect(isGeneratedCalculationShardText(calculationReport.json)).toBe(false)
    expect(isGeneratedShardText(realShard!.json)).toBe(false)
  })

  // The index and the shards move as a pair: version 2 added the record
  // substance to every shard record, so both carry the new number.
  it('publishes calculation ledger version 2 on the index and on every shard', () => {
    expect(calculationReport.manifest.version).toBe(2)
    expect((JSON.parse(calculationReport.json) as { version: unknown }).version).toBe(2)
    expect(calculationReport.shards.length).toBeGreaterThan(0)
    for (const { group, shard, json } of calculationReport.shards) {
      expect(shard.version, group).toBe(2)
      expect((JSON.parse(json) as { version: unknown }).version, group).toBe(2)
    }
  })

  it('publishes per-record gate status in every shard', () => {
    for (const { shard } of calculationReport.shards) {
      for (const record of shard.records) {
        expect(Object.keys(record.gates).sort(), record.id).toEqual([
          'familiesExist',
          'fixtureRegistersTest',
          'mutationExists',
          'pinsResolve',
          'provenanceIndependent',
          'worksheetExists',
        ])
        for (const [gate, value] of Object.entries(record.gates)) {
          expect(typeof value, record.id + '.gates.' + gate).toBe('boolean')
        }
      }
    }
  })

  it("finds a registered test in every record's evidence fixture", () => {
    // The census scans fixtures for literal it() titles. A substitution title
    // once resumed the scan inside its template literal and swallowed every
    // test after it, so two fixtures with plenty of tests registered none and
    // their families stayed partial with nothing saying why.
    const missing: string[] = []
    for (const { shard } of calculationReport.shards) {
      for (const record of shard.records) {
        if (!record.gates.fixtureRegistersTest) missing.push(record.id)
      }
    }
    expect(missing).toEqual([])
  })

  it('publishes exactly the documented record keys in order, substance between feeds and justificationKind', () => {
    const documentedKeys = [
      'id',
      'title',
      'kind',
      'outputs',
      'feeds',
      'purpose',
      'statement',
      'formula',
      'limits',
      'worksheet',
      'mutation',
      'dataset',
      'ruleIds',
      'assumption',
      'justificationKind',
      'implementedBy',
      'provenance',
      'fixtureFiles',
      'gates',
    ]
    let seen = 0
    for (const { json } of calculationReport.shards) {
      const { records } = JSON.parse(json) as { records: Record<string, unknown>[] }
      for (const record of records) {
        seen += 1
        expect(Object.keys(record), String(record.id)).toEqual(documentedKeys)
        // `feeds` is always an array, `[]` when the registry record declares
        // none, so a consumer never has to special-case its absence. The
        // same holds for `limits`.
        expect(Array.isArray(record.feeds), String(record.id) + '.feeds').toBe(true)
        expect(Array.isArray(record.outputs), String(record.id) + '.outputs').toBe(true)
        expect(Array.isArray(record.limits), String(record.id) + '.limits').toBe(true)
      }
    }
    expect(seen).toBe(calculationReport.manifest.records.total)
  })

  it("publishes a derivation record's worksheet and receipt from the registry, and any other kind's only when the conventional files exist", () => {
    let derivations = 0
    let conventional = 0
    for (const { group, json } of calculationReport.shards) {
      const directory = group.replace(/[A-Z]/gu, (letter) => '-' + letter.toLowerCase())
      const { records } = JSON.parse(json) as {
        records: { id: string; worksheet: string | null; mutation: string | null }[]
      }
      for (const record of records) {
        const { justification } = (CALCULATION_REGISTRY as Readonly<Record<string, CalculationRecord>>)[record.id]!
        if (justification.kind === 'derivation') {
          derivations += 1
          expect(record.worksheet, record.id).toBe(justification.worksheet)
          expect(record.mutation, record.id).toBe(mutationReceiptPathOf(justification.worksheet))
          continue
        }
        // Not a gate for these kinds: the path is named exactly when the file
        // is on disk at the convention every derivation worksheet follows, so
        // a consumer never reads null beside an existing worksheet.
        const path = 'DOCS/calculations/' + directory + '/' + record.id + '.md'
        const receipt = mutationReceiptPathOf(path)
        const worksheetOnDisk = (calculationDocTextFor(path) ?? '').trim().length > 0
        const receiptOnDisk = (calculationDocTextFor(receipt) ?? '').trim().length > 0
        expect(record.worksheet, record.id).toBe(worksheetOnDisk ? path : null)
        expect(record.mutation, record.id).toBe(worksheetOnDisk && receiptOnDisk ? receipt : null)
        if (worksheetOnDisk) conventional += 1
      }
    }
    expect(derivations).toBeGreaterThan(0)
    expect(conventional).toBeGreaterThan(0)
  })

  it("names both dataset records' worksheets and receipts, which are on disk at the conventional paths", () => {
    const byId = new Map(
      calculationReport.shards.flatMap(({ json }) => {
        const { records } = JSON.parse(json) as { records: { id: string; worksheet: unknown; mutation: unknown }[] }
        return records.map((record) => [record.id, record] as const)
      }),
    )
    for (const id of ['fedinvest-csv-tips-parsing', 'treasury-real-yield-curve-2026'] as const) {
      expect(CALCULATION_REGISTRY[id].justification.kind, id).toBe('dataset')
      const worksheet = 'DOCS/calculations/ladders-and-valuation/' + id + '.md'
      const mutation = 'DOCS/calculations/ladders-and-valuation/' + id + '.mutation.md'
      expect(calculationDocTextFor(worksheet), worksheet).not.toBeNull()
      expect(calculationDocTextFor(mutation), mutation).not.toBeNull()
      expect(byId.get(id), id).toMatchObject({ worksheet, mutation })
    }
  })

  it("names a non-derivation record's conventional worksheet when it exists, and its receipt only when that exists too", () => {
    const registry = {
      'synthetic-assumption': syntheticCalculationRecord({
        kind: 'assumption',
        rationale: 'why it holds',
        intendedUse: 'where it applies',
        errorBound: null,
      }),
    }
    // The module name is kebab-cased into the docs directory, the same fold
    // every committed derivation worksheet path follows.
    const worksheet = 'DOCS/calculations/synthetic-group/synthetic-assumption.md'
    const receipt = mutationReceiptPathOf(worksheet)
    const build = (docs: Readonly<Record<string, string>>) =>
      buildCalculationCoverageReport({
        registry,
        recordModules: [['syntheticGroup', registry]],
        families: OUTPUT_FAMILIES,
        attestations: {},
        testSources: {},
        externalGoldenSources: {},
        walkthroughs: [],
        symbolLineFor: () => 1,
        docTextFor: (path) => docs[path] ?? null,
      }).shards[0]!.shard.records[0]!
    expect(build({})).toMatchObject({ worksheet: null, mutation: null })
    expect(build({ [worksheet]: '# worksheet' })).toMatchObject({ worksheet, mutation: null })
    expect(build({ [worksheet]: '# worksheet', [receipt]: '# receipt' })).toMatchObject({ worksheet, mutation: receipt })
    // A receipt with no worksheet names neither, and an empty file is absent,
    // as it is for the gates.
    expect(build({ [receipt]: '# receipt' })).toMatchObject({ worksheet: null, mutation: null })
    expect(build({ [worksheet]: '   ' })).toMatchObject({ worksheet: null, mutation: null })
  })

  it('publishes the formula verbatim for a formula record and null for a data record', () => {
    const formulaById = new Map(
      calculationReport.shards.flatMap(({ json }) => {
        const { records } = JSON.parse(json) as { records: { id: string; formula: unknown }[] }
        return records.map((record) => [record.id, record.formula] as const)
      }),
    )
    const formulaRecord = CALCULATION_REGISTRY['abw-annuity-due-payment']
    expect(formulaRecord.kind).toBe('formula')
    expect(formulaRecord.formula).not.toBeNull()
    expect(formulaById.get('abw-annuity-due-payment')).toEqual(formulaRecord.formula)
    expect(Object.keys(formulaById.get('abw-annuity-due-payment') as object)).toEqual([
      'expression',
      'variables',
      'timing',
      'rounding',
    ])
    const dataRecord = CALCULATION_REGISTRY['treasury-real-yield-curve-2026']
    expect(dataRecord.kind).toBe('data')
    expect(dataRecord.formula).toBeNull()
    expect(formulaById.get('treasury-real-yield-curve-2026')).toBeNull()
  })

  it('publishes dataset, ruleIds, and assumption exactly for the matching justification kind', () => {
    const publishedById = new Map(
      calculationReport.shards.flatMap(({ json }) => {
        const { records } = JSON.parse(json) as { records: Record<string, unknown>[] }
        return records.map((record) => [String(record.id), record] as const)
      }),
    )
    const tips = CALCULATION_REGISTRY['fedinvest-csv-tips-parsing'].justification
    if (tips.kind !== 'dataset') throw new Error('fedinvest-csv-tips-parsing must carry a dataset justification')
    const tipsPublished = publishedById.get('fedinvest-csv-tips-parsing')!
    // The digest, rights note, and transformation stay in the registry.
    expect(Object.keys(tipsPublished.dataset as object)).toEqual(['citation', 'url', 'asOf', 'retrievedOn'])
    expect(tipsPublished).toMatchObject({
      dataset: {
        citation: tips.source.citation,
        url: tips.source.url,
        asOf: tips.source.asOf,
        retrievedOn: tips.source.retrievedOn,
      },
      ruleIds: null,
      assumption: null,
    })
    expect(publishedById.get('abw-annuity-due-payment')).toMatchObject({
      dataset: null,
      ruleIds: null,
      assumption: null,
    })

    // No committed record justifies by assumption or by registry rule yet, so
    // those two branches run on synthetic records through the builder. With
    // no docs at all, neither names a worksheet or a receipt.
    const ruleIds = [taxRuleIds[1]!, taxRuleIds[0]!] as const
    const registry = {
      'synthetic-assumption': syntheticCalculationRecord({
        kind: 'assumption',
        rationale: 'why it holds',
        intendedUse: 'where it applies',
        errorBound: 'within one percent',
      }),
      'synthetic-registry': syntheticCalculationRecord({ kind: 'registry', ruleIds }),
    }
    const built = buildCalculationCoverageReport({
      registry,
      recordModules: [['synthetic', registry]],
      families: OUTPUT_FAMILIES,
      attestations: {},
      testSources: {},
      externalGoldenSources: {},
      walkthroughs: [],
      symbolLineFor: () => 1,
      docTextFor: () => null,
    })
    const byId = new Map(built.shards[0]!.shard.records.map((record) => [record.id, record]))
    expect(byId.get('synthetic-assumption')).toMatchObject({
      worksheet: null,
      mutation: null,
      dataset: null,
      ruleIds: null,
      assumption: { rationale: 'why it holds', intendedUse: 'where it applies', errorBound: 'within one percent' },
    })
    expect(byId.get('synthetic-registry')).toMatchObject({
      worksheet: null,
      mutation: null,
      dataset: null,
      assumption: null,
    })
    // Rule ids are published in the order the record declares them.
    expect(byId.get('synthetic-registry')!.ruleIds).toEqual([...ruleIds])
  })

  it('publishes the documented families keys in order, fedBy last, keyed by family to sorted feeder ids', () => {
    const { families } = JSON.parse(calculationReport.json) as {
      families: Record<string, unknown> & { fedBy: Record<string, string[]> }
    }
    expect(Object.keys(families)).toEqual([
      'identified',
      'byGroup',
      'byKind',
      'complete',
      'partial',
      'noRecordYet',
      'relocationPending',
      'fedBy',
    ])
    const familyIds = Object.keys(families.fedBy)
    expect(familyIds).toEqual([...familyIds].sort())
    for (const [familyId, feeders] of Object.entries(families.fedBy)) {
      expect(Object.hasOwn(OUTPUT_FAMILIES, familyId), familyId).toBe(true)
      expect(feeders.length, familyId).toBeGreaterThan(0)
      expect(feeders, familyId).toEqual([...feeders].sort())
      for (const id of feeders) {
        const record = (CALCULATION_REGISTRY as Readonly<Record<string, CalculationRecord>>)[id]
        expect(record, familyId + ' fed by unknown record ' + id).toBeDefined()
        expect(record!.feeds ?? [], id + '.feeds').toContain(familyId)
      }
    }
  })

  it('keeps a family named only in feeds by a fully passing record in noRecordYet and fedBy, never in complete', () => {
    // The call token is assembled at runtime: the conformance suite scans every
    // other test source's text (string literals included) for fixture claims,
    // and this synthetic fixture must not read as a claim on an unregistered
    // id with a worksheet that does not exist. The builder still receives the
    // intact call below as an ordinary test source.
    const fixture = [
      'describe' + "Calculation('synthetic-intermediate', { example: {}, worksheet: 'w', mutation: 'm' }, () => {",
      "  it('registers a test', () => { expect(1).toBe(1) })",
      '})',
    ].join('\n')
    const family = (): OutputFamily => ({
      title: 'Synthetic family',
      group: 'synthetic',
      meaning: 'Exists only inside this test.',
      unit: 'usd',
      basis: 'nominal',
      dimensions: [],
      kind: 'engine',
      engineSource: null,
      surfaces: [{ surface: 'page', selector: 'value' }],
      relocation: null,
    })
    const record = (outputs: readonly string[], feeds: readonly string[]): CalculationRecord => ({
      title: 'Synthetic intermediate quantity',
      purpose: 'Enters another family without being it.',
      kind: 'formula',
      outputs: outputs as unknown as CalculationRecord['outputs'],
      feeds: feeds as unknown as CalculationRecord['feeds'],
      statement: 'q = 1 / e',
      formula: null,
      justification: { kind: 'assumption', rationale: 'test', intendedUse: 'test', errorBound: null },
      limits: [],
      implementedBy: ['packages/engine/src/spending/abw.ts'],
      implementedByFunctions: ['packages/engine/src/spending/abw.ts#abwAnnualPayment'],
      verifiedOn: '2026-09-14',
      provenance: { derivedBy: 'deriving-agent', implementedBy: 'implementing-agent', reviewedBy: 'reviewing-agent' },
    })
    const build = (registry: Readonly<Record<string, CalculationRecord>>) =>
      buildCalculationCoverageReport({
        registry,
        recordModules: [['synthetic', registry]],
        families: { 'synthetic-own': family(), 'synthetic-fed': family() },
        attestations: {},
        testSources: { '../spending/synthetic.evidence.test.ts': fixture },
        externalGoldenSources: {},
        walkthroughs: [],
        symbolLineFor: () => 1,
        docTextFor: () => null,
      })

    // A record with its own output that also feeds a second family.
    const mixed = build({ 'synthetic-intermediate': record(['synthetic-own'], ['synthetic-fed']) })
    const mixedRecord = mixed.shards[0]!.shard.records[0]!
    expect(Object.values(mixedRecord.gates).every((gate) => gate === true)).toBe(true)
    expect(mixedRecord.feeds).toEqual(['synthetic-fed'])
    expect(mixed.manifest.families).toMatchObject({
      complete: ['synthetic-own'],
      partial: [],
      noRecordYet: ['synthetic-fed'],
      fedBy: { 'synthetic-fed': ['synthetic-intermediate'] },
    })

    // A pure intermediate: no output of its own, so it completes nothing.
    const pure = build({ 'synthetic-intermediate': record([], ['synthetic-fed']) })
    expect(Object.values(pure.shards[0]!.shard.records[0]!.gates).every((gate) => gate === true)).toBe(true)
    expect(pure.manifest.families).toMatchObject({
      complete: [],
      partial: [],
      noRecordYet: ['synthetic-fed', 'synthetic-own'],
      fedBy: { 'synthetic-fed': ['synthetic-intermediate'] },
    })
  })

  it('scans walkthrough test files for it() and test() titles at code level, keyed by file name', () => {
    const entries = walkthroughEntriesOf({
      'some/dir/roth-ladder.test.ts': [
        "describe('roth ladder', () => {",
        "  // it('a pending case')",
        "  it('funds the first rung', () => {})",
        "  test(\"skips the second rung\", () => { const note = \"it('not a test')\" })",
        '})',
      ].join('\n'),
      'some/dir/bridge.test.tsx': "it('renders the bridge', () => {})",
      'some/dir/helpers.ts': "it('is not a test file', () => {})",
    })
    expect(entries).toEqual([
      { id: 'bridge', testName: 'renders the bridge' },
      { id: 'roth-ladder', testName: 'funds the first rung' },
      { id: 'roth-ladder', testName: 'skips the second rung' },
    ])
    expect(walkthroughEntriesOf({})).toEqual([])
  })
})

// The report builder's identity check (id · citation · url) cannot see a
// quotedText edit hiding behind an unchanged citation and URL, and it stays
// crypto-free for browser bundling. This node-side test closes that last gap:
// every ledger verdict must carry the hash of the exact quote it judged.
/** Key-order-insensitive structural equality, so a projection is judged by content, not by literal spelling. */
function canonicalJson(value: unknown): string {
  const canonical = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(canonical)
    if (entry !== null && typeof entry === 'object') {
      return Object.fromEntries(
        Object.entries(entry as Record<string, unknown>)
          .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
          .map(([key, inner]) => [key, canonical(inner)]),
      )
    }
    return entry
  }
  return JSON.stringify(canonical(value))
}

/**
 * Every field on which a published calculation record disagrees with its
 * registry record, as `id.field` labels: the one check proves the committed
 * shards faithful and a deliberately wrong projection unfaithful.
 */
function calculationProjectionMismatches(
  published: readonly CalculationCoverageRecord[],
  registry: Readonly<Record<string, CalculationRecord>>,
): string[] {
  const mismatches: string[] = []
  for (const record of published) {
    const source = registry[record.id]
    if (source === undefined) {
      mismatches.push(record.id + ' (not in the registry)')
      continue
    }
    const { justification } = source
    const expected: Record<string, unknown> = {
      title: source.title,
      kind: source.kind,
      outputs: source.outputs,
      feeds: source.feeds ?? [],
      purpose: source.purpose,
      statement: source.statement,
      formula: source.formula,
      limits: source.limits,
      dataset:
        justification.kind === 'dataset'
          ? {
              citation: justification.source.citation,
              url: justification.source.url,
              asOf: justification.source.asOf,
              retrievedOn: justification.source.retrievedOn,
            }
          : null,
      ruleIds: justification.kind === 'registry' ? justification.ruleIds : null,
      assumption:
        justification.kind === 'assumption'
          ? {
              rationale: justification.rationale,
              intendedUse: justification.intendedUse,
              errorBound: justification.errorBound,
            }
          : null,
      justificationKind: justification.kind,
      implementedBy: source.implementedBy,
      provenance: source.provenance,
    }
    if (justification.kind === 'derivation') {
      expected.worksheet = justification.worksheet
      expected.mutation = mutationReceiptPathOf(justification.worksheet)
    }
    for (const [field, value] of Object.entries(expected)) {
      if (canonicalJson((record as unknown as Record<string, unknown>)[field]) !== canonicalJson(value)) {
        mismatches.push(record.id + '.' + field)
      }
    }
  }
  return mismatches
}

// The shard records are the catalog cards on retiregolden.org.
// Mirror-the-builder freshness checks cannot catch a wrong projection (both
// sides regenerate together), so these read the expected substance from the
// registry records themselves. Worksheet and mutation for non-derivation kinds
// are pinned above against the docs on disk, which the registry does not name.
describe('calculation shard projection contract', () => {
  it('copies purpose, statement, formula, limits, justification detail, and pins from the registry for every record', () => {
    const published = calculationReport.shards.flatMap(
      ({ json }) => (JSON.parse(json) as { records: CalculationCoverageRecord[] }).records,
    )
    // The shards partition the registry: every id once, none dropped.
    expect([...published.map(({ id }) => id)].sort()).toEqual([...calculationIds])
    expect(calculationProjectionMismatches(published, CALCULATION_REGISTRY)).toEqual([])
    for (const record of published) {
      expect(record.purpose.trim().length, record.id).toBeGreaterThan(0)
      expect(record.statement.trim().length, record.id).toBeGreaterThan(0)
    }
  })

  it('reports a projection whose statement differs from the registry record', () => {
    const id = 'abw-annuity-due-payment'
    const altered: CalculationRecord = {
      ...CALCULATION_REGISTRY[id],
      statement: CALCULATION_REGISTRY[id].statement + ' (altered)',
    }
    const registry = { [id]: altered }
    const built = buildCalculationCoverageReport({
      registry,
      recordModules: [['spendingAndWithdrawals', registry]],
      families: OUTPUT_FAMILIES,
      attestations: {},
      testSources: {},
      externalGoldenSources: {},
      walkthroughs: [],
      symbolLineFor: () => 1,
      docTextFor: () => null,
    })
    const published = built.shards[0]!.shard.records
    // The builder is faithful to what it was fed; the drift shows only against
    // the real registry, which is what the check above compares to.
    expect(calculationProjectionMismatches(published, registry)).toEqual([])
    expect(calculationProjectionMismatches(published, CALCULATION_REGISTRY)).toEqual([id + '.statement'])
  })
})

describe('quote-fidelity ledger hash binding', () => {
  it('binds every ledger verdict to the registry quote it judged', async () => {
    // The repo commits a ledger from this change on; a glob or path miss must
    // fail loudly here, never pass as a silently skipped binding check. A
    // throw (not an expect) so the null check also narrows for tsc.
    if (quoteFidelityLedger === null) {
      throw new Error('committed quote-fidelity ledger must be found by the glob')
    }
    // WebCrypto, not node:crypto — the engine's compile-time surface is
    // deliberately free of node and DOM types, so the minimal runtime shapes
    // vitest actually provides are declared here instead of widening tsconfig.
    interface MinimalTextEncoder {
      encode(input: string): Uint8Array
    }
    interface MinimalWebCrypto {
      subtle: { digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer> }
    }
    const { TextEncoder: TextEncoderConstructor } = globalThis as unknown as {
      TextEncoder: new () => MinimalTextEncoder
    }
    const webCrypto = crypto as unknown as MinimalWebCrypto
    const encoder = new TextEncoderConstructor()
    const hash = async (text: string): Promise<string> => {
      const digest = await webCrypto.subtle.digest('SHA-256', encoder.encode(text))
      return [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 16)
    }

    const expected: string[] = []
    for (const [id, rule] of Object.entries(TAX_RULE_REGISTRY)) {
      for (const authority of rule.authority) {
        expected.push(`${id} ${authority.citation} ${authority.url} ${await hash(authority.quotedText)}`)
      }
    }
    const parsed = JSON.parse(quoteFidelityLedger) as {
      results: { id: string; citation: string; url: string; quoteSha256: string }[]
    }
    const found = parsed.results.map(
      (result) => `${result.id} ${result.citation} ${result.url} ${result.quoteSha256}`,
    )
    expect(found.sort()).toEqual(expected.sort())
  })
})

describe('quote-fidelity ledger amendments', () => {
  // An entry verified individually after the run must say so: the manifest
  // publishes the amendment with its date and note, and an amendment naming
  // an entry the ledger does not hold is refused rather than published.
  const registry = { 'fixture-rule': syntheticRule('Synthetic') } as unknown as typeof TAX_RULE_REGISTRY
  const ledgerWith = (amendments: unknown): string =>
    JSON.stringify({
      generatedAt: '2026-09-23T00:00:00.000Z',
      entryCount: 1,
      fetched: 0,
      cached: 1,
      counts: { EXACT: 1 },
      results: [{ id: 'fixture-rule', citation: 'Fix. Code 1', url: 'https://example.gov/1', verdict: 'EXACT' }],
      amendments,
    })
  const build = (ledger: string) =>
    buildCoverageReport({
      registry,
      attestations: COVERAGE_ATTESTATIONS,
      baselineUnswept: BASELINE_UNSWEPT,
      testSources: {},
      quoteFidelityLedger: ledger,
      dueOnFor: () => '2027-01-01',
      symbolLineFor: () => 47,
      recordModules: [['synthetic', registry]],
      approximationKinds: {},
    })

  it('publishes a dated amendment with its entries and note', () => {
    const amendment = { on: '2026-09-26', note: 'Re-verified from source.', entries: [{ id: 'fixture-rule', citation: 'Fix. Code 1' }] }
    const report = build(ledgerWith([amendment]))
    expect(report.manifest.quoteFidelity).toMatchObject({
      amendments: [{ ...amendment, entries: [{ id: 'fixture-rule', citation: 'Fix. Code 1', verdict: 'EXACT' }] }],
    })
    expect(report.markdown).toContain(
      'Amendment recorded on 2026-09-26; latest ledger status (not status on that date): 1 entry currently verified (fixture-rule, Fix. Code 1). Re-verified from source.',
    )
  })

  it('does not call an entry the ledger records with a serious verdict verified', () => {
    // An UNFETCHABLE row was added after the run but verify-quotes never
    // confirmed it, so the summary says so and names the verdict.
    const ledger = JSON.stringify({
      generatedAt: '2026-09-23T00:00:00.000Z', entryCount: 2, fetched: 0, cached: 1, counts: { EXACT: 1, UNFETCHABLE: 1 },
      results: [
        { id: 'fixture-rule', citation: 'Fix. Code 1', url: 'https://example.gov/1', verdict: 'EXACT' },
        { id: 'fixture-rule', citation: 'Fix. Code 2', url: 'https://example.gov/2', verdict: 'UNFETCHABLE' },
      ],
      amendments: [
        { on: '2026-11-03', note: 'Proxy refused.', entries: [{ id: 'fixture-rule', citation: 'Fix. Code 2' }] },
        { on: '2026-11-04', note: 'Mixed.', entries: [{ id: 'fixture-rule', citation: 'Fix. Code 1' }, { id: 'fixture-rule', citation: 'Fix. Code 2' }] },
      ],
    })
    const twoEntryRegistry = {
      'fixture-rule': { ...syntheticRule('Synthetic'), authority: [
        { kind: 'statute', citation: 'Fix. Code 1', url: 'https://example.gov/1', quotedText: 'one' },
        { kind: 'statute', citation: 'Fix. Code 2', url: 'https://example.gov/2', quotedText: 'two' },
      ] },
    } as unknown as typeof TAX_RULE_REGISTRY
    const report = buildCoverageReport({
      registry: twoEntryRegistry, attestations: COVERAGE_ATTESTATIONS, baselineUnswept: BASELINE_UNSWEPT, testSources: {},
      quoteFidelityLedger: ledger, dueOnFor: () => '2027-01-01', symbolLineFor: () => 47,
      recordModules: [['synthetic', twoEntryRegistry]], approximationKinds: {},
    })
    expect(report.markdown).toContain(
      'Amendment recorded on 2026-11-03; latest ledger status (not status on that date): 1 entry currently unconfirmed by verify-quotes (fixture-rule, Fix. Code 2: UNFETCHABLE). Proxy refused.',
    )
    expect(report.markdown).toContain(
      'Amendment recorded on 2026-11-04; latest ledger status (not status on that date): 1 entry currently verified (fixture-rule, Fix. Code 1); 1 entry currently unconfirmed by verify-quotes (fixture-rule, Fix. Code 2: UNFETCHABLE). Mixed.',
    )
    expect(report.markdown).not.toContain('Amended on 2026-11-03: 1 entry verified individually')
  })

  it('distinguishes a later successful observation from an older failed refresh', () => {
    const entries = [{ id: 'fixture-rule', citation: 'Fix. Code 1' }]
    const report = build(ledgerWith([
      { on: '2026-12-01', note: 'Retrieval returned HTTP 404 on December 1.', entries },
      { on: '2026-12-11', note: 'Canonical URL verified on December 11.', entries },
    ]))
    expect(report.manifest.quoteFidelity).toMatchObject({
      amendmentVerdictBasis: 'latestLedgerObservation',
      amendments: [
        { on: '2026-12-01', entries: [{ verdict: 'EXACT' }] },
        { on: '2026-12-11', entries: [{ verdict: 'EXACT' }] },
      ],
    })
    expect(report.markdown).toContain(
      'Amendment recorded on 2026-12-01; latest ledger status (not status on that date): 1 entry currently verified (fixture-rule, Fix. Code 1). Retrieval returned HTTP 404 on December 1.',
    )
    expect(report.markdown).not.toContain('Amended on 2026-12-01: 1 entry verified')
  })

  it('refuses conflicting classes for same-citation authorities in either ledger order', () => {
    const authority = (url: string) => ({ kind: 'statute', citation: 'Fix. Code 1', url, quotedText: 'synthetic quote' })
    const duplicateRegistry = {
      'fixture-rule': { ...syntheticRule('Synthetic'), authority: [
        authority('https://example.gov/1'), authority('https://other.gov/1'),
      ] },
    } as unknown as typeof TAX_RULE_REGISTRY
    // A citation-only amendment cannot distinguish two hosts' observations.
    // Reversing the rows must never let an EXACT twin hide an UNFETCHABLE one;
    // the same ambiguity applies between advisory and informational classes.
    for (const verdicts of [
      ['UNFETCHABLE', 'EXACT'], ['EXACT', 'UNFETCHABLE'],
      ['PUNCTUATION', 'EXACT'], ['EXACT', 'PUNCTUATION'],
      ['UNFETCHABLE', 'PUNCTUATION'], ['PUNCTUATION', 'UNFETCHABLE'],
    ]) {
      const results = verdicts.map((verdict, index) => ({
        id: 'fixture-rule', citation: 'Fix. Code 1',
        url: index === 0 ? 'https://example.gov/1' : 'https://other.gov/1', verdict,
      }))
      const ledger = JSON.stringify({
        generatedAt: '2026-09-23T00:00:00.000Z', entryCount: 2,
        counts: Object.fromEntries(verdicts.map((verdict) => [verdict, 1])), results,
        amendments: [{ on: '2026-12-11', note: 'Two sources.', entries: [{ id: 'fixture-rule', citation: 'Fix. Code 1' }] }],
      })
      expect(() => buildCoverageReport({
        registry: duplicateRegistry, attestations: COVERAGE_ATTESTATIONS, baselineUnswept: BASELINE_UNSWEPT,
        testSources: {}, quoteFidelityLedger: ledger, dueOnFor: () => '2027-01-01', symbolLineFor: () => 47,
        recordModules: [['synthetic', duplicateRegistry]], approximationKinds: {},
      })).toThrow(/conflicting verdict classes/u)
    }
  })

  it('refuses an amendment that names an entry the ledger does not hold', () => {
    const amendment = { on: '2026-09-26', note: 'x', entries: [{ id: 'fixture-rule', citation: 'Fix. Code 2' }] }
    expect(() => build(ledgerWith([amendment]))).toThrow(/does not hold/u)
  })

  it('publishes no amendments for a single run', () => {
    expect(build(ledgerWith(undefined)).manifest.quoteFidelity).toMatchObject({ amendments: [] })
  })
})

function syntheticRule(title: string) {
  return {
    title,
    statement: 'Synthetic statement for scan-contract tests.',
    classification: 'settled',
    contraryReading: null,
    errorDirection: null,
    conventionRationale: null,
    jurisdiction: 'federal',
    authority: [
      { kind: 'statute', citation: 'Fix. Code 1', url: 'https://example.gov/1', quotedText: 'synthetic quoted text' },
    ],
    volatility: 'staticStatute',
    effectiveFrom: 2026,
    effectiveThrough: null,
    verifiedOn: '2026-08-27',
    implementedBy: ['packages/engine/src/rules/coverageReport.ts'],
    implementedByFunctions: ['packages/engine/src/rules/coverageReport.ts#buildCoverageReport'],
  }
}

// The manifest projection is a public contract for the transparency page on
// retiregolden.org.
// Mirror-the-builder freshness checks cannot catch a wrong projection (both
// sides regenerate together), so these read expected values from the registry
// records themselves.
describe('manifest rule projection contract', () => {
  it('publishes manifest version 5, the discriminator for the sharded layout', () => {
    expect(report.manifest.version).toBe(5)
    // Version 5's breaking change is exactly this: the index stops carrying the
    // per-rule payloads and names the shards that do.
    expect((report.manifest as { rules?: unknown }).rules).toBeUndefined()
    expect(report.manifest.shards.length).toBeGreaterThan(0)
    for (const entry of report.manifest.shards) {
      expect(entry.path, entry.module).toBe('rule-coverage/' + entry.module + '.json')
    }
  })

  it('copies title, errorDirection, conventionRationale, and contraryReading from the registry', () => {
    for (const rule of report.rules) {
      const record = TAX_RULE_REGISTRY[rule.id as keyof typeof TAX_RULE_REGISTRY]
      expect(record, rule.id).toBeDefined()
      expect(rule.title, rule.id).toBe(record.title)
      expect(rule.errorDirection, rule.id).toBe(record.errorDirection)
      expect(rule.conventionRationale, rule.id).toBe(record.conventionRationale)
      expect(rule.contraryReading, rule.id).toBe(record.contraryReading)
      expect(rule.title.trim().length, rule.id).toBeGreaterThan(0)
      if (rule.conventionRationale !== null) expect(rule.conventionRationale.trim().length, rule.id).toBeGreaterThan(0)
      if (rule.contraryReading !== null) expect(rule.contraryReading.trim().length, rule.id).toBeGreaterThan(0)
    }
  })

  it('keeps errorDirection null exactly when the rule is not approximated', () => {
    for (const rule of report.rules) {
      expect(rule.errorDirection === null, rule.id).toBe(rule.classification !== 'approximated')
    }
  })

  // The public known-limits table renders these entries, so the expected value
  // is read from approximationKinds.ts itself, never from the builder.
  it("publishes each approximated rule's kind from approximationKinds.ts, and null for every other rule", () => {
    const kinds: Readonly<Record<string, ApproximationEntry>> = APPROXIMATION_KINDS
    const published = new Map(
      report.shards.flatMap(
        (shard) => (JSON.parse(shard.json) as { rules: { id: string; approximation: Record<string, unknown> | null }[] }).rules,
      ).map((rule) => [rule.id, rule.approximation]),
    )
    for (const rule of report.rules) {
      const serialized = published.get(rule.id)
      if (rule.classification !== 'approximated') {
        expect(rule.approximation, rule.id).toBeNull()
        expect(serialized, rule.id).toBeNull()
        continue
      }
      const entry = kinds[rule.id]
      expect(entry, rule.id).toBeDefined()
      expect(rule.approximation, rule.id).toEqual(entry)
      expect(serialized, rule.id).toEqual(entry)
      // Exactly the kind's own keys reach the shard: a fix is its kind alone,
      // since where the fix goes is the rule's published implementations.
      expect(Object.keys(serialized ?? {}).sort(), rule.id).toEqual(
        entry!.kind === 'fix' ? ['kind'] : entry!.kind === 'needs-fact' ? ['kind', 'missingInput'] : ['kind', 'reason'],
      )
    }
  })

  it('counts the approximated rules by kind in the index, every kind present, summing to the approximated total', () => {
    const expected: Record<ApproximationKind, number> = { convention: 0, fix: 0, 'needs-fact': 0 }
    for (const entry of Object.values(APPROXIMATION_KINDS)) expected[entry.kind] += 1
    expect(report.manifest.registry.approximatedByKind).toEqual(expected)
    // Serialized key order is the committed artifact's: alphabetical, like the
    // other count maps.
    const index = JSON.parse(report.json) as { registry: { approximatedByKind: Record<string, number> } }
    expect(Object.keys(index.registry.approximatedByKind)).toEqual(['convention', 'fix', 'needs-fact'])
    const sum = Object.values(report.manifest.registry.approximatedByKind).reduce((total, count) => total + count, 0)
    expect(sum).toBe(report.manifest.registry.byClassification.approximated)
  })

  it('publishes each kind as its entry and nothing else, per a hand-written fixture', () => {
    const fixtureRegistry = {
      'fixture-approximated': { ...syntheticRule('Approximated'), classification: 'approximated', errorDirection: 'understatesTax' },
      'fixture-needs-fact': { ...syntheticRule('Needs a fact'), classification: 'approximated', errorDirection: 'overstatesTax' },
      'fixture-convention': { ...syntheticRule('Kept on purpose'), classification: 'approximated', errorDirection: 'bothDirections' },
      'fixture-settled': syntheticRule('Settled'),
    } as unknown as typeof TAX_RULE_REGISTRY
    const fixtureReport = buildCoverageReport({
      registry: fixtureRegistry,
      attestations: COVERAGE_ATTESTATIONS,
      baselineUnswept: BASELINE_UNSWEPT,
      testSources: {},
      quoteFidelityLedger: null,
      dueOnFor: () => '2027-01-01',
      symbolLineFor: () => 47,
      recordModules: [['synthetic', fixtureRegistry]],
      approximationKinds: {
        'fixture-approximated': { kind: 'fix' },
        'fixture-convention': { kind: 'convention', reason: 'kept on purpose for this test' },
        'fixture-needs-fact': { kind: 'needs-fact', missingInput: 'the date each gift was made' },
      },
    })
    const published = fixtureReport.shards.flatMap(
      (shard) => (JSON.parse(shard.json) as { rules: { id: string; approximation: unknown }[] }).rules,
    )
    expect(published.map(({ id, approximation }) => [id, approximation])).toEqual([
      ['fixture-approximated', { kind: 'fix' }],
      ['fixture-convention', { kind: 'convention', reason: 'kept on purpose for this test' }],
      ['fixture-needs-fact', { kind: 'needs-fact', missingInput: 'the date each gift was made' }],
      ['fixture-settled', null],
    ])
    expect(fixtureReport.manifest.registry.approximatedByKind).toEqual({ convention: 1, fix: 1, 'needs-fact': 1 })
  })

  it('refuses a missing kind, a kind on a rule that is not approximated, and a kind for an unregistered rule', () => {
    const build = (
      registry: Record<string, unknown>,
      approximationKinds: Parameters<typeof buildCoverageReport>[0]['approximationKinds'],
    ) => () =>
      buildCoverageReport({
        registry: registry as unknown as typeof TAX_RULE_REGISTRY,
        attestations: COVERAGE_ATTESTATIONS,
        baselineUnswept: BASELINE_UNSWEPT,
        testSources: {},
        quoteFidelityLedger: null,
        dueOnFor: () => '2027-01-01',
        symbolLineFor: () => 1,
        recordModules: [['synthetic', registry]],
        approximationKinds,
      })
    const approximated = { ...syntheticRule('Approximated'), classification: 'approximated', errorDirection: 'understatesTax' }
    expect(build({ 'fixture-approximated': approximated }, {}))
      .toThrow(/approximated rule fixture-approximated has no approximation kind/u)
    expect(build({ 'fixture-settled': syntheticRule('Settled') }, {
      'fixture-settled': { kind: 'convention', reason: 'kept on purpose' },
    })).toThrow(/fixture-settled is classified settled but carries an approximation kind/u)
    expect(build({ 'fixture-approximated': approximated }, {
      'fixture-approximated': { kind: 'convention', reason: 'kept on purpose' },
      'fixture-renamed': { kind: 'convention', reason: 'kept on purpose' },
    })).toThrow(/approximation kinds name rules the registry does not hold: fixture-renamed/u)
  })

  it('keeps implementations aligned with implementedBy', () => {
    for (const rule of report.rules) {
      expect(rule.implementations.map(({ path }) => path), rule.id).toEqual(rule.implementedBy)
      const record = TAX_RULE_REGISTRY[rule.id as keyof typeof TAX_RULE_REGISTRY]
      const declared = record.implementedByFunctions
      const published = rule.implementations.flatMap(({ path, functions }) =>
        functions.map(({ name }) => `${path}#${name}`),
      )
      expect([...published].sort(), rule.id).toEqual([...declared].sort())
    }
  })

  it('keeps inherited §4974 shortfalls outside the owner sub-cent discharge record', () => {
    const inheritedPlanner =
      'packages/engine/src/projection/internal/annualInheritedIraDistributions.ts'
    const discharge = TAX_RULE_REGISTRY[
      'treas-reg-1-408-8-projection-sub-cent-distribution-discharge'
    ]
    expect(discharge.implementedBy).not.toContain(inheritedPlanner)
    expect(discharge.implementedByFunctions).not.toContain(
      `${inheritedPlanner}#annualInheritedIraDistributions`,
    )

    // Pin the identities, not a count: adding Roth tax character must not
    // replace an inherited-distribution rule with owner-only residue discharge.
    const linkedRuleIds = Object.entries(TAX_RULE_REGISTRY)
      .filter(([, record]) => record.implementedBy.includes(inheritedPlanner))
      .map(([id]) => id)
      .sort()
    expect(linkedRuleIds).toEqual([
      'irc-401-a-9-B-ii-confirmed-non-designated-five-year-schedule',
      'irc-401-a-9-B-ii-non-designated-beneficiary-five-year-rule',
      'irc-401-a-9-E-ii-eligible-designated-beneficiary',
      'irc-401-a-9-H-designated-beneficiary-ten-year-rule',
      'irc-401-a-9-H-ii-annual-distributions-inside-ten-year-window',
      'irc-401-a-9-H-iii-in-horizon-beneficiary-death-successor-clock',
      'irc-4974-rmd-shortfall-excise-tax',
      'irs-notice-2022-53-2023-54-2024-35-inherited-rmd-transition-relief',
      'treas-reg-1-401-a-9-5-d-1-ii-greater-of-employee-life-expectancy',
      'treas-reg-1-401-a-9-8-a-1-ii-separate-account-deadline',
      'treas-reg-1-408-8-b-2-prior-december-31-balance',
      'treas-reg-1-408-8-c-3-spouse-as-own-death-year-rmd',
      'treas-reg-1-408-8-c-3-spouse-treated-as-owner',
      'treas-reg-1-408A-6-inherited-roth-nonqualified-earnings',
      'treas-reg-54-4974-1-c-five-year-deadline-rmd',
      'treas-reg-54-4974-1-e-post-deadline-remaining-benefit',
    ].sort())
    const publishedExcise = report.rules.find((rule) =>
      rule.id === 'irc-4974-rmd-shortfall-excise-tax')
    expect(publishedExcise?.fixtures.flatMap((fixture) =>
      fixture.tests.map((test) => test.title))).toContain(
      'requires the entire remaining benefit after the emptying year and prices the excise on the shortfall',
    )
    const publishedDischarge = report.rules.find((rule) =>
      rule.id === 'treas-reg-1-408-8-projection-sub-cent-distribution-discharge')
    expect(publishedDischarge?.fixtures.flatMap((fixture) =>
      fixture.tests.map((test) => test.title))).not.toContain(
      'requires the entire remaining benefit after the emptying year and prices the excise on the shortfall',
    )
    expect(COVERAGE_ATTESTATIONS[
      'projection/internal/annualInheritedIraDistributions.ts'
    ]?.note).toContain('Inherited shortfalls remain outside owner sub-cent discharge')
  })

  // Published lines are deep-link anchors on the transparency page, so each
  // one is bound to the source text itself: the named line must contain the
  // symbol. A resolver that agreed with the builder but pointed at the wrong
  // line would pass a mirror check and fail here.
  it('anchors every implementation function line to a source line containing the name', () => {
    for (const rule of report.rules) {
      for (const { path, functions } of rule.implementations) {
        const sourceLines = engineSourceOf(path).split('\n')
        for (const { name, line } of functions) {
          expect(Number.isInteger(line) && line >= 1, `${rule.id}: ${path}#${name}`).toBe(true)
          // An ancestor-qualified pin (ND.capitalGainsTaxablePct) anchors at
          // the member itself, so the member segment is what the line must
          // show, in declaration position: the name as its own token followed
          // by :, (, =, <, {, comma, or line end. A comment or prose mention of
          // the name does not qualify; a same-shaped call site still would,
          // which is why the synthetic anchor probes in the conformance
          // suite, not this bind, pin the resolution rule itself.
          const memberName = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name
          expect(
            declaresMember(sourceLines[line - 1] ?? '', memberName),
            `${rule.id}: ${path}#${name} line ${line} does not declare ${memberName}`,
          ).toBe(true)
        }
      }
    }
  })

  it('keeps fixtures and fixtureFiles consistent, with titles present in the scanned source', () => {
    for (const rule of report.rules) {
      const paths = [...new Set(rule.fixtures.map(({ path }) => path))]
      expect([...rule.fixtureFiles].sort(), rule.id).toEqual(paths.sort())
      for (const fixture of rule.fixtures) {
        expect(fixture.line, rule.id).toBeGreaterThanOrEqual(1)
        expect(fixture.tests.length, `${rule.id} ${fixture.path}`).toBeGreaterThan(0)
        const sourceLines = testSourceLinesOf(fixture.path)
        for (const test of fixture.tests) {
          // A test's it( sits inside its describeRule call, never before it,
          // and its published line is a deep-link anchor: that line of the
          // live source must carry an it( token of its own (the scanner's
          // boundary rule, so a longer identifier like submitIt( cannot
          // satisfy it), for EVERY fixture - an off-by-one that happens to
          // hold on one sample cannot pass. When the title's opening quote
          // shares the line (the formatter's normal shape), the title itself
          // must start there too, so landing on a SIBLING it( also fails.
          expect(test.line, `${rule.id} ${fixture.path}: ${test.title}`).toBeGreaterThanOrEqual(fixture.line)
          const line = sourceLines[test.line - 1] ?? ''
          const opened = /(?:^|[^\w$.])it\(\s*(['"`]?)/u.exec(line)
          expect(opened !== null, `${rule.id} ${fixture.path}#L${test.line}: ${test.title}`).toBe(true)
          const prefix = test.title.slice(0, 15)
          if (opened![1] !== '' && !/['"`\\]/u.test(prefix)) {
            expect(line, `${rule.id} ${fixture.path}#L${test.line} should open: ${test.title}`).toContain(prefix)
          }
        }
      }
    }
    // Spot-bind one fixture's titles to the live source text so the block
    // scan cannot drift into returning titles from a neighboring rule.
    const sample = report.rules.find((rule) => rule.fixtures.length > 0)
    expect(sample).toBeDefined()
    const globKey = Object.keys(testSources).find((key) =>
      sample!.fixtures[0]!.path.endsWith(key.replace(/^\.\.\//u, '').replace(/^\.\//u, 'rules/')),
    )
    expect(globKey, sample!.fixtures[0]!.path).toBeDefined()
    const source = testSources[globKey!] as string
    const callMarker = 'describe' + `Rule('${sample!.id}'`
    const callStart = source.indexOf(callMarker)
    expect(callStart, sample!.id).toBeGreaterThanOrEqual(0)
    // Bind titles to the call's own balanced extent - the production walker
    // itself - so a sibling suite between two describeRule calls cannot
    // satisfy this check.
    const block = source.slice(callStart, describeRuleCallEnd(source, callStart))
    for (const { title, line } of sample!.fixtures[0]!.tests) {
      expect(block, `${sample!.id}: ${title}`).toContain(title)
      // The published line is a deep-link anchor: that line of the live
      // source must actually start the it() the title came from.
      expect(source.split('\n')[line - 1] ?? '', `${sample!.id}: ${title}`).toContain('it(')
    }
  })

  it('never attributes sibling it() titles that follow a describeRule call', () => {
    // Two describeRule calls with a plain describe between them: the sibling
    // suite's title must land on neither rule. This is the leak class the
    // sequential-slice scan shipped with, pinned so it cannot return.
    const syntheticSource = [
      '// synthetic fixture source for the scan contract',
      "// an it('commented out title') here must not be captured",
      // 'describe' + 'Rule' is split so the conformance suite's raw-text scan
      // does not read these synthetic ids as claimed fixtures.
      "describe" + "Rule('fixture-alpha', { readings: { a: 1, b: 2 }, accepted: 'a' }, ({ accepted }) => {",
      "  it('alpha discriminates', () => { expect(1).toBe(accepted) })",
      '})',
      '',
      "describe('unrelated neighborhood', () => {",
      "  it('beta belongs to nobody', () => { expect(true).toBe(true) })",
      '})',
      '',
      "describe" + "Rule('fixture-beta', { readings: { a: 1, b: 2 }, accepted: 'a', note: 'beta note' }, ({ accepted }) => {",
      "  it('gamma discriminates', () => { expect(1).toBe(accepted) })",
      '})',
      '',
    ].join('\n')
    const syntheticRegistry = {
      'fixture-alpha': syntheticRule('Alpha'),
      'fixture-beta': syntheticRule('Beta'),
    } as unknown as typeof TAX_RULE_REGISTRY
    const syntheticReport = buildCoverageReport({
      registry: syntheticRegistry,
      attestations: COVERAGE_ATTESTATIONS,
      baselineUnswept: BASELINE_UNSWEPT,
      testSources: { './synthetic.test.ts': syntheticSource },
      quoteFidelityLedger: null,
      dueOnFor: () => '2027-01-01',
      symbolLineFor,
      recordModules: [['synthetic', syntheticRegistry]],
      approximationKinds: {},
    })
    const alpha = syntheticReport.rules.find((rule) => rule.id === 'fixture-alpha')
    const beta = syntheticReport.rules.find((rule) => rule.id === 'fixture-beta')
    // Hand-counted lines in the synthetic source above: the it() lines are as
    // load-bearing as the titles now that the manifest publishes them.
    expect(alpha!.fixtures[0]!.tests).toEqual([{ title: 'alpha discriminates', line: 4 }])
    expect(alpha!.fixtures[0]!.path).toBe('packages/engine/src/rules/synthetic.test.ts')
    expect(alpha!.fixtures[0]!.line).toBe(3)
    expect(beta!.fixtures[0]!.tests).toEqual([{ title: 'gamma discriminates', line: 12 }])
    expect(beta!.fixtures[0]!.line).toBe(11)
    for (const rule of [alpha!, beta!]) {
      for (const fixture of rule.fixtures) {
        expect(fixture.tests.map(({ title }) => title), rule.id).not.toContain('beta belongs to nobody')
        expect(fixture.tests.map(({ title }) => title), rule.id).not.toContain('commented out title')
      }
    }
    expect(alpha!.fixtures[0]!.note).toBeNull()
    expect(beta!.fixtures[0]!.note).toBe('beta note')
  })

  it('captures an it() whose title the formatter broke onto its own line', () => {
    // The scanner's lookahead window must span the line break, and the
    // published line is the it( token's line, not the title's.
    const syntheticSource = [
      "describe" + "Rule('fixture-alpha', { readings: { a: 1, b: 2 }, accepted: 'a' }, ({ accepted }) => {",
      '  it(', //                                     line 2: the anchor
      "    'a very long title that the formatter pushed onto its own line discriminates',",
      '    () => { expect(1).toBe(accepted) },',
      '  )',
      '})',
    ].join('\n')
    const syntheticRegistry = {
      'fixture-alpha': syntheticRule('Alpha'),
    } as unknown as typeof TAX_RULE_REGISTRY
    const syntheticReport = buildCoverageReport({
      registry: syntheticRegistry,
      attestations: COVERAGE_ATTESTATIONS,
      baselineUnswept: BASELINE_UNSWEPT,
      testSources: { './synthetic.test.ts': syntheticSource },
      quoteFidelityLedger: null,
      dueOnFor: () => '2027-01-01',
      symbolLineFor,
      recordModules: [['synthetic', syntheticRegistry]],
      approximationKinds: {},
    })
    const alpha = syntheticReport.rules.find((rule) => rule.id === 'fixture-alpha')
    expect(alpha!.fixtures[0]!.tests).toEqual([
      { title: 'a very long title that the formatter pushed onto its own line discriminates', line: 2 },
    ])
  })

  it('publishes unique authority identities with no quotedText', () => {
    for (const rule of report.rules) {
      const record = TAX_RULE_REGISTRY[rule.id as keyof typeof TAX_RULE_REGISTRY]
      expect(record, rule.id).toBeDefined()
      // Exact first-seen-unique equality against the registry: this is what
      // rules out empty lists, url-only dedupe, and last-wins ordering.
      const seen = new Set<string>()
      const expectedIdentities: { kind: string; citation: string; url: string }[] = []
      for (const { kind, citation, url } of record.authority) {
        const key = `${kind}\u0000${citation}\u0000${url}`
        if (seen.has(key)) continue
        seen.add(key)
        expectedIdentities.push({ kind, citation, url })
      }
      expect(rule.authorities, rule.id).toEqual(expectedIdentities)
      expect(rule.authorities.length, rule.id).toBeGreaterThan(0)
      for (const authority of rule.authorities) {
        expect(Object.keys(authority).sort(), rule.id).toEqual(['citation', 'kind', 'url'])
      }
    }
  })

  it('publishes exactly the documented rule keys, with no quotedText or statement, in the serialized JSON', () => {
    // The rules now serialize into the shards, so the key contract and the leak
    // guards are asserted over the shard text — the index carries no rules at
    // all, and checking only it would pass vacuously.
    const published = report.shards.flatMap(
      (shard) => (JSON.parse(shard.json) as { rules: Record<string, unknown>[] }).rules,
    )
    expect(published.length).toBe(report.rules.length)
    const documentedKeys = [
      'approximation',
      'authorities',
      'classification',
      'contraryReading',
      'conventionRationale',
      'dueOn',
      'effectiveFrom',
      'effectiveThrough',
      'errorDirection',
      'fixtureFiles',
      'fixtures',
      'id',
      'implementations',
      'implementedBy',
      'jurisdiction',
      'refusalFixtureFiles',
      'refusalFixtures',
      'title',
      'verifiedOn',
      'volatility',
    ]
    for (const rule of published) {
      expect(Object.keys(rule).sort(), String(rule.id)).toEqual(documentedKeys)
    }
    // Key-level leak guards on the serialized text itself: a spread of the
    // registry record would reintroduce these long before a human noticed.
    for (const text of [report.json, ...report.shards.map(({ json }) => json)]) {
      expect(text).not.toContain('"quotedText":')
      expect(text).not.toContain('"statement":')
      expect(text).not.toContain('"authority":')
    }
  })

  it('collapses duplicate identities per a hand-written fixture, not the builder algorithm', () => {
    // Two quotes of one provision (one identity), a second citation sharing
    // the URL (its own identity), and quotedText that must not surface. The
    // expected list is written by hand so this cannot mirror the builder.
    const fixtureRegistry = {
      'fixture-rule': {
        title: 'Fixture rule',
        statement: 'Fixture statement that must not be published.',
        classification: 'settled',
        contraryReading: null,
        errorDirection: null,
        conventionRationale: null,
        jurisdiction: 'federal',
        authority: [
          { kind: 'statute', citation: 'Fix. Code 1(a)', url: 'https://example.gov/1', quotedText: 'first quote' },
          { kind: 'statute', citation: 'Fix. Code 1(a)', url: 'https://example.gov/1', quotedText: 'second quote of the same span' },
          { kind: 'statute', citation: 'Fix. Code 1(b)', url: 'https://example.gov/1', quotedText: 'same url, different citation' },
        ],
        volatility: 'staticStatute',
        effectiveFrom: 2026,
        effectiveThrough: null,
        verifiedOn: '2026-08-27',
        implementedBy: ['packages/engine/src/rules/coverageReport.ts'],
        implementedByFunctions: ['packages/engine/src/rules/coverageReport.ts#buildCoverageReport'],
      },
    } as unknown as typeof TAX_RULE_REGISTRY
    const fixtureReport = buildCoverageReport({
      registry: fixtureRegistry,
      attestations: COVERAGE_ATTESTATIONS,
      baselineUnswept: BASELINE_UNSWEPT,
      testSources,
      quoteFidelityLedger: null,
      dueOnFor: () => '2027-01-01',
      // A hand-picked sentinel, so the expectation below proves the builder
      // publishes the injected resolver's line rather than deriving its own.
      symbolLineFor: () => 47,
      recordModules: [['synthetic', fixtureRegistry]],
      approximationKinds: {},
    })
    const published = fixtureReport.shards.flatMap(
      (shard) => (JSON.parse(shard.json) as { rules: { id: string; authorities: unknown }[] }).rules,
    )
    const fixtureRule = published.find((rule) => rule.id === 'fixture-rule')
    expect(fixtureRule).toBeDefined()
    expect(fixtureRule!.authorities).toEqual([
      { kind: 'statute', citation: 'Fix. Code 1(a)', url: 'https://example.gov/1' },
      { kind: 'statute', citation: 'Fix. Code 1(b)', url: 'https://example.gov/1' },
    ])
    // Hand-written expectation, not a builder round-trip: the published
    // implementations must be exactly the declared pins grouped per file.
    expect((fixtureRule as { implementations?: unknown }).implementations).toEqual([
      { path: 'packages/engine/src/rules/coverageReport.ts', functions: [{ name: 'buildCoverageReport', line: 47 }] },
    ])
    for (const text of [fixtureReport.json, ...fixtureReport.shards.map(({ json }) => json)]) {
      expect(text).not.toContain('"quotedText":')
    }
  })
})
