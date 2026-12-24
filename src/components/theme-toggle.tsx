import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toggleTheme } from '@/theme'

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
