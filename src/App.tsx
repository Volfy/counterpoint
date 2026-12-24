import { calculateMix, type Liquid } from '@/calculations/mix'
import { MixResult } from '@/components/mix-result'
import { ThemeToggle } from '@/components/theme-toggle'

type ExampleDrink = {
  name: string
  description: string
  liquids: (Liquid & { name: string })[]
}

// Example content until the calculator makes this editable.
const negroni: ExampleDrink = {
  name: 'Negroni',
  description: 'Every ABV is known',
  liquids: [
    { name: 'Gin', volumeMl: 30, abvPercent: 43.1 },
    { name: 'Campari', volumeMl: 30, abvPercent: 25 },
    { name: 'Sweet vermouth', volumeMl: 30, abvPercent: 15 },
    { name: 'Melted ice', volumeMl: 25, abvPercent: 0 },
  ],
}

const examples: ExampleDrink[] = [
  negroni,
  {
    name: 'Negroni with absinthe',
    description: 'One unknown ABV, even in a small amount, makes the strength unknown',
    liquids: [...negroni.liquids, { name: 'Absinth 66', volumeMl: 5, abvPercent: null }],
  },
  {
    name: 'Lemonade',
    description: 'No alcohol is 0%, not unknown',
    liquids: [
      { name: 'Lemon juice', volumeMl: 30, abvPercent: 0 },
      { name: 'Syrup', volumeMl: 30, abvPercent: 0 },
      { name: 'Water', volumeMl: 150, abvPercent: 0 },
    ],
  },
]

function App() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8">
      <header className="flex h-14 items-center justify-between border-b">
        <span className="font-heading font-medium">Counterpoint</span>
        <ThemeToggle />
      </header>

      <main className="space-y-16 py-10">
        <h1 className="sr-only">Example drinks</h1>
        {examples.map((drink) => (
          <Example key={drink.name} drink={drink} />
        ))}
      </main>
    </div>
  )
}

function Example({ drink }: { drink: ExampleDrink }) {
  return (
    <article>
      <h2 className="font-heading text-3xl font-semibold tracking-tight">{drink.name}</h2>
      <p className="mt-1 font-heading text-muted-foreground">{drink.description}</p>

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
            {drink.liquids.map((liquid) => (
              <tr key={liquid.name} className="border-b">
                <th scope="row" className="py-3 text-left font-normal">
                  {liquid.name}
                </th>
                <td className="py-3 text-right font-mono tabular-nums">
                  {liquid.volumeMl.toFixed(1)}
                </td>
                <td className="py-3 text-right font-mono tabular-nums">
                  {liquid.abvPercent === null ? 'Unknown' : liquid.abvPercent.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <MixResult mix={calculateMix(drink.liquids)} />
      </div>
    </article>
  )
}

export default App
