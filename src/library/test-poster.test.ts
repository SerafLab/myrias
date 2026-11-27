import { oklch } from 'culori'
import { describe, expect, test } from 'vitest'
import { generateTestLibrary } from './generate.ts'
import { posterDesign } from './test-poster.ts'

const { posters } = generateTestLibrary(2000)

describe('posterDesign', () => {
  test('is deterministic by id and color', () => {
    for (const p of posters.slice(0, 100)) {
      expect(posterDesign(p.id, p.color)).toEqual(posterDesign(p.id, p.color))
    }
  })

  test('uses every motif and both orientations across the Library', () => {
    const designs = posters.map((p) => posterDesign(p.id, p.color))
    expect(new Set(designs.map((d) => d.motif))).toEqual(new Set(['stripe', 'circle', 'diagonal']))
    expect(new Set(designs.map((d) => d.flipped))).toEqual(new Set([true, false]))
  })

  test('mean lightness of the shades equals the lightness of the Poster color', () => {
    for (const p of posters) {
      const d = posterDesign(p.id, p.color)
      const mean = (oklch(d.light)!.l + oklch(d.dark)!.l) / 2
      // Tolerance covers rounding of the shades to 8-bit hex.
      expect(Math.abs(mean - oklch(p.color)!.l)).toBeLessThan(0.01)
      expect(oklch(d.light)!.l).toBeGreaterThanOrEqual(oklch(d.dark)!.l)
    }
  })
})
