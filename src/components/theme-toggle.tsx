import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

export function ThemeToggle() {
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label="Switch between light and dark"
      onClick={toggleTheme}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  )
}
