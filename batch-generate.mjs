#!/usr/bin/env node

/**
 * Figurine Studio — Ichigo Batch Generator
 *
 * Generates Ichigo figurine images in two passes (character + eye apply).
 * Cost: $0.16 per character (2 Fal calls each).
 *
 * Usage:
 *   1. Edit the CHARACTERS array and CONFIG block below.
 *   2. Run: FAL_KEY=<key> ICHIGO_EYE_URL=<url> node batch-generate.mjs
 *
 * Images are saved to ./batch-results/run-<ISO timestamp>/
 */

import { fal } from '@fal-ai/client'
import { createWriteStream } from 'fs'
import { mkdir, writeFile } from 'fs/promises'
import { pipeline } from 'stream/promises'
import https from 'https'
import http from 'http'
import path from 'path'
import {
  buildFigurinePrompt,
  buildEyeApplyPrompt,
  sanitizeInput,
  sanitizeField,
  DEFAULT_BASE,
  MAX_DESC_LENGTH,
  MAX_FIELD_LENGTH,
} from './utils.js'

// ── Edit these ───────────────────────────────────────────────────────────────

const CHARACTERS = [
  'Wonder Woman — Amazonian warrior princess, red and gold armored bustier, blue star-spangled skirt, golden lasso, silver bracelets, tiara',
  'The Flash — scarlet speedster, red full-body suit, gold lightning bolt emblem, gold wing accents on cowl and boots, lightning aura',
  'Green Lantern (Hal Jordan) — emerald knight, black and green suit, glowing green power ring, green energy constructs',
  'Neo from the Matrix',
  'Morpheus from the Matrix',
]

const CONFIG = {
  style: 'realistic',  // 'realistic' | 'artwork'
  base: DEFAULT_BASE,
}

// ── Runtime ───────────────────────────────────────────────────────────────────

const FAL_KEY = process.env.FAL_KEY
const EYE_URL = process.env.ICHIGO_EYE_URL
const OUT_DIR  = './batch-results'

const FAL_GENERATE = 'fal-ai/nano-banana-2'
const FAL_EDIT     = 'fal-ai/nano-banana-2/edit'

if (!FAL_KEY)  { console.error('FAL_KEY environment variable is required.');        process.exit(1) }
if (!EYE_URL)  { console.error('ICHIGO_EYE_URL environment variable is required.'); process.exit(1) }

fal.config({ credentials: FAL_KEY })

// ── Helpers ───────────────────────────────────────────────────────────────────

async function falCall(model, input, label) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      process.stdout.write(`  ${label} (attempt ${attempt})... `)
      const result = await fal.subscribe(model, { input })
      process.stdout.write('done\n')
      return result
    } catch (err) {
      process.stdout.write('failed\n')
      if (attempt === 3) throw err
      await new Promise(r => setTimeout(r, 2000))
    }
  }
}

async function downloadImage(url, filePath) {
  await new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    client.get(url, res => {
      if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}`)); return }
      pipeline(res, createWriteStream(filePath)).then(resolve).catch(reject)
    }).on('error', reject)
  })
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const totalCost = (CHARACTERS.length * 2 * 0.08).toFixed(2)

  console.log('\nFigurine Studio — Ichigo Batch Generator')
  console.log('─────────────────────────────────────────')
  console.log(`Style:      ${CONFIG.style}`)
  console.log(`Base:       ${CONFIG.base.slice(0, 60)}…`)
  console.log(`Characters: ${CHARACTERS.length}`)
  console.log(`Est. cost:  $${totalCost} (2 passes × $0.08 each)`)
  console.log('─────────────────────────────────────────\n')

  const runDir = path.join(OUT_DIR, `run-${new Date().toISOString().replace(/[:.]/g, '-')}`)
  await mkdir(runDir, { recursive: true })
  console.log(`Output: ${runDir}\n`)

  let passed = 0
  let failed = 0

  for (let i = 0; i < CHARACTERS.length; i++) {
    const desc   = CHARACTERS[i]
    const prefix = path.join(runDir, String(i + 1).padStart(2, '0'))

    console.log(`(${i + 1}/${CHARACTERS.length}) ${desc.slice(0, 70)}${desc.length > 70 ? '…' : ''}`)

    try {
      const safeDesc = sanitizeInput(desc, MAX_DESC_LENGTH)
      const safeBase = sanitizeField(CONFIG.base, MAX_FIELD_LENGTH)
      const prompt   = buildFigurinePrompt(safeDesc, CONFIG.style, 'ichigo', false, '', safeBase)
      await writeFile(`${prefix}.prompt.txt`, prompt, 'utf8')

      const pass1 = await falCall(FAL_GENERATE, { prompt, aspect_ratio: '1:1' }, 'Pass 1: figurine')
      const figurineUrl = pass1?.data?.images?.[0]?.url
      if (!figurineUrl) throw new Error('No image URL in Pass 1 response')
      await downloadImage(figurineUrl, `${prefix}-pass1.png`)

      const pass2 = await falCall(FAL_EDIT, {
        prompt:     buildEyeApplyPrompt(),
        image_urls: [figurineUrl, EYE_URL],
        aspect_ratio: '1:1',
      }, 'Pass 2: eye apply')
      const finalUrl = pass2?.data?.images?.[0]?.url
      if (!finalUrl) throw new Error('No image URL in Pass 2 response')
      await downloadImage(finalUrl, `${prefix}-final.png`)

      passed++
    } catch (err) {
      console.error(`  Error: ${err.message}`)
      failed++
    }

    console.log()
  }

  console.log('─────────────────────────────────────────')
  console.log(`Done — ${passed} passed, ${failed} failed`)
  console.log(`Output: ${runDir}`)
  console.log('─────────────────────────────────────────\n')

  process.exit(failed > 0 ? 1 : 0)
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
