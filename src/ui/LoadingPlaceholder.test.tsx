import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { LoadingPlaceholder } from './LoadingPlaceholder.tsx'

test('the loading dots show four colors along the default background, red to blue', () => {
  const html = renderToStaticMarkup(<LoadingPlaceholder />)
  const colors = [...html.matchAll(/background:\s*(#[0-9a-f]{6})/g)].map((m) => m[1]!)
  expect(colors).toHaveLength(4)
  expect(new Set(colors).size).toBe(4)
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  expect(channel(colors[0]!, 1)).toBeGreaterThan(channel(colors[0]!, 5))
  expect(channel(colors[3]!, 5)).toBeGreaterThan(channel(colors[3]!, 1))
})
