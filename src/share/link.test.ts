import { describe, expect, test } from 'vitest'
import { DRAWINGS } from '../sketch/drawings.ts'
import { MAX_GRID_WIDTH, MIN_GRID_WIDTH } from '../sketch/grid.ts'
import { DEFAULT_BACKGROUND, DEFAULT_SETTINGS } from '../sketch/settings.ts'
import type { CornerColors, Settings, Sketch } from '../sketch/types.ts'
import { settingsFromSearch, settingsToSearch } from './link.ts'

const withSketch = (patch: Partial<Sketch>, rest: Partial<Settings> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  ...rest,
  sketch: { ...DEFAULT_SETTINGS.sketch, ...patch },
})
const inscription = (patch: Partial<Sketch['inscription']>) => ({ ...DEFAULT_SETTINGS.sketch.inscription, ...patch })

const { from, to } = DEFAULT_BACKGROUND
const DEFAULT_CORNER: CornerColors = [from, to, to, from]

const roundTrip = (settings: Settings) => settingsFromSearch(settingsToSearch(settings))

describe('settingsToSearch', () => {
  test('defaults give an empty query', () => {
    expect(settingsToSearch(DEFAULT_SETTINGS)).toBe('')
  })

  test('a changed Tint is the only parameter', () => {
    expect(settingsToSearch({ ...DEFAULT_SETTINGS, tint: 0.3 })).toBe('tint=30')
  })

  test('a hidden Inscription is not written while a Drawing is visible', () => {
    const settings = withSketch({
      layer: 'drawing',
      inscription: inscription({ text: 'МАША', color: '#112233' }),
      drawing: { id: 'heart', color: '#ff4d6d' },
    })
    expect(settingsToSearch(settings)).toBe('drawing=heart&ink=ff4d6d')
  })

  test('an emoji never writes ink', () => {
    const settings = withSketch({ layer: 'drawing', drawing: { id: 'camera', color: '#123456' } })
    expect(settingsToSearch(settings)).toBe('drawing=camera')
  })

  test('a hidden Drawing is not written while the Inscription is visible', () => {
    const settings = withSketch({ drawing: { id: 'star', color: '#123456' } })
    expect(settingsToSearch(settings)).toBe('')
  })

  test('a Linear gradient writes only the values that differ from the default', () => {
    const settings = withSketch({ background: { kind: 'linear', from: '#c1121f', to: '#0b6e6e', angle: 135 } })
    expect(settingsToSearch(settings)).toBe('to=0b6e6e&angle=135')
  })

  test('corner colors are written with plain commas', () => {
    const settings = withSketch({ background: { kind: 'corner', colors: ['#000000', '#111111', '#222222', '#abcdef'] } })
    expect(settingsToSearch(settings)).toBe('bg=corner&c=000000,111111,222222,abcdef')
  })

  test('the format is written as 1x1', () => {
    expect(settingsToSearch({ ...DEFAULT_SETTINGS, format: '1:1' })).toBe('format=1x1')
  })

  test('an empty Inscription is written as an empty text', () => {
    expect(settingsToSearch(withSketch({ inscription: inscription({ text: '' }) }))).toBe('text=')
  })
})

describe('round trip', () => {
  const cases: [string, Settings][] = [
    ['defaults', DEFAULT_SETTINGS],
    ['Corner gradient with the fallback colors', withSketch({ background: { kind: 'corner', colors: DEFAULT_CORNER } })],
    [
      'Corner gradient',
      withSketch({ background: { kind: 'corner', colors: ['#000000', '#111111', '#222222', '#abcdef'] } }, { tint: 0 }),
    ],
    [
      'Linear gradient with Cyrillic Inscription',
      withSketch(
        {
          background: { kind: 'linear', from: '#010203', to: '#a0b0c0', angle: 270 },
          inscription: inscription({ text: 'С ДР, & «мама»', font: 'oswald', color: '#ff0000' }),
        },
        { format: '9:16', width: 100, tint: 0.5 },
      ),
    ],
    ['empty Inscription', withSketch({ inscription: inscription({ text: '' }) })],
    ['shape', withSketch({ layer: 'drawing', drawing: { id: 'bolt', color: '#00ff88' } }, { format: '1:1', width: 60 })],
    ['emoji', withSketch({ layer: 'drawing', drawing: { id: 'popcorn', color: '#ffffff' } })],
  ]
  test.each(cases)('%s', (_name, settings) => {
    expect(roundTrip(settings)).toEqual(settings)
  })

  test('every Drawing', () => {
    for (const { id } of DRAWINGS) {
      const settings = withSketch({ layer: 'drawing', drawing: { id, color: '#ffffff' } })
      expect(roundTrip(settings)).toEqual(settings)
    }
  })

  test('the hidden layer comes back as defaults', () => {
    const settings = withSketch({ layer: 'drawing', inscription: inscription({ text: 'МАША' }) })
    expect(roundTrip(settings).sketch.inscription.text).toBe(DEFAULT_SETTINGS.sketch.inscription.text)
  })
})

