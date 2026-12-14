import { converter, formatHex } from 'culori'
import type { Poster } from '../src/library/schema.ts'

/** The fields of a TMDB movie used by the index (`discover/movie` result or `/movie/{id}`). */
export interface TmdbMovie {
  id: number
  title: string
  original_title: string
  original_language: string
  poster_path: string | null
  release_date: string
  genre_ids?: number[]
}

/** A film of the English pass, without the Russian title and color yet. */
export interface EnglishFilm {
  id: number
  en: string
  year: number
  genres: number[]
  poster: string
}

/**
 * Films of the English pass in page order. A film seen on several pages keeps its first
 * position; films without a Poster or a release date are skipped.
 */
export function mergeEnglishPages(pages: readonly (readonly TmdbMovie[])[]): EnglishFilm[] {
  const seen = new Set<number>()
  const films: EnglishFilm[] = []
  for (const movie of pages.flat()) {
    if (seen.has(movie.id)) continue
    seen.add(movie.id)
    if (!movie.poster_path || !movie.release_date) continue
    films.push({
      id: movie.id,
      en: movie.title,
      year: Number.parseInt(movie.release_date.slice(0, 4), 10),
      genres: movie.genre_ids ?? [],
      poster: movie.poster_path,
    })
  }
  return films
}

/** Russian pass by film id; the first occurrence wins. */
export function russianById(pages: readonly (readonly TmdbMovie[])[]): Map<number, TmdbMovie> {
  const map = new Map<number, TmdbMovie>()
  for (const movie of pages.flat()) if (!map.has(movie.id)) map.set(movie.id, movie)
  return map
}

/**
 * Russian title of a film, or the English one when TMDB has no Russian translation: then the
 * `ru-RU` response is empty or falls back to the original title of a non-Russian film.
 */
export function russianTitle(ru: TmdbMovie, en: string): string {
  const title = ru.title.trim()
  if (!title || (title === ru.original_title && ru.original_language !== 'ru')) return en
  return title
}

/** Ids of English-pass films missing from the Russian pass: their titles are fetched one by one. */
export function missingRussian(films: readonly EnglishFilm[], ru: ReadonlyMap<number, TmdbMovie>): number[] {
  return films.filter((film) => !ru.has(film.id)).map((film) => film.id)
}

/** Index entry of a film; `ru` must contain the film. */
export function toPoster(film: EnglishFilm, ru: TmdbMovie, color: string): Poster {
  return {
    id: film.id,
    title: { ru: russianTitle(ru, film.en), en: film.en },
    year: film.year,
    genres: film.genres,
    poster: film.poster,
    color,
  }
}

const toLinear = converter('lrgb')
/** sRGB byte -> linear RGB, 0..1. */
const LINEAR = Float64Array.from({ length: 256 }, (_, v) => toLinear({ mode: 'rgb', r: v / 255, g: 0, b: 0 }).r)

/**
 * Average color of raw pixels as sRGB hex, averaged in linear RGB: from afar the eye mixes light,
 * and an sRGB average darkens bright details.
 */
export function averageColor(pixels: Uint8Array, channels: number): string {
  const sum = [0, 0, 0]
  const count = Math.floor(pixels.length / channels)
  if (count === 0) throw new Error('No pixels')
  for (let p = 0; p < count * channels; p += channels) {
    for (let k = 0; k < 3; k++) sum[k]! += LINEAR[pixels[p + k]!]!
  }
  return formatHex({ mode: 'lrgb', r: sum[0]! / count, g: sum[1]! / count, b: sum[2]! / count })
}

const RETRIES = 3
/** Waits on HTTP 429 before giving up: TMDB's limit resets within seconds. */
const RATE_LIMIT_RETRIES = 30

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, path: string) {
    super(`HTTP ${status} for ${path}`)
    this.status = status
  }
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * GET and read the body, retrying the whole request: after `Retry-After` on 429, with a pause on
 * network errors (including a body cut off after the headers) and 5xx.
 */
export async function fetchWithRetry<T>(
  url: string,
  read: (response: Response) => Promise<T>,
  headers: Record<string, string> = {},
  fetchFn: typeof fetch = fetch,
  sleep: (ms: number) => Promise<void> = pause,
): Promise<T> {
  let failures = 0
  let rateLimited = 0
  for (;;) {
    let response: Response
    try {
      response = await fetchFn(url, { headers })
      if (response.ok) return await read(response)
    } catch (error) {
      if (failures >= RETRIES) throw error
      await sleep(1000 * ++failures)
      continue
    }
    if (response.status === 429 && rateLimited < RATE_LIMIT_RETRIES) {
      rateLimited++
      await sleep(1000 * (Number(response.headers.get('retry-after')) || 1))
      continue
    }
    if (response.status >= 500 && failures < RETRIES) {
      await sleep(1000 * ++failures)
      continue
    }
    throw new HttpError(response.status, new URL(url).pathname)
  }
}
