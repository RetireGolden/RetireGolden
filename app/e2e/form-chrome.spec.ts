import { expect, type Locator, type Page, test } from '@playwright/test'

import { openExamplePlan } from './helpers'

/**
 * Planner form chrome measured in Chromium (Design QA #911, #912, #913). The
 * sheet-level pins live in planner-ui's designQa.formChrome.test.ts; this spec
 * checks the geometry those rules are for and pins exact literal field-label
 * lookup with isolated DOM tests. Before the fix, at 1280 wide: the
 * ⓘ centre sat ~3px under its label line and its bottom edge inside the
 * control's top border, the first phase card touched the Phases follow select
 * and outdented 17px past the section heading, and Calculate was 29px tall
 * beside a 37px input that it squeezed narrower than its sibling fields.
 */

async function openSection(page: Page, example: string, section: string) {
  await openExamplePlan(page, example)
  await page.getByRole('link', { name: section, exact: true }).first().click()
  await expect(page.getByRole('heading', { name: section, exact: true })).toBeVisible()
}

function field(scope: Locator, label: string) {
  // XPath string-value includes nested caption text. Encode apostrophes as
  // separate literals so every label character remains data in the selector.
  const parts = label.split("'").map((part) => `'${part}'`)
  // XPath 1.0 concat requires at least two arguments; one literal stands alone.
  const literal = parts.length === 1 ? parts[0] : `concat(${parts.join(`, "'", `)})`
  const caption = scope
    .page()
    .locator('label.field-label, span.field-label')
    .locator(`xpath=self::*[string(.) = ${literal}]`)
  return scope
    .locator('.field')
    .filter({ has: caption })
    .first()
}

test.describe('Form-chrome field lookup', () => {
  for (const tag of ['label', 'span']) {
    test(`matches ${tag} labels exactly within the requested scope`, async ({ page }) => {
      await page.setContent(`
        <div class="field" id="outside"><${tag} class="field-label">Age</${tag}></div>
        <section>
          <div class="field"><${tag} class="field-label">Age at retirement</${tag}></div>
          <div class="field"><${tag} class="field-label">Retirement Age</${tag}></div>
          <div class="field"><${tag} class="field-label">age</${tag}></div>
          <div class="field"><p>Age</p></div>
          <div class="field" id="exact"><${tag} class="field-label">Age</${tag}><p>Help text</p></div>
          <div class="field" id="second"><${tag} class="field-label">Age</${tag}></div>
          <div class="field" id="nested"><${tag} class="field-label">State <em>(starting residence)</em></${tag}></div>
          <div class="field"><${tag} class="field-label"><em>Wrapped</em> extra</${tag}></div>
          <div class="field" id="wrapped"><${tag} class="field-label"><em>Wrapped</em></${tag}></div>
        </section>
      `)
      const scope = page.locator('section')
      await expect(field(scope, 'Age')).toHaveAttribute('id', 'exact')
      await expect(field(scope, 'State (starting residence)')).toHaveAttribute('id', 'nested')
      await expect(field(scope, 'Wrapped')).toHaveAttribute('id', 'wrapped')
      await expect(field(scope, 'Retirement')).toHaveCount(0)
      await expect(field(scope, 'AGE')).toHaveCount(0)
    })

    test(`preserves whitespace literally in ${tag} labels`, async ({ page }) => {
      await page.setContent(`
        <section>
          <div class="field" id="padded"><${tag} class="field-label"> Age </${tag}></div>
          <div class="field" id="doubled"><${tag} class="field-label">Retirement  Age</${tag}></div>
          <div class="field" id="nbsp"><${tag} class="field-label">Retirement&nbsp;Age</${tag}></div>
        </section>
      `)
      const scope = page.locator('section')
      await expect(field(scope, 'Age')).toHaveCount(0)
      await expect(field(scope, 'Retirement Age')).toHaveCount(0)
      await expect(field(scope, ' Age ')).toHaveAttribute('id', 'padded')
      await expect(field(scope, 'Retirement  Age')).toHaveAttribute('id', 'doubled')
      await expect(field(scope, 'Retirement\u00a0Age')).toHaveAttribute('id', 'nbsp')
    })

    test(`matches regex metacharacters literally in ${tag} labels`, async ({ page }) => {
      await page.setContent(`
        <section>
          <div class="field"><${tag} class="field-label">Rate x (annual) $ %</${tag}></div>
          <div class="field"><${tag} class="field-label">Rate . (annual) $ % extra</${tag}></div>
          <div class="field" id="literal"><${tag} class="field-label">Rate . (annual) $ %</${tag}></div>
          <div class="field" id="operators"><${tag} class="field-label">Value [USD] + bonus? ^start$ {1} | a\\b *</${tag}></div>
          <div class="field" id="quotes"><${tag} class="field-label">Owner's "share"</${tag}></div>
          <div class="field" id="selector-text"><${tag} class="field-label">' or "1"="1</${tag}></div>
        </section>
      `)
      const scope = page.locator('section')
      await expect(field(scope, 'Rate . (annual) $ %')).toHaveAttribute('id', 'literal')
      await expect(field(scope, 'Value [USD] + bonus? ^start$ {1} | a\\b *')).toHaveAttribute('id', 'operators')
      await expect(field(scope, `Owner's "share"`)).toHaveAttribute('id', 'quotes')
      await expect(field(scope, `' or "1"="1`)).toHaveAttribute('id', 'selector-text')
      await expect(field(scope, 'Rate . (annual)')).toHaveCount(0)
    })
  }
})

