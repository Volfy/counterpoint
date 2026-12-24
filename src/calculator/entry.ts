import { typicalFor } from './typical.ts'

/** Values are kept as typed, so unfinished or impossible ones can be shown and fixed. */
export type Entry = {
  name: string
  volume: string
  abv: string
  /** True while the ABV is an automatic 0% that nobody has confirmed. */
  abvIsDefault: boolean
  /** In g/L. */
  sugar: string
  acid: string
  /** True while the value was filled in from the name and not typed. */
  sugarIsTypical: boolean
  acidIsTypical: boolean
}

type Solute = 'sugar' | 'acid'

type Value = { kind: 'plain' | 'ml' | '%'; text: string }

const SOLUTE_VALUE = /^(-?(?:\d+(?:[.,]\d+)?|[.,]\d+))(g\/l|g|%)?$/i
const VALUE = /^(-?(?:\d+(?:[.,]\d+)?|[.,]\d+))(ml|%)?$/i
const NO_ALCOHOL = new Set(['water', 'ice', 'juice', 'syrup', 'soda'])

/**
 * Reads a line such as "gin 30 43.1" as a name, an amount in ml and an ABV.
 *
 * Only values at the end count, so "Absinth 66 5ml" keeps 66 in the name. An
 * amount with its unit can also come first, as in "30 ml gin 40%". The ABV then
 * needs its %, so "5 ml Absinth 66" keeps 66 in the name too.
 *
 * Sugar and acid in g/L can follow, as in "campari 30 25 sugar 250" or
 * "campari 30 25 250 sugar".
 * Returns null when there is nothing to add.
 */
export function parseEntry(line: string): Entry | null {
  const allWords = line
    .trim()
    // Join "30 ml" into "30ml" so each value is one word.
    .replace(/(\d)\s+(ml|%|g\/l)(?=[\s,]|$)/gi, '$1$2')
    // Grams only beside sugar or acid, as names can contain "5 g".
    .replace(/\b((?:sugar|acid),?\s+-?[\d.,]*\d)\s+g(?=[\s,]|$)/gi, '$1g')
    .replace(/(\d)\s+g(?=,?\s+(?:sugar|acid)\b)/gi, '$1g')
    .split(/\s+/)
  if (allWords[0] === '') return null

  const { words, solutes } = readSolutes(allWords)
  const { nameWords, volume, abv } = readAmountFirst(words) ?? readAmountLast(words)
  const name = nameWords.join(' ').replace(/,+$/, '') || line.trim()
  const abvIsDefault = abv === null && isAlcoholFree(name)
  const typical = typicalFor(name)

  return {
    name: name[0].toUpperCase() + name.slice(1),
    volume: volume ?? '',
    abv: abv ?? (abvIsDefault ? '0' : ''),
    abvIsDefault,
    sugar: solutes.sugar ?? typical?.sugar ?? '',
    acid: solutes.acid ?? typical?.acid ?? '',
    sugarIsTypical: solutes.sugar === undefined && typical !== null,
    acidIsTypical: solutes.acid === undefined && typical !== null,
  }
}

/**
 * Takes sugar and acid off the end of a line. They only count after an amount, so
 * "brown sugar 20" is 20 ml of brown sugar, unless g/L makes it clear.
 */
function readSolutes(words: string[]) {
  const found: { solute: Solute; text: string; isClear: boolean }[] = []
  const wordsLeft = () => words.slice(0, words.length - found.length * 2)

  for (;;) {
    const rest = wordsLeft()
    const pair = rest.length > 2 && readSolutePair(rest.at(-2)!, rest.at(-1)!)
    if (!pair) break
    found.push(pair)
  }
  // Give back what turns out to belong to the name or the amount.
  while (found.length > 0 && !found.at(-1)!.isClear && !hasAmount(wordsLeft())) found.pop()

  const rest = wordsLeft()
  // In "campari 30 sugar" the number is still to come, so sugar is not part of the name.
  const isUnfinished =
    found.length === 0 && rest.length > 2 && readSolute(rest.at(-1)!) && readValue(rest.at(-2)!)

  // Said twice, the last one counts. The last is found first.
  const textOf = (solute: Solute) => found.find((pair) => pair.solute === solute)?.text
  return {
    words: isUnfinished ? rest.slice(0, -1) : rest,
    solutes: { sugar: textOf('sugar'), acid: textOf('acid') },
  }
}

