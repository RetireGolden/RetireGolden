/**
 * Stylesheet and source pins for the product decisions Nathan answered on #495
 * on 2026-09-02 (#465, #486, #495, #500, #502, #508, #524, #545, #548, #550,
 * #553, #572).
 *
 * jsdom computes no layout, so what a chrome pin can hold is the rule that
 * decides the geometry. The measurements behind the grid rules were taken
 * in a real browser on /plan/:id/spending, /assumptions and /accounts, and are
 * recorded above the pin. The behaviour halves live in warnings.test.ts (the
 * bands), designQa.decisions.markup.test.tsx (what renders), and
 * packages/engine/src/model/plan.conversionWindow.test.ts (the engine rules).
 */
import { describe, expect, it } from 'vitest'

// @ts-expect-error -- node builtins in a node-env test; the app tsconfig omits node types
import { readFileSync } from 'node:fs'
// @ts-expect-error -- node builtins in a node-env test; the app tsconfig omits node types
import { fileURLToPath } from 'node:url'

/** A source with LF line endings whatever the checkout wrote, so multi-line pins hold on Windows too. */
function sheet(rel: string): string {
  return readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')
}

const css: string = sheet('./planner.css')

/** The body of the rule whose selector list is exactly `selector`. */
function rule(selector: string, source = css): string {
  const at = source.indexOf(`${selector} {`)
  expect(at, `rule not found: ${selector}`).toBeGreaterThanOrEqual(0)
  const open = source.indexOf('{', at)
  return source.slice(open + 1, source.indexOf('}', open))
}

