/** Lines to type and how they are read. Tests check these against the real behaviour. */
export const entryExamples = [
  { type: 'gin 30 43.1', reads: 'Gin, 30 ml, 43.1%' },
  { type: 'campari 30', reads: 'Campari, 30 ml, ABV unknown' },
  { type: 'fernet', reads: 'Fernet, no amount, ABV unknown' },
  { type: 'rum 40% 60ml', reads: 'Rum, 60 ml, 40%' },
  { type: '30 ml gin 40%', reads: 'Gin, 30 ml, 40%' },
  { type: 'Absinth 66 5ml', reads: 'Absinth 66, 5 ml, ABV unknown' },
  { type: 'melted ice 25', reads: 'Melted ice, 25 ml, 0%' },
  { type: 'sugar 100g', reads: 'Sugar, 100 g, adds 62 ml' },
  { type: 'brandy 300g 40 sugar 0', reads: 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L' },
  { type: 'campari 30 25 sugar 250', reads: 'Campari, 30 ml, 25%, sugar 250 g/L' },
  {
    type: 'lemon juice 20 acid 55',
    reads: 'Lemon juice, 20 ml, 0%, sugar 25 g/L (typical), acid 55 g/L',
  },
]
