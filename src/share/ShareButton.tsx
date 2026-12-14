import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Settings } from '../sketch/types.ts'
import { settingsToSearch } from './link.ts'
import { shareLink } from './share.ts'

const COPIED = 'Ссылка скопирована'
const FAILED = 'Не удалось скопировать — скопируйте адрес из строки браузера'
const COPIED_MS = 2000
const FAILED_MS = 5000
const ANNOUNCE_GAP_MS = 100

/** Link of the settings built here, not read from the address bar, which updates with a delay. */
function linkOf(settings: Settings): string {
  const search = settingsToSearch(settings)
  return `${location.origin}${location.pathname}${search && `?${search}`}`
}

export function ShareButton({ settings }: { settings: Settings }) {
  const [message, setMessage] = useState('')
  const timer = useRef<number>(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const announce = (text: string, ms: number) => {
    // Clear first, so a repeated press is announced again by screen readers.
    clearTimeout(timer.current)
    setMessage('')
    timer.current = window.setTimeout(() => {
      setMessage(text)
      timer.current = window.setTimeout(() => setMessage(''), ms)
    }, ANNOUNCE_GAP_MS)
  }

  const share = async () => {
    const result = await shareLink(linkOf(settings))
    if (result === 'copied') announce(COPIED, COPIED_MS)
    else if (result === 'failed') announce(FAILED, FAILED_MS)
  }

  return (
    <>
      <button
        className="icon"
        type="button"
        aria-label="Поделиться"
        title="Поделиться"
        // On a narrow screen a click on the panel header toggles the panel.
        onClick={(event) => {
          event.stopPropagation()
          void share()
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 15V4M8 8l4-4 4 4" />
        </svg>
      </button>
      {createPortal(
        <div className="toast" role="status" data-shown={message ? '' : undefined}>
          {message}
        </div>,
        document.body,
      )}
    </>
  )
}
