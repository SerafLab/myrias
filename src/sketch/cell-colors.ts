import { backgroundCellColors } from './background.ts'
import type { Sketch } from './types.ts'

/** Overlay resolution per Cell. */
export const MASK_CELL_W = 8
export const MASK_CELL_H = 12

/** What is put over the background: RGBA, row-major, (cols * 8) x (rows * 12) pixels. */
export type Overlay = Uint8ClampedArray

export interface CellOverlay {
  /** Share (0..1) of every Cell covered by the overlay. */
  coverage: Float32Array
  /** Average overlay color of every covered Cell, sRGB 0..1, 3 floats per Cell. */
  colors: Float32Array
}

/** Per Cell: coverage and the average color of the overlay, weighted by alpha. */
export function cellOverlay(overlay: Overlay, cols: number, rows: number): CellOverlay {
  const width = cols * MASK_CELL_W
  const coverage = new Float32Array(cols * rows)
  const colors = new Float32Array(cols * rows * 3)
  const area = MASK_CELL_W * MASK_CELL_H * 255
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let alpha = 0
      let r = 0
      let g = 0
      let b = 0
      for (let y = 0; y < MASK_CELL_H; y++) {
        const rowStart = ((j * MASK_CELL_H + y) * width + i * MASK_CELL_W) * 4
        for (let x = 0; x < MASK_CELL_W; x++) {
          const p = rowStart + x * 4
          const a = overlay[p + 3]!
          alpha += a
          r += overlay[p]! * a
          g += overlay[p + 1]! * a
          b += overlay[p + 2]! * a
        }
      }
      const cell = j * cols + i
      coverage[cell] = alpha / area
      if (alpha > 0) {
        colors[cell * 3] = r / alpha / 255
        colors[cell * 3 + 1] = g / alpha / 255
        colors[cell * 3 + 2] = b / alpha / 255
      }
    }
  }
  return { coverage, colors }
}

/** Target color of every Cell: background mixed with the average overlay color by coverage (sRGB 0..1). */
export function cellColors(
  sketch: Sketch,
  cols: number,
  rows: number,
  ratio: number,
  overlay: Overlay | null,
): Float32Array {
  const colors = backgroundCellColors(sketch.background, cols, rows, ratio)
  if (!overlay) return colors
  const over = cellOverlay(overlay, cols, rows)
  for (let cell = 0; cell < over.coverage.length; cell++) {
    const a = over.coverage[cell]!
    for (let k = 0; k < 3; k++) {
      colors[cell * 3 + k] = colors[cell * 3 + k]! * (1 - a) + over.colors[cell * 3 + k]! * a
    }
  }
  return colors
}
