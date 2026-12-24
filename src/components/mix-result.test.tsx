import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { calculateMix, type Liquid } from '@/calculations/mix'
import { MixResult } from './mix-result.tsx'

/** The displayed values, in order: strength, volume, alcohol. */
function shownValues(liquids: Liquid[]) {
  const html = renderToString(<MixResult mix={calculateMix(liquids)} />)
  return [...html.matchAll(/<dd[^>]*>(.*?)<\/dd>/g)].map((match) => match[1])
}

test('an unknown ABV shows strength and alcohol as Unknown, but keeps the volume', () => {
  expect(
    shownValues([
      { volumeMl: 60, abvPercent: 40 },
      { volumeMl: 20, abvPercent: null },
    ]),
  ).toEqual(['Unknown', '80.0 ml', 'Unknown'])
})

test('a drink without alcohol shows 0%, not Unknown', () => {
  expect(shownValues([{ volumeMl: 100, abvPercent: 0 }])).toEqual([
    '0.0%',
    '100.0 ml',
    '0.0 ml',
  ])
})
