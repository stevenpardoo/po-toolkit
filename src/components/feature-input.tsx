import { Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'

export interface FeatureInputProps {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  isLoading: boolean
  error?: string
}

export function FeatureInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  error,
}: FeatureInputProps) {
  const disabled = isLoading || value.trim().length === 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nueva feature</CardTitle>
        <CardDescription>
          Describe el contexto, los usuarios afectados y el problema que la
          feature resuelve. La IA estimará Reach, Impact, Confidence y Effort.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <label
            htmlFor="feature-description"
            className="text-sm font-medium leading-none"
          >
            Descripción de la feature
          </label>
          <Textarea
            id="feature-description"
            rows={4}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={isLoading}
            placeholder="Describe la feature: contexto, usuarios afectados, problema que resuelve…"
            className="min-h-[120px]"
          />
          {value.length > 0 && (
            <p className="text-xs text-[var(--color-muted-foreground)]">
              {value.length} caracteres
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={onSubmit} disabled={disabled}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Calculando…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Calcular RICE
              </>
            )}
          </Button>
          {error && (
            <p className="text-sm text-[var(--color-destructive)]">{error}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default FeatureInput
