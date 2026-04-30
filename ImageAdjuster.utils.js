/**
 * Pure utility functions for the ImageAdjuster component.
 * Separated for testability (no DOM required).
 */

export const DEFAULT_ADJUSTMENTS = {
  exposure:   0,  // -100 to +100 → CSS brightness(0..200%)
  contrast:   0,  // -100 to +100 → CSS contrast(0..200%)
  saturation: 0,  // -100 to +100 → CSS saturate(0..200%)
  hue:        0,  // -180 to +180 → CSS hue-rotate(Ndeg)
  warmth:     0,  // -100 to +100 (soft-light color overlay)
  blur:       0,  // 0 to 10      → CSS blur(Npx)
  vignette:   0,  // 0 to 100     (radial gradient opacity)
  sepia:      0,  // 0 to 100     → CSS sepia(N%)
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * Builds a CSS filter string from an adjustments object.
 * blur and sepia are omitted when zero to keep the string clean.
 */
export function buildFilterString(adj) {
  const brightness = clamp(100 + adj.exposure,   0, 400)
  const contrast   = clamp(100 + adj.contrast,   0, 400)
  const saturate   = clamp(100 + adj.saturation, 0, 400)
  const blurPx     = clamp(adj.blur,  0, 40)
  const sepiaPct   = clamp(adj.sepia, 0, 100)

  const parts = [
    `brightness(${brightness}%)`,
    `contrast(${contrast}%)`,
    `saturate(${saturate}%)`,
    `hue-rotate(${adj.hue}deg)`,
  ]
  if (blurPx > 0)   parts.push(`blur(${blurPx}px)`)
  if (sepiaPct > 0) parts.push(`sepia(${sepiaPct}%)`)
  return parts.join(' ')
}

/**
 * Returns an inline-style object for the warmth overlay div,
 * or null when warmth is 0.
 */
export function buildWarmthStyle(warmth) {
  if (warmth === 0) return null
  const alpha = (Math.abs(warmth) / 300).toFixed(3)
  const color = warmth > 0
    ? `rgba(255, 140, 50, ${alpha})`
    : `rgba(50, 100, 255, ${alpha})`
  return { backgroundColor: color, mixBlendMode: 'soft-light' }
}

/**
 * Returns true when every field in adj matches DEFAULT_ADJUSTMENTS.
 */
export function isDefault(adj) {
  return Object.keys(DEFAULT_ADJUSTMENTS).every(k => adj[k] === DEFAULT_ADJUSTMENTS[k])
}
