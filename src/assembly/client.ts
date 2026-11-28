import type { WorkerRequest, WorkerResponse } from './protocol.ts'

/** The part of `Worker` the client uses; tests substitute a fake. */
export interface WorkerLike {
  postMessage(message: WorkerRequest, transfer: Transferable[]): void
  addEventListener(type: 'message', listener: (event: MessageEvent<WorkerResponse>) => void): void
  addEventListener(type: 'error', listener: (event: Event) => void): void
  terminate(): void
}

export interface AssemblyClient {
  /**
   * Assembles the Mosaic for these Cell colors. Resolves with the Poster index per Cell, or with
   * null when a newer request superseded this one (its answer must not be applied). Rejects when
   * the Worker fails.
   */
  assemble(cellColors: Float32Array): Promise<Int32Array | null>
  dispose(): void
}

interface Job {
  cellColors: Float32Array
  resolve: (assignment: Int32Array | null) => void
  reject: (error: Error) => void
}

/**
 * At most one request runs in the Worker and at most one waits. A newer request replaces the
 * waiting one, so fast typing never queues up stale assemblies behind the latest settings.
 */
export function createAssemblyClient(worker: WorkerLike, posterColors: string[]): AssemblyClient {
  let running: Job | null = null
  let waiting: Job | null = null

  const send = (job: Job) => {
    running = job
    // Copy, so the caller keeps its array: the copy's buffer is transferred.
    const copy = job.cellColors.slice()
    worker.postMessage({ type: 'assemble', cellColors: copy }, [copy.buffer])
  }

  worker.addEventListener('message', (event) => {
    const done = running
    running = null
    if (waiting) {
      done?.resolve(null)
      const next = waiting
      waiting = null
      send(next)
    } else {
      done?.resolve(event.data.assignment)
    }
  })
  // A failed Worker (e.g. its module did not load) never answers: fail now and every later request.
  let failure: Error | null = null
  worker.addEventListener('error', () => {
    failure = new Error('Assembly Worker failed')
    running?.reject(failure)
    waiting?.reject(failure)
    running = waiting = null
  })
  worker.postMessage({ type: 'init', colors: posterColors }, [])

  return {
    assemble(cellColors) {
      return new Promise((resolve, reject) => {
        if (failure) return reject(failure)
        const job = { cellColors, resolve, reject }
        if (!running) return send(job)
        waiting?.resolve(null)
        waiting = job
      })
    },
    dispose() {
      running?.resolve(null)
      waiting?.resolve(null)
      running = waiting = null
      worker.terminate()
    },
  }
}

export function createAssemblyWorker(): WorkerLike {
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
}
