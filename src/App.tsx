import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createAssemblyClient, createAssemblyWorker, type AssemblyClient } from './assembly/client.ts'
import { loadLibrary, type LibraryResult } from './library/load.ts'
import type { Poster } from './library/schema.ts'
import { settingsFromSearch, settingsToSearch } from './share/link.ts'
import { cellColors } from './sketch/cell-colors.ts'
import { clampGridWidth, FORMAT_RATIO, gridRows, maxGridWidth } from './sketch/grid.ts'
import { renderOverlay } from './sketch/overlay.ts'
import { assemblyKey } from './sketch/settings.ts'
import { analyzeDrawing, type DrawingAnalysis } from './sketch/suggest.ts'
import type { Settings } from './sketch/types.ts'
import { SketchPanel } from './ui/SketchPanel.tsx'
import { LoadingPlaceholder } from './ui/LoadingPlaceholder.tsx'
import { StateCard } from './ui/StateCard.tsx'
import { TmdbCredit } from './ui/TmdbCredit.tsx'
import type { SnapshotSource } from './snapshot/SnapshotButton.tsx'
import type { MosaicData } from './viewer/scene.ts'
import { MosaicView } from './viewer/MosaicView.tsx'

/** Pause after the last settings change before the Mosaic is recomputed. */
const DEBOUNCE_MS = 100

/** Pause after the last settings change before the page address is updated. */
const ADDRESS_DEBOUNCE_MS = 300

