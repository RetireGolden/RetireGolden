/**
 * Fixture tests for the bundle budget's parsers and evaluation.
 *
 * The point of these is the fail-closed contract. A size gate whose parser
 * quietly returns nothing is worse than no gate at all: the build stays green
 * and now carries a false assurance. So most of what is asserted here is that
 * a *missing measurement* fails, not just an oversized one.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  CHUNK_BUDGETS,
  CHUNK_MODULE_EXCLUSIONS,
  chunkModuleExclusionFailures,
  chunksNamingTestFiles,
  DEFAULT_CHUNK_KIB,
  ENTRY_KIB,
  LANDING_PATH_KIB,
  PRECACHE_KIB,
  evaluateBudget,
  parseLandingScripts,
  parsePrecacheUrls,
  parseStaticRelativeImports,
  staticImportCycles,
  workerEntryImporters,
} from './bundleBudget.mjs'

const KIB = 1024

/** A minimal build that passes everything, as the shape the CLI feeds in. */
function healthyBuild(overrides = {}) {
  const assets = overrides.assets ?? [
    { name: 'index-aaa.js', bytes: 200 * KIB },
    { name: 'planner.worker-bbb.js', bytes: 900 * KIB },
    { name: 'useProjection-ccc.js', bytes: 500 * KIB },
    { name: 'PlanRoutes-ddd.js', bytes: 200 * KIB },
    { name: 'index-eee.css', bytes: 40 * KIB },
  ]
  const landing = overrides.landing !== undefined ? overrides.landing : {
    entry: 'index-aaa.js',
    names: ['index-aaa.js', 'PlanRoutes-ddd.js'],
    sizes: { 'index-aaa.js': 200 * KIB, 'PlanRoutes-ddd.js': 200 * KIB },
  }
  const precache = overrides.precache !== undefined ? overrides.precache : {
    urls: ['index.html', 'assets/index-aaa.js'],
    sizes: { 'index.html': 2 * KIB, 'assets/index-aaa.js': 200 * KIB },
  }
  return { assets, landing, precache }
}

const failureText = (result) => result.failures.join('\n')

describe('parseLandingScripts', () => {
  const html = [
    '<!doctype html><html><head>',
    '<script src="/theme-bootstrap.js"></script>',
    '<script type="module" crossorigin src="/assets/index-aaa.js"></script>',
    '<link rel="modulepreload" crossorigin href="/assets/jsx-runtime-bbb.js">',
    '<link rel="stylesheet" crossorigin href="/assets/index-ccc.css">',
    '</head><body></body></html>',
  ].join('\n')

  it('takes the module entry and every modulepreload, by basename', () => {
    const parsed = parseLandingScripts(html)
    expect(parsed.entry).toBe('index-aaa.js')
    expect(parsed.names).toEqual(['index-aaa.js', 'jsx-runtime-bbb.js'])
  })

  it('ignores classic scripts and stylesheets', () => {
    // theme-bootstrap.js is a plain <script>, not part of the module graph the
    // entry blocks on; index-ccc.css is not JavaScript at all.
    expect(parseLandingScripts(html).names).not.toContain('theme-bootstrap.js')
    expect(parseLandingScripts(html).names).not.toContain('index-ccc.css')
  })

  it('reads relative hrefs, so a `base` change does not silently empty the row', () => {
    const relative = '<script type="module" src="./assets/index-aaa.js"></script>'
    expect(parseLandingScripts(relative)?.entry).toBe('index-aaa.js')
  })

  it('returns null when the document names no module entry', () => {
    expect(parseLandingScripts('<html><body>nothing here</body></html>')).toBeNull()
  })
})

