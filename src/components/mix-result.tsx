import type { Mix } from '@/calculations/mix'

export function MixResult({ mix }: { mix: Mix }) {
  return (
    <section aria-label="Result" className="rounded-lg border bg-card p-5">
      <dl>
        <dt className="text-sm text-muted-foreground">Estimated strength</dt>
        <dd className="font-mono text-4xl tracking-tight tabular-nums">
          {formatAmount(mix.abvPercent, '%')}
        </dd>
        <div className="mt-5 flex justify-between border-t pt-3">
          <dt className="text-muted-foreground">Volume</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.volumeMl, ' ml')}</dd>
        </div>
        <div className="mt-2 flex justify-between">
          <dt className="text-muted-foreground">Alcohol</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.alcoholMl, ' ml')}</dd>
        </div>
      </dl>
    </section>
  )
}

function formatAmount(value: number | null, unit: string) {
  return value === null ? 'Unknown' : `${value.toFixed(1)}${unit}`
}
