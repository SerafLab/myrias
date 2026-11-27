import { describe, expect, test } from 'vitest'
import { loadLibrary } from './load.ts'
import { libraryIndexSchema } from './schema.ts'

const poster = { id: 1, title: 'The Silent Harbor', year: 1987, genres: ['drama'], poster: null, color: '#7a2e1f' }
const valid = { source: 'test', posters: [poster] }

describe('libraryIndexSchema', () => {
  test('parses a valid index', () => {
    expect(libraryIndexSchema.parse(valid)).toEqual(valid)
  })

  test('rejects an index without posters', () => {
    expect(libraryIndexSchema.safeParse({ source: 'test' }).success).toBe(false)
  })

  test('rejects a repeated id', () => {
    const index = { source: 'test', posters: [poster, { ...poster, title: 'Other' }] }
    expect(libraryIndexSchema.safeParse(index).success).toBe(false)
  })

  test('rejects a malformed color', () => {
    for (const color of ['red', '#fff', '7a2e1f', '#gggggg']) {
      const index = { source: 'test', posters: [{ ...poster, color }] }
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
