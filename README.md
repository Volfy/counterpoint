# Counterpoint

A recipe workbench for drinks. So far it is a calculator for the strength, volume, sugar and acid of a drink.

## Running it

Needs Node 24.

```sh
npm install
npm run dev
```

`npm test`, `npm run lint` and `npm run build` must all pass before merging.

## Using the calculator

The same guide is in the app, under **How to use this**.

Type a name, an amount and an ABV, then press Enter. Only the name is needed. The line under the box shows how your typing will be read.

| Type this | To get this |
| --- | --- |
| `gin 30 43.1` | Gin, 30 ml, 43.1% |
| `melted ice 25` | Melted ice, 25 ml, 0% |
| `campari 30 25 sugar 250` | Campari, 30 ml, 25%, sugar 250 g/L |
| `sugar 100g` | Sugar, 100 g, adds 62 ml |
| `brandy 300g 40 sugar 0` | Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L |
| `basil 10 leaves` | Basil, 10 leaves, not counted |

- Plain amounts are in ml, except for sugar and acid powders, which are in g. To weigh a liquid, add `g`.
- To type a whole recipe in g, press the **ml / g** switch under the box. Plain amounts are then in g, as in `brandy 300 40 sugar 0`.
- Sugar and acid are in g/L. Type them after the amount, or click the small line under a name. If a label says g per 100 ml, multiply by 10.
- Leave out what you do not know. It counts as unknown, not 0, and the result says what is missing.
- Change anything in the list, and undo with the button, ⌘ Z or Ctrl Z.

### Other ways to type

| Type this | To get this |
| --- | --- |
| `honey 20g` | Honey, 20 g (13.8 ml), 0%, sugar 1175 g/L (typical), acid 8 g/L (typical) |
| `citric acid 5` | Citric acid, 5 g, adds 3 ml |
| `angostura 2 dashes 44.7` | Angostura, 2 dashes (1.4 ml), 44.7% |
| `lime leaves 3` | Lime leaves, 3, not counted |
| `tajin rim` | Tajin, rim, not counted |
| `fernet` | Fernet, no amount, ABV unknown |
| `rum 40% 60ml` | Rum, 60 ml, 40% |
| `30 ml gin 40%` | Gin, 30 ml, 40% |
| `Absinth 66 5ml` | Absinth 66, 5 ml, ABV unknown |
| `lemon juice 20 acid 55` | Lemon juice, 20 ml, 0%, sugar 25 g/L (typical), acid 55 g/L |
| `campari 30 25 250 sugar` | Campari, 30 ml, 25%, sugar 250 g/L |
| `campari 30 250 g/L sugar` | Campari, 30 ml, ABV unknown, sugar 250 g/L |
| `campari sugar 250 g/L` | Campari, no amount, ABV unknown, sugar 250 g/L |
| `brandy 300g sugar 0 40` | Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L |

- With two numbers, the first is the amount and the second is the ABV. Add `ml`, `g` or `%` to use another order.
- An amount with `ml` or `g` can come before the name. The ABV then needs its `%`.
- If the name ends in a number, add `ml` or `g` to the amount, as with Absinth 66.
- Sugar or acid without an amount or ABV before it may need its `g/L`. `campari sugar 250` is read as 250 ml of "Campari sugar".
- If something like `300g` ends up in the name, the line under the box points it out before you add it.
- Decimal points and decimal commas both work, so `1,500g` is 1.5 g. Type `1500g` or `1.5kg` instead.
- A `%` is always the ABV, even for an acid solution. Give its acid in g/L, as in `citric solution 30 0 sugar 0 acid 100`.
- You can put commas between the parts if each is followed by a space, as in `gin, 30, 43.1`.

### Weighing

- The **ml / g** switch only changes what a plain number means in new lines. A unit you type always wins, as in `vanilla extract 5ml`, and rows in the list keep theirs. Your choice is remembered on this device. The examples in this guide are for ml.
- With the switch on g, `lime leaves 3` is 3 g. For a count, type `3 lime leaves`.
- Add `g` or `kg` to the amount, as in `gin 60g 43`. The ml is worked out from the ABV and sugar, and shown under the name.
- Both the ABV and the sugar are needed, even if they are 0. Until then the list shows `? ml`, and the volume and strength are unknown. Acid is not needed, but counts if you give it.
- Liquids with typical values already have their sugar. They have their ABV too, except for the spirits.
- Dry sugar only needs its weight. It adds 0.62 ml per g, and is taken to dissolve completely. Brown sugar counts as pure sugar.
- Citric, malic and tartaric acid powders also only need their weight, and add 0.6 ml per g. Type `citric acid monohydrate` if the packet says so, and the 9% of it that is water is not counted as acid.
- Honey is weighed like any other liquid. The kinds listed under Typical values work straight away. Others need their ABV and sugar, as the name could also be a honey liqueur.

### Dashes and things that are not counted

