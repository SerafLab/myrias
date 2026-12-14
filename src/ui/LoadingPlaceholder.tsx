import { formatHex } from 'culori'
import { backgroundCellColors } from '../sketch/background.ts'
import { FORMAT_RATIO } from '../sketch/grid.ts'
import { DEFAULT_SETTINGS } from '../sketch/settings.ts'

/** Four colors sampled along the default background: the dots under the loading placeholder. */
const LOADING_DOTS = (() => {
  const { sketch, format } = DEFAULT_SETTINGS
  const cells = backgroundCellColors(sketch.background, 4, 1, FORMAT_RATIO[format])
  return Array.from({ length: 4 }, (_, i) =>
    formatHex({ mode: 'rgb', r: cells[i * 3]!, g: cells[i * 3 + 1]!, b: cells[i * 3 + 2]! }),
  )
})()

export function LoadingPlaceholder() {
  return (
    <div className="loading" role="status">
      <div className="skeleton" />
      <p>
        <span className="dots" aria-hidden="true">
          {LOADING_DOTS.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
        </span>
        Loading the poster library…
      </p>
    </div>
  )
}
