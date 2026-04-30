/**
 * tests/e2e/button-states.spec.js
 *
 * TEST_PLAN coverage:
 *   EG-01 — Generate button disabled when description empty, enabled when not
 *   RE-04 — Refine button disabled when edit input empty; enabled when input has text
 */
import { test, expect } from '@playwright/test'
import { setupApp, mockFalGenerate } from './helpers.js'

// ── EG-01 ──────────────────────────────────────────────────────────────────

test.describe('EG-01 — Generate button enable/disable', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page)
  })

  test('Generate button is disabled when description is empty', async ({ page }) => {
    const generateBtn = page.locator('button.btn-generate')
    await expect(generateBtn).toBeDisabled()
  })

  test('Generate button becomes enabled after entering a description', async ({ page }) => {
    const generateBtn = page.locator('button.btn-generate')
    await expect(generateBtn).toBeDisabled()

    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await expect(generateBtn).toBeEnabled()
  })

  test('Generate button returns to disabled when description is cleared', async ({ page }) => {
    const textarea = page.locator('.panel-controls textarea').first()
    const generateBtn = page.locator('button.btn-generate')

    await textarea.fill('a fierce samurai warrior')
    await expect(generateBtn).toBeEnabled()

    await textarea.fill('')
    await expect(generateBtn).toBeDisabled()
  })

  test('Generate button is disabled for whitespace-only description', async ({ page }) => {
    await page.locator('.panel-controls textarea').first().fill('   ')
    await expect(page.locator('button.btn-generate')).toBeDisabled()
  })
})

// ── RE-04 ──────────────────────────────────────────────────────────────────

test.describe('RE-04 — Refine button enable/disable', () => {
  test.beforeEach(async ({ page }) => {
    await mockFalGenerate(page)
    await setupApp(page)

    // Use Precious Moments brand to skip the Ichigo eye PDF upload step
    await page.locator('.field-label').filter({ hasText: 'Figurine Brand' })
      .locator('button.pack-option').filter({ hasText: 'Precious Moments' }).click()

    // Generate a figurine so the refine row appears
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-generate').click()
    await expect(page.locator('img[alt="Generated figurine"]')).toBeVisible({ timeout: 15_000 })
  })

  test('Refine button is disabled when edit input is empty', async ({ page }) => {
    await expect(page.locator('#btn-edit-figurine')).toBeDisabled()
  })

  test('Refine button becomes enabled when edit input has text', async ({ page }) => {
    await page.locator('input.edit-input').first().fill('change armor to gold')
    await expect(page.locator('#btn-edit-figurine')).toBeEnabled()
  })

  test('Refine button returns to disabled when edit input is cleared', async ({ page }) => {
    const editInput = page.locator('input.edit-input').first()
    await editInput.fill('change armor to gold')
    await expect(page.locator('#btn-edit-figurine')).toBeEnabled()

    await editInput.fill('')
    await expect(page.locator('#btn-edit-figurine')).toBeDisabled()
  })

  test('Refine button is disabled for whitespace-only edit input', async ({ page }) => {
    await page.locator('input.edit-input').first().fill('   ')
    await expect(page.locator('#btn-edit-figurine')).toBeDisabled()
  })
})
