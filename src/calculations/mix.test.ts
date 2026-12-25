import { describe, expect, test } from 'vitest'
import { calculateMix, type Liquid } from './mix.ts'

/** Sugar and acid are 0 unless given. */
const mixOf = (liquids: Partial<Liquid>[]) =>
  calculateMix(
    liquids.map((liquid) => ({
      volumeMl: 0,
      abvPercent: 0,
      sugarGPerL: 0,
      acidGPerL: 0,
      ...liquid,
    })),
  )

describe('known drinks', () => {
  test('Negroni with 25 ml melted ice is 115 ml at about 21.7%', () => {
    const mix = mixOf([
      { volumeMl: 30, abvPercent: 43.1 }, // gin
      { volumeMl: 30, abvPercent: 25 }, // Campari
      { volumeMl: 30, abvPercent: 15 }, // sweet vermouth
      { volumeMl: 25, abvPercent: 0 }, // melted ice
    ])
    expect(mix.volumeMl).toBeCloseTo(115)
    expect(mix.abvPercent).toBeCloseTo(21.7, 1)
  })

  test('60 ml rum plus 5 ml homemade amaro contains 25.3 ml alcohol', () => {
    const mix = mixOf([
      { volumeMl: 60, abvPercent: 40 },
      { volumeMl: 5, abvPercent: 26 },
    ])
    expect(mix.alcoholMl).toBeCloseTo(25.3)
  })

  test('sour with 50 ml melted ice is 155 ml at about 15.5%', () => {
    const mix = mixOf([
      { volumeMl: 60, abvPercent: 40 }, // spirit
      { volumeMl: 22.5, abvPercent: 0 }, // lemon
      { volumeMl: 22.5, abvPercent: 0 }, // syrup
      { volumeMl: 50, abvPercent: 0 }, // melted ice
    ])
    expect(mix.volumeMl).toBeCloseTo(155)
    expect(mix.abvPercent).toBeCloseTo(15.5, 1)
  })

  test('30 ml of a 25% liqueur contains 7.5 ml alcohol', () => {
    const mix = mixOf([{ volumeMl: 30, abvPercent: 25 }])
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
    expect(mixOf(liquids)).toMatchObject({
      volumeMl: 80,
      alcoholMl: null,
      abvPercent: null,
    })
  })

  test('does not matter for a 0 ml amount', () => {
    const mix = mixOf([known, { volumeMl: 0, abvPercent: null }])
    expect(mix.volumeMl).toBe(60)
    expect(mix.alcoholMl).toBeCloseTo(24)
    expect(mix.abvPercent).toBeCloseTo(40)
  })
})

describe('unknown amount', () => {
  test('makes the volume and strength unknown', () => {
    expect(
      mixOf([
        { volumeMl: 30, abvPercent: 43.1 },
        { volumeMl: null, abvPercent: 40 },
      ]),
    ).toMatchObject({ volumeMl: null, alcoholMl: null, abvPercent: null })
  })

  test('of a 0% liquid leaves the alcohol known', () => {
    const mix = mixOf([
      { volumeMl: 30, abvPercent: 40 },
      { volumeMl: null, abvPercent: 0 },
    ])
    expect(mix).toMatchObject({ volumeMl: null, alcoholMl: 12, abvPercent: null })
  })
})

describe('no alcohol or no liquid', () => {
  test('a drink without alcohol is 0%, not unknown', () => {
    expect(mixOf([{ volumeMl: 100, abvPercent: 0 }])).toMatchObject({
      volumeMl: 100,
      alcoholMl: 0,
      abvPercent: 0,
    })
  })

  test.each([
    ['an empty recipe', []],
    ['a recipe with only 0 ml amounts', [{ volumeMl: 0, abvPercent: 40 }]],
  ])('%s has no ABV', (_, liquids) => {
    expect(mixOf(liquids)).toMatchObject({
      volumeMl: 0,
      alcoholMl: 0,
      abvPercent: null,
    })
  })
})

test('100% ABV is allowed', () => {
  expect(mixOf([{ volumeMl: 30, abvPercent: 100 }]).abvPercent).toBeCloseTo(100)
})

describe('impossible values are rejected', () => {
  test.each([-1, NaN, Infinity])('volume %s', (volumeMl) => {
    expect(() => mixOf([{ volumeMl, abvPercent: 40 }])).toThrow(RangeError)
  })

  test.each([-1, 100.1, NaN, Infinity])('ABV %s', (abvPercent) => {
    expect(() => mixOf([{ volumeMl: 30, abvPercent }])).toThrow(RangeError)
  })

  test('even when the amount is 0 ml', () => {
    expect(() => mixOf([{ volumeMl: 0, abvPercent: 101 }])).toThrow(RangeError)
  })

  test('even after a liquid with unknown ABV', () => {
    expect(() =>
      mixOf([
        { volumeMl: 30, abvPercent: null },
        { volumeMl: 30, abvPercent: 101 },
      ]),
    ).toThrow(RangeError)
  })
})

