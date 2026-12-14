import { describe, expect, test } from 'vitest'
import { viewerState } from './viewer-state.ts'

const ready = { sceneFailed: false, sceneReady: true, hasMosaic: true, failed: false }

describe('viewerState', () => {
  test('keeps the placeholder until the first Mosaic is assembled', () => {
    expect(viewerState({ ...ready, hasMosaic: false })).toBe('placeholder')
  })

  test('keeps the placeholder until the scene is ready, even with a Mosaic', () => {
    expect(viewerState({ ...ready, sceneReady: false })).toBe('placeholder')
  })

  test('shows the Mosaic once both are ready', () => {
    expect(viewerState(ready)).toBe('mosaic')
  })

  test('shows the error cards', () => {
    expect(viewerState({ ...ready, failed: true })).toBe('error')
    expect(viewerState({ ...ready, hasMosaic: false, failed: true })).toBe('error')
    expect(viewerState({ ...ready, sceneFailed: true, failed: true })).toBe('no-webgl')
    expect(viewerState({ ...ready, sceneFailed: true, sceneReady: false })).toBe('no-webgl')
  })
})
