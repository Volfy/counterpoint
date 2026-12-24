# Counterpoint

A recipe workbench for drinks. So far it is a calculator for the strength and volume of a drink.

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

- With two numbers, the first is ml and the second is ABV. Add `ml` or `%` to use another order.
- An amount with `ml` can come before the name. The ABV then needs its `%`.
- If the name ends in a number, add `ml` to the amount.
- Names ending in water, ice, juice, syrup or soda start at 0% if the ABV is left out. It can be changed.
- Decimal points and decimal commas both work. You can put commas between the parts if each is followed by a space, as in `gin, 30, 43.1`.

### Changing it

| Key | What it does |
| --- | --- |
| ↑ / ↓ in an amount or ABV | Changes it by 1 ml or 0.5% |
| Shift + ↑ / ↓ | Changes it by 10 ml or 5% |
| Enter in the list | Goes back to the entry box |
| ⌘ Z or Ctrl Z | Undoes the last change |
| ⌘ Shift Z or Ctrl Shift Z | Redoes what was undone |

Undo and Redo are also buttons under the list. Changes made to one value in one go undo together. Once you make a new change, there is nothing to redo.

**Clear** empties the list for a new drink. Undo brings it back.

### Unknown and missing values

- A blank amount or ABV means unknown, not 0. It makes the result unknown, and the result says which liquid to look at.
- Type 0 for the ABV if there is no alcohol.
- An impossible value, such as 250%, also counts as unknown.
- Volumes are simply added. Real alcohol and water shrink slightly when mixed, which barely matters in cocktails.

Nothing is saved yet. Reloading clears the drink.
