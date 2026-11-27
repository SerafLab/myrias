import { describe, expect, test } from 'vitest'
import { CELL_H, CELL_W, cellAt, detailActive, visibleCells, zoomLimits } from './geometry.ts'

describe('cellAt', () => {
  const cols = 4
  const rows = 3

  test('maps world coordinates to a row-major Cell index', () => {
    expect(cellAt(1, 1, cols, rows)).toBe(0)
    expect(cellAt(CELL_W + 1, 1, cols, rows)).toBe(1)
    expect(cellAt(1, CELL_H + 1, cols, rows)).toBe(cols)
    expect(cellAt(3 * CELL_W + 5, 2 * CELL_H + 5, cols, rows)).toBe(cols * rows - 1)
  })

  test('treats Cell borders as belonging to the next Cell', () => {
    expect(cellAt(CELL_W, 0, cols, rows)).toBe(1)
  })

  test('returns null outside the Mosaic', () => {
    expect(cellAt(-1, 10, cols, rows)).toBeNull()
    expect(cellAt(10, -1, cols, rows)).toBeNull()
    expect(cellAt(cols * CELL_W, 10, cols, rows)).toBeNull()
    expect(cellAt(10, rows * CELL_H, cols, rows)).toBeNull()
  })
})

describe('visibleCells', () => {
  test('clips to the grid', () => {
    expect(visibleCells(-500, -500, 99999, 99999, 4, 3)).toEqual({ i0: 0, i1: 3, j0: 0, j1: 2 })
  })

  test('selects the intersecting Cells', () => {
    expect(visibleCells(CELL_W + 1, CELL_H + 1, 2 * CELL_W + 1, CELL_H + 2, 10, 10)).toEqual({
      i0: 1,
      i1: 2,
      j0: 1,
      j1: 1,
    })
  })

  test('returns null when nothing is visible', () => {
    expect(visibleCells(-100, 0, -10, 10, 4, 3)).toBeNull()
  })
})

describe('zoom', () => {
  test('the minimum fits the whole Mosaic, the maximum shows a Poster at 60% height', () => {
    const { min, max } = zoomLimits(1000, 600, 80, 30)
    expect(80 * CELL_W * min).toBeLessThanOrEqual(1000 + 1e-6)
    expect(30 * CELL_H * min).toBeLessThanOrEqual(600 + 1e-6)
    expect(CELL_H * max).toBeCloseTo(0.6 * 600, 6)
  })

  test('detail Posters appear at 48 px wide Cells', () => {
    expect(detailActive(47 / CELL_W)).toBe(false)
    expect(detailActive(48 / CELL_W)).toBe(true)
  })
})
