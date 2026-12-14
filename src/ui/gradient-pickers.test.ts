import { describe, expect, it } from 'vitest'
import { linearPickerPositions } from './gradient-pickers.ts'

describe('linearPickerPositions', () => {
  it('puts the end picker above the center at 0°', () => {
    const { from, to } = linearPickerPositions(0)
    expect(to.left).toBeCloseTo(50)
    expect(to.top).toBeCloseTo(20)
    expect(from.top).toBeCloseTo(80)
  })

  it('puts the end picker to the right of the center at 90°', () => {
    const { from, to } = linearPickerPositions(90)
    expect(to.left).toBeCloseTo(88)
    expect(to.top).toBeCloseTo(50)
    expect(from.left).toBeCloseTo(12)
  })

  it('keeps the pickers symmetric around the center', () => {
    const { from, to } = linearPickerPositions(135)
    expect(from.left + to.left).toBeCloseTo(100)
    expect(from.top + to.top).toBeCloseTo(100)
  })
})
