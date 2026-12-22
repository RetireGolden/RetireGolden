/**
 * Form chrome pins for Design QA #911 (Household), #912 (Accounts brokerage
 * card) and #913 (Spending phases). jsdom computes no layout, so these pin the
 * rules and the markup that decide the geometry; app/e2e/form-chrome.spec.ts
 * measures the same screens in Chromium.
 *
 * Measured in headless Chromium before the change (1920 and 1180 wide): the ⓘ
 * centre sat 3.3px below its label's text line and its bottom edge 1.4px
 * inside the control's top border; a field's label-to-control distance was
 * 2.4px (DESIGN.md: 0.35rem); the first phase card started 0px under the
 * Phases follow select, and its border 17px left of the section heading;
 * Calculate rendered 29px tall beside a 37px input that it squeezed
 * to 109–134px against 200–225px siblings.
 */

import { describe, expect, it } from 'vitest'

// @ts-expect-error -- node builtins in a node-env test; the app tsconfig omits node types
import { readFileSync } from 'node:fs'
// @ts-expect-error -- node builtins in a node-env test; the app tsconfig omits node types
import { fileURLToPath } from 'node:url'

function sheet(rel: string): string {
  return readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')
}

const css: string = sheet('./planner.css')
const indexCss: string = sheet('../index.css')

/** Body of the first rule whose selector list is exactly `selector` (whitespace-bounded, followed by `{`). */
function rule(selector: string, source = css): string {
  let from = 0
  while (from < source.length) {
    const at = source.indexOf(selector, from)
    if (at < 0) break
    from = at + selector.length
    let after = from
    while (after < source.length && /\s/.test(source[after]!)) after++
    if (source[after] !== '{') continue
    let before = at - 1
    while (before >= 0 && /\s/.test(source[before]!)) before--
    const boundary =
      before < 0 || source[before] === '}' || source[before] === '{' || source.slice(before - 1, before + 1) === '*/'
    if (!boundary) continue
    const open = source.indexOf('{', at)
    let depth = 1
    let i = open + 1
    while (depth > 0 && i < source.length) {
      if (source[i] === '{') depth++
      if (source[i] === '}') depth--
      i++
    }
    return source.slice(open + 1, i - 1)
  }
  throw new Error(`rule not found: ${selector}`)
}

/** Text of the `@supports` block that opens with `head`. */
function block(head: string, source = css): string {
  const at = source.indexOf(head)
  expect(at, `block ${head}`).toBeGreaterThanOrEqual(0)
  const open = source.indexOf('{', at)
  let depth = 1
  let i = open + 1
  while (depth > 0 && i < source.length) {
    if (source[i] === '{') depth++
    if (source[i] === '}') depth--
    i++
  }
  return source.slice(open + 1, i - 1)
}

describe('ⓘ on the label line, with a gap above the control (#911, #912, #913)', () => {
  it('centres the help button on the label text instead of dropping it below the baseline', () => {
    const tip = rule('.field-label-row > .help-tip')
    expect(tip).toMatch(/vertical-align:\s*middle/)
    expect(tip).not.toMatch(/-0\.15em/)
  })

  it("gives the label row the label's own size and a tight leading, so a wrapped label reads as one caption", () => {
    const row = rule('.field-label-row')
    expect(row).toMatch(/display:\s*block/)
    // The label's size (.field-label is 0.85rem), so the row's strut is not the body's 1rem / 1.5.
    expect(rule('.field-label')).toMatch(/font-size:\s*0\.85rem/)
    expect(row).toMatch(/font-size:\s*0\.85rem/)
    expect(row).toMatch(/line-height:\s*1\.3\b/)
  })

  it('pulls no control up into its label track: the field gap is the visible gap', () => {
    // The subgrid uses the field's own gap (.field, 0.35rem). Any negative
    // top margin on a form-grid control overlaps the label row by the excess.
    expect(rule('.field', indexCss)).toMatch(/gap:\s*0\.35rem/)
    const subgrid = css.slice(css.indexOf('@supports (grid-template-rows: subgrid)'))
    expect(subgrid).not.toMatch(/margin-top:\s*-/)
    // A compound field matches it, so its label sits where its neighbours' do.
    expect(rule('.field-with-action')).toMatch(/row-gap:\s*0\.35rem/)
  })
})

