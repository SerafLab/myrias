import { useEffect, useRef, useState } from 'react'
import { MosaicScene, type MosaicData, type TooltipState } from './scene.ts'

interface Props {
  mosaic: MosaicData | null
  tint: number
}

export function MosaicView({ mosaic, tint }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<MosaicScene | null>(null)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  useEffect(() => {
    const container = containerRef.current!
    let cancelled = false
    let created: MosaicScene | null = null
    void MosaicScene.create(container, setTooltip).then((s) => {
      if (cancelled) {
        s.destroy()
        return
      }
      created = s
      setScene(s)
    })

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

  return (
    <div className="viewer" ref={containerRef}>
      {tooltip && (
        <div
          className="tooltip"
          role="tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: `translate(${tooltip.flip ? 'calc(-100% - 12px)' : '12px'}, 12px)`,
          }}
        >
          <strong>{tooltip.title}</strong>
          <span>{tooltip.year}</span>
        </div>
      )}
    </div>
  )
}
