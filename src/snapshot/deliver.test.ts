import { afterEach, describe, expect, test, vi } from 'vitest'
import { canShareFile, downloadFile, shareFile } from './deliver.ts'

const file = { name: 'myrias-16x9.jpg' } as File

function stub({ coarse, share, canShare }: { coarse: boolean; share?: () => Promise<void>; canShare?: () => boolean }) {
  const link = { href: '', download: '', click: vi.fn() }
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }))
  vi.stubGlobal('navigator', { share, canShare })
  vi.stubGlobal('document', { createElement: () => link })
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() })
  return link
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('canShareFile', () => {
  test('a touch device whose menu accepts files shares', () => {
    stub({ coarse: true, canShare: () => true })
    expect(canShareFile(file)).toBe(true)
  })

  test('a computer downloads even when the menu accepts files', () => {
    stub({ coarse: false, canShare: () => true })
    expect(canShareFile(file)).toBe(false)
  })

  test('without canShare or when files are refused it downloads', () => {
    stub({ coarse: true })
    expect(canShareFile(file)).toBe(false)
    stub({ coarse: true, canShare: () => false })
    expect(canShareFile(file)).toBe(false)
  })
})

describe('shareFile', () => {
  test('opens the menu with the file', async () => {
    const share = vi.fn(() => Promise.resolve())
    const link = stub({ coarse: true, share })
    await shareFile(file)
    expect(share).toHaveBeenCalledWith({ files: [file] })
    expect(link.click).not.toHaveBeenCalled()
  })

  test('closing the menu downloads nothing', async () => {
    const link = stub({ coarse: true, share: () => Promise.reject(new DOMException('', 'AbortError')) })
    await shareFile(file)
    expect(link.click).not.toHaveBeenCalled()
  })

  test('a refused menu downloads the file', async () => {
    const link = stub({ coarse: true, share: () => Promise.reject(new DOMException('', 'NotAllowedError')) })
    await shareFile(file)
    expect(link.click).toHaveBeenCalledOnce()
    expect(link.download).toBe('myrias-16x9.jpg')
  })
})

describe('downloadFile', () => {
  test('clicks a link named after the file and releases the address later', () => {
    vi.useFakeTimers()
    const link = stub({ coarse: false })
    downloadFile(file)
    expect(link.download).toBe('myrias-16x9.jpg')
    expect(link.href).toBe('blob:x')
    expect(link.click).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(60_000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x')
  })
})
