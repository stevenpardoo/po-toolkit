import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--color-border)] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[var(--color-primary)]" />
          <span className="font-semibold">po-toolkit</span>
          <span className="text-xs text-[var(--color-muted-foreground)] ml-2">v0.1</span>
        </div>
      </header>

      <main className="flex-1 px-6 py-16">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Tu backlog, priorizado por IA en{' '}
            <span className="text-[var(--color-primary)]">30 segundos</span>
          </h1>
          <p className="text-lg text-[var(--color-muted-foreground)] max-w-xl mx-auto">
            Pega la descripcion de tu feature, obten RICE, ICE, MoSCoW y Kano calculados con criterio.
            Edita, compara y exporta.
          </p>

          <Card className="text-left mt-12">
            <CardHeader>
              <CardTitle>Fase 0 — Setup completo</CardTitle>
              <CardDescription>
                Vite + React + TypeScript + Tailwind v4 + shadcn base listos.
                Siguiente: Edge Function de Claude API.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button>Proximamente: Calcular RICE</Button>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t border-[var(--color-border)] px-6 py-4 text-center text-xs text-[var(--color-muted-foreground)]">
        Built by Steven Pardo · PO IA First
      </footer>
    </div>
  )
}

export default App
