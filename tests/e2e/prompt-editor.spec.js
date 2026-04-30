/**
 * tests/e2e/prompt-editor.spec.js
 *
 * TEST_PLAN coverage:
 *   PO-01 — Prompt editor panel expands when toggle is clicked
 *   PO-02 — Figurine prompt reflects current pose (updates when pose changes)
 *   PO-04 — Reset restores computed prompt; "edited" badge disappears
 *   PO-06 — Ichigo note shown when brand is Ichigo
 *   PO-07 — Art ref note shown after uploading a reference image
 */
import { test, expect } from '@playwright/test'
import { setupApp, mockFalStorage, uploadFakeImage } from './helpers.js'

test.describe('PO-01 — Prompt editor expands and collapses', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page)
  })

  test('Prompt editor is hidden by default', async ({ page }) => {
    await expect(page.locator('.prompt-editor')).not.toBeVisible()
  })

  test('Clicking the toggle expands the prompt editor', async ({ page }) => {
    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-editor')).toBeVisible()
  })

  test('Clicking the toggle again collapses the prompt editor', async ({ page }) => {
    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-editor')).toBeVisible()

    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-editor')).not.toBeVisible()
  })

  test('Toggle button text changes between expand and collapse states', async ({ page }) => {
    const toggle = page.locator('button.btn-prompt-toggle')
    await expect(toggle).toContainText('View / edit prompts')

    await toggle.click()
    await expect(toggle).toContainText('Hide prompts')

    await toggle.click()
    await expect(toggle).toContainText('View / edit prompts')
  })

  test('Prompt textarea is pre-filled with a computed prompt when expanded', async ({ page }) => {
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-prompt-toggle').click()

    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    const content = await promptTextarea.inputValue()
    expect(content.length).toBeGreaterThan(0)
  })
})

test.describe('PO-02 — Figurine prompt reflects current pose', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page)
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-prompt-toggle').click()
  })

  test('Prompt changes when a different pose is selected', async ({ page }) => {
    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    const poseSection = page.locator('.field-label').filter({ hasText: 'Pose' })

    // Read prompt with default pose (Standing = index 0, first selected)
    const initialPrompt = await promptTextarea.inputValue()

    // Switch to "Action" pose
    await poseSection.locator('button.pack-option').filter({ hasText: 'Action' }).click()
    const actionPrompt = await promptTextarea.inputValue()
    expect(actionPrompt).not.toBe(initialPrompt)

    // Switch to "Victory" pose — should produce yet another distinct prompt
    await poseSection.locator('button.pack-option').filter({ hasText: 'Victory' }).click()
    const victoryPrompt = await promptTextarea.inputValue()
    expect(victoryPrompt).not.toBe(actionPrompt)
    expect(victoryPrompt).not.toBe(initialPrompt)
  })

  test('Each of the five poses produces a distinct prompt', async ({ page }) => {
    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    const poseSection = page.locator('.field-label').filter({ hasText: 'Pose' })
    const poseLabels = ['Standing', 'Action', 'Heroic', 'Crouching', 'Victory']

    const prompts = []
    for (const label of poseLabels) {
      await poseSection.locator('button.pack-option').filter({ hasText: label }).click()
      prompts.push(await promptTextarea.inputValue())
    }

    // All five prompts must be unique
    expect(new Set(prompts).size).toBe(5)
  })
})

test.describe('PO-04 — Reset restores default prompt and removes badge', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page)
    await page.locator('.panel-controls textarea').first().fill('a fierce samurai warrior')
    await page.locator('button.btn-prompt-toggle').click()
  })

  test('"edited" badge is absent before any manual edits', async ({ page }) => {
    await expect(page.locator('.prompt-override-badge')).not.toBeVisible()
  })

  test('"edited" badge appears after manually editing the figurine prompt', async ({ page }) => {
    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    await promptTextarea.fill('my custom prompt text')
    await expect(page.locator('.prompt-override-badge')).toBeVisible()
  })

  test('Clicking Reset restores the computed prompt', async ({ page }) => {
    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    const originalPrompt = await promptTextarea.inputValue()

    await promptTextarea.fill('my custom prompt text')
    expect(await promptTextarea.inputValue()).toBe('my custom prompt text')

    await page.locator('button.prompt-reset-btn').first().click()
    expect(await promptTextarea.inputValue()).toBe(originalPrompt)
  })

  test('"edited" badge disappears after Reset', async ({ page }) => {
    const promptTextarea = page.locator('textarea.prompt-textarea').first()
    await promptTextarea.fill('my custom prompt text')
    await expect(page.locator('.prompt-override-badge')).toBeVisible()

    await page.locator('button.prompt-reset-btn').first().click()
    await expect(page.locator('.prompt-override-badge')).not.toBeVisible()
  })
})

test.describe('PO-06 — Ichigo note visible when Ichigo brand selected', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page)
    await page.locator('button.btn-prompt-toggle').click()
  })

  test('Ichigo note is shown when Ichigo brand is selected', async ({ page }) => {
    // Ensure Ichigo is selected (it is by default, but click to be explicit)
    await page.locator('.field-label').filter({ hasText: 'Figurine Brand' })
      .locator('button.pack-option').filter({ hasText: 'Ichigo' }).click()

    await expect(page.locator('.prompt-note').filter({
      hasText: 'Pass 1 generates the figurine',
    })).toBeVisible()
  })

  test('Ichigo note is not shown when Precious Moments brand is selected', async ({ page }) => {
    await page.locator('.field-label').filter({ hasText: 'Figurine Brand' })
      .locator('button.pack-option').filter({ hasText: 'Precious Moments' }).click()

    await expect(page.locator('.prompt-note').filter({
      hasText: 'Pass 1 generates the figurine',
    })).not.toBeVisible()
  })
})

test.describe('PO-07 — Art ref note visible after uploading a reference', () => {
  test.beforeEach(async ({ page }) => {
    await mockFalStorage(page)
    await setupApp(page)
  })

  // Scope to Style References section to avoid ambiguity with packaging refs button
  const styleRefs = (page) =>
    page.locator('.panel-section').filter({ hasText: 'Style References' })

  test('Art ref note is absent before any reference is uploaded', async ({ page }) => {
    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-note').filter({
      hasText: 'Art ref active',
    })).not.toBeVisible()
  })

  test('Art ref note appears after uploading a reference image', async ({ page }) => {
    const section = styleRefs(page)
    await uploadFakeImage(page, section.locator('button.ref-upload-btn'))
    // Wait for upload to complete — ref thumbnail appears
    await expect(section.locator('.ref-preview').first()).toBeVisible({ timeout: 10_000 })

    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-note').filter({
      hasText: 'Art ref active',
    })).toBeVisible()
  })

  test('Art ref note disappears after removing the uploaded reference', async ({ page }) => {
    const section = styleRefs(page)
    await uploadFakeImage(page, section.locator('button.ref-upload-btn'))
    await expect(section.locator('.ref-preview').first()).toBeVisible({ timeout: 10_000 })

    // Open prompt editor and verify note is visible
    await page.locator('button.btn-prompt-toggle').click()
    await expect(page.locator('.prompt-note').filter({ hasText: 'Art ref active' })).toBeVisible()

    // Remove the reference
    await section.locator('button.ref-clear-btn').first().click()

    // Note should disappear
    await expect(page.locator('.prompt-note').filter({ hasText: 'Art ref active' })).not.toBeVisible()
  })
})
