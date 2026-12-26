import { describe, expect, test } from 'vitest'
import { calculateMix } from '@/calculations/mix'
import {
  canUseTypical,
  describeTypical,
  describeIssues,
  describeWeighedMl,
  questionFor,
  mixOf as mixOfRows,
  nudgeCount,
  describeSolutes,
  drinkReducer,
  emptyDrink,
  nudge,
  readRow,
  type DrinkAction,
  type Field,
} from './drink.ts'
import { parseEntry } from './entry.ts'

const gin = parseEntry('gin 30 40')!
const run = (...actions: DrinkAction[]) => actions.reduce(drinkReducer, emptyDrink)
const addGin: DrinkAction = { type: 'add', entries: [gin] }
const edit = (value: string, field: Field = 'amount'): DrinkAction => ({
  type: 'edit',
  id: 1,
  field,
  value,
})
const undo: DrinkAction = { type: 'undo' }

describe('renaming', () => {
  const start = (line: string): DrinkAction => ({ type: 'add', entries: [parseEntry(line)!] })
  const done: DrinkAction = { type: 'finishEditing' }

  test('and changing the name back leaves nothing to undo', () => {
    const { past } = run(start('fernet 30'), edit('Fernetx', 'name'), edit('Fernet', 'name'), done)
    expect(past).toHaveLength(1)
  })

  test('fills in an ABV that was never given', () => {
    expect(run(start('orange juce 30'), edit('Orange juice', 'name')).rows[0].abv).toBe('0')
  })

  test('leaves an ABV that was cleared on purpose', () => {
    const cleared = [start('elderflower syrup 30'), edit('', 'abv'), done]
    expect(run(...cleared, edit('St Germain syrup', 'name')).rows[0].abv).toBe('')
  })
})

describe('undo', () => {
  test('undoes typing in one value as a single step', () => {
    expect(run(addGin, edit('4'), edit('45'), undo).rows[0].amount).toBe('30')
  })

  test('undoes separate visits to the same value separately', () => {
    const drink = run(addGin, edit('45'), { type: 'finishEditing' }, edit('60'), undo)
    expect(drink.rows[0].amount).toBe('45')
  })

  test('undoes changes to different values separately', () => {
    const { rows } = run(addGin, edit('45'), edit('47', 'abv'), undo)
    expect(rows[0]).toMatchObject({ amount: '45', abv: '40' })
  })

  test('can undo again after typing continues in the same value', () => {
    expect(run(addGin, edit('45'), undo, edit('50'), undo).rows[0].amount).toBe('30')
  })

  test('brings back a removed liquid in its place', () => {
    const rum = { ...gin, name: 'Rum' }
    const { rows } = run({ type: 'add', entries: [gin, rum] }, { type: 'remove', id: 1 }, undo)
    expect(rows.map((row) => row.name)).toEqual(['Gin', 'Rum'])
  })

  test('skips a value that was changed and changed back', () => {
    const there = [addGin, edit('45'), edit('30')]
    expect(run(...there, undo).rows).toEqual([])
    expect(run(...there, { type: 'finishEditing' }, undo).rows).toEqual([])
  })

  test('brings back a cleared drink', () => {
    expect(run(addGin, { type: 'clear' }).rows).toEqual([])
    expect(run(addGin, { type: 'clear' }, undo).rows).toHaveLength(1)
  })

  test('does nothing when there is nothing to undo', () => {
    expect(run(undo)).toEqual(emptyDrink)
  })
})

describe('redo', () => {
  const redo: DrinkAction = { type: 'redo' }
  const amount = (...actions: DrinkAction[]) => run(addGin, ...actions).rows[0].amount
  const finish: DrinkAction = { type: 'finishEditing' }

  test('steps forward through everything undone, in order', () => {
    const undone = [edit('45'), finish, edit('60'), undo, undo]
    expect(amount(...undone)).toBe('30')
    expect(amount(...undone, redo)).toBe('45')
    expect(amount(...undone, finish, redo, redo)).toBe('60')
  })

  test('can be undone again', () => {
    expect(amount(edit('45'), undo, redo, undo)).toBe('30')
  })

  test.each<[string, DrinkAction]>([
    ['adding', addGin],
    ['editing', edit('50')],
    ['removing', { type: 'remove', id: 1 }],
    ['clearing', { type: 'clear' }],
  ])('%s clears what could be redone', (_, change) => {
    const changed = run(addGin, edit('45'), undo, change)
    expect(drinkReducer(changed, redo)).toEqual(changed)
  })
})

