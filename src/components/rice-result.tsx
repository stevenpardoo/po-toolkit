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
  onUpdate: (component: RiceComponentKey, value: number) => void
  onDelete: () => void
}

const IMPACT_OPTIONS = [0.25, 0.5, 1, 2, 3] as const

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
  return score.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function safeNumber(raw: string): number {
  if (raw.trim() === '') return 0
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

interface SubFieldProps {
  label: string
  value: number
  reasoning: string
  onChange: (n: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
}

function SubField({
  label,
  value,
  reasoning,
  onChange,
  step,
  min,
  max,
  suffix,
}: SubFieldProps) {
  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
          {label}
        </span>
        {suffix && (
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {suffix}
          </span>
        )}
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
          {reasoning}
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
  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] p-3">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
        Impact
      </span>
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
            {opt} —{' '}
            {opt === 0.25
              ? 'mínimo'
              : opt === 0.5
                ? 'bajo'
                : opt === 1
                  ? 'medio'
                  : opt === 2
                    ? 'alto'
                    : 'masivo'}
          </option>
        ))}
      </select>
      {reasoning && (
        <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
          {reasoning}
        </p>
      )}
    </div>
  )
}

export function RiceResult({ feature, onUpdate, onDelete }: RiceResultProps) {
  const title = (feature.description || feature.title || 'Sin título').slice(0, 80)
  const score = computeScore(feature)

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
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1 text-xs text-[var(--color-muted-foreground)]">
                <Target className="h-3.5 w-3.5" />
                <span>RICE</span>
              </div>
              <div className="text-3xl font-bold leading-tight tabular-nums">
                {formatScore(score)}
              </div>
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
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SubField
            label="Reach"
            value={feature.scores.reach.value}
            reasoning={feature.scores.reach.reasoning}
            onChange={(n) => onUpdate('reach', n)}
            min={0}
            step={1}
            suffix="users/trim."
          />
          <ImpactField
            value={feature.scores.impact.value}
            reasoning={feature.scores.impact.reasoning}
            onChange={(n) => onUpdate('impact', n)}
          />
          <SubField
            label="Confidence"
            value={feature.scores.confidence.value}
            reasoning={feature.scores.confidence.reasoning}
            onChange={(n) => onUpdate('confidence', n)}
            min={0}
            max={100}
            step={5}
            suffix="%"
          />
          <SubField
            label="Effort"
            value={feature.scores.effort.value}
            reasoning={feature.scores.effort.reasoning}
            onChange={(n) => onUpdate('effort', n)}
            min={0.5}
            step={0.5}
            suffix="person-months"
          />
        </div>

        {feature.scores.summary && (
          <div className="rounded-lg bg-[var(--color-muted)] p-3">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Resumen IA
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
