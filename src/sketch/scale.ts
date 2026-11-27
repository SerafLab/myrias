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
