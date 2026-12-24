import { Redo2, Undo2, X } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { calculateMix } from '@/calculations/mix'
import { MixResult, MixSummary } from '@/components/mix-result'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  describeIssue,
  drinkReducer,
  emptyDrink,
  nudge,
  readRow,
  type DrinkAction,
  type Field,
  type Row,
} from './drink.ts'
import { describeEntry, parseEntry } from './entry.ts'
import { Guide } from './guide.tsx'

const negroni = ['Gin 30 43.1', 'Campari 30 25', 'Sweet vermouth 30 15', 'Melted ice 25']
  .map(parseEntry)
  .filter((entry) => entry !== null)

export function Calculator() {
  const [drink, dispatch] = useReducer(drinkReducer, emptyDrink)
  const [line, setLine] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const entryRef = useRef<HTMLInputElement>(null)

  const entry = parseEntry(line)
  const canUndo = drink.past.length > 0
  const canRedo = drink.future.length > 0

  const mix = calculateMix(drink.rows.map((row) => readRow(row).liquid))
  const issues = drink.rows.map(describeIssue).filter((issue) => issue !== null)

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

  function fillInNegroni() {
    dispatch({ type: 'add', entries: negroni })
    setAnnouncement('Added a Negroni')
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

      <div className="mt-6 grid items-start gap-x-10 md:grid-cols-[1fr_15rem]">
        <div className="sticky top-0 z-10 -mx-4 mb-4 border-b bg-background px-4 py-3 md:hidden">
          <MixSummary mix={mix} issues={issues} />
        </div>

        <div className="min-w-0">
          <form onSubmit={addEntry}>
            <div className="flex gap-2">
              <Input
                ref={entryRef}
                value={line}
                onChange={(event) => setLine(event.target.value)}
                aria-label="Add a liquid: name, ml, ABV"
                aria-describedby="entry-preview"
                placeholder="gin 30 43.1"
                autoComplete="off"
                autoFocus
                className="h-11 bg-card px-3 md:text-base"
              />
              <Button type="submit" className="h-11 px-4 text-base">
                Add
              </Button>
            </div>
            <p id="entry-preview" className="mt-2 min-h-6 text-muted-foreground">
              {entry ? describeEntry(entry) : 'Name, ml, ABV %'}
            </p>
          </form>

          {drink.rows.length > 0 ? (
            <div className="mt-4">
              <div className="flex gap-1.5 border-b pb-2 text-sm sm:gap-2 text-muted-foreground" aria-hidden>
                <span className="flex-1">Liquid</span>
                <span className="w-16 pr-2.5 text-right sm:w-18">ml</span>
                <span className="w-16 pr-2.5 text-right sm:w-18">ABV %</span>
                <span className="w-11" />
              </div>
              <ul aria-label="Liquids">
                {drink.rows.map((row) => (
                  <LiquidRow
                    key={row.id}
                    row={row}
                    onEdit={(field, value) => dispatch({ type: 'edit', id: row.id, field, value })}
                    onNudge={(field, value) =>
                      dispatchAndRefocus({ type: 'edit', id: row.id, field, value })
                    }
                    onFinishEditing={() => dispatch({ type: 'finishEditing' })}
                    onEnter={() => entryRef.current?.focus()}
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
                onClick={fillInNegroni}
              >
                Fill in a Negroni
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
          <MixResult mix={mix} issues={issues} />
        </div>
      </div>

      <Guide />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  )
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
  onEdit: (field: Field, value: string) => void
  onNudge: (field: Field, value: string) => void
  onFinishEditing: () => void
  onEnter: () => void
  onRemove: () => void
}

function LiquidRow({
  row,
  onEdit,
  onNudge,
  onFinishEditing,
  onEnter,
  onRemove,
}: LiquidRowProps) {
  const { volumeError, abvError } = readRow(row)
  const errorId = `error-${row.id}`
  const label = row.name || 'unnamed liquid'

  function numberField(name: 'volume' | 'abv', error: string | null, step: number, max?: number) {
    return {
      value: row[name],
      placeholder: '?',
      autoComplete: 'off',
      inputMode: 'decimal' as const,
      'aria-invalid': error !== null,
      'aria-describedby': error ? errorId : undefined,
      className: 'h-11 w-16 bg-card text-right font-mono tabular-nums sm:w-18 md:text-base',
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onEdit(name, event.target.value),
      onBlur: onFinishEditing,
      onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.target.select(),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter') onEnter()
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        const size = event.shiftKey ? step * 10 : step
        const value = nudge(row[name], event.key === 'ArrowUp' ? size : -size, max)
        if (value !== row[name]) onNudge(name, value)
      },
    }
  }

  function remove(event: React.MouseEvent<HTMLElement>) {
    // Keep keyboard users in the list instead of losing their place.
    const item = event.currentTarget.closest('li')
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling
    if (neighbour) neighbour.querySelector('button')?.focus()
    else onEnter()
    onRemove()
  }

  return (
    <li className="border-b py-1.5">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <NameField
          value={row.name}
          onChange={(value) => onEdit('name', value)}
          onBlur={onFinishEditing}
          onEnter={onEnter}
        />
        <Input {...numberField('volume', volumeError, 1)} aria-label={`${label}, ml`} />
        <Input {...numberField('abv', abvError, 0.5, 100)} aria-label={`${label}, ABV %`} />
        <Button
          variant="ghost"
          className="size-11 text-muted-foreground"
          aria-label={`Remove ${label}`}
          onClick={remove}
        >
          <X />
        </Button>
      </div>
      {(volumeError || abvError) && (
        <p id={errorId} className="pb-1 text-sm text-destructive">
          {[volumeError, abvError].filter(Boolean).join('. ')}.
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
  const text = 'col-start-1 row-start-1 px-2.5 py-2 wrap-anywhere whitespace-pre-wrap'
  return (
    <div className="-ml-2.5 grid min-h-11 min-w-0 flex-1 leading-6">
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
