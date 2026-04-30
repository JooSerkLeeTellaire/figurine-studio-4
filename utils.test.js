import { describe, it, expect } from 'vitest'
import {
  sanitizeInput,
  sanitizeField,
  buildBaseDirective,
  buildFigurinePrompt,
  buildFigurinePromptArtRef,
  buildEyeApplyPrompt,
  buildPackagingPrompt,
  BASE_COMPLEXITY_LEVELS,
  BASE_COMPLEXITY_DESCS,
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
    // \x01 (SOH) and \x1F (US) should be stripped; \t and \n preserved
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

// ── buildBaseDirective ────────────────────────────────────────────────────────

describe('buildBaseDirective', () => {
  it('includes complexity description when no custom desc is given', () => {
    const result = buildBaseDirective(0, '')
    expect(result).toContain(BASE_COMPLEXITY_DESCS[0])
    expect(result).toContain('Base design:')
  })

  it('includes custom description when provided', () => {
    const result = buildBaseDirective(1, 'snowy mountain peak')
    expect(result).toContain('snowy mountain peak')
    expect(result).toContain(BASE_COMPLEXITY_DESCS[1])
  })

  it('ignores whitespace-only custom descriptions', () => {
    const result = buildBaseDirective(2, '   ')
    expect(result).not.toContain('   ')
    expect(result).toContain(BASE_COMPLEXITY_DESCS[2])
  })

  it('trims whitespace from the custom description', () => {
    const result = buildBaseDirective(0, '  city rooftop  ')
    expect(result).toContain('city rooftop')
    expect(result).not.toMatch(/^\s|\s$/)
  })

  it('produces a valid directive for every complexity level', () => {
    BASE_COMPLEXITY_LEVELS.forEach((_, i) => {
      const result = buildBaseDirective(i, '')
      expect(result.length).toBeGreaterThan(0)
      expect(result).toContain(BASE_COMPLEXITY_DESCS[i])
    })
  })
})

// ── buildFigurinePrompt ───────────────────────────────────────────────────────

describe('buildFigurinePrompt', () => {
  const defaults = {
    desc: 'a samurai warrior',
    style: 'realistic',
    animeEnhance: false,
    attitude: 2,   // Confident
    pose: 0,       // Standing
    brandStyle: 'ichigo',
    baseComplexity: 1,
    baseDesc: '',
  }

  const build = (overrides = {}) => {
    const o = { ...defaults, ...overrides }
    return buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc)
  }

  it('includes the character description', () => {
    expect(build()).toContain('a samurai warrior')
  })

  it('includes the pose prompt text', () => {
    // pose 0 = Standing
    expect(build()).toContain('classic upright neutral stance')
  })

  it('includes the attitude prompt text', () => {
    // attitude 2 = Confident
    expect(build()).toContain('composed and assured stance')
  })

  it('includes the base directive', () => {
    expect(build({ baseDesc: 'volcano crater' })).toContain('volcano crater')
  })

  it('returns a realistic-style prompt for style=realistic with ichigo brand', () => {
    const result = build({ style: 'realistic' })
    expect(result).toContain('product photograph')
    expect(result).not.toContain('concept illustration')
  })

  it('returns an artwork-style prompt for style=artwork with ichigo brand', () => {
    const result = build({ style: 'artwork' })
    expect(result).toContain('concept illustration')
    expect(result).not.toContain('product photograph')
  })

  it('includes the anime directive when animeEnhance is true', () => {
    expect(build({ animeEnhance: true })).toContain('Anime direction:')
  })

  it('excludes the anime directive when animeEnhance is false', () => {
    expect(build({ animeEnhance: false })).not.toContain('Anime direction:')
  })

  it('uses Precious Moments directive for precious_moments brand', () => {
    const result = build({ brandStyle: 'precious_moments' })
    expect(result).toContain('Precious Moments')
    expect(result).not.toContain('Chibi-inspired')
  })

  it('does not include anime directive for precious_moments brand even with animeEnhance', () => {
    const result = build({ brandStyle: 'precious_moments', animeEnhance: true })
    expect(result).not.toContain('Anime direction:')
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

  it('leads with a single-piece resin-cast framing for all style/brand combos', () => {
    const combos = [
      {},
      { style: 'artwork' },
      { brandStyle: 'precious_moments' },
      { brandStyle: 'precious_moments', style: 'artwork' },
    ]
    combos.forEach(override => {
      const result = build(override)
      expect(result.startsWith('Single-piece resin-cast')).toBe(true)
    })
  })

  it('prohibits floating elements in all style/brand combos', () => {
    const result = build()
    expect(result).toContain('no floating parts')
    expect(result).toContain('No floating elements anywhere')
  })

  it('requires all elements to connect to body or base', () => {
    expect(build()).toContain('physically connected to body or base')
  })

  it('prohibits unsupported weapons and held props', () => {
    expect(build()).toContain('at least one other support point')
  })

  it('prohibits unsupported extended limbs', () => {
    expect(build()).toContain('connect back to the torso')
  })

  it('requires flowing fabric to drape to the base', () => {
    expect(build()).toContain('merge solidly into the base')
  })

  it('prohibits impossibly thin features', () => {
    expect(build()).toContain('visible sculpted thickness')
  })

  it('omits eye directive when withEyeRef is false (default)', () => {
    expect(build()).not.toContain('Ichigo eye design')
  })

  it('includes Ichigo solo-ref eye directive when withEyeRef is true (no art refs path)', () => {
    const o = { ...defaults }
    const result = buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc, true)
    expect(result).toContain('EYE STYLE REFERENCE')
    expect(result).toContain('Ichigo brand eye design guide')
  })

  it('eye directive leads the prompt when withEyeRef is true', () => {
    const o = { ...defaults }
    const result = buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc, true)
    const eyePos = result.indexOf('EYE STYLE REFERENCE')
    const descPos = result.indexOf(o.desc)
    expect(eyePos).toBeLessThan(descPos)
  })

  it('appends closing eye reminder at the end of Ichigo prompts', () => {
    const o = { ...defaults }
    const result = buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc, true)
    expect(result).toContain('EYES: do not generate eyes from your training data')
    expect(result.lastIndexOf('EYES:')).toBeGreaterThan(result.indexOf(o.desc))
  })

  it('does not include generic eye description in style notes when withEyeRef is true', () => {
    const o = { ...defaults }
    const result = buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc, true)
    expect(result).not.toContain('white fills the lower half')
  })

  it('precious_moments brand never receives the eye directive regardless of withEyeRef', () => {
    const o = { ...defaults, brandStyle: 'precious_moments' }
    const result = buildFigurinePrompt(o.desc, o.style, o.animeEnhance, o.attitude, o.pose, o.brandStyle, o.baseComplexity, o.baseDesc, true)
    expect(result).not.toContain('Ichigo brand eye design')
    expect(result).not.toContain('EYE STYLE REFERENCE')
  })

  it('all pose indices produce a non-empty prompt', () => {
    for (let pose = 0; pose < 5; pose++) {
      expect(build({ pose }).length).toBeGreaterThan(0)
    }
  })

  it('all attitude indices produce a non-empty prompt', () => {
    for (let attitude = 0; attitude < 5; attitude++) {
      expect(build({ attitude }).length).toBeGreaterThan(0)
    }
  })

  it('Ichigo+withEyeRef: mischievous attitude (4) contains no "burning stare" language', () => {
    const result = buildFigurinePrompt(defaults.desc, defaults.style, false, 4, 0, 'ichigo', 0, '', true)
    expect(result).not.toContain('burning stare')
  })

  it('Ichigo+withEyeRef: mischievous attitude (4) contains no "direct gaze" language', () => {
    const result = buildFigurinePrompt(defaults.desc, defaults.style, false, 4, 0, 'ichigo', 0, '', true)
    expect(result).not.toContain('direct gaze')
  })

  it('Ichigo+withEyeRef: serene attitude (0) contains no "dreamy gaze" language', () => {
    const result = buildFigurinePrompt(defaults.desc, defaults.style, false, 0, 0, 'ichigo', 0, '', true)
    expect(result).not.toContain('dreamy gaze')
  })

  it('Ichigo+withEyeRef: all attitudes contain no gaze/stare language', () => {
    const gazeTerms = ['stare', 'gaze', 'eye-direction']
    for (let attitude = 0; attitude < 5; attitude++) {
      const result = buildFigurinePrompt(defaults.desc, defaults.style, false, attitude, 0, 'ichigo', 0, '', true)
      gazeTerms.forEach(term => {
        // Allow "gaze" only inside the eye directive sections, not in the attitude portion
        // Check the attitude section doesn't contain stare/gaze by verifying the ICHIGO_ATTITUDES prompts are used
        const attitudeSectionStart = result.indexOf('Attitude and expression:')
        const attitudeSectionEnd = result.indexOf('.', attitudeSectionStart)
        const attitudeSection = result.slice(attitudeSectionStart, attitudeSectionEnd)
        expect(attitudeSection).not.toContain(term)
      })
    }
  })

  it('Ichigo without withEyeRef: mischievous attitude uses ICHIGO_ATTITUDES (no stare language)', () => {
    const result = buildFigurinePrompt(defaults.desc, defaults.style, false, 4, 0, 'ichigo', 0, '', false)
    expect(result).not.toContain('burning stare')
    expect(result).toContain('playful grin')
  })

  it('Ichigo without withEyeRef: does not include eye reference directive', () => {
    const result = buildFigurinePrompt(defaults.desc, defaults.style, false, 0, 0, 'ichigo', 0, '', false)
    expect(result).not.toContain('IMAGE ROLES')
    expect(result).not.toContain('EYE STYLE REFERENCE')
  })
})

