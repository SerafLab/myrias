import { canShareFile, downloadFile } from './deliver.ts'
import { abortError, renderSnapshot } from './render.ts'
import { snapshotFileName, snapshotSize } from './size.ts'
import type { FormatId } from '../sketch/types.ts'
import type { MosaicData } from '../viewer/scene.ts'

/** What the Snapshot is made of: the Mosaic shown now with its Tint and format. */
export interface SnapshotSource {
  mosaic: MosaicData
  tint: number
  format: FormatId
}

/** `ready`: the file waits for a tap that opens the share menu; `downloaded`: it is already downloaded. */
export type Prepared = { phase: 'ready'; file: File } | { phase: 'downloaded' }

export interface PrepareOptions {
  signal: AbortSignal
  onProgress?: (done: number, total: number) => void
}

export interface PrepareDeps {
  render?: typeof renderSnapshot
  canShare?: typeof canShareFile
  download?: typeof downloadFile
}

/**
 * Draws the Snapshot and hands it over: downloads it at once, or returns it for the share menu on a
 * touch device. Rejects with an `AbortError` when cancelled at any point before the file is handed over.
 */
export async function prepareSnapshot(
  { mosaic, tint, format }: SnapshotSource,
  { signal, onProgress }: PrepareOptions,
  { render = renderSnapshot, canShare = canShareFile, download = downloadFile }: PrepareDeps = {},
): Promise<Prepared> {
  const blob = await render(mosaic, tint, snapshotSize(mosaic.cols, mosaic.rows, format), { signal, onProgress })
  if (signal.aborted) throw abortError()
  const file = new File([blob], snapshotFileName(format), { type: 'image/jpeg' })
  if (canShare(file)) return { phase: 'ready', file }
  download(file)
  return { phase: 'downloaded' }
}
