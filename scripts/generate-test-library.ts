import { mkdirSync, writeFileSync } from 'node:fs'
import { generateTestLibrary } from '../src/library/generate.ts'

const outDir = new URL('../public/library/', import.meta.url)
mkdirSync(outDir, { recursive: true })
writeFileSync(new URL('index.json', outDir), JSON.stringify(generateTestLibrary()))
console.log('Test Library written to public/library/index.json')
