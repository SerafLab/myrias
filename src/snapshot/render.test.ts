import { describe, expect, test, vi } from 'vitest'
import type { Poster } from '../library/schema.ts'
import type { MosaicData } from '../viewer/scene.ts'
import { renderSnapshot, type SnapshotCanvas } from './render.ts'
import { snapshotSize } from './size.ts'

const poster = (id: number, color: string): Poster =>
  ({ id, title: { ru: 'a', en: 'a' }, year: 2000, genres: [], poster: `/p${id}.jpg`, color }) as Poster

// 2 x 2 Cells.
const data: MosaicData = {
  cols: 2,
  rows: 2,
  posters: [poster(0, '#ff0000'), poster(1, '#00ff00'), poster(2, '#0000ff'), poster(3, '#ffffff')],
  cellColors: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0.5]),
}
const size = snapshotSize(2, 2, '1:1')
const { cellWidth: cw, cellHeight: ch } = size

type Call = ['fillRect', string, number, number, number, number, number] | ['drawImage', string, number, number]

function fakeCanvas() {
  const calls: Call[] = []
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect(x: number, y: number, w: number, h: number) {
      calls.push(['fillRect', this.fillStyle, this.globalAlpha, x, y, w, h])
    },
    drawImage(image: ImageBitmap, x: number, y: number) {
      calls.push(['drawImage', (image as unknown as { id: string }).id, x, y])
    },
  }
  const toBlob = vi.fn((callback: (blob: Blob | null) => void) => callback(new Blob(['jpeg'])))
  const canvas: SnapshotCanvas = { getContext: () => ctx, toBlob }
  return { canvas, calls, toBlob }
}

/** Loader that serves every URL except the ones in `failing`. */
function fakeLoader(failing: string[] = []) {
  return {
    load: vi.fn(async (url: string, _w: number, _h: number, onReady: (bitmap: ImageBitmap) => void, wanted?: () => boolean) => {
      if (wanted && !wanted()) return
      if (failing.some((path) => url.endsWith(path))) return
      onReady({ id: url, close: vi.fn() } as unknown as ImageBitmap)
    }),
    cancel: vi.fn(),
  }
}

describe('renderSnapshot', () => {
  test('fills every Cell with its Poster color and draws its Poster image in its rectangle', async () => {
    const { canvas, calls, toBlob } = fakeCanvas()
    const loader = fakeLoader()
    const blob = await renderSnapshot(data, 0, size, { loader, createCanvas: () => canvas })
    expect(blob).toBeInstanceOf(Blob)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9)
    const fills = calls.filter((c) => c[0] === 'fillRect')
    expect(fills.map((c) => c[1])).toEqual(['#ff0000', '#00ff00', '#0000ff', '#ffffff'])
    expect(fills.map((c) => [c[3], c[4], c[5], c[6]])).toEqual([
      [0, 0, cw, ch],
      [cw, 0, cw, ch],
      [0, ch, cw, ch],
      [cw, ch, cw, ch],
    ])
    expect(loader.load.mock.calls.map((c) => [c[0], c[1], c[2]])).toEqual(
      [0, 1, 2, 3].map((id) => [`https://image.tmdb.org/t/p/w92/p${id}.jpg`, cw, ch]),
    )
    expect(calls.filter((c) => c[0] === 'drawImage')).toEqual([
      ['drawImage', 'https://image.tmdb.org/t/p/w92/p0.jpg', 0, 0],
      ['drawImage', 'https://image.tmdb.org/t/p/w92/p1.jpg', cw, 0],
      ['drawImage', 'https://image.tmdb.org/t/p/w92/p2.jpg', 0, ch],
      ['drawImage', 'https://image.tmdb.org/t/p/w92/p3.jpg', cw, ch],
    ])
  })

  test('Tint 30% fills each Cell with its target color at alpha 0.3 after the images', async () => {
    const { canvas, calls } = fakeCanvas()
    await renderSnapshot(data, 0.3, size, { loader: fakeLoader(), createCanvas: () => canvas })
    const lastImage = calls.map((c) => c[0]).lastIndexOf('drawImage')
    const tinted = calls.slice(lastImage + 1)
    expect(tinted.map((c) => [c[0], c[1], c[2]])).toEqual([
      ['fillRect', 'rgb(255, 0, 0)', 0.3],
      ['fillRect', 'rgb(0, 255, 0)', 0.3],
      ['fillRect', 'rgb(0, 0, 255)', 0.3],
      ['fillRect', 'rgb(128, 128, 128)', 0.3],
    ])
    expect(tinted.map((c) => [c[3], c[4]])).toEqual([
      [0, 0],
      [cw, 0],
      [0, ch],
      [cw, ch],
    ])
  })

  test('Tint 0% draws nothing over the images', async () => {
    const { canvas, calls } = fakeCanvas()
    await renderSnapshot(data, 0, size, { loader: fakeLoader(), createCanvas: () => canvas })
    expect(calls.slice(calls.map((c) => c[0]).lastIndexOf('drawImage') + 1)).toEqual([])
  })

  test('a Poster image that fails to load keeps its color and the file is still produced', async () => {
    const { canvas, calls } = fakeCanvas()
    const blob = await renderSnapshot(data, 0, size, { loader: fakeLoader(['/p1.jpg']), createCanvas: () => canvas })
    expect(blob).toBeInstanceOf(Blob)
    expect(calls.filter((c) => c[0] === 'drawImage')).toHaveLength(3)
    expect(calls.filter((c) => c[0] === 'fillRect' && c[1] === '#00ff00')).toHaveLength(1)
  })

  test('progress reaches the total, counting failed loads', async () => {
    const { canvas } = fakeCanvas()
    const onProgress = vi.fn()
    await renderSnapshot(data, 0, size, { loader: fakeLoader(['/p2.jpg']), createCanvas: () => canvas, onProgress })
    expect(onProgress.mock.calls.map((c) => c[0])).toEqual([1, 2, 3, 4])
    expect(onProgress).toHaveBeenLastCalledWith(4, 4)
  })

  test('cancelling rejects with an AbortError, cancels the queue and never encodes', async () => {
    const { canvas, toBlob } = fakeCanvas()
    const controller = new AbortController()
    const loader = fakeLoader()
    loader.load.mockImplementation(async (_url, _w, _h, _onReady, wanted) => {
      controller.abort()
      expect(wanted?.()).toBe(false)
    })
    const result = renderSnapshot(data, 0.3, size, { loader, createCanvas: () => canvas, signal: controller.signal })
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
    expect(loader.cancel).toHaveBeenCalled()
    expect(toBlob).not.toHaveBeenCalled()
  })

  test('cancelling while the JPEG is being encoded rejects with an AbortError', async () => {
    const { canvas } = fakeCanvas()
    const controller = new AbortController()
    canvas.toBlob = (callback) => {
      controller.abort()
      callback(new Blob(['jpeg']))
    }
    const result = renderSnapshot(data, 0, size, { loader: fakeLoader(), createCanvas: () => canvas, signal: controller.signal })
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  })

  test('an already cancelled signal does no work', async () => {
    const loader = fakeLoader()
    const result = renderSnapshot(data, 0, size, { loader, signal: AbortSignal.abort() })
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
    expect(loader.load).not.toHaveBeenCalled()
  })
})
