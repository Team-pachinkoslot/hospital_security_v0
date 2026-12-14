import { notFound } from 'next/navigation'
import { HospitalBoard } from '@/components/exercise/hospital-board'
import { loadExerciseView } from '@/lib/exercise/service'

export default async function HospitalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <HospitalBoard initialView={view} />
}
