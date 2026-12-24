import { describe, expect, test } from 'vitest'
import { drinkReducer, emptyDrink, nudge, readRow, type DrinkAction } from './drink.ts'

const gin = { name: 'Gin', volume: '30', abv: '40' }
const run = (...actions: DrinkAction[]) => actions.reduce(drinkReducer, emptyDrink)
const addGin: DrinkAction = { type: 'add', entries: [gin] }
const edit = (value: string, field: 'volume' | 'abv' = 'volume'): DrinkAction => ({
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
  ])('%s clears what could be redone', (_, change) => {
    const changed = run(addGin, edit('45'), undo, change)
    expect(drinkReducer(changed, redo)).toEqual(changed)
  })
})

test('never reuses an id, so rows keep their identity after undo', () => {
  expect(run(addGin, undo, addGin).rows[0].id).toBe(2)
})

describe('reading a row', () => {
  const read = (volume: string, abv: string) => readRow({ id: 1, name: 'Gin', volume, abv })

  test.each([
    ['30', '40', { volumeMl: 30, abvPercent: 40 }],
    ['22,5', '43,1', { volumeMl: 22.5, abvPercent: 43.1 }],
    ['30.', '40', { volumeMl: 30, abvPercent: 40 }],
    ['0', '100', { volumeMl: 0, abvPercent: 100 }],
    ['30', '', { volumeMl: 30, abvPercent: null }],
  ])('counts %s ml at "%s"', (volume, abv, liquid) => {
    expect(read(volume, abv)).toEqual({ liquid })
  })

  test.each([
    ['', '40', 'volume'],
    ['-5', '40', 'volume'],
    ['lots', '40', 'volume'],
    ['9'.repeat(400), '40', 'volume'],
    ['30', '140', 'abv'],
    ['30', '-1', 'abv'],
    ['30', 'strong', 'abv'],
  ])('leaves out %s ml at "%s"', (volume, abv, field) => {
    expect(read(volume, abv)).toMatchObject({ problem: { field } })
  })
})

test.each([
  ['43.1', 0.5, 100, '43.6'],
  ['22,5', 1, undefined, '23.5'],
  ['', 1, undefined, '1'],
  ['0.5', -1, undefined, '0'],
  ['99.8', 0.5, 100, '100'],
  ['0.1', 0.2, undefined, '0.3'],
  ['lots', 1, undefined, 'lots'],
])('nudging "%s" by %s (max %s) gives "%s"', (text, change, max, result) => {
  expect(nudge(text, change, max)).toBe(result)
})
