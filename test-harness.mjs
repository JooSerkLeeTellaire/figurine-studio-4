#!/usr/bin/env node
/**
 * test-harness.mjs — Figurine Studio automated generation test runner
 *
 * Usage:
 *   node test-harness.mjs [options]
 *
 * Options:
 *   --filter <spec>         P1, P2, P3, or comma-separated IDs e.g. FB-01,FB-03
 *   --dry-run               Show prompts and cost estimate, no Fal calls
 *   --out <dir>             Output directory (default: ./test-results)
 *   --key <fal-api-key>     Fal key (overrides FAL_KEY env var)
 *   --ichigo-eye-url <url>  Pre-uploaded Ichigo eye reference image URL
 *                           (overrides ICHIGO_EYE_URL env var)
 *   --yes                   Skip cost confirmation prompt
 *
 * Notes:
 *   - Tests requiring uploaded art/package references are auto-skipped (SKIP-REFS).
 *   - Pure UI tests (canvas editor, button state) are auto-skipped (SKIP-UI).
 *   - Without --ichigo-eye-url / ICHIGO_EYE_URL, Ichigo brand tests generate
 *     without the eye reference pass (falCalls effectively becomes 1 instead of 2).
 *     For full Ichigo eye quality testing, supply a pre-uploaded URL or use the app.
 *   - Ichigo two-pass flow: Pass 1 is text-only (no eye ref); Pass 2 is a separate
 *     Fal edit call using buildEyeApplyPrompt() with image_urls: [figurineUrl, EYE_URL].
 *   - Each test case writes its image(s) and prompt to the output directory.
 *     A summary.md is written at the end with visual check notes and image links.
 */

