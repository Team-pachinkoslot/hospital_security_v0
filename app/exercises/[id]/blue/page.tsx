import { notFound } from 'next/navigation'
import { BlueConsole } from '@/components/exercise/blue-console'
import { isLocalExerciseId } from '@/lib/exercise/local-store'
import { loadExerciseView } from '@/lib/exercise/service'
import { rangeGatewayUrl } from '@/lib/range/config'

export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const rangeUrl = rangeGatewayUrl()
  if (isLocalExerciseId(id)) return <BlueConsole rangeUrl={rangeUrl} />
  const view = await loadExerciseView(id, 'public')
  if (!view) notFound()
  return <BlueConsole initialView={view} rangeUrl={rangeUrl} />
}
