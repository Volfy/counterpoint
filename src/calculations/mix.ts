export type Liquid = {
  /** `null` means unknown, which is not the same as 0. This goes for every value here. */
  volumeMl: number | null
  /** Percent alcohol by volume, 0 to 100. */
  abvPercent: number | null
  /** Grams in a litre of this liquid. */
  sugarGPerL: number | null
  acidGPerL: number | null
}

/** Sugar added dry, by weight. It is taken to dissolve completely. */
export type DrySugar = {
  sugarG: number | null
}

/** Pure acid added as a powder, by weight. */
export type DryAcid = {
  acidG: number | null
  /** Water held in the powder, as in citric acid monohydrate. */
  waterG?: number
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
 * How much 1 g of dissolved sugar adds to the volume. The USDA sucrose table
 * (Technical Procedures Manual, Appendix XV, May 2025) gives 0.616 ml at 10% sugar
 * and 0.630 ml at 66.7%, in water at 20 °C.
 */
export const SUGAR_ML_PER_G = 0.62

/**
 * The same for acid. In water, 1 g of citric acid adds 0.595 to 0.600 ml (Engineering
 * ToolBox, 5 to 30%, 20 °C), malic about 0.62 ml (AIM website, from Timmermans 1960,
 * 25 °C) and tartaric about 0.56 ml (Kharat 2010, NIST ThermoML, 25 °C). They are close
 * enough to share one figure.
 */
export const ACID_ML_PER_G = 0.6

/**
 * Estimates the volume, strength, sugar and acid of liquids, dry sugar and acid powder mixed together.
 *
 * Volumes are simply added. Real alcohol and water shrink slightly when mixed:
 * negligible in cocktails, but around 2% when strong spirit is diluted with
 * water, as in a homemade liqueur. Sugar and acid are already part of the volume
 * of the liquid they are in, so they add none of their own. Dry sugar and acid powder do.
 */
export function calculateMix(ingredients: readonly (Liquid | DrySugar | DryAcid)[]): Mix {
  let volumeMl: number | null = 0
  let alcoholMl: number | null = 0
  let sugarG: number | null = 0
  let acidG: number | null = 0

  for (const ingredient of ingredients) {
    if ('sugarG' in ingredient) {
      assertAmount('Sugar', ingredient.sugarG, 'g')
      volumeMl = add(volumeMl, scale(ingredient.sugarG, SUGAR_ML_PER_G))
      sugarG = add(sugarG, ingredient.sugarG)
      continue
    }
    if ('acidG' in ingredient) {
      assertAmount('Acid', ingredient.acidG, 'g')
      assertAmount('Water', ingredient.waterG ?? 0, 'g')
      // Close enough to 1 ml per g for the little water there is.
      volumeMl = add(volumeMl, scale(ingredient.acidG, ACID_ML_PER_G))
      volumeMl = add(volumeMl, ingredient.waterG ?? 0)
      acidG = add(acidG, ingredient.acidG)
      continue
    }
    const liquid = ingredient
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

function scale(amount: number | null, factor: number) {
  return amount === null ? null : amount * factor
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
  assertAmount('Volume', volumeMl, 'ml')
  if (abvPercent !== null && !(abvPercent >= 0 && abvPercent <= 100)) {
    throw new RangeError(`ABV must be between 0 and 100%, got ${abvPercent}`)
  }
  for (const [name, value] of [['Sugar', sugarGPerL], ['Acid', acidGPerL]] as const) {
    if (value !== null && !(value >= 0 && value <= MAX_G_PER_L)) {
      throw new RangeError(`${name} must be between 0 and ${MAX_G_PER_L} g/L, got ${value}`)
    }
  }
}

function assertAmount(name: string, amount: number | null, unit: string) {
  if (amount !== null && !(amount >= 0 && amount < Infinity)) {
    throw new RangeError(`${name} must be 0 ${unit} or more, got ${amount}`)
  }
}
