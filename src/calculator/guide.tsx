import { entryExamples } from './entry-examples.ts'

export function Guide() {
  return (
    <details className="mt-12 border-t pt-4">
      <summary className="w-fit cursor-pointer py-2.5 font-medium">How to use this</summary>

      <div className="mt-4 max-w-prose space-y-8">
        <GuideSection title="Adding a liquid">
          <p>
            Type a name, an amount in ml and an ABV, then press <Key>Enter</Key>. Only the name is
            needed. The line under the box shows how it will be read.
          </p>
          <table className="w-full text-left">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-normal">Type this</th>
                <th className="py-2 font-normal">To get this</th>
              </tr>
            </thead>
            <tbody>
              {entryExamples.map(({ type, reads }) => (
                <tr key={type} className="border-b align-top">
                  <td className="py-2 pr-4 font-mono text-sm leading-6">{type}</td>
                  <td className="py-2">{reads}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              With two numbers, the first is ml and the second is ABV. Add <b>ml</b> or <b>%</b> to
              use another order.
            </li>
            <li>
              An amount with <b>ml</b> can come before the name. The ABV then needs its <b>%</b>.
            </li>
            <li>
              If the name ends in a number, add <b>ml</b> to the amount, as with Absinth 66.
            </li>
            <li>
              Names ending in water, ice, juice, syrup or soda start at 0% if you leave the ABV
              out. You can change it.
            </li>
            <li>
              Decimal points and decimal commas both work. You can put commas between the parts if
              each is followed by a space, as in <b>gin, 30, 43.1</b>.
            </li>
          </ul>
        </GuideSection>

        <GuideSection title="Changing it">
          <ul className="list-disc space-y-2 pl-5">
            <li>Edit any name, amount or ABV in the list. The result updates as you type.</li>
            <li>
              In an amount or ABV, <Key>↑</Key> and <Key>↓</Key> change it by 1 ml or 0.5%. Hold{' '}
              <Key>Shift</Key> for 10 ml or 5%.
            </li>
            <li>
              <Key>Enter</Key> in the list takes you back to the box at the top.
            </li>
            <li>
              Undo with the button, <Key>⌘ Z</Key> or <Key>Ctrl Z</Key>. Changes made to one value
              in one go undo together.
            </li>
            <li>
              Redo with the button, <Key>⌘ Shift Z</Key> or <Key>Ctrl Shift Z</Key>. Once you make
              a new change, there is nothing to redo.
            </li>
            <li>
              <b>Clear</b> empties the list for a new drink. Undo brings it back.
            </li>
          </ul>
        </GuideSection>

        <GuideSection title="Unknown and missing values">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              A blank amount or ABV means unknown, not 0. It makes the result unknown, and the
              result says which liquid to look at.
            </li>
            <li>Type 0 for the ABV if there is no alcohol.</li>
            <li>A value that is not possible, such as 250%, also counts as unknown.</li>
          </ul>
        </GuideSection>

        <p className="text-muted-foreground">Nothing is saved yet. Reloading clears the drink.</p>
      </div>
    </details>
  )
}

function GuideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-sm whitespace-nowrap">
      {children}
    </kbd>
  )
}
