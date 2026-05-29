export interface RiceComponent {
  value: number
  reasoning: string
}

export interface RiceScores {
  reach: RiceComponent
  impact: RiceComponent
  confidence: RiceComponent
  effort: RiceComponent
  score: number
  summary: string
}

export interface RiceFeature {
  id: string
  title: string
  description: string
  scores: RiceScores
  createdAt: number
  edited: boolean
}

export interface ScoreRiceRequest {
  description: string
}

export type ScoreRiceResponse =
  | { ok: true; scores: RiceScores }
  | { ok: false; error: string }

export const RICE_GUIDE = {
  reach: 'Number of users/customers impacted per quarter. Concrete absolute number when possible.',
  impact: 'Per-user impact strength. Valid values: 0.25 (minimal), 0.5 (low), 1 (medium), 2 (high), 3 (massive).',
  confidence: 'Confidence percentage (0-100) that the estimates are correct.',
  effort: 'Estimated effort in person-months. Half-month minimum (0.5).',
} as const
