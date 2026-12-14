import { describe, expect, test } from 'vitest'
import { MASK_CELL_H, MASK_CELL_W, type Overlay } from './cell-colors.ts'
import { DEFAULT_SETTINGS } from './settings.ts'
import type { Background } from './types.ts'
import { analyzeDrawing, LOW_VISIBILITY } from './suggest.ts'

const COLS = 80
const ROWS = 30
const RATIO = 16 / 9
/** A fixed Corner gradient, so these tests do not depend on the default Sketch. */
const background: Background = { kind: 'corner', colors: ['#c1121f', '#e07a1f', '#1d3a8a', '#0b6e6e'] }

/** A block in the middle of the Mosaic; its columns cycle through `colors`, like a multi-color emoji. */
function block(colors: [number, number, number][]): Overlay {
  const width = COLS * MASK_CELL_W
  const height = ROWS * MASK_CELL_H
  const overlay = new Uint8ClampedArray(width * height * 4)
  for (let y = Math.floor(height * 0.25); y < height * 0.75; y++) {
    for (let x = Math.floor(width * 0.3); x < width * 0.7; x++) {
      overlay.set([...colors[Math.floor(x / MASK_CELL_W) % colors.length]!, 255], (y * width + x) * 4)
    }
  }
  return overlay
}

const analyze = (colors: [number, number, number][]) => analyzeDrawing(block(colors), background, COLS, ROWS, RATIO)

// Emoji-like palettes: the movie camera (greys), the ticket (reds), the clapper board (greys and white).
const CAMERA: [number, number, number][] = [[79, 78, 78], [58, 58, 58], [99, 98, 98]]
const TICKET: [number, number, number][] = [[216, 70, 74], [183, 42, 60], [240, 120, 110]]
const CLAPPER: [number, number, number][] = [[103, 103, 103], [60, 60, 60], [230, 230, 230]]

describe('drawing visibility on the default background', () => {
  const onDefault = (colors: [number, number, number][]) =>
    analyzeDrawing(block(colors), DEFAULT_SETTINGS.sketch.background, COLS, ROWS, RATIO).visibility

  test('the white shape stands out and the movie camera blends in', () => {
    expect(onDefault([[255, 255, 255]])).toBeGreaterThan(LOW_VISIBILITY)
    expect(onDefault(CAMERA)).toBeLessThan(LOW_VISIBILITY)
  })
})

describe('drawing visibility on a Corner gradient', () => {
  test('the white shape stands out', () => {
    expect(analyze([[255, 255, 255]]).visibility).toBeGreaterThan(LOW_VISIBILITY)
  })

  test.each([[CAMERA], [TICKET], [CLAPPER]])('a dark or red multi-color emoji blends in', (colors) => {
    expect(analyze(colors).visibility).toBeLessThan(LOW_VISIBILITY)
  })

  test('the average color of the Drawing is recovered', () => {
    expect(analyze([[216, 70, 74]]).color).toBe('#d8464a')
  })
})

describe('background offers', () => {
  test.each([[[[255, 255, 255]]], [CAMERA], [TICKET], [CLAPPER], [[[17, 17, 17]]]] as [number, number, number][][][])(
    'every offer makes the Drawing stand out, best first',
    (colors) => {
      const overlay = block(colors)
      const { offers } = analyzeDrawing(overlay, background, COLS, ROWS, RATIO)
      expect(offers).toHaveLength(3)
      for (const offer of offers) {
        expect(offer.colors).toHaveLength(4)
        // Applying the offer really leaves the Drawing visible.
        const applied = analyzeDrawing(overlay, { kind: 'corner', colors: offer.colors }, COLS, ROWS, RATIO)
        expect(applied.visibility).toBeGreaterThanOrEqual(LOW_VISIBILITY)
        expect(applied.visibility).toBeCloseTo(offer.visibility, 6)
      }
      expect(offers.map((o) => o.visibility)).toEqual([...offers.map((o) => o.visibility)].sort((a, b) => b - a))
    },
  )

  test('a mid-tone Drawing gets one dark, one light and one contrasting background', () => {
    const kinds = analyze([[216, 70, 74]]).offers.map((o) => o.kind)
    expect([...kinds].sort()).toEqual(['contrast', 'dark', 'light'])
  })

  test('a white Drawing still gets a dark and a contrasting background, not only the darkest ones', () => {
    const kinds = analyze([[255, 255, 255]]).offers.map((o) => o.kind)
    expect(kinds).toContain('dark')
    expect(kinds).toContain('contrast')
  })

  test('a white Drawing gets a dark best background, a dark one a light one', () => {
    expect(['Dark', 'Black']).toContain(analyze([[255, 255, 255]]).offers[0]!.name)
    expect(['Light', 'White']).toContain(analyze([[17, 17, 17]]).offers[0]!.name)
  })
})
