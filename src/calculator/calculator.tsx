import { Redo2, Undo2, X } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MixResult, MixSummary } from '@/components/mix-result'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  canUseTypical,
  describeAdded,
  describeEntry,
  describeIssues,
  describeSolutes,
  describeTypical,
  describeWeighedMl,
  drinkReducer,
  emptyDrink,
  FIELD_MAX,
  hasUnusualAbv,
  mixOf,
  nudge,
  nudgeCount,
  questionFor,
  readRow,
  type DrinkAction,
  type Field,
  type NumberField,
  type Row,
} from './drink.ts'
import { drySolute, parseEntry, type Entry, type Unit } from './entry.ts'
import { Guide } from './guide.tsx'
import { savedPlainUnit, savePlainUnit, type PlainUnit } from './plain-unit.ts'

const negroni = ['Gin 30 43.1', 'Campari 30 25', 'Sweet vermouth 30 15', 'Melted ice 25']
  .map((line) => parseEntry(line))
  .filter((entry) => entry !== null)

const ginSour = ['Gin 60 40', 'Lemon juice 22.5', '1:1 syrup 22.5', 'Melted ice 50']
  .map((line) => parseEntry(line))
  .filter((entry) => entry !== null)

/** What one press of an arrow key adds or takes away. Shift makes it ten times that. */
const STEP: Record<NumberField, number> = { amount: 1, abv: 0.5, sugar: 5, acid: 1 }

const HINTS = {
  ml: 'Name, ml, ABV %. Or weigh: gin 60g 43',
  g: 'Name, g, ABV %, sugar g/L',
}

const UNIT_NAMES: Record<Unit, string> = { ml: 'ml', g: 'g', dash: 'dashes' }

