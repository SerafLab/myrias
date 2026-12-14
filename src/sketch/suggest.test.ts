import { formatHex, hsl, parse } from 'culori'
import { describe, expect, test } from 'vitest'
import { MASK_CELL_H, MASK_CELL_W, type Overlay } from './cell-colors.ts'
import { DEFAULT_SETTINGS } from './settings.ts'
import { analyzeDrawing, LOW_VISIBILITY, suggestBackgrounds } from './suggest.ts'

const COLS = 80
const ROWS = 30
const RATIO = 16 / 9
const { background } = DEFAULT_SETTINGS.sketch

/** A solid block of one color in the middle of the Mosaic, like a Drawing of that color. */
function block(hex: string): Overlay {
  const { r, g, b } = parse(hex)! as { r: number; g: number; b: number }
  const width = COLS * MASK_CELL_W
  const height = ROWS * MASK_CELL_H
  const overlay = new Uint8ClampedArray(width * height * 4)
  for (let y = Math.floor(height * 0.25); y < height * 0.75; y++) {
    for (let x = Math.floor(width * 0.3); x < width * 0.7; x++) {
      overlay.set([Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), 255], (y * width + x) * 4)
    }
  }
  return overlay
}

const visibility = (hex: string) => analyzeDrawing(block(hex), background, COLS, ROWS, RATIO).visibility

describe('drawing visibility on the default background', () => {
  test('the white shape stands out', () => {
    expect(visibility('#ffffff')).toBeGreaterThan(LOW_VISIBILITY)
  })

  // Average colors of the movie camera, ticket and clapper board emoji measured in the app.
  test.each(['#4f4e4e', '#d8464a', '#676767'])('the emoji with the average color %s blends in', (hex) => {
    expect(visibility(hex)).toBeLessThan(LOW_VISIBILITY)
  })

  test('the average color of the Drawing is recovered', () => {
    expect(analyzeDrawing(block('#d8464a'), background, COLS, ROWS, RATIO).color).toBe('#d8464a')
  })
})

describe('suggestBackgrounds', () => {
  const lightness = (hex: string) => hsl(parse(hex)!).l

  test('for a white Drawing the best background is the dark one', () => {
    const [best] = suggestBackgrounds('#ffffff')
    expect(best!.name).toBe('Тёмный')
  })

  test('for a dark Drawing the best background is the light one', () => {
    const [best] = suggestBackgrounds('#111111')
    expect(best!.name).toBe('Светлый')
    expect(lightness(best!.colors[0])).toBeGreaterThan(0.5)
  })

  test('three offers, best first, all valid hex colors', () => {
    for (const color of ['#ffffff', '#111111', '#d8464a', '#f6a475']) {
      const offers = suggestBackgrounds(color)
      expect(offers).toHaveLength(3)
      expect(offers.map((o) => o.score)).toEqual([...offers.map((o) => o.score)].sort((a, b) => b - a))
      for (const offer of offers) {
        expect(offer.colors).toHaveLength(4)
        for (const c of offer.colors) expect(formatHex(c)).toBe(c)
      }
    }
  })
})
