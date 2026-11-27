import { clampChroma, formatHex, oklch } from 'culori'
import { mulberry32 } from '../random.ts'

export type Motif = 'stripe' | 'circle' | 'diagonal'

export interface PosterDesign {
  motif: Motif
  /** Mirrors the layout, so neighbors with the same motif still differ. */
  flipped: boolean
  /** Size of the motif shapes relative to the Poster, 0.2..0.35. */
  extent: number
  light: string
  dark: string
  /** Title color, contrasting the Poster color. */
  text: string
}

const MOTIFS: Motif[] = ['stripe', 'circle', 'diagonal']

/**
 * Motif and shades of a test Poster, derived only from its `id` and `color`. The light and dark
 * shades are the same hue, equally far above and below the Poster's lightness, and every motif
 * draws equal areas of both, so the Poster's average color stays close to `color`.
 */
export function posterDesign(id: number, color: string): PosterDesign {
  const random = mulberry32(id * 2654435761)
  const base = oklch(color)!
  const l = base.l
  const c = base.c
  const h = base.h ?? 0
  // Keep the shades off pure black/white: 8-bit hex is too coarse there to preserve the mean.
  const delta = Math.max(0, Math.min(0.08 + random() * 0.1, l - 0.1, 0.97 - l))
  const shade = (lightness: number) => formatHex(clampChroma({ mode: 'oklch', l: lightness, c, h }, 'oklch'))
  return {
    motif: MOTIFS[Math.floor(random() * MOTIFS.length)]!,
    flipped: random() < 0.5,
    extent: 0.2 + random() * 0.15,
    light: shade(l + delta),
    dark: shade(l - delta),
    text: l < 0.6 ? '#f5f5f5' : '#111111',
  }
}

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

interface DrawnPoster {
  id: number
  title: string
  year: number
  color: string
}

/** Draws a test Poster into the rectangle (x, y, w, h); the title and year only when `detail`. */
export function drawTestPoster(
  ctx: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  poster: DrawnPoster,
  detail: boolean,
): void {
  const design = posterDesign(poster.id, poster.color)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.translate(x, y)
  if (design.flipped) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.fillStyle = poster.color
  ctx.fillRect(0, 0, w, h)

  const e = design.extent
  if (design.motif === 'stripe') {
    ctx.fillStyle = design.light
    ctx.fillRect(0, h * 0.1, w, h * e * 0.5)
    ctx.fillStyle = design.dark
    ctx.fillRect(0, h * (0.9 - e * 0.5), w, h * e * 0.5)
  } else if (design.motif === 'circle') {
    const r = w * e * 1.2
    ctx.fillStyle = design.light
    ctx.beginPath()
    ctx.arc(w * 0.3, h * 0.28, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = design.dark
    ctx.beginPath()
    ctx.arc(w * 0.7, h * 0.72, r, 0, Math.PI * 2)
    ctx.fill()
  } else {
    const s = Math.min(w, h) * e * 2.2
    ctx.fillStyle = design.light
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(s, 0)
    ctx.lineTo(0, s)
    ctx.fill()
    ctx.fillStyle = design.dark
    ctx.beginPath()
    ctx.moveTo(w, h)
    ctx.lineTo(w - s, h)
    ctx.lineTo(w, h - s)
    ctx.fill()
  }
  ctx.restore()

  if (!detail) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.fillStyle = design.text
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const size = Math.round(w * 0.11)
  ctx.font = `700 ${size}px system-ui, sans-serif`
  const lines = wrap(ctx, poster.title, w * 0.84)
  const lineHeight = size * 1.2
  let baseline = y + h * 0.62
  for (const line of lines) {
    ctx.fillText(line, x + w / 2, baseline)
    baseline += lineHeight
  }
  ctx.font = `400 ${Math.round(size * 0.8)}px system-ui, sans-serif`
  ctx.fillText(String(poster.year), x + w / 2, baseline + size * 0.2)
  ctx.restore()
}

function wrap(ctx: Context, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}
