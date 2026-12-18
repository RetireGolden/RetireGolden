# Bundle budget: what the built app is allowed to weigh

RetireGolden is an offline-first PWA. Everything a reader can do, they do with code already on the
device — so bundle size is not a page-speed nicety here, it is the install cost and the parse cost on
whatever phone the reader owns. The app had drifted to a 6.3 MB precache before anyone measured it,
because the only signal was Vite's `chunkSizeWarningLimit`, which prints a warning nobody fails on.

[`app/scripts/check-bundle-budget.mjs`](../../app/scripts/check-bundle-budget.mjs) is the gate. It runs
as part of `pnpm --filter retiregolden-web build`, straight after `vite build`, and exits non-zero when
`dist/` is over budget — so the build, and therefore CI and the deploy, fail rather than warn. It is a thin
CLI over [`bundleBudget.mjs`](../../app/scripts/bundleBudget.mjs), which holds the limits, the parsers, and
the evaluation as pure functions with fixture tests in
[`bundleBudget.test.mjs`](../../app/scripts/bundleBudget.test.mjs).

```bash
pnpm build                 # the budget runs inside the app build
pnpm bundle-budget         # print the table against an existing dist/, never fail
```

Both **weigh** a build; neither makes one. `pnpm bundle-budget` (i.e. `--report`) suppresses the failure
exit for an over-budget build so you can read the whole table at once, but with no `app/dist/` at all it
still exits non-zero: there is nothing to report on, and pretending otherwise would be the same fail-open
this gate exists to prevent. Run a build first.

**It fails closed.** Every "could not measure this" path is a failure, not a skipped row: an unreadable or
unparsable `index.html` or `sw.js`, a precache manifest that yields zero entries, a referenced chunk that
is not on disk. A size gate whose parser quietly returns nothing is worse than no gate — the build stays
green and now carries a false assurance. Workbox and Vite own those output formats, so the parsers are
expected to break someday; when they do, the build stops rather than reporting `0.0 KiB`. The same goes
for a measurement that would overstate: a precache manifest that lists one URL twice fails, because the
row would count that file twice while the service worker fetches it once.

Sizes are **KiB (1024 bytes), uncompressed**, matching workbox's own precache report. Vite's build log
prints kB (1000 bytes), so the same chunk reads ~2.4% larger there. Uncompressed rather than gzip on
purpose: gzip flatters exactly the kind of growth this is meant to catch (more of the same code), and
the parse cost that dominates on a low-end device is paid on the decompressed bytes.

## The limits

| Class | Limit | Measured when set | What it protects |
|---|---|---|---|
| planner Web Worker, and **exactly one of them** | 1200 KiB | 1120.8 KiB | The engine simulation core, shipped once |
| engine simulation core (`useProjection`) | 1000 KiB | 901.0 KiB | The deterministic ledger the analysis pages share |
| chart vendor (`CartesianChart`) | 400 KiB | 384.3 KiB | Recharts and its d3 slices |
| plan route group (`PlanRoutes`), and **exactly one of them** | 300 KiB | 267 KiB | The lazy plan-route boundary staying route-sized |
| app entry (the script `index.html` loads) | 500 KiB | 410.4 KiB | The chunk a cold visit blocks on first |
| every other JS chunk | 260 KiB | 129.2 KiB (`annualProjectionKernels`) | Route and page chunks staying route-sized |
| all JS together | 5300 KiB | 5147.2 KiB | "Many new chunks", not just one fat one |
| one stylesheet / all CSS | 72 / 80 KiB | 64.3 / 52 KiB | The token layer |
| landing critical path | 800 KiB | 716.8 KiB | Entry + every `modulepreload`: what a cold visit blocks on |
| PWA precache | 5500 KiB | 5399.0 KiB | Install cost, and the offline guarantee's price |

PR #886 remeasured the merged tree with vite 8.4.0, rolldown 1.3.4, recharts 3.11.2 and victory-vendor 38.1.1. The chart vendor rose above its 380 KiB limit to 384.3 KiB; the admin authorized 400 KiB, leaving 15.7 KiB headroom. Other measured rows (KiB, uncompressed): worker 1120.7 / 1150; simulation core 895.0 / 900; PlanRoutes 283.4 / 300; entry 410.4 / 420; all JS 5276.2 / 5300; all CSS 71.3 / 80; landing 772.9 / 800; precache 5399.0 / 5500 (101.0 KiB headroom). No Learning Center registry chunk was emitted: the chunk module map places articleIndex.ts and learningRegistry.ts in the app entry. PR #886 removes the unmatched 150 KiB row; ENTRY_KIB and the landing and aggregate limits count those bytes. After merging main e2374b82, the respective measurements were worker 1120.8 / 1200, simulation core 895.0 / 900, chart 384.3 / 400, PlanRoutes 283.5 / 300, entry 410.4 / 500, all JS 5277.2 / 5300, all CSS 71.3 / 80, landing 773.0 / 800 and precache 5400.0 / 5500 KiB.

