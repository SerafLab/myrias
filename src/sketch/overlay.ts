import { parseColor } from './background.ts'
import { MASK_CELL_H, MASK_CELL_W, type Overlay } from './cell-colors.ts'
import { drawingById } from './drawings.ts'
import { fontById } from './fonts.ts'
import { inscriptionScale, visibleBounds } from './scale.ts'
import type { Drawing, Inscription, Sketch } from './types.ts'

const REFERENCE_SIZE = 100
/** Side of the square canvas a Drawing is rendered on before it is fitted. */
const DRAWING_SIZE = 512
const LINE_HEIGHT = 1.1

/**
 * A regular canvas, not OffscreenCanvas: fonts loaded into `document.fonts` are reliably
 * available to it in every browser.
 */
function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D is not available')
  return ctx
}

/**
 * Draws the Inscription on transparent at `MASK_CELL_W x MASK_CELL_H` pixels per Cell. Returns null
 * for an empty text. Waits for the typeface to load first, so the outline does not come from a
 * fallback font.
 */
async function renderInscription(inscription: Inscription, cols: number, rows: number): Promise<Overlay | null> {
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
  ctx.fillStyle = inscription.color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const firstBaseline = (height - inkHeight * scale) / 2 + ascent * scale
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, firstBaseline + index * lineHeight * scale)
  })

  const overlay = ctx.getImageData(0, 0, width, height).data
  // Canvas stores premultiplied colors: restore the exact Inscription color on antialiased edges.
  const [r, g, b] = parseColor(inscription.color).map((v) => Math.round(v * 255))
  for (let p = 0; p < overlay.length; p += 4) {
    if (overlay[p + 3]! > 0) {
      overlay[p] = r!
      overlay[p + 1] = g!
      overlay[p + 2] = b!
    }
  }
  return overlay
}

const emojiImages = new Map<string, Promise<HTMLImageElement>>()

/** Decodes an emoji SVG at the working size; the files have a viewBox but no intrinsic size. */
function loadEmoji(url: string): Promise<HTMLImageElement> {
  let image = emojiImages.get(url)
  if (!image) {
    const element = new Image(DRAWING_SIZE, DRAWING_SIZE)
    element.src = url
    image = element.decode().then(() => element)
    // A failed load must not stay cached.
    image.catch(() => emojiImages.delete(url))
    emojiImages.set(url, image)
  }
  return image
}

/**
 * Draws the Drawing sized by its visible outline (not the SVG box) and centered by it, like the
 * Inscription: filling at most 90% of the width and 80% of the height.
 */
async function renderDrawing(drawing: Drawing, cols: number, rows: number): Promise<Overlay | null> {
  const def = drawingById(drawing.id)
  const source = createContext(DRAWING_SIZE, DRAWING_SIZE)
  if (def.kind === 'shape') {
    source.scale(DRAWING_SIZE / 100, DRAWING_SIZE / 100)
    source.fillStyle = drawing.color
    source.fill(new Path2D(def.path))
  } else {
    source.drawImage(await loadEmoji(def.url), 0, 0, DRAWING_SIZE, DRAWING_SIZE)
  }
  const box = visibleBounds(source.getImageData(0, 0, DRAWING_SIZE, DRAWING_SIZE).data, DRAWING_SIZE, DRAWING_SIZE)
  if (!box) return null

  const width = cols * MASK_CELL_W
  const height = rows * MASK_CELL_H
  const scale = inscriptionScale(box.w, box.h, width, height)
  const ctx = createContext(width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source.canvas, box.x, box.y, box.w, box.h, (width - box.w * scale) / 2, (height - box.h * scale) / 2, box.w * scale, box.h * scale)
  return ctx.getImageData(0, 0, width, height).data
}

/** The colored layer over the background at `MASK_CELL_W x MASK_CELL_H` pixels per Cell. */
export function renderOverlay(sketch: Sketch, cols: number, rows: number): Promise<Overlay | null> {
  return sketch.layer === 'drawing'
    ? renderDrawing(sketch.drawing, cols, rows)
    : renderInscription(sketch.inscription, cols, rows)
}
