import type { Liquid } from '@/calculations/mix'
import type { Entry } from './entry.ts'

export type Row = Entry & { id: number }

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
  | { type: 'edit'; id: number; field: keyof Entry; value: string }
  | { type: 'finishEditing' }
  | { type: 'remove'; id: number }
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
        rows: drink.rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
        past: drink.editing === editing ? drink.past : past,
        future: [],
        editing,
      }
    }
    case 'finishEditing':
      return { ...drink, editing: null }
    case 'remove':
      return {
        ...drink,
        rows: drink.rows.filter((row) => row.id !== action.id),
        past,
        future: [],
        editing: null,
      }
    case 'undo': {
      const rows = drink.past.at(-1)
      if (!rows) return drink
      return {
        ...drink,
        rows,
        past: drink.past.slice(0, -1),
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

export type Problem = { field: 'volume' | 'abv'; message: string }

/** Turns a row into a liquid to count, or explains why it is left out. */
export function readRow(row: Row): { liquid: Liquid } | { problem: Problem } {
  const volumeMl = parseNumber(row.volume)
  const abvPercent = parseNumber(row.abv)

  if (abvPercent !== null && !(abvPercent >= 0 && abvPercent <= 100)) {
    return { problem: { field: 'abv', message: 'ABV must be a number from 0 to 100' } }
  }
  if (volumeMl === null) {
    return { problem: { field: 'volume', message: 'No amount' } }
  }
  if (!(volumeMl >= 0)) {
    return { problem: { field: 'volume', message: 'Amount must be a number, 0 or more' } }
  }
  return { liquid: { volumeMl, abvPercent } }
}

/** Raises or lowers a typed value. Leaves text that is not a number alone. */
export function nudge(text: string, change: number, max = Infinity) {
  const value = parseNumber(text) ?? 0
  if (Number.isNaN(value)) return text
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
