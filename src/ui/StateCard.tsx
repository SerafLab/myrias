import type { ReactNode } from 'react'

interface Props {
  title: string
  text: string
  action?: ReactNode
}

/** Error card in the theme's style: icon, title, explanation and an optional action. */
export function StateCard({ title, text, action }: Props) {
  return (
    <div className="card" role="alert">
      <div className="card-icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 8v5M12 16.5v.5" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      </div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}