// ── Test Plan — PO-02: prompt reflects current settings ───────────────────────
// These tests assert that changing a control actually changes the prompt,
// making them resistant to mutations that remove the pose/attitude lookup.

describe('Test Plan PO-02 — prompt is unique per pose and attitude', () => {
  it('each of the 5 poses produces a distinct figurine prompt', () => {
    const prompts = [0, 1, 2, 3, 4].map(pose =>
      buildFigurinePrompt('a warrior', 'realistic', false, 2, pose, 'ichigo', 1, '')
    )
    expect(new Set(prompts).size).toBe(5)
  })

  it('each of the 5 attitudes produces a distinct figurine prompt', () => {
    const prompts = [0, 1, 2, 3, 4].map(attitude =>
      buildFigurinePrompt('a warrior', 'realistic', false, attitude, 0, 'ichigo', 1, '')
    )
    expect(new Set(prompts).size).toBe(5)
  })

  it('each of the 4 base complexity levels produces a distinct prompt', () => {
    const prompts = [0, 1, 2, 3].map(base =>
      buildFigurinePrompt('a warrior', 'realistic', false, 2, 0, 'ichigo', base, '')
    )
    expect(new Set(prompts).size).toBe(4)
  })

  it('art-ref path: each of the 5 poses produces a distinct prompt', () => {
    const prompts = [0, 1, 2, 3, 4].map(pose =>
      buildFigurinePromptArtRef('a warrior', 2, pose, false, 'ichigo', 1, '')
    )
    expect(new Set(prompts).size).toBe(5)
  })

  it('art-ref path: each of the 5 attitudes produces a distinct prompt', () => {
    const prompts = [0, 1, 2, 3, 4].map(attitude =>
      buildFigurinePromptArtRef('a warrior', attitude, 0, false, 'ichigo', 1, '')
    )
    expect(new Set(prompts).size).toBe(5)
  })

  it('non-art-ref and art-ref paths produce different prompts for the same inputs', () => {
    const noRef = buildFigurinePrompt('a warrior', 'realistic', false, 2, 0, 'ichigo', 1, '')
    const artRef = buildFigurinePromptArtRef('a warrior', 2, 0, false, 'ichigo', 1, '')
    expect(noRef).not.toBe(artRef)
  })
})

