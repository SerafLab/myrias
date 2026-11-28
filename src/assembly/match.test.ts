import { describe, expect, test } from 'vitest'
import { generateTestLibrary } from '../library/generate.ts'
import { backgroundCellColors } from '../sketch/background.ts'
import { FORMAT_RATIO, gridRows } from '../sketch/grid.ts'
import { assignPosters, hexToOklab, rgbToOklab } from './match.ts'

const library = generateTestLibrary()
const posterLab = hexToOklab(library.posters.map((p) => p.color))

function assembleGradient(width: number, format: '16:9' | '1:1' | '9:16', angle: number) {
  const rows = gridRows(width, format)
  const colors = backgroundCellColors(
    { kind: 'linear', from: '#ffffff', to: '#000000', angle },
    width,
    rows,
    FORMAT_RATIO[format],
  )
  return { rows, assignment: assignPosters(posterLab, rgbToOklab(colors)) }
}

describe('assignPosters', () => {
  test('every Cell holds a different Poster at the maximum grid', () => {
    const { rows, assignment } = assembleGradient(120, '1:1', 45)
    expect(assignment).toHaveLength(120 * rows)
    expect(new Set(assignment).size).toBe(assignment.length)
  })

  test('a Cell with an exact color match gets a Poster of that color', () => {
    const target = library.posters[1234]!
    const cell = rgbToOklab(Float32Array.from([0, 0, 0, 0.5, 0.5, 0.5]))
    // Replace the second Cell's target with the exact Poster color.
    cell.set(posterLab.subarray(1234 * 3, 1234 * 3 + 3), 3)
    const assignment = assignPosters(posterLab, cell)
    expect(library.posters[assignment[1]!]!.color).toBe(target.color)
  })

  test('the same inputs give the same assignment', () => {
    const a = assembleGradient(80, '16:9', 90).assignment
    const b = assembleGradient(80, '16:9', 90).assignment
    expect([...a]).toEqual([...b])
  })

  test('white-to-black gradient gets lighter Posters on the left', () => {
    const width = 80
    const { rows, assignment } = assembleGradient(width, '16:9', 90)
    const lightness = Array.from({ length: width }, (_, i) => {
      let sum = 0
      for (let j = 0; j < rows; j++) sum += posterLab[assignment[j * width + i]! * 3]!
      return sum / rows
    })
    // Average over groups of 10 columns: must fall monotonically left to right.
    const groups = Array.from({ length: 8 }, (_, g) => {
      const slice = lightness.slice(g * 10, g * 10 + 10)
      return slice.reduce((s, v) => s + v, 0) / 10
    })
    for (let g = 1; g < groups.length; g++) expect(groups[g]!).toBeLessThan(groups[g - 1]!)
  })

  test('a large uniform area uses the closest Posters once each, then the next closest', () => {
    const cellCount = 200
    const target = rgbToOklab(Float32Array.of(0.2, 0.8, 0.3)) // saturated green: rare in the Library
    const cells = new Float32Array(cellCount * 3)
    for (let c = 0; c < cellCount; c++) cells.set(target, c * 3)
    const assignment = assignPosters(posterLab, cells)

    const distance = (p: number) =>
      Math.hypot(posterLab[p * 3]! - target[0]!, posterLab[p * 3 + 1]! - target[1]!, posterLab[p * 3 + 2]! - target[2]!)
    const closest = Array.from({ length: library.posters.length }, (_, p) => p)
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, cellCount)
    expect(new Set(assignment)).toEqual(new Set(closest))
  })

  test('refuses more Cells than Posters', () => {
    expect(() => assignPosters(posterLab.subarray(0, 3), new Float32Array(6))).toThrow()
  })
})
