'use client'

import { HospitalMap, MapLegend, MapTable, toMapHosts } from '@/components/hospital/hospital-map'
import { useExerciseView } from '@/components/exercise/exercise-source'
import type { Department, ExerciseView, ImpactKey } from '@/lib/exercise/types'
import { stoppedImpacts } from '@/lib/exercise/visual'
import { boardImpacts, departmentInfo, impactInfo } from '@/lib/hospital'
import { useCountUp, useDelta } from '@/lib/motion'
import { cn } from '@/lib/utils'

function Placard({ impact, stopped }: { impact: ImpactKey; stopped: boolean }) {
  const info = impactInfo[impact]
  return (
    <li
      // Remount when the state changes so the placard drops in once (AN-08).
      key={stopped ? 'stopped' : 'ok'}
      className={cn(
        'hp-drop relative flex flex-col items-center gap-1 rounded-md border-2 px-3 pt-4 pb-3 text-center',
        stopped ? 'border-hp-down-ink bg-hp-down-ink text-white' : 'border-hp-ok/50 bg-card',
      )}
    >
      {/* Hanging strings */}
      <span aria-hidden="true" className="absolute -top-3 left-1/4 h-3 w-px bg-muted-foreground/50" />
      <span aria-hidden="true" className="absolute -top-3 right-1/4 h-3 w-px bg-muted-foreground/50" />
      <span className="text-sm font-bold">{info.label}</span>
      <span className={cn('inline-flex items-center gap-1 text-base font-bold', !stopped && 'text-hp-ok-ink')}>
        {stopped ? (
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <rect x="1" y="1" width="10" height="10" rx="1.5" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <circle cx="6" cy="6" r="5" fill="currentColor" />
          </svg>
        )}
        {stopped ? '停止中' : info.ok}
      </span>
      {stopped && <span className="text-xs">{info.stopped}</span>}
    </li>
  )
}

function OperationsBoard({ view }: { view: ExerciseView }) {
  const stopped = stoppedImpacts(view.hosts)
  const unavailable = view.hosts.filter((host) => host.unavailable)
  // Simulated waiting count: grows with the stopped systems (labelled as simulated).
  const waitingTarget =
    14 + (stopped.has('reception') ? 26 : 0) + (stopped.has('billing') ? 12 : 0) + unavailable.length * 3
  const waiting = useCountUp(waitingTarget, 600)
  const paperDepartments = [
    ...new Set<Department>(unavailable.map((host) => host.placement.department)),
  ]
  const extra = [...stopped].filter((impact) => !boardImpacts.includes(impact))

  return (
    <section
      aria-labelledby="board-heading"
      className="flex flex-col gap-5 rounded-xl border-4 border-[#c9d3d0] bg-[#fdfdfb] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-hp-primary pb-2">
        <h2 id="board-heading" className="text-xl font-bold tracking-wide">病院運営ボード</h2>
        <p className="text-xs text-muted-foreground">院内掲示・演習用</p>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 pt-2 md:grid-cols-4" aria-live="polite">
        {boardImpacts.map((impact) => (
          <Placard key={impact} impact={impact} stopped={stopped.has(impact)} />
        ))}
      </ul>

      <div className="grid gap-4 md:grid-cols-[auto_1fr]">
        <div className="rounded-md bg-[#0b1419] px-5 py-3 text-center">
          <p className="text-xs text-[#cfe3ea]">外来待ち人数（模擬値）</p>
          <p className="font-mono text-4xl font-bold text-[#fbbf24]">
            {waiting}
            <span className="ml-1 text-base text-[#cfe3ea]">人</span>
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">紙運用中の部門</p>
          {paperDepartments.length === 0 ? (
            <p className="text-sm text-muted-foreground">なし（すべて電子で運用中）</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {paperDepartments.map((dept) => (
                <li
                  key={dept}
                  className="hp-drop rounded-sm border-l-[6px] bg-paper px-3 py-1.5 text-sm font-medium text-paper-ink"
                  style={{ borderLeftColor: departmentInfo[dept].color }}
                >
                  {departmentInfo[dept].label}
                </li>
              ))}
            </ul>
          )}
          {extra.length > 0 && (
            <p className="text-xs text-muted-foreground">
              その他の影響：{extra.map((impact) => `${impactInfo[impact].label}（${impactInfo[impact].stopped}）`).join('、')}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function ScoreTotal({ total }: { total: number }) {
  const display = useCountUp(total, 400)
  const delta = useDelta(total)
  return (
    <p className="font-mono text-5xl font-bold" aria-live="polite">
      <span
        key={delta.key}
        className={cn(
          'rounded-md px-1',
          delta.direction === 'up' && 'hp-flash-up',
          delta.direction === 'down' && 'hp-flash-down',
        )}
      >
        {display}
      </span>
      <span className="ml-2 text-base font-medium text-muted-foreground">点</span>
    </p>
  )
}

export function ScoreboardView({ initialView }: { initialView?: ExerciseView }) {
  const { view } = useExerciseView('public', initialView)
  return view ? <ScoreboardBody view={view} /> : null
}

function ScoreboardBody({ view }: { view: ExerciseView }) {
  const recoveredCount = view.hosts.filter((host) => host.status === 'recovered').length
  const unavailableCount = view.hosts.filter((host) => host.unavailable).length
  const acknowledgedCount = view.alerts.filter((alert) => alert.acknowledged).length
  const mapHosts = toMapHosts(view.hosts)

  return (
    <div className="flex flex-col gap-6">
      <OperationsBoard view={view} />

      <section aria-labelledby="score-map-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="score-map-heading" className="text-lg font-bold">院内マップ</h2>
        <HospitalMap hosts={mapHosts} remoteBlocked={view.remoteAccessBlocked} label="院内マップ。各フロアのシステムと状態" />
        <MapLegend />
        <MapTable hosts={mapHosts} caption="院内マップの各システムの状態" />
      </section>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section aria-labelledby="total-heading" className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6">
          <h2 id="total-heading" className="text-lg font-bold">合計得点</h2>
          <ScoreTotal total={view.score.total} />
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">確認したアラート</dt>
              <dd className="font-medium">{acknowledgedCount} 件</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">復旧済みの端末</dt>
              <dd className="font-medium">{recoveredCount} 台</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">現在停止中のシステム</dt>
              <dd className="font-medium">{unavailableCount} 系統</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="breakdown-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
          <h2 id="breakdown-heading" className="text-lg font-bold">得点の内訳</h2>
          {view.score.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">まだ得点はありません。</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">採点項目ごとの件数と点数</caption>
                <thead className="bg-muted text-left text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">項目</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">件数</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">点数</th>
                  </tr>
                </thead>
                <tbody>
                  {view.score.items.map((item) => (
                    <tr key={item.label} className="border-t border-border">
                      <th scope="row" className="px-3 py-2 text-left font-medium">{item.label}</th>
                      <td className="px-3 py-2 text-right font-mono">{item.count}</td>
                      <td
                        className={cn(
                          'px-3 py-2 text-right font-mono',
                          item.points > 0 ? 'text-hp-ok-ink' : item.points < 0 ? 'text-hp-down-ink' : '',
                        )}
                      >
                        {item.points > 0 ? `+${item.points}` : item.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