/** Reads "sugar 250" or "250 sugar". */
function readSolutePair(first: string, second: string) {
  const solute = readSolute(first) ?? readSolute(second)
  const match = (readSolute(first) ? second : first).replace(/,+$/, '').match(SOLUTE_VALUE)
  if (!solute || !match) return null
  const unit = match[2]?.toLowerCase() ?? ''
  const number = match[1].replace(',', '.')
  // Another unit is kept, so that it can be shown as a mistake and not misread.
  return { solute, text: unit === 'g/l' ? number : number + unit, isClear: unit === 'g/l' }
}

function hasAmount(words: string[]) {
  return words.length > 1 && (readValue(words.at(-1)!) ?? readValue(words[0])?.kind === 'ml')
}

function readSolute(word: string): Solute | null {
  const text = word.toLowerCase().replace(/,+$/, '')
  return text === 'sugar' || text === 'acid' ? text : null
}

function readAmountFirst([first, ...rest]: string[]) {
  const amount = readValue(first)
  if (amount?.kind !== 'ml' || rest.length === 0) return null

  const last = rest.length > 1 ? readValue(rest.at(-1)!) : null
  return last?.kind === '%'
    ? { nameWords: rest.slice(0, -1), volume: amount.text, abv: last.text }
    : { nameWords: rest, volume: amount.text, abv: null }
}

function readAmountLast(words: string[]) {
  const last = words.length > 1 ? readValue(words.at(-1)!) : null
  const previous = last && words.length > 2 ? readValue(words.at(-2)!) : null
  const [volume, abv] = assignValues(previous, last)
  const used = (volume === null ? 0 : 1) + (abv === null ? 0 : 1)
  return { nameWords: words.slice(0, words.length - used), volume, abv }
}

function readValue(word: string): Value | null {
  const match = word.replace(/,+$/, '').match(VALUE)
  if (!match) return null
  const unit = match[2]?.toLowerCase()
  return { kind: unit === 'ml' || unit === '%' ? unit : 'plain', text: match[1].replace(',', '.') }
}

/** Decides which of the last two values is the amount and which is the ABV. */
function assignValues(
  previous: Value | null,
  last: Value | null,
): [volume: string | null, abv: string | null] {
  if (!last) return [null, null]

  if (last.kind === 'ml') {
    return [last.text, previous?.kind === '%' ? previous.text : null]
  }
  if (last.kind === '%') {
    return [previous && previous.kind !== '%' ? previous.text : null, last.text]
  }
  if (!previous) return [last.text, null]
  return previous.kind === '%' ? [last.text, previous.text] : [previous.text, last.text]
}

/** Whether a name is taken to mean 0% when no ABV is given. */
export function isAlcoholFree(name: string) {
  return NO_ALCOHOL.has(name.toLowerCase().split(' ').at(-1)!)
}

/** Says how a line was read, such as "Gin, 30 ml, 43.1%". */
export function describeEntry(entry: Entry) {
  const { name, volume, abv } = entry
  return [
    name,
    volume === '' ? 'no amount' : `${volume} ml`,
    abv === '' ? 'ABV unknown' : `${abv}%`,
    ...describeSolute('sugar', entry.sugar, entry.sugarIsTypical),
    ...describeSolute('acid', entry.acid, entry.acidIsTypical),
  ].join(', ')
}

/** Leaves out what is blank, and an automatic 0, which is not worth reading. */
function describeSolute(label: Solute, value: string, isTypical: boolean) {
  if (value === '' || (isTypical && value === '0')) return []
  if (/[g%]$/.test(value)) return [`${label} must be in g/L, not ${value}`]
  return [`${label} ${value} g/L${isTypical ? ' (typical)' : ''}`]
}
