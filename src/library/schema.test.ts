import { describe, expect, test } from 'vitest'
import { loadLibrary } from './load.ts'
import { libraryIndexSchema } from './schema.ts'

const poster = {
  id: 157336,
  title: { ru: 'Интерстеллар', en: 'Interstellar' },
  year: 2014,
  genres: [12, 18, 878],
  poster: '/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg',
  color: '#2b2f33',
}
const valid = { source: 'tmdb', generatedAt: '2026-11-28', posters: [poster] }

describe('libraryIndexSchema', () => {
  test('parses a valid index', () => {
    expect(libraryIndexSchema.parse(valid)).toEqual(valid)
  })

  test('rejects an index without posters', () => {
    expect(libraryIndexSchema.safeParse({ source: 'tmdb' }).success).toBe(false)
  })

  test('rejects an entry without a Poster image', () => {
    const { poster: _omitted, ...withoutPoster } = poster
    for (const entry of [withoutPoster, { ...poster, poster: null }, { ...poster, poster: '' }]) {
      expect(libraryIndexSchema.safeParse({ source: 'tmdb', posters: [entry] }).success).toBe(false)
    }
  })

  test('rejects an entry with only one title', () => {
    for (const title of [{ ru: 'Интерстеллар' }, { en: 'Interstellar' }, { ru: 'Интерстеллар', en: '' }]) {
      expect(libraryIndexSchema.safeParse({ source: 'tmdb', posters: [{ ...poster, title }] }).success).toBe(false)
    }
  })

  test('rejects a repeated id', () => {
    const index = { source: 'tmdb', posters: [poster, { ...poster, title: { ru: 'Другой', en: 'Other' } }] }
    expect(libraryIndexSchema.safeParse(index).success).toBe(false)
  })

  test('rejects a malformed color', () => {
    for (const color of ['red', '#fff', '7a2e1f', '#gggggg']) {
      const index = { source: 'tmdb', posters: [{ ...poster, color }] }
      expect(libraryIndexSchema.safeParse(index).success).toBe(false)
    }
  })
})

describe('loadLibrary', () => {
  const respond = (body: unknown, ok = true) =>
    (() =>
      Promise.resolve({ ok, status: ok ? 200 : 404, json: () => Promise.resolve(body) })) as unknown as typeof fetch

  test('returns the Library for a valid index', async () => {
    const result = await loadLibrary('/x.json', respond(valid))
    expect(result).toEqual({ ok: true, library: valid })
  })

  test('reports a missing index', async () => {
    expect((await loadLibrary('/x.json', respond({}, false))).ok).toBe(false)
  })

  test('reports a malformed index', async () => {
    expect((await loadLibrary('/x.json', respond({ posters: 1 }))).ok).toBe(false)
  })

  test('reports a network failure', async () => {
    const failing = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch
    expect((await loadLibrary('/x.json', failing)).ok).toBe(false)
  })
})
