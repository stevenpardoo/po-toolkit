import { useCallback, useEffect, useState } from 'react'
import type { RiceFeature } from '@/types/rice'
import { scoreRice } from '@/lib/api'
import { loadFeatures, saveFeatures } from '@/lib/storage'
import { exportToCsv } from '@/lib/csv'

type ComponentKey = 'reach' | 'impact' | 'confidence' | 'effort'

function computeScore(reach: number, impact: number, confidence: number, effort: number): number {
  if (!effort || effort <= 0) return 0
  return (reach * impact * (confidence / 100)) / effort
}

export function useRiceStore() {
  const [features, setFeatures] = useState<RiceFeature[]>([])
  const [currentInput, setCurrentInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)

  // Hydrate from localStorage on mount
  useEffect(() => {
    setFeatures(loadFeatures())
  }, [])

  const addFeature = useCallback(async () => {
    const trimmed = currentInput.trim()
    if (!trimmed) {
      setError('Escribe una descripcion de tu feature')
      return
    }

    setError(undefined)
    setIsLoading(true)

    try {
      const response = await scoreRice(trimmed)
      if (!response.ok) {
        setError(response.error)
        return
      }

      const newFeature: RiceFeature = {
        id: crypto.randomUUID(),
        title: trimmed.slice(0, 80),
        description: trimmed,
        scores: response.scores,
        createdAt: Date.now(),
        edited: false,
      }

      setFeatures((prev) => {
        const next = [...prev, newFeature]
        saveFeatures(next)
        return next
      })
      setCurrentInput('')
      setError(undefined)
    } finally {
      setIsLoading(false)
    }
  }, [currentInput])

  const updateFeature = useCallback((id: string, component: ComponentKey, value: number) => {
    setFeatures((prev) => {
      const next = prev.map((f) => {
        if (f.id !== id) return f
        const updatedComponent = { ...f.scores[component], value }
        const updatedScores = { ...f.scores, [component]: updatedComponent }
        const reach = component === 'reach' ? value : f.scores.reach.value
        const impact = component === 'impact' ? value : f.scores.impact.value
        const confidence = component === 'confidence' ? value : f.scores.confidence.value
        const effort = component === 'effort' ? value : f.scores.effort.value
        updatedScores.score = computeScore(reach, impact, confidence, effort)
        return { ...f, scores: updatedScores, edited: true }
      })
      saveFeatures(next)
      return next
    })
  }, [])

  const deleteFeature = useCallback((id: string) => {
    setFeatures((prev) => {
      const next = prev.filter((f) => f.id !== id)
      saveFeatures(next)
      return next
    })
  }, [])

  const exportCsv = useCallback(() => {
    exportToCsv(features)
  }, [features])

  return {
    features,
    currentInput,
    setCurrentInput,
    isLoading,
    error,
    addFeature,
    updateFeature,
    deleteFeature,
    exportCsv,
  }
}
