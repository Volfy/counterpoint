/** Pieces of something solid, in an amount ("10 leaves") or ending a name ("lime leaves"). */
const PIECES = words(`
  leaf leaves sprig sprigs stick sticks pod pods seed seeds berries clove cloves slice slices
  wedge wedges wheel wheels peel peels twist twists zest strip strips piece pieces flower flowers
  petal petals root roots bark bean beans peppercorn peppercorns cherries olives
`)
/** These say how much, and do not belong to a name. */
const MEASURES = words('pinch pinches rim garnish handful handfuls bunch bunches grind grinds')
/** Solid by themselves. */
const SOLIDS = words('salt pepper tajin nutmeg')
/** Amounts that may be of a liquid, and that cannot be turned into ml. */
const VAGUE_MEASURES = words(`
  splash splashes drop drops barspoon barspoons spoon spoons teaspoon teaspoons tsp tablespoon
  tablespoons tbsp shot shots part parts cup cups squeeze float
`)
const DASHES = words('dash dashes')

/** "3", "1/2" or "2-3". */
const COUNT = /^\d+(?:[.,/-]\d+)?$/
const WEIGHT = /^(\d+(?:[.,]\d+)?|[.,]\d+)g$/i

export type NamedAmount = {
  name: string
  /** As typed, such as "10 leaves". */
  amount: string
  /** False when it may still be a liquid, as in "campari 1 splash". */
  isUncounted: boolean
}

/**
 * Reads lines about things that are not liquids, such as "basil 10 leaves", "lime leaves 3",
 * "1 pinch of salt" or "tajin rim". Returns null for everything else, which includes any
 * line ending in an ABV or ml. When unsure it says so, as a wrong guess could hide alcohol.
 */
export function parseNamedAmount(line: string): NamedAmount | null {
  const typed = line
    .trim()
    .replace(/(\d)\s+g(?=[\s,]|$)/gi, '$1g')
    .split(/\s+/)
    .map((word) => word.replace(/,+$/, ''))
  const lower = typed.map((word) => word.toLowerCase())
  const last = lower.at(-1)!

  function read(name: string[], amount: string[], isUncounted = true): NamedAmount | null {
    return name.length > 0 ? { name: name.join(' '), amount: amount.join(' '), isUncounted } : null
  }

  // "2 pinches of salt", "8 mint leaves"
  if (COUNT.test(lower[0])) {
    if (isAmountOf(lower[1], lower.slice(2))) {
      return read(typed.slice(lower[2] === 'of' ? 3 : 2), typed.slice(0, 2))
    }
    return isSolid(lower.slice(1)) ? read(typed.slice(1), typed.slice(0, 1)) : null
  }

  // "basil 10 leaves", "mint 8 big leaves"
  for (const length of [2, 3]) {
    const name = lower.slice(0, -length)
    if (name.length === 0 || !COUNT.test(lower.at(-length)!) || COUNT.test(name.at(-1)!)) continue
    const isUncounted = isAmountOf(last, name)
    if (isUncounted || (length === 2 && VAGUE_MEASURES.has(last))) {
      return read(typed.slice(0, -length), typed.slice(-length), isUncounted)
    }
  }

  // "tajin rim"
  if (MEASURES.has(last)) return read(typed.slice(0, -1), typed.slice(-1))
  // "lemon peel"
  if (isSolid(lower)) return read(typed, [])
  // "lime leaves 3", "tea leaves 10 g"
  if ((COUNT.test(last) || WEIGHT.test(last)) && isSolid(lower.slice(0, -1))) {
    return read(typed.slice(0, -1), [typed.at(-1)!.replace(WEIGHT, '$1 g')])
  }
  return null
}

/** Whether "2 pinches" or "2 dashes" of this is clearly not a liquid. */
function isAmountOf(word: string | undefined, name: string[]) {
  if (word === undefined || name.length === 0) return false
  return PIECES.has(word) || MEASURES.has(word) || (DASHES.has(word) && isSolid(name))
}

function isSolid(name: string[]) {
  const last = name.at(-1)
  if (last === undefined) return false
  // "Root" alone could be a bottle, but "ginger root" is not.
  return SOLIDS.has(last) || (PIECES.has(last) && name.length > 1)
}

function words(text: string) {
  return new Set(text.trim().split(/\s+/))
}
