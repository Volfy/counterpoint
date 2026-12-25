import { densityOf } from '@/calculations/density'
import { calculateMix, MAX_G_PER_L, type Liquid } from '@/calculations/mix'
import {
  drySolute,
  findValueInName,
  formatMl,
  inGrams,
  isAlcoholFree,
  isMonohydrate,
  type Entry,
  type Solute,
  type Unit,
} from './entry.ts'
import { typicalFor } from './typical.ts'

export type Row = Entry & { id: number }

export type NumberField = 'amount' | 'abv' | 'sugar' | 'acid'
export type Field = 'name' | NumberField

export const FIELD_MAX = { amount: Infinity, abv: 100, sugar: MAX_G_PER_L, acid: MAX_G_PER_L }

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
  | { type: 'useTypical'; id: number }
  | { type: 'setUnit'; id: number; unit: Unit }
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
    case 'useTypical':
      return {
        ...drink,
        rows: drink.rows.map((row) => (row.id === action.id ? withTypical(row) : row)),
        past,
        future: [],
        editing: null,
      }
    case 'setUnit':
      return {
        ...drink,
        rows: drink.rows.map((row) => (row.id === action.id ? { ...row, unit: action.unit } : row)),
        past,
        future: [],
        editing: null,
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
  if (field === 'sugar') return { ...row, sugar: value, sugarIsTypical: false }
  if (field === 'acid') return { ...row, acid: value, acidIsTypical: false }
  if (field === 'amount') {
    // Typing "100g", "1.5kg" or "30 ml" here changes the unit too.
    const [, amount, unit] = inGrams(value).match(/^(.*\d.*?)\s*(ml|g)\s*$/i) ?? []
    if (!unit) return { ...row, amount: value }
    return { ...row, amount, unit: unit.toLowerCase() === 'g' ? 'g' : 'ml' }
  }

  // Renaming "Water" to "Vodka" must not leave automatic values behind.
  const renamed = { ...row, name: value }
  const { sugar, sugarIsTypical, acid, acidIsTypical } = solutesFor(value)
  if (row.abvIsDefault) renamed.abv = isAlcoholFree(value) ? '0' : ''
  if (row.sugarIsTypical || row.sugar === '') Object.assign(renamed, { sugar, sugarIsTypical })
  if (row.acidIsTypical || row.acid === '') Object.assign(renamed, { acid, acidIsTypical })
  return renamed
}

function solutesFor(name: string) {
  const typical = typicalFor(name)
  const isTypical = typical !== null
  return {
    sugar: typical?.sugar ?? '',
    acid: typical?.acid ?? '',
    sugarIsTypical: isTypical,
    acidIsTypical: isTypical,
  }
}

function withTypical(row: Row): Row {
  const abv = typicalFor(row.name)?.abv
  return {
    ...row,
    ...solutesFor(row.name),
    ...(abv !== undefined && { abv, abvIsDefault: true }),
  }
}

/** Whether typical values are known for this liquid but not all in use. */
export function canUseTypical(row: Row) {
  if (typicalFor(row.name) === null) return false
  return !(row.sugarIsTypical && row.acidIsTypical) || hasUnusualAbv(row)
}

/** Whether a liquid that normally has no alcohol is not at 0%, such as a renamed Campari. */
export function hasUnusualAbv(row: Row) {
  return typicalFor(row.name)?.abv === '0' && parseNumber(row.abv) !== 0
}

const UNITS = { amount: '', abv: '', sugar: ' g/L', acid: ' g/L' }
const LABELS = { amount: 'Amount', abv: 'ABV', sugar: 'Sugar', acid: 'Acid' }
const NUMBER_FIELDS: NumberField[] = ['amount', 'abv', 'sugar', 'acid']

/** The share of water in citric acid monohydrate, from the molar masses 18.02 and 210.14. */
const MONOHYDRATE_WATER = 18.02 / 210.14

const TOO_MUCH_AT_ONCE = 'No liquid can have this much alcohol, sugar and acid at once'

/**
 * Reads a row's values. Anything missing or impossible is unknown, not left out.
 * `amount` is in the row's own unit.
 */