// ── Test Plan — EG-02 / EG-03 / EG-04 / EG-05: edge case inputs ──────────────

describe('Test Plan EG-02 — 600-char description is accepted', () => {
  it('sanitizeInput preserves a exactly-MAX_DESC_LENGTH string unchanged', () => {
    const longDesc = 'a'.repeat(MAX_DESC_LENGTH)
    expect(sanitizeInput(longDesc, MAX_DESC_LENGTH)).toHaveLength(MAX_DESC_LENGTH)
  })

  it('buildFigurinePrompt with a 600-char description produces a non-empty prompt', () => {
    const longDesc = 'a brave hero '.repeat(50).slice(0, MAX_DESC_LENGTH)
    const prompt = buildFigurinePrompt(longDesc, 'realistic', false, 2, 0, 'ichigo', 1, '')
    expect(prompt.length).toBeGreaterThan(0)
    expect(prompt).toContain(longDesc.slice(0, 20))
  })
})

describe('Test Plan EG-03 — special characters do not break prompt building', () => {
  it('sanitizeInput strips control characters from a string containing angle brackets', () => {
    // Angle brackets are printable — they pass through. Control chars are stripped.
    const input = '<script>\x01alert(1)\x1F</script>'
    const result = sanitizeInput(input)
    expect(result).not.toMatch(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/)
    expect(result).toContain('<script>')
  })

  it('buildFigurinePrompt does not throw when description contains HTML-like special chars', () => {
    const desc = 'a warrior with <angle> "quotes" and \'apostrophes\' & ampersand'
    expect(() => buildFigurinePrompt(desc, 'realistic', false, 2, 0, 'ichigo', 1, '')).not.toThrow()
  })

  it('buildFigurinePrompt includes the special-char description verbatim in the output', () => {
    const desc = 'a warrior with <horns> and "fierce" eyes'
    const prompt = buildFigurinePrompt(desc, 'realistic', false, 2, 0, 'ichigo', 1, '')
    expect(prompt).toContain(desc)
  })
})

