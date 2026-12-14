import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/russo-one/400.css'
import '@fontsource/rubik/900.css'
import '@fontsource/unbounded/900.css'
import '@fontsource/oswald/700.css'
import type { FontId } from './types.ts'

export interface FontOption {
  id: FontId
  label: string
  family: string
  weight: number
}

export const FONTS: FontOption[] = [
  { id: 'russo-one', label: 'Russo One', family: 'Russo One', weight: 400 },
  { id: 'rubik', label: 'Rubik', family: 'Rubik', weight: 900 },
  { id: 'unbounded', label: 'Unbounded', family: 'Unbounded', weight: 900 },
  { id: 'oswald', label: 'Oswald', family: 'Oswald', weight: 700 },
]

export function fontById(id: FontId): FontOption {
  return FONTS.find((f) => f.id === id)!
}
