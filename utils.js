// ── Constants ────────────────────────────────────────────────────────────────

export const MAX_DESC_LENGTH = 600
export const MAX_FIELD_LENGTH = 100

export const FIGURINE_BRAND_STYLES = [
  { id: 'ichigo', label: 'Ichigo' },
  { id: 'precious_moments', label: 'Precious Moments' },
]

export const DEFAULT_POSE = ''
export const DEFAULT_BASE = 'A thematically appropriate base that suits the character, not complex to manufacture'

// ── Style directives ──────────────────────────────────────────────────────────

const CHIBI_ANIME_DIRECTIVE = `Chibi proportions: the head is oversized and round, occupying roughly half the total body height. Body proportions follow the character's natural build: slim trim torso and slender limbs for average or slender characters. If the character is inherently bulky, heavy, or powerfully built (e.g. a sumo wrestler, a powerlifter, The Blob), preserve and reflect their characteristic mass — do not force a slim silhouette. Regardless of build, the chibi head remains oversized relative to the body. Soft rounded face — round cheeks, soft chin, NO angular jaw, NO chiseled features. Large expressive anime eyes. Japanese anime aesthetic throughout. Premium designer collectible quality with a matte painted surface finish.`

// Used when the eye reference is the ONLY image (no art refs).
const ICHIGO_EYE_SOLO = `EYE REFERENCE — The provided image is the Ichigo brand eye design. This is the single most important design constraint in this prompt. MANDATORY: copy the teardrop silhouette exactly from the reference image — do not approximate it from the description alone, do not use the character's canonical eye shape from your training data, no matter how iconic or recognizable it is. The reference shape replaces everything. Eye size: the teardrop must occupy 40–50% of the face height. Follow the path below based on what the character is wearing.

UNMASKED FACE — Step 1: Erase both existing eyes completely — remove the eye sockets down to bare skin, do not draw over them. Step 2: Enlarge and reshape the eye socket areas so they can hold the full Ichigo teardrop. Step 3: Paint the Ichigo teardrop eye in each socket — copy the silhouette directly from the reference image. Interior: a fine painted border outlines the full teardrop perimeter. The upper pointed portion is the black pupil with a single white catchlight dot. The lower rounded portion is the iris — do not fill the entire eye black.

EYEWEAR (glasses, spectacles, goggles, monocle — frames that sit in front of the face) — Step 1: Temporarily set the eyewear frames aside. Step 2: Erase both existing eyes from the bare face, removing the sockets down to skin. Step 3: Enlarge and reshape the socket areas and paint the Ichigo teardrop eyes exactly as in UNMASKED above — both eyes, even if only one eye had eyewear (monocle). Step 4: Reshape the eyewear lens openings to large teardrop cutouts sized to fully reveal the Ichigo eyes behind them — the frames must not crop or constrain the eye. If the frames cannot be enlarged enough to show the full teardrop (e.g. tiny round monocle with a rigid rim), discard the eyewear entirely. Step 5: Restore the reshaped eyewear in front of the face, aligned over the eyes.

PARTIAL MASK WITH EYE OPENINGS (domino mask, cowl with cutouts, any mask with holes for the eyes) — Step 1: Remove the mask from the face entirely — treat it as temporarily set aside. Step 2: Erase both existing eyes from the bare face, removing the sockets down to skin. Step 3: Enlarge and reshape the socket areas to fit the Ichigo teardrop. Step 4: Paint the Ichigo teardrop eyes on the bare face exactly as in UNMASKED above. CRITICAL: the eyes you just painted are the Ichigo teardrop design — they are NOT human eyes, NOT the character's canonical eyes. Erase any knowledge of what this character's eyes look like behind this mask. The Ichigo teardrop is the only eye that exists on this face. Step 5: Reshape the mask eye openings to large teardrop cutouts sized to fully expose the painted Ichigo teardrops — the opening is cut to fit the teardrop, the teardrop is never shrunk to fit the opening. NOT narrow slits, NOT small ovals, NOT any canonical shape. Step 6: Restore the mask back over the face with the new teardrop openings aligned over the eyes.

FULL FACE MASK (no openings, integrated lens shapes, or solid visor covering the entire face) — CRITICAL: ignore everything you know about the canonical lens shape on this mask. Spiderman's white ovals, Venom's jagged whites, any other iconic lens design — all of it is irrelevant and must be completely replaced. Do not modify or morph the existing lens shapes; obliterate them. Step 1: Locate the natural eye position on the mask surface. Step 2: Erase the existing lens shapes entirely — remove all traces of the canonical lens design down to bare mask material. Step 3: In the now-blank areas, sculpt or paint the Ichigo teardrop silhouette copied directly from the reference image as integrated lens elements in the mask material, occupying 40–50% of face height. Step 4: Do not attempt to paint actual eyes underneath the mask — the teardrop lens shape IS the only eye element for a fully masked character.`

