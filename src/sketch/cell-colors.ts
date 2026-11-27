import { backgroundCellColors, parseColor } from './background.ts'
import type { Sketch } from './types.ts'

/** Inscription mask resolution per Cell. */
export const MASK_CELL_W = 8
export const MASK_CELL_H = 12

/** Inscription mask: alpha 0..255 per pixel, row-major, (cols * 8) x (rows * 12). */
export type InscriptionMask = Uint8ClampedArray

/** Share (0..1) of every Cell covered by the Inscription. */
export function cellCoverage(mask: InscriptionMask, cols: number, rows: number): Float32Array {
  const maskWidth = cols * MASK_CELL_W
  const coverage = new Float32Array(cols * rows)
  const area = MASK_CELL_W * MASK_CELL_H * 255
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let sum = 0
      for (let y = 0; y < MASK_CELL_H; y++) {
        const rowStart = (j * MASK_CELL_H + y) * maskWidth + i * MASK_CELL_W
        for (let x = 0; x < MASK_CELL_W; x++) sum += mask[rowStart + x]!
      }
      coverage[j * cols + i] = sum / area
    }
  }
  return coverage
}

/** Target color of every Cell: background mixed with the Inscription color by coverage (sRGB 0..1). */
export function cellColors(
  sketch: Sketch,
  cols: number,
  rows: number,
  ratio: number,
  mask: InscriptionMask | null,
): Float32Array {
  const colors = backgroundCellColors(sketch.background, cols, rows, ratio)
  if (!mask) return colors
  const coverage = cellCoverage(mask, cols, rows)
  const ink = parseColor(sketch.inscription.color)
  for (let cell = 0; cell < coverage.length; cell++) {
    const a = coverage[cell]!
    for (let k = 0; k < 3; k++) {
      colors[cell * 3 + k] = colors[cell * 3 + k]! * (1 - a) + ink[k]! * a
    }
  }
  return colors
}
