import { clampChroma, formatHex } from 'culori'
import { mulberry32 } from '../random.ts'
import type { LibraryIndex, Poster } from './schema.ts'

// Hue ranges in OKLCH degrees with selection weights: reds and oranges dominate,
// like on real film posters; greens are rare. The last entry is near-grey (any hue).
const HUES: { weight: number; from: number; to: number; grey?: boolean }[] = [
  { weight: 45, from: 15, to: 65 },
  { weight: 20, from: 190, to: 270 },
  { weight: 10, from: 85, to: 110 },
  { weight: 10, from: 290, to: 340 },
  { weight: 5, from: 125, to: 170 },
  { weight: 10, from: 0, to: 360, grey: true },
]

const ADJECTIVES = [
  'Silent', 'Crimson', 'Last', 'Hidden', 'Broken', 'Golden', 'Midnight', 'Forgotten', 'Distant', 'Electric',
  'Hollow', 'Velvet', 'Burning', 'Frozen', 'Wild', 'Lonely', 'Secret', 'Iron', 'Pale', 'Restless',
]
const NOUNS = [
  'Harbor', 'Garden', 'Empire', 'Letter', 'River', 'Tower', 'Mirror', 'Season', 'Highway', 'Orchard',
  'Promise', 'Shadow', 'Island', 'Window', 'Station', 'Kingdom', 'Voyage', 'Circus', 'Canyon', 'Lantern',
]
/** TMDB genre ids: drama, comedy, thriller, horror, romance, action, sci-fi, animation, crime, adventure. */
const GENRES = [18, 35, 53, 27, 10749, 28, 878, 16, 80, 12]

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]!
}

function pickHue(random: () => number): { hue: number; grey: boolean } {
  const total = HUES.reduce((sum, h) => sum + h.weight, 0)
  let r = random() * total
  for (const h of HUES) {
    r -= h.weight
    if (r < 0) return { hue: h.from + random() * (h.to - h.from), grey: h.grey === true }
  }
  throw new Error('unreachable')
}

function pickColor(random: () => number): string {
  const { hue, grey } = pickHue(random)
  const u = random()
  const l = 0.12 + 0.76 * u * u // skewed dark
  const c = grey ? random() * 0.03 : 0.03 + random() * 0.13
  return formatHex(clampChroma({ mode: 'oklch', l, c, h: hue }, 'oklch'))
}

function pickTitle(random: () => number): string {
  return random() < 0.7
    ? `The ${pick(ADJECTIVES, random)} ${pick(NOUNS, random)}`
    : `${pick(NOUNS, random)} of the ${pick(ADJECTIVES, random)} ${pick(NOUNS, random)}`
}

export function generateTestLibrary(count = 10_000, seed = 20_260_101): LibraryIndex {
  const random = mulberry32(seed)
  const posters: Poster[] = []
  for (let id = 1; id <= count; id++) {
    const genreCount = 1 + Math.floor(random() * 3)
    const genres = new Set<number>()
    while (genres.size < genreCount) genres.add(pick(GENRES, random))
    const title = pickTitle(random)
    posters.push({
      id,
      title: { ru: title, en: title },
      year: 1960 + Math.floor(random() * 66),
      genres: [...genres],
      poster: `/test-${id}.jpg`,
      color: pickColor(random),
    })
  }
  return { source: 'test', posters }
}
