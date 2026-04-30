# Figurine Studio — Manual Test Plan

> **Cost rate:** $0.08 per Fal image generation call.
> Each test row notes how many Fal calls it consumes. Fal storage uploads (reference upload, Tweak accept, packaging example PDF) are free. OpenRouter copy calls are free-tier.

---

## Configuration Space

| Variable | Options | Count |
| --- | --- | --- |
| Figurine Brand | Ichigo, Precious Moments | 2 |
| Style | Realistic, Artwork | 2 |
| Pose | Free text (pre-filled default) | — |
| Base | Free text (pre-filled default) | — |
| Style References | None, 1 ref, Multiple refs | 3 |
| Packaging | Not generated, Generated (post-figurine) | 2 |
| Package Colors | Package color, Background color | varies |
| Package References | 0–4 logos/images | varies |

This plan covers meaningful cross-product scenarios through targeted cases and edge cases. Priority: **P1** = must test every release, **P2** = test when related features change, **P3** = periodic / regression.

**Generation flow (two separate steps):**

Packaging is always generated AFTER the figurine, not alongside it. The user clicks **Generate Figurine** first, then clicks **Generate Packaging** in the output panel once the figurine is ready.

**Fal call convention:**

- Figurine only, non-Ichigo: **1 call**
- Figurine only, Ichigo: **2 calls** (Pass 1: figurine; Pass 2: eye apply)
- Packaging step (always 2 calls): packaging spec + packaging mockup
- Full run, non-Ichigo + packaging: **3 calls** total
- Full run, Ichigo + packaging: **4 calls** total
- Refine (figurine, packaging spec, or packaging mockup): **1 call each**
- Tweak (canvas edit + accept): **0 generation calls** (storage upload only)

**Ichigo two-pass flow:**
Pass 1 generates the figurine without any eye reference. Pass 2 sends `[figurineUrl, ichigoEyeUrl]` to `buildEyeApplyPrompt()` which applies the Ichigo teardrop eye design. The eye PDF is never part of Pass 1.

**Status log shape:**
- PM figurine only: Generating figurine → Figurine ready! (2 steps)
- Ichigo figurine only: Uploading references → Generating figurine → Applying Ichigo eyes → Figurine ready! (4 steps)
- Packaging step (any brand): Uploading packaging reference → Writing package copy → Rendering packaging spec → Rendering packaging mockup → Packaging complete! (5 steps; status log resets when packaging starts)
- Full run PM: figurine log (2) then packaging log (5)
- Full run Ichigo: figurine log (4) then packaging log (5)

---

## Section 1 — Figurine Brand Style

Tests that the brand selector drives the correct visual style, prompt path, and status log.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| FB-01 | Ichigo realistic baseline | Brand: Ichigo, Style: Realistic, Packaging: **Disabled** | PVC figurine photograph; chibi proportions; matte finish; Ichigo teardrop eye design applied in Pass 2; 4-step status log | 2 |
| FB-02 | Ichigo artwork baseline | Brand: Ichigo, Style: Artwork, Packaging: **Disabled** | Illustrated character art; chibi proportions; matte finish; Ichigo eyes from Pass 2 | 2 |
| FB-03 | Precious Moments realistic baseline | Brand: Precious Moments, Style: Realistic, Packaging: **Disabled** | Soft ceramic figurine; matte pastel palette; PM eye style; 2-step status log (no upload step, no eye apply step) | 1 |
| FB-04 | Precious Moments artwork baseline | Brand: Precious Moments, Style: Artwork, Packaging: **Disabled** | Soft-linework PM illustration; no eye apply step in status log | 1 |
| FB-05 | Brand switch mid-session | Generate Ichigo → switch to PM → generate again | Second generation uses PM style; status log shows no eye upload or eye apply steps in second run | 3 |

**Section 1 total: 5 tests, 9 calls — $0.72**
**P1: FB-01, FB-03 | P2: FB-02, FB-04 | P3: FB-05**

---

## Section 2 — Pose

