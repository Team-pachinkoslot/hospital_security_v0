import { notFound } from 'next/navigation'
import { ExerciseShell } from '@/components/exercise/exercise-shell'
import { ExerciseSourceProvider } from '@/components/exercise/exercise-source'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function ExerciseLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // Local mode: the record is in the browser, so everything renders client-side.
  if (isLocalExerciseId(id)) {
    return (
      <ExerciseSourceProvider id={id} mode="local">
        <ExerciseShell>{children}</ExerciseShell>
      </ExerciseSourceProvider>
    )
  }

  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()

  return (
    <ExerciseSourceProvider id={id} mode="server">
      <ExerciseShell initialView={view}>{children}</ExerciseShell>
    </ExerciseSourceProvider>
  )
}
