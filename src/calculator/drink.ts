import { densityOf } from '@/calculations/density'
import { calculateMix, MAX_G_PER_L, type Liquid } from '@/calculations/mix'
import {
  drySolute,
  findValueInName,
  formatMl,
  inGrams,
  isAlcoholFree,
  isMonohydrate,
  usualUnit,
  type Entry,
  type Solute,
  type Unit,
} from './entry.ts'
import type { PlainUnit } from './plain-unit.ts'
import { typicalFor } from './typical.ts'
import { soundsSolid } from './uncounted.ts'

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
  | { type: 'setCounted'; id: number; isCounted: boolean; plainUnit?: PlainUnit }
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
    case 'setCounted':
      return {
        ...drink,
        rows: drink.rows.map((row) => (row.id === action.id ? withCounted(row, action.isCounted, action.plainUnit) : row)),
        past,
        future: [],
        editing: null,
      }
    case 'finishEditing':
      return {
        ...drink,
        rows: finishedRows(drink),
        past: pastWithoutNoChange(drink),
        editing: null,
      }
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
        future: [finishedRows(drink), ...drink.future],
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
    if (!row.isCounted) return { ...row, amount: value }
    return { ...row, amount: value, ...splitUnit(value, row) }
  }

  // Renaming "Water" to "Vodka" must not leave automatic values behind.
  const renamed = { ...row, name: value }
  const { sugar, sugarIsTypical, acid, acidIsTypical } = solutesFor(value)
  if (row.abvIsDefault) renamed.abv = isAlcoholFree(value) ? '0' : ''
  if (row.sugarIsTypical || row.sugar === '') Object.assign(renamed, { sugar, sugarIsTypical })
  if (row.acidIsTypical || row.acid === '') Object.assign(renamed, { acid, acidIsTypical })
  return renamed
}

/** Typing "100g", "1.5kg", "30 ml" or "2 dashes" as an amount changes the unit too. */
function splitUnit(text: string, row: Row) {
  const [, amount, typed] = inGrams(text).match(/^(.*\d[.,]?)\s*(ml|g|dash(?=es|\s*$))(?:es)?\s*$/i) ?? []
  if (!typed) return null
  const unit = typed.toLowerCase() as Unit
  return { amount, unit, hasDashes: row.hasDashes || unit === 'dash' }
}

/** An uncounted amount is text, so "1.2" in g becomes "1.2 g", and back again. */
function withCounted(row: Row, isCounted: boolean, plainUnit?: PlainUnit): Row {
  if (isCounted) return { ...row, isCounted, unit: usualUnit(row.name, plainUnit), ...splitUnit(row.amount, row) }
  const isNumber = Number.isFinite(parseNumber(row.amount) ?? NaN)
  // "Cloves 3" only had ml because a plain number does.
  const isCount = row.unit === 'ml' && soundsSolid(row.name)
  const amount = isNumber && !isCount ? `${row.amount.trim()} ${unitText(row)}` : row.amount
  return { ...row, isCounted, amount, unit: 'ml' }
}

/**
 * Someone who changes "10 leaves" to "30 ml" means a liquid. Not while typing, as the boxes
 * change, and not for "5 ml" to "4 ml", as that was left out on purpose.
 */
function finishedRows({ rows, past, editing }: Drink) {
  const isInMl = (row?: Row) => row !== undefined && /\d\s*ml\s*$/i.test(row.amount)
  return rows.map((row) => {
    if (row.isCounted || editing !== `${row.id} amount` || !isInMl(row)) return row
    const wasInMl = isInMl(past.at(-1)?.find(({ id }) => id === row.id))
    return wasInMl ? row : withCounted(row, true)
  })
}

