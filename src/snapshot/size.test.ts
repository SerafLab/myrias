import { describe, expect, test } from 'vitest'
import { gridRows, maxGridWidth, MIN_GRID_WIDTH } from '../sketch/grid.ts'
import type { FormatId } from '../sketch/types.ts'
import { snapshotFileName, snapshotSize } from './size.ts'

const LIBRARY_SIZE = 9950
const LIMITS: Record<FormatId, number> = { '16:9': 3840, '1:1': 2560, '9:16': 3840 }

describe('snapshotSize', () => {
  test('16:9 at width 80 is 3840 x 2160', () => {
    const { width, height } = snapshotSize(80, gridRows(80, '16:9'), '16:9')
    expect([width, height]).toEqual([3840, 2160])
  })

  for (const format of Object.keys(LIMITS) as FormatId[]) {
    test(`${format}: every width keeps the longer side within 90-100% of the limit with whole 2:3 Cells`, () => {
      for (let cols = MIN_GRID_WIDTH; cols <= maxGridWidth(format, LIBRARY_SIZE); cols++) {
        const rows = gridRows(cols, format)
        const { width, height, cellWidth, cellHeight } = snapshotSize(cols, rows, format)
        const longer = Math.max(width, height)
        expect(longer, `${format} ${cols}`).toBeLessThanOrEqual(LIMITS[format])
        expect(longer, `${format} ${cols}`).toBeGreaterThanOrEqual(0.9 * LIMITS[format])
        expect(Number.isInteger(cellWidth) && cellWidth > 0).toBe(true)
        expect(cellHeight * 2).toBe(cellWidth * 3)
        expect([width, height]).toEqual([cols * cellWidth, rows * cellHeight])
      }
    })
  }
})

describe('snapshotFileName', () => {
  test('is named after the format', () => {
    expect(snapshotFileName('16:9')).toBe('myrias-16x9.jpg')
    expect(snapshotFileName('1:1')).toBe('myrias-1x1.jpg')
    expect(snapshotFileName('9:16')).toBe('myrias-9x16.jpg')
  })
})
