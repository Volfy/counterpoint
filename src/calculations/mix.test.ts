import { describe, expect, test } from 'vitest'
import { calculateMix } from './mix.ts'

describe('known drinks', () => {
  test('Negroni with 25 ml melted ice is 115 ml at about 21.7%', () => {
    const mix = calculateMix([
      { volumeMl: 30, abvPercent: 43.1 }, // gin
      { volumeMl: 30, abvPercent: 25 }, // Campari
      { volumeMl: 30, abvPercent: 15 }, // sweet vermouth
      { volumeMl: 25, abvPercent: 0 }, // melted ice
    ])
    expect(mix.volumeMl).toBeCloseTo(115)
    expect(mix.abvPercent).toBeCloseTo(21.7, 1)
  })

  test('60 ml rum plus 5 ml homemade amaro contains 25.3 ml alcohol', () => {
    const mix = calculateMix([
      { volumeMl: 60, abvPercent: 40 },
      { volumeMl: 5, abvPercent: 26 },
    ])
    expect(mix.alcoholMl).toBeCloseTo(25.3)
  })

  test('sour with 50 ml melted ice is 155 ml at about 15.5%', () => {
    const mix = calculateMix([
      { volumeMl: 60, abvPercent: 40 }, // spirit
      { volumeMl: 22.5, abvPercent: 0 }, // lemon
      { volumeMl: 22.5, abvPercent: 0 }, // syrup
      { volumeMl: 50, abvPercent: 0 }, // melted ice
    ])
    expect(mix.volumeMl).toBeCloseTo(155)
    expect(mix.abvPercent).toBeCloseTo(15.5, 1)
  })

  test('30 ml of a 25% liqueur contains 7.5 ml alcohol', () => {
    const mix = calculateMix([{ volumeMl: 30, abvPercent: 25 }])
    expect(mix.alcoholMl).toBeCloseTo(7.5)
  })
})

describe('unknown ABV', () => {
  const known = { volumeMl: 60, abvPercent: 40 }
  const unknown = { volumeMl: 20, abvPercent: null }

  test.each([
    ['first', [unknown, known]],
    ['last', [known, unknown]],
  ])('makes the drink unknown but keeps its volume when listed %s', (_, liquids) => {
    expect(calculateMix(liquids)).toEqual({
      volumeMl: 80,
      alcoholMl: null,
      abvPercent: null,
    })
  })

  test('does not matter for a 0 ml amount', () => {
    const mix = calculateMix([known, { volumeMl: 0, abvPercent: null }])
    expect(mix.volumeMl).toBe(60)
    expect(mix.alcoholMl).toBeCloseTo(24)
    expect(mix.abvPercent).toBeCloseTo(40)
  })
})

describe('unknown amount', () => {
  test('makes the volume and strength unknown', () => {
    expect(
      calculateMix([
        { volumeMl: 30, abvPercent: 43.1 },
        { volumeMl: null, abvPercent: 40 },
      ]),
    ).toEqual({ volumeMl: null, alcoholMl: null, abvPercent: null })
  })

  test('of a 0% liquid leaves the alcohol known', () => {
    const mix = calculateMix([
      { volumeMl: 30, abvPercent: 40 },
      { volumeMl: null, abvPercent: 0 },
    ])
    expect(mix).toEqual({ volumeMl: null, alcoholMl: 12, abvPercent: null })
  })
})

describe('no alcohol or no liquid', () => {
  test('a drink without alcohol is 0%, not unknown', () => {
    expect(calculateMix([{ volumeMl: 100, abvPercent: 0 }])).toEqual({
      volumeMl: 100,
      alcoholMl: 0,
      abvPercent: 0,
    })
  })

  test.each([
    ['an empty recipe', []],
    ['a recipe with only 0 ml amounts', [{ volumeMl: 0, abvPercent: 40 }]],
  ])('%s has no ABV', (_, liquids) => {
    expect(calculateMix(liquids)).toEqual({
      volumeMl: 0,
      alcoholMl: 0,
      abvPercent: null,
    })
  })
})

test('100% ABV is allowed', () => {
  expect(calculateMix([{ volumeMl: 30, abvPercent: 100 }]).abvPercent).toBeCloseTo(100)
})

describe('impossible values are rejected', () => {
  test.each([-1, NaN, Infinity])('volume %s', (volumeMl) => {
    expect(() => calculateMix([{ volumeMl, abvPercent: 40 }])).toThrow(RangeError)
  })

  test.each([-1, 100.1, NaN, Infinity])('ABV %s', (abvPercent) => {
    expect(() => calculateMix([{ volumeMl: 30, abvPercent }])).toThrow(RangeError)
  })

  test('even when the amount is 0 ml', () => {
    expect(() => calculateMix([{ volumeMl: 0, abvPercent: 101 }])).toThrow(RangeError)
  })

  test('even after a liquid with unknown ABV', () => {
    expect(() =>
      calculateMix([
        { volumeMl: 30, abvPercent: null },
        { volumeMl: 30, abvPercent: 101 },
      ]),
    ).toThrow(RangeError)
  })
})