describe('settingsFromSearch', () => {
  test('an empty query gives the defaults', () => {
    expect(settingsFromSearch('')).toEqual(DEFAULT_SETTINGS)
  })

  test('unknown Drawing keeps the Drawing layer with the default Drawing', () => {
    const { sketch } = settingsFromSearch('drawing=nope&bg=linear&from=ffffff&to=000000&angle=10')
    expect(sketch.layer).toBe('drawing')
    expect(sketch.drawing.id).toBe(DEFAULT_SETTINGS.sketch.drawing.id)
    expect(sketch.background).toEqual({ kind: 'linear', from: '#ffffff', to: '#000000', angle: 10 })
  })

  test('unknown font, format and colors give defaults and keep the rest', () => {
    const settings = settingsFromSearch('font=comic&format=4x3&ink=red&c=1,2,3&text=Привет')
    expect(settings.sketch.inscription).toEqual(inscription({ text: 'Привет' }))
    expect(settings.format).toBe(DEFAULT_SETTINGS.format)
    expect(settings.sketch.background).toEqual({ kind: 'corner', colors: DEFAULT_CORNER })
  })

  test('bg wins over the presence of corner colors', () => {
    expect(settingsFromSearch('bg=linear&c=000000,111111,222222,abcdef').sketch.background).toEqual(DEFAULT_BACKGROUND)
    expect(settingsFromSearch('bg=corner').sketch.background).toEqual({ kind: 'corner', colors: DEFAULT_CORNER })
  })

  test('corner colors without bg open a Corner gradient', () => {
    expect(settingsFromSearch('c=000000,111111,222222,abcdef').sketch.background).toEqual({
      kind: 'corner',
      colors: ['#000000', '#111111', '#222222', '#abcdef'],
    })
  })

  test('one bad corner color falls back alone and keeps the other settings', () => {
    const settings = settingsFromSearch('c=zzzzzz,111111,222222,333333&tint=20')
    expect(settings.sketch.background).toEqual({ kind: 'corner', colors: [DEFAULT_CORNER[0], '#111111', '#222222', '#333333'] })
    expect(settings.tint).toBe(0.2)
  })

  test('numbers are rounded and clamped', () => {
    const linear = (angle: string) => settingsFromSearch(`bg=linear&angle=${angle}`).sketch.background
    expect(linear('360')).toMatchObject({ angle: 359 })
    expect(linear('-5')).toMatchObject({ angle: 0 })
    expect(linear('90.6')).toMatchObject({ angle: 91 })
    expect(settingsFromSearch('tint=99').tint).toBe(0.5)
    expect(settingsFromSearch('tint=-3').tint).toBe(0)
    expect(settingsFromSearch('w=5').width).toBe(MIN_GRID_WIDTH)
    expect(settingsFromSearch('w=9999').width).toBe(MAX_GRID_WIDTH)
    expect(settingsFromSearch('w=abc&tint=').width).toBe(DEFAULT_SETTINGS.width)
  })

  test('garbage does not throw', () => {
    for (const garbage of ['%', '?%E0%A4%A', '&&=&=', 'c=,,,&w=%00', '\u0000', 'bg=linear&from=&to=%', 'a'.repeat(10000)]) {
      expect(() => settingsFromSearch(garbage)).not.toThrow()
    }
  })
})