/** The unit as it follows the amount, such as "dashes" in "2 dashes". */
function unitText({ amount, unit }: Entry) {
  const isOne = parseNumber(amount) === 1 || /^\d+\/\d+$/.test(amount)
  return unit === 'dash' && !isOne ? 'dashes' : unit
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

/**
 * A bartender weighed every dash in three bottles of Angostura and got 41 to the ounce
 * (29.57 ml), as reported by Punch: https://punchdrink.com/articles/whats-in-a-bitters-dash-anyway-dasher-bottles/
 */
const DASH_ML = 0.72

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
      errors.amount = 'Amount must be a number, such as 30, 100g or 2 dashes'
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
  if (row.unit === 'dash' && amount !== null) liquid.volumeMl = amount * DASH_ML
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

/** What the rows come to together, leaving out what is not counted. */
export function mixOf(rows: Row[]) {
  return calculateMix(rows.filter((row) => row.isCounted).map((row) => readRow(row).ingredient))
}

/**
 * What to ask about a row that may be better left out, such as "gentian 1.2g" or
 * "soda 1 splash". Empty when there is no reason to ask, as leaving it out can hide alcohol.
 */
export function questionFor(row: Entry) {
  if (!row.isCounted || findValueInName(row.name)) return ''
  const hasNoAbv = row.abv.trim() === ''
  const isVague = row.unit !== 'dash' && /[a-z]/i.test(row.amount)
  // These are too much to ignore, and need an amount in ml or g.
  const isLarge = drySolute(row)
    ? /(handful|bunch|piece)(e?s)?\s*$/i.test(row.amount)
    : /(shot|part|tablespoon|tbsp)s?\s*$/i.test(row.amount)
  if (isVague && isLarge) return ''
  if (isVague && (hasNoAbv || parseNumber(row.abv) === 0)) return 'Small enough to ignore?'

  if (drySolute(row)) return ''
  const isWeighed = row.unit === 'g' && row.amount.trim() !== ''
  const mayBeSolid = hasNoAbv && row.sugar.trim() === '' && (isWeighed || soundsSolid(row.name))
  return mayBeSolid ? 'Not a liquid?' : ''
}

/** What has to be filled in before the weight of a liquid can be turned into ml. */
function missingForMl(row: Entry) {
  const { ingredient, amount, errors } = readRow(row)
  const isWeighed = row.unit === 'g' && 'volumeMl' in ingredient && amount !== null && amount > 0
  if (!isWeighed || Object.keys(errors).length > 0) return []
  return (['abv', 'sugar'] as const).filter((field) => row[field].trim() === '')
}

/** Says what is needed before the whole result can be known, if anything. */
export function describeIssues(allRows: Row[]) {
  const rows = allRows.filter((row) => row.isCounted)
  const namesByIssue = new Map<string, string[]>()
  for (const row of rows) {
    const issue = describeIssue(row)
    if (issue) namesByIssue.set(issue, [...(namesByIssue.get(issue) ?? []), nameOf(row)])
  }
  const issues = [...namesByIssue].map(([issue, names]) => issue.replace('{names}', () => names.join(', ')))
  return [...issues, ...describeMissingSolutes(rows)]
}

/** Has {names} where the name goes, so that rows with the same issue can share one line. */
function describeIssue(row: Row) {
  const { ingredient, amount, errors } = readRow(row)

  const wrong = NUMBER_FIELDS.filter((field) => errors[field]).map(inSentence)
  if (wrong.length > 0) return `Check the ${joinWithAnd(wrong)} of {names}`

  const forMl = missingForMl(row)
  if (forMl.length > 0) {
    const fields = joinWithAnd(forMl.map(inSentence))
    return `${fields[0].toUpperCase()}${fields.slice(1)} missing for {names}, needed to turn g into ml`
  }

  const missing = [
    amount === null && 'amount',
    'abvPercent' in ingredient && ingredient.abvPercent === null && amount !== 0 && 'ABV',
  ].filter(Boolean)
  return missing.length > 0 ? `No ${missing.join(' or ')} for {names}` : null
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

/** What a weight or dashes come to, such as "316.4 ml". Empty when there is nothing to work out. */
export function describeWeighedMl(row: Entry) {
  const { ingredient, amount } = readRow(row)
  if (row.unit === 'ml' || !('volumeMl' in ingredient) || amount === null) return ''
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
  const { name, amount, abv } = entry
  if (!entry.isCounted) return [name, amount, 'not counted'].filter(Boolean).join(', ')
  const isText = Number.isNaN(parseNumber(amount))
  const amountText = amount === '' ? 'no amount' : isText && entry.unit !== 'dash' ? amount : `${amount} ${unitText(entry)}`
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
    return `ml needs ${joinWithAnd(forMl.map(inSentence))}`
  }
  const { errors } = readRow(entry)
  if (Number.isNaN(parseNumber(entry.amount))) return 'cannot be turned into ml'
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

/**
 * Does the same for the number that text such as "10 leaves" or "1.2 g" starts
 * with. It moves the last digit shown, keeps the decimals so that the step stays
 * the same, and stops above 0. Ranges and fractions are left alone.
 */
export function nudgeCount(text: string, change: number) {
  return text.replace(/^\d+(?:([.,])(\d+))?(?![\d.,]|\s*[-–/])/, (count, separator = '.', decimals = '') => {
    const value = Number(count.replace(',', '.'))
    const step = 10 ** -decimals.length
    const lowest = Math.min(value, step)
    return Math.max(lowest, value + change * step).toFixed(decimals.length).replace('.', separator)
  })
}

/** Returns null for blank and NaN for anything that is not a usable number. */
function parseNumber(text: string) {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const [, whole = '0', top, bottom] = trimmed.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/) ?? []
  if (Number(bottom) > 0) return Number(whole) + Number(top) / Number(bottom)
  if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return NaN
  const value = Number(trimmed.replace(',', '.'))
  return Number.isFinite(value) ? value : NaN
}
