import { Target, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { RiceFeature } from '@/types/rice'

export type RiceComponentKey = 'reach' | 'impact' | 'confidence' | 'effort'

export interface RiceResultProps {
  feature: RiceFeature
  rank: number
  totalFeatures: number
  onUpdate: (component: RiceComponentKey, value: number) => void
  onDelete: () => void
}

const IMPACT_OPTIONS = [0.25, 0.5, 1, 2, 3] as const

const IMPACT_LABELS: Record<number, string> = {
  0.25: 'Mínimo',
  0.5: 'Bajo',
  1: 'Medio',
  2: 'Alto',
  3: 'Masivo',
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

function formatScore(score: number | null): string {
  if (score === null) return '—'
  return Math.round(score).toLocaleString('es-CO')
}

function safeNumber(raw: string): number {
  if (raw.trim() === '') return 0
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

interface SubFieldProps {
  label: string
  description: string
  highlight: string
  value: number
  reasoning: string
  onChange: (n: number) => void
  step?: number
  min?: number
  max?: number
}

function SubField({ label, description, highlight, value, reasoning, onChange, step, min, max }: SubFieldProps) {
  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
            {label}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)] opacity-70">
            {description}
          </p>
        </div>
        <span className="shrink-0 rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-foreground)]">
          {highlight}
        </span>
      </div>
      <Input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(safeNumber(e.target.value))}
      />
      {reasoning && (
        <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
          <span className="font-medium">IA: </span>{reasoning}
        </p>
      )}
    </div>
  )
}

interface ImpactFieldProps {
  value: number
  reasoning: string
  onChange: (n: number) => void
}

function ImpactField({ value, reasoning, onChange }: ImpactFieldProps) {
  const label = IMPACT_LABELS[value] ?? ''
  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
            Impacto
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)] opacity-70">
            ¿Cuánto mejora la vida de cada usuario? Escala fija: 0.25 → 3
          </p>
        </div>
        {label && (
          <span className="shrink-0 rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-foreground)]">
            {label}
          </span>
        )}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(safeNumber(e.target.value))}
        className={cn(
          'flex h-10 w-full rounded-md border border-[var(--color-input)] bg-[var(--color-background)] px-3 py-2 text-sm',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
        )}
      >
        {IMPACT_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt} — {IMPACT_LABELS[opt]}
          </option>
        ))}
      </select>
      {reasoning && (
        <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
          <span className="font-medium">IA: </span>{reasoning}
        </p>
      )}
    </div>
  )
}

export function RiceResult({ feature, rank, totalFeatures, onUpdate, onDelete }: RiceResultProps) {
  const title = (feature.description || feature.title || 'Sin título').slice(0, 80)
  const score = computeScore(feature)
  const r = feature.scores.reach.value
  const c = feature.scores.confidence.value
  const e = feature.scores.effort.value

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-base font-semibold leading-snug">{title}</div>
            {feature.edited && (
              <span className="inline-block rounded-md bg-[var(--color-muted)] px-2 py-0.5 text-xs text-[var(--color-muted-foreground)]">
                editado
              </span>
            )}
          </div>
          <div className="flex items-start gap-2">
            <div className="flex flex-col items-end gap-0.5">
              <div className="flex items-center gap-1 text-xs text-[var(--color-muted-foreground)]">
                <Target className="h-3.5 w-3.5" />
                <span>Puntaje RICE</span>
              </div>
              <div className="text-3xl font-bold leading-tight tabular-nums">
                {formatScore(score)}
              </div>
              {totalFeatures > 1 ? (
                <p className="text-[10px] font-semibold text-[var(--color-muted-foreground)]">
                  #{rank} de {totalFeatures} features
                </p>
              ) : (
                <p className="text-[10px] text-[var(--color-muted-foreground)]">
                  Agrega más features para comparar
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onDelete}
              aria-label="Eliminar feature"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Fórmula con valores reales */}
        <div className="mt-3 rounded-md bg-[var(--color-muted)] px-3 py-2 text-xs text-[var(--color-muted-foreground)]">
          <span className="font-semibold text-[var(--color-foreground)]">Cálculo: </span>
          <span className="font-mono">
            ({r.toLocaleString('es-CO')} × {feature.scores.impact.value} × {c}%) ÷ {e}
          </span>
          {score !== null && (
            <span className="font-semibold text-[var(--color-foreground)]"> = {formatScore(score)}</span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SubField
            label="Alcance (R)"
            description="Usuarios que ejecutarán esta acción en el trimestre · usuarios activos × % que la usarán"
            highlight={`${r.toLocaleString('es-CO')} usuarios`}
            value={r}
            reasoning={feature.scores.reach.reasoning}
            onChange={(n) => onUpdate('reach', n)}
            min={0}
            step={1}
          />
          <ImpactField
            value={feature.scores.impact.value}
            reasoning={feature.scores.impact.reasoning}
            onChange={(n) => onUpdate('impact', n)}
          />
          <SubField
            label="Confianza (C)"
            description="Certeza en tus estimados · 0% = hipótesis, 100% = certeza"
            highlight={`${c}%`}
            value={c}
            reasoning={feature.scores.confidence.reasoning}
            onChange={(n) => onUpdate('confidence', n)}
            min={0}
            max={100}
            step={5}
          />
          <SubField
            label="Esfuerzo (E)"
            description="Trabajo total en personas-mes · 0.5 = medio mes, 2 = un dev 2 meses"
            highlight={`${e} persona${e === 1 ? '' : 's'}-mes`}
            value={e}
            reasoning={feature.scores.effort.reasoning}
            onChange={(n) => onUpdate('effort', n)}
            min={0.5}
            step={0.5}
          />
        </div>

        {feature.scores.summary && (
          <div className="rounded-lg bg-[var(--color-muted)] p-3">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Conclusión IA
            </div>
            <p className="text-sm leading-relaxed text-[var(--color-muted-foreground)]">
              {feature.scores.summary}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default RiceResult