- Leaves, peel, sticks, pinches, rims and similar are listed, but left out of the result. Their amount can be any text.
- Something is not counted when a word like that is in its amount or ends a name of one or two words. An ABV or `ml` always makes it a liquid, also when you type `30 ml` in its amount box later.
- After a name like that, a plain number up to 10 is a count, as in `lime leaves 3`. A larger one could be ml, so `orange peel 30` stays unknown and the list asks. Add `g` or a word such as `slices` to be clear. Leaves, seeds and other small pieces can be more than 10. The list also asks about longer names, and about names like `green olives` that could be a bottle.
- If the calculator is not sure, as with `gentian 1.2g`, the result stays unknown and the list asks. Press **Don't count it** to leave it out.
- If the ABV is blank, the same button is also beside the sugar and acid boxes.
- Press **Not counted** under a name to count it after all.
- Uncounted means small enough to ignore. Muddled fruit adds juice, so add that as a liquid.
- A dash counts as 0.72 ml. Halves work too, as in `1/2 dash`. To leave out the little sugar and acid in bitters, type `angostura 2 dashes 44.7 sugar 0 acid 0`.
- Other vague amounts, such as a splash or a barspoon, cannot be turned into ml. Shots, parts and tablespoons are too much to ignore, so give those in ml. For water, soda and other liquids at 0%, or if the ABV is blank, the list asks if it is small enough to ignore.

### Typical values

- The liquids below fill in typical values by themselves. The whole name has to match, so tonic water and sloe gin stay blank.
- They are marked as typical, on a phone once you open the boxes. Type over them if you know better. **Use typical**, beside the boxes, brings them back.
- Other names ending in water, ice, juice, syrup or soda start at 0% if you leave the ABV out. You can change it.
- If a liquid below normally has no alcohol but is not at 0%, the list points it out, for example after you rename Campari to simple syrup. Your ABV stays unless you press **Use typical**. **Dismiss** hides the message until you rename the liquid.

| Typical values | ABV % | Sugar g/L | Acid g/L |
| --- | --- | --- | --- |
| water, soda water, sparkling water, ice, melted ice | 0 | 0 | 0 |
| gin, vodka, whisky, whiskey, tequila, mezcal | varies | 0 | 0 |
| lemon juice | 0 | 25 | 48 |
| lime juice | 0 | 17 | 46 |
| 1:1 syrup, simple syrup | 0 | 615 | 0 |
| 2:1 syrup | 0 | 885 | 0 |
| honey, raw honey, runny honey, set honey, clover honey, wildflower honey, acacia honey | 0 | 1175 | 8 |

### Changing the list

Edit any name, amount or ABV. The result updates as you type. The boxes for sugar and acid close when you press Enter or click elsewhere.

| Key | What it does |
| --- | --- |
| ↑ / ↓ in an amount or ABV | Changes the amount by 1 or the ABV by 0.5% |
| ↑ / ↓ in a sugar or acid | Changes sugar by 5 g/L or acid by 1 g/L |
| ↑ / ↓ in an amount that is not counted | Changes the last digit, so `8 leaves` goes to 9 and `1.2 g` to 1.3 |
| Shift + ↑ / ↓ | Changes it by ten times as much |
| Enter in the list | Goes back to the entry box |
| ⌘ Z or Ctrl Z | Undoes the last change |
| ⌘ Shift Z or Ctrl Shift Z | Redoes what was undone |

Undo and Redo are also buttons under the list. Changes made to one value in one go undo together. Once you make a new change, there is nothing to redo.

Press **ml** or **g** in an amount box to switch between them. The number stays the same. Rows entered in dashes can go back to those too. You can also type the unit there, as in `100g`, `1.5kg` or `2 dashes`.

**Clear** empties the list for a new drink. Undo brings it back.

### Unknown values

- A blank amount or ABV makes the result unknown. Type 0 for the ABV if there is no alcohol.
- A blank sugar or acid only makes that total unknown. The strength and volume still work, unless the liquid is in g, which needs its sugar.
- A value that is not possible, such as 250%, also counts as unknown.

### Accuracy and sources

- Volumes are simply added. Real alcohol and water shrink slightly when mixed, which barely matters in cocktails. It is around 2% when strong spirit is diluted with water, as in a homemade liqueur.
- Weighing assumes 20 °C, and that all acids take up as much space as citric acid and count the same, though some taste more sour than others. The effect of sugar was measured in water, so strong, sweet liqueurs are less certain.
- **Alcohol and water:** densities from Lange's Handbook of Chemistry, as given on [Wikipedia](https://en.wikipedia.org/wiki/Ethanol_(data_page)), checked against the [OIV's table](https://www.oiv.int/public/medias/2491/oiv-ma-as312-02.pdf) up to 31% ABV.
- **Sugar and syrups:** [USDA sucrose table](https://www.ams.usda.gov/sites/default/files/media/SucroseConversionTableXV.pdf). Syrup ratios are sugar to water by weight.
- **Acid:** densities of citric acid from [Engineering ToolBox](https://www.engineeringtoolbox.com/density-aqueous-solution-formic-lactic-oxalic-acetic-citric-acid-concentration-d_1953.html), malic from [AIM](https://www.aim.env.uea.ac.uk/aim/accent2/malic-pure.htm) and tartaric from [Kharat 2010](https://trc.nist.gov/ThermoML/10.1007/s10765-010-0736-6.html).
- **Dashes:** a bartender weighed three bottles of Angostura and got 41 dashes to the ounce, as reported by [Punch](https://punchdrink.com/articles/whats-in-a-bitters-dash-anyway-dasher-bottles/). Other bottles differ.
- **Honey:** sugar and weight per cup from USDA food data, and acid from its survey of American honeys, as given by the [BJCP](https://bjcp.org/mead/ph_acid.pdf). Honey varies, and its weighed ml can be about 1% low.
- **Juices:** citric acid in fresh juice from [Penniston et al. 2008](https://pmc.ncbi.nlm.nih.gov/articles/PMC2637791), and sugar from USDA food data. Fresh juice varies from fruit to fruit.

Nothing is saved yet. Reloading clears the drink.
