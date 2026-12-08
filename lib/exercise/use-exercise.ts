import useSWR from 'swr'
import type { ExerciseView, ViewRole } from './types'

async function fetchExercise(url: string): Promise<ExerciseView> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error('演習の状態を取得できませんでした')
  }
  return response.json()
}

export function useExercise(id: string, role: ViewRole, initialView: ExerciseView) {
  return useSWR(`/api/exercises/${id}?role=${role}`, fetchExercise, {
    fallbackData: initialView,
    refreshInterval: 1000,
  })
}
