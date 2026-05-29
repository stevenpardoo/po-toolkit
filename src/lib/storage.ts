import type { RiceFeature } from '@/types/rice'

const STORAGE_KEY = 'po-toolkit:features:v1'

export function loadFeatures(): RiceFeature[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as RiceFeature[]
  } catch {
    return []
  }
}

export function saveFeatures(features: RiceFeature[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(features))
  } catch {
    // ignore quota/serialization errors
  }
}
