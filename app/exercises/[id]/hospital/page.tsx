import { notFound } from 'next/navigation'
import { HospitalBoard } from '@/components/exercise/hospital-board'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (isLocalExerciseId(id)) return <HospitalBoard />
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <HospitalBoard initialView={view} />
}
