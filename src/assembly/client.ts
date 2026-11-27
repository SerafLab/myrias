import type { WorkerRequest, WorkerResponse } from './protocol.ts'

/** The part of `Worker` the client uses; tests substitute a fake. */
export interface WorkerLike {
  postMessage(message: WorkerRequest, transfer: Transferable[]): void
  addEventListener(type: 'message', listener: (event: MessageEvent<WorkerResponse>) => void): void
  terminate(): void
}

export interface AssemblyClient {
  /**
   * Assembles the Mosaic for these Cell colors. Resolves with the Poster index per Cell, or with
   * null when a newer request superseded this one (its answer must not be applied).
   */
  assemble(cellColors: Float32Array): Promise<Int32Array | null>
  dispose(): void
}

export function createAssemblyClient(worker: WorkerLike, posterColors: string[]): AssemblyClient {
  let latest = 0
  const pending = new Map<number, (assignment: Int32Array | null) => void>()

  worker.addEventListener('message', (event) => {
    const { id, assignment } = event.data
    pending.get(id)?.(id === latest ? assignment : null)
    pending.delete(id)
  })
  worker.postMessage({ type: 'init', colors: posterColors }, [])

  return {
    assemble(cellColors) {
      const id = ++latest
      for (const [oldId, resolve] of pending) {
        resolve(null)
        pending.delete(oldId)
      }
      return new Promise((resolve) => {
        pending.set(id, resolve)
        // Copy, so the caller keeps its array: the copy's buffer is transferred.
        const copy = cellColors.slice()
        worker.postMessage({ type: 'assemble', id, cellColors: copy }, [copy.buffer])
      })
    },
    dispose() {
      for (const resolve of pending.values()) resolve(null)
      pending.clear()
      worker.terminate()
    },
  }
}

export function createAssemblyWorker(): WorkerLike {
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
}
