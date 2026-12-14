import { describe, expect, test } from 'vitest'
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
