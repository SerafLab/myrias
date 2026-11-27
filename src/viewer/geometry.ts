/** World size of one Cell (2:3). Detail textures are twice this, so zoomed-in Posters stay sharp. */
export const CELL_W = 92
export const CELL_H = 138

/** Overview texture size per Cell and detail texture size per Poster. */
export const OVERVIEW_W = 16
export const OVERVIEW_H = 24
export const DETAIL_W = 184
export const DETAIL_H = 276

/** Detail Posters appear once a Cell is at least this wide on screen. */
export const DETAIL_MIN_CELL_PX = 48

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

export function detailActive(scale: number): boolean {
  return CELL_W * scale >= DETAIL_MIN_CELL_PX
}
