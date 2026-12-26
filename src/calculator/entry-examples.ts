/** Lines to type and how they are read. Tests check these against the real behaviour. */
export const basicExamples = [
  { type: 'gin 30 43.1', reads: 'Gin, 30 ml, 43.1%' },
  { type: 'melted ice 25', reads: 'Melted ice, 25 ml, 0%' },
  { type: 'campari 30 25 sugar 250', reads: 'Campari, 30 ml, 25%, sugar 250 g/L' },
  { type: 'sugar 100g', reads: 'Sugar, 100 g, adds 62 ml' },
  { type: 'brandy 300g 40 sugar 0', reads: 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L' },
  { type: 'basil 10 leaves', reads: 'Basil, 10 leaves, not counted' },
]

/** Other orders and rarer cases. */
export const moreExamples = [
  { type: 'honey 20g', reads: 'Honey, 20 g (13.8 ml), 0%, sugar 1175 g/L (typical), acid 8 g/L (typical)' },
  { type: 'citric acid 5', reads: 'Citric acid, 5 g, adds 3 ml' },
  { type: 'angostura 2 dashes 44.7', reads: 'Angostura, 2 dashes (1.4 ml), 44.7%' },
  { type: 'lime leaves 3', reads: 'Lime leaves, 3, not counted' },
  { type: 'tajin rim', reads: 'Tajin, rim, not counted' },
  { type: 'fernet', reads: 'Fernet, no amount, ABV unknown' },
  { type: 'rum 40% 60ml', reads: 'Rum, 60 ml, 40%' },
  { type: '30 ml gin 40%', reads: 'Gin, 30 ml, 40%' },
  { type: 'Absinth 66 5ml', reads: 'Absinth 66, 5 ml, ABV unknown' },
  {
    type: 'lemon juice 20 acid 55',
    reads: 'Lemon juice, 20 ml, 0%, sugar 25 g/L (typical), acid 55 g/L',
  },
  { type: 'campari 30 25 250 sugar', reads: 'Campari, 30 ml, 25%, sugar 250 g/L' },
  { type: 'campari 30 250 g/L sugar', reads: 'Campari, 30 ml, ABV unknown, sugar 250 g/L' },
  { type: 'campari sugar 250 g/L', reads: 'Campari, no amount, ABV unknown, sugar 250 g/L' },
  { type: 'brandy 300g sugar 0 40', reads: 'Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L' },
]