Tests that the free-text pose field is reflected in the generated figurine's body language.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| P-01 | Default pose pre-fill | Pose: leave at default | Figurine generated with casual confident stance matching the default text | 1 |
| P-02 | Custom action pose | Pose: "mid-leap, one arm raised, cape billowing" | Dynamic airborne pose; clear sense of motion | 1 |
| P-03 | Custom attitude pose | Pose: "arms folded, chin tilted up, one eyebrow raised" | Confident crossed-arms stance with expressive face | 1 |
| P-04 | Pose contrast | Generate with "mid-sprint, leaning forward" then "sitting cross-legged, relaxed" (same desc, all else equal) | Clear perceptible difference in body language between the two | 2 |
| P-05 | Pose field cleared | Clear the Pose field entirely → Generate | Generation proceeds; no Pose directive in prompt; AI chooses pose freely | 1 |

**Section 2 total: 5 tests, 6 calls — $0.48**
**P1: P-01, P-02, P-03 | P2: P-04, P-05**

---

## Section 3 — Base Design

Tests that the free-text base field is reflected in the figurine's base.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| BD-01 | Default base pre-fill | Base: leave at default | Base generated; simple and thematically appropriate to the character | 1 |
| BD-02 | Custom theme base | Base: "Gotham rooftop with gargoyle detail" | Base references Gotham rooftop theme | 1 |
| BD-03 | Base matches character | Character: "arctic explorer", Base: "icy tundra with cracked ice" | Base environment matches character theme coherently | 1 |
| BD-04 | Base field cleared | Clear the Base field entirely → Generate | Generation proceeds; no Base directive in prompt; AI decides freely | 1 |
| BD-05 | Max-length base (100 chars) | Base: 100-character string | Accepted; reflected in base design | 1 |

**Section 3 total: 5 tests, 5 calls — $0.40**
**P1: BD-01, BD-02 | P2: BD-03, BD-04, BD-05**

---

## Section 4 — Style References

Tests that an uploaded reference image guides the visual style of the generated figurine. Only one reference image is supported; it is uploaded via drag-and-drop or click.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| SR-01 | No reference | References: none | Figurine generated from text prompt only; text-only endpoint used | 1 |
| SR-02 | Single art reference (click upload) | Click dropzone → select image | Figurine visual style influenced by reference; edit endpoint used; thumbnail shown | 1 |
| SR-03 | Single art reference (drag and drop) | Drag image onto dropzone | Same as SR-02; drag-over highlight appears during drag | 1 |
| SR-04 | Reference + Ichigo brand | Brand: Ichigo, Reference: 1 image | Pass 1 uses edit endpoint with art ref only (no eye PDF); Pass 2 applies Ichigo eyes separately; status log shows 5 steps | 2 |
| SR-05 | Reference + PM brand | Brand: Precious Moments, Reference: 1 image | PM directive applied; no eye apply step in status log | 1 |
| SR-06 | PDF reference upload | Drag a PDF file onto dropzone | PDF renders to image; upload succeeds; thumbnail visible | 0 (no generation) |
| SR-07 | Remove reference before generation | Upload ref → Remove → Generate | Dropzone reappears; generates from text only; text-only endpoint used | 1 |
| SR-08 | Replace reference | Upload ref → Remove → upload different ref → Generate | Second reference used for generation | 1 |
| SR-09 | Upload error handling | Upload a corrupted file | Error message shown; dropzone reappears for retry | 0 (no generation) |

**Section 4 total: 9 tests, 6 calls — $0.48**
**P1: SR-01, SR-02, SR-04 | P2: SR-03, SR-05, SR-06 | P3: SR-07, SR-08, SR-09**

---

## Section 5 — Packaging

Tests the post-figurine packaging flow, package colors, logo references, and output panel structure. Packaging is always generated AFTER the figurine by clicking **Generate Packaging** in the output panel. Packaging type is always **Window Box** (hardcoded).

### 5a — Post-figurine packaging flow

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| PK-01 | Figurine only, no packaging | Brand: PM, do not click Generate Packaging | Only figurine (01) shown; "Package This Figurine" CTA visible; no Copy / Spec / Mockup panels | 1 |
| PK-02 | Generate packaging after figurine — PM | Brand: PM → Generate Figurine → Generate Packaging | 4 output panels: 01 Figurine, ◈ CTA (disappears while generating), 02 Package Copy, 03 Packaging Spec, 04 Packaging Mockup; 5-step packaging status log | 3 |
| PK-03 | Generate packaging after figurine — Ichigo | Brand: Ichigo → Generate Figurine → Generate Packaging | Same 4 panels; figurine has Ichigo eyes applied before packaging step; 5-step packaging log | 4 |
| PK-04 | Regenerate packaging | Generate packaging → change color → Generate Packaging again | Packaging outputs replace previous; figurine unchanged | +2 |

