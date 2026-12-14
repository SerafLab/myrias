/** A touch device whose share menu accepts the file; a computer downloads instead. */
export function canShareFile(file: File): boolean {
  return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }) === true
}

/** Opens the system share menu; closing it is silent, a refusal downloads the file. */
export async function shareFile(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file] })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    downloadFile(file)
  }
}

const REVOKE_MS = 60_000

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS)
}