const NARROW_QUERY = '(max-width: 720px)'
const subscribeNarrow = (notify: () => void) => {
  const query = matchMedia(NARROW_QUERY)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
const useNarrow = () => useSyncExternalStore(subscribeNarrow, () => matchMedia(NARROW_QUERY).matches)

export default function App() {
  const [library, setLibrary] = useState<LibraryResult | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadLibrary().then((result) => {
      if (!cancelled) setLibrary(result)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="app">
      <h1 className="brand">
        <i aria-hidden="true" />
        Myrias
      </h1>
      {library === null && (
        <div className="viewer solo">
          <LoadingPlaceholder />
        </div>
      )}
      {library?.ok === false && (
        <div className="viewer solo">
          <StateCard
            title="Could not load the poster library"
            text="The Mosaic cannot be built without it. Check your connection and try again."
            action={
              <button className="btn" type="button" onClick={() => location.reload()}>
                Retry
              </button>
            }
          />
        </div>
      )}
      {library?.ok === true && <Workspace posters={library.library.posters} />}
      <TmdbCredit />
    </main>
  )
}

function Workspace({ posters }: { posters: Poster[] }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const opened = settingsFromSearch(location.search)
    return { ...opened, width: clampGridWidth(opened.width, opened.format, posters.length) }
  })
  const [mosaic, setMosaic] = useState<MosaicData | null>(null)
  /** Assembly key of the shown Mosaic. */
  const [mosaicKey, setMosaicKey] = useState('')
  const [analysis, setAnalysis] = useState<DrawingAnalysis | null>(null)
  const [client, setClient] = useState<AssemblyClient | null>(null)
  const [failed, setFailed] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [refitKey, setRefitKey] = useState(0)
  const narrow = useNarrow()
  const fabRef = useRef<HTMLButtonElement>(null)
  const headerButtonRef = useRef<HTMLButtonElement>(null)
  const moveFocus = useRef(false)
  const settingsRef = useRef(settings)
  const changedAt = useRef(0)

  useEffect(() => {
    const created = createAssemblyClient(
      createAssemblyWorker(),
      posters.map((p) => p.color),
    )
    // The Worker is an external resource: it exists only while this effect is mounted.
    // oxlint-disable-next-line react/set-state-in-effect -- publishing an externally created resource
    setClient(created)
    return () => {
      created.dispose()
      setClient(null)
    }
  }, [posters])

  useEffect(() => {
    settingsRef.current = settings
  })

  // Keep the address equal to the Link of the settings. Replace, not push: Back must not step through edits,
  // and the pause keeps Safari from throttling history calls while a slider is dragged.
  useEffect(() => {
    const timer = setTimeout(() => {
      const search = settingsToSearch(settings)
      history.replaceState(null, '', location.pathname + (search && `?${search}`))
    }, ADDRESS_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [settings])

  // Everything except the Tint: a Tint change must not trigger assembly.
  const key = assemblyKey(settings)
  useEffect(() => {
    changedAt.current = performance.now()
  }, [key])

  useEffect(() => {
    if (!client) return
    let cancelled = false
    const timer = setTimeout(() => {
      void (async () => {
        const { sketch, format, width } = settingsRef.current
        const assembledKey = assemblyKey(settingsRef.current)
        const cols = width
        const rows = gridRows(width, format)
        let mosaic: MosaicData
        let drawingAnalysis: DrawingAnalysis | null = null
        try {
          const overlay = await renderOverlay(sketch, cols, rows)
          if (cancelled) return
          const ratio = FORMAT_RATIO[format]
          const colors = cellColors(sketch, cols, rows, ratio, overlay)
          const assembled = client.assemble(colors)
          // Awaited below; this only keeps a rejection from going unhandled if the analysis throws first.
          assembled.catch(() => {})
          // Measured while the Worker assembles, so it does not delay the Mosaic.
          if (overlay && sketch.layer === 'drawing') {
            drawingAnalysis = analyzeDrawing(overlay, sketch.background, cols, rows, ratio, assemblyKey(settingsRef.current))
          }
          const assignment = await assembled
          if (cancelled || !assignment) return
          mosaic = {
            cols,
            rows,
            posters: Array.from(assignment, (index) => posters[index]!),
            cellColors: colors,
          }
        } catch (error) {
          if (cancelled) return
          console.error(error)
          setFailed(true)
          return
        }
        setFailed(false)
        setMosaic(mosaic)
        setMosaicKey(assembledKey)
        setAnalysis(drawingAnalysis)
        if (import.meta.env.DEV) {
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              console.debug(`[mosaic] settings -> shown: ${Math.round(performance.now() - changedAt.current)} ms`),
            ),
          )
        }
      })()
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, client, posters])

  // Only a Mosaic built from the current Sketch, format and width is saved; a Tint change keeps it but is a new source.
  const snapshot = useMemo<SnapshotSource | null>(
    () => (mosaic && mosaicKey === key ? { mosaic, tint: settings.tint, format: settings.format } : null),
    [mosaic, mosaicKey, key, settings.tint, settings.format],
  )

  const onChange = (next: Settings) =>
    setSettings({
      ...next,
      width: clampGridWidth(next.width, next.format, posters.length),
    })

  // Keep keyboard focus on a visible control: the FAB after collapsing, the header button after expanding.
  // On a narrow screen the header button stays visible, so focus stays there.
  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    if (!narrow) (collapsed ? fabRef : headerButtonRef).current?.focus()
  }, [collapsed, narrow])

  const toggle = () => {
    moveFocus.current = true
    setCollapsed((value) => !value)
    setRefitKey((value) => value + 1)
  }

  return (
    <div className="workspace" data-collapsed={collapsed || undefined}>
      <MosaicView
        mosaic={mosaic}
        tint={settings.tint}
        failed={failed}
        refitKey={refitKey}
      />
      <SketchPanel
        settings={settings}
        analysis={analysis?.key === key ? analysis : null}
        snapshot={snapshot}
        maxWidth={maxGridWidth(settings.format, posters.length)}
        collapsed={collapsed}
        narrow={narrow}
        onToggle={toggle}
        toggleRef={headerButtonRef}
        onChange={onChange}
      />
      {!narrow && (
        <button ref={fabRef} className="fab" type="button" aria-label="Open settings" inert={!collapsed} onClick={toggle}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="17" r="2" />
          </svg>
        </button>
      )}
    </div>
  )
}
