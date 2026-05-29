import type { ScoreRiceResponse } from '@/types/rice'

function isScoreRiceResponse(value: unknown): value is ScoreRiceResponse {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  if (v.ok === true && v.scores && typeof v.scores === 'object') return true
  if (v.ok === false && typeof v.error === 'string') return true
  return false
}

export async function scoreRice(description: string): Promise<ScoreRiceResponse> {
  try {
    const res = await fetch('/api/score-rice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
    })

    if (!res.ok) {
      try {
        const body = (await res.json()) as unknown
        if (isScoreRiceResponse(body)) return body
      } catch {
        // fall through to generic HTTP error
      }
      return { ok: false, error: `HTTP ${res.status}` }
    }

    const body = (await res.json()) as unknown
    if (isScoreRiceResponse(body)) return body
    return { ok: false, error: 'Respuesta invalida del servidor' }
  } catch {
    return { ok: false, error: 'No se pudo conectar con el servidor' }
  }
}