test('never reuses an id, so rows keep their identity after undo', () => {
  expect(run(addGin, undo, addGin).rows[0].id).toBe(2)
})

describe('an automatic 0%', () => {
  const addWater: DrinkAction = { type: 'add', entries: [parseEntry('water 60')!] }
  const abvAfter = (...actions: DrinkAction[]) => run(addWater, ...actions).rows[0].abv

  test('goes when the liquid is renamed to something else, and comes back', () => {
    expect(abvAfter(edit('Vodka', 'name'))).toBe('')
    expect(abvAfter(edit('Vodka', 'name'), edit('Lemon juice', 'name'))).toBe('0')
  })

  test('stays once typed by hand', () => {
    expect(abvAfter(edit('', 'abv'), edit('0', 'abv'), edit('Vodka', 'name'))).toBe('0')
  })
})

describe('reading a row', () => {
  const row = (amount: string, abv: string) => ({ ...gin, id: 1, amount, abv })

  test.each([
    ['30', '40', 30, 40],
    ['22,5', '43,1', 22.5, 43.1],
    ['30.', '40', 30, 40],
    ['0', '100', 0, 100],
    ['30', '', 30, null],
    ['', '40', null, 40],
  ])('"%s" ml at "%s"%% is %s ml at %s%%', (amount, abv, volumeMl, abvPercent) => {
    expect(readRow(row(amount, abv))).toEqual({
      ingredient: { volumeMl, abvPercent, sugarGPerL: 0, acidGPerL: 0 },
      amount: volumeMl,
      errors: {},
    })
  })

  test.each(['-5', 'lots', '9'.repeat(400)])('an amount of "%s" is unknown', (amount) => {
    const { ingredient, errors } = readRow(row(amount, '40'))
    expect(ingredient).toMatchObject({ volumeMl: null })
    expect(Object.keys(errors)).toEqual(['amount'])
  })

  test.each(['140', '-1', 'strong'])('an ABV of "%s" is unknown', (abv) => {
    const { ingredient, errors } = readRow(row('30', abv))
    expect(ingredient).toMatchObject({ abvPercent: null })
    expect(Object.keys(errors)).toEqual(['abv'])
  })

  test.each([
    ['30', '40', undefined],
    ['30', '', 'No ABV for Gin'],
    ['', '40', 'No amount for Gin'],
    ['', '', 'No amount or ABV for Gin'],
    ['0', '', undefined],
    ['30', '250', 'Check the ABV of Gin'],
    ['-1', '250', 'Check the amount and ABV of Gin'],
  ])('"%s" ml at "%s"%% has the issue: %s', (amount, abv, issue) => {
    expect(describeIssues([row(amount, abv)])).toEqual(issue ? [issue] : [])
  })

  test.each(['-1', '1601', 'sweet', '250g', '4.8%'])('sugar or acid of "%s" is unknown', (value) => {
    const { ingredient, errors } = readRow({ ...row('30', '40'), sugar: value, acid: value })
    expect(ingredient).toMatchObject({ sugarGPerL: null, acidGPerL: null })
    expect(errors).toEqual({
      sugar: 'Sugar must be from 0 to 1600 g/L',
      acid: 'Acid must be from 0 to 1600 g/L',
    })
    expect(describeIssues([{ ...row('30', ''), sugar: value, acid: value }])).toEqual([
      'Check the sugar and acid of Gin',
    ])
  })
})