export function readRow(row: Entry) {
  const errors: Partial<Record<NumberField, string>> = {}

  function read(field: NumberField) {
    const value = parseNumber(row[field])
    const max = FIELD_MAX[field]
    if (value === null || (value >= 0 && value <= max)) return value
    if (field === 'amount' && Number.isNaN(value)) {
      errors.amount = 'Amount must be a number, such as 30, 100g or 1.5kg'
      return null
    }
    errors[field] = `${LABELS[field]} must be ${max === Infinity ? '0 or more' : `from 0 to ${max}${UNITS[field]}`}`
    return null
  }

  const amount = read('amount')
  const solute = drySolute(row)
  if (solute === 'sugar') return { ingredient: { sugarG: amount }, amount, errors }
  if (solute === 'acid') {
    const waterG = isMonohydrate(row.name) ? (amount ?? 0) * MONOHYDRATE_WATER : 0
    return { ingredient: { acidG: amount === null ? null : amount - waterG, waterG }, amount, errors }
  }

  const liquid: Liquid = {
    volumeMl: amount,
    abvPercent: read('abv'),
    sugarGPerL: read('sugar'),
    acidGPerL: read('acid'),
  }
  if (row.unit === 'g') {
    const { abvPercent, sugarGPerL, acidGPerL } = liquid
    liquid.volumeMl = amount === 0 ? 0 : null
    if (abvPercent !== null && sugarGPerL !== null) {
      // Unknown acid counts as none here, as it is rarely enough to change the ml much.
      const density = densityOf(abvPercent, sugarGPerL, acidGPerL ?? 0)
      if (density === null) {
        errors[(acidGPerL ?? 0) > sugarGPerL ? 'acid' : 'sugar'] = TOO_MUCH_AT_ONCE
      }
      else if (amount !== null) liquid.volumeMl = amount / density
    }
  }
  return { ingredient: liquid, amount, errors }
}

/** Said when neither ABV nor sugar is known, as it may be something like basil. */
const LIQUIDS_ONLY = 'Only liquids, sugar and some acid powders can be weighed so far'

/** What has to be filled in before the weight of a liquid can be turned into ml. */
function missingForMl(row: Entry) {
  const { ingredient, amount, errors } = readRow(row)
  const isWeighed = row.unit === 'g' && 'volumeMl' in ingredient && amount !== null && amount > 0
  if (!isWeighed || Object.keys(errors).length > 0) return []
  return (['abv', 'sugar'] as const).filter((field) => row[field].trim() === '')
}

/** Says what is needed before the whole result can be known, if anything. */
export function describeIssues(rows: Row[]) {
  const issues = rows.map(describeIssue).filter((issue) => issue !== null)
  return [...issues, ...describeMissingSolutes(rows)]
}

function describeIssue(row: Row) {
  const { ingredient, amount, errors } = readRow(row)

  const wrong = NUMBER_FIELDS.filter((field) => errors[field]).map(inSentence)
  if (wrong.length > 0) return `Check the ${joinWithAnd(wrong)} of ${nameOf(row)}`

  const forMl = missingForMl(row)
  if (forMl.length > 0) {
    const fields = joinWithAnd(forMl.map(inSentence))
    return `${fields[0].toUpperCase()}${fields.slice(1)} missing for ${nameOf(row)}, needed to turn g into ml${forMl.length > 1 ? `. ${LIQUIDS_ONLY}` : ''}`
  }

  const missing = [
    amount === null && 'amount',
    'abvPercent' in ingredient && ingredient.abvPercent === null && amount !== 0 && 'ABV',
  ].filter(Boolean)
  return missing.length > 0 ? `No ${missing.join(' or ')} for ${nameOf(row)}` : null
}

/** Many liquids lack these at first, so they share one line instead of having one each. */
function describeMissingSolutes(rows: Row[]) {
  const namesWithout = (field: Solute) =>
    rows
      .filter((row) => !drySolute(row) && row[field].trim() === '' && readRow(row).amount !== 0)
      // The sugar of a weighed liquid has a line of its own.
      .filter((row) => field === 'acid' || !missingForMl(row).includes(field))
      .map(nameOf)
      .join(', ')
  const sugar = namesWithout('sugar')
  const acid = namesWithout('acid')

  if (sugar !== '' && sugar === acid) return [`Sugar and acid missing for ${sugar}`]
  return [sugar && `Sugar missing for ${sugar}`, acid && `Acid missing for ${acid}`].filter(Boolean)
}

function nameOf(row: Row) {
  return row.name.trim() || 'unnamed liquid'
}

