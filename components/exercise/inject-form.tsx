import { useId, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'

type InjectInput = { title: string; detail: string }

export function InjectForm({
  disabled,
  onSubmit,
}: {
  disabled: boolean
  onSubmit: (input: InjectInput) => void
}) {
  const titleId = useId()
  const detailId = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const title = String(formData.get('title') ?? '').trim()
    const detail = String(formData.get('detail') ?? '').trim()
    if (!title || !detail) return
    onSubmit({ title, detail })
    form.reset()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={titleId} className="text-sm font-medium">件名</label>
        <input
          id={titleId}
          name="title"
          required
          maxLength={80}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={detailId} className="text-sm font-medium">内容</label>
        <textarea
          id={detailId}
          name="detail"
          required
          rows={3}
          maxLength={400}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <Button type="submit" size="sm" className="self-start" disabled={disabled}>
        インジェクトを投入
      </Button>
    </form>
  )
}
