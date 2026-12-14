import { describe, expect, test } from 'vitest'
import { backgroundCellColors } from './background.ts'
import { cellColors, MASK_CELL_H, MASK_CELL_W, type Overlay } from './cell-colors.ts'
import { HEIGHT_FILL, inscriptionScale, visibleBounds, WIDTH_FILL } from './scale.ts'
import { DEFAULT_SETTINGS } from './settings.ts'
import type { Sketch } from './types.ts'

const at = (colors: Float32Array, cols: number, i: number, j: number) => [
  colors[(j * cols + i) * 3]!,
  colors[(j * cols + i) * 3 + 1]!,
  colors[(j * cols + i) * 3 + 2]!,
]

// Cell centers sit half a cell away from the Sketch corners/edges, so "corner" and "edge" Cells
// differ from the exact end colors by at most half a cell of gradient: 0.5 / 31 of the range in
// the shorter direction (31 rows). 0.05 comfortably bounds it while still catching wrong corners.
const HALF_CELL_TOLERANCE = 0.05

describe('CornerGradient background', () => {
  const cols = 81
  const rows = 31
  const colors = backgroundCellColors(
    { kind: 'corner', colors: ['#ff0000', '#0000ff', '#ffff00', '#000000'] },
    cols,
    rows,
    16 / 9,
  )

  test('corner Cells take the corner colors', () => {
    const expected: [number, number, [number, number, number]][] = [
      [0, 0, [1, 0, 0]],
      [cols - 1, 0, [0, 0, 1]],
      [0, rows - 1, [1, 1, 0]],
      [cols - 1, rows - 1, [0, 0, 0]],
    ]
    for (const [i, j, want] of expected) {
      const got = at(colors, cols, i, j)
      for (let k = 0; k < 3; k++) expect(Math.abs(got[k]! - want[k]!)).toBeLessThan(HALF_CELL_TOLERANCE)
    }
  })

  test('central Cell is the average of the four colors', () => {
    const got = at(colors, cols, (cols - 1) / 2, (rows - 1) / 2)
    const want = [(1 + 0 + 1 + 0) / 4, (0 + 0 + 1 + 0) / 4, (0 + 1 + 0 + 0) / 4]
    got.forEach((v, k) => expect(v).toBeCloseTo(want[k]!, 5))
  })

  test('top edge goes from white to black through grey', () => {
    const edge = backgroundCellColors(
      { kind: 'corner', colors: ['#ffffff', '#000000', '#ffffff', '#000000'] },
      cols,
      rows,
      16 / 9,
    )
    expect(at(edge, cols, 0, 0)[0]!).toBeGreaterThan(1 - HALF_CELL_TOLERANCE)
    expect(at(edge, cols, cols - 1, 0)[0]!).toBeLessThan(HALF_CELL_TOLERANCE)
    expect(at(edge, cols, (cols - 1) / 2, 0)[0]!).toBeCloseTo(0.5, 5)
  })
})

describe('LinearGradient background', () => {
  const cols = 80
  const rows = 30
  const gradient = (angle: number) =>
    backgroundCellColors({ kind: 'linear', from: '#ffffff', to: '#000000', angle }, cols, rows, 16 / 9)

  test('90deg: white on the left, black on the right, columns uniform', () => {
    const colors = gradient(90)
    // The outermost Cell centers are half a Cell (1/160 of the width) inside the ends.
    expect(at(colors, cols, 0, 0)[0]!).toBeGreaterThan(1 - 1 / cols)
    expect(at(colors, cols, cols - 1, 0)[0]!).toBeLessThan(1 / cols)
    for (let i = 0; i < cols; i++) {
      for (let j = 1; j < rows; j++) {
        expect(at(colors, cols, i, j)[0]!).toBeCloseTo(at(colors, cols, i, 0)[0]!, 6)
      }
    }
  })

  test('180deg: white on top, black at the bottom, rows uniform', () => {
    const colors = gradient(180)
    expect(at(colors, cols, 0, 0)[0]!).toBeGreaterThan(1 - 1 / rows)
    expect(at(colors, cols, 0, rows - 1)[0]!).toBeLessThan(1 / rows)
    for (let j = 0; j < rows; j++) {
      for (let i = 1; i < cols; i++) {
        expect(at(colors, cols, i, j)[0]!).toBeCloseTo(at(colors, cols, 0, j)[0]!, 6)
      }
    }
  })

  test('0deg runs bottom to top', () => {
    const colors = gradient(0)
    expect(at(colors, cols, 0, 0)[0]!).toBeLessThan(1 / rows)
    expect(at(colors, cols, 0, rows - 1)[0]!).toBeGreaterThan(1 - 1 / rows)
  })

  test('45deg follows CSS in the true 16:9 proportions, not a stretched square', () => {
    // CSS: direction (sin, -cos), line length w|sin| + h|cos|. At the top-center point of a
    // 16:9 box (w = 16/9, h = 1) that gives t = 0.5 + 0.5 / (16/9 + 1) = 0.68, so the color is
    // 0.32. A gradient computed in a unit square would give t = 0.75 (color 0.25) instead.
    const odd = backgroundCellColors({ kind: 'linear', from: '#ffffff', to: '#000000', angle: 45 }, 81, 31, 16 / 9)
    expect(at(odd, 81, 40, 0)[0]!).toBeCloseTo(0.32, 1)
    expect(Math.abs(at(odd, 81, 40, 0)[0]! - 0.32)).toBeLessThan(0.02)
    // Corners: top-right is the end color, bottom-left the start color (within half a Cell).
    expect(at(odd, 81, 80, 0)[0]!).toBeLessThan(HALF_CELL_TOLERANCE)
    expect(at(odd, 81, 0, 30)[0]!).toBeGreaterThan(1 - HALF_CELL_TOLERANCE)
  })
})