describe('parsePrecacheUrls', () => {
  it('reads the workbox manifest', () => {
    const sw = 's.precacheAndRoute([{url:"index.html",revision:"a"},{url:"assets/x-1.js",revision:null}])'
    expect(parsePrecacheUrls(sw)).toEqual(['index.html', 'assets/x-1.js'])
  })

  it('tolerates single quotes and spacing, which are formatting, not meaning', () => {
    const sw = "precacheAndRoute([{ url: 'index.html', revision: 'a' }])"
    expect(parsePrecacheUrls(sw)).toEqual(['index.html'])
  })

  it('returns null when the call form is gone, rather than an empty list', () => {
    expect(parsePrecacheUrls('self.addEventListener("install", () => {})')).toBeNull()
  })

  it('keeps parsePrecacheUrls JSDoc on that export', () => {
    const text = readFileSync(fileURLToPath(new URL('./bundleBudget.mjs', import.meta.url)), 'utf8')
    // `\r?` so a CRLF checkout (Windows, core.autocrlf) reads the same source.
    expect(text).toMatch(
      /quietly drop\r?\n \* the precache row[\s\S]{0,80}export function parsePrecacheUrls/,
    )
  })
})

describe('evaluateBudget — a healthy build', () => {
  it('passes, and reports a row per class', () => {
    const result = evaluateBudget(healthyBuild())
    expect(result.failures).toEqual([])
    const labels = result.rows.map((r) => r.label)
    expect(labels).toContain('planner Web Worker')
    expect(labels).toContain('app entry')
    expect(labels).toContain('plan route group (PlanRoutes)')
    expect(labels.some((l) => l.startsWith('landing critical path'))).toBe(true)
    expect(labels.some((l) => l.startsWith('PWA precache'))).toBe(true)
  })
})

describe('evaluateBudget — oversize', () => {
  it('fails a chunk over its class budget', () => {
    const build = healthyBuild()
    build.assets = build.assets.map((a) =>
      a.name.startsWith('planner.worker') ? { ...a, bytes: (CHUNK_BUDGETS.find((row) => row.label === 'planner Web Worker').maxKiB + 1) * KIB } : a,
    )
    expect(failureText(evaluateBudget(build))).toContain('planner Web Worker')
  })

  it('fails an unclassified chunk over the per-chunk default', () => {
    const build = healthyBuild()
    build.assets.push({ name: 'Something-fff.js', bytes: (DEFAULT_CHUNK_KIB + 50) * KIB })
    expect(failureText(evaluateBudget(build))).toContain('Something-fff.js')
  })

  it('fails the plan route group over its class budget', () => {
    const build = healthyBuild()
    build.assets = build.assets.map((a) =>
      a.name.startsWith('PlanRoutes') ? { ...a, bytes: 320 * KIB } : a,
    )
    const text = failureText(evaluateBudget(build))
    expect(text).toContain('plan route group (PlanRoutes)')
    // 320 KiB clears the 260 KiB default, so a pass here would mean the row was
    // never consulted; the named 300 KiB limit is the one doing the work.
    expect(320).toBeGreaterThan(DEFAULT_CHUNK_KIB)
  })

  it('fails the app entry over its budget', () => {
    const build = healthyBuild()
    build.assets = build.assets.map((a) => (a.name === 'index-aaa.js' ? { ...a, bytes: (ENTRY_KIB + 50) * KIB } : a))
    build.landing.sizes['index-aaa.js'] = (ENTRY_KIB + 50) * KIB
    expect(failureText(evaluateBudget(build))).toContain('app entry')
  })

  it('fails an over-budget landing path and precache', () => {
    const build = healthyBuild({
      landing: {
        entry: 'index-aaa.js',
        names: ['index-aaa.js'],
        sizes: { 'index-aaa.js': (LANDING_PATH_KIB + 100) * KIB },
      },
      precache: { urls: ['index.html'], sizes: { 'index.html': (PRECACHE_KIB + 100) * KIB } },
    })
    const text = failureText(evaluateBudget(build))
    expect(text).toContain('landing critical path')
    expect(text).toContain('PWA precache')
  })
})

