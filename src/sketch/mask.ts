import { MASK_CELL_H, MASK_CELL_W, type InscriptionMask } from './cell-colors.ts'
import { fontById } from './fonts.ts'
import { inscriptionScale } from './scale.ts'
import type { Inscription } from './types.ts'

const REFERENCE_SIZE = 100
const LINE_HEIGHT = 1.1

function createContext(width: number, height: number) {
  const canvas =
    typeof OffscreenCanvas === 'undefined'
      ? Object.assign(document.createElement('canvas'), { width, height })
      : new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Canvas 2D is not available')
  return ctx
}

/**
 * Draws the Inscription in white on transparent at `MASK_CELL_W x MASK_CELL_H` pixels per Cell and
 * returns its alpha channel. Returns null for an empty text. Waits for the typeface to load first,
 * so the outline does not come from a fallback font.
 */
export async function renderInscriptionMask(
  inscription: Inscription,
  cols: number,
  rows: number,
): Promise<InscriptionMask | null> {
  const lines = inscription.text.split('\n')
  if (lines.every((line) => line.trim() === '')) return null

  const font = fontById(inscription.font)
  const fontSpec = (size: number) => `${font.weight} ${size}px "${font.family}"`
  await document.fonts.load(fontSpec(REFERENCE_SIZE), inscription.text)

  const width = cols * MASK_CELL_W
  const height = rows * MASK_CELL_H
  const ctx = createContext(width, height)
  ctx.font = fontSpec(REFERENCE_SIZE)

  // Measure the ink at the reference size: widest line, and ascent of the tallest / descent of the
  // deepest line, so the visible text (not the em box) is centered and keeps its margins.
  const lineHeight = REFERENCE_SIZE * LINE_HEIGHT
  let inkWidth = 0
  let ascent = 0
  let descent = 0
  for (const line of lines) {
    const m = ctx.measureText(line)
    inkWidth = Math.max(inkWidth, m.width)
    if (line.trim() !== '') {
      ascent = Math.max(ascent, m.actualBoundingBoxAscent)
      descent = Math.max(descent, m.actualBoundingBoxDescent)
    }
  }
  const inkHeight = (lines.length - 1) * lineHeight + ascent + descent
  const scale = inscriptionScale(inkWidth, inkHeight, width, height)

  ctx.font = fontSpec(REFERENCE_SIZE * scale)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const firstBaseline = (height - inkHeight * scale) / 2 + ascent * scale
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, firstBaseline + index * lineHeight * scale)
  })

  const rgba = ctx.getImageData(0, 0, width, height).data
  const mask = new Uint8ClampedArray(width * height)
  for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4 + 3]!
  return mask
}
