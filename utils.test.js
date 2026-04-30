import { describe, it, expect } from 'vitest'
import {
  sanitizeInput,
  sanitizeField,
  isValidDescription,
  buildFigurinePrompt,
  buildFigurinePromptArtRef,
  buildEyeApplyPrompt,
  buildPackagingPrompt,
  DEFAULT_POSE,
  DEFAULT_BASE,
  MAX_DESC_LENGTH,
  MAX_FIELD_LENGTH,
} from './utils.js'

// ── sanitizeInput ─────────────────────────────────────────────────────────────

describe('sanitizeInput', () => {
  it('returns the input string unchanged when it is normal text', () => {
    expect(sanitizeInput('A brave knight')).toBe('A brave knight')
  })

  it('returns empty string for null', () => {
    expect(sanitizeInput(null)).toBe('')
  })

  it('returns empty string for undefined', () => {
    expect(sanitizeInput(undefined)).toBe('')
  })

  it('returns empty string for non-string types', () => {
    expect(sanitizeInput(42)).toBe('')
    expect(sanitizeInput({})).toBe('')
  })

  it('truncates text to maxLength', () => {
    const long = 'a'.repeat(200)
    expect(sanitizeInput(long, 100)).toHaveLength(100)
  })

  it('uses MAX_FIELD_LENGTH as default when no maxLength is given', () => {
    const long = 'a'.repeat(MAX_FIELD_LENGTH + 50)
    expect(sanitizeInput(long)).toHaveLength(MAX_FIELD_LENGTH)
  })

  it('strips non-printable control characters', () => {
    const input = 'hello\x01world\x1Ffoo'
    expect(sanitizeInput(input)).toBe('helloworldfoo')
  })

  it('preserves tab and newline characters', () => {
    expect(sanitizeInput('line1\nline2')).toBe('line1\nline2')
    expect(sanitizeInput('col1\tcol2')).toBe('col1\tcol2')
  })

  it('collapses 3 or more consecutive newlines to 2', () => {
    expect(sanitizeInput('a\n\n\nb')).toBe('a\n\nb')
    expect(sanitizeInput('a\n\n\n\n\nb')).toBe('a\n\nb')
  })

  it('does not collapse exactly 2 consecutive newlines', () => {
    expect(sanitizeInput('a\n\nb')).toBe('a\n\nb')
  })

  it('trims leading and trailing whitespace', () => {
    expect(sanitizeInput('  hello  ')).toBe('hello')
  })

  it('accepts a custom maxLength', () => {
    expect(sanitizeInput('hello world', 5)).toBe('hello')
  })
})

// ── sanitizeField ─────────────────────────────────────────────────────────────

describe('sanitizeField', () => {
  it('returns normal text unchanged', () => {
    expect(sanitizeField('Brand Name')).toBe('Brand Name')
  })

  it('collapses newlines to spaces', () => {
    expect(sanitizeField('line1\nline2')).toBe('line1 line2')
  })

  it('collapses carriage-return + newline to a single space', () => {
    expect(sanitizeField('line1\r\nline2')).toBe('line1 line2')
  })

  it('strips control characters and truncates like sanitizeInput', () => {
    const long = 'x'.repeat(MAX_FIELD_LENGTH + 10)
    expect(sanitizeField(long)).toHaveLength(MAX_FIELD_LENGTH)
  })

  it('returns empty string for null', () => {
    expect(sanitizeField(null)).toBe('')
  })
})

// ── isValidDescription ────────────────────────────────────────────────────────

describe('isValidDescription', () => {
  it('accepts a normal character description', () => {
    expect(isValidDescription('Harley Quinn from Batman')).toBe(true)
  })

  it('accepts a single well-known name', () => {
    expect(isValidDescription('Batman')).toBe(true)
  })

  it('accepts a short but valid description', () => {
    expect(isValidDescription('Iron Man')).toBe(true)
  })

  it('rejects null', () => {
    expect(isValidDescription(null)).toBe(false)
  })

  it('rejects undefined', () => {
    expect(isValidDescription(undefined)).toBe(false)
  })

  it('rejects empty string', () => {
    expect(isValidDescription('')).toBe(false)
  })

  it('rejects whitespace-only string', () => {
    expect(isValidDescription('   ')).toBe(false)
  })

  it('rejects strings shorter than 4 characters', () => {
    expect(isValidDescription('abc')).toBe(false)
    expect(isValidDescription('hi')).toBe(false)
  })

  it('rejects strings with no vowels', () => {
    expect(isValidDescription('jkjk')).toBe(false)
    expect(isValidDescription('bcdfgh')).toBe(false)
  })

  it('rejects strings with 4 or more consecutive identical characters', () => {
    expect(isValidDescription('aaaa warrior')).toBe(false)
    expect(isValidDescription('hellooooo')).toBe(false)
  })

  it('accepts strings with up to 3 consecutive identical characters', () => {
    expect(isValidDescription('aaa warrior')).toBe(true)
  })

  it('rejects numeric-only strings', () => {
    expect(isValidDescription('12345')).toBe(false)
  })
})

