import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { ShareButton } from '../share/ShareButton.tsx'
import type { SnapshotSource } from '../snapshot/prepare.ts'
import { SnapshotButton } from '../snapshot/SnapshotButton.tsx'
import { DRAWINGS, drawingById } from '../sketch/drawings.ts'
import { FONTS, fontById } from '../sketch/fonts.ts'
import { MIN_GRID_WIDTH } from '../sketch/grid.ts'
import { LOW_VISIBILITY, type DrawingAnalysis } from '../sketch/suggest.ts'
import type { Background, CornerColors, Drawing, DrawingId, FontId, FormatId, Settings, Sketch } from '../sketch/types.ts'
import { cellsLabel } from './cells-label.ts'
import { linearPickerPositions } from './gradient-pickers.ts'

interface Props {
  settings: Settings
  /** Analysis of the Drawing in the current Sketch; null for the Inscription or until it is assembled. */
  analysis: DrawingAnalysis | null
  /** Null until the Mosaic for the current settings is shown. */
  snapshot: SnapshotSource | null
  maxWidth: number
  collapsed: boolean
  /** Narrow screen: the panel is a bottom sheet and its whole header toggles it. */
  narrow: boolean
  onToggle: () => void
  /** The collapse button: focus moves here when the panel expands. */
  toggleRef: Ref<HTMLButtonElement>
  onChange: (settings: Settings) => void
}

const CORNER_LABELS = ['Top left corner', 'Top right corner', 'Bottom left corner', 'Bottom right corner']
const FORMATS: FormatId[] = ['16:9', '1:1', '9:16']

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

/** A Drawing as a small picture: shapes in the chosen color, emoji in their own. */
function DrawingIcon({ id, color }: { id: DrawingId; color: string }) {
  const def = drawingById(id)
  return def.kind === 'shape' ? (
    <svg viewBox="0 0 100 100" fill={color} aria-hidden="true">
      <path d={def.path} />
    </svg>
  ) : (
    <img src={def.url} alt="" />
  )
}

const ICON_PROPS = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

interface OffersProps {
  drawing: Drawing
  /** Null while the current Sketch is being assembled. */
  analysis: DrawingAnalysis | null
  open: boolean
  dismissed: boolean
  onOpen: () => void
  onClose: () => void
  onDismiss: () => void
  onPick: (colors: CornerColors) => void
}

const SPARK = 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6'

/** Backgrounds the Drawing stands out on: shown by themselves when the Drawing blends in. */
function BackgroundOffers({ drawing, analysis, open, dismissed, onOpen, onClose, onDismiss, onPick }: OffersProps) {
  const askRef = useRef<HTMLButtonElement>(null)
  const chipsRef = useRef<HTMLDivElement>(null)
  const focusNext = useRef<'ask' | 'chip' | null>(null)
  // The control that was pressed disappears: hand focus to its successor once it is rendered.
  useEffect(() => {
    if (focusNext.current === 'ask') askRef.current?.focus()
    else if (focusNext.current === 'chip') chipsRef.current?.querySelector('button')?.focus()
    focusNext.current = null
  })

  const offers = analysis?.offers ?? []
  const low = analysis !== null && analysis.visibility < LOW_VISIBILITY && !dismissed
  if (offers.length === 0 || (!low && !open)) {
    return (
      <button
        ref={askRef}
        type="button"
        className="ask"
        aria-disabled={offers.length === 0}
        onClick={() => {
          if (offers.length === 0) return
          focusNext.current = 'chip'
          onOpen()
        }}
      >
        <svg {...ICON_PROPS}>
          <path d={SPARK} />
        </svg>
        Match a background to the drawing
      </button>
    )
  }
  const close = (action: () => void) => () => {
    focusNext.current = 'ask'
    action()
  }
  return (
    <div className={low ? 'offer' : 'offer calm'} role={low ? 'alert' : 'group'}>
      <p className="msg">
        {low ? (
          <svg {...ICON_PROPS}>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM4 4l16 16" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        ) : (
          <svg {...ICON_PROPS}>
            <path d={SPARK} />
          </svg>
        )}
        {low ? 'The drawing blends into the background. Try one of these:' : 'Backgrounds where the drawing will stand out:'}
      </p>
      <div className="chips" ref={chipsRef}>
        {offers.map((offer, index) => (
          <button
            key={offer.name}
            type="button"
            className={index === 0 ? 'chip best' : 'chip'}
            aria-label={`Background: ${offer.name}${index === 0 ? ', best' : ''}`}
            onClick={close(() => onPick(offer.colors))}
          >
            <span
              className="g"
              style={{ '--c0': offer.colors[0], '--c1': offer.colors[1], '--c2': offer.colors[2], '--c3': offer.colors[3] } as CSSProperties}
            >
              <DrawingIcon id={drawing.id} color={drawingById(drawing.id).kind === 'shape' ? drawing.color : 'currentColor'} />
            </span>
            <small>
              {offer.name}
              {index === 0 ? ' ★' : ''}
            </small>
          </button>
        ))}
      </div>
      <button type="button" className="later" onClick={close(low ? onDismiss : onClose)}>
        {low ? 'Keep as is' : 'Hide'}
      </button>
    </div>
  )
}

