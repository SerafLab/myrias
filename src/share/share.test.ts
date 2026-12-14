import { afterEach, describe, expect, test, vi } from 'vitest'
import { shareLink } from './share.ts'

const URL_ = 'https://example.test/app/?tint=30'

function stub({ coarse, share, writeText }: { coarse: boolean; share?: () => Promise<void>; writeText?: () => Promise<void> }) {
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }))
  vi.stubGlobal('navigator', { share, clipboard: { writeText } })
}

afterEach(() => vi.unstubAllGlobals())

describe('shareLink', () => {
  test('a touch device with the share menu opens it with the Link', async () => {
    const share = vi.fn(() => Promise.resolve())
    const writeText = vi.fn(() => Promise.resolve())
    stub({ coarse: true, share, writeText })
    expect(await shareLink(URL_)).toBe('shared')
    expect(share).toHaveBeenCalledWith({ url: URL_ })
    expect(writeText).not.toHaveBeenCalled()
  })

  test('closing the share menu is silent', async () => {
    stub({ coarse: true, share: () => Promise.reject(new DOMException('', 'AbortError')) })
    expect(await shareLink(URL_)).toBe('cancelled')
  })

  test('a computer copies even when navigator.share exists', async () => {
    const share = vi.fn(() => Promise.resolve())
    const writeText = vi.fn(() => Promise.resolve())
    stub({ coarse: false, share, writeText })
    expect(await shareLink(URL_)).toBe('copied')
    expect(writeText).toHaveBeenCalledWith(URL_)
    expect(share).not.toHaveBeenCalled()
  })

  test('a refused share menu falls back to copying', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stub({ coarse: true, share: () => Promise.reject(new DOMException('', 'NotAllowedError')), writeText })
    expect(await shareLink(URL_)).toBe('copied')
    expect(writeText).toHaveBeenCalledWith(URL_)
  })

  test('a touch device without the share menu copies', async () => {
    stub({ coarse: true, writeText: () => Promise.resolve() })
    expect(await shareLink(URL_)).toBe('copied')
  })

  test('a refused clipboard fails', async () => {
    stub({ coarse: false, writeText: () => Promise.reject(new DOMException('', 'NotAllowedError')) })
    expect(await shareLink(URL_)).toBe('failed')
  })
})
