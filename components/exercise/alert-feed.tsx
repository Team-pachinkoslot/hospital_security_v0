'use client'

import { useRef } from 'react'
import { SeverityBadge } from '@/components/exercise/status-badge'
import { Button } from '@/components/ui/button'
import { formatSimClock } from '@/lib/exercise/format'
import type { AlertView } from '@/lib/exercise/types'
import { alertPriorityInfo, alertPriorityOf } from '@/lib/exercise/visual'
import { cn } from '@/lib/utils'

export function AlertFeed({
  alerts,
  disabled,
  highlightedHostId,
  onAcknowledge,
  onHighlight,
}: {
  alerts: AlertView[]
  disabled: boolean
  highlightedHostId: string | null
  onAcknowledge: (alertId: string) => void
  onHighlight: (hostId: string | null) => void
}) {
  // Alerts already present on first render do not slide in; new ones do (AN-04).
  const initialIds = useRef<Set<string> | null>(null)
  if (initialIds.current === null) initialIds.current = new Set(alerts.map((alert) => alert.id))

  if (alerts.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
        まだアラートはありません。
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2.5">
      {alerts.map((item) => {
        const priority = alertPriorityOf(item.severity)
        const info = alertPriorityInfo[priority]
        const open = !item.acknowledged
        const related = item.hostId !== null && item.hostId === highlightedHostId
        return (
          <li
            key={item.id}
            onMouseEnter={() => onHighlight(item.hostId)}
            onMouseLeave={() => onHighlight(null)}
            onFocus={() => onHighlight(item.hostId)}
            onBlur={() => onHighlight(null)}
            className={cn(
              'rounded-lg border border-l-[6px] border-border bg-card p-3.5 transition-shadow',
              !initialIds.current?.has(item.id) && 'hp-slide-in',
              !open && 'opacity-70',
              related && 'ring-2 ring-[var(--hp-primary)]',
            )}
            style={{ borderLeftColor: info.color }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={item.severity} blink={open && priority === 'high'} />
              <span className="font-mono text-xs text-muted-foreground">T+{formatSimClock(item.at)}</span>
              {item.hostLabel && <span className="text-xs text-muted-foreground">{item.hostLabel}</span>}
              {item.source === 'inject' && (
                <span className="text-xs text-muted-foreground">院内PHS・進行役からの連絡</span>
              )}
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-pretty">{item.title}</h3>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{item.detail}</p>
            <div className="mt-2.5 flex items-center justify-end gap-3">
              {item.hostId && (
                <button
                  type="button"
                  className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  onClick={() => onHighlight(item.hostId)}
                >
                  院内マップで示す
                </button>
              )}
              {item.acknowledged ? (
                <span className="text-xs text-muted-foreground">確認済み</span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={disabled || !item.canAcknowledge}
                  onClick={() => onAcknowledge(item.id)}
                >
                  確認する
                </Button>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
