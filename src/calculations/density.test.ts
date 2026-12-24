import { expect, test } from 'vitest'
import { densityOf } from './density.ts'
import { calculateMix } from './mix.ts'

// kg/m³ at 20 °C, from the OIV's table (OIV-MA-AS312-02).
test.each([
  [0, 998.2],
  [5, 991.06],
  [10, 984.71],
  [15, 978.97],
  [20, 973.56],
  [25, 968.1],
  [30, 962.21],
  [31, 960.95],
])('%s%% ABV matches the OIV table', (abv, density) => {
  expect(Math.abs((densityOf(abv, 0, 0)! * 1000) / density - 1)).toBeLessThan(0.0002)
})

// Lange's table, converted from % by weight. These fall between our steps.
test.each([
  [36.14, 0.954],
  [46.31, 0.9372],
  [51.67, 0.92685],
  [64.85, 0.89803],
  [79.58, 0.86047],
  [93.99, 0.81529],
  [98.12, 0.79846],
])('%s%% ABV is within 0.12%% of Lange', (abv, density) => {
  expect(Math.abs(densityOf(abv, 0, 0)! / density - 1)).toBeLessThan(0.0012)
})

// Sugar in g/L, and the USDA's specific gravity times the density of water.
test.each([
  ['1:1', 615, 1.23202 * 0.9982],
  ['2:1', 885, 1.32945 * 0.9982],
])('%s syrup is within 1%% of the USDA table', (_, sugar, density) => {
  expect(Math.abs(densityOf(0, sugar, 0)! / density - 1)).toBeLessThan(0.01)
})

// % citric acid by weight and g/ml at 20 °C, from Engineering ToolBox.
test.each([
  [5, 1.0189],
  [10, 1.0402],
  [20, 1.0858],
  [30, 1.1346],
])('%s%% citric acid matches the table', (percent, density) => {
  expect(Math.abs(densityOf(0, 0, percent * density * 10)! / density - 1)).toBeLessThan(0.001)
})

test('weighing the finished drink gives the volume of its parts', () => {
  // 316.4 ml of 40% spirit and 130 g of sugar.
  const mix = calculateMix([
    { volumeMl: 316.4, abvPercent: 40, sugarGPerL: 0, acidGPerL: 0 },
    { sugarG: 130 },
  ])
  const weight = 316.4 * densityOf(40, 0, 0)! + 130
  expect(weight / densityOf(mix.abvPercent!, mix.sugarGPerL!, 0)!).toBeCloseTo(mix.volumeMl!)
})

test('100% ABV without sugar is pure alcohol', () => {
  expect(densityOf(100, 0, 0)).toBe(0.7893)
})

test.each([
  [95, 250, 0],
  [100, 1, 0],
  [40, 1600, 0],
  [95, 0, 250],
  [0, 900, 900],
])('no liquid has %s%% ABV, %s g/L sugar and %s g/L acid', (abv, sugar, acid) => {
  expect(densityOf(abv, sugar, acid)).toBeNull()
})
