/**
 * tests/e2e/uploads.spec.js
 *
 * TEST_PLAN coverage:
 *   SR-02 — Click dropzone to upload a reference image
 *   SR-07 — Remove reference → dropzone reappears
 *   SR-08 — Uploading a new reference replaces the previous one
 */
import { test, expect } from '@playwright/test'
import { setupApp, mockFalStorage, uploadFakeImage } from './helpers.js'

test.describe('Style References — single image drag-and-drop', () => {
  test.beforeEach(async ({ page }) => {
    await mockFalStorage(page)
    await setupApp(page)
  })

  // Scope all locators to the Style References panel to avoid ambiguity with the
  // packaging section which also renders ref elements.
  const styleRefs = (page) =>
    page.locator('.panel-section').filter({ hasText: 'Style References' })

  test('SR-02 — Dropzone is visible initially', async ({ page }) => {
    await expect(styleRefs(page).locator('.ref-dropzone')).toBeVisible()
  })

  test('SR-02 — Click dropzone to upload a reference; thumbnail shown, dropzone hidden', async ({ page }) => {
    const section = styleRefs(page)
    const dropzone = section.locator('.ref-dropzone')

    await uploadFakeImage(page, dropzone)
    await expect(section.locator('.ref-preview')).toHaveCount(1, { timeout: 10_000 })
    await expect(dropzone).not.toBeVisible()
  })

  test('SR-07 — Remove reference; dropzone reappears', async ({ page }) => {
    const section = styleRefs(page)
    const dropzone = section.locator('.ref-dropzone')

    await uploadFakeImage(page, dropzone)
    await expect(section.locator('.ref-preview')).toHaveCount(1, { timeout: 10_000 })

    await section.locator('button.ref-clear-btn').click()
    await expect(section.locator('.ref-preview')).toHaveCount(0)
    await expect(dropzone).toBeVisible()
  })

  test('SR-08 — Uploading after remove replaces the reference', async ({ page }) => {
    const section = styleRefs(page)
    const dropzone = section.locator('.ref-dropzone')

    await uploadFakeImage(page, dropzone)
    await expect(section.locator('.ref-preview')).toHaveCount(1, { timeout: 10_000 })

    await section.locator('button.ref-clear-btn').click()
    await expect(dropzone).toBeVisible()

    await uploadFakeImage(page, dropzone)
    await expect(section.locator('.ref-preview')).toHaveCount(1, { timeout: 10_000 })
    await expect(dropzone).not.toBeVisible()
  })
})
