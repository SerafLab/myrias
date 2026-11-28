import { describe, expect, test } from 'vitest'
import { createAssemblyClient, type WorkerLike } from './client.ts'
import type { WorkerRequest, WorkerResponse } from './protocol.ts'

function fakeWorker() {
  const sent: WorkerRequest[] = []
  const listeners: { message?: (event: MessageEvent<WorkerResponse>) => void; error?: (event: Event) => void } = {}
  const worker = {
    postMessage: (message: WorkerRequest) => void sent.push(message),
    addEventListener: (type: 'message' | 'error', listener: never) => void (listeners[type] = listener),
    terminate: () => {},
  } as WorkerLike
  const reply = (value: number) =>
    listeners.message!({ data: { assignment: Int32Array.of(value) } } as MessageEvent<WorkerResponse>)
  const fail = () => listeners.error!(new Event('error'))
  const assembleRequests = () => sent.filter((m) => m.type === 'assemble')
  return { worker, sent, reply, fail, assembleRequests }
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
    reply(11) // answer to the superseded first request
    reply(22)
    expect(await first).toBeNull()
    expect([...(await second)!]).toEqual([22])
  })

  test('keeps at most one request waiting, so stale ones are never assembled', async () => {
    const { worker, reply, assembleRequests } = fakeWorker()
    const client = createAssemblyClient(worker, ['#000000'])
    const results = [1, 2, 3, 4].map((v) => client.assemble(Float32Array.of(v)))
    expect(assembleRequests()).toHaveLength(1)
    reply(10)
    expect(assembleRequests()).toHaveLength(2)
    expect([...(assembleRequests()[1] as { cellColors: Float32Array }).cellColors]).toEqual([4])
    reply(40)
    expect(await Promise.all(results.slice(0, 3))).toEqual([null, null, null])
    expect([...(await results[3]!)!]).toEqual([40])
  })

  test('rejects pending requests when the Worker fails', async () => {
    const { worker, fail } = fakeWorker()
    const client = createAssemblyClient(worker, ['#000000'])
    const first = client.assemble(new Float32Array(3))
    const second = client.assemble(new Float32Array(3))
    fail()
    await expect(first).rejects.toThrow()
    await expect(second).rejects.toThrow()
  })

  test('rejects later requests when the Worker failed before any request', async () => {
    const { worker, fail, assembleRequests } = fakeWorker()
    const client = createAssemblyClient(worker, ['#000000'])
    fail()
    await expect(client.assemble(new Float32Array(3))).rejects.toThrow()
    expect(assembleRequests()).toHaveLength(0)
  })

  test('does not corrupt the caller array', () => {
    const { worker, sent } = fakeWorker()
    const client = createAssemblyClient(worker, [])
    const colors = Float32Array.of(1, 2, 3)
    void client.assemble(colors)
    expect([...colors]).toEqual([1, 2, 3])
    expect(sent[1]).toMatchObject({ type: 'assemble' })
  })
})
