import type { FormatId } from './types.ts'

export const MIN_GRID_WIDTH = 40
export const MAX_GRID_WIDTH = 120
export const DEFAULT_GRID_WIDTH = 80

/** Width / height of the whole Mosaic. */
export const FORMAT_RATIO: Record<FormatId, number> = {
  '16:9': 16 / 9,
  '1:1': 1,
  '9:16': 9 / 16,
}

/** Cells are 2:3 (width:height), so the row count follows from the width and the format. */
export function gridRows(width: number, format: FormatId): number {
  return Math.max(1, Math.round((2 * width) / (3 * FORMAT_RATIO[format])))
}

/** Largest width <= 120 whose total Cell count fits in the Library (no Repeats). */
export function maxGridWidth(format: FormatId, librarySize: number): number {
  for (let width = MAX_GRID_WIDTH; width > 0; width--) {
    if (width * gridRows(width, format) <= librarySize) return width
  }
  return 0
}

export function clampGridWidth(width: number, format: FormatId, librarySize: number): number {
  const max = maxGridWidth(format, librarySize)
  return Math.min(Math.max(width, Math.min(MIN_GRID_WIDTH, max)), max)
}
