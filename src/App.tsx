import { Download, Info, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeatureInput } from '@/components/feature-input'
import { RiceResult } from '@/components/rice-result'
import { RiceTable } from '@/components/rice-table'
import { useRiceStore } from '@/hooks/use-rice-store'
import type { RiceFeature } from '@/types/rice'

function computeScore(f: RiceFeature): number {
  const e = f.scores.effort.value
  if (!e || e <= 0) return -Infinity
  const raw = (f.scores.reach.value * f.scores.impact.value * (f.scores.confidence.value / 100)) / e
  return Number.isFinite(raw) ? raw : -Infinity
}

function App() {
  const {
    features,
    currentInput,
    setCurrentInput,
    isLoading,
    error,
    addFeature,
    updateFeature,
    deleteFeature,
    exportCsv,
  } = useRiceStore()

  // Calcular ranking para pasarle a cada card
  const sorted = [...features].sort((a, b) => computeScore(b) - computeScore(a))
  const rankMap = Object.fromEntries(sorted.map((f, i) => [f.id, i + 1]))

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--color-border)] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[var(--color-primary)]" />
          <span className="font-semibold">po-toolkit</span>
          <span className="text-xs text-[var(--color-muted-foreground)] ml-2">v0.1</span>
        </div>
      </header>

      <main className="flex-1 px-6 py-10">
        <div className="max-w-4xl mx-auto space-y-8">

          {/* Guía RICE */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-5 py-4 space-y-4">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--color-foreground)]">¿Qué es RICE?</p>
                <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">
                  Un modelo de priorización: describes la feature y la IA estima los cuatro componentes.
                  El <strong>puntaje no es absoluto</strong> — solo tiene sentido comparando features entre sí dentro de tu mismo backlog.
                  Una feature con el doble de puntaje genera el doble de valor esperado por unidad de esfuerzo.
                </p>
              </div>
            </div>

            <div className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] px-4 py-2 text-center font-mono text-sm font-semibold text-[var(--color-foreground)]">
              Puntaje = (Alcance × Impacto × Confianza%) ÷ Esfuerzo
            </div>

            {/* Escalas por componente */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              {/* Alcance */}
              <div className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--color-primary)] text-[10px] font-bold text-[var(--color-primary-foreground)]">R</span>
                  <span className="text-xs font-semibold text-[var(--color-foreground)]">Alcance (Reach)</span>
                </div>
                <p className="text-[11px] text-[var(--color-muted-foreground)] leading-snug">
                  Cuántos usuarios <strong className="text-[var(--color-foreground)]">ejecutarán esta acción concreta</strong> en el próximo trimestre — no quiénes se benefician, sino quiénes realmente la usan.
                </p>
                <div className="rounded bg-[var(--color-muted)] px-2.5 py-2 space-y-1">
                  <p className="text-[10px] font-semibold text-[var(--color-foreground)]">Cómo calcularlo:</p>
                  <p className="font-mono text-[11px] text-[var(--color-foreground)]">
                    Reach = usuarios activos × % que usarán esto
                  </p>
                  <p className="text-[10px] text-[var(--color-muted-foreground)]">
                    Ej: 50.000 MAU × 30% que se quejan del login = <strong className="text-[var(--color-foreground)]">15.000</strong>
                  </p>
                </div>
                <p className="text-[10px] text-[var(--color-muted-foreground)] italic">
                  El número varía según el tamaño de tu producto. Lo que importa es usar siempre la misma base para todas tus features.
                </p>
              </div>

              {/* Impacto */}
              <div className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--color-primary)] text-[10px] font-bold text-[var(--color-primary-foreground)]">I</span>
                  <span className="text-xs font-semibold text-[var(--color-foreground)]">Impacto — escala fija</span>
                </div>
                <p className="text-[11px] text-[var(--color-muted-foreground)]">Cuánto mejora la experiencia de cada usuario afectado. Solo se pueden usar estos 5 valores.</p>
                <div className="space-y-0.5 text-[10px]">
                  {[
                    ['0.25', 'Mínimo — detalle menor'],
                    ['0.5', 'Bajo — pequeña mejora'],
                    ['1', 'Medio — mejora notable  ← más común'],
                    ['2', 'Alto — mejora sustancial'],
                    ['3', 'Masivo — transformacional'],
                  ].map(([val, label]) => (
                    <div key={val} className="flex justify-between gap-2 text-[var(--color-muted-foreground)]">
                      <span className="font-mono font-bold text-[var(--color-foreground)]">{val}</span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Confianza */}
              <div className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--color-primary)] text-[10px] font-bold text-[var(--color-primary-foreground)]">C</span>
                  <span className="text-xs font-semibold text-[var(--color-foreground)]">Confianza — de 0% a 100%</span>
                </div>
                <p className="text-[11px] text-[var(--color-muted-foreground)]">Qué tan seguros estás de los estimados de alcance e impacto. 100% prácticamente nunca aplica.</p>
                <div className="space-y-0.5 text-[10px]">
                  {[
                    ['< 30%', 'Hipótesis, sin datos'],
                    ['30 – 60%', 'Indicios, datos parciales'],
                    ['60 – 80%', 'Bien fundamentado  ← rango típico'],
                    ['> 80%', 'Alta certeza'],
                  ].map(([range, label]) => (
                    <div key={range} className="flex justify-between gap-2 text-[var(--color-muted-foreground)]">
                      <span className="font-mono font-medium text-[var(--color-foreground)]">{range}</span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Esfuerzo */}
              <div className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--color-primary)] text-[10px] font-bold text-[var(--color-primary-foreground)]">E</span>
                  <span className="text-xs font-semibold text-[var(--color-foreground)]">Esfuerzo — personas-mes</span>
                </div>
                <p className="text-[11px] text-[var(--color-muted-foreground)]">Trabajo total para construir la feature (diseño + desarrollo + QA). Mínimo: 0.5.</p>
                <div className="space-y-0.5 text-[10px]">
                  {[
                    ['0.5', '2 semanas (1 persona)'],
                    ['1', '1 mes'],
                    ['2 – 3', 'Un trimestre'],
                    ['6+', 'Proyecto grande — considera dividir'],
                  ].map(([val, label]) => (
                    <div key={val} className="flex justify-between gap-2 text-[var(--color-muted-foreground)]">
                      <span className="font-mono font-medium text-[var(--color-foreground)]">{val}</span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

          <FeatureInput
            value={currentInput}
            onChange={setCurrentInput}
            onSubmit={addFeature}
            isLoading={isLoading}
            error={error}
          />

          {features.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Tus features evaluadas ({features.length})
                </h2>
                <Button variant="outline" onClick={exportCsv}>
                  <Download className="h-4 w-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>

              <div className="space-y-4">
                {features.map((f) => (
                  <RiceResult
                    key={f.id}
                    feature={f}
                    rank={rankMap[f.id]}
                    totalFeatures={features.length}
                    onUpdate={(component, value) => updateFeature(f.id, component, value)}
                    onDelete={() => deleteFeature(f.id)}
                  />
                ))}
              </div>

              <RiceTable features={features} />
            </>
          ) : (
            <RiceTable features={[]} />
          )}
        </div>
      </main>

      <footer className="border-t border-[var(--color-border)] px-6 py-4 text-center text-xs text-[var(--color-muted-foreground)]">
        Built by Steven Pardo · PO IA First
      </footer>
    </div>
  )
}

export default App
