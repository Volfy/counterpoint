import { Undo2, X } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { calculateMix } from '@/calculations/mix'
import { MixResult, MixSummary } from '@/components/mix-result'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { drinkReducer, emptyDrink, nudge, readRow, type Row } from './drink.ts'
import { describeEntry, parseEntry, type Entry } from './entry.ts'
import { Guide } from './guide.tsx'

const negroni: Entry[] = [
  { name: 'Gin', volume: '30', abv: '43.1' },
  { name: 'Campari', volume: '30', abv: '25' },
  { name: 'Sweet vermouth', volume: '30', abv: '15' },
  { name: 'Melted ice', volume: '25', abv: '0' },
]

export function Calculator() {
  const [drink, dispatch] = useReducer(drinkReducer, emptyDrink)
  const [line, setLine] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const entryRef = useRef<HTMLInputElement>(null)

  const entry = parseEntry(line)
  const canUndo = drink.past.length > 0

  const counted = drink.rows.flatMap((row) => {
    const result = readRow(row)
    return 'liquid' in result ? [{ name: row.name, ...result.liquid }] : []
  })
  const mix = calculateMix(counted)
  const note = resultNote(
    counted.filter((liquid) => liquid.abvPercent === null && liquid.volumeMl > 0),
    drink.rows.length - counted.length,
  )

  function undo() {
    if (!canUndo) return
    dispatch({ type: 'undo' })
    setAnnouncement('Undone')
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isUndo =
        (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'z'
      // Text still in the entry box keeps the browser's own undo.
      if (!isUndo || (event.target === entryRef.current && line !== '')) return
      event.preventDefault()
      undo()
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
          <MixSummary mix={mix} note={note} />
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
              <div className="flex gap-2 border-b pb-2 text-sm text-muted-foreground" aria-hidden>
                <span className="flex-1">Liquid</span>
                <span className="w-18 pr-2.5 text-right">ml</span>
                <span className="w-18 pr-2.5 text-right">ABV %</span>
                <span className="w-11" />
              </div>
              <ul aria-label="Liquids">
                {drink.rows.map((row) => (
                  <LiquidRow
                    key={row.id}
                    row={row}
                    onEdit={(field, value) => dispatch({ type: 'edit', id: row.id, field, value })}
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
                onClick={() => dispatch({ type: 'add', entries: negroni })}
              >
                Fill in a Negroni
              </button>
            </p>
          )}

          <Button
            variant="ghost"
            className="mt-3 -ml-3 h-11 px-3 text-base aria-disabled:opacity-50"
            onClick={undo}
            disabled={!canUndo}
            focusableWhenDisabled
          >
            <Undo2 /> Undo
          </Button>
        </div>

        <div className="sticky top-6 hidden md:block">
          <MixResult mix={mix} note={note} />
        </div>
      </div>

      <Guide />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  )
}

function resultNote(unknown: { name: string }[], leftOut: number) {
  const notes = []
  if (unknown.length > 0) {
    notes.push(`No ABV for ${unknown.map((liquid) => liquid.name || 'unnamed liquid').join(', ')}.`)
  }
  if (leftOut > 0) {
    notes.push(`${leftOut} ${leftOut === 1 ? 'liquid' : 'liquids'} not counted.`)
  }
  return notes.join(' ')
}

type LiquidRowProps = {
  row: Row
  onEdit: (field: keyof Entry, value: string) => void
  onFinishEditing: () => void
  onEnter: () => void
  onRemove: () => void
}

function LiquidRow({ row, onEdit, onFinishEditing, onEnter, onRemove }: LiquidRowProps) {
  const result = readRow(row)
  const problem = 'problem' in result ? result.problem : null
  const problemId = `problem-${row.id}`
  const label = row.name || 'unnamed liquid'

  function field(name: keyof Entry) {
    return {
      value: row[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onEdit(name, event.target.value),
      onBlur: onFinishEditing,
      autoComplete: 'off',
    }
  }

  function numberField(name: 'volume' | 'abv', step: number, max?: number) {
    return {
      ...field(name),
      inputMode: 'decimal' as const,
      'aria-invalid': problem?.field === name && row[name] !== '',
      'aria-describedby': problem?.field === name ? problemId : undefined,
      className: 'h-11 w-18 bg-card text-right font-mono tabular-nums md:text-base',
      onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.target.select(),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter') onEnter()
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        const size = event.shiftKey ? step * 10 : step
        const value = nudge(row[name], event.key === 'ArrowUp' ? size : -size, max)
        if (value !== row[name]) onEdit(name, value)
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
      <div className="flex items-center gap-2">
        <Input
          {...field('name')}
          aria-label="Name"
          onKeyDown={(event) => event.key === 'Enter' && onEnter()}
          className="-ml-2.5 h-11 flex-1 border-transparent hover:border-input md:text-base dark:bg-transparent"
        />
        <Input {...numberField('volume', 1)} aria-label={`${label}, ml`} placeholder="–" />
        <Input {...numberField('abv', 0.5, 100)} aria-label={`${label}, ABV %`} placeholder="?" />
        <Button
          variant="ghost"
          className="size-11 text-muted-foreground"
          aria-label={`Remove ${label}`}
          onClick={remove}
        >
          <X />
        </Button>
      </div>
      {problem && (
        <p id={problemId} className="pb-1 text-sm text-muted-foreground">
          {problem.message}, so not counted.
        </p>
      )}
    </li>
  )
}
