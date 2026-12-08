import { redirect } from 'next/navigation'

export default async function ExerciseIndexPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/exercises/${id}/blue`)
}
