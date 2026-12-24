import { dissolvedSugarMl } from '@/calculations/mix'
import { typicalFor } from './typical.ts'

/** Values are kept as typed, so unfinished or impossible ones can be shown and fixed. */
export type Entry = {
  name: string
  amount: string
  /** Only sugar can be worked out from g so far. */
  unit: Unit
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
  /** What was typed after dry sugar, which has no use for it. */
  ignored?: string
}

export type Unit = 'ml' | 'g'

type Solute = 'sugar' | 'acid'

type Value = { unit: Unit | '%' | null; text: string }

const SOLUTE_VALUE = /^(-?(?:\d+(?:[.,]\d+)?|[.,]\d+))(g\/l|g|%)?$/i
const VALUE = /^(-?(?:\d+(?:[.,]\d+)?|[.,]\d+))(ml|g|%)?$/i
const NO_ALCOHOL = new Set(['water', 'ice', 'juice', 'syrup', 'soda'])
const SUGAR_KINDS = new Set(
  'light dark white brown raw cane beet caster castor granulated golden icing powdered demerara muscovado turbinado palm coconut'.split(
    ' ',
  ),
)

/**
 * Reads a line such as "gin 30 43.1" as a name, an amount and an ABV. A plain amount
 * is in ml, except for sugar, which is in g.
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
  const allWords = inGrams(line)
    .trim()
    // Join "30 ml" into "30ml" so each value is one word.
    .replace(/(\d)\s+(ml|g\/l|g|%)(?=[\s,]|$)/gi, '$1$2')
    .split(/\s+/)
  if (allWords[0] === '') return null

  const { words, solutes, unfinished } = readSolutes(allWords)
  const { nameWords, amount, abv } = readAmountFirst(words) ?? readAmountLast(words)
  const name = nameWords.join(' ').replace(/,+$/, '') || line.trim()
  const abvIsDefault = abv === null && isAlcoholFree(name)
  const typical = typicalFor(name)
  const named = {
    name: name[0].toUpperCase() + name.slice(1),
    amount: amount?.text ?? '',
    unit: readUnit(amount, name),
  }

  if (isDrySugar(named)) {
    const ignored = [
      abv !== null && `${abv}%`,
      solutes.sugar !== undefined && `sugar ${solutes.sugar}`,
      solutes.acid !== undefined && `acid ${solutes.acid}`,
      unfinished,
    ].filter(Boolean)
    return {
      ...named,
      abv: '',
      abvIsDefault: false,
      sugar: '',
      acid: '',
      sugarIsTypical: false,
      acidIsTypical: false,
      ...(ignored.length > 0 && { ignored: ignored.join(' and ') }),
    }
  }

  return {
    ...named,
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

/** Turns "1.5 kg" and "20 grams" into "1500g" and "20g". */
export function inGrams(text: string) {
  return text
    .replace(/(\d+(?:[.,]\d+)?|[.,]\d+)\s*kg(?=[\s,]|$)/gi, (_, kg: string) => {
      const grams = Number(kg.replace(',', '.')) * 1000
      // Rounding hides what computers get wrong, such as 1100.0000000000002.
      return `${Number(grams.toFixed(3))}g`
    })
    .replace(/(\d)\s*(?:grams?|gr)(?=[\s,]|$)/gi, '$1g')
}

function readUnit(amount: Value | null, name: string): Unit {
  if (amount?.unit === 'ml' || amount?.unit === 'g') return amount.unit
  return isPlainSugar(name) ? 'g' : 'ml'
}

