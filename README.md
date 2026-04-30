# Figurine Studio

A single-page React app that generates collectible figurine images and retail packaging mockups using Fal.ai image generation and OpenRouter LLM copy generation.

---

## Deployment (IT)

Figurine Studio is a fully client-side single-page application. There is no server-side component, no database, and no backend process to manage. All API calls are made directly from the user's browser to Fal.ai and OpenRouter.

### Requirements

- A static web server or CDN capable of serving files over HTTPS
- Node.js 18+ and npm (build-time only — not needed at runtime)
- **Modern browser required:** Chrome 112+, Edge 112+, Firefox 113+, or Safari 16.4+. Internet Explorer is not supported. The app uses ES2022 features, the Web Crypto API, and the Canvas API.

### Build

```bash
npm install
npm run build
```

This produces a `dist/` directory containing a fully self-contained static bundle — HTML, CSS, JS, and all assets including the bundled PDF references. No environment variables or server-side configuration are required.

### Serving

Deploy the contents of `dist/` to any static hosting environment:

| Option | Notes |
| --- | --- |
| Nginx / Apache | Serve `dist/` as the document root. Configure the server to return `index.html` for all routes (single-page app routing). |
| IIS | Serve `dist/` as the site root. Add a URL Rewrite rule to redirect 404s to `/index.html`. |
| AWS S3 + CloudFront | Upload `dist/` to a bucket with static website hosting enabled. Set the error document to `index.html`. |
| Azure Static Web Apps | Drop `dist/` contents into the app artifact — routing is handled automatically. |
| Any CDN | Upload `dist/` and configure a fallback/404 rule pointing to `index.html`. |

HTTPS is strongly recommended. Browsers may block the Fal.ai and OpenRouter API calls on plain HTTP origins due to mixed-content restrictions.

### No server configuration needed

All API keys are entered by the user at first launch and stored in their browser's `localStorage`. There are no keys, secrets, or configuration files to manage on the server side.

---

## What it does

1. **Figurine generation** — describe a character, describe a pose, choose a style, and optionally configure a base description; optionally upload art references. The app assembles a prompt from these three free-text inputs (character description, pose, and base) and calls Fal.ai to generate a figurine image.
2. **Ichigo eye pass** — for Ichigo brand figurines, a second Fal.ai call applies the proprietary Ichigo teardrop eye design from a bundled PDF reference.
3. **Packaging (post-generation)** — after the figurine is ready, click **Generate Packaging** in the output panel to generate three additional outputs that all tie together around the same figurine image: Package Copy (text via OpenRouter), Packaging Spec (flat cutout design using the bundled packaging PDF), and Packaging Mockup (folded Window Box with the figurine inside). Configure colors and logo refs in the sidebar before clicking.
4. **Refine & Tweak** — every image output can be refined via a text prompt (one more Fal.ai call) or tweaked in a canvas editor (free — uploads the result to Fal storage).

## API keys required

| Service | Purpose | Where to get one |
| --- | --- | --- |
| [Fal.ai](https://fal.ai/dashboard/keys) | Image generation and storage | fal.ai/dashboard/keys |
| [OpenRouter](https://openrouter.ai/keys) | Package copy generation (free-tier models) | openrouter.ai/keys |

Keys are entered at first launch and stored in `localStorage`. Click **API Keys** in the header to reset them.

## Tech stack

- **React 19** + Vite
- **@fal-ai/client** — `fal-ai/nano-banana-2` for text-to-image and image editing
- **pdfjs-dist** — renders bundled PDF references (Ichigo eyes, packaging example) to images before upload
- **OpenRouter** — free-tier LLM fallback chain for package copy

## Getting started

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Enter your Fal.ai and OpenRouter API keys and click **Enter Studio**.

## Build

```bash
npm run build      # production build → dist/
npm run preview    # preview the production build locally
```

## Tests

```bash
npm test           # unit tests (Vitest)
npm run test:e2e   # end-to-end tests (Playwright)
npm run test:all   # both
```

See `TEST_PLAN.md` for the full manual test plan including cost estimates per test scenario.

See `USER_GUIDE.md` for the end-user guide covering API key setup, Fal.ai/OpenRouter account creation, feature walkthroughs, and troubleshooting.

## Generation flow

### Step 1 — Generate Figurine

| Step | What happens | Fal calls |
| --- | --- | --- |
| (Ichigo only) Upload references | Eye PDF rendered to PNG and uploaded to Fal storage | 0 |
| Generating figurine | Prompt assembled from character description, pose, and base inputs; text-only or edit endpoint depending on whether art refs are present | 1 |
| (Ichigo only) Applying Ichigo eyes | Second edit call: `[figurineUrl, ichigoEyeUrl]` | 1 |

**Total: 1 call (PM) or 2 calls (Ichigo)**

### Step 2 — Generate Packaging (optional, post-figurine)

After the figurine appears, click **Generate Packaging** in the output panel. All three outputs are built around the same figurine image, so they tie together visually.

| Step | What happens | Fal calls |
| --- | --- | --- |
| Upload packaging reference | Packaging example PDF rendered to PNG and uploaded | 0 |
| Writing package copy | OpenRouter free-tier LLM chain | 0 |
| Rendering packaging spec | Edit call: packaging example PDF + figurine + logo refs | 1 |
| Rendering packaging mockup — Window Box | Edit call: figurine + logo refs | 1 |

**Total packaging calls: 2 — $0.16 at $0.08/call**
**Full run total: 3 calls (PM) or 4 calls (Ichigo) — $0.24–$0.32**

## Project structure

```
App.jsx              — main UI and generation orchestration
utils.js             — prompt builders, sanitization, constants
ImageAdjuster.jsx    — canvas-based Tweak editor
assets/
  Ichigo Eyes.pdf    — Ichigo brand eye reference (bundled)
  Packaging Example.pdf  — packaging layout reference (bundled)
tests/e2e/           — Playwright end-to-end tests
```