Nathan approved 12/4, r3-1 / r4-1: the worker and entry limits move to the next hundred above the merged measurements; the next hundreds for simulation core, all JS and landing are their existing limits.

Headroom is deliberately uneven. Under Nathan's 12/4 approval, the next round-hundred limits
above the measured sizes leave `useProjection` (895.0 / 900), chart vendor (384.3 / 400), and
all JS (5277.2 / 5300) deliberately tight, so growth is flagged quickly:

- The **aggregate** rows used to be the tightest. The landing critical path
  (596 → 700, then 684.9 → 800 for the vite 8.3 / react 19.3 bump; see below)
  still is: that is what a cold visit blocks on. `all JS` and the
  PWA precache were equally tight (4356 → 4400, 4504 → 4550) until that
  ~30–46 KiB of slack started failing every unrelated PR; they moved to 4431.7 →
  4800 and 4579.6 → 4900 (PR 707, measured), then to 4824.2 → 5100 and
  4971.8 → 5250 for the authorized calculation audit (see below), then to 5147.2 → 5300 and
  5267.8 → 5400 for the highs 1.15.4 upgrade, whose lazy glue chunk grew from 42.7 to 97.8 KiB
  with the package's persistent model API (main measured 5092.8 and 5213.4 just before). Landing still expects growth to be
  justified. The two sum rows are meant to stop absorbing ordinary feature work
  without a note, not to fail CI on noise. "Raising the precache row" below is
  the 4550 worked example; the 4800 / 4900 raise and the calc-audit raise follow it.
- The **per-class chunk** rows historically had about 5–21% headroom (worker 1058.4 → 1150, `useProjection` 827 → 900,
  `learningRegistry` 124 → 150, Recharts 331 → 380, `PlanRoutes` 267 → 300). Current headroom varies;
  the deliberately tight rows above flag growth quickly. Before the calc audit they were worker 903 → 1000 and `useProjection`
  665 → 700; those baselines are in the section below.
  The `learningRegistry` row held metadata at about 0.9 KiB per article, with 26 KiB of slack for
  roughly 25 more articles; PR #886 retired the unmatched row when the metadata moved into the app entry.
- The **loosest** rows are the ones with the most natural variation: the per-chunk default (260 KiB)
  has to fit whatever the next route chunk turns out to weigh, and CSS (45 → 64, ~42%; then
  64.3 → 72, see "Raising the stylesheet row" below) is small enough that percentages there mean
  little in absolute terms. The default now sits well above the largest
  chunk it actually governs (`annualProjectionKernels`, 129.2 KiB in the audit build; two
  unclassified kernel chunks at 129.2 and 129.1 KiB), because `PlanRoutes` — which used to set that
  mark at 206 KiB — has its own row. Read that as room for the next route chunk, not as slack to
  spend: a chunk approaching 260 KiB is one worth naming here.

The **exactly one worker** rule is the load-bearing one. A bundler builds every worker *entry* in its own
pass, so two entries cannot share a chunk — a second worker entry means a second copy of the ~740 KiB
engine core in `dist/` and in the precache. That is precisely how the app came to ship four of them
(3,147 KiB of near-identical code) before they were collapsed onto
[`workers/planner.worker.ts`](../../packages/planner-ui/src/workers/planner.worker.ts), which dispatches
on a channel tag instead. Off-thread work belongs on that entry, on a new channel. The same invariant is
asserted a second time, from the outside, by planner-ui's
[`pack-smoke.mjs`](../../packages/planner-ui/scripts/pack-smoke.mjs): a scratch Vite consumer of the
published tarball must emit exactly one worker chunk.

The worker is emitted as an ES-module graph because its one spawn site already uses
`{ type: 'module' }`. Publication coordinators and the pure annual calculation kernels stay small
static chunks in both the app and worker graphs so their measured ownership remains visible. Both
graphs use the same group list (`annualProjectionCodeSplitting`). Nothing else in the projection is
split out, and in particular the final funding/year-close and owned-IRA settlement coordinators are
**not**: they live in the `useProjection` core in the app graph and in the entry in the worker graph.

They used to have explicit-only chunks (`includeDependenciesRecursively: false`) in the app graph,
on the theory that excluding their dependency graphs would keep extraction-only file moves from
inflating `useProjection`. An explicit-only chunk for a module the core imports is a static import
cycle: the core chunk imports the coordinator chunk, and the coordinator chunk imports the core
back for everything it was not allowed to carry. A chunk in a cycle can evaluate its top level
before the chunk it imports from has run, and what happens then depends on how Rolldown lowered the
binding, not on anything the source says:

- In the worker graph it threw. The worker entry was the "core", and production minified one of
  the live bindings to `oe` and TDZ-crashed on first spawn (`Cannot access 'oe' before
  initialization`; #672, Monte Carlo and both Optimize-rail surfaces: How much can I spend? and
  Roth & Tax Optimizer). That graph dropped the two groups first.