describe('worker entry import cycle (#672, Monte Carlo and both Optimize-rail channels)', () => {
  it('parses static relative imports from a Rolldown ES chunk', () => {
    expect(
      parseStaticRelativeImports(
        'import{k as oe}from"./planner.worker-BI4wolyi.js";import{c as e}from"./annualProjectionKernels-C_n9Ox4w.js";',
      ),
    ).toEqual(['planner.worker-BI4wolyi.js', 'annualProjectionKernels-C_n9Ox4w.js'])
    expect(
      parseStaticRelativeImports('import"./planner.worker-aaa.js";export const x=1;'),
    ).toEqual(['planner.worker-aaa.js'])
    expect(
      parseStaticRelativeImports('import{k as oe}from"../planner.worker-aaa.js";'),
    ).toEqual(['planner.worker-aaa.js'])
    expect(
      parseStaticRelativeImports('import{k as oe}from"/assets/planner.worker-aaa.js";'),
    ).toEqual(['planner.worker-aaa.js'])
    expect(
      parseStaticRelativeImports('import{k as oe}from"./nested/planner.worker-aaa.js";'),
    ).toEqual(['planner.worker-aaa.js'])
    expect(
      parseStaticRelativeImports('import{k as oe}from"./planner.worker-aaa.js?v=1";'),
    ).toEqual(['planner.worker-aaa.js'])
  })

  it('reports a worker-entry import that is not a same-directory relative', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'import{t as n}from"./annualProjectionFundingClose-bbb.js";' },
      {
        name: 'annualProjectionFundingClose-bbb.js',
        source: 'import{k as oe}from"/assets/planner.worker-aaa.js";const d=oe;',
      },
    ])
    expect(result.importers).toEqual(['annualProjectionFundingClose-bbb.js'])
  })

  it('does not treat a dynamic import() as a static cycle', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'export const k=1;' },
      {
        name: 'lazy-bbb.js',
        source: 'export const load=()=>import("./planner.worker-aaa.js");',
      },
    ])
    expect(result.importers).toEqual([])
  })

  it('reports isolated coordinator chunks that import the worker entry', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'import{t as n}from"./annualProjectionFundingClose-bbb.js";' },
      {
        name: 'annualProjectionFundingClose-bbb.js',
        source: 'import{k as oe}from"./planner.worker-aaa.js";const d=oe;',
      },
      { name: 'annualProjectionKernels-ccc.js', source: 'export const x=1;' },
    ])
    expect(result.workerNames).toEqual(['planner.worker-aaa.js'])
    expect(result.importers).toEqual(['annualProjectionFundingClose-bbb.js'])
  })

  it('reports a side-effect-only static import of the worker entry', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'import"./annualProjectionFundingClose-bbb.js";' },
      { name: 'annualProjectionFundingClose-bbb.js', source: 'import"./planner.worker-aaa.js";' },
    ])
    expect(result.importers).toEqual(['annualProjectionFundingClose-bbb.js'])
  })

  it('is clean when only the worker entry imports its split chunks', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'import{t as n}from"./annualProjectionKernels-ccc.js";' },
      { name: 'annualProjectionKernels-ccc.js', source: 'export const x=1;' },
    ])
    expect(result.importers).toEqual([])
  })

  it('reports an importer the entry reaches through a chain of static imports', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'import{t as n}from"./annualProjectionKernels-ccc.js";' },
      { name: 'annualProjectionKernels-ccc.js', source: 'import{u}from"./annualProjectionFundingClose-bbb.js";' },
      { name: 'annualProjectionFundingClose-bbb.js', source: 'import{k as oe}from"./planner.worker-aaa.js";' },
    ])
    expect(result.importers).toEqual(['annualProjectionFundingClose-bbb.js'])
  })

  // The Optimize channel's solver (D-BUNDLE-HEADROOM): the entry loads it with
  // import() at the dispatch that asks for it, after the entry has finished
  // evaluating, so its import of the entry binds initialized values.
  it('does not report a chunk the entry reaches only through import()', () => {
    const result = workerEntryImporters([
      { name: 'planner.worker-aaa.js', source: 'const o=()=>import("./runOptimize-ddd.js");' },
      { name: 'runOptimize-ddd.js', source: 'import{k as oe}from"./planner.worker-aaa.js";export const r=oe;' },
    ])
    expect(result.importers).toEqual([])
  })

  it('reports a lazily loaded chunk once a static import also reaches it', () => {
    const result = workerEntryImporters([
      {
        name: 'planner.worker-aaa.js',
        source: 'import{x}from"./annualProjectionKernels-ccc.js";const o=()=>import("./runOptimize-ddd.js");',
      },
      { name: 'annualProjectionKernels-ccc.js', source: 'import{r}from"./runOptimize-ddd.js";export const x=r;' },
      { name: 'runOptimize-ddd.js', source: 'import{k as oe}from"./planner.worker-aaa.js";export const r=oe;' },
    ])
    expect(result.importers).toEqual(['runOptimize-ddd.js'])
  })

  it('fails closed when the worker entry is missing', () => {
    const result = workerEntryImporters([{ name: 'annualProjectionKernels-ccc.js', source: 'export const x=1;' }])
    expect(result.workerNames).toEqual([])
    expect(result.importers).toBeNull()
  })

  it('uses the planner Web Worker budget pattern for the cycle check', () => {
    const budget = CHUNK_BUDGETS.find((row) => row.label === 'planner Web Worker')
    expect(budget, 'CHUNK_BUDGETS must keep a planner Web Worker row').toBeTruthy()
    expect(budget.match.test('planner.worker-aaa.js')).toBe(true)
    expect(workerEntryImporters([{ name: 'planner.worker-aaa.js', source: '' }]).workerNames).toEqual([
      'planner.worker-aaa.js',
    ])
  })
})

