import { expect, test } from 'vitest'
import { cellsLabel } from './cells-label.ts'

test('the width reads «1 cell» or «80 cells»', () => {
  expect(cellsLabel(1)).toBe('1 cell')
  expect(cellsLabel(80)).toBe('80 cells')
})
