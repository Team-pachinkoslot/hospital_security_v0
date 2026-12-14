'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createExerciseAction } from '@/app/actions'
import type { ExerciseMode } from '@/components/exercise/exercise-source'
import { Button } from '@/components/ui/button'
import { createLocalExercise } from '@/lib/exercise/local-store'

// Creates an exercise for the scenario: on the server when shared storage is
// available, otherwise in this browser (no database needed).
export function StartExerciseButton({
  scenarioId,
  mode,
  className,
}: {
  scenarioId: string
  mode: ExerciseMode
  className?: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const label = 'このシナリオで演習する'

  if (mode === 'server') {
    return (
      <form action={createExerciseAction} className={className}>
        <input type="hidden" name="scenarioId" value={scenarioId} />
        <Button type="submit" size="lg" className="px-4">
          {label}
        </Button>
      </form>
    )
  }

  return (
    <div className={className}>
      <Button
        type="button"
        size="lg"
        className="px-4"
        onClick={() => {
          try {
            const id = createLocalExercise(scenarioId)
            router.push(`/exercises/${id}/blue`)
          } catch {
            setError('ブラウザに演習データを保存できませんでした。シークレットウィンドウやストレージの制限を確認してください。')
          }
        }}
      >
        {label}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
