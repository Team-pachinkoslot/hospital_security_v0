import { notFound } from 'next/navigation'
import { ScoreboardView } from '@/components/exercise/scoreboard-view'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function ScoreboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <ScoreboardView initialView={view} />
}
