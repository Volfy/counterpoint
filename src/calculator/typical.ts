export type Typical = {
  /** Only given for liquids without alcohol. The strength of a spirit depends on the bottle. */
  abv?: '0'
  sugar: string
  acid: string
}

/**
 * Typical ABV, and sugar and acid in g/L. Only add values that have a source.
 *
 * - Syrups are by weight, from the USDA sucrose table (Technical Procedures
 *   Manual, Appendix XV, May 2025): 50% and 66.7% sugar at 20 °C.
 * - Juice acid is citric acid in fresh juice, from Penniston et al. 2008
 *   (PMC2637791). Juice sugar is from USDA food data, about 2.5 and 1.7 g per 100 g.
 * - Honey is 82.1% sugar and 339 g a cup (1.433 g/ml) in USDA food data, and 0.57% acid
 *   in USDA's survey of American honeys (White et al. 1962).
 * - Plain spirits are distilled, which leaves sugar and acid behind. Rum is left
 *   out because it is often sweetened.
 */
export const typicalValues: (Typical & { names: string[] })[] = [
  {
    names: ['water', 'soda water', 'sparkling water', 'ice', 'melted ice'],
    abv: '0',
    sugar: '0',
    acid: '0',
  },
  { names: ['gin', 'vodka', 'whisky', 'whiskey', 'tequila', 'mezcal'], sugar: '0', acid: '0' },
  { names: ['lemon juice'], abv: '0', sugar: '25', acid: '48' },
  { names: ['lime juice'], abv: '0', sugar: '17', acid: '46' },
  { names: ['1:1 syrup', 'simple syrup'], abv: '0', sugar: '615', acid: '0' },
  { names: ['2:1 syrup'], abv: '0', sugar: '885', acid: '0' },
  {
    names: [
      'honey',
      'raw honey',
      'runny honey',
      'set honey',
      'clover honey',
      'wildflower honey',
      'acacia honey',
    ],
    abv: '0',
    sugar: '1175',
    acid: '8',
  },
]

/** Needs the whole name to match, so tonic water and sloe gin are not taken as sugar-free. */
export function typicalFor(name: string): Typical | null {
  const wanted = name.trim().toLowerCase().replace(/\s+/g, ' ')
  return typicalValues.find(({ names }) => names.includes(wanted)) ?? null
}
