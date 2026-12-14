import { notFound } from 'next/navigation'
import { ExerciseShell } from '@/components/exercise/exercise-shell'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function ExerciseLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()

  return <ExerciseShell initialView={view}>{children}</ExerciseShell>
}