import { fal } from '@fal-ai/client'
import { writeFileSync, appendFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import {
  buildFigurinePrompt,
  buildFigurinePromptArtRef,
  buildPackagingPrompt,
  buildEyeApplyPrompt,
  sanitizeInput,
  sanitizeField,
  MAX_DESC_LENGTH,
  MAX_FIELD_LENGTH,
  DEFAULT_POSE,
  DEFAULT_BASE,
} from './utils.js'

// ── CLI ───────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2)
const getOpt  = name => { const i = argv.indexOf(`--${name}`); return i >= 0 ? (argv[i + 1] ?? null) : null }
const hasFlag = name => argv.includes(`--${name}`)

const DRY_RUN      = hasFlag('dry-run')
const VERBOSE      = hasFlag('verbose') || !!process.env.DEBUG
const SKIP_CONFIRM = hasFlag('yes') || DRY_RUN
const FAL_KEY      = getOpt('key')             || process.env.FAL_KEY            || ''
const EYE_URL      = getOpt('ichigo-eye-url')  || process.env.ICHIGO_EYE_URL     || ''
const OUT_DIR_BASE = getOpt('out')             || './test-results'
const FILTER_RAW   = getOpt('filter')          || ''

// ── Logger ────────────────────────────────────────────────────────────────────

let _logFilePath = null

function _ts() { return new Date().toISOString().slice(11, 23) }  // HH:MM:SS.mmm

function _emit(level, msg) {
  const line = `[${_ts()}] ${level.padEnd(5)} ${msg}`
  if (level === 'ERROR') process.stderr.write(line + '\n')
  else                   process.stdout.write(line + '\n')
  if (_logFilePath) {
    try { appendFileSync(_logFilePath, line + '\n') } catch { /* ignore log-write failures */ }
  }
}

const log = {
  info:  msg => _emit('INFO',  msg),
  warn:  msg => _emit('WARN',  msg),
  error: msg => _emit('ERROR', msg),
  debug: msg => { if (VERBOSE) _emit('DEBUG', msg) },
}

function initLogFile(outDir) {
  _logFilePath = join(outDir, 'run.log')
  log.debug(`Log file initialised: ${_logFilePath}`)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// ── Constants ─────────────────────────────────────────────────────────────────

const COST_PER_CALL = 0.08
const FAL_GENERATE  = 'fal-ai/nano-banana-2'
const FAL_EDIT      = 'fal-ai/nano-banana-2/edit'

const SKIP_UI   = 'SKIP-UI'    // requires browser / DOM interaction
const SKIP_REFS = 'SKIP-REFS'  // requires pre-uploaded reference images

// ── Character descriptions ────────────────────────────────────────────────────

const DESC_WARRIOR  = 'a young anime warrior with dark spiky hair, light segmented armor, and a focused expression'
const DESC_PM       = 'a gentle child cradling a small white rabbit, soft wavy hair, simple Sunday clothes'
const DESC_NINJA    = 'an agile ninja in black attire with a blue sash and twin short blades at the hip'
const DESC_WIZARD   = 'a wizard in a deep purple robe with a long silver staff topped by a glowing blue orb'
const DESC_EXPLORER = 'an adventurer in rugged leather gear, wide-brim hat, and a coiled rope at the hip'
const DESC_SPACE    = 'a cosmic hero in a sleek silver spacesuit with glowing blue accents and a visor helmet'
const DESC_ARCTIC   = 'an arctic explorer in a heavy insulated parka, snow goggles pushed up, carrying ice picks'

// ── Test case factory ─────────────────────────────────────────────────────────

const T = (id, section, priority, desc, overrides) => ({
  id, section, priority, desc,
  // generation defaults
  characterDesc:           DESC_WARRIOR,
  brand:                   'ichigo',
  style:                   'realistic',
  posePrompt:              DEFAULT_POSE,
  baseHint:                DEFAULT_BASE,
  // packaging
  packaging:               false,
  packagingLabel:          null,
  packageColor:            '#1d4ed8',
  packageBgColor:          '#ffffff',
  // prompt overrides (harness-level only)
  promptOverride:          null,
  packagingPromptOverride: null,
  // refine
  refineWith:              null,
  refineTarget:            'figurine',  // 'figurine' | 'packaging'
  // skip
  skip:                    null,
  // meta
  falCalls:                1,
  visualCheck:             '',
  ...overrides,
})

// ── Test cases ────────────────────────────────────────────────────────────────

const TEST_CASES = [

  // ── Section 1 — Figurine Brand Style ───────────────────────────────────────

  T('FB-01', '1 — Brand Style', 'P1', 'Ichigo realistic baseline', {
    brand: 'ichigo', style: 'realistic',
    falCalls: 2,
    visualCheck: 'PVC figurine; chibi proportions; matte finish; Ichigo teardrop eyes applied in Pass 2',
  }),
  T('FB-02', '1 — Brand Style', 'P2', 'Ichigo artwork baseline', {
    brand: 'ichigo', style: 'artwork',
    falCalls: 2,
    visualCheck: 'Illustrated character art; chibi proportions; Ichigo teardrop eyes applied in Pass 2',
  }),
  T('FB-03', '1 — Brand Style', 'P1', 'Precious Moments realistic baseline', {
    brand: 'precious_moments', style: 'realistic',
    characterDesc: DESC_PM,
    falCalls: 1,
    visualCheck: 'Soft ceramic figurine; matte pastel palette; PM eye style; no Ichigo eye step',
  }),
  T('FB-04', '1 — Brand Style', 'P2', 'Precious Moments artwork baseline', {
    brand: 'precious_moments', style: 'artwork',
    characterDesc: DESC_PM,
    falCalls: 1,
    visualCheck: 'Soft-linework PM illustration; no Ichigo eye step',
  }),
  T('FB-05a', '1 — Brand Style', 'P2', 'Brand switch — Ichigo run', {
    brand: 'ichigo', style: 'realistic',
    falCalls: 2,
    visualCheck: 'Compare with FB-05b: Ichigo style figurine with teardrop eyes',
  }),
  T('FB-05b', '1 — Brand Style', 'P2', 'Brand switch — PM run (same inputs)', {
    brand: 'precious_moments', style: 'realistic',
    characterDesc: DESC_PM,
    falCalls: 1,
    visualCheck: 'Compare with FB-05a: PM style dominates; clear visual difference between the two',
  }),

  // ── Section 2 — Pose ────────────────────────────────────────────────────────

  T('P-01', '2 — Pose', 'P1', 'Default pose', {
    brand: 'ichigo', characterDesc: DESC_NINJA,
    posePrompt: DEFAULT_POSE,
    falCalls: 2, visualCheck: 'Default pose: standing, arms folded, weight shifted, slight smirk',
  }),
  T('P-02', '2 — Pose', 'P1', 'Custom action pose', {
    brand: 'ichigo', characterDesc: DESC_NINJA,
    posePrompt: 'mid-leap with one arm raised, cape billowing',
    falCalls: 2, visualCheck: 'Dynamic mid-leap pose with raised arm; sense of motion',
  }),
  T('P-03', '2 — Pose', 'P1', 'Custom attitude pose', {
    brand: 'ichigo', characterDesc: DESC_NINJA,
    posePrompt: 'arms folded, chin tilted, one eyebrow raised',
    falCalls: 2, visualCheck: 'Confident pose with folded arms and raised brow',
  }),
  T('P-04', '2 — Pose', 'P2', 'Pose contrast A (sprint)', {
    brand: 'ichigo', characterDesc: DESC_NINJA,
    posePrompt: 'mid-sprint leaning forward',
    falCalls: 2, visualCheck: 'Forward-leaning sprint; compare with P-01 for clear pose difference',
  }),
  T('P-05', '2 — Pose', 'P2', 'Empty pose — AI chooses freely', {
    brand: 'ichigo', characterDesc: DESC_NINJA,
    posePrompt: '',
    falCalls: 2, visualCheck: 'AI chooses pose freely; no Pose directive in prompt',
  }),

  // ── Section 3 — Base Design ─────────────────────────────────────────────────

  T('BD-01', '3 — Base Design', 'P1', 'Default base', {
    brand: 'ichigo', characterDesc: DESC_EXPLORER,
    baseHint: DEFAULT_BASE,
    falCalls: 2, visualCheck: 'Thematically appropriate base that suits the character',
  }),
  T('BD-02', '3 — Base Design', 'P1', 'Custom themed base', {
    brand: 'ichigo', characterDesc: DESC_EXPLORER,
    baseHint: 'Gotham rooftop with gargoyle detail',
    falCalls: 2, visualCheck: 'Rooftop scene with gargoyle visible on base',
  }),
  T('BD-03', '3 — Base Design', 'P2', 'Base + arctic character', {
    brand: 'ichigo', characterDesc: DESC_ARCTIC,
    baseHint: 'icy tundra with cracked ice',
    falCalls: 2, visualCheck: 'Icy cracked tundra base matching the arctic explorer character',
  }),
  T('BD-04', '3 — Base Design', 'P2', 'Empty base — AI decides freely', {
    brand: 'ichigo', characterDesc: DESC_EXPLORER,
    baseHint: '',
    falCalls: 2, visualCheck: 'AI decides base freely; no Base directive in prompt',
  }),
  T('BD-05', '3 — Base Design', 'P3', 'Max-length base hint', {
    brand: 'ichigo', characterDesc: DESC_EXPLORER,
    baseHint: ('ancient stone temple ruins covered in glowing vines with crumbling pillars and scattered artifacts').slice(0, MAX_FIELD_LENGTH),
    falCalls: 2, visualCheck: 'Temple ruin base with glowing vines, crumbling pillars, and scattered artifacts',
  }),

  // ── Section 4 — Style References ────────────────────────────────────────────

  T('SR-01', '4 — Style References', 'P1', 'No references — text-only endpoint', {
    brand: 'ichigo', style: 'realistic',
    falCalls: 2, visualCheck: 'Figurine generated from text prompt only; eye pass runs in Pass 2',
  }),
  T('SR-02', '4 — Style References', 'P1', 'Single art reference', {
    skip: SKIP_REFS, falCalls: 2,
    visualCheck: 'Figurine visual style influenced by reference; edit endpoint used',
  }),
  T('SR-03', '4 — Style References', 'P2', 'Multiple art references', {
    skip: SKIP_REFS, falCalls: 2,
    visualCheck: 'Style blended from all references',
  }),
  T('SR-04', '4 — Style References', 'P1', 'Reference + Ichigo brand', {
    skip: SKIP_REFS, falCalls: 2,
    visualCheck: 'Art refs sent in Pass 1; Ichigo eye PDF applied in separate Pass 2 call',
  }),
  T('SR-05', '4 — Style References', 'P2', 'Reference + PM brand', {
    skip: SKIP_REFS, falCalls: 1,
    visualCheck: 'PM directive applied; no eye pass step',
  }),
  T('SR-06', '4 — Style References', 'P2', 'PDF reference upload', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'PDF renders to image; upload succeeds; thumbnail visible',
  }),
  T('SR-07', '4 — Style References', 'P3', 'Remove reference before generation (simulated: no refs)', {
    brand: 'ichigo', style: 'realistic',
    falCalls: 2, visualCheck: 'Generates from text only (simulated: no refs attached to this run)',
  }),
  T('SR-08', '4 — Style References', 'P3', 'Max references (5)', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Upload button disappears at limit; 6th upload not possible',
  }),
  T('SR-09', '4 — Style References', 'P3', 'Upload error handling', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Error message shown; existing references unaffected',
  }),

  // ── Section 5 — Packaging toggle and types ──────────────────────────────────

  T('PK-01', '5 — Packaging', 'P1', 'Figurine only — no packaging (PM brand)', {
    brand: 'precious_moments', packaging: false, characterDesc: DESC_SPACE,
    falCalls: 1, visualCheck: 'Only figurine generated; no packaging panel',
  }),
  T('PK-02', '5 — Packaging', 'P1', 'PM + Blister Pack packaging', {
    brand: 'precious_moments', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    falCalls: 2, visualCheck: 'PM figurine (1 call) + packaging mockup (1 call) = 2 total',
  }),
  T('PK-03', '5 — Packaging', 'P1', 'Ichigo + Blister Pack packaging', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Ichigo figurine Pass 1 + eye Pass 2 + packaging = 3 total; classic retail blister card',
  }),
  T('PK-04', '5 — Packaging', 'P2', 'Ichigo + Clamshell', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Clamshell', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Full clear hinged case surrounding figurine',
  }),
  T('PK-05', '5 — Packaging', 'P2', 'Ichigo + Window Box', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Window Box', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Cardboard box with die-cut window showing figurine',
  }),
  T('PK-06', '5 — Packaging', 'P2', 'Ichigo + Collector Tin', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Collector Tin', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Premium embossed metal tin aesthetic',
  }),
  T('PK-07', '5 — Packaging', 'P2', 'Ichigo + Open Box', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Open Box', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Display tray / branded insert style',
  }),
  T('PK-08', '5 — Packaging', 'P2', 'Ichigo + Polybag', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Polybag', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Sealed polybag with header card',
  }),

  // ── Section 5b — Package colors ─────────────────────────────────────────────

  T('PK-09', '5 — Packaging', 'P2', 'Custom package color (#FF0000)', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack',
    packageColor: '#FF0000', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Packaging mockup reflects red primary color scheme',
  }),
  T('PK-10', '5 — Packaging', 'P2', 'Custom background color (#000000)', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack',
    packageBgColor: '#000000', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'In-package background is black',
  }),
  T('PK-11', '5 — Packaging', 'P3', 'Both colors customized', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack',
    packageColor: '#22c55e', packageBgColor: '#fef9c3', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Both green primary color and yellow background present in mockup',
  }),

  // ── Section 5c — Package reference images ───────────────────────────────────

  T('PK-12', '5 — Packaging', 'P2', 'Single package reference', {
    skip: SKIP_REFS, falCalls: 3,
    visualCheck: 'Logo/image incorporated into packaging mockup',
  }),
  T('PK-13', '5 — Packaging', 'P3', 'Multiple package refs (up to 4)', {
    skip: SKIP_REFS, falCalls: 3,
    visualCheck: 'All refs incorporated; upload button disappears at limit',
  }),
  T('PK-14', '5 — Packaging', 'P3', 'Package ref PDF', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'PDF renders to image; thumbnail shown; upload succeeds',
  }),

  // ── Section 5d — Package copy structure ─────────────────────────────────────

  T('PK-15', '5 — Packaging', 'P1', 'Package copy structure', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    falCalls: 3,
    visualCheck: 'Packaging mockup generated; copy content (headline/tagline/features) validated via test-copy.mjs',
  }),
  T('PK-16', '5 — Packaging', 'P2', 'Artwork style + packaging', {
    brand: 'ichigo', style: 'artwork', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    falCalls: 3, visualCheck: 'Packaging prompt uses artwork template; artwork figurine inside mockup',
  }),
  T('PK-17', '5 — Packaging', 'P2', 'PM brand + packaging', {
    brand: 'precious_moments', style: 'realistic', packaging: true, packagingLabel: 'Window Box',
    characterDesc: DESC_PM,
    falCalls: 2, visualCheck: 'PM figurine in packaging mockup; sentimental aesthetic throughout',
  }),

  // ── Section 6 — Prompt Override ─────────────────────────────────────────────

  T('PO-01', '6 — Prompt Override', 'P2', 'Prompt editor visible', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Prompt editor panel expands; computed prompts pre-filled',
  }),
  T('PO-02', '6 — Prompt Override', 'P2', 'Figurine prompt reflects current settings', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Prompt text updates to reflect new pose before generating (covered by unit tests)',
  }),
  T('PO-03', '6 — Prompt Override', 'P1', 'Override figurine prompt', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    promptOverride: 'A detailed chibi PVC figurine of a samurai warrior wielding a katana with both hands. Clean neutral grey background. Dramatic side lighting. Collector quality. 2:1 head-to-body ratio. Resin cast, all elements connected to body or base.',
    falCalls: 1, visualCheck: 'Custom prompt used verbatim; output reflects samurai katana scene',
  }),
  T('PO-04', '6 — Prompt Override', 'P1', 'Reset figurine prompt', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Computed prompt restored; "edited" badge disappears',
  }),
  T('PO-05', '6 — Prompt Override', 'P2', 'Override packaging prompt', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    packagingPromptOverride: 'A photorealistic blister pack product mockup on a clean white background. The packaging uses a vibrant orange and dark navy color scheme. Studio product photography lighting. The figurine inside is a space explorer in silver.',
    falCalls: 3, visualCheck: 'Custom packaging prompt used; orange and navy color scheme visible',
  }),
  T('PO-06', '6 — Prompt Override', 'P3', 'Ichigo note in prompt editor', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Note shown about Ichigo eye reference (applied in Pass 2)',
  }),
  T('PO-07', '6 — Prompt Override', 'P3', 'Art ref note in prompt editor', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Note shown: "Art ref active — prompt is intentionally minimal"',
  }),
  T('PO-08', '6 — Prompt Override', 'P3', 'Pass 2 eye apply prompt visible', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Pass 2 eye apply prompt is shown in prompt editor for Ichigo brand; not shown for PM',
  }),

  // ── Section 7 — Refinement & Tweak ─────────────────────────────────────────

  T('RE-01', '7 — Refinement & Tweak', 'P1', 'Refine figurine', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    refineWith: 'change the armor to gleaming gold and add a flowing red cape',
    refineTarget: 'figurine',
    falCalls: 3,
    visualCheck: 'RE-01.png = original; RE-01-refined.png = post-refine with gold armor and red cape',
  }),
  T('RE-02', '7 — Refinement & Tweak', 'P1', 'Refine packaging', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    refineWith: 'make the packaging background deep black with silver star accents',
    refineTarget: 'packaging',
    falCalls: 4,
    visualCheck: 'RE-02-pkg-orig.png = original packaging; RE-02-pkg-refined.png = black background with stars',
  }),
  T('RE-03', '7 — Refinement & Tweak', 'P2', 'Refine with edit prompt (Enter key flow)', {
    brand: 'ichigo', style: 'realistic', characterDesc: DESC_NINJA,
    refineWith: 'add swirling wind effects and falling cherry blossoms around the figure',
    refineTarget: 'figurine',
    falCalls: 3,
    visualCheck: 'RE-03.png = original; RE-03-refined.png = wind and blossom effects added',
  }),
  T('RE-04', '7 — Refinement & Tweak', 'P2', 'Refine button disabled when empty', {
    skip: SKIP_UI, falCalls: 2,
    visualCheck: 'Refine button is disabled when edit input is empty',
  }),
  T('RE-05', '7 — Refinement & Tweak', 'P2', 'Refine preserves other output', {
    brand: 'ichigo', packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_SPACE,
    refineWith: 'add subtle metallic sheen and battle scratches to the armor',
    refineTarget: 'figurine',
    falCalls: 4,
    visualCheck: 'RE-05-pkg.png = packaging unchanged; RE-05.png vs RE-05-refined.png shows figurine change only',
  }),
  T('RE-06', '7 — Refinement & Tweak', 'P3', 'Refine error shown', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Error message shown; original image unchanged; app not stuck in generating state',
  }),

  // ── Section 7b — Tweak ──────────────────────────────────────────────────────

  T('TW-01', '7 — Refinement & Tweak', 'P2', 'Open Tweak for figurine', {
    skip: SKIP_UI, falCalls: 2, visualCheck: 'ImageAdjuster modal opens with figurine loaded',
  }),
  T('TW-02', '7 — Refinement & Tweak', 'P2', 'Open Tweak for packaging', {
    skip: SKIP_UI, falCalls: 3, visualCheck: 'ImageAdjuster modal opens with packaging mockup loaded',
  }),
  T('TW-03', '7 — Refinement & Tweak', 'P1', 'Accept Tweak changes', {
    skip: SKIP_UI, falCalls: 2,
    visualCheck: 'Adjusted image uploaded to Fal storage; URL updates; Refine still works on tweaked image',
  }),
  T('TW-04', '7 — Refinement & Tweak', 'P3', 'Close Tweak without accepting', {
    skip: SKIP_UI, falCalls: 2, visualCheck: 'Original image unchanged; modal closes cleanly',
  }),
  T('TW-05', '7 — Refinement & Tweak', 'P3', 'Tweak then refine', {
    skip: SKIP_UI, falCalls: 3, visualCheck: 'Refine operates on tweaked image URL, not original',
  }),

  // ── Section 8 — Cross-Product Scenarios ─────────────────────────────────────

  T('XP-01', '8 — Cross-Product', 'P1', 'Full Ichigo flow', {
    brand: 'ichigo', style: 'realistic',
    posePrompt: 'bold heroic stance with fist raised',
    baseHint: 'volcanic crater with glowing lava fissures',
    packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_WARRIOR,
    falCalls: 3,
    visualCheck: 'Figurine Pass 1 + eye Pass 2 + packaging; Ichigo eye style; volcanic base',
  }),
  T('XP-02', '8 — Cross-Product', 'P1', 'Full PM flow', {
    brand: 'precious_moments', style: 'realistic',
    posePrompt: DEFAULT_POSE,
    baseHint: '',
    packaging: true, packagingLabel: 'Window Box', characterDesc: DESC_PM,
    falCalls: 2,
    visualCheck: 'PM aesthetic throughout figurine and packaging; no Ichigo eye step',
  }),
  T('XP-03', '8 — Cross-Product', 'P2', 'Artwork + PM + Collector Tin', {
    brand: 'precious_moments', style: 'artwork', packaging: true, packagingLabel: 'Collector Tin',
    characterDesc: DESC_PM,
    falCalls: 2, visualCheck: 'PM illustration art inside a premium tin mockup',
  }),
  T('XP-04', '8 — Cross-Product', 'P2', 'Ichigo + art reference + elaborate base', {
    skip: SKIP_REFS, falCalls: 2,
    visualCheck: 'Art refs in Pass 1; Ichigo eyes applied in Pass 2; elaborate enchanted forest base',
  }),
  T('XP-05', '8 — Cross-Product', 'P1', 'Figurine only (no packaging)', {
    brand: 'ichigo', packaging: false, characterDesc: DESC_WARRIOR,
    falCalls: 2, visualCheck: 'Only figurine generated (Pass 1 + eye Pass 2); no packaging panel shown',
  }),
  T('XP-06', '8 — Cross-Product', 'P2', 'Complex pose and base', {
    brand: 'ichigo',
    posePrompt: 'mid-leap with sword raised overhead, cape billowing outward',
    baseHint: 'elaborate enchanted forest clearing with glowing mushrooms and roots',
    packaging: true, packagingLabel: 'Blister Pack', characterDesc: DESC_WARRIOR,
    falCalls: 3, visualCheck: 'Complex pose and rich base; figurine and packaging both populated',
  }),
  T('XP-07', '8 — Cross-Product', 'P2', 'Minimal — empty pose and base', {
    brand: 'ichigo', posePrompt: '', baseHint: '',
    packaging: false, characterDesc: DESC_WARRIOR,
    falCalls: 2, visualCheck: 'AI chooses pose and base freely; minimal directives',
  }),
  T('XP-08', '8 — Cross-Product', 'P2', 'Ichigo + art ref + package refs', {
    skip: SKIP_REFS, falCalls: 3,
    visualCheck: 'Figurine uses art style; Ichigo eyes in Pass 2; packaging mockup incorporates logos',
  }),

  // ── Section 9 — Input Validation & Edge Cases ────────────────────────────

  T('EG-01', '9 — Edge Cases', 'P1', 'Empty character description', {
    skip: SKIP_UI, falCalls: 0, visualCheck: 'Generate button disabled when description is empty',
  }),
  T('EG-02', '9 — Edge Cases', 'P2', 'Max-length description (600 chars)', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: ('a brave warrior in gleaming golden armor with a flowing crimson cape, wielding a massive enchanted sword that crackles with blue lightning, standing atop a crumbling stone parapet at dusk with a stormy sky behind and ravens circling overhead — their eyes glow a faint violet and their expression carries the weight of ten thousand battles fought and a thousand more yet to come').slice(0, MAX_DESC_LENGTH),
    falCalls: 2, visualCheck: 'Accepted and generates correctly; rich description elements visible',
  }),
  T('EG-03', '9 — Edge Cases', 'P1', 'Description with special characters', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: 'a warrior with <fierce> energy and "bold" determination & an unyielding spirit',
    falCalls: 2, visualCheck: 'Generation proceeds; no crash from angle brackets or quotes in description',
  }),
  T('EG-04', '9 — Edge Cases', 'P2', 'Very short description', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: 'cat',
    falCalls: 2, visualCheck: 'Generates a minimal cat figurine from single-word description',
  }),
  T('EG-05', '9 — Edge Cases', 'P2', 'Base hint at max length (100 chars)', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    baseHint: 'ancient stone temple ruins covered in glowing vines with crumbling pillars and scattered artifacts'.slice(0, MAX_FIELD_LENGTH),
    falCalls: 2, visualCheck: 'Base hint accepted and reflected in the figurine base',
  }),
  T('EG-06', '9 — Edge Cases', 'P1', 'Session API key reset', {
    skip: SKIP_UI, falCalls: 0, visualCheck: 'Returns to setup screen; re-entry required',
  }),
  T('EG-07', '9 — Edge Cases', 'P3', 'Generation error shown', {
    skip: SKIP_UI, falCalls: 0,
    visualCheck: 'Error box shown; status step turns red; app not stuck in generating state; can retry',
  }),
  T('EG-08', '9 — Edge Cases', 'P2', 'posePrompt at max length (100 chars)', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    posePrompt: 'charging forward with sword raised, cape trailing behind, feet barely touching the ground'.slice(0, MAX_FIELD_LENGTH),
    falCalls: 2, visualCheck: 'Max-length pose hint accepted; charging pose visible',
  }),
  T('EG-09', '9 — Edge Cases', 'P2', 'posePrompt with special characters', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    posePrompt: 'arms crossed & chin raised — "defiant" stance',
    falCalls: 2, visualCheck: 'Generation proceeds; special chars in posePrompt sanitized correctly',
  }),
  T('EG-10', '9 — Edge Cases', 'P3', 'Eye pass skipped when EYE_URL absent', {
    brand: 'ichigo', style: 'realistic',
    characterDesc: DESC_WARRIOR,
    falCalls: 1, visualCheck: 'If run without EYE_URL: only 1 call made; no eye pass attempted',
  }),
]