describe('static import cycles among emitted chunks (the app-graph `undefined` tolerance)', () => {
  // The shape production shipped: the core chunk imports two explicit-only
  // coordinator chunks, and each of them imports the core back.
  const core = 'useProjection-aaa.js'
  const fundingClose = 'annualProjectionFundingClose-bbb.js'
  const settlement = 'annualProjectionSettlement-ccc.js'
  const kernels = 'annualProjectionKernels-ddd.js'

  it('reports the core/coordinator cycle as one component, sorted by name', () => {
    const cycles = staticImportCycles([
      { name: core, source: `import{a}from"./${kernels}";import{b}from"./${fundingClose}";import{c}from"./${settlement}";` },
      { name: fundingClose, source: `import{x}from"./${kernels}";import{y}from"./${core}";var u=y;` },
      { name: settlement, source: `import{z}from"./${core}";` },
      { name: kernels, source: 'export const k=1;' },
    ])
    expect(cycles).toEqual([[fundingClose, settlement, core]])
  })

  it('is empty for a tree, which is what the shared group list produces', () => {
    const cycles = staticImportCycles([
      { name: core, source: `import{a}from"./${kernels}";import{p}from"./annualProjectionPublications-eee.js";` },
      { name: kernels, source: 'export const k=1;' },
      { name: 'annualProjectionPublications-eee.js', source: 'export const p=1;' },
      { name: 'planner.worker-fff.js', source: `import{a}from"./${kernels}";` },
    ])
    expect(cycles).toEqual([])
  })

  it('sees a cycle through a side-effect import and a non-relative specifier form', () => {
    const cycles = staticImportCycles([
      { name: core, source: `import "/assets/${fundingClose}";` },
      { name: fundingClose, source: `import{y}from"../${core}?v=1";` },
    ])
    expect(cycles).toEqual([[fundingClose, core]])
  })

  it('does not count a dynamic import() as an edge', () => {
    const cycles = staticImportCycles([
      { name: core, source: `const lazy=()=>import("./${fundingClose}");` },
      { name: fundingClose, source: `import{y}from"./${core}";` },
    ])
    expect(cycles).toEqual([])
  })

  it('ignores specifiers that are not emitted chunks', () => {
    const cycles = staticImportCycles([
      { name: core, source: 'import{r}from"react";import{s}from"https://cdn.example/x.js";' },
    ])
    expect(cycles).toEqual([])
  })

  it('reports a chunk that imports itself', () => {
    const cycles = staticImportCycles([{ name: core, source: `import{self}from"./${core}";` }])
    expect(cycles).toEqual([[core]])
  })

  it('reports two independent cycles separately', () => {
    const cycles = staticImportCycles([
      { name: 'b-1.js', source: 'import{x}from"./b-2.js";' },
      { name: 'b-2.js', source: 'import{x}from"./b-1.js";' },
      { name: 'a-1.js', source: 'import{x}from"./a-2.js";' },
      { name: 'a-2.js', source: 'import{x}from"./a-1.js";' },
      { name: 'leaf.js', source: 'export const l=1;' },
    ])
    expect(cycles).toEqual([
      ['a-1.js', 'a-2.js'],
      ['b-1.js', 'b-2.js'],
    ])
  })
})