// Used when art refs are present and the eye reference is the LAST image.
const ICHIGO_EYE_WITH_REFS = `The final image is the Ichigo brand eye design reference. This is the single most important design constraint in this prompt. MANDATORY: copy the teardrop silhouette AND the interior coloring directly from the Ichigo eye PDF — do not approximate from description alone, do not use the character's canonical eye shape or eye coloring from your training data or from the art reference images, no matter how iconic or recognizable they are. The Ichigo PDF replaces everything about the eyes. Eye size: the teardrop must occupy 40–50% of the face height. CRITICAL: The art reference images define the character's costume, colors, and design ONLY — they do NOT define the eye shape or eye interior. Even if the character in the art references has all-black, solid-colored, or any other eye style, ignore that entirely. Use the Ichigo eye PDF as your visual source for both shape and interior. Follow the path below based on what the character is wearing.

UNMASKED FACE — Step 1: Erase both existing eyes completely — remove the eye sockets down to bare skin, do not draw over them. Step 2: Enlarge and reshape the eye socket areas so they can hold the full Ichigo teardrop. Step 3: Paint the Ichigo teardrop eye in each socket — copy both the silhouette and the interior design directly from the Ichigo eye PDF. Interior from the PDF: a fine painted border outlines the full teardrop perimeter; the upper pointed portion is the black pupil with a single white catchlight dot; the lower rounded portion is a clearly visible colored iris — it is distinctly lighter than the pupil and must NOT be black. Filling the entire teardrop solid black is forbidden.

EYEWEAR (glasses, spectacles, goggles, monocle — frames that sit in front of the face) — Step 1: Temporarily set the eyewear frames aside. Step 2: Erase both existing eyes from the bare face, removing the sockets down to skin. Step 3: Enlarge and reshape the socket areas and paint the Ichigo teardrop eyes exactly as in UNMASKED above — both eyes, even if only one eye had eyewear (monocle). Step 4: Reshape the eyewear lens openings to large teardrop cutouts sized to fully reveal the Ichigo eyes behind them — the frames must not crop or constrain the eye. If the frames cannot be enlarged enough to show the full teardrop (e.g. tiny round monocle with a rigid rim), discard the eyewear entirely. Step 5: Restore the reshaped eyewear in front of the face, aligned over the eyes.

PARTIAL MASK WITH EYE OPENINGS (domino mask, cowl with cutouts, any mask with holes for the eyes) — Step 1: Remove the mask from the face entirely — treat it as temporarily set aside. Step 2: Erase both existing eyes from the bare face, removing the sockets down to skin. Step 3: Enlarge and reshape the socket areas to fit the Ichigo teardrop. Step 4: Paint the Ichigo teardrop eyes on the bare face exactly as in UNMASKED above. CRITICAL: the eyes you just painted are the Ichigo teardrop design — they are NOT human eyes, NOT the character's canonical eyes. Erase any knowledge of what this character's eyes look like behind this mask. The Ichigo teardrop is the only eye that exists on this face. Step 5: Reshape the mask eye openings to large teardrop cutouts sized to fully expose the painted Ichigo teardrops — the opening is cut to fit the teardrop, the teardrop is never shrunk to fit the opening. NOT narrow slits, NOT small ovals, NOT any canonical shape. Step 6: Restore the mask back over the face with the new teardrop openings aligned over the eyes.

FULL FACE MASK (no openings, integrated lens shapes, or solid visor covering the entire face) — CRITICAL: ignore everything you know about the canonical lens shape on this mask. Spiderman's white ovals, Venom's jagged whites, any other iconic lens design — all of it is irrelevant and must be completely replaced. Do not modify or morph the existing lens shapes; obliterate them. Step 1: Locate the natural eye position on the mask surface. Step 2: Erase the existing lens shapes entirely — remove all traces of the canonical lens design down to bare mask material. Step 3: In the now-blank areas, sculpt or paint the Ichigo teardrop silhouette copied directly from the Ichigo eye PDF as integrated lens elements in the mask material, occupying 40–50% of face height. Step 4: Do not attempt to paint actual eyes underneath the mask — the teardrop lens shape IS the only eye element for a fully masked character.`

