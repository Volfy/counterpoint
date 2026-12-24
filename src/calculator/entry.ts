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
  /** Typed at the end of the line without a number yet. */
  unfinished?: Solute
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

  const { words, solutes, unfinished } = readSolutes(allWords)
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
    ...(unfinished && { unfinished }),
  }
}

type SolutePair = {
  solute: Solute
  text: string
  unit: string
  /** "250 sugar" and not "sugar 250". */
  isNumberFirst: boolean
}

/**
 * Takes sugar and acid off the end of a line. Without g/L they only count after an
 * amount, so "brown sugar 20" is 20 ml of brown sugar.
 */
function readSolutes(words: string[]) {
  const last = readSolute(words.at(-1)!)
  let { pairs, rest } = takeSolutePairs(words)
  let unfinished: Solute | undefined

  // In "campari 30 25 sugar" the number is still to come, so sugar is not part of the name.
  if (last && pairs.length === 0) {
    const earlier = takeSolutePairs(words.slice(0, -1))
    // In "30 ml brown sugar" it follows a word, and is part of the name.
    const followsValue = earlier.rest.length > 1 && readValue(earlier.rest.at(-1)!) !== null
    if (earlier.pairs.length > 0 || followsValue) {
      ;({ pairs, rest } = earlier)
      unfinished = last
    }
  }

  // Said twice, the last one counts. The last is found first.
  const textOf = (solute: Solute) => pairs.find((pair) => pair.solute === solute)?.text
  return { words: rest, solutes: { sugar: textOf('sugar'), acid: textOf('acid') }, unfinished }
}

/** The pairs at the end of a line, last one first, and the words before them. */
function takeSolutePairs(words: string[]) {
  const pairs: SolutePair[] = []
  const rest = () => words.slice(0, words.length - pairs.length * 2)

  while (rest().length > 2) {
    const pair = readSolutePair(rest().at(-2)!, rest().at(-1)!)
    if (!pair) break
    pairs.push(pair)
  }
  // Give back what may belong to the name, the amount or the ABV.
  while (pairs.length > 0 && !isCertain(pairs, rest())) pairs.pop()
  return { pairs, rest: rest() }
}

/** Whether the first pair after the name, amount and ABV can only be sugar or acid. */
function isCertain(pairs: SolutePair[], before: string[]) {
  const { unit, isNumberFirst } = pairs.at(-1)!
  if (unit === 'g/l') return true
  if (!hasAmount(before)) return false
  // In "campari 30 25 sugar", 25 is more likely the ABV with the sugar still to come. In
  // "campari 30 25 sugar acid 1" nothing more is coming for sugar, so 25 must be its number.
  const isFollowedByWord = pairs.length > 1 && !pairs.at(-2)!.isNumberFirst
  return !isNumberFirst || unit === 'g' || isFollowedByWord || hasAmountAndAbv(before)
}

/** Reads "sugar 250" or "250 sugar". */
function readSolutePair(first: string, second: string): SolutePair | null {
  const isNumberFirst = readSolute(first) === null
  const [word, value] = isNumberFirst ? [second, first] : [first, second]
  const solute = readSolute(word)
  const match = value.replace(/,+$/, '').match(SOLUTE_VALUE)
  if (!solute || !match) return null

  const unit = match[2]?.toLowerCase() ?? ''
  // A % before the word is the ABV, as in "campari 30 25% sugar 250".
  if (isNumberFirst && unit === '%') return null
  const number = match[1].replace(',', '.')
  // Another unit is kept, so that it can be shown as a mistake and not misread.
  return { solute, text: unit === 'g/l' ? number : number + unit, unit, isNumberFirst }
}

function hasAmountAndAbv(words: string[]) {
  const { volume, abv } = readAmountFirst(words) ?? readAmountLast(words)
  return volume !== null && abv !== null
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
    ...(entry.unfinished ? [`${entry.unfinished} ?`] : []),
  ].join(', ')
}

/** Leaves out what is blank, and an automatic 0, which is not worth reading. */
function describeSolute(label: Solute, value: string, isTypical: boolean) {
  if (value === '' || (isTypical && value === '0')) return []
  if (/[g%]$/.test(value)) return [`${label} must be in g/L, not ${value}`]
  return [`${label} ${value} g/L${isTypical ? ' (typical)' : ''}`]
}