- In the app graph it did not throw. Rolldown emits top-level `const` as `var`, so the funding
  phase's module-level alias `const EPSILON = ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` became
  `var u=a` and read `undefined` before the core's `var Un=.005` had run. Every `<= undefined` and
  `> undefined` in that phase was false: one "Tax and withdrawal funding could not reconcile within
  half a cent … differs by $0.00" note per plan year, ACA years funded at gross premium, the
  coordinated HECM draw always 0, and — because the depletion check is the same comparison —
  `depletionYear` never set, so a plan with six-figure shortfalls every year still read "Your money
  lasts the full plan" while Monte Carlo (the worker, correct graph) said 0%. Every unit test and
  dev-server e2e stayed green: neither loads the production chunk graph.

Three things now hold that shape closed. The bundle-budget CLI fails the build on **any** static
import cycle among `dist/assets` chunks (`staticImportCycles`, Tarjan over `from "…"` and
side-effect `import "…"` specifiers matched by basename; dynamic `import()` is not an edge), and
still fails it if a chunk in the worker entry's static closure statically imports
`planner.worker-*.js` (`workerEntryImporters`; a chunk the entry reaches only through `import()` may,
as the last section explains). The engine's funding
phase reads the tolerance at call time rather than aliasing it at module level, so a future cycle
through *that* module could not turn it into `undefined` — read that as one module's habit, not a
class-wide guarantee: `annualWithdrawalPlanning.ts`, `annualHealthcareExpenses.ts`,
`annualAggregateRothConversionPhase.ts`, and `annualAggregateRothConversionTargetPlan.ts` still
hold `const EPSILON = ANNUAL_FUNDING_TOLERANCE_PLAN_DOLLARS` at module level, so the cycle gate,
not the call-time read, is what keeps the class closed. And [`e2e-dist/`](../../app/e2e-dist) runs Playwright
against `vite preview` of the built `dist/` (`pnpm test:e2e:dist`, in the `build` CI job after the
budget gate): it opens the example couple, requires neither spurious note, then sets baseline
spending to $600,000 — one fixed value, well past what that plan can fund, not an iterative
search — and requires the Results page to report a depletion year. If a coordinator ever
needs its own chunk again, it needs a cycle-free build to show for it, which means carrying its
dependencies with it.

The `useProjection` row went 640 → 700 KiB when the two coordinators folded back in
(27.9 + 3.4 KiB, measured 634.6 KiB before the fold): the same bytes, now counted where they
execute. Not the same slack, though — 634.6 under 640 was 0.8%, an unusually tight row; 665.2
under 700 is 5.0%, which is where the per-class band above starts. The kernel and publication chunks stay precached; the split changes parsing and chunk
ownership, not the offline guarantee or the one-worker-entry invariant.

The groups match those engine modules by **exact bare filename**
(`ANNUAL_PROJECTION_PUBLICATION_MODULE_NAME` and `ANNUAL_PROJECTION_KERNEL_MODULE_NAMES` — both in
[`app/vite.config.ts`](../../app/vite.config.ts)), not a directory glob or a naming convention: a
convention regex was considered and rejected because it could not be made to reproduce this exact table.
Renaming or moving one of those files under `packages/engine/src/projection/internal/` does not fail the
build on its own — the module just silently falls out of its named chunk and back into whatever pulls it
in. `assertProjectionInternalChunkModulesExist()`, which runs at config-load time (so `vite build`,
`vite dev`, and every `pnpm test` invocation in `app/` all see it), and
[`viteChunkModules.test.mjs`](../../app/scripts/viteChunkModules.test.mjs), which re-checks the same list
independently from source text, turn that into a loud failure naming the missing file instead. The fix for
a rename is the same either way: update the hardcoded list in `app/vite.config.ts` to match. Nothing else
needs to change.

A chunk rolldown names differently after a refactor stops matching its row and falls through to the
260 KiB default. That is intended: a chunk that changed identity should be looked at, not silently
inherit a large allowance. The app entry is the exception — it is identified by the script `index.html`
actually loads, not by an `index-<hash>.js` name pattern, which would also match a dependency that
happens to have an `index.js` internal entry.

`PlanRoutes` earned its own row that way. Under vite 8.2.2 / rolldown 1.2.6 it measured 267.1 KiB,
up from 220.0 KiB under rolldown 1.2.4, and tripped the 260 KiB default. The growth was
redistribution rather than payload: the same build consolidated 206 chunks into 189, while all JS
fell from 4323.4 to 4318.3 KiB and the landing critical path stayed flat (620.5 → 619.8 KiB). Naming
the chunk keeps it measured on its own terms; raising `DEFAULT_CHUNK_KIB` instead would have
loosened the gate for every unclassified chunk to absorb one bundler change. Its **exactly one**
rule mirrors the worker’s: the route group is a single lazy boundary, so a second `PlanRoutes`
chunk would mean it was split or duplicated.

## Raising the stylesheet row: 64 → 72

