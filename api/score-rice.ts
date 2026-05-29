import type { VercelRequest, VercelResponse } from '@vercel/node'
import { GoogleGenAI, Type } from '@google/genai'

const MODEL = 'gemini-2.0-flash'

// --- Rate limiting (in-memory, per-IP sliding window) ---
// Best-effort for serverless: state lives per warm instance.
// Upgrade to Upstash Redis before public launch (Fase 3).
const WINDOW_MS = 60_000      // 1 minuto
const MAX_CALLS_PER_IP = 10   // por minuto por IP
const MAX_BODY_BYTES = 8_192  // 8 KB — description máx 5000 chars, el resto es overhead JSON

interface WindowEntry {
  count: number
  windowStart: number
}

const ipWindows = new Map<string, WindowEntry>()

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  const entry = ipWindows.get(ip)

  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    ipWindows.set(ip, { count: 1, windowStart: now })
    return { allowed: true, retryAfterSec: 0 }
  }

  entry.count++
  if (entry.count > MAX_CALLS_PER_IP) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.windowStart + WINDOW_MS - now) / 1000) }
  }

  // Prune entradas viejas para evitar memory leak en instancias de larga vida
  if (ipWindows.size > 500) {
    for (const [key, val] of ipWindows) {
      if (now - val.windowStart >= WINDOW_MS) ipWindows.delete(key)
    }
  }

  return { allowed: true, retryAfterSec: 0 }
}

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim()
  if (Array.isArray(forwarded)) return forwarded[0].trim()
  return 'unknown'
}

// --- Rate limit global (suma de todas las IPs en la instancia) ---
// Tope agregado para ~10 usuarios concurrentes. Best-effort per-instance,
// igual que el per-IP. Para tope global real entre instancias → Upstash KV.
const MAX_GLOBAL_PER_MIN = 60
let globalWindow: WindowEntry = { count: 0, windowStart: Date.now() }

function checkGlobalRateLimit(): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  if (now - globalWindow.windowStart >= WINDOW_MS) {
    globalWindow = { count: 1, windowStart: now }
    return { allowed: true, retryAfterSec: 0 }
  }
  globalWindow.count++
  if (globalWindow.count > MAX_GLOBAL_PER_MIN) {
    return { allowed: false, retryAfterSec: Math.ceil((globalWindow.windowStart + WINDOW_MS - now) / 1000) }
  }
  return { allowed: true, retryAfterSec: 0 }
}

// --- Verificación de origen (same-origin) ---
// El fetch del frontend siempre manda Origin en un POST same-origin.
// Esto bloquea llamadas directas (curl/scripts/otros sitios) que no
// provengan de la propia app — defensa en profundidad sobre el Basic Auth.
function isAllowedOrigin(req: VercelRequest): boolean {
  const host = req.headers.host
  if (!host) return false

  const origin = req.headers.origin
  if (origin) {
    try {
      return new URL(origin).host === host
    } catch {
      return false
    }
  }

  // Sin Origin, caer al Referer como respaldo.
  const referer = req.headers.referer
  if (referer) {
    try {
      return new URL(referer).host === host
    } catch {
      return false
    }
  }

  // Ni Origin ni Referer → no proviene de un navegador navegando la app.
  return false
}

const SYSTEM_PROMPT = `Eres un estratega de producto riguroso que evalúa ideas de features usando el framework de priorización RICE.

RICE descompone el valor esperado de una feature en cuatro componentes:

1. REACH (Alcance) — ¿Cuántos usuarios o clientes impactará esta feature en un trimestre?
   - Expresa como número absoluto (ej. 1200 usuarios, 30000 usuarios activos mensuales).
   - Prefiere estimaciones concretas. Si la descripción no da señal, infiere un número defendible basado en un producto SaaS/web típico y explícalo en el razonamiento.
   - NO uses porcentajes; siempre un conteo absoluto por trimestre.

2. IMPACT (Impacto) — ¿Cuánto moverá la aguja para cada usuario afectado?
   - Elige exactamente UNO de estos valores discretos: 0.25, 0.5, 1, 2, 3.
   - 0.25 = impacto mínimo (detalle menor)
   - 0.5  = impacto bajo (mejora pequeña)
   - 1    = impacto medio (mejora notable)
   - 2    = impacto alto (mejora sustancial)
   - 3    = impacto masivo (transformacional)
   - DEBES elegir uno de {0.25, 0.5, 1, 2, 3}. Nunca inventes valores intermedios.

3. CONFIDENCE (Confianza) — ¿Qué tan seguro estás de las estimaciones de Reach e Impact?
   - Un porcentaje de 0 a 100 (ej. 80 significa 80% de confianza).
   - 100% de confianza prácticamente nunca está justificado. 50-80% es típico para features bien descritas.
   - Baja la confianza cuando la descripción es vaga, cuando se acumulan suposiciones, o cuando la feature depende de un cambio en el comportamiento del usuario.

4. EFFORT (Esfuerzo) — ¿Cuánto trabajo tomará, en personas-mes?
   - El valor mínimo es 0.5 (medio mes de una persona).
   - Sé realista: incluye diseño, ingeniería, QA y despliegue. La mayoría de features "pequeñas" son más grandes de lo que parecen.
   - Para alcance poco claro, elige el extremo superior de un rango razonable y menciónalo en el razonamiento.

FÓRMULA DEL SCORE:
   score = (reach × impact × (confidence / 100)) / effort

REQUISITOS DE SALIDA:
- Proporciona un razonamiento breve y específico de 1-2 oraciones para cada componente (reach, impact, confidence, effort). El razonamiento debe justificar el número elegido, no repetir el framework.
- Calcula "score" tú mismo usando la fórmula anterior y redondea a 2 decimales.
- Proporciona un "summary": 1-2 oraciones con la conclusión ejecutiva — ¿vale la pena hacerlo y por qué?
- Responde SIEMPRE en español.
- Responde ÚNICAMENTE a través del esquema JSON estructurado proporcionado. Sin prosa fuera del esquema.`

