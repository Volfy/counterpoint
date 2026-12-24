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

### Adding a liquid

Type a name, an amount in ml and an ABV, then press Enter. Only the name is needed.

| Type this | To get this |
| --- | --- |
| `gin 30 43.1` | Gin, 30 ml, 43.1% |
| `campari 30` | Campari, 30 ml, ABV unknown |
| `fernet` | Fernet, no amount, ABV unknown |
| `rum 40% 60ml` | Rum, 60 ml, 40% |
| `30 ml gin 40%` | Gin, 30 ml, 40% |
| `Absinth 66 5ml` | Absinth 66, 5 ml, ABV unknown |
| `melted ice 25` | Melted ice, 25 ml, 0% |
| `sugar 100g` | Sugar, 100 g, adds 62 ml |
| `brandy 300g 40 sugar 0` | Brandy, 300 g (316.5 ml), 40%, sugar 0 g/L |
| `campari 30 25 sugar 250` | Campari, 30 ml, 25%, sugar 250 g/L |
| `lemon juice 20 acid 55` | Lemon juice, 20 ml, 0%, sugar 25 g/L (typical), acid 55 g/L |

- With two numbers, the first is ml and the second is ABV. Add `ml` or `%` to use another order.
- An amount with `ml` or `g` can come before the name. The ABV then needs its `%`.
- If the name ends in a number, add `ml` to the amount.
- Names ending in water, ice, juice, syrup or soda start at 0% if the ABV is left out. It can be changed.
- Sugar goes by weight, as in `sugar 100g` or `brown sugar 20`. You can also use kg. It adds 0.62 ml per g (from the USDA table below), and is taken to dissolve completely. Brown sugar counts as pure sugar.
- Decimal points and decimal commas both work. You can put commas between the parts if each is followed by a space, as in `gin, 30, 43.1`.

### Weighing a liquid

- Add `g` or `kg` to the amount, as in `gin 60g 43`. The ml is worked out from the ABV and sugar, and shown under the name. Plain numbers are still ml.
- Both the ABV and the sugar are needed, even if they are 0, as in `brandy 300g 40 sugar 0`. Without them the volume and strength are unknown. Acid is not needed, but counts if you give it.
- The liquids with typical values below already have their sugar, and most have their ABV.
- This is for liquids. Honey, powders, leaves and spices cannot be weighed yet.
- It assumes 20 °C, and that all acid takes up as much space as citric acid. The effect of sugar was measured in water, so strong, sweet liqueurs are less certain.

The weight of alcohol and water is from Lange's Handbook of Chemistry, as given on [Wikipedia](https://en.wikipedia.org/wiki/Ethanol_(data_page)), and checked against the [OIV's table](https://www.oiv.int/public/medias/2491/oiv-ma-as312-02.pdf) up to 31% ABV. That of citric acid is from [Engineering ToolBox](https://www.engineeringtoolbox.com/density-aqueous-solution-formic-lactic-oxalic-acetic-citric-acid-concentration-d_1953.html).

### Sugar and acid

- After the amount, type `sugar` or `acid` and a number in g/L. If a label says g per 100 ml, multiply by 10.
- The number can come first if the ABV is there too, as in `campari 30 25 250 sugar`. Otherwise add g/L, as in `campari 30 250 g/L sugar`.
- An ABV can also come after them, as in `brandy 300g sugar 0 40`.
- If something like `300g` ends up in the name, the line under the box points it out before you add it.
- Without an amount, add the unit, as in `campari sugar 250 g/L`. Otherwise it is read as 250 ml of "Campari sugar".
- Or click the small line under a name to open the boxes. They close when you press Enter or click elsewhere.
- The liquids below fill in typical values by themselves. The whole name has to match, so tonic water and sloe gin stay blank. They are marked as typical, on a phone once you open the boxes.
- Type over a typical value if you know better. **Use typical**, beside the boxes, brings them back.
- If one of these normally has no alcohol but is not at 0%, the list points it out, for example after you rename Campari to simple syrup. Your ABV stays unless you press **Use typical**. **Dismiss** hides the message until you rename the liquid.

| Typical values | ABV % | Sugar g/L | Acid g/L |
| --- | --- | --- | --- |
| water, soda water, sparkling water, ice, melted ice | 0 | 0 | 0 |
| gin, vodka, whisky, whiskey, tequila, mezcal | varies | 0 | 0 |
| lemon juice | 0 | 25 | 48 |
| lime juice | 0 | 17 | 46 |
| 1:1 syrup, simple syrup | 0 | 615 | 0 |
| 2:1 syrup | 0 | 885 | 0 |

Syrup ratios are sugar to water by weight, calculated from the [USDA sucrose table](https://www.ams.usda.gov/sites/default/files/media/SucroseConversionTableXV.pdf). Juice acid is citric acid in fresh juice, from [Penniston et al. 2008](https://pmc.ncbi.nlm.nih.gov/articles/PMC2637791), and juice sugar is from USDA food data. Fresh juice varies from fruit to fruit.

### Changing it

| Key | What it does |
| --- | --- |
| ↑ / ↓ in an amount or ABV | Changes it by 1 ml, 1 g or 0.5% |
| ↑ / ↓ in a sugar or acid | Changes sugar by 5 g/L or acid by 1 g/L |
| Shift + ↑ / ↓ | Changes it by ten times as much |
| Enter in the list | Goes back to the entry box |
| ⌘ Z or Ctrl Z | Undoes the last change |
| ⌘ Shift Z or Ctrl Shift Z | Redoes what was undone |

Undo and Redo are also buttons under the list. Changes made to one value in one go undo together. Once you make a new change, there is nothing to redo.

Press **ml** or **g** in an amount box to switch between them. The number stays the same. You can also type the unit there, as in `100g` or `1.5kg`.

**Clear** empties the list for a new drink. Undo brings it back.

### Unknown and missing values

- A blank amount or ABV means unknown, not 0. It makes the result unknown, and the result says which liquid to look at.
- Type 0 for the ABV if there is no alcohol.
- A blank sugar or acid only makes that total unknown. The strength and volume still work, unless the liquid is in g, which needs its sugar.
- An impossible value, such as 250%, also counts as unknown.
- Volumes are simply added. Real alcohol and water shrink slightly when mixed, which barely matters in cocktails.

Nothing is saved yet. Reloading clears the drink.
