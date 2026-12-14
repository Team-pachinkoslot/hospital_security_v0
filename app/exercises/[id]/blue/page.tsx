import { notFound } from 'next/navigation'
import { BlueConsole } from '@/components/exercise/blue-console'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function BluePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <BlueConsole initialView={view} />
}
