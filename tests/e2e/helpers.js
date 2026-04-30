/**
 * tests/e2e/helpers.js — shared Playwright fixtures and Fal API mocks
 *
 * Fal client URL patterns (from @fal-ai/client source):
 *   Generation  — https://queue.fal.run/{model}           (POST to submit)
 *               — https://queue.fal.run/{model}/requests/{id}/status  (GET poll)
 *               — https://queue.fal.run/{model}/requests/{id}         (GET result)
 *   Storage     — https://rest.fal.ai/storage/upload/initiate?...     (POST)
 *               — {upload_url} returned by initiate                   (PUT)
 */

// A 1×1 transparent PNG — small enough to be inlined, valid enough for <img src>
export const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
export const FAKE_IMAGE_DATA_URL = `data:image/png;base64,${TINY_PNG_B64}`

// Fake storage URLs returned by the mocked storage upload flow
export const FAKE_STORAGE_URL  = 'https://fake-fal-cdn.example.com/test-image.png'
export const FAKE_UPLOAD_URL   = 'https://fake-fal-upload.example.com/upload'

// ── App setup ─────────────────────────────────────────────────────────────────

/**
 * Inject API keys into localStorage before page load, then navigate to the app.
 * This bypasses the ApiKeySetup screen and lands directly in the studio.
 */
export async function setupApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem('fs_fal_key', 'test_fal_key_playwright')
    localStorage.setItem('fs_or_key',  'test_or_key_playwright')
  })
  await page.goto('/')
}

// ── Fal generation mocks ──────────────────────────────────────────────────────

/**
 * Mock all Fal generation calls to succeed immediately, returning FAKE_IMAGE_DATA_URL.
 * Handles the three-step queue flow: submit → status → result.
 */
export async function mockFalGenerate(page) {
  await page.route('**/queue.fal.run/**', async route => {
    const url    = route.request().url()
    const method = route.request().method()

    if (method === 'POST') {
      // Step 1 — submit request
      await route.fulfill({ json: { request_id: 'test-request-id' } })
    } else if (url.includes('/status')) {
      // Step 2 — status poll: immediately COMPLETED
      await route.fulfill({ json: { status: 'COMPLETED', request_id: 'test-request-id' } })
    } else {
      // Step 3 — result fetch
      await route.fulfill({ json: { images: [{ url: FAKE_IMAGE_DATA_URL }] } })
    }
  })
}

/**
 * Mock Fal so the first generation succeeds (3 requests: POST + status + result)
 * and all subsequent POST submits return a 500 error.
 * Useful for testing refine error states after a successful initial generation.
 */
export async function mockFalSuccessThenError(page) {
  let postCount = 0
  await page.route('**/queue.fal.run/**', async route => {
    const url    = route.request().url()
    const method = route.request().method()

    if (method === 'POST') {
      postCount++
      if (postCount > 1) {
        await route.fulfill({ status: 500, json: { detail: 'Internal server error (mocked)' } })
        return
      }
      await route.fulfill({ json: { request_id: 'test-request-id' } })
    } else if (url.includes('/status')) {
      await route.fulfill({ json: { status: 'COMPLETED', request_id: 'test-request-id' } })
    } else {
      await route.fulfill({ json: { images: [{ url: FAKE_IMAGE_DATA_URL }] } })
    }
  })
}

/**
 * Mock Fal so all generation calls fail with a 500.
 */
export async function mockFalError(page) {
  await page.route('**/queue.fal.run/**', async route => {
    await route.fulfill({ status: 500, json: { detail: 'Generation failed (mocked)' } })
  })
}

// ── Fal storage mock ──────────────────────────────────────────────────────────

/**
 * Mock fal.storage.upload calls.
 * Intercepts the REST initiate endpoint and the subsequent file upload PUT.
 * Returned file_url is FAKE_STORAGE_URL.
 */
export async function mockFalStorage(page) {
  await page.route('**/rest.fal.ai/storage/**', async route => {
    await route.fulfill({
      json: { upload_url: FAKE_UPLOAD_URL, file_url: FAKE_STORAGE_URL },
    })
  })
  await page.route('**/fake-fal-upload.example.com/**', async route => {
    await route.fulfill({ status: 200, body: '' })
  })
}

// ── File upload helper ────────────────────────────────────────────────────────

/**
 * Click a button that triggers a file chooser, then provide a fake PNG file.
 */
export async function uploadFakeImage(page, triggerLocator) {
  const [fileChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    triggerLocator.click(),
  ])
  await fileChooser.setFiles({
    name:     'test-reference.png',
    mimeType: 'image/png',
    buffer:   Buffer.from(TINY_PNG_B64, 'base64'),
  })
}