// ── Fal helper ────────────────────────────────────────────────────────────────

const FAL_MAX_ATTEMPTS = 3
const FAL_RETRY_DELAY_MS = 2000

async function falCall(modelId, input, label = '') {
  let lastError
  for (let attempt = 1; attempt <= FAL_MAX_ATTEMPTS; attempt++) {
    try {
      if (attempt > 1) {
        log.warn(`Retry ${attempt - 1}/${FAL_MAX_ATTEMPTS - 1} — ${label || modelId}`)
        await sleep(FAL_RETRY_DELAY_MS)
      }
      return await fal.subscribe(modelId, {
        input,
        logs: false,
        onQueueUpdate: update => {
          if (update.status === 'IN_QUEUE')         process.stdout.write(` [queue:${update.queue_position}]`)
          else if (update.status === 'IN_PROGRESS') process.stdout.write(' [running]')
        },
      })
    } catch (err) {
      log.error(`Fal attempt ${attempt}/${FAL_MAX_ATTEMPTS} failed: [${err.status ?? 'ERR'}] ${err.message}`)
      lastError = err
    }
  }
  throw new Error(`Fal call failed after ${FAL_MAX_ATTEMPTS} attempts — ${lastError?.message}`)
}

async function downloadImage(url, filepath) {
  let res
  try {
    res = await fetch(url)
  } catch (err) {
    throw new Error(`Network error fetching image: ${err.message}`)
  }
  if (!res.ok) throw new Error(`Image download failed: HTTP ${res.status} — ${url.slice(0, 80)}`)
  let buf
  try {
    buf = Buffer.from(await res.arrayBuffer())
  } catch (err) {
    throw new Error(`Failed to read image response body: ${err.message}`)
  }
  try {
    writeFileSync(filepath, buf)
    log.debug(`Saved ${filepath}`)
  } catch (err) {
    throw new Error(`Failed to write image to disk at ${filepath}: ${err.message}`)
  }
}

