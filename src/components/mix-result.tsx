import type { Mix } from '@/calculations/mix'

type MixResultProps = {
  mix: Mix
  /** What stops the result from being known. */
  issues?: string[]
}

export function MixResult({ mix, issues = [] }: MixResultProps) {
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
      {issues.length > 0 && (
        <ul className="mt-4 space-y-1 border-t pt-3 text-sm wrap-anywhere">
          {issues.map((issue, i) => (
            <li key={i}>{issue}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** The same result in a strip for narrow screens, which keeps to one line of issues. */
export function MixSummary({ mix, issues = [] }: MixResultProps) {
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
      {issues.length > 0 && (
        <p className="mt-1 flex text-sm">
          <span className="truncate">{issues[0]}</span>
          {issues.length > 1 && <span className="shrink-0">, and {issues.length - 1} more</span>}
        </p>
      )}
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
