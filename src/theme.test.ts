// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest'
import indexHtml from '../index.html?raw'
import { followDeviceTheme, toggleTheme } from './theme.ts'

let device: EventTarget & { matches: boolean }

const isDark = () => document.documentElement.classList.contains('dark')

/** Runs the real theme script from index.html, as a page load would. */
function loadPage() {
  document.documentElement.className = ''
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)![1]
  new Function(script)()
}

function setDevice(dark: boolean) {
  device.matches = dark
  device.dispatchEvent(Object.assign(new Event('change'), { matches: dark }))
}

beforeEach(() => {
  localStorage.clear()
  device = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => device)
  loadPage()
  followDeviceTheme()
})

test('starts with the device theme', () => {
  expect(isDark()).toBe(false)
  device.matches = true
  loadPage()
  expect(isDark()).toBe(true)
})

test('an open page follows the device when it changes', () => {
  setDevice(true)
  expect(isDark()).toBe(true)
  setDevice(false)
  expect(isDark()).toBe(false)
})

test('a chosen theme survives a reload and device changes', () => {
  toggleTheme()
  expect(isDark()).toBe(true)
  loadPage()
  expect(isDark()).toBe(true)
  setDevice(true)
  setDevice(false)
  expect(isDark()).toBe(true)
})

test('switching back to the device theme follows the device again', () => {
  toggleTheme()
  toggleTheme()
  setDevice(true)
  expect(isDark()).toBe(true)
  loadPage()
  expect(isDark()).toBe(true)
})
