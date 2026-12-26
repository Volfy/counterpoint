import { describe, expect, test } from 'vitest'
import readme from '../../README.md?raw'
import { describeEntry } from './drink.ts'
import { parseEntry } from './entry.ts'
import { basicExamples, moreExamples } from './entry-examples.ts'
import { typicalValues } from './typical.ts'

test.each([...basicExamples, ...moreExamples])('the guide is right that "$type" reads as "$reads"', ({ type, reads }) => {
  expect(describeEntry(parseEntry(type)!)).toBe(reads)
  expect(readme).toContain(`| \`${type}\` | ${reads} |`)
})

test.each(typicalValues)('README.md lists the typical values of $names', ({ names, abv, sugar, acid }) => {
  expect(readme).toContain(`| ${names.join(', ')} | ${abv ?? 'varies'} | ${sugar} | ${acid} |`)
})

test.each([
  // Order and units
  ['gin 43.1% 30', 'Gin, 30 ml, 43.1%'],
  ['gin 30 43.1%', 'Gin, 30 ml, 43.1%'],
  ['gin 30ml 43.1', 'Gin, 30 ml, 43.1%'],
  ['gin 30 ml 43.1 %', 'Gin, 30 ml, 43.1%'],
  ['gin 30ML', 'Gin, 30 ml, ABV unknown'],
  ['gin 40%', 'Gin, no amount, 40%'],
  ['30ml gin', 'Gin, 30 ml, ABV unknown'],
  ['30ml gin 40', 'Gin 40, 30 ml, ABV unknown'],
  ['30 ml melted ice', 'Melted ice, 30 ml, 0%'],
  // Commas between the parts
  ['gin, 30, 43.1', 'Gin, 30 ml, 43.1%'],
  ['Gin, 30 ml, 43.1%', 'Gin, 30 ml, 43.1%'],
  ['Sarsaparilla, Indian, 30', 'Sarsaparilla, Indian, 30 ml, ABV unknown'],
  // Numbers in names
  ['30 ml Smirnoff No. 21', 'Smirnoff No. 21, 30 ml, ABV unknown'],
  ['5 ml Absinth 66', 'Absinth 66, 5 ml, ABV unknown'],
  ['5 ml Absinth 66 55%', 'Absinth 66, 5 ml, 55%'],
  ['1800 tequila 30 40', '1800 tequila, 30 ml, 40%'],
  ['Absinth 66 5 55', 'Absinth 66, 5 ml, 55%'],
  ['Smirnoff No. 21 30ml', 'Smirnoff No. 21, 30 ml, ABV unknown'],
  ['43', '43, no amount, ABV unknown'],
  // Decimals and spacing
  ['  gin   22,5  43,1 ', 'Gin, 22.5 ml, 43.1%'],
  ['gin 30,4', 'Gin, 30.4 ml, ABV unknown'],
  ['bitters .5', 'Bitters, .5 ml, ABV unknown'],
  // Obvious alcohol-free liquids
  ['lemon juice 22.5', 'Lemon juice, 22.5 ml, 0%, sugar 25 g/L (typical), acid 48 g/L (typical)'],
  ['Water', 'Water, no amount, 0%'],
  ['hard soda 100 5', 'Hard soda, 100 ml, 5%'],
  ['ice wine 60', 'Ice wine, 60 ml, ABV unknown'],
  ['juicer 60', 'Juicer, 60 ml, ABV unknown'],
  // Sugar and acid
  ['campari 30 25 acid 1 sugar 250', 'Campari, 30 ml, 25%, sugar 250 g/L, acid 1 g/L'],
  ['30 ml campari 25% sugar 250', 'Campari, 30 ml, 25%, sugar 250 g/L'],
  ['campari, 30, 25, sugar 250 g/L, acid 1,5 g/l', 'Campari, 30 ml, 25%, sugar 250 g/L, acid 1.5 g/L'],
  ['campari 30 sugar 240 sugar 250', 'Campari, 30 ml, ABV unknown, sugar 250 g/L'],
  ['gin 30 40 sugar 0', 'Gin, 30 ml, 40%, sugar 0 g/L'],
  // The number is still to come
  ['campari 30 sugar', 'Campari, 30 ml, ABV unknown, sugar ?'],
  ['campari 30 25 sugar', 'Campari, 30 ml, 25%, sugar ?'],
  ['campari 30 25% sugar', 'Campari, 30 ml, 25%, sugar ?'],
  ['30 ml campari 25% sugar', 'Campari, 30 ml, 25%, sugar ?'],
  ['campari 30 25 sugar 250 acid', 'Campari, 30 ml, 25%, sugar 250 g/L, acid ?'],
  ['campari 30 25 250 sugar acid', 'Campari, 30 ml, 25%, sugar 250 g/L, acid ?'],
  ['campari 30 5 acid', 'Campari, 30 ml, 5%, acid ?'],
  // The number first
  ['campari 30 5 g/L acid', 'Campari, 30 ml, ABV unknown, acid 5 g/L'],
  ['campari 30 250 sugar acid 1', 'Campari, 30 ml, ABV unknown, sugar 250 g/L, acid 1 g/L'],
  ['campari 30 sugar 250 1 acid', 'Campari, 30 ml, ABV unknown, sugar 250 g/L, acid 1 g/L'],
  ['campari 30 25 1 acid', 'Campari, 30 ml, 25%, acid 1 g/L'],
  ['campari 30 25 250 sugar 1 acid', 'Campari, 30 ml, 25%, sugar 250 g/L, acid 1 g/L'],
  ['campari 30 25 250 sugar acid 1', 'Campari, 30 ml, 25%, sugar 250 g/L, acid 1 g/L'],
  ['30 ml campari 25% 250 g/L sugar', 'Campari, 30 ml, 25%, sugar 250 g/L'],
  // No amount
  ['campari sugar 250 g/L', 'Campari, no amount, ABV unknown, sugar 250 g/L'],
  ['campari sugar 250', 'Campari sugar, 250 ml, ABV unknown'],
  // Other units are pointed out, not guessed
  ['campari 30 25 sugar 250 g', 'Campari, 30 ml, 25%, sugar must be in g/L, not 250g'],
  ['campari 30 25 250 g sugar', 'Campari, 30 ml, 25%, sugar must be in g/L, not 250g'],
  ['syrup 20 acid 4,8 %', 'Syrup, 20 ml, 0%, acid must be in g/L, not 4.8%'],
  // Sugar and acid in names
  // Dry sugar
  ['100 g sugar', 'Sugar, 100 g, adds 62 ml'],
  ['100g light brown sugar', 'Light brown sugar, 100 g, adds 62 ml'],
  ['sugar, 7,5 g', 'Sugar, 7.5 g, adds 4.7 ml'],
  ['brown sugar 20', 'Brown sugar, 20 g, adds 12.4 ml'],
  ['rum sugar 100g', 'Rum sugar, 100 g, adds 62 ml'],
  ['orange peel .5', 'Orange peel, .5, not counted'],
  ['vanilla sugar 20g', 'Vanilla sugar, 20 g, adds 12.4 ml'],
  ['sugar', 'Sugar, no amount'],
  ['sugar 1kg', 'Sugar, 1000 g, adds 620 ml'],
  ['1,1 kg sugar', 'Sugar, 1100 g, adds 682 ml'],
  ['sugar 100 grams', 'Sugar, 100 g, adds 62 ml'],
  ['sugar 100 gr', 'Sugar, 100 g, adds 62 ml'],
  ['sugar 100g 40', 'Sugar, 100 g, adds 62 ml, ignoring 40%'],
  ['sugar 100g sugar 3 acid 5', 'Sugar, 100 g, adds 62 ml, ignoring sugar 3 and acid 5'],
  ['sugar 100g acid', 'Sugar, 100 g, adds 62 ml, ignoring acid'],
  // Not counted, whether the word is in the amount or the name
  ['10 basil leaves', 'Basil leaves, 10, not counted'],
  ['mint 8 big leaves', 'Mint, 8 big leaves, not counted'],
  ['salt 1 pinch', 'Salt, 1 pinch, not counted'],
  ['1 pinch of salt', 'Salt, 1 pinch, not counted'],
  ['salt, pinch', 'Salt, pinch, not counted'],
  ['salt 2 dashes', 'Salt, 2 dashes, not counted'],
  ['lime leaves 3', 'Lime leaves, 3, not counted'],
  ['tea leaves 10 g', 'Tea leaves, 10 g, not counted'],
  ['coffee beans 1kg', 'Coffee beans, 1000 g, not counted'],
  ['lemon 1/2 slice', 'Lemon, 1/2 slice, not counted'],
  ['lemon peel', 'Lemon peel, not counted'],
  // An ABV, ml, sugar or acid means a liquid
  ['cherries 30 20', 'Cherries, 30 ml, 20%'],
  ['orange peel 30ml', 'Orange peel, 30 ml, ABV unknown'],
  ['peppercorn syrup 20', 'Peppercorn syrup, 20 ml, 0%'],
  ['root 30', 'Root, 30 ml, ABV unknown'],
  // Not sure, so not left out
  ['campari 1 splash', 'Campari, 1 splash (cannot be turned into ml), ABV unknown'],
  ['glenfiddich 12 year', 'Glenfiddich 12 year, no amount, ABV unknown'],
  ['2g salt', 'Salt, 2 g, not counted'],
  ['18g orange zest', 'Orange zest, 18 g, not counted'],
  ['salt dash', 'Salt, dash, not counted'],
  ['cloves 3', 'Cloves, 3, not counted'],
  ['olives 3', 'Olives, 3, not counted'],
  ['20 mint leaves', 'Mint leaves, 20, not counted'],
  ['mint 20 leaves', 'Mint, 20 leaves, not counted'],
  ['handful of mint', 'Mint, handful, not counted'],
  ['a pinch of salt', 'Salt, pinch, not counted'],
  ['gentian root 0.2', 'Gentian root, 0.2, not counted'],

  // Never left out when there may be alcohol in the line
  ['gin 30ml 40% orange peel', 'Gin 30ml 40% orange peel, no amount, ABV unknown, with “30ml” read as part of the name'],
  ['gin 40% lemon twist', 'Gin 40% lemon twist, no amount, ABV unknown, with “40%” read as part of the name'],
  ['gin 30 40 lemon twist', 'Gin 30 40 lemon twist, no amount, ABV unknown'],
  ['gin 30 lemon twist', 'Gin 30 lemon twist, no amount, ABV unknown'],
  ['gin 30 40 garnish', 'Gin 30 40 garnish, no amount, ABV unknown'],
  ['gin 30 garnish', 'Gin 30 garnish, no amount, ABV unknown'],
  ['gin 45 twist', 'Gin 45 twist, no amount, ABV unknown'],
  ['gin 2 dashes orange peel', 'Gin 2 dashes orange peel, no amount, ABV unknown'],
  ...[
    '60 gin lemon twist', '60 campari lemon twist', '5 campari lemon twist', 'gin (30ml) orange peel',
    'gin 30mls lemon twist', 'gin 1½ oz orange twist', 'gin 1 ½ oz twist', 'gin 40%abv lemon twist',
    'vodka with a twist', 'campari with a twist', 'gin twist', 'gin 1 twist', '30 orange peel',
    '10 rum twist', 'campari 10 twist', 'brandy 5 slices', 'fernet 5 peel', 'bourbon twist',
    'three olives', '5 absolut pepper', 'lemon peel, expressed', 'basil 10 leaves torn',
  ].map((line) => [line, `${line[0].toUpperCase()}${line.slice(1)}, no amount, ABV unknown`]),
  ['three olives 5', 'Three olives, 5 ml, ABV unknown'],
  ['absolut pepper 5', 'Absolut pepper, 5 ml, ABV unknown'],
  ['30 ml orange peel', 'Orange peel, 30 ml, ABV unknown'],
  ['30ml ginger root', 'Ginger root, 30 ml, ABV unknown'],
  ['orange peel 30', 'Orange peel, 30 ml, ABV unknown'],
  ['three olives 45', 'Three olives, 45 ml, ABV unknown'],
  ['three olives 45g', 'Three olives, 45 g (ml needs ABV and sugar), ABV unknown'],
  ['three olives 45 40', 'Three olives, 45 ml, 40%'],
  ['absolut pepper 30', 'Absolut pepper, 30 ml, ABV unknown'],
  ['absolut pepper', 'Absolut pepper, no amount, ABV unknown'],
  ['splash of campari', 'Campari, splash (cannot be turned into ml), ABV unknown'],

  // Too much sugar to leave out
  ['sugar 4 pieces', 'Sugar, 4 pieces'],
  ['2 handfuls of brown sugar', 'Brown sugar, 2 handfuls'],
  ['sugar 1 pinch', 'Sugar, 1 pinch, not counted'],
  ['sugar rim', 'Sugar, rim, not counted'],

  // Dashes and splashes
  ['dash of salt', 'Salt, dash, not counted'],
  ['mint leaves 20', 'Mint leaves, 20, not counted'],
  ['1 dried orange wheel', 'Dried orange wheel, 1, not counted'],
  ['angostura bitters dash 44.7', 'Angostura bitters, 1 dash (0.7 ml), 44.7%'],
  ['angostura 10 1/2 dashes', 'Angostura, 10 1/2 dashes (7.6 ml), ABV unknown'],
  ['Absinth 66 1/2 dash', 'Absinth 66, 1/2 dash (0.4 ml), ABV unknown'],
  ['campari 1 splash 25', 'Campari, 1 splash (cannot be turned into ml), 25%'],
  ['soda splash', 'Soda, splash (cannot be turned into ml), 0%'],
  ['1 splash of soda', 'Soda, 1 splash (cannot be turned into ml), 0%'],
  ['1 barspoon salt', 'Salt, 1 barspoon (cannot be turned into ml), ABV unknown'],
  ["Pimm's No 1 Cup 30 25", "Pimm's No 1 Cup, 30 ml, 25%"],
  ['angostura 1/2 dash 44.7', 'Angostura, 1/2 dash (0.4 ml), 44.7%'],
  ['angostura 1 1/2 dashes 44.7', 'Angostura, 1 1/2 dashes (1.1 ml), 44.7%'],
  ['angostura 2-3 dashes 44.7', 'Angostura, 2-3 dashes (cannot be turned into ml), 44.7%'],
  ['2 dashes angostura 44.7%', 'Angostura, 2 dashes (1.4 ml), 44.7%'],
  ['2 dashes of angostura', 'Angostura, 2 dashes (1.4 ml), ABV unknown'],
  ['a dash of campari', 'Campari, 1 dash (0.7 ml), ABV unknown'],
  ['campari dash', 'Campari, 1 dash (0.7 ml), ABV unknown'],
  ['angostura 1 dash 44.7 sugar 0', 'Angostura, 1 dash (0.7 ml), 44.7%, sugar 0 g/L'],
  ['2 dashes', '2 dashes, no amount, ABV unknown'],
  // Weighed liquids
  ['brandy 300 g 40', 'Brandy, 300 g (ml needs sugar), 40%'],
  ['brandy 300g 40 sugar', 'Brandy, 300 g (ml needs sugar), 40%, sugar ?'],
  ['300g brandy 40% sugar 0', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L'],
  ['water 1kg', 'Water, 1000 g (1001.8 ml), 0%'],
  ['gin 60g', 'Gin, 60 g (ml needs ABV), ABV unknown'],
  ['gin 0g', 'Gin, 0 g (0 ml), ABV unknown'],
  ['gentian 1.2g', 'Gentian, 1.2 g (ml needs ABV and sugar), ABV unknown'],
  ['citric solution 100g 0 sugar 0 acid 500', 'Citric solution, 100 g (83.4 ml), 0%, sugar 0 g/L, acid 500 g/L'],
  ['brandy 300g 250 sugar 0', 'Brandy, 300 g (ABV must be from 0 to 100), 250%, sugar 0 g/L'],
  [
    'spirit 100g 95 sugar 250',
    'Spirit, 100 g (too much alcohol, sugar and acid for one liquid), 95%, sugar 250 g/L',
  ],
  // ABV or amount after the sugar or acid
  ['brandy 300g sugar 0 40', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L'],
  ['300g brandy sugar 0 40', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L'],
  ['campari 30 sugar 250 acid 1 25%', 'Campari, 30 ml, 25%, sugar 250 g/L, acid 1 g/L'],
  ['brandy 300g sugar 0 40% acid 0', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L, acid 0 g/L'],
  ['brandy 300g sugar 0 40 acid 0', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L, acid 0 g/L'],
  ['brandy 300g sugar 0 40% acid', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L, acid ?'],
  ['brandy 40% sugar 0 300g acid 0', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L, acid 0 g/L'],
  // Anything else that looks like a value but ends up in the name is pointed out
  [
    'brandy sugar 0 300g 40',
    'Brandy sugar 0, 300 g (ml needs sugar), 40%, with “sugar 0” read as part of the name',
  ],
  ['brandy 300g old 30 40', 'Brandy 300g old, 30 ml, 40%, with “300g” read as part of the name'],
  // Impossible sugar and acid
  ['brandy 300g 40 sugar 1700', 'Brandy, 300 g (? ml), 40%, sugar must be from 0 to 1600 g/L, not 1700'],
  ['campari 30 25 acid -5', 'Campari, 30 ml, 25%, acid must be from 0 to 1600 g/L, not -5'],
  ['brandy 40% sugar 0 300g', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L'],
  ['campari 30 sugar 250 5 acid', 'Campari, 30 ml, ABV unknown, sugar 250 g/L, acid 5 g/L'],
  ['campari sugar 30 25', 'Campari sugar, 30 ml, 25%'],
  ['30 ml brown sugar', 'Brown sugar, 30 ml, ABV unknown'],
  // Acid powders
  ['5 g citric acid', 'Citric acid, 5 g, adds 3 ml'],
  ['malic acid powder 2.5', 'Malic acid powder, 2.5 g, adds 1.5 ml'],
  ['anhydrous citric acid 5', 'Anhydrous citric acid, 5 g, adds 3 ml'],
  ['powdered citric acid 5g', 'Powdered citric acid, 5 g, adds 3 ml'],
  ['dl-malic acid 5', 'Dl-malic acid, 5 g, adds 3 ml'],
  ['citric acid monohydrate 5', 'Citric acid monohydrate, 5 g, adds 3.2 ml, 4.6 g acid'],
  ['citric acid -5', 'Citric acid, -5 g'],
  ['citric solution 30 0 sugar 0 acid 100', 'Citric solution, 30 ml, 0%, sugar 0 g/L, acid 100 g/L'],
  ['Tartaric Acid', 'Tartaric Acid, no amount'],
  ['citric acid 5g 40 acid 3', 'Citric acid, 5 g, adds 3 ml, ignoring 40% and acid 3'],
  ['citric acid 5ml', 'Citric acid, 5 ml, ABV unknown'],
  ['citric acid solution 5', 'Citric acid solution, 5 ml, ABV unknown'],
  ['lactic acid 5', 'Lactic acid, 5 ml, ABV unknown'],
  // Honey
  ['honey 20', 'Honey, 20 ml, 0%, sugar 1175 g/L (typical), acid 8 g/L (typical)'],
  ['raw honey 20g', 'Raw honey, 20 g (13.8 ml), 0%, sugar 1175 g/L (typical), acid 8 g/L (typical)'],
  ['american honey 60', 'American honey, 60 ml, ABV unknown'],
  ['jack daniels honey 60', 'Jack daniels honey, 60 ml, ABV unknown'],
  ['sugar 5', 'Sugar, 5 g, adds 3.1 ml'],
  ['sugar 5ml', 'Sugar, 5 ml, ABV unknown'],
  ['brandy 1,500g 40 sugar 0', 'Brandy, 1.500 g (1.6 ml), 40%, sugar 0 g/L'],
  // Typical values need the whole name
  ['Lime  Juice 20', 'Lime Juice, 20 ml, 0%, sugar 17 g/L (typical), acid 46 g/L (typical)'],
  ['2:1 syrup 10', '2:1 syrup, 10 ml, 0%, sugar 885 g/L (typical)'],
  ['syrup 10', 'Syrup, 10 ml, 0%'],
])('"%s" reads as "%s"', (line, reads) => {
  expect(describeEntry(parseEntry(line)!)).toBe(reads)
})

test('typing the guide\'s example never shows a wrong ABV, sugar or acid', () => {
  const line = 'campari 30 25 sugar 250 acid 1'
  const afterAbv = 'campari 30 25'.length
  for (let end = afterAbv; end <= line.length; end++) {
    const typed = line.slice(0, end)
    // Only whole words: "suga" cannot be told from a name.
    if (/ (s|su|sug|suga|a|ac|aci)$/.test(typed)) continue
    const entry = parseEntry(typed)!
    expect(entry, typed).toMatchObject({ name: 'Campari', amount: '30', abv: '25' })
    expect('250'.startsWith(entry.sugar), typed).toBe(true)
    expect('1'.startsWith(entry.acid), typed).toBe(true)
  }
})

test.each(['', '   '])('nothing to add for "%s"', (line) => {
  expect(parseEntry(line)).toBeNull()
})

test.each([
  ['gin 30', '0'],
  ['sloe gin 30', ''],
  ['tonic water 100', ''],
  ['soda water 100', '0'],
])('"%s" starts with sugar "%s"', (line, sugar) => {
  expect(parseEntry(line)!.sugar).toBe(sugar)
})

describe('with plain numbers in g', () => {
  test.each([
    ['brandy 300 40 sugar 0', 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L'],
    ['water 200', 'Water, 200 g (200.4 ml), 0%'],
    ['sugar 130', 'Sugar, 130 g, adds 80.6 ml'],
    ['gentian 1.2', 'Gentian, 1.2 g (ml needs ABV and sugar), ABV unknown'],
    ['cacao nibs 6.7', 'Cacao nibs, 6.7 g (ml needs ABV and sugar), ABV unknown'],
    ['orange peel 30', 'Orange peel, 30 g, not counted'],
    ['cloves 0.5', 'Cloves, 0.5 g, not counted'],
    ['three olives 45', 'Three olives, 45 g (ml needs ABV and sugar), ABV unknown'],
    // What says its own unit does not change
    ['vanilla extract 5ml 35', 'Vanilla extract, 5 ml, 35%'],
    ['5 ml Absinth 66', 'Absinth 66, 5 ml, ABV unknown'],
    ['angostura 2 dashes 44.7', 'Angostura, 2 dashes (1.4 ml), 44.7%'],
    ['basil 10 leaves', 'Basil, 10 leaves, not counted'],
    ['8 mint leaves', 'Mint leaves, 8, not counted'],
    ['campari 1 splash', 'Campari, 1 splash (cannot be turned into ml), ABV unknown'],
    // More likely a slip than 250 g of dry sugar
    ['campari sugar 250', 'Campari sugar, 250 ml, ABV unknown'],
    ['bourbon vanilla sugar 20g', 'Bourbon vanilla sugar, 20 g, adds 12.4 ml'],
    ['vanilla sugar 20', 'Vanilla sugar, 20 g, adds 12.4 ml'],
    ['orange peel .5', 'Orange peel, .5 g, not counted'],
    ['3 lime leaves', 'Lime leaves, 3, not counted'],
  ])('"%s" reads as "%s"', (line, expected) => {
    expect(describeEntry(parseEntry(line, 'g')!)).toBe(expected)
  })

  test('a liquid without an amount is in g', () => {
    expect(parseEntry('fernet', 'g')!.unit).toBe('g')
  })
})