// ── DEFAULT_POSE / DEFAULT_BASE ───────────────────────────────────────────────

describe('DEFAULT_POSE', () => {
  it('is a non-empty string', () => {
    expect(typeof DEFAULT_POSE).toBe('string')
    expect(DEFAULT_POSE.length).toBeGreaterThan(0)
  })
})

describe('DEFAULT_BASE', () => {
  it('is a non-empty string', () => {
    expect(typeof DEFAULT_BASE).toBe('string')
    expect(DEFAULT_BASE.length).toBeGreaterThan(0)
  })
})

// ── buildFigurinePrompt ───────────────────────────────────────────────────────

describe('buildFigurinePrompt', () => {
  const defaults = {
    desc: 'a samurai warrior',
    style: 'realistic',
    brandStyle: 'ichigo',
    withEyeRef: false,
    posePrompt: '',
    baseHint: '',
  }

  const build = (overrides = {}) => {
    const o = { ...defaults, ...overrides }
    return buildFigurinePrompt(o.desc, o.style, o.brandStyle, o.withEyeRef, o.posePrompt, o.baseHint)
  }

  it('includes the character description', () => {
    expect(build()).toContain('a samurai warrior')
  })

  it('includes pose text when posePrompt is provided', () => {
    expect(build({ posePrompt: 'arms folded' })).toContain('Pose: arms folded')
  })

  it('omits pose section when posePrompt is empty', () => {
    expect(build({ posePrompt: '' })).not.toContain('Pose:')
  })

  it('includes base hint text directly when provided', () => {
    expect(build({ baseHint: 'volcano crater' })).toContain('Base: volcano crater')
  })

  it('omits base section when baseHint is empty', () => {
    expect(build({ baseHint: '' })).not.toContain('Base:')
  })

  it('returns a realistic-style prompt for style=realistic', () => {
    const result = build({ style: 'realistic' })
    expect(result).toMatch(/product photograph/i)
    expect(result).not.toContain('concept illustration')
  })

  it('returns an artwork-style prompt for style=artwork', () => {
    const result = build({ style: 'artwork' })
    expect(result).toContain('concept illustration')
    expect(result).not.toMatch(/product photograph/i)
  })

  it('uses Chibi anime directive for ichigo brand', () => {
    expect(build()).toContain('Chibi proportions')
  })

  it('specifies matte surface finish for ichigo brand', () => {
    expect(build()).toContain('matte painted surface finish')
  })

  it('uses Precious Moments directive for precious_moments brand', () => {
    const result = build({ brandStyle: 'precious_moments' })
    expect(result).toContain('Precious Moments')
    expect(result).not.toContain('Chibi proportions')
  })

  it('uses artwork template for precious_moments + artwork style', () => {
    const result = build({ brandStyle: 'precious_moments', style: 'artwork' })
    expect(result).toContain('concept illustration')
    expect(result).toContain('Precious Moments')
  })

  it('always includes the resin manufacturing directive', () => {
    expect(build()).toContain('resin')
    expect(build({ brandStyle: 'precious_moments' })).toContain('resin')
  })

  it('leads with single-piece resin-cast framing for all style/brand combos', () => {
    const combos = [
      {},
      { style: 'artwork' },
      { brandStyle: 'precious_moments' },
      { brandStyle: 'precious_moments', style: 'artwork' },
    ]
    combos.forEach(override => {
      expect(build(override).startsWith('Single-piece resin-cast')).toBe(true)
    })
  })

  it('prohibits floating elements', () => {
    expect(build()).toContain('no floating parts')
    expect(build()).toContain('No floating elements anywhere')
  })

  it('requires all elements to connect to body or base', () => {
    expect(build()).toContain('physically connected to body or base')
  })

  it('omits eye directive when withEyeRef is false (default)', () => {
    expect(build()).not.toContain('EYE REFERENCE')
  })

  it('includes Ichigo eye directive when withEyeRef is true', () => {
    expect(build({ withEyeRef: true })).toContain('EYE REFERENCE')
  })

  it('precious_moments brand never receives the eye directive even with withEyeRef', () => {
    const result = build({ brandStyle: 'precious_moments', withEyeRef: true })
    expect(result).not.toContain('EYE REFERENCE')
    expect(result).not.toContain('Ichigo brand eye design')
  })

  it('different pose prompts produce distinct outputs', () => {
    const a = build({ posePrompt: 'arms folded' })
    const b = build({ posePrompt: 'leaping forward' })
    expect(a).not.toBe(b)
  })
})

