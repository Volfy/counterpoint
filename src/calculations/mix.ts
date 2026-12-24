export type Liquid = {
  /** `null` means unknown, which is not the same as 0. */
  volumeMl: number | null
  /** Percent alcohol by volume, 0 to 100. `null` means unknown, which is not the same as 0. */
  abvPercent: number | null
}

export type Mix = {
  /** `null` when any amount is unknown. */
  volumeMl: number | null
  /** `null` when any liquid could add an unknown amount of alcohol. */
  alcoholMl: number | null
  /** `null` when the volume or alcohol is unknown, or when there is no liquid at all. */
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
  let volumeMl: number | null = 0
  let alcoholMl: number | null = 0

  for (const liquid of liquids) {
    assertValid(liquid)
    volumeMl = add(volumeMl, liquid.volumeMl)
    alcoholMl = add(alcoholMl, alcoholIn(liquid))
  }

  const abvPercent =
    volumeMl === null || alcoholMl === null || volumeMl === 0
      ? null
      : (alcoholMl / volumeMl) * 100

  return { volumeMl, alcoholMl, abvPercent }
}

/** Unknown plus anything is unknown. */
function add(a: number | null, b: number | null) {
  return a === null || b === null ? null : a + b
}

function alcoholIn({ volumeMl, abvPercent }: Liquid) {
  // Nothing of any strength, or any amount at 0%, adds no alcohol.
  if (volumeMl === 0 || abvPercent === 0) return 0
  return volumeMl === null || abvPercent === null ? null : (volumeMl * abvPercent) / 100
}

function assertValid({ volumeMl, abvPercent }: Liquid) {
  if (volumeMl !== null && !(volumeMl >= 0 && volumeMl < Infinity)) {
    throw new RangeError(`Volume must be 0 ml or more, got ${volumeMl}`)
  }
  if (abvPercent !== null && !(abvPercent >= 0 && abvPercent <= 100)) {
    throw new RangeError(`ABV must be between 0 and 100%, got ${abvPercent}`)
  }
}
