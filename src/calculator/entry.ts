/** Values are kept as typed, so unfinished or impossible ones can be shown and fixed. */
export type Entry = {
  name: string
  volume: string
  abv: string
  /** True while the ABV is an automatic 0% that nobody has confirmed. */
  abvIsDefault: boolean
}

type Value = { kind: 'plain' | 'ml' | '%'; text: string }

const VALUE = /^(-?(?:\d+(?:[.,]\d+)?|[.,]\d+))(ml|%)?$/i
const NO_ALCOHOL = new Set(['water', 'ice', 'juice', 'syrup', 'soda'])

/**
 * Reads a line such as "gin 30 43.1" as a name, an amount in ml and an ABV.
 *
 * Only values at the end count, so "Absinth 66 5ml" keeps 66 in the name. An
 * amount with its unit can also come first, as in "30 ml gin 40%".
 * Returns null when there is nothing to add.
 */
export function parseEntry(line: string): Entry | null {
  // Join "30 ml" into "30ml" so each value is one word.
  const words = line.trim().replace(/(\d)\s+(ml|%)(?=[\s,]|$)/gi, '$1$2').split(/\s+/)
  if (words[0] === '') return null

  const last = words.length > 1 ? readValue(words.at(-1)!) : null
  const previous = last && words.length > 2 ? readValue(words.at(-2)!) : null
  let [volume, abv] = assignValues(previous, last)
  let nameWords = words.slice(0, words.length - (volume === null ? 0 : 1) - (abv === null ? 0 : 1))

  const first = nameWords.length > 1 ? readValue(nameWords[0]) : null
  if (first?.kind === 'ml' && (volume === null || (abv === null && last?.kind === 'plain'))) {
    // With the amount up front, a plain number at the end is the ABV.
    abv ??= volume
    volume = first.text
    nameWords = nameWords.slice(1)
  }

  const name = nameWords.join(' ').replace(/,+$/, '') || line.trim()
  const abvIsDefault = abv === null && isAlcoholFree(name)

  return {
    name: name[0].toUpperCase() + name.slice(1),
    volume: volume ?? '',
    abv: abv ?? (abvIsDefault ? '0' : ''),
    abvIsDefault,
  }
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
export function describeEntry({ name, volume, abv }: Entry) {
  return [
    name,
    volume === '' ? 'no amount' : `${volume} ml`,
    abv === '' ? 'ABV unknown' : `${abv}%`,
  ].join(', ')
}
