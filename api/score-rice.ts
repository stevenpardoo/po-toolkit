import type { VercelRequest, VercelResponse } from '@vercel/node'
import { GoogleGenAI, Type } from '@google/genai'

const MODEL = 'gemini-2.0-flash'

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
  if (req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Method not allowed. Use POST.' })
  }

  const apiKey = process.env.GEMINI_API_KEY?.replace(/^﻿/, '').trim()
  if (!apiKey) {
    return send(res, 401, { ok: false, error: 'GEMINI_API_KEY not configured on server' })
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
      return send(res, 500, { ok: false, error: 'Model returned empty response' })
    }

    let scores: unknown
    try {
      scores = JSON.parse(text)
    } catch {
      return send(res, 500, { ok: false, error: 'Failed to parse model JSON output' })
    }

    return send(res, 200, { ok: true, scores })
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error scoring feature'
    return send(res, 500, { ok: false, error: errorMessage })
  }
}
