import { describe, expect, test } from 'vitest'
import { CELL_H, CELL_W, cellAt, detailLevel, nearestFirst, tooltipPosition, visibleCells, zoomLimits } from './geometry.ts'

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
    expect(visibleCells(-500, -500, 99999, 99999, 4, 3)).toEqual({
      i0: 0,
      i1: 3,
      j0: 0,
      j1: 2,
    })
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
})

describe('detailLevel', () => {
  test('detail Posters appear at 48 CSS px wide Cells', () => {
    expect(detailLevel(47, 1, 100)).toBe('overview')
    expect(detailLevel(48, 1, 100)).toBe('detail')
  })

  test('close-up once a Cell is wider than w185 in physical pixels', () => {
    expect(detailLevel(100, 2, 30)).toBe('closeup')
    expect(detailLevel(185, 1, 30)).toBe('detail')
    expect(detailLevel(186, 1, 30)).toBe('closeup')
  })

  test('no detail with 241 visible Cells', () => {
    expect(detailLevel(60, 1, 240)).toBe('detail')
    expect(detailLevel(60, 1, 241)).toBe('overview')
  })

  test('close-up falls back to detail when too many Cells are visible for its cache', () => {
    expect(detailLevel(200, 1, 61)).toBe('detail')
  })
})

describe('nearestFirst', () => {
  test('orders the Cells of a Mosaic from its center to the edges', () => {
    const cols = 3
    const rows = 3
    const all = Array.from({ length: cols * rows }, (_, i) => i)
    const order = nearestFirst(all, cols, (cols * CELL_W) / 2, (rows * CELL_H) / 2)
    expect(order[0]).toBe(4)
    // Edge midpoints before corners: Cells are taller than wide, so left/right come first.
    expect(order.slice(1, 3).sort()).toEqual([3, 5])
    expect(order.slice(3, 5).sort()).toEqual([1, 7])
    expect(order.slice(5).sort()).toEqual([0, 2, 6, 8])
  })
})

describe('tooltipPosition', () => {
  test('sits right of and below the pointer when it fits', () => {
    expect(tooltipPosition(100, 100, 200, 80, 800, 600)).toEqual({
      left: 112,
      top: 112,
    })
  })

  test('flips left near the right edge', () => {
    expect(tooltipPosition(700, 100, 200, 80, 800, 600).left).toBe(488)
  })

  test('flips above near the bottom edge', () => {
    expect(tooltipPosition(100, 560, 200, 80, 800, 600).top).toBe(468)
  })

  test('is clamped inside a narrow view', () => {
    const { left } = tooltipPosition(70, 100, 260, 80, 343, 600)
    expect(left).toBe(4)
    expect(left + 260).toBeLessThanOrEqual(343 - 4)
  })
})
