import type { DrawingId, EmojiId, ShapeId } from './types.ts'

export type DrawingDef =
  | { kind: 'shape'; id: ShapeId; label: string; path: string }
  | { kind: 'emoji'; id: EmojiId; label: string; url: string }

function starPath(): string {
  let d = ''
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 20 : 48
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    d += `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(54 + r * Math.sin(a)).toFixed(1)}`
  }
  return `${d}Z`
}

/** Noto Emoji (Apache 2.0), bundled so a Mosaic looks the same on every device. */
const EMOJI_URLS = import.meta.glob<string>('../assets/emoji/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
const emojiUrl = (codepoint: string) => EMOJI_URLS[`../assets/emoji/emoji_u${codepoint}.svg`]!

/** Shapes live in a 100x100 box. */
export const DRAWINGS: DrawingDef[] = [
  { kind: 'shape', id: 'heart', label: 'Heart', path: 'M50 90C22 70 4 54 4 32C4 16 16 6 30 6C40 6 46 12 50 19C54 12 60 6 70 6C84 6 96 16 96 32C96 54 78 70 50 90Z' },
  { kind: 'shape', id: 'plus', label: 'Plus', path: 'M37 6H63V37H94V63H63V94H37V63H6V37H37Z' },
  { kind: 'shape', id: 'star', label: 'Star', path: starPath() },
  { kind: 'shape', id: 'circle', label: 'Circle', path: 'M50 6A44 44 0 1 0 50.01 6Z' },
  { kind: 'shape', id: 'play', label: 'Play', path: 'M24 8L90 50L24 92Z' },
  { kind: 'shape', id: 'bolt', label: 'Lightning', path: 'M60 2L16 56H46L38 98L84 40H54Z' },
  { kind: 'emoji', id: 'camera', label: 'Movie camera', url: emojiUrl('1f3a5') },
  { kind: 'emoji', id: 'ticket', label: 'Ticket', url: emojiUrl('1f39f') },
  { kind: 'emoji', id: 'popcorn', label: 'Popcorn', url: emojiUrl('1f37f') },
  { kind: 'emoji', id: 'clapper', label: 'Clapper board', url: emojiUrl('1f3ac') },
  { kind: 'emoji', id: 'projector', label: 'Film projector', url: emojiUrl('1f4fd') },
  { kind: 'emoji', id: 'rainbow', label: 'Rainbow', url: emojiUrl('1f308') },
]

export function drawingById(id: DrawingId): DrawingDef {
  return DRAWINGS.find((d) => d.id === id)!
}
