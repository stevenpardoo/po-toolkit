import { Download, Info, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeatureInput } from '@/components/feature-input'
import { RiceResult } from '@/components/rice-result'
import { RiceTable } from '@/components/rice-table'
import { useRiceStore } from '@/hooks/use-rice-store'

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

          {/* Intro RICE */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-4 py-4 space-y-3">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[var(--color-foreground)]">
                  ¿Qué es RICE?
                </p>
                <p className="text-xs text-[var(--color-muted-foreground)]">
                  Es un modelo de priorización que te ayuda a decidir qué features construir primero.
                  Describes la feature en lenguaje natural y la IA estima los cuatro componentes.
                  El puntaje no tiene tope — solo sirve para <strong>comparar features entre sí</strong>: mayor puntaje = mayor prioridad.
                </p>
              </div>
            </div>

            <div className="font-mono text-center text-sm font-semibold text-[var(--color-foreground)]">
              Puntaje = (Alcance × Impacto × Confianza%) ÷ Esfuerzo
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                {
                  letter: 'R',
                  name: 'Alcance',
                  desc: 'Usuarios que usarán esto en el próximo trimestre',
                  range: 'Sin tope · número absoluto',
                },
                {
                  letter: 'I',
                  name: 'Impacto',
                  desc: '¿Cuánto cambia la vida de cada usuario afectado?',
                  range: 'Escala fija: 0.25 · 0.5 · 1 · 2 · 3',
                },
                {
                  letter: 'C',
                  name: 'Confianza',
                  desc: '¿Qué tan seguros estás de tus estimados?',
                  range: 'De 0% (hipótesis) a 100% (certeza)',
                },
                {
                  letter: 'E',
                  name: 'Esfuerzo',
                  desc: 'Tiempo total de trabajo para construirlo',
                  range: 'En personas-mes · mínimo 0.5',
                },
              ].map(({ letter, name, desc, range }) => (
                <div key={letter} className="rounded-md bg-[var(--color-background)] border border-[var(--color-border)] p-2 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--color-primary)] text-[10px] font-bold text-[var(--color-primary-foreground)]">
                      {letter}
                    </span>
                    <span className="text-xs font-semibold text-[var(--color-foreground)]">{name}</span>
                  </div>
                  <p className="text-[11px] text-[var(--color-muted-foreground)] leading-snug">{desc}</p>
                  <p className="text-[10px] text-[var(--color-muted-foreground)] opacity-70 font-mono">{range}</p>
                </div>
              ))}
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