type Geometry = {
  tipCentre: number
  lineCentre: number
  tipBottom: number
  controlTop: number
  controlHeight: number
  controlWidth: number
  labelLines: number
}

async function geometry(f: Locator): Promise<Geometry> {
  await expect(f).toBeVisible()
  return f.evaluate((el) => {
    const label = el.querySelector('.field-label')!
    const rects = label.getClientRects()
    const last = rects[rects.length - 1]!
    const tip = el.querySelector('.field-label-row > .help-tip > button')!.getBoundingClientRect()
    const control = el.querySelector('.input-affix, select, input')!.getBoundingClientRect()
    return {
      tipCentre: tip.top + tip.height / 2,
      lineCentre: (last.top + last.bottom) / 2,
      tipBottom: tip.bottom,
      controlTop: control.top,
      controlHeight: control.height,
      controlWidth: control.width,
      labelLines: new Set(Array.from({ length: rects.length }, (_, i) => Math.round(rects[i]!.top))).size,
    }
  })
}

function expectTipOnLabelLine(g: Geometry) {
  expect(Math.abs(g.tipCentre - g.lineCentre)).toBeLessThanOrEqual(1.5)
  // A clear gap above the control (DESIGN.md: labels stack 0.35rem above).
  expect(g.controlTop - g.tipBottom).toBeGreaterThanOrEqual(4)
}

