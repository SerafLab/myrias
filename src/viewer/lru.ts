/** Least-recently-used cache; `onEvict` releases evicted values (e.g. destroys textures). */
export class Lru<V> {
  private readonly map = new Map<number, V>()

  capacity: number
  private readonly onEvict: (value: V) => void

  constructor(capacity: number, onEvict: (value: V) => void) {
    this.capacity = capacity
    this.onEvict = onEvict
  }

  get size(): number {
    return this.map.size
  }

  /** Returns the value and marks it as most recently used. */
  get(key: number): V | undefined {
    const value = this.map.get(key)
    if (value !== undefined) {
      this.map.delete(key)
      this.map.set(key, value)
    }
    return value
  }

  set(key: number, value: V): void {
    this.map.set(key, value)
    this.trim()
  }

  /** Evicts least recently used values until the size fits the capacity. */
  trim(): void {
    for (const [key, value] of this.map) {
      if (this.map.size <= this.capacity) break
      this.map.delete(key)
      this.onEvict(value)
    }
  }

  clear(): void {
    for (const value of this.map.values()) this.onEvict(value)
    this.map.clear()
  }
}