### 5b — Package colors

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| PK-05 | Custom package color | Package Color: #FF0000 (red) → Generate Packaging | Spec and mockup reflect red primary color scheme | 3 |
| PK-06 | Custom background color | Background Color: #000000 (black) → Generate Packaging | In-package background is black in spec and mockup | 3 |
| PK-07 | Both colors customized | Package Color: #22c55e, Background Color: #fef9c3 → Generate Packaging | Both colors present in spec and mockup | 3 |

### 5c — Package logo references

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| PK-08 | Single logo reference | 1 logo uploaded in sidebar → Generate Packaging | Logo/image incorporated into spec and mockup near UPC / back-bottom panel | 3 |
| PK-09 | Multiple logo refs (up to 4) | 4 logos uploaded → Generate Packaging | All refs sent; mockup incorporates logos at back-bottom; upload button disappears at limit | 3 |
| PK-10 | Logo ref as PDF | Upload PDF as logo ref | PDF renders to image; thumbnail shown; upload succeeds | 0 (no generation) |

### 5d — Package copy and style variants

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| PK-11 | Package copy structure | Any packaging generation (see PK-02) | Copy card (02) shows: headline (ALL CAPS ≤6 words), tagline (≤12 words), 2–3 sentence description, 3 features, age rating | included in PK-02 |
| PK-12 | Artwork style + packaging | Style: Artwork → Generate Figurine → Generate Packaging | Packaging prompt uses artwork template; all 4 panels populated | 3 |

**Section 5 total: 12 tests, 28 calls — $2.24**
**P1: PK-01, PK-02, PK-03, PK-11 | P2: PK-04, PK-05, PK-08, PK-12 | P3: PK-06, PK-07, PK-09, PK-10**

---

## Section 6 — Prompt Override (Advanced)

Tests the manual prompt editor. Three prompts are always editable: Figurine, Packaging spec, Packaging mockup.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| PO-01 | Prompt editor visible | Click "View / edit prompts" | Prompt editor panel expands; figurine prompt pre-filled; packaging spec and mockup prompts always shown | 0 |
| PO-02 | Prompt reflects current settings | Change Pose text → open prompt editor | Figurine prompt text updates to reflect new pose before generating | 0 |
| PO-03 | Override figurine prompt | Edit figurine prompt → Generate Figurine | Custom prompt used; "edited" badge appears on toggle | 2 (Ichigo) |
| PO-04 | Reset figurine prompt | Override prompt → click "Reset to default" | Computed prompt restored; badge disappears | 0 |
| PO-05 | Override packaging spec prompt | Edit packaging spec prompt → Generate Figurine → Generate Packaging | Custom spec prompt sent to Fal in packaging step | 4 (Ichigo + packaging) |
| PO-06 | Override packaging mockup prompt | Edit packaging mockup prompt → Generate Figurine → Generate Packaging | Custom mockup prompt sent to Fal in packaging step | 4 (Ichigo + packaging) |
| PO-07 | Ichigo note in prompt editor | Brand: Ichigo, prompt editor open | Note shown: "Pass 1 generates the figurine. Pass 2 applies the Ichigo eye design from the reference PDF." | 0 |
| PO-08 | Art ref active label | Upload a reference, open prompt editor | Figurine prompt header shows "(art refs active)" | 0 |

**Section 6 total: 8 tests, ~6 calls — $0.48**
**P1: PO-03, PO-04 | P2: PO-01, PO-02, PO-05, PO-07 | P3: PO-06, PO-08**

---

## Section 7 — Image Refinement and Tweak

Tests the post-generation Refine (AI edit) and Tweak (canvas edit) flows. All three image outputs (figurine, packaging spec, packaging mockup) support both operations.