const RICE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reach: {
      type: Type.OBJECT,
      properties: {
        value: { type: Type.NUMBER },
        reasoning: { type: Type.STRING },
      },
      required: ['value', 'reasoning'],
    },
    impact: {
      type: Type.OBJECT,
      properties: {
        value: { type: Type.NUMBER },
        reasoning: { type: Type.STRING },
      },
      required: ['value', 'reasoning'],
    },
    confidence: {
      type: Type.OBJECT,
      properties: {
        value: { type: Type.NUMBER },
        reasoning: { type: Type.STRING },
      },
      required: ['value', 'reasoning'],
    },
    effort: {
      type: Type.OBJECT,
      properties: {
        value: { type: Type.NUMBER },
        reasoning: { type: Type.STRING },
      },
      required: ['value', 'reasoning'],
    },
    score: { type: Type.NUMBER },
    summary: { type: Type.STRING },
  },
  required: ['reach', 'impact', 'confidence', 'effort', 'score', 'summary'],
}

function send(res: VercelResponse, status: number, body: unknown) {
  res.status(status).json(body)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // OPTIONS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS')
    return res.status(204).end()
  }

  if (req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Method not allowed. Use POST.' })
  }

  // Rechazar bodies demasiado grandes antes de leer el contenido
  const contentLength = parseInt(req.headers['content-length'] ?? '0', 10)
  if (contentLength > MAX_BODY_BYTES) {
    return send(res, 413, { ok: false, error: 'Request body too large.' })
  }

  // Solo aceptar llamadas que provengan de la propia app
  if (!isAllowedOrigin(req)) {
    return send(res, 403, { ok: false, error: 'Origen no permitido.' })
  }

  // Rate limiting por IP
  const ip = getClientIp(req)
  const { allowed, retryAfterSec } = checkRateLimit(ip)
  if (!allowed) {
    res.setHeader('Retry-After', String(retryAfterSec))
    return send(res, 429, { ok: false, error: `Demasiadas solicitudes. Intenta de nuevo en ${retryAfterSec}s.` })
  }

  // Rate limiting global (tope agregado del servicio)
  const globalLimit = checkGlobalRateLimit()
  if (!globalLimit.allowed) {
    res.setHeader('Retry-After', String(globalLimit.retryAfterSec))
    return send(res, 429, { ok: false, error: 'El servicio está recibiendo muchas solicitudes. Intenta en un momento.' })
  }

  const apiKey = process.env.GEMINI_API_KEY?.replace(/^﻿/, '').trim()
  if (!apiKey) {
    return send(res, 500, { ok: false, error: 'Configuración del servidor incompleta.' })
  }

  const description = (req.body as { description?: unknown })?.description
  if (typeof description !== 'string') {
    return send(res, 400, { ok: false, error: 'Field "description" must be a string' })
  }

  const trimmed = description.trim()
  if (trimmed.length < 10 || trimmed.length > 5000) {
    return send(res, 400, { ok: false, error: 'Description must be between 10 and 5000 characters' })
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Score this feature using the RICE framework:\n\n${trimmed}`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: RICE_RESPONSE_SCHEMA,
        maxOutputTokens: 2000,
      },
    })

    const text = response.text
    if (!text) {
      return send(res, 500, { ok: false, error: 'El modelo no devolvió respuesta.' })
    }

    let scores: unknown
    try {
      scores = JSON.parse(text)
    } catch {
      return send(res, 500, { ok: false, error: 'Error procesando la respuesta del modelo.' })
    }

    return send(res, 200, { ok: true, scores })
  } catch (err) {
    // Log completo server-side, mensaje genérico al cliente
    console.error('[score-rice] Gemini error:', err)
    return send(res, 500, { ok: false, error: 'Error al consultar el modelo de IA. Intenta de nuevo.' })
  }
}
