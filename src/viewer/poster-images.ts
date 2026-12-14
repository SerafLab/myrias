import pLimit, { type LimitFunction } from 'p-limit'

export type PosterSize = 'w92' | 'w185' | 'w342'

/** URL of a Poster image on the TMDB image CDN; `path` is the index `poster` field ("/abc.jpg"). */
export function posterUrl(path: string, size: PosterSize): string {
  return `https://image.tmdb.org/t/p/${size}${path}`
}

/** Decodes an image off the main thread and scales it to the given size while decoding. */
export type Decode = (blob: Blob, width: number, height: number) => Promise<ImageBitmap>

const decodeScaled: Decode = (blob, width, height) =>
  createImageBitmap(blob, { resizeWidth: width, resizeHeight: height, resizeQuality: 'medium' })

/**
 * Loads Poster images with bounded concurrency. `cancel()` aborts requests in flight and drops
 * queued ones: no new request starts and no `onReady` runs for them afterwards.
 */
export class PosterImageQueue {
  private readonly limit: LimitFunction
  private controller = new AbortController()
  private readonly fetchFn: typeof fetch
  private readonly decode: Decode

  // The default wraps `fetch`: called as a method of this queue, the native one throws "Illegal invocation".
  constructor(concurrency: number, fetchFn: typeof fetch = (input, init) => fetch(input, init), decode = decodeScaled) {
    this.limit = pLimit({ concurrency, rejectOnClear: true })
    this.fetchFn = fetchFn
    this.decode = decode
  }

  /**
   * Queues an image; `onReady` receives the bitmap and owns it. `wanted` is checked when the
   * request is about to start: a request no longer wanted is skipped. The returned promise
   * settles once the request is finished, failed, skipped or cancelled; it never rejects.
   */
  load(
    url: string,
    width: number,
    height: number,
    onReady: (bitmap: ImageBitmap) => void,
    wanted: () => boolean = () => true,
  ): Promise<void> {
    const { signal } = this.controller
    return this.limit(async () => {
      if (signal.aborted || !wanted()) return
      const response = await this.fetchFn(url, { mode: 'cors', signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const bitmap = await this.decode(await response.blob(), width, height)
      if (signal.aborted) bitmap.close()
      else onReady(bitmap)
    }).catch(() => {
      // A failed Poster image leaves its Cell in the Poster color; no retries.
    })
  }

  cancel(): void {
    this.controller.abort()
    this.controller = new AbortController()
    this.limit.clearQueue()
  }
}
