import { expect, type Page, test } from '@playwright/test'

/**
 * Pins visible header-brand rendering and icon decoding under service-worker
 * control after saving an example, navigating, and reloading offline. This
 * belongs in e2e-dist because the worker is generated only by the build.
 * The 512 intrinsic-width pin comes from app/public/favicon.svg, the image
 * used by .brand-mark; update it if that asset's dimensions change.
 * Issue #875 remains unreproduced, including on its reported bundle rebuild.
 * MIME assertions here exercise vite preview, not SWA's deployed headers or
 * MIME configuration; a green run does not establish deployed-host behavior.
 */
async function expectBrandMark(page: Page) {
  const mark = page.locator('.brand-mark')
  await expect(mark).toBeVisible({ timeout: 30_000 })
  await expect.poll(
    () => page.evaluate(`document.querySelector('.brand-mark').naturalWidth`),
    { timeout: 30_000 },
  ).toBe(512)
  const bounds = await mark.boundingBox()
  expect(bounds).not.toBeNull()
  expect(bounds!.width).toBeGreaterThan(0)
  expect(bounds!.height).toBeGreaterThan(0)
}

test.use({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 1, colorScheme: 'dark' })

test('static icons render under service-worker control after saving an example', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  // Browser-only code stays in strings: tsconfig.e2e intentionally has no DOM lib.
  await page.evaluate(`(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true })
      })
    }
  })()`)
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await page.getByRole('button', { name: 'Open Example couple', exact: true }).click()
  await expect(page).toHaveURL(/\/plan\/[^/]+\/results$/)
  await page.getByRole('button', { name: 'Save to my plans', exact: true }).click()
  await expect(page).toHaveURL(/\/plan\/[^/]+\/results$/)
  await expect(page.getByRole('button', { name: 'Save to my plans', exact: true })).toHaveCount(0)
  await expectBrandMark(page)
  for (const path of ['/favicon.svg', '/pwa-192x192.png', '/apple-touch-icon-180x180.png']) {
    const url = new URL(path, page.url()).href
    // Match this explicit fetch, not an img/favicon request for the same URL.
    const served = page.waitForResponse((response) =>
      response.url() === url && response.request().resourceType() === 'fetch' && response.request().method() === 'GET',
    )
    const asset = await page.evaluate<{ type: string | null; width: number }>(`(async () => {
      const response = await fetch(${JSON.stringify(url)})
      const objectUrl = URL.createObjectURL(await response.blob())
      try {
        const image = new Image()
        image.src = objectUrl
        await image.decode()
        return { type: response.headers.get('content-type'), width: image.naturalWidth }
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    })()`)
    const response = await served
    expect(response.status()).toBe(200)
    expect(response.fromServiceWorker()).toBe(true)
    expect(asset.type).toBe(path.endsWith('.svg') ? 'image/svg+xml' : 'image/png')
    expect(asset.width).toBeGreaterThan(0)
  }
  await page.getByRole('link', { name: 'Household', exact: true }).click()
  await expect(page).toHaveURL(/\/plan\/[^/]+\/household$/)
  await expect(page.getByRole('heading', { name: 'Household', exact: true })).toBeVisible({ timeout: 30_000 })
  await expectBrandMark(page)
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page).toHaveURL(/\/learn$/)
  const learningCenter = page.getByRole('heading', { name: 'Learning Center', exact: true })
  await expect(learningCenter).toBeVisible({ timeout: 30_000 })
  await expectBrandMark(page)
  await page.context().setOffline(true)
  await page.reload()
  await expect(page).toHaveURL(/\/learn$/)
  await expect(learningCenter).toBeVisible({ timeout: 30_000 })
  await expectBrandMark(page)
})
