import { describe, expect, test, vi } from 'vitest'
import { PosterImageQueue, posterUrl } from './poster-images.ts'

const bitmap = () => ({ close: vi.fn() }) as unknown as ImageBitmap
const decode = () => Promise.resolve(bitmap())

/** Fake fetch whose responses resolve only when released, to observe queueing. */
function deferredFetch() {
  const calls: { url: string; signal: AbortSignal; release: (ok?: boolean) => void }[] = []
  const fetchFn = ((url: string, init: RequestInit) =>
    new Promise((resolve, reject) => {
      const signal = init.signal!
      signal.addEventListener('abort', () => reject(signal.reason))
      calls.push({
        url,
        signal,
        release: (ok = true) => resolve({ ok, status: ok ? 200 : 404, blob: () => Promise.resolve(new Blob()) }),
      })
    })) as unknown as typeof fetch
  return { calls, fetchFn }
}

describe('posterUrl', () => {
  test('builds a TMDB image CDN URL', () => {
    expect(posterUrl('/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg', 'w92')).toBe(
      'https://image.tmdb.org/t/p/w92/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg',
    )
  })
})

describe('PosterImageQueue', () => {
  test('runs at most `concurrency` requests at once and delivers bitmaps', async () => {
    const { calls, fetchFn } = deferredFetch()
    const queue = new PosterImageQueue(2, fetchFn, decode)
    const ready = vi.fn()
    const done = ['/a.jpg', '/b.jpg', '/c.jpg'].map((p) => queue.load(posterUrl(p, 'w92'), 16, 24, ready))
    await vi.waitFor(() => expect(calls).toHaveLength(2))
    calls[0]!.release()
    await vi.waitFor(() => expect(calls).toHaveLength(3))
    calls[1]!.release()
    calls[2]!.release()
    await Promise.all(done)
    expect(ready).toHaveBeenCalledTimes(3)
  })

  test('after cancel no new request starts and no onReady runs', async () => {
    const { calls, fetchFn } = deferredFetch()
    const queue = new PosterImageQueue(1, fetchFn, decode)
    const ready = vi.fn()
    const done = [queue.load('/a', 16, 24, ready), queue.load('/b', 16, 24, ready)]
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    queue.cancel()
    await Promise.all(done)
    expect(calls).toHaveLength(1)
    expect(calls[0]!.signal.aborted).toBe(true)
    expect(ready).not.toHaveBeenCalled()

    // The queue keeps working for the next Mosaic.
    const next = queue.load('/c', 16, 24, ready)
    await vi.waitFor(() => expect(calls).toHaveLength(2))
    calls[1]!.release()
    await next
    expect(ready).toHaveBeenCalledTimes(1)
  })

  test('a bitmap decoded after cancel is closed, not delivered', async () => {
    const decoded = bitmap()
    let finishDecode: (() => void) | null = null
    const slowDecode = () => new Promise<ImageBitmap>((resolve) => (finishDecode = () => resolve(decoded)))
    const { calls, fetchFn } = deferredFetch()
    const queue = new PosterImageQueue(1, fetchFn, slowDecode)
    const ready = vi.fn()
    const done = queue.load('/a', 16, 24, ready)
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    calls[0]!.release()
    await vi.waitFor(() => expect(finishDecode).not.toBeNull())
    queue.cancel()
    finishDecode!()
    await done
    expect(ready).not.toHaveBeenCalled()
    expect(decoded.close).toHaveBeenCalled()
  })

  test('a failed request does not stop the others', async () => {
    const { calls, fetchFn } = deferredFetch()
    const queue = new PosterImageQueue(1, fetchFn, decode)
    const ready = vi.fn()
    const done = [queue.load('/a', 16, 24, ready), queue.load('/b', 16, 24, ready)]
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    calls[0]!.release(false)
    await vi.waitFor(() => expect(calls).toHaveLength(2))
    calls[1]!.release()
    await Promise.all(done)
    expect(ready).toHaveBeenCalledTimes(1)
  })

  test('calls the global fetch as a plain function', async () => {
    // Native fetch throws "Illegal invocation" when called with another `this`.
    const native = vi.fn(function (this: unknown) {
      if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation')
      return Promise.resolve({ ok: true, status: 200, blob: () => Promise.resolve(new Blob()) })
    })
    vi.stubGlobal('fetch', native)
    try {
      const ready = vi.fn()
      await new PosterImageQueue(1, undefined, decode).load('/a', 16, 24, ready)
      expect(ready).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  test('skips a request that is no longer wanted when it would start', async () => {
    const { calls, fetchFn } = deferredFetch()
    const queue = new PosterImageQueue(1, fetchFn, decode)
    let wanted = true
    const done = [queue.load('/a', 16, 24, vi.fn()), queue.load('/b', 16, 24, vi.fn(), () => wanted)]
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    wanted = false
    calls[0]!.release()
    await Promise.all(done)
    expect(calls).toHaveLength(1)
  })
})