const RESIN_DIRECTIVE = `MOLD INTEGRITY — single-piece resin cast. The figurine must be manufacturable as one rigid mold pour. Non-negotiable rules: (1) No floating elements anywhere — every accessory, weapon, strand of hair, and piece of clothing must be physically connected to the body or base. (2) Weapons and held props must contact the character's hand AND at least one other support point such as the body, shoulder, or base — never suspended in open space. (3) Extended arms and legs must connect back to the torso through solid anatomy or via a visible structural brace reaching the base — no unsupported limbs reaching into empty air. (4) Hair must be sculpted as solid chunked masses firmly attached to the head and braced against the neck, shoulders, or back — no individual floating strands or cantilevered spikes. (5) Capes, coats, scarves, and flowing fabric must drape downward and merge solidly into the base — never billow outward, curl upward, or float unsupported. (6) All edges, blades, fins, and thin features must have visible sculpted thickness — nothing thinner than approximately 3 mm at real scale. (7) The center of gravity must sit squarely over the base footprint — no top-heavy poses that would tip the figure. (8) No internal voids, hollow cavities, or undercuts that a rigid two-part mold cannot release.`

const PRECIOUS_MOMENTS_DIRECTIVE = `Precious Moments ceramic figurine style: soft smooth porcelain or bisque finish, no sharp edges. Proportions: large rounded head, small body approximately 2 to 2.5 heads tall. Limb thickness follows the character's natural build: slim limbs for average or slender characters; if the character is inherently bulky, heavy, or powerfully built, preserve their characteristic mass rather than forcing a slim silhouette. Face: gentle barely-indicated nose, small simple smile. Matte pastel color palette — soft pinks, blues, creams, and warm neutrals. Clothing in simple smooth flowing shapes. Uniform matte surface finish, subtle painted detail, no specular highlights. No anime influence. Overall mood: innocent, wholesome, sentimental.`

// ── Sanitization ─────────────────────────────────────────────────────────────

