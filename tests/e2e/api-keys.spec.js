/**
 * tests/e2e/api-keys.spec.js
 *
 * TEST_PLAN coverage:
 *   EG-06 — Clicking "API Keys" clears stored keys and returns to setup screen
 */
import { test, expect } from '@playwright/test'
import { setupApp } from './helpers.js'

test.describe('EG-06 — API Keys button returns to setup screen', () => {
  test('Studio is shown when API keys are pre-configured', async ({ page }) => {
    await setupApp(page)
    // Setup overlay must not be present — studio header should be visible
    await expect(page.locator('.setup-overlay')).not.toBeVisible()
    await expect(page.locator('.app-header')).toBeVisible()
  })

  test('Clicking "API Keys" shows the setup screen', async ({ page }) => {
    await setupApp(page)
    await expect(page.locator('.setup-overlay')).not.toBeVisible()

    await page.locator('button.btn-ghost').filter({ hasText: 'API Keys' }).click()

    await expect(page.locator('.setup-overlay')).toBeVisible()
  })

  test('Setup screen shows key entry fields after reset', async ({ page }) => {
    await setupApp(page)
    await page.locator('button.btn-ghost').filter({ hasText: 'API Keys' }).click()

    await expect(page.locator('.setup-card')).toBeVisible()
    await expect(page.locator('input[placeholder="fal_key_..."]')).toBeVisible()
    await expect(page.locator('input[placeholder="sk-or-..."]')).toBeVisible()
  })

  test('Saved keys are cleared from localStorage after reset', async ({ page }) => {
    await setupApp(page)
    await page.locator('button.btn-ghost').filter({ hasText: 'API Keys' }).click()

    const falKey = await page.evaluate(() => localStorage.getItem('fs_fal_key'))
    const orKey  = await page.evaluate(() => localStorage.getItem('fs_or_key'))
    expect(falKey).toBeNull()
    expect(orKey).toBeNull()
  })

  test('Enter Studio button is disabled when fields are empty', async ({ page }) => {
    await setupApp(page)
    await page.locator('button.btn-ghost').filter({ hasText: 'API Keys' }).click()

    await expect(page.locator('button.btn-primary').filter({ hasText: 'Enter Studio' })).toBeDisabled()
  })

  test('Entering both keys re-enables the Enter Studio button', async ({ page }) => {
    await setupApp(page)
    await page.locator('button.btn-ghost').filter({ hasText: 'API Keys' }).click()

    await page.locator('input[placeholder="fal_key_..."]').fill('fal_key_test')
    await page.locator('input[placeholder="sk-or-..."]').fill('sk-or-test')

    await expect(page.locator('button.btn-primary').filter({ hasText: 'Enter Studio' })).toBeEnabled()
  })
})
