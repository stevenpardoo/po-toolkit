import { Download, Sparkles } from 'lucide-react'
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