describe('sugar and acid', () => {
  const gin = { volumeMl: 60, abvPercent: 40 }
  const lemon = { volumeMl: 22.5, sugarGPerL: 25, acidGPerL: 48 }
  const syrup = { volumeMl: 22.5, sugarGPerL: 615 }
  const ice = { volumeMl: 50 }

  test('a gin sour has 14.4 g sugar and 1.08 g acid in 155 ml', () => {
    const mix = mixOf([gin, lemon, syrup, ice])
    expect(mix.sugarG).toBeCloseTo(14.4)
    expect(mix.sugarGPerL).toBeCloseTo(92.9, 1)
    expect(mix.acidG).toBeCloseTo(1.08)
    expect(mix.acidGPerL).toBeCloseTo(6.97)
    // Sugar in a syrup is already part of its volume.
    expect(mix.volumeMl).toBeCloseTo(155)
    expect(mix.abvPercent).toBeCloseTo(15.5, 1)
  })

  test('water dilutes them without changing the totals', () => {
    const mix = mixOf([{ ...lemon, volumeMl: 100 }, { volumeMl: 100 }])
    expect(mix).toMatchObject({ sugarG: 2.5, sugarGPerL: 12.5, acidG: 4.8, acidGPerL: 24 })
  })

  test('unknown sugar leaves the strength and acid known', () => {
    expect(mixOf([{ ...gin, sugarGPerL: null }, { ...lemon, volumeMl: 60 }])).toMatchObject({
      abvPercent: 20,
      sugarG: null,
      sugarGPerL: null,
      acidGPerL: 24,
    })
  })

  test('unknown acid leaves the strength and sugar known', () => {
    expect(mixOf([{ ...gin, acidGPerL: null }, { ...lemon, volumeMl: 60 }])).toMatchObject({
      abvPercent: 20,
      sugarGPerL: 12.5,
      acidG: null,
      acidGPerL: null,
    })
  })

  test('unknown values do not matter for a 0 ml amount', () => {
    const none = { volumeMl: 0, sugarGPerL: null, acidGPerL: null }
    expect(mixOf([none, { volumeMl: 100 }])).toMatchObject({ sugarGPerL: 0, acidGPerL: 0 })
  })

  test('an unknown amount of a liquid without sugar keeps the grams known', () => {
    const mix = mixOf([{ ...syrup, volumeMl: 100 }, { volumeMl: null }])
    expect(mix).toMatchObject({ sugarG: 61.5, sugarGPerL: null })
  })

  test('have no concentration when there is no liquid', () => {
    expect(mixOf([])).toMatchObject({ sugarG: 0, sugarGPerL: null, acidG: 0, acidGPerL: null })
  })

  test.each([-1, 1601, NaN, Infinity])('%s g/L is rejected', (value) => {
    expect(() => mixOf([{ volumeMl: 30, sugarGPerL: value }])).toThrow(RangeError)
    expect(() => mixOf([{ volumeMl: 30, acidGPerL: value }])).toThrow(RangeError)
  })
})

describe('dry sugar', () => {
  const water = { volumeMl: 100, abvPercent: 0, sugarGPerL: 0, acidGPerL: 0 }

  test('100 g in 100 ml water gives 162 ml at 617 g/L', () => {
    const mix = calculateMix([water, { sugarG: 100 }])
    expect(mix.volumeMl).toBeCloseTo(162)
    expect(mix.sugarG).toBe(100)
    expect(mix.sugarGPerL).toBeCloseTo(617, 0)
    expect(mix).toMatchObject({ alcoholMl: 0, abvPercent: 0, acidG: 0, acidGPerL: 0 })
  })

  // Grams of sugar in 100 g, and the density in g/ml: USDA specific gravity times water at 20 °C.
  test.each([
    [10, 1.04003 * 0.9982],
    [50, 1.23202 * 0.9982],
    [65, 1.31905 * 0.9982],
  ])('is within 1%% of the USDA table at %s%% sugar', (sugarG, density) => {
    const mix = calculateMix([{ ...water, volumeMl: (100 - sugarG) / 0.9982 }, { sugarG }])
    expect(Math.abs(mix.volumeMl! / (100 / density) - 1)).toBeLessThan(0.01)
  })

  test('the inaugural amaro is about 567 ml, 26% and 176 g/L', () => {
    const mix = calculateMix([
      { ...water, volumeMl: 155, abvPercent: 95 },
      { ...water, volumeMl: 350 },
      { sugarG: 100 },
    ])
    expect(mix.volumeMl).toBeCloseTo(567)
    expect(mix.abvPercent).toBeCloseTo(26, 1)
    expect(mix.sugarGPerL).toBeCloseTo(176, 0)
  })

  test('an unknown amount leaves the alcohol and acid known', () => {
    expect(calculateMix([{ ...water, abvPercent: 40, acidGPerL: 5 }, { sugarG: null }])).toEqual({
      volumeMl: null,
      alcoholMl: 40,
      sugarG: null,
      acidG: 0.5,
      abvPercent: null,
      sugarGPerL: null,
      acidGPerL: null,
    })
  })

  test.each([-1, NaN, Infinity])('%s g is rejected', (sugarG) => {
    expect(() => calculateMix([{ sugarG }])).toThrow(RangeError)
  })
})

describe('dry acid', () => {
  const water = { abvPercent: 0, sugarGPerL: 0, acidGPerL: 0 }

  // The acid, its % by weight, and the density in g/ml from the sources in mix.ts.
  test.each([
    ['citric', 30, 1.1346, 0.9982],
    ['malic', 30, 0.99705 + 0.0038044 * 30 + 1.5176e-5 * 30 ** 2, 0.99705],
    ['tartaric', 16.76, 1.0762, 0.997],
  ])('%s acid at %s%% (%s g/ml) is within 1%% of its source', (_, acidG, density, waterDensity) => {
    const mix = calculateMix([{ ...water, volumeMl: (100 - acidG) / waterDensity }, { acidG }])
    expect(Math.abs(mix.volumeMl! / (100 / density) - 1)).toBeLessThan(0.01)
    expect(mix.acidG).toBe(acidG)
  })

  test('counts the water in a powder as volume, not acid', () => {
    expect(calculateMix([{ acidG: 10, waterG: 1 }])).toMatchObject({ volumeMl: 7, acidG: 10 })
  })

  test.each([-1, NaN, Infinity])('%s g is rejected', (acidG) => {
    expect(() => calculateMix([{ acidG }])).toThrow(RangeError)
  })
})