// ── buildFigurinePromptArtRef ─────────────────────────────────────────────────

describe('buildFigurinePromptArtRef', () => {
  const defaults = {
    desc: 'a fox spirit',
    style: 'realistic',
    brandStyle: 'ichigo',
    withEyeRef: false,
    posePrompt: '',
    baseHint: '',
  }

  const build = (overrides = {}) => {
    const o = { ...defaults, ...overrides }
    return buildFigurinePromptArtRef(o.desc, o.style, o.brandStyle, o.withEyeRef, o.posePrompt, o.baseHint)
  }

  it('includes the character description', () => {
    expect(build()).toContain('a fox spirit')
  })

  it('includes pose text when posePrompt is provided', () => {
    expect(build({ posePrompt: 'crouching low' })).toContain('Pose: crouching low')
  })

  it('omits pose section when posePrompt is empty', () => {
    expect(build({ posePrompt: '' })).not.toContain('Pose:')
  })

  it('includes base hint when provided', () => {
    expect(build({ baseHint: 'enchanted forest floor' })).toContain('Base: enchanted forest floor')
  })

  it('uses Precious Moments style for precious_moments brand', () => {
    expect(build({ brandStyle: 'precious_moments' })).toContain('Precious Moments style')
  })

  it('always includes the resin manufacturing directive', () => {
    expect(build()).toContain('resin')
  })

  it('leads with single-piece resin-cast framing', () => {
    expect(build().startsWith('Single-piece resin-cast')).toBe(true)
    expect(build({ brandStyle: 'precious_moments' }).startsWith('Single-piece resin-cast')).toBe(true)
  })

  it('prohibits floating elements', () => {
    expect(build()).toContain('no floating parts')
    expect(build()).toContain('No floating elements anywhere')
  })

  it('requires all elements to connect to body or base', () => {
    expect(build()).toContain('physically connected to body or base')
  })

  it('instructs model to use first images as character art style references', () => {
    expect(build()).toContain('character art style references')
  })

  it('omits eye directive when withEyeRef is false (default)', () => {
    expect(build()).not.toContain('IMAGE ROLES')
  })

  it('includes IMAGE ROLES and Ichigo eye directive when withEyeRef is true', () => {
    const result = build({ withEyeRef: true })
    expect(result).toContain('IMAGE ROLES')
    expect(result).toContain('final image is the Ichigo brand eye design reference')
  })

  it('instructs model to use first images as art refs when withEyeRef is true', () => {
    const result = build({ withEyeRef: true })
    expect(result).toContain('first image(s) are character art style references')
  })

  it('precious_moments brand never receives the eye directive even with withEyeRef', () => {
    const result = build({ brandStyle: 'precious_moments', withEyeRef: true })
    expect(result).not.toContain('IMAGE ROLES')
    expect(result).not.toContain('Ichigo brand eye design')
  })

  it('different pose prompts produce distinct outputs', () => {
    const a = build({ posePrompt: 'arms raised' })
    const b = build({ posePrompt: 'kneeling' })
    expect(a).not.toBe(b)
  })
})

// ── Prompt uniqueness (PO-02) ─────────────────────────────────────────────────