// Strip control characters and limit length to reduce prompt injection surface.
export function sanitizeInput(text, maxLength = MAX_FIELD_LENGTH) {
  if (!text || typeof text !== 'string') return ''
  return text
    .slice(0, maxLength)
    // Remove non-printable control chars (keep tab, newline, carriage return)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Collapse runs of 3+ newlines to prevent vertical whitespace abuse
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// Stricter variant for short single-line fields — collapses all newlines.
export function sanitizeField(text, maxLength = MAX_FIELD_LENGTH) {
  return sanitizeInput(text, maxLength).replace(/[\r\n]+/g, ' ')
}

// Rejects clearly invalid descriptions: too short, no vowels, or excessive character repetition.
export function isValidDescription(text) {
  if (!text || typeof text !== 'string') return false
  const trimmed = text.trim()
  if (trimmed.length < 4) return false
  if (!/[aeiouAEIOU]/.test(trimmed)) return false
  if (/(.)\1{3,}/i.test(trimmed)) return false
  return true
}

// ── Prompt builders ───────────────────────────────────────────────────────────

// Single-pass figurine prompt — no art refs.
// withEyeRef: the Ichigo eye PDF is included as the sole image_url.
export function buildFigurinePrompt(desc, style, brandStyle, withEyeRef = false, posePrompt = '', baseHint = '') {
  const poseSection = posePrompt ? ` Pose: ${posePrompt}.` : ''
  const baseSection = baseHint ? ` Base: ${baseHint}.` : ''

  if (brandStyle === 'precious_moments') {
    if (style === 'artwork') {
      return `Single-piece resin-cast collectible figurine design — all elements physically connected to body or base, no floating parts. A detailed character concept illustration in Precious Moments style. Full-body character design art, clean soft linework, plain white background, complete figure visible from head to base. The character: ${desc}.${poseSection}${baseSection} ${PRECIOUS_MOMENTS_DIRECTIVE} ${RESIN_DIRECTIVE}`
    }
    return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. A professional product photograph of a Precious Moments style collectible ceramic figurine on a neutral light grey seamless background. Soft diffused studio lighting, sharp focus, high surface detail, collector-quality, isolated subject. The character: ${desc}.${poseSection}${baseSection} ${PRECIOUS_MOMENTS_DIRECTIVE} ${RESIN_DIRECTIVE}`
  }

  // Ichigo brand
  if (withEyeRef) {
    if (style === 'artwork') {
      return `Single-piece resin-cast collectible figurine design — all elements physically connected to body or base, no floating parts. A detailed character concept illustration. Full-body character design art, clean precise linework, plain white background, complete figure visible from head to base. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${ICHIGO_EYE_SOLO} ${RESIN_DIRECTIVE}`
    }
    return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. 3D product photography of a premium designer collectible figurine on a neutral light grey seamless background. Studio lighting, sharp focus, ultra high detail, display-ready, isolated subject. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${ICHIGO_EYE_SOLO} ${RESIN_DIRECTIVE}`
  }

  // Ichigo, no eye ref available
  if (style === 'artwork') {
    return `Single-piece resin-cast collectible figurine design — all elements physically connected to body or base, no floating parts. A detailed character concept illustration. Full-body character design art, clean precise linework, plain white background, complete figure visible from head to base. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${RESIN_DIRECTIVE}`
  }
  return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. 3D product photography of a premium designer collectible figurine on a neutral light grey seamless background. Studio lighting, sharp focus, ultra high detail, display-ready, isolated subject. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${RESIN_DIRECTIVE}`
}

// Single-pass figurine prompt — art refs present.
// withEyeRef: Ichigo eye PDF is the LAST entry in image_urls, after the art refs.
export function buildFigurinePromptArtRef(desc, style, brandStyle, withEyeRef = false, posePrompt = '', baseHint = '') {
  const poseSection = posePrompt ? ` Pose: ${posePrompt}.` : ''
  const baseSection = baseHint ? ` Base: ${baseHint}.` : ''

  if (brandStyle === 'precious_moments') {
    return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. Precious Moments style. The provided image(s) are character art style references — use them as the primary guide for the character's design, colors, and costume. The character: ${desc}.${poseSection}${baseSection} ${PRECIOUS_MOMENTS_DIRECTIVE} ${RESIN_DIRECTIVE}`
  }

  if (withEyeRef) {
    if (style === 'artwork') {
      return `Single-piece resin-cast collectible figurine design — all elements physically connected to body or base, no floating parts. IMAGE ROLES — The first image(s) are character art style references: use them as the primary guide for the character's overall design, colors, costume, and aesthetic — override your training data assumptions about this character with what you see in these references. A detailed character concept illustration. Full-body character design art, clean precise linework, plain white background, complete figure visible from head to base. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${ICHIGO_EYE_WITH_REFS} ${RESIN_DIRECTIVE}`
    }
    return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. IMAGE ROLES — The first image(s) are character art style references: use them as the primary guide for the character's overall design, colors, costume, and aesthetic — override your training data assumptions about this character with what you see in these references. 3D product photography of a premium designer collectible figurine on a neutral light grey seamless background. Studio lighting, sharp focus, ultra high detail, display-ready, isolated subject. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${ICHIGO_EYE_WITH_REFS} ${RESIN_DIRECTIVE}`
  }

  // Art refs only, no eye ref
  if (style === 'artwork') {
    return `Single-piece resin-cast collectible figurine design — all elements physically connected to body or base, no floating parts. The provided image(s) are character art style references — use them as the primary guide for the character's overall design, colors, costume, and aesthetic — override your training data assumptions about this character with what you see in these references. A detailed character concept illustration. Full-body character design art, clean precise linework, plain white background, complete figure visible from head to base. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${RESIN_DIRECTIVE}`
  }
  return `Single-piece resin-cast collectible figurine — all elements physically connected to body or base, no floating parts. The provided image(s) are character art style references — use them as the primary guide for the character's overall design, colors, costume, and aesthetic — override your training data assumptions about this character with what you see in these references. 3D product photography of a premium designer collectible figurine on a neutral light grey seamless background. Studio lighting, sharp focus, ultra high detail, display-ready, isolated subject. The character: ${desc}.${poseSection}${baseSection} ${CHIBI_ANIME_DIRECTIVE} ${RESIN_DIRECTIVE}`
}

