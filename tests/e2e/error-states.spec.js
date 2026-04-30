/**
 * tests/e2e/error-states.spec.js
 *
 * TEST_PLAN coverage:
 *   EG-07 — Generation error is surfaced; app recovers and can retry
 *   RE-06 — Refine error shown after a successful generation followed by a failed refine
 */
import { test, expect } from '@playwright/test'
import { setupApp, mockFalGenerate, mockFalError, mockFalSuccessThenError } from './helpers.js'

// ── EG-07 ──────────────────────────────────────────────────────────────────

test.describe('EG-07 — Generation error shown; app not stuck', () => {
  test.beforeEach(async ({ page }) => {
    await mockFalError(page)
    await setupApp(page)
  })

  test('Error box is shown when generation fails', async ({ page }) => {
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-generate').click()

    await expect(page.locator('.error-box')).toBeVisible({ timeout: 15_000 })
  })

  test('Generate button is re-enabled after an error (app not stuck)', async ({ page }) => {
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-generate').click()

    // Wait for the error to appear
    await expect(page.locator('.error-box')).toBeVisible({ timeout: 15_000 })

    // Generate button must be enabled so the user can retry
    await expect(page.locator('button.btn-generate')).toBeEnabled()
  })
})

// ── RE-06 ──────────────────────────────────────────────────────────────────

test.describe('RE-06 — Refine error shown after successful generate + failed refine', () => {
  test.beforeEach(async ({ page }) => {
    // First generation succeeds; subsequent POST (refine) fails with 500
    await mockFalSuccessThenError(page)
    await setupApp(page)

    // Use Precious Moments brand to skip the Ichigo eye PDF upload step
    await page.locator('.field-label').filter({ hasText: 'Figurine Brand' })
      .locator('button.pack-option').filter({ hasText: 'Precious Moments' }).click()

    // Perform the initial generation
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-generate').click()
    await expect(page.locator('img[alt="Generated figurine"]')).toBeVisible({ timeout: 15_000 })
  })

  test('Refine error message is shown when the refine call fails', async ({ page }) => {
    await page.locator('input.edit-input').first().fill('change armor to gold')
    await page.locator('#btn-edit-figurine').click()

    await expect(page.locator('.error-box.edit-error')).toBeVisible({ timeout: 15_000 })
  })

  test('Original figurine image is still visible after a refine error', async ({ page }) => {
    await page.locator('input.edit-input').first().fill('change armor to gold')
    await page.locator('#btn-edit-figurine').click()

    await expect(page.locator('.error-box.edit-error')).toBeVisible({ timeout: 15_000 })
    // Original image must still be present
    await expect(page.locator('img[alt="Generated figurine"]')).toBeVisible()
  })

  test('Refine button is re-enabled after a refine error', async ({ page }) => {
    await page.locator('input.edit-input').first().fill('change armor to gold')
    await page.locator('#btn-edit-figurine').click()

    await expect(page.locator('.error-box.edit-error')).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('#btn-edit-figurine')).toBeEnabled()
  })
})
