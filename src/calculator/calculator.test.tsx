// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import App from '../App.tsx'

let user: ReturnType<typeof userEvent.setup>

beforeEach(() => {
  user = userEvent.setup()
  render(<App />)
})
afterEach(() => {
  cleanup()
  localStorage.clear()
})

const entryBox = () => screen.getByRole('textbox', { name: /add a liquid, sugar/i })
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const undoButton = () => screen.getByRole('button', { name: 'Undo' })

/** The wide panel and the phone strip both exist here, and must agree. */
function result() {
  const [strip, panel] = screen.getAllByRole('region', { name: 'Result' })
  const values = (region: HTMLElement) =>
    within(region).getAllByRole('definition').map((value) => value.textContent)
  const [strength, volume, alcohol, ...solutes] = values(panel)
  const perLitre = solutes.filter((value) => !value?.endsWith('in total'))
  expect(values(strip)).toEqual([strength, volume, ...perLitre])
  return {
    values: [strength, volume, alcohol],
    perLitre,
    issues: within(panel).queryAllByRole('listitem').map((item) => item.textContent),
    stripIssue: strip.querySelector('p')?.textContent,
  }
}

test('a Negroni can be entered with the keyboard alone', async () => {
  expect(document.activeElement).toBe(entryBox())
  await user.keyboard('gin 30 43.1{Enter}campari 30 25{Enter}')
  await user.keyboard('sweet vermouth 30 15{Enter}melted ice 25{Enter}')
  expect(result().values).toEqual(['21.7%', '115.0 ml', '24.9 ml'])
})

test('shows how a line will be read before it is added', async () => {
  await user.keyboard('absinth 66 5ml')
  const preview = document.getElementById(entryBox().getAttribute('aria-describedby')!)
  expect(preview?.textContent).toBe('Absinth 66, 5 ml, ABV unknown')
})

test('names the liquid that makes the strength unknown', async () => {
  await user.keyboard('gin 30 40{Enter}absinth 66 5ml{Enter}')
  expect(result()).toMatchObject({
    values: ['Unknown', '35.0 ml', 'Unknown'],
    issues: ['No ABV for Absinth 66', 'Sugar and acid missing for Absinth 66'],
    stripIssue: 'No ABV for Absinth 66, and 1 more',
  })
  await user.type(field('Absinth 66, ABV %'), '55')
  expect(result().issues).toEqual(['Sugar and acid missing for Absinth 66'])
})

test('a missing amount makes the result unknown, not stronger', async () => {
  await user.keyboard('gin 60 40{Enter}water 60{Enter}')
  expect(result().values[0]).toBe('20.0%')
  await user.clear(field('Water, ml'))
  expect(result().values).toEqual(['Unknown', 'Unknown', '24.0 ml'])
  expect(result().issues).toEqual(['No amount for Water'])
})

test('an impossible value is kept, marked, and makes the result unknown', async () => {
  await user.keyboard('gin 30 40{Enter}campari 30 250 sugar 1 acid 1{Enter}')
  await user.keyboard('rum sugar{Enter}')
  await user.clear(screen.getAllByRole('textbox', { name: 'Name' })[2])
  await user.type(screen.getAllByRole('textbox', { name: 'Name' })[2], 'Vodka')
  expect(result()).toMatchObject({
    values: ['Unknown', 'Unknown', 'Unknown'],
    issues: ['Check the ABV of Campari', 'No amount or ABV for Vodka'],
    stripIssue: 'Check the ABV of Campari, and 1 more',
  })
  expect(field('Campari, ABV %').value).toBe('250')
  expect(field('Campari, ABV %').getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('ABV must be from 0 to 100.')).toBeTruthy()
})

