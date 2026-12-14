// Renders public/og.png from scripts/og-image.svg. Run once after changing the SVG: node scripts/og-image.ts
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

await sharp(path('./og-image.svg')).png().toFile(path('../public/og.png'))
