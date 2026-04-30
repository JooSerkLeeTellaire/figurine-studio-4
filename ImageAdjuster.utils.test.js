import { describe, it, expect } from 'vitest'
import {
  DEFAULT_ADJUSTMENTS,
  clamp,
  buildFilterString,
  buildWarmthStyle,
  isDefault,
} from './ImageAdjuster.utils.js'

// ── DEFAULT_ADJUSTMENTS ───────────────────────────────────────────────────────

describe('DEFAULT_ADJUSTMENTS', () => {
  const EXPECTED_KEYS = ['exposure', 'contrast', 'saturation', 'hue', 'warmth', 'blur', 'vignette', 'sepia']

  it('contains all required keys', () => {
    EXPECTED_KEYS.forEach(k => expect(k in DEFAULT_ADJUSTMENTS).toBe(true))
  })

  it('all defaults are zero (neutral — no adjustment applied)', () => {
    Object.values(DEFAULT_ADJUSTMENTS).forEach(v => expect(v).toBe(0))
  })

  it('does not contain unexpected keys', () => {
    expect(Object.keys(DEFAULT_ADJUSTMENTS).sort()).toEqual(EXPECTED_KEYS.slice().sort())
  })
})

// ── clamp ─────────────────────────────────────────────────────────────────────

describe('clamp', () => {
  it('passes through a value within range', () => expect(clamp(50, 0, 100)).toBe(50))
  it('clamps to min when below range', () => expect(clamp(-5, 0, 100)).toBe(0))
  it('clamps to max when above range', () => expect(clamp(200, 0, 100)).toBe(100))
  it('allows value equal to min boundary', () => expect(clamp(0, 0, 100)).toBe(0))
  it('allows value equal to max boundary', () => expect(clamp(100, 0, 100)).toBe(100))
  it('works with negative ranges', () => expect(clamp(-50, -100, -10)).toBe(-50))
  it('works with floating point values', () => expect(clamp(0.5, 0, 1)).toBeCloseTo(0.5))
})

// ── buildFilterString ─────────────────────────────────────────────────────────

describe('buildFilterString', () => {
  describe('neutral adjustments', () => {
    it('produces a neutral filter string when all adjustments are zero', () => {
      expect(buildFilterString(DEFAULT_ADJUSTMENTS)).toBe(
        'brightness(100%) contrast(100%) saturate(100%) hue-rotate(0deg)'
      )
    })

    it('omits blur when blur is 0', () => {
      expect(buildFilterString(DEFAULT_ADJUSTMENTS)).not.toContain('blur')
    })

    it('omits sepia when sepia is 0', () => {
      expect(buildFilterString(DEFAULT_ADJUSTMENTS)).not.toContain('sepia')
    })
  })

  describe('exposure (brightness)', () => {
    it('increases brightness for positive exposure', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: 50 })).toContain('brightness(150%)')
    })

    it('decreases brightness for negative exposure', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: -50 })).toContain('brightness(50%)')
    })

    it('clamps to brightness(0%) at exposure -100', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: -100 })).toContain('brightness(0%)')
    })

    it('exposure below -100 still clamps to brightness(0%)', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: -200 })).toContain('brightness(0%)')
    })
  })

  describe('contrast', () => {
    it('increases contrast for positive contrast', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, contrast: 50 })).toContain('contrast(150%)')
    })

    it('decreases contrast for negative contrast', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, contrast: -80 })).toContain('contrast(20%)')
    })

    it('clamps to contrast(0%) at contrast -100', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, contrast: -100 })).toContain('contrast(0%)')
    })
  })

  describe('saturation', () => {
    it('increases saturation for positive value', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, saturation: 100 })).toContain('saturate(200%)')
    })

    it('desaturates for negative value', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, saturation: -100 })).toContain('saturate(0%)')
    })
  })

  describe('hue', () => {
    it('applies hue rotation in degrees', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, hue: 90 })).toContain('hue-rotate(90deg)')
    })

    it('allows negative hue values', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, hue: -45 })).toContain('hue-rotate(-45deg)')
    })
  })

  describe('blur', () => {
    it('includes blur when non-zero', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, blur: 3 })).toContain('blur(3px)')
    })

    it('does not include blur when blur is 0', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, blur: 0 })).not.toContain('blur')
    })

    it('clamps negative blur to 0 (omitted)', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, blur: -5 })).not.toContain('blur')
    })
  })

  describe('sepia', () => {
    it('includes sepia when non-zero', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, sepia: 50 })).toContain('sepia(50%)')
    })

    it('does not include sepia when sepia is 0', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, sepia: 0 })).not.toContain('sepia')
    })

    it('clamps sepia to 100 maximum', () => {
      expect(buildFilterString({ ...DEFAULT_ADJUSTMENTS, sepia: 200 })).toContain('sepia(100%)')
    })
  })

  describe('combined adjustments', () => {
    it('applies multiple non-zero adjustments together', () => {
      const result = buildFilterString({ ...DEFAULT_ADJUSTMENTS, exposure: 20, blur: 2, sepia: 30 })
      expect(result).toContain('brightness(120%)')
      expect(result).toContain('blur(2px)')
      expect(result).toContain('sepia(30%)')
    })
  })
})

