import { FONTS } from '../sketch/fonts.ts'
import { MIN_GRID_WIDTH } from '../sketch/grid.ts'
import type { Background, CornerColors, FontId, FormatId, Settings } from '../sketch/types.ts'

interface Props {
  settings: Settings
  maxWidth: number
  onChange: (settings: Settings) => void
}

const CORNER_LABELS = ['Верхний левый угол', 'Верхний правый угол', 'Нижний левый угол', 'Нижний правый угол']
const FORMATS: FormatId[] = ['16:9', '1:1', '9:16']

const CELL_PLURAL = new Intl.PluralRules('ru')
const CELL_WORD: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'клетка', few: 'клетки' }
const cellsLabel = (count: number) => `${count} ${CELL_WORD[CELL_PLURAL.select(count)] ?? 'клеток'}`

export function SketchPanel({ settings, maxWidth, onChange }: Props) {
  const { sketch, format, width, tint } = settings
  const { background, inscription } = sketch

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

  return (
    <form className="panel" onSubmit={(event) => event.preventDefault()}>
      <fieldset>
        <legend>Фон</legend>
        <div className="row">
          <label>
            <input type="radio" name="kind" checked={background.kind === 'corner'} onChange={() => switchKind('corner')} />
            Угловой градиент
          </label>
          <label>
            <input type="radio" name="kind" checked={background.kind === 'linear'} onChange={() => switchKind('linear')} />
            Линейный градиент
          </label>
        </div>
        {background.kind === 'corner' ? (
          <div className="grid2">
            {CORNER_LABELS.map((label, index) => (
              <label key={label}>
                {label}
                <input
                  type="color"
                  value={background.colors[index]}
                  onChange={(event) => {
                    const colors = [...background.colors] as CornerColors
                    colors[index] = event.target.value
                    setBackground({ kind: 'corner', colors })
                  }}
                />
              </label>
            ))}
          </div>
        ) : (
          <>
            <div className="grid2">
              <label>
                Начальный цвет
                <input type="color" value={background.from} onChange={(e) => setBackground({ ...background, from: e.target.value })} />
              </label>
              <label>
                Конечный цвет
                <input type="color" value={background.to} onChange={(e) => setBackground({ ...background, to: e.target.value })} />
              </label>
            </div>
            <label>
              Угол: {background.angle}°
              <input
                type="range"
                min={0}
                max={359}
                value={background.angle}
                onChange={(e) => setBackground({ ...background, angle: Number(e.target.value) })}
              />
            </label>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>Надпись</legend>
        <label>
          Текст (можно несколько строк)
          <textarea rows={3} value={inscription.text} onChange={(e) => setInscription({ text: e.target.value })} />
        </label>
        <div className="grid2">
          <label>
            Цвет надписи
            <input type="color" value={inscription.color} onChange={(e) => setInscription({ color: e.target.value })} />
          </label>
          <label>
            Шрифт
            <select value={inscription.font} onChange={(e) => setInscription({ font: e.target.value as FontId })}>
              {FONTS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Мозаика</legend>
        <label>
          Формат
          <select
            value={format}
            onChange={(e) => onChange({ ...settings, format: e.target.value as FormatId })}
          >
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ширина: {cellsLabel(width)}
          <input
            type="range"
            min={Math.min(MIN_GRID_WIDTH, maxWidth)}
            max={maxWidth}
            value={width}
            onChange={(e) => onChange({ ...settings, width: Number(e.target.value) })}
          />
        </label>
        <label>
          Подкраска: {Math.round(tint * 100)}%
          <input
            type="range"
            min={0}
            max={50}
            value={Math.round(tint * 100)}
            onChange={(e) => onChange({ ...settings, tint: Number(e.target.value) / 100 })}
          />
        </label>
      </fieldset>
    </form>
  )
}
