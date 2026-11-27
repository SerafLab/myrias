import { libraryIndexSchema, type LibraryIndex } from './schema.ts'

export type LibraryResult = { ok: true; library: LibraryIndex } | { ok: false; error: string }

export function libraryUrl(): string {
  return `${import.meta.env.BASE_URL}library/index.json`
}

export async function loadLibrary(
  url: string = libraryUrl(),
  fetchFn: typeof fetch = fetch,
): Promise<LibraryResult> {
  try {
    const response = await fetchFn(url)
    if (!response.ok) return { ok: false, error: `HTTP ${response.status}` }
    const parsed = libraryIndexSchema.safeParse(await response.json())
    if (!parsed.success) return { ok: false, error: parsed.error.message }
    return { ok: true, library: parsed.data }
  } catch (error) {
    return { ok: false, error: String(error) }
  }
}
