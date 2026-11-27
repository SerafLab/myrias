import { rgb } from 'culori'
import type { Background } from './types.ts'

type Rgb = [number, number, number]

export function parseColor(hex: string): Rgb {
  const c = rgb(hex)
  if (!c) throw new Error(`Invalid color: ${hex}`)
  return [c.r, c.g, c.b]
}

/**
 * Background color at the center of every Cell, sRGB 0..1, row-major, 3 floats per Cell.
 *
 * Both gradients are affine in each coordinate, so the average over a Cell equals the color
 * at its center. Coordinates are in the true proportions of the format (`ratio` = width / height),
 * so the Sketch is not stretched to the Cell proportions.
 */
export function backgroundCellColors(
  background: Background,
  cols: number,
  rows: number,
  ratio: number,
): Float32Array {
  const out = new Float32Array(cols * rows * 3)
  const put = (index: number, a: Rgb, b: Rgb, t: number) => {
    for (let k = 0; k < 3; k++) out[index * 3 + k] = a[k]! + (b[k]! - a[k]!) * t
  }

  if (background.kind === 'corner') {
    const [tl, tr, bl, br] = background.colors.map(parseColor) as [Rgb, Rgb, Rgb, Rgb]
    for (let j = 0; j < rows; j++) {
      const v = (j + 0.5) / rows
      for (let i = 0; i < cols; i++) {
        const u = (i + 0.5) / cols
        const index = j * cols + i
        for (let k = 0; k < 3; k++) {
          const top = tl[k]! + (tr[k]! - tl[k]!) * u
          const bottom = bl[k]! + (br[k]! - bl[k]!) * u
          out[index * 3 + k] = top + (bottom - top) * v
        }
      }
    }
    return out
  }

  // CSS linear-gradient(<angle>): 0deg points up, 90deg right, 180deg down; the gradient line
  // is |w sin| + |h cos| long so the corners get the end colors exactly.
  const from = parseColor(background.from)
  const to = parseColor(background.to)
  const theta = (background.angle * Math.PI) / 180
  const dx = Math.sin(theta)
  const dy = -Math.cos(theta)
  const w = ratio
  const h = 1
  const length = Math.abs(w * dx) + Math.abs(h * dy)
  for (let j = 0; j < rows; j++) {
    const y = ((j + 0.5) / rows - 0.5) * h
    for (let i = 0; i < cols; i++) {
      const x = ((i + 0.5) / cols - 0.5) * w
      const t = Math.min(1, Math.max(0, (x * dx + y * dy) / length + 0.5))
      put(j * cols + i, from, to, t)
    }
  }
  return out
}
