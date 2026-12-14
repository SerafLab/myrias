import { describe, expect, test, vi } from 'vitest'
import type { MosaicData } from '../viewer/scene.ts'
import { prepareSnapshot } from './prepare.ts'

const mosaic = { cols: 80, rows: 30, posters: [], cellColors: new Float32Array() } as MosaicData
const source = { mosaic, tint: 0.3, format: '16:9' as const }
const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' })

describe('prepareSnapshot', () => {
  test('a computer downloads the 3840 x 2160 file named after the format', async () => {
    const render = vi.fn(async () => jpeg)
    const download = vi.fn()
    const result = await prepareSnapshot(source, { signal: new AbortController().signal }, { render, canShare: () => false, download })
    expect(result).toEqual({ phase: 'downloaded' })
    expect(render).toHaveBeenCalledWith(mosaic, 0.3, expect.objectContaining({ width: 3840, height: 2160 }), expect.anything())
    expect(download.mock.calls[0]![0]).toMatchObject({ name: 'myrias-16x9.jpg', type: 'image/jpeg' })
  })

  test('a touch device with a share menu gets the file back without a download', async () => {
    const download = vi.fn()
    const result = await prepareSnapshot(source, { signal: new AbortController().signal }, { render: async () => jpeg, canShare: () => true, download })
    expect(result).toMatchObject({ phase: 'ready', file: { name: 'myrias-16x9.jpg' } })
    expect(download).not.toHaveBeenCalled()
  })

  test('a cancel that arrives as the drawing finishes hands over nothing', async () => {
    const controller = new AbortController()
    const download = vi.fn()
    const render = async () => {
      controller.abort()
      return jpeg
    }
    const result = prepareSnapshot(source, { signal: controller.signal }, { render, canShare: () => false, download })
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
    expect(download).not.toHaveBeenCalled()
  })
})
