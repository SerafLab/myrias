import { PosterImageQueue, posterUrl } from '../viewer/poster-images.ts'
import type { MosaicData } from '../viewer/scene.ts'
import type { SnapshotSize } from './size.ts'

/** Same parallelism as the overview of the viewer. */
const CONCURRENCY = 48
const JPEG_QUALITY = 0.9

/** The part of the 2D context the Snapshot is drawn with. */
export interface SnapshotContext {
  fillStyle: string | CanvasGradient | CanvasPattern
  globalAlpha: number
  fillRect(x: number, y: number, width: number, height: number): void
  drawImage(image: ImageBitmap, x: number, y: number): void
}

export interface SnapshotCanvas {
  getContext(type: '2d'): SnapshotContext | null
  toBlob(callback: (blob: Blob | null) => void, type: string, quality: number): void
}

export interface RenderOptions {
  signal?: AbortSignal
  /** Called after every Poster image that finished, failed or was skipped. */
  onProgress?: (done: number, total: number) => void
  loader?: Pick<PosterImageQueue, 'load' | 'cancel'>
  createCanvas?: (width: number, height: number) => SnapshotCanvas
}

const defaultCanvas = (width: number, height: number): SnapshotCanvas => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export const abortError = () => new DOMException('Snapshot cancelled', 'AbortError')

/**
 * Draws the whole Mosaic as a JPEG: every Cell in its Poster's color, then its Poster image
 * (`w92`, decoded straight to the Cell size), then the Tint. Rejects with an `AbortError` when cancelled.
 */
export async function renderSnapshot(data: MosaicData, tint: number, size: SnapshotSize, options: RenderOptions = {}): Promise<Blob> {
  const { signal, onProgress, loader = new PosterImageQueue(CONCURRENCY), createCanvas = defaultCanvas } = options
  const { cellWidth, cellHeight } = size
  if (signal?.aborted) throw abortError()
  const canvas = createCanvas(size.width, size.height)
  const ctx = canvas.getContext('2d')!
  const at = (cell: number) => [(cell % data.cols) * cellWidth, Math.floor(cell / data.cols) * cellHeight] as const

  data.posters.forEach((poster, cell) => {
    ctx.fillStyle = poster.color
    ctx.fillRect(...at(cell), cellWidth, cellHeight)
  })

  const onAbort = () => loader.cancel()
  signal?.addEventListener('abort', onAbort)
  let done = 0
  try {
    await Promise.all(
      data.posters.map((poster, cell) =>
        loader
          .load(
            posterUrl(poster.poster, 'w92'),
            cellWidth,
            cellHeight,
            (bitmap) => {
              ctx.drawImage(bitmap, ...at(cell))
              bitmap.close()
            },
            () => !signal?.aborted,
          )
          .then(() => onProgress?.(++done, data.posters.length)),
      ),
    )
  } finally {
    signal?.removeEventListener('abort', onAbort)
  }
  if (signal?.aborted) throw abortError()

  if (tint > 0) {
    ctx.globalAlpha = tint
    for (let cell = 0; cell < data.posters.length; cell++) {
      const [r, g, b] = [0, 1, 2].map((k) => Math.round(Math.min(1, Math.max(0, data.cellColors[cell * 3 + k]!)) * 255))
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(...at(cell), cellWidth, cellHeight)
    }
  }

  // Encoding takes a while on a phone: a cancel during it must not produce the file either.
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (signal?.aborted) reject(abortError())
        else if (blob) resolve(blob)
        else reject(new Error('Could not encode the Snapshot'))
      },
      'image/jpeg',
      JPEG_QUALITY,
    ),
  )
}
