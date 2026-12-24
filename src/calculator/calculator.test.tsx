// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test } from 'vitest'
import App from '../App.tsx'

let user: ReturnType<typeof userEvent.setup>

beforeEach(() => {
  user = userEvent.setup()
  render(<App />)
})
afterEach(cleanup)

const entryBox = () => screen.getByRole('textbox', { name: /add a liquid/i })
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const undoButton = () => screen.getByRole('button', { name: 'Undo' })

/** The wide panel and the phone strip both exist here, and must agree. */
function result() {
  const [strip, panel] = screen.getAllByRole('region', { name: 'Result' }).map((region) => ({
    values: within(region).getAllByRole('definition').map((value) => value.textContent),
    note: region.querySelector('p')?.textContent,
  }))
  expect(strip).toEqual(panel)
  return panel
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
  expect(result()).toEqual({
    values: ['Unknown', '35.0 ml', 'Unknown'],
    note: 'No ABV for Absinth 66.',
  })
  await user.type(field('Absinth 66, ABV %'), '55')
  expect(result().note).toBeUndefined()
})

test('leaves out liquids with a missing or impossible value, and says so', async () => {
  await user.keyboard('gin 30 40{Enter}rum{Enter}vodka 30 140{Enter}')
  expect(result()).toEqual({
    values: ['40.0%', '30.0 ml', '12.0 ml'],
    note: '2 liquids not counted.',
  })
  expect(screen.getByText('No amount, so not counted.')).toBeTruthy()
  expect(field('Vodka, ABV %').getAttribute('aria-invalid')).toBe('true')
  expect(field('Vodka, ABV %').value).toBe('140')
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