describe('evaluateBudget — the single-worker invariant', () => {
  it('fails when a second worker entry appears, even if both are small', () => {
    const build = healthyBuild()
    build.assets.push({ name: 'planner.worker-zzz.js', bytes: 10 * KIB })
    expect(failureText(evaluateBudget(build))).toContain('expected exactly 1 chunk(s), found 2')
  })

  it('fails when the worker chunk disappears entirely', () => {
    const build = healthyBuild()
    build.assets = build.assets.filter((a) => !a.name.startsWith('planner.worker'))
    expect(failureText(evaluateBudget(build))).toContain('expected exactly 1 chunk(s), found 0')
  })
})

describe('evaluateBudget — the single plan-route-group invariant', () => {
  it('fails when the route group is split into a second chunk, even if both are small', () => {
    const build = healthyBuild()
    build.assets.push({ name: 'PlanRoutes-eee.js', bytes: 10 * KIB })
    expect(failureText(evaluateBudget(build))).toContain('expected exactly 1 chunk(s), found 2')
  })

  it('fails when the route group chunk disappears entirely', () => {
    const build = healthyBuild()
    build.assets = build.assets.filter((a) => !a.name.startsWith('PlanRoutes'))
    build.landing = { entry: 'index-aaa.js', names: ['index-aaa.js'], sizes: { 'index-aaa.js': 200 * KIB } }
    expect(failureText(evaluateBudget(build))).toContain('expected exactly 1 chunk(s), found 0')
  })
})

describe('evaluateBudget — fails closed when a measurement is missing', () => {
  it('fails when index.html could not be parsed, instead of reporting 0 KiB', () => {
    const result = evaluateBudget(healthyBuild({ landing: null }))
    expect(failureText(result)).toContain('landing critical path is unmeasured')
    expect(result.rows.some((r) => r.label.startsWith('landing critical path'))).toBe(false)
  })

  it('fails when sw.js has no parsable manifest, instead of dropping the row', () => {
    const result = evaluateBudget(healthyBuild({ precache: null }))
    expect(failureText(result)).toContain('PWA precache is unmeasured')
    expect(result.rows.some((r) => r.label.startsWith('PWA precache'))).toBe(false)
  })

  it('fails when the manifest parses to zero entries', () => {
    const result = evaluateBudget(healthyBuild({ precache: { urls: [], sizes: {} } }))
    expect(failureText(result)).toContain('lists no entries')
  })

  it('fails when index.html references a file that is not in dist/assets', () => {
    const build = healthyBuild()
    build.landing.names.push('vanished-ggg.js')
    build.landing.sizes['vanished-ggg.js'] = null
    expect(failureText(evaluateBudget(build))).toContain('vanished-ggg.js')
  })

  it('fails when the precache manifest lists files that are not on disk', () => {
    const build = healthyBuild()
    build.precache.urls.push('assets/gone-hhh.js')
    build.precache.sizes['assets/gone-hhh.js'] = null
    expect(failureText(evaluateBudget(build))).toContain('not on disk')
  })

  it('fails when the precache manifest lists a URL twice, which the total would count twice', () => {
    // vite-plugin-pwa's includeAssets / includeManifestIcons on top of a
    // globPattern that already matches the same icons did this to six files.
    const build = healthyBuild()
    build.precache.urls.push('pwa-192x192.png', 'pwa-192x192.png')
    build.precache.sizes['pwa-192x192.png'] = 5 * KIB
    const result = evaluateBudget(build)
    expect(failureText(result)).toContain('lists pwa-192x192.png more than once')
    expect(result.failures).toHaveLength(1)
    // The row still reports the manifest as listed; the failure is the signal.
    expect(result.rows.find((r) => r.label.startsWith('PWA precache'))?.label).toBe('PWA precache (4 entries)')
  })

  it('does not treat distinct URLs as duplicates', () => {
    const build = healthyBuild()
    build.precache.urls.push('pwa-192x192.png', 'pwa-512x512.png')
    build.precache.sizes['pwa-192x192.png'] = 5 * KIB
    build.precache.sizes['pwa-512x512.png'] = 9 * KIB
    expect(evaluateBudget(build).failures).toEqual([])
  })

  it('fails when index.html names an entry that was never emitted', () => {
    const build = healthyBuild()
    build.landing.entry = 'index-nothere.js'
    build.landing.names = ['index-nothere.js']
    build.landing.sizes = { 'index-nothere.js': null }
    expect(failureText(evaluateBudget(build))).toContain('not in dist/assets')
  })
})

