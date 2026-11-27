import { describe, expect, test } from 'vitest'
import { createAssemblyClient, type WorkerLike } from './client.ts'
import type { WorkerRequest, WorkerResponse } from './protocol.ts'

function fakeWorker() {
  const sent: WorkerRequest[] = []
  let listener: (event: MessageEvent<WorkerResponse>) => void = () => {}
  const worker: WorkerLike = {
    postMessage: (message) => void sent.push(message),
    addEventListener: (_type, l) => void (listener = l),
    terminate: () => {},
  }
  const reply = (id: number, value: number) =>
    listener({ data: { id, assignment: Int32Array.of(value) } } as MessageEvent<WorkerResponse>)
  return { worker, sent, reply }
}

describe('createAssemblyClient', () => {
  test('sends the Poster colors once, then only requests', () => {
    const { worker, sent } = fakeWorker()
    const client = createAssemblyClient(worker, ['#000000'])
    void client.assemble(new Float32Array(3))
    expect(sent.map((m) => m.type)).toEqual(['init', 'assemble'])
  })

  test('applies only the answer to the last request', async () => {
    const { worker, reply } = fakeWorker()
    const client = createAssemblyClient(worker, ['#000000'])
    const first = client.assemble(new Float32Array(3))
    const second = client.assemble(new Float32Array(3))
    reply(2, 22)
    reply(1, 11) // late answer to the superseded request
    expect(await first).toBeNull()
    expect([...(await second)!]).toEqual([22])
  })

  test('does not corrupt the caller array', () => {
    const { worker, sent } = fakeWorker()
    const client = createAssemblyClient(worker, [])
    const colors = Float32Array.of(1, 2, 3)
    void client.assemble(colors)
    expect([...colors]).toEqual([1, 2, 3])
    expect(sent[1]).toMatchObject({ type: 'assemble', id: 1 })
  })
})
