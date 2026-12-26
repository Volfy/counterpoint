import type { PlainUnit } from './plain-unit.ts'
import { typicalFor } from './typical.ts'
import { namesAlcohol, parseNamedAmount, VAGUE_MEASURES } from './uncounted.ts'

/** Values are kept as typed, so unfinished or impossible ones can be shown and fixed. */
export type Entry = {
  name: string
  amount: string
  unit: Unit
  /** False for things such as leaves and rims. Their amount can be any text. */
  isCounted: boolean
  /** True once it has been in dashes, so that the unit can be changed back to them. */
  hasDashes: boolean
  abv: string
  /** True until someone gives or clears the ABV. Until then it follows the name: 0% or blank. */
  abvIsDefault: boolean
  /** In g/L. */
  sugar: string
  acid: string
  /** True while the value was filled in from the name and not typed. */
  sugarIsTypical: boolean
  acidIsTypical: boolean
  /** Typed at the end of the line without a number yet. */
  unfinished?: Solute
  /** What was typed after dry sugar or acid powder, which have no use for it. */
  ignored?: string
}

export type Unit = 'ml' | 'g' | 'dash'

export type Solute = 'sugar' | 'acid'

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
 * Reads a line about anything. Returns null when there is nothing to add. `plainUnit` is
 * what an amount without a unit is in.
 */
export function parseEntry(line: string, plainUnit: PlainUnit = 'ml'): Entry | null {
  const named = parseNamedAmount(inGrams(line), plainUnit)
  if (named) {
    const { name, amount } = named
    // A pinch or a rim of sugar is small enough to leave out, but "sugar 4 pieces" is not.
    const isTooMuch = usualUnit(name) === 'g' && !/^(\S+ )?(pinch(es)?|grinds?|dash(es)?|rim|garnish)$/i.test(amount)
    return { ...parseCounted(name, plainUnit)!, unit: isTooMuch ? 'g' : 'ml', amount, isCounted: isTooMuch }
  }
  return parseMeasure(line) ?? parseCounted(line, plainUnit)
}

const MEASURE = new RegExp(
  // "1 1/2", "1/2", "2-3" or "2". In "Absinth 66 1/2 dash", 66 belongs to the name.
  '(?<![\\d.,/–-])((?:1?\\d\\s+)?\\d+/\\d+|\\d+[–-]\\d+|\\d+(?:[.,]\\d+)?|[.,]\\d+)' +
    `\\s*(dash(?:es)?|${[...VAGUE_MEASURES].join('|')})(?:\\s+of)?(?=[\\s,]|$)`,
  'i',
)
/** "a dash of campari", "campari dash" or "campari dash 25". */
const ONE_MEASURE =
  /^\s*(?:an?\s+)?(dash|splash|barspoon|squeeze)\s+of(?=\s+\S)|(?<=\S\s+)(dash|splash|barspoon|squeeze)(?=\s*$|\s+[\d.,]+%?(?:\s|$))/i

/** Reads dashes and splashes as if they were 1 ml, and then puts them back. */
function parseMeasure(line: string): Entry | null {
  const [, count, counted] = line.match(MEASURE) ?? []
  const [, first, last] = (!count && line.match(ONE_MEASURE)) || []
  const measure = counted ?? first ?? last
  if (!measure) return null

  const inMl = line.replace(count ? MEASURE : ONE_MEASURE, '1ml')
  const entry = /^\s*\S+\s*$/.test(inMl) ? null : parseCounted(inMl, 'ml')
  // In "gin 2 dashes orange peel" it is not where an amount can be.
  if (entry?.amount !== '1' || /(^|\s)1ml\b/.test(entry.name)) return null

  if (/^dash/i.test(measure)) {
    return { ...entry, amount: count?.replace(',', '.') ?? '1', unit: 'dash', hasDashes: true }
  }
  return { ...entry, amount: count ? `${count} ${measure}` : measure }
}

/**
 * Reads a line such as "gin 30 43.1" as a name, an amount and an ABV. A plain amount
 * is in `plainUnit`, except for sugar and acid powders, which are in g.
 *
 * Only values at the end count, so "Absinth 66 5ml" keeps 66 in the name. An
 * amount with its unit can also come first, as in "30 ml gin 40%". The ABV then
 * needs its %, so "5 ml Absinth 66" keeps 66 in the name too.
 *
 * Sugar and acid in g/L can follow, as in "campari 30 25 sugar 250" or
 * "campari 30 25 250 sugar". The ABV can also come after them.
 */
