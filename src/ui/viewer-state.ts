export type ViewerState = 'placeholder' | 'mosaic' | 'error' | 'no-webgl'

interface Input {
  /** The Pixi scene failed to start (no WebGL). */
  sceneFailed: boolean
  /** The Pixi scene is ready to draw. */
  sceneReady: boolean
  hasMosaic: boolean
  /** The assembly failed. */
  failed: boolean
}

/**
 * What the viewing area shows. The placeholder lasts until the first Mosaic can actually be drawn:
 * both the assembly result and the Pixi scene, which starts asynchronously, must be ready.
 */
export function viewerState({ sceneFailed, sceneReady, hasMosaic, failed }: Input): ViewerState {
  if (sceneFailed) return 'no-webgl'
  if (failed) return 'error'
  return sceneReady && hasMosaic ? 'mosaic' : 'placeholder'
}
