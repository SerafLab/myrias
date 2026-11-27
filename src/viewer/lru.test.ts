import { describe, expect, test } from 'vitest'
import { Lru } from './lru.ts'

describe('Lru', () => {
  test('evicts the least recently used value and releases it', () => {
    const evicted: string[] = []
    const lru = new Lru<string>(2, (v) => evicted.push(v))
    lru.set(1, 'a')
    lru.set(2, 'b')
    lru.get(1)
    lru.set(3, 'c')
    expect(evicted).toEqual(['b'])
    expect(lru.size).toBe(2)
    expect(lru.get(2)).toBeUndefined()
  })

  test('shrinking the capacity and trimming evicts the oldest', () => {
    const evicted: string[] = []
    const lru = new Lru<string>(3, (v) => evicted.push(v))
    lru.set(1, 'a')
    lru.set(2, 'b')
    lru.set(3, 'c')
    lru.capacity = 1
    lru.trim()
    expect(evicted).toEqual(['a', 'b'])
  })

  test('clear releases everything', () => {
    const evicted: string[] = []
    const lru = new Lru<string>(5, (v) => evicted.push(v))
    lru.set(1, 'a')
    lru.set(2, 'b')
    lru.clear()
    expect(evicted).toEqual(['a', 'b'])
    expect(lru.size).toBe(0)
  })
})
