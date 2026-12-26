import type { PlainUnit } from './plain-unit.ts'

/** Pieces there can be many of, so "mint leaves 20" is not a slip for ml. */
const SMALL_PIECES = words('leaves seeds berries cloves flowers petals beans peppercorns')
/** Pieces of something solid, in an amount ("2 slices") or ending a name ("orange peel"). */
const PIECES = new Set([
  ...SMALL_PIECES,
  ...words(`
    leaf seed clove flower petal bean peppercorn sprig sprigs stick sticks pod pods slice slices
    wedge wedges wheel wheels peel peels twist twists zest strip strips piece pieces root roots
    bark cherries olives
  `),
])
/** These say how much, and do not belong to a name. */
const MEASURES = words('pinch pinches handful handfuls bunch bunches grind grinds')
/** The same, but never with a number: "gin 30 garnish" is 30 ml of gin. */
const PLACES = words('rim garnish')
/** Solid by themselves. */
const SOLIDS = words('salt pepper tajin nutmeg')
/** Could be a bottle when alone. */
const MAYBE_ALONE = words('root roots bark flower')
/** Could end the name of a bottle, such as Three Olives or Absolut Pepper. */
const MAYBE_BOTTLES = words('olives cherries pepper')
const DASHES = words('dash dashes')
const DESCRIPTIONS = words('big large small thin long fresh dried whole')
/**
 * Never left out by themselves. A safety net for common names only, until saved ingredients
 * can tell what a name is.
 */
const ALCOHOL = words(`
  gin vodka whisky whiskey bourbon rye scotch tequila mezcal rum rhum cachaca cachaça brandy cognac
  armagnac calvados pisco grappa absinthe aquavit sake soju baijiu liqueur schnapps vermouth amaro
  fernet campari aperol cynar cointreau curacao curaçao chartreuse maraschino amaretto limoncello
  sherry port madeira wine champagne prosecco cava beer cider bitters tincture
`)
/** Amounts that cannot be turned into ml, and may be of a liquid. */
export const VAGUE_MEASURES = words(`
  splash splashes drop drops barspoon barspoons spoon spoons teaspoon teaspoons tsp tablespoon
  tablespoons tbsp shot shots part parts squeeze float
`)

/** "3", ".5", "1/2" or "2-3". */
const COUNT = /^(?:\d+(?:[.,/–-]\d+)?|[.,]\d+)$/
const PLAIN_NUMBER = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/
const WEIGHT = /^(\d+(?:[.,]\d+)?|[.,]\d+)g$/i
const HAS_DIGIT = /[\d¼-¾⅐-⅞]/
const LIQUID_VALUE = /[\d¼-¾⅐-⅞]\s*(?:%|(?:mls?|cl|oz)(?![a-z]))/i
/** A plain number above this looks more like ml than like a count. */
const MAX_COUNT = 10

/** `amount` is as typed, such as "10 leaves". */
export type NamedAmount = { name: string; amount: string }

/**
 * Reads lines about things that are not liquids, such as "basil 10 leaves", "lime leaves 3",
 * "1 pinch of salt" or "tajin rim". Returns null unless every part of the line fits, as
 * leaving out "60 gin lemon twist" would hide alcohol. The list then asks.
 */