test.each([
  ['43.1', 0.5, 100, '43.6'],
  ['22,5', 1, undefined, '23.5'],
  ['', 1, undefined, '1'],
  ['', -1, undefined, ''],
  ['0.5', -1, undefined, '0'],
  ['99.8', 0.5, 100, '100'],
  ['0.1', 0.2, undefined, '0.3'],
  ['lots', 1, undefined, 'lots'],
])('nudging "%s" by %s (max %s) gives "%s"', (text, change, max, result) => {
  expect(nudge(text, change, max)).toBe(result)
})

describe('missing sugar and acid', () => {
  const rows = (...lines: string[]) => lines.map((line, id) => ({ ...parseEntry(line)!, id }))

  test('share one line when the same liquids lack both', () => {
    expect(describeIssues(rows('gin 30 40', 'campari 30 25', 'rum 30 40'))).toEqual([
      'Sugar and acid missing for Campari, Rum',
    ])
  })

  test('are listed apart when they differ, after what stops the strength', () => {
    expect(describeIssues(rows('campari 30 25 sugar 250', 'rum 30'))).toEqual([
      'No ABV for Rum',
      'Sugar missing for Rum',
      'Acid missing for Campari, Rum',
    ])
  })

  test('do not matter for a 0 ml amount', () => {
    expect(describeIssues(rows('campari 0 25'))).toEqual([])
  })
})

describe('typical sugar and acid', () => {
  const add = (line: string): DrinkAction => ({ type: 'add', entries: [parseEntry(line)!] })
  const useTypical: DrinkAction = { type: 'useTypical', id: 1 }
  const after = (...actions: DrinkAction[]) => run(add('lemon juice 20'), ...actions).rows[0]

  test('follow the name', () => {
    expect(after()).toMatchObject({ sugar: '25', acid: '48' })
    expect(after(edit('Lemon cordial', 'name'))).toMatchObject({ sugar: '', acid: '' })
    expect(after(edit('Lemon cordial', 'name'), edit('1:1 syrup', 'name'))).toMatchObject({
      sugar: '615',
      acid: '0',
      sugarIsTypical: true,
    })
  })

  test('leave a typed value alone when the name changes', () => {
    expect(after(edit('55', 'acid'), edit('Lime juice', 'name'))).toMatchObject({
      sugar: '17',
      acid: '55',
    })
  })

  test('can be brought back, as one step to undo', () => {
    const changed = [edit('30', 'sugar'), edit('55', 'acid')]
    expect(canUseTypical(after())).toBe(false)
    expect(canUseTypical(after(...changed))).toBe(true)
    expect(after(...changed, useTypical)).toEqual(after())
    expect(after(...changed, useTypical, undo)).toMatchObject({ sugar: '30', acid: '55' })
  })

  test('include 0% for a liquid without alcohol, as one step to undo', () => {
    const syrup = [edit('25', 'abv'), edit('Simple syrup', 'name')]
    expect(after(...syrup)).toMatchObject({ abv: '25', sugar: '615' })
    expect(canUseTypical(after(...syrup))).toBe(true)
    expect(after(...syrup, useTypical)).toMatchObject({ abv: '0', sugar: '615', acid: '0' })
    expect(after(...syrup, useTypical, undo).abv).toBe('25')
  })

  test('leave the ABV of a spirit alone', () => {
    const gin = run(add('gin 30 47 sugar 2'), useTypical).rows[0]
    expect(gin).toMatchObject({ abv: '47', sugar: '0' })
    expect(canUseTypical(gin)).toBe(false)
  })

  test('are not offered when none are known', () => {
    expect(canUseTypical(run(add('campari 30 25 sugar 250')).rows[0])).toBe(false)
  })
})

test.each([
  ['gin 30', 'No sugar or acid'],
  ['campari 30', 'Add sugar, acid'],
  ['campari 30 sugar 250', 'Sugar 250 · Acid ?'],
  ['brandy 30g 40', 'Needs sugar'],
  ['brandy 30g 40 acid 1', 'Needs sugar · Acid 1'],
  ['lemon juice 30', 'Sugar 25 · Acid 48'],
])('the list sums up "%s" as "%s"', (line, summary) => {
  expect(describeSolutes({ ...parseEntry(line)!, id: 1 })).toBe(summary)
})