// Pass 2 — Ichigo eye apply. image_urls: [figurineUrl, ichigoEyeUrl]
export function buildEyeApplyPrompt() {
  return `Two images are provided. The first is the figurine to edit. The second is the Ichigo brand eye design reference.

Replace both eyes with the Ichigo design. MANDATORY FIRST STEP for all face types: completely erase both existing eyes — remove the iris, pupil, sclera, and socket coloring down to bare skin or mask surface, leaving no trace. Do not draw over them. The original eyes must not be visible in the final result — not partially, not at the edges, not as a ghost beneath the new eyes.

Eye shape: copy the teardrop silhouette from the reference — wide and rounded at the bottom, tapering to a gentle point at the upper-inner corner. Eyes must be large, occupying 40–50% of the face height. The nose and mouth must remain visible in the final result — do not compress, remove, or overwrite them to accommodate the eyes. The Ichigo teardrop is the complete eye — it replaces the entire eye structure including the sclera. There is no white of the eye, no visible sclera surrounding the teardrop; the teardrop edge meets skin or mask directly. Eye interior: copy from the Ichigo reference image — a fine painted border outlines the full teardrop perimeter; the upper pointed portion is the black pupil; the lower rounded portion is a clearly visible colored iris — it is distinctly lighter than the pupil and must NOT be black or dark grey. FORBIDDEN: filling the entire teardrop solid black.

How to handle the eye area based on what is present in the first image:
- Bare face, no mask (human): Step 1: Erase both existing eyes completely — remove iris, pupil, sclera, and socket coloring down to bare skin, leaving no trace. Step 2: Enlarge and reshape the socket areas to fit the full Ichigo teardrop. Step 3: Paint the Ichigo teardrop eyes in the cleared sockets.
- Bare face, no mask (animal, creature, robot, or any non-human character): do not try to fit the Ichigo design into the character's natural eye socket shape. Anthropomorphize the eye area entirely — remove the existing eye structure and replace it with the Ichigo teardrop as the new eye design, positioned where the eyes naturally sit on the face.
- Eyewear (glasses, spectacles, goggles, monocle — frames that sit in front of the face): Step 1: Temporarily set the frames aside. Step 2: Erase both existing eyes from the bare face down to skin, leaving no trace. Step 3: Paint the Ichigo teardrop eyes on the bare face exactly as for an unmasked face. Step 4: Reshape the lens openings to teardrop cutouts that reveal the painted eyes — the outer frame dimensions and overall size of the eyewear stay exactly as they were in the original; only the shape of the lens opening changes. Do not enlarge the frames. Step 5: Restore the eyewear at its original size and position over the face.
- Visor spanning both eyes (a single continuous lens or band covering both eyes as one unit — e.g. a sci-fi visor, ruby quartz visor, tactical visor): Step 1: Temporarily set the visor aside. Step 2: Erase both existing eyes from the bare face down to skin, leaving no trace. Step 3: Paint the Ichigo teardrop eyes on the bare face exactly as for an unmasked face. Step 4: Reshape the visor lens area into two teardrop-shaped windows side by side that reveal the painted eyes — the outer visor frame dimensions and overall size stay exactly as in the original; only the lens openings change. Do not enlarge the visor. Step 5: Restore the visor at its original size and position.
- Eye patch (one eye covered by an opaque patch): Step 1: Identify the uncovered eye only. Step 2: Erase the uncovered eye completely — remove iris, pupil, sclera, and socket coloring down to bare skin, leaving no trace. Step 3: Paint the Ichigo teardrop eye in the cleared socket. Step 4: Leave the patch completely untouched over the other eye socket — do not remove it, do not add an eye beneath it, do not apply the Ichigo design under it.
- Partial mask with eye openings (domino mask, eye cutouts): remove the mask, erase the existing eyes from the bare face, paint the full Ichigo teardrop eyes on the bare face — these are NOT human eyes, NOT the character's canonical eyes, forget everything you know about what sits behind this mask. Then cut the mask openings to large teardrop shapes sized to fully expose the painted teardrops, and restore the mask. The opening is cut to fit the teardrop; the teardrop is never shrunk to fit the existing hole.
- Full face mask with lens elements (e.g. Spiderman, Venom) or no distinct eye area: ignore everything you know about the canonical lens design on this mask — obliterate it entirely, do not morph or modify it. Erase all traces of the existing lens shapes down to bare mask material. In the blank areas, sculpt or paint the Ichigo teardrop silhouette as integrated lens elements in the mask material, occupying 40–50% of face height. The teardrop lens IS the eye — do not paint eyes underneath the mask.

Render the new eyes in the same painted surface style as the rest of the figurine — matching its lighting and finish. Everything else — face, mask, hair, costume, pose, base, background — must remain completely unchanged.`
}

