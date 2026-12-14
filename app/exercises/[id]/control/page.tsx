import { notFound } from 'next/navigation'
import { WhiteConsole } from '@/components/exercise/white-console'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (isLocalExerciseId(id)) return <WhiteConsole />
  const view = await loadExerciseView(id, 'white')
  if (!view) notFound()
  return <WhiteConsole initialView={view} />
}