export function SketchPanel({ settings, analysis, snapshot, maxWidth, collapsed, narrow, onToggle, toggleRef, onChange }: Props) {
  const { sketch, format, width, tint } = settings
  const { background, inscription, drawing, layer } = sketch
  const font = fontById(inscription.font)
  const [open, setOpen] = useState(false)
  const [dismissed, setDismissed] = useState<DrawingId | null>(null)

  const setBackground = (next: Background) => onChange({ ...settings, sketch: { ...sketch, background: next } })
  const setInscription = (patch: Partial<typeof inscription>) =>
    onChange({
      ...settings,
      sketch: { ...sketch, inscription: { ...inscription, ...patch } },
    })

  const setDrawing = (next: Drawing) => onChange({ ...settings, sketch: { ...sketch, drawing: next } })
  const setLayer = (next: Sketch['layer']) => onChange({ ...settings, sketch: { ...sketch, layer: next } })

  const switchKind = (kind: Background['kind']) => {
    if (kind === background.kind) return
    if (background.kind === 'corner') {
      setBackground({
        kind: 'linear',
        from: background.colors[0],
        to: background.colors[3],
        angle: 135,
      })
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
      aria-label="Settings"
      data-collapsed={collapsed || undefined}
      // On a wide screen the collapsed panel is off-screen; on a narrow one only its header stays usable.
      inert={collapsed && !narrow}
    >
      <header className="ph" onClick={narrow ? onToggle : undefined}>
        <span className="grab" aria-hidden="true" />
        <h2>Settings</h2>
        <div className="ph-actions">
          <SnapshotButton source={snapshot} />
          <ShareButton settings={settings} />
          <button
            ref={toggleRef}
            className="icon"
            type="button"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand panel' : 'Collapse panel'}
            onClick={narrow ? undefined : onToggle}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </header>

      <form className="pbody" inert={collapsed} onSubmit={(event) => event.preventDefault()}>
        <section>
          <h3>Background</h3>
          <Segmented<Background['kind']>
            label="Background type"
            value={background.kind}
            options={[
              { value: 'corner', label: 'Corner gradient' },
              { value: 'linear', label: 'Linear' },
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
                style={{
                  background: `linear-gradient(${background.angle}deg, ${background.from}, ${background.to})`,
                }}
              >
                <input
                  type="color"
                  aria-label="Start color"
                  style={pickerStyle(positions!.from)}
                  value={background.from}
                  onChange={(e) => setBackground({ ...background, from: e.target.value })}
                />
                <input
                  type="color"
                  aria-label="End color"
                  style={pickerStyle(positions!.to)}
                  value={background.to}
                  onChange={(e) => setBackground({ ...background, to: e.target.value })}
                />
              </div>
              <Slider
                label="Angle"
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
          <h3>Over the background</h3>
          <Segmented<Sketch['layer']>
            label="Over the background"
            value={layer}
            options={[
              { value: 'inscription', label: 'Inscription' },
              { value: 'drawing', label: 'Drawing' },
            ]}
            onChange={setLayer}
          />
          {layer === 'inscription' ? (
            <>
            <textarea
              rows={2}
              aria-label="Inscription text (multiple lines allowed)"
              style={{ fontFamily: `"${font.family}"`, fontWeight: font.weight }}
              value={inscription.text}
              onChange={(e) => setInscription({ text: e.target.value })}
            />
            <div className="fontpick" role="radiogroup" aria-label="Typeface">
              {FONTS.map((option) => (
                <label key={option.id} title={option.label}>
                  <input
                    type="radio"
                    name="font"
                    aria-label={option.label}
                    checked={inscription.font === option.id}
                    onChange={() => setInscription({ font: option.id as FontId })}
                  />
                  <span
                    style={{
                      fontFamily: `"${option.family}"`,
                      fontWeight: option.weight,
                    }}
                  >
                    Aa
                  </span>
                </label>
              ))}
            </div>
            <div className="inkrow">
              <label htmlFor="ink">Inscription color</label>
              <input id="ink" type="color" value={inscription.color} onChange={(e) => setInscription({ color: e.target.value })} />
            </div>
            </>
          ) : (
            <>
              <div className="fontpick drawpick" role="radiogroup" aria-label="Drawing">
                {DRAWINGS.map((option) => (
                  <label key={option.id} title={option.label}>
                    <input
                      type="radio"
                      name="drawing"
                      aria-label={option.label}
                      checked={drawing.id === option.id}
                      onChange={() => {
                        setDismissed(null)
                        setOpen(false)
                        setDrawing({ ...drawing, id: option.id })
                      }}
                    />
                    <span>
                      <DrawingIcon id={option.id} color="currentColor" />
                    </span>
                  </label>
                ))}
              </div>
              {drawingById(drawing.id).kind === 'shape' ? (
                <div className="inkrow">
                  <label htmlFor="drawing-ink">Color</label>
                  <input id="drawing-ink" type="color" value={drawing.color} onChange={(e) => setDrawing({ ...drawing, color: e.target.value })} />
                </div>
              ) : (
                <p className="hint">The emoji keeps its own colors</p>
              )}
              <BackgroundOffers
                drawing={drawing}
                analysis={analysis}
                open={open}
                dismissed={dismissed === drawing.id}
                onOpen={() => setOpen(true)}
                onClose={() => setOpen(false)}
                onDismiss={() => {
                  setOpen(false)
                  setDismissed(drawing.id)
                }}
                onPick={(colors) => {
                  setOpen(false)
                  setBackground({ kind: 'corner', colors })
                }}
              />
            </>
          )}
        </section>

        <section>
          <h3>Mosaic</h3>
          <Segmented<FormatId>
            label="Format"
            value={format}
            options={FORMATS.map((f) => ({ value: f, label: f }))}
            onChange={(next) => onChange({ ...settings, format: next })}
          />
          <Slider
            label="Width"
            valueText={cellsLabel(width)}
            min={Math.min(MIN_GRID_WIDTH, maxWidth)}
            max={maxWidth}
            value={width}
            onChange={(next) => onChange({ ...settings, width: next })}
          />
          <Slider
            label="Tint"
            valueText={`${Math.round(tint * 100)}%`}
            min={0}
            max={50}
            value={Math.round(tint * 100)}
            onChange={(next) => onChange({ ...settings, tint: next / 100 })}
          />
        </section>
      </form>
    </aside>
  )
}
