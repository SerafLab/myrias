import { DEFAULT_SETTINGS } from '../sketch/settings.ts'

/** Colors of the default Sketch: the dots under the loading placeholder. */
const LOADING_DOTS = DEFAULT_SETTINGS.sketch.background.kind === 'corner' ? DEFAULT_SETTINGS.sketch.background.colors : []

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
        Загружаем библиотеку постеров…
      </p>
    </div>
  )
}
