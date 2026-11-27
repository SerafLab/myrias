import { describe, expect, test } from 'vitest'
import { clampGridWidth, gridRows, maxGridWidth } from './grid.ts'

describe('gridRows', () => {
  test('80 wide in 16:9 gives 30 rows', () => {
    expect(gridRows(80, '16:9')).toBe(30)
  })
})

describe('maxGridWidth', () => {
  test('matches the largest width that fits a 10 000-Poster Library', () => {
    expect(maxGridWidth('16:9', 10_000)).toBe(120)
    expect(maxGridWidth('1:1', 10_000)).toBe(120)
    const w = maxGridWidth('9:16', 10_000)
    expect(w).toBe(91)
    expect(w * gridRows(w, '9:16')).toBeLessThanOrEqual(10_000)
    expect((w + 1) * gridRows(w + 1, '9:16')).toBeGreaterThan(10_000)
  })

  test('shrinks with a small Library', () => {
    const w = maxGridWidth('16:9', 1000)
    expect(w * gridRows(w, '16:9')).toBeLessThanOrEqual(1000)
  })
})

describe('clampGridWidth', () => {
  test('cuts 120 down to the 9:16 maximum after a format change', () => {
    expect(clampGridWidth(120, '1:1', 10_000)).toBe(120)
    expect(clampGridWidth(120, '9:16', 10_000)).toBe(maxGridWidth('9:16', 10_000))
  })

  test('raises too small widths to the minimum', () => {
    expect(clampGridWidth(10, '16:9', 10_000)).toBe(40)
  })
})
