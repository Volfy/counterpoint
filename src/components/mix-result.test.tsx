import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { calculateMix, type Liquid } from '@/calculations/mix'
import { MixResult } from './mix-result.tsx'

/** The displayed values, in order: strength, volume, alcohol, then sugar and acid with totals. */
function shownValues(liquids: Liquid[]) {
  const html = renderToString(<MixResult mix={calculateMix(liquids)} />)
  return [...html.matchAll(/<dd[^>]*>(.*?)<\/dd>/g)].map((m) => m[1].replaceAll('<!-- -->', ''))
}

const none = { sugarGPerL: 0, acidGPerL: 0 }
const noneShown = ['0.0 g/L', '0.0 g in total', '0.0 g/L', '0.0 g in total']

test('an unknown ABV shows strength and alcohol as Unknown, but keeps the volume', () => {
  expect(
    shownValues([
      { volumeMl: 60, abvPercent: 40, ...none },
      { volumeMl: 20, abvPercent: null, ...none },
    ]),
  ).toEqual(['Unknown', '80.0 ml', 'Unknown', ...noneShown])
})

test('a drink without alcohol shows 0%, not Unknown', () => {
  expect(shownValues([{ volumeMl: 100, abvPercent: 0, ...none }])).toEqual([
    '0.0%',
    '100.0 ml',
    '0.0 ml',
    ...noneShown,
  ])
})

test('sugar and acid show per litre and in total, or Unknown alone', () => {
  const lemon = { volumeMl: 50, abvPercent: 0, sugarGPerL: 25, acidGPerL: 8.7 }
  expect(shownValues([lemon]).slice(3)).toEqual(['25 g/L', '1.3 g in total', '8.7 g/L', '0.4 g in total'])
  expect(shownValues([{ ...lemon, sugarGPerL: null }]).slice(3)).toEqual([
    'Unknown',
    '8.7 g/L',
    '0.4 g in total',
  ])
})
