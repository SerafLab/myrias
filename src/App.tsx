import { useEffect, useRef, useState } from 'react'
import tmdbLogo from './assets/tmdb-logo.svg'
import { createAssemblyClient, createAssemblyWorker, type AssemblyClient } from './assembly/client.ts'
import { loadLibrary, type LibraryResult } from './library/load.ts'
import type { Poster } from './library/schema.ts'
import { cellColors } from './sketch/cell-colors.ts'
import { clampGridWidth, FORMAT_RATIO, gridRows, maxGridWidth } from './sketch/grid.ts'
import { renderInscriptionMask } from './sketch/mask.ts'
import { assemblyKey, DEFAULT_SETTINGS } from './sketch/settings.ts'
import type { Settings } from './sketch/types.ts'
import { SketchPanel } from './ui/SketchPanel.tsx'
import type { MosaicData } from './viewer/scene.ts'
import { MosaicView } from './viewer/MosaicView.tsx'

/** Pause after the last settings change before the Mosaic is recomputed. */
const DEBOUNCE_MS = 100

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
      {library === null && <p className="status">Загрузка библиотеки постеров…</p>}
      {library?.ok === false && (
        <p className="status error" role="alert">
          Не удалось загрузить библиотеку постеров. Мозаику собрать нельзя.
        </p>
      )}
      {library?.ok === true && <Workspace posters={library.library.posters} />}
      <footer className="attribution">
        <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
          <img src={tmdbLogo} alt="TMDB" />
        </a>
        <p>
          Данные о фильмах и постеры — TMDB. Продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.
        </p>
      </footer>
    </main>
  )
}

function Workspace({ posters }: { posters: Poster[] }) {
  const [settings, setSettings] = useState<Settings>(() => ({
    ...DEFAULT_SETTINGS,
    width: clampGridWidth(DEFAULT_SETTINGS.width, DEFAULT_SETTINGS.format, posters.length),
  }))
  const [mosaic, setMosaic] = useState<MosaicData | null>(null)
  const [client, setClient] = useState<AssemblyClient | null>(null)
  const [failed, setFailed] = useState(false)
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
        const cols = width
        const rows = gridRows(width, format)
        let mosaic: MosaicData
        try {
          const mask = await renderInscriptionMask(sketch.inscription, cols, rows)
          if (cancelled) return
          const colors = cellColors(sketch, cols, rows, FORMAT_RATIO[format], mask)
          const assignment = await client.assemble(colors)
          if (cancelled || !assignment) return
          mosaic = { cols, rows, posters: Array.from(assignment, (index) => posters[index]!), cellColors: colors }
        } catch (error) {
          if (cancelled) return
          console.error(error)
          setFailed(true)
          return
        }
        setFailed(false)
        setMosaic(mosaic)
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

  const onChange = (next: Settings) =>
    setSettings({ ...next, width: clampGridWidth(next.width, next.format, posters.length) })

  return (
    <div className="workspace">
      <MosaicView
        mosaic={mosaic}
        tint={settings.tint}
        error={failed ? 'Не удалось собрать Мозаику. Измените настройки или обновите страницу.' : null}
      />
      <SketchPanel settings={settings} maxWidth={maxGridWidth(settings.format, posters.length)} onChange={onChange} />
    </div>
  )
}