### 7a — Refine

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| RE-01 | Refine figurine | Generate figurine → type edit prompt → click Refine | New figurine image returned; edit prompt field cleared | 2 (1 gen + 1 refine, non-Ichigo) |
| RE-02 | Refine packaging spec (03) | Generate Figurine → Generate Packaging → type edit prompt → Refine packaging spec | New packaging spec image returned; figurine and mockup unchanged | 4 (3 gen + 1 refine) |
| RE-03 | Refine packaging mockup (04) | Generate Figurine → Generate Packaging → type edit prompt → Refine packaging mockup | New packaging mockup returned; figurine and spec unchanged | 4 (3 gen + 1 refine) |
| RE-04 | Enter key submits refine | Generate Figurine → type edit prompt → press Enter | Refinement triggered without clicking Refine button | 1 (gen only) |
| RE-05 | Refine button disabled when empty | Edit input empty | Refine button is disabled | 1 (gen only) |
| RE-06 | Refine preserves other outputs | Generate Figurine → Generate Packaging → Refine figurine | Only figurine updates; packaging spec, mockup, and copy unchanged | 4 (3 gen + 1 refine) |
| RE-07 | Refine error shown | Trigger network failure on refine | Error message shown below edit row; original image unchanged | 1 (gen only) |

### 7b — Tweak (canvas editor)

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| TW-01 | Open Tweak for figurine | Generate figurine → click ◈ Tweak | ImageAdjuster modal opens with figurine loaded | 1 (gen only) |
| TW-02 | Open Tweak for packaging spec | Generate Figurine → Generate Packaging → click ◈ Tweak on spec | ImageAdjuster modal opens with packaging spec loaded | 3 (gen only) |
| TW-03 | Open Tweak for packaging mockup | Generate Figurine → Generate Packaging → click ◈ Tweak on mockup | ImageAdjuster modal opens with packaging mockup loaded | 3 (gen only) |
| TW-04 | Accept Tweak changes | Open Tweak → make canvas edit → Accept Changes | Adjusted image uploaded to Fal storage; figurine/spec/mockup URL updates; Refine still works on tweaked image | 1 (gen only, tweak upload is free) |
| TW-05 | Close Tweak without accepting | Open Tweak → click close/cancel | Original image unchanged; modal closes | 1 (gen only) |

**Section 7 total: 12 tests, ~22 calls — $1.76**
**P1: RE-01, RE-02, TW-04 | P2: RE-03, RE-04, RE-05, RE-06, TW-01, TW-02, TW-03 | P3: RE-07, TW-05**

---

## Section 8 — Key Cross-Product Scenarios

High-value combinations that exercise multiple features simultaneously.

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| XP-01 | Full Ichigo flow | Brand: Ichigo, Style: Realistic, Pose: "mid-sprint arms back", Base: "volcanic crater" → Generate Figurine → Generate Packaging | Figurine: 4-step log (upload → figurine → eye apply → ready); Packaging: 5-step log; all 4 output panels populated; Ichigo teardrop eyes applied | 4 |
| XP-02 | Full PM flow | Brand: PM, Style: Realistic, Pose: default, Base: cleared → Generate Figurine → Generate Packaging | Figurine: 2-step log; Packaging: 5-step log; PM aesthetic throughout; no eye apply step | 3 |
| XP-03 | Artwork + PM + packaging | Brand: PM, Style: Artwork → Generate Figurine → Generate Packaging | Illustration art figurine; packaging prompt uses artwork template; all 4 panels populated | 3 |
| XP-04 | Ichigo + art reference + base | Brand: Ichigo, Art Refs: 1 image, Base: "enchanted forest" → Generate Figurine only | Pass 1 uses edit endpoint with art ref (no eye PDF); Pass 2 applies Ichigo eyes; forest-themed base; no packaging panels | 2 |
| XP-05 | Figurine only (no packaging) | Brand: Ichigo → Generate Figurine, do not click Generate Packaging | Only figurine panel; 4-step status log (upload → figurine → eye apply → ready); "Package This Figurine" CTA visible | 2 |
| XP-06 | All at max | Brand: Ichigo, Pose: "hands on hips, chin up", Base: "neon city rooftop", Package Refs: 2 logos → Generate Figurine → Generate Packaging | Most detailed output; 4 panels; Ichigo eyes applied; logos on packaging | 4 |
| XP-07 | Minimal config | Brand: PM, Pose: default, Base: cleared → Generate Figurine only | Minimal clean figurine; 2-step status log (figurine → ready) | 1 |
| XP-08 | Ichigo + art ref + logo refs | Brand: Ichigo, Art Refs: 1, Package Refs: 2 → Generate Figurine → Generate Packaging | Pass 1 uses art ref; Pass 2 applies Ichigo eyes; packaging uses logos | 4 |