export function Calculator() {
  const [drink, dispatch] = useReducer(drinkReducer, emptyDrink)
  const [line, setLine] = useState('')
  /** What a number without a unit means in new lines. Rows keep their own unit. */
  const [plainUnit, setPlainUnit] = useState(savedPlainUnit)
  const [announcement, setAnnouncement] = useState('')
  /** The row whose sugar and acid can be changed. One at a time keeps the list short. */
  const [openId, setOpenId] = useState<number | null>(null)
  // A removed row must not come back open, which would take the focus with it.
  if (openId !== null && !drink.rows.some((row) => row.id === openId)) setOpenId(null)
  const entryRef = useRef<HTMLInputElement>(null)
  const isMouseDown = useIsMouseDown()

  const entry = parseEntry(line, plainUnit)
  const canUndo = drink.past.length > 0
  const canRedo = drink.future.length > 0

  const mix = mixOf(drink.rows)
  const issues = describeIssues(drink.rows)
  const uncounted = drink.rows.filter((row) => !row.isCounted).map((row) => row.name)

  /**
   * Keeps typing useful after a change: the focused number is selected again so
   * typing replaces it, and if the focused row is gone, focus goes to the entry box.
   */
  function dispatchAndRefocus(action: DrinkAction) {
    flushSync(() => dispatch(action))
    const focused = document.activeElement
    if (focused instanceof HTMLInputElement && focused.matches('[inputmode=decimal]')) {
      focused.select()
    } else if (focused === document.body) {
      entryRef.current?.focus()
    }
  }

  function undo() {
    if (!canUndo) return
    dispatchAndRefocus({ type: 'undo' })
    setAnnouncement('Undone')
  }

  function redo() {
    if (!canRedo) return
    dispatchAndRefocus({ type: 'redo' })
    setAnnouncement('Redone')
  }

  function clear() {
    dispatch({ type: 'clear' })
    setAnnouncement('Cleared')
    entryRef.current?.focus()
  }

  function fillIn(name: string, entries: Entry[]) {
    dispatch({ type: 'add', entries })
    setAnnouncement(`Added ${name}`)
    entryRef.current?.focus()
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z'
      // Text still in the entry box keeps the browser's own undo and redo.
      if (!isShortcut || (event.target === entryRef.current && line !== '')) return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function choosePlainUnit(unit: PlainUnit) {
    setPlainUnit(unit)
    savePlainUnit(unit)
    // Typing usually comes next, unless the arrow keys were used to choose.
    if (isMouseDown) entryRef.current?.focus()
  }

  function addEntry(event: React.FormEvent) {
    event.preventDefault()
    entryRef.current?.focus()
    if (!entry) return
    dispatch({ type: 'add', entries: [entry] })
    setAnnouncement(`Added ${describeEntry(entry)}`)
    setLine('')
  }

  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Drink calculator</h1>

      <div className="mt-6 grid grid-cols-1 items-start gap-x-10 md:grid-cols-[1fr_15rem]">
        <div className="sticky top-0 z-10 -mx-4 mb-4 border-b bg-background px-4 py-3 md:hidden">
          <MixSummary mix={mix} issues={issues} uncounted={uncounted} />
        </div>

        <div className="min-w-0">
          <form onSubmit={addEntry}>
            <div className="flex gap-2">
              <Input
                ref={entryRef}
                value={line}
                onChange={(event) => setLine(event.target.value)}
                aria-label="Add a liquid, sugar or acid powder: name, amount, ABV, sugar, acid"
                aria-describedby="entry-preview"
                placeholder={plainUnit === 'ml' ? 'gin 30 43.1' : 'brandy 300 40 sugar 0'}
                autoComplete="off"
                autoFocus
                className="h-11 bg-card px-3 md:text-base"
              />
              <Button type="submit" className="h-11 px-4 text-base">
                Add
              </Button>
            </div>
            <div className="mt-1 flex items-start gap-3">
              <p id="entry-preview" className="min-w-0 flex-1 py-2.5 wrap-anywhere text-muted-foreground">
                {entry ? describeEntry(entry) : HINTS[plainUnit]}
              </p>
              <div
                role="radiogroup"
                aria-label="Plain numbers are in"
                className="relative flex h-11 shrink-0 text-center text-sm before:absolute before:inset-x-0 before:inset-y-1.5 before:rounded-lg before:border before:border-input before:bg-card"
              >
                {(['ml', 'g'] as const).map((unit) => (
                  <label key={unit} className="relative flex w-10 cursor-pointer items-center px-0.5">
                    <input
                      type="radio"
                      name="plain-unit"
                      className="peer sr-only"
                      checked={unit === plainUnit}
                      onChange={() => choosePlainUnit(unit)}
                      onClick={() => choosePlainUnit(unit)}
                    />
                    <span className="flex-1 rounded-md py-1 text-muted-foreground peer-checked:bg-primary peer-checked:font-medium peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
                      {unit}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </form>

          {drink.rows.length > 0 ? (
            <div className="mt-4">
              <div className="flex gap-1.5 border-b pb-2 text-sm sm:gap-2 text-muted-foreground" aria-hidden>
                <span className="flex-1">Ingredient</span>
                <span className="w-20 pr-1.5 text-right sm:w-24">Amount</span>
                <span className="w-15 pr-2 text-right sm:w-18">ABV %</span>
                <span className="w-11" />
              </div>
              <ul aria-label="Ingredients">
                {drink.rows.map((row) => (
                  <LiquidRow
                    key={row.id}
                    row={row}
                    isOpen={row.id === openId}
                    // Half-typed names and numbers are not worth a remark yet.
                    suggestTypical={
                      row.isCounted &&
                      hasUnusualAbv(row) &&
                      drink.editing !== `${row.id} name` &&
                      drink.editing !== `${row.id} abv`
                    }
                    question={drink.editing?.startsWith(`${row.id} `) ? '' : questionFor(row)}
                    onToggle={() => setOpenId(row.id === openId ? null : row.id)}
                    // Another row may have just been opened, so only ever close this one.
                    onLeave={() => setOpenId((id) => (id === row.id ? null : id))}
                    onEdit={(field, value) => dispatch({ type: 'edit', id: row.id, field, value })}
                    onNudge={(field, value) =>
                      dispatchAndRefocus({ type: 'edit', id: row.id, field, value })
                    }
                    isMouseDown={isMouseDown}
                    onFinishEditing={() => dispatch({ type: 'finishEditing' })}
                    onSetUnit={(unit) => {
                      dispatch({ type: 'setUnit', id: row.id, unit })
                      setAnnouncement(`${row.name} is in ${UNIT_NAMES[unit]}`)
                    }}
                    onSetCounted={(isCounted) => {
                      dispatch({ type: 'setCounted', id: row.id, isCounted, plainUnit })
                      setOpenId(null)
                      setAnnouncement(`${row.name} is ${isCounted ? '' : 'not '}counted`)
                    }}
                    onUseTypical={() => {
                      dispatchAndRefocus({ type: 'useTypical', id: row.id })
                      setAnnouncement(`Using typical values for ${row.name}`)
                    }}
                    onEnter={() => {
                      entryRef.current?.focus()
                      setOpenId(null)
                    }}
                    onRemove={() => {
                      dispatch({ type: 'remove', id: row.id })
                      setAnnouncement(`Removed ${row.name}`)
                    }}
                  />
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-4 border-t pt-4 text-muted-foreground">
              Nothing here yet.{' '}
              <button
                type="button"
                className="text-foreground underline underline-offset-4"
                onClick={() => fillIn('a Negroni', negroni)}
              >
                Fill in a Negroni
              </button>{' '}
              or{' '}
              <button
                type="button"
                className="text-foreground underline underline-offset-4"
                onClick={() => fillIn('a gin sour', ginSour)}
              >
                a gin sour
              </button>
            </p>
          )}

          <div className="-mx-3 mt-3 flex gap-2">
            <HistoryButton onClick={undo} disabled={!canUndo}>
              <Undo2 /> Undo
            </HistoryButton>
            <HistoryButton onClick={redo} disabled={!canRedo}>
              <Redo2 /> Redo
            </HistoryButton>
            {drink.rows.length > 0 && (
              <Button variant="ghost" className="ml-auto h-11 px-3 text-base" onClick={clear}>
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="sticky top-6 hidden md:block">
          <MixResult mix={mix} issues={issues} uncounted={uncounted} />
        </div>
      </div>

      <Guide />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  )
}

/** True from pressing the mouse button, or tapping, until the click it makes is over. */
function useIsMouseDown() {
  const [isMouseDown, setIsMouseDown] = useState(false)
  useEffect(() => {
    let timer: number | undefined
    const onDown = () => {
      window.clearTimeout(timer)
      setIsMouseDown(true)
    }
    // The click comes straight after the button is released.
    const onUp = () => {
      timer = window.setTimeout(() => setIsMouseDown(false))
    }
    window.addEventListener('mousedown', onDown, true)
    window.addEventListener('mouseup', onUp, true)
    window.addEventListener('dragend', onUp, true)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('mousedown', onDown, true)
      window.removeEventListener('mouseup', onUp, true)
      window.removeEventListener('dragend', onUp, true)
    }
  }, [])
  return isMouseDown
}

/**
 * Follows a value, but not in the middle of a click. For lines that move the rows below
 * when they come or go, which would make a click miss.
 */
function useBetweenClicks<T extends boolean | string>(value: T, isMouseDown: boolean) {
  const [shown, setShown] = useState(value)
  if (shown !== value && !isMouseDown) setShown(value)
  return shown
}

type HistoryButtonProps = { onClick: () => void; disabled: boolean; children: React.ReactNode }

function HistoryButton(props: HistoryButtonProps) {
  return (
    <Button
      variant="ghost"
      className="h-11 px-3 text-base aria-disabled:opacity-50"
      // Stay focused when there is nothing left to undo or redo.
      focusableWhenDisabled
      {...props}
    />
  )
}

type LiquidRowProps = {
  row: Row
  /** Whether sugar and acid can be changed. */
  isOpen: boolean
  /** Whether to point out that this normally has no alcohol. */
  suggestTypical: boolean
  /** What to ask when this may be better left out, or empty. */
  question: string
  isMouseDown: boolean
  onToggle: () => void
  /** Called after clicking or tabbing away from sugar and acid. */
  onLeave: () => void
  onUseTypical: () => void
  onSetUnit: (unit: Unit) => void
  onSetCounted: (isCounted: boolean) => void
  onEdit: (field: Field, value: string) => void
  onNudge: (field: Field, value: string) => void
  onFinishEditing: () => void
  onEnter: () => void
  onRemove: () => void
}

function LiquidRow({
  row,
  isOpen,
  suggestTypical,
  question,
  isMouseDown,
  onToggle,
  onLeave,
  onUseTypical,
  onSetUnit,
  onSetCounted,
  onEdit,
  onNudge,
  onFinishEditing,
  onEnter,
  onRemove,
}: LiquidRowProps) {
  const { errors } = readRow(row)
  const solute = drySolute(row)
  const nextUnit = row.unit === 'ml' ? 'g' : row.unit === 'g' && row.hasDashes ? 'dash' : 'ml'
  const errorText = row.isCounted ? Object.values(errors).join('. ') : ''
  const sugarRef = useRef<HTMLInputElement>(null)
  /** The name the 0% remark was dismissed for, so that a new name can bring it back. */
  const [dismissedName, setDismissedName] = useState<string | null>(null)
  const showsRemark = useBetweenClicks(suggestTypical && row.name !== dismissedName, isMouseDown)
  const shownQuestion = useBetweenClicks(question, isMouseDown)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const boxesRef = useRef<HTMLDivElement>(null)
  const errorId = `error-${row.id}`
  const label = row.name || 'unnamed liquid'
  const typical = describeTypical(row)
  const summary = [describeWeighedMl(row), describeSolutes(row)].filter(Boolean).join(' · ')

  useEffect(() => {
    if (!isOpen) return
    // Closing moves the rows below, so wait until a click is over. Closing as soon as
    // focus leaves would move its target away while the button is still down.
    function onDone(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent && event.key !== 'Tab') return
      const path = event.composedPath()
      const isInside = [toggleRef.current, boxesRef.current].some((el) => el && path.includes(el))
      if (!isInside) onLeave()
    }
    document.addEventListener('click', onDone)
    document.addEventListener('keyup', onDone)
    return () => {
      document.removeEventListener('click', onDone)
      document.removeEventListener('keyup', onDone)
    }
  })

  function numberField(name: NumberField) {
    return {
      value: row[name],
      placeholder: '?',
      autoComplete: 'off',
      inputMode: 'decimal' as const,
      'aria-invalid': errors[name] !== undefined,
      'aria-describedby': errors[name] ? errorId : undefined,
      className: 'h-11 w-15 bg-card px-2 text-right text-foreground font-mono tabular-nums sm:w-18 md:text-base',
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onEdit(name, event.target.value),
      onBlur: onFinishEditing,
      onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.target.select(),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter') onEnter()
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        const size = STEP[name] * (event.shiftKey ? 10 : 1)
        const change = event.key === 'ArrowUp' ? size : -size
        const value = row.isCounted
          ? nudge(row[name], change, FIELD_MAX[name])
          : nudgeCount(row[name], change)
        if (value !== row[name]) onNudge(name, value)
      },
    }
  }

  const dontCount = (
    <Button
      variant="ghost"
      className="h-11 px-2 text-sm text-foreground underline underline-offset-4"
      aria-label={`Don’t count ${label}`}
      onClick={() => {
        // This button goes away. The small line stays, or for sugar only appears now.
        flushSync(() => onSetCounted(false))
        toggleRef.current?.focus()
      }}
    >
      Don’t count it
    </Button>
  )

  function remove(event: React.MouseEvent<HTMLElement>) {
    // Keep keyboard users in the list instead of losing their place.
    const item = event.currentTarget.closest('li')
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling
    if (neighbour) neighbour.querySelector<HTMLElement>('[data-remove]')?.focus()
    else onEnter()
    onRemove()
  }

  return (
    <li className="border-b py-1.5">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="-ml-2.5 min-w-0 flex-1">
          <NameField
            value={row.name}
            onChange={(value) => onEdit('name', value)}
            onBlur={onFinishEditing}
            onEnter={onEnter}
          />
          {solute ? (
            <p className="min-h-7 px-2.5 pb-1 text-sm text-muted-foreground first-letter:uppercase">
              {describeAdded(row).join(' · ') || `dry ${solute}`}
            </p>
          ) : (
            <button
              ref={toggleRef}
              type="button"
              className="min-h-7 rounded-md px-2.5 pb-1 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:text-foreground"
              aria-expanded={row.isCounted ? isOpen : undefined}
              aria-label={
                row.isCounted
                  ? `${label}: ${[summary, typical].filter(Boolean).join(', ')}. Change`
                  : `${label} is not counted. Count it`
              }
              onClick={row.isCounted ? onToggle : () => onSetCounted(true)}
            >
              {row.isCounted ? (
                summary
              ) : (
                <span className="underline decoration-dotted underline-offset-4">Not counted</span>
              )}
              {/* A phone has no room for this, but shows it once open. */}
              {row.isCounted && typical && !isOpen && <span className="max-sm:hidden"> · {typical}</span>}
            </button>
          )}
        </div>
        {row.isCounted ? (
          <>
            <div className="relative">
              <Input
                {...numberField('amount')}
                aria-label={`${label}, ${UNIT_NAMES[row.unit]}`}
                className={`${numberField('amount').className} w-20 ${row.unit === 'dash' ? 'pr-11' : 'pr-6.5'} pl-0.5 sm:w-24`}
              />
              {/* A phone's number keypad has no letters to type a unit with. */}
              <button
                type="button"
                className="absolute inset-y-0 right-0 min-w-6.5 rounded-r-md px-1 text-sm underline decoration-dotted underline-offset-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label={`${label} is in ${UNIT_NAMES[row.unit]}. Change to ${UNIT_NAMES[nextUnit]}`}
                onClick={() => onSetUnit(nextUnit)}
              >
                {row.unit}
              </button>
            </div>
            {solute ? (
              <span className="w-15 sm:w-18" />
            ) : (
              <Input {...numberField('abv')} aria-label={`${label}, ABV %`} />
            )}
          </>
        ) : (
          <Input
            {...numberField('amount')}
            inputMode="text"
            placeholder="any amount"
            aria-label={`${label}, amount`}
            aria-invalid={false}
            aria-describedby={undefined}
            className="h-11 w-36.5 bg-card px-2 text-right text-foreground sm:w-44 md:text-base"
          />
        )}
        <Button
          variant="ghost"
          className="size-11 text-muted-foreground"
          aria-label={`Remove ${label}`}
          data-remove
          onClick={remove}
        >
          <X />
        </Button>
      </div>
      {isOpen && row.isCounted && !solute && (
        <div
          ref={boxesRef}
          className="flex flex-wrap items-center gap-x-2 pt-1 pb-1.5 text-sm text-muted-foreground"
        >
          <label className="flex items-center gap-2">
            Sugar
            <Input
              {...numberField('sugar')}
              ref={sugarRef}
              autoFocus
              aria-label={`${label}, sugar g/L`}
            />
          </label>
          <label className="flex items-center gap-2">
            Acid
            <Input {...numberField('acid')} aria-label={`${label}, acid g/L`} />
          </label>
          g/L
          {/* The line below has the same button, so one is enough. */}
          {canUseTypical(row) && !showsRemark && (
            <Button
              variant="ghost"
              className="h-11 px-2 text-sm text-foreground underline underline-offset-4"
              onClick={() => {
                // The button goes away once used, so move on before it does.
                sugarRef.current?.focus()
                onUseTypical()
              }}
            >
              Use typical
            </Button>
          )}
          {typical && <span>· {typical}</span>}
          {/* An ABV means it is a liquid. The question below has the same button. */}
          {row.abv.trim() === '' && !shownQuestion && dontCount}
        </div>
      )}
      {shownQuestion && (
        <p className="flex flex-wrap items-center text-sm">
          {shownQuestion}
          {dontCount}
        </p>
      )}
      {showsRemark && (
        <p className="flex flex-wrap items-center text-sm">
          Usually 0% ABV.
          <Button
            variant="ghost"
            className="h-11 px-2 text-sm underline underline-offset-4"
            onClick={() => {
              // This line goes away too. The small line stays, and opens no keyboard on a phone.
              toggleRef.current?.focus()
              onUseTypical()
            }}
          >
            Use typical
          </Button>
          <Button
            variant="ghost"
            className="h-11 px-2 text-sm text-muted-foreground"
            onClick={() => {
              toggleRef.current?.focus()
              setDismissedName(row.name)
            }}
          >
            Dismiss
          </Button>
        </p>
      )}
      {errorText && (
        <p id={errorId} className="pb-1 text-sm text-destructive">
          {errorText}.
        </p>
      )}
    </li>
  )
}

type NameFieldProps = {
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  onEnter: () => void
}

/** Wraps long names, so it is always clear which liquid this is. */
function NameField({ value, onChange, onBlur, onEnter }: NameFieldProps) {
  const text = 'col-start-1 row-start-1 px-2.5 py-1 wrap-anywhere whitespace-pre-wrap'
  return (
    <div className="grid leading-6">
      {/* A hidden copy of the text gives the box its height. */}
      <span aria-hidden className={`${text} invisible border`}>
        {value}{' '}
      </span>
      <textarea
        aria-label="Name"
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          onEnter()
        }}
        autoComplete="off"
        className={`${text} w-full resize-none overflow-hidden rounded-lg border border-transparent bg-transparent outline-none hover:border-input focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`}
      />
    </div>
  )
}
