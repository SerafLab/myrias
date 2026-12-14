/** World size of one Cell (2:3). */
export const CELL_W = 92
export const CELL_H = 138

/** Overview texture size per Cell. */
export const OVERVIEW_W = 16
export const OVERVIEW_H = 24

/** Detail Posters (TMDB `w185`) appear once a Cell is at least this wide on screen, in CSS px. */
export const DETAIL_MIN_CELL_PX = 48
/** Detail level only while at most this many Cells are visible, so they all fit in its cache. */
export const DETAIL_MAX_VISIBLE = 240
/** Close-up Posters (TMDB `w342`) once a Cell is wider than `w185` in physical pixels. */
export const CLOSEUP_MIN_CELL_DEVICE_PX = 185
/** Close-up level only while at most this many Cells are visible, so they all fit in its cache. */
export const CLOSEUP_MAX_VISIBLE = 60

/** At the closest zoom one Poster is this share of the viewing area height. */
export const MAX_ZOOM_POSTER_SHARE = 0.6

export function worldSize(cols: number, rows: number) {
  return { width: cols * CELL_W, height: rows * CELL_H }
}

/** Index (row-major) of the Cell under a world point, or null outside the Mosaic. */
export function cellAt(x: number, y: number, cols: number, rows: number): number | null {
  if (x < 0 || y < 0) return null
  const i = Math.floor(x / CELL_W)
  const j = Math.floor(y / CELL_H)
  if (i >= cols || j >= rows) return null
  return j * cols + i
}

export interface CellRange {
  i0: number
  i1: number
  j0: number
  j1: number
}

/** Inclusive range of Cells intersecting a world rectangle, or null if there are none. */
export function visibleCells(
  left: number,
  top: number,
  right: number,
  bottom: number,
  cols: number,
  rows: number,
): CellRange | null {
  const i0 = Math.max(0, Math.floor(left / CELL_W))
  const i1 = Math.min(cols - 1, Math.floor(right / CELL_W))
  const j0 = Math.max(0, Math.floor(top / CELL_H))
  const j1 = Math.min(rows - 1, Math.floor(bottom / CELL_H))
  return i0 > i1 || j0 > j1 ? null : { i0, i1, j0, j1 }
}

/** Zoom limits: from the whole Mosaic fitted into the screen to one Poster at ~60% of its height. */
export function zoomLimits(screenW: number, screenH: number, cols: number, rows: number) {
  const world = worldSize(cols, rows)
  const min = Math.min(screenW / world.width, screenH / world.height)
  const max = Math.max(min, (MAX_ZOOM_POSTER_SHARE * screenH) / CELL_H)
  return { min, max }
}

export type DetailLevel = 'overview' | 'detail' | 'closeup'

/** Which Poster images to show for a Cell `cellCssPx` wide on screen with `visible` Cells in view. */
export function detailLevel(cellCssPx: number, devicePixelRatio: number, visible: number): DetailLevel {
  if (cellCssPx < DETAIL_MIN_CELL_PX || visible > DETAIL_MAX_VISIBLE) return 'overview'
  if (cellCssPx * devicePixelRatio > CLOSEUP_MIN_CELL_DEVICE_PX && visible <= CLOSEUP_MAX_VISIBLE) return 'closeup'
  return 'detail'
}

/** Cells ordered by distance of their centers from the world point (x, y), nearest first. */
export function nearestFirst(cells: readonly number[], cols: number, x: number, y: number): number[] {
  const distance = (cell: number) => {
    const dx = ((cell % cols) + 0.5) * CELL_W - x
    const dy = (Math.floor(cell / cols) + 0.5) * CELL_H - y
    return dx * dx + dy * dy
  }
  return cells
    .map((cell) => ({ cell, d: distance(cell) }))
    .sort((a, b) => a.d - b.d)
    .map(({ cell }) => cell)
}

/** Top-left of the tooltip card: right of and below the pointer, flipped when it does not fit, kept inside the view. */
export function tooltipPosition(
  pointerX: number,
  pointerY: number,
  cardW: number,
  cardH: number,
  viewW: number,
  viewH: number,
  offset = 12,
  margin = 4,
): { left: number; top: number } {
  const place = (pointer: number, card: number, view: number) => {
    const preferred = pointer + offset
    const start = preferred + card + margin <= view ? preferred : pointer - offset - card
    return Math.max(margin, Math.min(start, view - card - margin))
  }
  return {
    left: place(pointerX, cardW, viewW),
    top: place(pointerY, cardH, viewH),
  }
}