test('arrow keys nudge amounts and ABVs, and undo together', async () => {
  await user.keyboard('gin 30 40{Enter}')
  await user.click(field('Gin, ml'))
  await user.keyboard('{ArrowUp}{Shift>}{ArrowUp}{/Shift}{ArrowDown}')
  expect(field('Gin, ml').value).toBe('40')
  await user.keyboard('{Meta>}z{/Meta}')
  expect(field('Gin, ml').value).toBe('30')

  await user.click(field('Gin, ABV %'))
  await user.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}')
  expect(field('Gin, ABV %').value).toBe('34.5')
})

test('Enter in the list returns to the entry box', async () => {
  await user.keyboard('gin 30 40{Enter}')
  await user.click(field('Gin, ml'))
  await user.keyboard('{Enter}')
  expect(document.activeElement).toBe(entryBox())
})

test('removing keeps focus in the list and can be undone', async () => {
  await user.keyboard('gin 30 40{Enter}rum 60 40{Enter}')
  await user.click(screen.getByRole('button', { name: 'Remove Gin' }))
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Rum' }))
  await user.click(undoButton())
  expect(field('Gin, ml').value).toBe('30')
  expect(result().values[1]).toBe('90.0 ml')
})

test.each(['Control', 'Meta'])('%s+Shift+Z redoes what was undone', async (key) => {
  await user.keyboard('gin 30 40{Enter}')
  await user.click(field('Gin, ml'))
  await user.keyboard('45')
  await user.keyboard(`{${key}>}z{/${key}}`)
  expect(field('Gin, ml').value).toBe('30')
  // With Shift held, browsers report a capital Z.
  await user.keyboard(`{${key}>}{Shift>}Z{/Shift}{/${key}}`)
  expect(field('Gin, ml').value).toBe('45')
})

test('typing after a nudge, undo or redo replaces the number', async () => {
  await user.keyboard('gin 30 40{Enter}')
  await user.click(field('Gin, ml'))
  await user.keyboard('{ArrowUp}45')
  expect(field('Gin, ml').value).toBe('45')
  await user.keyboard('{Control>}z{/Control}50')
  expect(field('Gin, ml').value).toBe('50')
  await user.keyboard('{Control>}z{Shift>}Z{/Shift}{/Control}60')
  expect(field('Gin, ml').value).toBe('60')
})

test('the Redo button works, and is off when there is nothing to redo', async () => {
  const redoButton = screen.getByRole('button', { name: 'Redo' })
  await user.keyboard('gin 30 40{Enter}')
  expect(redoButton.getAttribute('aria-disabled')).toBe('true')
  await user.click(undoButton())
  await user.click(redoButton)
  expect(field('Gin, ml').value).toBe('30')
})

test('typing carries on in the entry box after filling in a Negroni or clearing', async () => {
  await user.click(screen.getByRole('button', { name: 'Fill in a Negroni' }))
  await user.keyboard('rum 5 40{Enter}')
  expect(field('Rum, ml').value).toBe('5')
  await user.click(screen.getByRole('button', { name: 'Clear' }))
  await user.keyboard('gin 30 40{Enter}')
  expect(result().values[1]).toBe('30.0 ml')
})

test('typing carries on in the entry box when undo removes the focused row', async () => {
  await user.keyboard('rum 30 40{Enter}')
  await user.click(field('Rum, ml'))
  await user.keyboard('{Meta>}z{/Meta}')
  expect(document.activeElement).toBe(entryBox())
})

test('the undo shortcut leaves text in the entry box to the browser', async () => {
  await user.keyboard('gin 30 40{Enter}rum')
  await user.keyboard('{Control>}z{/Control}')
  expect(field('Gin, ml')).toBeTruthy()
})

test('starts empty, with a Negroni one click away', async () => {
  expect(result().values).toEqual(['–', '0.0 ml', '0.0 ml'])
  await user.click(screen.getByRole('button', { name: 'Fill in a Negroni' }))
  expect(result().values[0]).toBe('21.7%')
  await user.click(undoButton())
  expect(screen.getByRole('button', { name: 'Fill in a Negroni' })).toBeTruthy()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })

