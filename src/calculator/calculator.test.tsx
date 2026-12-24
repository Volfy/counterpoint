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
  const [strip, panel] = screen.getAllByRole('region', { name: 'Result' })
  const values = (region: HTMLElement) =>
    within(region).getAllByRole('definition').map((value) => value.textContent)
  expect(values(strip)).toEqual(values(panel))
  return {
    values: values(panel),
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
  expect(result()).toEqual({
    values: ['Unknown', '35.0 ml', 'Unknown'],
    issues: ['No ABV for Absinth 66'],
    stripIssue: 'No ABV for Absinth 66',
  })
  await user.type(field('Absinth 66, ABV %'), '55')
  expect(result().issues).toEqual([])
})

test('a missing amount makes the result unknown, not stronger', async () => {
  await user.keyboard('gin 60 40{Enter}water 60{Enter}')
  expect(result().values[0]).toBe('20.0%')
  await user.clear(field('Water, ml'))
  expect(result().values).toEqual(['Unknown', 'Unknown', '24.0 ml'])
  expect(result().issues).toEqual(['No amount for Water'])
})

test('an impossible value is kept, marked, and makes the result unknown', async () => {
  await user.keyboard('gin 30 40{Enter}campari 30 250{Enter}rum{Enter}')
  expect(result()).toEqual({
    values: ['Unknown', 'Unknown', 'Unknown'],
    issues: ['Check the ABV of Campari', 'No amount or ABV for Rum'],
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
