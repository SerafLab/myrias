import { differenceEuclidean, formatHex, hsl, rgb } from 'culori'
import { backgroundCellColors } from './background.ts'
import { cellOverlay, type Overlay } from './cell-colors.ts'
import type { Background, CornerColors } from './types.ts'

/** Mean OKLab distance between the Drawing and the background below which the Drawing blends in. */
export const LOW_VISIBILITY = 0.25
/** Cells covered by the Drawing less than this do not count towards its visibility. */
const MIN_COVERAGE = 0.3

const distance = differenceEuclidean('oklab')
const srgb = (r: number, g: number, b: number) => ({ mode: 'rgb' as const, r, g, b })

export interface DrawingAnalysis {
  /** Average color of the visible Drawing, `#rrggbb`. */
  color: string
  /** Mean OKLab distance between the Drawing and the background under it. */
  visibility: number
}

/** Average color of the Drawing and how well it stands out from the background beneath it. */
export function analyzeDrawing(
  overlay: Overlay,
  background: Background,
  cols: number,
  rows: number,
  ratio: number,
): DrawingAnalysis {
  const { coverage, colors } = cellOverlay(overlay, cols, rows)
  const base = backgroundCellColors(background, cols, rows, ratio)
  let sum = 0
  let count = 0
  let alpha = 0
  const total = [0, 0, 0]
  for (let cell = 0; cell < coverage.length; cell++) {
    const a = coverage[cell]!
    alpha += a
    for (let k = 0; k < 3; k++) total[k]! += colors[cell * 3 + k]! * a
    if (a > MIN_COVERAGE) {
      sum += distance(
        srgb(colors[cell * 3]!, colors[cell * 3 + 1]!, colors[cell * 3 + 2]!),
        srgb(base[cell * 3]!, base[cell * 3 + 1]!, base[cell * 3 + 2]!),
      )
      count++
    }
  }
  const color = alpha > 0 ? srgb(total[0]! / alpha, total[1]! / alpha, total[2]! / alpha) : srgb(1, 1, 1)
  return { color: formatHex(color), visibility: count > 0 ? sum / count : 1 }
}

export interface BackgroundOffer {
  name: string
  colors: CornerColors
  /** Smallest distance between the Drawing color and any corner: higher stands out more. */
  score: number
}

const hex = (h: number, s: number, l: number) => formatHex({ mode: 'hsl', h: ((h % 360) + 360) % 360, s, l })!

/** Dark, light and contrasting Corner gradients built around the complement of the Drawing color; best first. */
export function suggestBackgrounds(drawingColor: string): BackgroundOffer[] {
  const { h = 0, s, l } = hsl(rgb(drawingColor)!)
  const c = h + 180
  const sat = Math.max(0.35, Math.min(0.75, s))
  const darkDrawing = l <= 0.5
  const offers: Omit<BackgroundOffer, 'score'>[] = [
    { name: 'Тёмный', colors: [hex(c, 0.35, 0.13), hex(c + 25, 0.35, 0.18), hex(c - 25, 0.3, 0.07), hex(c, 0.4, 0.11)] },
    { name: 'Светлый', colors: [hex(c, 0.4, 0.86), hex(c + 25, 0.45, 0.78), hex(c - 25, 0.4, 0.92), hex(c, 0.45, 0.82)] },
    {
      name: 'Контрастный',
      colors: darkDrawing
        ? [hex(c - 20, sat, 0.7), hex(c + 20, sat, 0.62), hex(c - 40, sat, 0.76), hex(c + 40, sat, 0.66)]
        : [hex(c - 20, sat, 0.24), hex(c + 20, sat, 0.3), hex(c - 40, sat, 0.18), hex(c + 40, sat, 0.26)],
    },
  ]
  return offers
    .map((offer) => ({
      ...offer,
      score: Math.min(...offer.colors.map((color) => distance(rgb(drawingColor)!, rgb(color)!))),
    }))
    .sort((a, b) => b.score - a.score)
}
