import { expect, test } from 'vitest'
import { DRAWINGS, drawingById } from './drawings.ts'

test('the set has six shapes and six emoji, each with an English label', () => {
  expect(DRAWINGS.filter((d) => d.kind === 'shape')).toHaveLength(6)
  expect(DRAWINGS.filter((d) => d.kind === 'emoji')).toHaveLength(6)
  expect(new Set(DRAWINGS.map((d) => d.id)).size).toBe(12)
  for (const d of DRAWINGS) expect(d.label).toMatch(/^[A-Z][a-z]+( [a-z]+)?$/)
})

test('every emoji points to a bundled SVG', () => {
  for (const d of DRAWINGS) if (d.kind === 'emoji') expect(d.url).toMatch(/^data:image\/svg\+xml|\.svg$/)
  expect(drawingById('popcorn').kind).toBe('emoji')
})