Azure `build` on the 375px Design QA PR (#766, #767, #777, #778) measured `index-*.css` at
**64.5 / 64.0 KiB**. Main measured 63.8 KiB (65,311 bytes) before it: 0.2 KiB of headroom, so any
stylesheet change would have tripped the row. The PR first merged its own duplicate rules, with no
change in behaviour: the active rail pill's hover shares one rule with its resting state, the
scroll-cover token gets a default instead of a fallback repeated three times, the household-map table
rules use short selectors and one row rule, and its wrap uses the existing `mt-sm` utility. That brought
it from 66,058 to 65,844 bytes (64.3 KiB). What remains, about 0.5 KiB, is the fixes themselves: report
headline cards two-up and wrapping on a phone, the report's section tables in borderless scroll regions
with page-coloured cue covers, and the household-map text list's measured columns. The one-stylesheet
row moved to **72** (7.7 KiB, 12% headroom). The all-CSS row stays at **80** (71.3 KiB measured) and
still bounds stylesheet growth overall.

## What is *not* precached

The precache is what an install downloads and what an offline visit is guaranteed. Two heavyweight
things are deliberately runtime-cached instead (`runtimeCaching` in
[`app/vite.config.ts`](../../app/vite.config.ts)), and so do not count against the precache budget:

- the ~3 MB HiGHS wasm (optimizer solver) — cache-first, so Optimize works offline after its first
  online use;
- the ~5 MB of Learn illustrations (`/learn/images/*`) — cached as articles are read.

Everything else — the shell, every route chunk, the worker, the Learn article text — stays precached.
**The offline story for the core planner flows is not a budget lever.** Reducing the precache by dropping
core code out of it trades a product guarantee for a number; the reduction from 6.3 MB to 4.1 MB came
entirely from not shipping the same code four times.

## When the budget fails

In order of preference:

1. **Split it.** A page that only some readers open should be a `lazy()` route
   ([`routes/planPages.tsx`](../../packages/planner-ui/src/routes/planPages.tsx),
   [`routes/lazyPages.tsx`](../../packages/planner-ui/src/routes/lazyPages.tsx)), not an eager import in
   a shared chunk.
2. **Check for a duplicate.** Two chunks holding the same dependency usually means an import crossed a
   boundary it did not need to — a worker entry, an eager import from an entry module, a type-only
   import written as a value import.
3. **Raise the limit** (in [`bundleBudget.mjs`](../../app/scripts/bundleBudget.mjs)) **in the same commit,
   with the reason.** The budget is a measured limit, not a preference; a limit raised without a note is
   how the 6.3 MB happened. Never raise `chunkSizeWarningLimit` instead — that changes nothing about what
   ships.

If instead the failure says something is *unmeasured*, the parser broke: check what `vite build` now emits
into `dist/index.html` or what workbox writes into `dist/sw.js`, fix `parseLandingScripts` /
`parsePrecacheUrls`, and add the new shape to the fixtures in `bundleBudget.test.mjs`. Do not "fix" it by
letting the row disappear.

To see where a chunk's weight actually is, build with a plugin that dumps `chunk.modules` from
`generateBundle`, or run `pnpm dlx vite-bundle-visualizer` against `app/`. Neither is a committed
dependency; the budget is.

## Raising the precache row: the `simulatePlan` annual-phase extraction

The precache row went from 4500 to 4550 KiB. This is the worked example of rule 3 above, and it is
written out so it can be argued with rather than inherited.

**What was measured.** Two builds, same toolchain: the extraction's parent — the annual-phase *rename*
branch, which is `main` plus a rename-and-seam-test stack that measures identically to `main` on every
row, precache included — and the extraction itself:

| | parent (= `main`) | with the extraction | delta |
|---|---|---|---|
| planner Web Worker | 829.5 | 841.3 | +11.8 |
| engine simulation core (`useProjection`) | 612.0 | 623.7 | +11.7 |
| `annualProjectionFundingClose` (×2 graphs) | 30.9 each | 27.9 each | −3.0 each |
| `HowTestedPage` | 46.6 | 47.3 | +0.7 |
| all JS | 4337.9 (189 chunks) | 4356.2 (189 chunks) | +18.3 |
| PWA precache | 4485.6 (209 entries) | 4504.0 (209 entries) | +18.4 |

Every other chunk moved by single-digit bytes, and neither the chunk count nor the precache entry count
changed. The landing critical path (626.5) and the app entry (256.0) are unchanged to a tenth of a KiB.

**Why 18.4 KiB was enough to trip it.** The row was set at 4179 KiB with 321 KiB of headroom. Feature
work spent 306 of that before this branch existed, leaving 14.4 KiB on `main` — so the extraction did
not blow a generous budget, it arrived at an almost-full one. Read the raise as paying for the drift
*and* the extraction, and read the drift as the thing that should have been noticed at 4400.

**Where the +18.4 KiB is.** Nine annual-phase modules landed on this branch: six moved out of
`simulatePlan`'s year loop into explicit `Input`/`Result` seams, and `simulate.ts` shrank by roughly
what those six gained; the other three moved the same way out of the already-separate
`annualFundingApplicationAndClosePhase` funding module. What is left over is the seam itself: an object
literal built at the call site and destructured inside the phase, for contracts that run to 42 fields.
A `chunk.modules` dump attributes 18.1 KiB of the 18.4 to those nine modules, 0.7 KiB to
`HowTestedPage` — whose harness counts are `import.meta.glob` keys, so eight new test files (six of
them delegation seam guards) are eight more literal paths in the bundle — and the rest to noise. That
is ~1.0 KiB per seam per graph, and there are two graphs: **the worker entry cannot share a chunk with
the app graph**, so every engine module ships twice, and so does every seam. The migration of 18
evidence-ID minters to
`deriveActionStructuralId`, which travelled on the same branch, cost 120 bytes per graph and pulled in
no new dependency — `structuralId.ts` and its SHA-256 were already in both graphs.

**Why no chunk-level fix applies, measured twice.** The precache totals *every* emitted file, so
regrouping is arithmetic that cannot change this row — it moves bytes between the per-chunk rows above
and leaves the sum alone.

- Adding the phases to `ANNUAL_PROJECTION_KERNEL_MODULE_NAMES` was tried and rejected: all JS went
  4350.1 → 4349.5 KiB (nothing removed) while the app entry went 256 → 384 KiB, over its own 300 KiB
  budget.
- Consolidating the phase files was tried and rejected: rolldown flattens them into
  `planner.worker` / `useProjection` already — they are not separate chunks, their symbol names are
  mangled, and there is no wrapper to remove. Merging two phase modules into one file emitted a
  byte-identical `dist/`, down to the content hashes. File boundaries cost zero here; the seam costs the
  bytes, and the seam is the point of the refactor.

**What the 46 KiB of new headroom is for.** The extraction, and the rest of it: at ~2 KiB per seam
across both graphs, this covers roughly twenty more phase-sized extractions like these nine — out of
the year loop, or out of an already-separate module the way the funding phase's three sub-phases came
out this time. It is not feature headroom. A feature that lands in the precache still has to justify
its own bytes against 4550,
the same as it would have against 4500.

**If you would rather not spend it.** The honest alternative is not trimming somewhere else — nothing in
the two heavyweight runtime-cached buckets counts here, and the offline guarantee is not a lever (see
above). It is to decide that install size outranks the seams, and stop extracting: keep the phases
already landed and leave the remaining year loop inline, or revert the extraction outright. That is a
product call about what a reader downloads once versus what the engine costs to change, and it belongs
to whoever owns install size, not to this file.

One number this raise does *not* address: all JS is 4356.2 against 4400, 99% of its row, and it drifted
there the same way. Nothing on this branch was withheld from it, but the next change that adds JS will
likely hit that row first.

## Raising the aggregate rows: 4400 → 4800 and 4550 → 4900

Azure `build` on PR 707 head `03bb93cc` (a calc-audit test-comment change that does not ship in `dist/`)
measured **all JS 4431.7 / 4400** and **PWA precache 4579.6 / 4550**. That is the prediction in the
paragraph above coming true: the 44 and 46 KiB peek-overs failed on ordinary `main` drift, not on the
PR's own bytes.

The operator asked to stop that recurring fail. The limits in
[`bundleBudget.mjs`](../../app/scripts/bundleBudget.mjs) moved to round hundreds **4800** and **4900**
(~370 and ~320 KiB above those measured sizes). Same gate, same parsers, same fail-closed unmeasured
paths. A later feature that actually grows the payload still has to say why in the same commit; this
raise is only so CI is not red on every PR that does not.

## Raising five rows: the authorized 60-item calculation audit

After the aggregate raise to 4800 / 4900, the authorized calculation audit landed federal
params, the 50-state tax pack, rules records, projection settlement paths, and plan schema
v5 work. A production build on that branch measured five overshoots against the limits then in
force; the structural guards below that were exercised all passed:

| Row | measured | previous limit | new limit |
|---|---|---|---|
| planner Web Worker | 1058.4 KiB | 1000 | 1150 |
| engine simulation core (`useProjection`) | 827.0 KiB | 700 | 900 |
| app entry | 384.4 KiB | 300 | 420 |
| all JS | 4824.2 KiB | 4800 | 5100 |
| PWA precache | 4971.8 KiB | 4900 | 5250 |

Earlier documented sizes (worker 903 KiB, `useProjection` 665 KiB, entry 248 KiB, all JS
4431.7 KiB, precache 4579.6 KiB) come from this file and prior raises — not from a
contemporaneous pre-audit production build remeasured for this branch. Arithmetic deltas against
those numbers are bookkeeping, not proof that every KiB between them is audit payload.

**What did not fail (among guards that were exercised).** The build still emitted exactly one
`planner.worker-*.js` chunk, reported no static import cycles among `dist/assets` chunks, kept
the landing critical path at 681.1 KiB (under 700), left `PlanRoutes` at 270.7 KiB (under 300),
and held every unclassified chunk under the 260 KiB default (largest: two
`annualProjectionKernels-*.js` chunks at 129.2 and 129.1 KiB). CSS totals stayed under their
rows. The overshoot is not a duplicate worker, a coordinator static-import cycle, or a test
harness pulled into the entry — it is engine payload in the graphs that already carry simulation
code.

**What was not exercised.** The Learning Center registry row did not appear in the budget table:
the audit build emitted no `learningRegistry-*.js` or `articleIndex-*.js` chunk (the row has no
`exactCount`, so zero matches is neither a row nor a failure). Vite warns that `learningRegistry.ts`
is both dynamically and statically imported; article-metadata slugs ride in the entry chunk. That
does not show article-body leakage — the entry's landing closure has no per-article body chunks —
but the 150 KiB registry guard cannot be counted among the passes above until a build again emits
a chunk that matches it.

**Where the bytes plausibly are.** The worker and `useProjection` rows grew in parallel in this
build (~155 KiB each versus the last documented worker/`useProjection` sizes above): the same
projection/tax runtime ships in both graphs because a worker entry cannot share chunks with the
app graph. The app entry rose ~136 KiB versus its last documented size. The aggregate rows moved
~392 KiB versus the 4800 / 4900 raise's documented measurements — consistent with engine and
entry growth, not a higher chunk count (180 JS chunks, 200 precache entries). Split
annual-projection kernel modules (`annualProjectionKernels-*.js`, ~129 KiB each) remain named
chunks in both graphs rather than duplicate worker entries. Exact per-module byte attribution
cannot be reconstructed from minified `dist/` without a module map; the categorical account
(federal params, state pack, rules records, projection/settlement, plan schema v5) rests on the
branch diff and emitted graph shape, not on a line-item audit of every KiB.

**What the new headroom is for.** Round hundreds with modest slack above the measured audit build:
~92 KiB on the worker, ~73 KiB on `useProjection`, ~36 KiB on the entry, ~276 KiB on all JS,
~278 KiB on precache. That covers ordinary follow-on work inside the same audit stack without
re-opening the aggregate rows on every commit. It is not a blanket disable — landing was still 700
then, `DEFAULT_CHUNK_KIB` (260), CSS, the single-worker rule, and the static-cycle gate are
unchanged. Landing later moved 700 → 800 for the vite 8.3 / react 19.3 bump (see below).

## Raising the landing row: vite 8.3 / react 19.3

The landing critical path went from 700 to 800 KiB on the npm-minor-patch bump (vite 8.2.2 → 8.3.0,
which takes rolldown 1.2.6 → 1.2.8, and react / react-dom 19.2.8 → 19.3.0). This is rule 3 above:
the growth is the runtime and bundler, not a new feature leak, and splitting the landing graph is
out of scope for a dependency chore.

**What was measured.** Azure `build` on `33e7d546` (the PR base, vite 8.2.2 / react 19.2.8) versus a
production build of that same source with the bumped toolchain:

| Row | `33e7d546` Azure | this bump | delta |
|---|---|---|---|
| landing critical path | 684.9 / 700 | 716.8 / 700 (fail) | +31.9 |
| app entry | 384.9 / 420 | 413.1 / 420 | +28.2 |
| plan route group (`PlanRoutes`) | 291.7 / 300 | 291.7 / 300 | 0 |
| all JS | 4887.3 / 5100 | 4922.3 / 5100 | +35.0 |

Eight landing files either way (`index.html` `modulepreload` set unchanged). `PlanRoutes` staying
flat is the counterexample to treating this as another rolldown 1.2.4 → 1.2.6 redistribution of the
route group. The +28.2 KiB in the entry accounts for most of the landing overshoot; react 19.3
ships ViewTransition / Fragment-refs into that graph.

**What did not fail.** One `planner.worker`, no static import cycles, `PlanRoutes` still exactly one
chunk under 300, every unclassified chunk under 260, CSS and precache under their rows, engine
schema-sync tests green on zod 4.6.2.

**What the new headroom is for.** 800 is a round hundred ~83 KiB above the measured 716.8 KiB. The
previous 15 KiB of slack (684.9 → 700) was a peek-over waiting for the next runtime minor; this
raise is so that bump is paid once, with a note, rather than re-opening the row on every
follow-on.

## The Learn content split

`learningRegistry` used to be 540 KiB (~157 KiB gzipped) and `modulepreload`ed on the landing page,
because the home page's "Start here" links and every `LearnLink` call `getArticle()` synchronously — for
a title and a slug-exists check — and each article carried its `blocks[]` body inline. Over half the
landing payload was article prose nothing on that page renders.

Metadata and body are now separate modules:

- [`learn/articleIndex.ts`](../../packages/planner-ui/src/learn/articleIndex.ts) holds every article's
  metadata and is statically imported, so it is what rides the landing path.
- [`learn/content/`](../../packages/planner-ui/src/learn/content) holds only `blocks[]` bodies, reached
  through the per-article `import()` map in
  [`learn/articleBodies.ts`](../../packages/planner-ui/src/learn/articleBodies.ts). A body is fetched
  when its article page renders, and nothing else pulls one.

That took `learningRegistry` from 540 to 124 KiB and the landing critical path from 1012 to 596 KiB. It
costs about 111 more chunks in `dist/` (78 → 189) and the same in the precache (98 → 209 entries), for
+27 KiB of total JS.

The precache still holds the same content, so what an offline visit can do is unchanged — but *installing*
it is now roughly twice as many requests, and a service-worker install is all-or-nothing: one failed
request fails the install, and the worker retries from scratch on the next visit rather than activating
half-populated. That is a slower, flakier first install on a bad connection, not a lost guarantee, and it
is the price of per-article chunks. If it ever shows up as a real install-failure rate, the lever is
grouping bodies (by category, say) to trade some of the on-demand granularity back for fewer files —
**not** dropping Learn text out of the precache, which would trade the product guarantee for a number.

Both rows were tightened to the new measurement in the same change. Putting article prose back into the
index — an eager import from `articleIndex.ts`, or an article body inlined on a metadata entry — is what
the former `learningRegistry` row was intended to catch. PR #886 retired that unmatched row when the metadata moved into the entry; the entry and landing limits now bound it.

## Taking bytes back: six reductions, no cap moved

On 2026-09-28 `main` measured 5,082.8 of 5,100 KiB of JS and 5,230.4 of 5,250 KiB of precache, and the
queued branches would have put both about 75 KiB over. This project fixes an overrun by removing bytes the
browser does not need, never by widening a row, so six reductions landed together instead, each measured
in turn on that `main` (04e71e59) in raw KiB (all JS / precache). None changes a computed figure: the
example library and its scenarios, and the full engine equivalence corpus, produce byte-identical output
before and after.

| # | Change | All JS | Precache |
|---|---|---:|---:|
| R1 | planner-ui's seven in-process worker fallbacks become `typeof Worker === 'undefined' && import.meta.env.DEV`, so production ships the solvers once, in the worker (whose chunk is byte-identical) | −132.9 | −132.9 |
| R2 | "How RetireGolden is tested" gets its counts from `app/vite.config.ts` at build time instead of ~960 test-file paths | −58.8 | −58.8 |
| R3 | six PWA icons listed once in the precache manifest, not twice | 0 | −27.0 |
| R4 | the RMD joint life table ships delta-packed, decoded once at module load | −39.9 | −40.0 |
| R5 | the Learn index drops three editorial fields no page renders (test-only sidecar) | −9.2 | −9.2 |
| R6 | the QCD post-pass reads its one provenance entry directly, so the worker drops the catalog | −8.9 | −8.8 |
| | **together, on 04e71e59** | **−249.6** | **−276.7** |
| | **together, on 4d2d9d67 (with the 2023 life table)**: 5,096.6 → 4,845.6 and 5,244.3 → 4,966.2 | **−251.0** | **−278.1** |

Two guards keep them: the budget fails when any chunk names a `*.test.ts(x)` file
(`chunksNamingTestFiles`) and when the precache manifest lists a URL twice. R1 is the one behaviour
change: a production build running where `Worker` does not exist fails with a plain-words reason
(`packages/planner-ui/src/workers/spawn.ts`) instead of computing on the main thread, and the production
e2e (`app/e2e-dist/`) now runs Monte Carlo, Optimize, the spending solver and relocation compare from
the built `dist/`.

Measured and left alone: terser (+339 KiB), `target: esnext` (no change), lazy-loading the example
builders (moves bytes between chunks), and the second copy of the engine in the worker graph (about
1 MiB), which only an asynchronous projection on the worker would remove. That is an architecture change,
not a size fix.

## Keeping the report model out of `PlanRoutes`

On 2026-09-29 `PlanRoutes` measured 291.2 of 300 KiB, with queued branches adding about 12 KiB. The
retirement-account editor had imported one caution string from `report/reportModel.ts`, and because a
module lands whole in one chunk, that put the entire report model (about 17 KiB) in the chunk every plan
visit loads. The string moved to `planner/professionalConfirmation.ts` (the report-model subpath still
re-exports it), and `PlanRoutes` fell to 274.5 KiB with no row raised.

Minified chunks no longer say which module a byte came from, so the build records it: `chunkModuleMap` in
[`app/vite.config.ts`](../../app/vite.config.ts) writes each app chunk's modules to
`app/node_modules/.vite/chunk-modules.json` (not `dist/`, which is deployed), and
`CHUNK_MODULE_EXCLUSIONS` in [`bundleBudget.mjs`](../../app/scripts/bundleBudget.mjs) fails the budget
when `PlanRoutes` holds `report/reportModel.ts`, whatever chain of imports put it there. It fails closed:
a missing map, a map naming chunks this build did not emit, or a `PlanRoutes` chunk the map does not
describe are all failures.

## Room for part-year state tax: three moves, no cap moved

On 2026-10-08 the planner worker measured 1,146.9 of 1,150 KiB and the engine simulation core
(`useProjection`) 894.9 of 900 KiB, before engine 0.4.3's part-year state tax, which adds code to
both. Decision D-BUNDLE-HEADROOM: move code most visits never run out of a chunk, or pack data
losslessly; never raise a cap. Three changes, measured together on the engine 0.4.2 head (73c43843):

| # | Change | Worker | useProjection | Where the bytes go |
|---|---|---:|---:|---|
| A | three engine modules only the retirement-action editor runs (`actions/retirementActionManualReview.ts`, `actions/retirementActionCandidateIdentityAllocator.ts`, `actions/ownedNonRothIraAnnualFilingSourceResolver.ts`) are marked free of side effects in `app/vite.config.ts` (`engineTreeshake`, both graphs), so they leave the core | 0 | −28.7 | the lazy `RetirementActionsEditor` chunk, +29.4 |
| D1 | the worker loads the Optimize channel (`optimize/runOptimize.ts` and the optimizer behind it) with `import()` on that channel's first request (`workers/dispatch.ts`) | about −58.6 | 0 | a new `runOptimize` chunk of 59.8 the worker loads lazily |
| H | the historical return series ships as `[stocks, bonds, inflation]` rows from 1928, decoded once at load (`montecarlo/historicalReturns.ts`) | about −3.8 | 0 | gone; the app graph's copy, in `sharedPaths`, also falls 3.9 |
| | **measured together** | **1,146.9 → 1,084.4** | **894.9 → 866.2** | |

All JS went from 5,063.1 to 5,055.9 KiB (H, in both graphs) and the precache from 5,183.8 to
5,176.6 KiB. A and D1 move bytes between chunks; they do not remove them. The split between D1 and H in
the worker column was measured with each change alone on 616b75ca; the totals are this build's.

No computed figure moves. A harness ran the built bundles before and after over the 29 example plans:
the worker's Monte Carlo, historical suites, relocation compare and spending solver responses, its
Optimize responses (with the wall-clock `solveMs` left out), and the main thread's `projectPlan` with
and without the annual cash-flow capture all hash identically.

Three guards keep the moves:

- **A.** Each module's top level is declarations only (imports, types, functions and one string
  constant), which is what makes the side-effect-free mark safe. `app/vite.config.ts` throws at config
  load if one of the three paths no longer exists, `CHUNK_MODULE_EXCLUSIONS` fails the budget when
  `useProjection` holds any of them, and `app/scripts/viteChunkModules.test.mjs` holds the two lists
  equal.
