import { describe, expect, test } from 'vitest'
import { backgroundCellColors } from './background.ts'
import { assemblyKey, DEFAULT_SETTINGS } from './settings.ts'

describe('assemblyKey', () => {
  test('does not change with the Tint, so a Tint change never reassembles', () => {
    expect(assemblyKey({ ...DEFAULT_SETTINGS, tint: 0.4 })).toBe(assemblyKey({ ...DEFAULT_SETTINGS, tint: 0 }))
  })

  test('changes with every other setting', () => {
    const base = assemblyKey(DEFAULT_SETTINGS)
    expect(assemblyKey({ ...DEFAULT_SETTINGS, width: 90 })).not.toBe(base)
    expect(assemblyKey({ ...DEFAULT_SETTINGS, format: '1:1' })).not.toBe(base)
    const sketch = { ...DEFAULT_SETTINGS.sketch, inscription: { ...DEFAULT_SETTINGS.sketch.inscription, text: 'X' } }
    expect(assemblyKey({ ...DEFAULT_SETTINGS, sketch })).not.toBe(base)
    const layer = { ...DEFAULT_SETTINGS.sketch, layer: 'drawing' as const }
    expect(assemblyKey({ ...DEFAULT_SETTINGS, sketch: layer })).not.toBe(base)
    const drawing = { ...DEFAULT_SETTINGS.sketch, drawing: { id: 'star' as const, color: '#ff0000' } }
    expect(assemblyKey({ ...DEFAULT_SETTINGS, sketch: drawing })).not.toBe(base)
  })

  test('the default Sketch is still the «CINEMA» Inscription', () => {
    expect(DEFAULT_SETTINGS.sketch.layer).toBe('inscription')
    expect(DEFAULT_SETTINGS.sketch.inscription).toEqual({ text: 'CINEMA', color: '#ffffff', font: 'rubik' })
  })
})

describe('default background', () => {
  test('runs from red on the left to blue on the right, constant within each column', () => {
    const cols = 80
    const rows = 30
    const cells = backgroundCellColors(DEFAULT_SETTINGS.sketch.background, cols, rows, 16 / 9)
    const at = (i: number, j: number) => Array.from(cells.subarray((j * cols + i) * 3, (j * cols + i) * 3 + 3))
    const [lr, lg, lb] = at(0, 0)
    const [rr, rg, rb] = at(cols - 1, 0)
    expect(lr).toBeGreaterThan(Math.max(lg!, lb!) + 0.4)
    expect(rb).toBeGreaterThan(Math.max(rr!, rg!) + 0.2)
    for (const i of [0, cols / 2, cols - 1]) {
      for (let j = 1; j < rows; j++) expect(at(i, j)).toEqual(at(i, 0))
    }
  })
})