describe('PO-02 — prompt reflects current settings', () => {
  it('different pose prompts produce distinct figurine prompts', () => {
    const poses = ['arms folded', 'running full speed', 'sitting cross-legged', 'jumping', 'back turned']
    const prompts = poses.map(p => buildFigurinePrompt('a warrior', 'realistic', 'ichigo', false, p, ''))
    expect(new Set(prompts).size).toBe(poses.length)
  })

  it('different base hints produce distinct figurine prompts', () => {
    const hints = ['volcano', 'ocean', 'forest', 'city']
    const prompts = hints.map(h => buildFigurinePrompt('a warrior', 'realistic', 'ichigo', false, '', h))
    expect(new Set(prompts).size).toBe(hints.length)
  })

  it('withEyeRef true vs false produces distinct figurine prompts', () => {
    const a = buildFigurinePrompt('a warrior', 'realistic', 'ichigo', false, '', '')
    const b = buildFigurinePrompt('a warrior', 'realistic', 'ichigo', true, '', '')
    expect(a).not.toBe(b)
  })

  it('realistic vs artwork style produces distinct figurine prompts', () => {
    const a = buildFigurinePrompt('a warrior', 'realistic', 'ichigo')
    const b = buildFigurinePrompt('a warrior', 'artwork', 'ichigo')
    expect(a).not.toBe(b)
  })

  it('ichigo vs precious_moments brand produces distinct figurine prompts', () => {
    const a = buildFigurinePrompt('a warrior', 'realistic', 'ichigo')
    const b = buildFigurinePrompt('a warrior', 'realistic', 'precious_moments')
    expect(a).not.toBe(b)
  })

  it('non-art-ref and art-ref paths produce different prompts for the same inputs', () => {
    const noRef = buildFigurinePrompt('a warrior', 'realistic', 'ichigo')
    const artRef = buildFigurinePromptArtRef('a warrior', 'realistic', 'ichigo')
    expect(noRef).not.toBe(artRef)
  })

  it('art-ref path: different pose prompts produce distinct prompts', () => {
    const poses = ['arms folded', 'running full speed', 'sitting cross-legged']
    const prompts = poses.map(p => buildFigurinePromptArtRef('a warrior', 'realistic', 'ichigo', false, p, ''))
    expect(new Set(prompts).size).toBe(poses.length)
  })
})

// ── Edge cases ────────────────────────────────────────────────────────────────

describe('EG-02 — 600-char description is accepted', () => {
  it('sanitizeInput preserves an exactly-MAX_DESC_LENGTH string', () => {
    const longDesc = 'a'.repeat(MAX_DESC_LENGTH)
    expect(sanitizeInput(longDesc, MAX_DESC_LENGTH)).toHaveLength(MAX_DESC_LENGTH)
  })

  it('buildFigurinePrompt with a 600-char description produces a non-empty prompt', () => {
    const longDesc = 'a brave hero '.repeat(50).slice(0, MAX_DESC_LENGTH)
    const prompt = buildFigurinePrompt(longDesc, 'realistic', 'ichigo')
    expect(prompt.length).toBeGreaterThan(0)
    expect(prompt).toContain(longDesc.slice(0, 20))
  })
})

describe('EG-03 — special characters do not break prompt building', () => {
  it('sanitizeInput strips control characters but preserves angle brackets', () => {
    const input = '<script>\x01alert(1)\x1F</script>'
    const result = sanitizeInput(input)
    expect(result).not.toMatch(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/)
    expect(result).toContain('<script>')
  })

  it('buildFigurinePrompt does not throw when description contains special chars', () => {
    const desc = 'a warrior with <angle> "quotes" and \'apostrophes\' & ampersand'
    expect(() => buildFigurinePrompt(desc, 'realistic', 'ichigo')).not.toThrow()
  })

  it('buildFigurinePrompt includes the special-char description verbatim', () => {
    const desc = 'a warrior with <horns> and "fierce" eyes'
    expect(buildFigurinePrompt(desc, 'realistic', 'ichigo')).toContain(desc)
  })
})

describe('EG-04 — very short description works', () => {
  it('buildFigurinePrompt with a single-word description produces a valid prompt', () => {
    const prompt = buildFigurinePrompt('cat', 'realistic', 'ichigo')
    expect(prompt).toContain('cat')
    expect(prompt.length).toBeGreaterThan(50)
  })
})

