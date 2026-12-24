export type Liquid = {
  /** `null` means unknown, which is not the same as 0. This goes for every value here. */
  volumeMl: number | null
  /** Percent alcohol by volume, 0 to 100. */
  abvPercent: number | null
  /** Grams in a litre of this liquid. */
  sugarGPerL: number | null
  acidGPerL: number | null
}

export type Mix = {
  /** `null` when any amount is unknown. */
  volumeMl: number | null
  /** Alcohol, sugar and acid are each `null` when any liquid could add an unknown amount. */
  alcoholMl: number | null
  sugarG: number | null
  acidG: number | null
  /** These are `null` when the total or the volume is unknown, or when there is no liquid. */
  abvPercent: number | null
  sugarGPerL: number | null
  acidGPerL: number | null
}

/** Nothing dissolved can reach this: a litre of solid sugar weighs about 1,590 g. */
export const MAX_G_PER_L = 1600

/**
 * Estimates the volume, strength, sugar and acid of liquids mixed together.
 *
 * Volumes are simply added. Real alcohol and water shrink slightly when mixed:
 * negligible in cocktails, but around 2% when strong spirit is diluted with
 * water, as in a homemade liqueur. Sugar and acid are already part of the volume
 * of the liquid they are in, so they add none of their own.
 */
export function calculateMix(liquids: readonly Liquid[]): Mix {
  let volumeMl: number | null = 0
  let alcoholMl: number | null = 0
  let sugarG: number | null = 0
  let acidG: number | null = 0

  for (const liquid of liquids) {
    assertValid(liquid)
    volumeMl = add(volumeMl, liquid.volumeMl)
    alcoholMl = add(alcoholMl, contentOf(liquid.volumeMl, liquid.abvPercent, 100))
    sugarG = add(sugarG, contentOf(liquid.volumeMl, liquid.sugarGPerL, 1000))
    acidG = add(acidG, contentOf(liquid.volumeMl, liquid.acidGPerL, 1000))
  }

  return {
    volumeMl,
    alcoholMl,
    sugarG,
    acidG,
    abvPercent: concentration(alcoholMl, volumeMl, 100),
    sugarGPerL: concentration(sugarG, volumeMl, 1000),
    acidGPerL: concentration(acidG, volumeMl, 1000),
  }
}

/** Unknown plus anything is unknown. */
function add(a: number | null, b: number | null) {
  return a === null || b === null ? null : a + b
}

/** How much alcohol, sugar or acid a liquid holds, given how much is in `perMl` of it. */
function contentOf(volumeMl: number | null, amount: number | null, perMl: number) {
  // Nothing of any strength, or any amount at 0, adds nothing.
  if (volumeMl === 0 || amount === 0) return 0
  return volumeMl === null || amount === null ? null : (volumeMl * amount) / perMl
}

function concentration(total: number | null, volumeMl: number | null, perMl: number) {
  return volumeMl === null || total === null || volumeMl === 0 ? null : (total / volumeMl) * perMl
}

function assertValid({ volumeMl, abvPercent, sugarGPerL, acidGPerL }: Liquid) {
  if (volumeMl !== null && !(volumeMl >= 0 && volumeMl < Infinity)) {
    throw new RangeError(`Volume must be 0 ml or more, got ${volumeMl}`)
  }
  if (abvPercent !== null && !(abvPercent >= 0 && abvPercent <= 100)) {
    throw new RangeError(`ABV must be between 0 and 100%, got ${abvPercent}`)
  }
  for (const [name, value] of [['Sugar', sugarGPerL], ['Acid', acidGPerL]] as const) {
    if (value !== null && !(value >= 0 && value <= MAX_G_PER_L)) {
      throw new RangeError(`${name} must be between 0 and ${MAX_G_PER_L} g/L, got ${value}`)
    }
  }
}