test('a sour gets its sugar and acid without typing them', async () => {
  await user.keyboard('gin 60 40{Enter}lemon juice 22.5{Enter}')
  await user.keyboard('1:1 syrup 22.5{Enter}melted ice 50{Enter}')
  expect(result()).toMatchObject({ perLitre: ['93 g/L', '7.0 g/L'], issues: [] })
  await user.click(button('Clear'))
  await user.click(button('a gin sour'))
  expect(result().perLitre).toEqual(['93 g/L', '7.0 g/L'])
})

test('missing sugar and acid can be filled in with the keyboard, without losing the strength', async () => {
  await user.keyboard('campari 30 25{Enter}')
  expect(result()).toMatchObject({
    values: ['25.0%', '30.0 ml', '7.5 ml'],
    perLitre: ['Unknown', 'Unknown'],
    issues: ['Sugar and acid missing for Campari'],
  })
  await user.click(button(/^Campari: Add sugar, acid/))
  await user.keyboard('250{Tab}1{Enter}')
  expect(result()).toMatchObject({ perLitre: ['250 g/L', '1.0 g/L'], issues: [] })
  expect(document.activeElement).toBe(entryBox())
  expect(screen.queryByRole('textbox', { name: 'Campari, sugar g/L' })).toBeNull()
})

test('typical values can be brought back, and focus stays in the row', async () => {
  await user.keyboard('lemon juice 20{Enter}')
  await user.click(button(/^Lemon juice: Sugar 25/))
  expect(screen.queryByRole('button', { name: 'Use typical' })).toBeNull()
  await user.keyboard('30')
  await user.click(button('Use typical'))
  expect(field('Lemon juice, sugar g/L').value).toBe('25')
  expect(document.activeElement).toBe(field('Lemon juice, sugar g/L'))
  await user.keyboard('{Control>}z{/Control}')
  expect(field('Lemon juice, sugar g/L').value).toBe('30')
})

test('typing after bringing back typical values replaces the number', async () => {
  await user.keyboard('lemon juice 20{Enter}')
  await user.click(button(/^Lemon juice: Sugar 25/))
  await user.keyboard('30')
  await user.click(button('Use typical'))
  await user.keyboard('40')
  expect(field('Lemon juice, sugar g/L').value).toBe('40')
})

test('only one liquid is open at a time, and arrow keys change its values', async () => {
  await user.keyboard('lemon juice 20{Enter}lime juice 20{Enter}')
  await user.click(button(/^Lemon juice: /))
  await user.click(button(/^Lime juice: /))
  expect(screen.queryByRole('textbox', { name: 'Lemon juice, sugar g/L' })).toBeNull()
  await user.keyboard('{ArrowUp}{Tab}{ArrowDown}')
  expect(button(/^Lime juice: Sugar 22 · Acid 45/)).toBeTruthy()
})

describe('leaving sugar and acid', () => {
  const sugarBox = () => screen.queryByRole('textbox', { name: 'Lemon juice, sugar g/L' })

  beforeEach(async () => {
    await user.keyboard('lemon juice 20{Enter}gin 30 40{Enter}')
    await user.click(button(/^Lemon juice: /))
    await user.keyboard('30')
  })

  test('by clicking another box closes them, keeps the value and goes there', async () => {
    await user.click(field('Gin, ml'))
    expect(sugarBox()).toBeNull()
    expect(button(/^Lemon juice: Sugar 30/)).toBeTruthy()
    expect(document.activeElement).toBe(field('Gin, ml'))
  })

  test('by clicking an empty part of the page closes them', async () => {
    await user.click(screen.getByRole('heading', { name: 'Drink calculator' }))
    expect(sugarBox()).toBeNull()
  })

  test('with Tab closes them only after the last one', async () => {
    await user.tab()
    expect(document.activeElement).toBe(field('Lemon juice, acid g/L'))
    await user.tab()
    expect(document.activeElement).toBe(button('Use typical'))
    await user.tab()
    expect(sugarBox()).toBeNull()
    expect(document.activeElement).toBe(screen.getAllByRole('textbox', { name: 'Name' })[1])
  })

  test('does not happen while moving between them or using typical values', async () => {
    await user.click(field('Lemon juice, acid g/L'))
    await user.click(button('Use typical'))
    expect(sugarBox()).toBeTruthy()
  })

  test('by clicking the small line again closes them', async () => {
    await user.click(button(/^Lemon juice: /))
    expect(sugarBox()).toBeNull()
  })
})