describe('Test Plan EG-04 — very short description works', () => {
  it('buildFigurinePrompt with a single-word description produces a valid prompt', () => {
    const prompt = buildFigurinePrompt('cat', 'realistic', false, 2, 0, 'ichigo', 1, '')
    expect(prompt).toContain('cat')
    expect(prompt.length).toBeGreaterThan(50)
  })
})

describe('Test Plan EG-05 — base description at max field length is accepted', () => {
  it('sanitizeField preserves a MAX_FIELD_LENGTH-char base description', () => {
    const longBaseDesc = 'x'.repeat(MAX_FIELD_LENGTH)
    expect(sanitizeField(longBaseDesc, MAX_FIELD_LENGTH)).toHaveLength(MAX_FIELD_LENGTH)
  })

  it('buildBaseDirective with a 100-char base description includes it in the output', () => {
    const longBaseDesc = 'ancient stone temple '.repeat(5).slice(0, MAX_FIELD_LENGTH)
    const directive = buildBaseDirective(1, longBaseDesc)
    expect(directive).toContain(longBaseDesc.trim())
  })
})

// ── buildFigurinePromptArtRef ─────────────────────────────────────────────────

describe('buildFigurinePromptArtRef', () => {
  const build = (overrides = {}) => {
    const o = {
      desc: 'a fox spirit',
      attitude: 1,
      pose: 2,
      animeEnhance: false,
      brandStyle: 'ichigo',
      baseComplexity: 0,
      baseDesc: '',
      ...overrides,
    }
    return buildFigurinePromptArtRef(o.desc, o.attitude, o.pose, o.animeEnhance, o.brandStyle, o.baseComplexity, o.baseDesc)
  }

  it('includes the character description', () => {
    expect(build()).toContain('a fox spirit')
  })

  it('includes pose and attitude prompt text', () => {
    // pose 2 = Heroic, attitude 1 = Gentle
    expect(build()).toContain('powerful wide stance')
    expect(build()).toContain('warm friendly expression')
  })

  it('includes the anime directive when animeEnhance is true', () => {
    expect(build({ animeEnhance: true })).toContain('Anime direction:')
  })

  it('excludes the anime directive when animeEnhance is false', () => {
    expect(build({ animeEnhance: false })).not.toContain('Anime direction:')
  })

  it('uses Precious Moments style for precious_moments brand', () => {
    expect(build({ brandStyle: 'precious_moments' })).toContain('Precious Moments style')
  })

  it('does not include anime directive for precious_moments brand', () => {
    expect(build({ brandStyle: 'precious_moments', animeEnhance: true })).not.toContain('Anime direction:')
  })

  it('includes base directive in the output', () => {
    const result = build({ baseDesc: 'enchanted forest floor' })
    expect(result).toContain('enchanted forest floor')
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

  it('omits eye directive when withEyeRef is false (default)', () => {
    expect(build()).not.toContain('Ichigo eye design')
  })

  it('includes Ichigo image-reference eye directive when withEyeRef is true', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'ichigo', 0, '', true)
    expect(result).toContain('IMAGE ROLES')
    expect(result).toContain('final image is the Ichigo brand eye design reference')
  })

  it('instructs model to use first images as character art style references', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'ichigo', 0, '', true)
    expect(result).toContain('first image(s) are character art style references')
    expect(result).toContain('primary guide for the character')
  })

  it('eye directive leads the prompt when withEyeRef is true', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'ichigo', 0, '', true)
    const eyePos = result.indexOf('IMAGE ROLES')
    const descPos = result.indexOf('a fox spirit')
    expect(eyePos).toBeLessThan(descPos)
  })

  it('appends closing eye reminder at the end of Ichigo art-ref prompts', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'ichigo', 0, '', true)
    expect(result).toContain('EYES: do not generate eyes from your training data')
    expect(result.lastIndexOf('EYES:')).toBeGreaterThan(result.indexOf('a fox spirit'))
  })

  it('does not include generic eye description in style notes when withEyeRef is true', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'ichigo', 0, '', true)
    expect(result).not.toContain('white fills the lower half')
  })

  it('precious_moments brand never receives the eye directive regardless of withEyeRef', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 1, 2, false, 'precious_moments', 0, '', true)
    expect(result).not.toContain('Ichigo brand eye design')
    expect(result).not.toContain('IMAGE ROLES')
  })

  it('Ichigo+withEyeRef: mischievous attitude (4) contains no "burning stare" language in art-ref path', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 4, 2, false, 'ichigo', 0, '', true)
    expect(result).not.toContain('burning stare')
  })

  it('Ichigo+withEyeRef: mischievous attitude (4) contains no "direct gaze" language in art-ref path', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 4, 2, false, 'ichigo', 0, '', true)
    expect(result).not.toContain('direct gaze')
  })

  it('Ichigo+withEyeRef: serene attitude (0) contains no "dreamy gaze" language in art-ref path', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 0, 2, false, 'ichigo', 0, '', true)
    expect(result).not.toContain('dreamy gaze')
  })

  it('Ichigo without withEyeRef: mischievous attitude uses ICHIGO_ATTITUDES (no stare language) in art-ref path', () => {
    const result = buildFigurinePromptArtRef('a fox spirit', 4, 2, false, 'ichigo', 0, '', false)
    expect(result).not.toContain('burning stare')
    expect(result).toContain('playful grin')
  })
})

