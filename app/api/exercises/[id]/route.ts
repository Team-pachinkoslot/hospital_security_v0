import { loadExerciseView } from '@/lib/exercise/service'
import type { ViewRole } from '@/lib/exercise/types'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const role: ViewRole =
    new URL(request.url).searchParams.get('role') === 'white' ? 'white' : 'public'
  const view = await loadExerciseView(id, role)
  if (!view) {
    return Response.json({ error: 'not_found' }, { status: 404 })
  }
  return Response.json(view, { headers: { 'Cache-Control': 'no-store' } })
}
