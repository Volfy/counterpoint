import { calculateMix } from '@/calculations/mix'
import { ThemeToggle } from '@/components/theme-toggle'

// Example content until the calculator makes this editable.
const negroni = [
  { name: 'Gin', volumeMl: 30, abvPercent: 43.1 },
  { name: 'Campari', volumeMl: 30, abvPercent: 25 },
  { name: 'Sweet vermouth', volumeMl: 30, abvPercent: 15 },
  { name: 'Melted ice', volumeMl: 25, abvPercent: 0 },
]

function App() {
  const mix = calculateMix(negroni)

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8">
      <header className="flex h-14 items-center justify-between border-b">
        <span className="font-heading font-medium">Counterpoint</span>
        <ThemeToggle />
      </header>

      <main className="py-10">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Negroni</h1>
        <p className="mt-1 font-heading text-muted-foreground">Example drink, stirred over ice</p>

        <div className="mt-8 grid items-start gap-10 md:grid-cols-[1fr_15rem]">
          <table className="w-full">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-left font-normal">Liquid</th>
                <th className="w-20 py-2 text-right font-normal">ml</th>
                <th className="w-24 py-2 text-right font-normal">ABV %</th>
              </tr>
            </thead>
            <tbody>
              {negroni.map((liquid) => (
                <tr key={liquid.name} className="border-b">
                  <th scope="row" className="py-3 text-left font-normal">
                    {liquid.name}
                  </th>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {liquid.volumeMl.toFixed(1)}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {liquid.abvPercent.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <section aria-label="Estimated result" className="rounded-lg border bg-card p-5">
            <dl>
              <dt className="text-sm text-muted-foreground">Strength, about</dt>
              <dd className="font-mono text-4xl tracking-tight tabular-nums">
                {formatEstimate(mix.abvPercent, '%')}
              </dd>
              <div className="mt-5 flex justify-between border-t pt-3">
                <dt className="text-muted-foreground">Volume</dt>
                <dd className="font-mono tabular-nums">{formatEstimate(mix.volumeMl, ' ml')}</dd>
              </div>
              <div className="mt-2 flex justify-between">
                <dt className="text-muted-foreground">Alcohol</dt>
                <dd className="font-mono tabular-nums">{formatEstimate(mix.alcoholMl, ' ml')}</dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  )
}

function formatEstimate(value: number | null, unit: string) {
  return value === null ? 'Unknown' : `${value.toFixed(1)}${unit}`
}

export default App
