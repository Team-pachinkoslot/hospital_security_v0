import { notFound } from 'next/navigation'
import { BlueConsole } from '@/components/exercise/blue-console'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (isLocalExerciseId(id)) return <BlueConsole />
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <BlueConsole initialView={view} />
}