export function parseNamedAmount(line: string, plainUnit: PlainUnit): NamedAmount | null {
  if (LIQUID_VALUE.test(line)) return null

  const typed = line
    .trim()
    .replace(/^an?\s+(?=\S)/i, '')
    .replace(/(\d)\s+g(?=[\s,]|$)/gi, '$1g')
    .split(/\s+/)
    .map((word) => word.replace(/,+$/, ''))
  const lower = typed.map((word) => word.toLowerCase())
  const [first, second] = lower
  const last = lower.at(-1)!

  function read(name: string[], amount: string[]): NamedAmount | null {
    // A number left in the name may be the ml or ABV of a liquid, as in "gin 30 40 rim".
    if (name.length === 0 || name.some((word) => HAS_DIGIT.test(word) || ALCOHOL.has(word.toLowerCase()))) return null
    return { name: name.join(' '), amount: amount.join(' ').replace(WEIGHT, '$1 g') }
  }
  const afterOf = (index: number) => (lower[index] === 'of' ? index + 1 : index)

  // "2 pinches of salt", "8 mint leaves", "2g salt"
  if (isNumber(first)) {
    const name = afterOf(2)
    if (COUNT.test(first) && isAmountOf(first, second, lower.slice(name))) {
      return read(typed.slice(name), typed.slice(0, 2))
    }
    if (VAGUE_MEASURES.has(second)) return null
    return isCountOf(first, lower.slice(afterOf(1))) ? read(typed.slice(afterOf(1)), [typed[0]]) : null
  }

  // "handful of mint", "dash of salt"
  if (second === 'of') {
    const isAmount = PIECES.has(first) || MEASURES.has(first)
    if (isAmount || (DASHES.has(first) && isSolid(lower.slice(2)))) return read(typed.slice(2), [typed[0]])
  }

  // "basil 10 leaves", "mint 8 big leaves"
  const length = DESCRIPTIONS.has(lower.at(-2)!) ? 3 : 2
  const count = lower.at(-length)
  if (count && COUNT.test(count) && isAmountOf(count, last, lower.slice(0, -length))) {
    return read(typed.slice(0, -length), typed.slice(-length))
  }

  const before = lower.slice(0, -1)
  // "tajin rim", "salt dash"
  if (MEASURES.has(last) || PLACES.has(last) || (DASHES.has(last) && isSolid(before))) {
    return read(typed.slice(0, -1), typed.slice(-1))
  }
  // "lime leaves 3", "tea leaves 10 g"
  if (isNumber(last)) {
    const amount = plainUnit === 'g' && PLAIN_NUMBER.test(last) ? `${last}g` : last
    return isCountOf(amount, before) ? read(typed.slice(0, -1), [amount]) : null
  }
  // "lemon peel"
  return isSolid(lower) ? read(typed, []) : null
}

/** Whether it is worth asking if this is a liquid, even if it may be a bottle. */
export function soundsSolid(name: string) {
  const all = name.toLowerCase().split(/[\s,]+/).filter(Boolean)
  if (namesAlcohol(name)) return false
  const last = all.at(-1) ?? ''
  const isPiece = (word: string) => [PIECES, MEASURES, PLACES].some((set) => set.has(word))
  return all.some(isPiece) || SOLIDS.has(last) || last === 'cherry' || last === 'olive'
}

/** Whether a name has a common spirit or other drink with alcohol in it. */
export function namesAlcohol(name: string) {
  return name.toLowerCase().split(/[\s,]+/).some((word) => ALCOHOL.has(word))
}

/** Whether "2 pinches" or "2 dashes" of this is clearly not a liquid. */
function isAmountOf(count: string, word: string | undefined, name: string[]) {
  if (word === undefined || name.length === 0) return false
  // In "campari 45 twist", 45 is more likely ml.
  if (PIECES.has(word)) return SMALL_PIECES.has(word) || !isLarge(count)
  return MEASURES.has(word) || (DASHES.has(word) && isSolid(name))
}

/** Whether a plain number or weight with this name is clearly not of a liquid. */
function isCountOf(number: string, name: string[]) {
  return isSolid(name) && (WEIGHT.test(number) || !isLarge(number) || SMALL_PIECES.has(name.at(-1)!))
}

/** Longer names, such as "campari orange peel", may hold a liquid too. */
function isSolid(name: string[]) {
  const [last, ...others] = name.filter((word) => !DESCRIPTIONS.has(word)).reverse()
  if (last === undefined || others.length > 1) return false
  if (MAYBE_BOTTLES.has(last)) return others.length === 0
  return SOLIDS.has(last) || (PIECES.has(last) && (others.length > 0 || !MAYBE_ALONE.has(last)))
}

function isNumber(word: string) {
  return COUNT.test(word) || WEIGHT.test(word)
}

function isLarge(count: string) {
  return Number.parseFloat(count.replace(',', '.')) > MAX_COUNT
}

function words(text: string) {
  return new Set(text.trim().split(/\s+/))
}
