import type { Mix } from '@/calculations/mix'

type MixResultProps = { mix: Mix; note?: string }

export function MixResult({ mix, note }: MixResultProps) {
  return (
    <section aria-label="Result" className="rounded-lg border bg-card p-5">
      <dl>
        <dt className="text-sm text-muted-foreground">Estimated strength</dt>
        <dd className="font-mono text-4xl tracking-tight tabular-nums">{formatStrength(mix)}</dd>
        <div className="mt-5 flex justify-between border-t pt-3">
          <dt className="text-muted-foreground">Volume</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.volumeMl, ' ml')}</dd>
        </div>
        <div className="mt-2 flex justify-between">
          <dt className="text-muted-foreground">Alcohol</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.alcoholMl, ' ml')}</dd>
        </div>
      </dl>
      {note && <p className="mt-4 border-t pt-3 text-sm wrap-anywhere">{note}</p>}
    </section>
  )
}

/** The same result in a strip, for narrow screens. */
export function MixSummary({ mix, note }: MixResultProps) {
  return (
    <section aria-label="Result">
      <dl className="flex items-end justify-between gap-4">
        <div>
          <dt className="text-sm text-muted-foreground">Est. strength</dt>
          <dd className="font-mono text-2xl tracking-tight tabular-nums">{formatStrength(mix)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-sm text-muted-foreground">Volume</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.volumeMl, ' ml')}</dd>
        </div>
        <div className="text-right">
          <dt className="text-sm text-muted-foreground">Alcohol</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.alcoholMl, ' ml')}</dd>
        </div>
      </dl>
      {note && <p className="mt-1 text-sm wrap-anywhere">{note}</p>}
    </section>
  )
}

/** With no liquid there is nothing to be unknown, so show a dash. */
function formatStrength(mix: Mix) {
  return mix.volumeMl === 0 ? '–' : formatAmount(mix.abvPercent, '%')
}

function formatAmount(value: number | null, unit: string) {
  return value === null ? 'Unknown' : `${value.toFixed(1)}${unit}`
}