test.each([
  ['lemon juice 30', 'typical'],
  ['lemon juice 30 acid 55', 'sugar typical'],
  ['lemon juice 30 sugar 20', 'acid typical'],
  ['lemon juice 30 sugar 20 acid 55', ''],
  ['gin 30', ''],
  ['campari 30', ''],
])('"%s" is marked as "%s"', (line, mark) => {
  expect(describeTypical({ ...parseEntry(line)!, id: 1 })).toBe(mark)
})

describe('dry sugar', () => {
  const row = (line: string) => ({ ...parseEntry(line)!, id: 1 })

  test('needs only an amount', () => {
    expect(readRow(row('sugar 100g'))).toEqual({ ingredient: { sugarG: 100 }, amount: 100, errors: {} })
    expect(describeIssues([row('sugar 100g')])).toEqual([])
    expect(describeIssues([row('sugar')])).toEqual(['No amount for Sugar'])
    expect(describeIssues([row('sugar -5g')])).toEqual(['Check the amount of Sugar'])
  })

  test('becomes a weighed liquid once renamed', () => {
    const add: DrinkAction = { type: 'add', entries: [parseEntry('sugar 100g')!] }
    const renamed = (name: string) => readRow(run(add, edit(name, 'name')).rows[0])
    expect(renamed('Rum')).toMatchObject({ ingredient: { volumeMl: null }, amount: 100, errors: {} })
    expect(renamed('Honey').ingredient).toMatchObject({ abvPercent: 0, sugarGPerL: 1175 })
    expect(renamed('Malic acid').ingredient).toEqual({ acidG: 100, waterG: 0 })
  })

  test('does not keep what it has no use for', () => {
    const add: DrinkAction = { type: 'add', entries: [parseEntry('sugar 100g 40 acid 5')!] }
    expect(run(add, edit('Gin', 'name')).rows[0]).toMatchObject({ abv: '', acid: '0' })
  })

  test('says what an amount should look like when it is not a number', () => {
    expect(readRow({ ...row('sugar 100g'), amount: '1.5k' }).errors.amount).toBe(
      'Amount must be a number, such as 30, 100g or 2 dashes',
    )
  })

  test('can switch unit, as one step to undo', () => {
    const add: DrinkAction = { type: 'add', entries: [parseEntry('vanilla sugar 20')!] }
    const setUnit: DrinkAction = { type: 'setUnit', id: 1, unit: 'g' }
    expect(run(add).rows[0].unit).toBe('ml')
    expect(run(add, setUnit).rows[0]).toMatchObject({ amount: '20', unit: 'g' })
    expect(run(add, setUnit, undo).rows[0].unit).toBe('ml')
  })

  test.each([
    ['30ml', { amount: '30', unit: 'ml' }],
    ['250 G', { amount: '250', unit: 'g' }],
    ['250', { amount: '250', unit: 'g' }],
    ['1.5kg', { amount: '1500', unit: 'g' }],
    ['20 grams', { amount: '20', unit: 'g' }],
    ['g', { amount: 'g', unit: 'g' }],
  ])('typing "%s" as its amount gives %o', (typed, expected) => {
    const add: DrinkAction = { type: 'add', entries: [parseEntry('sugar 100g')!] }
    expect(run(add, edit(typed)).rows[0]).toMatchObject(expected)
  })
})

