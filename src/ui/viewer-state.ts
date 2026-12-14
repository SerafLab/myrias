export type ViewerState = 'placeholder' | 'mosaic' | 'error' | 'library-error'

interface Input {
  library: 'loading' | 'ready' | 'error'
  hasMosaic: boolean
  /** The assembly failed. */
  failed: boolean
}

/** What the viewing area shows: the placeholder lasts until the first Mosaic appears. */
export function viewerState({ library, hasMosaic, failed }: Input): ViewerState {
  if (library === 'error') return 'library-error'
  if (library === 'loading') return 'placeholder'
  if (failed) return 'error'
  return hasMosaic ? 'mosaic' : 'placeholder'
}
