'use client'

import { useState, useTransition } from 'react'
import { GroundTruthPanel } from '@/components/exercise/ground-truth-panel'
import { InjectForm } from '@/components/exercise/inject-form'
import { HospitalMap, MapLegend, MapTable, toMapHosts } from '@/components/hospital/hospital-map'
import { ExerciseStatusBadge } from '@/components/exercise/status-badge'
import { Button } from '@/components/ui/button'
import { formatSimClock } from '@/lib/exercise/format'
import { useExerciseCommands, useExerciseView } from '@/components/exercise/exercise-source'
import type { ControlCommand, ExerciseView } from '@/lib/exercise/types'
import { truthVisualStateOf } from '@/lib/exercise/visual'

const controls: { command: ControlCommand; label: string }[] = [
  { command: 'start', label: '演習を開始' },
  { command: 'pause', label: '一時停止' },
  { command: 'resume', label: '再開' },
  { command: 'finish', label: '演習を終了' },
  { command: 'reset', label: 'リセット（記録を消去）' },
]

function isControlEnabled(command: ControlCommand, status: ExerciseView['status']): boolean {
  switch (command) {
    case 'start':
      return status === 'ready'
    case 'pause':
      return status === 'running'
    case 'resume':
      return status === 'paused'
    case 'finish':
      return status === 'running' || status === 'paused'
    case 'reset':
      return true
  }
}

export function WhiteConsole({ initialView }: { initialView?: ExerciseView }) {
  const { view, refresh } = useExerciseView('white', initialView)
  return view ? <WhiteConsoleBody view={view} refresh={refresh} /> : null
}

function WhiteConsoleBody({ view, refresh }: { view: ExerciseView; refresh: () => Promise<unknown> }) {
  const commands = useExerciseCommands()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const runControl = (command: ControlCommand) => {
    startTransition(async () => {
      setError(null)
      const result = await commands.control(command)
      if (!result.ok) setError(result.error)
      await refresh()
    })
  }

  const submitInject = (input: { title: string; detail: string }) => {
    startTransition(async () => {
      setError(null)
      const result = await commands.inject(input)
      if (!result.ok) setError(result.error)
      await refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="control-heading" className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="control-heading" className="text-lg font-bold">進行コントロール</h2>
            <ExerciseStatusBadge status={view.status} />
          </div>
          <div className="flex flex-wrap gap-2">
            {controls.map(({ command, label }) => (
              <Button
                key={command}
                size="sm"
                variant={command === 'finish' ? 'destructive' : 'outline'}
                disabled={isPending || !isControlEnabled(command, view.status)}
                onClick={() => runControl(command)}
              >
                {label}
              </Button>
            ))}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">シミュレーション時刻</dt>
              <dd className="font-mono">
                {formatSimClock(view.elapsedMinutes)} / {formatSimClock(view.durationMinutes)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">合計得点</dt>
              <dd className="font-mono">{view.score.total} 点</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="inject-heading" className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5">
          <h2 id="inject-heading" className="text-lg font-bold">インジェクト（進行役からの連絡）</h2>
          <p className="text-sm text-muted-foreground">投入すると、現在の時刻で Blue のアラート欄に表示されます。</p>
          <InjectForm disabled={isPending || view.status === 'finished'} onSubmit={submitInject} />
          {view.injects.length > 0 && (
            <ol className="mt-3 flex flex-col gap-2 text-sm">
              {[...view.injects].reverse().map((inject) => (
                <li key={inject.id} className="rounded-md bg-muted px-3 py-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    T+{formatSimClock(inject.at)}
                  </span>{' '}
                  <span className="font-medium">{inject.title}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {view.truth && (
        <section aria-labelledby="truth-map-heading" className="flex flex-col gap-3 rounded-lg border border-warning/40 bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="truth-map-heading" className="text-lg font-bold">院内マップ（真の状態・White のみ）</h2>
            <p className="text-xs text-muted-foreground">Blue が未検知の侵害も表示しています</p>
          </div>
          <HospitalMap
            hosts={toMapHosts(view.hosts, (host) =>
              truthVisualStateOf(host, view.truth?.hosts.find((item) => item.id === host.id)?.actual),
            )}
            entry={view.entry}
            remoteBlocked={view.remoteAccessBlocked}
            label="院内マップ。侵入口と各システムの真の状態"
          />
          <MapLegend />
          <MapTable
            hosts={toMapHosts(view.hosts, (host) =>
              truthVisualStateOf(host, view.truth?.hosts.find((item) => item.id === host.id)?.actual),
            )}
            caption="各システムの真の状態"
          />
        </section>
      )}

      {view.truth && <GroundTruthPanel view={view} />}
    </div>
  )
}
