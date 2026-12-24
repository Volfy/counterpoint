import type { Liquid } from '@/calculations/mix'
import { isAlcoholFree, type Entry } from './entry.ts'

export type Row = Entry & { id: number }

export type Field = 'name' | 'volume' | 'abv'

export type Drink = {
  rows: Row[]
  /** Earlier versions of the rows, oldest first. */
  past: Row[][]
  /** Undone versions of the rows, next to redo first. Cleared by any new change. */
  future: Row[][]
  /** The field being changed. Its changes undo together, as one step. */
  editing: string | null
  nextId: number
}

export type DrinkAction =
  | { type: 'add'; entries: Entry[] }
  | { type: 'edit'; id: number; field: Field; value: string }
  | { type: 'finishEditing' }
  | { type: 'remove'; id: number }
  | { type: 'clear' }
  | { type: 'undo' }
  | { type: 'redo' }

export const emptyDrink: Drink = { rows: [], past: [], future: [], editing: null, nextId: 1 }

export function drinkReducer(drink: Drink, action: DrinkAction): Drink {
  const past = [...drink.past, drink.rows]

  switch (action.type) {
    case 'add': {
      const added = action.entries.map((entry, i) => ({ ...entry, id: drink.nextId + i }))
      return {
        rows: [...drink.rows, ...added],
        past,
        future: [],
        editing: null,
        nextId: drink.nextId + added.length,
      }
    }
    case 'edit': {
      const { id, field, value } = action
      const editing = `${id} ${field}`
      return {
        ...drink,
        rows: drink.rows.map((row) => (row.id === id ? editRow(row, field, value) : row)),
        past: drink.editing === editing ? drink.past : past,
        future: [],
        editing,
      }
    }
    case 'finishEditing':
      return { ...drink, past: pastWithoutNoChange(drink), editing: null }
    case 'remove':
      return {
        ...drink,
        rows: drink.rows.filter((row) => row.id !== action.id),
        past,
        future: [],
        editing: null,
      }
    case 'clear':
      return { ...drink, rows: [], past, future: [], editing: null }
    case 'undo': {
      const earlier = pastWithoutNoChange(drink)
      const rows = earlier.at(-1)
      if (!rows) return drink
      return {
        ...drink,
        rows,
        past: earlier.slice(0, -1),
        future: [drink.rows, ...drink.future],
        editing: null,
      }
    }
    case 'redo': {
      const [rows, ...future] = drink.future
      return rows ? { ...drink, rows, past, future, editing: null } : drink
    }
  }
}

/** Changing a value and then changing it back should not need an undo. */
function pastWithoutNoChange({ rows, past, editing }: Drink) {
  const unchanged = editing !== null && JSON.stringify(rows) === JSON.stringify(past.at(-1))
  return unchanged ? past.slice(0, -1) : past
}

function editRow(row: Row, field: Field, value: string): Row {
  if (field === 'abv') return { ...row, abv: value, abvIsDefault: false }
  // Renaming "Water" to "Vodka" must not leave an automatic 0% behind.
  if (field === 'name' && row.abvIsDefault) {
    return { ...row, name: value, abv: isAlcoholFree(value) ? '0' : '' }
  }
  return { ...row, [field]: value }
}

/** Reads a row's values. Anything missing or impossible is unknown, not left out. */
export function readRow(row: Row) {
  const volume = parseNumber(row.volume)
  const abv = parseNumber(row.abv)
  const volumeError = volume !== null && !(volume >= 0) ? 'Amount must be 0 or more' : null
  const abvError = abv !== null && !(abv >= 0 && abv <= 100) ? 'ABV must be from 0 to 100' : null

  const liquid: Liquid = {
    volumeMl: volumeError ? null : volume,
    abvPercent: abvError ? null : abv,
  }
  return { liquid, volumeError, abvError }
}

/** Says what is needed from a row before the result can be known, if anything. */
export function describeIssue(row: Row) {
  const { liquid, volumeError, abvError } = readRow(row)
  const name = row.name.trim() || 'unnamed liquid'

  const wrong = [volumeError && 'amount', abvError && 'ABV'].filter(Boolean)
  if (wrong.length > 0) return `Check the ${wrong.join(' and ')} of ${name}`

  const missing = [
    liquid.volumeMl === null && 'amount',
    liquid.abvPercent === null && liquid.volumeMl !== 0 && 'ABV',
  ].filter(Boolean)
  return missing.length > 0 ? `No ${missing.join(' or ')} for ${name}` : null
}

/**
 * Raises or lowers a typed value. Leaves text that is not a number alone, and
 * never lowers a blank, which would turn unknown into 0.
 */
export function nudge(text: string, change: number, max = Infinity) {
  const current = parseNumber(text)
  if (Number.isNaN(current) || (current === null && change < 0)) return text
  const value = current ?? 0
  return String(Number(Math.min(max, Math.max(0, value + change)).toFixed(2)))
}

/** Returns null for blank and NaN for anything that is not a usable number. */
function parseNumber(text: string) {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return NaN
  const value = Number(trimmed.replace(',', '.'))
  return Number.isFinite(value) ? value : NaN
}
