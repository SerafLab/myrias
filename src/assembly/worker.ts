import { assignPosters, hexToOklab, rgbToOklab } from './match.ts'
import type { WorkerRequest, WorkerResponse } from './protocol.ts'

let posterLab: Float32Array = new Float32Array(0)

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const message = event.data
  if (message.type === 'init') {
    posterLab = hexToOklab(message.colors)
    return
  }
  const assignment = assignPosters(posterLab, rgbToOklab(message.cellColors))
  const response: WorkerResponse = { id: message.id, assignment }
  self.postMessage(response, { transfer: [assignment.buffer] })
})
