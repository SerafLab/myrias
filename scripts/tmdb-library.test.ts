import { describe, expect, test, vi } from 'vitest'
import {
  averageColor,
  fetchWithRetry,
  mergeEnglishPages,
  missingRussian,
  russianById,
  russianTitle,
  toPoster,
  type TmdbMovie,
} from './tmdb-library.ts'

const movie = (id: number, extra: Partial<TmdbMovie> = {}): TmdbMovie => ({
  id,
  title: `Film ${id}`,
  original_title: `Film ${id}`,
  original_language: 'en',
  poster_path: `/p${id}.jpg`,
  release_date: '2014-11-05',
  genre_ids: [18],
  ...extra,
})

describe('mergeEnglishPages', () => {
  test('a film on two pages appears once, at its first position', () => {
    const films = mergeEnglishPages([[movie(1), movie(2)], [movie(1), movie(3)]])
    expect(films.map((f) => f.id)).toEqual([1, 2, 3])
  })

  test('films without a Poster or a release date are skipped', () => {
    const films = mergeEnglishPages([[movie(1, { poster_path: null }), movie(2, { release_date: '' }), movie(3)]])
    expect(films.map((f) => f.id)).toEqual([3])
  })

  test('takes the year, genres, English title and Poster', () => {
    const [film] = mergeEnglishPages([[movie(157336, { title: 'Interstellar', genre_ids: [12, 18, 878] })]])
    expect(film).toEqual({ id: 157336, en: 'Interstellar', year: 2014, genres: [12, 18, 878], poster: '/p157336.jpg' })
  })
})

describe('Russian titles', () => {
  test('uses the Russian title when TMDB has one', () => {
    const ru = movie(1, { title: 'Интерстеллар', original_title: 'Interstellar' })
    expect(russianTitle(ru, 'Interstellar')).toBe('Интерстеллар')
  })

  test('a film without a Russian translation gets the English title', () => {
    const ru = movie(1, { title: 'Le Samouraï', original_title: 'Le Samouraï', original_language: 'fr' })
    expect(russianTitle(ru, 'The Samurai')).toBe('The Samurai')
    expect(russianTitle(movie(2, { title: '' }), 'Film 2')).toBe('Film 2')
  })

  test('a Russian film keeps its original title', () => {
    const ru = movie(1, { title: 'Брат', original_title: 'Брат', original_language: 'ru' })
    expect(russianTitle(ru, 'Brother')).toBe('Брат')
  })

  test('films missing from the Russian pass are listed for fetching', () => {
    const films = mergeEnglishPages([[movie(1), movie(2), movie(3)]])
    const ru = russianById([[movie(3), movie(1)]])
    expect(missingRussian(films, ru)).toEqual([2])
  })

  test('builds an index entry', () => {
    const [film] = mergeEnglishPages([[movie(157336, { title: 'Interstellar' })]])
    const ru = movie(157336, { title: 'Интерстеллар', original_title: 'Interstellar' })
    expect(toPoster(film!, ru, '#2b2f33').title).toEqual({ ru: 'Интерстеллар', en: 'Interstellar' })
  })
})

describe('averageColor', () => {
  const image = (count: number, pixel: (index: number) => [number, number, number]) => {
    const data = new Uint8Array(count * 3)
    for (let i = 0; i < count; i++) data.set(pixel(i), i * 3)
    return data
  }

  test('a solid color gives the same hex', () => {
    expect(averageColor(image(100, () => [0x7a, 0x2e, 0x1f]), 3)).toBe('#7a2e1f')
  })

  test('reads RGBA pixels', () => {
    const data = new Uint8Array([0x7a, 0x2e, 0x1f, 0, 0x7a, 0x2e, 0x1f, 255])
    expect(averageColor(data, 4)).toBe('#7a2e1f')
  })

  test('a black Poster with a bright spot on 5% of its area is dark', () => {
    const color = averageColor(image(1000, (i) => (i < 50 ? [255, 240, 200] : [0, 0, 0])), 3)
    const lightness = Number.parseInt(color.slice(1, 3), 16)
    expect(lightness).toBeLessThan(80)
  })

  test('an empty image is an error, not an invalid color', () => {
    expect(() => averageColor(new Uint8Array(0), 3)).toThrow()
  })

  test('half white and half black average in linear light, not in sRGB', () => {
    expect(averageColor(image(100, (i) => (i < 50 ? [255, 255, 255] : [0, 0, 0])), 3)).toBe('#bcbcbc')
  })
})

describe('fetchWithRetry', () => {
  const noSleep = () => Promise.resolve()
  const ok = (body: () => Promise<string>) => ({ ok: true, status: 200, text: body }) as unknown as Response
  const status = (code: number, retryAfter?: string) =>
    ({ ok: false, status: code, headers: new Headers(retryAfter ? { 'retry-after': retryAfter } : {}) }) as Response

  test('retries when the body is cut off after the headers', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(ok(() => Promise.reject(new TypeError('terminated'))))
      .mockResolvedValueOnce(ok(() => Promise.resolve('done')))
    const body = await fetchWithRetry('https://x.test/a', (r) => r.text(), {}, fetchFn, noSleep)
    expect(body).toBe('done')
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  test('waits Retry-After on 429 and gives up on 404', async () => {
    const sleep = vi.fn(noSleep)
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(status(429, '2'))
      .mockResolvedValueOnce(status(404))
    await expect(fetchWithRetry('https://x.test/a', (r) => r.text(), {}, fetchFn, sleep)).rejects.toThrow('HTTP 404')
    expect(sleep).toHaveBeenCalledWith(2000)
  })

  test('gives up after 30 retries on 429', async () => {
    const fetchFn = vi.fn().mockResolvedValue(status(429))
    await expect(fetchWithRetry('https://x.test/a', (r) => r.text(), {}, fetchFn, noSleep)).rejects.toThrow('HTTP 429')
    expect(fetchFn).toHaveBeenCalledTimes(31)
  })

  test('rate limiting does not use up the network error retries', async () => {
    const fetchFn = vi.fn()
    for (let i = 0; i < 5; i++) fetchFn.mockResolvedValueOnce(status(429))
    fetchFn.mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(ok(() => Promise.resolve('done')))
    expect(await fetchWithRetry('https://x.test/a', (r) => r.text(), {}, fetchFn, noSleep)).toBe('done')
  })

  test('stops after a bounded number of network errors', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('offline'))
    await expect(fetchWithRetry('https://x.test/a', (r) => r.text(), {}, fetchFn, noSleep)).rejects.toThrow('offline')
    expect(fetchFn).toHaveBeenCalledTimes(4)
  })
})