// ── buildWarmthStyle ──────────────────────────────────────────────────────────

describe('buildWarmthStyle', () => {
  it('returns null for warmth 0 (no overlay needed)', () => {
    expect(buildWarmthStyle(0)).toBeNull()
  })

  it('returns warm orange color for positive warmth', () => {
    const style = buildWarmthStyle(100)
    expect(style.backgroundColor).toContain('255, 140, 50')
    expect(style.mixBlendMode).toBe('soft-light')
  })

  it('returns cool blue color for negative warmth', () => {
    const style = buildWarmthStyle(-100)
    expect(style.backgroundColor).toContain('50, 100, 255')
    expect(style.mixBlendMode).toBe('soft-light')
  })

  it('alpha scales with absolute warmth magnitude', () => {
    const low  = buildWarmthStyle(30)
    const high = buildWarmthStyle(90)
    const getAlpha = s => parseFloat(s.backgroundColor.match(/[\d.]+\)$/)?.[0])
    expect(getAlpha(high)).toBeGreaterThan(getAlpha(low))
  })

  it('symmetric: positive and negative same magnitude yield same alpha', () => {
    const pos = buildWarmthStyle(60)
    const neg = buildWarmthStyle(-60)
    const getAlpha = s => parseFloat(s.backgroundColor.match(/[\d.]+\)$/)?.[0])
    expect(getAlpha(pos)).toBeCloseTo(getAlpha(neg), 3)
  })

  it('always uses soft-light blend mode regardless of sign', () => {
    expect(buildWarmthStyle(50).mixBlendMode).toBe('soft-light')
    expect(buildWarmthStyle(-50).mixBlendMode).toBe('soft-light')
  })
})

// ── isDefault ─────────────────────────────────────────────────────────────────

describe('isDefault', () => {
  it('returns true for a verbatim copy of DEFAULT_ADJUSTMENTS', () => {
    expect(isDefault(DEFAULT_ADJUSTMENTS)).toBe(true)
  })

  it('returns true for an object spread from DEFAULT_ADJUSTMENTS', () => {
    expect(isDefault({ ...DEFAULT_ADJUSTMENTS })).toBe(true)
  })

  it('returns false when exposure differs', () => {
    expect(isDefault({ ...DEFAULT_ADJUSTMENTS, exposure: 10 })).toBe(false)
  })

  it('returns false when any single field differs', () => {
    Object.keys(DEFAULT_ADJUSTMENTS).forEach(k => {
      expect(isDefault({ ...DEFAULT_ADJUSTMENTS, [k]: 1 })).toBe(false)
    })
  })
})