**Section 8 total: 8 tests, 23 calls — $1.84**
**P1: XP-01, XP-02, XP-05 | P2: XP-03, XP-04, XP-06, XP-07, XP-08**

---

## Section 9 — Input Validation & Edge Cases

| ID | Description | Inputs | Expected Output | Fal calls |
| --- | --- | --- | --- |---|
| EG-01 | Empty character description | Desc: empty | Generate button disabled | 0 |
| EG-02 | Max-length description (600 chars) | Desc: 600-character string | Accepted; generates correctly | 1 |
| EG-03 | Description with special characters | Desc: includes `<script>`, quotes, angle brackets | Characters sanitized; no XSS; generation proceeds | 1 |
| EG-04 | Very short valid description | Desc: "Thor" (4 chars, contains vowel) | Accepted; generates a figurine | 1 |
| EG-05 | Description too short | Desc: "cat" (3 chars) | Generate button disabled; error message shown | 0 |
| EG-06 | Gibberish description — no vowels | Desc: "jkjkjkjk" | Generate button disabled; error message shown | 0 |
| EG-07 | Gibberish description — repeated chars | Desc: "aaaaa warrior" | Generate button disabled; error message shown | 0 |
| EG-08 | Base hint at max length (100 chars) | Base: 100-character string | Accepted; used verbatim as base directive | 1 |
| EG-09 | Session API key reset | Click "API Keys" → clear keys | Returns to setup screen; re-entry required | 0 |
| EG-10 | Generation error mid-run | Trigger Fal error mid-generation | Error box shown; affected status step turns red; app not stuck in generating state; can retry | 1 |

**Section 9 total: 10 tests, 5 calls — $0.40**
**P1: EG-01, EG-03, EG-05, EG-06, EG-09 | P2: EG-02, EG-04, EG-07, EG-08 | P3: EG-10**

---

## Cost Summary

| Section | Tests | Fal calls | Cost |
| --- | --- | --- | --- |
| 1 — Brand Style | 5 | 9 | $0.72 |
| 2 — Pose | 5 | 6 | $0.48 |
| 3 — Base Design | 5 | 5 | $0.40 |
| 4 — Style References | 9 | 6 | $0.48 |
| 5 — Packaging | 12 | 28 | $2.24 |
| 6 — Prompt Override | 8 | 6 | $0.48 |
| 7 — Refinement & Tweak | 12 | 22 | $1.76 |
| 8 — Cross-Product | 8 | 23 | $1.84 |
| 9 — Edge Cases | 10 | 5 | $0.40 |
| **TOTAL (full regression)** | **74** | **110** | **$8.80** |

### P1 only (smoke + critical path)

| Scope | Approximate Fal calls | Cost |
| --- | --- | --- |
| Quick smoke (FB-01, FB-03, XP-01, XP-02, PK-01, EG-01) | ~11 | **$0.88** |
| All P1 cases (~28 tests) | ~40 | **$3.20** |
| All P1 + P2 cases (~58 tests) | ~87 | **$6.96** |
| Full regression (all sections) | ~110 | **$8.80** |

---

## Test Session Templates

### Quick Smoke (~10 mins, $0.88)
Run before any demo or deployment: **FB-01, FB-03, XP-01, XP-02, PK-01, EG-01**

### Full Regression (~90 mins, $8.80)

All cases across every section.

### Feature-Specific Regression

- Brand / eye change → Section 1 + XP-01, XP-02, SR-04
- Ichigo eye pass change → FB-01, FB-02, SR-04, XP-01, XP-04, XP-05
- Pose change → Section 2 + PO-02
- Base change → Section 3
- Packaging flow change → Section 5 + XP-01, XP-02
- Packaging spec or mockup prompt change → PK-02, PK-03, XP-01
- Refine / Tweak change → Section 7
- Prompt builder change → Section 6 + XP-01, XP-02
- Reference upload change → Section 4 + SR-04, XP-04
- Validation change → Section 9