describe('D9 (#465): one column rhythm for every form grid', () => {
  // Measured on /plan/example:example-couple/spending and /accounts in
  // Chromium. Before: the same field was 215.94px at the top of the card and
  // 204.6px inside an item row at 1024, 211.94px vs 200.6px at 768 — the item
  // row's 1rem inset, spent by a flexible track. After: every `.form-grid` on
  // the page reports left=285 w=683 cols=215.938px at 1024, left=41 w=671
  // cols=211.938px at 768, and left=41 w=293 single column at 375 with no
  // horizontal overflow. One width AND one left edge, top-level and item row.
  it('keeps flexible tracks, so a full-row child still reaches both edges', () => {
    const body = rule('.form-grid')
    expect(body).toMatch(/grid-template-columns:\s*repeat\(auto-fill, minmax\(11\.5rem, 1fr\)\)/)
    expect(body).toMatch(/gap:\s*0\.8rem 1\.1rem/)
    // A fixed track shares its width too, but leaves the row's remainder
    // outside the grid box, so a `grid-column: 1 / -1` panel stops at the last
    // track instead of the row's edge — app/e2e/accounts-layout.spec.ts caught
    // exactly that (panel right 1090.78 against a required 1199).
    expect(body).not.toMatch(/--form-col/)
    expect(css).not.toMatch(/repeat\(auto-fill, var\(--form-col\)\)/)
  })

  it('a card-level item row adds no inset, so its grid is as wide as the card’s own', () => {
    // The pull is exactly what the row adds back: 1rem of padding + 1px border.
    const body = rule('.item-row')
    expect(body).toMatch(/padding:\s*0\.9rem 1rem/)
    expect(body).toMatch(/border:\s*1px solid var\(--border\)/)
    // …and it belongs to the card-level row ONLY, never to `.item-row` at large.
    expect(body).not.toMatch(/margin-inline/)
    expect(rule('.card > .item-row')).toMatch(/margin-inline:\s*calc\(-1rem - 1px\)/)
  })

  // Review r4-1. An item row can sit inside another one, and an unscoped pull
  // applied to those too — cancelling an inset the inner row never added, and
  // landing its border exactly on its container's. Measured in Chromium on
  // /plan/:id/accounts at 1024 by probing a row into a well inside an account
  // row: unscoped it came back 285..968 against a well of 285..968 (both
  // borders on one line); scoped to `.card >` it comes back 302..951 inside
  // that same well — its own inset kept, nothing past the well or the card.
  // Sweeping every card on Household, Income, Assumptions and Accounts, the
  // worst overhang past a card edge is 0px.
  it('a nested item row keeps its own box: the pull cannot double-apply', () => {
    // A descendant combinator here would reach a row inside a row; the child
    // combinator is what makes the rule un-nestable.
    expect(css).toMatch(/\n\.card > \.item-row \{/)
    expect(css).not.toMatch(/\n\.item-row \{[^}]*margin-inline/)
    expect(css).not.toMatch(/\n\.card \.item-row \{/)
    // The nested case is real, not hypothetical: the Strategy eligibility card
    // puts an activity row inside a well inside an IRA row.
    const editor = sheet('./sections/RetirementActionEligibilityFactsEditor.tsx')
    const outerRow = editor.indexOf('<div className="item-row" data-eligibility-ira=')
    const well = editor.indexOf('<div className="nested-form-section field-span-full">')
    const innerRow = editor.indexOf('<div className="item-row" data-eligibility-activity=')
    expect(outerRow).toBeGreaterThanOrEqual(0)
    expect(well).toBeGreaterThan(outerRow)
    expect(innerRow).toBeGreaterThan(well)
  })

  // A well is still a bounded container and still insets what it holds by its
  // own padding (#521), so a grid inside one resolves narrower than the card's
  // — 649px against 683px at 1024 on Accounts. What it no longer does is set a
  // different track FUNCTION, which is what made a form read as three grids.
  it('a nested well no longer overrides the shared track function', () => {
    expect(css).not.toMatch(/repeat\(auto-fit, minmax\(11\.5rem, 1fr\)\)/)
    // The two marker classes carried nothing but that override, so they are
    // gone from the markup rather than left dangling with no rule behind them.
    expect(css).not.toContain('nested-control-grid')
    expect(css).not.toContain('nested-phase-grid')
    for (const file of ['AllocationPanel', 'AssumptionsSection', 'RetirementAccountEditors', 'AccountEditorSharedFields']) {
      const source = sheet(`./sections/${file}.tsx`)
      expect(source, file).not.toContain('nested-control-grid')
      expect(source, file).not.toContain('nested-phase-grid')
    }
  })
})

describe('D1, D2, D3, D7, D4 (#495): the soft warning is a note, never a fault', () => {
  it('reads in the warn token in the callout treatment, one step down from the error', () => {
    const body = rule('.field-warning')
    expect(body).toMatch(/border:\s*1px solid color-mix\(in srgb, var\(--warn\)/)
    expect(body).toMatch(/background:\s*color-mix\(in srgb, var\(--warn\)/)
    // Not the danger token: the plan holds the value.
    expect(body).not.toMatch(/var\(--bad\)/)
    // Never a colored side-stripe (DESIGN.md, Callouts).
    expect(body).not.toMatch(/border-left:/)
    // Both themes define --warn, so the rule needs no theme branch of its own.
    const index = sheet('../index.css')
    expect(index.match(/--warn:/g)?.length ?? 0).toBeGreaterThanOrEqual(2)
  })

  it('the field renders it as a status, and the control never goes aria-invalid for it', () => {
    const fields = sheet('./fields.tsx')
    expect(fields).toContain("import { warningContextFor, warningFor, type WarningContext } from './warnings'")
    expect(fields).toContain('const warning = warningFor(path, value, warningContext)')
    expect(fields).toMatch(/\{!error && !note && warning \? \(/)
    expect(fields).toMatch(/className="field-warning" id=\{`\$\{id\}-warning`\} role="status"/)
    // aria-invalid is set from `error` alone; the warning only describes.
    expect(fields).not.toMatch(/aria-invalid=\{[^}]*warning/)
    expect(fields).toMatch(/error \? `\$\{id\}-error` : notKept \? `\$\{id\}-note` : warning && `\$\{id\}-warning`/)
    expect(fields).toMatch(/error \? `\$\{id\}-error` : adjustedNote \? `\$\{id\}-note` : warning && `\$\{id\}-warning`/)
  })

  // Measured at 1024 on /plan/:id/assumptions with an inflation warning showing.
  // Before: the warning's field laid out as a block spanning both tracks, which
  // inflated the row's label track and left its label at 578px while its two
  // row-mates sat at 623px, controls 606 vs 644. After: 578/599 on all three,
  // and the warning stays inside the field's box (bottom 683 on all three).
  it('a field showing a message subgrids the same two tracks as its neighbours', () => {
    const supports = css.slice(css.indexOf('@supports (grid-template-rows: subgrid)'))
    expect(supports.length).toBeGreaterThan(0)
    const messaged = ".form-grid > .field:not([role='group']):not(.field-span-full):has(> :nth-child(3)):not(:has(> :nth-child(4)))"
    expect(rule(messaged, supports)).toMatch(/display:\s*grid/)
    expect(rule(messaged, supports)).toMatch(/grid-template-rows:\s*subgrid/)
    expect(rule(`${messaged} > :first-child`, supports)).toMatch(/align-self:\s*end/)
    // No pull into the label track: the subgrid's own 0.35rem gap is the
    // label-to-control distance, the same as its two-child neighbours (#911).
    expect(supports).not.toMatch(/margin-top:\s*-0\.45rem/)
    // The hand-built full-row schedule block stacks rows, not a label and a
    // control, so it must stay out of the subgrid (#489's focusable block).
    expect(messaged).toContain(":not([role='group'])")
    expect(messaged).toContain(':not(.field-span-full)')
  })

  it('the thresholds carry the decision they came from, so a later edit has to say why', () => {
    const warnings = sheet('./warnings.ts')
    expect(warnings).toContain('#495')
    expect(warnings).toContain('D1, D2, D3, D7')
    expect(warnings).toContain('ratePct: 30')
    expect(warnings).toContain('growthPctMax: 50')
    expect(warnings).toContain('sharePctMax: 100')
    expect(warnings).toContain('amountDollars: 100_000_000')
    expect(warnings).toContain('deductionDollars: 1_000_000')
  })
})

describe('D6 (#508): the bracket target is a list of published rates', () => {
  it('the strategy card offers the pack rates rather than a free number box', () => {
    const strategy = sheet('./sections/StrategySection.tsx')
    expect(strategy).toContain("import { bracketOptions } from '../bracketOptions'")
    expect(strategy).toContain('options={bracketOptions(rc.startYear, rc.targetValue)}')
    expect(strategy).toContain('path="strategies.rothConversion.targetValue"')
    // The rates are read from the pack, never written down in the app.
    const options = sheet('./bracketOptions.ts')
    expect(options).toContain("import { packForYear } from '@retiregolden/engine/params'")
    expect(options).not.toMatch(/\b(10|12|22|24|32|35|37)\s*,\s*(10|12|22|24|32|35|37)\b/)
  })
})

describe('D8 (#486): neither guaranteed-income card carries an estate beneficiary', () => {
  it('the shared control stands down for a pension and an annuity, with a note in its place', () => {
    const shared = sheet('./sections/AccountEditorSharedFields.tsx')
    expect(shared).toContain("if (account.type === 'debt' || account.type === 'property') return null")
    expect(shared).toContain("if (account.type === 'pension' || account.type === 'annuity') {")
    expect(shared).toContain('Guaranteed income does not pass to the estate.')
  })
})
