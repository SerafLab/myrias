/** Share of the Mosaic width the widest Inscription line may fill. */
export const WIDTH_FILL = 0.9
/** Share of the Mosaic height all Inscription lines may fill. */
export const HEIGHT_FILL = 0.8

/**
 * Scale factor for an Inscription measured at a reference size: the widest line fills at most
 * 90% of the width and all lines at most 80% of the height, so margins remain on every side.
 */
export function inscriptionScale(
  inkWidth: number,
  inkHeight: number,
  width: number,
  height: number,
): number {
  return Math.min((WIDTH_FILL * width) / inkWidth, (HEIGHT_FILL * height) / inkHeight)
}

export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

/** Alpha above which a pixel counts as visible when measuring a Drawing. */
const VISIBLE_ALPHA = 10

/** Bounding box of the visible pixels of an RGBA image, or null when nothing is visible. */
export function visibleBounds(rgba: Uint8ClampedArray, width: number, height: number): Bounds | null {
  let x0 = width
  let y0 = height
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3]! > VISIBLE_ALPHA) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}