describe('a weighed liquid', () => {
  const row = (line: string) => ({ ...parseEntry(line)!, id: 1 })
  const mixOf = (...lines: string[]) =>
    calculateMix(lines.map((line) => readRow(row(line)).ingredient))

  test('makes the Calypso of about 600 ml, 21% and 217 g/L', () => {
    const mix = mixOf('brandy 300g 40 sugar 0', 'water 200g', 'sugar 130g')
    expect(mix.volumeMl).toBeCloseTo(597.4, 1)
    expect(mix.abvPercent).toBeCloseTo(21.2, 1)
    expect(mix.sugarGPerL).toBeCloseTo(217.6, 1)
    expect(mix.acidG).toBeNull()
  })

  test('needs its ABV and sugar, but not its acid', () => {
    expect(mixOf('brandy 300g 40 sugar 0').volumeMl).toBeCloseTo(316.5, 1)
    expect(mixOf('brandy 300g 40')).toMatchObject({ volumeMl: null, alcoholMl: null, abvPercent: null })
    expect(mixOf('brandy 300g sugar 0').volumeMl).toBeNull()
  })

  test.each([
    [['brandy 300g 40 acid 0'], ['Sugar missing for Brandy, needed to turn g into ml']],
    [
      ['gentian 1.2g', 'campari 30 25'],
      [
        'ABV and sugar missing for Gentian, needed to turn g into ml',
        'Sugar missing for Campari',
        'Acid missing for Gentian, Campari',
      ],
    ],
    [['brandy 300g 40 sugar 0'], ['Acid missing for Brandy']],
    [['brandy 300g 250 acid 0'], ['Check the ABV of Brandy', 'Sugar missing for Brandy']],
    [['gin 0g'], []],
  ])('%j lacks %j', (lines, issues) => {
    expect(describeIssues(lines.map(row))).toEqual(issues)
  })

  test('counts its acid when known', () => {
    expect(mixOf('lemon juice 500g').volumeMl).toBeCloseTo(487, 0)
  })

  test('cannot hold more alcohol and sugar than fits', () => {
    const { ingredient, errors } = readRow(row('spirit 100g 95 sugar 250'))
    expect(ingredient).toMatchObject({ volumeMl: null })
    expect(errors.sugar).toBe('No liquid can have this much alcohol, sugar and acid at once')
  })

  test('says which of sugar and acid to check when they are too high', () => {
    expect(describeIssues([row('spirit 100g 95 sugar 0 acid 250')])).toEqual(['Check the acid of Spirit'])
    expect(describeIssues([row('spirit 100g 95 sugar 250 acid 0')])).toEqual(['Check the sugar of Spirit'])
  })

  test.each([
    ['brandy 300g 40 sugar 0', '316.5 ml'],
    ['brandy 300g 40', '? ml'],
    ['brandy 300 40', ''],
    ['sugar 100g', ''],
  ])('"%s" shows "%s" in the list', (line, ml) => {
    expect(describeWeighedMl(row(line))).toBe(ml)
  })
})

describe('honey and acid powder', () => {
  const row = (line: string) => ({ ...parseEntry(line)!, id: 1 })
  const mixOf = (...lines: string[]) =>
    calculateMix(lines.map((line) => readRow(row(line)).ingredient))

  test('a cup of honey weighs 339 g and is 82.1% sugar', () => {
    const { volumeMl, sugarG } = mixOf('honey 339g')
    expect(Math.abs(volumeMl! / 236.6 - 1)).toBeLessThan(0.015)
    expect(Math.abs(sugarG! / (339 * 0.821) - 1)).toBeLessThan(0.015)
  })

  test('water, sugar and citric acid can match lemon juice', () => {
    const made = mixOf('water 955.7', 'sugar 25', 'citric acid 48')
    const lemon = mixOf('lemon juice 1000')
    expect(made.volumeMl).toBeCloseTo(1000, 1)
    expect(made.sugarGPerL).toBeCloseTo(lemon.sugarGPerL!, 1)
    expect(made.acidGPerL).toBeCloseTo(lemon.acidGPerL!, 1)
  })

  test('without an amount, only the volume and what depends on it are unknown', () => {
    expect(mixOf('gin 30 40', 'citric acid')).toMatchObject({
      volumeMl: null,
      alcoholMl: 12,
      sugarG: 0,
      acidG: null,
    })
    expect(describeIssues([row('citric acid')])).toEqual(['No amount for Citric acid'])
  })
})