function inSentence(field: NumberField) {
  return field === 'abv' ? LABELS.abv : LABELS[field].toLowerCase()
}

function joinWithAnd(words: string[]) {
  return words.length < 2 ? words.join() : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/** What a weighed liquid comes to, such as "316.4 ml". Empty when there is nothing to work out. */
export function describeWeighedMl(row: Entry) {
  const { ingredient, amount } = readRow(row)
  if (row.unit !== 'g' || !('volumeMl' in ingredient) || amount === null) return ''
  return ingredient.volumeMl === null ? '? ml' : formatMl(ingredient.volumeMl)
}

/** A short line for the list, such as "Sugar 25 · Acid 48". */
export function describeSolutes(row: Row) {
  const { sugar, acid } = row
  if (missingForMl(row).includes('sugar')) {
    return acid.trim() === '' ? 'Needs sugar' : `Needs sugar · Acid ${acid.trim()}`
  }
  if (sugar.trim() === '' && acid.trim() === '') return 'Add sugar, acid'
  if (sugar.trim() === '0' && acid.trim() === '0') return 'No sugar or acid'
  return `Sugar ${sugar.trim() || '?'} · Acid ${acid.trim() || '?'}`
}

/** Says which of a row's values were filled in for you, if they are worth telling apart. */
export function describeTypical({ sugar, acid, sugarIsTypical, acidIsTypical }: Row) {
  if (sugarIsTypical && acidIsTypical) return sugar === '0' && acid === '0' ? '' : 'typical'
  if (sugarIsTypical) return 'sugar typical'
  return acidIsTypical ? 'acid typical' : ''
}

/** Says what a dry ingredient adds, such as "adds 62 ml". Empty until its amount is known. */
export function describeAdded(row: Entry) {
  const { ingredient } = readRow(row)
  const { volumeMl, acidG } = calculateMix([ingredient])
  if (volumeMl === null) return []
  const added = [`adds ${formatMl(volumeMl)}`]
  if (isMonohydrate(row.name) && acidG) added.push(`${Number(acidG.toFixed(1))} g acid`)
  return added
}

/** Says how a line was read, such as "Gin, 30 ml, 43.1%". */
export function describeEntry(entry: Entry) {
  const { name, amount, unit, abv } = entry
  const amountText = amount === '' ? 'no amount' : `${amount} ${unit}`
  if (drySolute(entry)) {
    return [
      name,
      amountText,
      ...describeAdded(entry),
      entry.ignored && `ignoring ${entry.ignored}`,
    ]
      .filter(Boolean)
      .join(', ')
  }
  const ml = describeMlOrProblem(entry)
  const inName = findValueInName(name)
  return [
    name,
    ml ? `${amountText} (${ml})` : amountText,
    abv === '' ? 'ABV unknown' : `${abv}%`,
    ...describeSolute(entry, 'sugar', entry.sugarIsTypical),
    ...describeSolute(entry, 'acid', entry.acidIsTypical),
    ...(entry.unfinished ? [`${entry.unfinished} ?`] : []),
    ...(inName ? [`with “${inName}” read as part of the name`] : []),
  ].join(', ')
}

/** The ml of a weighed liquid, or why it is not known. */
function describeMlOrProblem(entry: Entry) {
  const forMl = missingForMl(entry)
  if (forMl.length > 0) {
    return `ml needs ${joinWithAnd(forMl.map(inSentence))}${forMl.length > 1 ? ', liquids only' : ''}`
  }
  const { errors } = readRow(entry)
  if (entry.unit === 'g' && errors.abv) return errors.abv
  if (Object.values(errors).includes(TOO_MUCH_AT_ONCE)) return 'too much alcohol, sugar and acid for one liquid'
  return describeWeighedMl(entry)
}

/** Leaves out what is blank, and an automatic 0, which is not worth reading. */
function describeSolute(entry: Entry, label: Solute, isTypical: boolean) {
  const value = entry[label]
  if (value === '' || (isTypical && value === '0')) return []
  if (/[g%]$/.test(value)) return [`${label} must be in g/L, not ${value}`]
  const error = readRow(entry).errors[label]
  if (error && error !== TOO_MUCH_AT_ONCE) return [`${label} must be from 0 to ${FIELD_MAX[label]} g/L, not ${value}`]
  return [`${label} ${value} g/L${isTypical ? ' (typical)' : ''}`]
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
