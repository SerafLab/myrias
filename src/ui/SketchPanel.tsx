import { useId, type CSSProperties, type ReactNode } from 'react'
import tmdbLogo from '../assets/tmdb-logo.svg'
import { FONTS, fontById } from '../sketch/fonts.ts'
import { MIN_GRID_WIDTH } from '../sketch/grid.ts'
import type { Background, CornerColors, FontId, FormatId, Settings } from '../sketch/types.ts'
import { linearPickerPositions } from './gradient-pickers.ts'

interface Props {
  settings: Settings
  maxWidth: number
  collapsed: boolean
  /** Narrow screen: the panel is a bottom sheet and its whole header toggles it. */
  narrow: boolean
  onToggle: () => void
  onChange: (settings: Settings) => void
}

const CORNER_LABELS = ['Верхний левый угол', 'Верхний правый угол', 'Нижний левый угол', 'Нижний правый угол']
const FORMATS: FormatId[] = ['16:9', '1:1', '9:16']

const CELL_PLURAL = new Intl.PluralRules('ru')
const CELL_WORD: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'клетка', few: 'клетки' }
const cellsLabel = (count: number) => `${count} ${CELL_WORD[CELL_PLURAL.select(count)] ?? 'клеток'}`

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Segmented switch built on native radio buttons: keyboard and roles come from the browser. */
function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  const name = useId()
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  )
}

interface SliderProps {
  label: string
  /** Visible value; the slider is named by `label`. */
  valueText: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
  labelExtra?: ReactNode
}

function Slider({ label, valueText, min, max, value, onChange, labelExtra }: SliderProps) {
  const id = useId()
  return (
    <div className="field">
      <div className="lbl">
        <label htmlFor={id}>
          {label}
          {labelExtra}
        </label>
        <b>{valueText}</b>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

export function SketchPanel({ settings, maxWidth, collapsed, narrow, onToggle, onChange }: Props) {
  const { sketch, format, width, tint } = settings
  const { background, inscription } = sketch
  const font = fontById(inscription.font)

  const setBackground = (next: Background) => onChange({ ...settings, sketch: { ...sketch, background: next } })
  const setInscription = (patch: Partial<typeof inscription>) =>
    onChange({ ...settings, sketch: { ...sketch, inscription: { ...inscription, ...patch } } })

  const switchKind = (kind: Background['kind']) => {
    if (kind === background.kind) return
    if (background.kind === 'corner') {
      setBackground({ kind: 'linear', from: background.colors[0], to: background.colors[3], angle: 135 })
    } else {
      const { from, to } = background
      setBackground({ kind: 'corner', colors: [from, to, to, from] })
    }
  }

  const setCorner = (index: number, color: string) => {
    if (background.kind !== 'corner') return
    const colors = [...background.colors] as CornerColors
    colors[index] = color
    setBackground({ kind: 'corner', colors })
  }

  const positions = background.kind === 'linear' ? linearPickerPositions(background.angle) : null
  const pickerStyle = (at: { left: number; top: number }): CSSProperties => ({
    left: `${at.left}%`,
    top: `${at.top}%`,
    transform: 'translate(-50%, -50%)',
  })

  return (
    <aside
      className="panel"
      aria-label="Настройки"
      data-collapsed={collapsed || undefined}
      // On a wide screen the collapsed panel is off-screen; on a narrow one only its header stays usable.
      inert={collapsed && !narrow}
    >
      <header className="ph" onClick={narrow ? onToggle : undefined}>
        <span className="grab" aria-hidden="true" />
        <h2>Настройки</h2>
        <button
          className="icon"
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          onClick={narrow ? undefined : onToggle}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </header>

      <form className="pbody" inert={collapsed} onSubmit={(event) => event.preventDefault()}>
        <section>
          <h3>Фон</h3>
          <Segmented<Background['kind']>
            label="Вид фона"
            value={background.kind}
            options={[
              { value: 'corner', label: 'Угловой градиент' },
              { value: 'linear', label: 'Линейный' },
            ]}
            onChange={switchKind}
          />
          {background.kind === 'corner' ? (
            <div
              className="gradbox corner"
              style={
                {
                  '--c0': background.colors[0],
                  '--c1': background.colors[1],
                  '--c2': background.colors[2],
                  '--c3': background.colors[3],
                } as CSSProperties
              }
            >
              {CORNER_LABELS.map((label, index) => (
                <input
                  key={label}
                  type="color"
                  className={`p${index}`}
                  aria-label={label}
                  value={background.colors[index]}
                  onChange={(event) => setCorner(index, event.target.value)}
                />
              ))}
            </div>
          ) : (
            <>
              <div
                className="gradbox"
                style={{ background: `linear-gradient(${background.angle}deg, ${background.from}, ${background.to})` }}
              >
                <input
                  type="color"
                  aria-label="Начальный цвет"
                  style={pickerStyle(positions!.from)}
                  value={background.from}
                  onChange={(e) => setBackground({ ...background, from: e.target.value })}
                />
                <input
                  type="color"
                  aria-label="Конечный цвет"
                  style={pickerStyle(positions!.to)}
                  value={background.to}
                  onChange={(e) => setBackground({ ...background, to: e.target.value })}
                />
              </div>
              <Slider
                label="Угол"
                labelExtra={
                  <svg
                    className="arrow"
                    style={{ transform: `rotate(${background.angle}deg)` }}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                }
                valueText={`${background.angle}°`}
                min={0}
                max={359}
                value={background.angle}
                onChange={(angle) => setBackground({ ...background, angle })}
              />
            </>
          )}
        </section>

        <section>
          <h3>Надпись</h3>
          <textarea
            rows={2}
            aria-label="Текст надписи (можно несколько строк)"
            style={{ fontFamily: `"${font.family}"`, fontWeight: font.weight }}
            value={inscription.text}
            onChange={(e) => setInscription({ text: e.target.value })}
          />
          <div className="fontpick" role="radiogroup" aria-label="Шрифт надписи">
            {FONTS.map((option) => (
              <label key={option.id} title={option.label}>
                <input
                  type="radio"
                  name="font"
                  aria-label={option.label}
                  checked={inscription.font === option.id}
                  onChange={() => setInscription({ font: option.id as FontId })}
                />
                <span style={{ fontFamily: `"${option.family}"`, fontWeight: option.weight }}>Аа</span>
              </label>
            ))}
          </div>
          <div className="inkrow">
            <label htmlFor="ink">Цвет надписи</label>
            <input id="ink" type="color" value={inscription.color} onChange={(e) => setInscription({ color: e.target.value })} />
          </div>
        </section>

        <section>
          <h3>Мозаика</h3>
          <Segmented<FormatId>
            label="Формат"
            value={format}
            options={FORMATS.map((f) => ({ value: f, label: f }))}
            onChange={(next) => onChange({ ...settings, format: next })}
          />
          <Slider
            label="Ширина"
            valueText={cellsLabel(width)}
            min={Math.min(MIN_GRID_WIDTH, maxWidth)}
            max={maxWidth}
            value={width}
            onChange={(next) => onChange({ ...settings, width: next })}
          />
          <Slider
            label="Подкраска"
            valueText={`${Math.round(tint * 100)}%`}
            min={0}
            max={50}
            value={Math.round(tint * 100)}
            onChange={(next) => onChange({ ...settings, tint: next / 100 })}
          />
        </section>

        <p className="tmdb">
          <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
            <img src={tmdbLogo} alt="TMDB" />
          </a>
          <span>
            Данные о фильмах и постеры — TMDB. Продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.
          </span>
        </p>
      </form>
    </aside>
  )
}
