import { expect, test } from 'vitest'
import readme from '../../README.md?raw'
import { describeEntry, parseEntry } from './entry.ts'
import { entryExamples } from './entry-examples.ts'

test.each(entryExamples)('the guide is right that "$type" reads as "$reads"', ({ type, reads }) => {
  expect(describeEntry(parseEntry(type)!)).toBe(reads)
  expect(readme).toContain(`| \`${type}\` | ${reads} |`)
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
  ['lemon juice 22.5', 'Lemon juice, 22.5 ml, 0%'],
  ['Water', 'Water, no amount, 0%'],
  ['hard soda 100 5', 'Hard soda, 100 ml, 5%'],
  ['ice wine 60', 'Ice wine, 60 ml, ABV unknown'],
  ['juicer 60', 'Juicer, 60 ml, ABV unknown'],
])('"%s" reads as "%s"', (line, reads) => {
  expect(describeEntry(parseEntry(line)!)).toBe(reads)
})

test.each(['', '   '])('nothing to add for "%s"', (line) => {
  expect(parseEntry(line)).toBeNull()
})
