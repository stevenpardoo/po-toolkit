import { Card } from '@/components/ui/card'
import type { RiceFeature } from '@/types/rice'

export interface RiceTableProps {
  features: RiceFeature[]
}

function computeScore(feature: RiceFeature): number | null {
  const r = feature.scores.reach.value
  const i = feature.scores.impact.value
  const c = feature.scores.confidence.value
  const e = feature.scores.effort.value
  if (!e || e <= 0) return null
  const raw = (r * i * (c / 100)) / e
  if (!Number.isFinite(raw)) return null
  return raw
}

function formatNumber(n: number, fractionDigits = 2): string {
  return n.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  })
}

function formatScore(score: number | null): string {
  if (score === null) return '—'
  return Math.round(score).toLocaleString('es-CO')
}

export function RiceTable({ features }: RiceTableProps) {
  if (features.length === 0) {
    return (
      <Card className="border-dashed">
        <div className="flex items-center justify-center p-10 text-center">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Aún no has evaluado ninguna feature. Pega una descripción arriba y
            dale a Calcular RICE.
          </p>
        </div>
      </Card>
    )
  }

  const ranked = [...features]
    .map((f) => ({ feature: f, score: computeScore(f) }))
    .sort((a, b) => {
      const sa = a.score ?? -Infinity
      const sb = b.score ?? -Infinity
      return sb - sa
    })

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)] text-left text-xs uppercase tracking-wide text-[var(--color-muted-foreground)]">
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Feature</th>
              <th className="px-4 py-3 text-right font-semibold">Alcance</th>
              <th className="px-4 py-3 text-right font-semibold">Impacto</th>
              <th className="px-4 py-3 text-right font-semibold">Confianza %</th>
              <th className="px-4 py-3 text-right font-semibold">Esfuerzo</th>
              <th className="px-4 py-3 text-right font-semibold">Puntaje</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map(({ feature, score }, idx) => {
              const desc = (feature.description || feature.title || '').slice(
                0,
                60,
              )
              return (
                <tr
                  key={feature.id}
                  className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-muted)]/40"
                >
                  <td className="px-4 py-3 text-[var(--color-muted-foreground)] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3">{desc}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatNumber(feature.scores.reach.value, 0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatNumber(feature.scores.impact.value, 2)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatNumber(feature.scores.confidence.value, 0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatNumber(feature.scores.effort.value, 2)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">
                    {formatScore(score)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export default RiceTable
