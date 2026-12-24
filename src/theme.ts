// index.html applies the theme before first paint, using the same storage key.
const STORAGE_KEY = 'theme'
const deviceTheme = () => matchMedia('(prefers-color-scheme: dark)')

/** Switches theme. Returning to the device's own theme means following it again. */
export function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark')
  try {
    if (isDark === deviceTheme().matches) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light')
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

/** Keeps an open page in step with the device, unless a theme was chosen. */
export function followDeviceTheme() {
  deviceTheme().addEventListener('change', (event) => {
    if (!hasSavedTheme()) {
      document.documentElement.classList.toggle('dark', event.matches)
    }
  })
}

function hasSavedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}