describe('a liquid that normally has no alcohol', () => {
  const hint = () => screen.queryByText(/usually 0% ABV/i)

  test('is pointed out once renamed, and can be set to typical', async () => {
    await user.keyboard('campari 30 25{Enter}')
    await user.clear(field('Name'))
    await user.type(field('Name'), 'Simple syrup')
    expect(hint()).toBeNull()
    await user.keyboard('{Enter}')
    expect(hint()?.textContent).toContain('Usually 0% ABV')
    expect(field('Simple syrup, ABV %').value).toBe('25')

    await user.click(button('Use typical'))
    expect(result()).toMatchObject({ values: ['0.0%', '30.0 ml', '0.0 ml'], perLitre: ['615 g/L', '0.0 g/L'] })
    expect(hint()).toBeNull()
    expect(document.activeElement).toBe(button(/^Simple syrup: /))
    await user.click(undoButton())
    expect(field('Simple syrup, ABV %').value).toBe('25')
    expect(hint()).toBeTruthy()
  })

  test('is pointed out when typed with an ABV, with one button even when open', async () => {
    await user.keyboard('simple syrup 20 25{Enter}')
    await user.click(button(/^Simple syrup: /))
    await user.keyboard('600')
    expect(screen.getAllByRole('button', { name: 'Use typical' })).toHaveLength(1)
  })

  test('is not pointed out until a click is over, as it moves what is being clicked', async () => {
    await user.keyboard('campari 30 25{Enter}gin 30 40{Enter}')
    const [name] = screen.getAllByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Simple syrup')
    await user.pointer({ keys: '[MouseLeft>]', target: button('Remove Gin') })
    expect(document.activeElement).not.toBe(name)
    expect(hint()).toBeNull()
    await user.pointer({ keys: '[/MouseLeft]' })
    expect(await screen.findByText(/usually 0% ABV/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove Gin' })).toBeNull()
  })

  test('can be dismissed, until it is renamed', async () => {
    await user.keyboard('simple syrup 20 25{Enter}')
    await user.click(button('Dismiss'))
    expect(hint()).toBeNull()
    expect(document.activeElement).toBe(button(/^Simple syrup: /))
    await user.clear(field('Simple syrup, ABV %'))
    await user.type(field('Simple syrup, ABV %'), '20{Enter}')
    expect(hint()).toBeNull()

    // Typical values are still there to use.
    await user.click(button(/^Simple syrup: /))
    await user.click(button('Use typical'))
    expect(field('Simple syrup, ABV %').value).toBe('0')
    await user.click(undoButton())

    await user.clear(field('Name'))
    await user.type(field('Name'), 'Lime juice{Enter}')
    expect(hint()?.textContent).toContain('Usually 0% ABV')
  })

  test('is not pointed out at 0%, nor are spirits and other names', async () => {
    await user.keyboard('water 20 0{Enter}gin 30 47{Enter}hard soda 100 5{Enter}')
    expect(hint()).toBeNull()
  })
})

test.each(['Clear', 'Remove Lemon juice'])('a row brought back after %s is closed', async (name) => {
  await user.keyboard('lemon juice 20{Enter}')
  await user.click(button(/^Lemon juice: /))
  await user.click(button(name))
  await user.click(undoButton())
  expect(button(/^Lemon juice: /).getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(undoButton())
})

test('a unit other than g/L is kept and marked as wrong', async () => {
  await user.keyboard('campari 30 25 sugar 250 g acid 1{Enter}')
  expect(screen.getByText('Sugar must be from 0 to 1600 g/L.')).toBeTruthy()
  expect(result()).toMatchObject({ perLitre: ['Unknown', '1.0 g/L'], issues: ['Check the sugar of Campari'] })
})

describe('dry sugar', () => {
  test('makes syrup with water, and has only an amount to fill in', async () => {
    await user.keyboard('water 100{Enter}sugar 100g{Enter}')
    expect(result()).toMatchObject({
      values: ['0.0%', '162.0 ml', '0.0 ml'],
      perLitre: ['617 g/L', '0.0 g/L'],
      issues: [],
    })
    expect(screen.getByText(/^adds 62 ml$/)).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'Sugar, ABV %' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Sugar: / })).toBeNull()
  })

  test('changes with the arrow keys, or to ml by typing the unit', async () => {
    await user.keyboard('sugar 100{Enter}')
    await user.click(field('Sugar, g'))
    await user.keyboard('{ArrowUp}')
    expect(field('Sugar, g').value).toBe('101')
    await user.keyboard('30ml')
    expect(field('Sugar, ml').value).toBe('30')
    expect(document.activeElement).toBe(field('Sugar, ml'))
  })
})

