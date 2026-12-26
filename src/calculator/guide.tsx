import { basicExamples, moreExamples } from './entry-examples.ts'
import { typicalValues } from './typical.ts'

/** The basics come first. The rest stays closed until someone needs it. */
export function Guide() {
  return (
    <details className="mt-12 border-t pt-4">
      <summary className="w-fit cursor-pointer py-2.5 font-medium">How to use this</summary>

      <div className="mt-4 max-w-prose space-y-4">
        <p>
          Type a name, an amount and an ABV, then press <Key>Enter</Key>. Only the name is needed.
          The line under the box shows how your typing will be read.
        </p>
        <Examples examples={basicExamples} />
        <List>
          <li>
            Plain amounts are in ml, except for sugar and acid powders, which are in g. To weigh a
            liquid, add <b>g</b>.
          </li>
          <li>
            To type a whole recipe in g, press the <b>ml / g</b> switch under the box. Plain amounts
            are then in g, as in <b>brandy 300 40 sugar 0</b>.
          </li>
          <li>
            Sugar and acid are in g/L. Type them after the amount, or click the small line under a
            name. If a label says g per 100 ml, multiply by 10.
          </li>
          <li>
            Leave out what you do not know. It counts as unknown, not 0, and the result says what is
            missing.
          </li>
          <li>
            Change anything in the list, and undo with the button, <Key>⌘ Z</Key> or <Key>Ctrl Z</Key>.
          </li>
        </List>

        <div>
          <Section title="Other ways to type">
            <Examples examples={moreExamples} />
            <List>
              <li>
                With two numbers, the first is the amount and the second is the ABV. Add <b>ml</b>,{' '}
                <b>g</b> or <b>%</b> to use another order.
              </li>
              <li>
                An amount with <b>ml</b> or <b>g</b> can come before the name. The ABV then needs
                its <b>%</b>.
              </li>
              <li>
                If the name ends in a number, add <b>ml</b> or <b>g</b> to the amount, as with
                Absinth 66.
              </li>
              <li>
                Sugar or acid without an amount or ABV before it may need its <b>g/L</b>.{' '}
                <b>campari sugar 250</b> is read as 250 ml of “Campari sugar”.
              </li>
              <li>
                If something like <b>300g</b> ends up in the name, the line under the box points it
                out before you add it.
              </li>
              <li>
                Decimal points and decimal commas both work, so <b>1,500g</b> is 1.5 g. Type{' '}
                <b>1500g</b> or <b>1.5kg</b> instead.
              </li>
              <li>
                A <b>%</b> is always the ABV, even for an acid solution. Give its acid in g/L, as in{' '}
                <b>citric solution 30 0 sugar 0 acid 100</b>.
              </li>
              <li>
                You can put commas between the parts if each is followed by a space, as in{' '}
                <b>gin, 30, 43.1</b>.
              </li>
            </List>
          </Section>

          <Section title="Weighing">
            <List>
              <li>
                The <b>ml / g</b> switch only changes what a plain number means in new lines. A unit
                you type always wins, as in <b>vanilla extract 5ml</b>, and rows in the list keep
                theirs. Your choice is remembered on this device. The examples in this guide are for
                ml.
              </li>
              <li>
                With the switch on g, <b>lime leaves 3</b> is 3 g. For a count, type{' '}
                <b>3 lime leaves</b>.
              </li>
              <li>
                Add <b>g</b> or <b>kg</b> to the amount, as in <b>gin 60g 43</b>. The ml is worked
                out from the ABV and sugar, and shown under the name.
              </li>
              <li>
                Both the ABV and the sugar are needed, even if they are 0. Until then the list shows{' '}
                <b>? ml</b>, and the volume and strength are unknown. Acid is not needed, but counts
                if you give it.
              </li>
              <li>
                Liquids with typical values already have their sugar. They have their ABV too, except
                for the spirits.
              </li>
              <li>
                Dry sugar only needs its weight. It adds 0.62 ml per g, and is taken to dissolve
                completely. Brown sugar counts as pure sugar.
              </li>
              <li>
                Citric, malic and tartaric acid powders also only need their weight, and add 0.6 ml
                per g. Type <b>citric acid monohydrate</b> if the packet says so, and the 9% of it that is
                water is not counted as acid.
              </li>
              <li>
                Honey is weighed like any other liquid. The kinds listed under Typical values work
                straight away. Others need their ABV and sugar, as the name could also be a honey
                liqueur.
              </li>
            </List>
          </Section>

          <Section title="Dashes and things that are not counted">
            <List>
              <li>
                Leaves, peel, sticks, pinches, rims and similar are listed, but left out of the
                result. Their amount can be any text.
              </li>
              <li>
                Something is not counted when a word like that is in its amount or ends a name of one
                or two words. An ABV or <b>ml</b> always makes it a liquid, also when you type{' '}
                <b>30 ml</b> in its amount box later.
              </li>
              <li>
                After a name like that, a plain number up to 10 is a count, as in{' '}
                <b>lime leaves 3</b>. A larger one could be ml, so <b>orange peel 30</b> stays
                unknown and the list asks. Add <b>g</b> or a word such as <b>slices</b> to be clear.
                Leaves, seeds and other small pieces can be more than 10. The list also asks about
                longer names, and about names like <b>green olives</b> that
                could be a bottle.
              </li>
              <li>
                If the calculator is not sure, as with <b>gentian 1.2g</b>, the result stays unknown
                and the list asks. Press <b>Don’t count it</b> to leave it out.
              </li>
              <li>
                If the ABV is blank, the same button is also beside the sugar and acid boxes.
              </li>
              <li>
                Press <b>Not counted</b> under a name to count it after all.
              </li>
              <li>
                Uncounted means small enough to ignore. Muddled fruit adds juice, so add that as a
                liquid.
              </li>
              <li>
                A dash counts as 0.72 ml. Halves work too, as in <b>1/2 dash</b>. To leave out the
                little sugar and acid in bitters, type <b>angostura 2 dashes 44.7 sugar 0 acid 0</b>.
              </li>
              <li>
                Other vague amounts, such as a splash or a barspoon, cannot be turned into ml. Shots,
                parts and tablespoons are too much to ignore, so give those in ml. For
                water, soda and other liquids at 0%, or if the ABV is blank, the list asks if it is
                small enough to ignore.
              </li>
            </List>
          </Section>

          <Section title="Typical values">
            <List>
              <li>
                The liquids below fill in typical values by themselves. The whole name has to match,
                so tonic water and sloe gin stay blank.
              </li>
              <li>
                They are marked as typical, on a phone once you open the boxes. Type over them if you
                know better. <b>Use typical</b>, beside the boxes, brings them back.
              </li>
              <li>
                Other names ending in water, ice, juice, syrup or soda start at 0% if you leave the
                ABV out. You can change it.
              </li>
              <li>
                If a liquid below normally has no alcohol but is not at 0%, the list points it out,
                for example after you rename Campari to simple syrup. Your ABV stays unless you press{' '}
                <b>Use typical</b>. <b>Dismiss</b> hides the message until you rename the liquid.
              </li>
            </List>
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
          </Section>

          <Section title="Changing the list">
            <List>
              <li>Edit any name, amount or ABV. The result updates as you type.</li>
              <li>
                The boxes for sugar and acid close when you press <Key>Enter</Key> or click
                elsewhere.
              </li>
              <li>
                Press <b>ml</b> or <b>g</b> in an amount box to switch between them. The number stays
                the same. Rows entered in dashes can go back to those too. You can also type the unit
                there, as in <b>100g</b>, <b>1.5kg</b> or <b>2 dashes</b>.
              </li>
              <li>
                <Key>↑</Key> and <Key>↓</Key> change an amount by 1, an ABV by 0.5%, sugar by 5 g/L
                and acid by 1 g/L. In an amount that is not counted they change the last digit, so{' '}
                <b>1.2 g</b> goes to 1.3. Hold <Key>Shift</Key> for ten times as much.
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
            </List>
          </Section>

          <Section title="Unknown values">
            <List>
              <li>
                A blank amount or ABV makes the result unknown. Type 0 for the ABV if there is no
                alcohol.
              </li>
              <li>
                A blank sugar or acid only makes that total unknown. The strength and volume still
                work, unless the liquid is in g, which needs its sugar.
              </li>
              <li>A value that is not possible, such as 250%, also counts as unknown.</li>
            </List>
          </Section>

          <Section title="Accuracy and sources">
            <List>
              <li>
                Volumes are simply added. Real alcohol and water shrink slightly when mixed, which
                barely matters in cocktails. It is around 2% when strong spirit is diluted with
                water, as in a homemade liqueur.
              </li>
              <li>
                Weighing assumes 20 °C, and that all acids take up as much space as citric acid and
                count the same, though some taste more sour than others. The effect of sugar was measured in water, so strong, sweet liqueurs are less certain.
              </li>
              <li>
                <b>Alcohol and water:</b> densities from Lange’s Handbook of Chemistry, as given on{' '}
                <Source href="https://en.wikipedia.org/wiki/Ethanol_(data_page)">Wikipedia</Source>,
                checked against the{' '}
                <Source href="https://www.oiv.int/public/medias/2491/oiv-ma-as312-02.pdf">
                  OIV’s table
                </Source>{' '}
                up to 31% ABV.
              </li>
              <li>
                <b>Sugar and syrups:</b>{' '}
                <Source href="https://www.ams.usda.gov/sites/default/files/media/SucroseConversionTableXV.pdf">
                  USDA sucrose table
                </Source>
                . Syrup ratios are sugar to water by weight.
              </li>
              <li>
                <b>Acid:</b> densities of citric acid from{' '}
                <Source href="https://www.engineeringtoolbox.com/density-aqueous-solution-formic-lactic-oxalic-acetic-citric-acid-concentration-d_1953.html">
                  Engineering ToolBox
                </Source>
                , malic from{' '}
                <Source href="https://www.aim.env.uea.ac.uk/aim/accent2/malic-pure.htm">AIM</Source>{' '}
                and tartaric from{' '}
                <Source href="https://trc.nist.gov/ThermoML/10.1007/s10765-010-0736-6.html">
                  Kharat 2010
                </Source>
                .
              </li>
              <li>
                <b>Dashes:</b> a bartender weighed three bottles of Angostura and got 41 dashes to
                the ounce, as reported by{' '}
                <Source href="https://punchdrink.com/articles/whats-in-a-bitters-dash-anyway-dasher-bottles/">
                  Punch
                </Source>
                . Other bottles differ.
              </li>
              <li>
                <b>Honey:</b> sugar and weight per cup from USDA food data, and acid from its survey
                of American honeys, as given by the{' '}
                <Source href="https://bjcp.org/mead/ph_acid.pdf">BJCP</Source>. Honey varies, and its
                weighed ml can be about 1% low.
              </li>
              <li>
                <b>Juices:</b> citric acid in fresh juice from{' '}
                <Source href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2637791">
                  Penniston et al. 2008
                </Source>
                , and sugar from USDA food data. Fresh juice varies from fruit to fruit.
              </li>
            </List>
          </Section>
        </div>

        <p className="text-muted-foreground">Nothing is saved yet. Reloading clears the drink.</p>
      </div>
    </details>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="border-t">
      <summary className="cursor-pointer py-2.5 font-medium">{title}</summary>
      <div className="space-y-4 pt-1 pb-5">{children}</div>
    </details>
  )
}

function List({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>
}

function Examples({ examples }: { examples: { type: string; reads: string }[] }) {
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-muted-foreground">
        <tr className="border-b">
          <th className="py-2 pr-4 font-normal">Type this</th>
          <th className="py-2 font-normal">To get this</th>
        </tr>
      </thead>
      <tbody>
        {examples.map(({ type, reads }) => (
          <tr key={type} className="border-b align-top">
            <td className="py-2 pr-4 font-mono text-sm leading-6">{type}</td>
            <td className="py-2">{reads}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