test.describe('Planner form chrome', () => {
  test('Household: ⓘ on the label line, one-line Qualifying surviving spouse, one control edge (#911)', async ({ page }) => {
    await openSection(page, 'Example couple', 'Household')
    const card = page.locator('.card').first()
    const filing = await geometry(field(card, 'Filing status'))
    const qss = await geometry(field(card, 'Qualifying surviving spouse'))
    const state = await geometry(field(card, 'State (starting residence)'))

    for (const g of [filing, qss, state]) expectTipOnLabelLine(g)
    expect(qss.labelLines).toBe(1)
    expect(Math.abs(filing.controlTop - state.controlTop)).toBeLessThanOrEqual(0.5)
    // The checkbox sits centred on the selects' line.
    const selectCentre = filing.controlTop + filing.controlHeight / 2
    expect(Math.abs(qss.controlTop + qss.controlHeight / 2 - selectCentre)).toBeLessThanOrEqual(1)
  })

  test('Spending: phase cards sit in the section column with a gap under Phases follow (#913)', async ({ page }) => {
    await openSection(page, 'Example couple', 'Spending')
    const heading = page.getByRole('heading', { name: 'Retirement phases' })
    const card = page.locator('.card').filter({ has: heading })
    const follows = field(card, 'Phases follow')
    expectTipOnLabelLine(await geometry(follows))

    const headingBox = (await heading.boundingBox())!
    const grid = (await follows.locator('xpath=..').boundingBox())!
    const select = (await follows.locator('select').boundingBox())!
    const phases = card.locator(':scope > .item-row').filter({ hasText: 'Multiplier' })
    expect(await phases.count()).toBeGreaterThan(0)
    const first = (await phases.first().boundingBox())!

    expect(Math.abs(first.x - headingBox.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(first.x + first.width - (grid.x + grid.width))).toBeLessThanOrEqual(1)
    expect(first.y - (select.y + select.height)).toBeGreaterThanOrEqual(8)
    expectTipOnLabelLine(await geometry(field(phases.first(), 'From age')))
    expectTipOnLabelLine(await geometry(field(phases.first(), 'Multiplier')))
  })

  test('Accounts: brokerage controls share widths, heights, and offsets; nothing truncates (#912)', async ({ page }) => {
    await openSection(page, 'Aggressive saver to early retirement', 'Accounts')
    const row = page.getByTestId('account-row').filter({ hasText: 'Taxable Brokerage' })

    const interest = await geometry(field(row, 'Interest yield'))
    const expected = await geometry(field(row, 'Expected return'))
    expectTipOnLabelLine(interest)
    expectTipOnLabelLine(expected)
    // Calculate no longer squeezes the input: it is as wide as a sibling field's control.
    expect(Math.abs(expected.controlWidth - interest.controlWidth)).toBeLessThanOrEqual(1)

    const calculate = row.getByRole('button', { name: 'Calculate' })
    const button = (await calculate.boundingBox())!
    expect(Math.abs(button.height - expected.controlHeight)).toBeLessThanOrEqual(1)
    expect(Math.abs(button.y - expected.controlTop)).toBeLessThanOrEqual(1)
    const [buttonFont, inputFont] = await Promise.all([
      calculate.evaluate((el) => el.ownerDocument.defaultView!.getComputedStyle(el).fontFamily),
      field(row, 'Expected return')
        .locator('input')
        .evaluate((el) => el.ownerDocument.defaultView!.getComputedStyle(el).fontFamily),
    ])
    expect(buttonFont).toBe(inputFont)

    // The $ prefix and the % suffix are one width.
    const prefix = (await field(row, 'Cost basis').locator('.input-affix > span').boundingBox())!
    const suffix = (await field(row, 'Interest yield').locator('.input-affix > span').boundingBox())!
    expect(Math.abs(prefix.width - suffix.width)).toBeLessThanOrEqual(0.5)

    // A checkbox sits at one offset under its label whatever shares its row.
    const offsets = await Promise.all(
      ['Reinvest yield', 'Model asset classes', 'Schedule contributions over time'].map((label) =>
        field(row, label).evaluate((el) => {
          const labelRow = el.querySelector('.field-label-row')!.getBoundingClientRect()
          const box = el.querySelector("input[type='checkbox']")!.getBoundingClientRect()
          return { offset: box.top - labelRow.bottom, lines: el.querySelector('.field-label')!.getClientRects().length }
        }),
      ),
    )
    for (const o of offsets) {
      expect(o.lines).toBe(1)
      expect(Math.abs(o.offset - offsets[0]!.offset)).toBeLessThanOrEqual(0.5)
    }

    const beneficiary = field(row, 'Estate beneficiary').locator('select')
    await expect(beneficiary).toHaveValue('')
    // A closed select never reports overflow through scrollWidth, so compare
    // the selected label's own width with the room inside the chevron gutter.
    const fit = await beneficiary.evaluate((el) => {
      const select = el as typeof el & { selectedIndex: number; options: ArrayLike<{ text: string }> }
      const style = el.ownerDocument.defaultView!.getComputedStyle(el)
      const probe = el.ownerDocument.createElement('span')
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${style.font};letter-spacing:${style.letterSpacing}`
      probe.textContent = select.options[select.selectedIndex]!.text
      el.ownerDocument.body.appendChild(probe)
      const text = probe.getBoundingClientRect().width
      probe.remove()
      const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      return { text, room }
    })
    expect(fit.text).toBeLessThanOrEqual(fit.room)
  })

  test.describe('on touch', () => {
    test.use({ hasTouch: true })

    test('Accounts: Calculate keeps the control height, so checkbox offsets match across rows (#912)', async ({ page }) => {
      await openSection(page, 'Aggressive saver to early retirement', 'Accounts')
      expect(await page.evaluate('matchMedia("(pointer: coarse)").matches')).toBe(true)
      const row = page.getByTestId('account-row').filter({ hasText: 'Taxable Brokerage' })
      const expected = await geometry(field(row, 'Expected return'))
      const button = (await row.getByRole('button', { name: 'Calculate' }).boundingBox())!
      expect(Math.abs(button.height - expected.controlHeight)).toBeLessThanOrEqual(1)
      const offsets = await Promise.all(
        ['Reinvest yield', 'Model asset classes', 'Schedule contributions over time'].map((label) =>
          field(row, label).evaluate((el) => {
            const labelRow = el.querySelector('.field-label-row')!.getBoundingClientRect()
            return el.querySelector("input[type='checkbox']")!.getBoundingClientRect().top - labelRow.bottom
          }),
        ),
      )
      for (const o of offsets) expect(Math.abs(o - offsets[0]!)).toBeLessThanOrEqual(0.5)
    })
  })

  test.describe('on a phone with enlarged text', () => {
    test.use({ viewport: { width: 375, height: 812 } })

    test('Spending: in-column phase rows hold their fields inside their borders', async ({ page }) => {
      await openSection(page, 'Example couple', 'Spending')
      // A 22px default font, as a browser text-size setting would give.
      await page.addStyleTag({ content: 'html { font-size: 137.5% !important; }' })
      const card = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Retirement phases' }) })
      const phases = card.locator(':scope > .item-row').filter({ hasText: 'Multiplier' })
      expect(await phases.count()).toBeGreaterThan(0)
      const overflow = await phases.first().evaluate((el) => {
        const rowBox = el.getBoundingClientRect()
        let worst = 0
        const controls = el.querySelectorAll('.field input, .field select, .input-affix')
        for (let i = 0; i < controls.length; i++) {
          worst = Math.max(worst, controls[i]!.getBoundingClientRect().right - rowBox.right)
        }
        return worst
      })
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
