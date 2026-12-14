export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/**
 * Hands the Link over: the system share menu on a touch device that has one,
 * the clipboard otherwise. Desktop browsers also expose `navigator.share`, hence the pointer check.
 */
export async function shareLink(url: string): Promise<ShareResult> {
  if (matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function') {
    try {
      await navigator.share({ url })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // The menu exists but refused (e.g. an in-app browser): copying may still work.
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
