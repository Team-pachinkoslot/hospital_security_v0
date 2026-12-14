'use client'

import { useEffect, useRef, useState } from 'react'
import { ExerciseNav } from '@/components/exercise/exercise-nav'
import { ExerciseStatusBadge } from '@/components/exercise/status-badge'
import { HospitalHeader } from '@/components/hospital/hospital-header'
import { formatRealDuration, formatSimClock } from '@/lib/exercise/format'
import { useExercise } from '@/lib/exercise/use-exercise'
import { themeOf, visualInfo, visualStateOf, type ScreenTheme } from '@/lib/exercise/visual'
import type { ExerciseView } from '@/lib/exercise/types'
import { exerciseNumber } from '@/lib/hospital'

function AlarmBand({ theme, view }: { theme: ScreenTheme; view: ExerciseView }) {
  if (theme === 'normal') return null
  const stopped = view.hosts.filter((host) => host.unavailable).length
  return (
    <div
      key={theme}
      className="hp-drop border-b border-black/10 bg-[var(--hp-alarm-bg)] text-[var(--hp-alarm-fg)]"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-sm md:px-6">
        <span className="inline-flex items-center gap-2 font-bold">
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
            <path d="M8 1.5 15 14H1Z" fill="currentColor" />
            <path d="M8 6v4M8 11.6v.4" stroke="var(--hp-alarm-bg)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {theme === 'bcp' ? 'BCP発動中：電子カルテ停止のため紙運用' : 'インシデント対応中'}
        </span>
        <span>
          停止システム <span className="font-mono text-base font-bold">{stopped}</span> / {view.hosts.length}
        </span>
        <span>
          経過 <span className="font-mono text-base font-bold">T+{formatSimClock(view.elapsedMinutes)}</span>
        </span>
        <span className="ml-auto text-xs opacity-90">演習用の表示です</span>
      </div>
    </div>
  )
}

// Announces state changes and new alerts to screen readers (VN-08).
function useAnnouncements(view: ExerciseView): string {
  const previousStates = useRef<Map<string, string> | null>(null)
  const seenAlerts = useRef<Set<string> | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const states = new Map(view.hosts.map((host) => [host.id, visualStateOf(host.status)] as const))
    const messages: string[] = []
    if (previousStates.current) {
      for (const host of view.hosts) {
        const before = previousStates.current.get(host.id)
        const after = states.get(host.id)
        if (after && before !== after) messages.push(`${host.system}：${visualInfo[after].label}`)
      }
    }
    if (seenAlerts.current) {
      for (const alert of view.alerts) {
        if (!seenAlerts.current.has(alert.id)) messages.push(`新しい${alert.source === 'inject' ? '連絡' : 'アラート'}：${alert.title}`)
      }
    }
    previousStates.current = states
    seenAlerts.current = new Set(view.alerts.map((alert) => alert.id))
    if (messages.length > 0) setMessage(messages.join('。'))
  }, [view])

  return message
}

export function ExerciseShell({
  initialView,
  children,
}: {
  initialView: ExerciseView
  children: React.ReactNode
}) {
  const { data: view = initialView } = useExercise(initialView.id, 'public', initialView)
  const theme = themeOf(view)
  const announcement = useAnnouncements(view)
  const progress = Math.min(100, (view.elapsedMinutes / view.durationMinutes) * 100)

  return (
    <div data-theme={theme} className="hp-theme flex min-h-screen flex-col bg-background">
      <HospitalHeader
        exerciseNo={exerciseNumber(view.id)}
        subtitle="サイバー攻防シミュレーション・防御訓練モード"
        clock={
          <div className="flex items-baseline gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground">
            経過
            <span className="font-mono text-base font-bold text-foreground">
              T+{formatSimClock(view.elapsedMinutes)}
            </span>
          </div>
        }
      />
      <AlarmBand theme={theme} view={view} />

      <div className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="truncate text-lg font-bold">{view.scenarioName}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <ExerciseStatusBadge status={view.status} />
              <span>
                1シミュレーション分 = 実時間{Math.round(60 / view.speed)}秒（全{view.durationMinutes}分 = 実時間
                {formatRealDuration(view.durationMinutes, view.speed)}）
              </span>
            </div>
          </div>
          <div className="w-full md:w-80">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>シミュレーション時刻</span>
              <span className="font-mono">
                {formatSimClock(view.elapsedMinutes)} / {formatSimClock(view.durationMinutes)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="演習の経過時間"
              aria-valuemin={0}
              aria-valuemax={view.durationMinutes}
              aria-valuenow={Number(view.elapsedMinutes.toFixed(1))}
              className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full bg-primary transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <ExerciseNav exerciseId={view.id} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6">{children}</main>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