- **D1.** The Optimize chunk imports the worker entry back for the engine code they share. That is the
  shape #672 forbids for a *statically* imported chunk, so the worker-graph guard
  (`workerEntryImporters`) now looks only at the entry's static closure: the chunks the entry reaches
  through static imports, transitively. A chunk there that imports the entry is evaluated while the entry
  is still loading, before the entry's body has run, which is the TDZ crash. A chunk reached only through
  `import()` is fetched and evaluated at the dispatch that asks for it, after the entry module has
  finished evaluating, so every binding it imports is initialized. It imports the URL the worker was
  started from (`/assets/planner.worker-<hash>.js`, relative to its own `/assets/` URL), so it binds the
  entry that already ran rather than a second copy. The static-import-cycle check
  (`staticImportCycles`) is unchanged and still clean, and a lazily loaded chunk that a static import also
  reaches is in the closure and still fails.
- **H.** `historicalReturns.packed.test.ts` holds the decoded table deep-equal, key for key and row for
  row, to the 96 objects the module held before the change.

## Dependabot updates #907–#909

A local production build with vite 8.4.2 and rolldown 1.4.0 measured the simulation core at
**899.5 / 900 KiB** and all JavaScript at **5290.2 / 5300 KiB**. Both pass, but the remaining
headroom is small; future changes to these graphs may require reducing shipped bytes. No budget
was changed for this dependency update.

