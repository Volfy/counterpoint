import { SUGAR_ML_PER_G } from './mix.ts'

/**
 * Grams in 1 ml of alcohol and water at 20 °C, for every 5% ABV from 0 to 100%.
 *
 * From Lange's Handbook of Chemistry (10th ed., 1967), as given on Wikipedia's
 * "Ethanol (data page)", and converted from % by weight. Up to 30% it agrees with
 * the OIV's official table (OIV-MA-AS312-02) to 4 decimals. Reading between these
 * steps is within 0.11% of the full table.
 */
const DENSITIES = [
  0.9982, 0.9911, 0.9848, 0.979, 0.9736, 0.9681, 0.9622, 0.9556, 0.948, 0.9396, 0.9302, 0.92,
  0.9092, 0.8977, 0.8856, 0.8728, 0.8593, 0.8449, 0.8292, 0.8114, 0.7893,
]
/**
 * How much 1 g of dissolved acid adds to the volume. Engineering ToolBox's table for
 * citric acid in water at 20 °C gives 0.595 ml at 5% and 0.600 ml at 30%.
 */
const ACID_ML_PER_G = 0.6
const STEP = 100 / (DENSITIES.length - 1)

/**
 * Grams in 1 ml of a liquid, or `null` when no liquid can hold this much alcohol,
 * sugar and acid at once. Sugar and acid take up part of the volume, and the rest is
 * alcohol and water.
 */
export function densityOf(abvPercent: number, sugarGPerL: number, acidGPerL: number) {
  const dissolvedMl = (sugarGPerL * SUGAR_ML_PER_G + acidGPerL * ACID_ML_PER_G) / 1000
  const rest = 1 - dissolvedMl
  const abvOfRest = abvPercent / rest
  if (!(rest > 0 && abvOfRest >= 0 && abvOfRest <= 100)) return null
  return rest * alcoholAndWater(abvOfRest) + (sugarGPerL + acidGPerL) / 1000
}

function alcoholAndWater(abvPercent: number) {
  const below = Math.min(Math.floor(abvPercent / STEP), DENSITIES.length - 2)
  const towardsNext = abvPercent / STEP - below
  return DENSITIES[below] + (DENSITIES[below + 1] - DENSITIES[below]) * towardsNext
}
