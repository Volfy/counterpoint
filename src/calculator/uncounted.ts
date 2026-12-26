/** Pieces there can be many of, so "mint 20 leaves" is not a slip for ml. */
const SMALL_PIECES = words(`
  leaf leaves seed seeds berries clove cloves flower flowers petal petals bean beans
  peppercorn peppercorns
`)
/** Pieces of something solid, in an amount ("2 slices") or ending a name ("orange peel"). */
const PIECES = new Set([
  ...SMALL_PIECES,
  ...words(`
    sprig sprigs stick sticks pod pods slice slices wedge wedges wheel wheels peel peels twist
    twists zest strip strips piece pieces root roots bark cherries olives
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
/** Amounts that may be of a liquid, and that cannot be turned into ml. */
const VAGUE_MEASURES = words(`
  splash splashes drop drops barspoon barspoons spoon spoons teaspoon teaspoons tsp tablespoon
  tablespoons tbsp shot shots part parts cup cups squeeze float
`)
const DASHES = words('dash dashes')
const SIZES = words('big large small thin long fresh whole')

/** "3", "1/2" or "2-3". */
const COUNT = /^\d+(?:[.,/–-]\d+)?$/
const WEIGHT = /^(\d+(?:[.,]\d+)?|[.,]\d+)g$/i
/** A plain number above this looks more like ml than like a count. */
const MAX_COUNT = 10

export type NamedAmount = {
  name: string
  /** As typed, such as "10 leaves". */
  amount: string
  /** False when it may still be a liquid, as in "campari 1 splash". */
  isUncounted: boolean
}

/**
 * Reads lines about things that are not liquids, such as "basil 10 leaves", "lime leaves 3",
 * "1 pinch of salt" or "tajin rim". Returns null for everything else, which includes any line
 * with an ABV or ml in it. When unsure it says so, as a wrong guess could hide alcohol.
 */
export function parseNamedAmount(line: string): NamedAmount | null {
  if (/\d\s*(?:ml|cl|oz|%)(?=[\s,]|$)/i.test(line)) return null

  const typed = line
    .trim()
    .replace(/^an?\s+(?=\S)/i, '')
    .replace(/(\d)\s+g(?=[\s,]|$)/gi, '$1g')
    .split(/\s+/)
    .map((word) => word.replace(/,+$/, ''))
  const lower = typed.map((word) => word.toLowerCase())
  const [first, second] = lower
  const last = lower.at(-1)!

  function read(name: string[], amount: string[], isUncounted = true): NamedAmount | null {
    // A number left in the name may be the ml or ABV of a liquid, as in "gin 30 40 lemon twist".
    if (name.length === 0 || (isUncounted && name.some(isNumber))) return null
    return {
      name: name.join(' '),
      amount: amount.join(' ').replace(WEIGHT, '$1 g'),
      isUncounted,
    }
  }
  const nameFrom = (index: number) => (lower[index] === 'of' ? index + 1 : index)

  // "2 pinches of salt", "8 mint leaves", "2g salt", "1 splash of soda"
  if (isNumber(first)) {
    const named = nameFrom(2)
    if (COUNT.test(first) && isAmountOf(first, second, lower.slice(named))) {
      return read(typed.slice(named), typed.slice(0, 2))
    }
    if (COUNT.test(first) && VAGUE_MEASURES.has(second)) {
      return read(typed.slice(named), typed.slice(0, 2), false)
    }
    const rest = lower.slice(nameFrom(1))
    const isSure = isSolid(rest) && !(mayBeBottle(rest) && isLarge(first))
    return isSure ? read(typed.slice(nameFrom(1)), typed.slice(0, 1)) : null
  }

  // "handful of mint", "splash of soda"
  if (second === 'of' && !lower.some(isNumber)) {
    if (PIECES.has(first) || MEASURES.has(first)) return read(typed.slice(2), typed.slice(0, 1))
    if (VAGUE_MEASURES.has(first)) return read(typed.slice(2), typed.slice(0, 1), false)
  }

  // "basil 10 leaves", "mint 8 big leaves"
  const length = SIZES.has(lower.at(-2)!) ? 3 : 2
  const count = lower.at(-length)
  const named = lower.slice(0, -length)
  if (count !== undefined && COUNT.test(count) && named.length > 0 && !COUNT.test(named.at(-1)!)) {
    const isUncounted = isAmountOf(count, last, named)
    if (isUncounted || VAGUE_MEASURES.has(last)) {
      return read(typed.slice(0, -length), typed.slice(-length), isUncounted)
    }
  }

  const before = lower.slice(0, -1)
  // "tajin rim", "salt dash"
  if (MEASURES.has(last) || PLACES.has(last) || (DASHES.has(last) && isSolid(before))) {
    return read(typed.slice(0, -1), typed.slice(-1))
  }
  // "lemon peel"
  if (isSolid(lower) && !mayBeBottle(lower)) return read(typed, [])
  // "lime leaves 3", "tea leaves 10 g"
  if (isNumber(last) && isSolid(before)) {
    const isSure = !isLarge(last) || (WEIGHT.test(last) && !mayBeBottle(before))
    if (isSure) return read(typed.slice(0, -1), typed.slice(-1))
  }
  return null
}

/** Whether a name sounds solid enough to ask about, even if it may be a bottle. */
export function soundsSolid(name: string) {
  const last = name.trim().toLowerCase().split(/\s+/).at(-1)!
  return [PIECES, SOLIDS, MEASURES, PLACES, words('cherry olive')].some((set) => set.has(last))
}

/** Whether "2 pinches" or "2 dashes" of this is clearly not a liquid. */
function isAmountOf(count: string, word: string | undefined, name: string[]) {
  if (word === undefined || name.length === 0) return false
  // In "gin 45 twist", 45 is more likely ml.
  if (PIECES.has(word)) return SMALL_PIECES.has(word) || !isLarge(count)
  return MEASURES.has(word) || (DASHES.has(word) && isSolid(name))
}

function isSolid(name: string[]) {
  const last = name.at(-1)
  if (last === undefined) return false
  return SOLIDS.has(last) || (PIECES.has(last) && (name.length > 1 || !MAYBE_ALONE.has(last)))
}

function mayBeBottle(name: string[]) {
  return name.length > 1 && MAYBE_BOTTLES.has(name.at(-1)!)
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