describe('evaluateBudget — the entry is the one index.html loads', () => {
  it('does not treat a vendor index-<hash>.js as a second app entry', () => {
    // A dependency with an `index.js` internal entry can produce this. Matching
    // the entry by name pattern would fail every build here; matching what
    // index.html actually loads does not.
    const build = healthyBuild()
    build.assets.push({ name: 'index-vendor999.js', bytes: 20 * KIB })
    const result = evaluateBudget(build)
    expect(result.failures).toEqual([])
    expect(result.rows.filter((r) => r.label === 'app entry')).toHaveLength(1)
  })
})

describe('chunksNamingTestFiles', () => {
  it('names every chunk that carries a test-file path, sorted', () => {
    const chunks = [
      { name: 'HowTestedPage-b.js', source: 'Object.keys({"../../../engine/src/rmd/rmd.golden.test.ts":0})' },
      { name: 'Other-a.js', source: 'const x="./widget.test.tsx"' },
      { name: 'Clean-c.js', source: 'const summary={"externalOracleSuites":["rmd"],"testFileCount":938}' },
    ]
    expect(chunksNamingTestFiles(chunks)).toEqual(['HowTestedPage-b.js', 'Other-a.js'])
  })

  it('is empty when the counts ship as numbers and names', () => {
    expect(chunksNamingTestFiles([{ name: 'HowTestedPage-b.js', source: 'var t={goldenSuiteCount:25}' }])).toEqual([])
  })
})

