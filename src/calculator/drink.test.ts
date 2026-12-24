import { describe, expect, test } from 'vitest'
import {
  describeIssue,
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
const edit = (value: string, field: Field = 'volume'): DrinkAction => ({
  type: 'edit',
  id: 1,
  field,
  value,
})
const undo: DrinkAction = { type: 'undo' }

describe('undo', () => {
  test('undoes typing in one value as a single step', () => {
    expect(run(addGin, edit('4'), edit('45'), undo).rows[0].volume).toBe('30')
  })

  test('undoes separate visits to the same value separately', () => {
    const drink = run(addGin, edit('45'), { type: 'finishEditing' }, edit('60'), undo)
    expect(drink.rows[0].volume).toBe('45')
  })

  test('undoes changes to different values separately', () => {
    const { rows } = run(addGin, edit('45'), edit('47', 'abv'), undo)
    expect(rows[0]).toMatchObject({ volume: '45', abv: '40' })
  })

  test('can undo again after typing continues in the same value', () => {
    expect(run(addGin, edit('45'), undo, edit('50'), undo).rows[0].volume).toBe('30')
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
  const volume = (...actions: DrinkAction[]) => run(addGin, ...actions).rows[0].volume
  const finish: DrinkAction = { type: 'finishEditing' }

  test('steps forward through everything undone, in order', () => {
    const undone = [edit('45'), finish, edit('60'), undo, undo]
    expect(volume(...undone)).toBe('30')
    expect(volume(...undone, redo)).toBe('45')
    expect(volume(...undone, finish, redo, redo)).toBe('60')
  })

  test('can be undone again', () => {
    expect(volume(edit('45'), undo, redo, undo)).toBe('30')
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
  const row = (volume: string, abv: string) => ({ ...gin, id: 1, volume, abv })

  test.each([
    ['30', '40', 30, 40],
    ['22,5', '43,1', 22.5, 43.1],
    ['30.', '40', 30, 40],
    ['0', '100', 0, 100],
    ['30', '', 30, null],
    ['', '40', null, 40],
  ])('"%s" ml at "%s"%% is %s ml at %s%%', (volume, abv, volumeMl, abvPercent) => {
    expect(readRow(row(volume, abv))).toEqual({
      liquid: { volumeMl, abvPercent },
      volumeError: null,
      abvError: null,
    })
  })

  test.each(['-5', 'lots', '9'.repeat(400)])('an amount of "%s" is unknown', (volume) => {
    const { liquid, volumeError } = readRow(row(volume, '40'))
    expect(liquid.volumeMl).toBeNull()
    expect(volumeError).not.toBeNull()
  })

  test.each(['140', '-1', 'strong'])('an ABV of "%s" is unknown', (abv) => {
    const { liquid, abvError } = readRow(row('30', abv))
    expect(liquid.abvPercent).toBeNull()
    expect(abvError).not.toBeNull()
  })

  test.each([
    ['30', '40', null],
    ['30', '', 'No ABV for Gin'],
    ['', '40', 'No amount for Gin'],
    ['', '', 'No amount or ABV for Gin'],
    ['0', '', null],
    ['30', '250', 'Check the ABV of Gin'],
    ['-1', '250', 'Check the amount and ABV of Gin'],
  ])('"%s" ml at "%s"%% has the issue: %s', (volume, abv, issue) => {
    expect(describeIssue(row(volume, abv))).toBe(issue)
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
