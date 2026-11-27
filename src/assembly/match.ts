import { oklab, converter } from 'culori'
import { mulberry32 } from '../random.ts'

/** Fixed seed: the same inputs always give the same Mosaic. */
export const SHUFFLE_SEED = 0x6d6f7361

const toOklab = converter('oklab')

/** Poster colors "#rrggbb" -> OKLab (l, a, b interleaved). */
export function hexToOklab(colors: readonly string[]): Float32Array {
  const out = new Float32Array(colors.length * 3)
  colors.forEach((hex, i) => {
    const c = oklab(hex)!
    out[i * 3] = c.l
    out[i * 3 + 1] = c.a
    out[i * 3 + 2] = c.b
  })
  return out
}

/** Cell colors sRGB 0..1 (r, g, b interleaved) -> OKLab. */
export function rgbToOklab(rgb: Float32Array): Float32Array {
  const out = new Float32Array(rgb.length)
  for (let i = 0; i < rgb.length; i += 3) {
    const c = toOklab({ mode: 'rgb', r: rgb[i]!, g: rgb[i + 1]!, b: rgb[i + 2]! })
    out[i] = c.l
    out[i + 1] = c.a
    out[i + 2] = c.b
  }
  return out
}

/**
 * Greedy matching without Repeats: Cells are visited in a seeded shuffled order and each takes
 * the closest (OKLab Euclidean) Poster not yet used. Returns the Poster index for every Cell.
 */
export function assignPosters(posterLab: Float32Array, cellLab: Float32Array): Int32Array {
  const posterCount = posterLab.length / 3
  const cellCount = cellLab.length / 3
  if (cellCount > posterCount) throw new Error('More Cells than Posters in the Library')

  // Unused Posters are kept compact: a taken one is replaced by the last unused one.
  const colors = Float32Array.from(posterLab)
  const ids = Int32Array.from({ length: posterCount }, (_, i) => i)
  let unused = posterCount

  const order = Int32Array.from({ length: cellCount }, (_, i) => i)
  const random = mulberry32(SHUFFLE_SEED)
  for (let i = cellCount - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const t = order[i]!
    order[i] = order[j]!
    order[j] = t
  }

  const assignment = new Int32Array(cellCount)
  for (const cell of order) {
    const l = cellLab[cell * 3]!
    const a = cellLab[cell * 3 + 1]!
    const b = cellLab[cell * 3 + 2]!
    let best = 0
    let bestDistance = Infinity
    for (let p = 0; p < unused; p++) {
      const dl = colors[p * 3]! - l
      const da = colors[p * 3 + 1]! - a
      const db = colors[p * 3 + 2]! - b
      const d = dl * dl + da * da + db * db
      if (d < bestDistance) {
        bestDistance = d
        best = p
      }
    }
    assignment[cell] = ids[best]!
    unused--
    colors[best * 3] = colors[unused * 3]!
    colors[best * 3 + 1] = colors[unused * 3 + 1]!
    colors[best * 3 + 2] = colors[unused * 3 + 2]!
    ids[best] = ids[unused]!
  }
  return assignment
}
