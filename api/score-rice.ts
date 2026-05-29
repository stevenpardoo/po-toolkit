import Anthropic from '@anthropic-ai/sdk'

export const config = { runtime: 'edge' }

const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS = 2000

const SYSTEM_PROMPT = `You are a rigorous product strategist who scores feature ideas using the RICE prioritization framework.

RICE breaks a feature's expected value into four components:

1. REACH — How many users or customers will this feature impact in one quarter?
   - Express as an absolute number (e.g. 1200 users, 30000 monthly active users).
   - Prefer concrete estimates over hand-wavy ranges. If the description gives no signal, infer a defensible number based on what a typical SaaS / web product would see and explain your assumption in the reasoning.
   - Do NOT use percentages; always a raw count per quarter.

2. IMPACT — How much will this move the needle for each affected user?
   - Pick exactly ONE of these discrete values: 0.25, 0.5, 1, 2, 3.
   - 0.25 = minimal impact (tiny nice-to-have)
   - 0.5  = low impact (small improvement)
   - 1    = medium impact (noticeable improvement)
   - 2    = high impact (substantial improvement)
   - 3    = massive impact (transformational)
   - You MUST choose one of {0.25, 0.5, 1, 2, 3}. Never invent intermediate values.

3. CONFIDENCE — How sure are you in the Reach and Impact estimates?
   - A percentage from 0 to 100 (e.g. 80 means 80% confident).
   - 100% confidence is essentially never warranted. 50–80% is typical for well-described features.
   - Lower the confidence when the description is vague, when assumptions stack, or when the feature depends on user behavior change.

4. EFFORT — How much work will this take, in person-months?
   - Minimum value is 0.5 (half a person-month).
   - Be realistic: include design, engineering, QA, and rollout. Most "small" features are bigger than they look.
   - For unclear scope, pick the upper end of a reasonable range and note it in the reasoning.

SCORE FORMULA:
   score = (reach × impact × (confidence / 100)) / effort

OUTPUT REQUIREMENTS:
- Provide a short, specific 1–2 sentence reasoning for each of reach, impact, confidence, and effort. The reasoning must justify the number you chose, not restate the framework.
- Compute "score" yourself using the formula above and round to 2 decimal places.
- Provide a "summary": 1–2 sentences giving the executive takeaway — is this worth doing, and why.
- Always respect the discrete impact set {0.25, 0.5, 1, 2, 3} and the effort minimum of 0.5.
- Respond ONLY via the structured JSON schema provided. No prose outside the schema.`

const RICE_SCHEMA = {
  type: 'object',
  properties: {
    reach: {
      type: 'object',
      properties: {
        value: { type: 'number' },
        reasoning: { type: 'string' },
      },
      required: ['value', 'reasoning'],
      additionalProperties: false,
    },
    impact: {
      type: 'object',
      properties: {
        value: {
          type: 'number',
          enum: [0.25, 0.5, 1, 2, 3],
        },
        reasoning: { type: 'string' },
      },
      required: ['value', 'reasoning'],
      additionalProperties: false,
    },
    confidence: {
      type: 'object',
      properties: {
        value: {
          type: 'number',
          minimum: 0,
          maximum: 100,
        },
        reasoning: { type: 'string' },
      },
      required: ['value', 'reasoning'],
      additionalProperties: false,
    },
    effort: {
      type: 'object',
      properties: {
        value: {
          type: 'number',
          minimum: 0.5,
        },
        reasoning: { type: 'string' },
      },
      required: ['value', 'reasoning'],
      additionalProperties: false,
    },
    score: { type: 'number' },
    summary: { type: 'string' },
  },
  required: ['reach', 'impact', 'confidence', 'effort', 'score', 'summary'],
  additionalProperties: false,
} as const

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed. Use POST.' })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return jsonResponse(401, {
      ok: false,
      error: 'ANTHROPIC_API_KEY not configured on server',
    })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid JSON body' })
  }

  const description = (body as { description?: unknown })?.description
  if (typeof description !== 'string') {
    return jsonResponse(400, {
      ok: false,
      error: 'Field "description" must be a string',
    })
  }

  const trimmed = description.trim()
  if (trimmed.length < 10 || trimmed.length > 5000) {
    return jsonResponse(400, {
      ok: false,
      error: 'Description must be between 10 and 5000 characters',
    })
  }

  const client = new Anthropic({ apiKey })

  try {
    const message = await client.messages.parse({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      output_config: {
        format: {
          type: 'json_schema',
          schema: RICE_SCHEMA as unknown as { [key: string]: unknown },
        },
      },
      messages: [
        {
          role: 'user',
          content: `Score this feature using the RICE framework:\n\n${trimmed}`,
        },
      ],
    })

    let scores = message.parsed_output as unknown

    if (!scores) {
      // Fallback: pull JSON from the first text block
      const textBlock = message.content.find(
        (b): b is Anthropic.TextBlock => b.type === 'text',
      )
      if (!textBlock) {
        return jsonResponse(500, {
          ok: false,
          error: 'Model returned no parseable content',
        })
      }
      try {
        scores = JSON.parse(textBlock.text)
      } catch {
        return jsonResponse(500, {
          ok: false,
          error: 'Failed to parse model JSON output',
        })
      }
    }

    return jsonResponse(200, { ok: true, scores })
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Unknown error scoring feature'
    return jsonResponse(500, { ok: false, error: errorMessage })
  }
}
