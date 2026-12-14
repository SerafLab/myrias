import type { FormatId } from '../sketch/types.ts'

/** Longest side of the Snapshot, px. */
const LIMIT: Record<FormatId, number> = { '16:9': 3840, '1:1': 2560, '9:16': 3840 }

export interface SnapshotSize {
  width: number
  height: number
  /** Cell size: whole pixels, 2:3. */
  cellWidth: number
  cellHeight: number
}

/** The largest whole 2:3 Cell that keeps the longer side within the limit of the format. */
export function snapshotSize(cols: number, rows: number, format: FormatId): SnapshotSize {
  const step = Math.floor(LIMIT[format] / Math.max(2 * cols, 3 * rows))
  return { width: 2 * step * cols, height: 3 * step * rows, cellWidth: 2 * step, cellHeight: 3 * step }
}

/** File name of the Snapshot: `myrias-16x9.jpg`. */
export function snapshotFileName(format: FormatId): string {
  return `myrias-${format.replace(':', 'x')}.jpg`
}
