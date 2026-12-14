import { differenceEuclidean, formatHex, hsl, rgb } from 'culori'
import { backgroundCellColors } from './background.ts'
import { cellOverlay, type CellOverlay, type Overlay } from './cell-colors.ts'
import type { Background, CornerColors } from './types.ts'

/** Mean OKLab distance between the Drawing and the background below which the Drawing blends in. */
export const LOW_VISIBILITY = 0.25
/** Cells covered by the Drawing less than this do not count towards its visibility. */
const MIN_COVERAGE = 0.3

const distance = differenceEuclidean('oklab')
const srgb = (r: number, g: number, b: number) => ({ mode: 'rgb' as const, r, g, b })

/** Lightness family of an offer: the offers cover different ones where the Drawing allows. */
export type OfferKind = 'dark' | 'light' | 'contrast'

export interface BackgroundOffer {
  name: string
  kind: OfferKind
  colors: CornerColors
  /** How well the Drawing stands out on it (same measure as `DrawingAnalysis.visibility`). */
  visibility: number
}

export interface DrawingAnalysis {
  /** The assembled Sketch (`assemblyKey`) this analysis belongs to. */
  key: string
  /** Average color of the visible Drawing, `#rrggbb`. */
  color: string
  /** Mean OKLab distance between the Drawing and the background under it. */
  visibility: number
  /** Up to three backgrounds on which the Drawing stands out, best first. */
  offers: BackgroundOffer[]
}

const hex = (h: number, s: number, l: number) => formatHex({ mode: 'hsl', h: ((h % 360) + 360) % 360, s, l })!

/** Candidate Corner gradients around the complement of the Drawing color, before they are measured. */
function candidates(drawingColor: string): Omit<BackgroundOffer, 'visibility'>[] {
  const { h = 0, s, l } = hsl(rgb(drawingColor)!)
  const c = h + 180
  const sat = Math.max(0.35, Math.min(0.75, s))
  const darkDrawing = l <= 0.5
  const contrast = (hue: number, name: string) => ({
    name,
    kind: 'contrast' as const,
    colors: (darkDrawing
      ? [hex(hue - 20, sat, 0.7), hex(hue + 20, sat, 0.62), hex(hue - 40, sat, 0.76), hex(hue + 40, sat, 0.66)]
      : [hex(hue - 20, sat, 0.24), hex(hue + 20, sat, 0.3), hex(hue - 40, sat, 0.18), hex(hue + 40, sat, 0.26)]) as CornerColors,
  })
  return [
    { name: 'Тёмный', kind: 'dark', colors: [hex(c, 0.35, 0.13), hex(c + 25, 0.35, 0.18), hex(c - 25, 0.3, 0.07), hex(c, 0.4, 0.11)] },
    { name: 'Чёрный', kind: 'dark', colors: ['#050505', '#161616', '#000000', '#0d0d0d'] },
    { name: 'Светлый', kind: 'light', colors: [hex(c, 0.4, 0.86), hex(c + 25, 0.45, 0.78), hex(c - 25, 0.4, 0.92), hex(c, 0.45, 0.82)] },
    { name: 'Белый', kind: 'light', colors: ['#fafafa', '#eeeeee', '#ffffff', '#f4f4f4'] },
    contrast(c, 'Контрастный'),
    contrast(c + 90, 'Тёплый'),
    contrast(c - 90, 'Холодный'),
  ]
}

function measure(over: CellOverlay, background: Background, cols: number, rows: number, ratio: number): number {
  const { coverage, colors } = over
  const base = backgroundCellColors(background, cols, rows, ratio)
  let sum = 0
  let count = 0
  for (let cell = 0; cell < coverage.length; cell++) {
    if (coverage[cell]! > MIN_COVERAGE) {
      sum += distance(
        srgb(colors[cell * 3]!, colors[cell * 3 + 1]!, colors[cell * 3 + 2]!),
        srgb(base[cell * 3]!, base[cell * 3 + 1]!, base[cell * 3 + 2]!),
      )
      count++
    }
  }
  return count > 0 ? sum / count : 1
}

/**
 * Average color of the Drawing, how well it stands out from the background beneath it, and up to
 * three backgrounds that make it stand out (measured with the real overlay, not guessed from a color).
 */
export function analyzeDrawing(
  overlay: Overlay,
  background: Background,
  cols: number,
  rows: number,
  ratio: number,
  key = '',
): DrawingAnalysis {
  const over = cellOverlay(overlay, cols, rows)
  let alpha = 0
  const total = [0, 0, 0]
  for (let cell = 0; cell < over.coverage.length; cell++) {
    const a = over.coverage[cell]!
    alpha += a
    for (let k = 0; k < 3; k++) total[k]! += over.colors[cell * 3 + k]! * a
  }
  const color = formatHex(alpha > 0 ? srgb(total[0]! / alpha, total[1]! / alpha, total[2]! / alpha) : srgb(1, 1, 1))
  const visible = candidates(color)
    .map((offer) => ({
      ...offer,
      visibility: measure(over, { kind: 'corner', colors: offer.colors }, cols, rows, ratio),
    }))
    .filter((offer) => offer.visibility >= LOW_VISIBILITY)
    .sort((a, b) => b.visibility - a.visibility)
  // The best dark, light and contrasting background; where the Drawing cannot stand out in one of
  // these families, the next most visible background takes its place.
  const best = (['dark', 'light', 'contrast'] as const).flatMap((kind) => visible.find((offer) => offer.kind === kind) ?? [])
  const offers = [...best, ...visible.filter((offer) => !best.includes(offer))]
    .slice(0, 3)
    .sort((a, b) => b.visibility - a.visibility)
  return { key, color, visibility: measure(over, background, cols, rows, ratio), offers }
}
