import { notFound } from 'next/navigation'
import { WhiteConsole } from '@/components/exercise/white-console'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function ControlPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await loadExerciseView(id, 'white')
  if (!view) notFound()
  return <WhiteConsole initialView={view} />
}