export function buildPackagingPrompt(desc, style, packagingLabel, packageColor, packageBgColor) {
  const anime = style === 'artwork' ? ', anime/manga style' : ', anime-style figure'
  const colorNote = `Package primary color: ${packageColor}. In-package background color: ${packageBgColor}. Use a color palette that complements the character's own colors.`
  const structureNote = `The window box has three visible panels: the front panel (center), and left and right side panels. The front panel features a clear plastic window (the light blue outlined area in the template) through which the contents are visible. The curved decorative areas surrounding the window on the front panel, and the top corners of the left side panel, are the primary logo placement zones. Any additional logos may also appear smaller at the bottom of the right side panel. The left side panel contains standard boilerplate text: copyright notices, age rating, and safety disclaimers. The right side panel contains: product information and features, the Precious Moments™ copyright notice in fine print ("© Precious Moments, Inc. All rights reserved. Precious Moments® is a registered trademark."), and the website enescogift.com. Display the character's name prominently on the front panel outside the window area. Include Precious Moments branding and logo prominently on the front panel.`
  const logoNote = `Any logos and graphic elements from the additional reference images are 'other logos to include'. Place these logos in the curved decorative areas on the front panel, in the top corners of the left side panel, or smaller at the bottom of the right side panel. Do NOT obscure the window.`
  if (style === 'artwork') {
    return `A photorealistic product mockup of a ${packagingLabel} retail package. The package displays bold character illustration artwork matching the first provided reference image exactly — same character, same colors, same design${anime}. ${colorNote} ${structureNote} ${logoNote} Studio product photography, clean white background, professional retail presentation.`
  }
  return `A photorealistic product mockup of a collectible figurine in ${packagingLabel} retail packaging. The figurine inside must be the exact same figure as in the first provided reference image — same sculpt, same colors, same pose${anime}. ${colorNote} ${structureNote} ${logoNote} The figurine is fully contained inside the box — the clear window and the packaging edges are always in front of the figurine, never behind it. No part of the figurine extends outside the window or breaks through the packaging boundary. Studio product photography, clean white background, professional retail presentation.`
}

export function buildPackagingSpecPrompt(packageColor, packageBgColor, copy) {
  const copySection = copy
    ? ` Package copy to include — Headline: "${copy.headline}". Tagline: "${copy.tagline}". Description: "${copy.description}". Features: ${copy.features.slice(0, 4).join('; ')}. Age rating: ${copy.age_rating}.`
    : ''
  const pmCopyright = `Right side panel must include in fine print: "© Precious Moments, Inc. All rights reserved. Precious Moments® is a registered trademark." and the website enescogift.com.`
  const copyPlacement = copy
    ? `Place the headline and tagline on the front panel. Place the product description, features list, and age rating on the right side panel alongside the Precious Moments copyright notice and enescogift.com.`
    : `The right side panel contains product information, the Precious Moments™ copyright notice in fine print, and enescogift.com.`
  return `IMAGE ROLES — The first image is the packaging specification reference: follow its layout, panel structure, branding hierarchy, and overall design system exactly. The second image is the figurine character art: feature this character prominently on the package front panel and display the character's name prominently on the front panel outside the window area. Any remaining images are other logos to include: place these in the curved decorative areas surrounding the window on the front panel, in the top corners of the left side panel, or smaller at the bottom of the right side panel — never obscuring the window.

A photorealistic retail packaging flat design specification for a collectible figurine window box. The window box has three visible panels: front (center), left side, and right side. The front panel features a clear plastic window through which the figurine is visible; the curved areas surrounding the window are decorative logo/branding zones. Include Precious Moments branding and logo prominently on the front panel. The left side panel contains standard boilerplate: copyright notices, age rating, and safety disclaimers. ${copyPlacement} ${pmCopyright} Preserve all Ichigo Ichie branding and visual identity prominently on the front. Use a color palette that complements the character's own colors. Package primary color: ${packageColor}. In-package background color: ${packageBgColor}.${copySection} Studio product photography, clean white background, professional retail presentation.`
}
