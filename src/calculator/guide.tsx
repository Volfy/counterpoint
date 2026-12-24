import { entryExamples } from './entry-examples.ts'
import { typicalValues } from './typical.ts'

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
              Sugar goes by weight, as in <b>sugar 100g</b> or <b>brown sugar 20</b>. You can
              also use kg. It adds 0.62 ml per g, and is taken to dissolve completely. Brown sugar counts as pure sugar. Other
              things cannot be in g yet.
            </li>
            <li>
              Decimal points and decimal commas both work. You can put commas between the parts if
              each is followed by a space, as in <b>gin, 30, 43.1</b>.
            </li>
          </ul>
        </GuideSection>

        <GuideSection title="Sugar and acid">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              After the amount, type <b>sugar</b> or <b>acid</b> and a number in g/L. If a label
              says g per 100 ml, multiply by 10.
            </li>
            <li>
              The number can come first if the ABV is there too, as in{' '}
              <b>campari 30 25 250 sugar</b>. Otherwise add g/L, as in <b>campari 30 250 g/L sugar</b>.
            </li>
            <li>
              Without an amount, add the unit, as in <b>campari sugar 250 g/L</b>. Otherwise it is
              read as 250 ml of “Campari sugar”.
            </li>
            <li>
              Or click the small line under a name to open the boxes. They close when you press{' '}
              <Key>Enter</Key> or click elsewhere.
            </li>
            <li>
              The liquids below fill in typical values by themselves. The whole name has to match,
              so tonic water and sloe gin stay blank. They are marked as typical, on a phone once you
              open the boxes.
            </li>
            <li>
              Type over a typical value if you know better. <b>Use typical</b>, beside the boxes,
              brings them back.
            </li>
            <li>
              If one of these normally has no alcohol but is not at 0%, the list points it out, for
              example after you rename Campari to simple syrup. Your ABV stays unless you press{' '}
              <b>Use typical</b>. <b>Dismiss</b> hides the message until you rename the liquid.
            </li>
          </ul>
          <table className="w-full text-left">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-normal">Typical values</th>
                <th className="py-2 pr-4 text-right font-normal">ABV %</th>
                <th className="py-2 pr-4 text-right font-normal">Sugar g/L</th>
                <th className="py-2 text-right font-normal">Acid g/L</th>
              </tr>
            </thead>
            <tbody>
              {typicalValues.map(({ names, abv, sugar, acid }) => (
                <tr key={names[0]} className="border-b align-top">
                  <td className="py-2 pr-4">{names.join(', ')}</td>
                  <td className="py-2 pr-4 text-right font-mono tabular-nums">{abv ?? 'varies'}</td>
                  <td className="py-2 pr-4 text-right font-mono tabular-nums">{sugar}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{acid}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Syrup ratios are sugar to water by weight, calculated from the{' '}
            <Source href="https://www.ams.usda.gov/sites/default/files/media/SucroseConversionTableXV.pdf">
              USDA sucrose table
            </Source>
            . Juice acid is citric acid in fresh juice, from{' '}
            <Source href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2637791">
              Penniston et al. 2008
            </Source>
            , and juice sugar is from USDA food data. Fresh juice varies from fruit to fruit.
          </p>
        </GuideSection>

        <GuideSection title="Changing it">
          <ul className="list-disc space-y-2 pl-5">
            <li>Edit any name, amount or ABV in the list. The result updates as you type.</li>
            <li>
              In a number box, <Key>↑</Key> and <Key>↓</Key> change it by 1 ml or 0.5%. Hold{' '}
              <Key>Shift</Key> for 10 ml or 5%. Sugar changes by 5 g/L and acid by 1, or by 50 and
              10 with <Key>Shift</Key>.
            </li>
            <li>
              For sugar, press <b>ml</b> or <b>g</b> in the amount box to switch between them. The
              number stays the same. You can also type the unit there, as in <b>100g</b> or{' '}
              <b>1.5kg</b>.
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
            <li>
              A blank sugar or acid only makes that total unknown. The strength and volume still
              work.
            </li>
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

function Source({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
      {children}
    </a>
  )
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-sm whitespace-nowrap">
      {children}
    </kbd>
  )
}
