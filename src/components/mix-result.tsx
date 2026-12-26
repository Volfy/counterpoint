import type { Mix } from '@/calculations/mix'

type MixResultProps = {
  mix: Mix
  /** What stops the result from being known. */
  issues?: string[]
  /** Names of what is left out of the result. */
  uncounted?: string[]
}

export function MixResult({ mix, issues = [], uncounted = [] }: MixResultProps) {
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
        <Solute label="Sugar" perLitre={mix.sugarGPerL} total={mix.sugarG} mix={mix} />
        <Solute label="Acid" perLitre={mix.acidGPerL} total={mix.acidG} mix={mix} />
      </dl>
      {issues.length > 0 && (
        <ul className="mt-4 space-y-1 border-t pt-3 text-sm wrap-anywhere">
          {issues.map((issue, i) => (
            <li key={i}>{issue}</li>
          ))}
        </ul>
      )}
      {uncounted.length > 0 && (
        <p className="mt-4 border-t pt-3 text-sm wrap-anywhere text-muted-foreground">
          Not counted: {uncounted.join(', ')}
        </p>
      )}
    </section>
  )
}

type SoluteProps = { label: string; perLitre: number | null; total: number | null; mix: Mix }

function Solute({ label, perLitre, total, mix }: SoluteProps) {
  return (
    <div className="mt-3 flex justify-between border-t pt-3">
      <dt className="text-muted-foreground">{label}</dt>
      <div className="text-right font-mono tabular-nums">
        <dd>{formatPerLitre(perLitre, mix)}</dd>
        {total !== null && mix.volumeMl !== 0 && (
          <dd className="text-sm text-muted-foreground">{formatAmount(total, ' g')} in total</dd>
        )}
      </div>
    </div>
  )
}

/** The main results in a strip for narrow screens, with one line for issues and one for what is left out. */
export function MixSummary({ mix, issues = [], uncounted = [] }: MixResultProps) {
  return (
    <section aria-label="Result">
      <dl className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 whitespace-nowrap max-[22rem]:text-sm max-[22rem]:tracking-tight">
        <div>
          <dt className="text-sm text-muted-foreground">Est. strength</dt>
          <dd className="font-mono text-2xl tracking-tight tabular-nums">{formatStrength(mix)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Volume</dt>
          <dd className="font-mono tabular-nums">{formatAmount(mix.volumeMl, ' ml')}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Sugar</dt>
          <dd className="font-mono tabular-nums">{formatPerLitre(mix.sugarGPerL, mix)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Acid</dt>
          <dd className="font-mono tabular-nums">{formatPerLitre(mix.acidGPerL, mix)}</dd>
        </div>
      </dl>
      {issues.length > 0 && (
        <p className="mt-1 flex text-sm">
          <span className="truncate">{issues[0]}</span>
          {issues.length > 1 && <span className="shrink-0">, and {issues.length - 1} more</span>}
        </p>
      )}
      {uncounted.length > 0 && (
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {/* The latest first, as the end may not fit. */}
          {uncounted.length} not counted: {uncounted.toReversed().join(', ')}
        </p>
      )}
    </section>
  )
}

/** With no liquid there is nothing to be unknown, so show a dash. */
function formatStrength(mix: Mix) {
  return mix.volumeMl === 0 ? '–' : formatAmount(mix.abvPercent, '%')
}

/** Tenths matter for acid at 8.7 g/L, but not for sugar at 93. */
function formatPerLitre(value: number | null, mix: Mix) {
  if (mix.volumeMl === 0) return '–'
  return value !== null && value >= 10 ? `${value.toFixed(0)} g/L` : formatAmount(value, ' g/L')
}

function formatAmount(value: number | null, unit: string) {
  return value === null ? 'Unknown' : `${value.toFixed(1)}${unit}`
}