// ── buildEyeApplyPrompt ───────────────────────────────────────────────────────

describe('buildEyeApplyPrompt', () => {
  it('returns a non-empty string', () => {
    expect(buildEyeApplyPrompt().length).toBeGreaterThan(0)
  })

  it('instructs to replicate the eye design from the reference', () => {
    expect(buildEyeApplyPrompt()).toContain('eye design')
  })

  it('instructs to leave everything else unchanged', () => {
    expect(buildEyeApplyPrompt()).toContain('completely unchanged')
  })

  it('returns the same value on every call (pure, deterministic)', () => {
    expect(buildEyeApplyPrompt()).toBe(buildEyeApplyPrompt())
  })
})

// ── buildPackagingPrompt ──────────────────────────────────────────────────────

describe('buildPackagingPrompt', () => {
  const defaults = {
    desc: 'a pirate captain',
    style: 'realistic',
    animeEnhance: false,
    packagingLabel: 'Blister Pack',
    packageColor: '#1d4ed8',
    packageBgColor: '#ffffff',
  }

  const build = (overrides = {}) => {
    const o = { ...defaults, ...overrides }
    return buildPackagingPrompt(o.desc, o.style, o.animeEnhance, o.packagingLabel, o.packageColor, o.packageBgColor)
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

  it('instructs model to use logos and graphic elements from additional references', () => {
    expect(build()).toContain('logos and graphic elements from the additional reference images')
  })

  it('uses a figure/mockup template for realistic style', () => {
    expect(build({ style: 'realistic' })).toContain('figurine')
    expect(build({ style: 'realistic' })).not.toContain('illustration artwork')
  })

  it('uses an illustration template for artwork style', () => {
    const result = build({ style: 'artwork' })
    expect(result).toContain('illustration artwork')
    expect(result).not.toContain('same sculpt')
  })

  it('appends anime/manga style tag for artwork + animeEnhance', () => {
    expect(build({ style: 'artwork', animeEnhance: true })).toContain('anime/manga style')
  })

  it('appends anime-style figure tag for realistic + animeEnhance', () => {
    expect(build({ style: 'realistic', animeEnhance: true })).toContain('anime-style figure')
  })

  it('includes no anime tag when animeEnhance is false', () => {
    const result = build({ animeEnhance: false })
    expect(result).not.toContain('anime')
  })
})
