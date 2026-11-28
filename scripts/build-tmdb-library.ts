// Builds public/library/index.json from TMDB. Run: npm run library:tmdb (token in .env.local).
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import pLimit from 'p-limit'
import sharp from 'sharp'
import { libraryIndexSchema, type Poster } from '../src/library/schema.ts'
import {
  averageColor,
  mergeEnglishPages,
  missingRussian,
  russianById,
  toPoster,
  type TmdbMovie,
} from './tmdb-library.ts'

const API = 'https://api.themoviedb.org/3'
const IMAGES = 'https://image.tmdb.org/t/p/w92'
/** `discover/movie` serves at most 500 pages of 20 films. */
const PAGES = 500
const RETRIES = 3
/** Waits on HTTP 429 before giving up: TMDB's limit resets within seconds. */
const RATE_LIMIT_RETRIES = 30

const token = process.env.TMDB_TOKEN
if (!token) {
  console.error('TMDB_TOKEN is not set. Put a TMDB API Read Access Token into .env.local: TMDB_TOKEN=...')
  process.exit(1)
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** GET with retries: after `Retry-After` on 429, with a pause on network errors and 5xx. */
async function get(url: string, headers: Record<string, string> = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    let response: Response
    try {
      response = await fetch(url, { headers })
    } catch (error) {
      if (attempt >= RETRIES) throw error
      await sleep(1000 * (attempt + 1))
      continue
    }
    if (response.ok) return response
    if (response.status === 429 && attempt < RATE_LIMIT_RETRIES) {
      await sleep(1000 * (Number(response.headers.get('retry-after')) || 1))
      continue
    }
    if (response.status >= 500 && attempt < RETRIES) {
      await sleep(1000 * (attempt + 1))
      continue
    }
    throw new Error(`HTTP ${response.status} for ${url.replace(API, '')}`)
  }
}

const api = pLimit(8)
const apiGet = <T>(path: string) =>
  api(async () => (await (await get(`${API}${path}`, { Authorization: `Bearer ${token}` })).json()) as T)

async function discover(language: string): Promise<TmdbMovie[][]> {
  let done = 0
  const pages = await Promise.all(
    Array.from({ length: PAGES }, (_, i) =>
      apiGet<{ results: TmdbMovie[] }>(
        `/discover/movie?sort_by=vote_count.desc&include_adult=false&include_video=false&language=${language}&page=${i + 1}`,
      ).then(({ results }) => {
        if (++done % 100 === 0) console.log(`  ${language}: ${done}/${PAGES} pages`)
        return results
      }),
    ),
  )
  return pages
}

const images = pLimit(16)
/** Average color of the film's w92 Poster, or null when it could not be downloaded or decoded. */
const posterColor = (path: string) =>
  images(async () => {
    try {
      const buffer = Buffer.from(await (await get(`${IMAGES}${path}`)).arrayBuffer())
      const { data, info } = await sharp(buffer).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
      return averageColor(data, info.channels)
    } catch (error) {
      console.warn(`  skipped ${path}: ${String(error)}`)
      return null
    }
  })

console.log('English pass')
const films = mergeEnglishPages(await discover('en-US'))
console.log(`  ${films.length} films with a Poster and a release date`)

console.log('Russian pass')
const ru = russianById(await discover('ru-RU'))
const missing = missingRussian(films, ru)
console.log(`  fetching ${missing.length} Russian titles one by one`)
await Promise.all(
  missing.map(async (id) => {
    try {
      ru.set(id, await apiGet<TmdbMovie>(`/movie/${id}?language=ru-RU`))
    } catch (error) {
      // Without a Russian response the film keeps its English title (empty title -> English).
      console.warn(`  no Russian title for ${id}: ${String(error)}`)
      ru.set(id, { id, title: '', original_title: '', original_language: '', poster_path: null, release_date: '' })
    }
  }),
)

console.log('Poster colors')
let colored = 0
const colors = await Promise.all(
  films.map((film) =>
    posterColor(film.poster).then((color) => {
      if (++colored % 1000 === 0) console.log(`  ${colored}/${films.length}`)
      return color
    }),
  ),
)

const posters: Poster[] = []
films.forEach((film, i) => {
  const color = colors[i]
  if (color) posters.push(toPoster(film, ru.get(film.id)!, color))
})

const index = libraryIndexSchema.parse({ source: 'tmdb', generatedAt: new Date().toISOString().slice(0, 10), posters })

// Write a temporary file and rename it, so a failed run leaves the stored index unchanged.
const outDir = new URL('../public/library/', import.meta.url)
mkdirSync(outDir, { recursive: true })
const tmp = new URL('index.json.tmp', outDir)
writeFileSync(tmp, JSON.stringify(index))
renameSync(tmp, new URL('index.json', outDir))
console.log(`TMDB Library written to public/library/index.json: ${index.posters.length} Posters`)
