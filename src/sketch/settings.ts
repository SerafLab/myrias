import { DEFAULT_GRID_WIDTH } from './grid.ts'
import type { Settings } from './types.ts'

export const DEFAULT_SETTINGS: Settings = {
  sketch: {
    background: { kind: 'linear', from: '#c1121f', to: '#1d3a8a', angle: 90 },
    inscription: { text: 'CINEMA', color: '#ffffff', font: 'rubik' },
    drawing: { id: 'heart', color: '#ffffff' },
    layer: 'inscription',
  },
  format: '16:9',
  width: DEFAULT_GRID_WIDTH,
  tint: 0.15,
}

/**
 * Key of everything that requires a new assembly. The Tint is deliberately not part of it:
 * changing the Tint only recolors the Mosaic and never reassembles it.
 */
export function assemblyKey(settings: Settings): string {
  return JSON.stringify([settings.sketch, settings.format, settings.width])
}