## PR #905: the simulation core moves 900 → 1000 KiB

PR #905 holds the QLAC premium cap to one running total per owner (Treas. Reg.
1.401(a)(9)-6(q)(2)(ii)) and scales a purchased contract's payments to the premium it actually paid.
That code (the per-owner running total, the purchase-funding pass and the payout scale) runs on every
projection, so it lives in the `useProjection` core and cannot be loaded lazily.

**What was measured.** `main` at 09f53bb0 measured the core at **899.5 / 900 KiB** (the section above).
The PR merged with that `main` measures **901.0 KiB** (922,634 bytes; all JS 5293.2 / 5300 KiB): it
adds 1.5 KiB to a row that had 0.5 KiB left, leaving the core 1.0 KiB over.

**What was tried first**, in the order "When the budget fails" lists:

- *Split.* No module in the core is code only some readers run; all of them, `compare.ts`'s
  `summarizeProjection` included, run on every projection.
- *Move the funding pass into `annualProjectionKernels`.* Rejected: the group carries its dependency
  graph with it (the Plan model and account eligibility), which put both kernel chunks over their
  260 KiB row (296.3 and 279.4 KiB) and the landing critical path at 795.6 / 800, while moving bytes
  rather than removing them.
- *Duplicate.* The build's chunk module map shows no module in two app-graph chunks.

**The raise.** Nathan approved raising the simulation core row to **1000 KiB** on 2026-12-18. No
other row moved. The raise pays for this PR and gives the core room for ordinary engine work again;
growth there still has to be justified against 1000.
