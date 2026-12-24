export type Liquid = {
  volumeMl: number
  /** Percent alcohol by volume, 0 to 100. `null` means unknown, which is not the same as 0. */
  abvPercent: number | null
}

export type Mix = {
  volumeMl: number
  /** `null` when any liquid above 0 ml has an unknown ABV. */
  alcoholMl: number | null
  /** `null` when `alcoholMl` is unknown, or when there is no liquid at all. */
  abvPercent: number | null
}

/**
 * Estimates the volume and strength of liquids mixed together.
 *
 * Volumes are simply added. Real alcohol and water shrink slightly when mixed:
 * negligible in cocktails, but around 2% when strong spirit is diluted with
 * water, as in a homemade liqueur.
 */
export function calculateMix(liquids: readonly Liquid[]): Mix {
  let volumeMl = 0
  let alcoholMl: number | null = 0

  for (const liquid of liquids) {
    assertValid(liquid)
    // 0 ml adds no alcohol, even when its ABV is unknown.
    if (liquid.volumeMl === 0) continue

    volumeMl += liquid.volumeMl
    alcoholMl =
      alcoholMl === null || liquid.abvPercent === null
        ? null
        : alcoholMl + (liquid.volumeMl * liquid.abvPercent) / 100
  }

  const abvPercent =
    alcoholMl === null || volumeMl === 0 ? null : (alcoholMl / volumeMl) * 100

  return { volumeMl, alcoholMl, abvPercent }
}

function assertValid({ volumeMl, abvPercent }: Liquid) {
  if (!Number.isFinite(volumeMl) || volumeMl < 0) {
    throw new RangeError(`Volume must be 0 ml or more, got ${volumeMl}`)
  }
  if (abvPercent !== null && !(abvPercent >= 0 && abvPercent <= 100)) {
    throw new RangeError(`ABV must be between 0 and 100%, got ${abvPercent}`)
  }
}