describe('chunkModuleExclusionFailures (the report model stays out of PlanRoutes)', () => {
  const REPORT_MODEL = 'packages/planner-ui/src/report/reportModel.ts'
  const PLAN_ROUTES_ONLY = CHUNK_MODULE_EXCLUSIONS.filter((e) => e.label === 'plan route group (PlanRoutes)')
  const jsNames = ['index-a.js', 'PlanRoutes-b.js', 'downloadReport-c.js']
  const mapWith = (planRoutesModules) => ({
    chunks: {
      'index-a.js': ['packages/planner-ui/src/main.tsx'],
      'PlanRoutes-b.js': planRoutesModules,
      'downloadReport-c.js': [REPORT_MODEL],
    },
  })

  it('excludes the report model from the plan route group', () => {
    const planRoutes = CHUNK_MODULE_EXCLUSIONS.find((e) => e.label === 'plan route group (PlanRoutes)')
    expect(planRoutes?.modules).toContain(REPORT_MODEL)
    expect(planRoutes?.match.test('PlanRoutes-BA7PFSgO.js')).toBe(true)
  })

  it('passes, and says what it checked, when the chunk does not hold the module', () => {
    const { failures, checked } = chunkModuleExclusionFailures(
      jsNames,
      mapWith(['packages/planner-ui/src/routes/PlanRoutes.tsx']),
      PLAN_ROUTES_ONLY,
    )
    expect(failures).toEqual([])
    expect(checked).toEqual([
      { label: 'plan route group (PlanRoutes)', name: 'PlanRoutes-b.js', modules: [REPORT_MODEL] },
    ])
  })

  it('fails, naming the chunk and the module, when an import pulls it in', () => {
    const { failures, checked } = chunkModuleExclusionFailures(
      jsNames,
      mapWith(['packages/planner-ui/src/routes/PlanRoutes.tsx', REPORT_MODEL]),
      PLAN_ROUTES_ONLY,
    )
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain('PlanRoutes-b.js contains packages/planner-ui/src/report/reportModel.ts')
    expect(checked).toEqual([])
  })

  it('fails closed when the build wrote no module map', () => {
    for (const map of [null, {}, { chunks: {} }]) {
      const { failures } = chunkModuleExclusionFailures(jsNames, map, PLAN_ROUTES_ONLY)
      expect(failures).toHaveLength(1)
      expect(failures[0]).toMatch(/module membership is unmeasured/)
    }
  })

  it('fails closed when the map is from a different build', () => {
    const stale = { chunks: { ...mapWith([]).chunks, 'PlanRoutes-old.js': [REPORT_MODEL] } }
    const { failures } = chunkModuleExclusionFailures(jsNames, stale, PLAN_ROUTES_ONLY)
    expect(failures).toHaveLength(1)
    expect(failures[0]).toMatch(/PlanRoutes-old\.js\), so it describes a different build/)
  })

  it('fails closed when the map does not describe the matching chunk', () => {
    const { failures } = chunkModuleExclusionFailures(
      jsNames,
      { chunks: { 'index-a.js': [], 'downloadReport-c.js': [REPORT_MODEL] } },
      PLAN_ROUTES_ONLY,
    )
    expect(failures).toEqual([
      'plan route group (PlanRoutes): PlanRoutes-b.js is not in the chunk module map, so its modules are unmeasured',
    ])
  })

  it('fails closed when no chunk matches', () => {
    const { failures } = chunkModuleExclusionFailures(['index-a.js'], { chunks: { 'index-a.js': [] } }, PLAN_ROUTES_ONLY)
    expect(failures).toEqual(['plan route group (PlanRoutes): no chunk matched, so its module exclusions are unmeasured'])
  })
})

describe('chunkModuleExclusionFailures (editor-only engine modules stay out of useProjection)', () => {
  const EDITOR_ONLY = [
    'packages/engine/src/actions/retirementActionManualReview.ts',
    'packages/engine/src/actions/retirementActionCandidateIdentityAllocator.ts',
    'packages/engine/src/actions/ownedNonRothIraAnnualFilingSourceResolver.ts',
  ]
  const jsNames = ['PlanRoutes-b.js', 'useProjection-c.js', 'RetirementActionsEditor-d.js']
  const mapWith = (useProjectionModules) => ({
    chunks: {
      'PlanRoutes-b.js': [],
      'useProjection-c.js': useProjectionModules,
      'RetirementActionsEditor-d.js': EDITOR_ONLY,
    },
  })

  it('names the three modules app/vite.config.ts marks side-effect-free', () => {
    const core = CHUNK_MODULE_EXCLUSIONS.find((e) => e.label === 'engine simulation core (useProjection)')
    expect(core?.modules).toEqual(EDITOR_ONLY)
    expect(core?.match.test('useProjection-P8q9X2z1.js')).toBe(true)
  })

  it('passes when the editor chunk holds them and the core does not', () => {
    const { failures, checked } = chunkModuleExclusionFailures(jsNames, mapWith(['packages/engine/src/projection/simulate.ts']))
    expect(failures).toEqual([])
    expect(checked.map((row) => row.name)).toEqual(['PlanRoutes-b.js', 'useProjection-c.js'])
  })

  it('fails, naming the module, when one comes back into the core', () => {
    const { failures } = chunkModuleExclusionFailures(jsNames, mapWith([EDITOR_ONLY[1]]))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain('useProjection-c.js contains packages/engine/src/actions/retirementActionCandidateIdentityAllocator.ts')
  })
})
