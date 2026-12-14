import { describe, expect, test } from 'vitest'
import { viewerState } from './viewer-state.ts'

describe('viewerState', () => {
  test('shows the placeholder while the Library loads', () => {
    expect(viewerState({ library: 'loading', hasMosaic: false, failed: false })).toBe('placeholder')
  })

  test('keeps the placeholder until the first Mosaic appears', () => {
    expect(viewerState({ library: 'ready', hasMosaic: false, failed: false })).toBe('placeholder')
    expect(viewerState({ library: 'ready', hasMosaic: true, failed: false })).toBe('mosaic')
  })

  test('shows the error cards', () => {
    expect(viewerState({ library: 'error', hasMosaic: false, failed: false })).toBe('library-error')
    expect(viewerState({ library: 'ready', hasMosaic: false, failed: true })).toBe('error')
    expect(viewerState({ library: 'ready', hasMosaic: true, failed: true })).toBe('error')
  })
})
