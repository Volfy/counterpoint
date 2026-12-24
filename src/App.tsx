import { Calculator } from '@/calculator/calculator'
import { ThemeToggle } from '@/components/theme-toggle'

function App() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8">
      <header className="flex h-14 items-center justify-between border-b">
        <span className="font-heading font-medium">Counterpoint</span>
        <ThemeToggle />
      </header>

      <main className="py-8 md:py-10">
        <Calculator />
      </main>
    </div>
  )
}

export default App