function parseCounted(line: string, plainUnit: PlainUnit): Entry | null {
  const allWords = inGrams(line)
    .trim()
    // Join "30 ml" into "30ml" so each value is one word.
    .replace(/(\d)\s+(ml|g\/l|g|%)(?=[\s,]|$)/gi, '$1$2')
    .split(/\s+/)
  if (allWords[0] === '') return null

  const { words, solutes, unfinished } = readSolutes(withLateValueMoved(allWords))
  const { nameWords, amount, abv } = readAmountFirst(words) ?? readAmountLast(words)
  const name = nameWords.join(' ').replace(/,+$/, '') || line.trim()
  const typical = typicalFor(name)
  const named = {
    name: name[0].toUpperCase() + name.slice(1),
    amount: amount?.text ?? '',
    unit: readUnit(amount, name, plainUnit),
    isCounted: true,
    hasDashes: false,
  }

  if (drySolute(named)) {
    const ignored = [
      abv !== null && `${abv}%`,
      solutes.sugar !== undefined && `sugar ${solutes.sugar}`,
      solutes.acid !== undefined && `acid ${solutes.acid}`,
      unfinished,
    ].filter(Boolean)
    return {
      ...named,
      abv: '',
      abvIsDefault: true,
      sugar: '',
      acid: '',
      sugarIsTypical: false,
      acidIsTypical: false,
      ...(ignored.length > 0 && { ignored: ignored.join(' and ') }),
    }
  }

  return {
    ...named,
    abv: abv ?? (isAlcoholFree(name) ? '0' : ''),
    abvIsDefault: abv === null,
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

function readUnit(amount: Value | null, name: string, plainUnit: PlainUnit): Unit {
  if (amount?.unit === 'ml' || amount?.unit === 'g') return amount.unit
  return usualUnit(name, plainUnit)
}

/** What a plain number means for this name. */
export function usualUnit(name: string, plainUnit: PlainUnit = 'ml'): Unit {
  if (isPlainSugar(name) || isAcidPowder(name)) return 'g'
  // "campari sugar 250" is more likely missing an amount than 250 g of dry sugar.
  return isSugar(name) && namesAlcohol(name) ? 'ml' : plainUnit
}

/**
 * Puts an ABV or amount typed after or between the sugar and acid back before them,
 * so "brandy 300g sugar 0 40 acid 0" reads as "brandy 300g 40% sugar 0 acid 0".
 */
function withLateValueMoved(allWords: string[]) {
  let { rest: words } = takeSolutePairs(allWords)
  // In "brandy 300g sugar 0 40% acid" the number for acid is still to come.
  if (words.length > 1 && readSolute(words.at(-1)!)) words = words.slice(0, -1)
  const last = readValue(words.at(-1)!)
  if (!last) return allWords

  const { pairs, rest } = takeSolutePairs(words.slice(0, -1))
  if (pairs.length === 0) return allWords
  const { amount, abv } = readAmountFirst(rest) ?? readAmountLast(rest)
  const isAbv = amount !== null && abv === null && !hasAmountUnit(last)
  const isAmount = amount === null && hasAmountUnit(last)
  if (!isAbv && !isAmount) return allWords
  return [
    ...rest,
    isAbv ? `${last.text}%` : words.at(-1)!,
    ...words.slice(rest.length, -1),
    ...allWords.slice(words.length),
  ]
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
function isSugar(name: string) {
  return /(^|\s)sugar$/i.test(name.trim())
}

/** Nobody means ml here. Other names, such as "Campari sugar", are more likely a mistake. */
function isPlainSugar(name: string) {
  const words = name.toLowerCase().split(/\s+/)
  return isSugar(name) && words.slice(0, -1).every((word) => SUGAR_KINDS.has(word))
}

/** Acids sold as a pure powder. Others, such as lactic, are often liquids. */
function isAcidPowder(name: string) {
  return /^((anhydrous|powdered|pure)\s+)*((dl|d|l)-)?(citric|malic|tartaric)\s+acid(\s+(anhydrous|monohydrate|powder))*$/i.test(
    name.trim(),
  )
}

/** Whether a name is the kind of citric acid that holds some water. */
export function isMonohydrate(name: string) {
  return /\bcitric\s.*\bmonohydrate\b/i.test(name)
}

/** Whether a name is taken to mean 0% when no ABV is given. */
export function isAlcoholFree(name: string) {
  return typicalFor(name)?.abv === '0' || NO_ALCOHOL.has(name.toLowerCase().split(' ').at(-1)!)
}

/** An amount, or sugar or acid, left in a name because the line could not be read, such as "300g". */
export function findValueInName(name: string) {
  return name.match(/(?:^|\s)(-?[\d.,]*\d(?:ml|g|%)|(?:sugar|acid) [\d.,]*\d(?:g\/l)?)(?=[\s,]|$)/i)?.[1] ?? null
}

/** What a dry ingredient is made of, or `null` if this is a liquid. */
export function drySolute({ name, unit }: Pick<Entry, 'name' | 'unit'>): Solute | null {
  if (unit !== 'g') return null
  if (isSugar(name)) return 'sugar'
  return isAcidPowder(name) ? 'acid' : null
}

export function formatMl(ml: number) {
  return `${Number(ml.toFixed(1))} ml`
}