describe('uncounted items', () => {
  const row = (line: string, id = 1) => ({ ...parseEntry(line)!, id })
  const setCounted = (isCounted: boolean): DrinkAction => ({ type: 'setCounted', id: 1, isCounted })
  const start = (line: string): DrinkAction => ({ type: 'add', entries: [parseEntry(line)!] })

  test('change nothing in the result and lack nothing', () => {
    const liquids = ['bourbon 60 45 sugar 0 acid 0', 'lemon juice 22.5'].map(row)
    const garnishes = ['mint 8 leaves', 'salt 1 pinch', 'tajin rim', 'orange peel 12g'].map(row)
    expect(mixOfRows([...liquids, ...garnishes])).toEqual(mixOfRows(liquids))
    expect(describeIssues(garnishes)).toEqual([])
  })

  test.each([
    ['gentian 1.2g', '1.2 g'],
    ['campari 2 dashes', '2 dashes'],
    ['campari 1 dash', '1 dash'],
    ['fernet 30', '30 ml'],
    ['campari 1 splash', '1 splash'],
    ['fernet', ''],
  ])('"%s" keeps its amount as "%s", and counting it again brings it back', (line, amount) => {
    const { rows } = run(start(line), setCounted(false))
    expect(rows[0]).toMatchObject({ amount, isCounted: false })
    expect(run(start(line), setCounted(false), setCounted(true)).rows).toEqual(run(start(line)).rows)
    expect(run(start(line), setCounted(false), undo).rows).toEqual(run(start(line)).rows)
  })

  test('keep any text as their amount, and follow a new name once counted', () => {
    const drink = run(start('basil 10 leaves'), edit('100g'), edit('Water', 'name'))
    expect(drink.rows[0]).toMatchObject({ amount: '100g', isCounted: false })
    const counted = drinkReducer(drink, setCounted(true)).rows[0]
    expect(counted).toMatchObject({ amount: '100', unit: 'g', abv: '0', sugar: '0' })
  })

  test.each([
    ['gentian 1.2g', 'Not a liquid?'],
    ['three olives 45', 'Not a liquid?'],
    ['cherry 1', 'Not a liquid?'],
    ['30 ml orange peel', 'Not a liquid?'],
    ['basil 10 leaves torn', 'Not a liquid?'],
    ['lemon peel, expressed', 'Not a liquid?'],
    ['soda splash', 'Small enough to ignore?'],
    ['sugar 1 tsp', 'Small enough to ignore?'],
    ['60 gin lemon twist', ''],
    ['vanilla bean rum 45', ''],
    ['gin 1 shot', ''],
    ['gin 2 parts', ''],
    ['sugar 4 pieces', ''],
    ['campari 1 splash', 'Small enough to ignore?'],
    ['soda 1 splash', 'Small enough to ignore?'],
    ['honey 1 tsp', 'Small enough to ignore?'],
    ['fernet', ''],
    ['angostura 2 dashes', ''],
    ['angostura 2-3 dashes', ''],
    ['gin 30ml 40% orange peel', ''],
    ['campari 30', ''],
    ['campari 30g 25', ''],
    ['campari 30g sugar 250', ''],
    ['basil 10 leaves', ''],
    ['sugar 100g', ''],
    ['sugar', ''],
    ['citric acid 5', ''],
  ])('"%s" asks "%s"', (line, expected) => {
    expect(questionFor(row(line))).toBe(expected)
  })

  test('count once their amount is changed to ml, with one undo', () => {
    const added = run({ type: 'add', entries: [parseEntry('basil 10 leaves')!] })
    const typed = [edit('30 ml'), { type: 'finishEditing' } as const].reduce(drinkReducer, added)
    expect(typed.rows[0]).toMatchObject({ isCounted: true, amount: '30', unit: 'ml' })
    expect(drinkReducer(typed, { type: 'undo' }).rows).toEqual(added.rows)
  })

  test('stay left out when an amount already in ml changes', () => {
    const drink = run(
      { type: 'add', entries: [parseEntry('gentian tincture 5')!] },
      { type: 'setCounted', id: 1, isCounted: false },
      edit('4 ml'),
      { type: 'finishEditing' },
    )
    expect(drink.rows[0]).toMatchObject({ isCounted: false, amount: '4 ml' })
  })

  test('count when changed to ml, undone and redone before leaving the box', () => {
    const drink = run(
      { type: 'add', entries: [parseEntry('basil 10 leaves')!] },
      edit('30 ml'),
      { type: 'undo' },
      { type: 'redo' },
    )
    expect(drink.rows[0]).toMatchObject({ isCounted: true, amount: '30', unit: 'ml' })
  })

  test('share one line when the same things are missing', () => {
    const rows = ['gentian 1.2g', 'cinchona 2g', 'gin 30'].map((line, id) => ({ ...parseEntry(line)!, id }))
    expect(describeIssues(rows)).toEqual([
      'ABV and sugar missing for Gentian, Cinchona, needed to turn g into ml',
      'No ABV for Gin',
      'Acid missing for Gentian, Cinchona',
    ])
  })

  test('are in g again when sugar is counted', () => {
    const drink = run(
      { type: 'add', entries: [parseEntry('sugar rim')!] },
      { type: 'setCounted', id: 1, isCounted: true },
      edit('5'),
    )
    expect(drink.rows[0]).toMatchObject({ amount: '5', unit: 'g' })
  })

  test('are not asked about once they have an ABV', () => {
    expect(questionFor({ ...row('campari 1 splash'), abv: '25' })).toBe('')
  })

  test.each([
    ['mint 1 sprig', '1 sprig'],
    ['cloves 3', '3'],
    ['tea leaves 10 g', '10 g'],
  ])('"%s" keeps its amount when counted and not counted again', (line, expected) => {
    const setCounted = (isCounted: boolean): DrinkAction => ({ type: 'setCounted', id: 1, isCounted })
    const drink = run({ type: 'add', entries: [parseEntry(line)!] }, setCounted(true), setCounted(false))
    expect(drink.rows[0].amount).toBe(expected)
  })

  test.each([
    ['10 leaves', 1, '11 leaves'],
    ['1 pinch', -10, '1 pinch'],
    ['rim', 1, 'rim'],
    ['1/2 slice', 1, '1/2 slice'],
    ['1.2 g', 1, '1.3 g'],
    ['1.2 g', -1, '1.1 g'],
    ['1.2 g', 10, '2.2 g'],
    ['1,2 g', 1, '1,3 g'],
    ['1.9 g', 1, '2.0 g'],
    ['0.25 g', 1, '0.26 g'],
    ['0.1 g', -1, '0.1 g'],
    ['1.2 g', -100, '0.1 g'],
    ['0 g', -1, '0 g'],
    ['2-3 leaves', 1, '2-3 leaves'],
    ['2 – 3 leaves', 1, '2 – 3 leaves'],
    ['1.5-2 g', 1, '1.5-2 g'],
  ])('an arrow key turns "%s" by %s into "%s"', (text, change, expected) => {
    expect(nudgeCount(text, change)).toBe(expected)
  })
})

describe('dashes', () => {
  test('can be a fraction in the amount box', () => {
    const { volumeMl } = mixOfRows(run(addGin, edit('1/2 dash')).rows)
    expect(volumeMl).toBeCloseTo(0.36)
  })

  const setUnit = (unit: 'ml' | 'g' | 'dash'): DrinkAction => ({ type: 'setUnit', id: 1, unit })
  const start: DrinkAction = { type: 'add', entries: [parseEntry('angostura 2 dashes 44.7')!] }

  test('41 of them make an ounce', () => {
    const { volumeMl } = mixOfRows([{ ...parseEntry('angostura 41 dashes 44.7')!, id: 1 }])
    expect(Math.abs(volumeMl! / 29.57 - 1)).toBeLessThan(0.01)
  })

  test('are remembered after another unit, and can be typed on any row', () => {
    expect(run(start, setUnit('ml')).rows[0]).toMatchObject({ unit: 'ml', hasDashes: true })
    expect(run(addGin, edit('3 dashes')).rows[0]).toMatchObject({ amount: '3', unit: 'dash', hasDashes: true })
  })
})