describe('uncounted items', () => {
  test('are listed but left out of the result', async () => {
    await user.keyboard('gin 30 40{Enter}basil 10 leaves{Enter}')
    expect(result()).toMatchObject({ values: ['40.0%', '30.0 ml', '12.0 ml'], issues: [] })
    expect(screen.getByText('Not counted: Basil')).toBeTruthy()
    // In the strip for phones.
    expect(screen.getByText('1 not counted: Basil')).toBeTruthy()
    await user.click(field('Basil, amount'))
    await user.keyboard('{ArrowUp}')
    expect(field('Basil, amount').value).toBe('11 leaves')
    expect(screen.queryByRole('textbox', { name: 'Basil, ABV %' })).toBeNull()
  })

  test('arrow keys change a decimal amount after pressing Don’t count it, and undo', async () => {
    await user.keyboard('gentian 1.2g{Enter}')
    await user.click(button('Don’t count Gentian'))
    await user.click(field('Gentian, amount'))
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}')
    expect(field('Gentian, amount').value).toBe('1.3 g')
    await user.keyboard('{Meta>}z{/Meta}')
    expect(field('Gentian, amount').value).toBe('1.2 g')
  })

  test('can be marked with one press, and counted again', async () => {
    await user.keyboard('gin 30 40{Enter}gentian 1.2g{Enter}')
    expect(result().values[0]).toBe('Unknown')
    await user.click(button('Don’t count Gentian'))
    expect(result().values[0]).toBe('40.0%')
    // The small line stays in place, so the keyboard does too.
    expect(document.activeElement).toBe(button('Gentian is not counted. Count it'))
    await user.keyboard('{Enter}')
    expect(field('Gentian, g').value).toBe('1.2')
    expect(screen.getByText(/^Not a liquid\?/)).toBeTruthy()
  })

  test('are not asked about while the row is being changed', async () => {
    await user.keyboard('gentian 1.2g{Enter}')
    await user.click(field('Gentian, g'))
    await user.keyboard('1.5')
    expect(screen.queryByText(/^Not a liquid\?/)).toBeNull()
    await user.tab()
    expect(screen.getByText(/^Not a liquid\?/)).toBeTruthy()
  })

  test('can be a splash of something without alcohol', async () => {
    await user.keyboard('gin 30 40{Enter}soda 1 splash{Enter}')
    expect(result().values[0]).toBe('Unknown')
    expect(screen.getByText(/^Small enough to ignore\?/)).toBeTruthy()
    await user.click(button('Don’t count Soda'))
    expect(result().values[0]).toBe('40.0%')
  })
})