describe('EG-05 — base hint at max field length is accepted', () => {
  it('sanitizeField preserves a MAX_FIELD_LENGTH-char base hint', () => {
    const longHint = 'x'.repeat(MAX_FIELD_LENGTH)
    expect(sanitizeField(longHint, MAX_FIELD_LENGTH)).toHaveLength(MAX_FIELD_LENGTH)
  })

  it('buildFigurinePrompt with a 100-char base hint includes it directly in the output', () => {
    const longHint = 'ancient stone temple '.repeat(5).slice(0, MAX_FIELD_LENGTH).trim()
    const prompt = buildFigurinePrompt('a warrior', 'realistic', 'ichigo', false, '', longHint)
    expect(prompt).toContain(`Base: ${longHint}`)
  })
})

// ── buildEyeApplyPrompt ───────────────────────────────────────────────────────

describe('buildEyeApplyPrompt', () => {
  it('returns a non-empty string', () => {
    expect(buildEyeApplyPrompt().length).toBeGreaterThan(0)
  })

  it('returns the same value on every call (pure, deterministic)', () => {
    expect(buildEyeApplyPrompt()).toBe(buildEyeApplyPrompt())
  })

  it('instructs to leave everything else unchanged', () => {
    expect(buildEyeApplyPrompt()).toContain('completely unchanged')
  })

  it('mandates erasing existing eyes as first step', () => {
    expect(buildEyeApplyPrompt()).toContain('MANDATORY FIRST STEP')
  })

  it('prohibits drawing over existing eyes', () => {
    expect(buildEyeApplyPrompt()).toContain('Do not draw over them')
  })

  it('prohibits original eyes from being visible in the final result', () => {
    expect(buildEyeApplyPrompt()).toContain('original eyes must not be visible in the final result')
  })

  it('clarifies the teardrop is the complete eye with no surrounding sclera', () => {
    expect(buildEyeApplyPrompt()).toContain('no visible sclera surrounding the teardrop')
  })

  it('forbids filling the eye solid black', () => {
    expect(buildEyeApplyPrompt()).toContain('must NOT be filled black')
  })

  it('covers bare face, partial mask, and full face mask cases', () => {
    const prompt = buildEyeApplyPrompt()
    expect(prompt).toContain('Bare face, no mask')
    expect(prompt).toContain('Partial mask')
    expect(prompt).toContain('Full face mask')
  })
})

// ── buildPackagingPrompt ──────────────────────────────────────────────────────

describe('buildPackagingPrompt', () => {
  const defaults = {
    desc: 'a pirate captain',
    style: 'realistic',
    packagingLabel: 'Blister Pack',
    packageColor: '#1d4ed8',
    packageBgColor: '#ffffff',
  }

  const build = (overrides = {}) => {
    const o = { ...defaults, ...overrides }
    return buildPackagingPrompt(o.desc, o.style, o.packagingLabel, o.packageColor, o.packageBgColor)
  }

  it('includes the packaging label', () => {
    expect(build()).toContain('Blister Pack')
  })

  it('includes the package primary color', () => {
    expect(build()).toContain('#1d4ed8')
  })

  it('includes the in-package background color', () => {
    expect(build()).toContain('#ffffff')
  })

  it('instructs model to use logos from additional references', () => {
    expect(build()).toContain('logos and graphic elements from the additional reference images')
  })

  it('uses a figurine mockup template for realistic style', () => {
    const result = build({ style: 'realistic' })
    expect(result).toContain('figurine')
    expect(result).toContain('same sculpt')
    expect(result).not.toContain('illustration artwork')
  })

  it('uses an illustration template for artwork style', () => {
    const result = build({ style: 'artwork' })
    expect(result).toContain('illustration artwork')
    expect(result).not.toContain('same sculpt')
  })

  it('appends anime/manga style tag for artwork style', () => {
    expect(build({ style: 'artwork' })).toContain('anime/manga style')
  })

  it('appends anime-style figure tag for realistic style', () => {
    expect(build({ style: 'realistic' })).toContain('anime-style figure')
  })

  it('realistic style: figurine must stay inside the box', () => {
    const result = build({ style: 'realistic' })
    expect(result).toContain('fully contained inside the box')
  })

  it('different colors produce distinct prompts', () => {
    const a = build({ packageColor: '#ff0000' })
    const b = build({ packageColor: '#00ff00' })
    expect(a).not.toBe(b)
  })
})
