'use client'

import { useEffect, useRef } from 'react'
import { HospitalMap, toMapHosts } from '@/components/hospital/hospital-map'
import { Button } from '@/components/ui/button'
import type { BlueActionInput, HostView, ImpactKey } from '@/lib/exercise/types'
import { impactInfo } from '@/lib/hospital'

export type ConfirmRequest = {
  input: BlueActionInput
  title: string
  message: string
  confirmLabel: string
  targetHostIds: string[]
  impacts: ImpactKey[]
  note?: string
}

// Shows the target on the hospital map and the affected work before a
// containment or recovery operation runs (VX-10).
export function ConfirmDialog({
  request,
  hosts,
  remoteBlocked,
  pending,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest | null
  hosts: HostView[]
  remoteBlocked: boolean
  pending: boolean
  onCancel: () => void
  onConfirm: (input: BlueActionInput) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (request && !dialog.open) dialog.showModal()
    if (!request && dialog.open) dialog.close()
  }, [request])

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(44rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/45"
    >
      {request && (
        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 id="confirm-title" className="text-lg font-bold">
              {request.title}
            </h2>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{request.message}</p>
          </div>

          <div className="rounded-lg border border-border bg-background p-2">
            <HospitalMap
              hosts={toMapHosts(hosts)}
              markedIds={request.targetHostIds}
              highlightId={request.targetHostIds[0] ?? null}
              remoteBlocked={remoteBlocked}
              label="操作の対象を示した院内マップ"
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold">影響を受ける業務</h3>
            {request.impacts.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">診療業務への直接の影響はありません。</p>
            ) : (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {request.impacts.map((impact) => (
                  <li
                    key={impact}
                    className="rounded-md border border-hp-warn/50 bg-hp-warn/10 px-2 py-0.5 text-xs font-medium text-hp-warn-ink"
                  >
                    {impactInfo[impact].label}：{impactInfo[impact].stopped}
                  </li>
                ))}
              </ul>
            )}
            {request.note && <p className="mt-2 text-xs text-pretty text-muted-foreground">{request.note}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onCancel}>
              キャンセル
            </Button>
            <Button disabled={pending} onClick={() => onConfirm(request.input)}>
              {request.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  )
}