// ── Prompt building ───────────────────────────────────────────────────────────

function buildFigPrompt(tc) {
  try {
    if (tc.promptOverride) return sanitizeInput(tc.promptOverride, MAX_DESC_LENGTH * 4)
    const safeDesc = sanitizeInput(tc.characterDesc, MAX_DESC_LENGTH)
    return buildFigurinePrompt(
      safeDesc, tc.style, tc.brand, false,
      sanitizeField(tc.posePrompt), sanitizeField(tc.baseHint),
    )
  } catch (err) {
    throw new Error(`Figurine prompt build failed for ${tc.id}: ${err.message}`)
  }
}

function buildPkgPrompt(tc) {
  try {
    if (tc.packagingPromptOverride) return sanitizeInput(tc.packagingPromptOverride, MAX_DESC_LENGTH * 4)
    const safeDesc = sanitizeInput(tc.characterDesc, MAX_DESC_LENGTH)
    return buildPackagingPrompt(
      safeDesc, tc.style,
      tc.packagingLabel, tc.packageColor, tc.packageBgColor,
    )
  } catch (err) {
    throw new Error(`Packaging prompt build failed for ${tc.id}: ${err.message}`)
  }
}

// ── Test runner ───────────────────────────────────────────────────────────────

async function runTest(tc, outDir) {
  const isIchigo  = tc.brand === 'ichigo'
  const hasEyeRef = isIchigo && !!EYE_URL
  const figPrompt = buildFigPrompt(tc)

  // ── DRY RUN ────────────────────────────────────────────────────────────────
  if (DRY_RUN) {
    const line = '─'.repeat(60)
    console.log(`\n${line}`)
    console.log(`[${tc.id}] ${tc.desc}  (${tc.priority})`)
    console.log(`  brand=${tc.brand}  style=${tc.style}`)
    console.log(`  posePrompt="${tc.posePrompt}"`)
    console.log(`  baseHint="${tc.baseHint}"`)
    console.log(`  Pass1=GENERATE  Pass2=${hasEyeRef ? 'EYE-APPLY (' + EYE_URL.slice(0, 40) + '…)' : 'SKIP (no EYE_URL)'}`)
    console.log()
    console.log('  FIGURINE PROMPT (first 400 chars):')
    console.log('  ' + figPrompt.slice(0, 400).replace(/\n/g, '\n  ') + (figPrompt.length > 400 ? '…' : ''))
    if (tc.packaging) {
      const pkgPrompt = buildPkgPrompt(tc)
      console.log()
      console.log('  PACKAGING PROMPT (first 300 chars):')
      console.log('  ' + pkgPrompt.slice(0, 300).replace(/\n/g, '\n  ') + (pkgPrompt.length > 300 ? '…' : ''))
    }
    if (tc.refineWith) {
      console.log()
      console.log(`  REFINE (target: ${tc.refineTarget}): "${tc.refineWith}"`)
    }
    return { id: tc.id, status: 'dry-run' }
  }

  // ── LIVE RUN ───────────────────────────────────────────────────────────────

  // Pass 1 — generate figurine (text-only, no eye ref)
  const figLabel = `[${tc.id}] figurine`
  process.stdout.write(`  ${figLabel}...`)
  const figResult = await falCall(
    FAL_GENERATE,
    { prompt: figPrompt, aspect_ratio: '1:1' },
    figLabel,
  )
  let figurineUrl = figResult?.data?.images?.[0]?.url
  if (!figurineUrl) throw new Error(`[${tc.id}] No figurine image URL returned from Fal`)
  console.log(' ✓')

  await downloadImage(figurineUrl, join(outDir, `${tc.id}.png`))

  try {
    writeFileSync(join(outDir, `${tc.id}.prompt.txt`), figPrompt)
    log.debug(`[${tc.id}] Prompt saved`)
  } catch (err) {
    log.warn(`[${tc.id}] Could not save prompt file: ${err.message}`)
  }

  // Pass 2 — apply Ichigo eye ref (separate Fal edit call, only when EYE_URL available)
  if (hasEyeRef) {
    const eyeLabel = `[${tc.id}] eye-apply`
    process.stdout.write(`  ${eyeLabel}...`)
    const eyePrompt = buildEyeApplyPrompt()
    const eyeResult = await falCall(FAL_EDIT, {
      prompt: eyePrompt,
      image_urls: [figurineUrl, EYE_URL],
      aspect_ratio: '1:1',
    }, eyeLabel)
    const eyeUrl = eyeResult?.data?.images?.[0]?.url
    if (!eyeUrl) throw new Error(`[${tc.id}] No eye-apply image URL returned from Fal`)
    console.log(' ✓')
    await downloadImage(eyeUrl, join(outDir, `${tc.id}-eye.png`))
    figurineUrl = eyeUrl  // downstream steps (packaging, refine) use the eye-applied image
  }

  let packagingUrl = null

  // Step 3 — generate packaging (if needed)
  if (tc.packaging && tc.packagingLabel) {
    const pkgPrompt = buildPkgPrompt(tc)
    const pkgLabel  = `[${tc.id}] packaging`
    process.stdout.write(`  ${pkgLabel}...`)
    const pkgResult = await falCall(FAL_EDIT, {
      prompt: pkgPrompt,
      image_urls: [figurineUrl],
      aspect_ratio: '3:4',
    }, pkgLabel)
    packagingUrl = pkgResult?.data?.images?.[0]?.url
    if (!packagingUrl) throw new Error(`[${tc.id}] No packaging image URL returned from Fal`)
    console.log(' ✓')
    await downloadImage(packagingUrl, join(outDir, `${tc.id}-pkg.png`))
  }

  // Step 4 — refine (if needed)
  if (tc.refineWith) {
    const refTarget  = tc.refineTarget || 'figurine'
    const refSrcUrl  = refTarget === 'packaging' ? packagingUrl : figurineUrl
    const refAspect  = refTarget === 'packaging' ? '3:4' : '1:1'
    const origSuffix = refTarget === 'packaging' ? '-pkg-orig' : '-orig'
    const refSuffix  = refTarget === 'packaging' ? '-pkg-refined' : '-refined'

    if (!refSrcUrl) throw new Error(`[${tc.id}] Cannot refine ${refTarget}: upstream image URL is missing`)

    // Save a copy of the pre-refine image for easy before/after comparison
    await downloadImage(refSrcUrl, join(outDir, `${tc.id}${origSuffix}.png`))

    const refInstruction = `Make only this one targeted change and preserve everything else in the image exactly as it appears: ${tc.refineWith}`
    const refLabel = `[${tc.id}] refine ${refTarget}`
    process.stdout.write(`  ${refLabel}...`)
    const refResult = await falCall(FAL_EDIT, {
      prompt: refInstruction,
      image_urls: [refSrcUrl],
      aspect_ratio: refAspect,
    }, refLabel)
    const refinedUrl = refResult?.data?.images?.[0]?.url
    if (!refinedUrl) throw new Error(`[${tc.id}] No refined image URL returned from Fal`)
    console.log(' ✓')
    await downloadImage(refinedUrl, join(outDir, `${tc.id}${refSuffix}.png`))

    // For figurine-refine tests that also have packaging: save the unchanged packaging
    // so the tester can confirm it was not affected
    if (refTarget === 'figurine' && packagingUrl) {
      await downloadImage(packagingUrl, join(outDir, `${tc.id}-pkg-unchanged.png`))
    }
  }

  log.debug(`[${tc.id}] Test complete`)
  return { id: tc.id, status: 'pass' }
}

