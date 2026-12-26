/** What a number without a unit means, as in "brandy 300". */
export type PlainUnit = 'ml' | 'g'

const STORAGE_KEY = 'plain-unit'

export function savedPlainUnit(): PlainUnit {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'g' ? 'g' : 'ml'
  } catch {
    return 'ml'
  }
}

export function savePlainUnit(unit: PlainUnit) {
  try {
    localStorage.setItem(STORAGE_KEY, unit)
  } catch {
    // Storage can be blocked; the choice still holds for this visit.
  }
}
