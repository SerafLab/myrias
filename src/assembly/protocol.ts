/** Messages between the assembly client and its Worker. */
export type WorkerRequest =
  /** Sent once: Poster colors "#rrggbb" in Library order. */
  | { type: 'init'; colors: string[] }
  /** Cell colors, sRGB 0..1, r/g/b interleaved (transferred). */
  | { type: 'assemble'; id: number; cellColors: Float32Array }

/** Poster index (position in the Library) for every Cell (transferred). */
export interface WorkerResponse {
  id: number
  assignment: Int32Array
}
