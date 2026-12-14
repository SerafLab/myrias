import { z } from 'zod'
import { DRAWINGS } from '../sketch/drawings.ts'
import { FONTS } from '../sketch/fonts.ts'
import { MAX_GRID_WIDTH, MIN_GRID_WIDTH } from '../sketch/grid.ts'
import { DEFAULT_BACKGROUND as DEFAULT_LINEAR, DEFAULT_SETTINGS } from '../sketch/settings.ts'
import type { Background, CornerColors, DrawingId, FontId, FormatId, Settings } from '../sketch/types.ts'

const FORMAT_PARAM: Record<FormatId, string> = { '16:9': '16x9', '1:1': '1x1', '9:16': '9x16' }
const MAX_TINT_PERCENT = 50

/** Corner colors a Link falls back on, as when the default Linear gradient is switched to a Corner gradient. */
const DEFAULT_CORNER: CornerColors = [DEFAULT_LINEAR.from, DEFAULT_LINEAR.to, DEFAULT_LINEAR.to, DEFAULT_LINEAR.from]
const DEFAULT_TINT_PERCENT = Math.round(DEFAULT_SETTINGS.tint * 100)

const hex = (color: string) => color.slice(1)
const unhex = (color: string) => `#${color.toLowerCase()}`

/** One field of the query: a missing, unknown or out-of-range value becomes the default. */
function field<T>(search: URLSearchParams, name: string, schema: z.ZodType<T>, fallback: T): T {
  const raw = search.get(name)
  return raw === null ? fallback : schema.catch(fallback).parse(raw)
}

const colorSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{6}$/)
  .transform(unhex)
const numberSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .transform(Number)
const clampedInt = (min: number, max: number) =>
  numberSchema.transform((value) => Math.min(Math.max(Math.round(value), min), max))
const angleSchema = clampedInt(0, 359)
const widthSchema = clampedInt(MIN_GRID_WIDTH, MAX_GRID_WIDTH)
const tintSchema = clampedInt(0, MAX_TINT_PERCENT)
/** Each corner falls back on its own: one bad color keeps the other three. */
const cornerColors = (raw: string | null): CornerColors =>
  DEFAULT_CORNER.map((fallback, index) =>
    colorSchema.catch(fallback).parse(raw?.split(',')[index]),
  ) as CornerColors
const formatSchema = z.enum(Object.values(FORMAT_PARAM) as [string, ...string[]])
const fontSchema = z.enum(FONTS.map((font) => font.id) as [FontId, ...FontId[]])
const drawingSchema = z.enum(DRAWINGS.map((drawing) => drawing.id) as [DrawingId, ...DrawingId[]])
const bgSchema = z.enum(['corner', 'linear'])

/** The Link query of the settings: readable, without defaults and without the hidden layer. */
export function settingsToSearch(settings: Settings): string {
  const { sketch, format, width, tint } = settings
  const { background } = sketch
  const search = new URLSearchParams()

  if (background.kind === 'linear') {
    if (background.from !== DEFAULT_LINEAR.from) search.set('from', hex(background.from))
    if (background.to !== DEFAULT_LINEAR.to) search.set('to', hex(background.to))
    if (background.angle !== DEFAULT_LINEAR.angle) search.set('angle', String(background.angle))
  } else {
    search.set('bg', 'corner')
    if (background.colors.some((color, index) => color !== DEFAULT_CORNER[index])) {
      search.set('c', background.colors.map(hex).join(','))
    }
  }

  let ink: string
  if (sketch.layer === 'drawing') {
    search.set('drawing', sketch.drawing.id)
    ink = DRAWINGS.find((drawing) => drawing.id === sketch.drawing.id)?.kind === 'shape' ? sketch.drawing.color : '#ffffff'
  } else {
    const { text, font, color } = sketch.inscription
    if (text !== DEFAULT_SETTINGS.sketch.inscription.text) search.set('text', text)
    if (font !== DEFAULT_SETTINGS.sketch.inscription.font) search.set('font', font)
    ink = color
  }
  if (ink !== '#ffffff') search.set('ink', hex(ink))

  if (format !== DEFAULT_SETTINGS.format) search.set('format', FORMAT_PARAM[format])
  if (width !== DEFAULT_SETTINGS.width) search.set('w', String(width))
  const tintPercent = Math.round(tint * 100)
  if (tintPercent !== DEFAULT_TINT_PERCENT) search.set('tint', String(tintPercent))
  // Commas are valid in a query; keeping them unescaped keeps the corner colors readable.
  return search.toString().replaceAll('%2C', ',')
}

/** Settings of a Link query. Never throws: every bad value falls back to its default. */
export function settingsFromSearch(query: string): Settings {
  const search = new URLSearchParams(query)
  const base = DEFAULT_SETTINGS

  const background: Background =
    // Corner colors without `bg` still mean a Corner gradient.
    field(search, 'bg', bgSchema, search.has('c') ? 'corner' : 'linear') === 'linear'
      ? {
          kind: 'linear',
          from: field(search, 'from', colorSchema, DEFAULT_LINEAR.from),
          to: field(search, 'to', colorSchema, DEFAULT_LINEAR.to),
          angle: field(search, 'angle', angleSchema, DEFAULT_LINEAR.angle),
        }
      : { kind: 'corner', colors: cornerColors(search.get('c')) }

  const ink = field(search, 'ink', colorSchema, '#ffffff')
  let sketch: Settings['sketch']
  if (search.has('drawing')) {
    const id = field(search, 'drawing', drawingSchema, base.sketch.drawing.id)
    const kind = DRAWINGS.find((drawing) => drawing.id === id)?.kind
    sketch = { ...base.sketch, background, layer: 'drawing', drawing: { id, color: kind === 'shape' ? ink : '#ffffff' } }
  } else {
    sketch = {
      ...base.sketch,
      background,
      layer: 'inscription',
      inscription: {
        text: search.get('text') ?? base.sketch.inscription.text,
        font: field(search, 'font', fontSchema, base.sketch.inscription.font),
        color: ink,
      },
    }
  }

  const formatParam = field(search, 'format', formatSchema, FORMAT_PARAM[base.format])
  const format = (Object.keys(FORMAT_PARAM) as FormatId[]).find((id) => FORMAT_PARAM[id] === formatParam) ?? base.format
  return {
    sketch,
    format,
    width: field(search, 'w', widthSchema, base.width),
    tint: field(search, 'tint', tintSchema, DEFAULT_TINT_PERCENT) / 100,
  }
}
