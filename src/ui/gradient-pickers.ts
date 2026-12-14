export interface PickerPosition {
  /** Percent of the preview width. */
  left: number
  /** Percent of the preview height. */
  top: number
}

/** Horizontal and vertical reach of the pickers from the preview center, in percent. */
const REACH_X = 38
const REACH_Y = 30

/**
 * Where the two color pickers sit on a linear gradient preview: at the start and at the end of the
 * gradient direction. The angle follows the CSS convention: 0° points up, 90° points right.
 */
export function linearPickerPositions(angle: number): { from: PickerPosition; to: PickerPosition } {
  const rad = (angle * Math.PI) / 180
  const dx = Math.sin(rad) * REACH_X
  const dy = -Math.cos(rad) * REACH_Y
  return { from: { left: 50 - dx, top: 50 - dy }, to: { left: 50 + dx, top: 50 + dy } }
}
