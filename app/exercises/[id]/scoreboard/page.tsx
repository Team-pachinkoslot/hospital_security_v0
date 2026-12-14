import { notFound } from 'next/navigation'
import { ScoreboardView } from '@/components/exercise/scoreboard-view'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (isLocalExerciseId(id)) return <ScoreboardView />
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <ScoreboardView initialView={view} />
}