test('the unit button goes back to dashes only where they were used', async () => {
  await user.keyboard('angostura 2 dashes 44.7{Enter}gin 30 40{Enter}')
  await user.click(button('Angostura is in dashes. Change to ml'))
  await user.click(button('Angostura is in ml. Change to g'))
  await user.click(button('Angostura is in g. Change to dashes'))
  expect(field('Angostura, dashes').value).toBe('2')
  await user.click(button('Gin is in ml. Change to g'))
  expect(button('Gin is in g. Change to ml')).toBeTruthy()
})

test('acid powder has only an amount to fill in, and makes water sour', async () => {
  await user.keyboard('water 994{Enter}citric acid 10{Enter}')
  expect(result()).toMatchObject({
    values: ['0.0%', '1000.0 ml', '0.0 ml'],
    perLitre: ['0.0 g/L', '10 g/L'],
    issues: [],
  })
  expect(screen.getByText('adds 6 ml')).toBeTruthy()
  expect(screen.queryByRole('textbox', { name: 'Citric acid, ABV %' })).toBeNull()
})

test('a liquid can be weighed, once its sugar is known', async () => {
  await user.keyboard('brandy 300g 40{Enter}')
  expect(result().values).toEqual(['Unknown', 'Unknown', 'Unknown'])
  expect(result().stripIssue).toContain('Sugar missing for Brandy, needed to turn g into ml')
  await user.click(button(/^Brandy: \? ml/))
  await user.keyboard('0{Enter}')
  expect(result().values).toEqual(['40.0%', '316.5 ml', '126.6 ml'])
  expect(button(/^Brandy: 316.5 ml · Sugar 0/)).toBeTruthy()
})

test('the unit can be switched without typing letters', async () => {
  await user.keyboard('vanilla sugar 20{Enter}gin 30 40{Enter}')
  await user.click(button('Vanilla sugar is in ml. Change to g'))
  expect(field('Vanilla sugar, g').value).toBe('20')
  expect(screen.getByText('adds 12.4 ml')).toBeTruthy()
  expect(document.activeElement).toBe(button('Vanilla sugar is in g. Change to ml'))
  await user.click(button('Gin is in ml. Change to g'))
  expect(field('Gin, g').value).toBe('30')
  expect(button(/^Gin: 31.6 ml/)).toBeTruthy()
})

describe('the ml / g switch', () => {
  const choice = (unit: string) => screen.getByRole<HTMLInputElement>('radio', { name: unit })

  test('weighs a whole amaro with plain numbers', async () => {
    await user.click(choice('g'))
    // Typing can go on straight away.
    await user.keyboard('brandy 300 40 sugar 0 acid 0{Enter}water 200{Enter}sugar 130{Enter}')
    expect(result()).toMatchObject({ values: ['21.2%', '597.4 ml', '126.6 ml'], issues: [] })
    expect(result().perLitre[0]).toBe('218 g/L')
  })

  test('changes the line being typed, but not the rows', async () => {
    await user.keyboard('gin 30 40{Enter}rum 20')
    await user.click(choice('g'))
    expect(screen.getByText(/^Rum, 20 g/)).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(field('Gin, ml').value).toBe('30')
    expect(field('Rum, g').value).toBe('20')
  })

  test('works from the keyboard and is remembered', async () => {
    choice('ml').focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(choice('g'))
    cleanup()
    render(<App />)
    expect(choice('g').checked).toBe(true)
  })

  test('stays the same when the chosen unit is pressed again', async () => {
    await user.click(choice('g'))
    await user.click(choice('g'))
    expect(choice('g').checked).toBe(true)
    expect(document.activeElement).toBe(entryBox())
  })

  test('is followed when something is counted after all', async () => {
    await user.click(choice('g'))
    await user.keyboard('lemon peel{Enter}')
    await user.click(button('Lemon peel is not counted. Count it'))
    expect(field('Lemon peel, g')).toBeTruthy()
  })
})
