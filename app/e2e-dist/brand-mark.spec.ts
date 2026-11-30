import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 1, colorScheme: 'dark' })

test('static icons render under service-worker control after saving an example', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true })
      })
    }
  })
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await page.getByRole('button', { name: 'Open Example couple', exact: true }).click()
  await expect(page).toHaveURL(/\/plan\/[^/]+\/results$/)
  await page.getByRole('button', { name: 'Save to my plans', exact: true }).click()
  await expect(page).toHaveURL(/\/plan\/[^/]+\/results$/)
  await expect(page.getByRole('button', { name: 'Save to my plans', exact: true })).toHaveCount(0)
  const mark = page.locator('.brand-mark')
  await expect.poll(() => mark.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512)
  for (const path of ['/favicon.svg', '/pwa-192x192.png', '/apple-touch-icon-180x180.png']) {
    const served = page.waitForResponse((response) => new URL(response.url()).pathname === path)
    const asset = await page.evaluate(async (url) => {
      const response = await fetch(url)
      const image = new Image()
      image.src = url
      await image.decode()
      return { type: response.headers.get('content-type'), width: image.naturalWidth }
    }, path)
    expect((await served).fromServiceWorker()).toBe(true)
    expect(asset.type).toBe(path.endsWith('.svg') ? 'image/svg+xml' : 'image/png')
    expect(asset.width).toBeGreaterThan(0)
  }
  await page.getByRole('link', { name: 'Household', exact: true }).click()
  await expect.poll(() => mark.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512)
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect.poll(() => mark.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512)
  await page.context().setOffline(true)
  await page.reload()
  await expect.poll(() => mark.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512)
})
