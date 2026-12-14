import { oklch } from 'culori'
import { describe, expect, test } from 'vitest'
import { generateTestLibrary } from './generate.ts'
import { libraryIndexSchema } from './schema.ts'

const library = generateTestLibrary()

describe('generateTestLibrary', () => {
  test('has 10 000 Posters with unique ids', () => {
    expect(library.posters).toHaveLength(10_000)
    expect(new Set(library.posters.map((p) => p.id)).size).toBe(10_000)
  })

  test('is deterministic', () => {
    expect(generateTestLibrary()).toEqual(library)
  })

  test('passes the index schema', () => {
    expect(libraryIndexSchema.safeParse(library).success).toBe(true)
  })

  test('has plausible years and a test image path', () => {
    for (const p of library.posters) {
      expect(p.year).toBeGreaterThanOrEqual(1960)
      expect(p.year).toBeLessThanOrEqual(2025)
      expect(p.poster).toBe(`/test-${p.id}.jpg`)
    }
  })

  test('dark Posters outnumber saturated green ones at least five to one', () => {
    let dark = 0
    let green = 0
    for (const p of library.posters) {
      const { l, c, h } = oklch(p.color)!
      // Dark: OKLab lightness below 0.35. Saturated green: hue 120-180 deg and chroma >= 0.1.
      if (l < 0.35) dark++
      if (h !== undefined && h >= 120 && h <= 180 && c >= 0.1) green++
    }
    expect(green).toBeGreaterThan(0)
    expect(dark).toBeGreaterThanOrEqual(5 * green)
  })
})
