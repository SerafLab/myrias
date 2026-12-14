import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LoadingPlaceholder } from '../ui/LoadingPlaceholder.tsx'
import { StateCard } from '../ui/StateCard.tsx'
import { viewerState } from '../ui/viewer-state.ts'
import { tooltipPosition } from './geometry.ts'
import { posterUrl } from './poster-images.ts'
import { MosaicScene, type MosaicData, type TooltipState } from './scene.ts'

/** Time for the layout transition of the viewing area (0.4 s in CSS) plus a margin. */
const LAYOUT_TRANSITION_MS = 450

interface Props {
  mosaic: MosaicData | null
  tint: number
  /** The assembly failed: a card is shown over the blurred viewer. */
  failed: boolean
  /** Changes whenever the viewing area is about to change size: the Mosaic is then refitted. */
  refitKey: number
}

export function MosaicView({ mosaic, tint, failed, refitKey }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<MosaicScene | null>(null)
  const [sceneFailed, setSceneFailed] = useState(false)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  // Place the card using its real size, before paint.
  useLayoutEffect(() => {
    const card = tooltipRef.current
    if (!tooltip || !card) return
    const view = containerRef.current!
    const { left, top } = tooltipPosition(
      tooltip.x,
      tooltip.y,
      card.offsetWidth,
      card.offsetHeight,
      view.clientWidth,
      view.clientHeight,
    )
    card.style.left = `${left}px`
    card.style.top = `${top}px`
  }, [tooltip])

  useEffect(() => {
    const container = containerRef.current!
    let cancelled = false
    let created: MosaicScene | null = null
    MosaicScene.create(container, setTooltip).then(
      (s) => {
        if (cancelled) {
          s.destroy()
          return
        }
        created = s
        setScene(s)
      },
      (reason: unknown) => {
        console.error(reason)
        if (!cancelled) setSceneFailed(true)
      },
    )

    // A tap outside the Mosaic closes the tooltip.
    const onPointerDown = (event: PointerEvent) => {
      if (!container.contains(event.target as Node)) setTooltip(null)
    }
    document.addEventListener('pointerdown', onPointerDown)

    return () => {
      cancelled = true
      document.removeEventListener('pointerdown', onPointerDown)
      created?.destroy()
      setScene(null)
    }
  }, [])

  useEffect(() => {
    if (scene && mosaic) scene.setMosaic(mosaic)
  }, [scene, mosaic])

  useEffect(() => {
    scene?.setTint(tint)
  }, [scene, tint])

  // Refit once the viewing area has finished changing size.
  useEffect(() => {
    if (!scene || refitKey === 0) return
    const timer = setTimeout(() => scene.fitWhole(), LAYOUT_TRANSITION_MS)
    return () => clearTimeout(timer)
  }, [scene, refitKey])

  const state = viewerState({ sceneFailed, sceneReady: scene !== null, hasMosaic: mosaic !== null, failed })

  return (
    <div className="viewer" ref={containerRef}>
      {state === 'placeholder' && (
        <div className="overlay">
          <LoadingPlaceholder />
        </div>
      )}
      {state === 'no-webgl' && (
        <div className="overlay">
          <StateCard title="Не удалось показать Мозаику" text="Этот браузер не может показать Мозаику: нужна поддержка WebGL." />
        </div>
      )}
      {state === 'error' && (
        <div className="overlay blur">
          <StateCard title="Не удалось собрать Мозаику" text="Измените настройки или обновите страницу." />
        </div>
      )}
      {tooltip && (
        <div ref={tooltipRef} className="tooltip" role="tooltip">
          {/* CORS mode like the overview fetch: the TMDB CDN sends Access-Control-Allow-Origin only to
              requests with an Origin and without Vary, so a plain <img> would cache a response the
              overview's CORS fetch of the same URL then cannot use. */}
          <img src={posterUrl(tooltip.poster, 'w92')} crossOrigin="anonymous" alt="" width={40} height={60} />
          <div>
            <strong>{tooltip.title}</strong>
            <span>{tooltip.year}</span>
          </div>
        </div>
      )}
    </div>
  )
}