/**
 * Takes sugar and acid off the end of a line. Without g/L they only count after an
 * amount, so "brown sugar 20" is 20 g of brown sugar.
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
  const { amount, abv } = readAmountFirst(words) ?? readAmountLast(words)
  return amount !== null && abv !== null
}

function hasAmount(words: string[]) {
  return words.length > 1 && (readValue(words.at(-1)!) !== null || hasAmountUnit(readValue(words[0])))
}

function readSolute(word: string): Solute | null {
  const text = word.toLowerCase().replace(/,+$/, '')
  return text === 'sugar' || text === 'acid' ? text : null
}

function readAmountFirst([first, ...rest]: string[]) {
  const amount = readValue(first)
  if (!hasAmountUnit(amount) || rest.length === 0) return null

  const last = rest.length > 1 ? readValue(rest.at(-1)!) : null
  return last?.unit === '%'
    ? { nameWords: rest.slice(0, -1), amount, abv: last.text }
    : { nameWords: rest, amount, abv: null }
}

function readAmountLast(words: string[]) {
  const last = words.length > 1 ? readValue(words.at(-1)!) : null
  const previous = last && words.length > 2 ? readValue(words.at(-2)!) : null
  const [amount, abv] = assignValues(previous, last)
  const used = (amount ? 1 : 0) + (abv ? 1 : 0)
  return { nameWords: words.slice(0, words.length - used), amount, abv: abv?.text ?? null }
}

function readValue(word: string): Value | null {
  const match = word.replace(/,+$/, '').match(VALUE)
  if (!match) return null
  const unit = (match[2]?.toLowerCase() ?? null) as Value['unit']
  return { unit, text: match[1].replace(',', '.') }
}

function hasAmountUnit(value: Value | null) {
  return value?.unit === 'ml' || value?.unit === 'g'
}

/** Decides which of the last two values is the amount and which is the ABV. */
function assignValues(
  previous: Value | null,
  last: Value | null,
): [amount: Value | null, abv: Value | null] {
  if (!last) return [null, null]

  if (hasAmountUnit(last)) return [last, previous?.unit === '%' ? previous : null]
  if (last.unit === '%') return [previous?.unit === '%' ? null : previous, last]
  if (!previous) return [last, null]
  return previous.unit === '%' ? [last, previous] : [previous, last]
}

/** Whether a name is sugar itself, such as "brown sugar". */
export function isSugar(name: string) {
  return /(^|\s)sugar$/i.test(name.trim())
}

/** Nobody means ml here. Other names, such as "Campari sugar", are more likely a mistake. */
function isPlainSugar(name: string) {
  const words = name.toLowerCase().split(/\s+/)
  return isSugar(name) && words.slice(0, -1).every((word) => SUGAR_KINDS.has(word))
}

/** Whether a name is taken to mean 0% when no ABV is given. */
export function isAlcoholFree(name: string) {
  return NO_ALCOHOL.has(name.toLowerCase().split(' ').at(-1)!)
}

/** Says how a line was read, such as "Gin, 30 ml, 43.1%". */
export function describeEntry(entry: Entry) {
  const { name, amount, unit, abv } = entry
  const amountText = amount === '' ? 'no amount' : `${amount} ${unit}`
  if (isDrySugar(entry)) {
    const addedMl = describeAddedMl(Number(amount))
    return [
      name,
      amountText,
      amount !== '' && addedMl,
      entry.ignored && `ignoring ${entry.ignored}`,
    ]
      .filter(Boolean)
      .join(', ')
  }
  return [
    name,
    unit === 'g' ? `${amountText} (${ONLY_SUGAR_IN_G})` : amountText,
    abv === '' ? 'ABV unknown' : `${abv}%`,
    ...describeSolute('sugar', entry.sugar, entry.sugarIsTypical),
    ...describeSolute('acid', entry.acid, entry.acidIsTypical),
    ...(entry.unfinished ? [`${entry.unfinished} ?`] : []),
  ].join(', ')
}

export const ONLY_SUGAR_IN_G = 'only sugar can be in g for now'

export function isDrySugar({ name, unit }: Pick<Entry, 'name' | 'unit'>) {
  return unit === 'g' && isSugar(name)
}

/** Says what dissolved sugar does to the volume, such as "adds 62 ml". */
export function describeAddedMl(sugarG: number) {
  const ml = dissolvedSugarMl(sugarG)
  return ml !== null && ml >= 0 && ml < Infinity ? `adds ${Number(ml.toFixed(1))} ml` : null
}

/** Leaves out what is blank, and an automatic 0, which is not worth reading. */
function describeSolute(label: Solute, value: string, isTypical: boolean) {
  if (value === '' || (isTypical && value === '0')) return []
  if (/[g%]$/.test(value)) return [`${label} must be in g/L, not ${value}`]
  return [`${label} ${value} g/L${isTypical ? ' (typical)' : ''}`]
}