// ── Summary writer ────────────────────────────────────────────────────────────

function writeSummary(outDir, results, runnable, skipped) {
  const ts = new Date().toISOString()
  const resultMap = new Map(results.map(r => [r.id, r]))

  const lines = [
    `# Figurine Studio — Test Run`,
    ``,
    `**Date:** ${ts}`,
    `**Mode:** ${DRY_RUN ? 'Dry run' : 'Live'}`,
    `**Filter:** ${FILTER_RAW || '(all)'}`,
    ``,
    `## Results`,
    ``,
    `| ID | Section | Description | Priority | Status | Files |`,
    `|---|---|---|---|---|---|`,
  ]

  for (const tc of runnable) {
    const r = resultMap.get(tc.id)
    const status = !r ? '?' : r.status === 'pass' ? '✓' : r.status === 'fail' ? '✗' : '~'
    const files = [
      `[fig](${tc.id}.png)`,
      tc.brand === 'ichigo' && EYE_URL                                        ? `[eye](${tc.id}-eye.png)` : null,
      tc.packaging                                                             ? `[pkg](${tc.id}-pkg.png)` : null,
      tc.refineWith && tc.refineTarget !== 'packaging' ? `[orig](${tc.id}-orig.png) → [refined](${tc.id}-refined.png)` : null,
      tc.refineWith && tc.refineTarget === 'packaging' ? `[pkg-orig](${tc.id}-pkg-orig.png) → [pkg-refined](${tc.id}-pkg-refined.png)` : null,
      tc.refineWith && tc.refineTarget === 'figurine' && tc.packaging ? `[pkg-unchanged](${tc.id}-pkg-unchanged.png)` : null,
    ].filter(Boolean).join(' ')
    const error = r?.error ? ` ⚠ ${r.error}` : ''
    lines.push(`| ${tc.id} | ${tc.section} | ${tc.desc} | ${tc.priority} | ${status}${error} | ${files} |`)
  }

  lines.push(``, `## Skipped`, ``, `| ID | Description | Reason |`, `|---|---|---|`)
  for (const tc of skipped) {
    lines.push(`| ${tc.id} | ${tc.desc} | ${tc.skip} |`)
  }

  lines.push(``, `## Visual Check Notes`, ``)
  for (const tc of runnable) {
    if (tc.visualCheck) lines.push(`- **${tc.id}**: ${tc.visualCheck}`)
  }

  if (!DRY_RUN && EYE_URL === '') {
    lines.push(``, `## Ichigo Eye Reference`, ``)
    lines.push(`Ichigo brand tests in this run generated WITHOUT the eye reference (no ICHIGO_EYE_URL was set).`)
    lines.push(`Pass 2 (eye apply) was skipped for all Ichigo tests — only Pass 1 (text-only figurine) ran.`)
    lines.push(`To get full eye-quality results: run \`ICHIGO_EYE_URL=<url> node test-harness.mjs\``)
    lines.push(`Pre-upload the eye ref image once to Fal storage and store the resulting URL in that env var.`)
  }

  try {
    writeFileSync(join(outDir, 'summary.md'), lines.join('\n'))
    log.debug(`summary.md written`)
  } catch (err) {
    log.error(`Failed to write summary.md: ${err.message}`)
    // Non-fatal — results are already in run.log and console output
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  // Guard: need API key for live runs
  if (!DRY_RUN && !FAL_KEY) {
    log.error('FAL_KEY env var or --key <key> is required for live runs.')
    log.error('Use --dry-run to preview prompts and costs without an API key.')
    process.exit(1)
  }

  // Filter test cases
  const filter     = FILTER_RAW.trim().toUpperCase()
  const priorities = filter.split(',').filter(s => /^P[123]$/.test(s))
  const ids        = filter.split(',').map(s => s.trim()).filter(s => !/^P[123]$/.test(s) && s.length > 0)

  let tests = [...TEST_CASES]
  if (priorities.length > 0) tests = tests.filter(t => priorities.includes(t.priority))
  if (ids.length > 0)        tests = tests.filter(t => ids.includes(t.id))

  const runnable = tests.filter(t => !t.skip)
  const skipped  = tests.filter(t =>  t.skip)

  const totalFalCalls = runnable.reduce((n, t) => n + t.falCalls, 0)
  const totalCost     = (totalFalCalls * COST_PER_CALL).toFixed(2)

  // Banner
  console.log()
  console.log('╔══════════════════════════════════════════════════════╗')
  console.log('║       Figurine Studio — Test Harness                 ║')
  console.log('╚══════════════════════════════════════════════════════╝')
  console.log()
  console.log(`  Mode     : ${DRY_RUN ? 'DRY RUN (no API calls)' : 'LIVE'}`)
  console.log(`  Filter   : ${FILTER_RAW || '(all)'}`)
  console.log(`  Runnable : ${runnable.length} tests`)
  console.log(`  Skipped  : ${skipped.length} tests  (${skipped.filter(t => t.skip === SKIP_UI).length} UI-only, ${skipped.filter(t => t.skip === SKIP_REFS).length} require refs)`)
  console.log(`  Fal cost : ${totalFalCalls} calls × $${COST_PER_CALL} = $${totalCost}`)

  if (EYE_URL) {
    console.log(`  Eye ref  : PROVIDED — Ichigo Pass 2 eye-apply will run for each Ichigo test`)
  } else {
    console.log(`  Eye ref  : NONE — Ichigo Pass 2 eye-apply will be skipped (text-only Pass 1 only)`)
    console.log(`             Set ICHIGO_EYE_URL env var or --ichigo-eye-url to enable`)
    console.log(`             falCalls counts assume eye pass runs; actual calls will be fewer`)
  }
  console.log()

  if (skipped.length > 0) {
    console.log('  Skipped:')
    for (const t of skipped) {
      console.log(`    [${t.id}] ${t.desc}  (${t.skip})`)
    }
    console.log()
  }

  if (runnable.length === 0) {
    console.log('  No tests to run.')
    return
  }

  // Cost confirmation
  if (!SKIP_CONFIRM && !DRY_RUN) {
    const { createInterface } = await import('readline')
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const answer = await new Promise(resolve => {
      rl.question(`  Proceed with ${runnable.length} tests ($${totalCost})? [y/N] `, ans => {
        rl.close()
        resolve(ans.trim().toLowerCase())
      })
    })
    if (answer !== 'y') {
      console.log('  Aborted.')
      return
    }
    console.log()
  }

  // Create output directory
  const runId  = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const outDir = join(OUT_DIR_BASE, `run-${runId}`)
  if (!DRY_RUN) {
    try {
      mkdirSync(outDir, { recursive: true })
    } catch (err) {
      log.error(`Failed to create output directory ${outDir}: ${err.message}`)
      process.exit(1)
    }
    initLogFile(outDir)
    log.info(`Run started — output: ${outDir}`)
    console.log(`  Output: ${outDir}`)
    console.log()
    fal.config({ credentials: FAL_KEY })
  }

  // Run tests
  const results = []
  let passed = 0, failed = 0

  for (const tc of runnable) {
    try {
      const result = await runTest(tc, outDir)
      results.push({ ...result, desc: tc.desc, priority: tc.priority })
      if (result.status === 'pass') passed++
    } catch (err) {
      log.error(`[${tc.id}] FAILED: ${err.message}`)
      results.push({ id: tc.id, desc: tc.desc, priority: tc.priority, status: 'fail', error: err.message })
      failed++
    }
  }

  // Summary
  console.log()
  console.log('══════════════════════════════════════════════════════')
  if (DRY_RUN) {
    console.log(`  Dry run complete — ${runnable.length} prompts printed, 0 Fal calls made`)
  } else {
    console.log(`  Results: ${passed} passed  ${failed} failed  (${runnable.length} total)`)
    if (failed > 0) {
      console.log()
      console.log('  Failed:')
      for (const r of results.filter(r => r.status === 'fail')) {
        console.log(`    [${r.id}] ${r.desc}: ${r.error}`)
      }
    }
    writeSummary(outDir, results, runnable, skipped)
    console.log(`  Summary: ${join(outDir, 'summary.md')}`)
  }
  console.log()

  process.exit(failed > 0 ? 1 : 0)
}

main().catch(err => {
  log.error(`Fatal: ${err.message}`)
  if (VERBOSE) log.error(err.stack)
  process.exit(1)
})