describe('Accounts brokerage card (#912)', () => {
  it('a checkbox fills a control-height cell, so its offset under the label never depends on its row-mates', () => {
    const box = rule(".form-grid > .field--checkbox > input[type='checkbox']", block("@supports (grid-template-rows: subgrid) {\n  .form-grid > .field--checkbox"))
    expect(box).toMatch(/align-self:\s*center/)
    expect(box).toMatch(/margin-block:\s*calc\(\(var\(--control-height\) - var\(--control-check-size\)\) \/ 2\)/)
  })

  it('a wide compound field puts its control on exactly one grid track and its action on the next', () => {
    const at = css.indexOf('@supports (grid-template-columns: subgrid)')
    const supports = block('@supports (grid-template-columns: subgrid)')
    expect(at).toBeGreaterThan(0)
    const media = block('@media (min-width: 641px)', supports)
    const wide = rule('.form-grid > .field-with-action--wide:has(> button)', media)
    expect(wide).toMatch(/grid-template-columns:\s*subgrid/)
    // Its own 0.5rem gap would split the grid's gutter and widen the input past its siblings.
    expect(wide).toMatch(/column-gap:\s*inherit/)
    expect(rule('.form-grid > .field-with-action--wide > button', media)).toMatch(/justify-self:\s*start/)
    // Phones keep the 1fr/auto split: the field collapses to the full row there.
    expect(rule('.field-with-action')).toMatch(/grid-template-columns:\s*1fr auto/)
  })

  it('an action beside a control is the standard button at the control height', () => {
    expect(rule('.field-with-action > button,\n.field-with-action-actions > button')).toMatch(
      /min-height:\s*var\(--control-height\)/,
    )
    // The 1px bottom nudge only made sense for a shorter button.
    expect(rule('.field-with-action > .field-with-action-actions,\n.field-with-action > button')).not.toMatch(/margin-bottom/)
    // Still the standard small secondary button, not a restyled control.
    expect(sheet('./sections/AccountEditorSharedFields.tsx')).toContain(
      '<button type="button" className="btn btn-secondary btn-small" onClick={onEstimate}>\n            Calculate',
    )
  })

  it('on touch, an action keeps the control height and gets its 44px target from a hit strip (review r1-2)', () => {
    const at = css.indexOf('@media (pointer: coarse) {\n  .field-with-action > button,')
    expect(at).toBeGreaterThan(0)
    const touch = block('@media (pointer: coarse) {\n  .field-with-action > button,')
    const button = rule('.field-with-action > button,\n  .field-with-action-actions > button', touch)
    expect(button).toMatch(/padding-top:\s*0/)
    expect(button).toMatch(/padding-bottom:\s*0/)
    expect(button).toMatch(/position:\s*relative/)
    const strip = rule('.field-with-action > button::after,\n  .field-with-action-actions > button::after', touch)
    expect(strip).toMatch(/height:\s*2\.75rem/)
    // The coarse .btn-small padding it overrides is still there for every other small button.
    expect(css).toMatch(/\.btn-small \{\s*padding-top:\s*0\.68rem/)
  })

  it('a $ prefix and a % suffix share one affix width', () => {
    const affix = rule('.input-affix > span')
    expect(affix).toMatch(/min-width:\s*2rem/)
    expect(affix).toMatch(/justify-content:\s*center/)
  })

  it('the card asks for the wide layouts, keeping the full contribution-schedule label on one line', () => {
    const shared = sheet('./sections/AccountEditorSharedFields.tsx')
    expect(shared).toContain('<div className="field-with-action field-with-action--wide">\n          <PercentField\n            label="Expected return"')
    expect(shared).toMatch(/<SelectField\s*\n(?:\s*\/\/[^\n]*\n)*\s*wide\s*\n\s*label="Estate beneficiary"/)
    // The label text is unchanged; the field takes two columns instead.
    expect(shared).toMatch(/<CheckboxField\s*\n(?:\s*\/\/[^\n]*\n)*\s*wide\s*\n\s*label="Schedule contributions over time"/)
  })
})

describe('Household (#911)', () => {
  it('Qualifying surviving spouse spans two columns so it stays on one line', () => {
    const household = sheet('./sections/HouseholdSection.tsx')
    expect(household).toMatch(/wide\s*\n\s*label="Qualifying surviving spouse"/)
    const fields = sheet('./fields.tsx')
    expect(fields).toContain("<div className={wide ? 'field field--checkbox field--wide' : 'field field--checkbox'}>")
    expect(rule('.form-grid > .field--wide')).toMatch(/grid-column:\s*span 2/)
  })
})

describe('Spending phases (#913)', () => {
  it('in-column rows keep their own box inside the card, so their edges share the section column', () => {
    expect(rule('.card > .item-row.item-row--in-column')).toMatch(/margin-inline:\s*0\b/)
    // Declared after the card-level pull it overrides.
    expect(css.indexOf('.card > .item-row.item-row--in-column {')).toBeGreaterThan(css.indexOf('.card > .item-row {'))
    // The D9 pull stays the default for every other card-level row.
    expect(rule('.card > .item-row')).toMatch(/margin-inline:\s*calc\(-1rem - 1px\)/)
  })

  it('an in-column row directly under a form grid starts one grid gap below it, and no other row moves', () => {
    expect(rule(':where(.form-grid) + .item-row--in-column')).toMatch(/margin-top:\s*0\.8rem/)
    expect(rule('.form-grid')).toMatch(/gap:\s*0\.8rem 1\.1rem/)
    // Not app-wide: Strategy's manual conversion rows, for one, sit under a grid too (review r1-5).
    expect(css).not.toMatch(/:where\(\.form-grid\) \+ \.item-row\s*\{/)
    expect(css).not.toMatch(/\.form-grid \+ \.item-row\s*\{/)
  })

  it("an in-column row's grid may shrink its minimum track to the row (enlarged text on a phone, review r1-1)", () => {
    const grid = rule('.item-row--in-column > .form-grid')
    expect(grid).toMatch(/grid-template-columns:\s*repeat\(auto-fill, minmax\(min\(11\.5rem, 100%\), 1fr\)\)/)
    // Same track whenever 11.5rem fits: the shared rule is unchanged.
    expect(rule('.form-grid')).toMatch(/grid-template-columns:\s*repeat\(auto-fill, minmax\(11\.5rem, 1fr\)\)/)
  })

  it('phase and goal rows on the Spending card use the in-column row', () => {
    const spending = sheet('./sections/SpendingSection.tsx')
    expect(spending).toContain('<div className="item-row item-row--in-column" key={i}>\n            <div className="item-row-head">\n              <span className="item-row-title"><TypeChip>Phase</TypeChip>')
    expect(spending).toContain('<div className="item-row item-row--in-column" key={g.id}>')
  })
})
