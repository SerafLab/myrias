import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormatId } from '../sketch/types.ts'
import type { MosaicData } from '../viewer/scene.ts'
import { canShareFile, downloadFile, shareFile } from './deliver.ts'
import { renderSnapshot } from './render.ts'
import { snapshotFileName, snapshotSize } from './size.ts'

/** What the Snapshot is made of: the Mosaic shown now with its Tint and format. */
export interface SnapshotSource {
  mosaic: MosaicData
  tint: number
  format: FormatId
}

/** Progress is announced in steps, so a screen reader is not flooded. */
const PERCENT_STEP = 10

type Progress = { phase: 'preparing'; percent: number } | { phase: 'ready'; file: File }

export function SnapshotButton({ source }: { source: SnapshotSource | null }) {
  // The state belongs to one source: a new source (any settings change) makes it idle without an effect.
  const [state, setState] = useState<(Progress & { source: SnapshotSource }) | null>(null)
  const progress = state && state.source === source ? state : null
  const controller = useRef<AbortController | null>(null)
  /** The message disappears after «Cancel» or «Save»: focus goes back to the button. */
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => () => controller.current?.abort(), [source])

  const start = async () => {
    if (!source || progress) return
    const { mosaic, tint, format } = source
    const abort = new AbortController()
    controller.current = abort
    setState({ source, phase: 'preparing', percent: 0 })
    try {
      const blob = await renderSnapshot(mosaic, tint, snapshotSize(mosaic.cols, mosaic.rows, format), {
        signal: abort.signal,
        onProgress: (done, total) => {
          const percent = Math.floor((done / total) * (100 / PERCENT_STEP)) * PERCENT_STEP
          setState((current) => (current?.source === source && current.phase === 'preparing' && current.percent !== percent ? { ...current, percent } : current))
        },
      })
      const file = new File([blob], snapshotFileName(format), { type: 'image/jpeg' })
      if (canShareFile(file)) {
        setState({ source, phase: 'ready', file })
      } else {
        downloadFile(file)
        setState(null)
      }
    } catch (error) {
      if (!abort.signal.aborted) console.error(error)
      setState((current) => (abort.signal.aborted ? current : null))
    }
  }

  const cancel = () => {
    controller.current?.abort()
    setState(null)
    button.current?.focus()
  }

  return (
    <>
      <button
        ref={button}
        className="icon"
        type="button"
        aria-label="Save image"
        title="Save image"
        disabled={source === null}
        // On a narrow screen a click on the panel header toggles the panel.
        onClick={(event) => {
          event.stopPropagation()
          void start()
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 4v11M8 11l4 4 4-4" />
        </svg>
      </button>
      {progress &&
        createPortal(
          // React events bubble along the component tree, through the portal, up to the panel header,
          // which toggles the sheet on a narrow screen.
          <div className="toast snapshot-toast" data-shown="" onClick={(event) => event.stopPropagation()}>
            <span role="status">{progress.phase === 'preparing' ? `Preparing image… ${progress.percent}%` : 'Image ready'}</span>
            {progress.phase === 'preparing' ? (
              <button type="button" onClick={cancel}>
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void shareFile(progress.file)
                  setState(null)
                  button.current?.focus()
                }}
              >
                Save
              </button>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