describe('cellColors with an overlay', () => {
  const sketch: Sketch = {
    background: { kind: 'linear', from: '#000000', to: '#000000', angle: 0 },
    inscription: { text: 'x', color: '#ffffff', font: 'rubik' },
    drawing: DEFAULT_SETTINGS.sketch.drawing,
    layer: 'inscription',
  }
  const cols = 2
  const rows = 1
  const overlayW = cols * MASK_CELL_W
  const overlayH = rows * MASK_CELL_H

  /** Paints pixel columns `xs` (inside the first Cell) with an opaque color. */
  const paint = (overlay: Overlay, xs: number[], [r, g, b]: [number, number, number]) => {
    for (let y = 0; y < overlayH; y++) {
      for (const x of xs) overlay.set([r, g, b, 255], (y * overlayW + x) * 4)
    }
  }

  test('a Cell half covered by a white Inscription on black is middle grey', () => {
    const overlay: Overlay = new Uint8ClampedArray(overlayW * overlayH * 4)
    paint(overlay, [0, 1, 2, 3], [255, 255, 255])
    const colors = cellColors(sketch, cols, rows, 2 / 3, overlay)
    expect(at(colors, cols, 0, 0)).toEqual([0.5, 0.5, 0.5])
    expect(at(colors, cols, 1, 0)).toEqual([0, 0, 0])
  })

  test('a Cell half red and half blue becomes their average, not the background', () => {
    const overlay: Overlay = new Uint8ClampedArray(overlayW * overlayH * 4)
    paint(overlay, [0, 1, 2, 3], [255, 0, 0])
    paint(overlay, [4, 5, 6, 7], [0, 0, 255])
    const [r, g, b] = at(cellColors(sketch, cols, rows, 2 / 3, overlay), cols, 0, 0)
    expect([r, g, b]).toEqual([0.5, 0, 0.5])
  })

  test('an emoji-like multi-color overlay keeps its per-Cell colors whatever the shape color is', () => {
    const overlay: Overlay = new Uint8ClampedArray(overlayW * overlayH * 4)
    // First Cell fully red, second Cell fully blue.
    for (let y = 0; y < overlayH; y++) {
      for (let x = 0; x < overlayW; x++) overlay.set(x < MASK_CELL_W ? [255, 0, 0, 255] : [0, 0, 255, 255], (y * overlayW + x) * 4)
    }
    const other = (color: string): Sketch => ({ ...sketch, layer: 'drawing', drawing: { id: 'camera', color } })
    const a = cellColors(other('#00ff00'), cols, rows, 2 / 3, overlay)
    const b = cellColors(other('#ffffff'), cols, rows, 2 / 3, overlay)
    expect([...a]).toEqual([1, 0, 0, 0, 0, 1])
    expect([...b]).toEqual([...a])
  })

  test('an empty overlay or no overlay leaves the pure background', () => {
    const empty = cellColors(sketch, cols, rows, 2 / 3, new Uint8ClampedArray(overlayW * overlayH * 4))
    const none = cellColors(sketch, cols, rows, 2 / 3, null)
    expect([...empty]).toEqual([...none])
    expect([...none]).toEqual([0, 0, 0, 0, 0, 0])
  })
})

describe('visibleBounds', () => {
  const W = 20
  const H = 10
  const image = () => new Uint8ClampedArray(W * H * 4)

  test('finds the box of the visible pixels', () => {
    const rgba = image()
    for (const [x, y] of [[3, 2], [12, 7], [8, 4]] as const) rgba[(y * W + x) * 4 + 3] = 255
    expect(visibleBounds(rgba, W, H)).toEqual({ x: 3, y: 2, w: 10, h: 6 })
  })

  test('ignores nearly transparent pixels and returns null for an empty image', () => {
    const rgba = image()
    rgba[(5 * W + 5) * 4 + 3] = 10
    expect(visibleBounds(rgba, W, H)).toBeNull()
  })
})

describe('inscriptionScale', () => {
  // 16:9 Mosaic mask at 80 x 30 Cells: 640 x 360 px.
  const W = 640
  const H = 360

  test('a short word is limited by width', () => {
    // "KINO" at the reference size: 300 wide, 80 tall ink.
    const s = inscriptionScale(300, 80, W, H)
    expect(300 * s).toBeCloseTo(WIDTH_FILL * W, 6)
    expect(80 * s).toBeLessThan(HEIGHT_FILL * H)
  })

  test('five lines are limited by height', () => {
    const inkHeight = 4 * 110 + 80
    const s = inscriptionScale(300, inkHeight, W, H)
    expect(inkHeight * s).toBeCloseTo(HEIGHT_FILL * H, 6)
    expect(300 * s).toBeLessThan(WIDTH_FILL * W)
  })

  test('margins remain on every side', () => {
    for (const [iw, ih] of [[300, 80], [100, 500], [900, 900]] as const) {
      const s = inscriptionScale(iw, ih, W, H)
      expect(iw * s).toBeLessThanOrEqual(WIDTH_FILL * W + 1e-9)
      expect(ih * s).toBeLessThanOrEqual(HEIGHT_FILL * H + 1e-9)
    }
  })
})
